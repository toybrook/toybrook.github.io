// 348 D (?d348) 꾸미기 대개편 틀, the three.js side. In the release build since 405 C (tools/build-web.mjs D348R); habitat.js and
// yard/index.js call it from <d348> blocks only.
// landmark(model): the test landmark, a bundle of existing props (fences round a 9×6 m yard, the garden arch its gate, two
// benches, the well, flowers); animals keep out of its rect (yard/index.js) but for its play (play.js K.lm348: in by the gate
// to a seat and out). cells(scene): the rect footprint's cells under the held one. batcher(scene): the placed props that never
// move drawn as one InstancedMesh per same part (prop, colour, part, shape), the models hidden (still tapped: a Raycaster
// does not look at visible)
import * as THREE from 'three';
import { newPlay } from '../animals/play.js';

// the held one's cells: a see-through fill and its cell lines (green: it may go there, red: not), over everything as the mark is
export function cells(scene, U) {
  const g = new THREE.Group(), fill = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.22, depthTest: false, depthWrite: false }), lineM = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.9, depthTest: false, depthWrite: false });
  const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), pm = new THREE.Mesh(plane, fill); let lines = null, key = '';
  pm.renderOrder = 5; g.add(pm); g.visible = false; scene.add(g);
  return {
    show([nx, nz], x, y, z, rot, ok) {
      if (key !== nx + 'x' + nz) { key = nx + 'x' + nz; if (lines) { g.remove(lines); lines.geometry.dispose(); }
        const w = nx * U / 2, d = nz * U / 2, p = [];
        for (let i = 0; i <= nx; i++) p.push(-w + i * U, 0, -d, -w + i * U, 0, d);
        for (let j = 0; j <= nz; j++) p.push(-w, 0, -d + j * U, w, 0, -d + j * U);
        lines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)), lineM); lines.renderOrder = 6; g.add(lines);
        pm.scale.set(nx * U, 1, nz * U); }
      const c = ok ? '#4fcf5a' : '#ff4545'; fill.color.set(c); lineM.color.set(c);
      g.position.set(x, y + 0.06, z); g.rotation.y = rot; g.visible = true;
    },
    hide() { g.visible = false; },
    dispose() { scene.remove(g); plane.dispose(); fill.dispose(); lineM.dispose(); lines?.geometry.dispose(); },
  };
}
// same-object batch drawing. An entry (habitat.js placed) is left as it is when it moves, glows, plays, is lit, is a rail, stands
// on another or is flipped; a part when it is hidden, skinned / instanced already, has more than one material or a shader hook.
// Parts are the same when their prop, colour, place in the model, vertex count, material and a few of their points are
const live = o => { let x = false; o.traverse(c => { const u = c.userData; if (u.moves || u.glow || u.tick || c.isSkinnedMesh || c.isInstancedMesh || c.isSprite || c.isPoints || c.isLine) x = true; }); return x; };
const plainPart = m => m.isMesh && m.visible && !Array.isArray(m.material) && m.material.onBeforeCompile === THREE.Material.prototype.onBeforeCompile;
const shapeKey = geo => { const a = geo.attributes.position, n = a.count, s = []; for (let k = 0; k < 8; k++) { const i = Math.floor(k * (n - 1) / 7); s.push(a.getX(i).toFixed(3), a.getY(i).toFixed(3), a.getZ(i).toFixed(3)); } return n + ':' + s.join(','); };
// A hidden model part keeps its mark (mark: part -> [its InstancedMesh, index, drawn]): habitat.js's fade turns its instance off and on
// (show) instead of the part, and its occlusion test counts it as drawn (drawn); clear leaves one fading hidden (its twin's end shows it)
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
export function batcher(scene, after) {
  const made = [], hid = [], mark = new WeakMap(); let sig = '', on = true;
  const clear = () => { for (const m of hid) { m.visible = mark.get(m)?.[2] ?? true; mark.delete(m); } hid.length = 0; for (const m of made) { scene.remove(m); m.dispose(); } made.length = 0; sig = ''; };
  return {
    get n() { return made.length; }, get on() { return on; },
    show(m, v) { const k = mark.get(m); if (!k) return false; k[2] = v; k[0].setMatrixAt(k[1], v ? m.matrixWorld : ZERO); k[0].instanceMatrix.needsUpdate = true; return true; },
    drawn: m => !!mark.get(m)?.[2],
    set(v) { on = !!v; if (!on) { clear(); after?.(); } },
    clear() { if (sig) { clear(); after?.(); } },
    build(entries) {
      if (!on) return; const L = entries.filter(e => !e.light && !e.rail && !e.top && !e.fl && !e.obj.userData.play && !e.obj.userData.tick && !e.obj.userData.tap && !e.obj.userData.glowAt && !live(e.obj));
      const s = L.map(e => e.spot.uid + '@' + e.sig).join('|'); if (s === sig) return; clear(); sig = s;
      const by = new Map();
      for (const e of L) { e.obj.updateMatrixWorld(true); let i = 0;
        e.obj.traverse(m => { if (!m.isMesh) return; const k = i++; if (!plainPart(m)) return;
          const t = m.material, key = `${e.prop}|${e.c || 0}|${k}|${t.type}${t.color?.getHexString() ?? ''}${t.vertexColors ? 'v' : ''}|${shapeKey(m.geometry)}`;
          (by.get(key) ?? by.set(key, []).get(key)).push(m); }); }
      for (const list of by.values()) { if (list.length < 2) continue;
        const [m0] = list, im = new THREE.InstancedMesh(m0.geometry, m0.material, list.length);
        list.forEach((m, j) => { im.setMatrixAt(j, m.matrixWorld); m.visible = false; hid.push(m); mark.set(m, [im, j, true]); });
        im.instanceMatrix.needsUpdate = true; im.castShadow = m0.castShadow; im.receiveShadow = m0.receiveShadow; im.renderOrder = m0.renderOrder; im.computeBoundingSphere();
        im.raycast = () => {}; im.matrixAutoUpdate = false; made.push(im); scene.add(im); }
      after?.();
    },
    dispose() { clear(); }, // an InstancedMesh's dispose leaves the geometry (the model's own: habitat.js disown) and material
  };
}
