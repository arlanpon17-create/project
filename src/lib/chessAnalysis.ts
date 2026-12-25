import { Chess } from 'chess.js';

export type AnalyzedMove = { number: number; white?: string; black?: string; notes: string[] };
export type ChessAnalysis = { moves: AnalyzedMove[]; moveCount: number; captures: number; checks: number; promotions: number; error?: string };

export function analyzeChessPgn(pgn: string): ChessAnalysis {
  const game = new Chess();
  try {
    if (!pgn.trim()) throw new Error('This game has no saved move record.');
    game.loadPgn(pgn);
    const history = game.history({ verbose: true });
    const moves: AnalyzedMove[] = [];
    history.forEach((move, index) => {
      const number = Math.floor(index / 2) + 1;
      let row = moves.find((item) => item.number === number);
      if (!row) { row = { number, notes: [] }; moves.push(row); }
      if (move.color === 'w') row.white = move.san;
      else row.black = move.san;
      if (move.captured) row.notes.push(`${move.color === 'w' ? 'White' : 'Black'} captured a ${pieceName(move.captured)} on ${move.to}.`);
      if (move.san.includes('#')) row.notes.push(`${move.color === 'w' ? 'White' : 'Black'} delivered checkmate.`);
      else if (move.san.includes('+')) row.notes.push(`${move.color === 'w' ? 'White' : 'Black'} gave check.`);
      if (move.promotion) row.notes.push(`Pawn promoted to ${pieceName(move.promotion)}.`);
    });
    return {
      moves, moveCount: history.length,
      captures: history.filter((move) => Boolean(move.captured)).length,
      checks: history.filter((move) => move.san.includes('+') || move.san.includes('#')).length,
      promotions: history.filter((move) => Boolean(move.promotion)).length,
    };
  } catch (error) {
    return { moves: [], moveCount: 0, captures: 0, checks: 0, promotions: 0, error: error instanceof Error ? error.message : 'Could not read this game.' };
  }
}

function pieceName(piece: string) {
  const names: Record<string, string> = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
  return names[piece] ?? 'piece';
}
