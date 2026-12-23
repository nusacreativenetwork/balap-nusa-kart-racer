'use strict';
/* ============================================================================
   BALAP NUSA GRAND CUP
   Drift bersih di 128 tikungan bernama = turbo cabai — 20 sirkuit
   pasar malam→sawah→pantai senja, 16 pembalap, cup 20 ronde, 4 cuaca,
   120 medali, 12 kart, 4 item, 3 lap.
   ----------------------------------------------------------------------------
   A dependency-free pseudo-3D kart racer on one HTML canvas. The Grand Cup
   is a full championship across the archipelago:

     • 20 procedurally-built circuits (deterministic seeds), each with its
       own layout of named corners: 8 circuits × 7 corners + 12 circuits
       × 6 corners = 128 named corners in total. Every corner is signposted
       on approach and graded S/A/B/C on exit from your drift, racing line
       and speed — clean S/A grades pay out chili turbo + corner score.
     • 16 named drivers with speed/handling/drift stats; every race grids
       12 karts (you start P12, the comeback is the game) drawn from the
       roster, rotating round to round so the whole field shows up.
     • A 20-round cup championship: points after every round, a live
       standings table, and a final cup podium. Single races too.
     • 4 weathers (senja sunset / hujan rain / malam night / siang day)
       that change grip, drift behaviour and the whole look of a circuit.
     • 120 medals (20 circuits × 6: finish, podium, win, S-grade corner,
       item hit, beat the par lap) saved in localStorage.
     • 4 archipelago items from glowing ? boxes: Sambal Turbo, Perisai
       Kelapa, Kulit Pisang, Meriam Kelapa. AI rivals pick up and use them.
     • Drift Turbo Cabai, slipstream, off-road slowdown, spin-outs, shield
       blocks, kart bumps, 3-2-1-GO countdown, podium finish, live minimap,
       POS x/12 + LAP x/3 counters, standings strip, best lap, wrong-way.
     • Procedural WebAudio, EN primary with one-tap ID toggle, keyboard +
       big touch buttons, fullscreen, pause, mute. One static folder.

   Screenshot modes (same code, deterministic scene):
   ?shot=cover|circuits|race|finish
   ========================================================================== */

/* ------------------------------------------------------------- constants */
const SEG_LEN = 200;
const RUMBLE = 3;
const ROAD_W = 2050;
const LANES = 3;
const CAM_H = 1150;
const CAM_DEPTH = 0.84;
const PLAYER_Z = CAM_H * CAM_DEPTH;
const DRAW_DIST = 110;
const FOG_DENSITY = 4.6;
const MAX_SPEED = SEG_LEN * 30;
const CENTRIFUGAL = 0.31;
const TOTAL_LAPS = 3;
const KART_COUNT = 12;
const ITEM_TYPES = ['turbo', 'shield', 'banana', 'cannon'];
const CUP_POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1, 0, 0];
const MEDAL_KINDS = ['finish', 'podium', 'win', 'sgrade', 'itemhit', 'parlap'];

/* ------------------------------------------------------- seeded randomness */
function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const overlap = (x1, w1, x2, w2, pct) => {
  const h1 = (w1 * (pct || 1)) / 2, h2 = (w2 * (pct || 1)) / 2;
  return !(x1 + h1 < x2 - h2 || x1 - h1 > x2 + h2);
};
function fmtTime(sec) {
  if (!isFinite(sec) || sec == null) return '--:--.--';
  const m = Math.floor(sec / 60), s = sec - m * 60;
  return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2);
}
function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mixHex(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  return 'rgb(' + Math.round(lerp(A[0], B[0], t)) + ',' +
    Math.round(lerp(A[1], B[1], t)) + ',' + Math.round(lerp(A[2], B[2], t)) + ')';
}

/* ------------------------------------------------------------ language */
const STR = {
  en: {
    twist: 'Clean drift on 128 named corners = chili turbo!',
    startCup: 'START GRAND CUP · 20 ROUNDS', circuits: '20 CIRCUITS',
    drivers: '16 DRIVERS', single: 'SINGLE RACE', back: '◀ BACK',
    raceHere: 'RACE THIS CIRCUIT', pickDriver: 'PICK YOUR DRIVER',
    pickCircuit: 'PICK A CIRCUIT — 20 IN THE CUP',
    chips: ['20 CIRCUITS', '128 NAMED CORNERS', '16 DRIVERS', '20-ROUND CUP',
      '4 WEATHERS', '120 MEDALS', '12 KARTS', '4 ITEMS'],
    controls: 'Arrows / WASD drive · SHIFT drift · SPACE item · P pause · C circuits · D drivers',
    lap: 'LAP', pos: 'POS', best: 'BEST', finalLap: 'FINAL LAP!',
    lapUp: n => 'Lap ' + n + '!', go: 'GO!', ready: 'READY…',
    wrongWay: 'WRONG WAY!', finished: 'FINISH!', podium: 'RACE RESULTS',
    total: 'TOTAL TIME', bestLap: 'BEST LAP', you: 'YOU',
    itemHint: 'SPACE / ITEM to use', shieldOn: 'Coconut shield up!',
    posUp: p => 'Up to P' + p + '!', posDown: p => 'Down to P' + p,
    driftGold: 'GOLD DRIFT TURBO!', driftBlue: 'Drift turbo!',
    slip: 'Slipstream!', spun: 'Spun out!', blocked: 'Shield blocked it!',
    items: { turbo: 'SAMBAL TURBO', shield: 'COCONUT SHIELD', banana: 'BANANA PEEL', cannon: 'COCONUT CANNON' },
    paused: 'PAUSED — tap P or ❚❚ to resume',
    round: (r, n) => 'CUP ROUND ' + r + '/20 · ' + n,
    cupTable: 'CUP STANDINGS', cupFinal: 'GRAND CUP CHAMPION!',
    nextRound: 'NEXT ROUND ▶', again: 'BACK TO MENU',
    medals: 'MEDALS', cornerScore: 'SCORE',
    gradeMsg: (g, name) => g + ' — ' + name,
    sTurbo: 'S-GRADE! +TURBO CABAI 🌶', aTurbo: 'A-GRADE +turbo',
    spd: 'SPD', hnd: 'HND', drf: 'DRF', pts: 'pts',
    medalNames: ['Finish', 'Podium', 'Win', 'S-grade', 'Item hit', 'Par lap'],
    weathers: ['SUNSET', 'RAIN', 'NIGHT', 'DAY'],
  },
  id: {
    twist: 'Drift bersih di 128 tikungan bernama = turbo cabai!',
    startCup: 'MULAI GRAND CUP · 20 RONDE', circuits: '20 SIRKUIT',
    drivers: '16 PEMBALAP', single: 'BALAP TUNGGAL', back: '◀ KEMBALI',
    raceHere: 'BALAP DI SIRKUIT INI', pickDriver: 'PILIH PEMBALAPMU',
    pickCircuit: 'PILIH SIRKUIT — 20 DI CUP INI',
    chips: ['20 SIRKUIT', '128 TIKUNGAN BERNAMA', '16 PEMBALAP', 'CUP 20 RONDE',
      '4 CUACA', '120 MEDALI', '12 KART', '4 ITEM'],
    controls: 'Panah / WASD jalan · SHIFT drift · SPASI item · P jeda · C sirkuit · D pembalap',
    lap: 'LAP', pos: 'POS', best: 'TERBAIK', finalLap: 'LAP TERAKHIR!',
    lapUp: n => 'Lap ' + n + '!', go: 'JALAN!', ready: 'SIAP…',
    wrongWay: 'ARAH SALAH!', finished: 'FINIS!', podium: 'HASIL BALAP',
    total: 'TOTAL WAKTU', bestLap: 'LAP TERBAIK', you: 'KAMU',
    itemHint: 'SPASI / ITEM untuk pakai', shieldOn: 'Perisai kelapa aktif!',
    posUp: p => 'Naik ke P' + p + '!', posDown: p => 'Turun ke P' + p,
    driftGold: 'DRIFT TURBO EMAS!', driftBlue: 'Drift turbo!',
    slip: 'Slipstream!', spun: 'Berputar!', blocked: 'Ditahan perisai!',
    items: { turbo: 'SAMBAL TURBO', shield: 'PERISAI KELAPA', banana: 'KULIT PISANG', cannon: 'MERIAM KELAPA' },
    paused: 'JEDA — tekan P atau ❚❚ untuk lanjut',
    round: (r, n) => 'RONDE CUP ' + r + '/20 · ' + n,
    cupTable: 'KLASEMEN CUP', cupFinal: 'JUARA GRAND CUP!',
    nextRound: 'RONDE BERIKUTNYA ▶', again: 'KE MENU',
    medals: 'MEDALI', cornerScore: 'SKOR',
    gradeMsg: (g, name) => g + ' — ' + name,
    sTurbo: 'GRADE S! +TURBO CABAI 🌶', aTurbo: 'GRADE A +turbo',
    spd: 'KEC', hnd: 'KND', drf: 'DRF', pts: 'poin',
    medalNames: ['Finis', 'Podium', 'Menang', 'Grade S', 'Item kena', 'Lap par'],
    weathers: ['SENJA', 'HUJAN', 'MALAM', 'SIANG'],
  },
};

/* ------------------------------------------------------------- weathers
   4 weathers rotate across the 20 circuits. Grip scales steering and the
   centrifugal push; rain also charges drift faster but slides more. */
const WEATHERS = [
  { id: 'senja', icon: '🌅', grip: 1.0,  driftRate: 1.0,
    skyTop: '#3a2a72', skyMid: '#c64b7a', skyLow: '#ff9a3d', sun: '#ffd23e',
    hillFar: '#6e3a63', hillNear: '#4c2a52', fog: '#e88a6a', glow: '#ffd23e',
    roadA: '#5d5468', roadB: '#554c60', rumbleA: '#ff7847', rumbleB: '#fff3dd', lane: '#ffe9a8' },
  { id: 'hujan', icon: '🌧', grip: 0.76, driftRate: 1.35,
    skyTop: '#2c3e55', skyMid: '#4a6076', skyLow: '#8aa3b5', sun: '#dfe9f2',
    hillFar: '#3d5566', hillNear: '#2e4353', fog: '#7d97ab', glow: '#bcd6ea',
    roadA: '#454e5c', roadB: '#3f4754', rumbleA: '#d84b35', rumbleB: '#e8eef4', lane: '#ffe9a8' },
  { id: 'malam', icon: '🌙', grip: 0.94, driftRate: 1.05,
    skyTop: '#0d0730', skyMid: '#2a1258', skyLow: '#6d2560', sun: '#ffd9ec',
    hillFar: '#1d0c42', hillNear: '#130830', fog: '#2a1258', glow: '#ffb347',
    roadA: '#443d5c', roadB: '#3e3754', rumbleA: '#e63b5f', rumbleB: '#f4ead8', lane: '#ffe9a8' },
  { id: 'siang', icon: '☀️', grip: 1.06, driftRate: 0.92,
    skyTop: '#2e7fd8', skyMid: '#79c2ef', skyLow: '#d8f0f7', sun: '#fff6c8',
    hillFar: '#5d9a72', hillNear: '#41785a', fog: '#cfe8ef', glow: '#fff3c4',
    roadA: '#6b6259', roadB: '#635a51', rumbleA: '#d84b35', rumbleB: '#f6efdd', lane: '#ffffff' },
];

/* ------------------------------------------------------------- circuits
   20 circuits, deterministic seeds. Corner counts: the first 8 circuits
   carry 7 named corners, the other 12 carry 6 — 8×7 + 12×6 = 128 named
   corners, the number in the title. Weather rotates senja/hujan/malam/
   siang so every weather hosts exactly 5 circuits. `theme` picks the
   roadside sprite set and ground colours. */
const CIRCUITS = [
  { name: 'Pasar Malam',    place: 'Yogyakarta', theme: 'market',  ground: ['#2a1a4e', '#241543'] },
  { name: 'Sawah Terasering', place: 'Ubud, Bali', theme: 'sawah', ground: ['#69a854', '#5d9c49'] },
  { name: 'Pantai Senja',   place: 'Kuta, Bali', theme: 'beach',   ground: ['#e8c184', '#ddb276'] },
  { name: 'Pelabuhan Sunda', place: 'Jakarta',   theme: 'harbor',  ground: ['#4d5a66', '#43505c'] },
  { name: 'Kebun Teh',      place: 'Puncak',     theme: 'tea',     ground: ['#4f9a52', '#448a47'] },
  { name: 'Gunung Bromo',   place: 'Jawa Timur', theme: 'volcano', ground: ['#8a7a68', '#7c6c5c'] },
  { name: 'Kota Tua',       place: 'Semarang',   theme: 'city',    ground: ['#5c5566', '#514b5c'] },
  { name: 'Danau Toba',     place: 'Sumatra',    theme: 'lake',    ground: ['#5f9a7a', '#528a6c'] },
  { name: 'Hutan Kalimantan', place: 'Balikpapan', theme: 'forest', ground: ['#3f7d44', '#356d3a'] },
  { name: 'Gurun Pasir Bromo', place: 'Probolinggo', theme: 'desert', ground: ['#d9b878', '#cdaa68'] },
  { name: 'Kampung Nelayan', place: 'Makassar',  theme: 'harbor',  ground: ['#c9a877', '#bb9a69'] },
  { name: 'Candi Borobudur', place: 'Magelang',  theme: 'temple',  ground: ['#7a9a5c', '#6c8a50'] },
  { name: 'Jalan Malioboro', place: 'Yogyakarta', theme: 'city',   ground: ['#4e4460', '#443b54'] },
  { name: 'Air Terjun',     place: 'Lombok',     theme: 'forest',  ground: ['#4d9468', '#41845c'] },
  { name: 'Pulau Komodo',   place: 'NTT',        theme: 'desert',  ground: ['#cfa96e', '#c19a60'] },
  { name: 'Bukit Barisan',  place: 'Bukittinggi', theme: 'tea',    ground: ['#5da25e', '#509251'] },
  { name: 'Raja Ampat',     place: 'Papua',      theme: 'beach',   ground: ['#ecd09a', '#e0c28a'] },
  { name: 'Kawah Ijen',     place: 'Banyuwangi', theme: 'volcano', ground: ['#6e6a72', '#605c66'] },
  { name: 'Sungai Mahakam', place: 'Samarinda',  theme: 'lake',    ground: ['#59855e', '#4c7551'] },
  { name: 'Grand Final Monas', place: 'Jakarta', theme: 'market',  ground: ['#33205c', '#2b1a4f'] },
];
// Weather per circuit, matched to the place (Pasar Malam races at night,
// Pantai Senja at sunset, Kawah Ijen under its blue-fire night…) while
// keeping exactly 5 circuits per weather: 0 senja, 1 hujan, 2 malam, 3 siang.
const CIRCUIT_WEATHER = [2, 3, 0, 1, 3, 0, 2, 1, 1, 3, 0, 3, 2, 1, 0, 3, 0, 2, 1, 2];
CIRCUITS.forEach((c, i) => {
  c.index = i;
  c.seed = 20261223 + i * 104729;
  c.corners = i < 8 ? 7 : 6;               // 8×7 + 12×6 = 128 named corners
  c.weather = WEATHERS[CIRCUIT_WEATHER[i]];
});
const TOTAL_CORNERS = CIRCUITS.reduce((a, c) => a + c.corners, 0); // 128

/* Corner-name parts: combined per circuit seed so all 128 corners carry a
   distinct Indonesian name (Tikungan Sate Bakar, Jepit Kopi Tubruk, …). */
const CORNER_A = ['Sate', 'Kopi', 'Cabai', 'Kelapa', 'Sambal', 'Rendang', 'Nasi',
  'Gula', 'Teh', 'Pisang', 'Mangga', 'Durian', 'Soto', 'Bakso', 'Kerupuk',
  'Tempe', 'Tahu', 'Lontong', 'Klepon', 'Es Dawet', 'Angin', 'Ombak',
  'Bintang', 'Bulan', 'Senja', 'Fajar', 'Hujan', 'Petir', 'Lampion',
  'Wayang', 'Gamelan', 'Batik', 'Songket', 'Perahu', 'Pinisi', 'Becak',
  'Andong', 'Kuda', 'Elang', 'Garuda'];
const CORNER_B = ['Bakar', 'Tubruk', 'Rawit', 'Muda', 'Pedas', 'Padang',
  'Uduk', 'Aren', 'Melati', 'Raja', 'Harum', 'Montong', 'Ayam', 'Urat',
  'Udang', 'Mendoan', 'Sumedang', 'Sayur', 'Pandan', 'Ayu', 'Laut',
  'Besar', 'Jatuh', 'Purnama', 'Merah', 'Pagi', 'Deras', 'Menyambar',
  'Terbang', 'Kulit', 'Laraz', 'Mega', 'Emas', 'Nelayan', 'Makassar',
  'Kayuh', 'Wisata', 'Liar', 'Terbang', 'Nusantara'];
const CORNER_KIND = ['Tikungan', 'Jepit', 'Sapu', 'Lengkung', 'Putaran', 'Belokan'];

/* ------------------------------------------------------------- the roster
   16 named drivers, each with speed / handling / drift stats (1–10) that
   really feed the simulation: speed = top-speed factor, handling = how
   fast the AI finds its line (and your steering if you pick them), drift
   = drift-charge rate. You pick one; 11 of the other 15 grid up. */
