import * as THREE from 'three';
import { Builder, rnd, srand } from './build.js';
import { fires, embers, glows, banners, runeDecal, emblem } from './fx.js';

const WOOD = '#6b4529', DARKWOOD = '#432a1b', HIDE = '#b98d5a', HIDE2 = '#93653c', IRON = '#55535c', BONE = '#e6d9b8',
  RED = '#9c241b', STONE = '#7d6f69', REDROCK = '#a3502f', REDROCK2 = '#83391f', GOLD = '#d9a441', ROPE = '#a58a5c';

export const PITCH = 0.72; // the camera's one fixed angle, radians below horizontal
export const RX = 34, RZ = 26; // the camp is an ellipse
const solids = []; // footprints and heights of scenery, used only to stand people where they can be seen

// from = centre the props were modelled around; x,z,ry,k = where that lands in the camp.
export const AREAS = [
  { id: 'hall', name: 'Great Hall', from: [0, -27], x: 0, z: -15.5, ry: 0, k: 1, stage: [0, -14.5] },
  { id: 'lodge', name: 'Spirit Lodge', from: [-24.5, -7], x: -21.5, z: -7, ry: -1.2, k: 0.92, stage: [-20.5, -4.5] },
  { id: 'forge', name: 'Forge', from: [24.5, -7], x: 21.5, z: -7, ry: 1.2, k: 0.92, stage: [20.5, -4.5] },
  { id: 'ritual', name: 'Ritual Circle', from: [-20.5, 18.5], x: -16.5, z: 11.5, ry: -2.05, k: 0.85, stage: [-16.5, 13] },
  { id: 'yard', name: 'Proving Ground', from: [20.5, 18.5], x: 16.5, z: 11.5, ry: 2.05, k: 0.85, stage: [16.5, 13] },
  { id: 'plaza', name: 'Bonfire', from: [0, 0], x: 0, z: 1.5, ry: 0, k: 0.8, stage: [0, 9] },
  { id: 'gate', name: 'War Gate', from: [0, 35], x: 0, z: 25, ry: Math.PI, k: 0.6, stage: [0, 18] },
];
const HERE = { from: [0, 0], x: 0, z: 0, ry: 0, k: 1 };
let T = HERE;
const move = (x, z) => { const c = Math.cos(T.ry), q = Math.sin(T.ry), dx = (x - T.from[0]) * T.k, dz = (z - T.from[1]) * T.k; return [T.x + dx * c + dz * q, T.z - dx * q + dz * c]; };
function build(b, id, fn) { T = AREAS.find(a => a.id === id); b.at(T.x, 0, T.z, T.ry, () => b.at(-T.from[0], 0, -T.from[1], 0, fn), T.k); T = HERE; }
const put = (list, ...rows) => { for (const [x, y, z, size, pal] of rows) { const [u, v] = move(x, z); list.push([u, y * T.k, v, size * T.k, pal]); } };
const flag = f => { const [x, z] = move(f.x, f.z); banners.push({ x, z, y: f.y * T.k, ry: f.ry + T.ry, w: f.w * T.k, h: f.h * T.k }); };
const wall = (x, z, hw, hd, rot = 0, h = 4) => { const [u, v] = move(x, z), a = rot + T.ry; solids.push({ x: u, z: v, hw: hw * T.k, hd: hd * T.k, c: Math.cos(a), s: Math.sin(a), h: h * T.k }); };
const solid = (x, z, r, h = 3) => { const [u, v] = move(x, z); solids.push({ x: u, z: v, r: r * T.k, h: h * T.k }); };

/** Ground height: the hall dais with its front steps, flat elsewhere. */
export function groundY(x, z) { const d = -12.7 - z; return Math.abs(x) < 10.4 && d > 0 ? Math.min(0.75, d * 0.55) : 0; }
const covers = (o, x, z, pad) => { const dx = x - o.x, dz = z - o.z; return o.r ? dx * dx + dz * dz < (o.r + pad) ** 2 : Math.abs(dx * o.c - dz * o.s) < o.hw + pad && Math.abs(dx * o.s + dz * o.c) < o.hd + pad; };
const blocked = (x, z, pad) => solids.some(o => covers(o, x, z, pad));

