// 15-1 계절 이벤트 (docs/event.md). The events are data.js EVENTS; the dates may be moved by events.json beside the game (same
// origin, tools/event.mjs), read when the game opens and every hour while online, the last copy kept for offline (none ever
// read: data.js dates). The rules (coins, the 보상 길, the shop, the album, the end's hearts) are rules.js evTick; this file
// shows them: the coin button atop the right column (곧 끝나요 near the end), the window (상점 / 보상 길 / 앨범), its start and end cards (they wait
// like attend.js for a quiet screen), a toast per 보상 길 step, a 새 소식 row and its weather (config WEATHER.ev).
import { $t, esc } from '../i18n/i18n.js';
import * as G from '../game/game.js';
import { PROP, HAB, SP, RAR, EARNED, habitatOf, kindName, variantOf, kst } from '../game/rules.js';
import { BALANCE, EVENTS, EV_ACC, ACCESSORIES, HABITATS, asHearts } from '../game/data.js';
import { WEATHER, calm } from '../config.js';
import { topWindow, overlayOpen, resting, toast, crowded, chip as hudChip, unchip, iconHtml } from './hud.js';
import { sfx } from './sound.js';

const $ = id => document.getElementById(id), box = $('event'), btn = $('evBtn'), KEY = 'toyhabitat.cal', DAY = 864e5;
let at = () => null, hab = () => null, nav = null, chip = null, tab = 'shop', quiet = 0, pillWas = '', stepWas = {};
try { const c = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(c)) G.setCal(c); } catch { /* none */ }
const load = () => navigator.onLine && fetch('events.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(d => {
  if (!Array.isArray(d?.events)) return; try { localStorage.setItem(KEY, JSON.stringify(d.events)); } catch { /* full */ } G.setCal(d.events); }).catch(() => {});

const rew = s0 => { const s = asHearts(s0); return [s.hearts && `♥${s.hearts}`, PROP[s.prop] && $t('소품 「{0}」', PROP[s.prop].name)].filter(Boolean).join(' · '); }; // 203 D4·227 A: candy as hearts
const soon = R => R.end - G.now() < BALANCE.event.soon * DAY;
const left = R => { const ms = R.end - G.now(); return ms >= DAY ? $t('{0}일 남음', Math.floor(ms / DAY)) : $t('{0}시간 남음', Math.max(1, Math.ceil(ms / 3600e3))); };
const md = t => { const d = new Date(t); return $t('{0}월 {1}일', d.getMonth() + 1, d.getDate()); }; // 255 D ①: the player's own date (as ui/fest.js; the run opens and ends at KST instants)
// 241 A 한 줄 달력: the run's dates · 다음: the next event (data.js EVENTS next, in the run's year) while it is still to come
const cal = (R, e) => { const nx = e.next && kst(`${new Date(R.start + 9 * 3600e3).getUTCFullYear()}-${e.next.at}`);
  return [`${md(R.start)} ~ ${md(R.end - 1)}`, nx > R.end && $t('다음: {0} {1}', e.next.name, md(nx))].filter(Boolean).join(' · '); };
const hint = n => n.ball ? $t('동물들이 눈싸움할 때 찍기') : n.prop ? $t('「{0}」 놓고 찍기', PROP[[].concat(n.prop)[0]].name) : n.hab ? $t('{0}에서 찍기', HAB[n.hab].name) : n.sky === 'fog' ? $t('안개 낀 날 찍기') : n.night ? $t('밤에 찍기') : $t('찍기');
const TABS = [['shop', $t('상점')], ['track', $t('보상 길')], ['album', $t('앨범')], ['wear', $t('옷장')]];
// 15-2: the shop in parts (big, small, wear); wear is put on in 옷장 (the friends out in this habitat), kept after the event
const KINDS = [['big', $t('큰 소품')], ['small', $t('작은 소품')], ['wear', $t('치장')]];
// 241 A: the word too (the new UI takes emoji out of the words on screen, main.js 199 D: the two buttons looked the same)
const wn = k => esc(EV_ACC[k].name); // 342 ① ④: the shop's name (「첫눈 털모자」), not its shape's (「방울 털모자」)
const worn = k => G.S.animals.filter(a => a.wear?.includes(k)).length;
// 342 ① (0.88.1) 옷장: every friend (chips by habitat, the one on screen first; 보관함 the stored), a card each (its picture in its
// own colours and what it wears, its name and look, its rarity); a tap shows it in the habitat wearing it (try below), 입히기 / 취소
const given = a => /[^\p{Extended_Pictographic}\p{M}\p{Cf}\s]/u.test(a.nm ?? '') ? a.nm : '';
const wearing = a => [...a.wear || [], a.acc].filter(Boolean), placeOf = a => a.stored ? 'box' : habitatOf(a);
const mine = () => G.S.animals.filter(a => !a.pending && SP[a.species]);
const chips = () => [...HABITATS.filter(h => h.ready).map(h => [h.id, h.short ?? h.name]), ...HAB.yard ? [['yard', HAB.yard.name]] : [], ['box', $t('보관함')]]
  .filter(([id]) => id === at() || id === 'box' || G.S.unlocked?.includes(id) || mine().some(a => placeOf(a) === id));
