// 360 (?y360) 나의 뜰 테마 랜드마크, a trial: the yard's landmark on the 뒷단 (docs/design/myyard360.md 2·4.4·10). Left out of the
// build (tools/build-web.mjs). habitat.js makes one layer a yard build (its <y360> blocks) and yard/index.js reads cut before it
// builds the board (the back fence's gap at the gate, no trees or pegs on the footprint). The models: landmarks/winter.js (a | b | c),
// landmarks/ranch.js (ra | rb | rc, 372), landmarks/garden.js (ga | gb | gc, 378), landmarks/nightglow.js (na | nb | nc, 383).
// Where: centred behind the open land O, its plaza's front edge spot(O).f (407 ①, below), y the highest ground under it (the board's,
// or the ring's 0: rise) less 0.58 (the plate's foot). The land widened, the yard is built again (main.js), so the landmark moves back with O[2].
import * as THREE from 'three';
import { rectAt } from './zones.js';
import { landmark as winter, dispose, GATE_X } from './landmarks/winter.js';
import { landmark as ranch, GATE_X as RANCH_X } from './landmarks/ranch.js';
import { landmark as garden, GATE_X as GARDEN_X } from './landmarks/garden.js';
import { landmark as nightglow, GATE_X as NIGHT_X } from './landmarks/nightglow.js';
const landmark = (m, st) => (Object.hasOwn(RANCH_X, m) ? ranch : Object.hasOwn(GARDEN_X, m) ? garden : Object.hasOwn(NIGHT_X, m) ? nightglow : winter)(m, st); // the same dispose frees each

