// The player's records, kept in this browser only: the best manuscript and the typewriter it was
// typed on, how many manuscripts were finished and published, and the last typewriter used.

const STORAGE_KEY = 'wearwords.records.v2';

const EMPTY = { best: 0, bestNumber: 0, manuscripts: 0, published: 0, lastNumber: 0 };

export function loadRecords() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null');
    return { ...EMPTY, ...(saved && typeof saved === 'object' ? saved : {}) };
  } catch {
    return { ...EMPTY };
  }
}

export function saveRecords(records) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Storage can be off (a private window): the records then last this visit only.
  }
}

/** Adds a finished manuscript to `records`; returns whether its total is a new best. */
export function recordManuscript(records, total, number, state) {
  records.manuscripts += 1;
  if (state === 'published') records.published += 1;
  const newBest = total > records.best;
  if (newBest) {
    records.best = total;
    records.bestNumber = number;
  }
  saveRecords(records);
  return newBest;
}
