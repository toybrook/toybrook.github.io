// Screen flow: world map <-> habitats. The game (game/game.js) runs underneath either way.
import { reportText, copyNow, placeFrom, glRebuilt } from './ui/report.js'; // first: it listens for errors before the rest runs
import { $t, LANG, LANGS, localize, ko, SEP, esc } from './i18n/i18n.js';
import * as G from './game/game.js';
import { HAB, outIn, habitatOf, unlockInfo, firstEgg, spotMode } from './game/rules.js';
import { BALANCE, HABITATS, ZONES, PROPS, F170, TUT181, S186, G190, FEST, festNews as festAt } from './game/data.js';
import { CAB_TASTE } from './game/series.js'; // 281 ②
import { initWorldMap } from './worldmap/worldmap.js';
import { z143on } from './habitat/zones.js'; // 145 B: the new zone cards under ?z143
import { zzz, heart, overlayOpen, toast, josa, closeTop, topWindow, lockText, tip, TIPS, resetTips, ask } from './ui/hud.js';
import { loadBar, codeAsked } from './ui/loadbar.js';
import { initLevel } from './ui/level.js';
import * as BK from './ui/backup.js';
import { iosSafariTab } from './game/backup.js';
import { initPhoto } from './ui/photo.js';
import { ASSETS, DEBUG, TOSS, VERSION, FEEDBACK_URL, FEEDBACK_FIELD, RATING, PREFS, savePrefs, OFFLINE, calm, applyLook, VIEW } from './config.js';
import { applySound, sfx, toy } from './ui/sound.js';
import { watch, track, loaded } from './ui/stats.js';
import { openCode, initMail } from './ui/mail.js'; // inbox 41 B 우편함
import { initAttend, todayRow, takeToday, weekOn, weekCells } from './ui/attend.js'; // inbox 41 C 출석부
import './ui/first.js'; // inbox 41 D 첫날 할 일
import { initEvent } from './ui/event.js'; // 15-1 계절 이벤트
import { initMyth, onMyth, mythCut, mythDue, mythNightDue, mythNightText, mythNightTold, mythGo } from './ui/myth.js'; // 14-1 신수의 부름; 167 C (public since 171)
import { initVisit, seeHash, seeBar } from './ui/visit.js'; // 16-1 놀러 보내기; 69-4 서식지 구경 링크
import { initSky, skyNow, onStar, retSky, retShown, retGo } from './ui/sky.js'; // 16-2 특별한 하늘
import { initArt, place as artPlace, retRow as artRow, open as artOpen, tapped as artTapped, due as artDue } from './ui/art.js'; // 17-2 동물 작품
import { newsOf as wildNews } from './game/wild.js'; // 17-3 정원이 숨 쉬어요

const $ = id => document.getElementById(id), mapImg = $('mapimg');
if (S186) for (const e of document.querySelectorAll('[data-t]')) if (e.innerHTML.includes('성장 사탕을 주면')) e.innerHTML = e.innerHTML.replace('성장 사탕을 주면 유체 모습 그대로 있어요.', '동물 카드에서 「크기 고정」을 켜면 유체 모습 그대로 있어요.'); // 203 D4 (?rc200): the help's last line, before localize (en/ja have the new line too)
localize(document); // 119: index.html's own text in the chosen language (the code's text goes through $t)
if (document.documentElement.dataset.ui187) { // 199 D (?ui187): no picture emoji in the words on screen (♥ the coin and ©®™ kept; ✓✕★☆✦ are not emoji): every text node, as it is written
  const EMO = /[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}\u{1F1E6}-\u{1F1FF}️‍⃣]/gu, KEEP = new Set('♥©®™');
  const clean = n => { const v = n.nodeValue; let w = v.replace(EMO, c => KEEP.has(c) ? c : ''); if (w === v) return;
    w = w.replace(/ {2,}/g, ' '); if (!/^\s/.test(v)) w = w.trimStart(); if (!/\s$/.test(v)) w = w.trimEnd(); n.nodeValue = w; };
  const walk = r => { if (r.nodeType === 3) return clean(r); const t = document.createTreeWalker(r, NodeFilter.SHOW_TEXT); for (let n; (n = t.nextNode());) clean(n); };
  walk(document.body); new MutationObserver(ms => { for (const m of ms) if (m.type === 'characterData') clean(m.target); else for (const n of m.addedNodes) walk(n); }).observe(document.body, { subtree: true, childList: true, characterData: true }); }
// 26-7 한 번에 한 탭: a tab opened second, or one another tab took over, is covered (nothing saved there) till 「여기서 하기」
function tabOff(first) {
  if ($('tabOff')) $('tabOff').remove(); const el = document.createElement('section'); el.className = 'intro'; el.id = 'tabOff';
  el.innerHTML = $t('<div><h2>{0}</h2><p>{1}</p><button data-take>여기서 하기</button></div>', first ? $t('다른 탭에서 열려 있어요') : $t('다른 탭에서 이어서 하고 있어요'), first ? $t('이 탭에서 하는 것은 저장되지 않아요. 여기서 하려면 아래를 누르세요. 다른 탭은 멈춰요.') : $t('이 탭은 멈췄어요. 여기서 다시 하려면 아래를 누르세요.'));
  el.querySelector('[data-take]').onclick = e => { e.target.disabled = true; G.takeOver(); }; $('stage').append(el);
}
// 26-7: a save that failed (full storage etc.) is told once, with the way to a backup code (made from the game in memory)
const saveFail = e => ask(e?.name === 'SecurityError' ? $t('저장하지 못했어요. 이 브라우저 설정에서 사이트 저장이 막혀 있어요. 백업 코드를 만들어 두면 모은 것을 잃지 않아요.') : $t('저장하지 못했어요. 기기 저장 공간이 꽉 찼을 수 있어요. 백업 코드를 만들어 두면 모은 것을 잃지 않아요.'), $t('백업 코드 만들기'), $t('닫기')).then(ok => ok && BK.open()); // 195 B-10 S2: blocked site data is SecurityError
// 69-4 서식지 구경 링크: someone's habitat to look at. This page stores nothing at all (the player's own save, prefs, counts
// stay as they were): every storage write is a no-op till 「내 정원으로」 opens the page again without the link
const SEE = seeHash();
if (SEE) { for (const k of ['setItem', 'removeItem', 'clear']) Storage.prototype[k] = () => {}; document.body.classList.add('see'); track('see_open', undefined, 'see_open#'); }
const RC201 = !!document.documentElement.dataset.ui187 && !SEE; // 202 B-2 (?rc200): 「전체 보기」 is an icon in the top bar (구경 링크 hides the bar, so it stays under it there)
if (RC201) { $('mailBtn').before($('overview')); $('overview').hidden = true; }
const offline = G.start(SEE ? { view: SEE.S } : { busy: () => tabOff(true), lost: () => tabOff(false), fail: saveFail }); // eggs laid / babies grown while the game was closed
if (!SEE) watch(G); // inbox 41 A 이용 통계: start, first_hatch, return_d1

const stage = $('stage'), map = $('map');
const phone = matchMedia('(max-width:600px),(pointer:coarse) and (max-width:1000px)');
// Desktop: a 390x693 phone frame scaled to the window. Phone: full screen.
// The world-map layer is always scaled to cover the stage, like the object-fit:cover image under it.
function fit() {
  const s = phone.matches ? 1 : Math.min(window.innerWidth / 410, window.innerHeight / 713, 1.6);
  window.__stageScale = s; stage.style.transform = s === 1 ? '' : 'scale(' + s + ')';
  const side = document.querySelector('.side'), room = (innerWidth - 390 * s) / 2 - 40; // inbox 43: the PC guide text wraps beside the frame, or hides when there is no room
  side.hidden = room < 200; side.style.maxWidth = Math.min(300, room) + 'px';
  map.style.transform = 'translate(-50%,-50%) scale(' + Math.max(stage.clientWidth / 390, stage.clientHeight / 693) + ')';
  api?.resize();
}
window.addEventListener('resize', fit);