export const cut = { gx: null, gap: 0, w: 0, h: 0 }; // the gate's x when a landmark (or its bare plate) stands; null: none. Set before the yard is built (cutAt)
const GAP = 5.4; // half the back fence's gap in front of the gate and its steps, on the model (x k: 411 ④)
// 407c 자리 규칙 (here only: SPOT, spot; inbox 409 B): the plate's front edge just behind O's back edge, the model x k (shape and
// materials as made). k = SPOT.k[m] x SPOT.L[the yard's step] x fit: per landmark and step the largest with the yard's start view
// (homeView below, phone 390x844) showing every stage wholly between the screen's top third line and SPOT.top (411 ⑤: 0.84, under the
// top bar with room for the stage-up bounce and a notch), on the reference layout (props round z -9: tools/check-lm407.mjs, which
// check-eggs runs). SPOT.L: the start view backs off as the land widens, so the model grows with it (the same share of the screen)
export const SPOT = { k: { a: 0.217, b: 0.224, c: 0.235, ra: 0.236, rb: 0.24, rc: 0.235, ga: 0.235, gb: 0.244, gc: 0.247, na: 0.236, nb: 0.235, nc: 0.234 }, L: [1, 1.19, 1.459, 1.44, 1.42], top: 0.84, floor: 0.6, floorPhone: 0.4 };
const FRONT = 11.9, REAR = 7.4, W = 18.6; // the plate (all 12 models, every stage) from the model's origin: z -7.4..11.9, x +-18 (W: a margin)
const stepOf = O => { for (let L = 0; L < SPOT.L.length; L++) if (rectAt('yard', L)[2] === O[2]) return L; return SPOT.L.length - 1; };
// the yard's start view on the reference layout (habitat.js setHome, props built and none out: homeFit(0) x YARD_NEAR away, aimed at
// the props' middle x 0 z -9, fitIn(FIT_HOME)'s push back; homeDir, fov 34; check-lm407 holds these to habitat.js's lines) → cam set
const DIR = new THREE.Vector3(0, 54, 47).normalize(), fp = new THREE.Vector3();
export function homeView(cam, O, L) {
  const f = Math.max((O[1] - O[0]) / 2 - 3, ((O[3] - O[2]) / 2 - 3) * 15 / 26), tn = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  const r = THREE.MathUtils.clamp(f / (tn * cam.aspect), 60 * f / 15, 110 * f / 15) * THREE.MathUtils.clamp(0.6 + L * 0.08, 0.6, 1) * 0.83, t = new THREE.Vector3(0, 0, THREE.MathUtils.clamp(-9, O[2] - 6, O[3] + 6));
  const at = () => { cam.position.copy(t).addScaledVector(DIR, r); cam.lookAt(t); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); };
  at(); let z1 = -Infinity; for (const nx of [-1, 1, 0]) { fp.set(nx, -0.75, 0.5).unproject(cam).sub(cam.position); if (fp.y > -1e-3) continue; z1 = Math.max(z1, cam.position.z + fp.z * (-cam.position.y / fp.y)); }
  if (z1 > O[3]) t.z = Math.max(Math.min(O[2] - 6, t.z), t.z - (z1 - O[3]));
  at(); return { r, tz: t.z };
}
// 411 ⑥: on a wider screen (tablet, desktop) the start view comes nearer and the table's k would put the top past SPOT.top: fit is
// the largest s <= 1 that keeps the stage-3 model (the tallest) under it at this screen's aspect (1 on the phone), worked out once per
// landmark, step and aspect (stood on the ring's 0, as off the board: rise). Never below floorAt (416 (나): 60% of the phone's k; a
// tablet or desktop still past the line there keeps its top a little cut, the yard's back edge itself high). A phone (short side
// < 600) with its address bar must fit (390x664 needs 0.45 at the 뜰's last step: check-lm407), so its floor is 0.4 (375x548 still cut)
// The view's size (w x h, CSS px): the game's own box at the yard's build (cutAt: habitat.js's container, 416: a desktop's phone frame
// .stage 390x693 scaled up, not the window), so the model, the gate and the fence's gap keep one k after a turn or a resize (411 검토 중간)
const fits = new Map(), fv = new THREE.Vector3();
export const floorAt = (w, h) => Math.min(w, h) < 600 ? SPOT.floorPhone : SPOT.floor; // a phone: its short side (CSS px), a portrait tablet (744..820 wide) kept at 60%
function fit(O, m, L, k) {
  const w = cut.w || innerWidth, h = cut.h || innerHeight, a = w / h, fl = floorAt(w, h), key = `${m} ${L} ${a.toFixed(3)} ${fl}`; if (fits.has(key)) return fits.get(key);
  const cam = new THREE.PerspectiveCamera(34, a, 0.5, 900), g = landmark(m, 3), P = [];
  homeView(cam, O, L); g.updateMatrixWorld(true);
  g.traverse(o => { if (!o.isMesh || o.isSprite) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) P.push(fv.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).clone()); }); dispose(g);
  const top = s => { const q = k * s, z = O[2] - 0.2 - FRONT * q; let hi = -Infinity; for (const p of P) hi = Math.max(hi, fv.set(p.x * q, (p.y - 0.58) * q, z + p.z * q).project(cam).y); return hi; };
  const T = SPOT.top - 1e-4; let s = 1; if (top(1) > SPOT.top) { let lo = fl; if (top(lo) <= T) for (let i = 0; i < 14; i++) { const md = (lo + s) / 2; if (top(md) > T) s = md; else lo = md; } s = lo; }
  fits.set(key, s); return s;
}
// m: the landmark; none (yard/index.js's footprint and ring): the largest of them (fit <= 1), so no tree stands on any
export function spot(O, m) {
  const L = stepOf(O), k0 = (m ? SPOT.k[m] ?? 0.25 : Math.max(...Object.values(SPOT.k))) * SPOT.L[L], k = m ? k0 * fit(O, m, L, k0) : k0, f = O[2] - 0.2;
  return { k, f, z: f - FRONT * k, b: f - (FRONT + REAR) * k, w: W * k }; // f: the plate's front edge's z, z: the origin's, b: the back's
}
export const foot = O => { const p = spot(O); return [-p.w, p.w, p.b - 1.3, O[2] - 0.1]; }; // to the land's edge: no trees between
// 407 ① (검토 high 2): stood back, the plate is past the board (layout.js R) on the land's ring (yard/index.js beyond, low: flat at 0),
// whose hills rise from 14 m out: rise(O, x, z) (0..1) is how much of them stays. 0 on the footprint and 14 m round it (a ring step:
// no slope from a far vertex runs in under the plate), back to all of it over 25 m. So the ground under the plate off the board is 0
export const rise = (O, x, z) => { const f = foot(O), d = Math.max(f[0] - x, x - f[1], f[2] - z, z - f[3]) - 14, t = Math.min(1, Math.max(0, d / 25)); return t * t * (3 - 2 * t); };
export const inFoot = (O, x, z, m = 0) => { if (cut.gx == null) return false; const f = foot(O); return x > f[0] - m && x < f[1] + m && z > f[2] - m && z < f[3] + m; };
export const gateX = (m, O) => (GATE_X[m] ?? RANCH_X[m] ?? GARDEN_X[m] ?? NIGHT_X[m] ?? 0) * spot(O, m).k; // the model's gate, x k (407c)
// habitat.js, before the yard is built: s the standing landmark (site()) or null → cut (yard/index.js: the back fence open at its gate)
export const cutAt = (O, s, w = 0, h = 0) => { Object.assign(cut, s && w > 0 && h > 0 ? { w, h } : { w: 0, h: 0 }); return Object.assign(cut, s ? { gx: gateX(s.m, O), gap: GAP * spot(O, s.m).k } : { gx: null, gap: 0 }); };
// 367 ⑤: each landmark's own tune at stage 3, one of the music box's three (ui/sound.js TUNES 1..3, no new sound): B the first as
// before (별빛 왈츠), A 아침 산책, C 자장가. 372 목장: the same three tunes (빨간 헛간 아침 산책, 풍차 방앗간 별빛 왈츠, 우유병 농장
// 자장가), and over it, in place of the tap's 「톡」, an effect the game has (FX): the barn's bell, the windmill's gust, the milk's bubbles.
// 378 정원: the same three (온실 아침 산책, 분수 별빛 왈츠, 장미 탑 자장가); the glasshouse's unveil, the fountain's bubbles, the tower's bell.
// 383 밤빛: 구름섬 별빛 왈츠, 버섯 숲 자장가, 관람차 아침 산책; the island's unveil, the mushrooms' pop, the jars' lights
export const TUNE = { a: 2, b: 1, c: 3, ra: 2, rb: 1, rc: 3, ga: 2, gb: 1, gc: 3, na: 1, nb: 3, nc: 2 };
export const TAP = { ra: 'bell', rb: 'pinhill', rc: 'bubbles', ga: 'unveil', gb: 'bubbles', gc: 'bell', na: 'unveil', nb: 'pop', nc: 'lights' };

