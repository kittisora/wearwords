// The title and how-to-play sheet: the name spelled in keycaps that wear out as it goes, the
// twist in one line, the four rules each with a picture made of the game's own pieces (keycaps,
// typed lines, a ghost letter, the editor's three pages), the score in one line, the controls,
// and the button that rolls in the first sheet.
import { createKeyElement, paintKey } from './keyboardView.js';
import { fillCells } from './pageView.js';
import { element, formatNumber } from './dom.js';
import { placeWord } from '../ghostPrint.js';
import { QUOTAS } from '../manuscript.js';

/** The keycaps of the name, wearing down letter by letter until the last one cracks. */
const LOGO_WEAR = [3, 3, 3, 2, 2, 2, 1, 1, 0];

function keycap(letter, left, { start = 3, pending = 0, gold = false, ghostable = false } = {}) {
  const key = createKeyElement(letter, null);
  key.tabIndex = -1;
  paintKey(key, { left, start, pending, gold, ghostable });
  return key;
}

function arrow() {
  return element('span', 'arrow', '→');
}

/** A small printed line for the pictures: `word` at `offset`, `ghosts` marking ghost letters. */
function miniLine(word, offset, ghosts = []) {
  const line = element('div', 'mini-line');
  fillCells(line, placeWord(word, offset), { offset, ghosts, salt: 'howto', columns: 7 });
  return line;
}

/** The picture for each rule. */
function ruleArt(rule) {
  const art = element('div', `howto-art art-${rule}`);
  if (rule === 'type') {
    const typed = element('span', 'typed', 'PLANET');
    art.append(typed, arrow(), keycap('t', 3, { pending: 1 }));
  } else if (rule === 'wear') {
    art.append(keycap('e', 3), arrow(), keycap('e', 1), arrow(), keycap('e', 0));
  } else if (rule === 'ghost') {
    const lines = element('div', 'mini-page');
    lines.append(miniLine('storm', 1), miniLine('shown', 1, [false, false, true, false, false]));
    art.append(keycap('o', 0, { ghostable: true }), lines);
  } else {
    const pages = element('div', 'mini-pages');
    QUOTAS.forEach((quota, index) => {
      const sheet = element('div', 'mini-sheet');
      sheet.append(element('b', '', `P${index + 1}`), element('span', '', formatNumber(quota)));
      pages.append(sheet);
    });
    pages.append(element('span', 'mini-stamp', 'PUBLISHED'));
    art.append(pages);
  }
  return art;
}

const RULES = [
  { art: 'type', title: 'Type a word', text: 'Any word of <b>3+ letters</b>. <b>Enter</b> strikes it onto the next line.' },
  { art: 'wear', title: 'Keys wear out', text: 'Each letter files <b>a notch</b> off its key. At zero the key <b>cracks</b>.' },
  { art: 'ghost', title: 'Cracked keys print ghosts', text: 'Pale and <b>free</b>, but only <b>straight under the same letter</b> on the line above. Slide the word to fit.' },
  { art: 'pages', title: 'Three pages, one editor', text: 'Each page must reach its <b>quota</b> or the manuscript is <b>rejected</b>. Cracked keys come back a notch short.' },
];

/** Fills `overlay` with the sheet; `onStart` rolls in a page. */
export function renderHowToPlay(overlay, { number, best, playing, onStart }) {
  const sheet = element('div', 'sheet howto');
  const logo = element('div', 'logo-keys');
  [...'wearwords'].forEach((letter, index) => logo.append(keycap(letter, LOGO_WEAR[index], { gold: index === 4 })));
  sheet.append(logo);

  const tagline = element('p', 'howto-tagline');
  tagline.innerHTML = 'A word game on a typewriter that wears out. <b>Every letter you type files a notch off its key.</b>';
  sheet.append(tagline);

  const grid = element('div', 'howto-grid');
  RULES.forEach((rule, index) => {
    const cell = element('div', 'howto-cell');
    cell.append(ruleArt(rule.art));
    const words = element('div');
    words.innerHTML = `<h3><span>${index + 1}</span>${rule.title}</h3><p>${rule.text}</p>`;
    cell.append(words);
    grid.append(cell);
  });
  sheet.append(grid);

  const tip = element('div', 'howto-tip');
  tip.innerHTML = 'Score = <b>inked letters × inked letters</b> · gold key <b>×2</b> · red stamp <b>×2</b> · full page <b>×2</b>';
  sheet.append(tip);

  const foot = element('div', 'howto-foot');
  const controls = element('div', 'howto-controls');
  controls.innerHTML = '<kbd>A</kbd>–<kbd>Z</kbd> type · <kbd>←</kbd><kbd>→</kbd> slide · <kbd>Backspace</kbd> erase · <kbd>Enter</kbd> strike · <kbd>Tab</kbd> hint · <kbd>?</kbd> rules · <kbd>Esc</kbd> menu · or click the keys and the lever';
  const side = element('div', 'howto-side');
  const button = element('button', 'big-button');
  button.type = 'button';
  button.innerHTML = playing ? 'Back to the page<small>Enter</small>' : 'Roll in page 1 ▸<small>press Enter</small>';
  button.addEventListener('click', onStart);
  const bestLine = element('div', 'howto-best', `Typewriter No. ${String(number).padStart(4, '0')}${best > 0 ? ` · best manuscript ${formatNumber(best)}` : ''}`);
  side.append(button, bestLine);
  foot.append(controls, side);
  sheet.append(foot);

  overlay.replaceChildren(sheet);
  overlay.hidden = false;
  return button;
}