const world = $('world'), hab = $('habitat');
const camBtns = $('camBtns'), frontBtn = $('frontBtn');
let api = null, cur = null; fit(); // cur: the habitat on screen (null = the world map)
$('overview').onclick = () => api?.overview(); $('frontBtn').onclick = () => api?.front();
// inbox 20: going straight to a habitat (the 「연못에서 보기」 button, the habitat menu, the 「자리 비운 사이」 card), and to one animal there
const nav = {
  async go(id, aid) {
    if (cur !== id) { if (cur) { api?.unfollow(); api?.setActive(false); play?.leave(); } if (!await enter(id)) return false; }
    if (aid != null && !api?.look(aid)) toast($t('지금은 볼 수 없어요'));
  },
};
// 26-1: the first screen (the world map) needs none of the 3D. three.js, the habitats and their windows (ui/play.js) are
// fetched in the quiet moment after the map is up, or at once if a habitat is opened first; what happened before the
// windows were here is handed to them then.
// inbox 62: a tap or key since the page opened (offline.js: a newer version found before it is taken at once)
let touched = false; for (const k of ['pointerdown', 'keydown']) addEventListener(k, () => { touched = true; }, { capture: true, once: true });
let play = null; const early = [];
G.on(ev => { if (!play) early.push(...ev); });
const code = () => code.p ??= (codeAsked(), Promise.all([import('./habitat/habitat.js'), import('./ui/play.js'), FEST && import('./habitat/yard/props230.js')]).then(([h, p]) => { // 238 E2: the festival's props (?fest; yard/ is out of the build)
  play = p.initPlay(nav); play.events([...offline, ...early]); early.length = 0; return h;
}, e => { code.p = null; throw e; }));
const idle = f => (window.requestIdleCallback || setTimeout)(f, { timeout: 2000 });
// inbox 61 A: a new player goes from 시작 straight into the first habitat: its code is asked for at once, and no models
// ahead (the build waits for none: nothing is out there yet; the hatched one's comes with it)
// and the map (0.37 MB, under the intro card) after that code, not sharing a slow line with it; the first screen doesn't wait for it.
// 67-2: 시작 tapped by then: not until the board is up (enter) or the map is opened (back): nothing on screen shows it
const fresh = firstEgg(G.S), mapUp = () => mapUp.p ??= (mapImg.src = ASSETS.worldmap, mapImg.decode().catch(() => {}));
// 76: a player back (past the intro card) opens straight into the habitat they were in last (the map is fetched after it)
// 281 ①: last in an empty 나의 뜰 (nothing placed, no one staying): the habitat with the most friends out instead (ties: the first)
const busiest = () => HABITATS.map(h => h.id).filter(h => h !== 'yard' && HAB[h]?.ready && G.S.unlocked.includes(h)).reduce((a, h) => outIn(G.S, h).length > outIn(G.S, a).length ? h : a, HABITATS[0].id);
const backTo = !fresh && (G.S.flags.betaIntro || PREFS.introAt === VERSION) && (h => h === 'yard' && G.yardEmpty() ? busiest() : HAB[h]?.ready && G.S.unlocked.includes(h) ? h : HABITATS[0].id)(G.S.flags.lastHab);
if (fresh) code().catch(() => {}).then(() => cur || mapUp());
// 170 A (?f170): a new player's start cover (the meadow still and the egg) stays under the intro card until the habitat's loading screen, the same still, takes over
const bootOff = () => { const boot = $('boot'); if (!boot || boot.classList.contains('done')) return; boot.classList.add('done'); setTimeout(() => boot.remove(), 400); };
(fresh || backTo ? Promise.resolve() : mapUp()).then(() => {
  if (!(F170 && fresh && !$('intro').hidden)) bootOff(); // 170 A: kept only under the intro card (its 시작 goes to the habitat, whose loading screen takes it off)
  if (!SEE) loaded(); // 169
  idle(() => code().then(h => { // then the models of the habitat opened last (a new player: none, above)
    if (!fresh && !backTo) idle(() => h.prefetch(G.S.flags.lastHab || HABITATS[0].id, G.withGuests()).catch(() => {}));
    if (OFFLINE && !SEE && !self.swAt) import('./ui/offline.js').then(m => m.initOffline(() => touched)); // 227 B: served by a worker: at once (below)
  }).catch(() => {}));
});
const ui = {
  restored: id => redo(id), // inbox 49: its GL context was lost and given back (habitat.js): built again
  lostLong: id => { // inbox 53: not given back in 3 s: built on a new canvas. None to be had (a probe first: three logs an error when it can't): 다시 불러오기
    const c = document.createElement('canvas'), g = c.getContext('webgl2') || c.getContext('webgl'); if (!g || g.isContextLost()) return glFail('no context');
    g.getExtension('WEBGL_lose_context')?.loseContext(); redo(id); built[id]?.then(glRebuilt, glFail); },
  onDig: () => { const id = G.dig(); if (id) toast($t('화석을 발견했어요! {0} · 꾸미기 › 선물에 넣어 두었어요', PROPS.find(p => p.id === id).name), 2800, true); return id; }, // 14-3 화석 발굴
  onPile: () => { const n = G.tapPile(), L = n && G.event(); if (n) toast($t(L.e.own ? '꺼진 등을 켰어요! {0} {1} {2}개' : '눈더미에서 {0} {1} {2}개!', L.e.coin.icon, L.e.coin.name, n), 2200, true); return n; }, // 15-2 첫눈; 238 E2 the festival's unlit lantern
  hello: (x, y) => heart(x, y), // inbox 64-A: the first friend's hop
  skyNow, onStar, // 16-2 특별한 하늘 (ui/sky.js)
  onMyth, // 14-1 the meadow's fire prints, hoofprints, altar and 신수 tapped (ui/myth.js)
  onArt: uid => artTapped(uid), // 17-2 a 동물 작품 tapped: its choice, or who made it
  onWalk: (h, t, n) => G.wildWalk(h, t, n), onWild: (h, c) => G.wildGround(h, c), // 17-3: the animals' steps; where things may grow (game/wild.js)
  say: t => toast(t, 1800, true), // 28-3: a short note from the habitat (the music box's tune, the fireworks by day)
  zzz(xy) { if (!hab.classList.contains('hidden') && !overlayOpen() && !document.querySelector('body > section.pop:not([hidden])')) zzz(xy); }, // not over a sheet (28-5: nor 설정·꾸미기 코드·도움말, outside #habitat)
  onCam(s) { camBtns.hidden = RC201 ? s !== 'f' : !s; frontBtn.hidden = s !== 'f'; const o = $('overview'); o.textContent = s === 'w' ? $t('친구들 보기') : $t('전체 보기'); if (RC201) { o.hidden = !s; o.dataset.s = s; o.title = o.textContent; } }, // following: 정면 + 전체 보기; away from the start view: 전체 보기; at the whole board (inbox 63): 친구들 보기
  tag: (text, rec) => { play.tag(text, rec); snap.followed(); }, // ui/play.js: a baby's tag shows its growth; 26-4 사진 모드's 따라가기 shows who
  onTap: (...a) => { if (!snap.on()) play.onTap(...a); }, // 24-1 사진 모드: no hearts or bubbles (a tap still follows the animal)
  scene: e => VIEW.pv && e.night || play?.scene(e, snap.on()), // 13-2 놀이 장면 (ui/play.js); 195 B-8: no night scene from the 꾸미기 밤 미리보기
  duo: (a, b, kind) => play?.duo(a, b, kind), // 113 단짝 놀이
  onPropTap: uid => play.onPropTap(uid), onEdit: (ok, why) => play.onEdit(ok, why), onPaint: (c, b) => play.onPaint(c, b), onSweep: u => play.onSweep(u), // decorate mode (ui/decor.js)
  note: (k, n) => { if (!snap.on() && !VIEW.pv) G.note(k, n); }, // 23-2 도전 과제 (not while 사진 모드 can hold the night or the rain; 195 B-8 nor the 낮·밤 미리보기)
  onHome: (id, home) => G.setHome(id, home), // inbox 53 울타리 안 자리
  onCarry: rec => { G.flag('tip_carry'); if (!G.S.flags.carried) G.flag('carried'); play.onCarry(rec); }, // inbox 42 E: found it alone: no tip for it; 66-1 first_drag; 69-1 출생 기록
  onLetGo: rec => play.onLetGo(rec),
  onGuestMove: (id, x, z) => G.moveGuest(id, x, z), // 66-1: a 떠돌이 손님 carried somewhere
  cramped(again) { if (again || !G.S.flags.cramped) { G.flag('cramped'); toast($t('울타리 안이 너무 좁아요'), 2200, true); } }, // inbox 42 B: one put outside a fence closed too tight (once)
  train(hab, loop) { const k = 'train:' + hab; if (loop && !G.S.flags[k]) { G.flag(k); toast($t('고리가 닫혔어요! 태엽 기차가 달려요'), 2600, true); } return !!G.S.flags[k]; }, // 28-4: once closed, it runs (a broken track: back and forth)
};

