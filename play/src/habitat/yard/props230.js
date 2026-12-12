// Light pools with no PointLight: a flat disc on the ground (a code-drawn radial fade, 'screen' blended so pools that
// overlap stay under white) plus the glowing parts (props.js lit: emissive x the night).
import * as THREE from 'three';
import { DECOR230, part, halo } from '../meadow/props.js';
import { lathe, roundedBox, merge, nightGlow } from '../toyKit.js';
import { X230, FEST } from '../../game/data.js';
import { S as GS } from '../../game/game.js'; // 248 C Q3: the 소원 쪽지 나무 counts the requests done
import { now, dayNo } from '../../game/clock.js';

// the light pool: one material per colour, the fade one shared canvas; dispose230p frees them (135 rule 5)
const own = {};
let fadeT = null;
const fade = () => fadeT ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const poolMat = c => own['pool' + c] ??= Object.assign(new THREE.MeshBasicMaterial({ color: c, map: fade(), transparent: true, depthWrite: false,
  blending: THREE.CustomBlending, blendSrc: THREE.OneMinusDstColorFactor, blendDst: THREE.OneFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
{ onBeforeCompile: sh => { sh.uniforms.uNight = nightGlow; sh.fragmentShader = 'uniform float uNight;\n' + sh.fragmentShader.replace('#include <opaque_fragment>',
  'gl_FragColor = vec4(outgoingLight * diffuseColor.a * 0.42 * uNight, 1.0);'); }, customProgramCacheKey: () => 'pool230' });
const discGeo = new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2);
function pool(g, c, r, x = 0, z = 0) { const m = new THREE.Mesh(discGeo, poolMat(c)); m.position.set(x, 0.03, z); m.scale.setScalar(r); m.renderOrder = 2; g.add(m); return m; }
export function dispose230p() { for (const m of Object.values(own)) m.dispose(); for (const k in own) delete own[k]; fadeT?.dispose(); fadeT = null; discGeo.dispose(); }

const WOOD = '#6b4a33', PAPER = ['#ff8a5c', '#ffd27a', '#ff6f61', '#ffe3a8'], INK = '#3d3a44', HANJI = '#f4ecd8', BRASS = '#c9a55a';
// 238 E-3 그림자 놀이 막: the shadow on the screen, a flat dark shape seen by night only (alpha x uNight); in own, so dispose230p frees it
const silMat = () => own.sil ??= Object.assign(new THREE.MeshBasicMaterial({ color: '#2a2530', transparent: true, depthWrite: false }),
  { onBeforeCompile: sh => { sh.uniforms.uNight = nightGlow; sh.fragmentShader = 'uniform float uNight;\n' + sh.fragmentShader.replace('#include <opaque_fragment>',
    'diffuseColor.a *= 0.8 * uNight;\n#include <opaque_fragment>'); }, customProgramCacheKey: () => 'sil230' });
// 248 C Q2: the screen's shadow, one of three a night (no save: the evening's date, so a night past midnight keeps its one). One mesh with
// one geometry built, the same material: no draw call or material more than the rabbit alone. Facing +x, about 0.6 wide
const shape = (f) => { const s = new THREE.Shape(); f(s); return new THREE.ShapeGeometry(s, 14); };
const oval = (x, y, rx, ry, a = 0) => shape(s => s.absellipse(x, y, rx, ry, 0, Math.PI * 2, false, a));
const tri = (...p) => shape(s => { s.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) s.lineTo(p[i], p[i + 1]); });
const SHADOWS = [
  () => [oval(0, 0, 0.2, 0.15), oval(0.2, 0.13, 0.1, 0.1), oval(0, 0, 0.035, 0.13, -0.25).translate(0.13, 0.3, 0), oval(0, 0, 0.035, 0.13, 0.15).translate(0.21, 0.3, 0), oval(-0.21, 0.02, 0.05, 0.05)], // rabbit
  () => [oval(0, 0, 0.22, 0.11), oval(0.24, 0.1, 0.08, 0.075), tri(0.28, 0.14, 0.42, 0.07, 0.28, 0.04), tri(0.18, 0.15, 0.2, 0.28, 0.25, 0.16), tri(0.25, 0.16, 0.29, 0.28, 0.31, 0.13),
    oval(-0.3, 0.07, 0.17, 0.07, -0.45), tri(0.12, -0.05, 0.16, -0.05, 0.15, -0.22, 0.11, -0.22), tri(-0.15, -0.05, -0.11, -0.05, -0.12, -0.22, -0.16, -0.22)], // fox
  () => [oval(0, 0, 0.16, 0.1, 0.2), oval(0.15, 0.1, 0.07, 0.07), tri(0.2, 0.13, 0.3, 0.09, 0.2, 0.07), oval(-0.04, 0.12, 0.15, 0.05, 0.6), tri(-0.12, 0.0, -0.32, 0.08, -0.3, -0.06),
    tri(0.0, -0.08, 0.02, -0.08, 0.03, -0.2, 0.01, -0.2), tri(0.06, -0.08, 0.08, -0.08, 0.09, -0.2, 0.07, -0.2)], // bird
];
export const shadowPick = t => dayNo(t - 12 * 36e5) % 3;
const shadowOf = () => { const q = SHADOWS[shadowPick(now())](), g = merge(q); for (const x of q) x.dispose(); return g; };
// 248 C Q3: notes on the 소원 쪽지 나무, one per story request done (small ones keep no count), at most 12
export const notesOf = S => Math.min(12, Object.keys(S?.req?.done ?? {}).length);
const cyl = (rt, rb, h, s = 12) => new THREE.CylinderGeometry(rt, rb, h, s);
const ball = (r, w = 12, h = 8) => new THREE.SphereGeometry(r, w, h);
// 236 b 석등: an eight-sided cylinder turned so a flat face looks down each axis (the 화창 faces), and the 지붕돌: a lathe pulled into an
// octagon whose eight corners line up with the 화사석's, the eaves lifting gently toward each corner (귀꽃 only as that lift)
const oct = q => q.rotateY(Math.PI / 8);
function roof8() {
  const q = lathe([[0, 1.34], [0.22, 1.34], [0.44, 1.36], [0.53, 1.39], [0.54, 1.42], [0.5, 1.45], [0.36, 1.5], [0.2, 1.56], [0.1, 1.6], [0, 1.61]], 64), p = q.attributes.position, P8 = Math.PI / 8;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z); if (r < 1e-6) continue;
    const u = (((Math.atan2(x, z) - P8) % (2 * P8)) + 2 * P8) % (2 * P8), d = Math.min(u, 2 * P8 - u), k = Math.cos(P8) / Math.cos(P8 - d), c = (1 - d / P8) ** 3, e = THREE.MathUtils.smoothstep(r, 0.3, 0.54);
    p.setXYZ(i, x * k, p.getY(i) + e * (0.008 + 0.045 * c), z * k); }
  q.computeVertexNormals(); return q;
}
// a round paper lantern hanging below its top (y 0 .. -0.3), dark caps top and bottom
const LANT = lathe([[0, -0.3], [0.08, -0.3], [0.14, -0.26], [0.17, -0.18], [0.17, -0.12], [0.14, -0.04], [0.08, 0], [0, 0]], 14);
function lantern(g, c, x, y, z, k = 1) {
  part(g, LANT, c, x, y - 0.03 * k, z, { lit: true }).scale.setScalar(k);
  for (const dy of [0, -0.33]) part(g, cyl(0.07, 0.07, 0.04, 10), '#3d3a44', x, y + dy * k, z).scale.setScalar(k);
}

