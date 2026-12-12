// 372 (?y360, a trial): 목장 랜드마크 — the 369 mock-ups (castle348 tools/landmark369.js) in the game, as landmarks/winter.js: the
// same 36 x 19.3 m plate, the 5 x 8.5 m gate, three stages, front to +z, x -18..18, y 0 = the ground under its front. Built
// through winter.js build (its part / halo dim the lights below stage 3, only the gate lamp lit; stage 1 its building site). Only
// habitat/yard360.js imports it and the build leaves landmarks/ out (tools/build-web.mjs). Roles only (a barn, a windmill, silos):
// no game's and no brand's design looked at. Toy, not farm: matte vinyl masses, flush two-colour paint lines, cross-slot screw
// recesses, a sunflower sticker, a pinwheel and a crank (rb), a milk bottle that lights up and a marble-run chute (rc).
// 372 changes from 369: rb's windmill cap a cone (was a dome, as the winter lighthouse's), rc's milk cans and hay seats x 0.7.
//   landmark('ra' | 'rb' | 'rc', stage = 3) → THREE.Group, dispose(group) frees it (winter.js's)
import * as THREE from 'three';
import { roundedBox, lathe } from '../toyKit.js';
import { build, dispose, GATE, part, halo, PI, FLAT, WARM, GLOW, GOLD, WHITE, cyl, ball, ring, box, ext, poly, arch, door, bridge, turn, DROP, win, rwin, screw, flag, post, drum, spire, dome, plate } from './winter.js';