placeFrom(() => cur ? ko(HAB[cur].name) : '지도'); // inbox 49: where the player was, for 문제 알리기 and an error's clues
const built = {}, lv = {}; // each habitat's scene is built the first time it is entered (and its models fetched then); lv: the 땅 넓히기 step it was built at
// 22-1: a build hands the board's own trees, bushes, rocks and flowers to the save the first time (and a 땅 넓히기 step's new ones)
const build = (id, opt) => { lv[id] = G.S.expand[id] || 0; return new Promise(r => setTimeout(r, 60)).then(code).then(h => h.startHabitat($('gl'), ui, id, G.withGuests(), { level: lv[id], ...opt }))
  .then(api => { if (api.natives) G.addNatives(id, api.natives.list, api.natives.rings);
    if (SEE?.hab === id && !SEE.laid) { SEE.laid = true; G.importLayout(id, SEE.d, api.decor.fitAll, api.decor.cellOk); } // 69-4: the sender's layout on this board
    return api; }); };
// inbox 61 A·B: a new player's first egg is cracked on the loading screen as soon as the nest's code is here (seconds on a slow
// phone). inbox 64-A: the board is built while the reveal card is read (built during the hatch, the hatch took 2.7 s longer);
// while it is, a small line under the card says so (body.building), not the loading screen's over the nest
const firstHere = id => code().then(() => new Promise(done => {
  const L = $('loading'), b = L.querySelector('.lfirst'), say = L.firstChild, off = () => document.body.classList.remove('building');
  document.body.classList.add('building');
  say.textContent = $t('첫 알이에요! 눌러서 부화해 보세요'); b.hidden = false; b.focus?.(); // 410: the fonts no longer here (405 (나)): they went with the tap and raced the friend's model (card 0.5 s later); nest.js asks for them once the card is up
  if (F170 && eggTap) setTimeout(() => b.onclick?.(), 300); // 170 A: tapped while it was coming: cracked as soon as it can be
  b.onclick = () => { b.onclick = null; b.hidden = true; eggTap = true; /* cracked: later taps say nothing */ say.textContent = ''; play.firstEgg(id, () => { say.textContent = $t('서식지 불러오는 중…'); done(); }, () => (built[id] ??= build(id)).then(off, off)); };
}), () => {});
// 170 A (?f170): the egg on the loading screen is the 바로 깨기 button too; tapped before its code is here, it says so and cracks when it can
let eggTap = F170 && !!window.__eggTap; // tapped on the start cover (index.html) before this code was here
if (F170) $('loading').addEventListener('click', e => { if (!e.target.closest('.lbar')) return; const L = $('loading'), b = L.querySelector('.lfirst');
  if (b && !b.hidden) return b.onclick?.(); if (!firstEgg(G.S) || eggTap) return; eggTap = true; L.firstChild.textContent = $t('알이 꿈틀거려요… 곧 부화해요'); });
