import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import { saveChessRecord } from '../lib/chessRecords';
import { chooseBotMove, type ChessBotDifficulty } from '../lib/chessBot';
import ChessPiece from './ChessPiece';

type PromotionPiece = 'q' | 'r' | 'b' | 'n';
type OnlineMove = { id: string; from: string; to: string; promotion: PromotionPiece };
type Premove = { from: Square; to: Square; promotion: PromotionPiece };
type Props = {
  mode: 'trainer' | 'local' | 'online';
  playerColor?: 'w' | 'b';
  remoteMove?: OnlineMove | null;
  onMove?: (move: { from: string; to: string; promotion: PromotionPiece }) => void;
  onGameOver?: (score: 0 | 0.5 | 1) => void;
  botDifficulty?: ChessBotDifficulty;
};
const pieceValues: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

function getStatus(game: Chess, mode: Props['mode'], playerColor: 'w' | 'b' = 'w') {
  if (game.isCheckmate()) return `Checkmate! ${game.turn() === 'w' ? 'Black' : 'White'} wins.`;
  if (game.isStalemate()) return 'Draw by stalemate.';
  if (game.isDraw()) return 'The game is a draw.';
  const side = mode === 'online'
    ? game.turn() === playerColor ? 'Your turn' : 'Opponent’s turn'
    : game.turn() === 'w' ? 'White' : mode === 'trainer' ? 'Trainer' : 'Black';
  return `${side} to move${game.isCheck() ? ' — check!' : '.'}`;
}

