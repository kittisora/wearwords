// The screenshot scenes behind ?shot=<name>. Each one plays a real page forward through the
// controller, the same calls a player's keys make, on typewriter No. 8 (gold S and H; stamps on
// lines 3, 6 and 7), so every frame is the game's own rules and drawing:
//   howto  the title sheet with the rules, over a fresh page
//   play   line 6: GHOST has just snapped three keys and CHIMNEY is being typed for a stamp
//   late   line 8: the vowels nearly gone, a hint showing and a refused letter
//   end    the finished page: all ten lines, doubled
const NUMBER = 8;
const OPENING = ['shadow', 'planet', 'stormy', 'quick', 'ghost'];
const MIDDLE = ['chimney', 'blizzard'];
const CLOSING = ['jump', 'pluck', 'brew'];

function typeWord(controller, word) {
  for (const letter of word) controller.act({ type: 'letter', letter });
}

function strikeWords(controller, words) {
  for (const word of words) {
    typeWord(controller, word);
    controller.act({ type: 'strike' });
  }
}

const SCENES = {
  howto(controller) {
    controller.open(NUMBER);
  },
  play(controller) {
    controller.startPage(NUMBER);
    strikeWords(controller, OPENING);
    typeWord(controller, 'chimney');
  },
  late(controller) {
    controller.startPage(NUMBER);
    strikeWords(controller, [...OPENING, ...MIDDLE]);
    controller.act({ type: 'hint' });
    typeWord(controller, 'quee');
  },
  end(controller) {
    controller.startPage(NUMBER);
    strikeWords(controller, [...OPENING, ...MIDDLE, ...CLOSING]);
    controller.finishNow();
  },
};

/** Waits for two painted frames. */
function settle() {
  return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}

/** Stages scene `name` (any unknown name is the title sheet) and marks the page ready. */
export async function stageShot(name, controller) {
  document.getElementById('stage').classList.add('still');
  (SCENES[name] ?? SCENES.howto)(controller);
  if (document.fonts?.ready) await document.fonts.ready;
  await settle();
  window.__shotReady = true;
}
