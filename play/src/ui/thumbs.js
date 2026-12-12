// Small still pictures for the UI (codex cells, nest eggs and slots): the real figures and eggs in their real materials,
// drawn once each by one small offscreen renderer under the habitat's sun and sky, cached as image URLs.
import * as THREE from 'three';
import { makeSkyEnv, nightGlow } from '../habitat/toyKit.js';
import { TIMES } from '../habitat/daylight.js';
import { makeFigure, loadModel, loadAcc, accModel } from '../animals/figure.js';
import { makeEgg } from '../animals/growth.js';
import { loadMyth, makeMyth } from '../animals/mythic.js';
import { eggMat } from '../animals/materials.js';
import { SP, variantsOf, PROP } from '../game/rules.js';
import { shape } from '../habitat/stamps.js';

const SIZE = 192, BG = '#fbf1e1', NIGHT_BG = '#2b3356'; // BG = the cell colour in style.css (fake glass bends what is behind it); NIGHT_BG = .codex.night .cell
let S, R, scene, cam, gone = true; // gone: none yet, or its context lost (inbox 53)
const cache = new Map(), sil = new THREE.MeshBasicMaterial({ color: '#d8c4a4' });

// a renderer and an empty scene lit like the habitat (also the nest menu's hatch stage)
export function studio(opts) {
  const R = new THREE.WebGLRenderer({ antialias: true, ...opts });
  R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.setClearColor(BG, 1);
  const sunDir = new THREE.Vector3(-22, 40, -14).normalize(); // same sun as the habitat
  const scene = new THREE.Scene(); scene.environment = makeSkyEnv(R, sunDir);
  const sun = new THREE.DirectionalLight('#ffe6c4', 2.1); sun.position.copy(sunDir).multiplyScalar(40); scene.add(sun);
  return { R, scene, sun };
}
// 21-1 밤에 보기 (cabinet, codex): a studio under the night's moon and sky (daylight.js TIMES) with the glow uniform up; off: the day again
export function nightLights(s, on) {
  const T = TIMES[on ? 3 : 1];
  s.envs ??= [s.scene.environment, makeSkyEnv(s.R, new THREE.Vector3(...TIMES[3].sun).normalize(), TIMES[3])];
  s.scene.environment = s.envs[on ? 1 : 0]; s.sun.color.set(T.col); s.sun.intensity = T.I; s.sun.position.set(...T.sun).normalize().multiplyScalar(40);
  nightGlow.value = on ? 1 : 0;
}
function setup() {
  R?.dispose(); gone = false; // inbox 53: lost, or lost and given back (its sky texture is gone then): a new one on a new canvas, so no thumb comes out blank
  S = studio({ preserveDrawingBuffer: true }); ({ R, scene } = S); R.setSize(SIZE, SIZE, false);
  const c = R.domElement, drop = () => { if (R?.domElement === c) gone = true; }; c.addEventListener('webglcontextlost', drop); c.addEventListener('webglcontextrestored', drop);
  cam = new THREE.PerspectiveCamera(22, 1, 0.1, 200);
}
function shoot(obj, silhouette = false, night = false, alpha = 1, look = {}) { // alpha 0: no background (14-1 the 신수 card's stand shows under it)
  if (gone) setup(); // look (249 C): yaw, how far turned from facing us; glow, the night glow (1: as the habitat's night)
  const was = nightGlow.value; if (night) { nightLights(S, true); R.setClearColor(NIGHT_BG, 1); nightGlow.value = look.glow ?? 1; }
  obj.rotation.y = -Math.PI / 2 + (look.yaw ?? 0.45); scene.add(obj); // facing us, turned a little (like tools/lineup.html ?a=front)
  const box = new THREE.Box3().setFromObject(obj), c = box.getCenter(new THREE.Vector3()), r = box.getSize(new THREE.Vector3()).length() / 2;
  cam.position.set(c.x, c.y + r * 0.35, c.z + r / Math.tan(THREE.MathUtils.degToRad(11)) * 0.95); cam.lookAt(c);
  sil.color.set(night ? '#4a5382' : '#d8c4a4'); scene.overrideMaterial = silhouette ? sil : null; // a dim shape on the night cell
  try { R.setClearAlpha(alpha); R.render(scene, cam); return R.domElement.toDataURL('image/png'); }
  finally { R.setClearAlpha(1); scene.remove(obj); if (night) { nightLights(S, false); R.setClearColor(BG, 1); nightGlow.value = was; } } // back as the habitat had it, a throw too (249 C review)
}
const once = (k, f) => cache.has(k) ? cache.get(k) : (cache.set(k, f().catch(e => { cache.delete(k); throw e; })), cache.get(k)); // 27-2: a failed one (offline) is made again next time

