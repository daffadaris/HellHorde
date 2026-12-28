// What the spells leave on the field: the hedge of a Thorn wall, the pool of a Black hole; what fills a whole circle is in vfx.js. And what shows on a devil that is slowed, burned by acid, gilded, brittle, marked, stunned or cursed.
import { worn } from './kingdom.js';
import { INK, bend, cel, ellipse, hash, ink, line, shape, strand } from './paint.js';

const ring = (n, at) => shape(...Array.from({ length: n }, (_, i) => at((i / n) * 6.283, i)));
const on = (a, d) => [Math.cos(a) * d, Math.sin(a) * d];

const THORN = '#f6e8c4';
const TANGLES = [ // two stems each: where they come out of the ground, the two points that pull them, where they end
  [[[-6.4, 1.4], [-11, -13], [9, -5], [3.6, -15.6]], [[6.2, 1.4], [11, -9], [-10, -7], [-5.4, -13.4]]],
  [[[-5, 1.4], [6, -5], [-13, -10], [2.6, -15]], [[6.6, 1.4], [-3, -6], [12, -8], [7, -13.6]]],
  [[[-6.6, 1.4], [-6, -19], [10, -17], [6.4, -2.6]], [[3, 1.4], [-11, -4], [3, -10], [-6.6, -15]]],
];
/** One piece of a Thorn wall, standing on the origin: two thick stems wound round each other, all thorns. There are three, so a row does not repeat. */
export function bush(g, kind) {
  TANGLES[kind].forEach((four, n) => {
    const stem = bend(...four);
    for (const [at, side, long] of n ? [[2, 1, 4.6], [5, -1, 5.2], [8, 1, 4.8], [10, -1, 3.6]] : [[2, -1, 4.8], [4, 1, 4.4], [7, -1, 5.4], [10, 1, 4]]) { // each bends towards the tip of its stem
      const [[px, py], [x, y], [qx, qy]] = [stem[at - 1], stem[at], stem[at + 1]];
      const d = Math.hypot(qx - px, qy - py);
      const [ux, uy] = [(qx - px) / d, (qy - py) / d];
      const [ox, oy] = [-uy * side, ux * side];
      ink(g, shape([x - ux * 1.5, y - uy * 1.5], [x + ox * long * 0.7 - ux * 0.6, y + oy * long * 0.7 - uy * 0.6, x + ox * (long + 1) + ux * 1.6, y + oy * (long + 1) + uy * 1.6], [x + ux * 1.5, y + uy * 1.5]), THORN, 0.45);
    }
    cel(g, strand(stem, 4.4, 0.7), n ? '#5d7a35' : '#47592f', 0.9, 0.6);
  });
  for (const [x, y, k] of [[[-7.4, -5.4, -1], [6.8, -11.4, 1]], [[-6, -9, -1], [7.6, -4, 1]], [[7.6, -8.4, 1], [-7.4, -8.6, -1]]][kind]) ink(g, shape([x, y], [x + 1.4 * k, y - 2.8, x + 4.2 * k, y - 2.4], [x + 3 * k, y + 0.8, x, y]), '#8fbf4a', 0.4);
  if (kind === 2) return;
  const [x, y] = kind ? [1.6, -8.6] : [-1.4, -5.6]; // a rose, torn: petals are missing on one side
  for (const [a, far] of [[-2.7, 2.6], [-1.6, 3], [-0.5, 2.5], [0.7, 2.8], [2.1, 1.7]]) ink(g, shape([x + Math.cos(a - 0.7) * 1.3, y + Math.sin(a - 0.7) * 1.3], [x + Math.cos(a - 0.35) * far * 1.3, y + Math.sin(a - 0.35) * far * 1.3, x + Math.cos(a) * far, y + Math.sin(a) * far], [x + Math.cos(a + 0.4) * far * 1.25, y + Math.sin(a + 0.4) * far * 1.25, x + Math.cos(a + 0.7) * 1.3, y + Math.sin(a + 0.7) * 1.3]), '#e0467c', 0.4);
  ink(g, ellipse(x, y, 1.6), '#ff8fb0', 0.3);
  line(g, [[x - 0.8, y + 0.2], [x, y - 0.7], [x + 0.7, y + 0.1], [x, y + 0.6]], 0.45, '#a02458');
}

