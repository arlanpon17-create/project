import { useEffect, useState } from 'react';
import { Crosshair, Crown, Hand, MousePointer2, Paintbrush, RotateCcw } from 'lucide-react';
import { saveCloudPlayerField } from '../lib/playerCloudState';

type CursorStyle = 'default' | 'pointer' | 'crosshair' | 'grab' | 'chess';
type PieceStyle = 'classic' | 'serif' | 'mono' | 'outline' | 'royal' | 'letters' | 'minimal' | 'emoji';
type ThemeMode = 'light' | 'dark';
type DesignSettings = {
  bg: string; panel: string; ink: string; muted: string; subtle: string;
  panelSoft: string; line: string; lineStrong: string; accent: string; accentHover: string;
  reward: string; boardLight: string; boardDark: string; boardSelected: string; boardTarget: string; boardFrame: string;
  chessWhite: string; chessBlack: string; buttonInk: string;
  cursor: CursorStyle; pieceStyle: PieceStyle; themeMode: ThemeMode;
};
type ColorKey = Exclude<keyof DesignSettings, 'cursor' | 'pieceStyle' | 'themeMode'>;

const storageKey = 'language-quest-design';
const defaultDesign: DesignSettings = {
  bg: '#f2f6fc', panel: '#ffffff', ink: '#15243a', muted: '#43546b', subtle: '#66778f',
  panelSoft: '#f5f8fd', line: '#dce5f1', lineStrong: '#c7d5e8', accent: '#2864c5', accentHover: '#174b9f',
  reward: '#d49a25', boardLight: '#eeeed2', boardDark: '#779556', boardSelected: '#cdd16a', boardTarget: '#b9c98d', boardFrame: '#51463d',
  chessWhite: '#fffdf6', chessBlack: '#211c18', buttonInk: '#ffffff', cursor: 'default', pieceStyle: 'classic', themeMode: 'light',
};

const colorControls: Array<{ key: ColorKey; label: string }> = [
  { key: 'bg', label: 'App background' }, { key: 'panel', label: 'Cards' },
  { key: 'ink', label: 'Main text' }, { key: 'muted', label: 'Secondary text' },
  { key: 'panelSoft', label: 'Soft panels' }, { key: 'line', label: 'Borders' },
  { key: 'accent', label: 'Buttons and accents' }, { key: 'reward', label: 'Rewards' },
  { key: 'boardLight', label: 'Board light squares' }, { key: 'boardDark', label: 'Board dark squares' },
  { key: 'boardSelected', label: 'Selected square' }, { key: 'boardTarget', label: 'Legal move square' },
  { key: 'boardFrame', label: 'Board frame' },
  { key: 'chessWhite', label: 'White chess pieces' }, { key: 'chessBlack', label: 'Black chess pieces' },
];
const cursorOptions = [
  { value: 'default', label: 'Classic arrow', icon: MousePointer2 },
  { value: 'pointer', label: 'Pointer', icon: Hand },
  { value: 'crosshair', label: 'Crosshair', icon: Crosshair },
  { value: 'grab', label: 'Grab hand', icon: Hand },
  { value: 'chess', label: 'Chess knight', icon: Crown },
] as const;

function makePalette(name: string, overrides: Partial<DesignSettings>) {
  return { name, design: { ...defaultDesign, ...overrides } };
}

