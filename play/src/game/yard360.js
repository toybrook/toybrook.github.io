// 360 (?y360) 나의 뜰 테마 랜드마크, a trial: the rules on the save, no screen (docs/design/myyard360.md 3·4·9). Left out of the
// build (tools/build-web.mjs). game.js runs grow() after every action; rules.js fromSave runs tidyYards() past its scrub.
// S.yards (a top-level slot of its own, SCHEMA_VERSION stays 16): { v: 1, since, at (the yard now, 0 = 1번), open (1 | 2: yards
// opened by play), lm: { landmark id: the highest stage it reached 1..3 }, y: [{ th theme id | null, lmk the big slot's landmark | null,
// lm2 the small slot's (8단계, not yet) | null, part (2번 뜰~, 361) }] }. A build without the flag carries it as it came.
import { THEMES, LMS, BRUSHES } from './data.js';

const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
export const LM = id => LMS.find(l => l.id === id) ?? null;
export const themeRow = id => THEMES.find(t => t.id === id && t.lms?.length) ?? null; // a theme with landmarks (숲속 오두막: none yet)
export const row = S => isObj(S.yards) ? S.yards.y[S.yards.at] ?? null : null; // the yard now (1~6: always 1번)
export const themeOf = S => themeRow(row(S)?.th);
// how many kinds of the theme's play pieces stand in the yard now: a prop placed there (not the board's own nature), a brush with a
// cell painted. extra (event · paid) pieces are other ids and never count
export function kinds(S, th) {
  const T = themeRow(th); if (!T) return 0;
  const ps = new Set(S.props.filter(p => p.placed && p.hab === 'yard' && !p.nat).map(p => p.prop)), bs = new Set(Object.values(S.paint?.yard ?? {}).map(b => BRUSHES[b]?.id));
  return T.pieces.filter(id => ps.has(id) || bs.has(id)).length;
}
// ❓ 채팅 물을 것 2 — 임시값(설계 제안): ⌈n/3⌉종 1단계(섬), ⌈2n/3⌉종 2단계, n종 3단계(완성). 겨울 마을 6종이면 2·4·6
export const stageFor = (n, k) => n <= 0 ? 0 : k >= n ? 3 : k >= Math.ceil(2 * n / 3) ? 2 : k >= Math.ceil(n / 3) ? 1 : 0;
export const stageNow = S => { const T = themeOf(S); return T ? stageFor(T.pieces.length, kinds(S, T.id)) : 0; };
const standing = (S, id) => S.yards.y.some(r => r.lmk === id || r.lm2 === id);
// after an action: the standing landmark's stage up to what the yard has now (never down); none standing yet and stage 1 reached:
// the theme's play landmark stands (if it stands in no other yard). The play one finished (3): the theme's b3 ones given at 1 (❓ 4,
// 안 가). Any landmark at 2: the 2번 뜰 opens (361). -> { id, from, to, got: [ids given] } when a stage went up, else null
export function grow(S) {
  const r = row(S), T = themeOf(S); if (!r || !T) return null;
  const Y = S.yards, st = stageFor(T.pieces.length, kinds(S, T.id));
  if (!r.lmk && st >= 1) { const d = LMS.find(l => l.th === T.id && l.get === 'play'); if (d && !standing(S, d.id)) r.lmk = d.id; }
  if (!r.lmk) return null;
  const id = r.lmk, from = Y.lm[id] ?? 0, to = Math.max(from, st), got = []; if (to > from) Y.lm[id] = to;
  // the rewards by the stage had, not only at the rise (a save from before a b3 landmark was added gets it too; 검토 2)
  if (to === 3 && LM(id)?.get === 'play') for (const l of LMS) if (l.th === T.id && l.get === 'b3' && !Y.lm[l.id]) { Y.lm[l.id] = 1; got.push(l.id); }
  if (Object.values(Y.lm).some(v => v >= 2)) Y.open = 2;
  return to > from || got.length ? { id, from, to, got } : null;
}
// the yard's theme picked (꾸미기 「테마」 탭): a new S.yards on the first pick. Another theme: the big slot's landmark goes to storage
// (its stage kept); the props placed stay. The stage is counted by grow (game.js runs it after the action)
export function pickTheme(S, th) {
  if (!themeRow(th)) return null;
  if (!isObj(S.yards)) S.yards = { v: 1, since: S.since, at: 0, open: 1, lm: {}, y: [{ th: null, lmk: null, lm2: null }] };
  const r = row(S); if (!r) return null;
  if (r.th !== th) { r.th = th; r.lmk = null; r.lm2 = null; }
  return { th };
}
// 바꿔 세우기: a landmark had (stage 1 or more) of this yard's theme into the big slot; one standing in another yard comes over (one
// landmark, one yard). Its stage as it was; grow then raises it to this yard's (design 4.1 「알려 둘 한계」)
export function stand(S, id) {
  const L = LM(id), r = row(S); if (!L || !r || r.th !== L.th || !(S.yards.lm[id] >= 1)) return null;
  for (const o of S.yards.y) { if (o.lmk === id) o.lmk = null; if (o.lm2 === id) o.lm2 = null; }
  r.lmk = id; return { id };
}
// what the yard shows behind its land: the standing landmark at its stage; a theme picked and none standing yet: the theme's play
// landmark's bare plate (stage 0: where it will stand). -> { id, m (the model: a | b | c), st } | null
export function site(S) {
  const r = row(S), T = themeOf(S); if (!r || !T) return null;
  const L = LM(r.lmk) ?? LMS.find(l => l.th === T.id && l.get === 'play'); return L ? { id: L.id, m: L.m, st: r.lmk ? S.yards.lm[L.id] ?? 0 : 0 } : null;
}
// fromSave, past its scrub (no __proto__ keys, no <>"'` in strings): rebuilt from the known fields only. Not one, a version not 1 or
// another game's (since): dropped. open 1 | 2 (2 also when a landmark reached 2); at an opened row; lm known landmarks at 1..3 (as they came, so a round trip is the same text);
// y at most 5 rows: th a known theme, lmk / lm2 a known landmark of that theme, had, and standing in no earlier yard; part (2번 뜰~)
// through tidyY (rules.js passes it: no import loop); rows past open kept (a paid yard's layout is not lost on a failed check, 361)
export function tidyYards(S, tidyY) {
  const Y = S.yards; delete S.yards;
  if (!isObj(Y) || Y.v !== 1 || Y.since !== S.since || !Array.isArray(Y.y) || !Y.y.length) return;
  const lm = isObj(Y.lm) ? Object.fromEntries(Object.entries(Y.lm).filter(([k, v]) => LM(k) && (v === 1 || v === 2 || v === 3))) : {}, seen = new Set();
  const y = Y.y.slice(0, 5).map((r, i) => { const R = isObj(r) ? r : {}, th = THEMES.some(t => t.id === R.th) ? R.th : null;
    const ok = k => { const L = LM(R[k]); if (!L || L.th !== th || !lm[L.id] || seen.has(L.id)) return null; seen.add(L.id); return L.id; };
    const o = { th, lmk: ok('lmk'), lm2: ok('lm2') }, p = i > 0 && tidyY(S, R.part); if (p) o.part = p; return o; });
  const open = Y.open === 2 || Object.values(lm).some(v => v >= 2) ? 2 : 1; // a landmark at 2 opened the 2번 뜰 (grow): kept so (검토 3)
  S.yards = { v: 1, since: Y.since, at: Number.isInteger(Y.at) && Y.at >= 0 && Y.at < Math.min(y.length, open) ? Y.at : 0, open, lm, y }; // at: an opened yard only (검토 4)
}

