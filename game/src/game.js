// ============================================================================
// BALAP NUSA — Kart Racer of the Archipelago
// ----------------------------------------------------------------------------
// A complete pseudo-3D kart racer drawn entirely with Canvas 2D code: no
// libraries, no image or audio assets, no network. One sunset circuit loops
// through three acts of the Indonesian archipelago — a night market (pasar
// malam) with lanterns, striped warung stalls, festoon lights, a ferris wheel
// and fireworks; flooded rice terraces (sawah) with scarecrows in caping hats
// and palms; and a sunset beach (pantai senja) with a sparkling sea, jukung
// outrigger boats, beach umbrellas and a headland hairpin.
//
// Eight karts sit on the start grid for a 3-lap race against 7 AI rivals with
// gentle rubber-banding. Item boxes hold four archipelago items: sambal turbo
// (boost), coconut shield (perisai kelapa), banana peel (kulit pisang trap)
// and a coconut cannon (meriam kelapa projectile). Hold drift through a corner
// to charge sparks into a turbo, tail a rival to build slipstream, and time
// the throttle on GO for a rocket start. Live minimap, lap counter, position
// flashes, race clock, best lap, bilingual EN/ID UI, touch controls, and
// procedural WebAudio engine/music/SFX round it out.
//
// Screenshot mode: ?shot=cover|race|beach|finish renders a deterministic
// scene (title grid, night-market race, beach drift, podium) with no input.
// ============================================================================
'use strict';

// ---------------------------------------------------------------- utilities
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const overlap = (x1, w1, x2, w2, pct) => {
  const half = (pct || 1) / 2;
  const min1 = x1 - w1 * half, max1 = x1 + w1 * half;
  const min2 = x2 - w2 * half, max2 = x2 + w2 * half;
  return !(max1 < min2 || min1 > max2);
};
const easeIn = (a, b, t) => a + (b - a) * t * t;
const easeInOut = (a, b, t) => a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5);
const increase = (start, inc, max) => ((start + inc) % max + max) % max;
const fmtTime = (s) => {
  if (!isFinite(s) || s == null) return '--:--.-';
  const m = Math.floor(s / 60), sec = s - m * 60;
  return m + ':' + (sec < 10 ? '0' : '') + sec.toFixed(1);
};
// Deterministic RNG so the circuit decoration is identical on every load.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(20261223);
function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mixColor(c1, c2, t) {
  const a = hexRgb(c1), b = hexRgb(c2);
  const r = Math.round(lerp(a[0], b[0], t));
  const g = Math.round(lerp(a[1], b[1], t));
  const bl = Math.round(lerp(a[2], b[2], t));
  return 'rgb(' + r + ',' + g + ',' + bl + ')';
}

// ------------------------------------------------------------------- canvas
const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');
let W = 1280, H = 480;
function resize() {
  W = Math.max(320, window.innerWidth || 1280);
  H = Math.max(240, window.innerHeight || 480);
  const dpr = Math.min(1.75, window.devicePixelRatio || 1);
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  cv.style.width = W + 'px';
  cv.style.height = H + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
resize();
window.addEventListener('resize', resize);

// ------------------------------------------------------------------ i18n
let lang = 'en';
const STR = {
  en: {
    subtitle: 'KART RACER OF THE ARCHIPELAGO',
    tagline: 'Night market · rice terraces · sunset beach — 8 karts, 3 laps',
    start: 'PRESS ENTER OR TAP TO RACE',
    controls: 'Arrows / WASD drive · SHIFT drift · E item · L language · M mute',
    lap: 'LAP', pos: 'POS', best: 'BEST', time: 'TIME',
    finalLap: 'FINAL LAP!', go: 'GO!', rocket: 'ROCKET START!',
    bogged: 'BOGGED START…', turboReady: 'TURBO READY — RELEASE DRIFT!',
    turbo: 'TURBO!', slip: 'SLIPSTREAM', itemHint: 'Drive through a ? box!',
    useItem: 'E / tap ITEM to use', finished: 'FINISH!', results: 'RACE RESULTS',
    again: 'PRESS ENTER TO RACE AGAIN', you: 'YOU',
    items: { sambal: 'SAMBAL TURBO', shield: 'COCONUT SHIELD', banana: 'BANANA PEEL', cannon: 'COCONUT CANNON' },
    zones: ['PASAR MALAM — NIGHT MARKET', 'SAWAH — RICE TERRACES', 'PANTAI SENJA — SUNSET BEACH'],
    posUp: '▲ ', posDown: '▼ ',
    commentary: {
      overtake: 'What a move! Up to P{n}!', overtaken: 'Dropped to P{n} — fight back!',
      hit: 'Coconut cannon connects!', spun: 'Spun out! Watch the peels!',
      shieldBlock: 'Coconut shield saves the day!', boost: 'Sambal turbo — feel the heat!',
      banana: 'Banana peel dropped!', finalLap: 'Final lap — everything on the line!',
      leader: 'Leading the archipelago!', item: 'Picked up: {item}',
    },
  },
  id: {
    subtitle: 'BALAPAN KART NUSANTARA',
    tagline: 'Pasar malam · sawah · pantai senja — 8 kart, 3 putaran',
    start: 'TEKAN ENTER ATAU KETUK UNTUK BALAPAN',
    controls: 'Panah / WASD jalan · SHIFT drift · E item · L bahasa · M bisu',
    lap: 'PUTARAN', pos: 'POSISI', best: 'TERBAIK', time: 'WAKTU',
    finalLap: 'PUTARAN TERAKHIR!', go: 'JALAN!', rocket: 'START ROKET!',
    bogged: 'START MACET…', turboReady: 'TURBO SIAP — LEPAS DRIFT!',
    turbo: 'TURBO!', slip: 'SLIPSTREAM', itemHint: 'Lewati kotak ? untuk item!',
    useItem: 'E / ketuk ITEM untuk pakai', finished: 'FINIS!', results: 'HASIL BALAPAN',
    again: 'TEKAN ENTER UNTUK BALAPAN LAGI', you: 'KAMU',
    items: { sambal: 'SAMBAL TURBO', shield: 'PERISAI KELAPA', banana: 'KULIT PISANG', cannon: 'MERIAM KELAPA' },
    zones: ['PASAR MALAM', 'SAWAH TERASERING', 'PANTAI SENJA'],
    posUp: '▲ ', posDown: '▼ ',
    commentary: {
      overtake: 'Manuver mantap! Naik ke P{n}!', overtaken: 'Turun ke P{n} — kejar lagi!',
      hit: 'Meriam kelapa kena sasaran!', spun: 'Berputar! Awas kulit pisang!',
      shieldBlock: 'Perisai kelapa menyelamatkan!', boost: 'Sambal turbo — pedasnya nendang!',
      banana: 'Kulit pisang dijatuhkan!', finalLap: 'Putaran terakhir — habis-habisan!',
      leader: 'Memimpin nusantara!', item: 'Dapat item: {item}',
    },
  },
};
const T = () => STR[lang];

// ------------------------------------------------------------------- audio
// Procedural WebAudio: engine hum, a pentatonic gamelan-flavoured music loop
// and one-shot SFX. Created lazily after the first user gesture; fully muted
// in screenshot mode and whenever AudioContext is unavailable.
const AudioSys = {
  ctx: null, master: null, engineOsc: null, engineGain: null,
  muted: false, musicTimer: 0, noteIdx: 0,
  init() {
    if (this.ctx || typeof window.AudioContext === 'undefined') return;
    try {
      this.ctx = new window.AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 700;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;
      osc.connect(filter); filter.connect(this.engineGain);
      this.engineGain.connect(this.master);
      osc.start();
      this.engineOsc = osc;
    } catch (e) { this.ctx = null; }
  },
  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  },
  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
    g.gain.setValueAtTime(vol || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
  },
  noise(dur, vol, freq) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = freq || 1200;
    const g = this.ctx.createGain(); g.gain.value = vol || 0.15;
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(t);
  },
  sfx(name) {
    if (!this.ctx || this.muted) return;
    if (name === 'count') this.tone(440, 0.16, 'square', 0.14);
    else if (name === 'go') { this.tone(880, 0.45, 'square', 0.16); this.tone(1320, 0.45, 'triangle', 0.1); }
    else if (name === 'item') { this.tone(660, 0.1, 'triangle', 0.14); setTimeout(() => this.tone(990, 0.16, 'triangle', 0.14), 90); }
    else if (name === 'boost') { this.noise(0.5, 0.2, 900); this.tone(300, 0.5, 'sawtooth', 0.08, 900); }
    else if (name === 'drift') this.noise(0.25, 0.07, 2400);
    else if (name === 'hit') { this.noise(0.3, 0.25, 500); this.tone(160, 0.35, 'square', 0.14, 60); }
    else if (name === 'shield') this.tone(520, 0.3, 'sine', 0.16, 780);
    else if (name === 'banana') this.tone(700, 0.22, 'sine', 0.12, 300);
    else if (name === 'cannon') { this.noise(0.2, 0.22, 700); this.tone(220, 0.25, 'square', 0.12, 90); }
    else if (name === 'lap') { this.tone(784, 0.14, 'triangle', 0.14); setTimeout(() => this.tone(1046, 0.22, 'triangle', 0.14), 120); }
    else if (name === 'finish') {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.35, 'triangle', 0.16), i * 160));
    }
  },
  update(dt, speedPct, racing) {
    if (!this.ctx) return;
    if (this.engineOsc) {
      const target = racing ? 55 + speedPct * 165 : 0;
      this.engineOsc.frequency.value += (target - this.engineOsc.frequency.value) * Math.min(1, dt * 6);
      this.engineGain.gain.value = racing && !this.muted ? 0.028 + speedPct * 0.03 : 0;
    }
    if (!racing || this.muted) return;
    // Slendro-ish pentatonic pluck loop, one note every 0.24 s.
    this.musicTimer -= dt;
    if (this.musicTimer <= 0) {
      this.musicTimer = 0.24;
      const scale = [262, 294, 349, 392, 440, 523, 587, 698];
      const melody = [0, 2, 4, 5, 4, 2, 3, 4, 7, 5, 4, 3, 2, 3, 1, 2,
                      0, 2, 4, 5, 7, 5, 4, 5, 4, 3, 2, 1, 2, 0, -1, -1];
      const idx = melody[this.noteIdx % melody.length];
      this.noteIdx++;
      if (idx >= 0) this.tone(scale[idx], 0.34, 'triangle', 0.055);
      if (this.noteIdx % 8 === 0) this.tone(131, 0.8, 'sine', 0.09); // gong pulse
    }
  },
};

// ------------------------------------------------------------ track basics
const SEG_LEN = 200;              // world units per road segment
const RUMBLE = 3;                 // segments per rumble-strip alternation
const ROAD_W = 2100;              // half-width of the road in world units
const LANES = 3;
const CAM_H = 1150;
const CAM_DEPTH = 0.84;
const PLAYER_Z = CAM_H * CAM_DEPTH;
const DRAW_DIST = 150;            // segments rendered ahead
const FOG_DENSITY = 5;
const MAX_SPEED = SEG_LEN * 62;   // 12,400 units/s ≈ 118 km/h on the dial
const CENTRIFUGAL = 0.31;
const TOTAL_LAPS = 3;

const ZONE_MARKET = 0, ZONE_SAWAH = 1, ZONE_BEACH = 2;
// Per-act palettes; the renderer cross-fades between neighbouring acts so the
// sunset itself seems to deepen as the lap unfolds.
const PALETTES = [
  { // Pasar Malam — indigo dusk, warm lantern light
    skyTop: '#1b1440', skyMid: '#5b2a6e', skyBot: '#e86a4e', sun: '#ffb347',
    far: '#2c1e4f', near: '#3d2560', groundA: '#33254d', groundB: '#2b1f42',
    roadA: '#4a4258', roadB: '#443c52', rumbleA: '#e8b13c', rumbleB: '#7a2d5e',
    lane: '#f7e3b0', fog: '#6e3560',
  },
  { // Sawah — violet-to-gold over flooded terraces
    skyTop: '#2a2a6e', skyMid: '#8a4a7a', skyBot: '#f59a4e', sun: '#ffc95e',
    far: '#3d3468', near: '#2e5d4f', groundA: '#2f7a5c', groundB: '#2a6e54',
    roadA: '#554c5e', roadB: '#4e4558', rumbleA: '#f2e3c2', rumbleB: '#2e8b6e',
    lane: '#fff3cf', fog: '#9a5a72',
  },
  { // Pantai Senja — deep orange sunset over the sea
    skyTop: '#3a2a7a', skyMid: '#c74e6e', skyBot: '#ff9a3e', sun: '#ffd23e',
    far: '#5e3468', near: '#7a4a5e', groundA: '#e8b878', groundB: '#dfa868',
    roadA: '#5e5060', roadB: '#564a5a', rumbleA: '#ffffff', rumbleB: '#e84e3e',
    lane: '#ffe9b0', fog: '#c76a6e',
  },
];

let segments = [];
let trackLength = 0;
let zoneStarts = [0, 0, 0];       // segment index where each act begins
let minimapPts = [];