const palettes = [
  makePalette('Sky', {}),
  makePalette('Forest', { bg: '#edf5ef', panel: '#fbfff9', ink: '#18271f', muted: '#42564a', subtle: '#647a6a', panelSoft: '#e7f0e8', line: '#d1e1d4', lineStrong: '#bfd2c3', accent: '#287a54', accentHover: '#1e603f', boardLight: '#f0f2df', boardDark: '#78966c', boardSelected: '#c6d987', boardTarget: '#bbd2a7', boardFrame: '#31483a', chessWhite: '#fffef3', chessBlack: '#17271d' }),
  makePalette('Rose', { bg: '#faf1f5', panel: '#fffafd', ink: '#2a1a23', muted: '#5b4652', subtle: '#806c78', panelSoft: '#f5e7ee', line: '#ead7e1', lineStrong: '#d9c1cf', accent: '#b74671', accentHover: '#913558', boardLight: '#f4e8df', boardDark: '#ad7183', boardSelected: '#e3a7ad', boardTarget: '#d7a6ac', boardFrame: '#513541', chessWhite: '#fff9f5', chessBlack: '#321b28' }),
  makePalette('Lavender', { bg: '#f3f0fa', panel: '#fffefe', ink: '#26213a', muted: '#514a69', subtle: '#756e8c', panelSoft: '#ebe6f6', line: '#ddd5ef', lineStrong: '#c9bee4', accent: '#7257b8', accentHover: '#594294', boardLight: '#eee9f6', boardDark: '#8376aa', boardSelected: '#d3c276', boardTarget: '#b2a9cd', boardFrame: '#3d3558', chessWhite: '#fffdf9', chessBlack: '#211d32' }),
  makePalette('Mint', { bg: '#edf8f5', panel: '#fcfffe', ink: '#18302d', muted: '#3e5b56', subtle: '#67817c', panelSoft: '#e2f1ed', line: '#cfe4de', lineStrong: '#b7d4cb', accent: '#238b78', accentHover: '#176d5d', boardLight: '#e7f1dc', boardDark: '#6e9b83', boardSelected: '#d2d779', boardTarget: '#abc9ad', boardFrame: '#314d42', chessWhite: '#fffef7', chessBlack: '#18302d' }),
  makePalette('Sunset', { bg: '#fbf2e9', panel: '#fffdfa', ink: '#33241d', muted: '#654a3e', subtle: '#927465', panelSoft: '#f5e7d9', line: '#ead6c5', lineStrong: '#d9bea7', accent: '#c56838', accentHover: '#9c4c28', reward: '#d99a27', boardLight: '#f4e7cf', boardDark: '#bd8056', boardSelected: '#e6c36c', boardTarget: '#dbad7c', boardFrame: '#593c2d', chessWhite: '#fffaf1', chessBlack: '#2e2018' }),
  makePalette('Sakura', { bg: '#fff3f6', panel: '#fffefe', ink: '#351c2a', muted: '#684458', subtle: '#98758a', panelSoft: '#f8e4eb', line: '#efd2dd', lineStrong: '#dfb8c7', accent: '#cf5c85', accentHover: '#a84267', boardLight: '#f5e9e8', boardDark: '#bd8490', boardSelected: '#e6bf77', boardTarget: '#d7abb2', boardFrame: '#54323d', chessWhite: '#fffaf6', chessBlack: '#321c29' }),
  makePalette('Slate', { bg: '#edf0f4', panel: '#fbfcfe', ink: '#1e2937', muted: '#475568', subtle: '#728095', panelSoft: '#e4e9ef', line: '#d0d8e2', lineStrong: '#b8c4d2', accent: '#536f91', accentHover: '#3c5573', boardLight: '#e3e8e9', boardDark: '#708797', boardSelected: '#d5c773', boardTarget: '#aebec4', boardFrame: '#344451', chessWhite: '#fffefa', chessBlack: '#1d2934' }),
  makePalette('Cocoa', { bg: '#f7f1ec', panel: '#fffdfa', ink: '#30241e', muted: '#5c4a40', subtle: '#88766b', panelSoft: '#eee4da', line: '#e0d1c4', lineStrong: '#cfbba9', accent: '#906149', accentHover: '#704832', reward: '#c18a35', boardLight: '#eee1c8', boardDark: '#9b7558', boardSelected: '#dcc16f', boardTarget: '#c7aa82', boardFrame: '#4b382b', chessWhite: '#fffaf0', chessBlack: '#2b201a' }),
  makePalette('Night Sky', { bg: '#182138', panel: '#222f49', ink: '#f2f5ff', muted: '#c4cce0', subtle: '#9aa8c4', panelSoft: '#2d3b58', line: '#3d4d6c', lineStrong: '#536584', accent: '#8a9ff0', accentHover: '#6d84d6', reward: '#e8bc60', boardLight: '#c6cee3', boardDark: '#606d9b', boardSelected: '#e8cb7a', boardTarget: '#8d97bd', boardFrame: '#d7def1', chessWhite: '#fffefa', chessBlack: '#202941', buttonInk: '#172039', themeMode: 'dark' }),
  makePalette('Aurora', { bg: '#edf6f8', panel: '#fcffff', ink: '#183037', muted: '#3f5c63', subtle: '#718990', panelSoft: '#e0eef1', line: '#cbe0e5', lineStrong: '#afcbd2', accent: '#247c91', accentHover: '#1b6173', reward: '#bd8f45', boardLight: '#e7f0e6', boardDark: '#66949a', boardSelected: '#ddc76e', boardTarget: '#a9c5bc', boardFrame: '#304e56', chessWhite: '#fffefa', chessBlack: '#173039' }),
  makePalette('Midnight', { bg: '#111827', panel: '#1c2636', ink: '#edf3ff', muted: '#c3cee0', subtle: '#98a7bf', panelSoft: '#253247', line: '#35445b', lineStrong: '#52627b', accent: '#75a9ff', accentHover: '#518de8', reward: '#f2bd52', boardLight: '#b9c8d9', boardDark: '#526d8c', boardSelected: '#e8c66d', boardTarget: '#7f99ad', boardFrame: '#d1dced', chessWhite: '#ffffff', chessBlack: '#111827', buttonInk: '#101c2d', themeMode: 'dark' }),
];