const DARK = { stone: ['#7d7288', '#6d6278', '#8a7f94'], glow: '#9a54ec', deep: ['#4a2086', '#25104a', '#0b0414'], arm: '#a86af4', light: '#ecd2ff', hand: '#b99af2' };
const HOT = { ...DARK, glow: '#ff8a32', deep: ['#a8341a', '#4a1420', '#14060a'], arm: '#ff9a3a', light: '#ffe08a', hand: '#6f38b8' }; // one that gathers what happens in it glows
const crooked = (r, n, k, salt) => ring(n, (a, i) => on(a + (hash(i, salt) - 0.5) * 0.24, r * k * (0.88 + hash(salt, i) * 0.2)));
/** A Black hole, torn into the ground, `r` wide to each side: slabs that tip in around a pit. */
export function pit(g, r, gathers) {
  const c = gathers ? HOT : DARK;
  ink(g, crooked(r, 21, 0.84, 5), c.deep[1], 0.7);
  const n = 11;
  for (let i = 0; i < n; i++) {
    const [from, to] = [i, i + 1].map((j) => ((j % n) / n + (j === n ? 1 : 0)) * 6.283 + (hash(j % n, 7) - 0.5) * 0.3);
    const [far, near, twist] = [r * (0.9 + hash(i, 8) * 0.1), r * (0.6 + hash(i, 9) * 0.1), (hash(i, 10) - 0.5) * 0.16];
    const mid = (from + to) / 2;
    const slab = shape(on(from + 0.06, far * 0.96), on(mid + twist, far), on(to - 0.06, far * (0.9 + hash(9, i) * 0.07)), on(to - 0.12, near * 1.05), on(mid - twist, near * 0.9), on(from + 0.13, near * 1.02));
    ink(g, slab, c.stone[i % 3], 0.7);
    g.save(); g.clip(slab); // the inner half already leans into the dark
    g.fillStyle = c.deep[0]; g.globalAlpha = 0.55; g.fill(ring(9, (a, j) => on(a, r * (0.75 + (j % 2) * 0.05)))); g.restore();
  }
  ink(g, crooked(r, 17, 0.655, 11), c.glow, 0.7);
  for (const [k, m, color] of [[0.59, 15, c.deep[0]], [0.47, 13, c.deep[1]], [0.3, 9, c.deep[2]]]) { g.fillStyle = color; g.fill(crooked(r, m, k, 11 + m)); }
}
/** What turns in it: torn streaks that wind into the dark. */
export function swirl(g, r, gathers) {
  const c = gathers ? HOT : DARK;
  for (let n = 0; n < 4; n++) {
    const long = 1.5 + hash(n, 3) * 0.9;
    const arc = Array.from({ length: 14 }, (_, i) => { const t = i / 13; return on(n * 1.57 + hash(3, n) * 0.6 + t * long, r * (0.52 - t * 0.36)); });
    g.fillStyle = c.arm; g.fill(strand(arc, r * 0.085, 0.2));
    g.fillStyle = c.light; g.fill(strand(arc.slice(1, 9), r * 0.03, 0.1));
  }
}
/** An arm of shadow that reaches out of the hole to the right, its foot on the origin, 24 tall. `beat` is 0 to 2: it grabs. */
export function claw(g, beat, gathers) {
  const c = gathers ? HOT : DARK;
  const shut = beat / 2;
  const [x, y] = [0.6 + shut * 1.6, -13.6 + shut * 1.6];
  for (const [kx, ky, tx, ty, nx, ny] of [[1.4, -8.4, 7.6, -9, 5.4, -2.4], [6.6, -6.8, 13.6, -2.6, 10, 3], [8.4, -1.6, 13.6, 4.6, 9, 7.6], [2.6, 4, 7.6, 8.4, 4.6, 9]]) { // each finger to its knuckle, on to its nail, and where the tip is once the hand has shut
    const [tipX, tipY] = [x + tx + (nx - tx) * shut, y + ty + (ny - ty) * shut];
    const [ex, ey] = [x + kx + (tipX - x - kx) * 0.4, y + ky + (tipY - y - ky) * 0.4];
    const d = Math.hypot(tipX - ex, tipY - ey) || 1;
    const [ox, oy] = [(-(tipY - ey) / d) * 1.3, ((tipX - ex) / d) * 1.3];
    ink(g, shape([ex + ox, ey + oy], [ex - ox, ey - oy], [(ex + tipX) / 2 - ox * 1.5, (ey + tipY) / 2 - oy * 1.5, tipX, tipY]), c.light, 0.5);
    ink(g, strand([[x, y], [x + kx, y + ky], [ex, ey]], 3.6, 2.8), c.hand, 0.55);
  }
  cel(g, strand(bend([-3, 2.4], [-8, -5], [-5, -11], [x + 1.6, y - 0.6]), 4.2, 6.4), c.hand, 1.1, 0.6);
  for (const t of [-2.6, -5.8]) line(g, [[-6, t], [-4, t - 0.8]], 0.6, c.arm);
}

