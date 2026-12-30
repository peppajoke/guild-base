import * as THREE from 'three';
import { Builder, rnd, srand } from './build.js';
import { fires, embers, glows, mists, banners, runeDecal } from './fx.js';
import { lair, lairPictures } from './lair.js';
import { isGround, rankColor } from './ranks.js';

const WOOD = '#6b4529', DARKWOOD = '#432a1b', HIDE = '#b98d5a', HIDE2 = '#93653c', IRON = '#55535c', BONE = '#e6d9b8',
  RED = '#9c241b', STONE = '#7d6f69', REDROCK = '#a3502f', REDROCK2 = '#83391f', GOLD = '#d9a441', ROPE = '#a58a5c';

// Side camps on the ground beside the stronghold. from = centre the props were modelled around; x,z,ry,k = where that lands.
let AREAS = {};
const HERE = { from: [0, 0], x: 0, z: 0, ry: 0, k: 1 };
let T = HERE;
const move = (x, z) => { const c = Math.cos(T.ry), q = Math.sin(T.ry), dx = (x - T.from[0]) * T.k, dz = (z - T.from[1]) * T.k; return [T.x + dx * c + dz * q, T.z - dx * q + dz * c]; };
function build(b, id, fn) { T = AREAS[id]; b.at(T.x, 0, T.z, T.ry, () => b.at(-T.from[0], 0, -T.from[1], 0, fn), T.k); T = HERE; }
const put = (list, ...rows) => { for (const [x, y, z, size, pal] of rows) { const [u, v] = move(x, z); list.push([u, y * T.k + (T.y || 0), v, size * T.k, pal]); } };
const flag = f => { const [x, z] = move(f.x, f.z); banners.push({ x, z, y: f.y * T.k, ry: f.ry + T.ry, w: f.w * T.k, h: f.h * T.k, rank: f.rank }); };

