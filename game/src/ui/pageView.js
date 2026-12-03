// The sheet of paper: ten ruled lines of fourteen typewriter columns, with the last line of the
// page before printed faintly above them. Struck words sit in uneven ink with their score in red
// pencil; ghost letters (from cracked keys) print pale blue, each joined to its twin above by a
// dotted thread. On the line being typed, the columns where a ghost could print show its letter
// faintly, and a pencil note under the line says what the typewriter makes of the last move: what
// the word would score, or why a letter or word was refused.
import { COLUMNS } from '../ghostPrint.js';
import { PAGE_LINES } from '../typewriterRoll.js';
import { createRandom, hashString } from '../random.js';
import { element, formatNumber } from './dom.js';

/**
 * The small tags in the margin of a struck line: how many of its letters printed as ghosts, and
 * which keys it cracked.
 */
function lineTags(line) {
  const tags = [];
  if (line.ghostCount > 0) tags.push(element('span', 'tag ghosts', `${line.ghostCount} ghost${line.ghostCount === 1 ? '' : 's'}`));
  if (line.cracked.length > 0) tags.push(element('span', 'tag snap', `cracked ${line.cracked.map((letter) => letter.toUpperCase()).join(' ')}`));
  return tags;
}

/**
 * Fills `holder` with COLUMNS cells for a printed line: `placed` holds the letters at their
 * columns, `ghosts` marks which of the word's letters printed as ghosts (from column `offset`).
 */
export function fillCells(holder, placed, { offset = 0, ghosts = [], salt = '', slots = '', columns = COLUMNS } = {}) {
  const random = createRandom(hashString(`${salt}:${placed}`));
  const cells = [];
  for (let column = 0; column < columns; column += 1) {
    const letter = placed[column] ?? ' ';
    const cell = element('span', 'cell');
    if (letter !== ' ') {
      cell.textContent = letter.toUpperCase();
      const ghost = ghosts[column - offset] === true;
      cell.classList.add(ghost ? 'ghost' : 'ink');
      if (!ghost) {
        const lift = (random.next() - 0.5) * 3;
        const tilt = (random.next() - 0.5) * 5;
        cell.style.transform = `translateY(${lift.toFixed(1)}px) rotate(${tilt.toFixed(1)}deg)`;
        cell.style.opacity = (0.8 + random.next() * 0.2).toFixed(2);
      }
    } else if (slots[column] && slots[column] !== ' ') {
      cell.textContent = slots[column].toUpperCase();
      cell.classList.add('slot');
    }
    cells.push(cell);
  }
  holder.replaceChildren(...cells);
  return cells;
}

/**
 * The columns of `above` where a ghost could print on the next line: its letters whose keys are
 * cracked, spaces elsewhere.
 */
function ghostSlots(above, notches) {
  return [...above].map((letter) => (letter !== ' ' && notches[letter.charCodeAt(0) - 97] === 0 ? letter : ' ')).join('');
}

/** The paper view: the carbon line `carbonNode` and the ten lines inside `list`. */
export function createPageView(carbonNode, list) {
  const rows = [];
  for (let index = 0; index < PAGE_LINES; index += 1) {
    const row = element('li', 'line');
    row.append(element('span', 'line-num', String(index + 1)), element('span', 'line-cells'), element('span', 'line-extra'), element('span', 'line-points'), element('div', 'line-note'));
    rows.push(row);
    list.append(row);
  }
  carbonNode.append(element('span', 'line-num', '↑'), element('span', 'line-cells'), element('span', 'carbon-label'));
  let shownLines = 0;
  let shownPage = -1;

  return {
    /**
     * Repaints the page from `page` on `keyboard`; `note` is the pencil note for the line being
     * typed ({ kind, text, details: a few smaller lines under it } or null).
     */
    update(page, keyboard, note) {
      if (page.pageIndex !== shownPage) {
        shownPage = page.pageIndex;
        shownLines = 0;
      }
      const notches = keyboard.notches;
      const carbonEmpty = page.carbon.trim() === '';
      carbonNode.classList.toggle('empty', carbonEmpty);
      fillCells(carbonNode.children[1], page.carbon, { salt: 'carbon' });
      carbonNode.children[2].textContent = carbonEmpty ? 'a clean sheet: nothing above line 1 yet' : `last line of page ${page.pageIndex}`;

      rows.forEach((row, index) => {
        const [, cells, extra, points, noteNode] = row.children;
        const struck = page.lines[index];
        const isCurrent = !page.over && index === page.lines.length;
        row.className = `line${isCurrent ? ' current' : ''}${struck ? ' struck' : ''}${!struck && !isCurrent ? ' future' : ''}`;
        extra.replaceChildren();
        points.textContent = '';
        noteNode.replaceChildren();
        noteNode.className = 'line-note';
        if (struck) {
          fillCells(cells, struck.placed, { offset: struck.offset, ghosts: struck.ghosts, salt: `${page.pageIndex}:${index}` });
          extra.append(...lineTags(struck));
          points.textContent = formatNumber(struck.score.total);
          if (index >= shownLines) row.classList.add('struck-new');
        } else if (isCurrent) {
          const placed = ' '.repeat(page.offset) + page.typed;
          const slots = ghostSlots(page.above, notches);
          const shown = fillCells(cells, placed.padEnd(COLUMNS, ' ').slice(0, COLUMNS), { offset: page.offset, ghosts: page.typedGhosts, salt: 'typing', slots });
          const caretColumn = page.offset + page.typed.length;
          if (caretColumn < COLUMNS) shown[caretColumn].classList.add('caret');
          if (note) {
            noteNode.className = `line-note ${note.kind ?? ''}`.trim();
            noteNode.append(element('span', 'note-head', note.text));
            for (const detail of note.details ?? []) noteNode.append(element('span', 'note-detail', detail));
          }
        } else {
          fillCells(cells, ' '.repeat(COLUMNS));
        }
      });
      shownLines = page.lines.length;
    },
  };
}