/** Where a spell will land: a rough ring in its color, `r` wide to each side, with four claws that point to the middle. */
export function aim(g, r, color) {
  g.globalAlpha = 0.2; g.fillStyle = color; g.fill(ellipse(0, 0, r)); g.globalAlpha = 1;
  const n = Math.round(24 + r);
  const edge = (k) => Array.from({ length: n }, (_, i) => on((i / n) * 6.283, r - k * (0.75 + hash(i, 13 + k) * 0.9)));
  const both = new Path2D();
  both.addPath(shape(...edge(0)));
  both.addPath(shape(...edge(1.5)));
  g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 1.5; g.stroke(both);
  g.fillStyle = color; g.fill(both, 'evenodd');
  const [wide, long] = [Math.min(4, 1.4 + r * 0.06), Math.min(15, 2.4 + r * 0.3)];
  for (let i = 0; i < 4; i++) {
    const a = 0.785 + i * 1.571;
    const at = (d, s) => [Math.cos(a) * d - Math.sin(a) * s, Math.sin(a) * d + Math.cos(a) * s];
    ink(g, shape(at(r + 0.9, -wide), [...at(r - long * 0.5, -wide * 0.9), ...at(r - long, wide * 0.5)], [...at(r - long * 0.35, wide * 0.7), ...at(r + 0.9, wide)]), color, 0.75);
    g.fillStyle = '#fff6dc'; g.fill(shape(at(r - 0.6, -wide * 0.55), [...at(r - long * 0.5, -wide * 0.5), ...at(r - long * 0.8, wide * 0.3)], [...at(r - long * 0.45, 0), ...at(r - 0.6, -wide * 0.05)]));
  }
}

