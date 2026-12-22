'use strict';
/* ============================================================================
   BALAP NUSA — Kart Racer of the Archipelago
   ----------------------------------------------------------------------------
   A complete kart racer in a single file: Canvas 2D for every pixel, WebAudio
   for every sound. No image assets, no libraries, no network requests.

   The circuit is one sunset loop through Indonesia in three acts:
     1. PASAR MALAM  — a lantern-lit night market, stalls, festoon lights,
                       a ferris wheel and fireworks over the rooftops.
     2. SAWAH        — terraced rice fields, flooded paddies, scarecrows.
     3. PANTAI SENJA — a golden-hour beach, jukung sailboats, a headland
                       hairpin, then the drop back into town.

   Eight karts on the grid, three laps, item boxes with a roulette (sambal
   turbo, coconut shield, banana peel, coconut cannon), drift-charged turbo,
   slipstream slingshots, a rocket start if you rev on the last light, seven
   AI rivals with rubber-banding, live EN/ID race commentary, a zone-coloured
   track map, lap counter, positions, best-lap timing and a trophy podium
   with the full classification at the finish.

   Controls: arrows / WASD drive · SHIFT drift · SPACE item · P pause ·
             R restart · M mute · L language. Touch buttons on phones.
   ?shot=cover|race|beach|finish stages deterministic screenshot frames.
   ============================================================================ */

const view = document.getElementById('cv');
const g = view.getContext('2d');
const VW = 1280, VH = 480;                       // fixed internal resolution
const query = new URLSearchParams(location.search);
const SHOT = query.get('shot') || '';
if (SHOT) document.body.classList.add('shot');

function fitCanvas() {
  const s = Math.min(innerWidth / VW, innerHeight / VH);
  view.style.width = (VW * s) + 'px';
  view.style.height = (VH * s) + 'px';
}
addEventListener('resize', fitCanvas);
fitCanvas();

/* ---------------- small helpers ---------------- */
const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v;
const mixN = (a, b, t) => a + (b - a) * t;
const boxesOverlap = (x1, w1, x2, w2, shrink = 1) => {
  const a = w1 * shrink / 2, b = w2 * shrink / 2;
  return x1 + a >= x2 - b && x1 - a <= x2 + b;
};
// deterministic PRNG so the track dressing is identical on every load
let rngState = 20261223;
const rand = () => {
  rngState = (rngState * 1103515245 + 12345) & 0x7fffffff;
  return rngState / 0x7fffffff;
};
const rgbOf = hex => [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16));
function blendHex(c1, c2, t) {
  const a = rgbOf(c1), b = rgbOf(c2);
  return 'rgb(' + a.map((v, i) => Math.round(mixN(v, b[i], t))).join(',') + ')';
}
function roundRect(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
const FONT = '"Trebuchet MS","Segoe UI",system-ui,sans-serif';
function drawText(str, x, y, size, fill, align = 'center', weight = 900, outline = null, outlineW = 0) {
  g.font = weight + ' ' + size + 'px ' + FONT;
  g.textAlign = align;
  g.textBaseline = 'middle';
  if (outline) {
    g.lineWidth = outlineW || Math.max(3, size / 7);
    g.strokeStyle = outline;
    g.lineJoin = 'round';
    g.strokeText(str, x, y);
  }
  g.fillStyle = fill;
  g.fillText(str, x, y);
}
const clockText = t => {
  const m = Math.floor(t / 60), s = t - m * 60;
  return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1);
};

/* ---------------- language (EN default, ID toggle) ---------------- */
let lang = 'en';
const WORDS = {
  en: {
    lap: 'LAP', pos: 'POS', kmh: 'km/h', you: 'YOU',
    subtitle: 'KART RACER OF THE ARCHIPELAGO',
    pressStart: 'PRESS ENTER OR TAP TO RACE',
    controls: 'ARROWS / WASD drive · SHIFT drift · SPACE item · P pause',
    chips: '8 KARTS ON THE GRID  ·  3 LAPS  ·  ITEM BOXES  ·  DRIFT TURBO  ·  FINISH FIRST',
    market: 'PASAR MALAM · NIGHT MARKET', rice: 'SAWAH · RICE TERRACES', beach: 'PANTAI SENJA · SUNSET BEACH',
    go: 'GO!', finalLap: 'FINAL LAP!', lapDone: 'LAP DONE', finish: 'FINISH!',
    results: 'RACE RESULTS', podium: 'PODIUM', again: 'PRESS R TO RACE AGAIN',
    paused: 'PAUSED', resume: 'P to resume · R restart',
    bestLap: 'BEST LAP', trackMap: 'TRACK MAP',
    drift: 'DRIFT!', turbo: 'TURBO!', turboReady: 'TURBO READY!', slip: 'SLIPSTREAM!',
    rocket: 'ROCKET START!', spun: 'SPUN OUT!', shieldSaved: 'SHIELD BLOCKED IT!',
    grabBox: 'GET A ? BOX',
    itemNames: { chili: 'SAMBAL TURBO', coco: 'COCO SHIELD', banana: 'BANANA', cannon: 'COCO CANNON' },
    itemShout: { chili: 'SAMBAL TURBO!', coco: 'COCONUT SHIELD!', banana: 'BANANA PEEL!', cannon: 'COCONUT CANNON!' },
    cPass: (n, p) => '▲ P' + p + ' — past ' + n + '!',
    cPassed: (n, p) => '▼ ' + n + ' slips past — P' + p,
    cSpin: n => n + ' spun out!',
    cBanana: n => n + ' dropped a banana peel!',
    cZone: z => 'Into ' + z,
    cFinal: 'Final lap — send it!',
    cUse: n => 'You fire the ' + n,
  },
  id: {
    lap: 'PUTARAN', pos: 'POSISI', kmh: 'km/jam', you: 'KAMU',
    subtitle: 'BALAP KART NUSANTARA',
    pressStart: 'TEKAN ENTER ATAU KETUK UNTUK BALAPAN',
    controls: 'PANAH / WASD jalan · SHIFT drift · SPASI item · P jeda',
    chips: '8 KART DI GRID  ·  3 PUTARAN  ·  KOTAK ITEM  ·  DRIFT TURBO  ·  FINIS PERTAMA',
    market: 'PASAR MALAM', rice: 'SAWAH TERASERING', beach: 'PANTAI SENJA',
    go: 'JALAN!', finalLap: 'PUTARAN TERAKHIR!', lapDone: 'PUTARAN SELESAI', finish: 'FINIS!',
    results: 'HASIL BALAPAN', podium: 'PODIUM', again: 'TEKAN R UNTUK BALAPAN LAGI',
    paused: 'JEDA', resume: 'P lanjut · R ulang',
    bestLap: 'PUTARAN TERBAIK', trackMap: 'PETA TREK',
    drift: 'DRIFT!', turbo: 'TURBO!', turboReady: 'TURBO SIAP!', slip: 'SLIPSTREAM!',
    rocket: 'START ROKET!', spun: 'KEPELINTIR!', shieldSaved: 'PERISAI MENAHANNYA!',
    grabBox: 'AMBIL KOTAK ?',
    itemNames: { chili: 'TURBO SAMBAL', coco: 'PERISAI KELAPA', banana: 'PISANG', cannon: 'MERIAM KELAPA' },
    itemShout: { chili: 'TURBO SAMBAL!', coco: 'PERISAI KELAPA!', banana: 'KULIT PISANG!', cannon: 'MERIAM KELAPA!' },
    cPass: (n, p) => '▲ P' + p + ' — lewati ' + n + '!',
    cPassed: (n, p) => '▼ ' + n + ' menyalip — P' + p,
    cSpin: n => n + ' kepelintir!',
    cBanana: n => n + ' menjatuhkan kulit pisang!',
    cZone: z => 'Masuk ' + z,
    cFinal: 'Putaran terakhir — gas pol!',
    cUse: n => 'Kamu pakai ' + n,
  },
};
const T = key => WORDS[lang][key] || key;

/* ---------------- circuit definition ----------------
   Classic segment road: the track is a ring of short segments, each with a
   curve strength and an elevation. Rendering projects them with a pinhole
   camera; physics is done in "segment space" (x = -1..1 across the road). */
const SEG_LEN = 200;                 // world length of one segment
const ROAD_HALF = 2100;              // world half-width of the asphalt
const CAM_HEIGHT = 1180;
const CAM_DEPTH = 0.84;              // 1 / tan(fov/2)
const DRAW_SEGMENTS = 72;
const RUMBLE_EVERY = 3;              // colour band length, in segments
const CENTRIFUGAL = 0.31;
const TOP_SPEED = SEG_LEN * 62;
const RACE_LAPS = 3;

const ZONE_PAINT = {
  market: { skyTop: '#1c0e40', skyMid: '#701f60', skyLow: '#ff7a3c',
            groundA: '#301c4a', groundB: '#291743', roadA: '#4c3c66', roadB: '#46365e',
            rumbleA: '#ffd23c', rumbleB: '#e63946', lane: '#ffe9b0' },
  rice:   { skyTop: '#274b73', skyMid: '#c65d3b', skyLow: '#ffb347',
            groundA: '#41a24f', groundB: '#379348', roadA: '#5d4c44', roadB: '#56463f',
            rumbleA: '#fff3d6', rumbleB: '#2e8b57', lane: '#fff7dd' },
  beach:  { skyTop: '#3a1c71', skyMid: '#d76d77', skyLow: '#ffaf7b',
            groundA: '#f2c879', groundB: '#eab96a', roadA: '#6d4c5c', roadB: '#654656',
            rumbleA: '#ffffff', rumbleB: '#ff5964', lane: '#ffe9ec' },
};
const ZONE_ORDER = ['market', 'rice', 'beach', 'market'];
const ADS = ['SATE MADURA', 'ES TEH MANIS', 'BALAP NUSA', 'KOPI TUBRUK',
             'NASI PADANG', 'ES KELAPA', 'BAKSO!', 'MIE GORENG'];

let segments = [];
let trackLength = 0;
let zoneStarts = [];                 // [{zone, atSegment}] in driving order

function addSegment(curve, endY, zone) {
  const n = segments.length;
  const startY = n ? segments[n - 1].far.y : 0;
  segments.push({
    index: n, curve, zone,
    near: { x: 0, y: startY, z: n * SEG_LEN },
    far:  { x: 0, y: endY,   z: (n + 1) * SEG_LEN },
    band: Math.floor(n / RUMBLE_EVERY) % 2,
    decor: [], boxes: null, peels: [],
    fog: 0, clipY: 0, looped: false,
    scrNear: { x: 0, y: 0, w: 0, scale: 0 },
    scrFar:  { x: 0, y: 0, w: 0, scale: 0 },
  });
}
// One road section: ease the curve in, hold it, ease it out; height glides
// from the current elevation to current + hill segments.
function addSection(enter, hold, leave, curve, hill, zone) {
  const total = enter + hold + leave;
  const y0 = segments.length ? segments[segments.length - 1].far.y : 0;
  const y1 = y0 + hill * SEG_LEN;
  let step = 0;
  const emit = c => { addSegment(c, mixN(y0, y1, step / total), zone); step++; };
  for (let i = 0; i < enter; i++) emit(curve * i / enter);
  for (let i = 0; i < hold; i++) emit(curve);
  for (let i = 0; i < leave; i++) emit(curve * (1 - i / leave));
}

function buildTrack() {
  segments = [];
  rngState = 987654321;
  zoneStarts = [{ zone: 'market', at: 0 }];
  // Act 1 — night market: start straight, lantern curve, climb out of town
  addSection(25, 25, 25, 0, 0, 'market');
  addSection(30, 30, 30, 2, 6, 'market');
  addSection(25, 25, 25, -3, -4, 'market');
  addSection(20, 20, 20, 0, 10, 'market');
  // Act 2 — rice terraces: sweeping bend, downhill esses
  zoneStarts.push({ zone: 'rice', at: segments.length });
  addSection(35, 35, 35, 3, -8, 'rice');
  addSection(25, 25, 25, -2, 4, 'rice');
  addSection(30, 30, 30, 4, -12, 'rice');
  addSection(20, 20, 20, -4, 6, 'rice');
  // Act 3 — sunset beach: beachfront sweeper, headland hairpin, the drop
  zoneStarts.push({ zone: 'beach', at: segments.length });
  addSection(30, 30, 30, 2, -6, 'beach');
  addSection(35, 35, 35, -3, 0, 'beach');
  addSection(25, 25, 25, 5, 8, 'beach');
  addSection(25, 25, 25, -2, -14, 'beach');
  // back into the lights and home to the line
  zoneStarts.push({ zone: 'market', at: segments.length });
  addSection(30, 30, 30, 3, 4, 'market');
  addSection(25, 25, 25, -2, 0, 'market');
  addSection(20, 20, 20, 0, 0, 'market');

  // make the ring seamless: bleed the net elevation change around the loop
  const drift = segments[segments.length - 1].far.y / segments.length;
  segments.forEach((s, i) => { s.near.y -= drift * i; s.far.y -= drift * (i + 1); });
  trackLength = segments.length * SEG_LEN;

  dressRoadside();
  segments[2].decor.push({ kind: 'gantry', offset: 0, v: 0 });
  zoneStarts.slice(1).forEach(z =>
    segments[z.at + 2].decor.push({ kind: 'arch', offset: 0, v: 0, zone: z.zone }));
}

function dressRoadside() {
  const boxRows = [40, 150, 265, 380, 500, 610, 725, 845, 960, 1085];
  const pick = table => {
    let r = rand();
    for (const [kind, upto] of table) if (r < upto) return kind;
    return table[table.length - 1][0];
  };
  const MENU = {
    market: [['stall', 0.55], ['lamp', 0.8], ['billboard', 1]],
    rice:   [['palm', 0.4], ['scarecrow', 0.65], ['tree', 0.85], ['billboard', 1]],
    beach:  [['palm', 0.55], ['umbrella', 0.75], ['boat', 0.9], ['billboard', 1]],
  };
  segments.forEach((s, i) => {
    if (i % 2 === 0) {
      const side = (i / 2) % 2 ? 1 : -1;
      s.decor.push({ kind: pick(MENU[s.zone]), offset: side * (1.7 + rand() * 1.6), v: rand() });
      if (rand() < 0.4)
        s.decor.push({ kind: s.zone === 'market' ? 'lamp' : 'palm',
                       offset: -side * (1.6 + rand()), v: rand() });
    }
    if (boxRows.some(b => Math.abs(i - b) < 1))
      s.boxes = [-0.62, -0.31, 0, 0.31, 0.62].map(x => ({ x, respawn: 0 }));
  });
}

