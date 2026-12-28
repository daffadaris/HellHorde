// Everything the player builds, in game units. The ground under its middle is 0,0; things stand up from there, towards -y.
import { KINDS } from './data.js';
import { worn } from './kingdom.js';
import {
  INK, FLAT, hash, darker, lighter, ellipse, shape, rect, spin, ink, cel, line, glow, shadow, drum, block, cone, house, door, hole, crystal, flag, pile, rock,
} from './paint.js';

const WOOD = '#a86f3c';
const DARKWOOD = '#7a4a2a';
const IRON = '#7d8496';
const GOLD = '#ffc233';
const CREAM = '#f3e6c8';
const TRIM = ['#b0a496', '#e0893a', GOLD]; // per level
// Each final form has its own color, so a glance over the town tells them apart.
const FORM = {
  storm: '#ffc93c', impaler: '#eceaf2', quake: '#d9954a', hellfire: '#ff6a24', blizzard: '#a5e8ff', shatter: '#b77af0',
  pitch: '#ff7a24', grasp: '#a9e2c4', vein: '#ffc02e', well: '#b86cf5', vault: '#ffc93c', guild: '#4fbccb', war: '#ff5a36',
  tempest: '#5fd6b0', whirl: '#dff3ee', prism: '#ff8ede', eater: '#ff3f6a', raiser: '#5f9fd0', keep: '#ffd34a', reaper: '#e23a52', shields: '#ffd257', hunters: '#f4f0e4', crossbow: '#e0893a', march: '#ffc93c', dread: '#a6f03c', colossus: '#7df5c2', plague: '#b9ff4d',
  beasts: '#d98a3a', pack: '#e8452e', warhound: '#b9c4d4', mire: '#a8e83a', gilder: '#ffd34a', chains: '#c9d2de', crusher: '#e2543a', slinger: '#ff9a3a', twin: '#fff0a0', scorcher: '#ff7a24', fence: '#ffb43a', coven: '#c06af0', swine: '#ff9ec0', ricochet: '#e8eef6', grinder: '#e2543a', thicket: '#8ccf3a', balm: '#ff9ed0', piper: '#5fd0c0',
};
const byDepth = (n, turn, draw) => Array.from({ length: n }, (_, i) => (i / n) * Math.PI * 2 + turn).sort((a, b) => Math.sin(a) - Math.sin(b)).forEach(draw); // the back ones first

// ---------- towers ----------

const BUILD = { // foot, deck, height and color of the body, per kind
  bolt: [9.6, 8.4, 10, '#c9ab7c'], cannon: [10.4, 8.6, 7, '#a5663a'], frost: [9.6, 8, 8.5, '#aebfd0'], gale: [8.4, 7.4, 13, '#d9cba6'], beam: [9.4, 7.6, 10, '#5d5270'], barracks: [10.4, 9, 6, '#c9b99a'], bone: [9.6, 7.6, 8, '#6a6470'], drum: [10.6, 9.4, 4.6, '#b5573f'],
  kennel: [10.4, 9, 6, '#b07a48'], alchemist: [9.2, 7.4, 9, '#b0705a'], hook: [9.8, 8.6, 9, '#8f6a45'], mirror: [8.4, 6.8, 12, '#efe6d2'], witch: [8.6, 7.6, 7, '#7d6a58'], blade: [9.8, 8.8, 8, '#8e97a8'], bramble: [9.4, 7.8, 7.5, '#7a5a3c'],
};
const BODY = { // the forms are built of something else
  storm: '#5f78ad', impaler: '#b9b4bd', quake: '#8f7a62', hellfire: '#6b3a38', blizzard: '#8fc7e4', shatter: '#7d6aa8',
  tempest: '#4f9a86', whirl: '#a9bdb8', prism: '#b987b4', eater: '#5e2a44', shields: '#8ea3c4', hunters: '#5b5f7c', crossbow: '#b08a5e', march: '#c2412f', dread: '#4b4358', colossus: '#57525f', plague: '#59603f',
  beasts: '#a87a50', pack: '#a8543c', warhound: '#6a6f80', mire: '#5f7048', gilder: '#c08a3c', chains: '#6f7686', crusher: '#6b3f3a', slinger: '#a5623a', twin: '#fbf3dc', scorcher: '#c9764a', fence: '#d8a860', coven: '#5b4668', swine: '#a8707c', ricochet: '#a9b6c8', grinder: '#6b4a4a', thicket: '#4f6b34', balm: '#8a6a58', piper: '#3f8a86',
};
const FOOT = 2.6; // the body stands a little in front of the middle, so the whole tower covers its spot
export const deckHeight = (kind, level) => BUILD[kind][2] + Math.min(level, 4) * 1.4 - FOOT;
/** Weapons that swing round to their target. They are drawn from above and laid flat on the deck; the others stand upright. */
export const TURNS = new Set(['bolt', 'storm', 'impaler', 'cannon', 'quake', 'hellfire', 'gale', 'tempest', 'beam', 'prism', 'hook', 'chains', 'crusher', 'slinger', 'blade', 'ricochet', 'grinder']);

function merlons(g, y, r, n, color, h = 2.6) {
  byDepth(n, 0.4, (a) => block(g, Math.cos(a) * r, y + Math.sin(a) * r * FLAT + 0.6, 2.9, h, 1, color));
}

/** The body of a tower; the weapon goes on its deck. */
export function towerBase(g, kind, level, form) {
  if (kind === 'barracks') { barracks(g, level, form); return; }
  if (kind === 'kennel') { kennel(g, level, form); return; }
  const [foot, top, , plain] = BUILD[kind];
  const color = BODY[form] ?? plain;
  const h = deckHeight(kind, level) + FOOT;
  const deck = FOOT - h;
  const accent = FORM[form] ?? TRIM[Math.min(level, 3) - 1];
  shadow(g, 1.6, FOOT + 1, foot + 4.4, (foot + 4.4) * FLAT);
  DRESS[form]?.(g, level, deck, true);
  drum(g, 0, FOOT, foot + 1.3, 2, darker(color, 0.12), { stones: 0 });
  drum(g, 0, FOOT - 1.6, foot, h - 1.6, color, { top, stones: kind === 'cannon' && !form ? 0 : 9, deck: false });
  if (kind === 'cannon' && !form) for (const u of [-0.7, -0.3, 0.12, 0.52, 0.82]) line(g, [[u * top, deck + 3], [u * foot, FOOT + Math.sqrt(1 - u * u) * foot * FLAT - 2]], 0.35, darker(color, 0.6));
  if (level > 1) band(g, foot * 0.97, FOOT - 3.6, 1.3, accent);
  band(g, top * 1.03, deck + 1.6, 1.9, level > 2 ? accent : lighter(color, 0.12)); // the rim of the deck
  ink(g, ellipse(0, deck, top * 1.06, top * 1.06 * FLAT), lighter(color, 0.3));
  ink(g, ellipse(0, deck, top * 0.84, top * 0.84 * FLAT), kind === 'frost' ? '#6fb4dc' : kind === 'beam' ? '#3b3148' : form === 'hellfire' ? '#3a1c1c' : '#8a5a34', 0.3);
  if (kind === 'bolt' || kind === 'gale') for (const u of [-0.5, -0.17, 0.17, 0.5]) line(g, [[u * top, deck - 2.6], [u * top, deck + 2.6]], 0.25, '#5a3620');
  FRONT[kind](g, level, form, deck, accent);
  DRESS[form]?.(g, level, deck, false);
  if (level === 5) for (const s of [-1, 1]) { block(g, s * (foot + 0.4), FOOT + 1.4, 2.6, 3, 1, GOLD); glow(g, s * (foot + 0.4), FOOT - 3.4, 3.4, '255,190,60', 0.8); cel(g, shape([s * (foot + 0.4) - 1, FOOT - 2], [s * (foot + 0.4) - 1.2, FOOT - 4, s * (foot + 0.4), FOOT - 6], [s * (foot + 0.4) + 1.2, FOOT - 4, s * (foot + 0.4) + 1, FOOT - 2]), '#ff9a2a', 0.5, 0.3); }
}
// Not a tower at all: a squat gatehouse with a turret at each corner, a wide door and a shield over it.
function barracks(g, level, form) {
  const wall = BODY[form] ?? ['#c98f55', '#c9b99a', '#bdb6b4'][level - 1];
  const roof = { hunters: worn('#26345f'), beasts: '#5f9440', crossbow: '#d0562c' }[form] ?? worn('#3f74d6'); // each house its own, to tell them apart from afar
  const gold = level > 2 ? GOLD : level > 1 ? '#e0893a' : '#b0a496';
  const h = 8 + Math.min(level, 4);
  const turret = (x, y, tall) => {
    drum(g, x, y, 3.4, tall, wall, { stones: level > 1 ? 3 : 0 });
    if (form === 'hunters') cone(g, x, y - tall, 4.4, 6.6, roof);
    else if (level > 2) cone(g, x, y - tall, 4.2, 5.4, roof);
    else { g.save(); g.translate(x, 0); merlons(g, y - tall + 0.6, 2.5, 5, lighter(wall, 0.2), 1.8); g.restore(); }
  };
  shadow(g, 1.6, 6, 15.4, 6.6);
  for (const s of [-1, 1]) turret(s * 8.4, -1, h + 2.4);
  block(g, 0, 7, 18, h, 8, wall, 2);
  ink(g, rect(-8, -h - 0.4, 16, 5.6, 0.4), darker(wall, 0.3), 0.35); // the yard behind the parapet
  for (let i = 0; i < 5; i++) block(g, -7.2 + i * 3.6, 7 - h + 0.4, 2.4, 2.2, 1.2, lighter(wall, 0.12));
  door(g, 0, 7.2, 7.4, 7.6);
  for (const s of [-1, 1]) turret(s * 9.2, 7.4, h + 1.4);
  // the arms over the door say who lives here
  const y = -1.6;
  if (form === 'hunters') {
    for (const s of [-1, 1]) { line(g, [[-s * 4.4, y + 3], [s * 4.4, y - 4.6]], 1.9); line(g, [[-s * 4.4, y + 3], [s * 4.4, y - 4.6]], 1, '#f4f0e4'); }
    cel(g, shape([-2.6, y - 2.6], [-2.4, y - 5, 0, y - 5], [2.4, y - 5, 2.6, y - 2.6], [1.4, y + 0.6], [-1.4, y + 0.6]), '#e2574a', 0.5, 0.4); // a devil's head, taken
    for (const s of [-1, 1]) { ink(g, shape([s * 1.6, y - 4.2], [s * 4, y - 5, s * 3.8, y - 7.6], [s * 2.4, y - 6, s * 0.6, y - 5]), CREAM, 0.3); ink(g, shape([s * 0.4, y - 2], [s * 1.9, y - 2.8], [s * 1.5, y - 1.5]), INK, 0); }
  } else if (form === 'beasts') {
    dogHead(g, 0, y - 1.6, 4.4, '#c98a4a', level === 5 ? GOLD : roof);
  } else if (form !== 'crossbow') {
    const k = form === 'shields' ? 1.45 : 1;
    if (level > 1) for (const s of [-1, 1]) { line(g, [[-s * 4.6, y + 2.6], [s * 4.6, y - 4.4]], 1.7); line(g, [[-s * 4.6, y + 2.6], [s * 4.6, y - 4.4]], 0.8, '#eef2f8'); }
    ink(g, shape([-3 * k, y - 4 * k], [0, y - 4.8 * k], [3 * k, y - 4 * k], [2.9 * k, y - 0.6 * k, 0, y + 2.6 * k], [-2.9 * k, y - 0.6 * k, -3 * k, y - 4 * k]), gold, 0.5);
    ink(g, shape([-2 * k, y - 3.2 * k], [0, y - 3.8 * k], [2 * k, y - 3.2 * k], [2 * k, y - 0.8 * k, 0, y + 1.4 * k], [-2 * k, y - 0.8 * k, -2 * k, y - 3.2 * k]), roof, 0.25);
    g.fillStyle = '#eef2f8'; // a tower, as on the shields of the soldiers
    g.fill(shape(...[[-1, 0.3], [-0.7, -1.3], [-1.2, -1.6], [-1.2, -2.9], [-0.6, -2.9], [-0.6, -2.3], [-0.3, -2.3], [-0.3, -2.9], [0.3, -2.9], [0.3, -2.3], [0.6, -2.3], [0.6, -2.9], [1.2, -2.9], [1.2, -1.6], [0.7, -1.3], [1, 0.3]].map(([a, b]) => [a * k, y + b * k])));
  }
  if (form === 'crossbow') { // a crossbow as wide as the gate instead of the shield
    const b = -4.4;
    line(g, [[0, b + 6.4], [0, b - 6]], 2.6); line(g, [[0, b + 6.4], [0, b - 6]], 1.4, WOOD);
    for (const [w, c] of [[2.6, INK], [1.4, '#e3e8f0']]) line(g, [[-8, b + 1], [-5.4, b - 2.6], [0, b - 4], [5.4, b - 2.6], [8, b + 1]], w, c);
    line(g, [[-8, b + 1], [0, b + 4], [8, b + 1]], 0.5, '#fff6e0');
    for (const s of [-1, 1]) cel(g, rect(s * 5.6 - 1.5, 1.4, 3, 6, 0.6), roof, 0.6);
  }
  if (form === 'shields') for (const s of [-1, 1]) { ink(g, shape([s * 5.2, 0.6], [s * 7.4, 0.6], [s * 7.4, 6], [s * 6.3, 7.4], [s * 5.2, 6]), FORM.shields, 0.4); ink(g, shape([s * 5.7, 1.4], [s * 6.9, 1.4], [s * 6.9, 5.6], [s * 6.3, 6.4], [s * 5.7, 5.6]), roof, 0); }
  if (level > 1 && level < 4) flag(g, -9.2, 7.4 - h - 1.4 - (level > 2 ? 5 : 0), 6.6, roof, -4.6);
  if (level === 5) for (const s of [-1, 1]) { flag(g, s * 8.4, -1 - h - 2.4 - (form === 'hunters' ? 5.4 : 4.6), 5, GOLD, s * 4.6); brazier(g, s * 14.4, 10.4); }
}
function brazier(g, x, y) { // an iron bowl of coals on three legs
  for (const u of [-1, 1, 0]) { line(g, [[x + u * 0.6, y - 4], [x + u * 1.9, y]], 1.3); line(g, [[x + u * 0.6, y - 4], [x + u * 1.9, y]], 0.5, IRON); }
  flame(g, x, y - 5, 0.95);
  cel(g, shape([x - 2.6, y - 5.4], [x + 2.6, y - 5.4], [x + 2, y - 2.8, x, y - 2.8], [x - 2, y - 2.8, x - 2.6, y - 5.4]), IRON, 0.6, 0.4);
}
// A dog house as big as a barn: a steep plank roof, a dark round door with eyes in it and a bone over it, a yard fenced in on both sides.
function kennel(g, level, form) {
  const wood = BODY[form] ?? ['#b07a48', '#a8703f', '#96603a'][level - 1];
  const roof = form === 'pack' ? '#d8402e' : form === 'warhound' ? '#454b60' : ['#7fa04a', '#6f9a52', '#4f8f6a'][level - 1];
  const gold = level > 2 ? GOLD : level > 1 ? '#e0893a' : '#b0a496';
  const h = 7 + Math.min(level, 4) * 0.8;
  const [wide, rise] = [form === 'warhound' ? 10 : 9, 9 + Math.min(level, 4) * 0.7];
  shadow(g, 1.6, 6.4, 16, 6.6);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { // the fence of the yard, the far posts first
    const [x, y] = [s * (15 - i * 2.6), 1.6 + i * 2.5];
    const spike = form === 'warhound';
    cel(g, shape([x - 1.1, y + 2], [x - 1.1, y - 4], [x, y - (spike ? 7.6 : 5.8)], [x + 1.1, y - 4], [x + 1.1, y + 2]), spike ? IRON : '#d2a066', 0.5, 0.4);
  }
  for (const s of [-1, 1]) line(g, [[s * 15.6, 1], [s * 9, 6.4]], 1.7), line(g, [[s * 15.6, 1], [s * 9, 6.4]], 0.8, form === 'warhound' ? IRON : '#d2a066');
  cel(g, shape([-wide, 7], [-wide, 7 - h], [0, 7 - h - rise + 1], [wide, 7 - h], [wide, 7]), wood, 1.4, 0.8);
  for (const u of [-0.66, -0.33, 0.33, 0.66]) line(g, [[u * wide, 6.6], [u * wide, 8 - h - (1 - Math.abs(u)) * rise]], 0.3, darker(wood, 0.5));
  const mouth = (x, y, w, tall) => {
    ink(g, shape([x - w - 1, y], [x - w - 1, y - tall - 1.2, x, y - tall - 1.4], [x + w + 1, y - tall - 1.2, x + w + 1, y]), form === 'warhound' ? IRON : '#e8c890', 0.45);
    ink(g, shape([x - w, y], [x - w, y - tall, x, y - tall], [x + w, y - tall, x + w, y]), '#26161a', 0.3);
    for (const s of [-1, 1]) ink(g, shape([x + s * w * 0.16, y - tall * 0.42], [x + s * w * 0.62, y - tall * 0.62], [x + s * w * 0.56, y - tall * 0.34]), form === 'warhound' ? '#ff5a36' : '#ffe27a', 0);
  };
  if (form === 'pack') { for (const x of [-5.4, 5.4]) mouth(x, 7, 2.1, 4.6); mouth(0, 7, 2.6, 6.4); } else mouth(0, 7, form === 'warhound' ? 5.2 : 3.8, form === 'warhound' ? 8 : 6.4);
  if (form === 'warhound') for (const x of [-3, 0, 3]) line(g, [[x, 7], [x, 0.4 + Math.abs(x) * 0.3]], 1.1), line(g, [[x, 7], [x, 0.4 + Math.abs(x) * 0.3]], 0.5, '#c4ccd8'); // behind bars, for now
  for (const s of [-1, 1]) { // two slopes of planks
    const [low, top] = [[s * (wide + 2.6), 8.6 - h], [0, 7 - h - rise - 1.4]];
    cel(g, shape(low, top, [0, top[1] + 4], [s * (wide + 1.4), 11.6 - h]), s < 0 ? lighter(roof, 0.12) : darker(roof, 0.12), 0.8, 0.7);
    for (const u of [0.3, 0.6]) line(g, [[low[0] * u, top[1] + (low[1] - top[1]) * u], [low[0] * u, top[1] + (low[1] - top[1]) * u + 3.4]], 0.32, darker(roof, 0.55));
  }
  const y = 7 - h - rise + 6.6; // the bone over the door
  if (form !== 'warhound') { for (const [w, c] of [[2.6, INK], [1.5, level > 2 ? gold : CREAM]]) { line(g, [[-2.6, y], [2.6, y]], w, c); for (const s of [-1, 1]) for (const v of [-0.8, 0.8]) { g.fillStyle = c; g.fill(ellipse(s * 3, y + v, w * 0.52 + 0.25)); } } } else deathHead(g, 0, y - 0.6, 2.8, FORM.warhound);
  if (level > 1 && level < 4) flag(g, 0, 7 - h - rise - 1, 6, gold, 5);
  if (form === 'pack') for (const s of [-1, 1]) flag(g, s * 8, 6 - h - 1, 9, level === 5 ? GOLD : FORM.pack, s * 5);
  if (form === 'warhound') for (const s of [-1, 1]) cel(g, shape([s * 1, 6 - h - rise], [s * 7, 4 - h - rise, s * 5.4, -3 - h - rise], [s * 3.6, 2 - h - rise, s * 0.4, 3.4 - h - rise]), level === 5 ? '#ffe08a' : '#e8dcc0', 0.7);
}
function dogHead(g, x, y, r, fur, collar) { // from the front: hanging ears, a long muzzle
  for (const s of [-1, 1]) cel(g, shape([x + s * r * 0.5, y - r * 0.9], [x + s * r * 1.5, y - r * 1.1, x + s * r * 1.35, y + r * 0.35], [x + s * r * 0.85, y + r * 0.2, x + s * r * 0.6, y - r * 0.2]), darker(fur, 0.35), r * 0.16, 0.4);
  if (collar) cel(g, rect(x - r * 0.8, y + r * 0.72, r * 1.6, r * 0.5, 0.4), collar, 0.3, 0.35);
  cel(g, shape([x - r * 0.8, y - r * 0.2], [x - r * 0.8, y - r * 1.1, x, y - r * 1.1], [x + r * 0.8, y - r * 1.1, x + r * 0.8, y - r * 0.2], [x + r * 0.55, y + r * 0.9, x, y + r], [x - r * 0.55, y + r * 0.9, x - r * 0.8, y - r * 0.2]), fur, r * 0.2, 0.45);
  ink(g, shape([x - r * 0.42, y + r * 0.05], [x, y - r * 0.4, x + r * 0.42, y + r * 0.05], [x + r * 0.42, y + r * 0.85, x, y + r * 0.86], [x - r * 0.42, y + r * 0.85, x - r * 0.42, y + r * 0.05]), CREAM, 0);
  ink(g, shape([x - r * 0.24, y + r * 0.04], [x + r * 0.24, y + r * 0.04], [x, y + r * 0.34]), INK, 0);
  for (const s of [-1, 1]) ink(g, ellipse(x + s * r * 0.4, y - r * 0.3, r * 0.13, r * 0.17), INK, 0);
}
function deathHead(g, x, y, r, light, bone = '#f6efdc') { // seen from the front
  cel(g, shape([-r + x, y - r * 0.2], [x - r * 1.05, y - r * 1.25, x, y - r * 1.25], [x + r * 1.05, y - r * 1.25, x + r, y - r * 0.2], [x + r * 0.62, y + r * 0.35], [x + r * 0.55, y + r * 0.95], [x - r * 0.55, y + r * 0.95], [x - r * 0.62, y + r * 0.35]), bone, r * 0.2, Math.min(0.5, r * 0.16));
  for (const s of [-1, 1]) {
    ink(g, shape([x + s * r * 0.16, y - r * 0.02], [x + s * r * 0.3, y - r * 0.5], [x + s * r * 0.78, y - r * 0.4], [x + s * r * 0.68, y + r * 0.12]), INK, 0);
    ink(g, ellipse(x + s * r * 0.46, y - r * 0.18, r * 0.17), light, 0);
  }
  ink(g, shape([x - r * 0.12, y + r * 0.34], [x, y + r * 0.1], [x + r * 0.12, y + r * 0.34]), INK, 0);
  for (const u of [-0.25, 0, 0.25]) line(g, [[x + u * r, y + r * 0.6], [x + u * r, y + r * 0.95]], r * 0.09, INK);
}
function band(g, r, y, h, color) { // a hoop around a round tower
  const p = new Path2D();
  p.ellipse(0, y, r, r * FLAT, 0, 0, Math.PI);
  p.ellipse(0, y - h, r, r * FLAT, 0, Math.PI, 0, true);
  p.closePath();
  cel(g, p, color, r * 0.24, 0.35);
}

