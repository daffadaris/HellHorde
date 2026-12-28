// The people of the town: how they are built, and the crews of the towers. The soldiers are in js/army.js. Short, round, a big head; painted like the towers, see js/craft.js.
import { INK, darker, ellipse, shape, rect, ink, line, glow } from './paint.js';
import { SKIN, IRON, STEEL, BRASS, beat, part, oval, curve, limbOf, soft } from './craft.js';
import { worn } from './kingdom.js';

// ---------- crew: short, round, a big head; about a third of the tower's width high ----------

/** Breathing and swaying on the spot, around the feet; who stands on the other side of the tower does it the other way. */
const sway = (g, x) => { const v = beat.v * (x < 0 ? 1 : -1); if (v) { g.rotate(v * 0.05); g.scale(1 - v * 0.02, 1 + v * 0.05); } };
/** An arm in its sleeve, ending in a hand. */
export const arm = (g, points, color, hand = SKIN) => { line(g, points, 1.75); line(g, points, 1.05, color); const [x, y] = points.at(-1); ink(g, ellipse(x, y, 0.62), hand, 0.26); };
/** Somebody with his feet on x, y, looking right. `hat` covers his head, `beard` is its color, `before` and `after` draw what is behind and in front of him.
 * `step` from -1 (legs apart) to 1 (one passes the other), `lift` raises the body, `lean` tips it; `out` closes his eyes, `bare` leaves out the shadow, `mist` the legs. */
