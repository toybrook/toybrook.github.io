// 357: 설원 랜드마크 3안 — 「아주 큰 장난감 플레이세트」. 360 (?y360, a trial): moved here from tools/landmark357.js; only
// habitat/yard360.js imports it and the build leaves it out (tools/build-web.mjs). The 348 E castles (tools/castle348.js, 9 x 6 m) read as props; these are the yard's middle-back building:
// 36 m wide (2/3 of the first snow board's 54 m), 35 m to the roof tip (the snow's tallest pine is 13.6 m), a 5 x 8.5 m gate
// (the polar bear is 4.2 m high). Made the way the decor props are (meadow/props.js part / halo / bake over toyKit.js
// shapes), in world metres: front to +z, x -18..18, z -7.4..11.9, y 0 = the ground under its front (the base goes 1.75 m down).
// Toy, not ice: matte vinyl masses, flush two-colour paint lines (dipped feet, snow-dipped roof tips, stripes), cross-slot
// screw recesses, a snowflake emblem as a sticker, a wind-up key (b), light-up plastic crystals in sockets (c).
//   landmark('a' | 'b' | 'c', stage = 3) → THREE.Group, dispose(group) frees it. 360 stages: 0 the base plate alone (the theme
//   picked, too few pieces yet), 1 | 2 lit by night at the gate lamp only, 3 every window, lamp and crystal (design 4.4)
import * as THREE from 'three';
import { part as part0, halo as halo0, bake } from '../meadow/props.js';
import { roundedBox, lathe, toyMat, nightGlow } from '../toyKit.js';
// 360 4.4: below stage 3 only the gate lamp ({ gate: 1 }) glows by night: the other lit parts plain vinyl, no halo, the glass not lit
let dim = false;
const part = (g, geo, col, x, y, z, o = {}) => part0(g, geo, col, x, y, z, dim && o.lit && !o.gate ? { ...o, lit: false } : o);
const halo = (g, col, s, x, y, z, gate) => { if (!dim || gate) halo0(g, col, s, x, y, z); };

