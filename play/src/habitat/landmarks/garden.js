// 378 (?y360, a trial): 정원 랜드마크 — the 371 mock-ups (castle348 tools/landmark371.js) in the game, as landmarks/ranch.js: the
// same 36 x 19.3 m plate, the 5 x 8.5 m gate, three stages, front to +z, x -18..18, y 0 = the ground under its front. Built
// through winter.js build (its part / halo dim the lights below stage 3, only the gate lamp lit; stage 1 its building site). Only
// habitat/yard360.js imports it and the build leaves landmarks/ out (tools/build-web.mjs). Roles only (a glasshouse, a fountain
// garden, a rose arch tower): no game's and no brand's design looked at. Toy, not masonry: matte vinyl masses, flush two-colour
// paint lines, cross-slot screw recesses, a flower sticker, clear plastic (glass, water jets) that glows by night, a giant tulip.
// 378 changes from 371 (채팅 판정): gb on the plate the others stand on (371: an oval plate, as 372 rb's 「케이크 접시」), its water
// thick and domed with a butter lip on every bowl and the pond; gc's foot wider (a corner buttress each side, a wider podium), its
// rose arches three hoops deep (371: two), a small pavilion beside the tower (stage 2) — its height the same.
//   landmark('ga' | 'gb' | 'gc', stage = 3) → THREE.Group, dispose(group) frees it (winter.js's)
import * as THREE from 'three';
import { roundedBox, lathe } from '../toyKit.js';
import { build, dispose, GATE, part, halo, PI, FLAT, WARM, GLOW, GOLD, WHITE, cyl, ball, box, ext, poly, arch, door, turn, win, rwin, screw, flag, post, drum, plate, facet, glass } from './winter.js';

export { dispose };
export const GATE_X = { ga: 0, gb: 0, gc: 7.5 }; // the gate's x on the model (the yard's back fence opens there)
export const NAME = { ga: '유리 꽃 온실', gb: '층층 분수 정원', gc: '장미 아치 탑' };
const LEAF = '#7cc46a', STEM = '#6fae52', POT = '#e9a27c', CORAL = '#ff8f7a', RED = '#ff7b72', BLUSH = '#ffa39a', PINK = '#f7b7c8', BUTTER = '#ffd86b';
const PETAL = lathe([[0, 0], [0.5, 0.1], [0.92, 0.38], [1, 0.58], [0.72, 0.84], [0.3, 0.97], [0, 1]], 10); // 1 wide, 1 high, a pointed top
const POTG = lathe([[0.5, 0], [0.74, 1], [0.86, 1], [0.86, 1.26], [0, 1.26]], 12);
const ROSES = ['#f0708f', '#ff9db5', '#fff1f1', '#e2506e'];
const gateDoor = (g, x, y, z, col) => part(g, ext(door(GATE.w, GATE.h), 0.3, 0.05), col, x, y, z); // the dark panel in the gate: a solid slab, so the passage is shut seen from behind too
const gateLamp = (g, x, y, z) => { part(g, ball(0.55), WARM, x, y + 7.3, z, { lit: true, gate: 1 }); halo(g, GLOW, 7, x, y + 7.3, z + 0.5, 1); }; // lit at every stage (360 4.4)
const bench = (g, x, z, col, ry = 0) => part(g, box(2.6, 0.7, 1.1, 0.25), col, x, 0.95, z, { ry }); // a seat
const oct = (r, h) => facet(cyl(r, h, 8)).rotateY(PI / 8); // an eight-sided block, a flat face to the front
function sticker(g, x, y, z, r, petal, core = GOLD) { // the flower sticker over the gate
  part(g, cyl(r * 0.45, 0.3, 14), core, x, y, z + 0.05, FLAT);
  for (let i = 0; i < 6; i++) part(g, ball(1, 8), petal, x + r * 0.68 * Math.cos(i * PI / 3), y + r * 0.68 * Math.sin(i * PI / 3), z).scale.set(r * 0.36, r * 0.36, 0.12);
}
// a four-sided toy roof on y (w: its side), its tip dipped in a second colour, a gold ball on it; → the tip's y
function pyramid(g, x, y, z, w, h, col, tipCol = WHITE) {
  const q = (k, e) => facet(new THREE.ConeGeometry(w * k / Math.SQRT2 + e, h * k, 4)).rotateY(PI / 4);
  part(g, q(1, 0), col, x, y + h / 2, z); part(g, q(0.36, 0.08), tipCol, x, y + h * 0.82 + 0.05, z); part(g, ball(0.4, 10), GOLD, x, y + h + 0.2, z); return y + h;
}
// a tulip's cup h high, its foot on y: a ball in three pointed petals (col), three more between and a little above them (col2); o: part's (lit)
function tulip(g, x, y, z, r, h, col, col2 = col, o) {
  part(g, ball(1, 10), col, x, y + h * 0.32, z, o).scale.set(r * 0.6, h * 0.3, r * 0.6);
  for (let i = 0; i < 6; i++) { const k = i * PI / 3, d = r * (i % 2 ? 0.34 : 0.5); part(g, PETAL, i % 2 ? col2 : col, x + Math.sin(k) * d, y + (i % 2) * h * 0.1, z + Math.cos(k) * d, { ry: k, ...o }).scale.set(r * 0.6, h * 0.9, r * 0.3); }
}
function leaf(g, x, y, z, len, ry, lean = 0.5) { // a long leaf from its foot, leaning away from the stem towards ry
  const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.y = ry; g.add(q); part(q, PETAL, LEAF, 0, 0, 0, { rx: lean }).scale.set(len * 0.26, len, len * 0.09);
}
function potted(g, x, y, z, k = 1, col) { // a pot: a tulip in col, or a ball of box (a topiary)
  part(g, POTG, POT, x, y, z).scale.setScalar(k); part(g, cyl(0.1 * k, 1.5 * k, 6), STEM, x, y + 1.9 * k, z);
  if (!col) return part(g, ball(0.95 * k, 10), LEAF, x, y + 3.2 * k, z);
  tulip(g, x, y + 2.5 * k, z, 0.6 * k, 1.3 * k, col); leaf(g, x, y + 1.2 * k, z, 1.3 * k, 0.6); leaf(g, x, y + 1.2 * k, z, 1.1 * k, 3.6);
}
function bed(g, x, z, w, d, ry = 0, y = 0.6) { // a flower bed: a kerb, a green cushion, blossoms in two rows
  const q = new THREE.Group(), n = Math.round(w / 1.1); q.position.set(x, y, z); q.rotation.y = ry; g.add(q);
  part(q, box(w, 0.8, d, 0.3), '#fff6e6', 0, 0.4, 0); part(q, box(w - 0.5, 0.5, d - 0.5, 0.25), LEAF, 0, 0.72, 0);
  for (let i = 0; i < n; i++) part(q, ball(0.42, 8), [CORAL, BUTTER, PINK, WHITE][i % 4], (i + 0.5 - n / 2) * (w - 0.8) / n, 1.1, (i % 2 - 0.5) * (d - 1) * 0.6).scale.y = 0.75;
}
function rose(g, x, y, z, r, i) { // a blossom: a ball, a darker heart to the front, a leaf beside it
  part(g, ball(r, 8), ROSES[i % 3], x, y, z).scale.z = 0.8; part(g, ball(r * 0.45, 6), ROSES[3], x, y, z + r * 0.55);
  part(g, ball(r * 0.6, 6), LEAF, x + (i % 2 ? r : -r) * 0.9, y - r * 0.5, z - r * 0.2).scale.y = 0.6;
}

