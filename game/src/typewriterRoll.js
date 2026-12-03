// Every manuscript is typed on its own second-hand typewriter, rolled from its number: how many
// notches each key starts with. Most keys have three; on each machine two keys are worn a notch
// down and two are fresh, a notch up.
import { ALPHABET } from './keyWear.js';
import { createRandom } from './random.js';

/** Lines on a page. */
export const PAGE_LINES = 10;
/** Pages in a manuscript. */
export const MANUSCRIPT_PAGES = 3;
/** Notches on an ordinary key. */
export const BASE_NOTCHES = 3;
/** Keys whose wear can differ from machine to machine (rare letters never matter enough). */
const QUIRK_CANDIDATES = 'abcdefghilmnoprstuwy';

/** The highest typewriter number; numbers run from 1 to this. */
export const MAX_TYPEWRITER = 9999;

/** The typewriter numbered `number`: starting notches for each of its 26 keys. */
export function rollTypewriter(number) {
  const random = createRandom(number * 2654435761);
  const notches = new Array(26).fill(BASE_NOTCHES);
  const quirks = random.sample([...QUIRK_CANDIDATES], 4);
  const worn = quirks.slice(0, 2);
  const fresh = quirks.slice(2);
  for (const letter of worn) notches[ALPHABET.indexOf(letter)] -= 1;
  for (const letter of fresh) notches[ALPHABET.indexOf(letter)] += 1;
  return { number, notches, worn, fresh };
}
