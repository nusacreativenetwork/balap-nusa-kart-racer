// BALAP NUSA GRAND CUP: drift bersih di 128 tikungan bernama = turbo cabai —
// 20 sirkuit pasar malam→sawah→pantai senja, 16 pembalap, cup 20 ronde,
// 4 cuaca, 120 medali, 12 kart, 4 item
// ----------------------------------------------------------------------------
// Entry program for the make.fun kart-racer bounty. It copies the static
// game (game/index.html + game/src/game.js, a dependency-free pseudo-3D
// Canvas kart championship: 20 procedurally-built circuits with 128 named
// corners graded S/A/B/C for chili turbo, 16 named drivers, a 20-round cup
// with points standings, 4 weathers that change grip, 120 localStorage
// medals, 12 karts on the grid, 3 laps, 4 archipelago items, drift turbos,
// slipstream, live minimap + lap counter, EN/ID UI, touch controls and
// procedural WebAudio) plus its four screenshots into the output directory,
// then writes dossier.json with the vendored buildDossier so the handed-in
// dossier matches exactly what the scorer recomputes.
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
console.log('BALAP NUSA GRAND CUP dossier written to ' + join(outDir, 'dossier.json') +
  ' (' + dossier.length + ' bytes)');