const B = {
  // 등불 마을
  p032() { // 종이 등 줄: two posts, a sagging string, five lanterns, a pool under each
    const g = new THREE.Group(), X = 1.15, Y = 1.6, sag = 0.32, yAt = x => Y - sag * (1 - (x / X) ** 2);
    for (const x of [-X, X]) { part(g, cyl(0.2, 0.24, 0.08, 14), WOOD, x, 0.04, 0); part(g, cyl(0.045, 0.05, Y, 8), WOOD, x, Y / 2, 0); part(g, ball(0.06), WOOD, x, Y + 0.02, 0); }
    const pts = Array.from({ length: 13 }, (_, i) => { const x = -X + 2 * X * i / 12; return new THREE.Vector3(x, yAt(x), 0); });
    part(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.012, 5), '#3d3a44');
    [-0.7, -0.35, 0, 0.35, 0.7].forEach((x, i) => { lantern(g, PAPER[i % 4], x, yAt(x) - 0.03, 0, 0.85); pool(g, '#ffb070', 0.62, x, 0); halo(g, '#ffc88a', 0.7, x, yAt(x) - 0.2, 0); });
    return g;
  },
  p033() { // 야시장 좌판: a little stall, a striped awning, round goods, a lantern each end
    const g = new THREE.Group();
    part(g, roundedBox(1.3, 0.08, 0.7, 0.03), '#c98f55', 0, 0.72, 0);
    part(g, roundedBox(1.26, 0.5, 0.05, 0.02), '#c9503f', 0, 0.44, 0.32);
    for (const [x, z] of [[-0.58, 0.28], [0.58, 0.28], [-0.58, -0.28], [0.58, -0.28]]) part(g, cyl(0.035, 0.035, 0.7, 8), WOOD, x, 0.35, z);
    for (const x of [-0.6, 0.6]) part(g, cyl(0.035, 0.035, 1.6, 8), WOOD, x, 0.8, -0.3);
    for (let i = 0; i < 6; i++) part(g, roundedBox(0.23, 0.04, 0.82, 0.015), i % 2 ? '#fff1dc' : '#e2604c', -0.575 + i * 0.23, 1.52, 0.06, { rx: 0.32 });
    for (const [x, z, c] of [[-0.35, 0.05, '#f29a3a'], [-0.22, 0.12, '#f29a3a'], [-0.28, -0.05, '#f2b33a'], [0.1, 0.02, '#d8604c'], [0.22, 0.1, '#d8604c']]) part(g, ball(0.075, 10, 8), c, x, 0.83, z);
    for (const x of [0.42, 0.52]) part(g, cyl(0.06, 0.06, 0.16, 10), '#8fb8a8', x, 0.84, -0.05);
    for (const x of [-0.6, 0.6]) { lantern(g, '#ff7a4a', x, 1.34, 0.38, 0.7); pool(g, '#ffa060', 0.6, x, 0.45); halo(g, '#ffb07a', 0.6, x, 1.2, 0.38); }
    return g;
  },
  p035() { // 큰 북: a toy drum on three short feet, a stick leaning on it
    const g = new THREE.Group();
    part(g, lathe([[0, 0], [0.42, 0], [0.46, 0.1], [0.48, 0.3], [0.46, 0.5], [0.42, 0.6], [0, 0.6]], 20), '#d2483a', 0, 0.16, 0);
    for (const y of [0.17, 0.76]) part(g, new THREE.TorusGeometry(0.43, 0.035, 8, 28), '#f3e6c8', 0, y, 0, { rx: Math.PI / 2 });
    part(g, cyl(0.41, 0.41, 0.02, 24), '#f6ecd6', 0, 0.77, 0);
    for (let i = 0; i < 3; i++) { const a = i * 2.094; part(g, cyl(0.05, 0.06, 0.18, 8), WOOD, Math.cos(a) * 0.32, 0.09, Math.sin(a) * 0.32); }
    part(g, cyl(0.025, 0.025, 0.62, 8), '#e0b27a', 0.5, 0.45, 0.12, { rz: 0.35 }); part(g, ball(0.055), '#f3e6c8', 0.39, 0.74, 0.12);
    return g;
  },
  p037() { // 밟는 돌 등 (233 B): three natural flat stones, each its own lumpy outline and size, low and soft-edged, a small glowing
    // pebble tucked by each (the light), a pool each by night
    const g = new THREE.Group();
    [[-0.66, -0.06, 0.3, 0.22, 3, '#bdb6aa'], [0.02, 0.1, 0.24, 0.27, 11, '#c9c2b5'], [0.62, -0.08, 0.27, 0.19, 23, '#b3ada3']].forEach(([x, z, rx, rz, seed, c]) => {
      let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, ph = [rnd() * 6.28, rnd() * 6.28], sh = new THREE.Shape();
      for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2, k = 1 + 0.09 * Math.sin(2 * a + ph[0]) + 0.06 * Math.sin(3 * a + ph[1]) + 0.03 * Math.sin(5 * a + seed);
        i ? sh.lineTo(Math.cos(a) * rx * k, Math.sin(a) * rz * k) : sh.moveTo(Math.cos(a) * rx * k, Math.sin(a) * rz * k); }
      const h = 0.03 + 0.02 * rnd(), geo = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.04, bevelSegments: 3, curveSegments: 4 }).rotateX(-Math.PI / 2).translate(0, 0.035, 0);
      part(g, geo, c, x, 0, z, { ry: (rnd() - 0.5) * 0.8, mat: { roughness: 0.9 } });
      const px = x + (rnd() - 0.5) * rx, pz = z + rz * 1.15 + 0.07;
      part(g, ball(1, 12, 8), '#ffe3a0', px, 0.035, pz, { lit: true }).scale.set(0.07, 0.04, 0.055); pool(g, '#ffd08a', 0.55, x, z); });
    return g;
  },
  p038() { // 물고기 풍경: a post and arm, a fish on a string over three little chime tubes
    const g = new THREE.Group();
    part(g, cyl(0.16, 0.2, 0.06, 12), WOOD, 0, 0.03, 0); part(g, cyl(0.035, 0.04, 1.35, 8), WOOD, 0, 0.68, 0);
    part(g, roundedBox(0.5, 0.05, 0.05, 0.02), WOOD, 0.22, 1.33, 0);
    part(g, cyl(0.006, 0.006, 0.42, 4), '#3d3a44', 0.4, 1.1, 0);
    part(g, cyl(0.08, 0.08, 0.02, 12), '#c9b27a', 0.4, 1.06, 0);
    [[-0.05, 0.2], [0, 0.26], [0.05, 0.18]].forEach(([dx, h]) => part(g, cyl(0.014, 0.014, h, 8), '#d9c48a', 0.4 + dx, 1.05 - h / 2, 0.0, { mat: { metalness: 0.4, roughness: 0.35 } }));
    part(g, ball(1, 14, 10), '#4f8fd0', 0.4, 0.68, 0).scale.set(0.17, 0.09, 0.05);
    part(g, cyl(0.001, 0.09, 0.12, 3), '#4f8fd0', 0.6, 0.68, 0, { rz: Math.PI / 2 }).scale.set(1, 1, 0.35);
    part(g, ball(0.016, 6, 5), '#1b1b22', 0.28, 0.7, 0.04);
    return g;
  },
  p039(n = 3) { // 석등 (236 b, a Korean 팔각 석등; the 233 one read as the dropped P011 돌 등롱: a square slab and a square roof). Bottom to top, all
    // eight-sided: a low slab, the 하대석 (a down-turned lotus shown only as a soft round cushion), a slim 간주석, the 상대석 (an up-turned
    // round bowl), the 화사석 (eight faces, four 화창 open on the light), a broad 지붕돌 whose eight corners lift a little, a 보주 on a 보개.
    // No carved lines, no petals. n: how much is built (C4 3 stages: 1 the foot up to the 상대석, 2 + the 화사석 and its light, 3 + the roof and 보주)
    const g = new THREE.Group(), S = '#bab5ab', D = '#a39e95', R = '#8e8a84', P8 = Math.PI / 8;
    part(g, oct(cyl(0.4, 0.43, 0.1, 8)), D, 0, 0.05, 0);
    part(g, lathe([[0, 0.1], [0.37, 0.1], [0.38, 0.13], [0.34, 0.2], [0.24, 0.26], [0.13, 0.28], [0, 0.28]], 24), S);
    part(g, oct(cyl(0.07, 0.08, 0.58, 8)), S, 0, 0.56, 0);
    part(g, lathe([[0, 0.84], [0.09, 0.84], [0.2, 0.87], [0.29, 0.93], [0.32, 0.98], [0.31, 1.0], [0, 1.0]], 24), S);
    if (n >= 2) { const Rf = 0.2, H = 0.34, ap = Rf * Math.cos(P8), sd = 2 * Rf * Math.sin(P8), t = 0.035, y = 1.0 + H / 2;
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, sh = new THREE.Shape(); sh.moveTo(-sd / 2, -H / 2); sh.lineTo(sd / 2, -H / 2); sh.lineTo(sd / 2, H / 2); sh.lineTo(-sd / 2, H / 2); sh.lineTo(-sd / 2, -H / 2);
        if (i % 2 === 0) { const w = new THREE.Path(); w.moveTo(-0.045, -0.1); w.lineTo(-0.045, 0.1); w.lineTo(0.045, 0.1); w.lineTo(0.045, -0.1); w.lineTo(-0.045, -0.1); sh.holes.push(w); } // a 화창 on the four faces square to the axes
        part(g, new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }).translate(0, 0, -t), S, Math.sin(a) * ap, y, Math.cos(a) * ap, { ry: a }); }
      for (let i = 0; i < 8; i++) { const a = P8 + i * Math.PI / 4; part(g, cyl(0.022, 0.022, H, 8), S, Math.sin(a) * Rf, y, Math.cos(a) * Rf); } // the corner posts close the joints
      part(g, oct(cyl(0.15, 0.15, H - 0.02, 8)), '#ffd890', 0, y, 0, { lit: 1.69 }); // 238 B: the 화창 light x1.3, its halo a little wider (the glow that spills)
      pool(g, '#ffb070', 1.3 + 0.3 * (n - 2)); halo(g, '#ffc07a', 1.6 + 0.5 * (n - 2), 0, y, 0);
      halo(g, '#3c2a16', 3.4 + 0.8 * (n - 2), 0, y, 0); } // 239 A: a faint wide 후광 round the whole lantern, at night only (halo: x uNight, 0 by day); the 화창 stays at 1.69
    if (n >= 3) { part(g, roof8(), R);
      part(g, oct(cyl(0.08, 0.1, 0.05, 8)), R, 0, 1.635, 0); // 보개
      part(g, lathe([[0, 1.66], [0.07, 1.66], [0.09, 1.7], [0.07, 1.74], [0, 1.74]], 16), R); // a small round 보륜
      part(g, lathe([[0, 1.74], [0.05, 1.75], [0.075, 1.8], [0.06, 1.85], [0.025, 1.89], [0, 1.9]], 16), R); } // 보주: a bud, not a ball
    return g;
  },
  p040() { // 달 문: a pale plaster wall with a round hole to walk through, a slate cap; no posts, no painted pillars
    const g = new THREE.Group(), W = 2.4, H = 2.1, s = new THREE.Shape();
    s.moveTo(-W / 2, 0); s.lineTo(W / 2, 0); s.lineTo(W / 2, H); s.lineTo(-W / 2, H); s.lineTo(-W / 2, 0);
    const hole = new THREE.Path(); hole.absarc(0, 0.98, 0.8, 0, Math.PI * 2, true); s.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.26, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 3, curveSegments: 40 }).translate(0, 0, -0.13);
    part(g, geo, '#f2eadb');
    part(g, new THREE.TorusGeometry(0.8, 0.055, 8, 48), '#cfc3ae', 0, 0.98, 0).scale.set(1, 1, 3.2);
    part(g, roundedBox(2.62, 0.14, 0.5, 0.05), '#7c8a96', 0, H + 0.1, 0);
    part(g, roundedBox(2.56, 0.1, 0.44, 0.04), '#c9bfae', 0, 0.05, 0);
    return g;
  },
  p042() { // 알림 판: two posts, a board under a little roof, two notes pinned on it
    const g = new THREE.Group();
    for (const x of [-0.42, 0.42]) part(g, cyl(0.035, 0.04, 1.2, 8), WOOD, x, 0.6, 0);
    part(g, roundedBox(0.92, 0.62, 0.06, 0.03), '#c99a62', 0, 0.84, 0.02);
    part(g, roundedBox(1.04, 0.06, 0.22, 0.03), WOOD, 0, 1.2, 0.02);
    [[-0.2, 0.86, -0.08, '#fff6e0'], [0.18, 0.82, 0.1, '#dff0ff']].forEach(([x, y, r, c]) => { part(g, roundedBox(0.26, 0.32, 0.012, 0.005), c, x, y, 0.06, { rz: r }); part(g, ball(0.02, 8, 6), '#d8604c', x, y + 0.13, 0.07); });
    return g;
  },
  p043() { // 팽이 판: a shallow round tray, two striped spinning tops on it
    const g = new THREE.Group();
    part(g, lathe([[0, 0], [0.72, 0], [0.77, 0.04], [0.78, 0.13], [0.72, 0.14], [0.68, 0.07], [0, 0.06]], 32), '#d9a86a');
    part(g, cyl(0.68, 0.68, 0.01, 32), '#7fb0d8', 0, 0.065, 0);
    const top = lathe([[0, 0], [0.04, 0.02], [0.16, 0.1], [0.17, 0.13], [0.1, 0.2], [0.03, 0.22], [0.025, 0.31], [0, 0.31]], 18);
    [[-0.24, 0.05, 0, '#d8604c'], [0.26, -0.12, 0.25, '#4f7fc4']].forEach(([x, z, t, c]) => { part(g, top, c, x, 0.07, z, { rz: t }); part(g, new THREE.TorusGeometry(0.165, 0.018, 6, 20), '#fff1dc', x + Math.sin(-t) * 0.12, 0.07 + Math.cos(t) * 0.12, z, { rx: Math.PI / 2, ry: t }); });
    return g;
  },
  p045() { // 달 등: a person-tall round lamp resting in a ring on three legs, the night's main light
    const g = new THREE.Group();
    part(g, ball(0.62, 28, 20), '#fff0b8', 0, 1.06, 0, { lit: true });
    part(g, new THREE.TorusGeometry(0.46, 0.035, 8, 32), WOOD, 0, 0.6, 0, { rx: Math.PI / 2 });
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; part(g, cyl(0.035, 0.045, 0.66, 8), WOOD, Math.cos(a) * 0.5, 0.3, Math.sin(a) * 0.5, { rx: Math.sin(a) * 0.12, rz: -Math.cos(a) * 0.12 }); }
    pool(g, '#ffe0a0', 1.9); halo(g, '#fff0c0', 3.0, 0, 1.06, 0);
    return g;
  },
  // 238 E-3: the rest of 등불 마을 (A2 1-3), the theme's colours: 먹색 INK · 한지 HANJI · 붉은 갈색 · 쪽빛 · 놋쇠 BRASS · 종이 등 노랑
  p034() { // 그림자 놀이 막: a 먹색 frame on two feet, a 한지 screen, a paper lantern on a stand behind it. By night the screen glows and a
    // shadow shows on it (248 C Q2: rabbit · fox · bird, one a night, shadowOf) (a flat shape, night only: no shadow map on 「낮음」, expansion-230.md F6); by day a plain white screen
    const g = new THREE.Group(), W = 1.5, H = 1.0, Y = 1.0;
    for (const x of [-W / 2 - 0.06, W / 2 + 0.06]) { part(g, roundedBox(0.16, 0.09, 0.52, 0.035), INK, x, 0.045, 0); part(g, roundedBox(0.09, 1.7, 0.09, 0.03), INK, x, 0.85, 0); }
    part(g, roundedBox(W + 0.36, 0.1, 0.13, 0.04), INK, 0, 1.72, 0);
    part(g, roundedBox(W + 0.12, 0.07, 0.09, 0.03), INK, 0, Y - H / 2 - 0.035, 0);
    part(g, roundedBox(W, H, 0.03, 0.012), HANJI, 0, Y, 0, { lit: 0.55 });
    const m = new THREE.Mesh(shadowOf(), silMat()); m.position.set(-0.1, Y - 0.12, 0.022); m.renderOrder = 2; g.add(m);
    part(g, cyl(0.12, 0.14, 0.05, 10), INK, 0, 0.025, -0.45); part(g, cyl(0.025, 0.025, 0.95, 6), INK, 0, 0.5, -0.45);
    lantern(g, PAPER[1], 0, 1.04, -0.45, 0.8); pool(g, '#ffc07a', 0.9, 0, -0.2); halo(g, '#ffd08a', 1.5, 0, Y, -0.1);
    return g;
  },
  p036() { // 소원 쪽지 나무: a short round tree on a ring of stones, paper wish notes hanging under its edge on short strings
    // (A2 · 248 C Q3: one note per story request done, S.req.done, up to 12; counted when the tree is drawn)
    const g = new THREE.Group(), T = '#7a5236';
    let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; part(g, ball(1, 10, 6), i % 2 ? '#b3ada3' : '#c9c2b5', Math.cos(a) * 0.5, 0.04, Math.sin(a) * 0.5).scale.set(0.13, 0.08, 0.11); }
    part(g, cyl(0.12, 0.17, 1.2, 10), T, 0, 0.6, 0);
    for (const [x, y, z, r] of [[0, 1.85, 0, 0.62], [-0.45, 1.6, 0.1, 0.42], [0.42, 1.62, -0.12, 0.44], [0.1, 1.62, 0.42, 0.4], [-0.08, 1.64, -0.42, 0.4]]) part(g, ball(r, 16, 12), '#4f7a52', x, y, z);
    const NOTE = [HANJI, '#ffd27a', '#d98a6a', '#9fb4d6'];
    const n = Math.max(4, notesOf(GS)); // 254 B: at least 4 (the festival tree; the requests are not out yet, G190)
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + 0.3, r = 0.62 + rnd() * 0.1, x = Math.cos(a) * r, z = Math.sin(a) * r, y = 1.22 + rnd() * 0.12;
      part(g, cyl(0.004, 0.004, 0.14, 4), INK, x, y + 0.07, z);
      part(g, roundedBox(0.09, 0.2, 0.012, 0.006), NOTE[i % 4], x, y - 0.1, z, { ry: -a + Math.PI / 2, rz: (rnd() - 0.5) * 0.3 }); }
    return g;
  },
  p041() { // 귀뚜라미 집: a little round bamboo cage on a 먹색 foot, a cap and a carrying loop, one small cricket inside
    const g = new THREE.Group(), B = '#c9a86a';
    part(g, cyl(0.17, 0.19, 0.05, 16), INK, 0, 0.025, 0);
    part(g, cyl(0.16, 0.16, 0.02, 16), B, 0, 0.06, 0);
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; part(g, cyl(0.008, 0.008, 0.26, 4), B, Math.cos(a) * 0.15, 0.19, Math.sin(a) * 0.15); }
    part(g, new THREE.TorusGeometry(0.15, 0.012, 6, 24), B, 0, 0.19, 0, { rx: Math.PI / 2 });
    part(g, lathe([[0, 0.31], [0.17, 0.31], [0.16, 0.34], [0.1, 0.38], [0, 0.39]], 16), INK);
    part(g, new THREE.TorusGeometry(0.05, 0.01, 6, 14, Math.PI), INK, 0, 0.39, 0);
    part(g, ball(1, 10, 8), '#5a3e2a', 0.02, 0.1, 0).scale.set(0.05, 0.028, 0.026);
    for (const z of [-0.008, 0.008]) part(g, cyl(0.002, 0.002, 0.08, 3), '#3a2a1e', 0.09, 0.13, z, { rz: -1.0 });
    return g;
  },
  p044() { // 태엽 금붕어 대야: a low 놋쇠 basin of water, two toy goldfish in it, a wind-up key on the bigger one (no marbling: 0-4 #3)
    const g = new THREE.Group();
    part(g, lathe([[0, 0], [0.34, 0], [0.44, 0.06], [0.5, 0.2], [0.53, 0.24], [0.49, 0.25], [0.45, 0.2], [0.4, 0.08], [0, 0.06]], 32), BRASS, 0, 0, 0, { mat: { metalness: 0.35, roughness: 0.45 } });
    part(g, cyl(0.46, 0.46, 0.01, 32), '#7fb0d8', 0, 0.18, 0, { mat: { roughness: 0.15 } });
    [[-0.14, 0.06, 0.6, 1], [0.18, -0.08, -2.2, 0.8]].forEach(([x, z, ry, k]) => { const f = new THREE.Group(); f.position.set(x, 0.2, z); f.rotation.y = ry; f.scale.setScalar(k); g.add(f);
      part(f, ball(1, 14, 10), '#f07a3a', 0, 0, 0).scale.set(0.11, 0.06, 0.055);
      part(f, cyl(0.001, 0.06, 0.08, 3), '#f6a06a', -0.14, 0.005, 0, { rz: Math.PI / 2 }).scale.set(1, 1, 0.3);
      for (const z of [-0.035, 0.035]) part(f, ball(0.012, 6, 5), '#1b1b22', 0.075, 0.018, z);
      if (k === 1) { part(f, cyl(0.008, 0.008, 0.06, 5), BRASS, 0, 0.08, 0); part(f, new THREE.TorusGeometry(0.025, 0.008, 5, 12), BRASS, -0.022, 0.12, 0); part(f, new THREE.TorusGeometry(0.025, 0.008, 5, 12), BRASS, 0.022, 0.12, 0); } });
    return g;
  },
  // C4 축제 한정 소품 (mockup only: not in PROPS, the festival sheet shows them)
  p138() { // 등 단 전나무: three soft green tiers on a stub trunk, small paper lanterns hung round the tiers; no star, no balls, no garland (R15)
    const g = new THREE.Group();
    part(g, cyl(0.12, 0.15, 0.4, 10), WOOD, 0, 0.2, 0);
    [[0.78, 0.7, 0.3], [0.6, 0.62, 0.82], [0.4, 0.55, 1.28]].forEach(([r, h, y]) => part(g, lathe([[0, 0], [r * 0.92, 0], [r, 0.08], [r * 0.25, h * 0.92], [0, h]], 16), '#3f8a5a', 0, y, 0));
    [[0.7, 0.42, 0.3], [0.54, 0.95, 2.4], [0.36, 1.4, 4.3]].forEach(([r, y, a0], t) => { for (let i = 0; i < 5 - t; i++) { const a = a0 + i * 6.283 / (5 - t);
      lantern(g, PAPER[(i + t) % 4], Math.cos(a) * r, y, Math.sin(a) * r, 0.5); } });
    pool(g, '#ffb070', 1.2); halo(g, '#ffc88a', 1.6, 0, 1.0, 0);
    return g;
  },
  p140() { // 담요 바구니: a round woven-look basket (plain bands, no weave lines), a folded blanket spilling over one side
    const g = new THREE.Group();
    part(g, lathe([[0, 0], [0.42, 0], [0.48, 0.08], [0.5, 0.3], [0.52, 0.34], [0.46, 0.34], [0.44, 0.1], [0, 0.1]], 22), '#c89a62', 0, 0, 0);
    part(g, new THREE.TorusGeometry(0.5, 0.035, 8, 30), '#a87a48', 0, 0.34, 0, { rx: Math.PI / 2 });
    part(g, ball(0.44, 18, 10), '#d9665a', 0, 0.26, 0).scale.set(1, 0.32, 1);
    part(g, roundedBox(0.36, 0.06, 0.5, 0.03), '#d9665a', 0.5, 0.2, 0.05, { rz: -1.1 });
    part(g, roundedBox(0.36, 0.062, 0.12, 0.03), '#f3e6c8', 0.5, 0.2, 0.05, { rz: -1.1 });
    return g;
  },
  p141() { // 풍등 받침: a low wooden stand holding one paper sky lantern that stays put (lit by night); the festival's 풍등 rise from it
    const g = new THREE.Group();
    part(g, cyl(0.34, 0.38, 0.1, 16), WOOD, 0, 0.05, 0);
    for (let i = 0; i < 3; i++) { const a = i * 2.094; part(g, cyl(0.025, 0.025, 0.42, 6), WOOD, Math.cos(a) * 0.2, 0.3, Math.sin(a) * 0.2); }
    part(g, new THREE.TorusGeometry(0.2, 0.025, 6, 18), WOOD, 0, 0.5, 0, { rx: Math.PI / 2 });
    part(g, SKY, '#ffcf7a', 0, 0.52, 0, { lit: true });
    pool(g, '#ffc07a', 0.8); halo(g, '#ffd08a', 0.9, 0, 0.8, 0);
    return g;
  },
};
// a paper sky lantern: a box a little wider at the top, open at the foot (C4 the festival sky, p141)
const SKY = lathe([[0, 0], [0.13, 0], [0.17, 0.42], [0.15, 0.46], [0, 0.46]], 4).rotateY(Math.PI / 4);
export const B230 = B; // C4 fest230.js: the tower's stages (B.p039(n))
if (X230 || FEST) Object.assign(DECOR230, B);
