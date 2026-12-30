// Level medallion, after the level circle on a WoW unit frame. Used in the scene, the hover card, the inspect panel and the roster.
// The rim ring fills from level 1 to 60. The metal improves by bracket, and so does the number of studs, so it reads without colour.
import { h } from './ui.js';

const MAX = 60, R = 16.9, ROUND = 2 * Math.PI * R;
const METALS = [[1, 'iron', ['#a7a4ab', '#5b5961', '#2f2d34'], '#2b2a31'], [15, 'bronze', ['#f0b27a', '#a65f2c', '#532a12'], '#4d260f'], [30, 'silver', ['#ffffff', '#aeb8c6', '#59626f'], '#3a4759'], [45, 'gold', ['#ffe9a0', '#d79a26', '#74480b'], '#5b3c06']];
const bracket = l => METALS.findLastIndex(m => l >= m[0]);

document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${METALS.map(([, id, c]) => `<linearGradient id="m-${id}" x1="0" y1="0" x2=".55" y2="1"><stop stop-color="${c[0]}"/><stop offset=".5" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient>`).join('')}</defs></svg>`);

const BOLT = 'M0-9 L9-4 L5.5-1.6 L14 5 L2.6 1.8 L5.6-.8 Z';
export function levelBadge(level, cls = '') {
  const l = Math.round(Number(level)) || 0, b = Math.max(0, bracket(l)), top = l >= MAX, part = Math.min(1, Math.max(0, (l - 1) / (MAX - 1))), e = h('span', { class: `lv ${top ? 'max' : ''} ${cls}`, role: 'img', 'aria-label': `Level ${l}`, 'data-level': l });
  const studs = Array.from({ length: b }, (_, i) => { const a = Math.PI / 2 + (i - (b - 1) / 2) * 0.42; return `<circle cx="${(Math.cos(a) * 23.6).toFixed(2)}" cy="${(Math.sin(a) * 23.6).toFixed(2)}" r="3.1" fill="url(#m-${METALS[b][1]})" stroke="#120a08" stroke-width="1.2"/>`; }).join('');
  const flare = top ? `<g class="flare" fill="#fff0a8" stroke="#8a3c00" stroke-width="1.3" stroke-linejoin="round"><path d="${BOLT}" transform="translate(25 -3) scale(1)"/><path d="${BOLT}" transform="translate(-25 -3) scale(-1 1)"/><path d="M-9-21 L-6-31 L-2.5-25.5 L0-34 L2.5-25.5 L6-31 L9-21 Z"/></g>` : '';
  e.innerHTML = `<svg viewBox="-28 -28 56 56" aria-hidden="true">${flare}<circle r="24.2" fill="url(#m-${METALS[b][1]})" stroke="#120a08" stroke-width="1.7"/><circle r="${R}" fill="none" stroke="#160d0b" stroke-width="5.2"/><circle class="ring" r="${R}" fill="none" stroke="#fff6cf" stroke-width="3.2" stroke-dasharray="${(ROUND * part).toFixed(2)} ${ROUND.toFixed(2)}" transform="rotate(-90)"/><circle r="14.3" fill="${top ? '#6b1f02' : METALS[b][3]}"/>${studs}<text y="8" text-anchor="middle" font-size="${l > 99 ? 16 : 22.5}" textLength="${l > 9 ? 23 : ''}" lengthAdjust="spacingAndGlyphs">${l}</text></svg>`.replace('textLength="" lengthAdjust="spacingAndGlyphs"', '');
  return e;
}
