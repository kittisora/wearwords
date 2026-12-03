// The typewriter's keyboard on screen: three staggered rows of round keycaps, each showing its
// letter and a pip for every notch it has left (a scarred pip for each notch lost to an earlier
// crack). Keys glow where the line being typed will wear them, turn orange on their last notch,
// crack when they run out, glow blue when the line above offers their letter as a ghost, and
// shine gold when gold.
import { KEY_ROWS } from '../keyWear.js';
import { letterIndex } from '../dictionary.js';
import { element, pulseClass } from './dom.js';

/** Each row's offset in the keyboard: staggered like a typewriter's. */
const ROW_LEFT = [0, 29, 87];
const ROW_TOP = [0, 57, 114];

/** One keycap element for `letter`; `onPress` is called with the letter when it is clicked. */
export function createKeyElement(letter, onPress) {
  const key = element('button', 'key');
  key.type = 'button';
  key.dataset.letter = letter;
  key.setAttribute('aria-label', `${letter.toUpperCase()} key`);
  const cap = element('span', 'cap');
  cap.append(element('span', 'glyph', letter.toUpperCase()), element('span', 'pips'));
  key.append(cap, element('span', 'crack-label', 'CRACKED'));
  if (onPress) key.addEventListener('mousedown', (event) => {
    event.preventDefault();
    onPress(letter);
  });
  return key;
}

/**
 * Draws one keycap's wear: `left` notches remain of `start` this page (of `full` before any scar),
 * `pending` of them are about to be spent by the line being typed, and `gold` marks a gold key.
 * A cracked key says whether the line above offers its letter as a ghost (`ghostable`).
 */
export function paintKey(key, { left, start, full = start, pending = 0, gold = false, ghostable = false }) {
  const pips = key.querySelector('.pips');
  const count = Math.max(full, left);
  if (pips.childElementCount !== count) pips.replaceChildren(...Array.from({ length: count }, () => element('i')));
  [...pips.children].forEach((pip, index) => {
    if (index >= start && index >= left) pip.className = 'scar';
    else pip.className = index >= left ? 'spent' : index >= left - pending ? 'pending' : '';
  });
  const cracked = left === 0;
  key.classList.toggle('cracked', cracked);
  key.classList.toggle('ghostable', cracked && ghostable);
  key.classList.toggle('last', left === 1);
  key.classList.toggle('pending', pending > 0 && left > 0);
  key.classList.toggle('gold', gold && !cracked);
  key.querySelector('.crack-label').textContent = ghostable ? 'GHOST ↑' : 'CRACKED';
  let tag = key.querySelector('.gold-tag');
  if (gold && !cracked && !tag) {
    tag = element('span', 'gold-tag', '×2');
    key.append(tag);
  } else if ((!gold || cracked) && tag) tag.remove();
  const state = cracked ? `cracked${ghostable ? ', can print a ghost under the line above' : ''}` : `${left} notch${left === 1 ? '' : 'es'} left`;
  key.setAttribute('aria-label', `${key.dataset.letter.toUpperCase()} key, ${state}${gold ? ', gold' : ''}`);
}

/** The keyboard view inside `container`; `onPress(letter)` fires on a click. */
export function createKeyboardView(container, onPress) {
  const keys = new Map();
  KEY_ROWS.forEach((row, rowIndex) => {
    const rowNode = element('div', 'key-row');
    rowNode.style.left = `${ROW_LEFT[rowIndex]}px`;
    rowNode.style.top = `${ROW_TOP[rowIndex]}px`;
    for (const letter of row) {
      const key = createKeyElement(letter, onPress);
      keys.set(letter, key);
      rowNode.append(key);
    }
    container.append(rowNode);
  });

  return {
    /**
     * Repaints every key from the keyboard's wear, the letters on the line being typed, and the
     * line above it (`above`), whose letters cracked keys can print ghosts under.
     */
    update(keyboard, typed, above = '') {
      for (const [letter, key] of keys) {
        const index = letterIndex(letter);
        let pending = 0;
        for (const typedLetter of typed) if (typedLetter === letter) pending += 1;
        paintKey(key, {
          left: keyboard.notches[index],
          start: keyboard.start[index],
          full: keyboard.full[index],
          pending,
          gold: keyboard.gold.has(letter),
          ghostable: above.includes(letter),
        });
      }
    },
    /** A short animation on one key: 'pressed', 'refused' or 'snapped'. */
    pulse(letter, kind) {
      const key = keys.get(letter);
      if (key) pulseClass(key, kind, kind === 'pressed' ? 110 : 520);
    },
  };
}
