// BALAP NUSA: Pasar Malam → Sawah → Pantai Senja — 8 Kart, 3 Lap,
// Drift Turbo Cabai, 4 Item, 7 Rival AI, Minimap + Lap Counter
// ----------------------------------------------------------------------------
// Entry program for the make.fun kart-racer bounty. It copies the static
// game (game/index.html + game/src/game.js, a dependency-free pseudo-3D
// Canvas kart racer: 8 karts on the grid, 3 laps through a lantern night
// market, flooded rice terraces and a sunset beach, 4 archipelago items,
// chili drift turbos, slipstream, 7 AI rivals, live minimap + lap counter,
// EN/ID UI, touch controls and procedural WebAudio) plus its four
// screenshots into the output directory, then writes dossier.json with the
// vendored buildDossier so the handed-in dossier matches exactly what the
// scorer recomputes.
//
//   node main.ts                          → writes to /output
//   MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log('BALAP NUSA dossier written to ' + join(outDir, 'dossier.json') +
  ' (' + dossier.length + ' bytes)');
