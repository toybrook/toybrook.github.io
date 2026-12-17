// Game rules on a plain save object. Pure (no DOM, no clock: `now` and `rng` are passed in), so
// tools/check-eggs.mjs runs them in Node. game.js owns the state, the clock and localStorage.
//
// Save (S): { schemaVersion, contentVersion, hearts, nextId,
//   nests:   { [habitat]: { t (last laid), eggs: [{ id, type, rarity, parents: [null, null] }] } },
//   slots:   [{ egg, start, end } | null],
//   animals: [{ id, species, variant, color (colour id | null), acc (secret accessory id | null), egg (type id), parents: [null, null], stage: 'baby' | 'adult',
//              born, g (growth gauge 0..1 as of gAt), gAt, fed (feeds on fedDay), fedDay, hold (a 꼬마 사탕 holds its growth), adultAt,
//              card (grown, its "성체가 됐어요" card not seen yet), stored, heartAt, pending (hatched, reveal card not answered yet: not out
//              in the habitat), newColor (pending only: a colour first seen on this card), fav (26-4 아끼는 친구: true | absent),
//              nm (26-4 its name: cleanName | absent), j (170 B 정 레벨: { p points past the gauge, l level announced, d, n the day's pet·play bonus } | absent: affTick) }],
//   codex:   { 'species:variant': { at (first one of it out: registered), adult (first seen grown up), h (26-5: the habitat whose nest it hatched from; absent before 0.60) } },   seen: [codex keys already looked at (or not new)],
//   colors:  { 'species:variant': [colour ids seen on a reveal card] } (a layer inside a codex cell; never counts toward the codex),
//   pity:    { [egg type]: { heroic, legendary } } (shards, BALANCE.pity),   album: { [accessory]: { species, variant, color, at } } (first seen),
//   display: { 'species:variant': colour id } (진열장: the colour its figure shows; one of colors),
//   props:   [{ uid, prop (PROPS id), hab, placed, x, z, rot }] (bought; placed or put away; x, z in the first board's units, 21-3b),
//            28-5 also c (PALETTES index, absent: 0), sz (SIZES index, absent: 0), on + sl (a small prop on top spot sl of prop uid on);
//            22-1 also the habitat's own nature: { ..., prop (NATURE id), nat: 1, s, v }; natives: { habId: rings handed over }, paint: { habId: { 'i,j': brush } },
//   pet:     { day (local date string), n (petting hearts that day, BALANCE.heart.daily) },
//   expand:  { [habitat]: 땅 넓히기 step 0..6 },
//   whole?:  { [habitat]: 모으기 판 steps given 0..3 }, freeExp?: { [habitat]: free 땅 넓히기 steps left } (66-3, absent = 0)
//   xp (정원사 레벨 XP, 23-1), lv (the level last shown on a level-up card), xpDay (the day the first-visit XP was given),
//   ach: { [도전 과제 id]: when done } (achieve.js), title (the 칭호 shown: a done one's id | null), stats: { hatch, grown, pet, feed, plant,
//            days, lights, roof } (counts for 도전 과제; lights, roof: the most the habitat on screen has seen, noteLive),
//   candy (꼬마 사탕 owned, not in use), unlocked: [habitat ids], flags: {},
//   since (when this game began, 41), mailGot: [mail ids received], codes: [gift codes used, codeKey],
//   giftRow: [eggs given over a full nest, at most BALANCE.nest.gifts] (112 선물 알; stats.release: eggs let go, 놓아주기),
//   attend: { day: the last 출석 (dayOf), at: its time, n: slots had in all } (41 C), first: { [첫날 할 일 id | 'all']: when done } (41 D),
//   fossil: { at: when the last fossil was dug up (14-3 dig; 0: none yet) }, jAt (170 B: friends' 정 counted up to then) }
// stored: in storage (보관함): not out in the habitat, no slot limit, keeps its stage.
// Animals are kept by species id + variant id only, so new content never breaks an old save; ids the
// game no longer knows stay in the save untouched and are just not shown.
import { $t, ko, LANG } from '../i18n/i18n.js';
import { blank, tidyVisit, visitTick } from './visit.js'; // 16-1
import { blank as skyBlank, tidySky } from './sky.js'; // 16-2
import { blank as palBlank, tidyPals, palTick, peOf } from './pals.js'; // 17-1
import { blank as artBlank, tidyArt, artTick } from './art.js'; // 17-2
import { blank as wildBlank, tidyWild, wildTick } from './wild.js'; // 17-3
import { tidyGuests, skipGuests, tutShop, blank as guestsBlank } from './guests.js'; // 66-1
import { GUESTS, GUEST } from './guests-data.js'; // 66-2: a settled guest's name
import { SCHEMA_VERSION, CONTENT_VERSION, GIFT, ATTEND, ATTEND_PROPS, WEEK1, EVENTS, EV_ACC, FIRST, STROLL_PROPS, PLACES, SCENES, MYTHIC, MYTHIC152, BIGS, COMPLETE, BALANCE as B, RARITIES, EARNED_TIERS, SHARED_VARIANTS, SPECIES, HABITATS, EGG_TYPES, ACCESSORIES, MODELS, PROPS, NATURE, BRUSHES, brushIn, SETS, bodyArea, ZONES, paletteOf, SIZES, sizeF, sizable, UNIT, FOSSIL, HOLD, YARD, YARD_B, YD247, YARD_HAB, S186, G190 } from './data.js';
import { encode } from './layout.js';
import { heartFor } from './hearts.js';
import { dayOf, dayNo } from './clock.js';
import { F170, X230V, FIRST2, TUT228 } from './data.js'; // 170 B; 230 C1 swatches (empty without ?x230); 236 B
// <sec263>
import { SEC263, SEC263_P, secFor } from './data.js'; // 263 B · 267 B the series secret (nothing without its trial flag)
// </sec263>
// <d348>
import { D348 } from './data.js'; // 348 D (?d348) trial: landmark slots, a prop's flip
import { lmSlots, lmIn, tidySets } from './deco348.js';
// </d348>
// <y360>
import { Y360 } from './data.js'; // 360 (?y360) 나의 뜰 테마 랜드마크: S.yards checked past the scrub (game/yard360.js)
import { tidyYards } from './yard360.js';
// </y360>
import { BOARD0, rectAt, inRect, zoneSet, hill143, fork143off, grove143off, Z143, spring149off, S129, reeds143off, sand143fore, falls143fore } from '../habitat/zones.js';
import { lotus143off, SPOTS } from '../habitat/zones.js'; // 143 B the lotus marsh; 194 0-5 the 꾸미기 자리
import { newlyDone } from './achieve.js';
import { tidySc, fitSc } from './scatter.js'; // 195 B-8 1-2

const byId = list => Object.assign(Object.create(null), Object.fromEntries(list.map(x => [x.id, x]))); // 195 B-10 B·F: no prototype names (toString, __proto__) as ids
export const SP = byId(SPECIES), HAB = byId(HABITATS), EGG = byId(EGG_TYPES), RAR = byId(RARITIES), EARNED = byId(EARNED_TIERS), PROP = byId(PROPS), NAT = byId(NATURE);
if (YARD) HAB.yard = YARD_HAB; // 182 ④ 나의 뜰: a habitat for the rules (place, paint, expand, caps), not in HABITATS
export const RANK = Object.fromEntries(RARITIES.map((r, i) => [r.id, i]));

export const variantsOf = sp => [...SHARED_VARIANTS, ...(sp.extra || []), ...sp.legendary.map(l => ({ ...l, rarity: 'legendary' }))];
const FIGS = new Set([...MYTHIC152.map(m => m.fig.v), ...X230V]); // 158: only our own MYTHIC152 figure looks pass whole (a save's object never does)
export const variantOf = (spId, vId) => typeof vId === 'object' ? (FIGS.has(vId) ? vId : undefined) : SP[spId] && variantsOf(SP[spId]).find(v => v.id === vId); // 158: a look given whole (MYTHIC152 fig: no SPECIES slot)
// a variant's colours on a species: the species' own list (palette), else the variant's shared one; legendaries have none
export const colorsOf = (spId, vId) => SP[spId]?.palette?.[vId] ?? variantOf(spId, vId)?.colors ?? [];
export const colorOf = (spId, vId, cId) => { const cs = colorsOf(spId, vId); return cs.find(c => c.id === cId) ?? cs[0] ?? null; };
export const key = (spId, vId) => spId + ':' + vId;
export const habitatOf = a => (YARD && a.stay) || a.hab || SP[a.species]?.habitat; // 182 ④ a.stay: called to the yard (game/yard.js) // a.hab: a guest (settle)
// A species that moved to a habitat not open yet (19-2: the duck, meadow -> pond): its animals stay in the first habitat
// (a.hab) till their own one opens, then move there. Run on every load and every unlock. Props bought there that moved too
// (the lily pad, the duck house) go to the new habitat's storage once it is open (placed ones stay till then).
const settle = S => {
  for (const a of S.animals) { const h0 = habitatOf(a), h = SP[a.species]?.habitat; if (h && !S.unlocked.includes(h)) a.hab = S.unlocked[0]; else delete a.hab; if (habitatOf(a) !== h0) delete a.home; } // inbox 53: another habitat, no pen
  settleProps(S);
};
const settleProps = S => { for (const p of S.props) { const h = PROP[p.prop]?.habitat; if (h && h !== p.hab && p.hab !== 'yard' && S.unlocked.includes(h)) { p.hab = h; p.placed = false; delete p.sp; } } }; // 194 0-5: off its 꾸미기 자리 too
export const known = a => !!variantOf(a.species, a.variant);
// codex cells of a habitat: every variant of every species living there, grouped by rarity in RARITIES order. A gone look (125-A)
// only with S and only if S has it in the codex (the windows show it, the counts leave it out: c.variant.gone)
export const codexCells = (habId, S) => RARITIES.flatMap(r => SPECIES.filter(s => s.habitat === habId)
  .flatMap(s => variantsOf(s).filter(v => v.rarity === r.id && (!v.gone || S?.codex[key(s.id, v.id)])).map(v => ({ key: key(s.id, v.id), species: s, variant: v, rarity: r.id }))));
const allKeys = () => HABITATS.flatMap(h => codexCells(h.id).map(c => c.key));

const noExpand = () => Object.fromEntries(HABITATS.map(h => [h.id, 0]));
export function newGame(now) {
  const S = { schemaVersion: SCHEMA_VERSION, contentVersion: CONTENT_VERSION, hearts: 0, nextId: 1, nests: {}, slots: Array(B.slots).fill(null),
    animals: [], accs: {}, codex: {}, seen: allKeys(), colors: {}, pity: {}, album: {}, display: {}, props: [], natives: {}, paint: {}, ghost: {}, lays: {}, pet: { day: '', n: 0 }, expand: noExpand(), xp: 0, lv: 1, xpDay: '', ach: {}, title: null, stats: { hatch: 0, grown: 0, pet: 0, feed: 0, plant: 0, days: 0, lights: 0, roof: 0 }, candy: S186 ? 0 : B.candy.free, unlocked: [HABITATS[0].id], flags: { s149spring: 1, z143hill: 1, z143fork: 1, z143grove: 1, ...S186 && { s186: 1, sp194: 1 } }, myth: Object.fromEntries(MYTHIC.map(m => [m.id, {}])), visit: blank(), sky: skyBlank(), seenProps: PROPS.map(p => p.id), since: now, mailGot: [], codes: [], giftEggs: 0, giftRow: [], attend: { day: '', at: 0, n: 0 }, first: {}, cards: [], strolls: 0, scenes: {}, looks: {}, events: {}, fossil: { at: 0 }, pals: palBlank(), art: artBlank(), wild: wildBlank(), jAt: now }; // seenProps: 꾸미기's red dot for props an update adds (an older save gets today's list from here)
  const first = HABITATS[0];
  S.nests[first.id] = { t: now, eggs: Array.from({ length: B.nest.start }, () => egg(S, first.nest, B.nest.startRarity)) };
  S.guests = guestsBlank(S); // 66-1
  S.flags.q283 = 2; // 292: a new game never held 페이퍼 퀼링 (fromSave)
  S.flags.lt501 = 1; // 501 review 2: a new game builds its 석등 at r 1.35 already (no refit)
  return S;
}

// Saved JSON -> state, or null (then the caller starts a new game). Missing fields get defaults.
// 27-1: a field of the wrong type gets its default too (a hand-edited backup, a broken write); anything else that would
// throw here or in the first catch-up (tried on a copy) makes the whole save unreadable instead of a game that dies on start.
const shape = v => v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v, isObj = v => shape(v) === 'object';
// 135: a save is text from outside (a #backup= link, a file, a code). One pass before anything reads it: no __proto__ /
// constructor / prototype keys, and no <>"'` in any string (nothing the game writes has them; names go through cleanName),
// so a field shown with innerHTML (a postcard's name, an artwork's maker) cannot carry markup.
const BAD_KEY = new Set(['__proto__', 'constructor', 'prototype']);
// 254 A-3: and no bidi controls (\p{Bidi_C}: U+061C, U+200E-200F, U+202A-202E, U+2066-2069), which could turn a name round on screen
export const scrub = v => typeof v === 'string' ? v.replace(/[<>"'`]|\p{Bidi_C}/gu, '') : Array.isArray(v) ? v.map(scrub)
  : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [scrub(k), x]).filter(([k]) => !BAD_KEY.has(k)).map(([k, x]) => [k, scrub(x)])) : v; // 195 B-10 A: clean the key first, then test it