// ---------- props ----------
function torch(b, x, z, h = 2.3) {
  b.cyl(0.07, 0.1, h, 6, DARKWOOD, x, 0, z);
  b.cyl(0.2, 0.09, 0.3, 6, IRON, x, h - 0.05, z);
  put(fires, [x, h + 0.5, z, 0.75, 0]); put(glows, [x, h + 0.45, z, 3.2, 0]);
}
function barrel(b, x, z, s = 1) {
  b.cyl(0.36 * s, 0.33 * s, 0.95 * s, 9, WOOD, x, 0, z);
  b.cyl(0.38 * s, 0.38 * s, 0.07, 9, IRON, x, 0.2 * s, z); b.cyl(0.39 * s, 0.39 * s, 0.07, 9, IRON, x, 0.68 * s, z);
}
function crate(b, x, z, s = 0.9, r = 0) {
  b.box(s, s, s, HIDE2, x, 0, z, { r: [0, r, 0] });
  for (const y of [0.04, s - 0.12]) b.box(s + 0.06, 0.1, s + 0.06, DARKWOOD, x, y, z, { r: [0, r, 0] });
}
function spike(b, x, z, h, lean = 0, dir = 0, r = 0.24) {
  const dx = Math.cos(dir) * lean, dz = Math.sin(dir) * lean;
  b.beam(x, -0.2, z, x + dx * 0.8, h * 0.8, z + dz * 0.8, r, WOOD, r * 0.9, 7);
  b.beam(x + dx * 0.8, h * 0.8, z + dz * 0.8, x + dx, h, z + dz, r * 0.9, HIDE, 0.02, 7);
}
function banner(b, x, z, ry, h = 5, w = 1.5, len = 2.6) {
  b.cyl(0.08, 0.11, h, 6, DARKWOOD, x, 0, z); b.cone(0.16, 0.5, 5, IRON, x, h, z);
  b.at(x, h - 0.3, z, ry, () => b.box(w + 0.4, 0.1, 0.1, WOOD, 0, 0, 0.12));
  flag({ x: x + Math.sin(ry) * 0.14, y: h - 0.28, z: z + Math.cos(ry) * 0.14, ry, w, h: len });
}
function hut(b, x, z, ry, s = 1) {
  b.at(x, 0, z, ry, () => {
    b.cyl(2.5, 2.8, 2.5, 10, HIDE2, 0, 0, 0, { jit: 0.08 });
    for (let i = 0; i < 10; i++) { const a = (i + 0.5) / 10 * Math.PI * 2; b.beam(Math.cos(a) * 2.8, 0, Math.sin(a) * 2.8, Math.cos(a) * 2.5, 2.7, Math.sin(a) * 2.5, 0.13, DARKWOOD); }
    b.cone(3.6, 2.6, 10, RED, 0, 2.3, 0, { jit: 0.12, ao: 0.5 });
    b.cone(1.6, 1.4, 10, HIDE, 0, 4.1, 0, { jit: 0.06 });
    for (const q of [-1, 1]) b.horn([[q * 1.1, 2.4, 2.9], [q * 1.9, 3.4, 3.2], [q * 1.7, 4.5, 3], [q * 0.8, 5.2, 2.7]], 0.2, BONE);
    b.box(1.3, 1.9, 0.3, '#1a100c', 0, 0, 2.6, { ao: 0 });
    b.box(1.7, 0.22, 0.5, WOOD, 0, 1.9, 2.65);
  }, s);
}
function rack(b, x, z, ry) {
  b.at(x, 0, z, ry, () => {
    for (const q of [-1.1, 1.1]) b.box(0.14, 1.5, 0.14, DARKWOOD, q, 0, 0);
    b.box(2.5, 0.12, 0.12, WOOD, 0, 1.15, 0); b.box(2.5, 0.12, 0.12, WOOD, 0, 0.45, 0);
    [-0.75, -0.25, 0.25, 0.75].forEach((q, i) => {
      b.beam(q, 0.05, 0.25, q, 1.8, 0.02, 0.04, i % 2 ? DARKWOOD : WOOD);
      if (i % 2) b.cone(0.13, 0.5, 4, '#aeb3bd', q, 1.75, 0.02);
      else { b.box(0.5, 0.42, 0.05, '#9aa0ab', q + 0.14, 1.45, 0.05, { jit: 0.05 }); }
    });
  });
}
function skull(b, x, y, z, ry, s) {
  b.at(x, y, z, ry, () => {
    b.rock(0.75, BONE, 0, 0, 0, { s: [1, 0.85, 1], ao: 0.4, jit: 0.05 });
    b.box(0.72, 0.6, 1, BONE, 0, -0.75, 0.55, { jit: 0.07, ao: 0.4 });
    b.box(0.6, 0.24, 0.8, BONE, 0, -0.98, 0.5, { jit: 0.05 });
    for (const q of [-1, 1]) {
      b.rock(0.2, '#1a0d08', q * 0.33, 0, 0.6, { jit: 0, ao: 0 });
      b.horn([[q * 0.5, 0.25, 0], [q * 1.4, 0.55, 0.1], [q * 2, 1.2, 0.35], [q * 1.9, 2, 0.7]], 0.27, '#cdbb8f');
      b.horn([[q * 0.3, -0.95, 0.95], [q * 0.42, -0.75, 1.25], [q * 0.4, -0.35, 1.35]], 0.09, BONE);
    }
  }, s);
}
function totem(b, x, z, ry, colors, h = 1) {
  b.at(x, 0, z, ry, () => {
    colors.forEach((c, i) => {
      const y = i * 1.05;
      b.cyl(0.5 - i * 0.04, 0.54 - i * 0.04, 1, 8, i % 2 ? WOOD : HIDE2, 0, y, 0, { jit: 0.03 });
      b.cyl(0.56 - i * 0.04, 0.56 - i * 0.04, 0.14, 8, c, 0, y + 0.92, 0);
      for (const q of [-1, 1]) b.box(0.15, 0.13, 0.12, c, q * 0.18, y + 0.55, 0.45, { ao: 0 });
      b.box(0.42, 0.12, 0.14, BONE, 0, y + 0.25, 0.47, { ao: 0 });
    });
    const t = colors.length * 1.05;
    for (const q of [-1, 1]) b.add(new THREE.BoxGeometry(1.5, 0.55, 0.1), colors[0], { p: [q * 0.95, t - 0.6, 0], r: [0, 0, q * 0.35], jit: 0.05 });
    b.cone(0.42, 0.7, 6, BONE, 0, t, 0);
  }, h);
}
function tipi(b, x, z, ry, s = 1) {
  b.at(x, 0, z, ry, () => {
    b.cone(2.7, 4.8, 9, HIDE, 0, 0, 0, { jit: 0.1, ao: 0.5 });
    b.cyl(2.32, 2.55, 0.5, 9, '#2f7f78', 0, 0.45, 0, { ao: 0.1 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; b.beam(Math.cos(a) * 0.4, 4, Math.sin(a) * 0.4, -Math.cos(a) * 0.75, 5.8, -Math.sin(a) * 0.75, 0.06, DARKWOOD); }
    b.add(new THREE.ConeGeometry(0.8, 2, 3), '#1c120d', { p: [0, 1, 2.05], r: [-0.42, 0, 0], ao: 0 });
  }, s);
}
function rockCluster(b, x, z, s = 1) {
  b.rock(0.9 * s, REDROCK2, x, 0.25 * s, z); b.rock(0.5 * s, REDROCK, x + 0.9 * s, 0.15 * s, z + 0.3 * s); b.rock(0.36 * s, REDROCK2, x - 0.5 * s, 0.1, z + 0.85 * s);
}
function ribs(b, x, z, ry) {
  b.at(x, 0, z, ry, () => {
    for (let i = 0; i < 5; i++) for (const q of [-1, 1]) b.horn([[q * 1.1, -0.2, i * 0.75], [q * 1.45, 1, i * 0.75], [q * 0.9, 2, i * 0.75], [q * 0.12, 2.25 - i * 0.12, i * 0.75]], 0.12, BONE, 5);
    b.beam(0, 2.2, -0.3, 0, 1.75, 3.4, 0.14, BONE);
  });
}

// ---------- the stronghold ----------
const ROCKS = ['#3b3350', '#575a70', '#76737c', '#8f8378', '#a07c5a', '#8a6040', '#74492f']; // dark polished stone down to bare timber
function stronghold(b, L) {
  const { tiers, back } = L, N = tiers.length;
  tiers.forEach((t, i) => {
    const f = N > 1 ? i / (N - 1) : 0, mat = ROCKS[Math.round(f * (ROCKS.length - 1))], trim = rankColor(t.rank), behind = i ? tiers[i - 1].front : back, depth = t.front - back, zc = (t.front + back) / 2, y = t.y, low = tiers[i + 1]?.y ?? 0, rise = y - low;
    if (rise > 0) {
      b.box(t.hw * 2, y, depth, mat, 0, 0, zc, { vary: 0.03, ao: 0.25 });
      // block courses on the riser, a floor of slabs on top, and a bright rim in the rank's metal
      const n = Math.round(t.hw * 1.1); for (let k = 0; k < n; k++) for (let r = 0; r < Math.round(rise / 0.8); r++) b.box(t.hw * 2 / n - 0.12, 0.66, 0.16, mat, -t.hw + (k + 0.5 + (r % 2 ? 0.25 : 0)) * t.hw * 2 / n * 0.98, low + 0.08 + r * 0.8, t.front, { vary: 0.16, ao: 0.15, jit: 0.02 });
      const thick = i === 0 ? 0.4 : 0.32; b.box(t.hw * 2 + 0.3, thick, 0.34, trim, 0, y - thick + 0.05, t.front + 0.05, { ao: -0.25, vary: 0.05 });
      for (const q of [-1, 1]) b.box(0.34, thick, t.front - behind + 0.1, trim, q * (t.hw + 0.02), y - thick + 0.05, (t.front + behind) / 2, { ao: -0.25, vary: 0.05 });
    }
    const m = Math.max(3, Math.round(t.hw * 0.8)), d = t.front - behind, rows = Math.max(1, Math.round(d / 2.4));
    for (let k = 0; k < m; k++) for (let r = 0; r < rows; r++) b.box(t.hw * 2 / m - 0.09, 0.05, d / rows - 0.09, rise > 0 ? mat : '#8a5f42', -t.hw + (k + 0.5) * t.hw * 2 / m, y, behind + (r + 0.5) * d / rows, { ao: -0.18, vary: 0.09 });
    // carpet and the stair down to the next level
    const cw = Math.max(1.5, 2.9 - i * 0.2); b.box(cw, 0.04, d, RED, 0, y + 0.05, (t.front + behind) / 2, { ao: 0, vary: 0.03 }); for (const q of [-1, 1]) b.box(0.13, 0.05, d, trim, q * cw / 2, y + 0.05, (t.front + behind) / 2, { ao: 0 });
    if (rise > 0) { const run = 1.9, k = Math.max(3, Math.round(rise / 0.36)); for (let r = 0; r < k; r++) { const h = rise * (1 - (r + 1) / (k + 1)); b.box(cw + 1.1, h, run / k + 0.02, mat, 0, low, t.front + (r + 0.5) * run / k, { vary: 0.06, ao: 0.1 }); b.box(cw, 0.03, run / k, RED, 0, low + h, t.front + (r + 0.5) * run / k, { ao: 0, vary: 0.04 }); } }
    // plinths: only the upper levels, grander the higher they are
    if (t.plinth) for (const p of t.folk) { const r = 1.25 * p.size; b.cyl(r, r * 1.12, t.plinth, 8, mat, p.x, y + 0.05, p.z, { vary: 0.05 }); b.cyl(r * 1.05, r * 1.05, 0.14, 8, trim, p.x, y + t.plinth - 0.16, p.z, { ao: 0 }); if (!i) b.cyl(r * 1.35, r * 1.5, t.plinth * 0.5, 8, IRON, p.x, y + 0.05, p.z); }
    // rank standards at both ends, taller and lit by fire higher up
    const H = 4.8 + 1.2 * (1 - f); for (const q of [-1, 1]) {
      const x = q * (t.hw - 1.25), z = t.front - 0.75; b.cyl(0.09, 0.14, H, 6, DARKWOOD, x, y, z); b.cyl(0.34, 0.42, 0.3, 6, mat, x, y, z); b.box(2.6, 0.13, 0.13, trim, x, y + H - 0.35, z + 0.1);
      for (const w of [-1, 1]) b.horn([[x + w * 1.2, y + H - 0.3, z + 0.1], [x + w * 1.55, y + H, z + 0.1], [x + w * 1.4, y + H + 0.5, z + 0.1]], 0.09, BONE, 5);
      flag({ x, y: y + H - 0.33, z: z + 0.17, ry: 0, w: 2.25, h: 3.3, rank: t.rank });
      if (!isGround(t.rank)) { b.cyl(0.26, 0.12, 0.3, 6, IRON, x, y + H - 0.05, z); put(fires, [x, y + H + 0.6, z, 1.25 - i * 0.15, 0]); put(glows, [x, y + H + 0.5, z, 5 - i * 0.7, 0]); } else b.cone(0.15, 0.55, 5, IRON, x, y + H, z);
    }
  });
  // raw rock left standing on the outer shoulders, so the levels look carved out of the mesa
  for (let i = 2; i < N; i++) { const t = tiers[i], u = tiers[i - 1]; for (const q of [-1, 1]) for (let z = back - 1; z < u.front - 4; z += 3.1) for (let x = u.hw + 2.6; x < t.hw - 0.4; x += 3) { if (q > 0 && Math.abs(x - L.lair.x) < L.lair.w / 2 + 2.4 && z > L.lair.z - 7) continue; const r = rnd(1.5, 2.3), h = rnd(1.6, 3.6) + (u.front - z) * 0.09; b.add(new THREE.CylinderGeometry(r * 0.65, r, h, 7, 2), rnd() > 0.5 ? REDROCK : REDROCK2, { p: [q * (x + rnd(-0.4, 0.4)), t.y + h / 2 - 0.2, z + rnd(-0.8, 0.8)], r: [0, rnd(6), 0], jit: 0.32, vary: 0.13, ao: 0.5 }); } }
  throne(b, tiers[0], back);
}

function throne(b, t, back) {
  const w = t.hw, z = t.folk[0].z - 2.6, y = t.y;
  // wall of sharpened trunks, columns and great banners behind the throne
  const n = Math.round(w * 2 / 0.78); for (let i = 0; i <= n; i++) { const x = -w + i * 2 * w / n, h = 5.4 + 3 * (1 - Math.abs(x) / w) + rnd(-0.2, 0.2); b.cyl(0.36, 0.4, h, 7, i % 3 ? WOOD : DARKWOOD, x, y, back + 0.4); b.cone(0.36, 0.9, 7, HIDE, x, y + h, back + 0.4); }
  for (const h of [2.4, 5]) b.box(w * 2, 0.36, 0.4, DARKWOOD, 0, y + h, back + 0.85);
  for (const q of [-1, 1]) {
    b.cyl(0.42, 0.52, 6.4, 8, '#2f2836', q * (w - 0.6), y, back + 1.4); for (const h of [0.5, 5.7]) b.cyl(0.6, 0.6, 0.3, 8, GOLD, q * (w - 0.6), y + h, back + 1.4);
    b.horn([[q * (w - 0.6), y + 6.3, back + 1.5], [q * (w + 0.3), y + 7.2, back + 2], [q * (w + 0.2), y + 8.6, back + 2.2]], 0.26, BONE);
    flag({ x: q * w * 0.6, y: y + 5.2, z: back + 1.15, ry: 0, w: Math.min(2.4, w * 0.42), h: 3.8, rank: 0 });
    // braziers
    const bx = q * (w - 1.5), bz = t.folk[0].z - 1.2; b.cyl(0.72, 0.42, 0.6, 8, IRON, bx, y + 0.4, bz); b.cyl(0.2, 0.34, 0.45, 6, IRON, bx, y, bz); put(fires, [bx, y + 1.7, bz, 1.6, 0]); put(glows, [bx, y + 1.5, bz, 6, 0]); put(embers, [bx, y + 1.2, bz, 0.5, 0]);
  }
  b.box(4.4, 0.5, 2.6, '#2f2836', 0, y, z - 0.2); b.box(4.6, 0.12, 2.8, GOLD, 0, y + 0.44, z - 0.2, { ao: -0.1 });
  b.box(2.5, 1.1, 1.4, IRON, 0, y + 0.5, z - 0.3); b.box(2.2, 0.16, 1.4, RED, 0, y + 1.6, z - 0.2); b.box(2.6, 4.6, 0.45, '#2f2836', 0, y + 0.5, z - 1); b.box(1.9, 3.2, 0.1, RED, 0, y + 1.6, z - 0.75);
  for (const q of [-1, 1]) {
    b.box(0.45, 1.1, 1.5, '#2f2836', q * 1.4, y + 1.1, z - 0.2); b.box(0.5, 0.14, 1.6, GOLD, q * 1.4, y + 2.15, z - 0.2);
    b.horn([[q * 1.2, y + 1.4, z - 0.9], [q * 2.6, y + 2.9, z - 0.7], [q * 2.7, y + 4.9, z - 0.5], [q * 1.7, y + 6.6, z - 0.4]], 0.34, BONE, 7); b.cone(0.2, 1.3, 5, GOLD, q * 1, y + 5.1, z - 1); b.cone(0.16, 0.9, 5, GOLD, q * 0.4, y + 5.1, z - 1);
  }
  skull(b, 0, y + 8.1, back + 1.6, 0, 1.45);
  put(glows, [0, y + 3.4, z - 0.6, 11, 0]);
}

function forge(b) {
  b.at(31, 0, -7, -Math.PI / 2, () => {
    // furnace
    b.box(3.6, 2.6, 2.4, STONE, 0, 0, -0.6, { jit: 0.1 }); b.cyl(0.85, 1.4, 4.4, 8, STONE, 0, 2.5, -0.8, { jit: 0.08 }); b.cyl(1.05, 0.95, 0.35, 8, IRON, 0, 6.7, -0.8);
    b.box(1.7, 1.3, 0.3, '#ff9a34', 0, 0.55, 0.55, { ao: -0.6 }); b.box(2.2, 0.3, 0.6, IRON, 0, 1.85, 0.7); for (const q of [-1, 1]) b.box(0.3, 1.9, 0.5, IRON, q * 1.05, 0, 0.7);
    // lean-to roof
    for (const q of [-4.6, 4.6]) { b.cyl(0.2, 0.26, 3.6, 7, DARKWOOD, q, 0, 2.4); b.cyl(0.2, 0.26, 4.6, 7, DARKWOOD, q, 0, -1.4); }
    for (const q of [-1, 1]) b.add(new THREE.BoxGeometry(3.1, 0.14, 4.8, 3, 1, 3), RED, { p: [q * 3.35, 4.15, 0.5], r: [0.25, 0, 0], jit: 0.08 });
    b.beam(-4.9, 3.6, 2.4, 4.9, 3.6, 2.4, 0.15, WOOD);
    // bellows
    b.box(1, 0.7, 1.6, HIDE2, -2.7, 0.5, -0.2, { jit: 0.1 }); b.beam(-2.2, 0.9, -0.2, -1.4, 0.8, -0.2, 0.12, IRON);
    // coal
    for (let i = 0; i < 9; i++) b.rock(rnd(0.2, 0.42), '#26222a', 3 + rnd(-0.8, 0.8), 0.15, -0.3 + rnd(-0.7, 0.7));
  });
  put(fires, [30.05, 1.55, -7, 1.3, 0]); put(glows, [29.9, 1.6, -7, 6.5, 0]); put(embers, [31.8, 6.9, -7, 0.4, 0]);
  // anvil
  b.cyl(0.42, 0.5, 0.6, 8, DARKWOOD, 27.6, 0, -7); b.box(0.35, 0.3, 0.4, IRON, 27.6, 0.6, -7); b.box(0.42, 0.24, 1.15, '#7f838e', 27.6, 0.9, -7); b.cone(0.18, 0.5, 6, '#7f838e', 27.6, 0.78, -6.2, { r: [Math.PI / 2, 0, 0] });
  rack(b, 30.3, 0.2, -Math.PI / 2 - 0.5); rack(b, 30, -14.6, -Math.PI / 2 + 0.5);
  b.box(0.9, 0.6, 1.9, WOOD, 26.8, 0, -13.6, { r: [0, 0.4, 0] }); b.box(0.66, 0.06, 1.6, '#3f7f9c', 26.8, 0.57, -13.6, { r: [0, 0.4, 0], ao: 0 });
  barrel(b, 28.7, 1.9); crate(b, 27.4, 2.7, 0.9, 0.4); banner(b, 19.2, -14.4, -0.9); banner(b, 19, 0.6, -2.1); torch(b, 23.5, 2.4); torch(b, 23.5, -16.2);
}

function yard(b) {
  // practice dummies
  for (const [x, z, r] of [[27.8, 17.2, -1.7], [26.6, 21.8, -2], [23.4, 25.2, -2.6]]) {
    b.at(x, 0, z, r, () => {
      b.cyl(0.11, 0.14, 2, 6, DARKWOOD, 0, 0, 0); b.cyl(0.42, 0.34, 0.95, 8, HIDE, 0, 0.85, 0, { jit: 0.05 }); b.cyl(0.43, 0.43, 0.09, 8, ROPE, 0, 1.2, 0);
      b.rock(0.28, HIDE, 0, 2.05, 0, { jit: 0.02 }); b.beam(-0.95, 1.6, 0, 0.95, 1.6, 0, 0.09, WOOD); b.cyl(0.36, 0.36, 0.07, 9, RED, 0.8, 1.55, 0.14, { r: [Math.PI / 2, 0, 0] });
    });
  }
  // archery butts
  for (const [x, z, r] of [[30.2, 11.4, -2], [15.4, 29.6, -2.75]]) {
    b.at(x, 0, z, r, () => {
      for (const q of [-0.6, 0.6]) b.beam(q, 0, -0.5, q * 0.4, 2.2, 0, 0.08, DARKWOOD);
      [[0.95, '#d8c08a'], [0.7, RED], [0.45, '#d8c08a'], [0.2, RED]].forEach(([rad, c], i) => b.cyl(rad, rad, 0.16, 14, c, 0, 1.25, 0.05 + i * 0.03, { r: [Math.PI / 2 - 0.12, 0, 0], ao: 0 }));
      for (const [x2, y2] of [[0.1, 1.45], [-0.3, 1.2], [0.4, 1.55]]) b.beam(x2, y2, 0.15, x2 + 0.05, y2 + 0.12, 0.95, 0.02, BONE);
    });
  }
  // low spiked fence round the back
  for (let i = 0; i < 15; i++) { const a = -0.5 + i * 0.165, x = 20.5 + Math.cos(a) * 11.6, z = 18.5 + Math.sin(a) * 11.6; { spike(b, x, z, 1.5, 0.3, a, 0.13); } }
  rack(b, 13.2, 25.6, 2.6); banner(b, 29, 14.4, -2, 5); banner(b, 20, 28.4, 3, 5); torch(b, 11.6, 21.2); torch(b, 24.2, 9);
  crate(b, 28.7, 24.4, 1, 0.3); barrel(b, 27.4, 25.4);
}

function lodge(b) {
  tipi(b, -31.6, -7, Math.PI / 2, 1.15); tipi(b, -29, 1.2, 2.2, 0.85); tipi(b, -28.6, -15.4, 0.95, 0.85);
  totem(b, -27.6, -11.2, 1.2, ['#c9472e', '#e08a2c', '#c9472e']); totem(b, -27.6, -2.8, 1.95, ['#2f8fb0', '#58d0c0', '#2f8fb0']);
  totem(b, -19.6, -15.8, 0.7, ['#7f9a3c', '#b0803c'], 0.85); totem(b, -19.6, 1.8, 2.45, ['#c8c8d8', '#8fa8d8'], 0.85);
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; b.rock(0.27, STONE, -26.7 + Math.cos(a) * 0.95, 0.1, -7 + Math.sin(a) * 0.95); }
  put(fires, [-26.7, 0.95, -7, 1.5, 1]); put(glows, [-26.7, 0.9, -7, 7, 1]); put(embers, [-26.7, 0.6, -7, 0.6, 1]);
  // drying rack
  b.beam(-23.6, 0, 3.2, -23.6, 2.1, 3.2, 0.08, DARKWOOD); b.beam(-21.4, 0, 4, -21.4, 2.1, 4, 0.08, DARKWOOD); b.beam(-23.7, 2, 3.15, -21.3, 2, 4.05, 0.06, WOOD);
  for (let i = 0; i < 3; i++) b.box(0.55, 1.1, 0.06, i % 2 ? HIDE : HIDE2, -23.15 + i * 0.65, 0.85, 3.37 + i * 0.24, { r: [0, -0.35, 0], jit: 0.05 });
  torch(b, -16.6, 2.9);
}

