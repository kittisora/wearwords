// Red rubber stamps on some lines of the page: a small wordplay challenge for that line alone. A
// word that meets its line's stamp scores double.

const VOWELS = /[aeiou]/g;

/** Every kind of stamp a page can carry; `letter` fills the STARTS WITH stamp. */
export const STAMP_KINDS = [
  { kind: 'ends-y', label: 'ENDS IN Y', detail: 'the word ends in Y', test: (word) => word.endsWith('y') },
  { kind: 'double', label: 'DOUBLE LETTER', detail: 'two same letters side by side', test: (word) => /(.)\1/.test(word) },
  { kind: 'no-e', label: 'NO E', detail: 'no letter E anywhere', test: (word) => !word.includes('e') },
  { kind: 'long', label: '7+ LETTERS', detail: 'seven letters or more', test: (word) => word.length >= 7 },
  { kind: 'one-vowel', label: 'ONE VOWEL', detail: 'exactly one A, E, I, O or U', test: (word) => (word.match(VOWELS) ?? []).length === 1 },
  { kind: 'rare', label: 'J K Q V X Z', detail: 'uses one of J K Q V X Z', test: (word) => /[jkqvxz]/.test(word) },
  { kind: 'no-repeat', label: 'NO REPEATS', detail: 'no letter used twice', test: (word) => new Set(word).size === word.length },
  { kind: 'starts', label: 'STARTS WITH', detail: 'starts with the letter shown', test: (word, letter) => word.startsWith(letter) },
  { kind: 'ghost', label: 'PRINT A GHOST', detail: 'at least one ghost letter from a cracked key', test: (word, letter, ghosts) => ghosts > 0 },
];

/** The stamps a first page can carry: no ghost stamp, since no key has cracked yet. */
export const FIRST_PAGE_KINDS = STAMP_KINDS.map((stamp) => stamp.kind).filter((kind) => kind !== 'ghost');

/**
 * A stamp for one line: its kind, its printed label and the test a word must pass. The test is
 * given the word and how many of its letters print as ghosts.
 */
export function createStamp(kind, letter = 's') {
  const base = STAMP_KINDS.find((stamp) => stamp.kind === kind) ?? STAMP_KINDS[0];
  const label = base.kind === 'starts' ? `STARTS WITH ${letter.toUpperCase()}` : base.label;
  return {
    kind: base.kind,
    label,
    detail: base.detail,
    letter,
    isMetBy: (word, ghosts = 0) => base.test(word, letter, ghosts),
  };
}