// 199 B-11 (review 7): an egg's v / pick / sp (series.js) from a save, checked in any build: a look of the egg's own kind, not gone,
// of its rarity (v: higher only from a gauge, p). Each field touched only when it is there, so a save without them keeps its bytes
export function eggMarks(e) {
  // <e346>
  // 373 (?e346): an egg shaken or swapped to 이슬 코팅 (gone now) hatches 파스텔 법랑, the look in its place (same rarity, same knock), not a new roll
  for (const x of [e.v, e.pick]) if (isObj(x) && x.variant === 'dew' && typeof x.species === 'string' && variantOf(x.species, 'dew')?.gone && variantOf(x.species, 'enamel')) x.variant = 'enamel';
  // </e346>
  const T = Object.hasOwn(EGG, e.type) ? EGG[e.type] : null, look = x => isObj(x) && typeof x.species === 'string' && typeof x.variant === 'string' && !!T && T.species.includes(x.species) && variantOf(x.species, x.variant);
  const ok = (x, r) => { const v = look(x); return !!v && !v.gone && v.rarity === r && Object.hasOwn(RANK, r) && Object.hasOwn(RANK, e.rarity) && RANK[r] >= RANK[e.rarity]; };
  if (e.pick != null) { if (ok(e.pick, e.rarity)) e.pick = { species: e.pick.species, variant: e.pick.variant }; else delete e.pick; }
  if (e.v != null) { if (ok(e.v, e.v.rarity) && (e.v.rarity === e.rarity || e.v.p === true)) e.v = { rarity: e.v.rarity, species: e.v.species, variant: e.v.variant, ...e.v.p === true && { p: true } }; else delete e.v; }
  if (e.sp != null) { e.sp = Array.isArray(e.sp) ? e.sp.filter(x => typeof x === 'string' && !!T && T.species.includes(x)) : []; if (!e.sp.length) delete e.sp; }
}
export function fromSave(raw, now) {
  const snap = raw?.layoutUndo?.snap; // 135 review: 「불러오기 전으로」 keeps JSON text (layoutOf); scrub what it holds, not its quotes
  raw = scrub(raw);
  if (raw?.layoutUndo) try { const o = scrub(JSON.parse(snap)); if (!Array.isArray(o?.p)) throw 0; raw.layoutUndo.snap = JSON.stringify(o); } catch { delete raw.layoutUndo; }
  if (!raw || typeof raw !== 'object' || !(raw.schemaVersion >= 1) || raw.schemaVersion > SCHEMA_VERSION) return null;
  try {
    const T = newGame(now), S = { ...T }; delete T.flags.s186; delete T.flags.sp194; delete T.flags.lt501; // 501 review 2: lt501 only from the save too; 214: s186 only from the save (a new game's is born with it); 218-5f: sp194 too (a new game skips the 9-1 migration)
    for (const [k, v] of Object.entries(raw)) if (!(k in T) || T[k] === null || shape(v) === shape(T[k])) S[k] = v;
    S.animals = S.animals.filter(isObj); S.props = S.props.filter(isObj);
    for (const [h, n] of Object.entries(S.nests)) if (!isObj(n) || !Array.isArray(n.eggs)) delete S.nests[h]; else n.eggs = n.eggs.filter(isObj); // advance lays it again
    S.slots = Array.from({ length: Math.max(B.slots, Math.min(S.slots.length, B.nest.slotsByLevel.at(-1)[1])) }, (_, i) => isObj(S.slots[i]?.egg) ? S.slots[i] : null);
    if (!Number.isFinite(raw.since)) S.since = Math.min(now, ...Object.values(S.codex).map(e => e?.at), ...S.animals.map(a => a.born)) || now; // 41: before 0.71, the first animal; 195 B-10 d: before the steps (mythTo16 reads it)
    for (let v = raw.schemaVersion + 1; v <= SCHEMA_VERSION; v++) MIGRATIONS[v]?.(S, now); // each step in order, oldest first
    { const known = k => { const [sp, v, x] = k.split(':'); return x === undefined && !!variantOf(sp, v); }; // 195 B-10 L: only real cells (the leaderboard and codex achievements count these keys)
      S.codex = Object.fromEntries(Object.entries(S.codex).filter(([k, e]) => known(k) && isObj(e))); S.colors = Object.fromEntries(Object.entries(S.colors).filter(([k, v]) => known(k) && Array.isArray(v))); S.seen = S.seen.filter(k => typeof k === 'string' && known(k)); }
    delete S.flags.forceSec; delete S.flags.forceSecret; // 298: the ?debug next-secret flags live in a session only; a hand-edited save or backup cannot fix the next hatch
    for (const a of S.animals) { const k = key(a.species, a.variant); if (!a.pending && variantOf(a.species, a.variant) && !S.codex[k]) S.codex[k] = { at: a.born ?? now, ...a.stage === 'adult' && { adult: a.adultAt ?? a.born ?? now } }; } // 298: a save that went back to an older build and returned: the cell its animal held is filled again (the cell only: no hearts, xp, album, notice)
    if ('tour281' in S.flags && !(Number.isInteger(S.flags.tour281) && S.flags.tour281 >= -1 && S.flags.tour281 < 1e7)) delete S.flags.tour281; // 281: -1 나중에 · the day 둘러보기 was picked
    if ('keep389' in S.flags && !(Number.isFinite(S.flags.keep389) && S.flags.keep389 > 0)) delete S.flags.keep389; // 389 ②: when the keepsake was taken
    if ('keepLog' in S.flags) S.flags.keepLog = Array.isArray(S.flags.keepLog) ? S.flags.keepLog.filter(e => Array.isArray(e) && typeof e[0] === 'string' && e[0].length <= 48 && Number.isFinite(e[1])).slice(-10) : [];
    { const m = S.flags.mv214; if (!(isObj(m) && Number.isInteger(m.n) && m.n >= 0 && m.n < 1e6)) delete S.flags.mv214; else S.flags.mv214 = { n: m.n }; } // 229 E ①: from a save, only { n } (a whole count)
    if (S186) { const moved = !raw.flags?.s186; to186(S); to194(S); const n = to203(S); // 194 0-2, 0-5; 203 D4
      if (moved) S.flags.mv214 = { n }; } // 214 (229 E ① saved): the first open with ?rc200 of a save from before it: main.js says what changed, once (it clears the flag as the card shows; the next open has s186)
    toLt501(S); // 501 ②: the 석등 grew x1.8
    { const num = (v, lo, hi) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo; // 143 C (135 audit): outside numbers in range; a save the game wrote keeps its own
      S.hearts = num(S.hearts, 0, 1e9); S.xp = num(S.xp, 0, 1e9); S.lv = Math.floor(num(S.lv, 1, 1e6));
      let top = 0; const ids = v => { if (Array.isArray(v)) v.forEach(ids); else if (isObj(v)) for (const [k, x] of Object.entries(v)) if ((k === 'id' || k === 'uid') && Number.isInteger(x)) top = Math.max(top, x); else ids(x); };
      ids(S); S.nextId = Math.max(Math.floor(num(S.nextId, 1, Number.MAX_SAFE_INTEGER)), top + 1); } // never hands out an id that is already used
    for (const a of S.animals) { const n = cleanName(a.nm); if (n) a.nm = n; else delete a.nm; if (a.fav !== true) delete a.fav; if (!(Array.isArray(a.home) && a.home.length === 2 && a.home.every(v => Number.isFinite(v) && Math.abs(v) < 1e3))) delete a.home; if (a.wd != null && !GUESTS.some(R => R.k === a.wd)) delete a.wd; } // 26-4: a backup code is text from outside; 53 home; 66-2 wd
    tidy(S); // 28-5
    tidyAff(S, now); // 170 B
    for (const [h, L] of Object.entries(S.lays)) if (!Array.isArray(L)) delete S.lays[h]; else S.lays[h] = LAY_NAMES.map((_, i) => isObj(L[i]) && typeof L[i].c === 'string' ? { n: cleanName(L[i].n) || LAY_NAMES[i], c: L[i].c, at: L[i].at } : null);
    S.mailGot = S.mailGot.filter(x => typeof x === 'string'); S.codes = S.codes.filter(x => typeof x === 'string'); S.giftEggs = Math.min(99, Math.max(0, Math.floor(S.giftEggs) || 0)); // 44
    S.giftRow = S.giftRow.filter(e => isObj(e) && Number.isInteger(e.id) && Object.hasOwn(EGG, e.type) && Object.hasOwn(B.hatch, e.rarity)).slice(0, B.nest.gifts); // 112
    for (const e of [...Object.values(S.nests).flatMap(n => n.eggs), ...S.slots.filter(Boolean).map(s => s.egg), ...S.giftRow]) eggMarks(e); // 199 B-11 review 7: any build
    { const A = S.attend; S.attend = { day: typeof A.day === 'string' ? A.day : '', at: Number.isFinite(A.at) ? A.at : 0, n: Number.isInteger(A.n) && A.n >= 0 ? A.n : 0 }; } // 41 C
    S.first = Object.fromEntries(Object.entries(S.first).filter(([, v]) => Number.isFinite(v))); // 41 D
    S.looks = Object.fromEntries(Object.entries(S.looks).filter(([k]) => Object.hasOwn(PROP, k)).map(([k, v]) => [k, (Array.isArray(v) ? v : []).filter(c => paletteOf(PROP[k])?.[c]?.[2])]).filter(([, v]) => v.length)); // 13-3
    S.cards = S.cards.filter(isObj).slice(-B.stroll.cards); S.strolls = Math.max(0, Math.floor(S.strolls) || 0); // 13-1
    S.scenes = Object.fromEntries(Object.entries(S.scenes).filter(([k, v]) => SCENES.some(s => s.id === k) && isObj(v) && Number.isFinite(v.at)).map(([k, v]) => [k, { at: v.at, sp: Object.hasOwn(SP, v.sp) ? v.sp : null }])); // 13-2
    for (const a of S.animals) if (a.stroll != null && !(isObj(a.stroll) && B.stroll.hours.includes(a.stroll.h) && Number.isFinite(a.stroll.end) && (PLACES.some(p => p.id === a.stroll.pl) || a.stroll.pl === MY.place.id))) { delete a.stroll; a.stored = true; } // a broken walk: it waits in storage
    S.fossil = { at: Number.isFinite(S.fossil.at) ? Math.min(S.fossil.at, now) : 0 }; // 14-3
    S.myth = Object.fromEntries(MYTHIC.map(m => { const M = S.myth[m.id]; return [m.id, Object.fromEntries(Object.entries(isObj(M) ? M : {}).filter(([k, v]) => k === 'bondDay' || k === 'pd' ? typeof v === 'string' && v.length < 40 : k === 'pn' ? Number.isInteger(v) && v >= 0 && v <= 9 : (MYTH_T.includes(k) || m.clues.includes(k)) && Number.isFinite(v)))]; })); // 14-1; 152 D: one per MYTHIC id (an id this build doesn't know is dropped); 158: pd / pn the unicorn's horn days
    { const n = v => Math.max(0, Math.floor(v) || 0); // 15-1: runs of events this build knows
      S.events = Object.fromEntries(Object.entries(S.events).filter(([, R]) => isObj(R) && EV[R.id] && Number.isFinite(R.start) && Number.isFinite(R.end)).map(([k, R]) => [k, { ...R,
        c: n(R.c), got: n(R.got), step: Math.min(n(R.step), EV[R.id].track.length), pets: n(R.pets), dayAt: n(R.dayAt), day: typeof R.day === 'string' ? R.day : '',
        buy: isObj(R.buy) ? Object.fromEntries(Object.entries(R.buy).map(([k, v]) => [k, n(v)])) : {}, shots: isObj(R.shots) ? R.shots : {},
        pile: typeof R.pile === 'string' ? R.pile : '', pileAt: n(R.pileAt), built: n(R.built), luck: n(R.luck),
        ...Object.fromEntries(['tk', 'tkPaid', 'sky', 'skyAt'].filter(f => R[f] != null).map(f => [f, Math.min(Number.isFinite(R[f]) ? n(R[f]) : 0, // 238 E2: capped (sky draws a lamp each)
          f === 'tk' ? EV[R.id].track.filter(s => s.ticket).length : f === 'sky' ? EV[R.id].sky?.max ?? 0 : f === 'tkPaid' ? EV[R.id].track.filter(s => s.ticket).length * (EV[R.id].ticketHearts || 0) : now)])), ...R.skyDay != null && { skyDay: typeof R.skyDay === 'string' ? R.skyDay.slice(0, 10) : '' }, ...R.hi != null && { hi: Math.min(Number.isFinite(R.hi) ? n(R.hi) : 0, now + 366 * DAY_MS) } }])); // 254 B hi: ahead kept (as S.jAt), a year at most // 238 E2: only when there
      const own = evOwned(S); // 15-2: worn event wear, known ones, no more of each than bought
      for (const a of S.animals) if (a.wear != null) { a.wear = Array.isArray(a.wear) ? [...new Set(a.wear)].filter(k => EV_ACC[k] && own[k]-- > 0) : []; if (!a.wear.length) delete a.wear; } }
    S.accs = Object.fromEntries(Object.entries(S.accs).filter(([k, n]) => ACCESSORIES[k] && Number.isInteger(n) && n > 0)); // 95: kept secret accessories, by name
    tidyVisit(S); tidySky(S); tidyPals(S); tidyGuests(S); tidyArt(S); tidyWild(S); // 16-1, 16-2, 17-1, 66-1, 17-2, 17-3
    clear143(S); // 145 B; 150: public
    if (S129 === 4) clear149(S); // 149
    if (Z143) clear143reeds(S); // 143 B
    tidyYard(S); // 184 ④ SCHEMA 15
    // <y360>
    if (Y360) tidyYards(S, tidyY); // 360: S.yards rebuilt from its known fields (another game's, a broken one: dropped); without the flag carried as it came
    // </y360>
    // 292 (283 c): 페이퍼 퀼링's slot is 호일 풍선 now and keeps its id (quilling), so animals, codex, colours and eggs come through
    // as they are; only the one-time line is owed (main.js showRet), to a save that holds one: flags.q283 1 = owed, 2 = said or not
    // needed (read off the save's own flag, past scrub above: a new game's 2 is not this save's; any other value counted afresh)
    { const f = raw.flags?.q283; S.flags.q283 = f === 1 || f === 2 ? f : S.animals.some(a => a.variant === 'quilling') || Object.keys(S.codex).some(k => k.endsWith(':quilling')) ? 1 : 2; }
    delete S.noAds; // 184 ⑤: 광고 제거 is never read from a save (a backup, a link): src/toss.js sets it each run (game.js setNoAds)
    S.schemaVersion = SCHEMA_VERSION; S.contentVersion = CONTENT_VERSION; // keys added since are not in `seen`: they show NEW
    settle(S);
    advance(structuredClone(S), now, () => 0.5);
    return S;
  } catch { return null; }
}
// 184 ④ (SCHEMA 15) S.yard: the 나의 뜰 part (game/yard.js yardPart), read with the flag on by yardIn, entry by entry against this
// save. Here, flag or not, its shape only: rebuilt from the known fields (rows that are not number rows dropped); a part that is
// not one, or another game's (since), goes. Nothing in it is read with the flag off: a build without it keeps it as it came
// 251 C: yard247 (the 247 yard whole, beside the 0.86.1-shaped yard: yard.js saveOf) is checked the same way
function tidyYard(S) { for (const f of ['yard', 'yard247']) { const y = tidyY(S, S[f]); delete S[f]; if (y) S[f] = y; } }
function tidyY(S, y) {
  if (!isObj(y) || y.v !== 1 || y.since !== S.since || !Number.isInteger(y.L) || y.L < 0 || y.L > YARD_TOP || !isObj(y.paint)
    || ![y.props, y.nat, y.stay].every(Array.isArray)) return null;
  const num = v => v === null || Number.isFinite(v), row = n => e => Array.isArray(e) && e.length === n && e.every((v, i) => n === 7 && i === 0 ? Object.hasOwn(NAT, v) : num(v));
  return { v: 1, since: y.since, L: y.L, kit: y.kit === 1 ? 1 : 0, last: y.last === 1 ? 1 : 0,
    paint: Object.fromEntries(Object.entries(y.paint).filter(([k, b]) => /^-?\d{1,2},-?\d{1,2}$/.test(k) && Number.isInteger(b) && b >= 0 && b < 64).slice(0, 2088)),
    props: y.props.filter(row(9)).slice(0, 400), nat: y.nat.filter(row(7)).slice(0, 120), stay: y.stay.filter(Number.isInteger).slice(0, 20),
    ...(Array.isArray(y.sc) && { sc: tidySc(y.sc) }), // 195 B-8 1-2: 흩뿌리기 (game/scatter.js), whole pieces in range only
    ...(isObj(y.pc) && { pc: tidyPc(y.pc), ...((y.pb === 2 || y.pb === 3) && { pb: y.pb }) }) }; // 238 E1 (?h232): 이어지는 조각 owned; 246 B · 248 D pb (yard.js yardIn)
}
// 238 E1: the highest yard step any build has (?h232: 9); a build with fewer reads a higher one as its last (yard.js yardIn), so the
// yard is kept, not dropped. pc: { brush id: pieces owned }, by shape only (a build without the brush keeps it as it came)
const YARD_TOP = 9;
export const tidyPc = pc => Object.fromEntries(Object.entries(pc).filter(([k, n]) => /^[a-z]{1,16}$/.test(k) && Number.isInteger(n) && n >= 1 && n <= 2088).slice(0, 16));
// Save migrations: MIGRATIONS[v] turns a v-1 save into a v save. A new save shape = SCHEMA_VERSION + 1 in data.js and a
// step here (fields that only need a default don't need one: newGame fills them). 1 and 2 had no steps.
const MIGRATIONS = { 3: to3, 4: to4, 5: to5, 6: to6, 7: to7, 8: to8, 9: to9, 10: to10, 11: to11, 12: S => { for (const a of S.animals) if (a.acc) a.s = 1; }, 13: mythTo13, 14: affTo14, 16: mythTo16 }; // 12 (95): a friend that hatched in a secret accessory keeps the x2 send-back (a.s), the one worn stays on it, none kept yet // 4: animals over the new room go to storage on the first advance
// 2 -> 3 (16-2): 대리석 left the launch list (-> 유리), 황금 too (-> the species' remaining legendary); every animal gets
// its variant's first colour, which also counts as seen. Codex entries move with them (the earliest date wins).
function to3(S) {
  const fix = (sp, v) => v === 'marble' ? 'glass' : v === 'gold' ? SP[sp]?.legendary[0]?.id ?? v : v;
  const move = k => { const [sp, v] = k.split(':'); return key(sp, fix(sp, v)); };
  const codex = {};
  for (const [k, e] of Object.entries(S.codex)) { const n = move(k); if (!codex[n] || e.at < codex[n].at) codex[n] = e; }
  S.codex = codex; S.seen = [...new Set(S.seen.map(move))]; S.colors = {};
  for (const e of Object.values(S.album)) e.variant = fix(e.species, e.variant);
  for (const a of S.animals) { a.variant = fix(a.species, a.variant); a.color = colorsOf(a.species, a.variant)[0]?.id ?? null; }
  for (const k of [...Object.keys(S.codex), ...S.animals.map(a => key(a.species, a.variant))]) {
    const [sp, v] = k.split(':'), c = colorsOf(sp, v)[0]; if (c) S.colors[k] = [c.id];
  }
}

// 3 -> 4 (16-3): colour ids renamed with their new looks (글리터 금빛 -> 보랏빛, 호박 젤리 노란 -> 꿀빛); display and props start empty.
function to4(S) {
  const ren = { glitter: { gold: 'violet' }, amber: { yellow: 'honey' } }, fix = (v, c) => ren[v]?.[c] ?? c;
  for (const a of S.animals) a.color = fix(a.variant, a.color);
  for (const [k, cs] of Object.entries(S.colors)) S.colors[k] = [...new Set(cs.map(c => fix(k.split(':')[1], c)))];
}

// 4 -> 5 (inbox 14): growing is a gauge. A baby's gauge = the share of the old 30 minutes it has had (the feed it may still have
// needed is no longer asked: one past 30 minutes grows on the first advance); feeds start again. Codex entries so far were all
// registered grown up (adult = at); a baby out or in storage registers its cell now. Every save gets the free 꼬마 사탕 (newGame).
function to5(S, now) {
  for (const e of Object.values(S.codex)) e.adult ??= e.at;
  for (const a of S.animals) {
    if (a.stage === 'baby') { a.g = a.pending ? 0 : Math.min(1, Math.max(0, now - a.born) / (30 * 60 * 1000)); a.gAt = now; }
    a.fed = 0; delete a.fedAt;
    if (!a.pending && known(a)) register(S, a, a.born);
  }
}

// 5 -> 6 (21-3b): every habitat starts not expanded.
function to6(S) { S.expand = { ...noExpand(), ...(S.expand || {}) }; }

// 6 -> 7 (22-1): no habitat's own trees, bushes, rocks and flowers are props yet (natives: rings done per habitat), no ground
// painted. The next time each habitat opens, its build hands them over as they stand (addNatives), at its 땅 넓히기 step.
function to7(S) { S.natives = {}; S.paint = {}; S.props = S.props.filter(p => !p.nat); }

// 7 -> 8 (23-1): the XP its codex would have given (each cell, each grown-up look), at that level without a card. What it has
// stays; buying more waits for the level as in a new game.
function to8(S) {
  const X = B.level.xp, cells = Object.values(S.codex);
  S.xp = cells.length * X.codex + cells.filter(e => e.adult != null).length * X.grown; S.lv = gardenLevel(S.xp); S.xpDay = '';
}

// 8 -> 9 (23-2): the 도전 과제 counts from what the save still shows (at least: ones sent back are gone). The goals it has met
// are done at the next advance (their XP too, one toast).
function to9(S) {
  const c = Object.values(S.codex);
  S.stats = { ...S.stats, hatch: Math.max(S.animals.length, c.length), grown: Math.max(S.animals.filter(a => a.stage === 'adult').length, c.filter(e => e.adult != null).length), days: S.xpDay ? 1 : 0 };
}
// 9 -> 10 (28-1): a 땅 넓히기 step opens a named zone along one side (zones.js), no longer a ring round the board. The
// meadow's own trees etc. past the first board go (its build plants the zones' anew: natives back to 1); in every habitat a
// prop past the open ground now, or in a zone's water, is put away (storage), and paint past the open ground goes.
function to10(S) {
  for (const hab of Object.keys(S.expand || {}).filter(h => ZONES[h])) { // a habitat not out yet (dino) has no zones
    const L = S.expand[hab] || 0, O = rectAt(hab, L), Z = zoneSet(hab, L), u = UNIT; // inbox 42 A: the zones in the world's metres, UNIT x the save's
    S.props = S.props.filter(p => !(p.nat && p.hab === hab && !inRect(BOARD0, p.x * u, p.z * u)));
    if (S.natives?.[hab] > 1) S.natives[hab] = 1;
    for (const p of S.props) if (p.hab === hab && p.placed && !p.nat && (!inRect(O, p.x * u, p.z * u, 0.5) || Z.wd(p.x * u, p.z * u, true) < (PROP[p.prop]?.r ?? 1) * sizeF(PROP[p.prop], p.sz))) p.placed = false;
    const P = S.paint?.[hab]; if (P) for (const k of Object.keys(P)) { const [i, j] = k.split(',').map(Number); if (!inRect(O, (i + 0.5) * u, (j + 0.5) * u)) delete P[k]; }
  }
}
// 10 -> 11 (inbox 42 A): the first board 1.5x (data.js UNIT). x, z stay in the old board's metres, the world is UNIT x them, so
// the board's own things (its trees, the paint's cells) stand where they stood on it. Props that touch (a fence line, a table
// and its chairs, a rail loop) would spread apart: each such group keeps its shape and moves as one, its middle where the
// middle is now (rails by whole tiles, train.js TILE); the meadow pond's water props stay in it (it moved, it did not grow).
// What still does not fit (water, a wall) the habitat moves on its first visit (S.refit: habitat.js refit)
export const MEADOW_POND = [9, 13]; // meadow/layout.js pond, in the old board's metres
function to11(S) {
  const k = UNIT - 1, g4 = v => Math.round(v / 4) * 4, R = p => (PROP[p.prop].r || 1) * sizeF(PROP[p.prop], p.sz);
  for (const hab of new Set(S.props.map(p => p.hab))) {
    const mine = S.props.filter(p => p.hab === hab && p.placed && !p.nat && p.on == null && PROP[p.prop]), groups = [];
    for (const p of mine) { const near = groups.filter(g => g.some(q => Math.hypot(q.x - p.x, q.z - p.z) < R(p) + R(q) + 0.6)); const g = [p, ...near.flat()]; for (const n of near) groups.splice(groups.indexOf(n), 1); groups.push(g); }
    for (const g of groups) {
      const pond = hab === 'meadow' && g.every(p => PROP[p.prop].water), rail = g.some(p => PROP[p.prop].rail);
      let [cx, cz] = pond ? MEADOW_POND : [g.reduce((a, p) => a + p.x, 0) / g.length, g.reduce((a, p) => a + p.z, 0) / g.length], dx = cx * k, dz = cz * k;
      if (rail) { dx = g4(dx); dz = g4(dz); }
      for (const p of g) { p.x = +((p.x + dx) / UNIT).toFixed(4); p.z = +((p.z + dz) / UNIT).toFixed(4); }
    }
  }
  tidy(S); // the ones on top of another prop: onto its spot again
  S.refit = Object.keys(ZONES);
}
export const bump = (S, k) => { S.stats ??= {}; S.stats[k] = (S.stats[k] || 0) + 1; };

const pick = (items, weight, rng) => {
  let sum = 0; for (const it of items) sum += weight(it);
  let r = rng() * sum; for (const it of items) if ((r -= weight(it)) < 0) return it;
  return items[items.length - 1];
};
export const rollRarity = (odds, rng) => pick(RARITIES.filter(r => odds[r.id] > 0), r => odds[r.id], rng).id;
const egg = (S, type, rarity) => ({ id: S.nextId++, type, rarity, parents: [null, null] });
export const layEgg = (S, type, rng) => egg(S, type, rollRarity(EGG[type].odds, rng));

// weights inside a species x rarity (BALANCE.tierWeight) and inside a variant's colours (BALANCE.color)
export const tierWeight = v => B.tierWeight[v.rarity]?.[v.tier || 'normal'] ?? 1;
export const colorWeight = c => c.seldom ? B.color.seldom : B.color.normal;
const rollColor = (spId, vId, rng) => { const cs = colorsOf(spId, vId); return cs.length ? pick(cs, colorWeight, rng).id : null; };

// Props a species likes (PROPS effect), placed in the habitat whose nest lays this egg type: that species' weight (BALANCE.attract).
// Only the species pick: rarity odds, variants and colours are never touched.
export function attract(S, type) {
  if (G190) return {}; // 199 B-11: off under ?g190 only (물어오기 instead); BALANCE.attract itself unchanged
  const h = HABITATS.find(h => h.nest === type), w = {};
  for (const p of S?.props || []) { const e = p.placed && p.hab === h?.id && PROP[p.prop]?.effect; if (e) w[e] = (w[e] || 0) + 1; }
  for (const sp in w) w[sp] = 1 + Math.min(B.attract.max, w[sp] * B.attract.per);
  return w;
}
const spWeight = (w, sp) => w[sp.id] ?? 1;

// Who can come out of an egg of this type and rarity: species by weight (even without props), then variants by tier weight within the species.
// A species with no variant of that rarity (e.g. no legendary yet) sits it out; if nobody has one, any variant.
function hatchPool(type, rarity, only = null) { // only: 199 B-11 a fetched egg's species (series.js), none of them there: all
  const all = EGG[type].species.map(id => SP[id]).filter(Boolean), some = Array.isArray(only) && all.filter(sp => only.includes(sp.id)), pool = some?.length ? some : all, live = sp => variantsOf(sp).filter(v => !v.gone); // 125-A: gone looks never hatch
  const has = pool.filter(sp => live(sp).some(v => v.rarity === rarity));
  return (has.length ? has : pool).map(sp => {
    const vs = live(sp).filter(v => v.rarity === rarity);
    return { sp, vs: vs.length ? vs : live(sp) };
  });
}
const owned = (S, k) => !!S.codex[k] || S.animals.some(a => key(a.species, a.variant) === k);
// 69-1 전설 중복 보호 (RARITIES guard): while a look of that rarity is missing, only the missing ones, each at its usual share
// (species weight x its tier share); all owned: the table as is. The rarity itself was rolled before (odds and gauges unchanged).
const tw = vs => vs.reduce((s, v) => s + tierWeight(v), 0);
function guarded(S, pool) {
  const miss = pool.map(x => ({ ...x, all: x.vs, vs: x.vs.filter(v => !owned(S, key(x.sp.id, v.id))) })).filter(x => x.vs.length);
  return miss.length ? miss : pool;
}
export function rollHatch(S, e, rng) {
  let pool = hatchPool(e.type, e.rarity, e.sp); const w = attract(S, e.type); if (!pool.length) return null;
  if (RAR[e.rarity]?.guard) pool = guarded(S, pool);
  const { sp, vs } = pick(pool, x => spWeight(w, x.sp) * (x.all ? tw(x.vs) / tw(x.all) : 1), rng);
  const pm = B.preferMissing, v = pick(vs, v => tierWeight(v) * (pm.on && !owned(S, key(sp.id, v.id)) ? pm.weight : 1), rng);
  return { species: sp.id, variant: v.id };
}
// Probability table of an egg type (for the ?debug screen; later the public odds page). Same pool as rollHatch, preferMissing off,
// nothing owned (69-1: a guard rarity then gives the missing looks first; oddsInfo.guard says how many this save still has to get).
// colors: each colour's share inside its variant. S: count that save's placed props (attract); without it, no props.
export function eggTable(type, S) {
  const aw = attract(S, type);
  const T = EGG[type], sum = RARITIES.reduce((s, r) => s + (T.odds[r.id] || 0), 0);
  return RARITIES.filter(r => T.odds[r.id] > 0).map(r => {
    const p = T.odds[r.id] / sum, pool = hatchPool(type, r.id), sw = pool.reduce((s, x) => s + spWeight(aw, x.sp), 0);
    return { rarity: r, p, hatch: B.hatch[r.id] * T.hatchScale,
      variants: pool.flatMap(({ sp, vs }) => {
        const w = vs.reduce((s, v) => s + tierWeight(v), 0);
        return vs.map(v => {
          const cs = colorsOf(sp.id, v.id), cw = cs.reduce((s, c) => s + colorWeight(c), 0);
          return { species: sp, variant: v, p: p * spWeight(aw, sp) / sw * tierWeight(v) / w, colors: cs.map(c => ({ color: c, p: colorWeight(c) / cw })) };
        });
      }) };
  });
}

// Shard gauges (BALANCE.pity) of an egg type, and the rarity they guarantee for the next egg (the rarest full one) or null.
// 75: each egg kind has its own gauges (data.js EGG_TYPES pity; today all BALANCE.pity)
export const pityOf = type => EGG[type]?.pity ?? B.pity;
export const shards = (S, type) => Object.fromEntries(Object.keys(pityOf(type)).map(k => [k, S.pity[type]?.[k] || 0]));
export function sureRarity(S, type) {
  const P = shards(S, type); let top = null;
  const T = pityOf(type);
  for (const k in T) if (P[k] >= T[k] && (!top || RANK[k] > RANK[top])) top = k;
  return top;
}