const wcard = a => { const V = variantOf(a.species, a.variant), r = RAR[V?.rarity] ?? EARNED[V?.rarity], w = wearing(a), n = given(a);
  return `<li><button class="wcard" data-pick="${a.id}"><img alt=""><b>${esc(n || kindName(a))}</b><small>${n ? esc(kindName(a)) : '&nbsp;'}</small>${r ? `<i class="wrar" style="--rc:${r.color}">${esc(r.name)}</i>` : ''}<em${w.length ? ' class="on"' : ''}>${w.length ? w.map(k => esc(EV_ACC[k]?.name ?? ACCESSORIES[k]?.name ?? '')).join(' · ') : $t('치장 없음')}</em></button></li>`; };
let cards = [];
function wardrobe(e) {
  const own = G.evOwned(), ws = e.shop.filter(i => i.wear && own[i.wear]).map(i => i.wear);
  if (!ws.length) return $t('<p class="note">상점에서 치장을 사면 여기서 동물에게 입혀요</p>');
  const cs = chips(), c = cs.some(([id]) => id === chip) ? chip : cs.find(([id]) => id === at())?.[0] ?? cs.find(([id]) => mine().some(a => placeOf(a) === id))?.[0] ?? cs[0][0];
  cards = mine().filter(a => placeOf(a) === c);
  return `<p class="note">${ws.map(k => $t('{0} {1}/{2}개 남음', EV_ACC[k].name, own[k] - worn(k), own[k])).join(' · ')}</p>
<div class="wchips">${cs.map(([id, n]) => `<button data-chip="${id}" aria-pressed="${id === c}">${esc(n)} <small>${mine().filter(a => placeOf(a) === id).length}</small></button>`).join('')}</div>
<ul class="wgrid">${cards.map(wcard).join('')}</ul>
${cards.length ? $t('<p class="note">누르면 입힌 모습을 먼저 보여 줘요 · 입힌 치장은 이벤트가 끝나도 그대로예요</p>') : $t('<p class="note">여기에는 동물이 없어요 · 위에서 다른 곳을 골라 보세요</p>')}`;
}
// the try-on bar (342 ① ②): the habitat's camera on it (another habitat: there first; stored: its picture only), the wear shown
// on it (figure.js peekWear, not saved) and toggled here; 입히기 / 벗기기 saves the change (rules.js evWear), 취소 lets it go
const bar = document.createElement('div'); bar.className = 'evtry'; bar.hidden = true; bar.setAttribute('role', 'dialog'); document.body.append(bar);
let tryOn = null; // { a, now: [ids], w0: its wear when opened, h: its habitat, back: the habitat it was opened from }
const fig = () => import('../animals/figure.js');
let FM = null; // figure.js once in (377 hatFits: the try-on's hat this one can't wear is shut)
function tryDraw() {
  const { a, now } = tryOn, own = G.evOwned(), was = a.wear || [], ws = Object.keys(own).filter(k => own[k] && EV_ACC[k]);
  const add = now.filter(k => !was.includes(k)), off = was.filter(k => !now.includes(k));
  bar.innerHTML = `<img alt=""><div><b></b><span>${ws.map(k => { const no = !now.includes(k) && FM && !FM.hatFits(a.species, a.variant, a.stage, k, a.color); return `<button data-tk="${k}" aria-pressed="${now.includes(k)}"${no || !now.includes(k) && !was.includes(k) && worn(k) >= own[k] ? ' disabled' : ''}>${wn(k)}${no ? ' · ' + $t('이 친구는 못 써요') : ''}</button>`; }).join('')}</span></div>
<div class="nbtns"><button class="sb" data-tx>${$t('취소')}</button><button class="go" data-ty${add.length || off.length ? '' : ' disabled'}>${add.length || !off.length ? $t('입히기') : $t('벗기기')}</button></div>`;
  bar.querySelector('b').textContent = given(a) || kindName(a);
  const img = bar.querySelector('img'), ks = [...now, ...a.acc ? [a.acc] : []];
  import('./thumbs.js').then(({ figureThumb }) => figureThumb(a.species, a.variant, a.color, ks.length ? ks : null, a.stage)).then(u => { img.src = u; }, () => {});
  fig().then(m => { if (!FM && tryOn) { FM = m; const T = tryOn, w = T.a.wear || []; // 399: a hat picked before figure.js was in (tryOpen's spare) that this one can't wear is let go
    T.now = T.now.filter(k => w.includes(k) || m.hatFits(T.a.species, T.a.variant, T.a.stage, k, T.a.color)); tryDraw(); return; }
    m.peekWear(a.id, now); FM ??= m; });
}
// 347: the habitat's try-on view (habitat.js tryCam: the friend in the upper middle, the ones in the way hidden); the end lets it go and
// goes back to the habitat it was opened from; the wear changed elsewhere (or the friend gone, or the habitat left) ends it unsaved
async function tryOpen(a) {
  const own = G.evOwned(), was = a.wear || [], spare = Object.keys(own).find(k => own[k] && !was.includes(k) && worn(k) < own[k] && (!FM || FM.hatFits(a.species, a.variant, a.stage, k, a.color))); // review 377: not one it can't wear
  const h = a.stored ? null : habitatOf(a), T = tryOn = { a, now: spare ? [...was, spare] : [...was], w0: was.join(), h, back: at() };
  box.hidden = true; tryDraw(); bar.hidden = false; document.body.classList.add('evtrying');
  if (!h) return;
  if (h !== at()) { // 406 ③: the camera goes to the friend as soon as the habitat's animals are out (main.js enter sets api before warm), not after warm's ~5 s on slow 4G
    const was = hab(), go = nav?.go(h); let done = false; go?.then?.(() => { done = true; }, () => { done = true; });
    while (!done && tryOn === T && !T.cam) { await new Promise(r => requestAnimationFrame(r)); if (at() === h && hab() && hab() !== was) T.cam = !!hab().tryCam?.(a.id); }
    await go;
  }
  if (tryOn !== T) return; T.on = at() === h; if (!T.on) T.cam = false; else if (!T.cam) T.cam = !!hab()?.tryCam?.(a.id); if (!T.cam) toast($t('지금은 볼 수 없어요'));
}
function tryEnd(save, stay) { // stay: ended on its own (tick), no going back: the user went elsewhere
  const T = tryOn; if (!T) return; tryOn = null; const { a, now } = T, was = a.wear || []; // off first: the saves below tick
  if (save) { let ok = false; for (const k of [...was.filter(k => !now.includes(k)), ...now.filter(k => !was.includes(k))]) ok = G.evWear(a.id, k) || ok; if (ok) sfx('place'); }
  fig().then(m => m.peekWear(a.id, null)); bar.hidden = true; document.body.classList.remove('evtrying');
  if (T.h && at() === T.h) hab()?.tryCam?.(null);
  if (!stay && T.back && T.back !== at()) nav?.go(T.back);
  if (ev()) { tab = 'wear'; draw(); box.hidden = false; } // 347 ①: the event over meanwhile: its window stays shut
}
addEventListener('keydown', e => { if (e.key === 'Escape' && tryOn) tryEnd(false); }); // 347 ③
bar.onclick = e => { const d = e.target.closest('button')?.dataset; if (!d || !tryOn) return;
  if (d.tk) { const n = tryOn.now; tryOn.now = n.includes(d.tk) ? n.filter(k => k !== d.tk) : [...n, d.tk]; tryDraw(); }
  else if (d.ty != null) tryEnd(true); else if (d.tx != null) tryEnd(false); };

