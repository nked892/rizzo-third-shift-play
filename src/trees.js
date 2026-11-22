// Real trees pass: loblolly pines, bare winter oaks / hardwoods (it's Christmas Eve), southern magnolias and boxwood shrubs, grown at load time with
// ez-tree (MIT, Daniel Greenheck; vendor/ez-tree) from our own species settings. Bark is CC0 Poly Haven (bark_brown_02, pine_bark); the needle,
// magnolia and boxwood leaf cards are drawn here (original). Each species is generated once and drawn as instanced meshes in culled chunks.
import * as THREE from 'three';
import { Tree } from '../vendor/ez-tree/tree.js';

const base = (o) => ({ seed: 1, type: 'deciduous', bark: { type: 'oak', tint: 0xffffff, flatShading: false, textured: false, textureScale: { x: 1, y: 1 } }, trellis: { enabled: false }, ...o });
const SPECIES = {
  pine: { h: [17, 24], json: base({ seed: 44166, type: 'evergreen', branch: { levels: 1, angle: { 1: 118, 2: 16, 3: 60 }, children: { 0: 64, 1: 3, 2: 0 }, force: { direction: { x: 0, y: 1, z: 0 }, strength: 0.009 }, gnarliness: { 0: 0.04, 1: 0.12, 2: 0, 3: 0 },
    length: { 0: 65, 1: 17, 2: 10, 3: 1 }, radius: { 0: 1.1, 1: 0.32, 2: 0.7, 3: 0.7 }, sections: { 0: 12, 1: 6, 2: 4, 3: 2 }, segments: { 0: 7, 1: 4, 2: 3, 3: 3 }, start: { 1: 0.62, 2: 0.14, 3: 0.3 }, taper: { 0: 0.75, 1: 0.7, 2: 0.7, 3: 0.7 }, twist: { 0: 0, 1: 0, 2: 0, 3: 0 } },
    leaves: { type: 'pine', billboard: 'double', angle: 30, count: 9, start: 0.3, size: 5.5, sizeVariance: 0.3, tint: 0xffffff, alphaTest: 0.4 } }) }, // loblolly: tall bare trunk, crown in the top third
  oak: { h: [14, 20], json: base({ seed: 23399, branch: { levels: 3, angle: { 1: 50, 2: 43, 3: 32 }, children: { 0: 8, 1: 4, 2: 3 }, force: { direction: { x: 0, y: 1, z: 0 }, strength: -0.02 }, gnarliness: { 0: -0.04, 1: 0.16, 2: -0.06, 3: 0.09 },
    length: { 0: 47.7, 1: 26, 2: 15, 3: 7 }, radius: { 0: 2.4, 1: 0.69, 2: 0.69, 3: 1.19 }, sections: { 0: 10, 1: 6, 2: 4, 3: 2 }, segments: { 0: 6, 1: 3, 2: 3, 3: 3 }, start: { 1: 0.35, 2: 0.1, 3: 0.0 }, taper: { 0: 0.73, 1: 0.42, 2: 0.69, 3: 0.75 }, twist: { 0: -0.23, 1: 0.42, 2: 0, 3: 0 } },
    leaves: { type: 'oak', billboard: 'double', angle: 36, count: 0, start: 0.16, size: 4.5, sizeVariance: 0.7, tint: 0xffffff, alphaTest: 0.5 } }) }, // bare for December
  oak2: { h: [12, 18], json: base({ seed: 36330, branch: { levels: 3, angle: { 1: 48, 2: 70, 3: 60 }, children: { 0: 7, 1: 4, 2: 3 }, force: { direction: { x: 0, y: 1, z: 0 }, strength: -0.04 }, gnarliness: { 0: 0.03, 1: 0.25, 2: 0.2, 3: 0.09 },
    length: { 0: 43, 1: 27, 2: 9.5, 3: 4.6 }, radius: { 0: 1.8, 1: 0.63, 2: 0.76, 3: 0.7 }, sections: { 0: 10, 1: 6, 2: 4, 3: 2 }, segments: { 0: 6, 1: 3, 2: 3, 3: 3 }, start: { 1: 0.28, 2: 0.33, 3: 0 }, taper: { 0: 0.7, 1: 0.7, 2: 0.7, 3: 0.7 }, twist: { 0: 0.09, 1: -0.07, 2: 0, 3: 0 } },
    leaves: { type: 'ash', billboard: 'double', angle: 55, count: 0, start: 0, size: 2.67, sizeVariance: 0.72, tint: 0xffffff, alphaTest: 0.5 } }) }, // bare hardwood (tulip poplar / maple)
  magnolia: { h: [7, 11], json: base({ seed: 35729, branch: { levels: 3, angle: { 1: 62, 2: 50, 3: 32 }, children: { 0: 11, 1: 4, 2: 3 }, force: { direction: { x: 0, y: 1, z: 0 }, strength: 0.01 }, gnarliness: { 0: 0.02, 1: -0.1, 2: -0.15, 3: 0.09 },
    length: { 0: 40, 1: 13, 2: 8, 3: 5 }, radius: { 0: 1.3, 1: 0.8, 2: 0.69, 3: 1.19 }, sections: { 0: 8, 1: 5, 2: 3, 3: 1 }, segments: { 0: 7, 1: 4, 2: 3, 3: 3 }, start: { 1: 0.1, 2: 0.06, 3: 0.12 }, taper: { 0: 0.9, 1: 0.42, 2: 0.69, 3: 0.75 }, twist: { 0: 0, 1: 0.42, 2: 0, 3: 0 } },
    leaves: { type: 'oak', billboard: 'double', angle: 42, count: 6, start: 0.05, size: 6.2, sizeVariance: 0.4, tint: 0xffffff, alphaTest: 0.45 } }) }, // dense, pyramidal, evergreen right to the ground
  shrub: { h: [1.0, 1.5], json: base({ seed: 45590, branch: { levels: 2, angle: { 1: 30, 2: 62, 3: 60 }, children: { 0: 8, 1: 4, 2: 2 }, force: { direction: { x: 0, y: 1, z: 0 }, strength: -0.02 }, gnarliness: { 0: 0.11, 1: 0.09, 2: 0.05, 3: 0.09 },
    length: { 0: 0.1, 1: 15, 2: 6, 3: 4.6 }, radius: { 0: 0.58, 1: 0.95, 2: 0.76, 3: 0.7 }, sections: { 0: 4, 1: 5, 2: 4, 3: 4 }, segments: { 0: 4, 1: 3, 2: 3, 3: 3 }, start: { 1: 0.53, 2: 0.33, 3: 0 }, taper: { 0: 0.7, 1: 0.7, 2: 0.7, 3: 0.7 }, twist: { 0: 0.3, 1: -0.07, 2: 0, 3: 0 } },
    leaves: { type: 'ash', billboard: 'double', angle: 55, count: 14, start: 0, size: 4.5, sizeVariance: 0.5, tint: 0xffffff, alphaTest: 0.45 } }) }, // boxwood / holly
};

