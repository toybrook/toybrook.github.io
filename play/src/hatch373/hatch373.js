// 384 부화 결과 화면 = 373 안2 (index.html loads it when the 359 (가) notebook, ui356 안2, is on; src/hatch373/hatch373.css draws the page).
// Only reads the game and adds its own marks: the card (nest.js card()), its buttons, words and flow stay as they are. Rarity as a
// mark made by hand, drawn here as SVG (no light, no rays): 일반 연필 동그라미 · 희귀 고무 도장 · 영웅 은박 스티커 · 전설 밀랍 봉인(왕관 문양, 낱말은 옆에 손글씨).
// 「도감 새 칸」: the series' cells in the card, the new one gets the figure as a sticker. Words: textContent / SVG <text> textContent only.
// Its nest.js <hatch373> blocks play the hatch in 0.6 s (확정 알 업그레이드 1.2 s; a tap skips to the 0.6 s path, 움직임 줄이기 none). tools/build-web.mjs HATCH373 false: none of it ships
import * as G from '../game/game.js';
import { RAR, EGG, variantOf, key, isNew } from '../game/rules.js';
import { $t } from '../i18n/i18n.js';
import { serOf } from '../game/series.js';
import { figureThumb } from '../ui/thumbs.js';

const NS = 'http://www.w3.org/2000/svg';
const $ = id => document.getElementById(id);
const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const sv = (tag, at = {}, text) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (text != null) e.textContent = text; return e; };
let uid = 0;

