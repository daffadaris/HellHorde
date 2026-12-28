// Every sound is made here with the browser's Web Audio, so there are no audio files.
// Each layer is [wave shape or 'noise', start Hz, end Hz, seconds, volume, delay]. For noise, Hz is the low-pass cutoff.
export const SOUNDS = {
  bolt: [['square', 900, 340, 0.05, 0.05]],
  cannon: [['noise', 1100, 160, 0.14, 0.22], ['sine', 140, 60, 0.14, 0.24]],
  frost: [['triangle', 1500, 950, 0.1, 0.08]],
  gale: [['noise', 500, 2600, 0.45, 0.14], ['sawtooth', 130, 104, 0.4, 0.07]],
  bone: [['triangle', 720, 210, 0.12, 0.08], ['noise', 1500, 600, 0.05, 0.05]],
  alchemist: [['sine', 300, 720, 0.12, 0.07], ['noise', 900, 400, 0.08, 0.05]],
  splash: [['noise', 2400, 300, 0.3, 0.12], ['sine', 480, 160, 0.16, 0.07]],
  blade: [['triangle', 2600, 1700, 0.16, 0.05], ['noise', 6000, 3000, 0.14, 0.05]],
  hex: [['sine', 520, 1240, 0.16, 0.06], ['square', 780, 330, 0.14, 0.03, 0.12]],
  hook: [['square', 210, 120, 0.06, 0.07], ['noise', 3400, 900, 0.18, 0.08, 0.03]],
  sprout: [['noise', 300, 900, 0.35, 0.12], ['triangle', 110, 190, 0.3, 0.08]],
  tune: [['triangle', 784, 784, 0.14, 0.09], ['triangle', 988, 988, 0.14, 0.09, 0.14], ['triangle', 880, 880, 0.14, 0.09, 0.28], ['triangle', 1175, 1175, 0.3, 0.09, 0.42]],
  rage: [['sawtooth', 130, 74, 0.3, 0.1], ['noise', 700, 260, 0.26, 0.07]],
  slash: [['noise', 5200, 1900, 0.07, 0.07], ['triangle', 1900, 1300, 0.05, 0.03]],
  rise: [['sine', 180, 520, 0.4, 0.07], ['triangle', 270, 660, 0.35, 0.03, 0.05]],
  pop: [['noise', 1400, 200, 0.18, 0.16], ['sine', 260, 90, 0.14, 0.1]],
  heal: [['sine', 520, 780, 0.25, 0.05], ['sine', 780, 1170, 0.3, 0.03, 0.08]],
  hiss: [['noise', 7000, 900, 0.8, 0.2], ['sawtooth', 90, 55, 0.6, 0.1]],
  beam: [['sine', 420, 980, 0.3, 0.05], ['triangle', 640, 1300, 0.3, 0.03]],
  ship: [['noise', 900, 120, 0.2, 0.24], ['sine', 120, 50, 0.18, 0.2], ['noise', 800, 110, 0.2, 0.18, 0.09]],
  light: [['sine', 700, 1050, 0.35, 0.06], ['triangle', 1050, 1400, 0.3, 0.03, 0.04]],
  dig: [['noise', 420, 150, 0.22, 0.2], ['noise', 600, 200, 0.14, 0.14, 0.12]],
  raise: [['triangle', 130, 390, 0.5, 0.09], ['sawtooth', 65, 98, 0.5, 0.05], ['noise', 900, 2400, 0.25, 0.05, 0.2]],
  mangonel: [['sawtooth', 70, 190, 0.16, 0.08], ['noise', 200, 900, 0.3, 0.1], ['square', 140, 60, 0.12, 0.08, 0.12]],
  hurl: [['noise', 300, 1500, 0.25, 0.08], ['sawtooth', 120, 260, 0.2, 0.05]],
  rock: [['noise', 420, 60, 0.35, 0.26], ['triangle', 90, 40, 0.3, 0.16]],
  fare: [['triangle', 988, 988, 0.09, 0.07], ['triangle', 1319, 1319, 0.2, 0.07, 0.08], ['sine', 2637, 2637, 0.25, 0.03, 0.08]],
  toll: [['sine', 392, 388, 2, 0.16], ['sine', 938, 930, 1.1, 0.06], ['triangle', 196, 195, 2.2, 0.08], ['noise', 2600, 500, 0.05, 0.08]],
  charge: [['sawtooth', 233, 311, 0.35, 0.06], ['sawtooth', 311, 466, 0.5, 0.06, 0.18], ['noise', 260, 130, 0.12, 0.16, 0.1], ['noise', 260, 130, 0.12, 0.16, 0.3], ['noise', 260, 130, 0.12, 0.16, 0.5]],
  gate: [['noise', 160, 700, 1.4, 0.3], ['sawtooth', 48, 82, 1.5, 0.2], ['noise', 2000, 90, 0.6, 0.3, 1.1]],
  griffin: [['sawtooth', 1900, 980, 0.32, 0.07], ['noise', 900, 2200, 0.35, 0.09]],
  pour: [['noise', 240, 700, 1.4, 0.22], ['triangle', 82, 62, 0.9, 0.16], ['square', 170, 120, 0.09, 0.07]],
  lava: [['noise', 130, 520, 1.6, 0.26], ['sine', 58, 40, 1.4, 0.24], ['noise', 700, 160, 0.9, 0.1, 0.8]],
  roar: [['sawtooth', 92, 44, 1.5, 0.26], ['sawtooth', 138, 61, 1.4, 0.15, 0.03], ['noise', 720, 130, 1.6, 0.3]],
  firework: [['sine', 700, 1900, 0.3, 0.03], ['noise', 3800, 300, 0.5, 0.16, 0.3], ['sine', 110, 46, 0.25, 0.14, 0.3]],
  cheer: [['noise', 700, 1500, 0.7, 0.07], ['noise', 1700, 800, 1.6, 0.09, 0.4], ['sawtooth', 262, 392, 0.5, 0.02, 0.1], ['sawtooth', 330, 494, 0.55, 0.02, 0.16], ['sawtooth', 415, 587, 0.5, 0.016, 0.24]],
  dawn: [['triangle', 262, 262, 1.6, 0.1], ['triangle', 330, 330, 1.6, 0.09, 0.25], ['triangle', 392, 392, 1.8, 0.09, 0.5], ['sine', 784, 784, 2.4, 0.07, 0.8]],
  tide: [['noise', 300, 1500, 1.1, 0.16], ['noise', 1500, 260, 1.2, 0.12, 0.7]],
  fall: [['sine', 620, 120, 0.4, 0.07]],
  arrow: [['noise', 3200, 1300, 0.06, 0.06]],
  shell: [['noise', 700, 70, 0.28, 0.26], ['sine', 90, 36, 0.24, 0.24]],
  smite: [['sawtooth', 1700, 80, 0.28, 0.12], ['noise', 4200, 260, 0.35, 0.3]],
  freeze: [['triangle', 2300, 520, 0.5, 0.14], ['noise', 6000, 800, 0.4, 0.08]],
  fury: [['sawtooth', 98, 196, 0.5, 0.12], ['sawtooth', 147, 294, 0.5, 0.08, 0.04], ['noise', 300, 1400, 0.4, 0.12]],
  curse: [['triangle', 1568, 1480, 0.16, 0.07], ['triangle', 1319, 1245, 0.16, 0.07, 0.1], ['triangle', 932, 880, 0.4, 0.08, 0.2], ['sawtooth', 110, 82, 0.5, 0.05, 0.1]],
  hole: [['sine', 240, 42, 1.1, 0.24], ['noise', 1800, 120, 1, 0.12]],
  collapse: [['noise', 200, 3200, 0.16, 0.14], ['noise', 1900, 50, 0.8, 0.4, 0.12], ['sine', 80, 26, 0.8, 0.36, 0.12]],
  banish: [['sine', 330, 1320, 0.45, 0.09], ['triangle', 495, 1980, 0.4, 0.05, 0.05], ['noise', 700, 5200, 0.4, 0.07]],
  hedge: [['noise', 260, 1200, 0.5, 0.18], ['triangle', 82, 165, 0.45, 0.12], ['square', 420, 260, 0.05, 0.05, 0.2], ['square', 480, 300, 0.05, 0.05, 0.32]],
  chip: [['noise', 700, 240, 0.06, 0.14]],
  death: [['square', 320, 80, 0.1, 0.07]],
  smash: [['noise', 900, 200, 0.12, 0.45]],
  alarm: [['sawtooth', 220, 150, 0.2, 0.16], ['noise', 500, 120, 0.16, 0.2]],
  blast: [['noise', 1600, 60, 0.7, 0.4], ['sine', 95, 28, 0.6, 0.4]],
  zap: [['sawtooth', 1300, 220, 0.1, 0.07]],
  build: [['triangle', 330, 330, 0.07, 0.2], ['triangle', 495, 495, 0.1, 0.2, 0.07]],
  sell: [['triangle', 990, 990, 0.05, 0.14], ['triangle', 740, 740, 0.09, 0.14, 0.05]],
  horn: [['sawtooth', 92, 110, 1.3, 0.16], ['sawtooth', 138, 165, 1.3, 0.13], ['triangle', 184, 220, 1.3, 0.12]],
  cleared: [['triangle', 392, 392, 0.1, 0.2], ['triangle', 494, 494, 0.1, 0.2, 0.1], ['triangle', 587, 587, 0.2, 0.2, 0.2]],
  won: [['triangle', 392, 392, 0.14, 0.24], ['triangle', 523, 523, 0.14, 0.24, 0.14], ['triangle', 659, 659, 0.14, 0.24, 0.28], ['triangle', 784, 784, 0.5, 0.24, 0.42]],
  lost: [['sawtooth', 196, 185, 0.25, 0.16], ['sawtooth', 156, 147, 0.25, 0.16, 0.25], ['sawtooth', 117, 58, 0.8, 0.18, 0.5]],
};

