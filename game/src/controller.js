// The game on screen: holds the page being typed and moves between the title sheet, the page,
// the pause menu and the end of a page. Every key press and click arrives here as an action; the
// controller asks the rules (pageGame.js) what happened, then repaints the views and plays sounds.
import { createPageGame } from './pageGame.js';
import { MAX_TYPEWRITER, PAGE_LINES } from './typewriterRoll.js';
import { MIN_WORD_LENGTH } from './dictionary.js';
import { createKeyboardView } from './ui/keyboardView.js';
import { createPageView } from './ui/pageView.js';
import { createStrikePanel } from './ui/strikePanel.js';
import { renderRulesCard } from './ui/rulesCard.js';
import { renderHowToPlay } from './ui/howToPlay.js';
import { renderEndOfPage } from './ui/endOfPage.js';
import { renderPauseMenu } from './ui/pauseMenu.js';
import { formatNumber, pulseClass } from './ui/dom.js';
import { loadRecords, recordPage } from './records.js';

/** How long the last strike shows before the end-of-page sheet slides in. */
const END_DELAY_MS = 1100;

const byId = (id) => document.getElementById(id);

/** A typewriter number nobody chose: 1 to MAX_TYPEWRITER. */
export function randomTypewriter() {
  return 1 + Math.floor(Math.random() * MAX_TYPEWRITER);
}

