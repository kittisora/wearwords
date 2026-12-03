// The game on screen: holds the manuscript being typed and moves between the title sheet, the
// page, the pause menu, the editor's verdict on each page and the last sheet. Every key press and
// click arrives here as an action; the controller asks the rules (manuscript.js, pageGame.js)
// what happened, then repaints the views and plays sounds.
import { createManuscript } from './manuscript.js';
import { MAX_TYPEWRITER, PAGE_LINES } from './typewriterRoll.js';
import { MIN_WORD_LENGTH } from './dictionary.js';
import { ghostsOffered } from './ghostPrint.js';
import { createKeyboardView } from './ui/keyboardView.js';
import { createPageView } from './ui/pageView.js';
import { createSidePanel } from './ui/sidePanel.js';
import { renderPageTrack } from './ui/pageTrack.js';
import { renderHowToPlay } from './ui/howToPlay.js';
import { renderPageVerdict } from './ui/pageVerdict.js';
import { renderLastSheet } from './ui/lastSheet.js';
import { renderPauseMenu } from './ui/pauseMenu.js';
import { formatNumber, pulseClass } from './ui/dom.js';
import { loadRecords, recordManuscript } from './records.js';

/** How long the last strike of a page shows before the editor's verdict slides in. */
const VERDICT_DELAY_MS = 1200;