const HOLY = ['#ffd45a', '#fff3b8', '#a8640e'];
/** The ghost of a knight who kept a Last oath: his horse rears in gold light. Hind hoof on the origin, looking right, 30 tall. */
export function risen(g) {
  const [main, light, rim] = HOLY;
  const part = (path, color = main) => ink(g, path, color, 0.6, rim);
  part(shape([-7.4, -11], [-13, -12, -12.4, -4.6], [-14.4, -3, -13, 0.4], [-9, -2, -9.4, -6.4], [-8.6, -8.4, -6, -8.6])); // the tail
  part(strand([[4.6, -14.6], [9, -16.4], [9.8, -12.6], [12, -12.4]], 2.8, 1.7)); // forelegs in the air
  part(strand([[4, -13], [8.4, -11.6], [8.2, -8], [10.2, -7]], 2.8, 1.7), light);
  part(strand([[-4.4, -8], [-5.8, -4.4], [-3.4, -2.6], [-4, 0.4]], 4.2, 1.9)); // hind legs
  part(strand([[-3, -8], [0.8, -5.2], [-0.8, -2.4], [0.6, 0.6]], 4.4, 1.9), light);
  part(shape([-8, -8.6], [-8, -14, -3, -14.4], [1, -15.6, 2.4, -20], [3.6, -24.6, 7.6, -25.6], [8, -27.6], [9.4, -25.2], [12.6, -22.6, 13.4, -19.8], [12.4, -18.2], [9.6, -19.4], [8, -18.6, 7.6, -16], [6.6, -11.4, 2.4, -9.4], [-1, -5.4, -5.4, -5.6], [-8, -6, -8, -8.6])); // body, neck and head
  part(shape([2.2, -20], [0.2, -22], [3, -22.6], [2.4, -25], [5.4, -24.8], [6, -27], [7.8, -25.6], [4.4, -22.6, 3.6, -17.4]), light); // the mane flies
  part(shape([-5.6, -13.4], [-7.8, -20.4], [-3.6, -22.4], [0, -20], [0.4, -14.6], [-1, -10.6, 0.6, -8.4], [-2.6, -8], [-4, -11]), light); // the rider
  part(strand([[-1.4, -19.6], [2, -22.4], [1.6, -26.6]], 2.6, 2)); // one hand held up
  part(shape([-5.8, -22], [-6.2, -26.4, -2.8, -27], [0.2, -26.6, 0.2, -23.4], [-0.4, -21.8]));
  line(g, [[-2.6, -24], [0, -23.8]], 0.9, rim);
  part(shape([-3.4, -26.6], [-5.6, -31, -10, -29], [-8.6, -27.4], [-10.6, -25.6], [-6.4, -26]), light); // his plume
}
/** What he leaves: his lance, stuck in the ground. 26 tall. */
export function lance(g) {
  ink(g, shape([1.4, -25], [6, -26.4, 9.6, -23.4], [8, -22], [10, -19.6], [6, -20.6, 1.9, -18.6]), worn('#3f74d6'), 0.5); // a torn pennon
  ink(g, strand([[-0.6, 1], [0.6, -12], [1.9, -27]], 1.9, 1.2), '#f3e6c8', 0.5);
  ink(g, shape([0.8, -26.6], [2.2, -31.4], [3.2, -26.4]), '#ffc93c', 0.45);
  ink(g, shape([-1.8, -8.4], [1.8, -8], [1, -5.2], [-0.8, -5.4]), '#ffc93c', 0.45); // the guard for his hand
  for (const [x, y, k] of [[-2.4, 0.8, 1.6], [2, 1, 1.9], [0, 1.8, 1.4]]) ink(g, shape([x - k, y + 0.6], [x - k * 0.5, y - k], [x + k * 0.7, y - k * 0.7], [x + k, y + 0.6]), '#8a7478', 0.4);
}
/** A leaf of a Blessing, its foot on the origin, 11 tall. */
export function leaf(g) {
  ink(g, shape([0, 0.6], [-4.6, -4.6, -0.6, -11], [4, -5.4, 0, 0.6]), '#6fd04a', 0.55, '#2f6f2a');
  g.fillStyle = '#b4f07a'; g.fill(shape([0, -0.4], [-3.4, -4.8, -0.6, -9.8], [-0.4, -5, 0, -0.4]));
}

export const cursed = (g) => { // a gold piece with a death's head
  ink(g, ellipse(0, 0, 3.6), '#ffc93c', 0.7);
  ink(g, shape([-1.9, -0.6], [-1.8, -2.4, 0, -2.4], [1.8, -2.4, 1.9, -0.6], [1.1, 0.7], [1, 2], [-1, 2], [-1.1, 0.7]), '#7a3c0a', 0);
  ink(g, ellipse(-0.8, -0.5, 0.5), '#ffe58a', 0);
  ink(g, ellipse(0.8, -0.5, 0.5), '#ffe58a', 0);
};

