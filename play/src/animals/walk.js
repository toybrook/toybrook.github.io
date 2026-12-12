// Walkers (MODELS move: 'walk'; MODELS[].walk: hop share, trot, rest): wander, hop, graze (or sit / peck), sleep, cross the bridge one at a time, keep out of each other's way.
// ctx: { scene, heightAt, walkable, pathClear, bridgeEnds, deckAt, onSleepTick(obj), spawn: () => [x, z], crowd (crowd.js), onBridge (who is on it:
// one at a time) }; a pond's also water (surface y), wet(x, z, kind), waterSpot(kind, x, z), shore(x, z) for the ones that go in (MODELS walk.water)
import * as THREE from 'three';
import { dress } from './figure.js';
import { DROP, dropPose, dropFrom, held } from './growth.js';
import { free, blocked, depth } from './crowd.js';
import { MODELS, UNIT, GROW_ACTS, TILT344 } from '../game/data.js';
import { pitchOf } from '../habitat/land.js';
import { SP, gauge } from '../game/rules.js';
import { now as clock } from '../game/clock.js';
import { choose, start, pose as playPose, leave, due, duo } from './play.js';
import { SOAK, poolAt } from '../habitat/zones.js';

// inbox 63: a little darker (0.55 -> 0.68 in the middle, 0.42 half way out) so they stand out on the wide board
const shadowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const gr = x.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(40,40,10,0.68)'); gr.addColorStop(0.55, 'rgba(40,40,10,0.42)'); gr.addColorStop(1, 'rgba(40,40,10,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const shGeo = new THREE.PlaneGeometry(2.2, 1.2);
// 26-9: the walkers' blobs in a scene are one InstancedMesh (one draw, not one each); a blob's alpha rides in its instance
// colour's red. It doubles when full; a free slot is a zero matrix
const blobMat = Object.assign(new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
  { onBeforeCompile: s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.a *= vColor.r;'); } });
const blobs = new WeakMap(), ZERO = new THREE.Matrix4().set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
export function blobSlot(scene) { // 28-4: the train's cars take one too
  let B = blobs.get(scene);
  if (!B?.free.length) {
    const n = B ? B.n * 2 : 32, mesh = new THREE.InstancedMesh(shGeo, blobMat, n);
    mesh.instanceMatrix.array.fill(0); mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); mesh.frustumCulled = false;
    if (B) { mesh.instanceMatrix.array.set(B.mesh.instanceMatrix.array); mesh.instanceColor.array.set(B.mesh.instanceColor.array); scene.remove(B.mesh); B.mesh.dispose(); }
    B ??= { free: [] }; for (let i = n - 1; i >= (B.n ?? 0); i--) B.free.push(i);
    B.mesh = mesh; B.n = n; scene.add(mesh); blobs.set(scene, B);
  }
  const i = B.free.pop(), put = (m, a) => { B.mesh.setMatrixAt(i, m); B.mesh.instanceColor.setX(i, a); B.mesh.instanceMatrix.needsUpdate = B.mesh.instanceColor.needsUpdate = true; };
  return { set: (o, a) => { o.updateMatrix(); put(o.matrix, a); }, free: () => { put(ZERO, 0); B.free.push(i); } };
}
const smooth = k => k * k * (3 - 2 * k);
const UP = new THREE.Vector3(0, 1, 0), TILT = new THREE.Vector3(); // 344 B: the blob's slope (a scratch; each walker keeps its own h.tq)
const ringGeo = new THREE.RingGeometry(0.4, 0.56, 32); ringGeo.rotateX(-Math.PI / 2);
const beadGeo = new THREE.IcosahedronGeometry(0.045, 1), beadMat = new THREE.MeshStandardMaterial({ color: '#e6f6ff', roughness: 0.2, transparent: true, opacity: 0.85 }); // 143 B the falls' drops (wetUp; shared, as grainGeo)
const snowMat = new THREE.MeshStandardMaterial({ color: '#f6f9fc', roughness: 0.62 }); // q1 the conifer wood: snow shaken off (wetUp, h.wet 2; shared)
const grainGeo = new THREE.IcosahedronGeometry(0.06, 0), grainMat = new THREE.MeshStandardMaterial({ color: '#d9be86', roughness: 0.85 }), _gm = new THREE.Matrix4(); // 143 B 모래 파기: the grains off a digger's paws (shared, as ringGeo: as long as the page)
export const ROOM = 12; // inbox 42 B: the least land (m²) to be left on: a 4 across ring's worth, room for a walk (less: unstick takes it out)

export function createActor(ctx, rec) {
  const { scene, heightAt, walkable, pathClear } = ctx, look = dress(rec), root = new THREE.Group();
  root.add(look.obj); scene.add(root);
  const M = MODELS[SP[rec.species].model], W = { hop: 0.4, trot: 1, pace: 1, roam: 0.5, ...M.walk, ...!ctx.wet && { water: null } }, body = { x: 0, z: 0, yaw: -Math.PI / 2 + (Math.random() - 0.5) * 2 }, fit = () => { body.r = M[look.stage].r; body.seg = M[look.stage].seg; };
  fit(); ctx.crowd.add(body);
  let [x, z] = ctx.spawn();
  // a water animal keeps to the waterside: within 3 of the shore line, or in the pond (inbox 7)
  const home = (x, z) => !W.water || ctx.shore(x, z) < 3 || ctx.swimIn?.(x, z), near = (x, z) => home(x, z) || ctx.shore(x, z) < ctx.shore(h.x, h.z) - 1; // dropped far off: each walk takes it closer
  for (let k = 0; k < 40 && !(free(ctx.crowd, body, x, z) && home(x, z)); k++) [x, z] = ctx.spawn();
  for (let k = 0; k < 60 && !walkable(x, z); k++) { x = THREE.MathUtils.clamp(x + (Math.random() - 0.5) * 6, -15 * UNIT, 15 * UNIT); z = THREE.MathUtils.clamp(z + (Math.random() - 0.5) * 6, -21 * UNIT, 26 * UNIT); }
  // inbox 42 B: never inside a closed fence (nor a pocket between props): on the board's main land (the user's own drop may put it there)
  // inbox 53: unless a hand put it in one (rec.home) that is still a land of its own, ROOM or more: in there
  const land = () => ctx.land?.(W.water || ''), L0 = land(), hm = L0 && rec.home ? L0.root(L0.id(...rec.home)) : -1;
  if (hm >= 0 && hm !== L0.main && L0.area(hm) >= ROOM) [x, z] = L0.near(...rec.home, (px, pz, L) => L0.root(L) === hm && free(ctx.crowd, body, px, pz)) ?? rec.home;
  else if (L0 && L0.root(L0.id(x, z)) !== L0.main) [x, z] = L0.near(x, z, (px, pz, L) => L0.root(L) === L0.main && free(ctx.crowd, body, px, pz) && home(px, pz)) ?? [x, z];
  const sh = new THREE.Object3D(), blob = blobSlot(scene); sh.rotation.x = -Math.PI / 2;
  const h = { x, z, yaw: body.yaw, face: body.yaw, state: 'idle', t: 0, dur: 1 + Math.random() * 2, sx: x, sz: z, tx: x, tz: z, ph: Math.random() * 6, wait: 0 };
  Object.assign(body, { x, z }); root.position.set(x, heightAt(x, z), z); // inbox 43: where it stands from the start (the first view frames the friends before a frame runs)
  root.rotation.y = h.yaw; root.rotation.order = 'YXZ';
  const pose = { sq: 1, rot: 0, gait: 'still', ph: 0 };
  // inbox 42 D 첨벙: a ring of water on the ground where it lands, spreading and fading (as a swimmer's ripples)
  const drops = [], splash = y => { const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: '#dff1ff', transparent: true, opacity: 0.7, depthWrite: false }));
    m.position.set(h.x, y ?? heightAt(h.x, h.z) + 0.07, h.z); m.renderOrder = 2; m.userData.s = M[look.stage].s; scene.add(m); drops.push(m); };
  const rings = dt => { for (let i = drops.length - 1; i >= 0; i--) { const m = drops[i], k = (m.userData.t = (m.userData.t || 0) + dt) / 0.9;
    m.scale.setScalar((0.6 + 1.6 * k) * m.userData.s); m.material.opacity = 0.7 * (1 - k); if (k >= 1) { scene.remove(m); m.material.dispose(); drops.splice(i, 1); } } };
  // 143 B 모래 파기: while it digs, two grains every 0.08 s off its front paws, out back and to either side in an arc; 20 at most,
  // one InstancedMesh (made at its first dig, freed in dispose)
  let sand = null; const grains = [];
  const sandUp = (dt, gy) => {
    if (h.state === 'graze' && h.dg && h.t > 0.4 && h.t < h.dur - 0.5 && (h.gk = (h.gk ?? 0) - dt) < 0) { h.gk = 0.08; const S = M[look.stage], fx = S.legs.x[0] * S.s + 0.08, c = Math.cos(h.yaw), s = Math.sin(h.yaw);
      for (const sg of [-1, 1]) if (grains.length < 20) { const b = 1 + Math.random() * 0.8, w = sg * (0.6 + Math.random() * 0.7); // forward (c, -s), its side (s, c)
        grains.push({ x: h.x + c * fx, y: gy + 0.06, z: h.z - s * fx, vx: -c * b + s * w, vy: 2.3 + Math.random() * 0.6, vz: s * b + c * w, y0: gy, t: 0, k: 0.7 + Math.random() * 0.5 }); } }
    if (!sand) { sand = new THREE.InstancedMesh(grainGeo, grainMat, 20); sand.frustumCulled = false; scene.add(sand); }
    for (let i = grains.length - 1; i >= 0; i--) { const q = grains[i]; q.t += dt; q.vy -= 9.8 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.t > 0.8 || q.y < q.y0) grains.splice(i, 1); }
    grains.forEach((q, i) => sand.setMatrixAt(i, _gm.makeScale(q.k, q.k, q.k).setPosition(q.x, q.y, q.z)));
    sand.count = grains.length; sand.visible = grains.length > 0; sand.instanceMatrix.needsUpdate = true; };
  // 143 B 폭포 물 맞기 / 물보라 속 몸 털기: drops off its back under the stream (up and out), or flung off its sides as it shakes;
  // 20 at most, one InstancedMesh (made at its first, freed in dispose), as sandUp
  let wetM = null; const beads = [];
  const wetUp = (dt, gy) => {
    const S = M[look.stage], on = h.sw ? h.state === 'graze' && h.t > 0.5 && h.t < h.dur - 0.3 : h.wet && h.state === 'shake' && h.t > 0.15 && h.t < h.dur - 0.25;
    if (on && (h.wk = (h.wk ?? 0) - dt) < 0) { h.wk = h.sw ? 0.07 : 0.035; const c = Math.cos(h.yaw), s = Math.sin(h.yaw), y = gy + S.h * S.s * (h.sw ? 0.95 : 0.6);
      const sn = h.wet === 2; for (let i = 0; i < 2 && beads.length < 20; i++) { const a = Math.random() * 6.283, u = (Math.random() - 0.5) * S.s * 0.6, w = h.sw ? 0.8 + Math.random() * 0.8 : (i ? 1 : -1) * (2.2 + Math.random() * 1.2), b = h.sw ? 0 : (Math.random() - 0.5) * 1.2;
        beads.push(h.sw ? { x: h.x + c * u, y, z: h.z - s * u, vx: Math.cos(a) * w, vy: 1.2 + Math.random() * 0.8, vz: Math.sin(a) * w, y0: gy, t: 0, k: 0.6 + Math.random() * 0.5 } // forward (c, -s), its side (s, c)
          : { x: h.x + c * u, y, z: h.z - s * u, vx: s * w + c * b, vy: 0.8 + Math.random() * 1.2, vz: c * w - s * b, y0: gy, t: 0, k: (0.7 + Math.random() * 0.6) * (sn ? 1.8 : 1) }); } }
    if (!wetM) { wetM = new THREE.InstancedMesh(beadGeo, beadMat, 20); wetM.frustumCulled = false; scene.add(wetM); } if (on) wetM.material = h.wet === 2 ? snowMat : beadMat;
    for (let i = beads.length - 1; i >= 0; i--) { const q = beads[i]; q.t += dt; q.vy -= 9.8 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.t > 0.7 || q.y < q.y0) beads.splice(i, 1); }
    beads.forEach((q, i) => wetM.setMatrixAt(i, _gm.makeScale(q.k, q.k, q.k).setPosition(q.x, q.y, q.z)));
    wetM.count = beads.length; wetM.visible = beads.length > 0; wetM.instanceMatrix.needsUpdate = true; };

  // a place to head for: free now, and not by a bridge landing (whoever stands there would hold up the one crossing)
  // where it may go: dry ground, and for a water animal (walk.water 'swim' / 'wade') the pond as ctx.wet sees it
  const ok = W.water ? (x, z) => walkable(x, z) || ctx.wet(x, z, W.water) : walkable;
  const open = (x, z) => free(ctx.crowd, body, x, z, Math.atan2(-(z - h.z), x - h.x)) && ctx.bridgeEnds.every(e => Math.hypot(e.x - x, e.z - z) > 2.5);
  // 17-1 성격 (game/pals.js) and 단짝: only while 설정 「성격·단짝」 is on (ctx.bf: the pairs, habitat.js setPals); a guest has none.
  // mate: its 단짝 when free near by (pals below)
  const pe = () => ctx.bf ? rec.pe : null, mate = () => { const id = ctx.bf?.get(rec.id); return id == null ? null : pals().find(o => o.rec.id === id) ?? null; };
  const go = (state, tx, tz, speed) => { if (state === 'walk' && speed < 2 && pe() === 'easy') speed *= 0.8; if (state === 'cross') h.at = h.now; h.ghost = false; h.tum = null; h.nw = 0; h.state = state; h.sp = speed; h.wait = 0; h.cut = h.stuck = null; h.slide = false; h.sx = h.x; h.sz = h.z; h.tx = tx; h.tz = tz; h.t = 0; h.dur = Math.max(1, Math.hypot(tx - h.x, tz - h.z) / (state === 'hop' ? speed : speed * W.pace)); }; // W.pace: a slow walker (the cow)
  function pick() {
    const r = Math.random();
    if (h.after) { const f = h.after; h.after = null; f(true); } // 28-1: done what it was sent for (the orchard's fruit: eaten)
    const was = h.shel; h.shel = null; // inbox 42 D: under a tree's crown (off its walkable ground) when the rain stops: out from under it first
    if (was?.cover && !(ctx.rain > 0.3) && !ok(h.x, h.z)) { const a = Math.atan2(h.z - was.z, h.x - was.x), d = was.r + 0.8; return go('walk', was.x + Math.cos(a) * d, was.z + Math.sin(a) * d, 1.3); }
    if (h.goal && toward()) return; // 28-1: on its way to a zone's spot, or sent (api.send)
    if (h.goal) { h.state = 'idle'; h.t = 0; h.dur = 0.5; return; }
    if (rec.at) { const [ax, az] = rec.at; // 66-1 떠돌이 손님: keeps to its spot (its wishes are judged round it) and looks about
      if (Math.hypot(ax - h.x, az - h.z) > 1.5 && ok(ax, az)) { h.goal = { x: ax, z: az, act: 'roam', n: 4 }; if (toward()) return; h.goal = null; }
      h.state = r < 0.5 ? 'graze' : 'idle'; h.t = 0; h.dur = 2 + Math.random() * 3; return; } // inbox 42 C: no free step just now: again in a moment (toward gives up after n), never a second goal over it (its kept seat would stay kept)
    if (h.soc && social()) return; // inbox 42 C: with another (follows, leads, runs, waits)
    if (ctx.night && Math.random() < 0.45 * ctx.night) { if (mate() && Math.random() < 0.6 && startSocial('pal')) return; // 17-1: beside its 단짝
      const nq = ctx.night > 0.5 ? ctx.spots?.filter(s => s.night && !(s.act === 'leafnap' && s.to.who) && Math.hypot(s.x - h.x, s.z - h.z) < 20 && home(s.x, s.z) && free(ctx.crowd, body, s.x, s.z)) : null; // q1: to bed round a glowing toadstool (?z143 only: no night spots, no draw)
      if (nq?.length && Math.random() < 0.5) { const s = nq[Math.floor(Math.random() * nq.length)]; h.goal = { x: s.x, z: s.z, act: s.act, to: s.to, n: 4 }; if (toward()) return; h.goal = null; }
      h.tuck = W.oneLeg && Math.random() < W.oneLeg; h.state = 'sleep'; h.t = 0; h.dur = (6 + Math.random() * 6) * (pe() === 'sleepy' ? 1.6 : 1); return; } // 21-1: dozes more (and longer) at night
    if (ctx.rain > 0.3 && pe() === 'shy' && !W.water && hide()) return; // 17-1 겁쟁이: into the bushes
    if (ctx.rain > 0.3 && !W.water && (shelter() || rainy())) return; // 21-2: a land animal waits out the rain under a tree or a roof (inbox 42 D: one it fits under; none: plays in the rain)
    if (!(ctx.rain > 0.3) && ctx.bf?.has(rec.id) && Math.random() < 0.5) { // 17-1 단짝: walks side by side with it, or (the one with the bigger id: the two never swap places) goes over to it
      const o = mate(), b = o?.body ?? [...ctx.crowd].find(b => b.pal?.rec.id === ctx.bf.get(rec.id)), d = b ? Math.hypot(b.x - h.x, b.z - h.z) : 0;
      if (o && !ctx.night && d < 15 && o.join({ kind: 'tail', o: api, until: h.now + 20, side: body.r + o.body.r + 0.35, back: 0.3 })) { h.soc = { kind: 'lead', until: h.now + 20 }; if (social()) return; }
      else if (d > 5 && rec.id > ctx.bf.get(rec.id)) { const a = Math.atan2(h.z - b.z, h.x - b.x), x = b.x + Math.cos(a) * 3.5, z = b.z + Math.sin(a) * 3.5; if (ok(x, z)) { h.goal = { x, z, act: 'roam', n: 4 }; if (toward()) return; h.goal = null; } } }
    if ((!(ctx.rain > 0.3) || ctx.snowy) && Math.random() < (pe() === 'prank' ? 0.16 : 0.07) && startSocial()) return; // inbox 42 C 동물끼리 (15-2: on snow, snowing too: 눈싸움)
    if ((pe() === 'curious' || ctx.cheer > performance.now()) && ctx.fresh?.length && peek()) return; // 17-1 호기심쟁이; 92-3 everyone, the first prop
    if (h.atSet) { const k = h.atSet === 'perch' ? 2.5 : 1; h.atSet = false; h.state = Math.random() < 0.6 * k ? 'graze' : 'idle'; h.t = 0; h.dur = (3 + Math.random() * 4) * k; return; } // 23-2: got there: stays a while
    const dk = ctx.duo?.get(rec.id); if (dk && ctx.play?.length && Math.random() < 0.08 && mate() && toPlay({ play: ctx.play.filter(st => st.kind === dk), night: ctx.night })) return; // 113 단짝 놀이: with its 단짝 near, to the prop the two like (play.js duo calls it over)
    if (ctx.play?.length) { const m = me(); if (Math.random() < (due(ctx, h.now, m, st => !m.can || m.can(st.x, st.z)) ? 0.7 : 0.2) + 0.15 * (ctx.night || 0) && toPlay()) return; } // 28-2 소품 쓰기 (more by night: the campfire); inbox 42 C: 7 -> 20%, 70% while one of its kind waits (due)
    if (ctx.sets?.length && Math.random() < 0.3 && toSet()) return; // 23-2 세트 보너스: likes to play by a whole set
    if (ctx.spots?.length && Math.random() < (pe() === 'collector' ? 0.24 : 0.12)) { // 28-1: to a spot of a zone (zones.js: a bench, the hot spring, the sled hill's top) within 20
      const q = ctx.spots.filter(s => Math.hypot(s.x - h.x, s.z - h.z) < 20 && (home(s.x, s.z) || s.act === 'sun' || s.act === 'sanddig' || s.act === 'shower' || s.act === 'spray') && !(s.act === 'pad' && s.to.busy) && !(s.act === 'leafnap' && s.to.who) &&(s.act !== 'slide' || W.slide || Math.random() < 0.3) && (s.act !== 'dig' || Math.random() < 3 * (W.dig || 0)) && (s.act !== 'gaze' || ctx.night > 0.05 || Math.random() < 0.5) && (!s.night || ctx.night > 0.5) && Math.random() < (s.w ?? 1) && (!s.who || s.who.includes(rec.species) && SOAK.size < (s.soak?.cap ?? 4))); // 14-3: the fossil site's dig spots by walk.dig; 129: who soaks (144 C cap: ?s129=4's wide spring, 6 at once; else 4)
      if (q.length) { const s = q[Math.floor(Math.random() * q.length)], a = Math.random() * 6.28, d = Math.random() * s.r;
        h.goal = { x: s.x + Math.cos(a) * d, z: s.z + Math.sin(a) * d, act: s.act, to: s.to, soak: s.soak, n: 4 }; if (toward()) return; }
    }
    // now and then: hop to the nearer bridge landing (if the way is clear), then walk over to the other one
    if (!ctx.onBridge && !W.water && ctx.bridgeEnds.length && (r < 0.08 || Math.random() < 0.3 && over())) { // inbox 42 C: or a prop of its kind waits over the bridge
      const [a, b] = ctx.bridgeEnds, near = Math.hypot(a.x - h.x, a.z - h.z) < Math.hypot(b.x - h.x, b.z - h.z) ? a : b, far = near === a ? b : a;
      const d = Math.hypot(near.x - h.x, near.z - h.z);
      if (d < 0.5) { ctx.onBridge = h; return go('cross', far.x, far.z, 1.3); }
      if (d < 11 && pathClear(h.x, h.z, near.x, near.z, ok)) { ctx.onBridge = h; W.hop ? go('hop', near.x, near.z, 3.2) : go('walk', near.x, near.z, 1.3); h.then = far; return; }
      if (r >= 0.08) { h.goal = { x: near.x, z: near.z, act: 'bridge', far, n: 6 }; if (toward()) return; h.goal = null; } // far off: along its land to the landing first
    }
    // 25-1 the owl (walk.perch): now and then hops up onto a rock top near by (ctx.perches, the snow's mounds) and sits there
    // a long while (pick's atSet). It never flies: only a perch it can hop to along the ground. Trees are not perches
    if (W.perch && ctx.perches?.length && Math.random() < W.perch) for (const q of [...ctx.perches].sort(() => Math.random() - 0.5)) {
      const d = Math.hypot(q.x - h.x, q.z - h.z);
      if (d > 0.6 && d < 14 && open(q.x, q.z) && pathClear(h.x, h.z, q.x, q.z, ok)) { go('hop', q.x, q.z, 3.2); h.atSet = 'perch'; return; }
    }
    if (r < W.roam + (pe() === 'collector' ? 0.2 : pe() === 'easy' ? -0.15 : 0)) {
      if (W.water && Math.random() < W.wet + (1 - W.wet) * 0.7 * (ctx.rain || 0)) for (let k = 0; k < 10; k++) { const q = ctx.waterSpot(W.shallow ? 'wade' : W.water, h.x, h.z); if (q && open(...q) && pathClear(h.x, h.z, ...q, ok)) return go('walk', ...q, 1.3); } // into the water (walks in, never hops)
      if (Math.random() < 0.15) { const R = land(), q = R?.spot(R.id(h.x, h.z)); // inbox 42 B: now and then far off on its own land (round props, out by the gate)
        if (q && near(...q) && open(...q)) { h.goal = { x: q[0], z: q[1], act: 'roam', n: 4 }; if (toward()) return; h.goal = null; } }
      // inbox 63: alone (no friend within 10 m): half its wanders go the nearest friend's way (a step as long as ever, just not away)
      let pal = null, pd = 1e9; for (const o of ctx.crowd) if (o.pal && o !== body) { const d = Math.hypot(o.x - h.x, o.z - h.z); if (d < pd) { pd = d; pal = o; } }
      if (!(pd > 10 && Math.random() < 0.5)) pal = null;
      for (let k = 0; k < 25; k++) { const nx = h.x + (Math.random() - 0.5) * 14, nz = h.z + (Math.random() - 0.5) * 12; if (pal && k < 15 && (nx - h.x) * (pal.x - h.x) + (nz - h.z) * (pal.z - h.z) <= 0) continue; if (walkable(nx, nz) && near(nx, nz) && open(nx, nz) && pathClear(h.x, h.z, nx, nz, ok)) {
        // 25-1 the penguin (walk.slide): a long walk over dry ground now and then as a belly slide, faster (2.4/s)
        if (W.slide && Math.random() < W.slide && Math.hypot(nx - h.x, nz - h.z) > 3 && pathClear(h.x, h.z, nx, nz)) { go('walk', nx, nz, 2.4 / W.pace); h.slide = true; return; }
        return Math.random() < W.hop && (!W.water || pathClear(h.x, h.z, nx, nz)) ? go('hop', nx, nz, 3.2) : go('walk', nx, nz, 1.3); } } // out of the water: walks
      if ((h.nw = (h.nw || 0) + 1) >= 2) { h.nw = 0; return unstick(); } } // inbox 63: no way to walk 2 picks running (resting in a pocket between props, so the 20 s watch never runs): out as 끼임
    h.tuck = W.oneLeg && Math.random() < W.oneLeg; // this rest on one leg (the flamingo)
    const p = pe(); // 17-1: 깔끔이 shakes itself now and then; 잠꾸러기 naps more and longer; 먹보, 느긋이 graze longer
    if (p === 'tidy' && Math.random() < 0.1) { h.state = 'shake'; h.t = 0; h.dur = 1.3; return; }
    if (W.spread && Math.random() < W.spread) { h.state = 'spread'; h.t = 0; h.dur = 2.4; return; } // 318: now and then opens its wings where it stands (the ?m89 pteranodon's walk.spread), as 깔끔이's shake
    if (rec.stage === 'baby' && Math.random() < 0.25) { const g = gauge(rec, clock()), k = GROW_ACTS.filter(a => g >= a.at); // 69-2: what it has learned so far, now and then
      if (k.length) { h.state = k[Math.floor(Math.random() * k.length)].id; h.t = 0; h.dur = h.state === 'twirl' ? 1.4 : 1.35; h.side = Math.random() < 0.5 ? 1 : -1; return; } }
    if (r < (p === 'sleepy' ? 0.62 : 0.78)) { h.state = 'graze'; h.t = 0; h.dur = (2.5 + Math.random() * 3) * (p === 'glutton' ? 1.6 : p === 'easy' ? 1.5 : 1); return; }
    if (r < 0.9) { if (mate() && Math.random() < 0.5 && startSocial('pal')) return; h.state = 'sleep'; h.t = 0; h.dur = (4 + Math.random() * 3) * (p === 'sleepy' ? 2.2 : 1); return; }
    h.state = 'idle'; h.t = 0; h.dur = 1.5 + Math.random() * 2;
  }
  // 21-2 in the rain: to the nearest tree or roof (ctx.shelter), a few steps at a time, then stays by it (rests, grazes). inbox 42 D:
  // only one it fits: a gazebo's roof as before (under: shorter than the eaves, between two posts, inside the ring); a tree's crown
  // or a platform (cover: y the room under it, higher than it; core the trunk; r how far it reaches): on a ring round the trunk
  // its own length out, under the cover; a building (cover.side: y its height, taller than it): by its wall on the front (+z, the
  // camera's) side. As many as fit round the ring or under the roof (o.at: who keeps a place, till when). false: none (rainy).
  // inbox 42 C2 (animals x0.75, trees x1.6: under a crown or roof they were hidden): on the side toward the camera (ctx.az), at the
  // crown's edge (its body mostly out: from above the crown or the platform would hide it) or the roof's rim; the camera turned, it walks round after its rest
  function shelter() {
    const m = M[look.stage], H = m.h * m.s - m.sink, reach = Math.max(-body.seg[0], body.seg[1]) + body.r, room = o => o.under.r - reach, can = me().can;
    const ring = o => Math.max(o.cover.core + reach + 0.15, o.cover.side ? 0 : o.cover.r - 0.3 * reach), az = ctx.az ?? Math.PI / 2, faces = o => Math.cos(Math.atan2(h.z - o.z, h.x - o.x) - az) > 0.4;
    const fits = o => o.under ? H < o.under.h && 2 * body.r < o.under.gap && room(o) > 0.05 : !!o.cover && H < o.cover.y && ring(o) <= o.cover.r;
    const cap = o => o.under ? Math.max(1, Math.floor(0.6 * Math.PI * o.under.r ** 2 / (4 * body.r * reach))) : Math.floor((o.cover.side ? Math.PI : 2 * Math.PI) * ring(o) / (2 * body.r + 0.3));
    const taken = o => { let n = 0; for (const [a, T] of o.at ??= new Map()) if (a !== api && T > h.now) n++; return n; };
    const S = ctx.shelter.filter(o => fits(o) && taken(o) < cap(o)).map(o => { const D = Math.hypot(o.x - h.x, o.z - h.z); return { o, D, k: (o.under ? D : Math.abs(D - ring(o))) - (o.placed ? 3 : 0) }; }).sort((a, b) => a.k - b.k); // a prop the player put down draws them from a little farther than a tree
    if (!S.length || S[0].D > 40) return false;
    const { o, D } = S[0]; o.at.set(api, h.now + 12); h.shel = o; // its place kept while it heads there or stays
    if ((o.under ? D < room(o) : Math.abs(D - ring(o)) < 0.6) && faces(o)) { h.state = Math.random() < 0.6 ? 'graze' : 'sleep'; h.t = 0; h.dur = 3 + Math.random() * 3; h.tuck = false; return true; } // rests (unstick: a rest is not lost)
    const inC = (x, z) => { const d = Math.hypot(x - o.x, z - o.z); return !o.under && !o.cover.side && d < o.cover.r && d > o.cover.core + body.r; }, by = (x, z) => ok(x, z) || inC(x, z); // into a crown: off the walkable ground
    for (let k = 0; k < 9; k++) {
      const u = !!o.under, a = az + (Math.random() - 0.5) * 1.8, r = u ? room(o) * (0.6 + 0.4 * Math.random()) : ring(o);
      let x = o.x + Math.cos(a) * r, z = o.z + Math.sin(a) * r;
      // 23-2: beneath a roof only by a gap between its posts: outside the ring, first to the mouth of the nearest gap (or the next one)
      const ms = u && o.mouths && D > o.under.r ? o.mouths.map(q => [q, Math.hypot(q[0] - h.x, q[1] - h.z)]).sort((p, q) => p[1] - q[1]) : null;
      if (ms && ms[0][1] > 0.3) [x, z] = ms[k % 2][0];
      const L = Math.hypot(x - h.x, z - h.z);
      if (L > 9) { x = h.x + (x - h.x) / L * 8; z = h.z + (z - h.z) / L * 8; }
      if (by(x, z) && (!can || can(x, z)) && open(x, z) && pathClear(h.x, h.z, x, z, by)) { go('walk', x, z, 1.5); return true; }
    }
    return false;
  }
  // inbox 42 D 비 즐기기: no shelter it fits (or all of them full): now and then shakes itself off, splashes in a puddle (little
  // hops, a ring of water at each), or two or three come and doze close beside it (startSocial's nap: 'huddle'); else wanders on
  function rainy() {
    const r = Math.random(), still = (s, d) => { h.state = s; h.t = 0; h.dur = d; h.spl = 0; return true; }, tidy = pe() === 'tidy'; // 17-1 깔끔이: shakes, never splashes
    if (r < (tidy ? 0.35 : 0.15)) return still('shake', 1.3);
    if (r < 0.3 && !tidy && walkable(h.x, h.z)) return still('splash', 1.8);
    return r < 0.45 && startSocial('huddle');
  }
  // 17-1 겁쟁이 in the rain: to the nearest bush (ctx.bushes, habitat.js) within 30, on its far side from the camera, and stays
  // there (a long rest); none: a shelter as anyone, else it curls up where it is
  function hide() {
    const reach = Math.max(-body.seg[0], body.seg[1]) + body.r, az = ctx.az ?? Math.PI / 2;
    const b = (ctx.bushes || []).map(o => [o, Math.hypot(o.x - h.x, o.z - h.z)]).filter(q => q[1] < 30).sort((p, q) => p[1] - q[1]);
    for (const [o, D] of b.slice(0, 3)) {
      if (D < o.r + reach + 0.6) { h.state = 'sleep'; h.t = 0; h.dur = 4 + Math.random() * 3; h.tuck = false; return true; }
      for (let k = 0; k < 6; k++) { const a = az + Math.PI + (Math.random() - 0.5) * 2.4, d = o.r + body.r + 0.15, x = o.x + Math.cos(a) * d, z = o.z + Math.sin(a) * d;
        if (ok(x, z) && open(x, z)) { h.goal = { x, z, act: 'hide', n: 6, fast: true }; if (toward()) return true; h.goal = null; } }
    }
    if (shelter()) return true;
    h.state = 'sleep'; h.t = 0; h.dur = 3 + Math.random() * 2; h.tuck = false; return true;
  }
  // 17-1 호기심쟁이: to a prop just put down (ctx.fresh, habitat.js) it has not been to yet, and a long look at it
  function peek() {
    const o = ctx.fresh.find(o => !(h.seen ??= new Set()).has(o.uid) && Math.hypot(o.x - h.x, o.z - h.z) < 40); if (!o) return false; h.seen.add(o.uid);
    for (let k = 0; k < 8; k++) { const a = Math.atan2(h.z - o.z, h.x - o.x) + (Math.random() - 0.5) * 1.6, d = o.r + reachOf(body) + 0.2 + Math.random() * 0.5, x = o.x + Math.cos(a) * d, z = o.z + Math.sin(a) * d;
      if (ok(x, z) && open(x, z)) { h.goal = { x, z, act: 'look', o, n: 8, fast: true }; if (toward()) return true; h.goal = null; } }
    return false;
  }
  // 23-2: to a spot by one of the props of a whole set (ctx.sets); far off, a few steps that way (it stays a while once there,
  // h.atSet). false: no way found
  function toSet() {
    for (let k = 0; k < 8; k++) {
      const o = ctx.sets[Math.floor(Math.random() * ctx.sets.length)], a = Math.atan2(h.z - o.z, h.x - o.x) + (Math.random() - 0.5) * 2.4, r = o.r + body.r + 0.3 + Math.random() * 1.2;
      let x = o.x + Math.cos(a) * r, z = o.z + Math.sin(a) * r; const L = Math.hypot(x - h.x, z - h.z), far = L > 9;
      if (far) { x = h.x + (x - h.x) / L * 8; z = h.z + (z - h.z) / L * 8; }
      if (ok(x, z) && open(x, z) && pathClear(h.x, h.z, x, z, ok)) { go('walk', x, z, 1.2); h.atSet = !far; return true; }
    }
    return false;
  }
  // 28-2: to a play prop its species uses and it fits (play.js choose: the seat is kept for it); false: none, or no way there
  const me = () => { const S = M[look.stage], R = land(), lab = (x, z) => { const k = R.id(x, z); return k >= 0 && R.area(k) >= ROOM ? k : R.near(x, z, (a, b, L) => R.area(L) >= ROOM, 6)?.[2] ?? -1; }, mine = R && lab(h.x, h.z); return { T: h.now, can: R && ((x, z) => lab(x, z) === mine), lab: R && lab, mine, // inbox 42 C: this side of a bridge (toward walks one land, walk.js crosses by itself; a seat in a prop's kept-off ring, or it standing in one, or a pocket too small to stand in: the land 3 m round)
     sp: rec.species, W, swim: false, s: S.s, reach: body.seg[1] + body.r, back: body.r - body.seg[0], w: 2 * body.r, L: body.seg[1] - body.seg[0] + 2 * body.r, h: S.h * S.s, fig: look.fig, pe: pe() }; }; // 17-1 pe: play.js choose (먹보)
  function toPlay(c = ctx, far, d) { // 17-1: c, far: api.toProp
    const q = choose(c, api, { ...me(), duo: d }, h.x, h.z, far); if (!q) return false; if (far) q.late = true; // 17-1: to its 단짝: runs
    h.goal = { x: q.ax, z: q.az, act: 'play', q, n: 6, fast: q.late, done: ok => ok || leave(q) }; if (toward()) return true; // inbox 42 C: to one left waiting: runs
    h.goal = null; leave(q); return false;
  }
  // inbox 42 C 동물끼리: now and then with others near by (walkers on its own land, free: not on a prop, sent, asleep or with
  // another): 따라 걷기 (walks behind one), 무리 걷기 (the same kind side by side behind it), 술래잡기 (two run, the one caught runs
  // after), 코 맞대기 인사 (walks up nose to nose with one that waits), 모여서 낮잠 (two or three come and sleep beside it; by night
  // only this). h.soc its part: { kind: lead, tail, tag, wait; o the other's api; until }. ctx.onSocial(kind, apis): it happened
  const reachOf = b => Math.max(-b.seg[0], b.seg[1]) + b.r;
  const pals = () => { const R = land(), mine = R?.id(h.x, h.z), out = [];
    for (const b of ctx.crowd) if (b.pal && b !== body && b.pal.free() && Math.hypot(b.x - h.x, b.z - h.z) < 20 && walkable(b.x, b.z) && (!R || R.id(b.x, b.z) === mine)) out.push(b.pal);
    return out.sort(() => Math.random() - 0.5); };
  const over = () => { const R = land(), m = me(), L = R ? R.root(m.mine) : -1; return L >= 0 && due(ctx, h.now, m, st => !m.can(st.x, st.z) && R.root(m.lab(st.x, st.z)) === L); }; // inbox 42 C: one of its kind waits on the bridge's other side
  const say = (kind, os) => ctx.onSocial?.(kind, [api, ...os]); // 13-2 놀이 장면 (habitat.js -> ui): the apis (rec, body)
  function startSocial(only) { // only: 'huddle' (inbox 42 D: in the rain, the nap), 'pal' (17-1: its 단짝 dozes beside it)
    if (!walkable(h.x, h.z)) return false;
    const all = pals(), T = h.now, m = ctx.bf?.get(rec.id), same = all.filter(o => o.rec.species === rec.species), P = only === 'pal' ? all.filter(o => o.rec.id === m) : all.filter(o => Math.hypot(o.body.x - h.x, o.body.z - h.z) < (only ? 20 : 12)).sort((a, b) => (b.rec.id === m) - (a.rec.id === m)), o = P[0]; // its own kind come from further (in the rain's huddle, any from 20); 17-1: its 단짝 first
    const kinds = only || ctx.night ? ['nap'] : [...P.length ? ['follow', 'tag', 'greet'] : [], ...P.length && pe() === 'prank' ? ['tag', 'tag'] : [], ...P.length && ctx.snowy ? ['ball', 'ball'] : [], ...P.length > 1 ? ['nap', 'nap'] : [], ...same.length ? ['herd', 'herd'] : []]; // 15-2: 눈싸움 on snow; 17-1 장난꾸러기: 술래잡기
    if (!kinds.length) return false; const kind = kinds[Math.floor(Math.random() * kinds.length)];
    if (kind === 'follow') { if (!o.join({ kind: 'lead', until: T + 14 })) return false; h.soc = { kind: 'tail', o, until: T + 14 }; say('follow', [o]); return social(); }
    if (kind === 'herd') { // two beside it, a third behind
      const F = same.slice(0, 3).filter((f, i) => f.join({ kind: 'tail', o: api, until: T + 20, side: i < 2 ? (i ? -1 : 1) * (body.r + f.body.r + 0.35) : 0, back: i < 2 ? 0.3 : null }));
      if (!F.length) return false; h.soc = { kind: 'lead', until: T + 20 }; say('herd', F); return social(); }
    if (kind === 'tag') { if (!o.join({ kind: 'tag', o: api, it: false, until: T + 15 })) return false;
      h.soc = { kind: 'tag', o, it: true, until: T + 15, from: T + 1.2 }; say('tag', [o]); h.state = 'jump'; h.t = 0; h.dur = 0.55; return true; } // a hop: off we go
    if (kind === 'ball') { if (!o.join({ kind: 'ball', o: api, until: T + 9 })) return false; h.soc = { kind: 'ball', o, until: T + 9 }; say('snowball', [o]); return social(); }
    if (kind === 'greet') { const b = o.body, d = Math.hypot(h.x - b.x, h.z - b.z) || 1, D = body.seg[1] + body.r + b.seg[1] + b.r + 0.05;
      if (!o.join({ kind: 'wait', o: api, until: T + 10 })) return false;
      h.goal = { x: b.x + (h.x - b.x) / d * D, z: b.z + (h.z - b.z) / d * D, act: 'greet', o, D, n: 4, done: ok => { if (!ok && o.soc?.o === api) o.soc = null; } };
      if (toward()) return true; h.goal = null; o.soc = null; return false; }
    // nap: a spot for each beside it (side by side, facing as it does), free of the others and of each other
    const c = Math.cos(body.yaw), sn = -Math.sin(body.yaw), got = [], who = [];
    for (const f of P.slice(0, 3)) for (const k of [1, -1, 2, -2]) {
      const sd = Math.sign(k) * (body.r + f.body.r + 0.08 + (Math.abs(k) - 1) * (2 * f.body.r + 0.1)), x = h.x - sn * sd, z = h.z + c * sd;
      if (walkable(x, z) && free(ctx.crowd, f.body, x, z, body.yaw) && got.every(q => Math.hypot(q[0] - x, q[1] - z) > q[2] + f.body.r + 0.05)) { got.push([x, z, f.body.r, f]); break; }
    }
    if (got.length < (only ? 1 : 2)) return false; // the rain's huddle: one beside it will do
    let n = 0; for (const [x, z, , f] of got) if (f.send(x, z, 'nap', { yaw: body.yaw, dur: 14 + Math.random() * 4, done: ok => { if (ok && ++n === Math.min(2, got.length)) say(only || 'nap', who); } })) who.push(f);
    h.tuck = false; h.state = 'sleep'; h.t = 0; h.dur = 18 + Math.random() * 4; return true;
  }
  // its part, when it picks what next; false: over (the time is up, the other is gone, or no way on)
  function social() {
    const s = h.soc, o = s.o, T = h.now;
    if (T > s.until || (o && !ctx.crowd.has(o.body))) { h.soc = null; return false; }
    const idle = (d, face) => { if (face != null) h.face = face; h.state = 'idle'; h.t = 0; h.dur = d; return true; };
    if (s.kind === 'wait') return idle(0.4, Math.atan2(-(o.body.z - h.z), o.body.x - h.x)); // turns to the one coming to greet it
    if (s.kind === 'lead') { // walks on, a few steps at a time, much the way it faces
      for (let k = 0; k < 20; k++) { const a = h.yaw + (Math.random() - 0.5) * (k < 10 ? 1.2 : 6), d = 3 + Math.random() * 3, x = h.x + Math.cos(a) * d, z = h.z - Math.sin(a) * d;
        if (walkable(x, z) && near(x, z) && open(x, z) && pathClear(h.x, h.z, x, z, ok)) { go('walk', x, z, 1.1); return true; } }
      h.soc = null; return false; }
    const b = o.body, d = Math.hypot(b.x - h.x, b.z - h.z);
    if (s.kind === 'ball') { // 15-2 눈싸움: closer if far, then face the other and throw (the ball: habitat.js ctx.onBall), again and again till the time is up
      if (d > 8) { const f = (d - 5) / d, tx = h.x + (b.x - h.x) * f, tz = h.z + (b.z - h.z) * f;
        if (ok(tx, tz) && pathClear(h.x, h.z, tx, tz, ok)) { go('walk', tx, tz, 1.4); return true; } h.soc = null; return false; }
      h.face = Math.atan2(-(b.z - h.z), b.x - h.x); h.state = 'throw'; h.t = 0; h.dur = 1.2 + Math.random() * 0.9; h.thrown = false; return true; }
    if (s.kind === 'tail') { // to its place behind (or beside) the one it follows
      const c = Math.cos(b.yaw), sn = -Math.sin(b.yaw), back = s.back ?? b.r - b.seg[0] + body.seg[1] + body.r + 0.4, side = s.side || 0;
      const x = b.x - c * back - sn * side, z = b.z - sn * back + c * side, L = Math.hypot(x - h.x, z - h.z);
      if (L < 0.5) return idle(0.3, b.yaw);
      const f = Math.min(1, 3.5 / L), tx = h.x + (x - h.x) * f, tz = h.z + (z - h.z) * f;
      if (ok(tx, tz) && pathClear(h.x, h.z, tx, tz, ok)) { go('walk', tx, tz, L > 2 ? 1.8 : 1.2); return true; }
      h.soc = null; return false; }
    // tag: it runs at the other (caught: the other is it, after a moment); the other runs off, away from it
    const touch = reachOf(body) + reachOf(b) + 0.3;
    if (s.it) { if (T < s.from) return idle(0.2, Math.atan2(-(b.z - h.z), b.x - h.x)); if (d < touch) return tagged();
      const f = Math.min(4, d - touch * 0.6) / d, tx = h.x + (b.x - h.x) * f, tz = h.z + (b.z - h.z) * f;
      if (ok(tx, tz) && pathClear(h.x, h.z, tx, tz, ok)) { go('walk', tx, tz, 2.4); return true; } h.soc = null; return false; }
    for (let k = 0; k < 16; k++) { const a = Math.atan2(h.z - b.z, h.x - b.x) + (Math.random() - 0.5) * (k < 8 ? 1.6 : 4), L = 3 + Math.random() * 3, x = h.x + Math.cos(a) * L, z = h.z + Math.sin(a) * L;
      if (walkable(x, z) && near(x, z) && open(x, z) && pathClear(h.x, h.z, x, z, ok)) { go('walk', x, z, 2); return true; } }
    return idle(0.3); // cornered: waits to be caught
  }
  function tagged() { const s = h.soc, os = s.o.soc; if (os?.o !== api) { h.soc = null; return false; }
    s.it = false; os.it = true; os.from = h.now + 1.5; s.n = os.n = (s.n || 0) + 1; if (s.n >= 4) s.until = os.until = h.now + 1; // a few rounds
    s.o.poke(); h.state = 'jump'; h.t = 0; h.dur = 0.55; return true; }
  const endPlay = () => { if (!h.play) return; leave(h.play); h.play = null; if (h.state === 'play') { h.state = 'idle'; h.t = 0; h.dur = 0.8 + Math.random(); } };
  // 28-1: toward h.goal, 8 a walk (a way round if the straight one is blocked); there, what the spot is for: rest (grazes a
  // while), nap, bath (dozes in the hot spring), slide (the penguin slides down the sled hill: walk.slide), eat (the orchard's
  // fruit), run (a new zone's first visitors: a happy jump). false: no way found (gives up after n tries)
  function toward() {
    const g = h.goal, L = Math.hypot(g.x - h.x, g.z - h.z);
    if (L < (g.act === 'eat' ? 1.3 : 0.6)) { h.goal = null; return arrive(g); } // eat: the fruit lies at the tree's rim, the head reaches it
    if (--g.n < 0 || (g.s = (g.s || 0) + 1) > 24) { h.goal = null; g.done?.(false); return false; } // no way, or going round and round
    // inbox 42 B: no straight way: along its land (land.js: round the props, in and out by a fence's gap), 8 at most a walk; at the
    // way's end (the land nearest the spot): there. No way (behind a closed fence, or on another land): gives up now
    const R = land();
    if (R && !pathClear(h.x, h.z, g.x, g.z, ok)) {
      while (g.via?.length && Math.hypot(g.via[0][0] - h.x, g.via[0][1] - h.z) < 0.7) g.via.shift();
      if (g.via && !g.via.length) { h.goal = null; return arrive(g); }
      if (!g.via || !pathClear(h.x, h.z, ...g.via[0], ok)) g.via = R.route(h.x, h.z, g.x, g.z, (a, b, c, d) => pathClear(a, b, c, d, ok));
      if (!g.via) { h.goal = null; g.done?.(false); return false; }
      if (!g.via.length) { h.goal = null; return arrive(g); }
      const [x, z] = g.via[0], d = Math.hypot(x - h.x, z - h.z), f = Math.min(1, 8 / d); g.n++;
      go('walk', h.x + (x - h.x) * f, h.z + (z - h.z) * f, g.fast ? 2.4 : 1.3); return true;
    }
    for (let k = 0; k < 10; k++) {
      const a = Math.atan2(g.z - h.z, g.x - h.x) + (k ? (Math.random() - 0.5) * 0.35 * k : 0), d = Math.min(L, 8) * (k ? 0.6 + Math.random() * 0.4 : 1);
      const x = h.x + Math.cos(a) * d, z = h.z + Math.sin(a) * d;
      if (ok(x, z) && (k || open(x, z)) && pathClear(h.x, h.z, x, z, ok)) { go('walk', x, z, g.fast ? 2.4 : 1.3); if (k || L > 8) g.n++; return true; }
    }
    return false;
  }
  function arrive(g) {
    const T = (a, b) => a + Math.random() * (b - a);
    if (g.act === 'play') { h.play = start(g.q, h.x, h.z, h.yaw, h.now); ctx.onPlay?.(g.q); h.state = 'play'; h.t = 0; h.pk = 0; if (!duo(ctx, g.q) && g.q.st.kind === 'seesaw' && !g.q.st.seats[1 - g.q.i] && ctx.bf?.has(rec.id)) [...ctx.crowd].find(b => b.pal?.rec.id === ctx.bf.get(rec.id))?.pal.toProp(g.q.st); return true; } // 28-2: on it (update's play); 17-1: its 단짝 to the seesaw's other end (not mate(): the seat is off its land)
    if (g.act === 'look') { const o = g.o; h.face = Math.atan2(-(o.z - h.z), o.x - h.x); h.state = 'nuzzle'; h.t = 0; h.dur = 2.4; return true; } // 17-1 호기심쟁이: sniffs at the new prop
    if (g.act === 'hide') { h.state = 'sleep'; h.t = 0; h.dur = T(5, 8); h.tuck = false; return true; } // 17-1 겁쟁이: by the bush
    if (g.act === 'slide' && g.to && W.slide) { go('walk', g.to[0], g.to[1], 2.4 / W.pace); h.slide = true; // q1 썰매 언덕 (?z143=1: to.up): then to the steps' foot, up them, down again (three slides at most)
      const U = g.to.up, lap = g.lap ?? 0; if (U && lap < 2 && Math.random() < 0.85) h.after = () => { h.goal = { x: U[0], z: U[1], act: 'climb', to: g.to, lap: lap + 1, top: [g.x, g.z], n: 4 }; }; return true; }
    if (g.act === 'climb') { const U = g.to.up; go('walk', U[2], U[3], 0.75); h.after = () => { h.goal = { x: g.top[0], z: g.top[1], act: 'slide', to: g.to, lap: g.lap, n: 4 }; }; return true; } // up the plank steps, slowly
    if (g.act === 'run') { h.state = 'jump'; h.t = 0; h.dur = 0.55; return true; }
    if (g.act === 'dig') { h.state = 'graze'; h.t = 0; h.dur = T(4, 6); ctx.onDig?.(h.x, h.z);
      if (g.to?.dg) { const F = g.to, a = h.face = Math.atan2(-(F.fz - h.z), F.fx - h.x), d = body.seg[1] + body.r * 0.3; h.dg = 1; h.gk = 0; F.hit = [h.x + Math.cos(a) * d, h.z - Math.sin(a) * d, h.dur, body.r]; } // q1 B 큰 발굴터: paws at it, sand flying (sandUp); zoneprops.js opens a hole there, a bone in it
      g.done?.(true); return true; } // 14-3 화석 발굴: paws at the sand a while (habitat.js: a puff, now and then a fossil)
    if (g.act === 'roll') { h.state = 'roll'; h.t = 0; h.dur = g.to?.mud ? 4 : 2.6; if (g.to?.mud) g.to.hit = [h.x, h.z, h.dur, body.r, h.yaw]; g.done?.(true); return true; } // 15-2: by the snow pile, a roll in the snow; q1 B the mudflat's wallow (to.mud): longer, zoneprops.js splashes the mud, leaves its print
    if (g.act === 'bridge') { if (ctx.onBridge) { h.state = 'idle'; h.t = 0; h.dur = 1; } else { ctx.onBridge = h; go('cross', g.far.x, g.far.z, 1.3); } return true; } // inbox 42 C: at the landing: over (one at a time)
    if (g.act === 'eat') { h.after = g.done; h.state = 'graze'; h.t = 0; h.dur = pe() === 'glutton' ? 7 : 3; return true; } // 17-1 먹보: at the fruit a long while
    if (g.act === 'greet') { const o = g.o, b = o.body; h.state = 'idle'; h.t = 0; h.dur = 0.5; // inbox 42 C 코 맞대기: the other still waits for it: nose to nose
      if (o.soc?.kind === 'wait' && o.soc.o === api && Math.hypot(b.x - h.x, b.z - h.z) < g.D + 1) { h.face = Math.atan2(-(b.z - h.z), b.x - h.x); h.state = 'nuzzle'; h.dur = 1.8; o.nuzzle(h.x, h.z); say('greet', [o]); }
      else if (o.soc?.o === api) o.soc = null; return true; }
    if (g.act === 'shake') { h.state = 'shake'; h.t = 0; h.dur = 1.3; return true; } // 129: out of the spring: shakes the water off
    if (g.act === 'sniff') { if (g.to) h.face = Math.atan2(-(g.to[1] - h.z), g.to[0] - h.x); h.sn = 1; h.state = 'graze'; h.t = 0; h.dur = T(6, 9); g.done?.(true); return true; } // 143 꽃 언덕: lies down at the flowers, sniffing them
    if (g.act === 'ford' && g.to) { const F = ctx.spots.find(s => s.act === 'ford' && s.to === g.to)?.ford; // 143 개울 갈래: over the stepping stones to the other bank, a hop a stone
      if (F?.every(p => p[2] != null)) { h.fp = [[h.x, h.z, heightAt(h.x, h.z), 0], ...F, [g.to[0], g.to[1], heightAt(...g.to), 0]]; h.fi = 0; h.state = 'ford'; h.t = 0; g.done?.(true); return true; } } // its stones' tops (zoneprops.js); none: stays as at a rest
    if (g.act === 'drink' && g.to) { h.face = Math.atan2(-(g.to[1] - h.z), g.to[0] - h.x); h.dr = 1; h.state = 'graze'; h.t = 0; h.dur = T(5, 8); g.done?.(true); return true; } // 143: at the water's edge, head down to it, lapping
    if (g.act === 'sun') { if (g.to) h.face = Math.atan2(-(g.to[1] - h.z), g.to[0] - h.x); h.sun = 1; h.tuck = false; h.state = 'sleep'; h.t = 0; h.dur = g.dur ?? T(10, 16); g.done?.(true); return true; } // 143 B 모래톱: flat on its belly in the sun
    if (g.act === 'sanddig') { if (g.to) h.face = Math.atan2(-(g.to[1] - h.z), g.to[0] - h.x); h.dg = 1; h.gk = 0; h.state = 'graze'; h.t = 0; h.dur = T(5, 7); g.done?.(true); return true; } // 143 B 모래톱: paws at the sand, grains flying (sandUp)
    if (g.act === 'shower') { if (g.to) h.face = Math.atan2(-(g.to[1] - h.z), g.to[0] - h.x); h.sw = g.to || 1; h.wk = 0; h.state = 'graze'; h.t = 0; h.dur = T(5, 8); g.done?.(true); return true; } // 143 B 폭포 물 맞기: under the lip's stream, eyes shut, drops off its back (wetUp); then out to shake (h.sw: where)
    if (g.act === 'spray') { if (g.to) h.face = Math.atan2(-(g.to[1] - h.z), g.to[0] - h.x); h.wet = 1; h.wk = 0; h.state = 'shake'; h.t = 0; h.dur = 1.8; g.done?.(true); return true; } // 143 B 물보라 속 몸 털기: a wet dog's, drops flying
    if (g.act === 'tumble' && g.to) { go('walk', g.to[0], g.to[1], 2.2); h.tum = { n: Math.max(2, Math.round(Math.hypot(g.to[0] - h.x, g.to[1] - h.z) / 1.8)) }; h.ghost = true; return true; } // 143: rolls down the hill's lane, side over side (through the others), then shakes
    if (g.act === 'treeshake' && g.to?.x != null) { const T = g.to, D = Math.hypot(T.x - h.x, T.z - h.z); h.face = Math.atan2(-(T.z - h.z), T.x - h.x); // q1 과수원: butts the trunk
      h.bt = Math.min(0.7, Math.max(0.05, D - 0.42 - (body.seg[1] + body.r))); h.state = 'nuzzle'; h.t = 0; h.dur = 2.6; h.snw = T.snow ? 1 : 0; T.shake = { x: h.x, z: h.z, yaw: h.face }; g.done?.(true); return true; } // three times (h.bt: a step in to it), the crown shakes, a fruit drops (zoneprops.js)
    if (g.act === 'gaze' && g.to) { h.face = Math.atan2(-(g.to[1] - h.z), g.to[0] - h.x); h.gz = 1; h.tuck = false; h.state = 'sleep'; h.t = 0; h.dur = g.dur ?? T(14, 22); g.done?.(true); // q1 전망 언덕: lies on the top's edge, eyes open, looking out west
      if (g.dur == null) { const S = ctx.spots.filter(s => s.act === 'gaze' && Math.hypot(s.x - h.x, s.z - h.z) > 1 && Math.hypot(s.x - h.x, s.z - h.z) < 5), used = [], n = ctx.night > 0.05 && ctx.night < 0.6 ? 3 : 1; // by dusk two or three more come (they call no more)
        for (const f of pals().slice(0, n)) { const q = S.find(s => !used.includes(s) && free(ctx.crowd, f.body, s.x, s.z)); if (q && f.send(q.x, q.z, 'gaze', { to: q.to, dur: T(12, 18) })) used.push(q); } }
      return true; }
    if (g.act === 'fish' && g.to?.x != null) { const F = g.to, k = g.k ?? 0, D = Math.hypot(h.x - F.x, h.z - F.z) || 1, want = F.r + body.seg[1] + body.r * 0.5; // a big one (the polar bear) first backs off till its nose is at the rim
      if (k === 0 && !g.back && D < want - 0.15) { h.goal = { x: F.x + (h.x - F.x) / D * want, z: F.z + (h.z - F.z) / D * want, act: 'fish', to: F, back: 1, n: 2, done: g.done, dur: g.dur }; return toward(); }
      h.face = Math.atan2(-(F.z - h.z), F.x - h.x); h.t = 0; // q1 얼음판: lies by the ice-fishing hole, eyes on it (gz 2: chin down);
      if (k === 0) { h.gz = 2; h.tuck = false; h.state = 'sleep'; h.dur = T(8, 12); g.done?.(true); } else if (k === 1) { h.dr = 1; h.state = 'graze'; h.dur = 2.6; F.bite = 1; } else { h.state = 'jump'; h.dur = 0.55; } // then up for a look down into it (a fish leaps: zoneprops.js), a happy hop
      if (k < 2) h.after = () => { h.goal = { x: h.x, z: h.z, act: 'fish', to: F, k: k + 1, back: 1, n: 2 }; }; return true; }
    if (g.act === 'shade' && g.to) { const a = Math.atan2(h.z - g.to[1], h.x - g.to[0]) + (Math.random() < 0.5 ? 0 : Math.PI); h.face = Math.atan2(-Math.cos(a), -Math.sin(a)); // 143 작은 숲: lies down in the old tree's shade, side on round its trunk (a ring from afar)
      h.nap = 1; h.tuck = false; h.state = 'sleep'; h.t = 0; h.dur = g.dur ?? T(16, 24); g.done?.(true);
      if (g.dur == null) { const S = ctx.spots.filter(s => s.act === 'shade' && s.to?.[0] === g.to[0] && s.to[1] === g.to[1] && Math.hypot(s.x - h.x, s.z - h.z) > 1.5), used = []; // and calls two or three near by to the others (they come for a while: they call no more)
        for (const f of pals().slice(0, 3)) { const q = S.find(s => !used.includes(s) && free(ctx.crowd, f.body, s.x, s.z)); if (q && f.send(q.x, q.z, 'shade', { to: g.to, dur: T(14, 20) })) used.push(q); } }
      return true; }
    if (g.act === 'den' && g.to) { h.face = Math.atan2(-(g.to[1] - h.z), g.to[0] - h.x); h.nap = 2; h.tuck = false; h.state = 'sleep'; h.t = 0; h.dur = g.dur ?? T(18, 26); g.done?.(true); return true; } // q1 얼음 동굴: curls up inside, its nose to the mouth
    if (g.act === 'leafnap' && g.to?.bed && !(g.to.who && g.to.who.a !== api)) { const B = g.to; /* a bed taken meanwhile by another: not on top of it */ h.face = Math.atan2(-(B.fz - h.z), B.fx - h.x); h.nap = 1; h.tuck = false; h.state = 'sleep'; h.t = 0; h.dur = g.dur ?? T(18, 26); // q1 고사리 숲: lies on the bed of fronds,
      if (!B.who) B.who = { a: api, r: body.r, seg: body.seg, ht: M[look.stage].h * M[look.stage].s }; g.done?.(true); return true; } // heaped over with leaves, its head out (zoneprops.js)
    if (g.act === 'peek' && g.to?.nx != null) { const M = g.to, M0 = MODELS[SP[rec.species].model][look.stage], k = g.k ?? 0, d = (h.x - M.x) * M.nx + (h.z - M.z) * M.nz, want = 0.2 + body.seg[1] + body.r * 0.5; // q1 얼음 기둥: its nose up to the slab's face
      if (k === 0 && !g.back && Math.abs(d - want) > 0.25) { h.goal = { x: h.x + (want - d) * M.nx, z: h.z + (want - d) * M.nz, act: 'peek', to: M, back: 1, n: 2, done: g.done, dur: g.dur }; return toward(); }
      h.face = Math.atan2(M.nz, -M.nx); h.t = 0; // sniffs at the face in the ice (its breath fogs it: zoneprops.js), starts back with a hop, then lies gazing at it
      if (k === 0) { h.state = 'nuzzle'; h.dur = 2.4; M.fog = { x: h.x - M.nx * d, z: h.z - M.nz * d, y: (M0.attach?.head?.p[1] ?? 1.2) * M0.s * 0.8 }; g.done?.(true); } else if (k === 1) { h.state = 'jump'; h.dur = 0.55; } else { h.gz = 1; h.tuck = false; h.state = 'sleep'; h.dur = T(8, 12); }
      if (k < 2) h.after = () => { h.goal = { x: h.x, z: h.z, act: 'peek', to: M, k: k + 1, back: 1, n: 2 }; }; return true; }
    if (g.act === 'pad' && g.to?.y != null && !g.to.busy) { const P = g.to; P.busy = api; h.pad = { P, x0: h.x, z0: h.z, y0: root.position.y }; // 143 B 연꽃 습지: from the rim up on to the giant pad (zoneprops.js: y its top),
      h.face = Math.atan2(-(P.z - h.z), P.x - h.x); h.state = 'sleep'; h.t = 0; h.dur = g.dur ?? T(12, 18); g.done?.(true); return true; } // lies there eyes shut, the pad sunk a little, then back off where it came
    // 143 B 갈대밭: from the open channel on into a pocket in the tall reeds, and dozes there a while (hidden)
    if (g.act === 'reedswim' && g.to) { h.goal = { x: g.to[0], z: g.to[1], act: 'nap', dur: T(10, 16), n: 6 }; return toward(); }
    h.soak = g.act === 'bath' && g.soak || null; // 129: in to its chin, eyes shut (sleep; how deep: below)
    if (h.soak && g.yaw == null) { const P = h.soak.pool, dx = h.x - P.x, dz = h.z - P.z; if (Math.hypot(dx, dz) > 0.8) h.face = h.soak.in ? Math.atan2(dz, -dx) : Math.atan2(-dz, dx); } // chin to the rim, its body out in the pool (139-3 in: back to the rim, face to the pool)
    if (g.yaw != null) h.face = g.yaw; // inbox 42 C 모여서 낮잠: side by side, facing as the first one does
    h.state = g.act === 'nap' || g.act === 'bath' ? 'sleep' : Math.random() < 0.6 ? 'graze' : 'idle'; h.t = 0;
    h.dur = g.dur ?? (g.act === 'bath' ? T(8, 12) : g.act === 'nap' ? T(6, 10) : T(4, 8)); g.done?.(true); return true;
  }
  // blocked (by an animal or a prop): head somewhere else at once, a spot whose first step is free; none: look again in 0.5 s
  function detour() {
    if (h.then) { h.then = null; ctx.onBridge = null; } // gave up on the bridge
    // inbox 42 C: on the way to a toy, held up by it or its players 2 m off: on from here (the pose takes it to the seat). Going
    // somewhere: a short step round that gets no farther from it (was 2.5-8.5 m any way: it went to and fro and never got there)
    const g = h.goal, D = g && Math.hypot(g.x - h.x, g.z - h.z); if (g?.act === 'play' && D < 2) { h.goal = null; return arrive(g); }
    for (let k = 0; k < 30; k++) {
      const a = Math.random() * Math.PI * 2, d = g ? 1.5 + Math.random() * 3 : 2.5 + Math.random() * 6, nx = h.x + Math.cos(a) * d, nz = h.z + Math.sin(a) * d;
      if ((k > 20 || near(nx, nz) && (!g || Math.hypot(g.x - nx, g.z - nz) < D + 1)) && open(nx, nz) && pathClear(h.x, h.z, nx, nz, ok) && !blocked(ctx.crowd, body, h.x + Math.cos(a) * 0.05, h.z + Math.sin(a) * 0.05)) return go('walk', nx, nz, 1.3);
    }
    h.state = 'idle'; h.t = 0; h.dur = 0.5; h.stuck = true;
    if ((h.fail = (h.fail || 0) + 1) >= 3) unstick();
  }
  // inbox 42 B 끼임: no way round 3 times running, 20 s on the go without getting anywhere, standing in a prop, or on a pocket of land
  // too small to stand in: a hop (through whoever is in the way) to the nearest free spot of its own land; no room there (a fence
  // closed too tight): to the nearest of the board's main land, outside, and a note once (ctx.cramped)
  // 344 B: its capsule 0.15 into a still body (a placed prop's, a rock's or a bush's: round, not an animal's or the train's). ok() looks
  // at its middle only: a prop put down over its back end, a rock beside it, and it grazed on half inside (meadow 통과: sheep ↔ shelf)
  // 344 B review M4: not while under a shelter (h.shel: it went in under the roof on purpose, its posts or a tree trunk are beside it)
  const inProp = () => { for (const o of ctx.crowd) if (!o.duo && !o.rail && !o.seg[0] && !o.seg[1] && depth(o, body) > 0.15) return true; return false; };
  function unstick() {
    h.fail = h.lost = 0; h.shel = null; const R = land(); if (!R) return;
    const here = R.id(h.x, h.z), mine = here >= 0 && R.area(here) >= ROOM ? R.root(here) : -1, step = ok(h.x, h.z) ? 1.2 : 0;
    const by = (L, f) => R.near(h.x, h.z, (x, z, M) => R.root(M) === L && Math.hypot(x - h.x, z - h.z) > step && (!f || free(ctx.crowd, body, x, z) && open(x, z)));
    let q = mine >= 0 ? by(mine, 1) || by(mine, 0) : null; // its own land, crowded or not: never out of a closed fence while there is room in it
    if (mine < 0) { q = by(R.main, 1); if (q && here >= 0 && R.root(here) !== R.main) ctx.cramped?.(); }
    if (!q) return;
    if (h.then) { h.then = null; ctx.onBridge = null; }
    h.goal?.done?.(false); h.goal = null; go('hop', q[0], q[1], 3.2); h.ghost = true;
  }
  // in the way of one crossing the bridge: move off (resting or strolling only)
  body.yield = () => { if (!api.hold && ['idle', 'graze', 'sleep', 'walk'].includes(h.state)) detour(); };
  // crossing, held up: off the deck end the crossing and go round; on the deck turn back
  const giveUp = () => { if (ctx.deckAt(h.x, h.z) > -Infinity) return go('cross', h.sx, h.sz, 1.3); ctx.onBridge = null; detour(); };
  // move to fraction k of the way; false (and no move) if that walks into someone. h.face: where it wants to look;
  // h.yaw: where it looks now (drawn and collided with), turning toward h.face below
  const step = k => {
    const nx = h.sx + (h.tx - h.sx) * k, nz = h.sz + (h.tz - h.sz) * k, dx = nx - h.x, dz = nz - h.z;
    if (!h.ghost && (h.by = blocked(ctx.crowd, body, nx, nz))) return false;
    if (dx * dx + dz * dz > 1e-8) { h.face = Math.atan2(-dz, dx); body.at = h.now; } // body.at: when it last moved
    h.x = body.x = nx; h.z = body.z = nz; return true;
  };
  // h.low: resting in the water a swimmer lies down (sinks by its leg length, no deeper than it floats); a shallow one (the capybara)
  // sinks to its float depth, half under even on the shallow rim (the rest of it is hidden under the bed)
  const ground = (b = heightAt(h.x, h.z)) => { const g = Math.max(b, ctx.deckAt(h.x, h.z)), S = M[look.stage];
    return W.water === 'swim' ? Math.max(g - (h.low || 0), ctx.water - W.float * S.h * S.s) : g; };
  const unpad = () => { const P = h.pad.P; if (P.busy === api) { P.busy = null; P.dip = 0; } h.pad = null; }; // 143 B: off the giant pad (it floats up again)

  const api = {
    rec, look, obj: root, pickTarget: root, position: root.position,
    hold: false, // true while it hatches: stands still where the egg is
    rest: () => new THREE.Vector3(h.x, ground(), h.z),
    drop(x, z, from = 0) { endPlay(); h.soc = null; h.x = h.tx = x; h.z = h.tz = z; h.then = null; if (h.goal) h.goal.via = null; /* 129: sent, then put down elsewhere: its way from here */ if (ctx.onBridge === h) ctx.onBridge = null; h.state = 'drop'; h.t = dropFrom(from); }, // out of the nest menu, onto this spot (inbox 42 E: from: let go that high up)
    water: W.water, // inbox 42 E: where else it may be put down (habitat.js carry)
    // inbox 42 E 꾹 눌러 옮기기: held up over x, z (habitat.js); whatever it was doing or going to is dropped
    carry(x, z) { if (h.state !== 'carry') { endPlay(); h.goal?.done?.(false); h.goal = h.after = h.soc = h.shel = null; h.stuck = false; h.fail = 0; if (h.then || ctx.onBridge === h) { h.then = null; if (ctx.onBridge === h) ctx.onBridge = null; } h.state = 'carry'; }
      h.x = h.tx = x; h.z = h.tz = z; h.t = 0; },
    spin(d) { if (h.state === 'carry') h.yaw = h.face = h.yaw + d; }, // 69-1: held up, the finger's sideways push turns it round
    // inbox 42 E: put down on the play prop st: to its seat now (play.js choose, that prop only), if it fits and the seat is on its land
    use(st) { const q = choose({ play: [st], night: ctx.night }, api, me(), h.x, h.z, 99); if (!q) return null; if (ok(q.ax, q.az)) { h.x = h.tx = q.ax; h.z = h.tz = q.az; } // lands at its seat (kept for it): on at once
      h.goal = { x: q.ax, z: q.az, act: 'play', q, n: 6, done: ok => ok || leave(q) }; return [h.x, h.z]; },
    // on the camera's line to the followed animal (habitat.js; n: the line's side normal, d: how far off it, signed): walk off
    // to the near side, a body length clear of the line (the far side, or further, if that's taken)
    shoo(nx, nz, d) {
      if (api.hold || h.now < (h.shoo || 0) || !['idle', 'graze', 'sleep', 'walk'].includes(h.state)) return;
      h.shoo = h.now + 1.5; const reach = body.r + Math.max(-body.seg[0], body.seg[1]) + 0.6, s = d < 0 ? -1 : 1;
      for (const [sg, k] of [[s, 1], [-s, 1], [s, 1.6], [-s, 1.6]]) {
        const m = sg * reach * k - d, x = h.x + nx * m, z = h.z + nz * m;
        if (ok(x, z) && open(x, z) && pathClear(h.x, h.z, x, z, ok)) { if (h.then) { h.then = null; ctx.onBridge = null; } return go('walk', x, z, 1.6); }
      }
    },
    // 28-1: go to x, z (walking, fast: running) and do act there (toward / arrive above); done(ok) when there (eat: when eaten) or given up
    // (28-2 act 'play': q, the seat play.js choose kept for it)
    send(x, z, act, { fast = false, done, to, q, yaw, dur, soak } = {}) {
      if (api.hold || !['idle', 'graze', 'sleep', 'walk', 'hop'].includes(h.state) || h.gz && act === 'eat') return false; // q1: a dropped fruit doesn't pull one off the lookout (the next nearest goes)
      if (h.then) { h.then = null; ctx.onBridge = null; } h.goal?.done?.(false); h.after = null; h.soc = null; h.nap = h.gz = 0; // 143: sent off from the shade (even to a sleep again at once)
      h.goal = { x, z, act, to, fast, done, q, yaw, dur, soak, n: 6 }; if (!toward()) { h.state = 'idle'; h.t = 0; h.dur = 0.4; } return true;
    },
    busy: () => !!h.goal || !!h.after || !!h.play,
    st: () => h.state, sh, // 344 B: what it is doing, its blob shadow (tools/glitch-live.mjs reads them)
    toProp(st, d) { // 17-1: to the seesaw its 단짝 is on (113 d: me.duo, play.js; called by it, it leaves a walk or hop, as send)
      if (d && !api.hold && !h.play && !h.then && !h.shel && ctx.onBridge !== h && ['idle', 'graze', 'walk', 'hop'].includes(h.state)) { h.goal?.done?.(false); h.goal = h.after = h.soc = null; h.state = 'idle'; }
      return api.free() && toPlay({ play: [st], night: ctx.night }, 40, d);
    },
    // inbox 42 C: free to join another (social): not held, sent, on a prop, with another, asleep or on the bridge
    free: () => !api.hold && !h.goal && !h.after && !h.play && !h.soc && !h.shel && !h.then && ctx.onBridge !== h && ['idle', 'graze', 'walk'].includes(h.state),
    join(s) { if (!api.free()) return false; h.soc = s; h.stuck = false; h.state = 'idle'; h.t = 0; h.dur = 0; return true; }, // its part, from its next pick
    get soc() { return h.soc; }, set soc(v) { h.soc = v; },
    get state() { return h.state; }, // 13-0: what it is doing (sound.js: steps, breath asleep, bites grazing)
    nuzzle(x, z) { h.soc = null; h.face = Math.atan2(-(z - h.z), x - h.x); h.state = 'nuzzle'; h.t = 0; h.dur = 1.8; },
    // 69-2 쓰다듬기: z 'like' (habitat.js: the tap on its 좋아하는 곳) jumps with a twirl; 'dislike' turns its head away (no jump)
    pat(z) { if (h.state === 'ford') return; if (z !== 'dislike' || h.play || h.state === 'cross' || h.then) { api.poke(); if (z === 'like') h.joy = Math.random() < 0.5 ? 1 : -1; return; }
      if (h.state === 'carry') return; h.state = 'snub'; h.t = 0; h.dur = 1.1; h.side = Math.random() < 0.5 ? 1 : -1; },
    poke() { if (h.state === 'ford') return; h.joy = 0; if (h.play) { h.pk = 0.5; return; } // 28-2: on a prop, a little bounce (it stays on)
      if (h.state === 'cross') h.back = { t: h.t, dur: h.dur }; else if (h.then) { h.then = null; ctx.onBridge = null; } h.state = 'jump'; h.t = 0; h.dur = 0.55; }, // on the bridge it carries on after the jump; on the way there it gives up
    update(dt, t) {
      look.update(dt);
      let lift = 0, sq = 1, rot = 0, gait = 'still', ph = 0, tuck = 0, py = null, lie = 0, shut = false, roll = 0, spin = 0, ox = 0, oz = 0; // py: 28-2 on a prop, its height (world); spin: 69-2 a turn on top of its yaw
      if (api.hold) { endPlay(); h.soc = h.shel = null; h.state = 'idle'; h.t = 0; h.then = null; if (ctx.onBridge === h) ctx.onBridge = null; }
      // <sec263> 275 B 태엽 속 시크릿 (data.js windup): figure pose.wind, the key and gears (materials.js parts275); 'rest' unless walking
      if (h.wu ??= !!SP[rec.species].extra?.some(v => v.id === rec.variant && v.windup)) { pose.wind = 'rest'; if (h.state !== 'walk') h.wd = 0; } // picked up, sent off mid run-down: not carried into the next walk
      // </sec263>
      h.t += dt; h.now = t; if (h.state !== 'graze') h.sn = h.dr = 0; if (h.state !== 'sleep') h.nap = h.gz = 0; if (h.state !== 'nuzzle') h.bt = h.snw = 0; // 143: sniffing only while it grazes there, lying in the shade only while it sleeps there
      let dig = 0, spr = 0, wing = 0; if (h.state !== 'graze') h.dg = h.sw = 0; if (h.state !== 'sleep') h.sun = 0; if (h.state !== 'shake') h.wet = 0; // 143 B the sandbar: digging only while it grazes there, sunning only while it sleeps there
      if (h.pad && h.state !== 'sleep') unpad(); // 143 B the lotus marsh: on the pad only while it sleeps there (picked up, sent off: off it)
      // inbox 42 B: what unstick watches. On the go (walk, hop, idle) the time since it was last 1.5 from a spot (a rest pauses it);
      // every 2 s: standing in a prop or wall, or on a pocket of land too small for a walk (ROOM)
      if (h.ax == null || Math.hypot(h.x - h.ax, h.z - h.az) > 1.5) { h.ax = h.x; h.az = h.z; h.lost = 0; }
      else if (!api.hold && ['walk', 'hop', 'idle'].includes(h.state) && (h.lost = (h.lost || 0) + dt) > 20) unstick();
      if ((h.chk = (h.chk ?? Math.random() * 2) - dt) < 0) { h.chk = 2; const R = land();
        if (R && !api.hold && ['walk', 'idle', 'graze', 'sleep'].includes(h.state) && !h.pad && !(ctx.deckAt(h.x, h.z) > -Infinity) && (!ok(h.x, h.z) && !h.shel?.cover || !h.shel && inProp() || R.area(R.id(h.x, h.z)) < ROOM)) unstick(); }
      if (h.state === 'hop') { const k = Math.min(1, h.t / h.dur), hops = Math.max(2, Math.round(h.dur / 0.32)), hp = (k * hops) % 1;
        if (!step(k)) { h.sx = h.tx = h.x; h.sz = h.tz = h.z; h.cut ??= (Math.floor(k * hops) + 1) / hops; if (h.then) { h.then = null; ctx.onBridge = null; } } // someone in the way: land this hop, then go round
        lift = Math.sin(hp * Math.PI) * 0.45; sq = 1 + (hp < 0.12 || hp > 0.88 ? -0.07 : 0.03); rot = Math.sin(hp * Math.PI * 2) * -0.05; gait = 'hop'; ph = hp; if (h.cut && k >= h.cut) detour(); else if (k >= 1) { if (h.then) { go('cross', h.then.x, h.then.z, 1.3); h.then = null; } else { h.state = 'idle'; h.t = 0; h.dur = 0.8 + Math.random() * 1.5; } } }
      // <sec263> 275 B: run down after WALK s of walking (h.ws), it stands where it is (h.t held) STOP s, then the key winds it back WIND s, then on
      else if (h.state === 'walk' && h.wd > 0) { h.wd -= dt; h.t -= dt; pose.wind = h.wd > 1.6 ? 'stop' : 'wind'; sq = h.wd > 1.6 ? 1 - 0.015 * Math.min(1, (2.6 - h.wd) * 4) : 1; }
      // </sec263>
      else if (h.state === 'cross' || h.state === 'walk') { // walking, never hopping: a small step bob and sway only
        const k = Math.min(1, h.t / h.dur);
        if (!step(k)) { h.t -= dt; h.wait += dt; // someone in the way: stop
          if (h.soc?.it && h.by === h.soc.o.body && h.now >= h.soc.from) tagged(); // inbox 42 C 술래잡기: caught
          else if (h.state === 'walk') { if (h.wait > 0.6) detour(); } // soon go round
          else if (h.wait > 0.6) { // crossing: whoever came later gives way. The other one, if it got there after this one set off over the bridge (and is a walker); else, or if it is still there at 1.5 s, this one
            const o = h.by, later = o.yield && o.at > h.at;
            if (later && h.wait - dt <= 0.6) o.yield(); else if (!later || h.wait > 1.5) giveUp(); } }
        else {
          h.wait = 0; const S = M[look.stage], f = (W.stride ? Math.PI * 1.3 * W.pace / (2 * 0.38 * S.legs.hip * S.s) : 7 * W.trot) * h.sp / 1.3; // stride: a hoof on the ground moves back as fast as the body goes on (1.3/s; 0.38 = the leg swing, figure.js); h.sp: faster legs when running (28-1)
          if (W.hop >= 1) { const hp = (h.t / 0.36) % 1; lift = Math.sin(hp * Math.PI) * 0.3; sq = hp < 0.12 || hp > 0.88 ? 0.95 : 1.02; gait = 'hop'; ph = hp; } // a hopper hops even at walking pace
          if (h.slide) { const e = smooth(Math.max(0, Math.min(1, h.t / 0.35, (h.dur - h.t) / 0.35))); rot = -1.3 * e; lift = 0.46 * S.s * e; gait = 'slide'; } // on its belly, feet trailing (figure.js)
          else if (W.lope && !(heightAt(h.x, h.z) < ctx.water - 0.06)) { const s = Math.sin(h.t * f * 0.5); lift = Math.abs(s) * 0.06 * S.s; rot = s * 0.06; sq = 1 - Math.abs(s) * 0.03; gait = 'walk'; } // the seal humps along on land
          else if (W.hop < 1) { sq = 1 + Math.abs(Math.sin(h.t * f)) * 0.02; rot = Math.sin(h.t * f) * 0.02; gait = 'walk'; ph = h.t * f / (2 * Math.PI); // one stride per two bobs
            if (W.stride) { const a = 0.38 * Math.sin(h.t * f); lift = -S.s * sq * Math.max(0, S.legs.hip * (1 - Math.cos(a)) - S.legs.foot * Math.abs(Math.sin(a))); } } // a long leg swung out rises off the ground: sink the body until the hoof's low edge touches
          // <sec263> 275 B: the steps tick (it gets on at the swing, holds at the ends: h.t slowed there, faster between), 7 s of it then run down (h.wd = STOP 1 + WIND 1.6)
          if (h.wu && gait === 'walk') { pose.wind = 'walk'; h.t -= dt * (1 - Math.max(0.25, 1 + 0.8 * Math.cos(4 * Math.PI * ph))); if (h.state === 'walk' && (h.ws = (h.ws || 0) + dt) > 7) { h.ws = 0; h.wd = 2.6; } }
          // </sec263>
          if (h.tum) { const e = smooth(Math.max(0, Math.min(1, h.t / 0.35, (h.dur - h.t) / 0.35))), th = 2 * Math.PI * h.tum.n * k, yc = 0.32 * S.h * S.s, a = h.yaw + Math.PI / 2 * e; // 143: side over side about its length (crosswise), round its middle
            spin = Math.PI / 2 * e; roll = th; lie = e; gait = 'still'; sq = 1; rot = 0; lift = yc * (1 - Math.cos(th)); ox = -yc * Math.sin(th) * Math.sin(a); oz = -yc * Math.sin(th) * Math.cos(a); }
          if (k >= 1 && h.then) { go('cross', h.then.x, h.then.z, 1.3); h.then = null; }
          else if (k >= 1 && h.tum) { h.tum = null; h.ghost = false; h.state = 'shake'; h.t = 0; h.dur = 1.3; } // at the foot: shakes it off
          else if (k >= 1) {
            h.fail = 0; h.state = 'idle'; h.t = 0; h.dur = h.goal?.fast || h.soc ? 0.05 : 1 + Math.random() * 1.5; // 28-1: running to a new zone: on at once (inbox 42 C: with another, too)
            if (ctx.onBridge === h) { // off the bridge: walk on a few steps so the landing is clear for the next one
              ctx.onBridge = null; const dx = h.tx - h.sx, dz = h.tz - h.sz, d = Math.hypot(dx, dz) || 1, nx = h.x + dx / d * 3, nz = h.z + dz / d * 3;
              if (pathClear(h.x, h.z, nx, nz, ok)) go('walk', nx, nz, 1.3);
            }
          }
        } }
      else if (h.state === 'graze') { const g = Math.sin(Math.min(1, h.t / 0.5) * Math.PI / 2) * (h.t > h.dur - 0.5 ? (h.dur - h.t) / 0.5 : 1);
        if (h.sn) { lie = g; rot = -(0.1 + 0.06 * Math.max(0, Math.sin(t * 9 + h.ph)) ** 4) * g; } // 143: lying down, nose to the flowers, sniffing
        else if (h.dr) rot = -(0.26 + 0.06 * Math.max(0, Math.sin(t * 6 + h.ph)) ** 3) * g; // 143: drinking, head down, lapping
        else if (h.dg) { rot = -0.2 * g; dig = g; ph = h.t * 3.2; sq = 1 + 0.02 * Math.sin(h.t * 20) * g; if (h.t >= h.dur) h.dg = 0; } // 143 B 모래 파기: nose down, the front paws scratching in turn (figure.js dig)
        else if (h.sw) { rot = 0.07 * g; sq = 1 - 0.05 * g + Math.sin(t * 2.4 + h.ph) * 0.01 * g; roll = Math.sin(h.t * 26) * 0.03 * g * Math.max(0, Math.sin(h.t * 0.9)); shut = g > 0.4; } // 143 B 폭포 물 맞기: chin up, ducked a little under it, eyes shut, a shiver now and then
        else if (h.tuck) tuck = g; // stands still on one leg, head up
        else if (h.low > 0.05) rot = 0.04 * g; // lying in the water: chin up
        else if (W.rest === 'sit') { rot = 0.08 * g; sq = 1 + 0.05 * g; } // sits up tall (leans back: rotation.z + is nose up)
        else if (W.rest === 'peck') rot = -(0.08 + 0.35 * Math.pow(Math.max(0, Math.sin(t * 8 + h.ph)), 6)) * g; // quick pecks at the ground
        else rot = -(0.16 + Math.sin(t * 3 + h.ph) * 0.03) * g;
        if (h.t >= h.dur) { const o = Array.isArray(h.sw) && ctx.spots.find(s => s.act === 'spray' && s.x === h.sw[0] && s.z === h.sw[1]); h.sn = h.dr = h.sw = 0; // 143: a plain graze picked next is not a sniff
          if (o) { h.goal = { x: o.x, z: o.z, act: 'spray', to: o.to, n: 4 }; if (!toward()) pick(); } else pick(); } } // 143 B: out of the stream into the spray, to shake
      else if (h.state === 'sleep') { sq = 0.95 - Math.sin(t * 1.4 + h.ph) * 0.015; if (h.tuck) tuck = Math.min(1, h.t / 0.5, (h.dur - h.t) / 0.5); if (h.soak) { shut = true; if (h.soak.rot) rot = h.soak.rot * smooth(Math.min(1, h.t / 1.5, Math.max(0, h.dur - h.t) / 1.5)); } // 139-3: leans back, head and shoulders out
        if (h.gz) { lie = smooth(Math.max(0, Math.min(1, h.t / 0.8, (h.dur - h.t) / 0.8))); rot = ((h.gz === 2 ? -0.06 : 0.07) + Math.sin(t * 0.7 + h.ph) * 0.025) * lie; shut = false; } // q1: lying, chin up, eyes open, the head drifting a little as it looks
        if (h.nap) { lie = smooth(Math.max(0, Math.min(1, h.t / 0.6, (h.dur - h.t) / 0.6))); shut = lie > 0.5; if (h.nap === 2) { rot = -0.12 * lie; sq -= 0.05 * lie; } } // 143: lies down, eyes shut, gets up at the end; q1 den: curled, chin tucked
        if (h.sun) { const e = smooth(Math.max(0, Math.min(1, h.t / 0.6, (h.dur - h.t) / 0.6))); lie = spr = e; sq = 0.9 + 0.05 * (1 - e) - Math.sin(t * 1.4 + h.ph) * 0.01; rot = -0.05 * e; roll = Math.sin(h.t * 18) * 0.08 * Math.max(0, 1 - h.t / 1.2) * e; shut = e > 0.5; if (h.t >= h.dur) h.sun = 0; } // 143 B 일광욕: flat on its belly, legs stretched out front and back (figure.js spr), a wriggle into the sand first
        if (h.pad) { const { P, x0, z0, y0 } = h.pad, e = smooth(Math.max(0, Math.min(1, h.t / 0.8, (h.dur - h.t) / 0.8))); // 143 B 연꽃 습지: a hop up on (0.8 s), lying on it, a hop back down
          h.x = x0 + (P.x - x0) * e; h.z = z0 + (P.z - z0) * e; P.dip = 0.045 * e; py = y0 + (P.y - P.dip - y0) * e + Math.sin(e * Math.PI) * 0.3;
          lie = e; shut = e > 0.6; if (h.t > h.dur - 0.8) h.face = Math.atan2(-(z0 - P.z), x0 - P.x); if (h.t >= h.dur) unpad(); }
        if (h.t >= h.dur) { const o = h.soak?.out; h.soak = null; h.nap = h.gz = 0; if (o) { h.goal = { x: o[0], z: o[1], act: 'shake', n: 4 }; if (!toward()) pick(); } else pick(); } if (!h.gz && Math.random() < dt * 0.5) ctx.onSleepTick(root); } // q1: no Zzz while it looks out
      else if (h.state === 'play') { const o = playPose(h.play, h.t, t); // 28-2 소품 쓰기 (play.js poses it: where, how high, how)
        h.x = o.x; h.z = o.z; h.yaw = h.face = o.yaw; py = o.y ?? null; lift = o.lift || 0; ({ sq, rot, gait, ph } = o); roll = o.roll || 0; lie = o.lie || 0; shut = !!o.shut;
        if (h.pk > 0) { h.pk -= dt; const b = Math.sin(Math.max(0, h.pk) / 0.5 * Math.PI) * 0.3; if (py != null) py += b; else lift += b; }
        if (o.zz && Math.random() < dt * 0.5) ctx.onSleepTick(root);
        if (o.end || h.play.st.gone) { const q = o.swap && h.play; endPlay(); if (q) api.toProp(q.st, { id: q.me.duo.id, seat: 0, n: 1 }); } } // 113: pushed, now its turn on the swing
      else if (h.state === 'nuzzle') { const k = Math.min(1, h.t / h.dur); rot = -0.12 * Math.sin(k * Math.PI * 3) ** 2; sq = 1 + 0.025 * Math.sin(k * Math.PI * 2); // inbox 42 C 코 맞대기: three little nose dips
        if (h.bt) { const a = k < 0.15 || k > 0.88, d = h.bt * smooth(Math.min(1, k / 0.15)) * (1 - smooth(Math.max(0, (k - 0.88) / 0.12))) + (a ? 0 : 0.09 * Math.sin((k - 0.15) / 0.73 * Math.PI * 3) ** 2); // q1: a step in, three butts, a step back
          ox = Math.cos(h.face) * d; oz = -Math.sin(h.face) * d; rot = a ? 0 : -0.06 * Math.sin((k - 0.15) / 0.73 * Math.PI * 3) ** 2; if (a) { gait = 'walk'; ph = h.t * 2.2; } }
        if (k >= 1) { if (h.snw) { h.wet = 2; h.wk = 0; h.state = 'shake'; h.t = 0; h.dur = 1.8; } else { h.state = 'idle'; h.t = 0; h.dur = 0.8 + Math.random(); } } } // q1 the conifer wood: the snow on it shaken off
      else if (h.state === 'shake' || h.state === 'splash') { const k = Math.min(1, h.t / h.dur); // inbox 42 D 비 즐기기
        if (h.state === 'shake' && h.wet) { const e = Math.sin(k * Math.PI); roll = Math.sin(h.t * 34) * 0.34 * e; spin = Math.sin(h.t * 34 - 0.9) * 0.12 * e; sq = 1 + 0.05 * e; shut = e > 0.3; } // 143 B: a wet dog's, harder, the twist running head to tail
        else if (h.state === 'shake') { const e = Math.sin(k * Math.PI); roll = Math.sin(h.t * 30) * 0.2 * e; sq = 1 + 0.03 * e; } // 몸 털기: a quick side to side shake
        else { const hp = (h.t / 0.45) % 1, n = Math.floor(h.t / 0.45); lift = Math.sin(hp * Math.PI) * 0.22 * M[look.stage].s; sq = hp < 0.15 || hp > 0.85 ? 0.95 : 1.02; gait = 'jump'; ph = hp * 0.999; // 첨벙: little hops
          if (n > h.spl) { h.spl = n; splash(); } } // a ring of water as it lands
        if (k >= 1) { h.state = 'idle'; h.t = 0; h.dur = 0.6 + Math.random(); } }
      else if (h.state === 'spread') { const k = Math.min(1, h.t / h.dur); wing = smooth(Math.min(1, k / 0.3, (1 - k) / 0.3)) * (1 + 0.06 * Math.sin(h.t * 8)); rot = 0.1 * Math.min(1, wing); // 318 날개 펴기: up on the hind legs a little, the wings out and back (figure.js p.wing), a little flutter held open
        if (k >= 1) { h.state = 'idle'; h.t = 0; h.dur = 0.8 + Math.random(); } }
      else if (h.state === 'roll' || h.state === 'throw') { const k = Math.min(1, h.t / h.dur); // 15-2 첫눈
        if (h.state === 'roll') { const e = Math.sin(k * Math.PI); roll = Math.sin(k * Math.PI * 4) * 0.75 * e; lie = e * 0.8; sq = 1 - 0.04 * e; } // on its belly, side to side
        else { const q = Math.min(1, h.t / 0.6); rot = 0.18 * Math.sin(q * Math.PI * 2); lift = Math.sin(q * Math.PI) * 0.12 * M[look.stage].s; // rears up, then throws
          const o = h.soc?.o?.body; if (!h.thrown && h.t > 0.35 && o) { h.thrown = true; ctx.onBall?.(h.x, h.z, o.x, o.z); } }
        if (k >= 1) { h.state = 'idle'; h.t = 0; h.dur = 0.4; } }
      else if (h.state === 'drop') { ({ lift, sq } = dropPose(h.t)); if (h.t >= DROP.end) { h.state = 'idle'; h.t = 0; h.dur = h.goal ? 0.1 : 1.2; } } // inbox 42 E: put down on a prop: on to it at once
      else if (h.state === 'carry') { lift = DROP.carry; ({ rot, roll, gait, ph, shut } = held(t, h.t, pe(), h.ph)); }
      else if (h.state === 'snub' || h.state === 'twirl' || h.state === 'bounce') { const k = Math.min(1, h.t / h.dur); // 69-2
        if (h.state === 'snub') { const e = Math.sin(k * Math.PI); spin = h.side * 0.8 * e; rot = 0.07 * e; } // 싫은 곳: looks away, nose up a little
        else if (h.state === 'twirl') { spin = h.side * smooth(k) * Math.PI * 2; gait = 'walk'; ph = h.t * 2.2; } // 빙글: round once on the spot
        else { const hp = (h.t / 0.45) % 1; lift = Math.sin(hp * Math.PI) * 0.22 * M[look.stage].s; sq = hp < 0.15 || hp > 0.85 ? 0.95 : 1.02; gait = 'jump'; ph = hp * 0.999; } // 통통: three little hops
        if (k >= 1) { h.state = 'idle'; h.t = 0; h.dur = 0.8 + Math.random(); } }
      else if (h.state === 'jump') { const k = Math.min(1, h.t / h.dur); lift = Math.sin(k * Math.PI) * 1.1; rot = Math.sin(k * Math.PI * 2) * 0.1; gait = 'jump'; ph = k * 0.999; if (h.joy) spin = h.joy * smooth(k) * Math.PI * 2; /* 69-2: a twirl in the air */ if (k >= 1) { if (h.back) { h.state = 'cross'; h.t = h.back.t; h.dur = h.back.dur; h.back = null; } else { h.state = 'idle'; h.t = 0; h.dur = 1 + Math.random(); } } }
      else if (h.state === 'ford') { const P = h.fp, n = P.length - 1, k = Math.min(n, h.t / 0.55), i = Math.min(n - 1, Math.floor(k)), f = k - i, a = P[i], b = P[i + 1]; // 143: stone to stone (0.55 s a hop)
        if (i !== h.fi) { h.fi = i; if (a[3]) splash(a[2] - 0.16); } // lands on a stone in the water: a ring on it
        h.x = a[0] + (b[0] - a[0]) * f; h.z = a[1] + (b[1] - a[1]) * f; h.face = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
        py = a[2] + (b[2] - a[2]) * f + Math.sin(f * Math.PI) * 0.35; gait = 'jump'; ph = f * 0.999; sq = f < 0.12 || f > 0.88 ? 0.95 : 1.02;
        if (k >= n) { h.fp = null; h.state = 'idle'; h.t = 0; h.dur = 0.8 + Math.random(); } }
      else { sq = 1 + Math.sin(t * 2 + h.ph) * 0.012; rot = Math.sin(t * 0.9 + h.ph) * 0.02; if (h.t >= h.dur && !api.hold) (h.stuck ? detour : pick)(); }
      const d = Math.atan2(Math.sin(h.face - h.yaw), Math.cos(h.face - h.yaw)), yaw = h.yaw + d * Math.min(1, dt * 7);
      if (!blocked(ctx.crowd, body, h.x, h.z, yaw)) h.yaw = yaw; // turn the short way, eased, but not into someone
      Object.assign(body, { x: h.x, z: h.z, yaw: h.yaw }); fit();
      const bed = heightAt(h.x, h.z); // 67-2: once a frame here (it was asked 2-4 times at the same spot)
      if (W.water === 'swim') { const S = M[look.stage], lie = ['graze', 'sleep', 'idle'].includes(h.state) && bed < ctx.water - 0.06 && ctx.deckAt(h.x, h.z) === -Infinity ? (W.shallow ? Math.max(0, bed - ctx.water + W.float * S.h * S.s) : (S.legs?.hip ?? 0) * S.s) : 0; // the seal: no legs
        h.low = (h.low || 0) + (lie - (h.low || 0)) * Math.min(1, dt * 1.5); }
      const gy = ground(bed); if (py != null) lift = py - gy;
      const wet = W.water && ctx.deckAt(h.x, h.z) === -Infinity && bed < ctx.water - 0.06; root.userData.wet = !!wet; // in the pond: no shadow on the water (192 A: and no snow prints, materials.js snowMesh192)
      if (wet && gy > bed + 0.01 && !h.pad) lift +=Math.sin(t * 2.2 + h.ph) * 0.04; // afloat: bobs like the ducks
      if (h.soak && h.state !== 'sleep') h.soak = null; // picked up, called away: out at once
      { const S = M[look.stage]; const k = h.soak; if (k) k.lv ??= Math.min(...Array.from({ length: 32 }, (_, i) => { const [x, z] = poolAt(k.pool, i / 32, k.pool.r - 0.7); return heightAt(x, z); })) + 0.02; // 129: the pool's level (as water.js)
        h.sd = (h.sd || 0) + ((k ? Math.max(0, gy + lift - k.lv + (k.d[rec.species] ?? 0.7) * S.h * S.s) : 0) - (h.sd || 0)) * Math.min(1, dt * 1.2); // sunk to d of it under the water, eased
        if (h.soak) { const hd = body.seg[1] * Math.cos(rot); SOAK.set(rec.id, { x: h.x + Math.cos(h.yaw) * hd, y: gy + lift - h.sd + S.h * S.s + Math.sin(rot) * body.seg[1], z: h.z - Math.sin(h.yaw) * hd }); } else SOAK.delete(rec.id); } // (139-3: where the head is, leaned back)
      root.position.set(h.x + ox, gy + lift - h.sd, h.z + oz);
      root.rotation.y = h.yaw + spin; root.rotation.x = roll; // roll: about its length (YXZ)
      if (TILT344) { // 363 Q14: nose up / down with the ground under its two ends (land.js pitchOf: <= 8 deg, none over 1/m), only standing on the land, eased
        const c = Math.cos(h.yaw + spin), n = -Math.sin(h.yaw + spin), [b, f] = body.seg, on = gy <= bed + 0.001 && !wet && py == null && h.state !== 'carry' && h.state !== 'drop'; // review: the way it faces (spin too); a hop's lift keeps it (it flickered off and on)
        const tg = on ? pitchOf(heightAt(h.x + c * b, h.z + n * b), heightAt(h.x + c * f, h.z + n * f), f - b) : 0;
        h.pt = (h.pt || 0) + (tg - (h.pt || 0)) * Math.min(1, dt * 4); root.rotation.z = h.pt; }
      rings(dt); if (grains.length || h.dg) sandUp(dt, gy); if (beads.length || h.sw || h.wet) wetUp(dt, gy);
      pose.dig = dig; pose.spr = spr; pose.wing = wing; // 143 B; 318
      Object.assign(pose, { sq, rot, gait, ph, tuck, lie, shut }); look.fig.pose(pose);
      const lx = (body.seg[1] - body.seg[0] + 2 * body.r) / 3.47, lz = body.r / 0.56; // sized off the crowd capsule (the 17-1 adult horse's = 1)
      sh.position.set(h.x, gy + 0.05, h.z); sh.scale.set(lx * (1 - lift * 0.2), lz * (1 - lift * 0.2), 1);
      sh.rotation.set(-Math.PI / 2, 0, root.rotation.y); // the blob follows the body's length
      // 344 B: on a slope the blob lies along the ground (flat, its low side floated: 그림자 뜸); a deck is flat. Asked again only when it moved
      if (h.nx !== h.x || h.nz !== h.z) { h.nx = h.x; h.nz = h.z; h.tq ??= new THREE.Quaternion(); h.tq.setFromUnitVectors(UP, TILT.set(heightAt(h.x - 0.3, h.z) - heightAt(h.x + 0.3, h.z), 0.6, heightAt(h.x, h.z - 0.3) - heightAt(h.x, h.z + 0.3)).normalize()); }
      if (gy <= bed + 0.001) sh.quaternion.premultiply(h.tq);
      blob.set(sh, root.visible && !wet ? Math.max(0.25, 1 - lift * 0.8) : 0);
    },
    body,
    dispose() { endPlay(); h.soc = null; if (h.pad) unpad(); SOAK.delete(rec.id); for (const m of drops) { scene.remove(m); m.material.dispose(); } if (sand) { scene.remove(sand); sand.dispose(); } if (wetM) { scene.remove(wetM); wetM.dispose(); } if (h.goal?.q) leave(h.goal.q); scene.remove(root); look.dispose(); blob.free(); if (ctx.onBridge === h) ctx.onBridge = null; ctx.crowd.delete(body); },
  };
  pick(); body.pal = api; body.duo = api; // inbox 42 C: others find it in ctx.crowd (its first pick once api is made: toPlay hands it on)
  return api;
}