// What makes each kind plain to see from the front.
const FRONT = {
  bolt(g, level, form, deck, accent) {
    door(g, 0, FOOT + 3.6, 4, 5.2);
    if (level > 1) merlons(g, deck, 8.2, 8, form ? lighter(BODY[form], 0.15) : level === 2 ? '#d8bd90' : '#e2cba4');
    for (const s of [-1, 1]) hole(g, s * 5.6, FOOT - 1.6, 1.4, 3.2, '#3a2228');
    if (level > 2) for (const s of [-1, 1]) flag(g, s * 7.8, deck - 0.6, 7.4, accent, s * 4.6);
  },
  cannon(g, level, form, deck, accent) {
    if (form === 'quake') return;
    for (const s of [-1, 1]) cel(g, shape([s * 4.6, FOOT + 4.6], [s * 6, deck + 6], [s * 9, deck + 7], [s * 11.4, FOOT + 3]), level > 2 ? accent : '#b9ab98', 0.9); // braces
    ink(g, ellipse(0, FOOT - 0.4, 2.5, 2.4), '#2a1c20', 0.6);
    glow(g, 0, FOOT - 0.2, 3, '255,130,40', 0.9);
    ink(g, ellipse(0, FOOT + 0.3, 1.2, 1.1), '#ffd35a', 0.3, '#c8441a');
  },
  frost(g, level, form, deck, accent) {
    const ice = form === 'shatter' ? '#c79bf0' : '#58c4f2';
    ink(g, shape([0, FOOT - 5.6], [2, FOOT - 2.4], [0, FOOT + 2.2], [-2, FOOT - 2.4]), ice, 0.5);
    g.fillStyle = '#e8fbff';
    g.fill(shape([0, FOOT - 5.2], [-1.6, FOOT - 2.4], [0, FOOT - 1.6]));
    for (const s of [-1, 1]) hole(g, s * 5.4, FOOT - 0.6, 1.7, 4.4, ice);
    byDepth(3 + Math.min(level, 3), 0.52, (a) => crystal(g, Math.cos(a) * 8, deck + Math.sin(a) * 3.6 + 0.8, 2.6, 4.2 + level * 0.5, ice, Math.cos(a) * 0.4));
  },
  gale(g, level, form, deck, accent) {
    door(g, 0, FOOT + 3.2, 3.6, 4.8);
    for (const [x, y] of [[-0.6, FOOT - 8], [0.8, FOOT - 5.6]]) line(g, [[x - 3.2, y], [x - 1.4, y - 1], [x + 0.6, y + 0.4], [x + 2.6, y - 0.6]], 1.1, '#2f7f76'); // the sign of the wind
    for (let i = 0; i < level + 1 && i < 4; i++) { // cloth in the wind
      const [x, y] = [[-7.4, 7.4, -7.8, 7.8][i], deck + 3 + (i > 1 ? 4 : 0)];
      const s = Math.sign(x);
      cel(g, shape([x, y - 1], [x + s * 3, y - 2.4, x + s * 5.6, y - 0.4], [x + s * 4, y + 0.8], [x + s * 5.4, y + 2.2], [x + s * 2.6, y + 0.8, x, y + 1.6]), form ? accent : '#3fb5a4', 0.6, 0.4);
    }
  },
  bone(g, level, form, deck, accent) { // ribs up the sides, a skull for a door
    const light = FORM[form] ?? '#7df5c2';
    glow(g, 0, FOOT - 2, 10, form === 'plague' ? '170,255,70' : '125,245,194', 0.45);
    for (const s of [-1, 1]) for (let i = 0; i < 1 + Math.min(level, 3); i++) { // tusks that close over the deck
      const [x, y] = [s * (10.6 - i * 2.6), FOOT + 1.6 + i * 1.5 - (i % 2) * 0.6];
      cel(g, shape([x - s * 1.6, y], [x + s * 3.6, y - 5, x - s * 1.4, y - 12 - level], [x + s * 1, y - 6, x + s * 0.8, y + 0.6]), '#f6efdc', 0.7, 0.45);
    }
    deathHead(g, 0, FOOT + 0.4, 4 + Math.min(level, 3) * 0.35, light);
    if (level > 1) for (const [x, y] of [[-7, FOOT + 5], [7.4, FOOT + 4.6], [-9.8, FOOT + 3], [9.8, FOOT + 2.8]].slice(0, level > 2 ? 4 : 2)) deathHead(g, x, y, 1.7, light);
  },
  drum(g, level, form, deck, accent) { // a red platform hung with cloth, a small drum on each side
    for (const u of [-0.62, 0, 0.62].slice(0, level > 1 ? 3 : 2)) cel(g, shape([u * 9 - 2, deck + 4 + (1 - u * u) * 1.6], [u * 9 + 2, deck + 4 + (1 - u * u) * 1.6], [u * 9 + 1.8, FOOT + 3 + (1 - u * u) * 1.4], [u * 9, FOOT + 4.6 + (1 - u * u) * 1.4], [u * 9 - 1.8, FOOT + 3 + (1 - u * u) * 1.4]), form ? accent : '#f3e6c8', 0.6, 0.35);
    if (level > 1) for (const s of [-1, 1]) { drum(g, s * 10.4, FOOT + 4.4, 2.8, 4, form === 'dread' ? '#5d5270' : WOOD, { deck: CREAM }); band(g, 2.9, FOOT + 1.6, 0.8, accent); }
  },
  alchemist(g, level, form, deck, accent) { // a still: a furnace door below, a copper pipe that winds up the side
    const brew = FORM[form] ?? '#7fe0a0';
    ink(g, shape([-3, FOOT + 4], [-3, FOOT - 1.4, 0, FOOT - 1.6], [3, FOOT - 1.4, 3, FOOT + 4]), '#2a1c20', 0.6);
    ink(g, shape([-2, FOOT + 3.6], [-1.6, FOOT + 1], [-0.4, FOOT + 2], [0.4, FOOT - 0.2], [1.4, FOOT + 1.8], [2, FOOT + 3.6]), '#ffa62e', 0);
    for (const [w, c] of [[2.8, INK], [1.7, '#d9854a'], [0.5, '#ffc890']]) line(g, [[6.4, FOOT + 3], [10.6, FOOT + 2], [10.6, FOOT - 3], [7, FOOT - 4.4], [10.2, deck + 2], [8.4, deck - 4], [4, deck - 5]], w, c);
    for (let i = 0; i < Math.min(level, 3); i++) { const [x, y] = [-8.6 + i * 2.8, FOOT + 4.8 + i * 0.5]; ink(g, shape([x - 0.5, y - 3.2], [x + 0.5, y - 3.2], [x + 0.5, y - 2], [x + 1.4, y], [x - 1.4, y], [x - 0.5, y - 2]), [brew, '#ff8a5a', '#8ac4ff'][i], 0.35); } // bottles on the step
  },
  hook(g, level, form, deck, accent) { // crossed timbers and a coil of chain
    for (const s of [-1, 1]) { line(g, [[s * 7.4, FOOT + 3], [-s * 6.2, deck + 4]], 2.4); line(g, [[s * 7.4, FOOT + 3], [-s * 6.2, deck + 4]], 1.3, form ? lighter(BODY[form], 0.2) : '#c9935a'); }
    for (const r of [3.6, 2.2]) { const p = ellipse(0, FOOT - 1.4, r); for (const [w, c] of [[2, INK], [1.1, form ? accent : IRON]]) { g.lineWidth = w; g.strokeStyle = c; g.stroke(p); } }
    if (level > 1) for (const s of [-1, 1]) block(g, s * 9.2, FOOT + 5, 3.4, 3.8, 1.4, form ? BODY[form] : WOOD);
  },
  mirror(g, level, form, deck, accent) { // a white pillar with a sun cut into it
    door(g, 0, FOOT + 3.2, 3.2, 4.4, '#8a5a34', accent);
    const y = deck + 6.4;
    spin(8, (a) => ink(g, shape([Math.cos(a - 0.3) * 1.5, y + Math.sin(a - 0.3) * 1.5], [Math.cos(a) * 3.4, y + Math.sin(a) * 3.4], [Math.cos(a + 0.3) * 1.5, y + Math.sin(a + 0.3) * 1.5]), '#ffb62e', 0.25));
    ink(g, ellipse(0, y, 1.7), '#ffe27a', 0.35);
    if (level > 1) for (const s of [-1, 1]) drum(g, s * 9.4, FOOT + 4.4, 1.9, 6 + level, form ? BODY[form] : '#efe6d2', { deck: accent });
  },
  witch(g, level, form, deck, accent) { // a crooked hut on roots, with a round window that glows
    for (const s of [-1, 1]) for (const [x, w] of [[6, 5], [2.4, 3]]) cel(g, shape([s * (x - 2), FOOT + 1], [s * (x + w), FOOT + 2, s * (x + w + 1), FOOT + 6.4], [s * (x + w - 2), FOOT + 4.6, s * (x - 2.4), FOOT + 4.4]), '#6a4a38', 0.6);
    door(g, -2.4, FOOT + 3.4, 3.6, 5.6, form === 'swine' ? '#c8567c' : '#5a3a6a', '#a88a6a');
    ink(g, ellipse(4, FOOT - 1.6, 2), form === 'coven' ? '#e08aff' : '#b9f06a', 0.6);
    line(g, [[4, FOOT - 3.6], [4, FOOT + 0.4]], 0.5); line(g, [[2, FOOT - 1.6], [6, FOOT - 1.6]], 0.5);
  },
  blade(g, level, form, deck, accent) { // a grindstone in a slot of the wall, spare blades hung beside it
    ink(g, rect(-2, FOOT - 5, 4, 8.6, 1.6), '#2a1c20', 0.5);
    cel(g, ellipse(0, FOOT - 0.6, 1.7, 3.6), '#c9b6a0', 0.6);
    for (const s of [-1, 1].slice(0, level > 1 ? 2 : 1)) saw(g, s * 6.4, FOOT + 0.6, 2.7, 7, form ? accent : '#dfe5ee');
    if (level > 2) merlons(g, deck, 8.4, 8, form ? lighter(BODY[form], 0.15) : '#a9b2c2');
  },
  bramble(g, level, form, deck, accent) { // an old stump, split by its own roots
    const leaf = form === 'balm' ? '#7fbf5a' : '#5f9a3a';
    for (const s of [-1, 1]) cel(g, shape([s * 6, FOOT - 3], [s * 11, FOOT, s * 14, FOOT + 5], [s * 10, FOOT + 4.4, s * 5, FOOT + 5]), form ? BODY[form] : '#7a5a3c', 0.8);
    ink(g, shape([-2.6, FOOT + 4], [-3, FOOT - 2, 0, FOOT - 4.6], [3, FOOT - 2, 2.6, FOOT + 4]), '#2a1a16', 0.5);
    vine(g, [[-8.8, FOOT + 2], [-4, FOOT - 4], [3, deck + 6], [8, deck + 1]], 1.5, leaf);
    if (level > 1) vine(g, [[9, FOOT + 2], [5, FOOT - 3], [-3, deck + 5], [-8, deck + 1]], 1.4, leaf);
    if (level > 2) for (const [x, y] of [[-6, FOOT - 1.4], [5.6, FOOT - 2.2], [0.6, deck + 4.6]]) blossom(g, x, y, 1.7, form === 'balm' ? '#ff9ed0' : '#e2404a');
  },
  beam(g, level, form, deck, accent) {
    const light = form === 'eater' ? '#ff5a7c' : '#ff7fe0';
    ink(g, shape([-1.8, FOOT + 2.6], [-1.8, FOOT - 3], [0, FOOT - 5.4], [1.8, FOOT - 3], [1.8, FOOT + 2.6]), light, 0.7);
    ink(g, shape([-0.6, FOOT + 1.4], [-0.6, FOOT - 2.4], [0, FOOT - 3.4], [0.6, FOOT - 2.4], [0.6, FOOT + 1.4]), '#fff0fb', 0);
    byDepth(4, Math.PI / 4, (a) => { // prongs that lean in over the deck
      const [x, y] = [Math.cos(a) * 8.6, deck + Math.sin(a) * 4 + 2];
      const s = Math.sign(x);
      cel(g, shape([x - 1.9, y + 2], [x - 0.8 + s, y - 4, x - s * 2.6, y - 7 - level * 0.6], [x + 1.4 + s, y - 4, x + 1.9, y + 2]), form ? BODY[form] : '#6d6184', 0.7);
      if (level > 1) ink(g, ellipse(x + s * 0.2, y - 0.4, 0.9, 1.1), light, 0.3);
    });
  },
};

// What each form adds around the body: first behind it, then in front.
const DRESS = {
  storm(g, level, deck, behind) { // racks of spare bolts
    if (behind) return;
    for (const s of [-1, 1]) for (let i = 0; i < (level === 5 ? 4 : 3); i++) {
      const [x, y] = [s * (8.4 + i * 1.5), FOOT + 3.4 - i];
      line(g, [[x, y], [x + s * 1.6, y - 9]], 1.4);
      line(g, [[x, y], [x + s * 1.6, y - 9]], 0.6, '#d8b07a');
      ink(g, shape([x + s * 1.6 - 1.1, y - 8.6], [x + s * 1.9, y - 12], [x + s * 1.6 + 1.1, y - 8.6]), FORM.storm, 0.35);
    }
  },
  impaler(g, level, deck, behind) { // tusks as tall as the tower
    for (const [s, x] of behind ? [[-1, 7], [1, 7]] : [[-1, 9.4], [1, 9.4]]) {
      const y = behind ? -1 : FOOT + 3.6;
      cel(g, shape([s * (x - 2), y], [s * (x + 6.4), y - 3, s * (x + 2.6), y - 13 - level * 0.4], [s * (x + 3), y - 5, s * (x + 1.6), y]), level === 5 ? '#ffe08a' : '#f6f0e2', 0.8);
    }
  },
  quake(g, level, deck, behind) { // a square block of a tower with iron corners
    if (behind) return;
    block(g, 0, FOOT + 5, 21, -deck + FOOT + 2, 8.6, BODY.quake, 2);
    for (const s of [-1, 1]) for (const y of [FOOT + 5, deck + 5.4]) { const u = y > 4 ? -1 : 1; ink(g, shape([s * 10.5, y], [s * 5.6, y], [s * 10.5, y + u * 4.6]), level === 5 ? GOLD : IRON, 0.4); ink(g, ellipse(s * 9.3, y + u * 1.2, 0.5), INK, 0); }
    for (const [a, b] of [[[-3.4, deck + 5], [-0.6, 0]], [[-0.6, 0], [-2.4, 3]], [[-0.6, 0], [2.6, 2]], [[2.6, 2], [2, 6]]]) line(g, [a, b], 0.6, '#4a3528'); // cracked by its own cannon
    ink(g, ellipse(0, deck, 8, 8 * FLAT), '#5f4a3a', 0.4);
  },
  hellfire(g, level, deck, behind) {
    if (behind) { glow(g, 0, FOOT, 17, '255,96,24', 0.75); return; }
    for (const u of [-6.2, 0, 6.2]) hole(g, u, FOOT + (u ? 0 : 1.6), 2.2, 5, '#ffa62e');
    for (const s of [-1, 1]) flame(g, s * 9, deck + 1.4, level === 5 ? 1.5 : 1.15);
  },
  blizzard(g, level, deck, behind) {
    const n = level === 5 ? 5 : 4;
    for (let i = 0; i < n; i++) {
      const u = (i / (n - 1)) * 2 - 1;
      if (behind) crystal(g, u * 8, -2, 4, 17 - Math.abs(u) * 3, FORM.blizzard, u * 0.4);
      else crystal(g, u * 11, FOOT + 3 + (1 - Math.abs(u)) * 3, 3.6, 5.5 + Math.abs(u) * 5, FORM.blizzard, u * 0.42);
    }
  },
  shatter(g, level, deck, behind) {
    for (const [x, h, a] of level === 5 ? [[-10, 12, -0.5], [10, 12, 0.5], [-6.6, 7, -0.25], [6.6, 7, 0.25]] : [[-10, 9.6, -0.5], [10, 9.6, 0.5]]) if (!behind) crystal(g, x, FOOT + 4, 4, h, FORM.shatter, a);
  },
  tempest(g, level, deck, behind) { // brass horns to both sides
    if (behind) return;
    for (const s of [-1, 1]) for (const y of level === 5 ? [deck + 5, deck + 10] : [deck + 7]) {
      cel(g, shape([s * 6, y - 0.8], [s * 10, y - 1, s * 13, y - 3.6], [s * 13, y + 2.8], [s * 10, y + 0.8, s * 6, y + 0.9]), '#e0aa4a', 0.6);
      ink(g, ellipse(s * 13, y - 0.4, 1.1, 3.2), '#4a2a1c', 0.4);
    }
  },
  whirl(g, level, deck, behind) {
    if (behind) return;
    for (const [y, r] of level === 5 ? [[deck + 4, 9.6], [FOOT - 3, 10.6], [FOOT + 0.4, 11.4]] : [[deck + 5, 9.8], [FOOT - 1, 11]]) {
      const p = new Path2D();
      p.ellipse(0, y, r, r * FLAT, 0, 0.1, Math.PI - 0.5);
      g.lineCap = 'round';
      for (const [w, c] of [[2.2, INK], [1.3, FORM.whirl]]) { g.lineWidth = w; g.strokeStyle = c; g.stroke(p); }
      g.lineCap = 'butt';
    }
  },
  prism(g, level, deck, behind) {
    for (const s of [-1, 1]) if (behind) crystal(g, s * 7, 0, 5, 20, FORM.prism, s * 0.3); else if (level === 5) crystal(g, s * 10, FOOT + 4, 4, 10, '#8ad8ff', s * 0.45);
  },
  colossus(g, level, deck, behind) { // arms of bone that hold the tower
    if (behind) { glow(g, 0, -4, 17, '125,245,194', 0.5); return; }
    for (const s of [-1, 1]) {
      cel(g, shape([s * 8, FOOT + 5], [s * 13.6, FOOT + 4], [s * 14.6, FOOT - 5], [s * 11, deck + 1], [s * 10, deck + 3.4], [s * 12, FOOT - 4], [s * 10.6, FOOT + 1.4], [s * 7.6, FOOT + 2.4]), level === 5 ? '#ffe08a' : '#f6efdc', 0.8);
      for (const i of [0, 1, 2]) line(g, [[s * 11, deck + 1.6], [s * (6.4 + i * 1.6), deck - 1.4 + i * 1.6]], 1.5), line(g, [[s * 11, deck + 1.6], [s * (6.4 + i * 1.6), deck - 1.4 + i * 1.6]], 0.7, '#f6efdc');
    }
  },
  plague(g, level, deck, behind) { // boils over
    if (behind) { glow(g, 0, -4, 16, '170,255,70', 0.5); return; }
    for (const [x, y, r] of [[-6, deck + 4, 2.4], [-3.4, deck + 6, 1.6], [5.6, deck + 4.6, 2.6], [7.6, deck + 7.4, 1.5], ...(level === 5 ? [[-8, deck + 7.8, 2], [2.8, deck + 6.4, 1.4]] : [])]) { ink(g, shape([x - r * 0.6, y], [x - r * 0.4, y + r * 2.6, x, y + r * 2.8], [x + r * 0.5, y + r * 2.4, x + r * 0.6, y]), '#8ed43a', 0.4); ink(g, ellipse(x, y, r), FORM.plague, 0.4); ink(g, ellipse(x - r * 0.3, y - r * 0.35, r * 0.28), '#f6ffd8', 0); }
  },
  march(g, level, deck, behind) { // banners behind the drum
    if (behind) for (const s of level === 5 ? [-1, 1, -0.45, 0.45] : [-1, 1]) flag(g, s * 7.6, deck + 2, 21 - Math.abs(s) * 4, level === 5 && Math.abs(s) < 1 ? GOLD : '#e8452e', s < 0 ? -5.4 : 5.4);
  },
  dread(g, level, deck, behind) { // horns of a beast on both sides
    if (behind) { glow(g, 0, -4, 17, '150,240,60', 0.45); return; }
    for (const s of [-1, 1]) cel(g, shape([s * 8, FOOT + 4.4], [s * 16.6, FOOT + 1, s * 12.4, FOOT - 13 - level], [s * 11.6, FOOT - 4, s * 7.6, FOOT - 0.4]), level === 5 ? '#ffe08a' : '#e8dcc0', 0.9);
  },
  mire(g, level, deck, behind) { // it runs down the walls
    if (behind) { glow(g, 0, 2, 16, '170,230,60', 0.45); return; }
    for (const [x, y, w] of [[-5, deck + 2, 9], [-1.4, deck + 3, 5], [3.4, deck + 2.6, 10], ...(level === 5 ? [[6.4, deck + 1.6, 7]] : [])]) ink(g, shape([x - 1.3, y], [x - 1.2, y + w * 0.7, x, y + w], [x + 1.2, y + w * 0.7, x + 1.3, y]), FORM.mire, 0.4);
    ink(g, ellipse(1, FOOT + 6, level === 5 ? 9 : 6.6, 2.2), FORM.mire, 0.5);
  },
  gilder(g, level, deck, behind) { // gold in heaps around its foot
    if (behind) return;
    for (const [x, y, r] of [[-8.6, FOOT + 6.4, 3.6], [9, FOOT + 6.2, 3], ...(level === 5 ? [[0.4, FOOT + 8, 3]] : [])]) pile(g, x, y, r);
  },
  crusher(g, level, deck, behind) {
    if (behind) return;
    for (const s of [-1, 1]) cel(g, shape([s * 7.4, FOOT + 5], [s * 14, FOOT + 2, s * 12, FOOT - 7], [s * 10.6, FOOT - 1, s * 7, FOOT + 1]), level === 5 ? GOLD : IRON, 0.8);
  },
  slinger(g, level, deck, behind) { // devils waiting for their turn, in a cage
    if (behind) return;
    for (const s of level === 5 ? [-1, 1] : [1]) {
      cel(g, rect(s * 10 - 3.2, FOOT - 1.6, 6.4, 7.6, 1), '#c8352c', 0.8);
      for (const e of [-1, 1]) { ink(g, shape([s * 10 + e * 0.5, FOOT + 1], [s * 10 + e * 1.8, FOOT + 0.2], [s * 10 + e * 1.6, FOOT + 1.6]), '#ffe9b0', 0); ink(g, shape([s * 10 + e, FOOT - 1], [s * 10 + e * 2.6, FOOT - 3.6], [s * 10 + e * 2.4, FOOT - 0.4]), '#ffe9b0', 0.3); }
      for (const x of [-3.2, -1, 1, 3.2]) line(g, [[s * 10 + x, FOOT - 2], [s * 10 + x, FOOT + 6.2]], 1.2), line(g, [[s * 10 + x, FOOT - 2], [s * 10 + x, FOOT + 6.2]], 0.55, '#c4ccd8');
      cel(g, rect(s * 10 - 4, FOOT - 3, 8, 1.6, 0.5), IRON, 0.4); cel(g, rect(s * 10 - 4, FOOT + 5.4, 8, 1.6, 0.5), IRON, 0.4);
    }
  },
  scorcher(g, level, deck, behind) {
    if (behind) { glow(g, 0, deck - 2, 15, '255,130,40', 0.5); return; }
    for (const s of [-1, 1]) flame(g, s * 9.4, FOOT + 4.4 - 6 - level, level === 5 ? 1.2 : 0.9);
  },
  coven(g, level, deck, behind) { // two more huts lean on it
    if (behind) return;
    for (const s of [-1, 1]) { drum(g, s * 10, FOOT + 5, 3.8, 5, BODY.coven, { deck: null }); hat(g, s * 10, FOOT + 0.4, 5.4, 8, '#8a4ab8', s, level === 5 ? GOLD : FORM.coven); ink(g, ellipse(s * 10, FOOT + 3, 1), '#e08aff', 0.4); }
  },
  swine(g, level, deck, behind) { // a trough of gold for them
    if (behind) return;
    cel(g, shape([5, FOOT + 3.4], [14.6, FOOT + 3.4], [13.4, FOOT + 7.4], [6.2, FOOT + 7.4]), WOOD, 0.7);
    pile(g, 9.8, FOOT + 3.8, 3.6);
    if (level === 5) pile(g, -10, FOOT + 6, 3.2);
  },
  grinder(g, level, deck, behind) {
    if (behind) return;
    for (const s of [-1, 1]) for (const y of level === 5 ? [deck + 4, FOOT + 1] : [deck + 6]) ink(g, shape([s * 7.4, y - 1.6], [s * 13.6, y], [s * 7.8, y + 1.8]), '#dfe5ee', 0.5);
  },
  thicket(g, level, deck, behind) { // it has nearly swallowed the tower
    const n = level === 5 ? 7 : 5;
    for (let i = 0; i < n; i++) {
      const u = (i / (n - 1)) * 2 - 1;
      if (behind) vine(g, [[u * 8, 0], [u * 13, -9], [u * 9, -19 + Math.abs(u) * 5]], 1.9, '#5f9a3a');
      else if (Math.abs(u) > 0.3) vine(g, [[u * 9, FOOT + 6], [u * 16, FOOT + 1], [u * 14, FOOT - 7]], 1.7, '#7cb844');
    }
  },
  balm(g, level, deck, behind) {
    if (behind) { glow(g, 0, deck, 17, '255,170,215', 0.5); return; }
    for (const [x, y, r] of [[-8.6, FOOT + 4.4, 2.6], [8.8, FOOT + 4, 2.8], [-7, deck + 2, 2], [7.2, deck + 3, 2.1], ...(level === 5 ? [[-11.6, FOOT + 0.6, 2], [11.8, FOOT, 2]] : [])]) blossom(g, x, y, r, '#ff9ed0');
  },
  piper(g, level, deck, behind) { // notes on ribbons
    if (behind) for (const s of [-1, 1]) flag(g, s * 8.4, deck + 2, 13, level === 5 ? GOLD : FORM.piper, s * 6);
  },
  eater(g, level, deck, behind) { // claws that close over the deck
    if (behind) { glow(g, 0, -4, 17, '255,40,90', 0.5); return; }
    for (const s of [-1, 1]) for (const [x, y] of [[10.4, FOOT + 4.4], [6.4, FOOT + 6]].slice(0, level === 5 ? 2 : 1)) cel(g, shape([s * (x - 2.4), y], [s * (x + 5), y - 4, s * (x - 0.4), y - 12], [s * (x + 1.4), y - 5, s * (x + 1), y]), level === 5 ? '#ff5a7c' : '#a8315a', 0.8);
  },
};