// ---------- props ----------
function torch(b, x, z, h = 2.3) {
  b.cyl(0.07, 0.1, h, 6, DARKWOOD, x, 0, z);
  b.cyl(0.2, 0.09, 0.3, 6, IRON, x, h - 0.05, z);
  put(fires, [x, h + 0.5, z, 0.75, 0]); put(glows, [x, h + 0.45, z, 3.2, 0]);
  solid(x, z, 0.35, 3.4);
}
function barrel(b, x, z, s = 1) {
  b.cyl(0.36 * s, 0.33 * s, 0.95 * s, 9, WOOD, x, 0, z);
  b.cyl(0.38 * s, 0.38 * s, 0.07, 9, IRON, x, 0.2 * s, z); b.cyl(0.39 * s, 0.39 * s, 0.07, 9, IRON, x, 0.68 * s, z);
  solid(x, z, 0.4 * s, 1);
}
function crate(b, x, z, s = 0.9, r = 0) {
  b.box(s, s, s, HIDE2, x, 0, z, { r: [0, r, 0] });
  for (const y of [0.04, s - 0.12]) b.box(s + 0.06, 0.1, s + 0.06, DARKWOOD, x, y, z, { r: [0, r, 0] });
  solid(x, z, s * 0.62, s);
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
  solid(x, z, 0.85, h);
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
  solid(x, z, 3.7 * s, 4.6 * s);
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
  wall(x, z, 1.3, 0.35, ry, 1.6);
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
  solid(x, z, 0.65 * h, 3.5);
}
function tipi(b, x, z, ry, s = 1) {
  b.at(x, 0, z, ry, () => {
    b.cone(2.7, 4.8, 9, HIDE, 0, 0, 0, { jit: 0.1, ao: 0.5 });
    b.cyl(2.32, 2.55, 0.5, 9, '#2f7f78', 0, 0.45, 0, { ao: 0.1 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; b.beam(Math.cos(a) * 0.4, 4, Math.sin(a) * 0.4, -Math.cos(a) * 0.75, 5.8, -Math.sin(a) * 0.75, 0.06, DARKWOOD); }
    b.add(new THREE.ConeGeometry(0.8, 2, 3), '#1c120d', { p: [0, 1, 2.05], r: [-0.42, 0, 0], ao: 0 });
  }, s);
  solid(x, z, 2.6 * s, 3.6 * s);
}
function rockCluster(b, x, z, s = 1) {
  b.rock(0.9 * s, REDROCK2, x, 0.25 * s, z); b.rock(0.5 * s, REDROCK, x + 0.9 * s, 0.15 * s, z + 0.3 * s); b.rock(0.36 * s, REDROCK2, x - 0.5 * s, 0.1, z + 0.85 * s);
  solid(x, z, 1.05 * s, 1);
}
function ribs(b, x, z, ry) {
  b.at(x, 0, z, ry, () => {
    for (let i = 0; i < 5; i++) for (const q of [-1, 1]) b.horn([[q * 1.1, -0.2, i * 0.75], [q * 1.45, 1, i * 0.75], [q * 0.9, 2, i * 0.75], [q * 0.12, 2.25 - i * 0.12, i * 0.75]], 0.12, BONE, 5);
    b.beam(0, 2.2, -0.3, 0, 1.75, 3.4, 0.14, BONE);
  });
  wall(x + Math.sin(ry) * 1.5, z + Math.cos(ry) * 1.5, 1.5, 1.9, ry, 2);
}

// ---------- areas ----------
function hall(b) {
  b.box(21, 0.75, 11, STONE, 0, 0, -30.9, { vary: 0.05 });
  for (let i = 0; i < 3; i++) b.box(21 - i * 0.6, 0.19 * (i + 1), 0.5, '#8d7f77', 0, 0, -24.45 - i * 0.42, { vary: 0.05 });
  // carpet and floor trim
  b.box(3, 0.03, 9.2, RED, 0, 0.75, -29.6, { vary: 0.04, ao: 0 }); b.box(0.14, 0.04, 9.2, GOLD, -1.5, 0.75, -29.6); b.box(0.14, 0.04, 9.2, GOLD, 1.5, 0.75, -29.6);
  for (const q of [-1, 1]) { b.box(0.7, 0.75, 7, STONE, q * 10.7, 0, -27.8); wall(q * 10.75, -28.6, 0.35, 4.2, 0, 1); }
  // back wall of sharpened trunks
  for (let i = 0; i < 27; i++) { const x = -10.4 + i * 0.8, h = 6.6 + 2.2 * (1 - Math.abs(x) / 10.4) + rnd(-0.25, 0.25); b.cyl(0.38, 0.42, h, 7, i % 3 ? WOOD : DARKWOOD, x, 0, -35.2); b.cone(0.38, 0.9, 7, HIDE, x, h, -35.2); }
  b.box(21.4, 0.4, 0.5, DARKWOOD, 0, 2.6, -34.75); b.box(21.4, 0.4, 0.5, DARKWOOD, 0, 5.6, -34.75);
  wall(0, -35.1, 11, 0.6, 0, 8);
  // columns, rafters, hide canopy hugging the wall
  for (const x of [-9.6, -5.2, 5.2, 9.6]) {
    b.cyl(0.42, 0.52, 6.6, 8, DARKWOOD, x, 0.6, -31); b.cyl(0.6, 0.6, 0.3, 8, GOLD, x, 1.1, -31); b.cyl(0.58, 0.58, 0.3, 8, IRON, x, 5.9, -31);
    b.beam(x, 7.1, -30.4, x, 8.2, -35, 0.26, WOOD); solid(x, -31, 0.55, 7);
    b.horn([[x, 6.8, -30.9], [x, 7.3, -29.7], [x, 8.5, -29.1], [x, 9.6, -29.4]], 0.24, BONE);
  }
  for (const q of [-1, 1]) b.add(new THREE.BoxGeometry(5.2, 0.16, 5.4, 3, 1, 3), HIDE2, { p: [q * 7.4, 7.7, -32.7], r: [0.22, 0, 0], jit: 0.09 });
  // throne
  b.box(3.6, 0.35, 2.6, DARKWOOD, 0, 0.75, -33.1); b.box(1.9, 0.7, 1.4, IRON, 0, 1.1, -33.3); b.box(1.7, 0.16, 1.3, RED, 0, 1.8, -33.25);
  b.box(1.9, 2.9, 0.4, DARKWOOD, 0, 1.4, -34); for (const q of [-1, 1]) {
    b.box(0.35, 0.7, 1.4, DARKWOOD, q * 1.05, 1.5, -33.3); b.horn([[q * 0.9, 1.3, -33.9], [q * 1.9, 2.6, -33.7], [q * 1.9, 4, -33.6], [q * 1.1, 5, -33.7]], 0.24, BONE);
    b.cone(0.16, 0.8, 5, IRON, q * 0.75, 4.2, -34);
  }
  wall(0, -33.6, 1.9, 1.1, 0, 2.5);
  skull(b, 0, 7.3, -34.3, 0, 1.5);
  for (const x of [-7.4, -3.3, 3.3, 7.4]) flag({ x, y: 5.5, z: -34.4, ry: 0, w: 1.9, h: 3.4 });
  for (const q of [-1, 1]) {
    b.cyl(0.75, 0.45, 0.6, 8, IRON, q * 9.3, 1.1, -25.7); b.cyl(0.2, 0.3, 0.5, 6, IRON, q * 9.3, 0.65, -25.7);
    put(fires, [q * 9.3, 2.4, -25.7, 1.7, 0]); put(glows, [q * 9.3, 2.2, -25.7, 6, 0]); put(embers, [q * 9.3, 1.8, -25.7, 0.5, 0]); solid(q * 9.3, -25.7, 1.7, 3.8);
  }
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
  wall(31.4, -7, 1.6, 2.2, 0, 5.4); wall(31.2, -9.8, 0.9, 0.7, 0, 1.2); wall(31.2, -4, 0.9, 1, 0, 1);
  wall(31, -7, 3, 5.4, 0, 4.8); solid(28.6, -11.6, 0.3); solid(28.6, -2.4, 0.3);
  put(fires, [30.05, 1.55, -7, 1.3, 0]); put(glows, [29.9, 1.6, -7, 6.5, 0]); put(embers, [31.8, 6.9, -7, 0.4, 0]);
  // anvil
  b.cyl(0.42, 0.5, 0.6, 8, DARKWOOD, 27.6, 0, -7); b.box(0.35, 0.3, 0.4, IRON, 27.6, 0.6, -7); b.box(0.42, 0.24, 1.15, '#7f838e', 27.6, 0.9, -7); b.cone(0.18, 0.5, 6, '#7f838e', 27.6, 0.78, -6.2, { r: [Math.PI / 2, 0, 0] });
  solid(27.6, -7, 0.65, 1);
  rack(b, 30.3, 0.2, -Math.PI / 2 - 0.5); rack(b, 30, -14.6, -Math.PI / 2 + 0.5);
  b.box(0.9, 0.6, 1.9, WOOD, 26.8, 0, -13.6, { r: [0, 0.4, 0] }); b.box(0.66, 0.06, 1.6, '#3f7f9c', 26.8, 0.57, -13.6, { r: [0, 0.4, 0], ao: 0 }); wall(26.8, -13.6, 0.5, 1, 0.4, 0.7);
  barrel(b, 28.7, 1.9); crate(b, 27.4, 2.7, 0.9, 0.4); banner(b, 19.2, -14.4, -0.9); banner(b, 19, 0.6, -2.1); torch(b, 23.5, 2.4); torch(b, 23.5, -16.2);
}

function yard(b) {
  // practice dummies
  for (const [x, z, r] of [[27.8, 17.2, -1.7], [26.6, 21.8, -2], [23.4, 25.2, -2.6]]) {
    b.at(x, 0, z, r, () => {
      b.cyl(0.11, 0.14, 2, 6, DARKWOOD, 0, 0, 0); b.cyl(0.42, 0.34, 0.95, 8, HIDE, 0, 0.85, 0, { jit: 0.05 }); b.cyl(0.43, 0.43, 0.09, 8, ROPE, 0, 1.2, 0);
      b.rock(0.28, HIDE, 0, 2.05, 0, { jit: 0.02 }); b.beam(-0.95, 1.6, 0, 0.95, 1.6, 0, 0.09, WOOD); b.cyl(0.36, 0.36, 0.07, 9, RED, 0.8, 1.55, 0.14, { r: [Math.PI / 2, 0, 0] });
    }); solid(x, z, 0.5, 2);
  }
  // archery butts
  for (const [x, z, r] of [[30.2, 11.4, -2], [15.4, 29.6, -2.75]]) {
    b.at(x, 0, z, r, () => {
      for (const q of [-0.6, 0.6]) b.beam(q, 0, -0.5, q * 0.4, 2.2, 0, 0.08, DARKWOOD);
      [[0.95, '#d8c08a'], [0.7, RED], [0.45, '#d8c08a'], [0.2, RED]].forEach(([rad, c], i) => b.cyl(rad, rad, 0.16, 14, c, 0, 1.25, 0.05 + i * 0.03, { r: [Math.PI / 2 - 0.12, 0, 0], ao: 0 }));
      for (const [x2, y2] of [[0.1, 1.45], [-0.3, 1.2], [0.4, 1.55]]) b.beam(x2, y2, 0.15, x2 + 0.05, y2 + 0.12, 0.95, 0.02, BONE);
    }); solid(x, z, 0.9, 2);
  }
  // low spiked fence round the back
  for (let i = 0; i < 15; i++) { const a = -0.5 + i * 0.165, x = 20.5 + Math.cos(a) * 11.6, z = 18.5 + Math.sin(a) * 11.6; { spike(b, x, z, 1.5, 0.3, a, 0.13); solid(x, z, 0.55, 1); } }
  rack(b, 13.2, 25.6, 2.6); banner(b, 29, 14.4, -2, 5); banner(b, 20, 28.4, 3, 5); torch(b, 11.6, 21.2); torch(b, 24.2, 9);
  crate(b, 28.7, 24.4, 1, 0.3); barrel(b, 27.4, 25.4);
}

function lodge(b) {
  tipi(b, -31.6, -7, Math.PI / 2, 1.15); tipi(b, -29, 1.2, 2.2, 0.85); tipi(b, -28.6, -15.4, 0.95, 0.85);
  totem(b, -27.6, -11.2, 1.2, ['#c9472e', '#e08a2c', '#c9472e']); totem(b, -27.6, -2.8, 1.95, ['#2f8fb0', '#58d0c0', '#2f8fb0']);
  totem(b, -19.6, -15.8, 0.7, ['#7f9a3c', '#b0803c'], 0.85); totem(b, -19.6, 1.8, 2.45, ['#c8c8d8', '#8fa8d8'], 0.85);
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; b.rock(0.27, STONE, -26.7 + Math.cos(a) * 0.95, 0.1, -7 + Math.sin(a) * 0.95); }
  put(fires, [-26.7, 0.95, -7, 1.5, 1]); put(glows, [-26.7, 0.9, -7, 7, 1]); put(embers, [-26.7, 0.6, -7, 0.6, 1]); solid(-26.7, -7, 1.15, 2.6);
  // drying rack
  b.beam(-23.6, 0, 3.2, -23.6, 2.1, 3.2, 0.08, DARKWOOD); b.beam(-21.4, 0, 4, -21.4, 2.1, 4, 0.08, DARKWOOD); b.beam(-23.7, 2, 3.15, -21.3, 2, 4.05, 0.06, WOOD);
  for (let i = 0; i < 3; i++) b.box(0.55, 1.1, 0.06, i % 2 ? HIDE : HIDE2, -23.15 + i * 0.65, 0.85, 3.37 + i * 0.24, { r: [0, -0.35, 0], jit: 0.05 });
  wall(-22.5, 3.6, 1.3, 0.25, -0.35, 1.5);
  torch(b, -16.6, 2.9);
}