export const GATE = { w: 5, h: 8.5 }; // m: straight sides 6, then a half circle (r 2.5)
export const GATE_X = { a: 0, b: -6, c: 0 }; // the gate's x on the model (the yard's back fence opens there)
export const NAME = { a: '눈꽃 왕관 궁전', b: '오로라 등대 오르골', c: '빙하 수정 성채' };
const PI = Math.PI, R = GATE.w / 2, SIDE = GATE.h - R, FLAT = { rx: PI / 2 }, WARM = '#ffd27a', GLOW = '#ffcf7a', GOLD = '#ffd76a', WHITE = '#ffffff';
const cyl = (r, h, n = 24, top = r) => new THREE.CylinderGeometry(top, r, h, n);
const ball = (r, n = 12) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7));
const ring = (r, t, n = 28) => new THREE.TorusGeometry(r, t, 6, n);
const box = (w, h, d, r = 0.3) => roundedBox(w, h, d, r, 1);
const facet = q => { q = q.toNonIndexed(); q.computeVertexNormals(); return q; }; // hard edges: a hex prism, a crystal
const hexCone = (r, h) => facet(new THREE.ConeGeometry(r, h, 6));
// a flat outline pushed through d with rounded edges (the outline keeps its size), centred on z
const ext = (shape, d, b = 0.2) => new THREE.ExtrudeGeometry(shape, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 12 }).translate(0, 0, b - d / 2);
const poly = pts => new THREE.Shape(pts.map(p => new THREE.Vector2(...p)));
function arch(w, h) { // a wall w x h with the gate cut out of its foot
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-R, 0); s.lineTo(-R, SIDE); s.absarc(0, SIDE, R, PI, 0, true); s.lineTo(R, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.closePath(); return s;
}
function door(w, h) { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, PI, false); s.closePath(); return s; } // an arched outline, its sill at y 0
// a bridge L long (along x) and w wide, its deck's ends at y 0: an arch under it, a hump over it
function bridge(L, w, hump = 0.3, t = 1.5) {
  const s = new THREE.Shape(); s.moveTo(-L / 2, -t); s.lineTo(-L / 2, 0); s.quadraticCurveTo(0, 2 * hump, L / 2, 0); s.lineTo(L / 2, -t); s.lineTo(L / 2 - 0.5, -t); s.quadraticCurveTo(0, -t + 1.2 * t, -L / 2 + 0.5, -t); s.closePath(); return ext(s, w, 0.15);
}
const CONE = [[0, 0], [0.93, 0], [1, 0.02], [0.96, 0.05], [0.52, 0.54], [0.16, 0.92], [0, 1]]; // a toy cone: round foot, blunt tip
const DROP = Array.from({ length: 11 }, (_, i) => [Math.cos(i / 20 * PI) ** 0.7, Math.sin(i / 20 * PI)]); // a gumdrop dome
const PEAK = [[1, 0], [0.97, 0.06], [0.9, 0.2], [0.78, 0.4], [0.62, 0.58], [0.45, 0.73], [0.28, 0.85], [0.12, 0.95], [0, 1]]; // a moulded toy mountain
// a profile turned round: from..to cuts a band out of it, pushed out by e (a flush second colour = a paint line)
const turn = (P, r, h, n = 24, from = 0, to = P.length, e = 0) => lathe(P.slice(from, to).map(([a, b]) => [a ? a * r + e : 0, b * h + (a ? 0 : e)]), n);
// clear plastic that glows from inside by night (as props.js glassLit; this module's own, freed in dispose)
const night = sh => { sh.uniforms.uNight = nightGlow; sh.fragmentShader = 'uniform float uNight;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= uNight;'); };
function glass(g, tint, glow, o) {
  const m = Object.assign(toyMat(tint, { transparent: true, opacity: 0.8, roughness: 0.16, emissive: glow, emissiveIntensity: 0.55, ...o, ...dim && { emissiveIntensity: 0 } }), { onBeforeCompile: night });
  g.userData.own.push(m); return m;
}
const PANE = new THREE.ShapeGeometry(door(1, 1.7), 5), FRAME = new THREE.ExtrudeGeometry(door(1.36, 2), { depth: 0.3, bevelEnabled: false, curveSegments: 6 }).translate(0, -0.15, -0.3);
const SCREW = cyl(0.5, 0.1, 14), SLOT = new THREE.BoxGeometry(0.72, 0.07, 0.15), MERL = box(1, 1, 1.5, 0.22);
const PENNANT = new THREE.ExtrudeGeometry(poly([[0, -0.6], [2, 0], [0, 0.6]]), { depth: 0.1, bevelEnabled: false }).translate(0.08, 0, -0.05);
// an arched window k m wide on a face turned a (0: the front), its sill at y: a raised frame, a pane lit by night
function win(g, x, y, z, a = 0, k = 1, trim = WHITE) {
  part(g, FRAME, trim, x, y, z, { ry: a }).scale.setScalar(k); part(g, PANE, WARM, x + 0.05 * Math.sin(a), y, z + 0.05 * Math.cos(a), { ry: a, lit: true }).scale.setScalar(k);
}
const rwin = (g, x, z, r, y, a, k, trim) => win(g, x + (r + 0.1) * Math.sin(a), y, z + (r + 0.1) * Math.cos(a), a, k, trim); // on a round tower of radius r
function screw(g, x, y, z, front) { // a screw recess with a cross slot: on a top, or on a front face
  const s = new THREE.Group(); s.position.set(x, y, z); if (front) s.rotation.x = PI / 2; g.add(s);
  part(s, SCREW, '#aebfd3'); part(s, SLOT, '#6f8199', 0, 0.03); part(s, SLOT, '#6f8199', 0, 0.03, 0, { ry: PI / 2 });
}
function emblem(g, x, y, z, r = 1.25, col = GOLD) { // the snowflake sticker
  part(g, cyl(r, 0.24, 24), col, x, y, z, FLAT); for (let i = 0; i < 3; i++) part(g, new THREE.BoxGeometry(r * 1.5, r * 0.16, 0.1), WHITE, x, y, z + 0.14, { rz: i * PI / 3 });
}
function flag(g, x, y, z, col, h = 3) {
  part(g, cyl(0.1, h, 6), WHITE, x, y + h / 2, z); part(g, ball(0.24, 8), GOLD, x, y + h + 0.1, z); part(g, PENNANT, col, x, y + h - 0.75, z).scale.setScalar(h / 3);
}
function post(g, x, y, z, col, glow = GLOW) { // a lamp post
  part(g, cyl(0.22, 2.6, 8, 0.14), col, x, y + 1.3, z); part(g, ball(0.5), WARM, x, y + 2.9, z, { lit: true }); if (glow) halo(g, glow, 6, x, y + 2.9, z);
}
// a round toy tower on y0: a flared foot dipped in a second colour (the paint line), a collar under its roof; → the collar's top
function drum(g, x, z, r, h, y0, col, dip, trim) {
  const at = y => r * (1 - 0.05 * (y - 1.6) / (h - 1.6)), hd = Math.max(2.6, h * 0.22);
  part(g, lathe([[r * 1.12, 0], [r * 1.12, 0.6], [r, 1.6], [r * 0.95, h]], 24), col, x, y0, z);
  part(g, lathe([[r * 1.12 + 0.04, 0], [r * 1.12 + 0.04, 0.6], [r + 0.04, 1.6], [at(hd) + 0.04, hd]], 24), dip, x, y0, z);
  part(g, cyl(r * 1.05, 0.8, 24), trim, x, y0 + h, z); return y0 + h + 0.4;
}
// a toy cone roof with its tip dipped in snow white and a gold ball on it; → the tip's y
function spire(g, x, y, z, r, h, col, tipCol = WHITE) {
  part(g, turn(CONE, r, h), col, x, y, z); part(g, turn(CONE, r, h, 24, 4, 7, 0.05), tipCol, x, y, z); part(g, ball(0.4, 10), GOLD, x, y + h + 0.2, z); return y + h;
}
function dome(g, x, y, z, r, h, col, tipCol = WHITE) { // a gumdrop dome, its top dipped the same way
  part(g, turn(DROP, r, h), col, x, y, z); part(g, turn(DROP, r, h, 24, 6, 11, 0.05), tipCol, x, y, z); part(g, ball(0.4, 10), GOLD, x, y + h + 0.25, z); return y + h;
}
function plate(g, top, step) { // the playset's base plate on a kerb step, a screw at each corner
  part(g, roundedBox(36, 2, 19.3, 0.6, 2), step, 0, -0.75, 2.25); part(g, roundedBox(34.6, 2, 18.4, 0.6, 2), top, 0, -0.4, 2.1);
  for (const s of [-1, 1]) for (const z of [-6, 10.3]) screw(g, s * 16.3, 0.62, z);
}