export function saw(g, x, y, r, n, color, eye = '#5a3a30') { // a round blade with teeth that lean one way
  const pts = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r], [x + Math.cos(a + 1.9 / n) * r * 0.72, y + Math.sin(a + 1.9 / n) * r * 0.72]); }
  cel(g, shape(...pts), color, r * 0.18, Math.min(0.7, r * 0.16));
  ink(g, ellipse(x, y, r * 0.24), eye, 0.3);
}
export function vine(g, points, width, color) { // with thorns on both sides
  const last = points.length - 1;
  const at = (t) => { // a round curve through all points
    const i = Math.min(last - 1, Math.floor(t * last));
    const f = t * last - i;
    const p = [i - 1, i, i + 1, i + 2].map((n) => points[Math.max(0, Math.min(last, n))]);
    return [0, 1].map((k) => p[1][k] + 0.5 * f * (p[2][k] - p[0][k] + f * (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k] + f * (3 * (p[1][k] - p[2][k]) + p[3][k] - p[0][k]))));
  };
  const n = Math.round(points.length * 2.4);
  for (let i = 1; i < n; i++) {
    const [[x, y], [x1, y1]] = [at(i / n), at((i + 0.2) / n)];
    const d = Math.hypot(x1 - x, y1 - y) || 1;
    const [u, v, s] = [(x1 - x) / d, (y1 - y) / d, i % 2 ? 1 : -1];
    ink(g, shape([x - u * width * 0.7, y - v * width * 0.7], [x - v * s * width * 2.1 + u * width * 0.4, y + u * s * width * 2.1 + v * width * 0.4], [x + u * width * 0.7, y + v * width * 0.7]), '#f0e2b8', 0.35);
  }
  const round = Array.from({ length: last * 6 + 1 }, (_, i) => at(i / (last * 6)));
  line(g, round, width + 1);
  line(g, round, width, color);
}
function petal(g, x, y, a, len, w, color, bend = 0) { // from its foot at x, y towards `a`, ending in a point
  g.save(); g.translate(x, y); g.rotate(a);
  cel(g, shape([0, -w * 0.18], [len * 0.45, -w * 0.95, len, bend], [len * 0.5, w * 0.95, 0, w * 0.18]), color, w * 0.22, Math.min(0.5, 0.2 + len * 0.04));
  if (len > 4) line(g, [[len * 0.16, 0], [len * 0.62, bend * 0.4]], 0.3, darker(color, 0.45));
  g.restore();
}
function blossom(g, x, y, r, color) { // five pointed petals, no two alike
  const j = (k) => hash(k * 13 + Math.round(x * 5), Math.round(y * 5) + k);
  for (const i of [3, 0, 2, 4, 1]) petal(g, x, y, i * 1.257 - 1.4 + (j(i) - 0.5) * 0.5, r * (0.95 + j(i + 9) * 0.4), r * 0.62, i % 2 ? darker(color, 0.12) : color, (j(i + 5) - 0.5) * r * 0.5);
  ink(g, shape([x - r * 0.3, y + r * 0.1], [x - r * 0.2, y - r * 0.4, x + r * 0.16, y - r * 0.28], [x + r * 0.42, y + r * 0.02, x + r * 0.1, y + r * 0.28], [x - r * 0.16, y + r * 0.36, x - r * 0.3, y + r * 0.1]), '#ffe27a', 0.25);
}
function hat(g, x, y, r, h, color, lean, ribbon) { // a witch's hat for a roof, its tip bent over
  cel(g, ellipse(x, y, r * 1.35, r * 0.5), color, r * 0.16, 0.6);
  cel(g, shape([x - r * 0.85, y - r * 0.1], [x - r * 0.3, y - h * 0.55, x + lean * r * 0.1, y - h], [x + lean * r * 0.5, y - h * 1.16, x + lean * r * 1.25, y - h * 0.86], [x + lean * r * 0.7, y - h * 0.84, x + lean * r * 0.55, y - h * 0.62], [x + r * 0.5, y - h * 0.4, x + r * 0.85, y - r * 0.1], [x, y + r * 0.42, x - r * 0.85, y - r * 0.1]), color, r * 0.22, 0.6);
  ink(g, shape([x - r * 0.84, y - r * 0.12], [x - r * 0.7, y - r * 0.5], [x, y - r * 0.1, x + r * 0.7, y - r * 0.5], [x + r * 0.84, y - r * 0.12], [x, y + r * 0.42, x - r * 0.84, y - r * 0.12]), ribbon, 0.35);
}
function flask(g, r, brew, metal, bubbles) { // a round glass, more than half full
  for (const s of [-1, 1]) { line(g, [[s * r * 0.6, 1.6], [s * r * 0.95, -r * 0.7]], 2); line(g, [[s * r * 0.6, 1.6], [s * r * 0.95, -r * 0.7]], 1, metal); }
  const y = -r - 1;
  ink(g, shape([-r * 0.3, y - r * 0.8], [-r * 0.3, y - r * 1.7], [-r * 0.5, y - r * 1.95], [r * 0.5, y - r * 1.95], [r * 0.3, y - r * 1.7], [r * 0.3, y - r * 0.8]), '#dff6f2', 0.6);
  ink(g, ellipse(0, y, r), '#dff6f2', 0.8);
  const p = new Path2D(); p.ellipse(0, y, r * 0.9, r * 0.9, 0, -0.25, Math.PI + 0.25); p.closePath();
  g.fillStyle = darker(brew, 0.25); g.fill(p);
  g.save(); g.clip(p); g.fillStyle = brew; g.fill(ellipse(-r * 0.15, y - r * 0.1, r * 0.86)); g.restore();
  for (let i = 0; i < bubbles; i++) ink(g, ellipse((hash(i, r * 9) - 0.5) * r * 1.1, y + (hash(r * 7, i) - 0.3) * r * 0.8, r * (0.09 + hash(i, 3) * 0.09)), lighter(brew, 0.6), 0.2, darker(brew, 0.4));
  g.fillStyle = '#ffffff'; g.fill(ellipse(-r * 0.48, y - r * 0.42, r * 0.14, r * 0.24));
  cel(g, rect(-r * 0.6, y - r * 2.15, r * 1.2, r * 0.36, 0.3), metal, 0.3, 0.4);
}
function disc(g, x, y, r, rim, glass = '#fff6c8') { // a round mirror on its foot, seen a little from the side
  line(g, [[x, y + r], [x, y + r + 4]], 2.4); line(g, [[x, y + r], [x, y + r + 4]], 1.2, rim);
  cel(g, ellipse(x, y, r * 0.92, r), rim, r * 0.18, 0.8);
  ink(g, ellipse(x, y, r * 0.68, r * 0.76), glass, 0.4);
  g.fillStyle = '#ffffff';
  g.fill(shape([x - r * 0.42, y + r * 0.1], [x + r * 0.1, y - r * 0.6], [x + r * 0.3, y - r * 0.5], [x - r * 0.26, y + r * 0.34]));
}
function links(g, from, to, color = '#c4ccd8') { // a chain lying along the arm
  for (let x = from, i = 0; x < to; x += 1.9, i++) { const p = i % 2 ? rect(x, -0.4, 2.2, 0.8, 0.4) : ellipse(x + 1.1, 0, 1.3, 0.95); for (const [w, c] of [[1.1, INK], [0.5, color]]) { g.lineWidth = w; g.strokeStyle = c; g.stroke(p); } }
}
function claw(g, x, r, color) { // an iron hook, from above
  for (const s of [-1, 1]) cel(g, shape([x, s * -0.5], [x + r * 1.5, s * r * 0.1, x + r * 1.1, s * r * 1.15], [x + r * 0.7, s * r * 1.7, x - r * 0.25, s * r * 1.45], [x + r * 0.3, s * r * 1.15], [x + r * 0.75, s * r * 0.8, x + r * 0.35, s * r * 0.45], [x, s * r * 0.35]), color, 0.45, 0.6);
  cel(g, ellipse(x + r * 0.1, 0, r * 0.42), color, 0.4, 0.5);
}
function soulfire(g, x, y, k, color) {
  ink(g, shape([x - 2.4 * k, y], [x - 3.4 * k, y - 3 * k, x - 1.2 * k, y - 4.6 * k], [x - 0.9 * k, y - 3.2 * k], [x + 0.2 * k, y - 7.4 * k], [x + 1.2 * k, y - 4 * k], [x + 2 * k, y - 5.4 * k], [x + 3.6 * k, y - 2.4 * k, x + 2.4 * k, y]), color, 0.45, '#1c5a48');
  g.fillStyle = '#effff8';
  g.fill(shape([x - 1.2 * k, y], [x - 1.5 * k, y - 2 * k, x + 0.1 * k, y - 4.2 * k], [x + 1.7 * k, y - 1.9 * k, x + 1.2 * k, y]));
}
function flame(g, x, y, k = 1) {
  glow(g, x, y - 2 * k, 5 * k, '255,120,30', 0.8);
  ink(g, shape([x - 1.7 * k, y], [x - 2.6 * k, y - 2.4 * k, x - 0.9 * k, y - 3.6 * k], [x - 0.6 * k, y - 2.8 * k], [x + 0.2 * k, y - 5.8 * k], [x + 0.8 * k, y - 3.4 * k], [x + 2.8 * k, y - 2.2 * k, x + 1.7 * k, y]), '#ff7a1e', 0.4, '#8a2410');
  g.fillStyle = '#ffe27a';
  g.fill(shape([x - 0.9 * k, y], [x - 1.2 * k, y - 1.6 * k, x + 0.1 * k, y - 3.2 * k], [x + 1.4 * k, y - 1.6 * k, x + 0.9 * k, y]));
}

function bow(g, x, span, color, width = 1.5) {
  g.lineCap = 'round';
  const p = new Path2D(`M${x - 3.6} ${-span}Q${x + 1.6} ${-span * 0.55} ${x} 0Q${x + 1.6} ${span * 0.55} ${x - 3.6} ${span}`);
  for (const [w, c] of [[width + 1.3, INK], [width, color]]) { g.strokeStyle = c; g.lineWidth = w; g.stroke(p); }
  g.lineCap = 'butt';
  line(g, [[x - 3.6, -span], [-4.4, 0], [x - 3.6, span]], 0.45, CREAM);
}
function barrel(g, from, to, r, color, bands = []) { // lying down, muzzle to the right
  cel(g, shape([from + 1, -r], [to, -r * 0.86], [to, r * 0.86], [from + 1, r], [from - r * 0.7, 0, from + 1, -r]), color, r * 0.5, 0.5);
  g.fillStyle = lighter(color, 0.7);
  g.fill(rect(from + 1.4, -r * 0.62, to - from - 2.6, r * 0.24, 0.3));
  for (const [x, c] of bands) cel(g, rect(x, -r * 1.12, 1.7, r * 2.24, 0.4), c, 0.4, 0.35);
}
const wheels = (g, y, w = 7) => { for (const s of [-1, 1]) cel(g, rect(-w / 2 - 1, s * y - 1, w, 2, 0.8), DARKWOOD, 0.4, 0.45); };

/** What stands on the deck. Those in TURNS are drawn from above, pointing right. */
// A barrel drum on its stand, the hide turned to you, with a ring of studs.
function bigDrum(g, r, wood, hide, stud) {
  for (const s of [-1, 1]) cel(g, shape([s * r * 0.45, 2.4], [s * r * 1.2, 2.4], [s * r * 0.95, -r * 0.5], [s * r * 0.4, -r * 0.4]), DARKWOOD, 0.6);
  cel(g, ellipse(0, -r - 1.3, r * 1.16, r * 1.1), darker(wood, 0.2), 1);
  cel(g, ellipse(0, -r, r * 1.08), wood, 1.1, 0.55);
  spin(12, (a) => ink(g, ellipse(Math.cos(a) * r * 0.95, -r + Math.sin(a) * r * 0.95, 0.62), stud, 0.22));
  cel(g, ellipse(0, -r, r * 0.8), hide, 0.9, 0.4);
}
const mallets = (g, r, color) => { for (const s of [-1, 1]) { line(g, [[s * r * 1.5, -r * 0.35], [s * r * 0.75, -r * 1.75]], 1.7); line(g, [[s * r * 1.5, -r * 0.35], [s * r * 0.75, -r * 1.75]], 0.8, WOOD); cel(g, ellipse(s * r * 0.72, -r * 1.8, 1.5), color, 0.5); } };
export const WEAPONS = {
  crossbow() {},
  beasts() {},
  kennel() {},
  pack() {},
  warhound() {},
  alchemist(g, level) { glow(g, 0, -6, 9, '127,224,160', 0.55); flask(g, 4.4 + level * 0.5, '#5fd08a', TRIM[level - 1], level + 1); },
  mire(g, level) { glow(g, 0, -7, 12, '170,240,60', 0.65); flask(g, level === 5 ? 7 : 6.2, FORM.mire, IRON, 6); },
  gilder(g, level) { glow(g, 0, -7, 12, '255,210,80', 0.7); flask(g, level === 5 ? 7 : 6.2, '#ffc02e', GOLD, 5); },
  hook(g, level) {
    cel(g, rect(-8, -2.6, 6.6, 5.2, 1), '#6a4a34', 0.7); // the winch
    for (const s of [-1, 1]) cel(g, rect(-6.6, s * 3.3 - 0.8, 4, 1.6, 0.6), TRIM[level - 1], 0.35);
    cel(g, rect(-2, -1.7, 11 + level, 3.4, 0.8), WOOD, 0.7);
    links(g, -1, 8 + level);
    claw(g, 7.6 + level, 4 + level * 0.4, ['#aeb6c4', '#e0a05a', GOLD][level - 1]);
  },
  chains(g, level) {
    cel(g, ellipse(-3.4, 0, 4.6), '#565c6c', 1);
    const n = level === 5 ? 5 : 3;
    for (let i = 0; i < n; i++) { g.save(); g.rotate((i - (n - 1) / 2) * (level === 5 ? 0.36 : 0.5)); cel(g, rect(-1, -1.1, 9, 2.2, 0.6), '#7b6a5c', 0.4); links(g, 0, 8); claw(g, 8.6, level === 5 ? 2.3 : 3, level === 5 ? GOLD : FORM.chains); g.restore(); }
    cel(g, ellipse(-3.4, 0, 2), FORM.chains, 0.5);
  },
  crusher(g, level) {
    cel(g, rect(-9, -3.4, 8, 6.8, 1.2), '#4a3338', 0.9);
    cel(g, rect(-2, -2.3, 9, 4.6, 0.8), IRON, 0.8);
    links(g, -2, 6);
    claw(g, 5, 6.6, level === 5 ? GOLD : FORM.crusher);
    ink(g, ellipse(6, 0, 1.8), '#ffe27a', 0.5);
  },
  slinger(g, level) { // a long arm with a basket, and somebody in it
    cel(g, rect(-9.4, -3, 5.4, 6, 1), '#6a6470', 0.8); // the weight
    cel(g, rect(-5, -1.5, 14, 3, 0.8), level === 5 ? '#d99a4a' : WOOD, 0.6);
    cel(g, ellipse(10.4, 0, 5), DARKWOOD, 0.9);
    ink(g, ellipse(10.4, 0, 3.7), '#3a2228', 0.3);
    cel(g, ellipse(10.4, 0, 2.7), '#ff4a34', 0.7);
    for (const s of [-1, 1]) ink(g, shape([10, s * 1.6], [9.4, s * 4.2], [11.4, s * 2]), '#ffe9b0', 0.35);
    for (const s of [-1, 1]) line(g, [[-1, s * 1.4], [-3, s * 4.8]], 1.2);
  },
  blade(g, level) {
    cel(g, rect(-8, -2, 12, 4, 0.9), DARKWOOD, 0.7);
    for (const s of [-1, 1]) cel(g, rect(-5, s * 3 - 0.7, 7, 1.4, 0.5), TRIM[level - 1], 0.3);
    saw(g, 4.4, 0, 5.6 + level * 0.6, 8 + level, '#e3e9f2', TRIM[level - 1]);
  },
  ricochet(g, level) {
    cel(g, ellipse(-1, 0, 4.4), '#56607a', 0.9);
    const n = level === 5 ? 5 : 3;
    for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * (level === 5 ? 0.62 : 0.85); saw(g, Math.cos(a) * 8, Math.sin(a) * 8, 3.7, 9, level === 5 ? '#fff0b0' : '#eef4fb', '#4b8cf2'); }
  },
  grinder(g, level) {
    cel(g, rect(-10, -2.8, 12, 5.6, 1), '#4a3338', 0.8);
    saw(g, 3.4, 0, level === 5 ? 10.4 : 9.2, 12, level === 5 ? '#ffd98a' : '#d5dbe6', '#c8352c');
    const p = ellipse(3.4, 0, 5); g.lineWidth = 0.6; g.strokeStyle = '#7c8494'; g.stroke(p);
  },
  // ---- upright ones of the tech tree
  mirror(g, level) { glow(g, 0, -8, 11, '255,236,150', 0.7); disc(g, 0, -7.4, 5.4 + level * 0.5, TRIM[level - 1]); },
  twin(g, level) {
    glow(g, 0, -8, 13, '255,240,170', 0.8);
    if (level === 5) disc(g, 0, -13.6, 5.2, GOLD);
    for (const s of [-1, 1]) disc(g, s * 5.4, -6.6, 5.2, GOLD);
  },
  scorcher(g, level) { // a lens in a ring of fire
    glow(g, 0, -8, 14, '255,130,40', 0.8);
    const r = level === 5 ? 7.4 : 6.6;
    spin(level === 5 ? 10 : 8, (a) => ink(g, shape([Math.cos(a - 0.28) * r, -8 + Math.sin(a - 0.28) * r], [Math.cos(a + 0.1) * r * 1.5, -8 + Math.sin(a + 0.1) * r * 1.5], [Math.cos(a + 0.28) * r, -8 + Math.sin(a + 0.28) * r]), '#ff7a1e', 0.4, '#8a2410'));
    disc(g, 0, -8, r, '#c8553a', '#ffd35a');
  },
  fence(g, level) { // a sheet of fire between two horned posts
    glow(g, 0, -7, 13, '255,170,60', 0.8);
    const t = level === 5 ? 1.2 : 1;
    const sheet = (w, h, y) => shape([-w, y], [-w * 1.05, -4 * h, -w * 0.72, -9.4 * h], [-w * 0.5, -6.6 * h], [-w * 0.42, -10 * h, -w * 0.06, -14 * h], [w * 0.02, -9.8 * h, w * 0.28, -8 * h], [w * 0.36, -9.6 * h, w * 0.7, -11.4 * h], [w * 0.6, -7 * h, w, -5 * h], [w * 1.04, -2 * h, w, y]);
    ink(g, sheet(5.4, t, 1.8), '#ff7a1e', 0.5, '#8a2410');
    ink(g, sheet(4.3, t * 0.8, 1.7), '#ffb43a', 0);
    ink(g, sheet(2.9, t * 0.55, 1.6), '#fff0a8', 0);
    for (const s of [-1, 1]) {
      cel(g, shape([s * 4.6, -9.4], [s * 5, -15, s * 10.6, -16.6 * t], [s * 8.8, -12.6, s * 8, -9.4]), '#f3e6c8', 0.7, 0.5);
      cel(g, shape([s * 4.4, 2.4], [s * 8.6, 2.4], [s * 7.9, -9.6], [s * 4.8, -9.6]), '#7a4030', 0.7, 0.5);
      for (const y of [-9.2, -2.4]) cel(g, rect(s * 6.4 - 2.4, y, 4.8, 2, 0.4), level === 5 ? GOLD : '#c98a4a', 0.4, 0.35);
    }
  },
  witch(g, level) { hat(g, 0, 0, 8 + level * 0.3, 13 + level, ['#5b4a86', '#5a3f8e', '#4c2f86'][level - 1], 1, ['#b0a496', '#b9f06a', GOLD][level - 1]); },
  coven(g, level) { glow(g, 0, -8, 13, '200,110,250', 0.6); hat(g, 0, 0, 9, 17, '#7a3aa8', 1, level === 5 ? GOLD : '#e08aff'); },
  swine(g, level) { // the hat has a snout
    hat(g, 0, 0, 9, 14, '#c8567c', 1, level === 5 ? GOLD : '#ffd34a');
    cel(g, ellipse(-0.6, -5, 3.6, 2.8), '#ffb3cc', 0.6);
    for (const s of [-1, 1]) ink(g, ellipse(-0.6 + s * 1.2, -5, 0.55, 0.9), '#7a2a48', 0);
  },
  bramble(g, level) { // one great bud between thorns
    for (const s of [-1, 1]) vine(g, [[s * 1, 1], [s * (5.6 + level * 0.4), -3], [s * 3.4, -8.6 - level]], 1.5, '#6aa83e');
    const r = 3 + level * 0.4;
    cel(g, shape([-r, -3], [-r * 1.3, -7 - level, 0, -9 - level * 1.3], [r * 1.3, -7 - level, r, -3], [0, 0.6, -r, -3]), '#e2404a', 0.8, 0.6);
    line(g, [[-r * 0.4, -3], [0, -8 - level]], 0.4, '#7a1a2c'); line(g, [[r * 0.6, -3.6], [r * 0.2, -7 - level]], 0.4, '#7a1a2c');
  },
  thicket(g, level) {
    const n = level === 5 ? 7 : 5;
    for (let i = 0; i < n; i++) { const u = (i / (n - 1)) * 2 - 1; vine(g, [[u * 3, 1.4], [u * 9, -6], [u * 7, -13 + Math.abs(u) * 4]], 1.8, i % 2 ? '#5f9a3a' : '#8ccf3a'); }
    blossom(g, 0, -6, level === 5 ? 4.4 : 3.6, '#e2404a');
  },
  balm(g, level) {
    glow(g, 0, -7, 13, '255,170,215', 0.75);
    const k = level === 5 ? 1.12 : 0.96; // half open: the far petals, the threads inside, then the near petals
    vine(g, [[1, 1.6], [-0.8, -0.6], [0, -3]], 1.8, '#6aa83e');
    for (const [a, len, w, bend] of [[-2.5, 10.4, 5, -1.6], [-0.72, 11.2, 5, 1.4], [-1.98, 13.4, 5.4, -0.6], [-1.2, 12.6, 5.4, 0.8]]) petal(g, 0, -2.6, a, len * k, w * k, '#e8739f', bend * k);
    for (const [x, y] of [[-2.6, -11.4], [0.4, -13], [2.9, -10.8]]) { line(g, [[0, -4], [x * k, y * k]], 0.9); line(g, [[0, -4], [x * k, y * k]], 0.4, '#ffe27a'); ink(g, ellipse(x * k, y * k, 0.9, 0.7), '#ffe27a', 0.3); }
    for (const [a, len, w, bend] of [[-2.9, 8.4, 4.4, 1.8], [-0.2, 7.6, 4.2, -1.6], [-2.16, 9.2, 5, 0.8], [-0.94, 8.4, 5, -0.9], [-1.62, 7.8, 5.2, 0.3]]) petal(g, 0, -2.4, a, len * k, w * k, '#ff9ed0', bend * k);
    for (const [a, len] of [[-2.6, 4.2], [-1.5, 3.4], [-0.5, 4.4]]) petal(g, 0, -1.4, a, len, 2.2, '#7fbf5a');
  },
  piper(g, level) { // a lean one in a coat of two colors, a feather on his hat, bent over his pipe
    glow(g, 0, -7, 11, '95,208,192', 0.5);
    const [coat, half] = level === 5 ? ['#d9a02e', '#b8323a'] : ['#2f9a8c', '#d98a3a'];
    cel(g, shape([-2.4, -8.6], [-6, -3, -8.4, 1.4], [-6, 0.8], [-4.8, 3], [-2.6, 1.4], [-0.4, 3.4], [1.6, 1.4], [4, 2.6], [3.6, -4, 2.6, -8.4]), coat, 0.9);
    ink(g, shape([0.4, -8.8], [0.2, -3, 0.6, 2.4], [1.6, 1.4], [4, 2.6], [3.6, -4, 2.6, -8.4]), half, 0.35);
    cel(g, shape([-2, -7.6], [-2.4, -12.4, 0.8, -12.6], [3.2, -12.4, 3.4, -11], [5, -10], [3.4, -9.4], [3, -7.8], [0, -6.6, -2, -7.6]), '#f2c79a', 0.7); // a sharp nose
    ink(g, ellipse(2, -10.6, 0.5, 0.65), INK, 0);
    line(g, [[-1.8, -7.8], [1, -6.9], [3, -8]], 1.7); line(g, [[-1.8, -7.8], [1, -6.9], [3, -8]], 0.9, half);
    ink(g, shape([-1.8, -13.6], [-5, -17.6, -9.6, -16.8], [-7, -15.4], [-8, -14], [-5, -13.8], [-2.4, -12.2]), '#e8452e', 0.45); // the feather
    cel(g, shape([-4.6, -11.4], [-3, -13, -2.2, -16], [0.6, -17.4, 2.4, -14.4], [3.2, -12.8, 7.4, -12.6], [1.4, -10.6, -4.6, -11.4]), half, 0.8);
    line(g, [[-2.8, -12.6], [0.4, -12], [3, -12.8]], 0.8, GOLD);
    line(g, [[3.2, -8.8], [12, -4]], 2.5); line(g, [[3.2, -8.8], [12, -4]], 1.4, '#f3e6c8'); ink(g, shape([10.6, -6.2], [14, -4.6], [12.4, -1.8], [10.2, -3.8]), GOLD, 0.4);
    for (const t of [0.44, 0.6, 0.76]) ink(g, ellipse(3.2 + 8.8 * t, -8.8 + 4.8 * t - 0.2, 0.35), INK, 0);
    for (const [x, y, u, v] of [[-0.6, -6, 5.6, -6.6], [1.8, -4.6, 8, -5.2]]) { line(g, [[x, y], [x + 2.6, y + 1.4], [u, v]], 2.3); line(g, [[x, y], [x + 2.6, y + 1.4], [u, v]], 1.2, coat); ink(g, ellipse(u, v, 0.8), '#f2c79a', 0.3); }
  },
  drum(g, level) {
    bigDrum(g, 5 + level * 0.45, '#a5563a', '#f6ead0', level > 2 ? GOLD : IRON);
    const r = 5 + level * 0.45;
    ink(g, ellipse(0, -r, r * 0.3), '#c8372a', 0.3);
    mallets(g, r, '#e8452e');
  },
  march(g, level) { // a sun on the hide
    const r = level === 5 ? 8 : 7;
    bigDrum(g, r, level === 5 ? '#d99a2a' : '#b8432e', '#fff3d6', GOLD);
    spin(8, (a) => ink(g, shape([Math.cos(a - 0.3) * r * 0.3, -r + Math.sin(a - 0.3) * r * 0.3], [Math.cos(a) * r * 0.68, -r + Math.sin(a) * r * 0.68], [Math.cos(a + 0.3) * r * 0.3, -r + Math.sin(a + 0.3) * r * 0.3]), '#e8452e', 0.25));
    ink(g, ellipse(0, -r, r * 0.32), FORM.march, 0.35);
    mallets(g, r, GOLD);
  },
  dread(g, level) { // stretched over with the face of something dead
    const r = level === 5 ? 7.8 : 7;
    glow(g, 0, -r, r * 1.8, '150,240,60', 0.5);
    bigDrum(g, r, '#5d5270', '#cfe0a0', '#e8dcc0');
    deathHead(g, 0, -r + 0.6, r * 0.52, FORM.dread, '#fbf6e4');
  },
  bolt(g, level) {
    cel(g, rect(-6.6, -1.5, 13, 3, 0.8), WOOD, 0.6);
    bow(g, 5, 6.4 + level * 0.9, ['#9aa3b5', '#e0893a', GOLD][level - 1]);
    for (let i = 0; i < level; i++) { const y = (i - (level - 1) / 2) * 1.5; line(g, [[-3.4, y], [6, y]], 0.6, CREAM); ink(g, shape([6, y - 1.2], [10, y], [6, y + 1.2]), '#f2f0ea', 0.4); }
  },
  storm(g, level) {
    ink(g, ellipse(0, 0, 4), DARKWOOD);
    const n = level === 5 ? 5 : 3;
    const wide = (n - 1) * 0.17 + 0.3;
    const p = new Path2D();
    p.arc(0, 0, 8, -wide, wide);
    for (const [w, c] of [[3.4, INK], [2.1, FORM.storm]]) { g.strokeStyle = c; g.lineWidth = w; g.stroke(p); }
    for (let i = 0; i < n; i++) {
      g.save();
      g.rotate((i - (n - 1) / 2) * 0.34);
      ink(g, rect(0, -0.5, 10.4, 1), '#d8b07a', 0.4);
      ink(g, shape([9.8, -1.5], [13.8, 0], [9.8, 1.5]), '#fff3c8', 0.4);
      g.restore();
    }
    cel(g, ellipse(0, 0, 2), FORM.storm, 0.5);
  },
  impaler(g, level) {
    cel(g, rect(-10, -2.1, 18, 4.2, 1), DARKWOOD, 0.8);
    bow(g, 7, level === 5 ? 12.4 : 11, FORM.impaler, 2.1);
    ink(g, rect(-6, -0.75, 17, 1.5), '#e2bb84', 0.4);
    ink(g, shape([10, -2.5], [17, 0], [10, 2.5], [11.4, 0]), level === 5 ? '#ff5a45' : '#ffffff', 0.5);
  },
  cannon(g, level) {
    wheels(g, 3.7);
    barrel(g, -4.4, 9 + level, 2.6 + level * 0.15, ['#7f8799', '#a08272', '#6c6484'][level - 1], [[-1.6, TRIM[level - 1]], [7 + level, TRIM[level - 1]]]);
  },
  quake(g, level) {
    wheels(g, 5.4, 9);
    barrel(g, -6, 9.4, 4.8, '#8a7a78', [[-2, FORM.quake], [2.4, FORM.quake], [8, level === 5 ? GOLD : FORM.quake]]);
    ink(g, ellipse(9.9, 0, 1, 3.7), '#1a0e12', 0.3);
  },
  hellfire(g, level) {
    for (const s of [-1, 1]) {
      g.save();
      g.translate(0, s * 2.9);
      barrel(g, -4.6, 8.8, 2.3, '#9a4334', level === 5 ? [[-1, GOLD], [3, GOLD]] : [[1, '#d9702e']]);
      ink(g, ellipse(9, 0, 1.6, 2), '#ffb63a', 0.4, '#8a2410');
      ink(g, ellipse(9.2, 0, 0.7, 1), '#fff3c0', 0);
      g.restore();
    }
  },
  gale(g, level) {
    const flare = 5.2 + level * 0.7;
    for (let i = 0; i < 4; i++) ink(g, rect(-9.6 + i * 1.5, -4.2 + i * 0.4, 1.6, 8.4 - i * 0.8, 0.5), i % 2 ? '#8a3f30' : '#c8694a', 0.35); // bellows
    cel(g, shape([-4.4, -1.6], [4.5, -2, 11, -flare], [11, flare], [4.5, 2, -4.4, 1.6]), '#e6cd96', 1.2, 0.5);
    for (const [x, h] of [[-2.6, 2], [3, 2.6]]) ink(g, rect(x, -h, 1.4, h * 2, 0.3), TRIM[level - 1], 0.35);
    ink(g, ellipse(11, 0, 1.7, flare), TRIM[level - 1], 0.5);
    ink(g, ellipse(11.4, 0, 1, flare - 1.3), '#3a1f1c', 0);
  },
  tempest(g, level) {
    for (let i = 0; i < 4; i++) ink(g, rect(-9.4 + i * 1.5, -5.4 + i * 0.5, 1.6, 10.8 - i, 0.5), i % 2 ? '#256b60' : '#45ab97', 0.35);
    for (const s of [-1, 1]) {
      g.save();
      g.translate(0, s * 3.7);
      g.rotate(s * 0.14);
      cel(g, shape([-4, -1.4], [5, -1.8, 11.4, -3.9], [11.4, 3.9], [5, 1.8, -4, 1.4]), '#ecc05a', 1);
      ink(g, rect(1, -2.1, 1.5, 4.2, 0.3), FORM.tempest, 0.35);
      ink(g, ellipse(11.6, 0, 1.4, 4), level === 5 ? GOLD : FORM.tempest, 0.5);
      ink(g, ellipse(12, 0, 0.8, 2.8), '#1f2c2c', 0);
      g.restore();
    }
  },
  beam(g, level) {
    cel(g, rect(-6.6, -2.4, 6, 4.8, 1), '#6a5a7c', 0.7);
    for (const s of [-1, 1]) ink(g, shape([-2.4, s * 1.8], [2, s * 5.4], [9.4, s * 4], [9.4, s * 2.6], [2.6, s * 3.4]), TRIM[level - 1], 0.45);
    glow(g, 3, 0, 8, '255,95,208', 0.7);
    const r = 2.9 + level * 0.3;
    ink(g, shape([3 - r, 0], [3, -r], [3 + r * 1.5, 0], [3, r]), '#f25cc4', 0.5, '#6a1652');
    g.fillStyle = '#ffe3f8';
    g.fill(shape([3 - r, 0], [3, -r], [3 + r * 1.5, 0]));
  },
  prism(g, level) {
    glow(g, 0, 0, 10, '255,170,235', 0.7);
    const rays = level === 5 ? ['#b04ae0', '#ff6ac8', '#fff0fb', '#ff6ac8', '#b04ae0'] : ['#ff6ac8', '#fff0fb', '#b04ae0'];
    rays.forEach((c, i) => { const y = (i - (rays.length - 1) / 2) * (level === 5 ? 2.6 : 3.6); ink(g, shape([3, y * 0.3 - 0.4], [13.6, y - 1], [13.6, y + 1], [3, y * 0.3 + 0.4]), c, 0.3); });
    ink(g, shape([-6.4, -6.4], [7, 0], [-6.4, 6.4]), '#f29ede', 0.6, '#6a1652');
    g.fillStyle = '#fff2fb';
    g.fill(shape([-6, -5.8], [6, 0], [-2.4, 0]));
    g.fillStyle = '#c04c9c';
    g.fill(shape([-6, 5.8], [6, 0], [-2.4, 0]));
  },
  barracks() {},
  shields() {},
  hunters() {},
  // ---- upright ones
  bone(g, level) { // a cauldron of souls
    glow(g, 0, -4, 9, '125,245,194', 0.7);
    soulfire(g, 0, 0.6, 1.1 + level * 0.18, '#7df5c2');
  },
  colossus(g, level) {
    glow(g, 0, -6, 12, '125,245,194', 0.7);
    for (const s of [-1, 1]) cel(g, shape([s * 3.4, -8.6], [s * 9.4, -9.4, s * 8.6, -16], [s * 6, -12, s * 2, -11.4]), level === 5 ? '#ffe08a' : '#e8dcc0', 0.6);
    deathHead(g, 0, -5.6, level === 5 ? 6.4 : 5.8, '#7df5c2');
  },
  plague(g, level) {
    glow(g, 0, -5, 11, '170,255,70', 0.7);
    cel(g, shape([-6.4, -4.6], [-7, 1.6, 0, 2.2], [7, 1.6, 6.4, -4.6]), '#4a4550', 1);
    ink(g, ellipse(0, -4.6, 6.9, 2.4), IRON, 0.45);
    ink(g, ellipse(0, -4.7, 5.5, 1.7), FORM.plague, 0.3);
    for (const [x, y, r] of [[-2.4, -6.2, 1.7], [1.8, -7.4, 2.2], [0, -10.4, 1.3], ...(level === 5 ? [[-3.4, -10, 1.6], [3.8, -11, 1.2]] : [])]) { ink(g, ellipse(x, y, r), FORM.plague, 0.4); ink(g, ellipse(x - r * 0.3, y - r * 0.3, r * 0.28), '#f6ffd8', 0); }
  },
  frost(g, level) {
    glow(g, 0, -5, 10, '150,225,255', 0.7);
    for (const [x, h, a] of [[-2.6, 6, -0.45], [2.6, 6, 0.45]]) crystal(g, x, 1, 3.2, h + level, '#58c4f2', a);
    crystal(g, 0, 1.4, 4.6 + level * 0.3, 9 + level * 1.6, '#7fd6f8');
  },
  blizzard(g, level) { // a wave of ice, frozen as it broke: every spike leans the way the wind blew
    glow(g, 2, -8, 12, '210,245,255', 0.7);
    const k = level === 5 ? 1.16 : 1;
    for (const [x, y, w, h, a, color] of [[5, 0.4, 4, 11.6, 0.98, '#6fc6ee'], [-2.6, 0, 4.6, 11, 0.16, '#6fc6ee'], [3, 0.6, 5, 16.4, 0.66, '#a5e8ff'], [0, 1, 6, 19, 0.36, '#d6f5ff'],
      [-5, 1.8, 3.6, 7.4, 0.1, '#a5e8ff'], [4.4, 2.2, 3.8, 9, 0.84, '#d6f5ff'], [-1.8, 2.6, 4, 8.4, 0.3, '#8fdcf8'], [1.8, 3, 3.4, 6.4, 0.6, '#d6f5ff']]) crystal(g, x, y, w * k, h * k, color, a);
  },
  shatter(g, level) {
    glow(g, 0, -6, 11, '199,155,240', 0.7);
    crystal(g, 0, 1.6, level === 5 ? 8.6 : 7.4, level === 5 ? 17 : 14, FORM.shatter);
    line(g, [[-1, -9], [1, -6], [-0.6, -4], [0.8, -1.6]], 0.45, '#4a2a7a'); // ready to break
    if (level === 5) for (const s of [-1, 1]) crystal(g, s * 6.4, -7 - s, 2.4, 5, '#e6c8ff', s * 0.3);
  },
  whirl(g, level) { // a storm standing on the deck
    glow(g, 0, -7, 11, '220,245,240', 0.6);
    const n = level === 5 ? 7 : 6;
    for (let i = 0; i < n; i++) {
      const [y, r] = [0.6 - i * 2.4, 1.6 + i * 1.05];
      ink(g, ellipse(Math.sin(i * 1.5) * 0.9, y, r, r * 0.34 + 0.4), i % 2 ? '#a7cfc8' : '#f2fffb', 0.4, '#34585a');
    }
    ink(g, ellipse(Math.sin((n - 1) * 1.5) * 0.9, 0.6 - (n - 1) * 2.4, n * 0.72, n * 0.2), '#3f6b6c', 0.2, '#34585a');
  },
  eater(g, level) { // an eye that never lets go
    glow(g, 0, -6, 12, '255,40,90', 0.6);
    const eye = (k) => shape([-8.4 * k, -6], [0, -6 - 9.6 * k, 8.4 * k, -6], [0, -6 + 9.6 * k, -8.4 * k, -6]);
    cel(g, eye(1), level === 5 ? GOLD : '#a8315a', 1, 0.6);
    ink(g, eye(0.76), '#fff0e6', 0.4);
    ink(g, ellipse(0, -6, 3.1), FORM.eater, 0.4);
    ink(g, ellipse(0, -6, 1, 2.5), '#1c060e', 0);
    ink(g, ellipse(-1.1, -7.3, 0.8), '#ffffff', 0);
  },
};

