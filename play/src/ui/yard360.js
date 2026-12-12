// 360 (?y360) 나의 뜰 테마 랜드마크, a trial: 꾸미기 「테마」 in the yard (docs/design/myyard360.md 4.2, the mock-up
// docs/design/myyard360-mock.html ① ②). decor.js calls after360() at the end of each draw (a <y360> block): the theme to pick,
// then the landmark's card (its stage dots, 바꿔 세우기), the bar with its 1/3 · 2/3 marks, the pieces as chips (a tap: that prop's
// place flow, a brush's 땅 칠하기) and the stage 3 line. 바꿔 세우기: a sheet of the theme's landmarks. Left out of the build
// (tools/build-web.mjs). Text by textContent only (135 rule 1: names and numbers come from the data and the save); no style sheet
// of its own (a class would leave a trace in the build): the few looks by the element's style.
import { $t } from '../i18n/i18n.js';
import * as G from '../game/game.js';
import { PROP } from '../game/rules.js';
import { THEMES, LMS, BRUSHES } from '../game/data.js';
import { themeRow, themeOf, row, kinds, stageFor, LM } from '../game/yard360.js';
import { sfx } from './sound.js';
import { toast } from './hud.js';
import { decorTab, tabOf, tabName } from './decor.js';

const make = (tag, cls, text, css) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (css) Object.assign(e.style, css); return e; };
const btn = (text, on, cls = 'sb') => { const b = make('button', cls, text); b.type = 'button'; b.addEventListener('click', e => { e.stopPropagation(); on(); }); return b; };
const RED = '#c04e1c', PALE = '#e0cba6', BROWN = '#8a6a4c';
const dots = n => { const s = make('span', null, null, { display: 'inline-flex', gap: '4px', marginLeft: '6px', verticalAlign: '1px' });
  for (let i = 1; i <= 3; i++) s.append(make('i', null, null, { width: '9px', height: '9px', borderRadius: '50%', background: i <= n ? RED : PALE, display: 'inline-block' })); s.setAttribute('role', 'img'); s.setAttribute('aria-label', $t('{0}단계', n)); return s; };
const card = (cls = 'dinfo') => make('div', cls, null, { background: '#fbf1e1', border: '1px solid #d6bb93', borderRadius: '16px', padding: '10px', gridColumn: '1/-1' });
const piece = id => { const P = PROP[id]; if (P) return { name: P.name, price: P.price, P }; const b = BRUSHES.findIndex(b => b.id === id); return b >= 0 ? { name: BRUSHES[b].name, b } : null; };
const shown = (S, l) => l.get !== 'event' || (S.yards.lm[l.id] ?? 0) >= 1; // 407 Q3: an event's landmark is listed once that event gave it (no event runs yet)
const HOW = { play: () => $t('테마 조각을 놓으면 서요'), b3: th => $t('{0}{을/를} 3단계로 키우면 받아요', LMS.find(l => l.th === th && l.get === 'play')?.name ?? ''), event: th => th === 'ranch' ? $t('목장 행사에서 만날 수 있어요') : th === 'garden' ? $t('정원 행사에서 만날 수 있어요') : th === 'nightglow' ? $t('밤빛 행사에서 만날 수 있어요') : $t('겨울 행사에서 만날 수 있어요') }; // 372: the ranch's own event, 378 the garden's, 383 the nightglow's