function readDesign(): DesignSettings {
  try {
    const saved = localStorage.getItem(storageKey);
    if (!saved) return defaultDesign;
    const design = { ...defaultDesign, ...JSON.parse(saved) } as DesignSettings;
    if ((design.pieceStyle as string) === 'pixel') design.pieceStyle = 'mono';
    if (!['classic', 'serif', 'mono', 'outline', 'royal', 'letters', 'minimal', 'emoji'].includes(design.pieceStyle)) design.pieceStyle = 'classic';
    return design;
  } catch {
    return defaultDesign;
  }
}

function applyDesign(design: DesignSettings) {
  const root = document.documentElement;
  const variables: Record<ColorKey, string> = {
    bg: '--bg', panel: '--panel', ink: '--ink', muted: '--muted', subtle: '--subtle',
    panelSoft: '--panel-soft', line: '--line', lineStrong: '--line-strong', accent: '--accent',
    accentHover: '--accent-hover', reward: '--gold', boardLight: '--chess-light', boardDark: '--chess-dark',
    boardSelected: '--chess-selected', boardTarget: '--chess-target', boardFrame: '--chess-frame',
    chessWhite: '--chess-white', chessBlack: '--chess-black', buttonInk: '--button-ink',
  };
  for (const key of Object.keys(variables) as ColorKey[]) root.style.setProperty(variables[key], design[key]);
  root.style.setProperty('--panel-strong', design.panelSoft);
  root.style.setProperty('--panel-dark', design.themeMode === 'dark' ? '#0b1220' : '#181715');
  root.style.setProperty('--panel-dark-soft', design.themeMode === 'dark' ? '#172235' : '#252320');
  root.style.setProperty('--accent-focus', `${design.accent}33`);
  const chessCursor = 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'32\' height=\'32\' viewBox=\'0 0 32 32\'%3E%3Ctext x=\'2\' y=\'25\' font-size=\'26\' fill=\'%232864c5\'%3E%E2%99%9E%3C/text%3E%3C/svg%3E") 4 4, pointer';
  const cursor = design.cursor === 'chess' ? chessCursor : design.cursor;
  root.style.setProperty('--app-cursor', design.cursor === 'default' ? 'default' : cursor);
  root.style.setProperty('--action-cursor', design.cursor === 'default' ? 'pointer' : cursor);
  root.style.setProperty('--active-cursor', design.cursor === 'grab' ? 'grabbing' : cursor);
  root.dataset.chessPieces = design.pieceStyle;
  root.style.setProperty('--chess-piece-font', design.pieceStyle === 'serif'
    ? 'Georgia, "Noto Sans Symbols 2", serif'
    : design.pieceStyle === 'mono' ? '"DejaVu Sans Mono", "Noto Sans Symbols 2", monospace' : '"Segoe UI Symbol", "Noto Sans Symbols 2", sans-serif');
  root.dataset.theme = design.themeMode;
}