/** A whole tower, for the menus. */
export function towerPicture(g, kind, level, form) {
  g.translate(0, 5);
  towerBase(g, kind, level, form);
  g.translate(0, -deckHeight(kind, level) - 2);
  if (TURNS.has(form ?? kind)) { g.scale(0.92, 0.6); g.rotate(-0.4); }
  WEAPONS[form ?? kind](g, level);
}

// ---------- the wall ----------

export const WALL_TOP = [7, 9, 11]; // height per level
const STONE = ['#a86f3c', '#b7b0ae', '#8d879c'];
const steps = ({ a, b }, gap, from = 5) => { // points along a section, from the back to the front
  if (a.y > b.y) [a, b] = [b, a];
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const n = Math.round((len - from * 2) / gap);
  return Array.from({ length: n + 1 }, (_, i) => { const t = (from + (i / n) * (len - from * 2)) / len; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, t, i }; });
};
const outward = ({ a, b }) => { const len = Math.hypot(b.x - a.x, b.y - a.y); return [-(b.y - a.y) / len, (b.x - a.x) / len]; }; // away from the town

/** One section between its two corner towers, in map coordinates. */
export function wallSection(g, s, level, broken) {
  if (broken) { rubble(g, s, level); return; }
  const [h, half] = [WALL_TOP[level - 1], [2, 3.4, 4][level - 1]];
  const [nx, ny] = outward(s);
  g.fillStyle = 'rgba(30,14,20,.34)';
  const wide = ny * 1.6; // seen from the south, the thickness of a wall that runs sideways is squeezed
  g.fill(shape([s.a.x + nx * (half + 3), s.a.y + 3 + wide], [s.b.x + nx * (half + 3), s.b.y + 2 + wide], [s.b.x - nx * half, s.b.y + 2 - wide], [s.a.x - nx * half, s.a.y + 3 - wide]));
  const inGate = (t) => s.gate && Math.abs(t - 0.5) * Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y) < 6.4;
  if (level === 1) {
    for (const { x, y, t, i } of steps(s, 2.5, 4)) {
      if (inGate(t)) continue;
      const [w, top] = [1.75, h + hash(i, s.a.x) * 1.6];
      cel(g, shape([x - w, y + 1.4], [x - w, y - top], [x, y - top - 2.6], [x + w, y - top], [x + w, y + 1.4]), i % 3 ? WOOD : '#b9804a', 0.8);
      line(g, [[x - w, y - top * 0.62], [x + w, y - top * 0.62]], 0.8, DARKWOOD); // the rope
    }
  } else {
    const color = STONE[level - 1];
    for (const { x, y, t, i } of steps(s, 3.1, 4)) {
      if (inGate(t)) continue;
      const w = half * 2 + 1.4;
      cel(g, rect(x - w / 2, y - h, w, h + 1.6, 0.4), color, 1.2);
      line(g, [[x - w * 0.4, y - h * 0.5], [x + w * 0.1, y - h * 0.5], [x + w * 0.1, y - h * 0.2]], 0.3, darker(color, 0.5));
      ink(g, rect(x - w / 2, y - h - 2.4, w, 3.6, 0.4), lighter(color, 0.3), 0.35, darker(color, 0.7)); // the walk
      if (i % 2) continue;
      const [out, top] = [x + nx * (half + 0.2), y - h + 0.6 + (ny > 0 ? ny * 0.8 : ny * 2.6)];
      const spike = () => ink(g, shape([out + nx * 1.4 - ny * 0.8, top + 1.2 + nx * 0.8], [out + nx * 4.6, top + 2 + ny * 3.4], [out + nx * 1.4 + ny * 0.8, top + 2.8 - nx * 0.8]), '#dfe3ea', 0.35);
      if (level === 3 && ny < -0.5) spike(); // behind the merlon
      block(g, out, top, 2.9, 3, 1.4, i % 4 ? color : lighter(color, 0.12));
      if (level === 3 && ny >= -0.5) spike();
    }
  }
  if (s.gate) gateway(g, s, h, level);
}

function gateway(g, { a, b }, h, level) {
  const [x, y] = [(a.x + b.x) / 2, (a.y + b.y) / 2];
  if (a.y > b.y) [a, b] = [b, a]; // from the back to the front
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const [lean, rise] = [((b.x - a.x) / len) * 7, ((b.y - a.y) / len) * 7];
  const color = level === 1 ? DARKWOOD : STONE[level - 1];
  const post = (s) => {
    const [px, py] = [x + s * lean, y + s * rise];
    drum(g, px, py, 4, h + 3, color, { stones: level > 1 ? 3 : 0 });
    cone(g, px, py - h - 3, 4.8, 5, ['#c8503a', '#4f78b8', '#7a4fb0'][level - 1]);
  };
  post(-1);
  for (let i = 0; i < 5; i++) { // the closed gate between them
    const [px, py] = [x + lean * (i / 2.6 - 0.77), y + rise * (i / 3.2 - 0.6)];
    cel(g, rect(px - 1.9, py - h, 3.8, h + 1.6, 0.6), WOOD, 0.8);
    ink(g, rect(px - 1.9, py - h * 0.6, 3.8, 1.1), TRIM[level - 1], 0.3);
  }
  post(1);
}

function rubble(g, s, level) {
  g.fillStyle = 'rgba(40,24,24,.4)';
  const list = steps(s, 1.7, 4).map(({ x, y, i }) => [x + (hash(i, s.a.y) - 0.5) * 13, y + (hash(s.a.y, i) - 0.5) * 5, i]);
  for (const [x, y] of list) g.fill(ellipse(x, y + 1, 4.4, 2.4));
  for (const [x, y, i] of list) {
    if (level > 1) { rock(g, x, y, 1.2 + hash(i, 5) * 1.6, STONE[level - 1]); continue; }
    g.save();
    g.translate(x, y);
    g.rotate((hash(i, 3) - 0.5) * 2.4);
    cel(g, rect(-3, -0.9, 6, 1.8, 0.4), i % 3 ? WOOD : DARKWOOD, 0.5, 0.35);
    g.restore();
  }
  for (const [x, y, i] of list) if (i % 6 === 2) flame(g, x, y, 0.8);
}

/** Archers standing on a section, facing the field. Their banner is drawn apart, so that no tower hides it. */
export function archers(g, s, level, form) {
  const n = 2 + Math.min(level, 3);
  const top = WALL_TOP[(s.level ?? 1) - 1];
  const places = steps(s, 1, 8);
  const side = outward(s)[0] > 0.1 ? 1 : -1;
  const at = Array.from({ length: n }, (_, j) => places[Math.round((j / (n - 1)) * (places.length - 1))]).filter(({ t }) => !s.gate || Math.abs(t - 0.5) >= 0.3);
  for (const { x, y } of at) {
    g.save();
    g.translate(x + 0.6, y - top + 0.4);
    g.scale(side * 1.25, 1.25);
    archer(g, level, form);
    g.restore();
  }
}
/** Where the banner of a section hangs: near its middle, but clear of the tower at its nearer end. */
export function bannerAt(s) {
  const top = WALL_TOP[(s.level ?? 1) - 1];
  const hidden = ({ x, y }) => Math.max(0, ...[s.a, s.b].map((e) => (e.y > y && Math.abs(e.x - x) < 15 ? y - top - 5 - (e.y - 38) : 0)));
  const { x, y } = steps(s, 1, 8).map((p) => ({ ...p, bad: hidden(p) + Math.abs(p.t - 0.5) * 8 })).reduce((best, p) => (p.bad < best.bad ? p : best));
  const aside = Math.abs(s.b.x - s.a.x) > Math.abs(s.b.y - s.a.y) ? 1.6 : 9; // on the town side where the wall runs down, so that it doesn't look like the flag of the tower behind it
  return { x: x - (outward(s)[0] > 0.1 ? aside : -aside), y };
}
// The archers wear the color of the kingdom; their scarf and the hem of their banner tell the level or the form.
const cloak = () => worn('#3f7fd8');
const SCARVES = ['#f3e6c8', '#2fae8a', '#e8a92e'];
const scarfOf = (level, form) => ({ marksmen: '#9a5fd0', torch: '#f0702a' }[form] ?? SCARVES[level - 1]);
/** The banner of the archers, hung from a crossbar. A wall without one has nobody on it. */
export function banner(g, x, y, level, form) {
  const color = cloak();
  line(g, [[x, y + 1], [x, y - 18]], 1.7); line(g, [[x, y + 1], [x, y - 18]], 0.8, '#c08a50');
  ink(g, ellipse(x, y - 18.6, 1.1), GOLD, 0.35);
  cel(g, shape([x - 3.8, y - 16.6], [x + 3.8, y - 16.6], [x + 3.8, y - 8], [x, y - 5.4], [x - 3.8, y - 8]), color, 0.8, 0.45);
  ink(g, shape([x - 3.8, y - 9.4], [x, y - 6.8], [x + 3.8, y - 9.4], [x + 3.8, y - 7.8], [x, y - 5.2], [x - 3.8, y - 7.8]), scarfOf(level, form), 0.4);
  line(g, [[x - 4.4, y - 16.8], [x + 4.4, y - 16.8]], 1.6); line(g, [[x - 4.4, y - 16.8], [x + 4.4, y - 16.8]], 0.7, GOLD);
  line(g, [[x, y - 9], [x, y - 14]], 1, '#fff6dc'); ink(g, shape([x - 1.8, y - 12.6], [x, y - 15.4], [x + 1.8, y - 12.6]), '#fff6dc', 0.2, darker(color, 0.5)); // an arrow
}
/** An archer of the town, standing on 0,0 and looking right: a steel helmet with a long tail, a quilted coat in the color of the kingdom, a scarf in the color of his level and a bow taller than he is. */
export function archer(g, level, form) {
  const [color, scarf] = [cloak(), scarfOf(level, form)];
  const arm = (points, c) => { line(g, points, 2.2); line(g, points, 1.4, c); };
  for (const x of [-1, 0.9]) ink(g, shape([x - 0.65, -2], [x + 0.65, -2], [x + 0.6, -0.5], [x + 1.1, 0], [x - 0.65, 0]), '#3d4658', 0.4);
  ink(g, shape([-2.6, -3.6], [-1.6, -3.9], [-2.8, 0.2], [-4, -0.2]), '#8a5a34', 0.4); // the quiver at his belt
  for (const x of [-2.6, -1.8]) ink(g, shape([x, -3.6], [x + 0.2, -5.2], [x + 1.1, -5], [x + 0.8, -3.6]), CREAM, 0.28);
  cel(g, shape([-1.7, -5.6], [1.5, -5.6], [2, -1.2], [-2.1, -1.2]), color, 0.5, 0.42);
  for (const x of [-0.7, 0.6]) line(g, [[x, -5], [x + 0.1, -1.6]], 0.3, darker(color, 0.45));
  line(g, [[-1.9, -2.8], [1.7, -2.8]], 0.75, '#5a3520');
  arm([[0.9, -5], [3.7, -5.4]], '#dfe6f0');
  const [x, y, h] = [4, -5.4, 6.2]; // the bow, drawn
  line(g, [[x - 1.5, y - h], [-0.4, y], [x - 1.5, y + h]], 0.28, CREAM);
  ink(g, shape([x - 1.7, y - h - 0.2], [x + 0.2, y - h * 0.72, x + 0.65, y], [x + 0.2, y + h * 0.72, x - 1.7, y + h + 0.2], [x - 0.5, y + h * 0.65, x - 0.2, y], [x - 0.5, y - h * 0.65, x - 1.7, y - h - 0.2]), form ? GOLD : '#b9773a', 0.42);
  line(g, [[-0.4, y], [x + 1.4, y]], 1); line(g, [[-0.4, y], [x + 1.4, y]], 0.45, form === 'torch' ? '#ffd35a' : CREAM);
  if (form === 'torch') ink(g, shape([x + 1, y + 0.9], [x + 0.3, y - 0.4, x + 1.4, y - 1.6], [x + 1.8, y - 0.9], [x + 3.6, y - 0.2], [x + 2.3, y + 1.1, x + 1, y + 0.9]), '#ffb02e', 0.4, '#a8320f');
  else ink(g, shape([x + 1.1, y - 0.65], [x + 2.6, y], [x + 1.1, y + 0.65]), '#dfe6f0', 0.35);
  ink(g, shape([-1.2, -5.4], [-1.3, -8], [1.7, -8], [1.7, -6], [0.6, -5]), '#ffd9ae', 0.42);
  ink(g, shape([-1.6, -5.2], [-0.8, -6.2], [1.6, -5.8], [1.7, -4.8], [0, -4.3]), scarf, 0.4);
  cel(g, shape([-1.4, -10], [0.2, -11], [1.7, -9.8], [2.5, -7.7], [0.7, -7.5], [-0.8, -7.4], [-1.8, -6.4], [-4.4, -5.9], [-2.4, -7.6]), '#dfe6f0', 0.5, 0.42);
  line(g, [[-0.7, -10.5], [-1.5, -8]], 0.7, scarf);
  g.fillStyle = INK; g.fill(ellipse(1.2, -6.85, 0.3, 0.42));
  arm([[-1.1, -5], [-2.9, -4.7], [-0.5, y]], color);
  ink(g, ellipse(-0.4, y, 0.55), '#ffd9ae', 0.3);
}

