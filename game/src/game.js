'use strict';
/* BALAP NUSA — Kart Racer of the Archipelago.
   A complete pseudo-3D kart racer in one file, Canvas 2D + WebAudio, no assets, no network.
   One sunset loop through Indonesia: a lantern-lit night market (pasar malam), terraced rice
   fields, and a beach at golden hour. 8 karts on the grid, 3 laps, item boxes, drift-charged
   turbo, chili boost, coconut shield, banana peels, a coconut cannon, slipstream, a live
   zone-coloured track map, a lap counter, positions, best-lap timing, live EN/ID race
   commentary, festoon lights and fireworks, a finish line you can cross first — and a
   trophy podium with the full results table.
   Controls: arrows / WASD drive, SHIFT drift, SPACE use item, P pause, R restart, M mute, L language.
   Touch buttons appear on phones. ?shot=cover|race|beach|finish stages deterministic screenshots. */
const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
const W = 1280, H = 480;
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot') || '';
if (SHOT) document.body.classList.add('shot');
function fit(){ const s = Math.min(innerWidth / W, innerHeight / H);
  cv.style.width = (W * s) + 'px'; cv.style.height = (H * s) + 'px'; }
addEventListener('resize', fit); fit();

/* ---------- tiny utils ---------- */
const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
const lerp = (a,b,t)=>a+(b-a)*t;
const overlap = (x1,w1,x2,w2,p=1)=>{ const h1=w1*p/2,h2=w2*p/2; return !(x1+h1<x2-h2||x1-h1>x2+h2); };
let seed = 1234567;
const rnd = ()=>{ seed = (seed*1103515245 + 12345) & 0x7fffffff; return seed/0x7fffffff; };
const TAU = Math.PI*2;
function hexRgb(h){ return [parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]; }
function mix(c1,c2,t){ const a=hexRgb(c1),b=hexRgb(c2);
  return `rgb(${a.map((v,i)=>Math.round(lerp(v,b[i],t))).join(',')})`; }
function rr(x,y,w,h,r){ ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r);
  ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }
