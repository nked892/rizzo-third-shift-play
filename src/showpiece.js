// Showpiece pass: the DuBose interiors (enfilade hall, library, dining, stair hall, back hall, sewing room) modelled in Blender
// (headless, /workspace/sp/build.py — original geometry, no photos) with Cycles-baked indirect light + AO in a second UV set.
// The GLB carries geometry + material names only; surfaces reuse the CC0 PBR sets already loaded by pbr.js. Lightmaps scale
// with the live state of each room's lamps, so blackouts and the haunt flicker still read; the flashlight stays dynamic.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { CATS } from './pbr.js';

const BASE = './showpiece/';
export async function loadShowpiece(Q, params) {
  if (Q.name === 'low' || params.has('noshowpiece')) return null;
  try {
    const meta = await (await fetch(BASE + 'meta.json')).json();
    const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(BASE + 'dubose.glb');
    const tl = new THREE.TextureLoader(); const res = Q.name === 'high' ? 'hi' : 'md';
    const one = url => new Promise(r => tl.load(url, t => { t.colorSpace = THREE.SRGBColorSpace; t.channel = 1; t.flipY = false; r(t); }, undefined, () => r(null)));
    const lm = {}; await Promise.all(Object.keys(meta.rooms).map(async room => {
      const [l, a] = await Promise.all([one(`${BASE}lm_${room}_${res}.jpg`), one(`${BASE}ao_${room}_${res}.jpg`)]); if (a) a.colorSpace = THREE.NoColorSpace; lm[room] = { l, a };
    }));
    // self-made surface sets (gen_tex.py): V-groove knotty pine with knots, Nero Marquina-style black marble
    const tx = {}; await Promise.all([['kpine_c', 1], ['kpine_n', 0], ['nero_c', 1]].map(([n, srgb]) => new Promise(r => tl.load(`${BASE}${n}.jpg`, t => {
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(8, Q.aniso || 4); tx[n] = t; r(); }, undefined, () => r()))));
    return { scene: gltf.scene, meta, lm, tx };
  } catch (e) { console.warn('showpiece unavailable', e); return null; }
}

// material name -> look. cat = PBR set (UV0 is in metres, divided by the set's repeat size)
const LOOK = {
  hardwood: { cat: 'oakfloor', color: 0xb08a68, rough: 0.55, env: 0.7 }, marbleWhite: { cat: 'marble', color: 0xe4dccd, rough: 0.25, env: 1.0 },
  marbleBlack: { own: 'nero', s: 1.0, color: 0xffffff, rough: 0.12, env: 1.1 }, damask: { cat: 'damask', color: 0xffffff, env: 0.15 },
  stripe: { cat: 'stripe', color: 0xffffff, env: 0.15 }, damaskRose: { cat: 'damask', color: 0xf0c4b8, env: 0.15 }, cream: { cat: 'plaster', color: 0xe8dcc0, env: 0.1 },
  paint: { color: 0xece6d8, rough: 0.42, env: 0.35, cat: 'plaster', nOnly: true }, pine: { own: 'kpine', s: 1.2, color: 0xfff0e0, rough: 0.42, env: 0.5 },
  mahogany: { cat: 'mahogany', color: 0xb07060, rough: 0.35, env: 0.7 }, brass: { color: 0xc89a50, metal: 1, rough: 0.3, env: 1.0 },
  iron: { color: 0x151515, metal: 0.6, rough: 0.5, env: 0.4 }, brick: { cat: 'brick', color: 0x8a6050, env: 0.1 }, glass: { color: 0x080b10, rough: 0.04, env: 1.2 },
  plaster: { cat: 'ceiling', color: 0xf2eee4, env: 0.05 }, drapeNavy: { cat: 'fabric', color: 0x1c2848, env: 0.05 }, drapeGold: { cat: 'fabric', color: 0xa88440, env: 0.08 },
  drapeRose: { cat: 'fabric', color: 0xb07a74, env: 0.05 }, runner: { cat: 'fabric', color: 0x1a2a70, env: 0.04 }, gilt: { color: 0xc49a48, metal: 1, rough: 0.38, env: 1.0 },
  canvasA: { color: 0x2a2218, rough: 0.35, env: 0.4 }, canvasB: { color: 0x3a4232, rough: 0.35, env: 0.4 }, canvasC: { color: 0x523422, rough: 0.35, env: 0.4 },
  ceramic: { color: 0xf0eee8, rough: 0.12, env: 0.9 }, wax: { color: 0xf4ead0, rough: 0.6 }, soot: { color: 0x0a0a0a, rough: 0.9 }, logs: { cat: 'darkwood', color: 0x5a4030 },
  ember: { color: 0x200500, emissive: 0xff5a14, ei: 0.5 }, mirror: { color: 0xa8a8a8, metal: 1, rough: 0.04, env: 1.4 },
  bookA: { color: 0xa83a2c, rough: 0.55 }, bookB: { color: 0x2f6a40, rough: 0.55 }, bookC: { color: 0x34488a, rough: 0.55 }, bookD: { color: 0xc49a60, rough: 0.6 },
  bookE: { color: 0x7a4a26, rough: 0.6 }, bookF: { color: 0xe0d2a8, rough: 0.65 }, radiator: { color: 0xb8b2a4, metal: 0.4, rough: 0.5, env: 0.4 }, wallpaperPanel: { cat: 'damask', color: 0xd8c8a0 },
};

