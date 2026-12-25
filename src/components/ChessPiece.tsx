import type { PieceSymbol } from 'chess.js';

type Props = { type: PieceSymbol; color: 'w' | 'b' };
const symbols: Record<string, string> = { wk: '♔', wq: '♕', wr: '♖', wb: '♗', wn: '♘', wp: '♙', bk: '♚', bq: '♛', br: '♜', bb: '♝', bn: '♞', bp: '♟' };
const letters: Record<PieceSymbol, string> = { k: 'K', q: 'Q', r: 'R', b: 'B', n: 'N', p: 'P' };
const emoji: Record<string, string> = { wk: '👑', wq: '💎', wr: '🏰', wb: '🔱', wn: '🐴', wp: '⚪', bk: '👑', bq: '💎', br: '🏰', bb: '🔱', bn: '🐴', bp: '⚫' };

function RoyalShape({ type, color }: Props) {
  const fill = color === 'w' ? 'var(--chess-white)' : 'var(--chess-black)';
  const stroke = color === 'w' ? 'var(--chess-black)' : 'var(--chess-white)';
  const body = type === 'k' ? <><path d="M24 4v11M18.5 9.5h11"/><path d="M17 17h14l-2 8 5 12H14l5-12z"/><path d="M12 40h24v4H12z"/></>
    : type === 'q' ? <><path d="m14 17 3 10-3 10h20l-3-10 3-10-7 5-3-9-3 9z"/><circle cx="14" cy="15" r="2.5"/><circle cx="24" cy="10" r="2.5"/><circle cx="34" cy="15" r="2.5"/><path d="M12 40h24v4H12z"/></>
      : type === 'r' ? <><path d="M13 11h6v5h4v-5h6v5h4v-5h4v9l-3 4v13H12V24l-3-4v-9h4z"/><path d="M12 40h24v4H12z"/></>
        : type === 'b' ? <><path d="M24 7c8 5 10 11 5 17l5 12H14l5-12c-5-6-3-12 5-17z"/><path d="m20 15 8 8M12 40h24v4H12z"/></>
          : type === 'n' ? <><path d="M12 37c1-8 4-14 11-18l-4-7 6 3 5-5 2 8c5 4 7 10 6 19z"/><path d="M12 40h24v4H12z"/><circle cx="29" cy="19" r="1.5" fill={stroke}/></>
            : <><circle cx="24" cy="15" r="7"/><path d="M20 23h8l3 14H17zM12 40h24v4H12z"/></>;
  return <svg viewBox="0 0 48 48" aria-hidden="true" fill={fill} stroke={stroke} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">{body}</svg>;
}

export default function ChessPiece({ type, color }: Props) {
  const key = `${color}${type}`;
  return <span className={`chess-piece chess-piece--${color}`} data-piece-letter={letters[type]} data-piece-symbol={symbols[key]} data-piece-emoji={emoji[key]}>
    <span className="chess-piece-glyph">{symbols[key]}</span>
    <span className="chess-piece-letter">{color === 'w' ? letters[type] : letters[type].toLowerCase()}</span>
    <span className="chess-piece-emoji">{emoji[key]}</span>
    <span className="chess-piece-royal"><RoyalShape type={type} color={color} /></span>
    <span className="chess-piece-minimal">{letters[type]}</span>
  </span>;
}
