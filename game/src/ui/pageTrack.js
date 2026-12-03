// The manuscript's three pages along the top bar: each a small sheet showing its number and its
// state, ticked with its score once the editor accepts it, crossed out if rejected, and lit while
// it is being typed.
import { element, formatNumber } from './dom.js';

/** Repaints the track inside `list` (an <ol>) from `manuscript`. */
export function renderPageTrack(list, manuscript) {
  const items = [];
  for (let index = 0; index < manuscript.pageCount; index += 1) {
    const done = manuscript.pages[index];
    let state = 'future';
    if (done) state = done.met ? 'accepted' : 'rejected';
    else if (index === manuscript.pageIndex) state = 'current';
    const item = element('li', `track-page ${state}`);
    item.append(element('span', 'track-number', `PAGE ${index + 1}`));
    let detail = `wants ${formatNumber(manuscript.quotas[index])}`;
    if (state === 'accepted') detail = `✓ ${formatNumber(done.total)}`;
    else if (state === 'rejected') detail = `✗ ${formatNumber(done.total)}`;
    item.append(element('span', 'track-detail', detail));
    items.push(item);
  }
  list.replaceChildren(...items);
}