function ritual(b) {
  // standing stones behind, open toward the camp
  for (let i = 0; i < 7; i++) {
    const a = 0.75 + i * 0.36, x = -20.5 + Math.cos(a + 0.62) * 10.4, z = 18.5 + Math.sin(a + 0.62) * 10.4;
    b.add(new THREE.BoxGeometry(1.15, 3.6 + (i % 3) * 0.7, 0.75, 1, 3, 1), '#5d5369', { p: [x, 1.6, z], r: [rnd(-0.07, 0.07), -a - 0.62 + Math.PI / 2, rnd(-0.08, 0.08)], jit: 0.12 });
    b.box(0.12, 1.1, 0.12, '#c58bff', x - Math.cos(a + 0.62) * 0.42, 1.3, z - Math.sin(a + 0.62) * 0.42, { ao: -0.8 });
    put(glows, [x - Math.cos(a + 0.62) * 0.5, 1.8, z - Math.sin(a + 0.62) * 0.5, 2.1, 2]); solid(x, z, 0.75, 3.4);
  }
  // cauldron
  const cx = -23.2, cz = 21;
  b.add(new THREE.SphereGeometry(0.85, 9, 6), '#2e2b34', { p: [cx, 0.95, cz] }); b.cyl(0.82, 0.86, 0.14, 9, IRON, cx, 1.42, cz); b.cyl(0.7, 0.7, 0.05, 9, '#b45cff', cx, 1.53, cz, { ao: -0.6 });
  for (let i = 0; i < 3; i++) { const a = i * 2.1; b.beam(cx + Math.cos(a) * 1.05, 0, cz + Math.sin(a) * 1.05, cx + Math.cos(a) * 0.6, 0.8, cz + Math.sin(a) * 0.6, 0.08, IRON); }
  put(fires, [cx, 2, cz, 1.1, 2]); put(glows, [cx, 1.6, cz, 7, 2]); put(embers, [cx, 1.6, cz, 0.6, 2]); solid(cx, cz, 1.1, 3);
  // reading table with books and candles
  b.at(-29.6, 0, 13.2, 1.95, () => {
    b.box(2.3, 0.14, 1, WOOD, 0, 0.85, 0); for (const q of [-0.95, 0.95]) b.box(0.16, 0.85, 0.8, DARKWOOD, q, 0, 0);
    b.box(0.5, 0.12, 0.38, '#4c2f7a', -0.5, 0.99, 0); b.box(0.46, 0.1, 0.36, RED, -0.48, 1.11, 0.02, { r: [0, 0.3, 0] }); b.box(0.7, 0.05, 0.45, BONE, 0.3, 0.99, 0.05);
    for (const q of [0.85, 0.98]) b.cyl(0.04, 0.05, 0.26, 5, BONE, q, 0.99, -0.2);
  }); wall(-29.6, 13.2, 1.2, 0.6, 1.95, 1);
  banner(b, -13, 26.6, 2.6, 4.6); torch(b, -24.6, 9.2); torch(b, -11.8, 21.4);
}

