import { useEffect, useState } from 'react';
import ChessPiece from './ChessPiece';
import { saveCloudPlayerField } from '../lib/playerCloudState';

type ChessTheme = { name: string; light: string; dark: string; selected: string; target: string; frame: string; white: string; black: string };
type PieceStyle = 'classic' | 'serif' | 'mono' | 'outline' | 'royal' | 'letters' | 'minimal' | 'emoji';
type SavedChessDesign = { theme: string; pieceStyle: PieceStyle };
const storageKey = 'language-quest-chess-design';
const pieceStyles: PieceStyle[] = ['classic', 'serif', 'mono', 'outline', 'royal', 'letters', 'minimal', 'emoji'];
const themes: ChessTheme[] = [
  { name: 'Classic', light: '#eeeed2', dark: '#779556', selected: '#cdd16a', target: '#b9c98d', frame: '#51463d', white: '#fffdf6', black: '#211c18' },
  { name: 'Blue', light: '#dce8f5', dark: '#5a83b1', selected: '#efcc70', target: '#a9bfd7', frame: '#29415d', white: '#ffffff', black: '#142237' },
  { name: 'Forest', light: '#e3edda', dark: '#62856a', selected: '#d9c66c', target: '#a4bd9f', frame: '#294532', white: '#fffef2', black: '#17291c' },
  { name: 'Berry', light: '#f3e3e9', dark: '#a96c82', selected: '#e7c371', target: '#d4a5b2', frame: '#573545', white: '#fffaf6', black: '#321c29' },
  { name: 'Sunset', light: '#f5e6cf', dark: '#bd8056', selected: '#e8c56d', target: '#d7aa7b', frame: '#543929', white: '#fffaf0', black: '#2e2018' },
  { name: 'Stone', light: '#e5e7e7', dark: '#74838c', selected: '#dfc96d', target: '#b5c0c2', frame: '#35444b', white: '#fffefa', black: '#1d282e' },
  { name: 'Night', light: '#bdc9dc', dark: '#506789', selected: '#e8c66d', target: '#8295b2', frame: '#27344b', white: '#ffffff', black: '#121a28' },
  { name: 'Candy', light: '#f6e8f2', dark: '#a681ac', selected: '#f0cb6d', target: '#d0afd0', frame: '#52385a', white: '#fffaff', black: '#281b30' },
];

function readSavedDesign(): SavedChessDesign {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) ?? '{}') as Partial<SavedChessDesign>;
    const theme = themes.some((item) => item.name === value.theme) ? value.theme as string : 'Classic';
    const pieceStyle = pieceStyles.includes(value.pieceStyle as PieceStyle) ? value.pieceStyle as PieceStyle : 'classic';
    return { theme, pieceStyle };
  } catch {
    return { theme: 'Classic', pieceStyle: 'classic' };
  }
}

function applyTheme(theme: ChessTheme, pieceStyle: PieceStyle) {
  const root = document.documentElement;
  root.style.setProperty('--chess-light', theme.light);
  root.style.setProperty('--chess-dark', theme.dark);
  root.style.setProperty('--chess-selected', theme.selected);
  root.style.setProperty('--chess-target', theme.target);
  root.style.setProperty('--chess-frame', theme.frame);
  root.style.setProperty('--chess-white', theme.white);
  root.style.setProperty('--chess-black', theme.black);
  root.dataset.chessPieces = pieceStyle;
  root.style.setProperty('--chess-piece-font', pieceStyle === 'serif'
    ? 'Georgia, "Noto Sans Symbols 2", serif'
    : pieceStyle === 'mono' ? '"DejaVu Sans Mono", "Noto Sans Symbols 2", monospace' : '"Segoe UI Symbol", "Noto Sans Symbols 2", sans-serif');
}

export default function ChessThemePicker({ userId }: { userId?: string }) {
  const [design, setDesign] = useState<SavedChessDesign>(readSavedDesign);
  const selectedTheme = themes.find((theme) => theme.name === design.theme) ?? themes[0];

  useEffect(() => {
    applyTheme(selectedTheme, design.pieceStyle);
    localStorage.setItem(storageKey, JSON.stringify(design));
    if (userId) void saveCloudPlayerField(userId, 'chess_design', design).catch(() => undefined);
  }, [design, selectedTheme, userId]);

  function setPieceStyle(pieceStyle: PieceStyle) {
    document.documentElement.dataset.chessPieces = pieceStyle;
    setDesign((current) => ({ ...current, pieceStyle }));
  }

  return <section className="chess-theme-picker" aria-label="Chess appearance">
    <div><p className="eyebrow">Make it yours</p><strong>Chess board & pieces</strong></div>
    <div className="chess-theme-options" aria-label="Chess board themes">
      {themes.map((theme) => <button className={design.theme === theme.name ? 'chess-theme-option chess-theme-option--active' : 'chess-theme-option'} type="button" key={theme.name} aria-pressed={design.theme === theme.name} onClick={() => setDesign((current) => ({ ...current, theme: theme.name }))}>
        <span className="chess-theme-preview" aria-hidden="true"><i style={{ background: theme.light }} /><i style={{ background: theme.dark }} /><i style={{ background: theme.dark }} /><i style={{ background: theme.light }} /></span>
        <span>{theme.name}</span>
      </button>)}
    </div>
    <div className="chess-piece-design-row">
      <label className="chess-piece-style">Chess piece design<select value={design.pieceStyle} onChange={(event) => setPieceStyle(event.target.value as PieceStyle)}>
        <option value="classic">Classic symbols</option><option value="royal">Royal silhouettes</option><option value="letters">Badge letters</option><option value="minimal">Minimal letters</option><option value="outline">Outline symbols</option><option value="emoji">Emoji pieces</option><option value="serif">Serif symbols</option><option value="mono">Pixel monospace</option>
      </select></label>
      <div className="chess-piece-design-preview" aria-label="Piece style preview">{(['k', 'q', 'r', 'b', 'n', 'p'] as const).map((type) => <ChessPiece key={type} type={type} color="w" />)}</div>
    </div>
  </section>;
}
