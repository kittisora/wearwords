// Ghost letters: the second half of the twist. A cracked key no longer strikes the paper on its
// own, but it can still print a faint ghost of its letter in a column where the line above already
// shows that same letter: the old impression guides it through. So once E cracks, an E can only go
// straight under an E, and a word is built by sliding it along the line until its dead letters
// sit under their twins. Ghost letters cost no notch and score like any other letter.
//
// A line is COLUMNS wide. A placed line is a string of COLUMNS characters, the word's letters at
// their columns and spaces elsewhere; the line above the first line of a page is the last line of
// the page before (the "carbon" line), or a blank line on the first page.

/** Columns on a line of the page: room for a 12-letter word and a little sliding. */
export const COLUMNS = 14;

/** A line with nothing printed on it. */
export const BLANK_LINE = ' '.repeat(COLUMNS);

/** `word` placed at column `offset` of a blank line. */
export function placeWord(word, offset) {
  return ' '.repeat(offset) + word + ' '.repeat(Math.max(0, COLUMNS - offset - word.length));
}

/** True when `letter`'s key is cracked on a keyboard with `notches` left (26 counts). */
export function isGhostLetter(letter, notches) {
  return notches[letter.charCodeAt(0) - 97] === 0;
}

/**
 * Whether `word` can sit at column `offset` under the line `above`: it must stay inside the line,
 * and every letter on a cracked key must land right under the same letter.
 */
export function fitsAt(word, offset, above, notches) {
  if (offset < 0 || offset + word.length > COLUMNS) return false;
  for (let index = 0; index < word.length; index += 1) {
    const letter = word[index];
    if (isGhostLetter(letter, notches) && above[offset + index] !== letter) return false;
  }
  return true;
}

/** The column nearest `from` where `word` fits under `above`, or -1 when it fits nowhere. */
export function nearestFit(word, above, notches, from = 0) {
  for (let distance = 0; distance <= COLUMNS; distance += 1) {
    if (fitsAt(word, from - distance, above, notches)) return from - distance;
    if (distance > 0 && fitsAt(word, from + distance, above, notches)) return from + distance;
  }
  return -1;
}

/** Every column where `word` fits under `above`. */
export function fittingOffsets(word, above, notches) {
  const found = [];
  for (let offset = 0; offset + word.length <= COLUMNS; offset += 1) {
    if (fitsAt(word, offset, above, notches)) found.push(offset);
  }
  return found;
}

/** For each letter of `word`, whether it prints as a ghost (its key is cracked). */
export function ghostMask(word, notches) {
  return [...word].map((letter) => isGhostLetter(letter, notches));
}

/** The letters the line `above` offers as ghosts: each cracked letter it shows, once. */
export function ghostsOffered(above, notches) {
  const letters = new Set();
  for (const character of above) {
    if (character !== ' ' && isGhostLetter(character, notches)) letters.add(character);
  }
  return [...letters].sort();
}
