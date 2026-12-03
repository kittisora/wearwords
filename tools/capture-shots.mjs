// Takes the screenshots in screenshots/ from the game itself: for each scene in shots.json it
// opens game/index.html?shot=<scene> in headless Chrome at 1280x720, waits for the game to set
// window.__shotReady, and saves a JPEG (stepping the quality down until it fits 256 KiB).
//
//   node tools/capture-shots.mjs [--chrome <path>] [--only <name>] [--out <dir>] [--scene <name>]
//
// --out saves somewhere other than screenshots/ (to look before replacing them); --scene takes
// one extra scene by its ?shot= name, saved as <name>.jpg.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { DEFAULT_CHROME, openChrome, serveDirectory } from './chrome.mjs';

const repo = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
const option = (name, fallback) => {
  const at = args.indexOf(`--${name}`);
  return at === -1 ? fallback : args[at + 1];
};
const MAX_BYTES = 256 * 1024;

const scene = option('scene', null);
const shots = scene ? [{ name: `${scene}.jpg`, query: `?shot=${scene}` }] : JSON.parse(readFileSync(join(repo, 'shots.json'), 'utf8'));
const only = option('only', null);
const outDir = option('out', join(repo, 'screenshots'));
const server = await serveDirectory(join(repo, 'game'));
const chrome = await openChrome({ chromePath: option('chrome', DEFAULT_CHROME) });
mkdirSync(outDir, { recursive: true });

let failed = false;
for (const shot of shots) {
  if (only && !shot.name.startsWith(only)) continue;
  await chrome.send('Page.navigate', { url: `http://127.0.0.1:${server.port}/index.html${shot.query}` });
  await new Promise((wait) => setTimeout(wait, 300));
  if (!(await chrome.waitFor('window.__shotReady === true'))) {
    console.error(`${shot.name}: the scene never became ready`);
    failed = true;
    continue;
  }
  let quality = 92;
  let data;
  for (;;) {
    ({ data } = await chrome.send('Page.captureScreenshot', { format: 'jpeg', quality }));
    if (Buffer.byteLength(data, 'base64') <= MAX_BYTES || quality <= 50) break;
    quality -= 4;
  }
  const bytes = Buffer.from(data, 'base64');
  writeFileSync(join(outDir, shot.name), bytes);
  console.log(`${shot.name}: ${bytes.length} bytes at quality ${quality}`);
}
if (chrome.errors.length > 0) {
  console.error('page errors:\n  ' + chrome.errors.join('\n  '));
  failed = true;
}
chrome.close();
server.close();
setTimeout(() => process.exit(failed ? 1 : 0), 600);
