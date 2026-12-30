import * as THREE from 'three';
import { buildWorld } from './world.js';
import { levelBadge } from './badge.js';
import { createFilter } from './filter.js';
import { PITCH, plan } from './layout.js';
import { LAIR, rankColor, rankName, tierOf } from './ranks.js';
import { buildFx, tickRune } from './fx.js';
import { classColor, figure, portrait } from './figures.js';
import { $, h, initRoster, drawer, inspect as openInspect, inspectOpen, crestImg } from './ui.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer:coarse)').matches;
const PX = 6.2; // metres covered by the full height of a Blizzard render frame; keeps races at true relative size
const canvas = $('view');

const data = await fetch('data/roster.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : Promise.reject(r.status)).catch(() => null);
if (!data) { $('loading').replaceChildren(h('p', {}, 'The roster could not be loaded. Refresh the page to try again.')); throw new Error('roster unavailable'); }
$('meta').textContent = `${data.count} members · ${data.faction} · ${data.ruleset}`;
$('asof').textContent = `Data as of ${data.asOfText}`;

for (const m of data.members) m.tier = tierOf(m.rank); // members arrive sorted by rank, then level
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

// ---------- inspect ----------
let camp = null; // set once the 3D view is running
function inspect(id) {
  const m = byId.get(id); if (!m) return;
  history.replaceState(null, '', `#${id}`); card(null);
  const step = d => { const l = data.members, n = l[(l.indexOf(m) + d + l.length) % l.length].id; camp?.show(n, true); inspect(n); };
  openInspect(m, { picture, step, goTo: i => camp?.show(i), onClose: () => history.replaceState(null, '', location.pathname + location.search) });
}
const filter = createFilter(data.members);
initRoster(data, filter, { thumb, choose: id => { if (innerWidth < 800 && camp) drawer(false); if (camp) camp.show(id).then(ok => ok && inspect(id)); else inspect(id); } });
$('bRoster').onclick = () => drawer(); $('rClose').onclick = () => drawer(false);
$('bHelp').onclick = () => $('help').showModal(); $('hClose').onclick = () => $('help').close();
$('help').addEventListener('click', e => { if (e.target === $('help')) $('help').close(); });
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || inspectOpen() || $('help').open) return;
  if (e.key === 'Escape') { drawer(false); card(null); }
  else if (e.code === 'KeyR' && !/^(INPUT|SELECT)$/.test(e.target.tagName)) { e.preventDefault(); drawer(); }
});

// ---------- name card (mouse only; a tap goes straight to inspect) ----------
function card(m, x, y) {
  const c = $('card'); c.hidden = !m; if (!m) return;
  c.style.setProperty('--c', classColor(m.cls));
  c.replaceChildren(...[h('b', {}, m.name), h('span', { class: 'lvl' }, levelBadge(m.level), `${m.race} ${m.cls}`), h('span', { class: 'cr', style: { '--r': rankColor(m.tier) } }, crestImg(m.tier), rankName(m.tier)), m.spec && h('span', { class: 'dim' }, m.spec), m.player && h('span', { class: 'by' }, `Played by ${m.player}`), h('span', { class: 'hint' }, 'Click to inspect')].filter(Boolean));
  const w = c.offsetWidth, t = c.offsetHeight;
  c.style.left = `${x + 18 + w > innerWidth - 8 ? x - w - 18 : x + 18}px`; c.style.top = `${clamp(y + 14, 8, innerHeight - t - 8)}px`;
}

try { start(); } catch (e) {
  console.warn('3D view unavailable:', e.message);
  document.body.classList.add('flat'); $('loading').hidden = true; $('nogl').hidden = false; drawer(true);
}