/** Iron points along the outer face of a section, once the masons have put them there. */
export function thorns(g, s) {
  const [nx, ny] = outward(s);
  for (const { x, y, t } of steps(s, 3, 6)) if (!s.gate || Math.abs(t - 0.5) > 0.2) {
    const [o, u] = [x + nx * 3.6, y - 2 + ny * 1.6];
    ink(g, shape([o - nx - ny * 1.4, u + nx * 1.4], [o + nx * 5.4, u + ny * 4], [o - nx + ny * 1.4, u - nx * 1.4]), '#dfe5ee', 0.4);
  }
}

// ---------- the town and the camps ----------

const yard = (g, color = '#c99f66') => { ink(g, ellipse(0, 1.4, 11.6, 8.4), color, 0.35, darker(color, 0.45)); };
const chimney = (g, x, y, h, hot = true) => { block(g, x, y, 3, h, 1.4, '#a5938a'); if (hot) { glow(g, x, y - h - 0.6, 3.6, '255,120,30', 0.9); ink(g, ellipse(x, y - h - 0.7, 0.9, 0.5), '#ffd35a', 0.2, '#a8320f'); } };
function awning(g, x, y, w, color, light = '#fff3dc') { // a market stall: striped cloth over a counter
  shadow(g, x, y + 0.4, w * 0.62, 2);
  cel(g, rect(x - w / 2, y - 3.4, w, 3.8, 0.3), WOOD, 0.6);
  for (const u of [-0.25, 0.05, 0.3]) ink(g, ellipse(x + u * w, y - 3.7, 0.9, 0.8), u > 0 ? '#e8552e' : '#f2c230', 0.25);
  for (const s of [-1, 1]) line(g, [[x + s * w * 0.46, y], [x + s * w * 0.46, y - 7]], 0.9, DARKWOOD);
  const n = Math.max(3, Math.round(w / 2) | 1);
  for (let i = 0; i < n; i++) {
    const [l, r] = [x - w / 2 - 0.6 + (i * (w + 1.2)) / n, x - w / 2 - 0.6 + ((i + 1) * (w + 1.2)) / n];
    ink(g, shape([x + (l - x) * 0.82, y - 9.6], [x + (r - x) * 0.82, y - 9.6], [r, y - 6.2], [(l + r) / 2, y - 4.6, l, y - 6.2]), i % 2 ? light : color, 0.35);
  }
}
function crane(g, x, y, color) {
  line(g, [[x, y], [x, y - 17]], 2.4);
  line(g, [[x, y], [x, y - 17]], 1.3, color);
  line(g, [[x - 5, y - 13], [x + 11, y - 18]], 2.4);
  line(g, [[x - 5, y - 13], [x + 11, y - 18]], 1.3, color);
  line(g, [[x + 10, y - 17.6], [x + 10, y - 11]], 0.4);
  block(g, x + 10, y - 7.4, 4, 3.4, 1.4, STONE[1]);
}
function tent(g, x, y, w, h, color) {
  shadow(g, x, y, w * 0.6, 1.8);
  cel(g, shape([x - w / 2, y], [x - w * 0.12, y - h * 0.5, x, y - h], [x + w * 0.12, y - h * 0.5, x + w / 2, y], [x, y + 1.2, x - w / 2, y]), color, w * 0.14);
  ink(g, shape([x - w * 0.12, y + 0.5], [x, y - h * 0.62], [x + w * 0.14, y + 0.4]), '#3a2020', 0.3);
  line(g, [[x, y - h], [x, y - h - 2]], 0.6);
}
function nugget(g, x, y, r) {
  rock(g, x, y, r, '#8a7468');
  for (let i = 0; i < 3 + r / 2; i++) { const [u, v] = [(hash(i, r) - 0.5) * r * 1.1, hash(r, i) * r * 0.7]; ink(g, shape([x + u - 1, y - v], [x + u, y - v - 1.3], [x + u + 1.1, y - v - 0.2], [x + u + 0.2, y - v + 0.8]), i % 2 ? '#ffe27a' : GOLD, 0.25, '#8a5208'); }
}
function stakes(g, n, front, h = 5) { // a fence around a camp: its back half, then its front half with a gap to the right
  byDepth(n, 0.12, (a) => {
    if ((Math.sin(a) > 0) !== front || (a > 0 && a < 0.5) || a > 6.1) return;
    const [x, y] = [Math.cos(a) * 11.4, Math.sin(a) * 8 + 1.6];
    cel(g, shape([x - 1.1, y], [x - 1.1, y - h], [x, y - h - 1.6], [x + 1.1, y - h], [x + 1.1, y]), WOOD, 0.5, 0.36);
  });
}