const byId = (id) => document.getElementById(id);
const upper = (letters) => letters.map((letter) => letter.toUpperCase()).join(' ');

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

  let manuscript = null;
  let mode = 'title';
  let message = null;
  let verdictTimer = 0;
  let lastScoreShown = -1;
  let newBest = false;

  const keyboardView = createKeyboardView(byId('keyboard'), (letter) => act({ type: 'letter', letter }));
  const pageView = createPageView(byId('carbon-line'), byId('paper-lines'));
  const panel = createSidePanel(byId('editor-card'), byId('meter-card'), byId('strike-card'));

  // ---- painting ----

  /** The pencil note under the line being typed when nothing has just happened. */
  function idleNote() {
    const page = manuscript.page;
    if (page.over) return { kind: '', text: 'This page is finished.' };
    if (page.hint) return { kind: 'tip', text: `Hint: ${page.hint.pattern} (${page.hint.length} letters${page.hint.ghosts ? `, ${page.hint.ghosts} ghost${page.hint.ghosts === 1 ? '' : 's'}` : ''})` };
    const preview = page.preview();
    if (page.typed.length === 0) {
      const stamp = page.currentStamp;
      const offered = ghostsOffered(page.above, manuscript.keyboard.notches);
      if (stamp) return { kind: 'tip', text: `Stamp on this line: ${stamp.label} doubles it.` };
      if (offered.length > 0) return { kind: 'tip', text: `Pale letters show where cracked ${upper(offered)} can still print as ghosts.` };
      return { kind: 'tip', text: 'Type a word. Every letter files a notch off its key.' };
    }
    if (!preview) return { kind: 'tip', text: `Keep typing: words need ${MIN_WORD_LENGTH}+ letters.` };
    const extras = [];
    if (preview.ghosts > 0) extras.push(`${preview.ghosts} ghost${preview.ghosts === 1 ? '' : 's'} free`);
    if (preview.goldLetters.length > 0) extras.push(`gold ×${2 ** preview.goldLetters.length}`);
    if (preview.stampMet) extras.push('stamp ×2');
    return { kind: 'tip', text: `${page.typed.toUpperCase()} would score ${formatNumber(preview.total)}${extras.length ? ` (${extras.join(', ')})` : ''}. Enter strikes.` };
  }

  function paint() {
    const page = manuscript.page;
    const note = message ?? idleNote();
    keyboardView.update(manuscript.keyboard, page.typed, page.over ? '' : page.above);
    pageView.update(page, manuscript.keyboard, note);
    panel.update(manuscript);
    renderPageTrack(byId('page-track'), manuscript);
    const number = String(manuscript.machine.number).padStart(4, '0');
    const gold = [...manuscript.keyboard.gold].map((letter) => letter.toUpperCase()).join(' ');
    byId('paper-title').textContent = `Page ${page.pageIndex + 1} of ${manuscript.pageCount} · No. ${number} · gold ${gold}`;
    const bonus = byId('paper-bonus');
    const full = page.endReason === 'full';
    bonus.textContent = full ? 'FULL PAGE ×2!' : `${PAGE_LINES} lines filled: page ×2`;
    bonus.classList.toggle('won', full);
    const scoreNode = byId('stat-score');
    const score = manuscript.total;
    scoreNode.textContent = formatNumber(score);
    if (score !== lastScoreShown && lastScoreShown >= 0) pulseClass(scoreNode, 'bump', 460);
    lastScoreShown = score;
    hintCount.textContent = `${page.hintsLeft} left · Tab`;
    byId('button-hint').disabled = page.hintsLeft === 0 && !page.hint;
    strikeButton.classList.toggle('ready', !page.over && page.typed.length >= MIN_WORD_LENGTH);
    feedbackNode.textContent = note.text;
  }

  // ---- screens ----

  function closeOverlay() {
    overlay.hidden = true;
    overlay.replaceChildren();
  }

  function showTitle() {
    const playing = manuscript.page.lines.length > 0 || manuscript.pageIndex > 0;
    mode = playing ? 'help' : 'title';
    const button = renderHowToPlay(overlay, {
      number: manuscript.machine.number,
      best: records.best,
      playing,
      onStart: () => act({ type: 'strike' }),
    });
    button.focus({ preventScroll: true });
  }

  function showMenu() {
    mode = 'menu';
    const first = renderPauseMenu(overlay, [
      { label: 'Back to the page', hint: 'Esc', primary: true, action: () => resume() },
      { label: 'How to play', hint: '?', action: () => showTitle() },
      { label: 'Pull the page out', hint: 'hand it to the editor as it is', action: () => pullPage() },
      { label: 'New typewriter', hint: 'start a fresh manuscript', action: () => startManuscript(randomTypewriter()) },
    ]);
    first.focus({ preventScroll: true });
  }

  /** The editor's verdict on the page just finished, or the last sheet if the manuscript is over. */
  function showVerdict() {
    if (manuscript.over) {
      mode = 'end';
      const button = renderLastSheet(overlay, manuscript.summary(), {
        best: records.best,
        newBest,
        onNext: () => startManuscript(randomTypewriter()),
        onRetry: () => startManuscript(manuscript.machine.number),
      });
      if (manuscript.state === 'published') audio.chime(4);
      else audio.refuse();
      button.focus({ preventScroll: true });
      return;
    }
    mode = 'verdict';
    const summary = manuscript.pages[manuscript.pages.length - 1];
    const button = renderPageVerdict(overlay, summary, manuscript, { onNext: () => act({ type: 'strike' }) });
    audio.chime(3);
    button.focus({ preventScroll: true });
  }

  function resume() {
    mode = 'play';
    closeOverlay();
    paint();
  }

  // ---- the manuscript ----

  function startManuscript(number) {
    clearTimeout(verdictTimer);
    manuscript = createManuscript(dictionary, number);
    records.lastNumber = number;
    message = null;
    newBest = false;
    lastScoreShown = -1;
    mode = 'play';
    closeOverlay();
    paint();
  }

  function turnPage() {
    manuscript.turnPage();
    message = null;
    mode = 'play';
    closeOverlay();
    audio.pull();
    paint();
    if (manuscript.over) finishPage(VERDICT_DELAY_MS);
  }

  /** The page has ended: show it a moment, then the editor's verdict. */
  function finishPage(delay) {
    if (manuscript.over) newBest = recordManuscript(records, manuscript.summary().total, manuscript.machine.number, manuscript.state);
    paint();
    clearTimeout(verdictTimer);
    mode = 'waiting';
    if (delay === 0) showVerdict();
    else verdictTimer = setTimeout(showVerdict, delay);
  }

  function pullPage() {
    if (!manuscript.pull()) return;
    audio.pull();
    closeOverlay();
    finishPage(500);
  }

  function typeLetter(letter) {
    const result = manuscript.typeLetter(letter);
    if (result.ok) {
      message = null;
      const index = letter.charCodeAt(0) - 97;
      if (result.ghost) audio.ghost();
      else audio.clack(manuscript.keyboard.full[index] - manuscript.keyboard.notches[index]);
      keyboardView.pulse(letter, 'pressed');
      if (result.slid !== 0) message = { kind: 'tip', text: `The carriage slid ${Math.abs(result.slid)} to put the ghost ${letter.toUpperCase()} under its twin.` };
    } else {
      message = { kind: 'bad', text: result.message };
      audio.refuse();
      keyboardView.pulse(letter, 'refused');
    }
    paint();
  }

  function slide(delta) {
    const result = manuscript.slide(delta);
    if (result.ok) {
      message = null;
      audio.clack(0);
    } else {
      message = { kind: 'bad', text: result.message };
      audio.refuse();
    }
    paint();
  }

  function strike() {
    const result = manuscript.strike();
    if (!result.ok) {
      message = { kind: 'bad', text: result.message };
      audio.refuse();
      paint();
      return;
    }
    audio.strike();
    pulseClass(strikeButton, 'pulled', 260);
    const { score } = result;
    const ghosts = result.ghostCount > 0 ? ` with ${result.ghostCount} ghost${result.ghostCount === 1 ? '' : 's'}` : '';
    if (result.cracked.length > 0) {
      audio.crack();
      for (const letter of result.cracked) keyboardView.pulse(letter, 'snapped');
      message = { kind: 'warn', text: `+${formatNumber(score.total)}${ghosts}. SNAP! ${upper(result.cracked)} cracked: ghosts only from now on.` };
    } else {
      message = { kind: 'good', text: `+${formatNumber(score.total)} for ${result.word.toUpperCase()}${ghosts}.` };
    }
    if (score.multiplier > 1) audio.chime(Math.log2(score.multiplier) + 1);
    if (manuscript.page.over) finishPage(VERDICT_DELAY_MS);
    else paint();
  }

  // ---- actions ----

  /** Handles one action from the keyboard, the mouse or a staged screenshot. */
  function act(action) {
    audio.unlock();
    if (mode === 'title' || mode === 'help') {
      if (action.type === 'strike' || action.type === 'menu' || action.type === 'help') {
        if (mode === 'title') startManuscript(manuscript.machine.number);
        else resume();
      }
      return;
    }
    if (mode === 'menu') {
      if (action.type === 'menu') resume();
      else if (action.type === 'help') showTitle();
      return;
    }
    if (mode === 'verdict') {
      if (action.type === 'strike') turnPage();
      return;
    }
    if (mode === 'end') {
      if (action.type === 'strike') startManuscript(randomTypewriter());
      else if (action.type === 'letter' && action.letter === 'r') startManuscript(manuscript.machine.number);
      return;
    }
    if (mode !== 'play' || manuscript.page.over) return;
    switch (action.type) {
      case 'letter':
        typeLetter(action.letter);
        break;
      case 'erase':
        if (manuscript.backspace()) {
          message = null;
          audio.clack(0);
        }
        paint();
        break;
      case 'left':
        slide(-1);
        break;
      case 'right':
        slide(1);
        break;
      case 'strike':
        strike();
        break;
      case 'hint': {
        const hint = manuscript.takeHint();
        message = hint ? null : { kind: 'bad', text: 'No hints left on this page.' };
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
  byId('button-left').addEventListener('click', () => act({ type: 'left' }));
  byId('button-right').addEventListener('click', () => act({ type: 'right' }));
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
    /** Opens the title sheet over a fresh manuscript on typewriter `number`. */
    open(number) {
      manuscript = createManuscript(dictionary, number);
      paint();
      showTitle();
    },
    startManuscript,
    showTitle,
    showMenu,
    /** Shows the verdict or last sheet now, with no delay (for staged screenshots). */
    verdictNow() {
      clearTimeout(verdictTimer);
      showVerdict();
    },
    get manuscript() {
      return manuscript;
    },
    get mode() {
      return mode;
    },
  };
}