function plaza(b) {
  for (let i = 0; i < 13; i++) { const a = i / 13 * 6.28; b.rock(0.46, STONE, Math.cos(a) * 2.05, 0.18, Math.sin(a) * 2.05); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; b.beam(Math.cos(a) * 1.5, 0.05, Math.sin(a) * 1.5, Math.cos(a + 0.5) * 0.16, 2.2, Math.sin(a + 0.5) * 0.16, 0.17, i % 2 ? WOOD : DARKWOOD); }
  put(fires, [0, 2, 0, 3.6, 0], [0.5, 1.4, 0.3, 2.2, 0], [-0.5, 1.4, -0.2, 2.2, 0]); put(glows, [0, 1.8, 0, 14, 0]); put(embers, [0, 1.6, 0, 1.2, 0], [0, 2.6, 0, 1, 0]); solid(0, 0, 2.4, 5);
  for (const [x, z, r] of [[-6.6, -5.6, 0.8], [6.6, -5.6, -0.8]]) {
    b.at(x, 0, z, r, () => { b.cyl(0.95, 0.72, 1.25, 10, RED, 0, 0, 0); b.cyl(0.98, 0.98, 0.1, 10, GOLD, 0, 1.1, 0); b.cyl(0.9, 0.9, 0.06, 10, BONE, 0, 1.23, 0, { ao: 0 }); for (let i = 0; i < 6; i++) { const a = i * 1.05; b.beam(Math.cos(a) * 0.98, 1.1, Math.sin(a) * 0.98, Math.cos(a + 0.5) * 0.76, 0.1, Math.sin(a + 0.5) * 0.76, 0.035, ROPE); } });
    solid(x, z, 1, 1.2);
  }
  for (const a of [0.6, 1.25, 1.9, 2.55]) { const x = Math.cos(a) * 5.4, z = Math.sin(a) * 5.4; b.beam(x - Math.sin(a) * 1.1, 0.27, z + Math.cos(a) * 1.1, x + Math.sin(a) * 1.1, 0.27, z - Math.cos(a) * 1.1, 0.28, WOOD, 0.26, 8); wall(x, z, 0.35, 1.15, -a, 0.5); }
  
  torch(b, -8.4, 6.6); torch(b, 8.4, 6.6);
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
    solid(q * 5.6, 35.2, 2.2, 8); flag({ x: q * 5.6, y: 5.1, z: 33.4, ry: Math.PI, w: 1.8, h: 3 });
    b.horn([[q * 3.3, 0, 35], [q * 3.6, 3, 35], [q * 2.6, 5.6, 35], [q * 0.5, 7, 35]], 0.55, BONE, 8);
    torch(b, q * 3.4, 31.6);
  }
  skull(b, 0, 7, 35, Math.PI, 1.05);
  // closed portcullis of crossed trunks
  for (let i = -3; i <= 3; i++) spike(b, i * 0.85, 36.6, 3.6 + (i % 2 ? 0.4 : 0), 0, 0, 0.26);
  b.beam(-3.4, 1.2, 36.35, 3.4, 1.2, 36.35, 0.16, DARKWOOD); b.beam(-3.4, 2.6, 36.35, 3.4, 2.6, 36.35, 0.16, DARKWOOD);
  wall(0, 36.8, 3.4, 0.6, 0, 3.5);
}

