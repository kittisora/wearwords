// The three cards beside the page: the editor's quota for this page with how close the page is,
// the meter of words the worn keyboard can still type (a big number and the manuscript's
// sparkline), and the rules in four lines.
import { drawSparkline } from './sparkline.js';
import { formatNumber } from './dom.js';
import { FULL_PAGE_MULTIPLIER } from '../pageGame.js';
import { PAGE_LINES } from '../typewriterRoll.js';

/** The editor's card: the quota, the page's score now, and what a full page would make it. */
function renderEditor(node, manuscript) {
  const page = manuscript.page;
  const quota = manuscript.quota;
  const now = page.linesTotal;
  const ifFull = page.over ? page.total : now * FULL_PAGE_MULTIPLIER;
  const met = (page.over ? page.total : now) >= quota;
  const scale = Math.max(quota * 1.25, ifFull);
  const percent = (value) => `${Math.min(100, (value / scale) * 100).toFixed(1)}%`;
  const linesLeft = PAGE_LINES - page.lines.length;
  let status;
  if (met) status = '<b class="ok">QUOTA MET ✓</b> a full page still doubles it';
  else if (page.over) status = `<b class="short">SHORT BY ${formatNumber(quota - page.total)}</b>`;
  else if (ifFull >= quota) status = `<b class="ok">ON TRACK</b> if all ${PAGE_LINES} lines get filled`;
  else {
    // Before the ×2 of a full page, the lines must add up to half the quota.
    const need = Math.ceil(quota / FULL_PAGE_MULTIPLIER) - now;
    status = `<b class="short">NEEDS ${formatNumber(need)} MORE</b> from the ${linesLeft} line${linesLeft === 1 ? '' : 's'} left, then ×${FULL_PAGE_MULTIPLIER} for a full page`;
  }
  node.innerHTML = `
    <div class="editor-head"><span class="editor-pen">✎</span><span>The editor wants</span><b>${formatNumber(quota)}</b><span>for page ${page.pageIndex + 1}</span></div>
    <div class="quota-bar">
      <i class="quota-full" style="width:${percent(ifFull)}"></i>
      <i class="quota-now" style="width:${percent(now)}"></i>
      <span class="quota-mark" style="left:${percent(quota)}"></span>
    </div>
    <div class="quota-legend"><span><i class="swatch now"></i>${formatNumber(now)} now</span><span><i class="swatch full"></i>${formatNumber(ifFull)} if full ×2</span></div>
    <div class="quota-status">${status}</div>`;
  node.classList.toggle('met', met);
}

/** The meter: words still typeable, the drop on the last line, and the sparkline. */
function renderMeter(node, manuscript) {
  const page = manuscript.page;
  const last = page.lines[page.lines.length - 1];
  const drop = last ? last.typeableBefore - last.typeableAfter : 0;
  node.innerHTML = `
    <div class="card-title">Words your keys can still type</div>
    <div class="meter-count"><b class="${page.typeableCount < 100 ? 'low' : ''}">${formatNumber(page.typeableCount)}</b>${drop > 0 ? `<span class="meter-delta">−${formatNumber(drop)} on line ${page.lines.length}</span>` : ''}</div>`;
  node.append(drawSparkline(manuscript.history, { width: 492, height: 66, pages: manuscript.pageCount, linesPerPage: PAGE_LINES, top: manuscript.startTypeable }));
}

/** The rules, always in view, one line each. */
function renderRules(node, manuscript) {
  const rules = [
    ['Type', 'a word: each letter files one notch off its key.'],
    ['Cracked', 'keys print free <b class="ghost-word">ghosts</b>, only under the same letter above.'],
    ['Score', `inked letters × inked letters. Fill all ${PAGE_LINES} lines: page ×${FULL_PAGE_MULTIPLIER}.`],
    ['Publish', `by meeting the editor's quota on all ${manuscript.pageCount} pages.`],
  ];
  const items = rules.map(([word, rest], index) => `<li><span class="rule-num">${index + 1}</span><span><b>${word}</b> ${rest}</span></li>`).join('');
  node.innerHTML = `<div class="card-title">How it works</div><ol class="rules-list">${items}</ol>`;
}

/** The side panel's cards, repainted from the manuscript after every change. */
export function createSidePanel(editorNode, meterNode, rulesNode) {
  return {
    update(manuscript) {
      renderEditor(editorNode, manuscript);
      renderMeter(meterNode, manuscript);
      renderRules(rulesNode, manuscript);
    },
  };
}
