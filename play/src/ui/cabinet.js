// 진열장: a 3D cabinet per habitat, one shelf per species, one spot per variant (codex order). A variant in the codex
// stands there as its figure, in the colour picked for it (tap it: the colours seen so far); one not found yet is a
// faint silhouette. A full shelf gets gold trim and sparkles; a full cabinet a star on top. Figures sway slowly.
// The cabinet fits the screen's width; a shelf with more figures than fit slides sideways on its own (drag along it),
// its overflowing end faded. Drag up and down for more shelves. Its own small renderer, running only while open (the
// habitat pauses meanwhile); three.js frustum culling skips figures off screen, clipping cuts any past the side boards.
// 215 (?g190): a tab per series (data-tab="ser:m1"): its 12 cells three to a shelf in the series' order, then a shelf for the
// secret (as it came, its accessory on) and, once all 12 are in, the prize 「초원 시리즈 진열장」 standing beside it.
import { $t } from '../i18n/i18n.js';
import * as THREE from 'three';
import * as G from '../game/game.js';
import { HABITATS, S186, G190 } from '../game/data.js';
// <sec263>
import { SEC263 } from '../game/data.js'; // 263 B · 267 B the series secret (trial flag)
let spot = null, dot = null; // the light over the series secret (made once, at 0 when unused: no shader recompiles, 263 B review); the gold dot where it will stand (밤에 보기, 12/12 and none yet)
// </sec263>
import { SERIES, have as serHave } from '../game/series.js';
import { codexCells, colorsOf, displayColor, variantsOf, key, lookName } from '../game/rules.js';
import { studio, nightLights } from './thumbs.js';
import { makeFigure, loadModel, loadAcc } from '../animals/figure.js';
import { propFirst } from '../habitat/neartap.js'; // 513
import { toyMat, roundedBox } from '../habitat/toyKit.js';
import { DEBUG, calm } from '../config.js';

const el = document.getElementById('cab');
const SX = 1.5, SY = 1.9, FIT = 1.1, COLS = 3.5; // spot width, shelf height, a figure's box, spots across the screen
const W = COLS * SX + 0.5, EDGE = W / 2 + 0.25; // the cabinet's inside width; its outer edge (side boards) = the screen's edges
const silMat = new THREE.MeshBasicMaterial({ color: '#cdb895', transparent: true, opacity: 0.45, depthWrite: false });
const wood = toyMat('#a8703f', { roughness: 0.55 }), panel = toyMat('#f6e2c2', { roughness: 0.85 }), gold = toyMat('#f5c542', { roughness: 0.22, metalness: 0.9 });
const swatch = c => c.second ?? Object.values(c).find(v => typeof v === 'string' && v[0] === '#') ?? '#ccc';
const sparkTex = (() => { const cv = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), g = cv.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,250,220,1)'); gr.addColorStop(0.25, 'rgba(255,225,120,.8)'); gr.addColorStop(1, 'rgba(255,210,80,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); g.fillStyle = '#fffbe8'; g.fillRect(30, 4, 4, 56); g.fillRect(4, 30, 56, 4); return new THREE.CanvasTexture(cv); })();
// the fade over a shelf's end that has more figures past it: the back panel's colour, solid at the side board, clear inward
const fadeMat = Object.assign(panel.clone(), { transparent: true, depthWrite: false, opacity: 0.92, alphaMap: (() => {
  const cv = Object.assign(document.createElement('canvas'), { width: 64, height: 1 }), g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 64, 0);
  gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, 64, 1); return new THREE.CanvasTexture(cv); })() });
const fadeGeo = new THREE.PlaneGeometry(0.75, SY - 0.14);
// figures are cut at the side boards' insides (only here: the habitat's renderer leaves local clipping off)
const clip = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), W / 2), new THREE.Plane(new THREE.Vector3(1, 0, 0), W / 2)];

