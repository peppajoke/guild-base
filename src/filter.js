// One filter for everything: the figures in the base, the roster list and the page address all follow it.
// Choices inside a group mean "any of these"; the groups, the level range and the search box must all match.
import { $, h } from './ui.js';

const GROUPS = [['prof', 'Profession'], ['class', 'Class'], ['race', 'Race']];
const plain = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function createFilter(members) {
  const on = { prof: new Set(), class: new Set(), race: new Set() }, extra = { level: '', q: '' }, listeners = [];
  // options and counts come from the people actually shown
  const tally = get => { const c = new Map(); for (const m of members) for (const v of get(m)) c.set(v, (c.get(v) || 0) + 1); return [...c].sort((a, b) => a[0] < b[0] ? -1 : 1); };
  const main = new Set(members.flatMap(m => (m.profs || []).filter(p => p[3]).map(p => p[0]))), profs = tally(m => (m.profs || []).map(p => p[0]));
  const options = { prof: [['Main', profs.filter(p => main.has(p[0]))], ['Secondary', profs.filter(p => !main.has(p[0]))]], class: [['', tally(m => [m.cls])]], race: [['', tally(m => [m.race])]] };
  const text = new Map(members.map(m => [m, plain([m.name, m.player, m.race, m.cls, m.spec, ...(m.profs || []).map(p => p[0])].filter(Boolean).join(' '))]));
  let hits = new Set(members);

  const F = {
    count: () => hits.size, total: members.length, matches: m => hits.has(m), byProfession: () => on.prof.size > 0,
    active: () => Object.values(on).some(s => s.size) || !!extra.level || !!extra.q.trim(),
    /** The chosen professions this member has, best skill first: [name, skill, max]. */
    skills: m => (m.profs || []).filter(p => on.prof.has(p[0])).sort((a, b) => b[1] - a[1]),
    severalProfessions: () => on.prof.size > 1,
    set(key, value) { extra[key] = value; update(); }, get: key => extra[key],
    clear() { for (const s of Object.values(on)) s.clear(); extra.level = extra.q = ''; update(); },
    onChange(fn) { listeners.push(fn); fn(); },
  };
  function update(keepUrl) {
    const words = plain(extra.q).trim().split(/\s+/).filter(Boolean), [lo, hi] = (extra.level || '0-999').split('-').map(Number);
    hits = new Set(members.filter(m => (!on.prof.size || F.skills(m).length) && (!on.class.size || on.class.has(m.cls)) && (!on.race.size || on.race.has(m.race)) && m.level >= lo && m.level <= hi && words.every(w => text.get(m).includes(w))));
    if (!keepUrl) { const u = new URLSearchParams(); for (const [k, s] of Object.entries(on)) if (s.size) u.set(k, [...s].join(',')); for (const [k, v] of Object.entries(extra)) if (v.trim()) u.set(k, v.trim()); const qs = u.toString().replace(/%2C/g, ','); history.replaceState(null, '', location.pathname + (qs ? `?${qs}` : '') + location.hash); }
    paint(); listeners.forEach(fn => fn());
  }
  function read() { // a shared address: only values that exist here are accepted
    const u = new URLSearchParams(location.search);
    for (const [k] of GROUPS) { const known = new Map(options[k].flatMap(g => g[1]).map(([v]) => [v.toLowerCase(), v])); on[k].clear(); for (const v of (u.get(k) || '').split(',')) { const hit = known.get(v.trim().toLowerCase()); if (hit) on[k].add(hit); } }
    extra.level = [...$('fLevel').options].some(o => o.value === u.get('level')) ? u.get('level') : ''; extra.q = (u.get('q') || '').slice(0, 60);
  }

  // ---------- the bar, and the panel it opens (a popover on desktop, a small sheet on phones) ----------
  const panel = $('fpanel'), small = matchMedia('(max-width:800px),(max-height:500px)'), boxes = [], tags = {}; let open = null, opener = null;
  const sections = GROUPS.map(([k, name]) => {
    const set = h('fieldset', { 'data-group': k }, h('legend', {}, name));
    for (const [label, list] of options[k]) if (list.length) set.append(h('div', { class: 'opts', role: label ? 'group' : null, 'aria-label': label || null }, label && h('small', {}, label), list.map(([v, n]) => {
      const box = h('input', { type: 'checkbox', value: v, onchange: () => { box.checked ? on[k].add(v) : on[k].delete(v); update(); } }); boxes.push([k, v, box]);
      return h('label', {}, box, h('span', {}, v), h('i', {}, String(n)));
    })));
    return set;
  });
  const done = h('button', { type: 'button', class: 'mini', onclick: () => show(null) }, 'Done'), say = h('b', {});
  panel.append(h('div', { class: 'fhead' }, say, h('button', { type: 'button', class: 'mini fclear', onclick: () => F.clear() }, 'Clear'), done), ...sections);
  const button = (k, name) => { const e = h('button', { type: 'button', 'aria-expanded': 'false', 'aria-controls': 'fpanel', class: k === 'all' ? 'one' : 'each', onclick: () => show(open === k ? null : k, e) }, name, tags[k] = h('i', {})); return e; };
  const buttons = Object.fromEntries([['all', 'Filter'], ...GROUPS].map(([k, name]) => [k, button(k, name)]));
  $('fbtns').append(...Object.values(buttons)); $('rFilter').onclick = () => show(open ? null : 'all', $('rFilter')); $('fclear').onclick = () => F.clear();
  function show(k, from) {
    if (!k && open && panel.contains(document.activeElement)) opener?.focus({ preventScroll: true });
    open = k; opener = from || opener; panel.hidden = !k; for (const [id, b] of Object.entries(buttons)) b.setAttribute('aria-expanded', id === k);
    if (!k) return;
    for (const s of sections) s.hidden = k !== 'all' && s.dataset.group !== k;
    panel.classList.toggle('sheet', k === 'all'); panel.style.left = panel.style.bottom = '';
    if (k !== 'all') { const r = from.getBoundingClientRect(); panel.style.left = `${Math.max(8, Math.min(innerWidth - panel.offsetWidth - 8, r.left + r.width / 2 - panel.offsetWidth / 2))}px`; panel.style.bottom = `${innerHeight - r.top + 8}px`; }
    panel.scrollTop = 0; panel.querySelector('fieldset:not([hidden]) input')?.focus({ preventScroll: true });
  }
  addEventListener('pointerdown', e => { if (open && open !== 'all' && !panel.contains(e.target) && !$('fbtns').contains(e.target)) show(null); }, true);
  addEventListener('keydown', e => { if (e.key === 'Escape' && open) { e.stopImmediatePropagation(); show(null); } }, true);
  small.addEventListener('change', () => show(null)); addEventListener('drawer', () => { if (open !== 'all') show(null); });

  function paint() {
    const active = F.active(), n = hits.size, line = `${n} of ${members.length}`; let all = 0;
    for (const [k, v, box] of boxes) box.checked = on[k].has(v);
    for (const [k] of GROUPS) { const c = on[k].size; all += c; tags[k].textContent = c ? c : ''; buttons[k].classList.toggle('set', c > 0); }
    tags.all.textContent = all || ''; buttons.all.classList.toggle('set', all > 0); $('rFilter').textContent = all ? `Filter (${all})` : 'Filter';
    say.textContent = n ? line : 'Nobody matches'; $('fstat').textContent = active ? `Filter on: ${line}` : ''; $('fclear').hidden = !active; panel.querySelector('.fclear').hidden = !active;
    document.body.classList.toggle('filtering', active); $('nomatch').hidden = n > 0;
  }
  read(); update(true); addEventListener('popstate', () => { read(); update(true); });
  return F;
}