const ROSTER = [
  { name: 'Sinta',  island: 'Bali',       body: '#e63b5f', helmet: '#ffd23e', spd: 9, hnd: 8, drf: 9 },
  { name: 'Bimo',   island: 'Jawa',       body: '#2e9be6', helmet: '#ffffff', spd: 8, hnd: 9, drf: 7 },
  { name: 'Dewi',   island: 'Sumatra',    body: '#8e44ec', helmet: '#7dffcb', spd: 9, hnd: 7, drf: 8 },
  { name: 'Raka',   island: 'Sulawesi',   body: '#ff7847', helmet: '#23304d', spd: 8, hnd: 8, drf: 8 },
  { name: 'Putri',  island: 'Kalimantan', body: '#1fbf8f', helmet: '#ffe3f1', spd: 7, hnd: 10, drf: 7 },
  { name: 'Agus',   island: 'Lombok',     body: '#f2b705', helmet: '#c0392b', spd: 8, hnd: 7, drf: 6 },
  { name: 'Maya',   island: 'Papua',      body: '#ff5fa2', helmet: '#123a6d', spd: 7, hnd: 8, drf: 9 },
  { name: 'Joko',   island: 'Solo',       body: '#d92b2b', helmet: '#ffd23e', spd: 10, hnd: 6, drf: 7 },
  { name: 'Rina',   island: 'Bandung',    body: '#1668c9', helmet: '#ffb3d9', spd: 8, hnd: 9, drf: 8 },
  { name: 'Dimas',  island: 'Surabaya',   body: '#149a5c', helmet: '#ffffff', spd: 9, hnd: 6, drf: 6 },
  { name: 'Sari',   island: 'Yogyakarta', body: '#7b2fd6', helmet: '#ffe9a8', spd: 7, hnd: 9, drf: 10 },
  { name: 'Eko',    island: 'Medan',      body: '#e67e22', helmet: '#2c3e50', spd: 9, hnd: 7, drf: 5 },
  { name: 'Laras',  island: 'Semarang',   body: '#16a8a0', helmet: '#fff3cf', spd: 8, hnd: 8, drf: 7 },
  { name: 'Bagas',  island: 'Malang',     body: '#c0392b', helmet: '#f9e79f', spd: 10, hnd: 5, drf: 8 },
  { name: 'Intan',  island: 'Palembang',  body: '#d63384', helmet: '#a9f0d1', spd: 7, hnd: 10, drf: 8 },
  { name: 'Fajar',  island: 'Makassar',   body: '#2f6fd6', helmet: '#ffd23e', spd: 8, hnd: 7, drf: 9 },
];

/* ------------------------------------------------------------ game state */
const game = {
  state: 'menu',           // menu | countdown | race | finished
  screen: 'cover',         // cover | circuits | drivers (menu sub-screens)
  lang: 'en',
  muted: false,
  paused: false,
  time: 0,
  countdownT: 0,
  lastBeep: 4,
  banner: '', bannerT: 0,
  cornerBanner: '', cornerBannerT: 0,
  gradeBanner: '', gradeBannerT: 0, gradeColor: '#ffd23e',
  playerPos: KART_COUNT,
  lastPos: KART_COUNT,
  bestLap: null,
  circuitIdx: 0,           // selected circuit (single race / cup round)
  driverIdx: 0,            // your pick from the 16-driver roster
  menuT: 0,
  shot: null,              // 'cover' | 'circuits' | 'race' | 'finish'
  finishT: 0,
  shake: 0,
  cornerScore: 0,          // points banked from corner grades this race
  sGrades: 0,
  itemHitDone: false,
  cup: null,               // {round, points:{name:pts}, wins:{name:n}, awarded}
};
const segments = [];
let trackLength = 0;
let circuitCorners = [];   // [{name, startSeg, endSeg, dir, curve}] this circuit
const itemBoxes = [];
const bananas = [];
const shells = [];
const particles = [];
const minimapPts = [];
const karts = [];
let player = null;

function circuit() { return CIRCUITS[game.circuitIdx]; }
function weather() { return circuit().weather; }

/* ------------------------------------------------------------ medals
   120 medals = 20 circuits × 6 kinds, persisted in localStorage. */
const medalStore = (() => {
  let data = {};
  try {
    if (typeof localStorage !== 'undefined') {
      data = JSON.parse(localStorage.getItem('balapNusaGrandCupMedals') || '{}') || {};
    }
  } catch (e) { data = {}; }
  return {
    has(ci, kind) { return !!data[ci + ':' + kind]; },
    award(ci, kind) {
      const key = ci + ':' + kind;
      if (data[key]) return false;
      data[key] = 1;
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('balapNusaGrandCupMedals', JSON.stringify(data));
        }
      } catch (e) { /* private mode: medals live for the session */ }
      return true;
    },
    count() { return Object.keys(data).length; },
    forCircuit(ci) { return MEDAL_KINDS.filter(k => data[ci + ':' + k]).length; },
  };
})();

/* ------------------------------------------------------------ track build
   Each circuit is generated from its seed: a start straight, then its
   6–7 named corners (enter/hold/leave curve + hill) separated by flowing
   straights, then a closing stretch that eases the height back to the
   start line. Corner segment ranges are recorded for grading. */
function lastY() { return segments.length === 0 ? 0 : segments[segments.length - 1].p2.world.y; }
function addSegment(curve, y) {
  const n = segments.length;
  segments.push({
    index: n, curve, sprites: [], cars: [], fog: 0, clip: 0,
    p1: { world: { x: 0, y: lastY(), z: n * SEG_LEN }, camera: {}, screen: {} },
    p2: { world: { x: 0, y: y, z: (n + 1) * SEG_LEN }, camera: {}, screen: {} },
  });
}
function addRoad(enter, hold, leave, curve, y) {
  const startY = lastY();
  const endY = startY + y * SEG_LEN;
  const total = enter + hold + leave;
  for (let n = 0; n < enter; n++) addSegment(curve * (n / enter), lerp(startY, endY, n / total));
  for (let n = 0; n < hold; n++) addSegment(curve, lerp(startY, endY, (enter + n) / total));
  for (let n = 0; n < leave; n++) addSegment(curve * (1 - n / leave), lerp(startY, endY, (enter + hold + n) / total));
}
function addSprite(segIndex, type, offset, scale) {
  const seg = segments[((segIndex % segments.length) + segments.length) % segments.length];
  seg.sprites.push({ type, offset, scale: scale || 1, seed: segIndex * 7919 + offset * 131 });
}
const THEME_SPRITES = {
  market:  ['lanternPole', 'warung', 'neonSign', 'lanternPole', 'foodCart', 'flagPole'],
  sawah:   ['scarecrow', 'bananaTree', 'terracePost', 'bananaTree', 'hayStack', 'flagPole'],
  beach:   ['palm', 'umbrella', 'palm', 'boat', 'surfboard', 'flagPole'],
  harbor:  ['boat', 'lampPost', 'crate', 'boat', 'flagPole', 'lampPost'],
  tea:     ['teaBush', 'pine', 'teaBush', 'flagPole', 'pine', 'hayStack'],
  volcano: ['rock', 'pine', 'rock', 'flagPole', 'deadTree', 'rock'],
  city:    ['building', 'lampPost', 'neonSign', 'building', 'flagPole', 'lampPost'],
  lake:    ['pine', 'boat', 'bananaTree', 'flagPole', 'rock', 'pine'],
  forest:  ['pine', 'bananaTree', 'pine', 'rock', 'pine', 'flagPole'],
  desert:  ['cactus', 'rock', 'deadTree', 'cactus', 'flagPole', 'rock'],
  temple:  ['templeGate', 'bananaTree', 'rock', 'flagPole', 'pine', 'templeGate'],
};
function buildTrack(circ) {
  segments.length = 0; itemBoxes.length = 0; circuitCorners = [];
  const rnd = mulberry(circ.seed);
  const usedNames = new Set();
  const cornerName = () => {
    for (let tries = 0; tries < 60; tries++) {
      const name = CORNER_KIND[Math.floor(rnd() * CORNER_KIND.length)] + ' ' +
        CORNER_A[Math.floor(rnd() * CORNER_A.length)] + ' ' +
        CORNER_B[Math.floor(rnd() * CORNER_B.length)];
      if (!usedNames.has(name)) { usedNames.add(name); return name; }
    }
    return 'Tikungan ' + circ.name + ' ' + (usedNames.size + 1);
  };
  addRoad(12, 12, 12, 0, 0);                    // start straight under gantry
  let dir = rnd() < 0.5 ? -1 : 1;
  for (let c = 0; c < circ.corners; c++) {
    // Flowing link straight with a gentle counter-bend.
    addRoad(8 + Math.floor(rnd() * 6), 8 + Math.floor(rnd() * 10), 8,
      -dir * (0.6 + rnd() * 1.1), Math.round((rnd() - 0.5) * 8));
    const curve = dir * (2.4 + rnd() * 2.6);    // the named corner itself
    const enter = 10 + Math.floor(rnd() * 6);
    const hold = 12 + Math.floor(rnd() * 12);
    const leave = 10 + Math.floor(rnd() * 6);
    const startSeg = segments.length;
    addRoad(enter, hold, leave, curve, Math.round((rnd() - 0.5) * 14));
    circuitCorners.push({
      name: cornerName(), startSeg, endSeg: segments.length - 1,
      dir, curve, index: c,
    });
    dir = rnd() < 0.72 ? -dir : dir;            // mostly alternate L/R
  }
  addRoad(10, 12, 10, dir * 1.2, 0);
  const drift = -lastY() / SEG_LEN;             // close the loop flat
  addRoad(14, 14, 14, 0.6, drift);
  trackLength = segments.length * SEG_LEN;
  circ.segments = segments.length;
  circ.parLap = trackLength / (MAX_SPEED * 0.94);   // medal par time
  const N = segments.length;
  const types = THEME_SPRITES[circ.theme] || THEME_SPRITES.market;
  for (let i = 4; i < N; i++) {
    if (i % 2 === 0) {
      const side = rnd() < 0.5 ? -1 : 1;
      const off = side * (1.8 + rnd() * 1.6);
      addSprite(i, types[Math.floor(rnd() * types.length)], off, 0.9 + rnd() * 0.5);
      if (rnd() < 0.5) {
        addSprite(i, types[Math.floor(rnd() * types.length)],
          -off * (0.9 + rnd() * 0.3), 0.85 + rnd() * 0.45);
      }
    }
    if (i % 9 === 0) addSprite(i, 'lampGlow', (i % 18 === 0 ? -1.25 : 1.25), 1);
  }
  addSprite(27, 'gantry', 0, 1);
  // Corner name boards on the outside of every named corner.
  for (const cn of circuitCorners) {
    addSprite(Math.max(2, cn.startSeg - 3), 'cornerSign', cn.dir > 0 ? -1.65 : 1.65, 1.1);
  }
  // Item-box rows: 8 rows per lap, 3 boxes across the road.
  for (let r = 0; r < 8; r++) {
    const segIndex = Math.floor(((r + 0.55) / 8) * N);
    for (const off of [-0.55, 0, 0.55]) {
      itemBoxes.push({ seg: segIndex, offset: off, active: true, respawnT: 0, spin: rnd() * 6.28 });
    }
  }
  // Minimap outline: integrate heading from segment curves.
  minimapPts.length = 0;
  let mx = 0, my = 0, heading = -Math.PI / 2;
  const raw = [];
  for (let i = 0; i < N; i++) {
    heading += segments[i].curve * 0.0105;
    mx += Math.cos(heading); my += Math.sin(heading);
    raw.push([mx, my]);
  }
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (const p of raw) {
    minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]);
    minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]);
  }
  const span = Math.max(maxX - minX, maxY - minY) || 1;
  for (const p of raw) minimapPts.push([(p[0] - minX) / span, (p[1] - minY) / span]);
}
function findSegment(z) {
  const zz = ((z % trackLength) + trackLength) % trackLength;
  return segments[Math.floor(zz / SEG_LEN) % segments.length];
}
function cornerAtSeg(segIdx) {
  for (const cn of circuitCorners) {
    if (segIdx >= cn.startSeg && segIdx <= cn.endSeg) return cn;
  }
  return null;
}
function nextCorner(segIdx) {
  for (const cn of circuitCorners) if (cn.startSeg > segIdx) return cn;
  return circuitCorners[0] || null;
}

/* ------------------------------------------------------------ the racers */
function makeKart(def, isPlayer, gridSlot) {
  return {
    name: def.name, island: def.island, body: def.body, helmet: def.helmet,
    isPlayer: !!isPlayer, def,
    // Stats feed the sim: spd → top speed, hnd → line/steering, drf → drift.
    skill: 0.955 + def.spd * 0.0062,
    aggro: 0.35 + def.drf * 0.05,
    dist: (KART_COUNT - 1 - gridSlot) * SEG_LEN * 1.7 + SEG_LEN * 2,
    offset: (gridSlot % 2 === 0 ? -0.42 : 0.42),
    speed: 0, steerVis: 0, driftVis: 0,
    lap: 1, finished: false, finishTime: null, finishOrder: 0,
    item: null, itemT: 0, shieldT: 0, boostT: 0, boostPower: 0,
    spinT: 0, driftCharge: 0, drifting: false, slipT: 0, sparkTier: 0,
    aiTargetOffset: 0, aiThinkT: Math.random() * 0.4,
    wobble: Math.random() * 6.28, offroad: false, wrongWay: false,
    lastDist: 0, bestLap: null, lapStart: 0,
  };
}
function gridDrivers() {
  // You + 11 of the other 15. The AI eleven rotate by cup round (or by
  // circuit for single races) so all 16 drivers appear across the cup.
  const others = ROSTER.filter((d, i) => i !== game.driverIdx);
  const rot = game.cup ? game.cup.round * 4 : game.circuitIdx * 3;
  const picked = [];
  for (let i = 0; i < KART_COUNT - 1; i++) picked.push(others[(rot + i) % others.length]);
  return picked;
}
function resetRace() {
  buildTrack(circuit());
  karts.length = 0;
  bananas.length = 0; shells.length = 0; particles.length = 0;
  for (const b of itemBoxes) { b.active = true; b.respawnT = 0; }
  gridDrivers().forEach((def, i) => karts.push(makeKart(def, false, i)));
  player = makeKart(ROSTER[game.driverIdx], true, KART_COUNT - 1);
  karts.push(player);
  game.time = 0; game.bestLap = null;
  game.playerPos = KART_COUNT; game.lastPos = KART_COUNT;
  game.banner = ''; game.bannerT = 0;
  game.cornerBannerT = 0; game.gradeBannerT = 0;
  game.cornerScore = 0; game.sGrades = 0; game.itemHitDone = false;
  game.finishT = 0; game.shake = 0; game.paused = false;
  game.cornerTrack = null; game.announcedCorner = -1;
}
function standings() {
  return [...karts].sort((a, b) => {
    if (a.finished && b.finished) return a.finishOrder - b.finishOrder;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.dist - a.dist;
  });
}
function kartZ(k) { return ((k.dist % trackLength) + trackLength) % trackLength; }
function showBanner(text, seconds) { game.banner = text; game.bannerT = seconds || 2.2; }

/* ------------------------------------------------------------ cup flow */
function startCup() {
  const points = {}, wins = {};
  for (const d of ROSTER) { points[d.name] = 0; wins[d.name] = 0; }
  game.cup = { round: 0, points, wins, awarded: false };
  game.circuitIdx = 0;
  startCountdown();
}
function startSingle(circuitIdx) {
  game.cup = null;
  game.circuitIdx = circuitIdx;
  startCountdown();
}
function awardCupPoints() {
  if (!game.cup || game.cup.awarded) return;
  game.cup.awarded = true;
  standings().forEach((k, i) => {
    game.cup.points[k.name] += CUP_POINTS[i] || 0;
    if (i === 0) game.cup.wins[k.name] += 1;
  });
}
function cupStandings() {
  if (!game.cup) return [];
  return ROSTER.map(d => ({
    name: d.name, island: d.island, body: d.body,
    pts: game.cup.points[d.name], wins: game.cup.wins[d.name],
    isPlayer: ROSTER[game.driverIdx].name === d.name,
  })).sort((a, b) => b.pts - a.pts || b.wins - a.wins);
}
function nextCupRound() {
  if (!game.cup) return;
  game.cup.round += 1;
  game.cup.awarded = false;
  game.circuitIdx = game.cup.round % CIRCUITS.length;
  startCountdown();
}
function awardMedalsForRace() {
  const ci = game.circuitIdx;
  const pos = standings().indexOf(player) + 1;
  const got = [];
  const give = kind => { if (medalStore.award(ci, kind)) got.push(kind); };
  give('finish');
  if (pos <= 3) give('podium');
  if (pos === 1) give('win');
  if (game.sGrades > 0) give('sgrade');
  if (game.itemHitDone) give('itemhit');
  if (game.bestLap && circuit().parLap && game.bestLap <= circuit().parLap) give('parlap');
  return got;
}

