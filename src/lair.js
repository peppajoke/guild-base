// The Killer's lair: a crooked nook on its own crag, off to the side of the staircase. Creepy, but mostly just very invested.
import * as THREE from 'three';
import { rnd } from './build.js';

const DEAD = '#3d3431', PLANK = '#5a4a3c', PLANK2 = '#463a33', ROCK = '#4a3f50', BONE = '#ddd3b4', WAX = '#e9e2c0', BLACK = '#15131a', SICK = '#a8ff4d';

/** Props are modelled around where the (first row of) occupants stand: x right, z toward the viewer. put(list, [x,y,z,size,palette]) adds fire, glow, embers or mist. */
export function lair(b, G, { put, fires, glows, embers, mists }) {
  const { w, y, deep, k } = G, at = ([x, y2, z, s, p]) => [x * k, y2 * k, z * k, s * k, p]; // lights are not inside the builder's scaling
  // the crag
  b.add(new THREE.CylinderGeometry(w * 0.52, w * 0.6, y + 1, 13, 4), ROCK, { p: [0, -(y + 1) / 2 + 0.05, deep / 2 - 2 * k], s: [1, 1, (6.4 * k + deep) / w], jit: 0.28, vary: 0.16, ao: 0.6 });
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + 0.3, h = rnd(0.7, 2); b.add(new THREE.ConeGeometry(rnd(0.4, 0.75), h, 5), ROCK, { p: [Math.cos(a) * w * 0.54, h * 0.15 - 0.5, deep / 2 - 2 * k + Math.sin(a) * (3.4 * k + deep / 2)], r: [rnd(-0.3, 0.3), rnd(6), rnd(-0.3, 0.3)], jit: 0.1 }); }
  b.at(0, 0, 0, 0, () => {
    // shack: nothing in it is level
    b.at(1.9, 0, -3.9, -0.16, () => {
      for (let i = 0; i < 9; i++) b.add(new THREE.BoxGeometry(0.44, 3.1 + rnd(-0.3, 0.4), 0.14), i % 3 ? PLANK : PLANK2, { p: [-1.75 + i * 0.44, 1.5, 1.2], r: [0, 0, rnd(-0.07, 0.07) + 0.06], vary: 0.14 });
      b.add(new THREE.BoxGeometry(3.7, 3, 2.2), PLANK2, { p: [0, 1.45, 0], r: [0, 0, 0.06], jit: 0.06 });
      b.add(new THREE.BoxGeometry(5, 0.16, 2.3, 4, 1, 2), DEAD, { p: [0.1, 3.75, 0.75], r: [0.62, 0, 0.13], jit: 0.12 }); b.add(new THREE.BoxGeometry(5, 0.16, 2.1, 4, 1, 2), DEAD, { p: [0.1, 3.8, -0.75], r: [-0.62, 0, 0.13], jit: 0.12 });
      b.add(new THREE.BoxGeometry(0.62, 1.7, 0.6), ROCK, { p: [1.5, 4.9, -0.4], r: [0, 0.2, -0.22], jit: 0.07 });
      b.add(new THREE.BoxGeometry(1.05, 2, 0.1), BLACK, { p: [-0.75, 1.05, 1.31], r: [0, 0, 0.1], ao: 0 }); b.add(new THREE.BoxGeometry(1, 0.8, 0.1), SICK, { p: [0.95, 1.85, 1.31], r: [0, 0, -0.09], ao: -0.5, vary: 0 });
      for (const [r, l] of [[0, 1], [Math.PI / 2, 0.8]]) b.add(new THREE.BoxGeometry(l, 0.09, 0.08), PLANK2, { p: [0.95, 1.85, 1.38], r: [0, 0, r - 0.09] });
      b.add(new THREE.BoxGeometry(1.5, 0.2, 0.08), PLANK, { p: [1, 1.75, 1.42], r: [0, 0, 0.5] });
      for (const q of [-0.13, 0.13]) b.add(new THREE.SphereGeometry(0.065, 6, 5), '#ff4a2a', { p: [-0.75 + q, 1.45, 1.38], ao: -0.6, vary: 0 }); // something is home
    });
    // dead tree with a lantern and its crows
    b.horn([[4.05, 0, -2.6], [3.8, 1.8, -2.7], [4.3, 3.6, -2.7], [3.7, 5.6, -2.8]], 0.3, DEAD, 6); b.horn([[4.1, 2.7, -2.7], [3.2, 3.6, -2.4], [2.6, 3.5, -2.2]], 0.13, DEAD, 5); b.horn([[4.2, 3.5, -2.7], [5, 4.3, -2.6], [5, 5.2, -2.6]], 0.13, DEAD, 5);
    b.beam(2.7, 3.45, -2.2, 2.7, 2.8, -2.2, 0.02, BLACK); b.box(0.34, 0.45, 0.34, SICK, 2.7, 2.35, -2.2, { ao: -0.5 }); b.box(0.44, 0.08, 0.44, BLACK, 2.7, 2.8, -2.2); put(glows, at([2.7, 2.6, -2.1, 3.2, 3]));
    const crow = (x, y2, z, ry, s = 1) => b.at(x, y2, z, ry, () => { b.add(new THREE.SphereGeometry(0.2, 7, 5), BLACK, { p: [0, 0.24, 0], s: [0.85, 0.9, 1.5], r: [-0.35, 0, 0] }); b.add(new THREE.SphereGeometry(0.13, 7, 5), BLACK, { p: [0, 0.5, 0.22] }); b.cone(0.055, 0.24, 4, '#caa53a', 0, 0.37, 0.4, { r: [Math.PI / 2, 0, 0] }); b.add(new THREE.ConeGeometry(0.13, 0.45, 4), BLACK, { p: [0, 0.16, -0.4], r: [-1.9, 0, 0] }); for (const q of [-1, 1]) b.add(new THREE.SphereGeometry(0.035, 5, 4), SICK, { p: [q * 0.075, 0.55, 0.31], ao: -0.8, vary: 0 }); }, s);
    crow(3.65, 5.55, -2.75, -0.5, 1.15); crow(5, 5.15, -2.6, -0.9); crow(0.9, 4.45, -3.5, 0.3, 1.15); crow(1.9, 4.6, -3.6, -0.4); crow(-4.05, 1.95, -0.35, 0.6);
    // one chair, facing the wall of evidence
    b.at(-1.75, 0, -1.2, -2.6, () => { b.box(0.75, 0.1, 0.75, PLANK, 0, 0.75, 0); b.add(new THREE.BoxGeometry(0.75, 1.15, 0.09), PLANK, { p: [0, 1.35, -0.34], r: [-0.1, 0, 0.05] }); for (const [x, z] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.32, 0.3]]) b.beam(x, 0, z, x * 0.9, 0.78, z * 0.9, 0.05, PLANK2); });
    // frame for the evidence board
    for (const q of [-1, 1]) b.beam(-2.9 + q * 1.85, 0, -2.9, -2.9 + q * 1.75, 3.65, -3.25, 0.09, PLANK2);
    b.at(-2.9, 2.15, -3.0, 0, () => b.add(new THREE.BoxGeometry(4.15, 2.85, 0.12), PLANK2, { r: [-0.28, 0, 0.035] }));
    // sign
    b.beam(-4.1, 0, -0.35, -4.0, 1.95, -0.4, 0.08, PLANK2);
    // far too many candles
    const spots = [[-4.6, -1.2], [-4.3, -1.7], [-4.75, -2], [-1.5, -2.4], [-1.2, -2.7], [-1.75, -2.75], [-0.1, -2.6], [0.2, -2.45], [3.1, -0.8], [3.4, -0.5], [3.7, -0.95], [3.2, -1.25], [2.2, -1.7], [2.5, -1.95], [-3.1, -1.4], [-2.8, -1.65], [-3.4, -1.75], [4.4, -1.4], [-2.4, 0.35], [2.4, 0.4], [-2.75, 0.15], [2.75, 0.1]];
    for (const [x, z] of spots) { const h = rnd(0.2, 0.62); b.cyl(0.085, 0.1, h, 6, WAX, x, 0.02, z, { ao: 0.1 }); b.cyl(0.15, 0.17, 0.05, 6, WAX, x, 0.02, z); put(fires, at([x, h + 0.1, z, 0.34, 3])); }
    // bones, neatly sorted by someone
    b.rock(0.24, BONE, 3.4, 0.24, 0.25, { jit: 0.02, s: [1, 0.9, 1] }); for (const q of [-1, 1]) b.rock(0.06, BLACK, 3.4 + q * 0.09, 0.27, 0.45, { jit: 0, ao: 0 });
    for (let i = 0; i < 4; i++) b.beam(3.9 + i * 0.2, 0.08, -0.25, 3.95 + i * 0.2, 0.08, 0.35 - i * 0.07, 0.045, BONE);
    b.horn([[-4.5, 0, 0.4], [-4.2, 0.7, 0.35], [-3.8, 0.95, 0.3]], 0.09, BONE, 5); b.horn([[-4.75, 0, 0.1], [-4.55, 0.8, 0.05], [-4.15, 1.1, 0]], 0.09, BONE, 5);
  }, k);
  put(glows, at([2.6, 2, -2.2, 7, 3]), at([-2.6, 1, -1.6, 6.5, 3])); put(embers, at([3.3, 5.2, -4.2, 0.4, 3]));
  put(mists, ...[[-3.6, 0.35, 0.5, 4.6, 3], [0.2, 0.3, -1.6, 5, 3], [3.5, 0.35, 0.3, 4.6, 3], [-1.6, 0.3, -2.4, 5, 3], [2.6, 0.4, -2.4, 4.4, 3]].map(at), [0, 0.3 * k, deep + 0.4, w * 0.62, 3]);
}