function text(str,x,y,size,fill,align='center',weight=900,stroke=null,lw=0){
  ctx.font = `${weight} ${size}px "Trebuchet MS","Segoe UI",system-ui,sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (stroke){ ctx.lineWidth = lw||Math.max(3,size/7); ctx.strokeStyle = stroke; ctx.lineJoin='round';
    ctx.strokeText(str,x,y); }
  ctx.fillStyle = fill; ctx.fillText(str,x,y); }

/* ---------- language ---------- */
let LANG = 'en';
const STR = {
  en:{ lap:'LAP', pos:'POS', speed:'km/h', start:'PRESS ENTER OR TAP TO RACE', sub:'KART RACER OF THE ARCHIPELAGO',
    controls:'ARROWS / WASD drive · SHIFT drift · SPACE item · P pause',
    market:'PASAR MALAM · NIGHT MARKET', rice:'SAWAH · RICE TERRACES', beach:'PANTAI SENJA · SUNSET BEACH',
    finalLap:'FINAL LAP!', lapDone:'LAP DONE', go:'GO!', finish:'FINISH!', you:'YOU', results:'RACE RESULTS',
    again:'PRESS R TO RACE AGAIN', paused:'PAUSED', resume:'P to resume · R restart',
    itemChili:'SAMBAL TURBO!', itemCoco:'COCONUT SHIELD!', itemBanana:'BANANA PEEL!', itemCannon:'COCONUT CANNON!',
    drift:'DRIFT!', turbo:'TURBO!', spin:'SPUN OUT!', shieldHit:'SHIELD BLOCKED IT!', slip:'SLIPSTREAM!', rocket:'ROCKET START!', ready:'TURBO READY!', itemHint:'GET A ? BOX', chips:'8 KARTS ON THE GRID  ·  3 LAPS  ·  ITEM BOXES  ·  DRIFT TURBO  ·  FINISH FIRST', itemNames:{chili:'SAMBAL TURBO',coco:'COCO SHIELD',banana:'BANANA',cannon:'COCO CANNON'},
    tagline:'8 karts · 3 laps · one sunset loop through the islands', best:'BEST LAP', map:'TRACK MAP', podium:'PODIUM',
    cPass:(n,p)=>`▲ P${p} — past ${n}!`, cPassed:(n,p)=>`▼ ${n} slips past — P${p}`, cSpin:n=>`${n} spun out!`,
    cBanana:n=>`${n} dropped a banana peel!`, cZone:z=>`Into ${z}`, cFinal:'Final lap — send it!', cItem:n=>`You fire the ${n}` },
  id:{ lap:'PUTARAN', pos:'POSISI', speed:'km/jam', start:'TEKAN ENTER ATAU KETUK UNTUK BALAPAN', sub:'BALAP KART NUSANTARA',
    controls:'PANAH / WASD jalan · SHIFT drift · SPASI item · P jeda',
    market:'PASAR MALAM', rice:'SAWAH TERASERING', beach:'PANTAI SENJA',
    finalLap:'PUTARAN TERAKHIR!', lapDone:'PUTARAN SELESAI', go:'JALAN!', finish:'FINIS!', you:'KAMU', results:'HASIL BALAPAN',
    again:'TEKAN R UNTUK BALAPAN LAGI', paused:'JEDA', resume:'P lanjut · R ulang',
    itemChili:'TURBO SAMBAL!', itemCoco:'PERISAI KELAPA!', itemBanana:'KULIT PISANG!', itemCannon:'MERIAM KELAPA!',
    drift:'DRIFT!', turbo:'TURBO!', spin:'KEPELINTIR!', shieldHit:'PERISAI MENAHANNYA!', slip:'SLIPSTREAM!', rocket:'START ROKET!', ready:'TURBO SIAP!', itemHint:'AMBIL KOTAK ?', chips:'8 KART DI GRID  ·  3 PUTARAN  ·  KOTAK ITEM  ·  DRIFT TURBO  ·  FINIS PERTAMA', itemNames:{chili:'TURBO SAMBAL',coco:'PERISAI KELAPA',banana:'PISANG',cannon:'MERIAM KELAPA'},
    tagline:'8 kart · 3 putaran · satu lingkaran senja keliling pulau', best:'PUTARAN TERBAIK', map:'PETA TREK', podium:'PODIUM',
    cPass:(n,p)=>`▲ P${p} — lewati ${n}!`, cPassed:(n,p)=>`▼ ${n} menyalip — P${p}`, cSpin:n=>`${n} kepelintir!`,
    cBanana:n=>`${n} menjatuhkan kulit pisang!`, cZone:z=>`Masuk ${z}`, cFinal:'Putaran terakhir — gas pol!', cItem:n=>`Kamu pakai ${n}` }
};
const S = k => STR[LANG][k] || k;

/* ---------- track ---------- */
const SEG = 200, RUMBLE = 3, ROAD_W = 2100, LANES = 3;
const CAM_H = 1180, CAM_DEPTH = 0.84, DRAW_DIST = 72, FOG_D = 5;
const CENTRIFUGAL = 0.31, MAX_SPEED = SEG*62, TOTAL_LAPS = 3;
const ZONES = {
  market:{ skyTop:'#1b0f3d', skyMid:'#6d1e5e', skyLow:'#ff7a3c', groundA:'#2e1a47', groundB:'#271540',
    roadA:'#4a3a63', roadB:'#44355c', rumbleA:'#ffd23c', rumbleB:'#e63946', lane:'#ffe9b0' },
  rice:{ skyTop:'#274b73', skyMid:'#c65d3b', skyLow:'#ffb347', groundA:'#3f9e4d', groundB:'#359146',
    roadA:'#5b4a42', roadB:'#54443d', rumbleA:'#fff3d6', rumbleB:'#2e8b57', lane:'#fff7dd' },
  beach:{ skyTop:'#3a1c71', skyMid:'#d76d77', skyLow:'#ffaf7b', groundA:'#f2c879', groundB:'#eab96a',
    roadA:'#6b4a5a', roadB:'#634453', rumbleA:'#ffffff', rumbleB:'#ff5964', lane:'#ffe9ec' }
};
let segments = [], trackLength = 0, zoneStarts = [];
function lastY(){ return segments.length ? segments[segments.length-1].p2.y : 0; }
function addSegment(curve, y, zone){
  const n = segments.length;
  segments.push({ index:n, curve, zone, sprites:[], boxes:null, bananas:[],
    p1:{x:0,y:lastY(),z:n*SEG}, p2:{x:0,y,z:(n+1)*SEG},
    color: Math.floor(n/RUMBLE)%2, fog:0, clip:0, looped:false,
    s1:{x:0,y:0,w:0,scale:0}, s2:{x:0,y:0,w:0,scale:0} });
}
function addRoad(enter, hold, leave, curve, hill, zone){
  const startY = lastY(), endY = startY + hill*SEG, total = enter+hold+leave;
  for (let n=0;n<enter;n++) addSegment(curve*n/enter, lerp(startY,endY,n/total), zone);
  for (let n=0;n<hold;n++) addSegment(curve, lerp(startY,endY,(enter+n)/total), zone);
  for (let n=0;n<leave;n++) addSegment(curve*(1-n/leave), lerp(startY,endY,(enter+hold+n)/total), zone);
}
const BILLBOARDS = ['SATE MADURA','ES TEH MANIS','BALAP NUSA','KOPI TUBRUK','NASI PADANG','ES KELAPA','BAKSO!','MIE GORENG'];
function buildTrack(){
  segments = []; seed = 987654;
  const M='market', R='rice', B='beach';
  zoneStarts = [{zone:M, at:0}];
  addRoad(25,25,25, 0, 0, M);            // start straight through the night market
  addRoad(30,30,30, 2, 6, M);            // lantern curve
  addRoad(25,25,25, -3, -4, M);
  addRoad(20,20,20, 0, 10, M);           // climb out of town
  zoneStarts.push({zone:R, at:segments.length});
  addRoad(35,35,35, 3, -8, R);           // sweeping terrace bend
  addRoad(25,25,25, -2, 4, R);
  addRoad(30,30,30, 4, -12, R);          // fast downhill esses
  addRoad(20,20,20, -4, 6, R);
  zoneStarts.push({zone:B, at:segments.length});
  addRoad(30,30,30, 2, -6, B);           // down to the sand
  addRoad(35,35,35, -3, 0, B);           // beachfront sweeper
  addRoad(25,25,25, 5, 8, B);            // headland hairpin climb
  addRoad(25,25,25, -2, -14, B);         // sunset drop
  zoneStarts.push({zone:M, at:segments.length});
  addRoad(30,30,30, 3, 4, M);            // back into the lights
  addRoad(25,25,25, -2, 0, M);
  addRoad(20,20,20, 0, 0, M);            // run to the line
  // flatten the loop seam
  const dy = lastY()/segments.length;
  segments.forEach((s,i)=>{ s.p1.y -= dy*i; s.p2.y -= dy*(i+1); });
  trackLength = segments.length*SEG;
  // roadside dressing + item-box rows
  const boxRows = [40, 150, 265, 380, 500, 610, 725, 845, 960, 1085];
  segments.forEach((s,i)=>{
    const r = rnd();
    if (i % 2 === 0){
      const side = (i/2)%2 ? 1 : -1, off = 1.7 + rnd()*1.6;
      if (s.zone==='market') s.sprites.push({type: r<0.55?'stall':(r<0.8?'lamp':'billboard'), offset:side*off, v:rnd()});
      else if (s.zone==='rice') s.sprites.push({type: r<0.4?'palm':(r<0.65?'scarecrow':(r<0.85?'tree':'billboard')), offset:side*off, v:rnd()});
      else s.sprites.push({type: r<0.55?'palm':(r<0.75?'umbrella':(r<0.9?'boat':'billboard')), offset:side*off, v:rnd()});
      if (rnd() < 0.4) s.sprites.push({type: s.zone==='market'?'lamp':'palm', offset:-side*(1.6+rnd()), v:rnd()});
    }
    if (boxRows.some(b => Math.abs(i-b) < 1)) s.boxes = [-0.62,-0.31,0,0.31,0.62].map(x=>({x, taken:0}));
  });
  segments[2].sprites.push({type:'gantry', offset:0, v:0});
  zoneStarts.slice(1).forEach(z=> segments[z.at+2].sprites.push({type:'arch', offset:0, v:0, zone:z.zone}));
}
function findSegment(z){ return segments[Math.floor(z/SEG) % segments.length]; }
function wrapZ(z){ z %= trackLength; return z < 0 ? z + trackLength : z; }
function zoneAt(segIdx){
  let cur = 'market';
  for (const z of zoneStarts) if (segIdx >= z.at) cur = z.zone;
  return cur;
}
/* minimap outline: integrate heading from the curves */
let mapPts = [], mapBox = null;
function buildMap(){
  let x=0,y=0,head=0; mapPts=[];
  for (const s of segments){ head += s.curve*0.017; x += Math.sin(head); y -= Math.cos(head); mapPts.push([x,y]); }
  for (let pass=0;pass<3;pass++) // smooth the integrated outline so it reads as one loop
    mapPts = mapPts.map((p,i)=>{ const a=mapPts[(i-2+mapPts.length)%mapPts.length], b=mapPts[(i+2)%mapPts.length];
      return [(a[0]+p[0]*2+b[0])/4, (a[1]+p[1]*2+b[1])/4]; });
  const xs = mapPts.map(p=>p[0]), ys = mapPts.map(p=>p[1]);
  mapBox = {x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys)};
}

/* ---------- racers ---------- */
const RIVAL_DEFS = [
  {name:'SARI',  kart:'#ff5964', suit:'#ffe74c', skin:'#c68642'},
  {name:'BIMO',  kart:'#3861ff', suit:'#ffffff', skin:'#8d5524'},
  {name:'PUTRI', kart:'#ff9f1c', suit:'#6a0572', skin:'#e0ac69'},
  {name:'DIMAS', kart:'#2ec4b6', suit:'#011627', skin:'#a0662c'},
  {name:'AYU',   kart:'#9b5de5', suit:'#f1fa8c', skin:'#c68642'},
  {name:'RAKA',  kart:'#00b4d8', suit:'#ff5964', skin:'#8d5524'},
  {name:'NADIA', kart:'#f15bb5', suit:'#00f5d4', skin:'#e0ac69'}
];
let racers = [], player = null;
function makeRacers(){
  racers = [];
  player = { isPlayer:true, name:S('you'), kart:'#e63946', suit:'#ffffff', skin:'#c68642',
    z:0, x:0.35, speed:0, lap:1, progress:0, item:null, roulette:0, boost:0, shield:0,
    spin:0, drift:0, driftCharge:0, driftReady:false, steerVis:0, finished:false, finishTime:0, rank:8, offroad:false, slip:0, lastRank:8, rankFlash:0, rankFlashT:0, lapStart:0, bestLap:0 };
  racers.push(player);
  RIVAL_DEFS.forEach((d,i)=>{
    const row = Math.floor(i/2), col = i%2;
    racers.push({ ...d, isPlayer:false, z: SEG*(6+row*4), x: col?0.42:-0.42,
      speed:0, lap:1, progress:0, skill: 0.915 + i*0.012, lane: col?0.42:-0.42,
      wobble: rnd()*TAU, spin:0, boost:0, finished:false, finishTime:0, rank:i+1, bananaTimer: 14+i*7 });
  });
  player.z = SEG*2; player.x = -0.35;
  racers.forEach(r=> r.progress = r.z);
}

/* ---------- game state ---------- */
let state = 'title';           // title | countdown | race | finish | paused
let stateT = 0, raceTime = 0, banner = '', bannerT = 0, msg = '', msgT = 0;
let particles = [], shake = 0, skyScroll = 0, hillScroll = 0, curZone = 'market', zoneBlend = 0;
let countdownN = 3, finishedCount = 0, results = [], rocketWindow = false;
let commentary = '', commentaryT = 0;
function showBanner(t, dur=2.2){ banner = t; bannerT = dur; }
function showMsg(t, dur=1.6){ msg = t; msgT = dur; }
function comment(t){ commentary = t; commentaryT = 3.6; }   // live race ticker under the clock
function resetRace(){
  buildTrack(); buildMap(); makeRacers();
  raceTime = 0; finishedCount = 0; results = []; particles = [];
  curZone = 'market'; banner=''; msg=''; commentary=''; commentaryT=0;
}

/* ---------- input ---------- */
const keys = {};
addEventListener('keydown', e=>{
  if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key)) e.preventDefault();
  keys[e.key.toLowerCase()] = true;
  audioInit();
  if (state==='title' && (e.key==='Enter' || e.key===' ')) startCountdown();
  else if (state==='finish' && (e.key.toLowerCase()==='r' || e.key==='Enter')){ resetRace(); state='title'; }
  else if (e.key.toLowerCase()==='p' || e.key==='Escape'){
    if (state==='race') state='paused'; else if (state==='paused') state='race'; }
  else if (e.key.toLowerCase()==='r' && (state==='race'||state==='paused')){ resetRace(); startCountdown(); }
  else if (e.key.toLowerCase()==='m') toggleMute();
  else if (e.key.toLowerCase()==='l') toggleLang();
  if (e.key===' ' && state==='race') useItem();
});
addEventListener('keyup', e=> keys[e.key.toLowerCase()] = false);
const touch = {left:false,right:false,gas:false,brake:false,drift:false};
function bindBtn(id, prop, tap){
  const el = document.getElementById(id);
  const on = e=>{ e.preventDefault(); audioInit(); if (prop) touch[prop]=true; if (tap) tap(); };
  const off = e=>{ e.preventDefault(); if (prop) touch[prop]=false; };
  el.addEventListener('touchstart', on, {passive:false}); el.addEventListener('touchend', off);
  el.addEventListener('mousedown', on); el.addEventListener('mouseup', off); el.addEventListener('mouseleave', off);
}
bindBtn('btnL','left'); bindBtn('btnR','right'); bindBtn('btnGas','gas');
bindBtn('btnBrake','brake'); bindBtn('btnDrift','drift');
bindBtn('btnItem', null, ()=>{ if (state==='race') useItem(); });
cv.addEventListener('pointerdown', ()=>{ audioInit();
  if (state==='title') startCountdown();
  else if (state==='finish'){ resetRace(); state='title'; } });
function toggleLang(){ LANG = LANG==='en' ? 'id' : 'en'; if (player) player.name = S('you'); }
document.getElementById('langBtn').addEventListener('click', e=>{ e.stopPropagation(); toggleLang(); });
document.getElementById('sndBtn').addEventListener('click', e=>{ e.stopPropagation(); audioInit(); toggleMute(); });
const input = {
  get left(){ return keys['arrowleft']||keys['a']||touch.left; },
  get right(){ return keys['arrowright']||keys['d']||touch.right; },
  get gas(){ return keys['arrowup']||keys['w']||touch.gas; },
  get brake(){ return keys['arrowdown']||keys['s']||touch.brake; },
  get drift(){ return keys['shift']||touch.drift; }
};

/* ---------- audio (all generated) ---------- */
let AC=null, master=null, engineOsc=null, engineGain=null, muted=false, musicTimer=0, noteI=0;
function audioInit(){
  if (AC || SHOT) return;
  try {
    AC = new (window.AudioContext||window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = muted?0:0.5; master.connect(AC.destination);
    engineOsc = AC.createOscillator(); engineOsc.type='sawtooth'; engineOsc.frequency.value=60;
    const filt = AC.createBiquadFilter(); filt.type='lowpass'; filt.frequency.value=700;
    engineGain = AC.createGain(); engineGain.gain.value=0;
    engineOsc.connect(filt); filt.connect(engineGain); engineGain.connect(master); engineOsc.start();
  } catch(e){ AC=null; }
}
function toggleMute(){ muted=!muted; if (master) master.gain.value = muted?0:0.5;
  document.getElementById('sndBtn').innerHTML = muted?'&#128263;':'&#128266;'; }
function beep(freq, dur=0.15, type='square', vol=0.18, slide=0){
  if (!AC || muted) return;
  const o=AC.createOscillator(), g=AC.createGain(), t=AC.currentTime;
  o.type=type; o.frequency.setValueAtTime(freq,t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30,freq+slide), t+dur);
  g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.001,t+dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t+dur+0.02);
}
const sfx = {
  pickup:()=>{ beep(880,.09,'square',.14); setTimeout(()=>beep(1320,.12,'square',.14),70); },
  item:()=>{ [660,880,1100].forEach((f,i)=>setTimeout(()=>beep(f,.1,'triangle',.2),i*60)); },
  boost:()=>beep(300,.5,'sawtooth',.16,900),
  spin:()=>beep(700,.45,'square',.16,-550),
  bump:()=>beep(120,.15,'square',.2,-60),
  count:go=>beep(go?1046:440, go?.5:.18,'square',.2),
  lap:()=>{ beep(784,.12,'triangle',.2); setTimeout(()=>beep(1046,.2,'triangle',.2),110); },
  finish:()=>{ [523,659,784,1046,1318].forEach((f,i)=>setTimeout(()=>beep(f,.28,'triangle',.22),i*130)); }
};
const PENTA = [262,294,330,392,440,523,587,659];
function musicStep(dt){
  if (!AC || muted || state==='paused') return;
  musicTimer -= dt;
  if (musicTimer <= 0){
    musicTimer = 0.24;
    const seq = [0,2,4,2, 5,4,2,1, 0,2,4,7, 5,4,2,-1];
    const n = seq[noteI++ % seq.length];
    if (n >= 0) beep(PENTA[n], .22, 'triangle', state==='race'?0.07:0.1);
    if (noteI % 4 === 0) beep(131, .3, 'sine', 0.12);
  }
}

/* ---------- race logic ---------- */
function startCountdown(){ state='countdown'; stateT=0; countdownN=3; rocketWindow=false; sfx.count(false); }
const ITEMS = ['chili','coco','banana','cannon'];
function giveItem(r){
  // racers further back get stronger items — classic kart rubber-banding
  const pool = r.rank >= 6 ? ['chili','chili','cannon','coco'] :
               r.rank >= 4 ? ['chili','coco','banana','cannon'] : ['banana','coco','chili','banana'];
  return pool[Math.floor(Math.random()*pool.length)];
}
function useItem(){
  const p = player;
  if (!p.item || p.roulette > 0 || p.spin > 0) return;
  const it = p.item; p.item = null;
  comment(S('cItem')(S('itemNames')[it]));
  if (it==='chili'){ p.boost = 2.6; showMsg(S('itemChili')); sfx.boost(); }
  else if (it==='coco'){ p.shield = 9; showMsg(S('itemCoco')); sfx.item(); }
  else if (it==='banana'){
    const seg = findSegment(wrapZ(p.z - SEG*3));
    seg.bananas.push({x:p.x, owner:p, at:raceTime}); showMsg(S('itemBanana')); sfx.item();
  } else if (it==='cannon'){
    showMsg(S('itemCannon')); sfx.boost();
    let best=null, bestD=1e12;
    for (const r of racers){ if (r.isPlayer) continue;
      const d = r.progress - p.progress;
      if (d > 0 && d < SEG*60 && d < bestD){ best=r; bestD=d; } }
    if (best) setTimeout(()=>{ if (best.spin<=0){ best.spin=1.4; comment(S('cSpin')(best.name)); } }, 350);
  }
}
function spinOut(r){
  if (r.isPlayer && r.shield > 0){ r.shield = 0; showMsg(S('shieldHit')); sfx.item(); return; }
  r.spin = 1.5; r.speed *= 0.25;
  if (!r.isPlayer) comment(S('cSpin')(r.name));
  if (r.isPlayer){ // a spin-out kills any charged drift/slipstream — no free turbo after it
    r.drift = 0; r.driftCharge = 0; r.driftReady = false; r.slip = 0;
    showMsg(S('spin')); sfx.spin(); shake = 0.5; }
}
function updatePlayer(dt){
  const p = player, seg = findSegment(wrapZ(p.z));
  const speedPct = p.speed/MAX_SPEED;
  const dx = dt*2.1*speedPct;
  const startPos = p.z;
  let steer = 0;
  if (p.spin > 0){ p.spin -= dt; p.speed = Math.max(0, p.speed - MAX_SPEED*dt*0.8); }
  else {
    if (input.left) steer -= 1;
    if (input.right) steer += 1;
    const drifting = input.drift && steer !== 0 && speedPct > 0.42;
    if (drifting){
      if (!p.drift) p.drift = steer;
      p.driftCharge = Math.min(2.2, p.driftCharge + dt);
      if (!p.driftReady && p.driftCharge > 0.55){ // one clear cue the moment the turbo is banked
        p.driftReady = true; showMsg(S('ready'), 0.9); beep(1180, .12, 'triangle', .18); }
      p.x += steer*dx*1.55;
      spawnSmoke(p); spawnSpark(p); if (Math.random()<0.6) spawnSpark(p);
    } else {
      if (p.drift){
        if (p.driftCharge > 0.55){ p.boost = Math.max(p.boost, 0.7 + p.driftCharge*0.8);
          showMsg(S('turbo')); sfx.boost(); }
        p.drift = 0; p.driftCharge = 0; p.driftReady = false;
      }
      p.x += steer*dx;
    }
    p.steerVis = lerp(p.steerVis, steer, Math.min(1, dt*10));
    // hard corners scrub speed unless you drift them
    if (!p.drift && Math.abs(seg.curve) > 2.6 && p.speed > MAX_SPEED*0.78)
      p.speed -= MAX_SPEED*dt*0.16*(Math.abs(seg.curve)-2.6);
    p.x -= dx*speedPct*seg.curve*CENTRIFUGAL*(p.drift?0.45:1);
    if (p.boost > 0){ p.boost -= dt; p.speed += MAX_SPEED*dt*0.85; spawnFlame(p); }
    else if (input.gas) p.speed += MAX_SPEED*dt*(p.drift?0.30:0.46);
    else p.speed -= MAX_SPEED*dt*0.22;
    if (input.brake) p.speed -= MAX_SPEED*dt*0.95;
  }
  p.offroad = Math.abs(p.x) > 1.02;
  if (p.offroad && p.speed > MAX_SPEED*0.34){
    p.speed -= MAX_SPEED*dt*0.85; shake = Math.max(shake, 0.12);
    if (Math.random()<0.5) spawnDirt(p);
  }
  p.x = clamp(p.x, -2.3, 2.3);
  const cap = MAX_SPEED*(p.boost>0 ? 1.32 : 1);
  p.speed = clamp(p.speed, 0, cap);
  p.z += p.speed*dt;
  if (p.shield > 0) p.shield -= dt;
  if (p.roulette > 0){ p.roulette -= dt; if (p.roulette<=0){ p.roulette=0; p.item = giveItem(p); sfx.item(); } }
  // slipstream: tuck in behind a rival, charge, slingshot past
  let drafting = false;
  if (p.spin<=0 && p.boost<=0) for (const r of racers){
    if (r.isPlayer) continue;
    const dz = r.progress - p.progress;
    if (dz > SEG*3 && dz < SEG*15 && Math.abs(r.x-p.x) < 0.34){ drafting = true; break; }
  }
  if (drafting){ p.slip += dt; spawnWind(p);
    if (p.slip > 1.1){ p.slip = 0; p.boost = Math.max(p.boost, 1.15); showMsg(S('slip')); sfx.boost(); } }
  else p.slip = Math.max(0, p.slip - dt*2);
  checkPickups(p, startPos);
  checkBananas(p);
  collideRivals(p);
  advanceLap(p);
}
function advanceLap(r){
  let crossedLap = 0;
  while (r.z >= trackLength){
    r.z -= trackLength; r.lap++; crossedLap = r.lap - 1;
    if (r.lap > TOTAL_LAPS && !r.finished){
      r.finished = true; r.finishTime = raceTime; finishedCount++;
      if (r.isPlayer) finishRace();
    }
  }
  r.progress = (Math.min(r.lap, TOTAL_LAPS+1)-1)*trackLength + r.z;
  // celebrate every completed lap: confetti burst + banner with the live position
  if (crossedLap && r.isPlayer && state === 'race'){
    const lapTime = raceTime - r.lapStart; r.lapStart = raceTime;
    if (lapTime > 5 && (!r.bestLap || lapTime < r.bestLap)) r.bestLap = lapTime;
  }
  if (crossedLap && r.isPlayer && !r.finished && state === 'race'){
    updateRanks();
    if (r.lap === TOTAL_LAPS) comment(S('cFinal'));
    const head = r.lap === TOTAL_LAPS ? S('finalLap') : `${S('lapDone')} ${crossedLap}/${TOTAL_LAPS}`;
    showBanner(`${head} · ${S('pos')} ${r.rank}/8`, 2.4);
    spawnConfetti(80); sfx.lap();
  }
}
function checkPickups(p, startPos){
  if (p.item || p.roulette > 0) return;
  // scan every segment crossed this frame — at boost speed a frame can skip one
  const from = Math.floor(wrapZ(startPos)/SEG), span = Math.min(4, Math.floor((p.z-startPos)/SEG)+1);
  for (let k=0;k<=span;k++){
  const seg = segments[(from+k)%segments.length];
  if (!seg.boxes) continue;
  for (const b of seg.boxes){
    if (b.taken > 0) continue;
    if (overlap(p.x, 0.42, b.x, 0.34, 1)){
      b.taken = 6; p.roulette = 0.85; sfx.pickup(); spawnSparkle(p); return;
    }
  }
  }
}
function checkBananas(r){
  const seg = findSegment(wrapZ(r.z));
  for (let i=seg.bananas.length-1;i>=0;i--){
    const b = seg.bananas[i];
    if (b.owner === r && raceTime - (b.at||0) < 1) continue;
    if (overlap(r.x, 0.4, b.x, 0.3, 1)){ seg.bananas.splice(i,1); spinOut(r); return; }
  }
}
function collideRivals(p){
  for (const r of racers){
    if (r.isPlayer) continue;
    const dz = (r.progress - p.progress);
    if (Math.abs(dz) < SEG*0.85 && overlap(p.x, 0.44, r.x, 0.44, 0.85)){
      if (p.shield > 0 && r.spin <= 0){ r.spin = 1.3; r.speed *= 0.3; sfx.bump(); comment(S('cSpin')(r.name)); }
      else if (p.speed > r.speed){ p.speed = r.speed*0.92; shake = Math.max(shake,0.18); sfx.bump(); }
      p.x += (p.x < r.x ? -1 : 1)*0.012;
    }
  }
}
function updateRival(r, dt){
  const seg = findSegment(wrapZ(r.z));
  if (r.spin > 0){ r.spin -= dt; r.speed = Math.max(0, r.speed - MAX_SPEED*dt*0.8); }
  else {
    const gap = (player.progress - r.progress)/SEG;      // + when rival is behind
    let target = MAX_SPEED * r.skill * clamp(1 + gap*0.0009, 0.965, 1.05);
    target *= 1 - Math.min(0.26, Math.abs(seg.curve)*0.042);
    if (r.boost > 0){ r.boost -= dt; target = MAX_SPEED*1.18; }
    r.speed += clamp(target - r.speed, -MAX_SPEED*dt*0.7, MAX_SPEED*dt*0.34);
    r.wobble += dt*0.7;
    const wantLane = clamp(Math.sin(r.wobble)*0.55 + (seg.curve>2?-0.3:seg.curve<-2?0.3:0), -0.78, 0.78);
    r.x += clamp(wantLane - r.x, -dt*0.55, dt*0.55);
    r.bananaTimer -= dt;
    if (r.bananaTimer < 0){
      r.bananaTimer = 18 + Math.random()*22;
      if (r.progress > player.progress && r.progress - player.progress < SEG*55){
        findSegment(wrapZ(r.z - SEG*3)).bananas.push({x:r.x, owner:r, at:raceTime});
        comment(S('cBanana')(r.name));
      } else if (Math.random()<0.4) r.boost = 1.6;
    }
  }
  r.z += r.speed*dt;
  checkBananas(r);
  advanceLap(r);
}
function updateRanks(){
  const sorted = [...racers].sort((a,b)=>{
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1; if (b.finished) return 1;
    return b.progress - a.progress;
  });
  sorted.forEach((r,i)=>{ if (r.isPlayer && state==='race' && r.rank !== i+1){
      r.rankFlash = (i+1 < r.rank ? 1 : -1); r.rankFlashT = 1.4;
      if (raceTime > 3){ // name the kart just passed / that just slipped past
        if (i+1 < r.rank && sorted[i+1]) comment(S('cPass')(sorted[i+1].name, i+1));
        else if (i+1 > r.rank && sorted[i-1]) comment(S('cPassed')(sorted[i-1].name, i+1));
      } } r.rank = i+1; });
  return sorted;
}
function finishRace(){
  state = 'finish'; stateT = 0;
  results = updateRanks().map(r=>({name:r.name, kart:r.kart, isPlayer:r.isPlayer,
    time: r.finished ? r.finishTime : raceTime + (TOTAL_LAPS*trackLength - r.progress)/ (MAX_SPEED*0.8)}));
  showBanner(S('finish'), 3); sfx.finish(); spawnConfetti();
}
function fmtTime(t){ const m=Math.floor(t/60), s=t-m*60;
  return `${m}:${s<10?'0':''}${s.toFixed(1)}`; }

/* ---------- particles ---------- */
function spawnWind(p){ particles.push({type:'wind', x:W/2+(Math.random()<0.5?-1:1)*(150+Math.random()*90), y:H-190+Math.random()*150, vx:0, vy:520+Math.random()*260, life:0.32, r:2.5}); }
function spawnSpark(p){ const c=p.driftCharge>1.4?'#ff5964':p.driftCharge>0.55?'#ffb703':'#7ce7ff';
  particles.push({type:'dspark', col:c, x:W/2+(Math.random()-0.5)*210, y:H-26, vx:(Math.random()-0.5)*340-(p.drift||0)*160, vy:-40-Math.random()*110, life:0.4, r:2.6+Math.random()*2.6}); }
function spawnSmoke(p){ particles.push({type:'smoke', x:W/2+(Math.random()-0.5)*150, y:H-38, vx:(Math.random()-0.5)*60-(p.drift||0)*90, vy:-30-Math.random()*40, life:0.7, r:10+Math.random()*16}); }
function spawnDirt(p){ particles.push({type:'dirt', x:W/2+(Math.random()-0.5)*170, y:H-30, vx:(Math.random()-0.5)*220, vy:-90-Math.random()*120, life:0.55, r:3+Math.random()*5}); }
function spawnFlame(p){ particles.push({type:'flame', x:W/2+(Math.random()-0.5)*90, y:H-52, vx:(Math.random()-0.5)*40, vy:160+Math.random()*120, life:0.3, r:12+Math.random()*18}); }
function spawnSparkle(p){ for(let i=0;i<16;i++) particles.push({type:'spark', x:W/2+(Math.random()-0.5)*160, y:H-150-Math.random()*60, vx:(Math.random()-0.5)*160, vy:-40-Math.random()*120, life:0.8, r:3+Math.random()*4}); }
function spawnConfetti(n=160){ for(let i=0;i<n;i++) particles.push({type:'confetti', x:Math.random()*W, y:-20-Math.random()*220, vx:(Math.random()-0.5)*70, vy:90+Math.random()*150, life:3.4, r:4+Math.random()*6, rot:Math.random()*TAU, col:['#ff5964','#ffd23c','#2ec4b6','#ff9f1c','#9b5de5','#ffffff'][i%6]}); }
function spawnFirework(x, y){
  const col = ['#ffd23c','#ff5964','#2ec4b6','#f15bb5','#7ce7ff'][Math.floor(Math.random()*5)];
  for (let i=0;i<42;i++){ const a=i/42*TAU, sp=70+Math.random()*130;
    particles.push({type:'firework', col, x, y, vx:Math.cos(a)*sp, vy:Math.sin(a)*sp, life:1.1+Math.random()*0.5, r:2.6}); }
}
function updateParticles(dt){
  for (let i=particles.length-1;i>=0;i--){ const q=particles[i];
    q.life-=dt; q.x+=q.vx*dt; q.y+=q.vy*dt;
    if (q.type==='dirt'||q.type==='confetti') q.vy += (q.type==='dirt'?520:60)*dt;
    if (q.type==='firework'){ q.vy += 90*dt; q.vx *= (1-dt*1.4); }
    if (q.rot!==undefined) q.rot += dt*7;
    if (q.life<=0) particles.splice(i,1);
  }
}
function drawParticles(){
  for (const q of particles){
    const a = clamp(q.life*1.6,0,1);
    if (q.type==='smoke'){ ctx.fillStyle=`rgba(240,240,245,${0.35*a})`;
      ctx.beginPath(); ctx.arc(q.x,q.y,q.r*(1.6-q.life),0,TAU); ctx.fill(); }
    else if (q.type==='flame'){ const g=ctx.createRadialGradient(q.x,q.y,2,q.x,q.y,q.r);
      g.addColorStop(0,`rgba(255,240,170,${a})`); g.addColorStop(0.5,`rgba(255,140,0,${0.8*a})`);
      g.addColorStop(1,'rgba(255,40,0,0)'); ctx.fillStyle=g;
      ctx.beginPath(); ctx.arc(q.x,q.y,q.r,0,TAU); ctx.fill(); }
    else if (q.type==='confetti'){ ctx.save(); ctx.translate(q.x,q.y); ctx.rotate(q.rot);
      ctx.globalAlpha=a; ctx.fillStyle=q.col; ctx.fillRect(-q.r/2,-q.r/4,q.r,q.r/2); ctx.restore(); ctx.globalAlpha=1; }
    else if (q.type==='wind'){ ctx.strokeStyle=`rgba(255,255,255,${0.55*a})`; ctx.lineWidth=3;
      ctx.beginPath(); ctx.moveTo(q.x,q.y); ctx.lineTo(q.x,q.y+52); ctx.stroke(); }
    else if (q.type==='firework'){ ctx.globalAlpha=a; ctx.fillStyle=q.col;
      ctx.beginPath(); ctx.arc(q.x,q.y,q.r,0,TAU); ctx.fill(); ctx.globalAlpha=1; }
    else { ctx.fillStyle = q.type==='dspark' ? q.col : q.type==='spark' ? `rgba(255,220,90,${a})` : `rgba(150,105,60,${a})`;
      ctx.beginPath(); ctx.arc(q.x,q.y,q.r,0,TAU); ctx.fill(); }
  }
}

/* ---------- drawing: karts & sprites ---------- */
function drawKart(x, y, w, def, o={}){
  // rear three-quarter kart, origin at ground centre, w = overall width
  const h = w*0.78, tilt = o.tilt||0, bounce = o.bounce||0;
  ctx.save(); ctx.translate(x, y+bounce); ctx.rotate(tilt);
  // shadow
  ctx.fillStyle='rgba(0,0,0,0.32)'; ctx.beginPath(); ctx.ellipse(0,0,w*0.52,w*0.10,0,0,TAU); ctx.fill();
  const wheel = (wx,wy,ww,wh)=>{
    ctx.fillStyle='#15151c'; rr(wx-ww/2,wy-wh,ww,wh,ww*0.32); ctx.fill();
    ctx.fillStyle='#2c2c38'; rr(wx-ww/2+ww*0.14,wy-wh*0.86,ww*0.72,wh*0.72,ww*0.24); ctx.fill();
    ctx.fillStyle='#c8ccd8'; ctx.beginPath(); ctx.arc(wx,wy-wh*0.5,ww*0.20,0,TAU); ctx.fill();
    ctx.fillStyle='#7c8194'; ctx.beginPath(); ctx.arc(wx,wy-wh*0.5,ww*0.09,0,TAU); ctx.fill();
  };
  wheel(-w*0.40,-h*0.02,w*0.21,h*0.42); wheel(w*0.40,-h*0.02,w*0.21,h*0.42);   // rear tyres
  wheel(-w*0.44,-h*0.30,w*0.13,h*0.26); wheel(w*0.44,-h*0.30,w*0.13,h*0.26);   // front tyres
  // chassis + side pods
  ctx.fillStyle=def.kart;
  rr(-w*0.42,-h*0.40,w*0.84,h*0.30,w*0.10); ctx.fill();
  ctx.fillStyle='rgba(255,255,255,0.28)'; rr(-w*0.42,-h*0.40,w*0.84,h*0.10,w*0.05); ctx.fill();
  ctx.fillStyle='rgba(0,0,0,0.25)'; rr(-w*0.42,-h*0.17,w*0.84,h*0.07,w*0.03); ctx.fill();
  // nose cone peeking ahead
  ctx.fillStyle=def.kart; ctx.beginPath();
  ctx.moveTo(-w*0.16,-h*0.52); ctx.lineTo(w*0.16,-h*0.52); ctx.lineTo(w*0.07,-h*0.66); ctx.lineTo(-w*0.07,-h*0.66);
  ctx.closePath(); ctx.fill();
  // seat + driver torso
  ctx.fillStyle='#20202c'; rr(-w*0.20,-h*0.72,w*0.40,h*0.42,w*0.09); ctx.fill();
  ctx.fillStyle=def.suit; rr(-w*0.165,-h*0.78,w*0.33,h*0.36,w*0.10); ctx.fill();
  ctx.fillStyle=def.kart; rr(-w*0.165,-h*0.60,w*0.33,h*0.09,4); ctx.fill();      // racing stripe
  // arms to the wheel
  ctx.strokeStyle=def.suit; ctx.lineWidth=w*0.085; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(-w*0.15,-h*0.70); ctx.lineTo(-w*0.26,-h*0.56); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(w*0.15,-h*0.70); ctx.lineTo(w*0.26,-h*0.56); ctx.stroke();
  ctx.strokeStyle='#15151c'; ctx.lineWidth=w*0.045;
  ctx.beginPath(); ctx.arc(0,-h*0.60,w*0.17,Math.PI*1.08,Math.PI*1.92); ctx.stroke();
  // helmet
  const hy=-h*0.94, hr=w*0.20;
  ctx.fillStyle=def.kart; ctx.beginPath(); ctx.arc(0,hy,hr,Math.PI,0); ctx.fill();
  rr(-hr,hy-2,hr*2,hr*0.95,hr*0.4); ctx.fill();
  ctx.fillStyle='rgba(255,255,255,0.9)'; rr(-hr*0.34,hy-hr*1.02,hr*0.68,hr*0.5,hr*0.2); ctx.fill(); // stripe
  ctx.fillStyle='#101828'; rr(-hr*0.92,hy-hr*0.42,hr*1.84,hr*0.42,hr*0.2); ctx.fill();              // visor band (back)
  ctx.fillStyle='rgba(140,220,255,0.75)'; rr(-hr*0.7,hy-hr*0.36,hr*0.55,hr*0.16,hr*0.08); ctx.fill();
  // spoiler on struts
  ctx.fillStyle='#1b1b26';
  ctx.fillRect(-w*0.30,-h*0.62,w*0.05,h*0.24); ctx.fillRect(w*0.25,-h*0.62,w*0.05,h*0.24);
  ctx.fillStyle=def.kart; rr(-w*0.41,-h*0.72,w*0.82,h*0.11,w*0.04); ctx.fill();
  ctx.fillStyle='rgba(255,255,255,0.35)'; rr(-w*0.41,-h*0.72,w*0.82,h*0.04,w*0.02); ctx.fill();
  ctx.fillStyle='#1b1b26';
  rr(-w*0.455,-h*0.80,w*0.045,h*0.20,w*0.02); ctx.fill();
  rr(w*0.41,-h*0.80,w*0.045,h*0.20,w*0.02); ctx.fill();
  if (w > 90) text(o.label||'', 0, -h*0.645, w*0.085, '#ffffff');
  if (w > 120){ ctx.fillStyle='#ffffff'; ctx.beginPath(); ctx.arc(0,-h*0.30,w*0.085,0,TAU); ctx.fill();
    text(o.num||'13',0,-h*0.295,w*0.095,'#e63946'); }
  // exhausts
  ctx.fillStyle='#9aa0b4';
  ctx.beginPath(); ctx.arc(-w*0.17,-h*0.13,w*0.045,0,TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(w*0.17,-h*0.13,w*0.045,0,TAU); ctx.fill();
  ctx.fillStyle='#33384a';
  ctx.beginPath(); ctx.arc(-w*0.17,-h*0.13,w*0.026,0,TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(w*0.17,-h*0.13,w*0.026,0,TAU); ctx.fill();
  if (o.flame){
    for (const fx of [-w*0.17, w*0.17]){
      const fl = w*(0.16+Math.random()*0.14);
      const g=ctx.createLinearGradient(fx,-h*0.13,fx,-h*0.13+fl);
      g.addColorStop(0,'rgba(255,246,190,0.95)'); g.addColorStop(0.45,'rgba(255,150,0,0.9)');
      g.addColorStop(1,'rgba(255,45,0,0)');
      ctx.fillStyle=g; ctx.beginPath();
      ctx.moveTo(fx-w*0.05,-h*0.13); ctx.lineTo(fx+w*0.05,-h*0.13); ctx.lineTo(fx,-h*0.13+fl);
      ctx.closePath(); ctx.fill();
    }
  }
  if (o.shield){
    ctx.strokeStyle='rgba(120,240,255,0.85)'; ctx.lineWidth=Math.max(2,w*0.016);
    ctx.fillStyle='rgba(120,240,255,0.13)';
    ctx.beginPath(); ctx.ellipse(0,-h*0.48,w*0.56,h*0.56,0,0,TAU); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}
function drawPalm(x,y,w,v){
  const h=w*2.5, lean=(v-0.5)*w*0.7;
  ctx.strokeStyle='#7a4a26'; ctx.lineWidth=w*0.13; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(x,y); ctx.quadraticCurveTo(x+lean*0.3,y-h*0.6,x+lean,y-h); ctx.stroke();
  ctx.strokeStyle='#1e8a4c'; ctx.lineWidth=w*0.09;
  for (let i=0;i<7;i++){ const a=Math.PI*(0.08+i*0.14);
    ctx.beginPath(); ctx.moveTo(x+lean,y-h);
    ctx.quadraticCurveTo(x+lean+Math.cos(a)*w*0.85, y-h-Math.sin(a)*w*0.55,
                         x+lean+Math.cos(a)*w*1.25, y-h-Math.sin(a)*w*0.3+w*0.42); ctx.stroke(); }
  ctx.fillStyle='#5b8c2a';
  ctx.beginPath(); ctx.arc(x+lean-w*0.12,y-h+w*0.1,w*0.13,0,TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(x+lean+w*0.12,y-h+w*0.12,w*0.12,0,TAU); ctx.fill();
}
function drawStall(x,y,w,v){
  const cols=[['#e63946','#fff3d6'],['#ffb703','#fff3d6'],['#2ec4b6','#ffffff'],['#ff7a3c','#ffe9b0']][Math.floor(v*4)%4];
  ctx.fillStyle='rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(x,y,w*0.62,w*0.1,0,0,TAU); ctx.fill();
  ctx.fillStyle='#5a3a22'; ctx.fillRect(x-w*0.5,y-w*0.62,w,w*0.62);                       // counter hut
  ctx.fillStyle='#ffca7a'; ctx.fillRect(x-w*0.42,y-w*0.56,w*0.84,w*0.3);                  // warm interior
  ctx.fillStyle='#8a5a30'; ctx.fillRect(x-w*0.55,y-w*0.3,w*1.1,w*0.09);                   // counter top
  for (let i=0;i<5;i++){ ctx.fillStyle=['#ff5964','#ffd23c','#2ec4b6','#ff9f1c','#f15bb5'][i];
    ctx.beginPath(); ctx.arc(x-w*0.34+i*w*0.17, y-w*0.36, w*0.055, 0, TAU); ctx.fill(); } // goods
  for (let i=0;i<8;i++){ ctx.fillStyle=cols[i%2];                                        // striped awning
    const ax=x-w*0.68+i*w*0.17;
    ctx.beginPath();
    ctx.moveTo(ax,y-w*0.60); ctx.lineTo(ax+w*0.17,y-w*0.60);
    ctx.lineTo(ax+w*0.13,y-w*0.92); ctx.lineTo(ax+w*0.04,y-w*0.92);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(ax+w*0.085,y-w*0.60,w*0.085,0,Math.PI); ctx.fill(); }  // scalloped edge
  ctx.fillStyle='rgba(0,0,0,0.18)'; ctx.fillRect(x-w*0.68,y-w*0.66,w*1.36,w*0.06);
  ctx.strokeStyle='rgba(255,220,150,0.9)'; ctx.lineWidth=Math.max(1,w*0.014);            // string lights
  ctx.beginPath(); ctx.moveTo(x-w*0.66,y-w*0.6); ctx.quadraticCurveTo(x,y-w*0.42,x+w*0.66,y-w*0.6); ctx.stroke();
  for (let i=0;i<=6;i++){ const t=i/6, lx=lerp(x-w*0.66,x+w*0.66,t), ly=y-w*0.6+Math.sin(t*Math.PI)*w*0.13;
    ctx.fillStyle=['#ffd23c','#ff5964','#2ec4b6'][i%3];
    ctx.beginPath(); ctx.arc(lx,ly+w*0.05,w*0.04,0,TAU); ctx.fill(); }
}
function drawLamp(x,y,w){
  ctx.strokeStyle='#2a2140'; ctx.lineWidth=w*0.07; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x,y-w*2.1); ctx.stroke();
  const g=ctx.createRadialGradient(x,y-w*2.15,2,x,y-w*2.15,w*0.55);
  g.addColorStop(0,'rgba(255,230,160,0.95)'); g.addColorStop(0.25,'rgba(255,190,90,0.55)');
  g.addColorStop(1,'rgba(255,190,90,0)');
  ctx.fillStyle=g; ctx.beginPath(); ctx.arc(x,y-w*2.15,w*0.55,0,TAU); ctx.fill();
  ctx.fillStyle='#fff2c4'; ctx.beginPath(); ctx.arc(x,y-w*2.15,w*0.11,0,TAU); ctx.fill();
}
function drawBillboard(x,y,w,v){
  ctx.fillStyle='#3a2a1c'; ctx.fillRect(x-w*0.05,y-w*1.1,w*0.1,w*1.1);
  const cols=['#e63946','#ffb703','#2a9d8f','#6a0572','#ff7a3c'];
  ctx.fillStyle=cols[Math.floor(v*5)%5]; rr(x-w*0.85,y-w*1.95,w*1.7,w*0.9,w*0.08); ctx.fill();
  ctx.strokeStyle='#fff3d6'; ctx.lineWidth=w*0.045; rr(x-w*0.78,y-w*1.88,w*1.56,w*0.76,w*0.06); ctx.stroke();
  if (w>46) text(BILLBOARDS[Math.floor(v*BILLBOARDS.length)%BILLBOARDS.length], x, y-w*1.5, w*0.3, '#ffffff');
}
function drawTree(x,y,w,v){
  ctx.fillStyle='#5a3a22'; ctx.fillRect(x-w*0.07,y-w*0.9,w*0.14,w*0.9);
  const greens=['#1e7a3c','#27a04c','#35b85c'];
  for (let i=0;i<5;i++){ ctx.fillStyle=greens[i%3];
    ctx.beginPath(); ctx.arc(x+Math.sin(i*2.4+v*6)*w*0.42, y-w*(1.05+ (i%3)*0.34), w*(0.5-(i%3)*0.07),0,TAU); ctx.fill(); }
}
function drawScarecrow(x,y,w){
  ctx.strokeStyle='#6b4a26'; ctx.lineWidth=w*0.08; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x,y-w*1.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x-w*0.55,y-w*1.18); ctx.lineTo(x+w*0.55,y-w*1.28); ctx.stroke();
  ctx.fillStyle='#e63946'; rr(x-w*0.3,y-w*1.42,w*0.6,w*0.62,w*0.08); ctx.fill();         // shirt
  ctx.fillStyle='#f2c879'; ctx.beginPath(); ctx.arc(x,y-w*1.62,w*0.24,0,TAU); ctx.fill(); // head
  ctx.fillStyle='#d9a441'; ctx.beginPath(); ctx.ellipse(x,y-w*1.78,w*0.46,w*0.12,0,0,TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(x,y-w*1.8,w*0.24,Math.PI,0); ctx.fill();                       // caping hat
}
function drawUmbrella(x,y,w,v){
  ctx.strokeStyle='#e8e2d4'; ctx.lineWidth=w*0.06;
  ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x+w*0.12,y-w*1.25); ctx.stroke();
  const cols=[['#ff5964','#ffffff'],['#00b4d8','#ffffff'],['#ffb703','#e63946']][Math.floor(v*3)%3];
  for (let i=0;i<6;i++){ ctx.fillStyle=cols[i%2]; ctx.beginPath();
    ctx.moveTo(x+w*0.12,y-w*1.55);
    ctx.arc(x+w*0.12,y-w*1.22,w*0.95,Math.PI+i*Math.PI/6,Math.PI+(i+1)*Math.PI/6); ctx.closePath(); ctx.fill(); }
}
function drawBoat(x,y,w,v){
  ctx.fillStyle='#8a4a2a'; ctx.beginPath();
  ctx.moveTo(x-w*0.9,y-w*0.34); ctx.lineTo(x+w*0.9,y-w*0.34); ctx.lineTo(x+w*0.62,y); ctx.lineTo(x-w*0.62,y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle=['#e63946','#2a9d8f','#ffb703'][Math.floor(v*3)%3];
  ctx.fillRect(x-w*0.9,y-w*0.46,w*1.8,w*0.14);
  ctx.strokeStyle='#5a3a22'; ctx.lineWidth=w*0.05;
  ctx.beginPath(); ctx.moveTo(x,y-w*0.4); ctx.lineTo(x,y-w*1.5); ctx.stroke();
  ctx.fillStyle='#fff7e6'; ctx.beginPath();
  ctx.moveTo(x,y-w*1.48); ctx.lineTo(x,y-w*0.5); ctx.lineTo(x+w*0.72,y-w*0.5); ctx.closePath(); ctx.fill();
}
function drawItemBox(x,y,w,t){
  const bob = Math.sin(t*3.2 + x*0.01)*w*0.12, s = w*(0.92+Math.sin(t*4+x*0.01)*0.07);
  ctx.save(); ctx.translate(x, y-w*0.75+bob); ctx.rotate(Math.sin(t*2.4)*0.14);
  ctx.fillStyle='rgba(255,210,60,0.35)'; ctx.beginPath(); ctx.arc(0,0,s*0.78,0,TAU); ctx.fill();
  ctx.strokeStyle='rgba(255,230,140,0.8)'; ctx.lineWidth=Math.max(1.5,s*0.045);
  ctx.beginPath(); ctx.ellipse(0,s*0.86,s*0.52,s*0.15,0,0,TAU); ctx.stroke();
  const g=ctx.createLinearGradient(-s/2,-s/2,s/2,s/2);
  g.addColorStop(0,'#ffe74c'); g.addColorStop(0.55,'#ffb703'); g.addColorStop(1,'#fb8500');
  ctx.fillStyle=g; rr(-s/2,-s/2,s,s,s*0.16); ctx.fill();
  ctx.strokeStyle='#7a3c00'; ctx.lineWidth=Math.max(1.5,s*0.05); rr(-s/2,-s/2,s,s,s*0.16); ctx.stroke();
  ctx.fillStyle='#e63946'; ctx.fillRect(-s*0.09,-s/2,s*0.18,s); ctx.fillRect(-s/2,-s*0.09,s,s*0.18);
  text('?',0,2,s*0.62,'#ffffff','center',900,'#7a3c00',s*0.1);
  ctx.restore();
}
function drawBanana(x,y,w){
  ctx.save(); ctx.translate(x,y);
  ctx.strokeStyle='#ffd23c'; ctx.lineWidth=w*0.16; ctx.lineCap='round';
  for (const a of [-0.9,-0.3,0.35,0.95]){
    ctx.beginPath(); ctx.moveTo(0,0);
    ctx.quadraticCurveTo(Math.sin(a)*w*0.4,-w*0.42,Math.sin(a)*w*0.62,-w*0.1); ctx.stroke(); }
  ctx.fillStyle='#8a6d1f'; ctx.beginPath(); ctx.arc(0,0,w*0.13,0,TAU); ctx.fill();
  ctx.restore();
}
function drawSprite(sp, x, y, w, t){
  if (w < 3) return;
  switch(sp.type){
    case 'stall': drawStall(x,y,w,sp.v); break;
    case 'lamp': drawLamp(x,y,w*0.55); break;
    case 'billboard': drawBillboard(x,y,w*0.62,sp.v); break;
    case 'palm': drawPalm(x,y,w*0.62,sp.v); break;
    case 'tree': drawTree(x,y,w,sp.v); break;
    case 'scarecrow': drawScarecrow(x,y,w*0.7); break;
    case 'umbrella': drawUmbrella(x,y,w*0.85,sp.v); break;
    case 'boat': drawBoat(x,y,w*0.95,sp.v); break;
  }
}

/* ---------- background ---------- */
function drawBackground(t){
  const zA = ZONES[curZone], zB = ZONES[nextZone()];
  const horizon = H*0.46;
  const g = ctx.createLinearGradient(0,0,0,horizon+40);
  g.addColorStop(0, mix(zA.skyTop,zB.skyTop,zoneBlend));
  g.addColorStop(0.55, mix(zA.skyMid,zB.skyMid,zoneBlend));
  g.addColorStop(1, mix(zA.skyLow,zB.skyLow,zoneBlend));
  ctx.fillStyle=g; ctx.fillRect(0,0,W,horizon+42);
  // stars fade in over the market
  const starA = curZone==='market' ? 0.85*(1-zoneBlend) : (nextZone()==='market' ? 0.85*zoneBlend : 0.12);
  ctx.fillStyle=`rgba(255,255,255,${starA})`;
  for (let i=0;i<70;i++){ const sx=((i*173.3 - skyScroll*0.4)%W+W)%W, sy=(i*47.7)%(horizon*0.62);
    ctx.fillRect(sx,sy,i%5?1.6:2.6,i%5?1.6:2.6); }
  // low sun with halo
  const sunX = W*0.72 - (skyScroll*0.15 % 260), sunY = horizon-58;
  const sg=ctx.createRadialGradient(sunX,sunY,8,sunX,sunY,190);
  sg.addColorStop(0,'rgba(255,236,180,0.95)'); sg.addColorStop(0.28,'rgba(255,170,80,0.55)');
  sg.addColorStop(1,'rgba(255,120,60,0)');
  ctx.fillStyle=sg; ctx.beginPath(); ctx.arc(sunX,sunY,190,0,TAU); ctx.fill();
  ctx.fillStyle='#ffe9b0'; ctx.beginPath(); ctx.arc(sunX,sunY,44,0,TAU); ctx.fill();
  ctx.fillStyle='rgba(255,150,90,0.85)';
  for (let i=0;i<3;i++) ctx.fillRect(sunX-46, sunY+12+i*13, 92, 4.5);   // retro sun slats
  // volcano + ridge silhouette
  ctx.fillStyle='rgba(43,18,66,0.88)';
  ctx.beginPath(); ctx.moveTo(0,horizon+4);
  for (let x=0;x<=W;x+=32){
    const yy = horizon-26-Math.abs(Math.sin((x+hillScroll*0.35)*0.006))*44
               -Math.abs(Math.sin((x+hillScroll*0.35)*0.0017+2))*30;
    ctx.lineTo(x,yy);
  }
  ctx.lineTo(W,horizon+4); ctx.closePath(); ctx.fill();
  const vx = ((W*0.2 - hillScroll*0.3) % (W+700) + W+700) % (W+700) - 350;
  ctx.fillStyle='rgba(56,24,84,0.95)';
  ctx.beginPath(); ctx.moveTo(vx-230,horizon+4); ctx.lineTo(vx-42,horizon-128);
  ctx.lineTo(vx+42,horizon-128); ctx.lineTo(vx+230,horizon+4); ctx.closePath(); ctx.fill();
  ctx.fillStyle='rgba(255,240,220,0.8)';
  ctx.beginPath(); ctx.moveTo(vx-42,horizon-128); ctx.lineTo(vx+42,horizon-128);
  ctx.lineTo(vx+24,horizon-106); ctx.lineTo(vx-24,horizon-106); ctx.closePath(); ctx.fill();
  // zone scenery on the horizon
  const mA = zoneAlpha('market'), bA = zoneAlpha('beach'), rA = zoneAlpha('rice');
  if (mA > 0.03) drawFerris(W*0.13 - (hillScroll*0.2 % 180), horizon, mA, t);
  if (rA > 0.03) drawTerraces(horizon, rA);
  if (bA > 0.03) drawSea(horizon, bA, t);
  ctx.fillStyle=mix(zA.groundA,zB.groundA,zoneBlend);
  ctx.fillRect(0,horizon+2,W,H-horizon);
}
function nextZone(){
  const order=['market','rice','beach','market'];
  return order[order.indexOf(curZone)+1] || 'market';
}
function zoneAlpha(z){
  if (z===curZone) return 1-zoneBlend;
  if (z===nextZone()) return zoneBlend;
  return 0;
}
function drawFerris(cx, horizon, alpha, t){
  const R=86, cy=horizon-R+16;
  ctx.save(); ctx.globalAlpha=alpha;
  ctx.strokeStyle='rgba(30,14,54,0.95)'; ctx.lineWidth=7;
  ctx.beginPath(); ctx.moveTo(cx-52,horizon+4); ctx.lineTo(cx,cy); ctx.lineTo(cx+52,horizon+4); ctx.stroke();
  ctx.lineWidth=4; ctx.strokeStyle='rgba(255,220,160,0.9)';
  ctx.beginPath(); ctx.arc(cx,cy,R,0,TAU); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx,cy,R*0.68,0,TAU); ctx.stroke();
  for (let i=0;i<10;i++){ const a=t*0.12+i*TAU/10;
    const px=cx+Math.cos(a)*R, py=cy+Math.sin(a)*R;
    ctx.strokeStyle='rgba(255,220,160,0.55)'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(px,py); ctx.stroke();
    ctx.fillStyle=['#ff5964','#ffd23c','#2ec4b6','#ff9f1c','#f15bb5'][i%5];
    rr(px-10,py-2,20,15,5); ctx.fill();
    ctx.fillStyle='rgba(255,246,200,0.95)'; ctx.fillRect(px-6,py+2,12,6);
  }
  ctx.fillStyle='#ffe9b0'; ctx.beginPath(); ctx.arc(cx,cy,8,0,TAU); ctx.fill();
  ctx.restore();
}
function drawTerraces(horizon, alpha){
  ctx.save(); ctx.globalAlpha=alpha;
  for (let i=0;i<5;i++){
    ctx.fillStyle=['#2e7d46','#35934f','#3fae5c','#4cbf6a','#5ed07c'][i];
    const y=horizon-6-i*17, off=-(hillScroll*(0.5+i*0.14)%420);
    ctx.beginPath(); ctx.moveTo(0,horizon+4);
    for (let x=off-420;x<W+420;x+=210){
      ctx.quadraticCurveTo(x+105,y-24,x+210,y);
    }
    ctx.lineTo(W,horizon+4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle='rgba(255,240,190,0.5)'; ctx.lineWidth=2;
    ctx.beginPath();
    for (let x=off-420;x<W+420;x+=210) ctx.quadraticCurveTo(x+105,y-24,x+210,y);
    ctx.stroke();
  }
  ctx.restore();
}
function drawSea(horizon, alpha, t){
  ctx.save(); ctx.globalAlpha=alpha;
  const g=ctx.createLinearGradient(0,horizon-38,0,horizon+8);
  g.addColorStop(0,'#ff9e7d'); g.addColorStop(0.4,'#c65d7b'); g.addColorStop(1,'#5e3a8c');
  ctx.fillStyle=g; ctx.fillRect(0,horizon-38,W,46);
  ctx.fillStyle='rgba(255,236,180,0.75)';
  for (let i=0;i<46;i++){ const sx=((i*211.7 - t*26)%W+W)%W, sy=horizon-34+(i*13.3)%38;
    ctx.fillRect(sx,sy,14+(i%4)*7,2); }
  // jukung silhouettes
  for (const bx of [W*0.16,W*0.86]){
    ctx.fillStyle='rgba(40,16,60,0.9)';
    ctx.beginPath(); ctx.moveTo(bx-34,horizon-16); ctx.lineTo(bx+34,horizon-16);
    ctx.lineTo(bx+20,horizon-8); ctx.lineTo(bx-20,horizon-8); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(bx,horizon-52); ctx.lineTo(bx,horizon-16); ctx.lineTo(bx+26,horizon-16);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

/* ---------- road render ---------- */
function project(p, camX, camY, camZ, out){
  const dz = p.z - camZ;
  out.scale = CAM_DEPTH/Math.max(1,dz);
  out.x = Math.round(W/2 + out.scale*(p.x-camX)*W/2);
  out.y = Math.round(H/2 - out.scale*(p.y-camY)*H/2);
  out.w = Math.round(out.scale*ROAD_W*W/2);
}
function polygon(x1,y1,x2,y2,x3,y3,x4,y4,col){
  ctx.fillStyle=col; ctx.beginPath();
  ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.lineTo(x3,y3); ctx.lineTo(x4,y4);
  ctx.closePath(); ctx.fill();
}
function renderRoad(t){
  const p = player;
  const baseSeg = findSegment(wrapZ(p.z));
  const basePct = (wrapZ(p.z)%SEG)/SEG;
  const playerSeg = findSegment(wrapZ(p.z + CAM_DEPTH*CAM_H));
  const playerPct = (wrapZ(p.z + CAM_DEPTH*CAM_H)%SEG)/SEG;
  const playerY = lerp(playerSeg.p1.y, playerSeg.p2.y, playerPct);
  const camH = CAM_H - clamp(p.speed/MAX_SPEED,0,1.3)*95 - (p.boost>0?85:0);
  let maxy = H, x = 0, dx = -(baseSeg.curve*basePct);
  const camZ = wrapZ(p.z);
  const drawn = [];
  for (let n=0;n<DRAW_DIST;n++){
    const seg = segments[(baseSeg.index+n)%segments.length];
    seg.looped = seg.index < baseSeg.index;
    seg.fog = Math.pow(n/DRAW_DIST, 2)*0.92;
    seg.clip = maxy;
    const zOff = seg.looped ? trackLength : 0;
    project(seg.p1, p.x*ROAD_W - x, camH+playerY, camZ-zOff, seg.s1);
    project(seg.p2, p.x*ROAD_W - x - dx, camH+playerY, camZ-zOff, seg.s2);
    x += dx; dx += seg.curve;
    if (seg.s1.z <= CAM_DEPTH || seg.s2.y >= seg.s1.y || seg.s2.y >= maxy) continue;
    drawn.push(seg);
    const zc = ZONES[seg.zone], alt = seg.color;
    // ground band
    ctx.fillStyle = alt? zc.groundA : zc.groundB;
    ctx.fillRect(0, seg.s2.y, W, seg.s1.y-seg.s2.y);
    if (seg.zone==='rice' && alt){ ctx.fillStyle='rgba(140,220,255,0.28)';
      ctx.fillRect(0, seg.s2.y, W, Math.max(1,(seg.s1.y-seg.s2.y)*0.4)); }  // flooded terrace sheen
    const r1 = seg.s1.w/9, r2 = seg.s2.w/9;
    polygon(seg.s1.x-seg.s1.w-r1, seg.s1.y, seg.s1.x-seg.s1.w, seg.s1.y,
            seg.s2.x-seg.s2.w, seg.s2.y, seg.s2.x-seg.s2.w-r2, seg.s2.y, alt?zc.rumbleA:zc.rumbleB);
    polygon(seg.s1.x+seg.s1.w+r1, seg.s1.y, seg.s1.x+seg.s1.w, seg.s1.y,
            seg.s2.x+seg.s2.w, seg.s2.y, seg.s2.x+seg.s2.w+r2, seg.s2.y, alt?zc.rumbleA:zc.rumbleB);
    polygon(seg.s1.x-seg.s1.w, seg.s1.y, seg.s1.x+seg.s1.w, seg.s1.y,
            seg.s2.x+seg.s2.w, seg.s2.y, seg.s2.x-seg.s2.w, seg.s2.y, alt?zc.roadA:zc.roadB);
    if (seg.index % 6 < 3 && seg.s1.w > 14){   // start/finish checkers near the line
      if (seg.index < 3) drawCheckers(seg);
    }
    if (alt){
      const lw1 = seg.s1.w*0.018, lw2 = seg.s2.w*0.018;
      for (const laneX of [-1/3, 1/3]){
        polygon(seg.s1.x+seg.s1.w*laneX-lw1, seg.s1.y, seg.s1.x+seg.s1.w*laneX+lw1, seg.s1.y,
                seg.s2.x+seg.s2.w*laneX+lw2, seg.s2.y, seg.s2.x+seg.s2.w*laneX-lw2, seg.s2.y, zc.lane);
      }
    }
    if (seg.fog > 0.02){
      ctx.fillStyle = fogColor(seg.zone, seg.fog);
      ctx.fillRect(0, seg.s2.y, W, seg.s1.y-seg.s2.y);
    }
    maxy = seg.s1.y;
  }
  // sprites, boxes, bananas, rivals — far to near
  for (let n=drawn.length-1;n>=0;n--){
    const seg = drawn[n];
    // festoon string lights strung across the night-market street
    if (seg.zone==='market' && seg.index%9===4 && seg.s1.w>40 && seg.s1.w<400){
      const w=seg.s1.w, topY=seg.s1.y-w*0.78;
      ctx.strokeStyle='rgba(20,10,40,0.85)'; ctx.lineWidth=Math.max(1.5,w*0.012);
      ctx.beginPath(); ctx.moveTo(seg.s1.x-w*1.25, topY);
      ctx.quadraticCurveTo(seg.s1.x, topY+w*0.30, seg.s1.x+w*1.25, topY); ctx.stroke();
      for (let i=0;i<=14;i++){ const tt=i/14;
        const bx=lerp(seg.s1.x-w*1.25, seg.s1.x+w*1.25, tt);
        const by=topY + Math.sin(tt*Math.PI)*w*0.15 + w*0.035;
        const br=Math.min(7, Math.max(1.6, w*0.028))*(0.85+0.3*Math.sin(t*5+i*1.7));
        ctx.fillStyle=['#ffd23c','#ff5964','#2ec4b6','#ff9f1c','#f15bb5'][i%5];
        ctx.beginPath(); ctx.arc(bx,by,br,0,TAU); ctx.fill();
        ctx.fillStyle='rgba(255,244,200,0.85)';
        ctx.beginPath(); ctx.arc(bx,by,br*0.45,0,TAU); ctx.fill(); }
    }
    for (const sp of seg.sprites){
      if (sp.type==='gantry' || sp.type==='arch'){ drawArch(seg, sp, t); continue; }
      const scale = seg.s1.scale;
      const sx = seg.s1.x + scale*sp.offset*ROAD_W*W/2;
      const sy = seg.s1.y;
      const sw = scale*W/2*760;
      if (sy > seg.clip+4 && sw < 900) continue;
      drawSprite(sp, sx, sy, sw, t);
    }
    if (seg.boxes) for (const b of seg.boxes){
      if (b.taken > 0) continue;
      const sx = seg.s1.x + seg.s1.scale*b.x*ROAD_W*W/2;
      drawItemBox(sx, seg.s1.y, seg.s1.scale*W/2*282, t);
    }
    for (const b of seg.bananas){
      const sx = seg.s1.x + seg.s1.scale*b.x*ROAD_W*W/2;
      drawBanana(sx, seg.s1.y, seg.s1.scale*W/2*300);
    }
    for (const r of racers){
      if (r.isPlayer) continue;
      if (findSegment(wrapZ(r.z)) !== seg) continue;
      const pct = (wrapZ(r.z)%SEG)/SEG;
      const scale = lerp(seg.s1.scale, seg.s2.scale, pct);
      const sx = lerp(seg.s1.x, seg.s2.x, pct) + scale*r.x*ROAD_W*W/2;
      const sy = lerp(seg.s1.y, seg.s2.y, pct);
      const kw = scale*W/2*560;
      if (kw < 4) continue;
      const spinTilt = r.spin>0 ? Math.sin(t*22)*0.7 : clamp(seg.curve*0.02,-0.12,0.12);
      drawKart(sx, sy, kw, r, {tilt:spinTilt, flame:r.boost>0, label:r.name, num:String(racers.indexOf(r)),
        bounce: Math.sin(t*18+r.wobble)*kw*0.008});
      if (kw > 64 && state!=='title') text(r.name, sx, sy-kw*0.98, Math.min(21,kw*0.17), '#ffffff','center',900,'rgba(20,8,40,0.85)',4);
    }
  }
}
function fogColor(zone, a){
  const c = hexRgb(ZONES[zone].skyLow);
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
}
function drawCheckers(seg){
  const cols=10;
  for (let i=0;i<cols;i++){
    const f1=-1+2*i/cols, f2=-1+2*(i+1)/cols;
    polygon(seg.s1.x+seg.s1.w*f1, seg.s1.y, seg.s1.x+seg.s1.w*f2, seg.s1.y,
            seg.s2.x+seg.s2.w*f2, seg.s2.y, seg.s2.x+seg.s2.w*f1, seg.s2.y,
            (i+seg.index)%2 ? '#14141c' : '#ffffff');
  }
}
function drawArch(seg, sp, t){
  const s = seg.s1, w = s.w;
  if (w < 26) return;
  const topY = s.y - w*0.92, poleW = Math.max(3, w*0.045);
  ctx.fillStyle='#241638';
  ctx.fillRect(s.x-w-poleW, topY, poleW, s.y-topY);
  ctx.fillRect(s.x+w, topY, poleW, s.y-topY);
  // bunting flags
  for (let i=0;i<12;i++){ const fx=lerp(s.x-w,s.x+w,i/12), fy=topY+w*0.16+Math.sin(i/12*Math.PI)*w*0.07;
    ctx.fillStyle=['#ff5964','#ffd23c','#2ec4b6','#ff9f1c','#f15bb5','#ffffff'][i%6];
    ctx.beginPath(); ctx.moveTo(fx,fy); ctx.lineTo(fx+w/6,fy); ctx.lineTo(fx+w/12,fy+w*0.13); ctx.closePath(); ctx.fill(); }
  const bh = w*0.34;
  const g=ctx.createLinearGradient(0,topY,0,topY+bh);
  if (sp.type==='gantry'){ g.addColorStop(0,'#e63946'); g.addColorStop(1,'#9d1c31'); }
  else { g.addColorStop(0,'#2a9d8f'); g.addColorStop(1,'#17665c'); }
  ctx.fillStyle=g; rr(s.x-w*1.04, topY-bh*0.15, w*2.08, bh, Math.min(16,w*0.05)); ctx.fill();
  ctx.strokeStyle='#ffd23c'; ctx.lineWidth=Math.max(2,w*0.014);
  rr(s.x-w*1.04, topY-bh*0.15, w*2.08, bh, Math.min(16,w*0.05)); ctx.stroke();
  const label = sp.type==='gantry' ? '★ BALAP NUSA ★' : S(sp.zone);
  text(label, s.x, topY+bh*0.36, Math.min(64, w*0.21), '#ffffff','center',900,'rgba(0,0,0,0.35)',4);
  if (sp.type==='gantry' && state==='countdown'){
    for (let i=0;i<3;i++){
      const on = countdownN <= 3-i;
      ctx.fillStyle = on ? (countdownN===0?'#2ee66b':'#ff2e3e') : '#3a2a4a';
      ctx.beginPath(); ctx.arc(s.x+(i-1)*w*0.34, topY+bh*0.95, Math.max(5,w*0.075),0,TAU); ctx.fill();
      ctx.strokeStyle='#ffd23c'; ctx.lineWidth=2; ctx.stroke();
    }
  }
}

/* ---------- HUD ---------- */
function panel(x,y,w,h){ ctx.fillStyle='rgba(18,8,38,0.62)'; rr(x,y,w,h,14); ctx.fill();
  ctx.strokeStyle='rgba(255,210,60,0.75)'; ctx.lineWidth=2; rr(x,y,w,h,14); ctx.stroke(); }
function drawMinimap(){
  const mw=168, mh=104, mx=W-mw-18, my=118;
  panel(mx,my,mw,mh);
  const px = p=> mx+12+(p[0]-mapBox.x0)/(mapBox.x1-mapBox.x0)*(mw-24);
  const py = p=> my+22+(p[1]-mapBox.y0)/(mapBox.y1-mapBox.y0)*(mh-32);
  ctx.strokeStyle='rgba(255,255,255,0.9)'; ctx.lineWidth=6; ctx.lineJoin='round';
  ctx.beginPath();
  mapPts.forEach((p,i)=> i?ctx.lineTo(px(p),py(p)):ctx.moveTo(px(p),py(p)));
  ctx.closePath(); ctx.stroke();
  // the loop painted in its three zone colours: market gold, rice green, beach coral
  const zoneCols={market:'#ffb703', rice:'#35d465', beach:'#ff7a8a'};
  ctx.lineWidth=3;
  for (let i=0;i<mapPts.length;i+=4){
    const j=(i+4)%mapPts.length;
    ctx.strokeStyle=zoneCols[segments[i].zone];
    ctx.beginPath(); ctx.moveTo(px(mapPts[i]),py(mapPts[i])); ctx.lineTo(px(mapPts[j]),py(mapPts[j])); ctx.stroke();
  }
  // chequered start/finish marker + label
  const fp=mapPts[0];
  ctx.fillStyle='#ffffff'; ctx.fillRect(px(fp)-5,py(fp)-5,10,10);
  ctx.fillStyle='#14141c'; ctx.fillRect(px(fp)-5,py(fp)-5,5,5); ctx.fillRect(px(fp),py(fp),5,5);
  text(S('map'), mx+mw/2, my+13, 11, 'rgba(255,233,176,0.9)');
  for (const r of racers){
    const idx = Math.floor(wrapZ(r.z)/SEG)%segments.length;
    const p = mapPts[idx];
    ctx.fillStyle=r.kart; ctx.beginPath(); ctx.arc(px(p),py(p),r.isPlayer?6:4.4,0,TAU); ctx.fill();
    ctx.strokeStyle='#fff'; ctx.lineWidth=1.6; ctx.stroke();
    if (r.isPlayer){ ctx.strokeStyle='rgba(255,210,60,0.9)'; ctx.lineWidth=2.4;
      ctx.beginPath(); ctx.arc(px(p),py(p),9+Math.sin(elapsed*6)*2,0,TAU); ctx.stroke(); }
  }
}
function itemIcon(it,x,y,s){
  ctx.save(); ctx.translate(x,y);
  if (it==='chili'){
    ctx.strokeStyle='#2e8b3a'; ctx.lineWidth=s*0.12; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(-s*0.1,-s*0.42); ctx.quadraticCurveTo(s*0.16,-s*0.6,s*0.34,-s*0.5); ctx.stroke();
    ctx.fillStyle='#e01f26'; ctx.beginPath();
    ctx.moveTo(-s*0.22,-s*0.4); ctx.quadraticCurveTo(s*0.42,-s*0.1,s*0.06,s*0.5);
    ctx.quadraticCurveTo(-s*0.06,s*0.1,-s*0.34,-s*0.18); ctx.closePath(); ctx.fill();
    ctx.fillStyle='rgba(255,255,255,0.55)'; ctx.beginPath();
    ctx.ellipse(-s*0.08,-s*0.14,s*0.07,s*0.2,0.5,0,TAU); ctx.fill();
  } else if (it==='coco'){
    ctx.fillStyle='#6b4a26'; ctx.beginPath(); ctx.arc(0,s*0.05,s*0.42,0,TAU); ctx.fill();
    ctx.fillStyle='#8a6238'; ctx.beginPath(); ctx.arc(-s*0.13,-s*0.1,s*0.2,0,TAU); ctx.fill();
    ctx.fillStyle='#3a2812';
    for (const [dx,dy] of [[-0.14,-0.16],[0.12,-0.2],[0,-0.02]]){
      ctx.beginPath(); ctx.arc(dx*s,dy*s,s*0.06,0,TAU); ctx.fill(); }
    ctx.strokeStyle='rgba(120,240,255,0.9)'; ctx.lineWidth=s*0.05;
    ctx.beginPath(); ctx.arc(0,s*0.05,s*0.52,0,TAU); ctx.stroke();
  } else if (it==='banana'){ drawBanana(0,s*0.34,s*0.95); }
  else if (it==='cannon'){
    ctx.fillStyle='#6b4a26'; ctx.beginPath(); ctx.arc(-s*0.24,s*0.18,s*0.3,0,TAU); ctx.fill();
    ctx.strokeStyle='#ffd23c'; ctx.lineWidth=s*0.09; ctx.lineCap='round';
    for (const a of [-0.5,0,0.5]){ ctx.beginPath();
      ctx.moveTo(s*0.05,s*0.05+a*s*0.3); ctx.lineTo(s*0.48,s*0.05+a*s*0.42); ctx.stroke(); }
  }
  ctx.restore();
}
function drawHUD(t){
  const p = player;
  // position + lap, top-left
  panel(16,14,212,104);
  text(`${S('pos')} ${p.rank}`, 40, 44, 40, '#ffd23c','left',900,'rgba(0,0,0,0.4)',5);
  text('/ 8', 168, 52, 22, '#ffffff','left');
  text(`${S('lap')} ${Math.min(p.lap,TOTAL_LAPS)}/${TOTAL_LAPS}`, 40, 80, 24, '#ffffff','left');
  if (p.rankFlash){ text(p.rankFlash>0?'▲':'▼', 208, 44, 21, p.rankFlash>0?'#2ee66b':'#ff5964'); }
  const lapFrac = clamp(((Math.min(p.lap,TOTAL_LAPS)-1)+wrapZ(p.z)/trackLength)/TOTAL_LAPS,0,1);
  ctx.fillStyle='rgba(255,255,255,0.22)'; rr(40,96,168,9,5); ctx.fill();
  ctx.fillStyle='#2ec4b6'; if (lapFrac>0){ rr(40,96,168*lapFrac,9,5); ctx.fill(); }
  // race time, top-centre (+ best lap once one is banked)
  panel(W/2-92,14,184,46);
  text(fmtTime(raceTime), W/2, 38, 30, '#ffffff');
  if (p.bestLap) text(`${S('best')} ${fmtTime(p.bestLap)}`, W/2, 74, 14, '#7ce7ff','center',800,'rgba(20,8,40,0.8)',4);
  // live commentary ticker
  if (commentaryT > 0 && commentary){
    ctx.font='800 17px "Trebuchet MS","Segoe UI",system-ui,sans-serif';
    const cw = Math.min(560, ctx.measureText(commentary).width + 44);
    panel(W/2-cw/2, p.bestLap?88:66, cw, 32);
    text(commentary, W/2, (p.bestLap?88:66)+17, 17, '#ffe9b0');
  }
  // item slot, top-right
  panel(W-116,14,100,100);
  if (p.roulette > 0){
    const it = ITEMS[Math.floor(t*14)%4];
    itemIcon(it, W-62, 58, 58);
  } else if (p.item){
    const pulse = 1+Math.sin(t*6)*0.06;
    itemIcon(p.item, W-62, 58, 62*pulse);
    const itemName = S('itemNames')[p.item]||'';
    text(itemName, W-62, 88, itemName.length>12?9.5:itemName.length>10?10.5:12.5, '#ffffff'); // long names still fit the slot
    text('SPACE', W-62, 102, 11, '#ffd23c');
  } else { text('?', W-62, 52, 44, 'rgba(255,255,255,0.35)');
    text(S('itemHint'), W-62, 92, 11, 'rgba(255,233,176,0.85)'); }
  drawMinimap();
  // speed, bottom-right
  const kmh = Math.round(p.speed/MAX_SPEED*148);
  panel(W-196,H-84,180,68);
  text(String(kmh), W-84, H-50, 44, p.boost>0?'#ff9f1c':'#ffffff','right',900,'rgba(0,0,0,0.4)',5);
  text(S('speed'), W-36, H-42, 18, '#ffd23c','right');
  ctx.fillStyle='rgba(255,255,255,0.22)'; rr(W-188,H-26,164,8,4); ctx.fill();
  ctx.fillStyle=p.boost>0?'#ff5964':'#ffb703';
  rr(W-188,H-26,164*clamp(p.speed/(MAX_SPEED*1.32),0,1),8,4); ctx.fill();
  // drift charge, bottom-left
  if (p.drift || p.driftCharge > 0){
    panel(16,H-64,300,48);
    text(p.driftCharge>0.55?S('ready'):S('drift'), 32, H-40, 16, p.driftCharge>0.55?'#ffd23c':'#7ce7ff','left');
    ctx.fillStyle='rgba(255,255,255,0.22)'; rr(172,H-50,128,18,9); ctx.fill();
    const f = clamp(p.driftCharge/1.4,0,1);
    ctx.fillStyle = f>=1 ? '#ff5964' : f>0.4 ? '#ffb703' : '#2ec4b6';
    if (f>0){ rr(172,H-50,128*f,18,9); ctx.fill(); }
  }
  // slipstream charge, above the drift meter — visible while it builds, not only when it fires
  if (p.slip > 0){
    const sy = (p.drift || p.driftCharge > 0) ? H-118 : H-64;
    panel(16,sy,300,48);
    text(S('slip'), 32, sy+24, 15, '#aef3ff','left');
    ctx.fillStyle='rgba(255,255,255,0.22)'; rr(172,sy+15,128,18,9); ctx.fill();
    ctx.fillStyle='#7ce7ff'; rr(172,sy+15,128*clamp(p.slip/1.1,0,1),18,9); ctx.fill();
  }
  if (p.boost > 0 || p.speed > MAX_SPEED*0.93){
    ctx.strokeStyle=`rgba(255,255,255,${p.boost>0?0.35:0.18})`; ctx.lineWidth=3;
    for (let i=0;i<14;i++){ const y=(i*67+t*900)%H, x=i%2? 30+((i*37)%120) : W-150+((i*41)%120);
      ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x,y+46); ctx.stroke(); }
  }
  if (bannerT > 0){
    const a = clamp(bannerT,0,1), sc = 1+Math.max(0,bannerT-1.9)*0.6;
    ctx.globalAlpha=a;
    text(banner, W/2, 146, 44*sc, '#ffd23c','center',900,'#5e1040',10);
    ctx.globalAlpha=1;
  }
  if (msgT > 0) text(msg, W/2, 198, 32, '#ffffff','center',900,'rgba(94,16,64,0.9)',7);
}
function drawPlayerKart(t){
  const p = player;
  const speedPct = p.speed/MAX_SPEED;
  const bounce = p.offroad && p.speed>0 ? Math.sin(t*46)*4 : Math.sin(t*16)*1.6*speedPct;
  const tilt = p.spin>0 ? Math.sin(t*20)*0.65
    : clamp(p.steerVis*0.10 + (p.drift? p.drift*0.21 : 0), -0.34, 0.34);
  const kw = 252 + speedPct*16;
  if (curZone==='market' && state!=='title'){ // headlight wash on the night-market asphalt
    const hg=ctx.createRadialGradient(W/2,H-120,10,W/2,H-120,300);
    hg.addColorStop(0,'rgba(255,240,190,0.20)'); hg.addColorStop(1,'rgba(255,240,190,0)');
    ctx.fillStyle=hg; ctx.beginPath(); ctx.ellipse(W/2,H-120,300,120,0,0,TAU); ctx.fill();
  }
  drawKart(W/2 + p.steerVis*14, H-6, kw, p,
    {tilt, bounce, flame:p.boost>0||state==='title', shield:p.shield>0, label:'NUSA'});
}

/* ---------- screens ---------- */
function drawTitle(t){
  // one-line title across the top so the starting grid stays visible underneath
  const pulse = 1+Math.sin(t*2.6)*0.012;
  ctx.save(); ctx.translate(W/2, 64); ctx.scale(pulse,pulse);
  ctx.font='900 92px "Trebuchet MS","Segoe UI",system-ui,sans-serif';
  ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.lineJoin='round';
  const wA = ctx.measureText('BALAP ').width, wB = ctx.measureText('NUSA').width;
  ctx.lineWidth=18; ctx.strokeStyle='#5e1040';
  ctx.strokeText('BALAP ', -(wA+wB)/2 + wA/2, 0);
  ctx.strokeText('NUSA', (wA+wB)/2 - wB/2, 0);
  ctx.fillStyle='#ffffff'; ctx.fillText('BALAP ', -(wA+wB)/2 + wA/2, 0);
  const g=ctx.createLinearGradient(0,-46,0,50);
  g.addColorStop(0,'#ffe74c'); g.addColorStop(0.55,'#ffb703'); g.addColorStop(1,'#fb8500');
  ctx.fillStyle=g; ctx.fillText('NUSA', (wA+wB)/2 - wB/2, 0);
  ctx.restore();
  panel(W/2-330,116,660,38);
  text(S('sub'), W/2, 136, 24, '#ffd23c');
  for (let i=0;i<40;i++){ ctx.fillStyle=i%2?'#14141c':'#ffffff';
    ctx.fillRect(i*32,0,32,13); ctx.fillRect(i*32,H-13,32,13); }
  // brief chips + start prompt in one slim dock at the bottom, clear of the grid
  ctx.fillStyle='rgba(18,8,38,0.9)'; rr(W/2-470,H-92,940,76,14); ctx.fill();
  ctx.strokeStyle='rgba(255,210,60,0.75)'; ctx.lineWidth=2; rr(W/2-470,H-92,940,76,14); ctx.stroke();
  text(S('chips'), W/2, H-74, 18, '#7ce7ff');
  const blink = 0.72+Math.sin(t*5)*0.28;
  ctx.globalAlpha=blink;
  text(S('start'), W/2, H-46, 25, '#ffffff','center',900,'#5e1040',7);
  ctx.globalAlpha=1;
  text(S('controls'), W/2, H-24, 15, '#ffe9b0','center',700,'rgba(30,8,50,0.85)',4);
}
function drawCountdown(){
  const label = countdownN>0 ? String(countdownN) : S('go');
  const frac = stateT%1, sc = 1+ (1-frac)*0.35;
  text(label, W/2, 168, 110*sc, countdownN>0?'#ff5964':'#2ee66b','center',900,'#2a0a3a',14);
}
function drawTrophy(x,y,s){
  ctx.save(); ctx.translate(x,y);
  const g=ctx.createLinearGradient(0,-s,0,s);
  g.addColorStop(0,'#ffe74c'); g.addColorStop(1,'#e08a00');
  ctx.fillStyle=g;
  ctx.beginPath(); ctx.moveTo(-s*0.42,-s*0.8); ctx.lineTo(s*0.42,-s*0.8);
  ctx.quadraticCurveTo(s*0.4,-s*0.05,0,0); ctx.quadraticCurveTo(-s*0.4,-s*0.05,-s*0.42,-s*0.8); ctx.fill();
  ctx.strokeStyle='#e08a00'; ctx.lineWidth=s*0.13;
  ctx.beginPath(); ctx.arc(-s*0.5,-s*0.52,s*0.24,Math.PI*0.5,Math.PI*1.6); ctx.stroke();
  ctx.beginPath(); ctx.arc(s*0.5,-s*0.52,s*0.24,-Math.PI*0.6,Math.PI*0.5); ctx.stroke();
  ctx.fillRect(-s*0.09,0,s*0.18,s*0.42);
  rr(-s*0.34,s*0.42,s*0.68,s*0.2,s*0.06); ctx.fill();
  text('★',0,-s*0.44,s*0.5,'#fff3d6');
  ctx.restore();
}
function drawResults(t){
  ctx.fillStyle='rgba(16,6,34,0.55)'; ctx.fillRect(0,0,W,H);
  panel(W/2-430,40,860,400);
  text(`${S('finish')}  ${S('results')}`, W/2, 76, 38, '#ffd23c','center',900,'rgba(0,0,0,0.4)',6);
  const medalCols=['#ffd23c','#dfe6f2','#e59a5a'];
  // podium (left): top-3 karts on stepped blocks, trophy over the winner
  const podX=[W/2-268, W/2-370, W/2-166], podH=[118,84,58], podY=392;
  [1,0,2].forEach(i=>{
    const r=results[i]; if (!r) return;
    const x=podX[i], h=podH[i];
    ctx.fillStyle=['#8a6d1f','#5a6478','#7a4a26'][i];
    rr(x-48,podY-h,96,h,8); ctx.fill();
    ctx.fillStyle=medalCols[i]; rr(x-48,podY-h,96,10,5); ctx.fill();
    text(String(i+1), x, podY-h/2+8, 34, '#ffffff','center',900,'rgba(0,0,0,0.45)',5);
    const def = racers.find(k=>k.name===r.name) || {kart:r.kart,suit:'#ffffff',skin:'#c68642'};
    drawKart(x, podY-h-2, 104, def, {label:'', bounce:Math.sin(t*6+i*2)*2});
    text(r.name, x, podY-h-94, 19, r.isPlayer?'#ffd23c':'#ffffff','center',900,'rgba(20,8,40,0.85)',4);
  });
  text(S('podium'), W/2-268, 104, 16, '#7ce7ff');
  drawTrophy(W/2-268, 140+Math.sin(t*3)*3, 30);
  // full classification (right)
  results.forEach((r,i)=>{
    const y=128+i*33, x0=W/2-96;
    if (r.isPlayer){ ctx.fillStyle='rgba(255,210,60,0.22)'; rr(x0-14,y-15,500,30,10); ctx.fill(); }
    if (i<3){ ctx.fillStyle=medalCols[i]; ctx.beginPath(); ctx.arc(x0+16,y,13,0,TAU); ctx.fill();
      text(String(i+1), x0+16, y+1, 18, '#4a2a00'); }
    else text(`${i+1}.`, x0+16, y, 21, '#ffffff','center');
    ctx.fillStyle=r.kart; rr(x0+44,y-10,32,20,6); ctx.fill();
    ctx.strokeStyle='#fff'; ctx.lineWidth=1.6; rr(x0+44,y-10,32,20,6); ctx.stroke();
    text(r.name, x0+90, y, 24, r.isPlayer?'#ffd23c':'#ffffff','left');
    text(fmtTime(r.time), x0+470, y, 23, '#ffffff','right');
  });
  if (player.bestLap) text(`${S('best')} ${fmtTime(player.bestLap)}`, W/2+150, 402, 17, '#7ce7ff');
  const blink=0.65+Math.sin(t*5)*0.35; ctx.globalAlpha=blink;
  text(S('again'), W/2-268, 418, 19, '#ffffff');
  ctx.globalAlpha=1;
}
function drawPaused(){
  ctx.fillStyle='rgba(16,6,34,0.6)'; ctx.fillRect(0,0,W,H);
  text(S('paused'), W/2, H/2-26, 56, '#ffd23c','center',900,'#2a0a3a',10);
  text(S('resume'), W/2, H/2+28, 22, '#ffffff');
}

/* ---------- main loop ---------- */
let lastTs = 0, elapsed = 0;
function frame(ts){
  requestAnimationFrame(frame);
  const dt = clamp((ts-lastTs)/1000 || 0.016, 0, 0.05); lastTs = ts;
  elapsed += dt;
  const t = elapsed;
  if (!SHOT) step(dt);
  draw(t);
}
function step(dt){
  stateT += dt;
  if (bannerT>0) bannerT-=dt;
  if (msgT>0) msgT-=dt;
  if (commentaryT>0) commentaryT-=dt;
  if (shake>0) shake=Math.max(0,shake-dt*1.6);
  if (player && player.rankFlashT > 0){ player.rankFlashT -= dt;
    if (player.rankFlashT <= 0) player.rankFlash = 0; }
  musicStep(dt);
  if (engineGain){
    const on = (state==='race'||state==='countdown') && !muted;
    engineGain.gain.value = lerp(engineGain.gain.value, on?0.045+player.speed/MAX_SPEED*0.05:0, 0.1);
    engineOsc.frequency.value = 55 + player.speed/MAX_SPEED*190 + (player.boost>0?60:0);
  }
  if (state==='countdown'){
    if (stateT > 2.55 && stateT < 3.05 && input.gas) rocketWindow = true;  // rev on the last light
    if (stateT <= 2.55) rocketWindow = false;
    const n = 3-Math.floor(stateT);
    if (n !== countdownN && n>=0){ countdownN=n; sfx.count(n===0); }
    if (stateT >= 3.7){ state='race'; raceTime=0;
      if (input.gas && stateT < 4.4 && player.boost<=0){ /* revved into the green */ }
      if (rocketWindow){ player.boost = 1.5; showMsg(S('rocket')); sfx.boost(); } }
    updateRanks();
  } else if (state==='race'){
    raceTime += dt;
    updatePlayer(dt);
    for (const r of racers) if (!r.isPlayer) updateRival(r, dt);
    for (const seg of segments) if (seg.boxes) for (const b of seg.boxes) if (b.taken>0) b.taken-=dt;
    updateRanks();
    // zone banner + sky blend
    const segIdx = findSegment(wrapZ(player.z)).index;
    const z = zoneAt(segIdx);
    if (z !== curZone){ curZone=z; showBanner(S(z)); comment(S('cZone')(S(z))); }
    let nextAt = segments.length;
    for (const zs of zoneStarts) if (zs.at > segIdx){ nextAt = zs.at; break; }
    zoneBlend = clamp(1-(nextAt-segIdx)/26, 0, 1);
    skyScroll += player.speed*dt*0.004*(1+Math.abs(findSegment(wrapZ(player.z)).curve));
    hillScroll += player.speed*dt*0.01;
  } else if (state==='title'){
    // slow dolly toward the grid, fireworks over the pasar malam
    player.z = SEG*2 + Math.sin(elapsed*0.24)*SEG*0.7;
    skyScroll += dt*6; hillScroll += dt*10;
    if (Math.random()<dt*0.55) spawnFirework(140+Math.random()*(W-280), 60+Math.random()*110);
    updateRanks();
  } else if (state==='finish'){
    if (Math.random()<0.24) spawnConfetti();
    if (Math.random()<dt*1.4) spawnFirework(140+Math.random()*(W-280), 50+Math.random()*120);
    player.speed = Math.max(0, player.speed - MAX_SPEED*dt*0.3);
    player.z += player.speed*dt;
    for (const r of racers) if (!r.isPlayer){ r.z += r.speed*dt; r.speed=Math.max(0,r.speed-MAX_SPEED*dt*0.2); advanceLap(r); }
  }
  updateParticles(dt);
}
function draw(t){
  ctx.save();
  if (shake>0) ctx.translate((Math.random()-0.5)*shake*22,(Math.random()-0.5)*shake*14);
  drawBackground(t);
  renderRoad(t);
  drawPlayerKart(t);
  drawParticles();
  ctx.restore();
  if (state==='title') drawTitle(t);
  else if (state==='finish') drawResults(t);
  else {
    drawHUD(t);
    if (state==='countdown') drawCountdown();
    if (state==='paused') drawPaused();
  }
}

/* ---------- deterministic screenshot staging ---------- */
function stageShot(name){
  resetRace();
  elapsed = 12.4;
  const place = (r, segIdx, x, lap=2)=>{ r.z = segIdx*SEG; r.x=x; r.lap=lap;
    r.progress=(lap-1)*trackLength+r.z; r.speed=MAX_SPEED*0.82; };
  if (name==='cover'){
    state='title'; curZone='market'; zoneBlend=0;
    player.z=SEG*2; player.x=0; player.speed=0; player.progress=player.z;
    racers.slice(1).forEach((r,i)=>{ const row=Math.floor(i/2);
      r.z=SEG*(13+row*5); r.x=i%2?0.5:-0.5; r.speed=0; r.progress=r.z; });
    spawnFirework(210,86); spawnFirework(1070,74);
    particles.forEach(q=>{ if (q.type==='firework'){ q.x+=q.vx*0.55; q.y+=q.vy*0.55; } });
    updateRanks();
  } else if (name==='race'){
    state='race'; curZone='market'; zoneBlend=0.15; raceTime=31.4;
    place(player, 29, 0.18); player.item='chili'; player.boost=0; player.bestLap=19.8;
    place(racers[1], 47, -0.4); place(racers[2], 42, 0.5); place(racers[3], 30, -0.55);
    place(racers[4], 24, 0.45); place(racers[5], 58, 0.1); place(racers[6], 18, -0.2); place(racers[7], 12, 0.3);
    segments[39].bananas.push({x:0.55, owner:racers[1], at:70});
    showBanner(S('market'), 2); comment(S('cBanana')('SARI')); updateRanks();
  } else if (name==='beach'){
    state='race'; curZone='beach'; zoneBlend=0.1; raceTime=47.2;
    const beachAt = zoneStarts.find(z=>z.zone==='beach').at;
    place(player, beachAt+66, -0.15, 3); player.boost=2; player.drift=1; player.driftCharge=1.5;
    player.item='coco'; player.shield=5; player.slip=0.72; player.bestLap=19.6;
    place(racers[1], beachAt+82, 0.35, 3); place(racers[2], beachAt+76, -0.55, 3);
    place(racers[3], beachAt+58, 0.55, 3); place(racers[4], beachAt+50, -0.3, 3);
    place(racers[5], beachAt+96, 0, 3); place(racers[6], beachAt+42, 0.2, 3); place(racers[7], beachAt+36, -0.5, 3);
    for (let i=0;i<26;i++) spawnSmoke(player);
    for (let i=0;i<10;i++) spawnFlame(player);
    particles.forEach(q=>{ q.x += (Math.random()-0.5)*260; q.y -= Math.random()*36; });
    showMsg(S('turbo'), 2); comment(S('cFinal')); updateRanks();
  } else if (name==='finish'){
    state='finish'; curZone='market'; zoneBlend=0; raceTime=64.8; player.bestLap=19.4;
    place(player, 6, 0, 3); player.speed=MAX_SPEED*0.7;
    racers.slice(1).forEach((r,i)=> place(r, 2-i, i%2?0.5:-0.5, 3));
    results = [{name:S('you'),kart:player.kart,isPlayer:true,time:64.8},
      ...RIVAL_DEFS.map((d,i)=>({name:d.name,kart:d.kart,isPlayer:false,time:65.9+i*1.1}))];
    for (let i=0;i<3;i++) spawnConfetti();
    spawnFirework(150,80); spawnFirework(1130,70);
    particles.forEach(q=>{ if (q.type==='confetti') q.y = Math.random()*H*0.8;
      if (q.type==='firework'){ q.x+=q.vx*0.55; q.y+=q.vy*0.55; } });
    showBanner(S('finish'), 2.4); updateRanks();
  }
}
resetRace();
if (SHOT) stageShot(SHOT);
window.__balap = { get state(){return state;}, racers:()=>racers, player:()=>player,
  segments:()=>segments, start:()=>startCountdown(), setState:s=>{state=s;}, step:dt=>step(dt), useItem:()=>useItem(), keys };
requestAnimationFrame(frame);
