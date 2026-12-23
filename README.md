# balap-nusa-kart-racer
[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/nusacreativenetwork/balap-nusa-kart-racer/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/nusacreativenetwork/balap-nusa-kart-racer/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

# BALAP NUSA — Kart Racer of the Archipelago

![BALAP NUSA cover — the 8-kart grid under the night-market gantry at sunset](screenshots/1-cover.jpg)

A complete pseudo-3D kart racer drawn entirely with Canvas 2D code — no
libraries, no image or audio assets, no network. One sunset circuit loops
through **3 acts** of the Indonesian archipelago, and **8 karts** fight over
**3 laps** for the trophy.

## The circuit: one lap, three sunsets

1. **Pasar Malam (Night Market)** — lantern poles, striped warung food stalls
   with goods on the counter, festoon light strings over the road, a turning
   ferris wheel, fireworks, and lit rooftops under an indigo dusk.
2. **Sawah (Rice Terraces)** — flooded paddies mirroring the sky, terrace
   bands on the horizon, scarecrows in caping hats, palms, thatched huts and
   S-curves that climb and drop.
3. **Pantai Senja (Sunset Beach)** — a sparkling sea, jukung outrigger boats
   bobbing offshore, beach umbrellas, tiki torches, wet-sand foam edges and a
   headland hairpin that begs for a drift.

Banner arches mark each act transition, the sky palette cross-fades as you
race, and a volcano silhouette drifts by with parallax. Every object is
procedural: lanterns sway, torch flames flicker, palm fronds wave, boats bob.

## Racing systems

- **8 karts on the grid** — you start P6 of 8 against 7 named AI rivals
  (Sari, Bima, Dewi, Raka, Putri, Joko, Laras), each with their own colours,
  skill, aggression and racing line. Gentle rubber-banding keeps the pack
  honest; AI dodge karts and banana peels, take the inside of corners, and
  use items with intent (boosts on straights, shields when threatened, peels
  when chased, cannons when a target is in range).
- **Countdown gantry + rocket start** — punch the throttle in the last beat
  before GO for a launch boost; hold it from the first light and the engine
  bogs down.
- **Drift turbo** — hold drift while steering through a corner: sparks go
  yellow → cyan → orange as the charge builds, a "TURBO READY" cue appears,
  and releasing fires the boost.
- **Slipstream** — sit in a rival's wake to fill the meter, then slingshot
  past with a boost.
- **4 archipelago items** from floating `?` boxes (with a roulette spin and
  position-weighted odds — the back of the pack gets the good stuff):
  - 🌶 **Sambal Turbo** — a fiery boost with exhaust flames and speed lines.
  - 🥥 **Coconut Shield** (Perisai Kelapa) — a bubble that eats one hit.
  - 🍌 **Banana Peel** (Kulit Pisang) — drop a spin-out trap behind you.
  - 🎯 **Coconut Cannon** (Meriam Kelapa) — a homing coconut that spins the
    kart ahead.
- **Full race HUD** — LAP x/3 with a race-progress bar, race clock and best
  lap, POS x/8 with green/red overtake flashes, speedometer, item slot with
  icon + name, slipstream meter, drift cue, live **minimap** with every kart
  as a coloured dot, act banners, and short race commentary ("What a move!
  Up to P3!").
- **Finish** — podium ceremony with trophy, confetti, and the full 8-racer
  classification table with times. AI keep finishing behind the panel, so
  the table fills in live.
- **Bilingual UI** — English by default, one tap (or `L`) switches every
  label, banner and commentary line to Bahasa Indonesia.
- **Procedural WebAudio** — engine hum that follows your speed, a
  pentatonic gamelan-flavoured music loop with a gong pulse, and SFX for
  countdown, items, drift, hits, laps and the finish fanfare. Starts after
  your first input; `M` or the ♪ button mutes.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Steer | ← → or A / D | ◀ ▶ buttons |
| Accelerate / brake | ↑ ↓ or W / S | GAS / REM buttons |
| Drift (hold in corners) | SHIFT or SPACE | DRIFT button |
| Use item | E or ENTER | ITEM button |
| Language EN/ID | L | EN/ID button |
| Mute · Pause · Fullscreen | M · P | ♪ · ❚❚ · ⛶ buttons |

The game is full-screen and landscape-first: the canvas resizes to any
screen, touch buttons hug the edges so they never cover the road, and a
rotate hint appears in portrait.

## How to play

Press ENTER or tap to start. Time your throttle for the rocket start, hunt
the `?` boxes, drift the sawah S-curves and the beach hairpin to charge
turbos, draft rivals on the straights, and spend items where they hurt
most. Three laps, eight karts, one sunset — finish on the podium.

## Running it

```sh
node serve.ts        # play locally at http://localhost:8080
node main.ts         # build the make.fun entry (game/ + screenshots/ + dossier.json)
```

Screenshot scenes render deterministically from the real game code:
`?shot=cover`, `?shot=race`, `?shot=beach`, `?shot=finish`.

## Tech notes

- `game/index.html` + `game/src/game.js` — the whole game (~2,500 lines):
  segment-projection pseudo-3D road with hills and curvature, procedural
  sprites for every roadside object and kart, particle sparks/smoke/confetti,
  fireworks, and the systems above. No dependencies, works offline.
- `main.ts` copies `game/` and `screenshots/` to `MAKEFUN_OUTPUT_DIR`
  (default `/output`) and writes `dossier.json` via the vendored
  `vendor/makefun-game.ts` `buildDossier`.
- Verified headlessly: syntax check, a full simulated race (all 7 AI finish
  3 laps, no NaNs), dossier build, and the four screenshots rendered by
  running the actual game code on a headless canvas.
