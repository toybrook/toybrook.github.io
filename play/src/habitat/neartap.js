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
