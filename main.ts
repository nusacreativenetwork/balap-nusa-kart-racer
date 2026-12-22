// BALAP NUSA — Kart Racer of the Archipelago (Node 22, standard library only).
//
// The game itself is the game/ folder next to this file: plain static files
// (game/index.html plus one script) that a desktop browser loads offline —
// no libraries, no network requests. This program is the hand-in step: it
// copies game/ and screenshots/ into the output directory and writes
// dossier.json, the summary the judge reads, using the vendored make.fun
// library in vendor/.
//
// What is in the game: a complete pseudo-3D kart racer on one sunset loop
// through Indonesia — a lantern-lit night market, terraced rice fields and
// a beach at golden hour. Eight karts on the grid, three laps, item boxes
// (sambal turbo, coconut shield, banana peel, coconut cannon), drift-charged
// turbo, slipstream, seven AI rivals with rubber-banding, a live track map,
// lap counter, positions, best-lap timing, EN/ID commentary and UI, a finish
// line, and a trophy podium with the full results table. Keyboard and touch
// controls; engine, music and effects are all generated with WebAudio.
//
// Play locally:   node serve.ts        → http://localhost:8080
// Hand in locally (MAKEFUN_OUTPUT_DIR stands in for /output):
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });
cpSync(join(here, 'game'), join(outputDir, 'game'), { recursive: true });

const shotsDir = join(here, 'screenshots');
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(shotsDir)) {
  cpSync(shotsDir, join(outputDir, 'screenshots'), { recursive: true });
}

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log('BALAP NUSA: game/, screenshots/ and dossier.json written to', outputDir);
