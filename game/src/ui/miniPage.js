// A finished page in miniature, for the editor's verdict and the last sheet: its lines in their
// columns (ghost letters pale blue), each line's score, the page total against the quota, and the
// editor's stamp across it.
import { PAGE_LINES } from '../typewriterRoll.js';
import { fillCells } from './pageView.js';
import { element, formatNumber } from './dom.js';

/** A miniature of the finished page `summary`; `label` heads it. */
export function miniPage(summary, label) {
  const sheet = element('div', `mini-finished ${summary.met ? 'met' : 'short'}`);
  sheet.append(element('div', 'mini-head', label));
  for (let index = 0; index < PAGE_LINES; index += 1) {
    const line = summary.lines[index];
    const row = element('div', 'mini-row');
    const cells = element('span', 'line-cells');
    if (line) {
      const offset = line.placed.length - line.placed.trimStart().length;
      fillCells(cells, line.placed, { offset, ghosts: line.ghosts, salt: `mini:${summary.pageIndex}:${index}` });
    }
    row.append(cells, element('span', 'mini-points', line ? formatNumber(line.total) : ''));
    sheet.append(row);
  }
  const foot = element('div', 'mini-foot');
  foot.innerHTML = `<b>${formatNumber(summary.total)}</b> / ${formatNumber(summary.quota)}${summary.fullPage ? ' <span class="double">FULL ×2</span>' : ''}`;
  sheet.append(foot, element('span', 'mini-verdict', summary.met ? 'ACCEPTED' : 'REJECTED'));
  return sheet;
}
