const DEFAULT_ELO = 1200;
const K_FACTOR = 32;

export function loadChessElo(playerKey: string): number {
  const saved = Number(localStorage.getItem(`chess-elo:${playerKey}`));
  return Number.isFinite(saved) && saved >= 100 ? Math.round(saved) : DEFAULT_ELO;
}

export function updateChessElo(playerKey: string, opponentElo: number, score: 0 | 0.5 | 1): number {
  const current = loadChessElo(playerKey);
  const expected = 1 / (1 + 10 ** ((opponentElo - current) / 400));
  const next = Math.max(100, Math.round(current + K_FACTOR * (score - expected)));
  localStorage.setItem(`chess-elo:${playerKey}`, String(next));
  return next;
}