// 214 (?rc200, docs/release-bundles.md): once, what changed for a save from before the flag (rules.js fromSave flags.mv214 { n }, saved
// till the card shows (229 E ①: closed before a habitat opened, it comes the next time); the next open has flags.s186; a new game is born with it). 203 D4's toast is its third line: the candy's ♥ (none, no line). Then 194's card
function moved(then) {
  const n = G.S.flags.mv214.n * BALANCE.candy.price, el = document.createElement('section'); G.flag('mv214', 0); // 0: rules.js fromSave drops it
  el.id = 'zoneCard'; el.className = 'intro pop lvup m214'; el.innerHTML = '<div><h2></h2><button data-close></button></div>';
  const box = el.firstChild, ok = box.lastChild; box.firstChild.textContent = $t('새 버전으로 바뀌었어요'); el.setAttribute('aria-label', box.firstChild.textContent);
  for (const t of [$t('동물·소품·♥는 모두 그대로 옮겼어요.'), $t('들꽃 도감은 없어졌어요. 이미 받은 보상은 그대로예요.'), n > 0 && $t('가지고 있던 사탕은 「크기 고정」으로 바뀌었어요. 사탕 값 ♥{0}{을/를} 돌려드렸어요.', n), $t('사탕으로 멈춰 둔 유체는 크기 고정이 켜진 채 그대로예요.')]) {
    if (!t) continue; const p = document.createElement('p'); p.className = 'sub'; p.textContent = t; box.insertBefore(p, ok); }
  ok.textContent = $t('알겠어요'); ok.onclick = () => { el.remove(); then(); firstDone(); }; // 돌아왔어요 waited for it (away; and for 194's card, if then() put it up)
  $('habitat').append(el); sfx('level');
}
let late = null; // 440: a window still on its way (its code loading on a slow phone: opening() below); a habitat entered drops it
async function enter(id) {
  late = null;
  // 257 B: a habitat still to load comes in at once under its cover (#loading, style.css): no .6 s map fade and no 토이브룩 (boot) fade, which stall under the load and let the map labels show through (under 170 the cover is the same still)
  const now = !built[id] && !hab.classList.contains('now'); if (now) { world.classList.add('now'); hab.classList.add('now'); $('boot')?.remove(); }
  cur = id; world.classList.add('hidden'); hab.classList.remove('hidden');
  if (now) { void hab.offsetWidth; world.classList.remove('now'); hab.classList.remove('now'); } hab.setAttribute('aria-label', HAB[id].name + $t(' 서식지 3D'));
  $('habName').querySelector('b').textContent = HAB[id].short ?? HAB[id].name; // 14-3: the chip's room (375 wide) fits two letters
  loadBar(true, !!play); if (F170) bootOff(); if (G.S.flags.lastHab !== id) G.flag('lastHab', id);
  if (!SEE) track('habitat_open', { habitat: ko(HAB[id].name) }, 'open:' + id); // inbox 41 A: a day each
  if (firstEgg(G.S) && !built[id]) await firstHere(id); // inbox 61 A·B
  try { api = await (built[id] ??= build(id)); }
  catch (e) { console.warn('enter', id, e); // 26-1: offline, and this habitat's files were never fetched (or the network dropped): back to the map, try again later
    delete built[id]; loadBar(false); if (cur === id) $('back').click(); firstDone(); toast($t('인터넷에 연결되면 열 수 있어요'), 2600); return false;
  }
  // 27-2: the animals and props come out in attach; their shaders are made behind the curtain (the first frame after it froze 2.6 s in Chrome, 3.3 s in WebKit)
  api.setActive(true); play.attach(api, id);
  if (G.S.refit?.includes(id)) G.refit(id, api.decor.refit(G.S.props)); // inbox 42 A: the board grew (rules.js to11): what no longer fits moves
  if (!SEE) artPlace(id); // 17-2: the 작품 made while away, on this board's empty ground
  await api.warm().catch(() => {}); loadBar(false); const n194 = () => { if (G.S.note194 && spotMode(id) && !SEE && cur === id) note194(); }; if (S186 && G.S.flags.mv214 && !SEE && cur === id) moved(n194); else { n194(); firstDone(); } if (id === 'yard') yard281(); idle(mapUp); return true; // 194 0-5 // 168: shaders made ahead or not, the curtain lifts (style.css hides the buttons while it shows); 202: these two were inside the comment since 168
}
const mapUi = initWorldMap(world, { enter, opening: p => opening(p) }); // 440: the 「나의 뜰」 sheet's code comes late
G.on(ev => { if (ev.some(e => e.type === 'unlock' || e.type === 'reset')) mapUi.refresh(); });
// 21-3b 땅 넓히기 (or a new game: back to the first board): a built habitat is built again at its step. On screen, a cloud
// covers the change; the new board starts from the old view and glides out while the mist on the bought band draws back.
const veil = $('veil'), fade = on => new Promise(r => { veil.hidden = false; requestAnimationFrame(() => { veil.classList.toggle('on', on); setTimeout(() => { veil.hidden = !on; r(); }, 450); }); });
const rebuild = (id, ex) => { // ex: the 땅 넓히기 that asks for it (the mist draws back), none: built again as it is
  const reveal = !!ex, prev = built[id];
  built[id] = (async () => {
    const old = await prev, shown = cur === id;
    if (shown) { veil.firstChild.textContent = reveal ? $t('땅을 넓히는 중…') : $t('다시 짓는 중…'); await fade(true); } // a slow phone can take a few seconds
    const pose = old.pose(); old.setActive(false); // the layouts are shared: the old board must be still while the new one is laid out
    const next = await build(id, { pose, reveal }); old.dispose();
    if (cur === id) { api = next; next.setActive(true); play.attach(next, id); if (ex && ZONES[id]?.[ex.level - 1]) next.showZone(ex.level); /* 243: the yard has no strips (ZONES.yard []), showZone threw 'side' */ } else next.setActive(false); // 28-1: the camera to the new zone, animals run there
    if (shown) { if (cur === id) await next.warm().catch(() => {}); fade(false); } // 393 ②: its first frame waits for its shaders (habitat.js linking): drawn before the cloud goes, as when entering
    if (ex) next.revealed.then(() => zoneCard(id, ex.level, ex.free)); // inbox 17: once the mist is gone
    return next;
  })();
};
// 194 0-5 (?s186, decor-redesign.md 9-1): once, after the move to 꾸미기 자리 (rules.js to194, S.note194 { n on spots, m into storage }):
// where the props went, and the ways to the spots (꾸미기) and to 나의 뜰 (its 「예전 배치 불러오기」)
function note194() {
  const n = G.S.note194, yd = unlockInfo(G.S, 'yard').open, el = document.createElement('section'); G.seen194(); el.id = 'zoneCard'; el.className = 'intro pop lvup n194'; el.setAttribute('aria-label', $t('꾸미기 자리'));
  el.innerHTML = $t('<div><h2>놓을 자리가 정해졌어요</h2><p class="sub"></p><div class="nbtns"><button class="sb" data-close>닫기</button><button class="sb" data-yard>나의 뜰로</button><button class="go" data-spots>꾸미기 자리</button></div></div>');
  el.querySelector('.sub').textContent = $t('남은 소품은 보관함에 있어요 · 자리에 {0}개, 보관함에 {1}개', n.n, n.m) + (yd ? $t(' · 나의 뜰의 「예전 배치 불러오기」로 그 모양대로 놓을 수 있어요') : '');
  if (!yd) el.querySelector('[data-yard]').remove();
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; el.remove(); firstDone(); // 214: 돌아왔어요 waited for it
    if (b.dataset.spots != null) $('decorBtn').click(); else if (b.dataset.yard != null) { $('back').click(); enter('yard'); } };
  $('habitat').append(el); sfx('level');
}
// 281 ②: the empty yard (nothing placed, no one staying), once a load, no other card up: 「뜰 꾸미기 시작」. 놓기 puts
// 숲속 오두막 맛보기 (series.js cabTaste: given now if not yet) out of the yard's storage near the middle, then opens 꾸미기;
// none of it left (sold, or the build without it): 꾸미기 only. Again from 돌아왔어요 closing (it was up when the yard opened)
let yd281 = false;
function yard281() {
  if (yd281 || SEE || cur !== 'yard' || !G.yardEmpty() || !ret.hidden || !intro.hidden || !news.hidden || $('zoneCard')) return;
  yd281 = true; const el = document.createElement('section'); el.id = 'zoneCard'; el.className = 'intro pop lvup y281'; el.setAttribute('aria-label', $t('뜰 꾸미기 시작'));
  el.innerHTML = '<div><h2></h2><p class="sub"></p><div class="nbtns"><button class="sb" data-close></button><button class="go" data-go></button></div></div>';
  el.querySelector('h2').textContent = $t('뜰 꾸미기 시작'); el.querySelector('.sub').textContent = $t('아직 빈 뜰이에요. 통나무 의자와 울타리부터 놓아 볼까요?');
  el.querySelector('[data-close]').textContent = $t('나중에'); el.querySelector('[data-go]').textContent = $t('놓기');
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; el.remove(); if (b.dataset.go == null) return;
    if (cur === 'yard' && api) { G.cabTaste(); const at = [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2], [3, 2], [-3, 2], [3, -2], [-3, -2]], put = [];
      for (const id of CAB_TASTE) { const p = G.S.props.find(p => p.prop === id && p.hab === 'yard' && !p.placed && !put.some(q => q.uid === p.uid)); if (!p) continue;
        const s = at.find(([x, z]) => api.decor.fitAll([...put, { prop: id, x, z, rot: 0 }]).every(Boolean)); if (s) put.push({ uid: p.uid, prop: id, x: s[0], z: s[1], rot: 0 }); }
      for (const p of put) G.placeProp(p.uid, p.x, p.z, p.rot);
      $('decorBtn').click(); if (put.length) api.near281(put.reduce((a, p) => a + p.x, 0) / put.length, put.reduce((a, p) => a + p.z, 0) / put.length); return; } // 294: 꾸미기 opens as before, and the camera (which it sent to the decor view) glides to the placed props instead
    $('decorBtn').click(); };
  $('habitat').append(el); sfx('level');
}
// 28-1: 「새 구역: 과수원」 and what one can see there, in a line (ZONES)
function zoneCard(id, L, free) {
  const z = ZONES[id]?.[L - 1], el = document.createElement('section'); el.id = 'zoneCard'; el.className = 'intro pop lvup'; el.setAttribute('aria-label', $t('새 구역'));
  el.innerHTML = $t('<div><h2>새 구역: {0}</h2><p class="sub">{1}</p><p class="sub">땅 넓히기 {2}단계 · {3}</p><button data-close>좋아요</button></div>', z.name, z143on(z.id) && z.line143 || z.line, L, free ? $t('컬렉션 보상으로 무료') : `♥-${BALANCE.expand.price[L - 1]}`);
  el.querySelector('[data-close]').onclick = () => el.remove(); $('habitat').append(el); sfx('level');
}
G.on(ev => {
  if (!ev.some(e => e.type === 'expand' || e.type === 'reset')) return;
  for (const id of Object.keys(built)) if (lv[id] !== (G.S.expand[id] || 0)) rebuild(id, ev.find(e => e.type === 'expand' && e.habitat === id));
});
// 26-3 그래픽 품질 changed: the habitat on screen is built again now (under the cloud), the others when next entered
const redo = id => { if (id === cur) rebuild(id); else if (built[id]) { const p = built[id]; delete built[id]; p.then(a => a.dispose(), () => {}); } }, regfx = () => Object.keys(built).forEach(redo);
// <y360>
// 360 (?y360) 나의 뜰 테마 랜드마크: what stands behind the yard's land (habitat/yard360.js asks site; a tap on it opens 꾸미기 「테마」).
// A theme picked or a landmark stood: the yard built again (the fence's gap moves with the gate), 꾸미기 closed over the old board
// and opened again on the new one. A stage up: a note (design 4.4); a b3 one given: a second
import { Y360, LMS } from './game/data.js';
if (Y360) { ui.y360 = { site: G.site360, tap: () => import('./ui/decor.js').then(D => D.decorTab('theme')) };
  G.on(ev => { const nm = id => LMS.find(l => l.id === id)?.name ?? '';
    if (ev.some(e => e.type === 'yd360') && cur !== 'yard') redo('yard'); // 361: another yard picked on the map: the old board goes now, enter builds the new
    else if (ev.some(e => e.type === 'yd360')) import('./ui/decor.js').then(D => { const on = !$('decor').hidden; D.closeDecor(); if (ev.some(e => e.go)) built.yard?.then(o => { o.pose = () => null; }, () => {}); /* 361: another yard starts at its own view, not this one's camera (its bounds differ) */ redo('yard'); if (on) built.yard?.then(() => D.decorTab('theme'), () => {}); });
    for (const e of ev) if (e.type === 'lm360') { sfx('level'); toast($t('{0}{이/가} {1}단계가 됐어요', nm(e.id), e.to), 2600, true);
      if (e.got.length) setTimeout(() => toast($t('새 랜드마크: {0} · 꾸미기 「테마」의 바꿔 세우기에서 골라요', e.got.map(nm).join(', ')), 3200, true), 2800); } }); }
// </y360>
// inbox 53: no new GL context either (the GPU gone for the page): a short note and a reload (the save is kept on every change)
const glFail = e => { console.warn('rebuild', e); if ($('glFail')) return; const el = document.createElement('section'); el.id = 'glFail'; el.className = 'intro pop'; el.setAttribute('aria-label', $t('다시 불러오기'));
  el.innerHTML = $t('<div><h2>화면을 다시 그리지 못했어요</h2><p>모은 동물과 꾸미기는 저장돼 있어요.</p><button>다시 불러오기</button></div>'); el.querySelector('button').onclick = () => location.reload(); $('stage').append(el); };
const level = initLevel(() => api); level.events(offline); // 23-1 정원사 레벨
const snap = initPhoto(() => api, () => cur); // 24-1 사진 모드
initSky(() => api, () => cur);
$('back').onclick = () => { mapUp(); snap.leave(); hab.classList.add('hidden'); world.classList.remove('hidden'); api?.unfollow(); api?.setActive(false); api = cur = null; play?.leave(); }; // inbox 154 B: leaving a habitat stops 보는 중 (its tag goes)

