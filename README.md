# BALAP NUSA: Pasar Malam → Sawah → Pantai Senja — 8 Kart, 3 Lap, Drift Turbo Cabai, 4 Item, 7 Rival AI, Minimap + Lap Counter

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/nusacreativenetwork/balap-nusa-kart-racer/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/nusacreativenetwork/balap-nusa-kart-racer/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**One lap, three worlds.** A pseudo-3D kart racer where a single continuous
road runs from a lantern-lit **Pasar Malam** (night market: warung stalls,
neon SATE/KOPI signs, ferris wheel), through flooded **Sawah** rice terraces
under a smoking volcano, and out along **Pantai Senja** (sunset beach: giant
low sun, glittering sea, fishing boats, leaning palms) — palettes melting
into each other segment by segment, never popping.

## The numbers, up front

- **8 karts on a staggered starting grid** — you start P8; the comeback is
  the game. **7 named AI rivals** (Sinta of Bali, Bimo, Dewi, Raka, Putri,
  Agus, Maya of Papua) each with their own skill, aggression, racing line,
  peel-dodging and gentle rubber-banding. They pick up and fire items too.
- **3 laps** with a huge **LAP x/3 counter**, live **POS x/8**, standings
  strip, race timer, best lap, final-lap fanfare and wrong-way warning.
- **Live minimap** plotting all 8 karts on the real track outline, with
  zone markers for Pasar Malam / Sawah / Pantai Senja.
- **4 archipelago items** from glowing `?` boxes (8 rows per lap, comeback-
  weighted rolls): 🌶 **Sambal Turbo** chili boost, 🥥 **Perisai Kelapa**
  coconut shield, 🍌 **Kulit Pisang** banana-peel drop, 💣 **Meriam Kelapa**
  homing coconut cannon.
- **Drift Turbo Cabai**: hold DRIFT through a corner to charge blue → gold
  turbo, released as a fiery boost with tyre sparks and a charge meter.
- **Slipstream** boosts behind rivals, off-road slowdown in mud and sand,
  spin-outs from peels and coconuts, shield blocks, kart-to-kart bumps,
  3-2-1-GO countdown with starting lights, and a **podium finish** with
  confetti, full standings, total time and best lap.
- **Procedural WebAudio** — engine that tracks your speed, drift, item
  jingles, boost roar, countdown beeps, finish fanfare. Zero audio files.
- **EN primary with one-tap ID toggle**, fullscreen, pause, mute, big touch
  buttons on phones, full keyboard on desktop. Pick from 4 karts on the
  cover grid before you race.

## How to play

| Action | Keyboard | Touch |
|---|---|---|
| Steer | ← → or A / D | ◀ ▶ buttons |
| Accelerate / brake | ↑ ↓ or W / S | GAS / REM |
| Drift (charge turbo) | SHIFT or K + steer | DRIFT + steer |
| Use item | SPACE / J / X | ITEM |
| Pause · mute · language | P · M · L | ❚❚ · ♪ · EN/ID |

Release a drift after the meter turns **gold** for the longest turbo.
Sit in a rival's slipstream for a free boost. Leaders get defensive items,
stragglers get spicy ones — nobody is ever out of the race.

## Run it

```sh
node serve.ts            # http://localhost:8080 — play in any browser
node main.ts             # build the make.fun dossier into /output
```

No dependencies, no build step, no assets: the whole game is one canvas
file (`game/src/game.js`, ~2,000 lines) drawing every lantern, terrace,
palm, kart and coconut procedurally. Screenshot poses live at
`?shot=cover|race|beach|finish` and render through the exact same
simulation and renderer as live play.

## Structure

```
game/index.html        shell: canvas, touch buttons, EN/ID · mute · pause · fullscreen
game/src/game.js       track, physics, AI, items, drift, audio, HUD, minimap, podium
screenshots/           cover grid · night market · sunset drift · podium finish
main.ts / serve.ts     dossier builder / local play-test server
vendor/makefun-game.ts vendored dossier builder (unmodified)
```

*BALAP NUSA — from the night market to the sunset, flat out.*
