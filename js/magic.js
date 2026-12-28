// What the spells leave on the field: the hedge of a Thorn wall, the pool of a Black hole, the rings of Fury and Banish, the coin over a cursed devil.
import { INK, cel, ellipse, hash, ink, shape } from './paint.js';

const ring = (n, at) => shape(...Array.from({ length: n }, (_, i) => at((i / n) * 6.283, i)));
const on = (a, d) => [Math.cos(a) * d, Math.sin(a) * d];

/** One bush of the hedge, 11 wide and 15 tall, standing on the origin. There are three of them, so a row does not repeat. */
export function bush(g, kind) {
  const lean = [-1, 0.6, 1.4][kind];
  for (const [x, y, tx, ty] of [[-4, -7, -8.2, -10.6], [3.6, -9, 7.8, -12.6], [lean * 0.6, -12, lean * 2.4, -17], [-5, -2.6, -8.8, -3.4], [5, -3.4, 8.8, -5]]) ink(g, shape([x - 1.1, y + 1], [tx, ty], [x + 1.1, y - 0.4]), '#f3e3bd', 0.4); // thorns
  cel(g, shape([-5.6, 1], [-7.4, -3.4, -5.2, -5.8], [-6.4, -9.8, -2.6, -10.8], [-1.6 + lean, -14.6, 1.8 + lean, -13], [5.8, -12, 5, -8.2], [7.6, -5, 5.8, 1], [0, 2.6, -5.6, 1]), ['#5a9a3c', '#6aa842', '#4f8f42'][kind], 1.6, 0.7);
  g.lineCap = 'round';
  for (const [w, c] of [[2, INK], [1, '#8a5638']]) { // the stem winds round it
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(-4.4, 0.6);
    g.bezierCurveTo(1, -3, 6, -4, 2.4, -7.4);
    g.bezierCurveTo(-0.6, -9.6, -3.4, -8, -2.8, -11);
    g.stroke();
  }
  g.lineCap = 'butt';
  for (const [x, y] of [[-1.4, -2.6], [3.6, -4.8], [-1.6, -8.8]]) ink(g, shape([x - 0.8, y], [x + 0.4, y - 2.4], [x + 0.8, y]), '#f3e3bd', 0.25);
  if (kind === 2) return;
  const [x, y] = kind ? [3, -10.4] : [-3.6, -5]; // a rose
  ink(g, ring(10, (a, i) => { const [u, v] = on(a, i % 2 ? 2.4 : 1.9); return [x + u, y + v]; }), '#f7d9ff', 0.4);
  ink(g, shape([x - 1, y + 0.2], [x - 0.4, y - 1.3, x + 0.9, y - 0.8], [x + 1.1, y + 0.7, x - 0.1, y + 0.8]), '#c77df0', 0);
}

/** The pool of a Black hole seen from above, to be turned and flattened. A greedy one that gathers glows like embers. */
export function hole(g, r, gathers) {
  const [rim, arm, glow] = gathers ? ['#c4481e', '#ff9a3a', '#ffe08a'] : ['#5a2a94', '#a05cf0', '#ecd2ff'];
  ink(g, ring(30, (a, i) => on(a, r * (i % 2 ? 0.99 : 0.9))), rim, 0.5);
  ink(g, ellipse(0, 0, r * 0.84), '#2c1244', 0);
  for (let n = 0; n < 5; n++) for (const [color, late, thick] of [[arm, 0, 0.5], [glow, 0.12, 0.16]]) {
    const edge = (side) => Array.from({ length: 13 }, (_, i) => { const t = i / 12; return on(n * 1.257 + late + t * 2.6 + side * thick * (1 - t) * 0.6, r * (0.86 - t * 0.6)); });
    ink(g, shape(...edge(-1), ...edge(1).reverse()), color, 0);
  }
  ink(g, ellipse(0, 0, r * 0.3), '#0a040f', 0.5, glow);
}

/** The ring under a Fury: tongues of fire that lean the way it turns. */
export function furyRing(g, r) {
  g.globalAlpha = 0.18;
  ink(g, ellipse(0, 0, r), '#ff3a1e', 0);
  g.globalAlpha = 1;
  const n = Math.round(r / 2.4);
  const tongue = (i, k) => { // a flame that licks outwards, now this way, now that; no two alike, or the ring looks like a saw
    const [a, tall, lean] = [(i / n) * 6.283, (4.5 + hash(i, 3) * 8.5) * k, (hash(i, 7) - 0.5) * 0.36];
    const wide = (3.4 / n) * k;
    return shape(on(a - wide, r - 4), [...on(a - wide * 1.3, r + tall * 0.4), ...on(a + lean, r + tall)], [...on(a + lean * 0.2 + wide * 0.2, r + tall * 0.45), ...on(a + wide, r - 4)]);
  };
  for (let i = 0; i < n; i++) ink(g, tongue(i, 1), i % 2 ? '#ff5a2e' : '#e23a1c', 0.6, '#7a1c10');
  for (let i = 0; i < n; i++) ink(g, tongue(i, 0.55), '#ffb43a', 0.1, '#ffb43a');
  for (const [w, c] of [[3.4, '#7a1c10'], [2.2, '#ffb43a']]) { g.lineWidth = w; g.strokeStyle = c; g.stroke(ellipse(0, 0, r - 4)); }
}

/** The way back that opens under those who are banished: a gate laid on the ground, its bars all point outwards. */
export function portal(g, r) {
  g.globalAlpha = 0.35;
  ink(g, ellipse(0, 0, r), '#3a7fd8', 0);
  g.globalAlpha = 1;
  for (const [w, c] of [[2.8, INK], [1.5, '#8fd0ff']]) for (const d of [r - 1.6, r * 0.6]) { g.lineWidth = w; g.strokeStyle = c; g.stroke(ellipse(0, 0, d)); }
  for (let i = 0; i < 9; i++) { const a = i * 0.698; ink(g, shape(on(a - 0.16, r * 0.68), on(a, r * 0.9), on(a + 0.16, r * 0.68), on(a, r * 0.74)), '#f2fbff', 0.45); }
  for (let i = 0; i < 3; i++) { // it turns in the middle
    const a = i * 2.094;
    ink(g, shape(on(a, r * 0.54), [...on(a + 0.9, r * 0.5), ...on(a + 1.5, r * 0.14)], [...on(a + 0.7, r * 0.3), ...on(a, r * 0.54)]), '#8fd0ff', 0.4);
  }
  ink(g, ellipse(0, 0, r * 0.13), '#f2fbff', 0.5);
}

export const cursed = (g) => { // a gold piece with a death's head
  ink(g, ellipse(0, 0, 3.6), '#ffc93c', 0.7);
  ink(g, shape([-1.9, -0.6], [-1.8, -2.4, 0, -2.4], [1.8, -2.4, 1.9, -0.6], [1.1, 0.7], [1, 2], [-1, 2], [-1.1, 0.7]), '#7a3c0a', 0);
  ink(g, ellipse(-0.8, -0.5, 0.5), '#ffe58a', 0);
  ink(g, ellipse(0.8, -0.5, 0.5), '#ffe58a', 0);
};