export function attachShowpiece(SP, scene, W, P, renderer) {
  const mats = new Map(); const roomOf = n => (n.match(/^(arch|det)_([a-z]+)/) || [])[2];
  const LM_K = 2.2; // baked indirect -> game exposure
  const mk = (name, room, arch) => {
    const key = name + '|' + (arch ? room : ''); if (mats.has(key)) return mats.get(key);
    const L = LOOK[name] || { color: 0x888888 }; const t = L.cat && P.tex[L.cat];
    const m = new THREE.MeshStandardMaterial({ color: L.color ?? 0xffffff, roughness: L.rough ?? 0.8, metalness: L.metal ?? 0, emissive: L.emissive ?? 0, emissiveIntensity: L.ei ?? 0 });
    if (t) { if (!L.nOnly) m.map = t.c; m.normalMap = t.n; if (L.rough == null) { m.roughnessMap = t.r; m.roughness = 1; } }
    if (L.own) { m.map = SP.tx[L.own + '_c'] || null; m.normalMap = SP.tx[L.own + '_n'] || null; if (m.normalMap) m.normalScale.set(0.6, 0.6); }
    // clutter (books, frames, drapes) has no lightmap: a little lamp-tracked self-light stands in for the bounce the bake gives the shell
    if (!arch) { m.userData.bounce = new THREE.Color(L.color ?? 0xffffff).multiplyScalar(L.bounce ?? 0.07); m.emissive.copy(m.userData.bounce); }
    const lm = arch && SP.lm[room];
    if (lm && lm.l) { m.lightMap = lm.l; m.userData.lmBase = LM_K * SP.meta.rooms[room]; m.lightMapIntensity = m.userData.lmBase; }
    if (lm && lm.a) { m.aoMap = lm.a; m.aoMapIntensity = 1; }
    m.userData.room = room; m.userData.name = name; m.userData.env = L.env ?? 0.2; if (P.env) { m.envMap = P.env; m.envMapIntensity = m.userData.env; }
    mats.set(key, m); return m;
  };
  const meshes = [];
  SP.scene.traverse(o => { if (!o.isMesh) return; meshes.push(o); });
  for (const o of meshes) {
    const room = roomOf(o.name) || roomOf(o.parent?.name || ''); const arch = /^arch_/.test(o.name) || /^arch_/.test(o.parent?.name || '');
    const name = (o.material.name || '').replace(/\.\d+$/, ''); const L = LOOK[name];
    const rep = L && (L.own ? L.s : L.cat && CATS[L.cat] ? CATS[L.cat].s : 0);
    if (rep) { const uv = o.geometry.attributes.uv; const s = 1 / rep; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * s, uv.getY(i) * s); uv.needsUpdate = true; }
    o.material = mk(name, room, arch); o.receiveShadow = true; o.castShadow = !arch; o.userData.showpiece = room;
  }
  scene.add(SP.scene);
  // each room's baked light follows its lamps (vlights inside the room rect, dubose + haunt groups)
  const R = SP.meta.rect; const rooms = {};
  for (const [room, r] of Object.entries(R)) rooms[room] = W.vlights.filter(v => (v.group === 'dubose' || v.group === 'haunt') && v.pos.x >= r[0] && v.pos.x <= r[2] && v.pos.z >= r[1] && v.pos.z <= r[3]);
  const list = [...mats.values()]; const ratio = {};
  // reflection probes: one 128px cube capture per room (baked light only, fog off), prefiltered with PMREM, on the polished materials.
  // Captured once at load, so there is no per-frame cost; brightness follows the room's lamps like the lightmap.
  const POLISH = new Set(['hardwood', 'marbleWhite', 'marbleBlack', 'mahogany', 'brass', 'gilt', 'glass', 'mirror', 'ceramic', 'pine', 'paint']);
  const probes = {};
  if (renderer && !SP.noProbes) {
    const CENT = { hall: [57, 1.7, -31.5], library: [56, 1.9, -36.5], dining: [56, 1.9, -26], foyer: [71.5, 2.4, -31], backhall: [60, 1.8, -41.5], sewing: [62, 1.8, -46.5] };
    const pm = new THREE.PMREMGenerator(renderer); const fog = scene.fog; scene.fog = null;
    const rt = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType }); const cc = new THREE.CubeCamera(0.05, 40, rt);
    for (const m of list) if (m.userData.lmBase) m.lightMapIntensity = m.userData.lmBase * 2.5;   // probes see the rooms lamp-lit
    for (const [room, c] of Object.entries(CENT)) { if (!rooms[room]) continue; cc.position.set(...c); cc.update(renderer, scene); probes[room] = pm.fromCubemap(rt.texture).texture; }
    scene.fog = fog; rt.dispose(); pm.dispose();
    for (const m of list) { if (m.userData.lmBase) m.lightMapIntensity = m.userData.lmBase; const pr = probes[m.userData.room]; if (pr && POLISH.has(m.userData.name)) { m.envMap = pr; m.userData.env *= 1.6; } }
  }
  return {
    meshes, update(gain, envK = 1) {
      for (const [room, vs] of Object.entries(rooms)) { let a = 0, b = 0; for (const v of vs) { a += v.eff || 0; b += v.intensity * gain; } ratio[room] = b > 0 ? Math.min(1.3, a / b) : 1; }
      for (const m of list) { const k = ratio[m.userData.room] ?? 1; if (m.userData.lmBase) m.lightMapIntensity = m.userData.lmBase * k; if (m.envMap) m.envMapIntensity = m.userData.env * envK * (0.25 + 0.75 * k);
        if (m.userData.bounce) m.emissive.copy(m.userData.bounce).multiplyScalar(k); }
    }, ratio,
  };
}
