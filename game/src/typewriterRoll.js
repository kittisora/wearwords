// Every manuscript is typed on its own second-hand typewriter, rolled from its number: how many
// notches each key starts with, which two keys are gold, and which three lines of each page carry
// a red stamp.
import { ALPHABET } from './keyWear.js';
import { createStamp, FIRST_PAGE_KINDS } from './stamps.js';
import { createRandom } from './random.js';

/** Lines on a page. */
export const PAGE_LINES = 10;
/** Pages in a manuscript. */
export const MANUSCRIPT_PAGES = 3;
/** Notches on an ordinary key. */
export const BASE_NOTCHES = 3;
/** Keys that can be gold: common consonants, so a gold key is a real temptation. */
const GOLD_CANDIDATES = 'bcdfghklmnprstw';
/** Keys whose wear can differ from machine to machine (rare letters never matter enough). */
const QUIRK_CANDIDATES = 'abcdefghilmnoprstuwy';
const STARTS_WITH_LETTERS = 'bcdfghlmprstw';

/** The highest typewriter number; numbers run from 1 to this. */
export const MAX_TYPEWRITER = 9999;

/**
 * Three stamped lines for one page (never its first line). A first page draws from the stamps
 * that need no cracked key; later pages always carry one PRINT A GHOST stamp among their three.
 */
function rollPageStamps(random, pageIndex) {
  const stampLines = random.sample([1, 2, 3, 4, 5, 6, 7, 8, 9], 3).sort((a, b) => a - b);
  let kinds;
  if (pageIndex === 0) kinds = random.sample(FIRST_PAGE_KINDS, 3);
  else kinds = random.sample(['ghost', ...random.sample(FIRST_PAGE_KINDS, 2)], 3);
  const stamps = new Map();
  stampLines.forEach((line, index) => stamps.set(line, createStamp(kinds[index], random.pick([...STARTS_WITH_LETTERS]))));
  return stamps;
}

/**
 * The typewriter numbered `number`: starting notches for each key (two keys a notch down, two a
 * notch up), two gold keys and the stamped lines of each page.
 */
export function rollTypewriter(number) {
  const random = createRandom(number * 2654435761);
  const notches = new Array(26).fill(BASE_NOTCHES);
  const quirks = random.sample([...QUIRK_CANDIDATES], 4);
  const worn = quirks.slice(0, 2);
  const fresh = quirks.slice(2);
  for (const letter of worn) notches[ALPHABET.indexOf(letter)] -= 1;
  for (const letter of fresh) notches[ALPHABET.indexOf(letter)] += 1;

  const gold = random.sample([...GOLD_CANDIDATES].filter((letter) => !worn.includes(letter)), 2);
  const pageStamps = [];
  for (let page = 0; page < MANUSCRIPT_PAGES; page += 1) pageStamps.push(rollPageStamps(random, page));

  return { number, notches, gold, worn, fresh, pageStamps };
}
