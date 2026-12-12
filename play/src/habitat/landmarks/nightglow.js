// 383 ① (?y360, a trial): 밤빛 랜드마크 — the 381 mock-ups (castle348 tools/landmark381.js) in the game, as garden.js / ranch.js: the
// same 36 x 19.3 m plate, the 5 x 8.5 m gate, three stages, front to +z, x -18..18, y 0 = the ground under its front. Built through
// winter.js build (its part / halo / glass dim the lights below stage 3, only the gate lamp lit; stage 1 its building site). Only
// habitat/yard360.js imports it and the build leaves landmarks/ out (tools/build-web.mjs). Roles only (moonlight glass,
// glow-in-the-dark vinyl, fireflies in a jar): no game's and no brand's design looked at; none is a tower with a roof.
// Three ways to glow, all nightGlow x emissive (no lights, no bloom): phos (glow-in-the-dark vinyl: its day colour, ANOTHER colour
// of its own by night), glass (clear plastic lit from inside: stars, jars), lit beads and halos (fireflies, bulbs).
// 383 changes from 381 (its 남은 문제): the halos on each thing (381: floated in front of it) and depth-tested as if half their size
// nearer the camera (pull below), so a cap or a jar no longer cuts them into polygons and they show from the side and behind too;
// A's big right cloud 6.2 → 6.8 (stage 2's lower horn showed through it); B on the plate the others stand on (381: its own oval, as
// 372 rb / 378 gb) and its big cap 0.68 as deep as wide (381: round, 3.2 m over the plate's back); C's jars and beads in fewer
// segments (bake already draws each colour in one call, so instancing them would not cut a call or a triangle).
//   landmark('na' | 'nb' | 'nc', stage = 3) → THREE.Group, dispose(group) frees it (winter.js's: the pulled halos' materials are own)
import * as THREE from 'three';
import { roundedBox, lathe, nightGlow } from '../toyKit.js';
import { build, dispose, GATE, part, halo, PI, FLAT, WARM, GLOW, GOLD, WHITE, cyl, ball, ring, box, ext, poly, arch, door, turn, win, rwin, screw, plate, glass } from './winter.js';

export { dispose };
export const GATE_X = { na: 0, nb: 2, nc: 0 }; // the gate's x on the model (the yard's back fence opens there)
export const NAME = { na: '초승달 구름섬', nb: '야광 버섯 숲', nc: '반딧불 유리병 관람차' };
const UP = new THREE.Vector3(0, 1, 0), FLY = '#e6ff7a', FLYGLOW = '#d9ff8a';
const phos = (g, day, glow, k = 0.9) => glass(g, day, glow, { transparent: false, opacity: 1, roughness: 0.45, emissiveIntensity: k }); // glow-in-the-dark vinyl
const gateDoor = (g, x, y, z, col) => part(g, ext(door(GATE.w, GATE.h), 0.3, 0.05), col, x, y, z); // a solid slab: the passage is shut seen from behind too
const gateLamp = (g, x, y, z) => { part(g, ball(0.55), WARM, x, y + 7.3, z, { lit: true, gate: 1 }); halo(g, GLOW, 7, x, y + 7.3, z + 0.5, 1); }; // lit at every stage (360 4.4)
const bench = (g, x, z, col, ry = 0) => part(g, box(2.6, 0.7, 1.1, 0.25), col, x, 0.95, z, { ry }); // a seat
const star = (r, d) => ext(poly(Array.from({ length: 10 }, (_, i) => { const k = PI / 2 + i * PI / 5, q = i % 2 ? r * 0.55 : r; return [q * Math.cos(k), q * Math.sin(k)]; })), d, Math.min(0.25, d / 3)); // a chubby five-point star, a point up
function rod(g, a, b, r, col) { // a bar from a to b
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), m = part(g, cyl(r, d.length(), 8), col, ...A.addScaledVector(d, 0.5)); m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
}
// a disc R with a disc r cut out of it, d from its middle towards f: a crescent, its horns pointing that way and cut e (rad)
// short of their points — blunt, so a bevel has room on them
function crescent(R, r, d, f, e) {
  const a = Math.acos((R * R + d * d - r * r) / (2 * R * d)) + e, cx = d * Math.cos(f), cy = d * Math.sin(f), s = new THREE.Shape(), at = k => Math.atan2(R * Math.sin(k) - cy, R * Math.cos(k) - cx);
  s.absarc(0, 0, R, f + a, f - a + 2 * PI, false); s.absarc(cx, cy, r, at(f - a), at(f + a), true); return s;
}

