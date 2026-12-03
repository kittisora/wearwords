// The three cards beside the page: the editor's quota for this page with how close the page is,
// the meter of words the worn keyboard can still type (a big number and the manuscript's
// sparkline), and the report on the last strike.
import { drawSparkline } from './sparkline.js';
import { element, escapeHtml, formatNumber } from './dom.js';
import { FULL_PAGE_MULTIPLIER } from '../pageGame.js';
import { PAGE_LINES } from '../typewriterRoll.js';

const upperList = (letters) => letters.map((letter) => escapeHtml(letter.toUpperCase())).join(' ');

/** The editor's card: the quota, the page's score now, and what a full page would make it. */
function renderEditor(node, manuscript) {
  const page = manuscript.page;
  const quota = manuscript.quota;
  const now = page.linesTotal;
  const ifFull = page.over ? page.total : now * FULL_PAGE_MULTIPLIER;
  const met = (page.over ? page.total : now) >= quota;
  const scale = Math.max(quota * 1.25, ifFull);
  const percent = (value) => `${Math.min(100, (value / scale) * 100).toFixed(1)}%`;
  let status;
  if (met) status = '<b class="ok">QUOTA MET ✓</b> fill the page to double it';
  else if (!page.over && ifFull >= quota) status = `<b class="ok">ON TRACK</b> if all ${PAGE_LINES} lines get filled`;
  else status = `<b class="short">SHORT BY ${formatNumber(quota - (page.over ? page.total : ifFull))}</b>${page.over ? '' : ' even with the page full'}`;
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
  node.append(drawSparkline(manuscript.history, { width: 492, height: 84, pages: manuscript.pageCount, linesPerPage: PAGE_LINES, top: manuscript.startTypeable }));
}

/** The last strike on this page: the word, its score and its sum, and the keys it broke. */
function renderStrike(node, manuscript) {
  const page = manuscript.page;
  const last = page.lines[page.lines.length - 1];
  if (!last) {
    node.innerHTML = page.pageIndex === 0
      ? '<div class="card-title">Ghost letters</div><p class="strike-empty">When a key cracks, its letter still prints as a <b class="ghost-word">ghost</b>, but only straight under the same letter on the line above. Ghosts are free.</p>'
      : `<div class="card-title">Page ${page.pageIndex + 1}</div><p class="strike-empty">Every key was mended, but cracked keys came back a notch short${manuscript.scarred.length ? `: <b>${upperList(manuscript.scarred)}</b>` : ''}. Line 1 sits under the last line of page ${page.pageIndex}.</p>`;
    return;
  }
  const { score } = last;
  const head = element('div', 'strike-head');
  head.append(element('span', 'strike-word', last.word.toUpperCase()), element('span', 'strike-total', `+${formatNumber(score.total)}`));
  const parts = element('div', 'strike-parts');
  parts.append(element('span', 'part', `${score.length} × ${score.length}`));
  if (last.ghostCount > 0) parts.append(element('span', 'part ghost-part', `${last.ghostCount} ghost${last.ghostCount === 1 ? '' : 's'} free`));
  for (const letter of score.goldLetters) parts.append(element('span', 'part gold', `gold ${letter.toUpperCase()} ×2`));
  if (last.stamp) parts.append(element('span', score.stampMet ? 'part stamp-part' : 'part miss', `${last.stamp.label} ×2`));
  node.replaceChildren(element('div', 'card-title', `Last strike · line ${page.lines.length}`), head, parts);
  if (last.cracked.length > 0) {
    const cracked = element('div', 'strike-cracked');
    cracked.innerHTML = `<span class="snap">SNAP!</span> ${upperList(last.cracked)} cracked: ghosts only now`;
    node.append(cracked);
  }
}

/** The side panel's cards, repainted from the manuscript after every change. */
export function createSidePanel(editorNode, meterNode, strikeNode) {
  return {
    update(manuscript) {
      renderEditor(editorNode, manuscript);
      renderMeter(meterNode, manuscript);
      renderStrike(strikeNode, manuscript);
    },
  };
}
