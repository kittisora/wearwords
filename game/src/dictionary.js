// The dictionary: every word the typewriter accepts, built from the lists in game/data by the
// rules in wordForms.js, with each word's letter counts kept beside it so the game can ask, after
// every strike, which words a worn keyboard can still type.
import { WORD_LISTS, wordsOfList } from './wordForms.js';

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

/** True when every letter of `entry` has at least as many notches left as the word needs. */
export function canType(entry, notches) {
  const { letters, counts } = entry;
  for (let index = 0; index < letters.length; index += 1) {
    if (notches[letters[index]] < counts[letters[index]]) return false;
  }
  return true;
}

/** Every entry the keyboard can still type, leaving out words already on the page. */
export function typeableEntries(dictionary, notches, used) {
  const found = [];
  for (const entry of dictionary.entries) {
    if (!used.has(entry.word) && canType(entry, notches)) found.push(entry);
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