let night = false; // 21-1 밤에 보기: this screen only, off each time it opens
let st = null, tab = HABITATS[0].id, hab = null, live = false, sel = null, built = '', figs = [], fx = [], star = null, bounds = null, shelves = [], topOf = null;
const offs = {}; // how far each shelf is slid (tab + row), kept while the game runs
const serOf = () => tab.startsWith('ser:') ? SERIES.find(s => s.id === tab.slice(4)) : null; // 215
const cellsNow = () => { const s = serOf(); if (!s) return codexCells(tab, G.S); const all = HABITATS.flatMap(h => codexCells(h.id, G.S)); return s.cells.map(k => all.find(c => c.key === k)).filter(Boolean); };
const cellsOf1 = x => HABITATS.flatMap(h => codexCells(h.id, G.S)).find(c => c.key === key(x.species, x.variant)); // 215: the secret's codex cell
const sig = () => { const s = serOf(), M = s && G.S.ser?.[s.id]; return JSON.stringify([tab, cellsNow().map(c => G.S.codex[c.key] ? (displayColor(G.S, c.key) ?? 1) + (G.S.codex[c.key].adult == null ? 'b' : '') : 0), M ? [M.sec ? M.sec.species + M.sec.variant + M.sec.acc : 0, !!M.got] : 0]); };

export function openCabinet(habId, api) {
  tab = habId || tab; hab = api; sel = null; el.hidden = false; hab?.setActive(false);
  el.innerHTML = $t('<div class="chead"><b>진열장</b><span id="cabn"></span><button class="back" data-night>밤에 보기</button><button class="back" data-close>닫기</button></div>\n<div class="ctabs">{0}</div>\n<div class="cview" id="cview">{1}</div><div class="cchips" id="cchips"><p>피규어를 누르면 본 색 중에서 고를 수 있어요</p></div>', HABITATS.map(h => `<button data-tab="${h.id}"${h.id === tab ? ' class="on"' : ''}${G.S.unlocked.includes(h.id) || codexCells(h.id).some(c => G.S.codex[c.key]) ? '' : ' disabled'}>${h.name}</button>`).join('') + (G190 && G.S.ser ? SERIES.map(s => `<button data-tab="ser:${s.id}"${'ser:' + s.id === tab ? ' class="on"' : ''}>${$t('시리즈')}</button>`).join('') : ''), DEBUG ? '<p class="cfps" id="cfps"></p>' : '');
  if (!st) setup();
  night = false; setNight();
  el.querySelector('#cview').prepend(st.R.domElement);
  resize(); built = ''; topOf = null; build();
  if (!live) { live = true; st.last = performance.now(); requestAnimationFrame(frame); }
}
function close() { el.hidden = true; live = false; hab?.setActive(true); }