const wrapZ = z => ((z % trackLength) + trackLength) % trackLength;
const segmentAt = z => segments[Math.floor(wrapZ(z) / SEG_LEN) % segments.length];
function zoneOfSegment(idx) {
  let zone = 'market';
  for (const z of zoneStarts) if (idx >= z.at) zone = z.zone;
  return zone;
}

/* Minimap outline: integrate a heading from the curve of every segment,
   then smooth the polyline so it reads as one clean loop. */
let mapPoints = [], mapBounds = null;
function buildMinimap() {
  let x = 0, y = 0, heading = 0;
  mapPoints = segments.map(s => {
    heading += s.curve * 0.017;
    x += Math.sin(heading);
    y -= Math.cos(heading);
    return [x, y];
  });
  for (let pass = 0; pass < 3; pass++) {
    const n = mapPoints.length;
    mapPoints = mapPoints.map((p, i) => {
      const a = mapPoints[(i - 2 + n) % n], b = mapPoints[(i + 2) % n];
      return [(a[0] + p[0] * 2 + b[0]) / 4, (a[1] + p[1] * 2 + b[1]) / 4];
    });
  }
  const xs = mapPoints.map(p => p[0]), ys = mapPoints.map(p => p[1]);
  mapBounds = { x0: Math.min(...xs), x1: Math.max(...xs),
                y0: Math.min(...ys), y1: Math.max(...ys) };
}

/* ---------------- the grid ---------------- */
const RIVALS = [
  { name: 'SARI',  body: '#ff5964', suit: '#ffe74c' },
  { name: 'BIMO',  body: '#3861ff', suit: '#ffffff' },
  { name: 'PUTRI', body: '#ff9f1c', suit: '#6a0572' },
  { name: 'DIMAS', body: '#2ec4b6', suit: '#011627' },
  { name: 'AYU',   body: '#9b5de5', suit: '#f1fa8c' },
  { name: 'RAKA',  body: '#00b4d8', suit: '#ff5964' },
  { name: 'NADIA', body: '#f15bb5', suit: '#00f5d4' },
];
let karts = [];
let me = null;                       // the player's kart

function freshKart(def, isPlayer) {
  return Object.assign({}, def, {
    isPlayer,
    z: 0, x: 0, speed: 0, lap: 1, progress: 0,
    rank: 8, finished: false, finishTime: 0, spin: 0, boost: 0,
  });
}
function buildGrid() {
  me = freshKart({ name: T('you'), body: '#e63946', suit: '#ffffff' }, true);
  Object.assign(me, {
    item: null, roulette: 0, shield: 0,
    driftDir: 0, driftCharge: 0, driftBanked: false,
    steerLean: 0, offroad: false, slipCharge: 0,
    rankFlash: 0, rankFlashT: 0, lapClockStart: 0, bestLap: 0,
  });
  karts = [me];
  RIVALS.forEach((def, i) => {
    const row = Math.floor(i / 2), col = i % 2;
    const kart = freshKart(def, false);
    kart.z = SEG_LEN * (6 + row * 4);          // staggered two-wide grid
    kart.x = col ? 0.42 : -0.42;
    kart.skill = 0.915 + i * 0.012;            // back of the grid is quicker
    kart.wobble = rand() * TAU;
    kart.peelTimer = 14 + i * 7;
    kart.rank = i + 1;
    karts.push(kart);
  });
  me.z = SEG_LEN * 2;                          // player starts last, hero spot
  me.x = -0.35;
  karts.forEach(k => { k.progress = k.z; });
}

/* ---------------- race state ---------------- */
let mode = 'title';        // title | countdown | race | finish | paused
let modeClock = 0;         // seconds inside the current mode
let raceClock = 0;
let countdownLight = 3;
let revvedOnLastLight = false;
let bannerText = '', bannerT = 0;
let toastText = '', toastT = 0;
let tickerText = '', tickerT = 0;            // live commentary line
let particles = [];
let shake = 0;
let skyShift = 0, hillShift = 0;             // parallax scroll
let currentZone = 'market', zoneBlend = 0;   // sky cross-fade near zone gates
let classification = [];

const showBanner = (text, dur = 2.2) => { bannerText = text; bannerT = dur; };
const showToast = (text, dur = 1.6) => { toastText = text; toastT = dur; };
const commentate = text => { tickerText = text; tickerT = 3.6; };

function resetRace() {
  buildTrack();
  buildMinimap();
  buildGrid();
  raceClock = 0;
  classification = [];
  particles = [];
  currentZone = 'market';
  zoneBlend = 0;
  bannerText = toastText = tickerText = '';
  bannerT = toastT = tickerT = 0;
}

/* ---------------- input ---------------- */
const keysDown = {};
const touchHeld = { left: false, right: false, gas: false, brake: false, drift: false };
const input = {
  get left()  { return keysDown.arrowleft  || keysDown.a || touchHeld.left; },
  get right() { return keysDown.arrowright || keysDown.d || touchHeld.right; },
  get gas()   { return keysDown.arrowup    || keysDown.w || touchHeld.gas; },
  get brake() { return keysDown.arrowdown  || keysDown.s || touchHeld.brake; },
  get drift() { return keysDown.shift || touchHeld.drift; },
};

addEventListener('keydown', e => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key))
    e.preventDefault();
  keysDown[e.key.toLowerCase()] = true;
  initAudio();
  const k = e.key.toLowerCase();
  if (mode === 'title' && (e.key === 'Enter' || e.key === ' ')) startCountdown();
  else if (mode === 'finish' && (k === 'r' || e.key === 'Enter')) { resetRace(); mode = 'title'; }
  else if (k === 'p' || e.key === 'Escape') {
    if (mode === 'race') mode = 'paused';
    else if (mode === 'paused') mode = 'race';
  }
  else if (k === 'r' && (mode === 'race' || mode === 'paused')) { resetRace(); startCountdown(); }
  else if (k === 'm') toggleMute();
  else if (k === 'l') toggleLanguage();
  if (e.key === ' ' && mode === 'race') fireItem();
});
addEventListener('keyup', e => { keysDown[e.key.toLowerCase()] = false; });

function bindTouchButton(id, heldProp, onTap) {
  const el = document.getElementById(id);
  const press = e => { e.preventDefault(); initAudio(); if (heldProp) touchHeld[heldProp] = true; if (onTap) onTap(); };
  const release = e => { e.preventDefault(); if (heldProp) touchHeld[heldProp] = false; };
  el.addEventListener('touchstart', press, { passive: false });
  el.addEventListener('touchend', release);
  el.addEventListener('mousedown', press);
  el.addEventListener('mouseup', release);
  el.addEventListener('mouseleave', release);
}
bindTouchButton('btnL', 'left');
bindTouchButton('btnR', 'right');
bindTouchButton('btnGas', 'gas');
bindTouchButton('btnBrake', 'brake');
bindTouchButton('btnDrift', 'drift');
bindTouchButton('btnItem', null, () => { if (mode === 'race') fireItem(); });

view.addEventListener('pointerdown', () => {
  initAudio();
  if (mode === 'title') startCountdown();
  else if (mode === 'finish') { resetRace(); mode = 'title'; }
});
function toggleLanguage() {
  lang = lang === 'en' ? 'id' : 'en';
  if (me) me.name = T('you');
}
document.getElementById('langBtn').addEventListener('click', e => { e.stopPropagation(); toggleLanguage(); });
document.getElementById('sndBtn').addEventListener('click', e => { e.stopPropagation(); initAudio(); toggleMute(); });

/* ---------------- generated audio ----------------
   One sawtooth engine whose pitch follows the speedometer, a pentatonic
   pluck loop for music, and little square/triangle blips for events. */
let audioCtx = null, masterGain = null, engineOsc = null, engineGain = null;
let muted = false, musicClock = 0, musicStepIndex = 0;

function initAudio() {
  if (audioCtx || SHOT) return;
  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = muted ? 0 : 0.5;
    masterGain.connect(audioCtx.destination);
    engineOsc = audioCtx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 60;
    const muffle = audioCtx.createBiquadFilter();
    muffle.type = 'lowpass';
    muffle.frequency.value = 700;
    engineGain = audioCtx.createGain();
    engineGain.gain.value = 0;
    engineOsc.connect(muffle);
    muffle.connect(engineGain);
    engineGain.connect(masterGain);
    engineOsc.start();
  } catch (err) { audioCtx = null; }
}
function toggleMute() {
  muted = !muted;
  if (masterGain) masterGain.gain.value = muted ? 0 : 0.5;
  document.getElementById('sndBtn').innerHTML = muted ? '&#128263;' : '&#128266;';
}
function tone(freq, dur = 0.15, type = 'square', vol = 0.18, slideTo = 0) {
  if (!audioCtx || muted) return;
  const t0 = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}
const later = (fn, ms) => setTimeout(fn, ms);
const sfx = {
  pickup: () => { tone(880, 0.09, 'square', 0.14); later(() => tone(1320, 0.12, 'square', 0.14), 70); },
  itemReady: () => [660, 880, 1100].forEach((f, i) => later(() => tone(f, 0.1, 'triangle', 0.2), i * 60)),
  boost: () => tone(300, 0.5, 'sawtooth', 0.16, 1200),
  spin: () => tone(700, 0.45, 'square', 0.16, 150),
  bump: () => tone(120, 0.15, 'square', 0.2, 60),
  countBeep: go => tone(go ? 1046 : 440, go ? 0.5 : 0.18, 'square', 0.2),
  lapBell: () => { tone(784, 0.12, 'triangle', 0.2); later(() => tone(1046, 0.2, 'triangle', 0.2), 110); },
  fanfare: () => [523, 659, 784, 1046, 1318].forEach((f, i) => later(() => tone(f, 0.28, 'triangle', 0.22), i * 130)),
};
const PENTATONIC = [262, 294, 330, 392, 440, 523, 587, 659];
function stepMusic(dt) {
  if (!audioCtx || muted || mode === 'paused') return;
  musicClock -= dt;
  if (musicClock > 0) return;
  musicClock = 0.24;
  const melody = [0, 2, 4, 2, 5, 4, 2, 1, 0, 2, 4, 7, 5, 4, 2, -1];
  const note = melody[musicStepIndex++ % melody.length];
  if (note >= 0) tone(PENTATONIC[note], 0.22, 'triangle', mode === 'race' ? 0.07 : 0.1);
  if (musicStepIndex % 4 === 0) tone(131, 0.3, 'sine', 0.12);
}

/* ---------------- items ---------------- */
const ITEM_KINDS = ['chili', 'coco', 'banana', 'cannon'];
function rollItem(kart) {
  // classic kart mercy rule: the further back you are, the stronger the draw
  const pool = kart.rank >= 6 ? ['chili', 'chili', 'cannon', 'coco']
             : kart.rank >= 4 ? ['chili', 'coco', 'banana', 'cannon']
             : ['banana', 'coco', 'chili', 'banana'];
  return pool[Math.floor(Math.random() * pool.length)];
}
function fireItem() {
  const p = me;
  if (!p.item || p.roulette > 0 || p.spin > 0) return;
  const kind = p.item;
  p.item = null;
  commentate(T('cUse')(T('itemNames')[kind]));
  showToast(T('itemShout')[kind]);
  if (kind === 'chili') {                       // sambal turbo: raw boost
    p.boost = 2.6;
    sfx.boost();
  } else if (kind === 'coco') {                 // coconut shield
    p.shield = 9;
    sfx.itemReady();
  } else if (kind === 'banana') {               // peel dropped behind
    segmentAt(p.z - SEG_LEN * 3).peels.push({ x: p.x, owner: p, droppedAt: raceClock });
    sfx.itemReady();
  } else {                                      // coconut cannon: spins the kart ahead
    sfx.boost();
    let target = null, bestGap = Infinity;
    for (const r of karts) {
      if (r.isPlayer) continue;
      const gap = r.progress - p.progress;
      if (gap > 0 && gap < SEG_LEN * 60 && gap < bestGap) { target = r; bestGap = gap; }
    }
    if (target) later(() => {
      if (target.spin <= 0) { target.spin = 1.4; commentate(T('cSpin')(target.name)); }
    }, 350);
  }
}
function spinOut(kart) {
  if (kart.isPlayer && kart.shield > 0) {       // shield eats one hit
    kart.shield = 0;
    showToast(T('shieldSaved'));
    sfx.itemReady();
    return;
  }
  kart.spin = 1.5;
  kart.speed *= 0.25;
  if (kart.isPlayer) {
    kart.driftDir = 0;                          // a spin wipes banked charge
    kart.driftCharge = 0;
    kart.driftBanked = false;
    kart.slipCharge = 0;
    showToast(T('spun'));
    sfx.spin();
    shake = 0.5;
  } else {
    commentate(T('cSpin')(kart.name));
  }
}