function perimeter(b) {
  // palisade, low along the front so it never hides anyone
  for (let i = 0; i < 230; i++) {
    const a = i / 230 * Math.PI * 2, x = Math.cos(a) * RX, z = Math.sin(a) * RZ, f = Math.max(0, z / RZ);
    if ((z > 0 && Math.abs(x) < 5.2) || (z < 0 && Math.abs(x) < 12)) continue;
    spike(b, x, z, (3 + rnd(-0.3, 0.6)) * (1 - f * 0.5), 0.4, a, 0.34); solid(x, z, 0.5, 3.2 * (1 - f * 0.5));
  }
  // red-rock cliffs behind and beside the camp, open toward the viewer
  for (let ring = 0; ring < 4; ring++) for (let i = 0; i < 44; i++) {
    const a = (i + ring * 0.5) / 44 * Math.PI * 2 + rnd(-0.03, 0.03), o = 8 + ring * 7.5 + rnd(-1, 1), x = Math.cos(a) * (RX + o), z = Math.sin(a) * (RZ + o);
    if (z > 5 - ring * 3) continue;
    const h = 3 + ring * 2.6 + rnd(0, 3.6), w = rnd(4, 5.8);
    b.add(new THREE.CylinderGeometry(w * 0.72, w, h, 8, 3), ring % 2 ? REDROCK2 : REDROCK, { p: [x, h / 2 - 0.5, z], r: [0, rnd(6), 0], jit: 0.6, vary: 0.13, ao: 0.5 });
  }
  for (let i = 0; i < 26; i++) { const x = rnd(-56, 56), z = rnd(18, 48); if ((x / (RX + 5)) ** 2 + (z / (RZ + 5)) ** 2 > 1 && Math.abs(x) > 5) rockCluster(b, x, z, rnd(0.6, 1.7)); }
}