// ---- the marks (viewBox 100): one per rarity; word = the rarity's name as the game says it (RAR name), drawn as SVG text
const ring = (n, r, f) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI * 2, q = f(a); return `${i ? 'L' : 'M'}${(50 + Math.cos(a) * r * q).toFixed(1)} ${(50 + Math.sin(a) * r * q).toFixed(1)}`; }).join('') + 'Z';
const SCALLOP = ring(144, 44, a => 1 + 0.06 * Math.cos(a * 16)); // 영웅: 16 bumps, a die-cut sticker's edge
const WAX = ring(96, 41, a => 1 + 0.05 * Math.sin(a * 5 + 1) + 0.035 * Math.sin(a * 11 + 2) + 0.025 * Math.sin(a * 17)); // 전설: wax spread, uneven
const em = word => word.length * (/[\u3000-\u9fff\uac00-\ud7af]/.test(word) ? 1 : .58); // the word's width in font sizes (CJK square, Latin narrow)
const fit = (e, fs, word, max) => { if (fs * em(word) > max) { e.setAttribute('textLength', max); e.setAttribute('lengthAdjust', 'spacingAndGlyphs'); } return e; }; // long words squeeze to the mark's inner width
const CROWN = 'M33 61L29.5 40L41 50L50 33L59 50L70.5 40L67 61Z M34 66H66'; // 전설 봉인의 문양 (우리 그림): three points, a band
export function mark(rarity, word, small = false) {
  const id = 'h373f' + ++uid, s = sv('svg', { viewBox: '0 0 100 100', class: 'h373mk h373mk-' + (RAR[rarity] && ['common', 'rare', 'heroic', 'legendary'].includes(rarity) ? rarity : 'other'), 'aria-hidden': 'true', focusable: 'false' });
  const d = sv('defs'); s.append(d);
  const fs = Math.max(12, Math.min(rarity === 'rare' ? (small ? 28 : 27) : small ? 24 : 22, (rarity === 'rare' ? 56 : 54) / em(word))); // as big as fits; the stamp's word a size up (376 ⑧)
  if (rarity === 'rare') { // 고무 도장: two rings and the word, ink pressed unevenly (holes and a rough edge), set down a little crooked
    const f = sv('filter', { id, x: '-10%', y: '-10%', width: '120%', height: '120%' });
    f.append(sv('feTurbulence', { type: 'fractalNoise', baseFrequency: '.9', numOctaves: '2', seed: '7', result: 'n' }),
      sv('feColorMatrix', { in: 'n', type: 'matrix', values: '0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -3.2 2.75', result: 'm' }),
      sv('feComposite', { in: 'SourceGraphic', in2: 'm', operator: 'in', result: 's' }),
      sv('feDisplacementMap', { in: 's', in2: 'n', scale: '2.4', xChannelSelector: 'R', yChannelSelector: 'G' }));
    d.append(f);
    const g = sv('g', { filter: `url(#${id})`, transform: 'rotate(-9 50 50)', class: 'ink' });
    g.append(sv('circle', { cx: 50, cy: 50, r: 42, fill: 'none', 'stroke-width': 4.5 }), sv('circle', { cx: 50, cy: 50, r: 34.5, fill: 'none', 'stroke-width': 1.6 }),
      sv('path', { d: 'M24 64H76M24 36H76', 'stroke-width': 1.6 }), fit(sv('text', { x: 50, y: 50 + fs * 0.36, 'text-anchor': 'middle', 'font-size': fs }, word), fs, word, 56));
    s.append(g);
  } else if (rarity === 'heroic') { // 포일 스티커: silver foil with hard-edged sheen bands (a printed foil, not a glow), violet ink on it (the tier's colour), a white die-cut rim, a paper shadow
    const gr = sv('linearGradient', { id, x1: 0, y1: 0, x2: 1, y2: 1 });
    for (const [o, c] of [[0, '#D9D4E6'], [0.2, '#C2BAD8'], [0.2, '#F6F4FB'], [0.3, '#F6F4FB'], [0.3, '#BDB4D4'], [0.56, '#DAD4EA'], [0.56, '#FFFFFF'], [0.63, '#FFFFFF'], [0.63, '#B3A9CE'], [1, '#9A8FBE']]) gr.append(sv('stop', { offset: o, 'stop-color': c }));
    d.append(gr);
    s.append(sv('path', { d: SCALLOP, class: 'rim' }), sv('path', { d: SCALLOP, fill: `url(#${id})` }), sv('circle', { cx: 50, cy: 50, r: 31, fill: 'none', class: 'emb' }),
      fit(sv('text', { x: 50, y: 50 + fs * 0.36, 'text-anchor': 'middle', 'font-size': fs }, word), fs, word, 54));
  } else if (rarity === 'legendary') { // 밀랍 봉인: an uneven amber blob, a pressed disc, a ring of dots, a crown pressed in (376 ③: the word goes beside it, by hand)
    const gr = sv('radialGradient', { id, cx: '42%', cy: '38%', r: '70%' });
    for (const [o, c] of [[0, '#E2AE48'], [0.55, '#C48A1C'], [1, '#8A5A0C']]) gr.append(sv('stop', { offset: o, 'stop-color': c }));
    d.append(gr);
    s.append(sv('path', { d: WAX, fill: `url(#${id})`, class: 'wax' }), sv('circle', { cx: 50, cy: 50, r: 29, class: 'disc' }), sv('circle', { cx: 50.8, cy: 50.8, r: 29, class: 'lip' }));
    for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; s.append(sv('circle', { cx: (50 + Math.cos(a) * 24).toFixed(1), cy: (50 + Math.sin(a) * 24).toFixed(1), r: 1.1, class: 'dot' })); }
    s.append(sv('path', { d: CROWN, class: 'crown sh', transform: 'translate(.8 .9)' }), sv('path', { d: CROWN, class: 'crown' }));
    for (const [x, y] of [[29.5, 40], [50, 33], [70.5, 40]]) s.append(sv('circle', { cx: x, cy: y, r: 2.6, class: 'crown' }));
  } else { // 일반 (and any other tier): a pencil loop round the word, its ends crossing as a hand draws it; graphite grain
    const f = sv('filter', { id, x: '-10%', y: '-10%', width: '120%', height: '120%' });
    f.append(sv('feTurbulence', { type: 'fractalNoise', baseFrequency: '1.6', numOctaves: '1', seed: '3', result: 'n' }),
      sv('feColorMatrix', { in: 'n', type: 'matrix', values: '0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -2.4 2.2', result: 'm' }),
      sv('feComposite', { in: 'SourceGraphic', in2: 'm', operator: 'in' }));
    d.append(f);
    s.append(sv('path', { d: 'M20 56C15 34 44 22 70 27C91 32 93 59 75 71C57 83 23 79 16 59C12 47 28 33 54 30', fill: 'none', filter: `url(#${id})`, class: 'loop' }),
      fit(sv('text', { x: 51, y: 51 + fs * 0.36, 'text-anchor': 'middle', 'font-size': fs + 2 }, word), fs + 2, word, 60));
  }
  return s;
}

