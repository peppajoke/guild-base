// Rank display names, keyed by the rank number Blizzard's API returns (0 = guild master).
// The API has no titles. Add the in-game ones here, for example 2: 'Officer'. Anything missing shows as "Rank N".
export const RANK_NAMES = { 0: 'Guild Master' };
export const rankName = r => RANK_NAMES[r] ?? `Rank ${r}`;

const METAL = ['#ffd04a', '#ffa65c', '#e4ecf6', '#8fc3ec', '#d58d4c', '#c4553c', '#a3a0ab', '#8f7d5e', '#7f8a66', '#7a6353'];
export const rankColor = r => METAL[Math.min(r, METAL.length - 1)];

/** Rank crest: a horned shield with the rank number; a crown for the guild master. Drawn centred at 0,0 in a box about 2r wide. */
export function crest(g, r, rank) {
  const c = rankColor(rank), P = pts => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x * r, y * r) : g.moveTo(x * r, y * r)); g.closePath(); };
  if (rank <= 3) for (const q of [-1, 1]) { g.fillStyle = '#efe3c4'; g.beginPath(); g.moveTo(q * 0.5 * r, -0.62 * r); g.quadraticCurveTo(q * 1.02 * r, -0.55 * r, q * 0.92 * r, -1.02 * r); g.quadraticCurveTo(q * 1.3 * r, -0.2 * r, q * 0.55 * r, -0.2 * r); g.fill(); }
  g.fillStyle = c; P([[-0.72, -0.72], [0, -0.9], [0.72, -0.72], [0.66, 0.2], [0, 0.95], [-0.66, 0.2]]); g.fill();
  g.fillStyle = rank === 0 ? '#7a120c' : '#1d1214';
  if (rank === 0) { P([[-0.56, -0.58], [0, -0.73], [0.56, -0.58], [0.51, 0.13], [0, 0.73], [-0.51, 0.13]]); g.fill(); g.fillStyle = c; P([[-0.4, 0.2], [-0.46, -0.36], [-0.2, -0.1], [0, -0.5], [0.2, -0.1], [0.46, -0.36], [0.4, 0.2]]); g.fill(); g.fillRect(-0.4 * r, 0.27 * r, 0.8 * r, 0.12 * r); }
  else { g.font = `700 ${(rank > 9 ? 0.95 : 1.2) * r}px Arial, Helvetica, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(String(rank), 0, 0.36 * r); }
}
const made = new Map();
export function crestUrl(rank) {
  if (!made.has(rank)) { const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.translate(48, 50); crest(g, 42, rank); made.set(rank, c.toDataURL()); }
  return made.get(rank);
}