// A 초승달 구름섬: a bank of clouds with the gate in it, a glass star on the gate's cloud (stage 1); a 25 m crescent of
// glow-in-the-dark vinyl half risen out of a bigger cloud, round windows in the cloud (2); risen, a mobile of glass stars from it and a
// shooting star whose tail is a slide (3)
function na(g, st) {
  const PLATE = '#ece8f8', STEP = '#d5cdee', WALL = '#c3ccf7', DIP = '#96a2e6', DOOR = '#474c9a', SEAT = '#ff9fb8', POLE = '#f6f3ff', SKYGLOW = '#9fe8ff', ROSEGLOW = '#ffa8d4';
  const MOON = phos(g, '#ffe9a6', '#fff0a0', 1), MIST = phos(g, WHITE, '#93a9ff', 0.3), TAIL = phos(g, '#ffc9dc', '#ff8fc8', 0.8);
  const SKY = glass(g, '#a8e4ff', '#8fe9ff', { emissiveIntensity: 1.1 }), ROSE = glass(g, '#ffc0dc', '#ff9fd0', { emissiveIntensity: 1.1 });
  const G = 1.6, GZ = 4.4, MX = -1.5, MY = st > 2 ? 23.2 : 15.5, MZ = -1.6, R = 12.6, r = 10.6, d = 4, f = 0.6, E = 0.2, D = 3.4; // G: the gate's floor; the moon: its middle, its two discs, the way its horns point, how blunt they are, its depth
  const puff = (x, y, z, q) => part(g, ball(1, 20), WHITE, x, y, z, { m: MIST }).scale.set(q, q * 0.8, q * 0.62);
  const gem = (x, y, z, q, m, hl) => { part(g, star(q, q * 0.45), WHITE, x, y, z, { m }); if (hl) halo(g, m === SKY ? SKYGLOW : ROSEGLOW, hl, x, y, z); }; // a glass star
  plate(g, PLATE, STEP);
  part(g, roundedBox(11, 1.4, 5.6, 0.4, 2), POLE, 0, G - 0.7, 4.6); // the gate's podium
  for (const j of [1, 2]) { const h = 0.33 * j + 0.3, w = (3 - j) * 0.6 + 0.3; part(g, box(10 - j * 0.9, h, w, 0.18), j % 2 ? PLATE : STEP, 0, 0.3 + h / 2, 7.4 + w / 2); } // its steps
  part(g, ext(arch(8, 11.2), 3.4, 0.3), WALL, 0, G, GZ); gateDoor(g, 0, G, GZ - 0.7, DOOR); gateLamp(g, 0, G, GZ);
  part(g, star(0.9, 0.3), GOLD, 0, G + 9.5, GZ + 1.72); // the star sticker
  for (const [x, y, q] of [[-2.7, 12.6, 3], [0, 13.2, 3.6], [2.8, 12.5, 2.9]]) puff(x, G + y, GZ - 0.4, q); // the gate's lid: a cloud
  gem(0, G + 17.4, GZ, 1.6, ROSE, 7);
  for (const [x, y, z, q] of [[-11.5, 3, 0.4, 4.2], [-6.8, 3.6, -0.6, 4.6], [6.8, 3.6, -0.6, 4.6], [11.8, 3, 0.4, 4.2], [-15.2, 2, 2.4, 2.8], [15.2, 2, 2.6, 2.8]]) puff(x, y, z, q); // the cloud bank
  for (const s of [-1, 1]) {
    part(g, box(1.54, 1.6, 3.48, 0.3), DIP, s * 3.25, G + 0.8, GZ); screw(g, s * 2.9, G + 9.6, GZ + 1.72, true); // the gatehouse's dipped foot
    part(g, cyl(0.22, 2.6, 8, 0.14), POLE, s * 6.4, 1.9, 8.6); gem(s * 6.4, 3.8, 8.6, 0.65, SKY, 6); bench(g, s * 12.4, 8.8, SEAT, s * 0.2); // a star lamp, a bench
  }
  if (st < 2) return;
  const P1 = [-8, 7, -2.6, 6.4], P3 = [6.5, 7, -2.8, 6.8]; // 383: P3 6.2 → 6.8, over stage 2's lower horn
  for (const p of [P1, [-1, 8.2, -3.4, 7], P3, [-13.5, 4.6, -1.2, 4.6], [12.5, 4.8, -1.4, 4.8]]) puff(...p); // the big cloud the moon lies in
  for (const [[x, y, z, q], dx, dy] of [[P1, -1.3, 1], [P1, 1.1, 0.8], [P3, -0.9, 1], [P3, 1.4, 0.8]]) { // round windows in it
    const wz = z + 0.62 * q * Math.sqrt(1 - (dx / q) ** 2 - (dy / (0.8 * q)) ** 2) - 0.02;
    part(g, cyl(0.85, 0.3, 18), WARM, x + dx, y + dy, wz, { ...FLAT, lit: true }); part(g, ring(0.85, 0.17, 20), WALL, x + dx, y + dy, wz + 0.1);
  }
  part(g, new THREE.ExtrudeGeometry(crescent(R, r, d, f, E), { depth: D - 0.6, bevelEnabled: true, bevelThickness: 0.3, bevelSize: 0.3, bevelOffset: -0.3, bevelSegments: 3, curveSegments: 48 }).translate(0, 0, 0.3 - D / 2), WHITE, MX, MY, MZ, { m: MOON });
  const a0 = Math.acos((R * R + d * d - r * r) / (2 * R * d)) + E, tip = k => [MX + (R - 0.4) * Math.cos(f + k), MY + (R - 0.4) * Math.sin(f + k)]; // its horns' tips: a gold ball on each
  for (const k of [a0, -a0]) part(g, ball(0.75, 10), GOLD, ...tip(k), MZ);
  for (const [k, q] of [[0, 9.6], [-0.85, 10.1], [0.85, 10.1]]) screw(g, MX - q * Math.cos(f + k), MY - q * Math.sin(f + k), MZ + D / 2 + 0.01, true);
  halo(g, '#fff0a0', 24, MX - 6 * Math.cos(f), MY - 6 * Math.sin(f), MZ);
  if (st < 3) return;
  const hang = (x, y, len, q, m, hl) => { part(g, cyl(0.06, len, 5), WHITE, x, y - len / 2, MZ); gem(x, y - len - q * 0.9, MZ, q, m, hl); }; // a star on a string
  const on = k => [MX + d * Math.cos(f) + r * Math.cos(k), MY + d * Math.sin(f) + r * Math.sin(k)]; // a point on the hollow's edge
  hang(...tip(a0), 7.5, 2, ROSE, 9); hang(...on(2.3), 2.4, 1.2, SKY); hang(...on(2.6), 3.6, 1.2, ROSE);
  part(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[11.2, 10.6, -1.6], [13.4, 8.2, 1.4], [15.2, 4.4, 5.4], [15.3, 1.2, 9.2]].map(p => new THREE.Vector3(...p))), 24, 0.75, 8), WHITE, 0, 0, 0, { m: TAIL }); // the shooting star: its tail, a slide
  part(g, star(1.7, 0.8), WHITE, 10.8, 12, -1.6, { m: MOON }); halo(g, '#fff0a0', 8, 10.8, 12, -1.6);
}

