// Resort pass: the guest side of the building reads as a clean, well-kept historic resort / conference center at night.
// Same low-res, nearest-filtered, hand-made-in-code texture style as the gfx passes, but crisp: polished wood, clean patterned carpet,
// fresh plaster and wallpaper, white wainscot, brass. No stains, rings, missing tiles or grime on the guest side; back-of-house stays worn.
// Everything here is ORIGINAL and generated in code. Own seeded RNG so the other passes keep their exact look.
import * as THREE from 'three';
import { Batch } from './gfx.js';

let seed = 52711;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const R = (a, b) => a + (b - a) * rnd();
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, { repeat = true } = {}) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.magFilter = THREE.NearestFilter; return t; }
function noise(g, w, h, amt) { const d = g.getImageData(0, 0, w, h); for (let i = 0; i < d.data.length; i += 4) { const n = (rnd() - 0.5) * amt; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; } g.putImageData(d, 0, 0); }

// guest-facing regions (everything else is back-of-house: dock, shop, service corridor, boiler room, lot)
export const BACK = new Set(['dock', 'office', 'corridor', 'boiler', 'lot']);
export const isGuest = reg => !!reg && !BACK.has(reg);

// re-bake an existing tileable texture clean: k x k macro, gentle per-tile tone so it doesn't look printed, fine noise. No grime.
export function clean(src, o = {}) {
  const img = src.image; const [kx, ky] = o.k || [2, 2]; const tw = img.width, th = img.height; const [c, g] = canvas(tw * kx, th * ky);
  for (let j = 0; j < ky; j++) for (let i = 0; i < kx; i++) { g.drawImage(img, i * tw, j * th); if (o.tone) { const v = R(-1, 1) * o.tone; g.fillStyle = v > 0 ? `rgba(255,248,232,${v * 0.2})` : `rgba(20,14,8,${-v * 0.25})`; g.fillRect(i * tw, j * th, tw, th); } }
  if (o.lift) { g.fillStyle = o.lift; g.fillRect(0, 0, c.width, c.height); }
  if (o.sheen) for (let n = 0; n < o.sheen * kx * ky; n++) { const x = R(0, c.width), y = R(0, c.height); const gr = g.createRadialGradient(x, y, 0, x, y, R(10, 26)); gr.addColorStop(0, 'rgba(255,240,215,0.07)'); gr.addColorStop(1, 'rgba(255,240,215,0)'); g.fillStyle = gr; g.fillRect(x - 30, y - 30, 60, 60); }
  noise(g, c.width, c.height, o.noise ?? 6); const t = tex(c, { repeat: src.wrapS === THREE.RepeatWrapping }); t.userData.src = src; return t;
}

