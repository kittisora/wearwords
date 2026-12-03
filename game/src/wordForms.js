// The endings Wearwords adds to the base words in game/data: plurals, verb endings and
// comparisons. Each list file holds one kind of word, and these rules spell its forms the way
// English does (bake: baked, baking; cry: cries, cried; stop: stopped; big: bigger, biggest).
//
// A base word may carry two marks after it:
//   *  an irregular past: no -ed form is made (the past forms are listed in plain.txt)
//   +  double the last letter before -ed, -ing and -er where the plain rule would not (occur+)

/** The list files under game/data and the kind of word each holds. */
export const WORD_LISTS = [
  { file: 'nouns.txt', kind: 'noun' },
  { file: 'verbs.txt', kind: 'verb' },
  { file: 'both.txt', kind: 'both' },
  { file: 'adjectives.txt', kind: 'adjective' },
  { file: 'plain.txt', kind: 'plain' },
];

const VOWELS = 'aeiou';

function isVowel(letter) {
  return VOWELS.includes(letter);
}

/**
 * True for a one-syllable word ending consonant, vowel, consonant (stop, plan, big), which
 * doubles its last letter before a vowel ending. Y counts as a consonant here, and a word ending
 * in w, x or y never doubles (snow: snowed, fix: fixed, play: played).
 */
export function doublesLastLetter(word) {
  const vowelGroups = word.match(/[aeiou]+/g) ?? [];
  if (vowelGroups.length !== 1 || word.length < 3) return false;
  const last = word[word.length - 1];
  const middle = word[word.length - 2];
  const before = word[word.length - 3];
  if (isVowel(last) || 'wxy'.includes(last)) return false;
  return isVowel(middle) && !isVowel(before);
}

/** apple: apples; box: boxes; berry: berries; key: keys. */
export function pluralOf(word) {
  if (/(s|x|z|ch|sh)$/.test(word)) return `${word}es`;
  if (/[^aeiou]y$/.test(word)) return `${word.slice(0, -1)}ies`;
  return `${word}s`;
}

/** The -s form of a verb: like a plural, but go and echo take -es. */
export function thirdPersonOf(word) {
  if (/[^aeiou]o$/.test(word)) return `${word}es`;
  return pluralOf(word);
}

/** bake: baked; cry: cried; stop: stopped; play: played. */
export function pastOf(word, double = false) {
  if (word.endsWith('e')) return `${word}d`;
  if (/[^aeiou]y$/.test(word)) return `${word.slice(0, -1)}ied`;
  if (double || doublesLastLetter(word)) return `${word}${word[word.length - 1]}ed`;
  return `${word}ed`;
}

/** bake: baking; tie: tying; see: seeing; dye: dyeing; stop: stopping. */
export function ingOf(word, double = false) {
  if (word.endsWith('ie')) return `${word.slice(0, -2)}ying`;
  if (/[^eoy]e$/.test(word)) return `${word.slice(0, -1)}ing`;
  if (double || doublesLastLetter(word)) return `${word}${word[word.length - 1]}ing`;
  return `${word}ing`;
}

/** nice: nicer, nicest; happy: happier, happiest; big: bigger, biggest. */
export function comparativesOf(word, double = false) {
  if (word.endsWith('e')) return [`${word}r`, `${word}st`];
  if (/[^aeiou]y$/.test(word)) {
    const stem = word.slice(0, -1);
    return [`${stem}ier`, `${stem}iest`];
  }
  const stem = double || doublesLastLetter(word) ? `${word}${word[word.length - 1]}` : word;
  return [`${stem}er`, `${stem}est`];
}

/** Every form of one base entry ("begin*+", "apple") of the given kind. */
export function formsOf(entry, kind) {
  const irregularPast = entry.includes('*');
  const double = entry.includes('+');
  const word = entry.replace(/[*+]/g, '');
  const forms = [word];
  if (kind === 'noun' || kind === 'both') forms.push(pluralOf(word));
  if (kind === 'verb' || kind === 'both') {
    forms.push(thirdPersonOf(word), ingOf(word, double));
    if (!irregularPast) forms.push(pastOf(word, double));
  }
  if (kind === 'adjective') forms.push(...comparativesOf(word, double));
  return forms;
}

/** Every word one list file spells: comment lines start with #, words are split on white space. */
export function wordsOfList(text, kind) {
  const words = [];
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (trimmed === '' || trimmed.startsWith('#')) continue;
    for (const entry of trimmed.split(/\s+/)) words.push(...formsOf(entry.toLowerCase(), kind));
  }
  return words;
}
