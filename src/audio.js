// Fully procedural WebAudio sound design (original; no samples).
export class Sound {
  constructor() { this.ctx = null; this.loops = []; }
  init() {
    if (this.ctx) { this.ctx.resume(); return; }
    const C = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.master = C.createGain(); this.master.gain.value = 0.9;
    const comp = C.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    // muffle: a master lowpass the story closes down in the cold sewing room
    this.muf = C.createBiquadFilter(); this.muf.type = 'lowpass'; this.muf.frequency.value = 20000; this.muf.Q.value = 0.5;
    this.master.connect(this.muf); this.muf.connect(comp); comp.connect(C.destination);
    const len = C.sampleRate * 2;
    this.white = C.createBuffer(1, len, C.sampleRate);
    const d = this.white.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.brown = C.createBuffer(1, len, C.sampleRate);
    const b = this.brown.getChannelData(0); let last = 0; for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; b[i] = last * 3.5; }
    // ambient room tone
    const amb = this.noiseSrc(this.brown); const ag = C.createGain(); ag.gain.value = 0.05; amb.connect(ag); ag.connect(this.master); amb.start();
    const o1 = C.createOscillator(); o1.frequency.value = 41; const o2 = C.createOscillator(); o2.frequency.value = 43.3;
    const og = C.createGain(); og.gain.value = 0.018; o1.connect(og); o2.connect(og); og.connect(this.master); o1.start(); o2.start();
    this.ambGain = og;
  }
  get t() { return this.ctx.currentTime; }
  noiseSrc(buf) { const s = this.ctx.createBufferSource(); s.buffer = buf || this.white; s.loop = true; s.loopStart = Math.random(); return s; }
  panner(pos, ref = 2, roll = 1.4) {
    const p = this.ctx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = roll; p.maxDistance = 60;
    if (pos) this.setPos(p, pos); p.connect(this.master); return p;
  }
  setPos(p, pos) { const t = this.ctx.currentTime; p.positionX.setTargetAtTime(pos.x, t, 0.03); p.positionY.setTargetAtTime(pos.y, t, 0.03); p.positionZ.setTargetAtTime(pos.z, t, 0.03); }
  updateListener(cam) {
    if (!this.ctx) return; const L = this.ctx.listener; const t = this.ctx.currentTime;
    const f = cam.getWorldDirection(this._v || (this._v = cam.position.clone()));
    if (L.positionX) { L.positionX.setValueAtTime(cam.position.x, t); L.positionY.setValueAtTime(cam.position.y, t); L.positionZ.setValueAtTime(cam.position.z, t);
      L.forwardX.setValueAtTime(f.x, t); L.forwardY.setValueAtTime(f.y, t); L.forwardZ.setValueAtTime(f.z, t); L.upX.setValueAtTime(0, t); L.upY.setValueAtTime(1, t); L.upZ.setValueAtTime(0, t); }
    else { L.setPosition(cam.position.x, cam.position.y, cam.position.z); L.setOrientation(f.x, f.y, f.z, 0, 1, 0); }
  }
  env(g, a, peak, hold, rel, t0) { const t = t0 ?? this.t; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.setValueAtTime(peak, t + a + hold); g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + rel); return t + a + hold + rel; }
  burst({ type = 'bandpass', f = 1000, q = 1, peak = 0.3, a = 0.002, hold = 0.01, rel = 0.08, dest, t0, buf } = {}) {
    const C = this.ctx; const s = this.noiseSrc(buf); const fl = C.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = C.createGain();
    s.connect(fl); fl.connect(g); g.connect(dest || this.master); const end = this.env(g, a, peak, hold, rel, t0); s.start(t0 ?? this.t); s.stop(end + 0.05); return fl;
  }
  tone({ f = 440, type = 'sine', peak = 0.2, a = 0.005, hold = 0.05, rel = 0.2, dest, t0, f2 } = {}) {
    const C = this.ctx; const o = C.createOscillator(); o.type = type; const t = t0 ?? this.t; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + hold + rel);
    const g = C.createGain(); o.connect(g); g.connect(dest || this.master); const end = this.env(g, a, peak, hold, rel, t); o.start(t); o.stop(end + 0.05); return o;
  }
  // ---- loops ----
  // ---- outdoor night ambience (realistic pass). Christmas Eve in Chapel Hill is too cold for crickets; what you hear is rooftop HVAC,
  // NC-54 traffic through the trees, and now and then a barred owl in the woods (they call all winter). All original synthesis.
  hvac(pos, vol = 0.05) { const C = this.ctx; if (!C) return; const p = this.panner(pos, 4, 1.1); const g = C.createGain(); g.gain.value = vol; g.connect(p);
    const fan = this.noiseSrc(this.brown), lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; fan.connect(lp); lp.connect(g); fan.start();
    for (const [f, a] of [[60, 0.35], [120, 0.5], [180, 0.12]]) { const o = C.createOscillator(); o.frequency.value = f; const og = C.createGain(); og.gain.value = a * 0.08; o.connect(og); og.connect(g); o.start(); }
    const lfo = C.createOscillator(), lg = C.createGain(); lfo.frequency.value = 0.21; lg.gain.value = vol * 0.25; lfo.connect(lg); lg.connect(g.gain); lfo.start(); return g; }
  traffic(vol = 0.03) { const C = this.ctx; if (!C || this._traffic) return this._traffic; this._traffic = true; const n = this.noiseSrc(this.brown), lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 300; const g = C.createGain(); g.gain.value = vol;
    n.connect(lp); lp.connect(g); g.connect(this.master); n.start();
    const swell = () => { if (!this.ctx) return; const t = C.currentTime, k = 1.5 + Math.random() * 2.5; g.gain.setTargetAtTime(vol * k, t, 1.6); g.gain.setTargetAtTime(vol, t + 3 + Math.random() * 3, 2.2); this._trafT = setTimeout(swell, 9000 + Math.random() * 16000); };
    this._trafT = setTimeout(swell, 4000); return g; }
  owl(pos, vol = 0.05) { const C = this.ctx; if (!C) return; const p = this.panner(pos, 20, 0.6); // barred owl: "who cooks for you, who cooks for you-all"
    const hoot = (t, f0, f1, d, a) => { const o = C.createOscillator(), g = C.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1, t + d);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * vol, t + 0.05); g.gain.setTargetAtTime(0, t + d * 0.7, 0.06); o.connect(g); g.connect(p); o.start(t); o.stop(t + d + 0.4); };
    const t = C.currentTime + 0.05; [[0, 380, 420, 0.22, 1], [0.32, 420, 400, 0.2, 1], [0.62, 400, 430, 0.18, 0.9], [0.9, 430, 340, 0.55, 1], [1.9, 380, 420, 0.22, 0.9], [2.22, 420, 400, 0.2, 0.9], [2.52, 400, 430, 0.18, 0.8], [2.8, 440, 300, 0.9, 1]].forEach(([d, a, b, l, k]) => hoot(t + d, a, b, l, k)); }
  owlLoop(pos, vol = 0.05) { if (this._owlOn) return; this._owlOn = true; const go = () => { if (!this.ctx) return; this.owl(pos, vol); this._owlT = setTimeout(go, 45000 + Math.random() * 60000); }; this._owlT = setTimeout(go, 12000 + Math.random() * 15000); }
  engine() { // drive-in: idle-to-cruise engine + tyre roar + a little wind (original synthesis)
    const C = this.ctx; if (!C) return { set() {}, stop() {} }; const out = C.createGain(); out.gain.value = 0; out.connect(this.master); out.gain.setTargetAtTime(1, C.currentTime, 0.5);
    const o1 = C.createOscillator(), o2 = C.createOscillator(); o1.type = 'sawtooth'; o2.type = 'square'; const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 180; lp.Q.value = 2;
    const eg = C.createGain(); eg.gain.value = 0.05; o1.connect(lp); o2.connect(lp); lp.connect(eg); eg.connect(out); o1.start(); o2.start();
    const road = this.noiseSrc(this.brown), rlp = C.createBiquadFilter(); rlp.type = 'lowpass'; rlp.frequency.value = 420; const rg = C.createGain(); rg.gain.value = 0; road.connect(rlp); rlp.connect(rg); rg.connect(out); road.start();
    const wind = this.noiseSrc(this.white), bp = C.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.4; const wg = C.createGain(); wg.gain.value = 0; wind.connect(bp); bp.connect(wg); wg.connect(out); wind.start();
    return { set(v) { const t = C.currentTime, rpm = 28 + v * 4.2; o1.frequency.setTargetAtTime(rpm, t, 0.2); o2.frequency.setTargetAtTime(rpm * 0.5, t, 0.2); lp.frequency.setTargetAtTime(150 + v * 22, t, 0.3); rg.gain.setTargetAtTime(Math.min(0.5, v * 0.04), t, 0.3); wg.gain.setTargetAtTime(Math.min(0.03, v * 0.0025), t, 0.3); },
      stop() { const t = C.currentTime; out.gain.setTargetAtTime(0, t, 0.25); setTimeout(() => { try { o1.stop(); o2.stop(); road.stop(); wind.stop(); out.disconnect(); } catch (e) {} }, 1500); } };
  }
  hum(pos, vol = 0.05) { // fluorescent ballast hum
    const C = this.ctx, p = this.panner(pos, 1.5, 1.6); const g = C.createGain(); g.gain.value = vol; g.connect(p);
    const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400; lp.connect(g);
    const o = C.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 120; o.connect(lp); o.start();
    const o2 = C.createOscillator(); o2.type = 'sine'; o2.frequency.value = 240; const g2 = C.createGain(); g2.gain.value = 0.5; o2.connect(g2); g2.connect(g); o2.start();
    const n = this.noiseSrc(); const hp = C.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 6000; const ng = C.createGain(); ng.gain.value = 0.15; n.connect(hp); hp.connect(ng); ng.connect(g); n.start();
    const L = { gain: g, base: vol, set: v => g.gain.setTargetAtTime(v, this.t, 0.05) }; this.loops.push(L); return L;
  }
  drone(pos, vol = 0.08) { // ice machine compressor
    const C = this.ctx, p = this.panner(pos, 1.5, 1.5); const g = C.createGain(); g.gain.value = vol; g.connect(p);
    const n = this.noiseSrc(this.brown); const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380; n.connect(lp); lp.connect(g); n.start();
    const o = C.createOscillator(); o.type = 'square'; o.frequency.value = 58; const lp2 = C.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = 200; const og = C.createGain(); og.gain.value = 0.25; o.connect(lp2); lp2.connect(og); og.connect(g); o.start();
    const L = { gain: g, base: vol, set: v => g.gain.setTargetAtTime(v, this.t, 0.1) }; this.loops.push(L); return L;
  }
  drip(pos) { // ice machine leak drips
    const p = this.panner(pos, 1, 2); const L = { on: true, p };
    const tick = () => { if (!L.on) return; this.tone({ f: 900 + Math.random() * 600, f2: 400, peak: 0.12, hold: 0, rel: 0.06, dest: p }); setTimeout(tick, 400 + Math.random() * 900); }; tick(); return L;
  }
  staticLoop(pos, vol = 0.06) {
    const C = this.ctx, p = this.panner(pos, 1, 1.8); const g = C.createGain(); g.gain.value = vol; g.connect(p);
    const n = this.noiseSrc(); const bp = C.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3200; bp.Q.value = 0.4; n.connect(bp); bp.connect(g); n.start();
    return { set: v => g.gain.setTargetAtTime(v, this.t, 0.05) };
  }
  clock(pos) { const p = this.panner(pos, 1.2, 1.6); let k = 0; const L = { on: true };
    const tick = () => { if (!L.on) return; this.burst({ f: k++ % 2 ? 2400 : 1900, q: 8, peak: 0.18, rel: 0.04, dest: p }); this.tone({ f: 620, peak: 0.05, hold: 0, rel: 0.05, dest: p }); setTimeout(tick, 1000); }; tick(); return L; }
  statueLoop() { // concrete grinding on floor, gain driven by movement
    const C = this.ctx; const p = this.panner(null, 2.5, 0.9); const g = C.createGain(); g.gain.value = 0; g.connect(p);
    const n = this.noiseSrc(this.brown); const bp = C.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = 0.9; n.connect(bp);
    const am = C.createGain(); am.gain.value = 0.6; bp.connect(am); am.connect(g);
    const lfo = C.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 23; const lg = C.createGain(); lg.gain.value = 0.4; lfo.connect(lg); lg.connect(am.gain); lfo.start();
    const n2 = this.noiseSrc(); const bp2 = C.createBiquadFilter(); bp2.type = 'bandpass'; bp2.frequency.value = 2300; bp2.Q.value = 2; const g2 = C.createGain(); g2.gain.value = 0.25; n2.connect(bp2); bp2.connect(g2); g2.connect(g); n.start(); n2.start();
    return { p, g, setPos: pos => this.setPos(p, pos), set: v => g.gain.setTargetAtTime(v, this.t, v > 0.01 ? 0.01 : 0.06) };
  }
  // ---- one shots ----
  // footsteps by surface (immersion pass): heel strike + toe roll, randomised per step; gravel/asphalt add grit, carpet is a soft thud.
  // [heel band Hz, Q, peak, release, body thump Hz, grit]
  step(surface, vol = 1) {
    const S = { concrete: [1700, 1.1, 0.16, 0.05, 90, 0.2], asphalt: [1300, 0.9, 0.13, 0.05, 80, 0.5], carpet: [420, 0.7, 0.09, 0.09, 75, 0], wood: [900, 1.6, 0.17, 0.07, 140, 0],
      marble: [3000, 2.2, 0.15, 0.09, 110, 0], tile: [2600, 1.5, 0.12, 0.05, 100, 0], brick: [1300, 1, 0.14, 0.06, 95, 0.35], gravel: [2200, 0.6, 0.1, 0.12, 70, 1], metal: [2200, 3, 0.16, 0.12, 120, 0] };
    const s = S[surface] || S.concrete; const r = () => 0.85 + Math.random() * 0.3, t = this.t;
    this.burst({ f: s[0] * r(), q: s[1], peak: s[2] * vol * r(), rel: s[3], t0: t });
    this.burst({ f: s[0] * 1.4 * r(), q: s[1] * 0.8, peak: s[2] * 0.45 * vol, rel: s[3] * 0.8, t0: t + 0.055 + Math.random() * 0.02 });   // toe
    this.tone({ f: s[4] * r(), f2: 45, peak: (surface === 'carpet' ? 0.06 : 0.08) * vol, hold: 0, rel: 0.08, t0: t });
    if (surface === 'marble' || surface === 'tile') this.burst({ f: 4200, q: 8, peak: 0.025 * vol, a: 0.01, hold: 0.02, rel: 0.25, t0: t + 0.01 });  // hard-room ring
    if (s[5]) for (let i = 0; i < 2 + Math.floor(s[5] * 4); i++) this.burst({ f: 3000 + Math.random() * 3000, q: 3, peak: 0.03 * s[5] * vol, rel: 0.02, t0: t + Math.random() * 0.09 });
    if (surface === 'wood' && Math.random() < 0.12) this.creak(0.05);
  }
  latch(pos) { const p = this.panner(pos, 1.5, 1.4); this.burst({ f: 2600, q: 7, peak: 0.22, rel: 0.03, dest: p }); this.burst({ f: 900, q: 2, peak: 0.18, rel: 0.06, dest: p, t0: this.t + 0.025 }); }
  // ---- room ambience beds (immersion pass). One bed per kind, crossfaded by setAmbience(kind) as the player moves:
  // guest = supply-air hiss + faint ballast hum; house = DuBose room tone, the old house settling, radiator ticks;
  // back = boiler rumble + pipe knocks (back of house); outside = wind gusts. All synthesised here.
  ambBeds() {
    if (this.beds || !this.ctx) return this.beds; const C = this.ctx; const B = this.beds = {};
    const bed = (fn) => { const g = C.createGain(); g.gain.value = 0; g.connect(this.master); fn(g); return g; };
    B.guest = bed(g => { const n = this.noiseSrc(); const bp = C.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.4; const ng = C.createGain(); ng.gain.value = 0.035; n.connect(bp); bp.connect(ng); ng.connect(g); n.start();
      const o = C.createOscillator(); o.frequency.value = 120; const og = C.createGain(); og.gain.value = 0.006; o.connect(og); og.connect(g); o.start(); });
    B.house = bed(g => { const n = this.noiseSrc(this.brown); const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260; const ng = C.createGain(); ng.gain.value = 0.06; n.connect(lp); lp.connect(ng); ng.connect(g); n.start(); });
    B.back = bed(g => { const n = this.noiseSrc(this.brown); const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 110; const ng = C.createGain(); ng.gain.value = 0.16; n.connect(lp); lp.connect(ng); ng.connect(g); n.start();
      const o = C.createOscillator(); o.type = 'triangle'; o.frequency.value = 31; const og = C.createGain(); og.gain.value = 0.02; o.connect(og); og.connect(g); o.start(); });
    B.outside = bed(g => { const n = this.noiseSrc(this.brown); const bp = C.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = 0.6; const ng = C.createGain(); ng.gain.value = 0.05; n.connect(bp); bp.connect(ng); ng.connect(g); n.start();
      const lfo = C.createOscillator(); lfo.frequency.value = 0.09; const lg = C.createGain(); lg.gain.value = 0.035; lfo.connect(lg); lg.connect(ng.gain); lfo.start();
      const l2 = C.createOscillator(); l2.frequency.value = 0.13; const l2g = C.createGain(); l2g.gain.value = 220; l2.connect(l2g); l2g.connect(bp.frequency); l2.start(); });
    return B;
  }
  setAmbience(kind, listener) {
    const B = this.ambBeds(); if (!B) return; const t = this.t;
    if (kind !== this._amb) { this._amb = kind; const V = { guest: 1, house: 1, back: 1, outside: 1 }; for (const [k, g] of Object.entries(B)) g.gain.setTargetAtTime(k === kind ? V[k] : 0, t, 1.2); }
    // occasional positional one-shots near the listener: the house settling, radiators ticking, pipes knocking out back
    this._ambT = (this._ambT ?? 4) - 0.25; if (this._ambT > 0 || !listener) return; this._ambT = 6 + Math.random() * 14;
    const off = new listener.constructor(listener.x + (Math.random() - 0.5) * 10, listener.y + 1 + Math.random() * 2, listener.z + (Math.random() - 0.5) * 10);
    if (kind === 'house') { if (Math.random() < 0.55) this.creak(0.035 + Math.random() * 0.03, this.panner(off, 3, 1)); else this.ticks(off, 3 + Math.floor(Math.random() * 6)); }
    else if (kind === 'back') this.knock(off);
  }
  ticks(pos, n) { const p = this.panner(pos, 2, 1.2); for (let i = 0; i < n; i++) this.burst({ f: 3200 + Math.random() * 800, q: 9, peak: 0.05, rel: 0.015, dest: p, t0: this.t + i * (0.18 + Math.random() * 0.5) }); }
  knock(pos) { const p = this.panner(pos, 3, 1); for (let i = 0; i < 2 + Math.floor(Math.random() * 3); i++) this.burst({ f: 260 + Math.random() * 120, q: 3, peak: 0.12, rel: 0.09, dest: p, t0: this.t + i * 0.16, buf: this.brown }); }
  creak(vol = 0.08, dest) { const C = this.ctx; const o = C.createOscillator(); o.type = 'sawtooth'; const t = this.t; o.frequency.setValueAtTime(70 + Math.random() * 30, t); o.frequency.linearRampToValueAtTime(110 + Math.random() * 60, t + 0.5);
    const bp = C.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 6; const g = C.createGain(); o.connect(bp); bp.connect(g); g.connect(dest || this.master); this.env(g, 0.08, vol, 0.3, 0.25); o.start(); o.stop(t + 0.8); }
  door(pos, opening) { const p = this.panner(pos, 2, 1.2); this.burst({ f: 1800, q: 4, peak: 0.25, rel: 0.05, dest: p }); if (opening) this.creak(0.12, p); else setTimeout(() => { this.burst({ f: 300, q: 1, peak: 0.6, rel: 0.12, dest: p, buf: this.brown }); this.burst({ f: 2000, q: 5, peak: 0.2, rel: 0.05, dest: p }); }, 280); }
  locked(pos) { const p = this.panner(pos, 2, 1.2); for (let i = 0; i < 3; i++) this.burst({ f: 2400, q: 6, peak: 0.2, rel: 0.04, dest: p, t0: this.t + i * 0.09 }); }
  bash(pos) { const p = this.panner(pos, 3, 0.8); this.burst({ f: 180, q: 0.8, peak: 1.0, a: 0.001, hold: 0.04, rel: 0.3, dest: p, buf: this.brown }); this.burst({ f: 2600, q: 3, peak: 0.25, hold: 0.05, rel: 0.2, dest: p }); }
  rattle(pos) { const p = this.panner(pos, 4, 0.7); const n = 6 + Math.floor(Math.random() * 8); for (let i = 0; i < n; i++) this.burst({ f: 900 + Math.random() * 1600, q: 5, peak: 0.25 + Math.random() * 0.2, rel: 0.07, dest: p, t0: this.t + i * (0.05 + Math.random() * 0.05) }); this.burst({ f: 120, q: 1, peak: 0.3, hold: 0.2, rel: 0.4, dest: p, buf: this.brown }); }
  punch() { this.tone({ f: 1850, type: 'square', peak: 0.08, hold: 0.12, rel: 0.02 }); setTimeout(() => { this.burst({ f: 700, q: 2, peak: 0.6, rel: 0.12 }); this.burst({ f: 3000, q: 6, peak: 0.2, rel: 0.05 }); }, 180); }
  ding() { this.tone({ f: 1320, peak: 0.12, hold: 0.05, rel: 0.3 }); this.tone({ f: 1760, peak: 0.1, hold: 0.05, rel: 0.4, t0: this.t + 0.12 }); }
  pickup() { this.burst({ f: 1200, q: 2, peak: 0.25, rel: 0.08 }); this.tone({ f: 300, peak: 0.08, hold: 0, rel: 0.1 }); }
  clunk(big) { this.burst({ f: big ? 220 : 600, q: 1.5, peak: 0.7, rel: 0.18, buf: this.brown }); this.burst({ f: 2500, q: 4, peak: 0.25, rel: 0.05 }); }
  powerDown() { this.clunk(true); this.tone({ f: 120, f2: 18, type: 'sawtooth', peak: 0.12, hold: 0.1, rel: 1.6 }); }
  powerUp() { this.clunk(true); this.tone({ f: 25, f2: 120, type: 'sawtooth', peak: 0.08, a: 0.6, hold: 0.2, rel: 0.4 }); for (let i = 0; i < 4; i++) this.burst({ f: 4000, q: 2, peak: 0.08, rel: 0.03, t0: this.t + 0.3 + i * 0.12 }); }
  gurgle(dur = 2.5) { const C = this.ctx; const n = this.noiseSrc(this.brown); const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600; const g = C.createGain(); const lfo = C.createOscillator(); lfo.frequency.value = 7; const lg = C.createGain(); lg.gain.value = 350; lfo.connect(lg); lg.connect(lp.frequency); n.connect(lp); lp.connect(g); g.connect(this.master); this.env(g, 0.2, 0.5, dur - 0.6, 0.4); n.start(); lfo.start(); n.stop(this.t + dur); lfo.stop(this.t + dur); }
  swish() { this.burst({ f: 1100, q: 0.7, peak: 0.25, a: 0.12, hold: 0.05, rel: 0.25 }); }
  buzz(dur = 0.6, pos) { const C = this.ctx; const o = C.createOscillator(); o.type = 'square'; o.frequency.value = 120; const g = C.createGain(); const lp = C.createBiquadFilter(); lp.frequency.value = 2000; o.connect(lp); lp.connect(g); g.connect(pos ? this.panner(pos) : this.master); this.env(g, 0.01, 0.08, dur, 0.05); o.start(); o.stop(this.t + dur + 0.1); }
  sting() { [55, 58.3, 82.4, 116.5, 123.5].forEach((f, i) => this.tone({ f, type: i % 2 ? 'sawtooth' : 'triangle', peak: 0.07, a: 0.05, hold: 1.4, rel: 2.5 })); this.burst({ f: 300, q: 0.5, peak: 0.4, a: 0.01, hold: 0.1, rel: 1.5, buf: this.brown }); }
  snap() { // neck snap
    this.burst({ f: 3500, type: 'highpass', q: 0.7, peak: 1.0, a: 0.0005, hold: 0.008, rel: 0.05 });
    for (let i = 0; i < 6; i++) this.burst({ f: 900 + Math.random() * 1800, q: 4, peak: 0.6, a: 0.0005, rel: 0.03, t0: this.t + 0.01 + i * 0.012 });
    this.burst({ f: 140, q: 1, peak: 1.0, a: 0.001, hold: 0.04, rel: 0.4, buf: this.brown });
  }
  blink() { this.burst({ f: 500, q: 0.6, peak: 0.03, rel: 0.05 }); }
  breath(vol = 0.05) { this.burst({ f: 700, q: 0.4, peak: vol, a: 0.4, hold: 0.2, rel: 0.6 }); }
  // radio: squelch + garbled voice + hiss, length in seconds
  radio(len) {
    const C = this.ctx; const t = this.t; const out = C.createGain(); out.gain.value = 0.9; out.connect(this.master);
    this.burst({ f: 2200, q: 0.8, peak: 0.35, a: 0.002, hold: 0.06, rel: 0.05, dest: out });
    const hiss = this.noiseSrc(); const hb = C.createBiquadFilter(); hb.type = 'bandpass'; hb.frequency.value = 2500; hb.Q.value = 0.6; const hg = C.createGain(); hiss.connect(hb); hb.connect(hg); hg.connect(out); this.env(hg, 0.03, 0.07, len, 0.1, t); hiss.start(t); hiss.stop(t + len + 0.3);
    // voice-ish formant garble
    const o = C.createOscillator(); o.type = 'sawtooth'; const f1 = C.createBiquadFilter(); f1.type = 'bandpass'; f1.Q.value = 4; const f2 = C.createBiquadFilter(); f2.type = 'bandpass'; f2.Q.value = 5;
    const vg = C.createGain(); vg.gain.value = 0; const sh = C.createWaveShaper(); const curve = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; curve[i] = Math.tanh(x * 3); } sh.curve = curve;
    o.connect(f1); o.connect(f2); f1.connect(vg); f2.connect(vg); vg.connect(sh); const vo = C.createGain(); vo.gain.value = 0.35; sh.connect(vo); vo.connect(out);
    let tt = t + 0.12; while (tt < t + len) { const syl = 0.07 + Math.random() * 0.13; o.frequency.setValueAtTime(175 + Math.random() * 60, tt); f1.frequency.setValueAtTime(400 + Math.random() * 500, tt); f2.frequency.setValueAtTime(1100 + Math.random() * 1200, tt);
      vg.gain.setTargetAtTime(Math.random() < 0.12 ? 0 : 0.5, tt, 0.015); tt += syl; if (Math.random() < 0.15) { vg.gain.setTargetAtTime(0, tt, 0.02); tt += 0.12; } }
    vg.gain.setTargetAtTime(0, t + len, 0.02); o.start(t); o.stop(t + len + 0.3);
    this.burst({ f: 1900, q: 0.8, peak: 0.3, a: 0.002, hold: 0.08, rel: 0.05, dest: out, t0: t + len + 0.05 });
  }
  // ---- Dee's recorded radio takes (src/dee-lines.js; original Piper TTS voice, radio-processed offline) ----
  // Preloaded after the Clock In click. Relative URLs, so it works from a subfolder (GitHub Pages). A missing take just falls back to radio().
  loadVoices(lines, base = 'audio/dee/') {
    if (!this.ctx) return; this._vbases = this._vbases || {}; if (this._vbases[base]) return; this._vbases[base] = 1; // Dee + Clint share one take table (keyed by subtitle text)
    this.voiceBufs = this.voiceBufs || {}; this.voiceFails = this.voiceFails || 0;
    for (const [text, [file]] of Object.entries(lines)) {
      fetch(base + file).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
        .then(ab => new Promise((res, rej) => this.ctx.decodeAudioData(ab, res, rej)))
        .then(buf => { this.voiceBufs[text] = buf; }).catch(() => { this.voiceFails++; });
    }
  }
  // play a take; returns its length in seconds, or 0 if it isn't loaded (caller falls back to the squelch)
  // opts.pos: in-person (front desk) takes come from her, positionally, instead of straight out of the radio
  voice(text, opts = {}) {
    const b = this.ctx && this.voiceBufs && this.voiceBufs[text]; if (!b) return 0;
    this.stopVoice(); const s = this.ctx.createBufferSource(); s.buffer = b; const g = this.ctx.createGain(); g.gain.value = opts.pos ? 1.25 : 1.0;
    s.connect(g); g.connect(opts.pos ? this.panner(opts.pos, 1.8, 0.9) : this.master); s.start(); this._vsrc = s; s.onended = () => { if (this._vsrc === s) this._vsrc = null; }; return b.duration;
  }
  stopVoice() { const s = this._vsrc; this._vsrc = null; if (s) try { s.stop(); } catch (e) {} }
  // ---- Christmas-shift additions (all original synthesis) ----
  setMuffle(hz) { if (!this.ctx) return; this.muf.frequency.setTargetAtTime(Math.max(300, Math.min(20000, hz)), this.t, 0.25); }
  // An ORIGINAL wordless lullaby, hummed ("mm / oo"), slow 3/4, minor-ish. Not based on any existing song or carol.
  // Positional, with a small room echo; clarity(0..1) opens the lowpass as you get closer.
  lullaby(pos, vol = 0.15, opts = {}) {
    const C = this.ctx, p = this.panner(pos, opts.ref || 1.6, opts.roll || 1.1); const out = C.createGain(); out.gain.value = 0; out.connect(p);
    const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; lp.connect(out);
    const dl = C.createDelay(1); dl.delayTime.value = 0.14; const fb = C.createGain(); fb.gain.value = 0.36; const wet = C.createGain(); wet.gain.value = 0.45; lp.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(out);
    const voice = C.createGain(); voice.gain.value = 0; voice.connect(lp);
    const o = C.createOscillator(); o.type = 'triangle'; const o2 = C.createOscillator(); o2.type = 'sine';
    const f1 = C.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 400; f1.Q.value = 2.5; const f2 = C.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 820; f2.Q.value = 4;
    const fg = C.createGain(); fg.gain.value = 0.9; o.connect(f1); o.connect(f2); f1.connect(fg); f2.connect(fg); fg.connect(voice); const sg = C.createGain(); sg.gain.value = 0.35; o2.connect(sg); sg.connect(voice);
    const vib = C.createOscillator(); vib.frequency.value = opts.vibRate || 5.1; const vg = C.createGain(); vg.gain.value = opts.vib || 2.6; vib.connect(vg); vg.connect(o.frequency); vg.connect(o2.frequency);
    const base = opts.base || 262; const beat = opts.beat || 0.64;
    // [semitones from base, beats]
    const tune = opts.tune || [[0, 2], [3, 1], [7, 2], [5, 1], [3, 1], [2, 1], [0, 1], [2, 3], [-2, 2], [0, 1], [3, 2], [2, 1], [0, 1], [-2, 1], [-5, 1], [0, 3]];
    o.start(); o2.start(); vib.start();
    const L = { on: true, phrases: 0 };
    const phrase = () => {
      if (!L.on) return; let t = this.t + 0.05;
      for (const [st, b] of tune) { const f = base * Math.pow(2, st / 12); o.frequency.setTargetAtTime(f, t, 0.05); o2.frequency.setTargetAtTime(f, t, 0.05);
        voice.gain.setTargetAtTime(0.5, t, 0.07); voice.gain.setTargetAtTime(0.32, t + b * beat * 0.6, 0.2); voice.gain.setTargetAtTime(0.12, t + b * beat - 0.08, 0.03); t += b * beat; }
      voice.gain.setTargetAtTime(0, t - 0.1, 0.3); L.phrases++;
      const len = t - this.t; L.timer = setTimeout(phrase, (len + (opts.gap ?? 2.6)) * 1000);
    };
    out.gain.setTargetAtTime(vol, this.t, 0.8); phrase();
    L.set = v => out.gain.setTargetAtTime(v, this.t, 0.3);
    L.clarity = c => lp.frequency.setTargetAtTime(450 + Math.max(0, Math.min(1, c)) ** 2 * 3200, this.t, 0.2);
    L.setPos = pos => this.setPos(p, pos);
    L.stop = (fade = 0.15) => { if (!L.on) return; L.on = false; clearTimeout(L.timer); out.gain.setTargetAtTime(0, this.t, fade); const end = this.t + fade * 8 + 0.5; o.stop(end); o2.stop(end); vib.stop(end); };
    return L;
  }

  // ---- night two (all original synthesis) ----
  plunge(pos) { const p = this.panner(pos, 1.5, 1.3); this.burst({ f: 160, q: 1.2, peak: 0.7, a: 0.01, hold: 0.05, rel: 0.18, dest: p, buf: this.brown }); this.tone({ f: 240, f2: 90, type: 'sine', peak: 0.12, a: 0.005, hold: 0.03, rel: 0.12, dest: p });
    for (let i = 0; i < 3; i++) this.tone({ f: 500 + Math.random() * 500, f2: 900 + Math.random() * 600, peak: 0.04, hold: 0, rel: 0.06, dest: p, t0: this.t + 0.12 + i * 0.06 }); }
  flush(pos) { const C = this.ctx, p = this.panner(pos, 1.8, 1.2); const n = this.noiseSrc(this.brown); const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400; const g = C.createGain(); n.connect(lp); lp.connect(g); g.connect(p);
    const t = this.t; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.7, t + 0.3); g.gain.setValueAtTime(0.7, t + 1.4); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.6); lp.frequency.setValueAtTime(1600, t); lp.frequency.exponentialRampToValueAtTime(380, t + 3.4); n.start(t); n.stop(t + 3.8);
    this.burst({ f: 2400, q: 4, peak: 0.15, rel: 0.05, dest: p }); setTimeout(() => this.ctx && this.gurgle(1.2), 1600); }
  shower(pos) { const C = this.ctx, p = this.panner(pos, 1.6, 1.2); const n = this.noiseSrc(); const bp = C.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3200; bp.Q.value = 0.6; const g = C.createGain(); g.gain.value = 0; n.connect(bp); bp.connect(g); g.connect(p); n.start();
    g.gain.setTargetAtTime(0.35, this.t, 0.1); this.burst({ f: 600, q: 2, peak: 0.3, rel: 0.1, dest: p }); return { stop: (f = 0.3) => { g.gain.setTargetAtTime(0, this.t, f); n.stop(this.t + f * 6); } }; }
  ignite(pos) { const p = this.panner(pos, 3, 0.8); this.burst({ f: 70, q: 0.7, peak: 1.0, a: 0.01, hold: 0.12, rel: 0.9, dest: p, buf: this.brown }); this.burst({ f: 300, q: 0.5, peak: 0.5, a: 0.02, hold: 0.1, rel: 0.5, dest: p, buf: this.brown });
    for (let i = 0; i < 6; i++) this.burst({ f: 5000, q: 3, peak: 0.06, rel: 0.02, dest: p, t0: this.t + i * 0.05 }); }
  burner(pos, vol = 0.18) { const C = this.ctx, p = this.panner(pos, 2.5, 1.0); const n = this.noiseSrc(this.brown); const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260; const g = C.createGain(); g.gain.value = 0; n.connect(lp); lp.connect(g); g.connect(p); n.start(); g.gain.setTargetAtTime(vol, this.t, 0.5);
    const L = { on: true, base: vol, set: v => g.gain.setTargetAtTime(v, this.t, 0.3), stop: () => { L.on = false; g.gain.setTargetAtTime(0, this.t, 0.3); n.stop(this.t + 2); } }; this.loops.push(L); return L; }
  // jump-scare stinger: a dissonant shriek cluster over a sub hit and a burst of noise (original synthesis)
  scream() { const t = this.t; [880, 932, 1245, 1480, 1661].forEach((f, i) => this.tone({ f, f2: f * 0.94, type: i % 2 ? 'sawtooth' : 'square', peak: 0.06, a: 0.005, hold: 0.45, rel: 0.6 }));
    this.burst({ f: 2500, q: 0.4, peak: 0.6, a: 0.002, hold: 0.25, rel: 0.5 }); this.tone({ f: 55, f2: 30, type: 'sine', peak: 0.5, a: 0.005, hold: 0.15, rel: 0.8 }); this.burst({ f: 120, q: 0.7, peak: 1.0, a: 0.001, hold: 0.06, rel: 0.6, buf: this.brown }); }
  // A short, distant infant cry. Audio only, played once, filtered as if through a wall. Never looped.
  babyCry(pos) {
    const C = this.ctx, p = this.panner(pos, 1.4, 1.2); const out = C.createGain(); out.gain.value = 0.2; const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1700; out.connect(lp); lp.connect(p);
    const dl = C.createDelay(1); dl.delayTime.value = 0.17; const fb = C.createGain(); fb.gain.value = 0.3; lp.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(p);
    const t0 = this.t + 0.05;
    [[0, 0.55], [0.8, 0.6], [1.6, 0.95]].forEach(([at, d], i) => {
      const t = t0 + at; const o = C.createOscillator(); o.type = 'sawtooth'; const f0 = 400 + i * 15;
      o.frequency.setValueAtTime(f0 * 0.9, t); o.frequency.linearRampToValueAtTime(f0 * 1.18, t + d * 0.35); o.frequency.linearRampToValueAtTime(f0 * 0.82, t + d);
      const j = C.createOscillator(); j.frequency.value = 8 + i; const jg = C.createGain(); jg.gain.value = 12; j.connect(jg); jg.connect(o.frequency);
      const a = C.createBiquadFilter(); a.type = 'bandpass'; a.frequency.value = 1150; a.Q.value = 3; const b = C.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = 2700; b.Q.value = 4;
      const g = C.createGain(); g.gain.value = 0; o.connect(a); o.connect(b); a.connect(g); b.connect(g); g.connect(out);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.6, t + 0.07); g.gain.setValueAtTime(0.6, t + d - 0.18); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.start(t); j.start(t); o.stop(t + d + 0.05); j.stop(t + d + 0.05); });
  }
  // Indistinct voices + the odd glass, as if a few people are at a bar in the next room.
  murmur(pos, vol = 0.12) {
    const C = this.ctx, p = this.panner(pos, 2, 1.0); const out = C.createGain(); out.gain.value = 0; out.connect(p); const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1300; lp.connect(out);
    const L = { on: true, voices: [] };
    for (let k = 0; k < 3; k++) { const o = C.createOscillator(); o.type = 'sawtooth'; const f1 = C.createBiquadFilter(); f1.type = 'bandpass'; f1.Q.value = 4; const f2 = C.createBiquadFilter(); f2.type = 'bandpass'; f2.Q.value = 5;
      const vg = C.createGain(); vg.gain.value = 0; o.connect(f1); o.connect(f2); f1.connect(vg); f2.connect(vg); vg.connect(lp); o.start(); L.voices.push({ o, f1, f2, vg, pitch: [118, 160, 205][k] }); }
    const sched = () => { if (!L.on) return; const t0 = this.t;
      for (const v of L.voices) { let tt = t0 + Math.random() * 0.3; while (tt < t0 + 1.0) { const syl = 0.08 + Math.random() * 0.14; v.o.frequency.setValueAtTime(v.pitch * (0.85 + Math.random() * 0.35), tt); v.f1.frequency.setValueAtTime(350 + Math.random() * 500, tt); v.f2.frequency.setValueAtTime(1000 + Math.random() * 1100, tt);
        v.vg.gain.setTargetAtTime(Math.random() < 0.3 ? 0 : 0.28, tt, 0.02); tt += syl; } }
      if (Math.random() < 0.3) this.clink(null, p); L.timer = setTimeout(sched, 1000); };
    out.gain.setTargetAtTime(vol, this.t, 0.6); sched();
    L.stop = () => { if (!L.on) return; L.on = false; clearTimeout(L.timer); out.gain.cancelScheduledValues(this.t); out.gain.setValueAtTime(out.gain.value, this.t); out.gain.linearRampToValueAtTime(0, this.t + 0.06); for (const v of L.voices) v.o.stop(this.t + 0.2); };
    return L;
  }
  clink(pos, dest) { const p = dest || this.panner(pos, 1.5, 1.4); const t = this.t + Math.random() * 0.2; this.tone({ f: 3100 + Math.random() * 400, peak: 0.05, hold: 0, rel: 0.35, dest: p, t0: t }); this.tone({ f: 4300 + Math.random() * 500, peak: 0.03, hold: 0, rel: 0.25, dest: p, t0: t + 0.004 }); }
  // A hard door slam: heavier and sharper than a normal close.
  slam(pos) { const p = this.panner(pos, 3.5, 0.6);
    this.burst({ f: 130, q: 0.7, peak: 1.2, a: 0.001, hold: 0.06, rel: 0.55, dest: p, buf: this.brown }); this.burst({ f: 1900, q: 2.5, peak: 0.45, a: 0.001, hold: 0.01, rel: 0.12, dest: p });
    this.tone({ f: 70, f2: 32, peak: 0.35, hold: 0.05, rel: 0.5, dest: p }); setTimeout(() => this.ctx && this.burst({ f: 2600, q: 6, peak: 0.15, rel: 0.08, dest: p }), 120); }
  hiss(dur = 1.8, pos) { const C = this.ctx; const n = this.noiseSrc(); const hp = C.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3500; const g = C.createGain(); n.connect(hp); hp.connect(g); g.connect(pos ? this.panner(pos, 1, 1.5) : this.master); this.env(g, 0.15, 0.12, dur - 0.4, 0.25); n.start(); n.stop(this.t + dur + 0.1); }
  // ---- 6:51 AM ending ----
  // your own pulse in your ears; rate (beats/s) driven by how close it is
  heartbeat(vol = 0.1) { const L = { on: true, rate: 1.1, vol };
    const beat = () => { if (!L.on) return; const t = this.t; this.tone({ f: 62, f2: 40, peak: L.vol, a: 0.004, hold: 0.03, rel: 0.16, t0: t }); this.tone({ f: 55, f2: 36, peak: L.vol * 0.7, a: 0.004, hold: 0.02, rel: 0.2, t0: t + 0.22 });
      L.timer = setTimeout(beat, 1000 / Math.max(0.6, L.rate)); };
    beat(); L.stop = () => { L.on = false; clearTimeout(L.timer); }; return L; }
  // a box truck backing up to the dock: day shift
  backup(pos, n = 5) { const p = this.panner(pos, 6, 0.5); for (let i = 0; i < n; i++) this.tone({ f: 1040, type: 'square', peak: 0.035, a: 0.01, hold: 0.42, rel: 0.03, dest: p, t0: this.t + i * 1.0 }); }
  jingle() { for (let i = 0; i < 7; i++) this.tone({ f: 2600 + Math.random() * 2200, peak: 0.05, hold: 0, rel: 0.12, t0: this.t + i * 0.035 + Math.random() * 0.02 }); }
  warmAir(pos, vol = 0.06) { // PTAC blower
    const C = this.ctx, p = this.panner(pos, 1.2, 1.6); const g = C.createGain(); g.gain.value = 0; g.connect(p);
    const n = this.noiseSrc(this.brown); const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; n.connect(lp); lp.connect(g); n.start();
    const o = C.createOscillator(); o.type = 'triangle'; o.frequency.value = 96; const og = C.createGain(); og.gain.value = 0.2; o.connect(og); og.connect(g); o.start();
    g.gain.setTargetAtTime(vol, this.t, 0.6); return { set: v => g.gain.setTargetAtTime(v, this.t, 0.3) };
  }
  // ---- 7 AM, the employee lot: original synthesized morning (a few birds in the bare trees, a distant road), nothing sampled ----
  morning(vol = 0.5) {
    const C = this.ctx; const out = C.createGain(); out.gain.value = 0; out.connect(this.master);
    const road = this.noiseSrc(this.brown); const rl = C.createBiquadFilter(); rl.type = 'lowpass'; rl.frequency.value = 420; const rg = C.createGain(); rg.gain.value = 0.05; road.connect(rl); rl.connect(rg); rg.connect(out); road.start();
    const L = { on: true };
    const chirp = () => { if (!L.on) return; const t = this.t + 0.02; const f = 2600 + Math.random() * 2200; const n = 1 + Math.floor(Math.random() * 4); const pan = C.createStereoPanner ? C.createStereoPanner() : null; const dest = pan || out; if (pan) { pan.pan.value = Math.random() * 2 - 1; pan.connect(out); }
      for (let i = 0; i < n; i++) this.tone({ f, f2: f * (0.72 + Math.random() * 0.4), peak: 0.03 + Math.random() * 0.03, a: 0.004, hold: 0.02, rel: 0.06 + Math.random() * 0.05, dest, t0: t + i * (0.11 + Math.random() * 0.05) });
      L.timer = setTimeout(chirp, 500 + Math.random() * 2300); };
    out.gain.setTargetAtTime(vol, this.t, 1.2); chirp();
    L.set = v => out.gain.setTargetAtTime(v, this.t, 0.6);
    L.stop = () => { if (!L.on) return; L.on = false; clearTimeout(L.timer); out.gain.setTargetAtTime(0, this.t, 0.3); try { road.stop(this.t + 2.5); } catch (e) {} };
    return L;
  }
  footstep(pos, vol = 1) { const p = this.panner(pos, 2, 1.2); this.burst({ f: 1500 * (0.85 + Math.random() * 0.3), q: 1.1, peak: 0.14 * vol, rel: 0.05, dest: p }); this.tone({ f: 85, f2: 48, peak: 0.07 * vol, hold: 0, rel: 0.08, dest: p }); }
}
