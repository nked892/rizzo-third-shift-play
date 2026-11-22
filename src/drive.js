// Night-one opening: first-person drive in to work. DuBose Home Lane up the hill from the gatehouse on Meadowmont Lane, past the event lot,
// Loudermilk Hall on the left and the DuBose Home across its entrance court on the right, McLean Hall and its porte-cochere on the left,
// round the east end and down the service drive to the loading dock, where Clint is waiting (hands off to Story.start()).
// Road order follows the Rizzo Center directions + property map (refs in ref-photos/, not committed). Everything here is original geometry;
// brick / asphalt / concrete are the CC0 PBR sets, slate and window sash are procedural canvases. Separate THREE.Scene, built on first use.
import * as THREE from 'three';
import { makeTreeKit } from './trees.js';
import { placeModel, instanceModel } from './models.js';
import { Batch, planarUV } from './gfx.js';

const DUR_CRUISE = 14; // m/s (~31 mph, a late-for-shift campus drive)
const rnd = (() => { let s = 1933; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const R = (a, b) => a + rnd() * (b - a);

// ---- campus layout (local metres: +x east, -z north; origin = DuBose Home Ln / Meadowmont Ln junction, ~35.9103,-79.0078) ----
// From the Google Earth / Street View survey (refs in ref-photos/earth, not committed) + the Rizzo directions and property map:
// Meadowmont Ln is a divided boulevard (grass median, bike lanes, tall street lights); DuBose Home Ln turns off it to the east, runs east, curves north
// past the big surface lot on the right, then bends NE up to Loudermilk Hall (left). The DuBose Home sits south of the drive with the children's
// playhouse on the lawn north of it. The hotel is the Y-shaped block with flat white roofs (McLean Hall = its south-west wing), a pool courtyard
// on the east and a big lot east of that; the loop drive round the Meadowmont Garden House lawn is on its NW side.
// Positions are scaled from lat/long (1e-4 deg = 11.1 m N, 9.0 m E) and the overhead image; sizes / storey counts are estimates.
// OPEN QUESTION: where the loading dock + employee lot really are. Two candidates, switch with ?dock=a|b (default a):
//   a = service area at the top of the north loop by the hotel;  b = gravel yard by Meadowmont Stable, west of Loudermilk.
export const DOCKS = {
  a: { x: 300, z: -322, rot: Math.PI / 2, note: 'behind the main hotel: north service area, approached from the east (unconfirmed)' },
  b: { x: 92, z: -222, rot: Math.PI / 2, note: 'Meadowmont Stable gravel yard (unconfirmed)' },
};
const COMMON = [[-9, 70], [-9, 30], [-8, 8], [4, -1], [30, -3], [55, -14], [68, -42], [72, -80], [80, -112], [104, -140], [134, -160], [176, -168], [200, -192], ];
const TAILS = { a: [[214, -208], [248, -211], [282, -222], [320, -225], [350, -238], [368, -262], [371, -286], [362, -308]], b: [[176, -226], [150, -236], [134, -230]] }; // a: east along the hotel's south front (McLean, the portico, then the east wing all on the LEFT, per Nick), round the east wing to the service yard behind
function dockApproach(D) { const nx = Math.sin(D.rot), nz = Math.cos(D.rot); return [[D.x + nx * 30, D.z + nz * 30], [D.x + nx * 13, D.z + nz * 13]]; }
export function routeFor(key) { const D = DOCKS[key] || DOCKS.a; return COMMON.concat(TAILS[key] || TAILS.a, dockApproach(D)); }
let DK = DOCKS.a;
// ground: flat along Meadowmont, "up the hill" toward the campus, the dock sits a storey down (lower-level service door)
function H(x, z) { const up = THREE.MathUtils.smoothstep(x - z * 0.6, 40, 330) * 9; const dd = Math.hypot(x - DK.x, z - DK.z); return up - (1 - THREE.MathUtils.smoothstep(dd, 26, 70)) * 3.5; }

function canvasTex(w, h, fn, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }

export class Drive {
  constructor(game, P, Q, dockKey = 'a', MD = null) { this.g = game; this.P = P; this.Q = Q; this.MD = MD; this.dockKey = DOCKS[dockKey] ? dockKey : 'a'; this.built = false; this.active = false; this.t = 0; this.speedMul = 1; }
  build() {
    if (this.built) return; this.built = true; const P = this.P, S = this.scene = new THREE.Scene();
    S.background = new THREE.Color(0x0c1424); S.fog = new THREE.FogExp2(0x070a12, 0.0125);
    const cam = this.camera = new THREE.PerspectiveCamera(62, 16 / 9, 0.05, 900); cam.rotation.order = 'YXZ'; S.add(cam);
    // full moon (it really is full on Christmas Eve 2026) + a cold sky fill
    const moon = new THREE.DirectionalLight(0x9fb4e6, 1.3); moon.position.set(-120, 160, 80); S.add(moon); S.add(moon.target);
    S.add(new THREE.HemisphereLight(0x4a5a7e, 0x1c1610, 1.15)); /* brighter moon fill: no black stretches */
    const env = P.env; const std = (o) => { const m = new THREE.MeshStandardMaterial(o); if (env && o.env !== 0) { m.envMap = env; m.envMapIntensity = o.envI ?? 0.15; } return m; };
    const T = P.tex; const B = new Batch(S); this.landmarks = []; this.washes = []; this.packs = []; this.pools = []; this.condensers = [];
    const M = this.M = {
      grass: std({ color: 0x8a8a70, roughness: 1, map: T.grass.c, normalMap: T.grass.n, roughnessMap: T.grass.r, envI: 0.02 }), /* dormant December fescue: CC0 leafy_grass, desaturated by the tint */
      leaves: std({ color: 0xa09080, roughness: 1, map: T.leaves.c, normalMap: T.leaves.n, roughnessMap: T.leaves.r, envI: 0.02 }), /* leaf litter under the woods */
      asphalt: std({ map: T.asphalt.c, normalMap: T.asphalt.n, roughnessMap: T.asphalt.r, color: 0x8a8a8a, envI: 0.25 }),
      brickEdge: std({ map: T.brick.c, normalMap: T.brick.n, roughnessMap: T.brick.r, color: 0x9a7a70 }),
      brick: std({ map: T.brick.c, normalMap: T.brick.n, roughnessMap: T.brick.r, aoMap: T.brick.r, color: 0xb08878 }),
      brickDark: std({ map: T.brick.c, normalMap: T.brick.n, roughnessMap: T.brick.r, color: 0x7a5248 }),
      concrete: std({ map: T.concrete.c, normalMap: T.concrete.n, roughnessMap: T.concrete.r, color: 0xb0aca4 }),
      trim: std({ color: 0xeeeae0, roughness: 0.55, envI: 0.3 }), black: std({ color: 0x14161a, roughness: 0.5, envI: 0.3 }),
      gravel: std({ map: T.concrete.c, normalMap: T.concrete.n, color: 0xc29a74, roughness: 1 }), // Chapel Hill clay-and-gravel court (NRHP)
      slate: std({ map: T.slate.c, normalMap: T.slate.n, roughnessMap: T.slate.r, color: 0x9aa2ac, envI: 0.35 }), /* Buckingham grey slate (NRHP): CC0 roof_slates_02 */
      pineBark: std({ color: 0x3a2c22, roughness: 1 }), pineNeedle: std({ color: 0x1c2a18, roughness: 0.9, envI: 0.02 }), bare: std({ color: 0x3a3430, roughness: 1 }),
      box: std({ color: 0x1e2e1a, roughness: 0.85, envI: 0.03 }), magnolia: std({ color: 0x18261a, roughness: 0.4, envI: 0.25 }),
      car: std({ color: 0x2a2f38, roughness: 0.3, metalness: 0.6, envI: 0.8 }), carW: std({ color: 0x8c9096, roughness: 0.3, metalness: 0.6, envI: 0.8 }), carR: std({ color: 0x5a1a18, roughness: 0.3, metalness: 0.6, envI: 0.8 }),
      tire: std({ color: 0x0c0c0c, roughness: 0.8 }), green: std({ color: 0x0f2a12, roughness: 0.8 }), red: std({ color: 0x8a1010, roughness: 0.5 }), sand: std({ color: 0xc8b48a, roughness: 0.6 }),
      dockDoor: std({ map: canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#7d8084'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 10) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, y, w, 2); } }), roughness: 0.5, metalness: 0.5, envI: 0.4 }),
    };
    const glass = (lit) => new THREE.MeshStandardMaterial({ color: lit ? 0x1a140c : 0x06080c, roughness: 0.08, metalness: 0.2, envMap: env, envMapIntensity: 0.6,
      emissive: lit ? 0xffcf8a : 0x000000, emissiveIntensity: lit ? 1.6 : 0, emissiveMap: lit ? this.sashTex(true) : null, map: this.sashTex() });
    M.glassLit = glass(true); M.glassDark = glass(false); M.roofW = std({ color: 0xd8dadc, roughness: 0.6, envI: 0.2 }); M.navySign = std({ color: 0x1a2a48, roughness: 0.45, envI: 0.4 });
    M.poolWater = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x2fb8d0).multiplyScalar(0.9) });
    M.lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd9a0).multiplyScalar(2.2) }); M.led = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xf2f4ff).multiplyScalar(2.4) });
    M.sodium = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffa040).multiplyScalar(2.2) });
    const add = (geo, mat, x, y, z, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz)); B.add(geo, mat, m); };
    const box = (x0, y0, z0, x1, y1, z1, mat, worldUV = 0) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      if (worldUV) { const tmp = new THREE.Mesh(g); planarUV(tmp, (x, y, z, ax) => ax === 'y' ? [x / worldUV, z / worldUV] : ax === 'x' ? [z / worldUV, y / worldUV] : [x / worldUV, y / worldUV]); } B.add(g, mat, null); };
    this._box = box; this._add = add;
    // ---- terrain ----
    { const g = new THREE.PlaneGeometry(900, 900, 150, 150); g.rotateX(-Math.PI / 2); g.translate(110, 0, -170); const p = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, H(x, z) - 0.06); uv.setXY(i, x / 3, z / 3); } g.computeVertexNormals(); const m = new THREE.Mesh(g, M.grass); S.add(m); }
    // ---- the drive: asphalt ribbon with paved brick gutters both sides (NRHP: "paved brick drains at either side") ----
    DK = DOCKS[this.dockKey] || DOCKS.a; const curve = this.curve = new THREE.CatmullRomCurve3(routeFor(this.dockKey).map(([x, z]) => new THREE.Vector3(x, H(x, z), z)), false, 'centripetal', 0.5);
    this.len = curve.getLength();
    const ribbon = (w0, w1, mat, lift, vScale) => { const N = Math.ceil(this.len / 2); const pos = [], uvs = [], idx = []; let along = 0, prev = null;
      for (let i = 0; i <= N; i++) { const u = i / N, c = curve.getPointAt(u), t = curve.getTangentAt(u); const n = new THREE.Vector3(-t.z, 0, t.x).normalize(); if (prev) along += c.distanceTo(prev); prev = c;
        for (const w of [w0, w1]) { const q = c.clone().addScaledVector(n, w); pos.push(q.x, H(q.x, q.z) + lift, q.z); uvs.push(w / vScale, along / vScale); }
        if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); /* upward-facing */ } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals(); S.add(new THREE.Mesh(g, mat)); };
    ribbon(-3.5, 3.5, M.asphalt, 0.04, 4); ribbon(-4.1, -3.5, M.brickEdge, 0.03, 1.6); ribbon(3.5, 4.1, M.brickEdge, 0.03, 1.6);
    const nearRoad = (x, z, d) => { for (let i = 0; i <= 200; i++) { const c = this.roadPts[i]; if ((c.x - x) ** 2 + (c.z - z) ** 2 < d * d) return true; } return false; };
    this.roadPts = []; for (let i = 0; i <= 200; i++) this.roadPts.push(curve.getPointAt(i / 200));
    // ---- buildings (footprints along the route, see header) ----
    const keepOut = [[-48, 3, -160, 220]]; // Meadowmont boulevard + its wide lawns
    const rectOut = (x, z, w, d, rot = 0, pad = 6) => { const c = Math.abs(Math.cos(rot)), sn = Math.abs(Math.sin(rot)); const hw = (w * c + d * sn) / 2 + pad, hd = (w * sn + d * c) / 2 + pad; keepOut.push([x - hw, x + hw, z - hd, z + hd]); };
    const bld = (o) => { rectOut(o.x, o.z, o.w, o.d, o.rot || 0); this.georgian(o); };
    this.meadowmont();
    // Loudermilk Hall (left, up the NE bend): white flat-roofed centre block with gabled 2-3 storey red-brick wings and tall chimneys
    { const r = -0.45, cx = 144, cz = -198, ux = Math.cos(r), uz = -Math.sin(r);
      bld({ x: cx, z: cz, w: 40, d: 18, stories: 3, story: 3.4, flat: true, bays: 11, rot: r, lit: 0.15, portico: { w: 8, cols: 4, h: 7, arch: true } }); /* Street View: round-arched entablature, oculus in the gable */
      for (const k of [-1, 1]) bld({ x: cx + ux * k * 26, z: cz + uz * k * 26, w: 30, d: 14, stories: k < 0 ? 2 : 3, story: 3.4, roofH: 5.5, bays: 8, rot: r + Math.PI / 2, lit: 0.2, chimneys: [-11, 11] });
      this.landmarks.push({ name: 'Loudermilk Hall', x: cx, z: cz, r: 75 }); }
    // the small brick gatehouse just inside the entrance (confirmed in Street View, June 2024)
    bld({ x: 26, z: 9, w: 4.2, d: 4.2, stories: 1, story: 2.9, hip: true, roofH: 2.6, bays: 1, lit: 1, faceX: true, rot: Math.PI / 2 });
    // DuBose Home (1933): south of the drive, portico front facing the lawn with the playhouse north of it
    this.dubose({ x: 234, z: -122 }); keepOut.push([200, 268, -160, -100]); this.landmarks.push({ name: 'The DuBose Home · 1933', x: 234, z: -128, r: 95, minS: 230 });
    // the hotel: Y-shaped; 3 brick storeys + a grey-slate mansard 4th floor with dormers and flat white tops (Street View / Earth 3D); McLean Hall = south-west wing; pool court + pool house east
    { const hx = 288, hz = -266; for (const [a, len, name] of [[225, 58, 'mclean'], [330, 52, 'nw'], [80, 60, 'e']]) { const ar = a * Math.PI / 180, dx = Math.sin(ar), dz = -Math.cos(ar);
        bld({ x: hx + dx * (len / 2 + 6), z: hz + dz * (len / 2 + 6), w: len, d: 17, stories: 3, story: 3.3, mansard: true, dormers: 12, bays: 15, rot: Math.PI / 2 - ar, lit: 0.45, porte: name === 'nw' }); }
      bld({ x: hx, z: hz, w: 22, d: 22, stories: 4, story: 3.3, flat: true, bays: 6, lit: 0.55, portico: { w: 10, cols: 4, h: 7.5 } }); /* the hotel's south portico (Earth 3D) */
      this.pool(hx + 35, hz + 20); this.lot(hx + 114, hz + 4, 44, 70, 0.0);
      this.landmarks.push({ name: 'McLean Hall', x: hx - 25, z: hz + 25, r: 62 }); this.landmarks.push({ name: 'The Rizzo Center', x: hx, z: hz - 4, r: 52, minS: 470 }); this.landmarks.push({ name: 'The Rizzo Center · east wing', x: hx + 40, z: hz - 6, r: 46, minS: 520 }); }
    // the loop drive round the lawn NW of the hotel, with the Meadowmont Garden House (small brick, hip roof, cupola)
    this.gardenHouse(190, -300); keepOut.push([180, 200, -310, -290]);
    // the big surface lot on the right of the lane on the way up
    this.lot(101, -80, 40, 56, -0.08);
    // the loading dock (OPEN QUESTION, see DOCKS)
    this.dock(); rectOut(DK.x, DK.z, 60, 24, DK.rot, 4); this.landmarks.push({ name: 'Loading dock · 10:58 PM', x: DK.x, z: DK.z, r: 48, end: 1 });
    // ---- campus lamp posts (black colonial lanterns, as in the entrance court) ----
    this.lamps = []; const lampGeo = new THREE.CylinderGeometry(0.07, 0.09, 3.6, 8), headGeo = new THREE.BoxGeometry(0.34, 0.5, 0.34), capGeo = new THREE.ConeGeometry(0.3, 0.25, 4); const postMats = [];
    for (let s = 10, side = 1; s < this.len - 24; s += 17, side = -side) { const u = s / this.len, c = curve.getPointAt(u), t = curve.getTangentAt(u), n = new THREE.Vector3(-t.z, 0, t.x).normalize();
      if (c.z > 4 && c.x < 0) continue; const q = c.clone().addScaledVector(n, side * 5.2); const y = H(q.x, q.z);
      if (this.MD && (this.MD.street_lamp_01_lod || this.MD.street_lamp_01)) postMats.push(new THREE.Matrix4().compose(new THREE.Vector3(q.x, y, q.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.atan2(t.x, t.z), 0)), new THREE.Vector3(1, 1, 1)));
      else { add(lampGeo, M.black, q.x, y + 1.8, q.z); add(headGeo, M.lamp, q.x, y + 3.75, q.z); add(capGeo, M.black, q.x, y + 4.12, q.z, Math.PI / 4); }
      this.lamps.push({ pos: new THREE.Vector3(q.x, y + 3.6, q.z), color: 0xffcf8a, i: 45, d: 26 }); this.pools.push([q.x, q.z, 8, 0xffc27a, 0.75]); }
    instanceModel(this.MD, this.MD && this.MD.street_lamp_01_lod ? 'street_lamp_01_lod' : 'street_lamp_01', S, postMats, { h: 4.1, glow: { glass: M.lamp } }); // CC0 colonial post lantern
    // ---- woods: loblolly pines and bare winter hardwoods (it's December), boxwoods + magnolias round the buildings ----
    const blocked = (x, z) => keepOut.some(([a, b, c, d]) => x > a && x < b && z > c && z < d) || nearRoad(x, z, 10);
    const QN = this.Q && this.Q.name || 'high', CNT = { low: [130, 230, 120], medium: [230, 430, 260], high: [340, 640, 420] }[QN] || [340, 640, 420];
    const pines = [], bares = []; for (let i = 0; i < 4000 && (pines.length < CNT[0] || bares.length < CNT[1]); i++) { const x = R(-160, 420), z = R(-440, 220); if (blocked(x, z)) continue; const near = nearRoad(x, z, 70); if (!near && rnd() < 0.7) continue;
      if (rnd() < 0.35) { if (pines.length < CNT[0]) pines.push([x, z]); } else if (bares.length < CNT[1]) bares.push([x, z]); } /* survey: dense hardwood forest round the campus, loblollies mixed in */
    const under = []; for (let i = 0; i < 2000 && under.length < CNT[2]; i++) { const x = R(-60, 280), z = R(-380, 40); if (blocked(x, z) || !nearRoad(x, z, 45)) continue; under.push([x, z, R(1.6, 4.5)]); }
    const shrubs = []; for (const [x0, x1, z0, z1] of keepOut.slice(1, 6)) for (let i = 0; i < 60; i++) { const side = i % 4; const x = side < 2 ? R(x0 + 4, x1 - 4) : (side === 2 ? x0 + 4.5 : x1 - 4.5), z = side < 2 ? (side === 0 ? z0 + 4.5 : z1 - 4.5) : R(z0 + 4, z1 - 4); if (!nearRoad(x, z, 5)) shrubs.push([x, z, R(0.9, 1.5)]); }
    const mags = [[10, 16], [24, -13], [-2, -16], [46, 6], [196, -148], [270, -150], [206, -238], [236, -238], [120, -168], /* big lot screen */ [80, -56], [80, -70], [80, -84], [81, -98], [128, -60], [126, -100], [60, -20], [40, -28]];
    // real trees (trees.js: ez-tree geometry, CC0 bark, original leaf cards), instanced in culled chunks
    const kit = this.trees = makeTreeKit(this.P, this.Q); const list = [];
    for (const [x, z] of pines) list.push({ sp: 'pine', x, y: H(x, z) - 0.2, z, s: kit.height('pine', rnd()), ry: R(0, 6.28) });
    for (const [x, z] of bares) list.push({ sp: rnd() < 0.55 ? 'oak' : 'oak2', x, y: H(x, z) - 0.2, z, s: kit.height('oak', rnd()), ry: R(0, 6.28) });
    for (const [x, z, h] of under) list.push({ sp: rnd() < 0.5 ? 'shrub' : 'magnolia', x, y: H(x, z) - 0.1, z, s: h, ry: R(0, 6.28) }); // understory: holly / young magnolia
    for (const [x, z, r] of shrubs) list.push({ sp: 'shrub', x, y: H(x, z) - 0.05, z, s: r, ry: R(0, 6.28) });
    for (const [x, z] of mags) if (!nearRoad(x, z, 7)) list.push({ sp: 'magnolia', x, y: H(x, z) - 0.1, z, s: kit.height('magnolia', rnd()), ry: R(0, 6.28) });
    this.keepOut = keepOut; this.treeStats = kit.plant(S, list, { chunk: 40 }); this.treeCullD = { low: 115, medium: 135, high: 150 }[QN] || 150; this.treeStats.variantTris = kit.tris;
    this.glows();
    B.flush({ name: 'drive' });
    // ---- light pool (nearest lamps get a real light) + headlights ----
    this.pool = []; for (let i = 0; i < 8; i++) { const l = new THREE.PointLight(0xffcf8a, 0, 22, 1.6); S.add(l); this.pool.push(l); }
    const car = this.car = new THREE.Group(); cam.add(car);
    for (const sx of [-0.75, 0.75]) { const h = new THREE.SpotLight(0xf4f0e6, 60, 80, 0.36, 0.5, 1.2); h.position.set(sx, -0.85, -3.1); h.target.position.set(sx * 1.3, -1.6, -30); car.add(h); car.add(h.target); }
    this.dash();
    this.camPos = new THREE.Vector3(); this.look = new THREE.Vector3();
  }
  sashTex(glow = false) { const k = glow ? '_sashG' : '_sash'; if (this[k]) return this[k]; const t = this[k] = canvasTex(64, 128, (g, w, h) => { g.fillStyle = glow ? '#000' : '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = glow ? '#fff' : '#000'; const cw = w / 3, ch = h / 8;
    for (let r = 0; r < 8; r++) for (let c = 0; c < 3; c++) g.fillRect(c * cw + 2, r * ch + 2, cw - 4, ch - 4); g.fillStyle = glow ? '#000' : '#ffffff'; g.fillRect(0, h / 2 - 3, w, 6); }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; }
  // a Georgian-revival brick block: Flemish-bond brick, white cornice + sash, gable slate roof, dormers, chimneys, optional portico / porte-cochere
  georgian(o) {
    const { M } = this; const S = this.scene; const grp = new THREE.Group(); const y0 = H(o.x, o.z); grp.position.set(o.x, y0, o.z); grp.rotation.y = o.rot || 0; S.add(grp); grp.updateMatrixWorld(true); const B = new Batch(S);
    const W = o.w, D = o.d, eave = o.stories * o.story + 0.6, put = (geo, mat, x, y, z, ry = 0) => { const m = new THREE.Mesh(geo); m.position.set(x, y, z); m.rotation.y = ry; grp.add(m); m.updateMatrixWorld(true); B.add(geo.clone(), mat, m.matrixWorld); grp.remove(m); };
    const bx = (x0, y0_, z0, x1, y1, z1, mat, uvs = 0) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0_, z1 - z0); g.translate((x0 + x1) / 2, (y0_ + y1) / 2, (z0 + z1) / 2);
      if (uvs) { const tmp = new THREE.Mesh(g); planarUV(tmp, (x, y, z, ax) => ax === 'x' ? [z / uvs, y / uvs] : ax === 'y' ? [x / uvs, z / uvs] : [x / uvs, y / uvs]); } put(g, mat, 0, 0, 0); };
    bx(-W / 2, -3, -D / 2, W / 2, eave, D / 2, M.brick, 1.6); bx(-W / 2 - 0.12, -0.2, -D / 2 - 0.12, W / 2 + 0.12, 0.55, D / 2 + 0.12, M.brickDark, 1.6); // water table
    bx(-W / 2 - 0.25, eave - 0.05, -D / 2 - 0.25, W / 2 + 0.25, eave + 0.45, D / 2 + 0.25, M.trim); // molded wood cornice
    for (let s = 1; s < o.stories; s++) bx(-W / 2 - 0.05, s * o.story + 0.25, -D / 2 - 0.05, W / 2 + 0.05, s * o.story + 0.45, D / 2 + 0.05, M.brickDark, 1.6); // belt course
    // gable roof along x (or a flat white membrane roof behind a parapet: Loudermilk centre block, the hotel)
    if (o.flat) { bx(-W / 2 + 0.3, eave + 0.3, -D / 2 + 0.3, W / 2 - 0.3, eave + 0.42, D / 2 - 0.3, M.roofW); bx(-W / 2 - 0.25, eave + 0.45, -D / 2 - 0.25, W / 2 + 0.25, eave + 1.1, -D / 2 + 0.05, M.trim); bx(-W / 2 - 0.25, eave + 0.45, D / 2 - 0.05, W / 2 + 0.25, eave + 1.1, D / 2 + 0.25, M.trim);
      for (let k = 0; k < Math.floor(W / 14); k++) bx(-W / 2 + 5 + k * 14, eave + 0.4, -2, -W / 2 + 8 + k * 14, eave + 2.0, 1, M.concrete); /* rooftop HVAC units */ }
    else if (o.mansard || o.hip) { /* box with its top pulled in: hotel wings = grey-slate mansard (4th floor in the roof, dormers, flat white top, per Street View); gatehouse = hip */
      const rh = o.mansard ? 3.9 : o.roofH, ins = o.mansard ? 2.4 : Math.min(W, D) / 2 + 0.3; const g = new THREE.BoxGeometry(W + 0.5, rh, D + 0.5); g.translate(0, eave + 0.45 + rh / 2, 0); const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) if (p.getY(i) > eave + 0.45 + rh / 2) { p.setX(i, Math.sign(p.getX(i)) * Math.max(0.02, (W + 0.5) / 2 - ins)); p.setZ(i, Math.sign(p.getZ(i)) * Math.max(0.02, (D + 0.5) / 2 - ins)); }
      g.computeVertexNormals(); { const tmp = new THREE.Mesh(g); planarUV(tmp, (x, y, z, ax, n) => Math.abs(n.x) > Math.abs(n.z) ? [z / 3, y / 2] : [x / 3, y / 2]); } put(g, M.slate, 0, 0, 0);
      if (o.mansard) bx(-W / 2 + ins, eave + 0.45 + rh, -D / 2 + ins, W / 2 - ins, eave + 0.6 + rh, D / 2 - ins, M.roofW); }
    else { const rh = o.roofH, sh = new THREE.Shape(); sh.moveTo(-D / 2 - 0.35, 0); sh.lineTo(0, rh); sh.lineTo(D / 2 + 0.35, 0); sh.lineTo(-D / 2 - 0.35, 0); const g = new THREE.ExtrudeGeometry(sh, { depth: W + 0.5, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(-W / 2 - 0.25, eave + 0.45, 0);
      const tmp = new THREE.Mesh(g); planarUV(tmp, (x, y, z, ax, n) => Math.abs(n.x) > 0.7 ? [z / 3, y / 3] : [x / 3, (y + Math.abs(z)) / 3]); put(g, M.slate, 0, 0, 0); }
    // windows on both long faces: frame, sash glass (lit / dark at random)
    const winGeo = new THREE.PlaneGeometry(1.15, 1.9), frameGeo = new THREE.BoxGeometry(1.4, 2.15, 0.12);
    for (const f of [1, -1]) for (let s = 0; s < o.stories; s++) for (let b = 0; b < o.bays; b++) { const x = -W / 2 + (b + 0.5) * W / o.bays, y = s * o.story + 1.0 + (o.story - 2.0) / 2 + 1.0, z = f * (D / 2 + 0.02);
      if (o.portico && f === 1 && Math.abs(x) < o.portico.w / 2 && s === 0) continue; if (o.porte && f === 1 && Math.abs(x) < 5 && s === 0) continue;
      put(frameGeo, M.trim, x, y, z, f > 0 ? 0 : Math.PI); put(winGeo, rnd() < o.lit ? M.glassLit : M.glassDark, x, y, z + f * 0.07, f > 0 ? 0 : Math.PI); }
    // dormers
    for (let i = 0; i < (o.flat ? 0 : o.dormers || 0); i++) { const x = -W / 2 + (i + 0.5) * W / o.dormers; for (const f of [1, -1]) { const z = f * (o.mansard ? D / 2 - 0.9 : D / 2 - o.roofH * 0.35); bx(x - 0.8, eave + 0.6, z - 1, x + 0.8, eave + 2.4, z + 1, M.trim);
      put(new THREE.PlaneGeometry(0.9, 1.2), rnd() < o.lit * 0.6 ? M.glassLit : M.glassDark, x, eave + 1.5, z + f * 1.01, f > 0 ? 0 : Math.PI);
      const sh = new THREE.Shape(); sh.moveTo(-1, 0); sh.lineTo(0, 0.8); sh.lineTo(1, 0); sh.lineTo(-1, 0); const g = new THREE.ExtrudeGeometry(sh, { depth: 2.2, bevelEnabled: false }); g.translate(x, eave + 2.4, z - 1.1); put(g, M.slate, 0, 0, 0); } }
    for (const cx of o.chimneys || []) bx(cx - 0.9, eave, -1.2, cx + 0.9, eave + o.roofH + 2.2, 1.2, M.brick, 1.6);
    if (o.portico) { const pw = o.portico.w, ph = o.portico.h, z = D / 2; for (let i = 0; i < o.portico.cols; i++) { const x = -pw / 2 + 0.5 + i * (pw - 1) / (o.portico.cols - 1); put(new THREE.CylinderGeometry(0.32, 0.38, ph, 16), M.trim, x, ph / 2, z + 3); }
      bx(-pw / 2 - 0.3, ph, z, pw / 2 + 0.3, ph + 0.9, z + 3.6, M.trim); const sh = new THREE.Shape(); sh.moveTo(-pw / 2 - 0.3, 0); if (o.portico.arch) sh.absellipse(0, 0, pw / 2 + 0.3, 2.0, Math.PI, 0, true); else sh.lineTo(0, 2.2); sh.lineTo(pw / 2 + 0.3, 0); sh.lineTo(-pw / 2 - 0.3, 0);
      const g = new THREE.ExtrudeGeometry(sh, { depth: 3.6, bevelEnabled: false }); g.translate(0, ph + 0.9, z); put(g, M.trim, 0, 0, 0); bx(-1.1, 0, z - 0.05, 1.1, 2.8, z + 0.02, M.glassLit); bx(-pw / 2, -0.3, z, pw / 2, 0.25, z + 3.8, M.concrete, 2); }
    if (o.porte) { const z = D / 2; for (const x of [-4.5, 4.5]) for (const dz of [6, 10]) put(new THREE.CylinderGeometry(0.3, 0.34, 4.2, 16), M.trim, x, 2.1, z + dz); bx(-5.6, 4.2, z, 5.6, 5.0, z + 11, M.trim);
      bx(-2.6, 0, z - 0.04, 2.6, 3.0, z + 0.02, M.glassLit); bx(-5, -0.2, z, 5, 0.2, z + 11, M.concrete, 2);
      const v = new THREE.Vector3(0, 4.0, z + 8).applyMatrix4(grp.matrixWorld.compose(grp.position, grp.quaternion, grp.scale)); this.extraLights = (this.extraLights || []).concat([{ pos: v, color: 0xffdcae, i: 40, d: 20 }]); }
    // night lighting: warm uplight washes up the long faces, wall packs near the ends, condensers out back (built as instances in glows())
    { const GW = grp.matrixWorld.clone(); const n = Math.max(1, Math.round(W / 9)), hW = Math.min(eave + 0.5, 10.5);
      for (const f of [1, -1]) { for (let i = 0; i < n; i++) { if (W < 8) continue; const x = -W / 2 + (i + 0.5) * W / n;
          this.washes.push(GW.clone().multiply(new THREE.Matrix4().makeTranslation(x, hW / 2 - 0.3, f * (D / 2 + 0.07))).multiply(new THREE.Matrix4().makeRotationY(f > 0 ? 0 : Math.PI)).multiply(new THREE.Matrix4().makeScale(5.2, hW, 1)));
          const g0 = new THREE.Vector3(x, 0, f * (D / 2 + 1.2)).applyMatrix4(GW); this.pools.push([g0.x, g0.z, 3.2, 0xffc890, 0.5]); }
        if (o.stories >= 2) for (const x of [-W / 2 + 2.5, W / 2 - 2.5]) { this.packs.push(GW.clone().multiply(new THREE.Matrix4().makeTranslation(x, 3.9, f * (D / 2 + 0.02))).multiply(new THREE.Matrix4().makeRotationY(f > 0 ? 0 : Math.PI)));
          const wp = new THREE.Vector3(x, 0, f * (D / 2 + 4.5)).applyMatrix4(GW); this.pools.push([wp.x, wp.z, 7, 0xffd8a8, 0.55]); }
        if (f < 0 && o.stories >= 3) for (let k = 0; k < Math.floor(W / 20); k++) this.condensers.push(GW.clone().multiply(new THREE.Matrix4().makeTranslation(-W / 2 + 6 + k * 20, 0, -D / 2 - 1.0)).multiply(new THREE.Matrix4().makeRotationY(Math.PI))); } }
    if (o.faceX) { /* gatehouse: door on the road side */ bx(W / 2 - 0.02, 0, -0.5, W / 2 + 0.04, 2.2, 0.5, M.black); }
    B.flush({ name: 'bld' }); S.remove(grp);
  }
  dubose({ x, z }) {
    const { M } = this; const y = H(x, z), S = this.scene, B = new Batch(S); const bx = (x0, y0, z0, x1, y1, z1, mat, uvs = 0) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate(x + (x0 + x1) / 2, y + (y0 + y1) / 2, z + (z0 + z1) / 2);
      if (uvs) { const tmp = new THREE.Mesh(g); planarUV(tmp, (a, b, c, ax) => ax === 'x' ? [c / uvs, b / uvs] : ax === 'y' ? [a / uvs, c / uvs] : [a / uvs, b / uvs]); } B.add(g, mat, null); };
    const at = (geo, mat, px, py, pz, ry = 0) => { const m = new THREE.Matrix4().compose(new THREE.Vector3(x + px, y + py, z + pz), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(1, 1, 1)); B.add(geo, mat, m); };
    // facing the drive (north, -z). main block 21 x 13 m, eaves 8.4 m
    const W = 21, D = 13, eave = 8.4, fz = -D / 2;
    bx(-W / 2, -3, -D / 2, W / 2, eave, D / 2, M.brick, 1.4); bx(-W / 2 - 0.12, -0.2, -D / 2 - 0.12, W / 2 + 0.12, 0.6, D / 2 + 0.12, M.brickDark, 1.4);
    bx(-W / 2 - 0.05, 4.25, fz - 0.06, W / 2 + 0.05, 4.55, fz, M.brickDark, 1.4); // three-brick belt course
    bx(-W / 2 - 0.3, eave, -D / 2 - 0.3, W / 2 + 0.3, eave + 0.5, D / 2 + 0.3, M.trim);
    // centre pavilion, pediment + oculus
    bx(-3.6, -0.2, fz - 0.45, 3.6, eave, fz, M.brick, 1.4); bx(-3.9, eave, fz - 0.75, 3.9, eave + 0.5, fz, M.trim);
    { const sh = new THREE.Shape(); sh.moveTo(-3.9, 0); sh.lineTo(0, 2.3); sh.lineTo(3.9, 0); sh.lineTo(-3.9, 0); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.75, bevelEnabled: false }); g.translate(x, y + eave + 0.5, z + fz - 0.75); B.add(g, M.brick, null);
      const r = new THREE.TorusGeometry(0.42, 0.08, 6, 20); at(r, M.trim, 0, eave + 1.25, fz - 0.78); at(new THREE.CircleGeometry(0.4, 20), M.glassLit, 0, eave + 1.25, fz - 0.77, Math.PI); }
    // slate gable roof (ridge along x), end chimneys
    { const sh = new THREE.Shape(); sh.moveTo(-D / 2 - 0.4, 0); sh.lineTo(0, 5.6); sh.lineTo(D / 2 + 0.4, 0); sh.lineTo(-D / 2 - 0.4, 0); const g = new THREE.ExtrudeGeometry(sh, { depth: W + 0.6, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(x - W / 2 - 0.3, y + eave + 0.5, z);
      const tmp = new THREE.Mesh(g); planarUV(tmp, (a, b, c, ax, n) => Math.abs(n.x) > 0.7 ? [c / 3, b / 3] : [a / 3, (b + Math.abs(c - z)) / 3]); B.add(g, M.slate, null); }
    for (const cx of [-W / 2 + 1.2, W / 2 - 1.2]) bx(cx - 1.0, eave, -1.4, cx + 1.0, eave + 8.2, 1.4, M.brick, 1.4);
    // windows: 12-over-12 below, 8-over-12 above (sash frames), arched windows beside the door, door surround with wreath
    const fr = new THREE.BoxGeometry(1.45, 2.4, 0.14), gl = new THREE.PlaneGeometry(1.15, 2.1), fr2 = new THREE.BoxGeometry(1.35, 1.9, 0.14), gl2 = new THREE.PlaneGeometry(1.05, 1.6);
    const wreath = new THREE.TorusGeometry(0.34, 0.11, 6, 14), bow = new THREE.BoxGeometry(0.22, 0.14, 0.06);
    for (const wx of [-8.6, -5.6, 5.6, 8.6]) { at(fr, M.trim, wx, 2.2, fz - 0.03, Math.PI); at(gl, M.glassLit, wx, 2.2, fz - 0.11, Math.PI); at(fr2, M.trim, wx, 6.0, fz - 0.03, Math.PI); at(gl2, rnd() < 0.4 ? M.glassLit : M.glassDark, wx, 6.0, fz - 0.11, Math.PI);
      at(wreath, M.green, wx, 2.3, fz - 0.2); at(bow, M.red, wx, 1.95, fz - 0.24); }
    for (const wx of [-2.4, 2.4]) { at(new THREE.BoxGeometry(1.5, 2.6, 0.14), M.trim, wx, 2.0, fz - 0.48, Math.PI); at(new THREE.PlaneGeometry(1.2, 2.3), M.glassLit, wx, 2.0, fz - 0.56, Math.PI); at(new THREE.CylinderGeometry(0.75, 0.75, 0.14, 16, 1, false, 0, Math.PI), M.trim, wx, 3.3, fz - 0.48, 0); }
    at(new THREE.BoxGeometry(2.4, 3.6, 0.3), M.trim, 0, 1.8, fz - 0.55); at(new THREE.PlaneGeometry(1.5, 2.6), M.black, 0, 1.4, fz - 0.71, Math.PI); at(wreath, M.green, 0, 1.9, fz - 0.78); at(bow, M.red, 0, 1.5, fz - 0.82);
    { const sh = new THREE.Shape(); sh.moveTo(-1.4, 0); sh.lineTo(0, 0.7); sh.lineTo(1.4, 0); sh.lineTo(-1.4, 0); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.4, bevelEnabled: false }); g.translate(x, y + 3.6, z + fz - 0.8); B.add(g, M.trim, null); }
    at(new THREE.BoxGeometry(1.4, 1.9, 0.14), M.trim, 0, 6.0, fz - 0.48, Math.PI); at(new THREE.PlaneGeometry(1.1, 1.6), M.glassLit, 0, 6.0, fz - 0.56, Math.PI); at(wreath, M.green, 0, 6.1, fz - 0.62);
    // sandstone steps, iron rail, entrance lanterns
    for (let i = 0; i < 4; i++) bx(-2.6 - i * 0.3, -0.2, fz - 1.0 - i * 0.35, 2.6 + i * 0.3, 0.6 - i * 0.15, fz - 0.6 - i * 0.35, M.sand);
    for (const lx of [-3.4, 3.4]) { at(new THREE.CylinderGeometry(0.06, 0.08, 2.8, 8), M.black, lx, 1.4, fz - 2.4); at(new THREE.BoxGeometry(0.3, 0.45, 0.3), M.lamp, lx, 3.0, fz - 2.4); this.lampsExtra = (this.lampsExtra || []).concat([{ pos: new THREE.Vector3(x + lx, y + 3.0, z + fz - 2.4), color: 0xffcf8a, i: 14, d: 14 }]); }
    for (const fx of [-7, 7]) { const sp = new THREE.SpotLight(0xffe2b8, 38, 30, 0.7, 0.6, 1.4); sp.position.set(x + fx, y + 0.3, z + fz - 6); sp.target.position.set(x + fx * 0.6, y + 7, z + fz); S.add(sp); S.add(sp.target); }
    // hyphens (1.5 storey) and wings, dormers
    for (const sx of [-1, 1]) { const hx0 = sx * W / 2, hx1 = sx * (W / 2 + 9); bx(Math.min(hx0, hx1), -2, -D / 2 + 2, Math.max(hx0, hx1), 4.4, D / 2 - 2, M.brick, 1.4); bx(Math.min(hx0, hx1), 4.4, -D / 2 + 1.7, Math.max(hx0, hx1), 4.7, D / 2 - 1.7, M.trim);
      { const sh = new THREE.Shape(); sh.moveTo(-D / 2 + 1.7, 0); sh.lineTo(0, 3.4); sh.lineTo(D / 2 - 1.7, 0); sh.lineTo(-D / 2 + 1.7, 0); const g = new THREE.ExtrudeGeometry(sh, { depth: 9, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(x + Math.min(hx0, hx1), y + 4.7, z); B.add(g, M.slate, null); }
      for (const k of [0, 1, 2]) { const wx = sx * (W / 2 + 1.8 + k * 2.7); at(fr, M.trim, wx, 2.0, -D / 2 + 1.97, Math.PI); at(gl, rnd() < 0.5 ? M.glassLit : M.glassDark, wx, 2.0, -D / 2 + 1.89, Math.PI); at(wreath, M.green, wx, 2.1, -D / 2 + 1.8); }
      for (const k of [0, 1]) { const wx = sx * (W / 2 + 3 + k * 3); bx(wx - 0.7, 4.5, -D / 2 + 2.6, wx + 0.7, 6.2, -D / 2 + 3.4, M.trim); at(new THREE.PlaneGeometry(0.8, 1.1), M.glassDark, wx, 5.4, -D / 2 + 2.58, Math.PI); }
      const wx0 = sx * (W / 2 + 9), wx1 = sx * (W / 2 + 19); bx(Math.min(wx0, wx1), -2, -D / 2 - 1, Math.max(wx0, wx1), 4.6, D / 2 + 1, M.brick, 1.4); bx(Math.min(wx0, wx1) - 0.2, 4.6, -D / 2 - 1.2, Math.max(wx0, wx1) + 0.2, 4.95, D / 2 + 1.2, M.trim);
      { const sh = new THREE.Shape(); sh.moveTo(-D / 2 - 1.3, 0); sh.lineTo(0, 4.4); sh.lineTo(D / 2 + 1.3, 0); sh.lineTo(-D / 2 - 1.3, 0); const g = new THREE.ExtrudeGeometry(sh, { depth: 10.4, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(x + Math.min(wx0, wx1) - 0.2, y + 4.95, z); B.add(g, M.slate, null); }
      bx(sx * (W / 2 + 14) - 0.8, 4.6, -1, sx * (W / 2 + 14) + 0.8, 11, 1, M.brick, 1.4);
      for (const k of [0, 1, 2]) { const wx = sx * (W / 2 + 10.8 + k * 3); at(fr, M.trim, wx, 2.0, -D / 2 - 1.03, Math.PI); at(gl, rnd() < 0.5 ? M.glassLit : M.glassDark, wx, 2.0, -D / 2 - 1.11, Math.PI); } }
    // the two-storey portico (NRHP: "the great west facade is the first view ... when he drives out of the woodlands"): four columns with
    // acanthus capitals on a low sandstone porch, full entablature, pediment. Column count / spacing estimated from public photos.
    { const pz = fz - 3.3; bx(-4.4, -0.2, pz - 0.6, 4.4, 0.45, fz, M.sand); const shaft = new THREE.CylinderGeometry(0.34, 0.4, 7.2, 20), cap = new THREE.CylinderGeometry(0.56, 0.36, 0.75, 20), base = new THREE.CylinderGeometry(0.48, 0.5, 0.35, 20);
      for (const cx of [-3.3, -1.1, 1.1, 3.3]) { at(base, M.trim, cx, 0.62, pz); at(shaft, M.trim, cx, 4.35, pz); at(cap, M.trim, cx, 8.33, pz); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; at(new THREE.BoxGeometry(0.16, 0.42, 0.1), M.trim, cx + Math.cos(a) * 0.46, 8.2, pz + Math.sin(a) * 0.46, -a + Math.PI / 2); } }
      bx(-4.0, 8.7, pz - 0.55, 4.0, 9.5, fz - 0.4, M.trim); bx(-4.15, 9.5, pz - 0.7, 4.15, 9.7, fz - 0.4, M.trim);
      { const sh = new THREE.Shape(); sh.moveTo(-4.15, 0); sh.lineTo(0, 2.1); sh.lineTo(4.15, 0); sh.lineTo(-4.15, 0); const g = new THREE.ExtrudeGeometry(sh, { depth: fz - 0.4 - (pz - 0.7), bevelEnabled: false }); g.translate(x, y + 9.7, z + pz - 0.7); B.add(g, M.trim, null); }
      bx(-3.6, 0.45, fz - 0.62, 3.6, 8.7, fz - 0.47, M.trim); /* the plastered, painted wall behind the porch (NRHP) */ }
    // Palladian window over the entrance, on the stair landing (NRHP)
    { at(new THREE.BoxGeometry(1.5, 2.2, 0.14), M.trim, 0, 6.1, fz - 0.7); at(new THREE.PlaneGeometry(1.2, 1.9), M.glassLit, 0, 6.1, fz - 0.78, Math.PI); for (const sx of [-1.25, 1.25]) { at(new THREE.BoxGeometry(0.7, 1.7, 0.14), M.trim, sx, 5.85, fz - 0.7); at(new THREE.PlaneGeometry(0.5, 1.45), M.glassLit, sx, 5.85, fz - 0.78, Math.PI); } }
    // the DuBose children's playhouse on the lawn inside the curved drive (survey + NRHP: built on the old Barbee house foundations): small white frame cottage
    { const px = 0, pz = fz - 20; bx(px - 2.2, -0.3, pz - 1.6, px + 2.2, 0.35, pz + 1.6, M.sand); bx(px - 1.8, 0.35, pz - 1.3, px + 1.8, 2.6, pz + 1.3, M.trim);
      { const sh = new THREE.Shape(); sh.moveTo(-1.6, 0); sh.lineTo(0, 1.3); sh.lineTo(1.6, 0); sh.lineTo(-1.6, 0); const g = new THREE.ExtrudeGeometry(sh, { depth: 4.0, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(x + px - 2.0, y + 2.6, z + pz); B.add(g, M.slate, null); }
      at(new THREE.PlaneGeometry(0.7, 1.6), M.black, px, 1.15, pz - 1.31, Math.PI); for (const wx of [-1.1, 1.1]) at(new THREE.PlaneGeometry(0.6, 0.8), M.glassDark, px + wx, 1.6, pz - 1.31, Math.PI); }
    // the entrance court: Chapel Hill clay + gravel rectangle, lawn in the middle, boxwood rows
    bx(-22, -0.15, -34, 22, 0.02, fz - 1, M.gravel, 3); bx(-12, -0.1, -28, 12, 0.06, -12, M.grass, 3);
    B.flush({ name: 'dubose' });
  }
  dock() { // McLean service side, lower level: brick wall with two roll-ups, man door, canopy, sodium wall pack, dumpsters. Local frame: wall face at z=0 facing +z.
    const { M } = this, S = this.scene, B = new Batch(S), grp = new THREE.Group(); const gx = DK.x, gz = DK.z, y = H(gx + Math.sin(DK.rot) * 6, gz + Math.cos(DK.rot) * 6); grp.position.set(gx, y, gz); grp.rotation.y = DK.rot; S.add(grp); grp.updateMatrixWorld(true);
    const std2 = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 });
    const bx = (a, b, c, d, e, f, mat, uvs = 0) => { const g = new THREE.BoxGeometry(d - a, e - b, f - c); g.translate((a + d) / 2, (b + e) / 2, (c + f) / 2);
      if (uvs) { const tmp = new THREE.Mesh(g); planarUV(tmp, (p, q, r, ax) => ax === 'x' ? [r / uvs, q / uvs] : ax === 'y' ? [p / uvs, r / uvs] : [p / uvs, q / uvs]); } B.add(g, mat, grp.matrixWorld); };
    const W = (x, yy, z) => grp.localToWorld(new THREE.Vector3(x, yy, z));
    bx(-30, -1, -16, 30, 13, 0, M.brick, 1.6); bx(-30.3, 13, -16.3, 30.3, 13.4, 0.3, M.trim); bx(-11, 0, 0, 11, 1.25, 4, M.concrete, 2); bx(-12, 4.8, 0, 12, 5.1, 5.5, M.black);
    for (const dx of [-5, 5]) bx(dx - 2, 1.25, -0.05, dx + 2, 4.4, 0.02, M.dockDoor);
    bx(-0.55, 1.25, -0.05, 0.55, 3.4, 0.03, M.black); bx(-14, 0, 2.5, -10, 1.7, 4.5, std2(0x2c4a34)); bx(14, 0, 2, 17, 1.4, 4, std2(0x2c4a34));
    for (const k of [-1, 1]) for (let i = 0; i < 6; i++) bx(k * (4 + i * 4) - 0.6, 7.5, -0.05, k * (4 + i * 4) + 0.6, 9.2, 0.03, i % 3 ? M.glassDark : M.glassLit);
    bx(1.2, 3.2, 0.02, 2.0, 3.6, 0.3, M.sodium); bx(-0.5, 4.5, 2.3, 0.5, 4.75, 2.7, M.led);
    this.lampsExtra = (this.lampsExtra || []).concat([{ pos: W(1.6, 3.4, 0.8), color: 0xffa040, i: 34, d: 20 }, { pos: W(0, 4.6, 2.5), color: 0xdfe8ff, i: 22, d: 16 }]);
    // Clint, waiting at the edge of the dock (a silhouette at this range; the dock scene is the real hand-off)
    bx(2.4, 1.25, 2.6, 2.9, 2.2, 3.0, std2(0x1d2633)); bx(2.35, 2.2, 2.55, 2.95, 2.95, 3.05, std2(0x3a3f2a)); bx(2.5, 2.95, 2.65, 2.8, 3.25, 2.95, std2(0x8a6a58));
    // CC0 fixtures: flood lights high on the brick, caged wall lamps beside the roll-ups, a worn rack on the platform (back of house)
    if (this.MD) { const pm = (id, x, yy, z, o) => { const p = W(x, yy, z); placeModel(this.MD, id, { x: p.x, y: p.y, z: p.z, rotY: DK.rot, scene: S, noShadow: true, ...o }); };
      for (const k of [-1, 1]) { pm('flood_lights', k * 16, 10.4, 0, { h: 0.7, wall: true, glow: { glass: M.led } }); pm('industrial_wall_lamp', k * 8.4, 3.2, 0, { h: 0.7, wall: true, glow: { glass: M.lamp } }); }
      pm('worn_metal_rack', 9.2, 1.25, 0.15, { h: 1.9, wall: true }); }
    B.flush({ name: 'dock' }); S.remove(grp); }
  // Meadowmont Lane: divided boulevard, grass median, bike lanes, tall LED street lights; hedge row + the low dark-blue entrance sign at the turn
  meadowmont() { const { M } = this, B = new Batch(this.scene), box = (x0, y0, z0, x1, y1, z1, mat, uvs = 0) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      if (uvs) { const tmp = new THREE.Mesh(g); planarUV(tmp, (x, y, z, ax) => ax === 'y' ? [x / uvs, z / uvs] : ax === 'x' ? [z / uvs, y / uvs] : [x / uvs, y / uvs]); } B.add(g, mat, null); };
    box(-14, -0.1, -160, -4.8, 0.035, -4, M.asphalt, 4); box(-14, -0.1, 12, -4.8, 0.035, 220, M.asphalt, 4); // northbound carriageway (the car's own lane is the route ribbon)
    box(-34, -0.1, -160, -24, 0.035, 220, M.asphalt, 4); // southbound
    for (const x of [-24.2, -14.2]) box(x, -0.1, -160, x + 0.25, 0.16, 220, M.concrete); // median curbs
    for (const [x, z0, z1] of [[-6.6, 12, 220], [-6.6, -160, -4], [-32.2, -160, 220]]) box(x, 0.036, z0, x + 0.15, 0.04, z1, M.trim); // bike-lane lines
    for (let z = -150; z < 215; z += 9) { box(-9.7, 0.036, z, -9.55, 0.04, z + 3, M.trim); box(-29.4, 0.036, z, -29.25, 0.04, z + 3, M.trim); } // lane dashes
    box(-3.6, 0, 12, -2.2, 1.3, 200, M.box); box(-3.6, 0, -160, -2.2, 1.3, -10, M.box); // hedge row
    const pole = new THREE.CylinderGeometry(0.12, 0.18, 9.5, 8), arm = new THREE.BoxGeometry(2.6, 0.12, 0.12), head = new THREE.BoxGeometry(0.9, 0.16, 0.45);
    for (let z = -140; z < 215; z += 38) { const put = (g, m, x, y, zz) => { const mm = new THREE.Matrix4().makeTranslation(x, y, zz); B.add(g.clone(), m, mm); };
      put(pole, M.black, -19, 4.75, z); for (const sx of [-1, 1]) { put(arm, M.black, -19 + sx * 1.3, 9.4, z); put(head, M.led, -19 + sx * 2.5, 9.3, z); this.lampsExtra = (this.lampsExtra || []).concat([{ pos: new THREE.Vector3(-19 + sx * 2.6, 9.1, z), color: 0xe8eeff, i: 70, d: 34 }]); } }
    // the low dark-blue entrance sign on the right at the turn (lettering original, small spotlight)
    { const sg = new THREE.Group(); sg.position.set(15, 0, 8.5); sg.rotation.y = -0.25; this.scene.add(sg); sg.updateMatrixWorld(true); const bb = (x0, y0, z0, x1, y1, z1, m) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); B.add(g, m, sg.matrixWorld); };
      bb(-2.2, 0, -0.25, 2.2, 0.35, 0.25, M.brickDark); bb(-1.9, 0.35, -0.15, 1.9, 1.25, 0.15, M.navySign);
      const tex = canvasTex(512, 128, (g, w, h) => { g.fillStyle = '#1a2a48'; g.fillRect(0, 0, w, h); g.fillStyle = '#e9e4d6'; g.font = '600 46px Georgia, serif'; g.textAlign = 'center'; g.fillText('THE RIZZO CENTER', w / 2, 62); g.font = '24px Georgia, serif'; g.fillText('UNC KENAN-FLAGLER', w / 2, 100); });
      const face = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.85), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 })); face.position.set(0, 0.8, -0.16); face.rotation.y = Math.PI; sg.add(face);
      sg.remove(face); face.applyMatrix4(sg.matrixWorld); this.scene.add(face); this.scene.remove(sg);
      this.lampsExtra = (this.lampsExtra || []).concat([{ pos: new THREE.Vector3(14.3, 0.4, 6.2), color: 0xfff0d8, i: 10, d: 7 }]); }
    B.flush({ name: 'meadowmont' }); }
  pool(cx, cz) { const { M } = this, B = new Batch(this.scene), y = H(cx, cz); const box = (x0, y0, z0, x1, y1, z1, mat) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate(cx + (x0 + x1) / 2, y + (y0 + y1) / 2, cz + (z0 + z1) / 2); B.add(g, mat, null); };
    box(-16, -0.1, -10, 16, 0.12, 10, M.concrete); box(-12, 0.12, -4, 12, 0.13, 4, M.poolWater); // closed for winter but lit
    box(17, 0, -4, 25, 3.4, 4, M.brick); { const g = new THREE.ConeGeometry(6.2, 2.4, 4); g.rotateY(Math.PI / 4); g.translate(cx + 21, y + 4.6, cz); B.add(g, M.slate, null); } // pool house
    this.lampsExtra = (this.lampsExtra || []).concat([{ pos: new THREE.Vector3(cx, y + 0.6, cz), color: 0x6fd8ee, i: 12, d: 16 }]); B.flush({ name: 'pool' }); }
  gardenHouse(cx, cz) { const { M } = this, B = new Batch(this.scene), y = H(cx, cz); const box = (x0, y0, z0, x1, y1, z1, mat) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate(cx + (x0 + x1) / 2, y + (y0 + y1) / 2, cz + (z0 + z1) / 2); B.add(g, mat, null); };
    box(-4.5, -0.3, -4.5, 4.5, 4.2, 4.5, M.brick); box(-4.8, 4.2, -4.8, 4.8, 4.5, 4.8, M.trim);
    { const g = new THREE.ConeGeometry(7.0, 3.0, 4); g.rotateY(Math.PI / 4); g.translate(cx, y + 6.0, cz); B.add(g, M.slate, null); } // hip roof
    box(-0.8, 7.0, -0.8, 0.8, 8.4, 0.8, M.trim); { const g = new THREE.ConeGeometry(1.2, 1.2, 4); g.rotateY(Math.PI / 4); g.translate(cx, y + 9.0, cz); B.add(g, M.slate, null); } // cupola
    for (const [x, z] of [[-4.52, 0], [4.52, 0], [0, -4.52], [0, 4.52]]) { const along = Math.abs(z) > 1; box(x - (along ? 0.6 : 0.06), 1.0, z - (along ? 0.06 : 0.6), x + (along ? 0.6 : 0.06), 3.0, z + (along ? 0.06 : 0.6), rnd() < 0.5 ? M.glassLit : M.glassDark); }
    // the loop drive round its lawn
    const ring = new THREE.RingGeometry(15, 21, 48); ring.rotateX(-Math.PI / 2); ring.translate(cx, y + 0.05, cz); { const t = new THREE.Mesh(ring); planarUV(t, (a, b, c) => [a / 4, c / 4]); } B.add(ring, M.asphalt, null);
    B.flush({ name: 'garden' }); }
  // captions + head turns from the landmark list (distance-based, so moving a building or the dock keeps them in step)
  _marks() { if (this._mk) return this._mk; const N = 400, L = this.len, out = [];
    for (const m of this.landmarks) { let a = -1, b = -1, best = 1e9, bs = 0; for (let i = 0; i <= N; i++) { const s = i / N * L; if (m.minS && s < m.minS) continue; const c = this.curve.getPointAt(i / N); const d = Math.hypot(c.x - m.x, c.z - m.z); if (d < m.r) { if (a < 0) a = s; b = s; } if (d < best) { best = d; bs = s; } }
      if (a < 0) { a = Math.max(0, bs - 40); b = Math.min(L, bs + 40); } if (m.end) b = L + 1; out.push({ ...m, a, b, bs }); }
    return (this._mk = out); }
  // fake light that costs nothing: additive ground pools under every lamp / wall pack, uplight washes on facades; plus the wall-pack and condenser models
  glows() { const S = this.scene; const grad = (fn) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); fn(g); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
    const radial = grad(g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,0.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
    const wash = grad(g => { const v = g.createLinearGradient(0, 128, 0, 0); v.addColorStop(0, 'rgba(255,255,255,1)'); v.addColorStop(0.5, 'rgba(255,255,255,0.35)'); v.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = v; g.fillRect(0, 0, 128, 128);
      g.globalCompositeOperation = 'destination-in'; const h = g.createLinearGradient(0, 0, 128, 0); h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(0.5, 'rgba(0,0,0,1)'); h.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = h; g.fillRect(0, 0, 128, 128); });
    const add = (geo, map, mats, cols) => { if (!mats.length) return; const m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
      const im = new THREE.InstancedMesh(geo, m, mats.length); mats.forEach((x, i) => { im.setMatrixAt(i, x); im.setColorAt(i, cols[i]); }); im.computeBoundingSphere(); im.renderOrder = 2; S.add(im); };
    const disc = new THREE.PlaneGeometry(2, 2); disc.rotateX(-Math.PI / 2); const pm = [], pc = [];
    for (const [x, z, r, col, k] of this.pools) { pm.push(new THREE.Matrix4().compose(new THREE.Vector3(x, H(x, z) + 0.08, z), new THREE.Quaternion(), new THREE.Vector3(r, 1, r))); pc.push(new THREE.Color(col).multiplyScalar(k)); }
    add(disc, radial, pm, pc); add(new THREE.PlaneGeometry(1, 1), wash, this.washes, this.washes.map(() => new THREE.Color(0xffc48a).multiplyScalar(0.42)));
    instanceModel(this.MD, this.MD && this.MD.security_light_lod ? 'security_light_lod' : 'security_light', S, this.packs, { h: 0.5, wall: true, glow: { glass: this.M.lamp } }); instanceModel(this.MD, 'exterior_aircon_unit_lod', S, this.condensers, { h: 1.0 });
    this.glowStats = { pools: this.pools.length, washes: this.washes.length, packs: this.packs.length, condensers: this.condensers.length }; }
  lot(cx, cz, w, d, rot) { const { M } = this, B = new Batch(this.scene); const y = H(cx, cz); const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rot, 0));
    const put = (geo, mat, x, py, z, ry = 0) => { const p = new THREE.Vector3(x, 0, z).applyQuaternion(q); const m = new THREE.Matrix4().compose(new THREE.Vector3(cx + p.x, y + py, cz + p.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rot + ry, 0)), new THREE.Vector3(1, 1, 1)); B.add(geo, mat, m); };
    const pad = new THREE.BoxGeometry(w, 0.1, d); { const tmp = new THREE.Mesh(pad); planarUV(tmp, (a, b, c) => [a / 4, c / 4]); } put(pad, M.asphalt, 0, 0.02, 0);
    const body = new THREE.BoxGeometry(1.8, 0.75, 4.5), cab = new THREE.BoxGeometry(1.6, 0.6, 2.4), tire = new THREE.CylinderGeometry(0.34, 0.34, 0.25, 12); tire.rotateZ(Math.PI / 2);
    for (let r = 0; r < 2; r++) for (let i = 0; i < Math.floor(w / 3); i++) { if (rnd() < 0.45) continue; const x = -w / 2 + 1.5 + i * 3, z = (r ? 1 : -1) * (d / 2 - 3.2); const mat = [M.car, M.carW, M.carR][Math.floor(rnd() * 3)];
      put(body, mat, x, 0.75, z, Math.PI / 2 * 0); put(cab, M.glassDark, x, 1.35, z + 0.2); for (const dz of [-1.4, 1.4]) for (const dx of [-0.85, 0.85]) put(tire, M.tire, x + dx, 0.34, z + dz); }
    for (const [x, z] of [[-w / 2 + 1, -d / 4], [w / 2 - 1, -d / 4], [-w / 2 + 1, d / 4], [w / 2 - 1, d / 4]]) { put(new THREE.CylinderGeometry(0.1, 0.14, 7.5, 8), M.black, x, 3.75, z); put(new THREE.BoxGeometry(0.9, 0.18, 0.4), M.sodium, x, 7.5, z);
      const p = new THREE.Vector3(x, 0, z).applyQuaternion(q); this.lampsExtra = (this.lampsExtra || []).concat([{ pos: new THREE.Vector3(cx + p.x, y + 7.3, cz + p.z), color: 0xffc890, i: 60, d: 30 }]); this.pools.push([cx + p.x * 0.85, cz + p.z * 0.85, 15, 0xffbf80, 0.55]); } /* warm lot lights */
    B.flush({ name: 'lot' }); }
  dash() { const car = this.car, m = (c, r = 0.6, e) => new THREE.MeshStandardMaterial({ color: c, roughness: r, emissive: e || 0x000000 });
    const dark = m(0x0b0c0e, 0.8), mid = m(0x16181b, 0.5); const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); car.add(o); return o; };
    add(new THREE.BoxGeometry(2.2, 0.32, 0.9), dark, 0.25, -0.8, -0.95, -0.12); // dash top
    add(new THREE.BoxGeometry(2.4, 0.05, 1.6), mid, 0.25, -0.98, -2.1, 0.05); // hood seen through the glass
    const wheel = add(new THREE.TorusGeometry(0.19, 0.022, 8, 28), dark, -0.36, -0.62, -0.6, -0.35); add(new THREE.CylinderGeometry(0.04, 0.05, 0.25, 8), dark, -0.36, -0.58, -0.7, 1.2);
    add(new THREE.PlaneGeometry(0.34, 0.1), new THREE.MeshBasicMaterial({ color: 0x223a5a }), -0.36, -0.63, -0.82, -0.5); // cluster glow
    add(new THREE.BoxGeometry(0.08, 1.2, 0.08), dark, -0.82, -0.05, -0.95, 0.5, 0, 0.35); add(new THREE.BoxGeometry(0.08, 1.2, 0.08), dark, 1.32, -0.05, -0.95, 0.5, 0, -0.35); // A-pillars
    add(new THREE.BoxGeometry(2.6, 0.16, 0.3), dark, 0.25, 0.42, -0.75); add(new THREE.BoxGeometry(0.22, 0.06, 0.03), dark, 0.18, 0.33, -0.7); // roof edge, mirror
    this.wheel = wheel; }
  // ---- run ----
  start(onDone) { this.build(); this.onDone = onDone; this.active = true; this.t = 0; this.s = 0; this.v = 0; this.cap = -1; this.update(0); this.g.hud.cap && this.g.hud.cap(''); }
  finish() { if (!this.active) return; this.active = false; const el = document.getElementById('drivecap'); if (el) el.style.opacity = 0; if (this.snd) this.snd.stop(); this.onDone && this.onDone(); }
  skip() { if (this.active && this.t > 1.0) this.finish(); }
  // camera at arc length s (metres): drivers seat 1.2 m up, 0.4 m left of the centreline, looking ahead along the road
  place(s) { const L = this.len, u = THREE.MathUtils.clamp(s / L, 0, 1), c = this.curve.getPointAt(u), t = this.curve.getTangentAt(u), n = new THREE.Vector3(-t.z, 0, t.x).normalize();
    const ua = THREE.MathUtils.clamp((s + 14) / L, 0, 1), a = this.curve.getPointAt(ua); const cam = this.camera; cam.position.copy(c).addScaledVector(n, 1.75); cam.position.y = H(cam.position.x, cam.position.z) + 1.25;
    const look = a.clone().addScaledVector(n, 1.75); look.y = H(look.x, look.z) + 1.0; const yaw = Math.atan2(-(look.x - cam.position.x), -(look.z - cam.position.z)); const pitch = Math.atan2(look.y - cam.position.y, Math.hypot(look.x - cam.position.x, look.z - cam.position.z));
    let glance = 0; for (const [s0, s1, k] of this.glances()) glance += k * Math.sin(Math.PI * THREE.MathUtils.clamp((s - s0) / (s1 - s0), 0, 1)) ** 2;
    cam.rotation.set(pitch * 0.6 + Math.sin(s * 0.9) * 0.002, yaw + glance, 0); if (this.wheel) this.wheel.rotation.z = THREE.MathUtils.clamp((yaw - (this._py ?? yaw)) * 40, -0.6, 0.6); this._py = yaw; }
  glances() { if (this._gl) return this._gl; const out = []; for (const m of this._marks()) { if (m.end) continue; const u = THREE.MathUtils.clamp(m.bs / this.len, 0, 1), c = this.curve.getPointAt(u), t = this.curve.getTangentAt(u);
      const dx = m.x - c.x, dz = m.z - c.z, side = t.x * dz - t.z * dx; /* >0: landmark on the right */ const k = THREE.MathUtils.clamp(Math.atan2(Math.abs(side), t.x * dx + t.z * dz) * 0.55, 0.2, 0.75);
      out.push([m.bs - 45, m.bs + 25, side > 0 ? -k : k]); } return (this._gl = out); }
  captions() { if (this._cp) return this._cp; const L = this.len; return (this._cp = [[0, 70, 'Meadowmont Lane · 10:55 PM'], [75, 230, 'DuBose Home Lane']].concat(this._marks().map(m => [m.a, m.end ? m.b : Math.min(m.b, m.a + 110), m.name]))); }
  update(dt) {
    if (!this.active) return; dt *= this.speedMul; this.t += dt; const L = this.len; const remain = L - this.s;
    const target = remain < 40 ? Math.max(0.0, DUR_CRUISE * (remain / 40)) : (this.s < 20 ? 6 + this.s * 0.3 : DUR_CRUISE); this.v += (target - this.v) * Math.min(1, dt * 1.5); if (remain < 40) this.v = Math.min(this.v, target + 0.6);
    this.s = Math.min(L, this.s + this.v * dt); this.place(this.s);
    // nearest lamps get the real lights
    const p = this.camera.position, all = this._allLamps || (this._allLamps = this.lamps.concat(this.lampsExtra || [], this.extraLights || []));
    if (this.trees && this.trees.cull) this.trees.cull(p, this.treeCullD);
    const near = all.map(l => [l, l.pos.distanceToSquared(p)]).sort((a, b) => a[1] - b[1]); this.pool.forEach((l, i) => { const c = near[i]; if (c && c[1] < 90 * 90) { l.position.copy(c[0].pos); l.color.setHex(c[0].color); l.intensity = c[0].i; l.distance = c[0].d; } else l.intensity = 0; });
    const el = document.getElementById('drivecap'); if (el) { let txt = '', k = 0; for (const [a, b, s] of this.captions()) if (this.s >= a && this.s <= b) { txt = s; k = Math.min(1, (this.s - a) / 6, (b - this.s) / 6); } if (el.textContent !== txt && txt) el.textContent = txt; el.style.opacity = txt ? Math.max(0, k).toFixed(2) : 0; }
    if (this.snd) this.snd.set(this.v);
    if (this.s >= L - 0.05 && this.v < 0.4) { this._hold = (this._hold || 0) + dt; if (this._hold > 1.2) this.finish(); }
  }
  preview(u) { this.build(); this.active = true; this.s = u * this.len; this.v = DUR_CRUISE; this.t = 2; this.update(0.0001); this.active = false; }
}
