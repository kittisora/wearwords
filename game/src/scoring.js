// How a struck word scores: its inked letters squared. Ghost letters are free, so they score
// nothing themselves: they let a word through that the worn keys could not type alone. A full page
// doubles everything on it (pageGame.js).

/** The score of `word` struck with `ghosts` of its letters printed as ghosts. */
export function scoreWord(word, ghosts = 0) {
  const inked = word.length - ghosts;
  const total = inked * inked;
  return { word, inked, ghosts, total, sum: `${inked} × ${inked} = ${total}` };
}

/** The title an author earns for a manuscript's total; the top two need it published. */
export const RANKS = [
  { min: 0, title: 'Ink Smudger' },
  { min: 350, title: 'Copy Clerk' },
  { min: 700, title: 'Columnist' },
  { min: 1050, title: 'Novelist', published: true },
  { min: 2000, title: 'Poet Laureate', published: true },
];

export function rankFor(total, published = false) {
  let found = RANKS[0];
  for (const rank of RANKS) if (total >= rank.min && (published || !rank.published)) found = rank;
  return found;
}
