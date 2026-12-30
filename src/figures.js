// Hand-built low-poly stand-ins for members Blizzard has no render for, plus the visitor's spirit wolf.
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

/** Smooth tube through elliptical sections, along z, or down y when vertical. Sections: [z, y, rx, ry]. */
function loft(sec, vertical) {
  const N = 12, P = [], I = [];
  sec.forEach(([z, y, a, b]) => { for (let i = 0; i < N; i++) { const t = i / N * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); vertical ? P.push(c * a, y, z + s * b) : P.push(c * a, y + s * b, z); } });
  for (let k = 0; k < sec.length - 1; k++) for (let i = 0; i < N; i++) { const a = k * N + i, b = k * N + (i + 1) % N; I.push(a, a + N, b, b, a + N, b + N); }
  for (const k of [0, sec.length - 1]) { const [z, y] = sec[k], c = P.length / 3; P.push(0, y, z); for (let i = 0; i < N; i++) I.push(c, k * N + i, k * N + (i + 1) % N); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}

export function wolf() {
  const time = { value: 0 };
  const mat = new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, uniforms: { t: time },
    vertexShader: `varying vec3 n,v; varying float y; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=normalize(-m.xyz); y=(modelMatrix*vec4(position,1.)).y; gl_Position=projectionMatrix*m; }`,
    fragmentShader: `varying vec3 n,v; varying float y; uniform float t; void main(){ float f=pow(1.-abs(dot(normalize(n),v)),1.6); float s=.5+.5*sin(y*9.-t*3.); vec3 c=mix(vec3(.12,.36,.85),vec3(.72,.95,1.),f*.85+s*.12); gl_FragColor=vec4(c,.62+f*.38); }`,
  });
  const eye = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const g = new THREE.Group(), part = (geo, p, r = [0, 0, 0], s = [1, 1, 1], to = g, m = mat) => { const q = new THREE.Mesh(geo, m); q.position.set(...p); q.rotation.set(...r); q.scale.set(...s); to.add(q); return q; };
  const body = new THREE.Group(); g.add(body);
  // spine sections are [z, y, half width, half height]
  part(loft([[-0.8, 0.98, 0.05, 0.06], [-0.7, 0.95, 0.17, 0.19], [-0.48, 0.94, 0.23, 0.25], [-0.15, 0.93, 0.21, 0.23], [0.15, 0.92, 0.25, 0.29], [0.38, 0.94, 0.27, 0.34], [0.56, 1.04, 0.22, 0.31], [0.7, 1.18, 0.17, 0.23], [0.78, 1.26, 0.1, 0.13]]), [0, 0, 0], undefined, undefined, body);
  for (let i = 0; i < 7; i++) part(new THREE.ConeGeometry(0.1 - i * 0.008, 0.36 - i * 0.025, 4), [0, 1.37 - i * 0.045, 0.56 - i * 0.15], [-1.05, 0, 0], [0.7, 1, 1], body);
  const head = new THREE.Group(); head.position.set(0, 1.27, 0.72); body.add(head);
  part(loft([[-0.14, 0, 0.1, 0.12], [-0.04, 0.03, 0.18, 0.18], [0.1, 0.03, 0.175, 0.165], [0.2, -0.005, 0.12, 0.115], [0.28, -0.03, 0.082, 0.08], [0.44, -0.045, 0.062, 0.062], [0.49, -0.045, 0.04, 0.04]]), [0, 0, 0], undefined, undefined, head);
  for (const q of [-1, 1]) {
    part(new THREE.ConeGeometry(0.075, 0.23, 4), [q * 0.105, 0.24, -0.03], [-0.15, 0.6, -q * 0.14], [1, 1, 0.7], head); part(new THREE.SphereGeometry(0.026, 6, 5), [q * 0.105, 0.065, 0.185], undefined, undefined, head, eye);
    part(new THREE.ConeGeometry(0.075, 0.24, 4), [q * 0.15, -0.11, -0.06], [Math.PI * 0.8, 0, q * 0.45], undefined, head);
  }
  const tail = new THREE.Group(); tail.position.set(0, 1, -0.76); body.add(tail);
  part(loft([[0.05, 0, 0.04, 0.04], [-0.12, -0.05, 0.085, 0.09], [-0.32, -0.17, 0.125, 0.13], [-0.52, -0.32, 0.1, 0.11], [-0.72, -0.44, 0.015, 0.015]]), [0, 0, 0], undefined, undefined, tail);
  const legs = [[-0.17, 0.38, 1], [0.17, 0.38, 1], [-0.16, -0.5, 0], [0.16, -0.5, 0]].map(([x, z, f]) => {
    const L = new THREE.Group(); L.position.set(x, 0.84, z); g.add(L);
    const pts = f ? [[-0.02, 0.1, 0.09, 0.13], [-0.01, -0.12, 0.085, 0.12], [-0.03, -0.38, 0.055, 0.065], [0, -0.7, 0.042, 0.05], [0.02, -0.8, 0.055, 0.08]] : [[0, 0.1, 0.1, 0.17], [0.05, -0.14, 0.095, 0.16], [0.03, -0.32, 0.06, 0.09], [-0.12, -0.48, 0.042, 0.055], [-0.05, -0.72, 0.04, 0.045], [0, -0.8, 0.055, 0.08]];
    part(loft(pts, true), [0, 0, 0], undefined, undefined, L); return L;
  });
  // depth first, so the see-through body shows no inner surfaces
  const depth = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }), solids = []; g.traverse(o => { if (o.isMesh && o.material === mat) solids.push(o); });
  for (const o of solids) { const d = new THREE.Mesh(o.geometry, depth); d.renderOrder = 1; o.renderOrder = 2; o.add(d); }
  let phase = 0, gait = 0;
  g.userData.tick = (dt, speed, t) => {
    time.value = t; gait += (Math.min(1, speed / 6) - gait) * Math.min(1, dt * 9); phase += dt * (5 + speed * 1.15);
    legs.forEach((L, i) => { L.rotation.x = Math.sin(phase + [0, 0.7, Math.PI, Math.PI + 0.7][i]) * 0.75 * gait; });
    body.position.y = Math.abs(Math.sin(phase)) * 0.09 * gait + Math.sin(t * 2) * 0.012; body.rotation.x = Math.sin(phase + 0.5) * 0.07 * gait;
    head.rotation.x = -Math.sin(phase + 0.5) * 0.09 * gait + Math.sin(t * 0.9) * 0.05 * (1 - gait); head.rotation.y = Math.sin(t * 0.55) * 0.3 * (1 - gait); tail.rotation.y = Math.sin(t * 2.6) * 0.28; tail.rotation.x = -gait * 0.45;
  };
  g.scale.setScalar(1.12); return g;
}
