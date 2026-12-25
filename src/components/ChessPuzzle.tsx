import { useMemo, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import { RotateCcw, Sparkles } from 'lucide-react';
import ChessPiece from './ChessPiece';

type Props = { title: string; prompt: string; fen: string; from: Square; to: Square; explanation: string };

export default function ChessPuzzle({ title, prompt, fen, from, to, explanation }: Props) {
  const [game, setGame] = useState(() => new Chess(fen));
  const [selected, setSelected] = useState<Square | null>(null);
  const [solved, setSolved] = useState(false);
  const [message, setMessage] = useState('Pick a white piece, then choose its destination.');
  const moves = useMemo(() => selected ? game.moves({ square: selected, verbose: true }) : [], [game, selected, solved]);
  const targets = new Set(moves.map((move) => move.to));

  function clickSquare(square: Square) {
    if (solved) return;
    if (selected && targets.has(square)) {
      if (selected === from && square === to) {
        game.move({ from: selected, to: square, promotion: 'q' });
        setGame(new Chess(game.fen()));
        setSolved(true);
        setMessage(explanation);
      } else {
        setSelected(null);
        setMessage('That move is legal, but look for a stronger idea. Try again!');
      }
      return;
    }
    const piece = game.get(square);
    setSelected(piece?.color === 'w' ? square : null);
  }

  function reset() {
    setGame(new Chess(fen));
    setSelected(null);
    setSolved(false);
    setMessage('Pick a white piece, then choose its destination.');
  }

  return <article className={`chess-puzzle${solved ? ' chess-puzzle--solved' : ''}`}>
    <div className="chess-puzzle-heading"><div><p className="eyebrow">Board puzzle</p><h3>{title}</h3></div><button className="secondary" type="button" onClick={reset} aria-label="Reset puzzle"><RotateCcw size={17} /></button></div>
    <p>{prompt}</p>
    <div className="chess-puzzle-board" role="grid" aria-label={`${title} chess puzzle`}>
      {game.board().flatMap((row, rowIndex) => row.map((piece, columnIndex) => {
        const square = `${'abcdefgh'[columnIndex]}${8 - rowIndex}` as Square;
        const isLight = (rowIndex + columnIndex) % 2 === 1;
        const className = ['chess-puzzle-square', isLight ? 'chess-puzzle-square--light' : 'chess-puzzle-square--dark', selected === square ? 'chess-puzzle-square--selected' : '', targets.has(square) ? 'chess-puzzle-square--target' : ''].filter(Boolean).join(' ');
        return <button key={square} type="button" className={className} role="gridcell" aria-label={`${square}${piece ? ` ${piece.color === 'w' ? 'white' : 'black'} ${piece.type}` : ''}`} onClick={() => clickSquare(square)}>{piece && <ChessPiece type={piece.type} color={piece.color} />}</button>;
      }))}
    </div>
    <p className={solved ? 'chess-puzzle-message chess-puzzle-message--success' : 'chess-puzzle-message'} aria-live="polite">{solved && <Sparkles size={17} aria-hidden="true" />}{message}</p>
  </article>;
}
