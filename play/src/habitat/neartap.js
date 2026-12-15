// 498/499: a tap near a small target on screen (the 석등 site, the unlit lantern). Pure (no three.js) so tools/check-fest.mjs can test the numbers.
export const NEAR = 32; // px, as the animals' near miss (habitat.js actorAt)
// screen px from p (a point after Vector3.project: NDC x, y, z) to the tap (x, y) on the canvas rect r; Infinity behind the camera (z >= 1) or off screen
export const screenGap = (p, r, x, y) => p.z < 1 && Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1 ? Math.hypot(r.left + (p.x + 1) / 2 * r.width - x, r.top + (1 - p.y) / 2 * r.height - y) : Infinity;
// which gap takes the tap: the index of the smallest one under NEAR and under the near-missed animal's own gap (ad; a tie goes to the animal), else -1
export function nearPick(gaps, ad = Infinity) { let k = -1, best = Math.min(NEAR, ad); gaps.forEach((g, i) => { if (g < best) { best = g; k = i; } }); return k; }
