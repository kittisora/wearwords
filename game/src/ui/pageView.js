// The sheet of paper: ten ruled lines. Struck words sit in uneven typewriter ink with their score
// in red pencil; the line being typed shows its letters, a caret and what it would score; stamped
// lines carry their red stamp, filled in once met and crossed out once missed.
import { PAGE_LINES } from '../typewriterRoll.js';
import { createRandom, hashString } from '../random.js';
import { element, formatNumber } from './dom.js';

/** `word` as typewriter ink: each letter a little off its line and a little lighter or darker. */
export function inkWord(word, salt = '') {
  const holder = document.createDocumentFragment();
  const random = createRandom(hashString(`${salt}:${word}`));
  for (const letter of word.toUpperCase()) {
    const span = element('span', 'ink', letter);
    const lift = (random.next() - 0.5) * 3;
    const tilt = (random.next() - 0.5) * 4;
    span.style.transform = `translateY(${lift.toFixed(1)}px) rotate(${tilt.toFixed(1)}deg)`;
    span.style.opacity = (0.78 + random.next() * 0.22).toFixed(2);
    holder.append(span);
  }
  return holder;
}

/** A stamp element for `stamp`, in its state: 'waiting', 'active', 'met' or 'missed'. */
export function stampElement(stamp, state) {
  const label = state === 'met' ? `${stamp.label} ×2 ✓` : `${stamp.label} ×2`;
  const node = element('span', `stamp ${state === 'waiting' ? '' : state}`.trim(), label);
  node.title = `Stamp: ${stamp.detail}. Meet it to double this line.`;
  return node;
}

/** The paper view inside `list` (an <ol>). */
export function createPageView(list) {
  const rows = [];
  for (let index = 0; index < PAGE_LINES; index += 1) {
    const row = element('li', 'line');
    row.append(element('span', 'line-num', String(index + 1)), element('span', 'line-word'), element('span', 'line-extra'), element('span', 'line-points'));
    rows.push(row);
    list.append(row);
  }
  let shownLines = 0;

  return {
    /** Repaints the page from `game`: struck lines, the line being typed and the lines to come. */
    update(game) {
      const { lines, machine } = game;
      rows.forEach((row, index) => {
        const word = row.children[1];
        const extra = row.children[2];
        const points = row.children[3];
        const stamp = machine.stamps.get(index) ?? null;
        const struck = lines[index];
        const isCurrent = !game.over && index === lines.length;
        row.className = `line${isCurrent ? ' current' : ''}${!struck && !isCurrent ? ' future' : ''}`;
        word.replaceChildren();
        extra.replaceChildren();
        points.textContent = '';
        if (struck) {
          word.append(inkWord(struck.word, String(machine.number)));
          if (stamp) extra.append(stampElement(stamp, struck.score.stampMet ? 'met' : 'missed'));
          points.textContent = formatNumber(struck.score.total);
          if (index >= shownLines) row.classList.add('struck-new');
        } else if (isCurrent) {
          word.append(inkWord(game.typed, 'typing'), element('span', 'caret'));
          const preview = game.preview();
          if (preview) extra.append(element('span', 'line-preview', `= ${formatNumber(preview.total)}?`));
          if (stamp) extra.append(stampElement(stamp, 'active'));
        } else if (stamp) {
          extra.append(stampElement(stamp, 'waiting'));
        }
      });
      shownLines = lines.length;
    },
  };
}
