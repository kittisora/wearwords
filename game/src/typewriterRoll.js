// Every page is typed on its own second-hand typewriter, rolled from its number: how many notches
// each key has left, which two keys are gold, and which three lines carry a red stamp.
import { ALPHABET } from './keyWear.js';
import { createStamp, STAMP_KINDS } from './stamps.js';
import { createRandom } from './random.js';

/** Lines on a page. */
export const PAGE_LINES = 10;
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
 * The typewriter numbered `number`: starting notches for each key (two keys a notch down, two a
 * notch up), two gold keys and three stamped lines (never the first).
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

  const stampLines = random.sample([1, 2, 3, 4, 5, 6, 7, 8, 9], 3).sort((a, b) => a - b);
  const kinds = random.sample(STAMP_KINDS.map((stamp) => stamp.kind), 3);
  const stamps = new Map();
  stampLines.forEach((line, index) => stamps.set(line, createStamp(kinds[index], random.pick([...STARTS_WITH_LETTERS]))));

  return { number, notches, gold, worn, fresh, stamps };
}
