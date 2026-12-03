// The screenshot scenes behind ?shot=<name>. Each one plays a real manuscript forward through the
// controller, the same calls a player's keys make, on typewriter No. 9 (gold H and R), so every
// frame is the game's own rules and drawing:
//   howto   the title sheet with the rules, over a fresh manuscript
//   play    page 2, line 6: MARCHING slid under LURCHING, five of its letters printing as ghosts
//   late    page 3, line 9: most keys cracked, the words left nearly gone, a refused letter
//   verdict the editor's verdict on page 1
//   end     the last sheet: three pages, published
const NUMBER = 9;
const PAGES = [
  ['cathedral', 'bothering', 'chorusing', 'jellyfish', 'belly', 'jelly', 'teddy', 'exam', 'swamp', 'soap'],
  ['shower', 'flower', 'gathering', 'perching', 'lurching', 'marching', 'chimp', 'dizzy', 'bibs', 'kids'],
  ['chunky', 'bomb', 'daughters', 'damp', 'jazzy', 'pack', 'fact', 'valid', 'flip', 'limb'],
];

function typeWord(controller, word) {
  for (const letter of word) controller.act({ type: 'letter', letter });
}

function strikeWords(controller, words) {
  for (const word of words) {
    typeWord(controller, word);
    controller.act({ type: 'strike' });
  }
}

/** Types whole pages, letting the editor accept each one and rolling in the next. */
function typePages(controller, count) {
  for (let page = 0; page < count; page += 1) {
    strikeWords(controller, PAGES[page]);
    controller.verdictNow();
    if (page < count - 1 || count < PAGES.length) controller.act({ type: 'strike' });
  }
}

const SCENES = {
  howto(controller) {
    controller.open(NUMBER);
  },
  play(controller) {
    controller.startManuscript(NUMBER);
    typePages(controller, 1);
    strikeWords(controller, PAGES[1].slice(0, 5));
    typeWord(controller, 'marching');
  },
  late(controller) {
    controller.startManuscript(NUMBER);
    typePages(controller, 2);
    strikeWords(controller, PAGES[2].slice(0, 8));
    typeWord(controller, 'wat');
  },
  verdict(controller) {
    controller.startManuscript(NUMBER);
    strikeWords(controller, PAGES[0]);
    controller.verdictNow();
  },
  end(controller) {
    controller.startManuscript(NUMBER);
    typePages(controller, 3);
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