// 361 여러 뜰 (design 5·6·9). The habitat id stays 'yard' for every yard: S holds the yard one is in (props hab 'yard', paint.yard,
// expand.yard, scatter, visitors stay 'yard'). Another yard i keeps, in memory: its part (yardPart's shape, placed props only: the
// yard storage is shared). Its placed props stay on S.props with hab 'yard' + (i + 1) ('yard1', 'yard2'...) and its friends on
// S.animals with stay 'yard' + (i + 1): no habitat has that id, so no board, storage, cap or list sees them, while every 'have it?'
// check (series prize, fossil, campfire, memo: S.props.some) still does (검토 high: kept out of S.props, they were given again).
// (design 5.4 said a.yd; this needs no change in the 43 habitatOf callers). yardOut drops every stay, so the main save has them home.
// The save (out, through yardOut): yards with each other yard's part (stay from the animals), their props as home-storage rows;
// the 1번 yard in the old yard / yard247 slots as before (saveAt: a copy switched to 1번), so a build without the flag plays 1번 as it was.
import { yardIn, yardPart, visitors, callable, homeOf } from './yard.js';
import { YARD_B, YD247, Y247 } from './data.js';
import { capOf } from './rules.js'; // rules -> yard360 -> rules: used in calls only, never at the top level
export const MAX = 5; // 1 free + 1 by play + paid ones (none yet: no payment, design 7)
export const tag = i => 'yard' + (i + 1);
const awayP = p => typeof p.hab === 'string' && /^yard[1-5]$/.test(p.hab); // a prop placed in another yard
export const away = a => typeof a.stay === 'string' && a.stay !== 'yard' && /^yard[1-5]$/.test(a.stay) ? +a.stay.slice(4) - 1 : -1; // the yard it is in, not this one
const capL = L => YARD_B.animals[Math.min(Y247.from[L] ?? 0, YARD_B.animals.length - 1)]; // a part's L is on the old ladder (yardPart)
const fresh = S => ({ v: 1, since: S.since, L: YD247 ? Y247.old[0] : 0, kit: 0, last: 0, paint: {}, props: [], nat: [], stay: [] }); // 5.2: step 0, no kit
function leave(S) {
  const Y = S.yards, r = Y.y[Y.at], p = yardPart(S), placed = S.props.filter(q => q.hab === 'yard' && q.placed && !q.nat), on = new Set(placed.map(q => q.uid));
  p.props = p.props.filter(e => on.has(e[0])); delete p.pc; delete p.pb; p.kit = 0; p.last = 0; p.stay = [];
  r.part = p; for (const q of placed) q.hab = tag(Y.at); // placed, on S.props: owned, nowhere on screen
  S.props = S.props.filter(q => q.hab !== 'yard' || !q.nat); // the board's own trees go (enter plants the next yard's); the shared yard storage stays
  for (const a of visitors(S)) if (a.stored) delete a.stay; else a.stay = tag(Y.at); // one put away in the yard's storage goes home's
  S.paint = { ...S.paint, yard: {} }; delete S.scatter; if (S.layoutUndo?.hab === 'yard') delete S.layoutUndo; if (S.ghost?.yard) S.ghost = { ...S.ghost, yard: [] }; // 검토 low: no 미리보기 of 1번 in 2번
}
function enter(S, i) {
  const Y = S.yards, r = Y.y[i]; Y.at = i;
  for (const q of S.props) if (q.hab === tag(i)) { Object.assign(q, { hab: homeOf(q), placed: false }); delete q.from; delete q.on; delete q.sl; } // home-storage rows: yardIn takes them by uid
  const ids = S.animals.filter(a => a.stay === tag(i)).map(a => (delete a.stay, a.id)), p = r.part ?? fresh(S); delete r.part;
  if (YD247) S.flags = { ...S.flags, y247: 1 }; // the 247 ♥ back is the 1번 yard's, given once when it was first read (yardIn): never for another
  yardIn(S, { ...p, kit: S.flags.yardKit ? 1 : 0, last: S.flags.lastHab === 'yard' ? 1 : 0, ...(S.pc && { pc: S.pc, pb: 3 }), stay: ids }); // each entry checked again; a friend over the cap goes home
}
// to yard i (an opened one: 1번, and 2번 once open is 2; paid ones never, design 7). -> { at } | null
export function go(S, i) {
  const Y = S.yards; if (!isObj(Y) || !Number.isInteger(i) || i < 0 || i >= Math.min(MAX, Y.open) || i === Y.at || !S.unlocked.includes('yard')) return null;
  leave(S); while (Y.y.length <= i) Y.y.push({ th: null, lmk: null, lm2: null }); enter(S, i); return { at: i };
}
// game.js start, after the 1번 yard's yardIn: each other opened yard's props marked again in home storage (by uid, its placed rows
// only, unplaced and not taken by an earlier yard: one prop, one place) and its friends marked (callable, not in a yard, not put away, under
// that yard's cap); then to the yard the save was in. A stay the save brought that no yardIn gave: gone (only 'yard' and our marks)
export function boot(S) {
  for (const a of S.animals) if (a.stay !== undefined && a.stay !== 'yard') delete a.stay;
  const Y = S.yards; if (!isObj(Y)) return; const at = Y.at; Y.at = 0; if (!S.unlocked.includes('yard')) return; // S is the 1번 yard now
  const by = new Map(S.props.map(p => [p.uid, p])), took = new Set();
  Y.y.forEach((r, i) => { if (!i || i >= Y.open || !r.part) return; // 검토 low: a row past open (a save changed by hand) is not read
    for (const e of r.part.props) { const p = by.get(e[0]); if (e[1] !== 1 || !p || p.placed || p.nat || p.hab === 'yard' || awayP(p) || p.from !== undefined || took.has(p.uid)) continue; took.add(p.uid); p.hab = tag(i); p.placed = true; }
    let n = 0;
    for (const id of r.part.stay) { const a = S.animals.find(a => a.id === id); if (a && callable(a) && a.stay === undefined && !a.stored && n < capL(r.part.L)) { a.stay = tag(i); n++; } } });
  if (at) go(S, at);
}
// 뜰 목록 (5.1): { open, best (the highest landmark stage: 2 opens the 2번), rows: [{ i, th, lmk, st, here, n friends, cap }] }; no
// S.yards yet (no theme picked): the 1번 alone
export function list(S) {
  const Y = isObj(S.yards) ? S.yards : null, at = Y?.at ?? 0, open = Y?.open ?? 1;
  const rows = Array.from({ length: Math.min(MAX, open) }, (_, i) => { const r = Y?.y[i];
    return { i, th: r?.th ?? null, lmk: r?.lmk ?? null, st: r?.lmk ? Y.lm[r.lmk] ?? 0 : 0, here: i === at,
      n: i === at ? visitors(S).filter(a => !a.stored).length : S.animals.filter(a => a.stay === tag(i)).length, // 검토 중간: as the decor header counts
      cap: i === at ? capOf(S, 'yard') : capL(r?.part?.L ?? fresh(S).L) }; });
  return { open, best: Math.max(0, ...Object.values(Y?.lm ?? {})), rows };
}
// yardOut's block: the yards the main save keeps (no part on 1번: it is in yard / yard247; a part's stay from the marks)
export function out(S, o) {
  const Y = S.yards; if (!isObj(Y)) return;
  o.yards = { v: 1, since: Y.since, at: Y.at, open: Y.open, lm: { ...Y.lm }, y: Y.y.map((r, i) => ({ th: r.th, lmk: r.lmk, lm2: r.lm2, ...(i && r.part && { part: { ...r.part, stay: S.animals.filter(a => a.stay === tag(i)).map(a => a.id) } }) })) };
  const by = new Map(S.props.map(p => [p.uid, p])); // another yard's prop: a home-storage row (its home from the row before yardOut took from off)
  o.props = o.props.map(p => { if (!awayP(p)) return p; const q = { ...p, hab: homeOf(by.get(p.uid) ?? p), placed: false }; delete q.from; delete q.on; delete q.sl; return q; });
}
// saveOf when not in the 1번 yard: a copy switched to 1번 saved, its at put back. ponytail: a whole copy each save, a lighter path if it shows
export function saveAt(S, saveOf) { const C = structuredClone(S), at = S.yards.at; leave(C); enter(C, 0); const o = saveOf(C); if (o.yards) o.yards.at = at; return o; }
