# BALAP NUSA GRAND CUP: drift bersih di 128 tikungan bernama = turbo cabai — 20 sirkuit pasar malam→sawah→pantai senja, 16 pembalap, cup 20 ronde, 4 cuaca, 120 medali, 12 kart, 4 item

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/nusacreativenetwork/balap-nusa-kart-racer/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/nusacreativenetwork/balap-nusa-kart-racer/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**Clean drift on a named corner = chili turbo.** A pseudo-3D kart
championship across Indonesia: 20 procedurally-built circuits from the
lantern-lit **Pasar Malam** night market through flooded **Sawah** rice
terraces to **Pantai Senja** sunset beach — and on to tea hills, volcanoes,
harbours, temple gates and a Grand Final under Monas. Every corner has a
name, every corner grades your drift, and clean grades pay out turbo.

## The numbers, up front

- **20 circuits** from deterministic seeds, each with its own layout,
  theme, roadside dressing and weather — pick any of them in the circuit
  grid, or race them all in order as the cup. Pasar Malam, Sawah
  Terasering, Pantai Senja, Pelabuhan Sunda, Kebun Teh, Gunung Bromo,
  Kota Tua, Danau Toba, Hutan Kalimantan, Gurun Pasir Bromo, Kampung
  Nelayan, Candi Borobudur, Jalan Malioboro, Air Terjun, Pulau Komodo,
  Bukit Barisan, Raja Ampat, Kawah Ijen, Sungai Mahakam, Grand Final Monas.
- **128 named corners** — 8 circuits × 7 corners + 12 circuits × 6 corners.
  Tikungan Sate Bakar, Jepit Kopi Tubruk, Sapu Cabai Rawit… each one is
  signposted on approach (board + HUD banner) and **graded S/A/B/C** on
  exit from your drift time, racing line, carried speed and off-road
  excursions. **S and A grades pay chili turbo + corner score** — bank
  the corner, burn the straight.
- **16 named drivers** (Sinta of Bali, Bimo, Dewi, Raka, Putri, Agus,
  Maya of Papua, Joko, Rina, Dimas, Sari, Eko, Laras, Bagas, Intan,
  Fajar), each with **speed / handling / drift stats** that really feed
  the simulation. You pick your driver; **12 karts grid up** every race
  (you start P12 — the comeback is the game), the AI eleven rotating
  round to round so the whole roster shows up across the cup.
- **20-round cup championship**: points after every round
  (25-18-15-12-10-8-6-4-2-1), a live 16-driver standings table after
  each race, and a final cup podium for the Grand Cup champion. Single
  races on any circuit too.
- **4 weathers** — senja (sunset), hujan (rain), malam (night), siang
  (day), five circuits each — changing **grip**, drift charge rate,
  centrifugal slide and the whole look: rain streaks and grey skies,
  night stars and headlight glow, a giant low sunset sun.
- **120 medals** = 20 circuits × 6 (finish, podium, win, S-grade corner,
  item hit, beat the par lap), saved in `localStorage`, counted on the
  cover and dotted onto every circuit card.
- **3 laps** with a huge **LAP x/3 counter**, live **POS x/12**, 12-kart
  standings strip, race timer, best lap, corner score, final-lap fanfare
  and wrong-way warning. **Live minimap** plots all 12 karts on the real
  circuit outline with named-corner ticks.
- **4 archipelago items** from glowing `?` boxes (8 rows per lap,
  comeback-weighted rolls): 🌶 **Sambal Turbo** chili boost, 🥥 **Perisai
  Kelapa** coconut shield, 🍌 **Kulit Pisang** banana-peel drop, 💣
  **Meriam Kelapa** homing coconut cannon. AI rivals pick up and fire
  them too.
- **Drift Turbo Cabai**: hold DRIFT through a corner to charge blue →
  gold turbo. **Slipstream** boosts behind rivals, off-road slowdown,
  spin-outs from peels and coconuts, shield blocks, kart-to-kart bumps,
  3-2-1-GO countdown with starting lights, and a **podium finish** with
  confetti, full results and cup standings.
- **Procedural WebAudio** — engine that tracks your speed, drift screech,
  item jingles, grade-S arpeggio, boost roar, countdown beeps, finish
  fanfare. Zero audio files.
- **EN primary with one-tap ID toggle**, fullscreen, pause, mute, big
  touch buttons on phones, full keyboard on desktop.

## How to play

| Action | Keyboard | Touch |
|---|---|---|
| Steer | ← → or A / D | ◀ ▶ buttons |
| Accelerate / brake | ↑ ↓ or W / S | GAS / REM |
| Drift (charge turbo) | SHIFT or K + steer | DRIFT + steer |
| Use item | SPACE / J / X | ITEM |
| Circuits / drivers menu | C / D | tap the cover buttons |
| Pause · mute · language | P · M · L | ❚❚ · ♪ · EN/ID |

Drift the named corners clean — stay on the apex line, carry your speed,
keep it on the tarmac — and the S-grade turbo is yours. Release a drift
after the meter turns **gold** for the longest boost. Leaders get
defensive items, stragglers get spicy ones — nobody is ever out of the
cup.

## Run it

```sh
node serve.ts            # http://localhost:8080 — play in any browser
node main.ts             # build the make.fun dossier into /output
```

No dependencies, no build step, no assets: the whole game is one canvas
file (`game/src/game.js`, ~2,400 lines) generating all 20 circuits, 128
named corners, 16 drivers and every lantern, terrace, palm, kart and
coconut procedurally. Screenshot poses live at
`?shot=cover|circuits|race|finish` and render through the exact same
simulation and renderer as live play.

## Structure

```
game/index.html        shell: canvas, touch buttons, EN/ID · mute · pause · fullscreen
game/src/game.js       20 circuits, 128 named corners + grades, 16 drivers,
                       20-round cup, 4 weathers, 120 medals, physics, AI,
                       items, drift, audio, HUD, minimap, podium
screenshots/           cover grid · 20-circuit menu · S-grade race · cup podium
main.ts / serve.ts     dossier builder / local play-test server
vendor/makefun-game.ts vendored dossier builder (unmodified)
```

*BALAP NUSA GRAND CUP — 128 corners, one champion.*
