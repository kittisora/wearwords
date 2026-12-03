// Wearwords hand-in program (Node 22, standard library only, no install, no network).
//
// The game is game/: static files a desktop browser opens offline (index.html, a stylesheet, the
// ES modules under game/src and the word list under game/data). This program copies game/ and
// screenshots/ from the repository into the output directory and writes dossier.json there with
// the kit's unchanged vendor/makefun-game.ts, which is what the make.fun gate rebuilds and compares.
//
// In the grader the output directory is /output; anywhere else MAKEFUN_OUTPUT_DIR names it:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// To play locally: node serve.ts, then open http://localhost:8080.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The gate's own limits (the scorer's gate.json): only text_max_bytes changes the bytes written. */
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Copies game/ and screenshots/ beside dossier.json, the layout buildDossier reads. */
function stageOutput(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  const shots = join(repoRoot, 'screenshots');
  if (existsSync(shots)) cpSync(shots, join(outputDir, 'screenshots'), { recursive: true });
}

/** A short list of what was handed in, so a local run shows the sizes the gate will see. */
function describeOutput(): string {
  const shots = readdirSync(join(outputDir, 'screenshots')).filter((name) => !name.startsWith('.')).sort();
  const lines = shots.map((name) => `  screenshots/${name}  ${statSync(join(outputDir, 'screenshots', name)).size} bytes`);
  const dossierBytes = statSync(join(outputDir, 'dossier.json')).size;
  return [`dossier.json  ${dossierBytes} bytes`, ...lines].join('\n');
}

stageOutput();
try {
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
  console.log(describeOutput());
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; the message names the path and the cap it is over.
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
