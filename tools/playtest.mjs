// Plays Wearwords start to finish in headless Chrome with real key presses and mouse clicks, and
// checks what the page shows at each step: the title sheet, typing, refusals, erasing, a hint,
// typing with the mouse, the menu, the rules, a full page and its end sheet, retyping, and
// pulling a page out early. Exits 1 on the first check that fails. Development tool.
//
//   node tools/playtest.mjs [--chrome <path>]
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { DEFAULT_CHROME, openChrome, serveDirectory } from './chrome.mjs';

const repo = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
const chromeAt = args.indexOf('--chrome');
const server = await serveDirectory(join(repo, 'game'));
const chrome = await openChrome({ chromePath: chromeAt === -1 ? DEFAULT_CHROME : args[chromeAt + 1] });
const pause = (ms) => new Promise((wait) => setTimeout(wait, ms));

const KEYS = {
  Enter: { code: 'Enter', keyCode: 13, text: '\r' },
  Backspace: { code: 'Backspace', keyCode: 8 },
  Tab: { code: 'Tab', keyCode: 9 },
  Escape: { code: 'Escape', keyCode: 27 },
  '?': { code: 'Slash', keyCode: 191, text: '?', modifiers: 8 },
};

async function press(key) {
  const known = KEYS[key];
  const info = known ?? { code: `Key${key.toUpperCase()}`, keyCode: key.toUpperCase().charCodeAt(0), text: key };
  const base = { key, code: info.code, windowsVirtualKeyCode: info.keyCode, nativeVirtualKeyCode: info.keyCode, modifiers: info.modifiers ?? 0 };
  await chrome.send('Input.dispatchKeyEvent', { type: 'keyDown', ...base, text: info.text });
  await chrome.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
  await pause(25);
}

async function typeText(word) {
  for (const letter of word) await press(letter);
}

async function click(selector) {
  const box = await chrome.evaluate(`(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  for (const type of ['mousePressed', 'mouseReleased']) {
    await chrome.send('Input.dispatchMouseEvent', { type, x: box.x, y: box.y, button: 'left', clickCount: 1 });
  }
  await pause(40);
}

const text = (selector) => chrome.evaluate(`document.querySelector(${JSON.stringify(selector)})?.textContent ?? ''`);
const overlayShown = () => chrome.evaluate(`!document.getElementById('overlay').hidden`);

let checks = 0;
async function expect(label, condition) {
  checks += 1;
  if (!(await condition())) {
    console.error(`FAIL: ${label}`);
    console.error(`  feedback: ${await text('#feedback')}`);
    chrome.close();
    server.close();
    setTimeout(() => process.exit(1), 600);
    throw new Error(label);
  }
  console.log(`ok   ${label}`);
}

await chrome.send('Page.navigate', { url: `http://127.0.0.1:${server.port}/index.html?seed=8` });
await chrome.waitFor(`document.querySelector('.big-button') !== null`);

await expect('the title sheet shows the rules', async () => (await text('.howto')).includes('Keys wear out'));
await press('Enter');
await expect('Enter rolls in a sheet', async () => !(await overlayShown()));
await expect('the rules card stays on screen', async () => (await text('#rules-card')).includes('Fill all 10 lines'));

await typeText('shadow');
await expect('the line shows the typed word', async () => (await text('.line.current .line-word')).includes('SHADOW'));
await expect('the live preview scores it', async () => (await text('#feedback')).includes('would score 144'));
await press('Enter');
await expect('SHADOW scores 144 (gold S and H)', async () => (await text('#stat-score')) === '144');
await expect('the strike report names the word', async () => (await text('.report-word')) === 'SHADOW');

await typeText('xq');
await press('Enter');
await expect('a two-letter word is refused', async () => (await text('#feedback')).includes('3 letters or more'));
await press('Backspace');
await press('Backspace');
await typeText('zzzz');
await expect('a fourth Z is refused: the key has 3 notches', async () => (await text('#feedback')).includes('no notch left for another Z'));
await press('Enter');
await expect('ZZZ is not a word and wears nothing', async () => (await text('#feedback')).includes("isn't in the dictionary"));
for (let index = 0; index < 3; index += 1) await press('Backspace');
await expect('erasing empties the line', async () => (await text('.line.current .line-word')).trim() === '');

for (const letter of 'planet') await click(`.key[data-letter="${letter}"]`);
await click('#button-strike');
await expect('PLANET typed with the mouse and struck with the lever', async () => (await text('#stat-score')) === '180');

await press('Tab');
await expect('Tab shows a hint', async () => (await text('.hint-box')).includes('letters'));
await expect('the hint count drops', async () => (await text('#hint-count')).startsWith('2 left'));

await press('Escape');
await expect('Esc opens the menu', async () => (await text('.menu')).includes('Paused'));
await press('Escape');
await expect('Esc again goes back to the page', async () => !(await overlayShown()));
await press('?');
await expect('? shows the rules', async () => (await text('.howto')).includes('Back to the page'));
await press('Enter');
await expect('Enter returns to the page', async () => !(await overlayShown()));

for (const word of ['stormy', 'quick', 'ghost', 'chimney', 'blizzard', 'jump', 'pluck']) {
  await typeText(word);
  await press('Enter');
}
await expect('GHOST cracked the O key', async () => chrome.evaluate(`document.querySelector('.key[data-letter="o"]').classList.contains('cracked')`));
await typeText('o');
await expect('a cracked key refuses its letter', async () => (await text('#feedback')).includes('The O key is cracked'));
await typeText('brew');
await press('Enter');
await chrome.waitFor(`document.querySelector('.endcard') !== null`, 4000);
await expect('the end sheet appears after line 10', async () => (await text('.endcard')).includes('Page complete'));
await expect('a full page doubles: 1,660', async () => (await text('.end-total')) === '1,660');
await expect('the end sheet gives a title', async () => (await text('.rank-stamp')) === 'Novelist');

await press('r');
await expect('R retypes the same typewriter', async () => !(await overlayShown()) && (await text('#machine-tag')).includes('0008') && (await text('#stat-score')) === '0');
await typeText('cat');
await press('Enter');
await click('#button-pull');
await chrome.waitFor(`document.querySelector('.endcard') !== null`, 3000);
await expect('pulling the page out ends it early', async () => (await text('.end-reason')).includes('pulled out early'));
await expect('an early page is not doubled', async () => (await text('.end-total')) === '9');
await press('Enter');
await expect('Enter on the end sheet starts a new typewriter', async () => !(await overlayShown()) && (await text('#stat-score')) === '0');

if (chrome.errors.length > 0) {
  console.error('page errors:\n  ' + chrome.errors.join('\n  '));
  process.exitCode = 1;
}
console.log(`${checks} checks passed`);
chrome.close();
server.close();
setTimeout(() => process.exit(process.exitCode ?? 0), 600);
