// Sunpatch Farm — the hand-in program (Node 22, standard library only).
//
// It copies game/ and screenshots/ from beside this file into the output
// directory and writes /output/dossier.json, the summary the judge reads,
// with buildDossier from vendor/makefun-game.ts (the kit's copy, unchanged).
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const gameDir = join(repoRoot, 'game');
const shotsDir = join(repoRoot, 'screenshots');
if (!existsSync(gameDir)) throw new Error('sunpatch farm: game/ is missing from the repository');
if (!existsSync(shotsDir)) throw new Error('sunpatch farm: screenshots/ is missing from the repository');

// Clear only the entries INSIDE the output directory. The grader mounts
// /output itself: removing, recreating or chmodding it fails.
if (!existsSync(out)) mkdirSync(out, { recursive: true });
for (const entry of readdirSync(out)) {
  rmSync(join(out, entry), { recursive: true, force: true });
}

cpSync(gameDir, join(out, 'game'), { recursive: true });
cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });

/** Count the files and bytes under `dir`, for the refusal report. */
function countGameEntries(dir) {
  let entries = 0;
  let bytes = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    entries += 1;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub = countGameEntries(path);
      entries += sub.entries;
      bytes += sub.bytes;
    } else if (entry.isFile()) {
      bytes += lstatSync(path).size;
    }
  }
  return { entries, bytes };
}

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files, in
// all, or a path under game/ over 1000 bytes).
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: GAME_PATH_MAX_BYTES,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const index = join(gameDir, 'index.html');
  const notes = [];
  if (existsSync(index) && lstatSync(index).size > INDEX_HTML_MAX_BYTES) {
    notes.push(`game/index.html is over ${INDEX_HTML_MAX_BYTES} bytes`);
  }
  const counted = countGameEntries(gameDir);
  if (counted.entries > caps.game_max_files) notes.push(`game/ has ${counted.entries} entries (max ${caps.game_max_files})`);
  if (counted.bytes > caps.game_max_bytes) notes.push(`game/ is ${counted.bytes} bytes (max ${caps.game_max_bytes})`);
  console.error(`sunpatch farm: no dossier.json written: ${err.message}${notes.length ? ` — ${notes.join('; ')}` : ''}`);
  process.exitCode = 1;
}
