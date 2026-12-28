// What the spells leave on the field; what fills a whole circle is in vfx.js. And what shows on a devil that is slowed, brittle, marked or stunned.
import { worn } from './kingdom.js';
import { INK, ellipse, hash, ink, line, shape, strand } from './paint.js';

const on = (a, d) => [Math.cos(a) * d, Math.sin(a) * d];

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

// What a devil has on it. All are drawn for a body half 6 wide.
export const frosted = (g) => { // ice has grown around a pair of feet
  ink(g, shape([-5.6, 0.9], [-5, -1.9], [-3.4, -0.4], [-2.3, -3.4], [-0.6, -0.7], [1, -2], [2, -0.5], [4.2, -3.9], [4.5, -0.6], [6, 0.7], [3.4, 1.7], [0.6, 1.2], [-2.4, 1.9]), '#a9dff7', 0.6, '#2b6f9e');
  for (const [x, h] of [[-2.2, 2.4], [4, 2.8]]) ink(g, shape([x - 0.3, -h], [x + 0.2, 0.5], [x - 1, 0.3]), '#f4fcff', 0.01, '#f4fcff');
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