function lastY() {
  return segments.length === 0 ? 0 : segments[segments.length - 1].p2.world.y;
}
function addSegment(curve, y) {
  const n = segments.length;
  segments.push({
    index: n,
    curve: curve,
    p1: { world: { y: lastY(), z: n * SEG_LEN }, camera: {}, screen: {} },
    p2: { world: { y: y, z: (n + 1) * SEG_LEN }, camera: {}, screen: {} },
    sprites: [],
    itemRow: false,
    zone: ZONE_MARKET,
    fog: 0,
    looped: false,
    clip: 0,
  });
}
function addRoad(enter, hold, leave, curve, y) {
  const startY = lastY();
  const endY = startY + (y || 0) * SEG_LEN;
  const total = enter + hold + leave;
  let n;
  for (n = 0; n < enter; n++) addSegment(easeIn(0, curve, n / enter), easeInOut(startY, endY, n / total));
  for (n = 0; n < hold; n++) addSegment(curve, easeInOut(startY, endY, (enter + n) / total));
  for (n = 0; n < leave; n++) addSegment(easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
}
const addStraight = (n) => addRoad(n, n, n, 0, 0);
const addCurve = (n, curve, y) => addRoad(n, n, n, curve, y || 0);
const addHill = (n, y) => addRoad(n, n, n, 0, y);
function addSCurves() {
  addRoad(10, 10, 10, -2, 0);
  addRoad(10, 10, 10, 3, 4);
  addRoad(10, 10, 10, 2, -2);
  addRoad(10, 10, 10, -3, 3);
  addRoad(10, 10, 10, -2, -4);
}

function buildTrack() {
  segments = [];
  // --- Act 1: Pasar Malam. Flat, lantern-lit, gentle bends between stalls.
  addStraight(14);                    // start/finish straight under the gantry
  addCurve(16, 2, 0);
  addStraight(8);
  addCurve(18, -3, 2);
  addHill(12, 6);
  addCurve(16, 3, -4);
  addStraight(10);
  zoneStarts[ZONE_SAWAH] = segments.length;
  // --- Act 2: Sawah. Terraced hills and S-curves above flooded paddies.
  addSCurves();
  addHill(14, 10);
  addCurve(18, -4, -6);
  addCurve(16, 4, 4);
  addStraight(8);
  addHill(12, -10);
  zoneStarts[ZONE_BEACH] = segments.length;
  // --- Act 3: Pantai Senja. Fast sweepers and the headland hairpin.
  addCurve(20, 3, -2);
  addStraight(12);
  addCurve(14, 6, 0);                 // the hairpin: drift or lift off
  addCurve(16, -3, 3);
  addHill(12, 5);
  addCurve(18, -2, -6);
  addStraight(10);
  // Flatten the run back to the start line so the loop joins seamlessly.
  const flatFrom = segments.length - 12;
  for (let i = flatFrom; i < segments.length; i++) {
    const t = (i - flatFrom + 1) / 12;
    segments[i].p2.world.y = lerp(segments[i].p2.world.y, 0, t);
    if (i + 1 < segments.length) segments[i + 1].p1.world.y = segments[i].p2.world.y;
  }
  segments[0].p1.world.y = 0;
  trackLength = segments.length * SEG_LEN;
  for (const seg of segments) {
    seg.zone = seg.index >= zoneStarts[ZONE_BEACH] ? ZONE_BEACH
      : seg.index >= zoneStarts[ZONE_SAWAH] ? ZONE_SAWAH : ZONE_MARKET;
  }
  decorateTrack();
  buildMinimap();
}

function findSegment(z) {
  const zz = ((z % trackLength) + trackLength) % trackLength;
  return segments[Math.floor(zz / SEG_LEN) % segments.length];
}
function segmentAt(index) {
  return segments[((index % segments.length) + segments.length) % segments.length];
}

// Roadside decoration: every object is a procedural sprite type placed beside
// the road. Placement is seeded, so the circuit looks the same every visit.
function decorateTrack() {
  const total = segments.length;
  for (let i = 0; i < total; i++) {
    const seg = segments[i];
    const r = rng();
    if (seg.zone === ZONE_MARKET) {
      if (i % 6 === 0) seg.sprites.push({ type: 'lantern', offset: -1.55, variant: i % 12 });
      if (i % 6 === 3) seg.sprites.push({ type: 'lantern', offset: 1.55, variant: i % 12 });
      if (i % 9 === 4) seg.sprites.push({ type: 'warung', offset: rng() < 0.5 ? -2.6 : 2.6, variant: Math.floor(rng() * 4) });
      if (i % 14 === 7) seg.sprites.push({ type: 'festoon', offset: 0, variant: i });
      if (i % 26 === 12) seg.sprites.push({ type: 'torch', offset: rng() < 0.5 ? -1.4 : 1.4, variant: 0 });
      if (r < 0.16) seg.sprites.push({ type: 'crate', offset: (rng() < 0.5 ? -1 : 1) * (1.7 + rng() * 0.8), variant: Math.floor(rng() * 3) });
    } else if (seg.zone === ZONE_SAWAH) {
      if (i % 7 === 0) seg.sprites.push({ type: 'palm', offset: -2.1 - rng() * 0.8, variant: Math.floor(rng() * 3) });
      if (i % 7 === 4) seg.sprites.push({ type: 'palm', offset: 2.1 + rng() * 0.8, variant: Math.floor(rng() * 3) });
      if (i % 16 === 8) seg.sprites.push({ type: 'scarecrow', offset: (rng() < 0.5 ? -1 : 1) * 1.9, variant: 0 });
      if (i % 22 === 5) seg.sprites.push({ type: 'hut', offset: (rng() < 0.5 ? -1 : 1) * 3.1, variant: 0 });
      if (r < 0.2) seg.sprites.push({ type: 'riceTuft', offset: (rng() < 0.5 ? -1 : 1) * (1.5 + rng() * 1.4), variant: 0 });
    } else {
      if (i % 8 === 2) seg.sprites.push({ type: 'umbrella', offset: (rng() < 0.5 ? -1 : 1) * (1.9 + rng() * 0.7), variant: Math.floor(rng() * 4) });
      if (i % 11 === 6) seg.sprites.push({ type: 'palm', offset: (rng() < 0.5 ? -1 : 1) * (2.0 + rng() * 0.9), variant: Math.floor(rng() * 3) });
      if (i % 19 === 9) seg.sprites.push({ type: 'boat', offset: (rng() < 0.5 ? -1 : 1) * (3.6 + rng() * 1.2), variant: Math.floor(rng() * 3) });
      if (i % 13 === 3) seg.sprites.push({ type: 'torch', offset: (rng() < 0.5 ? -1 : 1) * 1.45, variant: 1 });
      if (r < 0.14) seg.sprites.push({ type: 'rock', offset: (rng() < 0.5 ? -1 : 1) * (1.7 + rng() * 1.2), variant: 0 });
    }
  }
  // The ferris wheel watches over the market from a fixed spot, and banner
  // arches mark the start gantry plus each act transition.
  segmentAt(80).sprites.push({ type: 'ferris', offset: -4.1, variant: 0 });
  segmentAt(150).sprites.push({ type: 'ferris', offset: 4.3, variant: 1 });
  segmentAt(2).sprites.push({ type: 'gantry', offset: 0, variant: 0 });
  segmentAt(zoneStarts[ZONE_SAWAH]).sprites.push({ type: 'arch', offset: 0, variant: ZONE_SAWAH });
  segmentAt(zoneStarts[ZONE_BEACH]).sprites.push({ type: 'arch', offset: 0, variant: ZONE_BEACH });
  // Item-box rows: three floating ? boxes across the road, evenly spaced.
  for (let i = 30; i < total; i += 34) segmentAt(i).itemRow = true;
}

// Integrate heading from segment curvature to sketch the circuit outline for
// the live minimap, normalised into a unit box.
function buildMinimap() {
  minimapPts = [];
  let x = 0, y = 0, angle = -Math.PI / 2;
  for (const seg of segments) {
    angle += seg.curve * 0.0115;
    x += Math.cos(angle); y += Math.sin(angle);
    minimapPts.push({ x, y });
  }
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (const p of minimapPts) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  const spanX = (maxX - minX) || 1, spanY = (maxY - minY) || 1;
  for (const p of minimapPts) {
    p.x = (p.x - minX) / spanX;
    p.y = (p.y - minY) / spanY;
  }
}

// ------------------------------------------------------------------ racers
const RACER_DEFS = [
  { name: 'Sari',  body: '#e84e7a', accent: '#ffd23e', helmet: '#ff8fab' },
  { name: 'Bima',  body: '#2e7ad6', accent: '#ffffff', helmet: '#7ab8ff' },
  { name: 'Dewi',  body: '#8a4ae8', accent: '#7af2d4', helmet: '#c49aff' },
  { name: 'Raka',  body: '#e86a2e', accent: '#2e2a4a', helmet: '#ffb37a' },
  { name: 'Putri', body: '#2eb872', accent: '#fff3cf', helmet: '#8affc9' },
  { name: 'Joko',  body: '#d6c22e', accent: '#7a2d1e', helmet: '#ffe97a' },
  { name: 'Laras', body: '#e83e3e', accent: '#ffd23e', helmet: '#ff9a8a' },
];
const PLAYER_DEF = { body: '#0ea5a4', accent: '#ff8a3e', helmet: '#ffd23e' };
const ITEM_TYPES = ['sambal', 'shield', 'banana', 'cannon'];

let karts = [];
let player = null;
let bananas = [];       // dropped peels {z, offset, owner, age}
let projectiles = [];   // coconut cannon shots {z, offset, speed, owner}
let particles = [];     // screen-space sparks, smoke, confetti
let fireworks = [];     // market sky bursts {x, y, t, hue}

const game = {
  state: 'menu',        // menu | countdown | racing | finished | shot
  shot: null,
  time: 0,              // global animation clock
  raceTime: 0,
  countdown: 0,
  countdownStep: 4,
  gasHeldAt: -99,       // raceTime-relative moment gas was first held
  message: '', messageT: 0,
  commentary: '', commentaryT: 0,
  zoneShown: -1, zoneBannerT: 0,
  playerPos: 8, prevPos: 8, posFlashT: 0, posFlashUp: true,
  lapStart: 0, bestLap: null, lastLap: null,
  results: null,
  paused: false,
  skyOffset: 0, hillOffset: 0,
  shake: 0,
  finishOrder: [],
};

function makeKart(def, isPlayer, gridSlot) {
  return {
    name: isPlayer ? 'YOU' : def.name,
    def, isPlayer,
    z: 0,                 // total distance travelled (may exceed one lap)
    offset: 0,            // lateral position, -1..1 is on the road
    speed: 0,
    maxSpeed: MAX_SPEED * (isPlayer ? 1 : 0.952 + rng() * 0.042),
    skill: 0.93 + rng() * 0.09,
    aggression: rng(),
    item: null, itemRoulette: 0,
    shieldT: 0, spinT: 0, spinAngle: 0, boostT: 0,
    driftDir: 0, driftCharge: 0,
    slipMeter: 0,
    finished: false, finishTime: null,
    reaction: 0.12 + rng() * 0.45,
    launchAt: 0,
    wander: rng() * Math.PI * 2,
    itemTimer: 2 + rng() * 5,
    screenX: 0, screenY: 0, screenW: 0, visible: false,
    gridSlot,
    boggedT: 0,
    lap: 1,
  };
}

// Place all 8 karts on the start grid: two columns, staggered rows, the
// player in slot 6 so there is a field to hunt down from the lights.
function setupRace() {
  karts = [];
  const order = [0, 1, 2, 3, 4, 'player', 5, 6];
  order.forEach((entry, slot) => {
    const isPlayer = entry === 'player';
    const kart = makeKart(isPlayer ? PLAYER_DEF : RACER_DEFS[entry], isPlayer, slot);
    const row = Math.floor(slot / 2);
    kart.z = -row * SEG_LEN * 2.2 - SEG_LEN * 1.5;
    kart.offset = slot % 2 === 0 ? -0.42 : 0.42;
    karts.push(kart);
    if (isPlayer) player = kart;
  });
  bananas = []; projectiles = []; particles = []; fireworks = [];
  game.raceTime = 0;
  game.lapStart = 0; game.bestLap = null; game.lastLap = null;
  game.results = null; game.finishOrder = [];
  game.playerPos = 6; game.prevPos = 6; game.posFlashT = 0;
  game.zoneShown = -1; game.zoneBannerT = 0;
  game.message = ''; game.commentary = '';
  game.paused = false;
}

function startCountdown() {
  setupRace();
  game.state = 'countdown';
  game.countdown = 3.6;
  game.countdownStep = 4;
  game.gasHeldAt = -99;
}

function say(text, dur) {
  game.message = text;
  game.messageT = dur || 1.6;
}
function comment(key, vars) {
  let text = T().commentary[key] || '';
  if (vars) for (const k in vars) text = text.replace('{' + k + '}', vars[k]);
  game.commentary = text;
  game.commentaryT = 2.6;
}

// --------------------------------------------------------------- standings
function standings() {
  return karts.slice().sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.z - a.z;
  });
}
function positionOf(kart) {
  return standings().indexOf(kart) + 1;
}
function lapOf(kart) {
  return clamp(Math.floor(kart.z / trackLength) + 1, 1, TOTAL_LAPS);
}

// ------------------------------------------------------------------- items
// Weighted draw: racers at the back get stronger items, the leader mostly
// gets a defensive shield or a peel — classic kart-racer catch-up design.
function rollItem(kart) {
  const pos = positionOf(kart);
  const r = rng();
  if (pos <= 2) return r < 0.45 ? 'shield' : r < 0.8 ? 'banana' : 'sambal';
  if (pos <= 5) return r < 0.3 ? 'sambal' : r < 0.55 ? 'cannon' : r < 0.8 ? 'banana' : 'shield';
  return r < 0.42 ? 'sambal' : r < 0.78 ? 'cannon' : 'shield';
}
function giveItem(kart) {
  kart.itemRoulette = 0.7;
  kart.pendingItem = rollItem(kart);
}
function useItem(kart) {
  if (!kart.item || kart.spinT > 0) return;
  const item = kart.item;
  kart.item = null;
  if (item === 'sambal') {
    kart.boostT = Math.max(kart.boostT, 1.9);
    if (kart.isPlayer) { AudioSys.sfx('boost'); comment('boost'); }
  } else if (item === 'shield') {
    kart.shieldT = 7;
    if (kart.isPlayer) AudioSys.sfx('shield');
  } else if (item === 'banana') {
    bananas.push({ z: kart.z - SEG_LEN * 1.2, offset: kart.offset, owner: kart, age: 0 });
    if (kart.isPlayer) { AudioSys.sfx('banana'); comment('banana'); }
  } else if (item === 'cannon') {
    projectiles.push({
      z: kart.z + SEG_LEN * 0.8, offset: kart.offset,
      speed: kart.speed + MAX_SPEED * 0.55, owner: kart, life: 4,
    });
    if (kart.isPlayer) AudioSys.sfx('cannon');
  }
}
function spinOut(kart, cause) {
  if (kart.shieldT > 0) {
    kart.shieldT = 0;
    if (kart.isPlayer) { AudioSys.sfx('shield'); comment('shieldBlock'); }
    burstAtKart(kart, '#7af2d4', 16, 3);
    return false;
  }
  kart.spinT = 1.25;
  kart.boostT = 0;
  kart.driftDir = 0; kart.driftCharge = 0;
  burstAtKart(kart, '#ffd23e', 20, 4);
  if (kart.isPlayer) {
    AudioSys.sfx('hit');
    comment('spun');
    game.shake = 0.5;
  } else if (cause === 'cannon' && player && positionOf(kart) < positionOf(player)) {
    comment('hit');
  }
  return true;
}

// --------------------------------------------------------------- particles
function spawnParticle(x, y, vx, vy, life, color, size, grav) {
  if (particles.length > 420) particles.shift();
  particles.push({ x, y, vx, vy, life, maxLife: life, color, size, grav: grav || 0 });
}
function burstAtKart(kart, color, count, power) {
  const x = kart.isPlayer ? W / 2 : kart.screenX;
  const y = kart.isPlayer ? H * 0.82 : kart.screenY;
  if (!kart.isPlayer && !kart.visible) return;
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const sp = (0.3 + rng()) * 60 * (power || 3);
    spawnParticle(x, y - 10, Math.cos(a) * sp, Math.sin(a) * sp - 60,
      0.4 + rng() * 0.5, color, 2 + rng() * 3.5, 260);
  }
}
function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    p.vy += p.grav * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  // Fireworks over the night market.
  const zone = player ? findSegment(player.z).zone : ZONE_MARKET;
  if ((zone === ZONE_MARKET || game.state === 'menu') && rng() < dt * 0.55) {
    fireworks.push({
      x: W * (0.12 + rng() * 0.76), y: H * (0.1 + rng() * 0.24),
      t: 0, hue: Math.floor(rng() * 360),
    });
  }
  for (let i = fireworks.length - 1; i >= 0; i--) {
    fireworks[i].t += dt;
    if (fireworks[i].t > 1.5) fireworks.splice(i, 1);
  }
}