/* ---------------- player physics ---------------- */
function updatePlayer(dt) {
  const p = me;
  const seg = segmentAt(p.z);
  const speedFrac = p.speed / TOP_SPEED;
  const steerRate = dt * 2.1 * speedFrac;
  const zBefore = p.z;
  let steer = 0;

  if (p.spin > 0) {
    p.spin -= dt;
    p.speed = Math.max(0, p.speed - TOP_SPEED * dt * 0.8);
  } else {
    if (input.left) steer -= 1;
    if (input.right) steer += 1;
    const drifting = input.drift && steer !== 0 && speedFrac > 0.42;
    if (drifting) {
      if (!p.driftDir) p.driftDir = steer;
      p.driftCharge = Math.min(2.2, p.driftCharge + dt);
      if (!p.driftBanked && p.driftCharge > 0.55) {   // cue the moment turbo banks
        p.driftBanked = true;
        showToast(T('turboReady'), 0.9);
        tone(1180, 0.12, 'triangle', 0.18);
      }
      p.x += steer * steerRate * 1.55;
      spawnSmoke(); spawnDriftSpark();
      if (Math.random() < 0.6) spawnDriftSpark();
    } else {
      if (p.driftDir) {                               // release: spend the charge
        if (p.driftCharge > 0.55) {
          p.boost = Math.max(p.boost, 0.7 + p.driftCharge * 0.8);
          showToast(T('turbo'));
          sfx.boost();
        }
        p.driftDir = 0;
        p.driftCharge = 0;
        p.driftBanked = false;
      }
      p.x += steer * steerRate;
    }
    p.steerLean = mixN(p.steerLean, steer, Math.min(1, dt * 10));
    // carrying full speed into a hard corner scrubs pace unless you drift it
    if (!p.driftDir && Math.abs(seg.curve) > 2.6 && p.speed > TOP_SPEED * 0.78)
      p.speed -= TOP_SPEED * dt * 0.16 * (Math.abs(seg.curve) - 2.6);
    // centrifugal push toward the outside of the bend
    p.x -= steerRate * speedFrac * seg.curve * CENTRIFUGAL * (p.driftDir ? 0.45 : 1);
    if (p.boost > 0) { p.boost -= dt; p.speed += TOP_SPEED * dt * 0.85; spawnFlame(); }
    else if (input.gas) p.speed += TOP_SPEED * dt * (p.driftDir ? 0.30 : 0.46);
    else p.speed -= TOP_SPEED * dt * 0.22;
    if (input.brake) p.speed -= TOP_SPEED * dt * 0.95;
  }

  p.offroad = Math.abs(p.x) > 1.02;
  if (p.offroad && p.speed > TOP_SPEED * 0.34) {
    p.speed -= TOP_SPEED * dt * 0.85;
    shake = Math.max(shake, 0.12);
    if (Math.random() < 0.5) spawnDirt();
  }
  p.x = clamp(p.x, -2.3, 2.3);
  p.speed = clamp(p.speed, 0, TOP_SPEED * (p.boost > 0 ? 1.32 : 1));
  p.z += p.speed * dt;
  if (p.shield > 0) p.shield -= dt;
  if (p.roulette > 0) {
    p.roulette -= dt;
    if (p.roulette <= 0) { p.roulette = 0; p.item = rollItem(p); sfx.itemReady(); }
  }

  updateSlipstream(dt);
  collectItemBoxes(zBefore);
  checkPeels(p);
  bumpRivals();
  advanceLap(p);
}

function updateSlipstream(dt) {
  const p = me;
  let drafting = false;
  if (p.spin <= 0 && p.boost <= 0) {
    for (const r of karts) {
      if (r.isPlayer) continue;
      const gap = r.progress - p.progress;
      if (gap > SEG_LEN * 3 && gap < SEG_LEN * 15 && Math.abs(r.x - p.x) < 0.34) {
        drafting = true;
        break;
      }
    }
  }
  if (drafting) {
    p.slipCharge += dt;
    spawnWindStreak();
    if (p.slipCharge > 1.1) {
      p.slipCharge = 0;
      p.boost = Math.max(p.boost, 1.15);
      showToast(T('slip'));
      sfx.boost();
    }
  } else {
    p.slipCharge = Math.max(0, p.slipCharge - dt * 2);
  }
}

function collectItemBoxes(zBefore) {
  const p = me;
  if (p.item || p.roulette > 0) return;
  // at boost speed one frame can cross several segments — scan them all
  const first = Math.floor(wrapZ(zBefore) / SEG_LEN);
  const span = Math.min(4, Math.floor((p.z - zBefore) / SEG_LEN) + 1);
  for (let k = 0; k <= span; k++) {
    const seg = segments[(first + k) % segments.length];
    if (!seg.boxes) continue;
    for (const box of seg.boxes) {
      if (box.respawn > 0) continue;
      if (boxesOverlap(p.x, 0.42, box.x, 0.34)) {
        box.respawn = 6;
        p.roulette = 0.85;
        sfx.pickup();
        spawnSparkle();
        return;
      }
    }
  }
}

function checkPeels(kart) {
  const seg = segmentAt(kart.z);
  for (let i = seg.peels.length - 1; i >= 0; i--) {
    const peel = seg.peels[i];
    if (peel.owner === kart && raceClock - (peel.droppedAt || 0) < 1) continue;
    if (boxesOverlap(kart.x, 0.4, peel.x, 0.3)) {
      seg.peels.splice(i, 1);
      spinOut(kart);
      return;
    }
  }
}

function bumpRivals() {
  const p = me;
  for (const r of karts) {
    if (r.isPlayer) continue;
    if (Math.abs(r.progress - p.progress) >= SEG_LEN * 0.85) continue;
    if (!boxesOverlap(p.x, 0.44, r.x, 0.44, 0.85)) continue;
    if (p.shield > 0 && r.spin <= 0) {          // shield shoulder-check
      r.spin = 1.3;
      r.speed *= 0.3;
      sfx.bump();
      commentate(T('cSpin')(r.name));
    } else if (p.speed > r.speed) {
      p.speed = r.speed * 0.92;
      shake = Math.max(shake, 0.18);
      sfx.bump();
    }
    p.x += (p.x < r.x ? -1 : 1) * 0.012;
  }
}

/* ---------------- AI rivals ---------------- */
function updateRival(r, dt) {
  const seg = segmentAt(r.z);
  if (r.spin > 0) {
    r.spin -= dt;
    r.speed = Math.max(0, r.speed - TOP_SPEED * dt * 0.8);
  } else {
    const gapSegments = (me.progress - r.progress) / SEG_LEN;   // + when behind
    let target = TOP_SPEED * r.skill * clamp(1 + gapSegments * 0.0009, 0.965, 1.05);
    target *= 1 - Math.min(0.26, Math.abs(seg.curve) * 0.042);  // lift for corners
    if (r.boost > 0) { r.boost -= dt; target = TOP_SPEED * 1.18; }
    r.speed += clamp(target - r.speed, -TOP_SPEED * dt * 0.7, TOP_SPEED * dt * 0.34);
    r.wobble += dt * 0.7;
    // wander the racing line, tucking inside on bends
    const wantX = clamp(Math.sin(r.wobble) * 0.55 +
      (seg.curve > 2 ? -0.3 : seg.curve < -2 ? 0.3 : 0), -0.78, 0.78);
    r.x += clamp(wantX - r.x, -dt * 0.55, dt * 0.55);
    r.peelTimer -= dt;
    if (r.peelTimer < 0) {
      r.peelTimer = 18 + Math.random() * 22;
      const ahead = r.progress - me.progress;
      if (ahead > 0 && ahead < SEG_LEN * 55) {
        segmentAt(r.z - SEG_LEN * 3).peels.push({ x: r.x, owner: r, droppedAt: raceClock });
        commentate(T('cBanana')(r.name));
      } else if (Math.random() < 0.4) {
        r.boost = 1.6;
      }
    }
  }
  r.z += r.speed * dt;
  checkPeels(r);
  advanceLap(r);
}

/* ---------------- laps, ranks, finish ---------------- */
function advanceLap(kart) {
  let completedLap = 0;
  while (kart.z >= trackLength) {
    kart.z -= trackLength;
    kart.lap++;
    completedLap = kart.lap - 1;
    if (kart.lap > RACE_LAPS && !kart.finished) {
      kart.finished = true;
      kart.finishTime = raceClock;
      if (kart.isPlayer) finishRace();
    }
  }
  kart.progress = (Math.min(kart.lap, RACE_LAPS + 1) - 1) * trackLength + kart.z;
  if (!completedLap || !kart.isPlayer || mode !== 'race') return;
  const lapTime = raceClock - kart.lapClockStart;
  kart.lapClockStart = raceClock;
  if (lapTime > 5 && (!kart.bestLap || lapTime < kart.bestLap)) kart.bestLap = lapTime;
  if (kart.finished) return;
  refreshRanks();
  if (kart.lap === RACE_LAPS) commentate(T('cFinal'));
  const headline = kart.lap === RACE_LAPS
    ? T('finalLap')
    : T('lapDone') + ' ' + completedLap + '/' + RACE_LAPS;
  showBanner(headline + ' · ' + T('pos') + ' ' + kart.rank + '/8', 2.4);
  spawnConfetti(80);
  sfx.lapBell();
}

function refreshRanks() {
  const order = [...karts].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
  order.forEach((kart, i) => {
    if (kart.isPlayer && mode === 'race' && kart.rank !== i + 1) {
      kart.rankFlash = i + 1 < kart.rank ? 1 : -1;
      kart.rankFlashT = 1.4;
      if (raceClock > 3) {                      // name the kart in the swap
        if (i + 1 < kart.rank && order[i + 1]) commentate(T('cPass')(order[i + 1].name, i + 1));
        else if (i + 1 > kart.rank && order[i - 1]) commentate(T('cPassed')(order[i - 1].name, i + 1));
      }
    }
    kart.rank = i + 1;
  });
  return order;
}

function finishRace() {
  mode = 'finish';
  modeClock = 0;
  classification = refreshRanks().map(kart => ({
    name: kart.name,
    body: kart.body,
    isPlayer: kart.isPlayer,
    // unfinished rivals get a projected time from their remaining distance
    time: kart.finished ? kart.finishTime
      : raceClock + (RACE_LAPS * trackLength - kart.progress) / (TOP_SPEED * 0.8),
  }));
  showBanner(T('finish'), 3);
  sfx.fanfare();
  spawnConfetti(160);
}

function startCountdown() {
  mode = 'countdown';
  modeClock = 0;
  countdownLight = 3;
  revvedOnLastLight = false;
  sfx.countBeep(false);
}

/* ---------------- particles (screen-space) ---------------- */
function addParticle(p) { particles.push(p); }
function spawnWindStreak() {
  addParticle({ kind: 'wind', x: VW / 2 + (Math.random() < 0.5 ? -1 : 1) * (150 + Math.random() * 90),
    y: VH - 190 + Math.random() * 150, vx: 0, vy: 520 + Math.random() * 260, life: 0.32, r: 2.5 });
}
function spawnDriftSpark() {
  const col = me.driftCharge > 1.4 ? '#ff5964' : me.driftCharge > 0.55 ? '#ffb703' : '#7ce7ff';
  addParticle({ kind: 'spark', col, x: VW / 2 + (Math.random() - 0.5) * 210, y: VH - 26,
    vx: (Math.random() - 0.5) * 340 - (me.driftDir || 0) * 160, vy: -40 - Math.random() * 110,
    life: 0.4, r: 2.6 + Math.random() * 2.6 });
}
function spawnSmoke() {
  addParticle({ kind: 'smoke', x: VW / 2 + (Math.random() - 0.5) * 150, y: VH - 38,
    vx: (Math.random() - 0.5) * 60 - (me.driftDir || 0) * 90, vy: -30 - Math.random() * 40,
    life: 0.7, r: 10 + Math.random() * 16 });
}
function spawnDirt() {
  addParticle({ kind: 'dirt', x: VW / 2 + (Math.random() - 0.5) * 170, y: VH - 30,
    vx: (Math.random() - 0.5) * 220, vy: -90 - Math.random() * 120, life: 0.55, r: 3 + Math.random() * 5 });
}
function spawnFlame() {
  addParticle({ kind: 'flame', x: VW / 2 + (Math.random() - 0.5) * 90, y: VH - 52,
    vx: (Math.random() - 0.5) * 40, vy: 160 + Math.random() * 120, life: 0.3, r: 12 + Math.random() * 18 });
}
function spawnSparkle() {
  for (let i = 0; i < 16; i++)
    addParticle({ kind: 'glint', x: VW / 2 + (Math.random() - 0.5) * 160, y: VH - 150 - Math.random() * 60,
      vx: (Math.random() - 0.5) * 160, vy: -40 - Math.random() * 120, life: 0.8, r: 3 + Math.random() * 4 });
}
const CONFETTI_COLS = ['#ff5964', '#ffd23c', '#2ec4b6', '#ff9f1c', '#9b5de5', '#ffffff'];
function spawnConfetti(count = 160) {
  for (let i = 0; i < count; i++)
    addParticle({ kind: 'confetti', col: CONFETTI_COLS[i % CONFETTI_COLS.length],
      x: Math.random() * VW, y: -20 - Math.random() * 220,
      vx: (Math.random() - 0.5) * 70, vy: 90 + Math.random() * 150,
      life: 3.4, r: 4 + Math.random() * 6, rot: Math.random() * TAU });
}
function spawnFirework(x, y) {
  const col = ['#ffd23c', '#ff5964', '#2ec4b6', '#f15bb5', '#7ce7ff'][Math.floor(Math.random() * 5)];
  for (let i = 0; i < 42; i++) {
    const angle = i / 42 * TAU, speed = 70 + Math.random() * 130;
    addParticle({ kind: 'firework', col, x, y,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      life: 1.1 + Math.random() * 0.5, r: 2.6 });
  }
}
function stepParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const q = particles[i];
    q.life -= dt;
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    if (q.kind === 'dirt') q.vy += 520 * dt;
    if (q.kind === 'confetti') { q.vy += 60 * dt; q.rot += dt * 7; }
    if (q.kind === 'firework') { q.vy += 90 * dt; q.vx *= 1 - dt * 1.4; }
    if (q.life <= 0) particles.splice(i, 1);
  }
}
function drawParticles() {
  for (const q of particles) {
    const alpha = clamp(q.life * 1.6, 0, 1);
    if (q.kind === 'smoke') {
      g.fillStyle = 'rgba(240,240,245,' + (0.35 * alpha) + ')';
      g.beginPath(); g.arc(q.x, q.y, q.r * (1.6 - q.life), 0, TAU); g.fill();
    } else if (q.kind === 'flame') {
      const grad = g.createRadialGradient(q.x, q.y, 2, q.x, q.y, q.r);
      grad.addColorStop(0, 'rgba(255,240,170,' + alpha + ')');
      grad.addColorStop(0.5, 'rgba(255,140,0,' + 0.8 * alpha + ')');
      grad.addColorStop(1, 'rgba(255,40,0,0)');
      g.fillStyle = grad;
      g.beginPath(); g.arc(q.x, q.y, q.r, 0, TAU); g.fill();
    } else if (q.kind === 'confetti') {
      g.save();
      g.translate(q.x, q.y);
      g.rotate(q.rot);
      g.globalAlpha = alpha;
      g.fillStyle = q.col;
      g.fillRect(-q.r / 2, -q.r / 4, q.r, q.r / 2);
      g.restore();
      g.globalAlpha = 1;
    } else if (q.kind === 'wind') {
      g.strokeStyle = 'rgba(255,255,255,' + 0.55 * alpha + ')';
      g.lineWidth = 3;
      g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x, q.y + 52); g.stroke();
    } else if (q.kind === 'firework') {
      g.globalAlpha = alpha;
      g.fillStyle = q.col;
      g.beginPath(); g.arc(q.x, q.y, q.r, 0, TAU); g.fill();
      g.globalAlpha = 1;
    } else {
      g.fillStyle = q.kind === 'spark' ? q.col
        : q.kind === 'glint' ? 'rgba(255,220,90,' + alpha + ')'
        : 'rgba(150,105,60,' + alpha + ')';
      g.beginPath(); g.arc(q.x, q.y, q.r, 0, TAU); g.fill();
    }
  }
}

