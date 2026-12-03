// One page of Wearwords, the rules alone (no drawing): type letters onto the current line, strike
// the word, and watch the keyboard wear. A page ends when its ten lines are full, when the
// keyboard can type no word left in the dictionary, or when the player pulls the sheet out.
import { canAddLetter, createKeyboard, strikeWord, totalNotches, vowelNotches } from './keyWear.js';
import { MAX_WORD_LENGTH, MIN_WORD_LENGTH, typeableEntries } from './dictionary.js';
import { plainScore, rankFor, scoreWord } from './scoring.js';
import { PAGE_LINES, rollTypewriter } from './typewriterRoll.js';
import { canFillLines, notchesAfter } from './pagePlanner.js';

export const HINTS_PER_PAGE = 3;
/** How many of the best-scoring words a hint checks, at most, for room to finish the page. */
const HINT_CANDIDATES = 400;
/** A page with all ten lines struck scores this many times its lines' sum. */
export const FULL_PAGE_MULTIPLIER = 2;

/** Why a letter or a word was refused, as the feedback line says it. */
export const REFUSALS = {
  cracked: (letter) => `The ${letter.toUpperCase()} key is cracked.`,
  worn: (letter) => `The ${letter.toUpperCase()} key has no notch left for another ${letter.toUpperCase()}.`,
  long: () => `A line holds ${MAX_WORD_LENGTH} letters at most.`,
  short: () => `Words need ${MIN_WORD_LENGTH} letters or more.`,
  unknown: (word) => `${word.toUpperCase()} isn't in the dictionary. No keys worn.`,
  used: (word) => `${word.toUpperCase()} is already on this page.`,
  over: () => 'This page is finished.',
};