function scatter(b) {
  hut(b, 15.2, -18.2, -0.35, 0.78); hut(b, -15.2, -18.2, 0.35, 0.78); hut(b, 30, 1.2, -0.7, 0.58); hut(b, -30, 1.2, 0.7, 0.58);
  ribs(b, -7.6, 19.6, 2.2); rockCluster(b, 7.6, 20.4, 0.8); rockCluster(b, -10.6, -5.4, 0.7); rockCluster(b, 10.6, -5.4, 0.6); rockCluster(b, 26.4, 13.4, 0.8); rockCluster(b, -27, 13, 0.9);
  barrel(b, 11.6, -13.6); crate(b, 12.7, -14.2, 0.9, 0.3); barrel(b, -11.6, -13.6); barrel(b, -12.4, -14.4, 0.9); crate(b, 5.6, 21.8, 0.9, 0.5);
  for (let i = 0; i < 240; i++) {
    const a = rnd(6.28), R = Math.sqrt(rnd()), x = Math.cos(a) * R * (RX - 1), z = Math.sin(a) * R * (RZ - 1);
    if (blocked(x, z, 0.1) || groundY(x, z) > 0 || Math.hypot(x, z - 1.5) < 6) continue;
    for (let k = 0; k < 4; k++) b.add(new THREE.ConeGeometry(0.05, rnd(0.25, 0.6), 3), k % 2 ? '#b5924a' : '#8f8a43', { p: [x + rnd(-0.16, 0.16), 0.18, z + rnd(-0.16, 0.16)], r: [rnd(-0.4, 0.4), 0, rnd(-0.4, 0.4)] });
  }
  for (const [x, z, s] of [[31, -5.6, 0.9], [-31, -5.4, 0.9], [23.4, 17.6, 0.8], [-24, 17, 0.8], [40, 18, 1.2], [-41, 22, 1.2]]) {
    b.cyl(0.26 * s, 0.32 * s, 2.3 * s, 7, '#5f7a3c', x, 0, z); b.add(new THREE.SphereGeometry(0.26 * s, 7, 4), '#6c8a45', { p: [x, 2.3 * s, z] });
    b.beam(x, 1.1 * s, z, x + 0.7 * s, 1.2 * s, z, 0.15 * s, '#5f7a3c'); b.beam(x + 0.7 * s, 1.15 * s, z, x + 0.72 * s, 1.95 * s, z, 0.15 * s, '#6c8a45'); solid(x, z, 0.4 * s, 2.4 * s);
  }
}

