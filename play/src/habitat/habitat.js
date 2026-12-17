// Habitat viewer: renderer, camera, lights, the player's animals, taps, render loop. Only for watching: eggs and
// hatching live in the nest menu (ui/nest.js); a baby sent out from there drops in here (drop). Decor props the player
// placed (서식지 꾸미기) stand here too; decorate mode (ui/decor.js) moves one at a time (editProp).
// Knows no species: it loads the models of whoever lives in this habitat (data.js) and drives each with its
// model's behaviour (src/animals/<move>.js).
import { $t } from '../i18n/i18n.js';
import * as THREE from 'three';
import { OrbitControls } from '../../vendor/OrbitControls.js';
import { buildMeadow } from './meadow/index.js';
import { rectAt, strip, zoneSet, BOARD0, Z143, REVEAL, SPOTS, ART_SPOTS } from './zones.js';
import { mist } from './mist.js';
import { windTime, toyMat, snowNow } from './toyKit.js';
import { daylight, fireflies, hourNow } from './daylight.js';
import { butterflies } from './butterflies.js';
import { weather, weatherNow } from './weather.js';
import { glassLite, RIM, HAB89, WET127 } from '../animals/materials.js';
import { natureLayer, grassMask } from './nature.js';
import { free, gapTo, partAt } from '../animals/crowd.js';
import { stamps, bump } from './stamps.js';
import { linesLayer } from './lines.js';
import { glowLayer } from './glow.js';
import { loadModel, loadAcc } from '../animals/figure.js';
import { DROP, STAGE_NAME, dropFrom } from '../animals/growth.js';
import { SPECIES, MODELS, MYTHIC, PROPS, PAT, NATURE, BALANCE, SETS, SIZES, BRUSHES, SIZE, sizeF, paletteOf, sizable, YARD, S186, YD247 } from '../game/data.js';
import { SP, habitatOf, known, topAt, kindName, plan186, spotMode, onSpots, spotTakes, flips } from '../game/rules.js';
import { QUALITY, DEBUG, PREFS, calm } from '../config.js';
import { ambience, sfx, music, playing, hear, pet, lilies, buzz, touch } from '../ui/sound.js';
import { tracksOf, network, railEnds, joinTurn, newTrain, moveTo, stepTrain, boardAt, TILE, CARS } from './train.js';
import { trainModel, recolor, treeCover } from './meadow/props.js';
import { newPlay } from '../animals/play.js';
import { blobSlot, ROOM } from '../animals/walk.js';
import { landOf, tooSteep, standY, childAt } from './land.js';
import { mythLayer, guestLayer } from './myth.js';
import { boxGap, nearPick, offSpots, propFirst } from './neartap.js'; // 499 ③, 506
import { skyLayer } from './skyfx.js';
import { wildLayer } from './wildLayer.js';
import { strokeOn, scBlock } from '../game/scatter.js'; // 195 B-8 1-2 (?yard; the rest: the yard's build, habitat.fine = yard/fine.js)
import { colOf, trailsOf, WILD } from '../game/wild.js';
// <d348>
import { D348 } from '../game/data.js'; // 348 D (?d348) 꾸미기 대개편 틀 (a trial; the build cuts every <d348> block)
import { footOf as cellFoot, rectIn, rectHit, edgePts } from '../game/deco348.js'; // 508: as cellFoot (the 344 B footOf further down, a model's foot, hid it: foot348 and moveEdit's cells threw on every held prop since 0.88.1)
import { cells as cells348, batcher as batcher348 } from './deco348.js';
// </d348>
// <y360>
import { Y360 } from '../game/data.js'; // 360 (?y360) 나의 뜰 테마 랜드마크 (a trial; the build cuts every <y360> block)
import * as Y3H from './yard360.js';
// </y360>
const RV = Z143; // 129's 넓히는 순간 (the mist, the glide, the pop, the run in): its trial's and 143's

// scene of each habitat that is ready (HABITATS ready: true). 67-2: the meadow's comes with this file (the first egg's board);
// the others only when one is built (a new player never fetches them before the first egg; the held dino not at all)
const buildPond = () => import('./pond/index.js').then(m => m.buildPond), buildSnow = () => import('./snow/index.js').then(m => m.buildSnow),
  buildDino = () => import('./dino/index.js').then(m => m.buildDino);
const BUILD = { meadow: async () => buildMeadow, pond: buildPond, snow: buildSnow, dino: buildDino };
if (YARD) BUILD.yard = () => import('./yard/index.js').then(m => m.buildYard); // 182 ④ 나의 뜰 (trial)
// 27-1: three hangs a 'dispose' listener from each renderer on every geometry, material and texture that renderer draws,
// and the listener holds the renderer's GL context. The shared (cached) ones outlive a habitat built again (main.js
// rebuild), so every old renderer stayed alive (+0.5 MB a rebuild). Each habitat notes what its renderer hangs while it
// draws (hooks) and takes it off in dispose().
let hooking = null;
const listen = THREE.EventDispatcher.prototype.addEventListener;
THREE.EventDispatcher.prototype.addEventListener = function (type, fn) { if (hooking && type === 'dispose') hooking.push([new WeakRef(this), fn]); return listen.call(this, type, fn); };
function hooks(renderer) {
  let list = [], max = 512;
  for (const k of ['render', 'compile']) { // 27-2: compile too (compileAsync before the curtain lifts)
    const f = renderer[k];
    renderer[k] = (...a) => {
      const was = hooking; hooking = list; let out; try { out = f.apply(renderer, a); } finally { hooking = was; }
      if (list.length > max) { list = list.filter(([r, f]) => r.deref()?.hasEventListener('dispose', f)); max = Math.max(512, list.length * 2); } // gone or let go already
      return out;
    };
  }
  return () => { for (const [r, f] of list) r.deref()?.removeEventListener('dispose', f); list = []; };
}

// ui: { zzz([x, y]), onCam(state: 'f' following / 'a' away from the start view / ''), tag(text, record), onTap('actor', record, x, y), onPropTap(uid), onEdit(ok),
//      onPaint(cells [[i, j]], brush) (22-1 땅 칠하기: a stroke just ended), onSweep(uids) (42 F-6 자연 정리: the natives in a box drawn), note(k, n) (23-2 도전 과제: 'lights' lit at night, 'roof' animals under one in the rain) }
// records: the saved animals now (guests staying here, rules.js settle, need their models too)
// 21-3b: level = the habitat's 땅 넓히기 step (the next one's band is built too, under mist); pose = the camera to start from
// (the habitat this one replaces, main.js); reveal = the mist draws back off the band just bought
const modelsOf = (habId, records) => [...new Set([...SPECIES.filter(s => s.habitat === habId), ...records.filter(r => habitatOf(r) === habId).map(r => SP[r.species])].filter(Boolean).map(s => s.model))];
// 26-1: the habitat the player will most likely open, fetched in a quiet moment after the first screen
export const prefetch = (habId, records) => Promise.all([BUILD[habId]?.(), ...modelsOf(habId, records).map(loadModel)]);