export { dispose };
export const GATE_X = { ra: 0, rb: -6, rc: 0 }; // the gate's x on the model (the yard's back fence opens there)
export const NAME = { ra: '빨간 헛간', rb: '풍차 방앗간', rc: '우유병 사일로 농장' };
const HAY = '#f2c94c', STRAW = '#d9a93c', WOOD = '#b98556', TIN = '#b4c6da', STEM = '#6fae52', CORE = '#8a5a36';
const POST = new THREE.CapsuleGeometry(0.24, 1.5, 3, 8);
const ROOSTER = poly([[-1.15, 0.45], [-1, 1.35], [-0.55, 0.9], [0.05, 0.8], [0.45, 1.15], [0.5, 1.7], [0.75, 1.95], [1, 1.7], [1.3, 1.55], [1.02, 1.38], [0.95, 0.7], [0.6, 0.15], [0.1, 0], [-0.55, 0.05]]);
const gateDoor = (g, x, y, z, col) => part(g, new THREE.ShapeGeometry(door(GATE.w, GATE.h), 8), col, x, y, z); // the dark panel in the gate
const gateLamp = (g, x, y, z) => { part(g, ball(0.55), WARM, x, y + 7.3, z, { lit: true, gate: 1 }); halo(g, GLOW, 7, x, y + 7.3, z + 0.5, 1); }; // lit at every stage (360 4.4)
// a roof slab t thick over the outline pts (left to right), d deep
const roof = (pts, t, d) => ext(poly([...pts, ...pts.map(([x, y]) => [x, y - t]).reverse()]), d, 0.15);
function flower(g, x, y, z, r = 1.2, petal = GOLD, core = CORE) { // the sticker over the gate: a sunflower (c: a daisy)
  part(g, cyl(r * 0.5, 0.3, 16), core, x, y, z + 0.05, FLAT);
  for (let i = 0; i < 10; i++) part(g, ball(1, 8), petal, x + r * 0.72 * Math.cos(i * PI / 5), y + r * 0.72 * Math.sin(i * PI / 5), z).scale.set(r * 0.3, r * 0.3, 0.12);
}
function sunflower(g, x, y, z, h = 2.6, ry = 0) { // one standing h high, its head turned ry and a little up
  part(g, cyl(0.11, h, 6), STEM, x, y + h / 2, z);
  const q = new THREE.Group(); q.position.set(x, y + h, z); q.rotation.order = 'YXZ'; q.rotation.set(-0.3, ry, 0); g.add(q);
  part(q, ball(1, 8), GOLD).scale.set(0.62, 0.62, 0.14); part(q, ball(1, 8), CORE, 0, 0, 0.06).scale.set(0.32, 0.32, 0.16);
}
function fence(g, x1, z1, x2, z2, y, col = WHITE) { // round-topped posts every 2 m or so, two rails
  const dx = x2 - x1, dz = z2 - z1, L = Math.hypot(dx, dz), n = Math.round(L / 2.1);
  for (let i = 0; i <= n; i++) part(g, POST, col, x1 + dx * i / n, y + 0.95, z1 + dz * i / n);
  for (const h of [0.7, 1.4]) part(g, box(L, 0.3, 0.2, 0.08), col, x1 + dx / 2, y + h, z1 + dz / 2, { ry: Math.atan2(-dz, dx) });
}
function bale(g, x, y, z, ry = 0, k = 1) { // a round hay bale on its side, two straps
  const q = new THREE.Group(); q.position.set(x, y + 1.1 * k, z); q.rotation.y = ry; q.scale.setScalar(k); g.add(q);
  part(q, cyl(1.1, 1.7, 16), HAY, 0, 0, 0, { rz: PI / 2 }); for (const s of [-0.45, 0.45]) part(q, cyl(1.13, 0.16, 16), STRAW, s, 0, 0, { rz: PI / 2 });
}
const seat = (g, x, z, ry = 0, k = 1) => { part(g, box(2.6 * k, 0.9 * k, 1.2 * k, 0.3 * k), HAY, x, 0.6 + 0.45 * k, z, { ry }); part(g, box(0.3 * k, 0.94 * k, 1.24 * k, 0.1 * k), STRAW, x, 0.6 + 0.45 * k, z, { ry }); }; // a square bale to sit on (a seat), k its size (372: C's 0.7)
const can = (g, x, y, z, k = 1) => part(g, lathe([[0.55, 0], [0.6, 0.15], [0.6, 1], [0.36, 1.35], [0.36, 1.55], [0.46, 1.6], [0.46, 1.72], [0, 1.72]].map(([r, h]) => [r * k, h * k]), 12), TIN, x, y, z); // a milk can
function pumpkin(g, x, y, z, k = 1) { part(g, ball(1, 10), '#f39a3c', x, y + 0.55 * k, z).scale.set(0.8 * k, 0.6 * k, 0.8 * k); part(g, cyl(0.1 * k, 0.4 * k, 6), STEM, x, y + 1.2 * k, z); }
function vane(g, x, y, z) { // a weathervane: a pole, an arrow, a rooster
  part(g, cyl(0.12, 1.9, 6), WHITE, x, y + 0.95, z); part(g, box(3, 0.2, 0.2, 0.08), GOLD, x, y + 1.2, z); part(g, ball(0.28, 8), GOLD, x + 1.6, y + 1.2, z);
  part(g, ext(ROOSTER, 0.3, 0.06), GOLD, x, y + 1.8, z).scale.setScalar(0.85);
}
// a round silo on the plate: 357's drum (a dipped foot, a collar) with a painted hoop; → its radius at y, the collar's top
function silo(g, x, z, r, h, col, dip, hoop) {
  const at = y => r * (1 - 0.05 * (y - 1.6) / (h - 1.6)), top = drum(g, x, z, r, h, 0.6, col, dip, WHITE);
  part(g, lathe([[at(h * 0.72) + 0.04, h * 0.72], [at(h * 0.72 + 1.8) + 0.04, h * 0.72 + 1.8]], 24), hoop, x, 0.6, z); return { at, top };
}