function ritual(b) {
  // standing stones behind, open toward the camp
  for (let i = 0; i < 7; i++) {
    const a = 0.75 + i * 0.36, x = -20.5 + Math.cos(a + 0.62) * 10.4, z = 18.5 + Math.sin(a + 0.62) * 10.4;
    b.add(new THREE.BoxGeometry(1.15, 3.6 + (i % 3) * 0.7, 0.75, 1, 3, 1), '#5d5369', { p: [x, 1.6, z], r: [rnd(-0.07, 0.07), -a - 0.62 + Math.PI / 2, rnd(-0.08, 0.08)], jit: 0.12 });
    b.box(0.12, 1.1, 0.12, '#c58bff', x - Math.cos(a + 0.62) * 0.42, 1.3, z - Math.sin(a + 0.62) * 0.42, { ao: -0.8 });
    put(glows, [x - Math.cos(a + 0.62) * 0.5, 1.8, z - Math.sin(a + 0.62) * 0.5, 2.1, 2]);
  }
  // cauldron
  const cx = -23.2, cz = 21;
  b.add(new THREE.SphereGeometry(0.85, 9, 6), '#2e2b34', { p: [cx, 0.95, cz] }); b.cyl(0.82, 0.86, 0.14, 9, IRON, cx, 1.42, cz); b.cyl(0.7, 0.7, 0.05, 9, '#b45cff', cx, 1.53, cz, { ao: -0.6 });
  for (let i = 0; i < 3; i++) { const a = i * 2.1; b.beam(cx + Math.cos(a) * 1.05, 0, cz + Math.sin(a) * 1.05, cx + Math.cos(a) * 0.6, 0.8, cz + Math.sin(a) * 0.6, 0.08, IRON); }
  put(fires, [cx, 2, cz, 1.1, 2]); put(glows, [cx, 1.6, cz, 7, 2]); put(embers, [cx, 1.6, cz, 0.6, 2]);
  // reading table with books and candles
  b.at(-29.6, 0, 13.2, 1.95, () => {
    b.box(2.3, 0.14, 1, WOOD, 0, 0.85, 0); for (const q of [-0.95, 0.95]) b.box(0.16, 0.85, 0.8, DARKWOOD, q, 0, 0);
    b.box(0.5, 0.12, 0.38, '#4c2f7a', -0.5, 0.99, 0); b.box(0.46, 0.1, 0.36, RED, -0.48, 1.11, 0.02, { r: [0, 0.3, 0] }); b.box(0.7, 0.05, 0.45, BONE, 0.3, 0.99, 0.05);
    for (const q of [0.85, 0.98]) b.cyl(0.04, 0.05, 0.26, 5, BONE, q, 0.99, -0.2);
  });
  banner(b, -13, 26.6, 2.6, 4.6); torch(b, -24.6, 9.2); torch(b, -11.8, 21.4);
}

