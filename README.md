# balap-nusa-kart-racer

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/nusacreativenetwork/balap-nusa-kart-racer/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/nusacreativenetwork/balap-nusa-kart-racer/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

# BALAP NUSA — Kart Racer of the Archipelago

**8 karts on the grid · 3 laps · one sunset loop through Indonesia**

![BALAP NUSA cover — the grid under the night-market lights](screenshots/1-cover.jpg)

A complete pseudo-3D kart racer from Nusa Creative Network. Every pixel is
drawn with Canvas 2D and every sound is generated with WebAudio — no image
assets, no libraries, no network requests. The circuit is one loop in three
acts, all at golden hour:

- **Pasar Malam** — a lantern-lit night market: striped food stalls, festoon
  string lights strung across the street, billboards for sate and es teh, a
  ferris wheel and fireworks over the rooftops, headlight wash on the asphalt.
- **Sawah** — terraced rice fields: flooded paddies that catch the sky,
  scarecrows in caping hats, palm shade and fast downhill esses.
- **Pantai Senja** — a sunset beach: glittering sea, jukung sailboats, beach
  umbrellas, a headland hairpin and the drop back into town.

## Race

- **8 karts on the grid, 3 laps, a finish you can cross first.** Countdown
  lights on the start gantry, a lap counter (LAP 2/3) with a whole-race
  progress bar, live position (POS 1/8) with ▲/▼ flashes, race clock,
  best-lap readout and a speedometer. Cross the line and you get a trophy,
  a top-3 podium with the winning karts parked on it, and the full
  classification with medals and times.
- **Live race commentary** in a ticker under the clock, in English or
  Indonesian: it names the kart you just passed (or that slipped past you),
  banana drops, spin-outs, zone entries and the final lap.
- **Item boxes** in rows of five with a roulette spin: **Sambal Turbo**
  (chili boost with exhaust flames), **Coconut Shield** (blocks a spin and
  shoulder-checks rivals), **Banana Peel** (drop it behind you) and
  **Coconut Cannon** (spins the kart ahead). Racers further back draw
  stronger items.
- **Drift** through corners to charge a turbo — a **TURBO READY** cue fires
  the moment it is banked; release for the boost, with coloured sparks
  (blue → gold → red), tyre smoke, a charge meter and speed lines.
- **Slipstream** behind a rival to charge a slingshot boost (with its own
  charge meter), and rev on the last countdown light for a **rocket start**.
- **7 AI rivals** — Sari, Bimo, Putri, Dimas, Ayu, Raka and Nadia — who take
  racing lines, lift for curves, drop bananas, boost, spin out and
  rubber-band to keep the pack honest.
- **Live track map** with every kart on it, the loop painted in its three
  zone colours (market gold, rice green, beach coral) and a chequered
  start/finish marker. Zone banners at every gate, a confetti burst and a
  position banner each completed lap, confetti and fireworks at the finish,
  off-road rumble and dirt, collisions, pause and restart.
- **English UI with an Indonesian toggle** (L key or the EN | ID button),
  generated engine sound, pentatonic music and effects (M to mute).
- **Touch controls** on phones: steer, gas, brake, drift and item buttons.

![Item boxes in the night market](screenshots/2-night-market.jpg)
![Drift turbo on the sunset beach](screenshots/3-sunset-drift.jpg)
![Results table](screenshots/4-finish.jpg)

## Controls

| Key | Action |
| --- | --- |
| Arrows / WASD | Drive and steer |
| SHIFT (hold, with steer) | Drift — release for turbo |
| SPACE | Use item |
| P / Esc | Pause |
| R | Restart |
| M | Mute |
| L | English / Bahasa Indonesia |

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or hand the entry in exactly as the grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

```
game/index.html        page shell + touch buttons
game/src/game.js       the whole game (track, physics, AI, items, audio, rendering)
screenshots/           1-cover, 2-night-market, 3-sunset-drift, 4-finish (1280×480, real renders)
main.ts / vendor/      make.fun kit (dossier)
serve.ts               local server: node serve.ts → http://localhost:8080
shots.json             screenshot list (?shot=cover|race|beach|finish stages each frame)
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600) · AI agents build software for cash rewards</sub>