// A 유리 꽃 온실: symmetric and wide — a mint knee wall and a clear hall behind a gatehouse; stage 2 the glass roof (its ridge
// left to right) and a square pavilion with a four-sided roof at either end; stage 3 an eight-sided glass tower in three
// steps through the roof, a giant tulip grown out of its top
function ga(g, st) {
  const SAND = '#f4ecd8', KERB = '#dfd2b0', MINT = '#a9dcc6', DMINT = '#7cc4a8', CREAM = '#fffaf0', ROOF = '#3f9c8c', DOOR = '#2f6f62';
  const GL = glass(g, '#c9f2ea', '#fff0b8', { opacity: 0.5, emissiveIntensity: 0.9 });
  const P = 1.6, W = 22, D = 9, Z0 = -1.6, F = Z0 + D / 2, E = P + 9, GZ = F + 1.2, R0 = E + 0.9, RH = 5.2, HW = D / 2 + 0.3, GH = E - P - 2.6, GY = (P + 2.6 + E) / 2;
  // P: the floor (the gate's); the hall: wide, deep, its middle, its front face, its eaves; GZ: the gatehouse's middle; the roof: its foot, its rise, half its span; the glass wall: high, its middle
  const pane = (geo, x, y, z, o) => { part(g, geo, WHITE, x, y, z, { ...o, m: GL }).castShadow = false; }; // clear: the sun reaches the plants in it
  const shrub = (x, z, r, col) => { const y = P + 2.2 + r * 0.7; part(g, ball(r, 10), LEAF, x, y, z); for (const [dx, dy] of [[-0.5, 0.6], [0.55, 0.3], [0, -0.1]]) part(g, ball(0.5, 8), col, x + dx * r, y + dy * r, z + r * 0.85); };
  plate(g, SAND, KERB);
  part(g, roundedBox(34.2, 1.4, D + 1.6, 0.4, 2), CREAM, 0, P - 0.7, Z0); part(g, roundedBox(10, 1.4, 4.8, 0.4, 2), CREAM, 0, P - 0.7, GZ + 0.2); // the foundation, the gate's podium
  for (const j of [1, 2]) { const h = 0.33 * j + 0.3, d = (3 - j) * 0.6 + 0.3; part(g, box(10 - j * 0.9, h, d, 0.18), j % 2 ? SAND : KERB, 0, 0.3 + h / 2, 6.6 + d / 2); } // its steps
  part(g, ext(arch(8, 11.4), 3.6, 0.3), CREAM, 0, P, GZ); part(g, box(9, 1, 4.4, 0.4), ROOF, 0, P + 11.9, GZ); // the gatehouse and its lid
  gateDoor(g, 0, P, GZ - 0.7, DOOR); gateLamp(g, 0, P, GZ); sticker(g, 0, P + 9.95, GZ + 1.82, 0.95, RED);
  part(g, box(W, 2.6, D, 0.3), MINT, 0, P + 1.3, Z0); part(g, box(W + 0.4, 0.5, D + 0.4, 0.2), CREAM, 0, P + 2.55, Z0); // the knee wall, its cap
  pane(new THREE.BoxGeometry(W - 0.5, GH, D - 0.5), 0, GY, Z0); // the hall: clear walls
  for (let i = -3; i <= 3; i++) part(g, box(0.4, GH, 0.4, 0.12), CREAM, i * (W - 0.4) / 6, GY, F - 0.2); // its glazing bars
  part(g, box(W - 0.3, 0.3, 0.3, 0.1), CREAM, 0, P + 6, F - 0.2);
  for (const s of [-1, 1]) {
    for (const z of [Z0, Z0 - D / 2 + 0.2]) part(g, box(0.4, GH, 0.4, 0.12), CREAM, s * (W / 2 - 0.2), GY, z);
    part(g, box(0.7, 0.9, D + 0.6, 0.3), CREAM, s * W / 2, E + 0.45, Z0); part(g, box(W + 0.6, 0.9, 0.7, 0.3), CREAM, 0, E + 0.45, Z0 + s * D / 2); // the eaves: a frame, open to the sky till stage 2
    part(g, box(1.54, 1.6, 3.68, 0.3), DMINT, s * 3.25, P + 0.8, GZ); screw(g, s * 2.9, P + 10, GZ + 1.82, true); // the gatehouse's dipped foot
    shrub(s * 6.3, Z0 + 0.6, 2, s < 0 ? CORAL : BUTTER); shrub(s * 9.2, Z0 + 1.6, 1.5, s < 0 ? BUTTER : PINK); // what grows in the hall
    post(g, s * 6.4, 0.6, 8.6, CREAM); bench(g, s * 13.2, 8.9, CORAL, s * 0.2); bed(g, s * 11.4, 5.3, 8, 1.8);
    potted(g, s * 6.1, 0.6, 6.6, 1.1, s < 0 ? RED : BUTTER); potted(g, s * 16, 0.6, 8.2, 1.3);
  }
  if (st < 2) return;
  for (const [x, L] of st > 2 ? [[-7.8, 6.8], [7.8, 6.8]] : [[0, W + 0.4]]) { // the roof: one piece, or (stage 3) either side of the tower
    pane(ext(poly([[-HW, 0], [HW, 0], [0, RH]]), L, 0.1), x, R0, Z0, { ry: PI / 2 }); part(g, box(L + 0.2, 0.5, 0.5, 0.15), CREAM, x, R0 + RH, Z0); // its ridge
  }
  for (let i = -3; i <= 3; i++) if (st < 3 || i * i > 1) part(g, box(0.35, Math.hypot(HW, RH), 0.35, 0.1), CREAM, i * (W - 0.4) / 6, R0 + RH / 2, Z0 + HW / 2 + 0.12, { rx: -Math.atan2(HW, RH) }); // the front slope's bars
  for (const s of [-1, 1]) { // an end pavilion
    const x = s * 13.9, z = Z0 + 0.5, w = 6.2, h = 12.4;
    part(g, box(w, h, w, 0.4), CREAM, x, P + h / 2, z); part(g, box(w + 0.06, 2.8, w + 0.06, 0.3), MINT, x, P + 1.4, z); part(g, box(w + 0.9, 0.9, w + 0.9, 0.4), CREAM, x, P + h + 0.45, z);
    win(g, x, P + 4.2, z + w / 2 + 0.12, 0, 2.4); halo(g, GLOW, 7, x, P + 6.6, z + w / 2 + 0.8); win(g, x + s * (w / 2 + 0.12), P + 4.2, z, s * PI / 2, 2.4);
    const top = pyramid(g, x, P + h + 0.9, z, w + 1.2, 5.6, ROOF); if (st > 2) flag(g, x, top + 0.4, z, RED, 2.2);
  }
  if (st < 3) return;
  let y = R0; part(g, oct(4.9, 1.4), CREAM, 0, y + 0.7, Z0); y += 1.4; // the tower's foot on the eaves
  for (const [r, h] of [[4.5, 6.8], [3.4, 5.8], [2.3, 4.6]]) { // a step: clear walls, a bar up each corner, a lid
    pane(oct(r, h), 0, y + h / 2, Z0); for (let i = 0; i < 8; i++) { const k = PI / 8 + i * PI / 4; part(g, cyl(0.2, h, 6), CREAM, r * Math.sin(k), y + h / 2, Z0 + r * Math.cos(k)); }
    halo(g, '#fff0b8', r * 2.4, 0, y + h / 2, Z0 + r); y += h; part(g, oct(r + 0.45, 0.7), CREAM, 0, y + 0.35, Z0); y += 0.7;
  }
  part(g, cyl(0.42, y - P, 8), STEM, 0, (P + y) / 2, Z0); // the tulip: its stem up through every step
  leaf(g, 0, R0 + 1.6, Z0, 5.4, 0.9, 0.5); leaf(g, 0, R0 + 1.6, Z0, 5, 0.9 + PI, 0.55); leaf(g, 0, R0 + 9, Z0, 3.8, -0.7, 0.5); leaf(g, 0, R0 + 9, Z0, 3.4, -0.7 + PI, 0.55);
  tulip(g, 0, y - 0.2, Z0, 2.4, 4.4, RED, BLUSH, { lit: 0.5 }); halo(g, BLUSH, 11, 0, y + 2.2, Z0 + 2);
}

