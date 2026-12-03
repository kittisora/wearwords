// A small seeded random generator (mulberry32), so a typewriter number always rolls the same
// keyboard, gold keys and stamps, and a screenshot scene is the same every time it is staged.

/** A generator of floats in [0, 1) from a 32-bit seed. */
export function createRandom(seed) {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    /** A whole number from 0 to `count` - 1. */
    int: (count) => Math.floor(next() * count),
    /** One item of `items`. */
    pick: (items) => items[Math.floor(next() * items.length)],
    /** `count` different items of `items`, in random order. */
    sample(items, count) {
      const pool = [...items];
      for (let index = pool.length - 1; index > 0; index -= 1) {
        const swap = Math.floor(next() * (index + 1));
        [pool[index], pool[swap]] = [pool[swap], pool[index]];
      }
      return pool.slice(0, count);
    },
  };
}

/** A stable 32-bit hash of a string, for seeding small visual jitters (the ink of a letter). */
export function hashString(text) {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