// ------------------------------------------------------------------- input
const keys = { left: false, right: false, gas: false, brake: false, drift: false, item: false };
let itemQueued = false;
function pressItem() { itemQueued = true; }
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  AudioSys.init();
  if (k === 'arrowleft' || k === 'a') keys.left = true;
  else if (k === 'arrowright' || k === 'd') keys.right = true;
  else if (k === 'arrowup' || k === 'w') keys.gas = true;
  else if (k === 'arrowdown' || k === 's') keys.brake = true;
  else if (k === 'shift' || k === ' ') keys.drift = true;
  else if (k === 'e' || k === 'enter') {
    if (game.state === 'menu' || game.state === 'finished') { if (k === 'enter') startCountdown(); }
    else pressItem();
  } else if (k === 'l') lang = lang === 'en' ? 'id' : 'en';
  else if (k === 'm') AudioSys.toggleMute();
  else if (k === 'p' || k === 'escape') {
    if (game.state === 'racing' || game.state === 'countdown') game.paused = !game.paused;
  }
});
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'arrowleft' || k === 'a') keys.left = false;
  else if (k === 'arrowright' || k === 'd') keys.right = false;
  else if (k === 'arrowup' || k === 'w') keys.gas = false;
  else if (k === 'arrowdown' || k === 's') keys.brake = false;
  else if (k === 'shift' || k === ' ') keys.drift = false;
});
function bindButton(id, onDown, onUp) {
  const el = document.getElementById(id);
  if (!el || !el.addEventListener) return;
  const down = (e) => { if (e && e.preventDefault) e.preventDefault(); AudioSys.init(); onDown(); };
  const up = (e) => { if (e && e.preventDefault) e.preventDefault(); if (onUp) onUp(); };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointerleave', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('touchstart', down, { passive: false });
  el.addEventListener('touchend', up, { passive: false });
}
bindButton('tLeft', () => { keys.left = true; }, () => { keys.left = false; });
bindButton('tRight', () => { keys.right = true; }, () => { keys.right = false; });
bindButton('tGas', () => { keys.gas = true; }, () => { keys.gas = false; });
bindButton('tBrake', () => { keys.brake = true; }, () => { keys.brake = false; });
bindButton('tDrift', () => { keys.drift = true; }, () => { keys.drift = false; });
bindButton('tItem', () => pressItem());
bindButton('btnLang', () => { lang = lang === 'en' ? 'id' : 'en'; });
bindButton('btnMute', () => AudioSys.toggleMute());
bindButton('btnPause', () => {
  if (game.state === 'racing' || game.state === 'countdown') game.paused = !game.paused;
});
bindButton('btnFull', () => {
  try {
    if (document.documentElement && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen();
    }
  } catch (e) { /* fullscreen is best-effort */ }
});
cv.addEventListener('pointerdown', () => {
  AudioSys.init();
  if (game.state === 'menu' || game.state === 'finished') startCountdown();
});

// ------------------------------------------------------------------ update
function accelerate(kart, accel, dt) {
  kart.speed = clamp(kart.speed + accel * dt, 0, kart.maxSpeed * (kart.boostT > 0 ? 1.34 : 1));
}

function updatePlayer(dt) {
  const p = player;
  const seg = findSegment(p.z);
  const speedPct = p.speed / MAX_SPEED;
  const dx = dt * 2.1 * Math.min(1, speedPct * 1.6 + 0.12);
  const steer = (keys.left ? -1 : 0) + (keys.right ? 1 : 0);

  if (p.spinT > 0) {
    p.spinT -= dt;
    p.spinAngle += dt * 11;
    p.speed = Math.max(0, p.speed - MAX_SPEED * 1.5 * dt);
  } else {
    p.spinAngle = 0;
    // Drift: hold drift while steering at speed. Sparks charge a turbo that
    // fires the moment drift is released; steering into the slide keeps it.
    const wantDrift = keys.drift && steer !== 0 && speedPct > 0.38;
    if (wantDrift && p.driftDir === 0) {
      p.driftDir = steer;
      p.driftCharge = 0;
      AudioSys.sfx('drift');
    }
    if (p.driftDir !== 0) {
      if (!keys.drift || speedPct < 0.25) {
        if (p.driftCharge > 0.55) {
          p.boostT = Math.max(p.boostT, 0.7 + p.driftCharge * 0.75);
          say(T().turbo, 0.9);
          AudioSys.sfx('boost');
          burstAtKart(p, '#6ee7ff', 22, 4);
        }
        p.driftDir = 0; p.driftCharge = 0;
      } else {
        p.driftCharge = Math.min(1.6, p.driftCharge + dt * (steer === p.driftDir ? 1.15 : 0.45));
        p.offset += p.driftDir * dx * 1.25;
        const sparkColor = p.driftCharge > 1.05 ? '#ff9a3e' : p.driftCharge > 0.55 ? '#6ee7ff' : '#ffe97a';
        for (let i = 0; i < 3; i++) {
          spawnParticle(W / 2 + p.driftDir * W * 0.055, H * 0.9,
            -p.driftDir * (60 + rng() * 130), -30 - rng() * 90,
            0.3 + rng() * 0.3, sparkColor, 2.4 + rng() * 2.6, 320);
        }
        if (p.driftCharge > 0.55 && p.driftCharge - dt * 1.15 <= 0.55) say(T().turboReady, 1.1);
      }
    } else {
      p.offset += steer * dx;
    }
    // Centrifugal push throws the kart wide; drifting resists most of it.
    const grip = p.driftDir !== 0 ? 0.35 : 1;
    p.offset -= dx * speedPct * seg.curve * CENTRIFUGAL * grip;

    const offroad = Math.abs(p.offset) > 1.02;
    if (p.boggedT > 0) {
      p.boggedT -= dt;
      accelerate(p, MAX_SPEED * 0.16, dt);
    } else if (keys.gas) {
      accelerate(p, MAX_SPEED * (p.boostT > 0 ? 0.85 : 0.42), dt);
    } else if (keys.brake) {
      accelerate(p, -MAX_SPEED * 0.95, dt);
    } else {
      accelerate(p, -MAX_SPEED * 0.14, dt);
    }
    if (offroad && p.speed > MAX_SPEED * 0.34) {
      accelerate(p, -MAX_SPEED * 0.85, dt);
      game.shake = Math.max(game.shake, 0.14);
      if (rng() < 0.7) {
        spawnParticle(W / 2 + (rng() - 0.5) * W * 0.14, H * 0.92,
          (rng() - 0.5) * 90, -40 - rng() * 70, 0.45, '#c9a876', 3.4, 200);
      }
    }
    if (p.boostT > 0) {
      p.boostT -= dt;
      accelerate(p, MAX_SPEED * 0.9, dt);
      for (let i = 0; i < 2; i++) {
        spawnParticle(W / 2 + (rng() - 0.5) * W * 0.05, H * 0.9,
          (rng() - 0.5) * 40, 130 + rng() * 130, 0.22, rng() < 0.5 ? '#ff8a3e' : '#ffd23e', 4.5, 0);
      }
    }
  }
  p.offset = clamp(p.offset, -2.4, 2.4);
  p.z += p.speed * dt;

  // Slipstream: sit in a rival's wake to fill the meter; a full meter (or a
  // brave pull-out alongside) converts into a slingshot boost.
  let drafting = false;
  for (const other of karts) {
    if (other === p || other.finished) continue;
    const dz = other.z - p.z;
    if (dz > SEG_LEN * 0.7 && dz < SEG_LEN * 4.2 && Math.abs(other.offset - p.offset) < 0.34 && p.speed > MAX_SPEED * 0.45) {
      drafting = true;
      break;
    }
  }
  if (drafting && p.spinT <= 0) {
    p.slipMeter = Math.min(1, p.slipMeter + dt * 0.55);
    accelerate(p, MAX_SPEED * 0.16, dt);
    if (p.slipMeter >= 1) {
      p.slipMeter = 0;
      p.boostT = Math.max(p.boostT, 1.15);
      say(T().slip + '!', 1.0);
      AudioSys.sfx('boost');
    }
  } else {
    p.slipMeter = Math.max(0, p.slipMeter - dt * 0.3);
  }
  if (itemQueued) { itemQueued = false; useItem(p); }
  checkPickups(p);
}

function updateAI(kart, dt) {
  if (kart.launchAt && game.raceTime < kart.launchAt) return; // still on the grid
  const seg = findSegment(kart.z);
  const ahead = segmentAt(seg.index + 9);
  const speedPct = kart.speed / MAX_SPEED;
  if (kart.spinT > 0) {
    kart.spinT -= dt;
    kart.spinAngle += dt * 11;
    kart.speed = Math.max(0, kart.speed - MAX_SPEED * 1.5 * dt);
    kart.z += kart.speed * dt;
    return;
  }
  kart.spinAngle = 0;
  // Target speed from the sharpest curve just ahead, scaled by skill.
  let curveAhead = 0;
  for (let i = 4; i < 22; i += 3) {
    curveAhead = Math.max(curveAhead, Math.abs(segmentAt(seg.index + i).curve));
  }
  let target = kart.maxSpeed * kart.skill;
  if (curveAhead > 2.2) target *= clamp(1.17 - curveAhead * 0.072, 0.64, 1);
  // Gentle rubber-banding keeps the pack honest without teleporting anyone:
  // far behind the player they find a little pace, far ahead they ease off.
  if (player && !kart.finished) {
    const gap = kart.z - player.z;
    if (gap < -SEG_LEN * 90) target *= 1.1;
    else if (gap < -SEG_LEN * 40) target *= 1.055;
    else if (gap > SEG_LEN * 90) target *= 0.9;
    else if (gap > SEG_LEN * 40) target *= 0.95;
  }
  if (kart.boostT > 0) { kart.boostT -= dt; target = kart.maxSpeed * 1.3; }
  if (kart.speed < target) kart.speed = Math.min(target, kart.speed + MAX_SPEED * 0.44 * dt);
  else kart.speed = Math.max(target, kart.speed - MAX_SPEED * 0.8 * dt);

  // Racing line: drift toward the inside of the coming curve, wander a
  // little for personality, and dodge karts and banana peels ahead.
  kart.wander += dt * 0.7;
  let targetOffset = clamp(-ahead.curve * 0.16, -0.62, 0.62) + Math.sin(kart.wander) * 0.14;
  for (const other of karts) {
    if (other === kart) continue;
    const dz = other.z - kart.z;
    if (dz > 0 && dz < SEG_LEN * 2.4 && Math.abs(other.offset - kart.offset) < 0.42) {
      targetOffset = other.offset + (kart.offset <= other.offset ? -0.62 : 0.62);
      if (kart.speed > other.speed && dz < SEG_LEN * 0.9) kart.speed = other.speed * 0.985;
    }
  }
  for (const b of bananas) {
    const dz = b.z - kart.z;
    if (dz > 0 && dz < SEG_LEN * 2.6 && Math.abs(b.offset - kart.offset) < 0.4 && kart.skill > 0.9) {
      targetOffset = b.offset + (kart.offset <= b.offset ? -0.7 : 0.7);
    }
  }
  const steerRate = dt * (1.15 + speedPct * 0.9);
  kart.offset += clamp(targetOffset - kart.offset, -steerRate, steerRate);
  kart.offset -= dt * speedPct * seg.curve * CENTRIFUGAL * 0.55;
  kart.offset = clamp(kart.offset, -1.25, 1.25);
  kart.z += kart.speed * dt;

  // AI item use: boosts on straights, shields when threatened, peels when
  // chased, cannons when a target is in range ahead.
  kart.itemTimer -= dt;
  if (kart.item && kart.itemTimer <= 0) {
    let use = false;
    if (kart.item === 'sambal' && curveAhead < 2.6) use = true;
    else if (kart.item === 'shield') use = kart.shieldT <= 0;
    else if (kart.item === 'banana') {
      use = karts.some((o) => o !== kart && kart.z - o.z > 0 && kart.z - o.z < SEG_LEN * 7);
    } else if (kart.item === 'cannon') {
      use = karts.some((o) => o !== kart && o.z - kart.z > SEG_LEN && o.z - kart.z < SEG_LEN * 16 &&
        Math.abs(o.offset - kart.offset) < 0.5);
    }
    if (use) { useItem(kart); kart.itemTimer = 2.5 + rng() * 4; }
    else kart.itemTimer = 0.4;
  }
  checkPickups(kart);
}

// Item boxes, banana peels and lap/finish bookkeeping shared by every kart.
function checkPickups(kart) {
  const seg = findSegment(kart.z);
  if (seg.itemRow && !kart.item && kart.itemRoulette <= 0 && kart.speed > MAX_SPEED * 0.15) {
    for (const boxOffset of [-0.55, 0, 0.55]) {
      if (Math.abs(kart.offset - boxOffset) < 0.34) {
        giveItem(kart);
        if (kart.isPlayer) AudioSys.sfx('item');
        break;
      }
    }
  }
  for (let i = bananas.length - 1; i >= 0; i--) {
    const b = bananas[i];
    if (b.owner === kart && b.age < 1.2) continue;
    if (Math.abs(b.z - kart.z) < SEG_LEN * 0.45 && Math.abs(b.offset - kart.offset) < 0.34 && kart.spinT <= 0) {
      bananas.splice(i, 1);
      spinOut(kart, 'banana');
    }
  }
}

function updateProjectiles(dt) {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const shot = projectiles[i];
    shot.z += shot.speed * dt;
    shot.life -= dt;
    // The coconut homes gently toward the nearest kart ahead of it.
    let target = null, bestDz = SEG_LEN * 18;
    for (const kart of karts) {
      if (kart === shot.owner || kart.finished) continue;
      const dz = kart.z - shot.z;
      if (dz > 0 && dz < bestDz) { bestDz = dz; target = kart; }
    }
    if (target) shot.offset += clamp(target.offset - shot.offset, -dt * 1.6, dt * 1.6);
    let dead = shot.life <= 0;
    for (const kart of karts) {
      if (kart === shot.owner) continue;
      if (Math.abs(kart.z - shot.z) < SEG_LEN * 0.5 && Math.abs(kart.offset - shot.offset) < 0.38 && kart.spinT <= 0) {
        spinOut(kart, 'cannon');
        dead = true;
        break;
      }
    }
    if (dead) projectiles.splice(i, 1);
  }
  for (const b of bananas) b.age += dt;
  bananas = bananas.filter((b) => b.age < 45);
}

// Kart-to-kart contact: a soft shove and a speed scrub, never a wall.
function resolveContacts() {
  for (let i = 0; i < karts.length; i++) {
    for (let j = i + 1; j < karts.length; j++) {
      const a = karts[i], b = karts[j];
      const dz = Math.abs(a.z - b.z);
      if (dz < SEG_LEN * 0.55 && Math.abs(a.offset - b.offset) < 0.4) {
        const push = (0.4 - Math.abs(a.offset - b.offset)) * 0.5;
        const dir = a.offset <= b.offset ? -1 : 1;
        a.offset += dir * push;
        b.offset -= dir * push;
        const slower = Math.min(a.speed, b.speed);
        if (a.speed > slower) a.speed = Math.max(slower, a.speed * 0.94);
        if (b.speed > slower) b.speed = Math.max(slower, b.speed * 0.94);
        if ((a.isPlayer || b.isPlayer) && Math.max(a.speed, b.speed) > MAX_SPEED * 0.3) {
          game.shake = Math.max(game.shake, 0.12);
        }
      }
    }
  }
}

