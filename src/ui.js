import { classColor } from './figures.js';
import { crestUrl, rankColor, rankName } from './ranks.js';

export function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k === 'style') for (const [p, q] of Object.entries(v)) e.style.setProperty(p, q);
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat().filter(k => k != null && k !== false));
  return e;
}
export const $ = id => document.getElementById(id);

const QUAL = { POOR: '#9d9d9d', COMMON: '#ffffff', UNCOMMON: '#1eff00', RARE: '#3d94ff', EPIC: '#b659ff', LEGENDARY: '#ff8000', ARTIFACT: '#e6cc80', HEIRLOOM: '#00ccff' };
const SLOT = { HEAD: 'Head', NECK: 'Neck', SHOULDER: 'Shoulder', BACK: 'Back', CHEST: 'Chest', SHIRT: 'Shirt', TABARD: 'Tabard', WRIST: 'Wrist', HANDS: 'Hands', WAIST: 'Waist', LEGS: 'Legs', FEET: 'Feet', FINGER_1: 'Ring', FINGER_2: 'Ring', TRINKET_1: 'Trinket', TRINKET_2: 'Trinket', MAIN_HAND: 'Main hand', OFF_HAND: 'Off hand', RANGED: 'Ranged', AMMO: 'Ammo' };
const LEFT = ['HEAD', 'NECK', 'SHOULDER', 'BACK', 'CHEST', 'SHIRT', 'TABARD', 'WRIST'], RIGHT = ['HANDS', 'WAIST', 'LEGS', 'FEET', 'FINGER_1', 'FINGER_2', 'TRINKET_1', 'TRINKET_2'], ARMS = ['MAIN_HAND', 'OFF_HAND', 'RANGED', 'AMMO'];
const ICON = 'https://wow.zamimg.com/images/wow/icons/large/';

const RANK_NOTE = 'Blizzard publishes rank numbers, not titles. 0 is the guild master.';
export const crestImg = (rank, cls = '') => h('img', { class: `crest ${cls}`, src: crestUrl(rank), alt: '' });

/** Icon tile. If the icon CDN fails, the first letter stands in. */
function icon(name, label, cls = '') {
  const box = h('span', { class: `ico ${cls}`, 'aria-hidden': 'true' }, h('b', {}, (label || '?')[0]));
  if (name) {
    const im = h('img', { src: `${ICON}${encodeURIComponent(name)}.jpg`, alt: '', loading: 'lazy', decoding: 'async', referrerpolicy: 'no-referrer' });
    im.addEventListener('error', () => im.remove());
    box.append(im);
  }
  return box;
}

// ---------- tooltip ----------
const tip = $('tip');
let tipOwner = null;
export function hideTip() { tip.hidden = true; if (tipOwner) tipOwner.removeAttribute('aria-describedby'); tipOwner = null; }
function showTip(owner, build) {
  tip.replaceChildren(...build().flat().filter(Boolean)); tip.hidden = false; tipOwner = owner; owner.setAttribute('aria-describedby', 'tip');
  const r = owner.getBoundingClientRect(), w = tip.offsetWidth, t = tip.offsetHeight, W = innerWidth, H = innerHeight;
  let x = r.right + 10; if (x + w > W - 8) x = r.left - w - 10; if (x < 8) x = Math.max(8, Math.min(W - w - 8, r.left + r.width / 2 - w / 2));
  let y = r.top; if (x < r.right && x + w > r.left) y = r.bottom + 8 + t > H ? r.top - t - 8 : r.bottom + 8;
  tip.style.left = `${x}px`; tip.style.top = `${Math.max(8, Math.min(H - t - 8, y))}px`;
}
function tipped(el, build) {
  el.addEventListener('pointerenter', e => e.pointerType === 'mouse' && showTip(el, build));
  el.addEventListener('pointerleave', e => e.pointerType === 'mouse' && hideTip());
  el.addEventListener('focus', () => el.matches(':focus-visible') && showTip(el, build));
  el.addEventListener('blur', hideTip);
  el.addEventListener('click', e => { e.stopPropagation(); showTip(el, build); });
  return el;
}
addEventListener('scroll', hideTip, true);