// A 눈꽃 왕관 궁전: symmetric — a frozen moat round a plinth, a curtain wall with a gatehouse, a two-storey keep, seven
// cone-roofed towers stepping up to the middle (19 / 22 / 28 / 35 m)
function a(g, st) {
  const SNOW = '#f1f6fb', STEP = '#d9e6f2', ICE = '#cfe6f5', DEEP = '#9cc8e8', MOAT = '#86c8ec', ROOF = '#5878c4', LILAC = '#d9d2f2', CORAL = '#ff8f8f', DOOR = '#3f5796';
  const P = 3.1, gl = { mat: { roughness: 0.22 } }; // P: the inner plinth's top (the gate's floor)
  const tower = (x, z, r, h, y0, roofH) => spire(g, x, drum(g, x, z, r, h, y0, ICE, DEEP, SNOW), z, r * 1.32, roofH, ROOF);
  plate(g, SNOW, STEP);
  part(g, box(32.6, 1.3, 13.2, 0.4), MOAT, 0, 1.25, -0.5, gl); part(g, box(33.6, 1.8, 0.9), SNOW, 0, 1.4, 6.1); // the moat (glossy), its front rim
  part(g, roundedBox(29, 1.7, 10.4, 0.5, 2), SNOW, 0, P - 0.85, -1.9); // the inner plinth
  for (let j = 1; j < 5; j++) { const h = 0.3 + 0.5 * j, d = (5 - j) * 0.5 + 0.6; part(g, box(10.4 - j * 0.7, h, d, 0.18), j % 2 ? SNOW : STEP, 0, 0.3 + h / 2, 5.95 + d / 2); } // the grand stairs
  part(g, bridge(4.2, 6.4, 0, 1.3), SNOW, 0, P, 4.6, { ry: PI / 2 }); // the bridge over the moat
  part(g, ext(arch(7.6, 12), 2.8), ICE, 0, P, 1.9); part(g, box(8.6, 1.2, 3.8, 0.45), ROOF, 0, P + 12.5, 1.9); // the gatehouse and its lid
  part(g, new THREE.ShapeGeometry(door(GATE.w, GATE.h), 8), DOOR, 0, P, 0.46); emblem(g, 0, P + 10.4, 3.32);
  part(g, ball(0.55), WARM, 0, P + 7.3, 1.9, { lit: true, gate: 1 }); halo(g, GLOW, 7, 0, P + 7.3, 2.4, 1);
  for (const s of [-1, 1]) {
    part(g, box(0.9, 1.8, 13.6), SNOW, s * 16.35, 1.4, -0.3); // the moat's side rim
    part(g, box(0.6, 1.1, 4.2, 0.25), SNOW, s * 3, P + 0.5, 4.6); for (const z of [2.7, 6.5]) part(g, ball(0.42, 10), GOLD, s * 3, P + 1.3, z); // the bridge's parapet
    const t = tower(s * 5.3, 2.3, 2.2, 13, P, 5.6); rwin(g, s * 5.3, 2.3, 2.2, P + 4.6, 0, 1.1); rwin(g, s * 5.3, 2.3, 2.15, P + 9.4, 0, 1.1); halo(g, GLOW, 5, s * 5.3, P + 10.4, 4.7); // a gate tower
    flag(g, s * 5.3, t + 0.4, 2.3, CORAL, 2.4); screw(g, s * 3.1, P + 11.2, 3.32, true);
    post(g, s * 6.6, 0.6, 7.6, SNOW); part(g, box(2.6, 0.7, 1.1, 0.25), CORAL, s * 12, 0.95, 8.4); // a lamp post, a bench (a seat)
  }
  if (st < 2) return;
  part(g, roundedBox(18, 9.5, 6.6, 0.6, 2), LILAC, 0, P + 4.75, -3.2); part(g, box(19, 1.2, 7.6, 0.5), ROOF, 0, P + 10.1, -3.2); // the keep's lower hall and its lid
  for (const s of [-1, 1]) {
    part(g, box(4.7, 6, 1.4), ICE, s * 9.05, P + 3, 1.7); part(g, box(4.74, 1.5, 1.46), DEEP, s * 9.05, P + 0.75, 1.7); // the curtain wall, its dipped foot
    for (const x of [7.75, 9.05, 10.35]) part(g, MERL, SNOW, s * x, P + 6.45, 1.7);
    for (const x of [8.3, 9.8]) win(g, s * x, P + 2.6, 2.5, 0, 0.75);
    tower(s * 13.3, 1.9, 2.7, 11.2, 1.9, 5.8); rwin(g, s * 13.3, 1.9, 2.75, 6.2, s * 0.3, 1.1); rwin(g, s * 13.3, 1.9, 2.65, 9.8, s * 0.3, 1.1); // a corner tower, its foot in the moat
    part(g, box(1.4, 6, 7), ICE, s * 13.6, P + 3, -1.9); for (const z of [-0.2, -1.9, -3.6]) part(g, MERL, SNOW, s * 13.6, P + 6.45, z, { ry: PI / 2 }); // the side wall
    win(g, s * 8.1, P + 7.1, 0.22, 0, 1); for (const z of [-1.6, -4.4]) win(g, s * 9.12, P + 6.6, z, s * PI / 2, 1.1);
  }
  if (st < 3) return;
  part(g, roundedBox(11.5, 6.5, 5.4, 0.6, 2), ICE, 0, P + 13.95, -3.4); part(g, box(12.5, 1.2, 6.4, 0.5), ROOF, 0, P + 17.8, -3.4); // the upper hall and its lid
  for (const x of [-3.4, 0, 3.4]) win(g, x, P + 12, -0.58, 0, 1.5); halo(g, GLOW, 8, 0, P + 13.4, -0.2);
  const top = tower(0, -3.4, 3, 5.6, P + 18.4, 7.8); for (const k of [-0.95, 0, 0.95]) rwin(g, 0, -3.4, 3, P + 20.2, k, 1.2); halo(g, GLOW, 8, 0, P + 21.4, -0.2); // the great tower
  flag(g, 0, top + 0.4, -3.4, CORAL, 3.4);
  for (const s of [-1, 1]) {
    const t = tower(s * 12, -4.9, 2.3, 18, P, 6.6); for (const y of [6, 11, 15]) rwin(g, s * 12, -4.9, 2.25, P + y, s * 0.4, 1.1); // a back tower
    halo(g, GLOW, 5, s * 13, P + 16, -2.5); flag(g, s * 12, t + 0.4, -4.9, CORAL, 2.8);
  }
}