/* ---------------- drawing: karts ----------------
   Rear three-quarter view, origin at ground centre, w = overall width.
   Everything is proportioned off w so one function serves the huge player
   kart, distant rivals and the podium. */
function drawKart(cx, groundY, w, def, opts = {}) {
  const h = w * 0.78;
  g.save();
  g.translate(cx, groundY + (opts.bounce || 0));
  g.rotate(opts.tilt || 0);

  // contact shadow
  g.fillStyle = 'rgba(0,0,0,0.32)';
  g.beginPath(); g.ellipse(0, 0, w * 0.52, w * 0.10, 0, 0, TAU); g.fill();

  const tyre = (tx, ty, tw, th) => {
    g.fillStyle = '#15151c';
    roundRect(tx - tw / 2, ty - th, tw, th, tw * 0.32); g.fill();
    g.fillStyle = '#2c2c38';
    roundRect(tx - tw / 2 + tw * 0.14, ty - th * 0.86, tw * 0.72, th * 0.72, tw * 0.24); g.fill();
    g.fillStyle = '#c8ccd8';
    g.beginPath(); g.arc(tx, ty - th * 0.5, tw * 0.20, 0, TAU); g.fill();
    g.fillStyle = '#7c8194';
    g.beginPath(); g.arc(tx, ty - th * 0.5, tw * 0.09, 0, TAU); g.fill();
  };
  tyre(-w * 0.40, -h * 0.02, w * 0.21, h * 0.42);   // rear pair
  tyre( w * 0.40, -h * 0.02, w * 0.21, h * 0.42);
  tyre(-w * 0.44, -h * 0.30, w * 0.13, h * 0.26);   // front pair, peeking out
  tyre( w * 0.44, -h * 0.30, w * 0.13, h * 0.26);

  // floor pan and side pods with a light-catching top edge
  g.fillStyle = def.body;
  roundRect(-w * 0.42, -h * 0.40, w * 0.84, h * 0.30, w * 0.10); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.28)';
  roundRect(-w * 0.42, -h * 0.40, w * 0.84, h * 0.10, w * 0.05); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.25)';
  roundRect(-w * 0.42, -h * 0.17, w * 0.84, h * 0.07, w * 0.03); g.fill();
  // nose cone ahead of the driver
  g.fillStyle = def.body;
  g.beginPath();
  g.moveTo(-w * 0.16, -h * 0.52);
  g.lineTo(w * 0.16, -h * 0.52);
  g.lineTo(w * 0.07, -h * 0.66);
  g.lineTo(-w * 0.07, -h * 0.66);
  g.closePath(); g.fill();

  // seat, torso, racing stripe
  g.fillStyle = '#20202c';
  roundRect(-w * 0.20, -h * 0.72, w * 0.40, h * 0.42, w * 0.09); g.fill();
  g.fillStyle = def.suit;
  roundRect(-w * 0.165, -h * 0.78, w * 0.33, h * 0.36, w * 0.10); g.fill();
  g.fillStyle = def.body;
  roundRect(-w * 0.165, -h * 0.60, w * 0.33, h * 0.09, 4); g.fill();
  // arms reaching for the wheel
  g.strokeStyle = def.suit;
  g.lineWidth = w * 0.085;
  g.lineCap = 'round';
  g.beginPath(); g.moveTo(-w * 0.15, -h * 0.70); g.lineTo(-w * 0.26, -h * 0.56); g.stroke();
  g.beginPath(); g.moveTo( w * 0.15, -h * 0.70); g.lineTo( w * 0.26, -h * 0.56); g.stroke();
  g.strokeStyle = '#15151c';
  g.lineWidth = w * 0.045;
  g.beginPath(); g.arc(0, -h * 0.60, w * 0.17, Math.PI * 1.08, Math.PI * 1.92); g.stroke();

  // helmet: shell, centre stripe, dark visor band seen from behind
  const helmetY = -h * 0.94, helmetR = w * 0.20;
  g.fillStyle = def.body;
  g.beginPath(); g.arc(0, helmetY, helmetR, Math.PI, 0); g.fill();
  roundRect(-helmetR, helmetY - 2, helmetR * 2, helmetR * 0.95, helmetR * 0.4); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.9)';
  roundRect(-helmetR * 0.34, helmetY - helmetR * 1.02, helmetR * 0.68, helmetR * 0.5, helmetR * 0.2); g.fill();
  g.fillStyle = '#101828';
  roundRect(-helmetR * 0.92, helmetY - helmetR * 0.42, helmetR * 1.84, helmetR * 0.42, helmetR * 0.2); g.fill();
  g.fillStyle = 'rgba(140,220,255,0.75)';
  roundRect(-helmetR * 0.7, helmetY - helmetR * 0.36, helmetR * 0.55, helmetR * 0.16, helmetR * 0.08); g.fill();

  // rear wing on struts, with endplates
  g.fillStyle = '#1b1b26';
  g.fillRect(-w * 0.30, -h * 0.62, w * 0.05, h * 0.24);
  g.fillRect( w * 0.25, -h * 0.62, w * 0.05, h * 0.24);
  g.fillStyle = def.body;
  roundRect(-w * 0.41, -h * 0.72, w * 0.82, h * 0.11, w * 0.04); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.35)';
  roundRect(-w * 0.41, -h * 0.72, w * 0.82, h * 0.04, w * 0.02); g.fill();
  g.fillStyle = '#1b1b26';
  roundRect(-w * 0.455, -h * 0.80, w * 0.045, h * 0.20, w * 0.02); g.fill();
  roundRect( w * 0.41,  -h * 0.80, w * 0.045, h * 0.20, w * 0.02); g.fill();
  if (w > 90 && opts.wingLabel) drawText(opts.wingLabel, 0, -h * 0.645, w * 0.085, '#ffffff');
  if (w > 120) {                                  // number roundel
    g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(0, -h * 0.30, w * 0.085, 0, TAU); g.fill();
    drawText(opts.number || '13', 0, -h * 0.295, w * 0.095, '#e63946');
  }

  // twin exhausts, plus boost flames when lit
  for (const ex of [-w * 0.17, w * 0.17]) {
    g.fillStyle = '#9aa0b4';
    g.beginPath(); g.arc(ex, -h * 0.13, w * 0.045, 0, TAU); g.fill();
    g.fillStyle = '#33384a';
    g.beginPath(); g.arc(ex, -h * 0.13, w * 0.026, 0, TAU); g.fill();
    if (opts.flame) {
      const len = w * (0.16 + Math.random() * 0.14);
      const grad = g.createLinearGradient(ex, -h * 0.13, ex, -h * 0.13 + len);
      grad.addColorStop(0, 'rgba(255,246,190,0.95)');
      grad.addColorStop(0.45, 'rgba(255,150,0,0.9)');
      grad.addColorStop(1, 'rgba(255,45,0,0)');
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(ex - w * 0.05, -h * 0.13);
      g.lineTo(ex + w * 0.05, -h * 0.13);
      g.lineTo(ex, -h * 0.13 + len);
      g.closePath(); g.fill();
    }
  }

  if (opts.shield) {                              // coconut-shield bubble
    g.strokeStyle = 'rgba(120,240,255,0.85)';
    g.lineWidth = Math.max(2, w * 0.016);
    g.fillStyle = 'rgba(120,240,255,0.13)';
    g.beginPath(); g.ellipse(0, -h * 0.48, w * 0.56, h * 0.56, 0, 0, TAU); g.fill(); g.stroke();
  }
  g.restore();
}

/* ---------------- drawing: roadside sprites ----------------
   Each painter takes (x, groundY, w, variant) and draws upward from the
   ground line; w is a rough "unit" the road renderer scales by distance. */
function paintPalm(x, y, w, v) {
  const h = w * 2.5, lean = (v - 0.5) * w * 0.7;
  g.strokeStyle = '#7a4a26';
  g.lineWidth = w * 0.13;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(x + lean * 0.3, y - h * 0.6, x + lean, y - h);
  g.stroke();
  g.strokeStyle = '#1e8a4c';
  g.lineWidth = w * 0.09;
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.08 + i * 0.14);
    g.beginPath();
    g.moveTo(x + lean, y - h);
    g.quadraticCurveTo(x + lean + Math.cos(a) * w * 0.85, y - h - Math.sin(a) * w * 0.55,
                       x + lean + Math.cos(a) * w * 1.25, y - h - Math.sin(a) * w * 0.3 + w * 0.42);
    g.stroke();
  }
  g.fillStyle = '#5b8c2a';
  g.beginPath(); g.arc(x + lean - w * 0.12, y - h + w * 0.10, w * 0.13, 0, TAU); g.fill();
  g.beginPath(); g.arc(x + lean + w * 0.12, y - h + w * 0.12, w * 0.12, 0, TAU); g.fill();
}

const STALL_AWING = [['#e63946', '#fff3d6'], ['#ffb703', '#fff3d6'],
                     ['#2ec4b6', '#ffffff'], ['#ff7a3c', '#ffe9b0']];
function paintStall(x, y, w, v) {
  const stripes = STALL_AWING[Math.floor(v * 4) % 4];
  g.fillStyle = 'rgba(0,0,0,0.3)';
  g.beginPath(); g.ellipse(x, y, w * 0.62, w * 0.10, 0, 0, TAU); g.fill();
  g.fillStyle = '#5a3a22';
  g.fillRect(x - w * 0.5, y - w * 0.62, w, w * 0.62);            // hut
  g.fillStyle = '#ffca7a';
  g.fillRect(x - w * 0.42, y - w * 0.56, w * 0.84, w * 0.30);    // lit interior
  g.fillStyle = '#8a5a30';
  g.fillRect(x - w * 0.55, y - w * 0.30, w * 1.1, w * 0.09);     // counter
  const goods = ['#ff5964', '#ffd23c', '#2ec4b6', '#ff9f1c', '#f15bb5'];
  goods.forEach((col, i) => {
    g.fillStyle = col;
    g.beginPath(); g.arc(x - w * 0.34 + i * w * 0.17, y - w * 0.36, w * 0.055, 0, TAU); g.fill();
  });
  for (let i = 0; i < 8; i++) {                                  // striped awning
    g.fillStyle = stripes[i % 2];
    const ax = x - w * 0.68 + i * w * 0.17;
    g.beginPath();
    g.moveTo(ax, y - w * 0.60);
    g.lineTo(ax + w * 0.17, y - w * 0.60);
    g.lineTo(ax + w * 0.13, y - w * 0.92);
    g.lineTo(ax + w * 0.04, y - w * 0.92);
    g.closePath(); g.fill();
    g.beginPath(); g.arc(ax + w * 0.085, y - w * 0.60, w * 0.085, 0, Math.PI); g.fill();
  }
  g.fillStyle = 'rgba(0,0,0,0.18)';
  g.fillRect(x - w * 0.68, y - w * 0.66, w * 1.36, w * 0.06);
  // festoon bulbs sagging across the stall front
  g.strokeStyle = 'rgba(255,220,150,0.9)';
  g.lineWidth = Math.max(1, w * 0.014);
  g.beginPath();
  g.moveTo(x - w * 0.66, y - w * 0.60);
  g.quadraticCurveTo(x, y - w * 0.42, x + w * 0.66, y - w * 0.60);
  g.stroke();
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    const bx = mixN(x - w * 0.66, x + w * 0.66, t);
    const by = y - w * 0.60 + Math.sin(t * Math.PI) * w * 0.13;
    g.fillStyle = ['#ffd23c', '#ff5964', '#2ec4b6'][i % 3];
    g.beginPath(); g.arc(bx, by + w * 0.05, w * 0.04, 0, TAU); g.fill();
  }
}

function paintLamp(x, y, w) {
  g.strokeStyle = '#2a2140';
  g.lineWidth = w * 0.07;
  g.lineCap = 'round';
  g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - w * 2.1); g.stroke();
  const glow = g.createRadialGradient(x, y - w * 2.15, 2, x, y - w * 2.15, w * 0.55);
  glow.addColorStop(0, 'rgba(255,230,160,0.95)');
  glow.addColorStop(0.25, 'rgba(255,190,90,0.55)');
  glow.addColorStop(1, 'rgba(255,190,90,0)');
  g.fillStyle = glow;
  g.beginPath(); g.arc(x, y - w * 2.15, w * 0.55, 0, TAU); g.fill();
  g.fillStyle = '#fff2c4';
  g.beginPath(); g.arc(x, y - w * 2.15, w * 0.11, 0, TAU); g.fill();
}

function paintBillboard(x, y, w, v) {
  g.fillStyle = '#3a2a1c';
  g.fillRect(x - w * 0.05, y - w * 1.1, w * 0.1, w * 1.1);
  const boards = ['#e63946', '#ffb703', '#2a9d8f', '#6a0572', '#ff7a3c'];
  g.fillStyle = boards[Math.floor(v * 5) % 5];
  roundRect(x - w * 0.85, y - w * 1.95, w * 1.7, w * 0.9, w * 0.08); g.fill();
  g.strokeStyle = '#fff3d6';
  g.lineWidth = w * 0.045;
  roundRect(x - w * 0.78, y - w * 1.88, w * 1.56, w * 0.76, w * 0.06); g.stroke();
  if (w > 46)
    drawText(ADS[Math.floor(v * ADS.length) % ADS.length], x, y - w * 1.5, w * 0.3, '#ffffff');
}

