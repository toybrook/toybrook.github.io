// The running game: owns the save (S), the clock and localStorage. rules.js does the work; this file only
// times it, stores it and tells listeners what happened. Saved on device only; unreadable save = new game.
import * as V from './visit.js'; // 16-1
import * as K from './sky.js'; // 16-2
import * as R from './rules.js';
import * as P from './pals.js'; // 113
import * as GU from './guests.js'; import { guestWear } from './guests-data.js'; // 66-1, 86-3마
import * as A from './art.js'; // 17-2
import * as W from './wild.js'; // 17-3
import { PROPS, YARD, S186, YD247, G190, SCHEMA_VERSION } from './data.js';
// <sec263>
import { SEC263 } from './data.js'; // 263 B
// </sec263>
import * as SC from './scatter.js'; // 195 B-8 1-2
import * as SE from './series.js'; // 199 B-11 ?g190: 시리즈 · 교환 도장 · 의뢰 · 물어오기 · 흔들어 보기 (rules only, nothing runs without the flag)
import * as Y from './yard.js'; // 182 ④ (?yard): the yard's part of the save (184 ④: S.yard, SCHEMA 15)
import { EDITION } from '../config.js';
import { now as clock } from './clock.js';
export { now, dayOf } from './clock.js'; // the UI reads game time as G.now()

const KEY = 'toyhabitat.save';
export let S = null;
export let refused = null; // inbox 22: the edition of a save this build would not open (release: a beta save), else null
export let frozen = false; // 202 (195 B-10 S1): 'new' a save from a newer build, 'full' an unreadable save with no room to keep it aside, 'copy' (226) a save to migrate with no room for its .v<n> copy: this run never writes KEY, so nothing is lost
export let bad = false; // 27-1: there was a save but it could not be read or is another edition's (kept under KEY.bad / KEY.<edition>): told on the start card
const listeners = [];
export const on = f => listeners.push(f); // f(events) after every tick and action