// B 오로라 등대 오르골: asymmetric and round — oval music-box tiers with a pearl rim and a wind-up key, a striped lighthouse
// (a lit lantern room, a clock) over the gate, a little village, a domed hall, a bridge between two towers
function b(g, st) {
  const CREAM = '#fbf1dd', SAND = '#ecdfc6', TEAL = '#62c3bd', DTEAL = '#3f9fa3', CORAL = '#ff8f7a', BUTTER = '#ffd86b', PINK = '#f7b7c8', SNOW = '#f8fafc', DOOR = '#2f7f86';
  const T = 3.2, TX = -6, TZ = -3.2, H = 22, gl = { mat: { roughness: 0.25 } }; // T: the upper tier's top (the gate's floor); the lighthouse: its place, its wall's height
  const oval = (rx, rz, h, col, x, top, z) => part(g, cyl(1, h, 48), col, x, top - h / 2, z).scale.set(rx, 1, rz);
  const tower = (x, z, r, h, dip) => drum(g, x, z, r, h, T, CREAM, dip, SNOW);
  const sm = st === 1 && S1 === 'disc', cx = sm ? -6.4 : 0, sx = sm ? 0.56 : 1; // 367 ② (?y360s1=disc): stage 1's discs shrunk round the gate's side
  oval(18 * sx, 10, 2, SAND, cx, 0.25, 2); oval(17.3 * sx, 9.3, 2, CREAM, cx, 0.6, 2); for (const s of [-1, 1]) screw(g, cx + s * 15.8 * sx, 0.62, 2);
  oval(14.3 * sx, 6.6, 2.8, TEAL, cx, T, -0.6); oval(14.35 * sx, 6.65, 0.7, SNOW, cx, T + 0.02, -0.6); // the upper tier, a white stripe round its top
  for (let j = 1; j < 5; j++) { const h = 0.5 * j + 0.3; part(g, cyl(5.2 - j * 0.6, h, 32), j % 2 ? SNOW : PINK, TX, 0.6 + 0.5 * j - h / 2, 4.4); } // the round steps
  part(g, ext(arch(8, 11.5), 3.2, 0.3), CREAM, TX, T, 2.8); part(g, box(8.8, 1.3, 4, 0.5), CORAL, TX, T + 12, 2.8); // the gatehouse and its lid
  part(g, new THREE.ShapeGeometry(door(GATE.w, GATE.h), 8), DOOR, TX, T, 1.9); emblem(g, TX, T + 10.1, 4.42, 1.1, BUTTER);
  part(g, ball(0.55), WARM, TX, T + 7.3, 2.8, { lit: true, gate: 1 }); halo(g, GLOW, 7, TX, T + 7.3, 3.3, 1);
  for (const s of [-1, 1]) { part(g, ball(0.5, 10), BUTTER, TX + s * 3.6, T + 13, 2.8); screw(g, TX + s * 3.3, T + 10.6, 4.42, true); }
  tower(-12.2, -0.4, 2, 7, PINK); dome(g, -12.2, T + 7.4, -0.4, 2.5, 2.8, PINK); rwin(g, -12.2, -0.4, 2, T + 3.2, 0.25, 1.1); halo(g, GLOW, 5, -11.8, T + 4.2, 2); // the left turret
  if (!sm) part(g, cyl(4.8, 0.12, 40), PINK, 5.5, 0.66, 8.1).scale.z = 0.48; // the plaza's inlay
  for (const [x, z] of sm ? [[-0.6, 8]] : [[1.6, 10.6], [6.2, 10.2], [10.6, 8.6]]) post(g, x, 0.6, z, SNOW);
  for (const [x, z] of sm ? [[-12.3, 6.2]] : [[-12.3, 6.2], [12.3, 6]]) part(g, box(2.6, 0.7, 1.1, 0.25), CORAL, x, 0.95, z); // benches (seats)
  if (st < 2) return;
  const rt = y => 4.3 - 1.2 * (y - 2.2) / (H - 2.2); // the lighthouse's radius at y over the tier
  part(g, lathe([[4.8, 0], [4.8, 0.8], [4.3, 2.2], [3.1, H]], 32), CREAM, TX, T, TZ);
  for (const y of [4.4, 10.4, 17.6]) part(g, lathe([[rt(y) + 0.04, y], [rt(y + 3) + 0.04, y + 3]], 32), CORAL, TX, T, TZ); // its three painted stripes
  part(g, cyl(1.7, 0.3, 24), '#fff6d8', TX, T + 15.5, TZ + rt(15.5) + 0.05, { ...FLAT, lit: 0.9 }); part(g, ring(1.7, 0.24), GOLD, TX, T + 15.5, TZ + rt(15.5) + 0.15); // the clock
  part(g, new THREE.BoxGeometry(0.22, 1.3, 0.12), DTEAL, TX, T + 16.05, TZ + rt(15.5) + 0.26); part(g, new THREE.BoxGeometry(0.95, 0.22, 0.12), DTEAL, TX + 0.4, T + 15.5, TZ + rt(15.5) + 0.26);
  halo(g, GLOW, 7, TX, T + 15.5, TZ + rt(15.5) + 0.6);
  for (const k of [-0.6, 0.6]) rwin(g, TX, TZ, rt(8.5), T + 8, k, 1.2);
  part(g, cyl(3.9, 0.7, 28), CREAM, TX, T + H + 0.35, TZ); part(g, ring(3.75, 0.13), BUTTER, TX, T + H + 1.7, TZ, FLAT); // the gallery and its rail
  for (let i = 0; i < 10; i++) part(g, cyl(0.12, 1, 6), BUTTER, TX + 3.75 * Math.sin(i * PI / 5), T + H + 1.2, TZ + 3.75 * Math.cos(i * PI / 5));
  part(g, cyl(2.3, 3.4, 16), WHITE, TX, T + H + 2.4, TZ, { m: glass(g, '#fff1c8', '#ffd98a', { opacity: 0.6, emissiveIntensity: 1.3 }) }); // the lantern room
  part(g, ball(1, 14), WARM, TX, T + H + 2.4, TZ, { lit: true }); halo(g, GLOW, 16, TX, T + H + 2.4, TZ);
  part(g, cyl(2.75, 0.5, 24), CREAM, TX, T + H + 4.35, TZ); flag(g, TX, dome(g, TX, T + H + 4.6, TZ, 3.4, 4.4, CORAL) + 0.5, TZ, TEAL, 3);
  const house = (x, z, w, h, d, col, roof) => { part(g, box(w, h, d), col, x, T + h / 2, z); part(g, ext(poly([[-w / 2 - 0.3, 0], [w / 2 + 0.3, 0], [0, w * 0.55]]), d + 0.5, 0.15), roof, x, T + h - 0.1, z); win(g, x, T + h * 0.4, z + d / 2 + 0.1, 0, 0.75); };
  house(-0.4, 2.6, 2.8, 3.4, 2.4, PINK, CORAL); house(2.6, 3.4, 2.4, 2.6, 2.2, SNOW, TEAL); house(5.2, 2.9, 2.4, 4.2, 2.2, BUTTER, DTEAL); // the village
  if (st < 3) return;
  // the rampart: a low round wall on the tier's rim, open in front of the gate (a post at each end), a pearl every 10 degrees on it
  part(g, new THREE.LatheGeometry([[1, 0], [1, 1], [0.94, 1], [0.94, 0]].map(p => new THREE.Vector2(...p)), 44, -0.13, 2 * PI - 0.65), CREAM, 0, T, -0.6).scale.set(14.3, 1.1, 6.6);
  for (let i = 0; i < 32; i++) part(g, ball(0.36, 8), BUTTER, 13.87 * Math.sin(i * PI / 18), T + 1.3, -0.6 + 6.4 * Math.cos(i * PI / 18));
  for (const k of [-0.13, -0.78]) { const x = 13.87 * Math.sin(k), z = -0.6 + 6.4 * Math.cos(k); part(g, cyl(0.6, 1.8, 12), SNOW, x, T + 0.9, z); part(g, ball(0.5, 10), BUTTER, x, T + 2.1, z); }
  spire(g, 2.4, tower(2.4, -3.6, 2.1, 15, TEAL), -3.6, 2.8, 6, BUTTER); for (const y of [8.6, 12.4]) rwin(g, 2.4, -3.6, 2.05, T + y, 0, 1.1); halo(g, GLOW, 5, 2.4, T + 13.4, -1.2); // the middle tower
  part(g, bridge(6.2, 2.4, 0.35, 1.6), CREAM, -1.4, T + 10.6, -3.4); // the bridge from the lighthouse to it
  const y = tower(9.5, -1.2, 4.7, 7, TEAL); part(g, turn(DROP, 5.3, 6), DTEAL, 9.5, y, -1.2); part(g, turn(DROP, 5.3, 6, 24, 6, 11, 0.05), SNOW, 9.5, y, -1.2); // the domed hall
  for (const k of [-1.1, -0.55, 0, 0.55, 1.1]) rwin(g, 9.5, -1.2, 4.75, T + 2.4, k, 1.5); halo(g, GLOW, 8, 9.5, T + 3.8, 4);
  part(g, cyl(1.3, 1.8, 16), CREAM, 9.5, y + 6.5, -1.2); part(g, cyl(1.34, 0.9, 16), WARM, 9.5, y + 6.6, -1.2, { lit: true }); dome(g, 9.5, y + 7.4, -1.2, 1.7, 1.9, CORAL); halo(g, GLOW, 7, 9.5, y + 6.6, -1.2); // its cupola
  spire(g, 12.9, tower(12.9, -2.4, 1.6, 9.5, TEAL), -2.4, 2.1, 4, CORAL); rwin(g, 12.9, -2.4, 1.6, T + 5.4, 0.7, 0.9); // the turret on its side
  part(g, cyl(0.45, 3.4, 12), GOLD, 15.6, 1.9, -0.6, { rz: PI / 2, ...gl }); for (const s of [-1, 1]) part(g, ring(1.05, 0.34, 20), GOLD, 17.3, 1.9, -0.6 + s * 1.25, { ry: PI / 2, ...gl }); // the wind-up key
}