/* ------------------------------------------------- procedural WebAudio */
const AudioSys = {
  ctx: null, engineOsc: null, engineGain: null, driftGain: null,
  ensure() {
    if (this.ctx || game.shot) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 900;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;
      this.engineOsc.connect(filter); filter.connect(this.engineGain);
      this.engineGain.connect(this.ctx.destination);
      this.engineOsc.start();
      // Drift screech: filtered noise, gain follows drift state.
      const len = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf; noise.loop = true;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 6;
      this.driftGain = this.ctx.createGain();
      this.driftGain.gain.value = 0;
      noise.connect(bp); bp.connect(this.driftGain);
      this.driftGain.connect(this.ctx.destination);
      noise.start();
    } catch (e) { this.ctx = null; }
  },
  tone(freq, dur, type, vol, slideTo, delay) {
    if (!this.ctx || game.muted) return;
    const t0 = this.ctx.currentTime + (delay || 0);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol || 0.12, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain); gain.connect(this.ctx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  },
  beep(go) { this.tone(go ? 880 : 440, go ? 0.45 : 0.18, 'square', 0.14); },
  pickup() { this.tone(660, 0.09, 'square', 0.1); this.tone(990, 0.12, 'square', 0.1, null, 0.07); },
  boost() { this.tone(220, 0.5, 'sawtooth', 0.13, 880); },
  shield() { this.tone(520, 0.25, 'sine', 0.13, 780); },
  banana() { this.tone(700, 0.18, 'sine', 0.1, 300); },
  cannon() { this.tone(160, 0.3, 'square', 0.15, 60); },
  spin() { this.tone(900, 0.55, 'square', 0.11, 180); },
  gradeS() { [880, 1174, 1568].forEach((f, i) => this.tone(f, 0.14, 'square', 0.11, null, i * 0.07)); },
  lapJingle(final) {
    [523, 659, 784, final ? 1046 : 784].forEach((f, i) =>
      this.tone(f, 0.16, 'square', 0.11, null, i * 0.1));
  },
  fanfare() {
    [523, 659, 784, 1046, 784, 1046].forEach((f, i) =>
      this.tone(f, 0.24, 'square', 0.12, null, i * 0.14));
  },
  updateEngine() {
    if (!this.ctx) return;
    const racing = (game.state === 'race' || game.state === 'countdown') && !game.muted;
    const ratio = player ? clamp(player.speed / MAX_SPEED, 0, 1.4) : 0;
    this.engineOsc.frequency.value = 55 + ratio * 165 + (player && player.boostT > 0 ? 40 : 0);
    this.engineGain.gain.value = racing ? 0.028 + ratio * 0.03 : 0;
    this.driftGain.gain.value =
      racing && player && player.drifting ? 0.05 : 0;
  },
};

/* ------------------------------------------------------------ input */
const keys = { left: false, right: false, gas: false, brake: false, drift: false, item: false };
let itemQueued = false;
const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'brake', KeyS: 'brake',
  ShiftLeft: 'drift', ShiftRight: 'drift', KeyK: 'drift',
};
function bindInput(canvas) {
  window.addEventListener('keydown', e => {
    AudioSys.ensure();
    if (KEYMAP[e.code] && !(game.state === 'menu' && (e.code === 'KeyD'))) {
      keys[KEYMAP[e.code]] = true; e.preventDefault();
    }
    if (e.code === 'Space' || e.code === 'KeyJ' || e.code === 'KeyX') {
      if (game.state === 'race') itemQueued = true;
      else primaryAction();
      e.preventDefault();
    }
    if (e.code === 'Enter') primaryAction();
    if (e.code === 'KeyP') togglePause();
    if (e.code === 'KeyM') toggleMute();
    if (e.code === 'KeyL') toggleLang();
    if (game.state === 'menu') {
      if (e.code === 'KeyC') game.screen = 'circuits';
      if (e.code === 'KeyD') game.screen = 'drivers';
      if (e.code === 'Escape') game.screen = 'cover';
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
        const d = e.code === 'ArrowLeft' ? -1 : 1;
        if (game.screen === 'circuits') {
          game.circuitIdx = (game.circuitIdx + d + CIRCUITS.length) % CIRCUITS.length;
          resetRace();
        } else if (game.screen === 'drivers') {
          game.driverIdx = (game.driverIdx + d + ROSTER.length) % ROSTER.length;
          resetRace();
        }
      }
    }
  });
  window.addEventListener('keyup', e => {
    if (KEYMAP[e.code]) keys[KEYMAP[e.code]] = false;
  });
  const bindBtn = (id, key) => {
    const el = document.getElementById(id);
    if (!el || !el.addEventListener) return;
    const on = e => {
      e.preventDefault(); AudioSys.ensure();
      if (key === 'item') { if (game.state === 'race') itemQueued = true; }
      else keys[key] = true;
    };
    const off = e => { e.preventDefault(); if (key !== 'item') keys[key] = false; };
    el.addEventListener('pointerdown', on);
    el.addEventListener('pointerup', off);
    el.addEventListener('pointerleave', off);
    el.addEventListener('pointercancel', off);
  };
  bindBtn('tLeft', 'left'); bindBtn('tRight', 'right');
  bindBtn('tGas', 'gas'); bindBtn('tBrake', 'brake');
  bindBtn('tDrift', 'drift'); bindBtn('tItem', 'item');
  const sysBtn = (id, fn) => {
    const el = document.getElementById(id);
    if (el && el.addEventListener) el.addEventListener('click', e => { e.preventDefault(); AudioSys.ensure(); fn(); });
  };
  sysBtn('btnLang', toggleLang);
  sysBtn('btnMute', toggleMute);
  sysBtn('btnPause', togglePause);
  sysBtn('btnFull', () => {
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
    } catch (e) { /* fullscreen is best-effort */ }
  });
  if (canvas && canvas.addEventListener) {
    canvas.addEventListener('pointerdown', e => {
      AudioSys.ensure();
      handleTap(e.clientX, e.clientY);
    });
  }
}
function toggleLang() { game.lang = game.lang === 'en' ? 'id' : 'en'; }
function toggleMute() { game.muted = !game.muted; }
function togglePause() {
  if (game.state === 'race' || game.state === 'countdown') game.paused = !game.paused;
}
function primaryAction() {
  AudioSys.ensure();
  if (game.state === 'menu') {
    if (game.screen === 'circuits') startSingle(game.circuitIdx);
    else startCup();
  } else if (game.state === 'finished' && game.finishT > 0.6) {
    if (game.cup && game.cup.round < CIRCUITS.length - 1) nextCupRound();
    else { game.cup = null; game.state = 'menu'; game.screen = 'cover'; resetRace(); }
  }
}
function startCountdown() {
  resetRace();
  game.state = 'countdown';
  game.countdownT = 3.999;
  game.lastBeep = 4;
  const S = STR[game.lang];
  game.cornerBanner = game.cup
    ? S.round(game.cup.round + 1, circuit().name + ' · ' + weather().icon)
    : circuit().name + ' · ' + weather().icon + ' ' + S.weathers[WEATHERS.indexOf(weather())];
  game.cornerBannerT = 3.4;
}

/* ------------------------------------------------------------ simulation */
function rollItem(kart) {
  const pos = standings().indexOf(kart) + 1;
  const r = Math.random();
  if (pos <= 3) return r < 0.4 ? 'banana' : r < 0.75 ? 'shield' : 'turbo';
  if (pos <= 8) return r < 0.35 ? 'turbo' : r < 0.6 ? 'cannon' : r < 0.85 ? 'shield' : 'banana';
  return r < 0.45 ? 'turbo' : r < 0.8 ? 'cannon' : 'shield';
}
function useItem(kart) {
  if (!kart.item || kart.finished || kart.spinT > 0) return;
  const item = kart.item;
  kart.item = null;
  if (item === 'turbo') {
    kart.boostT = Math.max(kart.boostT, 2.4); kart.boostPower = 1.32;
    if (kart.isPlayer) { AudioSys.boost(); showBanner('🌶 ' + STR[game.lang].items.turbo + '!', 1.4); }
  } else if (item === 'shield') {
    kart.shieldT = 9;
    if (kart.isPlayer) { AudioSys.shield(); showBanner('🥥 ' + STR[game.lang].shieldOn, 1.4); }
  } else if (item === 'banana') {
    bananas.push({ dist: kart.dist - SEG_LEN * 1.5, offset: kart.offset,
      owner: kart, life: 45, armT: 1.2 });
    if (kart.isPlayer) AudioSys.banana();
  } else if (item === 'cannon') {
    const order = standings();
    const ahead = order[order.indexOf(kart) - 1] || null;
    shells.push({ dist: kart.dist + SEG_LEN, offset: kart.offset,
      speed: kart.speed + MAX_SPEED * 0.55, owner: kart, target: ahead, life: 6 });
    if (kart.isPlayer) AudioSys.cannon();
  }
}
function hitKart(kart, cause, owner) {
  if (kart.finished) return;
  if (owner && owner.isPlayer && !kart.isPlayer) game.itemHitDone = true;
  if (kart.shieldT > 0) {
    kart.shieldT = 0;
    if (kart.isPlayer) { AudioSys.shield(); showBanner('🥥 ' + STR[game.lang].blocked, 1.6); }
    return;
  }
  kart.spinT = 1.5;
  kart.boostT = 0; kart.driftCharge = 0; kart.drifting = false;
  if (kart.isPlayer) {
    AudioSys.spin(); game.shake = 0.55;
    showBanner('💫 ' + STR[game.lang].spun, 1.6);
  }
}
function updateKartCommon(kart, dt) {
  kart.boostT = Math.max(0, kart.boostT - dt);
  kart.shieldT = Math.max(0, kart.shieldT - dt);
  kart.spinT = Math.max(0, kart.spinT - dt);
  kart.itemT = Math.max(0, kart.itemT - dt);
  kart.wobble += dt * (2 + kart.speed / MAX_SPEED * 6);
  const seg = findSegment(kartZ(kart));
  kart.offroad = Math.abs(kart.offset) > 1.02;
  if (!kart.item && kart.itemT <= 0 && !kart.finished) {
    for (const box of itemBoxes) {
      if (!box.active || box.seg !== seg.index) continue;
      if (overlap(kart.offset, 0.42, box.offset, 0.5, 1)) {
        box.active = false; box.respawnT = 7;
        kart.item = rollItem(kart);
        kart.itemT = 0.4;
        if (kart.isPlayer) {
          AudioSys.pickup();
          showBanner('? ' + STR[game.lang].items[kart.item], 1.5);
        }
        break;
      }
    }
  }
  for (let i = bananas.length - 1; i >= 0; i--) {
    const b = bananas[i];
    if (b.owner === kart && b.armT > 0) continue;
    if (Math.abs(b.dist - kart.dist) < SEG_LEN * 0.55 &&
        overlap(kart.offset, 0.4, b.offset, 0.34, 1) && kart.spinT <= 0) {
      bananas.splice(i, 1);
      hitKart(kart, 'banana', b.owner);
      break;
    }
  }
  const lapNow = clamp(Math.floor(kart.dist / trackLength) + 1, 1, TOTAL_LAPS);
  if (lapNow > kart.lap) {
    const lapTime = game.time - kart.lapStart;
    if (kart.lapStart > 0 && lapTime > 5) {
      if (!kart.bestLap || lapTime < kart.bestLap) kart.bestLap = lapTime;
    }
    kart.lapStart = game.time;
    kart.lap = lapNow;
    if (kart.isPlayer) {
      game.bestLap = kart.bestLap;
      if (lapNow === TOTAL_LAPS) { showBanner('🏁 ' + STR[game.lang].finalLap, 2.4); AudioSys.lapJingle(true); }
      else { showBanner(STR[game.lang].lapUp(lapNow), 2); AudioSys.lapJingle(false); }
    }
  }
  if (!kart.finished && kart.dist >= TOTAL_LAPS * trackLength) {
    kart.finished = true;
    kart.finishTime = game.time;
    kart.finishOrder = karts.filter(k => k.finished).length;
    if (kart.isPlayer) {
      game.state = 'finished'; game.finishT = 0;
      awardCupPoints();
      game.newMedals = awardMedalsForRace();
      AudioSys.fanfare();
    }
  }
}

/* Corner grading — the twist. While you are inside a named corner we
   sample drift time, off-road time, line (distance from the apex side)
   and entry/exit speed. On exit: S/A/B/C. S and A pay chili turbo and
   corner score; a scruffy wide C pays nothing. */
function updateCornerGrade(dt) {
  const p = player;
  const segIdx = findSegment(kartZ(p)).index;
  // Announce the next named corner on approach.
  const nc = nextCorner(segIdx);
  if (nc) {
    let gap = nc.startSeg - segIdx;
    if (gap < 0) gap += segments.length;
    if (gap <= 20 && gap > 0 && game.announcedCorner !== nc.index + p.lap * 100) {
      game.announcedCorner = nc.index + p.lap * 100;
      game.cornerBanner = '⚑ ' + nc.name + ' ' + (nc.dir > 0 ? '↱' : '↰');
      game.cornerBannerT = 2.4;
    }
  }
  const cn = cornerAtSeg(segIdx);
  if (cn && !game.cornerTrack) {
    game.cornerTrack = {
      corner: cn, t: 0, driftT: 0, offT: 0, lineErr: 0, samples: 0,
      entrySpeed: p.speed / MAX_SPEED, maxCharge: 0,
    };
  }
  const tr = game.cornerTrack;
  if (tr) {
    if (cn === tr.corner) {
      tr.t += dt;
      if (p.drifting) tr.driftT += dt;
      if (p.offroad) tr.offT += dt;
      // Apex line: hug the inside of the bend.
      const apex = tr.corner.dir > 0 ? 0.55 : -0.55;
      tr.lineErr += Math.abs(p.offset - apex);
      tr.samples++;
      tr.maxCharge = Math.max(tr.maxCharge, p.driftCharge);
    } else {
      // Exited the corner: grade it.
      const driftRatio = tr.t > 0 ? tr.driftT / tr.t : 0;
      const offRatio = tr.t > 0 ? tr.offT / tr.t : 0;
      const line = tr.samples ? tr.lineErr / tr.samples : 1;
      const exitSpeed = p.speed / MAX_SPEED;
      let score = 0;
      score += clamp(driftRatio * 1.6, 0, 1) * 40;          // drifted it
      score += clamp(1 - line / 0.9, 0, 1) * 35;            // clean apex line
      score += clamp(exitSpeed, 0, 1.1) / 1.1 * 25;        // carried speed
      score -= offRatio * 45;                               // went wide
      if (p.spinT > 0) score -= 40;
      const grade = score >= 78 ? 'S' : score >= 60 ? 'A' : score >= 40 ? 'B' : 'C';
      const pts = { S: 100, A: 60, B: 30, C: 10 }[grade];
      game.cornerScore += pts;
      const S = STR[game.lang];
      game.gradeBanner = S.gradeMsg(grade, tr.corner.name) + ' +' + pts;
      game.gradeColor = { S: '#ffd23e', A: '#7dffcb', B: '#9fd8ff', C: '#ffb3a0' }[grade];
      game.gradeBannerT = 2.2;
      if (grade === 'S') {
        game.sGrades++;
        p.boostT = Math.max(p.boostT, 2.2); p.boostPower = 1.34;
        showBanner(S.sTurbo, 1.6); AudioSys.gradeS();
      } else if (grade === 'A') {
        p.boostT = Math.max(p.boostT, 1.3); p.boostPower = 1.24;
        showBanner(S.aTurbo, 1.3); AudioSys.boost();
      }
      game.cornerTrack = null;
    }
  }
}