function gate(b) {
  for (const q of [-1, 1]) {
    b.at(q * 5.6, 0, 35.2, 0, () => {
      for (const [x, z] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) b.beam(x * 1.25, 0, z * 1.25, x * 0.9, 6, z * 0.9, 0.24, DARKWOOD);
      b.box(3.4, 0.25, 3.4, WOOD, 0, 5.2, 0); b.box(3.5, 0.9, 0.14, HIDE2, 0, 5.4, -1.6); b.box(3.5, 0.9, 0.14, HIDE2, 0, 5.4, 1.6);
      for (const s of [-1, 1]) b.box(0.14, 0.9, 3.3, HIDE2, s * 1.6, 5.4, 0);
      for (const [x, z] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) b.cyl(0.1, 0.12, 2.6, 6, DARKWOOD, x, 5.4, z);
      b.cone(2.9, 2.2, 4, RED, 0, 7.8, 0, { r: [0, Math.PI / 4, 0], jit: 0.08 });
      b.beam(-1.5, 0.6, -1.5, 1.4, 4.6, -1.35, 0.12, WOOD); b.beam(1.5, 0.6, -1.5, -1.4, 4.6, -1.35, 0.12, WOOD);
    });
    flag({ x: q * 5.6, y: 5.1, z: 33.4, ry: Math.PI, w: 1.8, h: 3 });
    b.horn([[q * 3.3, 0, 35], [q * 3.6, 3, 35], [q * 2.6, 5.6, 35], [q * 0.5, 7, 35]], 0.55, BONE, 8);
    torch(b, q * 3.4, 31.6);
  }
  skull(b, 0, 7, 35, Math.PI, 1.05);
  // closed portcullis of crossed trunks
  for (let i = -3; i <= 3; i++) spike(b, i * 0.85, 36.6, 3.6 + (i % 2 ? 0.4 : 0), 0, 0, 0.26);
  b.beam(-3.4, 1.2, 36.35, 3.4, 1.2, 36.35, 0.16, DARKWOOD); b.beam(-3.4, 2.6, 36.35, 3.4, 2.6, 36.35, 0.16, DARKWOOD);
}