function draw() {
  const L = ev(); if (!L) { box.hidden = true; return; }
  const { R, e } = L, c = e.coin, nx = e.track.findIndex((s, i) => i >= R.step);
  const row = i => { const id = i.prop ?? i.wear; return `<li>${i.wear ? `<img alt="" data-w="${id}">` : `<img alt="" data-p="${id}">`}<span>${esc(i.wear ? EV_ACC[id].name : PROP[id].name)}${R.buy[id] ? $t('<small>{0}개 샀어요</small>', R.buy[id]) : ''}</span><button data-buy="${id}"${G.S.hearts < i.price ? ' disabled' : ''}>♥ ${i.price}</button></li>`; };
  const build = e.build ? $t('<ul><li class="evbuild"><i class="evi" aria-hidden="true">⛄</i><span>눈사람 만들기<small>서식지에서 눈을 세 번 눌러요 · 그대로 남아요</small></span><button data-build{0}>♥ {1}</button></li></ul>', G.S.hearts < e.build.price || !at() ? ' disabled' : '', e.build.price) : '';
  const body = tab === 'shop' ? $t('<div class="evscroll">{0}{1}</div>\n<p class="note">산 소품은 꾸미기 › 선물에, 치장은 옷장에 들어가요</p>', build, KINDS.map(([k, n]) => { const its = e.shop.filter(i => (i.kind ?? 'big') === k); return its.length ? `<h3>${n}</h3><ul>${its.map(row).join('')}</ul>` : ''; }).join(''))
    : tab === 'wear' ? wardrobe(e)
    : tab === 'track' ? $t('<ol>{0}</ol>\n<p class="note">모은 {1} {2}개</p>', e.track.map((s, i) => `<li class="${i < R.step ? 'done' : i === nx ? 'next' : ''}"><b>${esc(c.icon)} ${s.at}</b><span>${rew(s)}</span>${i < R.step ? '<em>✓</em>' : ''}</li>`).join(''), c.name, R.got)
    : $t('<ol>{0}</ol>\n<p class="note">사진 모드로 찍으면 한 칸씩 채워져요 · 다 채우면 「{1}」{2}</p>', e.album.slots.map(s => `<li class="${R.shots[s.id] ? 'done' : ''}"><i aria-hidden="true">${R.shots[s.id] ? '📷' : '❔'}</i><span>${s.name}<small>${hint(s.need)}</small></span>${R.shots[s.id] ? '<em>✓</em>' : ''}</li>`).join(''), PROP[e.album.prop].name, R.cover ? $t(' 받았어요') : '');
  box.innerHTML = $t('<div><h2>{0} {1} 이벤트</h2><p class="note evc">{2} 모은 {3} <b>{4}</b>개 · {5}</p>\n<div class="evtabs" role="tablist">{6}</div>{7}\n<div class="nbtns"><button class="go" data-close>닫기</button></div></div>', iconHtml(e.icon), esc(e.name), iconHtml(c.icon), esc(c.name), R.got, left(R), TABS.filter(([k]) => k !== 'wear' || e.shop.some(i => i.wear)).map(([k, n]) => `<button role="tab" aria-selected="${tab === k}" data-tab="${k}"${tab === k ? ' class="on"' : ''}>${n}</button>`).join(''), body);
  const cl = document.createElement('p'); cl.className = 'note evcal'; cl.textContent = cal(R, e); box.querySelector('.evc')?.after(cl); // 241 A: textContent
  box.dataset.step = 'win';
  // 246 A ②: the track opens at the next slot (165 sat at the list's bottom edge and read as the last; 205~330 are under it)
  const nl = tab === 'track' && box.querySelector('ol li.next'); if (nl) { const ol = nl.parentElement; ol.scrollTop += nl.getBoundingClientRect().top - ol.getBoundingClientRect().top - nl.offsetHeight * 0.6; }
  const H = hab(); if (tab === 'shop' && H?.decor) import('./thumbs.js').then(({ propThumb }) => box.querySelectorAll('img[data-p]').forEach(img => propThumb(img.dataset.p, H.decor.model).then(u => { img.src = u; }, () => {})));
  if (tab === 'shop' || tab === 'wear') import('./thumbs.js').then(({ wearThumb, figureThumb }) => { // 342 ① ⑤ the shop's 치장 pictures; ① the cards' pictures
    box.querySelectorAll('img[data-w]').forEach(img => wearThumb(img.dataset.w).then(u => { img.src = u; }, () => {}));
    box.querySelectorAll('.wcard img').forEach((img, i) => { const a = cards[i], w = a && wearing(a); if (a) figureThumb(a.species, a.variant, a.color, w.length ? w : null, a.stage).then(u => { img.src = u; }, () => {}); }); }).catch(() => {});
}
const flakes = () => calm() ? '' : `<p class="flakes" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:${-(i * 0.61) % 4}s">❄</i>`).join('')}</p>`;
function card(L) { // the start card
  box.innerHTML = $t('<div class="evcard">{0}<h2>{1} {2} 이벤트가 시작됐어요</h2><p class="note">{3} ~ {4}</p>\n<p class="note">{5}</p><p class="note">{6} 매일 처음 오면 {7} {8}개, 동물을 쓰다듬어 하트 {9}개마다 1개{10}{11} · 모을수록 보상 길이 열려요</p>\n<div class="nbtns"><button class="sb" data-close>나중에</button><button class="go" data-open>보러 가기</button></div></div>', flakes(), iconHtml(L.e.icon), esc(L.e.name), md(L.R.start), md(L.R.end - 1), esc(L.e.news), iconHtml(L.e.coin.icon), esc(L.e.coin.name), L.e.earn.day, L.e.earn.pet, L.e.earn.luck ? $t('(가끔 1개 더)') : '', L.e.piles ? $t(', 하루 {0}번 생기는 눈더미를 누르면 {1}개', L.e.piles.length, L.e.earn.pile) : '');
  box.dataset.step = 'start'; box.hidden = false; G.evSeen(L.key, 'seen'); sfx('bell');
}
function endCard(key, R) {
  const e = EV(R.id), c = e.coin;
  box.innerHTML = $t('<div class="evcard"><h2>{0} {1} 이벤트가 끝났어요</h2><p class="note">모은 {2} {3}개 · 보상 길 {4}/{5}칸</p>\n{6}\n<div class="nbtns"><button class="go" data-close>좋아요</button></div></div>', iconHtml(e.icon), esc(e.name), esc(c.name), R.got, R.step, e.track.length, R.left ? $t('<p class="note got">남은 {0} {1}개 → ♥{2}</p>', c.name, R.left, R.paid) : '');
  box.dataset.step = 'end'; box.hidden = false; G.evSeen(key, 'told'); sfx('grown');
}
const EV = id => EVENTS.find(e => e.id === id), ev = () => { const L = G.event(); return L?.e.own ? null : L; }; // 238 E2: own (238 E2): ui/fest.js shows it, not this window

btn.onclick = () => { if (tryOn) tryEnd(false); tab = 'shop'; chip = null; draw(); box.hidden = false; };
box.onclick = e => {
  const d = e.target.closest('button')?.dataset; if (!d) return;
  if (d.close != null) { box.hidden = true; return; }
  if (d.open != null || d.tab) { if (d.tab) tab = d.tab; else tab = 'shop'; return draw(); }
  if (d.buy) {
    const p = G.buyEv(d.buy, at() ?? G.S.flags.lastHab);
    if (p?.wear) { sfx('place'); toast($t('「{0}」 · 옷장에서 동물에게 입혀 보세요', EV_ACC[p.wear].name)); }
    else if (p) { sfx('place'); toast($t('「{0}」 · {1} 꾸미기 › 선물에 넣어 뒀어요', PROP[p.prop].name, HAB[p.hab]?.name ?? '')); }
    draw();
  }
  if (d.chip) { chip = d.chip; draw(); }
  if (d.pick) { const a = G.S.animals.find(x => x.id === +d.pick); if (a) tryOpen(a); }
  if (d.build != null) { const H = hab(), h = at(); if (!H?.snowman || !h) return; box.hidden = true; // 15-2: 3 taps in the habitat, then saved (paid then)
    H.snowman((x, z) => { const p = G.evBuild(h, x, z); if (p) { sfx('grown'); toast($t('눈사람을 만들었어요! 동물들이 모여요'), 2400); } return !!p; });
    toast($t('하얀 눈을 세 번 눌러 눈사람을 만들어요'), 2600); }
};
function tick() { // after every game tick: the pill, the weather, the 새 소식 row, a 보상 길 step's toast
  if (tryOn) { const x = G.S?.animals.find(x => x.id === tryOn.a.id); // 347 ②: worn or taken off elsewhere, gone, stored, or its habitat left
    if (!x || (x.wear || []).join() !== tryOn.w0 || !x.stored !== !tryOn.a.stored || tryOn.on && at() !== tryOn.h || tryOn.cam && !hab()?.trying?.()) tryEnd(false, true); } // the view let go there (꾸미기, 하늘 보기, 기차, 사진 모드)
  const L = G.event(), w = L?.e.look.weather ?? null; if (WEATHER.ev !== w) WEATHER.ev = w;
  // 15-2: snow lying (all through it; melting over the day after its end), the snow habitat's aurora, a snow pile when one is due
  const now = G.now(), gone = !L && G.S && Object.values(G.S.events).find(R => R.end <= now && now < R.end + DAY && EV(R.id)?.look.cover);
  WEATHER.cover = L ? (L.e.look.cover ? 1 : 0) : gone ? 1 - (now - gone.end) / DAY : 0; WEATHER.aur = L?.e.look.aurora ?? 1;
  const O = L?.e.own ? null : L; if (!L?.e.own) hab()?.pile?.(!!(L && at() && G.pile())); // 238 E2: own: ui/fest.js (its pill, piles, toasts, cards; the weather and 새 소식 row here)
  if (!O && !box.hidden && box.dataset.step === 'start' && !box.dataset.fest) box.hidden = true; // 255 D ②: a start card still open when the run ends goes (the end card follows by its rule; ui/fest.js's own card stays)
  const k = L ? `${L.e.icon}|${soon(L.R)}` : ''; // 74: no coin count on screen (♥ and Lv only)
  if (k !== pillWas) {
    pillWas = k; btn.hidden = !O;
    if (O) { btn.innerHTML = `<span aria-hidden="true">${iconHtml(L.e.icon)}</span>${esc(L.e.name)}${soon(L.R) ? $t('<small>곧 끝나요</small>') : ''}`; btn.setAttribute('aria-label', $t('{0} 이벤트', L.e.name)); }
    const ul = document.querySelector('#news ul'), li = ul?.querySelector('[data-ev]');
    if (L && ul && !li) (ul.querySelector('[data-upd]') ?? ul).insertAdjacentHTML(ul.querySelector('[data-upd]') ? 'afterend' : 'afterbegin', $t('<li data-ev><i aria-hidden="true">{0}</i><span>{1} ({2}까지)</span></li>', iconHtml(L.e.icon), esc(L.e.news), md(L.R.end - 1)));
    if (!L) li?.remove();
  }
  if (O) { const was = stepWas[L.key]; stepWas[L.key] = L.R.step;
    if (was != null && L.R.step > was) toast($t('{0} 보상 길 {1}칸째 · {2}', L.e.name, L.R.step, rew(L.e.track[L.R.step - 1])), 3200); }
}
G.on(tick);
let evChip = false; // 382
const busy = () => !bar.hidden || topWindow() || overlayOpen() || !$('loading').hidden && !$('loading').closest('.scene.hidden') || $('tabOff') || document.body.classList.contains('photo') || document.hidden || !at() || resting();
setInterval(() => {
  if (!G.S) return;
  // 414 ④: a start / end card (첫눈 · 축제, fest.js shares the box) stayed over a sheet opened under it (도감 …): it goes, as 나중에 / 좋아요
  // (seen / told was set when it came up; the festival's stays in its pill). Not for another card come up by itself (레벨 · 돌아왔어요 …)
  const o = !box.hidden && /^(start|end)$/.test(box.dataset.step) && (topWindow('#event') || overlayOpen());
  if (o && (o === true || !o.matches('.tip,#news,#ret,#lvup,#zoneCard,#artCard,#grown,#homeHint,#ncard,#u26res,#story,#myth'))) box.querySelector('[data-close]')?.click();
  const L = ev(), end = Object.entries(G.S.events).find(([, R]) => R.over && !R.told && (R.seen || R.paid > 0) && !EV(R.id)?.own);
  if (evChip && !(L && !L.R.seen || end)) { evChip = false; unchip('ev'); } // 382: ended unseen: its line goes too
  if (!box.hidden || !(L && !L.R.seen || end) || busy()) { quiet = 0; return; }
  if ((quiet += 800) < 1600) return;
  quiet = 0; const go = () => { evChip = false; if (end) endCard(...end); else card(L); };
  if (evChip || crowded()) { evChip = true; return void hudChip('ev', end ? $t('{0} 이벤트가 끝났어요 ›', EV(end[1].id).name) : $t('{0} {1} 이벤트 ›', L.e.icon, L.e.name), go); } // 382: after two cards in a row, a line at the top (seen/told is set when it opens)
  go();
}, 800);
// cur: the habitat on screen (a bought prop goes there; the cards only inside one); api: its habitat (the shop's pictures)
export function initEvent(cur, api, go) { at = cur; hab = api; nav = go; tick(); } // go: main.js nav (342 ① the try-on in another habitat)
load(); setInterval(load, 3600000); addEventListener('online', () => load());