function healers(g, x, y, k, cloth = '#f7efdc') { // their banner: a heart of red cloth, sewn on. It hangs down from x, y
  cel(g, shape([x - 3.1 * k, y], [x + 3.1 * k, y], [x + 3 * k, y + 7.8 * k], [x, y + 6.4 * k], [x - 3 * k, y + 7.8 * k]), cloth, 0.6 * k, 0.4);
  line(g, [[x - 3.9 * k, y], [x + 3.9 * k, y]], 1.5 * k); line(g, [[x - 3.9 * k, y], [x + 3.9 * k, y]], 0.7 * k, WOOD);
  const r = 1.85 * k; const m = y + 3.6 * k;
  ink(g, shape([x + 0.1 * k, m + r * 1.1], [x - r * 1.8, m - r * 0.1, x - r * 0.95, m - r], [x - r * 0.3, m - r * 1.15, x - 0.1 * k, m - r * 0.4], [x + r * 0.4, m - r * 1.3, x + r, m - r * 0.8], [x + r * 1.7, m, x + 0.1 * k, m + r * 1.1]), '#c23c46', 0.3);
  for (const [u, v, a] of [[-1.15, -0.5, 0.2], [-0.85, 0.25, -0.75], [-0.3, 0.85, -0.7], [0.4, 0.8, 0.75], [0.95, 0.15, 0.75], [1.15, -0.55, -0.1], [0.55, -0.98, 1.4], [-0.65, -1.02, 1.6]]) line(g, [[x + u * r - Math.cos(a) * 0.55 * k, m + v * r - Math.sin(a) * 0.55 * k], [x + u * r + Math.cos(a) * 0.55 * k, m + v * r + Math.sin(a) * 0.55 * k]], 0.3 * k, '#fff3dc');
}
const star = (g, x, y, r, color) => ink(g, shape(...Array.from({ length: 10 }, (_, i) => { const [a, d] = [(i * Math.PI) / 5 - Math.PI / 2, i % 2 ? r * 0.45 : r]; return [x + Math.cos(a) * d, y + Math.sin(a) * d]; })), color, r * 0.2);
function book(g, x, y, r) { // open, its pages up
  ink(g, shape([x - r, y - r * 0.5], [x, y], [x + r, y - r * 0.5], [x + r, y + r * 0.45], [x, y + r * 0.85], [x - r, y + r * 0.45]), '#8a3a4a', 0.45);
  for (const s of [-1, 1]) ink(g, shape([x, y - 0.1], [x + s * r * 0.4, y - r * 0.6, x + s * r * 0.86, y - r * 0.55], [x + s * r * 0.86, y + r * 0.2], [x + s * r * 0.4, y + r * 0.1, x, y + r * 0.6]), '#fffaf0', 0.3);
}
function mug(g, x, y, k) { // foaming over
  g.lineWidth = 1.9 * k; g.strokeStyle = INK; g.stroke(ellipse(x + 2.9 * k, y - 2.6 * k, 1.5 * k, 1.8 * k)); g.lineWidth = k; g.strokeStyle = '#e8b45a'; g.stroke(ellipse(x + 2.9 * k, y - 2.6 * k, 1.5 * k, 1.8 * k));
  cel(g, rect(x - 2.7 * k, y - 5.6 * k, 5.6 * k, 6 * k, 0.6 * k), '#d8923a', 0.9 * k);
  for (const v of [1.2, 4]) line(g, [[x - 2.6 * k, y - v * k], [x + 2.8 * k, y - v * k]], 0.6 * k, '#6e4212');
  ink(g, shape([x - 3.4 * k, y - 5 * k], [x - 4 * k, y - 7.6 * k, x - 1.8 * k, y - 7.4 * k], [x - 0.4 * k, y - 9.4 * k, x + 1.4 * k, y - 7.6 * k], [x + 4 * k, y - 7.8 * k, x + 3.4 * k, y - 5 * k], [x + 2 * k, y - 4.4 * k], [x + 1.4 * k, y - 3 * k], [x + 0.4 * k, y - 4.6 * k]), '#fffaf0', 0.45);
}
function wisp(g, x, y, k, [color, light, dark] = ['#4fe0c0', '#d6fff2', '#175a5a']) { // a soul like a flame, with a face
  ink(g, shape([x - 2.2 * k, y], [x - 3.2 * k, y - 3.4 * k, x - 0.6 * k, y - 5 * k], [x - 0.4 * k, y - 7 * k, x + 1 * k, y - 8 * k], [x + 1 * k, y - 5.6 * k, x + 2.4 * k, y - 4 * k], [x + 3.4 * k, y - 1.6 * k, x + 2 * k, y], [x, y + 1 * k, x - 2.2 * k, y]), color, 0.45, dark);
  ink(g, shape([x - 1.3 * k, y - 0.2 * k], [x - 1.6 * k, y - 2.6 * k, x + 0.2 * k, y - 4 * k], [x + 1.8 * k, y - 2.4 * k, x + 1.3 * k, y - 0.2 * k]), light, 0);
  for (const s of [-1, 1]) ink(g, ellipse(x + s * 0.65 * k, y - 1.7 * k, 0.35 * k, 0.6 * k), dark, 0);
}
function wyrm(g, x, y, k, color) { // a dragon's neck and head, looking right
  cel(g, shape([x - 5 * k, y + 1 * k], [x - 5.4 * k, y - 6 * k, x - 1 * k, y - 7.4 * k], [x + 1.6 * k, y - 4.4 * k], [x - 1 * k, y - 3 * k, x - 0.4 * k, y + 1.4 * k]), color, 0.9);
  for (const [u, v] of [[-4.6, -3.4], [-3.4, -6.2]]) ink(g, shape([x + u * k, y + v * k], [x + (u - 1.7) * k, y + (v - 1.4) * k], [x + (u + 0.8) * k, y + (v - 1.6) * k]), '#efe2c0', 0.3);
  ink(g, shape([x - 1.6 * k, y - 8.4 * k], [x - 5.4 * k, y - 11.6 * k], [x + 0.8 * k, y - 9.8 * k]), '#efe2c0', 0.4);
  cel(g, shape([x - 2.4 * k, y - 6 * k], [x - 2.2 * k, y - 10 * k, x + 1.6 * k, y - 10 * k], [x + 6.4 * k, y - 8.4 * k], [x + 7 * k, y - 6.4 * k], [x + 5.6 * k, y - 5.4 * k], [x + 1.4 * k, y - 4 * k, x - 2.4 * k, y - 6 * k]), color, 0.9);
  line(g, [[x + 6 * k, y - 6 * k], [x + 2.4 * k, y - 5.8 * k]], 0.5 * k); ink(g, ellipse(x + 1.8 * k, y - 8 * k, 0.9 * k, 0.75 * k), '#ffe27a', 0.35); ink(g, ellipse(x + 2.1 * k, y - 8 * k, 0.3 * k, 0.6 * k), INK, 0); ink(g, ellipse(x + 6 * k, y - 7.6 * k, 0.4 * k), INK, 0);
}
export const BUILDINGS = {
  mine(g, level) { // a timbered mouth in a gold-bearing hill
    yard(g);
    cel(g, shape([-10.6, 4], [-10, -4, -5, -7 - level], [0, -12 - level, 5, -7 - level], [10.4, -4, 10.6, 4], [0, 7, -10.6, 4]), '#94796a', 2.4);
    for (const [x, y] of [[-6.6, -3], [6.4, -4.4], [-2, -8.6], [7.6, 1], [2.6, -9.4]].slice(0, level + 2)) ink(g, shape([x - 1.3, y], [x, y - 1.6], [x + 1.4, y - 0.2], [x + 0.3, y + 1.1]), GOLD, 0.3, '#8a5208');
    ink(g, shape([-4.2, 5.4], [-4, -3.4], [4, -3.4], [4.2, 5.4]), '#26161a', 0.5);
    for (const s of [-1, 1]) cel(g, rect(s * 4.4 - 1, -4, 2, 9.8, 0.3), WOOD, 0.5);
    cel(g, rect(-6.4, -5.8, 12.8, 2.4, 0.4), WOOD, 0.6);
    for (const s of [-1, 1]) line(g, [[s * 1.3, 2], [s * 2.2, 8.6]], 0.6, '#b9bfcc');
    pile(g, 0, 4.4, 2.6);
    cel(g, shape([-3.4, 3.4], [3.4, 3.4], [2.6, 7], [-2.6, 7]), IRON, 0.7);
    if (level > 1) { pile(g, 8.4, 7, 2.6); cel(g, rect(-10.6, 3.4, 4, 3.8, 0.3), WOOD, 0.7); }
    if (level > 2) { flag(g, 0, -11 - level, 6, '#e8452e'); pile(g, -7.6, 8, 2.6); }
  },
  vein(g, level) { // a deep pit with a hoist over it
    yard(g);
    for (const [r, c, y] of [[11, '#a08474', 0], [8.6, '#7d6257', 1], [6, '#513c3a', 2], [3.6, '#1f1216', 3]]) ink(g, ellipse(0, y, r, r * 0.66), c, 0.45);
    for (let i = 0; i < (level === 5 ? 9 : 6); i++) { const [a, d] = [i * 2.4 + 0.5, 6.4 + (i % 3) * 1.6]; const [x, y] = [Math.cos(a) * d, Math.sin(a) * d * 0.62 + 0.6]; glow(g, x, y, 2.6, '255,200,60', 0.5); ink(g, shape([x - 1.5, y + 0.4], [x - 0.2, y - 1.5], [x + 1.5, y - 0.2], [x + 0.3, y + 1.2]), FORM.vein, 0.3, '#8a5208'); }
    for (const s of [-1, 1]) { line(g, [[s * 8, 6], [0, -13]], 2.3); line(g, [[s * 8, 6], [0, -13]], 1.2, WOOD); }
    line(g, [[0, -11], [0, 0]], 0.5);
    cel(g, ellipse(0, -12, 2.8), level === 5 ? GOLD : IRON, 0.8);
    ink(g, ellipse(0, -12, 1), INK, 0);
    cel(g, shape([-2.4, -1], [2.4, -1], [1.8, 2], [-1.8, 2]), DARKWOOD, 0.5);
    pile(g, 0, -0.8, 2);
    if (level === 5) for (const s of [-1, 1]) pile(g, s * 9, 8, 2.8);
  },
  well(g, level) { // souls rise between horns of black stone
    yard(g, '#8f7f92');
    glow(g, 0, -4, 14, '190,90,255', 0.6);
    const horn = (s, x, y, h) => cel(g, shape([s * (x - 2.2), y], [s * (x + 3.4), y - h * 0.5, s * (x - 1.6), y - h], [s * (x + 6), y - h * 0.5, s * (x + 2), y]), '#5a4a70', 0.8);
    for (const s of [-1, 1]) horn(s, 7, -1, level === 5 ? 15 : 12);
    drum(g, 0, 3.4, 7.6, 4.6, '#7d6e92', { stones: 6 });
    ink(g, ellipse(0, -1.2, 5.6, 2.5), '#a24cf0', 0.45);
    ink(g, ellipse(0, -1, 3.4, 1.4), '#f0d4ff', 0);
    for (const [x, y, k] of level === 5 ? [[-3.4, -4, 0.75], [3.2, -6, 0.85], [-0.6, -10.6, 0.75]] : [[-2.4, -4, 0.75], [2.2, -8, 0.7]]) wisp(g, x, y, k, ['#c98af5', '#f6e8ff', '#5a2a8a']);
    for (const s of [-1, 1]) horn(s, 8.4, 7, level === 5 ? 11 : 8);
  },
  treasury(g, level) { // a small bank: columns under a dome
    yard(g, '#d8c39a');
    block(g, 0, 7.4, 20, 2.4, 9, '#cdbfa6');
    cel(g, rect(-8.4, -5, 16.8, 10, 0.3), '#e6d8b8', 1);
    door(g, 0, 5, 4.4, 6.6, '#8a5a1e', GOLD);
    for (const x of [-7.4, -4.2, 4.2, 7.4]) { cel(g, rect(x - 1, -4.6, 2, 9.6, 0.4), '#fff6e0', 0.5, 0.35); }
    cel(g, rect(-9.6, -7.4, 19.2, 3, 0.4), '#cdbfa6', 0.7);
    const dome = ['#d98f3e', '#c9d2e2', GOLD][level - 1];
    cel(g, shape([-7, -7.4], [-7, -15.6 - level * 0.4, 0, -15.8 - level * 0.4], [7, -15.6 - level * 0.4, 7, -7.4]), dome, 2);
    for (const u of [-0.45, 0.05, 0.5]) line(g, [[u * 3, -15], [u * 12, -8]], 0.3, darker(dome, 0.5));
    ink(g, ellipse(0, -17 - level * 0.4, 1.3), GOLD, 0.4);
    for (const x of [-8.6, 8.6, 0].slice(0, level)) pile(g, x, 8, 2.4);
  },
  vault(g, level) { // a chest the size of a house, and it bites
    yard(g, '#b9b0a8');
    const [wood, trim] = level === 5 ? ['#8a3a34', GOLD] : ['#8f5a34', '#aab2c4'];
    cel(g, shape([-10.4, -4], [-11, -12, -7.4, -15.4], [0, -17.6, 7.4, -15.4], [11, -12, 10.4, -4]), wood, 1.8, 0.55); // the lid, thrown back
    for (const u of [-1, 1]) cel(g, shape([u * 5, -4], [u * 5.2, -12, u * 4, -16.4], [u * 6.4, -15.8], [u * 8, -12, u * 7.8, -4]), trim, 0.6, 0.4);
    ink(g, shape([-9.6, 0.6], [-9.8, -4.6], [0, -6.6, 9.8, -4.6], [9.6, 0.6]), '#2a1418', 0.5); // its mouth
    glow(g, 0, -1, 9, '255,200,60', 0.7);
    pile(g, 0, 1.4, 6.4);
    for (const s of [-1, 1]) pile(g, s * 5.8, 1.6, 3.4);
    cel(g, shape([-11, -5.2], [0, -8, 11, -5.2], [10.8, -3], [0, -5.8, -10.8, -3]), trim, 0.5, 0.45);
    for (const x of [-8.6, -5.2, -1.7, 1.7, 5.2, 8.6]) { const y = -3.4 - (1 - (x / 11) ** 2) * 1.2, long = Math.abs(x) > 8 ? 4.6 : Math.abs(x) > 5 ? 3.4 : 2.6; ink(g, shape([x - 1.2, y - 0.5], [x + 1.2, y - 0.5], [x + 0.5, y + long * 0.6, x - Math.sign(x) * 0.3, y + long], [x - 0.9, y + long * 0.5, x - 1.2, y - 0.5]), '#fff6dc', 0.35); }
    cel(g, shape([-10, 0.6], [10, 0.6], [9.2, 9], [-9.2, 9]), wood, 1.6, 0.55);
    for (const v of [3.4, 6.2]) line(g, [[-9.4, v], [9.4, v]], 0.3, darker(wood, 0.6));
    for (const u of [-1, 1]) cel(g, shape([u * 5, 0.6], [u * 7.8, 0.6], [u * 7.2, 9], [u * 4.8, 9]), trim, 0.6, 0.4);
    cel(g, rect(-10.6, -0.2, 21.2, 2, 0.5), trim, 0.5, 0.45);
    cel(g, shape([-2.8, 0.8], [2.8, 0.8], [2.4, 5, 0, 7], [-2.4, 5, -2.8, 0.8]), trim, 0.6, 0.45); // the lock
    ink(g, ellipse(0, 2.9, 0.85), INK, 0); ink(g, shape([-0.45, 3], [0.45, 3], [0.8, 5.2], [-0.8, 5.2]), INK, 0);
    if (level === 5) for (const s of [-1, 1]) pile(g, s * 9.6, 9.8, 2.6);
  },
  bounty(g, level) { // a long hall under a horned skull
    yard(g);
    house(g, 0, 6.6, 20, 7, 8.4, '#d9b98a', level === 5 ? '#d8362e' : '#b0483a');
    door(g, 0, 6.6, 5, 5.2);
    for (const s of [-1, 1]) hole(g, s * 6.8, 4, 2.4, 3);
    skull(g, 0, -4.4, 1.25, level === 5 ? GOLD : '#e2cfa6');
    for (const x of level === 5 ? [-9, 9, 4.4] : [-9, 9]) pile(g, x, 8.6, 2.5);
  },
  forge(g, level) {
    yard(g, '#a08d84');
    for (let i = 0; i < level; i++) chimney(g, -7 + i * 5, -4, 9 + i * 0.6);
    house(g, -1, 5.4, 17, 7, 6.6, '#b3a295', ['#80564a', '#646682', '#54466a'][level - 1]);
    ink(g, shape([-7.4, 5.4], [-7.4, 1], [-4.4, -1.6, -1.4, 1], [-1.4, 5.4]), '#3a1c1a', 0.6); // the mouth of the furnace
    flame(g, -4.4, 5.4, 1.15);
    hole(g, 3.4, 2.4, 2.4, 2.8);
    cel(g, shape([3.6, 7.2], [4.6, 5.8], [4.4, 4.6], [3, 3.2], [11, 3.2], [9, 4.8], [8.6, 5.8], [9.6, 7.2]), IRON, 0.7); // anvil
    for (let i = 0; i < level; i++) { const x = -9.6 + i * 2; line(g, [[x, 9], [x, 7]], 0.8, DARKWOOD); ink(g, shape([x - 0.7, 7.2], [x, 3], [x + 0.7, 7.2]), '#eef2f8', 0.3); }
  },
  guild(g, level) { // three workshops, one cogwheel
    yard(g, '#a08d84');
    const roof = level === 5 ? '#2fa3b4' : '#4a8ea0';
    for (const x of level === 5 ? [-7, 0, 7] : [-6, 6]) chimney(g, x, -6, 8);
    house(g, 0, 0, 19, 5, 6.4, '#cbb79c', roof);
    for (const s of [-1, 1]) { house(g, s * 6.4, 8, 8, 4.6, 4.4, '#dcc9aa', roof, true, 4); door(g, s * 6.4, 8, 2.6, 3.6); }
    spin(8, (a) => { g.save(); g.translate(0, -2); g.rotate(a); ink(g, rect(2.4, -1, 2.4, 2, 0.3), FORM.guild, 0.45); g.restore(); });
    cel(g, ellipse(0, -2, 3.4), FORM.guild, 0.9);
    ink(g, ellipse(0, -2, 1.3), '#2b2226', 0.3);
  },
  war(g, level) { // swords over a bowl of fire
    yard(g, '#8d7a7a');
    drum(g, 0, 5, 9.4, 5, '#6a5662', { stones: 7 });
    ink(g, ellipse(0, 0, 7.4, 3.3), '#ff7a1e', 0.5, '#8a2410');
    for (const [x, k] of [[-4.4, 1.2], [4.4, 1.2], [0, 1.7]]) flame(g, x, 1.4, k);
    for (const a of level === 5 ? [-0.62, 0.62, 0] : [-0.62, 0.62]) {
      g.save();
      g.translate(0, -3);
      g.rotate(a);
      ink(g, shape([-1.6, 6], [-1.6, -11], [0, -14.4], [1.6, -11], [1.6, 6]), '#c3cad8', 0.5);
      g.fillStyle = '#ffffff';
      g.fill(shape([-1.4, 6], [-1.4, -11], [0, -14], [0, 6]));
      cel(g, rect(-4, 5.4, 8, 2, 0.6), level === 5 ? GOLD : FORM.war, 0.5);
      cel(g, rect(-0.9, 7.4, 1.8, 3.8, 0.5), DARKWOOD, 0.4);
      g.restore();
    }
  },
  market(g, level) {
    yard(g, '#d8b780');
    const stalls = [[-5.4, 0, 9.6, '#e0432e'], [5.6, 1, 9.4, '#2f9f93'], [-5.6, 8.6, 9.4, '#e8a02e'], [5.4, 9.4, 9.6, '#4a78d0']].slice(0, level + 1);
    for (const [x, y, w, color] of stalls) awning(g, x, y, w, color);
    pile(g, 0, 7 + level * 0.8, 1.6 + level * 0.4);
  },
  bazaar(g, level) { // one huge round tent, stalls at its feet
    yard(g, '#d8b780');
    const [light, dark] = level === 5 ? [GOLD, '#d8362e'] : ['#fff3dc', '#d8362e'];
    shadow(g, 1, 5, 12, 4.6);
    for (let i = 0; i < 7; i++) { // walls, then the roof
      const [l, r] = [-9 + (i * 18) / 7, -9 + ((i + 1) * 18) / 7];
      const low = (x) => 3 + Math.sqrt(Math.max(0, 1 - (x / 9) ** 2)) * 3;
      ink(g, shape([l, low(l)], [l, low(l) - 7], [r, low(r) - 7], [r, low(r)]), i % 2 ? darker(light, 0.12) : darker(dark, 0.12), 0.35);
      ink(g, shape([l * 1.16, low(l) - 5.6], [l * 0.3, -10], [r * 0.3, -10], [r * 1.16, low(r) - 5.6], [((l + r) / 2) * 1.16, low((l + r) / 2) - 3.6, l * 1.16, low(l) - 5.6]), i % 2 ? light : dark, 0.4);
    }
    ink(g, shape([-1.7, 6.2], [0, -0.4], [1.7, 6.2]), '#4a1c1c', 0.4);
    ink(g, ellipse(0, -10.2, 2.9, 1.3), GOLD, 0.4);
    flag(g, 0, -10.4, 7, level === 5 ? worn('#4a78d0') : '#2f9f93');
    awning(g, -7.8, 10, 6.6, '#2f9f93');
    awning(g, 7.8, 10, 6.6, '#4a78d0');
  },
  trader(g, level) { // a black tent, and souls for sale in jars
    yard(g, '#8f7f92');
    tent(g, 0, 2, 20, 17, '#6a34a8');
    for (const s of [-1, 1]) line(g, [[s * 9, 1.6], [s * 3, -7]], 0.6, GOLD);
    cel(g, rect(-10, 4.4, 20, 4.4, 0.4), '#5a4050', 0.8);
    const jars = level === 5 ? 5 : 3;
    for (let i = 0; i < jars; i++) {
      const x = (i - (jars - 1) / 2) * (level === 5 ? 4 : 6);
      glow(g, x, 2, 4, '201,138,255', 0.9);
      ink(g, rect(x - 1.4, 0.4, 2.8, 4, 1), '#c98aff', 0.4);
      ink(g, rect(x - 0.9, -0.5, 1.8, 1, 0.3), '#c8894a', 0.3);
      ink(g, ellipse(x - 0.5, 1.8, 0.5, 0.8), '#ffffff', 0);
    }
    pile(g, -8, 10, 2.2);
    if (level === 5) pile(g, 8, 10, 2.4);
  },
  mason(g, level) { // cut stone and a crane
    yard(g);
    crane(g, -5, 0, WOOD);
    const color = STONE[level - 1] === WOOD ? '#cbbba4' : STONE[level - 1];
    for (let i = 0; i < 3 + level; i++) block(g, -7.4 + (i % 3) * 5.4 + (i > 2 ? 2.6 : 0), 8 - (i > 2 ? 4.6 : 0), 5, 4, 2, i > 2 ? color : lighter(color, 0.12));
    if (level > 1) { cel(g, rect(7.6, 2, 3.6, 6.4, 0.3), WOOD, 0.7); line(g, [[8.4, 2], [10, -3]], 0.8, DARKWOOD); ink(g, rect(8.2, -4.6, 4, 2.2, 0.4), IRON, 0.35); }
  },
  raiser(g, level) { // a new piece of wall inside its scaffold
    yard(g);
    crane(g, -7, -1, level === 5 ? GOLD : FORM.raiser);
    for (const [row, n] of [[0, 4], [1, 4], [2, 2]]) for (let i = 0; i < n; i++) block(g, -6.6 + i * 4.5 + (row % 2) * 0.8, 6 - row * 3.8, 4.4, 3.8, 1.8, i % 2 ? STONE[1] : lighter(STONE[1], 0.15));
    for (const x of [-9.8, 0.4, 10]) { line(g, [[x, 9], [x, -7]], 1.8); line(g, [[x, 9], [x, -7]], 0.9, level === 5 ? GOLD : WOOD); }
    for (const y of [2.6, -4]) cel(g, rect(-11, y, 22, 1.6, 0.3), WOOD, 0.5);
  },
  thorn(g, level) { // a round bulwark bristling with iron
    yard(g, '#b9a58c');
    const spike = (a, y, r) => { const [x, v] = [Math.cos(a), Math.sin(a) * FLAT]; ink(g, shape([x * r - v * 3 - 1, y + v * r - 1.2], [x * (r + 6), y + v * (r + 6) - 0.4], [x * r + v * 3 + 1, y + v * r + 1.2]), '#e6ebf2', 0.4); };
    for (const a of [-0.5, -1.1, -2, -2.6]) spike(a, 0, 7);
    drum(g, 0, 3.6, 8.2, 9, '#8d879c', { stones: 8, deck: '#6a5a50' });
    for (const y of level === 5 ? [-2.4, 2.4] : [0.4]) for (const a of [0.1, 0.7, 1.25, 1.9, 2.44, 3.04]) spike(a, y, 7.8);
    merlons(g, -5.4, 7.6, 8, level === 5 ? GOLD : '#a29cb2');
    flag(g, 0, -5, 9, '#d8362e');
  },
  infirmary(g, level) { // a long white tent, the healers' banner over the door, beds of straw beside it
    yard(g);
    tent(g, 0, 2.6, 19, 14 + level * 0.6, '#f7f2e6');
    ink(g, shape([-2.2, 4.4], [0, -3.4], [2.2, 4.4]), '#6a4a4a', 0.4);
    healers(g, 0, -8.8 - level * 0.4, 0.96 + level * 0.05);
    for (const x of [-7.4, 7.4, 0].slice(0, level)) { cel(g, rect(x - 3, 6.4, 6, 3.2, 0.8), WOOD, 0.5); ink(g, rect(x - 2.4, 6.2, 4.8, 2.1, 0.7), '#ffffff', 0.3); ink(g, rect(x - 0.6, 6.2, 3, 2.1, 0.5), '#6fc3d8', 0.25); }
  },
  academy(g, level) { // a hall with a straw man to hit and a rack of blades
    yard(g);
    house(g, 0, 2, 15, 7, 6.4, '#e6dcc4', level === 5 ? GOLD : '#3f74d6');
    healers(g, 0, -6.2, 0.92);
    line(g, [[-7.4, 10], [-7.4, 1.6]], 1.7); line(g, [[-7.4, 10], [-7.4, 1.6]], 0.8, WOOD);
    line(g, [[-11, 4.6], [-3.8, 4.6]], 1.7); line(g, [[-11, 4.6], [-3.8, 4.6]], 0.8, WOOD);
    cel(g, ellipse(-7.4, 6, 2.2, 2.6), '#e8c56a', 0.6); cel(g, ellipse(-7.4, 1.6, 1.7), '#e8c56a', 0.5);
    for (let i = 0; i < (level === 5 ? 4 : 3); i++) { const x = 3.4 + i * 2.3; line(g, [[x, 9.4], [x + 0.9, 1.4]], 1.5); line(g, [[x, 9.4], [x + 0.9, 1.4]], 0.7, '#eef2f8'); }
    cel(g, rect(2, 6.4, level === 5 ? 9.6 : 7.4, 1.7, 0.4), WOOD, 0.5);
  },
  sanctum(g, level) { // pillars around a basin of light, a crystal like the core's over it
    yard(g, '#cfc4d6');
    drum(g, 0, 5, 10.4, 2.4, '#d9d2de', { stones: 0 });
    glow(g, 0, -3, 14, '200,140,255', level === 5 ? 0.9 : 0.6);
    for (const s of [-1, 1]) block(g, s * 6.4, 0.6, 2.6, 10, 1.4, '#f3eef4');
    ink(g, ellipse(0, 2.4, 5.4, 2.6), '#c98aff', 0.45); ink(g, ellipse(-0.6, 2, 3, 1.2), '#f1dcff', 0);
    for (const s of [-1, 1]) block(g, s * 8.2, 6.6, 2.8, 11, 1.6, '#f7f3f8');
    cel(g, shape([-11, -8.4], [0, -15.6], [11, -8.4], [11, -6.4], [-11, -6.4]), level === 5 ? GOLD : '#8f79b8', 1);
    crystal(g, 0, -0.6, 3.6, 7.4, '#b566fa');
    healers(g, 0, -12.4, 0.86);
  },
  bets(g, level) { // a ram's skull as big as a house, the dice roll out of its mouth
    yard(g, '#a8906a');
    const gold = level === 5;
    for (const s of [-1, 1]) { // horns that curl round and forward
      cel(g, shape([s * 4.6, -15.6], [s * 14.6, -20.6, s * 14.8, -9], [s * 14, -2.4, s * 8.4, -3.2], [s * 11.6, -5.8, s * 10.6, -9.4], [s * 9.4, -13, s * 5.6, -10]), gold ? GOLD : '#a5785a', 1, 0.55);
      for (const [a, b] of [[[8.2, -16.9], [8, -11.9]], [[11.8, -15.6], [9.8, -11.2]], [[14, -11.6], [10.6, -9.2]], [[13.4, -6.4], [10.8, -7]]]) line(g, [[s * a[0], a[1]], [s * b[0], b[1]]], 0.4, gold ? '#8a5208' : '#5a3520');
    }
    cel(g, shape([-7, 2], [-7.6, 8.4, -3, 9], [3, 9], [7.6, 8.4, 7, 2]), '#d9c7a0', 1, 0.5); // the jaw on the ground
    ink(g, shape([-5.8, -1], [5.8, -1], [5.6, 6], [3, 7.4, 0, 7.4], [-3, 7.4, -5.6, 6]), '#3a1418', 0.45);
    cel(g, shape([-7.8, -7], [-8.4, -17, 0, -17.2], [8.4, -17, 7.8, -7], [6, -3.8], [6.2, 0.4], [-6.2, 0.4], [-6, -3.8]), '#f3e3bd', 1.5, 0.55);
    for (const s of [-1, 1]) { ink(g, shape([s * 1.5, -6.4], [s * 2.2, -10.4], [s * 6.4, -9.6], [s * 5.8, -5.6]), INK, 0); glow(g, s * 3.9, -7.9, 2.6, '255,170,50', 0.9); ink(g, ellipse(s * 3.8, -7.9, 1.05), '#ffd35a', 0); }
    ink(g, shape([-1, -2.6], [0, -5], [1, -2.6]), INK, 0);
    for (const x of [-4.8, -2.9, 2.9, 4.8]) ink(g, shape([x - 0.95, 0], [x + 0.95, 0], [x + 0.2, Math.abs(x) > 4 ? 3.2 : 2.2]), '#fff6dc', 0.3);
    const die = (x, y, s, color, dots) => {
      cel(g, rect(x - s / 2, y - s, s, s, 0.9), color, 0.8);
      ink(g, shape([x - s / 2 + 0.3, y - s], [x - s * 0.22, y - s * 1.36], [x + s * 0.68, y - s * 1.36], [x + s / 2 - 0.3, y - s]), lighter(color, 0.6), 0.4);
      ink(g, shape([x + s / 2, y - s + 0.2], [x + s * 0.7, y - s * 1.34], [x + s * 0.7, y - s * 0.4], [x + s / 2, y - 0.3]), darker(color, 0.2), 0.4);
      for (const [u, v] of dots) ink(g, ellipse(x + u * s * 0.27, y - s / 2 + v * s * 0.27, s * 0.1), color === '#9a4438' ? '#ffd98a' : '#4a2418', 0);
    };
    for (const [x, y, s, turn, color, dots] of [[-0.4, 5.6, 4.4, 0.2, '#9a4438', [[-1, -1], [1, 1]]], [-5, 10.4, 5.4, -0.22, '#eadbb8', [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]]], [4.4, 11, 5, 0.3, '#9a4438', [[-1, -1], [0, 0], [1, 1]]]]) { g.save(); g.translate(x, y); g.rotate(turn); die(0, 0, s, color, dots); g.restore(); }
    if (gold) for (const x of [-10.4, 10.4]) pile(g, x, 8.4, 2.4);
  },
  runes(g, level) { // standing stones with burning signs around an anvil
    yard(g, '#7d7f96');
    const blue = level === 5 ? '#8ff4ff' : '#5fc8ff';
    glow(g, 0, -2, 14, '95,200,255', level === 5 ? 0.85 : 0.55);
    const stone = (x, y, h, sign) => {
      cel(g, shape([x - 2.6, y], [x - 2.4, y - h * 0.8], [x - 0.4, y - h], [x + 2.2, y - h * 0.84], [x + 2.7, y]), '#6f7390', 0.8);
      for (const [w, c] of [[1.4, '#1d3f66'], [0.7, blue]]) for (const cut of sign) line(g, cut.map(([u, v]) => [x + u, y - h * 0.5 + v]), w, c);
    };
    // the signs are made up, on purpose: a flame, the marks of a claw, an eye
    stone(0, -4, 15, [[[-0.5, 2.6], [-1.5, 1], [-1, -0.8], [-0.5, 0], [0.3, -3], [0.7, -0.8], [1.5, 0.6], [0.6, 2.6], [-0.5, 2.6]]]);
    stone(-7.6, 0, 12.6, [[[-0.3, -2.7], [-1.2, -1], [-1.8, 1.3]], [[0.9, -2.5], [0, 0], [-0.9, 2.7]], [[1.8, -0.8], [1.2, 0.8], [0.4, 2.4]]]);
    stone(7.6, 0, 12.6, [[[-1.9, 0.2], [-0.2, -1.5], [1.8, -0.2], [0, 1.5], [-1.9, 0.2]], [[0, -0.4], [-0.1, 0.4]]]);
    cel(g, rect(-2.6, 4.6, 5.2, 4.4, 0.4), DARKWOOD, 0.7);
    cel(g, shape([-3.4, 4.8], [-2.4, 3], [-7.6, 0.6], [6, 0.6], [4.6, 2.8], [2.6, 3.2], [3.4, 4.8]), level === 5 ? GOLD : '#aab2c4', 0.8);
    line(g, [[-2.4, 1.8], [-0.6, 1.8], [0.4, 2.8], [2, 1.6]], 0.7, blue);
    if (level === 5) for (const s of [-1, 1]) crystal(g, s * 9, 8.6, 3, 6, '#5fc8ff', s * 0.2);
  },
  school(g, level) { // a crooked tower under a wizard's roof, an open book over the door
    yard(g, '#a9a0b8');
    const h = 8 + level * 1.6;
    if (level > 1) { drum(g, 6.8, 5, 3.6, 6.4 + level, '#cfc4dc', { stones: 3 }); cone(g, 6.8, -1.2 - level, 4.6, 6.4, '#3f6fd0'); hole(g, 6.8, 2.4, 1.6, 2.4, '#ffe27a'); }
    drum(g, -1.6, 6, 6.2, h, '#e4dcea', { top: 5.4, stones: 6 });
    cel(g, shape([-9.2, 6.6 - h], [-4.6, -3.4 - h], [-0.4, -13.4 - h], [3.8, -11 - h, 3.2, -9.4 - h], [1, -10 - h, 1.6, -5 - h], [6.2, 6.6 - h], [-1.4, 10 - h, -9.2, 6.6 - h]), '#4b7fe0', 1.7);
    for (const [x, y, r] of [[-3.2, 1.6, 1.5], [1.8, 3, 1.1], [-0.4, -4.4, 1]]) star(g, x, y - h, r, GOLD);
    door(g, -1.6, 8.4, 3.8, 5.4, '#5a3f8e');
    book(g, -1.6, 1.4, 3.4);
    if (level > 2) for (const [x, y] of [[-10, -6], [9.6, -12]]) { glow(g, x, y, 3.6, '150,120,255', 0.9); ink(g, ellipse(x, y, 1.4), '#c9b0ff', 0.4); }
  },
  frugal(g, level) { // a round library with a dome of glass, a huge hourglass before it
    yard(g, '#a9a0b8');
    drum(g, 0, 3, 9.6, 8.4, '#e8dfc8', { stones: 0 });
    for (let i = 0; i < 6; i++) { const u = -0.83 + i * 0.333; line(g, [[u * 9.6, -4.6 + Math.sqrt(1 - u * u) * 4], [u * 9.6, 2.8 + Math.sqrt(1 - u * u) * 4]], 1.9); line(g, [[u * 9.6, -4.6 + Math.sqrt(1 - u * u) * 4], [u * 9.6, 2.8 + Math.sqrt(1 - u * u) * 4]], 1, '#fffaf0'); }
    cel(g, shape([-9.8, -5.4], [-9.4, -16, 0, -16.6], [9.4, -16, 9.8, -5.4], [0, -1, -9.8, -5.4]), level === 5 ? GOLD : '#4fa8c8', 2);
    for (const u of [-0.5, 0, 0.5]) line(g, [[0, -16], [u * 12, -8], [u * 14, -4]], 0.4, '#1f4a66');
    star(g, 0, -18, 2, '#fff3c0');
    const [x, y] = [0, 9.6];
    for (const v of [0, -11]) cel(g, rect(x - 4, y + v - 1.4, 8, 1.8, 0.5), level === 5 ? GOLD : WOOD, 0.5);
    ink(g, shape([x - 3, y - 11], [x + 3, y - 11], [x + 2.8, y - 7.4, x + 0.6, y - 6.2], [x + 2.8, y - 5, x + 3, y - 1.4], [x - 3, y - 1.4], [x - 2.8, y - 5, x - 0.6, y - 6.2], [x - 2.8, y - 7.4, x - 3, y - 11]), '#d9f4ff', 0.5);
    ink(g, shape([x - 2.3, y - 1.8], [x, y - 4.6], [x + 2.3, y - 1.8]), '#6fb4ff', 0); ink(g, shape([x - 2, y - 9.2], [x + 2, y - 9.2], [x, y - 6.8]), '#6fb4ff', 0);
  },
  echo(g, level) { // the same tower twice, and a spark that jumps between them
    yard(g, '#9a90b0');
    glow(g, 0, -11, 12, '180,130,255', level === 5 ? 0.9 : 0.6);
    for (const [x, y, k, roof] of [[5.8, 0, 0.92, '#9a6ae0'], [-5.4, 6, 1.08, '#6a3fc0']]) {
      drum(g, x, y, 4 * k, 13 * k, '#dcd2ea', { stones: 4 });
      cel(g, shape([x - 4.8 * k, y - 12.4 * k], [x + 1.6 * k, y - 21 * k], [x + 4.8 * k, y - 12.4 * k], [x, y - 9.6 * k, x - 4.8 * k, y - 12.4 * k]), roof, 1.2);
      ink(g, ellipse(x + 1.6 * k, y - 21 * k, 1.4 * k), level === 5 ? GOLD : '#e9d4ff', 0.4);
      hole(g, x, y - 5 * k, 1.8 * k, 3 * k, '#ffe27a');
    }
    const spark = [[-3.6, -17], [-1.6, -13.4], [0.6, -17.4], [2.6, -14.6], [6.6, -18.6]];
    line(g, spark, 2, '#4a2a8a'); line(g, spark, 1, '#ffffff');
    if (level === 5) { const low = [[-1.8, -6], [0.4, -3.6], [1.6, -6.4], [3, -5]]; line(g, low, 1.8, '#4a2a8a'); line(g, low, 0.8, '#ffffff'); }
  },
  lookout(g, level) { // a tall crow's nest on crossed poles, with a ladder
    yard(g);
    const top = -10 - level * 1.6;
    for (const s of [-1, 1]) { line(g, [[s * 7, -1.4], [s * 3.4, top]], 2); line(g, [[s * 7, -1.4], [s * 3.4, top]], 1, DARKWOOD); }
    for (const s of [-1, 1]) { line(g, [[s * 8, 8], [s * 4.2, top + 2]], 2.4); line(g, [[s * 8, 8], [s * 4.2, top + 2]], 1.3, WOOD); }
    for (const [y0, y1] of [[6, 0], [0, -6]]) for (const s of [-1, 1]) { const w = (y) => 4.4 + ((y + 10) / 18) * 3.6; const p = [[-s * w(y0), y0], [s * w(y1), y1]]; line(g, p, 1.5); line(g, p, 0.7, WOOD); }
    for (const x of [-1.2, 1.2]) line(g, [[x, 9], [x, top]], 0.7, '#4a2a1a');
    for (let y = 8; y > top + 1; y -= 2) line(g, [[-1.2, y], [1.2, y]], 0.7, '#e0b070');
    cel(g, shape([-7, top - 2], [7, top - 2], [6, top + 3], [-6, top + 3]), WOOD, 1);
    line(g, [[-6.6, top + 0.4], [6.6, top + 0.4]], 0.4, DARKWOOD);
    for (const s of [-1, 1]) { line(g, [[s * 5, top - 2], [s * 4.4, top - 7]], 1.3); line(g, [[s * 5, top - 2], [s * 4.4, top - 7]], 0.6, WOOD); }
    cone(g, 0, top - 6.4, 7.4, 5.4, ['#b8783e', '#4b8cf2', '#e0432e'][level - 1]);
    if (level > 1) flag(g, 0, top - 11.4, 5, '#ffc233');
    if (level > 2) { glow(g, 0, top - 3.6, 5, '255,190,80', 0.9); ink(g, ellipse(0, top - 3.6, 1.5), '#ffe27a', 0.4); }
  },
  eagle(g, level) { // a pillar of rock with a nest on it, and a stone eagle that spreads its wings
    yard(g);
    cel(g, shape([-6, 7.6], [-4.4, -1], [-5.4, -7], [5, -7.6], [4, 0], [6.4, 7.2], [0, 9.6, -6, 7.6]), '#9c96a4', 1.6);
    line(g, [[-2, 6], [-1, 1], [-2.4, -4]], 0.5, '#5a5468'); line(g, [[2.6, 5], [2, -2]], 0.5, '#5a5468');
    cel(g, shape([-8.4, -6.6], [-7.4, -10.4], [7.4, -10.4], [8.4, -6.6], [0, -2.6, -8.4, -6.6]), '#8a5a34', 1);
    for (let i = 0; i < 9; i++) line(g, [[-7.6 + i * 1.8, -10], [-6 + i * 1.6, -5.8]], 0.6, i % 2 ? '#c99a5a' : '#5a3520');
    const c = level === 5 ? GOLD : '#b9b4c8';
    for (const s of [-1, 1]) cel(g, shape([s * 1.4, -12], [s * 5, -20, s * 12.6, -20], [s * 10.6, -17], [s * 11.8, -16], [s * 9.4, -14], [s * 10, -12.6], [s * 6.6, -11.4], [s * 1.6, -9]), c, 1);
    cel(g, shape([-2.6, -9], [-2.8, -16], [0, -18.6], [2.8, -16], [2.6, -9], [0, -7.4]), c, 0.9);
    for (const s of [-1, 1]) for (const [u, v] of [[4.6, -16.4], [7, -16.6], [9.2, -17]]) line(g, [[s * u, v], [s * (u + 0.7), v + 2.6]], 0.45, darker(c, 0.5));
    cel(g, shape([-3, -15.4], [-3.4, -17.6], [-2.6, -20.6, 0.4, -20.8], [3.4, -20.4], [6.6, -19.4, 6.4, -15.6], [4.6, -16.8], [2.6, -16.6], [2, -14.6], [0.6, -15.4], [-0.6, -14], [-1.6, -15.4]), lighter(c, 0.3), 0.7);
    ink(g, shape([3, -20.4], [6.8, -19.6, 6.4, -15.4], [4.8, -16.9], [2.8, -17.4]), darker(c, 0.42), 0.4);
    line(g, [[-0.4, -19.6], [2.8, -18.9]], 0.7); ink(g, ellipse(1.4, -18.4, 0.7, 0.6), level === 5 ? '#ff5a2e' : '#8ff4ff', 0.25);
  },
  marker(g, level) { // a stone tower that carries a giant spyglass
    yard(g);
    drum(g, 0, 6.4, 6.6, 12, '#b9b4c0', { stones: 7 });
    merlons(g, -5.4, 6.6, 8, '#a29cb2');
    door(g, 0, 10.6, 3.2, 4.4);
    line(g, [[0, -5], [0, -9]], 2.6); line(g, [[0, -5], [0, -9]], 1.4, IRON);
    g.save(); g.translate(0, -10.6); g.rotate(-0.42);
    cel(g, rect(-10, -2, 7, 4, 0.6), DARKWOOD, 0.8); cel(g, rect(-4, -2.8, 7.6, 5.6, 0.6), level === 5 ? GOLD : '#d08a3c', 1); cel(g, shape([3, -3.4], [10, -4.6], [10, 4.6], [3, 3.4]), level === 5 ? GOLD : '#d08a3c', 1.1);
    ink(g, ellipse(10, 0, 1.9, 4.6), '#8fe0ff', 0.6); ink(g, ellipse(9.7, -1.4, 0.7, 1.5), '#ffffff', 0);
    g.restore();
    const [x, y] = [-7.8, 4.4]; // a target on a pole
    line(g, [[x, 10], [x, y]], 1.4, DARKWOOD);
    for (const [r, c] of [[3.6, '#ffffff'], [2.4, '#e0332e'], [1.1, '#ffffff']]) ink(g, ellipse(x, y, r), c, r > 3 ? 0.5 : 0);
  },
  alarm(g, level) { // a bell as large as a house in a frame of beams
    yard(g);
    const metal = level === 5 ? GOLD : '#d98a3a';
    for (const s of [-1, 1]) { cel(g, shape([s * 11, 8], [s * 7.6, 8], [s * 5.6, -14], [s * 8.4, -14]), WOOD, 0.9); line(g, [[s * 9.4, 2], [s * 6.4, -3]], 0.5, DARKWOOD); }
    cel(g, rect(-10.4, -17, 20.8, 3.8, 0.6), DARKWOOD, 0.9);
    cone(g, 0, -17, 10.6, 4.4, '#c8352c');
    cel(g, shape([-2.2, -13], [2.2, -13], [4.6, -8, 4.8, -2], [5.4, 1.4, 8, 3.6], [0, 6.6, -8, 3.6], [-5.4, 1.4, -4.8, -2], [-4.6, -8, -2.2, -13]), metal, 1.8);
    line(g, [[-6, 1.6], [0, 3.2], [6, 1.6]], 0.7, darker(metal, 0.5)); line(g, [[-4.4, -6], [0, -5], [4.4, -6]], 0.6, darker(metal, 0.5));
    ink(g, ellipse(0, 5.2, 2.1), IRON, 0.5);
    line(g, [[0, 7], [0, 10.4]], 0.9, '#e8d4a0');
    if (level === 5) for (const s of [-1, 1]) line(g, [[s * 9.6, -4], [s * 12, -6]], 0.9, '#fff0a0');
  },
  trapper(g, level) { // a low shed with iron jaws on its roof
    yard(g);
    house(g, -1.4, 4, 15, 6, 5, '#c9a678', ['#7d5a44', '#5f7a52', '#6a4a86'][level - 1]);
    hole(g, 2.4, 2, 2.4, 2.6);
    door(g, -4.6, 4, 3.4, 4.6);
    const [x, y, r] = [0, -5.4 - level * 0.4, 5 + level * 0.5]; // the jaws, open
    for (const back of [true, false]) { // two half rings with teeth, the far one and the near one
      const arc = (k, a) => [x + Math.cos(a) * r * k * 1.35, y + (back ? -1 : 1) * Math.sin(a) * r * k * 0.5 + (back ? -0.4 : 0.4)];
      const around = Array.from({ length: 9 }, (_, i) => (i / 8) * Math.PI);
      for (const a of around.slice(1, 8)) { const [tx, ty] = arc(0.94, a); ink(g, shape([tx - 1.1, ty], [tx, ty - 3.4], [tx + 1.1, ty]), '#eef2f8', 0.4); }
      cel(g, shape(...around.map((a) => arc(1.12, a)), ...around.toReversed().map((a) => arc(0.8, a))), '#8d97ab', 0.4);
    }
    ink(g, ellipse(x, y, 2, 1.1), level > 2 ? GOLD : '#c8453a', 0.45);
    block(g, 8.4, 8, 4.6, 4, 2, WOOD);
    if (level > 1) block(g, 8.8, 3.4, 3.8, 3.4, 1.8, '#c98a4a');
    for (let i = 0; i < level + 1; i++) ink(g, shape([-10 + i * 2.6, 9.6], [-8.9 + i * 2.6, 5.6], [-7.8 + i * 2.6, 9.6]), '#e6ebf2', 0.4);
  },
  crew(g, level) { // a cart heaped with what lay in the pits, spades stuck into it
    yard(g);
    for (const [x, tilt] of level === 5 ? [[-7.4, -2.4], [7.6, 2.6], [1.4, 0.8]] : [[-7.4, -2.4], [7.6, 2.6]]) { line(g, [[x * 0.5, -3], [x + tilt, -15]], 1.7); line(g, [[x * 0.5, -3], [x + tilt, -15]], 0.8, WOOD); line(g, [[x + tilt - 1.8, -15.2], [x + tilt + 1.8, -14.8]], 1.7); line(g, [[x + tilt - 1.8, -15.2], [x + tilt + 1.8, -14.8]], 0.8, '#dfe5ee'); }
    cel(g, shape([-9, -1], [-8, -6, -4, -6.4], [-2, -10.6, 2.6, -9.4], [6, -9, 6.4, -5.6], [9.4, -5, 9.4, -1]), '#b3362e', 1.4); // what is left of devils
    for (const [x, y, h, lean] of [[-6.6, -4.4, 4.6, -1.8], [1.4, -8, 4.8, 1.6], [6.6, -5, 4, 2]]) ink(g, shape([x - 1.2, y], [x - 0.6, y - h * 0.7, x + lean, y - h], [x + 1.2 + lean * 0.3, y - h * 0.5, x + 1.2, y]), CREAM, 0.4);
    skull(g, -1.6, -4.6, 0.72, level === 5 ? GOLD : '#cfc4a6');
    cel(g, shape([-10.6, -2], [10.6, -2], [8.8, 5.4], [-8.8, 5.4]), WOOD, 1.2);
    line(g, [[-10, 0.6], [10, 0.6]], 0.5, DARKWOOD); line(g, [[-9.4, 3], [9.4, 3]], 0.5, DARKWOOD);
    for (const x of [-9.4, 9.4]) line(g, [[x, -1.8], [x * 0.86, 5.2]], 1.5, level === 5 ? GOLD : IRON);
    for (const x of [-5.6, 5.6]) { cel(g, ellipse(x, 6.4, 3.6), DARKWOOD, 0.8, 0.5); ink(g, ellipse(x, 6.4, 2.2), WOOD, 0.35); spin(5, (a) => line(g, [[x, 6.4], [x + Math.cos(a) * 2.8, 6.4 + Math.sin(a) * 2.8]], 0.6, DARKWOOD)); ink(g, ellipse(x, 6.4, 0.9), level === 5 ? GOLD : IRON, 0.3); }
  },
  powder(g, level) { // kegs in a heap, a fuse already lit
    yard(g, '#a8907a');
    const keg = (x, y, k = 1) => { cel(g, shape([x - 3 * k, y], [x - 3.9 * k, y - 3.4 * k, x - 3 * k, y - 6.8 * k], [x + 3 * k, y - 6.8 * k], [x + 3.9 * k, y - 3.4 * k, x + 3 * k, y], [x, y + 1.4 * k, x - 3 * k, y]), level === 5 ? '#8a4a2a' : WOOD, 1); ink(g, ellipse(x, y - 6.8 * k, 3 * k, 1.3 * k), '#c98f58', 0.4); for (const v of [1.6, 5.2]) line(g, [[x - 3.4 * k, y - v * k], [x, y - v * k + 1.1 * k], [x + 3.4 * k, y - v * k]], 0.9, level === 5 ? GOLD : IRON); };
    if (level === 5) { keg(-8, 1.6, 0.9); keg(8, 1.6, 0.9); }
    keg(-3.8, 0.6); keg(3.8, 0.6);
    keg(0, -5.4, 1.05);
    keg(-6.6, 8); keg(6.6, 8); keg(0, 9.4, 1.15);
    deathHead(g, 0, 5.4, 1.9, '#ffb43a');
    const fuse = [[0, -12.6], [1.4, -16.6], [5, -16.4], [6.4, -19.4]];
    line(g, fuse, 1.4); line(g, fuse, 0.7, '#e8d4a0');
    flame(g, 6.4, -18.4, 0.95);
  },
  siege(g, level) { // a catapult in the yard, stone balls in heaps
    yard(g);
    for (const s of [-1, 1]) cel(g, rect(-9, 2 + s * 2.8 - 1, 17, 2.4, 0.5), s < 0 ? DARKWOOD : WOOD, 0.6);
    for (const x of [-6.6, 5.6]) { cel(g, ellipse(x, 6.6, 3), '#8a5a34', 0.7); ink(g, ellipse(x, 6.6, 1), IRON, 0.35); }
    line(g, [[-2.4, 4], [1, -7.4]], 2.4); line(g, [[-2.4, 4], [1, -7.4]], 1.3, WOOD); line(g, [[4.6, 4], [1, -7.4]], 2.4); line(g, [[4.6, 4], [1, -7.4]], 1.3, WOOD);
    line(g, [[6, 3], [-7.6, -11.6]], 3); line(g, [[6, 3], [-7.6, -11.6]], 1.8, ['#c08a50', '#e0893a', GOLD][level - 1]);
    cel(g, shape([-11.4, -12.6], [-5, -14.4], [-5.4, -10, -8.6, -9.6], [-11, -9.6, -11.4, -12.6]), IRON, 0.7);
    rock(g, -8.4, -11.4, 2.6 + level * 0.3, '#a5a0ac');
    ink(g, ellipse(1, -7.4, 1.4), IRON, 0.45);
    for (const [x, y] of [[9.4, 9.6], [-10, 10], [8.8, -2], [6.4, 10.2]].slice(0, level + 1)) rock(g, x, y, 2.3, '#a5a0ac');
  },
  battery(g, level) { // three fat mortars that look up
    yard(g, '#a8988c');
    const mortar = (x, y, k) => {
      cel(g, rect(x - 4 * k, y - 2.4 * k, 8 * k, 3.4 * k, 0.6), WOOD, 0.7);
      cel(g, shape([x - 3.4 * k, y - 2 * k], [x - 3.9 * k, y - 8 * k, x - 2.6 * k, y - 10.4 * k], [x + 2.6 * k, y - 10.4 * k], [x + 3.9 * k, y - 8 * k, x + 3.4 * k, y - 2 * k]), '#5f667a', 1.3);
      ink(g, ellipse(x, y - 10.4 * k, 3.3 * k, 1.6 * k), level === 5 ? GOLD : '#8d97a8', 0.45); ink(g, ellipse(x, y - 10.4 * k, 2.1 * k, 0.95 * k), '#1f1418', 0);
      line(g, [[x - 3.6 * k, y - 5.4 * k], [x, y - 4.4 * k], [x + 3.6 * k, y - 5.4 * k]], 0.8, level === 5 ? GOLD : '#d8a24a');
    };
    mortar(0, -3, 1.05); mortar(-6.2, 5.6, 1.05); mortar(6.2, 5.6, 1.05);
    for (const [x, y] of level === 5 ? [[0, 10], [-2.6, 10.6], [2.6, 10.6], [0, 7.6]] : [[-1.4, 10.4], [1.6, 10.4]]) ink(g, ellipse(x, y, 1.5), '#3a3f50', 0.45);
    if (level === 5) { glow(g, 0, -15.6, 6, '255,150,60', 0.8); flame(g, 0, -13.6, 0.8); }
  },
  thunderer(g, level) { // a ball of iron on a cradle, cracked by the light inside it
    yard(g, '#8c92a8');
    glow(g, 0, -5, 15, '255,220,90', level === 5 ? 0.8 : 0.5);
    for (const s of [-1, 1]) cel(g, shape([s * 10.6, 8], [s * 5, 8], [s * 2, 1], [s * 8.4, -4]), WOOD, 0.9);
    cel(g, ellipse(0, -4.4, 8.8), '#5f667e', 2.4);
    for (const [x, y] of [[-3.6, -8], [3.4, -9], [5.6, -3], [-6, -2], [0.6, 1.4]]) ink(g, ellipse(x, y, 0.9), '#aab2c4', 0.3);
    const light = level === 5 ? '#fff3a0' : '#ffd34a';
    const gap = shape([1.6, -13.4], [2, -10.6], [-0.2, -9.6], [0.6, -7.6], [-3, -6.4], [-7.4, -6.8], [-3, -5], [-1.8, -5.4], [-2.6, -2.2], [-1, -4.6], [1.6, -5.2], [2.4, -2.4], [1.8, 1.8], [3.8, -2], [3.4, -5.6], [5.4, -5], [8, -2.6], [6.4, -6.4], [4.4, -7.8], [6.4, -10.6]); // wide where the shell broke off, then it runs out in splinters
    ink(g, gap, light, 0.6);
    g.save(); g.clip(gap); g.fillStyle = '#ffffff'; g.fill(shape([2.8, -13], [2.8, -10], [1.4, -7.6], [2.8, -6.2], [3.6, -8], [5.2, -10.6])); g.restore();
    if (level === 5) for (const split of [[[-4.6, -10.6], [-2.8, -9], [-3.2, -7.4]], [[-6.6, -1.4], [-4.8, -1.8], [-4, -0.2], [-4.6, 1.6]]]) { line(g, split, 1.5); line(g, split, 0.7, light); }
    for (const [x, y, k, a] of [[7.6, -15, 1.3, 0.4], [2.6, -17.4, 1, -0.3], ...(level === 5 ? [[-3.6, -16.4, 1.1, 0.8], [11.4, -10.6, 0.9, 1.2]] : [])]) { g.save(); g.translate(x, y); g.rotate(a); cel(g, shape([-1.7 * k, 0.8 * k], [-0.8 * k, -1.4 * k], [1.6 * k, -0.9 * k], [1.2 * k, 1.3 * k]), '#5f667e', 0.6, 0.45); g.restore(); }
    cel(g, rect(-9.6, 7, 19.2, 2.6, 0.5), DARKWOOD, 0.6);
  },
  temple(g, level) { // steps up to a flame of souls
    yard(g, '#7f8f9c');
    const c = ['#a9a4b4', '#9fb0b8', '#bfd0cc'][level - 1];
    for (let i = 0; i < 3; i++) block(g, 0, 7.6 - i * 4.6, 20 - i * 5.4, 4.6, 3, i % 2 ? darker(c, 0.1) : c, 1);
    cel(g, shape([-2.4, 7.8], [-1.6, -6], [1.6, -6], [2.4, 7.8]), lighter(c, 0.35), 0.4); for (let y = 6.4; y > -5; y -= 2) line(g, [[-2 + (6.4 - y) * 0.04, y], [2 - (6.4 - y) * 0.04, y]], 0.35, darker(c, 0.5));
    glow(g, 0, -10, 9, '95,240,210', 0.9);
    cel(g, shape([-3.4, -8.6], [3.4, -8.6], [2, -5.6], [-2, -5.6]), '#4a5a68', 0.6);
    wisp(g, 0, -8.6, 1 + level * 0.18);
    for (const s of level > 1 ? [-1, 1] : []) { block(g, s * 8, -1, 2.4, level > 2 ? 9 : 6, 1.2, c); wisp(g, s * 8, level > 2 ? -11 : -8, 0.55); }
  },
  altar(g, level) { // two great hands of stone hold up the souls
    yard(g, '#7f8f9c');
    glow(g, 0, -10, 15, '95,240,210', level === 5 ? 0.95 : 0.65);
    drum(g, 0, 6, 9.6, 3.4, '#8a94a2', { stones: 6 });
    const stone = level === 5 ? '#e6d9a8' : '#b4bcc6';
    for (const s of [-1, 1]) {
      cel(g, shape([s * 1, 5], [s * 6.4, 5], [s * 9.6, -1, s * 9.4, -7], [s * 6.8, -7.6], [s * 6, -3, s * 1, -1.6]), stone, 1.2);
      for (const [x, y, h] of [[9, -5.6, 7], [7, -4.6, 8.4], [4.8, -3.4, 7]]) cel(g, shape([s * (x - 1.2), y], [s * (x - 1.4), y - h, s * x, y - h], [s * (x + 1.3), y - h, s * (x + 1.1), y]), stone, 0.7);
      cel(g, shape([s * 2, -1.6], [s * 1.6, -6, s * 3.2, -6.4], [s * 4.6, -5, s * 4.4, -1.6]), stone, 0.6);
    }
    wisp(g, 0, -3, 2.1);
    for (const [x, y, k] of level === 5 ? [[-5.6, -16, 0.8], [5.6, -17, 0.8], [0, -19.6, 0.7]] : [[-4.6, -15.6, 0.6], [5, -16.6, 0.6]]) wisp(g, x, y, k);
  },
  spring(g, level) { // a skull that pours souls into a basin
    yard(g, '#7f8f9c');
    glow(g, 0, -2, 14, '90,150,255', level === 5 ? 0.85 : 0.6);
    cel(g, shape([-9, 0], [-8, -12, -3, -14], [3, -15.6, 8, -11], [10, -4, 9, 0]), '#8d95a8', 1.6);
    skull(g, 0, -7.6, 1.35, level === 5 ? GOLD : '#cfc4a6');
    drum(g, 0, 6.6, 10, 4, '#a4adc0', { stones: 7, deck: false });
    ink(g, ellipse(0, 2.6, 8.6, 3.6), '#3f7fe0', 0.45); ink(g, ellipse(0, 2.2, 5, 1.8), '#9fd8ff', 0);
    ink(g, shape([-2, -3.4], [2, -3.4], [2.6, 0, 3, 3], [0, 4, -3, 3], [-2.6, 0, -2, -3.4]), '#8fd0ff', 0.4, '#2a4f9a'); line(g, [[-0.6, -3], [-0.8, 2.4]], 0.7, '#ffffff');
    for (const s of level === 5 ? [-1, 1] : []) { ink(g, shape([s * 9, 7], [s * 6.4, 2.4, s * 9, 0.4], [s * 11.6, 2.4, s * 9, 7]), '#6fb4ff', 0.45, '#2a4f9a'); ink(g, ellipse(s * 8.4, 4.4, 0.7, 1.1), '#ffffff', 0); }
  },
  stable(g, level) { // a vault of rock with straw, and somebody who looks out
    yard(g, '#a8907a');
    const c = ['#94796a', '#8a8494', '#7a7f9a'][level - 1];
    cel(g, shape([-11, 7], [-11.4, -4, -6, -9.6], [-2, -14.6 - level * 0.6, 3, -12 - level * 0.6], [10.4, -9, 11, 0], [11.4, 5, 10.6, 7], [0, 10, -11, 7]), c, 2.2);
    for (const [x, h] of [[-7.4, 5], [-2.6, 7], [3, 6.6], [7.6, 5]].slice(0, level + 1)) ink(g, shape([x - 1.7, -8.4 - h * 0.3], [x + 0.6, -10 - h], [x + 1.9, -8 - h * 0.3]), '#efe2c0', 0.45);
    ink(g, shape([-7.4, 7.4], [-7.6, -7, 0, -7.4], [7.6, -7, 7.4, 7.4]), '#26161a', 0.6);
    ink(g, shape([-8, 8.6], [-4, 4.8, 0, 5.8], [5, 4.6, 8, 8.6], [0, 10.4, -8, 8.6]), '#e8c56a', 0.45);
    wyrm(g, 0.4, 4.4, 1, ['#d8553a', '#c8352c', '#b0307a'][level - 1]);
    if (level > 1) for (const s of [-1, 1]) { line(g, [[s * 9.2, 8], [s * 9.2, 0]], 1.4, DARKWOOD); flame(g, s * 9.2, 1, 0.75); }
  },
  wing(g, level) { // two necks out of one vault, crossed
    yard(g, '#a8907a');
    const cloth = level === 5 ? GOLD : worn('#4b8cf2');
    cel(g, shape([-11.4, 7], [-11.6, -3, -7, -8], [0, -13, 7, -8], [11.6, -3, 11.4, 7], [0, 10, -11.4, 7]), '#7a7f9a', 2);
    ink(g, shape([-9.4, 7.6], [-9.4, -5, 0, -6.4], [9.4, -5, 9.4, 7.6]), '#26161a', 0.6);
    ink(g, shape([-9.6, 8.8], [0, 4.6, 9.6, 8.8], [0, 11, -9.6, 8.8]), '#e8c56a', 0.45);
    wyrm(g, 3.4, 5.4, 1.05, '#3f9a8a'); g.save(); g.scale(-1, 1); wyrm(g, 3.4, 6, 1.05, '#c8352c'); g.restore();
    for (const s of [-1, 1]) { line(g, [[s * 10.4, 8.6], [s * 10.4, -12]], 1.5); line(g, [[s * 10.4, 8.6], [s * 10.4, -12]], 0.7, WOOD); cel(g, shape([s * 10.2, -11.6], [s * 4.6, -11], [s * 6, -8.4], [s * 4.6, -5.6], [s * 10.2, -6]), cloth, 0.6); }
  },
  cinder(g, level) { // a bed of coals with eggs in it, the dragon curled around
    yard(g, '#5a4038');
    glow(g, 0, 1, 15, '255,120,30', level === 5 ? 0.95 : 0.7);
    const c = level === 5 ? '#8a2ab0' : '#3a3f55';
    cel(g, shape([-11, 2], [-11.4, -8, 0, -9], [11.4, -8, 11.2, 1], [8, 2], [7.4, -4, 0, -4.6], [-7, -4.4, -7, 1]), c, 1.4);
    for (const x of [-8, -4, 0, 4, 8]) ink(g, shape([x - 1.3, -6.4 + Math.abs(x) * 0.14], [x + 0.4, -11 + Math.abs(x) * 0.2], [x + 1.5, -6.4 + Math.abs(x) * 0.14]), level === 5 ? GOLD : '#ff8a3a', 0.4);
    ink(g, ellipse(0, 2.6, 8.4, 4.8), '#b8301a', 0.5); ink(g, ellipse(0, 2.8, 6.4, 3.4), '#ff7a1e', 0);
    for (const [x, y, k] of level === 5 ? [[-3.4, 3, 1], [3, 2.6, 1], [0, 5, 1.1]] : [[-2.4, 3.4, 1], [2.6, 4, 1.05]]) { cel(g, ellipse(x, y - 2 * k, 2 * k, 2.8 * k), '#ffd9a0', 0.8); for (const [u, v] of [[-0.6, -3], [0.7, -1.6], [-0.4, -0.8]]) ink(g, ellipse(x + u * k, y + v * k, 0.4 * k), '#c8552e', 0); }
    cel(g, shape([-11, 1], [-12, 7, -6, 9.4], [0, 11.4, 4.4, 9], [3.6, 6.6], [-2, 8.4, -6, 6], [-8, 4, -7, 0.6]), c, 1);
    cel(g, shape([2.6, 9.6], [2.6, 5.6, 6, 5.4], [10.6, 5.8], [12, 7.6], [11, 9.4], [6, 10.6]), c, 0.8); ink(g, ellipse(6.6, 7, 0.8), '#ffe27a', 0.3); ink(g, shape([4.4, 6.2], [2.4, 9.4, 0.6, 8.6], [2.6, 7.4, 3.4, 5.6]), '#efe2c0', 0.4);
    for (const x of [-6.6, 6.6]) flame(g, x, 0, 0.8);
  },
  tavern(g, level) { // a crooked timbered house with a mug as large as its door
    yard(g);
    const roof = ['#9a5a3a', '#4a8a5a', '#b0382e'][level - 1];
    cel(g, rect(-9, -2.6, 15, 9, 0.4), '#f0ddb4', 1);
    cel(g, rect(-10, -9.6, 17, 7.6, 0.4), '#f0ddb4', 1); // the upper floor sticks out
    for (const x of [-9.4, -4.4, 1, 6.4]) line(g, [[x, -9.4], [x, -2.2]], 1.1, DARKWOOD);
    for (const [a, b] of [[-9.4, -4.4], [1, 6.4]]) line(g, [[a, -2.6], [b, -9]], 0.9, DARKWOOD);
    line(g, [[-10, -2.2], [7, -2.2]], 1.4, DARKWOOD);
    cel(g, shape([-11.6, -8.6], [-7.6, -17.4 - level * 0.4], [5, -16.4 - level * 0.4], [8.4, -8.6]), roof, 1.4); for (const v of [0.35, 0.68]) line(g, [[-11.6 + 4 * v, -8.6 - 8.4 * v], [8.4 - 3.4 * v, -8.6 - 7.6 * v]], 0.35, darker(roof, 0.5));
    chimney(g, 3.4, -14.6, 5);
    hole(g, -2, -4, 2.8, 3.4); hole(g, 2, 3.4, 3, 3.4);
    door(g, -5, 6.6, 3.8, 6);
    line(g, [[7, -7.6], [11, -7.6]], 1.2, DARKWOOD); mug(g, 9.4, 1.4, 1 + level * 0.1);
    for (let i = 0; i < level; i++) { const x = 8.4 - i * 4; cel(g, ellipse(x, 8.4, 2, 2.4), '#b9793c', 0.6); line(g, [[x - 1.8, 7.6], [x + 1.8, 7.6]], 0.6, IRON); line(g, [[x - 1.8, 9.4], [x + 1.8, 9.4]], 0.6, IRON); }
  },
  feast(g, level) { // a long hall with its doors open, a table in front as long as the hall
    yard(g);
    const roof = level === 5 ? GOLD : '#c8552e';
    house(g, 0, 0, 20, 6, 8, '#f0ddb4', roof);
    for (const x of [-7.4, -2.6, 2.6, 7.4]) { hole(g, x, -1.4, 2.4, 3); }
    chimney(g, -6, -11, 5); chimney(g, 6, -11, 5);
    mug(g, 0, -11, 1.45);
    cel(g, shape([-10.6, 4.4], [10.6, 4.4], [11.4, 7.4], [-11.4, 7.4]), '#b9793c', 0.7);
    for (const s of [-1, 1]) line(g, [[s * 9.6, 7.4], [s * 9.6, 10.6]], 1.5, DARKWOOD);
    for (const [x, w] of [[-7.6, 0], [-3.6, 1], [0.6, 0], [4.4, 1], [8, 0]]) w ? cel(g, ellipse(x, 4.6, 2, 1.4), '#c8752e', 0.6) : mug(g, x, 5.6, 0.42);
    if (level === 5) for (const s of [-1, 1]) flag(g, s * 9.4, -8, 8, worn('#4b8cf2'));
  },
  heroes(g, level) { // a round table under three banners, a sword stands in the middle
    yard(g, '#a99cb4');
    const colors = ['#3a56a6', '#e8455a', '#4a8a5a'];
    [-7.4, 0, 7.4].forEach((x, i) => {
      const y = i === 1 ? -3 : -0.6;
      line(g, [[x, y], [x, y - 15]], 1.8); line(g, [[x, y], [x, y - 15]], 0.9, WOOD);
      cel(g, shape([x - 3, y - 15], [x + 3, y - 15], [x + 3, y - 5.4], [x, y - 7.4], [x - 3, y - 5.4]), colors[i], 0.8);
      if (i === 0) line(g, [[x - 1.4, y - 9], [x + 1.4, y - 13]], 0.9, '#f4f0e4'); // a blade, a shield, a mug
      if (i === 1) ink(g, shape([x - 1.6, y - 13], [x + 1.6, y - 13], [x + 1.5, y - 10, x, y - 8.8], [x - 1.5, y - 10, x - 1.6, y - 13]), '#ffe9a0', 0.35);
      if (i === 2) mug(g, x - 0.3, y - 9, 0.5);
      ink(g, ellipse(x, y - 15.4, 1.1), GOLD, 0.35);
    });
    cel(g, rect(-1.8, 4, 3.6, 5, 0.4), DARKWOOD, 0.6);
    drum(g, 0, 5, 9, 1.8, level === 5 ? '#d8a24a' : '#a86f3c', { stones: 0 });
    ink(g, ellipse(0, 3, 6, 2.4), level === 5 ? '#ffe08a' : '#c98a4a', 0.3);
    if (level === 5) glow(g, 0, -4, 9, '255,240,170', 0.8);
    ink(g, shape([-1, 3.4], [-1.2, -6], [1.2, -6], [1, 3.4]), '#eef2f8', 0.45); cel(g, rect(-3.2, -7.4, 6.4, 1.7, 0.5), GOLD, 0.4); line(g, [[0, -7.6], [0, -10.4]], 1.4, DARKWOOD); ink(g, ellipse(0, -10.8, 1), GOLD, 0.35);
  },
  fallen(g, level) { // a boat turned over for a roof, helmets on posts, cold light inside
    yard(g, '#8c9aa8');
    const pale = level === 5 ? '#aef4ff' : '#7fd8f0';
    glow(g, 0, 0, 14, '110,215,245', level === 5 ? 0.85 : 0.55);
    cel(g, shape([-10.6, 3], [-12.4, -8, -11, -14.6], [-7, -10.6, 0, -11], [7, -10.6, 11, -14.6], [12.4, -8, 10.6, 3]), '#5a6a86', 1.9);
    for (const v of [-7, -3.4]) line(g, [[-11, v - 0.6], [0, v + 1], [11, v - 0.6]], 0.5, '#2c3850');
    line(g, [[0, -11], [0, 2]], 0.7, '#2c3850');
    ink(g, shape([-4, 7], [-3.8, -4, 0, -4.4], [3.8, -4, 4, 7]), '#1c2a40', 0.6);
    wisp(g, 0, 6.4, 1.05, [pale, '#f2feff', '#1c4a66']);
    for (const s of [-1, 1]) for (const [x, y] of level === 5 ? [[8.8, 9.4], [5.8, 10.4]] : [[8.6, 9.4]]) { line(g, [[s * x, y], [s * x, y - 6]], 1.2, DARKWOOD); cel(g, shape([s * x - 2, y - 5.4], [s * x - 2.2, y - 9.6, s * x, y - 9.8], [s * x + 2.2, y - 9.6, s * x + 2, y - 5.4]), level === 5 ? GOLD : '#c4ccd8', 0.6); line(g, [[s * x - 1.2, y - 7], [s * x + 1.2, y - 7]], 0.7, '#1c2a40'); }
  },
  camp(g, level) { // gold outside the wall, tents and a fence
    yard(g);
    if (level > 1) stakes(g, 22, false);
    nugget(g, -4.4, -0.4, 4 + level * 0.6);
    tent(g, 5, 1.4, 8.4, 8.6, '#f0dcb0');
    if (level > 1) tent(g, -5.4, 7.4, 7.6, 7.6, '#d8503a');
    pile(g, 2.4, 7.4, 1.8 + level * 0.5);
    if (level > 1) stakes(g, 22, true, 3.4);
    if (level > 2) for (const s of [-1, 1]) { const x = s * 9.8; drum(g, x, 3, 2.9, 11, WOOD); cone(g, x, -8.4, 3.8, 4.6, '#d8503a'); }
  },
  keep(g, level) { // a square fort, archers on its corners
    yard(g);
    const color = level === 5 ? '#d8c9a4' : '#b7b0ae';
    for (const s of [-1, 1]) drum(g, s * 7.6, -2, 3.8, 10, darker(color, 0.1), { stones: 3 });
    block(g, 0, 6.4, 15, 9, 7, color, 1.6);
    pile(g, 0, -4.4, 5);
    door(g, 0, 6.4, 5, 6.2);
    for (const s of [-1, 1]) {
      drum(g, s * 8, 7.6, 4, 12, color, { stones: 5 });
      g.save(); g.translate(s * 8, -4); g.scale(s, 1); archer(g, 3); g.restore();
    }
  },
  reaper(g, level) { // tusks around a pit of gold, two scythes over it
    yard(g, '#8a5a5a');
    glow(g, 0, 0, 13, '226,58,82', level === 5 ? 0.7 : 0.45);
    const tusk = (s, x, y, h) => cel(g, shape([s * (x - 1.6), y], [s * (x + 4), y - h * 0.5, s * (x - 1), y - h], [s * (x + 6), y - h * 0.5, s * (x + 1.6), y]), level === 5 ? '#ffd76a' : '#f3e6c8', 0.7);
    for (const s of [-1, 1]) tusk(s, 7.4, -2, 11);
    ink(g, ellipse(0, 2, 8, 4.6), '#3a141c', 0.5);
    pile(g, 0, 3, 6);
    for (const s of [-1, 1]) {
      line(g, [[s * 7, 8], [-s * 5, -10]], 1.9);
      line(g, [[s * 7, 8], [-s * 5, -10]], 1, WOOD);
      cel(g, shape([-s * 5.4, -10.6], [s * 1, -15, s * 7.6, -8.4], [s * 1, -11.4, -s * 4.2, -8.2]), level === 5 ? FORM.reaper : '#dfe5ee', 0.6);
    }
    for (const s of [-1, 1]) tusk(s, 9, 8, 8);
  },
};
function skull(g, x, y, k, horn) {
  for (const s of [-1, 1]) cel(g, shape([x + s * 2 * k, y - 1.4 * k], [x + s * 6.6 * k, y - 1 * k, x + s * 6 * k, y - 6 * k], [x + s * 9 * k, y + 0.6 * k, x + s * 2.4 * k, y + 1.4 * k]), horn, 0.6 * k);
  cel(g, shape([x - 3.2 * k, y - 1.6 * k], [x, y - 4.4 * k, x + 3.2 * k, y - 1.6 * k], [x + 3.4 * k, y + 1 * k], [x + 1.7 * k, y + 1.8 * k], [x + 1.5 * k, y + 4 * k], [x - 1.5 * k, y + 4 * k], [x - 1.7 * k, y + 1.8 * k], [x - 3.4 * k, y + 1 * k]), '#fbf3df', 0.7 * k);
  for (const s of [-1, 1]) ink(g, ellipse(x + s * 1.5 * k, y + 0.2 * k, 0.9 * k, 1 * k), '#3a1618', 0);
}

