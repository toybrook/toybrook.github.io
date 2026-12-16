// All game content and numbers, in one place. No other file names a species, habitat, variant, material,
// accessory or egg type, or knows how many there are: they all read these lists.
//   new species      = one line in SPECIES (+ its MODELS entry if it has a new body, + its legendary looks in materials.js)
//   new shared look  = one line in SHARED_VARIANTS (+ the material in materials.js); every species gets it
//   new species-only = one line in that species' `extra` (+ the material)
//   new colour       = one entry in a `colors` list (or a species' `palette`)
//   new accessory    = one line in ACCESSORIES (+ its GLB from tools/bake-accessories.mjs)
//   new egg / event  = one line in EGG_TYPES
//   new habitat      = one line in HABITATS (it unlocks after the one before it)
//   new prop         = one line in PROPS (+ its look in that habitat's props.js decorModel)
// Pure data: no DOM, no three.js, so tools/check-eggs.mjs can import it in Node.
import { $t } from '../i18n/i18n.js';

import { GUEST_PROPS, PROP_TAGS } from './guests-data.js'; // 66-1; 255 E-22 PROP_TAGS
import { WEAR_FIT } from './wear-fit.js'; // 345
export const SCHEMA_VERSION = 16; // shape of the save; bump with a migration in rules.js (16: 199 A (188) S.myth[id].come, the mythics' order gone (rules.js mythTo16); 15: 184 ④ S.yard, the 나의 뜰 part (game/yard.js yardPart; before, its own key toyhabitat.yard), shape checked in rules.js tidyYard; 14: 170 B 정 레벨 a.j, S.jAt; 13: 152 D S.myth by MYTHIC id; 2: pity, album, animal acc/pending; 3: animal color, colors seen; 4: display, props; 5: growth gauge, 꼬마 사탕, codex baby/adult; 6: habitat expansion; 7: natives as props, ground paint; 8: 정원사 레벨 xp; 9: 도전 과제 ach, title, stats; 10: 28-1 zones, props past the open ground put away; 11: inbox 42 the board 1.5x, props moved together in groups; 12: 95 kept accessories S.accs, animal s = hatched secret)
export const CONTENT_VERSION = 9; // bump when the lists below change (3: launch materials, one legendary each; marble and gold left the lists; 4: colour ids glitter gold -> violet, amber yellow -> honey; 5: meadow rabbit, pig, chicken; 6: meadow sheep, cow; 7: pond (turtle, otter, swan, flamingo, capybara; the duck moved from the meadow); 8: snow (penguin, polar bear, seal, arctic fox, reindeer, snowy owl); 9: dino (triceratops, brachiosaurus, stegosaurus, ankylosaurus, T. rex, pteranodon))

const MIN = 60 * 1000;
// inbox 22: which build this is. 'beta' now; 'release' at launch. A release build opens no beta save or backup (all start
// over); the save and every backup carry it. Only here (config.js passes it on; the decor code of 24-2 is layout only and
// opens in either). It also picks the PACE table below.
export const EDITION = 'beta';
// inbox 65: held back from the public build until the user okays them (14-1·14-2 신수와 이야기 카드, 14-3 공룡 정글). Off here;
// tools/build-web.mjs turns this line on, tools/check-hold.mjs checks the built rules. The save's shape is the same either way
export const HOLD = { myth: false, dino: true }; // release build: the jungle held back (inbox 65; 14-1·14-2 out from 0.77.0, inbox 66-0)
// inbox 31 진행 속도, one table per edition. beta: quick and fun (the open beta; check-eggs sim 31 sets it against its goals:
// 3 hatches and a first adult in a new game's first 10 minutes, the pond in a day, the snow in 3, level 10 in 2 days and 20
// and 땅 넓히기 step 6 in about a week, for 3 visits a day of 10 minutes). release: the numbers as they were (sims 16~18), to be
// set again before launch. Never in here: the odds (RARITIES, EGG_TYPES odds, tierWeight, color, secret) and the pity counts.
//   nest:   one egg every `every` per open habitat nest, piling up to `max` while closed; a new game starts with `start`
//           (startRarity); its first `early.n` eggs (hatched + in slots + in nests) come every early.every; a habitat that
//           opens starts with `onUnlock` eggs (rolled as usual)
//   hatch:  x the egg type's hatchScale;   slots: hatch slots
//   grow:   baby -> adult (inbox 14): a gauge that fills with time while the baby is out (time: the variant's rarity), plus
//           `pet` for each petting tap that gives a heart and `feed` for each feed (at most `feeds` a day per baby)
//   heart:  temporary (19단계 특별 행동 replaces it): tap an animal, once per cooldown each, `daily` a day (refills at local midnight)
//   sendBack: hearts for sending back a variant already in the codex (on the reveal card). Never shards
//   unlock: next habitat: `need` cells of the previous codex (fixed per habitat, 138-A) + this many hearts (a threshold, not spent); friends: the second
//           habitat also opens once this many eggs have hatched (92-2)
//   nest.fast: hatch times of a new game's first eggs (92-1), then hatch × hatchScale
//   expand: 땅 넓히기 prices;   xp: 정원사 레벨 XP (BALANCE.level.xp)
//   play:   28-2 놀이 소품: their prices (PROPS) and the level each opens at (merged into BALANCE.level.unlock). Set again with the
//           release balance (11차): release has the beta numbers for now. 28-6: the 땅 tab's stamps too, and the line brushes' levels
// 13-1 산책 (PACE stroll, both editions): h hours out; hearts and candy (227 A: paid as its ♥, rules give) when it comes back, and with `prop` chance the next
// STROLL_PROPS gift. slots: [level, at once] (the last one reached). Hearts set by the check-eggs sim: a player who never pets
// gets one small prop a day from one visit (3 x 8 h), two from two visits
const STROLL = { hours: [1, 4, 8], hearts: { 1: 3, 4: 6, 8: 8 }, candy: { 1: 0, 4: 1, 8: 1 }, prop: { 1: 0.05, 4: 0.15, 8: 0.25 }, slots: [[1, 3], [6, 4], [12, 5]], cards: 200 };
// 13-2 놀이 장면 (PACE scene, both editions): hearts the first time each SCENES one is seen
const SCENE = { hearts: 10 };
// 13-3 오늘의 진열대: n props every `hours` (a fixed order), one at -off; every `every`-th display one shows a 진열대 색
const SHELF = { hours: 3, n: 3, off: 0.2, every: 2 };
// 15-1 계절 이벤트 (EVENTS below): 「곧 끝나요」 on the top bar this many days before an event ends
const EVENT = { soon: 2 };
// 14-1 신수의 부름 (MYTHIC below, rules.js mythTick): its first fire prints on day `day` (from S.since, 06:00), a campfire's `nights`
// nights before the burnt hoofprints, then a guest `guest` days of bond (0: it settles the night it comes). release: placeholders
// 16-1 놀러 보내기 (game/visit.js): a guest stays `stay` (real time), at most `max` at once; a postcard back gives ♥`card`, `cardDaily` a day
const VISIT = { stay: 24 * 60 * MIN, max: 3, card: 10, cardDaily: 3 };
// 16-2 특별한 하늘 (sky.js, 가안): a night's odds (a real meteor shower peak: 유성우 for sure); aurora: snow more often, red of the aurora nights;
// bow2: a day's rainbow is a double one; miss: no 유성우·오로라 seen this many nights -> the next one has one; first: ♥ a 하늘 기록 slot first filled
const SKY = { meteor: 0.25, aurora: 0.2, auroraSnow: 0.4, red: 0.05, comet: 0.07, bow2: 0.15, miss: 5, first: 5 };
// 17-1 단짝 (game/pals.js, 가안): two friends whose 성격 go together, out in the same place `hours` in all (real time, the app shut
// too) -> 단짝; one new pair a day, a place one pair per `per` friends out (1 at least)
const PAL = { hours: 20, per: 6 };
// 138-A 사용자 결정 (11/17): a habitat opens at this many cells of the one before's codex, fixed — the public codex's 20 % on
// 11/17 (meadow 91 · pond 91 · snow 90 cells). New looks, legendaries or myths add cells, never more to open the next one
export const UNLOCK_NEED = { pond: 19, snow: 19, dino: 18 };
// 113 단짝 놀이 (game/pals.js duoOf, animals/play.js): each pair's prop (a play prop kind both species use, that its place can have;
// none: the campfire), the two on it together: ♥first the first time, ♥hearts at most once a day after; max pairs at it at once a place
export const DUO = { kinds: ['seesaw', 'swing', 'fountain', 'campfire', 'feeder'], first: 20, hearts: 3, max: 2 };
const MYTH = { beta: { day: 1, nights: 1, guest: 3 }, release: { day: 3, nights: 3, guest: 7 } }; // release: it comes in about a week, settles in about two (check-eggs 14-1)
// 174·182: the Toss rewarded ad (src/toss.js): an egg `cut` sooner, `day` a day, asked only when it has `minLeft` or more to go
// and the save has hatched `after` or more (the first day's fast eggs are never asked about)
const AD = { cut: 60 * MIN, day: 3, minLeft: 5 * MIN, after: 12,
  // 184 ⑤ (docs/ad-interstitial.md 4절): the interstitial, behind ADI184 (below). at: its places (only the hatch card's last answer),
  // days: none on a new game's calendar days 0~2, day: a day (Q2: 2), gap / afterRw: after the last interstitial / rewarded, session: a
  // visit's first minutes, left: a leave this soon after it counts as 이탈, holdout: the control group's share (Q3: 20 %, 2 weeks)
  i: { at: ['nest'], days: 3, day: 2, gap: 30 * MIN, afterRw: 30 * MIN, session: 5 * MIN, left: 60e3, holdout: 0.2 },
  perk: { hatchX: 0.9 } }; // 184 ⑤ 광고 제거 (S.noAds; not sold yet, Q6): a hatch slot's time x0.9 (206 A user decision 11/21, was 0.8)
export const PACE = {
  release: {
    // 182 ① (177 A 2판, docs/balance-release.md 9절): the Toss build is this edition (build-web toss() sets EDITION)
    nest: { every: 180 * MIN, max: 8, start: 3, startRarity: 'common', fast: [0, 10e3, 15e3, 60e3, 60e3, 60e3], early: [{ n: 6, every: 2 * MIN }, { n: 12, every: 5 * MIN }], onUnlock: 3,
      release: { common: 2, rare: 5, heroic: 15, legendary: 40 }, slotsByLevel: [[1, 3], [6, 4], [12, 5]], gifts: 5 },
    hatch: { common: 2 * MIN, rare: 15 * MIN, heroic: 60 * MIN, legendary: 240 * MIN },
    slots: 3,
    grow: { time: { common: 5 * MIN, rare: 20 * MIN, heroic: 60 * MIN, legendary: 120 * MIN }, pet: 0.02, feed: 0.1, feeds: 3 },
    heart: { perTap: 1, cooldown: 10 * 1000, daily: 40 },
    sendBack: { common: 3, rare: 8, heroic: 25, legendary: 80 },
    codexHeart: 2,
    unlock: { need: UNLOCK_NEED, hearts: 30, friends: 6 },
    expand: [20, 45, 140, 200, 400, 650],
    priceX: { small: 1, big: 1 },                    // 42 F-1: prop prices as listed (PROPS price; the beta x is below)
    xp: { codex: 3, grown: 1, pet: 1, petDaily: 10, login: 5, achieve: 10 },
    play: { price: { seesaw: 70, ball: 30, hammock: 60, feeder: 40, campfire: 50, slide: 120, fountain: 150, musicbox: 80, bubbles: 60, lights: 70, fireworks: 60, pinhill: 90, bell: 50, rail: 10, railcurve: 10, railfork: 20, railbridge: 40, table: 40, shelf: 50, platform: 70, doll: 30, hillock: 40, puddle: 40, flowermound: 50, rockmound: 50 }, level: { 'set:friends': 6, 'prop:slide': 10, 'prop:fountain': 12, 'set:toys': 8, 'set:train': 7, 'set:home': 5, 'brush:stonepath': 3, 'prop:hillock': 3, 'brush:fenceline': 4, 'prop:puddle': 4, 'brush:plank': 5, 'prop:flowermound': 5, 'brush:wall': 6, 'prop:rockmound': 6 } },
    stroll: STROLL,
    scene: SCENE,
    shelf: SHELF,
    event: EVENT,
    myth: MYTH.release,
    ad: AD,
    visit: VISIT,
    sky: SKY,
    pal: PAL,
  },
  beta: { // max 20: 10 h of eggs (the night between the last visit and the first); slots 3: with 2 the snow opened on day 4 (inbox-31.md)
    nest: { every: 30 * MIN, max: 20, start: 3, startRarity: 'common', fast: [0, 10e3, 15e3], early: [{ n: 6, every: 2 * MIN }, { n: 12, every: 5 * MIN }], onUnlock: 3,
      release: { common: 2, rare: 5, heroic: 15, legendary: 40 }, slotsByLevel: [[1, 3], [6, 4], [12, 5]], gifts: 5 }, // 112: 놓아주기 hearts by rarity, hatch slots by garden level, gift eggs waiting over a full nest (then GIFT.eggHearts). 92-1: 3 eggs to start, the first three hatch in 0·10·15 s (fast); 41 D: eggs 1~6 2 min apart, 7~12 5 min (8 left a 6.8 min wait, report inbox-41 D)
    hatch: { common: 1 * MIN, rare: 3 * MIN, heroic: 8 * MIN, legendary: 20 * MIN },
    slots: 3,
    grow: { time: { common: 5 * MIN, rare: 10 * MIN, heroic: 20 * MIN, legendary: 40 * MIN }, pet: 0.02, feed: 0.1, feeds: 3 },
    heart: { perTap: 1, cooldown: 10 * 1000, daily: 120 },
    sendBack: { common: 6, rare: 15, heroic: 40, legendary: 120 },
    codexHeart: 3,                                   // inbox 38: hearts when a codex cell is filled for the first time
    unlock: { need: UNLOCK_NEED, hearts: 30, friends: 8 },  // 92-2: the second habitat (연못) also opens at `friends` hatched (sim-guests 3: 8th hatch at 2.6~7 min, middle ~4.5)
    expand: [20, 45, 140, 200, 400, 650],
    priceX: { small: 0.75, big: 0.5 },               // 42 F-1: prop prices x (big: listed ♥100 and up), to 5 hearts. inbox 51: small 1 -> 0.75 (the player found props dear); sim: one every 10~20 min, a big one on day 2
    xp: { codex: 8, grown: 2, pet: 1, petDaily: 10, login: 5, achieve: 10 },
    play: { price: { seesaw: 70, ball: 30, hammock: 60, feeder: 40, campfire: 50, slide: 120, fountain: 150, musicbox: 80, bubbles: 60, lights: 70, fireworks: 60, pinhill: 90, bell: 50, rail: 10, railcurve: 10, railfork: 20, railbridge: 40, table: 40, shelf: 50, platform: 70, doll: 30, hillock: 40, puddle: 40, flowermound: 50, rockmound: 50 }, level: { 'set:friends': 6, 'prop:slide': 10, 'prop:fountain': 12, 'set:toys': 8, 'set:train': 7, 'set:home': 5, 'brush:stonepath': 3, 'prop:hillock': 3, 'brush:fenceline': 4, 'prop:puddle': 4, 'brush:plank': 5, 'prop:flowermound': 5, 'brush:wall': 6, 'prop:rockmound': 6 } },
    stroll: STROLL,
    scene: SCENE,
    shelf: SHELF,
    event: EVENT,
    myth: MYTH.beta,
    ad: AD,
    visit: VISIT,
    sky: SKY,
    pal: PAL,
  },
};
const P = PACE[EDITION];
export const BALANCE = {
  nest: P.nest, hatch: P.hatch, slots: P.slots, grow: P.grow, heart: P.heart, sendBack: P.sendBack, codexHeart: P.codexHeart, stroll: P.stroll, scene: P.scene, shelf: P.shelf, event: P.event, myth: P.myth, visit: P.visit, sky: P.sky, pal: P.pal, ad: P.ad, // PACE (above)
  candy: { price: 15, free: 1 },                     // 꼬마 사탕 (inbox 14): holds a baby's growth (nothing shows on it); given back when it grows on. Hearts; a new game has `free`
  pity: { heroic: 30, legendary: 180 },              // shard gauges per egg type: every egg cracked +1 to each; full = the next egg is that rarity (legendary first).
                                                     // A natural one of that rarity or better empties the gauge. Guaranteed eggs prefer variants not owned yet
  // 170 B 정 레벨 (rules.js affLevel): points. at = where Lv1..Lv10 start; 0~3 is the growth gauge x3 (Lv2 = 1/3 the twirl, Lv3 = 2/3,
  // Lv4 = grown up), past it the hours a friend has spent out (idle an hour) plus its bonuses: the day's first pet (first), then each
  // pet and play scene (pet, play: at most `day` a day each friend), a walk (stroll an hour away). Lv5 = 6 h out past grown, Lv10 = 6 days.
  // heart: the day's first pet of a friend gives floor(Lv/2) hearts more, at most `heart`, at most `heartDay` a day in all;
  // gift: Lv10 (단짝) walk hearts x gift. All of it to be set again before launch (docs/balance-data.md)
  aff: { at: [0, 1, 2, 3, 9, 21, 39, 63, 99, 147], idle: 1, first: 4, pet: 1, play: 1, day: 4, stroll: 1.5, heart: 5, heartDay: 20, gift: 1.25 },
  secret: { chance: 0.03, sendBackX: 2 },            // any hatch: this chance of wearing one accessory (all equally likely); sending a secret back pays x2
  unlock: P.unlock,                                  // PACE
  maxVisible: 12,                                    // animals out in one habitat; also each zone's room (HABITATS room). Over either: storage
  decor: { max: 8, rails: 40 },                     // props placed in one habitat at once, before 땅 넓히기 (then expand.decor).
                                                     // rails (28-4): rail pieces are counted apart (a bridge counts 2), at most this many
  // 땅 넓히기 (21-3b, 6 steps since 22-2): per habitat, bought with hearts (spent), optional. Step n: the habitat's room x room[n-1]
  // and visible[n-1] animals out (instead of maxVisible), decor[n-1] props placed (instead of decor.max, inbox 16); the board one
  // band wider all round (layout.js; step 6 about twice step 0). Prices: check-eggs sim 17 (steps 1-3) and 17b (4-6: about 2
  // weeks to step 4, 1-2 months to step 6 for normal play). Animals stop at 20: 24 at step 6 fell under 30fps on a phone-size
  // screen with the CPU slowed 4x (22-2 report)
  expand: { price: P.expand, room: [1.25, 1.5, 1.75, 1.83, 1.92, 2.0], visible: [14, 16, 18, 20, 22, 24], decor: [11, 14, 17, 20, 23, 26] },
  // 23-1 정원사 레벨: XP for a new codex cell (the most), a baby growing up, petting (pet for each of the day's first petDaily
  // hearts), the day's first visit (no streak), 도전 과제 (23-2). at[n-1]: the total XP of level n (check-eggs sim 18: normal play
  // about level 5 the first day, 10 in a week, 20 in one to two months); past the table, `after` more XP a level (nothing new).
  // unlock: what a level lets the player buy (prices as before): set: every prop of that SETS entry, prop:, brush: (BRUSHES),
  // expand:n = 땅 넓히기 step n. What is not listed is there from level 1. Opening a habitat still asks for its codex (unlock).
  level: {
    xp: P.xp, // PACE
    at: [0, 15, 40, 70, 100, 150, 210, 290, 380, 570, 660, 750, 840, 930, 1020, 1110, 1200, 1290, 1390, 1490],
    after: 100,
    unlock: {
      2: ['set:ranch'], 3: ['expand:2', 'brush:sand'], 4: ['set:woods', 'prop:tunnel'], 5: ['set:water', 'prop:picnic'], 6: ['prop:windmill'], 7: ['set:night', 'prop:snowslide'],
      8: ['expand:3', 'prop:well'], 9: ['set:play', 'brush:gravel', 'prop:carousel'], 10: ['prop:arch'], 11: ['expand:4', 'prop:gym'], 12: ['prop:balloon'], 13: ['prop:falls'],
      14: ['expand:5', 'prop:tower'], 15: ['prop:lighthouse'], 16: ['prop:barn'], 17: ['prop:greenhouse'], 18: ['expand:6', 'prop:waterwheel'], 19: ['prop:waterpav'], 20: ['prop:treehouse'], // 42 F-2: the big props along the levels
    },
  },
  attract: { per: 0.25, max: 0.5 },                  // each placed prop a species likes (PROPS effect): that species' weight in the habitat's nest eggs +25 %, at most +50 %.
                                                     // Species only: rarity, variants and colours never change
  preferMissing: { on: false, weight: 3 },           // normal eggs: weight variants nobody has yet. Off by design (decisions.md 16-1)
  tierWeight: {                                      // variants of one rarity in one species: weight by the variant's tier (players never see tiers; ?debug shows the %)
    common: { often: 1, normal: 1, seldom: 1 },
    rare: { often: 1.5, normal: 1, seldom: 0.8 },
    heroic: { often: 1.3, normal: 1, seldom: 0.7 },
  },
  color: { normal: 1, seldom: 0.25 },                // a variant's colours: weight of a normal / a seldom one (rolled after the variant)
};
for (const [k, lv] of Object.entries(P.play.level)) (BALANCE.level.unlock[lv] ??= []).push(k); // 28-2 (PACE play)
// inbox 41 B 우편함·선물 코드: a gift egg that finds every open nest full comes as this many hearts instead
export const GIFT = { eggHearts: 15 };

// 75 등급 표 (docs/tiers.md). Every screen reads a tier's name, order, colours from here: a new tier = a line here (+ its pictures).
// 알 등급 (kind 'egg', rolled from an egg's odds), in order, rarest last. egg: what an egg of this rarity looks like (material +
// colours; none = the material's first colour). color: its badge (hatch card, 친구들 list); shell: the shell piece that flies to
// its gauge. 28-6c hue/sat: the shard gauge's colour (nest.js, the rarities with a gauge); precious: 돌려보내기 asks once more
// (store.js); story: its first one gives an 이야기 카드 (story.js). 69-1 guard (전설 중복 보호): an egg of this rarity gives a look
// nobody has yet while one is missing (rules.rollHatch; the rarity odds and gauges stay). Saves keep the id, so an id never changes.
export const RARITIES = [
  { id: 'common', kind: 'egg', name: $t('일반'), color: '#a08a6e', shell: '#f6e2bd', egg: { mat: 'spots', colors: { body: '#fff1d6', second: '#e2ad7a', accent: '#fff1d6' } } },
  { id: 'rare', kind: 'egg', name: $t('희귀'), color: '#d9667f', shell: '#f2a7b4', egg: { mat: 'glass' } },
  { id: 'heroic', kind: 'egg', name: $t('영웅'), color: '#4a6fd0', shell: '#cfdcff', egg: { mat: 'bluewhite' }, hue: 218, sat: 60 },
  { id: 'legendary', kind: 'egg', name: $t('전설'), color: '#d39a12', shell: '#f2c24f', egg: { mat: 'gold' }, hue: 42, sat: 85, precious: true, story: true, guard: true },
];
// 75 해서 얻는 등급 (kind 'earned', no odds): got by playing, each with its own rules file. Add freely.
export const EARNED_TIERS = [
  { id: 'wanderer', kind: 'earned', name: $t('방랑자'), color: '#7a9a5a' }, // 66-1 떠돌이 손님 (game/guests.js)
  { id: 'myth', kind: 'earned', name: $t('신수'), color: '#c8452e' }, // 14-1 MYTHIC (rules.js mythTick)
  // 66-3: rows to come, the same frame (a GUESTS entry with tier: 'season' / 'sky' fills one). soon: no cells yet, the codex shows no row
  { id: 'season', kind: 'earned', name: $t('계절 손님'), color: '#d88a3a', soon: true },
  { id: 'sky', kind: 'earned', name: $t('하늘 손님'), color: '#5a6ec8', soon: true },
];
// 66-3 모으기 판: a habitat's whole (its egg cells, its 떠돌이 settled, its 신수: rules.js wholeOf). At each share of it, once:
// a big prop (to storage), 'expand' (the next 땅 넓히기 free: 새 구역; still opened by Lv), the other big prop
export const COMPLETE = { at: [1 / 3, 2 / 3, 1], meadow: ['windmill', 'expand', 'barn'], pond: ['lighthouse', 'expand', 'waterpav'], snow: ['igloo', 'expand', 'snowslide'], dino: ['ribs', 'expand', 'dinonest'] };

// Every species gets all of these (variant id = material id). Rarity is how showy the look is, not what it is made of.
// tier: often / normal / seldom (BALANCE.tierWeight). colors: [{ id, name, ...the material's colour values, seldom? }]
// (the first is the default; a species' `palette` replaces a list). Commons have no shared list: each species paints them.
// A colour is the same look in other colours; a different texture, light or pattern is a new variant.
// Rarity shows in the material only: accessories are a separate secret (BALANCE.secret).
export const SHARED_VARIANTS = [
  { id: 'solid', rarity: 'common', tier: 'normal', name: $t('단색') },
  { id: 'twotone', rarity: 'common', tier: 'normal', name: $t('투톤') },
  { id: 'spots', rarity: 'common', tier: 'normal', name: $t('점박이') },
  { id: 'stripes', rarity: 'common', tier: 'normal', name: $t('줄무늬') },
  { id: 'gradient', rarity: 'common', tier: 'normal', name: $t('그라데이션') },
  { id: 'glass', rarity: 'rare', tier: 'often', name: $t('유리'), colors: [
    { id: 'clear', name: $t('맑은'), tint: '#f3faff' }, { id: 'sea', name: $t('바다'), tint: '#8fd6ea' }, { id: 'amethyst', name: $t('자수정'), tint: '#c7a2f2', seldom: true }] },
  { id: 'jelly', rarity: 'rare', tier: 'normal', name: $t('젤리'), colors: [
    { id: 'strawberry', name: $t('딸기'), body: '#ffbcc9' }, { id: 'grape', name: $t('포도'), body: '#c9a6ff' }, { id: 'melon', name: $t('멜론'), body: '#b4ec94', seldom: true }] },
  { id: 'celadon', rarity: 'rare', tier: 'normal', name: $t('청자'), colors: [
    { id: 'jade', name: $t('비색'), body: '#a9cbb2', accent: '#86b495' }, { id: 'sky', name: $t('하늘빛'), body: '#a8c5d8', accent: '#85a6be' }, { id: 'honey', name: $t('황유'), body: '#d9c48c', accent: '#bba366', seldom: true }] },
  { id: 'glow', rarity: 'rare', tier: 'normal', name: $t('야광'), colors: [
    { id: 'lime', name: $t('연두'), body: '#b4ff3c' }, { id: 'sky', name: $t('하늘'), body: '#5fd6ff' }, { id: 'pink', name: $t('분홍'), body: '#ff7ccc', seldom: true }] },
  { id: 'glitter', rarity: 'rare', tier: 'seldom', name: $t('글리터 레진'), colors: [
    { id: 'violet', name: $t('보랏빛'), tint: '#f0e6ff', glitter: '#9a55ff' }, { id: 'silver', name: $t('은빛'), tint: '#eef3fb', glitter: '#e6edf7' }, { id: 'pink', name: $t('분홍'), tint: '#ffe4ee', glitter: '#ff86bd', seldom: true }] },
  { id: 'bluewhite', rarity: 'heroic', tier: 'often', name: $t('청화백자'), colors: [
    { id: 'cobalt', name: $t('청화'), ink: '#1e3a94' }, { id: 'iron', name: $t('철화'), ink: '#6e3b1c' }, { id: 'copper', name: $t('진사'), ink: '#a8262c', seldom: true }] },
  { id: 'najeon', rarity: 'heroic', tier: 'normal', name: $t('자개'), colors: [
    { id: 'black', name: $t('흑칠'), body: '#120e0c' }, { id: 'green', name: $t('녹칠'), body: '#0c2a1c' }, { id: 'red', name: $t('주칠'), body: '#5e140e', seldom: true }] },
  { id: 'bubble', rarity: 'heroic', tier: 'normal', name: $t('비눗방울 펄'), colors: [
    { id: 'clear', name: $t('맑은'), tint: '#f6fbff' }, { id: 'sky', name: $t('하늘'), tint: '#b9e0ff' }, { id: 'pink', name: $t('분홍'), tint: '#ffcfe3', seldom: true }] },
  { id: 'stained', rarity: 'heroic', tier: 'seldom', name: $t('스테인드글라스'), colors: [
    { id: 'chapel', name: $t('성당'), a: '#c4102e', b: '#1840c8', c: '#0f9a4a', d: '#8a28c8' }, { id: 'forest', name: $t('숲'), a: '#0e8f4a', b: '#78c41a', c: '#0f7d8c', d: '#1c4fb0' }, { id: 'sunset', name: $t('노을'), a: '#f08418', b: '#c8143c', c: '#8a28b0', d: '#f5c21a', seldom: true }] },
  // 대리석 (marble) left the launch list in 16-2; its look stays in materials.js as an update candidate.
];

// Secret accessories: separate GLBs (tools/bake-accessories.mjs), worn at a model attach slot, small on a baby and full size
// on an adult. Own colours (keyed by GLB material name), never the variant's. Any animal can hatch wearing one (BALANCE.secret).
export const ACCESSORIES = {
  strawhat: { name: $t('밀짚모자'), wear: $t('밀짚모자를 쓰고'), slot: 'head', file: 'assets/models/acc_strawhat.glb', colors: { body: '#ebc46e', accent: '#d9573f' } },
  ribbon: { name: $t('리본'), wear: $t('리본을 달고'), slot: 'neck', also: 'lace', file: 'assets/models/acc_ribbon.glb', colors: { body: '#ee5577' } },
  flowercrown: { name: $t('꽃 화관'), wear: $t('꽃 화관을 쓰고'), slot: 'head', file: 'assets/models/acc_flowercrown.glb', colors: { body: '#6fae55', accent: '#ffb7cc', center: '#ffd54a' } },
  sunglasses: { name: $t('선글라스'), wear: $t('선글라스를 끼고'), slot: 'eye', file: 'assets/models/acc_sunglasses.glb', colors: { body: '#26232a', accent: '#2c3e58' } },
  scarf: { name: $t('목도리'), wear: $t('목도리를 두르고'), slot: 'neck', also: 'lace', file: 'assets/models/acc_scarf.glb', colors: { body: '#d84b4b', accent: '#fff3e2' } },
  // 28-6b: nineteen more (24). also: a second slot it takes (328: every neck one takes 'lace', so the otter's cord necklace gives way);
  // glow: its materials that shine softly by night (emissive x the night, plain vinyl by day)
  crown: { name: $t('미니 왕관'), wear: $t('미니 왕관을 쓰고'), slot: 'head', file: 'assets/models/acc_crown.glb', colors: { body: '#f2c14e', center: '#e2465a' } },
  beret: { name: $t('베레모'), wear: $t('베레모를 쓰고'), slot: 'head', file: 'assets/models/acc_beret.glb', colors: { body: '#3d4f86' } },
  beanie: { name: $t('방울 털모자'), wear: $t('방울 털모자를 쓰고'), slot: 'head', file: 'assets/models/acc_beanie.glb', colors: { body: '#4f9bd9', accent: '#fff3e2' } },
  partyhat: { name: $t('고깔 파티모자'), wear: $t('고깔 파티모자를 쓰고'), slot: 'head', file: 'assets/models/acc_partyhat.glb', colors: { body: '#f07aa8', accent: '#ffe066' } },
  mushroom: { name: $t('버섯 모자'), wear: $t('버섯 모자를 쓰고'), slot: 'head', file: 'assets/models/acc_mushroom.glb', colors: { body: '#d9473f', accent: '#fff6e8' } },
  headphones: { name: $t('헤드폰'), wear: $t('헤드폰을 쓰고'), slot: 'eye', also: 'head', file: 'assets/models/acc_headphones.glb', colors: { body: '#7fc8c0', accent: '#f4f1ea' } },
  earmuffs: { name: $t('귀마개'), wear: $t('귀마개를 하고'), slot: 'eye', also: 'head', file: 'assets/models/acc_earmuffs.glb', colors: { body: '#c9b8e8', accent: '#ffc4d6' } },
  bowtie: { name: $t('나비넥타이'), wear: $t('나비넥타이를 매고'), slot: 'neck', also: 'lace', file: 'assets/models/acc_bowtie.glb', colors: { body: '#d8433f', accent: '#fffaf0' } },
  bell: { name: $t('방울 목걸이'), wear: $t('방울 목걸이를 달고'), slot: 'neck', also: 'lace', file: 'assets/models/acc_bell.glb', colors: { body: '#c8463c', accent: '#f2c14e' } },
  pearls: { name: $t('진주 목걸이'), wear: $t('진주 목걸이를 걸고'), slot: 'neck', also: 'lace', file: 'assets/models/acc_pearls.glb', colors: { body: '#e8dccb', center: '#fbf4ea' } },
  bandana: { name: $t('반다나'), wear: $t('반다나를 두르고'), slot: 'neck', also: 'lace', file: 'assets/models/acc_bandana.glb', colors: { body: '#3a78c8' } },
  medal: { name: $t('메달'), wear: $t('메달을 걸고'), slot: 'neck', also: 'lace', file: 'assets/models/acc_medal.glb', colors: { body: '#f2c14e', accent: '#3f74c9' } },
  glasses: { name: $t('동그란 안경'), wear: $t('동그란 안경을 쓰고'), slot: 'eye', file: 'assets/models/acc_glasses.glb', colors: { body: '#6b4a34' } },
  heartglasses: { name: $t('하트 선글라스'), wear: $t('하트 선글라스를 끼고'), slot: 'eye', file: 'assets/models/acc_heartglasses.glb', colors: { body: '#e8507a', accent: '#7a2140' } },
  monocle: { name: $t('외눈 안경'), wear: $t('외눈 안경을 끼고'), slot: 'eye', file: 'assets/models/acc_monocle.glb', colors: { body: '#d9b04a', center: '#d9b04a' } },
  goggles: { name: $t('물안경'), wear: $t('물안경을 쓰고'), slot: 'eye', file: 'assets/models/acc_goggles.glb', colors: { body: '#3fbfc0', accent: '#1d4f63' } },
  backpack: { name: $t('미니 배낭'), wear: $t('미니 배낭을 메고'), slot: 'back', file: 'assets/models/acc_backpack.glb', colors: { body: '#e07a3a', accent: '#f6d06a' } },
  cape: { name: $t('망토'), wear: $t('망토를 두르고'), slot: 'back', file: 'assets/models/acc_cape.glb', colors: { body: '#c8343f', accent: '#f2c14e' } },
  wings: { name: $t('반짝 날개'), wear: $t('반짝 날개를 달고'), slot: 'back', glow: ['body', 'accent'], file: 'assets/models/acc_wings.glb', colors: { body: '#fbf6ff', accent: '#ffe9a8' } },
};
// wearAt: where figure.js puts accessory k (an id of ACCESSORIES or EV_ACC) on a
// species at a stage (the model's attach slot + the species' fit; null: no such slot) — the one place both read it.
// gen: 345 (0.88.1) the one rule's placement (wear-fit.js, made by tools/check-glitch.mjs --solve) over the slot's; false = the slot's
// alone (the solver's start, and the before pictures)
export function wearAt(sp, stage, k, gen = true) {
  const b = EV_ACC[k]?.base ?? k, A = ACCESSORIES[b], at = A && MODELS[sp.model][stage]?.attach?.[A.slot]; if (!at) return null;
  const f = sp.fit?.[b] || {}, fit = { ...f, ...f[stage] }, min = (EV_ACC[k]?.min ?? A.min) || 0, F = gen && WEAR_FIT[sp.id]?.[stage]?.[k];
  if (F) return { p: [...F.p], r: [...F.r], s: Math.max(F.s, min), ...(F.e ? { e: [...F.e] } : {}) }; // e (347): a neck ring's x, z made an oval
  return { p: at.p.map((v, i) => v + (fit.p?.[i] || 0)), r: fit.r || at.r, s: Math.max(at.s * (fit.s || 1), min) };
}
// A legendary's own item (its `item`, inbox 10), held at the model's attach slot like an accessory but in the look's
// materials (materials.js LOOKS: `item`); baked by tools/bake-props.mjs. A secret accessory in the same slot wins.
export const LEGEND_ITEMS = {
  moonstone: { slot: 'lace', file: 'assets/models/prop_moonstone319.glb' }, // 수달 (328, 0.88.0; was a pebble held to the chest, prop_moonstone.glb): a ☾ pendant on a twisted cord round the neck (319·326④·328②)
  yuzu: { slot: 'head', file: 'assets/models/prop_yuzu.glb' },            // 카피바라: a yuzu on the head
};

// Bodies. files: baked GLBs (tools/bake-*.mjs), loaded only when a habitat that has the species is entered.
// move: which behaviour drives it (src/animals/<move>.js). Per stage: s = figure scale, sink = how deep it floats,
// r + seg = the body seen from above, in world units: the line seg = [back, front] along its facing, thickened by r
// (a capsule; animals keep these apart, animals/crowd.js; measured from the GLBs' bounds), legs = pivots of the separately baked leg
// (keep in step with the bake script), attach = accessory slots { p: position, r: rotation, s: scale } in model units.
// eye = the head centre (sunglasses are built round it). A baby's slots fit its own (bigger) head.
// All species are written in model units (h = top of the model, the bake script prints them) and sized by SIZE.

// Sizes (17-2): each species' adult height (feet to the top of the head or ears; a swimmer above the waterline) against the
// adult horse = 1.00; a baby is `baby` of its adult (0.70~0.80). unit = the adult horse in world units. Change a number
// here to resize a species. Species not in the game yet are written ahead. inbox 1 (temporary, the user to confirm):
// duck 0.40 -> 0.30 (a long low body read as big as the pig), rabbit 0.40 -> 0.48 (ears count in its height), chicken 0.44.
// inbox 42 C2: unit 4.5 -> 3.375 (the animals x0.75 against the world; the trees, rocks and big props grew instead: NAT_K, PROPS k)
// inbox 63: 3.375 -> 4.05 (x0.9 of 0.71: too small to see on the wide board); NAT_K and the board stay, small props keep their size
// 194 0-2~0-4 trial flag (?s186, docs/decor-redesign.md 2장·3장 크기 기준표): the size table (props x K186, natives x NAT186, band, the
// 아주 크게 clip), the animals' order (SIZE186), the home camera x1.15 (habitat.js; 405: the ?cam= knob and CAM186 gone). Photos only until the user OKs
// it; off in every build (build-web.mjs S186). Without it nothing here changes. 199 E: ?rc200 (the release candidate) turns it on too
export const S186 = true; // release build: 199 E RC200, the size table on for everyone
// 203 D4 (?rc200): no 꼬마 사탕; a reward's candy shown (and given, rules.js give) as its hearts. 227 A: in every build (a mail or code
// from outside, or one kept in a save, may still say candy); without the flag a 성장 사탕 is only bought (rules buyCandy)
export const asHearts = r => { const c = Math.max(0, Math.floor(+r?.candy) || 0); return c ? { ...r, hearts: Math.max(0, Math.floor(+r.hearts) || 0) + c * BALANCE.candy.price, candy: 0 } : r; };
export const SIZE = {
  unit: 4.05, baby: 0.75,
  horse: 1.00, cow: 0.95, polarBear: 1.05, reindeer: 0.95, flamingo: 0.85, sheep: 0.70, pig: 0.60, swan: 0.60, capybara: 0.55, // the polar bear is also the longest
  penguin: 0.55, seal: 0.45, arcticFox: 0.45, rabbit: 0.48, chicken: 0.44, otter: 0.40, snowyOwl: 0.40, duck: 0.30, turtle: 0.30, // the seal lies down
  brachiosaurus: 1.60, triceratops: 0.85, stegosaurus: 0.85, tRex: 1.05, ankylosaurus: 0.60, pteranodon: 0.45, parasaurolophus: 0.89, // 14-3 dino: to the neck's top, the frill's, the plates', the crest's
  firemane: 1.40, // 14-1 신수 (MYTHIC)
};
// 194 0-3 (2-2): chicken < duck < sheep < horse < cow (duck 0.30 was below the chicken, the cow as tall as the horse)
export const SIZE186 = { chicken: 0.40, duck: 0.42, cow: 1.03 };
if (S186) Object.assign(SIZE, SIZE186);
// a stage in model units -> scale s, and sink / r / seg in world units (legs and attach stay in model units)
export const sized = (id, stage, m) => {
  const s = SIZE.unit * SIZE[id] * (stage === 'baby' ? SIZE.baby : 1) / (m.h - (m.sink || 0));
  return { ...m, s, sink: (m.sink || 0) * s, r: m.r * s, seg: m.seg.map(v => v * s) };
};
// Adult horses (tools/bake-horse.mjs). d (17-3, finished 17-4) = the 17-1 adult with longer legs and neck, a slightly
// smaller head, the muzzle back to the mock's head length, a bigger tail high on the rump and bigger ears; tuned against
// docs/concepts/horse_mock1.jpg. The game uses d. old = the 17-1 adult and foal, kept only for tools/lineup.html?cmp.
// inbox 10: d's and the foal's h stay the 19-1 tops (2.395, 2.341). The ears grew 1.3x and stand above them now (the bake
// prints 2.514, 2.487); with the new tops every horse would come out 4% smaller, and the user asked for longer ears only.
export const HORSES = {
  d: { file: 'assets/models/horse_adult_d.glb', h: 2.395, r: 0.379, seg: [-0.82, 0.951], legs: { hip: 0.806, foot: 0.15, x: [0.4, -0.42], z: 0.19 }, attach: { head: { p: [0.8259, 2.0157, 0], r: [0, 0, -0.22], s: 0.874 }, neck: { p: [0.6002, 1.583, 0], r: [0, 0, -0.384], s: 1.12 }, back: { p: [-0.05, 1.506, 0], r: [0, 0, 0], s: 1 }, eye: { p: [0.8259, 1.8447, 0], r: [0, 0, 0], s: 0.95 } } },
  old: { file: 'assets/models/horse_adult_old.glb', h: 2.252, r: 0.444, seg: [-0.854, 1.034], legs: { hip: 0.62, foot: 0.16, x: [0.40, -0.42], z: 0.19 }, attach: { head: { p: [0.86, 1.96, 0], r: [0, 0, -0.22], s: 0.92 }, neck: { p: [0.62, 1.42, 0], r: [0, 0, -0.54], s: 1.12 }, back: { p: [-0.05, 1.32, 0], r: [0, 0, 0], s: 1 }, eye: { p: [0.86, 1.78, 0], r: [0, 0, 0], s: 1 } } },
};
// the foal: the 17-1 adult's shape (4 mane clumps), the body 10% shorter since 17-3; old = the 17-1 foal (lineup only)
const FOALS = {
  new: { file: 'assets/models/horse_foal.glb', h: 2.341, r: 0.388, seg: [-0.831, 1.011], legs: { hip: 0.62, foot: 0.16, x: [0.32, -0.34], z: 0.19 }, attach: { head: { p: [0.78, 1.96, 0], r: [0, 0, -0.22], s: 0.92 }, neck: { p: [0.54, 1.42, 0], r: [0, 0, -0.54], s: 1.12 }, back: { p: [-0.05, 1.32, 0], r: [0, 0, 0], s: 1 }, eye: { p: [0.78, 1.78, 0], r: [0, 0, 0], s: 1 } } },
  old: { file: 'assets/models/horse_foal_old.glb', h: 1.784, r: 0.33, seg: [-0.367, 0.779], legs: { hip: 0.44, foot: 0.145, x: [0.27, -0.27], z: 0.14 }, attach: { head: { p: [0.56, 1.5, 0], r: [0, 0, -0.22], s: 0.95 }, neck: { p: [0.4, 1.0, 0], r: [0, 0, -0.5], s: 0.95 }, eye: { p: [0.56, 1.32, 0], r: [0, 0, 0], s: 1.03 } } },
};
// 82, public from 85: the arctic fox and T. rex are Meshy bodies (tools/meshy-import.mjs: our concept art turned 3D at the
// baked adults' height). One body with no legs of its own (it glides when it walks); commons wear its texture, every other
// look goes over it (figure.js). The baby is the same body, SIZE.baby of the adult, so growing up keeps the look.
const meshyStages = (id, m) => ({ baby: sized(id, 'baby', m), adult: sized(id, 'adult', m) });
// walk.stride: the walk's stride rate follows the leg length, so hooves stay put on the ground (walk.js)
export const horseModel = k => {
  const a = HORSES[k], b = FOALS[k === 'old' ? 'old' : 'new'];
  return { move: 'walk', walk: { stride: true }, files: { baby: b.file, adult: a.file }, baby: sized('horse', 'baby', b), adult: sized('horse', 'adult', a) };
};

// 85-3: the SDF duck and horse (tools/bake-duck.mjs, bake-horse.mjs), kept as they are when the game's own go Meshy: the habitats'
// room is counted in these ducks (HABITATS), tools/lineup.html ?cmp shows them; MODELS.duck / horse point here until then
export const SDF_REF = {
  duck: {
    move: 'swim',
    files: { baby: 'assets/models/duck_baby.glb', adult: 'assets/models/duck_adult.glb' },
    baby: sized('duck', 'baby', { h: 1.469, sink: 0.15, r: 0.525, seg: [-0.15, 0.45], attach: { head: { p: [0.27, 1.4, 0], r: [0, 0, -0.12], s: 1.02 }, neck: { p: [0.26, 0.64, 0], r: [0, 0, -0.3], s: 1.3 }, back: { p: [-0.4, 0.65, 0], r: [0, 0, 0.2], s: 0.65 }, eye: { p: [0.28, 1.02, 0], r: [0, 0, 0], s: 1.3 } } }),
    adult: sized('duck', 'adult', { h: 1.398, sink: 0.1586, r: 0.6207, seg: [-0.3862, 0.5448], attach: { head: { p: [0.46, 1.33, 0], r: [0, 0, -0.12], s: 0.78 }, neck: { p: [0.44, 0.88, 0], r: [0, 0, -0.15], s: 1.12 }, back: { p: [-0.1, 0.8, 0], r: [0, 0, 0], s: 0.8 }, eye: { p: [0.47, 1.06, 0], r: [0, 0, 0], s: 1 } } }),
  },
  horse: horseModel('d'),
};
// 330 ②·331 파라사우롤로푸스 (tools/bake-dino163.mjs parasaurolophus: the triceratops' dino163 body, a duck bill, the crest's root
// out of the skull's back; the baby its own file): the bake's values, for MODELS below and the ?m89 block
const PA330 = {
  adult: { h: 2.853, r: 0.656, seg: [-1.322, 1.42], legs: { hip: 0.6, x: [0.46, -0.48], z: 0.34 }, fade: { o: [1.695, 1.804, 0], n: [0.989, -0.148, 0], w: 0.064 }, attach: { head: { p: [1.159, 2.474, 0], r: [0, 0, -0.1], s: 1.2 }, neck: { p: [0.78, 1.56, 0], r: [0, 0, -0.6], s: 1.3 }, back: { p: [-0.15, 1.828, 0], r: [0, 0, 0], s: 1.2 }, eye: { p: [1.271, 2.113, 0], r: [0, 0, 0], s: 1 } } },
  baby: { h: 2.391, r: 0.593, seg: [-1.006, 1.135], legs: { hip: 0.42, x: [0.32, -0.36], z: 0.3 }, fade: { o: [1.364, 1.453, 0], n: [0.989, -0.148, 0], w: 0.061 }, attach: { head: { p: [0.951, 2.056, 0], r: [0, 0, -0.1], s: 1.25 }, neck: { p: [0.62, 1.24, 0], r: [0, 0, -0.6], s: 1.15 }, back: { p: [-0.1, 1.488, 0], r: [0, 0, 0], s: 1 }, eye: { p: [1.052, 1.692, 0], r: [0, 0, 0], s: 1.1 } } } };
export const MODELS = {
  duck: SDF_REF.duck,
  horse: SDF_REF.horse,
  // tools/bake-meadow.mjs (17-1, matched to the duck and horse in 17-5). walk: how walk.js moves it: hop = share of trips
  // hopped (0 = walks only, 1 = always hops; the horse's default 0.4), trot = stride speed (x), rest = what replaces
  // grazing ('sit' up, 'peck' the ground), roam = share of choices that are a walk (the default 0.5; less = grazes more,
  // the sheep), pace = walking speed (x; the cow 0.7). wing = the chicken's wing pivot (+z; figure.js mirrors it), model
  // units. legMat = which of the variant's materials paints the legs (none = body; the sheep's ivory 'accent').
  rabbit: {
    move: 'walk', walk: { hop: 1, rest: 'sit' },
    files: { baby: 'assets/models/rabbit_baby.glb', adult: 'assets/models/rabbit_adult.glb' },
    baby: sized('rabbit', 'baby', { h: 2.123, r: 0.537, seg: [-0.319, 0.037], attach: { head: { p: [0.14, 1.56, 0], r: [0, 0, -0.25], s: 0.45 }, neck: { p: [0.14, 0.98, 0], r: [0, 0, -0.2], s: 1.3 }, back: { p: [-0.55, 0.8, 0], r: [0, 0, 0.6], s: 0.8 }, eye: { p: [0.12, 1.24, 0], r: [0, 0, 0], s: 1.06 } } }),
    adult: sized('rabbit', 'adult', { h: 2.226, r: 0.447, seg: [-0.443, 0.316], attach: { head: { p: [0.38, 1.5, 0], r: [0, 0, -0.25], s: 0.42 }, neck: { p: [0.3, 0.95, 0], r: [0, 0, -0.45], s: 0.95 }, back: { p: [-0.24, 0.88, 0], r: [0, 0, 0.2], s: 0.7 }, eye: { p: [0.36, 1.22, 0], r: [0, 0, 0], s: 0.89 } } }),
  },
  pig: {
    move: 'walk', walk: { hop: 0 },
    files: { baby: 'assets/models/pig_baby.glb', adult: 'assets/models/pig_adult.glb' },
    baby: sized('pig', 'baby', { h: 1.441, r: 0.474, seg: [-0.44, 0.626], legs: { hip: 0.4, x: [0.27, -0.27], z: 0.22 }, attach: { head: { p: [0.52, 1.28, 0], r: [0, 0, -0.1], s: 0.68 }, neck: { p: [0.4, 0.75, 0], r: [0, 0, -1.2], s: 1.55 }, back: { p: [-0.05, 1.15, 0], r: [0, 0, 0], s: 1.05 }, eye: { p: [0.56, 0.9, 0], r: [0, 0, 0], s: 1.05 } } }),
    adult: sized('pig', 'adult', { h: 1.966, r: 0.563, seg: [-0.613, 0.827], legs: { hip: 0.62, x: [0.42, -0.4], z: 0.28 }, attach: { head: { p: [0.68, 1.64, 0], r: [0, 0, -0.1], s: 0.75 }, neck: { p: [0.54, 1.02, 0], r: [0, 0, -1.2], s: 1.74 }, back: { p: [-0.1, 1.56, 0], r: [0, 0, 0], s: 1.25 }, eye: { p: [0.74, 1.2, 0], r: [0, 0, 0], s: 1.18 } } }),
  },
  chicken: {
    move: 'walk', walk: { hop: 0, trot: 2, rest: 'peck' },
    files: { baby: 'assets/models/chicken_baby.glb', adult: 'assets/models/chicken_adult.glb' },
    baby: sized('chicken', 'baby', { h: 1.625, r: 0.432, seg: [-0.271, 0.103], legs: { hip: 0.3, x: [0.03], z: 0.14 }, wing: [0.12, 0.78, 0.25], attach: { head: { p: [0.2, 1.38, 0], r: [0, 0, -0.1], s: 0.66 }, neck: { p: [0.22, 0.98, 0], r: [0, 0, -0.45], s: 1.25 }, back: { p: [-0.05, 1.04, 0], r: [0, 0, 0], s: 0.65 }, eye: { p: [0.2, 1.12, 0], r: [0, 0, 0], s: 0.86 } } }),
    adult: sized('chicken', 'adult', { h: 2.011, r: 0.46, seg: [-0.416, 0.202], legs: { hip: 0.5, x: [0.04], z: 0.17 }, wing: [0.16, 1.08, 0.31], attach: { head: { p: [0.36, 1.78, 0], r: [0, 0, -0.1], s: 0.6 }, neck: { p: [0.34, 1.24, 0], r: [0, 0, -0.38], s: 0.9 }, back: { p: [-0.14, 1.3, 0], r: [0, 0, 0], s: 0.8 }, eye: { p: [0.38, 1.54, 0], r: [0, 0, 0], s: 0.78 } } }),
  },
  // 17-6, from horse d and the foal (the horse's legs and walk). foot = the hoof's half length (the stride's lift, walk.js)
  sheep: {
    move: 'walk', walk: { stride: true, hop: 0.2, roam: 0.3 }, legMat: 'accent',
    files: { baby: 'assets/models/sheep_baby.glb', adult: 'assets/models/sheep_adult.glb' },
    baby: sized('sheep', 'baby', { h: 1.919, r: 0.582, seg: [-0.244, 0.678], legs: { hip: 0.5, foot: 0.14, x: [0.3, -0.32], z: 0.22 }, attach: { head: { p: [0.74, 1.84, 0], r: [0, 0, -0.15], s: 0.9 }, neck: { p: [0.52, 1.2, 0], r: [0, 0, -0.6], s: 1.15 }, back: { p: [-0.05, 1.36, 0], r: [0, 0, 0], s: 1.05 }, eye: { p: [0.8, 1.48, 0], r: [0, 0, 0], s: 1.1 } } }),
    adult: sized('sheep', 'adult', { h: 2.039, r: 0.583, seg: [-0.336, 0.807], legs: { hip: 0.58, foot: 0.14, x: [0.42, -0.44], z: 0.24 }, attach: { head: { p: [0.88, 1.92, 0], r: [0, 0, -0.15], s: 0.8 }, neck: { p: [0.66, 1.36, 0], r: [0, 0, -0.68], s: 1.2 }, back: { p: [-0.05, 1.5, 0], r: [0, 0, 0], s: 1.15 }, eye: { p: [0.96, 1.62, 0], r: [0, 0, 0], s: 1 } } }),
  },
  cow: {
    move: 'walk', walk: { stride: true, hop: 0, pace: 0.7 },
    files: { baby: 'assets/models/cow_baby.glb', adult: 'assets/models/cow_adult.glb' },
    baby: sized('cow', 'baby', { h: 1.889, r: 0.695, seg: [-0.169, 0.674], legs: { hip: 0.62, foot: 0.15, x: [0.34, -0.36], z: 0.22 }, attach: { head: { p: [0.8, 1.86, 0], r: [0, 0, -0.15], s: 1 }, neck: { p: [0.56, 1.22, 0], r: [0, 0, -0.79], s: 1.12 }, back: { p: [-0.05, 1.34, 0], r: [0, 0, 0], s: 1.05 }, eye: { p: [0.82, 1.5, 0], r: [0, 0, 0], s: 1.19 } } }),
    adult: sized('cow', 'adult', { h: 1.959, r: 0.622, seg: [-0.422, 0.897], legs: { hip: 0.74, foot: 0.15, x: [0.46, -0.48], z: 0.24 }, attach: { head: { p: [1, 1.92, 0], r: [0, 0, -0.15], s: 0.9 }, neck: { p: [0.78, 1.36, 0], r: [0, 0, -0.79], s: 1.2 }, back: { p: [-0.05, 1.46, 0], r: [0, 0, 0], s: 1.15 }, eye: { p: [1.02, 1.6, 0], r: [0, 0, 0], s: 1.03 } } }),
  },
  // 18-1 pond (tools/bake-pond.mjs). walk.water: a walker that also goes in the pond (walk.js): 'swim' = any depth, the body
  // floating with `float` of its height under the surface, and lying down (sunk by its leg length) when it rests there; 'wade' =
  // the shallow rim only, standing on the bed. shallow: a 'swim' one whose walks into the water head for the shallow rim too (the
  // capybara: lies there half under). wet = share of its walks that head into the water. oneLeg = share of its rests stood on one
  // leg (the flamingo). All keep within 3 of the shore on land (inbox 7).
  turtle: {
    move: 'walk', walk: { hop: 0, pace: 0.45, trot: 0.6, roam: 0.45, water: 'swim', wet: 0.35, float: 0.55 },
    files: { baby: 'assets/models/turtle_baby.glb', adult: 'assets/models/turtle_adult.glb' },
    baby: sized('turtle', 'baby', { h: 1.059, r: 0.549, seg: [-0.223, 0.501], legs: { hip: 0.3, x: [0.32, -0.32], z: 0.34 }, attach: { head: { p: [0.75, 1.02, 0], r: [0, 0, -0.1], s: 0.75 }, neck: { p: [0.55, 0.58, 0], r: [0, 0, -0.75], s: 0.62 }, back: { p: [-0.06, 0.98, 0], r: [0, 0, 0], s: 1 }, eye: { p: [0.8, 0.87, 0], r: [0, 0, 0], s: 0.85 } } }),
    adult: sized('turtle', 'adult', { h: 1.045, r: 0.619, seg: [-0.292, 0.6], legs: { hip: 0.28, x: [0.42, -0.42], z: 0.4 }, attach: { head: { p: [0.93, 0.94, 0], r: [0, 0, -0.1], s: 0.62 }, neck: { p: [0.7, 0.58, 0], r: [0, 0, -0.87], s: 0.6 }, back: { p: [-0.05, 1, 0], r: [0, 0, 0], s: 1.1 }, eye: { p: [0.97, 0.81, 0], r: [0, 0, 0], s: 0.7 } } }),
  },
  otter: {
    move: 'walk', walk: { hop: 0.15, trot: 1.6, roam: 0.6, water: 'swim', wet: 0.5, float: 0.6 },
    files: { baby: 'assets/models/otter_baby.glb', adult: 'assets/models/otter_adult.glb' },
    baby: sized('otter', 'baby', { h: 1.639, r: 0.4, seg: [-0.966, 0.599], legs: { hip: 0.34, x: [0.24, -0.42], z: 0.19 }, attach: { head: { p: [0.44, 1.56, 0], r: [0, 0, -0.1], s: 1.15 }, neck: { p: [0.36, 0.86, 0], r: [0, 0, -0.9], s: 1.2 }, back: { p: [-0.2, 0.92, 0], r: [0, 0, 0], s: 0.85 }, eye: { p: [0.5, 1.32, 0], r: [0, 0, 0], s: 1.3 }, chest: { p: [0.62, 0.6, 0], r: [0, 0, 0], s: 0.85 }, lace: { p: [0.311, 0.9, 0], r: [0, 0, -0.57], s: 1.083, pend: [0.945, [0.2955, 0, -0.084]] } } }), // chest x 0.56 -> 0.62, adult 0.72 -> 0.8: the pebble out in front of the belly (inbox 12)
    adult: sized('otter', 'adult', { h: 1.512, r: 0.403, seg: [-1.212, 0.917], legs: { hip: 0.4, x: [0.4, -0.48], z: 0.2 }, attach: { head: { p: [0.78, 1.48, 0], r: [0, 0, -0.1], s: 0.95 }, neck: { p: [0.57, 1.02, 0], r: [0, 0, -0.84], s: 1.15 }, back: { p: [-0.1, 1.08, 0], r: [0, 0, 0], s: 0.95 }, eye: { p: [0.84, 1.33, 0], r: [0, 0, 0], s: 1.05 }, chest: { p: [0.8, 0.6, 0], r: [0, 0, 0], s: 1 }, lace: { p: [0.575, 1.014, 0], r: [0, 0, -0.84], s: 1.15 } } }),
    // 328 (319·326④·328②, user OK): lace: the 달빛 물결 necklace's cord ring, its centre and plane fitted to each neck (the baby's neck slot
    // cuts its back, so not that one); chest: the old pebble's (nothing in it now). pend: figure.js sizes the item's 'body' mesh (the ☾)
    // 0.945 about its bail on the cord ([0.2955, 0, -0.084], PEN/BAIL in tools/bake-props.mjs worked out), so the baby's is 1.3x 315c's too
  },
  swan: {
    move: 'swim', legMat: 'hoof', // the cygnet's leg stub the shank's colour (figure.js)
    files: { baby: 'assets/models/swan_baby.glb', adult: 'assets/models/swan_adult.glb' },
    baby: sized('swan', 'baby', { h: 2.3, sink: 0.5, r: 0.455, seg: [-0.333, 0.294], legs: { hip: 0.48, x: [0.02], z: 0.17 }, wing: [0.16, 0.96, 0.3], attach: { head: { p: [0.48, 2.27, 0], r: [0, 0, -0.1], s: 0.7 }, neck: { p: [0.39, 1.25, 0], r: [0, 0, -0.44], s: 0.8 }, back: { p: [-0.1, 1.24, 0], r: [0, 0, 0], s: 0.9 }, eye: { p: [0.52, 2.16, 0], r: [0, 0, 0], s: 0.75 } } }),
    adult: sized('swan', 'adult', { h: 2.447, sink: 0.46, r: 0.519, seg: [-0.499, 0.478], legs: { hip: 0.42, x: [-0.12], z: 0.2 }, wing: [0.3, 0.88, 0.28], attach: { head: { p: [0.78, 2.43, 0], r: [0, 0, -0.1], s: 0.5 }, neck: { p: [0.66, 1.42, 0], r: [0, 0, 0.22], s: 0.65 }, back: { p: [-0.1, 1.16, 0], r: [0, 0, 0], s: 1 }, eye: { p: [0.8, 2.36, 0], r: [0, 0, 0], s: 0.55 } } }),
  },
  flamingo: {
    move: 'walk', walk: { hop: 0, pace: 0.55, trot: 0.8, roam: 0.55, water: 'wade', wet: 0.85, oneLeg: 0.5 },
    files: { baby: 'assets/models/flamingo_baby.glb', adult: 'assets/models/flamingo_adult.glb' },
    baby: sized('flamingo', 'baby', { h: 2.299, r: 0.399, seg: [-0.309, 0.32], legs: { hip: 0.72, x: [-0.02], z: 0.14 }, wing: [0.14, 1.12, 0.26], attach: { head: { p: [0.48, 2.28, 0], r: [0, 0, -0.1], s: 0.62 }, neck: { p: [0.37, 1.38, 0], r: [0, 0, -0.46], s: 0.55 }, back: { p: [-0.05, 1.44, 0], r: [0, 0, 0], s: 0.9 }, eye: { p: [0.52, 2.18, 0], r: [0, 0, 0], s: 0.68 } } }),
    adult: sized('flamingo', 'adult', { h: 2.769, r: 0.34, seg: [-0.48, 0.489], legs: { hip: 1, x: [-0.02], z: 0.14 }, wing: [0.2, 1.36, 0.22], attach: { head: { p: [0.64, 2.76, 0], r: [0, 0, -0.1], s: 0.45 }, neck: { p: [0.45, 1.55, 0], r: [0, 0, -0.49], s: 0.45 }, back: { p: [-0.05, 1.58, 0], r: [0, 0, 0], s: 0.9 }, eye: { p: [0.67, 2.66, 0], r: [0, 0, 0], s: 0.48 } } }),
  },
  capybara: {
    move: 'walk', walk: { hop: 0, pace: 0.7, roam: 0.35, water: 'swim', shallow: true, wet: 0.6, float: 0.5 },
    files: { baby: 'assets/models/capybara_baby.glb', adult: 'assets/models/capybara_adult.glb' },
    baby: sized('capybara', 'baby', { h: 1.479, r: 0.494, seg: [-0.25, 0.541], legs: { hip: 0.36, x: [0.3, -0.32], z: 0.24 }, attach: { head: { p: [0.52, 1.38, 0], r: [0, 0, -0.1], s: 1 }, neck: { p: [0.36, 0.88, 0], r: [0, 0, -1], s: 1.3 }, back: { p: [-0.1, 1.18, 0], r: [0, 0, 0], s: 1 }, eye: { p: [0.58, 1.16, 0], r: [0, 0, 0], s: 1.1 } } }),
    adult: sized('capybara', 'adult', { h: 1.584, r: 0.546, seg: [-0.397, 0.814], legs: { hip: 0.4, x: [0.44, -0.5], z: 0.25 }, attach: { head: { p: [0.74, 1.52, 0], r: [0, 0, -0.1], s: 1.05 }, neck: { p: [0.52, 1, 0], r: [0, 0, -1], s: 1.4 }, back: { p: [-0.1, 1.48, 0], r: [0, 0, 0], s: 1.2 }, eye: { p: [0.8, 1.32, 0], r: [0, 0, 0], s: 1.15 } } }),
  },
  // 25-1 snow (tools/bake-snow.mjs, 18-2; till now in tools/upcoming.js for the lineup only). walk: slide = share of the
  // penguin's long land walks done as a belly slide; perch = share of the owl's walks that hop up onto a rock top and sit
  // there longer (it never flies); lope = the seal humps along on land (walk.js). The seal has no legs (its flippers are body)
  penguin: {
    move: 'walk', walk: { hop: 0, trot: 1.2, pace: 0.6, roam: 0.55, water: 'swim', wet: 0.35, float: 0.55, slide: 0.15 }, legMat: 'hoof', // the chick's leg stub the shank's colour
    paints: ['cheek', 'face'], waddle: 8, // inbox 10: its painted layers (colors.paint) and a waddle, 8 degrees (figure.js)
    files: { baby: 'assets/models/penguin107_baby.glb', adult: 'assets/models/penguin107_adult.glb' }, // 107 (사용자 OK): 104's bodies (tools/bake-pilot89.mjs bodies, copied from pilot89_penguin_*); penguin_*.glb kept, unused
    baby: sized('penguin', 'baby', { h: 1.697, r: 0.613, seg: [-0.016, 0.024], legs: { hip: 0.12, x: [0.2], z: 0.22 }, wing: [-0.031, 0.822, 0.56], attach: { head: { p: [0.1, 1.64, 0], r: [0, 0, -0.1], s: 1.1 }, neck: { p: [0.18, 0.98, 0], r: [0, 0, -0.3], s: 1.6 }, back: { p: [-0.56, 0.8, 0], r: [0, 0, 1.571], s: 1 }, eye: { p: [0.3, 1.42, 0], r: [0, 0, 0], s: 1.1 } } }),
    adult: sized('penguin', 'adult', { h: 2.189, r: 0.595, seg: [-0.001, 0.038], legs: { hip: 0.12, x: [0.18], z: 0.2 }, wing: [0.011, 1.022, 0.52], attach: { head: { p: [0.2, 2.13, 0], r: [0, 0, -0.1], s: 0.72 }, neck: { p: [0.2, 1.62, 0], r: [0, 0, -0.3], s: 1 }, back: { p: [-0.48, 0.95, 0], r: [0, 0, 1.62], s: 1 }, eye: { p: [0.34, 1.98, 0], r: [0, 0, 0], s: 0.8 } } }),
  },
  polarBear: {
    move: 'walk', walk: { hop: 0, pace: 0.75, trot: 0.8, roam: 0.45, water: 'swim', wet: 0.3, float: 0.55 },
    files: { baby: 'assets/models/polarBear_baby.glb', adult: 'assets/models/polarBear_adult.glb' },
    baby: sized('polarBear', 'baby', { h: 1.659, r: 0.614, seg: [-0.216, 0.665], legs: { hip: 0.39, x: [0.36, -0.4], z: 0.28 }, attach: { head: { p: [0.72, 1.58, 0], r: [0, 0, -0.1], s: 0.97 }, neck: { p: [0.52, 1.02, 0], r: [0, 0, -0.9], s: 1.3 }, back: { p: [-0.05, 1.36, 0], r: [0, 0, 0], s: 1.05 }, eye: { p: [0.8, 1.3, 0], r: [0, 0, 0], s: 1.07 } } }),
    adult: sized('polarBear', 'adult', { h: 2.158, r: 0.64, seg: [-0.536, 1.273], legs: { hip: 0.76, x: [0.58, -0.6], z: 0.3 }, attach: { head: { p: [1.3, 2.08, 0], r: [0, 0, -0.1], s: 0.95 }, neck: { p: [1.0, 1.56, 0], r: [0, 0, -0.8], s: 1.3 }, back: { p: [-0.15, 1.9, 0], r: [0, 0, 0], s: 1.25 }, eye: { p: [1.38, 1.84, 0], r: [0, 0, 0], s: 1.04 } } }),
  },
  seal: {
    move: 'walk', walk: { hop: 0, pace: 0.35, trot: 0.5, roam: 0.4, water: 'swim', wet: 0.55, float: 0.6, lope: true },
    files: { baby: 'assets/models/seal_baby.glb', adult: 'assets/models/seal_adult.glb' },
    baby: sized('seal', 'baby', { h: 1.383, r: 0.797, seg: [-0.44, 0.243], attach: { head: { p: [0.55, 1.33, 0], r: [0, 0, -0.1], s: 1.02 }, neck: { p: [0.4, 0.8, 0], r: [0, 0, -0.6], s: 1.4 }, back: { p: [-0.3, 1.0, 0], r: [0, 0, 0.15], s: 1 }, eye: { p: [0.61, 1.08, 0], r: [0, 0, 0], s: 1.14 } } }),
    adult: sized('seal', 'adult', { h: 1.399, r: 0.594, seg: [-1.082, 0.541], attach: { head: { p: [0.7, 1.37, 0], r: [0, 0, -0.1], s: 0.8 }, neck: { p: [0.5, 0.9, 0], r: [0, 0, -0.6], s: 1.25 }, back: { p: [-0.4, 0.78, 0], r: [0, 0, 0.08], s: 1 }, eye: { p: [0.77, 1.17, 0], r: [0, 0, 0], s: 0.87 } } }),
  },
  arcticFox: {
    move: 'walk', walk: { hop: 0.1, trot: 1.8, pace: 1.1, roam: 0.6 },
    files: { baby: 'assets/models/arcticFox_baby.glb', adult: 'assets/models/arcticFox125_adult.glb' }, // 125-A: the 110 adult (bigger head, short muzzle, the 110 ears) public: tools/bake-pilot89.mjs, copied from pilot89_arcticFox_adult.glb; arcticFox_adult.glb kept, unused
    baby: sized('arcticFox', 'baby', { h: 1.818, r: 0.44, seg: [-0.805, 0.542], legs: { hip: 0.36, x: [0.22, -0.34], z: 0.19 }, attach: { head: { p: [0.44, 1.54, 0], r: [0, 0, -0.1], s: 1.02 }, neck: { p: [0.28, 0.92, 0], r: [0, 0, -0.9], s: 1.2 }, back: { p: [-0.1, 1.02, 0], r: [0, 0, 0], s: 0.8 }, eye: { p: [0.53, 1.26, 0], r: [0, 0, 0], s: 1.14 } } }),
    adult: sized('arcticFox', 'adult', { h: 2.136, r: 0.482, seg: [-1.306, 0.687], legs: { hip: 0.6, x: [0.34, -0.42], z: 0.21 }, attach: { head: { p: [0.69, 1.95, 0], r: [0, 0, -0.1], s: 0.88 }, neck: { p: [0.54, 1.36, 0], r: [0, 0, -0.8], s: 1.15 }, back: { p: [-0.15, 1.56, 0], r: [0, 0, 0], s: 1 }, eye: { p: [0.76, 1.69, 0], r: [0, 0, 0], s: 0.98 } } }),
  },
  reindeer: {
    move: 'walk', walk: { stride: true, hop: 0, pace: 0.8 }, // foot: the hoof's half length (as the cow's)
    files: { baby: 'assets/models/reindeer_baby.glb', adult: 'assets/models/reindeer_adult.glb' },
    baby: sized('reindeer', 'baby', { h: 1.779, r: 0.516, seg: [-0.265, 0.604], legs: { hip: 0.46, foot: 0.145, x: [0.32, -0.36], z: 0.23 }, attach: { head: { p: [0.56, 1.74, 0], r: [0, 0, -0.1], s: 1.0 }, neck: { p: [0.38, 1.12, 0], r: [0, 0, -0.8], s: 1.2 }, back: { p: [-0.15, 1.16, 0], r: [0, 0, 0], s: 1 }, eye: { p: [0.64, 1.46, 0], r: [0, 0, 0], s: 1.1 } } }),
    adult: sized('reindeer', 'adult', { h: 2.07, r: 0.531, seg: [-0.426, 0.949], legs: { hip: 0.86, foot: 0.2, x: [0.44, -0.46], z: 0.25 }, attach: { head: { p: [0.94, 2.04, 0], r: [0, 0, -0.1], s: 0.7 }, neck: { p: [0.76, 1.56, 0], r: [0, 0, -0.79], s: 1.05 }, back: { p: [-0.1, 1.53, 0], r: [0, 0, 0], s: 1.1 }, eye: { p: [1.01, 1.84, 0], r: [0, 0, 0], s: 0.78 } } }),
  },
  snowyOwl: {
    move: 'walk', walk: { hop: 0.6, trot: 1.5, pace: 0.8, roam: 0.45, rest: 'sit', perch: 0.4 },
    files: { baby: 'assets/models/snowyOwl_baby.glb', adult: 'assets/models/snowyOwl_adult.glb' },
    baby: sized('snowyOwl', 'baby', { h: 1.62, r: 0.54, seg: [-0.15, 0.02], legs: { hip: 0.14, x: [0.12], z: 0.2 }, wing: [0.06, 1, 0.4], attach: { head: { p: [0.1, 1.58, 0], r: [0, 0, -0.1], s: 1.0 }, neck: { p: [0.18, 0.98, 0], r: [0, 0, -0.2], s: 1.25 }, back: { p: [-0.54, 0.8, 0], r: [0, 0, 1.571], s: 0.95 }, eye: { p: [0.23, 1.25, 0], r: [0, 0, 0], s: 1.1 } } }),
    adult: sized('snowyOwl', 'adult', { h: 1.81, r: 0.44, seg: [-0.259, 0.02], legs: { hip: 0.2, x: [0.08], z: 0.16 }, wing: [0.06, 1.12, 0.32], attach: { head: { p: [0.06, 1.78, 0], r: [0, 0, -0.1], s: 0.85 }, neck: { p: [0.12, 1.18, 0], r: [0, 0, -0.2], s: 1.1 }, back: { p: [-0.44, 0.85, 0], r: [0, 0, 1.571], s: 0.9 }, eye: { p: [0.17, 1.48, 0], r: [0, 0, 0], s: 0.94 } } }),
  },
  // 14-3 dino (tools/bake-dino.mjs). walk.dig: how keen it is on the fossil site's dig spots (walk.js: a dig spot stays in its
  // pick with odds 3 x dig; the pterosaur never digs, it perches on the rocks as the snowy owl: walk.perch, ctx.perches)
  triceratops: {
    move: 'walk', walk: { hop: 0, pace: 0.7, trot: 0.8, roam: 0.45, dig: 0.25 },
    files: { baby: 'assets/models/triceratops_baby.glb', adult: 'assets/models/triceratops_adult.glb' },
    legend: { baby: 'assets/models/triceratops_gems_baby.glb', adult: 'assets/models/triceratops_gems_adult.glb' }, // 71-2: the legendary's crystals (figure.js)
    baby: sized('triceratops', 'baby', { h: 2.026, r: 0.624, seg: [-0.826, 1.08], legs: { hip: 0.44, x: [0.4, -0.44], z: 0.29 }, attach: { head: { p: [0.98, 1.48, 0], r: [0, 0, -0.1], s: 1.15 }, neck: { p: [0.72, 0.98, 0], r: [0, 0, -1.0], s: 1.3 }, back: { p: [-0.1, 1.5, 0], r: [0, 0, 0], s: 1.05 }, eye: { p: [1.2, 1.18, 0], r: [0, 0, 0], s: 1.25 } } }), // 71-1
    adult: sized('triceratops', 'adult', { h: 2.517, r: 0.829, seg: [-1.095, 1.184], legs: { hip: 0.7, x: [0.56, -0.58], z: 0.31 }, attach: { head: { p: [1.26, 1.66, 0], r: [0, 0, -0.1], s: 1.0 }, neck: { p: [0.92, 1.22, 0], r: [0, 0, -1.0], s: 1.45 }, back: { p: [-0.15, 1.94, 0], r: [0, 0, 0], s: 1.25 }, eye: { p: [1.44, 1.42, 0], r: [0, 0, 0], s: 1.1 } } }),
  },
  brachiosaurus: {
    move: 'walk', walk: { hop: 0, pace: 0.5, roam: 0.35, dig: 0.15 },
    files: { baby: 'assets/models/brachiosaurus_baby.glb', adult: 'assets/models/brachiosaurus_adult.glb' }, paints: ['belly'], // 71-1
    baby: sized('brachiosaurus', 'baby', { h: 2.742, r: 0.58, seg: [-1.267, 0.959], legs: { hip: 0.58, x: [0.38, -0.44], z: 0.29 }, attach: { head: { p: [1.04, 2.7, 0], r: [0, 0, -0.1], s: 0.92 }, neck: { p: [0.74, 1.7, 0], r: [0, 0, -0.4], s: 1.05 }, back: { p: [0, 1.52, 0], r: [0, 0, 0], s: 1.1 }, eye: { p: [1.2, 2.44, 0], r: [0, 0, 0], s: 1.02 } } }),
    adult: sized('brachiosaurus', 'adult', { h: 3.708, r: 0.656, seg: [-1.822, 1.081], legs: { hip: 0.9, x: [0.5, -0.56], z: 0.32 }, attach: { head: { p: [1.3, 3.66, 0], r: [0, 0, -0.1], s: 0.72 }, neck: { p: [0.96, 2.5, 0], r: [0, 0, -0.35], s: 1.0 }, back: { p: [0, 2.06, 0], r: [0, 0, 0], s: 1.3 }, eye: { p: [1.44, 3.46, 0], r: [0, 0, 0], s: 0.8 } } }),
  },
  stegosaurus: {
    move: 'walk', walk: { hop: 0, pace: 0.6, roam: 0.4, dig: 0.2 },
    files: { baby: 'assets/models/stegosaurus_baby.glb', adult: 'assets/models/stegosaurus_adult.glb' }, paints: ['belly'], // 71-1
    legend: { baby: 'assets/models/stegosaurus_gems_baby.glb', adult: 'assets/models/stegosaurus_gems_adult.glb' }, // 71-2: the legendary's crystals (figure.js)
    baby: sized('stegosaurus', 'baby', { h: 1.619, r: 0.568, seg: [-0.951, 1.032], legs: { hip: 0.44, x: [0.38, -0.4], z: 0.28 }, attach: { head: { p: [1.0, 1.26, 0], r: [0, 0, -0.1], s: 0.97 }, neck: { p: [0.76, 0.87, 0], r: [0, 0, -1.3], s: 1.05 }, back: { p: [-0.1, 1.52, 0], r: [0, 0, 0], s: 1.0 }, eye: { p: [1.2, 1.02, 0], r: [0, 0, 0], s: 1.08 } } }),
    adult: sized('stegosaurus', 'adult', { h: 2.14, r: 0.622, seg: [-1.436, 1.216], legs: { hip: 0.66, x: [0.5, -0.5], z: 0.3 }, attach: { head: { p: [1.3, 1.24, 0], r: [0, 0, -0.1], s: 0.76 }, neck: { p: [0.99, 1.07, 0], r: [0, 0, -1.3], s: 1.1 }, back: { p: [-0.1, 2.0, 0], r: [0, 0, 0], s: 1.2 }, eye: { p: [1.46, 1.08, 0], r: [0, 0, 0], s: 0.84 } } }),
  },
  ankylosaurus: {
    move: 'walk', walk: { hop: 0, pace: 0.5, roam: 0.35, dig: 0.3 },
    files: { baby: 'assets/models/ankylosaurus_baby.glb', adult: 'assets/models/ankylosaurus_adult.glb' },
    baby: sized('ankylosaurus', 'baby', { h: 1.195, r: 0.611, seg: [-0.779, 0.709], legs: { hip: 0.34, x: [0.34, -0.38], z: 0.32 }, attach: { head: { p: [0.84, 1.14, 0], r: [0, 0, -0.1], s: 0.95 }, neck: { p: [0.6, 0.78, 0], r: [0, 0, -1.3], s: 1.15 }, back: { p: [-0.1, 1.18, 0], r: [0, 0, 0], s: 1.05 }, eye: { p: [0.92, 0.88, 0], r: [0, 0, 0], s: 1.05 } } }), // 71-1
    adult: sized('ankylosaurus', 'adult', { h: 1.432, r: 0.725, seg: [-1.073, 0.713], legs: { hip: 0.46, x: [0.46, -0.52], z: 0.38 }, attach: { head: { p: [1.0, 1.14, 0], r: [0, 0, -0.1], s: 0.8 }, neck: { p: [0.74, 0.9, 0], r: [0, 0, -1.3], s: 1.3 }, back: { p: [-0.1, 1.44, 0], r: [0, 0, 0], s: 1.3 }, eye: { p: [1.08, 0.94, 0], r: [0, 0, 0], s: 0.9 } } }),
  },
  tRex: {
    move: 'walk', walk: { hop: 0, trot: 1.4, pace: 0.85, roam: 0.55, dig: 0.2 },
    files: { baby: 'assets/models/tRex125_baby.glb', adult: 'assets/models/tRex125_adult.glb' }, paints: ['belly', 'mouth', 'stripe'], m89: { solid: 'rex125' }, // 132 A: 125-B 안2 without the teeth (tools/bake-trex125.mjs c), the commons in materials.js rex125; the 71-1 body tRex_*.glb kept (?m89&trex=1|2 the 125-B pilots)
    legend: { baby: 'assets/models/tRex125_bones_baby.glb', adult: 'assets/models/tRex125_bones_adult.glb' }, // 71-2, refitted to the 132 A body (bake-trex125.mjs; tRex_bones_* kept): the amber legendary's skeleton (figure.js)
    baby: sized('tRex', 'baby', { h: 2.108, r: 0.57, seg: [-1.799, 1.455], legs: { hip: 0.6, x: [0], z: 0.3 }, attach: { head: { p: [1.06, 2.11, 0], r: [0, 0, -0.1], s: 1.3 }, neck: { p: [0.64, 1.44, 0], r: [0, 0, -0.9], s: 1.25 }, back: { p: [-0.1, 1.61, 0], r: [0, 0, 0.05], s: 1.05 }, eye: { p: [1.21, 1.85, 0], r: [0, 0, 0], s: 1.36 } } }),
    adult: sized('tRex', 'adult', { h: 2.268, r: 0.571, seg: [-2.075, 1.309], legs: { hip: 0.82, x: [0], z: 0.3 }, attach: { head: { p: [1.06, 2.27, 0], r: [0, 0, -0.1], s: 1.1 }, neck: { p: [0.7, 1.7, 0], r: [0, 0, -0.9], s: 1.25 }, back: { p: [-0.1, 1.8, 0], r: [0, 0, 0.05], s: 1.05 }, eye: { p: [1.19, 2.05, 0], r: [0, 0, 0], s: 1.15 } } }),
  },
  pteranodon: {
    move: 'walk', walk: { hop: 0.6, trot: 1.5, pace: 0.8, roam: 0.45, rest: 'sit', perch: 0.4 }, legMat: 'hoof',
    files: { baby: 'assets/models/pteranodon_baby.glb', adult: 'assets/models/pteranodon_adult.glb' },
    baby: sized('pteranodon', 'baby', { h: 1.399, r: 0.322, seg: [-0.217, 0.338], legs: { hip: 0.26, x: [-0.18], z: 0.2 }, wing: [0.2, 0.76, 0.26], attach: { head: { p: [0.4, 1.33, 0], r: [0, 0, -0.1], s: 1.0 }, neck: { p: [0.28, 0.88, 0], r: [0, 0, -0.6], s: 1.1 }, back: { p: [-0.08, 0.84, 0], r: [0, 0, 0.35], s: 0.9 }, eye: { p: [0.5, 1.2, 0], r: [0, 0, 0], s: 1.0 } } }), // inbox 70: on all fours
    adult: sized('pteranodon', 'adult', { h: 1.608, r: 0.33, seg: [-0.28, 0.428], legs: { hip: 0.32, x: [-0.22], z: 0.2 }, wing: [0.26, 0.86, 0.26], attach: { head: { p: [0.52, 1.45, 0], r: [0, 0, -0.1], s: 0.8 }, neck: { p: [0.38, 1.0, 0], r: [0, 0, -0.6], s: 1.0 }, back: { p: [-0.1, 0.92, 0], r: [0, 0, 0.42], s: 0.9 }, eye: { p: [0.62, 1.33, 0], r: [0, 0, 0], s: 0.7 } } }),
  },
  // 330 ②: the jungle's sixth under its own id (the pteranodon's is not reused: no species wears the entry above, kept for the
  // PT323 archive below). The triceratops' walk; walk.spread without wings = up on its hind legs a little, now and then (327).
  // Its files come into a build with the jungle's opening (tools/build-web.mjs skip: dino163_ only when the jungle opens; ?m89: the same bake's
  // pilot89_dino163_ files). 337 ① (launch2 답 ⑥): one public name, dino163_* (the old parasaurolophus_* byte copies gone)
  parasaurolophus: {
    move: 'walk', walk: { hop: 0, pace: 0.7, trot: 0.8, roam: 0.45, dig: 0.25, spread: 0.1 }, paints: ['mouth'],
    files: { baby: 'assets/models/dino163_parasaurolophus_baby.glb', adult: 'assets/models/dino163_parasaurolophus_adult.glb' },
    baby: sized('parasaurolophus', 'baby', PA330.baby), adult: sized('parasaurolophus', 'adult', PA330.adult),
  },
};

// 89: the Meshy bodies (82-86) are back out of the game: every species wears its SDF body (MODELS above, as in 0.79.0). Kept for
// comparing only: ?body=meshy (all) or ?body=meshy:arcticFox (one). BODY: what each species wears by default; one value back to
// 'meshy' is the whole switch (its files are in the build already, fetched only when worn). The SDF files and code stay either way.
export const MESHY = {
  cow: { // 86-1: a Meshy body (meshyStages above; its patches recoloured per common variant, materials.js patched)
    move: 'walk', walk: { hop: 0, pace: 0.7 }, patches: true,
    files: { baby: 'assets/models/meshy_cow.glb', adult: 'assets/models/meshy_cow.glb' },
    ...meshyStages('cow', { h: 1.959, r: 0.6, seg: [-0.6, 0.89], attach: { head: { p: [1, 1.88, 0], r: [0, 0, -0.15], s: 0.9 }, neck: { p: [0.8, 1.1, 0], r: [0, 0, -0.79], s: 1.2 }, back: { p: [-0.05, 1.38, 0], r: [0, 0, 0], s: 1.1 }, eye: { p: [1.033, 1.216, -0.143], r: [0, 0.35, 0], s: 1 } } }),
  },
  arcticFox: { // 85: a Meshy body, baby and adult (meshyStages above)
    move: 'walk', walk: { hop: 0.1, trot: 1.8, pace: 1.1, roam: 0.6 },
    files: { baby: 'assets/models/meshy_fox_arctic.glb', adult: 'assets/models/meshy_fox_arctic.glb' }, meshy: { starlight: 'lacquer' }, // 84: looks worn instead on this body (materials.js)
    ...meshyStages('arcticFox', { h: 1.951, r: 0.49, seg: [-0.92, 0.55], attach: { head: { p: [0.4, 1.71, 0], r: [0, 0, -0.1], s: 0.75 }, neck: { p: [0.42, 1.08, 0], r: [0, 0, -0.6], s: 1.25 }, back: { p: [-0.06, 1.22, 0], r: [0, 0, 1.0], s: 1 }, eye: { p: [0.685, 1.321, 0], r: [0, 0, 0], s: 0.84 } } }),
  },
  tRex: { // 85: a Meshy body, baby and adult (meshyStages above)
    move: 'walk', walk: { hop: 0, trot: 1.4, pace: 0.85, roam: 0.55, dig: 0.2 },
    files: { baby: 'assets/models/meshy_rex.glb', adult: 'assets/models/meshy_rex.glb' }, meshy: { glass: 'glass84rex', amberbone: 'amber84' }, // 84 (materials.js)
    legend: { baby: 'assets/models/meshy_rex_bones.glb', adult: 'assets/models/meshy_rex_bones.glb' }, // 71-2: the amber legendary's skeleton (figure.js)
    ...meshyStages('tRex', { h: 2.619, r: 0.6, seg: [-1.3, 1.07], attach: { head: { p: [0.8, 2.6, 0], r: [0, 0, -0.1], s: 1.1 }, neck: { p: [0.5, 1.85, 0], r: [0, 0, -0.6], s: 1.55 }, back: { p: [-0.2, 1.86, 0], r: [0, 0, 0.4], s: 1.05 }, eye: { p: [0.957, 2.34, 0], r: [0, 0, 0], s: 1.15 } } }),
  },
};
export const BODY = { cow: 'sdf', arcticFox: 'sdf', tRex: 'sdf' };
const bodyQ = null; // release build: ?body= off, the meshy_ files left out (137 A)
for (const id in BODY) if ((bodyQ && (!bodyQ[2] || bodyQ[2] === id) ? bodyQ[1] : BODY[id]) === 'meshy') MODELS[id] = MESHY[id];

// A body's capsule seen from above (crowd.js), in square world units: what one animal takes of its zone's room.
export const bodyArea = m => Math.PI * m.r ** 2 + 2 * m.r * (m.seg[1] - m.seg[0]);

// One line per species. colors: accent (beak, mane; the sheep's face and legs, the cow's patches) / hoof / beak (its own
// colour for the beak mesh: the cow's pink nose; none = hoof) / horn (the cow's).
// palette: this species' colour lists by variant id (first = default). Every common is listed here (body / second = the
// pattern colour of 투톤·점박이·줄무늬, the lower colour of 그라데이션 / accent to override); any other variant listed
// here uses this list instead of its shared one.
// extra: variants only this species has (same shape as SHARED_VARIANTS). legendary: { id, name, mat, effect, item?, model? }:
// mat = the look in materials.js, effect = what plays round it (figure.js FX; a list plays several), item = LEGEND_ITEMS, model = its own body later (none = the
// species' model; not read yet). Any number of each (0 legendaries is fine: its legendary eggs then hatch another species).
// fit: optional per-accessory nudge on top of the model's attach slot, { [accessory]: { p: [dx,dy,dz], s, r (instead of the slot's), baby / adult: the same for one stage } }.
// 69-2 쓰다듬기: each species' [좋아하는 곳, 싫어하는 곳] of head / back / rump (habitat.js: where along its length the tap
// lands). Liked: a happy twirl jump and 「…를 좋아해요!」; disliked: it turns its head away, 「…는 싫대요」. Hearts the same either way.
export const PAT = {
  duck: ['back', 'head'], horse: ['head', 'rump'], sheep: ['back', 'head'], rabbit: ['head', 'rump'], pig: ['rump', 'head'],
  cow: ['head', 'rump'], chicken: ['back', 'head'], turtle: ['head', 'back'], otter: ['head', 'rump'], swan: ['back', 'head'],
  flamingo: ['back', 'rump'], capybara: ['head', 'rump'], penguin: ['head', 'back'], polarBear: ['back', 'head'], seal: ['head', 'rump'],
  arcticFox: ['head', 'rump'], reindeer: ['back', 'head'], snowyOwl: ['head', 'back'], triceratops: ['head', 'rump'],
  brachiosaurus: ['back', 'head'], stegosaurus: ['head', 'back'], ankylosaurus: ['head', 'rump'], tRex: ['back', 'head'], parasaurolophus: ['head', 'rump'],
};
export const PART_NAME = { head: $t('머리'), back: $t('등'), rump: $t('엉덩이') };
// 69-2 자라며 배우는 몸짓: a baby on land (walk.js) picks these up as its growth gauge passes `at` (shown once: play.js)
export const GROW_ACTS = [{ at: 1 / 3, id: 'twirl', name: $t('제자리에서 빙글 도는 법') }, { at: 2 / 3, id: 'bounce', name: $t('점프 동작') }];
// 170 B: what a friend learns at each 정 레벨 past the two above (Lv4..Lv10; words on the level-up line, as 69-2's)
export const AFF_ACTS = [null, null, null, null, $t('반갑게 고개를 끄덕이는 법'), $t('나란히 걸어 주는 법'), $t('기분 좋게 기지개 켜는 법'), $t('살금살금 따라오는 법'), $t('꾸벅꾸벅 조는 척하는 법'), $t('깡충 두 번 뛰는 법'), $t('가장 반가운 인사를 하는 법')];

export const SPECIES = [
  { id: 'duck', fit: { cape: { adult: { s: 1.5 } } }, name: $t('오리'), habitat: 'pond', model: 'duck', colors: { accent: '#ff8a1e' },
    palette: {
      solid: [{ id: 'yellow', name: $t('노랑'), body: '#ffd21f' }, { id: 'sky', name: $t('하늘'), body: '#9fd6f5' }, { id: 'ash', name: $t('잿빛'), body: '#a9a8ae', seldom: true }],
      twotone: [{ id: 'orange', name: $t('주황'), body: '#fbf6ee', second: '#ff9a3c' }, { id: 'green', name: $t('초록'), body: '#fbf6ee', second: '#62bf62' }, { id: 'violet', name: $t('보라'), body: '#fbf6ee', second: '#9a78e0', seldom: true }],
      spots: [{ id: 'sky', name: $t('하늘'), body: '#8fcbf0', second: '#ffffff' }, { id: 'mint', name: $t('민트'), body: '#98e2c4', second: '#ffffff' }, { id: 'ladybug', name: $t('무당벌레'), body: '#e8483c', second: '#2a2226', seldom: true }],
      stripes: [{ id: 'pink', name: $t('분홍'), body: '#f7a8c4', second: '#ffffff' }, { id: 'sea', name: $t('바다'), body: '#7fb3e8', second: '#ffffff' }, { id: 'tiger', name: $t('호랑'), body: '#ffb23e', second: '#3a2a22', seldom: true }],
      gradient: [{ id: 'sunset', name: $t('노을'), body: '#ffe066', second: '#ff7a59' }, { id: 'sky', name: $t('하늘'), body: '#ffffff', second: '#6fbcef' }, { id: 'aurora', name: $t('오로라'), body: '#9ff0c8', second: '#a585f0', seldom: true }],
    },
    extra: [ // 시험용 예시 (16-2): shows how a species-only variant works; safe to delete with its look (materials.js amber)
      { id: 'amber', rarity: 'rare', tier: 'seldom', name: $t('호박 젤리'), note: $t('시험용 예시'), colors: [
        { id: 'honey', name: $t('꿀빛 호박'), body: '#dc8420' }, { id: 'red', name: $t('붉은 호박'), body: '#bc4f1a' }, { id: 'blue', name: $t('푸른 호박'), body: '#9ccfe0', seldom: true }] },
    ],
    legendary: [{ id: 'pearl', name: $t('무지개 진주'), mat: 'pearl', effect: 'motes' }] },
  { id: 'horse', name: $t('말'), habitat: 'meadow', model: 'horse', colors: { accent: '#5e3a26', hoof: '#4a3022' },
    palette: {
      solid: [{ id: 'chestnut', name: $t('밤색'), body: '#a8744c' }, { id: 'grey', name: $t('잿빛'), body: '#9b989e', accent: '#46434a' }, { id: 'cream', name: $t('크림'), body: '#f2e0bc', accent: '#c49a6a', seldom: true }],
      twotone: [{ id: 'ink', name: $t('먹색'), body: '#3d3638', second: '#f4efe8', accent: '#f4efe8' }, { id: 'brown', name: $t('갈색'), body: '#8a5a3a', second: '#f4efe8', accent: '#f4efe8' }, { id: 'sky', name: $t('하늘'), body: '#7fa8d8', second: '#ffffff', accent: '#ffffff', seldom: true }],
      spots: [{ id: 'brown', name: $t('갈색'), body: '#f4efe8', second: '#6a4a36', accent: '#6a4a36' }, { id: 'grey', name: $t('잿빛'), body: '#dcdadf', second: '#585660', accent: '#585660' }, { id: 'pink', name: $t('분홍'), body: '#fff0f4', second: '#ee86ae', accent: '#ee86ae', seldom: true }],
      stripes: [{ id: 'lavender', name: $t('라벤더'), body: '#c4b2ec', second: '#ffffff', accent: '#8a70c8' }, { id: 'mint', name: $t('민트'), body: '#a4dfca', second: '#ffffff', accent: '#4ea688' }, { id: 'ink', name: $t('먹색'), body: '#ffffff', second: '#2c282a', accent: '#2c282a', seldom: true }],
      gradient: [{ id: 'sunset', name: $t('노을'), body: '#ffd08a', second: '#c25c3a' }, { id: 'sea', name: $t('바다'), body: '#eaf6ff', second: '#477cc6', accent: '#2f5a9a' }, { id: 'aurora', name: $t('오로라'), body: '#9ff0c8', second: '#a585f0', accent: '#7a5cc8', seldom: true }],
    },
    legendary: [{ id: 'galaxy', name: $t('은하수'), mat: 'galaxy', effect: 'motes' }] },
  { id: 'sheep', name: $t('양'), habitat: 'meadow', model: 'sheep', colors: { accent: '#f2dfc0', hoof: '#77706a' },
    palette: {
      solid: [{ id: 'cream', name: $t('크림'), body: '#f8ecd6' }, { id: 'blackface', name: $t('검은 얼굴'), body: '#f8ecd6', accent: '#3a3436' }, { id: 'ink', name: $t('먹색'), body: '#4a4446', accent: '#2c282a', seldom: true }],
      twotone: [{ id: 'brown', name: $t('갈색'), body: '#c8a07a', second: '#fbf4e6' }, { id: 'grey', name: $t('잿빛'), body: '#a8a4a8', second: '#fbf4e6' }, { id: 'pink', name: $t('분홍'), body: '#f6bccb', second: '#fffaf4', seldom: true }],
      spots: [{ id: 'brown', name: $t('갈색'), body: '#fbf4e6', second: '#a57452' }, { id: 'ink', name: $t('먹점'), body: '#fbf4e6', second: '#3a3436', accent: '#3a3436' }, { id: 'sky', name: $t('하늘'), body: '#f4f9ff', second: '#86b8e0', seldom: true }],
      stripes: [{ id: 'mint', name: $t('민트'), body: '#bfe8d6', second: '#ffffff' }, { id: 'lemon', name: $t('레몬'), body: '#fbe7a0', second: '#fffaf0' }, { id: 'lavender', name: $t('라벤더'), body: '#d2c4f0', second: '#ffffff', seldom: true }],
      gradient: [{ id: 'peach', name: $t('복숭아'), body: '#fff0e0', second: '#f2a090' }, { id: 'sky', name: $t('하늘'), body: '#ffffff', second: '#8ec0ea' }, { id: 'aurora', name: $t('오로라'), body: '#9ff0c8', second: '#a585f0', seldom: true }],
    },
    legendary: [{ id: 'cotton', name: $t('구름 솜사탕'), mat: 'cotton', effect: 'puffs' }] }, // 이름 가칭 (17-6)
  { id: 'rabbit', name: $t('토끼'), habitat: 'meadow', model: 'rabbit', colors: { accent: '#f2a6ae' },
    palette: {
      solid: [{ id: 'cream', name: $t('크림'), body: '#f3e6cf' }, { id: 'brown', name: $t('갈색'), body: '#b88a64' }, { id: 'grey', name: $t('잿빛'), body: '#a8a3a6', seldom: true }],
      twotone: [{ id: 'brown', name: $t('갈색'), body: '#b88a64', second: '#fbf4e8' }, { id: 'grey', name: $t('잿빛'), body: '#9c979b', second: '#fbf4e8' }, { id: 'lavender', name: $t('라벤더'), body: '#b9a6d6', second: '#fbf4e8', seldom: true }],
      spots: [{ id: 'brown', name: $t('갈색'), body: '#fbf6ee', second: '#a57452' }, { id: 'grey', name: $t('잿빛'), body: '#fbf6ee', second: '#77727a' }, { id: 'pink', name: $t('분홍'), body: '#fbf3ea', second: '#e88aa6', seldom: true }],
      stripes: [{ id: 'apricot', name: $t('살구'), body: '#f6c7a2', second: '#fffaf2' }, { id: 'sky', name: $t('하늘'), body: '#a9cbe6', second: '#ffffff' }, { id: 'ink', name: $t('먹색'), body: '#ffffff', second: '#3a3436', seldom: true }],
      gradient: [{ id: 'peach', name: $t('복숭아'), body: '#fff0e0', second: '#f2a090' }, { id: 'sky', name: $t('하늘'), body: '#ffffff', second: '#7fb6e6' }, { id: 'lavender', name: $t('라벤더'), body: '#f4eaff', second: '#9c84d8', seldom: true }],
    },
    legendary: [{ id: 'jade', name: $t('옥토끼 비취'), mat: 'jade', effect: 'moondust' }] },
  { id: 'pig', name: $t('돼지'), habitat: 'meadow', model: 'pig', colors: { accent: '#eea19b', hoof: '#5a3f38' }, // inbox 5: the snout face one step darker than the pink body (was #e88e8e, read red)
    palette: {
      solid: [{ id: 'pink', name: $t('분홍'), body: '#f4b4a8' }, { id: 'brown', name: $t('갈색'), body: '#a8704e', accent: '#c48a72' }, { id: 'ink', name: $t('먹색'), body: '#3f3a3c', accent: '#7a6a6e', seldom: true }],
      twotone: [{ id: 'saddle', name: $t('흑띠'), body: '#463e40', second: '#fbefea' }, { id: 'brown', name: $t('갈색'), body: '#b07a58', second: '#fbefea' }, { id: 'sky', name: $t('하늘'), body: '#9fc6e6', second: '#ffffff', accent: '#7fa9cc', seldom: true }],
      spots: [{ id: 'ink', name: $t('먹점'), body: '#f6c4b8', second: '#5a4a4a' }, { id: 'brown', name: $t('갈색'), body: '#fbefe6', second: '#c8865e' }, { id: 'pink', name: $t('분홍'), body: '#fff4f0', second: '#f08aa8', seldom: true }],
      stripes: [{ id: 'boar', name: $t('멧돼지'), body: '#b88a62', second: '#f0dcb8', accent: '#9a6a52' }, { id: 'mint', name: $t('민트'), body: '#a8dcc8', second: '#ffffff' }, { id: 'pink', name: $t('분홍'), body: '#f7b2c6', second: '#ffffff', seldom: true }],
      gradient: [{ id: 'peach', name: $t('복숭아'), body: '#ffe0d2', second: '#e98e88' }, { id: 'sunset', name: $t('노을'), body: '#ffd08a', second: '#c8664a' }, { id: 'aurora', name: $t('오로라'), body: '#9ff0c8', second: '#a585f0', seldom: true }],
    },
    legendary: [{ id: 'fortune', name: $t('황금 복돼지'), mat: 'fortune', effect: 'coins' }] },
  { id: 'cow', fit: { headphones: { s: 1.55, p: [-0.1, 0.2, 0.035] }, earmuffs: { s: 1.55, p: [-0.1, 0.2, 0.035] } }, name: $t('소'), habitat: 'meadow', model: 'cow', colors: { accent: '#9a5a34', hoof: '#55504c', beak: '#f0a5a0', horn: '#efe0b8' },
    palette: {
      solid: [{ id: 'brown', name: $t('갈색 얼룩'), body: '#fbf8f2' }, { id: 'ink', name: $t('먹색 얼룩'), body: '#fbf8f2', accent: '#3a3436' }, { id: 'gold', name: $t('누렁'), body: '#d6a066', accent: '#9a5e36', seldom: true }],
      twotone: [{ id: 'brown', name: $t('갈색'), body: '#8a5a3a', second: '#fbf6ee' }, { id: 'ink', name: $t('먹색'), body: '#3d3638', second: '#fbf6ee', accent: '#f4efe8' }, { id: 'sky', name: $t('하늘'), body: '#8fb8e0', second: '#ffffff', accent: '#ffffff', seldom: true }],
      spots: [{ id: 'brown', name: $t('갈색'), body: '#fbf6ee', second: '#8a5a3a' }, { id: 'ink', name: $t('먹점'), body: '#fbf6ee', second: '#3a3436', accent: '#3a3436' }, { id: 'pink', name: $t('분홍'), body: '#fff0f4', second: '#ee86ae', accent: '#ee86ae', seldom: true }],
      stripes: [{ id: 'mint', name: $t('민트'), body: '#a4dfca', second: '#ffffff', accent: '#4ea688' }, { id: 'apricot', name: $t('살구'), body: '#f6c7a2', second: '#fffaf2', accent: '#c8865e' }, { id: 'lavender', name: $t('라벤더'), body: '#c4b2ec', second: '#ffffff', accent: '#8a70c8', seldom: true }],
      gradient: [{ id: 'strawberry', name: $t('딸기우유'), body: '#fffaf4', second: '#f4a6b8', accent: '#e07a92' }, { id: 'choco', name: $t('초코우유'), body: '#fff4e6', second: '#9a6444', accent: '#6a4030' }, { id: 'banana', name: $t('바나나우유'), body: '#fffbe8', second: '#f6d46a', accent: '#d8a83a', seldom: true }],
    },
    legendary: [{ id: 'opal', name: $t('밀키 오팔'), mat: 'opal', effect: 'twinkle' }] }, // 이름 가칭 (17-6)
  { id: 'chicken', name: $t('닭'), habitat: 'meadow', model: 'chicken', colors: { accent: '#e0402e', hoof: '#f4b23c' },
    palette: {
      solid: [{ id: 'white', name: $t('흰색'), body: '#fbf6ee' }, { id: 'brown', name: $t('갈색'), body: '#b0683c' }, { id: 'ink', name: $t('먹색'), body: '#3a3436', seldom: true }],
      twotone: [{ id: 'gold', name: $t('황갈'), body: '#d89a52', second: '#7a4426' }, { id: 'grey', name: $t('잿빛'), body: '#f4f0ea', second: '#8e8a90' }, { id: 'teal', name: $t('청록'), body: '#fbf6ee', second: '#4fa0a0', seldom: true }],
      spots: [{ id: 'speckled', name: $t('깨점'), body: '#fbf6ee', second: '#3a3436' }, { id: 'brown', name: $t('갈색'), body: '#a8643c', second: '#fbf2e2' }, { id: 'gold', name: $t('금빛'), body: '#f0c060', second: '#b04a2a', seldom: true }],
      stripes: [{ id: 'barred', name: $t('바둑'), body: '#f0eeee', second: '#4a4648' }, { id: 'brown', name: $t('갈색'), body: '#e8c08a', second: '#9a5a32' }, { id: 'pink', name: $t('분홍'), body: '#f8c8d6', second: '#ffffff', seldom: true }],
      gradient: [{ id: 'sunset', name: $t('노을'), body: '#ffe6a0', second: '#d8743c' }, { id: 'sky', name: $t('하늘'), body: '#ffffff', second: '#86b8e0' }, { id: 'aurora', name: $t('오로라'), body: '#9ff0c8', second: '#a585f0', seldom: true }],
    },
    legendary: [{ id: 'dawn', name: $t('새벽 노을'), mat: 'dawn', effect: 'sparks' }] },
  // 19-2 pond. colors: accent (the turtle's shell, the otter's cream, the capybara's muzzle and ears; the swan's and the
  // flamingo's = the body), hoof (feet, the swan's legs and beak root, the flamingo's beak tip), beak (the beak / nose
  // mesh), horn (the turtle's shell rim). Legendary names are 가칭 (19-2 report).
  { id: 'turtle', name: $t('거북'), habitat: 'pond', model: 'turtle', colors: { accent: '#5e9a48', horn: '#f2e6c0' },
    palette: {
      solid: [{ id: 'green', name: $t('연두'), body: '#b8d68a' }, { id: 'sand', name: $t('모래'), body: '#e8d6a8', accent: '#a8865a' }, { id: 'sky', name: $t('하늘'), body: '#bfe0f0', accent: '#5f9ac8', seldom: true }],
      twotone: [{ id: 'olive', name: $t('올리브'), body: '#a8c878', second: '#f2e6c0' }, { id: 'brown', name: $t('갈색'), body: '#c8a878', second: '#f6ecd4', accent: '#7a5a3a' }, { id: 'pink', name: $t('분홍'), body: '#f4c0cc', second: '#fff6f0', accent: '#d87a96', seldom: true }],
      spots: [{ id: 'green', name: $t('초록'), body: '#c4e09a', second: '#6aa84f' }, { id: 'yellow', name: $t('노랑'), body: '#f6e6a0', second: '#8ab858' }, { id: 'starry', name: $t('별밤'), body: '#3e5a7a', second: '#f6f0c8', accent: '#2a3e58', seldom: true }],
      stripes: [{ id: 'mint', name: $t('민트'), body: '#a8e0c8', second: '#ffffff', accent: '#4ea688' }, { id: 'lemon', name: $t('레몬'), body: '#fbe7a0', second: '#fffaf0', accent: '#c8a83a' }, { id: 'lavender', name: $t('라벤더'), body: '#c4b2ec', second: '#ffffff', accent: '#8a70c8', seldom: true }],
      gradient: [{ id: 'forest', name: $t('숲'), body: '#e8f4c8', second: '#6aa84f' }, { id: 'sea', name: $t('바다'), body: '#eaf6ff', second: '#477cc6', accent: '#2f5a9a' }, { id: 'aurora', name: $t('오로라'), body: '#9ff0c8', second: '#a585f0', accent: '#7a5cc8', seldom: true }],
    },
    legendary: [{ id: 'coral', name: $t('별자리 거북'), mat: 'star89', effect: 'bubbles' }] }, // 103 (사용자 결정): 101's constellation look (materials.js star89) in public; the id stays coral for saves
  { id: 'otter', name: $t('수달'), habitat: 'pond', model: 'otter', colors: { accent: '#f2dfc0', beak: '#3a2a24' },
    palette: {
      solid: [{ id: 'brown', name: $t('갈색'), body: '#9a6a48' }, { id: 'choco', name: $t('초코'), body: '#6a4a36', accent: '#d8c0a0' }, { id: 'cream', name: $t('크림'), body: '#e8d2b0', accent: '#fff6e6', seldom: true }],
      twotone: [{ id: 'brown', name: $t('갈색'), body: '#8a5a3a', second: '#f4e6cc' }, { id: 'grey', name: $t('잿빛'), body: '#8e8a90', second: '#f4f0ea', accent: '#f4f0ea' }, { id: 'sky', name: $t('하늘'), body: '#7fa8d8', second: '#ffffff', accent: '#ffffff', seldom: true }],
      spots: [{ id: 'brown', name: $t('갈색'), body: '#b88a64', second: '#6a4a36' }, { id: 'cream', name: $t('크림'), body: '#f4e6cc', second: '#9a6a48' }, { id: 'pink', name: $t('분홍'), body: '#fff0f4', second: '#ee86ae', accent: '#fff0f4', seldom: true }],
      stripes: [{ id: 'apricot', name: $t('살구'), body: '#f6c7a2', second: '#fffaf2' }, { id: 'mint', name: $t('민트'), body: '#a4dfca', second: '#ffffff' }, { id: 'ink', name: $t('먹색'), body: '#ffffff', second: '#3a3436', seldom: true }],
      gradient: [{ id: 'sunset', name: $t('노을'), body: '#ffd08a', second: '#c25c3a' }, { id: 'sea', name: $t('바다'), body: '#eaf6ff', second: '#477cc6' }, { id: 'aurora', name: $t('오로라'), body: '#9ff0c8', second: '#a585f0', seldom: true }],
    },
    legendary: [{ id: 'moonwater', name: $t('달빛 물결'), mat: 'moonwater', effect: 'fireflies', item: 'moonstone' }] },
  { id: 'swan', fit: { cape: { adult: { s: 1.3 } } }, name: $t('백조'), habitat: 'pond', model: 'swan', colors: { accent: '#fbf8f2', hoof: '#4a4a4c', beak: '#f59a2a' },
    palette: {
      solid: [{ id: 'white', name: $t('흰색'), body: '#fbf8f2' }, { id: 'cream', name: $t('크림'), body: '#f6ead0', accent: '#f6ead0' }, { id: 'black', name: $t('흑고니'), body: '#3a3638', accent: '#3a3638', beak: '#d8433a', seldom: true }],
      twotone: [{ id: 'sky', name: $t('하늘'), body: '#fbf8f2', second: '#9fc8ec' }, { id: 'pink', name: $t('분홍'), body: '#fbf8f2', second: '#f4a6b8' }, { id: 'gold', name: $t('금빛'), body: '#fbf8f2', second: '#e8c060', seldom: true }],
      spots: [{ id: 'grey', name: $t('잿빛'), body: '#fbf8f2', second: '#9a989e' }, { id: 'sky', name: $t('하늘'), body: '#f4f9ff', second: '#86b8e0' }, { id: 'violet', name: $t('보라'), body: '#fbf6ff', second: '#a585f0', seldom: true }],
      stripes: [{ id: 'mint', name: $t('민트'), body: '#bfe8d6', second: '#ffffff' }, { id: 'lemon', name: $t('레몬'), body: '#fbe7a0', second: '#fffaf0' }, { id: 'lavender', name: $t('라벤더'), body: '#d2c4f0', second: '#ffffff', seldom: true }],
      gradient: [{ id: 'dawn', name: $t('새벽'), body: '#ffffff', second: '#f4a6b8' }, { id: 'sky', name: $t('하늘'), body: '#ffffff', second: '#7fb6e6' }, { id: 'aurora', name: $t('오로라'), body: '#9ff0c8', second: '#a585f0', seldom: true }],
    },
    legendary: [{ id: 'crystal', name: $t('눈꽃 수정'), mat: 'crystal', effect: 'snow' }] },
  { id: 'flamingo', name: $t('플라밍고'), habitat: 'pond', model: 'flamingo', colors: { accent: '#f6a8b0', hoof: '#2a2426', beak: '#f4b2b8' },
    palette: {
      solid: [{ id: 'pink', name: $t('분홍'), body: '#f6a8b0' }, { id: 'coral', name: $t('산호'), body: '#f8907a', beak: '#f8a090' }, { id: 'white', name: $t('흰색'), body: '#fbf6f2', beak: '#f4d6c8', seldom: true }],
      twotone: [{ id: 'peach', name: $t('복숭아'), body: '#f6b8b0', second: '#fff4ee' }, { id: 'rose', name: $t('장미'), body: '#e87890', second: '#ffe4ea' }, { id: 'sky', name: $t('하늘'), body: '#a8cdee', second: '#ffffff', seldom: true }],
      spots: [{ id: 'pink', name: $t('분홍'), body: '#fde4e8', second: '#ee86ae' }, { id: 'peach', name: $t('복숭아'), body: '#fff0e6', second: '#f4a07a' }, { id: 'mint', name: $t('민트'), body: '#e8faf2', second: '#4ea688', seldom: true }],
      stripes: [{ id: 'pink', name: $t('분홍'), body: '#f7b2c6', second: '#ffffff' }, { id: 'apricot', name: $t('살구'), body: '#f6c7a2', second: '#fffaf2' }, { id: 'lavender', name: $t('라벤더'), body: '#c4b2ec', second: '#ffffff', seldom: true }],
      gradient: [{ id: 'sunset', name: $t('노을'), body: '#ffe066', second: '#ff7a59' }, { id: 'peach', name: $t('복숭아'), body: '#fff0e0', second: '#f2a090' }, { id: 'aurora', name: $t('오로라'), body: '#9ff0c8', second: '#a585f0', seldom: true }],
    },
    legendary: [{ id: 'rosegold', name: $t('로즈골드'), mat: 'rosegold', effect: 'petals' }] },
  { id: 'capybara', name: $t('카피바라'), habitat: 'pond', model: 'capybara', colors: { accent: '#6e4a32', hoof: '#5a3f30', beak: '#3a2a24' },
    palette: {
      solid: [{ id: 'brown', name: $t('갈색'), body: '#c8955e' }, { id: 'tan', name: $t('황토'), body: '#d8b07a', accent: '#8a6040' }, { id: 'choco', name: $t('초코'), body: '#7a5238', accent: '#4a3022', seldom: true }],
      twotone: [{ id: 'brown', name: $t('갈색'), body: '#b07a50', second: '#f4e6cc' }, { id: 'grey', name: $t('잿빛'), body: '#9c979b', second: '#f4f0ea', accent: '#5a565a' }, { id: 'mint', name: $t('민트'), body: '#a4dfca', second: '#ffffff', accent: '#4ea688', seldom: true }],
      spots: [{ id: 'brown', name: $t('갈색'), body: '#e8c8a0', second: '#8a5a3a' }, { id: 'cream', name: $t('크림'), body: '#fbf4e6', second: '#c8955e' }, { id: 'pink', name: $t('분홍'), body: '#fff0f4', second: '#ee86ae', accent: '#d0708e', seldom: true }],
      stripes: [{ id: 'apricot', name: $t('살구'), body: '#f6c7a2', second: '#fffaf2', accent: '#c8865e' }, { id: 'sky', name: $t('하늘'), body: '#a9cbe6', second: '#ffffff', accent: '#6a8eb0' }, { id: 'tiger', name: $t('호랑'), body: '#f0a848', second: '#3a2a22', accent: '#3a2a22', seldom: true }],
      gradient: [{ id: 'choco', name: $t('초코우유'), body: '#fff4e6', second: '#9a6444', accent: '#6a4030' }, { id: 'sunset', name: $t('노을'), body: '#ffd08a', second: '#c25c3a', accent: '#8a3a22' }, { id: 'aurora', name: $t('오로라'), body: '#9ff0c8', second: '#a585f0', accent: '#7a5cc8', seldom: true }],
    },
    legendary: [{ id: 'yuzu', name: $t('유자 온천'), mat: 'yuzu', effect: ['steam', 'yuzus'], item: 'yuzu' }] },
  // 25-1 snow. colors (18-2, inbox 10): accent = the penguin's white front, the fox's grey tips, the reindeer's ruff, the owl's
  // spots; hoof = the penguin's feet, the owl's talons, the seal's muzzle pads; beak = the beak / nose mesh; nostril = the
  // penguin's dark upper beak; horn = the antlers, the seal's cream bib, the penguin's pale yellow upper chest; paint = the
  // penguin's cheek comma and face. The legendaries are 가칭 (temporary names)
  { id: 'penguin', fit: { wings: { r: [0, 0, 0.15], p: [0.06, 0.1, 0] }, medal: { adult: { r: [0, 0, 0.1], p: [0.1, 0, 0] } } }, name: $t('펭귄'), habitat: 'snow', model: 'penguin', colors: { accent: '#f5ecdc', hoof: '#3e4044', beak: '#f3a440', nostril: '#33363d', horn: '#fbd98a', paint: { cheek: '#f7a23c', face: '#3c414b' } },
    palette: {
      solid: [{ id: 'grey', name: $t('회색'), body: '#4d4f54' }, { id: 'navy', name: $t('남색'), body: '#3e4a66' }, { id: 'sky', name: $t('하늘'), body: '#86a8cc', seldom: true }],
      twotone: [{ id: 'sky', name: $t('하늘'), body: '#5a6880', second: '#a8d0ee' }, { id: 'mint', name: $t('민트'), body: '#5e6e74', second: '#a4dfca' }, { id: 'pink', name: $t('분홍'), body: '#6a6274', second: '#f4b8cc', seldom: true }],
      spots: [{ id: 'snow', name: $t('눈송이'), body: '#626a78', second: '#ffffff' }, { id: 'sky', name: $t('하늘'), body: '#86a8cc', second: '#ffffff' }, { id: 'starry', name: $t('별밤'), body: '#3e5a7a', second: '#f6f0c8', seldom: true }],
      stripes: [{ id: 'mint', name: $t('민트'), body: '#a8e0c8', second: '#ffffff' }, { id: 'sea', name: $t('바다'), body: '#7fb3e8', second: '#ffffff' }, { id: 'ink', name: $t('먹색'), body: '#ffffff', second: '#3a3436', seldom: true }],
      gradient: [{ id: 'dusk', name: $t('저녁'), body: '#9fb4d8', second: '#3e4a66' }, { id: 'sea', name: $t('바다'), body: '#eaf6ff', second: '#477cc6' }, { id: 'aurora', name: $t('오로라'), body: '#9ff0c8', second: '#a585f0', seldom: true }],
    },
    legendary: [{ id: 'aurora', name: $t('오로라 빛'), mat: 'aurora', effect: 'twinkle' }] },
  { id: 'polarBear', name: $t('북극곰'), habitat: 'snow', model: 'polarBear', colors: { accent: '#f4efe0', beak: '#2a2628' },
    palette: {
      solid: [{ id: 'white', name: $t('흰색'), body: '#f4efe0' }, { id: 'cream', name: $t('크림'), body: '#f2e2c0', accent: '#f2e2c0' }, { id: 'choco', name: $t('초코'), body: '#7a5238', accent: '#7a5238', seldom: true }],
      twotone: [{ id: 'sky', name: $t('하늘'), body: '#f4efe0', second: '#a8cdee' }, { id: 'honey', name: $t('꿀'), body: '#f4efe0', second: '#f0c870' }, { id: 'mint', name: $t('민트'), body: '#f4efe0', second: '#8fd8bc', seldom: true }],
      spots: [{ id: 'grey', name: $t('잿빛'), body: '#f4efe0', second: '#a9a8ae' }, { id: 'sky', name: $t('하늘'), body: '#f4f9ff', second: '#86b8e0' }, { id: 'pink', name: $t('분홍'), body: '#fff0f4', second: '#ee86ae', seldom: true }],
      stripes: [{ id: 'lemon', name: $t('레몬'), body: '#fbe7a0', second: '#fffaf0' }, { id: 'sky', name: $t('하늘'), body: '#a9cbe6', second: '#ffffff' }, { id: 'lavender', name: $t('라벤더'), body: '#c4b2ec', second: '#ffffff', seldom: true }],
      gradient: [{ id: 'dawn', name: $t('새벽'), body: '#ffffff', second: '#f4a6b8' }, { id: 'glacier', name: $t('빙하'), body: '#ffffff', second: '#7fc4e0' }, { id: 'aurora', name: $t('오로라'), body: '#9ff0c8', second: '#a585f0', seldom: true }],
    },
    legendary: [{ id: 'glacier', name: $t('빙하 얼음'), mat: 'glacier', effect: 'snow' }] },
  { id: 'seal', fit: { medal: { adult: { r: [0, 0, -0.35] } } }, name: $t('물범'), habitat: 'snow', model: 'seal', colors: { accent: '#7d828a', hoof: '#f2ead8', beak: '#2a2628', horn: '#f2ead8' },
    palette: {
      solid: [{ id: 'grey', name: $t('회색'), body: '#adb2ba' }, { id: 'silver', name: $t('은빛'), body: '#d4d8de', accent: '#a0a6ae' }, { id: 'white', name: $t('흰색'), body: '#f8f6f0', accent: '#d8d8dc', seldom: true }],
      twotone: [{ id: 'sky', name: $t('하늘'), body: '#9fb4c8', second: '#eaf4fa' }, { id: 'sand', name: $t('모래'), body: '#c8b89a', second: '#f6efe0' }, { id: 'violet', name: $t('보라'), body: '#b0a4d0', second: '#f4f0ff', seldom: true }],
      spots: [{ id: 'grey', name: $t('잿빛'), body: '#c8ccd2', second: '#6e737b' }, { id: 'cream', name: $t('크림'), body: '#f4ecdc', second: '#a0948a' }, { id: 'starry', name: $t('별밤'), body: '#3e5a7a', second: '#f6f0c8', seldom: true }],
      stripes: [{ id: 'mint', name: $t('민트'), body: '#a8e0c8', second: '#ffffff' }, { id: 'sea', name: $t('바다'), body: '#7fb3e8', second: '#ffffff' }, { id: 'ink', name: $t('먹색'), body: '#ffffff', second: '#3a3436', seldom: true }],
      gradient: [{ id: 'sea', name: $t('바다'), body: '#eaf6ff', second: '#477cc6' }, { id: 'dusk', name: $t('저녁'), body: '#d8dce4', second: '#5a6278' }, { id: 'aurora', name: $t('오로라'), body: '#9ff0c8', second: '#a585f0', seldom: true }],
    },
    legendary: [{ id: 'moonpearl', name: $t('달 진주'), mat: 'moonpearl', effect: 'bubbles' }] },
  { id: 'arcticFox', name: $t('북극여우'), habitat: 'snow', model: 'arcticFox', colors: { accent: '#c9c7cc', beak: '#2a2628' },
    palette: {
      solid: [{ id: 'white', name: $t('흰색'), body: '#f9f7f2' }, { id: 'blue', name: $t('청회색'), body: '#8a8e9a', accent: '#5e626c' }, { id: 'cream', name: $t('크림'), body: '#f2e2c0', accent: '#d0b88e', seldom: true }],
      twotone: [{ id: 'grey', name: $t('잿빛'), body: '#a9a8ae', second: '#fbf8f2' }, { id: 'apricot', name: $t('살구'), body: '#f6c7a2', second: '#fffaf2' }, { id: 'sky', name: $t('하늘'), body: '#9fc8ec', second: '#ffffff', seldom: true }],
      spots: [{ id: 'grey', name: $t('잿빛'), body: '#f9f7f2', second: '#a9a8ae' }, { id: 'honey', name: $t('꿀'), body: '#fff6e6', second: '#e0a858' }, { id: 'violet', name: $t('보라'), body: '#fbf6ff', second: '#a585f0', seldom: true }],
      stripes: [{ id: 'pink', name: $t('분홍'), body: '#f7b2c6', second: '#ffffff' }, { id: 'mint', name: $t('민트'), body: '#a4dfca', second: '#ffffff' }, { id: 'ink', name: $t('먹색'), body: '#ffffff', second: '#3a3436', seldom: true }],
      gradient: [{ id: 'dawn', name: $t('새벽'), body: '#ffffff', second: '#f4a6b8' }, { id: 'sky', name: $t('하늘'), body: '#ffffff', second: '#7fb6e6' }, { id: 'aurora', name: $t('오로라'), body: '#9ff0c8', second: '#a585f0', seldom: true }],
    },
    legendary: [{ id: 'starlight', name: $t('별빛'), mat: 'starlight', effect: 'motes' }] },
  { id: 'reindeer', name: $t('순록'), habitat: 'snow', model: 'reindeer', colors: { accent: '#f1e3c4', hoof: '#4a3428', beak: '#5a4034', horn: '#dfc49a' },
    palette: {
      solid: [{ id: 'brown', name: $t('갈색'), body: '#ad7f58' }, { id: 'grey', name: $t('잿빛'), body: '#a49c94', accent: '#f4f0ea' }, { id: 'white', name: $t('흰색'), body: '#f4ede0', accent: '#ffffff', seldom: true }],
      twotone: [{ id: 'brown', name: $t('갈색'), body: '#9a6a48', second: '#f4e6cc' }, { id: 'choco', name: $t('초코'), body: '#6a4a36', second: '#e8d2b0' }, { id: 'sky', name: $t('하늘'), body: '#7fa8d8', second: '#ffffff', seldom: true }],
      spots: [{ id: 'fawn', name: $t('아기사슴'), body: '#c8955e', second: '#fbf4e6' }, { id: 'cream', name: $t('크림'), body: '#f4e6cc', second: '#9a6a48' }, { id: 'pink', name: $t('분홍'), body: '#fff0f4', second: '#ee86ae', seldom: true }],
      stripes: [{ id: 'apricot', name: $t('살구'), body: '#f6c7a2', second: '#fffaf2' }, { id: 'candy', name: $t('사탕'), body: '#ffffff', second: '#e8483c' }, { id: 'tiger', name: $t('호랑'), body: '#f0a848', second: '#3a2a22', seldom: true }],
      gradient: [{ id: 'sunset', name: $t('노을'), body: '#ffd08a', second: '#c25c3a' }, { id: 'choco', name: $t('초코우유'), body: '#fff4e6', second: '#9a6444' }, { id: 'aurora', name: $t('오로라'), body: '#9ff0c8', second: '#a585f0', seldom: true }],
    },
    legendary: [{ id: 'lantern', name: $t('겨울 등불'), mat: 'lantern', effect: 'sparks' }] },
  { id: 'snowyOwl', fit: { wings: { r: [0, 0, 0.15], p: [0.06, 0.1, 0] } }, name: $t('흰올빼미'), habitat: 'snow', model: 'snowyOwl', colors: { accent: '#a6a6ab', hoof: '#5a5a5e', beak: '#3e3e42' },
    palette: {
      solid: [{ id: 'white', name: $t('흰색'), body: '#f8f6f0' }, { id: 'grey', name: $t('잿빛'), body: '#c8c6cc', accent: '#7e7c84' }, { id: 'gold', name: $t('금빛'), body: '#f2dc9a', accent: '#b8944a', seldom: true }],
      twotone: [{ id: 'sky', name: $t('하늘'), body: '#f8f6f0', second: '#9fc8ec' }, { id: 'brown', name: $t('갈색'), body: '#f8f6f0', second: '#b88a64' }, { id: 'pink', name: $t('분홍'), body: '#f8f6f0', second: '#f4a6b8', seldom: true }],
      spots: [{ id: 'grey', name: $t('잿빛'), body: '#f8f6f0', second: '#6e6e74' }, { id: 'brown', name: $t('갈색'), body: '#fbf4e6', second: '#8a5a3a' }, { id: 'starry', name: $t('별밤'), body: '#3e5a7a', second: '#f6f0c8', seldom: true }],
      stripes: [{ id: 'mint', name: $t('민트'), body: '#bfe8d6', second: '#ffffff' }, { id: 'lemon', name: $t('레몬'), body: '#fbe7a0', second: '#fffaf0' }, { id: 'lavender', name: $t('라벤더'), body: '#d2c4f0', second: '#ffffff', seldom: true }],
      gradient: [{ id: 'dawn', name: $t('새벽'), body: '#ffffff', second: '#f4a6b8' }, { id: 'night', name: $t('밤하늘'), body: '#c8d4f0', second: '#3e4a78' }, { id: 'aurora', name: $t('오로라'), body: '#9ff0c8', second: '#a585f0', seldom: true }],
    },
    legendary: [{ id: 'snowspirit', name: $t('눈의 정령'), mat: 'snowspirit', effect: 'snow' }] },
  // 14-3 dino. colors: accent = the triceratops' frill, the ankylosaur's back knobs, the pterosaur's crest; horn = the horns,
  // the stegosaur's plates and tail spikes, the ankylosaur's tail club; hoof = the toenails and claws (71-1) and the
  // pterosaur's feet; beak = the pterosaur's beak; paint.belly = the pale underside (71-1). 71-1: the first solid of each
  // (the common one) in the concepts' colours (Lineup.jpg: olive T. rex and brachiosaurus, a brown triceratops with a pale
  // frill, an olive-brown stegosaurus with dark plates; the ankylosaur and pterosaur in the same earthy colours).
  // The legendaries are 가칭 (temporary names). 71-2: trike/brachio/stego/rex as the concepts; ankylo/ptera A of two proposals (채팅 확인 대기)
  { id: 'triceratops', name: $t('트리케라톱스'), habitat: 'dino', model: 'triceratops', colors: { accent: '#c49a6c', horn: '#e0cfa6', hoof: '#e0cfa6' },
    palette: {
      solid: [{ id: 'brown', name: $t('갈색'), body: '#9c6e40' }, { id: 'sky', name: $t('하늘'), body: '#8cc0e0', accent: '#f6c860' }, { id: 'pink', name: $t('분홍'), body: '#f2a6be', accent: '#9a78e0', seldom: true }],
      twotone: [{ id: 'leaf', name: $t('잎새'), body: '#86b86e', second: '#f4e6b8' }, { id: 'sand', name: $t('모래'), body: '#d8b47c', second: '#fbf2dc' }, { id: 'violet', name: $t('보라'), body: '#a890d8', second: '#f6f0ff', seldom: true }],
      spots: [{ id: 'moss', name: $t('이끼'), body: '#9cc884', second: '#4e7a48' }, { id: 'sand', name: $t('모래'), body: '#f0dcb0', second: '#b08050' }, { id: 'starry', name: $t('별밤'), body: '#3e5a7a', second: '#f6f0c8', seldom: true }],
      stripes: [{ id: 'mint', name: $t('민트'), body: '#a8e0c8', second: '#ffffff' }, { id: 'lemon', name: $t('레몬'), body: '#fbe7a0', second: '#fffaf0' }, { id: 'tiger', name: $t('호랑'), body: '#f0a848', second: '#3a2a22', seldom: true }],
      gradient: [{ id: 'jungle', name: $t('정글'), body: '#d8f0a0', second: '#3e8a5a' }, { id: 'sunset', name: $t('노을'), body: '#ffd08a', second: '#c25c3a' }, { id: 'aurora', name: $t('오로라'), body: '#9ff0c8', second: '#a585f0', seldom: true }],
    },
    legendary: [{ id: 'amethyst', name: $t('자수정 볏'), mat: 'amethyst', effect: 'twinkle' }] },
  { id: 'brachiosaurus', name: $t('브라키오사우루스'), habitat: 'dino', model: 'brachiosaurus', colors: { accent: '#c8bb84', hoof: '#d6c9a0', paint: { belly: '#c8bb84' } },
    palette: {
      solid: [{ id: 'olive', name: $t('올리브'), body: '#878a5e' }, { id: 'sage', name: $t('연두'), body: '#b4cc8a' }, { id: 'lilac', name: $t('라일락'), body: '#c4b2ec', seldom: true }],
      twotone: [{ id: 'sea', name: $t('바다'), body: '#8cc0cc', second: '#eef8f4' }, { id: 'leaf', name: $t('잎새'), body: '#9cc070', second: '#f4f0d0' }, { id: 'pink', name: $t('분홍'), body: '#e8a0b8', second: '#fff4f6', seldom: true }],
      spots: [{ id: 'teal', name: $t('청록'), body: '#a8d4dc', second: '#4e8a98' }, { id: 'giraffe', name: $t('기린'), body: '#f6e2b0', second: '#c88a48' }, { id: 'starry', name: $t('별밤'), body: '#3e5a7a', second: '#f6f0c8', seldom: true }],
      stripes: [{ id: 'sky', name: $t('하늘'), body: '#a9cbe6', second: '#ffffff' }, { id: 'apricot', name: $t('살구'), body: '#f6c7a2', second: '#fffaf2' }, { id: 'ink', name: $t('먹색'), body: '#ffffff', second: '#3a3436', seldom: true }],
      gradient: [{ id: 'lagoon', name: $t('석호'), body: '#e0f6ee', second: '#3e8a98' }, { id: 'dusk', name: $t('저녁'), body: '#9fb4d8', second: '#3e4a66' }, { id: 'aurora', name: $t('오로라'), body: '#9ff0c8', second: '#a585f0', seldom: true }],
    },
    legendary: [{ id: 'nebula', name: $t('별구름'), mat: 'nebula', effect: 'twinkle' }] },
  { id: 'stegosaurus', name: $t('스테고사우루스'), habitat: 'dino', model: 'stegosaurus', colors: { horn: '#a4692f', hoof: '#d8c28c', paint: { belly: '#b4a466' } },
    palette: {
      solid: [{ id: 'khaki', name: $t('카키'), body: '#9c8a4c' }, { id: 'olive', name: $t('올리브'), body: '#a8b46a', horn: '#f0a050' }, { id: 'sky', name: $t('하늘'), body: '#9fc8ec', horn: '#f39ac0', seldom: true }],
      twotone: [{ id: 'honey', name: $t('꿀'), body: '#e0c068', second: '#fbf2d8' }, { id: 'leaf', name: $t('잎새'), body: '#8cb870', second: '#f4f0d0' }, { id: 'mint', name: $t('민트'), body: '#7fd6c0', second: '#f4fffa', seldom: true }],
      spots: [{ id: 'sand', name: $t('모래'), body: '#f0dcb0', second: '#a87848' }, { id: 'moss', name: $t('이끼'), body: '#c0d890', second: '#5a8a50' }, { id: 'pink', name: $t('분홍'), body: '#fff0f4', second: '#ee86ae', seldom: true }],
      stripes: [{ id: 'lemon', name: $t('레몬'), body: '#fbe7a0', second: '#fffaf0' }, { id: 'sea', name: $t('바다'), body: '#7fb3e8', second: '#ffffff' }, { id: 'tiger', name: $t('호랑'), body: '#f0a848', second: '#3a2a22', seldom: true }],
      gradient: [{ id: 'sunset', name: $t('노을'), body: '#ffe066', second: '#ff7a59' }, { id: 'jungle', name: $t('정글'), body: '#d8f0a0', second: '#3e8a5a' }, { id: 'aurora', name: $t('오로라'), body: '#9ff0c8', second: '#a585f0', seldom: true }],
    },
    legendary: [{ id: 'lava', name: $t('용암 등판'), mat: 'lava', effect: 'sparks' }] },
  { id: 'ankylosaurus', name: $t('안킬로사우루스'), habitat: 'dino', model: 'ankylosaurus', colors: { accent: '#6f5a3c', horn: '#cdb88a', hoof: '#d6c49a' },
    palette: {
      solid: [{ id: 'clay', name: $t('흙빛'), body: '#8e7c56' }, { id: 'slate', name: $t('돌빛'), body: '#9ca4a8', accent: '#6a7276' }, { id: 'rose', name: $t('장미'), body: '#e09a9a', accent: '#a85a6a', seldom: true }],
      twotone: [{ id: 'sand', name: $t('모래'), body: '#b89878', second: '#f6ead4' }, { id: 'moss', name: $t('이끼'), body: '#8aa070', second: '#eef0d8' }, { id: 'sky', name: $t('하늘'), body: '#7fa8d8', second: '#ffffff', seldom: true }],
      spots: [{ id: 'pebble', name: $t('조약돌'), body: '#e6dccc', second: '#8a7a68' }, { id: 'honey', name: $t('꿀'), body: '#fff6e6', second: '#e0a858' }, { id: 'violet', name: $t('보라'), body: '#fbf6ff', second: '#a585f0', seldom: true }],
      stripes: [{ id: 'apricot', name: $t('살구'), body: '#f6c7a2', second: '#fffaf2' }, { id: 'mint', name: $t('민트'), body: '#a4dfca', second: '#ffffff' }, { id: 'ink', name: $t('먹색'), body: '#ffffff', second: '#3a3436', seldom: true }],
      gradient: [{ id: 'choco', name: $t('초코우유'), body: '#fff4e6', second: '#9a6444' }, { id: 'dusk', name: $t('저녁'), body: '#d8dce4', second: '#5a6278' }, { id: 'aurora', name: $t('오로라'), body: '#9ff0c8', second: '#a585f0', seldom: true }],
    },
    legendary: [{ id: 'malachite', name: $t('공작석 갑옷'), mat: 'malachite', effect: 'motes' }] },
  { id: 'tRex', name: $t('티라노사우루스'), habitat: 'dino', model: 'tRex', colors: { hoof: '#e4d6b0', nostril: '#f7f0de', paint: { belly: '#cfc796', mouth: '#3b2c26' } }, // 132 A: nostril = the eyes' glints
    palette: {
      solid: [{ id: 'olive', name: $t('올리브'), body: '#747a48' }, { id: 'orange', name: $t('주황'), body: '#e89060' }, { id: 'purple', name: $t('보라'), body: '#a585f0', seldom: true }],
      twotone: [{ id: 'orange', name: $t('주황'), body: '#e89060', second: '#fbeedc' }, { id: 'sky', name: $t('하늘'), body: '#86a8cc', second: '#f2f8ff' }, { id: 'pink', name: $t('분홍'), body: '#f4a6b8', second: '#fff4f6', seldom: true }],
      spots: [{ id: 'leopard', name: $t('얼룩'), body: '#f6d8a8', second: '#a8683a' }, { id: 'mint', name: $t('민트'), body: '#98e2c4', second: '#ffffff' }, { id: 'ladybug', name: $t('무당벌레'), body: '#e8483c', second: '#2a2226', seldom: true }],
      stripes: [{ id: 'tiger', name: $t('호랑'), body: '#ffb23e', second: '#3a2a22' }, { id: 'sea', name: $t('바다'), body: '#7fb3e8', second: '#ffffff' }, { id: 'candy', name: $t('사탕'), body: '#ffffff', second: '#e8483c', seldom: true }],
      gradient: [{ id: 'sunset', name: $t('노을'), body: '#ffd08a', second: '#c25c3a' }, { id: 'lime', name: $t('라임'), body: '#f0f8b0', second: '#5aa040' }, { id: 'aurora', name: $t('오로라'), body: '#9ff0c8', second: '#a585f0', seldom: true }],
    },
    legendary: [{ id: 'amberbone', name: $t('호박 속 뼈대'), mat: 'amberbone', effect: 'motes' }] },
  // 330 ②·331 (사용자 결정: 색 b): the pteranodon's slot (same place in the list, same 26 cells, same chances) under a new id; orange with
  // a cream crest, bill and claws first; the two partner colours proposed (330pa.md), the patterns' colours as the slot's before
  { id: 'parasaurolophus', name: $t('파라사우롤로푸스'), habitat: 'dino', model: 'parasaurolophus', colors: { accent: '#f8e8c2', hoof: '#f8e8c2', beak: '#f8e8c2', paint: { mouth: '#3b2c26' } },
    palette: {
      solid: [{ id: 'orange', name: $t('주황'), body: '#ee7a26' }, { id: 'navy', name: $t('남색'), body: '#3b5aa8' }, { id: 'grape', name: $t('포도'), body: '#8e5cc4', accent: '#f7c22e', seldom: true }],
      twotone: [{ id: 'sky', name: $t('하늘'), body: '#8fa8d0', second: '#f4f8ff' }, { id: 'coral', name: $t('산호'), body: '#e89080', second: '#fff4ee' }, { id: 'mint', name: $t('민트'), body: '#7fd6c0', second: '#f4fffa', seldom: true }],
      spots: [{ id: 'grey', name: $t('잿빛'), body: '#e4e6ec', second: '#6e737b' }, { id: 'sky', name: $t('하늘'), body: '#f4f9ff', second: '#86b8e0' }, { id: 'starry', name: $t('별밤'), body: '#3e5a7a', second: '#f6f0c8', seldom: true }],
      stripes: [{ id: 'lavender', name: $t('라벤더'), body: '#d2c4f0', second: '#ffffff' }, { id: 'lemon', name: $t('레몬'), body: '#fbe7a0', second: '#fffaf0' }, { id: 'ink', name: $t('먹색'), body: '#ffffff', second: '#3a3436', seldom: true }],
      gradient: [{ id: 'dawn', name: $t('새벽'), body: '#ffffff', second: '#f4a6b8' }, { id: 'sea', name: $t('바다'), body: '#eaf6ff', second: '#477cc6' }, { id: 'aurora', name: $t('오로라'), body: '#9ff0c8', second: '#a585f0', seldom: true }],
    },
    legendary: [{ id: 'sunstone', name: $t('햇살돌 날개'), mat: 'sunstone', effect: 'twinkle' }] },
];
// ?m89 (photos only; without it nothing here changes): trials not yet public. The 97~111 concept-sheet looks (Tier_fox_rex,
// Legends8: glass, lacquer, moon sheep, jade rabbit, 구미호 A·B) were dropped in 114 (user 2026-11-17); they are in git 598fc3a
export const M89 = false; // release build: the 89-4·90 trial looks stay off (89-2)
// 170 trial flag (photos only until the user OKs it): first 10 seconds, 애정 레벨, 「다음 할 일」 줄, day-2 legend egg·night notice·install prompt·attendance preview
export const F170 = true; // release build: 218-5f, 170 on the web too with RC200 (bundle 1)
// 182 ② trial flag (181 A tutorial, docs/tutorial.md): it runs on the 170 flow, so F170 above is on with it too; off in the release build
export const TUT181 = true; // the 181 tutorial on in both builds: Toss with 170 (182 ② Q6), the web for new saves only with F170 off (184 ③)
// 182 ④ trial flag (docs/concepts/custom-zone.md 13-1, 「나의 뜰」): the yard habitat, photos only; off in the release build (build-web.mjs).
// 194 0-6: on with ?s186 (?rc200) too, from the first day
export const YARD = S186; // release build: 194 0-6, the yard from the first day with RC200
// 184 ⑤ flag (?adi184, docs/ad-interstitial.md): the interstitial ad (src/toss.js, so Toss only). Off in every build (build-web.mjs ADI)
// until it opens with the 광고 제거 sale (Q6)
export const ADI184 = false; // release build: the 184 ⑤ interstitial stays off
// 230 C (inbox 230): the material swatches, two prop themes, the event mockup. Trial only (?x230), off in the release build
export const X230 = false; // release build: the 230 C trial stays off
// 238 E2 (묶음 3): the event (EVENTS LANTERN) behind ?fest until the user OKs it; on in the web build, off in the app and Toss builds (build-web.mjs FEST_ON = !APP; 402)
export const FEST = true; // release build: E-11 묶음 3, the festival on (its dates: the device clock, KST)
// 230 C1: the material swatches (expansion-230.md 16장), each a look given whole to makeFigure (rules.js FIGS lets these objects
// through, as MYTHIC152's). No SPECIES slot, no egg, no pool, no save: the trial page only. Korean names only (never shipped)
export const X230V = X230 ? [
] : [];
// 194-7 (docs/decor-redesign.md 5-3 ②⑤⑥, 7-2): the first theme's six pieces (숲속 오두막) in the yard; public since E-7 bundle 2 (405: ?th194 gone)
// 199 B-11 trial flag (?g190, docs/game-purpose.md 12장): 초원 시리즈 1탄, 교환 도장, 의뢰 1건, 물어오기·흔들어 보기 (game/series.js);
// in the release build only with RC250 (build-web.mjs G190)
export const G190 = true; // release build: E-7 bundle 2 (RC250), 시리즈 · 의뢰 on
// 236 B trial flag (?tut228, docs/design/tutorial-2.md: 이정표 줄 · 멈춤 시계 · 직접 누르기 · 이정표 판 · 새 기능 안내): rides on the 181
// tutorial (with the public flags ?tut181&rc200&d07; ?g190 too for the 시리즈 · 의뢰 · 교환 rows); in the release build only with RC250 (build-web.mjs T228)
export const TUT228 = true; // release build: E-7 bundle 2 (RC250), the tutorial 2nd version on
// 238 E1 trial flag (?h232, docs/design/heart-sink-232.md 4, 6): ♥ 쓸 곳, the yard's steps 7..9 (on the S186 ladder) and the
// 이어지는 조각 brushes bought a piece at a time (BRUSHES piece); in the release build only with RC250 (build-web.mjs H232)
export const H232 = true; // release build: E-7 bundle 2 (RC250), ♥ 쓸 곳 on (the ladder: YD247 below)
export const X235 = false; // release build: the 235 B trial stays off
export const TILT344 = true; // release build: 403 the 363 Q14 slope lean public (0.88.1)
// bigIds: measured 2026-11-20 (decorModel triangles over 8,000; the median prop 2,258; rails aside)
// the yard's steps 0..6 (5-1; 4..6 since 184 ④): open land cells [across x, along z], props / natives / animals at once; price: ♥
// for steps 1..6; step 6 is the whole first board (BOARD0, 36×58: the paint cap in rules.js tidyYard); big: the props over
// 8,000 triangles (measured in the browser, report 182y) at most this many together; level: the garden level it opens at, free
export const YARD_B = { price: [30, 60, 120, 200, 350, 500], cells: [[16, 16], [20, 20], [24, 24], [28, 28], [32, 36], [36, 46], [36, 58]],
  props: [40, 55, 70, 90, 110, 130, 150], nat: [20, 26, 32, 40, 48, 54, 60], animals: [4, 5, 6, 7, 8, 9, 10], big: 10,
  bigIds: ['waterwheel', 'snowslide', 'ev_slide', 'gym', 'picnic', 'slide', 'tower', 'ev_flakelamp'], level: 10, kit: [['bench', 1], ['tulips', 3], ['lantern', 1], ['fence', 1]], kitNat: [['tree', 2], ['bush', 3], ['rock', 1], ['wildflowers', 2]] };
// 194 0-6 (?s186, decor-redesign.md 5-1): opens the first day after the tutorial (rules.js unlockInfo), small (12 cells), the land's
// ladder to 36 cells and 80 props; the start kit the same
if (S186) Object.assign(YARD_B, { price: [15, 30, 60, 120, 200, 350], cells: [[12, 12], [16, 16], [20, 20], [24, 24], [28, 28], [32, 32], [36, 36]],
  props: [16, 28, 40, 52, 62, 72, 80], nat: [8, 12, 16, 20, 24, 28, 32], animals: [3, 4, 5, 6, 7, 7, 7], level: 0 });
// 238 E1 (?h232, heart-sink-232.md 6) 뜰 넓히기 7~9단: on to the whole board (36×58); props, nature and animals at once as at step 6
if (S186 && H232) { const Y = YARD_B; Y.price.push(500, 750, 1000); Y.cells.push([36, 44], [36, 51], [36, 58]); for (const k of ['props', 'nat', 'animals']) Y[k].push(...Array(3).fill(Y[k].at(-1))); }
// 247 A trial flag (?yd247, docs/design/yard-247.md): the yard starts at 28×28 (custom-zone 5-1 step 3's caps), four paid steps on
// to the whole board (prices: the sim in yard-247.md 1), a free camera over it, the land still to come shown; on the public ladder
// (S186) only; in the release build only with RC250 (build-web.mjs YD247)
export const YD247 = S186; // release build: E-7 bundle 2 (RC250), 나의 뜰 넓게 on (the S186 ladder only, as the flag)
// 254 A-4: 0.86.1's own steps 0..6 (the S186 ladder above), to tell what it keeps of the yard part (yard.js old861)
export const Y861 = { cells: YARD_B.cells.slice(0, 7), props: YARD_B.props.slice(0, 7), nat: YARD_B.nat.slice(0, 7), animals: YARD_B.animals.slice(0, 7) , gone: id => /^(ser_|req_|th_)/.test(id) }; // gone: props 0.86.1 does not have (its yardIn drops their rows): the series shelf, the 12 request gifts, the theme pieces (G190/TH194 off there)
if (YD247) Object.assign(YARD_B, { price: [250, 550, 850, 1150], cells: [[28, 28], [32, 36], [36, 44], [36, 51], [36, 58]],
  props: [90, 110, 130, 140, 150], nat: [40, 48, 54, 57, 60], animals: [7, 8, 9, 10, 10] });
// yard-247.md 2: the save keeps L on the old S186+h232 ladder (0..9). old: the old step a new one is saved as (the biggest whose land
// fits in it); from: the new step an old one opens as (the smallest whose land covers it); paid: ♥ paid for old steps 1..L, all told
// 251 C: 0.86.1 knows 0..6 only, so the save's `yard` carries at most 6 and `yard247` the step itself (yard.js saveOf, mergeNew): SCHEMA stays 16
export const Y247 = { old: [4, 5, 7, 8, 9], from: [0, 0, 0, 0, 0, 1, 2, 2, 3, 4], paid: [0, 15, 45, 105, 225, 425, 775, 1275, 2025, 3025] };
// 120 (public since 123): new slots for the rabbit and the sheep, looks made from code (materials.js 115); the old variants stay
// as they are. tier 'often' (inbox 120: 「흔함」 쪽 가중치). mono: one colour only (the shader paints it), so no colour list (check-eggs). 솜사탕 (candy115) and 뜨개 니트 (knit115) dropped: their looks are kept, no slot
// 125-A: 박하사탕·반딧불·뭉게구름 gone (user 11/17: only 밤하늘 stays): no egg hatches them, the codex shows one only to a player who has
// it and never counts it (rules: hatchPool, codexCells); the friends already hatched stay, the materials stay in materials.js
const add120 = (id, list) => (SPECIES.find(s => s.id === id).extra ??= []).push(...list.map(([v, rarity, name, gone]) => ({ id: v, rarity, tier: 'often', name, mono: true, ...gone && { gone } })));
add120('rabbit', [['mint115', 'heroic', $t('박하사탕'), true], ['firefly115', 'heroic', $t('반딧불'), true]]);
add120('sheep', [['cloud115', 'rare', $t('뭉게구름'), true], ['nightsky115', 'heroic', $t('밤하늘')]]);
// <sec263> 263 B → 267 B → 275 B trial flag (g190 + sec263; 0.87.1: public in the build, the cow; docs/design/secret-263.md): the series secret redone, one per series, a
// material only it wears, rolled only in crack() on a series cell's hatch (not a gift egg). 275 B 태엽 속 시크릿 (materials.js wind275):
// cow by default, pig the other candidate (both slots there, for the photos); any other value turns it off (267 B, 263 B review).
// 267's b2 · d gone (275: d 사용자 불합격). The whole block (flag, odds, slots) is left out of both builds (tools/build-web.mjs)
export const SEC263 = G190 ? 'cow' : ''; // release build: 0.87.1, the 스켈레톤 태엽 소 ⓑ (user OK 292) // 286 A③: pig off (the series-1 secret is the cow alone)
export const SEC263_P = 0.0075; // 267 B ②: a series cell's hatch turns into the secret at this (not in BALANCE: its odds stay as they are)
// series id -> { cells (the same as series.js SERIES, check-eggs compares), sec: 'species:variant' }; filled only with the flag
export const SEC263_CELLS = {};
export const secFor = (sp, v) => { for (const id in SEC263_CELLS) { const C = SEC263_CELLS[id]; if (C.cells.includes(sp + ':' + v)) { const [species, variant] = C.sec.split(':'); return { species, variant }; } } return null; };
// the candidate slots (new, gone: no egg hatches them, the codex shows one only to its owner; the published ones stay as they are).
// windup: walk.js runs it down and winds it back (275 B); 287 A: named by the user 스켈레톤 태엽 (the card: 스켈레톤 태엽 소)
if (SEC263) {
  // 286 A③ / 0.87.1: the cow alone (the pig candidate's slot gone from the code; w275 history)
  (SPECIES.find(s => s.id === 'cow').extra ??= []).push({ id: 'windcow275', rarity: 'heroic', tier: 'often', name: $t('스켈레톤 태엽'), mono: true, gone: true, sec: 'm1', windup: true });
  SEC263_CELLS.m1 = { cells: ['horse:spots', 'sheep:spots', 'rabbit:spots', 'pig:spots', 'cow:spots', 'chicken:spots', 'horse:stripes', 'rabbit:twotone', 'sheep:velvet', 'pig:jelly', 'cow:marble', 'chicken:quilling'],
    sec: 'cow:windcow275' };
}
// </sec263>
// 125-A: nothing behind ?m89 now: the arctic fox adult (104·110) went public above; 구미호 116·121 and the 117 dinosaurs dropped (user
// 11/17; files and looks kept: pilot89_gumiho*.glb, materials.js gumiho*)
if (M89) {
  // 125-B 티라노 pilots, public since 132 A as 안2 without teeth (tRex125_*). ?m89&trex=1 안1 | &trex=2 안2 with teeth (pilot89_trex125a|b);
  // &rexsize=<n> | &brachio=<n> to compare heights against the horse (public 1.05 / 1.60)
  const q = new URLSearchParams(location.search), v = { 1: 'a', 2: 'b' }[q.get('trex')], grow = (id, f) => { for (const st of ['adult', 'baby']) { const S = MODELS[id][st]; Object.assign(S, { s: S.s * f, sink: S.sink * f, r: S.r * f, seg: S.seg.map(x => x * f) }); } };
  if (q.get('brachio')) { const br = +q.get('brachio'); grow('brachiosaurus', br / SIZE.brachiosaurus); SIZE.brachiosaurus = br; }
  if (q.get('rexsize')) { const rs = +q.get('rexsize'); grow('tRex', rs / SIZE.tRex); SIZE.tRex = rs; }
  if (v) { const D = { a: { adult: { h: 2.268, r: 0.571, seg: [-1.877, 1.233], legs: { hip: 0.82, x: [0], z: 0.3 }, attach: { head: { p: [1.02, 2.27, 0], r: [0, 0, -0.1], s: 1.17 }, neck: { p: [0.64, 1.67, 0], r: [0, 0, -0.9], s: 1.25 }, back: { p: [-0.1, 1.84, 0], r: [0, 0, 0.05], s: 1.05 }, eye: { p: [1.16, 2.04, 0], r: [0, 0, 0], s: 1.22 } } },
      baby: { h: 2.112, r: 0.571, seg: [-1.625, 1.375], legs: { hip: 0.6, x: [0], z: 0.3 }, attach: { head: { p: [1.02, 2.11, 0], r: [0, 0, -0.1], s: 1.38 }, neck: { p: [0.57, 1.4, 0], r: [0, 0, -0.9], s: 1.25 }, back: { p: [-0.1, 1.61, 0], r: [0, 0, 0.05], s: 1.05 }, eye: { p: [1.18, 1.84, 0], r: [0, 0, 0], s: 1.44 } } } } }[v];
    Object.assign(MODELS.tRex, { files: { baby: `assets/models/pilot89_trex125${v}_baby.glb`, adult: `assets/models/pilot89_trex125${v}_adult.glb` }, ...D && { baby: sized('tRex', 'baby', D.baby), adult: sized('tRex', 'adult', D.adult) } }); }
  // 125-C 프테라노돈 네 발 (tools/bake-dino.mjs pteranodon 125): &ptera=<size> the new body at that height against the horse
  // (inbox: 0.75 / 0.90; public 0.45 on the old body); its wings walk as front legs (figure.js walk.fore)
  const pt = +q.get('ptera');
  if (pt > 0 && pt < 5) { SIZE.pteranodon = pt; const P = MODELS.pteranodon;
    Object.assign(P, { walk: { ...P.walk, fore: 0.3 }, files: { baby: 'assets/models/pilot89_dino125_pteranodon_baby.glb', adult: 'assets/models/pilot89_dino125_pteranodon_adult.glb' },
      baby: sized('pteranodon', 'baby', { h: 1.366, r: 0.32, seg: [-0.26, 0.54], legs: { hip: 0.32, x: [-0.22], z: 0.2 }, wing: [0.22, 0.76, 0.27], attach: { head: { p: [0.6, 1.29, 0], r: [0, 0, -0.1], s: 1.0 }, neck: { p: [0.42, 0.93, 0], r: [0, 0, -0.95], s: 1.1 }, back: { p: [-0.08, 0.93, 0], r: [0, 0, 0.08], s: 0.9 }, eye: { p: [0.7, 1.16, 0], r: [0, 0, 0], s: 1.0 } } }),
      adult: sized('pteranodon', 'adult', { h: 1.522, r: 0.329, seg: [-0.387, 0.67], legs: { hip: 0.42, x: [-0.28], z: 0.2 }, wing: [0.3, 0.86, 0.27], attach: { head: { p: [0.76, 1.39, 0], r: [0, 0, -0.1], s: 0.8 }, neck: { p: [0.54, 1.06, 0], r: [0, 0, -0.95], s: 1.0 }, back: { p: [-0.1, 1.02, 0], r: [0, 0, 0.1], s: 0.9 }, eye: { p: [0.86, 1.27, 0], r: [0, 0, 0], s: 0.7 } } }) }); }
}
if (M89) {
  // 125-D 구미호 (pilot): two new arctic fox legendary slots on one legend file (tools/bake-pilot89.mjs gumiho125; materials.js
  // 125-D): 안1 gumiho125a (red cord and gold bell on the three outer tails), 안2 gumiho125b (none). &g121: 121 again in their
  // place, for the comparison photos only
  // 132-B 구미호 3차: &g132=w|n in their place (nine tails from one root, fanned 150 / 110 deg; tools/bake-pilot89.mjs gumiho132)
  // 137-C 구미호 4차: &g132=4 (nine round tails apart in 3D; bake-pilot89.mjs gumiho137)
  const G121 = /[?&]g121\b/.test(location.search), G132 = location.search.match(/[?&]g132=([wn4])/)?.[1], g = G132 && (G132 === '4' ? 'gumiho137' : 'gumiho132' + G132), f = g || (G121 ? 'gumiho121' : 'gumiho125');
  MODELS.arcticFox.legend = { baby: `assets/models/pilot89_${f}_baby.glb`, adult: `assets/models/pilot89_${f}_adult.glb` };
  SPECIES.find(s => s.id === 'arcticFox').legendary.push(...g ? [{ id: g, name: $t('신수 구미호'), mat: g }]
    : G121 ? [{ id: 'gumiho121', name: $t('신수 구미호'), mat: 'gumiho121' }]
    : [{ id: 'gumiho125a', name: $t('신수 구미호'), mat: 'gumiho125a' }, { id: 'gumiho125b', name: $t('신수 구미호') + ' 2', mat: 'gumiho125b' }]);
}
// 128 전설 2번째 (?m89 시범): the meadow's second legendary set, a new slot after the first (tiers.md: only the parts the
// animal has change, nothing added). Looks: materials.js 128; seeds / leaves / butterflies: figure.js FX (colours as parameters,
// for the 2nd / 3rd sets). check-eggs pushes the same entries to test the 69-1 guard with two slots.
export const LEGEND128 = {
  horse: { id: 'carousel', name: $t('회전목마 말'), mat: 'carousel128', effect: 'twinkle' },
  sheep: { id: 'dandelion', name: $t('민들레 홀씨 양'), mat: 'dandelion128', effect: 'seeds' },
  rabbit: { id: 'sakura', name: $t('벚꽃 토끼'), mat: 'sakura128', effect: 'petals' },
  pig: { id: 'topiary', name: $t('토피어리 돼지'), mat: 'topiary128', effect: 'leaves' },
  cow: { id: 'flowercow', name: $t('꽃밭 얼룩소'), mat: 'flowercow128', effect: 'butterflies' },
  chicken: { id: 'vane', name: $t('풍향계 닭'), mat: 'vane128', effect: 'sparks' },
};
// inbox 131 (user 11/17 13:01): only the vane chicken stays (?m89). The carousel horse is kept as the base of a later 신수 unicorn;
// the pig, sheep, rabbit and cow are dropped. All six stay in this table and in materials.js (kept, and check-eggs' 69-1 test).
for (const sp of ['chicken']) SPECIES.find(s => s.id === sp).legendary.push(LEGEND128[sp]); // 144 A: public (user OK 11/18 01:14)
// 134 A 전설 2번째 다시 (?m89 시범; user 11/17 13:11): the whole body turns into another thing, its colours far from the animal's
// own and from its first legendary. With the vane chicken (above) the meadow's second set. Looks: materials.js 134
export const LEGEND134 = {
  horse: { id: 'sancai', name: $t('삼채 도자 말'), mat: 'sancai134', effect: 'twinkle' },
  sheep: { id: 'hydrangea', name: $t('수국 양'), mat: 'hydrangea134', effect: 'florets' },
  rabbit: { id: 'saekdong', name: $t('색동 토끼'), mat: 'saekdong134', effect: 'confetti' },
  pig: { id: 'watermelon', name: $t('수박 돼지'), mat: 'watermelon134', effect: 'drops' },
  cow: { id: 'berrycow', name: $t('딸기우유 소'), mat: 'berrycow134', effect: 'puffs' },
};
// 139 (user 11/17 20:15): these five dropped, only the vane chicken (LEGEND128) stays; the table and the looks kept, not pushed
// if (M89) for (const [sp, L] of Object.entries(LEGEND134)) SPECIES.find(s => s.id === sp).legendary.push(L);
// 141 B 전설 2번째 「빛 재질」 (?m89 시범; inbox 141 B): the first legendaries' language (clear, lit from inside, gem, gold, sparkle),
// no painted pattern, colour and material apart from each one's first. With the vane chicken the meadow's second set. Looks: materials.js 141
export const LEGEND141 = {
  horse: { id: 'crystalglass', name: $t('수정 유리 말'), mat: 'crystal145', effect: 'clearglints', gone: true }, // 150 (user 11/18 「저게 전설이냐」): out of the eggs, kept (gone, 125-A) for who has it; 145 A: clear cut crystal (144 B crystal144, 141 crystal141 + twinkle)
  sheep: { id: 'kintsugi', name: $t('금 이음 양'), mat: 'kintsugi141', effect: 'goldsparks' },
  rabbit: { id: 'rubygem', name: $t('루비 토끼'), mat: 'ruby141', effect: 'twinkle' },
  pig: { id: 'piggybank', name: $t('유리 저금통 돼지'), mat: 'piggy141', effect: 'coins' },
  cow: { id: 'lapis', name: $t('청금석 소'), mat: 'lapis141', effect: 'twinkle' },
};
for (const [sp, L] of Object.entries(LEGEND141)) SPECIES.find(s => s.id === sp).legendary.push(L); // 144 A: public; 149: the crystal horse (145 A) too
// 152 A 말 전설 2번째 (?m89 시범; inbox 152 A, 153 A 다시): polished dark slate stone with big plates flashing blue / teal / gold /
// orange as the angle turns (materials.js 152). Appended last; late (153 A): visit.js VL puts it after the 150 wave looks, as LEGEND151
export const LEGEND152 = { id: 'labradorite', name: $t('래브라도라이트 말'), mat: 'labradorite152', effect: 'twinkle', late: 152 };
// 157 A 말 전설 3번째 무지개 티타늄 (160 A 공개; materials.js 157 A): a new slot after the labradorite (kept as it is); late: last in VL
export const LEGEND157 = { id: 'titanium', name: $t('무지개 티타늄 말'), mat: 'titanium157', effect: 'twinkle', late: 157 };
SPECIES.find(s => s.id === 'horse').legendary.push(LEGEND157); // 160 A: public (user OK 11/19)
if (M89) SPECIES.find(s => s.id === 'horse').legendary.push(LEGEND152); // 160 A: kept (catalog-candidates.md), still ?m89; after the titanium so its link number stays
// 151 연못 전설 2번째 (160 A 공개; inbox 151): black pearl, cut emerald set in gold, gold leaf in resin, obsidian, neon glass, moonstone
// (materials.js 151). Appended last; late: visit.js VL puts them after the 150 wave looks, so every link number made before stays
export const LEGEND151 = {
  duck: { id: 'blackpearl', name: $t('흑진주 오리'), mat: 'blackpearl151', effect: 'twinkle', late: 151 },
  turtle: { id: 'emerald', name: $t('에메랄드 등껍질 거북'), mat: 'emerald151', effect: 'twinkle', late: 151 },
  otter: { id: 'goldresin', name: $t('금박 레진 수달'), mat: 'resin151', effect: 'bubbles', late: 151 },
  swan: { id: 'obsidian', name: $t('흑요석 백조'), mat: 'obsidian151', effect: 'silversparks', late: 151 },
  flamingo: { id: 'neon', name: $t('네온 플라밍고'), mat: 'neon151', effect: 'twinkle', late: 151 },
  capybara: { id: 'moonstone', name: $t('문스톤 카피바라'), mat: 'moonstone151', effect: 'clearglints', late: 151 }, // 155 B2: six small glints, not the moondust's forty dots
};
for (const [sp, L] of Object.entries(LEGEND151)) SPECIES.find(s => s.id === sp).legendary.push(L); // 160 A: public (user OK 11/19)
// 163 D 설원 전설 2번째 ① (?m89 시범; inbox 163 D): platinum, bronze statue (materials.js 163 D) on the snow bodies as they are.
// Appended last; late: visit.js VL puts them after every look made before, so old link numbers stay
export const LEGEND163 = {
  polarBear: { id: 'platinum', name: $t('백금 북극곰'), mat: 'plat183b', effect: 'clearglints', late: 163 }, // 184: 183 B's look 2 (engraved fur); look 1 gone
  reindeer: { id: 'bronze', name: $t('청동 조각상 순록'), mat: 'bronze183b', effect: 'goldglints', late: 163 }, // 184: 183 B's look 2 (cut bronze)
  penguin: { id: 'obsidian', name: $t('흑요석 은테 펭귄'), mat: 'obsidian163', effect: 'silversparks', late: 163 }, // 163 D ②
  seal: { id: 'blackopal', name: $t('블랙 오팔 물범'), mat: 'blackopal163', effect: 'twinkle', late: 163 },
  arcticFox: { id: 'rosequartz', name: $t('로즈쿼츠 여우'), mat: 'rosequartz163', effect: 'roseglints', late: 163 }, // 163 D ③
  snowyOwl: { id: 'filigree', name: $t('은 세공 올빼미'), mat: 'filigree163', effect: 'fireflies', late: 163 },
};
// 172 A: the penguin, seal, fox and owl public (user OK 11/19); the polar bear and the reindeer again (171 B, 172 B), still ?m89
export const HOLD163 = ['polarBear', 'reindeer'];
for (const [sp, L] of Object.entries(LEGEND163)) if (!HOLD163.includes(sp)) SPECIES.find(s => s.id === sp).legendary.push(L); // 192 A: the platinum bear and bronze reindeer kept (materials.js, the 183 files) but not shown, ?m89 too
// 184: 176 B's own platinum bear body (pilot89_polarbear176_*.glb, tools/bake-polarbear176.mjs) deleted (kept in git efe7235): the
// platinum is engraved into the polar bear's own body
// 152 C 백록 (160 A 공개): the white deer of Halla, on the reindeer's own legend files (tools/bake-baengnok152.mjs: slimmer, a big
// smooth antler, a silver cord and bell) in white porcelain, frost flowers at its feet (materials.js 152 C). 158: no longer a reindeer
// legendary slot: the 신수 백록 (MYTHIC152 fig) wears it
MODELS.reindeer.legend = { adult: 'assets/models/baengnok152_adult.glb', baby: 'assets/models/baengnok152_baby.glb' }; // 160 A: public (the pilot89 files renamed) // 156 C: the calf's own file too
// 183 B (?m89): the bronze reindeer's own bodies (tools/bake-reindeer183.mjs: slim knee-jointed legs, a big sweeping antler, no ruff
// or collar; hollows and worn ends baked in), a second file for each stage (figure.js loads a list); materials.js bronze183b puts them on
// 218-5f: 백야 순록 in bundle 1 (RC200): its own flag, not all of ?m89 (?wn198 or ?rc200; build-web sets it to RC200). The 183 B and
// 202 C files renamed out of pilot89_ (bytes as they were; build-web leaves them out unless RC200; written out whole: build-web finds the files it copies by their literal paths)
export const WN198 = true; // release build: 218-5f, 백야 순록 with RC200 (bundle 1)
if (M89 || WN198) for (const st of ['adult', 'baby']) MODELS.reindeer.legend[st] = [MODELS.reindeer.legend[st], { adult: 'assets/models/reindeer183_adult.glb', baby: 'assets/models/reindeer183_baby.glb' }[st]];
// 192 A 「전설」 기준으로 다시 (?m89 시범; ?m89&leg192=a|b shows one pair): the polar bear and the reindeer, each two concepts on their
// own bodies (the bear's public body, 183 B's reindeer body and legs), nothing added: materials.js 192 A. The 상고대 antler is its own
// file (tools/bake-reindeer192.mjs: a winter branch); the 등불 one is 183 B's antler. Appended last (late), old link numbers stay
export const LEG192 = ''; // release build: the 192 A trial pick stays off (M89 off too)
export const LEGEND192 = {
  polarBear: [{ id: 'iceberg', name: $t('빙산 곰'), mat: 'iceberg192', effect: 'clearglints', late: 192 }, { id: 'polarnight', name: $t('극야 곰'), mat: 'polarnight192', effect: 'silversparks', late: 192 }],
  reindeer: [{ id: 'rime', name: $t('상고대 순록'), mat: 'rime192', effect: 'clearglints', late: 192 }, { id: 'amberlamp', name: $t('등불 순록'), mat: 'amberlamp192', effect: 'goldglints', late: 192 }],
};
// 198 C: the two reindeer kept (materials.js rime192, amberlamp192; the 192 antler file and its bake) but not shown, ?m89 too (as HOLD163)
export const HOLD192 = ['reindeer'];
if (M89) for (const [sp, L] of Object.entries(LEGEND192)) if (!HOLD192.includes(sp)) L.forEach((v, i) => (!LEG192 || 'ab'[i] === LEG192) && SPECIES.find(s => s.id === sp).legendary.push(v));
if (M89 && !HOLD192.includes('reindeer')) for (const st of ['adult', 'baby']) MODELS.reindeer.legend[st].push(`assets/models/pilot89_reindeer192_${st}.glb`); // 상고대's winter branch: back with it
// 202 A 공개 (user OK 11/21, was 201 A's trial flag): the 극야 곰 alone (materials.js polarnight192), for everyone; the other three
// 192 A looks stay under ?m89. late 192: appended last, old link numbers stay
{ const L = SPECIES.find(s => s.id === 'polarBear').legendary; if (!L.includes(LEGEND192.polarBear[1])) L.push(LEGEND192.polarBear[1]); }
// 198 C 순록 둘 다 다시 (?m89 시범): 백야 순록 and 2안 차로아이트 순록 on 183 B's body, legs and antler as they are (its file above),
// only their look (materials.js 198 C). Appended last (late), old link numbers stay
export const LEGEND198 = {
  reindeer: [{ id: 'whitenight', name: $t('백야 순록'), mat: 'whitenight198', effect: 'skyglints', late: 198 }, { id: 'charoite', name: $t('차로아이트 순록'), mat: 'charoite198', effect: 'lilacglints', late: 198 }],
};
// 201 B: 차로아이트 is 「재질 + 무늬」 (tiers.md: 영웅), not a legendary: kept as a hero candidate (its look stays in materials.js)
// but not shown, ?m89 too (as HOLD192). The reindeer's nose #4a4034 on every brown-nosed variant (the species' #5a4034 read reddish
// beside a pale body, 198c.md): the commons and 겨울 등불 (its look's finish, materials.js lantern201) under ?m89 only, public as it is
export const HOLD198 = ['charoite'];
if (M89 || WN198) for (const [sp, L] of Object.entries(LEGEND198)) SPECIES.find(s => s.id === sp).legendary.push(...L.filter(v => !HOLD198.includes(v.id)));
if (M89) { SPECIES.find(s => s.id === 'reindeer').colors.beak = '#4a4034'; MODELS.reindeer.m89 = { lantern: 'lantern201' }; }
// 202 C: 백야's own antler (tools/bake-reindeer202.mjs: thicker, longer tines, one more forward; only whitenight198 wears r202horn)
if (M89 || WN198) for (const st of ['adult', 'baby']) MODELS.reindeer.legend[st].push({ adult: 'assets/models/reindeer202_adult.glb', baby: 'assets/models/reindeer202_baby.glb' }[st]);
// 163 A 공룡 방향 다시 (?m89 시범; tools/bake-dino163.mjs, from 161 A's crisp horns, plates, spikes, toes and claws): the
// triceratops and stegosaurus as toys: the head 1.35x / 1.38x on a shorter neck, the body 0.85x as long and rounder (shoulders and
// hips up a little, the waist in), short thick legs thinning to the ankle on wide three-toed feet, the beak one shape with the face
// (ivory on all five commons' looks, materials.js dino163 / twotone163 ...: faded in by fade, figure.js _fade); the frill tilted back more (165 A:
// no cheek point); the stegosaurus' tail spikes their own 'spike' mesh (paint.spike: the commons ivory; every other look the plates' horn).
// The legendaries' crystals on these frills / plates (their own gem files). The 'mouth' mesh is the dark nostrils (the shared and
// other looks have no 'mouth': theirs is the body's material, as the T. rex's nostrils)
const PT323 = null; // 323/324 trial, 327 ① 보관(HOLD): the pteranodon is dropped; its two new bodies' files and code kept, seen only with ?m89&hold=ptA | ?m89&hold=ptB (off in the build; 330 ②: then the parasaurolophus' slot wears MODELS.pteranodon)
// 327 ② trial, 331 (사용자 결정: b): the parasaurolophus' two colour takes. b (orange, cream crest and bill) is the species' own first
// colour now; a (deep teal, yellow crest and bill) is kept behind the flag's a only (photos; off in the build)
const PA327 = null;
// 323 ① / 324: its whole body again, two takes (tools/bake-dino163.mjs ptera323): A sky blue, the folded wings a coral cape; B sand,
// sitting up, terracotta wings. Its first colour and its accent (crest, membrane: materials.js memb163 membAccent) for these photos only
const PT323D = PT323 && { A: { body: '#56b0e8', accent: '#f4705a',
    adult: { h: 1.533, r: 0.281, seg: [-0.346, 1.177], legs: { hip: 0.25, x: [-0.22], z: 0.17 }, wing: [0.16, 0.5, 0.21], fade: { o: [0.935, 1.027, 0], n: [0.984, -0.177, 0], w: 0.055 }, attach: { head: { p: [0.538, 1.325, 0], r: [0, 0, -0.1], s: 1 }, neck: { p: [0.3, 0.84, 0], r: [0, 0, -0.63], s: 0.95 }, back: { p: [-0.1, 0.698, 0], r: [0, 0, 0.3], s: 0.8 }, eye: { p: [0.635, 1.16, 0], r: [0, 0, 0], s: 0.9 } } },
    baby: { h: 1.248, r: 0.236, seg: [-0.321, 0.758], legs: { hip: 0.21, x: [-0.1848], z: 0.1428 }, wing: [0.1344, 0.42, 0.1764], fade: { o: [0.748, 0.87, 0], n: [0.984, -0.177, 0], w: 0.046 }, attach: { head: { p: [0.451, 1.157, 0], r: [0, 0, -0.1], s: 1.15 }, neck: { p: [0.252, 0.7056, 0], r: [0, 0, -0.63], s: 0.85 }, back: { p: [-0.08, 0.588, 0], r: [0, 0, 0.3], s: 0.72 }, eye: { p: [0.555, 0.971, 0], r: [0, 0, 0], s: 1.15 } } } },
  B: { body: '#e0ae62', accent: '#c8553a',
    adult: { h: 1.663, r: 0.322, seg: [-0.237, 0.996], legs: { hip: 0.2, x: [-0.02], z: 0.23 }, wing: [0.12, 0.55, 0.22], fade: { o: [0.795, 1.157, 0], n: [0.984, -0.177, 0], w: 0.055 }, attach: { head: { p: [0.398, 1.455, 0], r: [0, 0, -0.1], s: 1 }, neck: { p: [0.14, 0.9, 0], r: [0, 0, -0.63], s: 0.95 }, back: { p: [-0.1, 0.798, 0], r: [0, 0, 0.3], s: 0.8 }, eye: { p: [0.495, 1.29, 0], r: [0, 0, 0], s: 0.9 } } },
    baby: { h: 1.357, r: 0.271, seg: [-0.188, 0.605], legs: { hip: 0.168, x: [-0.0168], z: 0.1932 }, wing: [0.1008, 0.462, 0.1848], fade: { o: [0.63, 0.979, 0], n: [0.984, -0.177, 0], w: 0.046 }, attach: { head: { p: [0.333, 1.266, 0], r: [0, 0, -0.1], s: 1.15 }, neck: { p: [0.1176, 0.756, 0], r: [0, 0, -0.63], s: 0.85 }, back: { p: [-0.08, 0.674, 0], r: [0, 0, 0.3], s: 0.72 }, eye: { p: [0.437, 1.081, 0], r: [0, 0, 0], s: 1.15 } } } } }[PT323];
if (M89) {
  const f = (id, st) => `assets/models/pilot89_dino163_${id === 'pteranodon' && PT323 ? id + '_' + PT323 : id}_${st}.glb`, D = {
    triceratops: {
      adult: { h: 2.734, r: 1.104, seg: [-0.527, 1.026], legs: { hip: 0.56, x: [0.46, -0.48], z: 0.34 }, fade: { o: [1.944, 0.978, 0], n: [0.989, -0.148, 0], w: 0.068 }, attach: { head: { p: [1.211, 1.753, 0], r: [0, 0, -0.1], s: 1.3 }, neck: { p: [0.8, 1.18, 0], r: [0, 0, -1], s: 1.5 }, back: { p: [-0.15, 1.762, 0], r: [0, 0, 0], s: 1.2 }, eye: { p: [1.45, 1.407, 0], r: [0, 0, 0], s: 1.2 } } },
      baby: { h: 2.093, r: 0.793, seg: [-0.499, 0.947], legs: { hip: 0.38, x: [0.32, -0.36], z: 0.3 }, fade: { o: [1.554, 0.806, 0], n: [0.989, -0.148, 0], w: 0.056 }, attach: { head: { p: [0.9, 1.525, 0], r: [0, 0, -0.1], s: 1.4 }, neck: { p: [0.64, 0.93, 0], r: [0, 0, -1], s: 1.32 }, back: { p: [-0.1, 1.438, 0], r: [0, 0, 0], s: 1 }, eye: { p: [1.17, 1.14, 0], r: [0, 0, 0], s: 1.35 } } } },
    stegosaurus: {
      adult: { h: 1.898, r: 0.642, seg: [-1.116, 1.047], legs: { hip: 0.54, x: [0.42, -0.44], z: 0.33 }, fade: { o: [1.52, 0.791, 0], n: [0.981, -0.196, 0], w: 0.055 }, attach: { head: { p: [0.993, 1.244, 0], r: [0, 0, -0.1], s: 1.05 }, neck: { p: [0.72, 0.96, 0], r: [0, 0, -1.3], s: 1.2 }, back: { p: [-0.1, 1.808, 0], r: [0, 0, 0], s: 1.15 }, eye: { p: [1.161, 0.987, 0], r: [0, 0, 0], s: 1 } } },
      baby: { h: 1.539, r: 0.574, seg: [-0.757, 0.948], legs: { hip: 0.38, x: [0.3, -0.32], z: 0.29 }, fade: { o: [1.339, 0.738, 0], n: [0.981, -0.196, 0], w: 0.052 }, attach: { head: { p: [0.816, 1.32, 0], r: [0, 0, -0.1], s: 1.25 }, neck: { p: [0.58, 0.82, 0], r: [0, 0, -1.3], s: 1.1 }, back: { p: [-0.1, 1.482, 0], r: [0, 0, 0], s: 0.95 }, eye: { p: [1.046, 0.97, 0], r: [0, 0, 0], s: 1.2 } } } },
    // 165 A (inbox 161 ②): the ankylosaurus and the pteranodon on the same rules (their crisp studs, spikes, cheek horns, crest
    // baked into the body's accent; the club its own horn mesh); no gem files: their legendaries (malachite, sunstone) are looks only
    ankylosaurus: {
      adult: { h: 1.519, r: 0.802, seg: [-0.701, 0.75], legs: { hip: 0.46, x: [0.39, -0.44], z: 0.38 }, fade: { o: [1.389, 0.785, 0], n: [0.876, -0.482, 0], w: 0.054 }, attach: { head: { p: [0.984, 1.244, 0], r: [0, 0, -0.1], s: 1.1 }, neck: { p: [0.64, 0.94, 0], r: [0, 0, -1.3], s: 1.3 }, back: { p: [-0.1, 1.408, 0], r: [0, 0, 0], s: 1.3 }, eye: { p: [1.158, 1.032, 0], r: [0, 0, 0], s: 1.2 } } },
      baby: { h: 1.273, r: 0.677, seg: [-0.482, 0.653], legs: { hip: 0.34, x: [0.29, -0.32], z: 0.32 }, fade: { o: [1.182, 0.725, 0], n: [0.876, -0.482, 0], w: 0.05 }, attach: { head: { p: [0.82, 1.2, 0], r: [0, 0, -0.1], s: 1.2 }, neck: { p: [0.5, 0.8, 0], r: [0, 0, -1.3], s: 1.15 }, back: { p: [-0.1, 1.172, 0], r: [0, 0, 0], s: 1.05 }, eye: { p: [0.995, 0.95, 0], r: [0, 0, 0], s: 1.3 } } } },
    // the pteranodon at 0.75 (inbox 161 ②; public 0.45). 176 (the chat on 171 A's upright one: a penguin): on all fours again, a
    // front-high 「A」 from the side (the folded wing's wrist above the shoulder, its hand on the ground in front, the wing finger
    // and the membrane back down to the hind ankle), the hind legs short (body's colour, dark claws: public legMat 'hoof' all
    // brown); the wings step as front legs (walk.fore) and lying fold down to half their height (walk.lie [angle, squash]: the
    // body comes down, the hands and the membrane stay above the ground); the membrane a tone darker (materials.js memb163); the
    // beak its own mesh (the commons' ivory fade, the sunstone's gold). ?m89&ptera=<size> keeps 125-C's body for its comparison instead
    ...!(p => p > 0 && p < 5)(+new URLSearchParams(location.search).get('ptera')) && { pteranodon: { // as the 125-C block above
      adult: { h: 1.349, r: 0.232, seg: [-0.285, 1.186], legs: { hip: 0.24, x: [-0.2], z: 0.15 }, wing: [0.12, 0.62, 0.2], fade: { o: [0.895, 0.997, 0], n: [0.984, -0.177, 0], w: 0.055 }, attach: { head: { p: [0.498, 1.295, 0], r: [0, 0, -0.1], s: 1 }, neck: { p: [0.27, 0.8, 0], r: [0, 0, -0.63], s: 0.95 }, back: { p: [-0.1, 0.656, 0], r: [0, 0, 0.3], s: 0.8 }, eye: { p: [0.595, 1.13, 0], r: [0, 0, 0], s: 0.9 } } },
      baby: { h: 1.131, r: 0.229, seg: [-0.185, 0.731], legs: { hip: 0.2, x: [-0.17], z: 0.13 }, wing: [0.1008, 0.5208, 0.168], fade: { o: [0.714, 0.844, 0], n: [0.984, -0.177, 0], w: 0.046 }, attach: { head: { p: [0.417, 1.131, 0], r: [0, 0, -0.1], s: 1.15 }, neck: { p: [0.23, 0.67, 0], r: [0, 0, -0.63], s: 0.85 }, back: { p: [-0.08, 0.554, 0], r: [0, 0, 0.3], s: 0.72 }, eye: { p: [0.521, 0.946, 0], r: [0, 0, 0], s: 1.15 } } } } },
    // 165 A2 (inbox 161 ③): the brachiosaurus (its nasal bump, nostrils, a neck thinning to the head, toed feet; no beak: its fade
    // plane far in front, _fade 0) and the T. rex (125 c's head 1.3x, baby 1.25x (hs 1.3 / 1.48), no mouth line, no brows, no teeth; its rex125 look, stripes and
    // glints kept; the amber legendary's bones refitted). ?m89&trex=1|2 keeps 125-B's pilots for that comparison instead
    brachiosaurus: {
      adult: { h: 3.493, r: 0.657, seg: [-1.395, 1.178], legs: { hip: 0.76, x: [0.42, -0.44], z: 0.32 }, fade: { o: [9, 0, 0], n: [1, 0, 0], w: 0.01 }, attach: { head: { p: [1.242, 3.426, 0], r: [0, 0, -0.1], s: 0.97 }, neck: { p: [0.87, 2.3, 0], r: [0, 0, -0.35], s: 1.1 }, back: { p: [0, 1.894, 0], r: [0, 0, 0], s: 1.2 }, eye: { p: [1.401, 3.141, 0], r: [0, 0, 0], s: 1.05 } } },
      baby: { h: 2.618, r: 0.576, seg: [-0.928, 0.986], legs: { hip: 0.5, x: [0.32, -0.34], z: 0.29 }, fade: { o: [9, 0, 0], n: [1, 0, 0], w: 0.01 }, attach: { head: { p: [0.94, 2.565, 0], r: [0, 0, -0.1], s: 1.15 }, neck: { p: [0.66, 1.6, 0], r: [0, 0, -0.4], s: 1.12 }, back: { p: [0, 1.406, 0], r: [0, 0, 0], s: 1 }, eye: { p: [1.124, 2.237, 0], r: [0, 0, 0], s: 1.2 } } } },
    ...!['1', '2'].includes(new URLSearchParams(location.search).get('trex')) && { tRex: {
      adult: { h: 2.208, r: 0.55, seg: [-1.708, 1.43], legs: { hip: 0.7, x: [0], z: 0.3 }, attach: { head: { p: [0.92, 2.21, 0], r: [0, 0, -0.1], s: 1.43 }, neck: { p: [0.452, 1.508, 0], r: [0, 0, -0.9], s: 1.25 }, back: { p: [-0.1, 1.702, 0], r: [0, 0, 0.05], s: 1.05 }, eye: { p: [1.089, 1.965, 0], r: [0, 0, 0], s: 1.495 } } },
      baby: { h: 2.077, r: 0.55, seg: [-1.473, 1.52], legs: { hip: 0.5, x: [0], z: 0.3 }, attach: { head: { p: [0.86, 2.064, 0], r: [0, 0, -0.1], s: 1.628 }, neck: { p: [0.327, 1.265, 0], r: [0, 0, -0.9], s: 1.25 }, back: { p: [-0.1, 1.492, 0], r: [0, 0, 0.05], s: 1.05 }, eye: { p: [1.049, 1.78, 0], r: [0, 0, 0], s: 1.702 } } } } } };
  D.parasaurolophus = PA330; // 330 ②: the jungle's sixth
  const pa = SPECIES.find(s => s.id === 'parasaurolophus');
  if (PT323D && D.pteranodon) { D.pteranodon = PT323D; SIZE.parasaurolophus = 0.75; pa.palette.solid[0] = { ...pa.palette.solid[0], body: PT323D.body }; // the archive: the slot wears the pteranodon
    Object.assign(pa, { model: 'pteranodon', name: $t('프테라노돈'), fit: { wings: { r: [0, 0, 0.15], p: [0.06, 0.1, 0] } }, colors: { accent: PT323D.accent, membAccent: true, hoof: '#7a6450', beak: '#dcc48e' } }); }
  else if (PA327 === 'a') { Object.assign(pa.palette.solid[0], { body: '#16857f', accent: '#f7c22e' }); Object.assign(pa.colors, { beak: '#f7d874', hoof: '#f4e6bd' }); } // 327 ② a, kept
  for (const [id, S] of Object.entries(D)) {
    const gems = id === 'triceratops' || id === 'stegosaurus', P = MODELS[id];
    if (id === 'pteranodon') { SIZE.pteranodon = 0.75; P.walk = { ...P.walk, fore: 0.25, lie: [0, 0.5], spread: 0.1 }; delete P.legMat; }
    Object.assign(P, { files: { baby: f(id, 'baby'), adult: f(id, 'adult') }, paints: id === 'tRex' ? ['belly', 'mouth', 'stripe'] : id === 'stegosaurus' || id === 'brachiosaurus' ? ['belly', 'mouth'] : id === 'pteranodon' ? [] : ['mouth'],
      m89: id === 'tRex' ? { solid: 'rex125' } : { solid: id === 'brachiosaurus' ? 'dino163b' : 'dino163', twotone: 'twotone163', spots: 'spots163', stripes: 'stripes163', gradient: 'gradient163' }, baby: sized(id, 'baby', S.baby), adult: sized(id, 'adult', S.adult),
      ...gems && { legend: { baby: f(id, 'gems_baby'), adult: f(id, 'gems_adult') } }, ...id === 'tRex' && { legend: { baby: f(id, 'bones_baby'), adult: f(id, 'bones_adult') } } }); // the legendaries' crystals on this pilot's frill / plates; the T. rex's amber bones
    const c = SPECIES.find(s => s.model === id)?.colors; if (c) c.paint = { ...c.paint, ...id !== 'pteranodon' && { mouth: '#3b2c26' }, ...id === 'stegosaurus' && { spike: c.hoof } }; if (c && (id === 'triceratops' || id === 'stegosaurus')) { c.beakTone = 1; SPECIES.find(s => s.model === id).palette.stripes.find(x => x.id === 'tiger').beakTone = 0.5; } // 334 ②: the tiger slot's beak as deep as the others' read // 332: its beak's colour from the body's (materials.js beak163) // (330 ②: no species wears the pteranodon but in the archive) // the stegosaurus' belly kept: its other looks paint it as public, dino163 gives it the body's material
  }
}
// 127 새 공유 재질 11개 (?m89 시범; looks: materials.js 127). wave: the release each goes out in. The public game has those with wave
// <= WAVE127 (0: none yet); ?m89 has them all. Each goes after the last shared look of its rarity (the codex's order)
export const WAVE127 = 3; // 150 (user OK 11/18): all 11 public
const c3 = (a, b, c) => [a, b, { ...c, seldom: true }];
export const SHARED127 = [
  { id: 'wood', rarity: 'rare', tier: 'normal', wave: 1, name: $t('원목'), colors: c3(
    { id: 'maple', name: $t('메이플'), body: '#e8c48e', grain: '#b8834a' }, { id: 'walnut', name: $t('호두'), body: '#9a6a44', grain: '#4e3020' }, { id: 'cherry', name: $t('체리'), body: '#c87a52', grain: '#87402a' }) },
  { id: 'chrome', rarity: 'rare', tier: 'seldom', wave: 2, name: $t('크롬'), colors: c3(
    { id: 'silver', name: $t('은'), body: '#eef2f6' }, { id: 'blue', name: $t('블루 크롬'), body: '#8fb4ee' }, { id: 'black', name: $t('블랙 크롬'), body: '#4a4c56' }) },
  { id: 'velvet', rarity: 'rare', tier: 'normal', wave: 1, name: $t('플로킹'), colors: c3(
    { id: 'wine', name: $t('와인'), body: '#7a1f3a' }, { id: 'green', name: $t('짙은 초록'), body: '#1f5a40' }, { id: 'navy', name: $t('남색'), body: '#24336a' }) },
  { id: 'marble', rarity: 'rare', tier: 'normal', wave: 1, name: $t('대리석'), colors: c3(
    { id: 'ivory', name: $t('상아'), body: '#efe7d8', vein: '#5e534a' }, { id: 'bluegray', name: $t('회청'), body: '#c3ccd4', vein: '#34404e' }, { id: 'pink', name: $t('분홍'), body: '#f0d2cc', vein: '#8a4e50' }) },
  { id: 'dew', rarity: 'rare', tier: 'normal', wave: 2, name: $t('이슬 코팅'), colors: c3(
    { id: 'mint', name: $t('민트'), body: '#aee6d0' }, { id: 'lavender', name: $t('라벤더'), body: '#cbb8ee' }, { id: 'lemon', name: $t('레몬'), body: '#f2e48a' }) },
  // 138 B (inbox 138, 사용자: 「꽃무늬 남발, 더 기발하게」): the six heroic looks redone in place, no flowers (same slot, tier, wave)
  // 146 (inbox 146, 사용자 11/18: 「분청 물고기·마블링 너무 별로, 아예 다른 걸로」): two raised craft looks in the retired two's slots
  // (rarity, tier, wave kept). 292 (inbox 283·292, 사용자 11/24 「싹 다 빼줘」, 11/25 c): the first of them remade in place as 호일 풍선
  // (materials.js LOOKS.foil): the id stays quilling (saves, codex keys, eggs' marks, the series cell chicken:quilling), so do rarity,
  // tier, wave, colours and odds; only mat and the names changed (rules.js fromSave owes a save that held one the line, flags.q283).
  // q1 the top running to q2 at the feet, body the weld round the middle (rain 1: pastel rainbow); acc: the accent's (mane, hooves, beak) foil
  { id: 'quilling', rarity: 'heroic', tier: 'normal', wave: 1, name: $t('호일 풍선'), mat: 'foil', colors: c3(
    { id: 'pastel', name: $t('무지개 파스텔'), body: '#f6f1e6', q1: '#f4b6c8', q2: '#a8d8f0', q3: '#fbe7a4', acc: '#c4a6e2', rain: 1 },
    { id: 'sea', name: $t('바다'), body: '#eef5f4', q1: '#7cc2ee', q2: '#8edcc0', q3: '#fafcfb', acc: '#4f96c6' },
    { id: 'gold', name: $t('샴페인 골드'), body: '#1f2238', q1: '#e2bb52', q2: '#c9973a', q3: '#f2dc96', acc: '#b07f2c', gold: 1 }) },
  { id: 'marquetry', rarity: 'heroic', tier: 'normal', wave: 2, name: $t('쪽매 나무'), colors: c3(
    { id: 'maple', name: $t('메이플·호두'), light: '#e6c48e', dark: '#6e4528' }, { id: 'cherry', name: $t('체리·흑단'), light: '#c47a50', dark: '#2e221c' }, { id: 'birch', name: $t('자작·청록 물들임'), light: '#efe2c4', dark: '#2f7c78' }) },
  { id: 'xstitch', rarity: 'heroic', tier: 'normal', wave: 1, name: $t('십자수'), colors: c3(
    // 142: a sampler on aida (t1 heart and zigzag, t2 border rows and checks, t3 diamonds and stars; gold: metal thread)
    { id: 'sampler', name: $t('샘플러'), body: '#efe6d2', t1: '#c3262f', t2: '#1f2c66', t3: '#3b62b0' }, { id: 'pastel', name: $t('파스텔'), body: '#f4efe6', t1: '#f08aa8', t2: '#7cc0e8', t3: '#86d4b4' }, { id: 'gold', name: $t('금실'), body: '#1e1c1f', t1: '#e6b84a', t2: '#c9962e', t3: '#f2d68a', gold: 1 }) },
  // 146: 가죽 공예: joined leather panels (body), the cut edges (edge), a raised saddle stitch on every seam (thread; gold 1: gold thread)
  { id: 'leather', rarity: 'heroic', tier: 'normal', wave: 2, name: $t('가죽 공예'), colors: c3(
    { id: 'caramel', name: $t('캐러멜'), body: '#c4862f', thread: '#f2e9d2', edge: '#5e3412' },
    { id: 'burgundy', name: $t('버건디'), body: '#6c1c28', thread: '#efe1bf', edge: '#33090f' },
    { id: 'black', name: $t('검정'), body: '#24201f', thread: '#dcaa44', edge: '#0b0909', gold: 1 }) },
  { id: 'hammered', rarity: 'heroic', tier: 'seldom', wave: 3, name: $t('두드린 동판'), colors: c3(
    { id: 'copper', name: $t('구리'), body: '#d07a4c', pat: 0.3 }, { id: 'bronze', name: $t('청동'), body: '#b48c50', pat: 0.38 }, { id: 'verdigris', name: $t('녹청'), body: '#c87048', pat: 0.9 }) },
  { id: 'beads', rarity: 'heroic', tier: 'seldom', wave: 3, name: $t('비즈 공예'), colors: c3(
    { id: 'rainbow', name: $t('무지개'), b1: '#e8505a', body: '#f6f2ea', b2: '#3a8ad8', b3: '#1e2a6a', rain: 1 }, { id: 'pearl', name: $t('진주'), body: '#f2ece4', b1: '#c8963a', b2: '#d87890', b3: '#6a78a8' }, { id: 'ruby', name: $t('루비'), body: '#b0122a', b1: '#f2c050', b2: '#1a1418', b3: '#f6f0e6' }) },
];
// 146: retired (user 11/18 「너무 별로」): kept here, not pushed anywhere (not even ?m89); their looks stay in materials.js
export const RETIRED146 = [
  { id: 'bunfish', rarity: 'heroic', tier: 'normal', wave: 1, name: $t('분청 물고기'), colors: c3(
    // 141 C: white slip, one big iron-painted fish on each side (clay: the unglazed foot and the dry-brush gaps)
    { id: 'iron', name: $t('철화'), body: '#f1ebdf', ink: '#3d2817', clay: '#8c7b68' }, { id: 'cream', name: $t('미색'), body: '#eadcc2', ink: '#4b2e1b', clay: '#957d62' }, { id: 'copper', name: $t('진사'), body: '#f2ede4', ink: '#9e2b25', clay: '#8a7a6a' }) },
  { id: 'marbled', rarity: 'heroic', tier: 'normal', wave: 2, name: $t('마블링 종이'), colors: c3(
    // 141 C: comb-pattern marbling in harmonious colours
    { id: 'indigo', name: $t('쪽빛'), body: '#efe4cc', c1: '#2a4478', c2: '#c4903e', c3: '#7d93b4' }, { id: 'ochre', name: $t('황토'), body: '#f1e6cf', c1: '#b8742e', c2: '#5d6e4a', c3: '#e0c48a' }, { id: 'inkgold', name: $t('먹·금'), body: '#efe9dc', c1: '#1d1d22', c2: '#c9a24a', c3: '#7c7e84' }) },
];
for (const v of SHARED127) if (M89 || v.wave <= WAVE127) SHARED_VARIANTS.splice(SHARED_VARIANTS.findLastIndex(x => x.rarity === v.rarity) + 1, 0, v);
// <e346>
// 346 (inbox 346, 사용자 11/29 「이슬 코팅 버려라」 → 「파스텔 법랑으로 교체」): ?e346 trial. Off in every build (build-web.mjs E346:
// these blocks cut) until the user OKs it. 364 (사용자 OK 12/1): its colours pink, lavender, lemon (no mint: too near celadon).
// 373 ③ (사용자 12/2 「이슬 코팅 걍 갖다버려」): not in dew's place any more but a new slot beside it. 이슬 코팅 stays as it is (id, look,
// name, colours) for who has it, gone (125-A: no egg hatches it, eggMarks drops an egg's v / pick of it, the codex shows its cell only
// to its owner, uncounted) with the note 「단종 재질」 under its name. 파스텔 법랑 takes its odds: same rarity, tier and colour weights,
// so the odds table's rows keep their numbers (dew's row is enamel's now). late: visit.js VL lists it with the late looks (see reports/346-enamel.md 373)
const E346 = true; // release build: 403 파스텔 법랑 public (0.88.1)
if (E346) { const dew = SHARED127.find(v => v.id === 'dew'); Object.assign(dew, { gone: true, note: $t('단종 재질'), odds: $t('이슬 코팅은 단종 재질이라 더 나오지 않아요 · 그 자리에 파스텔 법랑이 같은 확률로 나와요 · 가진 동물은 그대로예요') });
  if (SHARED_VARIANTS.includes(dew)) SHARED_VARIANTS.splice(SHARED_VARIANTS.indexOf(dew) + 1, 0, { id: 'enamel', rarity: dew.rarity, tier: dew.tier, late: 373, name: $t('파스텔 법랑'), mat: 'enamel346', colors: c3(
    { id: 'pink', name: $t('분홍'), body: '#f19bc1' }, { id: 'lavender', name: $t('라벤더'), body: '#cbb8ee' }, { id: 'lemon', name: $t('레몬'), body: '#f5df64' }) }); } // 373: lemon more yellow (#f2e48a went cream far off)
// </e346>

// inbox 42 A: the board's size. Saved x, z (props, paint cells, ZONES w) are in the units of the board before inbox 42; the
// world is UNIT times that (the first board 54 x 87, step 6 102 x 111)
export const UNIT = 1.5;

// 28-1 땅 넓히기 구역: step n opens ZONES[habitat][n-1], a strip w wide along one side of the board as it was (side: +x right,
// -x left, +z front, toward the camera; habitat/zones.js). line: what happens there, for the 「새 구역」 card (only what the
// game really does there)
export const ZONES = {
  meadow: [
    { id: 'flowerhill', name: $t('꽃 언덕'), side: '+x', w: 8, line: $t('꽃이 가득한 언덕이에요. 동물들이 언덕 위에 올라와 쉬어요.'), line143: $t('꽃이 가득한 언덕이에요. 동물들이 꽃 냄새를 맡고 언덕을 굴러 내려와요.') }, // 145 B: line143 = the card under ?z143 (main.js zoneCard)
    { id: 'grove', name: $t('작은 숲'), side: '-x', w: 8, line: $t('나무가 모여 선 작은 숲이에요. 동물들이 나무 그늘에서 쉬어요.') },
    { id: 'fork', name: $t('개울 갈래와 징검다리'), side: '+z', w: 8, line: $t('넓어진 개울에 징검다리와 작은 물레방아가 있어요. 동물들이 물가에 와서 쉬어요.'), line143: $t('개울이 두 갈래로 갈라지고 가운데에 오두막과 큰 물레방아가 있어요. 동물들이 징검다리를 건너고 물을 마셔요.') },
    { id: 'orchard', name: $t('과수원'), side: '+x', w: 8, line: $t('열매가 가끔 떨어지면 가까이 있던 동물이 와서 먹어요.'), line143: $t('열매가 주렁주렁 달린 과수원이에요. 동물들이 나무를 툭툭 흔들어 떨어진 열매를 주워 먹어요.') },
    { id: 'lookout', name: $t('전망 언덕'), side: '-x', w: 8, line: $t('높은 언덕 꼭대기 정자와 망원경 옆에 동물들이 올라와 쉬어요.'), line143: $t('높은 언덕 꼭대기에서 동물들이 엎드려 먼 곳을 바라봐요. 해 질 녘에는 여럿이 나란히 노을을 봐요.') },
    { id: 'mushroom', name: $t('버섯 숲길'), side: '+z', w: 8, line: $t('숲길의 버섯이 밤이면 은은하게 빛나요. 동물들이 길가에서 쉬어요.'), line143: $t('비 오는 날엔 큰 버섯 갓 아래로 비를 피하고, 밤에는 빛나는 버섯 둘레에 모여 잠들어요. 버섯 집도 있어요.') },
  ],
  pond: [
    { id: 'reeds', name: $t('갈대밭'), side: '+x', w: 8, line: $t('키 큰 갈대 사이로 물길이 흘러요. 동물들이 물가에서 쉬어요.'), line143: $t('키 큰 갈대 숲 사이로 물길이 흘러요. 동물들이 갈대 사이로 헤엄쳐 숨고, 오리는 둥지에 앉아요.') }, // 143 B
    { id: 'falls', name: $t('바위 폭포'), side: '-x', w: 8, line: $t('바위에서 물이 떨어져 작은 못이 생겼어요. 동물들이 물가에 와서 쉬어요.'), line143: $t('높은 바위 절벽에서 폭포가 떨어지고 맑은 날엔 작은 무지개가 떠요. 동물들이 폭포 물을 맞고 물보라 속에서 몸을 털어요.') }, // 143 B
    { id: 'sandbar', name: $t('모래톱'), side: '+z', w: 8, line: $t('햇볕 드는 모래밭에서 동물들이 낮잠을 자요.'), line143: $t('모래 둔덕에 큰 유목이 누워 있고 작은 웅덩이가 있어요. 동물들이 배를 깔고 햇볕을 쬐고 모래를 파요.') }, // 143 B
    { id: 'lotus', name: $t('연꽃 습지'), side: '+x', w: 8, line: $t('연잎과 연꽃이 가득한 큰 연못이에요. 동물들이 물가에서 쉬어요.'), line143: $t('긴 연못에 커다란 연잎과 연꽃이 떠 있어요. 거북이 큰 연잎 위에 올라가 낮잠을 자요.') }, // 143 B
    { id: 'isle', name: $t('나무다리 섬'), side: '-x', w: 8, line: $t('긴 나무다리를 건너 섬에 가서 낮잠을 자요.') },
    { id: 'swamp', name: $t('물안개 늪'), side: '+z', w: 8, line: $t('물안개가 낮게 흐르는 늪이에요. 동물들이 그루터기 옆에서 쉬어요.') },
  ],
  snow: [
    { id: 'conifer', name: $t('침엽수 숲'), side: '+x', w: 8, line: $t('눈 덮인 전나무 숲이에요. 동물들이 나무 밑에서 쉬어요.'), line143: $t('눈 덮인 전나무를 동물들이 툭툭 밀면 가지에서 눈이 쏟아지고, 동물은 몸을 털어 눈을 털어내요. 통나무 더미와 작은 발자국도 있어요.') },
    { id: 'sled', name: $t('썰매 언덕'), side: '-x', w: 8, line: $t('펭귄이 언덕 위에 올라가 배로 미끄러져 내려와요.'), line143: $t('꼭대기에 깃발이 선 높은 눈 언덕이에요. 펭귄이 배로 미끄러져 내려온 뒤 나무 계단으로 다시 올라가요. 아래엔 눈사람도 있어요.') },
    { id: 'pillars', name: $t('얼음 기둥 들판'), side: '+z', w: 8, line: $t('파란 얼음 기둥 사이 낮은 얼음 둔덕 위에 흰올빼미가 올라가 앉아요.'), line143: $t('유리처럼 매끈한 얼음 판 앞에서 동물들이 킁킁 냄새를 맡다 입김에 화들짝 놀라 깡충 뛰고, 엎드려 가만히 들여다봐요.') },
    { id: 'hotspring', name: $t('김 나는 온천'), side: '+x', w: 8, line: $t('김이 나는 온천에 동물들이 들어가 졸아요.') },
    { id: 'cave', name: $t('바위산 얼음 동굴'), side: '-x', w: 8, line: $t('바위산 아래 얼음 동굴 입구에서 동물들이 낮잠을 자요.'), line143: $t('바위산 아래 동굴 안쪽에서 푸른 얼음 결정이 빛나요. 동물들이 동굴 안에 들어가 몸을 웅크리고 잠들어요.') },
    { id: 'iceplate', name: $t('얼음판'), side: '+z', w: 8, line: $t('꽁꽁 언 얼음판에서 펭귄이 배로 미끄럼을 타요.'), line143: $t('꽁꽁 언 얼음판 끝에 작은 낚시 오두막이 있어요. 동물들이 얼음 구멍 옆에 엎드려 기다리면 가끔 물고기가 튀어 올라요.') },
  ],
  dino: [ // 14-3
    { id: 'fernwood', name: $t('고사리 숲'), side: '+x', w: 8, line: $t('키 큰 나무고사리 숲이에요. 동물들이 고사리 그늘에서 쉬어요.'), line143: $t('커다란 나무고사리 아래 깊은 그늘에 고사리 잎 잠자리가 있어요. 공룡이 누우면 잎이 이불처럼 덮이고 머리만 쏙 나와요. 쓰러진 통나무와 알 둥지도 있어요.') },
    { id: 'cliffs', name: $t('울림 바위'), side: '-x', w: 8, line: $t('파라사우롤로푸스가 볏을 울리면 바위에 메아리쳐요.'), line143: $t('파라사우롤로푸스가 볏을 울리면 바위에 메아리쳐요. 바위 그늘은 알 둥지 자리예요.') },
    { id: 'riverbed', name: $t('얕은 강'), side: '+z', w: 8, line: $t('정글 사이로 얕은 강이 흘러요. 동물들이 물가에 와서 쉬어요.'), line143: $t('정글 사이로 얕은 강이 흘러요. 징검돌을 깡충깡충 건너고, 건너편 물가에 엎드려 물을 지켜보면 물고기가 펄쩍 뛰어올라요. 강 위로는 이끼 낀 통나무가 걸쳐 있어요.') },
    { id: 'bigdig', name: $t('큰 발굴지'), side: '+x', w: 8, line: $t('커다란 공룡 뼈가 드러난 발굴지예요. 동물들이 와서 땅을 파요.'), line143: $t('커다란 공룡 뼈대가 구덩이에 드러나 있고 줄과 말뚝으로 칸을 나눴어요. 공룡이 땅을 파면 작은 뼈가 나와요. 옆에는 텐트와 체, 상자가 있는 발굴 캠프가 있고 밤에는 등불이 켜져요.') },
    { id: 'mudflat', name: $t('진흙 늪'), side: '-x', w: 8, line: $t('넓은 진흙 늪에서 동물들이 데굴데굴 뒹굴어요.'), line143: $t('김이 나는 진흙 웅덩이에서 거품이 퐁퐁 올라오고 둘레에는 부들이 자라요. 공룡이 진흙에 뒹굴면 진흙이 튀고 몸 자국이 남아요. 길에는 발자국이 찍혀 있고, 비가 오면 웅덩이가 넓어져요.') },
    { id: 'springs', name: $t('김 나는 웅덩이'), side: '+z', w: 8, line: $t('화산 옆 따뜻한 웅덩이에 동물들이 들어가 졸아요.'), line143: $t('검은 화산 돌 비탈에 따뜻한 물웅덩이가 계단처럼 이어지고 작은 폭포로 흘러내려요. 김이 피어오르는 웅덩이에 공룡이 몸을 담그고 졸아요. 옆에는 현무암 기둥과 노란 유황이 묻은 김 구멍도 있어요.') },
  ],
};
if (YARD) ZONES.yard = []; // 182 ④: the yard grows from its middle (zones.js rectAt), no strips

// In unlock order: each one opens when the one before it is far enough along (BALANCE.unlock). ready: false = not built yet.
// room: each zone's space (square units, bodyArea) for animals out there (swim: MODELS move 'swim', walk: 'walk'; props don't take room, they are crowd.js obstacles).
// Every animal is counted at its adult size, so growing up never overflows. Meadow: the pond holds 9 adult ducks (16-2: 9~10;
// the duck lives in the pond habitat since 19-2, and the meadow keeps this room for ducks that stay there till it opens);
// the land 118 adult horses of 17-1 (the fewest of 20 random non-overlapping fills of the walkable ground, 646 sq units; 16-3),
// kept as that number when the horse grew (17-2).
// 28-6c map: the world map marker and its label in the 390x693 map space (tied to the painted map, ASSETS.worldmap) and the
// sign's picture (worldmap.js ICON). sound: the beds this habitat plays, 0..1 (13-0: recorded, sound-map.js BEDS; sound.js adds rainLight and rainHeavy
// wherever it rains), from day/night 0..1, dry (1 - rain - snow), rain and snow 0..1
export const HABITATS = [
  { id: 'meadow', name: $t('초원'), ready: true, nest: 'meadow_nest', room: { swim: 9 * bodyArea(SDF_REF.duck.adult), walk: 427 },
    map: { at: [168, 466], label: [168, 505], icon: 'horse' }, sound: ({ day, night, dry, rain }) => ({ grassWind: 0.4 * dry + 0.15, birdsFar: day * dry, nightField: night * (1 - rain), insects: night * dry, frogs: 0.5 * night * (1 - rain), stream: 0.45, rainLeaves: rain }) },
  // Pond (19-2, resized in inbox 7, the water grown to ~60% of the board in inbox 10): its swim lanes (swim.js: radius
  // pond.r x pond.lanes 0.15~0.66 + 1.2, z x pond.k; 445 sq units) cover 13.0x the meadow's (34), so 117 adult ducks; the
  // land as in the meadow: 427 / 646 of the walkable ground (372 sq units with the island tops, the same 0.25 grid that gives
  // the meadow's 646). The water the turtle, otter, capybara and flamingo also go in (918 sq units, 286 of it shallow) is
  // not counted: it is the ducks' room.
  { id: 'pond', name: $t('연못'), ready: true, nest: 'pond_nest', room: { swim: 117 * bodyArea(SDF_REF.duck.adult), walk: 246 },
    map: { at: [98, 292], label: [98, 331], icon: 'duck' }, sound: ({ day, night, dry, rain }) => ({ pond: 1 - 0.3 * rain, stream: 0.6, frogs: (0.3 + 0.7 * night) * (1 - 0.5 * rain), birdsFar: 0.6 * day * dry, rainWater: rain }) },
  // Snow (25-1): its land the same way, 427 / 646 of the walkable ground (873 sq units with the ice floes on the same 0.25
  // grid, 857 of it the mainland). The ice pond is for the penguin, seal and polar bear (walkers that swim), so it has no
  // swim room of its own
  { id: 'snow', name: $t('설원'), ready: true, nest: 'snow_nest', room: { swim: 0, walk: 577 },
    map: { at: [292, 210], label: [292, 243], icon: 'penguin' }, sound: ({ snow }) => ({ snowWind: 1 - 0.6 * snow, hush: 0.3 + 0.7 * snow }) },
  // Dino jungle (14-3): the snow's board with a lagoon (wading, no swim room), a mud wallow, a fossil dig, fern forest and a far
  // volcano. Its land the same way as the snow's, by walkable ground on the same 0.25 grid measured today in the browser
  // (2407 sq m against the snow's 2038; the snow's 873 was on the board before inbox 42's 1.5x): 577 x 2407 / 2038
  { id: 'dino', name: $t('공룡 정글'), short: $t('정글'), ready: !HOLD.dino, nest: 'dino_nest', room: { swim: 0, walk: 681 },
    map: { at: [125, 147], label: [125, 180], icon: 'triceratops' }, sound: ({ day, night, dry, rain }) => ({ birdsFar: day * dry, insects: (0.4 + 0.6 * night) * dry, stream: 0.4, frogs: 0.5 * night * (1 - rain), rainLeaves: rain }) },
];
// 182 ④ (?yard): 「나의 뜰」, not in HABITATS (no nest, codex, eggs, unlock chain or guests); rules.js puts it in HAB
export const YARD_HAB = { id: 'yard', name: $t('나의 뜰'), ready: true, room: {}, map: { at: [335, 410], label: [335, 449], icon: 'yard' },
  sound: ({ day, night, dry, rain }) => ({ grassWind: 0.4 * dry + 0.15, birdsFar: day * dry, nightField: night * (1 - rain), insects: night * dry, rainLeaves: rain }) };

// Habitat props (서식지 꾸미기): bought with hearts, a fixed price, no randomness; placed, turned and put away for free.
// habitat: where it is sold (none: every habitat; bought there, it stays there). r: footprint radius (placement, crowd.js
// obstacle). water: on the pond only. effect: a species id: each one placed raises that species' weight in this habitat's
// nest eggs (BALANCE.attract). paid: bought with money; a paid prop is decoration only and never has an effect
// (tools/check-eggs.mjs fails otherwise). 21-3, for looking at only: light: glows by night. shelter: land animals gather
// by it in the rain (walk.js; inbox 42 D: cover, the room under it [y, core, r] x its size, or 'side': by its wall). open: animals walk over it or under it (no body but its model's posts). 28-2 use: animals
// come and use it (USES; src/animals/play.js), the shop's note.
export const PROPS = [
  { id: 'hay', name: $t('건초 더미'), habitat: 'meadow', price: 40, r: 0.8, k: 1.3, effect: 'horse' },
  { id: 'trough', name: $t('물통'), habitat: 'meadow', price: 60, r: 0.85, k: 1.4, effect: 'horse' },
  { id: 'lily', name: $t('연잎'), habitat: 'pond', price: 40, r: 0.75, water: true, effect: 'duck' },
  { id: 'duckhouse', name: $t('작은 오리 집'), habitat: 'pond', price: 60, r: 0.9, effect: 'duck' },
  { id: 'flowers', name: $t('꽃밭'), price: 30, r: 0.9 },
  { id: 'bench', name: $t('나무 벤치'), price: 30, r: 0.95, k: 1.3, pal: 'wood' },
  // 21-3: fences and paths, flowers and grass, stones, mushrooms and logs, lights, furniture, water things, ornaments
  { id: 'fence', name: $t('나무 울타리'), price: 30, r: 1.0, pal: 'wood' }, // inbox 42 C2: taller model (props.js), not k: a fence line keeps its length
  { id: 'path', name: $t('돌길'), price: 30, r: 1.0, open: true, pal: 'stone' },
  { id: 'tulips', name: $t('튤립 화분'), price: 30, r: 0.55, small: true },
  { id: 'tallgrass', name: $t('풀숲'), price: 30, r: 0.6, pal: 'leaf' },
  { id: 'stones', name: $t('둥근 돌'), price: 30, r: 0.75, pal: 'stone' },
  { id: 'mushrooms', name: $t('버섯 무리'), price: 30, r: 0.6 },
  { id: 'log', name: $t('통나무'), price: 40, r: 0.95, pal: 'wood' },
  { id: 'lantern', name: $t('등불'), price: 40, r: 0.45, light: true, small: true },
  { id: 'jar', name: $t('반딧불 병'), price: 30, r: 0.4, light: true, small: true },
  { id: 'mushlamp', name: $t('버섯 등'), price: 40, r: 0.5, k: 1.6, light: true, small: true },
  { id: 'starlamp', name: $t('별 등'), price: 50, r: 0.45, light: true, small: true },
  { id: 'swing', name: $t('그네'), price: 50, r: 1.6, use: $t('작은 동물이 와서 타요') }, // 28-2: bigger, so they fit (1.0)
  { id: 'gazebo', name: $t('작은 정자'), price: 60, r: 2.3, k: 1.3, shelter: true, open: true },
  { id: 'boat', name: $t('작은 나룻배'), habitat: 'pond', price: 60, r: 1.1, water: true },
  { id: 'stepping', name: $t('징검다리'), habitat: 'pond', price: 50, r: 1.3, water: true },
  { id: 'pinwheel', name: $t('바람개비'), price: 30, r: 0.35 },
  { id: 'vane', name: $t('풍향계'), price: 40, r: 0.4 },
  { id: 'mailbox', name: $t('우체통'), price: 40, r: 0.4 },
  // 22-2 큰 소품 (2 x 2 cells or more). light: the greenhouse's inside, the lighthouse's turning beam. open: the arch (its two
  // posts only) and the picnic mat (walked over)
  { id: 'barn', name: $t('헛간'), habitat: 'meadow', price: 250, r: 2.2, k: 2.6, shelter: true, cover: 'side' },
  { id: 'windmill', name: $t('풍차'), price: 280, r: 1.5, k: 2.25 },
  { id: 'greenhouse', name: $t('온실'), price: 220, r: 1.6, k: 2, light: true },
  { id: 'treehouse', name: $t('나무집'), price: 300, r: 1.8, k: 1.7, shelter: true, cover: [1.54, 0.5, 1.05] },
  { id: 'well', name: $t('우물'), price: 120, r: 1.1, k: 1.4, pal: 'stone' },
  { id: 'arch', name: $t('정원 아치'), price: 120, r: 1.2, open: true },
  { id: 'picnic', name: $t('피크닉 매트'), price: 100, r: 1.3, open: true },
  { id: 'falls', name: $t('작은 폭포 바위'), price: 180, r: 1.4 },
  { id: 'lighthouse', name: $t('작은 등대'), habitat: 'pond', price: 200, r: 1.1, k: 2.5, water: true, light: true },
  { id: 'waterpav', name: $t('수상 정자'), habitat: 'pond', price: 260, r: 2.2, water: true },
  // 42 F-2 큰 소품 (k 1: the models are this big; 2~4 x the others). Landmarks the animals use (play.js), climb or shelter under.
  // The mushroom opens from Lv 1, the others along BALANCE.level.unlock
  { id: 'mushroom', name: $t('큰 버섯 쉼터'), price: 160, r: 2.6, shelter: true, cover: [3.6, 0.72, 2.45] },
  { id: 'tunnel', name: $t('풀 터널'), price: 180, r: 3.2, use: $t('동물들이 굴을 지나가요') },
  { id: 'snowslide', name: $t('눈 미끄럼 언덕'), habitat: 'snow', price: 200, r: 3.7, use: $t('올라가서 눈 위를 미끄러져요') },
  { id: 'carousel', name: $t('회전 놀이기구'), price: 240, r: 2.45, use: $t('여럿이 타고 빙글빙글 돌아요') },
  { id: 'gym', name: $t('큰 놀이터'), price: 260, r: 3.9, use: $t('올라가서 미끄럼을 타요') },
  { id: 'balloon', name: $t('열기구'), price: 300, r: 2.3, use: $t('작은 동물이 타면 둥실 떠올라요') },
  { id: 'tower', name: $t('전망대'), price: 280, r: 3.0, use: $t('계단을 올라가 구경해요') },
  { id: 'waterwheel', name: $t('물레방아'), price: 260, r: 2.7, shelter: true, cover: 'side' },
  // 25-1 설원 (the snow set; under 100 hearts, so small props). light: the ice lamp glows at night
  { id: 'snowman', name: $t('눈사람'), habitat: 'snow', price: 40, r: 0.88, k: 1.3 }, // inbox 26: x1.25 (0.7)
  { id: 'igloo', name: $t('이글루'), habitat: 'snow', price: 90, r: 2, k: 1.6, shelter: true, cover: 'side' }, // inbox 26: x1.25 (1.6)
  { id: 'sled', name: $t('썰매'), habitat: 'snow', price: 50, r: 0.9 },
  { id: 'icelamp', name: $t('얼음 등불'), habitat: 'snow', price: 40, r: 0.44, k: 1.7, light: true, small: true }, // inbox 42 C2: r 0.45 -> 0.44 so it stays a cell across (x k)
  // 14-3 공룡 정글 (the dino set, as the snow's: under 100 hearts, so small props). light: the lava lamp glows at night
  { id: 'cycad', name: $t('소철'), habitat: 'dino', price: 40, r: 0.8 },
  { id: 'dinonest', name: $t('공룡알 둥지'), habitat: 'dino', price: 60, r: 0.9 },
  { id: 'lavalamp', name: $t('용암 등불'), habitat: 'dino', price: 40, r: 0.44, k: 1.7, light: true, small: true },
  { id: 'ribs', name: $t('갈비뼈 아치'), habitat: 'dino', price: 80, r: 1.5 },
  // 28-2 놀이 소품 (and the swing, above): prices in PACE play. The fountain: the water birds' bath, so the pond's
  { id: 'seesaw', name: $t('시소'), price: P.play.price.seesaw, r: 2.3, use: $t('두 마리가 같이 타요') },
  { id: 'ball', name: $t('굴리는 공'), price: P.play.price.ball, r: 1.5, open: true, use: $t('공을 굴리며 놀아요') },
  { id: 'hammock', name: $t('해먹'), price: P.play.price.hammock, r: 2.1, use: $t('낮잠 자러 와요') },
  { id: 'feeder', name: $t('먹이통'), price: P.play.price.feeder, r: 0.9, use: $t('동물들이 모여서 먹어요') },
  { id: 'campfire', name: $t('모닥불'), price: P.play.price.campfire, r: 0.9, light: true, use: $t('밤에 동물들이 둘러앉아요') },
  { id: 'slide', name: $t('미끄럼틀'), price: P.play.price.slide, r: 1.9, use: $t('작은 동물이 와서 타요') },
  { id: 'fountain', name: $t('작은 분수'), habitat: 'pond', price: P.play.price.fountain, r: 2.75, use: $t('오리·물새가 와서 물놀이해요') },
  // 28-3 누르면 반응하는 소품 (habitat.js: a tap on one, meadow/props.js: what it does). lights: two posts and the string between (open: walked under)
  { id: 'musicbox', name: $t('오르골'), price: P.play.price.musicbox, r: 0.75, use: $t('누르면 음악이 바뀌고 동물들이 들썩여요') },
  { id: 'bubbles', name: $t('비눗방울 기계'), price: P.play.price.bubbles, r: 0.7, use: $t('누르면 비눗방울이 나와요') },
  { id: 'lights', name: $t('꼬마전구 줄'), price: P.play.price.lights, r: 2.45, open: true, light: true, use: $t('누르면 켜고 꺼요') },
  { id: 'fireworks', name: $t('작은 폭죽'), price: P.play.price.fireworks, r: 0.6, use: $t('밤에 누르면 작은 폭죽이 올라가요') },
  { id: 'pinhill', name: $t('바람개비 언덕'), price: P.play.price.pinhill, r: 1.6, use: $t('누르면 바람개비가 힘차게 돌아요') },
  { id: 'bell', name: $t('부르는 종'), price: P.play.price.bell, r: 0.75, use: $t('누르면 근처 동물들이 모여요') },
  // 28-4 장난감 기차: rail pieces snap to a 4 x 4 grid (the bridge 8 x 4) and join into track (src/habitat/train.js). A closed loop
  // starts the wind-up train. rail: how many of BALANCE.decor.rails it takes (not counted in decorCap). open: walked across
  { id: 'rail', name: $t('직선 레일'), price: P.play.price.rail, r: 2, open: true, rail: 1, use: $t('레일을 이어 고리를 닫으면 태엽 기차가 달려요') },
  { id: 'railcurve', name: $t('곡선 레일'), price: P.play.price.railcurve, r: 2, open: true, rail: 1, use: $t('레일을 이어 고리를 닫으면 태엽 기차가 달려요') },
  { id: 'railfork', name: $t('갈림길 레일'), price: P.play.price.railfork, r: 2, open: true, rail: 1, use: $t('기차가 두 길로 번갈아 가요') },
  { id: 'railbridge', name: $t('레일 다리'), price: P.play.price.railbridge, r: 4, open: true, rail: 2, use: $t('길이나 개울을 건너요') },
  // 28-5 쌓기: top: the spots on it where a small prop (small: true) goes, [x, y, z] in its own units at size 보통 (turned and sized with it)
  { id: 'table', name: $t('둥근 탁자'), price: P.play.price.table, r: 0.95, k: 1.3, pal: 'wood', top: [[-0.36, 0.74, 0], [0.36, 0.74, 0]] },
  { id: 'shelf', name: $t('낮은 선반'), price: P.play.price.shelf, r: 0.95, k: 1.3, pal: 'wood', top: [[-0.48, 0.92, 0], [0.48, 0.92, 0]] },
  { id: 'platform', name: $t('평상'), price: P.play.price.platform, r: 1.3, k: 1.3, pal: 'wood', top: [[-0.5, 0.46, -0.45], [0.5, 0.46, -0.45], [-0.5, 0.46, 0.45], [0.5, 0.46, 0.45]] },
  { id: 'doll', name: $t('오뚝이 인형'), price: P.play.price.doll, r: 0.4, small: true },
  // 28-6 지형 도장 (the 땅 tab): stamp: the ground under it rises (or sinks) that much at its middle, to nothing at r (src/habitat/stamps.js);
  // animals walk over the open ones and round the rest. Never on water or by it (placeable keeps r + 0.8 off)
  { id: 'hillock', name: $t('작은 언덕'), price: P.play.price.hillock, r: 2.8, open: true, stamp: 0.75 },
  { id: 'puddle', name: $t('웅덩이'), price: P.play.price.puddle, r: 1.5, stamp: -0.3 },
  { id: 'flowermound', name: $t('꽃 둔덕'), price: P.play.price.flowermound, r: 1.6, open: true, stamp: 0.45 },
  { id: 'rockmound', name: $t('바위 둔덕'), price: P.play.price.rockmound, r: 1.7, stamp: 0.55 },
  // inbox 41 C·D 선물 소품: only given (출석부 7th day, 첫날 할 일), never sold, nothing back when put away (price 0); decoration only.
  // gift: the shop's note. The 꾸미기 list shows one only to a player who has it (decor.js, its own 선물 tab)
  { id: 'att_sunflower', name: $t('해바라기'), price: 0, r: 0.4, gift: $t('출석 선물') },
  { id: 'att_birdhouse', name: $t('새집'), price: 0, r: 0.4, gift: $t('출석 선물') },
  { id: 'att_balloons', name: $t('풍선 다발'), price: 0, r: 0.45, gift: $t('출석 선물') },
  { id: 'att_wcan', name: $t('물뿌리개'), price: 0, r: 0.4, small: true, gift: $t('출석 선물') },
  { id: 'att_signpost', name: $t('이정표'), price: 0, r: 0.45, gift: $t('출석 선물') },
  { id: 'att_cart', name: $t('꽃수레'), price: 0, r: 0.85, gift: $t('출석 선물') },
  { id: 'att_rainbow', name: $t('무지개 아치'), price: 0, r: 0.9, gift: $t('출석 선물') },
  { id: 'firstday', name: $t('첫날 기념 나무'), price: 0, r: 0.45, gift: $t('첫날 할 일 선물') },
  { id: 'walk_cairn', name: $t('조약돌 탑'), price: 0, r: 0.3, small: true, gift: $t('산책 선물') }, // 13-1: STROLL_PROPS, in turn
  { id: 'walk_acorn', name: $t('큰 도토리'), price: 0, r: 0.3, small: true, gift: $t('산책 선물') },
  { id: 'walk_pinecone', name: $t('솔방울'), price: 0, r: 0.3, small: true, gift: $t('산책 선물') },
  // 184 ④ 산책 선물 더 (?yard only, 12종 target: balance-release.md 13-3): small finds that suit the yard's board. Not in
  // layout.js KINDS yet (7 bits, 125 of 128 used: a code skips them; making them public needs a wider kind first)
  ...(YARD ? [{ id: 'walk_stump', name: $t('작은 그루터기'), price: 0, r: 0.35, small: true, gift: $t('산책 선물') },
    { id: 'walk_nest', name: $t('빈 새 둥지'), price: 0, r: 0.3, small: true, gift: $t('산책 선물') },
    { id: 'walk_leaf', name: $t('단풍잎'), price: 0, r: 0.35, small: true, gift: $t('산책 선물') },
    { id: 'walk_clover', name: $t('네잎클로버'), price: 0, r: 0.25, small: true, gift: $t('산책 선물') }] : []),
  { id: 'sky_scope', name: $t('하늘 망원경'), price: 0, r: 0.6, k: 1.2, gift: $t('특별한 하늘') }, // 16-2: given once (ui/sky.js); tapped: 하늘 보기, by day last night again
  // 384 ② 베타 참여 기념품 (A 첫 알 트로피, meadow/props.js trophyModel): only the server's grant gives it (379 ③ BETA.keep), never sold,
  // never in a draw or a shelf (gift); one an account. light: the egg glows by night
  { id: 'beta_trophy', name: $t('첫 알 트로피'), price: 0, r: 1.0, light: true, gift: $t('베타 참여 기념') },
  { id: 'myth_altar', name: $t('옛 제단'), price: 0, r: 1.1, k: 1.4, habitat: 'meadow', gift: $t('신수의 부름') }, // 14-1: the burnt hoofprints give it (MYTHIC)
  // 15-1 이벤트 소품: bought with an event's coins in its window (EVENTS shop), never with hearts; nothing back when put away
  // (gift, price 0). ev: the event (sold again when it comes back, not yet). as: drawn with that prop's model (props.js
  // decorModel), its other looks copied here. 15-2 gives 첫눈 its own models
  { id: 'ev_igloo', name: $t('눈 이글루'), as: 'igloo', price: 0, r: 2, k: 1.6, shelter: true, cover: 'side', gift: $t('첫눈 이벤트'), ev: 'firstsnow' },
  { id: 'ev_sled', name: $t('첫눈 썰매'), as: 'sled', price: 0, r: 0.9, gift: $t('첫눈 이벤트'), ev: 'firstsnow' },
  { id: 'ev_snowman', name: $t('첫눈 눈사람'), as: 'snowman', price: 0, r: 0.88, k: 1.3, gift: $t('첫눈 이벤트'), ev: 'firstsnow' },
  { id: 'ev_icelamp', name: $t('눈꽃 등불'), as: 'icelamp', price: 0, r: 0.44, k: 1.7, light: true, small: true, gift: $t('첫눈 이벤트'), ev: 'firstsnow' },
  { id: 'ev_bigsnowman', name: $t('첫눈 기념 큰 눈사람'), as: 'snowman', price: 0, r: 1.35, k: 2, gift: $t('첫눈 이벤트'), ev: 'firstsnow' },
  { id: 'ev_album', name: $t('눈 속의 동물 액자'), as: 'icelamp', price: 0, r: 0.7, k: 2.7, light: true, gift: $t('첫눈 이벤트'), ev: 'firstsnow' },
  // 15-2: the rest of 첫눈's shop (ev_snowman is also the one built with 3 taps, EVENTS build)
  { id: 'ev_slide', name: $t('눈 미끄럼틀'), as: 'snowslide', price: 0, r: 2.3, open: true, gift: $t('첫눈 이벤트'), ev: 'firstsnow' },
  { id: 'ev_flakelamp', name: $t('큰 눈꽃 가로등'), price: 0, r: 0.6, light: true, gift: $t('첫눈 이벤트'), ev: 'firstsnow' },
  { id: 'ev_snowfam', name: $t('눈사람 가족'), price: 0, r: 1.1, gift: $t('첫눈 이벤트'), ev: 'firstsnow' },
  { id: 'ev_mitten', name: $t('벙어리장갑 의자'), price: 0, r: 0.7, gift: $t('첫눈 이벤트'), ev: 'firstsnow' },
  // 14-3 화석 발굴: dug up at the dino jungle's fossil site, one at a time in this order (FOSSIL, rules.js dig)
  { id: 'fos_ammonite', name: $t('암모나이트 화석'), price: 0, r: 0.6, gift: $t('화석 발굴') },
  { id: 'fos_bone', name: $t('큰 뼈 화석'), price: 0, r: 0.8, gift: $t('화석 발굴') },
  { id: 'fos_egg', name: $t('공룡알 화석'), price: 0, r: 0.55, gift: $t('화석 발굴') },
  { id: 'fos_skull', name: $t('머리뼈 화석'), price: 0, r: 1.0, gift: $t('화석 발굴') },
];
// <fest243> 243 A Q3: from here to the closing mark left out of the release build (tools/build-web.mjs) until the festival opens
// 238 E2 겨울 별빛 축제 (?fest only): drawn as the 230 C3 등불 마을 drafts (habitat/yard/props230.js, as). ev_: the festival's own
// (A2 3-6 ids), tm_: 등불 마을 theme pieces opened early (R12). Gifts (price 0): the shop's prices are EVENTS LANTERN's
if (FEST) PROPS.push(...[
  ['ev_lampfir', '등 단 전나무', 'p138', 0.85], ['ev_blanket', '담요 바구니', 'p140', 0.55], ['ev_skylamp', '풍등 받침', 'p141', 0.45, 1],
  ['ev_lanterntower', '석등', 'p039', 0.75, 1], ['ev_lampframe', '긴 밤의 등불 액자', 'icelamp', 0.7, 1],
  ['tm_steplamp', '밟는 돌 등', 'p037', 0.95, 1], ['tm_fishbell', '물고기 풍경', 'p038', 0.5], ['tm_paperlamps', '종이 등 줄', 'p032', 1.35, 1], ['tm_moonlamp', '달 등', 'p045', 0.75, 1],
  // 254 B: the rest of 등불 마을 (E-11 「나머지」, the ?x230 drafts p033 ... p044) put in for the festival, sold in its shop (no block 놀이방)
  ['tm_stall', '야시장 좌판', 'p033', 1.0, 1], ['tm_drum', '큰 북', 'p035', 0.6], ['tm_moongate', '달 문', 'p040', 1.35], ['tm_board', '알림 판', 'p042', 0.6], ['tm_tops', '팽이 판', 'p043', 0.8],
  ['tm_shadow', '그림자 놀이 막', 'p034', 0.85, 1], ['tm_wishtree', '소원 쪽지 나무', 'p036', 0.9], ['tm_cricket', '귀뚜라미 집', 'p041', 0.3], ['tm_goldfish', '태엽 금붕어 대야', 'p044', 0.55],
].map(([id, name, as, r, light]) => ({ id, name: $t(name), as, price: 0, r, ...light && { light: true }, ...as === 'icelamp' && { k: 2.7 }, ...id === 'ev_lanterntower' && { k: 1.8 }, gift: $t('겨울 별빛 축제'), ev: 'lantern' }))); // 501 ②: the 석등 x1.8 (its model, r 0.75 → 1.35 as stood on, bodies: sizeF k; 500 photo, about a horse's height)
// </fest243>
// 66-1 손님 선물 (guests-data.js GUEST_PROPS): only from a guest's 대만족; drawn with an existing prop's model (as), its size and light
for (const g of GUEST_PROPS) { const A = PROPS.find(p => p.id === g.as);
  PROPS.push({ id: g.id, name: g.name, as: g.as, habitat: g.hab, price: 0, r: A.r, ...A.k && { k: A.k }, ...A.small && { small: true }, ...A.light && { light: true }, ...A.water && { water: true }, gift: $t('방랑자 손님') }); }
// 199 B-11 (?g190 only): the series' prize and the first request's gift, an existing prop's model (as), never sold
if (G190) PROPS.push({ id: 'ser_m1', name: $t('초원 시리즈 진열장'), price: 0, r: 0.95, k: 1.3, gift: $t('시리즈 완성') }, // 215: its own model (props.js decorModel 'ser_m1')
  { id: 'req_r1', name: $t('몽실이의 소풍 매트'), as: 'picnic', price: 0, r: 1.3, open: true, gift: $t('의뢰') },
  ...[['r2', $t('퐁당이의 연잎 화분'), 'tulips', 0.55], ['r3', $t('꼬순이의 곡식 자루'), 'hay', 0.8], ['r4', $t('통통이의 사과 궤짝'), 'mushrooms', 0.6], // 215: the 12 stories' prizes
    ['r5', $t('느긋이의 낮잠 방석'), 'stones', 0.75], ['r6', $t('바람이의 언덕 깃발'), 'vane', 0.4], ['r7', $t('첨벙이의 물놀이 튜브'), 'stones', 0.75], // (requests-12.md 5장: a look of its own later;
    ['r8', $t('뭉근이의 유자 목욕통'), 'trough', 0.85], ['r9', $t('뒤뚱이의 눈덩이 더미'), 'snowman', 0.88], ['r10', $t('몽글이의 물고기 쿠션'), 'log', 0.95], // for now the look it is drawn from), free, gift
    ['r11', $t('방울이의 눈꽃 종'), 'bell', 0.75], ['r12', $t('살금이의 통나무 찻상'), 'table', 0.95]].map(([k, name, as, r]) => { const A = PROPS.find(p => p.id === as) || {}; return { id: 'req_' + k, name, as, price: 0, r, ...A.k && { k: A.k }, ...A.small && { small: true }, ...A.light && { light: true }, ...A.water && { water: true }, gift: $t('의뢰') }; }));
// 17-2 동물 작품 (game/art.js): 주운 것, a friend's find (기록만 남기고 치우기 gives its one to storage; 솔방울 is the 산책 선물's),
// and the 작품 made of them (art: by a friend only; find: what it was made of). Never sold. Not in the 꾸미기 코드 (layout.js KINDS):
// a friend's work stays in its own garden
PROPS.push(
  { id: 'find_pebble', name: $t('조약돌'), price: 0, r: 0.25, small: true, gift: $t('주운 것') },
  { id: 'find_twig', name: $t('나뭇가지'), price: 0, r: 0.35, small: true, gift: $t('주운 것') },
  { id: 'find_shell', name: $t('조개껍데기'), price: 0, r: 0.25, small: true, gift: $t('주운 것') },
  { id: 'find_ice', name: $t('얼음 조각'), price: 0, r: 0.25, small: true, gift: $t('주운 것') },
  { id: 'find_flower', name: $t('들꽃 한 송이'), price: 0, r: 0.25, small: true, gift: $t('주운 것') },
  { id: 'art_ring', name: $t('조약돌 동그라미'), price: 0, r: 0.75, art: true, find: 'find_pebble', gift: $t('동물 작품') },
  { id: 'art_bunch', name: $t('꽃 무더기'), price: 0, r: 0.55, art: true, find: 'find_flower', gift: $t('동물 작품') },
  { id: 'art_row', name: $t('일렬로 선 솔방울'), price: 0, r: 0.7, art: true, find: 'walk_pinecone', gift: $t('동물 작품') },
  { id: 'art_tower', name: $t('기우뚱 탑'), price: 0, r: 0.45, art: true, find: 'find_pebble', gift: $t('동물 작품') },
  { id: 'art_hut', name: $t('나뭇가지 오두막'), price: 0, r: 0.6, art: true, find: 'find_twig', gift: $t('동물 작품') },
  { id: 'art_heart', name: $t('조개 하트'), price: 0, r: 0.65, art: true, find: 'find_shell', gift: $t('동물 작품') },
  { id: 'art_shellrow', name: $t('줄 맞춘 조개'), price: 0, r: 0.7, art: true, find: 'find_shell', gift: $t('동물 작품') },
  { id: 'art_icering', name: $t('얼음 동그라미'), price: 0, r: 0.75, art: true, find: 'find_ice', gift: $t('동물 작품') },
  { id: 'art_icerow', name: $t('줄 맞춘 얼음'), price: 0, r: 0.7, art: true, find: 'find_ice', gift: $t('동물 작품') },
  { id: 'art_icetower', name: $t('기우뚱 얼음 탑'), price: 0, r: 0.45, art: true, find: 'find_ice', gift: $t('동물 작품') });
// 14-3 화석 발굴: an animal digging at the dino jungle's fossil site (zones.js / dino/layout.js spots act 'dig', walk.js) turns up
// the next of these (rules.js dig) with odds a dig, gap ms at least after the last find; each one once, a gift prop in the dino
// habitat. Not part of BALANCE (no eggs, no hearts: decorations only)
export const FOSSIL = { props: ['fos_ammonite', 'fos_bone', 'fos_egg', 'fos_skull'], gap: 2 * 3600e3, odds: 0.25 };
// 194-7: before the price line below, so list/price go as any prop's; meadow: sold in the yard (and the meadow), not the other habitats' shops
if (YARD) PROPS.push({ id: 'th_hanglamp', name: $t('걸이 등'), habitat: 'meadow', price: 50, r: 0.75, light: true, band: 'C', h: 2.75, th: 'forest', glow: { r: 3.2, col: '#ff7a36' } },
  { id: 'th_woodshed', name: $t('장작 헛간'), habitat: 'meadow', price: 200, r: 2.8, band: 'D', h: 5.3, th: 'forest' },
  { id: 'th_logchair', name: $t('통나무 의자'), habitat: 'meadow', price: 40, r: 1.0, band: 'B', h: 2.05, th: 'forest' });
if (YARD) YARD_B.bigIds.push('th_woodshed'); // measured 10,748 triangles (over YARD_B's 8,000): one of the yard's big props
// <d348>
// 348 D (?d348): 꾸미기 대개편 틀, on in the release build since 405 C (build-web.mjs D348R rewrites this line;
// with D348R false it cuts every <d348> block and the deco348 files). lm348: the test landmark (existing props bundled: habitat/deco348.js), lm its 6×4 cells
export const D348 = true; // release build: 405 C 꾸미기 대개편
// </d348>
// 42 F-1: list = the price as listed (release); price = what this edition charges (PACE priceX; big: list ♥100 and up). Gifts stay 0
for (const p of PROPS) { p.list = p.price; if (p.price > 0) p.price = Math.max(5, Math.round(p.price * P.priceX[p.price >= 100 ? 'big' : 'small'] / 5) * 5); }
// 15-1 계절 이벤트 (docs/event.md; rules.js evTick; ui/event.js). start: 'MM-DD' every year (KST) unless play/events.json
// moves that year's run; days: how long. coin: the event's own coins (hearts: what each one left is worth at the end).
// earn: coins for the day's first visit (day) and one every pet-th petting heart (pet); 15-2 adds the snow piles. look: the
// habitats' weather odds while it runs (weather.js; 15-2 the snow on everything). shop: its props for coins. track: the free
// 보상 길, by the coins got in all (at), each step given at once (rules give: hearts, candy, a prop; never eggs). album: photo
// slots (need: hab, night, sky (photo.js SKIES), prop placed in that habitat), all filled = its prop. news, mail: once a run.
// Fixed rewards, nothing random, nothing paid; the odds and pity never change for one. next (241 A): the sheet's 한 줄 달력 「다음: name M월 D일」
// (KST 'MM-DD' of the run's year), shown while it is after the run's end
// 406 ④: 겨울 별빛 축제가 시작하는 날(KST 'MM-DD') 한 곳. 첫눈 시트의 「다음: …」 예고와 LANTERN.start가 이 값을 읽음 — 날짜를 바꿀 때는 이 줄만
export const FEST_START = '12-15'; // 408 ①: 12-22 -> 12-15 (출시 목록 합의 「겨울 별빛 축제 12/15쯤」)
// 408A: days from FEST_START to a later 'MM-DD' (a month before it is next year), for the run's length and its mails' days
const festDay = md => Math.round((Date.UTC(md < FEST_START ? 2027 : 2026, md.slice(0, 2) - 1, +md.slice(3)) - Date.UTC(2026, FEST_START.slice(0, 2) - 1, +FEST_START.slice(3))) / 864e5);
// 410 ⓑ: 새 소식의 data-fest 줄(main.js festNews): 시작 전 'pre'(예고), 12-15 00:00 ~ 01-05 23:59 KST 'live'(축제 중), 01-06부터 ''(숨김).
// ponytail: 2026 run's fixed dates on the plain clock (the line's own text names them; events.json · skew moves not followed); next year's festival gets its own line
const FEST_DAYS = festDay('01-06'), FEST_AT = Date.UTC(2026, FEST_START.slice(0, 2) - 1, +FEST_START.slice(3)) - 9 * 36e5, FEST_END = FEST_AT + FEST_DAYS * 864e5;
export const festNews = t => t < FEST_AT ? 'pre' : t < FEST_END ? 'live' : '';
export const EVENTS = [
  { id: 'firstsnow', name: $t('첫눈'), icon: '❄️', start: '11-28', days: 14, next: { name: $t('겨울 별빛 축제'), at: FEST_START }, // 241 A: 12-05 -> 11-28 (~12-11 23:59)
    coin: { name: $t('눈송이'), icon: '❄️', hearts: 2 },
    earn: { day: 15, pet: 5, pile: 7, luck: 0.15 },
    // 15-2 look: the weather odds (snow in every habitat; the snow habitat clearer, for its aurora nights, x aurora bright), cover:
    // snow lying on the meadow and pond boards (weather.js; it melts over the day after the end)
    look: { weather: { meadow: { clear: 40, snow: 40, fog: 20 }, pond: { clear: 40, snow: 40, fog: 20 }, snow: { clear: 60, snow: 30, fog: 10 } }, cover: true, aurora: 1.5 },
    // 15-2 snow piles: one turns up at each of these hours (KST) and waits till the next; a tap: earn.pile coins, the friends near roll in it
    piles: [0, 6, 12, 18],
    // 15-2 a snowman: built in 3 taps (body, head, the scarf and nose) for price coins; it stays (prop), the friends gather round
    build: { price: 30, prop: 'ev_snowman' }, // 74: prices in hearts (the old coin price × coin.hearts)
    // 15-2 shop: big / small / wear (wear: a knit hat or scarf put on a friend in 옷장; not a secret accessory, the odds never see it)
    shop: [{ prop: 'ev_igloo', price: 180, kind: 'big' }, { prop: 'ev_slide', price: 160, kind: 'big' }, { prop: 'ev_flakelamp', price: 120, kind: 'big' },
      { prop: 'ev_sled', price: 60, kind: 'small' }, { prop: 'ev_snowfam', price: 70, kind: 'small' }, { prop: 'ev_mitten', price: 60, kind: 'small' },
      { wear: 'ev_beanie', price: 40, kind: 'wear' }, { wear: 'ev_scarf', price: 40, kind: 'wear' }],
    track: [{ at: 15, hearts: 20 }, { at: 35, hearts: 15 }, { at: 60, hearts: 30 }, { at: 90, prop: 'ev_icelamp' }, { at: 125, hearts: 40 }, // 227 A: the candy steps as their ♥ (사탕 1 = ♥15)
      { at: 165, hearts: 30 }, { at: 205, hearts: 50 }, { at: 245, prop: 'ev_sled' }, { at: 290, hearts: 60 }, { at: 330, prop: 'ev_bigsnowman' }],
    // need: hab, night, sky, prop (one of a list) placed in that habitat, ball (a snowball fight on screen, photo.js)
    album: { name: $t('눈 속의 동물'), prop: 'ev_album', slots: [
      { id: 'snowman', name: $t('눈사람 옆에서'), need: { prop: ['ev_snowman', 'ev_snowfam', 'ev_bigsnowman'] } },
      { id: 'ball', name: $t('눈싸움 한 판'), need: { ball: true } },
      { id: 'cover', name: $t('눈 덮인 초원'), need: { hab: 'meadow' } },
      { id: 'flake', name: $t('눈 오는 날'), need: { sky: 'snow' } },
      { id: 'aurora', name: $t('오로라 밤'), need: { hab: 'snow', night: true } },
      { id: 'igloo', name: $t('이글루 옆에서'), need: { prop: 'ev_igloo' } }] },
    news: $t('첫눈 이벤트: 눈더미를 눌러 눈송이를 모으고, 눈사람을 만들고, 동물에게 털모자를 씌워요'),
    mail: { title: $t('첫눈이 왔어요'), body: $t('첫눈 이벤트가 시작됐어요. 따뜻하게 지내라고 작은 선물을 보내요!'), rewards: { hearts: 45 } } }, // 227 A: ♥30 + 사탕 1 (♥15)
];
// <fest243>
// 238 E2 겨울 별빛 축제 (expansion-230.md 8-4 ~ 8-6, C4; ?fest only, ui/fest.js shows it: own). FEST_START (12-15) for days KST, a run across the
// new year ('lantern-2026'). cal: opens only in a year play/events.json names (a clock moved to next December finds no line);
// guard: nothing is earned while the clock is behind the latest time the game has seen (S.jAt) or events.json's Date is a day
// or more off the device's (rules.js held). keep: next year's run starts with this year's album (8-5 복각). Track: ♥ (232 R28:
// 35 is the old candy's ♥15), the 야광 교환권 (ticket: one empty 야광 cell picked, no draw; ♥ ticketHearts when none is empty or it
// is left at the end), props (back: the ♥ given instead to one who has it). sky: 풍등 (with ev_skylamp, one a day received, at
// most sky). mails: the start, on 12-24 and 01-01 (408A: days counted from FEST_START). Runs to 01-05 23:59 (408A). No egg, nothing random but the pet luck, nothing paid
export const LANTERN = { id: 'lantern', name: $t('겨울 별빛 축제'), icon: '🏮', start: FEST_START, /* 406 ④ */ days: FEST_DAYS, /* 408A: 12-15 ~ 01-05 (22) */ own: true, cal: true, guard: true, keep: true,
  coin: { name: $t('불씨'), icon: '🔥', hearts: 0 },
  earn: { day: 15, pet: 5, pile: 7, luck: 0.15 },
  look: { weather: { meadow: { clear: 55, snow: 30, fog: 15 }, pond: { clear: 55, snow: 30, fog: 15 }, snow: { clear: 60, snow: 30, fog: 10 } }, cover: false, aurora: 1 },
  piles: [0, 6, 12, 18],
  build: { price: 30, prop: 'ev_lanterntower' },
  sky: { prop: 'ev_skylamp', max: 16 }, // 410 ⓐ: 14 -> 16 (22일 축제: 보통 3번 12-31 · 하루 1번 01-02에 마지막 풍등; 14면 12-29에 막혀 7일 못 띄움)
  ticketHearts: 30,
  // 255 B: ♥ prices (buyEv pays hearts; 불씨 are never spent), all 13 = 1,095, set so the 보통 player's 불씨 count in one run (3 visits a
  // day, 40 petting hearts) was ~70% of the sum over 14 days (255b.md, 765); over the 22-day run (408A) it is 1,180, ~108% (410 ⓐ, check-fest shop). p036 · p041 · p044 = 120 · 40 · 60 fixed (254 B Q1); the others 254 B's × 0.9, to 5
  shop: [{ prop: 'ev_lampfir', price: 160, kind: 'big' }, { prop: 'ev_blanket', price: 55, kind: 'small' }, { prop: 'tm_steplamp', price: 35, kind: 'small' }, { prop: 'tm_fishbell', price: 45, kind: 'small' },
    // 254 B: the rest of 등불 마을 (A2 7장 · 1-3); p036 · p041 · p044 were rewards only (248 C Q1) with no live reward to give them
    { prop: 'tm_stall', price: 110, kind: 'big' }, { prop: 'tm_drum', price: 90, kind: 'small' }, { prop: 'tm_moongate', price: 145, kind: 'big' }, { prop: 'tm_board', price: 55, kind: 'small' },
    { prop: 'tm_tops', price: 55, kind: 'small' }, { prop: 'tm_shadow', price: 125, kind: 'big' }, { prop: 'tm_wishtree', price: 120, kind: 'big' }, { prop: 'tm_cricket', price: 40, kind: 'small' },
    { prop: 'tm_goldfish', price: 60, kind: 'small' }],
  // 412 ①: only the at (불씨 needed) moved, the rewards as they were. The first four (풍등대 90: the 풍등 days, sky.max) kept; 125~290 x2
  // (once a day, 14~10 petting hearts: the 9th by 01-02 ~ 01-04); the last 330 -> 900 (보통 3번 12-31). tools/fest-sim410.mjs · check-fest path
  track: [{ at: 15, hearts: 20 }, { at: 35, hearts: 15 }, { at: 60, hearts: 30 }, { at: 90, prop: 'ev_skylamp', back: 30 }, { at: 250, hearts: 40 },
    { at: 330, ticket: 'glow' }, { at: 410, hearts: 50 }, { at: 490, prop: 'tm_paperlamps', back: 30 }, { at: 580, hearts: 60 }, { at: 900, prop: 'tm_moonlamp', back: 60 }],
  album: { name: $t('긴 밤의 등불'), prop: 'ev_lampframe', slots: [
    { id: 'tower', name: $t('석등 옆에서'), need: { prop: 'ev_lanterntower' } },
    { id: 'night', name: $t('등 켠 초원의 밤'), need: { hab: 'meadow', night: true } },
    { id: 'sky', name: $t('풍등 뜬 하늘'), need: { night: true, fly: true } },
    { id: 'snow', name: $t('눈 오는 날'), need: { sky: 'snow' } },
    { id: 'fir', name: $t('전나무 아래'), need: { prop: 'ev_lampfir' } },
    { id: 'newyear', name: $t('새해 첫 아침'), need: { date: '01-01', night: false } }] },
  news: $t('겨울 별빛 축제: 꺼진 등을 켜서 불씨를 모으고, 석등을 쌓고, 풍등을 띄워요'),
  mails: [{ id: 'start', title: $t('겨울 별빛 축제가 시작됐어요'), body: $t('오늘부터 새해 첫 주까지, 등불을 켜 봐요. 작은 선물을 보내요!'), rewards: { hearts: 45 } },
    { id: 'eve', day: festDay('12-24'), title: $t('따뜻한 밤 보내세요'), body: $t('오늘 밤도 등불 아래에서 쉬어 가요.'), rewards: { hearts: 10 } },
    { id: 'newyear', day: festDay('01-01'), title: $t('새해 엽서'), body: $t('새해 복 많이 받으세요! 올해도 함께해요.'), rewards: { hearts: 30 } }] };
if (FEST) EVENTS.push(LANTERN);
// </fest243>
// inbox 41 C 출석부: one slot a day (dayOf), the next one even after days away (no penalty), back to 1 after 7. eggs: plain nest
// eggs (rules give: the habitat's odds, its pity). The 7th adds the next of ATTEND_PROPS, the 7 in turn
// 15-2 이벤트 치장 (EVENTS shop wear): bought with an event's coins, put on in its 옷장 (rules.js evWear), kept after it ends. Drawn as
// the base secret accessory's model and fit in their own colours (animals/figure.js); never in ACCESSORIES (the hatch's draw)
export const EV_ACC = {
  ev_beanie: { name: $t('첫눈 털모자'), base: 'beanie', colors: { body: '#e0574c', accent: '#fbf7f0' } },
  ev_scarf: { name: $t('첫눈 목도리'), base: 'scarf', colors: { body: '#5fb3a5', accent: '#fbf7f0' } },
  // 86-3마: a visiting guest's hat (guests-data.js guestWear, never sold): the straw hat in tomato red, away from every hat guest's body (Lab ΔE >= 40,
  // the straw was 21~40), and never smaller than `min` of the head slot (a rabbit's is 0.42, between its ears: it read as a bun)
  g_hat: { name: $t('손님 모자'), base: 'strawhat', colors: { body: '#e8553d', accent: '#fbf7f0' }, min: 0.9 },
  g_band: { name: $t('손님 반다나'), base: 'bandana', colors: { body: '#e8553d' } }, // 86-3마: the blue bandana on the grey penguin was ΔE 39.6
};
export const ATTEND = [{ hearts: 20 }, { hearts: 30 }, { eggs: 1 }, { hearts: 30 }, { hearts: 45 }, { eggs: 1 }, { hearts: 50 }]; // 227 A: 사탕 2·3 as ♥30·♥45 (사탕 1 = ♥15)
// 93-2 첫 주 선물: a new save's first 7 출석 slots instead of ATTEND (then ATTEND as before); slot 1 is given when the game
// begins (rules weekStart), so the next day's first visit is slot 2, the legendary egg (93-1). Days away wait (no reset).
// legendNow: gift legendary eggs (no pity) that hatch at once; heroEggs: gift heroic eggs; freeExp: a free 땅 넓히기 step in the
// first habitat; clue: 신수 단서 (the campfire, free, if the save has none, while the firemane has not settled: the story's first page
// is the fire prints beside it; 199 A: after, one clue for the mythic going, rules.js mythStep)
export const WEEK1 = [{ hearts: 30 }, { legendNow: 1 }, { prop: 'att_rainbow' }, { eggs: 2 }, { freeExp: 1 }, { heroEggs: 1 }, { hearts: 50, clue: 1 }];
export const ATTEND_PROPS = ['att_sunflower', 'att_birdhouse', 'att_balloons', 'att_wcan', 'att_signpost', 'att_cart', 'att_rainbow'];
// 13-1 산책: where a walk goes (picked when it leaves) and the postcard's line ({n} the friend's name, {이/가} its josa).
// The picture of each is ui/stroll.js SCENES
export const STROLL_PROPS = ['walk_cairn', 'walk_acorn', 'walk_pinecone', ...(YARD ? ['walk_stump', 'walk_nest', 'walk_leaf', 'walk_clover'] : [])]; // 184 ④: more under ?yard
export const PLACES = [
  { id: 'brook', name: $t('시냇가'), lines: [$t('{n}{이/가} 시냇물에 발을 살짝 담갔어요'), $t('{n}{은/는} 징검다리를 하나씩 건넜어요'), $t('{n}{이/가} 물소리를 들으며 낮잠을 잤어요')] },
  { id: 'flowers', name: $t('꽃밭'), lines: [$t('{n}{이/가} 노란 꽃 냄새를 맡았어요'), $t('{n}{은/는} 나비를 따라 한참 걸었어요'), $t('{n}{이/가} 꽃잎 하나를 등에 얹고 왔어요')] },
  { id: 'hill', name: $t('바람 언덕'), lines: [$t('{n}{은/는} 언덕 꼭대기에서 바람을 맞았어요'), $t('{n}{이/가} 언덕을 데굴데굴 굴러 내려왔어요'), $t('{n}{이/가} 구름 모양을 세어 봤어요')] },
  { id: 'forest', name: $t('숲길'), lines: [$t('{n}{은/는} 도토리를 하나 주웠어요'), $t('{n}{이/가} 나무 그늘에서 쉬었어요'), $t('{n}{은/는} 다람쥐와 눈이 마주쳤어요')] },
  { id: 'lake', name: $t('호숫가'), lines: [$t('{n}{은/는} 호수에 비친 자기 얼굴을 봤어요'), $t('{n}{이/가} 오리배가 떠가는 걸 구경했어요'), $t('{n}{이/가} 노을이 질 때까지 앉아 있었어요')] },
  { id: 'path', name: $t('들판 오솔길'), lines: [$t('{n}{은/는} 오솔길 끝까지 가 봤어요'), $t('{n}{이/가} 울타리 너머를 기웃거렸어요'), $t('{n}{은/는} 풀밭에서 네잎클로버를 찾았어요')] },
];
// 14-1 신수 (神獸): its own rank, apart from RARITIES and SPECIES (so no nest egg, no 보관함, no seat, no walk: rules.js S.myth).
// 152 D: a habitat may have several; each its own call in S.myth[id]. 199 A (188): one at a time, picked evenly from the open
// ones (rules.js mythPick), no order. step: a clue may be given from outside (rules.js mythStep, 190 A4)
// clues: its 단서 3 (the stage 'altar' till all are done). The meadow's first. 신수의 부름 (rules.js mythTick, ui/myth.js): fire prints -> a campfire's night -> burnt
// hoofprints (page 1 + the 옛 제단) -> the altar's 3 (`hair` from a walk to `place`, `scenes` 놀이 장면, a 큰 소품 placed) -> 부르기
// -> that night it comes -> a guest PACE myth.guest days -> it settles. pages: the story, page i shown when step i is done
export const MYTHIC = [{
  id: 'firemane', name: $t('불갈기 천리마'), habitat: 'meadow', clues: ['hair', 'play', 'big'], step: 1, hair: $t('붉은 갈기 털'), scenes: 3,
  model: { file: 'assets/models/myth_firemane157.glb', h: 2.517, r: 0.389, seg: [-0.43, 0.934], legs: { hip: 0.8432, foot: 0.165, x: [0.4, -0.42], z: 0.19 } }, // tools/bake-mythic.mjs prints these
  place: { id: 'firehill', name: $t('불의 언덕'), lines: [$t('{n}{은/는} 따뜻한 언덕에서 붉은 털 한 가닥을 물고 왔어요'), $t('{n}{이/가} 언덕의 그을린 풀밭을 한참 냄새 맡았어요'), $t('{n}{은/는} 언덕 꼭대기에서 불씨 같은 털을 찾았어요')] },
  tales: { at: $t('옛 제단'), // 14-2 이야기 카드 (game/story.js): its coming, its settling
    meet: [$t('하늘에서 불씨 하나가 천천히 내려왔어요.'), $t('제단의 불 세 개가 한꺼번에 환해졌어요.'), $t('동물들이 모두 고개를 들고 바라봤어요.')],
    settle: [$t('며칠 동안 들판을 함께 달렸어요.'), $t('이제 불갈기 천리마는 손님이 아니에요.'), $t('획득! 오늘부터 초원에서 살아요.')] },
  pages: [
    [$t('모닥불 곁에 그을린 발굽 자국이 남았어요.'), $t('자국을 따라가 보니 풀숲에 오래된 돌 제단이 있었어요.'), $t('이 들판을 아는 누군가가 다시 오고 싶은 것 같아요.')],
    [$t('불의 언덕에서 붉은 갈기 털을 찾았어요.'), $t('아직도 손에 따뜻해요. 제단에 첫 불이 켜졌어요.')],
    [$t('동물들이 노는 소리가 들판 가득 퍼졌어요.'), $t('즐거운 소리를 좋아하는 손님이래요. 두 번째 불이 켜졌어요.')],
    [$t('들판에 큰 놀거리가 생겼어요.'), $t('머물 곳이 있다는 걸 알았나 봐요. 세 번째 불이 켜졌어요.')],
    [$t('불갈기 천리마가 들판에 머물기로 했어요.'), $t('아침이면 들판을 한 바퀴 달리고, 밤이면 들판을 환히 밝혀 줘요.')],
  ],
}];
// 152 D / 158 (160 A 공개): the next ones, after the firemane settled, each the firemane's steps in its own way (docs/reports/152d.md
// 「부름 안」, inbox 158). 발견: its prints tapped (seen and got at once: their window opens from that spot, the snow has no altar).
// clues (rules.js mythTick / strollBack / mythLuck / mythFind): [0] a walk of one of the habitat's friends; the unicorn's horn a pet
// of a meadow friend (luck once a day, sure on the pity-th day: pd the day it rolled, pn the days rolled), its ring `need` of `ring`
// props in the meadow; the white deer's frost `scenes` 놀이 장면 with a snow friend in them, its jade a tap on the glint by the snow
// drift. 부르기 only at night (`dawn`: it comes at the next 06:00, else at once), a guest `guest` days, then it settles.
// fig: the game figure it is (materials.js 152 B / 152 C looks; not a SPECIES variant, so no egg, no VL). cl: each clue's name,
// hint and where its 「가 보기」 goes. say: its own lines. tales: one card, its settling
export const MYTHIC152 = [
  { id: 'unicorn', name: $t('유니콘'), habitat: 'meadow', clues: ['feather', 'horn', 'ring'], step: 1, guest: 6, dawn: true, luck: 0.25, pity: 3,
    ring: ['flowers', 'tulips', 'flowermound', 'pinwheel', 'gazebo', 'carousel'], need: 3,
    fig: { sp: 'horse', v: { id: 'unicorn', rarity: 'legendary', mat: 'unicorn152', effect: 'goldglints' } },
    cl: [[$t('금빛 깃털'), $t('초원 동물을 산책 보내면 물어 와요'), 'walk'], [$t('진주 뿔 조각'), $t('초원 동물을 쓰다듬다 보면 반짝이며 떨어져요 (하루 한 번)'), ''],
      [$t('꽃 고리'), $t('꽃밭·튤립·꽃 둔덕·바람개비·정자·회전 놀이기구를 초원에 3개 놓아요'), 'decor']],
    say: { where: $t('새벽 꽃밭에 무언가 남아 있어요'), seen: $t('누군가 꽃을 밟지 않고 지나갔어요'), call: $t('오르골을 감는다'), night: $t('밤이 되면 오르골을 감을 수 있어요'),
      called: $t('새벽에 꽃밭으로 찾아와요'), came: $t('유니콘이 꽃밭에 찾아왔어요'), happy: $t('유니콘이 기분 좋아해요') },
    tales: { at: $t('꽃밭'), settle: [$t('오르골 소리를 따라 새벽 꽃밭에 왔어요.'), $t('엿새 동안 꽃밭을 함께 걸었어요.'), $t('유니콘 획득! 이제 초원에서 살아요.')] },
    pages: [
      [$t('새벽 꽃밭에 진주빛 말굽 자국이 났어요.'), $t('자국 끝에 작은 무지개가 걸려 있었어요.'), $t('누군가 꽃을 하나도 밟지 않고 지나갔나 봐요.')],
      [$t('산책 간 동물이 금빛 깃털 하나를 물고 왔어요.'), $t('햇빛에 비추니 무지갯빛이 돌아요. 첫 번째 단서예요.')],
      [$t('쓰다듬던 동물 곁에 진주 뿔 조각이 반짝 떨어졌어요.'), $t('아주 작은데 따뜻해요. 두 번째 단서예요.')],
      [$t('초원에 예쁜 것들이 동그랗게 모였어요.'), $t('꽃 고리를 좋아하는 손님이래요. 세 번째 단서예요.')],
      [$t('유니콘이 초원에 머물기로 했어요.'), $t('날개를 접고 꽃밭 사이를 천천히 걸어요.')],
    ] },
  { id: 'baengnok', name: $t('백록'), habitat: 'snow', clues: ['bell', 'frost', 'jade'], step: 1, guest: 6, scenes: 3,
    fig: { sp: 'reindeer', v: { id: 'baengnok', rarity: 'legendary', mat: 'baengnok152' } },
    cl: [[$t('은방울'), $t('설원 동물을 산책 보내면 주워 와요'), 'walk'], [$t('상고대 꽃'), $t('설원 동물이 나오는 놀이 장면을 3개 모아요 (본 것도 세요)'), 'scenes'],
      [$t('옥빛 뿔 조각'), $t('눈 더미 곁에서 옥빛이 반짝이는 곳을 눌러 봐요'), '']],
    say: { where: $t('새로 내린 눈 위에 무언가 남아 있어요'), seen: $t('흰 발자국이 숲 쪽으로 사라졌어요'), call: $t('방울을 흔든다'), night: $t('밤이 되면 방울을 흔들 수 있어요'),
      called: $t('방울 소리를 따라 곧 찾아와요'), came: $t('백록이 설원에 찾아왔어요'), happy: $t('백록이 기분 좋아해요') },
    tales: { at: $t('설원'), settle: [$t('방울 소리를 듣고 눈 덮인 밤길을 걸어왔어요.'), $t('옛이야기에서는 한라산 꼭대기 못에 흰 사슴이 물을 마시러 내려왔대요.'), $t('백록 획득! 이제 설원에서 살아요.')] },
    pages: [
      [$t('새로 내린 눈 위에 흰 사슴 발자국이 줄지어 났어요.'), $t('발자국은 숲 쪽으로 가다 사라졌어요.'), $t('추운 곳을 잘 아는 누군가가 지나간 것 같아요.')],
      [$t('산책 간 동물이 은방울 하나를 주워 왔어요.'), $t('흔들면 맑은 소리가 나요. 첫 번째 단서예요.')],
      [$t('설원 동물들이 노는 모습이 사진첩에 쌓였어요.'), $t('그 위에 상고대 꽃이 피었어요. 두 번째 단서예요.')],
      [$t('눈 더미 곁에서 옥빛 뿔 조각을 찾았어요.'), $t('차갑고 맑아요. 세 번째 단서예요.')],
      [$t('백록이 설원에 머물기로 했어요.'), $t('밤이면 뿔 끝이 은은하게 빛나요.')],
    ] },
];
MYTHIC.push(...MYTHIC152); // 160 A: public (user OK 11/19), the call 158
// inbox 41 D 첫날 할 일: shown on the first `days` days of a game (dayOf, from S.since) as a small list under the top bar. Each
// task done once gives its hearts; all of them the `prop` (a 선물 prop) and `hearts` (227 A: was 사탕 2, as ♥30). What counts: rules.js FIRST_V
// 꾸미기 › 큰 소품 탭 (ui/decor.js TABS; first.js 「다음은 큰 소품」)
export const BIGS = 'gazebo duckhouse barn windmill greenhouse treehouse well arch picnic falls lighthouse waterpav igloo mushroom tunnel snowslide carousel gym balloon tower waterwheel';
export const FIRST = { days: 3, prop: 'firstday', hearts: 30, tasks: [
  { id: 'hatch', text: $t('알 3번 부화하기'), n: 3, hearts: 15 },
  { id: 'pet', text: $t('동물 5번 쓰다듬기'), n: 5, hearts: 10 },
  { id: 'prop', text: $t('소품 하나 놓기'), n: 1, hearts: 15 },
  { id: 'photo', text: $t('사진 한 장 찍기'), n: 1, hearts: 10 },
  { id: 'codex', text: $t('도감 열어 보기'), n: 1, hearts: 10 }] };
// 236 B (?tut228, tutorial-2.md 4-1): the 이정표 판's own rows beside FIRST's hatch · prop · photo (FIRST untouched). Each once (rules
// first2Check: S.first['f2:' + id] = when); all the board's rows (7; 4 without G190's ser · req · swap): FIRST2.hearts once (S.first['f2:all']).
// days: how long the line leads on top (never shown as a date, Q19); a row not done by then can still be done (Q3 나)
export const FIRST2 = { days: 7, hearts: 20, praise: 2, tasks: [ // praise: ♥ for each first-day step done by hand, once (rules tutPraise, 7-1)
  { id: 'yard', text: $t('나의 뜰 가 보기'), hearts: 5 },
  { id: 'ser', text: $t('시리즈 칸 3개 채우기'), hearts: 10, g190: 1 },
  { id: 'req', text: $t('첫 의뢰 들어주기'), hearts: 5, g190: 1 },
  { id: 'swap', text: $t('토큰으로 교환해 보기'), hearts: 10, g190: 1 }] };
// 28-5 소품 색: each prop's palette (pal: its own, else toy; rails none). 0: as made; the rest: the key colour of its model turned
// to that one (meadow/props.js recolor). 크기: sz 0 보통, 1 작게, 2 크게, 3 아주 크게 (its model, footprint and cells x sizeF)
export const PALETTES = {
  toy: [[$t('원래')], [$t('빨강'), '#e5584a'], [$t('파랑'), '#4f8fe0'], [$t('노랑'), '#f2c84b'], [$t('초록'), '#6cbf5a'], [$t('분홍'), '#f39ac0'], [$t('민트'), '#7fd6c0', 1], [$t('라벤더'), '#b49ee6', 1]],
  wood: [[$t('원래')], [$t('밝은 나무'), '#e3b77f'], [$t('짙은 나무'), '#8f5f3c'], [$t('하얀 칠'), '#f1ece2'], [$t('벚나무'), '#c97d5d', 1]],
  stone: [[$t('원래')], [$t('밝은 돌'), '#dcd8d0'], [$t('짙은 돌'), '#7f7c79'], [$t('분홍 돌'), '#d9b3ad', 1]],
  leaf: [[$t('원래')], [$t('연두'), '#a8d65a'], [$t('단풍'), '#e9873e'], [$t('노랑'), '#f0cf4a'], [$t('은빛'), '#c9d3c8', 1]],
};
export const paletteOf = P => P && !P.rail && !P.stamp ? PALETTES[P.pal ?? 'toy'] : null;
export const SIZES = [$t('보통'), $t('작게'), $t('크게'), $t('아주 크게')];
// its size factor: 작게 / 크게 take its footprint (2r across, rounded to cells) a cell down / up, x0.75 or less / x1.3..1.7
// (a small one, for the top spots, x1.6 at most: bigger hits the next spot); one a cell across stays 1 cell at 작게 (x0.75), a thin
// one (r under about .45) at 크게 too. inbox 42 F-3 아주 크게: x2 (a small one then stands on the ground only, not on a top spot)
// inbox 42 C2: k, a big prop's own growth (its model and r as built x k, then x its size)
const sizeF0 = (P, sz) => { if (!P) return 1; const k = P.k || 1; if (!sz) return k; if (sz === 3) return 2 * k; const n = Math.max(1, Math.round(2 * P.r * k));
  return k * (sz === 1 ? (n > 1 ? Math.min(0.75, (n - 0.52) / (2 * P.r * k)) : 0.75) : Math.min(P.small ? 1.6 : 1.7, Math.max(1.3, (n + 0.52) / (2 * P.r * k)))); };
// 194 0-2 (9-3, ?s186 only: band and h are set by apply186): 크게 / 아주 크게 stop at the top of its band (the save's sz stays)
export const sizeF = (P, sz) => { const f = sizeF0(P, sz); return sz >= 2 && P?.band && P.band !== 'x' && P.h ? Math.min(f, Math.max(P.k || 1, (BANDS[P.band]?.[1] ?? 9) * H186() / P.h)) : f; }; // an unknown band: no clip
export const sizable = P => !!P && !P.rail && !P.use && !P.stamp && !(P.open && P.shelter); // play props (their seats), rails, the gazebo (who fits under it) keep their size
// 28-2 「소품 쓰기」: the play props each species uses now and then (src/animals/play.js; one too big for a prop passes it by)
export const USES = { // 42 F-2: + the big props (tunnel ... snowslide) at the end of each
  horse: 'feeder campfire tunnel', cow: 'feeder campfire tunnel', sheep: 'feeder campfire ball train tunnel tower gym carousel', pig: 'feeder campfire ball hammock slide train tunnel tower gym carousel',
  rabbit: 'swing slide seesaw feeder campfire ball hammock train tunnel tower gym carousel balloon', chicken: 'swing slide seesaw feeder campfire ball train tunnel tower gym carousel balloon',
  duck: 'fountain', swan: 'fountain', flamingo: 'fountain campfire tunnel', turtle: 'slide feeder campfire train tunnel gym carousel balloon',
  otter: 'swing slide ball hammock campfire train tunnel tower gym carousel', capybara: 'hammock feeder campfire seesaw ball train tunnel tower gym carousel',
  penguin: 'slide seesaw ball campfire train tunnel gym carousel balloon snowslide', polarBear: 'campfire tunnel', seal: 'ball campfire hammock tunnel snowslide',
  arcticFox: 'swing slide seesaw ball hammock campfire train tunnel tower gym carousel balloon snowslide', reindeer: 'feeder campfire tunnel', snowyOwl: 'swing seesaw campfire tunnel tower balloon snowslide',
  triceratops: 'feeder campfire ball tunnel', brachiosaurus: 'feeder campfire', stegosaurus: 'feeder campfire tunnel', ankylosaurus: 'feeder campfire ball tunnel',
  tRex: 'feeder campfire ball tunnel', parasaurolophus: 'feeder campfire ball tunnel', // 14-3; 330 ②: the sixth as the triceratops
};

// 13-2 놀이 장면 도감: what friends do with a play prop (USES) or with each other (walk.js social), watched on screen. One registers
// the first time it is seen (hearts: PACE scene). prop: the play prop's kind (play.js), sp: that species only, n: that many on the
// prop at once, night: true after dark, false by day only, social: walk.js's kind (greet, follow, tag, herd, nap). hint: the "?" cell's line
export const SCENES = [
  { id: 'swing_rabbit', name: $t('토끼의 그네'), prop: 'swing', sp: 'rabbit', hint: $t('그네 근처에서 귀가 긴 동물이…') },
  { id: 'swing_chicken', name: $t('닭의 그네'), prop: 'swing', sp: 'chicken', hint: $t('그네 위에서 깃털이 팔랑…') },
  { id: 'slide_pig', name: $t('돼지의 미끄럼'), prop: 'slide', sp: 'pig', hint: $t('미끄럼틀에서 분홍빛 동물이…') },
  { id: 'slide_otter', name: $t('수달의 미끄럼'), prop: 'slide', sp: 'otter', hint: $t('물가 동물이 미끄럼틀을…') },
  { id: 'seesaw_two', name: $t('둘이 시소'), prop: 'seesaw', n: 2, hint: $t('시소는 혼자서는 못 타요…') },
  { id: 'hammock_capybara', name: $t('카피바라의 해먹'), prop: 'hammock', sp: 'capybara', hint: $t('느긋한 연못 동물이 해먹에…') },
  { id: 'hammock_seal', name: $t('물범의 해먹'), prop: 'hammock', sp: 'seal', hint: $t('설원의 동그란 동물이 해먹에…') },
  { id: 'hammock_night', name: $t('해먹에서 밤잠'), prop: 'hammock', night: true, hint: $t('밤에 해먹이 살랑…') },
  { id: 'fountain_duck', name: $t('오리의 분수 물놀이'), prop: 'fountain', sp: 'duck', hint: $t('연못 분수에서 꽥꽥…') },
  { id: 'fountain_swan', name: $t('백조의 분수'), prop: 'fountain', sp: 'swan', hint: $t('분수 둘레를 하얀 목이…') },
  { id: 'fountain_flamingo', name: $t('플라밍고의 분수'), prop: 'fountain', sp: 'flamingo', hint: $t('분수 옆에 긴 다리가…') },
  { id: 'ball_sheep', name: $t('양의 공놀이'), prop: 'ball', sp: 'sheep', hint: $t('굴리는 공을 폭신한 동물이…') },
  { id: 'ball_penguin', name: $t('펭귄의 공놀이'), prop: 'ball', sp: 'penguin', hint: $t('설원에서 공을 뒤뚱뒤뚱…') },
  { id: 'feeder_horse', name: $t('말의 먹이통'), prop: 'feeder', sp: 'horse', hint: $t('먹이통에 갈기 달린 동물이…') },
  { id: 'feeder_three', name: $t('먹이통 모임'), prop: 'feeder', n: 3, hint: $t('먹이통에 셋이 모이면…') },
  { id: 'campfire_three', name: $t('모닥불에 셋이'), prop: 'campfire', n: 3, hint: $t('모닥불을 셋이 둘러싸면…') },
  { id: 'campfire_night', name: $t('밤 모닥불'), prop: 'campfire', night: true, hint: $t('밤에 모닥불 근처에서…') },
  { id: 'campfire_reindeer', name: $t('순록의 모닥불'), prop: 'campfire', sp: 'reindeer', hint: $t('뿔 달린 동물이 불 앞에…') },
  { id: 'train_ride', name: $t('기차 타기'), prop: 'train', hint: $t('장난감 기차가 다닐 때…') },
  { id: 'tunnel_cow', name: $t('소의 터널'), prop: 'tunnel', sp: 'cow', hint: $t('풀 터널로 얼룩무늬가…') },
  { id: 'tunnel_polarBear', name: $t('북극곰의 터널'), prop: 'tunnel', sp: 'polarBear', hint: $t('유체일 때만 터널에 쏙 들어가는 하얀 동물이…') },
  { id: 'tower_up', name: $t('전망대 오르기'), prop: 'tower', hint: $t('전망대 꼭대기에서…') },
  { id: 'gym_play', name: $t('큰 놀이터'), prop: 'gym', hint: $t('큰 놀이터 위에서…') },
  { id: 'carousel_ride', name: $t('회전 놀이기구'), prop: 'carousel', hint: $t('빙글빙글 도는 것에…') },
  { id: 'balloon_fox', name: $t('북극여우의 열기구'), prop: 'balloon', sp: 'arcticFox', hint: $t('열기구 바구니에 꼬리가 풍성한…') },
  { id: 'snowslide_penguin', name: $t('펭귄의 눈 미끄럼'), prop: 'snowslide', sp: 'penguin', hint: $t('눈 언덕을 배로…') },
  { id: 'greet', name: $t('코 맞대기'), social: 'greet', hint: $t('두 동물이 가까이 다가가면…') },
  { id: 'follow', name: $t('졸졸 따라가기'), social: 'follow', hint: $t('한 동물 뒤를 다른 동물이…') },
  { id: 'tag', name: $t('술래잡기'), social: 'tag', hint: $t('깡충 뛰더니 쫓아가요…') },
  { id: 'herd', name: $t('줄지어 걷기'), social: 'herd', hint: $t('같은 종 동물이 여럿이면…') },
  { id: 'nap', name: $t('같이 낮잠'), social: 'nap', night: false, hint: $t('낮에 동물들이 모여 누우면…') },
  { id: 'nap_night', name: $t('밤에 모여 자기'), social: 'nap', night: true, hint: $t('밤이 되면 동물들이…') },
  { id: 'snowball', name: $t('눈싸움'), social: 'snowball', hint: $t('눈 쌓인 날 두 동물이 마주 보면…') }, // 15-2: on snow (the snow habitat, or 첫눈's cover)
];

// 23-1 소품 세트: every small prop is in one. A level opens a set (BALANCE.level.unlock); the garden set is there from the start.
// 23-2 puts a little show on a habitat where a whole set is placed (looks only).
export const SETS = [
  { id: 'garden', name: $t('정원'), props: ['flowers', 'tulips', 'path', 'bench'] },
  { id: 'ranch', name: $t('목장'), props: ['fence', 'hay', 'trough', 'vane'] },
  { id: 'woods', name: $t('숲속'), props: ['tallgrass', 'stones', 'mushrooms', 'log'] },
  { id: 'water', name: $t('물가'), props: ['lily', 'duckhouse', 'boat', 'stepping'] },
  { id: 'night', name: $t('밤빛'), props: ['lantern', 'jar', 'mushlamp', 'starlamp'] },
  { id: 'play', name: $t('놀이터'), props: ['swing', 'pinwheel', 'mailbox', 'gazebo'] },
  { id: 'friends', name: $t('놀이 소품'), props: ['seesaw', 'ball', 'hammock', 'feeder', 'campfire'] }, // 28-2 (its level: PACE play)
  { id: 'toys', name: $t('누르는 장난감'), props: ['musicbox', 'bubbles', 'lights', 'fireworks', 'pinhill', 'bell'] }, // 28-3 (its level: PACE play)
  { id: 'train', name: $t('장난감 기차'), props: ['rail', 'railcurve', 'railfork', 'railbridge'] }, // 28-4 (its level: PACE play)
  { id: 'home', name: $t('집 꾸미기'), props: ['table', 'shelf', 'platform', 'doll'] }, // 28-5 (its level: PACE play)
  { id: 'land', name: $t('언덕과 웅덩이'), props: ['hillock', 'puddle', 'flowermound', 'rockmound'] }, // 28-6 지형 도장 (a level each: PACE play)
  { id: 'snow', name: $t('설원'), props: ['snowman', 'igloo', 'sled', 'icelamp'] }, // 25-1: no level of its own, the snow habitat is its gate
  { id: 'dino', name: $t('공룡 정글'), props: ['cycad', 'dinonest', 'lavalamp', 'ribs'] }, // 14-3: as the snow's, the dino habitat is its gate
];

// 22-1 「처음부터 놓인 소품」: each habitat's own trees, bushes, rocks and wildflower clusters (not the forest past the fence,
// nor the stones of the stream and the shore), saved as props (nat: 1, s: size, v: colour) the first time a habitat (or a band
// of 땅 넓히기) opens, so they can be moved, cut (put away) and planted again. Never sold, not counted in decorCap, no effect.
// r, h: footprint and height at size 1 (meadow/props.js kit). open: animals walk through it.
// inbox 42 C2: kit() (meadow/props.js) plants each kind this much bigger than its shapes, so a size-1 tree is 2.3 adult horses
export const NAT_K = { tree: 1.6, pine: 2, bush: 1.25, rock: 1.5 };
export const NATURE = [
  { id: 'tree', name: $t('나무'), r: 1.7 * NAT_K.tree, h: 4.8 * NAT_K.tree },
  { id: 'bush', name: $t('덤불'), r: 0.9 * NAT_K.bush, h: 1.25 * NAT_K.bush },
  { id: 'rock', name: $t('바위'), r: 1.05 * NAT_K.rock, h: NAT_K.rock },
  { id: 'wildflowers', name: $t('들꽃 무리'), r: 0.9, h: 0.45, open: true },
  { id: 'snowpine', name: $t('눈 덮인 전나무'), r: 1.3 * NAT_K.pine, h: 3.6 * NAT_K.pine }, // 25-1: the snow's trees
  { id: 'treefern', name: $t('나무고사리'), r: 1.3 * NAT_K.tree, h: 3.4 * NAT_K.tree }, // 14-3: the dino jungle's trees
];
// 22-1 땅 칠하기: a brush per grid cell (1 x 1 on the first board), stored as its index; looks only (animals walk as before)
export const BRUSHES = [{ id: 'grass', name: $t('풀'), c: '#86bf45', hab: ['meadow', 'pond', 'dino'] }, { id: 'dirt', name: $t('흙길'), c: '#e2bf86', hab: ['meadow', 'pond', 'dino'], way: 1 }, { id: 'sand', name: $t('모래'), c: '#efdcaa', hab: ['meadow', 'pond', 'dino'] }, { id: 'gravel', name: $t('자갈'), c: '#c4bdb0' }, { id: 'bloom', name: $t('꽃밭'), c: '#7cb843', hab: ['meadow', 'pond', 'dino'] },
  { id: 'snow', name: $t('눈'), c: '#f4f6fa', hab: ['snow'] }, { id: 'ice', name: $t('얼음'), c: '#cfe6f2', hab: ['snow'] },
  // 28-6: drawn along the cells, joined to the next ones: paths (way: terrain.js, with 흙길) and lines that stand (stand: lines.js;
  // animals go round them, props keep off them)
  { id: 'stonepath', name: $t('돌길'), c: '#cfc8bb', way: 1 }, { id: 'plank', name: $t('나무판길'), c: '#c99a63', way: 1 },
  { id: 'fenceline', name: $t('울타리'), c: '#c88a4b', stand: 1 }, { id: 'wall', name: $t('돌담'), c: '#a8a39a', stand: 1 }]; // c: the ground colour (terrain.js)
// 25-1 hab: the habitats a brush paints in (none: all). 자갈 everywhere; 풀·흙길·모래·꽃밭 not on the snow (14-3: on the dino jungle too); 눈·얼음 only there
if (YARD) BRUSHES.push({ id: 'water', name: $t('물'), c: '#8ccbe0', hab: ['yard'] }); // 182 ④: 11, shallow water to look at (terrain.js uPC.a)
// 195 B-8 1-1 (?yard) 이어지는 소품 (decor-redesign.md 5-3 ②): 12 생울타리 (stands, 0.45 H), 13 다리 (open: walked over, props keep
// off; water under it where it crosses water, terrain.js), 14 문 (open: in a fence, wall or hedge line, dressed as that line; two
// side by side a 2-cell gate). Drawn in lines.js. A brush is saved by its index (layout.js ver 4): the theme's 15..18, the tufts' 19, 20
if (YARD) BRUSHES.push({ id: 'hedge', name: $t('생울타리'), c: '#6fa04a', hab: ['yard'], stand: 1 }, { id: 'bridge', name: $t('나무다리'), c: '#c99a63', hab: ['yard'] },
  { id: 'gate', name: $t('문'), c: '#e2b27a', hab: ['yard'] });
// 194-7 (?th194) 테마 색 체계 (5-3 ⑥): six colours a theme's pieces wear (주 · 보조 · 포인트 · 나무 · 돌 · 빛). One theme for the trial;
// its pieces read these (lines.js, props.js); a record's own th (1-4) comes later
export const THEMES = [{ id: 'forest', name: $t('숲속 오두막'), pal: { main: '#8b5a36', sub: '#7aa545', point: '#d6503c', wood: '#e9c38c', stone: '#bdb4a4', light: '#ffc66e' },
  pieces: ['logfence', 'loggate', 'stepstone', 'th_hanglamp', 'th_woodshed', 'leaves', 'th_logchair'] }];
// the theme's pieces, behind the flag: brushes 15..18 after the yard's (195 B-8: were 12..15; trial saves only), props as any (band, h: decor-redesign.md 2, H 4.08).
// Saved by number (brushIn): pushed here, in this order, so the brushes after them keep theirs (405: the flag and its 4 empty places gone)
if (YARD) BRUSHES.push({ id: 'logfence', name: $t('통나무 울타리'), c: '#8b5a36', hab: ['yard'], stand: 1, th: 'forest' }, { id: 'loggate', name: $t('통나무 울타리 문'), c: '#d6503c', hab: ['yard'], stand: 1, th: 'forest' },
  { id: 'stepstone', name: $t('디딤돌 길'), c: '#bdb4a4', hab: ['yard'], th: 'forest' }, { id: 'leaves', name: $t('낙엽'), c: '#d98a3e', hab: ['yard'], th: 'forest' });
// <y360>
// 360 (?y360, only with ?d348 and ?yd247) 나의 뜰 테마 랜드마크, a trial: off in every build (build-web.mjs cuts every <y360> block and
// leaves game/yard360.js, habitat/yard360.js, ui/yard360.js, habitat/landmarks/ out). docs/design/myyard360.md 3.1.
// pieces: the play pieces (bought with hearts, counted for the stage; a brush counts once a cell is painted with it); extra: the
// dressing ones (event · paid later), never counted. LMS: the landmarks (th its theme, m its model in landmarks/winter.js a | b | c, ranch.js ra | rb | rc, garden.js ga | gb | gc or nightglow.js na | nb | nc, get how
// it is had: play = the theme's own, b3 = when that one is finished (안 가), event = its theme's event reward. ❓ 채팅 4: 임시)
export const Y360 = D348 && YD247 && G190; // release build: 405 C 나의 뜰
if (Y360) for (const p of PROPS) if (p.lm) p.price = p.list; // 363 D ③ (채팅 판정; y360 only, so ?d348 alone keeps ♥150 — 363 D ④, 검토 Opus 1): a landmark is out of the beta's prop discount (priceX): lm348 ♥300, not 150
if (Y360) THEMES.push({ id: 'winter', name: $t('겨울 마을'), pal: { main: '#eef3f8', sub: '#9fc6dd', point: '#e2626b', wood: '#c99a63', stone: '#c9d3dc', light: '#ffd37a' },
  pieces: ['snowman', 'igloo', 'sled', 'icelamp', 'snow', 'ice', 'wv_lamp', 'wv_bellhut', 'wv_bakery', 'wv_mailbox', 'wv_tree', 'wv_rink'], extra: ['ev_snowman', 'ev_igloo', 'ev_sled', 'ev_icelamp'], lms: ['aurora', 'crown', 'glacier'] });
// 369 ⑤ 겨울 마을 소품 6종 (the 360 mock's chips): the theme's own pieces, 12 with the snow set's 6 (stages at 4 · 8 · 12). Models in
// meadow/props.js villageModel (the aurora lighthouse's colours); list = the price as listed, price the beta's x as every prop (line
// above PROPS' end); band · h as the th_ ones (h at k 1). wv_: 0.86.1 / 0.88.0 do not have them (Y861.gone: their yard rows kept apart)
if (Y360) { const W = [{ id: 'wv_lamp', name: $t('줄무늬 가로등'), habitat: 'snow', price: 40, r: 0.5, light: true, band: 'C', h: 3.4, th: 'winter', glow: { r: 3.2, col: '#ffcf7a' } },
  { id: 'wv_bellhut', name: $t('종탑 오두막'), habitat: 'snow', price: 200, r: 2.2, light: true, band: 'D', h: 6.4, th: 'winter' },
  { id: 'wv_bakery', name: $t('눈 지붕 빵 가게'), habitat: 'snow', price: 220, r: 2.7, light: true, band: 'D', h: 4.6, th: 'winter' },
  { id: 'wv_mailbox', name: $t('눈 모자 우체통'), habitat: 'snow', price: 40, r: 0.5, band: 'C', h: 2.0, th: 'winter' },
  { id: 'wv_tree', name: $t('별 장식 트리'), habitat: 'snow', price: 120, r: 1.6, light: true, band: 'D', h: 5.1, th: 'winter' },
  { id: 'wv_rink', name: $t('얼음 스케이트장'), habitat: 'snow', price: 300, r: 3, band: 'A', h: 0.8, th: 'winter' }];
  for (const p of W) { p.list = p.price; p.price = Math.max(5, Math.round(p.price * P.priceX[p.price >= 100 ? 'big' : 'small'] / 5) * 5); }
  PROPS.push(...W); const g0 = Y861.gone; Y861.gone = id => g0(id) || id.startsWith('wv_'); }
// 371 ③ 목장 소품 12종: the ranch theme's own pieces (stages at 4 · 8 · 12), made the 369 way (meadow/props.js ranchModel, the ranch
// landmarks' colours); list, the beta's x, band · h as above. lms: none yet (the ranch landmark is the chat's pick, 372), so themeRow
// leaves the theme out (not pickable, no stage) until one is added (372: redbarn · pinmill · milkfarm). rv_: 0.86.1 / 0.88.0 do not have them (Y861.gone)
if (Y360) { const R = [{ id: 'rv_hay', name: $t('계단 건초 더미'), habitat: 'meadow', price: 40, r: 1.4, band: 'B', h: 1.65, th: 'ranch' },
  { id: 'rv_gate', name: $t('빗장 울타리 문'), habitat: 'meadow', price: 60, r: 2.0, band: 'B', h: 1.9, th: 'ranch' },
  { id: 'rv_pump', name: $t('펌프 물통'), habitat: 'meadow', price: 60, r: 1.7, band: 'B', h: 2.1, th: 'ranch' },
  { id: 'rv_milk', name: $t('우유통 받침'), habitat: 'meadow', price: 40, r: 1.25, band: 'A', h: 1.24, th: 'ranch' },
  { id: 'rv_vane', name: $t('양 풍향계 기둥'), habitat: 'meadow', price: 50, r: 1.0, band: 'D', h: 4.89, th: 'ranch' },
  { id: 'rv_coop', name: $t('사다리 닭장'), habitat: 'meadow', price: 150, r: 1.7, light: true, band: 'C', h: 2.96, th: 'ranch' },
  { id: 'rv_apples', name: $t('사과 상자'), habitat: 'meadow', price: 40, r: 1.3, band: 'A', h: 1.11, th: 'ranch' },
  { id: 'rv_cart', name: $t('호박 수레'), habitat: 'meadow', price: 120, r: 1.8, band: 'B', h: 1.7, th: 'ranch' },
  { id: 'rv_scarecrow', name: $t('밀짚모자 허수아비'), habitat: 'meadow', price: 60, r: 1.0, band: 'C', h: 2.76, th: 'ranch' },
  { id: 'rv_flowerfence', name: $t('꽃 화분 울타리'), habitat: 'meadow', price: 50, r: 2.0, band: 'A', h: 1.2, th: 'ranch' },
  { id: 'rv_strawchair', name: $t('짚단 의자'), habitat: 'meadow', price: 40, r: 0.65, band: 'A', h: 1.05, th: 'ranch' },
  { id: 'rv_shed', name: $t('하늘 지붕 창고'), habitat: 'meadow', price: 200, r: 2.2, light: true, band: 'C', h: 3.53, th: 'ranch' }];
  for (const p of R) { p.list = p.price; p.price = Math.max(5, Math.round(p.price * P.priceX[p.price >= 100 ? 'big' : 'small'] / 5) * 5); }
  PROPS.push(...R); const g0 = Y861.gone; Y861.gone = id => g0(id) || id.startsWith('rv_');
  THEMES.push({ id: 'ranch', name: $t('목장'), pal: { main: '#f3e3bd', sub: '#a4d67c', point: '#d9584c', wood: '#b98556', stone: '#d8d2c6', light: '#ffd27a' }, pieces: R.map(p => p.id), extra: [], lms: ['redbarn', 'pinmill', 'milkfarm'] }); }
// 378 ③ 정원 소품 12종: the garden theme's own pieces (stages at 4 · 8 · 12), made the 371 way (meadow/props.js gardenModel, the garden
// landmarks' colours); list, the beta's x, band · h as above (h: the model's measured top at k 1). gv_: 0.86.1 / 0.88.0 do not have them (Y861.gone)
if (Y360) { const G = [{ id: 'gv_archbench', name: $t('꽃 아치 벤치'), habitat: 'meadow', price: 120, r: 1.5, band: 'C', h: 3.13, th: 'garden' },
  { id: 'gv_cancart', name: $t('물뿌리개 수레'), habitat: 'meadow', price: 60, r: 1.4, band: 'B', h: 1.67, th: 'garden' },
  { id: 'gv_birdpost', name: $t('새집 기둥'), habitat: 'meadow', price: 60, r: 0.9, band: 'D', h: 5.15, th: 'garden' },
  { id: 'gv_stepping', name: $t('돌 징검다리'), habitat: 'meadow', price: 40, r: 1.9, band: 'A', h: 0.34, th: 'garden' },
  { id: 'gv_rosebush', name: $t('장미 덤불'), habitat: 'meadow', price: 50, r: 1.1, band: 'B', h: 1.77, th: 'garden' },
  { id: 'gv_pottower', name: $t('화분 탑'), habitat: 'meadow', price: 50, r: 0.8, band: 'C', h: 3.32, th: 'garden' },
  { id: 'gv_pondbridge', name: $t('작은 연못 다리'), habitat: 'meadow', price: 150, r: 2.2, band: 'B', h: 1.82, th: 'garden' },
  { id: 'gv_sundial', name: $t('해시계'), habitat: 'meadow', price: 50, r: 0.65, band: 'B', h: 1.77, th: 'garden' },
  { id: 'gv_flylamp', name: $t('나비 정원등'), habitat: 'meadow', price: 40, r: 0.5, light: true, band: 'C', h: 3.19, th: 'garden', glow: { r: 3.2, col: '#ffcf7a' } },
  { id: 'gv_flowercart', name: $t('꽃 손수레'), habitat: 'meadow', price: 60, r: 1.3, band: 'B', h: 1.66, th: 'garden' },
  { id: 'gv_lavender', name: $t('라벤더 화단'), habitat: 'meadow', price: 40, r: 1.3, band: 'A', h: 1.16, th: 'garden' },
  { id: 'gv_shed', name: $t('정원 창고'), habitat: 'meadow', price: 200, r: 1.9, light: true, band: 'C', h: 3.33, th: 'garden' }];
  for (const p of G) { p.list = p.price; p.price = Math.max(5, Math.round(p.price * P.priceX[p.price >= 100 ? 'big' : 'small'] / 5) * 5); }
  PROPS.push(...G); const g0 = Y861.gone; Y861.gone = id => g0(id) || id.startsWith('gv_');
  THEMES.push({ id: 'garden', name: $t('정원'), pal: { main: '#f4ecd8', sub: '#7cc46a', point: '#ff7b72', wood: '#d9a777', stone: '#d8d2c6', light: '#ffd27a' }, pieces: G.map(p => p.id), extra: [], lms: ['glasshouse', 'tierfountain', 'rosetower'] }); }
// 383 ① 밤빛 소품 12종: the nightglow theme's own pieces (stages at 4 · 8 · 12), made the 378 way (meadow/props.js nightModel, the nightglow
// landmarks' colours: glow-in-the-dark vinyl lit softly by night); list, the beta's x, band · h as above. nv_: not in 0.86.1 / 0.88.0 (Y861.gone)
if (Y360) { const N = [{ id: 'nv_glowstone', name: $t('야광 돌 무더기'), habitat: 'meadow', price: 40, r: 1.0, band: 'A', h: 1.01, th: 'nightglow', glow: { r: 2.1, col: '#8ff0d8' } },
  { id: 'nv_flyjar', name: $t('그루터기 반딧불 병'), habitat: 'meadow', price: 50, r: 0.6, light: true, band: 'B', h: 1.73, th: 'nightglow', glow: { r: 2.4, col: '#d9ff8a' } },
  { id: 'nv_moonbench', name: $t('달 벤치'), habitat: 'meadow', price: 120, r: 1.5, band: 'B', h: 2.02, th: 'nightglow' },
  { id: 'nv_starmobile', name: $t('별 모빌'), habitat: 'meadow', price: 60, r: 0.9, band: 'C', h: 3.3, th: 'nightglow' },
  { id: 'nv_mushlamp', name: $t('키다리 버섯 등'), habitat: 'meadow', price: 40, r: 0.7, light: true, band: 'C', h: 2.4, th: 'nightglow', glow: { r: 2.6, col: '#9dffcf' } },
  { id: 'nv_cloudswing', name: $t('구름 그네'), habitat: 'meadow', price: 150, r: 1.6, band: 'C', h: 3.44, th: 'nightglow' },
  { id: 'nv_starsteps', name: $t('별빛 디딤돌'), habitat: 'meadow', price: 40, r: 1.9, band: 'A', h: 0.23, th: 'nightglow', glow: { r: 1.1, col: '#c4b6ff' } },
  { id: 'nv_moonpond', name: $t('달 연못'), habitat: 'meadow', price: 150, r: 2.0, band: 'A', h: 1.03, th: 'nightglow' },
  { id: 'nv_telescope', name: $t('별 망원경'), habitat: 'meadow', price: 60, r: 0.8, band: 'B', h: 1.88, th: 'nightglow' },
  { id: 'nv_glowflowers', name: $t('야광 꽃밭'), habitat: 'meadow', price: 50, r: 0.9, band: 'A', h: 1.16, th: 'nightglow', glow: { r: 2, col: '#a9c4ff' } },
  { id: 'nv_tent', name: $t('별빛 텐트'), habitat: 'meadow', price: 200, r: 1.9, light: true, band: 'C', h: 3.09, th: 'nightglow', glow: { r: 3, col: '#ffcf7a' } },
  { id: 'nv_moonlamp', name: $t('초승달 가로등'), habitat: 'meadow', price: 60, r: 0.6, light: true, band: 'C', h: 3.92, th: 'nightglow', glow: { r: 3, col: '#ffe08a' } }];
  for (const p of N) { p.list = p.price; p.price = Math.max(5, Math.round(p.price * P.priceX[p.price >= 100 ? 'big' : 'small'] / 5) * 5); }
  PROPS.push(...N); const g0 = Y861.gone; Y861.gone = id => g0(id) || id.startsWith('nv_');
  THEMES.push({ id: 'nightglow', name: $t('밤빛'), pal: { main: '#ece8f8', sub: '#a6e3cf', point: '#ffe9a6', wood: '#c9b6f4', stone: '#d5cdee', light: '#fff0a0' }, pieces: N.map(p => p.id), extra: [], lms: ['glowshroom', 'moonisle', 'jarwheel'] }); }
export const LMS = Y360 ? [{ id: 'aurora', th: 'winter', name: $t('오로라 등대 오르골'), m: 'b', get: 'play' }, { id: 'crown', th: 'winter', name: $t('눈꽃 왕관 궁전'), m: 'a', get: 'b3' },
  { id: 'glacier', th: 'winter', name: $t('빙하 수정 성채'), m: 'c', get: 'event' },
  // 372 목장 (models in landmarks/ranch.js): as winter's frame — A 빨간 헛간 the play one (stands at the ranch's stage 1), B 풍차 방앗간
  // given when it is finished (b3), C 우유병 사일로 농장 a ranch event's reward (event: none runs yet). Never sold (361: no payment)
  { id: 'redbarn', th: 'ranch', name: $t('빨간 헛간'), m: 'ra', get: 'play' }, { id: 'pinmill', th: 'ranch', name: $t('풍차 방앗간'), m: 'rb', get: 'b3' },
  { id: 'milkfarm', th: 'ranch', name: $t('우유병 사일로 농장'), m: 'rc', get: 'event' },
  // 378 정원 (models in landmarks/garden.js), the same way: A 유리 꽃 온실 the play one, B 층층 분수 정원 given when it is finished (b3),
  // C 장미 아치 탑 a garden event's reward (event: none runs yet). Never sold
  { id: 'glasshouse', th: 'garden', name: $t('유리 꽃 온실'), m: 'ga', get: 'play' }, { id: 'tierfountain', th: 'garden', name: $t('층층 분수 정원'), m: 'gb', get: 'b3' },
  { id: 'rosetower', th: 'garden', name: $t('장미 아치 탑'), m: 'gc', get: 'event' },
  // 383 밤빛 (models in landmarks/nightglow.js), the same way: B 야광 버섯 숲 the play one (381 ②: B 기본), A 초승달 구름섬 given when it is
  // finished (b3), C 반딧불 유리병 관람차 a nightglow event's reward (event: none runs yet). Never sold
  { id: 'glowshroom', th: 'nightglow', name: $t('야광 버섯 숲'), m: 'nb', get: 'play' }, { id: 'moonisle', th: 'nightglow', name: $t('초승달 구름섬'), m: 'na', get: 'b3' },
  { id: 'jarwheel', th: 'nightglow', name: $t('반딧불 유리병 관람차'), m: 'nc', get: 'event' }] : [];
// </y360>
// 195 B-8 1-2 붓 포기 (?yard, 5-3 ④): 19 풀숲, 20 물가 paint the ground and stand low tufts on each cell (grass, reeds; drawn by
// habitat/yard/scatter.js from the cell, not saved apart). Nothing stands in the way: animals and props as on 풀·모래
if (YARD) BRUSHES.push({ id: 'thicket', name: $t('풀숲'), c: '#6a9e3c', hab: ['yard'], tuft: { kind: 'grass', per: 3, h: 1 } },
  { id: 'shore', name: $t('물가'), c: '#cbbf8e', hab: ['yard'], tuft: { kind: 'reed', per: 2, h: 0.8 } });
// 238 E1 (?h232, heart-sink-232.md 4) 이어지는 조각: 29 화단 테두리 (P052), 30 텃밭 이랑 (P081), 31 수상 데크 (P003). piece: [♥ the
// first (the right to draw it and one piece), ♥ each piece after] (no priceX); a piece is a painted cell, erased back to the bag
// (S.pc: owned, never refunded: rules.js paintCell). Low, walked over (lines.js: open spots). Saved by index: new ones only at the end.
// 246 B: 21..28 are TH218's places (decor-stage2.md 6 「붓 번호」), kept off here; 248 D: the three in a row after them, 29..31.
// Before 246 these were 21..23, at 246 B 22 · 29 · 30 (yard.js yardIn moves a trial save's cells, pb)
const th218 = k => ({ id: 'th218_' + k, name: '', c: '#000000', hab: [], off: 1 });
if (YARD && H232) BRUSHES.push(...[0, 1, 2, 3, 4, 5, 6, 7].map(th218), { id: 'bedrim', name: $t('화단 테두리'), c: '#e6d8bd', hab: ['yard'], piece: [30, 10] },
  { id: 'ridge', name: $t('텃밭 이랑'), c: '#a8774f', hab: ['yard'], piece: [30, 10] }, { id: 'deck', name: $t('수상 데크'), c: '#d8b27e', hab: ['yard'], piece: [30, 15] });
export const brushIn = (b, habId) => !!BRUSHES[b] && !BRUSHES[b].off && (habId === 'yard' || !BRUSHES[b].hab || BRUSHES[b].hab.includes(habId));

// Egg kinds. species: who can hatch from it, picked evenly. odds: rarity weights (%). pity: its shard gauges (75: each egg its own;
// a new egg tier comes only with a new egg kind and its own odds + pity, never by changing these). hatchScale: x BALANCE.hatch.
// sale: null = always, or { start, end } (ISO dates) for a limited egg. Parents (짝꿍 둥지) are stored on eggs, unused yet.
const speciesOf = habitat => SPECIES.filter(s => s.habitat === habitat).map(s => s.id);
export const EGG_TYPES = [
  { id: 'meadow_nest', name: $t('초원 둥지 알'), species: speciesOf('meadow'), odds: { common: 70, rare: 22, heroic: 7, legendary: 1 }, pity: BALANCE.pity, hatchScale: 1, sale: null },
  { id: 'pond_nest', name: $t('연못 둥지 알'), species: speciesOf('pond'), odds: { common: 70, rare: 22, heroic: 7, legendary: 1 }, pity: BALANCE.pity, hatchScale: 1, sale: null },
  { id: 'snow_nest', name: $t('설원 둥지 알'), species: speciesOf('snow'), odds: { common: 70, rare: 22, heroic: 7, legendary: 1 }, pity: BALANCE.pity, hatchScale: 1, sale: null },
  { id: 'dino_nest', name: $t('공룡 정글 둥지 알'), species: speciesOf('dino'), odds: { common: 70, rare: 22, heroic: 7, legendary: 1 }, pity: BALANCE.pity, hatchScale: 1, sale: null }, // 14-3
];

// 194 0-2 (?s186, docs/decor-redesign.md 2장·부록 A): every prop's band (the horse's height H the unit: A floor 0~.33, B low furniture
// .35~.60, C posts and lamps .50~1, D in-between 1~1.6, E houses 1.8~3, E* the duck house 1.8~2.2 ducks, x the animals' art, out of it)
// and its model's height at k 1 (measured in the browser, 185a), then the 71 props' growth and the 4 natives'. apply186 runs them
// only under the flag (nothing here is read without it)
export const B186 = {
  "A": "lily 0.28 flowers 0.65 fence 1.34 path 0.08 tulips 0.91 tallgrass 1.33 stones 0.47 mushrooms 0.56 log 0.64 jar 1.03 boat 0.17 stepping 0.11 picnic 0.45 sled 0.54 cycad 1.04 dinonest 0.61 seesaw 0.81 ball 0.76 feeder 0.51 bubbles 1 fireworks 0.81 rail 0.13 railcurve 0.14 railfork 0.59 railbridge 1.15 platform 0.454 doll 0.73 hillock 0.75 puddle 0.03 flowermound 0.45 rockmound 0.57 att_wcan 0.52 att_cart 0.79 att_rainbow 0.95 walk_cairn 0.41 walk_acorn 0.43 walk_pinecone 0.43 ev_sled 0.54 ev_snowfam 1.05 fos_ammonite 0.61 fos_bone 0.32 fos_egg 0.39 fos_skull 0.97 gst_basket 0.91 gst_bottle 1.03 gst_reedpipe 1.33 gst_parasol 0.28 gst_beachdoll 0.73 find_pebble 0.18 find_twig 0.08 find_shell 0.11 find_ice 0.21 find_flower 0.42",
  "B": "hay 0.962 trough 0.636 bench 0.946 hammock 2.04 musicbox 1.25 table 0.738 shelf 0.923 myth_altar 1.55 ev_mitten 1.51 gst_milkcan 0.636 gst_picnicbox 1.25",
  "C": "lantern 2.05 mushlamp 1.3 starlamp 2.15 pinwheel 1.3 vane 1.66 mailbox 1.18 falls 1.76 snowslide 2.46 snowman 1.8 icelamp 1.2 lavalamp 1.229 ribs 1.44 campfire 2.95 slide 1.87 pinhill 1.99 bell 2.2 att_sunflower 1.6 att_birdhouse 1.64 att_balloons 1.97 att_signpost 1.4 firstday 1.3 sky_scope 1.6 ev_snowman 1.8 ev_icelamp 1.2 ev_bigsnowman 1.8 ev_album 1.2 ev_slide 2.46 ev_flakelamp 2.95 gst_kite 1.3 gst_teapot 1.2 gst_sleighbell 2.2 gst_scarfpost 1.66 gst_tealamp 2.05 beta_trophy 3.59",
  "D": "swing 3.45 gazebo 4.038 greenhouse 2.4 well 1.886 arch 2.91 waterpav 3.25 mushroom 5.4 tunnel 4.96 carousel 5.16 gym 5.81 waterwheel 3.65 igloo 1.5 fountain 2.55 lights 3.04 ev_igloo 1.5",
  "E": "barn 3.288 windmill 3.738 treehouse 4.947 lighthouse 2.66 balloon 7.05 tower 5.2",
  "E*": "duckhouse 1.21",
  "x": "art_ring 0.44 art_bunch 0.44 art_row 0.44 art_tower 0.8 art_hut 0.56 art_heart 0.44 art_shellrow 0.44 art_icering 0.44 art_icerow 0.44 art_icetower 0.63",
};
export const K186 = "hay 1.3 trough 1.6 duckhouse 2.7 bench 1.7 stones 1.3 mushrooms 1.3 log 1.5 lantern 1.3 mushlamp 1.2 starlamp 1.3 swing 1.3 pinwheel 1.6 vane 1.5 mailbox 1.75 barn 1.1 windmill 1.3 greenhouse 1.15 treehouse 1.15 well 1.6 arch 1.75 falls 1.4 lighthouse 1.6 waterpav 1.4 snowslide 1.4 carousel 1.15 gym 1.12 balloon 1.3 tower 1.6 waterwheel 1.4 snowman 1.2 igloo 1.9 sled 1.5 icelamp 1.2 lavalamp 1.2 ribs 1.75 seesaw 1.4 hammock 1.2 feeder 1.35 slide 1.5 fountain 1.6 musicbox 1.3 lights 1.4 pinhill 1.3 bell 1.3 table 1.6 shelf 1.5 platform 1.3 att_sunflower 1.4 att_birdhouse 1.5 att_balloons 1.3 att_signpost 1.6 firstday 1.6 walk_cairn 1.5 walk_acorn 1.5 walk_pinecone 1.5 sky_scope 1.3 ev_igloo 1.9 ev_sled 1.5 ev_snowman 1.2 ev_icelamp 1.2 ev_slide 1.4 ev_flakelamp 1.3 ev_mitten 1.3 gst_kite 1.6 gst_milkcan 1.6 gst_teapot 1.2 gst_sleighbell 1.3 gst_scarfpost 1.5 gst_picnicbox 1.3 gst_tealamp 1.3 find_flower 1.5";
export const NAT186 = { tree: 1.25, pine: 1.45, bush: 1.25, rock: 1.1 }; // the rock x1.1, not x1.25 (2-4: wide, it blocked the shore)
export const BANDS = { A: [0, 0.33], B: [0.35, 0.6], C: [0.5, 1], D: [1, 1.6], E: [1.8, 3], 'E*': [1.8 * 4.05 * 0.42 * 1.21 / 1.215 / 4.08, 2.2 * 4.05 * 0.42 * 1.21 / 1.215 / 4.08] }; // E*: the duck's house, 1.8~2.2 x the duck (2-2)
export const H186 = () => SIZE.unit * SIZE.horse * 4.08 / 4.05; // the adult horse's height (Box3), the bands' unit
let did186 = false;
export function apply186() { if (did186) return; did186 = true; // once: the tables are multiplied in place
  const k = Object.fromEntries(K186.match(/\S+ \S+/g).map(w => w.split(' ')));
  for (const [band, s] of Object.entries(B186)) { const l = s.split(' '); for (let i = 0; i < l.length; i += 2) { const P = PROPS.find(p => p.id === l[i]); if (!P) continue;
    P.band = band; P.h = +l[i + 1]; if (k[P.id]) { P.g186 = +k[P.id]; P.k0 = P.k || 1; P.k = P.k0 * P.g186; } } } // 510 g186: its growth; 511 k0: its k before it (deco348 tierOf reads that, not k / g186: 1 ulp off)
  const of = { tree: 'tree', treefern: 'tree', snowpine: 'pine', bush: 'bush', rock: 'rock' };
  for (const N of NATURE) { const f = NAT186[of[N.id]]; if (f) { N.r *= f; N.h *= f; } }
  for (const n in NAT186) NAT_K[n] *= NAT186[n]; // meadow/props.js kit and zoneprops.js read it when they build
}
if (S186) apply186();
