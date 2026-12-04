// 친구들 (inbox 20 B): a bottom sheet listing who is out in this habitat. Top: the species counted (오리 ×4 · 백조 ×2);
// sort and filters as in 보관함 (species, rarity, babies / adults; the storage sorts). A row: picture, name, rarity, baby or
// adult and its growth. Tap (26-4 보러 가기): the sheet goes down and the camera follows that animal, turned to its face,
// until the screen is touched. ⋯ or a long press (or right click): 보러 가기 / 아끼는 친구 (★) / 이름 짓기 / 쓰다듬기 /
// 보관함으로 / 다른 서식지로.
import { $t, ko, esc } from '../i18n/i18n.js';
import * as G from '../game/game.js';
import { BALANCE as B, RARITIES, ACCESSORIES, EV_ACC, S186 } from '../game/data.js';
import { track } from './stats.js';
import { SP, HAB, RAR, variantOf, outIn, capOf, gauge, growing, habitatOf, callName, kindName, tierOf } from '../game/rules.js'; // 66-2 tierOf: a settled guest is 떠돌이
import { figureThumb } from './thumbs.js';
import { hatFits, setOnUnfit } from '../animals/figure.js'; // 377 (나): a hat this one can't wear (already in: thumbs.js)
// 386: one it had on but can't wear (a trial's locked cell, or grown into one) taken off, into the storage (nothing lost)
// after the drawing that found it (review 1: act -> emit -> sync from inside a dress made it twice), once a friend
const unfit = new Set();
setOnUnfit((a, ks) => { if (unfit.has(a.id)) return; unfit.add(a.id); queueMicrotask(() => { unfit.delete(a.id);
  for (const k of G.unwear(a.id, ks) || []) toast($t('「{0}」{은/는} {1}{이/가} 못 써서 보관함에 넣었어요', (EV_ACC[k] ?? ACCESSORIES[k]).name, callName(a)), 3200); }); });
import { toast, heart, josa } from './hud.js';
import { SORTS } from './store.js';
import { pickStroll, peTag } from './stroll.js';
import { openBook } from './visit.js';
import { PE, mateOf } from '../game/pals.js';

const el = document.getElementById('friends');
const rarOf = a => variantOf(a.species, a.variant).rarity;
const stageText = a => a.stage !== 'baby' ? $t('성체') : $t('유체 · {0} {1}%', a.hold ? (S186 ? $t('크기 고정') : $t('성장 멈춤')) : growing(a) ? $t('자라는 중') : '', Math.floor(gauge(a, G.now()) * 100));
const subText = a => (a.nm ? kindName(a) + ' · ' : '') + stageText(a);
const star = a => a.fav ? $t('<i class="fav" aria-label="잠금">★</i>') : '';
let habId = null, hab = null, sort = 'new', stage = 'all', rar = '', fsp = '', shown = '';

export function openFriends(id, api) {
  if (!HAB[id]) return; // 91: no habitat yet (myth.js before initMyth, a board loading)
  habId = id; hab = api; el.hidden = false; shown = ''; draw();
  const seen = outIn(G.S, id).filter(a => a.card).map(a => a.id); if (seen.length) G.grownSeen(seen); // the red dot: looked at
}
export const leaveFriends = () => { el.hidden = true; menu?.remove(); hab = null; };
const list = () => outIn(G.S, habId).filter(a => (stage === 'all' || (stage === 'baby') === (a.stage === 'baby')) && (!rar || rarOf(a) === rar) && (!fsp || a.species === fsp)).sort(SORTS[sort][1]);
const sig = () => outIn(G.S, habId).map(a => a.id + a.stage + (a.fav ? '*' : '') + (a.nm || '') + (a.acc || '')).join() + sort + stage + rar + fsp;
G.on(() => { if (el.hidden) return; if (sig() !== shown) { const y = el.querySelector('.flist')?.scrollTop || 0; draw(); el.querySelector('.flist').scrollTop = y; } else tick(); });

