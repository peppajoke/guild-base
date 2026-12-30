// The guild's ranks, highest first. Position = "tier", used for order, crests, buttons and roster groups.
// lair: stands in its own place beside the stronghold instead of on the staircase. chevrons: marks on the crest.
const RANKS = [
  { name: 'Commander', color: '#ffd04a' },
  { name: 'Captain', color: '#ff9d4d', chevrons: 3 },
  { name: 'Officer', color: '#e4ecf6', chevrons: 2 },
  { name: 'The Killer', color: '#9dff4a', lair: true },
  { name: 'Sergeant', color: '#7fbcf0', chevrons: 1 },
  { name: 'Member', color: '#b08a62' }, // the last entry is the ground level and takes every API rank not listed in LEVEL
];
// Blizzard API rank number (0 = guild master) -> tier. To move an API rank, change it here.
const LEVEL = [0, 1, 1, 2, 3, 4];
const LAST = RANKS.length - 1;
export const tierOf = rank => LEVEL[rank] ?? LAST;
export const isGround = tier => tier >= LAST;
export const LAIR = RANKS.findIndex(r => r.lair);
export const rankName = tier => RANKS[tier].name;
export const rankColor = tier => RANKS[tier].color;

/** Rank crest: a crown for the guild master, then a horned shield with fewer chevrons for each step down; members get a plain shield with a bolt. The Killer gets a jagged eye. Drawn centred at 0,0 in a box about 2r wide. */
export function crest(g, r, rank) { // rank = tier
  const c = rankColor(rank), P = pts => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x * r, y * r) : g.moveTo(x * r, y * r)); g.closePath(); };
  if (rank === LAIR) {
    const saw = Array.from({ length: 22 }, (_, i) => { const a = i / 22 * Math.PI * 2 - 0.2, R = i % 2 ? 0.7 : i % 4 ? 0.92 : 1.02; return [Math.cos(a) * R, Math.sin(a) * R]; });
    g.fillStyle = c; P(saw); g.fill(); g.fillStyle = '#10160c'; g.beginPath(); g.arc(0, 0, r * 0.6, 0, 7); g.fill();
    g.fillStyle = c; g.beginPath(); g.moveTo(-0.54 * r, 0.02 * r); g.quadraticCurveTo(0, -0.62 * r, 0.54 * r, 0.02 * r); g.quadraticCurveTo(0, 0.56 * r, -0.54 * r, 0.02 * r); g.fill();
    g.fillStyle = '#c4140c'; g.beginPath(); g.arc(0, 0, r * 0.25, 0, 7); g.fill(); g.fillStyle = '#10160c'; g.beginPath(); g.ellipse(0, 0, r * 0.075, r * 0.24, 0, 0, 7); g.fill();
    return;
  }
  if (!isGround(rank)) for (const q of [-1, 1]) { g.fillStyle = '#efe3c4'; g.beginPath(); g.moveTo(q * 0.5 * r, -0.62 * r); g.quadraticCurveTo(q * 1.02 * r, -0.55 * r, q * 0.92 * r, -1.02 * r); g.quadraticCurveTo(q * 1.3 * r, -0.2 * r, q * 0.55 * r, -0.2 * r); g.fill(); }
  g.fillStyle = c; P([[-0.72, -0.72], [0, -0.9], [0.72, -0.72], [0.66, 0.2], [0, 0.95], [-0.66, 0.2]]); g.fill();
  g.fillStyle = rank === 0 ? '#7a120c' : '#1d1214';
  if (rank === 0) { P([[-0.56, -0.58], [0, -0.73], [0.56, -0.58], [0.51, 0.13], [0, 0.73], [-0.51, 0.13]]); g.fill(); g.fillStyle = c; P([[-0.4, 0.2], [-0.46, -0.36], [-0.2, -0.1], [0, -0.5], [0.2, -0.1], [0.46, -0.36], [0.4, 0.2]]); g.fill(); g.fillRect(-0.4 * r, 0.27 * r, 0.8 * r, 0.12 * r); }
  else if (isGround(rank)) { P([[0.12, -0.62], [-0.3, 0.06], [-0.05, 0.06], [-0.14, 0.6], [0.3, -0.12], [0.05, -0.12]]); g.fill(); }
  else { const n = RANKS[rank].chevrons, top = -0.02 - (n - 1) * 0.15; for (let i = 0; i < n; i++) { const y = top + i * 0.3; P([[-0.44, y - 0.18], [0, y + 0.06], [0.44, y - 0.18], [0.44, y + 0.02], [0, y + 0.27], [-0.44, y + 0.02]]); g.fill(); } }
}
const made = new Map();
export function crestUrl(rank) {
  if (!made.has(rank)) { const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.translate(48, 50); crest(g, 42, rank); made.set(rank, c.toDataURL()); }
  return made.get(rank);
}