function paintTree(x, y, w, v) {
  g.fillStyle = '#5a3a22';
  g.fillRect(x - w * 0.07, y - w * 0.9, w * 0.14, w * 0.9);
  const greens = ['#1e7a3c', '#27a04c', '#35b85c'];
  for (let i = 0; i < 5; i++) {
    g.fillStyle = greens[i % 3];
    g.beginPath();
    g.arc(x + Math.sin(i * 2.4 + v * 6) * w * 0.42,
          y - w * (1.05 + (i % 3) * 0.34), w * (0.5 - (i % 3) * 0.07), 0, TAU);
    g.fill();
  }
}

function paintScarecrow(x, y, w) {
  g.strokeStyle = '#6b4a26';
  g.lineWidth = w * 0.08;
  g.lineCap = 'round';
  g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - w * 1.5); g.stroke();
  g.beginPath(); g.moveTo(x - w * 0.55, y - w * 1.18); g.lineTo(x + w * 0.55, y - w * 1.28); g.stroke();
  g.fillStyle = '#e63946';
  roundRect(x - w * 0.3, y - w * 1.42, w * 0.6, w * 0.62, w * 0.08); g.fill();   // shirt
  g.fillStyle = '#f2c879';
  g.beginPath(); g.arc(x, y - w * 1.62, w * 0.24, 0, TAU); g.fill();            // head
  g.fillStyle = '#d9a441';                                                      // caping hat
  g.beginPath(); g.ellipse(x, y - w * 1.78, w * 0.46, w * 0.12, 0, 0, TAU); g.fill();
  g.beginPath(); g.arc(x, y - w * 1.8, w * 0.24, Math.PI, 0); g.fill();
}

function paintUmbrella(x, y, w, v) {
  g.strokeStyle = '#e8e2d4';
  g.lineWidth = w * 0.06;
  g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * 0.12, y - w * 1.25); g.stroke();
  const cols = [['#ff5964', '#ffffff'], ['#00b4d8', '#ffffff'], ['#ffb703', '#e63946']][Math.floor(v * 3) % 3];
  for (let i = 0; i < 6; i++) {
    g.fillStyle = cols[i % 2];
    g.beginPath();
    g.moveTo(x + w * 0.12, y - w * 1.55);
    g.arc(x + w * 0.12, y - w * 1.22, w * 0.95,
          Math.PI + i * Math.PI / 6, Math.PI + (i + 1) * Math.PI / 6);
    g.closePath(); g.fill();
  }
}

function paintBoat(x, y, w, v) {
  g.fillStyle = '#8a4a2a';                                       // jukung hull
  g.beginPath();
  g.moveTo(x - w * 0.9, y - w * 0.34);
  g.lineTo(x + w * 0.9, y - w * 0.34);
  g.lineTo(x + w * 0.62, y);
  g.lineTo(x - w * 0.62, y);
  g.closePath(); g.fill();
  g.fillStyle = ['#e63946', '#2a9d8f', '#ffb703'][Math.floor(v * 3) % 3];
  g.fillRect(x - w * 0.9, y - w * 0.46, w * 1.8, w * 0.14);
  g.strokeStyle = '#5a3a22';
  g.lineWidth = w * 0.05;
  g.beginPath(); g.moveTo(x, y - w * 0.4); g.lineTo(x, y - w * 1.5); g.stroke();
  g.fillStyle = '#fff7e6';                                       // lateen sail
  g.beginPath();
  g.moveTo(x, y - w * 1.48);
  g.lineTo(x, y - w * 0.5);
  g.lineTo(x + w * 0.72, y - w * 0.5);
  g.closePath(); g.fill();
}

function paintItemBox(x, y, w, t) {
  const bob = Math.sin(t * 3.2 + x * 0.01) * w * 0.12;
  const s = w * (0.92 + Math.sin(t * 4 + x * 0.01) * 0.07);
  g.save();
  g.translate(x, y - w * 0.75 + bob);
  g.rotate(Math.sin(t * 2.4) * 0.14);
  g.fillStyle = 'rgba(255,210,60,0.35)';
  g.beginPath(); g.arc(0, 0, s * 0.78, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(255,230,140,0.8)';
  g.lineWidth = Math.max(1.5, s * 0.045);
  g.beginPath(); g.ellipse(0, s * 0.86, s * 0.52, s * 0.15, 0, 0, TAU); g.stroke();
  const grad = g.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2);
  grad.addColorStop(0, '#ffe74c');
  grad.addColorStop(0.55, '#ffb703');
  grad.addColorStop(1, '#fb8500');
  g.fillStyle = grad;
  roundRect(-s / 2, -s / 2, s, s, s * 0.16); g.fill();
  g.strokeStyle = '#7a3c00';
  g.lineWidth = Math.max(1.5, s * 0.05);
  roundRect(-s / 2, -s / 2, s, s, s * 0.16); g.stroke();
  g.fillStyle = '#e63946';                                       // ribbon cross
  g.fillRect(-s * 0.09, -s / 2, s * 0.18, s);
  g.fillRect(-s / 2, -s * 0.09, s, s * 0.18);
  drawText('?', 0, 2, s * 0.62, '#ffffff', 'center', 900, '#7a3c00', s * 0.1);
  g.restore();
}

function paintPeel(x, y, w) {
  g.save();
  g.translate(x, y);
  g.strokeStyle = '#ffd23c';
  g.lineWidth = w * 0.16;
  g.lineCap = 'round';
  for (const a of [-0.9, -0.3, 0.35, 0.95]) {
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(Math.sin(a) * w * 0.4, -w * 0.42, Math.sin(a) * w * 0.62, -w * 0.1);
    g.stroke();
  }
  g.fillStyle = '#8a6d1f';
  g.beginPath(); g.arc(0, 0, w * 0.13, 0, TAU); g.fill();
  g.restore();
}

const SPRITE_PAINTERS = {
  stall: (x, y, w, v) => paintStall(x, y, w, v),
  lamp: (x, y, w) => paintLamp(x, y, w * 0.55),
  billboard: (x, y, w, v) => paintBillboard(x, y, w * 0.62, v),
  palm: (x, y, w, v) => paintPalm(x, y, w * 0.62, v),
  tree: (x, y, w, v) => paintTree(x, y, w, v),
  scarecrow: (x, y, w) => paintScarecrow(x, y, w * 0.7),
  umbrella: (x, y, w, v) => paintUmbrella(x, y, w * 0.85, v),
  boat: (x, y, w, v) => paintBoat(x, y, w * 0.95, v),
};
function paintSprite(sprite, x, y, w) {
  if (w < 3) return;
  const painter = SPRITE_PAINTERS[sprite.kind];
  if (painter) painter(x, y, w, sprite.v);
}

/* ---------------- drawing: sky and horizon ---------------- */
const nextZone = () => ZONE_ORDER[ZONE_ORDER.indexOf(currentZone) + 1] || 'market';
function zonePresence(zone) {
  if (zone === currentZone) return 1 - zoneBlend;
  if (zone === nextZone()) return zoneBlend;
  return 0;
}

function drawSky(t) {
  const paintA = ZONE_PAINT[currentZone];
  const paintB = ZONE_PAINT[nextZone()];
  const horizon = VH * 0.46;
  const sky = g.createLinearGradient(0, 0, 0, horizon + 40);
  sky.addColorStop(0, blendHex(paintA.skyTop, paintB.skyTop, zoneBlend));
  sky.addColorStop(0.55, blendHex(paintA.skyMid, paintB.skyMid, zoneBlend));
  sky.addColorStop(1, blendHex(paintA.skyLow, paintB.skyLow, zoneBlend));
  g.fillStyle = sky;
  g.fillRect(0, 0, VW, horizon + 42);

  // stars come out over the night market
  const starAlpha = 0.12 + 0.73 * zonePresence('market');
  g.fillStyle = 'rgba(255,255,255,' + starAlpha + ')';
  for (let i = 0; i < 70; i++) {
    const sx = ((i * 173.3 - skyShift * 0.4) % VW + VW) % VW;
    const sy = (i * 47.7) % (horizon * 0.62);
    const size = i % 5 ? 1.6 : 2.6;
    g.fillRect(sx, sy, size, size);
  }

  // low sun with a halo and retro slats
  const sunX = VW * 0.72 - (skyShift * 0.15 % 260);
  const sunY = horizon - 58;
  const halo = g.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  halo.addColorStop(0, 'rgba(255,236,180,0.95)');
  halo.addColorStop(0.28, 'rgba(255,170,80,0.55)');
  halo.addColorStop(1, 'rgba(255,120,60,0)');
  g.fillStyle = halo;
  g.beginPath(); g.arc(sunX, sunY, 190, 0, TAU); g.fill();
  g.fillStyle = '#ffe9b0';
  g.beginPath(); g.arc(sunX, sunY, 44, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,150,90,0.85)';
  for (let i = 0; i < 3; i++) g.fillRect(sunX - 46, sunY + 12 + i * 13, 92, 4.5);

  // ridge line, then the volcano with its pale crater rim
  g.fillStyle = 'rgba(43,18,66,0.88)';
  g.beginPath();
  g.moveTo(0, horizon + 4);
  for (let x = 0; x <= VW; x += 32) {
    const ridge = horizon - 26
      - Math.abs(Math.sin((x + hillShift * 0.35) * 0.006)) * 44
      - Math.abs(Math.sin((x + hillShift * 0.35) * 0.0017 + 2)) * 30;
    g.lineTo(x, ridge);
  }
  g.lineTo(VW, horizon + 4);
  g.closePath(); g.fill();
  const volcanoX = ((VW * 0.2 - hillShift * 0.3) % (VW + 700) + VW + 700) % (VW + 700) - 350;
  g.fillStyle = 'rgba(56,24,84,0.95)';
  g.beginPath();
  g.moveTo(volcanoX - 230, horizon + 4);
  g.lineTo(volcanoX - 42, horizon - 128);
  g.lineTo(volcanoX + 42, horizon - 128);
  g.lineTo(volcanoX + 230, horizon + 4);
  g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,240,220,0.8)';
  g.beginPath();
  g.moveTo(volcanoX - 42, horizon - 128);
  g.lineTo(volcanoX + 42, horizon - 128);
  g.lineTo(volcanoX + 24, horizon - 106);
  g.lineTo(volcanoX - 24, horizon - 106);
  g.closePath(); g.fill();

  // one signature backdrop per zone, cross-faded at the gates
  const marketA = zonePresence('market');
  const riceA = zonePresence('rice');
  const beachA = zonePresence('beach');
  if (marketA > 0.03) drawFerrisWheel(VW * 0.13 - (hillShift * 0.2 % 180), horizon, marketA, t);
  if (riceA > 0.03) drawTerraceBackdrop(horizon, riceA);
  if (beachA > 0.03) drawSeaBackdrop(horizon, beachA, t);

  g.fillStyle = blendHex(paintA.groundA, paintB.groundA, zoneBlend);
  g.fillRect(0, horizon + 2, VW, VH - horizon);
}

function drawFerrisWheel(cx, horizon, alpha, t) {
  const radius = 86, cy = horizon - radius + 16;
  g.save();
  g.globalAlpha = alpha;
  g.strokeStyle = 'rgba(30,14,54,0.95)';
  g.lineWidth = 7;
  g.beginPath();
  g.moveTo(cx - 52, horizon + 4);
  g.lineTo(cx, cy);
  g.lineTo(cx + 52, horizon + 4);
  g.stroke();
  g.lineWidth = 4;
  g.strokeStyle = 'rgba(255,220,160,0.9)';
  g.beginPath(); g.arc(cx, cy, radius, 0, TAU); g.stroke();
  g.beginPath(); g.arc(cx, cy, radius * 0.68, 0, TAU); g.stroke();
  const cabinCols = ['#ff5964', '#ffd23c', '#2ec4b6', '#ff9f1c', '#f15bb5'];
  for (let i = 0; i < 10; i++) {
    const angle = t * 0.12 + i * TAU / 10;
    const px = cx + Math.cos(angle) * radius;
    const py = cy + Math.sin(angle) * radius;
    g.strokeStyle = 'rgba(255,220,160,0.55)';
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(px, py); g.stroke();
    g.fillStyle = cabinCols[i % cabinCols.length];
    roundRect(px - 10, py - 2, 20, 15, 5); g.fill();
    g.fillStyle = 'rgba(255,246,200,0.95)';
    g.fillRect(px - 6, py + 2, 12, 6);
  }
  g.fillStyle = '#ffe9b0';
  g.beginPath(); g.arc(cx, cy, 8, 0, TAU); g.fill();
  g.restore();
}

function drawTerraceBackdrop(horizon, alpha) {
  g.save();
  g.globalAlpha = alpha;
  const greens = ['#2e7d46', '#35934f', '#3fae5c', '#4cbf6a', '#5ed07c'];
  for (let i = 0; i < 5; i++) {
    const y = horizon - 6 - i * 17;
    const offset = -(hillShift * (0.5 + i * 0.14) % 420);
    const terracePath = () => {
      g.beginPath();
      for (let x = offset - 420; x < VW + 420; x += 210)
        g.quadraticCurveTo(x + 105, y - 24, x + 210, y);
    };
    g.fillStyle = greens[i];
    terracePath();
    g.lineTo(VW, horizon + 4);
    g.lineTo(0, horizon + 4);
    g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,240,190,0.5)';
    g.lineWidth = 2;
    terracePath();
    g.stroke();
  }
  g.restore();
}

function drawSeaBackdrop(horizon, alpha, t) {
  g.save();
  g.globalAlpha = alpha;
  const sea = g.createLinearGradient(0, horizon - 38, 0, horizon + 8);
  sea.addColorStop(0, '#ff9e7d');
  sea.addColorStop(0.4, '#c65d7b');
  sea.addColorStop(1, '#5e3a8c');
  g.fillStyle = sea;
  g.fillRect(0, horizon - 38, VW, 46);
  g.fillStyle = 'rgba(255,236,180,0.75)';            // sun glitter on the water
  for (let i = 0; i < 46; i++) {
    const sx = ((i * 211.7 - t * 26) % VW + VW) % VW;
    const sy = horizon - 34 + (i * 13.3) % 38;
    g.fillRect(sx, sy, 14 + (i % 4) * 7, 2);
  }
  for (const bx of [VW * 0.16, VW * 0.86]) {          // jukung silhouettes
    g.fillStyle = 'rgba(40,16,60,0.9)';
    g.beginPath();
    g.moveTo(bx - 34, horizon - 16);
    g.lineTo(bx + 34, horizon - 16);
    g.lineTo(bx + 20, horizon - 8);
    g.lineTo(bx - 20, horizon - 8);
    g.closePath(); g.fill();
    g.beginPath();
    g.moveTo(bx, horizon - 52);
    g.lineTo(bx, horizon - 16);
    g.lineTo(bx + 26, horizon - 16);
    g.closePath(); g.fill();
  }
  g.restore();
}

