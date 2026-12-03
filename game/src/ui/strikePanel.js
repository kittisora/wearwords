// The right-hand card: what the last strike scored and wore, and the meter of words the worn
// keyboard can still type, with the vowels' notches and the current hint beneath it.
import { VOWEL_LETTERS } from '../keyWear.js';
import { letterIndex } from '../dictionary.js';
import { element, escapeHtml, formatNumber } from './dom.js';

/** The report of the last accepted strike, or an empty-page note when there is none. */
function renderReport(node, game) {
  const last = game.lines[game.lines.length - 1];
  node.replaceChildren(element('div', 'report-title', last ? `Last strike · line ${game.lines.length}` : 'Last strike'));
  if (!last) {
    const empty = element('div', 'report-empty');
    empty.innerHTML = 'Strike your first word and its score lands here: <b>length × length</b>, doubled by gold keys and red stamps.';
    node.append(empty);
    return;
  }
  const { score } = last;
  node.append(element('div', 'report-word', last.word.toUpperCase()));
  const total = element('div', 'report-total', formatNumber(score.total));
  total.append(element('small', '', 'points'));
  node.append(total);
  const parts = element('div', 'report-parts');
  parts.append(element('span', 'part', `${score.length} × ${score.length} = ${score.base}`));
  for (const letter of score.goldLetters) parts.append(element('span', 'part gold', `gold ${letter.toUpperCase()} ×2`));
  if (last.stamp) parts.append(element('span', score.stampMet ? 'part stamp-part' : 'part miss', `${last.stamp.label} ×2`));
  node.append(parts);
  if (last.cracked.length > 0) {
    const cracked = element('div', 'report-cracked');
    cracked.innerHTML = `<span class="snap">SNAP!</span>${last.cracked.map((letter) => escapeHtml(letter.toUpperCase())).join(', ')} cracked`;
    node.append(cracked);
  } else {
    const worn = element('div', 'report-empty', `Wore ${[...new Set(last.word)].map((letter) => letter.toUpperCase()).join(' ')} down a notch.`);
    node.append(worn);
  }
}

/** The meter: how many words are still typeable, the drop since the last strike, the vowels. */
function renderMeter(node, game, drop) {
  const share = game.startTypeable === 0 ? 0 : game.typeableCount / game.startTypeable;
  node.innerHTML = `
    <div class="report-title">Words your keys can still type</div>
    <div class="meter-count"><b>${formatNumber(game.typeableCount)}</b><span>of ${formatNumber(game.startTypeable)}</span>${drop > 0 ? `<span class="meter-delta">−${formatNumber(drop)}</span>` : ''}</div>
    <div class="meter-bar"><i style="width:${(share * 100).toFixed(1)}%"></i></div>`;
  const vowels = element('div', 'vowel-row');
  vowels.append(element('span', 'vowel-label', 'Notches left on the vowels'));
  for (const vowel of VOWEL_LETTERS) {
    const index = letterIndex(vowel);
    const left = game.keyboard.notches[index];
    const chip = element('span', `vowel-chip${left === 0 ? ' dead' : ''}`);
    chip.append(element('b', '', vowel.toUpperCase()));
    for (let pip = 0; pip < game.keyboard.start[index]; pip += 1) chip.append(element('i', pip < left ? '' : 'spent'));
    vowels.append(chip);
  }
  node.append(vowels);
  if (game.hint) {
    const hint = element('div', 'hint-box');
    hint.innerHTML = `Hint: <b>${escapeHtml(game.hint.pattern)}</b> (${game.hint.length} letters)`;
    node.append(hint);
  }
}

/** The panel's two sections, repainted from `game` after every change. */
export function createStrikePanel(reportNode, meterNode) {
  return {
    update(game) {
      const last = game.lines[game.lines.length - 1];
      const drop = last ? last.typeableBefore - last.typeableAfter : 0;
      renderReport(reportNode, game);
      renderMeter(meterNode, game, drop);
    },
  };
}