function start() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  let dpr = Math.min(devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(22, 1, 5, 900), TAN = Math.tan(11 * Math.PI / 180), SIN = Math.sin(PITCH), COS = Math.cos(PITCH);

  // ---------- people: levels come straight from the live rank of whoever is on the roster ----------
  const crowd = tier => data.members.filter(m => m.tier === tier).map(m => ({ m, w: m.img ? m.img.w / 1200 * PX : 2.2, h: m.img ? m.img.k * PX : 3.1 }));
  const ranks = [...new Set(data.members.map(m => m.tier))].filter(t => t !== LAIR).sort((a, b) => a - b).map(rank => ({ rank, list: crowd(rank) }));
  const L = plan(ranks, crowd(LAIR), LAIR, innerWidth - 20, innerHeight - $('top').offsetHeight - (innerWidth < 800 || innerHeight < 500 ? 130 : 142));
  const places = [...L.tiers, L.lair].sort((a, b) => a.rank - b.rank); // every rank's spot, in rank order
  const people = places.flatMap(t => t.folk.map(f => ({ m: f.p.m, w: f.p.w * f.size, h: f.p.h * f.size, size: f.size, x: f.x, y: f.y, z: f.z, tier: t })));
  const world = buildWorld(scene, touch, L), fxTime = buildFx(scene), slopeY = z => L.y0 + L.slope * z, RISE = SIN - L.slope * COS; // RISE: screen metres per metre of z along the slope
  const byPerson = new Map(people.map(p => [p.m.id, p]));
  const discs = new THREE.InstancedMesh(new THREE.CircleGeometry(0.95, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }), people.length);
  discs.frustumCulled = false; scene.add(discs);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.22, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); ring.visible = false; scene.add(ring);
  // cutouts stand nearly upright, so heads clear the level behind, and are stretched to cancel the camera's foreshortening
  const small = innerWidth < 800 || innerHeight < 500, LEAN = 0.12, TALL = 1 / Math.cos(PITCH - LEAN), loader = new THREE.TextureLoader(), names = $('names');
  // people outside the filter stay exactly where they are, turned to shadow
  function shade(p) { const off = !filter.matches(p.m); if (p.dim) p.dim.value = off ? 1 : 0; if (p.fig) p.fig.material.color.setScalar(off ? 0.5 : 1); p.badge?.classList.toggle('dim', off); }
  people.forEach((p, i) => {
    discs.setMatrixAt(i, new THREE.Matrix4().makeScale(p.size, 1, p.size).setPosition(p.x, p.y + 0.12, p.z));
    p.g = new THREE.Group(); p.g.position.set(p.x, p.y, p.z); scene.add(p.g);
    p.head = new THREE.Vector3(p.x, p.y + p.h * TALL * Math.cos(LEAN) + 0.05, p.z - p.h * TALL * Math.sin(LEAN));
    p.label = h('span', { style: { '--c': classColor(p.m.cls) } }); p.badge = levelBadge(p.m.level); names.prepend(p.badge); names.append(p.label);
    const standInFigure = () => { p.fig = figure(p.m.race, p.m.cls); p.fig.scale.setScalar(p.h / p.fig.userData.h); p.fig.rotation.x = -0.35; p.g.add(p.fig); shade(p); };
    if (!p.m.img) return standInFigure();
    const { w, h: ph, ax } = p.m.img, W = w / 1200 * PX * p.size, H = ph / 1200 * PX * p.size;
    loader.load(p.m.img.src, t => {
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      const geo = new THREE.PlaneGeometry(W, H); geo.translate(W / 2 - ax * W, H / 2 - 0.02, 0);
      const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.3, color: new THREE.Color(1.5, 1.42, 1.36) });
      p.edge = { value: new THREE.Vector4(1, 1, 1, 0) }; p.dim = { value: 0 }; shade(p);
      mat.onBeforeCompile = s => {
        s.uniforms.edge = p.edge; s.uniforms.dim = p.dim; s.uniforms.px = { value: new THREE.Vector2(6 / w, 6 / ph) };
        s.fragmentShader = 'uniform vec4 edge; uniform vec2 px; uniform float dim;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11)))*vec3(.55,.5,.5),dim*.8);
          if(edge.a>0.){ float a=0.; for(int i=0;i<12;i++){ float r=float(i)*.5236; a=max(a,texture2D(map,vMapUv+vec2(cos(r),sin(r))*px).a); } a=smoothstep(.25,.75,a); diffuseColor=vec4(mix(edge.rgb,diffuseColor.rgb,smoothstep(.35,.85,diffuseColor.a)),max(a,diffuseColor.a)); }
          diffuseColor.a*=1.-dim*.2;`);
      };
      p.bill = new THREE.Mesh(geo, mat); p.bill.rotation.x = -LEAN; p.bill.scale.y = TALL; p.g.add(p.bill); p.mask = mask(t.image); fresh = true;
    }, undefined, standInFigure);
  });

  // ---------- view: a point on the ground and a distance, nothing else ----------
  let W = 1, H = 1, usable = { l: 0, r: 1, t: 0, b: 1 }, fit = { x: 0, z: 0, d: 150 }, glide = null, atHome = true, fresh = true, dirty = true, active = null, focus = null, hover = null;
  const view = { x: 0, z: 0, d: 150 }, near = () => H / 2 / TAN / 95, scale = d => H / 2 / TAN / d; // scale = pixels per metre
  const tmp = new THREE.Vector3(), copy = v => ({ x: v.x, z: v.z, d: v.d });
  const reachZ = (L.front - L.back) * 0.5;
  function limit(v) { // zoomed right out the view is locked on the camp; zooming in frees it to pan as far as the edge
    v.d = clamp(v.d, near(), fit.d); const k = Math.min(1, (1 - v.d / fit.d) * 2.5);
const dx = v.x - fit.x, dz = v.z - fit.z, over = Math.hypot(dx / (Math.max(L.hw, L.lair.x + L.lair.w / 2) + 7), dz / reachZ); // stay on the stronghold
    if (over > k) { v.x = fit.x + dx * k / over; v.z = fit.z + dz * k / over; } return v;
  }
  const onSlope = (y, z) => (z * SIN - y * COS + L.y0 * COS) / RISE; // z of the slope point that sits at the same height on screen
  function pose(v) { const y = slopeY(v.z); cam.position.set(v.x, y + SIN * v.d, v.z + COS * v.d); cam.lookAt(v.x, y, v.z); cam.updateMatrixWorld(); }
  const toScreen = v => { tmp.copy(v).project(cam); return [(tmp.x + 1) / 2 * W, (1 - tmp.y) / 2 * H]; };
  function frameOf(pts) { // closest view that holds every point inside the uncovered part of the screen
    const v = { x: 0, z: 0, d: 160 }, uw = usable.r - usable.l, uh = usable.b - usable.t;
    for (let i = 0; i < 14; i++) {
      pose(v); const s = pts.map(toScreen), xs = s.map(q => q[0]), ys = s.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), m = scale(v.d);
      v.x += ((x0 + x1) / 2 - (usable.l + usable.r) / 2) / m; v.z += ((y0 + y1) / 2 - (usable.t + usable.b) / 2) / m / RISE; v.d *= Math.max((x1 - x0) / uw, (y1 - y0) / uh);
    }
    return v;
  }
  const around = l => l.flatMap(p => [-1, 1].flatMap(q => [new THREE.Vector3(p.x + q * 2, p.y, p.z + 0.6), new THREE.Vector3(p.x + q * 2, p.head.y + 1.4, p.head.z)]));
  const lairCorners = () => { const G = L.lair, up = G.tall - G.deep * SIN; return [-1, 1].flatMap(q => [new THREE.Vector3(G.x + q * G.w / 2, G.y, G.z + G.deep + 0.6), new THREE.Vector3(G.x + q * G.w * 0.4, G.y + up * COS, G.z - up * SIN)]); };
  const opening = () => { const v = copy(fit); if (scale(v.d) < 6) { const t = L.tiers[Math.min(3, L.tiers.length - 1)]; v.d = H / 2 / TAN / 11; v.z = onSlope(t.y, t.front); } return limit(v); }; // very short screens start closer, on the upper ranks
  function size() {
    W = innerWidth; H = innerHeight; renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); cam.aspect = W / H;
    const wide = W >= 800 && $('roster').classList.contains('open');
    usable = { l: 10, r: W - (wide ? 394 : 10), t: $('top').offsetHeight - 14, b: H - $('bar').offsetHeight + 16 };
    cam.setViewOffset(W, H, W / 2 - (usable.l + usable.r) / 2, H / 2 - (usable.t + usable.b) / 2, W, H); // centre on the uncovered part
    const top = L.tiers[0]; fit = frameOf([...around(people), ...L.tiers.flatMap(t => [-1, 1].map(q => new THREE.Vector3(q * (t.hw + 0.4), t.y, t.front))), ...lairCorners(), new THREE.Vector3(0, top.y + 9, L.back + 1.6), new THREE.Vector3(0, 0, L.front + 1.2)]);
    if (!glide) Object.assign(view, atHome ? opening() : limit(view)); dirty = true;
  }
  function moveTo(v, instant, area = null) {
    glide?.done(false); limit(v); atHome = false; mark(area); card(null); setHover(null);
    return new Promise(done => { if (instant || calm) { Object.assign(view, v); glide = null; dirty = fresh = true; done(true); } else glide = { from: copy(view), to: v, t: 0, done }; });
  }
  function interrupt() { if (glide) { const g = glide; glide = null; g.done(false); } atHome = false; mark(null); }
  const whole = () => { focus = null; const p = moveTo(copy(fit), false, 'all'); atHome = scale(fit.d) >= 6; return p; };
  camp = { show(id, instant) { const p = byPerson.get(id); focus = p; $('live').textContent = `${p.m.name}, ${rankName(p.m.tier)}`; return moveTo({ x: p.x, z: onSlope(p.y + p.h * 0.45 * COS, p.z - p.h * 0.3), d: H / 2 / TAN / (W < 800 ? 42 : 52) }, instant); } };

  const buttons = new Map(), addButton = (id, label, name, go) => { const e = h('button', { type: 'button', onclick: go, 'aria-label': label, title: label, 'aria-pressed': 'false' }, ...name); buttons.set(id, e); $('areas').append(e); };
  function mark(id) { if (id === active) return; buttons.get(active)?.setAttribute('aria-pressed', 'false'); active = id; buttons.get(id)?.setAttribute('aria-pressed', 'true'); }
  addButton('all', 'Whole base', [h('span', { class: 'long' }, 'Whole base'), h('span', { class: 'short' }, 'All')], whole);
  for (const t of places) addButton(t.rank, `${rankName(t.rank)} (${t.n})`, [crestImg(t.rank), h('span', { class: 'long' }, rankName(t.rank)), h('i', {}, String(t.n))], () => { focus = null; const v = frameOf([...around(people.filter(p => p.tier === t)), ...(t === L.lair ? lairCorners() : [])]); v.d = Math.max(v.d, H / 2 / TAN / (W < 800 ? 34 : 46)); moveTo(v, false, t.rank); });

  // ---------- pointer ----------
  const ray = new THREE.Raycaster(), nd = new THREE.Vector2(), plane = new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, -L.slope).normalize(), new THREE.Vector3(0, L.y0, 0));
  const aim = (x, y) => { nd.set(x / W * 2 - 1, 1 - y / H * 2); ray.setFromCamera(nd, cam); };
  const ground = (x, y) => { aim(x, y); return ray.ray.intersectPlane(plane, new THREE.Vector3()); };
  function pick(x, y, reach) {
    aim(x, y); let best = null, bd = Infinity;
    for (const p of people) { const o = p.bill || p.fig, r = o && ray.intersectObject(o, false).find(r => !p.mask || p.mask(r.uv)); if (r && r.distance < bd) { bd = r.distance; best = p; } }
    if (best) return best;
    best = people.find(p => p.tag && x >= p.tag[0] && x <= p.tag[2] && y >= p.tag[1] && y <= p.tag[3]); if (best) return best;
    best = people.find(p => p.box && x >= p.box[0] && x <= p.box[2] && y >= p.box[1] && y <= p.box[3]); if (best) return best; // names count too
    let d = reach; for (const p of people) { const a = toScreen(p.g.position), b = toScreen(p.head), t = clamp((y - b[1]) / (a[1] - b[1] || 1), 0, 1), q = Math.hypot(b[0] + (a[0] - b[0]) * t - x, b[1] + (a[1] - b[1]) * t - y); if (q < d) { d = q; best = p; } }
    return best;
  }
  function setHover(p) { if (p === hover) return; if (hover?.edge) hover.edge.value.w = 0; hover = p; if (p?.edge) { const c = new THREE.Color(classColor(p.m.cls)); p.edge.value.set(c.r, c.g, c.b, 1); } canvas.style.cursor = p ? 'pointer' : ''; dirty = true; }
  const zoomAt = (x, y, f) => { const a = ground(x, y); view.d *= f; limit(view); pose(view); const b = ground(x, y); if (a && b) { view.x += a.x - b.x; view.z += a.z - b.z; } limit(view); pose(view); dirty = true; };

  const ptr = new Map(); let start = null, dragged = false, pinch = 0;
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    canvas.focus({ preventScroll: true }); canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0;
    if (ptr.size === 1) { start = [e.clientX, e.clientY]; dragged = false; } else dragged = true;
  });
  canvas.addEventListener('pointermove', e => {
    const q = ptr.get(e.pointerId), x = e.clientX, y = e.clientY;
    if (!q) { if (e.pointerType === 'mouse' && !glide) { const p = pick(x, y, 0); setHover(p); card(p?.m, x, y); } return; }
    const ox = q[0], oy = q[1];
    if (!dragged) { if (Math.hypot(x - start[0], y - start[1]) <= (e.pointerType === 'mouse' ? 5 : 10)) return; dragged = true; q[0] = x; q[1] = y; interrupt(); card(null); setHover(null); canvas.classList.add('drag'); return; }
    if (ptr.size === 2) {
      const mid = () => { const [a, b] = [...ptr.values()]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1])]; };
      const a = mid(); q[0] = x; q[1] = y; const b = mid(); interrupt(); pan(a, b); if (pinch && b[2] > 0) zoomAt(b[0], b[1], pinch / b[2]); pinch = b[2]; return;
    }
    q[0] = x; q[1] = y; interrupt(); pan([ox, oy], [x, y]);
  });
  function pan(a, b) { const p = ground(a[0], a[1]), q = ground(b[0], b[1]); if (p && q) { view.x += p.x - q.x; view.z += p.z - q.z; limit(view); pose(view); dirty = true; } }
  const up = e => {
    if (!ptr.delete(e.pointerId)) return; pinch = 0; if (!ptr.size) canvas.classList.remove('drag');
    if (dragged || e.type !== 'pointerup') return;
    const p = pick(e.clientX, e.clientY, e.pointerType === 'mouse' ? 0 : 16); focus = p; dirty = true; if (p) inspect(p.m.id);
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', () => { card(null); setHover(null); });
  canvas.addEventListener('wheel', e => { e.preventDefault(); interrupt(); card(null); setHover(null); zoomAt(e.clientX, e.clientY, Math.exp(clamp(e.deltaY * (e.deltaMode ? 20 : 1), -160, 160) * (e.ctrlKey ? 0.008 : 0.0016))); }, { passive: false });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  const held = new Set(), ARROW = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  canvas.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (ARROW[e.key]) { e.preventDefault(); held.add(e.key); interrupt(); card(null); }
    else if (e.key === '0' || e.key === 'Home') whole();
    else if ('+=-_'.includes(e.key)) { interrupt(); zoomAt((usable.l + usable.r) / 2, (usable.t + usable.b) / 2, '+='.includes(e.key) ? 0.85 : 1.18); }
  });
  addEventListener('keyup', e => held.delete(e.key)); addEventListener('blur', () => held.clear()); canvas.addEventListener('blur', () => held.clear());

  // ---------- names: fixed size on screen; when crowded, higher ranks win and the rest wait for a closer zoom ----------
  const measure = () => people.forEach(p => { p.lw = p.label.offsetWidth; p.lh = p.label.offsetHeight; });
  // ---------- level badges: always at the viewer's right of the feet, shrinking a little on small screens but never hidden ----------
  function placeBadges() {
    const m = scale(view.d), px = clamp(m * 1.5, small ? 17 : 25, 46); // whole badge, flares included, is 56/46 of this
    return people.map(p => {
      const [fx, fy] = toScreen(p.g.position), x = fx + p.h * 0.17 * m + px * 0.42, y = fy - px * 0.06, r = px / 2;
      p.badge.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) scale(${(px / 46).toFixed(3)})`;
      return p.tag = [x - r, y - r, x + r, y + r];
    });
  }
  function layoutNames() {
    const big = clamp(scale(view.d) / 26, 0.86, 1.3), on = filter.active(), tags = placeBadges(), put = on ? tags.filter((_, i) => filter.matches(people[i].m)) : [...tags], hot = p => p === hover || p === focus, order = [...people].sort((a, b) => hot(b) - hot(a)); // people are already in rank order
    for (const p of order) {
      const [x, y] = toScreen(p.head); let spot = null;
      // a filtered view has few names, so work harder to fit each one: a little smaller, then nudged
      if (hot(p) || !on || filter.matches(p.m)) for (const [k, dx, dy] of on || small ? [[1, 0, 0], [0.86, 0, 0], [0.86, 0, -12], [0.86, -14, 0], [0.86, 14, 0], [0.8, 0, 12], [0.8, 0, -24], [0.8, -22, -10], [0.8, 22, -10]] : [[1, 0, 0]]) {
        const s = big * k, b = [x + dx - p.lw * s / 2, y + dy - p.lh * s - 1, x + dx + p.lw * s / 2, y + dy - 1];
        if (hot(p) || !put.some(o => b[0] < o[2] + 2 && b[2] > o[0] - 2 && b[1] < o[3] && b[3] > o[1])) { spot = { s, b, dx, dy }; break; }
      }
      p.box = spot?.b ?? null; if (spot) put.push(spot.b); p.label.className = spot ? hot(p) ? 'hot' : '' : 'off';
      if (spot) p.label.style.transform = `translate(${(x + spot.dx).toFixed(1)}px,${(y + spot.dy - 1).toFixed(1)}px) translate(-50%,-100%) scale(${spot.s.toFixed(3)})`;
    }
    // names only yield to lit badges; a dimmed badge that ends up under a name fades right back
    for (const p of people) p.badge.classList.toggle('under', on && !filter.matches(p.m) && people.some(q => q.box && q.box[0] < p.tag[2] && q.box[2] > p.tag[0] && q.box[1] < p.tag[3] && q.box[3] > p.tag[1]));
  }
  filter.onChange(() => {
    if (focus && filter.active() && !filter.matches(focus.m)) focus = null;
    for (const p of people) { shade(p); p.label.replaceChildren(p.m.name.replace(' ', '\n'), ...filter.skills(p.m).map(q => h('i', {}, `\n${filter.severalProfessions() ? q[0] : 'Skill'} ${q[1]}`))); }
    measure(); dirty = fresh = true;
  });

  // ---------- loop ----------
  let last = performance.now(), slow = 0, frames = 0, fpsT = 0, time = 0; const stats = { fps: 0, dpr };
  function frame(now) {
    requestAnimationFrame(frame);
    const raw = (now - last) / 1000; last = now;
    if (document.hidden || ((inspectOpen() || $('help').open) && !fresh)) { frames = 0; fpsT = 0; return; }
    fresh = false; const dt = Math.min(0.05, Math.max(0.001, raw)); time += dt; const t = calm ? 2 : time;
    if (glide) {
      const g = glide; g.t = Math.min(1, g.t + dt / 0.75); const k = g.t * g.t * (3 - 2 * g.t);
      view.x = g.from.x + (g.to.x - g.from.x) * k; view.z = g.from.z + (g.to.z - g.from.z) * k; view.d = Math.exp(Math.log(g.from.d) + (Math.log(g.to.d) - Math.log(g.from.d)) * k); dirty = true;
      if (g.t === 1) { glide = null; fresh = true; g.done(true); }
    }
    for (const k of held) { view.x += ARROW[k][0] * dt * 560 / scale(view.d); view.z += ARROW[k][1] * dt * 560 / scale(view.d) / RISE; limit(view); dirty = true; }
    if (dirty) { dirty = false; pose(view); layoutNames(); }
    const sel = hover || focus; ring.visible = !!sel; if (sel) { ring.position.set(sel.x, sel.y + 0.14, sel.z); ring.scale.setScalar(sel.size); ring.material.color.set(classColor(sel.m.cls)); ring.material.opacity = 0.75 + Math.sin(t * 4) * 0.2; }
    if (!calm) for (const p of people) if (p.bill) p.bill.scale.y = TALL * (1 + Math.sin(time * 1.7 + p.x) * 0.006);
    fxTime.value = t; tickRune(t); world.lamps.forEach((L, i) => { L.intensity = L.userData.i * (1 + (calm ? 0 : Math.sin(t * 9 + i * 2) * 0.05 + Math.sin(t * 23 + i) * 0.04)); });
    renderer.render(scene, cam); renderer.shadowMap.autoUpdate = false;
    // trade resolution for smoothness when a device struggles
    frames++; fpsT += raw; if (fpsT > 1) { stats.fps = frames / fpsT; if (stats.fps < 42 && dpr > 0.8 && ++slow > 1) { slow = 0; dpr = Math.max(0.8, dpr - 0.25); stats.dpr = dpr; size(); } else if (stats.fps >= 42) slow = 0; frames = 0; fpsT = 0; }
  }
  addEventListener('resize', size); addEventListener('drawer', size);
  if (touch) matchMedia('(orientation: portrait)').addEventListener('change', () => location.reload()); // the levels are laid out for the screen's shape
  measure(); size(); document.fonts?.ready.then(() => { measure(); size(); });
  if (scale(fit.d) >= 6) mark('all');
  const fromHash = () => { const id = decodeURIComponent(location.hash.slice(1)); if (byPerson.has(id)) { camp.show(id, true); inspect(id); } };
  addEventListener('hashchange', fromHash); fromHash();
  requestAnimationFrame(t => { last = t; frame(t); $('loading').classList.add('gone'); setTimeout(() => { $('loading').hidden = true; }, 700); });
  // small read-only handle used by the browser tests
  window.guildBase = { view, filter, plan: L, stats, people, busy: () => !!glide, usable: () => usable, scale: () => scale(view.d), pick: (x, y) => pick(x, y, 0)?.m.id, screen: id => { const p = byPerson.get(id), a = toScreen(p.g.position), b = toScreen(p.head); return [(a[0] + b[0]) / 2, a[1] * 0.45 + b[1] * 0.55]; } };
}

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function mask(img) {
  const w = 72, t = 108, c = document.createElement('canvas'); c.width = w; c.height = t; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, w, t); const a = g.getImageData(0, 0, w, t).data;
  return uv => { const x = Math.floor(uv.x * w), y = Math.floor((1 - uv.y) * t); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const p = x + i, q = y + j; if (p >= 0 && q >= 0 && p < w && q < t && a[(q * w + p) * 4 + 3] > 90) return true; } return false; };
}
function blobTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, 'rgba(14,5,6,.75)'); r.addColorStop(0.6, 'rgba(14,5,6,.4)'); r.addColorStop(1, 'rgba(14,5,6,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