// A 빨간 박공 큰 헛간: symmetric — a red gambrel barn on a stone foundation (a ramp to its sliding doors, a loft door under a
// hoist), twin silos, a cupola with a rooster weathervane on the ridge
function ra(g, st) {
  const SAND = '#f3e3bd', KERB = '#dcc590', STONE = '#e6dccb', RED = '#d9584c', DRED = '#b8433f', CREAM = '#fff3dc', ROOF = '#6b7f9e', DOOR = '#5a2f2c';
  const P = 1.6, W = 20, D = 11, Z0 = -1.2, F = Z0 + D / 2, Y1 = P + 10.6; // P: the barn's floor (the gate's); the barn: wide, deep, its middle, its front face; Y1: the loft's floor
  plate(g, SAND, KERB);
  part(g, roundedBox(W + 2, 1.4, D + 1.6, 0.4, 2), STONE, 0, P - 0.7, Z0); // the foundation
  part(g, ext(poly([[0, 0], [4.4, 0], [0, P - 0.55]]), 7.4, 0.12), STONE, 0, 0.55, F + 0.8, { ry: -PI / 2 }); // the ramp to the door
  part(g, ext(arch(W, 9.8), D, 0.3), RED, 0, P, Z0); part(g, box(W + 1.2, 1, D + 1.2, 0.4), CREAM, 0, P + 10.15, Z0); // the ground floor and its lid
  gateDoor(g, 0, P, F - 2.4, DOOR); gateLamp(g, 0, P, F - 1.2);
  { const s = door(GATE.w + 1.4, GATE.h + 0.7); s.holes.push(door(GATE.w, GATE.h)); part(g, new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false, curveSegments: 10 }), CREAM, 0, P, F - 0.1); } // the gate's raised frame
  part(g, box(13.4, 0.45, 0.5, 0.15), WOOD, 0, P + 8.85, F + 0.5); // the rail the door leaves hang from
  part(g, ext(door(4.4, 3.8), 0.9), CREAM, 0, P + 10.6, F + 0.15); flower(g, 0, P + 12.5, F + 0.62, 1.25); // the sign on the lid
  for (const s of [-1, 1]) {
    part(g, box(W / 2 - 2.46, 1.7, D + 0.08, 0.3), DRED, s * (W / 4 + 1.27), P + 0.85, Z0); // the wall's dipped foot, either side of the gate
    const q = new THREE.Group(); q.position.set(s * 4.75, P + 4.3, F + 0.3); g.add(q); // a sliding door leaf, slid open: a cross brace
    part(q, box(3, 8.6, 0.4, 0.12), CREAM); part(q, box(2.4, 8, 0.44, 0.1), RED); for (const k of [-1, 1]) part(q, box(8.2, 0.34, 0.5, 0.1), CREAM, 0, 0, 0, { rz: k * Math.atan2(8, 2.4) });
    win(g, s * 8.2, P + 3.4, F + 0.12, 0, 1.5); halo(g, GLOW, 5, s * 8.2, P + 5, F + 0.8);
    for (const z of [-2.8, 2.8]) win(g, s * (W / 2 + 0.12), P + 3.4, Z0 + z, s * PI / 2, 1.5);
    screw(g, s * 8.2, P + 8.6, F + 0.02, true);
    post(g, s * 7, 0.6, 9.6, WHITE); seat(g, s * 12.4, 8.8, s * 0.25);
    fence(g, s * 16.9, 10.9, s * 8.6, 10.9, 0.6); fence(g, s * 16.9, 10.9, s * 16.9, 5.4, 0.6);
  }
  bale(g, -14.2, 0.6, 6.6, 0.5); bale(g, 14, 0.6, 6.2, -0.4); bale(g, 15.1, 0.6, 8.3, 1.2, 0.75); can(g, -10.6, 0.6, 6.3); can(g, -9.6, 0.6, 6.9, 0.8);
  if (st < 2) return;
  part(g, ext(poly([[-W / 2, 0], [W / 2, 0], [W / 2, 3.2], [6.6, 9.92], [0, 13.92], [-6.6, 9.92], [-W / 2, 3.2]]), D, 0.3), RED, 0, Y1, Z0); // the loft: a gambrel gable
  part(g, roof([[-11.2, 2.1], [-6.74, 11.01], [0, 15.1], [6.74, 11.01], [11.2, 2.1]], 1.1, D + 1.8), ROOF, 0, Y1, Z0);
  part(g, roof([[-2.6, 13.57], [0, 15.15], [2.6, 13.57]], 1.2, D + 1.9), CREAM, 0, Y1, Z0); // its ridge dipped in cream
  win(g, 0, Y1 + 4.2, F + 0.12, 0, 2.6); halo(g, GLOW, 9, 0, Y1 + 6.6, F + 0.9); // the loft door
  part(g, box(0.6, 0.6, 3.6, 0.15), WOOD, 0, Y1 + 10.9, F + 1.2); part(g, ball(0.42, 8), GOLD, 0, Y1 + 10.3, F + 2.6); // the hoist beam, its pulley
  for (const s of [-1, 1]) { // a round loft window either side
    part(g, cyl(1.1, 0.3, 20), WARM, s * 6, Y1 + 3, F + 0.1, { ...FLAT, lit: true }); part(g, ring(1.1, 0.2, 20), CREAM, s * 6, Y1 + 3, F + 0.25); halo(g, GLOW, 5, s * 6, Y1 + 3, F + 0.8);
  }
  if (st < 3) return;
  for (const s of [-1, 1]) { // the twin silos
    const x = s * 14.1, z = -0.6, S = silo(g, x, z, 2.8, 20, CREAM, RED, RED), top = dome(g, x, S.top, z, 3.15, 3.4, ROOF);
    for (const y of [6.4, 11]) rwin(g, x, z, S.at(y), 0.6 + y, s * 0.3, 1.1); halo(g, GLOW, 5, x, 13, z + 3.2); flag(g, x, top + 0.4, z, GOLD, 2.4);
    for (let i = 0; i < 4; i++) sunflower(g, s * (9.6 + 2.1 * i), 0.6, 10.2, 2.3 + (i % 2) * 0.5, s * -0.2);
  }
  const C = Y1 + 14.2; // the cupola on the ridge
  part(g, box(4.2, 3.4, 4.2, 0.35), CREAM, 0, C + 1.7, Z0); win(g, 0, C + 1.2, Z0 + 2.2, 0, 1.1); halo(g, GLOW, 6, 0, C + 2.2, Z0 + 2.7);
  for (const s of [-1, 1]) win(g, s * 2.2, C + 1.2, Z0, s * PI / 2, 1.1);
  vane(g, 0, spire(g, 0, C + 3.4, Z0, 3.5, 3.4, ROOF, CREAM) + 0.3, Z0);
}

