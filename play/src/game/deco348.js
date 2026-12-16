// 348 D (?d348) 꾸미기 대개편 틀, a trial: the rules side (no three.js). Size tiers, rect footprints (a landmark's own cells,
// a building's square shown), landmark slots by the yard's step, the rect test animals and props keep out of, the theme set's
// once-only reward. Left out of the build (tools/build-web.mjs); rules.js, habitat.js, yard/index.js and ui/deco348.js call it
// from <d348> blocks only
import { UNIT, SETS, PROPS, sizeF } from './data.js';

const PR = Object.fromEntries(PROPS.map(p => [p.id, p]));
// landmark > building > prop; the ground tier (tiles, paths, fences) is 땅 칠하기's brushes
export const TIER = { landmark: '랜드마크', building: '큰 건물', prop: '장식 소품', ground: '바닥·길·울타리' };
// 510: by its size as built (f: sizeF, its k and the size picked; 2r f 4 m or more), not the bare r or YARD_B.bigIds (those count triangles):
// 풍차 (r 1.5 x k 2.25) a building, 피크닉 매트 (r 1.3) a prop. ?s186 (the release build): at the size the flag-off build gives at that size step sz
// (without its growth, data.js g186, and without its band cap), so the tier is the same with or without the flag at every sz (with the growth the
// bench, the swing, the well ... grew to 2r f 4 m: 큰 건물, 510 사진 찍다 찾음; at 아주 크게 the band cap made the bench a prop: 511 검수 1차 1). The
// cell count n stays by f, its real size
const pre = P => P.g186 || P.band ? { ...P, k: P.k0 ?? P.k, band: 0 } : P;
export const tierOf = (P, sz = 0) => P.lm ? 'landmark' : P.r * sizeF(pre(P), sz) >= 2 ? 'building' : 'prop';
export const footOf = (P, f = sizeF(P, 0), sz = 0) => { if (P.lm) return P.lm; if (tierOf(P, sz) !== 'building') return null; const n = Math.ceil(2 * P.r * f / UNIT); return [n, n]; };
// landmark slots at each step of the yard (rules.js levelOf; YARD_B.price: as many steps)
export const LM_SLOTS = [1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4];
export const lmSlots = L => LM_SLOTS[Math.min(Math.max(0, L), LM_SLOTS.length - 1)];
export const lmIn = (S, habId) => S.props.filter(p => p.placed && p.hab === habId && PR[p.prop]?.lm).length;
// a rect spot o: { x, z, rot, rect: [half width, half depth] } (world m; turned as habitat.js turns a prop: local x = dx c - dz s)
export const rectIn = (o, x, z, m = 0) => { const c = Math.cos(o.rot), s = Math.sin(o.rot), dx = x - o.x, dz = z - o.z; return Math.abs(dx * c - dz * s) < o.rect[0] + m && Math.abs(dx * s + dz * c) < o.rect[1] + m; };
export const rectFree = (list, x, z, m = 0) => list.every(o => !o.rect || !rectIn(o, x, z, m));
const axes = o => [[Math.cos(o.rot), -Math.sin(o.rot)], [Math.sin(o.rot), Math.cos(o.rot)]]; // its local x and z in the world
const corners = o => { const [a, b] = axes(o), [w, d] = o.rect; return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => [o.x + a[0] * w * i + b[0] * d * j, o.z + a[1] * w * i + b[1] * d * j]); };
export const rectHit = (A, B, m = 0) => { const ca = corners(A), cb = corners(B); // separating axes: the four sides' normals
  return ![...axes(A), ...axes(B)].some(([ux, uz]) => { const p = c => c.map(([x, z]) => x * ux + z * uz), a = p(ca), b = p(cb); return Math.max(...a) + m < Math.min(...b) || Math.max(...b) + m < Math.min(...a); }); };
export const edgePts = (o, step = 1) => { const c = corners(o), out = []; c.forEach((p, i) => { const q = c[(i + 1) % 4], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / step)); for (let k = 0; k < n; k++) out.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); }); return out; };
// 테마 세트 보상: a SETS one with every prop placed in habId, not given before (S.flags.set348), its hearts once.
// SET_GIFT is a trial number (not BALANCE): asked in the report
export const SET_GIFT = 20;
// a save's flags.set348 (135 rule 2): an array of known set ids, each once; anything else gone (only then a set can pay again)
export const tidySets = S => { const g = S.flags?.set348; if (g === undefined) return; const L = Array.isArray(g) ? [...new Set(g.filter(id => typeof id === 'string' && SETS.some(s => s.id === id)))] : []; if (L.length) S.flags.set348 = L; else delete S.flags.set348; };
export const setsDone = (S, habId) => { const got = Array.isArray(S.flags?.set348) ? S.flags.set348 : []; return SETS.filter(s => !got.includes(s.id) && s.props.every(id => S.props.some(p => p.placed && p.hab === habId && p.prop === id))); };
export function giveSets(S, habId) { const L = setsDone(S, habId); if (!L.length) return null; S.flags.set348 = [...Array.isArray(S.flags.set348) ? S.flags.set348 : [], ...L.map(s => s.id)]; S.hearts += SET_GIFT * L.length; return L; }