export async function startHabitat(container, ui, habId, records = [], { level = 0, pose = null, reveal = false } = {}) {
  const W = () => container.clientWidth, H = () => container.clientHeight;
  // 28-1: the open ground and the board as built, [x0, x1, z0, z1] (zones.js: each step adds a zone along one side)
  const top = Math.min(level + 1, BALANCE.expand.price.length), open = rectAt(habId, level), built = rectAt(habId, top);
  const yp = YARD && habId === 'yard', y247 = YD247 && yp, pm = y247 ? 6 : 0, panX = yp ? [open[0] - pm, open[1] + pm] : [open[0] + 6, open[1] - 6], panZ = yp ? [open[2] - pm, open[3] + pm] : [open[2] + 9, open[3] - 7]; // where the free camera may look (the first board: x +-12, z -20..22); 229 D ①: the yard's whole open land (its props go anywhere in it)
  const mid0 = new THREE.Vector3((open[0] + open[1]) / 2, 0, (open[2] + open[3]) / 2 + 3); // the home view's middle (the first board's: 0, 3)
  const ac = new AbortController(), sig = { signal: ac.signal }; let dead = false; // dispose(): every listener off, the loop stopped
  // Pixel ratio capped at 2 (a 3x phone renders 2.25x fewer pixels; the difference is hard to see on toys); 26-3: 보통 1.5, 낮음 1.25.
  // MSAA only on low-DPI screens: at 2x the pixels are small enough, and MSAA at 2x is the most expensive thing here.
  const G = QUALITY.g; // 26-3 그래픽 품질: read once a build (changing it in 설정 builds the habitat again, main.js)
  const devPR = () => (window.devicePixelRatio || 1) * (window.__stageScale || 1);
  const maxPR = () => Math.min(devPR(), G.pr);
  let pr = maxPR();
  const renderer = new THREE.WebGLRenderer({ antialias: devPR() < 2, alpha: true, powerPreference: 'high-performance' });
  const unhook = hooks(renderer);
  // inbox 49: the GL context lost and given back (an Android phone sending the app to the back): three makes its state again, but the board,
  // animals and props come back black (only the water drew). main.js builds this habitat again (under the cloud if it is on screen)
  // inbox 53: not given back in 3 s (the GPU busy elsewhere, or the browser dropped it for good): main.js builds it again on a new canvas
  let lostT = 0; // -1: the 3 s passed (a late restore is not built a second time)
  renderer.domElement.addEventListener('webglcontextlost', () => { clearTimeout(lostT); lostT = setTimeout(() => { if (dead) return; lostT = -1; ui.lostLong?.(habId); }, 3000); }, sig);
  renderer.domElement.addEventListener('webglcontextrestored', () => { if (lostT === -1) return; clearTimeout(lostT); ui.restored?.(habId); }, sig);
  renderer.setPixelRatio(pr);
  renderer.setSize(W(), H());
  renderer.shadowMap.enabled = G.shadow > 0; // 낮음: no shadow map (the animals' blob shadows stay)
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.autoUpdate = false; // scenery is static: render the shadow map once (ducks/horses use blob shadows)
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  // the board floats like a diorama on a table: the same apricot gradient as #habitat's CSS, but painted into the canvas.
  // Phone browsers in forced dark mode (Samsung Internet, Chrome auto-dark) turn the CSS one dark brown; WebGL pixels are left alone.
  const bgCan = document.createElement('canvas'), bgTex = new THREE.CanvasTexture(bgCan);
  bgTex.colorSpace = THREE.SRGBColorSpace; scene.background = bgTex; // sRGB background skips tone mapping: colours match the CSS
  let bgNow = null;
  function paintBg(bg = bgNow) { // bg: three gradient stops (the time of day's, daylight.js)
    bgNow = bg;
    // inbox 40: a fixed size. It is drawn in 0..1 and stretched over the screen anyway; a size that followed the screen's shape
    // overflowed the texture made at the first size when the phone turned or the window changed (WebGL INVALID_VALUE)
    const w = 128, h = 256, c = bgCan.getContext('2d');
    bgCan.width = w; bgCan.height = h;
    c.setTransform(1.2 * w, 0, 0, 0.8 * h, 0.5 * w, 0.3 * h); // unit circle -> radial-gradient(120% 80% at 50% 30%)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, bg[0]); g.addColorStop(0.55, bg[1]); g.addColorStop(1, bg[2]);
    c.fillStyle = g; c.fillRect(-1, -1, 2, 2); bgTex.needsUpdate = true;
  }
  const sunDir = new THREE.Vector3(-22, 40, -14).normalize(); // the day's; daylight.js moves it with the hour (the water reads it too)

  const camera = new THREE.PerspectiveCamera(34, W() / H(), 0.5, 300);
  // home view: high and wide; distance chosen so the board's width less 6 (the first board: 30) fits any screen aspect
  const homeDir = new THREE.Vector3(0, 54, 47).normalize(), fitOf = r => Math.max((r[1] - r[0]) / 2 - 3, ((r[3] - r[2]) / 2 - 3) * 15 / 26), fitW = fitOf(open), kR = fitW / 15;
  const radiusOf = f => THREE.MathUtils.clamp(f / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect), 60 * (f / 15), 110 * (f / 15)), homeRadius = () => radiusOf(fitW);
  const fitA = y247 ? fitOf(rectAt('yard', 99)) : fitW, allRadius = () => radiusOf(fitA); // 247 A3: the farthest zoom and 전체 보기, the whole 36×58 board whatever is open
  camera.far = Math.max(300, 160 * (fitA / 15)); camera.updateProjectionMatrix(); // inbox 42 A: the bigger board's far side, zoomed all the way out
  // inbox 43: the start view is near while few friends are out here (0-3: 0.6 of the whole board's distance), farther with each one
  // past 3 and each step the board was widened, at most the whole board (homeRadius: the farthest zoom out, 꾸미기 and the zone view)
  const homeFit = n => homeRadius() * THREE.MathUtils.clamp(0.6 + Math.max(0, n - 3) * 0.045 + level * 0.08, 0.6, 1); // inbox 63: none out (0) / the whole board (99); friends: setHome
  camera.position.copy(mid0).addScaledVector(homeDir, homeFit(records.filter(r => !r.stored && !r.pending && habitatOf(r) === habId).length));

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(mid0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.screenSpacePanning = false;
  controls.maxDistance = allRadius() * 1.15; // tilt, turn and the nearest distance are set every frame (band)
  // inbox 14: one finger / left drag turns round the target (360 deg), two fingers / right drag / Shift+drag move the view,
  // pinch / wheel zoom toward the point between the fingers / under the cursor (following: toward the animal). Decorating: mapping()
  controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
  controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
  controls.zoomToCursor = true;
  controls.update();
  // a mouse wheel's notch is spread over a few frames (a smooth zoom; OrbitControls gets the pieces, 2.5x as strong: a notch
  // alone is only 5%). Trackpads send small steps already; they go the same way.
  let wheel = null;
  container.addEventListener('wheel', e => {
    if (e.target !== renderer.domElement || !e.isTrusted) return;
    e.preventDefault(); e.stopPropagation();
    wheel = { d: (wheel?.d ?? 0) + e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 800 : 1) * 2.5, x: e.clientX, y: e.clientY };
  }, { capture: true, passive: false, ...sig });
  function feedWheel(dt) {
    if (!wheel) return;
    const d = Math.abs(wheel.d) < 4 ? wheel.d : wheel.d * (1 - Math.exp(-dt * 14)); wheel.d -= d;
    renderer.domElement.dispatchEvent(new WheelEvent('wheel', { deltaY: d, clientX: wheel.x, clientY: wheel.y, cancelable: true }));
    if (!wheel.d) wheel = null;
    if (focus) { zoomed = true; extra = 0; } // the user's distance now (the rEnd check runs before this)
  }

  // one warm sun from back-left so shadows fall toward the viewer; ambient comes from the sky env map
  const sun = new THREE.DirectionalLight('#ffe6c4', 2.1);
  sun.position.copy(sunDir).multiplyScalar(60);
  sun.castShadow = G.shadow > 0;
  sun.shadow.mapSize.setScalar(G.shadow || 1024);
  const kS = Math.max(Math.max(-built[0], built[1]) / 18, Math.max(-built[2], built[3]) / 29); // the shadow (round the middle, 0, 0) covers the board as built
  Object.assign(sun.shadow.camera, { left: -34 * kS, right: 34 * kS, top: 40 * kS, bottom: -40 * kS, near: 1, far: 140 * kS });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04; sun.shadow.radius = 4;
  scene.add(sun);
  const fx = skyLayer(scene, camera, renderer); // 16-2 특별한 하늘 (stars, moon, aurora, comet, falling stars: drawn far, behind the board)
  const sky = weather(scene, camera, controls, habId, [built[0] - 2, built[1] + 2, built[2] - 2, built[3] + 2]); // 21-2: rain, fog, rainbow (before the light: it makes the fog the light colours)
  const light = daylight(renderer, scene, sun, sunDir, paintBg); light(sky.now().gray); // 21-1: sun, sky, background by the hour

  // only the models of this habitat's species (and of guests here) are fetched, and only now (or a moment before: prefetch)
  // inbox 61 A: the build waits only for the models of the animals out here; the rest of the species (an egg's) come after
  const moves = {}, here = new Set(records.filter(r => !r.stored && habitatOf(r) === habId).map(r => SP[r.species]?.model).filter(Boolean));
  const get = async m => { await loadModel(m); moves[m] = await import(`../animals/${MODELS[m].move}.js`); };
  const [now, rest] = modelsOf(habId, records).reduce((o, m) => (o[here.has(m) ? 0 : 1].push(m), o), [[], []]);
  let last = null; const later = Promise.all(rest.map(m => get(m).catch(() => {}))).then(() => { if (last) sync(last); });
  const builder = BUILD[habId](); builder.catch(() => {}); // 67-2: fetched alongside the models
  await Promise.all([...now.map(get),
    ...records.filter(r => habitatOf(r) === habId).flatMap(r => [r.acc, ...r.wear || []]).filter(Boolean).map(loadAcc)]); // 26-1: the secret accessories worn here (15-2: and event wear)
  stamps.length = 0; // 28-6: the terrain stamps of the habitat before (syncStamps puts this one's back)
  const buildIt = await builder; REVEAL.k = RV && reveal ? level : 0; REVEAL.skip = null; // 129 (?s129): the zone just bought, its fixtures pop up (zoneprops.js)
  // <y360>
  const site360 = Y360 && yp ? () => ui.y360?.site() ?? null : null; Y3H.cutAt(open, site360?.(), W(), H()); // yard/index.js: the fence's gap, no trees or pegs on its footprint
  // </y360>
  const habitat = buildIt(scene, { zzz: obj => ui.zzz(project(obj)) }, sunDir, level, top), popSkip = REVEAL.skip; REVEAL.k = 0; REVEAL.skip = null;
  // <y360>
  // the landmark on the 뒷단 (habitat/yard360.js): a stage up swaps its model (the shadows drawn again); a tap: 꾸미기 「테마」 (stage 3: the
  // music box's tune too, as the prop's); 전체 보기 (setHome below) backs off till its top shows (411 ⑧: the pan box no wider: its 6 m past the back edge reach the model's middle, and fitWide's target, 24 m back of mid0, stays in it)
  const lm360 = site360 && Y3H.cut.gx != null ? Y3H.layer(scene, habitat.floor, open, site360, { gather: (x, z) => gather(x, z, 3, 'rest', 1.2),
    tap: st => { sfx(st >= 3 && Y3H.TAP[site360()?.m] || 'place'); if (st >= 3) { const k = Y3H.TUNE[site360()?.m] ?? 1, on = playing() === k; let n = null; music(true); if (!on) for (let i = 0; i < k; i++) n = music(); ui.say?.(n ? $t('오르골: {0}{1}', n, PREFS.mute || !PREFS.vAll || !PREFS.vAmb ? $t(' · 소리를 켜면 들려요') : '') : $t('오르골을 멈췄어요')); } ui.y360?.tap(); } }) : null;
  let lmMax = 0;
  if (lm360) { camera.far = Math.max(camera.far, 700); camera.updateProjectionMatrix(); /* 367 ①: the land's ring (yard/index.js, to 280 m out) seen to its fogged end, no cut line */ const u0 = habitat.update, d0 = habitat.dispose;
    habitat.update = (dt, t) => { u0.call(habitat, dt, t); if (lm360.update(dt)) { habitat.ctx.shade = true; if (lm360.st < 3 && playing() && ![...placed.values()].some(e => e.prop === 'musicbox')) music(true); } if (controls.maxDistance < lmMax) controls.maxDistance = lmMax; }; // a swap to a stage-1·2 one (or none): no box left, its tune stops
    habitat.dispose = () => { lm360.dispose(); d0.call(habitat); }; }
  // </y360>
  renderer.shadowMap.needsUpdate = true;
  const mistTick = mist(scene, habitat.floor, open, y247 ? open : built, reveal && level > 0 ? rectAt(habId, level - 1) : open, RV ? 3.4 : 2.6, habitat.mistPad), U = habitat.unit; // U: saved decor x, z -> here // 249 A (?yd247): no white mist over the land still to come (it is the faded grass), only over the band just bought while it draws back (open as built: mist.js's last step)
  if (RV && reveal) container.addEventListener('pointerdown', () => { mistTick.skip(); popSkip?.(); }, { ...sig, once: true }); // 129: a tap skips the reveal
  const flies = habId === 'meadow' ? fireflies(scene, habitat.ctx) : null; // 21-1: fireflies over the meadow at night (the pond: sparkles on its water)
  habitat.ctx.crowd = new Set(); // every animal's body capsule, so they keep apart (crowd.js)
  const bugs = butterflies(scene); habitat.ctx.sets = []; habitat.ctx.play = [];
  // 13-2 놀이 장면: a friend got on a play prop (walk.js, swim.js) / friends did something together (walk.js): to ui/play.js
  habitat.ctx.onPlay = q => q.st.kind === 'swing' && q.i || ui.scene?.({ prop: q.st.kind, sp: [q.who.rec.species], n: q.st.seats.filter(Boolean).length, night: q.night, who: [q.who] });
  habitat.ctx.onDuo = (a, b, kind) => ui.duo?.(a, b, kind); // 113 단짝 놀이 (play.js duo; the swing's pusher (seat 1) is no 놀이 장면)
  habitat.ctx.onSocial = (social, who) => ui.scene?.({ social, night: habitat.ctx.night, who }); // 23-2 세트 보너스: butterflies, and animals wander to a whole set (walk.js); 28-2: the play props placed (play.js)

  // the player's animals: one actor per saved record that lives here and isn't in storage
  const actors = new Map();
  let homed = false;
  // 27-2 / 256 A: the shaders of root made (KHR_parallel_shader_compile links them off the main thread), done when all are ready
  // (gone = ready; 10 s at most). A friend or guest made after the curtain lifts stays hidden till then: no 100-400 ms link stall
  // on its first draw (a new species, a guest's hat or bundle)
  let warmed = false, linking = 0; // 393 ②: linking > 0: the scene's shaders are being made (ready below): no frame (tick) till they are (a draw then linked them all on the main thread, 3-6 s at CPU 4x)
  // 259 A ①: the hidden parts too (compile skips them: a prop's bubbles shown on a tap linked 150-230 ms then). Not lights: their count is in the program key
  const ready = root => new Promise(done => {
    const hid = []; root.traverse(o => { if (!o.visible && !o.isLight) { hid.push(o); o.visible = true; } });
    let mats; try { mats = renderer.compile(root, camera, scene); } catch { return done(); } finally { for (const o of hid) o.visible = false; }
    const t0 = performance.now(), poll = () => {
      if (dead || renderer.getContext().isContextLost() || performance.now() - t0 > 10000) return done();
      try { for (const m of mats) { const p = renderer.properties.get(m).currentProgram; if (!p || p.isReady()) mats.delete(m); } } catch { return done(); }
      if (mats.size) setTimeout(poll, 10); else done();
    };
    poll();
  });
  const hold = p => { linking++; return p.finally(() => linking--); };
  const make = rec => { const sp = habitat.ctx.spawn; if (rec.at) habitat.ctx.spawn = () => [rec.at[0] + Math.random() * 2 - 1, rec.at[1] + Math.random() * 2 - 1]; // 66-1: a guest at its spot
    try { const a = moves[SP[rec.species].model].createActor(habitat.ctx, rec); actors.set(rec.id, a);
      if (warmed) { a.obj.visible = false; ready(a.obj).then(() => { a.obj.visible = true; }); } return a; } finally { habitat.ctx.spawn = sp; } };
  const asked = new Set(); // 16-1: a guest (ui/visit.js) that came after the build, of a species not fetched here: its model then
  function sync(records) {
    last = records;
    for (const r of records) { const m = SP[r.species]?.model; if ((r.guest || YARD && r.stay) && m && !moves[m] && !asked.has(m) && habitatOf(r) === habId) { asked.add(m); Promise.all([get(m), r.acc && loadAcc(r.acc)]).then(() => last && sync(last), () => {}); } }
    const want = new Map(records.filter(r => !r.stored && !r.pending && known(r) && habitatOf(r) === habId && moves[SP[r.species].model]).map(r => [r.id, r]));
    for (const [id, a] of actors) if (want.get(id) !== a.rec) { a.dispose(); actors.delete(id); if (focus === a) overview(); } // gone, or a new save reused the id
    const sp = habitat.ctx.spawn, R = fitW * 0.4; // inbox 43: opening with 0-3 friends they start round the middle (where a new one lands), so the close first view has them all
    if (!homed && want.size <= 3) habitat.ctx.spawn = () => { for (let k = 0; k < 30; k++) { const p = sp(); if (Math.hypot(p[0] - mid0.x, p[1] - mid0.z) < R) return p; } return sp(); };
    for (const [id, r] of want) if (!actors.has(id)) make(r);
    habitat.ctx.spawn = sp;
    if (!homed && actors.size === 1 && !pose) hello = { a: actors.values().next().value, t: 1.2 }; // inbox 64-A: a lone friend says hello as the board opens (the first one comes this way)
    if (!homed) { homed = true; homeOn = true; setHome(); if (!pose) { controls.target.copy(HOME.target); camera.position.copy(HOME.target).addScaledVector(homeDir, HOME.radius); controls.update(); } } // inbox 43: the start view on the friends
  }
  // 28-1: the animals free to be sent somewhere (walk.js send); the nearest one that can go sent to x, z (the orchard's fruit, zoneprops.js)
  const idle = () => [...actors.values()].filter(a => a.send && !a.hold && a.obj.visible && !a.busy());
  habitat.ctx.sendNear = (x, z, act, o) => { const d = a => Math.hypot(a.position.x - x, a.position.z - z) - (habitat.ctx.bf && a.rec.pe === 'glutton' ? 10 : 0); return idle().sort((p, q) => d(p) - d(q)).some(a => a.send(x, z, act, o)); }; // the nearest that can go (mid-jump or swimming: the next); 17-1 먹보: from 10 m further
  // 17-1 단짝 (ui/play.js setPals: id -> its 단짝's id; null while 설정 「성격·단짝」 is off; walk.js reads it as ctx.bf). Two of a pair
  // within 6 m: a faint dotted pink string between them, a little heart at its middle (설정 「단짝 하트 끈」 PREFS.palLine)
  habitat.ctx.bf = null; habitat.ctx.fresh = []; const ties = { dots: null, hearts: [] }, M4 = new THREE.Matrix4();
  function heartSprite() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#ff8fb3'; g.beginPath(); g.moveTo(32, 56);
    g.bezierCurveTo(4, 36, 6, 10, 22, 10); g.bezierCurveTo(28, 10, 32, 16, 32, 20); g.bezierCurveTo(32, 16, 36, 10, 42, 10); g.bezierCurveTo(58, 10, 60, 36, 32, 56); g.fill();
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: Object.assign(new THREE.CanvasTexture(c), { colorSpace: THREE.SRGBColorSpace }), transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false })); s.scale.set(0.32, 0.32, 1); scene.add(s); return s;
  }
  function tie() {
    const bf = habitat.ctx.bf; let n = 0, m = 0;
    if (bf && PREFS.palLine !== false) for (const [id, a] of actors) { const b = actors.get(bf.get(id));
      if (!b || id > b.rec.id || !a.obj.visible || !b.obj.visible) continue;
      const p = a.position, q = b.position, d = Math.hypot(p.x - q.x, p.z - q.z); if (d > 6) continue;
      if (!ties.dots) { ties.dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff9ab8, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }), 99); ties.dots.frustumCulled = false; scene.add(ties.dots); }
      const ya = p.y + a.body.r * 1.1, yb = q.y + b.body.r * 1.1, sag = 0.12 + d * 0.05;
      for (let i = 1; i < 10 && n < 99; i++) { const k = i / 10; ties.dots.setMatrixAt(n++, M4.makeTranslation(p.x + (q.x - p.x) * k, ya + (yb - ya) * k - sag * 4 * k * (1 - k), p.z + (q.z - p.z) * k)); }
      (ties.hearts[m++] ??= heartSprite()).position.set((p.x + q.x) / 2, (ya + yb) / 2 - sag + 0.2, (p.z + q.z) / 2);
    }
    if (ties.dots) { ties.dots.count = n; ties.dots.instanceMatrix.needsUpdate = true; }
    ties.hearts.forEach((s, i) => { s.visible = i < m; });
  }
  // the spot nearest the middle of the screen (or at: [x, z]) where ok(x, z) holds (rings out from it), else the middle
  const flat = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), mid = new THREE.Vector3(), tmpV = new THREE.Vector3();
  // inbox 42 C2: R, how far out (refit: the whole board, the rings past 16 m finer, so a big prop finds a gap)
  function nearest(ok, at, R = 40) { // 42 F-2: 40 (was 16), so a big prop taken out on the snow or the pond (its middle busy) still finds a spot
    if (at) mid.set(at[0], 0, at[1]);
    else { ray.setFromCamera(ndc.set(0, 0), camera); if (!ray.ray.intersectPlane(flat, mid)) mid.set(0, 0, 3); }
    for (let r = 0; r < R; r += 0.8) for (let k = 0, n = r < 16 ? 12 : Math.ceil(r * 8); k < n; k++) {
      const x = mid.x + Math.cos(k / n * Math.PI * 2) * r, z = mid.z + Math.sin(k / n * Math.PI * 2) * r;
      if (ok(x, z)) return [x, z];
    }
    return [mid.x, mid.z];
  }
  // a baby sent out from the nest menu (or one taken out of storage): "퐁" onto open grass near the middle of the screen
  // (the pond: on its grass hill, ctx.landing; never water, never on someone), dust where it lands
  function drop(rec, look = false) {
    if (!actors.has(rec.id) && !moves[SP[rec.species].model]) return void later.then(() => moves[SP[rec.species].model] && drop(rec, look)); // inbox 61 A: its model still on the way
    const a = actors.get(rec.id) ?? make(rec);
    const [x, z] = nearest((x, z) => habitat.ctx.walkable(x, z) && free(habitat.ctx.crowd, a.body, x, z), habitat.ctx.landing);
    a.drop(x, z); puffs.push({ x, z, t: -DROP.fall, bits: null });
    if (look) peek(x, z, actors.size === 1 && a);
  }
  // inbox 43: after 「서식지로 보내기」 (look) the camera goes near the new friend, stays ~3 s (1.5 s with 움직임 줄이기), then
  // glides back to where it was. A touch on the view, a follow, 꾸미기, 사진 모드 or the train camera ends it where it is.
  // inbox 64-A: the first friend out here (only, a): the camera goes as near as it fills FIRST_FILL of the screen height, it hops
  // with a heart (hello), and after the peek the start view comes back on it (setHome, by the smallest friend), not the empty board
  let peekT = 0, back0 = null, hello = null;
  const FIRST_FILL = 0.36; // (2.643 h / share: a lying-down baby shows ~0.55 of it, so ~20% of the screen)
  function peek(x, z, only) {
    if (decorOn || snapOn || focus || trainCam) return;
    off.copy(camera.position).sub(controls.target); sph.setFromVector3(off);
    back0 ??= { at: controls.target.clone(), radius: sph.radius, phi: sph.phi }; goingHome = false; peekT = DROP.fall + (calm() ? 1.5 : 3);
    aim = { at: new THREE.Vector3(THREE.MathUtils.clamp(x, ...panX), 0, THREE.MathUtils.clamp(z, ...panZ)), radius: Math.min(18, back0.radius ?? 18), phi: 0.9 }; // ('home': a second one sent during the first's)
    if (only) { aim.radius = 2.643 * hOf(only) / FIRST_FILL; aim.phi = HOME.phi; back0 = 'home'; hello = { a: only, t: DROP.fall + 0.5 }; }
  }

  // ---- 서식지 꾸미기: placed props from the save (a mesh, a crowd.js body, a layout blocker each) ----
  const D = habitat.decor, PR = Object.fromEntries(PROPS.map(p => [p.id, p])), placed = new Map(); // uid -> { obj, body, spot, sig }
  // inbox 42 B: the lands walkers are on (land.js), by kind ('' dry ground; 'swim' / 'wade' with the water it goes in), made again
  // when the props change (D.list: placed props, fence and wall lines, the board's own trees)
  const lands = {}; let landSig = 0;
  habitat.ctx.land = (kind = '') => {
    let sg = D.list.length; for (const o of D.list) sg = (sg * 31 + o.x * 17 + o.z * 7 + o.r) % 1e9;
    if (sg !== landSig) { landSig = sg; for (const k in lands) delete lands[k]; }
    const c = habitat.ctx; return lands[kind] ??= landOf(open, kind ? (x, z) => c.walkable(x, z) || !!c.wet?.(x, z, kind) : c.walkable, c.bridgeEnds.length > 1 ? [c.bridgeEnds.slice(0, 2)] : []); // 91: a board without water has no wet()
  };
  habitat.ctx.cramped = again => ui.cramped?.(again); // no room inside a closed fence: one put outside (walk.js unstick), said once
  let skyOn = false, skyT = null, skyAt = 0; // 16-2 하늘 보기 (the camera tipped up to the sky); skyT: ui.skyNow(), read once a second
  let snapOn = false; // 24-1 사진 모드: a wider camera band (band)
  let propList = [], decorOn = false, ed = null, drag = null, pinch = null, back = null, carry = null; // carry: inbox 42 E, the animal held up { a, id, x, z, dx, dz }
  // ed: the prop being moved { uid, P, obj, x, z, rot, ok }; back: the camera before it was picked up
  // 194 0-5 (?s186, decor-redesign.md 4-2 7·4-4): this step's 꾸미기 자리 (zones.js SPOTS). 209 A: shown only in 꾸미기, an empty one
  // as a faint dashed ring on the ground (a filled one nothing) and a small dot at its 「알이 놓일 점」; with a prop held only the free
  // ones that take it (green; the rest grey). One mesh of a few rings, built again at each paint (vertex colours, each point on the
  // ground under it); none without spots (the flag off); disposed with the habitat
  const spots = spotMode(habId) ? SPOTS[habId].filter(s => s.L <= level) : [];
  const spotHeld = () => !!spots.length && !!ed && !ed.nat && !ed.P.ring && onSpots({ prop: ed.P.id });
  const freeFor = P => spots.filter(s => spotTakes(s, P) && !propList.some(p => p.placed && p.hab === habId && p.uid !== ed?.uid && p.sp === s.id && onSpots(p)));
  const nearSpot = (x, z) => freeFor(ed.P).sort((a, b) => Math.hypot(a.x * U - x, a.z * U - z) - Math.hypot(b.x * U - x, b.z * U - z))[0] ?? null;
  const spotMat = spots.length ? new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }) : null;
  const spotMesh = spotMat && new THREE.Mesh(new THREE.BufferGeometry(), spotMat); if (spotMesh) { spotMesh.renderOrder = 1; spotMesh.frustumCulled = false; scene.add(spotMesh); }
  let spotSig = '', spotK = 0; // the rings only change with these, not with the held prop's position: skip the rebuild while it is dragged
  // 221 C ③: the ring as wide on screen far off as near: 0.16 m out to RING_NEAR, past it wider with the camera's distance, in steps of
  // x1.15 (spotK, in the sign: a zoom rebuilds it only at a step, tick); the egg dot with it
  const RING_NEAR = 16, ringR = () => Math.max(0, Math.log(camera.position.distanceTo(controls.target) / RING_NEAR) / Math.log(1.15)), ringK = () => Math.round(ringR());
  function spotPaint() {
    if (!spots.length) return; const held = spotHeld() ? new Set(freeFor(ed.P).map(s => s.id)) : null, used = new Set(propList.filter(p => p.placed && p.hab === habId && p.uid !== ed?.uid && p.sp && onSpots(p)).map(p => p.sp));
    spotK = decorOn || held ? ringK() : 0; const sig = [decorOn, held ? [...held].join() + '/' + ed.sp : '-', [...used].join(), spotK].join('|'); if (sig === spotSig) return; spotSig = sig;
    const P = [], C = [], c = new THREE.Color(), TAU = Math.PI * 2, hw = 0.08 * 1.15 ** spotK;
    const pt = (x, z, w) => { P.push(x, D.y(x, z, w) + 0.06, z); C.push(c.r, c.g, c.b); };
    const quad = (x, z, r0, r1, a0, a1, w) => { const p = (r, a) => [x + Math.cos(a) * r, z + Math.sin(a) * r]; for (const [r, a] of [[r0, a0], [r1, a1], [r1, a0], [r0, a0], [r0, a1], [r1, a1]]) pt(...p(r, a), w); }; // wound to face up (front side)
    const ring = (x, z, r, w, col) => { c.set(col); const h = Math.min(hw, r * 0.15), n = Math.max(10, Math.round(TAU * r / (0.9 * h / 0.08))); // a dash ~0.55 m, a gap ~0.35 m, 0.16 m wide (near; 2 hw, never past 0.3 r: still a ring far off), the dashes as long with it
      const da = Math.min(h / r, 0.25 / n * TAU), L = 0.6 / n * TAU - 2 * da; // 229 D ③: round ends, a half disc each end (the dash as long as before with them)
      const cap = (a, b0) => { const ex = x + Math.cos(a) * r, ez = z + Math.sin(a) * r; for (let k = 0; k < 6; k++) { const b1 = b0 + k / 6 * Math.PI, b2 = b0 + (k + 1) / 6 * Math.PI; pt(ex, ez, w); pt(ex + Math.cos(b2) * h, ez + Math.sin(b2) * h, w); pt(ex + Math.cos(b1) * h, ez + Math.sin(b1) * h, w); } }; // wound as quad
      for (let i = 0; i < n; i++) { const a0 = i / n * TAU + da; for (let j = 0; j < 3; j++) quad(x, z, r - h, r + h, a0 + j * L / 3, a0 + (j + 1) * L / 3, w); cap(a0, a0 + Math.PI); cap(a0 + L, a0 + L); } };
    for (const s of spots) { const x = s.x * U, z = s.z * U, w = s.k === 'water';
      if (held) { if (held.has(s.id) || s.id === ed.sp) ring(x, z, s.r, w, '#4fcf5a'); else if (!used.has(s.id)) ring(x, z, s.r, w, '#9a9a9a'); }
      else if (decorOn && !used.has(s.id)) ring(x, z, s.r, w, '#fff6dc'); }
    if (decorOn) { c.set('#fff6dc'); for (const s of spots) if (s.egg) for (let i = 0; i < 10; i++) quad(s.egg[0] * U, s.egg[1] * U, 0, 0.22 * hw / 0.08, i / 10 * TAU, (i + 1) / 10 * TAU, false); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    spotMesh.geometry.dispose(); spotMesh.geometry = g;
  }
  // 22-1: the board's own trees, bushes, rocks and flowers (S.props nat: 1) drawn by nature.js, a spot each in D.list (props keep
  // off, animals go round the big ones, the camera guard and the fade see them) and a rain roof under each tree; the paint
  // (S.paint) on the ground; the grass clumps under both hidden (a native's footprint, a path, sand or gravel)
  const NAT = Object.fromEntries(NATURE.map(n => [n.id, n])), nature = natureLayer(scene, habitat.ctx.heightAt, U), mask = grassMask(habitat.grass || []);
  let propsIn = false, natSig = null, natSpots = [], natBodies = [], natRoofs = [], paintNow = {}, paintSig = '{}', grassDirty = true, gridOn = false, brush, stroke = null, press = null, skipTap = false, sweepOn = false, box = null; // box: inbox 42 F-6 자연 정리, the rectangle being drawn
  let size3 = false, panOn = false, topOn = false; // 182 ④ (the yard's 꾸미기): 3×3 brush, a finger pans instead of painting, straight down
  let growNow = 0, growPaint = {}, growSig = '', growRecs = []; const paintAt = k => paintNow[k] ?? growPaint[k]; // 66-2 명성: the path grown (syncGrow), under the player's paint
  const trailPaint = { b: habId === 'snow' ? 3 : 1, at: {} }; // 17-3: the animals' worn ways, faint 흙길 colour (terrain uPA.r; on snow 자갈) under any paint (syncWild)
  const hideGrass = (x, z) => { const k = `${Math.floor(x / U)},${Math.floor(z / U)}`, b = paintAt(k); if ((b >= 1 && b <= 3) || b >= 5 || trailPaint.at[k] >= 0.45) return true; // 25-1: snow and ice too; 17-3 a worn way
    for (const o of natSpots) if (!o.open && Math.abs(o.x - x) < o.r && Math.abs(o.z - z) < o.r && Math.hypot(o.x - x, o.z - z) < o.r) return true;
    const y = bump(x, z); return y < -0.1 ? true : Math.abs(y) > 0.005 ? y : false; }; // 28-6: on a stamp, raised (or lowered) with it; in a puddle, gone
  // 28-6 울타리·돌담: the standing brushes' cells (lines.js), a spot each in the decor list: animals go round, props keep off
  const lines = linesLayer(scene, (x, z) => D.y(x, z), U, YARD && habId === 'yard'); let lineSpots = []; // 195 B-8: the yard's own (std)
  const glows = glowLayer(scene), _gv = new THREE.Vector3(); // 194-7: syncGlow (195 B-8 1-3: the yard's every light)
  // 195 B-8 1-2 세밀 배치 (the yard, ?yard): 흩뿌리기 and 붓 포기 drawn (scatter.js; scNow: S.scatter, scCap: its cap, decor.js), a 돌담 cell's top (t) a small prop may stand on
  const yd = YARD && habId === 'yard', F = yd ? habitat.fine : null, scat = yd ? F.scatterLayer(scene, (x, z) => D.y(x, z), U) : null; let scNow = [], scCap = Infinity, magnet = null, tops = new Map(); // tops: the 돌담 cells' (F.topsOf)
  function syncLines(p = paintNow) {
    for (const o of lineSpots) { const i = D.list.indexOf(o); if (i >= 0) D.list.splice(i, 1); }
    lineSpots = lines.set(p).map(([x, z, o, t]) => ({ x, z, r: 0.5 * U, h: 0.85, line: 1, fade: null, ...o && { open: 1 }, ...t && { top: t } })); D.list.push(...lineSpots); if (yd) tops = F.topsOf(lineSpots, U); renderer.shadowMap.needsUpdate = true; // 195 B-8 o: a 문 or 다리 (walked through, props keep off)
  }
  const showPaint = p => { habitat.ground.setPaint({ ...growPaint, ...p }, trailPaint); syncLines(p); scat?.set(scNow, p); };
  const wallTop = (x, z) => yd ? F.topAt(tops, x, z, U)?.top ?? null : null; // 195 B-8 1-2: a 돌담 cell's top at x, z // a stroke as it goes (or dropped)
  // 66-2 명성 (68-3): each 땅 넓히기 Lv (rules.js growStage, 0..5) grows the board a step the 67-3 way: one more 들꽃 무더기 (a
  // drift of patches in the sun, a colour each with a few of the next; on snow the purple ones) on 꽃밭 ground, and a worn 오솔길
  // to it (모래 cells: soft-edged, so it winds as a worn trail does, not the grid of 흙길; on snow 자갈). A drift is in the first
  // board, off the water and the board's own path, out of the trees' shade. Drawn only, not saved, the same places every time
  // (seeded by the board); the player's paint goes over it, a patch under a prop is left out
  const grown = natureLayer(scene, habitat.ctx.heightAt, U), GROW_PAL = habId === 'snow' ? [2, 5] : [3, 4, 2, 5], WAY = habId === 'snow' ? 3 : 2, base = rectAt(habId, 0);
  const rnd = s => () => (s = s * 16807 % 2147483647) / 2147483647;
  function syncGrow(stage, list) {
    if (habId === 'dino' || habId === 'yard' || !habitat.paintable) stage = 0; // the held jungle stays as it is
    const props = list.filter(p => p.placed && p.hab === habId && !p.nat && PR[p.prop] && !PR[p.prop].water && p.on == null);
    const sg = `${stage}|${natSig}|${props.map(p => `${p.x},${p.z},${p.sz || 0}`).join(';')}`; if (sg === growSig) return; growSig = sg;
    const ok = (x, z) => habitat.paintable(x, z), key = (x, z) => `${Math.floor(x / U)},${Math.floor(z / U)}`, path = {}, recs = [], at = [];
    const ways = habitat.ways ?? [], wayP = (x, z) => ways.reduce((b, p) => (p.x - x) ** 2 + (p.z - z) ** 2 < (b.x - x) ** 2 + (b.z - z) ** 2 ? p : b, ways[0]);
    const wayD = (x, z) => { const p = wayP(x, z); return p ? Math.hypot(p.x - x, p.z - z) : 99; }; // the board's own path (meadow)
    const shade = (x, z, m) => natSpots.some(o => !o.open && Math.hypot(o.x - x, o.z - z) < o.r + m); // by a tree, bush or rock
    const room = (x, z) => ok(x, z) && !shade(x, z, 3) && [0, 1, 2, 3, 4, 5, 6, 7].every(i => ok(x + 3.5 * Math.cos(i * 0.785), z + 3.5 * Math.sin(i * 0.785)));
    const dry = (ax, az, bx, bz) => { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.6); for (let i = 0; i <= n; i++) if (!ok(ax + (bx - ax) * i / n, az + (bz - az) * i / n)) return false; return true; };
    const [x0, x1, z0, z1] = base, mx = (x0 + x1) / 2;
    for (let d = 0; d < stage; d++) {
      const r = rnd(1009 + d * 7919 + habId.length * 31), from = at[d - 1] ?? [mx, z1 - 4]; let c = null; // the first: near the front middle
      for (let t = 0; t < 160 && !c; t++) { const a = r() * 6.283, m = 10 + r() * 8, x = t < 100 ? from[0] + Math.cos(a) * m : x0 + 6 + r() * (x1 - x0 - 12), z = t < 100 ? from[1] + Math.sin(a) * m : z0 + 6 + r() * (z1 - z0 - 12);
        if (x > x0 + 5 && x < x1 - 5 && z > z0 + 5 && z < z1 - 5 && room(x, z) && wayD(x, z) > 5 && at.every(([px, pz]) => Math.hypot(px - x, pz - z) > 9) && (t >= 50 || dry(from[0], from[1], x, z))) c = [x, z]; }
      if (!c) continue; at[d] = c;
      // the trail: from this drift's edge to the last one's or the board's own path, whichever is nearer (the first: the path, or
      // towards the front), bowed to one side, a cell at a time (side by side, so it joins up); stops at water or the path
      const wp = ways.length && wayP(...c), toWay = wp && (!at[d - 1] || Math.hypot(wp.x - c[0], wp.z - c[1]) < Math.hypot(from[0] - c[0], from[1] - c[1]));
      const [ax, az] = toWay ? [wp.x, wp.z] : from, [bx, bz] = c, L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, bow = (r() < 0.5 ? -1 : 1) * (1.5 + r() * 2);
      let last = null;
      for (let s = L - 2.5; s >= (toWay || !at[d - 1] ? 0 : 3); s -= 0.3) { const k = s / L, w = bow * Math.sin(k * Math.PI), x = ax + ux * s - uz * w, z = az + uz * s + ux * w; if (!ok(x, z) || wayD(x, z) < 1.4) break;
        const cx = Math.floor(x / U), cz = Math.floor(z / U); if (last && last[0] !== cx && last[1] !== cz && ok((cx + 0.5) * U, (last[1] + 0.5) * U)) path[`${cx},${last[1]}`] ??= WAY; path[`${cx},${cz}`] = WAY; last = [cx, cz]; }
      if (WAY === 2) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const x = bx + i * U, z = bz + j * U; if (i * i + j * j <= 5 && ok(x, z) && wayD(x, z) > 1.6) path[key(x, z)] ??= 4; } // 꽃밭 under it
      const pal = GROW_PAL[d % GROW_PAL.length], pal2 = GROW_PAL[(d + 1) % GROW_PAL.length], q = r() * 3.14, cq = Math.cos(q), sq = Math.sin(q);
      for (let k = 0; k < 28; k++) { const a = r() * 6.283, m = 3.4 * Math.sqrt(r()), ex = Math.cos(a) * m * 1.35, ez = Math.sin(a) * m * 0.8, x = bx + ex * cq - ez * sq, z = bz + ex * sq + ez * cq;
        const v = 6 * Math.floor(r() * 999) + (k % 4 === 3 ? pal2 : pal), rot = r() * 6.283;
        if (ok(x, z) && path[key(x, z)] !== WAY && wayD(x, z) > 1.6 && !shade(x, z, 0.9) && props.every(p => Math.hypot(p.x * U - x, p.z * U - z) > PR[p.prop].r * SZ(p) + 0.6)) recs.push({ uid: `grow${d}_${k}`, prop: 'wildflowers', x: x / U, z: z / U, rot, s: 1, v }); }
    }
    grown.set(growRecs = recs); const ps = JSON.stringify(path);
    if (ps !== JSON.stringify(growPaint)) { growPaint = path; habitat.ground?.setPaint({ ...growPaint, ...paintNow }, trailPaint); grassDirty = true; }
  }
  // 17-3 정원이 숨 쉬어요 (game/wild.js): where each may grow, sent to the game when it changes (never on paint, the 66-2 trail, a
  // prop, a rail, a fence, the board's own path or things; flowers only round flowers, moss in the shade of the big trees and
  // props, reeds where the ground meets the water, lilies on the pond near its edge); what has grown (wildLayer.js); the worn
  // ways (trailPaint); the animals' steps (tick: a cell entered, on dry open ground, guests not counted), sent every 30 s
  const wild = wildLayer(scene, habitat.ctx.heightAt, U, habitat.ctx.water), wildOn = habId !== 'dino' && habId !== 'yard' && !!habitat.paintable;
  let wildH = null, wildV = '', wildSig = '', wildSent = '', wildT = 0, wildBugs = [], wildFlies = null, lilyK = 0, stepAt = 0, sendAt = 0;
  const steps = {}, stepWho = {}, inCell = new WeakMap(), bare = new Map(); // bare: a cell of the board's own dirt or sand (no grass to wear; not on the snow board)
  const shore = new Map(); // a cell's ground and water, worked out once (they never change while this board lives; 땅 넓히기 builds it again): hi too high, wet, r1 water within 1.3 m, r2 dry within 2.6 m
  const bareAt = k => { if (habId === 'snow' || !habitat.ground?.bare) return false; if (!bare.has(k)) { const [i, j] = k.split(',').map(Number); bare.set(k, habitat.ground.bare((i + 0.5) * U, (j + 0.5) * U)); } return bare.get(k); };
  const flushSteps = () => { if (!Object.keys(steps).length) return; ui.onWalk?.(habId, { ...steps }, { ...stepWho }); for (const k in steps) delete steps[k]; for (const k in stepWho) delete stepWho[k]; };
  function wildCells() {
    const key = (i, j) => `${i},${j}`, mid = i => (i + 0.5) * U, ij = k => k.split(',').map(Number), [x0, x1, z0, z1] = open;
    const I0 = Math.floor(x0 / U), I1 = Math.floor(x1 / U), J0 = Math.floor(z0 / U), J1 = Math.floor(z1 / U), inB = (i, j) => i >= I0 && i <= I1 && j >= J0 && j <= J1;
    const ways = habitat.ways ?? [], wayOff = (x, z, m) => ways.every(p => (p.x - x) ** 2 + (p.z - z) ** 2 > m * m); // farther than m from all the board's own path points
    const wet = (x, z) => x > x0 + 1.2 && x < x1 - 1.2 && z > z0 + 1.2 && z < z1 - 1.2 && habitat.floor(x, z) > habitat.ctx.heightAt(x, z) + 0.06, W = habitat.ctx.water; // the board's rim rounds down (edgeRound, 1.2 m) and off it the ground drops away: not water
    const user = k => paintNow[k] != null || growPaint[k] === WAY; // the player's paint, or the 66-2 오솔길
    const clear = (x, z, m, but) => D.list.every(o => o === but || (o.nat && o.open) || Math.hypot(o.x - x, o.z - z) > o.r + m) && habitat.solid.every(o => Math.hypot(o.x - x, o.z - z) > (o.r || 0) + m);
    const src = new Map(), add = (x, z, c) => { const k = key(Math.floor(x / U), Math.floor(z / U)); if (c && !src.has(k)) src.set(k, c); };
    for (const p of propList) if (p.placed && p.hab === habId) {
      if (p.nat && p.prop === 'wildflowers' && natSpots.some(o => o.uid === p.uid)) add(p.x * U, p.z * U, colOf('wildflowers', p.v));
      else if (!p.nat && PR[p.prop] && p.on == null && p.uid !== ed?.uid) add(p.x * U, p.z * U, colOf(p.prop, 0, p.uid));
    }
    for (const r of growRecs) add(r.x * U, r.z * U, colOf('wildflowers', r.v));
    const seeds = [...src.keys(), ...Object.keys(wildH?.g ?? {}).filter(k => wildH.g[k][0] === 'f')].map(ij), near = new Map();
    for (const [si, sj] of seeds) for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const k = key(si + a, sj + b), d = Math.max(Math.abs(a), Math.abs(b)); if (inB(si + a, sj + b) && !(near.get(k) <= d)) near.set(k, d); }
    const f = []; for (const [k] of [...near].sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : 1))) { if (f.length >= WILD.keep.f) break; const [i, j] = ij(k), x = mid(i), z = mid(j); // nearest first: the rest are never looked at
      if (!user(k) && habitat.paintable(x, z) && wayOff(x, z, 1.6) && natSpots.every(o => !o.open || Math.hypot(o.x - x, o.z - z) > o.r * 0.8) && D.placeable(x, z, 0.5)) f.push(k); }
    const shade = new Map(), big = [...natSpots.filter(o => !o.open && ['tree', 'snowpine', 'treefern'].includes(o.prop)),
      ...[...placed.values()].filter(e => !e.top && !e.rail && !e.spot.water && !e.spot.open && e.spot.r >= 1.4).map(e => e.spot)];
    if (habId !== 'snow') for (const o of big) { const lo = o.nat ? o.r * 0.45 : o.r + 0.15, hi = o.r + 1.1;
      for (let i = Math.floor((o.x - hi) / U); i <= Math.floor((o.x + hi) / U); i++) for (let j = Math.floor((o.z - hi) / U); j <= Math.floor((o.z + hi) / U); j++) {
        const x = mid(i), z = mid(j), d = Math.hypot(o.x - x, o.z - z), k = key(i, j);
        if (d >= lo && d <= hi && !shade.has(k) && inB(i, j) && !user(k) && habitat.paintable(x, z) && !wet(x, z) && wayOff(x, z, 1.2) && clear(x, z, 0.2, o)) shade.set(k, d - lo); } }
    const s = [...shade].sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : 1)).slice(0, WILD.keep.s).map(([k]) => k), e = [], w = [];
    const ring = (x, z, R) => [0, 1, 2, 3, 4, 5, 6, 7].map(n => wet(x + R * Math.cos(n * 0.785), z + R * Math.sin(n * 0.785)));
    if (habId !== 'snow') for (let i = I0; i <= I1; i++) for (let j = J0; j <= J1; j++) { const x = mid(i), z = mid(j), k = key(i, j), t = shore.get(k) ?? shore.set(k, {}).get(k);
      if (t.hi ??= habitat.ctx.heightAt(x, z) > W + 0.6) continue;
      if (!(t.wet ??= wet(x, z))) { if (e.length < WILD.keep.e && (t.r1 ??= ring(x, z, 1.3).some(Boolean)) && !user(k) && wayOff(x, z, 1.8) && clear(x, z, 0.5)) e.push(k); }
      else if (w.length < WILD.keep.w && D.placeable(x, z, 0.5, true) && (t.r2 ??= ring(x, z, 2.6).some(v => !v))) w.push(k); }
    return { f, s, e, w, src: [...src].slice(0, WILD.keep.src) };
  }
  function wildGround() { // again when the board, the props, the paint or the flowers changed (a moment after the last change)
    if (!wildOn || !active) return;
    const sg = `${natSig}|${growSig}|${paintSig}|${[...placed.values()].map(e => e.sig + e.prop).join(';')}|${ed?.uid ?? ''}|${wildH ? Object.keys(wildH.g).filter(k => wildH.g[k][0] === 'f').join(';') : '-'}`;
    if (sg === wildSig) return; wildSig = sg; clearTimeout(wildT);
    wildT = setTimeout(() => { if (!active) { wildSig = ''; return; } const c = wildCells(), js = JSON.stringify(c); if (js !== wildSent) { wildSent = js; ui.onWild?.(habId, c); } }, 400);
  }
  // H: game/wild.js S.wild.h[habId] (null: 「정원이 자라요」 off, none drawn), today: S.wild.d
  function syncWild(H, today) {
    if (!wildOn || !active) return;
    const v = H ? `${H.v}|${today}|${paintSig}` : 'off'; if (v !== wildV) { wildV = v; wildH = H;
      wild.set(H?.g, today); trailPaint.at = {};
      for (const [k, p] of trailsOf(H, paintNow)) trailPaint.at[k] = 0.45 + 0.4 * Math.min(1, Math.max(0, p - WILD.stay) / 4); // faint, deeper where walked more (every worn cell loses its grass blades: hideGrass from 0.45)
      habitat.ground?.setPaint({ ...growPaint, ...paintNow }, trailPaint); grassDirty = true; renderer.shadowMap.needsUpdate = true;
      // the signs (no score): more flowers, more butterflies; much grown, fireflies at night; more lilies, more frogs
      const g = Object.entries(H?.g ?? {}), bloom = g.filter(([, x]) => x[0] === 'f' && today - x[2] >= WILD.bud), lush = bloom.length + g.filter(([, x]) => 'mur'.includes(x[0])).length;
      wildBugs = bloom.length < 5 ? [] : [{ id: 'wild', spots: bloom.filter((_, i) => i % 5 === 0).slice(0, 8).map(([k]) => { const [i, j] = k.split(',').map(Number), x = (i + 0.5) * U, z = (j + 0.5) * U; return { x, y: habitat.ctx.heightAt(x, z), z, r: 0.4, h: 0.5 }; }) }];
      syncSets(); lilyK = Math.min(1, g.filter(([, x]) => x[0] === 'l').length / 12);
      const n = lush < 8 ? 0 : Math.min(30, Math.round(lush * 0.4 / 4) * 4);
      if (n !== (wildFlies?.n ?? 0)) { if (wildFlies) { scene.remove(wildFlies.pts); wildFlies.pts.geometry.dispose(); wildFlies.pts.material.map.dispose(); wildFlies.pts.material.dispose(); }
        const at = g.filter(([, x]) => x[0] !== 'l').map(([k]) => k.split(',').map(Number));
        wildFlies = n ? Object.assign(fireflies(scene, habitat.ctx, n, () => { const [i, j] = at[Math.floor(Math.random() * at.length)]; return [(i + Math.random()) * U, (j + Math.random()) * U]; }), { n }) : null; }
    }
    wildGround();
  }
  // may a fence or wall go in the cell at x, z: nothing standing there (props, the board's own, animals), so none is walled in
  const standOk = (x, z) => D.list.every(o => o.line || o.water || Math.hypot(o.x - x, o.z - z) > (o.open && !o.rail ? 0.4 : o.r) + 0.2)
    && habitat.solid.every(o => Math.hypot(o.x - x, o.z - z) > (o.r || 0) + 0.2) && free(habitat.ctx.crowd, { x, z, yaw: 0, r: 1.1, seg: [0, 0] }, x, z);
  // 28-6 지형 도장: the placed stamps here (and the held one, where it may go) in stamps.js, so the layout's heightAt has them; the
  // ground where one came or went shaped again, the grass and the board's own flowers and trees there set on it again
  let stampSig = '[]';
  function syncStamps() {
    const st = propList.filter(p => p.placed && p.hab === habId && !p.nat && PR[p.prop]?.stamp && p.uid !== ed?.uid).map(p => ({ x: p.x * U, z: p.z * U, r: PR[p.prop].r, h: PR[p.prop].stamp }));
    if (ed?.P.stamp && ed.ok) st.push({ x: ed.x, z: ed.z, r: ed.P.r, h: ed.P.stamp });
    const sg = JSON.stringify(st); if (sg === stampSig) return; stampSig = sg;
    const key = s => `${s.x},${s.z},${s.r},${s.h}`, now = new Set(st.map(key)), was = new Set(stamps.map(key)), box = [Infinity, Infinity, -Infinity, -Infinity];
    for (const s of [...stamps.filter(s => !now.has(key(s))), ...st.filter(s => !was.has(key(s)))]) { box[0] = Math.min(box[0], s.x - s.r); box[1] = Math.min(box[1], s.z - s.r); box[2] = Math.max(box[2], s.x + s.r); box[3] = Math.max(box[3], s.z + s.r); }
    stamps.splice(0, stamps.length, ...st); habitat.ground?.reshape(box); grassDirty = true; renderer.shadowMap.needsUpdate = true;
    if (natSpots.some(o => o.x > box[0] - o.r && o.x < box[2] + o.r && o.z > box[1] - o.r && o.z < box[3] + o.r)) natSig = null; // syncNat: their heights again
    if (glows) { syncGlow(); if (YARD) syncLines(); } // 195 B-8: the pools of light and the lines on the new ground (194-7 review)
  }
  function syncNat(list) {
    // inbox 42 C2: a wildflower patch under a placed prop (on land) is not drawn while the prop stands there (placeable lets props over them)
    const props = list.filter(p => p.placed && p.hab === habId && !p.nat && PR[p.prop] && !PR[p.prop].water && p.on == null), under = p => NAT[p.prop].open && props.some(q => Math.hypot(q.x - p.x, q.z - p.z) * U < PR[q.prop].r * SZ(q));
    const nats = list.filter(p => p.nat && p.placed && p.hab === habId && NAT[p.prop] && p.uid !== ed?.uid && !under(p)), sg = nats.map(p => `${p.uid},${p.x},${p.z},${p.rot}`).join(';');
    if (sg === natSig) return; natSig = sg;
    for (const b of natBodies) habitat.ctx.crowd.delete(b);
    for (const o of natSpots) { const i = D.list.indexOf(o); if (i >= 0) D.list.splice(i, 1); if (o.twin?.on) scene.remove(o.twin.g); }
    for (const r of natRoofs) habitat.ctx.shelter.splice(habitat.ctx.shelter.indexOf(r), 1);
    const fades = nature.set(nats);
    natSpots = nats.map(p => { const N = NAT[p.prop], k = p.s || 1; return { x: p.x * U, z: p.z * U, r: N.r * k, h: N.h * k, open: !!N.open, nat: 1, prop: p.prop, uid: p.uid, fade: N.open ? null : fades.get(p.uid) }; }); // a flower patch never fades
    natRoofs = natSpots.filter(o => o.prop === 'tree' && o.h >= 3 && o.z > -22 * U).map(o => ({ x: o.x, z: o.z, r: o.r, cover: treeCover(o.h / 4.8) })); // as the trees in ctx.shelter were
    // 344 B: a rock or a bush is a crowd.js body as a placed prop is, so they go round it. walkable lets animals over a small one (r 0.9 or less) and keeps only
    // their middle off a big one: a cow walked through a rock (meadow 통과 201), a T. rex's long body into one (dino). Trees: their trunks are far inside walkable's ring
    natBodies = natSpots.filter(o => o.prop === 'rock' || o.prop === 'bush').map(o => ({ x: o.x, z: o.z, yaw: 0, r: o.r, seg: [0, 0] })); for (const b of natBodies) habitat.ctx.crowd.add(b);
    D.list.push(...natSpots); habitat.ctx.shelter.push(...natRoofs); habitat.ctx.bushes = natSpots.filter(o => o.prop === 'bush'); // 17-1 겁쟁이 (walk.js hide)
    habitat.ground?.setNatAO(natSpots.filter(o => !o.open)); grassDirty = true; renderer.shadowMap.needsUpdate = true;
  }
  // 344 B: a prop's foot (its lowest vertices, within 0.02 of its lowest, one a 5 cm cell, at most 128), in its own unscaled space, once per model
  const footOf = o => o.userData.foot ??= (() => { const V = [], v = new THREE.Vector3(); let lo = 1e9, hi = -1e9; o.updateMatrixWorld(true); const inv = o.matrixWorld.clone().invert();
    o.traverse(m => { if (!m.isMesh || m.isSprite || m.isInstancedMesh || m.userData.dome) return; for (let q = m; q && q !== o; q = q.parent) if (!q.visible || q.userData.moves) return; // not a hidden or moving part (the bubbles' spheres, the balloon's ropes before their first tick)
      const A = m.geometry.attributes.position, M = inv.clone().multiply(m.matrixWorld);
      for (let i = 0; i < A.count; i++) { v.fromBufferAttribute(A, i).applyMatrix4(M); V.push([v.x, v.y, v.z]); lo = Math.min(lo, v.y); hi = Math.max(hi, v.y); } });
    const F = [...new Map(V.filter(p => p[1] < lo + 0.02).map(p => [`${Math.round(p[0] * 20)},${Math.round(p[2] * 20)}`, p])).values()]; return Object.assign(F.filter((p, i) => i % Math.ceil(F.length / 128) === 0), { h: V.length ? hi - lo : 0 }); })(); // one a 5 cm cell (a cylinder's cap repeats its middle); h: its height (0 when all of it moves: the ball)
  // 344 B: on a slope a prop stands on the lowest ground under its foot (it was the ground under its middle: the low side floated, barn 0.43),
  // sunk no deeper than a third of its height under its middle or 0.3 m for a low one (on a cliff the lowest ground buried a windmill 3.6 m, a slide's stairs 1.9 m; a shell row floated 7 cm at a third)
  const footY = (obj, x, z, rot) => standY(footOf(obj), D.y, x, z, rot, obj.scale.x, obj.scale.z); // 344 B review M3: and never more than 0.6 m (a barn sank 2.26 m); 510: land.js, a mirrored one (scale.x < 0) as its mirror image
  const putProp = (obj, x, z, rot, P) => { obj.position.set(x, P.water || P.stamp != null ? D.y(x, z, P.water) : footY(obj, x, z, rot), z); obj.rotation.y = rot;
    if (P.stamp) for (const c of obj.children) { const u = c.userData, cx = c.position.x, cz = c.position.z; u.y0 ??= c.position.y; // 28-6: each flower or rock on the ground under it;
      c.position.y = u.flat ? u.y0 - bump(x, z) : u.y0 + D.y(...childAt(cx, cz, x, z, rot, obj.scale.x, obj.scale.z)) - obj.position.y; } }; // flat (the dome, the water): from the ground round it; 510: land.js childAt, with its scale (a mirrored one)
  // 28-5: a prop's look as saved (c: its colour, sz: its size) and its size factor; the ground under what stands on top spot k of h
  const SZ = r => sizeF(r?.P ?? PR[r?.prop], r?.sz); // r: a record, or ed (its P)
  const build = (P, r) => { if (P.ring) { const g = new THREE.Group(); for (const [x, z, q] of RING) { const o = D.model('railcurve'); o.position.set(x, 0, z); o.rotation.y = q * Math.PI / 2; g.add(o); } return g; } // inbox 37 작은 고리
    const o = D.model(P.id), c = r?.c && paletteOf(P)?.[r.c]?.[1]; if (c) recolor(o, c, P.pal === 'wood'); const f = SZ(r); if (f !== 1) o.scale.multiplyScalar(f); o.traverse(m => { if (m.userData.dome) m.visible = false; }); return o; }; // 28-6: the ground is the stamp's shape
  // 344 B review H2: what stands on top of h stands on where h really is (footY may have sunk it under the ground at its middle; the
  // ground there is only for one not placed yet). seatY: the drag, the load (syncProps: hosts first) and a 미리보기 on a placed one
  const hostY = h => placed.get(h.uid)?.obj.position.y ?? D.y(h.x * U, h.z * U, PR[h.prop].water);
  const seatY = (h, k) => hostY(h) + topAt(h, k).y; // inbox 42 A: a prop's height is in metres (only x, z are saved in U)
  const disown = obj => obj?.traverse(o => { if (o.geometry?.userData.own) o.geometry.dispose(); if (o.material?.userData?.own) o.material.dispose(); }); // 195 B-10b M2: what build() made for this model alone (toyKit merge, recolor and drape copies); shared ones carry no mark
  // 363 (344 B Q15 가): a prop's own height (footOf h, unscaled), from a model built once for it and let go; steep: a tall one (land.js
  // tooSteep: over 2 m) may not be put down anew on ground steeper than 0.5/m (fits: the held one, its 빨간 표시; fitAll: a layout code)
  const HGT = {}, htOf = P => HGT[P.id] ??= (() => { const o = D.model(P.id), h = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()).y; disown(o); return h; })(); // review 1: all of it (footOf leaves out the moving parts: a carousel's roof, a balloon came to 0.3 m)
  const steep = (P, x, z, f = 1) => PR[P.id] === P && !P.water && P.stamp == null && !P.rail && !(ed?.home && ed.P === P && f <= ed.home.f && Math.hypot(x - ed.home.x, z - ed.home.z) < U) && tooSteep(htOf(P) * f, D.y, x, z, P.r * f); // review 5: one saved there before may go back to its own spot (no bigger)
  const unplace = e => { scene.remove(e.obj); disown(e.obj); for (const b of e.bodies) habitat.ctx.crowd.delete(b); for (const o of [e.spot, ...e.more ?? []]) { const i = D.list.indexOf(o); if (i >= 0) D.list.splice(i, 1); } if (e.roof) habitat.ctx.shelter.splice(habitat.ctx.shelter.indexOf(e.roof), 1); if (e.spot.twin?.on) scene.remove(e.spot.twin.g);
    const st = e.obj.userData.play, i = habitat.ctx.play.indexOf(st); if (st) st.gone = true; if (i >= 0) habitat.ctx.play.splice(i, 1); }; // 28-2: whoever is on it gets off
  // a placed prop's crowd.js bodies: itself, or (open: walked over or under) only its model's posts (userData.posts, turned with it)
  const bodiesOf = (P, obj, x, z, rot, f = 1) => !P.open ? [{ x, z, yaw: 0, r: P.r * f, seg: [0, 0] }] // 28-5 f: its size
    : (obj.userData.posts || []).map(([px, pz]) => ({ x: x + (px * Math.cos(rot) + pz * Math.sin(rot)) * f, z: z + (-px * Math.sin(rot) + pz * Math.cos(rot)) * f, yaw: 0, r: 0.15, seg: [0, 0] }));
  // 23-2: a spot just outside each gap between an open prop's posts, d from its middle: walk.js goes in from there (straight at it, a post was in the way)
  const mouths = (bs, x, z, d) => { const A = bs.map(b => Math.atan2(b.z - z, b.x - x)).sort((a, b) => a - b);
    return A.map((a, i) => (a + (i ? A[i - 1] : A[A.length - 1] - 2 * Math.PI)) / 2).map(g => [x + Math.cos(g) * d, z + Math.sin(g) * d]); };
  // 24-2: the 미리보기 of a 꾸미기 code (S.ghost: props not owned yet), see-through, only while decorating; nothing stands on them
  const ghosts = new THREE.Group(); ghosts.visible = false; scene.add(ghosts);
  let ghostNow = [], ghostSig = '[]';
  const seeThrough = m => Object.assign(m.clone(), { transparent: true, opacity: 0.42, depthWrite: false });
  function syncGhosts(list) {
    const sg = JSON.stringify(list); if (sg === ghostSig) return; ghostSig = sg; ghostNow = list;
    for (const o of [...ghosts.children]) { ghosts.remove(o); disown(o); o.traverse(m => { if (m.material) [m.material].flat().forEach(x => x.dispose()); }); } // 195 B-10b M5: its geometry too
    const base = new Map(); // a 미리보기's y, for one on top of it
    for (const g of list) {
      const P = PR[g.prop]; if (!P) continue;
      const obj = build(P, g); obj.traverse(o => { o.castShadow = o.receiveShadow = false; if (o.material) o.material = Array.isArray(o.material) ? o.material.map(seeThrough) : seeThrough(o.material); });
      if (D348 && g.fl === 1 && flips(P) && !obj.userData.play) obj.scale.x *= -1; // 515: 좌우 뒤집기 (rules.js importLayout keeps it on a 미리보기), before putProp as syncProps
      putProp(obj, g.x * U, g.z * U, g.rot, P); obj.traverse(m => { if (m.userData.dome) m.visible = true; }); ghosts.add(obj); // 28-6: a stamp's shape
      if (g.y == null) { base.set(g, obj.position.y); continue; } // 28-5 y: on top of another prop (rules.js: at its top spot), placed or a 미리보기 (before it in the list)
      const h = [...propList.filter(q => placed.has(q.uid)), ...list.filter(q => base.has(q))].find(h => PR[h.prop]?.top?.some((t, k) => { const s = topAt(h, k); return Math.abs(s.x - g.x) < 1e-3 && Math.abs(s.z - g.z) < 1e-3; }));
      obj.position.y = (h ? placed.get(h.uid)?.obj.position.y ?? base.get(h) : obj.position.y) + g.y;
    }
  }
  // 24-2: may each of items ({ prop, x, z } as saved) stand on the board as it is now, as if nothing were placed yet (each one let in
  // counts for those after it). The layout's decor list is emptied for the check and put back.
  // 26-6: skip (a Set of uids): the rest of the board stays, only those spots are left out (a group moved or turned together)
  function fitAll(items, skip) {
    const keep = D.list.splice(0); if (skip) D.list.push(...keep.filter(o => !skip.has(o.uid)));
    try {
      return items.map(it => {
        const N = NAT[it.prop], P = N ?? PR[it.prop]; if (!P) return false; if (it.sl) return true; // 28-5: on top of another prop (rules.js seats it)
        const x = it.x * U, z = it.z * U, home = !skip && N && natSpots.find(o => o.prop === it.prop && Math.hypot(o.x - x, o.z - z) < 0.5 * U); // a tree etc. where this board grew one: it stays (not for a group moved: it is checked like a prop)
        const r = N ? N.r * (it.s || 1) : P.r * SZ(it), ok = !!home || (P.rail ? railFits(P, x, z, it.rot ?? 0, true) : D.placeable(x, z, r, !!P.water) && (!!N || !steep(P, x, z, SZ(it)))); // 363 Q15: a code's tall prop not onto a steep bank
        if (ok) D.list.push(...P.rail ? railSpots(P, x, z, it.rot ?? 0) : [{ x, z, r: home ? home.r : r, water: !!P.water, open: !!P.open, nat: N ? 1 : 0 }]); return ok;
      });
    } finally { D.list.splice(0, D.list.length, ...keep); }
  }
  // inbox 42 A: after the board grew (rules.js to11 sets S.refit), each placed prop of this board that no longer fits (in water,
  // a wall, off the board, on another) goes to the nearest spot it fits; a rail piece goes with its loop, by whole tiles; none:
  // into storage. Checked one by one as fitAll, the board's own trees and fences staying. -> [{ uid, x, z } (saved) | { uid, off }]
  function refit(list) {
    const mine = list.filter(p => p.placed && p.hab === habId && !p.nat && PR[p.prop] && p.on == null), out = [];
    const keep = D.list.splice(0); D.list.push(...keep.filter(o => S186 ? o.uid == null && !o.nat : o.nat || o.uid == null)); // 194 0-2: the natives too are planned (plan186)
    const spotsOf = (P, p, x, z) => P.rail ? railSpots(P, x, z, p.rot ?? 0) : [{ x, z, r: P.r * SZ(p), water: !!P.water, open: !!P.open }];
    const fit = (p, x, z) => { const P = PR[p.prop]; return P.rail ? railFits(P, x, z, p.rot ?? 0, true) : D.placeable(x, z, P.r * SZ(p), !!P.water); };
    try {
      const rails = mine.filter(p => PR[p.prop].rail), loops = []; // rail pieces in touching groups (a tile apart)
      for (const p of rails) { const near = loops.filter(g => g.some(q => Math.hypot((q.x - p.x) * U, (q.z - p.z) * U) < TILE * 1.6)); const g = [p, ...near.flat()]; for (const n of near) loops.splice(loops.indexOf(n), 1); loops.push(g); }
      for (const g of loops) { // as it is, else moved by whole tiles, rings out to 3
        let done = false;
        for (let r = 0; r <= 3 && !done; r++) for (let i = -r; i <= r && !done; i++) for (let j = -r; j <= r && !done; j++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
          const at = g.map(p => [p.x * U + i * TILE, p.z * U + j * TILE]), n0 = D.list.length;
          if (g.every((p, k) => { const ok = fit(p, ...at[k]); if (ok) D.list.push(...spotsOf(PR[p.prop], p, ...at[k])); return ok; })) { done = true; if (i || j) g.forEach((p, k) => out.push({ uid: p.uid, x: +(at[k][0] / U).toFixed(4), z: +(at[k][1] / U).toFixed(4) })); }
          else D.list.length = n0; }
        if (!done) for (const p of g) out.push({ uid: p.uid, off: true });
      }
      if (S186) { // 194 0-2 9-2: grown props and natives (auto: where the board planted it; else the player's, moved not put away), within 6 cells
        const auto = p => habitat.natives?.list.some(n => n.prop === p.prop && Math.abs(n.x / U - p.x) < 0.006 && Math.abs(n.z / U - p.z) < 0.006);
        const sp = p => spots.length && onSpots(p); D.list.push(...mine.filter(sp).map(p => ({ x: p.x * U, z: p.z * U, r: PR[p.prop].r * SZ(p), water: !!PR[p.prop].water }))); // 194 0-5: one on its 꾸미기 자리 stays there
        const items = [...mine.filter(p => !PR[p.prop].rail && !sp(p)).map(p => ({ uid: p.uid, x: p.x * U, z: p.z * U, r: PR[p.prop].r * SZ(p), water: !!PR[p.prop].water })),
          ...list.filter(p => p.placed && p.hab === habId && p.nat && NAT[p.prop]).map(p => ({ uid: p.uid, x: p.x * U, z: p.z * U, r: NAT[p.prop].r * (p.s || 1), nat: 1, open: !!NAT[p.prop].open, auto: auto(p) }))];
        for (const m of plan186(items, (x, z, r, w) => D.placeable(x, z, r, w), 6 * 1.5)) out.push(m.off ? m : { uid: m.uid, x: +(m.x / U).toFixed(4), z: +(m.z / U).toFixed(4) });
      } else for (const p of mine) { if (PR[p.prop].rail) continue;
        let x = p.x * U, z = p.z * U;
        if (!fit(p, x, z)) { [x, z] = nearest((x, z) => fit(p, x, z), [x, z], 150); if (!fit(p, x, z)) { out.push({ uid: p.uid, off: true }); continue; } out.push({ uid: p.uid, x: +(x / U).toFixed(4), z: +(z / U).toFixed(4) }); }
        D.list.push(...spotsOf(PR[p.prop], p, x, z));
      }
    } finally { D.list.splice(0, D.list.length, ...keep); }
    return out;
  }
  // 17-2 동물 작품: bare ground for one of radius r, the nearest the view's middle: nothing placed, no paint (paths, fences, sand),
  // none of the board's own things (wildflower patches too), not on rails, walkable all round it (the animals' ways stay);
  // also: [x, z, r] taken just now (saved units). [x, z] in saved units, or null (no room)
  function artSpot(r, also = []) {
    const painted = (x, z, d) => { for (let i = Math.floor((x - d) / U); i <= Math.floor((x + d) / U); i++) for (let j = Math.floor((z - d) / U); j <= Math.floor((z + d) / U); j++) if (paintAt(`${i},${j}`)) return true; return false; };
    const ok = (x, z) => D.placeable(x, z, r + 0.5) && free(habitat.ctx.crowd, { x, z, yaw: 0, r: r + 0.3, seg: [0, 0] }, x, z) && !painted(x, z, r + 0.6)
      && natSpots.every(o => Math.hypot(o.x - x, o.z - z) > o.r + r + 0.3) && also.every(([ax, az, ar]) => Math.hypot(ax * U - x, az * U - z) > ar + r + 1)
      && [...Array(12).keys()].every(k => habitat.ctx.walkable(x + Math.cos(k * Math.PI / 6) * (r + 1.1), z + Math.sin(k * Math.PI / 6) * (r + 1.1)));
    for (const [ax, az] of spots.length ? ART_SPOTS[habId] || [] : []) if (ok(ax * U, az * U)) return [ax, az]; // 194 0-5: a free 작품 자리 first
    const [x, z] = nearest(ok, [controls.target.x, controls.target.z], 30);
    return ok(x, z) ? [+(x / U).toFixed(4), +(z / U).toFixed(4)] : null;
  }
  function syncProps(list = propList, paint = paintNow, ghost = ghostNow, grow = growNow, sc = scNow) { // 195 B-8 1-2 sc: S.scatter (the yard)
    // 28-7: a board put aside (the map, or 땅 넓히기 building the next board on the same shared layout lists) does not sync;
    // play.attach -> draw syncs it again when it is back. Before, the old board pushed its nature spots into the new board's list (unseen blockers)
    if (!active) return;
    propList = list; spotPaint(); syncStamps(); syncNat(list); growNow = grow; syncGrow(grow, list); // 66-2
    const ps = JSON.stringify(paint || {}); if (ps !== paintSig) { paintSig = ps; paintNow = paint || {}; habitat.ground?.setPaint({ ...growPaint, ...paintNow }, trailPaint); syncLines(); grassDirty = true; }
    scat?.set(scNow = sc || [], paintNow);
    const want = new Map(list.filter(p => p.placed && p.hab === habId && !p.nat && PR[p.prop] && p.uid !== ed?.uid && (p.on == null || p.on !== ed?.uid)).map(p => [p.uid, p])); // 28-5: what stands on the held one goes with it
    let sigOf = r => `${r.x},${r.z},${r.rot},${r.c || 0},${r.sz || 0},${r.on ?? ''},${r.sl ?? ''}${yd && r.on == null ? ',' + wallTop(r.x * U, r.z * U) : ''}`;
    // <d348>
    if (D348) { const s0 = sigOf; sigOf = r => s0(r) + (r.fl === 1 ? ',f' : ''); } // 좌우 뒤집기: rebuilt when it flips
    // </d348>
    let changed = false;
    for (const [uid, e] of placed) { const r = want.get(uid); if (!r || sigOf(r) !== e.sig) { unplace(e); placed.delete(uid); changed = true; } }
    for (const [uid, r] of [...want].sort(([, a], [, b]) => (a.on != null) - (b.on != null))) if (!placed.has(uid)) { // 344 B review H2: what is under first (seatY reads where it stands)
      const P = PR[r.prop], obj = build(P, r), x = r.x * U, z = r.z * U, f = SZ(r), h = r.on != null && list.find(o => o.uid === r.on);
      const wt = !h && P.small && wallTop(x, z); // 195 B-8 1-2: a small one on a 돌담 cell stands on its top (no body, no spot: the wall's spot keeps others off)
      const fl = D348 && r.fl === 1 && flips(P) && !obj.userData.play; if (fl) obj.scale.x *= -1; // 좌우 뒤집기 before putProp: footY reads the mirrored foot (510 검수 1차); not a play prop or one with top spots (play.js W, rules.js topAt know no mirror)
      putProp(obj, x, z, r.rot, P); if (P.rail) drape(obj, P, x, z, r.rot); if (h) obj.position.y = seatY(h, r.sl); else if (wt) obj.position.y = wt; scene.add(obj);
      const bodies = h || wt ? [] : bodiesOf(P, obj, x, z, r.rot, f), un = P.open && obj.userData.under; // 28-5: one on top of another: no body, no spot of its own on the ground
      const tall = new THREE.Box3().setFromObject(obj).max.y - obj.position.y, cv = P.cover === 'side' ? { y: tall, core: P.r * f, r: Infinity, side: true } : P.cover ? { y: P.cover[0] * f, core: P.cover[1] * f, r: P.cover[2] * f } : null; // inbox 42 D (walk.js shelter)
      const e = { prop: P.id, light: !!P.light, obj, bodies, spot: { uid, x, z, r: P.r * f, water: !!P.water, open: !!P.open, h: tall, fade: [[obj]] }, sig: sigOf(r), top: !!(h || wt),
        roof: P.shelter && !h ? { x, z, r: P.r * f, under: un || null, mouths: un ? mouths(bodies, x, z, un.r + 0.9) : null, cover: cv, placed: true } : null }; // roof: a rain shelter for walk.js (under: who fits goes beneath it, by a mouth)
      if (P.rail) { for (const b of bodies) b.rail = true; [e.spot, ...e.more] = railSpots(P, x, z, r.rot).map(o => ({ ...o, uid, h: e.spot.h })); e.rail = { uid, prop: P.id, x, z, rot: r.rot }; } // 28-4
      const st = obj.userData.play; if (st) { Object.assign(st, { x, z, rot: r.rot, y: obj.position.y, r: P.r, ...S186 && { f } }); habitat.ctx.play.push(st); e.spot.play = st; } // 28-2 소품 쓰기 (play.js)
      if (yd) { const ov = F.OVER.has(P.id); for (const b of e.bodies) Object.assign(b, { pb: 1 }, ov && { over: 1 }); if (ov) e.spot.over = 1; } // 195 B-8 1-2 겹쳐 놓기 (fits)
      // <d348>
      if (D348) { e.c = r.c || 0; if (fl) e.fl = 1; // 좌우 뒤집기 (rules.js placeProp keeps fl; mirrored above, before putProp)
        if (P.lm) { e.bodies.length = 0; Object.assign(e.spot, { rect: P.lm.map(k => k * U / 2 * f), rot: r.rot || 0, over: 1, open: 1 }); } } // a landmark: no crowd bodies; its rect keeps animals and props out (yard/index.js)
      // </d348>
      for (const b of e.bodies) habitat.ctx.crowd.add(b); if (!e.top) D.list.push(e.spot, ...e.more ?? []); if (e.roof) habitat.ctx.shelter.push(e.roof); placed.set(uid, e); changed = true;
      if (propsIn) habitat.ctx.fresh.push({ uid, x, z, r: P.r * f, until: performance.now() + 60e3 }); // 17-1 호기심쟁이 (walk.js peek): put down just now, for a minute
    }
    propsIn = true; syncGhosts(ghost || []); // after the placed ones: a 미리보기 on top of one stands where it is (344 B review H2)
    if (changed) { renderer.shadowMap.needsUpdate = true; syncSets(); syncTrain(); syncGlow(); } // the shadow map is drawn once; props change it
    let tune = changed && playing() && ![...placed.values()].some(e => e.prop === 'musicbox'); // 28-3: the music box put away: its tune stops
    // <y360>
    if (lm360?.g && lm360.st >= 3) tune = false; // a stage-3 landmark is a music box too (its tap plays the tune): it keeps playing
    // </y360>
    if (tune) music(true);
    wildGround(); // 17-3
  }
  // <d348>
  // 같은 물건 묶어 그리기: out of 꾸미기, the still placed props drawn instanced (habitat/deco348.js); 꾸미기 shows the models as they are
  const batch348 = D348 && batcher348(scene, () => { renderer.shadowMap.needsUpdate = true; }); let fake348 = [];
  if (D348) { const s0 = syncProps; syncProps = (list = propList, ...a) => { s0(fake348.length ? [...list.filter(p => !p.f348), ...fake348] : list, ...a); if (active && !decorOn) batch348.build([...placed.values()]); }; }
  // </d348>
  // 194-7 (?th194, glow.js): a pool of light on the ground under each lit theme prop (P.glow: its radius, colour; the model's userData.glowAt:
  // where, under the lamp), by night. Not under one that stands on another. 195 B-8 1-3 (the yard, ?yard): every light prop's too, one
  // under each lit part shown (props.js userData.glow: a halo, the bulbs of 꼬마전구 줄; one turned off or unlit has none), its colour,
  // radius 1.5 x its height over the ground (decor-redesign.md 5-3 ⑤), 1.6..4.5
  function syncGlow() {
    if (!glows) return; const out = [], all = YARD && habId === 'yard';
    for (const e of placed.values()) {
      const P = PR[e.prop]; if (e.top || !(P.glow && e.obj.userData.glowAt || all && P.light)) continue; e.obj.updateMatrixWorld(true);
      if (P.glow && e.obj.userData.glowAt) { for (const v of [].concat(e.obj.userData.glowAt)) { e.obj.localToWorld(_gv.copy(v)); out.push({ x: _gv.x, y: D.y(_gv.x, _gv.z) + 0.015, z: _gv.z, s: P.glow.r * Math.abs(e.obj.scale.x), c: P.glow.col }); } continue; } // 385: glowAt may be a list (one pool under each glowing stone)
      e.obj.traverseVisible(o => { if (!o.userData.glow) return; o.getWorldPosition(_gv); const gy = D.y(_gv.x, _gv.z);
        out.push({ x: _gv.x, y: gy + 0.015, z: _gv.z, s: Math.min(4.5, Math.max(1.6, 1.5 * (_gv.y - gy))), c: o.userData.glow }); });
    }
    glows.set(out);
  }
  // 23-2: the sets whole here (the first placed one of each of its props)
  function syncSets() {
    const es = [...placed.values()], one = id => es.find(e => e.prop === id);
    const sets = SETS.map(s => ({ id: s.id, spots: s.props.map(one) })).filter(s => s.spots.every(Boolean))
      .map(s => ({ id: s.id, spots: s.spots.map(e => ({ x: e.spot.x, z: e.spot.z, y: e.obj.position.y, r: e.spot.r, h: e.spot.h, water: e.spot.water })) }));
    habitat.ctx.sets = sets.flatMap(s => s.spots); bugs.set([...sets, ...wildBugs]); // 17-3: the flowers' butterflies after (not a set: walk.js does not go to them)
  }
  // ---- 28-4 장난감 기차: rail pieces (PROPS rail) go on a grid of 4x4 tiles, one to a tile (the bridge on two, its middle on their
  // edge), a quarter turn at a time; nothing else goes on them (their spots, r 2 a tile). Closed into a loop once (main.js ui.train),
  // the clockwork train runs on them (train.js), backing at an end when the rails are broken
  function railAt(P, x, z, rot) { // where it snaps to near x, z, and its tiles' middles
    const g = v => (Math.floor(v / TILE) + 0.5) * TILE, e = v => Math.round(v / TILE) * TILE, ax = Math.abs(Math.sin(rot)) < 0.5; // ax: the bridge along x
    if (P.ring) { x = e(x); z = e(z); return { x, z, ring: true, tiles: RING.map(([a, b]) => [x + a, z + b]) }; } // inbox 37: its middle on a tile corner
    if (P.id !== 'railbridge') { x = g(x); z = g(z); return { x, z, ax, tiles: [[x, z]] }; }
    if (ax) { x = e(x); z = g(z); return { x, z, ax, tiles: [[x - 2, z], [x + 2, z]] }; }
    x = g(x); z = e(z); return { x, z, ax, tiles: [[x, z - 2], [x, z + 2]] };
  }
  // inbox 37 작은 고리: four curves round one middle (x, z from it, quarter turns), held and put down at once (rules.js placeRing)
  const RING_P = { id: 'railring', name: $t('작은 고리'), rail: 4, ring: true, r: 4 }, RING = [[-2, -2, 1], [2, -2, 0], [2, 2, 3], [-2, 2, 2]];
  const railSpots = (P, x, z, rot) => railAt(P, x, z, rot).tiles.map(([tx, tz]) => ({ x: tx, z: tz, r: TILE / 2, open: true, water: false, rail: true, fade: null }));
  // may it go there (exact: x, z must be where it snaps to, a saved one): its tiles free of rails, open ground under a tile (the
  // bridge: at each end; its middle may cross the stream, a rill or a path; dry: up to the bank, where walkers keep off), no other prop near it
  // inbox 37: the board's own flowers and trees in the way of a 작은 고리 there (as placeable sees them on its tiles), put away when
  // it goes down; strict: none may be in the way (가까운 빈 자리로 looks for bare ground first)
  const ringNats = (x, z) => natSpots.filter(o => RING.some(([a, b]) => Math.hypot(o.x - x - a, o.z - z - b) <= (o.open ? 0.4 : o.r) + 1.5));
  function railFits(P, x, z, rot, exact, strict) {
    const A = railAt(P, x, z, rot); if (Math.abs(Math.sin(2 * rot)) > 0.01 || exact && Math.hypot(A.x - x, A.z - z) > 0.02) return false; // inbox 42 A: saved / U * U is off by up to 0.0075
    const off = P.ring && !strict ? ringNats(A.x, A.z) : [], keep = D.list.splice(0); D.list.push(...keep.filter(o => !o.rail && !off.includes(o)));
    try {
      if (A.tiles.some(([a, b]) => keep.some(o => o.rail && Math.abs(o.x - a) < 0.1 && Math.abs(o.z - b) < 0.1))) return false;
      if (P.id !== 'railbridge') return A.tiles.every(([a, b]) => D.placeable(a, b, 1.4, false, true));
      const [dx, dz] = A.ax ? [1, 0] : [0, 1];
      return [-4.2, 4.2].every(s => D.placeable(A.x + s * dx, A.z + s * dz, 0.3, false, true))
        && [-3.2, -1.6, 0, 1.6, 3.2].every(s => D.list.every(d => Math.hypot(d.x - A.x - s * dx, d.z - A.z - s * dz) > (d.nat && d.open ? 0.4 : d.r) + 1.1));
    } finally { D.list.splice(0, D.list.length, ...keep); }
  }
  // a placed rail piece laid on the ground, vertex by vertex (the bridge: straight from one landing to the other, its arch on top)
  function drape(obj, P, x, z, rot) {
    const c = Math.cos(rot), s = Math.sin(rot), y0 = obj.position.y, ya = D.y(x - 4 * c, z + 4 * s), yb = D.y(x + 4 * c, z - 4 * s);
    obj.traverse(m => { if (!m.isMesh) return; m.updateMatrix(); const g = m.geometry.clone().applyMatrix4(m.matrix), p = g.attributes.position; m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1);
      for (let i = 0; i < p.count; i++) { const lx = p.getX(i), lz = p.getZ(i); p.setY(i, p.getY(i) - y0 + (P.id === 'railbridge' ? ya + (yb - ya) * (lx + 4) / 8 : D.y(x + lx * c + lz * s, z - lx * s + lz * c))); }
      g.computeBoundingSphere(); g.userData = { own: 1 }; if (m.geometry.userData.own) m.geometry.dispose(); m.geometry = g; }); // 195 B-10b M2: the copy is this piece's own; the one it replaces too, when it was (held and dragged: one a move)
  }
  // the train: its cars (a model, a crowd body marked .rail, a blob each) and its play.js state (st: who waits beside a straight
  // piece to ride a wagon round, play.js K.train). Built again only when a piece under it goes (moveTo)
  const CAR_C = ['#3fae6a', '#ffc22e', '#5aa9e6', '#e8463c'], hy = (x, z) => D.y(x, z); // the engine green; the wagons yellow, blue, red
  let train = null, railSig = '', trainCam = false; const trainAim = { at: new THREE.Vector3(), radius: 9, phi: 1 };
  const boarding = net => (me, x, z) => boardAt(net, me, x, z, (ax, az) => habitat.ctx.walkable?.(ax, az) ?? true, hy);
  function dropTrain() {
    if (!train) return; for (const c of train.cars) { scene.remove(c.obj); c.blob.free(); habitat.ctx.crowd.delete(c.body); }
    const i = habitat.ctx.play.indexOf(train.st); train.st.gone = true; if (i >= 0) habitat.ctx.play.splice(i, 1); train = null;
  }
  function syncTrain() {
    const pcs = [...placed.values()].filter(e => e.rail).map(e => e.rail), sg = JSON.stringify(pcs); if (sg === railSig) return; railSig = sg; railDots();
    const net = network(tracksOf(pcs, hy)), on = ui.train ? ui.train(habId, net.loop) : net.loop;
    if (!on || !net.group) return dropTrain();
    const gt = net.group.tracks, mid = gt.reduce((m, t) => [m[0] + t.pts[0] / gt.length, m[1] + t.pts[2] / gt.length], [0, 0]);
    if (train && moveTo(train.T, net)) { train.net = net; Object.assign(train.st, { board: boarding(net), x: mid[0], z: mid[1] }); return; }
    dropTrain(); const T = newTrain(net, net.group.len >= 20 ? 3 : 2); if (!T) return;
    const cars = T.lens.map((L, i) => { const obj = trainModel(i ? 'wagon' : 'engine', CAR_C[i]), sh = new THREE.Object3D(), body = { x: 0, z: 0, yaw: 0, r: 0.6, seg: [0.6 - L / 2, L / 2 - 0.6], rail: true };
      sh.rotation.x = -Math.PI / 2; scene.add(obj); habitat.ctx.crowd.add(body); return { obj, sh, body, L, blob: blobSlot(scene) }; });
    const st = Object.assign(newPlay('train'), { train: T, wagons: T.lens.length - 1, board: boarding(net), x: mid[0], z: mid[1], y: hy(...mid), r: 0, rot: 0 });
    train = { T, net, cars, st }; habitat.ctx.play.push(st); placeCars();
  }
  function placeCars() {
    train.T.cars.forEach((c, i) => { const k = train.cars[i]; k.obj.position.set(c.x, c.y, c.z); k.obj.rotation.set(0, c.yaw, c.pitch); Object.assign(k.body, { x: c.x, z: c.z, yaw: c.yaw });
      k.sh.position.set(c.x, c.y - CARS.rail + 0.05, c.z); k.sh.rotation.z = c.yaw; k.sh.scale.set(k.L / 2, 1.1, 1); k.blob.set(k.sh, 0.8); });
    train.cars[0].obj.userData.key.rotation.x = -train.T.odo * 2.5; // the key turns as it runs
  }
  // inbox 42 F-4: a dot on each rail end while rails are laid (a rail held, or the 기차 tab open: rails(on)), green where two
  // pieces meet, red where one ends open (train.js railEnds; the held one counted where it is)
  const endG = new THREE.Group(), endGeo = new THREE.SphereGeometry(0.5, 16, 12), endMat = ['#4fcf5a', '#ff4545'].map(color => new THREE.MeshBasicMaterial({ color, depthTest: false, depthWrite: false })),
    rimGeo = new THREE.SphereGeometry(0.66, 16, 12), rimMat = new THREE.MeshBasicMaterial({ color: '#ffffff', depthTest: false, depthWrite: false }); // a white rim so a dot reads on grass and on the rail
  scene.add(endG); let railView = false;
  const heldRails = () => !ed?.P.rail ? [] : ed.P.ring ? RING.map(([a, b, q]) => ({ uid: 'h' + q, prop: 'railcurve', x: ed.x + a, z: ed.z + b, rot: q * Math.PI / 2 })) : [{ uid: 'h', prop: ed.P.id, x: ed.x, z: ed.z, rot: ed.rot }];
  function railDots() {
    endG.clear(); if (!decorOn || !railView && !ed?.P.rail) return;
    for (const e of railEnds([...[...placed.values()].filter(e => e.rail).map(e => e.rail), ...heldRails()]).ends) {
      const m = new THREE.Mesh(endGeo, endMat[+e.open]), r = new THREE.Mesh(rimGeo, rimMat); m.position.set(e.x, hy(e.x, e.z) + 0.3, e.z); m.renderOrder = 6; r.renderOrder = 5; m.add(r); endG.add(m); }
  }
  // the marker under the prop being moved: green = it may go here, red = it may not (drawn over everything)
  const markMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.32, depthTest: false, depthWrite: false }), edgeMat = new THREE.MeshBasicMaterial({ depthTest: false, depthWrite: false });
  const mark = new THREE.Group(); mark.renderOrder = 5;
  mark.add(new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), markMat), new THREE.Mesh(new THREE.RingGeometry(0.9, 1.04, 40).rotateX(-Math.PI / 2), edgeMat));
  mark.children.forEach(m => { m.renderOrder = 5; });
  // 26-6 여러 개 고르기: a yellow ring under each one picked (picked(recs): the records, null: not picking; a long press does nothing then)
  const pickG = new THREE.Group(), pickMat = new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.38, depthTest: false, depthWrite: false }), pickEdge = new THREE.MeshBasicMaterial({ color: '#ffd23f', depthTest: false, depthWrite: false });
  scene.add(pickG); let picking = false;
  function picked(recs) {
    picking = !!recs; pickG.clear();
    for (const r of recs || []) {
      const N = r.nat && NAT[r.prop], P = PR[r.prop], rr = N ? N.r * (r.s || 1) : P?.r * SZ(r), x = r.x * U, z = r.z * U; if (!rr) continue;
      const g = new THREE.Group(); g.add(new THREE.Mesh(mark.children[0].geometry, pickMat), new THREE.Mesh(mark.children[1].geometry, pickEdge)); g.children.forEach(m => { m.renderOrder = 5; });
      g.position.set(x, D.y(x, z, !N && P.water) + 0.06, z); g.scale.setScalar(rr); pickG.add(g);
    }
  }
  // 195 B-8 1-2 겹쳐 놓기 (the yard): an A띠 low one (fine.js OVER) may stand in another prop's spot, and others in its (not on a line, the water, an animal)
  const flatFits = (P, x, z, f = 1) => { const ov = yd && F.OVER.has(P.id); return D.placeable(x, z, P.r * f, P.water, ov) && free(yd ? F.crowdFor(habitat.ctx.crowd, ov) : habitat.ctx.crowd, { x, z, yaw: 0, r: P.r * f, seg: [0, 0] }, x, z); };
  let fits = (P, x, z, f = 1) => P.rail ? railFits(P, x, z, ed?.rot ?? 0) : flatFits(P, x, z, f) && !steep(P, x, z, f); // 363 Q15
  // <d348>
  // a landmark (P.lm cells): its rect on open paintable ground, no prop's spot in it, no other rect touching (animals in it: they walk out)
  if (D348) { const f0 = fits; fits = (P, x, z, f = 1) => { if (!P.lm) return f0(P, x, z, f); const o = { x, z, rot: ed?.rot ?? 0, rect: P.lm.map(k => k * U / 2 * f) };
    return [[x, z], ...edgePts(o, 0.75)].every(([a, b]) => habitat.paintable ? habitat.paintable(a, b) : true) && D.list.every(s => s.nat && s.open || (s.rect ? !rectHit(o, s, 0.2) : !rectIn(o, s.x, s.z, s.r))); }; }
  // </d348>
  // 28-5 쌓기: the free top spot of a placed prop here nearest x, z (within reach), for a small prop held: { h (its record), k, x, z } or null
  function seatNear(x, z) {
    let best = null, bd = 1e9;
    for (const h of propList) if (h.placed && h.hab === habId && !h.nat && h.uid !== ed.uid && PR[h.prop]?.top) {
      const over = Math.hypot(h.x * U - x, h.z * U - z) < PR[h.prop].r * SZ(h); // 27-7b: anywhere over its top finds its free spot (a big table's spots are far apart)
      PR[h.prop].top.forEach((_, k) => {
        if (propList.some(o => o.placed && o.on === h.uid && o.sl === k && o.uid !== ed.uid)) return;
        const t = topAt(h, k), d = Math.hypot(t.x * U - x, t.z * U - z); if ((d < 0.6 || over) && d < bd) { bd = d; best = { h, k, x: t.x * U, z: t.z * U }; } });
    }
    return best;
  }
  const snap = v => gridOn ? yd ? F.halfSnap(v, U) : (Math.floor(v / U) + 0.5) * U : v; // 격자 on: the middle of a cell (195 B-8 1-2 the yard: the nearest half cell, 0.75)
  // 195 B-8 1-2 (the yard): 자석, a held one near another's spot edge (gap -0.5..0.6) goes to touch it (0.12 apart) if it fits there; 위에 올리기, a small one near a free 돌담 cell onto its top
  const magnetAt = (x, z, r) => F.magnetPick(D.list, x, z, r);
  const wallNear = (x, z) => lineSpots.find(o => o.top && Math.hypot(o.x - x, o.z - z) < 0.5 * U && !propList.some(p => p.placed && p.uid !== ed.uid && p.hab === habId && p.on == null && Math.abs(p.x * U - o.x) < 0.05 && Math.abs(p.z * U - o.z) < 0.05));
  // inbox 52: a rail piece held (not the ring) turns to join an open end of the placed rails its tile meets (train.js joinTurn);
  // away from open ends it is as turned (ed.base); ⟳90° on a tile keeps the hand's turn there (ed.hand) till it goes to another tile
  function railTurn(x, z) {
    const A0 = railAt(ed.P, x, z, ed.base), here = A0.x + ',' + A0.z; if (ed.hand === here) return; ed.hand = null;
    const open = railEnds([...placed.values()].filter(e => e.rail).map(e => e.rail)).ends.filter(e => e.open);
    ed.rot = joinTurn(ed.P.id, [0, 1, 2, 3].map(q => ({ ...railAt(ed.P, x, z, q * Math.PI / 2), rot: q * Math.PI / 2 })), open, ed.base) ?? ed.base;
  }
  function moveEdit(x, z) {
    if (ed.P.rail && !ed.P.ring) railTurn(x, z);
    const sh = spotHeld(), sp = sh && nearSpot(x, z); if (sp) { x = sp.x * U; z = sp.z * U; } // 194 0-5: on the nearest free 꾸미기 자리 that takes it (none: red where it is)
    const A = ed.P.rail && railAt(ed.P, x, z, ed.rot), st = !sh && ed.P.small && ed.sz !== 3 && seatNear(x, z); // 28-5: a small prop near a free top spot goes onto it (42 F-3: not at 아주 크게)
    const wt = !sh && yd && !A && !st && !ed.nat && ed.P.small && ed.sz !== 3 && wallNear(x, z); let mg = null; // 195 B-8 1-2 (the yard has no 꾸미기 자리: sh is false there)
    if (A) ({ x, z } = A); else if (st) ({ x, z } = st); else if (wt) ({ x, z } = wt); else if (!sh) { x = snap(x); z = snap(z); } // 28-4: a rail snaps to its tiles (it goes under the animals)
    if (!sh && yd && !A && !st && !wt && !(!ed.nat && F.OVER.has(ed.P.id))) { const m = magnetAt(x, z, ed.P.r * SZ(ed)); if (m && fits(ed.P, m.x, m.z, SZ(ed))) { ({ x, z } = m); mg = m.d; } }
    if (mg && mg !== magnet) buzz(8); magnet = mg; // 살짝 떨림, once as it snaps on
    Object.assign(ed, { x, z, ok: sh ? !!sp : st || wt ? true : fits(ed.P, x, z, SZ(ed)), on: st ? st.h.uid : null, sl: st ? st.k : null, sp: sp ? sp.id : undefined });
    ed.why = !ed.ok && !sh && !st && !wt && !A && !ed.P.rail && !ed.P.lm && flatFits(ed.P, x, z, SZ(ed)) ? 'steep' : null; // (review 6: only when the slope is all that is wrong) // 363 Q15: red for the slope (decor.js says so)
    if (ed.P.stamp) { syncStamps(); syncNat(propList); ed.obj.traverse(m => { if (m.userData.dome) m.visible = !ed.ok; }); } // 28-6
    putProp(ed.obj, x, z, ed.rot, ed.P); const y0 = st ? seatY(st.h, st.k) : wt ? wt.top : ed.obj.position.y; ed.obj.position.y = y0 + 0.25; // lifted while held
    mark.position.set(x, y0 + 0.05, z); if (A?.ring) mark.scale.set(4.4, 1, 4.4); else if (A) mark.scale.set(A.tiles.length > 1 && A.ax ? 4 : 2, 1, A.tiles.length > 1 && !A.ax ? 4 : 2); else mark.scale.setScalar(st || wt ? 0.35 * U : ed.P.r * SZ(ed));
    const c = ed.ok ? '#4fcf5a' : '#ff4545'; markMat.color.set(c); edgeMat.color.set(c);
    if (A) railDots(); spotPaint(); ui.onEdit?.(ed.ok, ed.why);
  }
  // pick up a prop: a placed one from its spot, one put away onto the open spot nearest the middle of the screen
  function editProp(rec, at, near) { // at: a 미리보기 ({ x, z, rot } as saved) a prop just taken out starts on; near: the same, but the open spot nearest it
    endEdit(); if (rec.placed) at = null;
    const N = rec.nat && NAT[rec.prop], P = N ? { id: rec.prop, name: N.name, r: N.r * (rec.s || 1), open: !!N.open } : rec.ring ? RING_P : PR[rec.prop], e = placed.get(rec.uid); if (!P) return;
    if (e) { unplace(e); placed.delete(rec.uid); renderer.shadowMap.needsUpdate = true; }
    ed = { uid: rec.uid, P, nat: !!N, rot: (at ?? near)?.rot ?? rec.rot ?? 0, c: N ? 0 : (at?.c ?? rec.c) || 0, sz: N ? 0 : (at?.sz ?? rec.sz) || 0, ...!N && at && { fl: at.fl === 1 ? 1 : 0 } }; /* 515: one taken out of its 미리보기 starts flipped exactly as the 미리보기 shows, not as its record (heldModel: can348) */ if (spotHeld()) { ed.sz = 0; ed.rot = Math.round(ed.rot / (Math.PI / 2)) % 4 * Math.PI / 2; } ed.base = ed.rot; ed.home = rec.placed && !N ? { x: rec.x * U, z: rec.z * U, f: SZ(ed) } : null; ed.auto = !rec.placed && !at && !near; heldModel(rec); scene.add(mark); // 194 0-5: on a 꾸미기 자리 quarter turns, no size // 28-5 a 미리보기's look first
    if (N) syncNat(propList); else if (P.top) syncProps(); // its spot on the board goes while it is held; 28-5: what stands on it goes with it
    moveEdit(...(rec.placed ? [rec.x * U, rec.z * U] : at ? [at.x * U, at.z * U] : nearest((x, z) => fits(P, x, z, SZ(ed)), near && [near.x * U, near.z * U])));
    back ??= { at: controls.target.clone(), radius: camera.position.distanceTo(controls.target), phi: sph.setFromVector3(off.copy(camera.position).sub(controls.target)).phi };
    // 194 0-1 ③: the camera stays as it is on a pick-up (it used to glide a little closer)
  }
  // inbox 37 가까운 빈 자리로: the held rail to the nearest open 8x8 (rail tiles, round where it is) a 작은 고리 fits in, the view
  // after it; a curve onto the corner of it its turn belongs to (so four make the ring). false: none on this board
  function room() {
    if (!ed) return false;
    if (spotHeld()) { moveEdit(ed.x, ed.z); return ed.ok; } // 194 0-5: the nearest free 꾸미기 자리
    if (!ed.P.rail) { // 27-7b: any prop held on a red spot goes to the open spot nearest it (snapped as moveEdit snaps)
      const ok = (x, z) => fits(ed.P, snap(x), snap(z), SZ(ed)), c = nearest(ok, [ed.x, ed.z]); if (!ok(...c)) return false;
      moveEdit(...c); aim = { at: new THREE.Vector3(ed.x, 0, ed.z), radius: camera.position.distanceTo(controls.target) }; goingHome = false; return true;
    }
    const c0 = [Math.round(ed.x / TILE), Math.round(ed.z / TILE)], at = [], q = Math.round(ed.rot / (Math.PI / 2)) % 4;
    for (let i = -14; i <= 14; i++) for (let j = -14; j <= 14; j++) at.push([(c0[0] + i) * TILE, (c0[1] + j) * TILE]);
    at.sort((a, b) => Math.hypot(a[0] - ed.x, a[1] - ed.z) - Math.hypot(b[0] - ed.x, b[1] - ed.z)); // ponytail: 841 tries at most, on a tap
    const c = at.find(([x, z]) => railFits(RING_P, x, z, 0, false, true)) ?? at.find(([x, z]) => railFits(RING_P, x, z, 0)); if (!c) return false; // bare ground, else where flowers go
    const [dx, dz] = ed.P.ring ? [0, 0] : (ed.P.id === 'railcurve' && RING.find(t => t[2] === q)) || RING[0];
    moveEdit(c[0] + dx, c[1] + dz); aim = { at: new THREE.Vector3(c[0], 0, c[1]), radius: camera.position.distanceTo(controls.target) }; goingHome = false; return true;
  }
  function endEdit() { if (!ed) return; scene.remove(ed.obj, mark); disown(ed.obj); // 195 B-10b M2
    ed = drag = null; syncProps(); railDots(); } // a placed one goes back where it was saved
  // 28-5: the held one's model as it looks now (ed.c, ed.sz), with what stands on it (records on it) riding on its top spots
  function heldModel(rec = propList.find(p => p.uid === ed.uid)) {
    if (ed.obj) { scene.remove(ed.obj); disown(ed.obj); } // 195 B-10b M2
    const obj = ed.nat ? nature.model(rec) : build(ed.P, ed), f = SZ(ed);
    if (ed.P.top) for (const o of propList) if (o.placed && o.on === ed.uid && PR[o.prop]) {
      const m = build(PR[o.prop], o), t = ed.P.top[o.sl]; if (!t) continue;
      m.position.set(t[0], t[1], t[2]); m.rotation.y = (o.rot || 0) - (rec?.rot || 0); m.scale.multiplyScalar(1 / f); if (D348 && o.fl === 1 && flips(PR[o.prop])) m.scale.x *= -1; obj.add(m); // 510 검수 2차: one on top, flipped, stays mirrored while held
    }
    obj.traverse(o => { o.castShadow = false; }); obj.rotation.y = ed.rot; ed.obj = obj; scene.add(obj);
  }
  // <d348>
  // the held one's cells (a landmark, a big building: habitat/deco348.js), its flip (ed.fl, from the record when picked up)
  const cells = D348 && cells348(scene, U), can348 = () => !!ed && !ed.nat && flips(ed.P) && !ed.obj?.userData.play; // flips: not a play prop, one with top spots, a rail or a ground stamp (510, rules.js flips)
  if (D348) { const m0 = moveEdit, e0 = endEdit, h0 = heldModel;
    moveEdit = (x, z) => { m0(x, z); const ft = !ed.nat && !ed.P.rail && cellFoot(ed.P, SZ(ed), ed.sz); mark.visible = !ed.P.lm; if (ft) cells.show(ft, ed.x, mark.position.y - 0.05, ed.z, ed.rot, ed.ok); else cells.hide(); };
    endEdit = () => { e0(); cells.hide(); mark.visible = true; };
    heldModel = rec => { if (ed.fl == null) ed.fl = (rec ?? propList.find(p => p.uid === ed.uid))?.fl === 1 ? 1 : 0; h0(rec); if (ed.fl && !can348()) ed.fl = 0; if (ed.fl) ed.obj.scale.x *= -1; }; }
  // </d348>
  // drag the held prop: a press near it moves it (the camera doesn't pan then); elsewhere the camera pans as usual
  const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitP = new THREE.Vector3();
  function groundAt(e) {
    const r = renderer.domElement.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera); return ray.ray.intersectPlane(dragPlane, hitP);
  }
  container.addEventListener('pointerdown', e => {
    if (!ed || drag || e.target !== renderer.domElement) return;
    const [sx, sy] = project(ed.obj, 0.4); if (Math.hypot(sx - e.clientX, sy - e.clientY) > Math.max(70, pxR(ed.x, ed.z, ed.P.r * SZ(ed)) + 12)) return; // 194 0-1 ③ a big one: its whole footprint
    dragPlane.constant = -(ed.obj.position.y - 0.25); const p = groundAt(e); if (!p) return;
    drag = { id: e.pointerId, dx: ed.x - p.x, dz: ed.z - p.z, at: [e.clientX, e.clientY] }; downAt = null; aim = null; e.stopPropagation(); // OrbitControls never sees it; the camera holds still under the finger
  }, { capture: true, ...sig });
  // a second finger while dragging: the prop stays put, the two fingers zoom (OrbitControls never saw the first one, so it is done here)
  container.addEventListener('pointerdown', e => {
    const one = drag ?? stroke ?? box; if (!one || e.pointerId === one.id) return;
    pinch = { [one.id]: one.at, [e.pointerId]: [e.clientX, e.clientY] }; drag = null; if (stroke) { stroke = null; showPaint(paintNow); } if (box) { box = null; sweepBox(); } e.stopPropagation(); // a stroke half done is dropped
  }, { capture: true, ...sig });
  const spread = () => { const [a, b] = Object.values(pinch); return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; };
  const midOf = () => { const [a, b] = Object.values(pinch); return { clientX: (a[0] + b[0]) / 2, clientY: (a[1] + b[1]) / 2 }; }, m0 = new THREE.Vector3();
  addEventListener('pointermove', e => {
    if (drag && e.pointerId === drag.id) { // inbox 25: once it really moves, the 꾸미기 panel folds to its head till the finger lifts (style.css .pdrag)
      const o = drag.o ??= drag.at; if (Math.hypot(e.clientX - o[0], e.clientY - o[1]) > 6) document.body.classList.add('pdrag');
      drag.at = [e.clientX, e.clientY]; const p = groundAt(e); if (p) moveEdit(p.x + drag.dx, p.z + drag.dz); }
    if (stroke && e.pointerId === stroke.id) { stroke.at = [e.clientX, e.clientY]; paintTo(e); }
    if (box && e.pointerId === box.id) { box.at = [e.clientX, e.clientY]; sweepBox(); }
    if (carry && e.pointerId === carry.id) { const p = groundHit(e); if (p) { carry.f = [p.x, p.z]; carry.a.carry(carry.x = p.x + carry.dx, carry.z = p.z + carry.dz); }
      carry.a.spin?.((e.clientX - carry.sx) * 0.025); carry.sx = e.clientX; } // 69-1: pushed sideways, it turns round (to look at it from all sides)
    if (press && e.pointerId === press.id && Math.hypot(e.clientX - press.at[0], e.clientY - press.at[1]) > 8) { clearTimeout(press.t); press = null; }
    if (pinch?.[e.pointerId]) { // two fingers: zoom by their spread, move the view with their middle
      const d0 = spread(); dragPlane.constant = 0; const a = groundAt(midOf()) && m0.copy(hitP); pinch[e.pointerId] = [e.clientX, e.clientY]; off.copy(camera.position).sub(controls.target);
      camera.position.copy(controls.target).add(off.setLength(THREE.MathUtils.clamp(off.length() * d0 / spread(), controls.minDistance, controls.maxDistance)));
      const b = a && groundAt(midOf()); if (b) { m0.sub(b).setY(0); controls.target.add(m0); camera.position.add(m0); } }
  }, sig);
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => {
    if (drag && e.pointerId === drag.id) { if (drag.long) controls.enabled = true; drag = null; }
    if (!drag) document.body.classList.remove('pdrag');
    if (pinch?.[e.pointerId]) pinch = null;
    if (press && e.pointerId === press.id) { clearTimeout(press.t); press = null; }
    if (carry && e.pointerId === carry.id) letGo();
    if (stroke && e.pointerId === stroke.id) { const c = [...stroke.cells.values()], ps = paintSig; stroke = null; if (c.length) ui.onPaint?.(c, brush); if (paintSig === ps && typeof brush === 'number') showPaint(paintNow); } // 238 E1: nothing kept (a piece not bought): the preview goes
    if (box && e.pointerId === box.id) { const u = sweepBox(); box = null; sweepBox(); if (u) ui.onSweep?.(u); }
  }, sig);
  container.addEventListener('pointerup', () => { controls.enabled = true; }, { capture: true, ...sig }); // a long press turned it off (below), before OrbitControls sees the up
  // 22-1 길게 눌러 옮기기: decorating, a finger held still 0.45 s on a prop (placed or the board's own) picks it up under it and
  // drags it at once; the camera stays put till the finger lifts
  function propUnder(e) {
    const r = renderer.domElement.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const objs = [...placed.values()].map(p => p.obj), hit = propFirst(ray.intersectObjects([...objs, ...nature.meshes], true)); // 506: not a 석등's halo or pool
    if (hit && nature.meshes.includes(hit.object)) return nature.pick(hit);
    if (hit) return [...placed].find(([, p]) => { let o = hit.object; while (o && o !== p.obj) o = o.parent; return o; })?.[0] ?? null;
    let near = null, nd = 1e9; // 194 0-1 ③: the nearest placed one whose footprint (+ 12px, 22px round at least) is under the finger
    for (const [uid, p] of placed) { const s = p.spot, [sx, sy] = project({ position: new THREE.Vector3(s.x, D.y(s.x, s.z), s.z) }, 0), d = Math.hypot(sx - e.clientX, sy - e.clientY);
      if (d < nd && d < Math.max(22, pxR(s.x, s.z, s.r) + 12)) { nd = d; near = uid; } }
    if (near != null) return near;
    const g = groundHit(e); if (!g) return null; // a wildflower patch is low: the ground in it counts
    let best = null, bd = 1e9; for (const o of natSpots) { const d = Math.hypot(o.x - g.x, o.z - g.z); if (o.open && d < o.r && d < bd) { bd = d; best = o.uid; } }
    return best;
  }
  function groundHit(e) { dragPlane.constant = 0; let p = groundAt(e); for (let i = 0; p && i < 3; i++) { dragPlane.constant = -habitat.floor(p.x, p.z); p = groundAt(e); } return p; } // on the ground's height, nearly
  container.addEventListener('pointerdown', e => {
    if (!decorOn || picking || sweepOn || brush !== undefined || drag || pinch || e.target !== renderer.domElement || !e.isPrimary) return;
    const at = [e.clientX, e.clientY], id = e.pointerId;
    press = { id, at, t: setTimeout(() => {
      press = null; if (pinch || drag || fingers !== 1) return;
      const uid = propUnder({ clientX: at[0], clientY: at[1] }); if (uid == null) return;
      ui.onPropTap?.(uid); if (!ed || ed.uid !== uid) return;
      dragPlane.constant = -(ed.obj.position.y - 0.25); const p = groundAt({ clientX: at[0], clientY: at[1] }); if (!p) return;
      drag = { id, dx: ed.x - p.x, dz: ed.z - p.z, at, long: true }; controls.enabled = false; skipTap = true; aim = null;
      if (PREFS.buzz) buzz(15);
    }, 450) };
  }, { capture: true, ...sig });
  // inbox 42 E 꾹 눌러 옮기기: out of 꾸미기 and 사진 모드, a finger held still 0.45 s on an animal lifts it (DROP.carry up, dangling);
  // it follows the finger (the camera stays put) and drops where the finger lifts (its drop, from that high). No pat, no hearts.
  // Where it can't stand (water for a land animal, off the board, in a prop or on another animal): the nearest spot it can. On a
  // play prop it fits: on to it at once (its use)
  container.addEventListener('pointerdown', e => {
    if (decorOn || snapOn || carry || pinch || e.target !== renderer.domElement || !e.isPrimary) return;
    const at = { clientX: e.clientX, clientY: e.clientY }, id = e.pointerId;
    press = { id, at: [at.clientX, at.clientY], t: setTimeout(() => {
      press = null; if (pinch || carry || decorOn || snapOn || fingers !== 1) return;
      const { a } = actorAt(at), p = a?.carry && groundHit(at); if (!p) return;
      carry = { a, id, x: a.position.x, z: a.position.z, from: { x: a.position.x, z: a.position.z }, f: [p.x, p.z], dx: a.position.x - p.x, dz: a.position.z - p.z, sx: at.clientX }; a.carry(carry.x, carry.z);
      controls.enabled = false; skipTap = true; aim = null; setFocus(null); ui.onCarry?.(a.rec); touch(a, 'lift'); if (PREFS.buzz) buzz(15); // 69-1: its 출생 기록 shows while held
    }, 450) };
  }, { capture: true, ...sig });
  renderer.domElement.addEventListener('contextmenu', e => e.preventDefault(), sig); // a long press lifts (OrbitControls, off while carrying, no longer stops the phone's menu)
  Object.assign(renderer.domElement.style, { webkitTouchCallout: 'none', webkitUserSelect: 'none', userSelect: 'none' }); // iOS: no loupe or callout on a held finger
  // inbox 53: a kept spot inside a fence goes once that land joins the main one (a fence opened or taken away), gets under ROOM,
  // or the friend is on another land (walked out while it was open). Not while decorating: a fence lifted to be moved a cell
  let homeAt = 0;
  function penCheck() {
    for (const a of actors.values()) { const hm = a.rec.home; if (!hm || carry?.a === a) continue;
      const L = habitat.ctx.land(a.water || ''), M = L.root(L.id(...hm)), at = L.root(L.id(a.position.x, a.position.z));
      if (M < 0 || M === L.main || L.area(M) < ROOM || at >= 0 && at !== M) ui.onHome?.(a.rec.id, null); }
  }
  let guestEnvAt = null; const GUEST_HIGH = 0.6, GUEST_BODY = { x: 0, z: 0, yaw: 0, r: 0.5, seg: [0, 0] }; // 66-1: 높은 곳, its middle this much (m) over the ring round it; a guest's room when it comes
  function letGo() {
    const { a, x, z, f } = carry, carry0 = carry.from, c = habitat.ctx; carry = null; controls.enabled = true; ui.onLetGo?.(a.rec); if (actors.get(a.rec.id) !== a) return; // gone meanwhile (put away)
    const L = c.land(a.water || ''), mine = (x, z, l) => l >= 0 && L.area(l) >= ROOM && free(c.crowd, a.body, x, z); // inbox 48: any land big enough to live on (inside a closed fence, an island): it lives there from then on
    const ok = (x, z) => (c.walkable(x, z) || !!a.water && !!c.wet?.(x, z, a.water)) && mine(x, z, L.id(x, z));
    const here = L.id(x, z), small = here >= 0 && L.area(here) < ROOM; // a pocket too small (a ring closed too tight; the finger in it or on its fence, land.js id: within 1 m): to the nearest spot from the finger, said every time
    const [nx, nz] = ok(x, z) ? [x, z] : L.near(x, z, mine) ?? [carry0.x, carry0.z], st = D.list.find(o => o.play && !o.play.gone && Math.min(Math.hypot(o.x - x, o.z - z), Math.hypot(o.x - f[0], o.z - f[1])) < o.r + 0.4)?.play; // it, or the finger, over a play prop (its spot: the size it is)
    if (small) c.cramped?.(true);
    const M = L.root(L.id(nx, nz)), pen = M >= 0 && M !== L.main && L.area(M) >= ROOM; // inbox 53: inside a closed fence: kept for next time
    if (pen || a.rec.home) ui.onHome?.(a.rec.id, pen ? [nx, nz] : null);
    if (a.rec.wg) ui.onGuestMove?.(a.rec.wg, nx, nz); // 66-1: a guest carried: its spot (and its pair's) moves there
    a.drop(nx, nz, DROP.carry); const [px, pz] = st && a.use(st) || [nx, nz]; // on a play prop: by its seat (walk.js use)
    puffs.push({ x: px, z: pz, t: dropFrom(DROP.carry) - DROP.fall, bits: null }); { const d = DROP.fall - dropFrom(DROP.carry); if (!touch(a, 'drop', d)) sfx('place', d); } // 13-0: a 톡 as it lands (260 C: its material's; not loaded yet: the plastic one)
  }
  // 13-0: what is underfoot at x, y, z (sound.js steps): a deck, shallow water (deeper: swimming, none), the paint, else the habitat's own
  const underfoot = (x, y, z) => { const c = habitat.ctx; if (c.deckAt(x, z) > y - 0.3) return 'wood'; const d = c.water - c.heightAt(x, z);
    if (d > 0.25) return null; if (d > 0.02) return 'water'; const b = paintAt(`${Math.floor(x / U)},${Math.floor(z / U)}`);
    return b === 8 ? 'wood' : b === 5 || b === 6 ? 'snow' : [1, 2, 3, 7].includes(b) ? 'dirt' : habId === 'snow' ? 'snow' : 'grass'; };
  // 22-1 땅 칠하기: one finger paints the cells it passes over (paintable ones; the eraser: any), shown at once, saved when it lifts
  container.addEventListener('pointerdown', e => {
    if (!decorOn || brush === undefined || panOn || stroke || pinch || e.target !== renderer.domElement) return;
    stroke = { id: e.pointerId, at: [e.clientX, e.clientY], cells: new Map(), last: null }; downAt = null; aim = null; e.stopPropagation(); paintTo(e);
  }, { capture: true, ...sig });
  function paintTo(e) {
    const g = groundHit(e); if (!g) return;
    const [x0, z0] = stroke.last ?? [g.x, g.z], n = Math.max(1, Math.ceil(Math.hypot(g.x - x0, g.z - z0) / (0.3 * U))); stroke.last = [g.x, g.z];
    let add = false;
    for (let k = 1; k <= n; k++) {
      const x = x0 + (g.x - x0) * k / n, z = z0 + (g.z - z0) * k / n, i0 = Math.floor(x / U), j0 = Math.floor(z / U);
      for (const [di, dj] of size3 ? [[0, 0], [-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]] : [[0, 0]]) { const i = i0 + di, j = j0 + dj, key = `${i},${j}`;
      if (stroke.cells.has(key) || (brush !== null && !habitat.paintable?.((i + 0.5) * U, (j + 0.5) * U))) continue;
      if (BRUSHES[brush]?.stand && !standOk((i + 0.5) * U, (j + 0.5) * U)) continue; // 28-6
      stroke.cells.set(key, [i, j]); add = true; }
    }
    if (!add) return;
    if (typeof brush === 'string') { scat?.set(strokeOn(scNow, [...stroke.cells.values()], brush, scCap, (i, j) => !scBlock(paintNow[i + ',' + j])).list, paintNow); return; } // 195 B-8 1-2 흩뿌리기 붓 as it goes
    const shown = { ...paintNow }; for (const k of stroke.cells.keys()) { if (brush === null) delete shown[k]; else shown[k] = brush; }
    showPaint(shown);
  }
  // <d348>
  // 곧은 줄 (decor.line348): a stroke goes straight along the axis it went furthest on, from its first cell's middle (fences, paths, flowerbeds)
  let line348 = false, snap348 = false;
  if (D348) { const p0 = paintTo, g0 = groundHit;
    groundHit = e => { const p = g0(e); if (!snap348 || !p) return p; const s = stroke.from348 ??= [(Math.floor(p.x / U) + 0.5) * U, (Math.floor(p.z / U) + 0.5) * U], ax = Math.abs(p.x - s[0]) >= Math.abs(p.z - s[1]) ? 'x' : 'z';
      if (stroke.ax348 && stroke.ax348 !== ax) { stroke.cells.clear(); stroke.last = [...s]; } stroke.ax348 = ax; if (ax === 'x') p.z = s[1]; else p.x = s[0]; return p; };
    paintTo = e => { snap348 = line348 && typeof brush === 'number'; try { p0(e); } finally { snap348 = false; } }; }
  // </d348>
  // inbox 42 F-6 자연 정리: one finger draws a rectangle on the screen; the board's own trees, bushes, rocks and flowers whose foot
  // is inside it get a yellow ring as it grows; on lifting, their uids go to ui.onSweep (decor.js asks, then puts them away)
  const boxEl = Object.assign(document.createElement('div'), { className: 'sweepbox', hidden: true }); container.appendChild(boxEl);
  container.addEventListener('pointerdown', e => {
    if (!decorOn || !sweepOn || box || pinch || e.target !== renderer.domElement) return;
    box = { id: e.pointerId, from: [e.clientX, e.clientY], at: [e.clientX, e.clientY] }; downAt = null; aim = null; e.stopPropagation(); sweepBox();
  }, { capture: true, ...sig });
  function sweepBox() { // draws the box (none: hidden) and rings what is in it; its uids (null: too small a box, or none)
    if (!box) { boxEl.hidden = true; picked(null); return null; }
    const [a, b] = [box.from, box.at], l = Math.min(a[0], b[0]), t = Math.min(a[1], b[1]), w = Math.abs(a[0] - b[0]), h = Math.abs(a[1] - b[1]);
    const cr = container.getBoundingClientRect(), k = cr.width / container.offsetWidth || 1; // the PC phone frame is scaled (main.js)
    Object.assign(boxEl.style, { left: (l - cr.left) / k + 'px', top: (t - cr.top) / k + 'px', width: w / k + 'px', height: h / k + 'px' }); boxEl.hidden = w < 6 && h < 6;
    const v = new THREE.Vector3(), ins = natSpots.filter(o => { const [x, y] = project({ position: v.set(o.x, habitat.floor(o.x, o.z), o.z) }, 0); return x >= l && x <= l + w && y >= t && y <= t + h; });
    picked(ins.map(o => ({ nat: 1, prop: o.prop, s: o.r / NAT[o.prop].r, x: o.x / U, z: o.z / U }))); picking = false;
    return w < 12 || h < 12 || !ins.length ? null : ins.map(o => o.uid);
  }
  const gridLook = () => habitat.ground?.grid(gridOn && yd ? 2 : gridOn || brush !== undefined); // 195 B-8 1-2: 2, the half cells' lines too
  const decor = {
    mode(on) { decorOn = ghosts.visible = on; spotPaint(); if (stroke) { stroke = null; showPaint(paintNow); } /* 195 B-8 1-2: closed mid-stroke, its preview goes */ if (topOn || panOn || size3) { topOn = panOn = size3 = false; controls.enableRotate = true; } mapping(); endEdit(); picked(null); aim = back = null; overview(); brush = undefined; sweepOn = false; box = null; sweepBox(); gridOn = false; habitat.ground?.grid(false); railView = false; railDots(); }, // the camera tips toward top-down (steerCamera)
    edit: editProp, model: id => id === RING_P.id ? build(RING_P) : D.model(id), natModel: rec => nature.model(rec), room, clears: () => ed?.P.ring ? ringNats(ed.x, ed.z).length : 0,
    rotate(step = Math.PI / 12) { if (ed && !ed.P.ring) { if (ed.P.rail || spotHeld()) step = Math.sign(step) * Math.PI / 2; /* 28-4: a quarter turn (194 0-5: on a 꾸미기 자리 too) */ ed.rot = ((ed.rot + step) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      if (ed.P.rail) { ed.base = ed.rot; ed.hand = (A => A.x + ',' + A.z)(railAt(ed.P, ed.x, ed.z, ed.rot)); } moveEdit(ed.x, ed.z); } }, // inbox 52: the hand's turn // 28-5: 15 deg, or a little at a time (held down)
    // 28-5: the held one's colour (PALETTES index) and size (SIZES index): shown at once, saved with 놓기
    look({ c = ed?.c, sz = ed?.sz } = {}) { if (!ed || ed.nat) return null; const pal = paletteOf(ed.P); c = pal && c > 0 && c < pal.length ? c : 0; sz = sizable(ed.P) && sz > 0 && sz < SIZES.length ? sz : 0; // 28-5 the held one's look: set (rebuilt), or read (no args)
      if (c !== ed.c || sz !== ed.sz) { Object.assign(ed, { c, sz }); heldModel(); moveEdit(ed.x, ed.z); } return { c, sz }; },
    // 22-1: 격자 (snaps what is held to a cell's middle; the lines show), 땅 칠하기 (b: BRUSHES index, null: the eraser, undefined: off)
    grid(on) { gridOn = !!on; gridLook(); if (ed) moveEdit(ed.x, ed.z); },
    size(three) { size3 = !!three; }, pan(on) { panOn = !!on; }, // 182 ④ the yard: 붓 크기, 화면 옮기기
    top(on) { topOn = !!on; controls.enableRotate = !topOn; }, // 182 ④ 위에서 (꾸미기 only: mode(false) turns it off)
    dist(k) { off.copy(camera.position).sub(controls.target); camera.position.copy(controls.target).add(off.setLength(THREE.MathUtils.clamp([0.45, 0.7, 1][k] * HOME.wide, 9, controls.maxDistance))); aim = null; goingHome = false; }, // 182 ④ 거리: near, middle, far
    fine: F, // 195 B-8 1-2: the yard's (yard/fine.js: the 흩뿌리기 names for decor.js), else null
    paint(b, cap) { if (stroke) { stroke = null; showPaint(paintNow); } brush = b; scCap = cap ?? Infinity; if (b !== undefined) endEdit(); gridLook(); }, // 195 B-8 1-2 b 's0'..'s4', 'sx': 흩뿌리기 붓 (the yard), cap: S.scatter's
    sweep(on) { sweepOn = !!on; if (on) endEdit(); box = null; sweepBox(); }, // inbox 42 F-6 자연 정리 (a finger draws a box, not the camera)
    // where the held prop may go now: { uid, x, z, rot } or null (red). It is let go either way.
    confirm() { if (ed?.P.ring) { const r = ed.ok && { ring: true, x: +(ed.x / U).toFixed(4), z: +(ed.z / U).toFixed(4), cells: RING.map(([a, b, q]) => [+((ed.x + a) / U).toFixed(4), +((ed.z + b) / U).toFixed(4), q * Math.PI / 2]), clear: ringNats(ed.x, ed.z).map(o => o.uid) }; if (r) { endEdit(); back = null; } return r || null; } // inbox 37: its four curves
      const r = ed?.ok ? { uid: ed.uid, x: +(ed.x / U).toFixed(4), z: +(ed.z / U).toFixed(4), rot: ed.rot, ...!ed.nat && { c: ed.c, sz: ed.sz, on: ed.on ?? undefined, sl: ed.sl ?? undefined, sp: ed.sp } } : null; if (r) { endEdit(); back = null; } return r; }, // x, z saved in the first board's units (28-5 with its look, on: on top of)
    cancel() { endEdit(); if (back) { aim = back; goingHome = false; } back = null; }, // the camera glides back to where it was before the pick-up
    // just put down at x, z: if the panel (its top at screen y = top) covers it, slide the view so it shows above the panel
    cheer() { habitat.ctx.cheer = performance.now() + 60e3; }, // 92-3: the player's first prop: for a minute every friend goes to look at it (walk.js peek)
    // 182 ② the tutorial's reads only (ui/tut181.js): the held prop (x, z in saved units), and a held / placed prop's screen spot (null: off screen)
    holding: () => ed && { uid: ed.uid, x: ed.x / U, z: ed.z / U, rot: ed.rot, ok: !!ed.ok },
    screen(uid) { const o = uid == null ? ed?.obj : placed.get(uid)?.obj; if (!o) return null; const [x, y] = project(o, 0.4), v = o.position.clone().project(camera);
      return v.z < 1 && x >= 0 && y >= 0 && x <= innerWidth && y <= innerHeight ? [x, y] : null; },
    reveal(x, z, top) { // x, z as saved
      x *= U; z *= U; const [sx, sy] = project({ position: new THREE.Vector3(x, D.y(x, z), z) }, 0.4); if (sy < top - 30) return;
      const r = renderer.domElement.getBoundingClientRect(), q = groundAt({ clientX: sx, clientY: Math.max(r.top + 40, top - 70) }); if (!q) return;
      const T = controls.target; aim = { at: new THREE.Vector3(THREE.MathUtils.clamp(T.x + x - q.x, ...panX), 0, THREE.MathUtils.clamp(T.z + z - q.z, ...panZ)), radius: camera.position.distanceTo(controls.target), phi: sph.setFromVector3(off.copy(camera.position).sub(controls.target)).phi }; goingHome = false;
    },
    // inbox 52: the band of the screen the panel and its buttons leave (client y top..bottom), once the panel shows the held prop.
    // One just taken out (its spot picked by editProp, ed.auto) goes to the open spot nearest the band's middle that shows whole
    // in the band (its middle and four points at its radius). None shows: it stays where editProp picked it, and the view slides
    // it to the band's middle (194 0-1 ③: no gliding closer any more)
    show(top, bottom) {
      if (!ed?.auto) return; ed.auto = false; const r = renderer.domElement.getBoundingClientRect(), cx = (r.left + r.right) / 2, cy = (top + bottom) / 2;
      const ground = (sx, sy) => { ray.setFromCamera(ndc.set((sx - r.left) / r.width * 2 - 1, 1 - (sy - r.top) / r.height * 2), camera); return ray.ray.intersectPlane(flat, new THREE.Vector3()); };
      const g = ground(cx, cy); if (bottom - top < 80 || !g) return;
      const R = ed.P.r * SZ(ed), FOOT = [[R, 0], [-R, 0], [0, R], [0, -R]], L = r.left + 8, Rt = r.right - 8, Tp = top + 8, B = bottom - 8;
      const scr = (x, z) => project({ position: new THREE.Vector3(x, D.y(x, z), z) }, 0), inBand = ([sx, sy]) => sy > Tp && sy < B && sx > L && sx < Rt;
      const ok = (x, z) => inBand(scr(x, z)) && FOOT.every(([a, b]) => inBand(scr(x + a, z + b))) && fits(ed.P, x, z, SZ(ed)), c = nearest(ok, [g.x, g.z]), seen = ok(...c);
      if (seen) return moveEdit(...c); // 194 0-1 ③: it shows in the band: the camera stays (it used to glide closer)
      const T = controls.target, P = new THREE.Vector3(ed.x, 0, ed.z); // none shows: the view only slides, so P shows where g did
      aim = { at: T.clone().add(P).sub(g), radius: camera.position.distanceTo(T), phi: sph.setFromVector3(off.copy(camera.position).sub(T)).phi };
      aim.at.set(THREE.MathUtils.clamp(aim.at.x, ...panX), 0, THREE.MathUtils.clamp(aim.at.z, ...panZ)); goingHome = false;
    },
    get held() { return ed?.uid ?? null; },
    rails(on) { railView = !!on; railDots(); }, heldRails, // inbox 42 F-4: the rail ends' dots; the held rail pieces as laid now (world units)
    refit,
    fitAll, picked, unit: U, cellOk: (i, j) => !!habitat.paintable?.((i + 0.5) * U, (j + 0.5) * U), // 24-2 꾸미기 코드 불러오기
  };
  // <d348>
  if (D348) { const mo = decor.mode, cf = decor.confirm;
    decor.mode = on => { if (on) batch348.clear(); mo(on); if (!on) batch348.build([...placed.values()]); }; // 꾸미기: the models themselves (fade, taps, the held one)
    decor.confirm = () => { const fl = ed?.fl ? 1 : 0, r = cf(); if (r && !r.ring) r.fl = fl; return r; };
    decor.flip348 = () => { if (!can348()) return false; ed.fl = ed.fl ? 0 : 1; heldModel(); moveEdit(ed.x, ed.z); return true; }; // 좌우 뒤집기
    decor.flipped348 = () => !!ed?.fl; decor.canFlip348 = can348; decor.line348 = on => { line348 = !!on; }; decor.foot348 = () => ed && !ed.nat && !ed.P.rail ? cellFoot(ed.P, SZ(ed), ed.sz) : null; decor.size348 = () => ed && !ed.nat ? ed.sz : 0; } // 510 size348 (511: its size step sz, not the factor; deco348 tierOf reads the flag-off size at that step)
  // </d348>
  let puffs = [];
  const puffGeo = new THREE.SphereGeometry(0.22, 10, 8), puffMat = new THREE.MeshBasicMaterial({ color: '#f7ead2', transparent: true, depthWrite: false });
  function updPuffs(dt) {
    puffs = puffs.filter(p => {
      p.t += dt; if (p.t < 0) return true;
      if (!p.bits) p.bits = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(puffGeo, puffMat.clone()); if (p.c) m.material.color.set(p.c); const ang = i / 7 * Math.PI * 2 + Math.random() * 0.4; m.userData.d = [Math.cos(ang), Math.sin(ang)]; scene.add(m); return m; });
      const k = Math.min(1, p.t / 0.6), y = habitat.ctx.heightAt(p.x, p.z);
      for (const m of p.bits) { const [dx, dz] = m.userData.d; m.position.set(p.x + dx * (0.5 + 1.3 * k), y + 0.15 + 0.4 * k, p.z + dz * (0.5 + 1.3 * k)); m.scale.setScalar(0.6 + 1.1 * k); m.material.opacity = 0.85 * (1 - k); }
      if (k < 1) return true;
      for (const m of p.bits) { scene.remove(m); m.material.dispose(); } return false;
    });
  }
  // 15-2 첫눈 (ui/event.js drives it): a snow pile now and then (tap: coins, the friends near run over and roll in the snow), a snowman
  // built in 3 taps where one fits near the middle (body, head, then its scarf and nose: saved, rules evBuild; the friends gather round),
  // snowballs between two (walk.js 눈싸움: ctx.onBall)
  const snowM = toyMat('#f4f7fb', { roughness: 0.85 }), ballGeo = new THREE.SphereGeometry(1, 16, 12);
  const lump = (r, x, y, z, f = 0.8) => { const m = new THREE.Mesh(ballGeo, snowM); m.scale.set(r, r * f, r); m.position.set(x, y, z); m.castShadow = true; return m; };
  const apart = (o, x, z, d) => !o || Math.hypot(x - o.position.x, z - o.position.z) > d; // the pile and the snowman's site apart
  const spot = r => nearest((x, z) => fits({ r }, x, z) && apart(pileObj, x, z, r + 1.6) && apart(site?.obj, x, z, r + 1.6) && offSpots(spots, U, x, z, r) /* 501 review 1: off the 꾸미기 자리 (one put there later would stand in the x1.8 석등) */
    // <fest249> 250 B: from here to each closing mark left out of the release build (tools/build-web.mjs): the ?fest festival's own (ui/fest.js calls it)
    && (lights?.userData.at ?? []).every(([a, , b]) => Math.hypot(a - x, b - z) > r + 1.2)
    // </fest249>
    , [controls.target.x, controls.target.z]), snowPuff = (x, z) => puffs.push({ x, z, t: 0, c: '#ffffff' });
  let pileObj = null, site = null, balls = [], ballAt = -1e9;
  // 238 E2 kit (ui/fest.js, ?fest): { pile() a Group, stage(n) the build's n-th look (1-3), free(o) its geometries, puff colour, act }
  // in place of the snow lumps (those are shared: never freed)
  const unkit = o => { if (!o) return; scene.remove(o); o.userData.kit?.free(o); };
  function pileShow(on, kit) {
    if (!on === !pileObj) return; if (pileObj) { unkit(pileObj); pileObj = null; } if (!on) return;
    const [x, z] = spot(1.2); pileObj = kit ? kit.pile() : new THREE.Group(); pileObj.position.set(x, habitat.ctx.heightAt(x, z), z); pileObj.userData.kit = kit;
    if (!kit) pileObj.add(lump(0.9, 0, 0.15, 0), lump(0.6, 0.75, 0.05, 0.35), lump(0.55, -0.6, 0.05, -0.4), lump(0.42, 0.15, 0.7, -0.1)); scene.add(pileObj);
  }
  function pileTap() { const { x, z } = pileObj.position, k = pileObj.userData.kit, n = ui.onPile?.(); if (!n) return; /* onPile's tick may take it away already */ sfx('place'); puffs.push({ x, z, t: 0, c: k?.puff ?? '#ffffff' }); pileShow(false); gather(x, z, 3, k?.act ?? 'roll', 2); }
  function snowman(done, kit) { // done(x, z as saved) builds it (false: not)
    unkit(site?.obj);
    const [x, z] = spot(kit?.r ?? 1.3), obj = new THREE.Group(); obj.position.set(x, habitat.ctx.heightAt(x, z), z); obj.userData.kit = kit; obj.add(kit ? kit.stage(1) : lump(0.55, 0, 0, 0, 0.45)); scene.add(obj);
    site = { obj, x, z, n: 0, done, kit }; centre(new THREE.Vector3(x, 0, z)); puffs.push({ x, z, t: 0, c: kit?.puff ?? '#ffffff' });
  }
  function siteTap() { const s = site; s.n++; sfx('place'); puffs.push({ x: s.x, z: s.z, t: 0, c: s.kit?.puff ?? '#ffffff' });
    if (s.kit && s.n < 3) { const o = s.obj.children[0]; s.obj.remove(o); s.kit.free(o); s.obj.add(s.kit.stage(s.n + 1)); }
    else if (s.n === 1) s.obj.add(lump(0.75, 0, 0.6, 0, 0.95)); else if (s.n === 2) s.obj.add(lump(0.5, 0, 1.55, 0, 0.95));
    if (s.n >= 3) { unkit(s.obj); site = null; if (s.done(+(s.x / U).toFixed(4), +(s.z / U).toFixed(4))) gather(s.x, s.z, 6, 'rest', 2.4); } }
  habitat.ctx.onDig = (x, z) => { puffs.push({ x, z, t: 0, c: '#e2c890' }); ui.onDig?.(); }; // 14-3 화석 발굴: done digging at the fossil site (walk.js): a puff of sand, now and then a fossil
  habitat.ctx.onBall = (x0, z0, x1, z1) => { balls.push({ m: lump(0.24, x0, 0, z0, 1), x0, z0, x1, z1, t: 0 }); scene.add(balls.at(-1).m); ballAt = performance.now(); };
  // <fest249>
  // 238 E2 sky lamps (ui/fest.js, ?fest): n sky lanterns far up over the habitat (kit.lamp() makes one); rise: the last, let go now, goes up from the middle
  let lamps = null, lights = null; // lights: 249 C (festLights)
  const _ray = new THREE.Raycaster(), _ndc = new THREE.Vector2(), _gp = new THREE.Plane(), _up = new THREE.Vector3(0, 1, 0), _hit = new THREE.Vector3(); // 415: the pool under them, each frame
  function skyLamps(n, kit, rise) {
    if (!rise && (lamps?.userData.n ?? 0) === n) return;
    unkit(lamps); lamps = null; if (!n) return;
    lamps = new THREE.Group(); lamps.userData.kit = kit; lamps.userData.n = n; const sky = new THREE.Group(); lamps.add(sky);
    // 415 ②: 414 put them on the home view's rays (1.8x), and from a camera that looks down (and after a reload, close on a friend) they read
    // as big boxes on the ground. Now a sky layer that goes with the camera (updSnow): each at the screen's top edge (y .55~.63, under the HUD;
    // x -.78~.78, golden-ratio spread), 50~70% of HOME.radius in front of it (heights differ), sized to look 0.9x the SIZE of a middle animal (about its height:
    // 415 photo, beside the pig and sheep)
    // (SIZE ?? 0.5) at the target of the home view, upright on the screen and its bottom tipped toward the camera (the glowing mouth shows)
    for (let i = 0; i < n; i++) { const m = kit.lamp(), u = m.userData; u.nx = -0.78 + (i * 0.618 + 0.3) % 1 * 1.56; u.ny = 0.55 + (i * 0.382 + 0.45) % 1 * 0.08; u.f = 0.5 + (i * 0.618 + 0.15) % 1 * 0.2;
      u.s = 0.9 * SIZE.unit * 0.5 * u.f; m.scale.setScalar(u.s); sky.add(m); }
    if (rise) { const m = sky.children.at(-1), b = kit.burst?.(); Object.assign(m.userData, { t: 0, rise: 1, burst: b }); if (b) m.add(b); } // from low in the middle, near the ground, up toward the camera; 418 ①: a glow and sparks at first
    const g = kit.glow?.(); if (g) { g.userData.pool = 1; lamps.add(g); } // 415 ②: one faint round light on the ground below them
    scene.add(lamps); updLamps(0);
  }
  const _lb = new THREE.Box3(), _lv = new THREE.Vector3();
  function lmRects() { // 424: the landmarks' screen boxes, NDC [x0, y0, x1, y1] with 8 px more round: the 뒷단's (lm360) and the placed ones (P.lm)
    const W = renderer.domElement.clientWidth || 390, H = renderer.domElement.clientHeight || 844, mx = 16 / W, my = 16 / H, out = [];
    for (const o of [lm360?.g, ...[...placed.values()].filter(e => PR[e.prop]?.lm).map(e => e.obj)]) { if (!o) continue; _lb.setFromObject(o); if (_lb.isEmpty()) continue;
      const r = [Infinity, Infinity, -Infinity, -Infinity]; let n = 0;
      for (let k = 0; k < 8; k++) { _lv.set(k & 1 ? _lb.max.x : _lb.min.x, k & 2 ? _lb.max.y : _lb.min.y, k & 4 ? _lb.max.z : _lb.min.z).project(camera); if (_lv.z > 1) continue; n++;
        r[0] = Math.min(r[0], _lv.x); r[1] = Math.min(r[1], _lv.y); r[2] = Math.max(r[2], _lv.x); r[3] = Math.max(r[3], _lv.y); }
      if (n) out.push([r[0] - mx, r[1] - my, r[2] + mx, r[3] + my]); }
    return out;
  }
  function updLamps(dt) { // right before the render, after the camera has moved (no lag)
    if (!lamps) return; const s = performance.now() / 1000, [lay, pool] = lamps.children, R = camera.position.distanceTo(controls.target), tn = Math.tan(camera.fov * Math.PI / 360);
    // the sky layer goes with the camera; zoomed in, all of it comes nearer by k (the same size on screen) so none sinks behind the ground
    const k = Math.min(1, 0.45 * R / (0.7 * HOME.radius)); lay.position.copy(camera.position); lay.quaternion.copy(camera.quaternion); lay.scale.setScalar(k);
    const U0 = lamps.userData; U0.R0 = U0.R0 == null ? HOME.radius : U0.R0 + (HOME.radius - U0.R0) * Math.min(1, dt * 1.5); // 418 review: setHome moves HOME.radius now and then (few animals): ease after it, no jump
    const V = camera.view, oy = V?.enabled ? 2 * V.offsetY / V.fullHeight : 0; // 418 review: the 입혀 보기 view offset (tryCam) lifts the picture: the same screen band
    const rects = lmRects(), put = []; lamps.userData.rects = rects; // 424: a 풍등's place off the landmarks' screen boxes (+8 px)
    lay.children.forEach((m, i) => { const u = m.userData, D = U0.R0 * u.f, hx = (0.4 * u.s + 0.12) / (tn * camera.aspect * D), hy = (0.5 * u.s + 0.18) / (tn * D), y = u.ny - oy,
        on = x => rects.some(r => x + hx > r[0] && x - hx < r[2] && y + hy > r[1] && y - hy < r[3]), near = x => put.some(q => Math.abs(q - x) < 2 * hx);
      let tx = u.nx; if (on(tx)) for (const p of [1, 0]) { let f = null; for (let j = 1; j < 90 && f == null; j++) { // the nearest free x, either side: apart from the others first, then the landmarks only
        const a = u.nx + j * 0.02, b = u.nx - j * 0.02; if (a < 0.95 - hx && !on(a) && !(p && near(a))) f = a; else if (b > -0.95 + hx && !on(b) && !(p && near(b))) f = b; } if (f != null) { tx = f; break; } }
      put.push(tx); u.cx = u.cx == null || !dt ? tx : u.cx + (tx - u.cx) * Math.min(1, dt * 2); // eased: the camera's turn moves it smoothly
        if (u.t != null && u.t < 1) u.t = Math.min(1, u.t + dt / 16); const e = u.rise ? 1 - (1 - u.t) ** 2 : 1, nx = u.cx * (0.4 + 0.6 * e), ny = -0.25 + (u.ny + 0.25) * e - oy, d = D * (0.8 / u.f + (1 - 0.8 / u.f) * e);
        m.position.set(nx * tn * camera.aspect * d + Math.sin(s * 0.4 + i) * 0.12, ny * tn * d + Math.sin(s * 0.7 + i * 1.7) * 0.18, -d);
        if (u.rise) { m.scale.setScalar(u.s * (1.3 - 0.3 * e) * d / D); // 418 ①: 1.3x its size up there at first (on screen), down to 1x as it goes up
          if (u.burst && !u.burst.userData.tick(u.t * 16)) { m.remove(u.burst); lamps.userData.kit.free(u.burst); u.burst = null; } }
        m.rotation.set(-0.3 + Math.sin(s * 0.8 + i) * 0.05, 0, Math.sin(s * 0.9 + i * 2.3) * 0.07); });
    if (pool) { _ray.setFromCamera(_ndc.set(0, 0.45), camera); if (_ray.ray.intersectPlane(_gp.set(_up, -controls.target.y), _hit)) {
        pool.position.set(_hit.x, Math.max(habitat.ctx.heightAt(_hit.x, _hit.z), habitat.floor?.(_hit.x, _hit.z) ?? -Infinity) + 0.15, _hit.z); pool.scale.setScalar(6 * Math.min(1, R / HOME.radius)); } }
  }
  // 249 C ①: the festival's lit lanterns (ui/fest.js, ?fest; kit.lights): 7 beside the board's path nearest the middle, 3.2+ apart,
  // turn about from side to side (the meadow's path runs by the stream); a board with no path (habitat.ways): round the middle
  function festLights(on, kit) {
    if (!on === !lights) return; unkit(lights); lights = null; if (!on) return;
    const T = controls.target, W = habitat.ways ?? [], at = [], ok = (x, z) => fits({ r: 0.5 }, x, z) && apart(pileObj, x, z, 2) && apart(site?.obj, x, z, 2.2) && at.every(([a, , b]) => Math.hypot(a - x, b - z) > 3.2);
    const near = W.map((p, i) => [p, i]).sort(([p], [q]) => Math.hypot(p.x - T.x, p.z - T.z) - Math.hypot(q.x - T.x, q.z - T.z));
    for (const [p, i] of near) { if (at.length >= 7) break; const q = W[Math.min(i + 1, W.length - 1)], o = W[Math.max(i - 1, 0)], d = Math.hypot(q.x - o.x, q.z - o.z) || 1, s = at.length % 2 ? -1.4 : 1.4;
      const x = p.x - (q.z - o.z) / d * s, z = p.z + (q.x - o.x) / d * s; if (ok(x, z)) at.push([x, habitat.ctx.heightAt(x, z), z, Math.atan2(q.x - o.x, q.z - o.z) + (s < 0 ? Math.PI : 0)]); } // the arm over the path on either side
    for (let k = 0; at.length < 7 && k < 14; k++) { const [x, z] = nearest(ok, [T.x + Math.cos(k * 0.9) * 6, T.z + Math.sin(k * 0.9) * 6], 12); if (ok(x, z)) at.push([x, habitat.ctx.heightAt(x, z), z, k]); }
    lights = kit.lights(at); lights.userData.kit = kit; lights.userData.at = at; scene.add(lights);
  }
  // </fest249>
  function updSnow(dt) {
    habitat.ctx.snowy = habId === 'snow' || snowNow.value > 0.5; // walk.js: 눈싸움 only on snow
    balls = balls.filter(b => { b.t += dt; const k = Math.min(1, b.t / 0.7), x = b.x0 + (b.x1 - b.x0) * k, z = b.z0 + (b.z1 - b.z0) * k;
      b.m.position.set(x, habitat.ctx.heightAt(x, z) + 0.8 + Math.sin(k * Math.PI) * 1.2, z); if (k < 1) return true; scene.remove(b.m); snowPuff(x, z); return false; });
  }
  // up to n idle friends within 22 with a straight way there run to x, z: each to the side it is on, R-R+0.9 off, and do act there (walk.js arrive)
  function gather(x, z, n, act, R0) {
    const D = a => Math.hypot(a.position.x - x, a.position.z - z); let k = 0;
    for (const a of idle().filter(a => D(a) < 22).sort((a, b) => D(a) - D(b))) { if (k >= n) break;
      const g = Math.atan2(a.position.z - z, a.position.x - x), R = R0 + (k % 2) * 0.9; // spread round it; straight at it if that side is blocked
      for (const d of [(k % 3 - 1) * 0.45, 0, (1 - k % 3) * 0.45]) { const tx = x + Math.cos(g + d) * R, tz = z + Math.sin(g + d) * R;
        if (habitat.ctx.pathClear(a.position.x, a.position.z, tx, tz)) { if (a.send(tx, tz, act, { fast: true })) k++; break; } } }
    return k;
  }
  // 14-1 신수의 부름 (myth.js): the meadow's fire prints, burnt hoofprints, the altar's flames and the 불갈기 천리마 (ui/myth.js drives it)
  const puff = (x, z, c) => puffs.push({ x, z, t: 0, c }), view = (x, z, radius, phi) => { setFocus(null); goingHome = false; aim = { at: new THREE.Vector3(THREE.MathUtils.clamp(x, ...panX), 0, THREE.MathUtils.clamp(z, ...panZ)), radius, phi }; };
  const myth = habId === 'meadow' ? mythLayer({ scene, ctx: habitat.ctx, U, ui, open, nearest, gather, idle, placed, room: (r, x, z) => nearest((a, b) => fits({ r }, a, b), [x, z]), puff, view }) : null;
  // 158 (160 A: public): the next 신수 of this habitat (MYTHIC152: the unicorn in the meadow, the white deer on the snow)
  const guests = MYTHIC.slice(1).filter(m => m.habitat === habId).map(m => guestLayer(m, { scene, ctx: habitat.ctx, ui, open, nearest, view, puff }));
  const label = a => `${a.rec.nm ? a.rec.nm + ' · ' : ''}${kindName(a.rec)} · ${STAGE_NAME[a.look.stage]}`;
  // 406 ③: its model's own height (data.js MODELS, sized): for a look with nothing to measure yet (an empty box gave -Infinity)
  const roughH = a => { const m = MODELS[SP[a.rec.species]?.model]?.[a.look?.stage]; return m ? m.h * m.s - (m.sink || 0) : 1; };
  const height = a => { const b = new THREE.Box3().setFromObject(a.look.obj), r = roughH(a), h = b.isEmpty() ? 0 : b.max.y - a.obj.position.y; return h < 0.5 * r ? r : h; }; // 406 ③: under half its model's height = a part of it in so far (Slow 4G: the legs alone): its model's height

  // tap an animal: a pat, and the camera follows it. Twice quickly (inbox 14): 정면 on an animal, or the ground there to the middle.
  // A tap is one finger that didn't move; two-finger gestures never count.
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let downAt = null, fingers = 0, multi = false, lastTap = null;
  renderer.domElement.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; multi = fingers++ > 0; if (watch && !snapOn) setFocus(null); }, sig); // 26-4 보러 가기: a touch lets go
  renderer.domElement.addEventListener('pointercancel', () => { fingers = Math.max(0, fingers - 1); multi = true; }, sig);
  renderer.domElement.addEventListener('pointerup', e => {
    const solo = !multi; if (--fingers <= 0) { fingers = 0; multi = false; }
    if (skipTap) { skipTap = false; return; }
    if (!solo || !downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
    const { a, hit, shown, ad } = actorAt(e);
    if (decorOn) { // decorate mode: a tap picks up a placed prop (22-1: or a tree, bush, rock, flowers of the board's own), animals are left alone
      if (brush !== undefined || sweepOn) return;
      if (spotHeld()) { const g = groundHit(e), s = g && freeFor(ed.P).find(s => Math.hypot(s.x * U - g.x, s.z * U - g.z) < s.r + 0.6); if (s) { moveEdit(s.x * U, s.z * U); return; } } // 194 0-5: a tap on a lit 꾸미기 자리
      const uid = propUnder(e); if (uid != null) ui.onPropTap?.(uid);
      return;
    }
    if (fx.tap(ndc.x, ndc.y)) { sfx('place'); ui.onStar?.(e.clientX, e.clientY); return; } // 16-2 a falling star caught: 별 조각
    if (myth?.tap(ray, hit, e) || guests.some(g => g.tap(ray, hit, e))) return; // 14-1, 158
    { const [sh, f] = [[site?.obj, siteTap], [pileObj, pileTap]].map(([o, f]) => [o && ray.intersectObject(o, true).find(h => h.object.castShadow), f]).filter(([h]) => h).sort((p, q) => p[0].distance - q[0].distance)[0] ?? [];
      if (sh && !(hit && hit.distance < sh.distance)) return void f(); } // 15-2: tapped on purpose (501: on the model, not its halo sprites (6 m wide x1.8) or ground pool, which took an animal's tap; review 1: an animal in front keeps its tap, as the toys below; review 2: of the site and the lantern the nearer)
    // 28-3: a prop that does something when tapped (props.js userData.tap), with no animal in front of it
    const toys = [...placed.values()].filter(p => p.obj.userData.tap), th = toys.length ? propFirst(ray.intersectObjects(toys.map(p => p.obj), true)) : null; // 511: not a light (Points: threshold 1 m — a 폭죽's hidden sparks, the 꼬마전구 glow; halos, pools), as 꾸미기
    if (th && !(hit && hit.distance < th.distance)) { let q = th.object; while (q && !toys.some(p => p.obj === q)) q = q.parent; const p = toys.find(p => p.obj === q); if (p) { tapProp(p, shown); return; } }
    // <y360>
    if (lm360?.tap(ray, hit)) return;
    // </y360>
    // 498: a near miss within NEAR px of the site's or the lantern's middle (no animal, toy or 360 spot under the finger); 499 ①: the closer of it and a near-missed animal
    const ns = hit ? -1 : nearPick([site?.obj, pileObj].map(o => gapOf(o, e, !a)), a ? ad : Infinity);
    const t = performance.now(), dbl = lastTap && t - lastTap.t < 330 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 30;
    lastTap = dbl ? null : { t, x: e.clientX, y: e.clientY };
    if (ns >= 0 && !dbl) return void [siteTap, pileTap][ns](); // 499 ②: one tap one stage; a quick second one is the 화면 맞춤 below, as anywhere
    if (dbl && a && ns < 0) { setFocus(a); front(); return; }
    if (dbl) { if (ray.ray.intersectPlane(flat, mid)) centre(mid); return; }
    if (a) { // 69-2 쓰다듬기: the spot under the finger (a near miss: no spot) is its 좋아하는 곳, 싫어하는 곳 or neither
      const m = MODELS[SP[a.rec.species]?.model]?.[a.look?.stage], hd = m?.attach?.head && [m.attach.head.p[0] * m.s, m.attach.head.p[1] * m.s];
      const part = hit && a.body?.seg && !a.rec.wg ? partAt(a.body, hit.point.x, hit.point.z, hit.point.y - a.obj.position.y, hd) : null, l = PAT[a.rec.species], z = part && l ? (part === l[0] ? 'like' : part === l[1] ? 'dislike' : null) : null;
      if (a.pat) a.pat(z); else a.poke(); pet(a); setFocus(a); ui.onTap('actor', a.rec, e.clientX, e.clientY, z && { z, part }); }
  }, sig);
  // the animal under a screen point (hit: the ray's own hit; a: that one, or on a phone's small moving targets a near miss within ~32 px)
  // 498: the 석등 site (stage 1: ~11 px wide at the home view, 390x844) and the unlit lantern (~14 px) were hard to hit by ray alone:
  // a tap within NEAR px (as the animals' 32) of its box's middle on screen counts too
  // 499 ③: the screen numbers in neartap.js (pure, tools/check-fest.mjs tests them); here its box's middle on screen
  // 501: with no near-missed animal its whole box on screen (8 corners), so the x1.8 석등 stages take a near tap round their outline, not only
  // round the middle; with one (a), its middle as in 499 (the animal's own gap is to its middle too, so a big box doesn't take the animal's taps)
  const _nb = new THREE.Box3(), _nc = Array.from({ length: 8 }, () => new THREE.Vector3());
  // (review 1: the box of the meshes that cast a shadow only: the 석등's halo sprites and its ground pool, 3.4~4.2 m wide x1.8, made a near tap of half the screen)
  const solid = o => { _nb.makeEmpty(); o.updateWorldMatrix(true, true); o.traverse(m => { if (m.isMesh && m.castShadow) _nb.expandByObject(m); }); return _nb; };
  const gapOf = (o, e, edge) => { if (!o || solid(o).isEmpty()) return Infinity; const { min: m, max: M } = _nb;
    const pts = edge ? _nc.map((v, i) => v.set(i & 1 ? M.x : m.x, i & 2 ? M.y : m.y, i & 4 ? M.z : m.z).project(camera)) : [_nb.getCenter(_nc[0]).project(camera)];
    return boxGap(pts, renderer.domElement.getBoundingClientRect(), e.clientX, e.clientY); };
  function actorAt(e) {
    const r = renderer.domElement.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const shown = [...actors.values()].filter(a => a.obj.visible && !a.hold), hit = propFirst(ray.intersectObjects(shown.map(a => a.pickTarget), true)); // 513: a legendary's effect Points (1 m threshold) no longer takes the tap
    let o = hit?.object, a = null;
    while (o && !(a = shown.find(an => an.pickTarget === o))) o = o.parent;
    let ad = Infinity; // 499 ①: a near miss's own px (to weigh against the site's and the lantern's)
    if (!a) { let best = 32; for (const an of shown) { const [sx, sy] = project(an.obj, 0.5 * height(an)), d = Math.hypot(sx - e.clientX, sy - e.clientY); if (d < best) { best = d; a = an; } } if (a) ad = best; } // inbox 42 C2: the animals x0.75: its middle, a bit wider
    return { a, hit, shown, ad };
  }

  // 28-3: the prop does its own part (props.js); here its sound, and for the music box the next tune (the animals near hop to it),
  // for the bell the animals near (up to six, not busy, with a way there) running over to stand by it. The fireworks by day: false, a note says why
  function tapProp(p, shown) {
    const { x, z } = p.spot, near = (a, r) => Math.hypot(a.position.x - x, a.position.z - z) < r;
    if (PR[p.prop].art) { sfx('place'); ui.onArt?.(p.spot.uid); return; } // 17-2: who made it, or its choice (ui/art.js)
    if (p.prop === 'sky_scope') { p.obj.userData.tap(); sfx('place'); return; } // 16-2 하늘 망원경 (74: a prop that nods; ui/sky.js no longer opens it)
    if (p.obj.userData.tap() === false) { sfx('undo'); ui.say?.($t('작은 폭죽은 밤에만 쏠 수 있어요')); return; }
    sfx(p.prop); if (p.prop === 'lights') syncGlow(); // 195 B-8: its pools go out with it
    if (p.prop === 'musicbox') { const n = music(); ui.say?.(n ? $t('오르골: {0}{1}', n, PREFS.mute || !PREFS.vAll || !PREFS.vAmb ? $t(' · 소리를 켜면 들려요') : '') : $t('오르골을 멈췄어요')); if (n) for (const a of shown) if (near(a, 14)) a.poke(); } // 27-7e: the sound off, it says why there is no tune
    if (p.prop === 'bell') gather(x, z, 6, 'rest', 2.4); // up to 6 run over (pathClear: not over the stream, out of the paddock or through a tree) and stay a while
  }
  // camera: tap an animal -> glide in and follow it; a drag then circles it (360 deg) and pinch zooms, still following; moving
  // the view (two fingers / right drag) lets it go. "정면" -> round to its face (it fills ~40% of the screen height) and stay
  // there; "전체 보기" -> glide back to the start view (shown whenever the camera is away from it)
  const deg = THREE.MathUtils.degToRad, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), smooth = k => k * k * (3 - 2 * k);
  const HOME = { target: mid0.clone(), radius: camera.position.distanceTo(controls.target), phi: 0.0, theta: 0, wide: homeRadius() };
  HOME.phi = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target)).phi;
  // inbox 63: the home view (the start, the default) is on the friends (86-3나: 2-4 of them, setHome), backed off till that group
  // shows between the top bar and the bottom buttons but never past a grown horse's 0.0887 (90% of 0.71's 0.0985, 375x812).
  // 전체 보기 (wide): the whole board, its middle at homeRadius; from there the button reads 친구들 보기 and comes back.
  // d = 2.643 H / share: measured (horse 71 px of 812 at 102 m, H 3.375; this tilt and fov)
  const homeCam = new THREE.PerspectiveCamera(), fv = new THREE.Vector3(), atShare = (s, h = SIZE.unit) => Math.min(HOME.wide, 2.643 * h / s);
  const hOf = a => SIZE.unit * (SIZE[a.rec.species] ?? 0.5) * (a.rec.stage === 'baby' ? SIZE.baby : 1); // its height (data.js sized)
  // 202 B-12 (?rc200/?s186): no bare ground past the board on screen. fitIn moves a view's middle t (seen from phi, theta, r) till what
  // the screen shows of the ground (its sides from the bottom row lo up to the middle-high row, its near edge at lo) is on the open board;
  // a view wider than the board is centred on it. Off the flag nothing calls it
  const fitC = new THREE.PerspectiveCamera(), fp = new THREE.Vector3(), fpd = new THREE.Vector3(), FIT_NEAR = [-1, 1, 0], FIT_ROWS = [0, 0.5];
  function fitIn(t, phi, theta, r, lo) {
    fitC.copy(camera); fitC.position.copy(t).add(fpd.setFromSphericalCoords(r, phi, theta)); fitC.lookAt(t); fitC.updateMatrixWorld();
    let x0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (const nx of FIT_NEAR) for (const ny of [lo, ...FIT_ROWS]) {
      if (nx === 0 && ny !== lo) continue; // the near edge's middle only
      fp.set(nx, ny, 0.5).unproject(fitC).sub(fitC.position); if (fp.y > -1e-3) continue;
      const k = (t.y - fitC.position.y) / fp.y, x = fitC.position.x + fp.x * k, z = fitC.position.z + fp.z * k;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); if (ny === lo) z1 = Math.max(z1, z);
    }
    if (x1 - x0 >= open[1] - open[0]) t.x += (open[0] + open[1]) / 2 - (x0 + x1) / 2; else t.x += Math.max(0, open[0] - x0) - Math.max(0, x1 - open[1]);
    if (z1 > open[3]) t.z = Math.max(Math.min(panZ[0], t.z), t.z - (z1 - open[3]));
    return t;
  }
  const FIT_HOME = -0.75, FIT_DECOR = -0.2, YARD_NEAR = 0.83, YARD_HALF = 0.5; // the screen's lowest row of ground that shows: above the bottom buttons / above the 꾸미기 sheet; YARD_HALF: 264 B ①, the built box's share of the screen's width
  const yardBox = () => { const pts = [...propList.filter(p => p.placed && p.hab === habId && !p.nat).map(p => [p.x * U, p.z * U]), ...Object.entries(paintNow).filter(([, v]) => v != null).map(([k]) => k.split(',').map(v => (+v + 0.5) * U))]; if (!pts.length) return null;
    const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs); return { x: (x0 + x1) / 2, z: (Math.min(...zs) + Math.max(...zs)) / 2, w: x1 - x0 + U }; };
  // inbox 64-A homeOn: still on the start view with 1-3 friends out: it is worked out again every second (they wander off a near view);
  // a touch on the view, a follow or a double tap ends it (overview / the first home view start it)
  let wide = false, homeOn = false, homeT = 0;
  function setHome() {
    // inbox 86-3나: a middle distance on 2-4 friends together: the one with the most others within 12 m (ties: the tighter) and its
    // 3 nearest of them, as near as the smallest of those fills 0.12 of the screen height (one alone: the ground and props round it
    // show; 64-A's 0.3 showed one baby rabbit and grass), backed off till they all show, still never past a grown horse's 0.0887
    const as = [...actors.values()], n = as.length, dd = (a, b) => Math.hypot(b.position.x - a.position.x, b.position.z - a.position.z);
    const near = a => as.filter(b => dd(a, b) < 12).sort((x, y) => dd(a, x) - dd(a, y)).slice(0, 4), spread = g => dd(g[0], g.at(-1));
    const tg = as.find(a => a.rec.tut), g = !n ? [] : tg ? near(tg) : as.map(near).reduce((x, y) => y.length > x.length || y.length === x.length && spread(y) < spread(x) ? y : x); // 66-1: the tutorial's guest stays in the home view
    HOME.target.copy(mid0); HOME.radius = wide || !n ? homeFit(wide ? 99 : 0) : atShare(0.12, Math.min(...g.map(hOf))); if (wide && y247) HOME.radius = allRadius(); // 247 A3: 전체 보기 the whole 36×58 board
    // 264 B ①: the yard's first view on what the player built there (placed props and painted cells: the cabin, the fence), friends out or not:
    // as near as that box is about half the screen's width (YARD_HALF), never farther than 209 A ③'s; pinch / 전체 보기 reach as before
    const yb = YARD && habId === 'yard' && !wide ? yardBox() : null;
    if (YARD && habId === 'yard' && !wide && (!n || yb)) { HOME.radius = homeFit(0) * YARD_NEAR; // 209 A ③: the yard's start view (none out) nearer, props read; 전체 보기 the whole board as before
      if (!yb && !n) { HOME.radius = radiusOf(Math.max((open[1] - open[0]) / 2, (open[3] - open[2]) / 2 * 15 / 26) + 1); return; } // 281 ③: nothing built and no one out: the whole fence (209 A ③'s near view was a screen of green)
      if (yb) { HOME.target.set(THREE.MathUtils.clamp(yb.x, ...panX), 0, THREE.MathUtils.clamp(yb.z, ...panZ)); HOME.radius = Math.min(HOME.radius, Math.max(9, yb.w / YARD_HALF / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect))); if (S186) fitIn(HOME.target, HOME.phi, 0, HOME.radius, FIT_HOME); return; } } // 221 C ①: aimed at the middle of that box, none: the yard's middle (229 D ①: the yard's pan box is its whole open land, the tick's clamp keeps it there)
    if (wide || !n) return;
    const t = HOME.target.set(0, 0, 0);
    for (const a of g) t.add(a.position); t.divideScalar(g.length).setY(0); t.x = THREE.MathUtils.clamp(t.x, ...panX); t.z = THREE.MathUtils.clamp(t.z, ...panZ);
    homeCam.copy(camera);
    const shows = r => { homeCam.position.copy(t).addScaledVector(homeDir, r); homeCam.lookAt(t); homeCam.updateMatrixWorld(); return g.every(a => { fv.copy(a.position).project(homeCam); return Math.abs(fv.x) < 0.8 && fv.y > -0.55 && fv.y < 0.65; }); };
    const far = atShare(0.0887); while (HOME.radius < far && !shows(HOME.radius)) HOME.radius = Math.min(HOME.radius * 1.05, far);
    if (S186) HOME.radius = Math.min(HOME.radius * 1.15, HOME.wide); // 194 0-4 (?s186): x1.15 after the fit (on atShare the backing-off to show them all ate it)
    if (S186) { // 202 B-12: on the board, and backed off again if that pushed a friend off the frame
      fitIn(t, HOME.phi, 0, HOME.radius, FIT_HOME);
      for (let i = 0; i < 8 && HOME.radius < HOME.wide && !shows(HOME.radius); i++) { HOME.radius = Math.min(HOME.radius * 1.05, HOME.wide); fitIn(t, HOME.phi, 0, HOME.radius, FIT_HOME); }
    }
  }
  // <y360>
  if (lm360) { const s0 = setHome; setHome = () => { s0(); if (!wide || !lm360.g) return; // 360 2.4 ④: 전체 보기 with the landmark's top and the land's front in
    const f = Y3H.fitWide(camera, HOME.target, HOME.radius, HOME.phi, [...lm360.pts(), [open[0], 0, open[3]], [open[1], 0, open[3]]]); HOME.target.z = f.z; HOME.radius = f.r; lmMax = Math.max(lmMax, f.r * 1.05); }; }
  // </y360>
  if (pose) { controls.target.copy(pose.target); camera.position.copy(pose.position); controls.update(); } // the old board's view; the reveal glides out to this one's (below)
  let watch = false; // 26-4 보러 가기 (look): following until the screen is touched (사진 모드: drags circle it, as a tapped one)
  let focus = null, near = 6, lift = 0.8, glide = null, facing = false, goingHome = false, aim = null, tw = null; // aim: a point to glide to { at, radius, phi? }; tw: the 정면 move
  let extra = 0, zoomed = false, rEnd = 0; // following: distance added so a side view fits the screen; off once the user pinches
  // 347 입혀 보기 (ui/event.js tryCam): one view for every friend: 3/4 from its face (TRY_TURN), 20 deg above, its whole body 35% of the
  // screen height, drawn in the upper middle (the view moved down TRY_UP of the screen: the bar is at the bottom); the friends between
  // the camera and it are hidden till the try-on ends (props fade as when following)
  let tryK = null; const TRY_PHI = THREE.MathUtils.degToRad(70), TRY_FILL = 0.35, TRY_TURN = 0.6, TRY_UP = 0.16;
  const viewUp = () => tryK ? camera.setViewOffset(W(), H(), 0, TRY_UP * H(), W(), H()) : camera.clearViewOffset();
  function tryOff() { if (!tryK) return; for (const a of tryK.hid) a.obj.visible = true; tryK = null; viewUp(); }
  let clear = 0, in154 = false; const box154 = new THREE.Box3(); // inbox 154 D: how far the camera keeps from the followed one's middle till the user takes the camera (its box's diagonal: 2x its half size)
  // inbox 154 D: along the unit ray o + s dir, where it enters the ball (c, m); NaN if it misses
  const meet = (o, dir, c, m) => { const b = dir.dot(v3.subVectors(o, c)); return -b - Math.sqrt(b * b - v3.lengthSq() + m * m); };
  const off = new THREE.Vector3(), sph = new THREE.Spherical(), want = new THREE.Vector3();
  const FRONT_PHI = deg(74), FRONT_FILL = 0.4, NEAR_FILL = 0.7, FRONT_T = 0.7, GLIDE = S186 ? 2.3 : 1.4; // 196-4 (?s186): a tap's glide ends at 2.3x the nearest (the body about 35% of the screen height, not 60~75%) // 정면: 16 deg above, 40% of the screen height, over 0.7 s
  const faceOf = a => Math.atan2(Math.cos(a.obj.rotation.y), -Math.sin(a.obj.rotation.y)); // the angle round to its face (models face +x)
  // how far away the camera must be, looking from (phi, theta) at its middle, for the animal to fill `fill` of the screen height
  // (the corners of its parts' boxes projected; a few rounds, the size goes as 1/distance). Big or small, the same share of the screen.
  const fitCam = new THREE.PerspectiveCamera(), pts = [], at = new THREE.Vector3(), v3 = new THREE.Vector3();
  function fit(a, fill, phi, theta) {
    pts.length = 0; a.look.obj.updateWorldMatrix(true, true); // 406 ③: its parents too (before the first frame drawn after the trip they still had the old place: the first distance came out 4.3 for 22)
    a.look.obj.traverse(o => { if (!o.isMesh || o.isSkinnedMesh || !o.visible && !o.userData.stand) return; const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox;
      for (let i = 0; i < 8; i++) pts.push(new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(o.matrixWorld)); });
    const ys = pts.map(q => q.y - a.position.y), h0 = roughH(a); fit.real = pts.length > 0 && Math.max(...ys) >= 0.5 * h0 && Math.min(...ys) <= 0.3 * h0; if (!fit.real) { const p = a.position, h = h0; pts.push(new THREE.Vector3(p.x, p.y, p.z), new THREE.Vector3(p.x, p.y + h, p.z)); } // 406 ③: no part to measure yet, or a part of it (top under half its model's height, or nothing near its feet: the head alone came first, a close-up on 4G): its model's height with what came
    fitCam.copy(camera); at.set(a.position.x, a.position.y + lift, a.position.z);
    let d = 4 * lift + 2;
    for (let i = 0; i < 6; i++) {
      fitCam.position.copy(at).add(v3.setFromSphericalCoords(d, phi, theta)); fitCam.lookAt(at); fitCam.updateMatrixWorld();
      let lo = 1, hi = -1; for (const p of pts) { const y = v3.copy(p).project(fitCam).y; lo = Math.min(lo, y); hi = Math.max(hi, y); }
      d = Math.max(1.2 * lift, d * (hi - lo) / 2 / fill);
    }
    return d;
  }
  // following: nearest = where it fills 70% of the screen height, aim at its middle, start at 1.4x the nearest
  function setFocus(a) {
    if (a && a === focus) return; // a pat while following keeps the view
    if (tryK && a !== tryK.a) tryOff(); // 347: another one followed (or none): the try-on view goes
    focus = a; watch = false; trainCam = false; if (a) homeOn = false, aim = null; goingHome = false; facing = false; glide = tw = null; zoomed = false; extra = 0; // the camera stays put: its side room becomes plain distance; 168: following replaces a glide to a point (a stale aim left goal null)
    if (a) { lift = 0.5 * height(a); near = fit(a, NEAR_FILL, FRONT_PHI, faceOf(a)); glide = { radius: GLIDE * near }; clear = box154.setFromPoints(pts).getSize(v3).length(); } // fit's corners: its body, not its FX
    controls.zoomToCursor = !a; // following: zoom toward the animal
  }
  function overview(w = false) { skyOn = false; setFocus(null); aim = null; goingHome = true; wide = w; homeOn = !w; setHome(); } // inbox 63: w, the whole board (전체 보기); else on the friends
  const toggle = () => overview(!(wide && !focus && !away())); // the button: at the whole board -> the friends; else -> the whole board
  // 정면: an eased move (slow start, slow stop) to its face over FRONT_T; after that it keeps to its face as it turns
  function front() {
    if (!focus) return; tryOff(); // 347: 정면 during a try-on: the usual view
    off.copy(camera.position).sub(controls.target); sph.setFromVector3(off);
    facing = true; glide = { radius: fit(focus, FRONT_FILL, FRONT_PHI, faceOf(focus)), phi: FRONT_PHI };
    tw = { t: 0, r: sph.radius, p: sph.phi, th: sph.theta, at: controls.target.clone() }; extra = 0;
  }
  // a double tap on the ground: that spot to the middle of the screen (stops following; distance and tilt stay)
  function centre(p) {
    setFocus(null); goingHome = homeOn = false;
    off.copy(camera.position).sub(controls.target); sph.setFromVector3(off);
    aim = { at: new THREE.Vector3(THREE.MathUtils.clamp(p.x, ...panX), 0, THREE.MathUtils.clamp(p.z, ...panZ)), radius: sph.radius, phi: sph.phi };
  }
  let held = false, panned = 0; // a finger / button is down; how far this gesture has moved the target
  controls.addEventListener('start', () => { glide = tw = null; facing = false; panned = 0; if (!focus) { goingHome = homeOn = false; aim = null; } peekT = 0; back0 = hello = null; held = true; }); // user drag/zoom takes over
  controls.addEventListener('end', () => { held = false; });
  // decorating keeps the 16-4 mapping: one finger / left drag moves the view, right drag / two fingers turn
  function mapping() {
    const M = THREE.MOUSE, T = THREE.TOUCH;
    controls.mouseButtons = decorOn ? { LEFT: M.PAN, MIDDLE: M.DOLLY, RIGHT: M.ROTATE } : { LEFT: M.ROTATE, MIDDLE: M.DOLLY, RIGHT: M.PAN };
    controls.touches = decorOn ? { ONE: T.PAN, TWO: T.DOLLY_ROTATE } : { ONE: T.ROTATE, TWO: T.DOLLY_PAN };
  }
  // how far the camera may tip (polar angle, from straight above): 10-82 deg = 80-8 deg above the ground. Free view far out
  // (12-50 away) the lowest goes up to 20 deg above the board, so the board isn't seen edge-on from afar. Decorating keeps the
  // 16-4 band (64-38 deg above, nearest 10, turn 25 deg either side). Outside the band (mode changed) it eases in.
  // Nearest: following, where the animal fills 70% of the screen height; free view 6. 사진 모드: 4-88 deg, nearest 2.5 (eye level, close).
  const TURN = deg(25), DECOR = [0.45, 0.9], TOP = deg(10), LOWEST = deg(82);
  function band(dt) {
    off.copy(camera.position).sub(controls.target); sph.setFromVector3(off);
    const t = focus ? 0 : THREE.MathUtils.clamp((sph.radius - 12) / 38, 0, 1);
    const [lo, hi] = decorOn && topOn ? [deg(0.6), deg(0.6)] : decorOn ? DECOR : snapOn ? [deg(4), deg(88)] : skyOn ? [deg(60), deg(102)] : y247 ? [deg(2), deg(86)] : [TOP, LOWEST - deg(12) * t]; // 247 A3: the yard from almost straight above down to almost the ground // 16-2 하늘 보기: from below the raised target, looking up
    const phi = sph.phi + (THREE.MathUtils.clamp(sph.phi, lo, hi) - sph.phi) * (1 - Math.exp(-dt * 6));
    if (phi !== sph.phi) { sph.phi = phi; camera.position.copy(controls.target).add(off.setFromSpherical(sph)); }
    controls.minPolarAngle = Math.min(lo, phi); controls.maxPolarAngle = Math.max(hi, phi); // the hard limits never snap it
    controls.minDistance = Math.min(snapOn ? 2.25 : focus ? near : decorOn ? 9 : 5.4, sph.radius); // inbox 42 C2: x0.75 with the animals; inbox 63: x0.9 of 0.71
    const turn = decorOn ? Math.max(TURN, Math.abs(sph.theta)) : Infinity; controls.minAzimuthAngle = -turn; controls.maxAzimuthAngle = turn;
    if (decorOn && topOn) { sph.theta *= Math.exp(-dt * 6); camera.position.copy(controls.target).add(off.setFromSpherical(sph)); controls.minAzimuthAngle = controls.maxAzimuthAngle = sph.theta; } // 182 ④ 위에서: north up
    if (habId === 'yard') { const T = controls.target, cx = THREE.MathUtils.clamp(T.x, ...panX) - T.x, cz = THREE.MathUtils.clamp(T.z, ...panZ) - T.z; if (cx || cz) { T.x += cx; T.z += cz; camera.position.x += cx; camera.position.z += cz; } } // 182 ④: the view's middle stays over the open land
  }
  // the 전체 보기 button shows while following, or once the free camera has left the start view (inbox 63: always but decorating, the way to the whole board)
  const away = () => controls.target.distanceTo(HOME.target) > 0.6 || Math.abs(camera.position.distanceTo(controls.target) - HOME.radius) > 2
    || off.copy(camera.position).sub(controls.target).normalize().dot(homeDir) < 0.998;
  let camState = null;
  function camUi() { const s = decorOn ? '' : focus ? 'f' : wide && !goingHome && !away() ? 'w' : 'a'; if (s !== camState) ui.onCam?.(camState = s); } // inbox 63 w: at the whole board (the button: 친구들 보기)
  // drawn only: the camera never shows the inside of the ground, the water, a tree or the barn. It is drawn from the
  // nearest clear point on its line to the target (or lifted off the ground); the real position stays, so zoom and turn feel the same.
  const real = new THREE.Vector3(), shown = new THREE.Vector3();
  // OrbitControls moves the camera in its own pointer handlers, between frames: put it back where it really is first, or the
  // drawn spot becomes the real one and, near a tree, pulls the camera in a little more every frame of a drag
  const unguard = () => { if (camera.position.equals(shown)) camera.position.copy(real); };
  for (const ev of ['pointerdown', 'pointermove']) container.addEventListener(ev, unguard, { capture: true, ...sig });
  // 67-2: the floor under a tree or a prop, kept till it moves or the stamps change (asked for each animal every frame: 2% of a frame)
  const floorOf = o => o.fy?.[0] === o.x && o.fy[1] === o.z && o.fy[2] === stampSig ? o.fy[3] : (o.fy = [o.x, o.z, stampSig, habitat.floor(o.x, o.z)])[3];
  // 347: a prop (its round and height, as guard below sees it) on the line from the camera spot C to T, or round the camera spot; not one T is in
  const inSolid = (C, T) => [habitat.solid, D.list].some(L => L.some(o => {
    if (o.water || (o.nat && o.open) || (T.x - o.x) ** 2 + (T.z - o.z) ** 2 < o.r * o.r) return false;
    const ex = T.x - C.x, ez = T.z - C.z, k = THREE.MathUtils.clamp(((o.x - C.x) * ex + (o.z - C.z) * ez) / (ex * ex + ez * ez || 1), 0, 1), r = o.r + (k ? 0 : 0.5);
    return (C.x + ex * k - o.x) ** 2 + (C.z + ez * k - o.z) ** 2 < r * r && C.y + (T.y - C.y) * k < floorOf(o) + (o.h ?? 1.2) + 0.3;
  }));
  function guard() {
    const C = camera.position, T = controls.target; real.copy(C); let hard = false;
    for (let pass = 0; pass < 3; pass++) {
      let moved = false;
      for (const L of [habitat.solid, D.list]) for (const o of L) { // 67-2: not spread into a new array (every frame)
        // a cylinder with a round top (inbox 14): coming down onto it from above, the push grows from nothing instead of
        // starting at full depth once below its top
        const dx = C.x - o.x, dz = C.z - o.z, R0 = o.r + 0.5; if (dx * dx + dz * dz >= R0 * R0) continue; // inbox 36: far off (the floor lookup costs)
        const up = C.y - floorOf(o) - (o.h ?? 1.2) - 0.3;
        if (o.water || (o.nat && o.open) || up >= R0 || (T.x - o.x) ** 2 + (T.z - o.z) ** 2 < R0 * R0 || tryK && o.fade) continue; // above it, or looking at something in it (22-1: or a flower patch)
        const R = up > 0 ? Math.sqrt(R0 * R0 - up * up) : R0, c = dx * dx + dz * dz - R * R;
        if (c >= -1e-6) continue; // outside
        const ex = T.x - C.x, ez = T.z - C.z, a = ex * ex + ez * ez, b = 2 * (ex * dx + ez * dz);
        C.lerp(T, (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a)); moved = true; if (!o.fade) hard = true; // where the line to the target leaves the circle
      }
      if (!moved) break;
    }
    // inbox 154 D: glided to one that stands by a tree, the camera behind the tree was drawn right next to it (inside its body): no
    // nearer than its size, where the line to it enters that ball; the tree there fades at once (fadeProps). Not past a solid that
    // can't fade (a post, the volcano); after a touch too (a pat ends the glide), unless the camera itself is that near (zoomed in)
    in154 = false;
    if (focus && !hard) {
      at.set(focus.position.x, focus.position.y + lift, focus.position.z); const m = Math.min(clear, GLIDE * near); // no farther than a tap's glide ends
      if (C.distanceTo(at) < m && real.distanceTo(at) > m - 0.01) { off.subVectors(T, real).normalize(); const s = meet(real, off, at, m); if (s === s) { C.copy(real).addScaledVector(off, Math.max(0, s)); in154 = true; } }
    }
    const f = habitat.floor(C.x, C.z) + 0.8; if (C.y < f) { C.y = f; camera.lookAt(T); }
    shown.copy(C);
  }
  // portrait phone, following: the more of its side faces the camera, the further back, so nose to tail fits 80% of the
  // screen width (the "정면" view, by the face, stays as it is)
  function sideFit(face) {
    const m = MODELS[SP[focus.rec.species].model][focus.look.stage], len = 2 * (m.r + Math.max(m.seg[1], -m.seg[0])); // the camera aims at its middle, so the longer end sets it (a cow's head end)
    return len * Math.abs(Math.sin(sph.theta - face)) / (1.6 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect);
  }
  // following: a tree, pine, the barn, the hay or a placed prop (21-3: the gazebo's roof) on the line camera -> target (the guard's cylinder, r + 0.5 and h + 0.3)
  // fades to 0.25, and back over 0.3 s once clear. Meanwhile the prop is hidden (instances scaled to 0) and drawn as a twin
  // with cloned materials, made the first time and kept: depth first, then colour, so overlapping blobs read as one shell.
  // The shadow map isn't redrawn, so its shadow stays. Not in free view or decorating.
  const FADE = 0.25, ZERO = new THREE.Matrix4().makeScale(0, 0, 0), m4 = new THREE.Matrix4(), col = new THREE.Color();
  function twinOf(o) {
    if (o.twin) return o.twin;
    const tw = o.twin = { g: new THREE.Group(), mats: [], swap: [], k: 1, on: false };
    const copy = (m, i0 = 0, n = 1) => {
      for (const depth of [true, false]) {
        const mat = Object.assign(m.material.clone(), { transparent: true, colorWrite: !depth }); mat.onBeforeCompile = m.material.onBeforeCompile; // keeps the sway
        const t = m.isInstancedMesh ? new THREE.InstancedMesh(m.geometry, mat, n) : new THREE.Mesh(m.geometry, mat);
        if (m.isInstancedMesh) for (let i = 0; i < n; i++) { m.getMatrixAt(i0 + i, m4); t.setMatrixAt(i, m4); if (m.instanceColor) { m.getColorAt(i0 + i, col); t.setColorAt(i, col); } }
        else { t.matrixAutoUpdate = false; t.matrix.copy(m.matrixWorld); }
        t.renderOrder = depth ? 1.1 : 1.2; tw.g.add(t);
        if (depth) continue;
        tw.mats.push(mat);
        tw.swap.push(on => {
          // <d348>
          if (D348 && batch348.show(m, on)) return; // 348 D: a part the batch draws: its instance off while the twin shows (the model stays hidden), back after
          // </d348>
          if (!m.isInstancedMesh) return void (m.visible = on); for (let i = 0; i < n; i++) { if (on) t.getMatrixAt(i, m4); m.setMatrixAt(i0 + i, on ? m4 : ZERO); } m.instanceMatrix.needsUpdate = true; });
      }
    };
    for (const [m, i0, n] of o.fade) m.isInstancedMesh ? copy(m, i0, n) : m.traverse(c => c.isMesh && copy(c));
    return tw;
  }
  function hides(o, C, T, R = o.r + 0.5, top = o.h + 0.3) { // the segment C -> T passes through o's cylinder (239 A: R, top: a whole-mesh prop's own box)
    const dx = C.x - o.x, dz = C.z - o.z, ex = T.x - C.x, ez = T.z - C.z;
    const a = ex * ex + ez * ez, b = 2 * (ex * dx + ez * dz), D = b * b - 4 * a * (dx * dx + dz * dz - R * R);
    if (a < 1e-9 || D <= 0) return false;
    const t0 = Math.max(0, (-b - Math.sqrt(D)) / (2 * a)), t1 = Math.min(1, (-b + Math.sqrt(D)) / (2 * a));
    if (t0 >= t1) return false;
    const y0 = floorOf(o), ya = C.y + (T.y - C.y) * t0, yb = C.y + (T.y - C.y) * t1;
    return Math.max(ya, yb) > y0 && Math.min(ya, yb) < y0 + top;
  }
  // following: another animal between the camera and the followed one steps (or swims) aside (walk.js / swim.js shoo), in any habitat
  function clearView() {
    if (!focus || decorOn) return;
    const C = camera.position, T = controls.target, ex = T.x - C.x, ez = T.z - C.z, L2 = ex * ex + ez * ez;
    if (L2 < 1e-6) return;
    const L = Math.sqrt(L2), nx = -ez / L, nz = ex / L, F = focus.position.y;
    for (const a of actors.values()) {
      if (a === focus || !a.shoo || !a.obj.visible) continue;
      const b = a.body, k = ((b.x - C.x) * ex + (b.z - C.z) * ez) / L2;
      if (k <= 0 || k >= 0.97 || gapTo(b, C.x, C.z, T.x, T.z) > b.r + focus.body.r) continue;
      if (C.y + (F - C.y) * k > a.obj.position.y + height(a) + 0.1) continue; // even the line to its feet passes over it
      a.shoo(nx, nz, (b.x - T.x) * nx + (b.z - T.z) * nz);
    }
    if (tryK) for (const a of actors.values()) { // 347: one in the way of the try-on view is hidden (it may not step aside in time), back when it ends
      const b = a.body; if (a === focus || !b || !a.obj.visible) continue;
      const k = ((b.x - C.x) * ex + (b.z - C.z) * ez) / L2;
      if (k <= 0 || k >= 1 || gapTo(b, C.x, C.z, T.x, T.z) > b.r + 1.5 * focus.body.r || C.y + (F - C.y) * k > a.obj.position.y + height(a) + 0.1) continue;
      a.obj.visible = false; tryK.hid.add(a);
    }
  }
  // inbox 63: in the free view too, a prop between the camera and any animal on screen (its middle) fades the same way
  // 238 B: a placed prop (whole meshes, not tree instances) fades only when its solid parts really cover that middle: its cylinder
  // alone (r + 0.5 round, as tall as its box) faded a wide thin wall (달 문) to see-through green for an animal seen over its top or
  // beside it, or off the screen. Trees keep the cylinder (it is their shape); the camera inside the prop (154 D) still fades it.
  const rc = new THREE.Raycaster(), rd = new THREE.Vector3(), ndc3 = new THREE.Vector3();
  // 239 A: one ray at the middle faded for a thin pole in front (lights, a bell) and missed an animal two-thirds behind a snowman, and the
  // cylinder (footprint r) missed a model that reaches past it (a tower, a gazebo roof) seen low. Now the cheap test takes the prop's own
  // box, then 5 rays (the middle and four round it, as the camera sees the animal) and it fades when 2 or more meet solid parts
  // (tools/fade-sweep.mjs: 잘못 흐림 / 놓친 가림 against the pixels really hidden).
  const box3 = new THREE.Box3(), pt = new THREE.Vector3(), cr = new THREE.Vector3(), cu = new THREE.Vector3(), PTS = [[0, 0], [-0.5, 0.25], [0.25, 0.5], [0.5, -0.25], [-0.25, -0.5]], PTS_TRY = [[0, 0], [-1, 0.6], [1, 0.6], [-1, -0.6], [1, -0.6], [0, 0.9], [0, -0.9]]; // no two in a row or a column (a thin post or bar meets one), inside the body (wider: rays past its sides and between its legs)
  const reach = o => o.rch ??= (box3.makeEmpty(), o.fade.forEach(([m]) => box3.expandByObject(m)), box3.isEmpty() ? [o.r + 0.5, o.h + 0.3]
    : [Math.max(o.r, Math.hypot(Math.max(box3.max.x - o.x, o.x - box3.min.x), Math.max(box3.max.z - o.z, o.z - box3.min.z))) + 0.3, Math.max(o.h, box3.max.y - floorOf(o)) + 0.1]);
  function covers(o, C, T) {
    if (!o.fade.every(([m]) => m.isObject3D && !m.isInstancedMesh) || (C.x - o.x) ** 2 + (C.z - o.z) ** 2 < (o.r + 0.5) ** 2) return hides(o, C, T); // trees: the cylinder (their shape); the camera inside (154 D)
    const [R, top] = reach(o), hh = Math.max(0.12, T.y - T.a.obj.position.y), w = T.a.body?.r ?? hh; let k = 0;
    cr.setFromMatrixColumn(camera.matrixWorld, 0); cu.setFromMatrixColumn(camera.matrixWorld, 1);
    for (const [s, t] of tryK ? PTS_TRY : PTS) if (hides(o, C, pt.copy(T).addScaledVector(cr, s * w).addScaledVector(cu, t * hh), R, top) && hitsSolid(o, C, pt) && ++k >= (tryK ? 1 : 2)) return true; // 347 입혀 보기: any of its whole body
    return false;
  }
  function hitsSolid(o, C, T) {
    const L = rd.subVectors(T, C).length(); rc.set(C, rd.divideScalar(L)); rc.far = L; rc.camera = camera; // (a halo sprite needs the camera)
    return o.fade.some(([m]) => rc.intersectObject(m, true).some(h => h.object.isMesh && !h.object.material.transparent && drawn(h.object))); // not a light pool, a halo or glass
  }
  let drawn = m => { for (let q = m; q; q = q.parent) if (!q.visible) return false; return true; }; // 239 A: rays meet hidden meshes too (an unseen tap target round a thin prop: 하늘 망원경, 작품)
  // <d348>
  if (D348) drawn = m => { for (let q = m; q; q = q.parent) if (!q.visible && !batch348.drawn(q)) return false; return true; }; // 348 D: a part the batch draws (its model hidden) still covers
  // </d348>
  const mids = []; let fadeN = 0, fadeDt = 0, fading = false; // 212 C P4: the free view's check (props x every animal) every 3rd frame, dt summed; every frame while one fades in or out, and when following (one animal: cheap; 154 D's guard needs it at once)
  const middle = (a, v) => { v.a = a; if (a === focus) return v.copy(controls.target); v.copy(a.obj.position).setY(a.obj.position.y + 0.5 * SIZE.unit * (SIZE[a.rec.species] ?? 0.5) * (a.rec.stage === 'baby' ? SIZE.baby : 1)); ndc3.copy(v).project(camera); return Math.abs(ndc3.x) > 1 || Math.abs(ndc3.y) > 1 || ndc3.z > 1 ? null : v; }; // its middle (data.js sized); 238 B: on the screen only
  const fadesFor = (o, v) => !o.play?.seats.includes(v.a) && covers(o, camera.position, v); // 28-2: not the play prop it is on
  function fadeProps(dt) {
    fadeDt += dt; if (!fading && !focus && ++fadeN < 3) return; dt = fadeDt; fadeN = fadeDt = 0; fading = false;
    let n = 0; if (!decorOn) for (const a of focus ? [focus] : actors.values()) if (a.obj.visible && middle(a, mids[n] ??= new THREE.Vector3())) n++;
    for (const L of [habitat.solid, D.list]) for (const o of L) {
      if (!o.fade) continue;
      let want = 1; for (let i = 0; i < n; i++) if (fadesFor(o, mids[i])) { want = FADE; break; }
      if (want === 1 && !o.twin?.on) continue;
      const tw = twinOf(o);
      if (!tw.on) { tw.on = true; scene.add(tw.g); tw.swap.forEach(f => f(false)); }
      if (want === FADE && (in154 || tryK) && (camera.position.x - o.x) ** 2 + (camera.position.z - o.z) ** 2 < (o.r + 0.5) ** 2) tw.k = FADE; // 154 D: the camera drawn inside it (guard), no 0.3 s of its inside
      tw.k = want < tw.k ? Math.max(want, tw.k - dt * 2.5) : Math.min(want, tw.k + dt * 2.5); // 1 <-> 0.25 in 0.3 s
      for (const m of tw.mats) m.opacity = tw.k; if (tw.k !== want) fading = true;
      if (tw.k === 1) { tw.on = false; scene.remove(tw.g); tw.swap.forEach(f => f(true)); }
    }
  }
  let ramp = 0, lastGoal = null; // a new glide starts softly (0.35 s) instead of at full speed
  function steerCamera(dt) {
    if (!focus && !goingHome && !aim) { lastGoal = null; return; }
    const key = focus ? glide : aim ?? (decorOn ? 'decor' : HOME); if (key !== lastGoal) { lastGoal = key; ramp = 0; }
    ramp = Math.min(1, ramp + dt / 0.35);
    const k = calm() ? 1 : (1 - Math.exp(-dt * ((!focus && aim?.rate) || 3.2))) * (key ? smooth(ramp) : 1); // frame-rate independent ease (26-3 움직임 줄이기: a cut)
    if (focus) want.set(focus.position.x, focus.position.y + lift, focus.position.z); else want.copy(aim ? aim.at : HOME.target);
    if (S186 && decorOn && !focus && !aim) fitIn(want, 0.5, 0, HOME.wide * 0.85, FIT_DECOR); // 202 B-12: the 꾸미기 view on the board
    const goal = focus ? glide : aim ? { radius: aim.radius, phi: aim.phi ?? 0.5, theta: aim.theta } : decorOn ? { radius: HOME.wide * 0.85, phi: 0.5, theta: 0 } : HOME; // decorating: closer, more from above
    off.copy(camera.position).sub(controls.target); sph.setFromVector3(off);
    const face = focus && faceOf(focus);
    if (facing && goal) goal.theta = face + (tryK ? tryK.turn : 0); // 91: following with no glide (the user took the camera) leaves goal null
    if (tw) { // 정면: eased from where it was; the target eases onto the (moving) animal the same way
      tw.t = calm() ? 1 : Math.min(1, tw.t + dt / FRONT_T); const u = smooth(tw.t);
      sph.radius = tw.r + (goal.radius - tw.r) * u; sph.phi = tw.p + (goal.phi - tw.p) * u; sph.theta = tw.th + wrap(goal.theta - tw.th) * u;
      controls.target.lerpVectors(tw.at, want, u); extra = 0;
      if (tw.t === 1) tw = null;
    } else {
      sph.radius -= extra; // glide the distance without the side room
      if (goal?.radius) sph.radius += (goal.radius - sph.radius) * k;
      extra += ((focus && !facing && !zoomed ? Math.max(0, sideFit(face) - sph.radius) : 0) - extra) * k; sph.radius += extra;
      if (goal?.phi) sph.phi += (goal.phi - sph.phi) * k;
      if (goal?.theta != null) sph.theta += wrap(goal.theta - sph.theta) * k; // the short way round
      controls.target.lerp(want, k);
    }
    camera.position.copy(controls.target).add(off.setFromSpherical(sph));
    // inbox 154 D: the glide in (보러 가기, a tap) eases the target and the distance apart, so a camera starting near it (it behind
    // the camera, another one followed close by) went through its body; till the user takes the camera it stays outside (never past the glide's end),
    // pushed straight out from its middle (along its own line of sight it flickered between near and far side frame to frame)
    const m154 = focus && glide ? Math.min(clear, glide.radius) : 0;
    if (m154 && camera.position.distanceTo(want) < m154) { const d = camera.position.sub(want); (d.lengthSq() > 1e-6 ? d : d.set(0, 1, 0)).setLength(m154).add(want); }
    if (aim && goal && Math.abs(sph.radius - goal.radius) < 0.2 && controls.target.distanceTo(aim.at) < 0.1 && (aim.theta == null || Math.abs(wrap(sph.theta - aim.theta)) < 0.01)) aim = null;
    if (goingHome && goal && Math.abs(sph.radius - goal.radius) < 0.2 && Math.abs(sph.phi - goal.phi) < 0.01 && Math.abs(wrap(sph.theta - (goal.theta ?? 0))) < 0.01 && controls.target.distanceTo(S186 ? want : HOME.target) < 0.1) goingHome = false; // 202 B-12: want (HOME.target but fitted while decorating)
  }

  // perf: optional overlay (?debug) + drop resolution in steps if frames run long (never below 1x)
  const perfEl = DEBUG ? Object.assign(document.createElement('div'), { id: 'perf' }) : null;
  if (perfEl) container.parentElement.appendChild(perfEl);
  const gpu = (() => { // only when the browser exposes it (some hide it for privacy)
    const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
    return ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : $t('알 수 없음 (브라우저가 숨김)');
  })();
  let fN = 0, fT = 0, slow = 0, worst = 0, lite = false, good = 0, prDownAt = -1e9, prUpAt = -1e9, upWait = 10000; // 212 C P3: good seconds in a row, when pr last went down / up, the wait before going up (doubles when a raise did not hold)
  // 26-3 배터리 절약: 30 frames a second, 15 after a minute without a touch, a key or the mouse
  let lastIn = performance.now(), lastDraw = 0, lastRaf = 0, gapS = 16.7; // 212 C: gapS, the screen's frame time (smoothed)
  for (const ev of ['pointerdown', 'pointermove', 'wheel', 'keydown']) window.addEventListener(ev, () => { lastIn = performance.now(); }, { passive: true, ...sig });
  let deskOn = false, deskT = 0, rafOf = window, loop = 0; // 16-3 책상 모드: 15 fps, the camera drifting from friend to friend; rafOf: the 작은 창 draws in its own window
  const fpsCap = () => deskOn ? 15 : !PREFS.saver ? 60 : performance.now() - lastIn > 60000 ? 15 : 30;
  function perf(rawDt) {
    fN++; fT += rawDt; worst = Math.max(worst, rawDt); if (fT < 1) return;
    const fps = fN / fT;
    slow = fps < fpsCap() * 0.83 ? slow + 1 : 0; // 50 of 60 (25 of 30 with 배터리 절약)
    good = fps >= fpsCap() * 0.95 ? good + 1 : 0; // 212 C P3: 57 of 60
    if (slow >= 2 && !lite && glassLite()) { lite = true; slow = 0; } // first step: drop the glass refraction pass (real glass only)
    else if (slow >= 2 && pr > 1) { pr = Math.max(1, pr - 0.25); renderer.setPixelRatio(pr); renderer.setSize(W(), H()); slow = good = 0; prDownAt = performance.now(); if (prDownAt - prUpAt < 30000) upWait = Math.min(upWait * 2, 160000); }
    else if (good >= 5 && pr < maxPR() && performance.now() - prDownAt > upWait) { pr = Math.min(maxPR(), pr + 0.25); renderer.setPixelRatio(pr); renderer.setSize(W(), H()); good = 0; prUpAt = performance.now(); } // 212 C P3: back up after 5 good seconds, never within 10 s of a drop (20, 40 … 160 s on a phone where the step up keeps failing: no 15 s see-saw)
    if (perfEl) { const i = renderer.info.render; perfEl.textContent = $t('품질 {0}{1}  삼각형 {2}k\nFPS {3}  ({4}ms, 최장 {5}ms)\n픽셀 비율 {6}x{7} / 기기 {8}x  {9}×{10}\n드로콜 {11}\nGPU {12}', QUALITY.gfx, PREFS.saver ? $t(' (절약 {0}fps)', fpsCap()) : '', (i.triangles / 1000).toFixed(0), fps.toFixed(0), (1000 / fps).toFixed(1), (worst * 1000).toFixed(0), pr.toFixed(2), lite ? $t(' (유리 간이)') : '', (window.devicePixelRatio || 1).toFixed(2), renderer.domElement.width, renderer.domElement.height, i.calls, gpu); }
    fN = 0; fT = 0; worst = 0;
  }

  let active = true, lastTag = '', noteAt = 0;
  function setActive(on) { if (!on) flushSteps(); lastTag = null; active = on; renderer.domElement.style.display = on ? '' : 'none'; clock.getDelta(); fN = fT = slow = good = 0; camState = null; if (!on) ambience(null); else if (DEBUG) window.__hab = dbg;
    // <d348>
    if (D348) { if (!on) batch348.clear(); else if (!decorOn) batch348.build([...placed.values()]); } // 348 D: no instances kept while away (models change and go meanwhile)
    // </d348>
  } // paused (and hidden: another habitat may share the container) while the world map is shown; inbox 154 B: lastTag null makes the next frame send this board's tag (or none) again
  const clock = new THREE.Clock();
  function tick(id = loop) {
    if (dead || id !== loop) return;
    rafOf.requestAnimationFrame(() => tick(id));
    if (linking) clock.getDelta(); /* the wait is no slow frame (perf) */ if (!active || linking) return; // 393 ②: still while the shaders link (under the curtain or the cloud): the mist, the glide in, the walks start when it is seen (review)
    const now = performance.now(), iv = 1000 / fpsCap(); gapS += (Math.min(now - lastRaf, 100) - gapS) * 0.1; lastRaf = now;
    if ((PREFS.smooth !== true || PREFS.saver || deskOn) && gapS < iv * 0.7) { if (now - lastDraw < iv - 4) return; lastDraw = Math.max(lastDraw + iv, now - 4); } // 26-3 배터리 절약; 212 C P2: 60 a second unless 설정 › 부드럽게(120). lastDraw steps by iv (not now): a 144 Hz screen draws 60, not 72; only on a screen 1.4 times faster than the cap (a 60 or 75 Hz screen draws every frame: capped, 75 Hz drew 56 with hitches and 60.05 Hz dropped a frame every 10 s)
    const raw = clock.getDelta(), dt = Math.min(PREFS.saver || deskOn ? 0.075 : 0.05, raw), t = clock.elapsedTime; // 15 fps: steps of 1/15 s keep the walk at speed
    const w = sky.now(), L = light(w.gray); habitat.ctx.night = L.night; habitat.ctx.rain = w.rain + w.snow; habitat.ctx.az = Math.atan2(camera.position.z - controls.target.z, camera.position.x - controls.target.x); flies?.(t, L.night); glows?.night(L.night); ambience(habId, L.night, w.rain, w.snow); // walk.js / swim.js: sleepier at night, shelter or swim in the rain (25-1: the snow's snow alike)
    windTime.value = t; habitat.update(dt, t); mistTick(t, dt); if (habitat.ctx.shade) { habitat.ctx.shade = false; renderer.shadowMap.needsUpdate = true; } /* 129: a fixture popped up */ bugs.tick(t, L.night, w.rain); wildFlies?.(t, L.night); lilies(lilyK); // 17-3
    if (t > noteAt) { noteAt = t + 2; const es = [...placed.values()]; // 23-2 도전 과제: what is on screen now
      if (L.night > 0.5) ui.note?.('lights', es.filter(e => e.light).length);
      if (w.rain > 0.3) ui.note?.('roof', Math.max(0, ...es.filter(e => e.roof?.under).map(e => [...actors.values()].filter(a => Math.hypot(a.position.x - e.roof.x, a.position.z - e.roof.z) < e.roof.under.r).length)));
    }
    if (train && stepTrain(train.T, train.net, dt, habitat.ctx.crowd, train.st) === 'toot') sfx('train'); // 28-4: before the riders (play.js reads its cars)
    if (train) placeCars();
    for (const a of actors.values()) a.update(dt, t);
    if (wildOn && t > stepAt) { stepAt = t + 0.5; // 17-3: the steps (a cell entered)
      for (const a of actors.values()) { if (a.rec.wg || a.rec.guest) continue; const x = a.position.x, z = a.position.z, k = `${Math.floor(x / U)},${Math.floor(z / U)}`;
        if (inCell.get(a) === k) continue; inCell.set(a, k); if (!habitat.paintable(x, z) || bareAt(k)) continue; steps[k] = (steps[k] || 0) + 1; stepWho[a.rec.species] = (stepWho[a.rec.species] || 0) + 1; }
      if (t > sendAt) { sendAt = t + 30; flushSteps(); } }
    tie(); if (habitat.ctx.fresh[0]?.until < performance.now()) habitat.ctx.fresh.shift(); // 17-1
    if (t > homeAt && !decorOn) { homeAt = t + 1; penCheck(); }
    hear(camera, controls.target, actors, habitat.ctx, D.list, underfoot); // 13-0: the world's sounds where they are
    updPuffs(dt); updSnow(dt); myth?.tick(dt, t); for (const g of guests) g.tick(dt, t);
    for (const e of placed.values()) e.obj.userData.tick?.(t); ed?.obj.userData.tick?.(t); // props that move (pinwheel, swing, boat...)
    if (ed && ed.on == null && fits(ed.P, ed.x, ed.z, SZ(ed)) !== ed.ok) moveEdit(ed.x, ed.z); // animals walk in and out of the held prop's spot (28-5: at its size; one on a top spot has none)
    if (grassDirty) { grassDirty = false; mask(hideGrass); }
    // a pinch / wheel moves the camera between frames (OrbitControls updates in its own handlers): the distance is theirs now
    unguard(); // undo last frame's guard (unless a pointer handler has, and moved the camera since)
    if (focus && !zoomed && Math.abs(camera.position.distanceTo(controls.target) - rEnd) > 1e-3) { zoomed = true; extra = 0; }
    if (trainCam) { if (!train) trainCam = false; else { const c = train.T.cars[0]; trainAim.at.set(c.x, c.y + 0.4, c.z); aim = trainAim; // 28-4 기차 따라가기 (a drag or a pinch sets how far, how high)
      if (held) { off.copy(camera.position).sub(controls.target); sph.setFromVector3(off); trainAim.radius = sph.radius; trainAim.phi = sph.phi; } } }
    if (peekT && (focus || decorOn || snapOn || trainCam)) peekT = 0, back0 = hello = null;
    else if (peekT && (peekT -= dt) <= 0) { peekT = 0; if (back0 === 'home') overview(); else aim = back0; back0 = null; } // inbox 43: back from the new friend (64-A: the first, the start view on it)
    if (hello && (hello.t -= dt) <= 0) { const a = hello.a; hello = null; if (a.obj.visible) { a.poke(); ui.hello?.(...project(a.obj, height(a) * 0.8)); } } // inbox 64-A
    if (spotMesh && (decorOn || spotHeld()) && Math.abs(ringR() - spotK) > 0.6) spotPaint(); // 221 C ③: the camera went past a ring width step (0.1 dead band: no rebuild each frame on a step's edge, review)
    if (homeOn && !focus && !aim && !peekT && !decorOn && !snapOn && !trainCam && (homeT -= dt) <= 0) { homeT = 1; if (actors.size && actors.size <= 3) { setHome(); goingHome = true; } }
    feedWheel(dt); steerCamera(dt); if (deskOn) deskCam(dt);
    if (!focus && !(DEBUG && window.__hab.free)) { // keep pan inside the board (screenshot script can lift this); eased so leaving a follow near the edge doesn't jump
      const T = controls.target, k = 1 - Math.exp(-dt * 8);
      want.set(THREE.MathUtils.clamp(T.x, ...panX), goingHome || skyOn ? T.y : 0, THREE.MathUtils.clamp(T.z, ...panZ)).sub(T).multiplyScalar(k);
      T.add(want); camera.position.add(want);
    }
    if (S186 && decorOn && !focus && !aim) { // 202 B-12: a 꾸미기 drag or zoom keeps the board on screen (eased like the clamp above)
      const T = controls.target, k = 1 - Math.exp(-dt * 8); off.copy(camera.position).sub(T); sph.setFromVector3(off);
      want.copy(T); fitIn(want, sph.phi, sph.theta, sph.radius, FIT_DECOR); want.sub(T).setY(0).multiplyScalar(k); T.add(want); camera.position.add(want);
    }
    const tag = focus ? label(focus) : '', k = tag + (focus?.rec.id ?? ''); if (k !== lastTag) { lastTag = k; ui.tag?.(tag, focus?.rec); } // stage can change while followed
    band(dt);
    want.copy(controls.target); controls.update();
    if (focus && held && !decorOn && (panned += want.distanceTo(controls.target)) > 0.08 * near) setFocus(null); // the view moved: stop following
    camUi();
    guard(); rEnd = real.distanceTo(controls.target); clearView(); fadeProps(dt);
    if (t > skyAt) { skyAt = t + 1; skyT = ui.skyNow?.(habId) ?? null; } fx.draw(t, dt, skyT, L, w.gray); sky.draw(t, w, L, !!skyT?.bow2); // 16-2
    // <fest249>
    updLamps(dt);
    // </fest249>
    RIM.value = snapOn ? 0 : 0.2 * THREE.MathUtils.clamp((rEnd - 90) / 90, 0, 1); HAB89.value = snapOn ? 0 : 1; WET127.value = w.rain; renderer.render(scene, camera); RIM.value = 0; HAB89.value = 0; WET127.value = 0; // inbox 63: faint rim only far out; 97: the ?m89 looks' habitat level
    perf(raw);
  }
  // 16-3 책상 모드: every 25 s (움직임 줄이기 40 s) another friend on show, seen from 3x its nearest a little from the side, the view slowly going round it
  function deskCam(dt) {
    if ((deskT -= dt) <= 0) { deskT = calm() ? 40 : 25; const vis = [...actors.values()].filter(a => a.obj.visible), a = vis[Math.floor(Math.random() * vis.length)];
      if (a && a !== focus) { setFocus(a); glide = { radius: 3 * near, phi: 1.05 }; } }
    off.copy(camera.position).sub(controls.target); sph.setFromVector3(off); sph.theta += dt * (calm() ? 0.02 : 0.05); camera.position.copy(controls.target).add(off.setFromSpherical(sph));
  }
  const camR = new THREE.Vector3(); // 194 0-1 ③: a ground circle's radius on the screen (px), across the view
  function pxR(x, z, r) { const c = new THREE.Vector3(x, D.y(x, z), z), [ax, ay] = project({ position: c }, 0); camR.setFromMatrixColumn(camera.matrixWorld, 0).setY(0).normalize().multiplyScalar(r);
    const [bx, by] = project({ position: c.add(camR) }, 0); return Math.hypot(bx - ax, by - ay); }
  function project(obj, lift = 2.4) { const v = obj.position.clone(); v.y += lift; v.project(camera); const r = renderer.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; }
  function resize() {
    pr = Math.min(pr, maxPR()); renderer.setPixelRatio(pr); renderer.setSize(W(), H());
    camera.aspect = W() / H(); camera.updateProjectionMatrix(); viewUp();
    HOME.wide = homeRadius(); setHome(); controls.maxDistance = allRadius() * 1.15;
  }
  window.addEventListener('resize', resize, sig);
  // 27-1: the habitat on screen (a built one entered again is only set active, not started again)
  const dbg = DEBUG && { scene, camera, controls, renderer, actors, project, placed, habitat, level, nature, natSpots: () => natSpots, decor, wild: () => ({ H: wildH, layer: wild, cells: wildCells, trail: trailPaint, bugs: wildBugs, flies: wildFlies?.n ?? 0, lily: lilyK, steps, flush: flushSteps }), ed: () => ed, snow: () => ({ pile: pileObj, site: site?.obj, balls }), myth, cam: () => ({ focus: focus?.rec.species ?? null, aim: !!aim, glide: !!glide }), fadeFor: (o, a) => { const v = middle(a, new THREE.Vector3()); return v && fadesFor(o, v); } }; if (DEBUG) { window.__hab = dbg; (window.__habs ??= {})[habId] = dbg; } // __habs: each built one (others are built ahead) // ed: the held prop (inbox 52 tests); fadeFor: tools/fade-sweep.mjs (239 A)
  if (reveal) overview(true); // out to the wider board while the mist draws back
  // 28-1: a zone just opened (main.js): the camera glides out over it, and up to 4 animals run to its spots
  function showZone(k) {
    const s = strip(habId, k), sp = habitat.ctx.spots.filter(p => p.k === k), C = THREE.MathUtils.clamp;
    setFocus(null); goingHome = false;
    // a little in from the strip's middle (the old ground beside it shows, not the empty table past the edge), the same closeness at
    // step 1 and step 6 (HOME.radius grows with the board, kR). inbox 34: nearer than the home view, and along a side strip at its
    // hills and pools, so the zone's landmark is big on the screen
    const ix = RV ? 0 : { '+x': -3, '-x': 3 }[s.side] || 0, iz = s.side === '+z' ? -2.5 : 0, big = zoneSet(habId, k).F.filter(f => f.k === k && (f.t === 'hill' || f.t === 'pool'));
    const cz = big.length && s.side !== '+z' ? big.reduce((a, f) => a + f.z, 0) / big.length : s.cz;
    const own = RV && zoneSet(habId, k).F.find(f => f.k === k && f.aim); // 143 B: the zone's own aim, that much farther out (the fork: on its wheel, the cottage on one side and the stones on the other)
    const cx = own ? own.x : RV && big.length && s.side !== '+z' ? big.reduce((a, f) => a + f.x, 0) / big.length - ({ '+x': 1.5, '-x': -1.5 }[s.side] || 0) : s.cx; // 129: on the landmark itself (a little in: not the table past the edge)
    aim = { at: new THREE.Vector3(C(cx + ix, ...panX), 0, C(cz + iz, ...panZ)), radius: HOME.wide / kR * 0.48 * (own ? own.aim : 1), phi: 0.78, rate: RV ? 1.3 : 0 }; // 129: a slow glide (95% in 2.3 s)
    const far = a => Math.hypot(a.position.x - s.cx, a.position.z - s.cz); // the nearest four: they get there while the camera looks
    if (RV) { // 129 넓히는 순간: the mist blown off; the nearest one or two (of the kinds a spot is for) run in and do the zone's own thing there
      sfx('unveil'); const near = idle().sort((a, b) => far(a) - far(b)), e = { '+x': s.r[0] - 1.5, '-x': s.r[1] + 1.5, '+z': s.r[2] - 1.5, '-z': s.r[3] + 1.5 }[s.side];
      const from = p => p.act === 'tumble' && p.to ? p.to : s.side[1] === 'x' ? [e, p.z] : [p.x, e], used = []; let n = 0; // 145 B: the roller starts at the lane's foot (the roll's end), runs up it and rolls down; under the veil: put just outside the zone, level with its spot (the nearest spots first), so they run straight in while the camera looks
      const gap = p => (p.act === 'rest' ? 99 : 0) + Math.abs((s.side[1] === 'x' ? p.x : p.z) - e); // the zone's own thing first (a plain rest last)
      for (const p of [...sp].sort((a, b) => gap(a) - gap(b))) { if (p.act === 'leafnap' && used.some(u => u.to === p.to)) continue; // q1: a bed's day and night spots: one sleeper
        let a; while ((a = n < 2 && near.find(a => !p.who || p.who.includes(a.rec.species))) && !(a.send(p.x, p.z, p.act, { fast: true, to: p.to, soak: p.soak }) && (a.busy() || a.state !== 'idle'))) near.splice(near.indexOf(a), 1); // 143 B: no way there from where it stands (another land, over a bridge): the next nearest
        if (!a) continue;
        const at = nearest((x, z) => habitat.ctx.walkable(x, z) && free(habitat.ctx.crowd, a.body, x, z) && used.every(([u, v]) => Math.hypot(u - x, v - z) > 2), from(p));
        a.drop(...at, 1e-3); at.to = p.to; used.push(at); n++; near.splice(near.indexOf(a), 1); // 1e-3: on the ground at once (no fall)
      }
    } else if (sp.length) idle().sort((a, b) => far(a) - far(b)).slice(0, 4).forEach((a, i) => { const p = sp[i % sp.length]; a.send(p.x + (Math.random() - 0.5) * 2, p.z + (Math.random() - 0.5) * 2, 'run', { fast: true }); });
  }
  // 28-1 넓히기 전과 비교: the open ground from straight above, w px wide (no mist), and the first board's part of it alone on the table
  function topView(w = 600, pad = 0) { // pad: 184 ④ 위에서 한 장 takes the yard's frame round the open ground too
    const r = open.map((v, i) => v + (i % 2 ? pad : -pad)), h = Math.round(w * (r[3] - r[2]) / (r[1] - r[0])), cx = (r[0] + r[1]) / 2, cz = (r[2] + r[3]) / 2;
    const cam = new THREE.OrthographicCamera(-(r[1] - r[0]) / 2, (r[1] - r[0]) / 2, (r[3] - r[2]) / 2, -(r[3] - r[2]) / 2, 1, 200);
    cam.up.set(0, 0, -1); cam.position.set(cx, 80, cz); cam.lookAt(cx, 0, cz); cam.updateMatrixWorld(); // the back (-z) at the top, as the home view
    const mv = mistTick.mesh.visible, lv = lamps?.visible; mistTick.mesh.visible = false; if (lamps) lamps.visible = false; // 418 review: nor the 풍등 and their pool
    renderer.setPixelRatio(1); renderer.setSize(w, h, false); renderer.render(scene, cam);
    const now = document.createElement('canvas'); now.width = w; now.height = h; now.getContext('2d').drawImage(renderer.domElement, 0, 0);
    mistTick.mesh.visible = mv; if (lamps) lamps.visible = lv; renderer.setPixelRatio(pr); renderer.setSize(W(), H()); renderer.render(scene, camera);
    const was = document.createElement('canvas'), c = was.getContext('2d'), X = x => (x - r[0]) / (r[1] - r[0]) * w, Y = z => (z - r[2]) / (r[3] - r[2]) * h, B = BOARD0;
    was.width = w; was.height = h; c.drawImage(now, X(B[0]), Y(B[2]), X(B[1]) - X(B[0]), Y(B[3]) - Y(B[2]), X(B[0]), Y(B[2]), X(B[1]) - X(B[0]), Y(B[3]) - Y(B[2]));
    return { was, now };
  }
  // 17-2 the 작품 card's view: turned to a side where the camera stands clear (the guard would pull it in close by a rock or a
  // tree at the board's edge), and aimed a little in front of it so the 작품 shows above the card (the lower 40% of the screen)
  function artView(x, z) {
    setFocus(null); goingHome = homeOn = false; // it stays on the 작품 (a drag does the same)
    const R = 10, phi = 0.9, s = R * Math.sin(phi), h = R * Math.cos(phi), d = 0.2 * R, ax = x * U, az = z * U;
    const clear = th => { const cx = ax + (s + d) * Math.sin(th), cz = az + (s + d) * Math.cos(th); if (habitat.floor(cx, cz) + 0.8 > h) return false;
      for (const L of [habitat.solid, D.list]) for (const o of L) { const R0 = o.r + 0.5;
        if (o.water || (o.nat && o.open) || (ax - o.x) ** 2 + (az - o.z) ** 2 < R0 * R0) continue;
        if ((cx - o.x) ** 2 + (cz - o.z) ** 2 < R0 * R0 && h < floorOf(o) + (o.h ?? 1.2) + 0.3 + R0) return false; }
      return true; };
    const th0 = sph.setFromVector3(off.copy(camera.position).sub(controls.target)).theta; let theta = th0;
    for (let i = 0; i < 24; i++) { const th = th0 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * Math.PI / 12; if (clear(th)) { theta = th; break; } }
    aim = { at: new THREE.Vector3(THREE.MathUtils.clamp(ax + d * Math.sin(theta), ...panX), 0, THREE.MathUtils.clamp(az + d * Math.cos(theta), ...panZ)), radius: R, phi, theta };
  }
  hold(ready(scene)); tick(); // 393 ②: what is built so far starts linking now (off the main thread), the first frame waits for it
  if (DEBUG) Object.assign(dbg, { showZone, topView, setFocus, fx, artView, overview });
  // <fest249>
  if (DEBUG) { const sn = dbg.snow; dbg.snow = () => ({ ...sn(), lights }); } // 249 C photo tools: snow().lights
  // </fest249>
  // <d348>
  if (DEBUG && D348) { // 348 D perf: n placed props more (not saved: fake records, f348), the batching on / off
    dbg.sync348 = (n, ids = 'flowers bench fence tulips stones mushrooms log hay'.split(' ')) => { const [cx, cz] = habitat.ctx.landing, w = Math.ceil(Math.sqrt(n * 1.5));
      fake348 = Array.from({ length: n }, (_, i) => ({ uid: 9e8 + i, f348: 1, prop: ids[i % ids.length], hab: habId, placed: true, x: +((cx + (i % w - w / 2) * 1.3) / U).toFixed(4), z: +((cz + (Math.floor(i / w) - n / w / 2) * 1.3) / U).toFixed(4), rot: (i % 4) * Math.PI / 2 }));
      syncProps(); return placed.size; };
    dbg.batch348 = v => { if (v != null) { batch348.set(v); syncProps(); } return { on: batch348.on, meshes: batch348.n }; }; }
  // </d348>
  return {
    resize, overview: toggle, near281(x, z) { setFocus(null); goingHome = homeOn = false; aim = { at: new THREE.Vector3(THREE.MathUtils.clamp(x * U, ...panX), 0, THREE.MathUtils.clamp(z * U, ...panZ)), radius: homeFit(0) * YARD_NEAR, phi: sph.setFromVector3(off.copy(camera.position).sub(controls.target)).phi, rate: 8 }; }, /* 294: after 놓기, one glide to the placed props at the yard's usual distance (~0.6 s) */ front, setActive, sync, drop, syncProps, decor, revealed: mistTick.done, artSpot, // 17-2
    artView, syncWild, showZone, topView, setPals: (m, d) => { habitat.ctx.bf = m; habitat.ctx.duo = d; }, // 17-1; 113 d: id -> the prop the two like
    myth, guests, pile: pileShow, snowman,
    // <fest249>
    lamps: skyLamps, lights: festLights,
    // </fest249>
    building: () => !!site, ball: () => performance.now() - ballAt < 6000, // 15-2 첫눈 (ui/event.js, photo.js)
    // 27-2: the shaders of what is out now, made before the curtain lifts (main.js). inbox 49: not three's compileAsync, which reads each material's
    // program in a timer: a material let go meanwhile (a habitat built again) or a context given back (new renderer.properties) threw
    // 'isReady' of undefined there, uncaught, and the curtain never lifted. Here gone = ready, and it always ends (10 s at most)
    // 256 A: the first guest's ground (land.js, ~2 s on a slow phone the first time) made here too, under the curtain
    warm: () => { try { habitat.ctx.land(''); } catch { /* made when a guest comes, as before */ } warmed = true; return hold(ready(scene)); },
    natives: habitat.natives && { list: habitat.natives.list.map(n => ({ ...n, x: n.x / U, z: n.z / U })), rings: habitat.natives.rings }, // 22-1: for the save (main.js)
    pose: () => ({ target: controls.target.clone(), position: camera.position.clone() }),
    // 24-1 사진 모드: the wider camera band; shot(ratio): this frame drawn again at that pixel ratio, copied out (a 2D canvas)
    // inbox 42 G: the preview is fitted under the panel by photo.js (a CSS transform; taps read the canvas rect), the view itself is whole
    canvas: renderer.domElement, snap(on) { snapOn = on; if (on) tryOff(); }, // 347: 사진 모드 takes no try-on view (its offset, the hidden ones)
    sky: () => ({ hour: hourNow(), kind: weatherNow(habId).kind }), // 15-1: what a photo shows (the event album)
    // 16-2 하늘 보기: on, the target goes up 6 m and the camera down to ~2.7 m, 24 m back: looking 8 deg up over the friends at the sky; off, home
    skyView(on) { skyOn = on; skyAt = 0; if (!on) return void overview(); setFocus(null); goingHome = homeOn = false; trainCam = false;
      const T = controls.target; aim = { at: new THREE.Vector3(THREE.MathUtils.clamp(T.x, ...panX), 6, THREE.MathUtils.clamp(T.z, ...panZ)), radius: 24, phi: deg(98) }; },
    skyOn: () => skyOn,
    desk(on) { deskOn = on; deskT = 0; if (on) { setFocus(null); aim = null; goingHome = homeOn = trainCam = skyOn = false; } else overview(); }, // 16-3
    raf(win) { rafOf = win; loop++; tick(); }, // 16-3 작은 창: the frames from the window the canvas is in (the old loop ends)
    skyState: () => { const w = sky.now(); return { gray: w.gray, bow: w.bow ?? 0, night: habitat.ctx.night ?? 0 }; },
    spot: r => { const p = spot(r); return p && [+(p[0] / U).toFixed(4), +(p[1] / U).toFixed(4)]; }, // a free spot near the view's middle, in save units (a gift)
    shot(ratio) {
      renderer.setPixelRatio(ratio); renderer.setSize(W(), H()); renderer.render(scene, camera);
      const c = document.createElement('canvas'); c.width = renderer.domElement.width; c.height = renderer.domElement.height; c.getContext('2d').drawImage(renderer.domElement, 0, 0);
      renderer.setPixelRatio(pr); renderer.setSize(W(), H()); renderer.render(scene, camera); return c; // drawn again: setSize cleared the screen
    },
    dispose() { dead = true; ac.abort(); unkit(pileObj); unkit(site?.obj);
      // <d348>
      if (D348) { batch348.dispose(); cells.dispose(); }
      // </d348>
      // <fest249>
      unkit(lamps); unkit(lights); // 238 E2, 249 C
      // </fest249>
      glows?.dispose(); scat?.dispose(); spotMesh?.geometry.dispose(); spotMat?.dispose(); /* 194 0-5 */ habitat.dispose?.(); for (const g of guests) g.dispose(); controls.dispose(); unhook(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove(); boxEl.remove(); perfEl?.remove(); }, // replaced (21-3b, main.js)
    look(id) { const a = actors.get(id); if (!a) return false; setFocus(a); front(); watch = true; return true; }, // inbox 20: follow one and turn to its face (friends list, 「연못에서 보기」); 26-4 a touch lets go
    tryCam(id) { if (id == null) return void (tryK && (tryOff(), setFocus(null))); const a = actors.get(id); if (!a) return false; // 347 입혀 보기: on (its id) / off (null: and not followed)
      setFocus(a); front(); tryK = { a, hid: new Set(), turn: TRY_TURN }; viewUp(); let turn = TRY_TURN, r = fit(a, TRY_FILL, TRY_PHI, faceOf(a) + turn); // 406 ③: the view offset first (the fit reads the camera's projection: without it the first distance came out 13.6 for 22) // 347: the first of these turns with no prop (a tree, a hay roll) round the camera or before it, else the usual one (props in the way fade)
      for (const t of [TRY_TURN, -TRY_TURN, 2 * TRY_TURN, -2 * TRY_TURN, 0]) { const d = fit(a, TRY_FILL, TRY_PHI, faceOf(a) + t); if (!inSolid(v3.setFromSphericalCoords(d, TRY_PHI, faceOf(a) + t).add(at), at)) { turn = t; r = d; break; } }
      tryK.turn = turn; glide.radius = r; glide.phi = TRY_PHI; viewUp();
      // 406 ③: no 0.7 s glide from where the camera was (from the habitat's far view it passed over empty ground): at once on it, at this
      // first distance (its model's height while the model is coming); the measures below ease it from there
      tw = null; controls.target.set(a.position.x, a.position.y + lift, a.position.z); camera.position.copy(controls.target).add(v3.setFromSphericalCoords(r, TRY_PHI, faceOf(a) + turn));
      // 403: opened right after the trip to its habitat (event.js tryOpen: nav.go) its model is still coming: the first fit measured a part of it
      // (1.2 lift: the reindeer's head off the top; or close on its body). Fit again, its middle too, each frame till the measure holds 0.5 s (10 s at most)
      // 406 ③: 15 s at most by the clock (600 frames was 20 s at 30 fps); a measure from its model's height alone (no part yet) never counts as holding
      { const t0 = performance.now(); let still = 0; const again = () => { if (dead || tryK?.a !== a || glide == null || performance.now() - t0 > 15000 || still > 30) return; const l = 0.5 * height(a), d0 = glide.radius; if (Math.abs(l - lift) > 0.02 * lift) lift = l;
        const d = fit(a, TRY_FILL, TRY_PHI, faceOf(a) + tryK.turn); if (Math.abs(d - d0) > 0.02 * d) { glide.radius = d; still = 0; } else if (fit.real) still++; requestAnimationFrame(again); }; requestAnimationFrame(again); }
      return true; },
    trying: () => !!tryK, // 347: ui/event.js ends its bar when the view went (꾸미기, 하늘 보기, 기차, 사진 모드)
    centreOn(id) { const a = actors.get(id); if (!a) return false; centre(a.obj.position); return true; }, // 236 B (?tut228) Q14 나: the tutorial brings an animal off screen back (no follow)
    unfollow: () => { trainCam = false; setFocus(null); }, followed: () => trainCam ? 'train' : focus?.rec.id ?? null, // 26-4 사진 모드 따라가기
    hasTrain: () => !!train, followTrain() { if (!train) return false; setFocus(null); Object.assign(trainAim, { radius: 9, phi: 1 }); goingHome = false; trainCam = true; return true; }, // 28-4
    where(id) { const a = actors.get(id); if (!a?.obj.visible) return null; if (!S186) return project(a.obj, height(a) + 0.3); // screen point above an animal
      const b = new THREE.Box3().setFromObject(a.look.obj), p = project(a.obj, 0), v = new THREE.Vector3(); let top = Infinity; // 199 C (?s186): above the body's top on screen (the card never covers it)
      for (let k = 0; k < 8; k++) { v.set(k & 1 ? b.max.x : b.min.x, k & 2 ? b.max.y : b.min.y, k & 4 ? b.max.z : b.min.z); top = Math.min(top, project({ position: v }, 0)[1]); }
      return [p[0], top - 4]; },
    // 66-1 떠돌이 손님 (game/guests.js judge): what is round x, z (m) within r: ground tags, prop ids, friends (not guests)
    guestLook(x, z, r) { const c = habitat.ctx, h = c.heightAt, near = (o, rr = 0) => Math.hypot(o.x - x, o.z - z) < r + rr, ground = [];
      const ring = [0, 1, 2, 3, 4, 5, 6, 7].map(k => [x + Math.cos(k * 0.785) * r, z + Math.sin(k * 0.785) * r]);
      if (c.water != null && [[x, z], ...ring.map(([a, b]) => [(a + x) / 2, (b + z) / 2]), ...ring].some(([a, b]) => h(a, b) < c.water - 0.05)) ground.push('물가');
      if (underfoot(x, h(x, z), z) === 'grass') ground.push('풀밭');
      if (h(x, z) - ring.reduce((s, [a, b]) => s + h(a, b), 0) / 8 > GUEST_HIGH) ground.push('높은 곳');
      if ((c.shelter || []).some(o => near(o, o.r || 1))) ground.push('그늘');
      const props = [...[...placed.values()].filter(e => near(e.spot, e.spot.r)).map(e => e.prop), ...natSpots.filter(o => near(o, o.r)).map(o => o.prop)];
      const pals = [...actors.values()].filter(a => !a.rec.guest && a.obj.visible && near(a.position)).map(a => ({ species: a.rec.species, baby: a.rec.stage === 'baby' }));
      return { ground, props, pals }; },
    guestEntry(from, rng, want, show) { const c = habitat.ctx, wet = (x, z) => c.water != null && [0, 1, 2, 3, 4, 5].some(k => c.heightAt(x + Math.cos(k * 1.05) * 2.5, z + Math.sin(k * 1.05) * 2.5) < c.water - 0.05);
      const at = [controls.target.x + (rng() - 0.5) * 6, controls.target.z + (rng() - 0.5) * 6], L = c.land(''), ok = (x, z) => x > panX[0] - 2 && x < panX[1] + 2 && z > panZ[0] - 2 && z < panZ[1] + 2 && c.walkable(x, z) && free(c.crowd, GUEST_BODY, x, z) && L.root(L.id(x, z)) === L.main; // the main land: a friend can be brought (not an island, not a pen); where the camera can go
      const seen = (x, z) => { tmpV.set(x, c.heightAt(x, z) + 0.4, z).project(camera); return tmpV.z < 1 && Math.abs(tmpV.x) < 0.7 && tmpV.y > -0.6 && tmpV.y < 0.55; }; // 66-1: in view (clear of the bars), else anywhere near
      const fit = (s, w, d) => (x, z) => ok(x, z) && (!d || from !== 'stream' || wet(x, z)) && (!s || seen(x, z)) && (!w || !want || want(x, z));
      if (show && (carry || decorOn || tryK)) return null; // the tutorial's guest waits till the camera may go to it (꾸미기 closing goes back to the full view; 424: 입혀 보기 too, its setFocus(null) ended the try-on)
      const go = p => { if (show && !seen(...p)) { setFocus(null); aim = { at: new THREE.Vector3(THREE.MathUtils.clamp(p[0], ...panX), 0, THREE.MathUtils.clamp(p[1], ...panZ)), radius: camera.position.distanceTo(controls.target), phi: sph.setFromVector3(off.copy(camera.position).sub(controls.target)).phi }; goingHome = false; } return p; };
      for (const k of show ? [[1, 1, 1], [1, 1, 0], [0, 1, 1], [0, 1, 0]] : [[1, 1, 1], [1, 1, 0], [1, 0, 1], [1, 0, 0]]) { const p = nearest(fit(...k), at); if (fit(...k)(...p)) return go(p); } return go(nearest(fit(0, 0, 1), at)); }, // in view first, then not happy there yet, then by the stream it came down; 튜토리얼 손님: where its wish works (its ground met, not happy yet), the view glides to it
    guestEnv() { if (snapOn && guestEnvAt) return guestEnvAt; const n = (habitat.ctx.night ?? 0) >= 0.5, w = weatherNow(habId), s = n && ui.skyNow?.(habId); // the real clock and weather (사진 모드's picked night or rain: the last real one)
      return guestEnvAt = { hab: habId, night: n, rain: w.rain > 0.5, snow: w.snow > 0.5, sky: !!(s?.ev && (s.meteor || s.aurora || s.comet)) }; },
    guestPos(id) { const a = actors.get(id); return a ? [a.position.x, a.position.z] : null; },
    camAt: () => [controls.target.x, controls.target.z], // 199 B-11 ?g190 의뢰 사진: where the camera looks (judged there)
  };
}