// B 바람개비 풍차 방앗간: asymmetric and round — an oval mound (earth sides, a grass top) with a gate porch; stage 2 the farm on
// it (sheds, a haystack-domed barn, a silo, a rim fence), stage 3 the striped windmill over the porch with a four-colour toy
// pinwheel, a conveyor bridge to the silo and a crank on the plate's side
function rb(g, st) {
  const CREAM = '#fbf1dd', EARTH = '#dcb98a', GRASS = '#a4d67c', SKY = '#6fb7e0', DSKY = '#4a93c4', CORAL = '#ff8f7a', BUTTER = '#ffd86b', PINK = '#f7b7c8', DOOR = '#3d6f96';
  const T = 2.6, TX = -6, TZ = -2.6, H = 23, HUB = T + H + 1.9, L = 8.8; // T: the mound's top (the gate's floor); the windmill: its place, its wall's height, its hub, a blade's length
  const oval = (rx, rz, h, col, x, top, z) => part(g, cyl(1, h, 48), col, x, top - h / 2, z).scale.set(rx, 1, rz);
  const tower = (x, z, r, h, dip) => drum(g, x, z, r, h, T, CREAM, dip, WHITE);
  plate(g, '#f3e3bd', '#dcc590'); // 378: the plate A and C stand on (372: a white oval, 「케이크 접시」)
  oval(14.3, 6.6, 2.4, EARTH, 0, T, -0.6); oval(14.35, 6.65, 0.8, GRASS, 0, T + 0.02, -0.6); // the mound, its top dipped in grass green
  for (let j = 1; j < 4; j++) { const h = 0.66 * j + 0.3; part(g, cyl(5.4 - j * 0.75, h, 32), j % 2 ? CREAM : BUTTER, TX, 0.6 + 0.66 * j - h / 2, 4.6); } // the round steps
  part(g, ext(arch(8, 11), 4, 0.3), CREAM, TX, T, 2.6); part(g, ext(poly([[-4, 0], [4, 0], [0, 2.75]]), 4, 0.2), CREAM, TX, T + 10.9, 2.6); // the gate porch and its gable
  part(g, roof([[-5, -0.35], [0, 3.2], [5, -0.35]], 0.9, 5), CORAL, TX, T + 11.2, 2.6);
  gateDoor(g, TX, T, 3.2, DOOR); gateLamp(g, TX, T, 3.9); flower(g, TX, T + 9.85, 4.62, 1); // the panel: in front of the windmill's foot (stage 3)
  for (const s of [-1, 1]) screw(g, TX + s * 3.2, T + 9.85, 4.62, true);
  spire(g, -12.2, tower(-12.2, -0.4, 2, 6, PINK), -0.4, 2.7, 3.6, CORAL); rwin(g, -12.2, -0.4, 2, T + 2.8, 0.25, 1.1); halo(g, GLOW, 5, -11.8, T + 3.8, 2); // the hen house tower
  part(g, cyl(4.8, 0.12, 40), '#f6dc8e', 5.5, 0.66, 8.1).scale.z = 0.48; // the yard's straw inlay
  for (const [x, z] of [[1.6, 10.6], [6.2, 10.2], [10.6, 8.6]]) post(g, x, 0.6, z, WHITE);
  seat(g, -12.3, 6.2, 0.5); seat(g, 12.6, 5.8, -0.5); bale(g, 3.4, 0.6, 8.2, 0.5); bale(g, 5.6, 0.6, 7.4, -0.4, 0.8);
  pumpkin(g, 8.2, 0.6, 8.3, 1.1); pumpkin(g, 9.4, 0.6, 7.5, 0.8); pumpkin(g, 7.4, 0.6, 7.2, 0.7);
  if (st < 2) return;
  const house = (x, z, w, h, d, col, top) => { part(g, box(w, h, d), col, x, T + h / 2, z); part(g, ext(poly([[-w / 2 - 0.3, 0], [w / 2 + 0.3, 0], [0, w * 0.55]]), d + 0.5, 0.15), top, x, T + h - 0.1, z); win(g, x, T + h * 0.4, z + d / 2 + 0.1, 0, 0.75); };
  house(-0.2, 2.9, 2.8, 3.4, 2.4, BUTTER, CORAL); house(2.8, 3.5, 2.4, 2.6, 2.2, WHITE, SKY); house(5.4, 3, 2.4, 4.2, 2.2, CORAL, DSKY); // the sheds
  // the rim: a fence round the mound's top, open in front of the gate, a sunflower behind every other post
  for (const [y0, y1] of [[0.58, 0.84], [1.28, 1.54]]) part(g, new THREE.LatheGeometry([[1, y0], [1, y1], [0.985, y1], [0.985, y0], [1, y0]].map(p => new THREE.Vector2(...p)), 44, -0.13, 2 * PI - 0.65), WHITE, 0, T, -0.6).scale.set(13.95, 1, 6.48);
  for (let i = 0; i < 32; i++) { const k = i * PI / 18, x = Math.sin(k), z = Math.cos(k);
    part(g, POST, WHITE, 13.87 * x, T + 0.95, -0.6 + 6.4 * z); if (i % 2 && Math.abs(k - PI) > 1.2) sunflower(g, 12.9 * x, T, -0.6 + 5.7 * z, 2.5 + (i % 4) * 0.2, Math.atan2(x * 6.4, z * 13.87)); }
  spire(g, 2.4, tower(2.4, -3.6, 2.1, 14, SKY), -3.6, 2.8, 5.4, BUTTER); for (const y of [8.6, 12.4]) rwin(g, 2.4, -3.6, 2.05, T + y, 0, 1.1); halo(g, GLOW, 5, 2.4, T + 13.4, -1.2); // the silo
  const y = tower(9.5, -1.2, 4.7, 6.4, SKY); part(g, turn(DROP, 5.3, 6.6), HAY, 9.5, y, -1.2); part(g, turn(DROP, 5.3, 6.6, 24, 6, 11, 0.05), '#ffeeb8', 9.5, y, -1.2); // the haystack barn
  for (const k of [-1.1, -0.55, 0, 0.55, 1.1]) rwin(g, 9.5, -1.2, 4.75, T + 2.2, k, 1.5); halo(g, GLOW, 8, 9.5, T + 3.6, 4);
  part(g, cyl(1.3, 1.8, 16), CREAM, 9.5, y + 7.1, -1.2); part(g, cyl(1.34, 0.9, 16), WARM, 9.5, y + 7.2, -1.2, { lit: true }); dome(g, 9.5, y + 8, -1.2, 1.7, 1.9, CORAL); halo(g, GLOW, 7, 9.5, y + 7.2, -1.2); // its cupola
  spire(g, 12.9, tower(12.9, -2.4, 1.6, 9.5, PINK), -2.4, 2.1, 4, CORAL); rwin(g, 12.9, -2.4, 1.6, T + 5.4, 0.7, 0.9); // the turret on its side
  if (st < 3) return;
  const rt = y => 4.6 - 1.6 * (y - 2.2) / (H - 2.2); // the windmill's radius at y over the mound
  part(g, lathe([[5.2, 0], [5.2, 0.8], [4.6, 2.2], [3, H]], 32), CREAM, TX, T, TZ);
  for (const y of [4.6, 15.4]) part(g, lathe([[rt(y) + 0.04, y], [rt(y + 3) + 0.04, y + 3]], 32), SKY, TX, T, TZ); // its two painted stripes
  for (const k of [-0.95, 0.95]) { rwin(g, TX, TZ, rt(9.4), T + 8.8, k, 1.3); rwin(g, TX, TZ, rt(19.6), T + 19, k * 0.6, 1); }
  halo(g, GLOW, 7, TX + 3.6, T + 10, TZ + 3.4);
  part(g, cyl(3.5, 0.7, 28), CREAM, TX, T + H + 0.35, TZ); flag(g, TX, spire(g, TX, T + H + 0.7, TZ, 4.3, 5.6, CORAL) + 0.4, TZ, SKY, 2.6); // the cap: a cone (372; 369 a dome r 3.9 h 4.6, as the lighthouse's)
  part(g, cyl(0.55, 3, 12), CREAM, TX, HUB, TZ + 3.2, FLAT); // the axle
  const wheel = new THREE.Group(); wheel.position.set(TX, HUB, TZ + 4.5); wheel.rotation.z = 0.35; wheel.userData.moves = 1; g.add(wheel); // the pinwheel: its own mesh (bake), to turn one day
  part(wheel, ball(1.1, 12), GOLD);
  [CORAL, BUTTER, SKY, PINK].forEach((col, i) => { const q = new THREE.Group(); q.rotation.z = i * PI / 2; wheel.add(q);
    part(q, box(0.5, L, 0.4, 0.15), CREAM, 0, L / 2, -0.1); part(q, box(2.5, L - 2.2, 0.3, 0.5), col, 1.4, L / 2 + 0.9, 0.05); }); // a spar, a board
  part(g, bridge(6.2, 2.4, 0.35, 1.6), CREAM, -1.4, T + 10.6, -3.4); // the conveyor bridge from the windmill to it
  part(g, cyl(0.45, 3, 12), GOLD, 15.2, 1.9, -0.6, { rz: PI / 2 }); part(g, box(0.7, 0.7, 3.2, 0.25), GOLD, 16.7, 1.9, 0.7); part(g, cyl(0.5, 1.3, 12), CORAL, 17.3, 1.9, 2, { rz: PI / 2 }); // the crank
}