// site() → { id, m, st } | null (main.js: the save's), checked once a second; a new id or stage: the old model freed, the new one
// made (one stage's model at a time, design 10) with a bounce when it grew. hooks: { gather(x, z), tap(st) } from habitat.js
export function layer(scene, heightAt, O, site, hooks) {
  let g = null, key = '', m = '', st = 0, top = 0, poll = 0, bounce = 0, meet = 50 + Math.random() * 40;
  let P, Z, y0; // 407c: each landmark its own k, so its own spot (set again when another one is put up)
  const place = mm => { P = spot(O, mm); Z = P.z; y0 = -Infinity; for (let x = -17; x <= 17; x++) for (let z = -7; z <= 11; z++) y0 = Math.max(y0, heightAt(x * P.k, Z + z * P.k)); y0 = Math.max(y0, 0) - 0.58 * P.k; }; // off the board (heightAt -1.9 there) the ring's 0 (rise)
  place(site()?.m);
  const box = new THREE.Box3();
  function set(s) {
    const k = s ? s.m + s.st : ''; if (k === key) return false;
    const grew = !!g && s && m === s.m && s.st > st; key = k; m = s?.m ?? ''; // 372: m a | b | c | ra | rb | rc (was key[0])
    if (g) { dispose(g); g = null; } if (!s) { st = 0; return true; }
    st = s.st; place(s.m); g = landmark(s.m, st); g.position.set(0, y0, Z); g.scale.setScalar(P.k); g.userData.lm360 = s.id; scene.add(g);
    g.updateMatrixWorld(true); box.setFromObject(g); top = box.max.y; bounce = grew ? 0.001 : 0;
    return true;
  }
  set(site());
  return {
    get g() { return g; }, get st() { return st; }, get top() { return top; }, get y0() { return y0; }, get z() { return Z; },
    // 2.4 ④ 전체 보기: the points that must show (the top, the plate's back corners)
    pts: () => g ? [[0, top, Z - 3 * P.k], [-P.w, y0, P.b - 1.2], [P.w, y0, P.b - 1.2]] : [],
    update(dt) { // → true when the model changed (habitat.js: the shadows again)
      let ch = false;
      if ((poll -= dt) <= 0) { poll = 1; ch = set(site()); }
      if (g && bounce) { bounce += dt; const k = Math.min(1, bounce / 0.7), s = 1 + 0.12 * Math.sin(k * Math.PI * 3) * (1 - k); g.scale.set(P.k / Math.sqrt(s), P.k * s, P.k / Math.sqrt(s)); if (k >= 1) { bounce = 0; g.scale.setScalar(P.k); } }
      if (g && st >= 3 && (meet -= dt) <= 0) { meet = 45 + Math.random() * 45; const gx = gateX(m, O); hooks.gather(gx + (Math.floor(Math.random() * 3) - 1) * 4, O[2] + 5); } // 4.4: the gathering spots in front of the gate (411 ①: 3.5 m further in, a grown horse's head under the plate's foot)
      return ch;
    },
    // a tap on it (an animal nearer on the ray: not ours; not the glow sprites, not the plinth under the ground: 검토 Opus 2) → true
    tap(ray, hit) { if (!g) return false; const h = ray.intersectObject(g, true).find(h => !h.object.isSprite && h.point.y > 0.02); if (!h || hit && hit.distance < h.distance) return false; hooks.tap(st); return true; },
    dispose() { if (g) dispose(g); g = null; key = ''; m = ''; },
  };
}

// 2.4 ④ 전체 보기 with a landmark: from the view's own angle (phi, round 0), the target moved back and out till every point shows
// between the top bar and the bottom buttons → { z: the target's z, r }; cam: the habitat's camera (cloned, aspect and fov)
export function fitWide(cam, T, r0, phi, pts) {
  const c = cam.clone(), v = new THREE.Vector3(), t = new THREE.Vector3(), d = new THREE.Vector3().setFromSphericalCoords(1, phi, 0);
  const shows = r => { c.position.copy(t).addScaledVector(d, r); c.lookAt(t); c.updateMatrixWorld(); return pts.every(p => { v.set(...p).project(c); return Math.abs(v.x) < 0.96 && v.y > -0.72 && v.y < 0.66; }); };
  let best = { z: T.z, r: r0 };
  for (let dz = 0, bestR = Infinity; dz <= 24; dz += 3) { t.set(T.x, T.y, T.z - dz); let r = r0; for (let i = 0; i < 40 && !shows(r); i++) r *= 1.04; if (r < bestR - 0.5) { bestR = r; best = { z: t.z, r }; } }
  return best;
}