const line = (t, c = '', r) => t && h('div', { class: `tl ${c}` }, h('span', {}, t), r && h('span', {}, r));
function itemTip(i) {
  const s = i.set;
  return [
    h('div', { class: 'tn', style: { color: QUAL[i.q] } }, i.name),
    line(i.ilvl && `Item Level ${i.ilvl}`, 'gold'), i.mog && line(`Transmogrified to: ${i.mog}`, 'pink'), line(i.bind), line(i.unique),
    line(i.type || SLOT[i.slot], '', i.sub), line(i.dmg, '', i.speed), line(i.dps), line(i.armor), line(i.block),
    (i.stats || []).map(x => line(x)), (i.ench || []).map(x => line(x, 'green')), line(i.dur), line(i.req), (i.spells || []).map(x => line(x, 'green')),
    s && h('div', { class: 'gap' }, line(s.name, 'gold'), (s.items || []).map(([n, on]) => line(`  ${n}`, on ? 'cream' : 'dim')), (s.fx || []).map(x => line(x, 'dim'))),
    i.desc && line(`"${i.desc}"`, 'gold'),
  ];
}

// ---------- roster ----------
const uniqRanks = l => [...new Set(l.map(m => m.rank))].sort((a, b) => a - b);
export function initRoster(data, { choose, thumb }) {
  const list = $('list'), q = $('q'), fc = $('fClass'), fl = $('fLevel'), fp = $('fProf'), count = $('count');
  const uniq = a => [...new Set(a)].sort();
  for (const c of uniq(data.members.map(m => m.cls))) fc.append(h('option', { value: c }, c));
  for (const p of uniq(data.members.flatMap(m => (m.profs || []).map(x => x[0])))) fp.append(h('option', { value: p }, p));
  const rows = data.members.map(m => {
    const im = h('span', { class: 'thumb', style: { '--c': classColor(m.cls) } });
    const go = h('button', { class: 'go', 'aria-label': `Inspect ${m.name}, level ${m.level} ${m.race} ${m.cls}, ${rankName(m.rank)}`, onclick: () => choose(m.id) }, im,
      h('span', { class: 'who' }, h('b', { style: { color: classColor(m.cls) } }, m.name), h('small', {}, `${m.level} ${m.race} ${m.cls}`), h('small', { class: 'dim prof' })));
    const li = h('li', {}, go);
    const text = [m.name, m.name.normalize('NFKD').replace(/[\u0300-\u036f]/g, ''), m.race, m.cls, m.spec, ...(m.profs || []).map(p => p[0])].join(' ').toLowerCase();
    return { m, li, im, text, note: li.querySelector('.prof') };
  });
  const heads = uniqRanks(data.members).map(rank => ({ rank, li: h('li', { class: 'rk', style: { '--r': rankColor(rank) } }, crestImg(rank), h('h3', {}, rankName(rank)), h('span', {})) }));
  const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { const r = rows.find(r => r.li === e.target); seen.unobserve(e.target); thumb(r.m, r.im); } }), { root: list, rootMargin: '200px' });
  const apply = () => {
    const words = q.value.toLowerCase().trim().split(/\s+/).filter(Boolean), [lo, hi] = (fl.value || '0-999').split('-').map(Number);
    let n = 0;
    for (const r of rows) {
      const p = (r.m.profs || []).find(x => x[0] === fp.value);
      const ok = words.every(w => r.text.includes(w)) && (!fc.value || r.m.cls === fc.value) && r.m.level >= lo && r.m.level <= hi && (!fp.value || !!p);
      r.li.hidden = !ok; n += ok;
      r.note.textContent = p ? `${p[0]} ${p[1]}/${p[2]}` : r.m.spec || '';
    }
for (const g of heads) { const l = rows.filter(r => r.m.rank === g.rank), on = l.filter(r => !r.li.hidden).length; if (fp.value) l.sort((a, b) => skill(b.m) - skill(a.m)); g.li.hidden = !on; g.li.lastChild.textContent = on; list.append(g.li, ...l.map(r => r.li)); }
    count.textContent = n === rows.length ? `${n} members` : `${n} of ${rows.length} members`; $('none').hidden = n > 0;
  };
  const skill = m => ((m.profs || []).find(x => x[0] === fp.value) || [0, -1])[1];
  for (const e of [q, fc, fl, fp]) e.addEventListener('input', apply);
  $('clear').addEventListener('click', () => { q.value = fc.value = fl.value = fp.value = ''; apply(); q.focus(); });
  apply(); rows.forEach(r => seen.observe(r.li));
}
export function drawer(open) {
  const d = $('roster'), was = d.classList.contains('open');
  open ??= !was; d.classList.toggle('open', open); d.inert = !open; $('bRoster').setAttribute('aria-expanded', open); if (open !== was) dispatchEvent(new Event('drawer'));
  if (open && matchMedia('(pointer:fine)').matches) $('q').focus(); else if (!open && was) $('view').focus({ preventScroll: true });
}

