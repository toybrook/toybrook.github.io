// 498/499: a tap near a small target on screen (the 석등 site, the unlit lantern). Pure (no three.js) so tools/check-fest.mjs can test the numbers.
export const NEAR = 32; // px, as the animals' near miss (habitat.js actorAt)
// screen px from the tap (x, y) on the canvas rect r to the screen box round pts (points after Vector3.project: NDC x, y, z; 501: a box's 8 corners,
// so a bigger 석등 stage takes taps NEAR px round its whole outline, 0 inside); Infinity if one is behind the camera (z >= 1) or the box's middle is off screen
export function boxGap(pts, r, x, y) { let l = Infinity, R = -Infinity, b = Infinity, t = -Infinity;
  for (const p of pts) { if (!(p.z < 1)) return Infinity; l = Math.min(l, p.x); R = Math.max(R, p.x); b = Math.min(b, p.y); t = Math.max(t, p.y); }
  if (!pts.length || Math.abs((l + R) / 2) > 1 || Math.abs((b + t) / 2) > 1) return Infinity;
  if (R - l > 0.5 || t - b > 0.5) return Infinity; // 501 review 1 (2: a quarter): a box over a quarter of the canvas wide or high (the camera close up) is hit by the ray alone, not the near tap
  const X = s => r.left + (s + 1) / 2 * r.width, Y = s => r.top + (1 - s) / 2 * r.height;
  return Math.hypot(Math.max(X(l) - x, 0, x - X(R)), Math.max(Y(t) - y, 0, y - Y(b))); }
export const screenGap = (p, r, x, y) => boxGap([p], r, x, y); // one point (498/499)
// which gap takes the tap: the index of the smallest one under NEAR and under the near-missed animal's own gap (ad; a tie goes to the animal), else -1
export function nearPick(gaps, ad = Infinity) { let k = -1, best = Math.min(NEAR, ad); gaps.forEach((g, i) => { if (g < best) { best = g; k = i; } }); return k; }
// 501 review 1: a spot (x, z metres) for a stand of radius r off every 꾸미기 자리 (sp: { x, z saved units, r metres }; U metres a unit), as habitat.js spot()
export const offSpots = (sp, U, x, z, r) => sp.every(s => Math.hypot(s.x * U - x, s.z * U - z) > s.r + r);
// 506: propUnder's pick of the ray's hits (near → far, as Raycaster gives them) in 꾸미기: the nearest that is not a light (lightPart: a Sprite,
// Points or Line, or a glow mesh that casts no shadow, writes no depth and blends past Normal (1): the 석등's pool (Custom), a 모닥불 pool or a beam
// (Additive)), so the 석등's halo sprites (7.6 m wide x1.8) and its ground pool no longer take a tap meant for a prop round it. A plain part that casts
// no shadow still counts (a flower patch, a falls' water, the hidden tap target of a thin prop like the 하늘 망원경, 239 A: review 1 B1), and so does
// see-through glass (온실 glassLit: Normal blending, no depth, no shadow: review 2 B1'). null: none (propUnder goes on to the footprints).
// Not the 501/504 site rule (solidPart, isMesh && castShadow): that one boxes a site or lantern; this one picks among every placed prop and nature.
export const lightPart = m => !m.isMesh || (!m.castShadow && m.material?.depthWrite === false && (m.material.blending ?? 1) !== 1);
export const propFirst = hits => hits.find(h => !lightPart(h.object)) ?? null;
// 511 (506·508·509 the same kind three times: a part nobody sees took a tap): three r160's Raycaster looks at layers, not visible, so a part that draws
// no pixel still meets the ray. unseen: it or a parent hidden, every material see-through at 0 (transparent) or writing no colour, or an InstancedMesh
// whose every instance is 0 size (its matrix' 3 axis columns all 0; none at all: 0 too). tools/check-hidden.mjs lists such parts of every prop reaching
// past the prop's drawn body (outBy: how far box a { min, max } goes past box b on any side, m; ≤ 0 inside; b empty: Infinity)
export function unseen(o) {
  for (let p = o; p; p = p.parent) if (p.visible === false) return true;
  const ms = [o.material].flat(); if (ms.length && ms.every(m => m && (m.colorWrite === false || m.transparent === true && m.opacity === 0))) return true;
  if (!o.isInstancedMesh) return false; const a = o.instanceMatrix.array;
  for (let i = 0; i < o.count; i++) for (const k of [0, 1, 2, 4, 5, 6, 8, 9, 10]) if (a[i * 16 + k] !== 0) return false;
  return true; }
export const outBy = (a, b) => b.min.x > b.max.x || b.min.y > b.max.y || b.min.z > b.max.z ? Infinity
  : Math.max(b.min.x - a.min.x, a.max.x - b.max.x, b.min.y - a.min.y, a.max.y - b.max.y, b.min.z - a.min.z, a.max.z - b.max.z);