function draw() {
  shown = sig();
  const out = outIn(G.S, habId), rows = list(), count = {};
  for (const a of out) count[a.species] = (count[a.species] || 0) + 1;
  if (fsp && !count[fsp]) fsp = '';
  const opt = (v, t, on) => `<option value="${v}"${on ? ' selected' : ''}>${t}</option>`;
  el.innerHTML = $t('<div class="nsheet fsheet" role="dialog" aria-label="친구들">\n<div class="fhead"><b>친구들</b><span>{0} {1}/{2}</span><button class="back" data-book>방명록</button><button class="back" data-close>닫기</button></div>\n<p class="fsum">{3}</p>\n<div class="fbar"><span class="seg">{4}</span>\n<select data-fsp aria-label="종">{5}{6}</select>\n<select data-rar aria-label="등급">{7}{8}</select>\n<select data-sort aria-label="정렬">{9}</select></div>\n<div class="flist">{10}</div>\n<p class="fnote">{11}</p></div>', HAB[habId].name, out.length, capOf(G.S, habId), Object.entries(count).map(([s, n]) => `${SP[s].name} ×${n}`).join(' · ') || $t('아직 서식지에 나온 동물이 없어요'), [['all', $t('전체')], ['baby', $t('유체')], ['adult', $t('성체')]].map(([k, t]) => `<button data-stage="${k}"${k === stage ? ' class="on"' : ''}>${t}</button>`).join(''), opt('', $t('모든 종'), !fsp), Object.keys(count).map(s => opt(s, SP[s].name, s === fsp)).join(''), opt('', $t('모든 등급'), !rar), RARITIES.map(r => opt(r.id, r.name, r.id === rar)).join(''), Object.entries(SORTS).map(([k, [t]]) => opt(k, t + $t('순'), k === sort)).join(''), rows.map(a => $t('<div class="frow{0}" data-id="{1}"><button class="fgo" data-go="{2}"><img alt=""><div><b>{3}{4}</b><small{5}>{6}</small></div><em data-r="{7}" style="background:{8}">{9}</em></button><button class="fmore" data-more="{10}" aria-label="{11} 더 보기">⋯</button></div>', a.card ? ' card' : '', a.id, a.id, star(a), callName(a), a.hold ? ' class="hold"' : '', subText(a), a.wd ? 'wanderer' : rarOf(a), tierOf(a).color, tierOf(a).name, a.id, callName(a))).join(''), rows.length ? $t('누르면 보러 가요 · ⋯에서 잠금·이름 짓기') : out.length ? $t('고른 조건에 맞는 동물이 없어요') : '');
  el.querySelectorAll('.frow small').forEach((s, i) => s.before(peTag(rows[i]))); // 285
  el.querySelectorAll('.frow img').forEach((img, i) => { const a = rows[i]; figureThumb(a.species, a.variant, a.color, a.acc, a.stage).then(u => { img.src = u; }, () => {}); });
}
function tick() { // growth numbers only
  for (const r of el.querySelectorAll('.frow')) { const a = G.S.animals.find(x => x.id === +r.dataset.id); if (a) r.querySelector('small').textContent = subText(a); }
}
function go(id) { // 보러 가기
  const a = G.S.animals.find(x => x.id === id); el.hidden = true; menu?.remove(); menu = null;
  if (!a || !hab?.look(id)) return toast($t('지금은 볼 수 없어요'));
  toast($t('{0} 보는 중 · 화면을 만지면 멈춰요', callName(a)), 2400);
}

// tap vs long press (450 ms without moving)
let press = null, menu = null;
el.addEventListener('pointerdown', e => {
  const r = e.target.closest('.frow'); if (!r) return;
  press = { id: +r.dataset.id, x: e.clientX, y: e.clientY, t: setTimeout(() => { press.long = true; more(press.id); }, 450) };
});
el.addEventListener('pointermove', e => { if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10) { clearTimeout(press.t); press = null; } });
addEventListener('pointerup', () => { if (press) clearTimeout(press.t); }, true);
el.addEventListener('contextmenu', e => { const r = e.target.closest('.frow'); if (!r) return; e.preventDefault(); if (press) clearTimeout(press.t); press = { long: true }; more(+r.dataset.id); });
el.addEventListener('change', e => { const d = e.target.dataset; if (d.rar != null) rar = e.target.value; if (d.sort != null) sort = e.target.value; if (d.fsp != null) fsp = e.target.value; draw(); });
el.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.close != null) { el.hidden = true; return; }
  if (b.dataset.book != null) { el.hidden = true; return openBook(); } // 16-1
  if (b.dataset.stage) { stage = b.dataset.stage; draw(); return; }
  const long = press?.long; press = null; if (long) return;
  if (b.dataset.more) more(+b.dataset.more);
  else if (b.dataset.go) go(+b.dataset.go);
});