// ---------- ground ----------
function groundTexture(size) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), W = 100, k = size / W, X = v => (v + W / 2) * k;
  g.fillStyle = '#a9653f'; g.fillRect(0, 0, size, size);
  srand(99);
  const blot = (x, z, r, col, al) => { const q = g.createRadialGradient(X(x), X(z), 0, X(x), X(z), r * k); q.addColorStop(0, col); q.addColorStop(1, col + '00'); g.globalAlpha = al; g.fillStyle = q; g.fillRect(X(x - r), X(z - r), 2 * r * k, 2 * r * k); };
  for (let i = 0; i < 520; i++) blot(rnd(-50, 50), rnd(-50, 50), rnd(1, 6), ['#6f3820', '#b87348', '#7d4a2c', '#a8693f', '#8a7a40'][i % 5], 0.3);
  // worn paths from the fire to every area
  for (const A of AREAS) { const [x1, z1] = A.stage; for (let j = 0; j < 14; j++) { const t = j / 13; blot(x1 * t + rnd(-0.5, 0.5), 1.5 + (z1 - 1.5) * t + rnd(-0.5, 0.5), rnd(2.2, 3.4), '#d3a06c', 0.4); } }
  for (let z = 19; z < 50; z += 2) blot(rnd(-0.4, 0.4), z, 3.4, '#d3a06c', 0.4);
  for (const [x, z, r, col, a] of [[0, 1.5, 8, '#c08a5b', 0.9], [21, -7, 8.5, '#4d3a35', 0.75], [16.5, 12, 9.5, '#d9b27a', 0.95], [-21, -7, 9, '#7f8a4a', 0.7], [-16.5, 12, 9.5, '#4a3558', 0.85], [0, 1.5, 3, '#1d120d', 0.95]]) blot(x, z, r, col, a);
  // pebbles, cracks
  for (let i = 0; i < 9000; i++) { g.globalAlpha = rnd(0.1, 0.4); g.fillStyle = i % 2 ? '#3f1f12' : '#e3b98a'; const s = rnd(0.03, 0.13) * k; g.fillRect(rnd(size), rnd(size), s, s); }
  for (let i = 0; i < 230; i++) { let x = rnd(-46, 46), z = rnd(-46, 46), a = rnd(6.28); g.globalAlpha = 0.28; g.strokeStyle = '#46210f'; g.lineWidth = Math.max(1, 0.05 * k); g.beginPath(); g.moveTo(X(x), X(z)); for (let j = 0; j < 5; j++) { a += rnd(-0.8, 0.8); x += Math.cos(a) * rnd(0.3, 0.9); z += Math.sin(a) * rnd(0.3, 0.9); g.lineTo(X(x), X(z)); } g.stroke(); }
  // guild emblem scorched into the earth south of the fire
  g.globalAlpha = 0.5; g.save(); g.translate(X(0), X(9.6)); emblem(g, 2.6 * k, '#5a1a10', '#5a1a10'); g.restore();
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export function buildWorld(scene, low) {
  srand(11);
  const b = new Builder();
  for (const [id, fn] of Object.entries({ hall, forge, yard, lodge, ritual, plaza, gate })) build(b, id, () => fn(b));
  perimeter(b); scatter(b);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const mesh = b.mesh(mat); mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh);

  const gg = new THREE.PlaneGeometry(100, 100, 1, 1); gg.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(gg, new THREE.MeshLambertMaterial({ map: groundTexture(2048) }));
  ground.receiveShadow = true; scene.add(ground);
  const far = new THREE.Mesh(new THREE.CircleGeometry(260, 32).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#a9653f' })); far.position.y = -0.15; scene.add(far);
  T = AREAS.find(a => a.id === 'ritual'); runeDecal(scene, ...move(-20.2, 18.2), 4.4); T = HERE;

  // light: low sun, cool sky fill, five fires
  scene.add(new THREE.HemisphereLight('#a9a6e6', '#94563a', 2.15));
  const sun = new THREE.DirectionalLight('#ffc48f', 3); sun.position.set(-34, 36, 26); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 1, far: 130 }); sun.shadow.mapSize.setScalar(low ? 1536 : 3072); sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.05;
  scene.add(sun);
  const lamps = [[0, 3, 1.5, '#ff8a35', 90, 18], [0, 5, -16, '#ffb060', 60, 17], [22.5, 2.4, -10, '#ff7a28', 60, 13], [-22.5, 2.2, -9, '#3fe0d0', 55, 13], [-17, 2.6, 9, '#a94fff', 75, 14]].map(([x, y, z, c, i, d]) => { const l = new THREE.PointLight(c, i, d, 1.7); l.position.set(x, y, z); l.userData.i = i; scene.add(l); return l; });
  return { lamps, mesh };
}

