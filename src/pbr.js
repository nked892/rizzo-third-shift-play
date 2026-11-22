// Realistic pass: loads CC0 PBR texture sets (albedo / normal / ARM = AO-rough-metal) + a small HDRI, then converts the procedural Lambert world
// to MeshStandardMaterial with world-projected UVs. Original pattern designs (hall runner, art, labels, wainscot, statue face) keep their own maps
// and get the PBR detail (normal + roughness) on a second UV channel. Sources and licences: CREDITS.md.
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { planarUV } from './gfx.js';

// metres per texture repeat; tint = desaturated base that takes the old material's colour; env = reflection strength
export const CATS = {
  carpet_hall: { s: 2.0, env: 0.05 }, carpet_room: { s: 1.6, env: 0.05 }, oakfloor: { s: 2.2, env: 0.5 }, marble: { s: 2.0, env: 1.0 },
  pine: { s: 1.2, env: 0.35 }, mahogany: { s: 1.0, env: 0.55 }, darkwood: { s: 1.0, env: 0.45 }, brick: { s: 1.6, env: 0.15 },
  concrete: { s: 3.0, env: 0.2 }, cmu: { s: 1.6, env: 0.15, tint: 1 }, vct: { s: 2.0, env: 0.5 }, bathtile: { s: 1.0, env: 0.8 },
  plate: { s: 1.0, env: 0.6 }, rust: { s: 1.5, env: 0.25 }, asphalt: { s: 4.0, env: 0.15 }, pavers: { s: 2.5, env: 0.15 },
  leather: { s: 0.8, env: 0.45 }, plaster: { s: 2.0, env: 0.2, tint: 1 }, ceiling: { s: 2.5, env: 0.15, tint: 1 }, ceiltile: { s: 1.2, env: 0.15, tint: 1 },
  wornwood: { s: 2.0, env: 0.15 }, paintconc: { s: 2.0, env: 0.25, tint: 1 }, damask: { s: 1.0, env: 0.2 }, stripe: { s: 1.2, env: 0.2 },
  fabric: { s: 0.6, env: 0.05, tint: 1 }, slate: { s: 1.5, env: 0.3 }, grass: { s: 3.0, env: 0.02 }, leaves: { s: 2.5, env: 0.05 },
  barkoak: { s: 1.0, env: 0.03 }, barkpine: { s: 1.0, env: 0.03 }, /* tree bark (trees.js) */
};
const NAMES = Object.keys(CATS);
const ARCH = new Set(['carpet_hall', 'carpet_room', 'oakfloor', 'marble', 'grass', 'leaves', 'slate', 'brick', 'concrete', 'cmu', 'vct', 'bathtile', 'asphalt', 'pavers', 'plaster', 'ceiling', 'ceiltile', 'damask', 'stripe', 'paintconc']);

// ---------- loading ----------
export async function loadPBR(renderer, Q, onProgress = () => {}) {
  const mgr = new THREE.LoadingManager(); mgr.onProgress = (url, a, b) => onProgress(a / b, url);
  const tl = new THREE.TextureLoader(mgr); const base = `./tex/${Q.tex}/`;
  const aniso = Math.min(Q.aniso, renderer.capabilities.getMaxAnisotropy());
  const one = (url, srgb) => new Promise((res, rej) => tl.load(url, t => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; res(t); }, undefined, rej));
  const tex = {}; const jobs = [];
  for (const n of NAMES) { tex[n] = {}; for (const [k, srgb] of [['c', 1], ['n', 0], ['r', 0]]) jobs.push(one(`${base}${n}_${k}.jpg`, srgb).then(t => { tex[n][k] = t; })); }
  let envTex = null;
  jobs.push(new Promise(res => new HDRLoader(mgr).load('./tex/env/hotel_room_1k.hdr', t => { const pm = new THREE.PMREMGenerator(renderer); envTex = pm.fromEquirectangular(t).texture; t.dispose(); pm.dispose(); res(); }, undefined, () => res())));
  await Promise.all(jobs);
  for (const n of NAMES) tex[n].avg = avgColor(tex[n].c.image);
  return { tex, env: envTex, aniso, envMats: [] };
}