// What a devil has on it. All are drawn for a body half 6 wide.
export const frosted = (g) => { // ice has grown around a pair of feet
  ink(g, shape([-5.6, 0.9], [-5, -1.9], [-3.4, -0.4], [-2.3, -3.4], [-0.6, -0.7], [1, -2], [2, -0.5], [4.2, -3.9], [4.5, -0.6], [6, 0.7], [3.4, 1.7], [0.6, 1.2], [-2.4, 1.9]), '#a9dff7', 0.6, '#2b6f9e');
  for (const [x, h] of [[-2.2, 2.4], [4, 2.8]]) ink(g, shape([x - 0.3, -h], [x + 0.2, 0.5], [x - 1, 0.3]), '#f4fcff', 0.01, '#f4fcff');
};
export const dripping = (g) => { // acid lies on its back and runs down
  ink(g, shape([-4.8, -2.6], [-3.6, -4.4, -1.4, -3.8], [0.6, -5, 2.4, -3.9], [4.6, -3.6, 4.7, -2], [4.7, 0.6, 3.9, 0.6], [3.1, 0.4, 3, -1.4], [2.2, -1.9, 1.5, -1.2], [1.4, 3.6, 0.5, 3.6], [-0.5, 3.4, -0.4, -1], [-1.1, -1.7, -1.8, -1.2], [-2, 1.4, -2.8, 1.4], [-3.6, 1.2, -3.4, -1.2], [-4.4, -1.4, -4.8, -2.6]), '#a8e83a', 0.6, '#3f6a10');
  ink(g, shape([-3.4, -2.7], [-2.2, -3.6, -0.6, -2.9], [-2, -2.8, -3.4, -2.7]), '#efffc0', 0.01, '#efffc0');
  ink(g, shape([3.8, 1.9], [4.9, 4, 3.8, 4.2], [2.7, 4, 3.8, 1.9]), '#a8e83a', 0.5, '#3f6a10');
};
export const gilded = (g) => { // leaf gold sticks to it in torn pieces
  for (const f of [[[-5, -1.6], [-3.4, -3.6], [-1.6, -3], [-1.9, -1.4], [-3.4, -0.2]], [[0.2, -3.6], [2.6, -5], [4.2, -3.6], [2.6, -2.4], [1.4, -2.8]], [[-1.6, 1.4], [0.2, -0.8], [3, -0.2], [2, 1.6], [0.4, 3.4]], [[3.6, 1.6], [5, 0.8], [5, 3], [4, 3.2]]]) {
    ink(g, shape(...f), '#ffc93c', 0.45, '#7a4a0a');
    ink(g, shape(f[0], f[1], [(f[1][0] + f[2][0]) / 2, (f[1][1] + f[2][1]) / 2]), '#fff0b0', 0.01, '#fff0b0');
  }
};
export const cracked = (g) => { // it is about to fall to pieces: two gaps with a pale edge
  for (const l of [[[-1.4, -5.2], [-0.8, -3], [-2.6, -1.9], [-1.5, 0.1], [-3.4, 1.7], [-2.6, 4.2]], [[-2.6, -1.9], [-4.8, -2.3]], [[3.4, -4], [2, -2.4], [3.1, -0.8], [1.2, 0.8], [2.4, 2.4], [1.7, 4.6]], [[1.2, 0.8], [-0.4, 1.5]]]) { line(g, l, 1.7, '#d9b4ff'); line(g, l, 0.9, INK); }
};
export const clawed = (g) => { // three cuts across it: the Spotters show whom to hit
  for (const [x, y, s] of [[-3, 0.5, 0.75], [0, 0, 1], [3.1, 0.4, 0.7]]) ink(g, shape([x + 2.2 * s, y - 5 * s], [x + 1.5 * s, y + 0.6 * s, x - 2.2 * s, y + 5 * s], [x - 1.5 * s, y - 0.8 * s, x + 2.2 * s, y - 5 * s]), '#ff5a3c', 0.6);
};
export const star = (g) => ink(g, shape(...Array.from({ length: 10 }, (_, i) => on(i * 0.628 - 1.571, i % 2 ? 1.3 : 3))), '#ffe27a', 0.8);
export const hurled = (g) => { // the rock of a Scorpion: dark, and still glowing inside
  ink(g, shape([-3.8, 0.4], [-2.9, -1.8], [-1.2, -2.4], [0.2, -3.9], [2.6, -2.6], [2.9, -0.6], [3.9, 0.9], [2, 3.3], [-1.6, 3.1]), '#66201a', 0.8);
  for (const l of [[[-2.8, -0.8], [-1.2, 0.2], [0.2, -0.5], [1.2, 0.9], [2.9, 1]], [[0.2, -0.5], [0.8, -2.6]]]) line(g, l, 0.85, '#ffd98a');
};
