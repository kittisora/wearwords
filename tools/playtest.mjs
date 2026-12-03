// Plays a whole Wearwords manuscript in headless Chrome with real key presses and mouse clicks,
// and checks what the screen shows at each step: the title sheet, typing and scoring, refusals,
// typing with the mouse, a hint, the menu, the rules, ghost letters, the editor's verdict and the
// next page, a refused ghost, sliding the carriage, the published last sheet, retyping, and a
// page pulled out short of its quota. Exits 1 on the first check that fails. Development tool.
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

/** The manuscript the screenshots use, on typewriter No. 9 (see game/src/shots.js). */
const PAGES = [
  ['cathedral', 'bothering', 'chorusing', 'jellyfish', 'belly', 'jelly', 'teddy', 'exam', 'swamp', 'soap'],
  ['shower', 'flower', 'gathering', 'perching', 'lurching', 'marching', 'chimp', 'dizzy', 'bibs', 'kids'],
  ['chunky', 'bomb', 'daughters', 'damp', 'jazzy', 'pack', 'fact', 'valid', 'faxing', 'bind'],
];

const KEYS = {
  Enter: { code: 'Enter', keyCode: 13, text: '\r' },
  Backspace: { code: 'Backspace', keyCode: 8 },
  Tab: { code: 'Tab', keyCode: 9 },
  Escape: { code: 'Escape', keyCode: 27 },
  ArrowLeft: { code: 'ArrowLeft', keyCode: 37 },
  ArrowRight: { code: 'ArrowRight', keyCode: 39 },
  '?': { code: 'Slash', keyCode: 191, text: '?', modifiers: 8 },
};

async function press(key) {
  const known = KEYS[key];
  const info = known ?? { code: `Key${key.toUpperCase()}`, keyCode: key.toUpperCase().charCodeAt(0), text: key };
  const base = { key, code: info.code, windowsVirtualKeyCode: info.keyCode, nativeVirtualKeyCode: info.keyCode, modifiers: info.modifiers ?? 0 };
  await chrome.send('Input.dispatchKeyEvent', { type: 'keyDown', ...base, text: info.text });
  await chrome.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
  await pause(20);
}

async function typeText(word) {
  for (const letter of word) await press(letter);
}

async function strikeAll(words) {
  for (const word of words) {
    await typeText(word);
    await press('Enter');
  }
}