function card(draw) { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); draw(g, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const LEAF = {
  pine: () => card((g, S) => { const r = rnd(7); g.translate(S / 2, S); // a loblolly branch tip: needle bundles fanning off a twig (original)
    g.strokeStyle = '#3a2a1a'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -S * 0.85); g.stroke();
    for (let i = 0; i < 26; i++) { const y = -S * (0.08 + 0.78 * i / 26), side = i % 2 ? 1 : -1; for (let k = 0; k < 9; k++) { const a = side * (0.25 + r() * 0.9) - 0.15 * side, L = S * (0.18 + r() * 0.14);
      g.strokeStyle = `rgb(${38 + r() * 26 | 0},${58 + r() * 30 | 0},${26 + r() * 14 | 0})`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, y); g.lineTo(Math.sin(a) * L, y - Math.cos(a) * L); g.stroke(); } } }),
  magnolia: () => card((g, S) => { const r = rnd(11); g.translate(S / 2, S / 2); // southern magnolia: big glossy dark leaves, a few showing the rusty underside (original)
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + r() * 0.3, L = S * (0.3 + r() * 0.1), W = L * 0.42; g.save(); g.rotate(a); g.translate(0, -L * 0.55);
      const under = r() < 0.18; const grd = g.createLinearGradient(-W / 2, 0, W / 2, 0); grd.addColorStop(0, under ? '#6a4628' : '#13261a'); grd.addColorStop(0.5, under ? '#8a5a30' : '#2a4a2c'); grd.addColorStop(1, under ? '#5a3a20' : '#10221a');
      g.fillStyle = grd; g.beginPath(); g.ellipse(0, 0, W / 2, L / 2, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = under ? '#a07040' : '#6a8a5a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -L / 2); g.lineTo(0, L / 2); g.stroke(); g.restore(); } }),
  box: () => card((g, S) => { const r = rnd(5); for (let i = 0; i < 260; i++) { const x = S * (0.1 + r() * 0.8), y = S * (0.1 + r() * 0.8); if (Math.hypot(x - S / 2, y - S / 2) > S * 0.42) continue; // boxwood: small oval leaves (original)
    g.fillStyle = `rgb(${28 + r() * 24 | 0},${52 + r() * 34 | 0},${24 + r() * 16 | 0})`; g.beginPath(); g.ellipse(x, y, 7 + r() * 4, 4 + r() * 2, r() * 3.14, 0, Math.PI * 2); g.fill(); } }),
};

export function makeTreeKit(P, Q) {
  const env = P && P.env, T = P && P.tex;
  const std = (o, envI = 0.05) => { const m = new THREE.MeshStandardMaterial(o); if (env) { m.envMap = env; m.envMapIntensity = envI; m.userData.env = envI; m.userData.model = 'tree'; m.userData.realified = 1; } return m; };
  const barkTex = (k, rx, ry) => { if (!T || !T[k]) return {}; const c = T[k].c.clone(), n = T[k].n.clone(), r = T[k].r.clone(); for (const t of [c, n, r]) { t.repeat.set(rx, ry); t.needsUpdate = true; } return { map: c, normalMap: n, roughnessMap: r, aoMap: r }; };
  const M = {
    barkOak: std({ color: 0x9a9088, roughness: 1, ...barkTex('barkoak', 2, 0.25) }), barkPine: std({ color: 0xa08a78, roughness: 1, ...barkTex('barkpine', 2, 0.35) }),
    pine: std({ map: LEAF.pine(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8, color: 0xc8d0c0 }), magnolia: std({ map: LEAF.magnolia(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.35, color: 0xd8e0d8 }, 0.35),
    box: std({ map: LEAF.box(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.6, color: 0xd0d8c8 }, 0.15),
  };
  const leafMat = { pine: M.pine, magnolia: M.magnolia, shrub: M.box }, barkMat = { pine: M.barkPine };
  const V = {}; let tris = 0; const kitMeshes = [];
  for (const [name, sp] of Object.entries(SPECIES)) { V[name] = [];
    const nVar = Q && Q.name === 'low' ? 1 : 2;
    for (let k = 0; k < nVar; k++) { const tr = new Tree(); const j = JSON.parse(JSON.stringify(sp.json)); j.seed += k * 977; if (Q && Q.name === 'low') { j.leaves.count = Math.ceil(j.leaves.count * 0.6); }
      tr.options.copy(j); tr.generate(); const b = tr.branchesMesh.geometry, l = tr.leavesMesh.geometry; b.computeBoundingBox(); const bb = b.boundingBox.clone(); if (l.attributes.position && l.attributes.position.count) { l.computeBoundingBox(); bb.union(l.boundingBox); }
      const s = 1 / (bb.max.y - bb.min.y); for (const g of [b, l]) if (g.attributes.position && g.attributes.position.count) { g.translate(0, -bb.min.y, 0); g.scale(s, s, s); g.computeBoundingSphere(); if (!g.attributes.normal) g.computeVertexNormals(); }
      const hasLeaves = l.attributes.position && l.attributes.position.count > 0;
      tris += (b.index ? b.index.count : 0) / 3 + (hasLeaves && l.index ? l.index.count : 0) / 3;
      V[name].push({ b, l: hasLeaves ? l : null, bark: barkMat[name] || M.barkOak, leaf: leafMat[name] || null, h: sp.h }); tr.branchesMesh.material.dispose(); if (tr.leavesMesh.material) tr.leavesMesh.material.dispose(); } }
  // list: [{ x, y, z, s (height m), ry, sp }] -> InstancedMeshes per species variant per CHUNK m tile (frustum culled)
  function plant(scene, list, { chunk = 90, shadow = false } = {}) {
    const groups = new Map(); for (const it of list) { const vs = V[it.sp]; if (!vs) continue; const vi = Math.abs(Math.round(it.x * 13 + it.z * 7)) % vs.length;
      const key = it.sp + vi + '|' + Math.floor(it.x / chunk) + ',' + Math.floor(it.z / chunk); if (!groups.has(key)) groups.set(key, { v: vs[vi], items: [] }); groups.get(key).items.push(it); }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3(); let meshes = 0, n = 0; const all = kitMeshes;
    for (const { v, items } of groups.values()) for (const [geo, mat] of [[v.b, v.bark], [v.l, v.leaf]]) { if (!geo || !mat) continue; const im = new THREE.InstancedMesh(geo, mat, items.length);
      items.forEach((it, i) => { p.set(it.x, it.y, it.z); q.setFromEuler(e.set(0, it.ry || 0, 0)); sc.setScalar(it.s); m.compose(p, q, sc); im.setMatrixAt(i, m); });
      im.computeBoundingSphere(); im.castShadow = shadow; im.receiveShadow = true; im.userData.tree = 1; scene.add(im); all.push(im); meshes++; n += geo === v.b ? items.length : 0; }
    return { meshes, trees: n }; }
  // distance cull whole chunks past the fog (FogExp2 0.0125 leaves ~3 % at 150 m): saves most of the tree triangles
  function cull(pos, maxD) { for (const im of kitMeshes) { const c = im.boundingSphere.center, r = im.boundingSphere.radius; im.visible = Math.hypot(c.x - pos.x, c.z - pos.z) - r < maxD; } }
  return { V, M, plant, cull, tris: Math.round(tris), height: (sp, r) => { const h = SPECIES[sp].h; return h[0] + (h[1] - h[0]) * r; } };
}