// ---------- inspect ----------
let tab = 'gear', token = 0, back = null;
const dlg = $('inspect');
export const inspectOpen = () => dlg.open;
const missing = t => h('p', { class: 'missing' }, t);

function gearPane(m, d, pic) {
  if (!d.gear) return missing(`Blizzard has no armory data for ${m.name} yet, so there is no gear to show. Characters under level 10 often have none.`);
  const by = Object.fromEntries(d.gear.map(i => [i.slot, i]));
  const slot = s => {
    const i = by[s];
    if (!i) return h('div', { class: 'slot empty' }, icon(null, SLOT[s]), h('span', { class: 'st' }, h('b', {}, 'Empty'), h('small', {}, SLOT[s])));
    return tipped(h('button', { class: 'slot', type: 'button', style: { '--q': QUAL[i.q] || '#fff' }, 'aria-label': `${SLOT[s]}: ${i.name}, ${(i.q || '').toLowerCase()}` }, icon(i.icon, SLOT[s]),
      h('span', { class: 'st' }, h('b', {}, i.name), h('small', {}, SLOT[s], i.ench && h('em', {}, ` ${i.ench[0].replace(/^Enchanted: /, '')}`)))), () => itemTip(i));
  };
  const other = d.gear.filter(i => !SLOT[i.slot]).map(i => i.slot);
  return h('div', { class: 'gear' }, h('div', { class: 'col' }, LEFT.map(slot)), pic, h('div', { class: 'col right' }, RIGHT.map(slot)), h('div', { class: 'arms' }, [...ARMS, ...other].map(slot)));
}
function talentPane(m, d) {
  if (!d.talents) return missing(`Blizzard returned no talent data for ${m.name}.`);
  const total = d.talents.reduce((a, t) => a + t.pts, 0);
  return h('div', {}, h('p', { class: 'spread' }, h('b', {}, d.talents.map(t => t.pts).join(' / ')), total ? ` ${m.spec || ''}` : ' No talent points spent.'),
    h('div', { class: 'trees' }, d.talents.map(t => h('section', { class: 'tree' }, h('h4', {}, t.name, h('span', {}, String(t.pts))),
      h('div', { class: 'tg' }, (t.nodes || []).map(n => tipped(h('button', { type: 'button', class: `tal ${n.v ? 'on' : ''} ${n.v === n.m ? 'max' : ''}`, style: { 'grid-area': `${n.r}/${n.c}` }, 'aria-label': `${n.n}, ${n.v || 0} of ${n.m}` }, icon(n.i, n.n), h('i', {}, `${n.v || 0}/${n.m}`)),
        () => [h('div', { class: 'tn' }, n.n), line(`Rank ${n.v || 0} of ${n.m}`), n.d ? line(n.d, 'gold') : line('Not learned.', 'dim')]))),
      (t.extra || []).map(n => h('p', { class: 'dim' }, `${n.n} (rank ${n.v}), position in the tree unknown`))))));
}
function profPane(m, d) {
  if (!d.profs) return missing(`Blizzard returned no profession data for ${m.name}.`);
  if (!d.profs.length) return missing(`${m.name} has no professions.`);
  const block = (title, l) => l.length > 0 && h('section', {}, h('h4', {}, title), l.map(p => h('div', { class: 'pr' }, h('div', { class: 'ph' }, h('b', {}, p.n), h('span', {}, `${p.s} / ${p.m}`)),
    h('div', { class: 'bar' }, h('i', { style: { width: `${p.m ? p.s / p.m * 100 : 0}%` } })),
    p.rec && p.rec.length ? h('details', {}, h('summary', {}, `${p.rec.length} known recipe${p.rec.length > 1 ? 's' : ''}`), h('ul', {}, p.rec.map(r => h('li', {}, r)))) : h('small', { class: 'dim' }, 'No recipes listed'))));
  return h('div', { class: 'profs' }, block('Primary', d.profs.filter(p => p.p)), block('Secondary', d.profs.filter(p => !p.p)));
}

