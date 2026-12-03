// Plays many Wearwords manuscripts with simple bots, through the game's own rules, to tune the
// notches, the editor's quotas and the rank titles. Development tool: not part of the hand-in.
//
//   node tools/simulate.mjs [--runs 100] [--first 1] [--raw]
//
// --raw sets every quota to 0, to see what each page scores when nothing is at stake.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { createDictionary } from '../game/src/dictionary.js';
import { WORD_LISTS } from '../game/src/wordForms.js';
import { createManuscript, QUOTAS } from '../game/src/manuscript.js';
import { canFillLines, notchesAfter } from '../game/src/pagePlanner.js';
import { PAGE_LINES } from '../game/src/typewriterRoll.js';

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const at = args.indexOf(`--${name}`);
  return at === -1 ? fallback : Number(args[at + 1]);
};
const runs = option('runs', 100);
const first = option('first', 1);
if (args.includes('--raw')) QUOTAS.fill(0);

const dataDir = fileURLToPath(new URL('../game/data/', import.meta.url));
const texts = {};
for (const { file, kind } of WORD_LISTS) texts[kind] = readFileSync(join(dataDir, file), 'utf8');
const dictionary = createDictionary(texts);

/** Every typeable word on the open line with what it would score there. */
function options(page) {
  return page.typeableWords().map((entry) => ({ word: entry.word, ...page.scoreIfTyped(entry.word) }));
}

/** Bots: each picks the next word for the open page. */
const BOTS = {
  // The highest score on this line, whatever it costs.
  greedy: (page) => options(page).reduce((best, option) => (option.total > best.total ? option : best)).word,
  // The best-scoring word that still leaves the keyboard enough words for the lines to come.
  planner: (page, manuscript) => {
    const linesAfter = PAGE_LINES - page.lineIndex - 1;
    const ranked = options(page).sort((a, b) => b.total - a.total).slice(0, 80);
    for (const { word } of ranked) {
      const after = notchesAfter(manuscript.keyboard.notches, word);
      if (canFillLines(dictionary, after, new Set([...manuscript.used, word]), linesAfter)) return word;
    }
    return ranked[ranked.length - 1].word;
  },
  // A careful player: a good score, but every key the word would crack costs it dearly.
  careful: (page, manuscript) => {
    const notches = manuscript.keyboard.notches;
    const cracks = (word) => {
      const after = notchesAfter(notches, word);
      let count = 0;
      for (let index = 0; index < 26; index += 1) if (notches[index] > 0 && after[index] === 0) count += 1;
      return count;
    };
    return options(page).reduce((best, option) => {
      const value = option.total - 80 * cracks(option.word);
      return value > best.value ? { word: option.word, value } : best;
    }, { word: null, value: -Infinity }).word;
  },
  // A casual player: a typeable word of four to six letters, picked by a fixed shuffle.
  casual: (page, manuscript, step) => {
    const all = page.typeableWords();
    const pool = all.filter((entry) => entry.word.length >= 4 && entry.word.length <= 6);
    const from = pool.length > 0 ? pool : all;
    return from[(step * 7919 + manuscript.machine.number * 31) % from.length].word;
  },
};

const mean = (values) => (values.length === 0 ? 0 : values.reduce((sum, value) => sum + value, 0) / values.length);
const percentile = (values, share) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted.length === 0 ? 0 : sorted[Math.floor(share * (sorted.length - 1))];
};

for (const [name, bot] of Object.entries(BOTS)) {
  const pageScores = [[], [], []];
  const pageLines = [[], [], []];
  const stuck = [0, 0, 0];
  const reached = [0, 0, 0];
  const ghosts = [0, 0, 0];
  const outcomes = { published: 0, rejected: 0 };
  const totals = [];
  for (let number = first; number < first + runs; number += 1) {
    const manuscript = createManuscript(dictionary, number);
    let step = 0;
    while (!manuscript.over) {
      if (manuscript.state === 'accepted') manuscript.turnPage();
      const page = manuscript.page;
      reached[page.pageIndex] += 1;
      while (!page.over && page.typeableCount > 0) {
        const word = bot(page, manuscript, step);
        for (const letter of word) {
          const typed = manuscript.typeLetter(letter);
          if (!typed.ok) throw new Error(`${name} bot could not type ${word} on No. ${number}: ${typed.message}`);
        }
        const result = manuscript.strike();
        if (!result.ok) throw new Error(`${name} bot refused on No. ${number}: ${result.message}`);
        step += 1;
      }
      const summary = manuscript.pages[manuscript.pages.length - 1];
      pageScores[page.pageIndex].push(summary.total);
      pageLines[page.pageIndex].push(summary.lines.length);
      ghosts[page.pageIndex] += summary.ghostLetters;
      if (summary.endReason === 'stuck') stuck[page.pageIndex] += 1;
    }
    outcomes[manuscript.state] += 1;
    totals.push(manuscript.summary().total);
  }
  console.log(`${name}: published ${outcomes.published}/${runs}, total mean ${mean(totals).toFixed(0)} p10 ${percentile(totals, 0.1)} median ${percentile(totals, 0.5)} p90 ${percentile(totals, 0.9)}`);
  for (let index = 0; index < 3; index += 1) {
    const scores = pageScores[index];
    console.log(`  page ${index + 1}: reached ${reached[index]}  score p10 ${percentile(scores, 0.1)} p25 ${percentile(scores, 0.25)} median ${percentile(scores, 0.5)} p90 ${percentile(scores, 0.9)}  lines ${mean(pageLines[index]).toFixed(1)}  stuck ${stuck[index]}  ghosts/page ${(ghosts[index] / Math.max(1, scores.length)).toFixed(1)}`);
  }
}
console.log(`dictionary: ${dictionary.size} words; quotas ${QUOTAS.join(' / ')}`);
