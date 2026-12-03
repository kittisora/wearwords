// One page of a Wearwords manuscript, the rules alone (no drawing): type letters onto the current
// line, slide the carriage, strike the word, and watch the keyboard wear. Letters on cracked keys
// print as ghosts, and only right under the same letter on the line above. A page ends when its
// ten lines are full, when the keyboard can type no word left in the dictionary, or when the
// player pulls the sheet out. The manuscript (manuscript.js) strings three pages together.
import { canAddLetter, isCracked, strikeWord, totalNotches, vowelNotches } from './keyWear.js';
import { MAX_WORD_LENGTH, MIN_WORD_LENGTH, typeableEntries } from './dictionary.js';
import { scoreWord } from './scoring.js';
import { PAGE_LINES } from './typewriterRoll.js';
import { canFillLines, notchesAfter } from './pagePlanner.js';
import { COLUMNS, fitsAt, ghostMask, nearestFit, placeWord } from './ghostPrint.js';

export const HINTS_PER_PAGE = 3;
/** How many of the best-scoring words a hint checks, at most, for room to finish the page. */
const HINT_CANDIDATES = 300;
/** A page with all ten lines struck scores this many times its lines' sum. */
export const FULL_PAGE_MULTIPLIER = 2;

const upper = (letter) => letter.toUpperCase();
const article = (letter) => ('aefhilmnorsx'.includes(letter) ? 'an' : 'a');

/** Why a letter, a slide or a word was refused, as the page's margin note says it. */
export const REFUSALS = {
  noGhost: (letter) => `${upper(letter)} is cracked, and the line above has no ${upper(letter)} to ghost under.`,
  misfit: (letter) => `${upper(letter)} is cracked: its ghost must sit under ${article(letter)} ${upper(letter)} above, and this word can't slide there.`,
  worn: (letter) => `The ${upper(letter)} key has no notch left for another ${upper(letter)}.`,
  margin: () => 'No room: the ghost letters pin this word too near the edge.',
  edge: () => "The carriage can't slide any further that way.",
  pinned: (letter) => `The ghost ${upper(letter)} has to stay under the ${upper(letter)} above.`,
  long: () => `A line holds ${MAX_WORD_LENGTH} letters at most.`,
  short: () => `Words need ${MIN_WORD_LENGTH} letters or more.`,
  allGhost: () => 'A word must strike at least one live key: ghosts alone leave no ink.',
  unknown: (word) => `${word.toUpperCase()} isn't in the dictionary. No keys worn.`,
  used: (word) => `${word.toUpperCase()} is already in the manuscript.`,
  over: () => 'This page is finished.',
};

/**
 * A new page. `keyboard` and `used` belong to the whole manuscript; `above` is the line printed
 * just above this page's first line (the last line of the page before, or a blank line).
 */