const MUTE_KEY = 'hellhorde-muted';
let muted = false;
try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch { /* storage blocked: sound stays on */ }

export const isMuted = () => muted;
export function toggleMute() {
  muted = !muted;
  try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch { /* not remembered */ }
}

/** Schedules one sound on any audio context. `pitch` shifts it so repeats don't sound identical. */
export function voice(ctx, out, name, pitch = 1) {
  for (const [shape, from, to, seconds, volume, delay = 0] of SOUNDS[name]) {
    const start = ctx.currentTime + delay;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    gain.connect(out);
    let source;
    let sweep;
    if (shape === 'noise') {
      const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      source = new AudioBufferSourceNode(ctx, { buffer });
      const filter = new BiquadFilterNode(ctx, { type: 'lowpass' });
      source.connect(filter).connect(gain);
      sweep = filter.frequency;
    } else {
      source = new OscillatorNode(ctx, { type: shape });
      source.connect(gain);
      sweep = source.frequency;
    }
    sweep.setValueAtTime(from * pitch, start);
    sweep.exponentialRampToValueAtTime(to * pitch, start + seconds);
    source.start(start);
    source.stop(start + seconds);
  }
}

let ctx;
let out;
/** What the music plays on, once the browser allows sound. */
export const audio = () => (ctx?.state === 'running' ? ctx : null);
const lastPlayed = {};

export function sound(name) {
  if (muted || ctx?.state !== 'running') return;
  const now = ctx.currentTime;
  if (now - (lastPlayed[name] ?? -1) < 0.06) return; // swarms would turn into a buzz
  lastPlayed[name] = now;
  voice(ctx, out, name, 0.94 + Math.random() * 0.12);
}

// Browsers only allow sound after a tap or key press, and phones pause it when the app is hidden.
function wake() {
  if (!ctx) {
    ctx = new AudioContext();
    out = new DynamicsCompressorNode(ctx);
    out.connect(ctx.destination);
  }
  if (ctx.state !== 'running') ctx.resume();
}
for (const type of ['click', 'keydown']) addEventListener(type, wake, { capture: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) ctx?.suspend(); });
