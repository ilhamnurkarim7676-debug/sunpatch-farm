// Sunpatch Farm — hand-in entry point. Runs on plain Node 22, no deps.
//
// It gathers the playable game and its screenshots into the folder the
// grader reads, then asks the kit's dossier builder to describe the
// result in dossier.json. When you run it yourself, point
// MAKEFUN_OUTPUT_DIR at a scratch folder instead of /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import {
  cpSync, existsSync, lstatSync, mkdirSync, readdirSync, rmSync, writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES,
} from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const gameSrc = join(root, 'game');
const shotsSrc = join(root, 'screenshots');
if (!existsSync(gameSrc)) throw new Error('sunpatch farm: no game/ folder beside main.ts');
if (!existsSync(shotsSrc)) throw new Error('sunpatch farm: no screenshots/ folder beside main.ts');

// Empty the output folder's contents, not the folder itself: the grader
// mounts /output, so deleting or recreating it would break the hand-in.
if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });
for (const name of readdirSync(outDir)) {
  rmSync(join(outDir, name), { recursive: true, force: true });
}

cpSync(gameSrc, join(outDir, 'game'), { recursive: true });
cpSync(shotsSrc, join(outDir, 'screenshots'), { recursive: true });

/** Walk `dir` and total up how many entries and bytes it holds. */
function tally(dir) {
  let files = 0;
  let bytes = 0;
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    files += 1;
    const p = join(dir, ent.name);
    if (ent.isDirectory()) {
      const inner = tally(p);
      files += inner.files;
      bytes += inner.bytes;
    } else if (ent.isFile()) {
      bytes += lstatSync(p).size;
    }
  }
  return { files, bytes };
}

// Caps the scorer enforces. Only text_max_bytes shapes the dossier's
// bytes; the rest refuse entries the scorer would refuse — too many
// screenshots, one too big, too many game files, too many game bytes,
// or a game path longer than the scorer allows.
const limits = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: GAME_PATH_MAX_BYTES,
};

try {
  const built = buildDossier(outDir, limits);
  writeFileSync(join(outDir, 'dossier.json'), built);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const indexFile = join(gameSrc, 'index.html');
  const hints = [];
  if (existsSync(indexFile) && lstatSync(indexFile).size > INDEX_HTML_MAX_BYTES) {
    hints.push(`game/index.html exceeds ${INDEX_HTML_MAX_BYTES} bytes`);
  }
  const counted = tally(gameSrc);
  if (counted.files > limits.game_max_files) hints.push(`game/ holds ${counted.files} entries (max ${limits.game_max_files})`);
  if (counted.bytes > limits.game_max_bytes) hints.push(`game/ weighs ${counted.bytes} bytes (max ${limits.game_max_bytes})`);
  console.error(`sunpatch farm: dossier.json was not written: ${err.message}${hints.length ? ` — ${hints.join('; ')}` : ''}`);
  process.exitCode = 1;
}