// figure of a variant in one colour (none = its first), adult unless told, with a secret accessory if given
// (async: the species' model may not be loaded yet)
// 342 ①: acc may be a list (event wear and the secret one)
export const figureThumb = (spId, vId, cId = null, acc = null, stage = 'adult', night = false, alpha = 1) => once(`f${spId}:${vId}:${cId}:${acc}:${stage}${night ? ':n' : ''}${alpha < 1 ? ':a' : ''}`, async () => { await Promise.all([loadModel(SP[spId].model), ...[].concat(acc).map(loadAcc)]); const F = makeFigure(spId, vId, stage, acc, cId); try { return shoot(F.obj, false, night, alpha); } finally { F.skeleton?.dispose(); } }); // 347 ④: its bone texture goes with it
export const wearThumb = k => once('w' + k, async () => shoot(await accModel(k), false, false, 1, { yaw: 0.9 })); // 342 ① ⑤: one accessory alone (the event shop's 치장 rows)
// <fest249> 250 B: left out of the release build (tools/build-web.mjs): only ui/fest.js calls it
// 249 C ②: the 야광 교환권 list: the 야광 look 3/4 on the night cell, its glow down so the shape reads (full, it was a green blob)
export const glowThumb = (spId, color) => once(`g${spId}:${color}`, async () => { await loadModel(SP[spId].model); return shoot(makeFigure(spId, 'glow', 'adult', null, color).obj, false, true, 1, { yaw: 1.0, glow: 0.35 }); });
// </fest249>
// a habitat's decor prop (front +z), turned a little toward us like the figures (a light without its halo sprite: it would widen the framing; 154 F: nor a hidden part, 비눗방울's bubbles)
export const propThumb = (id, make, silhouette = false, night = false) => once('p' + id + (silhouette ? ':s' : '') + (night ? ':n' : ''), async () => { const g = new THREE.Group(), m = make(id); m.remove(...m.children.filter(o => o.isSprite || o.isPoints || o.material?.blending === THREE.AdditiveBlending || o.material?.blending === THREE.CustomBlending || !o.visible)); m.rotation.y = Math.PI / 2 - 0.9; g.add(m);
  const P = PROP[id]; if (P?.stamp) for (const c of m.children) if (!c.userData.flat) c.position.y += shape(P.stamp, Math.hypot(c.position.x, c.position.z) / P.r); // inbox 154 F: the rocks and flowers up on the dome (in the habitat the ground lifts them; here they were inside it: a green lump)
  const z = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()); if (z.y < 0.3 * Math.max(z.x, z.z)) g.rotation.x = 0.55; // 102: a flat one (웅덩이 · 돌길 · 레일 · 연잎) tipped toward us like artThumb (edge-on it was a thin line on the cream); a night pool or sparks no longer widen the framing (모닥불 was a dot); 238 B: nor a 230 light pool (its own blend, not additive: the 석등 was a dot)
  return shoot(g, silhouette, night); }); // 13-2: the 놀이 장면 tab's "?" cells as a flat shape
// 17-2 작품집: a 동물 작품 lies flat on the ground: tipped toward us so its shape shows (its own key: the 꾸미기 cell keeps the plain one)
export const artThumb = (id, make, night = false) => once('a' + id + (night ? ':n' : ''), async () => { const g = new THREE.Group(), m = make(id); m.rotation.y = Math.PI / 2 - 0.9; g.add(m); g.rotation.x = 0.55; return shoot(g, false, night); });
// the species' shape, flat, for codex cells not found yet (wearing an accessory: the album's "?")
export const silhouetteThumb = (spId, acc = null, night = false, alpha = 1) => once('s' + spId + acc + (night ? ':n' : '') + (alpha < 1 ? ':a' + alpha : ''), async () => { await Promise.all([loadModel(SP[spId].model), loadAcc(acc)]); return shoot(makeFigure(spId, variantsOf(SP[spId])[0].id, 'adult', acc).obj, true, night, alpha); }); // 69-3 alpha 0: the 하루 마무리 shadow, no card behind it
export const eggThumb = rarity => once('e' + rarity, async () => shoot(makeEgg(eggMat(rarity)).group));
// 14-1 신수 (one for now: MYTHIC[0]): its shape for the codex's "?", or itself on no background for its card (no embers, no glow pool)
export const mythThumb = (silhouette = false, night = false, alpha = 1) => once(`m${+silhouette}${+night}${alpha}`, async () => { await loadMyth(); const F = makeMyth(); F.pool.removeFromParent(); F.embers.removeFromParent(); F.pose({ gait: 'still' }); F.tick(0, night ? 1 : 0); try { return shoot(F.obj, silhouette, night, alpha); } finally { F.dispose?.(); } }); // 157 C: ?m89's figure frees its materials