// 74: one button (the habitat's name, ‹) back to the world map; the map moves between habitats
$('habName').onclick = () => $('back').click();
// <y360>
// 361 (design 5.3): in the yard the name chip opens the 「나의 뜰」 sheet (another yard, or 지도로: the map as the chip did)
if (Y360 && !SEE) $('habName').onclick = () => cur === 'yard' ? opening(import('./ui/yard360.js').then(U => () => U.yards(null, () => $('back').click()))) : $('back').click(); // 440: as the map's spot (opening)
// </y360>
if (SEE) { // 69-4: only the sender's habitat; back (‹, Esc, the phone's back) is 「내 정원으로」. Taps follow a friend, nothing more
  $('back').onclick = () => location.replace(location.pathname + location.search); seeBar(SEE);
  Object.assign(ui, { onTap() {}, onCarry() {}, scene() {}, note() {}, cramped() {}, onDig: () => null, onPile: () => 0, onHome() {}, onGuestMove() {}, onArt() {}, onWalk() {}, onWild() {} });
}

// inbox 20 C9: Esc (PC) and the phone's back button close the window on top first, then leave the habitat for the map.
// One history entry stands for "there is something to close" (a window, or a habitat on screen); back uses it up.
const leaveHab = () => { if (!cur) return false; $('back').click(); return true; };
// 440: one back (Esc) also drops a window still on its way (opening): it never comes up
const backOne = () => closeTop() || (late ? (late = null, true) : leaveHab());
addEventListener('keydown', e => { if (e.key === 'Escape' && !e.repeat && backOne()) setTimeout(guard, 50); }); // 440 검수 1: a dropped opening leaves no entry behind
let skipPop = false; // 174 앱인토스: no history entries at all (the checklist bars history tricks); src/toss.js takes the phone's back (backEvent)
const guard = () => { if (TOSS) return;
  const deep = !!cur || !!topWindow() || !!late;
  if (deep && !history.state?.th) history.pushState({ th: 1 }, '');
  else if (!deep && history.state?.th && !skipPop) { skipPop = true; history.back(); } // 26-8: one back at a time (back is async; two events in a row asked twice → off the page)
};
addEventListener('popstate', () => { if (TOSS) return; if (skipPop) { skipPop = false; return guard(); } backOne(); setTimeout(guard, 50); }); // 440: a window that opened while that back was on its way gets its entry
document.addEventListener('click', () => setTimeout(guard, 50), true);
G.on(() => guard());
// 440: a window opened from a tap whose code is still loading (p: its code, then the function that opens it) holds its history entry from the tap,
// not from when it shows (the click's 50 ms guard came before it on a slow phone: the phone's back left the page). A back before it shows drops it
const opening = p => { const t = late = {}; guard(); return p.then(f => { if (late === t) { late = null; f(); } }, e => { if (late === t) late = null; console.warn('opening', e); }).finally(guard); }; // 검수 2: only its code not coming is quiet (the window's own error still reported)
// 440: a window that opens late (its code still loading on a slow phone: 나의 뜰 sheet; a timer) came after the click's 50 ms guard: no entry,
// the phone's back left the page. Any window that shows gets its entry (push only: with an entry there, nothing to do; taking it back stays with guard above)
if (!TOSS) new MutationObserver(() => { if (!history.state?.th) guard(); }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'class', 'data-lock'] });

// 20-1 open beta: the intro card once (flags.betaIntro); the feedback form with the game's state filled in (no personal
// data: the version, where the player is, how many animals are out there, or how many in all on the map); the rating mark once rated
const intro = $('intro'), fb = $('feedback'), rating = $('rating');
// inbox 43: once per version on this device, also kept in the prefs (apart from the save and its tab lock); 설정 › 정보 shows it again
intro.hidden = !!G.S.flags.betaIntro || PREFS.introAt === VERSION;
if (intro.hidden && !G.S.flags.betaIntro) { G.flag('betaIntro'); G.flag('news', VERSION); }
const fontsGo = () => dispatchEvent(new Event('toy:fonts')); // 405 (나): index.html fetches the web fonts (ui2611 · hand) on this, once — a new player's start card and egg stay in the system font (on Toss 4G the fonts, ~470 KB, slowed the egg 3 s), a player back gets them at once
dispatchEvent(new Event('toy:first')); if (!fresh) fontsGo(); else setTimeout(fontsGo, 30000); /* 405: never left without them */ // 381 ①: the first screen is decided (the start card or the habitat loading) — index.html starts the ui2611 fonts (and plan 2's hand font) now, not with the page load (they slowed the last modules on 4G)
// 26-8 새 소식: once after VERSION changes (flags.news = the version last shown); a new player gets the intro card instead. 설정 › 다시 보기
// 76: a player back gets it as one line of 돌아왔어요 (the whole card on a tap), not a card of its own
const news = $('news'); news.querySelector('[data-ver]').textContent = VERSION;
// 410 ⓑ: the 별빛 축제 line (data-fest; app · Toss builds drop it): the preview before 12-15, 「축제 중」 till 01-05, none from 01-06 (KST, data.js festNews)
const festLi = news.querySelector('li[data-fest]'), festPre = festLi?.querySelector('span').textContent;
// returns the line's words for the 돌아왔어요 card; in the list it hides while live if event.js's data-ev row already says the festival (410 검토: no twice)
const festNews = () => { if (!festLi) return ''; const p = festAt(G.now()), t = p === 'live' ? $t('겨울 별빛 축제 중이에요: 1월 5일까지, 불씨를 모아 석등을 쌓고 밤하늘에 풍등을 띄워요') : p ? festPre : '';
  festLi.querySelector('span').textContent = t || festPre; festLi.hidden = !p || p === 'live' && !!news.querySelector('li[data-ev]'); return t; };
const openNews = () => { festNews(); news.hidden = false; };
let newsDue = intro.hidden && G.S.flags.news !== VERSION;
const calm214 = () => intro.hidden && news.hidden && !(S186 && G.S.flags.mv214 && cur) && !document.querySelector('#zoneCard:is(.m214,.n194)'); // 214: 돌아왔어요 also waits for the move's card (it came up over it) while a habitat is open to show it or it is up, then for 194's (enter calls firstDone when neither came)
const firstDone = () => { if (retWait && calm214()) { retWait = false; showRet(); } }; // 자리 비운 사이 waits for these
fb.hidden = FEEDBACK_URL === 'TODO';
const fbUrl = () => { const n = cur ? outIn(G.S, cur).length : G.S.animals.length; // out in this habitat (not stored), or all
  return `${FEEDBACK_URL}?usp=pp_url&${FEEDBACK_FIELD}=${encodeURIComponent(`ver=${VERSION} habitat=${cur || 'map'} animals=${n}`)}`; };
fb.onclick = () => { fb.href = fbUrl(); }; // the href is set at the tap, before the link opens (inbox 20: on the world map; in a habitat a 설정 row)
if (!SEE) setTimeout(() => import('./ui/rate.js').then(m => m.initRate(FEEDBACK_URL === 'TODO' ? null : fbUrl)).catch(() => {}), 60e3); // inbox 61 C (3 minutes at the soonest)
if (RATING.mark || RATING.number) {
  const img = rating.querySelector('img'); img.hidden = !RATING.mark; if (RATING.mark) img.src = RATING.mark;
  rating.querySelector('span').textContent = RATING.number; rating.hidden = false;
}

