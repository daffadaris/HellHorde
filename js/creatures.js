// Sheets of everyone who moves: each pose of each creature and soldier is painted once, and drawn as a picture from then on.
// Who they are is drawn in js/mobs.js, js/bosses.js and js/army.js: in game units, looking right, the feet on 0,0 and the head towards -y.
import { MEN } from './data.js';
import { ARMY } from './army.js';
import { BOSSES } from './bosses.js';
import { MOBS } from './mobs.js';
import { INK, ellipse } from './paint.js';

export const FRAMES = { walk: 0, windup: 4, blow: 5, hurt: 6, special: 6, dead: 7, after: 8, swim: 8 }; // bosses never flinch: that frame shows their trick. Only Bellymaw has `after`, and only the Salamander `swim`: up, down, and as it is hit
const COUNT = 8; // frames of most
/** The ground under a body: how far ahead of its feet the middle lies, and half its width, in body radii; then how high its health bar hangs, if not as high as others'. */
export const STANCE = {
  hound: [0, 2.1], mite: [0, 1.7], brute: [0.2, 1.9], shaman: [0, 1.25, 5.4], brood: [-0.5, 2.8], digger: [0, 2.1], caller: [0, 1.4], scorpion: [0, 2.1], salamander: [-0.2, 2.4],
  maw: [0, 1.8, 3.5], widow: [0, 2, 3.5], warlord: [0, 1.5, 4], tusker: [0.2, 1.6, 3.8], headsman: [0, 1.3], gatehound: [0.2, 1.6, 4.4],
};
export const PLAIN = [0, 1.25]; // everyone else
// Shade, main color, accent: for icons, crumbs and the arrows of the coming wave.
export const COLORS = {
  imp: ['#a02420', '#f0402e', '#ffe9b0'], hound: ['#6e3626', '#ff9a30', '#fff0c4'], mite: ['#7a2438', '#dc3a58', '#f6d48a'],
  brute: ['#4a3a3a', '#c27a80', '#fdeec6'], raider: ['#7a4c3a', '#ffd23c', '#ffe9b0'], bomber: ['#6e4632', '#b98a68', '#ffb43c'],
  shaman: ['#8a2440', '#c63458', '#fdeec6'], winged: ['#8a2048', '#e0508a', '#ffe1b8'], brood: ['#8c4240', '#f6cf88', '#dc3a58'],
  digger: ['#6a5650', '#ae948a', '#ff9f8c'], caller: ['#4e3c42', '#8a6e74', '#ffc65a'], risen: ['#b09c66', '#fdeec6', '#ff9a34'],
  scorpion: ['#7a2e1e', '#d8643a', '#ffd98a'], salamander: ['#6a343a', '#ffb52c', '#fff3b0'],
  maw: ['#5c321a', '#b8692f', '#f0cf9c'], widow: ['#43302c', '#8a2c40', '#ffa63c'], warlord: ['#5c1c1c', '#c23a32', '#f0dcc0'],
  tusker: ['#40282a', '#9a5a48', '#f0dcb4'], headsman: ['#2f201c', '#74503f', '#ffc23a'], gatehound: ['#463029', '#9a7260', '#ff9a34'],
};
const POSES = [
  ...[[0, 0.16], [0.8, 0], [0, 0.16], [-0.8, 0]].map(([step, lift]) => ({ step, lift, reach: 0 })),
  { step: -0.5, lift: 0.05, reach: -0.7, raised: true },
  { step: 0.7, lift: 0, reach: 0.9 },
  { step: 0.4, lift: 0.3, reach: -0.4 },
];

// Half a frame, the room below the feet, half the width of the shadow and how far ahead of the feet its middle lies, in game units.
const BIG = { maw: [40, 8, 21], widow: [42, 8, 25], warlord: [42, 8, 17], tusker: [31, 6, 14], headsman: [36, 6, 10], gatehound: [36, 6, 13] };
const SMALL = {
  imp: [13, 3, 3.6], hound: [16, 3, 6.4], mite: [9, 3, 4], brute: [18, 3, 10.4], raider: [18, 3, 5], bomber: [15, 3, 4.8], shaman: [21, 4, 5.8], winged: [15, 3, 4.6],
  brood: [23.5, 3, 15, -3], digger: [19, 4, 7.6], caller: [18, 4, 5.4], risen: [11, 3, 3.4], scorpion: [23, 4, 10], salamander: [20.5, 5, 8.6],
};
const STATES = { [FRAMES.windup]: 'back', [FRAMES.blow]: 'blow', [FRAMES.dead]: 'dead' };
const TRICKS = { ...STATES, [FRAMES.special]: 'special', [FRAMES.after]: 'after' };
const SHADOW = 'rgba(30,14,20,.36)';
function drawBig(g, type, frame) {
  const wide = BIG[type][2];
  g.fillStyle = SHADOW; g.fill(ellipse(0, -1.4, wide, wide * 0.24));
  BOSSES[type](g, { ...POSES[frame], state: TRICKS[frame] ?? 'rest' });
}
/** Over a finished figure: the dead are darker, whoever was just hit flashes lighter. */
function tint(g, dead) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = dead ? 'rgba(40,20,30,.28)' : 'rgba(255,250,240,.5)'; g.fillRect(-60, -60, 120, 80); g.globalCompositeOperation = 'source-over'; }
const SWIM = [{ step: -1 }, { step: 1 }, { step: 0 }];
function drawSmall(g, type, frame) {
  const swims = frame >= FRAMES.swim;
  MOBS[type](g, swims ? { ...SWIM[frame - FRAMES.swim], state: 'swim' } : { ...POSES[frame], state: STATES[frame] ?? 'rest' });
  if (frame === FRAMES.dead || frame === FRAMES.hurt || frame === FRAMES.swim + 2) tint(g, frame === FRAMES.dead);
  if (swims) return; // no shadow on lava
  const [, , wide, mid = 0] = SMALL[type];
  g.globalCompositeOperation = 'destination-over'; g.fillStyle = SHADOW; g.fill(ellipse(mid, -0.1, wide, Math.min(wide * 0.26, 2.6)));
}

