// Turns live ranks into a terraced stronghold. Every named rank that has somebody gets its own level, highest on top; everyone else shares the broad ground level. The Killer is not on the staircase at all: see placeLair.
// The camera angle is fixed, so "nobody hides anybody" is solved here in screen space: each person claims a box
// (figure plus name) and each level is pushed forward until its boxes clear everything placed before it.
export const PITCH = 0.72; // the camera's one fixed angle, radians below horizontal
import { isGround } from './ranks.js';
const GRAND = [[1.6, 0.7], [1.42, 0.5], [1.3, 0.38], [1.12, 0]]; // figure size and plinth height, from the top level down
const SIN = Math.sin(PITCH), COS = Math.cos(PITCH);
const hit = (a, b) => a[0] < b[1] && a[1] > b[0] && a[2] < b[3] && a[3] > b[2];

function rowsFor(n, cap, cw) { // possible x positions for n people in one row
  const out = [];
  for (const k of [1, 1.2, 1.5, 1.9, 2.4]) for (const gap of [0, 4.6, 7.5]) {
    if (gap && (n % 2 || gap <= cw * k)) continue;
    const s = cw * k, xs = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * s + (gap ? Math.sign(i - (n - 1) / 2) * (gap - s) / 2 : 0));
    if (n === 1 || xs[n - 1] - xs[0] + cw <= cap) out.push(xs);
  }
  return out;
}

function attempt(ranks, cap, at, narrow) { // px = expected pixels per metre, which decides how much room a name needs
  const px = Math.max(at, narrow ? 20 : 13); // on small screens names give way (they appear on zooming in), people do not
  const name = Math.min(1.3, Math.max(0.86, px / 26)) / px, lh = 28 * name, grow = narrow ? 0.75 : 1.7;
  const tiers = [], boxes = []; let v = 0, drop = 0, hw = Math.min(6.6, 3.4 + cap * 0.08);
  ranks.forEach(({ rank, list }, i) => {
    const step = i === 0 ? 0 : i === 1 ? 3.6 : 3; drop += step;
    const [size, plinth] = isGround(rank) ? [1, 0] : GRAND[Math.min(i, GRAND.length - 1)];
    const folk = list.map(p => ({ p, size, w: Math.max(p.w * 0.85 * size, (Math.max(...p.m.name.split(' ').map(q => q.length)) * 7.4 + 8) * name), h: p.h * size }));
    const cw = Math.max(...folk.map(f => f.w)) + 0.35, per = Math.max(1, Math.floor((cap - cw) / cw) + 1), R = Math.ceil(list.length / per);
    const tier = { rank, i, drop, plinth, n: list.length, folk: [], v0: 0 }; let at = 0;
    for (let r = 0; r < R; r++) {
      const m = Math.floor(list.length / R) + (r >= R - list.length % R ? 1 : 0), row = folk.slice(at, at += m), lo = i === 0 && r === 0 ? 0 : r ? 2.2 * SIN : 3.1 * SIN + step * COS;
      let best = null;
      for (const xs of rowsFor(m, Math.max(cap, cw), cw)) {
        const boxAt = d => row.map((f, k) => [xs[k] - f.w / 2, xs[k] + f.w / 2, v + d - f.h - lh - plinth * COS, v + d + (narrow ? 1.05 : 0.8) - plinth * COS]);
        let d = lo; while (d < lo + 9 && boxAt(d).some(b => boxes.some(o => hit(b, o)))) d += 0.1;
        const cost = d * 2 - Math.min(1.9, (xs[1] ?? 0) - (xs[0] ?? 0)) * 0.05 - (m < 5 && m > 1 && !narrow ? xs[m - 1] * 0.06 : 0);
        if (!best || cost < best.cost) best = { cost, d, xs, b: boxAt(d) };
      }
      v += best.d; if (!r) tier.v0 = v;
      row.forEach((f, k) => { Object.assign(f, { x: best.xs[k], v }); tier.folk.push(f); }); boxes.push(...best.b);
    }
    tier.v = v;
    // rank standards stand outside everybody they could cover
    const reach = Math.max(0, ...boxes.filter(b => b[3] > tier.v - 5.8 && b[2] < tier.v).map(b => b[1]));
    hw = Math.max(i ? hw + grow * (isGround(rank) ? 2.2 : 1.6) : hw, reach + 2.7); tier.hw = hw; tiers.push(tier);
  });
  return { tiers, boxes, name, lh, width: hw * 2, height: v + 9.5 };
}

