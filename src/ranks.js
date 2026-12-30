// In-game rank names, highest first. Position = the level in the stronghold; LEVEL below maps Blizzard's API rank numbers (0 = guild master) onto it.
// Everyone past the end of the list shares the ground level as BELOW. To move an API rank, change LEVEL.
export const RANK_NAMES = ['Commander', 'Captain', 'Officer', 'Sergeant'];
const BELOW = 'Member';
// API rank -> level. API ranks 1 and 2 both stand on the Captain level (rank 1 is only used by a bank alt).
const LEVEL = [0, 1, 1, 2, 3];
export const tierOf = rank => LEVEL[rank] ?? RANK_NAMES.length;
export const isGround = tier => tier >= RANK_NAMES.length;
export const rankName = tier => RANK_NAMES[tier] ?? BELOW;

const METAL = ['#ffd04a', '#ff9d4d', '#e4ecf6', '#7fbcf0', '#c98a58', '#b9a58c'];
export const rankColor = tier => isGround(tier) ? '#b08a62' : METAL[Math.min(tier, METAL.length - 1)];

/** Rank crest: a crown for the guild master, then a horned shield with fewer chevrons for each step down; members get a plain shield with a bolt. Drawn centred at 0,0 in a box about 2r wide. */
export function crest(g, r, rank) { // rank = tier
  const c = rankColor(rank), P = pts => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x * r, y * r) : g.moveTo(x * r, y * r)); g.closePath(); };
  if (!isGround(rank)) for (const q of [-1, 1]) { g.fillStyle = '#efe3c4'; g.beginPath(); g.moveTo(q * 0.5 * r, -0.62 * r); g.quadraticCurveTo(q * 1.02 * r, -0.55 * r, q * 0.92 * r, -1.02 * r); g.quadraticCurveTo(q * 1.3 * r, -0.2 * r, q * 0.55 * r, -0.2 * r); g.fill(); }
  g.fillStyle = c; P([[-0.72, -0.72], [0, -0.9], [0.72, -0.72], [0.66, 0.2], [0, 0.95], [-0.66, 0.2]]); g.fill();
  g.fillStyle = rank === 0 ? '#7a120c' : '#1d1214';
  if (rank === 0) { P([[-0.56, -0.58], [0, -0.73], [0.56, -0.58], [0.51, 0.13], [0, 0.73], [-0.51, 0.13]]); g.fill(); g.fillStyle = c; P([[-0.4, 0.2], [-0.46, -0.36], [-0.2, -0.1], [0, -0.5], [0.2, -0.1], [0.46, -0.36], [0.4, 0.2]]); g.fill(); g.fillRect(-0.4 * r, 0.27 * r, 0.8 * r, 0.12 * r); }
  else if (isGround(rank)) { P([[0.12, -0.62], [-0.3, 0.06], [-0.05, 0.06], [-0.14, 0.6], [0.3, -0.12], [0.05, -0.12]]); g.fill(); }
  else { const n = RANK_NAMES.length - rank, top = -0.02 - (n - 1) * 0.15; for (let i = 0; i < n; i++) { const y = top + i * 0.3; P([[-0.44, y - 0.18], [0, y + 0.06], [0.44, y - 0.18], [0.44, y + 0.02], [0, y + 0.27], [-0.44, y + 0.02]]); g.fill(); } }
}
const made = new Map();
export function crestUrl(rank) {
  if (!made.has(rank)) { const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.translate(48, 50); crest(g, 42, rank); made.set(rank, c.toDataURL()); }
  return made.get(rank);
}
