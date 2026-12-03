// The last sheet: the editor's final word on the manuscript. A big PUBLISHED or REJECTED stamp,
// the pages side by side in miniature, the total and the title it earns, the run of words left
// across the manuscript, its best line, and the way on to the next typewriter.
import { miniPage } from './miniPage.js';
import { drawSparkline } from './sparkline.js';
import { element, escapeHtml, formatNumber } from './dom.js';
import { PAGE_LINES } from '../typewriterRoll.js';

const FATES = {
  published: { stamp: 'PUBLISHED', line: 'All three pages met the editor. The manuscript goes to print.' },
  rejected: { stamp: 'REJECTED', line: 'A page fell short of the editor\'s quota. The manuscript comes back in red pencil.' },
};

function stat(label, value) {
  const box = element('div', 'end-stat');
  box.append(element('span', '', label), element('b', '', value));
  return box;
}

/** Fills `overlay` with the last sheet for the manuscript `summary`; returns the main button. */
export function renderLastSheet(overlay, summary, { best, newBest, onNext, onRetry }) {
  const fate = FATES[summary.state] ?? FATES.rejected;
  const number = String(summary.number).padStart(4, '0');
  const sheet = element('div', `sheet lastsheet ${summary.state}`);

  const head = element('div', 'last-head');
  head.append(element('div', 'last-stamp', fate.stamp));
  const words = element('div', 'last-words');
  words.innerHTML = `<div class="last-kicker">The manuscript of typewriter No. ${number}</div><div class="last-line">${escapeHtml(fate.line)}</div>`;
  head.append(words);
  const total = element('div', 'last-total');
  total.innerHTML = `${formatNumber(summary.total)}<small>${newBest ? 'a new best!' : best > 0 ? `best ${formatNumber(Math.max(best, summary.total))}` : 'points'}</small>`;
  head.append(total);
  sheet.append(head);

  const pages = element('div', 'last-pages');
  summary.pages.forEach((page, index) => pages.append(miniPage(page, `Page ${index + 1}`)));
  for (let index = summary.pages.length; index < 3; index += 1) {
    const unwritten = element('div', 'mini-finished unwritten');
    unwritten.append(element('div', 'mini-head', `Page ${index + 1}`), element('div', 'unwritten-note', 'never typed'));
    pages.append(unwritten);
  }
  sheet.append(pages);

  const foot = element('div', 'last-foot');
  const rank = element('div', 'rank-stamp', summary.rank.title);
  const stats = element('div', 'end-stats');
  const bestLine = summary.best ? `${summary.best.word.toUpperCase()} ${formatNumber(summary.best.total)}` : '—';
  stats.append(stat('Best line', bestLine), stat('Lines typed', `${summary.lineCount} / ${summary.pages.length * PAGE_LINES}`), stat('Ghost letters', String(summary.ghostLetters)), stat('Keys cracked', String(summary.cracks)));
  const spark = element('div', 'last-spark');
  spark.append(element('div', 'card-title', 'Words the keys could still type'));
  spark.append(drawSparkline(summary.history, { width: 330, height: 92, pages: 3, linesPerPage: PAGE_LINES, top: summary.history[0].count }));
  const buttons = element('div', 'end-buttons');
  const next = element('button', 'big-button');
  next.type = 'button';
  next.innerHTML = 'New typewriter ▸<small>Enter</small>';
  next.addEventListener('click', onNext);
  const retry = element('button', 'big-button plain');
  retry.type = 'button';
  retry.innerHTML = `Retype No. ${number}<small>R</small>`;
  retry.addEventListener('click', onRetry);
  buttons.append(next, retry);
  foot.append(rank, stats, spark, buttons);
  sheet.append(foot);

  overlay.replaceChildren(sheet);
  overlay.hidden = false;
  return next;
}
