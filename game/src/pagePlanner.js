// Looking ahead on a worn keyboard: can the lines still to come be filled at all? Hints use this
// to suggest only words that leave room to finish the page. It is a quick, greedy check: it fills
// each remaining line with the short word whose letters have the most notches to spare, using
// inked letters only (a ghost depends on the line above, so the check never counts on one).

/** The longest word the check uses to fill a line. */
const FILLER_MAX_LENGTH = 4;

/** The dictionary's short words, kept once per dictionary. */
const fillersOf = new WeakMap();

function fillers(dictionary) {
  let list = fillersOf.get(dictionary);
  if (!list) {
    list = dictionary.entries.filter((entry) => entry.word.length <= FILLER_MAX_LENGTH);
    fillersOf.set(dictionary, list);
  }
  return list;
}

/**
 * True when `lines` more words can be typed on keys with `notches` left (26 counts), none of them
 * a word in `used`. May say false when a cleverer choice would fit; never says true wrongly.
 */
export function canFillLines(dictionary, notches, used, lines) {
  const left = Uint8Array.from(notches);
  const taken = new Set(used);
  for (let line = 0; line < lines; line += 1) {
    let best = null;
    let bestValue = -Infinity;
    for (const entry of fillers(dictionary)) {
      if (taken.has(entry.word)) continue;
      let spare = 0;
      let fits = true;
      for (const index of entry.letters) {
        if (left[index] < entry.counts[index]) {
          fits = false;
          break;
        }
        spare += left[index] - entry.counts[index];
      }
      const value = spare - entry.word.length * 4;
      if (fits && value > bestValue) {
        best = entry;
        bestValue = value;
      }
    }
    if (best === null) return false;
    taken.add(best.word);
    for (const index of best.letters) left[index] -= best.counts[index];
  }
  return true;
}

/**
 * The notches that would be left after striking `word`. Letters on keys already cracked print as
 * ghosts and wear nothing.
 */
export function notchesAfter(notches, word) {
  const after = Uint8Array.from(notches);
  const ghost = [...word].map((letter) => notches[letter.charCodeAt(0) - 97] === 0);
  [...word].forEach((letter, position) => {
    if (!ghost[position]) after[letter.charCodeAt(0) - 97] -= 1;
  });
  return after;
}