function perimeter(b, L) {
  const { RX, RZ } = L, at = (a, o) => { const c = Math.cos(a), q = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** 0.55 * (RX + o), Math.sign(q) * Math.abs(q) ** 0.55 * (RZ + o)]; };
  let px = 1e9, pz = 0;
  for (let i = 0; i < 2600; i++) { // evenly spaced palisade round a rounded rectangle, low along the front
    const a = i / 2600 * Math.PI * 2, [x, z] = at(a, 0); if (Math.hypot(x - px, z - pz) < 0.92) continue; px = x; pz = z;
    if ((z > 0 && Math.abs(x) < 5) || (z < L.back + 1 && Math.abs(x) < L.hw + 2)) continue;
    spike(b, x, z, (3 + rnd(-0.3, 0.6)) * (1 - Math.max(0, z / RZ) * 0.5), 0.4, a, 0.34);
  }
  // red-rock cliffs: the stronghold is cut into the tallest of them, and the side toward the viewer stays open
  const top = L.tiers[0].y, G = L.lair, nook = (x, z) => Math.abs(x - G.x) < G.w / 2 + 5 ? Math.min(z, G.z - 5 * G.k - 6) : z; // cut back around the lair
  for (let ring = 0; ring < 5; ring++) for (let i = 0; i < 52; i++) {
    const [x, z] = at((i + ring * 0.5) / 52 * Math.PI * 2 + rnd(-0.03, 0.03), 7 + ring * 7 + rnd(-1, 1)); if (z > RZ * 0.1 - ring * 3) continue;
    const h = 3 + ring * 2.4 + rnd(0, 3.6), w = rnd(4, 5.8);
    b.add(new THREE.CylinderGeometry(w * 0.72, w, h, 8, 3), ring % 2 ? REDROCK2 : REDROCK, { p: [x, h / 2 - 0.5, z > -L.RZ * 0.6 && x > G.x ? z : nook(x, z)], r: [0, rnd(6), 0], jit: 0.6, vary: 0.13, ao: 0.5 });
  }
  for (let row = 0; row < 3; row++) for (let x = -L.hw - 7; x <= L.hw + 7; x += 4.2) {
    const h = top + 1.5 + row * 3.5 + rnd(-1.5, 3) - Math.max(0, Math.abs(x) - L.tiers[0].hw) * 0.45, w = rnd(3.6, 5);
    b.add(new THREE.CylinderGeometry(w * 0.74, w, h, 8, 4), row % 2 ? REDROCK2 : REDROCK, { p: [x + rnd(-1, 1), h / 2 - 0.5, nook(x, L.back - 4.2) - row * 5], r: [0, rnd(6), 0], jit: 0.6, vary: 0.13, ao: 0.5 });
  }
  for (let i = 0; i < 26; i++) { const x = rnd(-60, 60), z = rnd(0, RZ + 26); if (Math.abs(x) > RX + 4 || (z > RZ + 4 && Math.abs(x) > 5)) rockCluster(b, x, z, rnd(0.6, 1.7)); }
}