// C 우유병 사일로 농장: a white dairy gatehouse (a milk bottle that lights up on its lid) and low stable wings in front of three
// pastel silos, a water tower and a feed hopper on legs at the wings' ends, a marble-run chute round the tallest silo
function rc(g, st) {
  const PLATE = '#f4eedd', STEP = '#ddd3b8', WALL = '#fbf7ee', BAND = '#a9d3ec', BLUE = '#5f9bd1', DOOR = '#34608a', MINT = '#a9dcc6', DMINT = '#7cc4a8', BUTTER = '#ffe08a', DBUT = '#f2c552', PINK = '#f7b7c8', DPINK = '#ee94ab', RED = '#e8695f';
  const G = 2.2, GZ = 3.8, LID = G + 13.7; // G: the gate's floor; the gatehouse's middle; its lid's top
  const tank = (x, z, r, h, legs, col) => { // a round tank on four legs; → its top
    for (const i of [-1, 1]) for (const j of [-1, 1]) part(g, cyl(0.42, legs + 0.6, 8), WALL, x + i * r * 0.56, 0.6 + (legs + 0.6) / 2, z + j * r * 0.56);
    part(g, ring(r * 0.8, 0.22, 20), WALL, x, 0.6 + legs * 0.55, z, FLAT); part(g, cyl(0.5, r * 0.8, 20, r), col, x, 0.6 + legs + r * 0.4, z); // a brace, the funnel under it
    part(g, cyl(r, h, 24), col, x, 0.6 + legs + r * 0.8 + h / 2, z); part(g, cyl(r + 0.04, 1, 24), WHITE, x, 0.6 + legs + r * 0.8 + h * 0.6, z); return 0.6 + legs + r * 0.8 + h;
  };
  plate(g, PLATE, STEP);
  part(g, roundedBox(12, 1.8, 6.4, 0.45, 2), WALL, 0, G - 0.9, 3.6); // the gate's podium
  for (let j = 1; j < 4; j++) { const h = 0.4 * j + 0.3, d = (4 - j) * 0.55 + 0.6; part(g, box(11 - j * 0.8, h, d, 0.18), j % 2 ? PLATE : STEP, 0, 0.3 + h / 2, 6.5 + d / 2); } // its steps
  part(g, ext(arch(9, 12.5), 3.6, 0.3), WALL, 0, G, GZ); part(g, box(10, 1.2, 4.6, 0.45), BLUE, 0, G + 13.1, GZ); // the gatehouse and its lid
  gateDoor(g, 0, G, GZ - 0.6, DOOR); gateLamp(g, 0, G, GZ);
  part(g, cyl(1.9, 0.3, 24), BLUE, 0, G + 10.5, GZ + 1.8, FLAT); flower(g, 0, G + 10.5, GZ + 2, 1.25, WHITE, GOLD); // the daisy sticker
  part(g, lathe([[1.45, 0], [1.6, 0.25], [1.6, 3.2], [1.35, 3.9], [0.75, 4.7], [0.7, 5.3], [0.85, 5.4], [0.85, 5.75], [0, 5.75]], 20), '#fffaf0', 0, LID, GZ, { lit: 0.5 }); // the milk bottle: lit from inside by night
  part(g, lathe([[1.64, 1.1], [1.64, 2.5]], 20), BLUE, 0, LID, GZ); part(g, cyl(0.95, 0.55, 20), BLUE, 0, LID + 5.95, GZ); halo(g, '#fff3cf', 11, 0, LID + 2.6, GZ + 1.7); // its label, its cap
  for (const s of [-1, 1]) {
    part(g, box(2.04, 1.6, 3.68, 0.3), BAND, s * 3.5, G + 0.8, GZ); screw(g, s * 3.7, G + 11.4, GZ + 1.82, true); // the gatehouse's dipped foot
    post(g, s * 6.8, 0.6, 8, WALL); seat(g, s * 12, 8.6, s * 0.2, 0.7); can(g, s * 6.3, 0.6, 9.4, 0.77); can(g, s * 7.4, 0.6, 9.5, 0.6); // 372: x 0.7 (369: 1, 1.1, 0.85)
  }
  if (st < 2) return;
  const lit = (x, z, r, y, h) => { part(g, box(0.7, h, 0.3, 0.12), WARM, x, 0.6 + y, z + r + 0.02, { lit: true }); halo(g, GLOW, 6, x, 0.6 + y, z + r + 0.6); }; // a silo's gauge window
  let S = silo(g, -10.4, -2.2, 3.5, 19, MINT, DMINT, WHITE); dome(g, -10.4, S.top, -2.2, 3.85, 3.7, BLUE); lit(-10.4, -2.2, S.at(9), 9, 7);
  S = silo(g, 12.4, -1.8, 3.1, 12.5, PINK, DPINK, WHITE); dome(g, 12.4, S.top, -1.8, 3.4, 3.3, BLUE); lit(12.4, -1.8, S.at(6.2), 6.2, 4.6);
  for (const s of [-1, 1]) { // a stable wing: a lean-to roof, three stall windows
    part(g, box(8.4, 5, 3.2), WALL, s * 8.7, 3.1, 4.2); part(g, box(8.44, 1.3, 3.26), BAND, s * 8.7, 1.25, 4.2);
    part(g, ext(poly([[0, 0], [4.2, 0], [4.2, 0.5], [0, 1.9]]), 9, 0.15), BLUE, s * 8.7, 5.55, 2.3, { ry: -PI / 2 });
    for (const x of [6.2, 8.7, 11.2]) win(g, s * x, 2.4, 5.85, 0, 0.9);
  }
  const wt = tank(-14.2, 3.8, 3, 4.6, 9, RED); spire(g, -14.2, wt, 3.8, 3.3, 3.2, BLUE); // the water tower
  part(g, cyl(0.7, 0.3, 16), WARM, -14.2, wt - 2.3, 6.82, { ...FLAT, lit: true }); halo(g, GLOW, 5, -14.2, wt - 2.3, 7.3);
  spire(g, 14.3, tank(14.3, 3.8, 2.5, 3.4, 3.6, BUTTER), 3.8, 2.75, 2.6, BLUE); // the feed hopper
  if (st < 3) return;
  S = silo(g, 4, -2.9, 4.1, 26.5, BUTTER, DBUT, WHITE); flag(g, 4, dome(g, 4, S.top, -2.9, 4.5, 4.5, BLUE) + 0.5, -2.9, RED, 3.2); lit(4, -2.9, S.at(13), 13, 10); // the tall silo
  part(g, bridge(7.8, 2.2, 0.3, 1.5), WALL, -3.5, 16.8, -2.4); // the conveyor bridge to it
  // the chute: two and a half turns round it, down to the plate behind the right wing
  const run = new THREE.CatmullRomCurve3(Array.from({ length: 41 }, (_, i) => { const t = i / 40, k = 0.9 - (1 - t) * 5 * PI; return new THREE.Vector3(4 + 4.6 * Math.sin(k), 23.5 - 22.2 * t, -2.9 + 4.6 * Math.cos(k)); }));
  part(g, new THREE.TubeGeometry(run, 100, 0.45, 6), RED);
}

// stage 1's building sites (winter.js works: a scaffold, a cloth mound, toy blocks), where stage 2's parts will stand: ra the loft on
// the barn's lid, rb the sheds and the haystack barn on the mound, rc the silos and the water tower
const SITE = { ra: [[5.2, 12.25, -2.2], [-5.4, 12.25, -2.2], [-14.1, 0.6, -0.6]], rb: [[9.4, 2.6, -1.6], [2.4, 2.6, 2.2], [6, 2.6, 3.3]], rc: [[12.4, 0.6, -1.8], [-10.4, 0.6, -2.2], [-14.2, 0.6, 3.8]] };
export const landmark = (id, stage = 3) => build({ ra, rb, rc }, id, stage, ['#f3e3bd', '#dcc590'], SITE[id]);
