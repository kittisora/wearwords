// How a struck word scores: its length squared, doubled for each gold key it uses, and doubled
// again when it meets its line's stamp. The breakdown is kept so the page can show the sum.

/**
 * The score of `word` struck on a line with `stamp` (or null) on a keyboard whose gold keys are
 * `gold`. Returns the total and the parts that make it.
 */
export function scoreWord(word, gold, stamp) {
  const length = word.length;
  const base = length * length;
  const goldLetters = [...new Set(word)].filter((letter) => gold.has(letter));
  const stampMet = stamp ? stamp.isMetBy(word) : null;
  let multiplier = 2 ** goldLetters.length;
  if (stampMet) multiplier *= 2;
  const parts = [`${length} × ${length} = ${base}`];
  for (const letter of goldLetters) parts.push(`gold ${letter.toUpperCase()} ×2`);
  if (stampMet) parts.push(`stamp ×2`);
  return { word, length, base, goldLetters, stampMet, multiplier, total: base * multiplier, parts };
}

/** The score `word` would make on a line with no stamp: used to rank hints and missed words. */
export function plainScore(word, gold) {
  return scoreWord(word, gold, null).total;
}

/** The title an author earns for a page's total. */
export const RANKS = [
  { min: 0, title: 'Ink Smudger' },
  { min: 400, title: 'Copy Clerk' },
  { min: 900, title: 'Columnist' },
  { min: 1600, title: 'Novelist' },
  { min: 2500, title: 'Poet Laureate' },
];

export function rankFor(total) {
  let found = RANKS[0];
  for (const rank of RANKS) if (total >= rank.min) found = rank;
  return found;
}