function scatter(b, L) {
  const { hw, front, RX, RZ } = L;
  for (const q of [-1, 1]) {
    hut(b, q * (hw + 6), front - 24, -q * 0.5, 0.85); hut(b, q * (hw + 13), front - 20.5, -q * 0.8, 0.7);
    b.at(q * 7.5, 0, front + 3.2, 0, () => { b.cyl(0.95, 0.72, 1.25, 10, RED); b.cyl(0.98, 0.98, 0.1, 10, GOLD, 0, 1.1, 0); b.cyl(0.9, 0.9, 0.06, 10, BONE, 0, 1.23, 0, { ao: 0 }); });
  }
  crate(b, hw + 1.6, front - 6, 0.9, 0.3); barrel(b, hw + 2.6, front - 5.2); barrel(b, -hw - 1.6, front - 5.4); barrel(b, -hw - 2.4, front - 6.2, 0.9); ribs(b, -hw - 14, front + 1, 2.2);
  for (let i = 0; i < 300; i++) {
    const x = rnd(-RX + 1, RX - 1), z = rnd(-RZ + 1, RZ - 1); if (Math.abs(x) < hw + 0.6 && z < front + 0.6) continue;
    for (let k = 0; k < 4; k++) b.add(new THREE.ConeGeometry(0.05, rnd(0.25, 0.6), 3), k % 2 ? '#b5924a' : '#8f8a43', { p: [x + rnd(-0.16, 0.16), 0.18, z + rnd(-0.16, 0.16)], r: [rnd(-0.4, 0.4), 0, rnd(-0.4, 0.4)] });
  }
  for (const [x, z, s] of [[hw + 15.5, front - 9, 0.9], [-hw - 15.5, front - 10, 0.9], [RX + 7, front + 2, 1.2], [-RX - 8, front + 5, 1.2]]) {
    b.cyl(0.26 * s, 0.32 * s, 2.3 * s, 7, '#5f7a3c', x, 0, z); b.add(new THREE.SphereGeometry(0.26 * s, 7, 4), '#6c8a45', { p: [x, 2.3 * s, z] });
    b.beam(x, 1.1 * s, z, x + 0.7 * s, 1.2 * s, z, 0.15 * s, '#5f7a3c'); b.beam(x + 0.7 * s, 1.15 * s, z, x + 0.72 * s, 1.95 * s, z, 0.15 * s, '#6c8a45');
  }
}