/** The tower at the end of a town wall, painted into the map. */
export function cornerWall(g, x, y) {
  shadow(g, x + 2, y + 3, 14);
  drum(g, x, y + 2.6, 10, 2, '#a3937e');
  drum(g, x, y + 1, 8.6, 14, '#c9ab7c', { top: 7.8, stones: 10 });
  door(g, x, y + 4.6, 3.6, 5);
}
/** Its roof and flag: also drawn over the map, in the color of the kingdom. */
export function cornerRoof(g, x, y, roof = worn('#4a78b8'), cloth = worn('#4b8cf2')) {
  cone(g, x, y - 13, 10, 11, roof);
  flag(g, x, y - 23, 6, cloth);
}
/** The soul crystal in the middle of the town. */
export function core(g) {
  shadow(g, 1.6, 6.6, 18, 8);
  drum(g, 0, 5.4, 15.6, 3, '#a99cb4', { stones: 9 });
  drum(g, 0, 2.6, 11.8, 3, '#8d7fa0', { stones: 7 });
  drum(g, 0, 0, 7.6, 3, '#6e5f88', { deck: '#c98aff' });
  for (const s of [-1, 1]) { drum(g, s * 12.6, 5.4, 2.1, 7, '#a99cb4'); flame(g, s * 12.6, -1.4, 0.9); }
  cel(g, shape([-3.4, 5.6], [3.4, 5.6], [3.4, 12.2], [0, 14.4], [-3.4, 12.2]), worn('#4b8cf2'), 0.8); line(g, [[-4.1, 5.6], [4.1, 5.6]], 1.5); line(g, [[-4.1, 5.6], [4.1, 5.6]], 0.7, GOLD); // the cloth of the kingdom
  glow(g, 0, -10, 17, '190,90,255', 0.75);
  for (const [x, h, a] of [[-4.6, 11, -0.42], [4.6, 11, 0.42]]) crystal(g, x, -1.4, 4.4, h, '#a552ee', a);
  crystal(g, 0, -1, 9, 23, '#b566fa');
}