function updateRace(dt) {
  game.raceTime += dt;
  for (const kart of karts) {
    if (kart.itemRoulette > 0) {
      kart.itemRoulette -= dt;
      if (kart.itemRoulette <= 0) {
        kart.item = kart.pendingItem;
        kart.pendingItem = null;
        if (kart.isPlayer) comment('item', { item: T().items[kart.item] });
      }
    }
    if (kart.shieldT > 0) kart.shieldT -= dt;
    const prevLap = kart.lap;
    kart.lap = lapOf(kart);
    if (!kart.finished && kart.z >= trackLength * TOTAL_LAPS) {
      kart.finished = true;
      kart.finishTime = game.raceTime;
      game.finishOrder.push(kart);
      if (kart.isPlayer) finishRace();
    }
    if (kart.isPlayer && kart.lap > prevLap && !kart.finished) {
      const lapTime = game.raceTime - game.lapStart;
      game.lastLap = lapTime;
      if (game.bestLap === null || lapTime < game.bestLap) game.bestLap = lapTime;
      game.lapStart = game.raceTime;
      AudioSys.sfx('lap');
      if (kart.lap === TOTAL_LAPS) { say(T().finalLap, 1.8); comment('finalLap'); }
    }
  }
  updatePlayer(dt);
  for (const kart of karts) if (!kart.isPlayer) updateAI(kart, dt);
  updateProjectiles(dt);
  resolveContacts();

  const pos = positionOf(player);
  if (pos !== game.playerPos) {
    game.posFlashUp = pos < game.playerPos;
    game.posFlashT = 1.1;
    if (game.raceTime > 4) {
      if (pos < game.playerPos) comment(pos === 1 ? 'leader' : 'overtake', { n: pos });
      else comment('overtaken', { n: pos });
    }
    game.prevPos = game.playerPos;
    game.playerPos = pos;
  }
  const zone = findSegment(player.z).zone;
  if (zone !== game.zoneShown && game.raceTime > 1) {
    game.zoneShown = zone;
    game.zoneBannerT = 2.4;
  }
}

function finishRace() {
  game.state = 'finished';
  game.results = standings();
  AudioSys.sfx('finish');
  say(T().finished, 2.2);
  for (let i = 0; i < 90; i++) {
    spawnParticle(rng() * W, -10 - rng() * H * 0.3, (rng() - 0.5) * 60,
      90 + rng() * 130, 1.6 + rng() * 1.4,
      ['#ffd23e', '#ff8a3e', '#0ea5a4', '#e84e7a', '#7af2d4'][i % 5], 3.4, 60);
  }
}

function updateCountdown(dt) {
  game.countdown -= dt;
  const step = Math.ceil(game.countdown - 0.6);
  if (step !== game.countdownStep && step >= 1 && step <= 3) {
    game.countdownStep = step;
    AudioSys.sfx('count');
  }
  if (keys.gas && game.gasHeldAt < -50) game.gasHeldAt = game.countdown;
  if (game.countdown <= 0.6 && game.state === 'countdown') {
    game.state = 'racing';
    game.raceTime = 0;
    game.lapStart = 0;
    say(T().go, 1.1);
    AudioSys.sfx('go');
    // Rocket start: throttle punched in the last beat before GO. Holding it
    // from the first light bogs the engine down instead.
    if (keys.gas && game.gasHeldAt <= 0.95) {
      player.boostT = 1.5;
      say(T().rocket, 1.4);
      burstAtKart(player, '#ffd23e', 26, 4);
    } else if (keys.gas && game.gasHeldAt > 2.2) {
      player.boggedT = 1.1;
      say(T().bogged, 1.4);
    }
    for (const kart of karts) {
      if (!kart.isPlayer) kart.launchAt = kart.reaction;
    }
  }
  // AI karts rev and creep; the player can shuffle on the grid a touch.
  for (const kart of karts) {
    if (kart.isPlayer) {
      kart.offset = clamp(kart.offset + ((keys.left ? -1 : 0) + (keys.right ? 1 : 0)) * dt * 0.5, -0.9, 0.9);
    }
  }
}

// ----------------------------------------------------------------- render
function project(p, cameraX, cameraY, cameraZ) {
  p.camera.x = (p.world.x || 0) - cameraX;
  p.camera.y = (p.world.y || 0) - cameraY;
  p.camera.z = (p.world.z || 0) - cameraZ;
  p.screen.scale = CAM_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(W / 2 + p.screen.scale * p.camera.x * W / 2);
  p.screen.y = Math.round(H / 2 - p.screen.scale * p.camera.y * H / 2);
  p.screen.w = Math.round(p.screen.scale * ROAD_W * W / 2);
}
function polygon(x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}
function roundRect(x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
function text(str, x, y, size, color, align, weight) {
  ctx.font = (weight || 800) + ' ' + size + 'px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
function outlinedText(str, x, y, size, fill, align) {
  ctx.font = '900 ' + size + 'px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 9);
  ctx.strokeStyle = 'rgba(24,10,40,0.85)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(str, x, y);
}

// Blend the current act's palette toward the next act near a boundary.
function currentPalette(z) {
  const seg = findSegment(z);
  const zone = seg.zone;
  const nextStart = zone === ZONE_MARKET ? zoneStarts[ZONE_SAWAH]
    : zone === ZONE_SAWAH ? zoneStarts[ZONE_BEACH] : segments.length;
  const distToNext = nextStart - seg.index;
  const blend = distToNext < 26 ? (26 - distToNext) / 26 : 0;
  if (blend <= 0) return PALETTES[zone];
  const a = PALETTES[zone], b = PALETTES[(zone + 1) % 3];
  const out = {};
  for (const k in a) out[k] = mixColor(a[k], b[k], blend);
  return out;
}

function renderBackground(pal, zone) {
  const horizon = H * 0.52;
  const grad = ctx.createLinearGradient(0, 0, 0, horizon * 1.25);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(0.55, pal.skyMid);
  grad.addColorStop(1, pal.skyBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // Stars fade in at the top of the dusk.
  ctx.fillStyle = 'rgba(255,244,214,0.8)';
  const starRng = mulberry32(777);
  for (let i = 0; i < 70; i++) {
    const sx = starRng() * W, sy = starRng() * horizon * 0.55;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(game.time * 1.7 + i));
    ctx.globalAlpha = tw * (1 - sy / (horizon * 0.6));
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // The sun sits low, drifting opposite the road's curve (parallax).
  const sunX = W * 0.5 - (game.skyOffset % 1) * W * 0.35;
  const sunY = horizon - H * 0.13;
  const sunR = H * 0.115;
  const glow = ctx.createRadialGradient(sunX, sunY, sunR * 0.2, sunX, sunY, sunR * 3.4);
  glow.addColorStop(0, 'rgba(255,190,90,0.55)');
  glow.addColorStop(1, 'rgba(255,140,60,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - sunR * 3.4, sunY - sunR * 3.4, sunR * 6.8, sunR * 6.8);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,240,0.85)';
  ctx.beginPath(); ctx.arc(sunX, sunY, sunR * 0.72, 0, Math.PI * 2); ctx.fill();
  // Layered volcano + ridge silhouettes.
  drawRidge(horizon, H * 0.2, pal.far, game.skyOffset * 0.35, 11, true);
  drawRidge(horizon, H * 0.11, pal.near, game.hillOffset * 0.6, 23, false);
  // Zone flavour on the horizon.
  if (zone === ZONE_BEACH) {
    // Sparkling sea band under the sun.
    ctx.fillStyle = 'rgba(46,90,140,0.85)';
    ctx.fillRect(0, horizon - H * 0.045, W, H * 0.05);
    ctx.fillStyle = 'rgba(255,205,110,0.9)';
    const sparkRng = mulberry32(4242);
    for (let i = 0; i < 90; i++) {
      const sx = sunX + (sparkRng() - 0.5) * W * 0.34;
      const sy = horizon - H * 0.04 + sparkRng() * H * 0.045;
      const wob = 0.5 + 0.5 * Math.sin(game.time * 3 + i * 1.7);
      ctx.globalAlpha = 0.35 + wob * 0.6;
      ctx.fillRect(sx, sy, 6 + sparkRng() * 16, 2);
    }
    ctx.globalAlpha = 1;
  } else if (zone === ZONE_SAWAH) {
    // Flooded terrace bands mirroring the sky.
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(94,180,160,0.5)' : 'rgba(240,170,110,0.42)';
      const y = horizon - H * 0.012 - i * H * 0.016;
      ctx.fillRect(0, y, W, H * 0.013);
    }
  } else {
    // Distant market rooftops with lit windows.
    ctx.fillStyle = 'rgba(30,18,54,0.9)';
    const roofRng = mulberry32(99);
    const shift = ((game.hillOffset * W * 0.4) % 90 + 90) % 90;
    for (let x = -90; x < W + 90; x += 90) {
      const bw = 62 + roofRng() * 26;
      const bh = H * (0.05 + roofRng() * 0.05);
      const bx = x - shift;
      ctx.fillRect(bx, horizon - bh, bw, bh);
      ctx.beginPath();
      ctx.moveTo(bx - 5, horizon - bh);
      ctx.lineTo(bx + bw / 2, horizon - bh - H * 0.035);
      ctx.lineTo(bx + bw + 5, horizon - bh);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,205,110,0.95)';
      for (let wy = 0; wy < 2; wy++) {
        for (let wx = 0; wx < 3; wx++) {
          if (roofRng() < 0.72) ctx.fillRect(bx + 8 + wx * (bw / 3), horizon - bh + 8 + wy * 16, 7, 9);
        }
      }
      ctx.fillStyle = 'rgba(30,18,54,0.9)';
    }
  }
  // Fireworks.
  for (const fw of fireworks) {
    const t = fw.t / 1.5;
    ctx.strokeStyle = 'hsla(' + fw.hue + ',95%,72%,' + (1 - t) + ')';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const r1 = t * H * 0.14, r2 = r1 + H * 0.028;
      ctx.beginPath();
      ctx.moveTo(fw.x + Math.cos(a) * r1, fw.y + Math.sin(a) * r1);
      ctx.lineTo(fw.x + Math.cos(a) * r2, fw.y + Math.sin(a) * r2);
      ctx.stroke();
    }
  }
  // Drifting clouds tinted by the sunset.
  ctx.fillStyle = 'rgba(255,170,140,0.34)';
  const cloudRng = mulberry32(31337);
  for (let i = 0; i < 7; i++) {
    const cw = W * (0.14 + cloudRng() * 0.16);
    let cx = (cloudRng() * 1.3 - game.skyOffset * 0.12 - game.time * 0.004) % 1.3;
    if (cx < 0) cx += 1.3;
    cx = cx * W - cw / 2;
    const cy = H * (0.06 + cloudRng() * 0.2);
    ctx.beginPath();
    ctx.ellipse(cx, cy, cw / 2, H * 0.022, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + cw * 0.22, cy - H * 0.016, cw / 3.2, H * 0.02, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}
function drawRidge(horizon, amp, color, offset, seed, volcano) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, horizon);
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const fx = i / steps;
    const n = Math.sin((fx * 6 + offset * 4 + seed) * 1.7) * 0.5
      + Math.sin((fx * 13 + offset * 7 + seed * 2) * 1.3) * 0.3
      + Math.sin((fx * 3 + offset * 2) * 2.1) * 0.45;
    let y = horizon - amp * (0.45 + n * 0.4);
    if (volcano) {
      const vx = 0.78 - (offset % 1) * 0.3;
      const d = Math.abs(fx - vx);
      if (d < 0.16) y = Math.min(y, horizon - amp * (1.55 - d * 5.2));
    }
    ctx.lineTo(fx * W, y);
  }
  ctx.lineTo(W, horizon);
  ctx.closePath();
  ctx.fill();
}