export function makeResort(T) {
  const G = {};
  // fresh painted plaster (ceilings): near white, the faintest trowel texture
  { const [c, g] = canvas(64, 64); g.fillStyle = '#ebe7dc'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '255,255,250' : '200,192,175'},0.12)`; g.fillRect(R(0, 64), R(0, 64), R(3, 12), R(1, 3)); } noise(g, 64, 64, 5); G.plaster = tex(c); }
  // satin enamel trim / casings / mantels
  { const [c, g] = canvas(32, 32); g.fillStyle = '#f1ede3'; g.fillRect(0, 0, 32, 32); noise(g, 32, 32, 4); G.paint = tex(c); }
  // warm cream wall paint (eggshell, faint roller texture)
  { const [c, g] = canvas(64, 64); g.fillStyle = '#d8ccb2'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '255,250,238' : '150,138,112'},0.07)`; g.fillRect(R(0, 64), 0, R(2, 6), 64); } noise(g, 64, 64, 5); G.cream = tex(c); }
  // damask wallpaper, crisp: gold-cream ground, a tone-on-tone motif with a fine gold outline
  { const S = 64; const [c, g] = canvas(S, S); g.fillStyle = '#dccca2'; g.fillRect(0, 0, S, S);
    const motif = (cx, cy) => { g.fillStyle = '#c9b585'; g.beginPath(); g.ellipse(cx, cy, 5, 9, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(cx - 6, cy + 2, 3, 5, -0.6, 0, 7); g.fill(); g.beginPath(); g.ellipse(cx + 6, cy + 2, 3, 5, 0.6, 0, 7); g.fill(); g.fillRect(cx - 1, cy - 13, 2, 4);
      g.strokeStyle = 'rgba(160,128,62,0.55)'; g.lineWidth = 1; g.beginPath(); g.ellipse(cx, cy, 5, 9, 0, 0, 7); g.stroke(); };
    for (const [x, y] of [[16, 16], [48, 48], [48, -16], [16, 80], [-16, 48], [80, 16]]) motif(x, y); noise(g, S, S, 5); G.damask = tex(c); }
  // guest-room carpet: deep navy field, small gold-and-cream diamond trellis (2 m tile)
  { const S = 64; const [c, g] = canvas(S, S); g.fillStyle = '#26304a'; g.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 16) for (let x = 0; x < S; x += 16) { const ox = (y / 16) % 2 ? 8 : 0; g.strokeStyle = 'rgba(176,146,84,0.75)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + ox, y); g.lineTo(x + ox + 8, y + 8); g.lineTo(x + ox, y + 16); g.lineTo(x + ox - 8, y + 8); g.closePath(); g.stroke();
      g.fillStyle = '#e2d6b4'; g.fillRect(x + ox - 1, y + 7, 2, 2); }
    noise(g, S, S, 8); G.carpetRoom = tex(c); }
  // ---- McLean hall: one 40 x 3 m runner (3 cm texels): rich burgundy field, a cream-and-gold medallion lattice, navy border, crisp ----
  { const W = 1280, H = 96; const [c, g] = canvas(W, H); g.fillStyle = '#5a1e24'; g.fillRect(0, 0, W, H);
    const p = 24;
    for (let x = 0; x < W + p; x += p) for (const y of [24, 48, 72]) { const ox = (y / 24) % 2 ? p / 2 : 0, cx = x + ox; g.strokeStyle = 'rgba(196,160,92,0.7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(cx, y - 11); g.lineTo(cx + 11, y); g.lineTo(cx, y + 11); g.lineTo(cx - 11, y); g.closePath(); g.stroke();
      g.fillStyle = 'rgba(30,40,70,0.9)'; g.beginPath(); g.arc(cx, y, 4, 0, 7); g.fill(); g.fillStyle = '#d9c9a0'; g.fillRect(cx - 1, y - 1, 2, 2); }
    g.fillStyle = '#1e2a46'; g.fillRect(0, 0, W, 9); g.fillRect(0, H - 9, W, 9); g.fillStyle = '#b8955a'; g.fillRect(0, 9, W, 2); g.fillRect(0, H - 11, W, 2);
    for (let x = 0; x < W; x += 12) { g.fillStyle = '#b8955a'; g.fillRect(x + 4, 3, 4, 2); g.fillRect(x + 4, H - 5, 4, 2); }
    noise(g, W, H, 8); G.hallCarpet = tex(c, { repeat: false }); }
  // McLean ceiling: smooth painted gypsum, 40 x 3 m, a soft shadow line at the crown
  { const W = 400, H = 30; const [c, g] = canvas(W, H); g.fillStyle = '#e6e1d6'; g.fillRect(0, 0, W, H); for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '255,255,250' : '190,182,165'},0.1)`; g.fillRect(R(0, W), R(0, H), R(2, 8), 1); }
    for (const [y0, y1] of [[0, 3], [H, H - 3]]) { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, 'rgba(120,108,90,0.25)'); gr.addColorStop(1, 'rgba(120,108,90,0)'); g.fillStyle = gr; g.fillRect(0, Math.min(y0, y1), W, 3); }
    noise(g, W, H, 4); G.hallCeil = tex(c, { repeat: false }); }
  // McLean wall above the chair rail: 9.6 m x 1.8 m wallpaper, soft sage ground with a fine cream-and-gold pinstripe every 15 cm
  { const W = 768, H = 144, s = W / 9.6; const [c, g] = canvas(W, H); g.fillStyle = '#b9bea2'; g.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 0.15 * s) { g.fillStyle = 'rgba(236,228,200,0.55)'; g.fillRect(x | 0, 0, 2, H); g.fillStyle = 'rgba(170,140,80,0.45)'; g.fillRect((x | 0) + 3, 0, 1, H); }
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '255,252,240' : '120,124,100'},0.05)`; g.fillRect(R(0, W), R(0, H), R(2, 10), R(2, 10)); }
    noise(g, W, H, 5); G.hallWall = tex(c); }
  // McLean wainscot: white raised panels 1.2 m wide, crisp shadow/highlight lines
  { const W = 768, H = 76, s = W / 9.6; const [c, g] = canvas(W, H); g.fillStyle = '#ece7da'; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 8; k++) { const x = k * 1.2 * s; g.fillStyle = 'rgba(120,110,90,0.4)'; g.fillRect(x + 0.12 * s, 0.18 * s, 0.96 * s, 1); g.fillRect(x + 0.12 * s, 0.18 * s, 1, 0.6 * s); g.fillStyle = 'rgba(255,255,250,0.7)'; g.fillRect(x + 0.12 * s, 0.78 * s, 0.96 * s, 1); g.fillRect(x + 1.08 * s, 0.18 * s, 1, 0.6 * s);
      g.fillStyle = 'rgba(120,110,90,0.18)'; g.fillRect(x, 0, 1, H); }
    noise(g, W, H, 4); G.hallWains = tex(c); }
  // clean lay-in ceiling tiles (back-of-house and anywhere else that has them): fresh, square grid, no stains
  { const n = 6, t = 20, W = n * t; const [c, g] = canvas(W, W); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = R(-3, 3); g.fillStyle = `rgb(${222 + v},${218 + v},${206 + v})`; g.fillRect(i * t, j * t, t, t); for (let k = 0; k < 14; k++) { g.fillStyle = 'rgba(150,145,130,0.25)'; g.fillRect(i * t + R(1, t - 1) | 0, j * t + R(1, t - 1) | 0, 1, 1); } }
    for (let i = 0; i <= n; i++) { g.fillStyle = 'rgba(190,186,176,1)'; g.fillRect(i * t - 1, 0, 1, W); g.fillRect(0, i * t - 1, W, 1); } noise(g, W, W, 4); G.ceilTiles = tex(c); }
  // framed art atlas: 4 original little oil paintings (64 x 48 each): a river at dusk, a magnolia, a horse in a field, a harbor
  { const [c, g] = canvas(256, 48);
    const sky = (x0, a, b) => { const gr = g.createLinearGradient(0, 0, 0, 30); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(x0, 0, 64, 30); };
    sky(0, '#3a4a6a', '#d8a870'); g.fillStyle = '#2a3a2a'; g.beginPath(); g.moveTo(0, 30); for (let x = 0; x <= 64; x += 8) g.lineTo(x, 24 + Math.sin(x * 0.2) * 4); g.lineTo(64, 48); g.lineTo(0, 48); g.fill(); g.fillStyle = '#c89a62'; g.fillRect(0, 34, 64, 5); g.fillStyle = '#1e2a1e'; for (let x = 4; x < 64; x += 11) g.fillRect(x, 18, 3, 14);
    g.fillStyle = '#3a2e22'; g.fillRect(64, 0, 64, 48); g.fillStyle = '#4a5a32'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(80 + i * 6, 30 + (i % 2) * 6, 6, 3, i, 0, 7); g.fill(); } g.fillStyle = '#efe6d2'; for (const [x, y] of [[92, 20], [104, 26], [86, 28]]) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.fillStyle = '#e6d8b8'; g.beginPath(); g.arc(x + 1, y + 1, 3, 0, 7); g.fill(); g.fillStyle = '#efe6d2'; }
    sky(128, '#8aa0b8', '#d8d0b0'); g.fillStyle = '#5a7a3a'; g.fillRect(128, 30, 64, 18); g.fillStyle = '#6a8a46'; g.fillRect(128, 30, 64, 3); g.fillStyle = '#5a3a20'; g.fillRect(150, 26, 16, 7); g.fillRect(164, 22, 4, 6); g.fillRect(151, 32, 2, 7); g.fillRect(163, 32, 2, 7); g.fillStyle = '#2a4a2a'; g.beginPath(); g.arc(184, 22, 7, 0, 7); g.fill();
    sky(192, '#2a3450', '#6a6a7a'); g.fillStyle = '#1e2a3a'; g.fillRect(192, 32, 64, 16); g.fillStyle = '#d8c8a0'; for (let x = 196; x < 256; x += 9) g.fillRect(x, 28, 5, 4); g.fillStyle = '#e8dcc0'; g.beginPath(); g.moveTo(222, 30); g.lineTo(230, 14); g.lineTo(230, 30); g.fill(); g.fillStyle = '#3a2a1a'; g.fillRect(218, 30, 16, 3); g.fillStyle = 'rgba(255,230,170,0.6)'; g.fillRect(200, 36, 2, 10);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '255,245,220' : '20,14,8'},0.08)`; g.fillRect(R(0, 256), R(0, 48), 2, 1); } noise(g, 256, 48, 8); G.art = tex(c, { repeat: false }); }
  return G;
}

// ---- dressing: framed art, brass sconce plates, console tables with lamps, potted palms (batched; colliders for the floor pieces) ----
export function dressGuest(scene, W, G, { C }) {
  const B = new Batch(scene), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
  const put = (geo, mat, pos, ry = 0) => B.add(geo, mat, new THREE.Matrix4().compose(new THREE.Vector3(...pos), q.setFromEuler(e.set(0, ry, 0)), one));
  const gilt = new THREE.MeshLambertMaterial({ color: 0xb8913e, emissive: 0x1a1206 }), artMat = new THREE.MeshLambertMaterial({ map: G.art }), brass = new THREE.MeshLambertMaterial({ color: 0xc9a24a, emissive: 0x201606 });
  const wood = new THREE.MeshLambertMaterial({ color: 0x3a1c10 }), pot = new THREE.MeshLambertMaterial({ color: 0x2a3034 }), leaf = new THREE.MeshLambertMaterial({ color: 0x2f5a2c }), leaf2 = new THREE.MeshLambertMaterial({ color: 0x3e6e36 }), shade = new THREE.MeshLambertMaterial({ color: 0xf0e2c0, emissive: 0x6a5430 });
  let nArt = 0, nPlant = 0;
  // a framed picture on a wall: face = direction the picture faces ('n' = +z, 's' = -z, 'e' = -x, 'w' = +x), variant 0..3
  const art = (x, y, z, face, v, w = 0.62, h = 0.47) => { const ry = { n: 0, s: Math.PI, e: -Math.PI / 2, w: Math.PI / 2 }[face];
    const d = { n: [0, 0, 1], s: [0, 0, -1], e: [-1, 0, 0], w: [1, 0, 0] }[face];
    put(new THREE.BoxGeometry(w + 0.1, h + 0.1, 0.04), gilt, [x + d[0] * 0.02, y, z + d[2] * 0.02], ry);
    const pg = new THREE.PlaneGeometry(w, h); const uv = pg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, (v + uv.getX(i)) / 4); put(pg, artMat, [x + d[0] * 0.042, y, z + d[2] * 0.042], ry); nArt++; };
  const plant = (x, z, s = 1) => { if (W.mdl && W.mdl('potted_plant_02', { x, y: 0, z, rotY: x * 7.3, h: 1.05 * s })) { W.colliders.push({ x0: x - 0.3 * s, x1: x + 0.3 * s, z0: z - 0.3 * s, z1: z + 0.3 * s, y0: 0, y1: 1.0 }); nPlant++; return; } put(new THREE.CylinderGeometry(0.2 * s, 0.15 * s, 0.42 * s, 10), pot, [x, 0.21 * s, z]); put(new THREE.CylinderGeometry(0.19 * s, 0.19 * s, 0.03, 10), C(0x2a1c10), [x, 0.42 * s, z]);
    put(new THREE.CylinderGeometry(0.035 * s, 0.05 * s, 0.4 * s, 6), C(0x5a4026), [x, 0.62 * s, z]);
    for (let k = 0; k < 7; k++) { const a = k * (Math.PI * 2 / 7), r = 0.13 * s; put(new THREE.IcosahedronGeometry(0.17 * s, 0), k % 2 ? leaf : leaf2, [x + Math.cos(a) * r, (0.56 + (k % 3) * 0.13) * s, z + Math.sin(a) * r]); }
    put(new THREE.IcosahedronGeometry(0.19 * s, 0), leaf2, [x, 0.92 * s, z]);
    W.colliders.push({ x0: x - 0.25 * s, x1: x + 0.25 * s, z0: z - 0.25 * s, z1: z + 0.25 * s, y0: 0, y1: 1.0 }); nPlant++; };
  const consoleT = (x, z, face, lamp = true) => { const along = face === 'n' || face === 's'; const w = along ? 1.1 : 0.38, dpt = along ? 0.38 : 1.1; const off = { n: 0.2, s: -0.2, e: -0.2, w: 0.2 }[face];
    const cx = along ? x : x + off, cz = along ? z + off : z; const ry = { n: 0, s: Math.PI, e: -Math.PI / 2, w: Math.PI / 2 }[face];
    if (W.mdl && W.mdl('ClassicConsole_01', { x: cx, y: 0, z: cz, rotY: ry, w: 1.35, h: 0.82, d: 0.52 })) { if (lamp) { put(new THREE.CylinderGeometry(0.05, 0.08, 0.32, 8), brass, [cx, 0.98, cz]); put(new THREE.CylinderGeometry(0.1, 0.17, 0.2, 10), shade, [cx, 1.24, cz]); } W.colliders.push({ x0: cx - w / 2, x1: cx + w / 2, z0: cz - dpt / 2, z1: cz + dpt / 2, y0: 0, y1: 0.85 }); return; }
    put(new THREE.BoxGeometry(w, 0.04, dpt), wood, [cx, 0.8, cz]); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) put(new THREE.BoxGeometry(0.04, 0.78, 0.04), wood, [cx + a * (w / 2 - 0.05), 0.39, cz + b * (dpt / 2 - 0.05)]);
    if (lamp) { put(new THREE.CylinderGeometry(0.05, 0.08, 0.32, 8), brass, [cx, 0.98, cz]); put(new THREE.CylinderGeometry(0.1, 0.17, 0.2, 10), shade, [cx, 1.24, cz]); }
    W.colliders.push({ x0: cx - w / 2, x1: cx + w / 2, z0: cz - dpt / 2, z1: cz + dpt / 2, y0: 0, y1: 0.85 }); };
  // McLean hall: one deliberate hanging list. Each piece is centred in a solid wall bay (between door casings, clear of sconces, signs and the cart),
  // all at the same centre height (1.55 m), facing straight into the hall, flat on the wall. North wall faces +z ('n'), south wall faces -z ('s').
  const HY = 1.55, NZ = -32.9, SZ = -30.1;
  const hang = [
    [-4.65, NZ, 'n'], [3.0, NZ, 'n'], [6.7, NZ, 'n'], [9.3, NZ, 'n'], [22.0, NZ, 'n'], [33.0, NZ, 'n'],
    [-3.45, SZ, 's'], [5.65, SZ, 's'], [13.48, SZ, 's'], [18.75, SZ, 's'], [23.0, SZ, 's'], [26.73, SZ, 's'], [30.74, SZ, 's'],
  ];
  hang.forEach(([x, z, f], k) => art(x, HY, z, f, k % 4));
  consoleT(15.6, NZ, 'n'); // console table + brass lamp under the hall wreath (opposite the guest pantry)
  plant(-5.45, -32.5, 1.05); plant(-5.45, -30.5, 1.05);
  // lobby: palms in the corners off the walking lines (west corner by the windows, east corner past the bell cart, beside the desk return)
  plant(-5.45, -29.45, 1.1); plant(7.0, -29.45, 1.1); plant(4.75, -21.6, 1.0);
  return { batched: B.flush({ name: 'resortDress' }).length, art: nArt, plants: nPlant };
}