export default function DesignEditor({ userId }: { userId?: string }) {
  const [design, setDesign] = useState<DesignSettings>(() => readDesign());

  useEffect(() => {
    applyDesign(design);
    localStorage.setItem(storageKey, JSON.stringify(design));
    if (userId) void saveCloudPlayerField(userId, 'app_design', design).catch(() => undefined);
  }, [design, userId]);

  function updateColor(key: ColorKey, value: string) {
    setDesign((current) => ({ ...current, [key]: value }));
  }

  function usePalette(palette: DesignSettings) {
    setDesign((current) => ({ ...current, ...palette }));
  }

  return (
    <section className="design-editor" aria-label="Design editor">
      <div className="design-editor-header">
        <strong><Paintbrush aria-hidden="true" size={18} /> App themes</strong>
        <button className="secondary" type="button" onClick={() => setDesign(defaultDesign)}>
          <span className="button-label"><RotateCcw aria-hidden="true" size={18} /><span>Reset</span></span>
        </button>
      </div>
      <p>Choose a theme for the whole app, including chess squares and pieces.</p>
      <div className="palette-row" aria-label="App themes">
        {palettes.map((palette) => (
          <button className="palette-button" type="button" key={palette.name} onClick={() => usePalette(palette.design)}>
            <span>{palette.name}</span>
            <span className="palette-swatches" aria-hidden="true">
              <i style={{ background: palette.design.bg }} /><i style={{ background: palette.design.accent }} />
              <i style={{ background: palette.design.boardDark }} />
            </span>
          </button>
        ))}
      </div>
      <div className="design-grid">
        {colorControls.map((control) => (
          <label key={control.key}>
            <span>{control.label}</span>
            <input type="color" value={design[control.key]} onChange={(event) => updateColor(control.key, event.target.value)} />
          </label>
        ))}
        <label>
          <span>Chess piece design</span>
          <select value={design.pieceStyle} onChange={(event) => setDesign((current) => ({ ...current, pieceStyle: event.target.value as PieceStyle }))}>
            <option value="classic">Classic symbols</option><option value="royal">Royal silhouettes</option><option value="letters">Badge letters</option><option value="minimal">Minimal letters</option><option value="outline">Outline symbols</option><option value="emoji">Emoji pieces</option><option value="serif">Serif symbols</option><option value="mono">Pixel monospace</option>
          </select>
        </label>
      </div>
      <div className="cursor-design" role="group" aria-label="Cursor designs">
        <strong><MousePointer2 aria-hidden="true" size={16} /> Cursor design</strong>
        <div>{cursorOptions.map(({ value, label, icon: Icon }) => <button className={design.cursor === value ? 'cursor-option cursor-option--active' : 'cursor-option'} type="button" aria-pressed={design.cursor === value} key={value} onClick={() => setDesign((current) => ({ ...current, cursor: value }))}><Icon aria-hidden="true" size={18} /><span>{label}</span></button>)}</div>
      </div>
    </section>
  );
}
