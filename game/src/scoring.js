// How a struck word scores: its inked letters squared, doubled for each gold key it uses, and
// doubled again when it meets its line's stamp. Ghost letters are free, so they score nothing
// themselves: they let a word through that the worn keys could not type alone. The breakdown is
// kept so the page can show the sum.

/**
 * The score of `word` struck on a line with `stamp` (or null) on a keyboard whose gold keys are
 * `gold`, with `ghosts` of its letters printed as ghosts. Returns the total and its parts.
 */
export function scoreWord(word, gold, stamp, ghosts = 0) {
  const length = word.length - ghosts;
  const base = length * length;
  const goldLetters = [...new Set(word)].filter((letter) => gold.has(letter));
  const stampMet = stamp ? stamp.isMetBy(word, ghosts) : null;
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

/** The title an author earns for a manuscript's total; the top two need it published. */
export const RANKS = [
  { min: 0, title: 'Ink Smudger' },
  { min: 1000, title: 'Copy Clerk' },
  { min: 2500, title: 'Columnist' },
  { min: 4000, title: 'Novelist', published: true },
  { min: 6000, title: 'Poet Laureate', published: true },
];

export function rankFor(total, published = false) {
  let found = RANKS[0];
  for (const rank of RANKS) if (total >= rank.min && (published || !rank.published)) found = rank;
  return found;
}