// Crack an egg: its rarity (raised to the guaranteed one when a gauge is full), the variant, its colour, the gauges, the secret accessory.
// A guaranteed rarity picks evenly among that rarity's variants nobody has yet (all of them if none is missing); tiers don't count there.
// 149: a guaranteed or gift legendary is rolled as an ordinary legendary egg instead (rollHatch: the 69-1 guard, species first).
// Gauges: +1 each, except a gauge whose rarity (or better) came out, which empties. Every egg counts, the first one too.
export const crackRarity = (S, e) => { const top = e.gift || S.slots.some(s => s && s.egg !== e && s.egg.type === e.type && s.egg.v?.p) ? null : sureRarity(S, e.type), sure = !!top && RANK[top] >= RANK[e.rarity]; return { sure, rarity: sure ? top : e.rarity }; }; // 44: a gift egg leaves the gauges alone; 199 B-11: nor an egg whose kind has one shaken to the gauge's rarity (v.p) waiting
export function choose(S, e, rarity, sure, rng) { // the look an egg of this rarity gives (199 B-11 흔들어 보기 rolls it early, series.js shake)
  if ((sure || e.gift) && rarity === 'legendary') return rollHatch(S, { ...e, rarity }, rng); // 149: as an ordinary legendary egg (its 69-1 guard: missing first, species first; a horse with two legends is not 2 in 7)
  if (sure || e.gift) { // 93-1: a gift egg (no pity) also picks one not owned yet first
    const all = hatchPool(e.type, rarity, e.sp).flatMap(({ sp, vs }) => vs.map(v => ({ species: sp.id, variant: v.id })));
    const miss = all.filter(p => !owned(S, key(p.species, p.variant))), from = miss.length ? miss : all;
    return from[Math.floor(rng() * from.length)];
  }
  return rollHatch(S, e, rng);
}
// 199 B-11 (written only under ?g190, honoured by any build): pick, a series cell swapped for stamps (a gift egg); v, the look an
// egg was shaken to: what it hatches, always (p: that rarity came from a full gauge, which the hatch then empties)
const fixed = (e, rarity) => [e.v?.rarity === rarity && e.v, e.pick].find(x => x && variantOf(x.species, x.variant)?.rarity === rarity);
export function crack(S, e, now, rng = Math.random, forced = false) { // forced: true a secret for sure (?debug 다음 알 시크릿, game.hatch); 'sec' the series secret (263 B)
  const { sure, rarity } = e.v ? { sure: e.v.p === true, rarity: e.v.rarity } : crackRarity(S, e), f = fixed(e, rarity);
  let r = f ? { species: f.species, variant: f.variant } : choose(S, e, rarity, sure, rng);
  if (!r) return null;
  let sec = false;
  // <sec263> 263 B · 267 B ⑦: a series cell's hatch (not a gift egg: picks, swaps, every gift: gift, gv mail·code·walk) turns into its series' secret at SEC263_P;
  // rarity and pity stay the cell's. Without the flag no rng call is added (the block is not in the release build)
  { const sv = SEC263 && !e.gift && !e.gv && secFor(r.species, r.variant); sec = !!sv && (forced === 'sec' || rng() < SEC263_P); if (sec) r = sv; }
  // </sec263>
  r = { ...r, color: rollColor(r.species, r.variant, rng) };
  const before = shards(S, e.type), P = e.gift ? { ...before } : S.pity[e.type] = { ...before };
  if (!e.gift) for (const k in pityOf(e.type)) P[k] = RANK[rarity] >= RANK[k] ? 0 : P[k] + 1;
  const accs = Object.keys(ACCESSORIES);
  const acc = (forced === true || rng() < B.secret.chance) ? accs[Math.floor(rng() * accs.length)] : null;
  const newAcc = !!acc && !S.album[acc]; // first time this accessory turns up: the reveal card says 새 치장!
  if (newAcc) S.album[acc] = { species: r.species, variant: r.variant, color: r.color, at: now };
  return { ...r, rarity, sure, acc, newAcc, ...sec && { sec }, shards: { before, after: { ...P } } };
}

// Everything an egg type can give, in one place: the ?debug screen now, the public odds page when eggs are sold.
// segments: odds of the next egg in each gauge state. Under a full gauge, the rarities below it become that rarity and
// the ones above keep their odds; a guaranteed rarity picks variants not owned yet first. Otherwise variants are even.
export function oddsInfo(type, S) {
  const base = eggTable(type, S), PT = pityOf(type), keys = Object.keys(PT).sort((a, b) => RANK[a] - RANK[b]);
  const seg = k => base.map(r => {
    const i = RANK[r.rarity.id], p = !k || i > RANK[k] ? r.p : i < RANK[k] ? 0 : base.filter(b => RANK[b.rarity.id] <= i).reduce((s, b) => s + b.p, 0);
    return { rarity: r.rarity, p, missingFirst: !!k && i === RANK[k] };
  }).filter(r => r.p > 0);
  const accs = Object.entries(ACCESSORIES);
  return {
    egg: EGG[type], base,
    segments: [{ when: null, odds: seg(null) }, ...keys.map(k => ({ when: RAR[k], target: PT[k], odds: seg(k) }))],
    gauges: keys.map(k => ({ rarity: RAR[k], target: PT[k], have: S ? shards(S, type)[k] : 0 })),
    guard: RARITIES.filter(r => r.guard).map(r => { const pool = hatchPool(type, r.id), g = S ? guarded(S, pool) : pool;
      return { rarity: r, all: pool.reduce((n, x) => n + x.vs.length, 0), missing: g === pool && S ? 0 : g.reduce((n, x) => n + x.vs.length, 0) }; }),
    secret: { chance: B.secret.chance, accessories: accs.map(([id, a]) => ({ id, name: a.name, p: B.secret.chance / accs.length })) },
  };
}

// Growing up (inbox 14): a baby's gauge fills in BALANCE.grow.time (its variant's rarity) while it is out: not on the reveal card,
// not in storage, not held by a 꼬마 사탕. Petting (a tap that gives a heart) and feeding add to it. a.g is the gauge as of a.gAt:
// bank() before anything that starts or stops it.
export const growTime = a => B.grow.time[variantOf(a.species, a.variant)?.rarity] ?? B.grow.time.common;
export const growing = a => a.stage === 'baby' && !a.pending && !a.stored && !a.hold;
export const gauge = (a, now) => Math.min(1, (a.g || 0) + (growing(a) ? Math.max(0, now - (a.gAt ?? now)) / growTime(a) : 0));
const bank = (a, now) => { a.g = gauge(a, now); a.gAt = now; };
// the codex cell of an animal that is now the player's (out of the reveal card, or found in an old save): registered, NEW.
// gift (inbox 38): out of the reveal card, a cell filled for the first time gives B.codexHeart hearts (not an old save, not growing up)
function register(S, a, at, gift) {
  const k = key(a.species, a.variant), h = HABITATS.find(x => x.nest === a.egg)?.id; if (S.codex[k]) return false;
  S.codex[k] = h ? { at, h } : { at }; S.seen = S.seen.filter(x => x !== k); S.xp += B.level.xp.codex; if (gift) S.hearts += B.codexHeart; return true;
}

// inbox 31: the time between nest eggs. A new game's first BALANCE.nest.early.n eggs (hatched, in a slot or in a nest) come faster
const had = S => (S.stats?.hatch || 0) + (S.stats?.release || 0) + S.slots.filter(Boolean).length + Object.values(S.nests).reduce((s, n) => s + n.eggs.length, 0);
export const eggGap = S => [].concat(B.nest.early).find(t => had(S) < t.n)?.every ?? B.nest.every; // early: one step or a list of them (41 D)
// Catch up to `now`: nests lay, babies whose gauge is full grow up (their adult look goes in the codex),
// storage keeps each habitat at maxVisible, habitats unlock. Returns what happened, for the UI.
export function advance(S, now, rng = Math.random) {
  const ev = [];
  for (const h of HABITATS) {
    if (!h.nest || !h.ready || !S.unlocked.includes(h.id)) continue;
    // 176: a 0.75 save had the jungle in unlocked while it was held (no nest made, no onUnlock eggs): its nest starts with one egg
    const n = S.nests[h.id] ??= { t: now, eggs: h.id === 'dino' ? [layEgg(S, h.nest, rng)] : [] };
    if (n.t > now) n.t = now; // clock went back
    for (let g; n.eggs.length < B.nest.max && now - n.t >= (g = eggGap(S)); ) { n.t += g; n.eggs.push(layEgg(S, h.nest, rng)); ev.push({ type: 'egg', habitat: h.id }); }
    if (n.eggs.length >= B.nest.max) n.t = now; // a full nest doesn't bank time
  }
  strollBack(S, now, ev, rng);
  for (const a of S.animals) {
    if (!growing(a) || gauge(a, now) < 1) continue;
    a.adultAt = Math.min(now, (a.gAt ?? now) + Math.max(0, 1 - (a.g || 0)) * growTime(a)); // when it filled (offline: earlier)
    a.stage = 'adult'; a.g = 1; a.card = true;
    register(S, a, a.adultAt); const e = S.codex[key(a.species, a.variant)], isNew = e.adult == null; if (isNew) e.adult = a.adultAt;
    S.xp += B.level.xp.grown; bump(S, 'grown'); ev.push({ type: 'grown', animal: a, isNew });
  }
  affTick(S, now, ev); // 170 B
  ev.push(...enforceCap(S));
  HABITATS.forEach((h, i) => { if (i && h.ready && !S.unlocked.includes(h.id) && unlockInfo(S, h.id).met) { S.unlocked.push(h.id); settle(S);
    if (h.nest && h.ready && !S.nests[h.id]) S.nests[h.id] = { t: now, eggs: Array.from({ length: B.nest.onUnlock }, () => layEgg(S, h.nest, rng)) }; // inbox 31: eggs to start with
    ev.push({ type: 'unlock', habitat: h.id }); } });
  if (YARD && !S.unlocked.includes('yard') && unlockInfo(S, 'yard').met) { S.unlocked.push('yard'); if (YD247) S.flags = { ...S.flags, y247: 1 }; ev.push({ type: 'unlock', habitat: 'yard' }); } // 182 ④
  const day = dayOf(now); if (S.xpDay !== day && !backDay(S, now)) { S.xpDay = day; S.xp += B.level.xp.login; bump(S, 'days'); } // the day's first visit (or the game left open past midnight)
  for (const a of newlyDone(S)) { S.ach = { ...S.ach, [a.id]: now }; S.xp += B.level.xp.achieve; ev.push({ type: 'achieve', id: a.id }); } // 23-2
  wholeTick(S, ev); // 66-3
  firstCheck(S, now, ev, rng); // 41 D
  if (TUT228) first2Check(S, now, ev); // 236 B
  evTick(S, now, rng); // 15-1
  mythTick(S, now, ev, rng); // 14-1
  visitTick(S, now, ev); // 16-1
  palTick(S, now, ev); // 17-1
  artTick(S, now, ev); // 17-2
  wildTick(S, now, ev); // 17-3
  const L = gardenLevel(S.xp); if (L > S.lv) { ev.push({ type: 'level', from: S.lv, level: L, unlocks: unlocksBetween(S.lv, L) }); S.lv = L; }
  while (S.slots.length < slotsAt(S.lv)) S.slots.push(null); // 112: a level's new hatch slot (a save keeps any it had)
  return ev;
}

// 23-1 정원사 레벨 (BALANCE.level): the level of this much XP, the XP a level starts at, what a level lets the player buy
const LV = B.level;
export const xpAt = L => L <= LV.at.length ? LV.at[L - 1] : LV.at.at(-1) + (L - LV.at.length) * LV.after;
export const gardenLevel = xp => { let L = 1; while (L < LV.at.length && xp >= LV.at[L]) L++; return L < LV.at.length ? L : L + Math.floor((xp - LV.at.at(-1)) / LV.after); };
const SET_OF = Object.fromEntries(SETS.flatMap(s => s.props.map(p => [p, s.id])));
const NEED = Object.fromEntries(Object.entries(LV.unlock).flatMap(([L, list]) => list.map(k => [k, +L])));
export const needFor = k => { const [kind, id] = k.split(':'); return NEED[k] ?? (kind === 'prop' && SET_OF[id] ? NEED['set:' + SET_OF[id]] : null) ?? 1; }; // 'prop:barn', 'brush:sand', 'expand:3'
export const can = (S, k) => gardenLevel(S.xp || 0) >= needFor(k);
export const unlocksBetween = (from, to) => Object.entries(LV.unlock).filter(([L]) => +L > from && +L <= to).flatMap(([, list]) => list);

// Habitat cap: maxVisible animals out, and each zone's room (HABITATS room: every animal counts at its adult body size),
// both grown by 땅 넓히기 (BALANCE.expand).
export const levelOf = (S, habId) => S.expand?.[habId] || 0;
const yL = S => Math.min(levelOf(S, 'yard'), YARD_B.cells.length - 1); // 182 ④ the yard's own steps (YARD_B)
export const capOf = (S, habId) => { if (habId === 'yard') return YARD_B.animals[yL(S)]; const L = levelOf(S, habId); return L ? B.expand.visible[L - 1] : B.maxVisible; };
export const decorCap = (S, habId) => { if (habId === 'yard') return YARD_B.props[yL(S)]; const L = levelOf(S, habId); return L ? B.expand.decor[L - 1] : B.decor.max; }; // props placed at once
export const roomOf = (S, h, zone) => { const L = levelOf(S, h.id), r = h.room?.[zone]; return r == null ? null : r * (L ? B.expand.room[L - 1] : 1); };
export const zoneOf = a => MODELS[SP[a.species]?.model]?.move;
export const need = a => { const m = MODELS[SP[a.species]?.model]; return m ? bodyArea(m.adult) : 0; };
export const outIn = (S, habId) => S.animals.filter(a => !a.stored && !a.pending && known(a) && habitatOf(a) === habId);
const used = (out, zone) => out.reduce((s, b) => s + (zoneOf(b) === zone ? need(b) : 0), 0);
const over = (S, h, out, zone) => { const r = roomOf(S, h, zone); return r != null && used(out, zone) > r + 1e-6; };
// can `a` come out into its habitat now (from the reveal card or storage)?
// A home not open yet (a pond hatchling while the pond is shut, inbox 20) never fits: it waits in storage. Guests have a.hab.
export function fits(S, a) {
  const h = HAB[habitatOf(a)], out = outIn(S, h?.id).filter(b => b !== a);
  return !!h && S.unlocked.includes(h.id) && out.length < capOf(S, h.id) && !over(S, h, [...out, a], zoneOf(a));
}
// Over the cap in a habitat (an old save, a smaller room): the oldest adults go to storage (still in the codex), from the zone
// that is over first. Babies always stay out; pending ones aren't out yet.
function enforceCap(S) {
  const ev = [];
  for (const h of HABITATS) {
    const out = outIn(S, h.id), adults = out.filter(a => a.stage === 'adult').sort((a, b) => a.adultAt - b.adultAt);
    for (;;) {
      const zone = ['swim', 'walk'].find(z => over(S, h, out, z));
      if (!zone && out.length <= capOf(S, h.id)) break;
      const i = adults.findIndex(a => !zone || zoneOf(a) === zone); if (i < 0) break;
      const [a] = adults.splice(i, 1); out.splice(out.indexOf(a), 1); a.stored = true; delete a.home; ev.push({ type: 'stored', animal: a });
    }
  }
  return ev;
}

// Next habitat's lock: a fixed number of the previous one's codex cells (138-A) + hearts (a threshold, not spent). Once open, open for good.
export function unlockInfo(S, habId) {
  if (habId === 'yard') return { open: S.unlocked.includes('yard'), met: S186 ? !!S.flags.end170 || ['done', 'skip', 'again'].includes(S.flags.tut181) || (S.stats?.hatch || 0) >= 3 : (S.lv || 1) >= YARD_B.level, level: YARD_B.level }; // 182 ④ free at its level; 194 0-6 (5-1): the first day, once the tutorial is over
  const i = HABITATS.findIndex(h => h.id === habId), prev = HABITATS[i - 1];
  if (i <= 0) return { open: true, met: true };
  const cells = codexCells(prev.id).length, have = codexCells(prev.id).filter(c => S.codex[c.key]).length;
  const need = B.unlock.need[habId], friends = i === 1 ? B.unlock.friends : null, got = S.stats?.hatch || 0; // 92-2: the second habitat also at `friends` hatched
  return { open: S.unlocked.includes(habId), met: cells > 0 && have >= need && S.hearts >= B.unlock.hearts || friends > 0 && got >= friends, prev, have, need, hearts: B.unlock.hearts, friends, got };
}