export async function inspect(m, { step, picture, goTo, onClose }) {
  const my = ++token; hideTip();
  if (!dlg.open) back = document.activeElement;
  const body = h('div', { class: 'pane', id: 'pane', role: 'tabpanel', tabindex: '-1' }, h('p', { class: 'missing' }, 'Loading…'));
  const tabs = [['gear', 'Gear'], ['talents', 'Talents'], ['profs', 'Professions']].map(([k, t]) => h('button', { role: 'tab', id: `t-${k}`, 'aria-controls': 'pane', type: 'button', onclick: () => pick(k) }, t));
  const bar = h('div', { class: 'tabs', role: 'tablist', onkeydown: e => { const i = tabs.indexOf(document.activeElement), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d && i >= 0) { const n = tabs[(i + d + 3) % 3]; n.click(); n.focus(); } } }, tabs);
  const url = `https://worldofwarcraft.blizzard.com/forever/us/armory/character/${encodeURIComponent(m.slug)}`;
  dlg.style.setProperty('--c', classColor(m.cls));
  dlg.replaceChildren(h('header', {}, crestImg(m.rank, 'big'), h('div', { class: 'ttl' }, h('h2', { id: 'iname' }, m.name), h('p', {}, `Level ${m.level} ${m.race} `, h('b', {}, m.cls), h('span', { class: 'rank', title: RANK_NOTE, style: { '--r': rankColor(m.rank) } }, `  ·  ${rankName(m.rank)}`), m.spec && h('span', { class: 'dim' }, `  ·  ${m.spec}`))),
    h('div', { class: 'acts' }, h('button', { type: 'button', class: 'sq', 'aria-label': 'Previous member', onclick: () => step(-1) }, '‹'), h('button', { type: 'button', class: 'sq', 'aria-label': 'Next member', onclick: () => step(1) }, '›'), h('button', { type: 'button', class: 'sq', id: 'iclose', 'aria-label': 'Close', onclick: () => dlg.close() }, '✕'))),
    bar, body, h('footer', {}, h('button', { type: 'button', class: 'mini', onclick: () => { dlg.close(); goTo(m.id); } }, 'Find in camp'), m.img && h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, 'Official armory page')));
  dlg.onclose = () => { token++; hideTip(); onClose(); back?.focus?.({ preventScroll: true }); };
  dlg.append(tip); // the dialog sits in the top layer, so its tooltip has to live inside it
  if (!dlg.open) dlg.showModal();
  $('iclose').focus();
  let d = null;
  function pick(k) {
    tab = k; hideTip(); tabs.forEach(t => { const on = t.id === `t-${k}`; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; }); body.setAttribute('aria-labelledby', `t-${k}`);
    if (!d) return;
    const pic = h('figure', { class: 'pic' }, picture(m), !m.img && h('figcaption', {}, 'Stand-in figure. Blizzard has no render for this character yet.'));
    body.replaceChildren(...(k === 'gear' ? (d.gear ? [gearPane(m, d, pic)] : [h('div', { class: 'nogear' }, pic, gearPane(m, d))]) : [k === 'talents' ? talentPane(m, d) : profPane(m, d)])); body.scrollTop = 0;
  }
  pick(tab);
  try {
    const r = await fetch(`data/c/${m.id}.json`, { cache: 'no-cache' }); if (!r.ok) throw 0; const j = await r.json(); if (my !== token) return; d = j; pick(tab);
  } catch { if (my === token) body.replaceChildren(missing('Could not load this character. Check your connection and try again.'), h('button', { class: 'mini', type: 'button', onclick: () => inspect(m, { step, picture, goTo, onClose }) }, 'Try again')); }
}
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); else if (!e.target.closest('.slot,.tal')) hideTip(); });
