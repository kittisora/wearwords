// Typewriter sounds, made on the fly with Web Audio (no sound files): the clack of a key, the
// ratchet of the strike lever and its bell, the hollow tap of a ghost letter, the crack of a key
// breaking, a dull thunk for a refused letter, and a rising chime for a big score or an accepted
// page. The audio starts on the first key or click.

export function createAudio() {
  let context = null;
  let master = null;
  let noise = null;
  let enabled = true;

  function ready() {
    if (!enabled) return false;
    if (!context) {
      const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContextClass) return false;
      context = new AudioContextClass();
      master = context.createGain();
      master.gain.value = 0.55;
      master.connect(context.destination);
      noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const data = noise.getChannelData(0);
      for (let index = 0; index < data.length; index += 1) data[index] = Math.random() * 2 - 1;
    }
    if (context.state === 'suspended') context.resume();
    return true;
  }

  /** A burst of filtered noise: the body of every mechanical sound. */
  function burst({ at = 0, length = 0.04, frequency = 2500, q = 1.2, gain = 0.5, type = 'bandpass' }) {
    const start = context.currentTime + at;
    const source = context.createBufferSource();
    source.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const amp = context.createGain();
    amp.gain.setValueAtTime(gain, start);
    amp.gain.exponentialRampToValueAtTime(0.001, start + length);
    source.connect(filter).connect(amp).connect(master);
    source.start(start, Math.random() * 0.5, length + 0.02);
  }

  /** A short decaying tone. */
  function tone({ at = 0, frequency = 440, length = 0.3, gain = 0.2, type = 'sine', slide = 0 }) {
    const start = context.currentTime + at;
    const oscillator = context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (slide) oscillator.frequency.exponentialRampToValueAtTime(Math.max(30, frequency + slide), start + length);
    const amp = context.createGain();
    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.exponentialRampToValueAtTime(gain, start + 0.008);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + length);
    oscillator.connect(amp).connect(master);
    oscillator.start(start);
    oscillator.stop(start + length + 0.05);
  }

  return {
    get enabled() {
      return enabled;
    },
    toggle() {
      enabled = !enabled;
      if (!enabled && context) context.suspend();
      return enabled;
    },
    /** Wakes the audio on a user gesture, as browsers require. */
    unlock() {
      ready();
    },
    /** One key striking the paper; a worn key sounds duller. */
    clack(wear = 0) {
      if (!ready()) return;
      burst({ length: 0.035, frequency: 3200 - wear * 500 + Math.random() * 600, q: 1.5, gain: 0.55 });
      burst({ at: 0.004, length: 0.05, frequency: 300, q: 0.8, gain: 0.35, type: 'lowpass' });
    },
    /** The strike lever: a short ratchet, then the carriage bell. */
    strike() {
      if (!ready()) return;
      for (let click = 0; click < 5; click += 1) burst({ at: click * 0.03, length: 0.02, frequency: 1800 + click * 120, q: 3, gain: 0.25 });
      tone({ at: 0.18, frequency: 2093, length: 0.9, gain: 0.16 });
      tone({ at: 0.18, frequency: 4186, length: 0.5, gain: 0.05 });
    },
    /** A ghost letter: a cracked key's soft, hollow tap and a breath of air. */
    ghost() {
      if (!ready()) return;
      burst({ length: 0.12, frequency: 5200, q: 0.7, gain: 0.18, type: 'highpass' });
      tone({ frequency: 660, length: 0.28, gain: 0.07, type: 'sine', slide: 220 });
      tone({ at: 0.03, frequency: 990, length: 0.24, gain: 0.04, type: 'sine', slide: 330 });
    },
    /** A key cracking. */
    crack() {
      if (!ready()) return;
      burst({ at: 0.22, length: 0.12, frequency: 1200, q: 0.6, gain: 0.9 });
      burst({ at: 0.24, length: 0.25, frequency: 180, q: 0.5, gain: 0.6, type: 'lowpass' });
      tone({ at: 0.22, frequency: 220, length: 0.25, gain: 0.12, type: 'square', slide: -150 });
    },
    /** A letter or word the typewriter refuses. */
    refuse() {
      if (!ready()) return;
      tone({ frequency: 150, length: 0.16, gain: 0.18, type: 'triangle', slide: -60 });
      burst({ length: 0.06, frequency: 400, q: 0.7, gain: 0.3, type: 'lowpass' });
    },
    /** A rising chime, longer for a bigger score. */
    chime(steps = 2) {
      if (!ready()) return;
      const notes = [784, 988, 1175, 1568];
      for (let step = 0; step < Math.min(steps, notes.length); step += 1) tone({ at: 0.3 + step * 0.08, frequency: notes[step], length: 0.35, gain: 0.08, type: 'triangle' });
    },
    /** The sheet pulled out of the platen. */
    pull() {
      if (!ready()) return;
      for (let click = 0; click < 12; click += 1) burst({ at: click * 0.025, length: 0.02, frequency: 1400 + click * 60, q: 2.5, gain: 0.18 });
      burst({ at: 0.32, length: 0.3, frequency: 900, q: 0.4, gain: 0.25 });
    },
  };
}