export function lad(g, x, y, { coat, trim, hat, beard, apron, before, after, robe = false, skin = SKIN, eyes = '#2b1a18', step = 0, lift = 0, lean = 0, out = false, bare = false, mist = false }) {
  if (!bare) soft(g, x + 0.3, y, 2.8, 1.3, 0.55);
  g.save(); g.translate(x, y); sway(g, x);
  const legs = () => { if (!robe && !mist) for (const s of [1, -1]) ink(g, rect(s * (0.95 - step * 0.95) - 0.8, -1.3 - lift, 1.7, 1.5 + lift, 0.4), '#3b2b28', 0.3); };
  if (step || lift || lean) { legs(); g.translate(0, -lift); g.rotate(lean); before?.(g); } else { before?.(g); legs(); }
  part(g, [[-1.7, -4.3], [0, -5.2, 1.7, -4.3], [2.5, -2.4, 2.2, robe ? 0.1 : -0.7], [0, robe ? 0.8 : -0.1, -2.2, robe ? 0.1 : -0.7], [-2.5, -2.4, -1.7, -4.3]], coat, { round: true, w: 0.42, edge: 0.28 });
  if (apron) part(g, [[-0.7, -4], [1.5, -4], [1.8, -0.7], [-1, -0.7]], apron, { w: 0.24, edge: 0.2 });
  if (trim) { line(g, [[-2.2, -1.9], [0, -1.4], [2.2, -1.9]], 0.75, INK); line(g, [[-2.2, -1.9], [0, -1.4], [2.2, -1.9]], 0.42, trim); }
  part(g, oval(0.15, -5.7, 1.9, 1.75, 16), skin, { w: 0.4, edge: 0.22, dark: 0.3 });
  for (const e of [0.2, 1.35]) if (out) line(g, [[e - 0.35, -5.7], [e + 0.35, -5.7]], 0.26, eyes); else { g.fillStyle = eyes; g.fill(ellipse(e, -5.75, 0.24, 0.38)); }
  if (beard) part(g, [[-1.75, -5.8], [-1, -4.6, 0.2, -4.75], [1.3, -4.9, 2, -5.2], [1.9, -3.2, 0.5, -2.8], [-1.6, -3.2, -1.75, -5.8]], beard, { w: 0.28, edge: 0.2 });
  part(g, oval(0.85, -5.05, 0.5, 0.42, 10), skin === SKIN ? '#e9a878' : skin, { w: 0.2, edge: 0.14 });
  hat?.(g);
  after?.(g);
  g.restore();
}
export const helmet = (color, rim) => (g) => { part(g, [[-2.15, -6], [-2.3, -8.8, 0.2, -8.9], [2.6, -8.8, 2.35, -6.5], [0.3, -7, -2.15, -6]], color, { w: 0.42, edge: 0.32, shine: 0.85 }); if (rim) line(g, [[-2, -6.2], [0.2, -6.85], [2.2, -6.6]], 0.45, rim); };
const scarf = (color) => (g) => { ink(g, shape([-1.8, -6.6], [-3.6, -6], [-3, -5.1], [-1.7, -5.8]), darker(color, 0.2), 0.28); part(g, [[-2, -6.2], [-2.1, -8.2, 0.2, -8.3], [2.4, -8.2, 2.1, -6.6], [0.2, -7.1, -2, -6.2]], color, { w: 0.38, edge: 0.25 }); };
/** The coat of the kingdom at levels 1 to 3, and what its flags and shields are made of. */
export const town = (level) => worn(['#5c7fb4', '#3f70cc', '#2f5dbd'][level - 1]);
export const banner = () => worn('#3f78d8');
/** Who works on a tower: `(g, x, y, level, ...)`, his feet on x, y. */
export const CREW = {
  bowman: (g, x, y, level, ready) => lad(g, x, y, {
    coat: town(level), hat: helmet(['#7d5a3c', '#97a1b2', '#c3ccd8'][level - 1], level > 2 && BRASS),
    after: ready ? (h) => { arm(h, [[-1.7, -3.9], [-2.6, -5.4], [-2.4, -7.6]], town(level)); line(h, [[-3.2, -5.2], [-1.7, -10.6]], 0.85); line(h, [[-3.2, -5.2], [-1.7, -10.6]], 0.42, '#d8b880'); ink(h, shape([-2.5, -10], [-1.1, -12.4], [-0.8, -9.7]), STEEL, 0.3); }
      : (h) => arm(h, [[1.5, -3.8], [2.7, -3.6], [3.9, -4.6]], town(level)),
  }),
  gunner: (g, x, y, level) => lad(g, x, y, {
    coat: ['#7a5238', '#80463a', '#8f3a32'][level - 1], beard: '#54362a', trim: level > 1 && ['', IRON, BRASS][level - 1], hat: helmet(['#5a4434', '#6d7588', '#454c5e'][level - 1], level > 2 && BRASS),
    after: (h) => { line(h, [[1.4, -1.6], [4.4, -6.6]], 0.85); line(h, [[1.4, -1.6], [4.4, -6.6]], 0.42, '#b98a58'); arm(h, [[-0.6, -3.7], [0.8, -2.5], [2.1, -2.8]], ['#7a5238', '#80463a', '#8f3a32'][level - 1]); glow(h, 4.7, -7.6, 2.6, '255,150,40', 0.85); ink(h, shape([4, -6.6], [3.7, -8, 4.9, -9.4], [6, -7.9, 5.2, -6.4]), '#ff9d2e', 0.28, '#7c2a12'); h.fillStyle = '#ffe08a'; h.fill(ellipse(4.7, -7.2, 0.4, 0.75)); },
  }),
  loader: (g, x, y, level) => lad(g, x, y, {
    coat: ['#b08a5a', '#9a5a3c', town(2)][level - 1], beard: '#c07a3a', hat: scarf(['#7a5a40', '#b5442f', '#c9a040'][level - 1]),
    after: (h) => { part(h, oval(2.6, -2.6, 1.7), '#454a5a', { w: 0.4, edge: 0.4 }); h.fillStyle = '#c8d0dc'; h.fill(ellipse(2, -3.3, 0.42, 0.3)); arm(h, [[-1.2, -3.8], [0.3, -2.2], [1.7, -1.6]], SKIN); },
  }),
  winch: (g, x, y, level, left) => lad(g, x, y, {
    coat: ['#b9a680', '#4a8580', town(2)][level - 1], beard: left ? null : '#a8582c', hat: scarf(['#a04a34', '#b5442f', '#c94630'][level - 1]),
    after: (h) => { arm(h, [[-1.3, -3.9], [-0.4, -2.9], [0.9, -3.4]], SKIN); arm(h, [[1.4, -3.9], [2.3, -3.1], [2.6, -3.5]], SKIN); },
  }),
  icemage: (g, x, y, level) => lad(g, x, y, { // in a long fur coat, frost in his beard, an icicle for a staff
    coat: ['#7f98ac', '#5f86ae', '#4f78a8'][level - 1], robe: true, beard: '#e3f2fa', trim: ['#c9d6de', '#dfeaf0', BRASS][level - 1],
    hat: (h) => { // the skin of a wolf, its ears still on
      const fur = ['#7b7d88', '#6a6f80', '#5a6076'][level - 1];
      for (const x of [-1.6, 1.7]) part(h, [[x - 0.9, -8.2], [x + Math.sign(x) * 0.5, -11], [x + 0.9, -8.2]], fur, { w: 0.36, edge: 0.22 });
      part(h, [[-2.6, -3.9], [-3.2, -8.8, 0.1, -9.6], [3.2, -8.8, 2.6, -5.6], [1.9, -5.9, 1.8, -6.7], [1.2, -7.6, 0.6, -7], [0.1, -7.8, -0.5, -7.1], [-1.2, -7.4, -1.3, -6.4], [-1.6, -5, -1.4, -4], [-2, -3.6, -2.6, -3.9]], fur, { w: 0.42, edge: 0.3, shine: 0.7 });
      for (const [x, y] of [[-1.8, -7.6], [-0.7, -8.6], [0.9, -8.7], [-2.1, -5.6]]) line(h, [[x, y], [x - 0.3, y + 0.8]], 0.2, darker(fur, 0.4));
    },
    after: (h) => {
      line(h, [[3.1, 0.2], [3.2, -7]], 1.1); line(h, [[3.1, 0.2], [3.2, -7]], 0.58, '#8a6a52');
      glow(h, 3.2, -9, 2.6, '150,225,255', 0.8);
      ink(h, shape([2.2, -7.4], [2.5, -9.6], [3.4, -12], [4.2, -9.4], [4.2, -7.4], [3.2, -6.4]), '#7fd4f6', 0.34, '#2a5a84');
      h.fillStyle = '#e6faff'; h.fill(shape([2.5, -7.4], [2.75, -9.4], [3.3, -11], [3.2, -7]));
      arm(h, [[1.4, -3.9], [2.4, -3.2], [3.1, -3.6]], ['#7f98ac', '#5f86ae', '#4f78a8'][level - 1], '#6b4a36');
    },
  }),
  guard: (g, x, y, level) => lad(g, x, y, { // keeps the door of the Barracks
    coat: town(level), hat: helmet(['#8a6242', '#a3adbd', '#cdd6e1'][level - 1], ['#5e3f28', '#6d7588', BRASS][level - 1]), beard: '#7d4f2e',
    after: (h) => {
      line(h, [[2.8, 0.3], [2.8, -10]], 1.05); line(h, [[2.8, 0.3], [2.8, -10]], 0.55, '#b98a58');
      part(h, [[1.8, -9.8], [2.8, -13], [3.8, -9.8], [2.8, -9]], ['#a2aab8', '#bcc6d3', '#dbe3ec'][level - 1], { w: 0.34, edge: 0.22, shine: 0.85 });
      arm(h, [[1.5, -3.9], [2.2, -3.4], [2.8, -4]], town(level));
    },
  }),
  mage: (g, x, y, level) => { // the keeper of the claw: a robe and hood of the tower's own colors, its eye as a clasp, a claw for a staff
    const robe = ['#766b84', '#6a5a94', '#58498c'][level - 1];
    const trim = ['#9d93aa', '#b7a4d8', BRASS][level - 1];
    soft(g, x + 0.3, y, 3, 1.4, 0.55);
    g.save(); g.translate(x, y); sway(g, x);
    part(g, [[-1.5, -4.9], [0, -5.4, 1.5, -4.9], [1.9, -2.6, 2.6, -0.2], [0, 0.9, -2.6, -0.2], [-1.9, -2.6, -1.5, -4.9]], robe, { round: true, w: 0.42, edge: 0.28 });
    line(g, curve([-2.45, -0.5], [0, 0.5], [2.45, -0.5], 8), 0.55, trim);
    part(g, [[-1.05, -4.6], [1.05, -4.6], [1.2, -0.5], [0, 0.35], [-1.2, -0.5]], town(level), { w: 0.28, edge: 0.2 }); // a stole in the color of the kingdom
    part(g, [[1, -4.7], [2.2, -4.5, 3, -3.4], [2.5, -2.3], [1.2, -3.1]], robe, { w: 0.36, edge: 0.22 });
    // the hood: a lined opening, a point that bends back, and his face in its shade
    part(g, [[-2.3, -4.6], [-2.8, -7.6, -1.5, -9.6], [-0.9, -11, -1.7, -12.6], [1, -11.6, 1.5, -9.2], [2.2, -7.4, 2, -4.6], [0, -3.7, -2.3, -4.6]], robe, { round: true, w: 0.44, edge: 0.32 });
    part(g, [[-1.75, -5], [-2, -7.8, 0.1, -9.2], [2.1, -7.8, 1.8, -5], [0, -4.2, -1.75, -5]], trim, { w: 0.26, edge: 0.18 });
    ink(g, shape([-1.35, -5], [-1.6, -7.4, 0.1, -8.4], [1.7, -7.4, 1.4, -5], [0, -4.4, -1.35, -5]), '#2a1c36', 0.2);
    part(g, oval(0.05, -6, 1.3, 1.35, 14), '#d9a682', { w: 0.18, edge: 0.12, dark: 0.4 });
    for (const [e, d] of [[-0.5, 1], [0.62, -1]]) { glow(g, e, -6.3, 0.75, '255,110,215', 0.5); g.fillStyle = '#3a1838'; g.fill(shape([e - 0.52, -6.3 - d * 0.18], [e, -6.75, e + 0.52, -6.3 + d * 0.18], [e, -5.85, e - 0.52, -6.3 - d * 0.18])); g.fillStyle = '#ffc4f0'; g.fill(ellipse(e, -6.28, 0.27, 0.2)); } // his eyes shine like the crystal
    part(g, [[-1.35, -5.7], [-0.6, -5.2, 0.1, -5.3], [0.8, -5.2, 1.45, -5.7], [1.5, -3.6, 0.1, -2.2], [-1.4, -3.6, -1.35, -5.7]], '#e4dfea', { w: 0.3, edge: 0.18, dark: 0.26 });
    line(g, [[-0.35, -4.5], [-0.1, -3.2]], 0.16, '#8f86a0'); line(g, [[0.55, -4.5], [0.35, -3.3]], 0.16, '#8f86a0');
    part(g, oval(0.1, -5.55, 0.4, 0.34, 10), '#d08e6c', { w: 0.16, edge: 0.1 });
    line(g, [[2.75, 0.2], [2.75, -4], [2.9, -7]], 1.15); line(g, [[2.75, 0.2], [2.75, -4], [2.9, -7]], 0.62, '#6f5a68');
    glow(g, 2.95, -8.4, 2.2, '255,110,212', 0.8);
    ink(g, ellipse(2.95, -8.4, 0.72, 0.85), '#ff86da', 0.26); g.fillStyle = '#ffe2f8'; g.fill(ellipse(2.75, -8.7, 0.25, 0.3));
    for (const s of [-1, 1]) part(g, limbOf(curve([2.95 + s * 0.2, -6.8], [2.95 + s * 1.8, -8], [2.95 + s * 0.5, -10], 6), (q) => 0.5 * (1 - q * 0.9)), trim, { w: 0.28, edge: 0.14 });
    ink(g, ellipse(2.7, -3.2, 0.62), SKIN, 0.28);
    part(g, [[-1, -1.6], [0, -2.5], [1, -1.6], [0, -0.7]], trim, { w: 0.26, edge: 0.14 }); g.fillStyle = '#ff6fd0'; g.fill(ellipse(0, -1.6, 0.42, 0.36)); g.fillStyle = '#5a1450'; g.fill(ellipse(0, -1.6, 0.13, 0.34)); // the eye
    g.restore();
  },
};