// inbox 20 C1: back after a while (the game was closed, or the tab hidden 10+ minutes): what happened; a line goes there.
// inbox 58: one card on a day back, 돌아왔어요: today's 출석 (받기 right there; closing takes it too), the eggs laid, the friends grown
// (baby → adult, small: their own card then has nothing to show), the eggs done in the slots. The news comes first (firstDone).
const ret = $('ret');
let retWait = false, retEggs = {}, retGrown = [];
const retAttend = () => G.attendDue() && G.S.attend.n > 0; // a new player's first slot: the 출석부 card in the habitat, as before
const retHome = () => cur || G.S.flags.lastHab || HABITATS[0].id;
function away(eggs) { // eggs: { habitat id: eggs laid meanwhile }
  retEggs = eggs;
  if (G.S.flags.q283 === 1) { if (calm214()) showRet(); else retWait = true; return; } // 292: the one line is owed: the card comes up even with nothing else
  if (!Object.values(eggs).some(Boolean) && !G.S.animals.some(a => a.card || a.pending) && !retAttend() && !G.S.cards.some(c => c.new) && !mythDue() && !mythNightDue() && !retSky() && !newsDue && !artDue(retHome()).length && !wildNews(G.S)) return; // nothing new: no card
  if (calm214()) showRet(); else retWait = true;
}
function showRet() {
  // 292 (283 c): 「페이퍼 퀼링이 호일 풍선으로 새로 만들어졌어요」, once, to a save that held one (rules.js flags.q283 1; 2 from here).
  // The card as it would be (or an empty one), then this row at its top, its words through textContent; no 「›」 (it goes nowhere,
  // a tap only closes the card), and 「가지고 있던 동물도…」 only to one who still has one (not to one who has it in the codex only)
  if (G.S.flags.q283 === 1) { G.flag('q283', 2); showRet();
    if (ret.hidden) ret.innerHTML = $t('<div><h2>돌아왔어요</h2><ul>{0}</ul>\n<div class="nbtns"><button class="go" data-close>확인</button></div></div>', '');
    const li = document.createElement('li'), b = li.appendChild(document.createElement('button')), i = b.appendChild(document.createElement('i')), s = b.appendChild(document.createElement('span'));
    b.dataset.go = 'q283'; i.setAttribute('aria-hidden', 'true'); i.textContent = '🎁'; s.textContent = $t('페이퍼 퀼링이 호일 풍선으로 새로 만들어졌어요');
    if (G.S.animals.some(a => a.variant === 'quilling')) s.appendChild(document.createElement('small')).textContent = $t('가지고 있던 동물도 새 모습이에요');
    ret.querySelector('ul').prepend(li); ret.hidden = false; return; }
  const eggs = retEggs, now = G.now(), ready = G.S.slots.filter(s => s && now >= s.end).length, grown = G.S.animals.filter(a => a.card), pend = G.S.animals.filter(a => a.pending).length, att = retAttend() && todayRow();
  const n = Object.values(eggs).reduce((a, b) => a + b, 0), most = Object.keys(eggs).sort((a, b) => eggs[b] - eggs[a])[0];
  const back = G.S.cards.filter(c => c.new), names = [...new Set(back.map(c => esc(c.nm)))]; // 13-1: postcards not seen, at the top (137 A: escaped, they go into ret.innerHTML)
  const mn = mythNightDue(); // 167 C: 「부를 수 있음」 since the day, night now and not here at dusk: the top row
  const myth = mythDue(); // 14-1: it came to the altar while away: the top row (its coming seen from there, 다시 보기)
  const sk = retSky(); // 16-2: last night's sky not seen (망원경으로 다시 보기)
  const ar = artRow(retHome()); // 17-2 「밤사이 먹보 양 몽실이가 작품을 만들었어요」 (after the 출석, before the rest)
  const wn = wildNews(G.S), wr = wn && ['🌼', wn.text, wn.sub, 'wild']; // 17-3: one row, the most interesting change (a tap: the camera there)
  if (!n && !grown.length && !pend && !att && !back.length && !myth && !mn && !sk && !newsDue && !ar && !wr) return;
  const top = newsDue && (news.querySelector('li[data-top] span') || news.querySelector('li:not([data-upd]) span'))?.textContent; // 76: this version's line (data-top), on one line (137 A: escaped where it goes in, below)
  const full = Object.keys(eggs).filter(h => G.S.nests[h].eggs.length >= BALANCE.nest.max); // 27-7c: 「알 3개」 with 20 in the nest: say it is full (no more come)
  const d2 = att && att[2], wk = att && weekOn(); // 93-1: the second day's legendary egg, the card's top row (a tap: into the nest, then the nest)
  const rows = [mn && ['🌙', esc(mythNightText(mn)), $t('가 보기'), 'mnight'], d2 && ['🥚', $t('이틀째 선물 · 전설 알이 왔어요'), $t('누르면 둥지로 · 기다림 없이 바로 부화해요'), 'd2'], myth && ['🔥', $t('밤사이 제단에 불갈기 천리마가 내려왔어요'), $t('다시 보기'), 'myth'], sk && ['🌌', sk.text, $t('다시 보기'), 'sky'], back.length && ['🐾', $t('산책에서 돌아왔어요'), $t('{0}{1} · 엽서 {2}장 보기', names.slice(0, 2).join(SEP), names.length > 2 ? $t(' 외 {0}', names.length - 2) : '', back.length), 'cards'], !d2 && att && ['📅', wk ? $t('첫 주 선물 {0}일째', att[0]) : $t('{0}일째 출석 · {1}주차', att[0], att[3]), att[1], 'attend'], ar, wr, n && ['🥚', $t('알 {0}개', n), `${Object.keys(eggs).map(h => HAB[h].name).join('·')} ${full.length === Object.keys(eggs).length ? $t('둥지가 가득 찼어요') : $t('둥지에 생겼어요{0}', full.length ? $t(' · {0} 가득', full.map(h => HAB[h].name).join('·')) : '')}`, 'eggs'],
    grown.length && ['🌱', $t('다 자란 동물 {0}', grown.length), $t('보러 가요'), 'grown'], ready && ['✨', $t('부화 끝난 알 {0}', ready), $t('부화하러 가요'), 'ready'],
    pend && ['🐣', $t('아직 안 데려간 동물 {0}', pend), $t('결과 카드 보기'), 'pend']].filter(Boolean); // 355: hatched, its card closed unanswered (a.pending, rules.js): the nest opens on that card (nest.js resume); fixed words and a count only
  const today = G.dayOf(now); // inbox 21: the backup reminder, at most once a day
  if (BK.due(now) && G.S.flags.backupNag !== today) { rows.push(['💾', $t('백업해 두면 기기를 바꿔도 이어서 할 수 있어요'), $t('설정 › 내 저장 백업'), 'backup']); G.flag('backupNag', today); }
  const fest = newsDue && festNews(); // 405 ①: the 별빛 축제 preview (web only, build-web FEST_ON) its own row, under this version's
  if (top) rows.push(['📰', $t('새 소식 {0}', VERSION), esc(top), 'news']); // 133: last (405 ①: with the festival row under it). Opened on the older build, the new one reloads in (offline.js fresh) and this row is the only new one: the rows above stay put
  if (fest) rows.push(['<i class="fic f-lantern"></i>', $t('겨울 별빛 축제'), esc(fest), 'news']);
  ret.innerHTML = $t('<div><h2>돌아왔어요</h2><ul>{0}</ul>\n<div class="nbtns"><button class="go" data-close>확인</button></div></div>', rows.map(([i, t, sub, k]) => `<li><button data-go="${k}"${k === 'attend' ? ' class="take"' : ''}><i aria-hidden="true">${i}</i><span>${t}<small>${sub}</small></span>${k === 'attend' ? `<em class="tk">${$t('받기')}</em>` : ''}</button>${
    (k === 'attend' || k === 'd2') && wk ? weekCells() : k === 'grown' ? `<p class="minis">${grown.slice(0, 3).map(() => $t('<span><img class="b" alt="유체"><b>→</b><img alt="성체"></span>')).join('')}${grown.length > 3 ? `<b>${$t(' 외 {0}', grown.length - 3).trim()}</b>` : ''}</p>` : ''}</li>`).join(''));
  ret.dataset.wild = wn ? JSON.stringify([wn.hab, wn.at]) : ''; if (wn) G.wildSeen();
  ret.dataset.eggs = most || ''; ret.dataset.grown = grown[0] ? habitatOf(grown[0]) : ''; retGrown = grown.map(a => a.id);
  // <y360>
  if (Y360 && !HAB[ret.dataset.grown]) ret.dataset.grown = ''; // 361: one grown in another yard ('yard2'...: no habitat on screen): the map
  // </y360>
  if (grown.length) code().then(() => import('./ui/thumbs.js')).then(({ figureThumb: f }) => ret.querySelectorAll('.minis > span').forEach((p, i) => { const a = grown[i], [b, c] = p.querySelectorAll('img');
    f(a.species, a.variant, a.color, a.acc, 'baby').then(u => { b.src = u; }, () => {}); f(a.species, a.variant, a.color, a.acc, 'adult').then(u => { c.src = u; }, () => {}); })).catch(() => {}); // offline: the row without them
  ret.hidden = false; if (myth) G.mythShown(); if (mn) { ret.dataset.mn = mn.id; mythNightTold(); } if (sk) retShown(sk.n); if (newsDue) { newsDue = false; G.flag('news', VERSION); }
}
ret.onclick = async e => {
  const b = e.target.closest('button'), d = b?.dataset; if (!d) return;
  if (d.go === 'attend') { const t = takeToday(retHome()), r = b.getBoundingClientRect(); b.disabled = true; b.querySelector('small').textContent = !t ? $t('받았어요') : t.endsWith($t('받았어요')) ? t : $t('받았어요 · {0}', t); // 102: a full nest's line says it itself
    for (let i = 0; i < 3; i++) setTimeout(() => heart(r.right - 30 + (i - 1) * 14, r.top + r.height / 2), i * 120); return; } // 76: no window; ♥ pops right there
  ret.hidden = true;
  if (retAttend()) { const t = takeToday(retHome()); if (t) toast($t('오늘 출석 · {0}', t), 2600); }
  const first = retGrown[0]; if (retGrown.length) { G.grownSeen(retGrown); retGrown = []; }
  if (d.go == null || d.go === 'q283') { if (cur === 'yard') setTimeout(yard281); return; } // 281 ②: closed on the yard (a row that goes elsewhere: no card); 292: the q283 row is only read: the card closes
  if (d.go === 'd2') { ret.dataset.eggs = Object.keys(G.S.nests).find(h => G.S.nests[h].eggs.some(e => e.now)) || ''; d.go = 'eggs'; } // taken above (retAttend)
  if (d.go === 'backup') return BK.open();
  if (d.go === 'news') { openNews(); return; }
  if (d.go === 'mnight') return mythGo(ret.dataset.mn, 'win'); // 167 C: to its habitat, its window
  const home = retHome(), to = { eggs: ret.dataset.eggs || home, ready: home, pend: home, grown: ret.dataset.grown || home, cards: home, myth: 'meadow', sky: 'meadow', art: home, wild: JSON.parse(ret.dataset.wild || '[]')[0] || home }[d.go];
  // the 3D comes in under a cloud, at once: no map in between (it showed for seconds on a phone the first time); the loading bar says the rest
  const far = cur !== to; if (far) { veil.firstChild.textContent = ''; veil.hidden = false; veil.classList.add('on'); world.classList.add('now'); hab.classList.add('now'); }
  const ok = await nav.go(to, d.go === 'grown' ? first : undefined) !== false;
  if (ok && d.go === 'cards') (await import('./ui/stroll.js')).openCards();
  else if (ok && d.go === 'myth') mythCut();
  else if (ok && d.go === 'sky') retGo();
  else if (ok && d.go === 'art') artOpen(to); // 17-2: the camera to each, its choice
  else if (ok && d.go === 'wild') { const [i, j] = (JSON.parse(ret.dataset.wild)[1] ?? '0,0').split(',').map(Number); api?.artView(i + 0.5, j + 0.5); } // 17-3: the camera on it
  else if (ok && d.go !== 'grown') play.openNest();
  if (far) { world.classList.remove('now'); hab.classList.remove('now'); fade(false); }
};
addEventListener('toss:ad', e => api?.setActive(!e.detail?.on)); // 184 ⑤ src/toss.js: the habitat still while an interstitial plays (ADI184)
let hiddenAt = null;
const eggsNow = () => Object.fromEntries(Object.entries(G.S.nests).map(([h, x]) => [h, x.eggs.length]));
addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = { t: Date.now(), eggs: eggsNow() }; return; }
  if (!hiddenAt || Date.now() - hiddenAt.t < 10 * 60000) return;
  const was = hiddenAt.eggs, eggs = {}; hiddenAt = null;
  for (const [h, n] of Object.entries(eggsNow())) if (n > (was[h] || 0)) eggs[h] = n - (was[h] || 0);
  if (ret.hidden) away(eggs);
});
$('introStart').onclick = () => { intro.hidden = true; G.flag('betaIntro'); G.flag('news', VERSION); PREFS.introAt = VERSION; savePrefs(); firstDone();
  if (!cur && firstEgg(G.S)) nav.go(HABITATS[0].id); }; // inbox 61 B: a new player, straight to the first egg (no map tap)