function setNight() {
  nightLights(st.S, night); st.R.setClearColor(night ? '#262d4a' : '#e9d2ae', 1);
  st.hemi.color.set(night ? '#8e9ad0' : '#fff6e8'); st.hemi.groundColor.set(night ? '#3a3550' : '#b48a5c'); st.hemi.intensity = night ? 0.35 : 0.6; silMat.color.set(night ? '#69709a' : '#cdb895');
  const b = el.querySelector('[data-night]'); if (b) b.textContent = night ? $t('낮에 보기') : $t('밤에 보기');
}
function setup() {
  const S = studio(), { R, scene } = S; R.setClearColor('#e9d2ae', 1);
  R.localClippingEnabled = true;
  const hemi = new THREE.HemisphereLight('#fff6e8', '#b48a5c', 0.6); scene.add(hemi);
  const cam = new THREE.PerspectiveCamera(35, 1, 0.1, 200), root = new THREE.Group(); scene.add(root);
  st = { S, R, scene, cam, root, hemi, last: 0, fN: 0, fT: 0 };
  // <sec263>
  if (SEC263) { spot = new THREE.SpotLight('#ffe2a0', 0, 0, 0.42, 0.7, 1); scene.add(spot, spot.target); } // its own scene: lives as long as the page, as hemi
  // </sec263>
  // drag sideways = slide the shelf under the finger, up and down = more shelves; a tap picks a figure
  let down = null; const cv = R.domElement; cv.style.touchAction = 'none';
  cv.addEventListener('pointerdown', e => { const s = shelfAt(e); down = { x: e.clientX, y: e.clientY, cy: cam.position.y, s, off: s?.g.position.x, moved: false }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; if (Math.hypot(dx, dy) > 6) down.moved = true;
    const k = 2 * (cam.position.z - 0.1) * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) / cv.clientHeight; // world units per pixel at the figures
    if (down.s) slide(down.s, down.off + dx * k);
    look(down.cy + dy * k);
  });
  cv.addEventListener('pointerup', e => { if (down && !down.moved) tap(e); down = null; });
}
function look(y) { // keep the view on the cabinet (it is as wide as the screen: only up and down)
  if (!bounds) return;
  const b = bounds, cam = st.cam, hh = cam.position.z * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  cam.position.set(0, b.top - b.bot <= 2 * hh ? (b.top + b.bot) / 2 : THREE.MathUtils.clamp(y, b.bot + hh, b.top - hh), cam.position.z);
  cam.lookAt(0, cam.position.y, 0);
}
// a shelf's figures slide between its first and its last at the inside edges; a fade shows at an end with more past it
function slide(s, x) {
  s.g.position.x = offs[s.key] = THREE.MathUtils.clamp(x, s.min, 0);
  s.fades[0].visible = s.g.position.x < -0.01; s.fades[1].visible = s.g.position.x > s.min + 0.01;
}
function resize() {
  const v = el.querySelector('#cview'), w = v.clientWidth, h = v.clientHeight;
  st.R.setPixelRatio(Math.min(devicePixelRatio, 2)); st.R.setSize(w, h); st.cam.aspect = w / h; st.cam.updateProjectionMatrix();
  st.cam.position.z = 0.9 + EDGE / Math.tan(THREE.MathUtils.degToRad(st.cam.fov / 2)) / st.cam.aspect; // the side boards' fronts at the screen's edges
}