const _ac = typeof document !== 'undefined' ? document.createElement('canvas') : null;
function avgColor(img) {
  if (!img || !_ac) return new THREE.Color(0.5, 0.5, 0.5); _ac.width = _ac.height = 8; const g = _ac.getContext('2d', { willReadFrequently: true });
  try { g.clearRect(0, 0, 8, 8); g.drawImage(img, 0, 0, 8, 8); const d = g.getImageData(0, 0, 8, 8).data; let r = 0, gg = 0, b = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 128) continue; r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; }
    if (!n) return new THREE.Color(0.7, 0.7, 0.7); return new THREE.Color().setRGB(r / n / 255, gg / n / 255, b / n / 255, THREE.SRGBColorSpace);
  } catch (e) { return new THREE.Color(0.6, 0.6, 0.6); }
}
const luma = c => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;

// ---------- realify ----------
export function realify(scene, W, T, P, Q) {
  const M = W.M, GM = W.GM, GT = W.GT || {}, G2 = W.GT2 || {}, RS = W.RS || {};
  // canvas texture -> category (the clean()/dirtify() derivatives trace back through userData.src)
  const CAT = new Map(); const tag = (t, c) => { if (t && !CAT.has(t)) CAT.set(t, c); };
  tag(GT.hallCarpet, '!carpet_hall'); tag(RS.hallCarpet, '!carpet_hall'); tag(GT.hallWains, '!paintconc'); tag(RS.hallWains, '!paintconc'); tag(T.wains, '!paintconc');
  tag(T.rug, '!fabric'); tag(G2.rug, '!fabric'); tag(T.blueRunner, '!fabric'); tag(T.statue, '!concrete'); tag(T.statueFace, '!concrete'); tag(T.calico, '!fabric');
  tag(GT.hallWall, 'plaster'); tag(RS.hallWall, 'plaster'); tag(GT.hallCeil, 'ceiling'); tag(RS.hallCeil, 'ceiling');
  tag(T.carpetHall, 'carpet_hall'); tag(T.carpetRoom, 'carpet_room'); tag(RS.carpetRoom, 'carpet_room'); tag(T.hardwood, 'oakfloor'); tag(T.pine, 'pine'); tag(T.mahogany, 'mahogany');
  tag(T.brick, 'brick'); tag(T.pavers, 'pavers'); tag(T.concrete, 'concrete'); tag(G2.slab, 'concrete'); tag(GT.dockFloor, 'concrete');
  tag(T.block, 'cmu'); tag(G2.cmu, 'cmu'); tag(GT.dockBlock, 'cmu'); tag(T.vct, 'vct'); tag(T.damask, 'damask'); tag(RS.damask, 'damask'); tag(T.stripe, 'stripe');
  tag(T.ceilTile, 'ceiltile'); tag(G2.ceilTiles, 'ceiltile'); tag(RS.ceilTiles, 'ceiltile'); tag(T.plate, 'plate');
  tag(RS.plaster, 'ceiling'); tag(G2.plaster, 'ceiling'); tag(RS.paint, 'paintconc'); tag(RS.cream, 'plaster'); tag(T.cream, 'plaster'); tag(GT.palletWood, 'wornwood');
  const catOf = t => { for (let k = 0, x = t; x && k < 6; k++, x = x.userData && x.userData.src) if (CAT.has(x)) return CAT.get(x); return null; };
  // colour-only materials: physical look
  const SPEC = new Map(); const spec = (m, o) => { if (m) SPEC.set(m, o); };
  for (const m of [M.brass, GM.bronze]) spec(m, { metal: 1, rough: 0.32, env: 1.0 });
  for (const m of [M.steel, GM.chrome]) spec(m, { metal: 0.95, rough: 0.22, env: 1.0 });
  for (const m of [GM.conduit, GM.steelD, GM.fixture]) spec(m, { metal: 0.85, rough: 0.45, env: 0.7, cat: 'plate' });
  spec(M.darkSteel, { metal: 0.6, rough: 0.5, env: 0.6 }); spec(GM.cartGray, { metal: 0.5, rough: 0.55, env: 0.5 }); spec(GM.lid, { metal: 0.3, rough: 0.6, env: 0.3 });
  spec(M.black, { rough: 0.55, env: 0.5 }); spec(GM.rubber, { rough: 0.9, env: 0.1 }); spec(GM.trashBag, { rough: 0.35, env: 0.5 }); spec(GM.plastic, { rough: 0.5, env: 0.4 });
  for (const m of [M.cloth, M.navy, M.beige, M.red, GM.towel]) spec(m, { cat: 'fabric' });
  spec(M.leather, { cat: 'leather' }); spec(GM.vinyl, { cat: 'leather' });
  spec(M.glass, { glass: 1 }); spec(M.nightGlass, { rough: 0.08, env: 1.0 });

  // lamp fixtures sit around light sources: they must not cast (they'd swallow their own lamp's shadow cube)
  const lampPos = W.vlights.map(v => v.pos);
  const conv = new Map(), geoOwner = new Map(), bb = new THREE.Box3(), cv = new THREE.Vector3(), sz = new THREE.Vector3();
  const detail = new Map(); // category -> {n, r} clones on uv channel 1
  const det = cat => { if (!detail.has(cat)) { const t = P.tex[cat]; const n = t.n.clone(), r = t.r.clone(); n.channel = r.channel = 1; detail.set(cat, { n, r }); } return detail.get(cat); };
  const envMat = (m, k) => { if (!P.env) return; m.envMap = P.env; m.userData.env = k; m.envMapIntensity = k; P.envMats.push(m); };
  const fixMap = t => { if (!t || t.userData.fixed) return; t.userData.fixed = 1; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = P.aniso; t.needsUpdate = true; };
  const tintOf = (old, cat) => { const c = old.color ? old.color.clone() : new THREE.Color(1, 1, 1); const N = P.tex[cat].avg; const om = old.map ? avgCanvas(old.map) : null;
    if (CATS[cat].tint) { const src = om ? c.multiply(om) : c; return new THREE.Color(src.r / Math.max(0.05, N.r), src.g / Math.max(0.05, N.g), src.b / Math.max(0.05, N.b)).multiplyScalar(0.92); }
    if (om) { let k = THREE.MathUtils.clamp(luma(om) / Math.max(0.03, luma(N)), 0.55, 1.7); if (cat === 'pine') k = Math.max(k, 1.15); /* the DuBose library's antique pine reads honey-gold, not brown */ return c.multiplyScalar(k); } return c; };
  const STATS = { converted: 0, meshes: 0, uv: 0, overlay: 0 };
  function make(old, cat, overlay, isMarble) {
    const key = old.uuid + '|' + cat + (overlay ? '!' : '') + (isMarble ? 'M' : ''); if (conv.has(key)) return conv.get(key);
    const base = { side: old.side, transparent: old.transparent, opacity: old.opacity, depthWrite: old.depthWrite, alphaTest: old.alphaTest, vertexColors: old.vertexColors,
      polygonOffset: old.polygonOffset, polygonOffsetFactor: old.polygonOffsetFactor, polygonOffsetUnits: old.polygonOffsetUnits, fog: old.fog !== false };
    let m; const s = SPEC.get(old);
    if (s && s.glass) { m = new THREE.MeshPhysicalMaterial({ ...base, color: old.color, roughness: 0.05, metalness: 0, transparent: true, opacity: Math.max(0.18, old.opacity * 0.7) }); envMat(m, 1.2); }
    else if (cat && !overlay) { const t = P.tex[cat]; const c = isMarble ? new THREE.Color(0xcfc4b2) : tintOf(old, cat);
      m = new THREE.MeshStandardMaterial({ ...base, color: c, map: t.c, normalMap: t.n, roughnessMap: t.r, metalnessMap: t.r, aoMap: t.r, aoMapIntensity: 0.7, roughness: s && s.rough != null ? s.rough / 0.6 : (cat === 'oakfloor' ? 1.5 : cat === 'marble' ? 1.25 : 1), metalness: s && s.metal != null ? s.metal : 1 });
      if (!s || s.metal == null) m.metalness = cat === 'plate' || cat === 'rust' ? 1 : 0;
      envMat(m, s && s.env != null ? s.env : CATS[cat].env); m.userData.cat = cat; }
    else if (cat && overlay) { const d = det(cat); m = new THREE.MeshStandardMaterial({ ...base, color: old.color, map: old.map, normalMap: d.n, normalScale: new THREE.Vector2(0.8, 0.8), roughnessMap: d.r, roughness: 1, metalness: 0 }); fixMap(old.map); envMat(m, CATS[cat].env); m.userData.cat = cat; }
    else { m = new THREE.MeshStandardMaterial({ ...base, color: old.color, map: old.map || null, roughness: s && s.rough != null ? s.rough : 0.72, metalness: s && s.metal != null ? s.metal : 0 }); if (old.map) fixMap(old.map); envMat(m, s && s.env != null ? s.env : 0.25); }
    if (old.emissive && (old.emissive.r + old.emissive.g + old.emissive.b) > 0) { m.emissive = old.emissive.clone(); m.emissiveMap = old.emissiveMap || null; if (m.emissiveMap) fixMap(m.emissiveMap); m.emissiveIntensity = (old.emissiveIntensity ?? 1) * 1.6; }
    m.name = (old.name || '') + (cat ? ':' + cat : ':std'); m.userData.src = old; conv.set(key, m); STATS.converted++; return m;
  }
  const world = (cat, ch = 'uv') => { const s = CATS[cat].s; return (mesh) => { const g = mesh.geometry; if (!g.attributes.normal) return; if (!g.attributes[ch]) g.setAttribute(ch, new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    const save = g.attributes.uv; if (ch !== 'uv') g.attributes.uv = g.attributes[ch];
    planarUV(mesh, (x, y, z, ax) => ax === 'y' ? [x / s, -z / s] : ax === 'x' ? [z / s, y / s] : [x / s, y / s]);
    if (ch !== 'uv') { g.attributes.uv = save; } STATS.uv++; }; };
  // McLean lobby: light stone floor (as in the real lounge); DuBose vestibule: marble-paved (NRHP). The DuBose stair hall keeps its wood floor.
  const meshes = []; scene.traverse(o => { if (o.isMesh && !o.userData.haze) meshes.push(o); });
  for (const o of meshes) {
    { const om = o.material; if (om && !Array.isArray(om) && om.userData.model) { if (!om.userData.envSet) { om.userData.envSet = 1; envMat(om, om.transparent ? 1.0 : 1.0); } continue; } } /* glTF models: already PBR */
    const old = o.material; if (!old || Array.isArray(old) || old.userData.realified) continue;
    if (old.isMeshBasicMaterial) { if (old.userData.base) { old.userData.base.multiplyScalar(1.6); old.color.multiplyScalar(1.6); } if (old.map) fixMap(old.map); o.castShadow = false; continue; }
    if (!(old.isMeshLambertMaterial || old.isMeshPhongMaterial || old.isMeshStandardMaterial)) continue;
    const s = SPEC.get(old); let cat = (old.userData.cat && CATS[old.userData.cat]) ? old.userData.cat : old.map ? catOf(old.map) : (s && s.cat) || null; let overlay = false;
    if (!old.map && !cat && old.color && old.color.getHex() === 0x5a2a12) cat = 'rust'; // the statue's rebar stubs
    if (old.userData.cat) cat = old.userData.cat; // explicit (e.g. the DuBose vestibule marble)
    if (cat && cat[0] === '!') { overlay = true; cat = cat.slice(1); }
    if (old.map && !cat && old.isMeshPhongMaterial) { // wet decals (puddles): glossy
      const m = new THREE.MeshStandardMaterial({ map: old.map, color: old.color, roughness: 0.06, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: old.polygonOffsetFactor, polygonOffsetUnits: old.polygonOffsetUnits }); fixMap(old.map); envMat(m, 1.2); m.userData.realified = 1; o.material = m; continue; }
    const marble = false; /* lobby and stair hall stay wood plank / oak, as in the reference photos */
    const nm = make(old, cat, overlay, marble); nm.userData.realified = 1;
    if (cat && !o.userData.decals) { // world-projected UVs in metres (clone shared geometry first)
      const ch = overlay ? 'uv1' : 'uv'; const own = geoOwner.get(o.geometry); if (own && own !== o) o.geometry = o.geometry.clone(); geoOwner.set(o.geometry, o); world(cat, ch)(o); if (overlay) STATS.overlay++; }
    o.material = nm; STATS.meshes++;
    // shadow casters: everything solid except floor / ceiling slabs (nothing below a floor or above a ceiling to shade). Lamp shadows use a 0.75 m near
    // plane so a lamp's own shade / sconce plate / chain never blacks out its room (main.js).
    let lit = !nm.transparent && !o.userData.decals && !o.userData.noShadow; o.receiveShadow = !o.userData.decals;
    if (lit) { bb.setFromObject(o); bb.getSize(sz); if (sz.y < 0.25 && (sz.x > 1.5 || sz.z > 1.5)) lit = false;
      /* ceiling hardware above a bulb (stems, arms, canopies) would paint big wedges on the ceiling */
      else if (Math.max(sz.x, sz.z) < 3.5 && lampPos.some(p => bb.min.y >= p.y - 0.15 && Math.max(bb.min.x - p.x, p.x - bb.max.x, 0) < 1.2 && Math.max(bb.min.z - p.z, p.z - bb.max.z, 0) < 1.2)) lit = false; }
    o.castShadow = lit;
  }
  return STATS;
}
const _avgCache = new WeakMap();
function avgCanvas(t) { if (_avgCache.has(t)) return _avgCache.get(t); const c = avgColor(t.image); _avgCache.set(t, c); return c; }
// reflections fade with the room light so blackouts stay black
export function setEnvLevel(P, k) { for (const m of P.envMats) m.envMapIntensity = m.userData.env * k; }