// ---------- standing room ----------
const SIN = Math.sin(PITCH), COS = Math.cos(PITCH);
const hides = (x, y, z) => { for (let d = 0.6; d < 15; d += 0.4) { const h = y + SIN * d; if (solids.some(o => o.h > h && covers(o, x, z + COS * d, 0.1))) return true; } return false; };
/**
 * Give everyone a place where the fixed camera sees them whole. Each person claims a box on screen
 * (figure plus name) and no two boxes may touch. Full areas spill into the nearest free ground.
 */
export function arrange(people) {
  const grid = [], boxes = [];
  for (let z = -RZ + 2; z < RZ - 1.5; z += 0.5) for (let x = -RX + 2; x < RX - 1.9; x += 0.5) {
    if ((x / (RX - 1.8)) ** 2 + (z / (RZ - 1.8)) ** 2 > 1 || blocked(x, z, 0.8)) continue;
    grid.push({ x, z, y: groundY(x, z), own: AREAS.reduce((a, c) => Math.hypot(c.stage[0] - x, c.stage[1] - z) < Math.hypot(a.stage[0] - x, a.stage[1] - z) ? c : a) });
  }
  for (const p of people) {
    const A = AREAS.find(a => a.id === p.area), [sx, sz] = A.stage, w = Math.max(p.nameW, p.w * 0.8);
    const cost = g => Math.hypot(g.x - sx, (g.z - sz) * 1.25) + (g.own === A ? 0 : 12);
    for (const [gap, look] of [[1, true], [0.8, true], [0.55, true], [0.3, false], [0, false]]) {
      let best = null, bc = Infinity;
      for (const g of grid) {
        const c = cost(g); if (c >= bc) continue;
        const v = g.z * SIN - g.y * COS, box = [g.x - w / 2 * gap, g.x + w / 2 * gap, v - (p.h + 1.7) * gap, v + 0.2];
        if (gap ? boxes.some(o => box[0] < o[1] && box[1] > o[0] && box[2] < o[3] && box[3] > o[2]) : people.some(q => q.x !== undefined && Math.hypot(q.x - g.x, q.z - g.z) < 0.9)) continue;
        if (look && [0.1, 0.5, 0.95].some(t => [-0.3, 0, 0.3].some(q => hides(g.x + q * p.w, g.y + p.h * t * COS, g.z)))) continue;
        best = { ...g, box }; bc = c;
      }
      if (best) { boxes.push(best.box); Object.assign(p, { x: best.x, y: best.y, z: best.z }); break; }
    }
  }
  return people.filter(p => p.x !== undefined);
}
