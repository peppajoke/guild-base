// Hand-built low-poly stand-ins for members Blizzard has no render for.
import * as THREE from 'three';
import { Builder, srand } from './build.js';

export const CLASS = {
  Warrior: '#c69b6d', Paladin: '#f48cba', Hunter: '#aad372', Rogue: '#fff468', Priest: '#f4f4f4', Shaman: '#3d8bff', Mage: '#3fc7eb', Warlock: '#9a9bf0', Druid: '#ff7c0a',
};
export const classColor = c => CLASS[c] || '#d8c9a8';
const RACE = {
  Orc: { skin: '#5f8a3a', w: 1.18, h: 1.92, tusk: 1 }, Troll: { skin: '#4d86a8', w: 0.98, h: 2.15, tusk: 2, ears: 1 }, Tauren: { skin: '#6b4a35', w: 1.5, h: 2.45, horns: 1 },
  Undead: { skin: '#9aa58c', w: 0.92, h: 1.8 }, 'Windshaper Skyborne': { skin: '#b79ad6', w: 0.86, h: 1.95, ears: 2 },
};

/** Hooded, cloaked figure: race sets build, skin and tusks/horns/ears; class sets cloak colour and what they carry. */
export function figure(race, cls) {
  srand(41);
  const R = RACE[race] || { skin: '#8a7a6a', w: 1, h: 1.9 }, C = classColor(cls), b = new Builder(), w = R.w, H = R.h;
  const cloak = '#' + new THREE.Color(C).lerp(new THREE.Color('#2a1d22'), 0.42).getHexString(), dark = '#' + new THREE.Color(cloak).multiplyScalar(0.55).getHexString();
  const sh = H * 0.74;
  // robe, legs, shoulders
  for (const q of [-1, 1]) b.box(0.24 * w, 0.2, 0.42 * w, '#33241d', q * 0.2 * w, 0, 0.08);
  b.cyl(0.27 * w, 0.5 * w, sh, 10, cloak, 0, 0.12, 0, { jit: 0.025, s: [1, 1, 0.82], ao: 0.55 });
  b.box(0.2 * w, sh * 0.42, 0.05, dark, 0, 0.14, 0.385 * w, { r: [-0.15, 0, 0] });
  b.cyl(0.35 * w, 0.37 * w, 0.1, 10, '#3b2618', 0, H * 0.42, 0, { s: [1.08, 1, 0.96] }); b.box(0.15, 0.13, 0.06, '#d9a441', 0, H * 0.42 - 0.01, 0.355 * w);
  for (const q of [-1, 1]) {
    b.add(new THREE.SphereGeometry(0.23 * w, 8, 5), cloak, { p: [q * 0.31 * w, sh, 0], s: [1.15, 0.8, 1.1] });
    b.add(new THREE.SphereGeometry(0.2 * w, 7, 4, 0, 6.3, 0, 1.5), '#5a5560', { p: [q * 0.36 * w, sh + 0.06, 0], s: [1.2, 0.9, 1.2] }); b.cone(0.05, 0.2, 5, '#e6d9b8', q * 0.4 * w, sh + 0.2, 0);
    // sleeves and hands
    const hx = q * 0.42 * w, hy = H * 0.44, hz = 0.27;
    b.beam(q * 0.38 * w, sh - 0.05, 0, q * 0.5 * w, H * 0.56, 0.05, 0.13 * w, cloak, 0.13 * w, 7); b.beam(q * 0.5 * w, H * 0.57, 0.04, hx, hy, hz, 0.13 * w, cloak, 0.16 * w, 7);
    b.add(new THREE.SphereGeometry(0.095 * w, 7, 5), R.skin, { p: [hx, hy - 0.02, hz + 0.05] });
  }
  // hood and face
  const y = H * 0.86, f = 0.24 * Math.sqrt(w);
  b.add(new THREE.SphereGeometry(f * 0.86, 9, 7), R.skin, { p: [0, y, 0.09], s: [0.92, 1.1, 0.95], ao: 0.1 });
  b.add(new THREE.SphereGeometry(f * 1.25, 10, 8, Math.PI * 0.84, Math.PI * 1.32), cloak, { p: [0, y + 0.02, 0.02], s: [1, 1.12, 1.06], jit: 0.008 });
  b.cone(f * 0.6, 0.3, 7, cloak, 0, y + f * 0.95, -0.12, { r: [-0.7, 0, 0] });
  b.cyl(f * 0.95, f * 1.35, 0.14, 9, dark, 0, y - f * 1.2, 0.02);
  for (const q of [-1, 1]) {
    b.box(0.065, 0.03, 0.03, '#fff3b8', q * 0.085, y + 0.02, 0.09 + f * 0.8, { ao: 0, vary: 0 }); b.box(0.1, 0.03, 0.05, dark, q * 0.085, y + 0.065, 0.09 + f * 0.8, { r: [0, 0, q * 0.25] });
    if (R.tusk) { const L = R.tusk === 2 ? 0.26 : 0.13; b.horn([[q * 0.07, y - 0.13, 0.27], [q * (0.09 + L * 0.35), y - 0.12, 0.3 + L * 0.5], [q * (0.08 + L * 0.3), y - 0.1 + L * 0.6, 0.31 + L * 0.7]], 0.035, '#efe4c6', 5); }
    if (R.horns) b.horn([[q * 0.22, y + 0.15, 0.02], [q * 0.55, y + 0.2, 0.06], [q * 0.66, y + 0.5, 0.2]], 0.09, '#e6d9b8', 6);
    if (R.ears) b.add(new THREE.ConeGeometry(0.055, 0.36, 4), R.skin, { p: [q * (f * 1.25 + 0.1), y + 0.07, 0.03], r: [0, 0, -q * (R.ears === 2 ? 1.05 : 1.35)] });
  }
  if (R.horns) b.box(0.24, 0.2, 0.26, R.skin, 0, y - 0.2, 0.28, { jit: 0.02 });
  b.add(new THREE.BoxGeometry(0.2, 0.05, 0.06), R.skin, { p: [0, y - 0.13, 0.09 + f * 0.72], ao: 0 });
  // class prop in the right hand
  const px = -0.44 * w, py = H * 0.44, pz = 0.34;
  const orb = c => { b.beam(px, 0.02, pz, px, H * 0.98, pz, 0.035, '#5a3a26', 0.04); for (let i = 0; i < 3; i++) { const a = i * 2.1; b.horn([[px + Math.cos(a) * 0.05, H * 0.95, pz + Math.sin(a) * 0.05], [px + Math.cos(a) * 0.17, H * 1.02, pz + Math.sin(a) * 0.17], [px + Math.cos(a) * 0.08, H * 1.14, pz + Math.sin(a) * 0.08]], 0.03, '#d9a441', 4); } b.add(new THREE.IcosahedronGeometry(0.1, 1), c, { p: [px, H * 1.05, pz], ao: -0.7 }); };
  const blade = (x, L, wd) => { b.box(wd * 3, 0.05, 0.07, '#d9a441', x, py, pz); b.box(wd, L, 0.03, '#c3c9d4', x, py + 0.05, pz, { ao: -0.1 }); b.cone(wd * 0.7, wd * 2, 4, '#c3c9d4', x, py + L + 0.04, pz); b.cyl(0.03, 0.03, 0.2, 6, '#3b2618', x, py - 0.18, pz); };
  if (cls === 'Warlock') orb('#7dff5a'); else if (cls === 'Mage') orb('#6fd8ff'); else if (cls === 'Priest') orb('#ffeaa0'); else if (cls === 'Druid') orb('#ffa24a'); else if (cls === 'Shaman') orb('#5aa8ff');
  else if (cls === 'Rogue') { blade(px, 0.42, 0.06); blade(-px, 0.42, 0.06); }
  else if (cls === 'Hunter') { b.horn([[px, py - 0.75, pz - 0.12], [px, py - 0.3, pz + 0.1], [px, py + 0.3, pz + 0.1], [px, py + 0.75, pz - 0.12]], 0.05, '#6b4529', 5); b.beam(px, py - 0.75, pz - 0.12, px, py + 0.75, pz - 0.12, 0.008, '#eee'); }
  else blade(px, cls === 'Paladin' ? 0.85 : 0.95, 0.11);
  const m = b.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.userData.h = H + 0.15;
  return m;
}

/** Picture of a stand-in for the roster list and inspect panel. */
export function portrait(race, cls) {
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(420, 640);
  const s = new THREE.Scene(), m = figure(race, cls), h = m.userData.h; m.rotation.y = 0.22; s.add(m, new THREE.HemisphereLight('#b8bcf0', '#7a5040', 2.2));
  const d = new THREE.DirectionalLight('#ffd9b0', 2.6); d.position.set(-2, 4, 4); s.add(d);
  const c = new THREE.PerspectiveCamera(24, 420 / 640, 0.1, 50); c.position.set(0, h * 0.58, h * 2.75); c.lookAt(0, h * 0.5, 0); r.render(s, c);
  const url = r.domElement.toDataURL('image/png'); r.dispose(); r.forceContextLoss(); return url;
}