let own = []; const ours = x => (own.push(x), x); // 195 B-10b M1: what build() makes for itself (geometries, plaques' textures and materials, sparkles' material), gone at the next build; shared materials stay
const box = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(ours(roundedBox(w, h, d, Math.min(0.06, h / 2.2), 2)), mat); m.position.set(x, y, z); return m; };
// a variant registered but never seen grown up stands as its baby (a little smaller)
function figure(c, sil, acc = null) { // acc: 215 the series' secret, as it came
  const baby = !sil && !acc && G.S.codex[c.key]?.adult == null;
  const f = makeFigure(c.species.id, sil ? variantsOf(c.species)[0].id : c.variant.id, baby ? 'baby' : 'adult', acc || null, sil ? null : displayColor(G.S, c.key)).obj; // a silhouette: the species' plain shape
  f.traverse(o => { if (sil && o.isMesh) { o.material = silMat; o.children.length = 0; } if (o.material) for (const m of [o.material].flat()) m.clippingPlanes = clip; });
  const b = new THREE.Box3().setFromObject(f), s = b.getSize(new THREE.Vector3()), k = FIT / Math.max(s.y, s.x * 0.72, s.z) * (baby ? 0.8 : 1);
  const g = new THREE.Group(); f.scale.setScalar(k); f.position.y = -b.min.y * k; g.add(f); return g;
}
async function build() {
  const want = sig(); if (want === built) return; built = want;
  const ser = serOf(), M = ser && G.S.ser?.[ser.id], cells = cellsNow(); let sec = null;
  // <sec263> 263 B: the series' secret, in the middle of the fifth shelf
  if (SEC263 && M?.sec) sec = cellsOf1(M.sec) ?? null;
  // </sec263>
  const sps = [...new Set([...cells, ...sec ? [sec] : []].map(c => c.species))];
  const prize = M?.got ? await import('../habitat/meadow/props.js').then(m => m.decorModel, () => null) : null; // 215: shared materials (props.js dm), its own geometries
  if (!await Promise.all([...sps.map(s => loadModel(s.model)), M?.sec?.acc && loadAcc(M.sec.acc)]).then(() => true, () => false)) { if (built === want) built = ''; return; } // 168: offline, a model never fetched: no shelves yet, the next open or change tries again
  if (want !== sig()) return;
  st.root.traverse(o => { o.skeleton?.dispose(); if (o.isPoints) o.geometry.dispose(); }); /* a legendary's sparkles (figure.js effect): its own geometry, a shared material */ for (const x of own) x.dispose(); own = []; // 195 B-10b M1 (was clear() alone: ~470 KB a build)
  st.root.clear(); figs = []; fx = []; star = null; shelves = [];
  // <sec263>
  if (spot) spot.intensity = 0; dot = null;
  // </sec263>
  const groups = ser ? [0, 1, 2, 3].map(r => cells.slice(r * 3, r * 3 + 3)).concat(M?.got || sec ? [[]] : []) : sps.map(sp => cells.filter(c => c.species === sp)); // 215: a series three to a shelf; 263 A: no secret shelf, a fifth shelf only for the prize
  const rows = groups.length;
  const top = rows * SY, all = cells.every(c => G.S.codex[c.key]);
  st.root.add(box(W + 0.5, top + 0.5, 0.2, panel, 0, top / 2 - 0.1, -0.85), box(0.25, top + 0.5, 1.8, wood, -W / 2 - 0.12, top / 2 - 0.1, 0),
    box(0.25, top + 0.5, 1.8, wood, W / 2 + 0.12, top / 2 - 0.1, 0), box(W + 0.8, 0.3, 1.9, wood, 0, top + 0.1, 0));
  groups.forEach((mine, row) => {
    const y = (rows - 1 - row) * SY, secRow = ser && row === 4, full = secRow ? !!sec : mine.every(c => G.S.codex[c.key]), sp = mine[0]?.species;
    st.root.add(box(W, 0.14, 1.7, wood, 0, y - 0.07, 0), box(W, 0.1, 0.08, full ? gold : wood, 0, y - 0.07, 0.86));
    if (!ser || row === 0) st.root.add(plaque(!ser ? `${sp.name} ${mine.filter(c => G.S.codex[c.key]).length}/${mine.length}` : row ? '' : $t('{0} {1}/{2}', ser.name, serHave(G.S, ser), ser.cells.length), -W / 2 + 0.9, y - 0.07, 0.92, ser && !secRow ? !!M?.got : full));
    const g = new THREE.Group(); st.root.add(g);
    mine.forEach((c, i) => {
      const got = secRow || !!G.S.codex[c.key], f = figure(c, !got, secRow && M.sec.acc), x = -W / 2 + 0.25 + SX * (i + 0.5);
      f.position.set(x, y, 0.1); f.userData = { c, got, ph: row * 1.7 + i * 0.9 }; g.add(f); figs.push(f);
    });
    const fades = [1, -1].map(s => { const m = new THREE.Mesh(fadeGeo, fadeMat); m.scale.x = s; m.position.set(-s * (W / 2 - 0.375), y + (SY - 0.14) / 2, 0.88); st.root.add(m); return m; });
    const s = { g, fades, y, min: Math.min(0, W - 0.5 - mine.length * SX), key: tab + row }; shelves.push(s); slide(s, offs[s.key] ?? 0);
    if (secRow && prize) { const p = prize(ser.prize); p.traverse(o => { if (o.isMesh) own.push(o.geometry); }); p.scale.setScalar(1.05); p.position.set(W / 2 - (sec ? 0.8 : 1.1), y, -0.2); p.rotation.y = -0.35; st.root.add(p); } // 215: the prize, on the secret's shelf
    // <sec263> 263 B: the secret at x = 0 under its light: the spot, a gold disc at its feet, a faint beam (no shadows); all 12 and no secret
    // yet: one small gold dot in the empty middle, blinking by night only (frame)
    if (SEC263 && secRow && sec) {
      const f = figure(sec, false); f.position.set(0, y, 0.1); f.userData = { c: sec, got: true, ph: 0, yaw: sec.variant.windup ? 0.6 : undefined }; g.add(f); figs.push(f); // 282 A · 284: the 태엽 속 시크릿 from its side-back 3/4 (the works face on), as nest.js
      spot.intensity = 9; spot.position.set(0, y + SY - 0.25, 0.7); spot.target.position.set(0, y, 0.1); spot.target.updateMatrixWorld();
      const glow = o => ours(new THREE.MeshBasicMaterial({ color: '#ffcf5a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, ...o }));
      const disc = new THREE.Mesh(ours(new THREE.CircleGeometry(0.62, 40)), glow({ opacity: 0.45 })); disc.rotation.x = -Math.PI / 2; disc.position.set(0, y + 0.006, 0.1);
      const beam = new THREE.Mesh(ours(new THREE.ConeGeometry(0.62, SY - 0.3, 32, 1, true)), glow({ opacity: 0.09, side: THREE.DoubleSide })); beam.position.set(0, y + (SY - 0.3) / 2, 0.1);
      st.root.add(disc, beam);
    } else if (SEC263 && secRow && M?.got) {
      dot = new THREE.Mesh(ours(new THREE.SphereGeometry(0.045, 12, 8)), ours(new THREE.MeshBasicMaterial({ color: '#ffd24a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
      dot.position.set(0, y + 0.45, 0.1); dot.visible = night; st.root.add(dot);
    }
    // </sec263>
    if (full && !secRow) { // sparkles drifting up along the shelf
      const n = Math.round(W * 2.5), pos = new Float32Array(n * 3), pts = new THREE.Points(ours(new THREE.BufferGeometry()), ours(new THREE.PointsMaterial({ map: sparkTex, size: 0.32, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
      for (let i = 0; i < n; i++) pos.set([(Math.random() - 0.5) * W, y + Math.random() * SY * 0.8, 0.3 + Math.random() * 0.6], i * 3);
      pts.geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pts.userData = { y, seed: row }; st.root.add(pts); fx.push(pts);
    }
  });
  if (all) { // the whole habitat: a gold star on top
    const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.28 : 0.62, a = Math.PI / 2 + i * Math.PI / 5; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    star = new THREE.Mesh(ours(new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }).center()), gold);
    star.position.set(0, top + 0.95, 0.2); st.root.add(star);
  }
  bounds = { top: top + (all ? 1.7 : 0.6), bot: -0.6 };
  if (topOf !== tab) { topOf = tab; look(1e9); } // a new tab (or just opened): start at the top; a rebuild (colour picked) stays put
  const have = cells.filter(c => G.S.codex[c.key]).length; el.querySelector('#cabn').textContent = `${have}/${cells.length}`;
  if (sel) pick(figs.find(f => f.userData.c.key === sel)); // keep the colour chips after a rebuild
}
function plaque(text, x, y, z, full) {
  const cv = Object.assign(document.createElement('canvas'), { width: 256, height: 64 }), g = cv.getContext('2d');
  g.fillStyle = full ? '#f5c542' : '#fbf1e1'; g.beginPath(); g.roundRect(2, 2, 252, 60, 14); g.fill();
  g.fillStyle = '#5a3d24'; g.font = 'bold 34px system-ui, sans-serif'; const w = g.measureText(text).width; if (w > 236) g.font = `bold ${Math.floor(34 * 236 / w)}px system-ui, sans-serif`; // 215: a long name (a series') fits
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 34);
  const tex = ours(new THREE.CanvasTexture(cv)); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(ours(new THREE.PlaneGeometry(1.4, 0.35)), ours(new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }))); m.position.set(x, y, z); return m;
}

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), front = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.1), hitV = new THREE.Vector3();
function aim(e) { const r = st.R.domElement.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, st.cam); }
const shelfAt = e => { aim(e); return ray.ray.intersectPlane(front, hitV) && shelves.find(s => hitV.y >= s.y - 0.1 && hitV.y < s.y + SY - 0.1); };
function tap(e) {
  aim(e);
  const hit = propFirst(ray.intersectObjects(figs, true)); let o = hit?.object; while (o && !figs.includes(o)) o = o.parent; // 513: not an effect's Points (1 m threshold) or a glow
  pick(o);
}
function pick(f) {
  const bar = el.querySelector('#cchips');
  if (!f) { sel = null; bar.innerHTML = $t('<p>피규어를 누르면 본 색 중에서 고를 수 있어요</p>'); return; }
  const { c, got } = f.userData; sel = c.key;
  if (!got) { bar.innerHTML = $t('<p>아직 못 찾은 변종이에요</p>'); return; }
  const all = colorsOf(c.species.id, c.variant.id), seen = G.S.colors[c.key] || [], cur = displayColor(G.S, c.key);
  const held = G.S.animals.filter(a => a.hold && key(a.species, a.variant) === c.key).length, kid = G.S.codex[c.key].adult == null;
  bar.innerHTML = $t('<p><b>{0}</b> · 본 색 {1}/{2}{3}{4}</p><div>{5}</div>', lookName(c.species.id, c.variant.id, cur), seen.length, all.length, kid ? $t(' · 아직 유체 모습만 봤어요') : '', held ? (S186 ? $t(' · 크기 고정 {0}마리', held) : $t(' · 성장 멈춤 {0}마리', held)) : '', all.filter(x => seen.includes(x.id))
    .map(x => `<button data-c="${x.id}"${x.id === cur ? ' class="on"' : ''}><u style="background:${swatch(x)}"></u>${x.name}</button>`).join('') || $t('<small>색이 하나뿐인 변종이에요</small>'));
}

function frame(now) {
  if (!live) return; requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - st.last) / 1000), t = now / 1000, still = calm(); st.last = now; // 27-7d 움직임 줄이기: no sway, rising sparkles or turning star
  for (const f of figs) f.rotation.y = (f.userData.yaw ?? -Math.PI / 2 + 0.45) + (still ? 0 : Math.sin(t * 0.5 + f.userData.ph) * 0.35);
  if (!still) for (const p of fx) { const a = p.geometry.attributes.position; for (let i = 0; i < a.count; i++) { let y = a.getY(i) + dt * 0.25; if (y > p.userData.y + SY * 0.85) y = p.userData.y + 0.05; a.setY(i, y); } a.needsUpdate = true; p.material.opacity = 0.65 + 0.35 * Math.sin(t * 3 + p.userData.seed); }
  if (star && !still) star.rotation.y = t * 0.8;
  // <sec263>
  if (dot) { dot.visible = night; dot.material.opacity = still ? 0.9 : 0.25 + 0.75 * Math.max(0, Math.sin(t * 2.4)); } // 263 B
  // </sec263>
  st.R.render(st.scene, st.cam);
  st.fN++; st.fT += dt;
  if (DEBUG && st.fT >= 1) { el.querySelector('#cfps').textContent = $t('FPS {0} · 드로콜 {1} · 피규어 {2} · 실루엣 {3}', (st.fN / st.fT).toFixed(0), st.R.info.render.calls, figs.filter(f => f.userData.got).length, figs.filter(f => !f.userData.got).length); st.fN = st.fT = 0; }
}

el.addEventListener('click', e => {
  const b = e.target.closest('button'), d = b?.dataset; if (!b) return;
  if (d.close != null) close();
  else if (d.night != null) { night = !night; setNight(); }
  else if (d.tab) { tab = d.tab; sel = null; pick(null); el.querySelectorAll('.ctabs button').forEach(x => x.classList.toggle('on', x === b)); build(); }
  else if (d.c && sel && G.setDisplay(sel, d.c)) build();
});
addEventListener('resize', () => { if (!el.hidden && st) { resize(); look(st.cam.position.y); } });
G.on(() => { if (!el.hidden) build(); });