function more(id) {
  const a = G.S.animals.find(x => x.id === id); if (!a) return;
  const nm = callName(a), home = SP[a.species].habitat, guest = habitatOf(a) !== home;
  const m = G.S.animals.find(x => x.id === mateOf(G.S, a.id)), pe = G.S.flags.palOff || !PE[a.pe] ? '' : `<p class="sub pe">${PE[a.pe].line}${m ? $t('<br>콤비: {0}{1}', esc(callName(m)), G.S.pals.list.find(p => (p.a === a.id || p.b === a.id) && p.played) ? $t('<small> · 함께 논 소품 ✓</small>') : '') : ''}</p>`; // 17-1 성격과 단짝
  menu?.remove(); menu = document.createElement('section'); menu.className = 'intro pop fmenu'; menu.id = 'fmenu';
  menu.innerHTML = $t('<div><h2>{0}{1}</h2>{2}{3}<div class="col"><button data-do="go">보러 가기</button>\n<button data-do="fav" aria-pressed="{4}">{5}</button><button data-do="name">{6}</button>\n<button data-do="pet">쓰다듬기</button><button data-do="walk">산책 보내기</button>{7}<button data-do="store">보관함으로</button><button data-do="move">다른 서식지로</button><button class="sb" data-shut>닫기</button></div></div>', star(a), esc(nm), a.nm ? `<p class="sub">${kindName(a)}</p>` : '', pe, !!a.fav, a.fav ? $t('★ 별 떼기') : $t('☆ 잠금'), a.nm ? $t('이름 바꾸기') : $t('이름 짓기'), a.acc ? $t('<button data-do="accoff">치장 떼기 · {0}</button>', ACCESSORIES[a.acc]?.name) : Object.keys(G.S.accs).length ? $t('<button data-do="accon">치장 끼우기</button>') : '');
  menu.onclick = e => {
    const d = e.target.closest('button')?.dataset; if (!d) return;
    if (d.do === 'go') return go(a.id);
    if (d.do === 'name') return naming(a);
    if (d.do === 'walk') { menu.remove(); menu = null; return pickStroll(a); }
    if (d.do === 'accon') return dressUp(a); // 95
    if (d.do === 'accoff') { const k = G.accOff(a.id); if (k) { track('acc_off', { v: ko(ACCESSORIES[k].name) }, 'acc_off:' + k); toast($t('「{0}」{을/를} 떼어 보관함 › 치장에 넣었어요', ACCESSORIES[k].name), 2600); } }
    if (d.do === 'pet') { const n = G.tapHeart(a.id); const r = e.target.getBoundingClientRect(); if (n) heart(r.left + r.width / 2, r.top); toast(n ? $t('{0}{이/가} 좋아해요 ♥+{1}', nm, n) : G.S.pet.n >= B.heart.daily ? $t('오늘 쓰다듬기 하트는 다 모았어요') : $t('방금 쓰다듬었어요 · 조금 뒤에 다시'), 2200, true); return; }
    if (d.do === 'fav') toast(G.setFav(a.id, !a.fav)?.fav ? $t('{0}{을/를} 잠갔어요 · 보관함의 여러 마리 판매에서 빠져요', nm) : $t('{0} 잠금을 풀었어요', nm), 2600);
    if (d.do === 'store' && G.store(a.id)) toast($t('{0}{을/를} 보관함에 넣었어요', nm));
    // each species lives in one habitat (a guest goes home once its home opens: rules.settle)
    if (d.do === 'move') toast(guest ? $t('{0}{은/는} {1}이 열리면 그리로 이사 가요', nm, HAB[home].name) : $t('{0}{은/는} {1}에서만 살아요', SP[a.species].name, HAB[home].name), 2600);
    menu.remove(); menu = null;
  };
  menu.querySelector('.pe')?.prepend(peTag(a)); // 285
  el.closest('#habitat').append(menu);
}
// 95 치장 끼우기: the kept secret accessories (S.accs, by count); one goes on this friend
export function dressUp(a, done = () => { menu?.remove(); menu = null; }) {
  if (!menu) { menu = document.createElement('section'); menu.className = 'intro pop fmenu'; menu.id = 'fmenu'; (el.closest('#habitat') || document.body).append(menu); }
  const nm = callName(a);
  menu.innerHTML = $t('<div><h2>치장 끼우기</h2><p class="sub">{0} · 하나 고르면 바로 끼워요</p><div class="col">{1}<button class="sb" data-shut>닫기</button></div></div>', esc(nm), Object.entries(G.S.accs).map(([k, n]) => hatFits(a.species, a.variant, a.stage, k, a.color) ? `<button data-k="${k}">${ACCESSORIES[k].name} ×${n}</button>` : `<button disabled>${ACCESSORIES[k].name} · ${$t('이 친구는 못 써요')}</button>`).join(''));
  menu.onclick = e => { const k = e.target.closest('button')?.dataset.k;
    if (k && G.accOn(a.id, k)) { track('acc_on', { v: ko(ACCESSORIES[k].name) }, 'acc_on:' + k); toast($t('{0}{이/가} 「{1}」{을/를} 했어요', nm, ACCESSORIES[k].name)); }
    if (e.target.closest('button')) done(); };
}
// 이름 짓기: up to 8 letters (rules.cleanName); empty takes the name off. Names stay in this save (not in 꾸미기 코드).
function naming(a) {
  menu.innerHTML = $t('<div><h2>이름 짓기</h2><p class="sub">{0} · 8글자까지 · 비우면 이름이 없어져요</p>\n<input class="fname" maxlength="8" autocomplete="off" aria-label="이름" placeholder="{1}"><div class="nbtns"><button class="sb" data-cancel>취소</button><button class="go" data-ok>저장</button></div></div>', kindName(a), kindName(a));
  const inp = menu.querySelector('input'); inp.value = a.nm || ''; inp.focus();
  const done = ok => { if (ok) { const r = G.setName(a.id, inp.value); toast(r?.nm ? $t('이제 「{0}」{이에요/예요}', r.nm) : $t('이름을 지웠어요')); } menu.remove(); menu = null; };
  inp.onkeydown = e => { if (e.key === 'Enter') done(true); };
  menu.onclick = e => { const d = e.target.closest('button')?.dataset; if (d) done(d.ok != null); };
}
