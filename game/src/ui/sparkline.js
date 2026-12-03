// The words-left sparkline: how many dictionary words the keyboard could still type after every
// line of the manuscript, page by page, drawn as an SVG line falling as the keys wear. The scale
// is logarithmic, so the last few dozen words still show: the end of a page is where it matters.
import { formatNumber } from './dom.js';

const SVG = 'http://www.w3.org/2000/svg';

function svgNode(tag, attributes) {
  const node = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, String(value));
  return node;
}

/**
 * An SVG of `history` ({ pageIndex, count } after every line, starting with each page's start)
 * in a `width` × `height` box; `pages` is how many pages the manuscript has, `linesPerPage` how
 * many lines each, and `top` the count at the very start.
 */
export function drawSparkline(history, { width, height, pages, linesPerPage, top }) {
  const svg = svgNode('svg', { viewBox: `0 0 ${width} ${height}`, width, height, class: 'sparkline', 'aria-hidden': 'true' });
  const pad = { left: 6, right: 44, top: 10, bottom: 18 };
  const plotWidth = width - pad.left - pad.right;
  const plotHeight = height - pad.top - pad.bottom;
  const slots = pages * (linesPerPage + 1);
  const xOf = (slot) => pad.left + (slot / (slots - 1)) * plotWidth;
  const ceiling = Math.log10(Math.max(10, top) + 1);
  const yOf = (count) => pad.top + plotHeight * (1 - Math.log10(count + 1) / ceiling);

  for (let page = 0; page < pages; page += 1) {
    const x = xOf(page * (linesPerPage + 1));
    if (page > 0) svg.append(svgNode('line', { x1: x - 3, x2: x - 3, y1: pad.top - 4, y2: height - pad.bottom + 2, class: 'spark-page' }));
    const label = svgNode('text', { x: x + 2, y: height - 4, class: 'spark-label' });
    label.textContent = `PAGE ${page + 1}`;
    svg.append(label);
  }
  // A grid line every other power of ten: closer ones crowd a short chart.
  for (const level of [10, 1000]) {
    if (level > top) break;
    const y = yOf(level);
    svg.append(svgNode('line', { x1: pad.left, x2: pad.left + plotWidth, y1: y, y2: y, class: 'spark-grid' }));
    const tick = svgNode('text', { x: pad.left + plotWidth + 4, y: y + 4, class: 'spark-tick' });
    tick.textContent = formatNumber(level);
    svg.append(tick);
  }

  // Each page is its own run of points: line 0 (the page's start) to its last line.
  const linesSeen = new Map();
  const runs = [];
  for (const point of history) {
    const line = linesSeen.get(point.pageIndex) ?? 0;
    linesSeen.set(point.pageIndex, line + 1);
    const slot = point.pageIndex * (linesPerPage + 1) + line;
    if (!runs[point.pageIndex]) runs[point.pageIndex] = [];
    runs[point.pageIndex].push([xOf(slot), yOf(point.count)]);
  }
  const floor = pad.top + plotHeight;
  runs.forEach((run) => {
    if (!run || run.length === 0) return;
    const path = run.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    svg.append(svgNode('polygon', { points: `${run[0][0].toFixed(1)},${floor} ${path} ${run[run.length - 1][0].toFixed(1)},${floor}`, class: 'spark-fill' }));
    svg.append(svgNode('polyline', { points: path, class: 'spark-line' }));
  });
  const last = history[history.length - 1];
  const lastRun = runs[last.pageIndex];
  const [lastX, lastY] = lastRun[lastRun.length - 1];
  svg.append(svgNode('circle', { cx: lastX, cy: lastY, r: 5, class: `spark-dot${last.count < 100 ? ' low' : ''}` }));
  return svg;
}