// B 야광 버섯 숲: a mossy mound; one big mushroom with the gate in its foot that grows a size each stage (21 / 28 / 35.5 m), a baby
// beside it (1), a second one and shelf steps up the stem (2), a slim third, little ones and fireflies on wires (3). The caps are
// glow-in-the-dark vinyl: pastel by day, each another colour by night, their rims and spots a pale green
function nb(g, st) {
  const MOSS = '#e6f3da', KERB = '#cbe2bd', MOUND = '#d3eac6', STEMC = '#fff6e4', DIPC = '#f0d9bb', DOOR = '#5b4a92', SEAT = '#ff9f8f', WIRE = '#bcd6b0', VIO = '#8f7bff', PINKG = '#ff7fba', GREEN = '#6dffc8';
  const LILAC = phos(g, '#c9b6f4', '#7a66ff', 0.55), CORAL = phos(g, '#ffac9c', '#ff5aa6', 0.55), MINT = phos(g, '#a6e3cf', '#35f2b8', 0.5), SPOT = phos(g, '#fffbe8', '#9dffcf', 1);
  const T = 2.2, Y0 = 1.9, MX = 2, CZ = 0.4, PZ = CZ + 5, SR = 4.3, [SH, CR, CH] = [[13.6, 8, 6.2], [19, 10, 8], [25.5, 11.6, 9.6]][st - 1]; // T: the gate's floor; the mound's top; the big one: its place, its porch's, its stem's radius and height, its cap
  const CAP = [[0.3, 0.06], [0.86, 0], [0.98, 0.06], [1, 0.16], [0.95, 0.34], [0.8, 0.6], [0.56, 0.82], [0.28, 0.95], [0, 1]]; // a cap: its underside, a rolled rim, a round top
  const oval = (rx, rz, h, col, top, z) => part(g, cyl(1, h, 48), col, 0, top - h / 2, z).scale.set(rx, 1, rz);
  // a mushroom on y: a stem (sr, sh) with a swollen dipped foot, a cap (cr, ch; kz as deep as wide) with a glowing rim and n spots; → the cap's foot
  const mush = (x, y, z, sr, sh, cr, ch, m, n = 0, glow, hl, kz = 1) => {
    const cy = y + sh - ch * 0.08, seg = cr > 5 ? 32 : 16;
    part(g, lathe([[sr * 1.35, 0], [sr * 1.3, 0.14 * sr], [sr * 1.02, 1.16 * sr], [sr * 0.9, sh * 0.62], [sr * 0.98, sh]], 20), STEMC, x, y, z);
    part(g, lathe([[sr * 1.35 + 0.04, 0], [sr * 1.3 + 0.04, 0.14 * sr], [sr * 1.17 + 0.04, 0.6 * sr]], 20), DIPC, x, y, z);
    part(g, turn(CAP, cr, ch, seg), WHITE, x, cy, z, { m }).scale.z = kz; part(g, turn(CAP, cr, ch, seg, 1, 5, 0.06), WHITE, x, cy, z, { m: SPOT }).scale.z = kz;
    for (let i = 0; i < n; i++) { const [q, h] = [[0.8, 0.6], [0.56, 0.82], [0.93, 0.36]][i % 3], k = i * 2.4 + 0.3, s = cr * (i % 2 ? 0.085 : 0.11); part(g, ball(1, 10), WHITE, x + cr * q * Math.sin(k), cy + ch * h, z + cr * q * Math.cos(k) * kz, { m: SPOT }).scale.set(s, s * 0.7, s); }
    if (hl) halo(g, glow, hl, x, cy + ch * 0.6, z);
    return cy;
  };
  const lamp = (x, z) => mush(x, 0.6, z, 0.28, 2.6, 1.2, 1, SPOT, 0, '#a8ffd8', 6); // a little one whose whole cap glows
  plate(g, MOSS, KERB); // 383: the plate the others stand on (381: an oval, 36 x 20 m)
  oval(13, 6.6, 1.4, MOUND, Y0, 0.6);
  part(g, box(8.8, 1.8, 4.2, 0.3), STEMC, MX, T - 0.9, 6.9); // the gate's landing
  for (const j of [1, 2]) { const h = 0.53 * j + 0.3, w = (3 - j) * 0.6; part(g, box(8.2 - j * 0.8, h, w, 0.18), j % 2 ? STEMC : DIPC, MX, 0.3 + h / 2, 9 + w / 2); } // its steps
  mush(MX, Y0, CZ, SR, SH, CR, CH, LILAC, 9, VIO, CR * 2.2, 0.68); // 383: its cap 0.68 deep, within the plate at stage 3
  part(g, ext(arch(7.6, 10.2), 3.6, 0.3), STEMC, MX, T, PZ); gateDoor(g, MX, T, PZ + 0.8, DOOR); gateLamp(g, MX, T, PZ + 1.2); // the gate porch
  part(g, turn(CAP, 5.2, 3, 24), WHITE, MX, T + 10, PZ, { m: CORAL }).scale.z = 0.5; part(g, turn(CAP, 5.2, 3, 24, 1, 5, 0.06), WHITE, MX, T + 10, PZ, { m: SPOT }).scale.z = 0.5; // its lid: a cap
  part(g, cyl(0.6, 0.3, 14), GOLD, MX, T + 9.25, PZ + 1.85, FLAT); for (let i = 0; i < 3; i++) part(g, ball(0.16, 6), WHITE, MX + 0.28 * Math.sin(i * 2.1), T + 9.25 + 0.28 * Math.cos(i * 2.1), PZ + 2); // the sticker: three spots
  for (const s of [-1, 1]) { part(g, box(1.34, 1.5, 3.68, 0.3), DIPC, MX + s * 3.15, T + 0.75, PZ); screw(g, MX + s * 3, T + 9.3, PZ + 1.82, true); }
  mush(-7.2, Y0, 3.4, 1.2, 5.4, 3.4, 3, CORAL, 5); // the baby
  lamp(-3.6, 7.2); lamp(7.6, 7.2); bench(g, -13.2, 4.6, SEAT, 0.5); bench(g, 11.6, 6.4, SEAT, -0.5);
  if (st < 2) return;
  mush(-10.8, Y0, -0.6, 2.1, 12.5, 6.2, 4.8, MINT, 7, GREEN, 12);
  rwin(g, MX, CZ, SR * 0.92, Y0 + 13.4, -0.5, 1.2); halo(g, GLOW, 5, MX - 2.4, Y0 + 14.6, CZ + 4.4);
  for (let i = 0; i < (st > 2 ? 7 : 3); i++) { const k = 0.95 + i * 0.42, q = SR * 0.93 + 0.5; part(g, cyl(1.5, 0.45, 14), WHITE, MX + q * Math.sin(k), Y0 + 15 + i * 1.15, CZ + q * Math.cos(k), { m: SPOT }); } // shelf steps up the stem
  lamp(-15.4, 0.4); lamp(15.6, -0.6);
  if (st < 3) return;
  rwin(g, MX, CZ, SR * 0.9, Y0 + 19.6, 0.15, 1.2);
  mush(13.6, 0.6, 2.4, 1.4, 15, 4.4, 4.6, CORAL, 6, PINKG, 9); mush(-15.2, 0.6, 3.6, 0.7, 3.6, 2.1, 1.8, LILAC, 4); mush(9.6, Y0, 3.4, 0.9, 5, 2.8, 2.4, MINT, 5);
  [[-13.5, 7, 6, 0.25], [-8.5, 9.6, 4.4, -0.2], [11.5, 8.6, 5.2, -0.3], [15, 4.6, 7, 0.2], [-16, 1, 5, -0.15], [9.5, 9.2, 3.6, 0.25], [-11, 8.4, 7.5, 0.1], [14.6, 6.2, 3.8, 0.3]].forEach(([x, z, h, lean], i) => { // fireflies: a bead on a wire
    const tx = x - Math.sin(lean) * h, ty = 0.6 + Math.cos(lean) * h; part(g, cyl(0.05, h, 5), WIRE, (x + tx) / 2, (0.6 + ty) / 2, z, { rz: lean }); part(g, ball(0.34, 8), FLY, tx, ty, z, { lit: 1.6 }); if (i % 3 === 0) halo(g, FLYGLOW, 4, tx, ty, z);
  });
}