/* ---------------- drawing: the road ---------------- */
function projectPoint(point, camX, camY, camZ, out) {
  out.scale = CAM_DEPTH / Math.max(1, point.z - camZ);
  out.x = Math.round(VW / 2 + out.scale * (point.x - camX) * VW / 2);
  out.y = Math.round(VH / 2 - out.scale * (point.y - camY) * VH / 2);
  out.w = Math.round(out.scale * ROAD_HALF * VW / 2);
}
function fillQuad(x1, y1, x2, y2, x3, y3, x4, y4, colour) {
  g.fillStyle = colour;
  g.beginPath();
  g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.lineTo(x4, y4);
  g.closePath(); g.fill();
}
function fogColour(zone, alpha) {
  const c = rgbOf(ZONE_PAINT[zone].skyLow);
  return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + alpha + ')';
}

function drawRoad(t) {
  const p = me;
  const baseSeg = segmentAt(p.z);
  const baseFrac = (wrapZ(p.z) % SEG_LEN) / SEG_LEN;
  const playerSeg = segmentAt(p.z + CAM_DEPTH * CAM_HEIGHT);
  const playerFrac = (wrapZ(p.z + CAM_DEPTH * CAM_HEIGHT) % SEG_LEN) / SEG_LEN;
  const playerY = mixN(playerSeg.near.y, playerSeg.far.y, playerFrac);
  // camera dips a little with speed, more under boost — cheap sense of pace
  const camHeight = CAM_HEIGHT - clamp(p.speed / TOP_SPEED, 0, 1.3) * 95 - (p.boost > 0 ? 85 : 0);
  const camZ = wrapZ(p.z);
  let maxY = VH;                       // hill-crest clipping line
  let curveX = 0;
  let curveDX = -(baseSeg.curve * baseFrac);
  const visible = [];

  for (let n = 0; n < DRAW_SEGMENTS; n++) {
    const seg = segments[(baseSeg.index + n) % segments.length];
    seg.looped = seg.index < baseSeg.index;
    seg.fog = Math.pow(n / DRAW_SEGMENTS, 2) * 0.92;
    seg.clipY = maxY;
    const zShift = seg.looped ? trackLength : 0;
    projectPoint(seg.near, p.x * ROAD_HALF - curveX, camHeight + playerY, camZ - zShift, seg.scrNear);
    projectPoint(seg.far, p.x * ROAD_HALF - curveX - curveDX, camHeight + playerY, camZ - zShift, seg.scrFar);
    curveX += curveDX;
    curveDX += seg.curve;
    if (seg.scrFar.y >= seg.scrNear.y || seg.scrFar.y >= maxY) continue;
    visible.push(seg);
    paintSegmentBand(seg);
    maxY = seg.scrNear.y;
  }

  // everything standing on the road, far to near so nearer karts overlap
  for (let n = visible.length - 1; n >= 0; n--) {
    const seg = visible[n];
    if (seg.zone === 'market') paintFestoonLights(seg, t);
    for (const sprite of seg.decor) {
      if (sprite.kind === 'gantry' || sprite.kind === 'arch') { paintArch(seg, sprite); continue; }
      const scale = seg.scrNear.scale;
      const sx = seg.scrNear.x + scale * sprite.offset * ROAD_HALF * VW / 2;
      const sw = scale * VW / 2 * 760;
      if (seg.scrNear.y > seg.clipY + 4 && sw < 900) continue;   // hidden behind a crest
      paintSprite(sprite, sx, seg.scrNear.y, sw);
    }
    if (seg.boxes) for (const box of seg.boxes) {
      if (box.respawn > 0) continue;
      const sx = seg.scrNear.x + seg.scrNear.scale * box.x * ROAD_HALF * VW / 2;
      paintItemBox(sx, seg.scrNear.y, seg.scrNear.scale * VW / 2 * 282, t);
    }
    for (const peel of seg.peels) {
      const sx = seg.scrNear.x + seg.scrNear.scale * peel.x * ROAD_HALF * VW / 2;
      paintPeel(sx, seg.scrNear.y, seg.scrNear.scale * VW / 2 * 300);
    }
    paintRivalsOnSegment(seg, t);
  }
}

function paintSegmentBand(seg) {
  const paint = ZONE_PAINT[seg.zone];
  const near = seg.scrNear, far = seg.scrFar;
  g.fillStyle = seg.band ? paint.groundA : paint.groundB;
  g.fillRect(0, far.y, VW, near.y - far.y);
  if (seg.zone === 'rice' && seg.band) {          // flooded-terrace sheen
    g.fillStyle = 'rgba(140,220,255,0.28)';
    g.fillRect(0, far.y, VW, Math.max(1, (near.y - far.y) * 0.4));
  }
  const rumbleNear = near.w / 9, rumbleFar = far.w / 9;
  const rumbleCol = seg.band ? paint.rumbleA : paint.rumbleB;
  fillQuad(near.x - near.w - rumbleNear, near.y, near.x - near.w, near.y,
           far.x - far.w, far.y, far.x - far.w - rumbleFar, far.y, rumbleCol);
  fillQuad(near.x + near.w + rumbleNear, near.y, near.x + near.w, near.y,
           far.x + far.w, far.y, far.x + far.w + rumbleFar, far.y, rumbleCol);
  fillQuad(near.x - near.w, near.y, near.x + near.w, near.y,
           far.x + far.w, far.y, far.x - far.w, far.y,
           seg.band ? paint.roadA : paint.roadB);
  if (seg.index < 3) paintStartCheckers(seg);
  if (seg.band) {                                  // dashed lane lines
    const lwNear = near.w * 0.018, lwFar = far.w * 0.018;
    for (const laneX of [-1 / 3, 1 / 3]) {
      fillQuad(near.x + near.w * laneX - lwNear, near.y, near.x + near.w * laneX + lwNear, near.y,
               far.x + far.w * laneX + lwFar, far.y, far.x + far.w * laneX - lwFar, far.y, paint.lane);
    }
  }
  if (seg.fog > 0.02) {
    g.fillStyle = fogColour(seg.zone, seg.fog);
    g.fillRect(0, far.y, VW, near.y - far.y);
  }
}

function paintStartCheckers(seg) {
  const cols = 10, near = seg.scrNear, far = seg.scrFar;
  for (let i = 0; i < cols; i++) {
    const f1 = -1 + 2 * i / cols, f2 = -1 + 2 * (i + 1) / cols;
    fillQuad(near.x + near.w * f1, near.y, near.x + near.w * f2, near.y,
             far.x + far.w * f2, far.y, far.x + far.w * f1, far.y,
             (i + seg.index) % 2 ? '#14141c' : '#ffffff');
  }
}

function paintFestoonLights(seg, t) {
  // strings of coloured bulbs sagging across the night-market street
  if (seg.index % 9 !== 4 || seg.scrNear.w <= 40 || seg.scrNear.w >= 400) return;
  const w = seg.scrNear.w;
  const topY = seg.scrNear.y - w * 0.78;
  g.strokeStyle = 'rgba(20,10,40,0.85)';
  g.lineWidth = Math.max(1.5, w * 0.012);
  g.beginPath();
  g.moveTo(seg.scrNear.x - w * 1.25, topY);
  g.quadraticCurveTo(seg.scrNear.x, topY + w * 0.30, seg.scrNear.x + w * 1.25, topY);
  g.stroke();
  const bulbCols = ['#ffd23c', '#ff5964', '#2ec4b6', '#ff9f1c', '#f15bb5'];
  for (let i = 0; i <= 14; i++) {
    const tt = i / 14;
    const bx = mixN(seg.scrNear.x - w * 1.25, seg.scrNear.x + w * 1.25, tt);
    const by = topY + Math.sin(tt * Math.PI) * w * 0.15 + w * 0.035;
    const br = Math.min(7, Math.max(1.6, w * 0.028)) * (0.85 + 0.3 * Math.sin(t * 5 + i * 1.7));
    g.fillStyle = bulbCols[i % bulbCols.length];
    g.beginPath(); g.arc(bx, by, br, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,244,200,0.85)';
    g.beginPath(); g.arc(bx, by, br * 0.45, 0, TAU); g.fill();
  }
}

function paintRivalsOnSegment(seg, t) {
  for (const r of karts) {
    if (r.isPlayer) continue;
    if (segmentAt(r.z) !== seg) continue;
    const frac = (wrapZ(r.z) % SEG_LEN) / SEG_LEN;
    const scale = mixN(seg.scrNear.scale, seg.scrFar.scale, frac);
    const sx = mixN(seg.scrNear.x, seg.scrFar.x, frac) + scale * r.x * ROAD_HALF * VW / 2;
    const sy = mixN(seg.scrNear.y, seg.scrFar.y, frac);
    const kw = scale * VW / 2 * 560;
    if (kw < 4) continue;
    const tilt = r.spin > 0 ? Math.sin(t * 22) * 0.7 : clamp(seg.curve * 0.02, -0.12, 0.12);
    drawKart(sx, sy, kw, r, {
      tilt,
      flame: r.boost > 0,
      wingLabel: r.name,
      number: String(karts.indexOf(r)),
      bounce: Math.sin(t * 18 + r.wobble) * kw * 0.008,
    });
    if (kw > 64 && mode !== 'title')
      drawText(r.name, sx, sy - kw * 0.98, Math.min(21, kw * 0.17),
               '#ffffff', 'center', 900, 'rgba(20,8,40,0.85)', 4);
  }
}

function paintArch(seg, sprite) {
  const s = seg.scrNear, w = s.w;
  if (w < 26) return;
  const topY = s.y - w * 0.92;
  const poleW = Math.max(3, w * 0.045);
  g.fillStyle = '#241638';
  g.fillRect(s.x - w - poleW, topY, poleW, s.y - topY);
  g.fillRect(s.x + w, topY, poleW, s.y - topY);
  const flagCols = ['#ff5964', '#ffd23c', '#2ec4b6', '#ff9f1c', '#f15bb5', '#ffffff'];
  for (let i = 0; i < 12; i++) {                  // bunting under the banner
    const fx = mixN(s.x - w, s.x + w, i / 12);
    const fy = topY + w * 0.16 + Math.sin(i / 12 * Math.PI) * w * 0.07;
    g.fillStyle = flagCols[i % flagCols.length];
    g.beginPath();
    g.moveTo(fx, fy);
    g.lineTo(fx + w / 6, fy);
    g.lineTo(fx + w / 12, fy + w * 0.13);
    g.closePath(); g.fill();
  }
  const bannerH = w * 0.34;
  const grad = g.createLinearGradient(0, topY, 0, topY + bannerH);
  if (sprite.kind === 'gantry') { grad.addColorStop(0, '#e63946'); grad.addColorStop(1, '#9d1c31'); }
  else { grad.addColorStop(0, '#2a9d8f'); grad.addColorStop(1, '#17665c'); }
  g.fillStyle = grad;
  roundRect(s.x - w * 1.04, topY - bannerH * 0.15, w * 2.08, bannerH, Math.min(16, w * 0.05));
  g.fill();
  g.strokeStyle = '#ffd23c';
  g.lineWidth = Math.max(2, w * 0.014);
  roundRect(s.x - w * 1.04, topY - bannerH * 0.15, w * 2.08, bannerH, Math.min(16, w * 0.05));
  g.stroke();
  const label = sprite.kind === 'gantry' ? '★ BALAP NUSA ★' : T(sprite.zone);
  drawText(label, s.x, topY + bannerH * 0.36, Math.min(64, w * 0.21),
           '#ffffff', 'center', 900, 'rgba(0,0,0,0.35)', 4);
  if (sprite.kind === 'gantry' && mode === 'countdown') {
    for (let i = 0; i < 3; i++) {
      const lit = countdownLight <= 3 - i;
      g.fillStyle = lit ? (countdownLight === 0 ? '#2ee66b' : '#ff2e3e') : '#3a2a4a';
      g.beginPath();
      g.arc(s.x + (i - 1) * w * 0.34, topY + bannerH * 0.95, Math.max(5, w * 0.075), 0, TAU);
      g.fill();
      g.strokeStyle = '#ffd23c';
      g.lineWidth = 2;
      g.stroke();
    }
  }
}

/* ---------------- drawing: HUD ---------------- */
function hudPanel(x, y, w, h) {
  g.fillStyle = 'rgba(18,8,38,0.62)';
  roundRect(x, y, w, h, 14); g.fill();
  g.strokeStyle = 'rgba(255,210,60,0.75)';
  g.lineWidth = 2;
  roundRect(x, y, w, h, 14); g.stroke();
}
function meterBar(x, y, w, frac, colour) {
  g.fillStyle = 'rgba(255,255,255,0.22)';
  roundRect(x, y, w, 18, 9); g.fill();
  if (frac > 0) {
    g.fillStyle = colour;
    roundRect(x, y, w * clamp(frac, 0, 1), 18, 9); g.fill();
  }
}