// ------------------------------------------------------- roadside sprites
// Each sprite is drawn procedurally inside a box: (x, groundY) is the base
// centre, w/h its screen size. `variant` picks colours and details.
const SPRITE_SIZE = {
  lantern: [34, 96], warung: [120, 76], festoon: [0, 0], torch: [22, 62],
  crate: [40, 34], palm: [78, 128], scarecrow: [46, 78], hut: [110, 72],
  riceTuft: [44, 30], umbrella: [74, 62], boat: [132, 66], rock: [52, 36],
  ferris: [300, 300], gantry: [0, 0], arch: [0, 0],
};
function drawSprite(type, x, groundY, w, h, variant, seg) {
  const t = game.time;
  ctx.save();
  ctx.translate(x, groundY);
  if (type === 'lantern') {
    const colors = ['#ff5e4e', '#ffb347', '#ff8fab', '#7af2d4'];
    ctx.fillStyle = '#241a38';
    ctx.fillRect(-w * 0.05, -h, w * 0.1, h);
    ctx.fillRect(-w * 0.42, -h, w * 0.84, h * 0.045);
    for (const side of [-1, 1]) {
      const lx = side * w * 0.36, ly = -h * 0.86 + Math.sin(t * 2 + variant + side) * h * 0.012;
      const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, w * 0.55);
      glow.addColorStop(0, 'rgba(255,190,90,0.5)');
      glow.addColorStop(1, 'rgba(255,150,60,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(lx - w * 0.55, ly - w * 0.55, w * 1.1, w * 1.1);
      ctx.fillStyle = colors[(variant + (side > 0 ? 1 : 0)) % 4];
      ctx.beginPath(); ctx.ellipse(lx, ly, w * 0.24, h * 0.11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(90,30,20,0.55)';
      ctx.lineWidth = Math.max(1, w * 0.03);
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.ellipse(lx, ly, Math.abs(i) * w * 0.12 + w * 0.05, h * 0.11, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffd23e';
      ctx.fillRect(lx - w * 0.03, ly + h * 0.11, w * 0.06, h * 0.09);
    }
  } else if (type === 'warung') {
    const awnings = [['#e84e3e', '#fff3cf'], ['#0ea5a4', '#fff3cf'], ['#e8a13e', '#7a2d5e'], ['#2e7ad6', '#ffffff']];
    const [c1, c2] = awnings[variant % 4];
    ctx.fillStyle = 'rgba(20,10,30,0.35)';
    ctx.beginPath(); ctx.ellipse(0, 0, w * 0.56, h * 0.09, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5e3a26';
    ctx.fillRect(-w * 0.44, -h * 0.52, w * 0.88, h * 0.52);
    ctx.fillStyle = '#ffd9a0';
    ctx.fillRect(-w * 0.38, -h * 0.48, w * 0.76, h * 0.3);
    ctx.fillStyle = '#8a5a34';
    ctx.fillRect(-w * 0.44, -h * 0.2, w * 0.88, h * 0.07);
    // Goods on the counter: jars and fruit piles.
    const goods = ['#ff8a3e', '#e84e7a', '#7ac74e', '#ffd23e', '#e83e3e'];
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = goods[(i + variant) % 5];
      ctx.beginPath();
      ctx.arc(-w * 0.32 + i * w * 0.16, -h * 0.26, w * 0.055, 0, Math.PI * 2);
      ctx.fill();
    }
    // Striped awning.
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? c2 : c1;
      const ax = -w * 0.52 + i * w * 0.173;
      ctx.beginPath();
      ctx.moveTo(ax, -h * 0.52);
      ctx.lineTo(ax + w * 0.1, -h * 0.92);
      ctx.lineTo(ax + w * 0.27, -h * 0.92);
      ctx.lineTo(ax + w * 0.173, -h * 0.52);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#3a2418';
    ctx.fillRect(-w * 0.5, -h * 0.56, w * 0.05, h * 0.56);
    ctx.fillRect(w * 0.45, -h * 0.56, w * 0.05, h * 0.56);
    // String of bulbs under the awning.
    for (let i = 0; i < 6; i++) {
      const bx = -w * 0.42 + i * w * 0.168;
      const by = -h * 0.5 + Math.sin(i * 1.1) * h * 0.02;
      ctx.fillStyle = i % 2 ? '#ffd23e' : '#ff8fab';
      ctx.beginPath(); ctx.arc(bx, by, Math.max(1.4, w * 0.022), 0, Math.PI * 2); ctx.fill();
    }
  } else if (type === 'torch') {
    ctx.fillStyle = '#4a3220';
    ctx.fillRect(-w * 0.07, -h * 0.72, w * 0.14, h * 0.72);
    const flick = Math.sin(t * 13 + variant * 7 + x * 0.01) * 0.14;
    const flame = ctx.createRadialGradient(0, -h * 0.86, 1, 0, -h * 0.86, w * 0.9);
    flame.addColorStop(0, 'rgba(255,220,130,0.95)');
    flame.addColorStop(0.45, 'rgba(255,140,50,0.75)');
    flame.addColorStop(1, 'rgba(255,90,30,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.ellipse(flick * w * 0.3, -h * 0.88, w * 0.34, h * 0.2, flick, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'crate') {
    const cols = ['#b87a44', '#9a6a3e', '#c98d52'];
    ctx.fillStyle = cols[variant % 3];
    ctx.fillRect(-w * 0.5, -h, w, h);
    ctx.strokeStyle = 'rgba(70,42,20,0.8)';
    ctx.lineWidth = Math.max(1, w * 0.045);
    ctx.strokeRect(-w * 0.5, -h, w, h);
    ctx.beginPath();
    ctx.moveTo(-w * 0.5, -h); ctx.lineTo(w * 0.5, 0);
    ctx.moveTo(w * 0.5, -h); ctx.lineTo(-w * 0.5, 0);
    ctx.stroke();
    ctx.fillStyle = '#e86a2e';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(-w * 0.26 + i * w * 0.26, -h * 1.04, w * 0.13, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (type === 'palm') {
    const lean = (variant - 1) * 0.16;
    ctx.strokeStyle = '#5e4630';
    ctx.lineWidth = Math.max(2, w * 0.09);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(lean * w * 0.4, -h * 0.55, lean * w, -h * 0.92);
    ctx.stroke();
    const topX = lean * w, topY = -h * 0.92;
    ctx.strokeStyle = '#2e8b5e';
    ctx.lineWidth = Math.max(1.6, w * 0.055);
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (0.08 + i * 0.14) + Math.sin(t * 1.3 + variant) * 0.03;
      const len = w * (0.52 + (i % 3) * 0.08);
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.quadraticCurveTo(topX + Math.cos(a) * len * 0.6, topY - Math.sin(a) * len * 0.55,
        topX + Math.cos(a) * len, topY - Math.sin(a) * len * 0.32 + h * 0.1);
      ctx.stroke();
    }
    ctx.fillStyle = '#7a5a34';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(topX + (i - 1) * w * 0.1, topY + h * 0.045, w * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (type === 'scarecrow') {
    ctx.fillStyle = '#5e4630';
    ctx.fillRect(-w * 0.045, -h * 0.94, w * 0.09, h * 0.94);
    ctx.fillRect(-w * 0.48, -h * 0.74, w * 0.96, h * 0.05);
    const sway = Math.sin(t * 1.8 + x * 0.02) * w * 0.03;
    ctx.fillStyle = '#c74e6e';
    ctx.beginPath();
    ctx.moveTo(-w * 0.24 + sway, -h * 0.78);
    ctx.lineTo(w * 0.24 + sway, -h * 0.78);
    ctx.lineTo(w * 0.34 + sway, -h * 0.3);
    ctx.lineTo(-w * 0.34 + sway, -h * 0.3);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f2d49a';
    ctx.beginPath(); ctx.arc(sway, -h * 0.86, w * 0.17, 0, Math.PI * 2); ctx.fill();
    // Caping: the wide conical farmer's hat.
    ctx.fillStyle = '#e8c97a';
    ctx.beginPath();
    ctx.moveTo(sway - w * 0.44, -h * 0.9);
    ctx.lineTo(sway, -h * 1.14);
    ctx.lineTo(sway + w * 0.44, -h * 0.9);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(150,110,50,0.7)';
    ctx.lineWidth = Math.max(1, w * 0.03);
    ctx.beginPath(); ctx.moveTo(sway - w * 0.44, -h * 0.9); ctx.lineTo(sway + w * 0.44, -h * 0.9); ctx.stroke();
    // Straw hands.
    ctx.strokeStyle = '#e8c97a';
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(side * w * 0.48, -h * 0.72);
        ctx.lineTo(side * w * (0.56 + i * 0.04), -h * (0.6 + i * 0.05));
        ctx.stroke();
      }
    }
  } else if (type === 'hut') {
    ctx.fillStyle = '#6e4a2e';
    ctx.fillRect(-w * 0.36, -h * 0.48, w * 0.72, h * 0.48);
    ctx.fillStyle = '#ffd9a0';
    ctx.fillRect(-w * 0.12, -h * 0.4, w * 0.24, h * 0.26);
    ctx.fillStyle = '#8a6a34';
    ctx.beginPath();
    ctx.moveTo(-w * 0.52, -h * 0.46);
    ctx.lineTo(0, -h * 1.02);
    ctx.lineTo(w * 0.52, -h * 0.46);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(90,64,30,0.65)';
    ctx.lineWidth = Math.max(1, w * 0.02);
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(-w * 0.52 + i * w * 0.13, -h * (0.46 + i * 0.14));
      ctx.lineTo(w * 0.52 - i * w * 0.13, -h * (0.46 + i * 0.14));
      ctx.stroke();
    }
  } else if (type === 'riceTuft') {
    ctx.strokeStyle = '#57c47e';
    ctx.lineWidth = Math.max(1.2, w * 0.045);
    for (let i = 0; i < 7; i++) {
      const bx = (i - 3) * w * 0.13;
      const sway = Math.sin(t * 2 + i + x * 0.03) * w * 0.05;
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.quadraticCurveTo(bx + sway, -h * 0.6, bx + sway * 1.8 + (i - 3) * w * 0.05, -h);
      ctx.stroke();
    }
    ctx.fillStyle = '#f2d97a';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc((i - 1.5) * w * 0.2, -h * 0.92, w * 0.05, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (type === 'umbrella') {
    const cols = [['#e84e3e', '#ffffff'], ['#0ea5a4', '#ffd23e'], ['#e84e7a', '#ffffff'], ['#2e7ad6', '#fff3cf']];
    const [c1, c2] = cols[variant % 4];
    ctx.strokeStyle = '#6e4a2e';
    ctx.lineWidth = Math.max(1.6, w * 0.045);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w * 0.08, -h * 0.78); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? c2 : c1;
      const a1 = Math.PI + (i / 6) * Math.PI;
      const a2 = Math.PI + ((i + 1) / 6) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(w * 0.08, -h * 0.98);
      ctx.lineTo(w * 0.08 + Math.cos(a1) * w * 0.52, -h * 0.98 - Math.sin(a1) * h * 0.34);
      ctx.lineTo(w * 0.08 + Math.cos(a2) * w * 0.52, -h * 0.98 - Math.sin(a2) * h * 0.34);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(120,80,40,0.4)';
    ctx.beginPath(); ctx.ellipse(w * 0.1, 0, w * 0.42, h * 0.07, 0, 0, Math.PI * 2); ctx.fill();
  } else if (type === 'boat') {
    // Jukung: a Balinese outrigger canoe with a triangular lateen sail.
    const hulls = ['#0ea5a4', '#e86a2e', '#2e7ad6'];
    const bob = Math.sin(t * 1.6 + variant * 2 + x * 0.01) * h * 0.03;
    ctx.translate(0, bob);
    ctx.fillStyle = 'rgba(46,90,140,0.55)';
    ctx.beginPath(); ctx.ellipse(0, h * 0.06, w * 0.55, h * 0.1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5e4630';
    ctx.lineWidth = Math.max(1.4, w * 0.025);
    ctx.beginPath();
    ctx.moveTo(-w * 0.2, -h * 0.28); ctx.lineTo(-w * 0.34, -h * 0.02);
    ctx.moveTo(w * 0.2, -h * 0.28); ctx.lineTo(w * 0.34, -h * 0.02);
    ctx.stroke();
    ctx.fillStyle = '#8a5a34';
    ctx.beginPath(); ctx.ellipse(0, 0, w * 0.42, h * 0.07, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = hulls[variant % 3];
    ctx.beginPath();
    ctx.moveTo(-w * 0.5, -h * 0.42);
    ctx.quadraticCurveTo(0, -h * 0.08, w * 0.5, -h * 0.42);
    ctx.lineTo(w * 0.42, -h * 0.3);
    ctx.quadraticCurveTo(0, -h * 0.02, -w * 0.42, -h * 0.3);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath();
    ctx.moveTo(0, -h * 0.36);
    ctx.lineTo(w * 0.05, -h * 1.5);
    ctx.lineTo(w * 0.44, -h * 0.4);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(150,110,70,0.8)';
    ctx.beginPath(); ctx.moveTo(0, -h * 0.36); ctx.lineTo(w * 0.05, -h * 1.5); ctx.stroke();
  } else if (type === 'rock') {
    ctx.fillStyle = '#7a6a72';
    ctx.beginPath();
    ctx.moveTo(-w * 0.5, 0); ctx.lineTo(-w * 0.34, -h * 0.72);
    ctx.lineTo(-w * 0.05, -h); ctx.lineTo(w * 0.36, -h * 0.8);
    ctx.lineTo(w * 0.5, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,220,200,0.35)';
    ctx.beginPath();
    ctx.moveTo(-w * 0.34, -h * 0.72); ctx.lineTo(-w * 0.05, -h);
    ctx.lineTo(w * 0.1, -h * 0.55); ctx.lineTo(-w * 0.18, -h * 0.42);
    ctx.closePath(); ctx.fill();
  } else if (type === 'ferris') {
    const cx = 0, cy = -h * 0.58, r = h * 0.42;
    ctx.strokeStyle = '#3a2a5e';
    ctx.lineWidth = Math.max(2, w * 0.016);
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.55, 0); ctx.lineTo(cx, cy);
    ctx.moveTo(cx + r * 0.55, 0); ctx.lineTo(cx, cy);
    ctx.stroke();
    const rot = t * 0.12 * (variant ? -1 : 1);
    ctx.strokeStyle = 'rgba(255,210,140,0.9)';
    ctx.lineWidth = Math.max(1.6, w * 0.012);
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2); ctx.stroke();
    const cabCols = ['#ff5e4e', '#ffb347', '#7af2d4', '#ff8fab', '#ffd23e', '#8ab8ff'];
    for (let i = 0; i < 10; i++) {
      const a = rot + (i / 10) * Math.PI * 2;
      const gx = cx + Math.cos(a) * r, gy = cy + Math.sin(a) * r;
      ctx.strokeStyle = 'rgba(255,210,140,0.55)';
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(gx, gy); ctx.stroke();
      ctx.fillStyle = cabCols[i % cabCols.length];
      roundRect(gx - w * 0.045, gy - h * 0.01, w * 0.09, h * 0.07, w * 0.02);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,240,200,0.95)';
      ctx.fillRect(gx - w * 0.03, gy + h * 0.008, w * 0.06, h * 0.026);
    }
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath(); ctx.arc(cx, cy, w * 0.035, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// ------------------------------------------------------------- kart sprite
// A chunky rear-view kart drawn from primitives: fat rear tyres, batik-dotted
// bodywork, spoiler, driver with patterned helmet, exhausts. `w` is the
// screen width; lean/spin/boost/shield animate the whole machine.
function drawKart(x, groundY, w, kart, opts) {
  const o = opts || {};
  const h = w * 0.78;
  const bounce = o.bounce || 0;
  ctx.save();
  ctx.translate(x, groundY + bounce);
  // Shadow.
  ctx.fillStyle = 'rgba(16,8,28,0.42)';
  ctx.beginPath(); ctx.ellipse(0, -h * 0.015, w * 0.52, h * 0.075, 0, 0, Math.PI * 2); ctx.fill();
  const spin = kart && kart.spinT > 0 ? kart.spinAngle : 0;
  const lean = (o.lean || 0) + Math.sin(spin) * 0.35;
  const squash = 1 - Math.abs(Math.sin(spin)) * 0.45;
  ctx.rotate(lean * 0.16);
  ctx.scale(squash, 1);
  const body = kart.def.body, accent = kart.def.accent, helmet = kart.def.helmet;
  // Exhaust flames when boosting.
  if (kart.boostT > 0) {
    for (const side of [-1, 1]) {
      const fl = h * (0.34 + Math.random() * 0.22);
      const grad = ctx.createLinearGradient(0, -h * 0.16, 0, -h * 0.16 + fl);
      grad.addColorStop(0, 'rgba(255,240,180,0.95)');
      grad.addColorStop(0.4, 'rgba(255,150,50,0.85)');
      grad.addColorStop(1, 'rgba(255,70,30,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(side * w * 0.17 - w * 0.045, -h * 0.17);
      ctx.lineTo(side * w * 0.17 + w * 0.045, -h * 0.17);
      ctx.lineTo(side * w * 0.17, -h * 0.17 + fl);
      ctx.closePath(); ctx.fill();
    }
  }
  // Rear tyres with hubcaps and tread hints.
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#1c1a26';
    roundRect(side * w * 0.5 - w * 0.115, -h * 0.42, w * 0.23, h * 0.42, w * 0.07);
    ctx.fill();
    ctx.fillStyle = '#2e2a3e';
    roundRect(side * w * 0.5 - w * 0.085, -h * 0.38, w * 0.17, h * 0.34, w * 0.055);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath(); ctx.arc(side * w * 0.5, -h * 0.21, w * 0.052, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1c1a26';
    ctx.beginPath(); ctx.arc(side * w * 0.5, -h * 0.21, w * 0.024, 0, Math.PI * 2); ctx.fill();
    // Front tyres peek out, turned by steering lean.
    ctx.fillStyle = '#232030';
    roundRect(side * w * 0.4 - w * 0.075 + lean * w * 0.05, -h * 0.52, w * 0.15, h * 0.3, w * 0.05);
    ctx.fill();
  }
  // Chassis and side pods.
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-w * 0.4, -h * 0.14);
  ctx.lineTo(-w * 0.34, -h * 0.46);
  ctx.lineTo(-w * 0.16, -h * 0.56);
  ctx.lineTo(w * 0.16, -h * 0.56);
  ctx.lineTo(w * 0.34, -h * 0.46);
  ctx.lineTo(w * 0.4, -h * 0.14);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = accent;
  ctx.fillRect(-w * 0.4, -h * 0.24, w * 0.8, h * 0.075);
  // Batik dot pattern across the rear panel.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(-w * 0.28 + i * w * 0.14, -h * 0.36, w * 0.026, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-w * 0.21 + i * w * 0.14, -h * 0.29, w * 0.018, 0, Math.PI * 2);
    ctx.fill();
  }
  // Number plate.
  ctx.fillStyle = '#fff8e8';
  roundRect(-w * 0.1, -h * 0.47, w * 0.2, h * 0.17, w * 0.03);
  ctx.fill();
  text(String((kart.gridSlot || 0) + 1), 0, -h * 0.385, h * 0.15, '#2a1e3e');
  // Exhaust pipes.
  ctx.fillStyle = '#9aa2b5';
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.arc(side * w * 0.17, -h * 0.17, w * 0.042, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3a3f52';
    ctx.beginPath(); ctx.arc(side * w * 0.17, -h * 0.17, w * 0.026, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9aa2b5';
  }
  // Spoiler wing on twin struts.
  ctx.fillStyle = '#241e38';
  ctx.fillRect(-w * 0.2, -h * 0.78, w * 0.045, h * 0.24);
  ctx.fillRect(w * 0.155, -h * 0.78, w * 0.045, h * 0.24);
  ctx.fillStyle = body;
  roundRect(-w * 0.44, -h * 0.88, w * 0.88, h * 0.11, w * 0.035);
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.fillRect(-w * 0.44, -h * 0.88, w * 0.88, h * 0.035);
  ctx.fillStyle = body;
  ctx.fillRect(-w * 0.46, -h * 0.94, w * 0.035, h * 0.17);
  ctx.fillRect(w * 0.425, -h * 0.94, w * 0.035, h * 0.17);
  // Seat, driver torso and arms reaching for the wheel.
  ctx.fillStyle = '#2e2444';
  roundRect(-w * 0.17, -h * 0.74, w * 0.34, h * 0.3, w * 0.06);
  ctx.fill();
  ctx.fillStyle = accent;
  roundRect(-w * 0.14, -h * 0.82, w * 0.28, h * 0.3, w * 0.07);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = w * 0.075;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * w * 0.13, -h * 0.74);
    ctx.quadraticCurveTo(side * w * 0.26, -h * 0.66, side * w * 0.17 + lean * w * 0.04, -h * 0.58);
    ctx.stroke();
  }
  // Helmet with visor stripe and batik band.
  const helmY = -h * 0.95 + Math.sin(game.time * 9 + (kart.gridSlot || 0)) * h * 0.008;
  ctx.fillStyle = helmet;
  ctx.beginPath(); ctx.arc(lean * w * 0.03, helmY, w * 0.155, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(lean * w * 0.03, helmY, w * 0.155, Math.PI * 1.08, Math.PI * 1.92); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillRect(lean * w * 0.03 - w * 0.155, helmY - h * 0.028, w * 0.31, h * 0.045);
  ctx.fillStyle = 'rgba(30,20,50,0.9)';
  roundRect(lean * w * 0.03 - w * 0.11, helmY + h * 0.03, w * 0.22, h * 0.055, w * 0.025);
  ctx.fill();
  // Coconut shield bubble.
  if (kart.shieldT > 0) {
    const pulse = 1 + Math.sin(game.time * 6) * 0.03;
    ctx.strokeStyle = 'rgba(122,242,212,0.9)';
    ctx.lineWidth = Math.max(2, w * 0.016);
    ctx.fillStyle = 'rgba(122,242,212,0.13)';
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.48, w * 0.58 * pulse, h * 0.56 * pulse, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(-w * 0.3, -h * 0.82, w * 0.12, h * 0.05, -0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Name tag for rivals (drawn unrotated, above the kart).
  if (o.nameTag && w > 34) {
    const label = kart.name;
    ctx.font = '800 ' + Math.max(11, w * 0.11) + 'px "Trebuchet MS", sans-serif';
    const tw = ctx.measureText(label).width + 14;
    ctx.fillStyle = 'rgba(20,12,38,0.72)';
    roundRect(x - tw / 2, groundY - h * 1.22, tw, Math.max(17, w * 0.16), 7);
    ctx.fill();
    text(label, x, groundY - h * 1.22 + Math.max(17, w * 0.16) / 2, Math.max(11, w * 0.11), '#fff3cf');
  }
}

function drawItemBox(x, y, size) {
  const bob = Math.sin(game.time * 3.2 + x * 0.01) * size * 0.08;
  ctx.save();
  ctx.translate(x, y + bob);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, size * 1.15);
  glow.addColorStop(0, 'rgba(255,210,80,0.5)');
  glow.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-size * 1.15, -size * 1.15, size * 2.3, size * 2.3);
  const squash = 0.82 + Math.abs(Math.sin(game.time * 2.4 + x * 0.02)) * 0.18;
  ctx.scale(squash, 1);
  const grad = ctx.createLinearGradient(0, -size / 2, 0, size / 2);
  grad.addColorStop(0, '#ffe97a');
  grad.addColorStop(0.55, '#ffb347');
  grad.addColorStop(1, '#ff8a3e');
  ctx.fillStyle = grad;
  roundRect(-size / 2, -size / 2, size, size, size * 0.18);
  ctx.fill();
  ctx.strokeStyle = '#fff3cf';
  ctx.lineWidth = Math.max(1.6, size * 0.06);
  roundRect(-size / 2, -size / 2, size, size, size * 0.18);
  ctx.stroke();
  outlinedText('?', 0, size * 0.03, size * 0.72, '#ffffff');
  ctx.restore();
}

function drawBanana(x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(16,8,28,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 0, size * 0.5, size * 0.14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = size * 0.2;
  ctx.lineCap = 'round';
  for (const a of [-0.9, -0.3, 0.35, 0.95]) {
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.12);
    ctx.quadraticCurveTo(Math.sin(a) * size * 0.4, -size * 0.5,
      Math.sin(a) * size * 0.62, -size * 0.78);
    ctx.stroke();
  }
  ctx.fillStyle = '#7a5a1e';
  ctx.fillRect(-size * 0.07, -size * 0.3, size * 0.14, size * 0.2);
  ctx.restore();
}

function drawCoconutShot(x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, size * 1.5);
  glow.addColorStop(0, 'rgba(255,170,80,0.55)');
  glow.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-size * 1.5, -size * 1.5, size * 3, size * 3);
  ctx.fillStyle = '#6e4a2e';
  ctx.beginPath(); ctx.arc(0, 0, size * 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a6240';
  ctx.beginPath(); ctx.arc(-size * 0.14, -size * 0.16, size * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2418';
  for (const [dx, dy] of [[-0.16, -0.1], [0.14, -0.14], [0, 0.14]]) {
    ctx.beginPath(); ctx.arc(dx * size, dy * size, size * 0.07, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Arches, the start gantry and festoon light strings span the road, so they
// are drawn from the segment's projected road edges rather than as sprites.
function drawSpan(seg, type, variant) {
  const x1 = seg.p1.screen.x, y1 = seg.p1.screen.y, w1 = seg.p1.screen.w;
  const scale = seg.p1.screen.scale;
  const postH = scale * 1650 * H / 2;
  if (postH < 6 || postH > H * 1.6) return;
  if (type === 'festoon') {
    const lx = x1 - w1 * 1.35, rx = x1 + w1 * 1.35;
    const topY = y1 - postH * 0.82;
    ctx.strokeStyle = 'rgba(30,20,50,0.75)';
    ctx.lineWidth = Math.max(1, postH * 0.008);
    ctx.beginPath();
    ctx.moveTo(lx, topY);
    ctx.quadraticCurveTo(x1, topY + postH * 0.24, rx, topY);
    ctx.stroke();
    const bulbCols = ['#ffd23e', '#ff8fab', '#7af2d4', '#ffb347'];
    const bulbs = 13;
    for (let i = 0; i < bulbs; i++) {
      const t = i / (bulbs - 1);
      const bx = lerp(lx, rx, t);
      const by = topY + Math.sin(t * Math.PI) * postH * 0.12 + postH * 0.02;
      ctx.fillStyle = bulbCols[(i + variant) % 4];
      ctx.beginPath();
      ctx.arc(bx, by, Math.max(1.3, postH * 0.016), 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  const lx = x1 - w1 * 1.22, rx = x1 + w1 * 1.22;
  const topY = y1 - postH;
  ctx.fillStyle = '#2a1e44';
  const postW = Math.max(2, w1 * 0.045);
  ctx.fillRect(lx - postW / 2, topY, postW, postH);
  ctx.fillRect(rx - postW / 2, topY, postW, postH);
  // Banner beam with batik trim.
  const beamH = postH * 0.17;
  ctx.fillStyle = type === 'gantry' ? '#173f3e' : '#5e2a4e';
  ctx.fillRect(lx - postW, topY, (rx - lx) + postW * 2, beamH);
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(lx - postW, topY + beamH - Math.max(2, beamH * 0.12), (rx - lx) + postW * 2, Math.max(2, beamH * 0.12));
  const label = type === 'gantry' ? 'BALAP NUSA' : T().zones[variant];
  if (beamH > 13) {
    text(label, x1, topY + beamH / 2, Math.min(beamH * 0.62, W * 0.035), '#fff3cf');
  }
  // Pennant flags along the beam.
  const flagCols = ['#e84e3e', '#ffd23e', '#0ea5a4', '#e84e7a', '#ffb347'];
  const flags = 12;
  for (let i = 0; i < flags; i++) {
    const fx = lerp(lx, rx, (i + 0.5) / flags);
    ctx.fillStyle = flagCols[i % flagCols.length];
    ctx.beginPath();
    ctx.moveTo(fx - postH * 0.035, topY + beamH);
    ctx.lineTo(fx + postH * 0.035, topY + beamH);
    ctx.lineTo(fx, topY + beamH + postH * 0.09);
    ctx.closePath(); ctx.fill();
  }
  if (type === 'gantry') {
    // Start lights hanging under the beam.
    const lights = game.state === 'countdown'
      ? clamp(3 - Math.floor(game.countdown - 0.6), 0, 3)
      : game.state === 'racing' && game.raceTime < 1.2 ? 0 : -1;
    for (let i = 0; i < 3; i++) {
      const cx = x1 + (i - 1) * postH * 0.17;
      const cy = topY + beamH + postH * 0.13;
      const r = postH * 0.062;
      ctx.fillStyle = '#1c1430';
      ctx.beginPath(); ctx.arc(cx, cy, r * 1.25, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = lights === 0 ? '#3ee86e' : i < lights ? '#ff4e3e' : '#4a4258';
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    }
  }
}

// ------------------------------------------------------------ world render
function renderSegment(seg, pal) {
  const p1 = seg.p1.screen, p2 = seg.p2.screen;
  const alt = Math.floor(seg.index / RUMBLE) % 2 === 0;
  // Ground fills the whole width; the act palette gives it character.
  ctx.fillStyle = alt ? pal.groundA : pal.groundB;
  ctx.fillRect(0, p2.y, W, p1.y - p2.y);
  if (seg.zone === ZONE_SAWAH) {
    // Flooded paddy sheen strips beside the road.
    ctx.fillStyle = alt ? 'rgba(140,220,200,0.20)' : 'rgba(255,190,120,0.16)';
    ctx.fillRect(0, p2.y, Math.max(0, p1.x - p1.w * 1.25), p1.y - p2.y);
    ctx.fillRect(p1.x + p1.w * 1.25, p2.y, W, p1.y - p2.y);
  } else if (seg.zone === ZONE_BEACH) {
    // Wet-sand shine and a foam edge creeping in from the sides.
    ctx.fillStyle = 'rgba(255,240,210,0.28)';
    const foam = (Math.sin(game.time * 1.4 + seg.index * 0.35) * 0.5 + 0.5) * p1.w * 0.5;
    ctx.fillRect(0, p2.y, Math.max(0, p1.x - p1.w * 1.7 - foam), p1.y - p2.y);
    ctx.fillRect(p1.x + p1.w * 1.7 + foam, p2.y, W, p1.y - p2.y);
  } else if (seg.zone === ZONE_MARKET && alt) {
    // Warm light pooling on the market ground.
    ctx.fillStyle = 'rgba(255,170,80,0.07)';
    ctx.fillRect(0, p2.y, W, p1.y - p2.y);
  }
  const r1 = p1.w / 7.5, r2 = p2.w / 7.5;
  polygon(p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y,
    alt ? pal.rumbleA : pal.rumbleB);
  polygon(p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y,
    alt ? pal.rumbleA : pal.rumbleB);
  polygon(p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y,
    alt ? pal.roadA : pal.roadB);
  // Start/finish checkerboard across the line.
  if (seg.index < 2) {
    const cols = 10;
    for (let i = 0; i < cols; i++) {
      const fx1 = -1 + (i / cols) * 2, fx2 = -1 + ((i + 1) / cols) * 2;
      polygon(p1.x + fx1 * p1.w, p1.y, p1.x + fx2 * p1.w, p1.y,
        p2.x + fx2 * p2.w, p2.y, p2.x + fx1 * p2.w, p2.y,
        (i + seg.index) % 2 ? '#241e38' : '#fff8e8');
    }
  } else if (alt) {
    // Lane dashes.
    const lw1 = p1.w * 0.018, lw2 = p2.w * 0.018;
    for (let lane = 1; lane < LANES; lane++) {
      const lx1 = p1.x - p1.w + (2 * p1.w * lane) / LANES;
      const lx2 = p2.x - p2.w + (2 * p2.w * lane) / LANES;
      polygon(lx1 - lw1, p1.y, lx1 + lw1, p1.y, lx2 + lw2, p2.y, lx2 - lw2, p2.y, pal.lane);
    }
  }
  if (seg.fog > 0.01) {
    ctx.globalAlpha = seg.fog;
    ctx.fillStyle = pal.fog;
    ctx.fillRect(0, p2.y, W, p1.y - p2.y);
    ctx.globalAlpha = 1;
  }
}

function renderWorld(cameraZ, cameraOffset, forceZone) {
  cameraZ = ((cameraZ % trackLength) + trackLength) % trackLength;
  const baseSeg = findSegment(cameraZ);
  const basePct = ((cameraZ % SEG_LEN) + SEG_LEN) % SEG_LEN / SEG_LEN;
  const playerSeg = findSegment(player ? player.z : cameraZ);
  const playerPct = (((player ? player.z : cameraZ) % SEG_LEN) + SEG_LEN) % SEG_LEN / SEG_LEN;
  const playerY = lerp(playerSeg.p1.world.y, playerSeg.p2.world.y, playerPct);
  const pal = forceZone != null ? PALETTES[forceZone] : currentPalette(cameraZ);
  renderBackground(pal, forceZone != null ? forceZone : baseSeg.zone);

  let maxY = H;
  let x = 0, dx = -(baseSeg.curve * basePct);
  const shakeX = game.shake > 0 ? (Math.random() - 0.5) * game.shake * 26 : 0;
  const shakeY = game.shake > 0 ? (Math.random() - 0.5) * game.shake * 16 : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);

  for (let n = 0; n < DRAW_DIST; n++) {
    const seg = segmentAt(baseSeg.index + n);
    seg.looped = seg.index < baseSeg.index;
    seg.fog = Math.pow(n / DRAW_DIST, 2) * (FOG_DENSITY / 6.2);
    seg.clip = maxY;
    const camZ = cameraZ - (seg.looped ? trackLength : 0);
    project(seg.p1, cameraOffset * ROAD_W - x, playerY + CAM_H, camZ);
    project(seg.p2, cameraOffset * ROAD_W - x - dx, playerY + CAM_H, camZ);
    x += dx;
    dx += seg.curve;
    if (seg.p1.camera.z <= CAM_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxY) {
      seg.hidden = true;
      continue;
    }
    seg.hidden = false;
    renderSegment(seg, pal);
    maxY = seg.p1.screen.y;
  }

  // Sprites, item boxes, hazards and rival karts, far to near.
  for (let n = DRAW_DIST - 1; n > 0; n--) {
    const seg = segmentAt(baseSeg.index + n);
    if (seg.hidden) continue;
    const scale = seg.p1.screen.scale;
    for (const spr of seg.sprites) {
      if (spr.type === 'festoon' || spr.type === 'gantry' || spr.type === 'arch') {
        drawSpan(seg, spr.type, spr.variant);
        continue;
      }
      const size = SPRITE_SIZE[spr.type];
      const destW = size[0] * scale * W * 3.4;
      const destH = size[1] * scale * W * 3.4;
      if (destW < 2 || destW > W * 1.7) continue;
      const destX = seg.p1.screen.x + scale * spr.offset * ROAD_W * W / 2;
      const destY = seg.p1.screen.y;
      if (destY - destH > seg.clip + destH * 0.4) continue;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, seg.clip);
      ctx.clip();
      drawSprite(spr.type, destX, destY, destW, destH, spr.variant, seg);
      ctx.restore();
    }
    if (seg.itemRow) {
      for (const boxOffset of [-0.55, 0, 0.55]) {
        const bx = seg.p1.screen.x + scale * boxOffset * ROAD_W * W / 2;
        const by = seg.p1.screen.y - scale * 1050 * H / 2;
        const size = clamp(scale * W * 150, 3, W * 0.065);
        if (by < seg.clip && size > 4) drawItemBox(bx, by, size);
      }
    }
    // Banana peels and cannon shots that live on this segment.
    const segStart = seg.index * SEG_LEN;
    for (const b of bananas) {
      const bz = ((b.z % trackLength) + trackLength) % trackLength;
      if (Math.floor(bz / SEG_LEN) === seg.index) {
        const bx = seg.p1.screen.x + scale * b.offset * ROAD_W * W / 2;
        const size = clamp(scale * W * 170, 3, W * 0.06);
        if (size > 4) drawBanana(bx, seg.p1.screen.y, size);
      }
    }
    for (const shot of projectiles) {
      const sz = ((shot.z % trackLength) + trackLength) % trackLength;
      if (Math.floor(sz / SEG_LEN) === seg.index) {
        const sx = seg.p1.screen.x + scale * shot.offset * ROAD_W * W / 2;
        const sy = seg.p1.screen.y - scale * 950 * H / 2;
        const size = clamp(scale * W * 160, 3, W * 0.055);
        if (size > 4) drawCoconutShot(sx, sy, size);
      }
    }
    for (const kart of karts) {
      if (kart.isPlayer && game.state !== 'menu' && game.shot !== 'cover') continue;
      const kz = ((kart.z % trackLength) + trackLength) % trackLength;
      if (Math.floor(kz / SEG_LEN) !== seg.index) continue;
      const pct = (kz % SEG_LEN) / SEG_LEN;
      const kScale = lerp(seg.p1.screen.scale, seg.p2.screen.scale, pct);
      const destX = lerp(seg.p1.screen.x, seg.p2.screen.x, pct) +
        kScale * kart.offset * ROAD_W * W / 2;
      const destY = lerp(seg.p1.screen.y, seg.p2.screen.y, pct);
      const destW = 62 * kScale * W * 3.4;
      kart.screenX = destX; kart.screenY = destY; kart.screenW = destW;
      kart.visible = destW > 6 && destY < seg.clip + destW * 0.3;
      if (!kart.visible || destW > W * 0.85) continue;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, Math.min(H, seg.clip + destW * 0.12));
      ctx.clip();
      drawKart(destX, destY, destW, kart, {
        lean: clamp(-seg.curve * 0.1, -0.5, 0.5),
        bounce: Math.abs(Math.sin(game.time * 14 + kart.gridSlot * 2)) * destW * 0.012 *
          (kart.speed / MAX_SPEED),
        nameTag: !kart.isPlayer && game.state !== 'menu',
      });
      ctx.restore();
    }
  }

  // The player's own kart, big at the bottom centre, leaning with steering.
  if (game.state !== 'menu' && game.state !== 'finished' && game.shot !== 'cover' && player) {
    const speedPct = player.speed / MAX_SPEED;
    const steer = (keys.left ? -1 : 0) + (keys.right ? 1 : 0);
    const lean = player.driftDir !== 0 ? player.driftDir * 0.85 : steer * 0.55;
    const kartW = Math.min(W * 0.3, H * 0.62);
    const bob = Math.abs(Math.sin(game.time * 16)) * H * 0.006 * speedPct;
    drawKart(W / 2, H * 0.985, kartW, player, { lean, bounce: -bob });
    player.screenX = W / 2; player.screenY = H * 0.9; player.screenW = kartW;
    player.visible = true;
  }
  ctx.restore();

  // Speed lines at boost velocity.
  if (player && player.boostT > 0 && game.state === 'racing') {
    ctx.strokeStyle = 'rgba(255,240,210,0.4)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 12; i++) {
      const side = i % 2 ? -1 : 1;
      const ly = (i * 67 + game.time * 900) % H;
      const lx = side < 0 ? W * 0.03 + (i % 3) * W * 0.03 : W * 0.97 - (i % 3) * W * 0.03;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + side * W * 0.012, ly + H * 0.09);
      ctx.stroke();
    }
  }
  // Particles above the world, below the HUD.
  for (const p of particles) {
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// --------------------------------------------------------------------- HUD
function panel(x, y, w, h, alpha) {
  ctx.fillStyle = 'rgba(22,13,42,' + (alpha == null ? 0.62 : alpha) + ')';
  roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,120,0.35)';
  ctx.lineWidth = 1.4;
  roundRect(x, y, w, h, 12);
  ctx.stroke();
}
function drawMinimap(x, y, size) {
  panel(x, y, size, size, 0.5);
  const pad = size * 0.1;
  ctx.strokeStyle = 'rgba(255,243,207,0.85)';
  ctx.lineWidth = Math.max(2, size * 0.035);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  minimapPts.forEach((p, i) => {
    const px = x + pad + p.x * (size - pad * 2);
    const py = y + pad + p.y * (size - pad * 2);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.closePath(); ctx.stroke();
  for (const kart of karts) {
    const idx = Math.floor((((kart.z % trackLength) + trackLength) % trackLength) / SEG_LEN) % segments.length;
    const p = minimapPts[idx];
    const px = x + pad + p.x * (size - pad * 2);
    const py = y + pad + p.y * (size - pad * 2);
    ctx.fillStyle = kart.isPlayer ? '#ffffff' : kart.def.body;
    ctx.beginPath(); ctx.arc(px, py, kart.isPlayer ? size * 0.045 : size * 0.032, 0, Math.PI * 2); ctx.fill();
    if (kart.isPlayer) {
      ctx.strokeStyle = '#ffd23e';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(px, py, size * 0.062, 0, Math.PI * 2); ctx.stroke();
    }
  }
}
function drawItemIcon(item, cx, cy, size) {
  ctx.save();
  ctx.translate(cx, cy);
  if (item === 'sambal') {
    // A fiery chilli.
    ctx.fillStyle = '#e83e3e';
    ctx.beginPath();
    ctx.moveTo(-size * 0.32, -size * 0.3);
    ctx.quadraticCurveTo(size * 0.42, -size * 0.1, size * 0.3, size * 0.42);
    ctx.quadraticCurveTo(size * 0.05, size * 0.1, -size * 0.2, size * 0.28);
    ctx.quadraticCurveTo(-size * 0.42, 0, -size * 0.32, -size * 0.3);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#2e8b5e';
    ctx.lineWidth = size * 0.09;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-size * 0.32, -size * 0.3);
    ctx.quadraticCurveTo(-size * 0.2, -size * 0.52, size * 0.05, -size * 0.5);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,180,80,0.9)';
    ctx.beginPath();
    ctx.ellipse(size * 0.05, size * 0.05, size * 0.1, size * 0.2, 0.7, 0, Math.PI * 2);
    ctx.fill();
  } else if (item === 'shield') {
    ctx.fillStyle = '#6e4a2e';
    ctx.beginPath(); ctx.arc(0, size * 0.06, size * 0.36, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a6240';
    ctx.beginPath(); ctx.arc(-size * 0.12, -size * 0.06, size * 0.22, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(122,242,212,0.95)';
    ctx.lineWidth = size * 0.06;
    ctx.beginPath(); ctx.arc(0, 0, size * 0.46, 0, Math.PI * 2); ctx.stroke();
  } else if (item === 'banana') {
    drawBanana(0, size * 0.42, size * 0.95);
  } else if (item === 'cannon') {
    drawCoconutShot(0, 0, size * 0.95);
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = size * 0.07;
    ctx.lineCap = 'round';
    for (const dy of [-0.22, 0, 0.22]) {
      ctx.beginPath();
      ctx.moveTo(-size * 0.52, dy * size);
      ctx.lineTo(-size * 0.34, dy * size);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function renderHUD() {
  const t = T();
  const u = Math.min(W, H * 2.2) / 100;   // HUD unit, scales with the screen
  // Top-left: lap, progress, clocks.
  const pw = u * 33, ph = u * 19.5;
  panel(u * 1.6, u * 1.6, pw, ph);
  text(t.lap, u * 4, u * 5.4, u * 3.4, '#ffb37a', 'left');
  outlinedText(player.lap + '/' + TOTAL_LAPS, u * 13.5, u * 5.6, u * 6.4, '#ffffff', 'left');
  const prog = clamp(player.z / (trackLength * TOTAL_LAPS), 0, 1);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(u * 4, u * 9.6, pw - u * 4.8, u * 1.7, u * 0.85); ctx.fill();
  const grad = ctx.createLinearGradient(u * 4, 0, u * 4 + pw, 0);
  grad.addColorStop(0, '#0ea5a4'); grad.addColorStop(1, '#ffd23e');
  ctx.fillStyle = grad;
  if (prog > 0.01) { roundRect(u * 4, u * 9.6, (pw - u * 4.8) * prog, u * 1.7, u * 0.85); ctx.fill(); }
  text(t.time + ' ' + fmtTime(game.raceTime), u * 4, u * 13.4, u * 2.9, '#fff3cf', 'left');
  text(t.best + ' ' + fmtTime(game.bestLap), u * 4, u * 17.2, u * 2.9, '#7af2d4', 'left');

  // Top-right: position with an overtake flash, plus the speedometer.
  const posW = u * 26;
  const flash = game.posFlashT > 0 ? Math.sin(game.posFlashT * 14) * 0.5 + 0.5 : 0;
  panel(W - posW - u * 1.6, u * 1.6, posW, ph);
  if (flash > 0) {
    ctx.fillStyle = game.posFlashUp ? 'rgba(62,232,110,' + flash * 0.35 + ')' : 'rgba(255,78,62,' + flash * 0.35 + ')';
    roundRect(W - posW - u * 1.6, u * 1.6, posW, ph, 12); ctx.fill();
  }
  text(t.pos, W - posW + u * 1.2, u * 5.4, u * 3.4, '#ffb37a', 'left');
  outlinedText(game.playerPos + '/8', W - u * 3.4, u * 5.8, u * 7.2,
    game.playerPos === 1 ? '#ffd23e' : '#ffffff', 'right');
  const kmh = Math.round((player.speed / MAX_SPEED) * 118);
  text(kmh + ' km/h', W - u * 3.4, u * 15.2, u * 4.4, player.boostT > 0 ? '#ffd23e' : '#fff3cf', 'right');
  if (player.shieldT > 0) text('◉ ' + Math.ceil(player.shieldT) + 's', W - posW + u * 1.2, u * 15.2, u * 3.4, '#7af2d4', 'left');

  // Bottom-left: live minimap.
  const mapSize = Math.min(H * 0.34, u * 24);
  drawMinimap(u * 1.6, H - mapSize - u * 1.6, mapSize);

  // Bottom-right: item slot (roulette spins while a pickup settles).
  const slot = Math.min(H * 0.24, u * 17);
  const sx = W - slot - u * 2, sy = H - slot - u * 3.4;
  panel(sx, sy, slot, slot, 0.66);
  if (player.itemRoulette > 0) {
    const spinItem = ITEM_TYPES[Math.floor(game.time * 14) % ITEM_TYPES.length];
    drawItemIcon(spinItem, sx + slot / 2, sy + slot / 2, slot * 0.72);
  } else if (player.item) {
    const pulse = 1 + Math.sin(game.time * 5) * 0.05;
    drawItemIcon(player.item, sx + slot / 2, sy + slot / 2, slot * 0.72 * pulse);
    text(t.items[player.item], sx + slot, sy + slot + u * 1.9, u * 2.9, '#ffd23e', 'right');
  } else {
    outlinedText('?', sx + slot / 2, sy + slot / 2, slot * 0.55, 'rgba(255,243,207,0.4)');
    if (game.raceTime > 2 && game.raceTime < 14) {
      text(t.itemHint, sx + slot / 2, sy + slot + u * 1.9, u * 2.9, '#fff3cf');
    }
  }

  // Slipstream meter hugs the player kart.
  if (player.slipMeter > 0.03) {
    const mw = W * 0.17, mx = W / 2 - mw / 2, my = H * 0.735;
    ctx.fillStyle = 'rgba(22,13,42,0.6)';
    roundRect(mx, my, mw, u * 2.5, u * 1.25); ctx.fill();
    const sg = ctx.createLinearGradient(mx, 0, mx + mw, 0);
    sg.addColorStop(0, '#6ee7ff'); sg.addColorStop(1, '#ffffff');
    ctx.fillStyle = sg;
    roundRect(mx, my, mw * player.slipMeter, u * 2.5, u * 1.25); ctx.fill();
    text(t.slip, W / 2, my - u * 2.2, u * 2.8, '#bdf3ff');
  }
  // Drift charge cue.
  if (player.driftDir !== 0 && player.driftCharge > 0.12) {
    const ready = player.driftCharge > 0.55;
    outlinedText(ready ? t.turboReady : 'DRIFT…', W / 2, H * 0.6, u * 3.4,
      ready ? '#6ee7ff' : 'rgba(255,243,207,0.9)');
  }
  // Centre message, commentary ticker and act banner.
  if (game.messageT > 0) {
    const scaleIn = clamp(1.6 - game.messageT, 0, 1);
    const fit = (W * 0.9) / Math.max(6, game.message.length * 0.62);
    outlinedText(game.message, W / 2, H * 0.3, Math.min(u * (7 + scaleIn * 3), fit, H * 0.17), '#ffd23e');
  }
  if (game.commentaryT > 0) {
    ctx.globalAlpha = clamp(game.commentaryT, 0, 1);
    panel(W / 2 - u * 30, H - u * 8.6, u * 60, u * 6.2, 0.55);
    text(game.commentary, W / 2, H - u * 5.5, u * 3.5, '#fff3cf');
    ctx.globalAlpha = 1;
  }
  if (game.zoneBannerT > 0) {
    ctx.globalAlpha = clamp(game.zoneBannerT, 0, 1);
    outlinedText(t.zones[findSegment(player.z).zone], W / 2, H * 0.16, u * 5.2, '#fff3cf');
    ctx.globalAlpha = 1;
  }
  if (game.paused) {
    ctx.fillStyle = 'rgba(16,8,32,0.55)';
    ctx.fillRect(0, 0, W, H);
    outlinedText('❚❚', W / 2, H * 0.44, u * 11, '#ffffff');
    text(lang === 'en' ? 'PAUSED — P to resume' : 'JEDA — P untuk lanjut', W / 2, H * 0.58, u * 4, '#fff3cf');
  }
}

function renderCountdown() {
  const t = T();
  const step = Math.ceil(game.countdown - 0.6);
  const u = Math.min(W, H * 2.2) / 100;
  // Gantry light cluster.
  const cy = H * 0.24, r = u * 4.6;
  panel(W / 2 - u * 19, cy - u * 7.5, u * 38, u * 15, 0.7);
  for (let i = 0; i < 3; i++) {
    const cx = W / 2 + (i - 1) * u * 11;
    const lit = 3 - step > i;
    ctx.fillStyle = '#1c1430';
    ctx.beginPath(); ctx.arc(cx, cy, r * 1.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = lit ? '#ff4e3e' : '#4a4258';
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    if (lit) {
      ctx.fillStyle = 'rgba(255,120,100,0.35)';
      ctx.beginPath(); ctx.arc(cx, cy, r * 1.7, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (step >= 1 && step <= 3) {
    outlinedText(String(step), W / 2, H * 0.44, u * 15, '#ffffff');
  }
  text(lang === 'en' ? 'Hold GAS on GO for a rocket start!' : 'Gas tepat saat JALAN untuk start roket!',
    W / 2, H * 0.6, u * 3.8, '#fff3cf');
  renderHUD();
}

// -------------------------------------------------------------- menu scene
function renderMenu() {
  const t = T();
  // Camera sits behind the grid looking up the market straight.
  renderWorld(-SEG_LEN * 18, 0, ZONE_MARKET);
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, 'rgba(18,8,38,0.62)');
  grad.addColorStop(0.42, 'rgba(18,8,38,0.08)');
  grad.addColorStop(0.78, 'rgba(18,8,38,0.05)');
  grad.addColorStop(1, 'rgba(18,8,38,0.55)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  const titleSize = Math.min(W * 0.105, H * 0.21);
  // Layered sunset title with a batik underline flourish.
  ctx.save();
  ctx.shadowColor = 'rgba(255,120,50,0.75)';
  ctx.shadowBlur = titleSize * 0.22;
  outlinedText('BALAP NUSA', W / 2, H * 0.185, titleSize, '#ffd23e');
  ctx.restore();
  text(t.subtitle, W / 2, H * 0.185 + titleSize * 0.72, Math.min(W * 0.026, H * 0.052), '#fff3cf');
  const uw = Math.min(W * 0.52, titleSize * 6.4);
  const uy = H * 0.185 + titleSize * 1.02;
  const ug = ctx.createLinearGradient(W / 2 - uw / 2, 0, W / 2 + uw / 2, 0);
  ug.addColorStop(0, '#0ea5a4'); ug.addColorStop(0.5, '#ffd23e'); ug.addColorStop(1, '#e84e7a');
  ctx.fillStyle = ug;
  roundRect(W / 2 - uw / 2, uy, uw, Math.max(3, H * 0.009), 4); ctx.fill();
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#fff3cf' : '#ff8a3e';
    ctx.beginPath();
    ctx.arc(W / 2 - uw / 2 + (i + 0.5) * uw / 9, uy + H * 0.02, Math.max(2, H * 0.007), 0, Math.PI * 2);
    ctx.fill();
  }
  text(t.tagline, W / 2, H * 0.845, Math.min(W * 0.024, H * 0.05), '#ffe9c9');
  const pulse = 0.72 + Math.sin(game.time * 4) * 0.28;
  ctx.globalAlpha = pulse;
  outlinedText(t.start, W / 2, H * 0.905, Math.min(W * 0.032, H * 0.066), '#7af2d4');
  ctx.globalAlpha = 1;
  text(t.controls, W / 2, H * 0.958, Math.min(W * 0.02, H * 0.042), 'rgba(255,243,207,0.85)');
}

// ------------------------------------------------------------ results scene
function renderResults() {
  const t = T();
  renderWorld(player.z - PLAYER_Z, player.offset);
  ctx.fillStyle = 'rgba(18,8,38,0.58)';
  ctx.fillRect(0, 0, W, H);
  const u = Math.min(W, H * 2.2) / 100;
  const results = game.results || standings();
  outlinedText(t.results, W / 2, H * 0.065, Math.min(u * 7.5, H * 0.095), '#ffd23e');
  // Podium: three steps, karts parked on top, trophy over the winner.
  const baseY = H * 0.52;
  const stepW = Math.min(W * 0.15, H * 0.34);
  const heights = [H * 0.11, H * 0.17, H * 0.08];
  const order = [1, 0, 2];           // P2, P1, P3 left to right
  const stepCols = ['#c0c8d8', '#ffd23e', '#e09a5e'];
  order.forEach((place, i) => {
    const cx = W / 2 + (i - 1) * (stepW + u * 2);
    const topY = baseY - heights[i];
    ctx.fillStyle = 'rgba(30,20,54,0.92)';
    ctx.fillRect(cx - stepW / 2, topY, stepW, heights[i]);
    ctx.fillStyle = stepCols[i];
    ctx.fillRect(cx - stepW / 2, topY, stepW, u * 1.6);
    outlinedText(String(place + 1), cx, topY + heights[i] / 2 + u, Math.min(u * 7, heights[i] * 0.72), stepCols[i]);
    const kart = results[place];
    if (kart) {
      drawKart(cx, topY - u * 0.5, stepW * 0.8, kart, { lean: 0 });
      text(kart.isPlayer ? t.you : kart.name, cx, topY - stepW * 0.72, Math.min(u * 3.8, H * 0.045),
        kart.isPlayer ? '#7af2d4' : '#fff3cf');
    }
  });
  // Trophy above the winner.
  const tx = W / 2 + stepW * 0.68, ty = baseY - heights[1] - stepW * 0.4;
  ctx.save();
  ctx.translate(tx, ty + Math.sin(game.time * 2.4) * u * 0.7);
  const ts = Math.min(u * 5.2, H * 0.085);
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.moveTo(-ts * 0.55, -ts * 0.7);
  ctx.lineTo(ts * 0.55, -ts * 0.7);
  ctx.quadraticCurveTo(ts * 0.5, ts * 0.25, 0, ts * 0.38);
  ctx.quadraticCurveTo(-ts * 0.5, ts * 0.25, -ts * 0.55, -ts * 0.7);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#e8a13e';
  ctx.lineWidth = ts * 0.13;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(side * ts * 0.62, -ts * 0.42, ts * 0.3, side > 0 ? -1.2 : Math.PI - 1.9, side > 0 ? 1.9 : Math.PI + 1.2);
    ctx.stroke();
  }
  ctx.fillStyle = '#e8a13e';
  ctx.fillRect(-ts * 0.11, ts * 0.36, ts * 0.22, ts * 0.34);
  ctx.fillRect(-ts * 0.42, ts * 0.68, ts * 0.84, ts * 0.16);
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath();
  ctx.ellipse(-ts * 0.22, -ts * 0.4, ts * 0.13, ts * 0.26, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Full classification table.
  const tableW = Math.min(W * 0.62, u * 96);
  const rowH = H * 0.0375;
  const tableX = W / 2 - tableW / 2;
  let tableY = H * 0.555;
  panel(tableX - u * 2, tableY - u * 1.4, tableW + u * 4, rowH * 8 + u * 2.8, 0.72);
  results.forEach((kart, i) => {
    const y = tableY + i * rowH + rowH / 2;
    if (kart.isPlayer) {
      ctx.fillStyle = 'rgba(14,165,164,0.35)';
      roundRect(tableX, y - rowH / 2 + 1, tableW, rowH - 2, 6); ctx.fill();
    }
    const rowFont = Math.min(u * 3.6, rowH * 0.78);
    ctx.fillStyle = kart.def.body;
    ctx.beginPath(); ctx.arc(tableX + u * 4.5, y, rowH * 0.32, 0, Math.PI * 2); ctx.fill();
    text('P' + (i + 1), tableX + u * 10, y, rowFont, i === 0 ? '#ffd23e' : '#fff3cf', 'left');
    text(kart.isPlayer ? t.you : kart.name, tableX + u * 20, y, rowFont,
      kart.isPlayer ? '#7af2d4' : '#ffffff', 'left');
    text(kart.finishTime != null ? fmtTime(kart.finishTime) : '—',
      tableX + tableW - u * 3, y, rowFont, '#ffe9c9', 'right');
  });
  const pulse = 0.72 + Math.sin(game.time * 4) * 0.28;
  ctx.globalAlpha = pulse;
  outlinedText(t.again, W / 2, H * 0.945, Math.min(u * 4.2, H * 0.05), '#7af2d4');
  ctx.globalAlpha = 1;
}

// --------------------------------------------------------- screenshot mode
// ?shot=cover|race|beach|finish stages a deterministic scene from the real
// game state and renderer — the same code path a player sees, minus input.
function setupShot(name) {
  game.shot = name;
  setupRace();
  if (name === 'cover') {
    game.state = 'menu';
    game.time = 2.4;
    return;
  }
  if (name === 'race') {
    game.state = 'racing';
    game.time = 6.2;
    game.raceTime = 41.7;
    game.bestLap = 38.9;
    game.zoneShown = ZONE_MARKET;
    const base = trackLength + 38 * SEG_LEN;
    player.z = base; player.offset = 0.24; player.speed = MAX_SPEED * 0.93;
    player.lap = 2; player.item = 'cannon';
    const spots = [
      [SEG_LEN * 5.5, -0.38], [SEG_LEN * 3.2, 0.44], [SEG_LEN * 8.5, 0.05],
      [-SEG_LEN * 2.6, -0.5], [-SEG_LEN * 5, 0.36], [SEG_LEN * 12, -0.2], [-SEG_LEN * 8, 0.1],
    ];
    let ai = 0;
    for (const kart of karts) {
      if (kart.isPlayer) continue;
      kart.z = base + spots[ai][0];
      kart.offset = spots[ai][1];
      kart.speed = MAX_SPEED * 0.9;
      kart.lap = 2;
      ai++;
    }
    segmentAt(46).itemRow = true;
    game.playerPos = positionOf(player);
    comment('overtake', { n: game.playerPos });
    return;
  }
  if (name === 'beach') {
    game.state = 'racing';
    game.time = 9.8;
    game.raceTime = 83.2;
    game.bestLap = 37.4;
    game.zoneShown = ZONE_BEACH;
    const base = trackLength * 2 + (zoneStarts[ZONE_BEACH] + 52) * SEG_LEN;
    player.z = base; player.offset = -0.3; player.speed = MAX_SPEED * 1.04;
    player.lap = 3; player.item = 'sambal';
    player.driftDir = -1; player.driftCharge = 1.25;
    player.boostT = 1.2; player.slipMeter = 0.72;
    const spots = [
      [SEG_LEN * 3.4, -0.34], [SEG_LEN * 6.5, 0.3], [-SEG_LEN * 3, 0.48],
      [SEG_LEN * 10, -0.1], [-SEG_LEN * 6, -0.42], [SEG_LEN * 14, 0.42], [-SEG_LEN * 9.5, 0.05],
    ];
    let ai = 0;
    for (const kart of karts) {
      if (kart.isPlayer) continue;
      kart.z = base + spots[ai][0];
      kart.offset = spots[ai][1];
      kart.speed = MAX_SPEED * 0.92;
      kart.lap = 3;
      if (ai === 1) kart.shieldT = 5;
      ai++;
    }
    bananas.push({ z: base + SEG_LEN * 7.5, offset: 0.42, owner: karts[0], age: 3 });
    segmentAt(zoneStarts[ZONE_BEACH] + 58).itemRow = true;
    game.playerPos = positionOf(player);
    say(T().finalLap, 1.6);
    for (let i = 0; i < 26; i++) {
      spawnParticle(W * 0.44 + rng() * W * 0.05, H * (0.86 + rng() * 0.08),
        -70 - rng() * 150, -30 - rng() * 90, 0.35 + rng() * 0.3,
        i % 3 ? '#6ee7ff' : '#ff9a3e', 2.6 + rng() * 2.6, 300);
    }
    return;
  }
  if (name === 'finish') {
    game.state = 'finished';
    game.time = 12.6;
    game.raceTime = 112.4;
    game.bestLap = 36.8;
    player.z = trackLength * TOTAL_LAPS + SEG_LEN * 4;
    player.offset = 0.1; player.speed = MAX_SPEED * 0.4;
    player.lap = TOTAL_LAPS;
    player.finished = true; player.finishTime = 112.4;
    let ai = 0;
    for (const kart of karts) {
      if (kart.isPlayer) continue;
      kart.z = player.z - SEG_LEN * (2 + ai * 1.7);
      kart.offset = (ai % 2 ? 0.45 : -0.45);
      kart.speed = MAX_SPEED * 0.5;
      kart.lap = TOTAL_LAPS;
      kart.finished = true;
      kart.finishTime = 113.1 + ai * 1.35;
      ai++;
    }
    game.results = standings();
    game.playerPos = 1;
    say(T().finished, 2);
    for (let i = 0; i < 70; i++) {
      spawnParticle(rng() * W, rng() * H * 0.5, (rng() - 0.5) * 50,
        70 + rng() * 110, 1.8, ['#ffd23e', '#ff8a3e', '#0ea5a4', '#e84e7a'][i % 4], 3.2, 55);
    }
  }
}

// --------------------------------------------------------------- main loop
function update(dt) {
  game.time += dt;
  if (game.messageT > 0) game.messageT -= dt;
  if (game.commentaryT > 0) game.commentaryT -= dt;
  if (game.posFlashT > 0) game.posFlashT -= dt;
  if (game.zoneBannerT > 0) game.zoneBannerT -= dt;
  if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 1.6);
  updateParticles(dt);
  if (game.paused) return;
  if (game.state === 'countdown') {
    updateCountdown(dt);
  } else if (game.state === 'racing' && !game.shot) {
    updateRace(dt);
  } else if (game.state === 'finished' && !game.shot) {
    // Victory lap cruise behind the results panel.
    player.speed = Math.max(MAX_SPEED * 0.3, player.speed - MAX_SPEED * 0.2 * dt);
    player.z += player.speed * dt;
    player.offset += clamp(-player.offset, -dt * 0.4, dt * 0.4);
    game.raceTime += dt;
    for (const kart of karts) {
      if (kart.isPlayer) continue;
      updateAI(kart, dt);
      kart.lap = lapOf(kart);
      if (!kart.finished && kart.z >= trackLength * TOTAL_LAPS) {
        kart.finished = true;
        kart.finishTime = game.raceTime;
        game.finishOrder.push(kart);
        game.results = standings();
      }
    }
    updateProjectiles(dt);
  }
  // Background parallax follows the road's curvature and speed.
  if (player) {
    const seg = findSegment(player.z);
    const speedPct = player.speed / MAX_SPEED;
    game.skyOffset += seg.curve * speedPct * dt * 0.055;
    game.hillOffset += seg.curve * speedPct * dt * 0.11;
  }
  AudioSys.update(dt, player ? player.speed / MAX_SPEED : 0,
    game.state === 'racing' || game.state === 'countdown');
}

function render() {
  if (game.state === 'menu') {
    renderMenu();
  } else if (game.state === 'finished') {
    renderResults();
  } else if (game.state === 'countdown') {
    renderWorld(player.z - PLAYER_Z, player.offset);
    renderCountdown();
  } else {
    renderWorld(player.z - PLAYER_Z, player.offset);
    renderHUD();
  }
}

let lastTs = null;
function frame(ts) {
  const dt = lastTs === null ? 1 / 60 : clamp((ts - lastTs) / 1000, 0.001, 0.05);
  lastTs = ts;
  update(dt);
  render();
  requestAnimationFrame(frame);
}

// -------------------------------------------------------------------- boot
buildTrack();
setupRace();
const shotParam = new URLSearchParams(window.location.search || '').get('shot');
if (shotParam && ['cover', 'race', 'beach', 'finish'].includes(shotParam)) {
  setupShot(shotParam);
  const touch = document.getElementById('touch');
  if (touch && touch.style) touch.style.display = 'none';
}
requestAnimationFrame(frame);

// Exposed for headless verification (simulation + screenshot harness).
window.__balap = {
  game, karts: () => karts, player: () => player,
  segments: () => segments, trackLength: () => trackLength,
  keys, startCountdown, setupShot, update, render,
  standings, positionOf, MAX_SPEED, SEG_LEN, TOTAL_LAPS,
};