// Your own side is painted, see js/army.js. How far each reaches from the middle of its frame, in game units, and half the width of its shadow.
const MEN_REACH = { footman: [17, 3.6], shield: [17, 4], hunter: [21, 4], titan: [38, 13], ranger: [16, 4], crossbow: [16, 4], brawler: [20, 4], slayer: [28, 5, 12], maiden: [20, 4.6], drunkard: [42, 11], ghost: [17, 4], knight: [26, 9.4] };
const MEN_GROUND = 8; // room below the feet, for whoever lies there; a third number above says it for one of them
/** Sheets of the footman beyond the first: his gear follows the level of his Barracks. */
export const FOOTMEN = [, 'footman', 'footman2', 'footman3'];
const SQUAD = { ...Object.fromEntries(Object.keys(MEN).map((type) => [type, [type, 1]])), footman2: ['footman', 2], footman3: ['footman', 3] };
function drawMan(g, type, frame) {
  const [who, level] = SQUAD[type];
  const dead = frame === FRAMES.dead;
  const wide = MEN_REACH[who][1] * (dead ? 1.35 : 1);
  ARMY[who](g, dead ? { dead } : POSES[frame], level);
  if (dead || frame === FRAMES.hurt) tint(g, dead);
  g.globalCompositeOperation = 'destination-over'; g.fillStyle = SHADOW; g.fill(ellipse(0, -0.1, wide, Math.min(wide * 0.3, 2.6)));
}

/** One frame of a sheet, `n` across and `row` down, as a flat dark shape, cut like a stencil: its lines are left open, or a small one would be a blot. The shadow at its feet is left out. */
export function silhouette({ sheet, cell }, n, row) {
  const dark = Object.assign(document.createElement('canvas'), { width: cell, height: cell });
  const g = dark.getContext('2d');
  g.drawImage(sheet, n * cell, row * cell, cell, cell, 0, 0, cell, cell);
  const picture = g.getImageData(0, 0, cell, cell);
  const { data } = picture;
  for (let i = 0; i < data.length; i += 4) {
    const light = (data[i] + data[i + 1] + data[i + 2]) / 3; // that of INK is 30
    data[i + 3] = data[i + 3] < 200 ? 0 : Math.max(0, Math.min(255, (light - 36) * 9));
  }
  g.putImageData(picture, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = INK;
  g.fillRect(0, 0, cell, cell);
  return dark;
}

const FRAMES_OF = { maw: COUNT + 1, salamander: COUNT + SWIM.length };
function paintSheet(k, type) {
  const man = SQUAD[type]?.[0];
  const frames = FRAMES_OF[type] ?? COUNT;
  const [half, below] = man ? [MEN_REACH[man][0], MEN_REACH[man][2] ?? MEN_GROUND] : BIG[type] ?? SMALL[type];
  const draw = man ? drawMan : BIG[type] ? drawBig : drawSmall;
  const cell = Math.ceil(half * 2 * k);
  const foot = cell - below * k;
  const sheet = Object.assign(document.createElement('canvas'), { width: cell * frames, height: cell * 2 }); // one each: a sheet for all is larger than some phones allow
  const g = sheet.getContext('2d');
  for (let i = 0; i < frames; i++) {
    g.save();
    g.beginPath(); g.rect(i * cell, 0, cell, cell); g.clip();
    g.setTransform(k, 0, 0, k, (i + 0.5) * cell, foot);
    draw(g, type, i);
    g.restore();
    g.save();
    g.setTransform(-1, 0, 0, 1, (i + 1) * cell, cell); // those who look left are the same picture, turned over
    g.drawImage(sheet, i * cell, 0, cell, cell, 0, 0, cell, cell);
    g.restore();
  }
  return { sheet, cell, foot };
}

/** A picture with every frame of each creature, at `k` pixels per game unit: `{ sheet, cell, foot }` by type. The row below looks left, `foot` is how far down in its frame it stands.
 * Each is painted when it is first asked for, as many never show up in a battle. */
export function paintCreatures(k, types = [...Object.keys(SMALL), ...Object.keys(BIG), ...Object.keys(SQUAD)]) {
  const sheets = {};
  for (const type of types) {
    Object.defineProperty(sheets, type, { enumerable: true, configurable: true, get() {
      const value = paintSheet(k, type);
      Object.defineProperty(sheets, type, { value, enumerable: true });
      return value;
    } });
  }
  return sheets;
}
