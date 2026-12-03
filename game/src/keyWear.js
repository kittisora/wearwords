// The twist: a typewriter whose keys wear out. Every key starts with a few notches; each letter
// struck files one off, and a key with none left is cracked for the rest of the manuscript: it
// only prints ghosts (ghostPrint.js). Between pages the worn keys are mended back to their
// starting notches, but a cracked key stays cracked. Gold keys wear the same way but double any
// word that uses them.
import { letterIndex } from './dictionary.js';

export const ALPHABET = 'abcdefghijklmnopqrstuvwxyz';
export const VOWEL_LETTERS = 'aeiou';
/** The three rows of the typewriter's keyboard, top to bottom. */
export const KEY_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

/**
 * A fresh keyboard: `notches` is 26 starting counts, `gold` the letters on gold keys. `full` keeps
 * the machine's own counts, `start` each key's notches this page (lower once a key is scarred).
 */
export function createKeyboard(notches, gold) {
  return {
    full: Uint8Array.from(notches),
    start: Uint8Array.from(notches),
    notches: Uint8Array.from(notches),
    gold: new Set(gold),
  };
}

/** Notches left on `letter`'s key. */
export function notchesLeft(keyboard, letter) {
  return keyboard.notches[letterIndex(letter)];
}

export function isCracked(keyboard, letter) {
  return notchesLeft(keyboard, letter) === 0;
}

/**
 * Whether one more `letter` can go on the line being typed, which already holds `typed`: the key
 * must have a notch left for every time the line uses it.
 */
export function canAddLetter(keyboard, typed, letter) {
  let uses = 1;
  for (const existing of typed) if (existing === letter) uses += 1;
  return notchesLeft(keyboard, letter) >= uses;
}

/**
 * Strikes `word`: each inked letter files a notch off its key; a letter whose key was already
 * cracked prints as a ghost and wears nothing. Returns the letters whose keys cracked on this
 * strike, in the order they appear in the word.
 */
export function strikeWord(keyboard, word) {
  const ghosts = [...word].map((letter) => isCracked(keyboard, letter));
  const cracked = [];
  [...word].forEach((letter, position) => {
    if (ghosts[position]) return;
    const index = letterIndex(letter);
    keyboard.notches[index] -= 1;
    if (keyboard.notches[index] === 0) cracked.push(letter);
  });
  return cracked;
}

/**
 * Between pages the repairman mends every key back to its full notches, but a key that cracked
 * comes back scarred: one notch fewer from now on (never below one). Returns the scarred letters.
 */
export function mendKeys(keyboard) {
  const scarred = [];
  for (let index = 0; index < 26; index += 1) {
    if (keyboard.notches[index] === 0) {
      keyboard.start[index] = Math.max(1, keyboard.start[index] - 1);
      scarred.push(ALPHABET[index]);
    }
    keyboard.notches[index] = keyboard.start[index];
  }
  return scarred;
}

/** Notches left over the whole keyboard. */
export function totalNotches(keyboard) {
  return keyboard.notches.reduce((sum, count) => sum + count, 0);
}

/** Notches left on the five vowel keys together. */
export function vowelNotches(keyboard) {
  let sum = 0;
  for (const vowel of VOWEL_LETTERS) sum += notchesLeft(keyboard, vowel);
  return sum;
}

/** The letters whose keys are cracked. */
export function crackedLetters(keyboard) {
  return [...ALPHABET].filter((letter) => isCracked(keyboard, letter));
}