// Trodden ground with a torn rim.
function dirt(g, rx, ry, color, salt) {
  const p = shape(...Array.from({ length: 34 }, (_, k) => { const a = (k / 34) * Math.PI * 2; const r = 1 - hash(k, salt) * 0.11; return [Math.cos(a) * rx * r, Math.sin(a) * ry * r]; }));
  ink(g, p, color, 0.55, darker(color, 0.55));
  g.save();
  g.clip(p);
  g.fillStyle = darker(color, 0.14);
  g.fill(ellipse(rx * 0.3, ry * 0.75, rx, ry * 0.6));
  g.fillStyle = lighter(color, 0.18);
  g.fill(ellipse(-rx * 0.2, -ry * 0.15, rx * 0.6, ry * 0.42));
  g.restore();
}

/** A free place for `place`. Towers and camps show theirs tilted like everything that stands; plots and traps lie flat. `bad`: it lies in hell. `wall`: on a corner of the wall. */
export function spot(g, place, bad, wall) {
  const earth = bad ? '#8f7d77' : '#c4a472';
  const stone = bad ? '#c0b7b1' : '#c9bfa9';
  if (place === 'tower') { // a foundation: one ring of big stones around a paved floor, and a small board
    if (!wall) dirt(g, 13.6, 9.8, earth, 0);
    const [rx, ry, y0, up, n] = [10.6, 7.7, -0.9, 2.2, 10];
    const at = (a, k, down = 0) => [Math.cos(a) * rx * k, y0 + down + Math.sin(a) * ry * k];
    const arc = (a, b, k) => [0, 0.33, 0.67, 1].map((t) => at(a + (b - a) * t, k));
    ink(g, ellipse(0, y0 + up, rx, ry), darker(stone, 0.45), 0.7);
    ink(g, ellipse(0, y0, rx, ry), stone, 0.7);
    for (let k = 0; k < n; k++) {
      const [a, b] = [(k / n) * Math.PI * 2, ((k + 1) / n) * Math.PI * 2];
      const lit = Math.cos((a + b) / 2 + 2.36); // the side towards the light is paler
      g.fillStyle = lit > 0.3 ? lighter(stone, 0.28) : lit < -0.5 ? darker(stone, 0.14) : lighter(stone, 0.06);
      g.fill(shape(...arc(a + 0.05, b - 0.05, 0.975), ...arc(b - 0.05, a + 0.05, 0.76)));
      line(g, [at(a, 0.76), at(a, 1)], 0.5, darker(stone, 0.6));
      if (Math.sin(a) > 0.05) line(g, [at(a, 1), at(a, 1, up)], 0.45, darker(stone, 0.65));
    }
    const floor = darker(stone, 0.3);
    ink(g, ellipse(0, y0 + 0.2, rx * 0.75, ry * 0.75), darker(stone, 0.42), 0.55);
    for (const [k, w, m] of [[0.7, 0.3, 9], [0.36, 0.36, 4]]) for (let i = 0; i < m; i++) {
      const [a, b] = [(i / m) * Math.PI * 2 + 0.3 + 0.04 / k, ((i + 1) / m) * Math.PI * 2 + 0.3 - 0.04 / k];
      g.fillStyle = hash(i, m) > 0.5 ? floor : darker(floor, 0.07);
      g.fill(shape(...arc(a, b, k), ...arc(b, a, k - w + 0.02)));
    }
    g.save();
    g.translate(0, -1.2);
    g.scale(0.79, 0.79);
    shadow(g, 1.6, 0.4, 3, 1.1);
    cel(g, rect(-0.9, -5, 1.8, 5.6, 0.3), DARKWOOD, 0.4, 0.55);
    g.translate(0, -7.2);
    g.rotate(0.06);
    cel(g, rect(-4.6, -3.5, 9.2, 6.8, 0.6), '#ead9b7', 0.7, 0.75);
    g.fillStyle = '#4e311f';
    g.fill(shape([-2.7, 2.1], [-2.7, -2], [-1.5, -2], [-1.5, -1], [-0.6, -1], [-0.6, -2], [0.6, -2], [0.6, -1], [1.5, -1], [1.5, -2], [2.7, -2], [2.7, 2.1]));
    g.restore();
  }
  if (place === 'plot') { // beaten earth in a square of stones
    ink(g, rect(-12, -11.2, 24, 24, 1), darker(stone, 0.42), 0.6);
    ink(g, rect(-10, -10, 20, 20, 0.6), earth, 0.4);
    gravel(g, earth, 40, 9, 1);
    for (let k = 0; k < 8; k++) for (const [x, y] of [[-12 + k * 3, -12], [-12 + k * 3, 9], [-12, -12 + k * 3], [9, -12 + k * 3]]) cel(g, rect(x + 0.1, y + 0.1, 2.8, 2.8, 0.7), hash(k, x + y) > 0.5 ? stone : darker(stone, 0.1), 0.5, 0.35);
  }
  if (place === 'claim') { // a trodden clearing with a vein of gold breaking out, claimed with two flags
    dirt(g, 13, 8.8, earth, 2);
    for (const [x, y] of [[-9.4, -2], [7.6, -2.8]]) {
      shadow(g, x + 0.8, y + 0.3, 1.6, 0.7);
      line(g, [[x, y], [x, y - 8.4]], 1.4, INK);
      line(g, [[x, y - 0.4], [x, y - 8]], 0.6, WOOD);
      ink(g, shape([x + 0.3, y - 8.2], [x + 5.8, y - 6.2], [x + 0.3, y - 4.2]), '#ffb92a', 0.55);
    }
    for (const [x, y, r] of [[-4.2, 0.2, 3.3], [4, -0.2, 3], [0, 3.2, 3.7]]) {
      rock(g, x, y, r, bad ? '#7a7078' : '#8b8280');
      for (const [s, h] of [[-0.42, 1.2], [0.4, 1.08]]) {
        const m = x + r * s;
        ink(g, shape([m - r * 0.46, y - r * 0.42], [m, y - r * h], [m + r * 0.46, y - r * 0.42], [m, y + r * 0.08]), '#e5951a', 0.45, '#5f3806');
        g.fillStyle = '#ffd23f';
        g.fill(shape([m - r * 0.4, y - r * 0.44], [m, y - r * h * 0.94], [m + r * 0.1, y - r * 0.4], [m, y]));
      }
    }
  }
  if (place === 'trap') { // gravel in the road, ringed with studs: the whole trap will fill it
    ink(g, ellipse(0, 0, 10), earth, 0.4, darker(earth, 0.42));
    gravel(g, earth, 46, 8.4);
    for (let k = 0; k < 16; k++) cel(g, ellipse(Math.cos(k * 0.3927) * 10, Math.sin(k * 0.3927) * 10, 1), stone, 0.4, 0.35);
  }
}

// Pebbles within `r` of the middle, in a circle or in a square.
function gravel(g, earth, n, r, square) {
  for (let k = 0; k < n; k++) {
    const [a, d] = [hash(k, 21) * 6.28, Math.sqrt(hash(k, 5)) * r];
    const [x, y] = square ? [(hash(k, 21) * 2 - 1) * r, (hash(k, 5) * 2 - 1) * r] : [Math.cos(a) * d, Math.sin(a) * d];
    g.fillStyle = k % 3 ? darker(earth, 0.3) : lighter(earth, 0.3);
    g.fill(ellipse(x, y, 0.35 + hash(k, 8) * 0.4, 0.3 + hash(k, 8) * 0.25));
  }
}

// ---------- traps ----------

const LIE = 0.8; // traps are drawn a little deeper than other things on the ground: they really are as large as their circle
const blob = (r, salt, k = 1) => shape(...Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * Math.PI * 2; const d = r * k * (0.9 + Math.sin(a * 3 + salt) * 0.06 + Math.sin(a * 5 + salt * 2) * 0.05); return [Math.cos(a) * d, Math.sin(a) * d * LIE]; }));
function pit(g, r, rim) {
  ink(g, ellipse(0, 0, r, r * LIE), rim, 0.5);
  ink(g, ellipse(0, 0.3, r - 1.7, (r - 1.7) * LIE), '#4a2f2a', 0.4);
  ink(g, ellipse(0, 1.3, r - 2.6, (r - 2.9) * LIE), '#1f1114', 0);
}
const spike = (g, x, y, w, h, color, tip) => {
  ink(g, shape([x - w, y], [x, y - h], [x + w, y], [x, y + w * 0.6, x - w, y]), darker(color, 0.3), 0.4);
  g.fillStyle = lighter(color, 0.3);
  g.fill(shape([x - w, y], [x, y - h], [x + w * 0.15, y + w * 0.3]));
  if (tip) { g.fillStyle = tip; g.fill(shape([x - w * 0.34, y - h * 0.66], [x, y - h], [x + w * 0.34, y - h * 0.66])); }
};

export const TRAPS = {
  tar(g, level) {
    const r = KINDS.tar.radius;
    ink(g, blob(r, 1), '#4a3a44', 0.5);
    ink(g, blob(r, 1, 0.86), '#241a26', 0.3);
    for (const [x, y, w] of [[-5, -4.6, 4.4], [3.6, 2.6, 5], [-3, 5.4, 3]]) { g.fillStyle = '#5f4d68'; g.fill(ellipse(x, y, w, w * 0.3)); }
    for (let i = 0; i < 3 + level * 2; i++) { // bubbles
      const [a, d, b] = [hash(i, 4) * 6.28, hash(i, 5) * r * 0.68, 0.9 + hash(i, 6) * 1.1];
      ink(g, ellipse(Math.cos(a) * d, Math.sin(a) * d * LIE, b, b * 0.85), '#4d3d58', 0.3, '#140c16');
      ink(g, ellipse(Math.cos(a) * d - b * 0.3, Math.sin(a) * d * LIE - b * 0.3, b * 0.28), '#d8c9e6', 0);
    }
    for (let i = 0; i < (level - 1) * 7; i++) { const a = (i / ((level - 1) * 7)) * Math.PI * 2; rock(g, Math.cos(a) * r * 0.94, Math.sin(a) * r * 0.94 * LIE + 1, 1.5 + hash(i, 7) * 0.7, level < 3 ? '#a39c9a' : i % 3 ? '#7d7690' : GOLD); }
  },
  pitch(g, level) {
    glow(g, 0, 0, 17, '255,96,24', 0.7);
    TRAPS.tar(g, 1);
    const n = level === 5 ? 11 : 7;
    const pools = Array.from({ length: n }, (_, i) => { const d = 11.4 * Math.sqrt((i + 0.4) / n); return [Math.cos(i * 2.4) * d, Math.sin(i * 2.4) * d * LIE + 1.4, 0.8 + hash(i, 9) * 0.5]; });
    for (const [x, y, k] of pools.sort((a, b) => a[1] - b[1])) flame(g, x, y, k);
  },
  grasp(g, level) {
    TRAPS.tar(g, 1);
    glow(g, 0, 0, 14, '110,230,170', 0.4);
    const hand = (x, y, k, a) => {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.scale(k, k);
      const fingers = [[-1.6, -6], [-0.5, -7], [0.7, -6.8], [1.8, -5.6]];
      for (const [w, c] of [[1.7, INK], [0.95, FORM.grasp]]) { for (const [u, v] of fingers) line(g, [[u * 0.7, -3.4], [u * 1.3, v + 1.4], [u * 1.1 + 0.3, v]], w, c); line(g, [[1.2, -2.6], [2.9, -3.6]], w, c); }
      cel(g, shape([-1.1, 0.6], [-1.6, -4], [1.6, -4], [1.1, 0.6]), FORM.grasp, 0.5, 0.35);
      ink(g, ellipse(0, 0.6, 2.4, 0.9), '#140c16', 0);
      g.restore();
    };
    const n = level === 5 ? 7 : 5;
    byDepth(n, 0.4, (a) => hand(Math.cos(a) * 9, Math.sin(a) * 7 + 2.6, 1, Math.cos(a) * 0.35));
    hand(0, 3.4, level === 5 ? 1.7 : 1.35, 0);
  },
  spikes(g, level) {
    const r = KINDS.spikes.radius;
    pit(g, r, ['#c08a50', '#b7b0ae', '#8d879c'][level - 1]);
    const color = ['#e6cfa0', '#cdd4e0', GOLD][level - 1];
    for (let y = -5; y <= 6.4; y += 2.7) for (let x = -7.2 + (Math.round(y / 2.7) % 2) * 1.5; x <= 8; x += 3) if (Math.hypot(x, y / LIE) < r - 2.6) spike(g, x, y + 1, 1, 3 + level * 0.5, color);
  },
  maw(g, level) { // a round mouth in the ground
    const r = KINDS.spikes.radius;
    ink(g, ellipse(0, 0, r, r * LIE), '#c23f4c', 0.55);
    ink(g, ellipse(0, 0.4, r - 2.2, (r - 2.2) * LIE), '#5a1626', 0.45);
    ink(g, ellipse(0, 1.4, 4.4, 3), '#1c060c', 0);
    ink(g, shape([-3, 4.4], [0, 0, 3, 4.4], [2.4, 7.6, 0, 7.4], [-2.4, 7.6, -3, 4.4]), '#ff7a8c', 0.35); // tongue
    const n = level === 5 ? 15 : 11;
    byDepth(n, 0.2, (a) => { const [x, y] = [Math.cos(a), Math.sin(a) * LIE]; ink(g, shape([x * 9.6 - y * 2, y * 9.6 + x * 1.5], [x * 4.8, y * 4.8 + 0.4], [x * 9.6 + y * 2, y * 9.6 - x * 1.5]), level === 5 ? '#ffe08a' : '#fff6e0', 0.35); });
    for (const s of [-1, 1]) { ink(g, ellipse(s * 5, -8.6, 1.9, 1.6), '#ffe27a', 0.45); ink(g, ellipse(s * 4.7, -8.4, 0.6, 1.1), INK, 0); }
  },
  grave(g, level) { // few spikes, but each as tall as a giant
    const r = KINDS.spikes.radius;
    pit(g, r, level === 5 ? GOLD : '#8d879c');
    for (const [x, y, k] of level === 5 ? [[0, -1.6, 1], [-5, 1.6, 1], [5, 1.6, 1], [0, 5.4, 1.2]] : [[-4.4, 1, 1], [4.4, 1, 1], [0, 5, 1.2]]) spike(g, x, y + 1, 2.2 * k, 12 * k, '#cdd4e0', '#d8362e');
  },
};
