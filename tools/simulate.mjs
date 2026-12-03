// Plays many Wearwords pages with simple bots, through the game's own rules, to tune the notches,
// the scoring and the rank titles. Development tool: not part of the hand-in.
//
//   node tools/simulate.mjs [--pages 200] [--first 1]
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { createDictionary } from '../game/src/dictionary.js';
import { WORD_LISTS } from '../game/src/wordForms.js';
import { createPageGame } from '../game/src/pageGame.js';
import { scoreWord } from '../game/src/scoring.js';
import { canFillLines, notchesAfter } from '../game/src/pagePlanner.js';

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const at = args.indexOf(`--${name}`);
  return at === -1 ? fallback : Number(args[at + 1]);
};
const pages = option('pages', 200);
const first = option('first', 1);

const dataDir = fileURLToPath(new URL('../game/data/', import.meta.url));
const texts = {};
for (const { file, kind } of WORD_LISTS) texts[kind] = readFileSync(join(dataDir, file), 'utf8');
const dictionary = createDictionary(texts);

const VOWELS = 'aeiou';
const vowelCost = (word) => [...word].filter((letter) => VOWELS.includes(letter)).length;

/** Bots: each picks the next word from the typeable entries. */
const BOTS = {
  // The highest score on this line, whatever it costs.
  greedy: (game, entries) => entries.reduce((best, entry) => {
    const score = scoreWord(entry.word, game.keyboard.gold, game.currentStamp).total;
    return score > best.score ? { word: entry.word, score } : best;
  }, { word: null, score: -1 }).word,
  // Score per vowel spent, so the vowels last the page: closer to a careful human.
  thrifty: (game, entries) => entries.reduce((best, entry) => {
    const score = scoreWord(entry.word, game.keyboard.gold, game.currentStamp).total;
    const value = score / (1 + vowelCost(entry.word));
    return value > best.value ? { word: entry.word, value } : best;
  }, { word: null, value: -1 }).word,
  // The best-scoring word that still leaves the keyboard enough words for the lines to come.
  planner: (game, entries) => {
    const linesAfter = 9 - game.lineIndex;
    const ranked = entries
      .map((entry) => ({ entry, score: scoreWord(entry.word, game.keyboard.gold, game.currentStamp).total }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 80);
    for (const { entry } of ranked) {
      const after = notchesAfter(game.keyboard.notches, entry.word);
      if (canFillLines(dictionary, after, new Set([...game.used, entry.word]), linesAfter)) return entry.word;
    }
    return ranked[ranked.length - 1].entry.word;
  },
  // A casual player: a random typeable word of four to six letters.
  casual: (game, entries, step) => {
    const pool = entries.filter((entry) => entry.word.length >= 4 && entry.word.length <= 6);
    const from = pool.length > 0 ? pool : entries;
    return from[(step * 7919 + game.machine.number * 31) % from.length].word;
  },
};

function typeableNow(game) {
  return dictionary.entries.filter((entry) => !game.used.has(entry.word) && [...entry.letters].every((index) => game.keyboard.notches[index] >= entry.counts[index]));
}

for (const [name, bot] of Object.entries(BOTS)) {
  const totals = [];
  const lineCounts = [];
  let stuck = 0;
  const ranks = {};
  for (let number = first; number < first + pages; number += 1) {
    const game = createPageGame(dictionary, number);
    let step = 0;
    while (!game.over) {
      const word = bot(game, typeableNow(game), step);
      for (const letter of word) game.typeLetter(letter);
      const result = game.strike();
      if (!result.ok) throw new Error(`${name} bot refused on ${number}: ${result.message}`);
      step += 1;
    }
    const summary = game.summary();
    totals.push(summary.total);
    lineCounts.push(summary.lines);
    if (summary.endReason === 'stuck') stuck += 1;
    ranks[summary.rank.title] = (ranks[summary.rank.title] ?? 0) + 1;
  }
  totals.sort((a, b) => a - b);
  const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;
  const at = (share) => totals[Math.floor(share * (totals.length - 1))];
  console.log(`${name.padEnd(8)} mean ${mean(totals).toFixed(0)}  p10 ${at(0.1)}  median ${at(0.5)}  p90 ${at(0.9)}  lines ${mean(lineCounts).toFixed(1)}  stuck ${stuck}/${pages}  ranks ${JSON.stringify(ranks)}`);
}
console.log(`dictionary: ${dictionary.size} words; a fresh page can type ${createPageGame(dictionary, first).startTypeable}`);