/** Find the lair's place beside the staircase: a box on screen that touches nobody and no level, costing the least zoom. */
function placeLair(a, folk, uw, uh, narrow) {
  let best = null; for (const k of narrow ? [0.8, 0.95, 1.1] : [1, 1.15, 1.3, 1.45]) { const d = lairAt(a, folk, uw, uh, narrow, k); if (d && (!best || d.cost < best.cost)) best = d; }
  return best;
}
function lairAt(a, folk, uw, uh, narrow, k) { // k = size of the props
  const size = 1.3, people = folk.map(p => ({ p, size, h: p.h * size, w: Math.max(p.w * 0.85 * size, (Math.max(...p.m.name.split(' ').map(q => q.length)) * 7.4 + 8) * a.name) }));
  const cw = Math.max(3.4, ...people.map(f => f.w + 0.3)), per = Math.max(2, narrow ? 3 : 4), rows = Math.max(1, Math.ceil(people.length / per)), w = Math.max(10.4 * k, Math.min(per, people.length) * cw + 2), deep = (rows - 1) * 6.6, tall = Math.max(8.4 * k, ...people.map(f => f.h + a.lh + 0.4)) + deep * SIN;
  const solid = a.tiers.map((t, i) => [-t.hw - 0.9, t.hw + 0.9, i ? t.v0 - 6.4 : -9.5, t.v + 1.2]).concat(a.boxes); let best = null;
  for (let x = w / 2; x < a.width / 2 + w; x += 0.5) for (let v = tall - 9.4; v < a.tiers.at(-1).v; v += 0.5) {
    const box = [x - w / 2, x + w / 2, v - tall, v + 1]; if (solid.some(o => hit(box, o))) continue;
    const right = Math.max(a.width / 2, x + w / 2), px = Math.min(uw / (a.width / 2 + right + 1), uh / a.height), cost = narrow ? -px * 2 - k : -px - k * 3 - v * 0.05 + x * 0.01; // big, close to the viewer, but never at much cost to everyone else
    if (!best || cost < best.cost) best = { cost, px, x, v, w, k, deep, tall, per, folk: people, cw };
  }
  return best;
}

/** ranks: [{rank, list}] from highest to lowest, without the lair's. killers: whoever belongs in the lair. uw, uh: usable screen size in pixels. */
export function plan(ranks, killers, lairRank, uw, uh) {
  // Try every mix of row width and room for names; keep whichever shows people largest, preferring ones where all names fit.
  let best = null; const caps = [13, 16, 19, 22, 26, 30, 34, 38, 42, 46, 51, 56, 61]; if (uw > uh * 2.6) caps.push(70, 80);
  for (const cap of caps) for (const q of [13, 14, 15, 16.5, 18, 20, 23]) {
    const a = attempt(ranks, cap, q, uw < 700), den = placeLair(a, killers, uw, uh, uw < 700), px = den.px, score = px * (px < q * 0.95 ? 0.85 : 1);
    if (!best || score > best.score * 1.01) best = { ...a, den, px, score };
  }
  const { tiers } = best, total = tiers.at(-1).drop;
  for (const t of tiers) {
    t.y = total - t.drop; const z = v => (v + t.y * COS) / SIN;
    for (const f of t.folk) { f.z = z(f.v); f.y = t.y + t.plinth; }
    t.front = z(t.v) + 1.05;
  }
  // the lair sits on a crag that rises out of whatever is under it; same spot on screen, so raising it also moves it forward
  const den = best.den, D = { rank: lairRank, n: killers.length, x: den.x, w: den.w, k: den.k, deep: den.deep, tall: den.tall, folk: [] }, zAt = y => (den.v + y * COS) / SIN - den.deep;
  D.y = 1.8; for (let i = 0; i < 6; i++) { const under = Math.max(0, ...tiers.filter(t => den.x - den.w / 2 < t.hw && zAt(D.y) - 3 < t.front).map(t => t.y)); D.y = Math.max(D.y, under + 1.5); }
  D.z = zAt(D.y);
  den.folk.forEach((f, i) => { const r = Math.floor(i / den.per), m = Math.min(den.per, den.folk.length - r * den.per); D.folk.push(Object.assign(f, { x: den.x + (i % den.per - (m - 1) / 2) * den.cw, y: D.y, z: D.z + r * 6.6 })); });
  const back = tiers[0].folk[0].z - 5.2, mid = (back + tiers.at(-1).front) / 2; // centre the whole thing on the origin
  for (const t of tiers) { t.front -= mid; for (const f of t.folk) f.z -= mid; }
  D.z -= mid; for (const f of D.folk) f.z -= mid;
  // the slope the levels climb: panning and zooming happen on this plane rather than on flat ground
  const top = tiers[0], low = tiers.at(-1), slope = tiers.length > 1 ? (top.y - low.y) / (top.folk[0].z - low.folk[0].z) : 0;
  return { tiers, lair: D, back: back - mid, hw: low.hw, front: low.front, slope, y0: top.y - slope * top.folk[0].z, px: best.px };
}
