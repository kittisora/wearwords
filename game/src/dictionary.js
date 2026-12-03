// The dictionary: every word the typewriter accepts, built from the lists in game/data by the
// rules in wordForms.js, with each word's letter counts kept beside it so the game can ask, after
// every strike, which words a worn keyboard can still type.
import { WORD_LISTS, wordsOfList } from './wordForms.js';
import { BLANK_LINE, COLUMNS, fitsAt } from './ghostPrint.js';

/** Words shorter than this are never struck. */
export const MIN_WORD_LENGTH = 3;
/** The longest word that fits on a line of the page. */
export const MAX_WORD_LENGTH = 12;

const A = 'a'.charCodeAt(0);

/** The index 0 to 25 of a lower-case letter. */
export function letterIndex(letter) {
  return letter.charCodeAt(0) - A;
}

/** How many times each letter appears in `word`, as 26 counts. */
export function letterCounts(word) {
  const counts = new Uint8Array(26);
  for (const letter of word) counts[letterIndex(letter)] += 1;
  return counts;
}

/**
 * The dictionary built from the list files' texts, given as { kind: text } pairs in WORD_LISTS
 * order. Each entry keeps its word, its distinct letters and how often each one appears.
 */
export function createDictionary(listTexts) {
  const all = new Set();
  for (const { kind } of WORD_LISTS) {
    for (const word of wordsOfList(listTexts[kind] ?? '', kind)) {
      if (/^[a-z]+$/.test(word) && word.length >= MIN_WORD_LENGTH && word.length <= MAX_WORD_LENGTH) all.add(word);
    }
  }
  const entries = [...all].sort().map((word) => {
    const counts = letterCounts(word);
    const letters = [];
    for (let index = 0; index < 26; index += 1) if (counts[index] > 0) letters.push(index);
    return { word, letters: Uint8Array.from(letters), counts };
  });
  return {
    entries,
    size: entries.length,
    has: (word) => all.has(word),
  };
}

/**
 * True when every letter of `entry` that needs ink has as many notches left as the word uses. A
 * letter whose key is cracked (no notches) is left out here: it can only print as a ghost, which
 * `canType` checks against the line above.
 */
export function inkFits(entry, notches) {
  const { letters, counts } = entry;
  for (let index = 0; index < letters.length; index += 1) {
    const left = notches[letters[index]];
    if (left > 0 && left < counts[letters[index]]) return false;
  }
  return true;
}

/** How many of `entry`'s distinct letters are on cracked keys. */
function crackedLetterCount(entry, notches) {
  let count = 0;
  for (let index = 0; index < entry.letters.length; index += 1) {
    if (notches[entry.letters[index]] === 0) count += 1;
  }
  return count;
}

/**
 * True when the keyboard can type `entry` on the line under `above`: its inked letters have the
 * notches, at least one letter is inked, and if it needs ghosts, some slide of the carriage puts
 * each one under its twin.
 */
export function canType(entry, notches, above = BLANK_LINE) {
  if (!inkFits(entry, notches)) return false;
  const cracked = crackedLetterCount(entry, notches);
  if (cracked === 0) return true;
  if (cracked === entry.letters.length) return false;
  for (let offset = 0; offset + entry.word.length <= COLUMNS; offset += 1) {
    if (fitsAt(entry.word, offset, above, notches)) return true;
  }
  return false;
}

/** Every entry the keyboard can still type under the line `above`, leaving out words in `used`. */
export function typeableEntries(dictionary, notches, used, above = BLANK_LINE) {
  const found = [];
  for (const entry of dictionary.entries) {
    if (!used.has(entry.word) && canType(entry, notches, above)) found.push(entry);
  }
  return found;
}

/** Fetches the list files from `baseUrl` (game/data/) and builds the dictionary. */
export async function loadDictionary(baseUrl) {
  const texts = {};
  await Promise.all(WORD_LISTS.map(async ({ file, kind }) => {
    const response = await fetch(new URL(file, baseUrl));
    if (!response.ok) throw new Error(`could not read ${file} (${response.status})`);
    texts[kind] = await response.text();
  }));
  return createDictionary(texts);
}