function updatePlayer(dt) {
  const p = player;
  const seg = findSegment(kartZ(p));
  const w = weather();
  const speedRatio = p.speed / MAX_SPEED;
  const handling = 0.82 + p.def.hnd * 0.036;         // roster stat at work
  const dx = dt * 2.1 * handling * w.grip * Math.min(1, speedRatio * 1.6 + 0.12);
  const startOffset = p.offset;
  if (itemQueued) { itemQueued = false; useItem(p); }
  if (p.spinT > 0) {
    p.speed = Math.max(0, p.speed - MAX_SPEED * 1.4 * dt);
    p.driftVis += dt * 14;
  } else {
    const steering = (keys.left ? -1 : 0) + (keys.right ? 1 : 0);
    p.steerVis = lerp(p.steerVis, steering, Math.min(1, dt * 10));
    const wantDrift = keys.drift && steering !== 0 && speedRatio > 0.42;
    if (wantDrift) {
      if (!p.drifting) { p.drifting = true; p.driftCharge = 0; }
      const driftStat = 0.8 + p.def.drf * 0.04;
      p.driftCharge = Math.min(2.2,
        p.driftCharge + dt * (0.75 + Math.abs(seg.curve) * 0.12) * driftStat * w.driftRate);
      p.offset += steering * dx * 1.55;
      p.speed -= MAX_SPEED * 0.055 * dt;
      p.sparkTier = p.driftCharge >= 1.45 ? 2 : p.driftCharge >= 0.7 ? 1 : 0;
    } else {
      if (p.drifting) {
        p.drifting = false;
        if (p.driftCharge >= 1.45) {
          p.boostT = Math.max(p.boostT, 2.1); p.boostPower = 1.34;
          AudioSys.boost(); showBanner('🌶 ' + STR[game.lang].driftGold, 1.5);
        } else if (p.driftCharge >= 0.7) {
          p.boostT = Math.max(p.boostT, 1.2); p.boostPower = 1.22;
          AudioSys.boost(); showBanner('💨 ' + STR[game.lang].driftBlue, 1.2);
        }
        p.driftCharge = 0;
      }
      p.offset += steering * dx;
    }
    p.driftVis = lerp(p.driftVis, p.drifting ? steering * 0.55 : 0, Math.min(1, dt * 8));
  }
  p.offset -= dx * speedRatio * seg.curve * CENTRIFUGAL / w.grip;
  let slip = false;
  for (const k of karts) {
    if (k === p) continue;
    const gap = k.dist - p.dist;
    if (gap > SEG_LEN * 0.8 && gap < SEG_LEN * 4.5 &&
        Math.abs(k.offset - p.offset) < 0.34 && p.speed > MAX_SPEED * 0.5) slip = true;
  }
  if (slip && p.spinT <= 0) {
    p.slipT += dt;
    if (p.slipT > 0.9 && p.boostT <= 0) {
      p.boostT = 1.1; p.boostPower = 1.18; p.slipT = 0;
      showBanner('💨 ' + STR[game.lang].slip, 1.1); AudioSys.boost();
    }
  } else p.slipT = Math.max(0, p.slipT - dt * 2);
  const boostCap = p.boostT > 0 ? MAX_SPEED * p.boostPower : MAX_SPEED;
  const offroadCap = MAX_SPEED * 0.34;
  const topSpeed = MAX_SPEED * (0.965 + p.def.spd * 0.0055);
  if (keys.gas && p.spinT <= 0) p.speed += MAX_SPEED * 0.42 * dt * (p.boostT > 0 ? 1.7 : 1);
  else if (keys.brake) p.speed -= MAX_SPEED * 0.85 * dt;
  else p.speed -= MAX_SPEED * 0.16 * dt;
  if (p.offroad && p.speed > offroadCap) p.speed -= MAX_SPEED * 1.15 * dt;
  const cap = p.boostT > 0 ? Math.max(boostCap, topSpeed) : topSpeed;
  // Hard cap with a decay stronger than boost acceleration, so chained
  // boosts can never run the speed away past the boost ceiling.
  if (p.speed > cap) p.speed = Math.max(cap, p.speed - MAX_SPEED * 1.2 * dt);
  p.speed = clamp(p.speed, 0, MAX_SPEED * 1.36);
  p.offset = clamp(p.offset, -2.6, 2.6);
  p.wrongWay = keys.brake && p.speed <= 1 && game.time > 3;
  p.lastDist = p.dist;
  p.dist += p.speed * dt;
  for (const k of karts) {
    if (k === p) continue;
    if (Math.abs(k.dist - p.dist) < SEG_LEN * 0.62 &&
        overlap(p.offset, 0.44, k.offset, 0.44, 0.9)) {
      const dir = p.offset < k.offset ? -1 : 1;
      p.offset += dir * dt * 1.6;
      if (p.speed > k.speed) p.speed = Math.max(k.speed * 0.97, p.speed - MAX_SPEED * 0.35 * dt);
      if (startOffset !== p.offset) game.shake = Math.max(game.shake, 0.12);
    }
  }
  updateKartCommon(p, dt);
  if (game.state === 'race') updateCornerGrade(dt);
}
function updateAI(kart, dt) {
  const seg = findSegment(kartZ(kart));
  kart.aiThinkT -= dt;
  if (kart.aiThinkT <= 0) {
    kart.aiThinkT = 0.35 + Math.random() * 0.4;
    let target = clamp(-seg.curve * 0.14, -0.72, 0.72) + (Math.random() - 0.5) * 0.35;
    for (const b of bananas) {
      const gap = b.dist - kart.dist;
      if (gap > 0 && gap < SEG_LEN * 5 && Math.abs(b.offset - target) < 0.4) {
        target = b.offset + (target < b.offset ? -0.65 : 0.65);
      }
    }
    for (const k of karts) {
      if (k === kart) continue;
      const gap = k.dist - kart.dist;
      if (gap > 0 && gap < SEG_LEN * 3 && Math.abs(k.offset - target) < 0.4) {
        target = k.offset + (target < k.offset ? -0.6 : 0.6);
      }
    }
    kart.aiTargetOffset = clamp(target, -0.88, 0.88);
    if (kart.item && kart.spinT <= 0 && !kart.finished) {
      const pos = standings().indexOf(kart) + 1;
      if (kart.item === 'banana' && pos > 4 && Math.random() < 0.5) { /* hold */ }
      else if (Math.random() < kart.aggro * 0.55 + 0.25) useItem(kart);
    }
  }
  const gapToPlayer = kart.dist - player.dist;
  let rubber = 1;
  if (gapToPlayer > trackLength * 0.22) rubber = 0.965;
  else if (gapToPlayer < -trackLength * 0.22) rubber = 1.035;
  else if (gapToPlayer < -trackLength * 0.1) rubber = 1.018;
  const curveSlow = 1 - Math.min(0.11, Math.abs(seg.curve) * 0.019);
  let targetSpeed = MAX_SPEED * kart.skill * rubber * curveSlow *
    (0.94 + weather().grip * 0.06);
  if (kart.boostT > 0) targetSpeed = MAX_SPEED * kart.boostPower;
  if (kart.spinT > 0) targetSpeed = 0;
  if (kart.finished) targetSpeed = MAX_SPEED * 0.45;
  const accel = kart.speed < targetSpeed ? MAX_SPEED * 0.36 : MAX_SPEED * 0.9;
  kart.speed += clamp(targetSpeed - kart.speed, -accel * dt, accel * dt);
  kart.speed = clamp(kart.speed, 0, MAX_SPEED * 1.36);
  const steerRate = dt * (0.65 + kart.def.hnd * 0.07 + kart.speed / MAX_SPEED);
  kart.offset += clamp(kart.aiTargetOffset - kart.offset, -steerRate, steerRate);
  kart.offset -= dt * (kart.speed / MAX_SPEED) * seg.curve * CENTRIFUGAL * 0.55;
  kart.offset = clamp(kart.offset, -1.15, 1.15);
  kart.steerVis = clamp((kart.aiTargetOffset - kart.offset) * 2, -1, 1);
  kart.driftVis = lerp(kart.driftVis,
    Math.abs(seg.curve) > 3.2 && kart.speed > MAX_SPEED * 0.6 ? Math.sign(seg.curve) * 0.4 : 0,
    Math.min(1, dt * 4));
  kart.lastDist = kart.dist;
  kart.dist += kart.speed * dt;
  updateKartCommon(kart, dt);
}
function updateProjectiles(dt) {
  for (let i = shells.length - 1; i >= 0; i--) {
    const s = shells[i];
    s.life -= dt;
    s.speed = Math.min(MAX_SPEED * 1.75, s.speed + MAX_SPEED * 0.5 * dt);
    if (s.target && !s.target.finished) {
      s.offset += clamp(s.target.offset - s.offset, -dt * 1.7, dt * 1.7);
    }
    s.dist += s.speed * dt;
    let dead = s.life <= 0;
    for (const k of karts) {
      if (k === s.owner || k.finished) continue;
      if (Math.abs(k.dist - s.dist) < SEG_LEN * 0.6 &&
          overlap(k.offset, 0.44, s.offset, 0.36, 1)) {
        hitKart(k, 'cannon', s.owner);
        dead = true;
        break;
      }
    }
    if (dead) shells.splice(i, 1);
  }
  for (let i = bananas.length - 1; i >= 0; i--) {
    bananas[i].life -= dt;
    bananas[i].armT = Math.max(0, bananas[i].armT - dt);
    if (bananas[i].life <= 0) bananas.splice(i, 1);
  }
  for (const b of itemBoxes) {
    b.spin += dt * 2.4;
    if (!b.active) {
      b.respawnT -= dt;
      if (b.respawnT <= 0) b.active = true;
    }
  }
}
function update(dt) {
  game.menuT += dt;
  if (game.bannerT > 0) game.bannerT -= dt;
  if (game.cornerBannerT > 0) game.cornerBannerT -= dt;
  if (game.gradeBannerT > 0) game.gradeBannerT -= dt;
  game.shake = Math.max(0, game.shake - dt * 1.6);
  if (game.paused) return;
  if (game.state === 'countdown') {
    game.countdownT -= dt;
    const n = Math.ceil(game.countdownT);
    if (n !== game.lastBeep && n >= 0) {
      game.lastBeep = n;
      AudioSys.beep(n === 0);
    }
    for (const k of karts) k.wobble += dt * 9;
    if (game.countdownT <= 0) {
      game.state = 'race';
      game.time = 0;
      for (const k of karts) k.lapStart = 0;
      showBanner('🏁 ' + STR[game.lang].go, 1.2);
    }
    return;
  }
  if (game.state !== 'race' && game.state !== 'finished') return;
  game.time += dt;
  if (game.state === 'finished') game.finishT += dt;
  updatePlayer(dt);
  for (const k of karts) if (!k.isPlayer) updateAI(k, dt);
  updateProjectiles(dt);
  const pos = standings().indexOf(player) + 1;
  if (game.state === 'race' && pos !== game.lastPos && game.time > 2) {
    if (pos < game.lastPos) showBanner('⬆ ' + STR[game.lang].posUp(pos), 1.5);
    else showBanner(STR[game.lang].posDown(pos), 1.3);
  }
  game.lastPos = pos;
  game.playerPos = pos;
  AudioSys.updateEngine();
}

/* ------------------------------------------------------------ rendering */
let cv = null, ctx = null, W = 1280, H = 720, DPR = 1;
function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  cv.width = Math.floor(W * DPR); cv.height = Math.floor(H * DPR);
  if (cv.style) { cv.style.width = W + 'px'; cv.style.height = H + 'px'; }
}
function rr(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function poly(x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}
function text(str, x, y, size, color, align, weight) {
  ctx.font = (weight || 900) + ' ' + size + 'px "Trebuchet MS","Segoe UI",system-ui,sans-serif';
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
function fitSize(str, maxW, size, weight) {
  ctx.font = (weight || 900) + ' ' + size + 'px "Trebuchet MS","Segoe UI",system-ui,sans-serif';
  const w = ctx.measureText(str).width;
  return w > maxW ? size * maxW / w : size;
}
function outlinedText(str, x, y, size, fill, align) {
  ctx.font = '900 ' + size + 'px "Trebuchet MS","Segoe UI",system-ui,sans-serif';
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 7);
  ctx.strokeStyle = 'rgba(24,10,44,0.92)';
  ctx.lineJoin = 'round';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(str, x, y);
}
function project(p, camX, camY, camZ) {
  p.camera.x = (p.world.x || 0) - camX;
  p.camera.y = (p.world.y || 0) - camY;
  p.camera.z = (p.world.z || 0) - camZ;
  p.screen.scale = CAM_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(W / 2 + p.screen.scale * p.camera.x * W / 2);
  p.screen.y = Math.round(H / 2 - p.screen.scale * p.camera.y * H / 2);
  p.screen.w = Math.round(p.screen.scale * ROAD_W * W / 2);
}
function palette() {
  const w = weather();
  const c = circuit();
  return Object.assign({}, w, { groundA: c.ground[0], groundB: c.ground[1] });
}

/* Sky, sun/moon, volcano, hills, weather overlays — per circuit weather. */
function drawBackground(pal, frac, camOffset, time) {
  const horizon = H * 0.52;
  const w = weather();
  const grad = ctx.createLinearGradient(0, 0, 0, horizon * 1.25);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(0.55, pal.skyMid);
  grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  const par = -camOffset * W * 0.03 - frac * W * 0.6;
  if (w.id === 'malam') {
    const rnd = mulberry(777);
    ctx.fillStyle = 'rgba(255,244,214,0.85)';
    for (let i = 0; i < 110; i++) {
      const sx = ((rnd() * W + par * 0.2) % W + W) % W;
      const sy = rnd() * horizon * 0.66;
      ctx.globalAlpha = 0.35 + (0.5 + 0.5 * Math.sin(time * 2 + i)) * 0.6;
      ctx.fillRect(sx, sy, 2.2, 2.2);
    }
    ctx.globalAlpha = 1;
  }
  const sunR = w.id === 'senja' ? H * 0.16 : w.id === 'malam' ? H * 0.055
    : w.id === 'hujan' ? H * 0.05 : H * 0.075;
  const sunX = W * (w.id === 'senja' ? 0.68 : 0.78) + par * 0.15;
  const sunY = horizon - (w.id === 'senja' ? H * 0.1 : H * 0.32);
  const glow = ctx.createRadialGradient(sunX, sunY, sunR * 0.4, sunX, sunY, sunR * 4.2);
  glow.addColorStop(0, pal.glow);
  glow.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.globalAlpha = w.id === 'hujan' ? 0.25 : 0.7;
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - sunR * 4.2, sunY - sunR * 4.2, sunR * 8.4, sunR * 8.4);
  ctx.globalAlpha = 1;
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, sunR, 0, 6.29); ctx.fill();
  if (w.id === 'malam') {
    ctx.fillStyle = pal.skyMid;
    ctx.beginPath(); ctx.arc(sunX + sunR * 0.45, sunY - sunR * 0.25, sunR * 0.85, 0, 6.29); ctx.fill();
  }
  // Clouds (heavier and greyer in rain).
  ctx.fillStyle = w.id === 'hujan' ? 'rgba(90,105,120,0.75)' : 'rgba(255,240,225,0.32)';
  const cloudN = w.id === 'hujan' ? 12 : 7;
  for (let i = 0; i < cloudN; i++) {
    const cx = (((i * 0.19 + 0.05) * W + par * (0.25 + i * 0.05) + time * 4) % (W * 1.3)) - W * 0.15;
    const cy = H * (0.05 + (i % 3) * 0.055);
    const cw = W * (0.055 + (i % 4) * 0.016);
    ctx.beginPath();
    ctx.ellipse(cx, cy, cw, cw * 0.24, 0, 0, 6.29);
    ctx.ellipse(cx + cw * 0.4, cy + 4, cw * 0.6, cw * 0.18, 0, 0, 6.29);
    ctx.fill();
  }
  // Volcano + layered hills.
  const vx = W * 0.24 + par * 0.35;
  ctx.fillStyle = pal.hillFar;
  ctx.beginPath();
  ctx.moveTo(vx - W * 0.3, horizon);
  ctx.lineTo(vx - W * 0.045, horizon - H * 0.3);
  ctx.lineTo(vx + W * 0.045, horizon - H * 0.3);
  ctx.lineTo(vx + W * 0.32, horizon);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.moveTo(vx - W * 0.045, horizon - H * 0.3);
  ctx.lineTo(vx + W * 0.045, horizon - H * 0.3);
  ctx.lineTo(vx + W * 0.02, horizon - H * 0.255);
  ctx.lineTo(vx - W * 0.02, horizon - H * 0.255);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.ellipse(vx + i * 14 + Math.sin(time + i) * 5, horizon - H * 0.32 - i * H * 0.035,
      16 + i * 11, 9 + i * 5, 0, 0, 6.29);
    ctx.fill();
  }
  ctx.fillStyle = pal.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, horizon);
  for (let x = 0; x <= W; x += W / 16) {
    ctx.lineTo(x, horizon - H * (0.05 + 0.045 * Math.sin(x / W * 9 + par * 0.004)));
  }
  ctx.lineTo(W, horizon);
  ctx.closePath(); ctx.fill();
  const theme = circuit().theme;
  if (theme === 'market' || theme === 'city') {
    // Ferris wheel + rooftops skyline.
    const fx = W * 0.86 + par * 0.3, fy = horizon - H * 0.16, fr = H * 0.15;
    ctx.strokeStyle = 'rgba(255,190,110,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(fx, fy, fr, 0, 6.29); ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = time * 0.12 + i * Math.PI / 4;
      const gx = fx + Math.cos(a) * fr, gy = fy + Math.sin(a) * fr;
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(gx, gy); ctx.stroke();
      ctx.fillStyle = ['#ffd23e', '#ff5fa2', '#7dffcb', '#ffb347'][i % 4];
      ctx.beginPath(); ctx.arc(gx, gy, 6, 0, 6.29); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,190,110,0.7)';
    ctx.beginPath();
    ctx.moveTo(fx - fr * 0.5, horizon); ctx.lineTo(fx, fy);
    ctx.lineTo(fx + fr * 0.5, horizon); ctx.stroke();
  }
  if (theme === 'beach' || theme === 'lake' || theme === 'harbor') {
    const sea = ctx.createLinearGradient(0, horizon - H * 0.06, 0, horizon + H * 0.05);
    sea.addColorStop(0, w.id === 'senja' ? '#ff9a5c' : '#5fa8c9');
    sea.addColorStop(1, w.id === 'senja' ? '#7a3a72' : '#2e6b8f');
    ctx.fillStyle = sea;
    ctx.fillRect(W * 0.55, horizon - H * 0.045, W * 0.45, H * 0.07);
    ctx.fillStyle = 'rgba(255,230,160,0.8)';
    const rnd = mulberry(31337);
    for (let i = 0; i < 46; i++) {
      ctx.fillRect(W * 0.57 + rnd() * W * 0.41, horizon - H * 0.04 + rnd() * H * 0.055,
        8 + rnd() * 22, 2);
    }
  }
  if (theme === 'sawah' || theme === 'tea') {
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(140,200,110,0.55)' : 'rgba(190,225,150,0.5)';
      const ty = horizon - H * 0.02 - i * H * 0.022;
      ctx.fillRect(0, ty, W * (0.34 - i * 0.035), H * 0.02);
      ctx.fillRect(W * (0.66 + i * 0.035), ty, W * (0.34 - i * 0.035), H * 0.02);
    }
  }
}

