// 348 D (?d348) 꾸미기 대개편 틀, a trial: what decor.js's panel gets on top of what it draws (decor.js calls after() at the end of
// each draw, from a <d348> block). Left out of the build (tools/build-web.mjs). Text by textContent only (135 rule 1).
// held: its size tier and footprint, 좌우 뒤집기 · 고르기: 복사해서 옆에 놓기 (put away ones first, else bought as in the list) ·
// 땅 칠하기: 곧은 줄 (fences, paths, flowerbeds along one line) · the list: landmark slots (the yard), the theme sets (모자란 것
// 사기; all placed: SET_GIFT hearts once, rules side game/deco348.js)
import { $t } from '../i18n/i18n.js';
import * as G from '../game/game.js';
import { PROP, levelOf, capped, placedIn, decorCap } from '../game/rules.js';
import { TIER, tierOf, lmSlots, lmIn, setsDone, SET_GIFT } from '../game/deco348.js';
import { toast } from './hud.js';
import { sfx } from './sound.js';

const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (text, on, cls = 'sb') => { const b = make('button', cls, text); b.type = 'button'; b.addEventListener('click', e => { e.stopPropagation(); on(); }); return b; };
let line = false;

export function after(c) {
  const { el, held, habId, hab } = c;
  if (held) { if (held.ring || held.nat) return; const P = PROP[held.prop]; if (!P) return;
    const ft = hab.decor.foot348(), sp = el.querySelector('.dinfo span');
    if (sp) { const t = sp.textContent, k = ft ? $t('{0}×{1}칸', ft[0], ft[1]) : ''; // the footprint in place of decor.js's round one (2r × 2r)
      sp.textContent = (ft ? [k, ...t.split(' · ').slice(1)].join(' · ') : t) + (P.stamp != null ? '' : ' · ' + $t(TIER[tierOf(P, hab.decor.size348())])); } // 512: a ground stamp (작은 언덕 ...) ends at its theme, no tier // 508: decor.js info() always puts its cell count first; the old /칸/ regex missed ja マス·en cells and showed two counts
    if (P.rail || !hab.decor.canFlip348()) return; // no flip for a play prop or one with top spots (habitat.js can348)
    const row = make('div', 'nbtns'), f = btn($t('좌우 뒤집기'), () => { hab.decor.flip348(); c.draw(); });
    f.classList.toggle('on', hab.decor.flipped348()); f.setAttribute('aria-pressed', String(hab.decor.flipped348())); row.append(f);
    el.querySelector('.dinfo')?.after(row); return;
  }
  if (c.pick) { const r = make('div', 'nbtns'); r.append(btn($t('복사해서 옆에 놓기'), () => copy(c))); el.querySelector('.nbtns.dpad')?.after(r); return; }
  if (c.sweep) return;
  if (c.brush !== undefined) { const b = btn($t('곧은 줄 {0}', line ? $t('켜기') : $t('끄기')), () => { line = !line; hab.decor.line348(line); c.draw(); });
    b.classList.toggle('on', line); b.setAttribute('aria-pressed', String(line)); hab.decor.line348(line);
    const r = make('div', 'nbtns'); r.append(b); el.querySelector('.dbrush')?.after(r); return; }
  if (c.yv || !el.querySelector('.dlist')) return;
  const box = make('div', 'dinfo d348'), at = el.querySelector('.dlist');
  if (habId === 'yard') { const L = levelOf(G.S, habId), n = lmIn(G.S, habId), s = lmSlots(L); box.append(make('p', null, $t('랜드마크 자리 {0}/{1} · 뜰을 넓히면 늘어요', n, s))); }
  for (const [s, ps] of c.themes()) {
    if (ps.length < s.props.length) continue; // every prop of the set sold here
    const here = id => G.S.props.some(p => p.prop === id && p.hab === habId), placedN = s.props.filter(id => G.S.props.some(p => p.placed && p.hab === habId && p.prop === id)).length;
    if (!s.props.some(here)) continue; // only the sets begun here (one of it bought): the list stays short
    const miss = ps.filter(P => !here(P.id)), cost = miss.reduce((a, P) => a + P.price, 0), row = make('p', null, $t('{0} 세트 {1}/{2}', s.name, placedN, s.props.length) + ' ');
    if (G.S.flags?.set348?.includes?.(s.id)) row.append(make('small', null, $t('보상 받음 ✓')));
    else if (miss.length) row.append(btn($t('모자란 것 사기 ♥{0}', cost), () => buySet(c, miss, cost)));
    else row.append(make('small', null, $t('다 놓으면 ♥{0}', SET_GIFT)));
    box.append(row);
  }
  const g = at.querySelector(':scope > .dgrid'); // 441/442: inside the list under the sticky tabs, rows one under another, styled inline as yard360 sets() (above the list, 4+ sets folded and ran off the 28 % panel)
  if (g && box.childNodes.length) { Object.assign(box.style, { display: 'grid', gap: '6px' }); for (const r of box.children) Object.assign(r.style, { display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', margin: '0', wordBreak: 'keep-all' }); g.before(box); }
  if (setsDone(G.S, habId).length) queueMicrotask(() => { const L = G.set348(habId); if (L) { sfx('place'); toast($t('{0} 세트 완성! ♥+{1}', L.map(s => s.name).join(', '), SET_GIFT * L.length), 2600, true); } });
}
function buySet(c, miss, cost) {
  const lk = miss.find(P => !c.can(G.S, 'prop:' + P.id) || P.gift || P.paid); if (lk) return toast($t('{0}{은/는} 아직 살 수 없어요', lk.name));
  if (G.S.hearts < cost) return toast($t('하트 {0}개가 필요해요 · 지금 ♥{1}', cost, G.S.hearts));
  let k = 0; for (const P of miss) if (G.buyProp(P.id, c.habId)) k++;
  toast($t('{0}개를 사서 보관함에 넣었어요 · 목록에서 꺼내 놓아요', k)); sfx('place'); c.draw();
}
// 고르기 → 복사: the picked ones again, side by side to the right of them (as saved: the first board's units), if all fit there and
// under the board's cap; a gift or paid one is left out (it is not sold), said in the toast; each copy as its own (colour, size, flip)
function copy(c) {
  const all = c.picks().filter(p => !p.nat && p.on == null && PROP[p.prop] && !PROP[p.prop].rail && !PROP[p.prop].lm), ps = all.filter(p => !PROP[p.prop].gift && !PROP[p.prop].paid), skip = all.length - ps.length;
  if (!ps.length) return toast(skip ? $t('선물·유료 소품은 복사할 수 없어요') : $t('복사할 소품을 골라 주세요'));
  const U = c.hab.decor.unit, r = Math.max(...ps.map(p => PROP[p.prop].r)) / U, x0 = Math.min(...ps.map(p => p.x)), x1 = Math.max(...ps.map(p => p.x)), dx = +(x1 - x0 + 2 * r + 0.5).toFixed(2);
  const to = ps.map(p => ({ prop: p.prop, x: +(p.x + dx).toFixed(4), z: p.z, rot: p.rot || 0, c: p.c ?? 0, sz: p.sz ?? 0, fl: p.fl === 1 ? 1 : 0 })); // 0: a stored one taken for it drops its own colour, size, flip
  if (!c.hab.decor.fitAll(to).every(Boolean)) return toast($t('옆에 자리가 없어요 · 조금 옮겨서 다시 해 보세요'));
  const by = {}; for (const p of ps) by[p.prop] = (by[p.prop] || 0) + 1;
  for (const [id, n] of Object.entries(by)) { if (capped(G.S, c.habId, id, n - 1)) return toast($t('더 놓을 자리가 없어요')); }
  const k = ps.filter(p => !PROP[p.prop].art).length; if (k && placedIn(G.S, c.habId).length + k > decorCap(G.S, c.habId)) return toast($t('더 놓을 자리가 없어요')); // all of them under the cap, before any ♥ is spent
  const use = new Set(), pick = to.map(t => { const s = G.S.props.find(p => p.prop === t.prop && p.hab === c.habId && !p.placed && !p.nat && !use.has(p.uid)); if (s) use.add(s.uid); return s; });
  const cost = to.reduce((a, t, i) => a + (pick[i] ? 0 : PROP[t.prop].price), 0), lk = to.find((t, i) => !pick[i] && !c.can(G.S, 'prop:' + t.prop)); if (lk) return toast($t('{0}{은/는} 아직 살 수 없어요', PROP[lk.prop].name));
  if (G.S.hearts < cost) return toast($t('하트 {0}개가 필요해요 · 지금 ♥{1}', cost, G.S.hearts));
  c.keep(); const made = new Set();
  to.forEach((t, i) => { const rec = pick[i] ?? G.buyProp(t.prop, c.habId); if (rec && G.placeProp(rec.uid, t.x, t.z, t.rot, { c: t.c, sz: t.sz, fl: t.fl })) made.add(rec.uid); });
  c.setPick(made); sfx('place'); toast($t('{0}개를 복사해 놓았어요{1}', made.size, cost ? $t(' · ♥-{0}', cost) : '') + (skip ? $t(' · 선물·유료 {0}개는 빼고', skip) : '')); c.draw();
}