// C 빙하 수정 성채: a hex gate-keep and a low wall with hex bastions in front of three moulded mountains (rock, a snow paint
// line), nine light-up crystals in sockets on the peaks (35 m), a bridge between two peaks
function c(g, st) {
  const PLATE = '#e3eaf4', STEP = '#cfdaea', ROCK = '#93a8cb', ROCKD = '#7b92ba', SNOW = '#f6f9fd', WALL = '#e8eef7', BAND = '#c3d1e8', SLATE = '#5d6fa8', DOOR = '#3c4a7c', SEAT = '#ffb3c8', CORE = '#eafcff', ICEGLOW = '#9fe8ff';
  const AQUA = glass(g, '#8fe6f0', '#6fe8ff'), VIO = glass(g, '#bba8f7', '#b79cff'), ROSE = glass(g, '#ffb6dc', '#ff9fd0');
  const G = 2.2, HEX = { ry: PI / 6 }; // G: the gate's floor; HEX: a flat face to the front
  // a crystal: a tapering hex shaft and its point in clear plastic, a light rod inside, a socket collar round its foot
  const crystal = (x, y, z, r, h, tip, m, rz, glow) => {
    const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.z = rz; g.add(q);
    part(q, facet(cyl(r, h, 6, r * 0.82)), WHITE, 0, h / 2, 0, { m }); part(q, hexCone(r * 0.82, tip), WHITE, 0, h + tip / 2, 0, { m });
    part(q, cyl(r * 0.28, h * 0.92, 6), CORE, 0, h * 0.5, 0, { lit: true }); part(q, facet(cyl(r * 1.3, 0.9, 6)), SNOW, 0, 0.2, 0);
    if (glow) halo(g, ICEGLOW, glow, x - Math.sin(rz) * h * 0.6, y + h * 0.6, z + r);
  };
  const lampC = (x, z) => { part(g, cyl(0.22, 2.4, 6, 0.14), PLATE, x, 0.6 + 1.2, z); part(g, facet(new THREE.OctahedronGeometry(0.62)), CORE, x, 0.6 + 2.9, z, { lit: true }); halo(g, ICEGLOW, 6, x, 0.6 + 2.9, z); };
  plate(g, PLATE, STEP);
  part(g, roundedBox(12, 1.8, 6.4, 0.45, 2), WALL, 0, G - 0.9, 3.6); // the gate's podium
  for (let j = 1; j < 4; j++) { const h = 0.4 * j + 0.3, d = (4 - j) * 0.55 + 0.6; part(g, box(11 - j * 0.8, h, d, 0.18), j % 2 ? PLATE : STEP, 0, 0.3 + h / 2, 6.5 + d / 2); } // its steps
  part(g, ext(arch(9, 12.5), 4.4, 0.3), WALL, 0, G, 3.2); part(g, box(10, 1.2, 5.4, 0.45), SLATE, 0, G + 13.1, 3.2); // the gatehouse and its lid
  for (const x of [-3.75, -1.25, 1.25, 3.75]) part(g, MERL, SNOW, x, G + 14.15, 5);
  part(g, new THREE.ShapeGeometry(door(GATE.w, GATE.h), 8), DOOR, 0, G, 3.3); emblem(g, 0, G + 10.5, 5.42);
  part(g, ball(0.55), WARM, 0, G + 7.3, 3.2, { lit: true, gate: 1 }); halo(g, GLOW, 7, 0, G + 7.3, 3.7, 1);
  for (const s of [-1, 1]) { screw(g, s * 3.7, G + 11.4, 5.42, true); lampC(s * 6.8, 7.6); part(g, box(2.6, 0.7, 1.1, 0.25), SEAT, s * 12, 0.95, 8.4); } // benches (seats)
  if (st < 2) return;
  const mount = (x, z, r, h, kz) => { for (const [q, col] of [[turn(PEAK, r, h, 22), ROCK], [turn(PEAK, r, h, 22, 3, 9, 0.06), SNOW], [turn(PEAK, r, h, 22, 0, 3, 0.06), ROCKD]]) part(g, q, col, x, 0.6, z).scale.z = kz; };
  mount(3.5, -2.15, 9, 20, 0.58); mount(-10.2, -2, 7, 15, 0.62); mount(11.2, -1.6, 6.2, 12.5, 0.7);
  part(g, facet(cyl(4.2, 7, 6)), WALL, 0, G + 17.2, 1.9, HEX); part(g, facet(cyl(4.25, 1.5, 6)), BAND, 0, G + 14.5, 1.9, HEX); // the keep on the gatehouse, its dipped foot
  part(g, hexCone(4.9, 5), SLATE, 0, G + 23.2, 1.9, HEX); part(g, hexCone(1.96 + 0.06, 2.03), SNOW, 0, G + 24.72, 1.9, HEX); // its roof, the tip dipped in snow
  for (const k of [-1, 0, 1]) win(g, 3.74 * Math.sin(k * PI / 3), G + 15.8, 1.9 + 3.74 * Math.cos(k * PI / 3), k * PI / 3, 1.5); halo(g, GLOW, 8, 0, G + 17.2, 6);
  for (const s of [-1, 1]) {
    part(g, box(8.4, 5, 1.6), WALL, s * 8.3, 3.1, 4.2); part(g, box(8.44, 1.3, 1.66), BAND, s * 8.3, 1.25, 4.2); // the wall, its dipped foot
    for (const x of [5.2, 7.2, 9.2, 11.2]) part(g, MERL, SNOW, s * x, 6.05, 4.2);
    for (const x of [6, 8.2, 10.4]) win(g, s * x, 2.6, 5.1, 0, 0.75);
    part(g, facet(cyl(3, 8.4, 6)), WALL, s * 14.1, 4.8, 3.6, HEX); part(g, facet(cyl(3.05, 1.6, 6)), BAND, s * 14.1, 1.4, 3.6, HEX); // a bastion
    part(g, hexCone(3.5, 3.6), SLATE, s * 14.1, 10.8, 3.6, HEX); win(g, s * 14.1, 5, 3.6 + 2.7, 0, 1.1);
  }
  if (st < 3) return;
  crystal(3.6, 18.6, -3, 2.6, 11.4, 6, AQUA, -0.04, 14); crystal(-0.2, 15.2, -3.2, 1.7, 9.5, 4.2, VIO, 0.2, 9); crystal(7.2, 15.6, -2.8, 1.5, 8.4, 3.8, ROSE, -0.26, 8); // on the middle peak
  crystal(-10.4, 14.2, -2.2, 2, 8.6, 4.6, VIO, 0.05, 9); crystal(-13.2, 10.8, -1.6, 1.3, 6, 3.2, AQUA, 0.3); crystal(-7.8, 11.8, -1.8, 1.2, 5.6, 3, ROSE, -0.22); // on the left one
  crystal(11.4, 12, -1.8, 1.8, 7.6, 4.2, AQUA, -0.05); crystal(13.9, 9, -1.2, 1.2, 5.2, 2.8, VIO, -0.3); crystal(8.9, 9.8, -1.4, 1.1, 5, 2.6, ROSE, 0.22); // on the right one
  part(g, bridge(6, 2.2, 0.3, 1.5), WALL, -4.7, 10.6, -1.9); // the bridge between two peaks
  flag(g, 0, G + 25.9, 1.9, '#ff8f8f', 3);
}

