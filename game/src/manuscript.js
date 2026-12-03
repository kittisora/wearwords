// A manuscript: three pages typed on one typewriter, for an editor who wants more each page.
// Between pages the repairman mends every key, but a key that cracked comes back scarred, a notch
// short for the rest of the manuscript, and the last line of each page stays above the first line
// of the next, so its letters can guide the first ghosts. A page that ends short of the editor's
// quota ends the manuscript: rejected. Three accepted pages publish it.
import { createKeyboard, mendKeys } from './keyWear.js';
import { createPage } from './pageGame.js';
import { MANUSCRIPT_PAGES, rollTypewriter } from './typewriterRoll.js';
import { BLANK_LINE } from './ghostPrint.js';
import { rankFor } from './scoring.js';

/** What the editor wants from each page: its score, full-page bonus included. */
export const QUOTAS = [500, 900, 1200];

/**
 * A new manuscript on typewriter `number`. Its `state` is 'typing' while a page is open, then
 * 'accepted' (a page met its quota; turnPage() opens the next), 'published' (all three pages
 * met theirs) or 'rejected' (a page fell short).
 */
export function createManuscript(dictionary, number) {
  const machine = rollTypewriter(number);
  const keyboard = createKeyboard(machine.notches, machine.gold);
  const used = new Set();
  const finished = [];
  /** Words still typeable after every line, page by page: the meter's sparkline. */
  const history = [];
  let page = createPage({ dictionary, keyboard, machine, pageIndex: 0, above: BLANK_LINE, used });
  history.push({ pageIndex: 0, count: page.typeableCount });

  const manuscript = {
    machine,
    keyboard,
    used,
    history,
    pages: finished,
    quotas: QUOTAS,
    state: 'typing',
    /** The keys scarred at the last turn of the page. */
    scarred: [],
    startTypeable: page.typeableCount,

    get page() {
      return page;
    },

    get pageIndex() {
      return page.pageIndex;
    },

    get pageCount() {
      return MANUSCRIPT_PAGES;
    },

    /** The editor's quota for the page being typed. */
    get quota() {
      return QUOTAS[page.pageIndex];
    },

    /** The page's score so far, counting the full-page bonus it would earn if filled now. */
    get pageProgress() {
      return page.total;
    },

    /** Every finished page's score, plus the open page's lines. */
    get total() {
      const done = finished.reduce((sum, summary) => sum + summary.total, 0);
      return page.over ? done : done + page.total;
    },

    get over() {
      return manuscript.state === 'published' || manuscript.state === 'rejected';
    },

    typeLetter: (letter) => page.typeLetter(letter),
    backspace: () => page.backspace(),
    slide: (delta) => page.slide(delta),
    takeHint: () => page.takeHint(),

    /** Strikes the typed word; when that ends the page, the editor reads it. */
    strike() {
      const result = page.strike();
      if (!result.ok) return result;
      history.push({ pageIndex: page.pageIndex, count: result.typeableAfter });
      if (page.over) manuscript.closePage();
      return result;
    },

    /** Pulls the page out early: it scores its lines as they are, with no full-page bonus. */
    pull() {
      if (page.over || manuscript.state !== 'typing') return false;
      page.end('pulled');
      manuscript.closePage();
      return true;
    },

    /** The editor reads the finished page against its quota. */
    closePage() {
      const summary = page.summary();
      summary.quota = QUOTAS[page.pageIndex];
      summary.met = summary.total >= summary.quota;
      finished.push(summary);
      if (!summary.met) manuscript.state = 'rejected';
      else if (page.pageIndex === MANUSCRIPT_PAGES - 1) manuscript.state = 'published';
      else manuscript.state = 'accepted';
    },

    /**
     * After an accepted page: the repairman mends every key (the cracked ones come back scarred,
     * a notch short), then the next sheet rolls in under the last line typed.
     */
    turnPage() {
      if (manuscript.state !== 'accepted') return null;
      const lastLine = page.lines.length > 0 ? page.lines[page.lines.length - 1].placed : page.carbon;
      manuscript.scarred = mendKeys(keyboard);
      page = createPage({ dictionary, keyboard, machine, pageIndex: page.pageIndex + 1, above: lastLine, used });
      history.push({ pageIndex: page.pageIndex, count: page.typeableCount });
      manuscript.state = 'typing';
      if (page.typeableCount === 0) {
        // So many keys are cracked that not one word can be typed: the page is blank and short.
        page.end('stuck');
        manuscript.closePage();
      }
      return page;
    },

    /** The report on the whole manuscript, for the last sheet. */
    summary() {
      const total = finished.reduce((sum, summary) => sum + summary.total, 0);
      const lines = finished.flatMap((summary) => summary.lines);
      const best = lines.reduce((top, line) => (top === null || line.total > top.total ? line : top), null);
      return {
        number: machine.number,
        state: manuscript.state,
        total,
        rank: rankFor(total, manuscript.state === 'published'),
        pages: finished,
        best,
        lineCount: lines.length,
        ghostLetters: finished.reduce((sum, summary) => sum + summary.ghostLetters, 0),
        cracks: finished.reduce((sum, summary) => sum + summary.cracked.length, 0),
        history,
      };
    },
  };
  return manuscript;
}