news.querySelector('[data-close]').onclick = () => { news.hidden = true; G.flag('news', VERSION); firstDone(); };
if (FEST && !SEE) import('./ui/fest.js').then(m => m.initFest(() => cur, () => api, nav)); // 238 E2 (?fest; not in the build)
if (G190 && !SEE) import('./ui/series.js').then(m => m.useCam(() => cur && api ? [cur, ...api.camAt()] : null)); // 199 B-11 시리즈 · 의뢰 (?g190 only); 208 A: where the camera looks, for the request's 채움 / 모자람
if (F170 && !SEE) import('./ui/first170.js'); // 170 C·D: the first day's one line and its end card
let tut = null; if (TUT181 && !SEE) import('./ui/tut181.js').then(m => { tut = m; m.initTut(() => cur, () => api); }); // 182 ②: the 181 tutorial on the 170 flow (F170 is on with it)
if (!SEE) { initAttend(() => cur); initMail(nav, () => cur); /* 405 (397) */ initEvent(() => cur, () => api, nav); initMyth(() => cur, () => api, nav); initVisit(nav); initArt({ api: () => api, cur: () => cur, back: () => { if (ret.hidden) away({}); } }); }
if (backTo) nav.go(backTo);
if (!SEE) { const eggs = {}; for (const e of offline) if (e.type === 'egg') eggs[e.habitat] = (eggs[e.habitat] || 0) + 1;
  // 227 B: a page a worker served (a player back) may be an older build with a newer one on its way: offline.js first, and
  // 돌아왔어요 only once this page stays on this build (else it reloads into the newer one, which shows it, once, in its own words)
  let told = false; const st = () => { if (!told) { told = true; away(eggs); } }; // once (227 B review: a throw after stay is no second card)
  if (OFFLINE && self.swAt) import('./ui/offline.js').then(m => m.initOffline(() => touched, st)).catch(st); else st(); }

// 21-1 설정: choices kept in this browser apart from the save (config.js PREFS); the habitat reads them every frame
const PREF_ROWS = [['lang', $t('언어'), Object.entries(LANGS)], // 119: each language in its own name; a change reloads
  ['time', $t('시간'), [['real', $t('실제 시간')], ['day', $t('항상 낮')]]], ['weather', $t('날씨 효과'), [[true, $t('켜기')], [false, $t('끄기')]]], // 21-2: 끄기 = always clear (for slow phones)
  ['mute', $t('소리'), [[false, $t('켜기')], [true, $t('모두 끄기')]]], ['toy', $t('장난감 소리'), [[true, $t('켜기')], [false, $t('끄기')]]]]; // 26-2; 260 C
const VOLS = [['vAll', $t('전체')], ['vAmb', $t('배경 소리')], ['vFx', $t('효과음')], ['vToy', $t('장난감 소리 크기')]];
// 26-3: after the sound. 움직임 줄이기 shows the device's choice until one is picked; 진동 only where the browser can (Android)
const PC = matchMedia('(pointer:fine)').matches; // 74: 책상 모드 is for a desk
const LOOK_ROWS = [['gfx', $t('그래픽 품질'), [['low', $t('낮음')], ['mid', $t('보통')], ['high', $t('높음')]]], ['saver', $t('배터리 절약'), [[false, $t('끄기')], [true, $t('켜기')]]], ['smooth', $t('부드럽게(120)'), [[false, $t('끄기')], [true, $t('켜기')]]], // 212 C P2
  ...PC ? [['deskSound', $t('책상 모드 소리'), [[false, $t('끄기')], [true, $t('배경 소리만')]]], ...navigator.wakeLock ? [['deskWake', $t('책상 모드 화면 켜 두기'), [[true, $t('켜기')], [false, $t('끄기')]]]] : []] : [], // 16-3; 74: PC only
  ['font', $t('글자 크기'), [['s', $t('작게')], ['m', $t('보통')], ['l', $t('크게')]]], ['calm', $t('움직임 줄이기'), [[false, $t('끄기')], [true, $t('켜기')]]], ['signs', $t('구역 팻말 보이기'), [[true, $t('켜기')], [false, $t('끄기')]]],
  // 74: 성격·단짝 and 단짝 하트 끈 rows hidden (they stay on; flags.palOff and PREFS.palLine as saved)
  ...navigator.vibrate && matchMedia('(pointer:coarse)').matches ? [['buzz', $t('진동'), [[false, $t('끄기')], [true, $t('켜기')]]]] : [],
  ['art', $t('동물 작품 만들기'), [[true, $t('켜기')], [false, $t('끄기')]]], // 17-2 (flags.artOff: kept in the save)
  ['wild', $t('정원이 자라요'), [[true, $t('켜기')], [false, $t('끄기')]]], // 17-3 (flags.wildOff: kept in the save; 끄기: nothing grows, none drawn)
  ['stats', $t('이용 통계 보내기'), [[true, $t('켜기')], [false, $t('끄기')]]]]; // inbox 41 A (src/ui/stats.js)