// ---------- ground ----------
function groundTexture(size, L) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), W = 120, k = size / W, X = v => (v + W / 2) * k;
  g.fillStyle = '#a9653f'; g.fillRect(0, 0, size, size);
  srand(99);
  const blot = (x, z, r, col, al) => { const q = g.createRadialGradient(X(x), X(z), 0, X(x), X(z), r * k); q.addColorStop(0, col); q.addColorStop(1, col + '00'); g.globalAlpha = al; g.fillStyle = q; g.fillRect(X(x - r), X(z - r), 2 * r * k, 2 * r * k); };
  for (let i = 0; i < 700; i++) blot(rnd(-60, 60), rnd(-60, 60), rnd(1, 6), ['#6f3820', '#b87348', '#7d4a2c', '#a8693f', '#8a7a40'][i % 5], 0.3);
  // the road in through the gate, and worn ground in each side camp
  for (let z = L.front; z < 60; z += 2) blot(rnd(-0.4, 0.4), z, 3.6, '#d3a06c', 0.4);
  for (let x = -L.hw - 12; x < L.hw + 12; x += 2) blot(x, L.front + 2.5 + rnd(-0.6, 0.6), 3, '#d3a06c', 0.4);
  for (const [id, col, a] of [['forge', '#4d3a35', 0.75], ['yard', '#d9b27a', 0.95], ['lodge', '#7f8a4a', 0.7], ['ritual', '#4a3558', 0.85]]) blot(AREAS[id].x, AREAS[id].z, 9, col, a);
  // pebbles, cracks
  for (let i = 0; i < 9000; i++) { g.globalAlpha = rnd(0.1, 0.4); g.fillStyle = i % 2 ? '#3f1f12' : '#e3b98a'; const s = rnd(0.03, 0.13) * k; g.fillRect(rnd(size), rnd(size), s, s); }
  for (let i = 0; i < 230; i++) { let x = rnd(-56, 56), z = rnd(-56, 56), a = rnd(6.28); g.globalAlpha = 0.28; g.strokeStyle = '#46210f'; g.lineWidth = Math.max(1, 0.05 * k); g.beginPath(); g.moveTo(X(x), X(z)); for (let j = 0; j < 5; j++) { a += rnd(-0.8, 0.8); x += Math.cos(a) * rnd(0.3, 0.9); z += Math.sin(a) * rnd(0.3, 0.9); g.lineTo(X(x), X(z)); } g.stroke(); }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export function buildWorld(scene, low, L) {
  srand(11); L.RX = L.hw + 19; L.RZ = Math.max(L.front + 5.6, -L.back + 1);
  const X = L.hw + 9.5, F = L.front;
  AREAS = {
    lodge: { from: [-24.5, -7], x: -X, z: F - 13, ry: -0.9, k: 0.8 }, forge: { from: [24.5, -7], x: X, z: F - 13, ry: 0.9, k: 0.8 },
    ritual: { from: [-20.5, 18.5], x: -X, z: F - 0.5, ry: -1.9, k: 0.68 }, yard: { from: [20.5, 18.5], x: X, z: F - 0.5, ry: 1.9, k: 0.68 },
    gate: { from: [0, 35], x: 0, z: L.RZ, ry: Math.PI, k: 0.55 },
  };
  const b = new Builder();
  for (const [id, fn] of Object.entries({ forge, yard, lodge, ritual, gate })) build(b, id, () => fn(b));
  const G = L.lair; T = { from: [0, 0], x: G.x, y: G.y, z: G.z, ry: 0, k: 1 }; b.at(G.x, G.y, G.z, 0, () => lair(b, G, { put, fires, glows, embers, mists })); T = HERE; lairPictures(scene, G);
  stronghold(b, L); perimeter(b, L); scatter(b, L);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const mesh = b.mesh(mat); mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh);

  const gg = new THREE.PlaneGeometry(120, 120, 1, 1); gg.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(gg, new THREE.MeshLambertMaterial({ map: groundTexture(2048, L) }));
  ground.receiveShadow = true; scene.add(ground);
  const far = new THREE.Mesh(new THREE.CircleGeometry(260, 32).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#a9653f' })); far.position.y = -0.15; scene.add(far);
  T = AREAS.ritual; runeDecal(scene, ...move(-20.2, 18.2), 4.4); T = HERE;

  // light: low sun, cool sky fill, five fires
  scene.add(new THREE.HemisphereLight('#a9a6e6', '#94563a', 2.15));
  const sun = new THREE.DirectionalLight('#ffc48f', 3); sun.position.set(-34, 50, 40); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -54, right: 54, top: 54, bottom: -54, near: 1, far: 170 }); sun.shadow.mapSize.setScalar(low ? 1536 : 3072); sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.05;
  scene.add(sun);
  const top = L.tiers[0], mid = L.tiers[Math.min(2, L.tiers.length - 1)];
  const lamps = [[0, top.y + 4.6, top.folk[0].z + 2.6, '#ffcf70', 130, 17], [0, mid.y + 5, mid.front + 1, '#ffb060', 60, 20], [AREAS.forge.x, 2.4, AREAS.forge.z - 2, '#ff7a28', 60, 13], [AREAS.lodge.x, 2.2, AREAS.lodge.z - 1, '#3fe0d0', 55, 13], [AREAS.ritual.x, 2.6, AREAS.ritual.z, '#a94fff', 70, 13], [G.x + 0.4, G.y + 3.4, G.z + 0.6, '#8dff3a', 75, 13]].map(([x, y, z, c, i, d]) => { const l = new THREE.PointLight(c, i, d, 1.7); l.position.set(x, y, z); l.userData.i = i; scene.add(l); return l; });
  return { lamps };
}