// c: decor.js's { el, tab, habId, held, pick, brush, sweep, yv, draw }
export function after360(c) {
  const { el, habId } = c; if (habId !== 'yard') return;
  // 367 ③: the old 348 「랜드마크 자리 n/s」 line goes (the landmark comes with the theme now); on 테마 its set rows go under the card
  const d348 = el.querySelector('.d348'); if (d348) { d348.querySelector(':scope > p')?.remove(); if (!d348.childNodes.length) d348.remove(); }
  if (c.tab !== 'theme' || c.held || c.pick || c.sweep || c.brush !== undefined || c.yv) return;
  const at = el.querySelector('.dgrid'); if (!at) return;
  const S = G.S, T = themeOf(S), box = make('div', null, null, { display: 'grid', gap: '8px', margin: '0 0 8px' });
  if (!T) { // no theme yet: the ones with landmarks to pick
    for (const t of THEMES.filter(t => themeRow(t.id))) { const k = card(), tx = make('span');
      tx.append(make('b', null, $t('{0} 테마', t.name), { display: 'block', color: '#4a3626' }), make('span', null, $t('랜드마크 {0}종 · 테마 조각 {1}종을 놓으면 뜰 뒤에 서요', LMS.filter(l => l.th === t.id && shown(S, l)).length, t.pieces.length)));
      k.append(tx, btn($t('이 테마로'), () => { if (G.pick360(t.id)) sfx('place'); }, 'go')); box.append(k); }
    sets(box, d348); at.before(box); return;
  }
  const r = row(S), n = T.pieces.length, k = kinds(S, T.id), st = stageFor(n, k), L = LM(r.lmk), lst = L ? S.yards.lm[L.id] ?? 0 : 0;
  const cur = Math.max(st, lst), k1 = Math.ceil(n / 3), k2 = Math.ceil(2 * n / 3), next = cur >= 3 ? 0 : cur === 2 ? n : cur === 1 ? k2 : k1; // the stage after the one it reached (never down: a landmark kept at 2 with fewer pieces here aims at 3)
  const c1 = card('dinfo'); c1.style.display = 'block';
  const top = make('div', null, null, { display: 'flex', gap: '10px', alignItems: 'center' }), tx = make('span', null, null, { flex: '1', minWidth: '0' }), nm = make('b', null, L ? L.name : $t('빈 받침'), { display: 'block', fontSize: '15px', color: '#4a3626' });
  if (L) nm.append(dots(lst));
  tx.append(nm, make('span', null, L ? $t('{0} 테마 · {1}단계', T.name, lst) : $t('{0} 테마 · 조각 {1}종을 놓으면 랜드마크가 서요', T.name, k1)));
  top.append(tx); if (LMS.some(l => l.th === T.id && S.yards.lm[l.id] >= 1)) top.append(btn($t('바꿔 세우기'), () => swap(c)));
  const bar = make('div', null, null, { height: '8px', borderRadius: '4px', background: '#e6d5b8', overflow: 'hidden', margin: '7px 0 5px', position: 'relative' });
  Object.entries({ role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': n, 'aria-valuenow': k }).forEach(([a, v]) => bar.setAttribute(a, v));
  bar.append(make('i', null, null, { display: 'block', height: '100%', width: `${Math.round(100 * k / n)}%`, background: RED, borderRadius: '4px' }));
  for (const m of [k1, k2]) bar.append(make('u', null, null, { position: 'absolute', top: '0', bottom: '0', width: '2px', left: `${100 * m / n}%`, background: '#fbf1e1' }));
  const ln = make('span', null, $t('테마 조각 {0}/{1}종 놓음', k, n) + ' · ', { display: 'block' });
  ln.append(make('b', null, cur >= 3 ? $t('완성했어요') : $t('{0}종 더 놓으면 {1}단계', next - k, stageFor(n, next)) + (stageFor(n, next) === 3 ? $t('(완성)') : ''), { color: '#4a3626' }));
  c1.append(top, bar, ln);
  const chips = make('div', null, null, { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }), here = new Set(S.props.filter(p => p.placed && p.hab === 'yard' && !p.nat).map(p => p.prop)), painted = new Set(Object.values(S.paint?.yard ?? {}));
  for (const id of T.pieces) { const p = piece(id); if (!p) continue; const ok = p.P ? here.has(id) : painted.has(p.b);
    const b = btn('', () => go(c, p)); Object.assign(b.style, { minHeight: '44px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', borderRadius: '12px', padding: '2px', lineHeight: '1.25', fontSize: '12px',
      background: ok ? '#fbf1e1' : 'transparent', border: `1px ${ok ? 'solid' : 'dashed'} #d6bb93`, color: ok ? '#6b4a2b' : BROWN });
    b.append(make('span', null, p.name), make('small', null, ok ? '✓' : p.P ? `♥${p.price}` : $t('칠하기'), { fontSize: '11px', color: BROWN })); chips.append(b); }
  box.append(c1, chips); sets(box, d348); box.append(make('p', null, $t('3단계가 되면 밤에 창문 불이 켜지고, 누르면 오르골 소리가 나요.'), { fontSize: '12.5px', color: BROWN, margin: '0 4px', lineHeight: '1.5' }));
  at.before(box);
}
// 367 ③: 348's set rows (「모자란 것 사기」) moved under the card, one row each: the name left, the button right (narrow and ja: no squeeze)
function sets(box, d) {
  if (!d?.isConnected) return; Object.assign(d.style, { display: 'grid', gap: '6px', margin: '0' });
  for (const p of d.children) Object.assign(p.style, { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', margin: '0', flexWrap: 'wrap' });
  box.append(d);
}
// a chip: that prop as its list button does (bought or taken out, then held); a brush: 땅 칠하기 on it
// 367 ④: a prop not on this tab (테마 lists the old sets): its own tab opened, its card shown, and one line says where and how much
function go(c, p) {
  const q = s => c.el.querySelector(s), at = () => q(`.dgrid [data-p="${CSS.escape(p.P.id)}"]`);
  if (p.P) { const b = at(); if (b) return b.click(); const t = tabOf(p.P), has = G.S.props.some(r => r.prop === p.P.id && r.hab === 'yard');
    decorTab(t); const b2 = at(); if (!b2) decorTab('theme'); else { b2.scrollIntoView({ block: 'center' }); b2.focus({ preventScroll: true }); b2.animate?.([{ boxShadow: '0 0 0 3px ' + RED }, { boxShadow: '0 0 0 0 transparent' }], { duration: 1400, iterations: 2 }); }
    toast(has ? $t('{0}{은/는} {1} 탭에 있어요', p.P.name, tabName(p.P.id)) : $t('{0}{은/는} {1} 탭에서 사요 · ♥{2}', p.P.name, tabName(p.P.id), p.price)); return; }
  q('[data-paint]')?.click(); queueMicrotask(() => q(`[data-brush="${p.b}"]`)?.click());
}
// 바꿔 세우기 (mock-up ②): the theme's landmarks, the one standing here first
let shut = null; // the open sheet's close (367 ④: Esc closes it; one listener, gone with it)
function swap(c) {
  shut?.();
  const S = G.S, T = themeOf(S), r = row(S); if (!T) return;
  const el = make('section', 'intro pop'), d = make('div'), close = () => { el.remove(); removeEventListener('keydown', esc, true); shut = null; }, esc = e => { if (!el.isConnected) return close(); if (e.key === 'Escape') { e.stopImmediatePropagation(); close(); } };
  el.id = 'swap360'; addEventListener('keydown', esc, true); shut = close; el.setAttribute('aria-label', $t('랜드마크 고르기')); el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  const h = make('h2', null, $t('랜드마크 고르기') + ' '); h.append(make('small', null, T.name, { fontWeight: '400', fontSize: '13px', color: BROWN })); d.append(h);
  const ls = LMS.filter(l => l.th === T.id && shown(S, l)).sort((a, b) => (b.id === r.lmk) - (a.id === r.lmk));
  for (const l of ls) { const s = S.yards.lm[l.id] ?? 0, on = l.id === r.lmk, k = make('div', 'dinfo', null, { background: s ? '#fbf1e1' : '#efe2cc', border: on ? '2px solid ' + RED : '1px solid #d6bb93', borderRadius: '16px', padding: on ? '9px' : '10px', textAlign: 'left' });
    const tx = make('span'), b = make('b', null, l.name, { display: 'block', color: '#4a3626' }); if (s) b.append(dots(s));
    const ln = make('span', null, !s ? $t('아직 없어요') : on ? $t('{0}단계 · 이 뜰에 세워 둠', s) : $t('{0}단계 · 보관 중', s)); tx.append(b, ln);
    // 407 ②: not had: a grey 「얻는 법」 (a tap: how it comes, one line in the card), had: 「세우기」, the one here: 「세워 둠」 (off)
    const b2 = on ? make('button', 'sb', $t('세워 둠')) : !s ? btn($t('얻는 법'), () => { ln.textContent = HOW[l.get](l.th); ln.style.color = '#4a3626'; }) : btn($t('세우기'), () => { close(); if (G.stand360(l.id)) sfx('place'); }, 'go');
    if (on) Object.assign(b2, { disabled: true, type: 'button' }).style.opacity = '.55';
    if (!s) { Object.assign(b2.style, { background: '#e4ded4', color: '#6f655b', border: '1px solid #cdc3b5', boxShadow: 'none' }); ln.setAttribute('aria-live', 'polite'); }
    k.append(tx, b2); d.append(k); }
  d.append(make('p', 'sub', $t('뜰 하나에 랜드마크는 하나예요. 바꿔 세워도 커진 단계는 그대로 남아요.')));
  const row2 = make('div', 'nbtns'); const cb = btn($t('닫기'), close); cb.style.flex = '1'; row2.append(cb); d.append(row2); el.append(d); // 442 A+: a lone 닫기 the cards' width (.nbtns .sb flex .8 left it short)
  el.addEventListener('click', e => { if (e.target === el) close(); });
  document.getElementById('habitat').append(el);
}

// 361 여러 뜰 (design 5·6·7.2, mock-up ③ ③-2 ④ ⑤): the 「나의 뜰」 sheet (the map's yard spot; in the yard its name chip), a row a
// yard (the one here framed, 「지금 여기」), the 2번 one locked till a landmark reaches 2 (보기: the locked sheet). Payment: none (407 Q5: the 3번 뜰
// 「칸 추가」 row and its sheet are gone).
// enter: the map's (to go in), null in the yard; toMap: in the yard, the chip's old way back
const G2 = { background: '#6b4a2b', color: '#fff7e8', border: '0' }, PLAIN = { background: '#fbf1e1', color: '#6b4a2b', border: '1px solid #d6bb93' };
const rb = (text, on, look = PLAIN) => { const b = btn(text, on, null); Object.assign(b.style, { minWidth: '0', minHeight: '40px', padding: '0 14px', borderRadius: '999px', fontSize: '14px', flex: 'none', whiteSpace: 'nowrap', ...look }); return b; };
const LOCK = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>'; // fixed (135 rule 1)
function sheet(id, title, sub) {
  shut?.();
  const el = make('section', 'intro pop'), d = make('div', null, null, { width: '100%', maxWidth: '340px', textAlign: 'left' }), close = () => { el.remove(); removeEventListener('keydown', esc, true); shut = null; }, esc = e => { if (!el.isConnected) return close(); if (e.key === 'Escape') { e.stopImmediatePropagation(); close(); } };
  el.id = id; addEventListener('keydown', esc, true); shut = close; el.setAttribute('aria-label', title); el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  const h = make('h2', null, title + ' ', { textAlign: 'center' }); h.append(make('small', null, sub, { fontWeight: '400', fontSize: '13px', color: BROWN })); d.append(h); el.append(d);
  const x = make('button'); Object.assign(x, { type: 'button', hidden: true, onclick: close }); x.dataset.close = ''; // 검토 중간: the phone's back (hud closeTop) closes it, as Esc
  el.append(x); el.addEventListener('click', e => { if (e.target === el) close(); }); document.getElementById('stage').append(el); return { d, close };
}
const yrow = (on, off) => make('div', null, null, { display: 'flex', alignItems: 'center', gap: '10px', background: off ? '#efe2cc' : '#fbf1e1', border: on ? '2px solid ' + RED : '1px solid #d6bb93', borderRadius: '16px', padding: on ? '9px' : '10px', margin: '0 0 8px' });
const tile = (kind, T, st) => { const t = make('div', null, null, { width: '46px', height: '46px', flex: 'none', borderRadius: '12px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '4px', fontSize: '24px', fontWeight: '700', color: BROWN,
    background: kind === 'yard' ? `linear-gradient(160deg, ${T?.pal.main ?? '#dfe9c9'}, ${T?.pal.sub ?? '#b9cf94'})` : '#e6d5b8' });
  if (kind === 'lock') t.innerHTML = LOCK; if (kind === 'yard' && st) t.append(dots(st)); t.setAttribute('aria-hidden', 'true'); return t; };
const txt = (name, badge, lines, q) => { const s = make('span', null, null, { flex: '1', minWidth: '0', fontSize: '12.5px', color: BROWN, lineHeight: '1.45', wordBreak: 'keep-all' }), b = make('b', null, name + ' ', { display: 'block', fontSize: '15px', color: '#4a3626' });
  if (badge) b.append(make('span', null, badge, { fontSize: '11px', fontWeight: '700', padding: '1px 7px', borderRadius: '999px', verticalAlign: '1px', background: q ? '#e6d5b8' : RED, color: q ? '#6b4a2b' : '#fff' }));
  s.append(b); for (const l of lines) s.append(make('span', null, l, { display: 'block' })); return s; };
export function yards(enter, toMap) {
  const L = G.yards360(); if (!L) return enter?.('yard');
  const { d, close } = sheet('yards360', $t('나의 뜰'), $t('뜰 {0}칸', L.open)), go = i => { close(); if (i !== null && !G.go360(i)) return; if (enter) enter('yard'); };
  for (const r of L.rows) { const T = themeRow(r.th), Lm = LM(r.lmk), k = yrow(r.here); // 374 ③: a saved theme that cannot be picked (숲속) stays in the save, not shown
    const line = T ? T.name + (Lm ? ' · ' + $t('{0} {1}단계', Lm.name, r.st) : '') : $t('테마를 아직 고르지 않았어요');
    k.append(tile('yard', T, Lm ? r.st : 0), txt($t('{0}번 뜰', r.i + 1), r.here && $t('지금 여기'), [line, $t('친구 {0}/{1}', r.n, r.cap)]),
      r.here && !enter ? Object.assign(rb($t('여기'), () => {}), { disabled: true }) : rb($t('들어가기'), () => go(r.here ? null : r.i), G2)); d.append(k); }
  if (L.open < 2) { const k = yrow(false, true); k.append(tile('lock'), txt($t('{0}번 뜰', 2), $t('놀이로 열려요'), [$t('첫 랜드마크를 2단계로 키우면 열려요'), $t('지금 {0}단계', L.best)], true), rb($t('보기'), () => locked(enter, toMap))); d.append(k); }
  if (L.open >= 2) d.append(make('p', 'sub', $t('친구는 한 번에 한 뜰에만 있어요. 다른 뜰로 부르면 그쪽으로 옮겨 가요.'), { fontSize: '12.5px', color: BROWN, margin: '2px 4px 10px' }));
  const row2 = make('div', 'nbtns'); if (toMap) row2.append(btn($t('지도로'), () => { close(); toMap(); })); const cb = btn($t('닫기'), close, toMap ? 'go' : 'sb'); if (!toMap) cb.style.flex = '1'; row2.append(cb); d.append(row2); // 442 A+: alone, the cards' width
}
// ④ the 2번 yard, locked: how it opens (play only) and how far the yard here is
function locked(enter, toMap) {
  const S = G.S, T = themeOf(S), r = row(S), Lm = LM(r?.lmk), { d, close } = sheet('lock361', $t('{0}번 뜰', 2), $t('잠김')), k = card(); k.style.display = 'block';
  const top = make('div', null, null, { display: 'flex', gap: '10px', alignItems: 'center' }); top.append(tile('yard', T, Lm ? S.yards.lm[Lm.id] ?? 0 : 0), txt($t('첫 랜드마크를 2단계로'), null, [Lm ? $t('{0} · 지금 {1}단계', Lm.name, S.yards.lm[Lm.id] ?? 0) : T ? $t('{0} 테마 · 아직 서지 않았어요', T.name) : $t('꾸미기 「테마」에서 테마를 골라요')])); k.append(top);
  if (T) { const n = T.pieces.length, has = kinds(S, T.id), need = Math.ceil(2 * n / 3), bar = make('div', null, null, { height: '8px', borderRadius: '4px', background: '#e6d5b8', overflow: 'hidden', margin: '8px 0 5px' });
    Object.entries({ role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': need, 'aria-valuenow': Math.min(has, need) }).forEach(([a, v]) => bar.setAttribute(a, v));
    bar.append(make('i', null, null, { display: 'block', height: '100%', width: `${Math.round(100 * Math.min(1, has / need))}%`, background: RED, borderRadius: '4px' }));
    k.append(bar, make('span', null, $t('{0} 조각 {1}/{2}종 놓음', T.name, Math.min(has, need), need) + (has < need ? ' · ' + $t('{0}종 더 놓으면 2단계', need - has) : ''), { display: 'block', fontSize: '12.5px', color: BROWN })); }
  d.append(k, make('p', 'sub', $t('2번 뜰은 놀이로 열려요. 돈으로 사는 칸이 아니에요.'), { fontSize: '13px', margin: '10px 4px' }));
  const row2 = make('div', 'nbtns'); row2.append(btn($t('닫기'), () => { close(); yards(enter, toMap); }), btn($t('꾸미러 가기'), () => { close(); const t = () => decorTab('theme'); if (enter) Promise.resolve(enter('yard')).then(ok => ok !== false && t()); else t(); }, 'go')); d.append(row2);
}
