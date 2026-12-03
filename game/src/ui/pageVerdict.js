// The editor's verdict between pages: the page just finished in miniature with its ACCEPTED
// stamp, what it scored against the quota, the keys that cracked on it (they come back from the
// repairman a notch short), and what the editor wants from the next page.
import { createKeyElement, paintKey } from './keyboardView.js';
import { miniPage } from './miniPage.js';
import { element, formatNumber } from './dom.js';

const REASONS = {
  full: 'all ten lines typed, so the page doubled',
  stuck: 'the keyboard could type no word left',
  pulled: 'pulled out early, so no full-page bonus',
};

/** Fills `overlay` with the verdict on `summary`, the page just accepted; returns its button. */
export function renderPageVerdict(overlay, summary, manuscript, { onNext }) {
  const card = element('div', 'sheet verdict');
  card.append(miniPage(summary, `Page ${summary.pageIndex + 1} · No. ${String(manuscript.machine.number).padStart(4, '0')}`));

  const side = element('div', 'verdict-side');
  side.append(element('div', 'verdict-kicker', `The editor reads page ${summary.pageIndex + 1}`));
  side.append(element('div', 'verdict-stamp', 'ACCEPTED'));
  const total = element('div', 'verdict-total');
  total.innerHTML = `${formatNumber(summary.total)}<small>points · ${formatNumber(summary.quota)} wanted</small>`;
  side.append(total, element('div', 'verdict-reason', REASONS[summary.endReason] ?? ''));

  const cracked = [...new Set(summary.cracked)];
  const repair = element('div', 'verdict-repair');
  if (cracked.length > 0) {
    repair.append(element('div', 'repair-title', 'Back from the repairman a notch short:'));
    const keys = element('div', 'repair-keys');
    for (const letter of cracked) {
      const key = createKeyElement(letter, null);
      key.tabIndex = -1;
      const index = letter.charCodeAt(0) - 97;
      const start = Math.max(1, manuscript.keyboard.start[index] - 1);
      paintKey(key, { left: start, start, full: manuscript.keyboard.full[index] });
      keys.append(key);
    }
    repair.append(keys);
  } else {
    repair.append(element('div', 'repair-title', 'Not one key cracked: the repairman sends it back as it came.'));
  }
  side.append(repair);

  const next = summary.pageIndex + 1;
  side.append(element('div', 'verdict-next', `Page ${next + 1} of ${manuscript.pageCount}: the editor wants ${formatNumber(manuscript.quotas[next])}.`));
  const button = element('button', 'big-button');
  button.type = 'button';
  button.innerHTML = `Roll in page ${next + 1} ▸<small>press Enter</small>`;
  button.addEventListener('click', onNext);
  side.append(button);
  card.append(side);

  overlay.replaceChildren(card);
  overlay.hidden = false;
  return button;
}