export default function ChessGame({ mode, playerColor = 'w', remoteMove, onMove, botDifficulty = 'medium', onGameOver }: Props) {
  const gameRef = useRef(new Chess());
  const [revision, setRevision] = useState(0);
  const [selected, setSelected] = useState<Square | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: Square; to: Square; premove: boolean } | null>(null);
  const [premove, setPremove] = useState<Premove | null>(null);
  const [showCheckmateCutscene, setShowCheckmateCutscene] = useState(false);
  const lastRemoteMoveRef = useRef('');
  const savedGameRef = useRef(false);
  const reportedResultRef = useRef(false);
  const game = gameRef.current;
  useEffect(() => {
    if (game.isCheckmate()) setShowCheckmateCutscene(true);
  }, [game, revision]);
  const legalMoves = useMemo(
    () => selected ? game.moves({ square: selected, verbose: true }) : [],
    // The game object is updated in place; revision refreshes its legal moves.
    [game, revision, selected],
  );
  const premoveMoves = useMemo(() => {
    if (!selected || mode !== 'online' || game.turn() === playerColor) return [];
    const fields = game.fen().split(' ');
    fields[1] = playerColor;
    fields[3] = '-';
    try {
      return new Chess(fields.join(' ')).moves({ square: selected, verbose: true });
    } catch {
      return [];
    }
  }, [game, mode, playerColor, revision, selected]);
  const targets = new Set(legalMoves.map((move) => move.to));
  const premoveTargets = new Set(premoveMoves.map((move) => move.to));
  const moves = game.history({ verbose: true });
  const whitePoints = moves.reduce((total, move) => {
    if (!move.captured) return total;
    const value = pieceValues[move.captured];
    return total + (move.color === 'w' ? value : -value);
  }, 0);
  const blackPoints = -whitePoints;
  const yourPoints = mode === 'online' && playerColor === 'b' ? blackPoints : whitePoints;

  useEffect(() => {
    if (!game.isGameOver() || reportedResultRef.current) return;
    reportedResultRef.current = true;
    const score = game.isDraw() ? 0.5 : game.turn() !== playerColor ? 1 : 0;
    onGameOver?.(score);
  }, [game, mode, onGameOver, playerColor, revision]);

  useEffect(() => {
    if (!game.isGameOver() || savedGameRef.current) return;
    savedGameRef.current = true;
    const result = game.isCheckmate()
      ? `${game.turn() === 'w' ? 'Black' : 'White'} won by checkmate`
      : game.isStalemate() ? 'Draw by stalemate' : 'Draw';
    void saveChessRecord({ mode, result, pgn: game.pgn(), white_points: whitePoints, black_points: blackPoints }).catch(() => {
      savedGameRef.current = false;
    });
  }, [blackPoints, game, mode, revision, whitePoints]);

  useEffect(() => {
    if (mode !== 'trainer' || game.turn() !== 'b' || game.isGameOver()) return;
    const timer = window.setTimeout(() => {
      const move = chooseBotMove(game, botDifficulty);
      if (move) game.move(move);
      setSelected(null);
      setRevision((value) => value + 1);
    }, 550);
    return () => window.clearTimeout(timer);
  }, [botDifficulty, game, mode, revision]);

  useEffect(() => {
    if (mode !== 'online' || !remoteMove || remoteMove.id === lastRemoteMoveRef.current) return;
    lastRemoteMoveRef.current = remoteMove.id;
    try {
      game.move({ from: remoteMove.from as Square, to: remoteMove.to as Square, promotion: remoteMove.promotion });
      setSelected(null);
      setRevision((value) => value + 1);
    } catch {
      // Ignore a stale or invalid network move and keep the board playable.
    }
  }, [game, mode, remoteMove]);

  useEffect(() => {
    if (!premove || mode !== 'online' || game.turn() !== playerColor || game.isGameOver()) return;
    setPremove(null);
    try {
      game.move(premove);
      onMove?.(premove);
    } catch {
      // The opponent changed the position, so this premove is no longer legal.
    }
    setSelected(null);
    setRevision((value) => value + 1);
  }, [game, mode, onMove, playerColor, premove, revision]);

  function startNewGame() {
    gameRef.current = new Chess();
    savedGameRef.current = false;
    reportedResultRef.current = false;
    setPendingPromotion(null);
    setPremove(null);
    setShowCheckmateCutscene(false);
    setSelected(null);
    setRevision((value) => value + 1);
  }

  function clickSquare(square: Square) {
    if (game.isGameOver()) return;
    const piece = game.get(square);
    const isPremoveTurn = mode === 'online' && game.turn() !== playerColor;
    if (selected && (targets.has(square) || premoveTargets.has(square))) {
      const movingPiece = game.get(selected);
      if (movingPiece?.type === 'p' && (square.endsWith('8') || square.endsWith('1'))) {
        setPendingPromotion({ from: selected, to: square, premove: isPremoveTurn });
        return;
      }
      const move = { from: selected, to: square, promotion: 'q' as const };
      if (isPremoveTurn) {
        setPremove(move);
        setSelected(null);
      } else playMove(move);
      return;
    }
    const canSelectPiece = mode === 'online'
      ? piece?.color === playerColor
      : piece?.color === game.turn() && (mode === 'local' || piece?.color === 'w');
    if (canSelectPiece) setSelected(square);
    else setSelected(null);
  }

  function playMove(move: { from: Square; to: Square; promotion: PromotionPiece }) {
    game.move(move);
    onMove?.(move);
    setPendingPromotion(null);
    setPremove(null);
    setSelected(null);
    setRevision((value) => value + 1);
  }

  const history = game.history();
  const board = game.board();
  const squares = Array.from({ length: 64 }, (_, index) => {
    const rowIndex = Math.floor(index / 8);
    const columnIndex = index % 8;
    const square = `${'abcdefgh'[columnIndex]}${8 - rowIndex}` as Square;
    return { piece: board[rowIndex][columnIndex], rowIndex, columnIndex, square };
  });
  return (
    <section className="chess-game" aria-label="Chess game">
      <div className="chess-game-header">
        <div>
          <p className="eyebrow">{mode === 'trainer' ? 'Play vs trainer' : mode === 'online' ? 'Online rated game' : 'Two players'}</p>
          <h2
            className={game.isCheckmate() ? 'chess-game-status--checkmate' : undefined}
            role={game.isCheckmate() ? 'alert' : undefined}
            aria-live="polite"
          >
            {getStatus(game, mode, playerColor)}
          </h2>
          <p>{mode === 'trainer' ? 'You play White. The trainer plays Black.' : mode === 'online' ? `You play ${playerColor === 'w' ? 'White' : 'Black'}.` : 'Take turns on one device. Pass it to Black after White moves.'}</p>
        </div>
        {mode !== 'online' && <button className="secondary" type="button" onClick={startNewGame}>New game</button>}
      </div>
      <div className="chess-board" role="grid" aria-label="Chess board">
        {squares.map(({ piece, rowIndex, columnIndex, square }) => {
          const isLight = (rowIndex + columnIndex) % 2 === 1;
          const showRank = columnIndex === 0;
          const showFile = rowIndex === 7;
          const isTarget = targets.has(square) || premoveTargets.has(square);
          const classes = [
            'chess-square', isLight ? 'chess-square--light' : 'chess-square--dark',
            selected === square ? 'chess-square--selected' : '',
            premove?.from === square ? 'chess-square--premove' : '',
            premove?.to === square ? 'chess-square--premove-target' : '',
            isTarget ? (piece ? 'chess-square--capture' : 'chess-square--target') : '',
          ].filter(Boolean).join(' ');
          return (
            <button className={classes} type="button" role="gridcell" key={square} onClick={() => clickSquare(square)} aria-label={`${square}${piece ? ` ${piece.color === 'w' ? 'white' : 'black'} ${piece.type}` : ''}`}>
              {showRank && <span className="chess-coordinate chess-coordinate--rank">{8 - rowIndex}</span>}
              {showFile && <span className="chess-coordinate chess-coordinate--file">{'abcdefgh'[columnIndex]}</span>}
              {piece && <ChessPiece type={piece.type} color={piece.color} />}
              {isTarget && !piece && <span className="chess-target-dot" />}
            </button>
          );
        })}
      </div>
      {pendingPromotion && <div className="promotion-dialog" role="dialog" aria-modal="true" aria-label="Choose a promotion piece"><strong>Promote pawn to</strong>{(['q', 'r', 'b', 'n'] as const).map((type) => <button type="button" key={type} onClick={() => {
        const move = { from: pendingPromotion.from, to: pendingPromotion.to, promotion: type };
        if (pendingPromotion.premove) {
          setPremove(move);
          setSelected(null);
          setPendingPromotion(null);
        } else playMove(move);
      }} aria-label={type === 'q' ? 'Queen' : type === 'r' ? 'Rook' : type === 'b' ? 'Bishop' : 'Knight'}><ChessPiece type={type} color={pendingPromotion.premove ? playerColor : game.turn()} /></button>)}<button className="secondary" type="button" onClick={() => setPendingPromotion(null)}>Cancel</button></div>}
      {premove && <p className="chess-premove-status" role="status">Premove queued. Click a square to replace it, or wait for the opponent.</p>}
      <div className="chess-capture-points" aria-live="polite">
        <strong>{mode === 'local' ? 'Capture points' : `Your points: ${yourPoints}`}</strong>
        <span>White: {whitePoints} · Black: {blackPoints}</span>
        <small>Taking a piece adds its value; losing one deducts it. Pawn 1 · Knight/Bishop 3 · Rook 5 · Queen 9</small>
      </div>
      {game.isGameOver() && <p className="chess-game-result">Game saved to your history: {game.isCheckmate() ? 'checkmate' : 'draw'}.</p>}
      <div className="chess-move-list"><strong>Moves</strong><span>{history.length ? history.slice(-8).join(' · ') : 'Make the first move.'}</span></div>
      {showCheckmateCutscene && game.isCheckmate() && (
        <div className="checkmate-cutscene" role="dialog" aria-modal="true" aria-labelledby="checkmate-title">
          <div className="checkmate-cutscene__content">
            <span className="checkmate-cutscene__crown" aria-hidden="true">♛</span>
            <p className="eyebrow">The final move</p>
            <h2 id="checkmate-title">CHECKMATE</h2>
            <p>{mode === 'local'
              ? `${game.turn() === 'w' ? 'White' : 'Black'}’s king is trapped.`
              : game.turn() === playerColor ? 'Your king is trapped.' : 'A brilliant victory!'}</p>
            <strong>{getStatus(game, mode, playerColor)}</strong>
            <button type="button" onClick={() => setShowCheckmateCutscene(false)}>Continue</button>
          </div>
        </div>
      )}
    </section>
  );
}