/** The evidence board and the sign. Every suspect is livestock, lunch or laundry. */
export function lairPictures(scene, G) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 700; const g = c.getContext('2d');
  g.fillStyle = '#7d5a38'; g.fillRect(0, 0, 1024, 700); for (let i = 0; i < 2600; i++) { g.fillStyle = i % 2 ? '#0002' : '#ffd9a022'; g.fillRect(rnd(1024), rnd(700), 5, 5); }
  const hand = (t, x, y, s, col = '#2a1a14') => { g.font = `700 ${s}px "Comic Sans MS", "Chalkboard SE", "Alegreya Sans", cursive`; g.fillStyle = col; g.textAlign = 'center'; g.fillText(t, x, y); };
  const ell = (x, y, a, d, fill) => { g.beginPath(); g.ellipse(x, y, a, d, 0, 0, 7); fill ? g.fill() : g.stroke(); }, ln = (...p) => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
  const pins = [], card = (x, y, w, h, a, draw, col = '#efe2bf') => { g.save(); g.translate(x, y); g.rotate(a); g.shadowColor = '#000a'; g.shadowBlur = 14; g.shadowOffsetY = 6; g.fillStyle = col; g.fillRect(-w / 2, -h / 2, w, h); g.shadowColor = 'transparent'; g.strokeStyle = g.fillStyle = '#2a1a14'; g.lineWidth = 6; g.lineCap = g.lineJoin = 'round'; draw(); g.restore(); pins.push([x, y - h / 2 + 14]); };
  card(170, 170, 230, 250, -0.09, () => { ell(0, 5, 58, 45); ell(48, -45, 24, 24); ln([70, -48], [94, -40], [70, -34]); ln([38, -68], [44, -84], [52, -70], [62, -82], [62, -64]); ell(52, -50, 4, 4, 1); ln([-54, -8], [-84, -34], [-60, 10]); ln([-10, 50], [-10, 74], [-24, 82]); ln([16, 50], [16, 74], [4, 82]); hand('CHICKEN', 0, 112, 30); });
  card(500, 140, 220, 220, 0.05, () => { for (const [x, y] of [[-40, 0], [-15, -22], [15, -22], [40, 0], [20, 20], [-20, 20], [0, 0]]) { g.fillStyle = '#efe2bf'; ell(x, y, 27, 25, 1); ell(x, y, 27, 25); } g.fillStyle = '#2a1a14'; ell(66, -8, 20, 26, 1); g.fillStyle = '#efe2bf'; ell(62, -14, 5, 6, 1); ell(74, -14, 5, 6, 1); ln([-24, 44], [-24, 64]); ln([24, 44], [24, 64]); hand('KNOWS TOO MUCH', 0, 96, 22); });
  card(850, 180, 240, 250, 0.1, () => { ln([-34, -78], [26, -78], [24, 0], [70, 30], [58, 62], [-8, 58], [-34, 20], [-34, -78]); ln([-34, -56], [26, -56]); ln([-34, -40], [26, -40]); hand('THE OTHER SOCK', 0, 104, 25); });
  card(200, 500, 250, 240, 0.07, () => { ell(0, -12, 62, 54); ln([0, 40], [0, -60]); ln([0, 20], [-38, -12]); ln([0, 20], [38, -12]); ln([0, -14], [-30, -42]); ln([0, -14], [30, -42]); hand('CABBAGE (ARMED)', 0, 94, 25); });
  card(520, 440, 270, 200, -0.04, () => { hand('WHO ATE', 0, -34, 44, '#9c1010'); hand('MY SANDWICH', 0, 16, 36, '#9c1010'); hand('???', 0, 74, 54, '#9c1010'); }, '#f6efd8');
  card(840, 520, 230, 230, -0.08, () => { ell(0, -20, 54, 58); ell(-20, -30, 8, 8, 1); ell(20, -30, 8, 8, 1); g.lineWidth = 12; ln([-34, 6], [-12, -4], [0, 4], [12, -4], [34, 6]); g.lineWidth = 6; hand('ME, IN A HAT?', 0, 90, 26); g.fillRect(-60, -82, 120, 14); g.fillRect(-36, -122, 72, 44); });
  g.strokeStyle = '#e0201a'; g.lineWidth = 5; const hub = pins[4]; for (const i of [0, 1, 2, 3, 5]) ln(hub, pins[i]); ln(pins[0], pins[1], pins[2], pins[5]); ln(pins[0], pins[3]); for (const [x, y] of pins) { g.fillStyle = '#ffdf3a'; ell(x, y, 10, 10, 1); }
  const tex = cv => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }, grp = new THREE.Group(); grp.position.set(G.x, G.y, G.z); grp.scale.setScalar(G.k); scene.add(grp);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 2.66), new THREE.MeshLambertMaterial({ map: tex(c), emissive: '#ffffff', emissiveMap: tex(c), emissiveIntensity: 0.3 })); board.position.set(-2.9, 2.17, -2.92); board.rotation.set(-0.28, 0, 0.035); grp.add(board);
  const s = document.createElement('canvas'); s.width = 512; s.height = 300; const q = s.getContext('2d'); q.fillStyle = '#5a4a3c'; q.fillRect(0, 0, 512, 300); q.strokeStyle = '#2b221d'; q.lineWidth = 5; for (const y of [100, 200]) { q.beginPath(); q.moveTo(0, y); q.lineTo(512, y + 6); q.stroke(); }
  q.textAlign = 'center'; q.fillStyle = '#c8ff7a'; q.font = '700 104px "Comic Sans MS", "Chalkboard SE", cursive'; q.fillText('GO AWAY', 256, 150); q.font = '700 58px "Comic Sans MS", "Chalkboard SE", cursive'; q.fillText('(knock first)', 256, 240);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1), new THREE.MeshLambertMaterial({ map: tex(s), side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: tex(s), emissiveIntensity: 0.25 })); sign.position.set(-4.05, 1.45, -0.28); sign.rotation.set(-0.25, 0.1, -0.11); grp.add(sign);
}