async function click(selector) {
  const box = await chrome.evaluate(`(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  for (const type of ['mousePressed', 'mouseReleased']) {
    await chrome.send('Input.dispatchMouseEvent', { type, x: box.x, y: box.y, button: 'left', clickCount: 1 });
  }
  await pause(40);
}

const text = (selector) => chrome.evaluate(`document.querySelector(${JSON.stringify(selector)})?.textContent ?? ''`);
const count = (selector) => chrome.evaluate(`document.querySelectorAll(${JSON.stringify(selector)}).length`);
const overlayShown = () => chrome.evaluate(`!document.getElementById('overlay').hidden`);
const note = () => text('.line.current .line-note');
/** The letters printed on the line being typed (ink and ghosts, not the pale ghost slots). */
const typedLine = () => chrome.evaluate(`[...document.querySelectorAll('.line.current .cell.ink, .line.current .cell.ghost')].map((cell) => cell.textContent).join('')`);
/** The column the first letter on the line being typed sits in. */
const firstColumn = () => chrome.evaluate(`[...document.querySelectorAll('.line.current .cell')].findIndex((cell) => cell.classList.contains('ink') || cell.classList.contains('ghost') || cell.classList.contains('caret'))`);

let checks = 0;
async function expect(label, condition) {
  checks += 1;
  if (!(await condition())) {
    console.error(`FAIL: ${label}`);
    console.error(`  note: ${await note()}`);
    chrome.close();
    server.close();
    setTimeout(() => process.exit(1), 600);
    throw new Error(label);
  }
  console.log(`ok   ${label}`);
}

await chrome.send('Page.navigate', { url: `http://127.0.0.1:${server.port}/index.html?seed=9` });
await chrome.waitFor(`document.querySelector('.big-button') !== null`);

await expect('the title sheet shows the rules and the ghost twist', async () => (await text('.howto')).includes('Cracked keys print ghosts'));
await press('Enter');
await expect('Enter rolls in page 1', async () => !(await overlayShown()) && (await text('#page-track')).includes('PAGE 1'));
await expect('the editor wants 300 for page 1', async () => (await text('#editor-card')).includes('300'));
await expect('the rules sit beside the page', async () => (await text('#rules-card')).includes('How it works'));

await typeText('cathedr');
await expect('an unfinished word is not a word yet', async () => (await note()).includes('not a word yet'));
await typeText('al');
await expect('the line shows the typed word', async () => (await typedLine()) === 'CATHEDRAL');
await expect('the pencil note previews the score and the words left', async () => (await note()).includes('CATHEDRAL scores 9 × 9 = 81') && (await note()).includes('words left'));
await press('Enter');
await expect('CATHEDRAL scores 81', async () => (await text('#stat-score')) === '81');
await expect('the struck line shows its score in the margin', async () => (await text('.line.struck .line-points')) === '81');

await typeText('xq');
await press('Enter');
await expect('a two-letter word is refused on the page', async () => (await note()).includes('3 letters or more'));
await press('Backspace');
await press('Backspace');
await typeText('zzzz');
await expect('a fourth Z is refused: the key has 3 notches', async () => (await note()).includes('no notch left for another Z'));
await press('Enter');
await expect('ZZZ is not a word and wears nothing', async () => (await note()).includes("isn't in the dictionary"));
for (let index = 0; index < 3; index += 1) await press('Backspace');
await expect('erasing empties the line', async () => (await typedLine()) === '');

for (const letter of 'bothering') await click(`.key[data-letter="${letter}"]`);
await click('#button-strike');
await expect('BOTHERING typed with the mouse and struck with the lever', async () => (await text('#stat-score')) === '162');

await press('Tab');
await expect('Tab shows a hint on the page', async () => (await note()).startsWith('Hint:'));
await expect('the hint count drops', async () => (await text('#hint-count')).startsWith('2 left'));
await press('Escape');
await expect('Esc opens the menu', async () => (await text('.menu')).includes('Paused'));
await press('Escape');
await expect('Esc again goes back to the page', async () => !(await overlayShown()));
await press('?');
await expect('? shows the rules', async () => (await text('.howto')).includes('Back to the page'));
await press('Enter');
await expect('Enter returns to the page', async () => !(await overlayShown()));

await strikeAll(['chorusing']);
await typeText('jellyfish');
await expect('the preview warns which keys JELLYFISH would crack', async () => (await note()).includes('cracks E L I H'));
await press('Enter');
await expect('JELLYFISH cracked keys on the keyboard', async () => (await count('.key.cracked')) >= 4);
await expect('its line is tagged with the keys it cracked', async () => (await text('.line.struck:nth-child(4) .tag.snap')) === 'cracked E L I H');
await typeText('belly');
await expect('BELLY prints ghosts under JELLYFISH', async () => (await count('.line.current .cell.ghost')) === 3);
await expect('the cracked keys the line above offers glow as ghost keys', async () => (await count('.key.ghostable')) >= 3);
await press('Enter');
await strikeAll(PAGES[0].slice(5));
await chrome.waitFor(`document.querySelector('.verdict') !== null`, 4000);
await expect('the editor accepts page 1', async () => (await text('.verdict-stamp')) === 'ACCEPTED');
await expect('the verdict lists the keys coming back scarred', async () => (await count('.repair-keys .key')) > 0);
await press('Enter');
await expect('Enter rolls in page 2 under the last line of page 1', async () => !(await overlayShown()) && (await text('#carbon-line')).includes('SOAP'));
await expect('page 1 is ticked on the track and page 2 wants 350', async () => (await text('#page-track')).includes('✓') && (await text('#editor-card')).includes('350'));

await strikeAll(PAGES[1].slice(0, 5));
await typeText('marching');
await expect('MARCHING slides under LURCHING with five ghosts', async () => (await firstColumn()) === 3 && (await count('.line.current .cell.ghost')) === 5);
await press('Enter');
await strikeAll(PAGES[1].slice(6));
await chrome.waitFor(`document.querySelector('.verdict') !== null`, 4000);
await press('Enter');

await strikeAll(PAGES[2].slice(0, 8));
await typeText('wat');
await expect('a cracked T with no T above is refused on the page', async () => (await note()).includes('T is cracked, and the line above has no T'));
await expect('WA stays typed, its A a ghost', async () => (await typedLine()) === 'WA' && (await count('.line.current .cell.ghost')) === 1);
await press('ArrowRight');
await expect('the carriage will not slide a ghost away from its twin', async () => (await note()).includes('has to stay under'));
await press('Backspace');
await press('Backspace');
await press('ArrowRight');
await expect('on an empty line the carriage slides right', async () => (await firstColumn()) === 1);
await click('#button-left');
await expect('the slide button brings it back', async () => (await firstColumn()) === 0);
await strikeAll(PAGES[2].slice(8));
await chrome.waitFor(`document.querySelector('.lastsheet') !== null`, 4000);
await expect('three accepted pages publish the manuscript', async () => (await text('.last-stamp')) === 'PUBLISHED');
await expect('the manuscript totals 1,584', async () => (await text('.last-total')).startsWith('1,584'));
await expect('the last sheet gives a title', async () => (await text('.rank-stamp')) === 'Novelist');

await press('r');
await expect('R retypes the same typewriter', async () => !(await overlayShown()) && (await text('#paper-title')).includes('0009') && (await text('#stat-score')) === '0');
await typeText('cat');
await press('Enter');
await click('#button-pull');
await chrome.waitFor(`document.querySelector('.lastsheet') !== null`, 3000);
await expect('a page pulled out short of its quota is rejected', async () => (await text('.last-stamp')) === 'REJECTED');
await press('Enter');
await expect('Enter on the last sheet starts a new typewriter', async () => !(await overlayShown()) && (await text('#stat-score')) === '0');

if (chrome.errors.length > 0) {
  console.error('page errors:\n  ' + chrome.errors.join('\n  '));
  process.exitCode = 1;
}
console.log(`${checks} checks passed`);
chrome.close();
server.close();
setTimeout(() => process.exit(process.exitCode ?? 0), 600);