// C 반딧불 유리병 관람차: a station (the gate, two ticket booths) and firefly jars (stage 1); an A-frame and a wheel of six
// jars, a glow-in-the-dark star on its hub, bulbs round its rim (2); a second wheel of twelve round it, string lights (3)
function nc(g, st) {
  const PLATE = '#fbf3e2', STEP = '#e6d9bd', WALL = '#fff8ea', MINT = '#a9e0cf', DMINT = '#74c7b0', CORAL = '#ff9a86', DOOR = '#2f7a70', BUTTER = '#ffd86b', BULB = ['#ffb3c8', '#ffe08a', '#9fe6ff'], LIDS = [CORAL, BUTTER, MINT];
  const JAR = glass(g, '#dff7ee', '#c8ff7a', { opacity: 0.45, emissiveIntensity: 0.7 }), HUB = phos(g, '#ffe9a6', '#fff0a0', 1.1);
  const G = 1.6, GZ = 4.6, WZ = -1.4, HY = 21.7, R1 = 8.6, R2 = 14, RZ = 1.7; // G: the gate's floor; the wheel: its plane, its hub, its two rims' radii, half the gap between a rim's two hoops
  const JP = [[0, 0], [0.9, 0], [1, 0.08], [1, 0.62], [0.68, 0.8], [0.68, 0.92]], BEAD = ball(1, 6); // 383: jars 12 round (381: 16), beads 6 (8)
  const bead = (x, y, z, r, col) => part(g, BEAD, col, x, y, z, { lit: col === FLY ? 1.6 : 1.4 }).scale.setScalar(r);
  const jar = (x, y, z, r, h, lid, hl) => { // a jar on y: clear, a lid, three fireflies in it
    part(g, turn(JP, r, h, 12), WHITE, x, y, z, { m: JAR }).castShadow = false; part(g, cyl(r * 0.76, h * 0.14, 12), lid, x, y + h * 0.95, z);
    for (const [dx, dy, dz, q] of [[0, 0.38, 0, 0.36], [0.42, 0.6, 0.2, 0.2], [-0.4, 0.22, -0.25, 0.22]]) bead(x + r * dx, y + h * dy, z + r * dz, r * q, FLY);
    if (hl) halo(g, FLYGLOW, hl, x, y + h * 0.45, z);
  };
  // a wheel r round the hub: two hoops, n spokes on each from r0, n jars on cross bars between them, bulbs on the front hoop
  const wheel = (r, r0, n, t, jr, jh, glowEvery) => {
    for (const s of [-1, 1]) { part(g, ring(r, t, n > 6 ? 64 : 48), WHITE, 0, HY, WZ + s * RZ); for (let i = 0; i < n; i++) { const k = i * 2 * PI / n; rod(g, [r0 * Math.cos(k), HY + r0 * Math.sin(k), WZ + s * RZ], [r * Math.cos(k), HY + r * Math.sin(k), WZ + s * RZ], 0.2, WHITE); } }
    for (let i = 0; i < n; i++) { const k = (i + 0.5) * 2 * PI / n, x = r * Math.cos(k), y = HY + r * Math.sin(k); part(g, cyl(0.16, 2 * RZ, 6), WHITE, x, y, WZ, FLAT); part(g, cyl(0.07, 0.6, 5), WHITE, x, y - 0.3, WZ); jar(x, y - 0.5 - jh, WZ, jr, jh, LIDS[i % 3], i % glowEvery ? 0 : 7); }
    for (let i = 0, m = Math.round(r * 2.6); i < m; i++) bead(r * Math.cos(i * 2 * PI / m), HY + r * Math.sin(i * 2 * PI / m), WZ + RZ + t, 0.36, BULB[i % 3]);
  };
  plate(g, PLATE, STEP);
  part(g, roundedBox(12, 1.4, 6, 0.4, 2), WALL, 0, G - 0.7, GZ); // the gate's podium
  for (const j of [1, 2]) { const h = 0.33 * j + 0.3, w = (3 - j) * 0.6 + 0.3; part(g, box(10 - j * 0.9, h, w, 0.18), j % 2 ? PLATE : STEP, 0, 0.3 + h / 2, 7.6 + w / 2); } // its steps
  part(g, ext(arch(8, 11.2), 3.6, 0.3), WALL, 0, G, GZ); part(g, box(9, 1, 4.4, 0.4), CORAL, 0, G + 11.7, GZ); // the gatehouse and its lid
  gateDoor(g, 0, G, GZ - 0.7, DOOR); gateLamp(g, 0, G, GZ); part(g, star(0.9, 0.3), GOLD, 0, G + 9.9, GZ + 1.82);
  for (const s of [-1, 1]) {
    part(g, box(1.54, 1.6, 3.68, 0.3), DMINT, s * 3.25, G + 0.8, GZ); screw(g, s * 2.9, G + 10, GZ + 1.82, true);
    part(g, box(4.4, 5, 3.6, 0.4), MINT, s * 8.4, 3.1, 4.4); part(g, box(5, 0.8, 4.2, 0.35), CORAL, s * 8.4, 6, 4.4); win(g, s * 8.4, 2.5, 6.25, 0, 1.3); part(g, box(2.4, 0.3, 0.8, 0.12), WHITE, s * 8.4, 2.35, 6.4); // a ticket booth
    part(g, cyl(0.22, 2.4, 8, 0.14), WALL, s * 5.6, 1.8, 9); jar(s * 5.6, 3, 9, 0.6, 1.3, CORAL, 6); bench(g, s * 13.4, 8.8, CORAL, s * 0.2); // a jar lamp, a bench
  }
  part(g, cyl(2, 0.8, 20), STEP, 14, 1, 4.4); jar(14, 1.4, 4.4, 1.8, 4.4, CORAL, 10); jar(-13.4, 0.6, 4.8, 1.3, 3.2, MINT, 7); jar(-15.4, 0.6, 6.6, 1, 2.4, BUTTER); // the big jars
  if (st < 2) return;
  for (const s of [-1, 1]) for (const z of [WZ - 2.7, WZ + 2.7]) { rod(g, [s * 8.6, 0.6, z], [0, HY, z], 0.55, DMINT); part(g, cyl(1, 0.8, 14), CORAL, s * 8.6, 1, z); } // the A-frame, a shoe on each foot
  part(g, cyl(0.8, 7.4, 12), WHITE, 0, HY, WZ, FLAT); for (const s of [-1, 1]) part(g, cyl(2.6, 0.5, 24), CORAL, 0, HY, WZ + s * 3.5, FLAT); // the axle, the hub's caps
  part(g, star(2, 0.6), WHITE, 0, HY, WZ + 4, { m: HUB }); halo(g, '#fff0a0', 14, 0, HY, WZ + 4);
  wheel(R1, 0, 6, 0.38, 1.05, 2.4, 2);
  if (st < 3) return;
  wheel(R2, R1, 12, 0.42, 1.05, 2.4, 3);
  for (const s of [-1, 1]) { // string lights: a pole, a swag to the booth, another to the gatehouse
    part(g, cyl(0.2, 7, 8), WALL, s * 16.2, 4.1, 7); part(g, ball(0.34, 8), GOLD, s * 16.2, 7.8, 7);
    for (const [p, q, sag] of [[[16.2, 7.6, 7], [10.6, 6.5, 6.3], 1.6], [[10.6, 6.5, 6.3], [4.4, G + 12.2, 6.6], 2.4]]) {
      const v = ([x, y, z]) => new THREE.Vector3(s * x, y, z), cv = new THREE.QuadraticBezierCurve3(v(p), v([(p[0] + q[0]) / 2, Math.min(p[1], q[1]) - sag, (p[2] + q[2]) / 2]), v(q));
      part(g, new THREE.TubeGeometry(cv, 10, 0.07, 5), WHITE); for (let i = 1; i < 6; i++) { const o = cv.getPoint(i / 6); bead(o.x, o.y - 0.25, o.z, 0.3, BULB[i % 3]); }
    }
  }
}