/* Roadside sprite art, drawn procedurally at projected size. */
function drawSprite(type, x, y, s, seed, time) {
  const rnd = mulberry(Math.abs(Math.floor(seed)) + 11);
  ctx.save();
  ctx.translate(x, y);
  const u = s / 100;
  if (type === 'lanternPole' || type === 'lampPost') {
    ctx.strokeStyle = '#2c1c46'; ctx.lineWidth = 4 * u;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -78 * u); ctx.stroke();
    const cols = ['#ff5f45', '#ffd23e', '#ff5fa2', '#7dffcb'];
    for (let i = 0; i < 3; i++) {
      const ly = -(52 + i * 13) * u;
      ctx.fillStyle = cols[Math.floor(rnd() * 4)];
      ctx.beginPath(); ctx.ellipse(0, ly, 7 * u, 9 * u, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = 'rgba(255,220,150,0.35)';
      ctx.beginPath(); ctx.arc(0, ly, 13 * u, 0, 6.29); ctx.fill();
    }
  } else if (type === 'lampGlow') {
    ctx.fillStyle = 'rgba(255,205,120,0.5)';
    ctx.beginPath(); ctx.arc(0, -30 * u, 16 * u, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(0, -30 * u, 5 * u, 0, 6.29); ctx.fill();
  } else if (type === 'warung' || type === 'foodCart') {
    ctx.fillStyle = '#6d4a2f'; ctx.fillRect(-34 * u, -34 * u, 68 * u, 34 * u);
    ctx.fillStyle = ['#e63b5f', '#149a5c', '#f2b705'][Math.floor(rnd() * 3)];
    ctx.beginPath();
    ctx.moveTo(-42 * u, -34 * u); ctx.lineTo(0, -58 * u); ctx.lineTo(42 * u, -34 * u);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; ctx.fillRect(-26 * u, -28 * u, 52 * u, 16 * u);
    text(['SATE', 'KOPI', 'NASI', 'MIE'][Math.floor(rnd() * 4)], 0, -20 * u, 13 * u, '#7a2c14');
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = ['#ffd23e', '#ff5fa2', '#7dffcb', '#ffb347'][i];
      ctx.beginPath(); ctx.arc((-30 + i * 20) * u, -40 * u, 4.5 * u, 0, 6.29); ctx.fill();
    }
  } else if (type === 'neonSign') {
    ctx.strokeStyle = '#2c1c46'; ctx.lineWidth = 4 * u;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -70 * u); ctx.stroke();
    const col = ['#ff5fa2', '#37c8ff', '#7dffcb'][Math.floor(rnd() * 3)];
    ctx.fillStyle = 'rgba(18,10,40,0.9)';
    rr(-30 * u, -96 * u, 60 * u, 30 * u, 6 * u); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 2.5 * u;
    rr(-30 * u, -96 * u, 60 * u, 30 * u, 6 * u); ctx.stroke();
    text(['SATE', 'KOPI', 'BALAP', 'NUSA'][Math.floor(rnd() * 4)], 0, -81 * u, 16 * u, col);
  } else if (type === 'palm' || type === 'bananaTree') {
    const lean = (rnd() - 0.5) * 30 * u;
    ctx.strokeStyle = '#6d4a2f'; ctx.lineWidth = 7 * u;
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(lean * 0.4, -45 * u, lean, -82 * u); ctx.stroke();
    ctx.strokeStyle = type === 'palm' ? '#1f9a5c' : '#3fae4a';
    ctx.lineWidth = 5 * u;
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI * (0.08 + i * 0.14);
      ctx.beginPath(); ctx.moveTo(lean, -82 * u);
      ctx.quadraticCurveTo(lean + Math.cos(a) * 30 * u, -82 * u + Math.sin(a) * 26 * u - 8 * u,
        lean + Math.cos(a) * 48 * u, -82 * u + Math.sin(a) * 30 * u + 14 * u);
      ctx.stroke();
    }
    ctx.fillStyle = '#7a4a21';
    ctx.beginPath(); ctx.arc(lean - 6 * u, -76 * u, 6 * u, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(lean + 7 * u, -74 * u, 5 * u, 0, 6.29); ctx.fill();
  } else if (type === 'pine' || type === 'deadTree') {
    ctx.fillStyle = '#5a3d24'; ctx.fillRect(-3 * u, -26 * u, 6 * u, 26 * u);
    if (type === 'pine') {
      ctx.fillStyle = '#1e6b45';
      for (let i = 0; i < 3; i++) {
        const wdt = (34 - i * 8) * u, yy = -(22 + i * 24) * u;
        ctx.beginPath();
        ctx.moveTo(-wdt, yy); ctx.lineTo(0, yy - 34 * u); ctx.lineTo(wdt, yy);
        ctx.closePath(); ctx.fill();
      }
    } else {
      ctx.strokeStyle = '#4a3826'; ctx.lineWidth = 4 * u;
      for (let i = 0; i < 5; i++) {
        ctx.beginPath(); ctx.moveTo(0, -24 * u);
        ctx.lineTo((rnd() - 0.5) * 60 * u, -(50 + rnd() * 40) * u); ctx.stroke();
      }
    }
  } else if (type === 'scarecrow') {
    ctx.strokeStyle = '#6d4a2f'; ctx.lineWidth = 4 * u;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -62 * u); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-26 * u, -48 * u); ctx.lineTo(26 * u, -52 * u); ctx.stroke();
    ctx.fillStyle = ['#e63b5f', '#2e9be6', '#f2b705'][Math.floor(rnd() * 3)];
    ctx.fillRect(-13 * u, -56 * u, 26 * u, 30 * u);
    ctx.fillStyle = '#f2d38a';
    ctx.beginPath(); ctx.arc(0, -66 * u, 10 * u, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#d9a441';
    ctx.beginPath(); ctx.ellipse(0, -73 * u, 18 * u, 5 * u, 0, 0, 6.29); ctx.fill();
  } else if (type === 'boat') {
    ctx.fillStyle = ['#c0392b', '#1668c9', '#149a5c'][Math.floor(rnd() * 3)];
    ctx.beginPath();
    ctx.moveTo(-42 * u, -12 * u); ctx.lineTo(42 * u, -12 * u);
    ctx.lineTo(28 * u, 2 * u); ctx.lineTo(-28 * u, 2 * u);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#5a3d24'; ctx.lineWidth = 3.5 * u;
    ctx.beginPath(); ctx.moveTo(0, -12 * u); ctx.lineTo(0, -66 * u); ctx.stroke();
    ctx.fillStyle = 'rgba(255,246,220,0.95)';
    ctx.beginPath();
    ctx.moveTo(2 * u, -64 * u); ctx.lineTo(30 * u, -16 * u); ctx.lineTo(2 * u, -16 * u);
    ctx.closePath(); ctx.fill();
  } else if (type === 'umbrella') {
    ctx.strokeStyle = '#8a6a45'; ctx.lineWidth = 3.5 * u;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(4 * u, -52 * u); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#f6efdd' : ['#e63b5f', '#2e9be6', '#f2b705'][Math.floor(rnd() * 3)];
      ctx.beginPath();
      ctx.moveTo(4 * u, -58 * u);
      ctx.arc(4 * u, -52 * u, 40 * u, Math.PI + i * Math.PI / 6, Math.PI + (i + 1) * Math.PI / 6);
      ctx.closePath(); ctx.fill();
    }
  } else if (type === 'surfboard') {
    ctx.save(); ctx.rotate(0.18);
    ctx.fillStyle = ['#37c8ff', '#ff5fa2', '#ffd23e'][Math.floor(rnd() * 3)];
    ctx.beginPath(); ctx.ellipse(0, -34 * u, 10 * u, 36 * u, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillRect(-2.5 * u, -66 * u, 5 * u, 64 * u);
    ctx.restore();
  } else if (type === 'building') {
    const bh = (70 + rnd() * 60) * u;
    ctx.fillStyle = ['#3c3552', '#463a5e', '#33304a'][Math.floor(rnd() * 3)];
    ctx.fillRect(-30 * u, -bh, 60 * u, bh);
    for (let r2 = 0; r2 < 5; r2++) for (let c2 = 0; c2 < 3; c2++) {
      ctx.fillStyle = rnd() < 0.55 ? 'rgba(255,220,150,0.95)' : 'rgba(120,140,180,0.5)';
      ctx.fillRect((-22 + c2 * 17) * u, -bh + (8 + r2 * 17) * u, 10 * u, 11 * u);
    }
  } else if (type === 'templeGate') {
    ctx.fillStyle = '#5c5148';
    ctx.fillRect(-36 * u, -78 * u, 16 * u, 78 * u);
    ctx.fillRect(20 * u, -78 * u, 16 * u, 78 * u);
    ctx.fillRect(-44 * u, -92 * u, 88 * u, 14 * u);
    ctx.fillStyle = '#6e6156';
    ctx.fillRect(-30 * u, -104 * u, 60 * u, 12 * u);
  } else if (type === 'teaBush' || type === 'hayStack') {
    ctx.fillStyle = type === 'teaBush' ? '#2e7d3a' : '#d9b95c';
    ctx.beginPath(); ctx.ellipse(0, -14 * u, 34 * u, 16 * u, 0, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-16 * u, -8 * u, 22 * u, 11 * u, 0, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.ellipse(18 * u, -9 * u, 24 * u, 12 * u, 0, Math.PI, 0); ctx.fill();
  } else if (type === 'cactus') {
    ctx.fillStyle = '#2e8b57';
    rr(-7 * u, -66 * u, 14 * u, 66 * u, 7 * u); ctx.fill();
    rr(-26 * u, -50 * u, 10 * u, 26 * u, 5 * u); ctx.fill();
    rr(16 * u, -58 * u, 10 * u, 30 * u, 5 * u); ctx.fill();
    ctx.fillStyle = '#ff5fa2';
    ctx.beginPath(); ctx.arc(0, -68 * u, 5 * u, 0, 6.29); ctx.fill();
  } else if (type === 'crate') {
    ctx.fillStyle = '#8a6a45'; ctx.fillRect(-24 * u, -30 * u, 48 * u, 30 * u);
    ctx.strokeStyle = '#6d5233'; ctx.lineWidth = 3 * u;
    ctx.strokeRect(-24 * u, -30 * u, 48 * u, 30 * u);
    ctx.beginPath();
    ctx.moveTo(-24 * u, -30 * u); ctx.lineTo(24 * u, 0);
    ctx.moveTo(24 * u, -30 * u); ctx.lineTo(-24 * u, 0); ctx.stroke();
  } else if (type === 'terracePost') {
    ctx.fillStyle = '#7a5c38'; ctx.fillRect(-3 * u, -40 * u, 6 * u, 40 * u);
    ctx.fillStyle = '#4d9468';
    ctx.beginPath(); ctx.ellipse(0, -46 * u, 22 * u, 10 * u, 0, 0, 6.29); ctx.fill();
  } else if (type === 'flagPole') {
    ctx.strokeStyle = '#e8e2d4'; ctx.lineWidth = 3.5 * u;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -84 * u); ctx.stroke();
    const wave = Math.sin(time * 5 + seed) * 3 * u;
    ctx.fillStyle = '#e63b2b';
    ctx.beginPath();
    ctx.moveTo(0, -84 * u); ctx.lineTo(34 * u, -78 * u + wave); ctx.lineTo(0, -70 * u);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f6efdd';
    ctx.beginPath();
    ctx.moveTo(0, -70 * u); ctx.lineTo(34 * u, -78 * u + wave); ctx.lineTo(0, -56 * u);
    ctx.closePath(); ctx.fill();
  } else { // rock
    ctx.fillStyle = '#6e6a72';
    ctx.beginPath();
    ctx.moveTo(-30 * u, 0); ctx.lineTo(-14 * u, -34 * u); ctx.lineTo(10 * u, -42 * u);
    ctx.lineTo(30 * u, -16 * u); ctx.lineTo(26 * u, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.moveTo(-14 * u, -34 * u); ctx.lineTo(10 * u, -42 * u); ctx.lineTo(4 * u, -14 * u);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function drawCornerSign(x, y, s, name, dir) {
  const u = s / 100;
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#2c1c46';
  ctx.fillRect(-3 * u, -64 * u, 6 * u, 64 * u);
  ctx.fillStyle = '#ffd23e';
  rr(-52 * u, -104 * u, 104 * u, 42 * u, 8 * u); ctx.fill();
  ctx.strokeStyle = '#7a2c14'; ctx.lineWidth = 3 * u;
  rr(-52 * u, -104 * u, 104 * u, 42 * u, 8 * u); ctx.stroke();
  const signText = (dir > 0 ? '↱ ' : '↰ ') + name;
  text(signText, 0, -83 * u, fitSize(signText, 96 * u, 17 * u), '#3a1c08');
  ctx.restore();
}
function drawGantry(x, y, roadHalfW, s, time) {
  const u = s / 100;
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#2c1c46';
  ctx.fillRect(-roadHalfW - 10 * u, -118 * u, 12 * u, 118 * u);
  ctx.fillRect(roadHalfW - 2 * u, -118 * u, 12 * u, 118 * u);
  const grad = ctx.createLinearGradient(-roadHalfW, 0, roadHalfW, 0);
  grad.addColorStop(0, '#e63b2b'); grad.addColorStop(0.5, '#ff9a3d'); grad.addColorStop(1, '#e63b2b');
  ctx.fillStyle = grad;
  rr(-roadHalfW - 14 * u, -146 * u, roadHalfW * 2 + 28 * u, 34 * u, 8 * u); ctx.fill();
  ctx.strokeStyle = '#fff3dd'; ctx.lineWidth = 2.5 * u;
  rr(-roadHalfW - 14 * u, -146 * u, roadHalfW * 2 + 28 * u, 34 * u, 8 * u); ctx.stroke();
  outlinedText('🏁 BALAP NUSA GRAND CUP 🏁', 0, -128 * u,
    Math.min(26 * u, roadHalfW * 0.16), '#ffffff');
  for (let i = 0; i < 9; i++) {
    const lx = -roadHalfW + (i / 8) * roadHalfW * 2;
    ctx.fillStyle = ['#ffd23e', '#ff5fa2', '#7dffcb'][i % 3];
    ctx.beginPath();
    ctx.arc(lx, -104 * u + Math.sin(time * 4 + i) * 2 * u, 5 * u, 0, 6.29);
    ctx.fill();
  }
  ctx.restore();
}

/* Kart art: chunky rear-view kart with driver, helmet, exhaust flames. */
function drawKart(kart, x, y, w, time, showName) {
  const u = w / 100;
  ctx.save();
  ctx.translate(x, y);
  const bounce = Math.sin(kart.wobble * 3) * 1.6 * u * clamp(kart.speed / MAX_SPEED, 0, 1);
  ctx.translate(0, bounce);
  if (kart.spinT > 0) ctx.rotate(Math.sin(kart.driftVis) * 0.5);
  else ctx.rotate((kart.driftVis || 0) * 0.16 + (kart.steerVis || 0) * 0.05);
  // Shadow
  ctx.fillStyle = 'rgba(10,6,26,0.4)';
  ctx.beginPath(); ctx.ellipse(0, 2 * u, 46 * u, 9 * u, 0, 0, 6.29); ctx.fill();
  // Boost flames
  if (kart.boostT > 0) {
    for (const fx of [-20, 20]) {
      const fl = (26 + Math.random() * 22) * u;
      const fg = ctx.createLinearGradient(0, -12 * u, 0, -12 * u + fl);
      fg.addColorStop(0, '#fff3c4'); fg.addColorStop(0.4, '#ff9a3d'); fg.addColorStop(1, 'rgba(230,59,43,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo((fx - 8) * u, -12 * u); ctx.lineTo((fx + 8) * u, -12 * u);
      ctx.lineTo(fx * u, -12 * u + fl);
      ctx.closePath(); ctx.fill();
    }
  }
  // Rear wheels
  for (const wx of [-40, 40]) {
    ctx.fillStyle = '#1c1a26';
    rr((wx - 11) * u, -30 * u, 22 * u, 32 * u, 7 * u); ctx.fill();
    ctx.fillStyle = '#4a4660';
    ctx.beginPath(); ctx.arc(wx * u, -14 * u, 7 * u, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#cfd4e6';
    ctx.beginPath(); ctx.arc(wx * u, -14 * u, 3.2 * u, 0, 6.29); ctx.fill();
  }
  // Body
  const bg = ctx.createLinearGradient(0, -58 * u, 0, -8 * u);
  bg.addColorStop(0, kart.body); bg.addColorStop(1, mixHex(kart.body.startsWith('#') ? kart.body : '#888888', '#14101f', 0.45));
  ctx.fillStyle = bg;
  rr(-38 * u, -46 * u, 76 * u, 38 * u, 12 * u); ctx.fill();
  ctx.strokeStyle = 'rgba(16,8,36,0.55)'; ctx.lineWidth = 2.5 * u;
  rr(-38 * u, -46 * u, 76 * u, 38 * u, 12 * u); ctx.stroke();
  // Rear wing
  ctx.fillStyle = mixHex(kart.body.startsWith('#') ? kart.body : '#888888', '#14101f', 0.25);
  rr(-44 * u, -66 * u, 88 * u, 12 * u, 5 * u); ctx.fill();
  ctx.fillRect(-30 * u, -56 * u, 8 * u, 12 * u);
  ctx.fillRect(22 * u, -56 * u, 8 * u, 12 * u);
  // Seat + driver torso (race suit in kart colours, helmet distinct)
  ctx.fillStyle = '#241a3e';
  rr(-20 * u, -62 * u, 40 * u, 30 * u, 9 * u); ctx.fill();
  ctx.fillStyle = mixHex(kart.body.startsWith('#') ? kart.body : '#888888', '#14101f', 0.35);
  rr(-15 * u, -64 * u, 30 * u, 26 * u, 9 * u); ctx.fill();
  // Arms to the wheel
  ctx.strokeStyle = mixHex(kart.body.startsWith('#') ? kart.body : '#888888', '#14101f', 0.35);
  ctx.lineWidth = 8 * u; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-13 * u, -52 * u); ctx.lineTo(-24 * u, -38 * u); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(13 * u, -52 * u); ctx.lineTo(24 * u, -38 * u); ctx.stroke();
  // Helmet
  ctx.fillStyle = kart.helmet;
  ctx.beginPath(); ctx.arc(0, -74 * u, 17 * u, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(16,8,36,0.5)'; ctx.lineWidth = 2 * u;
  ctx.beginPath(); ctx.arc(0, -74 * u, 17 * u, 0, 6.29); ctx.stroke();
  ctx.fillStyle = kart.body;
  ctx.beginPath(); ctx.arc(0, -74 * u, 17 * u, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
  ctx.fillStyle = 'rgba(20,16,40,0.85)';
  rr(-13 * u, -80 * u, 26 * u, 7 * u, 3.5 * u); ctx.fill();
  // Exhausts
  ctx.fillStyle = '#8b93ad';
  rr(-27 * u, -18 * u, 13 * u, 9 * u, 3 * u); ctx.fill();
  rr(14 * u, -18 * u, 13 * u, 9 * u, 3 * u); ctx.fill();
  // Shield bubble
  if (kart.shieldT > 0) {
    ctx.strokeStyle = 'rgba(125,255,203,0.85)';
    ctx.lineWidth = 3 * u;
    ctx.fillStyle = 'rgba(125,255,203,0.14)';
    ctx.beginPath(); ctx.ellipse(0, -44 * u, 52 * u, 48 * u, 0, 0, 6.29);
    ctx.fill(); ctx.stroke();
  }
  // Drift sparks
  if (kart.drifting) {
    const col = kart.sparkTier >= 2 ? '#ffd23e' : kart.sparkTier >= 1 ? '#37c8ff' : '#e8f4ff';
    ctx.fillStyle = col;
    for (let i = 0; i < 8; i++) {
      const sx = (Math.random() - 0.5) * 84 * u;
      ctx.fillRect(sx, -4 * u + Math.random() * 6 * u, 4 * u, 3 * u);
    }
  }
  ctx.restore();
  if (showName && kart.name) {
    text(kart.name, x, y - w * 1.02, Math.max(11, w * 0.13),
      kart.isPlayer ? '#ffd23e' : 'rgba(255,243,221,0.95)');
  }
}
function itemIcon(item) {
  return { turbo: '🌶', shield: '🥥', banana: '🍌', cannon: '💣' }[item] || '?';
}
function drawItemBox(x, y, s, spin, time) {
  const u = s / 100;
  const bob = Math.sin(time * 3 + spin) * 6 * u;
  ctx.save(); ctx.translate(x, y - 34 * u + bob);
  ctx.rotate(Math.sin(spin) * 0.18);
  const g = ctx.createLinearGradient(0, -30 * u, 0, 30 * u);
  g.addColorStop(0, '#ffe97a'); g.addColorStop(0.5, '#ffb347'); g.addColorStop(1, '#ff7847');
  ctx.fillStyle = g;
  rr(-30 * u, -30 * u, 60 * u, 60 * u, 12 * u); ctx.fill();
  ctx.strokeStyle = '#fff3dd'; ctx.lineWidth = 4 * u;
  rr(-30 * u, -30 * u, 60 * u, 60 * u, 12 * u); ctx.stroke();
  outlinedText('?', 0, 2 * u, 44 * u, '#ffffff');
  ctx.restore();
}
function drawBanana(x, y, s) {
  const u = s / 100;
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#ffd23e';
  for (let i = 0; i < 3; i++) {
    ctx.save(); ctx.rotate((i - 1) * 0.5);
    ctx.beginPath();
    ctx.ellipse(0, -16 * u, 8 * u, 20 * u, 0.3, 0, 6.29);
    ctx.fill(); ctx.restore();
  }
  ctx.fillStyle = '#7a5c1e';
  ctx.fillRect(-3 * u, -38 * u, 6 * u, 8 * u);
  ctx.restore();
}
function drawShell(x, y, s, time) {
  const u = s / 100;
  ctx.save(); ctx.translate(x, y - 18 * u);
  ctx.rotate(time * 9);
  ctx.fillStyle = '#7a4a21';
  ctx.beginPath(); ctx.arc(0, 0, 20 * u, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#96622f';
  ctx.beginPath(); ctx.arc(-6 * u, -6 * u, 9 * u, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#3a2410';
  for (const [ex, ey] of [[-7, -4], [6, -5], [0, 6]]) {
    ctx.beginPath(); ctx.arc(ex * u, ey * u, 3.4 * u, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}

function renderRoad(time) {
  const p = player;
  const baseSeg = findSegment(kartZ(p));
  const basePct = (kartZ(p) % SEG_LEN) / SEG_LEN;
  const playerSeg = findSegment(kartZ(p) + PLAYER_Z);
  const playerPct = ((kartZ(p) + PLAYER_Z) % SEG_LEN) / SEG_LEN;
  const playerY = lerp(playerSeg.p1.world.y, playerSeg.p2.world.y, playerPct);
  const frac = kartZ(p) / trackLength;
  const pal = palette();
  drawBackground(pal, frac, p.offset, time);
  const shakeX = game.shake > 0 ? (Math.random() - 0.5) * game.shake * 26 : 0;
  const shakeY = game.shake > 0 ? (Math.random() - 0.5) * game.shake * 18 : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);
  for (const seg of segments) seg.cars.length = 0;
  for (const k of karts) {
    if (k === p) continue;
    findSegment(kartZ(k)).cars.push({ kind: 'kart', kart: k, offset: k.offset });
  }
  for (const b of bananas) findSegment(b.dist).cars.push({ kind: 'banana', offset: b.offset });
  for (const s of shells) findSegment(s.dist).cars.push({ kind: 'shell', offset: s.offset });
  for (const box of itemBoxes) {
    if (box.active) segments[box.seg].cars.push({ kind: 'box', box, offset: box.offset });
  }
  let maxY = H;
  let x = 0, dx = -(baseSeg.curve * basePct);
  const camY = playerY + CAM_H;
  const camZ = kartZ(p);
  for (let n = 0; n < DRAW_DIST; n++) {
    const seg = segments[(baseSeg.index + n) % segments.length];
    const looped = seg.index < baseSeg.index;
    const fog = Math.exp(-FOG_DENSITY * Math.pow(n / DRAW_DIST, 2) * 2.2);
    seg.fog = 1 - fog;
    seg.clip = maxY;
    const zOff = looped ? trackLength : 0;
    project(seg.p1, p.offset * ROAD_W - x, camY, camZ - zOff);
    project(seg.p2, p.offset * ROAD_W - x - dx, camY, camZ - zOff);
    x += dx; dx += seg.curve;
    if (seg.p1.camera.z <= CAM_DEPTH || seg.p2.screen.y >= seg.p1.screen.y ||
        seg.p2.screen.y >= maxY) continue;
    const band = Math.floor(seg.index / RUMBLE) % 2 === 0;
    ctx.fillStyle = band ? pal.groundA : pal.groundB;
    ctx.fillRect(0, seg.p2.screen.y, W, seg.p1.screen.y - seg.p2.screen.y);
    const r1 = seg.p1.screen.w / 5.5, r2 = seg.p2.screen.w / 5.5;
    poly(seg.p1.screen.x - seg.p1.screen.w - r1, seg.p1.screen.y,
      seg.p1.screen.x - seg.p1.screen.w, seg.p1.screen.y,
      seg.p2.screen.x - seg.p2.screen.w, seg.p2.screen.y,
      seg.p2.screen.x - seg.p2.screen.w - r2, seg.p2.screen.y,
      band ? pal.rumbleA : pal.rumbleB);
    poly(seg.p1.screen.x + seg.p1.screen.w + r1, seg.p1.screen.y,
      seg.p1.screen.x + seg.p1.screen.w, seg.p1.screen.y,
      seg.p2.screen.x + seg.p2.screen.w, seg.p2.screen.y,
      seg.p2.screen.x + seg.p2.screen.w + r2, seg.p2.screen.y,
      band ? pal.rumbleA : pal.rumbleB);
    poly(seg.p1.screen.x - seg.p1.screen.w, seg.p1.screen.y,
      seg.p1.screen.x + seg.p1.screen.w, seg.p1.screen.y,
      seg.p2.screen.x + seg.p2.screen.w, seg.p2.screen.y,
      seg.p2.screen.x - seg.p2.screen.w, seg.p2.screen.y,
      band ? pal.roadA : pal.roadB);
    if (band) {
      const lw1 = seg.p1.screen.w * 0.018, lw2 = seg.p2.screen.w * 0.018;
      for (let lane = 1; lane < LANES; lane++) {
        const lx1 = seg.p1.screen.x - seg.p1.screen.w + (2 * seg.p1.screen.w * lane) / LANES;
        const lx2 = seg.p2.screen.x - seg.p2.screen.w + (2 * seg.p2.screen.w * lane) / LANES;
        poly(lx1 - lw1, seg.p1.screen.y, lx1 + lw1, seg.p1.screen.y,
          lx2 + lw2, seg.p2.screen.y, lx2 - lw2, seg.p2.screen.y, pal.lane);
      }
    }
    if (seg.index === 15) {           // start/finish checker line
      const cells = 10;
      for (let i = 0; i < cells; i++) {
        const cx1 = seg.p1.screen.x - seg.p1.screen.w + (2 * seg.p1.screen.w * i) / cells;
        const cx2 = seg.p2.screen.x - seg.p2.screen.w + (2 * seg.p2.screen.w * i) / cells;
        const cw1 = (2 * seg.p1.screen.w) / cells, cw2 = (2 * seg.p2.screen.w) / cells;
        poly(cx1, seg.p1.screen.y, cx1 + cw1, seg.p1.screen.y,
          cx2 + cw2, seg.p2.screen.y, cx2, seg.p2.screen.y,
          i % 2 ? '#14101f' : '#f6efdd');
      }
    }
    if (seg.fog > 0.02) {
      ctx.globalAlpha = clamp(seg.fog, 0, 0.92);
      ctx.fillStyle = pal.fog;
      ctx.fillRect(0, seg.p2.screen.y, W, seg.p1.screen.y - seg.p2.screen.y);
      ctx.globalAlpha = 1;
    }
    maxY = seg.p1.screen.y;
  }
  for (let n = DRAW_DIST - 1; n >= 0; n--) {
    const seg = segments[(baseSeg.index + n) % segments.length];
    const scale = seg.p1.screen.scale;
    if (!scale || seg.p1.camera.z <= 0) continue;
    const destX = seg.p1.screen.x;
    const destY = seg.p1.screen.y;
    const unit = scale * W * 0.5;
    for (const spr of seg.sprites) {
      const sx = destX + unit * spr.offset * ROAD_W;
      const size = unit * 1280 * spr.scale;
      if (size < 3 || sx < -size * 2 || sx > W + size * 2) continue;
      if (spr.type === 'gantry') {
        drawGantry(destX, destY, seg.p1.screen.w, unit * 1050, time);
      } else if (spr.type === 'cornerSign') {
        const cn = circuitCorners.find(c => Math.max(2, c.startSeg - 3) === seg.index);
        if (cn && size > 26) drawCornerSign(sx, destY, unit * 1150 * spr.scale, cn.name, cn.dir);
      } else {
        drawSprite(spr.type, sx, destY, size, spr.seed, time);
      }
    }
    for (const ent of seg.cars) {
      const ex = destX + unit * ent.offset * ROAD_W;
      if (ent.kind === 'kart') {
        const kw = unit * 620;
        if (kw < 4 || ex < -kw || ex > W + kw) continue;
        drawKart(ent.kart, ex, destY, kw, time,
          n < 42 && kw < 300 && game.state !== 'menu');
      } else if (ent.kind === 'box') {
        const bs = unit * 520;
        if (bs > 4) drawItemBox(ex, destY, bs, ent.box.spin, time);
      } else if (ent.kind === 'banana') {
        const bs = unit * 460;
        if (bs > 4) drawBanana(ex, destY, bs);
      } else if (ent.kind === 'shell') {
        const bs = unit * 480;
        if (bs > 4) drawShell(ex, destY, bs, time);
      }
    }
  }
  const bounce = Math.sin(player.wobble * 3) * H * 0.004 *
    clamp(player.speed / MAX_SPEED, 0, 1);
  const px = W / 2 + player.steerVis * W * 0.012;
  const py = H * 0.985 + bounce;
  const pw = Math.min(W * 0.25, H * 0.42);
  drawKart(player, px, py, pw, time, false);
  if (player.boostT > 0) {
    ctx.strokeStyle = 'rgba(255,240,200,0.55)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + time * 2;
      const r0 = Math.min(W, H) * 0.42, r1 = r0 + 60 + Math.random() * 90;
      ctx.beginPath();
      ctx.moveTo(W / 2 + Math.cos(a) * r0, H / 2 + Math.sin(a) * r0 * 0.7);
      ctx.lineTo(W / 2 + Math.cos(a) * r1, H / 2 + Math.sin(a) * r1 * 0.7);
      ctx.stroke();
    }
  }
  ctx.restore();
  // Weather overlays: rain streaks, night headlight glow.
  const w = weather();
  if (w.id === 'hujan') {
    ctx.strokeStyle = 'rgba(200,225,245,0.5)';
    ctx.lineWidth = 2;
    const rnd = mulberry(Math.floor(time * 24) + 5);
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const rx = rnd() * W, ry = rnd() * H;
      ctx.moveTo(rx, ry); ctx.lineTo(rx - 6, ry + 22);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(70,95,120,0.16)';
    ctx.fillRect(0, 0, W, H);
  } else if (w.id === 'malam') {
    const hg = ctx.createRadialGradient(W / 2, H * 0.72, 10, W / 2, H * 0.72, W * 0.42);
    hg.addColorStop(0, 'rgba(255,230,170,0.20)');
    hg.addColorStop(1, 'rgba(255,230,170,0)');
    ctx.fillStyle = hg;
    ctx.fillRect(0, 0, W, H);
  }
  return pal;
}

/* ------------------------------------------------------------ HUD */
function drawMinimap(x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(18,10,40,0.66)';
  rr(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,120,0.55)'; ctx.lineWidth = 2;
  rr(x, y, w, h, 14); ctx.stroke();
  const pad = 14;
  // Stretch each axis to fill the box (layouts are often elongated).
  let maxPx = 0.01, maxPy = 0.01;
  for (const p of minimapPts) { maxPx = Math.max(maxPx, p[0]); maxPy = Math.max(maxPy, p[1]); }
  const px = i => x + pad + (minimapPts[i][0] / maxPx) * (w - pad * 2);
  const py = i => y + pad + (minimapPts[i][1] / maxPy) * (h - pad * 2 - 16);
  ctx.strokeStyle = 'rgba(255,243,221,0.9)';
  ctx.lineWidth = Math.max(4, w * 0.035);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i < minimapPts.length; i++) {
    if (i === 0) ctx.moveTo(px(i), py(i)); else ctx.lineTo(px(i), py(i));
  }
  ctx.closePath(); ctx.stroke();
  // Named-corner ticks around the outline.
  ctx.fillStyle = '#ffd23e';
  for (const cn of circuitCorners) {
    const i = Math.floor((cn.startSeg / segments.length) * minimapPts.length) % minimapPts.length;
    ctx.beginPath(); ctx.arc(px(i), py(i), 3.5, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(px(0) - 5, py(0) - 2, 10, 4);
  for (const k of karts) {
    const i = Math.floor((kartZ(k) / trackLength) * minimapPts.length) % minimapPts.length;
    ctx.fillStyle = k.body;
    ctx.strokeStyle = k.isPlayer ? '#ffffff' : 'rgba(20,10,40,0.8)';
    ctx.lineWidth = k.isPlayer ? 3 : 1.5;
    ctx.beginPath();
    ctx.arc(px(i), py(i), k.isPlayer ? 8 : 5.5, 0, 6.29);
    ctx.fill(); ctx.stroke();
  }
  text('🗺 ' + circuit().name + ' ' + weather().icon,
    x + w / 2, y + h - 12, 12, '#ffe9a8');
  ctx.restore();
}
function drawHUD(time) {
  const S = STR[game.lang];
  const u = Math.min(W * 0.78, H * 1.25);
  ctx.fillStyle = 'rgba(18,10,40,0.66)';
  rr(14, 14, u * 0.34, u * 0.17, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,120,0.55)'; ctx.lineWidth = 2;
  rr(14, 14, u * 0.34, u * 0.17, 16); ctx.stroke();
  outlinedText(S.pos + ' ' + game.playerPos + '/' + KART_COUNT, 14 + u * 0.17,
    14 + u * 0.052, u * 0.062, game.playerPos <= 3 ? '#ffd23e' : '#ffffff');
  outlinedText('🏁 ' + S.lap + ' ' + player.lap + '/' + TOTAL_LAPS, 14 + u * 0.17,
    14 + u * 0.125, u * 0.05, '#7dffcb');
  for (let i = 0; i < TOTAL_LAPS; i++) {
    ctx.fillStyle = i < player.lap ? '#ffd23e' : 'rgba(255,255,255,0.3)';
    ctx.beginPath();
    ctx.arc(14 + u * 0.17 + (i - 1) * u * 0.045, 14 + u * 0.158, u * 0.011, 0, 6.29);
    ctx.fill();
  }
  // Top-right: timer, best lap, corner score.
  ctx.fillStyle = 'rgba(18,10,40,0.66)';
  rr(W - 14 - u * 0.3, 14, u * 0.3, u * 0.165, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,120,0.55)';
  rr(W - 14 - u * 0.3, 14, u * 0.3, u * 0.165, 16); ctx.stroke();
  text('⏱ ' + fmtTime(game.time), W - 14 - u * 0.15, 14 + u * 0.04, u * 0.042, '#ffffff');
  text(S.best + ' ' + fmtTime(game.bestLap), W - 14 - u * 0.15, 14 + u * 0.09,
    u * 0.034, '#ffe9a8');
  text('⚑ ' + S.cornerScore + ' ' + game.cornerScore, W - 14 - u * 0.15,
    14 + u * 0.135, u * 0.032, '#ffd23e');
  const mw = u * 0.185, mh = u * 0.185;
  drawMinimap(14, H - mh - u * 0.06, mw, mh);
  // Standings strip (all 12), sized to clear the minimap below it.
  const order = standings();
  const stripRowH = Math.min(u * 0.021,
    (H - mh - u * 0.09 - (22 + u * 0.17)) / KART_COUNT);
  ctx.fillStyle = 'rgba(18,10,40,0.55)';
  rr(14, 22 + u * 0.17, u * 0.2, stripRowH * KART_COUNT + 10, 12); ctx.fill();
  order.forEach((k, i) => {
    const yy = 22 + u * 0.17 + 8 + i * stripRowH + stripRowH / 2;
    ctx.fillStyle = k.body;
    ctx.beginPath(); ctx.arc(30, yy, u * 0.0085, 0, 6.29); ctx.fill();
    text((i + 1) + ' ' + k.name, 44, yy, stripRowH * 0.82,
      k.isPlayer ? '#ffd23e' : 'rgba(255,243,221,0.92)', 'left', k.isPlayer ? 900 : 700);
  });
  // Speedometer + item slot.
  const kmh = Math.round(clamp(player.speed / MAX_SPEED, 0, 1.4) * 168);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = u * 0.012;
  ctx.beginPath(); ctx.arc(W - u * 0.15, H - u * 0.13, u * 0.085, Math.PI * 0.85, Math.PI * 2.05); ctx.stroke();
  ctx.strokeStyle = player.boostT > 0 ? '#ff7847' : '#ffd23e';
  ctx.beginPath();
  ctx.arc(W - u * 0.15, H - u * 0.13, u * 0.085, Math.PI * 0.85,
    Math.PI * 0.85 + Math.PI * 1.2 * clamp(player.speed / (MAX_SPEED * 1.35), 0, 1));
  ctx.stroke();
  outlinedText(kmh + '', W - u * 0.15, H - u * 0.145, u * 0.062,
    player.boostT > 0 ? '#ffb347' : '#ffffff');
  text('km/h', W - u * 0.15, H - u * 0.095, u * 0.028, '#ffe9a8');
  const slot = u * 0.13, sx = W - slot - 18, sy = H - slot - u * 0.29;
  ctx.fillStyle = player.item ? 'rgba(120,70,10,0.8)' : 'rgba(18,10,40,0.6)';
  rr(sx, sy, slot, slot, 16); ctx.fill();
  ctx.strokeStyle = player.item ? '#ffd23e' : 'rgba(255,210,120,0.45)';
  ctx.lineWidth = player.item ? 4 : 2;
  rr(sx, sy, slot, slot, 16); ctx.stroke();
  if (player.item) {
    const pulse = 1 + Math.sin(time * 6) * 0.06;
    text(itemIcon(player.item), sx + slot / 2, sy + slot * 0.42, slot * 0.52 * pulse, '#fff');
    text(S.items[player.item], sx + slot / 2, sy + slot * 0.82, slot * 0.112, '#ffe9a8');
    text(S.itemHint, W - 18, sy + slot + 14, 13, 'rgba(255,243,221,0.9)', 'right');
  } else {
    text('?', sx + slot / 2, sy + slot * 0.5, slot * 0.55, 'rgba(255,243,221,0.4)');
  }
  if (player.drifting || player.driftCharge > 0) {
    const bw = u * 0.3, bx = W / 2 - bw / 2, by = H * 0.465;
    ctx.fillStyle = 'rgba(18,10,40,0.65)';
    rr(bx, by, bw, 16, 8); ctx.fill();
    const tierCol = player.driftCharge >= 1.45 ? '#ffd23e'
      : player.driftCharge >= 0.7 ? '#37c8ff' : '#cfe8ff';
    ctx.fillStyle = tierCol;
    rr(bx + 3, by + 3, (bw - 6) * clamp(player.driftCharge / 1.45, 0, 1), 10, 5); ctx.fill();
    text('DRIFT TURBO 🌶', bx + bw * 0.24, by - 14, 15, tierCol);
  }
  // Corner approach + grade banners (the twist, on screen).
  if (game.cornerBannerT > 0) {
    ctx.globalAlpha = clamp(game.cornerBannerT, 0, 1);
    outlinedText(game.cornerBanner, W / 2, H * 0.2, Math.min(38, u * 0.044), '#ffd23e');
    ctx.globalAlpha = 1;
  }
  if (game.gradeBannerT > 0) {
    const scaleIn = 1 + Math.max(0, game.gradeBannerT - 1.9) * 0.6;
    ctx.globalAlpha = clamp(game.gradeBannerT * 1.6, 0, 1);
    outlinedText('⚑ ' + game.gradeBanner, W / 2, H * 0.27,
      Math.min(44, u * 0.05) * scaleIn, game.gradeColor);
    ctx.globalAlpha = 1;
  }
  if (game.bannerT > 0) {
    const scaleIn = 1 + Math.max(0, game.bannerT - 1.9) * 0.5;
    ctx.globalAlpha = clamp(game.bannerT * 1.6, 0, 1);
    outlinedText(game.banner, W / 2, H * 0.355, Math.min(48, u * 0.054) * scaleIn, '#ffffff');
    ctx.globalAlpha = 1;
  }
  if (player.wrongWay) {
    outlinedText('⚠ ' + S.wrongWay, W / 2, H * 0.42, u * 0.06,
      Math.sin(time * 10) > 0 ? '#ff5f45' : '#ffffff');
  }
  if (game.paused) {
    ctx.fillStyle = 'rgba(14,8,34,0.62)';
    ctx.fillRect(0, 0, W, H);
    outlinedText('❚❚ ' + S.paused, W / 2, H / 2, Math.min(38, u * 0.045), '#ffd23e');
  }
}
function drawCountdown(time) {
  const S = STR[game.lang];
  const n = Math.ceil(game.countdownT);
  const lit = n >= 3 ? 1 : n === 2 ? 2 : n === 1 ? 3 : 0;
  const u = Math.min(W * 0.78, H * 1.25);
  ctx.fillStyle = 'rgba(18,10,40,0.8)';
  rr(W / 2 - u * 0.16, H * 0.14, u * 0.32, u * 0.11, 18); ctx.fill();
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < lit ? '#ff3b30' : 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.arc(W / 2 + (i - 1) * u * 0.09, H * 0.14 + u * 0.055, u * 0.032, 0, 6.29);
    ctx.fill();
  }
  if (n >= 1) {
    const frac = game.countdownT - Math.floor(game.countdownT);
    const scale = 1 + (1 - frac) * 0.25;
    outlinedText(String(n), W / 2, H * 0.42, u * 0.2 * scale, '#ffd23e');
    outlinedText(S.ready, W / 2, H * 0.42 + u * 0.13, u * 0.04, '#ffffff');
  }
}

/* ------------------------------------------------------------ menus */
const uiRects = { buttons: [], cards: [] };
function drawButton(x, y, w, h, label, action, primary, time) {
  const pulse = primary ? 1 + Math.sin(time * 4) * 0.015 : 1;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2); ctx.scale(pulse, pulse);
  ctx.translate(-x - w / 2, -y - h / 2);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  if (primary) { grad.addColorStop(0, '#ff9a3d'); grad.addColorStop(1, '#e63b2b'); }
  else { grad.addColorStop(0, 'rgba(46,32,84,0.92)'); grad.addColorStop(1, 'rgba(28,18,58,0.92)'); }
  ctx.fillStyle = grad;
  rr(x, y, w, h, h / 2); ctx.fill();
  ctx.strokeStyle = primary ? '#fff3dd' : 'rgba(255,210,120,0.7)';
  ctx.lineWidth = primary ? 3.5 : 2;
  rr(x, y, w, h, h / 2); ctx.stroke();
  outlinedText(label, x + w / 2, y + h / 2 + 1, Math.min(h * 0.42, w / (label.length * 0.62)),
    '#ffffff');
  ctx.restore();
  uiRects.buttons.push({ x, y, w, h, action });
}
function drawCircuitCard(circ, x, y, w, h, selected, detailed) {
  const S = STR[game.lang];
  ctx.fillStyle = selected ? 'rgba(120,70,10,0.88)' : 'rgba(18,10,40,0.78)';
  rr(x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = selected ? '#ffd23e' : 'rgba(255,210,120,0.45)';
  ctx.lineWidth = selected ? 3.5 : 1.5;
  rr(x, y, w, h, 10); ctx.stroke();
  // Mini track outline (real generated layout).
  if (circ.outline) {
    const ow = detailed ? w * 0.34 : w * 0.3, oh = h * 0.62;
    const ox = x + 6, oy = y + h * 0.3;
    ctx.strokeStyle = 'rgba(255,243,221,0.92)';
    ctx.lineWidth = 2.4; ctx.lineJoin = 'round';
    ctx.beginPath();
    circ.outline.forEach((p, i) => {
      const px2 = ox + p[0] * ow, py2 = oy + p[1] * oh;
      if (i === 0) ctx.moveTo(px2, py2); else ctx.lineTo(px2, py2);
    });
    ctx.closePath(); ctx.stroke();
  }
  const tx = x + w * (detailed ? 0.4 : 0.36);
  const cardTitle = (circ.index + 1) + '. ' + circ.name;
  text(cardTitle, tx, y + h * 0.24,
    fitSize(cardTitle, w * 0.6, Math.min(h * 0.3, w * 0.105)),
    selected ? '#ffd23e' : '#ffffff', 'left');
  text(circ.weather.icon + ' ' + S.weathers[WEATHERS.indexOf(circ.weather)] +
    ' · ⚑' + circ.corners, tx, y + h * 0.58, Math.min(h * 0.26, w * 0.09),
    '#ffe9a8', 'left', 700);
  // Medal dots: 6 per circuit.
  for (let m = 0; m < 6; m++) {
    ctx.fillStyle = medalStore.has(circ.index, MEDAL_KINDS[m])
      ? '#ffd23e' : 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.arc(tx + 6 + m * Math.min(15, w * 0.07), y + h * 0.84,
      Math.min(5, h * 0.09), 0, 6.29);
    ctx.fill();
  }
  uiRects.cards.push({ x, y, w, h, action: 'circuit:' + circ.index });
}
function drawCircuitGrid(x, y, w, h, detailed) {
  const cols = 5, rows = 4, gap = 8;
  const cw = (w - gap * (cols - 1)) / cols;
  const ch = (h - gap * (rows - 1)) / rows;
  CIRCUITS.forEach((circ, i) => {
    drawCircuitCard(circ, x + (i % cols) * (cw + gap),
      y + Math.floor(i / cols) * (ch + gap), cw, ch,
      i === game.circuitIdx, detailed);
  });
}
function drawChips(cy, u) {
  const chips = STR[game.lang].chips;
  const size = Math.min(u * 0.03, W * 0.024);
  ctx.font = '900 ' + size + 'px "Trebuchet MS",sans-serif';
  const widths = chips.map(c => ctx.measureText(c).width + u * 0.04);
  const totalW = widths.reduce((a, b) => a + b, 0) + (chips.length - 1) * 8;
  const scale = Math.min(1, (W * 0.97) / totalW);
  let cx = W / 2 - (totalW * scale) / 2;
  const cols = ['#e63b5f', '#1668c9', '#149a5c', '#d92b2b', '#7b2fd6', '#c9860a', '#0f8a7d', '#b03a7a'];
  chips.forEach((chip, i) => {
    const wdt = widths[i] * scale;
    ctx.fillStyle = cols[i % cols.length];
    rr(cx, cy, wdt, u * 0.05, u * 0.025); ctx.fill();
    ctx.strokeStyle = 'rgba(255,243,221,0.85)'; ctx.lineWidth = 1.8;
    rr(cx, cy, wdt, u * 0.05, u * 0.025); ctx.stroke();
    text(chip, cx + wdt / 2, cy + u * 0.026, size * scale, '#ffffff');
    cx += wdt + 8 * scale;
  });
}
function drawCover(time) {
  renderRoad(time);
  const S = STR[game.lang];
  const u = Math.min(W * 0.78, H * 1.25);
  uiRects.buttons = []; uiRects.cards = [];
  const vg = ctx.createLinearGradient(0, 0, 0, H);
  vg.addColorStop(0, 'rgba(16,8,40,0.82)');
  vg.addColorStop(0.45, 'rgba(16,8,40,0.55)');
  vg.addColorStop(1, 'rgba(16,8,40,0.72)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
  outlinedText('🏆 BALAP NUSA GRAND CUP 🏆', W / 2, H * 0.075,
    Math.min(u * 0.105, W * 0.072), '#ffd23e');
  outlinedText('⚑ ' + S.twist, W / 2, H * 0.155,
    Math.min(u * 0.04, W * 0.032), '#7dffcb');
  drawChips(H * 0.195, u);
  text(ROSTER.map(d => d.name).join(' · '), W / 2, H * 0.285,
    Math.min(u * 0.026, W * 0.019), 'rgba(255,243,221,0.95)');
  // The 20-circuit grid is the cover: every cup round, readable.
  drawCircuitGrid(W * 0.025, H * 0.325, W * 0.95, H * 0.44, false);
  const bh = Math.min(u * 0.085, H * 0.11);
  const by = H - bh - H * 0.045;
  const bw1 = Math.min(W * 0.42, u * 0.52);
  drawButton(W / 2 - bw1 / 2, by, bw1, bh, '▶ ' + S.startCup, 'cup', true, time);
  const bw2 = Math.min(W * 0.2, u * 0.26);
  drawButton(W * 0.025, by, bw2, bh, '🗺 ' + S.circuits, 'circuits', false, time);
  drawButton(W * 0.975 - bw2, by, bw2, bh, '🏎 ' + S.drivers, 'drivers', false, time);
  text('🏅 ' + S.medals + ' ' + medalStore.count() + '/120 · 🌶 Sambal Turbo · 🥥 Perisai Kelapa · 🍌 Kulit Pisang · 💣 Meriam Kelapa',
    W / 2, H - H * 0.02, Math.min(u * 0.026, W * 0.02), '#ffe9a8');
}
function drawCircuitsScreen(time) {
  renderRoad(time);
  const S = STR[game.lang];
  const u = Math.min(W * 0.78, H * 1.25);
  uiRects.buttons = []; uiRects.cards = [];
  ctx.fillStyle = 'rgba(14,8,34,0.78)';
  ctx.fillRect(0, 0, W, H);
  outlinedText('🗺 ' + S.pickCircuit, W / 2, H * 0.07,
    Math.min(u * 0.055, W * 0.042), '#ffd23e');
  drawCircuitGrid(W * 0.025, H * 0.125, W * 0.95, H * 0.56, true);
  const circ = circuit();
  text(circ.name + ' · ' + circ.place + ' · ' + circ.weather.icon + ' ' +
    S.weathers[WEATHERS.indexOf(circ.weather)] + ' · 🏅 ' +
    medalStore.forCircuit(circ.index) + '/6',
    W / 2, H * 0.725, Math.min(u * 0.034, W * 0.026), '#ffffff');
  if (circ.cornerNames) {
    const cornerLine = '⚑ ' + circ.cornerNames.join(' · ');
    text(cornerLine, W / 2, H * 0.775,
      fitSize(cornerLine, W * 0.96, Math.min(u * 0.026, W * 0.019)), '#7dffcb');
  }
  const bh = Math.min(u * 0.085, H * 0.11);
  const by = H - bh - H * 0.05;
  const bw1 = Math.min(W * 0.4, u * 0.5);
  drawButton(W / 2 - bw1 / 2, by, bw1, bh, '▶ ' + S.raceHere, 'single', true, time);
  drawButton(W * 0.025, by, Math.min(W * 0.18, u * 0.24), bh, S.back, 'cover', false, time);
  drawButton(W * 0.975 - Math.min(W * 0.18, u * 0.24), by,
    Math.min(W * 0.18, u * 0.24), bh, '🏎 ' + S.drivers, 'drivers', false, time);
}
function drawDriversScreen(time) {
  renderRoad(time);
  const S = STR[game.lang];
  const u = Math.min(W * 0.78, H * 1.25);
  uiRects.buttons = []; uiRects.cards = [];
  ctx.fillStyle = 'rgba(14,8,34,0.8)';
  ctx.fillRect(0, 0, W, H);
  outlinedText('🏎 ' + S.pickDriver + ' — 16', W / 2, H * 0.07,
    Math.min(u * 0.055, W * 0.042), '#ffd23e');
  const cols = 4, rows = 4, gap = 8;
  const gx = W * 0.025, gy = H * 0.125, gw = W * 0.95, gh = H * 0.62;
  const cw = (gw - gap * (cols - 1)) / cols;
  const ch = (gh - gap * (rows - 1)) / rows;
  ROSTER.forEach((d, i) => {
    const x = gx + (i % cols) * (cw + gap);
    const y = gy + Math.floor(i / cols) * (ch + gap);
    const selected = i === game.driverIdx;
    ctx.fillStyle = selected ? 'rgba(120,70,10,0.9)' : 'rgba(18,10,40,0.8)';
    rr(x, y, cw, ch, 10); ctx.fill();
    ctx.strokeStyle = selected ? '#ffd23e' : 'rgba(255,210,120,0.45)';
    ctx.lineWidth = selected ? 3.5 : 1.5;
    rr(x, y, cw, ch, 10); ctx.stroke();
    drawKart({ name: '', island: '', body: d.body, helmet: d.helmet, isPlayer: true,
      speed: 0, wobble: time * 2 + i, spinT: 0, driftVis: 0, steerVis: 0,
      boostT: 0, shieldT: 0, item: null, drifting: false, driftCharge: 0, sparkTier: 0 },
      x + cw * 0.17, y + ch * 0.88, cw * 0.3, time, false);
    const driverTitle = d.name + ' · ' + d.island;
    text(driverTitle, x + cw * 0.36, y + ch * 0.22,
      fitSize(driverTitle, cw * 0.6, Math.min(ch * 0.3, cw * 0.105)),
      selected ? '#ffd23e' : '#ffffff', 'left');
    const stats = [[S.spd, d.spd], [S.hnd, d.hnd], [S.drf, d.drf]];
    stats.forEach(([label, val], si) => {
      const sy = y + ch * (0.48 + si * 0.18);
      text(label, x + cw * 0.36, sy, ch * 0.2, '#ffe9a8', 'left', 700);
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      rr(x + cw * 0.52, sy - ch * 0.07, cw * 0.42, ch * 0.13, 4); ctx.fill();
      ctx.fillStyle = ['#ff7847', '#37c8ff', '#7dffcb'][si];
      rr(x + cw * 0.52, sy - ch * 0.07, cw * 0.42 * val / 10, ch * 0.13, 4); ctx.fill();
    });
    uiRects.cards.push({ x, y, w: cw, h: ch, action: 'driver:' + i });
  });
  const bh = Math.min(u * 0.085, H * 0.11);
  const by = H - bh - H * 0.05;
  const bw1 = Math.min(W * 0.42, u * 0.52);
  drawButton(W / 2 - bw1 / 2, by, bw1, bh, '▶ ' + S.startCup, 'cup', true, time);
  drawButton(W * 0.025, by, Math.min(W * 0.18, u * 0.24), bh, S.back, 'cover', false, time);
  drawButton(W * 0.975 - Math.min(W * 0.18, u * 0.24), by,
    Math.min(W * 0.18, u * 0.24), bh, '🗺 ' + S.circuits, 'circuits', false, time);
}
function drawMenu(time) {
  if (game.screen === 'circuits') drawCircuitsScreen(time);
  else if (game.screen === 'drivers') drawDriversScreen(time);
  else drawCover(time);
}

/* ------------------------------------------------------------ finish */
function drawFinish(time) {
  renderRoad(time);
  const S = STR[game.lang];
  const u = Math.min(W * 0.78, H * 1.25);
  uiRects.buttons = []; uiRects.cards = [];
  ctx.fillStyle = 'rgba(14,8,34,0.62)';
  ctx.fillRect(0, 0, W, H);
  const cols = ['#ffd23e', '#ff5fa2', '#7dffcb', '#37c8ff', '#ff7847'];
  for (let i = 0; i < 70; i++) {
    const fx = ((i * 173) % 1000) / 1000 * W;
    const fy = ((time * (60 + (i % 5) * 22) + i * 97) % (H + 40)) - 20;
    ctx.save();
    ctx.translate(fx, fy); ctx.rotate(time * 3 + i);
    ctx.fillStyle = cols[i % 5];
    ctx.fillRect(-5, -3, 10, 6);
    ctx.restore();
  }
  const cupDone = game.cup && game.cup.round >= CIRCUITS.length - 1;
  outlinedText(cupDone ? '🏆 ' + S.cupFinal
    : '🏁 ' + S.finished + '  ' + S.pos + ' ' + game.playerPos + '/' + KART_COUNT +
      ' · ' + circuit().name,
    W / 2, H * 0.06, Math.min(u * 0.058, W * 0.042), '#ffd23e');
  const order = standings();
  // Podium (race top 3, or cup top 3 on the final round).
  const podiumData = cupDone
    ? cupStandings().slice(0, 3).map(c => ROSTER.find(d => d.name === c.name))
    : order.slice(0, 3).map(k => k.def);
  const baseY = H * 0.365;
  const podium = [
    { slot: 1, x: W * 0.5 - u * 0.19, h: u * 0.068 },
    { slot: 0, x: W * 0.5, h: u * 0.092 },
    { slot: 2, x: W * 0.5 + u * 0.19, h: u * 0.048 },
  ];
  for (const p of podium) {
    const def = podiumData[p.slot];
    if (!def) continue;
    ctx.fillStyle = p.slot === 0 ? '#c9a24d' : p.slot === 1 ? '#9aa3b8' : '#b0722f';
    rr(p.x - u * 0.085, baseY - p.h, u * 0.17, p.h, 8); ctx.fill();
    outlinedText(String(p.slot + 1), p.x, baseY - p.h / 2, u * 0.055, '#ffffff');
    drawKart({ name: def.name, island: def.island, body: def.body, helmet: def.helmet,
      isPlayer: def === ROSTER[game.driverIdx], speed: 0, wobble: time * 2 + p.slot,
      spinT: 0, driftVis: 0, steerVis: 0, boostT: 0, shieldT: 0, item: null,
      drifting: false, driftCharge: 0, sparkTier: 0 },
      p.x, baseY - p.h, u * 0.092, time, false);
    text(def.name, p.x, baseY - p.h - u * 0.105, u * 0.026,
      def === ROSTER[game.driverIdx] ? '#ffd23e' : '#ffffff');
  }
  if (game.newMedals && game.newMedals.length) {
    text('🏅 ' + game.newMedals.map(k =>
      S.medalNames[MEDAL_KINDS.indexOf(k)]).join(' · ') +
      '  (' + medalStore.count() + '/120)',
      W * 0.03, H * 0.118, Math.min(u * 0.028, W * 0.022), '#ffd23e', 'left');
  }
  // Left: race results (12). Right: cup standings (16) when in a cup.
  // Row height fits the taller table above the button.
  const tableY = H * 0.395;
  const maxRows = game.cup ? ROSTER.length : KART_COUNT;
  const rowH = Math.min(u * 0.0235, (H * 0.865 - tableY - u * 0.055) / maxRows);
  const drawTable = (x, w, title, rows) => {
    ctx.fillStyle = 'rgba(18,10,40,0.85)';
    rr(x, tableY, w, rowH * rows.length + u * 0.055, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(255,210,120,0.55)'; ctx.lineWidth = 2;
    rr(x, tableY, w, rowH * rows.length + u * 0.055, 12); ctx.stroke();
    text(title, x + w / 2, tableY + u * 0.026, u * 0.026, '#ffd23e');
    rows.forEach((r, i) => {
      const yy = tableY + u * 0.055 + i * rowH + rowH / 2;
      ctx.fillStyle = r.body;
      ctx.beginPath(); ctx.arc(x + 20, yy, u * 0.009, 0, 6.29); ctx.fill();
      text((i + 1) + '. ' + r.name, x + 36, yy, rowH * 0.8,
        r.isPlayer ? '#ffd23e' : '#fff3dd', 'left', r.isPlayer ? 900 : 700);
      text(r.right, x + w - 14, yy, rowH * 0.8, '#ffe9a8', 'right');
    });
  };
  const leftW = game.cup ? W * 0.42 : W * 0.5;
  drawTable(W * 0.03, leftW, S.podium + ' · ' + circuit().name,
    order.map(k => ({
      name: k.name + ' (' + k.island + ')', body: k.body, isPlayer: k.isPlayer,
      right: (game.cup ? '+' + (CUP_POINTS[order.indexOf(k)] || 0) + ' ' : '') +
        (k.finishTime ? fmtTime(k.finishTime) : '—'),
    })));
  if (game.cup) {
    drawTable(W * 0.55, W * 0.42,
      '🏆 ' + S.cupTable + ' · ' + S.round(game.cup.round + 1, ''),
      cupStandings().map(c => ({
        name: c.name + ' (' + c.island + ')', body: c.body, isPlayer: c.isPlayer,
        right: c.pts + ' ' + S.pts + (c.wins ? ' · 🏆' + c.wins : ''),
      })));
  } else {
    text(S.total + ' ' + fmtTime(player.finishTime) + ' · ' + S.bestLap + ' ' +
      fmtTime(game.bestLap) + ' · ⚑ ' + game.cornerScore,
      W * 0.75, tableY + u * 0.08, u * 0.03, '#7dffcb');
  }
  const bh = Math.min(u * 0.08, H * 0.105);
  const bw = Math.min(W * 0.38, u * 0.48);
  drawButton(W / 2 - bw / 2, H - bh - H * 0.025, bw, bh,
    game.cup && !cupDone ? S.nextRound : '↻ ' + S.again, 'primary', true, time);
}
function handleTap(x, y) {
  const inside = r => r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  if (game.state === 'menu') {
    for (const c of uiRects.cards) {
      if (!inside(c)) continue;
      if (c.action.startsWith('circuit:')) {
        game.circuitIdx = Number(c.action.split(':')[1]);
        resetRace();
        AudioSys.pickup();
        if (game.screen === 'cover') game.screen = 'circuits';
      } else if (c.action.startsWith('driver:')) {
        game.driverIdx = Number(c.action.split(':')[1]);
        resetRace();
        AudioSys.pickup();
      }
      return;
    }
    for (const b of uiRects.buttons) {
      if (!inside(b)) continue;
      if (b.action === 'cup') startCup();
      else if (b.action === 'single') startSingle(game.circuitIdx);
      else game.screen = b.action;
      return;
    }
  } else if (game.state === 'finished') {
    for (const b of uiRects.buttons) if (inside(b)) { primaryAction(); return; }
  }
}

/* ------------------------------------------------------------ shot poses */
function poseShot(shot) {
  game.shot = shot;
  if (shot === 'cover') {
    game.cup = null; game.circuitIdx = 2; game.screen = 'cover';
    resetRace();
    game.state = 'menu'; game.menuT = 4.2;
    player.offset = 0;
    return;
  }
  if (shot === 'circuits') {
    game.cup = null; game.circuitIdx = 0; game.screen = 'circuits';
    resetRace();
    game.state = 'menu'; game.menuT = 4.2;
    player.offset = 0;
    return;
  }
  if (shot === 'race') {
    // Cup round 3 at Pantai Senja, mid-corner, grade just banked.
    const points = {}, wins = {};
    ROSTER.forEach((d, i) => { points[d.name] = (16 - i) * 7; wins[d.name] = i < 2 ? 1 : 0; });
    game.cup = { round: 2, points, wins, awarded: false };
    game.circuitIdx = 2;
    resetRace();
    game.state = 'race';
    const cn = circuitCorners[2] || circuitCorners[0];
    player.dist = trackLength + (cn.endSeg + 6) * SEG_LEN;
    player.offset = 0.3;
    player.speed = MAX_SPEED * 1.18;
    player.lap = 2;
    player.item = 'cannon';
    player.boostT = 1.6; player.boostPower = 1.34;
    player.drifting = true; player.driftCharge = 1.8; player.sparkTier = 2;
    player.driftVis = 0.5; player.steerVis = 0.8;
    game.time = 31.4; game.bestLap = 19.87;
    game.playerPos = 3; game.lastPos = 3;
    game.cornerScore = 260; game.sGrades = 1;
    game.gradeBanner = STR.en.gradeMsg('S', cn.name) + ' +100';
    game.gradeColor = '#ffd23e'; game.gradeBannerT = 2.2;
    const nc = circuitCorners[3] || cn;
    game.cornerBanner = '⚑ ' + nc.name + ' ' + (nc.dir > 0 ? '↱' : '↰');
    game.cornerBannerT = 2.4;
    showBanner(STR.en.sTurbo, 1.6);
    const gaps = [22, 11, -8, -15, -23, -31, -40, -49, -58, -67, -76];
    karts.forEach((k, i) => {
      if (k.isPlayer) return;
      const gi = Math.min(i, gaps.length - 1);
      k.dist = player.dist + gaps[gi] * SEG_LEN;
      k.offset = [-0.5, 0.45, 0.62, 0.55, -0.6, 0.2, -0.35, 0.5, -0.45, 0.15, -0.2][gi];
      k.speed = MAX_SPEED * 0.92;
      k.lap = 2;
      if (gi === 1) k.item = 'shield';
      if (gi === 3) { k.boostT = 1.2; k.boostPower = 1.3; }
    });
    bananas.push({ dist: player.dist + SEG_LEN * 16, offset: -0.35,
      owner: karts[0], life: 30, armT: 0 });
    shells.push({ dist: player.dist + SEG_LEN * 10, offset: 0.42,
      speed: MAX_SPEED * 1.4, owner: player, target: karts[1], life: 4 });
    return;
  }
  if (shot === 'finish') {
    const points = {}, wins = {};
    ROSTER.forEach((d, i) => {
      points[d.name] = [132, 121, 118, 104, 97, 88, 81, 74, 66, 59, 52, 45, 38, 31, 24, 17][i];
      wins[d.name] = [3, 2, 2, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0][i];
    });
    game.cup = { round: 6, points, wins, awarded: true };
    game.circuitIdx = 6;
    resetRace();
    game.state = 'finished';
    game.finishT = 1.2;
    game.time = 58.42; game.bestLap = 18.97;
    game.playerPos = 2;
    game.cornerScore = 420; game.sGrades = 2;
    game.newMedals = ['podium', 'sgrade'];
    const order = [karts[0], player, ...karts.slice(1, 11)];
    order.forEach((k, i) => {
      k.dist = TOTAL_LAPS * trackLength + (12 - i) * SEG_LEN * 3;
      k.offset = (i % 2 ? 0.4 : -0.4);
      k.speed = MAX_SPEED * 0.4;
      k.lap = TOTAL_LAPS;
      k.finished = true;
      k.finishOrder = i + 1;
      k.finishTime = 56.1 + i * 1.9;
    });
    player.finishTime = 58.42;
    player.boostT = 0;
  }
}

/* ------------------------------------------------------------ main loop */
let lastTs = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  const dt = clamp((ts - lastTs) / 1000, 0, 0.05) || 0.016;
  lastTs = ts;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (game.shot) {
    const t = 12.34;
    if (game.shot === 'cover' || game.shot === 'circuits') drawMenu(t);
    else if (game.shot === 'finish') drawFinish(t);
    else { renderRoad(t); drawHUD(t); }
    return;
  }
  update(dt);
  const t = game.menuT;
  if (game.state === 'menu') drawMenu(t);
  else if (game.state === 'countdown') { renderRoad(t); drawHUD(t); drawCountdown(t); }
  else if (game.state === 'finished') drawFinish(t);
  else { renderRoad(t); drawHUD(t); }
}
function init() {
  cv = document.getElementById('cv');
  ctx = cv.getContext('2d');
  // Pre-generate every circuit once: outlines + corner names for the menu
  // grid, and a built-in proof all 20 layouts generate cleanly.
  for (const circ of CIRCUITS) {
    buildTrack(circ);
    circ.outline = minimapPts.slice();
    circ.cornerNames = circuitCorners.map(c => c.name);
  }
  game.circuitIdx = 0;
  resetRace();
  resize();
  window.addEventListener('resize', resize);
  bindInput(cv);
  const params = new URLSearchParams(window.location.search || '');
  const shot = params.get('shot');
  if (shot && ['cover', 'circuits', 'race', 'finish'].includes(shot)) poseShot(shot);
  requestAnimationFrame(frame);
}
window.__balap = {
  game, keys, standings, startCountdown, startCup, startSingle, update,
  resetRace, useItem, CIRCUITS, ROSTER, WEATHERS, TOTAL_CORNERS,
  medalStore, cupStandings, awardCupPoints, nextCupRound,
  player: () => player,
  karts: () => karts,
  segments: () => segments,
  trackLength: () => trackLength,
  itemBoxes: () => itemBoxes,
  corners: () => circuitCorners,
};
init();