// 367 ②: stage 1 is a building site — where the stage 2 parts will stand, a scaffold (yellow poles, wooden planks), a cloth over
// a mound tied with a rope, and a stack of toy blocks; each its y on that model's floor there. The other way (?y360s1=disc): B's
// discs shrunk instead (b above), no props
const S1 = null; // release build: no ?y360s1 (405 C)
const SITE = { a: [[10.2, 3.1, -3.4], [-10, 3.1, -3.2], [-12.6, 3.1, 0.6]], b: [[9.4, 3.2, -1.6], [2.4, 3.2, 2.2], [6, 3.2, 3.3]], c: [[11, 0.6, -1.2], [-10.4, 0.6, -1.6], [-14.2, 0.6, 5.6]] };
function works(g, site) {
  const [[sx, sy, sz], [cx, cy, cz], [kx, ky, kz]] = site, POLE = '#f2b83c', PLANK = '#c98d5a', CLOTH = '#79b4d6', ROPE = '#f4efe4';
  for (const x of [-2.4, 2.4]) for (const z of [-1.6, 1.6]) part(g, cyl(0.16, 8, 6), POLE, sx + x, sy + 4, sz + z); // the scaffold: four poles,
  for (const y of [3, 6.2]) { part(g, box(5.6, 0.36, 3.8, 0.12), PLANK, sx, sy + y, sz); for (const z of [-1.6, 1.6]) part(g, cyl(0.12, 4.8, 6), POLE, sx, sy + y + 0.9, sz + z, { rz: PI / 2 }); } // two decks and their rails
  part(g, cyl(0.12, 3.6, 6), POLE, sx - 2.4, sy + 1.6, sz + 1.6, { rz: 0.62 }); // a brace
  part(g, ball(1, 12), CLOTH, cx, cy, cz).scale.set(3.2, 2.6, 2.2); part(g, ring(1, 0.09, 24), ROPE, cx, cy + 1.25, cz, FLAT).scale.set(2.82, 1.92, 1); // the cloth, its rope
  for (const [x, y, z, col, a] of [[0, 0.8, 0, '#ff9b85', 0.1], [1.7, 0.8, 0.2, '#ffd86b', -0.2], [0.8, 2.4, 0.1, '#62c3bd', 0.35]]) part(g, box(1.6, 1.6, 1.6, 0.25), col, kx + x, ky + y, kz + z, { ry: a }); // the blocks
}
// 372: one theme's set of models (M: id → (g, stage)), its bare plate's colours (pl) and stage 1's building sites; ranch.js builds
// through this too, so its lights dim below stage 3 the same way (its part / halo are these)
export function build(M, id, stage, pl, site) {
  const g = new THREE.Group(); g.userData.own = []; dim = stage < 3;
  try { if (stage < 1) plate(g, ...pl); else M[id](g, stage); if (stage === 1 && S1 !== 'disc' && site) works(g, site); } finally { dim = false; }
  return bake(g);
}
export const landmark = (id, stage = 3) => build({ a, b, c }, id, stage, ['#f8fafc', '#d9e6f2'], SITE[id]);
// 372: the pieces ranch.js is made of (as the 369 mock-up took them from tools/landmark357.js)
export { part, halo, PI, FLAT, WARM, GLOW, GOLD, WHITE, cyl, ball, ring, box, ext, poly, arch, door, bridge, turn, DROP, win, rwin, screw, flag, post, drum, spire, dome, plate, facet, glass }; // 378: facet, glass (garden.js)
// the meshes' geometries and this module's own materials; the props' shared materials (props.js decorMats) stay the game's
export function dispose(g) {
  g.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); for (const m of g.userData.own) m.dispose(); g.removeFromParent();
}