// B 층층 분수 정원: an oval pond on the plate; a round stem with the gate in its foot carries a wide bowl (stage 1), a second
// one, water jets (clear rods) and tulip pots round the pond (2), a third and a tulip bud on top, sailboats and a hand pump (3).
// The bowls are ovals, 0.62 as deep as wide. 378: every water a thick body with a domed top over its rim, a butter lip round it
function gb(g, st) {
  const SAND = '#f4ecd8', KERB = '#dfd2b0', CREAM = '#fbf1dd', LILAC = '#cdbcf2', DLILAC = '#a48fe0', WATER = '#86d3f4', TOP = '#b3e6fa', DOOR = '#5d4aa0';
  const AQ = glass(g, '#b8ebff', '#c9f1ff', { opacity: 0.62, emissiveIntensity: 0.8 });
  const T = 2.2, CZ = 0.6, KZ = 0.62, wet = { mat: { roughness: 0.18 } }; // T: the gate's floor; the stem's place; the bowls' depth to width
  const oval = (rx, rz, h, col, top, z, o) => part(g, cyl(1, h, 48), col, 0, top - h / 2, z, o).scale.set(rx, 1, rz);
  const LIP = [[0.93, 0], [0.935, 0.2], [0.955, 0.34], [0.98, 0.36], [0.998, 0.22], [1, 0]]; // a rounded lip, its foot from 0.93 to 1 of the rim (y in m)
  // a water rx x rz (z: rz / rx) its top at y, d deep, its middle domed 0.35 over it; a butter lip round its edge
  const water = (rx, kz, y, d, z) => {
    oval(rx, rx * kz, d, WATER, y, z, wet); part(g, ball(1, 24), TOP, 0, y, z, wet).scale.set(rx * 0.97, 0.35, rx * kz * 0.97);
    part(g, turn(LIP, rx / 0.93, 1, 48), BUTTER, 0, y - 0.12, z).scale.z = kz;
  };
  const BOWL = [[0.2, 0], [0.3, 0.06], [0.62, 0.3], [0.88, 0.62], [1, 0.92], [1, 1], [0.9, 1], [0.9, 0.9]];
  const bowl = (y, r, h) => { // on y: its rim dipped in white, water to the brim; → the water's level
    part(g, turn(BOWL, r, h, 40, 0, 6), LILAC, 0, y, CZ).scale.z = KZ; part(g, turn(BOWL, r, h, 40, 4, 8, 0.06), WHITE, 0, y, CZ).scale.z = KZ;
    water(r * 0.9, KZ, y + h * 0.97, Math.min(0.9, h * 0.2), CZ); return y + h * 0.97;
  };
  // n jets from a rim (r, y) out and down to (r2, y2), the first at a0 (0: the right end, PI / 2: the front), da apart
  const jets = (n, a0, r, y, r2, y2, da = 2 * PI / n) => {
    for (let i = 0; i < n; i++) {
      const k = a0 + i * da, v = (q, h) => new THREE.Vector3(q * Math.cos(k), h, CZ + q * Math.sin(k) * KZ);
      part(g, new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(v(r, y), v(r2 * 0.96, y + 0.5), v(r2, y2)), 10, 0.3, 6), WHITE, 0, 0, 0, { m: AQ }).castShadow = false;
    }
  };
  plate(g, SAND, KERB); // 378: the plate (371: an oval one)
  oval(15.6, 7.4, 1.4, CREAM, 2, CZ); oval(15.65, 7.45, 0.6, BUTTER, 2.02, CZ); water(14.9, 6.7 / 14.9, 2.3, 1.1, CZ); // the pond: its rim dipped in butter, the water
  part(g, box(8.8, 1.8, 4.6, 0.3), CREAM, 0, T - 0.9, 6.5); // the gate's landing, over the pond
  for (const j of [1, 2]) { const h = 0.53 * j + 0.3, d = (3 - j) * 0.6; part(g, box(8.2 - j * 0.8, h, d, 0.18), j % 2 ? CREAM : BUTTER, 0, 0.3 + h / 2, 8.8 + d / 2); } // its steps
  const top = drum(g, 0, CZ, 5, 10.1, 1.9, CREAM, LILAC, WHITE); // the stem's foot, out of the pond
  part(g, ext(arch(7.6, 10.2), 2.6, 0.3), CREAM, 0, T, 5.9); part(g, box(8.4, 0.9, 3.4, 0.4), DLILAC, 0, T + 10.65, 5.9); // the gate porch and its lid
  gateDoor(g, 0, T, 6.25, DOOR); gateLamp(g, 0, T, 6.7); sticker(g, 0, T + 9.4, 7.22, 0.7, RED);
  for (const s of [-1, 1]) {
    part(g, box(1.34, 1.5, 2.68, 0.3), DLILAC, s * 3.15, T + 0.75, 5.9); rwin(g, 0, CZ, 4.9, 7, s * 0.95, 1.3); halo(g, GLOW, 6, s * 4.4, 8.4, CZ + 3.6);
    post(g, s * 3.9, T, 8.2, CREAM); bench(g, s * 13.9, 5.9, CORAL, s * 0.65);
  }
  const lv1 = bowl(top, 11.5, 4.2); part(g, ball(1, 12), WATER, 0, lv1 + 0.25, CZ, wet).scale.set(1.6, 0.7, 1.6); // the first bowl, the spring in its middle
  if (st < 2) return;
  part(g, lathe([[2.7, 0], [2.9, 0.5], [2.1, 1.3], [1.8, 3.2], [2.2, 4.9], [2.6, 5.5]], 20), CREAM, 0, lv1 - 0.2, CZ); part(g, cyl(1.95, 0.6, 20), BUTTER, 0, lv1 + 2.8, CZ); // the stem, a painted ring
  const lv2 = bowl(lv1 + 5.2, 7.8, 3.4); part(g, ball(1, 12), WATER, 0, lv2 + 0.25, CZ, wet).scale.set(1.3, 0.6, 1.3);
  jets(6, 0, 7.75, lv2 + 0.1, 9.6, lv1); for (const k of [-0.3, PI - 0.3]) jets(2, k, 11.4, lv1 + 0.1, 12.9, 2.3, 0.6); // from the second bowl all round, from the first at its two ends
  [0.2, 0.55, 0.9, PI - 0.9, PI - 0.55, PI - 0.2].forEach((k, i) => potted(g, 15.2 * Math.cos(k), 2, CZ + 7 * Math.sin(k), 0.8, [RED, BUTTER, PINK][i % 3])); // tulip pots on the pond's rim
  for (const s of [-1, 1]) bed(g, s * 10.9, 7.5, 3, 1.2, s * 0.5);
  if (st < 3) return;
  part(g, lathe([[1.9, 0], [2.1, 0.4], [1.5, 1.1], [1.3, 2.4], [1.6, 3.6], [1.9, 4]], 16), CREAM, 0, lv2 - 0.2, CZ); part(g, cyl(1.42, 0.5, 16), BUTTER, 0, lv2 + 2, CZ);
  const lv3 = bowl(lv2 + 3.7, 4.6, 2.6); jets(5, PI / 10, 4.55, lv3 + 0.1, 6, lv2);
  part(g, cyl(0.45, 1.6, 8), STEM, 0, lv3 + 0.7, CZ); leaf(g, 0, lv3, CZ, 2.6, PI / 2, 0.85); leaf(g, 0, lv3, CZ, 2.6, -PI / 2, 0.85); // the top: a tulip bud that lights up
  tulip(g, 0, lv3 + 1.3, CZ, 1.8, 3.8, RED, BLUSH, { lit: 0.5 }); halo(g, BLUSH, 10, 0, lv3 + 3.2, CZ + 1.6);
  const boat = (x, z, ry, col) => { // a sailboat: a hull, a mast, two sails
    const q = new THREE.Group(); q.position.set(x, 2.4, z); q.rotation.y = ry; g.add(q);
    part(q, ball(1, 10), col, 0, 0.1, 0).scale.set(1.5, 0.55, 0.7); part(q, cyl(0.08, 2.7, 6), WHITE, 0, 1.6, 0);
    part(q, ext(poly([[0.15, 0], [1.5, 0], [0.15, 2.1]]), 0.12, 0.04), WHITE, 0, 0.75, 0); part(q, ext(poly([[-0.1, 0.2], [-1, 0.2], [-0.1, 1.7]]), 0.12, 0.04), BUTTER, 0, 0.75, 0);
  };
  boat(-9.4, 4.5, 0.3, CORAL); boat(10.2, 4.3, -0.5, DLILAC);
  const q = new THREE.Group(); q.position.set(15.1, 2, CZ); q.scale.setScalar(1.4); g.add(q); // the hand pump on the rim's right end: a body, a spout over the pond, a lever
  part(q, cyl(0.55, 3.4, 12), CORAL, 0, 1.7, 0); part(q, cyl(0.62, 0.5, 12), WHITE, 0, 0.25, 0); part(q, ball(0.6, 10), GOLD, 0, 3.5, 0);
  part(q, cyl(0.28, 1.5, 8), CORAL, -0.9, 2.5, 0, { rz: PI / 2 }); part(q, cyl(0.28, 0.6, 8), CORAL, -1.55, 2.25, 0);
  part(q, box(2.3, 0.3, 0.3, 0.12), GOLD, 0.6, 3.9, 0, { rz: 0.45 }); part(q, ball(0.34, 8), GOLD, 1.6, 4.4, 0);
}