function drawMinimap() {
  const mw = 168, mh = 104, mx = VW - mw - 18, my = 118;
  hudPanel(mx, my, mw, mh);
  const px = p => mx + 12 + (p[0] - mapBounds.x0) / (mapBounds.x1 - mapBounds.x0) * (mw - 24);
  const py = p => my + 22 + (p[1] - mapBounds.y0) / (mapBounds.y1 - mapBounds.y0) * (mh - 32);
  g.strokeStyle = 'rgba(255,255,255,0.9)';
  g.lineWidth = 6;
  g.lineJoin = 'round';
  g.beginPath();
  mapPoints.forEach((p, i) => { if (i) g.lineTo(px(p), py(p)); else g.moveTo(px(p), py(p)); });
  g.closePath(); g.stroke();
  // the loop painted in its three zone colours: market gold, rice green, beach coral
  const zoneCols = { market: '#ffb703', rice: '#35d465', beach: '#ff7a8a' };
  g.lineWidth = 3;
  for (let i = 0; i < mapPoints.length; i += 4) {
    const j = (i + 4) % mapPoints.length;
    g.strokeStyle = zoneCols[segments[i].zone];
    g.beginPath();
    g.moveTo(px(mapPoints[i]), py(mapPoints[i]));
    g.lineTo(px(mapPoints[j]), py(mapPoints[j]));
    g.stroke();
  }
  const start = mapPoints[0];                     // chequered start/finish marker
  g.fillStyle = '#ffffff';
  g.fillRect(px(start) - 5, py(start) - 5, 10, 10);
  g.fillStyle = '#14141c';
  g.fillRect(px(start) - 5, py(start) - 5, 5, 5);
  g.fillRect(px(start), py(start), 5, 5);
  drawText(T('trackMap'), mx + mw / 2, my + 13, 11, 'rgba(255,233,176,0.9)');
  for (const kart of karts) {
    const idx = Math.floor(wrapZ(kart.z) / SEG_LEN) % segments.length;
    const p = mapPoints[idx];
    g.fillStyle = kart.body;
    g.beginPath(); g.arc(px(p), py(p), kart.isPlayer ? 6 : 4.4, 0, TAU); g.fill();
    g.strokeStyle = '#fff';
    g.lineWidth = 1.6;
    g.stroke();
    if (kart.isPlayer) {
      g.strokeStyle = 'rgba(255,210,60,0.9)';
      g.lineWidth = 2.4;
      g.beginPath(); g.arc(px(p), py(p), 9 + Math.sin(elapsed * 6) * 2, 0, TAU); g.stroke();
    }
  }
}

function drawItemIcon(kind, x, y, s) {
  g.save();
  g.translate(x, y);
  if (kind === 'chili') {
    g.strokeStyle = '#2e8b3a';
    g.lineWidth = s * 0.12;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-s * 0.1, -s * 0.42);
    g.quadraticCurveTo(s * 0.16, -s * 0.6, s * 0.34, -s * 0.5);
    g.stroke();
    g.fillStyle = '#e01f26';
    g.beginPath();
    g.moveTo(-s * 0.22, -s * 0.4);
    g.quadraticCurveTo(s * 0.42, -s * 0.1, s * 0.06, s * 0.5);
    g.quadraticCurveTo(-s * 0.06, s * 0.1, -s * 0.34, -s * 0.18);
    g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.55)';
    g.beginPath(); g.ellipse(-s * 0.08, -s * 0.14, s * 0.07, s * 0.2, 0.5, 0, TAU); g.fill();
  } else if (kind === 'coco') {
    g.fillStyle = '#6b4a26';
    g.beginPath(); g.arc(0, s * 0.05, s * 0.42, 0, TAU); g.fill();
    g.fillStyle = '#8a6238';
    g.beginPath(); g.arc(-s * 0.13, -s * 0.1, s * 0.2, 0, TAU); g.fill();
    g.fillStyle = '#3a2812';
    for (const [dx, dy] of [[-0.14, -0.16], [0.12, -0.2], [0, -0.02]]) {
      g.beginPath(); g.arc(dx * s, dy * s, s * 0.06, 0, TAU); g.fill();
    }
    g.strokeStyle = 'rgba(120,240,255,0.9)';
    g.lineWidth = s * 0.05;
    g.beginPath(); g.arc(0, s * 0.05, s * 0.52, 0, TAU); g.stroke();
  } else if (kind === 'banana') {
    paintPeel(0, s * 0.34, s * 0.95);
  } else if (kind === 'cannon') {
    g.fillStyle = '#6b4a26';
    g.beginPath(); g.arc(-s * 0.24, s * 0.18, s * 0.3, 0, TAU); g.fill();
    g.strokeStyle = '#ffd23c';
    g.lineWidth = s * 0.09;
    g.lineCap = 'round';
    for (const a of [-0.5, 0, 0.5]) {
      g.beginPath();
      g.moveTo(s * 0.05, s * 0.05 + a * s * 0.3);
      g.lineTo(s * 0.48, s * 0.05 + a * s * 0.42);
      g.stroke();
    }
  }
  g.restore();
}

function drawHUD(t) {
  const p = me;
  // position + lap counter, top-left, with whole-race progress underneath
  hudPanel(16, 14, 212, 104);
  drawText(T('pos') + ' ' + p.rank, 40, 44, 40, '#ffd23c', 'left', 900, 'rgba(0,0,0,0.4)', 5);
  drawText('/ 8', 168, 52, 22, '#ffffff', 'left');
  drawText(T('lap') + ' ' + Math.min(p.lap, RACE_LAPS) + '/' + RACE_LAPS, 40, 80, 24, '#ffffff', 'left');
  if (p.rankFlash)
    drawText(p.rankFlash > 0 ? '▲' : '▼', 208, 44, 21, p.rankFlash > 0 ? '#2ee66b' : '#ff5964');
  const raceFrac = clamp(((Math.min(p.lap, RACE_LAPS) - 1) + wrapZ(p.z) / trackLength) / RACE_LAPS, 0, 1);
  g.fillStyle = 'rgba(255,255,255,0.22)';
  roundRect(40, 96, 168, 9, 5); g.fill();
  if (raceFrac > 0) {
    g.fillStyle = '#2ec4b6';
    roundRect(40, 96, 168 * raceFrac, 9, 5); g.fill();
  }

  // race clock top-centre, best lap under it once one is banked
  hudPanel(VW / 2 - 92, 14, 184, 46);
  drawText(clockText(raceClock), VW / 2, 38, 30, '#ffffff');
  if (p.bestLap)
    drawText(T('bestLap') + ' ' + clockText(p.bestLap), VW / 2, 74, 14,
             '#7ce7ff', 'center', 800, 'rgba(20,8,40,0.8)', 4);

  // live commentary ticker under the clock
  if (tickerT > 0 && tickerText) {
    g.font = '800 17px ' + FONT;
    const tickerW = Math.min(560, g.measureText(tickerText).width + 44);
    const tickerY = p.bestLap ? 88 : 66;
    hudPanel(VW / 2 - tickerW / 2, tickerY, tickerW, 32);
    drawText(tickerText, VW / 2, tickerY + 17, 17, '#ffe9b0');
  }

  // item slot, top-right: roulette spin, held item, or the grab-a-box hint
  hudPanel(VW - 116, 14, 100, 100);
  if (p.roulette > 0) {
    drawItemIcon(ITEM_KINDS[Math.floor(t * 14) % 4], VW - 62, 58, 58);
  } else if (p.item) {
    drawItemIcon(p.item, VW - 62, 58, 62 * (1 + Math.sin(t * 6) * 0.06));
    const name = T('itemNames')[p.item] || '';
    drawText(name, VW - 62, 88, name.length > 12 ? 9.5 : name.length > 10 ? 10.5 : 12.5, '#ffffff');
    drawText('SPACE', VW - 62, 102, 11, '#ffd23c');
  } else {
    drawText('?', VW - 62, 52, 44, 'rgba(255,255,255,0.35)');
    drawText(T('grabBox'), VW - 62, 92, 11, 'rgba(255,233,176,0.85)');
  }
  drawMinimap();

  // speedometer, bottom-right
  const kmh = Math.round(p.speed / TOP_SPEED * 148);
  hudPanel(VW - 196, VH - 84, 180, 68);
  drawText(String(kmh), VW - 84, VH - 50, 44, p.boost > 0 ? '#ff9f1c' : '#ffffff',
           'right', 900, 'rgba(0,0,0,0.4)', 5);
  drawText(T('kmh'), VW - 36, VH - 42, 18, '#ffd23c', 'right');
  g.fillStyle = 'rgba(255,255,255,0.22)';
  roundRect(VW - 188, VH - 26, 164, 8, 4); g.fill();
  g.fillStyle = p.boost > 0 ? '#ff5964' : '#ffb703';
  roundRect(VW - 188, VH - 26, 164 * clamp(p.speed / (TOP_SPEED * 1.32), 0, 1), 8, 4); g.fill();

  // drift charge meter, bottom-left (blue building, gold banked, red maxed)
  if (p.driftDir || p.driftCharge > 0) {
    hudPanel(16, VH - 64, 300, 48);
    drawText(p.driftCharge > 0.55 ? T('turboReady') : T('drift'), 32, VH - 40, 16,
             p.driftCharge > 0.55 ? '#ffd23c' : '#7ce7ff', 'left');
    const frac = clamp(p.driftCharge / 1.4, 0, 1);
    meterBar(172, VH - 50, 128, frac, frac >= 1 ? '#ff5964' : frac > 0.4 ? '#ffb703' : '#2ec4b6');
  }
  // slipstream charge stacks above the drift meter while it builds
  if (p.slipCharge > 0) {
    const sy = (p.driftDir || p.driftCharge > 0) ? VH - 118 : VH - 64;
    hudPanel(16, sy, 300, 48);
    drawText(T('slip'), 32, sy + 24, 15, '#aef3ff', 'left');
    meterBar(172, sy + 15, 128, p.slipCharge / 1.1, '#7ce7ff');
  }

  // speed lines at the edges when flat out or boosting
  if (p.boost > 0 || p.speed > TOP_SPEED * 0.93) {
    g.strokeStyle = 'rgba(255,255,255,' + (p.boost > 0 ? 0.35 : 0.18) + ')';
    g.lineWidth = 3;
    for (let i = 0; i < 14; i++) {
      const y = (i * 67 + t * 900) % VH;
      const x = i % 2 ? 30 + ((i * 37) % 120) : VW - 150 + ((i * 41) % 120);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 46); g.stroke();
    }
  }

  if (bannerT > 0) {
    g.globalAlpha = clamp(bannerT, 0, 1);
    drawText(bannerText, VW / 2, 146, 44 * (1 + Math.max(0, bannerT - 1.9) * 0.6),
             '#ffd23c', 'center', 900, '#5e1040', 10);
    g.globalAlpha = 1;
  }
  if (toastT > 0)
    drawText(toastText, VW / 2, 198, 32, '#ffffff', 'center', 900, 'rgba(94,16,64,0.9)', 7);
}

function drawPlayerKart(t) {
  const p = me;
  const speedFrac = p.speed / TOP_SPEED;
  const bounce = p.offroad && p.speed > 0 ? Math.sin(t * 46) * 4 : Math.sin(t * 16) * 1.6 * speedFrac;
  const tilt = p.spin > 0 ? Math.sin(t * 20) * 0.65
    : clamp(p.steerLean * 0.10 + (p.driftDir ? p.driftDir * 0.21 : 0), -0.34, 0.34);
  if (currentZone === 'market' && mode !== 'title') {   // headlight wash
    const glow = g.createRadialGradient(VW / 2, VH - 120, 10, VW / 2, VH - 120, 300);
    glow.addColorStop(0, 'rgba(255,240,190,0.20)');
    glow.addColorStop(1, 'rgba(255,240,190,0)');
    g.fillStyle = glow;
    g.beginPath(); g.ellipse(VW / 2, VH - 120, 300, 120, 0, 0, TAU); g.fill();
  }
  drawKart(VW / 2 + p.steerLean * 14, VH - 6, 252 + speedFrac * 16, p, {
    tilt, bounce,
    flame: p.boost > 0 || mode === 'title',
    shield: p.shield > 0,
    wingLabel: 'NUSA',
    number: '13',
  });
}

/* ---------------- drawing: screens ---------------- */
function drawTitle(t) {
  // one-line masthead across the top so the starting grid stays visible
  const pulse = 1 + Math.sin(t * 2.6) * 0.012;
  g.save();
  g.translate(VW / 2, 64);
  g.scale(pulse, pulse);
  g.font = '900 92px ' + FONT;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  const wBalap = g.measureText('BALAP ').width;
  const wNusa = g.measureText('NUSA').width;
  const leftX = -(wBalap + wNusa) / 2 + wBalap / 2;
  const rightX = (wBalap + wNusa) / 2 - wNusa / 2;
  g.lineWidth = 18;
  g.strokeStyle = '#5e1040';
  g.strokeText('BALAP ', leftX, 0);
  g.strokeText('NUSA', rightX, 0);
  g.fillStyle = '#ffffff';
  g.fillText('BALAP ', leftX, 0);
  const gold = g.createLinearGradient(0, -46, 0, 50);
  gold.addColorStop(0, '#ffe74c');
  gold.addColorStop(0.55, '#ffb703');
  gold.addColorStop(1, '#fb8500');
  g.fillStyle = gold;
  g.fillText('NUSA', rightX, 0);
  g.restore();

  hudPanel(VW / 2 - 330, 116, 660, 38);
  drawText(T('subtitle'), VW / 2, 136, 24, '#ffd23c');
  for (let i = 0; i < 40; i++) {                  // chequered frame strips
    g.fillStyle = i % 2 ? '#14141c' : '#ffffff';
    g.fillRect(i * 32, 0, 32, 13);
    g.fillRect(i * 32, VH - 13, 32, 13);
  }
  // brief chips + start prompt in one slim dock, clear of the grid
  g.fillStyle = 'rgba(18,8,38,0.9)';
  roundRect(VW / 2 - 470, VH - 92, 940, 76, 14); g.fill();
  g.strokeStyle = 'rgba(255,210,60,0.75)';
  g.lineWidth = 2;
  roundRect(VW / 2 - 470, VH - 92, 940, 76, 14); g.stroke();
  drawText(T('chips'), VW / 2, VH - 74, 18, '#7ce7ff');
  g.globalAlpha = 0.72 + Math.sin(t * 5) * 0.28;
  drawText(T('pressStart'), VW / 2, VH - 46, 25, '#ffffff', 'center', 900, '#5e1040', 7);
  g.globalAlpha = 1;
  drawText(T('controls'), VW / 2, VH - 24, 15, '#ffe9b0', 'center', 700, 'rgba(30,8,50,0.85)', 4);
}

function drawCountdown() {
  const label = countdownLight > 0 ? String(countdownLight) : T('go');
  const scale = 1 + (1 - (modeClock % 1)) * 0.35;
  drawText(label, VW / 2, 168, 110 * scale,
           countdownLight > 0 ? '#ff5964' : '#2ee66b', 'center', 900, '#2a0a3a', 14);
}