/** A new page on typewriter `number`, checked against `dictionary`. */
export function createPageGame(dictionary, number) {
  const machine = rollTypewriter(number);
  const keyboard = createKeyboard(machine.notches, machine.gold);
  const lines = [];
  const used = new Set();
  let typeable = typeableEntries(dictionary, keyboard.notches, used);
  const game = {
    machine,
    keyboard,
    lines,
    used,
    dictionary,
    typed: '',
    hintsLeft: HINTS_PER_PAGE,
    hint: null,
    over: false,
    endReason: null,
    startTypeable: typeable.length,

    /** How many dictionary words the keyboard can still type. */
    get typeableCount() {
      return typeable.length;
    },

    /** The line being typed: 0 to 9. */
    get lineIndex() {
      return lines.length;
    },

    /** The stamp on the line being typed, or null. */
    get currentStamp() {
      return machine.stamps.get(lines.length) ?? null;
    },

    /** The sum of the lines struck so far. */
    get linesTotal() {
      return lines.reduce((sum, line) => sum + line.score.total, 0);
    },

    /** The page's score: the lines' sum, doubled once all ten lines are full. */
    get total() {
      return game.linesTotal * (game.endReason === 'full' ? FULL_PAGE_MULTIPLIER : 1);
    },

    /** Adds `letter` to the line being typed, or says why it cannot go. */
    typeLetter(letter) {
      if (game.over) return { ok: false, reason: 'over', message: REFUSALS.over() };
      if (game.typed.length >= MAX_WORD_LENGTH) return { ok: false, reason: 'long', message: REFUSALS.long() };
      if (keyboard.notches[letter.charCodeAt(0) - 97] === 0) return { ok: false, reason: 'cracked', letter, message: REFUSALS.cracked(letter) };
      if (!canAddLetter(keyboard, game.typed, letter)) return { ok: false, reason: 'worn', letter, message: REFUSALS.worn(letter) };
      game.typed += letter;
      return { ok: true, letter };
    },

    backspace() {
      if (game.typed.length === 0) return false;
      game.typed = game.typed.slice(0, -1);
      return true;
    },

    clearLine() {
      game.typed = '';
    },

    /** What striking the typed word would score, for the live preview under the line. */
    preview() {
      if (game.typed.length < MIN_WORD_LENGTH) return null;
      return scoreWord(game.typed, keyboard.gold, game.currentStamp);
    },

    /**
     * Strikes the typed word onto the page. A refused word wears nothing and stays on the line to
     * be fixed. An accepted one wears its keys, scores, and may end the page.
     */
    strike() {
      const word = game.typed;
      if (game.over) return { ok: false, reason: 'over', word, message: REFUSALS.over() };
      if (word.length < MIN_WORD_LENGTH) return { ok: false, reason: 'short', word, message: REFUSALS.short() };
      if (used.has(word)) return { ok: false, reason: 'used', word, message: REFUSALS.used(word) };
      if (!dictionary.has(word)) return { ok: false, reason: 'unknown', word, message: REFUSALS.unknown(word) };

      const stamp = game.currentStamp;
      const score = scoreWord(word, keyboard.gold, stamp);
      const before = typeable.length;
      const cracked = strikeWord(keyboard, word);
      used.add(word);
      game.typed = '';
      game.hint = null;
      typeable = typeableEntries(dictionary, keyboard.notches, used);
      lines.push({ word, score, stamp, cracked, typeableBefore: before, typeableAfter: typeable.length });
      if (lines.length >= PAGE_LINES) game.end('full');
      else if (typeable.length === 0) game.end('stuck');
      return { ok: true, word, score, stamp, cracked, typeableBefore: before, typeableAfter: typeable.length, over: game.over };
    },

    /**
     * A nudge toward one of the best words still typeable that leaves room to fill the rest of
     * the page: its first and last letters and its length. Uses one of the page's hints; the same
     * hint shows again until a word is struck.
     */
    takeHint() {
      if (game.hint) return game.hint;
      if (game.hintsLeft === 0 || game.over || typeable.length === 0) return null;
      const stamp = game.currentStamp;
      const ranked = typeable
        .map((entry) => ({ word: entry.word, score: scoreWord(entry.word, keyboard.gold, stamp).total }))
        .sort((a, b) => b.score - a.score || (a.word < b.word ? -1 : 1));
      const linesAfter = PAGE_LINES - lines.length - 1;
      const safe = [];
      for (const candidate of ranked.slice(0, HINT_CANDIDATES)) {
        if (canFillLines(dictionary, notchesAfter(keyboard.notches, candidate.word), new Set([...used, candidate.word]), linesAfter)) safe.push(candidate);
        if (safe.length === 4) break;
      }
      const pool = safe.length > 0 ? safe : ranked.slice(0, 4);
      const word = pool[(lines.length + game.hintsLeft) % pool.length].word;
      const pattern = word.split('').map((letter, index) => (index === 0 || index === word.length - 1 ? letter.toUpperCase() : '_')).join(' ');
      game.hintsLeft -= 1;
      game.hint = { word, pattern, length: word.length };
      return game.hint;
    },

    /** The best word the keyboard could still type (by its plain score), or null. */
    bestTypeable() {
      let best = null;
      let bestScore = -1;
      for (const entry of typeable) {
        const score = plainScore(entry.word, keyboard.gold);
        if (score > bestScore) {
          best = entry.word;
          bestScore = score;
        }
      }
      return best === null ? null : { word: best, score: bestScore };
    },

    /** Ends the page: 'full' (ten lines), 'stuck' (no word left to type) or 'pulled' (by hand). */
    end(reason) {
      if (game.over) return;
      game.over = true;
      game.endReason = reason;
      game.typed = '';
    },

    /** The end-of-page report. */
    summary() {
      const best = lines.reduce((top, line) => (top === null || line.score.total > top.score.total ? line : top), null);
      const crackedCount = lines.reduce((sum, line) => sum + line.cracked.length, 0);
      const total = game.total;
      return {
        total,
        linesTotal: game.linesTotal,
        fullPage: game.endReason === 'full',
        rank: rankFor(total),
        lines: lines.length,
        best,
        crackedCount,
        notchesLeft: totalNotches(keyboard),
        vowelNotchesLeft: vowelNotches(keyboard),
        stampsMet: lines.filter((line) => line.score.stampMet).length,
        stampsTotal: machine.stamps.size,
        typeableLeft: typeable.length,
        missed: game.endReason === 'full' ? null : game.bestTypeable(),
        endReason: game.endReason,
      };
    },
  };
  return game;
}