// Player actions. Each returns something falsy when it can't happen.
// An egg from the nest (that one, or the oldest) into the first empty hatch slot.
export const firstEgg = S => !S.stats.hatch && !S.animals.length && S.slots.every(s => !s); // inbox 61 B: nothing hatched yet, nothing in a slot
// 112: hatch slots at garden level L (BALANCE.nest.slotsByLevel)
export const slotsAt = L => B.nest.slotsByLevel.filter(([l]) => L >= l).at(-1)[1];
// 112 선물 알: the first egg of the gift row (eggs given over a full nest) straight into an empty slot
export function takeGift(S, now) {
  const i = S.slots.indexOf(null); if (i < 0 || !S.giftRow.length) return -1;
  const e = S.giftRow.shift(); S.slots[i] = { egg: e, start: now, end: now + hatchMs(S, e) }; return i;
}
// 112 놓아주기: nest eggs let go for hearts (BALANCE.nest.release). Never cracked, so the shard gauges don't count them; gifts stay
export const canLetGo = e => !e.gift && !e.gv && !e.now && !e.v; // 199 B-11: a shaken egg is never sold
export function letGo(S, habId, ids, now) {
  const n = S.nests[habId]; if (!n) return null;
  const out = n.eggs.filter(e => ids.includes(e.id) && canLetGo(e)); if (!out.length) return null;
  if (n.eggs.length >= B.nest.max) n.t = now; // as takeEgg: the wait for the next egg starts now
  n.eggs = n.eggs.filter(e => !out.includes(e));
  const hearts = out.reduce((s, e) => s + (B.nest.release[e.rarity] || 0), 0);
  S.hearts += hearts; S.stats.release = (S.stats.release || 0) + out.length;
  return { n: out.length, hearts };
}
export function takeEgg(S, habId, now, eggId) {
  const n = S.nests[habId], i = S.slots.indexOf(null), j = !n ? -1 : eggId == null ? 0 : n.eggs.findIndex(e => e.id === eggId);
  if (j < 0 || j >= n.eggs.length || i < 0) return -1;
  if (n.eggs.length >= B.nest.max) n.t = now; // the hour to the next egg starts now
  const [e] = n.eggs.splice(j, 1);
  const first = firstEgg(S); // inbox 61 B: a new save's very first egg is ready at once (바로 깨기), and the next one is laid now
  if (first) n.t = Math.min(n.t, now - eggGap(S)); // (「둥지에 다음 알이 있어요」); from the second on, the usual waits
  const fast = B.nest.fast?.[(S.stats.hatch || 0) + S.slots.filter(Boolean).length]; // 92-1: a new save's first eggs (hatched + in slots before this one)
  S.slots[i] = { egg: e, start: now, end: first || e.now ? now : now + (fast ?? hatchMs(S, e)) };
  return i;
}
// A ready slot cracks. The animal waits (pending) for the reveal card's answer, so a reload shows the same card again.
// Its colour counts as seen now (the card is what shows it), so sending it back keeps the colour; newColor marks the card.
export function hatch(S, i, now, rng = Math.random, forced = false) {
  const s = S.slots[i]; if (!s || now < s.end) return null;
  const c = crack(S, s.egg, now, rng, forced); if (!c) return null;
  const a = { id: S.nextId++, species: c.species, variant: c.variant, color: c.color, acc: c.acc, egg: s.egg.type, parents: s.egg.parents, stage: 'baby', born: now,
    g: 0, gAt: now, fed: 0, adultAt: null, stored: false, heartAt: 0, pending: true };
  if (c.acc || c.sec) a.s = 1; // 95: hatched a secret (x2 on sending back, whatever it wears later); 263 B · 267 B ⑥ the series secret too
  a.pe = peOf(a.id, now); // 17-1 성격
  const seen = a.color && (S.colors[key(a.species, a.variant)] ??= []);
  if (seen && !seen.includes(a.color)) { seen.push(a.color); a.newColor = true; }
  S.animals.push(a); S.slots[i] = null; bump(S, 'hatch');
  return { animal: a, ...c, egg: s.egg };
}
// reveal card: NEW = nobody like it yet; already in the codex = it may go back for hearts (from the card or storage)
export const isNew = (S, a) => !S.codex[key(a.species, a.variant)] && !S.animals.some(b => b !== a && !b.wd && b.species === a.species && b.variant === a.variant);
// 66-2: a settled guest (wd) is a friend, never sent back for hearts
export const canSendBack = (S, a) => !!(a?.pending || a?.stored) && !a.stroll && !a.wd && !!S.codex[key(a.species, a.variant)];
export const sendBackHearts = a => (B.sendBack[variantOf(a.species, a.variant)?.rarity] || 0) * (a.s ? B.secret.sendBackX : 1);
// out into its habitat (growing starts now) if it fits, or into storage, or back for hearts (never shards)
// (both register its codex cell: it is the player's now)
export function release(S, id, now) {
  const a = S.animals.find(a => a.id === id && a.pending); if (!a || !fits(S, a)) return null;
  bank(a, now); a.pending = false; a.born = now; delete a.newColor; register(S, a, now, true);
  return { animal: a, events: enforceCap(S) };
}
// 보관함: from the reveal card (it is registered now) or from the habitat; growing waits while it is stored
export function store(S, id, now) {
  const a = S.animals.find(a => a.id === id && !a.stored); if (!a) return null;
  bank(a, now);
  if (a.pending) { a.pending = false; a.born = now; delete a.newColor; register(S, a, now, true); }
  a.stored = true; delete a.home; return a;
}
// inbox 53: where a hand put it inside a closed fence (habitat.js letGo: a land of ROOM or more, not the board's main one); null: none.
// walk.js starts it there while that is still such a land
export function setHome(S, id, home) {
  const a = S.animals.find(a => a.id === id); if (!a) return;
  if (home) a.home = home.map(v => Math.round(v * 10) / 10); else delete a.home;
}
export function unstore(S, id, now) {
  const a = S.animals.find(a => a.id === id && a.stored && !a.stroll); if (!a || !fits(S, a)) return null;
  bank(a, now); a.stored = false; return a;
}
// 13-1 산책: a friend (out or in storage, not on a walk) goes for B.stroll.hours h. While away it is stored (out of the habitat,
// not growing, not sent back) with a.stroll = { start, end, h, pl (PLACES id), ln (its line) }. At `end` advance pays once (the
// walk is gone after), writes a postcard in S.cards and puts it back out if it fits, else in storage. Clock back: end <= now + h
export const strollCap = S => B.stroll.slots.filter(([L]) => (S.lv || 1) >= L).at(-1)[1];
export const strolling = S => S.animals.filter(a => a.stroll);
export function sendStroll(S, id, h, now, rng = Math.random, pl = null) { // pl: 14-1 the 불의 언덕 (mythHill), else picked here
  const a = S.animals.find(a => a.id === id && !a.pending && !a.stroll && known(a));
  if (!a || !B.stroll.hours.includes(h) || strolling(S).length >= strollCap(S) || (pl != null && (pl !== MY.place.id || !mythHill(S)))) return null;
  bank(a, now); a.stored = true; delete a.home;
  a.stroll = { start: now, end: now + h * 3600e3, h, pl: pl ?? PLACES[Math.floor(rng() * PLACES.length)].id, ln: Math.floor(rng() * 3) };
  return a;
}
function strollBack(S, now, ev, rng) {
  for (const a of S.animals.filter(a => a.stroll).sort((a, b) => a.stroll.end - b.stroll.end)) {
    const w = a.stroll; w.end = Math.min(w.end, now + w.h * 3600e3); if (now < w.end) continue;
    const R = B.stroll, prop = rng() < R.prop[w.h] ? STROLL_PROPS[S.strolls % STROLL_PROPS.length] : null;
    const got = give(S, { hearts: Math.round(R.hearts[w.h] * (AFF.on && affLevel(a, w.end) >= 10 ? B.aff.gift : 1)), candy: R.candy[w.h], prop }, now, rng, habitatOf(a)); // 170 B: 단짝 a little more
    if (a.stage !== 'baby' || a.hold) (a.j ??= { p: 0, l: 0 }).p += w.h * B.aff.stroll; // 170 B (a growing baby: its gauge)
    if (got.prop) S.strolls++;
    delete a.stroll; bank(a, w.end); a.stored = !fits(S, a);
    const card = { id: S.nextId++, a: a.id, sp: a.species, v: a.variant, c: a.color, acc: a.acc, st: a.stage, nm: callName(a), pl: w.pl, ln: w.ln, h: w.h, at: w.end, hearts: got.hearts, candy: got.candy, prop: got.prop, new: true };
    S.cards.push(card); if (S.cards.length > R.cards) S.cards.splice(0, S.cards.length - R.cards);
    ev.push({ type: 'strollBack', animal: a, card });
    const F = S.myth[MY.id]; if (w.pl === MY.place.id && F.got && !F.hair) { F.hair = w.end; card.myth = MY.hair; ev.push({ type: 'myth', what: 'hair', id: MY.id }); } // 14-1
    for (const m of MYTHIC) { const M = S.myth[m.id], k = m.clues[0]; // 158: a walk of one of its habitat's friends, sent after its 발견, brings the first clue
      if (m !== MY && habitatOf(a) === m.habitat && w.start >= M.got && !M[k] && mythStage(S, now, m.id) === 'altar') { M[k] = w.end; card.myth = m.cl[0][0]; ev.push({ type: 'myth', what: k, id: m.id }); } }
  }
}
// 14-1 신수의 부름 (data.js MYTHIC, PACE myth). S.myth[id], one per MYTHIC (152 D; 12 and before: the firemane's right in S.myth,
// mythTo13): seen (the faint fire prints tapped), fire (a campfire out in the meadow since), trace (the burnt hoofprints came), got
// (they were tapped: page 1, the 옛 제단, the 불의 언덕 opens), its clues (MYTHIC clues; the firemane's hair / play / big: the altar's
// 3 lit), called (부르기), arrive (that night), here (it came), shown (its coming seen: the cutscene or 돌아왔어요), bond, bondDay,
// settled, read (pages read, bits). Timestamps but bond, read, bondDay. Not in S.animals: no seat, no 보관함, no walk, no
// send-back, never from an egg. 199 A (188): one story at a time, picked evenly from the open ones (mythPick) into come (its
// prints' time); fire / trace and the altar's 3 are the firemane's own; 158: the others' 발견 is one tap (seen and got), their clues MYTHIC152
const MY = MYTHIC[0], BIG_IDS = BIGS.split(' ');
const MYTH_T = ['come', 'seen', 'fire', 'trace', 'got', 'hair', 'play', 'big', 'called', 'arrive', 'here', 'shown', 'bond', 'settled', 'read'];
function mythTo13(S) { if (Object.keys(S.myth).some(k => k === 'bondDay' || MYTH_T.includes(k))) S.myth = { [MY.id]: S.myth }; } // 12 -> 13 (152 D); a nested one has none of those keys: twice = once
const at6 = (t, d) => { const x = new Date(t); x.setHours(6, 0, 0, 0); x.setDate(x.getDate() + d); return +x; }; // 06:00, d days after t's day
const myOf = id => MYTHIC.find(m => m.id === id), open = (S, m) => m === MY || S.unlocked.includes(m.habitat); // the meadow's first: always
// its turn: picked (come), its habitat open
export const mythTurn = (S, m) => !HOLD.myth && S.myth[m.id]?.come != null && open(S, m);
// 199 A: the next pick, 06:00 B.myth.day days after S.since (the first) or the day the last one settled
export const mythNext = S => at6(Math.max(S.since ?? 0, ...MYTHIC.map(m => S.myth[m.id]?.settled ?? 0)), B.myth.day);
// the faint fire prints (its 발견): from come; one not picked yet waits for the next pick (ui/myth.js waitLine)
export const mythPrints = (S, id = MY.id) => S.myth[id]?.come ?? mythNext(S);
function mythPick(S, now, rng) { // none going and its time: one of the open ones not come yet, each as likely; none open waits for the first tick one is
  if (HOLD.myth || now < mythNext(S) || MYTHIC.some(m => S.myth[m.id]?.come != null && !S.myth[m.id].settled)) return;
  const c = MYTHIC.filter(m => S.myth[m.id] && S.myth[m.id].come == null && !S.myth[m.id].settled && open(S, m));
  if (c.length) S.myth[c[Math.floor(rng() * c.length)].id].come = mythNext(S);
}
// 190 A4 / 199 A Q5: one clue of id's filled from outside (k, or its first empty one); one not come yet keeps it till it comes
export function mythStep(S, id, now, k) {
  const m = myOf(id), M = S.myth[id]; if (HOLD.myth || !m?.step || !M || M.called || M.settled) return null;
  k ??= m.clues.find(c => !M[c]); if (!m.clues.includes(k) || M[k]) return null;
  M[k] = now; return k;
}
// 15 -> 16 (199 A): a save from the turns rule: the ones whose prints came then get come = that time (a story going keeps going); once.
// Values only (HOLD's mythTurn still shows none); a broken one (a gap before it) keeps its seen as come
function mythTo16(S, now) {
  const due = m => { const prev = MYTHIC.slice(0, MYTHIC.indexOf(m)), b = prev.length ? S.myth[prev.at(-1).id]?.settled : S.since;
    return { turn: open(S, m) && prev.every(p => S.myth[p.id]?.settled), t: Number.isFinite(b) ? at6(b, B.myth.day) : NaN }; };
  for (const m of MYTHIC) S.myth[m.id] ??= {}; // a 12 save's empty flat field became none (fromSave adds it after): here first, so twice = once
  const no = m => isObj(S.myth[m.id]) && S.myth[m.id].come == null;
  for (const m of MYTHIC.filter(no)) { const M = S.myth[m.id]; if (M.seen) S.myth[m.id] = { come: Math.min(M.seen, due(m).t) || M.seen, ...M }; } // come before seen, as in a game that had come
  if (MYTHIC.some(m => S.myth[m.id]?.come != null && !S.myth[m.id].settled)) return; // one going: the rest wait for mythPick
  const m = MYTHIC.find(m => no(m) && !S.myth[m.id].settled && due(m).turn && now >= due(m).t); if (m) S.myth[m.id].come = due(m).t; // its turn came, not tapped yet
}
export const NIGHT = [20, 5]; // the night's hours: 부르기 (mythCall, the others only then), 167 「신수란?」 says them
export const mythNight = t => { const h = new Date(t).getHours(); return h >= NIGHT[0] || h < NIGHT[1]; };
// null (nothing yet, or not its turn) | 'prints' | 'fire' (a campfire's night to wait) | 'trace' | 'altar' (the 3) | 'ready' (부르기) | 'called' | 'guest' | 'home'
export function mythStage(S, now, id = MY.id) {
  const m = myOf(id); if (!m || !mythTurn(S, m)) return null; // inbox 65 (HOLD), 152 D
  const M = S.myth[id];
  if (M.settled) return 'home'; if (M.here) return 'guest'; if (M.called) return 'called';
  if (M.got) return m.clues.every(k => M[k]) ? 'ready' : 'altar';
  if (M.trace) return 'trace'; if (M.seen) return 'fire';
  return now >= mythPrints(S, id) ? 'prints' : null;
}
export const mythHill = S => !!S.myth[MY.id].got && !S.myth[MY.id].hair && !S.animals.some(a => a.stroll?.pl === MY.place.id); // 불의 언덕 open (one walk at a time)
export const altarOf = S => S.props.find(p => p.prop === 'myth_altar' && p.placed && p.hab === MY.habitat);
const playNear = S => { const A = altarOf(S); return !!A && S.props.some(p => p.placed && p.hab === MY.habitat && PROP[p.prop]?.use && Math.hypot(p.x - A.x, p.z - A.z) < 12); };
const guestOf = m => m.guest ?? B.myth.guest; // 158: the new ones their own (6), the firemane PACE's
function bondUp(S, now, ev, id) { // one a day (a pet, or a play prop near the altar on a day the game is open); days missed just wait
  const M = S.myth[id]; M.bondDay = dayOf(now); M.bond = (M.bond || 0) + 1; ev.push({ type: 'myth', what: 'bond', n: M.bond, id });
  if (M.bond >= guestOf(myOf(id))) { M.settled = now; ev.push({ type: 'myth', what: 'settle', id }); }
}
function mythTick(S, now, ev, rng) {
  mythPick(S, now, rng); // 199 A
  for (const m of MYTHIC) { if (!mythTurn(S, m)) continue; // inbox 65; 199 A: picked
    const M = S.myth[m.id], C = B.myth, e = what => ev.push({ type: 'myth', what, id: m.id });
    if (m === MY && M.seen && !M.trace) { // a campfire out through `nights` nights (offline too: nothing moves a prop then) -> the hoofprints at 06:00
      if (!S.props.some(p => p.placed && p.hab === MY.habitat && p.prop === 'campfire')) delete M.fire;
      else { if (!(M.fire <= now)) M.fire = now; const t = at6(M.fire, C.nights); if (now >= t) { M.trace = t; e('trace'); } }
    }
    if (m === MY && M.got) { // scenes seen before count, and a 큰 소품 placed before (anywhere)
      if (!M.play && Object.keys(S.scenes).length >= MY.scenes) { M.play = now; e('play'); }
      if (!M.big && S.props.some(p => p.placed && !p.nat && BIG_IDS.includes(p.prop))) { M.big = now; e('big'); }
    }
    if (m !== MY && M.got && !M.called) { // 158: props placed and scenes seen before count
      if (m.ring && !M.ring && S.props.filter(p => p.placed && !p.nat && p.hab === m.habitat && m.ring.includes(p.prop)).length >= m.need) { M.ring = now; e('ring'); }
      if (m.scenes && !M.frost && Object.values(S.scenes).filter(x => SP[x.sp]?.habitat === m.habitat).length >= m.scenes) { M.frost = now; e('frost'); }
    }
    if (M.arrive && !M.here && now >= M.arrive) { M.here = M.arrive; e('arrive'); if (!guestOf(m)) { M.settled = M.here; e('settle'); } }
    if (M.here && !M.settled && M.bondDay !== dayOf(now) && now >= M.here && m === MY && playNear(S)) bondUp(S, now, ev, m.id); // the altar's play props: the firemane's
  }
}
export const putGift = (S, prop, at, ex = {}) => { // into the meadow's storage, then where the tap was if there is room
  const p = { uid: S.nextId++, prop, hab: MY.habitat, placed: false, x: 0, z: 0, rot: 0, ...ex }; S.props.push(p);
  return { uid: p.uid, prop, placed: !!at && !!placeProp(S, p.uid, at[0], at[1], 0) };
};
export function mythSeen(S, now, at = null, id = MY.id) { // the fire prints tapped; a campfire given (nothing back for it) if the level doesn't sell one yet
  if (mythStage(S, now, id) !== 'prints') return null;
  S.myth[id].seen = now;
  if (id !== MY.id) { S.myth[id].got = now; return { gift: null }; } // 152 D / 158: the others' 발견 is this one tap (their clues next)
  return { gift: !can(S, 'prop:campfire') && !S.props.some(p => p.prop === 'campfire') ? putGift(S, 'campfire', at, { cost: 0 }) : null };
}
export function mythTrace(S, now, at = null) { // the burnt hoofprints tapped: page 1 and the 옛 제단
  if (mythStage(S, now) !== 'trace') return null;
  S.myth[MY.id].got = now; const A = S.props.find(p => p.prop === 'myth_altar');
  return A ? { uid: A.uid, prop: A.prop, placed: A.placed } : putGift(S, 'myth_altar', at);
}
export function mythCall(S, now, id = MY.id) { // 부르기: it comes this night (20:00, or now if it is night already)
  const m = myOf(id), night = mythNight(now); if (mythStage(S, now, id) !== 'ready' || (m !== MY && !night)) return null; // 158: the others only at night
  const t = new Date(now); t.setHours(NIGHT[0], 0, 0, 0);
  const M = S.myth[id]; M.called = now; M.arrive = m.dawn ? at6(now, new Date(now).getHours() < 6 ? 0 : 1) : night ? now : +t; // 158 dawn: the unicorn at the next 06:00
  if (!MYTHIC.some(p => S.myth[p.id]?.settled)) M.arrive = Math.max(M.arrive, at6(M.come, B.myth.nights)); // 199 A: the first story no sooner than the firemane's 3 nights
  return M.arrive;
}
// 158 the unicorn's horn: a pet of one of its habitat's friends rolls once a day (pd), `luck`; the pity-th day it rolls (pn) it is sure
function mythLuck(S, a, now, rng, ev) {
  for (const m of MYTHIC) { const M = S.myth[m.id], d = dayOf(now);
    if (!m.luck || M.horn || M.pd === d || habitatOf(a) !== m.habitat || mythStage(S, now, m.id) !== 'altar') continue;
    M.pd = d; M.pn = (M.pn || 0) + 1;
    if (rng() < m.luck || M.pn >= m.pity) { M.horn = now; delete M.pd; delete M.pn; ev.push({ type: 'myth', what: 'horn', id: m.id }); } }
}
export function mythFind(S, now, id) { // 158 the white deer's jade: the glint by the snow drift tapped
  const M = S.myth[id]; if (!myOf(id)?.clues.includes('jade') || M.jade || mythStage(S, now, id) !== 'altar') return null;
  M.jade = now; return { events: [{ type: 'myth', what: 'jade', id }] };
}
export function mythPet(S, now, id = MY.id) { // a guest's bond, once a day
  const M = S.myth[id]; if (!M?.here || now < M.here) return null; const events = [];
  if (!M.settled && M.bondDay !== dayOf(now)) bondUp(S, now, events, id);
  return { events, bond: M.bond || 0, settled: !!M.settled };
}
export const mythRead = (S, i, id = MY.id) => { S.myth[id].read = (S.myth[id].read || 0) | 1 << i; return true; }; // page i: 0 the hoofprints, 1~3 the altar's 3, 4 settled
export const mythShown = (S, now, id = MY.id) => { S.myth[id].shown = now; return true; };
// 13-2 놀이 장면: S.scenes { id: { at (first seen), sp (the friend in it) } }. scenesOf(e): the SCENES e is, e = { prop (its kind), sp (species on it),
// n (seats taken), night } from play.js's start, or { social (walk.js kind), night }. seeScene pays B.scene.hearts once
export const scenesOf = e => SCENES.filter(s => (s.prop ? s.prop === e.prop && !(s.n > (e.n || 0)) && (!s.sp || !!e.sp?.includes(s.sp)) : s.social === e.social)
  && (s.night == null || s.night === (e.night > 0.3)));
export function seeScene(S, id, sp, now) { if (S.scenes[id] || !SCENES.some(s => s.id === id)) return 0; S.scenes[id] = { at: now, sp: Object.hasOwn(SP, sp) ? sp : null }; S.hearts += B.scene.hearts; return B.scene.hearts; }
export const cardsSeen = S => { for (const c of S.cards) delete c.new; return true; };
// 진열장: the colour a codex cell's figure shows (one seen on a reveal card)
export function setDisplay(S, k, cId) {
  if (!S.colors[k]?.includes(cId)) return false;
  S.display[k] = cId; return true;
}
export const displayColor = (S, k) => S.display[k] ?? S.colors[k]?.[0] ?? null;
// 꾸미기: buy with hearts (put away), place/turn (free; where it may go is the habitat's layout.js), put away
// 221 B 1 (215): a habitat's own prop only once that habitat is out (the dino jungle's: not in the yard's shop before it). Bought ones stay
export const propReady = P => !P.habitat || !!HAB[P.habitat]?.ready;
export function buyProp(S, propId, habId) { // habId: where it was bought (a prop sold everywhere stays there)
  const P = PROP[propId], hab = habId === 'yard' ? 'yard' : P?.habitat ?? habId; if (!P || P.paid || P.gift || !propReady(P) || S.hearts < P.price || !hab || !(can(S, 'prop:' + P.id) || tutShop(S) === P.id)) return null; // 41: a gift one only comes as a gift; 66-1: the tutorial's 등불 before its Lv
  S.hearts -= P.price;
  const p = { uid: S.nextId++, prop: P.id, hab, placed: false, x: 0, z: 0, rot: 0 };
  S.props.push(p); return p;
}
// 13-3 오늘의 진열대: PACE shelf n of this habitat's props (open now; no gift, paid, rail or 지형 도장), a new display every
// `hours`, in a fixed order (by a hash of the id, never random); one at -off; every `every`-th display the next one shows a
// 진열대 색 (its palette's entries marked 1, in turn). Bought at that price; the colour then stays in its swatch (S.looks)
const hid = id => [...id].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
export function shelfOf(S, habId, now) {
  const C = B.shelf, T = C.hours * 3600e3, k = Math.floor(now / T), ends = (k + 1) * T;
  const pool = PROPS.filter(P => (habId === 'yard' ? !P.water && !P.art : (P.habitat ?? habId) === habId) && propReady(P) && !P.gift && !P.paid && !P.rail && !P.stamp && can(S, 'prop:' + P.id)).sort((a, b) => hid(a.id) - hid(b.id));
  const n = Math.min(C.n, pool.length), items = [];
  for (let i = 0; i < n; i++) { const P = pool[(k * C.n + i) % pool.length], off = i === k % n; items.push({ id: P.id, off, price: off ? Math.round(P.price * (1 - C.off)) : P.price }); }
  if (n && k % C.every === 0) { const it = items[(k + 1) % n], pal = paletteOf(PROP[it.id]) || [], xs = pal.map((e, c) => e[2] ? c : 0).filter(Boolean);
    if (xs.length) it.c = xs[Math.floor(k / C.every) % xs.length]; }
  return { k, ends, items };
}
export function buyShelf(S, habId, i, now) {
  const it = shelfOf(S, habId, now).items[i], P = it && PROP[it.id], hab = habId === 'yard' ? 'yard' : P?.habitat ?? habId; if (!P || S.hearts < it.price) return null;
  S.hearts -= it.price;
  const p = { uid: S.nextId++, prop: P.id, hab, placed: false, x: 0, z: 0, rot: 0 }; if (it.price !== P.price) p.cost = it.price;
  if (it.c) { p.c = it.c; const L = S.looks[P.id] || []; if (!L.includes(it.c)) { S.looks[P.id] = [...L, it.c]; p.nl = 1; } }
  S.props.push(p); return p;
}
// 땅 넓히기: the next step of an open habitat, for hearts
export const expPrice = (S, habId) => { if (habId === 'yard') return YARD_B.price[levelOf(S, habId)]; const p = B.expand.price[levelOf(S, habId)]; return p != null && S.freeExp?.[habId] ? 0 : p; }; // 66-3: a free step (모으기 판)
export function buyExpand(S, habId) {
  const L = levelOf(S, habId), price = expPrice(S, habId), free = price === 0;
  if (!HAB[habId] || !S.unlocked.includes(habId) || price == null || S.hearts < price || habId !== 'yard' && !can(S, 'expand:' + (L + 1))) return null; // 182 ④ the yard: no level per step
  S.hearts -= price; S.expand = { ...S.expand, [habId]: L + 1 }; if (free) S.freeExp = { ...S.freeExp, [habId]: S.freeExp[habId] - 1 };
  return { level: L + 1, events: [{ type: 'expand', habitat: habId, level: L + 1, free }] };
}
// 66-3 모으기 판: a habitat's whole, got / all: its egg cells, its 떠돌이 (GUESTS of the wanderer tier: settled), its 신수 (met)
export const wanderersOf = habId => GUESTS.filter(R => R.hab === habId && (R.tier ?? 'wanderer') === 'wanderer');
export function wholeOf(S, habId) {
  const cells = codexCells(habId), gs = wanderersOf(habId), ms = HOLD.myth ? [] : MYTHIC.filter(m => m.habitat === habId); // 152 D: each 신수 there
  return { got: cells.filter(c => S.codex[c.key]).length + gs.filter(R => (S.guests?.big?.[R.k]?.s ?? 0) >= GUEST.big).length + ms.filter(m => S.myth?.[m.id]?.here).length, all: cells.length + gs.length + ms.length };
}
// each COMPLETE step reached in an open habitat, once (S.whole[hab]: steps given): the prop to storage, or a free 땅 넓히기
function wholeTick(S, ev) {
  for (const h of HABITATS) { const R = COMPLETE[h.id]; if (!R || !S.unlocked.includes(h.id)) continue;
    const { got, all } = wholeOf(S, h.id), step = all ? COMPLETE.at.filter(a => got >= Math.ceil(a * all - 1e-9)).length : 0;
    for (let i = S.whole?.[h.id] || 0; i < step; i++) { const r = R[i]; S.whole = { ...S.whole, [h.id]: i + 1 };
      if (r === 'expand') S.freeExp = { ...S.freeExp, [h.id]: (S.freeExp?.[h.id] || 0) + 1 }; else S.props.push({ uid: S.nextId++, prop: r, hab: h.id, placed: false, x: 0, z: 0, rot: 0 });
      ev.push({ type: 'whole', habitat: h.id, step: i + 1, reward: r }); } }
}
export const placedIn = (S, habId) => S.props.filter(p => p.placed && p.hab === habId && !p.nat && Object.hasOwn(PROP, p.prop) && !PROP[p.prop].rail && !PROP[p.prop].art); // what counts toward decorCap (natives, rails and 17-2 동물 작품 never; 199 B-11 review 10: nor one this build does not know, ?g190's ser_m1 / req_r1 without the flag)
// 28-4: rail pieces placed in a habitat (PROPS rail: a bridge counts 2), toward B.decor.rails
export const railsIn = (S, habId) => S.props.reduce((n, p) => n + (p.placed && p.hab === habId && PROP[p.prop]?.rail || 0), 0);
// one more of this kind (n more not placed yet before it) would go over: decorCap, or for a rail piece B.decor.rails
export const natCap = S => YARD_B.nat[yL(S)], natIn = (S, habId) => S.props.filter(p => p.placed && p.hab === habId && p.nat).length; // 182 ④
export const bigIn = (S, habId) => S.props.filter(p => p.placed && p.hab === habId && YARD_B.bigIds.includes(p.prop)).length;
export const capped = (S, habId, prop, n = 0) => { if (spotMode(habId) && onSpots({ prop })) return freeSpots(S, habId, PROP[prop]).length <= n; // 194 0-5: no free spot that takes it
  // <d348>
  if (D348 && PROP[prop]?.lm && lmIn(S, habId) + n >= lmSlots(levelOf(S, habId))) return true; // 348 D: a landmark only on a free landmark slot (more as the yard grows)
  // </d348>
  if (habId === 'yard') { if (NAT[prop]) return natIn(S, habId) + n >= natCap(S); if (YARD_B.bigIds.includes(prop) && bigIn(S, habId) + n >= YARD_B.big) return true; } // 182 ④ the yard's nature and big ones
  const r = PROP[prop]?.rail; if (PROP[prop]?.art) return false; return r ? railsIn(S, habId) + r * (n + 1) > B.decor.rails : placedIn(S, habId).length + n >= decorCap(S, habId); };