const segRow = ([k, name, opts]) => { const now = k === 'lang' ? LANG : k === 'calm' ? calm() : k === 'pal' ? !G.S.flags.palOff : k === 'art' ? !G.S.flags.artOff : k === 'wild' ? !G.S.flags.wildOff : PREFS[k];
  return `<div class="row"><b>${name}</b><div class="seg">${opts.map(([v, t]) => `<button data-k="${k}" data-v="${v}"${now === v ? ' class="on"' : ''}>${t}</button>`).join('')}</div></div>`; };
const prefs = $('prefs'), rows = $('prefRows'), help = $('help');
const drawPrefs = () => { rows.innerHTML = PREF_ROWS.map(segRow).join('')
  + VOLS.map(([k, name]) => `<label class="row vol"><b>${name}</b><input type="range" min="0" max="100" step="5" data-vol="${k}" value="${Math.round(PREFS[k] * 100)}"${PREFS.mute || k === 'vToy' && !PREFS.toy ? ' disabled' : ''}><output>${Math.round(PREFS[k] * 100)}%</output></label>`).join('')
  + LOOK_ROWS.map(segRow).join('')
  + (cur && PC ? $t('<div class="row"><b>책상 모드</b><div class="seg"><button data-act="desk">켜기</button>{0}</div></div>', window.documentPictureInPicture ? $t('<button data-act="pip">항상 위 작은 창</button>') : '') : '') // 16-3 (작은 창: PC Chrome only)
  + $t('<div class="row"><b>내 저장 백업</b><div class="seg"><button data-act="backup"{0}>백업 · 불러오기</button></div></div>', BK.due() ? ' class="new"' : '')
  + $t('<div class="row"><b>처음 안내</b><div class="seg"><button data-act="help">도움말</button><button data-act="tips">안내 다시 보기</button></div></div>')
  + (tut ? $t('<div class="row"><b>튜토리얼</b><div class="seg"><button data-act="tut">튜토리얼 다시 보기</button></div></div>') : '') // 182 ② (?tut181 only)
  + (iosSafariTab(BK.DEV) ? $t('<div class="row"><b>홈 화면 안내</b><div class="seg"><button data-act="home">홈 화면 안내 다시 보기</button></div></div>') : '') // inbox 39
  + (TOSS ? $t('<div class="row"><b>정보</b><div class="seg"><button data-act="intro">게임 안내</button><button data-act="news">새 소식 다시 보기</button></div></div>') // 174: no 베타 in the 토스 판
    : $t('<div class="row"><b>정보</b><div class="seg"><button data-act="intro">베타 안내</button><button data-act="news">새 소식 다시 보기</button></div></div>')) // inbox 43
  + $t('<div class="row"><b>선물 코드</b><div class="seg"><button data-act="code">선물 코드 넣기</button></div></div>') // inbox 41 B
  + (FEEDBACK_URL === 'TODO' ? '' : $t('<div class="row"><b>의견</b><div class="seg"><button data-act="fb">의견 보내기</button><button data-act="bug">문제 알리기</button></div></div>')); };
$('prefsBtn').onclick = () => { drawPrefs(); prefs.hidden = false; };
const nagDot = () => $('prefsBtn').classList.toggle('new', BK.due()); nagDot(); G.on(nagDot); // inbox 21: 7 days without a backup
$('prefsClose').onclick = () => { prefs.hidden = true; };
const tipsAgain = () => { resetTips(); G.flag('nestTapped', false); prefs.hidden = help.hidden = true; toast($t('처음 안내를 다시 보여 줄게요'), 2200, true); if (cur) tip('nest', '#nestBtn'); };
rows.onclick = e => {
  const d = e.target.closest('button')?.dataset; if (!d) return;
  if (d.act === 'tips') return tipsAgain();
  if (d.act === 'tut' && tut) { prefs.hidden = help.hidden = true; return tut.again(); } // 182 ②
  if (d.act === 'help') { prefs.hidden = true; return openHelp(); } // 74: was the 「?」 button
  if (d.act === 'home') { G.flag('homeHintSeen', false); prefs.hidden = true; return toast(cur ? $t('홈 화면 안내를 다시 보여 줄게요') : $t('서식지에 들어가면 홈 화면 안내를 다시 보여 줄게요'), 2200, true); } // play.js shows it
  if (d.act === 'backup') return BK.open();
  if (d.act === 'news') { prefs.hidden = true; openNews(); return; }
  if (d.act === 'intro') { prefs.hidden = true; intro.classList.add('all'); intro.hidden = false; return; } // 264 B ⑥: with the sentences the first card leaves out
  if (d.act === 'code') { prefs.hidden = true; return openCode(); }
  if (d.act === 'desk' || d.act === 'pip') { prefs.hidden = true; const a = api; if (!a) return toast($t('서식지를 그리는 중이에요 · 조금 뒤에 다시 눌러 주세요'), 2200, true); return import('./ui/desk.js').then(m => d.act === 'pip' ? m.openPip(a) : m.deskOn(a)).catch(e => { console.warn('desk', e); toast($t('작은 창을 열지 못했어요'), 2200, true); }); } // 16-3
  if (d.act === 'fb') return void open(fbUrl(), '_blank', 'noopener');
  if (d.act === 'bug') { const ok = copyNow(reportText()); // copied at this tap; the player pastes it in the form
    ask(ok === false ? $t('복사하지 못했어요.\n의견 양식에 겪은 일을 적어 주세요.') : $t('버전·기기·최근 오류를 복사했어요.\n의견 양식의 글칸에 붙여 넣고 겪은 일을 적어 주세요.'), $t('양식 열기'), $t('닫기'));
    $('ask').querySelector('[data-ok]').addEventListener('click', () => open(fbUrl(), '_blank', 'noopener')); return; } // opened in the tap itself, not after a promise (popup blockers)
  if (!d.k) return;
  if (d.k === 'pal') { G.flag('palOff', d.v !== 'true'); return drawPrefs(); } // 17-1
  if (d.k === 'art') { G.flag('artOff', d.v !== 'true'); return drawPrefs(); } // 17-2
  if (d.k === 'wild') { G.flag('wildOff', d.v !== 'true'); return drawPrefs(); } // 17-3
  if (d.k === 'lang') { if (d.v !== LANG) { PREFS.lang = d.v; savePrefs(); location.reload(); } return; } // 119
  const opt = [...PREF_ROWS, ...LOOK_ROWS].find(r => r[0] === d.k)[2].find(o => String(o[0]) === d.v), was = PREFS[d.k];
  PREFS[d.k] = opt[0]; savePrefs(); applyLook(); drawPrefs(); applySound();
  if (d.k === 'gfx' && was !== opt[0]) regfx(); // 26-3: the habitat is built again at the new quality
  const R26 = document.documentElement.dataset; // rc0880 검토 3: the ui2611 look follows 그래픽 낮음 now (as index.html's 303 script at load)
  if (d.k === 'gfx' && R26.ui2611) R26.ui2611 = PREFS.gfx === 'low' || /[?&]q=low\b/.test(location.search) || !CSS.supports('backdrop-filter', 'blur(1px)') && !CSS.supports('-webkit-backdrop-filter', 'blur(1px)') ? 'low' : '1';
};
rows.oninput = e => { const k = e.target.dataset.vol; if (!k) return; PREFS[k] = e.target.value / 100; e.target.nextElementSibling.value = e.target.value + '%'; applySound(); };
rows.onchange = e => { const k = e.target.dataset.vol; if (k) { savePrefs(); if (k !== 'vToy' || !toy('vinyl', 'tap')) sfx('tap'); } }; // 260 C: 장난감 소리 크기 plays a toy's 뽁 // let go of the slider: keep it, and a tap to hear how loud
// inbox 20 C3: every first-time tip in one place (74: from 설정 › 처음 안내)
const openHelp = () => {
  help.innerHTML = $t('<div><h2>도움말</h2><dl>{0}</dl>\n<div class="nbtns"><button class="sb" data-act="tips">안내 다시 보기</button><button class="go" data-close>닫기</button></div></div>', Object.values(TIPS).map(([t, d]) => `<dt>${t}</dt><dd>${d}</dd>`).join(''));
  help.hidden = false;
};
help.onclick = e => { const d = e.target.closest('button')?.dataset; if (!d) return; if (d.act === 'tips') tipsAgain(); else if (d.close != null) help.hidden = true; };
if (DEBUG) import('./ui/debug.js').then(m => m.initDebug());
// ?photo: promo shots (docs/threads/shots) - no buttons, hearts, notes, labels; the game itself is unchanged
if (/[?&]photo/.test(location.search)) document.body.classList.add('photo');
