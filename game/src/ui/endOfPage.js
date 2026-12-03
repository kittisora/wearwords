// The end of a page: the finished sheet on the left, line by line, and on the right why it ended,
// the total (doubled for a full page), the title it earns, the best word, the keys it cracked,
// a word the keyboard could still have typed, and the way on to the next typewriter.
import { PAGE_LINES } from '../typewriterRoll.js';
import { KEY_ROWS } from '../keyWear.js';
import { element, escapeHtml, formatNumber } from './dom.js';
import { inkWord, stampElement } from './pageView.js';

const REASONS = {
  full: 'Page complete · all ten lines',
  stuck: 'The keyboard gave out',
  pulled: 'Page pulled out early',
};

/** The finished sheet, line by line, with stamps and scores. */
function finishedSheet(game) {
  const sheet = element('div', 'end-page');
  sheet.append(element('h3', '', `Typewriter No. ${String(game.machine.number).padStart(4, '0')}`));
  for (let index = 0; index < PAGE_LINES; index += 1) {
    const line = game.lines[index];
    const stamp = game.machine.stamps.get(index) ?? null;
    const row = element('div', `end-line line${line ? '' : ' empty'}`);
    const word = element('span', 'line-word');
    const extra = element('span', 'line-extra');
    const points = element('span', 'line-points');
    if (line) {
      word.append(inkWord(line.word, String(game.machine.number)));
      if (stamp) extra.append(stampElement(stamp, line.score.stampMet ? 'met' : 'missed'));
      points.textContent = formatNumber(line.score.total);
    } else {
      word.textContent = '· · ·';
    }
    row.append(element('span', 'line-num', String(index + 1)), word, extra, points);
    sheet.append(row);
  }
  return sheet;
}

/** The keyboard as the page left it: each key cracked, on its last notch, gold or still sound. */
function wearMap(game) {
  const map = element('div', 'wear-map');
  map.append(element('div', 'wear-map-title', 'The keyboard after this page'));
  for (const row of KEY_ROWS) {
    const rowNode = element('div', 'wear-row');
    for (const letter of row) {
      const left = game.keyboard.notches[letter.charCodeAt(0) - 97];
      const state = left === 0 ? 'cracked' : left === 1 ? 'last' : 'sound';
      const key = element('span', `mini-key ${state}${game.keyboard.gold.has(letter) ? ' gold' : ''}`, letter.toUpperCase());
      key.title = left === 0 ? 'cracked' : `${left} left`;
      rowNode.append(key);
    }
    map.append(rowNode);
  }
  return map;
}

function stat(label, value, mono = false) {
  const box = element('div', 'end-stat');
  box.append(element('span', '', label), element('b', mono ? 'mono' : '', value));
  return box;
}

/** Fills `overlay` with the end-of-page sheet. */
export function renderEndOfPage(overlay, game, { best, newBest, onNext, onRetry }) {
  const summary = game.summary();
  const card = element('div', 'sheet endcard');
  card.append(finishedSheet(game));

  const side = element('div', 'end-side');
  side.append(element('div', 'end-reason', REASONS[summary.endReason] ?? 'Page finished'));
  side.append(element('div', 'end-total', formatNumber(summary.total)));
  const sum = element('div', 'end-sum');
  sum.innerHTML = summary.fullPage
    ? `${formatNumber(summary.linesTotal)} from the lines<span class="double">FULL PAGE ×2</span>`
    : `${summary.lines} of ${PAGE_LINES} lines struck · no full-page bonus`;
  side.append(sum);
  side.append(element('div', 'rank-stamp', summary.rank.title));

  const stats = element('div', 'end-stats');
  stats.append(
    stat('Best word', summary.best ? `${summary.best.word.toUpperCase()} · ${formatNumber(summary.best.score.total)}` : '—', true),
    stat('Keys cracked', `${summary.crackedCount} of 26`),
    stat('Stamps met', `${summary.stampsMet} of ${summary.stampsTotal}`),
    stat(newBest ? 'New best page!' : 'Best page', formatNumber(Math.max(best, summary.total))),
  );
  side.append(stats);

  const note = element('div', 'end-note');
  if (summary.missed) {
    note.innerHTML = `Your worn keys could still type <b>${escapeHtml(summary.missed.word.toUpperCase())}</b> (${formatNumber(summary.missed.score)}). ${formatNumber(summary.typeableLeft)} words were left.`;
  } else if (summary.endReason === 'stuck') {
    note.textContent = 'Not one word in the dictionary fits the keys that are left.';
  } else {
    note.innerHTML = `${summary.notchesLeft} notches left on the keyboard, ${summary.vowelNotchesLeft} of them on vowels.`;
  }
  side.append(note);
  side.append(wearMap(game));

  const buttons = element('div', 'end-buttons');
  const next = element('button', 'big-button');
  next.type = 'button';
  next.innerHTML = 'New typewriter ▸<small>Enter</small>';
  next.addEventListener('click', onNext);
  const retry = element('button', 'big-button plain');
  retry.type = 'button';
  retry.innerHTML = `Retype No. ${String(game.machine.number).padStart(4, '0')}<small>R</small>`;
  retry.addEventListener('click', onRetry);
  buttons.append(next, retry);
  side.append(buttons);

  card.append(side);
  overlay.replaceChildren(card);
  overlay.hidden = false;
  return next;
}
