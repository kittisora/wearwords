// Boot: scale the 1280x720 stage to the window, read the word lists, then open the title sheet on
// a typewriter (?seed=N picks its number). ?shot=<scene> stages a screenshot scene instead and
// sets window.__shotReady once it is painted.
import { loadDictionary } from './dictionary.js';
import { createAudio } from './audio.js';
import { listenForKeys } from './input.js';
import { createController, randomTypewriter } from './controller.js';
import { MAX_TYPEWRITER } from './typewriterRoll.js';
import { stageShot } from './shots.js';

const stage = document.getElementById('stage');

function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  stage.style.setProperty('--scale', String(Math.max(0.3, scale)));
}

async function boot() {
  fitStage();
  window.addEventListener('resize', fitStage);
  const params = new URLSearchParams(window.location.search);
  const seed = Number.parseInt(params.get('seed') ?? '', 10);
  const number = seed >= 1 && seed <= MAX_TYPEWRITER ? seed : randomTypewriter();
  const feedback = document.getElementById('feedback');
  feedback.textContent = 'Oiling the typewriter (reading the word lists)…';

  let dictionary;
  try {
    dictionary = await loadDictionary(new URL('../data/', import.meta.url));
  } catch (error) {
    feedback.className = 'feedback bad';
    feedback.textContent = `The word lists could not be read: serve game/ over HTTP and reload. (${error.message})`;
    return;
  }

  const audio = createAudio();
  const controller = createController(dictionary, audio);
  const shot = params.get('shot');
  if (shot) {
    audio.toggle();
    await stageShot(shot, controller, number);
    return;
  }
  listenForKeys((action) => controller.act(action));
  controller.open(number);
}

boot();