// 22-1: the habitat's own nature (NATURE) handed over by its build: list [{ prop, x, z, s, v, ring }] (first-board units), rings:
// how many rings the build planted (the meadow: its first board + one per 땅 넓히기 step; the pond: 1). Only rings not done yet.
// 194 0-7 (?d07): the list's d: 1 ones (zoneprops.js dense07, the opened zones' fill) a save opened before lacks: once (flags
// d07<hab>: the rings done so), each only where it touches nothing placed (the player's own and moved things, the natives) nor a native put away
export function addNatives(S, habId, list, rings) {
  const done = S.natives?.[habId] || 0, f = 'd07' + habId, d0 = list.some(n => n.d) ? Math.min(S.flags[f] || 0, done) : done; if (rings <= d0) return 0;
  const R = p => NAT[p.prop] ? NAT[p.prop].r * (p.s || 1) : (PROP[p.prop]?.r ?? 1) * sizeF(PROP[p.prop], p.sz), on = S.props.filter(p => (p.placed || p.nat) && p.hab === habId); // a native put away: the ground the player cleared stays clear
  const P = S.paint?.[habId] || {}, cells = n => { const q = Math.ceil(R(n) / UNIT), i0 = Math.floor(n.x), j0 = Math.floor(n.z); for (let i = i0 - q; i <= i0 + q; i++) for (let j = j0 - q; j <= j0 + q; j++) if (`${i},${j}` in P) return true; return false; }; // nor on ground the player painted (22-1)
  const late = n => n.d && (n.ring || 0) >= d0 && !on.some(p => Math.hypot(p.x - n.x, p.z - n.z) * UNIT < R(p) + R(n)) && !cells(n);
  const add = list.filter(n => (n.ring || 0) < rings && NAT[n.prop] && ((n.ring || 0) >= done || late(n)) && !underSpot(habId, n)); // 194 0-5: none on a 꾸미기 자리
  for (const n of add) S.props.push({ uid: S.nextId++, prop: n.prop, hab: habId, placed: true, x: +n.x.toFixed(2), z: +n.z.toFixed(2), rot: 0, nat: 1, s: +n.s.toFixed(2), v: n.v });
  if (d0 < done || list.some(n => n.d)) S.flags[f] = Math.max(done, rings);
  S.natives = { ...S.natives, [habId]: Math.max(done, rings) }; return add.length;
}
// 145 B (143's flower hill, once per save): the old natives (nat: 1, addNatives) standing on the new hill, its flower bands or its
// lane go; a player's own things (not nat) and stored ones stay. 143 B the fork the same (zones.js fork143off: in its new water, a
// tree, bush or rock in its middle, a strewn rock in its strip), once under its own flag; the pond's sandbar too (zones.js sand143fore,
// its middle). How many went
// 150 (review): they go into storage, not away (one the player planted there itself is kept; inbox 42 A's refit the same). How many
const clearOld = (S, f, hab, off) => { if (S.flags[f]) return 0; S.flags[f] = 1; let n = 0;
  for (const p of S.props) if (p.nat && p.placed && p.hab === hab && NAT[p.prop] && off(p.x * UNIT, p.z * UNIT, NAT[p.prop].r * (p.s || 1), p.prop)) { p.placed = false; n++; }
  return n; };
export function clear143(S, pond = Z143) { // pond: the sandbar's too (a trial: ?z143=1; check-eggs passes true)
  let n = clearOld(S, 'z143hill', 'meadow', hill143()) + clearOld(S, 'z143fork', 'meadow', fork143off());
  n += clearOld(S, 'z143grove', 'meadow', grove143off()); // 150: the small wood's rise and the ground in front of it
  if (pond) n += clearOld(S, 'z143sand', 'pond', sand143fore) + clearOld(S, 'z143lotus', 'pond', lotus143off()) + clearOld(S, 'z143falls', 'pond', falls143fore); // 143 B the sandbar, the lotus marsh, the falls (its cliff, pool and corner) (still trials)
  return n;
}
// 149 (the wide spring, 144 C, released): a save that opened the hot spring before has its old natives where the new pools, deck
// and falls are (zones.js spring149off); they go once (a new game starts with the flag: newGame). A player's own things and stored ones stay. How many went
export function clear149(S) { return clearOld(S, 's149spring', 'snow', spring149off()); }
// 143 B (the reeds, once per save): the old natives (nat: 1) in the pond's reeds strip go (they stood where the channel and the
// reed beds are now); a player's own things and stored ones stay. How many went
export function clear143reeds(S) {
  if (S.flags.z143reeds) return 0; S.flags.z143reeds = 1; const off = reeds143off(), n = S.props.length;
  S.props = S.props.filter(p => !(p.nat && p.placed && p.hab === 'pond' && NAT[p.prop] && off(p.x * UNIT, p.z * UNIT)));
  return n - S.props.length;
}
// 22-1 땅 칠하기: cell i, j (the grid of the first board's units) of a habitat to brush b (BRUSHES index), or null: bare again
export function paintCell(S, habId, i, j, b, buy = Infinity) { // buy: ♥ it may spend on a piece (246 B: ui/decor.js, ♥100 an opening)
  const P = S.paint[habId] ??= {}, k = `${i},${j}`;
  if (b == null || !BRUSHES[b]) { if (!(k in P)) return false; delete P[k]; return true; }
  if (P[k] === b || !brushIn(b, habId) || !can(S, 'brush:' + BRUSHES[b].id)) return false;
  const pz = BRUSHES[b].piece; if (pz) { const id = BRUSHES[b].id, own = S.pc?.[id] || 0; // 238 E1 이어지는 조각: one from the bag, or one more bought
    if (!own || habId !== 'yard') return false;
    if (piecesUsed(S, b) >= own) { if (S.hearts < pz[1] || pz[1] > buy || own >= 2088) return false; S.hearts -= pz[1]; S.pc = { ...S.pc, [id]: own + 1 }; } }
  P[k] = b; return true; // 25-1: only that habitat's brushes
}
// 238 E1 (?h232, heart-sink-232.md 4) 이어지는 조각: pieces of brush b owned (S.pc) and painted in the yard; buying the brush (its
// first price: the right and one piece). The ♥ never comes back (erased: back to the bag; no resale)
export const piecesOwned = (S, b) => S.pc?.[BRUSHES[b]?.id] || 0;
export const piecesUsed = (S, b) => { let n = 0; for (const k in S.paint?.yard || {}) if (S.paint.yard[k] === b) n++; return n; };
export function buyBrush(S, b) {
  const pz = BRUSHES[b]?.piece; if (!pz || !brushIn(b, 'yard') || !S.unlocked.includes('yard') || piecesOwned(S, b) || S.hearts < pz[0]) return false;
  S.hearts -= pz[0]; S.pc = { ...S.pc, [BRUSHES[b].id]: 1 }; return true;
}
// 22-1 되돌리기 / 다시 하기: a habitat's layout (its props where they stand, its paint) and putting one back. A prop bought since
// goes into storage; one sold since stays gone. Hearts never move.
// 24-2: the 미리보기 (S.ghost) go with it.
// 28-5: an entry is [uid, placed, x, z, rot, c, sz, on, sl, fl] (one of 5 leaves those as they are; 510: one of 9, an undo kept before, its fl)
export const layoutOf = (S, habId) => JSON.stringify({ p: S.props.filter(p => p.hab === habId).map(p => [p.uid, p.placed ? 1 : 0, p.x, p.z, p.rot, p.c || 0, p.sz || 0, p.on ?? null, p.sl ?? null, p.fl === 1 ? 1 : 0]), paint: S.paint[habId] || {}, g: S.ghost?.[habId] || [], ...(habId === 'yard' && { sc: S.scatter || [] }) }); // 195 B-8 1-2 sc: the yard's 흩뿌리기 (?yard)
export function setLayout(S, habId, snap) {
  const o = JSON.parse(snap), at = new Map(o.p.map(e => [e[0], e]));
  for (const p of S.props) if (p.hab === habId) {
    const e = at.get(p.uid); if (!e) { p.placed = false; continue; }
    Object.assign(p, { placed: !!e[1], x: e[2], z: e[3], rot: e[4] });
    if (e.length > 5) { Object.assign(p, { c: e[5], sz: e[6], on: e[7], sl: e[8] }); if (e[7] == null) { delete p.on; delete p.sl; } }
    if (e.length > 9) { if (e[9] === 1) p.fl = 1; else delete p.fl; } // 510: 좌우 뒤집기 too (↶ ↷); tidy below drops one that may not flip
  }
  const pcs = {}, paint = Object.fromEntries(Object.entries(o.paint || {}).filter(([, b]) => !BRUSHES[b]?.piece || habId === 'yard' && (pcs[b] = (pcs[b] || 0) + 1) <= piecesOwned(S, b))); // 238 E1: a made-up layoutUndo gets no pieces
  S.paint = { ...S.paint, [habId]: paint }; S.ghost = { ...S.ghost, [habId]: o.g || [] };
  if (habId === 'yard' && Array.isArray(o.sc)) S.scatter = fitSc(S, o.sc).list; tidy(S); // 195 B-8 1-2: as yardIn (a made-up layoutUndo too)
}
// 194 0-2 9-2 (?s186 trial): the size table grew props and natives, so they may overlap now: each habitat with any placed is
// refit on its next visit (habitat.js refit -> plan186). flags.s186: once (at release this is a MIGRATIONS step)
export function to186(S) { if (S.flags.s186) return; S.flags.s186 = 1; const h = new Set([...(Array.isArray(S.refit) ? S.refit : []), ...S.props.filter(p => p.placed && p.hab).map(p => p.hab)].filter(x => typeof x === 'string')); if (h.size) S.refit = [...h]; } // review: a bad refit / hab from a save does not throw
// 501 ② (review 1): the 석등 (ev_lanterntower, PROPS k 1.8) stands on r 1.35 now, not 0.75: a habitat with one built (0.88.5 / 0.88.6) is refit
// once on its next visit (habitat.js refit: what no longer fits moves to the nearest spot it fits), as to186. flags.lt501: once (501 review 2: not 나의 뜰: plan186 has no 겹쳐 놓기/돌담 위, it would move those)
export function toLt501(S) { if (S.flags.lt501) return; S.flags.lt501 = 1; const h = new Set([...(Array.isArray(S.refit) ? S.refit : []), ...S.props.filter(p => p.placed && p.prop === 'ev_lanterntower' && p.hab !== 'yard').map(p => p.hab)].filter(x => typeof x === 'string')); if (h.size) S.refit = [...h]; }
// 194 0-5 (?s186, decor-redesign.md 4-1·4-3·9-1): the habitats' 꾸미기 자리 (zones.js SPOTS: { id, L (the 넓히기 step it opens at), k
// big | mid | small | water, r metres, x, z saved units, egg (「알이 놓일 점」) }). One prop a spot (p.sp its id; x, z from the spot, rot in
// quarter turns, no size). Not on spots: rails, nature, 작품, the altar (14-1), the event snowman and what stands on another (p.on)
export const spotMode = h => S186 && !!SPOTS[h];
const EV_BUILT = new Set(EVENTS.map(e => e.build?.prop).filter(Boolean)); // E-11: what an event builds in 3 taps (첫눈 ev_snowman, 축제 ev_lanterntower) stands where it was built, off the spots (else a reload put it away)
export const onSpots = p => { const P = PROP[p.prop]; return !!P && !p.nat && !P.rail && !P.art && P.band !== 'x' && p.on == null && p.prop !== 'myth_altar' && !EV_BUILT.has(p.prop); };
// what a spot takes (4-1, 10-3): small A·C to 2.5 across, mid B·C·D to 6 (and an A one too wide for a small spot), big D·E·E* (and
// anything wider than 6) to its size; water spots only the water ones, which go nowhere else
export const spotTakes = (s, P) => { if (!P) return false; const d = 2 * P.r * sizeF(P, 0), b = P.band; if (d > 2 * s.r + 1e-6) return false;
  if (s.k === 'water' || P.water) return s.k === 'water' && !!P.water;
  return !b || (s.k === 'small' ? b === 'A' || b === 'C' : s.k === 'mid' ? b === 'B' || b === 'C' || b === 'D' || b === 'A' && d > 2.5 : b === 'D' || b === 'E' || b === 'E*' || d > 6); };
export const freeSpots = (S, h, P, uid) => { const L = levelOf(S, h), on = new Set(S.props.filter(p => p.placed && p.hab === h && p.uid !== uid && p.sp && onSpots(p)).map(p => p.sp));
  return (SPOTS[h] || []).filter(s => s.L <= L && !on.has(s.id) && (!P || spotTakes(s, P))); };
