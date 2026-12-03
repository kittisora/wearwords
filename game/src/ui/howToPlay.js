// The title and how-to-play sheet: the name spelled in keycaps that wear out as it goes, the
// twist in one line, the four rules each with a small picture made of the game's own pieces,
// the controls, and the button that rolls in a sheet.
import { createKeyElement, paintKey } from './keyboardView.js';
import { element, formatNumber } from './dom.js';

/** The keycaps of the name, wearing down letter by letter to the last notch. */
const LOGO_WEAR = [3, 3, 3, 3, 2, 2, 2, 1, 1];

function keycap(letter, left, { start = 3, pending = 0, gold = false } = {}) {
  const key = createKeyElement(letter, null);
  key.tabIndex = -1;
  paintKey(key, { left, start, pending, gold });
  return key;
}

function arrow() {
  return element('span', 'arrow', '→');
}

/** The picture for each rule. */
function ruleArt(rule) {
  const art = element('div', 'howto-art');
  if (rule === 'type') {
    const typed = element('span', 'typed', 'PLANE');
    typed.append(element('span', 'caret'));
    art.append(typed, arrow(), keycap('t', 3, { pending: 1 }));
  } else if (rule === 'wear') {
    art.append(keycap('e', 3), arrow(), keycap('e', 1), arrow(), keycap('e', 0));
  } else if (rule === 'score') {
    const stack = element('div', 'score-stack');
    stack.append(element('span', 'typed', 'GLOSSY'));
    const chips = element('div', 'chips');
    chips.append(element('span', 'part', '6 × 6 = 36'), element('span', 'part gold', 'gold G ×2'), element('span', 'part stamp-part', 'ENDS IN Y ×2'));
    stack.append(chips, element('span', 'sum', '= 144 points'));
    art.append(stack);
  } else {
    const badge = element('div', 'bonus-badge');
    badge.innerHTML = '10 / 10 LINES<br>PAGE ×2';
    art.append(badge);
  }
  return art;
}

const RULES = [
  { art: 'type', title: 'Type a word', text: 'Any English word of <b>3 or more letters</b>. Press <b>Enter</b> or pull the STRIKE lever to type it onto the next line of the page.' },
  { art: 'wear', title: 'Keys wear out', text: 'Each letter files <b>one notch</b> off its key. A key with no notches left <b>cracks</b> and types nothing for the rest of the page. Vowels go first!' },
  { art: 'score', title: 'Score it', text: 'A word scores its <b>length × length</b>. Using a <b>gold key</b> doubles it, and so does meeting the line\'s <b>red stamp</b> (NO E, ENDS IN Y …).' },
  { art: 'fill', title: 'Fill the page', text: 'Ten lines to a page. <b>Fill all ten and the page doubles.</b> A meter counts the words your worn keys can still type: plan before it hits zero.' },
];

/** Fills `overlay` with the sheet; `onStart` rolls in a page. */
export function renderHowToPlay(overlay, { number, best, playing, onStart }) {
  const sheet = element('div', 'sheet howto');
  const logo = element('div', 'logo-keys');
  [...'wearwords'].forEach((letter, index) => logo.append(keycap(letter, LOGO_WEAR[index], { gold: index === 4 })));
  sheet.append(logo);

  const tagline = element('p', 'howto-tagline');
  tagline.innerHTML = 'A word game on a typewriter that wears out: <b>every letter you type files a notch off its key.</b>';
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
  tip.innerHTML = '<b>The wordplay:</b> when the vowels crack, the hunt is on for words that need none. <span class="tip-words">RHYTHM · CRYPT · GYM · LYNX · PSST</span> still type.';
  sheet.append(tip);

  const foot = element('div', 'howto-foot');
  const controls = element('div', 'howto-controls');
  controls.innerHTML = '<b>Keyboard:</b> <kbd>A</kbd>–<kbd>Z</kbd> type · <kbd>Backspace</kbd> erase · <kbd>Enter</kbd> strike · <kbd>Tab</kbd> hint (3 a page) · <kbd>?</kbd> these rules · <kbd>Esc</kbd> menu<br><b>Mouse:</b> click the keys, the STRIKE lever and the buttons beside the keyboard.';
  const side = element('div');
  const button = element('button', 'big-button');
  button.type = 'button';
  button.innerHTML = playing ? 'Back to the page<small>Enter</small>' : 'Roll in a sheet ▸<small>press Enter</small>';
  button.addEventListener('click', onStart);
  const bestLine = element('div', 'howto-best', `Typewriter No. ${String(number).padStart(4, '0')}${best > 0 ? ` · best page ${formatNumber(best)}` : ''}`);
  side.append(button, bestLine);
  foot.append(controls, side);
  sheet.append(foot);

  overlay.replaceChildren(sheet);
  overlay.hidden = false;
  return button;
}