export function createPage({ dictionary, keyboard, pageIndex, above, used }) {
  const lines = [];
  let typeable = typeableEntries(dictionary, keyboard.notches, used, above);
  const page = {
    pageIndex,
    carbon: above,
    lines,
    typed: '',
    offset: 0,
    hintsLeft: HINTS_PER_PAGE,
    hint: null,
    over: false,
    endReason: null,
    startTypeable: typeable.length,

    /** The printed line the word being typed sits under. */
    get above() {
      return lines.length > 0 ? lines[lines.length - 1].placed : above;
    },

    /** How many dictionary words the keyboard can still type on this line. */
    get typeableCount() {
      return typeable.length;
    },

    /** The line being typed: 0 to 9. */
    get lineIndex() {
      return lines.length;
    },

    /** The sum of the lines struck so far. */
    get linesTotal() {
      return lines.reduce((sum, line) => sum + line.score.total, 0);
    },

    /** The page's score: the lines' sum, doubled once all ten lines are full. */
    get total() {
      return page.linesTotal * (page.endReason === 'full' ? FULL_PAGE_MULTIPLIER : 1);
    },

    /** For each letter being typed, whether it prints as a ghost. */
    get typedGhosts() {
      return ghostMask(page.typed, keyboard.notches);
    },

    /**
     * Adds `letter` to the line being typed, sliding the carriage if a ghost needs it, or says
     * why it cannot go.
     */
    typeLetter(letter) {
      if (page.over) return { ok: false, reason: 'over', message: REFUSALS.over() };
      if (page.typed.length >= MAX_WORD_LENGTH) return { ok: false, reason: 'long', message: REFUSALS.long() };
      const next = page.typed + letter;
      const ghost = isCracked(keyboard, letter);
      if (!ghost && !canAddLetter(keyboard, page.typed, letter)) return { ok: false, reason: 'worn', letter, message: REFUSALS.worn(letter) };
      const offset = nearestFit(next, page.above, keyboard.notches, page.offset);
      if (offset === -1) {
        if (!ghost) return { ok: false, reason: 'margin', letter, message: REFUSALS.margin() };
        const offered = page.above.includes(letter);
        return { ok: false, reason: offered ? 'misfit' : 'noGhost', letter, message: offered ? REFUSALS.misfit(letter) : REFUSALS.noGhost(letter) };
      }
      const slid = offset - page.offset;
      page.typed = next;
      page.offset = offset;
      return { ok: true, letter, ghost, slid };
    },

    backspace() {
      if (page.typed.length === 0) return false;
      page.typed = page.typed.slice(0, -1);
      return true;
    },

    clearLine() {
      page.typed = '';
    },

    /** Slides the carriage `delta` columns (-1 left, +1 right), keeping every ghost in place. */
    slide(delta) {
      if (page.over) return { ok: false, reason: 'over', message: REFUSALS.over() };
      const target = page.offset + delta;
      const width = Math.max(1, page.typed.length);
      if (target < 0 || target + width > COLUMNS) return { ok: false, reason: 'edge', message: REFUSALS.edge() };
      if (page.typed.length > 0 && !fitsAt(page.typed, target, page.above, keyboard.notches)) {
        const pinned = [...page.typed].find((letter) => isCracked(keyboard, letter));
        return { ok: false, reason: 'pinned', letter: pinned, message: REFUSALS.pinned(pinned) };
      }
      page.offset = target;
      return { ok: true };
    },

    /**
     * What striking the typed word would do, for the live preview under the line: its score, the
     * letters that would print as ghosts, the keys it would crack, and how many words the keyboard
     * could still type after it.
     */
    preview() {
      const word = page.typed;
      if (word.length < MIN_WORD_LENGTH) return null;
      const ghostLetters = [...word].filter((letter, index) => page.typedGhosts[index]);
      const ghosts = ghostLetters.length;
      const after = notchesAfter(keyboard.notches, word);
      const cracks = [...new Set(word)].filter((letter) => {
        const index = letter.charCodeAt(0) - 97;
        return keyboard.notches[index] > 0 && after[index] === 0;
      });
      const leaves = typeableEntries(dictionary, after, new Set([...used, word]), placeWord(word, page.offset)).length;
      return { ...scoreWord(word, ghosts), ghostLetters, cracks, leaves, known: dictionary.has(word) && !used.has(word) };
    },

    /**
     * Strikes the typed word onto the page. A refused word wears nothing and stays on the line to
     * be fixed. An accepted one wears its inked keys, scores, and may end the page.
     */
    strike() {
      const word = page.typed;
      if (page.over) return { ok: false, reason: 'over', word, message: REFUSALS.over() };
      if (word.length < MIN_WORD_LENGTH) return { ok: false, reason: 'short', word, message: REFUSALS.short() };
      if (used.has(word)) return { ok: false, reason: 'used', word, message: REFUSALS.used(word) };
      if (!dictionary.has(word)) return { ok: false, reason: 'unknown', word, message: REFUSALS.unknown(word) };
      const ghosts = page.typedGhosts;
      const ghostCount = ghosts.filter(Boolean).length;
      if (ghostCount === word.length) return { ok: false, reason: 'allGhost', word, message: REFUSALS.allGhost() };

      const score = scoreWord(word, ghostCount);
      const before = typeable.length;
      const placed = placeWord(word, page.offset);
      const cracked = strikeWord(keyboard, word);
      used.add(word);
      const line = { word, offset: page.offset, placed, ghosts, ghostCount, score, cracked, typeableBefore: before, typeableAfter: 0 };
      lines.push(line);
      page.typed = '';
      page.offset = 0;
      page.hint = null;
      typeable = typeableEntries(dictionary, keyboard.notches, used, placed);
      line.typeableAfter = typeable.length;
      if (lines.length >= PAGE_LINES) page.end('full');
      else if (typeable.length === 0) page.end('stuck');
      return { ok: true, word, score, cracked, ghostCount, typeableBefore: before, typeableAfter: typeable.length, over: page.over };
    },

    /** The score `word` would make on this line, placed where it best fits, or null. */
    scoreIfTyped(word) {
      const offset = nearestFit(word, page.above, keyboard.notches, 0);
      if (offset === -1) return null;
      const ghosts = ghostMask(word, keyboard.notches).filter(Boolean).length;
      return { offset, ghosts, total: scoreWord(word, ghosts).total };
    },

    /**
     * A nudge toward one of the best words still typeable that leaves room to fill the rest of
     * the page: its first and last letters, its length and where it sits on the line. Uses one
     * of the page's hints; the same hint shows again until a word is struck.
     */
    takeHint() {
      if (page.hint) return page.hint;
      if (page.hintsLeft === 0 || page.over || typeable.length === 0) return null;
      const ranked = typeable
        .map((entry) => ({ word: entry.word, ...page.scoreIfTyped(entry.word) }))
        .sort((a, b) => b.total - a.total || (a.word < b.word ? -1 : 1));
      const linesAfter = PAGE_LINES - lines.length - 1;
      const safe = [];
      for (const candidate of ranked.slice(0, HINT_CANDIDATES)) {
        const after = notchesAfter(keyboard.notches, candidate.word);
        if (canFillLines(dictionary, after, new Set([...used, candidate.word]), linesAfter)) safe.push(candidate);
        if (safe.length === 4) break;
      }
      const pool = safe.length > 0 ? safe : ranked.slice(0, 4);
      const pick = pool[(lines.length + page.hintsLeft) % pool.length];
      const pattern = pick.word.split('').map((letter, index) => (index === 0 || index === pick.word.length - 1 ? upper(letter) : '_')).join(' ');
      page.hintsLeft -= 1;
      page.hint = { word: pick.word, pattern, length: pick.word.length, offset: pick.offset, ghosts: pick.ghosts };
      return page.hint;
    },

    /** The best-scoring word the keyboard could still type on this line, or null. */
    bestTypeable() {
      let best = null;
      for (const entry of typeable) {
        const scored = page.scoreIfTyped(entry.word);
        if (scored && (best === null || scored.total > best.score)) best = { word: entry.word, score: scored.total };
      }
      return best;
    },

    /** The words the keyboard can still type on this line. */
    typeableWords() {
      return typeable;
    },

    /** Ends the page: 'full' (ten lines), 'stuck' (no word left to type) or 'pulled' (by hand). */
    end(reason) {
      if (page.over) return;
      page.over = true;
      page.endReason = reason;
      page.typed = '';
    },

    /** The end-of-page report. */
    summary() {
      const best = lines.reduce((top, line) => (top === null || line.score.total > top.score.total ? line : top), null);
      return {
        pageIndex,
        total: page.total,
        linesTotal: page.linesTotal,
        fullPage: page.endReason === 'full',
        lines: lines.map((line) => ({ word: line.word, placed: line.placed, ghosts: line.ghosts, total: line.score.total })),
        best,
        cracked: lines.flatMap((line) => line.cracked),
        ghostLetters: lines.reduce((sum, line) => sum + line.ghostCount, 0),
        notchesLeft: totalNotches(keyboard),
        vowelNotchesLeft: vowelNotches(keyboard),
        typeableLeft: typeable.length,
        missed: page.endReason === 'full' ? null : page.bestTypeable(),
        endReason: page.endReason,
      };
    },
  };
  return page;
}