export const spotsUsed = (S, h) => { const all = (SPOTS[h] || []).filter(s => s.L <= levelOf(S, h)).length; return [all - freeSpots(S, h).length, all]; };
export const underSpot = (h, n) => S186 && (SPOTS[h] || []).some(s => Math.hypot(s.x - n.x, s.z - n.z) * UNIT < s.r + (NAT[n.prop]?.r ?? 1) * (n.s || 1) - 0.3);
const quarter = r => (((Math.round((r || 0) / (Math.PI / 2)) % 4) + 4) % 4) * Math.PI / 2;
const RANK186 = ['E', 'E*', 'D', 'B', 'A', 'C']; // the ones with fewest kinds of spot first (C goes on small or mid)
// each placed prop of habitat h that goes on spots: the spot it stands on (or p.sp, if that is free), else (move: the 9-1 migration)
// the smallest free kind that takes it, the nearest of those (bands E, E*, D, B, A, C, then uid), else into storage. Never lost; run again, nothing moves
function fitSpots(S, h, move) {
  const M = S.myth?.[MY.id], night = move && h === MY.habitat && M?.seen && !M.trace; // 218-5f: the firemane's campfire night going -> one campfire first (else it goes into storage and the nights start again)
  const open = SPOTS[h].filter(s => s.L <= levelOf(S, h)), used = new Set(), rank = p => { if (night && p.prop === 'campfire') return -1; const i = RANK186.indexOf(PROP[p.prop].band); return i < 0 ? 9 : i; };
  for (const p of S.props.filter(p => p.placed && p.hab === h && onSpots(p)).sort((a, b) => rank(a) - rank(b) || a.uid - b.uid)) {
    const free = s => !used.has(s.id) && spotTakes(s, PROP[p.prop]), d = s => Math.hypot(s.x - p.x, s.z - p.z);
    const s = open.find(s => free(s) && d(s) < 0.05) || open.find(s => s.id === p.sp && free(s)) || (move ? open.filter(free).sort((a, b) => a.r - b.r || d(a) - d(b))[0] : null);
    if (!s) { p.placed = false; delete p.sp; continue; }
    used.add(s.id); Object.assign(p, { sp: s.id, x: s.x, z: s.z, rot: quarter(p.rot) }); delete p.sz;
  }
}
// the 9-1 migration, once (flags.sp194): the layout before kept (S.old194: { hab: [[uid, x, z, rot, sz?]] } the props that stood there, for
// the yard's 「예전 배치 불러오기」), the natives on a spot into storage, the props onto spots or into storage (and what stood on
// them); S.note194 { n on spots, m into storage } for the card shown once (ui). A save's old194 / note194 checked here (text from outside)
export function to194(S) {
  const num = v => Number.isFinite(v) && Math.abs(v) < 1e4;
  if (S.old194 !== undefined) { const o = isObj(S.old194) ? Object.fromEntries(Object.entries(S.old194).filter(([h, l]) => SPOTS[h] && Array.isArray(l)).map(([h, l]) => [h, l.filter(e => Array.isArray(e) && (e.length === 4 || e.length === 5) && Number.isInteger(e[0]) && e.slice(0, 4).every(num)).map(e => e.length === 5 && !(Number.isInteger(e[4]) && e[4] > 0 && e[4] < SIZES.length) ? e.slice(0, 4) : e)])) : {}; if (Object.keys(o).length) S.old194 = o; else delete S.old194; }
  if (S.note194 !== undefined && !(isObj(S.note194) && Number.isInteger(S.note194.n) && Number.isInteger(S.note194.m) && S.note194.n >= 0 && S.note194.m >= 0 && S.note194.n + S.note194.m <= S.props.length)) delete S.note194; // 194 review 낮음 7: no more than the props
  if (S.flags.sp194) return null; S.flags.sp194 = 1; settleProps(S); // what settle (later in fromSave) would put away anyway is not counted or kept
  const old = {}, was = {}, out = h => S.props.filter(p => p.placed && p.hab === h && !p.nat && !PROP[p.prop]?.rail && !PROP[p.prop]?.art).length; let n = 0, m = 0;
  for (const h in SPOTS) {
    const l = S.props.filter(p => p.placed && p.hab === h && onSpots(p)); if (l.length) old[h] = l.map(p => [p.uid, p.x, p.z, p.rot || 0, ...Number.isInteger(p.sz) && p.sz > 0 ? [p.sz] : []]); // 194 review 중간 1: its size too (a spot takes none; the yard gives it back)
    for (const p of S.props) if (p.nat && p.placed && p.hab === h && NAT[p.prop] && underSpot(h, p)) p.placed = false;
    if (S.layoutUndo?.hab === h) delete S.layoutUndo; // 「불러오기 전으로」 would bring back what stood before the spots
    was[h] = out(h); fitSpots(S, h, true);
  }
  tidy(S);
  for (const h in SPOTS) { m += was[h] - out(h); n += S.props.filter(p => p.placed && p.hab === h && p.sp && onSpots(p)).length; }
  if (Object.keys(old).length) { S.old194 = old; S.note194 = { n, m }; } return { n, m };
}
// items { uid, x, z, r (grown), nat, open, auto (the board planted it), water } in metres; ok(x, z, r, water): on its land, clear
// of the board's own things (not of these; rails already placed are in it). Natives first (clear of ok too, review: a rail), biggest first (then uid): one grown into a kept one goes into storage
// (one the player planted is moved with the props); then the props (and those) biggest first: where they are if clear, else the
// nearest clear spot within R (rings 0.8 apart, as habitat.js nearest), else storage. Never lost; run again, nothing moves.
// moves: { uid, x, z } (metres) or { uid, off }
export function plan186(items, ok, R = 9) {
  const kept = items.filter(i => i.nat && i.open), out = [], by = (a, b) => b.r - a.r || a.uid - b.uid, move = [];
  const clear = (x, z, r) => kept.every(d => d.nat && d.open || Math.hypot(d.x - x, d.z - z) > d.r + r + 0.1);
  for (const n of items.filter(i => i.nat && !i.open).sort(by)) if (ok(n.x, n.z, n.r, false) && clear(n.x, n.z, n.r)) kept.push(n); else if (n.auto) out.push({ uid: n.uid, off: true }); else move.push(n);
  for (const p of [...items.filter(i => !i.nat), ...move].sort(by)) {
    const fit = (x, z) => ok(x, z, p.r, p.water) && clear(x, z, p.r); let at = fit(p.x, p.z) ? [p.x, p.z] : null;
    for (let r = 0.8; !at && r < R; r += 0.8) for (let k = 0, n = r < 16 ? 12 : Math.ceil(r * 8); k < n && !at; k++) { const x = p.x + Math.cos(k / n * Math.PI * 2) * r, z = p.z + Math.sin(k / n * Math.PI * 2) * r; if (fit(x, z)) at = [x, z]; }
    if (!at) { out.push({ uid: p.uid, off: true }); continue; }
    if (at[0] !== p.x || at[1] !== p.z) out.push({ uid: p.uid, x: at[0], z: at[1] }); kept.push({ ...p, x: at[0], z: at[1] });
  }
  return out;
}
// inbox 42 A: the habitat's refit (habitat.js) after to11: moved ones to their new spot, the rest into storage (and what stood on them)
export function refit(S, habId, moves) {
  const by = new Map(S.props.map(p => [p.uid, p]));
  for (const m of moves || []) { const p = by.get(m.uid); if (!p || p.hab !== habId) continue; if (m.off) p.placed = false; else if (Number.isFinite(m.x) && Number.isFinite(m.z)) { p.x = m.x; p.z = m.z; } }
  tidy(S); S.refit = (S.refit || []).filter(h => h !== habId); if (!S.refit.length) delete S.refit;
  return { moved: (moves || []).filter(m => !m.off).length, off: (moves || []).filter(m => m.off).length };
}
// 28-5 쌓기: top spot k of a placed prop (a record) where it stands: x, z (saved units) and y above its ground, or null
export function topAt(h, k) {
  const t = PROP[h?.prop]?.top?.[k]; if (!t) return null;
  const f = sizeF(PROP[h.prop], h.sz), c = Math.cos(h.rot || 0), s = Math.sin(h.rot || 0);
  return { x: +(h.x + (t[0] * c + t[2] * s) * f / UNIT).toFixed(4), z: +(h.z + (-t[0] * s + t[2] * c) * f / UNIT).toFixed(4), y: t[1] * f }; // inbox 42 A: a top's metres in saved units
}
export const seatFree = (S, h, k, p) => !!PROP[h?.prop]?.top?.[k] && h.placed && !S.props.some(o => o !== p && o.placed && o.on === h.uid && o.sl === k);
// what a save may hold (a backup code is text from outside): c and sz in range (else dropped: 0); a small prop whose prop under
// it went (put away, sold, moved off) goes into storage; one on a prop moved (고르기, 되돌리기) stands on its spot again
// 348 D 좌우 뒤집기: what may be mirrored (habitat.js can348 as well): not a rail, one with top spots (topAt) nor a ground stamp (510: its flowers stand on the ground)
export const flips = P => !!P && !P.rail && !P.top && P.stamp == null;
export function tidy(S) {
  // <d348>
  if (D348) tidySets(S); // 348 D: flags.set348 from a save, only the known set ids once each
  // </d348>
  if (S186 && S.flags?.sp194) for (const h in SPOTS) fitSpots(S, h, false); // 194 0-5: each on its spot, or into storage. 218-5f: only once to194 ran (to11's tidy of a save from 10 or before would put the layout away before to194 moves it)
  const by = new Map(S.props.map(p => [p.uid, p]));
  for (const p of S.props) {
    const P = PROP[p.prop]; if (p.nat || !P) continue;
    if (!p.placed) delete p.sp; // 194 0-5: put away, off its spot
    if (!(Number.isInteger(p.c) && p.c > 0 && p.c < (paletteOf(P)?.length ?? 0))) delete p.c;
    if (!(Number.isInteger(p.sz) && p.sz > 0 && p.sz < SIZES.length && sizable(P))) delete p.sz;
    if (p.fl !== undefined && (p.fl !== 1 || !flips(P))) delete p.fl; // fl: 1 or nothing, always (a save from a trial build keeps a 1 as it came); none on a rail, with top spots (topAt) or a ground stamp (510)
    if (p.on != null && p.sz === 3) p.sz = 2; // inbox 42 F-3: 아주 크게 is too big for a top spot (it hits the next one)
    if (p.on == null && p.sl == null) { delete p.on; delete p.sl; continue; }
    const h = by.get(p.on);
    if (!p.placed || !P.small || !h || h === p || h.hab !== p.hab || !Number.isInteger(p.sl) || !seatFree(S, h, p.sl, p)) { p.placed = false; delete p.on; delete p.sl; }
    else { const t = topAt(h, p.sl); p.x = t.x; p.z = t.z; }
  }
}
// 24-2 꾸미기 코드 불러오기. d: a decoded code (layout.js) of this habitat; fit(items): a boolean each, may it stand there on the
// board as it is now (habitat.js: its 넓히기 step, off the water, off the others before it); cell(i, j): may that cell be painted.
// The player's own props of each kind go to the code's spots (the nearest one first, up to decorCap), the board's own trees etc.
// likewise; a prop not owned becomes a 미리보기 (S.ghost: see-through while decorating, gone when one of that kind is put there),
// counted toward the cap; a brush not open yet paints nothing. Everything else here is put away. Hearts never move.
// The layout before is kept once (S.layoutUndo, 「불러오기 전으로」). Returns what happened, for the message.
export function importLayout(S, habId, d, fit, cell) {
  if (!d || d.hab !== habId || !HAB[habId]) return null;
  S.layoutUndo = { hab: habId, snap: layoutOf(S, habId) };
  const ok = fit(d.items), mine = S.props.filter(p => p.hab === habId), used = new Set(), ghost = [], cap = decorCap(S, habId);
  const n = { placed: 0, trees: 0, ghost: 0, off: 0, full: 0, nat: 0, unknown: d.unknown || 0, cells: 0, cellOff: 0, lock: 0 };
  let props = 0, rails = 0;
  for (const p of mine) { p.placed = false; delete p.on; delete p.sl; } // all put away first (28-5: so the top spots are free); placed again below
  const order = d.items.map((it, k) => k).sort((a, b) => !!d.items[a].sl - !!d.items[b].sl); // 28-5: what goes on top, after the rest
  for (const k of order) (it => {
    const nat = !!NAT[it.prop], P = PROP[it.prop];
    if (!nat && (!P || (P.habitat ?? habId) !== habId)) return n.unknown++;
    if (!ok[k]) return n.off++;
    const r = P?.rail || 0; // 28-4: rails go to their own cap
    if (!nat && (r ? rails + r > B.decor.rails : props >= cap)) return n.full++;
    const look = nat ? {} : { c: paletteOf(P)?.[it.c]?.[2] && !S.looks[P.id]?.includes(it.c) ? 0 : it.c || 0, sz: it.sz || 0 }; let seat = null, top = null;
    if (it.sl) { // 28-5: the prop under it (placed by this code just now, or its 미리보기) whose top spot sl is where it stands
      const near = h => { const t = topAt(h, it.sl - 1); return !!t && Math.hypot(t.x - it.x, t.z - it.z) < 0.35; };
      const h = mine.find(h => used.has(h.uid) && seatFree(S, h, it.sl - 1, null) && near(h)), gh = !h && ghost.find(near);
      if (!P?.small || !h && !gh) return n.off++; top = topAt(h || gh, it.sl - 1); if (h) seat = { on: h.uid, sl: it.sl - 1 };
    }
    const pool = top && !seat ? [] : mine.filter(p => p.prop === it.prop && !!p.nat === nat && !used.has(p.uid)), at = { x: top?.x ?? it.x, z: top?.z ?? it.z, rot: it.rot }; // on a 미리보기: a 미리보기 too
    if (!pool.length) { if (nat) return n.nat++; ghost.push({ prop: it.prop, ...at, ...look, ...top && { y: top.y }, ...it.fl === 1 && flips(P) && { fl: 1 } }); if (r) rails += r; else props++; return n.ghost++; }
    const far = p => Math.hypot(p.x - it.x, p.z - it.z), p = pool.reduce((a, b) => far(b) < far(a) ? b : a);
    used.add(p.uid); Object.assign(p, { placed: true }, at, look, seat); if (!nat) { if (it.fl === 1 && flips(P)) p.fl = 1; else delete p.fl; } if (nat) n.trees++; else { if (r) rails += r; else props++; n.placed++; }
  })(d.items[k]);
  const paint = {}, pcs = {};
  for (const [key, b] of Object.entries(d.paint || {})) {
    const [i, j] = key.split(',').map(Number);
    if (!BRUSHES[b]) continue; if (!cell(i, j) || !brushIn(b, habId)) { n.cellOff++; continue; } if (!can(S, 'brush:' + BRUSHES[b].id)) { n.lock++; continue; }
    if (BRUSHES[b].piece && (pcs[b] = (pcs[b] || 0) + 1) > piecesOwned(S, b)) { n.lock++; continue; } // 238 E1: pieces not owned (none bought here)
    paint[key] = b; n.cells++;
  }
  S.paint = { ...S.paint, [habId]: paint }; S.ghost = { ...S.ghost, [habId]: ghost }; tidy(S);
  return n;
}
export function undoImport(S) {
  const u = S.layoutUndo; if (!u) return null;
  setLayout(S, u.hab, u.snap); delete S.layoutUndo; return u.hab;
}
export const clearGhost = (S, habId) => { if (!S.ghost?.[habId]?.length) return false; S.ghost = { ...S.ghost, [habId]: [] }; return true; };
// 28-5 ex: { c, sz } its colour and size (absent: as they are), { on, sl }: onto top spot sl of placed prop on (a small prop
// only, the spot free; x, z then from the spot). What stands on it moves and turns with it.
export function placeProp(S, uid, x, z, rot, ex = {}) {
  const p = S.props.find(p => p.uid === uid); if (!p) return null;
  if (!p.placed && (!p.nat || p.hab === 'yard') && capped(S, p.hab, p.prop)) return null; // 182 ④ the yard's nature has a cap
  if (spotMode(p.hab) && onSpots(p) && ex.on == null) { // 194 0-5: on the spot asked for (ex.sp) or the nearest free one that takes it; quarter turns, no size
    const f = freeSpots(S, p.hab, PROP[p.prop], p.uid), s = f.find(s => s.id === ex.sp) || f.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
    if (!s) return null; x = s.x; z = s.z; rot = quarter(rot); p.sp = s.id; delete p.sz; ex = { ...ex, sz: undefined };
  }
  const h = ex.on != null && S.props.find(o => o.uid === ex.on);
  if (ex.on != null && !(PROP[p.prop]?.small && h && h !== p && h.hab === p.hab && seatFree(S, h, ex.sl, p))) return null;
  if (!p.placed && p.nat && p.prop === 'tree') bump(S, 'plant'); // 23-2 나무 심기: one put away, planted again
  const turn = (rot || 0) - (p.placed ? p.rot || 0 : 0);
  Object.assign(p, { placed: true, x, z, rot });
  // <d348>
  if (D348) { if (ex.fl === 1) p.fl = 1; else if (ex.fl === 0) delete p.fl; } // 348 D 좌우 뒤집기 (habitat.js build mirrors it): no fl in ex keeps the one it has (복사, a gift placed)
  // </d348>
  if (!p.nat) {
    for (const k of ['c', 'sz']) if (ex[k] !== undefined) p[k] = ex[k];
    if (h) { const t = topAt(h, ex.sl); Object.assign(p, { on: h.uid, sl: ex.sl, x: t.x, z: t.z }); } else { delete p.on; delete p.sl; }
    for (const o of S.props) if (o.on === p.uid && o.placed) { const t = topAt(p, o.sl); if (t) Object.assign(o, { x: t.x, z: t.z, rot: ((o.rot || 0) + turn) % (Math.PI * 2) }); }
    tidy(S);
  }
  const g = S.ghost?.[p.hab], i = p.nat ? -1 : g?.findIndex(o => o.prop === p.prop && Math.hypot(o.x - x, o.z - z) < 1); // 24-2: its 미리보기 is done
  if (i >= 0) S.ghost = { ...S.ghost, [p.hab]: g.filter((_, k) => k !== i) };
  return p;
}
// inbox 37 작은 고리 바로 놓기: four curves at once (cells: [x, z, rot] each, a loop habitat.js checked), the curves put away
// here first, the rest bought at their price; all or nothing (the level, the hearts, the rail cap). clear: the board's own
// flowers and trees under it (uids habitat.js found), put away (꾸미기 자연 plants them again). The placed records, or null
export function placeRing(S, habId, cells, clear = []) {
  const C = PROP.railcurve, mine = () => S.props.filter(p => p.prop === C.id && p.hab === habId && !p.placed && !p.nat), need = Math.max(0, 4 - mine().length);
  if (!HAB[habId] || cells?.length !== 4 || capped(S, habId, C.id, 3) || need && (!can(S, 'prop:' + C.id) || S.hearts < need * C.price)) return null;
  for (const p of S.props) if (p.nat && p.placed && p.hab === habId && clear.includes(p.uid)) p.placed = false;
  for (let i = 0; i < need; i++) buyProp(S, C.id, habId);
  return mine().slice(0, 4).map((p, i) => placeProp(S, p.uid, ...cells[i]));
}
// 취소 right after buying (held, never placed or put away): the prop goes and its hearts come back
export function refundProp(S, uid) {
  const i = S.props.findIndex(p => p.uid === uid && !p.placed), P = i < 0 ? null : PROP[S.props[i].prop];
  if (!P || P.paid || P.gift) return 0; // 28-6c: a paid prop is never turned into hearts (41: nor a gift one)
  const p = S.props[i], h = Math.min(P.price, p.cost ?? P.price); // 13-3: what it cost on the shelf; a 진열대 색 it brought goes again
  if (p.nl) S.looks[P.id] = (S.looks[P.id] || []).filter(c => c !== p.c);
  S.props.splice(i, 1); S.hearts += h; return h;
}
export function stowProp(S, uid) {
  const p = S.props.find(p => p.uid === uid); if (!p) return null;
  p.placed = false; tidy(S); return p; // 28-5: what stood on it goes into storage too
}
// 28-5 배치 저장 칸: per habitat 3 named layouts ({ n: name, c: its 꾸미기 code, at }); loading one is loading its code (share.js)
export const LAY_NAMES = [$t('봄 정원'), $t('밤 축제'), $t('배치 3')];
export function saveLay(S, habId, k, name, now) {
  if (!HAB[habId] || !(k >= 0 && k < LAY_NAMES.length)) return null;
  const L = Array.from({ length: LAY_NAMES.length }, (_, i) => isObj(S.lays[habId]?.[i]) ? S.lays[habId][i] : null);
  L[k] = { n: cleanName(name) || LAY_NAMES[k], c: encode(S, habId), at: now }; S.lays = { ...S.lays, [habId]: L }; return L[k];
}
// 26-4 아끼는 친구 and names. A name: up to 8 letters, without < > & " ' ` (names go into the windows' HTML) or control characters
export const cleanName = t => typeof t === 'string' ? [...t.replace(/[<>&"'`\u0000-\u001f\u007f]|\p{Bidi_C}/gu, '').trim()].slice(0, 8).join('').trim() : '';
// inbox 58: a variant whose name has the species in it already (황금 복돼지) is not called 황금 복돼지 돼지
// 124: a name as shown: English Title Case per word (Sky Blue Two-Tone Flamingo, Mother-of-Pearl: small words stay low),
// Japanese グラデーション shortened to グラデ inside a name only (the cells keep two lines)
export const nameCase = s => LANG === 'en' ? s.replace(/(^|[\s-])([a-z]+)/g, (m, p, w, i) => p + (i && /^(of|and|the|a|an|in|on|with)$/.test(w) ? w : w[0].toUpperCase() + w.slice(1)))
  : LANG === 'ja' ? s.replace('グラデーション', 'グラデ') : s;
export const twoName = (v = '', s = '') => nameCase(!v ? s : !s || v.toLowerCase().includes(s.toLowerCase()) ? v : `${v} ${s}`); // 123: Duck / duck
// 86-3라: a common is called by its colour, 단색 left out: 「흰 닭」 (not 「단색 닭 흰색」), 「갈색 점박이 말」, 「깨점 닭」 (the colour names
// the dots already). cId undefined: not known (a postcard keeps no colour): 「닭」, 「점박이 닭」. Names only: ids and saves as they were
// 123: the tests run on the Korean names (ko()), so they hold in English and Japanese too (not 「Inky Spotted Cow」, 「Boar Striped Pig」)
const ADJ = { 흰색: [$t('흰'), '흰'], 노랑: [$t('노란'), '노란'], 하늘: [$t('하늘색'), '하늘색'], 흑고니: [$t('검은'), '검은'] };
export const lookName = (sp, v, cId) => { const V = variantOf(sp, v), s = SP[sp]?.name, sk = ko(s ?? '');
  if (V?.rarity !== 'common') return twoName(V?.name, V?.solo ? '' : s); // solo (316): a look called by its own name alone
  const c = cId !== undefined && colorOf(sp, v, cId), ck = c ? ko(c.name) : '', dots = V.id === 'spots' && /점$|얼룩/.test(ck);
  const n = c ? ADJ[ck]?.[0] ?? c.name : '', nk = c ? ADJ[ck]?.[1] ?? ck : '', p = V.id === 'solid' || dots ? '' : V.name; // a colour that names the species (멧돼지): 「줄무늬 멧돼지」
  return nameCase((nk.includes(sk) ? [p, n] : [sk.startsWith(nk) ? '' : n, p, s]).filter(Boolean).join(' ')); }; // 흰 + 흰올빼미: 「흰올빼미」
export const kindName = a => (a.wd && GUESTS.find(R => R.k === a.wd)?.name) || lookName(a.species, a.variant, a.color); // 66-2: a settled guest keeps its name
export const tierOf = a => a.wd ? EARNED.wanderer : RAR[variantOf(a.species, a.variant)?.rarity]; // 66-2: 떠돌이 tier, never sold
export const growStage = lv => [2, 3, 4, 5, 6].filter(n => lv >= needFor('expand:' + n)).length; // 68-3: 명성 steps = the 땅 넓히기 levels (3/8/11/14/18)
export const callName = a => a.nm || kindName(a); // what the windows call it
export function setFav(S, id, on) { const a = S.animals.find(a => a.id === id && !a.pending); if (!a) return null; if (on) a.fav = true; else delete a.fav; return a; }
export function setName(S, id, text) { const a = S.animals.find(a => a.id === id && !a.pending), n = cleanName(text); if (!a) return null; if (n) a.nm = n; else delete a.nm; return a; }
export function sendBack(S, id) {
  const i = S.animals.findIndex(a => a.id === id && canSendBack(S, a));
  if (i < 0) return 0;
  const a = S.animals[i], n = sendBackHearts(a); if (a.acc) S.accs[a.acc] = (S.accs[a.acc] || 0) + 1; // 95: what it wore is kept
  S.animals.splice(i, 1); S.hearts += n; return n;
}
// 95: a secret accessory is a thing kept by count (S.accs): taken off a friend (+1) or put on any friend (-1, what it wore goes back).
// One per friend; the event wear (a.wear) in the same place comes off (it is counted from what was bought, so nothing is lost)
const accAt = k => { const A = ACCESSORIES[EV_ACC[k]?.base ?? k]; return A ? [A.slot, A.also].filter(Boolean) : []; };
export function accOff(S, id) {
  const a = S.animals.find(a => a.id === id); if (!a?.acc) return null;
  const k = a.acc; S.accs[k] = (S.accs[k] || 0) + 1; a.acc = null; return k;
}
// 386: what this friend can't wear (figure.js hatFits, a trial's locked cell) comes off: event wear back to what is free, a secret one
// back into S.accs (nothing lost). The ones it had on, of ks
export function unwear(S, id, ks) {
  const a = S.animals.find(a => a.id === id); if (!a) return [];
  const off = ks.filter(k => a.wear?.includes(k) || a.acc === k);
  if (a.wear) { a.wear = a.wear.filter(k => !ks.includes(k)); if (!a.wear.length) delete a.wear; }
  if (ks.includes(a.acc)) accOff(S, id);
  return off;
}
export function accOn(S, id, k) {
  const a = S.animals.find(a => a.id === id); if (!a || !ACCESSORIES[k] || !(S.accs[k] > 0) || a.acc === k) return false;
  if (a.acc) accOff(S, id);
  if (!--S.accs[k]) delete S.accs[k]; a.acc = k;
  if (a.wear) { const at = accAt(k); a.wear = a.wear.filter(w => !accAt(w).some(s => at.includes(s))); if (!a.wear.length) delete a.wear; }
  return true;
}
// 23-2: what the habitat on screen saw (lights: light props placed there at night; roof: animals under one roof in the rain),
// kept when more than before
export function noteLive(S, k, n) { if (!(n > (S.stats?.[k] || 0))) return false; S.stats[k] = n; return true; }
export function setTitle(S, id) { if (id != null && !S.ach?.[id]) return false; S.title = id; return true; }
// feeding a growing baby: + BALANCE.grow.feed, at most grow.feeds a day each (the device's local day)
export const feedsLeft = (a, now, S) => a.fedDay === dayOf(now) || (S && backDay(S, now)) ? Math.max(0, B.grow.feeds - (a.fed || 0)) : B.grow.feeds;
export function feed(S, id, now) {
  const a = S.animals.find(a => a.id === id);
  if (!a || !growing(a) || !feedsLeft(a, now, S)) return false;
  const day = dayOf(now); if (a.fedDay !== day && !backDay(S, now)) { a.fedDay = day; a.fed = 0; } // 182 A: the clock turned back is not a new day
  bank(a, now); a.fed++; a.g = Math.min(1, a.g + B.grow.feed); bump(S, 'feed'); return true;
}
// petting: the heart rule (hearts.js); a tap that gives a heart also adds BALANCE.grow.pet to a growing baby
export function tapHeart(S, id, now, rng = Math.random, ev = null) { // ev: 158 the unicorn's horn (mythLuck) may fall
  const a = S.animals.find(a => a.id === id) ?? S.visit.guests.find(g => g.id === id), n = a ? heartFor(S, a, now) : 0; // 16-1: a guest too (the day's cap the same)
  if (n && growing(a)) { bank(a, now); a.g = Math.min(1, a.g + B.grow.pet); }
  if (n) { bump(S, 'pet'); const L = liveRun(S, now); if (L && !held(S, L.e, now)) { if (++L.R.pets % L.e.earn.pet === 0) evEarn(S, L.R, 1, now); // 15-1: a coin every earn.pet hearts
    if (L.e.earn.luck && rng() < L.e.earn.luck) { L.R.luck++; evEarn(S, L.R, 1, now); } } } // 15-2: now and then one more
  if (n && S.pet.n <= B.level.xp.petDaily) S.xp += B.level.xp.pet; // the day's first petDaily hearts (hearts.js counts them)
  if (ev && a && S.animals.includes(a)) mythLuck(S, a, now, rng, ev);
  const x = n && S.animals.includes(a) ? affPet(S, a, now) : 0; // 170 B
  S.hearts += n + x; return n + x;
}
// ms till grown on time alone (null: not growing)
export const growLeft = (a, now) => growing(a) ? (1 - gauge(a, now)) * growTime(a) : null;
// 꼬마 사탕: bought with hearts; given to a baby out in a habitat, it holds its growth (nothing shows on the figure);
// 다시 자라기 lets it grow on from there and gives the candy back. A held baby is like any other for hearts, eggs and the codex.
export function buyCandy(S) {
  if (S.hearts < B.candy.price) return false;
  S.hearts -= B.candy.price; S.candy = (S.candy || 0) + 1; return true;
}
// 203 D4 (?rc200): no candy; 크기 고정 (the same a.hold) takes B.candy.price hearts and 끄기 gives them back, as the candy came back
export function holdBaby(S, id, now) {
  const a = S.animals.find(a => a.id === id);
  if (!a || !growing(a) || !(S186 ? S.hearts >= B.candy.price : S.candy > 0)) return false;
  bank(a, now); a.hold = true; if (S186) S.hearts -= B.candy.price; else S.candy--; return true;
}
export function letGrow(S, id, now) {
  const a = S.animals.find(a => a.id === id && a.hold); if (!a) return false;
  delete a.hold; a.gAt = now; if (S186) S.hearts += B.candy.price; else S.candy = (S.candy || 0) + 1; return true;
}
// 203 D4 (?rc200, in fromSave with to186·to194, SCHEMA 16 as it is): the candy owned comes back as hearts at its price, the held
// babies stay held (크기 고정 켜짐). Spent here, so a second open gives nothing; a candy got later in a build without the flag comes
// back on the next open with it (no word then: 214's card is for the move only). Returns how many
export function to203(S) {
  const n = Math.min(999, Math.max(0, Math.floor(S.candy) || 0)); S.candy = 0; // 999: more than any game gives (an edited save gets no more)
  S.hearts += n * B.candy.price; return n;
}
// the "성체가 됐어요" cards were seen
export function grownSeen(S, ids) { for (const a of S.animals) if (ids.includes(a.id)) delete a.card; }
// 170 B 정 레벨 (BALANCE.aff): one bar per friend, Lv1..Lv10, never down. Its front part is the growth gauge (x aff.at[3]); past
// it a.j.p: aff.idle an hour while it is out and not a growing baby (grown, or held by a 꼬마 사탕: the level goes on, the look
// stays baby), the day's first pet (aff.first), pets and play scenes (at most aff.day a day each), a walk (aff.stroll an hour away).
// Points add up with the flag off too (nothing shows; turning it on starts nobody over); AFF.on (?f170): the level-up event, the
// first pet's hearts, the 단짝's walk. check-eggs sets AFF.on. C·D: affLevel(a, now), G.affOf(id), event { type: 'affLevel', animal, level, from }
export const AFF = { on: F170 };
const affPts = (a, now) => B.aff.at[3] * (a.stage === 'adult' ? 1 : gauge(a, now)) + (a.j?.p || 0);
const lvAt = p => { const at = B.aff.at; let L = 1; while (L < at.length && p >= at[L]) L++; return L; };
export const affLevel = (a, now) => lvAt(affPts(a, now));
// the card's one bar: what is filling now (a growing baby: its growth gauge; else the way to the next level; Lv10: full)
export const affBar = (a, now) => { if (growing(a)) return gauge(a, now); const p = affPts(a, now), L = lvAt(p), at = B.aff.at; return L >= at.length ? 1 : (p - at[L - 1]) / (at[L] - at[L - 1]); };
function affTick(S, now, ev) {
  const t0 = S.jAt ?? now, back = new Map(); if (!(S.jAt > now)) S.jAt = now; // the clock back: nothing till it is past jAt again
  for (const e of ev) if (e.type === 'strollBack') back.set(e.animal, e.card.at); else if (e.type === 'grown') back.set(e.animal, e.animal.adultAt); // out (or grown) only since then
  for (const a of S.animals) {
    const j = a.j ??= { p: 0, l: 0 }, h = Math.max(0, now - Math.max(t0, back.get(a) ?? 0)) / 3600e3; if (h && !a.stored && !a.pending && !growing(a)) j.p += h * B.aff.idle;
    const L = affLevel(a, now); if (L > j.l) { if (j.l && AFF.on) ev.push({ type: 'affLevel', animal: a, level: L, from: j.l }); j.l = L; } // l 0: a new one, quietly
  }
}
// 176: the clock turned back (now before S.jAt, the latest time the game has seen) is never a new day: no fresh day caps
const backDay = (S, now) => now < S.jAt;
const bonus = (S, a, now, k) => { const j = a.j ??= { p: 0, l: 0 }, day = dayOf(now); if (j.d !== day) { if (backDay(S, now)) return 0; j.d = day; j.n = 0; } const x = Math.max(0, Math.min(k, B.aff.day - j.n)); j.n += x; j.p += x; return x; };
// a pet that gave a heart (tapHeart): the day's first of this friend a big step (and, AFF.on, floor(Lv/2) hearts more, capped); then a small one
function affPet(S, a, now) {
  if (growing(a)) return 0; // a growing baby's pet is in its gauge (B.grow.pet)
  const day = dayOf(now), A = B.aff;
  if (a.j?.f !== day && !backDay(S, now)) { const L = affLevel(a, now); (a.j ??= { p: 0, l: 0 }).f = day; a.j.p += A.first; if (!AFF.on) return 0;
    const x = Math.max(0, Math.min(A.heart, Math.floor(L / 2), A.heartDay - (S.pet.jb || 0))); S.pet.jb = (S.pet.jb || 0) + x; return x; } // S.pet: hearts.js starts it over each day
  bonus(S, a, now, A.pet); return 0;
}
// a play scene (play.js): each friend in it, not a growing baby
export function affPlay(S, ids, now) { let n = 0; for (const a of S.animals) if (ids.includes(a.id) && !a.pending && !growing(a)) n += bonus(S, a, now, B.aff.play); return n; } // the points added (0: all at the day's cap)
function affTo14(S, now) { for (const a of S.animals) a.j = { p: 0, l: affLevel(a, now) }; S.jAt = now; } // 13 -> 14: each friend from where it has grown to
function tidyAff(S, now) { // 135: a save from outside: numbers in range, a day a short text
  const num = (v, hi) => Number.isFinite(v) ? Math.min(hi, Math.max(0, v)) : 0, day = v => typeof v === 'string' && v.length < 40;
  for (const a of S.animals) { const j = a.j; if (j === undefined) continue;
    if (!isObj(j)) { a.j = { p: 0, l: 0 }; continue; }
    const o = { p: num(j.p, 1e6), l: Math.floor(num(j.l, B.aff.at.length)) }; // the fields in the save's own order (a reload is the same text)
    for (const k of Object.keys(j)) if (k === 'f' && day(j.f) || k === 'd' && day(j.d)) o[k] = j[k]; else if (k === 'n' && day(j.d)) o.n = Math.floor(num(j.n, B.aff.day));
    if (day(j.d) && !('n' in o)) o.n = 0; a.j = o; }
  if (S.pet.jb !== undefined) S.pet.jb = Math.floor(num(S.pet.jb, B.aff.heartDay));
  if (!(Number.isFinite(S.jAt) && S.jAt >= 0)) S.jAt = now; // ahead of the clock: kept (affTick adds nothing until it is passed)
}
// inbox 41 B 우편함·선물 코드 (the list: play/mail.json, src/ui/mail.js). Times are KST text: 'YYYY-MM-DD' or 'YYYY-MM-DD HH:MM';
// a day alone as an end means the end of that day; missing or unreadable = no limit. A gift { hearts, candy, eggs, prop }:
// the eggs are ordinary nest eggs (layEgg: rarity rolled, pity counted when they hatch), put in the newest open habitat's nest
// with room; with every nest full each one comes as GIFT.eggHearts hearts (extra). A prop is put away in its habitat.
// inbox 44: legendEggs = legendary eggs of the newest open habitat (species as usual, gift: true = the gauges don't count it,
// crack). With that nest full they wait in S.giftEggs (the mailbox: 둥지에 자리가 생기면 받기, claimLegend), never hearts.
const DAY_MS = 86400000;
export const kst = s => { const m = /^(\d{4}-\d\d-\d\d)(?:[ T](\d\d:\d\d))?$/.exec(String(s ?? '').trim()); return m ? Date.parse(`${m[1]}T${m[2] || '00:00'}:00+09:00`) : NaN; };
const kstEnd = s => kst(s) + (/:/.test(String(s)) ? 0 : DAY_MS);
const live = (m, now) => !(now < kst(m.start)) && !(now >= kstEnd(m.end));
export const mailOpen = (S, m, now) => typeof m?.id === 'string' && !!m.id && !S.mailGot.includes(m.id) && live(m, now) && (m.before == null || S.since < kst(m.before));
export function give(S, rw, now, rng = Math.random, at = null, via = '') { // at: the habitat on screen (a prop goes there if open); via: 389 ② the road (keepLog)
  const n = k => Math.max(0, Math.min(/eggs|Now|Exp/i.test(k) ? 20 : 9999, Math.floor(+rw?.[k] || 0))); // a file from outside: whole numbers, capped
  const got = { hearts: n('hearts'), candy: n('candy'), eggs: 0, extra: 0, prop: null, legend: 0, wait: 0 };
  got.hearts += got.candy * B.candy.price; got.candy = 0; // 203 D4: a candy in a gift comes as its hearts (asHearts shows it so); 227 A: in every build (a mail, code or stroll)
  S.hearts += got.hearts; S.candy = (S.candy || 0) + got.candy;
  const open = [...S.unlocked].reverse().map(id => HAB[id]).filter(h => h?.nest && h.ready);
  for (let i = n('eggs'); i > 0; i--) {
    const h = open.find(h => (S.nests[h.id]?.eggs.length ?? 0) < B.nest.max);
    if (h) { (S.nests[h.id] ??= { t: now, eggs: [] }).eggs.push({ ...layEgg(S, h.nest, rng), gv: 1 }); got.eggs++; } // 112 gv: a gift, never let go
    else if (open[0] && S.giftRow.length < B.nest.gifts) { S.giftRow.push({ ...layEgg(S, open[0].nest, rng), gv: 1 }); got.row = (got.row || 0) + 1; } // 112: waits in the 선물 알 row
    else { S.hearts += GIFT.eggHearts; got.extra++; }
  }
  const now1 = layLegend(S, now, n('legendNow'), { now: 1 }); // 93-1: hatches at once, in even with the nest full (the day-2 gift: a night fills it)
  got.legend = layLegend(S, now, n('legendEggs')); got.wait = n('legendEggs') + n('legendNow') - got.legend - now1; got.legend += now1; S.giftEggs += got.wait;
  got.hero = layLegend(S, now, n('heroEggs'), {}, 'heroic', true); // 93-2
  if (n('freeExp')) { const h = HABITATS[0].id; S.freeExp = { ...S.freeExp, [h]: (S.freeExp?.[h] || 0) + n('freeExp') }; got.exp = n('freeExp'); }
  // 93-2 신수 단서: the campfire, free, while the firemane has not settled (going or not come); 199 A Q3 (다): after, a step for the one going
  const fm = !S.myth[MY.id]?.settled, clue = !!rw?.clue && fm && !S.props.some(p => p.prop === 'campfire'); if (rw?.clue) got.clue = 1;
  if (rw?.clue && !fm) { const go = MYTHIC.find(m => S.myth[m.id]?.come != null && !S.myth[m.id].settled); [go, ...MYTHIC].some(m => m && mythStep(S, m.id, now)); }
  const P = PROP[clue ? 'campfire' : rw?.prop], hab = clue ? MY.habitat : P?.habitat ?? (open.find(h => h.id === at) ?? open[0])?.id;
  if (P && !P.paid && hab) { S.props.push({ uid: S.nextId++, prop: P.id, hab, placed: false, x: 0, z: 0, rot: 0, ...(clue ? { cost: 0 } : {}) }); got.prop = P.id;
    if (P.id === KEEP) S.flags.keepLog = [...(Array.isArray(S.flags.keepLog) ? S.flags.keepLog : []), [String(via || 'gift').slice(0, 48), now]].slice(-10); } // 389 ② (384② 판정 3): every keepsake given, by which road (srv · mail:id · code:CODE) and when: a manual re-grant leaves its trace
  return got;
}
// 389 ② 베타 기념품 받기: the server's ledger (srv.props, already through the reply reader: scrub, then shape) holds the keepsake ->
// it goes into storage (꾸미기 › 선물) once a save; flags.keep389: when it was taken (a second sign-in or reply gives nothing). A save
// that already holds one (an operator's mail or code) is marked and given none. -> the prop's id, or null
export const KEEP = 'beta_trophy'; // server: src/net/betarec.js BETA.keep (not in the build, so named here too)
export function takeKeep(S, sp, now) {
  if (S.flags.keep389 || !(Number.isInteger(sp?.[KEEP]) && sp[KEEP] >= 1)) return null;
  const had = S.props.some(p => p.prop === KEEP), k = had ? null : give(S, { prop: KEEP }, now, Math.random, S.flags.lastHab, 'srv').prop;
  if (had || k) S.flags.keep389 = now || 1; return k; // not given (no open habitat yet): not marked, the next reply tries again
}
const newestNest = S => [...S.unlocked].reverse().map(id => HAB[id]).find(h => h?.nest && h.ready);
export const legendRoom = S => { const h = newestNest(S); return !!h && (S.nests[h.id]?.eggs.length ?? 0) < B.nest.max; };
function layLegend(S, now, k, ex = {}, rarity = 'legendary', over = !!ex.now) { // over (93): the week's gift eggs go in even past a full nest
  const h = newestNest(S); let n = 0;
  for (; n < k && h && (over || legendRoom(S)); n++) (S.nests[h.id] ??= { t: now, eggs: [] }).eggs.push({ ...egg(S, h.nest, rarity), gift: true, ...ex });
  return n;
}
// the waiting legend eggs, as many as the nest has room for
export function claimLegend(S, now) {
  const k = layLegend(S, now, S.giftEggs); if (!k) return null;
  S.giftEggs -= k; const got = [{ id: 'legend', title: $t('기다리던 전설 알'), hearts: 0, candy: 0, eggs: 0, extra: 0, prop: null, legend: k, wait: 0 }];
  return { got, events: [{ type: 'gift', got }] };
}
// mail that can be had now (ids: only those), each once: ids kept in mailGot
export function claimMail(S, list, now, ids, rng = Math.random) {
  const got = [];
  for (const m of Array.isArray(list) ? list : []) if (mailOpen(S, m, now) && (!ids || ids.includes(m.id))) { S.mailGot.push(m.id); got.push({ id: m.id, title: String(m.title ?? ''), ...give(S, m.rewards, now, rng, null, 'mail:' + m.id) }); }
  return got.length ? { got, events: [{ type: 'gift', got }] } : null;
}
// a gift code: case and spaces don't count; once per save and once per device (used: the device's list, game.js)
export const codeKey = s => String(s ?? '').replace(/\s+/g, '').toUpperCase().slice(0, 40);
export function useCode(S, codes, input, now, used = [], rng = Math.random) {
  const k = codeKey(input), c = k && (Array.isArray(codes) ? codes : []).find(c => codeKey(c?.code) === k);
  if (!c || now < kst(c.start)) return { err: 'none' };
  if (S.codes.includes(k) || used.includes(k)) return { err: 'used' };
  if (!live(c, now)) return { err: 'end' };
  S.codes.push(k); const got = [{ id: k, title: String(c.title ?? $t('선물 코드')), ...give(S, c.rewards, now, rng, null, 'code:' + k) }];
  return { got, events: [{ type: 'gift', got }] };
}
// inbox 41 C 출석부: a slot a day (dayOf); none on a day before the last one's time (a clock turned back), so at most one a day.
// The slots run on after days away; the 7th adds the next of ATTEND_PROPS (the 7 in turn). at: the habitat on screen (give)
// 93-2 첫 주 선물: a save the game itself starts (game.js; not the sims, which keep newGame as it was) takes slot 1 now (♥),
// so the next day's first visit is slot 2, the legendary egg
export function weekStart(S, now) { S.flags.week1 = 1; S.attend = { day: dayOf(now), at: now, n: 1 }; S.hearts += WEEK1[0].hearts; return S; }
export const attendDue = (S, now) => dayOf(now) !== S.attend.day && now >= S.attend.at;
export function attend(S, now, rng = Math.random, at = null) {
  if (!attendDue(S, now)) return null;
  const A = S.attend, L = ATTEND.length, k = A.n % L, wk = S.flags.week1 && A.n < WEEK1.length, // 93-2: a new save's first week
    rw = wk ? WEEK1[A.n] : k === L - 1 ? { ...ATTEND[k], prop: ATTEND_PROPS[Math.floor(A.n / L) % ATTEND_PROPS.length] } : ATTEND[k];
  A.day = dayOf(now); A.at = now; A.n++;
  const got = { slot: k + 1, week: wk ? A.n : 0, ...give(S, rw, now, rng, at) };
  return { got, events: [{ type: 'attend', got }] };
}
// 15-1 계절 이벤트 (data.js EVENTS, docs/event.md). The dates come from play/events.json (setCal; ui/event.js reads it and keeps
// the last copy) or, for a year it does not name, the event's own 'MM-DD'; all KST. A run is one event in one year (key
// 'id-year'): S.events[key] = { id, start, end, c (coins now), got (in all: the 보상 길), step (steps given), pets, day/dayAt (the
// day's coins: dayOf, at most one a day, none on a day before the last one's time), buy: { prop: n }, shots: { slot: when },
// cover (the album's prop given), seen (its start card), over (when its coins became hearts: paid), told (that card) }.
// Made when it starts; from then it runs to its own end offline too. A calendar read later moves start and end till it is over
// (an end at or before the start: the run is off). The UI reads it all from here (no events: a toast or card comes from the state)
let CAL = null;
export const setCal = c => { CAL = Array.isArray(c) ? c.filter(isObj) : null; };
const EV = Object.fromEntries(EVENTS.map(e => [e.id, e])), kstYear = t => new Date(t + 9 * 3600e3).getUTCFullYear();
function runAt(e, y) { // its run of year y (by the start): { start, end } or null
  const c = CAL?.find(c => c.id === e.id && kstYear(kst(c.start)) === y), start = c ? kst(c.start) : kst(`${y}-${e.start}`);
  const end = c?.end != null ? kstEnd(c.end) : start + e.days * DAY_MS;
  return Number.isFinite(start) && Number.isFinite(end) ? { start, end } : null;
}
// 238 E2 (an event with guard, data.js LANTERN): held = nothing earned, opened, ended or mailed while the device is a day or more off
// events.json's Date (setSkew: device - server, from ui/fest.js; 0 offline or never read) or its KST calendar day is before the latest
// day the run has seen unheld (R.hi; 254 B: not S.jAt, which a clock moved ahead while held pushed on, so turning it back stopped the
// festival till that day came for real). A clock moved ahead offline can't be told from a real day: see docs/reports/238e2.md
let SKEW = null; // null: not read yet (held until ui/fest.js answers: 0 offline / no Date / failed)
export const setSkew = ms => { SKEW = ms === null ? null : Number.isFinite(ms) ? ms : 0; };
const backed = (S, e, now) => Object.values(S.events).some(R => R.id === e.id && R.hi > 0 && kstDay(now) < kstDay(R.hi));
export const held = (S, e, now) => !!e?.guard && (SKEW === null || Math.abs(SKEW) >= DAY_MS || backed(S, e, now));
const calHas = (e, y) => !!CAL?.some(c => c.id === e.id && kstYear(kst(c.start)) === y); // e.cal: only a year the calendar names
export function evWhen(id, now) { // 238 E2: event id's run that is on, coming or ended a week ago at most: { key, start, end } (ui/fest.js)
  const e = EV[id], Y = kstYear(now); if (!e) return null;
  for (const y of [Y - 1, Y, Y + 1]) { const r = (!e.cal || calHas(e, y)) && runAt(e, y); if (r && now < r.end + 7 * DAY_MS) return { key: `${id}-${y}`, ...r }; }
  return null;
}
const evLive = (R, now) => !R.over && R.start <= now && now < R.end;
export function liveRun(S, now) { for (const [key, R] of Object.entries(S.events)) if (evLive(R, now)) return { key, R, e: EV[R.id] }; return null; }
function evEarn(S, R, n, now, rng = Math.random) {
  const e = EV[R.id]; if (held(S, e, now)) return; R.got += n; // 74: no coins to spend, only the 보상 길's count (R.c: an old save's, made hearts at the end)
  while (R.step < e.track.length && R.got >= e.track[R.step].at) { const s = e.track[R.step++];
    if (s.ticket) R.tk = (R.tk || 0) + 1; // 238 E2: a 야광 교환권, used in the festival window (useTicket)
    else if (s.back && S.props.some(p => p.prop === s.prop)) S.hearts += s.back; // 8-5 복각: had already, ♥ instead
    else give(S, s, now, rng, S.flags.lastHab); }
}
function evTick(S, now, rng) {
  const Y = kstYear(now);
  for (const e of EVENTS) for (const y of [Y - 1, Y]) {
    const key = `${e.id}-${y}`, r = runAt(e, y), R = S.events[key];
    if (R) { if (CAL && r && !R.over) Object.assign(R, r); }
    else if (r && r.start <= now && now < r.end && (!e.cal || calHas(e, y)) && !held(S, e, now)) { const P = e.keep && S.events[`${e.id}-${y - 1}`]; // 238 E2 keep: last year's album
      S.events[key] = { id: e.id, ...r, c: 0, got: 0, step: 0, pets: 0, day: '', dayAt: 0, buy: {}, shots: P ? { ...P.shots } : {}, ...P?.cover && { cover: P.cover }, pile: '', pileAt: 0, built: 0, luck: 0 }; }
  }
  for (const R of Object.values(S.events)) {
    if (held(S, EV[R.id], now)) continue; // 238 E2
    if (EV[R.id].guard && !(R.hi >= now)) R.hi = now; // 254 B: the latest time seen unheld (a clock turned back keeps it)
    if (!R.over && now >= R.end) { R.over = now; R.paid = R.c * EV[R.id].coin.hearts; R.left = R.c; S.hearts += R.paid; R.c = 0;
      if (R.tk) { R.tkPaid = R.tk * EV[R.id].ticketHearts; S.hearts += R.tkPaid; R.tk = 0; } } // 238 E2: a 교환권 left: ♥ (its end card says so)
    else if (evLive(R, now)) { const dk = EV[R.id].guard ? kstDay(now) : dayOf(now); // 238 E2: guard's day in KST (a changed time zone no new day)
      if ((EV[R.id].guard ? dk > R.day : dk !== R.day) && now >= R.dayAt) { R.day = dk; R.dayAt = now; evEarn(S, R, EV[R.id].earn.day, now, rng); } }
  }
}
export function buyEv(S, propId, hab, now) { // the event shop: its coins, into this habitat (put away: 꾸미기 › 선물); 15-2 wear: one more to put on
  const L = liveRun(S, now), it = L?.e.shop.find(i => (i.prop ?? i.wear) === propId), P = PROP[propId]; if (!it || S.hearts < it.price) return null; // 74: hearts
  if (it.wear) { if (!EV_ACC[propId]) return null; S.hearts -= it.price; L.R.buy[propId] = (L.R.buy[propId] || 0) + 1; return { wear: propId }; }
  if (!P) return null;
  S.hearts -= it.price; L.R.buy[propId] = (L.R.buy[propId] || 0) + 1;
  const p = { uid: S.nextId++, prop: P.id, hab: P.habitat ?? hab, placed: false, x: 0, z: 0, rot: 0 }; S.props.push(p); return p;
}
// a photo saved while an event runs: ctx { hab, night, sky } (photo.js); fills the first empty slot it meets, all = album.prop
export const shotFits = (S, n, { hab, night, sky, ball, fly, md }) => (!n.hab || n.hab === hab) && (n.night == null || n.night === !!night) && (!n.sky || n.sky === sky)
  && (!n.ball || !!ball) && (!n.fly || !!fly) && (!n.date || n.date === md) // 238 E2: fly a sky lamp up already, md the KST day (MM-DD)
  && (!n.prop || S.props.some(p => p.placed && p.hab === hab && [].concat(n.prop).includes(p.prop))); // 15-2: ball, a list of props
export function evShot(S, ctx, now, rng = Math.random) {
  const L = liveRun(S, now), A = L?.e.album; if (!A || held(S, L.e, now)) return null;
  ctx = { ...ctx, fly: L.R.sky > 0, md: kstDay(now).slice(5) }; const s = A.slots.find(s => !L.R.shots[s.id] && shotFits(S, s.need, ctx)); if (!s) return null;
  L.R.shots[s.id] = now; let cover = null;
  if (A.slots.every(s => L.R.shots[s.id]) && !L.R.cover) { L.R.cover = now; cover = give(S, { prop: A.prop }, now, rng, ctx.hab).prop; }
  return { slot: s.id, cover };
}
// 15-2 첫눈's play. Snow piles: one at each of piles' hours (KST), waiting till the next one (R.pile: the last taken, 'day:i';
// none while the clock is before pileAt, turned back); a tap gives earn.pile coins
const kstDay = t => new Date(t + 9 * 3600e3).toISOString().slice(0, 10), kstHour = t => new Date(t + 9 * 3600e3).getUTCHours();
export function evPile(S, now) {
  const L = liveRun(S, now), P = L?.e.piles; if (!P) return null;
  const i = P.findLastIndex(h => kstHour(now) >= h), id = `${kstDay(now)}:${i}`;
  return i < 0 || L.R.pile === id || now < L.R.pileAt || held(S, L.e, now) ? null : { ...L, id };
}
// 14-3 화석 발굴: an animal done digging at the dino jungle's fossil site (walk.js 'dig', habitat.js ctx.onDig). The next of
// FOSSIL.props the player doesn't have yet, with FOSSIL.odds, FOSSIL.gap at least after the last one: into the dino jungle's
// storage (꾸미기 › 선물). Its PROPS id, or null
export function dig(S, now, rng = Math.random) {
  const prop = FOSSIL.props.find(id => !S.props.some(p => p.prop === id));
  if (!prop || !S.unlocked.includes('dino') || now - S.fossil.at < FOSSIL.gap || !(rng() < FOSSIL.odds)) return null;
  S.fossil.at = now; S.props.push({ uid: S.nextId++, prop, hab: 'dino', placed: false, x: 0, z: 0, rot: 0 }); return prop;
}
export function tapPile(S, now) { const p = evPile(S, now); if (!p) return 0; p.R.pile = p.id; p.R.pileAt = now; evEarn(S, p.R, p.e.earn.pile, now); return p.e.earn.pile; }
// a snowman built (3 taps, the habitat finds the spot: x, z as saved) for build.price coins: placed there at once, a prop to keep
export function evBuild(S, hab, x, z, now) {
  const L = liveRun(S, now), b = L?.e.build; if (!b || S.hearts < b.price || !HAB[hab] || !Number.isFinite(x) || !Number.isFinite(z)) return null;
  S.hearts -= b.price; L.R.built++; const p = { uid: S.nextId++, prop: b.prop, hab, placed: true, x, z, rot: 0 }; S.props.push(p); return p;
}
// event wear (data.js EV_ACC): how many of each were bought in all runs; on a friend (a.wear: ids) while fewer are worn than bought.
// Toggled; kept after the event (only its window changes it)
export const evOwned = S => { const o = Object.fromEntries(Object.keys(EV_ACC).map(k => [k, 0])); for (const R of Object.values(S.events)) for (const k in o) o[k] += R.buy?.[k] || 0; return o; };
export const evWorn = (S, k) => S.animals.filter(a => a.wear?.includes(k)).length;
export function evWear(S, id, k) {
  const a = S.animals.find(a => a.id === id); if (!a || !EV_ACC[k]) return false;
  if (a.wear?.includes(k)) { a.wear = a.wear.filter(x => x !== k); if (!a.wear.length) delete a.wear; return true; }
  if (evWorn(S, k) >= evOwned(S)[k]) return false;
  if (a.acc && accAt(a.acc).some(s => accAt(k).includes(s))) accOff(S, id); // 95: one thing in a place; the secret one is kept
  a.wear = [...a.wear || [], k]; return true;
}
export function evSeen(S, key, k) { const R = S.events[key]; if (R && (k === 'seen' || k === 'told')) R[k] = 1; }
// its mail, while it runs (ui/mail.js adds it to mail.json's; mailOpen: once)
export const evMail = (S, now) => { const L = liveRun(S, now); if (!L || held(S, L.e, now)) return []; const end = kstDay(L.R.end - 1);
  if (L.e.mails) return L.e.mails.map(m => ({ ...m, id: `ev-${L.key}-${m.id}`, start: kstDay(L.R.start + (m.day || 0) * DAY_MS), end })).filter(m => m.start <= kstDay(now)); // 238 E2: one a day of the run
  return [{ id: 'ev-' + L.key, ...L.e.mail, end }]; };
// 238 E2 sky lamp: once a KST day (none before the last one's time: turned back) while the run is on and its stand (sky.prop) is had,
// at most sky.max; each is a coin of earn.day/3 rounded (the habitat lets it go, ui/fest.js). Its count, or 0
export function evSky(S, now) {
  const L = liveRun(S, now), k = L?.e.sky; if (!k || held(S, L.e, now) || (L.R.sky || 0) >= k.max || L.R.skyDay >= kstDay(now) || now < (L.R.skyAt || 0) || !S.props.some(p => p.prop === k.prop)) return 0;
  L.R.sky = (L.R.sky || 0) + 1; L.R.skyDay = kstDay(now); L.R.skyAt = now; evEarn(S, L.R, Math.round(L.e.earn.day / 3), now); return L.R.sky;
}
export const skyReady = (S, now) => { const L = liveRun(S, now), k = L?.e.sky; return !!k && !held(S, L.e, now) && (L.R.sky || 0) < k.max && !(L.R.skyDay >= kstDay(now)) && now >= (L.R.skyAt || 0) && S.props.some(p => p.prop === k.prop); };
// 238 E2 야광 교환권: a friend of an open habitat's nest whose 야광 (glow) look isn't had; it waits on its reveal card (pending) as a
// hatch does. None left to have: ticketHearts instead. { animal } / { hearts } / null (no ticket, not the window)
export const ticketPool = S => [...new Set(HABITATS.filter(h => h.ready && S.unlocked.includes(h.id) && EGG[h.nest]).flatMap(h => EGG[h.nest].species))]
  .filter(id => SP[id] && variantsOf(SP[id]).some(v => v.id === 'glow' && !v.gone) && !owned(S, key(id, 'glow')));
export function useTicket(S, sp, now) {
  const L = liveRun(S, now); if (!L?.R.tk || held(S, L.e, now) || S.animals.some(a => a.pending)) return null;
  const pool = ticketPool(S);
  if (!pool.length) { L.R.tk--; S.hearts += L.e.ticketHearts; return { hearts: L.e.ticketHearts }; }
  if (!pool.includes(sp)) return null;
  const h = HABITATS.find(h => EGG[h.nest]?.species.includes(sp)), a = { id: S.nextId++, species: sp, variant: 'glow', color: 'lime', egg: h.nest, stage: 'baby', born: now,
    g: 0, gAt: now, fed: 0, adultAt: null, stored: false, heartAt: 0, pending: true };
  a.pe = peOf(a.id, now); const seen = S.colors[key(sp, 'glow')] ??= [];
  if (!seen.includes('lime')) { seen.push('lime'); a.newColor = true; }
  L.R.tk--; S.animals.push(a); return { animal: a };
}
// inbox 41 D 첫날 할 일 (data.js FIRST): on while today (dayOf) is one of the game's first FIRST.days days and not all are done.
// advance gives each task's hearts once (S.first[id] = when); all of them: FIRST.prop (into the habitat last entered) + FIRST.hearts (227 A: was candy)
export const FIRST_V = { hatch: S => S.stats?.hatch || 0, pet: S => S.stats?.pet || 0, prop: S => S.props.filter(p => p.placed && !p.nat && !PROP[p.prop]?.art).length, photo: S => S.stats?.photo || 0, codex: S => S.stats?.codex || 0 };
export const firstGot = (S, t) => Math.min(t.n, FIRST_V[t.id](S));
export const firstOn = (S, now) => !S.first?.all && Array.from({ length: FIRST.days }, (_, i) => dayOf(new Date(S.since).setHours(12, 0, 0, 0) + i * DAY_MS)).includes(dayOf(now));
function firstCheck(S, now, ev, rng) {
  if (!firstOn(S, now)) return; S.first ??= {};
  for (const t of FIRST.tasks) if (!S.first[t.id] && firstGot(S, t) >= t.n) { S.first[t.id] = now; S.hearts += t.hearts; ev.push({ type: 'first', id: t.id, hearts: t.hearts }); }
  if (FIRST.tasks.every(t => S.first[t.id])) { S.first.all = now; ev.push({ type: 'firstAll', got: S.first.gift ? null : give(S, { prop: FIRST.prop, hearts: FIRST.hearts }, now, rng, S.flags.lastHab) }); } // gift: 170 D gave it already
}
// 170 C (?f170, ui/first170.js): the first two days' one line, the first task not done in this order (null: gone: day 3 on,
// or the end card seen). flags.nm170: named or skipped; flags.end170: the end card seen. lv(a): 170 A·B's 정 level (absent: one pet)
export const STEPS170 = ['hatch', 'name', 'pet', 'prop', 'egg3', 'end'];
export function step170(S, now, lv = null) {
  if (S.flags.end170 || ![0, 1].some(i => dayOf(new Date(S.since).setHours(12, 0, 0, 0) + i * DAY_MS) === dayOf(now))) return null;
  const a = firstFriend(S), done = { hatch: !!a, name: !!S.flags.nm170 || !!a?.nm, pet: lv ? !!a && lv(a) >= 2 : (S.stats?.pet || 0) > 0, prop: FIRST_V.prop(S) > 0, egg3: (S.stats?.hatch || 0) >= 3, end: false };
  return STEPS170.find(k => !done[k]);
}
export const firstFriend = S => S.animals.reduce((m, a) => a.pending || a.stored || a.stroll || m && m.id < a.id ? m : a, null); // one out in the habitat
// 182 ② (?tut181, ui/tut181.js, docs/tutorial.md §4): the 181 tutorial's step, the first one not done at or after the saved key
// (flags.tut181: a step key, 'done', 'skip' or 'again'; anything else = from the start). No day limit (170's is only for `end`:
// the end card shows while step170 does). decor·codex pass only through the saved key (the tutorial saw them done). null: none
export const STEPS181 = ['hatch', 'name', 'pet', 'feed', 'decor', 'codex', 'nest', 'end'];
// 184 ③ (the web build turns the tutorial on for new saves only): a save that has played. Anything hatched or met (an animal in any
// state, a codex cell, a hatch counted). Not betaIntro nor nestTapped: the intro's 시작 and the nest button set them, and a new player's tap
// there can come before tut181.js has run once (a slow phone), which would cost them the tutorial (184 ③ review)
export const played = S => S.animals.length > 0 || Object.keys(S.codex || {}).length > 0 || (S.stats?.hatch || 0) > 0;
export const fedOnce = a => !!a && (a.fedDay != null || !growing(a)); // fed once, or no feed button (not a growing baby)
export function step181(S, now) {
  const v = S.flags.tut181; if (v === 'done' || v === 'skip' || v === 'again') return null;
  if (v == null && played(S)) return null; // 184 ③: no step kept and played already (a save from before the tutorial): none, 'done' (tut181.js)
  const a = firstFriend(S), from = Math.max(0, STEPS181.indexOf(typeof v === 'string' ? v : '')), done = { hatch: !!a, name: !!S.flags.nm170 || !!a?.nm,
    pet: (S.stats?.pet || 0) > 0, feed: fedOnce(a) || !!a && !feedsLeft(a, now), decor: false, codex: false, nest: (S.stats?.hatch || 0) >= 3, end: !!S.flags.end170 || step170(S, now) === null };
  return STEPS181.find((k, i) => i >= from && !done[k]) ?? null;
}
// the tutorial's tulips (Q3; any habitat has them): one stored prop when none is stored in that habitat, once a save (first.tutProp), never while replaying
export function tutGift(S, now, hab = 'meadow') {
  if (S.flags.tut181 === 'again' || S.first?.tutProp || S.props.some(p => !p.placed && !p.nat && p.hab === hab)) return null;
  const p = { uid: S.nextId++, prop: 'tulips', hab, placed: false, x: 0, z: 0, rot: 0 }; S.props.push(p); S.first = { ...S.first, tutProp: now }; return p;
}
// 170 D: the end card gives the 첫날 선물 (FIRST.prop + hearts) now, once (first.gift; firstCheck still gives each task's hearts, then no
// second gift); type firstEnd: told on that card, not by first.js
export function firstEnd(S, now, rng = Math.random) {
  S.flags.end170 = 1; if (S.first?.all || S.first?.gift) return { events: [] };
  S.first = { ...S.first, gift: now }; return { got: give(S, { prop: FIRST.prop, hearts: FIRST.hearts }, now, rng, S.flags.lastHab), events: [{ type: 'firstEnd' }] };
}
// 236 B (?tut228, docs/design/tutorial-2.md 4·7): the 이정표 판. Its rows: FIRST's hatch · prop · photo (read here, their ♥ stay FIRST's) and
// FIRST2's own (each once: S.first['f2:' + id] = when, its ♥), G190's ser · req · swap only with it (g). All rows done: FIRST2.hearts once
// (f2:all). No day limit on giving (Q3 나: FIRST2.days is only how long the line leads). S.first is a save's: fromSave keeps finite values only
export const F2_V = { yard: S => S.flags?.lastHab === 'yard', ser: S => (S.ser?.m1?.n || 0) >= 3, req: S => (S.stats?.req || 0) > 0, swap: S => (S.stats?.swap || 0) > 0 };
export const f2Rows = (g = G190) => ['hatch', 'prop', 'yard', ...g ? ['ser', 'req', 'swap'] : [], 'photo'];
export const f2Done = (S, id) => { const t = FIRST.tasks.find(t => t.id === id); return t ? !!S.first?.[id] || firstGot(S, t) >= t.n : !!S.first?.['f2:' + id]; };
export const f2On = (S, now) => Array.from({ length: FIRST2.days }, (_, i) => dayOf(new Date(S.since).setHours(12, 0, 0, 0) + i * DAY_MS)).includes(dayOf(now)); // the line leads (Q19: never shown as a date)
export function first2Check(S, now, ev, g = G190) {
  if (!S.first?.f2) { if (!f2On(S, now)) return; S.first = { ...S.first, f2: now }; } // the board's time began (a save past its days before that: never)
  for (const t of FIRST2.tasks) if ((!t.g190 || g) && !S.first?.['f2:' + t.id] && F2_V[t.id](S)) { S.first = { ...S.first, ['f2:' + t.id]: now }; S.hearts += t.hearts; ev.push({ type: 'first2', id: t.id, hearts: t.hearts }); }
  if (!S.first?.['f2:all'] && f2Rows(g).every(id => f2Done(S, id))) { S.first = { ...S.first, 'f2:all': now }; S.hearts += FIRST2.hearts; ev.push({ type: 'first2All', hearts: FIRST2.hearts }); }
}
// 236 B 7-1: a first-day step done by hand: FIRST2.praise ♥ once a step (flags['tp:' + step]); never while replaying (flags.tut181 'again')
export function tutPraise(S, step) {
  if (S.flags.tut181 === 'again' || !STEPS181.includes(step) || step === 'end' || S.flags['tp:' + step]) return { n: 0 };
  S.flags['tp:' + step] = 1; S.hearts += FIRST2.praise; return { n: FIRST2.praise };
}
// 174 앱인토스 보상형 광고: one waiting slot `ms` sooner (start moves with it, so the progress ring stays true); null when nothing waits
export function hurry(S, i, ms, now) {
  const s = S.slots[i]; if (!s || !(ms > 0) || now >= s.end) return null;
  const cut = Math.min(ms, s.end - now); s.start -= cut; s.end -= cut; return { cut, events: [] };
}
// 184 ⑤: a hatch slot's time, the one place for it (takeEgg, takeGift, guests.js); 광고 제거 (S.noAds) x AD.perk.hatchX
export const hatchMs = (S, e, type = e.type) => B.hatch[e.rarity] * (EGG[type]?.hatchScale ?? 1) * (S.noAds ? B.ad.perk.hatchX : 1);
// 184 ⑤ (docs/ad-interstitial.md 3-2): src/toss.js's KEY.ad text -> { o: today's record, prev: the last day before today { d, fi, el } | null }.
// Local storage can break: through scrub (135-2), then each field by its shape; broken or missing text is an empty record.
// o: d (dayOf), n (rewarded today), fi (interstitials today; the control group's counted ones), el (today in the measurement),
// fa / ra (last interstitial / rewarded shown; a time ahead of now becomes now: a clock turned back blocks 30 min, not for ever), eggs
export function adLog(text, now) {
  let r = null; try { r = scrub(JSON.parse(text)); } catch { /* none, broken */ }
  if (!isObj(r)) r = {};
  const int = (v, hi) => Number.isInteger(v) && v >= 0 ? Math.min(v, hi) : 0, t = v => Number.isFinite(v) && v > 0 ? Math.min(v, now) : 0;
  const d = typeof r.d === 'string' && r.d.length < 40 ? r.d : '', today = dayOf(now), el = r.el === 1 ? 1 : 0;
  const o = { d: today, n: 0, fi: 0, el: 0, fa: t(r.fa), ra: t(r.ra), eggs: Array.isArray(r.eggs) ? r.eggs.filter(Number.isInteger).slice(-30) : [] };
  if (d === today) Object.assign(o, { n: int(r.n, 9), fi: int(r.fi, 9), el });
  return { o, prev: d && d !== today ? { d, fi: int(r.fi, 9), el } : null, fix: [r.fa, r.ra].some(v => Number.isFinite(v) && v > now) }; // fix: write o back (a time ahead clamped)
}
// 184 ⑤ the control group (Q3): by the Toss user's hash (src/toss.js OWNER, hex), the same group on every phone of that account
export const adHo = (h, share) => typeof h === 'string' && /^[0-9a-f]{2}/.test(h) && parseInt(h.slice(0, 2), 16) / 256 < share;
// 184 ⑤ the interstitial's gate (3-1), in this order: 'show' | 'load' (show once one is loaded) | 'ho' (the control group: counted, not
// shown) | why not: 'off' (not a place) 'tut' 'new' (calendar days 0~2) 'paid' (광고 제거) 'day' 'gap' 'rw' (after a rewarded) 'busy'
// 'session' (a visit's first minutes). o: adLog(...).o; c: the screen's side { at, tut, noAds, busy, since (this visit), ho, loaded }
export function adGate(S, o, now, c) {
  const I = B.ad.i;
  if (!I.at.includes(c.at)) return 'off';
  if (c.tut || step181(S, now) !== null || step170(S, now) !== null) return 'tut';
  if (!Number.isFinite(S.since) || dayNo(now) - dayNo(S.since) < I.days) return 'new';
  if (c.noAds || S.noAds) return 'paid';
  if (o.fi >= I.day) return 'day';
  if (now - o.fa < I.gap) return 'gap';
  if (now - o.ra < I.afterRw) return 'rw';
  if (c.busy) return 'busy';
  if (now - c.since < I.session) return 'session';
  if (c.ho) return 'ho';
  return c.loaded ? 'show' : 'load';
}
// 184 ⑤ the rewarded one (174/182, Q4): asked once per egg (o.eggs), B.ad.day a day, not in an egg's last B.ad.minLeft, not before
// B.ad.after hatches. 'ad' (ask, the ad loaded) | 'free' (광고 제거: the same offer without an ad) | null. c: { egg, left, ready }
export function rwGate(S, o, c) {
  const A = B.ad;
  if (c.egg == null || o.n >= A.day || o.eggs.includes(c.egg) || !(c.left >= A.minLeft) || (S.stats?.hatch || 0) < A.after) return null;
  return S.noAds ? 'free' : c.ready ? 'ad' : null;
}
// debug: pretend `ms` passed (every timestamp moves back), then catch up
export function skip(S, ms, now, rng = Math.random) {
  for (const n of Object.values(S.nests)) n.t -= ms;
  for (const s of S.slots) if (s) { s.start -= ms; s.end -= ms; }
  for (const a of S.animals) { a.born -= ms; if (a.gAt != null) a.gAt -= ms; if (a.adultAt != null) a.adultAt -= ms; a.heartAt -= ms; if (a.stroll) { a.stroll.start -= ms; a.stroll.end -= ms; } }
  if (Number.isFinite(S.jAt)) S.jAt -= ms; // 170 B
  if (Number.isFinite(S.flags.lvCard?.at)) S.flags.lvCard.at -= ms; // 41 D: level.js's gap between level cards
  for (const M of Object.values(S.myth)) for (const k in M) if (k !== 'bond' && k !== 'read' && k !== 'pn' && Number.isFinite(M[k])) M[k] -= ms; // 14-1 (152 D: each; 158: pn a count)
  for (const M of Object.values(S.myth)) if (M.pd != null && ms >= 864e5) delete M.pd; // 158: a day or more skipped, today's horn roll is new
  for (const g of S.visit.guests) { g.at -= ms; g.until -= ms; } // 16-1
  if (S.pals.at) S.pals.at -= ms; for (const p of S.pals.list) p.at -= ms; // 17-1
  if (S.art.here) S.art.here -= ms; // 17-2: skipped time is time away
  if (S.wild.d) S.wild.d -= Math.round(ms / 864e5); // 17-3: whole days skipped grow
  skipGuests(S, ms); // 66-1
  return advance(S, now, rng);
}