// Before a save is migrated, or replaced because it can't be read (or comes from a newer build), the old text is kept
// once under KEY.v<n> / KEY.bad, so an update never silently loses a collection.
// 226 관문 4: those copies (KEY.v<n> before a migration, KEY.s186, KEY.y247) go 30 days after they were first seen (KEY.<copy>.at; one kept
// by an older build gets its 30 days from now). When the save itself no longer fits, the copies go first (dropCopies)
const COPY = /^toyhabitat\.save\.(v\d+|s186|y247)$/, KEEP_MS = 30 * 864e5;
const keys = () => { const ks = []; for (let i = 0; i < localStorage.length; i++) ks.push(localStorage.key(i)); return ks; };
function sweep(now) {
  try { for (const k of keys().filter(k => COPY.test(k))) { const at = +localStorage.getItem(k + '.at');
    if (!(at > 0)) localStorage.setItem(k + '.at', String(now)); else if (now - at > KEEP_MS) { localStorage.removeItem(k); localStorage.removeItem(k + '.at'); } } } catch { /* blocked or full: next start */ }
}
const full = e => e?.name === 'QuotaExceededError' || e?.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e?.code === 22 || e?.code === 1014; // 226 review 2: only a full storage drops copies
let fresh = null; // 226 review 1: this run's copy (the save in KEY before its migration), never dropped by this run's saves
function dropCopies(but) { let n = 0; try { for (const k of keys().filter(k => COPY.test(k) && k !== but && k !== fresh)) { localStorage.removeItem(k); localStorage.removeItem(k + '.at'); n++; } } catch { /* blocked */ } return n; }
function load(now) {
  let raw = null;
  if (held) return null;
  try { raw = localStorage.getItem(KEY); if (!raw) return null; } catch { return null; }
  let v = 0, S = null, ed = EDITION;
  let old = null; try { old = localStorage.getItem(Y.YKEY); } catch { /* none */ } // 184 ④: the yard's old key (182 ④ trial), into the save once
  try { const o = JSON.parse(raw); v = o?.schemaVersion; ed = o?.edition || 'beta'; if (ed === EDITION) S = R.fromSave(Y.withOldKey(o, old), now); } catch { /* unreadable */ }
  dropOld = !!(S && old != null); // gone after the first save that holds it
  if (ed !== EDITION) refused = ed; // inbox 22: beta saves stay out of the release build (kept once under KEY.beta)
  const keep = S ? (v < S.schemaVersion ? KEY + '.v' + v : null) : KEY + (refused ? '.' + refused : '.bad');
  bad = !S && refused !== 'beta'; // a beta save in the release build has its own notice
  if (S) { try { if (keep && !localStorage.getItem(keep)) try { localStorage.setItem(keep, raw); } catch (e) { if (!full(e)) throw e; dropCopies(keep); localStorage.setItem(keep, raw); } fresh = keep; } catch { frozen = 'copy'; } // still full (226: room made from older copies first): 218-5 고칠 것 3: no copy, so the old text is not overwritten this run (told: backup.js)
    try { if (S186 && !(keep && localStorage.getItem(keep) === raw) && !/"s186":1/.test(raw) && !localStorage.getItem(KEY + '.s186')) localStorage.setItem(KEY + '.s186', raw); } catch { /* full */ } // 194 review: the save before the ?s186 migration, kept once (to go back); 194 0-5: not when keep (.v<n>) holds this same text (review 낮음 2: an older .v<n> does not count)
    try { if (YD247 && /"yard":\{/.test(raw) && !/"y247":1/.test(raw) && !localStorage.getItem(KEY + '.y247')) { localStorage.setItem(KEY + '.y247', raw); fresh ??= KEY + '.y247'; } } catch { /* full */ } // 251 C ②: the whole save before the 247 yard's move (yard.js yardIn: steps, ♥ back once), kept once
    return S; }
  // 202 S1: the original is not overwritten unless a copy of it is kept (a second accident gets its own slot; ponytail: one slot per accident, no cap)
  let kept = false;
  try { const at = localStorage.getItem(keep), k = at == null || at === raw ? keep : keep + '.' + now; if (localStorage.getItem(k) !== raw) localStorage.setItem(k, raw); kept = true; } catch { /* full */ }
  if (v > SCHEMA_VERSION) frozen = 'new'; else if (!kept) frozen = 'full'; // a newer build's save: back on that build it opens again
  return S;
}
// 26-7: off: another tab has the game (Web Locks), so this one saves nothing; failed: the last save threw (full storage etc.), told
// once till one goes through again. hooks (main.js): busy() this tab opened second, lost() another tab took over, fail()
let off = !!navigator.locks, failed = false, hooks = {}, dropOld = false;
// 174 held (src/toss.js, before start): this phone's keys may still be another Toss user's, so this run neither reads nor writes the save
export let held = false;
export const hold = () => { held = true; };
export function save() {
  if (off || frozen) return;
  if (held) return;
  const put = () => { localStorage.setItem(KEY, JSON.stringify(YARD ? Y.saveOf(S) : S)); if (dropOld) { localStorage.removeItem(Y.YKEY); dropOld = false; } failed = false; };
  try { put(); } catch (e) { try { if (!full(e) || !dropCopies()) throw e; put(); } catch (e) { if (!failed) { failed = true; hooks.fail?.(e); } } } // keep playing (195 B-10 S2: the error tells blocked storage from full); 226: the older copies go before the save fails, never this run's (review 1: the migrated save not fitting with it is told by fail, the old text stays)
}
// 26-7 한 번에 한 탭: the tab that holds the lock saves. A reload or a tab just let go may still hold it a moment: asked twice.
// ponytail: no Web Locks (Safari < 15.4) = no guard, two tabs both save as before
const LOCK = 'toyhabitat.tab';
function claim(again) {
  if (!navigator.locks) return;
  let had = false;
  navigator.locks.request(LOCK, { ifAvailable: true }, lock => {
    if (!lock) return again ? hooks.busy?.() : void setTimeout(() => claim(true), 400);
    had = true; off = false; save(); return new Promise(() => {}); // held till the page goes, or 「여기서 하기」 in another tab steals it
  }).catch(() => { off = had; if (had) hooks.lost?.(); else save(); }); // not allowed a lock at all (an odd origin): no guard
}
// 「여기서 하기」: the other tab stops (its lock stolen), then this page reloads to open the save as that tab left it
export async function takeOver() { await navigator.locks.request(LOCK, { steal: true }, () => {}); location.reload(); }

// Load (or start), catch up on the time the game was closed. Returns what happened meanwhile.
// 69-4 h.view: a 서식지 구경 link's save (visit.js seeSave): shown only, never stored, nothing ticks
let view = false;
export function start(h = {}) {
  if (h.view) { view = true; off = true; S = h.view; return []; }
  hooks = h; const now = clock(); S = load(now) || R.weekStart(R.newGame(now), now); S.edition = EDITION; if (G190) SE.tidy(S, now); if (!held) sweep(now); // 226
  if (YARD) { Y.yardIn(S, S.yard); delete S.yard; } // 182 ④; 184 ④: S.yard on the game (saveOf writes it again); without the flag it stays as it came
  // <y360>
  if (Y360 && YARD) Y3.boot(S); // 361 여러 뜰: each other yard's props and friends set aside, then to the yard the save was in
  // </y360>
  const ev = [...R.advance(S, now), ...(G190 ? SE.step(S, now) : [])]; if (YARD) Y.giveKit(S); save(); claim(false); // saved as soon as this tab holds the lock
  setInterval(() => { const ev = tick(clock()); if (ev.length) save(); emit(ev); }, 1000);
  addEventListener('visibilitychange', save); addEventListener('pagehide', save);
  return ev;
}
// inbox 21 백업 불러오기: s (already through R.fromSave) becomes the save; the caller reloads the page right after.
// 27-1: false when it can't be stored (full storage): the save stays as it was
export function replace(s) { if (held) return false; s.edition = EDITION; if (G190) SE.tidy(s, clock()); try { localStorage.setItem(KEY, JSON.stringify(s)); if (YARD) localStorage.removeItem(Y.YKEY); } catch { return false; } S = s; return true; } // 199 B-11 review 9: tidy, S.ser there before the next tick
const emit = ev => { for (const f of listeners) f(ev); };
// an action, then catch up (a feed or pet that fills the gauge grows it at once), save, tell
function act(fn) { const now = clock(), out = fn(now), ev = view ? [] : [...R.advance(S, now), ...(G190 ? SE.step(S, now) : [])]; if (YARD && !view) Y.giveKit(S); save(); emit([...(out?.events || []), ...ev]); return out; }

export const takeEgg = (hab, eggId) => act(now => R.takeEgg(S, hab, now, eggId));
export const takeGift = () => act(now => R.takeGift(S, now)); // 112
export const hurry = (i, ms) => act(now => R.hurry(S, i, ms, now)); // 174 앱인토스 보상형 광고 (토스 판에서만 불림)
export const setNoAds = on => { if (!S) return; if (on) S.noAds = true; else delete S.noAds; }; // 184 ⑤ 광고 제거 (not sold yet): only this run, never saved (fromSave deletes it)
export const letGo = (hab, ids) => act(now => R.letGo(S, hab, ids, now)); // 112 놓아주기
export const hatch = i => act(now => { // ?debug 「다음 알 시크릿」 (flags.forceSecret) is used up here; rules only take forced
  let f = !!S.flags.forceSecret;
  // <sec263> 263 B (trial flag SEC263): flags.forceSec makes the next series cell's hatch its secret (kept until one is)
  if (!f && SEC263 && S.flags.forceSec) f = 'sec';
  // </sec263>
  const out = R.hatch(S, i, now, Math.random, f); if (out && f === true) delete S.flags.forceSecret;
  // <sec263>
  if (out?.sec) delete S.flags.forceSec;
  // </sec263>
  return out;
});
export const release = id => act(now => R.release(S, id, now));
export const feed = id => act(now => R.feed(S, id, now));
export const tapHeart = id => act(now => { const events = []; return { n: R.tapHeart(S, id, now, Math.random, events), events }; }).n; // 158: events (the unicorn's horn)
// 170 B 정 레벨: a friend's level (0: no such friend), the friends in a play scene. Level-ups come as { type: 'affLevel', animal, level, from } (on)
export const affOf = id => { const a = S?.animals.find(x => x.id === id); return a ? R.affLevel(a, clock()) : 0; };
export const affPlay = ids => { if (!view && R.affPlay(S, ids, clock())) save(); }; // a scene at the day's cap (or not ours): nothing saved
export const sendBack = id => act(() => R.sendBack(S, id));
export const store = id => act(now => R.store(S, id, now));
export const setFav = (id, on) => act(() => R.setFav(S, id, on));
export const setName = (id, text) => act(() => R.setName(S, id, text));
export const firstEnd = () => act(now => R.firstEnd(S, now)); // 170 D
export const tutGift = hab => act(now => R.tutGift(S, now, hab)); // 182 ②: the tutorial's 튤립 화분, once a save (rules tutGift)
export const tutPraise = step => act(() => R.tutPraise(S, step)).n; // 236 B (?tut228): ♥ once a step
export const unstore = id => act(now => R.unstore(S, id, now));
export const sendStroll = (id, h, pl) => act(now => R.sendStroll(S, id, h, now, Math.random, pl)); // 13-1 (pl: 14-1 the 불의 언덕)
export const cardsSeen = () => act(() => R.cardsSeen(S));
export const seeScene = (id, sp) => act(now => R.seeScene(S, id, sp, now)); // 13-2
// 14-1 신수의 부름 (rules.js mythTick): at [x, z] where the gift goes if there is room
// 158: id (none: the firemane) for the next ones
export const mythStage = id => S && R.mythStage(S, clock(), id);
export const mythSeen = (at, id) => act(now => R.mythSeen(S, now, at, id));
export const mythTrace = at => act(now => R.mythTrace(S, now, at));
export const mythCall = id => act(now => R.mythCall(S, now, id));
export const mythPet = id => act(now => R.mythPet(S, now, id));
export const mythRead = (i, id) => act(() => R.mythRead(S, i, id));
export const mythShown = id => act(now => R.mythShown(S, now, id));
export const mythFind = id => act(now => R.mythFind(S, now, id));
export const buyCandy = () => act(() => R.buyCandy(S));
export const holdBaby = id => act(now => R.holdBaby(S, id, now));
export const letGrow = id => act(now => R.letGrow(S, id, now));
export const grownSeen = ids => act(() => R.grownSeen(S, ids));
export const setDisplay = (k, c) => act(() => R.setDisplay(S, k, c));
// inbox 51: a 'buy' event (stats.js): kind as priced (big: listed ♥100 and up, else play for 놀이·기차 ones, else small), the hearts paid
export const buyProp = (id, hab) => act(() => { const h = S.hearts, p = R.buyProp(S, id, hab), P = PROPS.find(x => x.id === id);
  return p && { p, events: [{ type: 'buy', kind: P.list >= 100 ? 'big' : P.use || P.rail ? 'play' : 'small', price: h - S.hearts }] }; })?.p ?? null;
export const shelf = hab => R.shelfOf(S, hab, clock()); // 13-3 오늘의 진열대
export const buyShelf = (hab, i) => act(now => { const h = S.hearts, p = R.buyShelf(S, hab, i, now), P = p && PROPS.find(x => x.id === p.prop);
  return p && { p, events: [{ type: 'buy', kind: P.list >= 100 ? 'big' : P.use || P.rail ? 'play' : 'small', price: h - S.hearts }] }; })?.p ?? null;
export const buyExpand = hab => act(() => R.buyExpand(S, hab));
export const refit = (hab, moves) => act(() => R.refit(S, hab, moves)); // inbox 42 A
export const setHome = (id, home) => act(() => R.setHome(S, id, home)); // inbox 53
export const yardEmpty = () => YARD && Y.yardEmpty(S); // 281 ①
export const cabTaste = () => G190 ? act(() => SE.cabTaste(S)) : null; // 281 ②: 숲속 오두막 맛보기 now, if not given yet
export const placeProp = (uid, x, z, rot, ex) => act(() => R.placeProp(S, uid, x, z, rot, ex)); // 28-5 ex: { c, sz, on, sl }
// <d348>
import { giveSets } from './deco348.js'; // 348 D (?d348) 테마 세트 보상: every prop of a set placed here, its hearts once (ui/deco348.js asks)
export const set348 = h => act(() => giveSets(S, h));
// </d348>
// <y360>
// 360 (?y360) 나의 뜰 테마 랜드마크 (game/yard360.js): after every action the standing landmark's stage is raised to the pieces placed
// (saved with that action); a rise is told to the listeners as { type: 'lm360', id, from, to, got } (ui/yard360.js, habitat/yard360.js)
import { Y360 } from './data.js';
import * as Y3 from './yard360.js';
if (Y360) { const a0 = act; act = fn => { let up = null; const out = a0(now => { const o = fn(now); if (!view && S.yards) up = Y3.grow(S); return o; }); if (up) emit([{ type: 'lm360', ...up }]); return out; }; }
// the yard's layout behind the land (the fence's gap at the gate, the trees and pegs kept off the footprint) follows the landmark
// shown: a pick or a stand tells { type: 'yd360' } (main.js builds the yard again)
const yd = r => r && { ...r, events: [{ type: 'yd360' }] };
export const pick360 = th => Y360 ? act(() => yd(Y3.pickTheme(S, th))) : null;
export const stand360 = id => Y360 ? act(() => yd(Y3.stand(S, id))) : null;
export const go360 = i => Y360 && YARD ? act(() => { const r = Y3.go(S, i); return r && { ...r, events: [{ type: 'yd360', go: 1 }] }; }) : null; // 361 뜰 사이 이동 (5.3): the board is built again (yd360), from its own start view (go)
export const yards360 = () => Y360 && YARD ? Y3.list(S) : null; // 361 뜰 목록 (ui/yard360.js)
export const site360 = () => Y360 ? Y3.site(S) : null; // what the yard shows behind its land (habitat/yard360.js, through main.js ui.y360)
// </y360>
export const placeRing = (hab, cells, clear) => act(() => R.placeRing(S, hab, cells, clear)); // inbox 37 작은 고리
export const saveLay = (hab, k, name) => act(now => R.saveLay(S, hab, k, name, now)); // 28-5 배치 저장 칸
export const stowProp = uid => act(() => R.stowProp(S, uid));
export const addNatives = (hab, list, rings) => act(() => R.addNatives(S, hab, list, rings));
export const paintCell = (hab, i, j, b) => act(() => R.paintCell(S, hab, i, j, b));
export const paintCells = (hab, cells, b, buy = 0) => act(() => cells.reduce((n, [i, j]) => { const h = S.hearts, k = R.paintCell(S, hab, i, j, b, buy); buy -= h - S.hearts; return n + k; }, 0)); // a stroke: one save; buy: ♥ it may spend on pieces (246 B; none unless said: ui/decor.js onPaint)
export const buyBrush = b => act(() => R.buyBrush(S, b)); // 238 E1 (?h232) 이어지는 조각: the first price
export const setLayout = (hab, snap) => act(() => R.setLayout(S, hab, snap));
export const scatter = (hab, cells, b) => act(() => hab === 'yard' ? SC.scatterOn(S, cells, b) : 0); // 195 B-8 1-2 흩뿌리기 붓 (?yard): a stroke, one save
export const importLayout = (hab, d, fit, cell) => act(() => R.importLayout(S, hab, d, fit, cell));
export const undoImport = () => act(() => R.undoImport(S));
export const clearGhost = hab => act(() => R.clearGhost(S, hab));
export const refundProp = uid => act(() => R.refundProp(S, uid));
// 182 ④ 나의 뜰 (?yard): call a friend, send it home, a prop from another habitat's storage and back, the yard's own nature
export const callToYard = id => act(() => Y.callToYard(S, id)), sendHome = id => act(() => Y.sendHome(S, id));
export const seen194 = () => act(() => { delete S.note194; }); // 194 0-5: the 꾸미기 자리 card shown (main.js)
export const importProp = uid => act(() => Y.importProp(S, uid)), returnProp = uid => act(() => Y.returnProp(S, uid)), takeNat = id => act(() => Y.takeNat(S, id));
// inbox 41 B: mail.json's mail (ids: only those) and a gift code. Codes used on this device are also kept apart from the save
// (toyhabitat.codes), so a new game here can't use one again
const CODES = 'toyhabitat.codes', usedHere = () => { try { const u = JSON.parse(localStorage.getItem(CODES)); return Array.isArray(u) ? u : []; } catch { return []; } };
export const claimMail = (list, ids) => act(now => R.claimMail(S, list, now, ids));
export const takeKeep = sp => act(now => R.takeKeep(S, sp, now)); // 389 ② the server's keepsake (src/net/srv348.js) -> its id once, or null
export const claimLegend = () => act(now => R.claimLegend(S, now)); // 44
export const useCode = (codes, input) => act(now => { const out = R.useCode(S, codes, input, now, usedHere());
  if (out.got && !held && !frozen) try { localStorage.setItem(CODES, JSON.stringify([...usedHere(), out.got[0].id])); } catch { /* full: the save still has it */ } return out; });
// inbox 41 C 출석부: at = the habitat on screen (a gift prop goes there)
// 15-1 계절 이벤트: the calendar (play/events.json, ui/event.js), the run now, its shop, album, cards and mail
export const setCal = c => { R.setCal(c); if (S) act(() => {}); }; // 15-1: before start (the kept copy) only the calendar
export const event = () => S && R.liveRun(S, clock());
export const buyEv = (id, hab) => act(now => R.buyEv(S, id, hab, now));
export const evShot = ctx => act(now => R.evShot(S, ctx, now));
export const evSeen = (key, k) => act(() => R.evSeen(S, key, k));
export const evMail = () => S ? R.evMail(S, clock()) : [];
// 15-2 첫눈: snow piles, the snowman built, event wear (on a friend while fewer are worn than bought)
export const pile = () => S && R.evPile(S, clock());
export const tapPile = () => act(now => R.tapPile(S, now));
export const dig = () => act(now => R.dig(S, now)); // 14-3 화석 발굴: an animal done digging at the fossil site (the PROPS id found, or null)
export const evBuild = (hab, x, z) => act(now => R.evBuild(S, hab, x, z, now));
export const evWear = (id, k) => act(() => R.evWear(S, id, k));
export const accOff = id => act(() => R.accOff(S, id)), accOn = (id, k) => act(() => R.accOn(S, id, k)); // 95
export const unwear = (id, ks) => view || !S?.animals.some(a => a.id === id) ? [] : act(() => R.unwear(S, id, ks)); // 386: only our own friends (not a guest, not a 구경 save; review 1)
export const evOwned = () => S ? R.evOwned(S) : {};
// 238 E2 (?fest): the run of an id on, coming or just over; the clock check; sky lamp; ticket
export const evWhen = id => R.evWhen(id, clock()), setSkew = R.setSkew, evHeld = () => !!S && R.held(S, R.liveRun(S, clock())?.e ?? { guard: true }, clock());
export const sky = () => act(now => R.evSky(S, now)), skyReady = () => !!S && R.skyReady(S, clock());
export const ticketPool = () => S ? R.ticketPool(S) : [], useTicket = sp => act(now => R.useTicket(S, sp, now));
// 16-1 놀러 보내기 (visit.js): the guests come with the animals to the habitat (no seat, not in S.animals)
export const withGuests = () => [...S.animals, ...S.visit.guests, ...wanderers()];
// 66-1 떠돌이 손님 (guests.js). The habitat on screen hands in its 3D side (ui/play.js: look, entry, pos; null: none on screen) and
// the real sky and weather (env). A guest stands where its figure is (pos), so a swimmer is judged where it swims.
let gw = null, genv = () => ({});
export const guestWorld = (w, env) => { gw = w; if (env) genv = env; };
function tick(now) {
  const env = genv(); if (gw) for (const g of S.guests?.list || []) if (g.x != null && g.hab === env.hab) { const p = gw.pos('w' + g.id); if (p) [g.x, g.z] = p; }
  return [...GU.guestTick(S, now, Math.random, env, gw), ...R.advance(S, now), ...(G190 ? SE.tick(S, now) : [])];
}
// a guest's figure record: the same object while it stays (habitat.js makes a new figure for a new record). at: the spot it keeps to
const wrec = new Map();
function wanderers() {
  const L = S.guests?.list || [], out = [];
  for (const id of wrec.keys()) if (!L.some(g => 'w' + g.id === id)) wrec.delete(id);
  for (const g of L) { if (g.x == null) continue; const id = 'w' + g.id, R0 = GU.rosterOf(g);
    if (!wrec.has(id)) wrec.set(id, { id, wg: g.id, k: g.k, species: R0.sp, variant: 'solid', stage: 'adult', guest: true, tut: g.tut != null, hab: g.hab, acc: guestWear(R0), at: [g.x, g.z] });
    out.push(wrec.get(id)); }
  return out;
}
export const guestOf = id => S.guests?.list.find(g => g.id === id);
export const guestPreview = g => GU.preview(S, g);
export const guestMet = g => gw && g.x != null ? GU.judge(g, gw, genv()) : null; // the bubble's ✓
// 199 B-11 ?g190 (series.js): 분해 (a duplicate into stamps), 교환 (a missing cell, a gift egg), 물어온 알 into a slot, 흔들어 보기, 의뢰 사진
export const breakDup = id => act(() => SE.breakDup(S, id));
export const swapCell = k => act(() => SE.swap(S, k));
export const takeFetched = j => act(now => ({ i: SE.takeFetched(S, j, now) })).i;
export const shake = i => act(now => SE.shake(S, i, now));
export const reqMet = (id, x, z) => { const q = SE.reqQ(S, id); return gw && q ? GU.judge({ hab: q.hab, x, z, w: SE.reqWish(q) }, gw, genv()).met : null; }; // 208 A: also the request card's 채움 / 모자람
export const reqSend = (id, x, z) => act(() => SE.reqShot(S, id, reqMet(id, x, z)));
export const reqFor = hab => SE.reqHere(S, hab); // 215: what 사진 모드 may send here (the board's, then a story to shoot again)
export const tutShop = () => S?.guests && GU.tutShop(S);
export const moveGuest = (id, x, z) => act(() => { if (GU.moveGuest(S, id, x, z)) for (const g of S.guests.list) { const r = wrec.get('w' + g.id); if (r) r.at = [g.x, g.z]; } });
export const sendVisit = id => act(now => V.sendVisit(S, id, now));
export const takeVisit = v => act(now => V.takeVisit(S, v, now));
export const pickCard = (lid, pic, line) => act(now => V.pickCard(S, lid, pic, line, now));
export const takeCard = c => act(now => V.takeCard(S, c, now));
export const claimCard = lid => act(now => V.claimCard(S, lid, now));
export const setGarden = g => act(() => { S.visit.garden = g; });
// 16-2 특별한 하늘 (sky.js, ui/sky.js)
export const skyTonight = (hab, n) => K.tonight(S, clock(), hab, n);
export const skySeen = (n, slots) => act(now => K.seenNight(S, n, slots, now));
export const skyBit = () => act(() => K.skyBit(S));
export const skyMark = (k, v) => act(() => { S.sky[k] = v; });
export const palSeen = () => act(() => { for (const p of S.pals.list) delete p.new; }); // 17-1 단짝 card seen
export const palPlay = (a, b) => act(now => P.palPlay(S, a, b, now)); // 113 단짝 놀이: ♥ it gave
// 17-2 동물 작품 (art.js, ui/art.js)
export const artHere = () => { if (S && !view) S.art.here = clock(); }; // a tap or a key: the player is here (kept with the next save)
export const artAt = (uid, x, z) => act(() => A.artAt(S, uid, x, z));
export const artPick = (uid, what) => act(() => A.artPick(S, uid, what));
export const artClear = hab => act(() => A.artClear(S, hab));
export const artTold = uids => act(() => A.artTold(S, uids));
// 17-3 정원이 숨 쉬어요 (wild.js): the board's steps and ground, 자연 정리, the 돌아왔어요 line seen
export const wildWalk = (hab, t, n) => { if (!view) act(() => W.walk(S, hab, t, n)); };
export const wildGround = (hab, c) => { if (!view) act(() => W.ground(S, hab, c)); };
export const wildClear = hab => act(() => W.clear(S, hab));
export const wildSeen = () => act(() => W.seen(S));
export const attendDue = () => R.attendDue(S, clock());
export const attend = at => act(now => R.attend(S, now, Math.random, at));
export const note = (k, n) => { if (n > (S.stats?.[k] || 0)) act(() => R.noteLive(S, k, n)); }; // 23-2: the habitat on screen (saved only when more)
export const setTitle = id => act(() => R.setTitle(S, id));
export const flag = (k, v = true) => act(() => { S.flags[k] = v; });
export const markSeen = keys => act(() => { S.seen = [...new Set([...S.seen, ...keys])]; });
export const markProps = () => act(() => { S.seenProps = PROPS.map(p => p.id); }); // 꾸미기 opened: every prop looked at
// debug
export const skip = ms => act(now => ({ events: R.skip(S, ms, now) }));
export const addHearts = n => act(() => { S.hearts += n; });
export const forceSecret = () => act(() => { S.flags.forceSecret = true; });
// <sec263>
export const forceSec = () => act(() => { S.flags.forceSec = true; }); // 263 B ?debug 「다음 시리즈 알 시크릿」
// </sec263>
// fill the codex (one species, or the whole habitat), every colour seen: for 진열장 screenshots and FPS
export const fillCodex = (habId, spId) => act(now => {
  for (const c of R.codexCells(habId)) if (!spId || c.species.id === spId) {
    S.codex[c.key] ??= { at: now, adult: now }; S.colors[c.key] = R.colorsOf(c.species.id, c.variant.id).map(x => x.id); S.seen = S.seen.filter(x => x !== c.key);
  }
});
// crack up to n eggs of this type straight away (no animals), never a natural legendary: the unluckiest run. Stops once
// the legendary gauge is full, so the next egg hatched in the nest menu is the guaranteed one. Album and "다음 알 시크릿" untouched.
export const crackMany = (type, n) => act(now => {
  const odds = { ...R.EGG[type].odds, legendary: 0 }, out = {}, album = S.album;
  S.album = { ...album };
  for (let i = 0; i < n && R.sureRarity(S, type) !== 'legendary'; i++) { const r = R.crack(S, { type, rarity: R.rollRarity(odds, Math.random) }, now); out[r.rarity] = (out[r.rarity] || 0) + 1; }
  S.album = album;
  return { cracked: out };
});
export const reset = () => { S = R.weekStart(R.newGame(clock()), clock()); if (G190) SE.tidy(S, clock()); if (YARD) try { localStorage.removeItem(Y.YKEY); } catch { /* none */ } save(); emit([{ type: 'reset' }]); };
