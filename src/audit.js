// Dev-only prop-placement audit (inert unless the URL has ?audit). Records where every mesh / batched part was created (file:line) and
// snapshots world transforms + bounds just before the static merges, so audit.mjs can flag inverted, floating, mis-facing or overlapping props.
import * as THREE from 'three';
import { Batch } from './gfx.js';
const ON = typeof location !== 'undefined' && /[?&]audit/.test(location.search);
const src = () => { const fr = (new Error().stack || '').split('\n').slice(2).map(l => l.match(/src\/([\w.-]+\.js):(\d+)/)).filter(m => m && m[1] !== 'audit.js').map(m => m[1] + ':' + m[2]); return fr.slice(0, 5).join('<') || '?'; };
if (ON) {
  const A = window.__audit = { parts: [], snap: null };
  const add0 = THREE.Object3D.prototype.add;
  THREE.Object3D.prototype.add = function (...o) { for (const c of o) if (c && !c.userData._src) c.userData._src = src(); return add0.apply(this, o); };
  const badd = Batch.prototype.add;
  Batch.prototype.add = function (geo, mat, matrix, dispose) {
    const g = geo.clone(); if (matrix) g.applyMatrix4(matrix); g.computeBoundingBox(); const b = g.boundingBox; g.dispose();
    const e = matrix ? matrix.elements : [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]; const up = new THREE.Vector3(e[4], e[5], e[6]).normalize(), fz = new THREE.Vector3(e[8], e[9], e[10]).normalize();
    A.parts.push({ src: src(), batch: true, geo: geo.type, mat: mat.name || (mat.color ? mat.color.getHexString() : ''), map: !!mat.map, min: b.min.toArray(), max: b.max.toArray(), up: up.toArray(), fz: fz.toArray() });
    return badd.call(this, geo, mat, matrix, dispose); };
  window.__auditSnap = (scene) => { scene.updateMatrixWorld(true); const out = []; const b = new THREE.Box3();
    scene.traverse(o => { if (!o.isMesh || o.userData.batched || o.userData.decals || !o.visible) return; if (o.material && o.material.visible === false) return;
      b.setFromObject(o); if (b.isEmpty()) return; const e = o.matrixWorld.elements; const up = new THREE.Vector3(e[4], e[5], e[6]).normalize(), fz = new THREE.Vector3(e[8], e[9], e[10]).normalize();
      let p = o, s = o.userData._src; while (p.parent && p.parent.type !== 'Scene') { p = p.parent; s = s && s !== '?' ? s : p.userData._src; }
      out.push({ src: s || o.userData._src || '?', geo: o.geometry.type, mat: o.material.name || (o.material.color ? o.material.color.getHexString() : ''), map: !!o.material.map, min: b.min.toArray(), max: b.max.toArray(), up: up.toArray(), fz: fz.toArray(), pos: new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).toArray(), grp: p !== o }); });
    A.snap = out; };
}
