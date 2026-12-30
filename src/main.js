import * as THREE from 'three';
import { AREAS, buildWorld, spotsFor, circles, groundY, resolve, blocked, solidHeight, WORLD_R } from './world.js';
import { buildFx, sky, tickRune } from './fx.js';
import { classColor, figure, portrait, wolf } from './figures.js';
import { $, h, initRoster, drawer, inspect as openInspect, inspectOpen, rankName, hideTip } from './ui.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer:coarse)').matches;
const PX = 3.9; // metres covered by the full height of a Blizzard render frame; keeps races at true relative size
const canvas = $('view');
const HOME = { Warrior: 'forge', Paladin: 'forge', Hunter: 'yard', Rogue: 'yard', Shaman: 'lodge', Druid: 'lodge', Mage: 'ritual', Warlock: 'ritual', Priest: 'ritual' };

const data = await fetch('data/roster.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : Promise.reject(r.status)).catch(() => null);
if (!data) { $('loading').replaceChildren(h('p', {}, 'The roster could not be loaded. Refresh the page to try again.')); throw new Error('roster unavailable'); }
$('meta').textContent = `${data.count} members · ${data.faction} · ${data.ruleset}`;
$('asof').textContent = `Data as of ${data.asOfText}`;

const byId = new Map(data.members.map(m => [m.id, m]));
const standIns = new Map();
const standIn = m => { const k = `${m.race}|${m.cls}`; if (!standIns.has(k)) { let u = ''; try { u = portrait(m.race, m.cls); } catch { /* no WebGL: the class initial shows instead */ } standIns.set(k, u); } return standIns.get(k); };
function picture(m) {
  const letter = () => h('span', { class: 'letter', style: { color: classColor(m.cls) } }, m.cls[0]);
  const src = m.img ? m.img.src : standIn(m);
  if (!src) return letter();
  const im = h('img', { src, alt: m.img ? `${m.name}, ${m.race} ${m.cls}` : `Stand-in figure for ${m.name}, a ${m.race} ${m.cls}` });
  im.addEventListener('error', () => { const s = m.img && standIn(m); if (s && im.getAttribute('src') !== s) im.src = s; else im.replaceWith(letter()); });
  return im;
}
function thumb(m, box) { const p = picture(m); if (m.img && p.style) { p.style.setProperty('--ax', `${m.img.ax * 100}%`); } p.alt = ''; box.append(p); }

let api = { goTo: id => inspect(id) };
function inspect(id) {
  const m = byId.get(id); if (!m) return;
  history.replaceState(null, '', `#${id}`); card(null);
  openInspect(m, { picture, goTo: i => api.goTo(i), step: d => { const l = data.members; inspect(l[(l.indexOf(m) + d + l.length) % l.length].id); }, onClose: () => history.replaceState(null, '', location.pathname + location.search) });
}
initRoster(data, { goTo: id => { if (innerWidth < 800 || !api.live) drawer(false); api.goTo(id); }, inspect, thumb });
$('bRoster').onclick = () => drawer(); $('rClose').onclick = () => drawer(false);
$('bHelp').onclick = () => $('help').showModal(); $('hClose').onclick = () => $('help').close();
$('help').addEventListener('click', e => { if (e.target === $('help')) $('help').close(); });

// ---------- name card ----------
let carded = null;
function card(m, x, y, pinned) {
  const c = $('card'); carded = m && pinned ? m.id : null; c.hidden = !m; if (!m) return;
  c.style.setProperty('--c', classColor(m.cls)); c.classList.toggle('pinned', !!pinned);
  c.replaceChildren(h('b', {}, m.name), h('span', {}, `Level ${m.level} ${m.race} ${m.cls}`), h('span', { class: 'dim' }, `${rankName(m.rank)}${m.spec ? ` · ${m.spec}` : ''}`), pinned ? h('button', { type: 'button', onclick: () => inspect(m.id) }, 'Inspect') : h('span', { class: 'hint' }, 'Click to inspect'));
  const w = c.offsetWidth, t = c.offsetHeight;
  c.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, pinned ? x - w / 2 : x + 18))}px`; c.style.top = `${Math.max(64, Math.min(innerHeight - t - 8, y - t - (pinned ? 14 : -14)))}px`;
}

try { start(); } catch (e) {
  console.warn('3D view unavailable:', e.message);
  document.body.classList.add('flat'); $('loading').hidden = true; $('nogl').hidden = false; drawer(true);
}

function start() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  let dpr = Math.min(devicePixelRatio || 1, touch ? 1.75 : 2);
  renderer.setPixelRatio(dpr); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#8a4a45', 42, 150);
  const cam = new THREE.PerspectiveCamera(50, 1, 0.1, 500);
  sky(scene);
  const world = buildWorld(scene, touch);
  const fxTime = buildFx(scene);

  // ---------- people ----------
  const groups = {}, people = [], taken = [];
  for (const m of data.members) (groups[m.rank <= 3 ? 'hall' : HOME[m.cls] || 'plaza'] ||= []).push(m);
  const extra = [];
  const place = (area, list) => { const s = spotsFor(area, list.length, taken); taken.push(...s); list.forEach((m, i) => s[i] ? people.push({ m, area, ...s[i] }) : extra.push(m)); };
  for (const a of AREAS) if (groups[a.id]) place(a.id, groups[a.id]);
  for (const a of ['plaza', 'gate', 'yard', 'lodge', 'forge', 'ritual']) if (extra.length) place(a, extra.splice(0));
  if (extra.length) extra.splice(0).forEach((m, i) => people.push({ m, area: 'plaza', x: Math.cos(i * 0.5) * (12 + i * 0.12), z: Math.sin(i * 0.5) * (12 + i * 0.12) }));

  const discs = new THREE.InstancedMesh(new THREE.CircleGeometry(0.62, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }), people.length + 1);
  const mx = new THREE.Matrix4(); discs.frustumCulled = false; scene.add(discs);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.72, 0.84, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); ring.visible = false; scene.add(ring);
  const loader = new THREE.TextureLoader();
  people.forEach((p, i) => {
    p.y = groundY(p.x, p.z); p.g = new THREE.Group(); p.g.position.set(p.x, p.y, p.z); scene.add(p.g);
    mx.makeTranslation(p.x, p.y + 0.035, p.z); discs.setMatrixAt(i, mx);
    circles.push({ x: p.x, z: p.z, r: 0.42, h: 0 });
    p.h = p.m.img ? p.m.img.k * PX : 2; p.phase = i * 1.7;
    p.plate = plate(p.m); p.g.add(p.plate);
    const model = () => { p.fig = figure(p.m.race, p.m.cls); p.h = p.fig.userData.h; p.fig.rotation.y = Math.atan2(-p.x, -p.z); if (p.area === 'hall') p.fig.rotation.y = 0; p.g.add(p.fig); p.plate.position.y = p.h + 0.3; };
    p.plate.position.y = p.h + 0.3;
    if (!p.m.img) return model();
    const { w, h: ph, ax } = p.m.img, W = w / 1200 * PX, H = ph / 1200 * PX;
    p.W = W; p.ax = ax;
    p.load = () => { p.load = null; loader.load(p.m.img.src, t => {
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      const geo = new THREE.PlaneGeometry(W, H); geo.translate(W / 2 - ax * W, H / 2 - 0.02, 0);
      const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, color: new THREE.Color(1.5, 1.42, 1.36) });
      p.edge = { value: new THREE.Vector4(1, 1, 1, 0) };
      mat.onBeforeCompile = s => { s.uniforms.edge = p.edge; s.uniforms.px = { value: new THREE.Vector2(4 / w, 4 / ph) };
        s.fragmentShader = 'uniform vec4 edge; uniform vec2 px;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
          if(edge.a>0.){ float a=0.; for(int i=0;i<12;i++){ float r=float(i)*.5236; a=max(a,texture2D(map,vMapUv+vec2(cos(r),sin(r))*px).a); } a=smoothstep(.25,.75,a); diffuseColor=vec4(mix(edge.rgb,diffuseColor.rgb,smoothstep(.35,.85,diffuseColor.a)),max(a,diffuseColor.a)); }`); };
      p.bill = new THREE.Mesh(geo, mat); p.bill.rotation.order = 'YXZ'; p.g.add(p.bill); p.mask = mask(t.image); need = true;
    }, undefined, model); };
  });
  const byPerson = new Map(people.map(p => [p.m.id, p]));

  // ---------- visitor ----------
  const me = { x: 0, z: 15.5, y: 0, dir: Math.PI, speed: 0 }, pet = wolf(); scene.add(pet);
  const view = { yaw: 0, pitch: 0.29, dist: innerWidth < innerHeight ? 11.5 : 10, lift: 0 }, look = new THREE.Vector3(0, 1.5, 15.5);
  let need = true, path = null, travel = false, onArrive = null, turnTo = null, hover = null, focus = null, zone = null, time = 0;
  const pin = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.34, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd98a', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); pin.visible = false; scene.add(pin);

  // ---------- path finding: A* on a coarse grid, then straightened ----------
  const CELL = 0.7, N = Math.ceil(WORLD_R * 2 / CELL) + 2, O = -N * CELL / 2, grid = new Uint8Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) grid[j * N + i] = blocked(O + (i + 0.5) * CELL, O + (j + 0.5) * CELL, 0.5) ? 1 : 0;
  const cell = v => Math.max(0, Math.min(N - 1, Math.floor((v - O) / CELL)));
  function free(x, z) { let best = -1, bd = 1e9; const ci = cell(x), cj = cell(z); for (let r = 0; r < 12 && best < 0; r++) for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) { if (i < 0 || j < 0 || i >= N || j >= N || grid[j * N + i]) continue; const d = (O + (i + 0.5) * CELL - x) ** 2 + (O + (j + 0.5) * CELL - z) ** 2; if (d < bd) { bd = d; best = j * N + i; } } return best; }
  const clear = (a, b) => { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 0.25); for (let i = 1; i < n; i++) if (blocked(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n, 0.46)) return false; return true; };
  function route(x, z) {
    const s = free(me.x, me.z), e = free(x, z); if (s < 0 || e < 0) return null;
    const g = new Float32Array(N * N).fill(1e9), from = new Int32Array(N * N).fill(-1), done = new Uint8Array(N * N), open = [[0, s]], ex = e % N, ez = (e / N) | 0; g[s] = 0;
    while (open.length) {
      let k = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[k][0]) k = i;
      const c = open[k][1]; open[k] = open.at(-1); open.pop(); if (c === e) break; if (done[c]) continue; done[c] = 1;
      const cx = c % N, cz = (c / N) | 0;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const nx = cx + dx, nz = cz + dz, n = nz * N + nx; if ((!dx && !dz) || nx < 0 || nz < 0 || nx >= N || nz >= N || grid[n] || done[n]) continue;
        if (dx && dz && (grid[cz * N + nx] || grid[nz * N + cx])) continue;
        const v = g[c] + Math.hypot(dx, dz); if (v < g[n]) { g[n] = v; from[n] = c; open.push([v + Math.hypot(ex - nx, ez - nz), n]); }
      }
    }
    if (s !== e && from[e] < 0) return null;
    let pts = []; for (let c = e; c >= 0; c = from[c]) pts.unshift({ x: O + (c % N + 0.5) * CELL, z: O + (((c / N) | 0) + 0.5) * CELL });
    if (!blocked(x, z, 0.46)) pts.push({ x, z });
    const out = []; let a = { x: me.x, z: me.z }; for (let i = 0; i < pts.length;) { let j = pts.length - 1; while (j > i && !clear(a, pts[j])) j--; a = pts[j]; out.push(a); i = j + 1; }
    return out;
  }
  function walk(x, z) { path = route(x, z); travel = false; onArrive = null; turnTo = null; if (path?.length) { const e = path.at(-1); pin.position.set(e.x, groundY(e.x, e.z) + 0.05, e.z); pin.visible = true; pin.userData.t = 1; } }
  function goTo(id, instant) {
    const p = byPerson.get(id); if (!p) return;
    const L = Math.hypot(p.x, p.z) || 1; let tx = p.x - p.x / L * 2.5, tz = p.z - p.z / L * 2.5; if (p.area === 'hall') { tx = p.x; tz = p.z + 2.5; }
    const arrive = () => { focus = p; turnTo = Math.atan2(me.x - p.x, me.z - p.z) + (p.area === 'hall' && p.x > 0 ? -0.5 : 0.5); view.dist = Math.min(view.dist, 8); me.dir = Math.atan2(p.x - me.x, p.z - me.z); say(`You are with ${p.m.name}, level ${p.m.level} ${p.m.race} ${p.m.cls}.`); };
    path = route(tx, tz); if (instant || calm || !path?.length) { const e = path?.at(-1); if (e) { me.x = e.x; me.z = e.z; } path = null; look.set(me.x, 1.5, me.z); arrive(); if (turnTo != null) { view.yaw = turnTo; turnTo = null; } return; }
    travel = true; onArrive = arrive; pin.visible = false; focus = p; canvas.focus({ preventScroll: true });
  }
  api = { goTo, live: true };
  const say = t => { $('live').textContent = t; };

  // ---------- input ----------
  const keys = new Set(), stick = { x: 0, y: 0 };
  const MOVE = { KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, KeyQ: 1, KeyE: 1, ShiftLeft: 1, ShiftRight: 1 };
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || inspectOpen() || $('help').open) return;
    const t = e.target, typing = /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName);
    if (e.key === 'Escape') { if ($('roster').classList.contains('open')) drawer(false); card(null); return; }
    if (typing || ($('roster').contains(t) && /^(Arrow|Enter|Space)/.test(e.code))) return;
    if (MOVE[e.code]) { keys.add(e.code); e.preventDefault(); }
    else if (e.code === 'KeyR') { e.preventDefault(); drawer(); }
    else if ((e.code === 'KeyF' || (e.code === 'Enter' && t === canvas)) && near) { e.preventDefault(); inspect(near.m.id); }
    else if (e.key === '?') $('help').showModal();
  });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); stick.x = stick.y = 0; });
  $('near').onclick = () => near && inspect(near.m.id);

  const st = $('stick'), knob = st.firstElementChild;
  const stickMove = e => { const r = st.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = y; knob.style.transform = `translate(${x * R * 0.6}px,${y * R * 0.6}px)`; };
  st.addEventListener('pointerdown', e => { st.setPointerCapture(e.pointerId); stickMove(e); e.preventDefault(); }); st.addEventListener('pointermove', e => st.hasPointerCapture(e.pointerId) && stickMove(e));
  for (const n of ['pointerup', 'pointercancel']) st.addEventListener(n, () => { stick.x = stick.y = 0; knob.style.transform = ''; });

  const ptr = new Map(); let pinch = 0, moved = 0, downAt = 0;
  canvas.addEventListener('pointerdown', e => { canvas.focus({ preventScroll: true }); canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) { moved = 0; downAt = performance.now(); } else moved = 99; pinch = 0; });
  canvas.addEventListener('pointermove', e => {
    const q = ptr.get(e.pointerId);
    if (!q) { if (e.pointerType === 'mouse') { const p = pick(e.clientX, e.clientY); setHover(p); if (p) card(p.m, e.clientX, e.clientY); else if (!carded) card(null); } return; }
    const dx = e.clientX - q[0], dy = e.clientY - q[1]; q[0] = e.clientX; q[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) view.dist = clamp(view.dist * pinch / d, 5, 24); pinch = d; return; }
    if (moved > 7) { view.yaw -= dx * 0.0055; view.pitch = clamp(view.pitch + dy * 0.004, 0.16, 1.15); turnTo = null; card(null); setHover(null); canvas.classList.add('drag'); }
  });
  const up = e => {
    const had = ptr.delete(e.pointerId); canvas.classList.remove('drag'); if (!had || e.type === 'pointercancel' || moved > 7 || performance.now() - downAt > 600) return;
    const p = pick(e.clientX, e.clientY);
    if (p) { if (e.pointerType === 'mouse' || carded === p.m.id) inspect(p.m.id); else { setHover(p); card(p.m, e.clientX, e.clientY, true); say(`${p.m.name}, level ${p.m.level} ${p.m.race} ${p.m.cls}`); } return; }
    card(null); setHover(null); const g = groundHit(e.clientX, e.clientY); if (g) walk(g.x, g.z);
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', () => { if (!carded) { card(null); setHover(null); } });
  canvas.addEventListener('wheel', e => { e.preventDefault(); view.dist = clamp(view.dist * Math.exp(e.deltaY * 0.001), 5, 24); }, { passive: false });
  canvas.addEventListener('contextmenu', e => e.preventDefault());

  const ray = new THREE.Raycaster(), nd = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  const aim = (x, y) => { nd.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(nd, cam); };
  function pick(x, y) {
    aim(x, y); let best = null, bd = 60;
    for (const p of people) {
      const o = p.bill || p.fig; if (!o) continue; const r = ray.intersectObject(o, false).find(r => !p.mask || p.mask(r.uv)); if (r && r.distance < bd) { bd = r.distance; best = p; }
    }
    if (best) { const w = ray.intersectObject(world.mesh, false)[0]; if (w && w.distance < bd - 0.4) return null; }
    return best;
  }
  function groundHit(x, y) { aim(x, y); if (!ray.ray.intersectPlane(plane, hit) || hit.distanceTo(cam.position) > 90) return null; const d = Math.hypot(hit.x, hit.z), m = Math.min(1, (WORLD_R - 0.5) / d); return { x: hit.x * m, z: hit.z * m }; }
  function setHover(p) { if (p === hover) return; if (hover?.edge) hover.edge.value.w = 0; hover = p; if (p?.edge) { const c = new THREE.Color(classColor(p.m.cls)); p.edge.value.set(c.r, c.g, c.b, 1); } canvas.style.cursor = p ? 'pointer' : ''; }

  // ---------- minimap ----------
  const mm = $('map'), mg = mm.getContext('2d'), MS = 132, mk = MS / 2 / 40, mb = document.createElement('canvas'); mm.width = mm.height = mb.width = mb.height = MS * 2;
  { const g = mb.getContext('2d'); g.scale(2, 2); g.translate(MS / 2, MS / 2); g.beginPath(); g.arc(0, 0, MS / 2, 0, 7); g.clip(); g.fillStyle = '#4b2719'; g.fillRect(-99, -99, 198, 198); g.fillStyle = '#7d4a2f'; g.beginPath(); g.arc(0, 0, 37.5 * mk, 0, 7); g.fill();
    g.strokeStyle = '#b07f52'; g.lineWidth = 4; g.lineCap = 'round'; for (const a of AREAS) { g.beginPath(); g.moveTo(0, 0); g.lineTo(a.x * mk, a.z * mk); g.stroke(); }
    for (const a of AREAS) { g.globalAlpha = 0.45; g.fillStyle = a.color; g.beginPath(); g.arc(a.x * mk, a.z * mk, a.r * mk * 0.85, 0, 7); g.fill(); } g.globalAlpha = 1;
    g.fillStyle = '#2b1610'; for (const c of circles) if (c.r > 0.9) { g.beginPath(); g.arc(c.x * mk, c.z * mk, c.r * mk, 0, 7); g.fill(); } g.fillRect(-11 * mk, -36 * mk, 22 * mk, 1.6 * mk);
    for (const p of people) { g.fillStyle = classColor(p.m.cls); g.beginPath(); g.arc(p.x * mk, p.z * mk, 1.6, 0, 7); g.fill(); } }
  function drawMap() { mg.setTransform(1, 0, 0, 1, 0, 0); mg.clearRect(0, 0, MS * 2, MS * 2); mg.drawImage(mb, 0, 0); mg.setTransform(2, 0, 0, 2, MS, MS); if (focus) { mg.strokeStyle = '#fff'; mg.lineWidth = 1.5; mg.beginPath(); mg.arc(focus.x * mk, focus.z * mk, 4, 0, 7); mg.stroke(); } mg.translate(me.x * mk, me.z * mk); mg.rotate(-me.dir); mg.fillStyle = '#eafcff'; mg.strokeStyle = '#0a2c66'; mg.lineWidth = 1.2; mg.beginPath(); mg.moveTo(0, 6.5); mg.lineTo(4.3, -4.5); mg.lineTo(0, -2); mg.lineTo(-4.3, -4.5); mg.closePath(); mg.fill(); mg.stroke(); }

  // ---------- loop ----------
  function size() { const w = innerWidth, t = innerHeight; renderer.setSize(w, t, false); cam.aspect = w / t; cam.fov = w < t ? 62 : 50; cam.updateProjectionMatrix(); need = true; }
  addEventListener('resize', size); size();
  let near = null, last = performance.now(), slow = 0, frames = 0, fpsT = 0, mapT = 0; const stats = { fps: 0, dpr };
  const angle = a => Math.atan2(Math.sin(a), Math.cos(a));

  function step(dt) {
    let ix = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) + stick.x, iz = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) + stick.y;
    const spin = (keys.has('KeyQ') ? 1 : 0) - (keys.has('KeyE') ? 1 : 0); if (spin) { view.yaw += spin * dt * 2.1; turnTo = null; }
    const l = Math.hypot(ix, iz); let vx = 0, vz = 0, sp = 0;
    if (l > 0.12) {
      path = null; onArrive = null; travel = false; turnTo = null; if (carded) card(null); if (l > 1) { ix /= l; iz /= l; }
      sp = 6.8 * Math.min(1, l) * (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 1.6 : 1); const c = Math.cos(view.yaw), s = Math.sin(view.yaw), k = 1 / Math.max(1e-3, Math.min(1, l));
      vx = (ix * c + iz * s) * k; vz = (-ix * s + iz * c) * k; view.yaw -= ix * dt * 0.95;
    } else if (path?.length) {
      const t = path[0], dx = t.x - me.x, dz = t.z - me.z, d = Math.hypot(dx, dz); sp = travel ? 15 : 7.6;
      if (path.length === 1) sp = Math.min(sp, 2 + d * 4.5);
      if (d < Math.max(0.12, sp * dt)) { path.shift(); if (!path.length) { path = null; travel = false; const f = onArrive; onArrive = null; f?.(); } sp = 0.01; vx = dx; vz = dz; } else { vx = dx / d; vz = dz / d; }
      if (travel) view.yaw += angle(Math.atan2(-vx, -vz) - view.yaw) * Math.min(1, dt * 2.6);
    }
    const ox = me.x, oz = me.z;
    if (sp > 0) { const n = Math.max(1, Math.ceil(sp * dt / 0.2)); for (let i = 0; i < n; i++) { me.x += vx * sp * dt / n; me.z += vz * sp * dt / n; resolve(me); } me.dir += angle(Math.atan2(vx, vz) - me.dir) * Math.min(1, dt * 11); }
    const real = Math.hypot(me.x - ox, me.z - oz) / dt; me.speed += (real - me.speed) * Math.min(1, dt * 12);
    // walking into something for a while cancels click-to-move
    if (path && real < 0.4) { me.stuck = (me.stuck || 0) + dt; if (me.stuck > 0.6) { path = null; travel = false; const f = onArrive; onArrive = null; f?.(); } } else me.stuck = 0;
    me.y += (groundY(me.x, me.z) - me.y) * Math.min(1, dt * 14);
    if (turnTo != null) { const d = angle(turnTo - view.yaw); view.yaw += d * Math.min(1, dt * 4); if (Math.abs(d) < 0.01) turnTo = null; }
  }

  const tmp = new THREE.Vector3();
  function frame(now) {
    requestAnimationFrame(frame);
    const raw = (now - last) / 1000; last = now;
    if (document.hidden || ((inspectOpen() || $('help').open) && !need)) { frames = 0; fpsT = 0; return; }
    need = false; const dt = Math.min(0.05, Math.max(0.001, raw)); time += dt; const t = calm ? 2 : time;
    step(dt);
    pet.position.set(me.x, me.y, me.z); pet.rotation.y = me.dir; pet.userData.tick(dt, me.speed, time);
    mx.makeScale(1.15, 1, 1.5).setPosition(me.x, me.y + 0.04, me.z); discs.setMatrixAt(people.length, mx); discs.instanceMatrix.needsUpdate = true;
    // camera: rises over anything tall standing between it and the wolf
    look.lerp(tmp.set(me.x, me.y + 1.45, me.z), Math.min(1, dt * 9));
    let want = 0; for (; want < 0.9; want += 0.06) { const pt = view.pitch + want; let ok = true; for (let i = 2; i <= 10; i++) { const d = view.dist * i / 10, r = Math.cos(pt) * d; if (solidHeight(look.x + Math.sin(view.yaw) * r, look.z + Math.cos(view.yaw) * r) > look.y + Math.sin(pt) * d) { ok = false; break; } } if (ok) break; }
    view.lift += (want - view.lift) * Math.min(1, dt * 5); const pt = Math.min(1.35, view.pitch + view.lift), r = Math.cos(pt) * view.dist;
    cam.position.set(look.x + Math.sin(view.yaw) * r, look.y + Math.sin(pt) * view.dist, look.z + Math.cos(view.yaw) * r); cam.lookAt(look);

    near = null; let nd2 = 3.4 * 3.4;
    for (const p of people) {
      const dx = cam.position.x - p.x, dz = cam.position.z - p.z, cd = Math.hypot(dx, dz), pd = (me.x - p.x) ** 2 + (me.z - p.z) ** 2;
      if (p.load && (cd < 34 || time > 1.5)) p.load();
      if (p.bill) { p.bill.rotation.y = Math.atan2(dx, dz); p.bill.rotation.x = -pt * 0.3; p.bill.scale.y = calm ? 1 : 1 + Math.sin(time * 1.7 + p.phase) * 0.006; }
      const a = clamp((30 - cd) / 6, 0, 1); p.plate.visible = a > 0; p.plate.material.opacity = a; const s = clamp(cd / 14, 0.62, 1.25); p.plate.scale.set(2.4 * s, 0.75 * s, 1); p.plate.center.y = 0;
      if (pd < nd2) { nd2 = pd; near = p; }
    }
    const sel = hover || near || focus; ring.visible = !!sel; if (sel) { ring.position.set(sel.x, sel.y + 0.05, sel.z); ring.material.color.set(classColor(sel.m.cls)); ring.material.opacity = 0.75 + Math.sin(t * 4) * 0.2; }
    if (focus && !path && (me.x - focus.x) ** 2 + (me.z - focus.z) ** 2 > 36) focus = null;
    const nb = $('near'), nid = near && !carded ? near.m.id : ''; if (nb.dataset.id !== nid) { nb.dataset.id = nid; nb.hidden = !nid; if (nid) { nb.style.setProperty('--c', classColor(near.m.cls)); nb.replaceChildren(h('kbd', {}, 'F'), 'Inspect ', h('b', {}, near.m.name)); } }
    if (pin.visible) { pin.userData.t -= dt * (path ? 0 : 3); pin.scale.setScalar(1 + Math.sin(time * 7) * 0.12); if (pin.userData.t <= 0) pin.visible = false; }
    const z = AREAS.find(a => Math.hypot(me.x - a.x, me.z - a.z) < a.r)?.id; if (z && z !== zone) { zone = z; const a = AREAS.find(a => a.id === z), e = $('zone'); e.replaceChildren(h('b', {}, a.name), h('span', {}, a.who)); e.classList.remove('show'); void e.offsetWidth; e.classList.add('show'); }
    fxTime.value = t; tickRune(t); world.lamps.forEach((L, i) => { L.intensity = L.userData.i * (1 + (calm ? 0 : Math.sin(t * 9 + i * 2) * 0.05 + Math.sin(t * 23 + i) * 0.04)); });
    if ((mapT += dt) > 0.08) { mapT = 0; drawMap(); }
    renderer.render(scene, cam); renderer.shadowMap.autoUpdate = false;
    // trade resolution for smoothness when a device struggles
    frames++; fpsT += raw; if (fpsT > 1) { stats.fps = frames / fpsT; if (stats.fps < 42 && dpr > 0.8 && ++slow > 1) { slow = 0; dpr = Math.max(0.8, dpr - 0.25); stats.dpr = dpr; renderer.setPixelRatio(dpr); size(); } else if (stats.fps >= 42) slow = 0; frames = 0; fpsT = 0; }
  }
  const id = decodeURIComponent(location.hash.slice(1)); if (byPerson.has(id)) { goTo(id, true); setTimeout(() => inspect(id), 300); }
  addEventListener('hashchange', () => { const i = decodeURIComponent(location.hash.slice(1)); if (byPerson.has(i)) { goTo(i, true); inspect(i); } });
  requestAnimationFrame(t => { last = t; frame(t); $('loading').classList.add('gone'); setTimeout(() => { $('loading').hidden = true; }, 700); });
  // small read-only handle used by the browser tests
  window.guildBase = { me, view, stats, people, renderer, screen: id => { const p = byPerson.get(id); tmp.set(p.x, p.y + p.h * 0.55, p.z).project(cam); return [(tmp.x + 1) / 2 * innerWidth, (1 - tmp.y) / 2 * innerHeight, tmp.z]; }, blocked, busy: () => !!path };
}

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function mask(img) {
  const w = 72, t = 108, c = document.createElement('canvas'); c.width = w; c.height = t; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, w, t); const a = g.getImageData(0, 0, w, t).data;
  return uv => { const x = Math.floor(uv.x * w), y = Math.floor((1 - uv.y) * t); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const p = x + i, q = y + j; if (p >= 0 && q >= 0 && p < w && q < t && a[(q * w + p) * 4 + 3] > 90) return true; } return false; };
}
function blobTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, 'rgba(14,5,6,.75)'); r.addColorStop(0.6, 'rgba(14,5,6,.4)'); r.addColorStop(1, 'rgba(14,5,6,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
function plate(m) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d'); g.textAlign = 'center'; g.lineJoin = 'round';
  const [first, ...rest] = m.name.split(' '), draw = (t, y, px, col) => { g.font = `700 ${px}px "Alegreya Sans", sans-serif`; while (g.measureText(t).width > 490) g.font = `700 ${--px}px "Alegreya Sans", sans-serif`; g.lineWidth = 11; g.strokeStyle = 'rgba(12,5,4,.92)'; g.strokeText(t, 256, y); g.fillStyle = col; g.fillText(t, 256, y); };
  const paint = () => { g.clearRect(0, 0, 512, 160); draw(first, rest.length ? 68 : 120, 66, classColor(m.cls)); if (rest.length) draw(rest.join(' '), 134, 66, classColor(m.cls)); };
  paint(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; document.fonts?.load('700 60px "Alegreya Sans"').then(() => { paint(); t.needsUpdate = true; }).catch(() => {});
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false }));
}
