// Real 3D models pass: CC0 glTF models (Poly Haven; see CREDITS.md), meshopt-compressed, WebP textures. High loads models/1k (1024 px textures,
// ~60% of the source triangles); Low / Medium load models/512 (512 px, ~30%). Loaded before the world is built so furniture helpers can place
// clones synchronously (shared geometry + materials; the static merge then batches them). ?nomodels falls back to the old primitives.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const LOW_SKIP = new Set(['dining_chair_02', 'bar_chair_round_01', 'potted_plant_02', 'exterior_aircon_unit', 'flood_lights', 'worn_metal_rack', 'industrial_wall_lamp']);
const LOD_IDS = ['street_lamp_01', 'security_light', 'exterior_aircon_unit'];
export const MODEL_IDS = ['ArmChair_01', 'dining_chair_02', 'ClassicNightstand_01', 'ClassicConsole_01', 'bar_chair_round_01', 'Chandelier_01', 'lantern_chandelier_01', 'potted_plant_02', 'street_lamp_01', 'security_light', 'exterior_aircon_unit', 'flood_lights', 'industrial_wall_lamp', 'worn_metal_rack']; // every one CC0 from Poly Haven (see CREDITS.md)

// quantized (KHR_mesh_quantization) attributes -> plain Float32, so Batch merges / applyMatrix4 keep world-space precision
function deq(geo) {
  for (const k of Object.keys(geo.attributes)) { const a = geo.attributes[k]; if (a.isInterleavedBufferAttribute || a.normalized || !(a.array instanceof Float32Array)) {
    const n = a.count, s = a.itemSize, out = new Float32Array(n * s); for (let i = 0; i < n; i++) for (let c = 0; c < s; c++) out[i * s + c] = a.getComponent ? a.getComponent(i, c) : [a.getX(i), a.getY(i), a.getZ(i), a.getW(i)][c];
    geo.setAttribute(k, new THREE.BufferAttribute(out, s)); } }
  if (!geo.attributes.normal) geo.computeVertexNormals(); return geo;
}

export async function loadModels(Q, onProgress = () => {}) {
  // shadow-pass budget: only the big pieces cast (on High); chairs / lamps / plants rely on contact shading from the room lights
  const BIG = new Set(['ClassicConsole_01', 'ArmChair_01', 'worn_metal_rack']);
  if (typeof location !== 'undefined' && /[?&]nomodels/.test(location.search)) return null;
  const dir = `./models/${Q.tex === '1k' ? '1k' : '512'}/`;
  const mgr = new THREE.LoadingManager(); mgr.onProgress = (u, a, b) => onProgress(a / b);
  const loader = new GLTFLoader(mgr).setMeshoptDecoder(MeshoptDecoder);
  const lib = { _tint: new Map(), Q };
  const prep = (id, g) => { const root = g.scene; root.updateMatrixWorld(true);
    root.traverse(o => { if (!o.isMesh) return; deq(o.geometry); const m = o.material;
      // KHR transmission makes three.js re-render every opaque object in a transmission pre-pass (doubles draw calls): fake it as plain alpha glass
      if (m.transmission > 0) { m.transmission = 0; m.transparent = true; m.opacity = Math.min(m.opacity, 0.35); m.depthWrite = false; }
      m.userData.model = id; m.userData.realified = 1;
      if (m.map) m.map.anisotropy = Q.aniso || 4; o.castShadow = !m.transparent && Q.name === 'high' && BIG.has(id); o.receiveShadow = true; });
    const box = new THREE.Box3().setFromObject(root); lib[id] = { root, box, size: box.getSize(new THREE.Vector3()) }; };
  // Low: only the signature pieces (chandeliers, lanterns, consoles, nightstands, armchairs, lamp posts); chairs / stools / plants stay simple primitives
  const ids = Q.name === 'low' ? MODEL_IDS.filter(id => !LOW_SKIP.has(id)) : MODEL_IDS;
  // + drive-in instanced fixtures as heavily simplified copies (models/lod/, same CC0 sources), stored as '<id>_lod'
  await Promise.all([...ids.map(id => loader.loadAsync(dir + id + '.glb').then(g => prep(id, g)).catch(() => { lib[id] = null; })),
    ...LOD_IDS.map(id => loader.loadAsync('./models/lod/' + id + '.glb').then(g => prep(id + '_lod', g)).catch(() => { lib[id + '_lod'] = null; }))]);
  return lib;
}