// ---- the card: its mark, the cells, the page's rarity
let nest, sheet, card, stage, last = null, mk1 = null, wd = null, cells = null;
function up() {
  nest = $('nest'); card = $('ncard'); stage = $('nstage'); sheet = nest?.querySelector('.nsheet');
  if (!sheet || !card || !stage) return false;
  new MutationObserver(dress).observe(card, { childList: true, attributes: true, attributeFilter: ['hidden'] }); dress();
  return true;
}
function dress() {
  if (card.hidden) { mk1?.remove(); wd?.remove(); cells?.remove(); mk1 = wd = cells = last = null; delete nest.dataset.h373r; return; }
  if (card.firstChild === last) return; last = card.firstChild;
  mk1?.remove(); wd?.remove(); cells?.remove(); mk1 = wd = cells = null;
  const a = G.S.animals.find(x => x.id === +card.dataset.id); if (!a) return;
  const v = variantOf(a.species, a.variant), r = v?.rarity, k = key(a.species, a.variant), fresh = isNew(G.S, a);
  nest.dataset.h373r = ['common', 'rare', 'heroic', 'legendary'].includes(r) ? r : 'other';
  // the mark on the card's corner; the seal's word beside it, by hand (aria-hidden: the hidden chip reads it)
  const w = RAR[r]?.name ?? '';
  mk1 = mk('div', 'h373mark'); mk1.append(mark(r, w)); card.append(mk1);
  if (r === 'legendary') { wd = mk('p', 'h373word', w); wd.setAttribute('aria-hidden', 'true'); card.append(wd); }
  // the cells: the series' twelve (or one, no series), the new one a sticker of this figure
  const s = serOf(k), list = s ? s.cells : [k];
  if (!s && !fresh) return;
  cells = mk('div', 'h373cells'); const row = mk('ol', 'h373row'), n = s ? s.cells.filter(c => G.S.codex[c] || c === k).length : 1;
  const head = s && mk('p', 'h373ch'); if (s) head.append(mk('b', '', s.name), mk('span', '', `${n} / ${s.cells.length}`)); // no series: no head, the reward line under it says 도감 새 칸
  list.forEach((c, i) => {
    const li = mk('li'); li.append(mk('small', '', String(i + 1).padStart(2, '0')));
    if (c === k) li.className = fresh ? 'new' : 'this';
    else if (G.S.codex[c]) li.className = 'got';
    if (c === k && fresh) { const img = mk('img'); img.alt = ''; img.decoding = 'async'; li.append(img); figureThumb(a.species, a.variant, a.color, a.acc, a.stage).then(u => { if (img.isConnected) img.src = u; }, () => { /* no picture: the cell stays a coloured one */ }); }
    row.append(li);
  });
  row.setAttribute('aria-hidden', 'true'); // the count line says it in words
  if (head) cells.append(head); cells.append(row);
  if (!s) { // 389: no series, one cell: the ruled lines right of it get a pencilled note, from the save only (the day it hatched, the egg it came from)
    const d = new Date(a.born), day = `${d.getMonth() + 1}/${d.getDate()}`, egg = EGG[a.egg]?.name;
    cells.append(mk('p', 'h373memo', egg ? $t('첫 만남 {0} · {1}', day, egg) : $t('첫 만남 {0}', day)));
  }
  card.querySelector('.nbtns')?.before(cells);
}

// ---- 모두 까기: the list card (ui2611.js results) gets each friend's mark
function res(el) {
  for (const li of el.querySelectorAll('li')) {
    const t = li.querySelector('.u26rr')?.textContent, r = Object.values(RAR).find(x => x.name === t)?.id;
    if (r && !li.querySelector('.h373mark')) { const m = mk('i', 'h373mark'); m.append(mark(r, t, true)); li.append(m); if (r === 'legendary') { const w = mk('b', 'h373word', t); w.setAttribute('aria-hidden', 'true'); li.append(w); li.classList.add('h373lg'); } }
  }
}
new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.id === 'u26res') res(n); }).observe($('mail')?.parentElement ?? document.body, { childList: true });

if (!up()) { const mo = new MutationObserver(() => { if (up()) mo.disconnect(); }); mo.observe($('nest') ?? document.body, { childList: true, subtree: true }); }