function drawTrophy(x, y, s) {
  g.save();
  g.translate(x, y);
  const gold = g.createLinearGradient(0, -s, 0, s);
  gold.addColorStop(0, '#ffe74c');
  gold.addColorStop(1, '#e08a00');
  g.fillStyle = gold;
  g.beginPath();
  g.moveTo(-s * 0.42, -s * 0.8);
  g.lineTo(s * 0.42, -s * 0.8);
  g.quadraticCurveTo(s * 0.4, -s * 0.05, 0, 0);
  g.quadraticCurveTo(-s * 0.4, -s * 0.05, -s * 0.42, -s * 0.8);
  g.fill();
  g.strokeStyle = '#e08a00';
  g.lineWidth = s * 0.13;
  g.beginPath(); g.arc(-s * 0.5, -s * 0.52, s * 0.24, Math.PI * 0.5, Math.PI * 1.6); g.stroke();
  g.beginPath(); g.arc(s * 0.5, -s * 0.52, s * 0.24, -Math.PI * 0.6, Math.PI * 0.5); g.stroke();
  g.fillRect(-s * 0.09, 0, s * 0.18, s * 0.42);
  roundRect(-s * 0.34, s * 0.42, s * 0.68, s * 0.2, s * 0.06); g.fill();
  drawText('★', 0, -s * 0.44, s * 0.5, '#fff3d6');
  g.restore();
}

function drawResults(t) {
  g.fillStyle = 'rgba(16,6,34,0.55)';
  g.fillRect(0, 0, VW, VH);
  hudPanel(VW / 2 - 430, 40, 860, 400);
  drawText(T('finish') + '  ' + T('results'), VW / 2, 76, 38, '#ffd23c',
           'center', 900, 'rgba(0,0,0,0.4)', 6);
  const medalCols = ['#ffd23c', '#dfe6f2', '#e59a5a'];

  // podium on the left: top-three karts on stepped blocks, trophy overhead
  const podiumX = [VW / 2 - 268, VW / 2 - 370, VW / 2 - 166];
  const podiumH = [118, 84, 58];
  const podiumBase = 392;
  [1, 0, 2].forEach(i => {
    const entry = classification[i];
    if (!entry) return;
    const x = podiumX[i], h = podiumH[i];
    g.fillStyle = ['#8a6d1f', '#5a6478', '#7a4a26'][i];
    roundRect(x - 48, podiumBase - h, 96, h, 8); g.fill();
    g.fillStyle = medalCols[i];
    roundRect(x - 48, podiumBase - h, 96, 10, 5); g.fill();
    drawText(String(i + 1), x, podiumBase - h / 2 + 8, 34, '#ffffff',
             'center', 900, 'rgba(0,0,0,0.45)', 5);
    const def = karts.find(k => k.name === entry.name) || { body: entry.body, suit: '#ffffff' };
    drawKart(x, podiumBase - h - 2, 104, def, { bounce: Math.sin(t * 6 + i * 2) * 2 });
    drawText(entry.name, x, podiumBase - h - 94, 19,
             entry.isPlayer ? '#ffd23c' : '#ffffff', 'center', 900, 'rgba(20,8,40,0.85)', 4);
  });
  drawText(T('podium'), VW / 2 - 268, 104, 16, '#7ce7ff');
  drawTrophy(VW / 2 - 268, 140 + Math.sin(t * 3) * 3, 30);

  // full classification on the right
  classification.forEach((entry, i) => {
    const y = 128 + i * 33, x0 = VW / 2 - 96;
    if (entry.isPlayer) {
      g.fillStyle = 'rgba(255,210,60,0.22)';
      roundRect(x0 - 14, y - 15, 500, 30, 10); g.fill();
    }
    if (i < 3) {
      g.fillStyle = medalCols[i];
      g.beginPath(); g.arc(x0 + 16, y, 13, 0, TAU); g.fill();
      drawText(String(i + 1), x0 + 16, y + 1, 18, '#4a2a00');
    } else {
      drawText((i + 1) + '.', x0 + 16, y, 21, '#ffffff');
    }
    g.fillStyle = entry.body;
    roundRect(x0 + 44, y - 10, 32, 20, 6); g.fill();
    g.strokeStyle = '#fff';
    g.lineWidth = 1.6;
    roundRect(x0 + 44, y - 10, 32, 20, 6); g.stroke();
    drawText(entry.name, x0 + 90, y, 24, entry.isPlayer ? '#ffd23c' : '#ffffff', 'left');
    drawText(clockText(entry.time), x0 + 470, y, 23, '#ffffff', 'right');
  });
  if (me.bestLap)
    drawText(T('bestLap') + ' ' + clockText(me.bestLap), VW / 2 + 150, 402, 17, '#7ce7ff');
  g.globalAlpha = 0.65 + Math.sin(t * 5) * 0.35;
  drawText(T('again'), VW / 2 - 268, 418, 19, '#ffffff');
  g.globalAlpha = 1;
}

function drawPaused() {
  g.fillStyle = 'rgba(16,6,34,0.6)';
  g.fillRect(0, 0, VW, VH);
  drawText(T('paused'), VW / 2, VH / 2 - 26, 56, '#ffd23c', 'center', 900, '#2a0a3a', 10);
  drawText(T('resume'), VW / 2, VH / 2 + 28, 22, '#ffffff');
}

/* ---------------- main loop ---------------- */
let lastTimestamp = 0;
let elapsed = 0;

function frame(timestamp) {
  requestAnimationFrame(frame);
  const dt = clamp((timestamp - lastTimestamp) / 1000 || 0.016, 0, 0.05);
  lastTimestamp = timestamp;
  elapsed += dt;
  if (!SHOT) stepGame(dt);       // screenshot frames are staged, not simulated
  drawScene(elapsed);
}

function stepGame(dt) {
  modeClock += dt;
  if (bannerT > 0) bannerT -= dt;
  if (toastT > 0) toastT -= dt;
  if (tickerT > 0) tickerT -= dt;
  if (shake > 0) shake = Math.max(0, shake - dt * 1.6);
  if (me && me.rankFlashT > 0) {
    me.rankFlashT -= dt;
    if (me.rankFlashT <= 0) me.rankFlash = 0;
  }
  stepMusic(dt);
  if (engineGain) {
    const engineOn = (mode === 'race' || mode === 'countdown') && !muted;
    engineGain.gain.value = mixN(engineGain.gain.value,
      engineOn ? 0.045 + me.speed / TOP_SPEED * 0.05 : 0, 0.1);
    engineOsc.frequency.value = 55 + me.speed / TOP_SPEED * 190 + (me.boost > 0 ? 60 : 0);
  }

  if (mode === 'countdown') {
    // revving through the last red light earns the rocket start
    revvedOnLastLight = modeClock > 2.55 && modeClock < 3.05 && input.gas;
    const light = 3 - Math.floor(modeClock);
    if (light !== countdownLight && light >= 0) {
      countdownLight = light;
      sfx.countBeep(light === 0);
    }
    if (modeClock >= 3.7) {
      mode = 'race';
      raceClock = 0;
      me.lapClockStart = 0;
      if (revvedOnLastLight) {
        me.boost = 1.5;
        showToast(T('rocket'));
        sfx.boost();
      }
    }
    refreshRanks();
  } else if (mode === 'race') {
    raceClock += dt;
    updatePlayer(dt);
    for (const kart of karts) if (!kart.isPlayer) updateRival(kart, dt);
    for (const seg of segments)
      if (seg.boxes) for (const box of seg.boxes) if (box.respawn > 0) box.respawn -= dt;
    refreshRanks();
    trackZoneProgress(dt);
  } else if (mode === 'title') {
    // slow dolly toward the grid, fireworks over the pasar malam
    me.z = SEG_LEN * 2 + Math.sin(elapsed * 0.24) * SEG_LEN * 0.7;
    skyShift += dt * 6;
    hillShift += dt * 10;
    if (Math.random() < dt * 0.55)
      spawnFirework(140 + Math.random() * (VW - 280), 60 + Math.random() * 110);
    refreshRanks();
  } else if (mode === 'finish') {
    if (Math.random() < 0.24) spawnConfetti(160);
    if (Math.random() < dt * 1.4)
      spawnFirework(140 + Math.random() * (VW - 280), 50 + Math.random() * 120);
    me.speed = Math.max(0, me.speed - TOP_SPEED * dt * 0.3);
    me.z += me.speed * dt;
    for (const kart of karts) {
      if (kart.isPlayer) continue;
      kart.z += kart.speed * dt;
      kart.speed = Math.max(0, kart.speed - TOP_SPEED * dt * 0.2);
      advanceLap(kart);
    }
  }
  stepParticles(dt);
}

function trackZoneProgress(dt) {
  const segIdx = segmentAt(me.z).index;
  const zone = zoneOfSegment(segIdx);
  if (zone !== currentZone) {
    currentZone = zone;
    showBanner(T(zone));
    commentate(T('cZone')(T(zone)));
  }
  let nextGate = segments.length;
  for (const z of zoneStarts) if (z.at > segIdx) { nextGate = z.at; break; }
  zoneBlend = clamp(1 - (nextGate - segIdx) / 26, 0, 1);
  skyShift += me.speed * dt * 0.004 * (1 + Math.abs(segmentAt(me.z).curve));
  hillShift += me.speed * dt * 0.01;
}

function drawScene(t) {
  g.save();
  if (shake > 0)
    g.translate((Math.random() - 0.5) * shake * 22, (Math.random() - 0.5) * shake * 14);
  drawSky(t);
  drawRoad(t);
  drawPlayerKart(t);
  drawParticles();
  g.restore();
  if (mode === 'title') drawTitle(t);
  else if (mode === 'finish') drawResults(t);
  else {
    drawHUD(t);
    if (mode === 'countdown') drawCountdown();
    if (mode === 'paused') drawPaused();
  }
}

/* ---------------- deterministic screenshot staging ----------------
   ?shot=cover|race|beach|finish places every kart by hand so the four
   store frames always show the same composed moment of real gameplay. */
function stageShot(name) {
  resetRace();
  elapsed = 12.4;
  const place = (kart, segIdx, x, lap = 2) => {
    kart.z = segIdx * SEG_LEN;
    kart.x = x;
    kart.lap = lap;
    kart.progress = (lap - 1) * trackLength + kart.z;
    kart.speed = TOP_SPEED * 0.82;
  };
  if (name === 'cover') {
    mode = 'title';
    currentZone = 'market';
    zoneBlend = 0;
    me.z = SEG_LEN * 2;
    me.x = 0;
    me.speed = 0;
    me.progress = me.z;
    karts.slice(1).forEach((kart, i) => {
      const row = Math.floor(i / 2);
      kart.z = SEG_LEN * (13 + row * 5);
      kart.x = i % 2 ? 0.5 : -0.5;
      kart.speed = 0;
      kart.progress = kart.z;
    });
    spawnFirework(210, 86);
    spawnFirework(1070, 74);
    particles.forEach(q => { q.x += q.vx * 0.55; q.y += q.vy * 0.55; });
    refreshRanks();
  } else if (name === 'race') {
    mode = 'race';
    currentZone = 'market';
    zoneBlend = 0.15;
    raceClock = 31.4;
    place(me, 29, 0.18);
    me.item = 'chili';
    me.bestLap = 19.8;
    place(karts[1], 47, -0.4);
    place(karts[2], 42, 0.5);
    place(karts[3], 30, -0.55);
    place(karts[4], 24, 0.45);
    place(karts[5], 58, 0.1);
    place(karts[6], 18, -0.2);
    place(karts[7], 12, 0.3);
    segments[39].peels.push({ x: 0.55, owner: karts[1], droppedAt: 70 });
    showBanner(T('market'), 2);
    commentate(T('cBanana')('SARI'));
    refreshRanks();
  } else if (name === 'beach') {
    mode = 'race';
    currentZone = 'beach';
    zoneBlend = 0.1;
    raceClock = 47.2;
    const beachAt = zoneStarts.find(z => z.zone === 'beach').at;
    place(me, beachAt + 66, -0.15, 3);
    me.boost = 2;
    me.driftDir = 1;
    me.driftCharge = 1.5;
    me.item = 'coco';
    me.shield = 5;
    me.slipCharge = 0.72;
    me.bestLap = 19.6;
    place(karts[1], beachAt + 82, 0.35, 3);
    place(karts[2], beachAt + 76, -0.55, 3);
    place(karts[3], beachAt + 58, 0.55, 3);
    place(karts[4], beachAt + 50, -0.3, 3);
    place(karts[5], beachAt + 96, 0, 3);
    place(karts[6], beachAt + 42, 0.2, 3);
    place(karts[7], beachAt + 36, -0.5, 3);
    for (let i = 0; i < 26; i++) spawnSmoke();
    for (let i = 0; i < 10; i++) spawnFlame();
    particles.forEach(q => { q.x += (Math.random() - 0.5) * 260; q.y -= Math.random() * 36; });
    showToast(T('turbo'), 2);
    commentate(T('cFinal'));
    refreshRanks();
  } else if (name === 'finish') {
    mode = 'finish';
    currentZone = 'market';
    zoneBlend = 0;
    raceClock = 64.8;
    me.bestLap = 19.4;
    place(me, 6, 0, 3);
    me.speed = TOP_SPEED * 0.7;
    karts.slice(1).forEach((kart, i) => place(kart, 2 - i, i % 2 ? 0.5 : -0.5, 3));
    classification = [
      { name: T('you'), body: me.body, isPlayer: true, time: 64.8 },
      ...RIVALS.map((def, i) => ({ name: def.name, body: def.body, isPlayer: false, time: 65.9 + i * 1.1 })),
    ];
    for (let i = 0; i < 3; i++) spawnConfetti(160);
    spawnFirework(150, 80);
    spawnFirework(1130, 70);
    particles.forEach(q => {
      if (q.kind === 'confetti') q.y = Math.random() * VH * 0.8;
      if (q.kind === 'firework') { q.x += q.vx * 0.55; q.y += q.vy * 0.55; }
    });
    showBanner(T('finish'), 2.4);
    refreshRanks();
  }
}

/* ---------------- boot ---------------- */
resetRace();
if (SHOT) stageShot(SHOT);
requestAnimationFrame(frame);

// small handle for headless tests / debugging; not used by the game itself
window.__balap = {
  get state() { return mode; },
  racers: () => karts,
  player: () => me,
  segments: () => segments,
  start: () => startCountdown(),
  setState: s => { mode = s; },
  step: dt => stepGame(dt),
  useItem: () => fireItem(),
  keys: keysDown,
};