// place a clone. o: { x, y, z, rotY, face (extra yaw: model front is +z), h / w / d (fit, uniform scale; smallest wins), s (explicit scale),
//   hang (top at y instead of bottom), wall (back at the anchor instead of centred: wall-mounted fixtures), tint (hex), glow { 'matNamePart': material },
//   parent, noShadow }
export function placeModel(lib, id, o) {
  const M = lib && lib[id]; if (!M) return null;
  const g = M.root.clone(true); const { size, box } = M;
  let s = o.s || Infinity; if (o.h) s = Math.min(s, o.h / size.y); if (o.w) s = Math.min(s, o.w / size.x); if (o.d) s = Math.min(s, o.d / size.z); if (!isFinite(s)) s = 1;
  const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
  g.scale.setScalar(s); g.position.set(-cx * s, o.hang ? -box.max.y * s : -box.min.y * s, o.wall ? -box.min.z * s : -cz * s);
  const inner = new THREE.Group(); inner.rotation.y = o.face || 0; inner.add(g);
  const holder = new THREE.Group(); holder.position.set(o.x || 0, o.y || 0, o.z || 0); holder.rotation.y = o.rotY || 0; holder.add(inner);
  g.traverse(m => { if (!m.isMesh) return; const nm = m.material.name || ''; let done = false;
    if (o.glow) for (const k in o.glow) if (nm.includes(k)) { m.material = o.glow[k]; m.castShadow = false; done = true; }
    if (!done && o.tint != null && !m.material.transparent) { const key = m.material.uuid + '|' + o.tint; if (!lib._tint.has(key)) { const t = m.material.clone(); t.color = new THREE.Color(o.tint); t.userData = { ...m.material.userData }; lib._tint.set(key, t); } m.material = lib._tint.get(key); }
    if (o.noShadow) m.castShadow = false; });
  holder.userData.model = id; (o.parent || o.scene).add(holder);
  if (typeof window !== 'undefined' && window.__auditModels) { holder.updateWorldMatrix(true, true); window.__auditModels.push({ id, hang: !!o.hang, wall: !!o.wall, box: new THREE.Box3().setFromObject(holder) }); }
  return holder;
}

// many copies of one model as InstancedMeshes (drive: lamp posts, wall packs, condensers). mats: array of THREE.Matrix4 (bottom-centre origin, scale s)
export function instanceModel(lib, id, scene, mats, o = {}) {
  const M = lib && lib[id]; if (!M || !mats.length) return [];
  const { box, size } = M; const s = o.h ? o.h / size.y : (o.s || 1); const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
  const fix = new THREE.Matrix4().makeScale(s, s, s).premultiply(new THREE.Matrix4().makeRotationY(o.face || 0)).multiply(new THREE.Matrix4().makeTranslation(-cx, o.wall ? -box.min.y : -box.min.y, o.wall ? -box.min.z : -cz));
  const out = []; M.root.updateMatrixWorld(true);
  M.root.traverse(m => { if (!m.isMesh) return; let mat = m.material; const nm = mat.name || ''; if (o.glow) for (const k in o.glow) if (nm.includes(k)) mat = o.glow[k];
    const im = new THREE.InstancedMesh(m.geometry, mat, mats.length); const t = new THREE.Matrix4();
    mats.forEach((w, i) => { t.copy(w).multiply(fix).multiply(m.matrixWorld); im.setMatrixAt(i, t); });
    im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false; scene.add(im); out.push(im); });
  return out;
}