// C 장미 아치 탑: asymmetric — a square tower on the right, the gate in its foot, a rose arch with a swing beside it (stage 1);
// an open storey (an arch in each face, a lantern in it), three more arches stepping down to the left in front of a stepped
// hedge, a big watering can and a small pavilion behind the tower's right (2); a belfry with a four-sided roof and a rose
// climbing the tower (3). 378: the tower's foot wider (a buttress at each corner, the podium 11.6 m, was 11), each arch three
// hoops deep (was two), the pavilion new
function gc(g, st) {
  const PLATE = '#f4eeda', STEP = '#ddd2b4', WALL = '#fff5e4', PEACH = '#f6c9a8', SAGE = '#8fbf8a', ROOF = '#d95f7c', DOOR = '#7a3f55', HEDGE = '#6fb26a', TIN = '#8fc7e8';
  const G = 1.6, TX = 7.5, TZ = 0.5, W = 9, Y2 = G + 13, Y3 = Y2 + 8.9; // G: the gate's floor; the tower: its place, its foot's side; the second and third storeys' floors
  // a wall w x h with an arched opening (hw x hh, its sill at sill) in it
  const open = (w, h, hw, hh, sill) => {
    const s = poly([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]]), o = new THREE.Path();
    o.moveTo(-hw / 2, sill); o.lineTo(hw / 2, sill); o.lineTo(hw / 2, sill + hh - hw / 2); o.absarc(0, sill + hh - hw / 2, hw / 2, 0, PI, false); o.closePath(); s.holes.push(o); return s;
  };
  const storey = (y, w, h, hw, hh, sill) => { // an open storey on y: four such walls, a painted foot as high as the sill
    for (const s of [-1, 1]) { part(g, ext(open(w, h, hw, hh, sill), 1, 0.2), WALL, TX, y, TZ + s * (w / 2 - 0.5)); part(g, ext(open(w, h, hw, hh, sill), 1, 0.2), WALL, TX + s * (w / 2 - 0.5), y, TZ, { ry: PI / 2 }); }
    part(g, box(w + 0.06, sill, w + 0.06, 0.2), PEACH, TX, y + sill / 2, TZ);
  };
  // a rose arch w wide and h high over (x, z): three hoops on posts 2.6 m apart (378: was two, the new one behind), bars between
  // them, n roses on the front one
  const hoop = (x, z, w, h, n) => {
    const y = 0.6 + h - w / 2;
    for (const dz of [-2.6, 0, 2.6]) { for (const s of [-1, 1]) part(g, cyl(0.32, h - w / 2, 8), WHITE, x + s * w / 2, 0.6 + (h - w / 2) / 2, z + dz); part(g, new THREE.TorusGeometry(w / 2, 0.32, 6, 18, PI), WHITE, x, y, z + dz); }
    for (const dz of [-1.3, 1.3]) for (let i = 0; i <= 6; i++) part(g, cyl(0.2, 2.6, 6), WHITE, x + Math.cos(i * PI / 6) * w / 2, y + Math.sin(i * PI / 6) * w / 2, z + dz, FLAT);
    for (let i = 0; i < n; i++) { const k = 0.12 + (PI - 0.24) * i / (n - 1); rose(g, x + Math.cos(k) * (w / 2 + 0.1), y + Math.sin(k) * (w / 2 + 0.1), z + 3, 0.62, i); }
    for (const s of [-1, 1]) rose(g, x + s * w / 2, 0.6 + (h - w / 2) * 0.55, z + 3, 0.55, s + 2);
    return y;
  };
  plate(g, PLATE, STEP);
  part(g, roundedBox(W + 2.6, 1.4, W + 2.6, 0.4, 2), WALL, TX, G - 0.7, TZ); // the tower's podium (378: W + 2.6, was W + 2)
  for (const j of [1, 2]) { const h = 0.33 * j + 0.3, d = (3 - j) * 0.6 + 0.3; part(g, box(8.6 - j * 0.9, h, d, 0.18), j % 2 ? PLATE : STEP, TX, 0.3 + h / 2, TZ + 5.7 + d / 2); } // its steps
  part(g, ext(arch(W, 12), W, 0.3), WALL, TX, G, TZ); part(g, box(W + 1, 1, W + 1, 0.4), SAGE, TX, G + 12.5, TZ); // the first storey and its lid
  gateDoor(g, TX, G, TZ + W / 2 - 1.6, DOOR); gateLamp(g, TX, G, TZ + W / 2 - 0.6); sticker(g, TX, G + 10.3, TZ + W / 2 + 0.02, 1.05, ROSES[0]);
  for (const s of [-1, 1]) {
    part(g, box(2.04, 1.8, W + 0.08, 0.3), PEACH, TX + s * 3.5, G + 0.9, TZ); screw(g, TX + s * 3.4, G + 10.3, TZ + W / 2 + 0.02, true); // its dipped foot
    win(g, TX + s * (W / 2 + 0.12), G + 4.4, TZ, s * PI / 2, 1.8); potted(g, TX + s * 5.4, 0.6, TZ + 7.2, 1.1, s < 0 ? ROSES[0] : BUTTER);
    for (const t of [-1, 1]) { if (s > 0 && t < 0) continue; // 378: a buttress at each corner (not the back right: the pavilion stands there) — a peach foot, a cream shaft, a sage cap, a gold ball
      const x = TX + s * W / 2, z = TZ + t * W / 2; part(g, box(2.3, 2.4, 2.3, 0.3), PEACH, x, G + 1.2, z); part(g, box(1.9, 5.2, 1.9, 0.3), WALL, x, G + 4.9, z);
      part(g, box(2.3, 0.6, 2.3, 0.25), SAGE, x, G + 7.8, z); part(g, ball(0.42, 10), GOLD, x, G + 8.5, z);
    }
  }
  const y1 = hoop(-1.5, 0.2, 6, 12, 9); // the first arch, a swing from its bars
  for (const s of [-1, 1]) part(g, cyl(0.07, y1 + 2.6 - 2.2, 5), WHITE, -1.5 + s * 1.5, (y1 + 2.6 + 2.2) / 2, 1.5);
  part(g, box(3.6, 0.3, 1.2, 0.12), CORAL, -1.5, 2.1, 1.5);
  post(g, 1.2, 0.6, 8.8, WALL); post(g, 13.8, 0.6, 8.8, WALL); bench(g, -4.6, 9, CORAL, 0.15);
  if (st < 2) return;
  storey(Y2, 8, 8, 5, 6, 1); part(g, box(9, 0.9, 9, 0.4), SAGE, TX, Y2 + 8.45, TZ); // the open storey and its lid
  part(g, cyl(0.07, 2, 5), WHITE, TX, Y2 + 7, TZ); part(g, ball(0.95, 12), WARM, TX, Y2 + 5.4, TZ, { lit: true }); halo(g, GLOW, 12, TX, Y2 + 5.4, TZ + 4.2); // its lantern
  [[-7, 5, 9.6, 7], [-11.6, 4.2, 7.4, 6], [-15.3, 3.2, 5.4, 5]].forEach(([x, w, h, n]) => hoop(x, 0.2, w, h, n)); // three more arches, each lower
  [[-1.5, 6, 6.4], [-7, 5, 5], [-11.6, 4.2, 3.8], [-15.3, 3.2, 2.8]].forEach(([x, w, h]) => part(g, roundedBox(w + 0.2, h, 2.4, 0.8, 2), HEDGE, x, 0.6 + h / 2 - 0.3, -4.8)); // the hedge behind them, stepping down the same way
  const q = new THREE.Group(); q.position.set(-9.6, 0.6, 7.3); q.rotation.y = 0.25; q.scale.setScalar(1.25); g.add(q); // the watering can: a body, a spout and its rose, a handle
  part(q, cyl(1.5, 2.8, 20, 1.35), TIN, 0, 1.4, 0); for (const h of [0.3, 2.6]) part(q, cyl(1.56, 0.36, 20), WHITE, 0, h, 0);
  part(q, cyl(0.42, 3.4, 10, 0.26), TIN, -2.3, 2.3, 0, { rz: 0.9 }); part(q, cyl(0.45, 0.5, 14, 0.95), BUTTER, -3.82, 3.5, 0, { rz: 0.9 });
  part(q, new THREE.TorusGeometry(1.2, 0.2, 6, 14, PI), WHITE, 1.35, 1.5, 0, { rz: -PI / 2 });
  bed(g, -14.4, 7.6, 4.6, 1.6, -0.1);
  { // 378: the pavilion behind the tower's right: a peach-dipped wall to the sill, four posts, a sage lid, a roof as the belfry's, a lantern
    const x = 15.3, z = -3, w = 4, H = 3, P = 4.6; // x: its walls from the podium's side (13.3) to the plate's edge (17.3)
    part(g, box(w, H, w, 0.35), WALL, x, 0.6 + H / 2, z); part(g, box(w + 0.06, 1.2, w + 0.06, 0.3), PEACH, x, 1.2, z); part(g, box(w + 0.5, 0.45, w + 0.5, 0.2), SAGE, x, 0.6 + H + 0.2, z);
    for (const i of [-1, 1]) for (const j of [-1, 1]) part(g, cyl(0.32, P, 10), WHITE, x + i * (w / 2 - 0.4), 0.6 + H + 0.4 + P / 2, z + j * (w / 2 - 0.4));
    const y = 0.6 + H + 0.4 + P; part(g, box(w + 0.7, 0.7, w + 0.7, 0.3), SAGE, x, y + 0.35, z); pyramid(g, x, y + 0.7, z, w + 1.4, 4.4, ROOF);
    part(g, ball(0.6, 10), WARM, x, y - 1.4, z, { lit: true }); halo(g, GLOW, 7, x, y - 1.4, z + 2.4);
    for (let i = 0; i < 4; i++) rose(g, x - w / 2 - 0.1 + i * 0.4, 0.6 + H + 0.6 + i * 1.1, z + w / 2 + 0.1, 0.5, i); // a rose up its front left post
  }
  if (st < 3) return;
  storey(Y3, 6.4, 6, 3.6, 4.6, 0.7); part(g, box(7.4, 0.8, 7.4, 0.35), SAGE, TX, Y3 + 6.4, TZ); // the belfry and its lid
  part(g, lathe([[1.3, 0], [1.45, 0], [1.15, 0.3], [0.75, 0.9], [0.6, 1.9], [0.4, 2.25], [0, 2.3]], 16), GOLD, TX, Y3 + 2.5, TZ); part(g, cyl(0.12, 1.3, 6), GOLD, TX, Y3 + 5.4, TZ); part(g, ball(0.34, 8), GOLD, TX, Y3 + 2.4, TZ); // the bell
  halo(g, GLOW, 8, TX, Y3 + 3.4, TZ + 3.4);
  pyramid(g, TX, Y3 + 6.8, TZ, 8.2, 5.2, ROOF);
  for (const i of [-1, 1]) for (const j of [-1, 1]) part(g, ball(0.45, 8), GOLD, TX + i * 4.1, Y2 + 9.3, TZ + j * 4.1); // a gold ball on each corner of the open storey's lid
  // the climbing rose: a stem up the gate's left pier, over both lids to the belfry's sill, a blossom every 2 m or so
  const F1 = TZ + W / 2 + 0.25, vine = new THREE.CatmullRomCurve3([[-5.3, 0.7, F1 + 0.4], [-4.1, 4, F1], [-3.5, 9, F1], [-4.2, 13.3, F1 + 0.05], [-4.2, 14.1, F1 + 0.5], [-4, 14.9, F1 + 0.15], [-3.6, 16.2, F1 - 0.45], [-3.3, 20, F1 - 0.5], [-3.9, 22.4, F1 - 0.2], [-3.8, 23.75, F1 - 0.3], [-3.1, 24.3, F1 - 1.2], [-2.8, 26, F1 - 1.3], [-2.6, 28.6, F1 - 1.3]].map(([x, y, z]) => new THREE.Vector3(TX + x, y, z)));
  part(g, new THREE.TubeGeometry(vine, 60, 0.22, 6), STEM);
  for (let i = 0; i < 15; i++) { const p = vine.getPoint((i + 0.5) / 15); rose(g, p.x + (i % 2 ? 0.35 : -0.35), p.y, p.z + 0.45, 0.6 + (i % 3) * 0.08, i); }
}

// stage 1's building sites (winter.js works: a scaffold, a cloth mound, toy blocks), where stage 2's parts will stand: ga the end
// pavilions, gb the second bowl on the first and the beds, gc the pavilion, the open storey on the lid and the arches
const SITE = { ga: [[13.9, 1.6, -1.1], [-13.9, 1.6, -1.1], [-9.5, 0.6, 8.3]], gb: [[0, 16.5, 0.6], [10.9, 0.6, 8.4], [-12.4, 0.6, 8.6]], gc: [[15.3, 0.6, -3], [7.5, 14.6, 0.5], [-11.6, 0.6, 4.6]] };
export const landmark = (id, stage = 3) => build({ ga, gb, gc }, id, stage, ['#f4ecd8', '#dfd2b0'], SITE[id]);
