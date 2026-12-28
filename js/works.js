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
  pitch: '#ff7a24', grasp: '#a9e2c4', vein: '#ffc02e', well: '#b86cf5', guild: '#4fbccb', war: '#ff5a36',
prism: '#ff8ede', eater: '#ff3f6a', raiser: '#5f9fd0', keep: '#ffd34a', reaper: '#e23a52', shields: '#ffd257', hunters: '#f4f0e4', crossbow: '#e0893a', 
chains: '#c9d2de', crusher: '#e2543a', slinger: '#ff9a3a', 
};
const byDepth = (n, turn, draw) => Array.from({ length: n }, (_, i) => (i / n) * Math.PI * 2 + turn).sort((a, b) => Math.sin(a) - Math.sin(b)).forEach(draw); // the back ones first

// ---------- towers ----------

const BUILD = { // foot, deck, height and color of the body, per kind
  bolt: [9.6, 8.4, 10, '#c9ab7c'], cannon: [10.4, 8.6, 7, '#a5663a'], frost: [9.6, 8, 8.5, '#aebfd0'], beam: [9.4, 7.6, 10, '#5d5270'], barracks: [10.4, 9, 6, '#c9b99a'], 
hook: [9.8, 8.6, 9, '#8f6a45'], 
};
const BODY = { // the forms are built of something else
  storm: '#5f78ad', impaler: '#b9b4bd', quake: '#8f7a62', hellfire: '#6b3a38', blizzard: '#8fc7e4', shatter: '#7d6aa8',
prism: '#b987b4', eater: '#5e2a44', shields: '#8ea3c4', hunters: '#5b5f7c', crossbow: '#b08a5e', 
chains: '#6f7686', crusher: '#6b3f3a', slinger: '#a5623a', 
};
const FOOT = 2.6; // the body stands a little in front of the middle, so the whole tower covers its spot
export const deckHeight = (kind, level) => BUILD[kind][2] + Math.min(level, 4) * 1.4 - FOOT;
/** Weapons that swing round to their target. They are drawn from above and laid flat on the deck; the others stand upright. */
export const TURNS = new Set(['bolt', 'storm', 'impaler', 'cannon', 'quake', 'hellfire', 'beam', 'prism', 'hook', 'chains', 'crusher', 'slinger']);

function merlons(g, y, r, n, color, h = 2.6) {
  byDepth(n, 0.4, (a) => block(g, Math.cos(a) * r, y + Math.sin(a) * r * FLAT + 0.6, 2.9, h, 1, color));
}

/** The body of a tower; the weapon goes on its deck. */
export function towerBase(g, kind, level, form) {
  if (kind === 'barracks') { barracks(g, level, form); return; }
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
  if (kind === 'bolt') for (const u of [-0.5, -0.17, 0.17, 0.5]) line(g, [[u * top, deck - 2.6], [u * top, deck + 2.6]], 0.25, '#5a3620');
  FRONT[kind](g, level, form, deck, accent);
  DRESS[form]?.(g, level, deck, false);
  if (level === 5) for (const s of [-1, 1]) { block(g, s * (foot + 0.4), FOOT + 1.4, 2.6, 3, 1, GOLD); glow(g, s * (foot + 0.4), FOOT - 3.4, 3.4, '255,190,60', 0.8); cel(g, shape([s * (foot + 0.4) - 1, FOOT - 2], [s * (foot + 0.4) - 1.2, FOOT - 4, s * (foot + 0.4), FOOT - 6], [s * (foot + 0.4) + 1.2, FOOT - 4, s * (foot + 0.4) + 1, FOOT - 2]), '#ff9a2a', 0.5, 0.3); }
}
// Not a tower at all: a squat gatehouse with a turret at each corner, a wide door and a shield over it.
function barracks(g, level, form) {
  const wall = BODY[form] ?? ['#c98f55', '#c9b99a', '#bdb6b4'][level - 1];
  const roof = { hunters: worn('#26345f'), crossbow: '#d0562c' }[form] ?? worn('#3f74d6'); // each house its own, to tell them apart from afar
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
  hook(g, level, form, deck, accent) { // crossed timbers and a coil of chain
    for (const s of [-1, 1]) { line(g, [[s * 7.4, FOOT + 3], [-s * 6.2, deck + 4]], 2.4); line(g, [[s * 7.4, FOOT + 3], [-s * 6.2, deck + 4]], 1.3, form ? lighter(BODY[form], 0.2) : '#c9935a'); }
    for (const r of [3.6, 2.2]) { const p = ellipse(0, FOOT - 1.4, r); for (const [w, c] of [[2, INK], [1.1, form ? accent : IRON]]) { g.lineWidth = w; g.strokeStyle = c; g.stroke(p); } }
    if (level > 1) for (const s of [-1, 1]) block(g, s * 9.2, FOOT + 5, 3.4, 3.8, 1.4, form ? BODY[form] : WOOD);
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
  prism(g, level, deck, behind) {
    for (const s of [-1, 1]) if (behind) crystal(g, s * 7, 0, 5, 20, FORM.prism, s * 0.3); else if (level === 5) crystal(g, s * 10, FOOT + 4, 4, 10, '#8ad8ff', s * 0.45);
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
  eater(g, level, deck, behind) { // claws that close over the deck
    if (behind) { glow(g, 0, -4, 17, '255,40,90', 0.5); return; }
    for (const s of [-1, 1]) for (const [x, y] of [[10.4, FOOT + 4.4], [6.4, FOOT + 6]].slice(0, level === 5 ? 2 : 1)) cel(g, shape([s * (x - 2.4), y], [s * (x + 5), y - 4, s * (x - 0.4), y - 12], [s * (x + 1.4), y - 5, s * (x + 1), y]), level === 5 ? '#ff5a7c' : '#a8315a', 0.8);
  },
};

function links(g, from, to, color = '#c4ccd8') { // a chain lying along the arm
  for (let x = from, i = 0; x < to; x += 1.9, i++) { const p = i % 2 ? rect(x, -0.4, 2.2, 0.8, 0.4) : ellipse(x + 1.1, 0, 1.3, 0.95); for (const [w, c] of [[1.1, INK], [0.5, color]]) { g.lineWidth = w; g.strokeStyle = c; g.stroke(p); } }
}
function claw(g, x, r, color) { // an iron hook, from above
  for (const s of [-1, 1]) cel(g, shape([x, s * -0.5], [x + r * 1.5, s * r * 0.1, x + r * 1.1, s * r * 1.15], [x + r * 0.7, s * r * 1.7, x - r * 0.25, s * r * 1.45], [x + r * 0.3, s * r * 1.15], [x + r * 0.75, s * r * 0.8, x + r * 0.35, s * r * 0.45], [x, s * r * 0.35]), color, 0.45, 0.6);
  cel(g, ellipse(x + r * 0.1, 0, r * 0.42), color, 0.4, 0.5);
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

export const WEAPONS = {
  crossbow() {},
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
