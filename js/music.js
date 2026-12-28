// The music. Each track is a file, assets/music-<name>.mp3; one that is missing is simply not heard.
import { audio, isMuted } from './sound.js';

const LOUD = 0.4; // under the sounds of the battle
const OVERLAP = 4; // seconds over which a track fades into its own beginning, so its end is never heard
const SWITCH = 1.6; // and into another track

const KEY = 'hellhorde-music';
let on = true;
try { on = localStorage.getItem(KEY) !== '0'; } catch { /* storage blocked: music stays on */ }
export const hasMusic = () => on;
export function toggleMusic() {
  on = !on;
  try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* not remembered */ }
}

const tracks = {}; // decoded, or null while loading and when there is none
let bus;
let playing = null;

async function fetchTrack(name) {
  tracks[name] = null;
  try {
    const file = await fetch(`assets/music-${name}.mp3`);
    // Half the usual rate: a minute takes 11 MB of a phone's memory instead of 23.
    if (file.ok) tracks[name] = await new OfflineAudioContext(2, 1, 24000).decodeAudioData(await file.arrayBuffer());
  } catch { /* offline or not a sound file: no music */ }
}

function fade(ctx, { gain, source }, to, seconds) {
  gain.gain.cancelScheduledValues(ctx.currentTime);
  gain.gain.setValueAtTime(gain.gain.value, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(to, ctx.currentTime + seconds);
  if (!to) source.stop(ctx.currentTime + seconds);
}

/** Called every frame with the track that fits. If that one is missing, what plays goes on. */
export function music(name) {
  const ctx = audio();
  if (!ctx) return;
  const want = on && !isMuted() ? name : null;
  if (want && tracks[want] === undefined) fetchTrack(want);
  const buffer = want && tracks[want];
  let seconds = SWITCH;
  if (playing) {
    const over = ctx.currentTime > playing.ends - OVERLAP;
    if (!over && (want ? !buffer || playing.name === want : false)) return;
    if (over) seconds = OVERLAP;
    fade(ctx, playing, 0, seconds);
    playing = null;
  }
  if (!buffer) return;
  if (!bus) {
    bus = new GainNode(ctx, { gain: LOUD });
    bus.connect(ctx.destination);
  }
  const source = new AudioBufferSourceNode(ctx, { buffer });
  const gain = new GainNode(ctx, { gain: 0 });
  source.connect(gain).connect(bus);
  source.start();
  playing = { name, source, gain, ends: ctx.currentTime + buffer.duration };
  fade(ctx, playing, 1, seconds);
}

/** Makes room for something that must be heard. */
export function hush(seconds) {
  if (!bus) return;
  const now = bus.context.currentTime;
  bus.gain.cancelScheduledValues(now);
  bus.gain.setTargetAtTime(LOUD * 0.25, now, 0.06);
  bus.gain.setTargetAtTime(LOUD, now + seconds, 0.5);
}
