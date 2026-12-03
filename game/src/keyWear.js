// The twist: a typewriter whose keys wear out. Every key starts with a few notches; each letter
// struck files one off, and a key with none left is cracked and types nothing for the rest of
// the page. Gold keys wear the same way but double any word that uses them.
import { letterIndex } from './dictionary.js';

export const ALPHABET = 'abcdefghijklmnopqrstuvwxyz';
export const VOWEL_LETTERS = 'aeiou';
/** The three rows of the typewriter's keyboard, top to bottom. */
export const KEY_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

/** A fresh keyboard: `notches` is 26 starting counts, `gold` the letters on gold keys. */
export function createKeyboard(notches, gold) {
  return {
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
 * Strikes `word`: each letter files a notch off its key. Returns the letters whose keys cracked
 * on this strike, in the order they appear in the word.
 */
export function strikeWord(keyboard, word) {
  const cracked = [];
  for (const letter of word) {
    const index = letterIndex(letter);
    keyboard.notches[index] -= 1;
    if (keyboard.notches[index] === 0) cracked.push(letter);
  }
  return cracked;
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