// 383 (381 남은 문제): a halo depth-tested as if 0.5 x its size nearer the camera (at most half the way there): the thing it is on
// cannot cut it, from any side; what stands well in front of it still hides it. The same fade as props.js halo (0.75 x uNight)
const pull = sh => {
  sh.uniforms.uNight = nightGlow; sh.fragmentShader = 'uniform float uNight;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a *= 0.75 * uNight;\n#include <opaque_fragment>');
  sh.vertexShader = sh.vertexShader.replace('gl_Position = projectionMatrix * mvPosition;', `gl_Position = projectionMatrix * mvPosition;
  { vec4 q = projectionMatrix * vec4(mvPosition.xy, min(mvPosition.z + 0.5 * scale.x, 0.5 * mvPosition.z), 1.0); gl_Position.z = q.z / q.w * gl_Position.w; }`);
};
function pulled(g) {
  const by = {};
  g.traverse(o => { if (!o.isSprite) return; const m = o.material;
    o.material = by[o.userData.glow] ??= (g.userData.own.push(Object.assign(new THREE.SpriteMaterial({ map: m.map, color: m.color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), { onBeforeCompile: pull })), g.userData.own.at(-1)); });
  return g;
}

// stage 1's building sites (winter.js works: a scaffold, a cloth mound, toy blocks), where stage 2's parts will stand: na the big
// cloud behind, nb the second mushroom, nc the A-frame's feet and the axle
const SITE = { na: [[-8, 0.6, -5.2], [6.5, 0.6, -4.8], [9.5, 0.6, 6.2]], nb: [[-10.8, 0.6, -5], [13, 0.6, -4.5], [-14.5, 0.6, 6.5]], nc: [[8.6, 0.6, -3.6], [-8.6, 0.6, -3.5], [-1.2, 0.6, -2.5]] };
const PL = { na: ['#ece8f8', '#d5cdee'], nb: ['#e6f3da', '#cbe2bd'], nc: ['#fbf3e2', '#e6d9bd'] };
export const landmark = (id, stage = 3) => pulled(build({ na, nb, nc }, id, stage, PL[id], SITE[id]));
