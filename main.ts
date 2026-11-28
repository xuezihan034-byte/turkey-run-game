// Turkey Run — Escape Thanksgiving Dinner (make.fun bounty turkey-run-game-01).
// Entry program (Node 22, standard library only): copies game/ and
// screenshots/ from beside this file to /output and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts,
// exactly as the kit starter's main.ts does. Outside the grader,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Deterministic: the dossier is built from the copied files alone, so two
// runs write byte-identical dossier.json. The game itself is an original
// build (not the kit's starter Turkey Dodge): a turkey outruns a farmer
// across the farmyard and into the kitchen, dodging rolling ovens and
// flying carving knives, jumping, dashing, hiding in bushes, chaining
// pickup combos, and escaping through the back-door gate after 75s.
// This file's own lines below the imports are the entry's hand-in logic;
// the dossier's text (title, description, features) comes from the game
// sources themselves, which buildDossier reads from the output directory.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
// Drop any stale copy from an earlier run so a deleted game file or
// screenshot can never survive into the handed-in output.
rmSync(join(out, 'game'), { recursive: true, force: true });
rmSync(join(out, 'screenshots'), { recursive: true, force: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes
// the bytes; the others refuse an entry the scorer would refuse (more than
// 4 screenshots or one over 256 KiB; more than 993 files in game/ or
// 48 MiB of game files, in all, or a path under game/ over 1000 bytes).
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);

console.log('wrote ' + join(out, 'dossier.json'));
console.log('game: Turkey Run — Escape Thanksgiving Dinner (turkey-run-game-01)');