export function createController(dictionary, audio) {
  const overlay = byId('overlay');
  const feedbackNode = byId('feedback');
  const strikeButton = byId('button-strike');
  const hintCount = byId('hint-count');
  const records = loadRecords();

  let game = null;
  let mode = 'title';
  let message = null;
  let endTimer = 0;
  let lastScoreShown = -1;
  let newBest = false;

  const keyboardView = createKeyboardView(byId('keyboard'), (letter) => act({ type: 'letter', letter }));
  const pageView = createPageView(byId('paper-lines'));
  const panel = createStrikePanel(byId('strike-report'), byId('meter'));
  renderRulesCard(byId('rules-card'));

  // ---- painting ----

  function idleMessage() {
    if (game.over) return { kind: '', text: 'This page is finished.' };
    const preview = game.preview();
    if (game.typed.length === 0) {
      const stamp = game.currentStamp;
      return { kind: '', text: stamp ? `Line ${game.lineIndex + 1} carries a stamp: ${stamp.label} doubles it.` : 'Type a word. Every letter wears its key down a notch.' };
    }
    if (!preview) return { kind: '', text: `Keep typing: words need ${MIN_WORD_LENGTH}+ letters.` };
    const extras = [];
    if (preview.goldLetters.length > 0) extras.push(`gold ×${2 ** preview.goldLetters.length}`);
    if (preview.stampMet) extras.push('stamp ×2');
    return { kind: '', text: `${game.typed.toUpperCase()} would score ${formatNumber(preview.total)}${extras.length ? ` (${extras.join(', ')})` : ''}. Enter to strike.` };
  }

  function paintFeedback() {
    const shown = message ?? idleMessage();
    feedbackNode.className = `feedback ${shown.kind}`.trim();
    feedbackNode.textContent = shown.text;
  }

  function paint() {
    keyboardView.update(game.keyboard, game.typed);
    pageView.update(game);
    panel.update(game);
    const number = String(game.machine.number).padStart(4, '0');
    byId('machine-tag').textContent = `Typewriter No. ${number}`;
    const gold = [...game.keyboard.gold].map((letter) => letter.toUpperCase()).join(' & ');
    byId('paper-title').textContent = `No. ${number} · gold keys ${gold}`;
    const bonus = byId('paper-bonus');
    const full = game.endReason === 'full';
    bonus.textContent = full ? 'FULL PAGE ×2!' : `Fill all ${PAGE_LINES} lines: page ×2`;
    bonus.classList.toggle('won', full);
    byId('stat-line').textContent = `${Math.min(game.lines.length + 1, PAGE_LINES)}/${PAGE_LINES}`;
    const scoreNode = byId('stat-score');
    const score = game.total;
    scoreNode.textContent = formatNumber(score);
    if (score !== lastScoreShown && lastScoreShown >= 0) pulseClass(scoreNode, 'bump', 460);
    lastScoreShown = score;
    hintCount.textContent = `${game.hintsLeft} left · Tab`;
    byId('button-hint').disabled = game.hintsLeft === 0 && !game.hint;
    strikeButton.classList.toggle('ready', !game.over && game.typed.length >= MIN_WORD_LENGTH);
    paintFeedback();
  }

  // ---- screens ----

  function closeOverlay() {
    overlay.hidden = true;
    overlay.replaceChildren();
  }

  function showTitle() {
    mode = game && game.lines.length > 0 && !game.over ? 'help' : 'title';
    const button = renderHowToPlay(overlay, {
      number: game.machine.number,
      best: records.best,
      playing: mode === 'help',
      onStart: () => act({ type: 'strike' }),
    });
    button.focus({ preventScroll: true });
  }

  function showMenu() {
    mode = 'menu';
    const first = renderPauseMenu(overlay, [
      { label: 'Back to the page', hint: 'Esc', primary: true, action: () => resume() },
      { label: 'How to play', hint: '?', action: () => showTitle() },
      { label: 'Pull the page out', hint: 'ends this page and scores it', action: () => pullPage() },
      { label: 'New typewriter', hint: 'a fresh page on another machine', action: () => startPage(randomTypewriter()) },
    ]);
    first.focus({ preventScroll: true });
  }

  function showEnd() {
    mode = 'end';
    const button = renderEndOfPage(overlay, game, {
      best: records.best,
      newBest,
      onNext: () => startPage(randomTypewriter()),
      onRetry: () => startPage(game.machine.number),
    });
    button.focus({ preventScroll: true });
  }

  function resume() {
    mode = 'play';
    closeOverlay();
    paint();
  }

  // ---- the page ----

  function startPage(number) {
    clearTimeout(endTimer);
    game = createPageGame(dictionary, number);
    records.lastNumber = number;
    message = null;
    newBest = false;
    lastScoreShown = -1;
    mode = 'play';
    closeOverlay();
    paint();
  }

  function finishPage(delay) {
    newBest = recordPage(records, game.total, game.machine.number);
    paint();
    clearTimeout(endTimer);
    if (delay === 0) showEnd();
    else endTimer = setTimeout(showEnd, delay);
  }

  function pullPage() {
    if (game.over) return;
    game.end('pulled');
    audio.pull();
    mode = 'play';
    closeOverlay();
    finishPage(400);
  }

  function typeLetter(letter) {
    const result = game.typeLetter(letter);
    if (result.ok) {
      message = null;
      const index = letter.charCodeAt(0) - 97;
      audio.clack(game.keyboard.start[index] - game.keyboard.notches[index]);
      keyboardView.pulse(letter, 'pressed');
    } else {
      message = { kind: 'bad', text: result.message };
      audio.refuse();
      keyboardView.pulse(letter, 'refused');
    }
    paint();
  }

  function strike() {
    const result = game.strike();
    if (!result.ok) {
      message = { kind: 'bad', text: result.message };
      audio.refuse();
      paint();
      return;
    }
    audio.strike();
    pulseClass(strikeButton, 'pulled', 260);
    const { score } = result;
    const extras = [`${score.length}×${score.length}`];
    for (const letter of score.goldLetters) extras.push(`gold ${letter.toUpperCase()} ×2`);
    if (score.stampMet) extras.push('stamp ×2');
    if (result.cracked.length > 0) {
      audio.crack();
      for (const letter of result.cracked) keyboardView.pulse(letter, 'snapped');
      const names = result.cracked.map((letter) => letter.toUpperCase()).join(', ');
      message = { kind: 'warn', text: `+${formatNumber(score.total)} for ${result.word.toUpperCase()} · SNAP! ${names} cracked · ${formatNumber(result.typeableAfter)} words still typeable` };
    } else {
      message = { kind: 'good', text: `+${formatNumber(score.total)} for ${result.word.toUpperCase()} (${extras.join(', ')})` };
    }
    if (score.multiplier > 1) audio.chime(Math.log2(score.multiplier) + 1);
    if (game.over) finishPage(END_DELAY_MS);
    else paint();
  }

  // ---- actions ----

  /** Handles one action from the keyboard, the mouse or a staged screenshot. */
  function act(action) {
    audio.unlock();
    if (mode === 'title' || mode === 'help') {
      if (action.type === 'strike' || action.type === 'menu' || action.type === 'help') {
        if (mode === 'title') startPage(game.machine.number);
        else resume();
      }
      return;
    }
    if (mode === 'menu') {
      if (action.type === 'menu') resume();
      else if (action.type === 'help') showTitle();
      return;
    }
    if (mode === 'end') {
      if (action.type === 'strike') startPage(randomTypewriter());
      else if (action.type === 'letter' && action.letter === 'r') startPage(game.machine.number);
      return;
    }
    if (game.over) return;
    switch (action.type) {
      case 'letter':
        typeLetter(action.letter);
        break;
      case 'erase':
        if (game.backspace()) {
          message = null;
          audio.clack(0);
        }
        paint();
        break;
      case 'strike':
        strike();
        break;
      case 'hint': {
        const hint = game.takeHint();
        message = hint ? { kind: 'good', text: `Hint: try ${hint.pattern} (${hint.length} letters). ${game.hintsLeft} hint${game.hintsLeft === 1 ? '' : 's'} left.` } : { kind: 'bad', text: 'No hints left on this page.' };
        paint();
        break;
      }
      case 'help':
        showTitle();
        break;
      case 'menu':
        showMenu();
        break;
      case 'pull':
        pullPage();
        break;
      default:
        break;
    }
  }

  byId('button-erase').addEventListener('click', () => act({ type: 'erase' }));
  byId('button-hint').addEventListener('click', () => act({ type: 'hint' }));
  byId('button-pull').addEventListener('click', () => act({ type: 'pull' }));
  strikeButton.addEventListener('click', () => act({ type: 'strike' }));
  byId('button-help').addEventListener('click', () => act({ type: 'help' }));
  byId('button-menu').addEventListener('click', () => act({ type: 'menu' }));
  const soundButton = byId('button-sound');
  soundButton.addEventListener('click', () => {
    soundButton.classList.toggle('off', !audio.toggle());
    soundButton.blur();
  });
  // Buttons keep no focus, so Enter always strikes rather than pressing the last button clicked.
  for (const button of document.querySelectorAll('#typewriter button, #topbar button')) {
    button.addEventListener('mouseup', () => button.blur());
  }

  return {
    act,
    /** Opens the title sheet over a fresh page on typewriter `number`. */
    open(number) {
      game = createPageGame(dictionary, number);
      paint();
      showTitle();
    },
    startPage,
    showTitle,
    showMenu,
    /** Ends the page now with no delay (for staged screenshots). */
    finishNow() {
      clearTimeout(endTimer);
      showEnd();
    },
    get game() {
      return game;
    },
    get mode() {
      return mode;
    },
  };
}
