// The skull of the giant on the bone fields. Late in the battle it opens and becomes a gate, so the game draws it instead of the map painter.
import { hash, darker, ellipse, shape, ink, cel, line, glow, shadow } from './paint.js';

const BONE = '#e6d9b4';
/** `open` runs from 0, asleep, over 0.2, when its eyes begin to burn, to 1. It looks left, its mouth at 0,0. */
export function skull(g, open, time = 0) {
  const gape = Math.max(0, (open - 0.2) / 0.8) * 9; // how far the jaw has dropped
  const beat = 0.75 + Math.sin(time * 2.4) * 0.25;
  shadow(g, 30, 11, 36, 11);
  // The lower jaw lies in the grass, teeth up.
  cel(g, shape([-13, 5 + gape * 0.5], [-9, 11 + gape * 0.6, 8, 11 + gape * 0.4], [30, 10, 44, 5], [47, -4], [38, -6], [30, 1, 8, 3 + gape * 0.3], [-2, 4 + gape * 0.4, -13, 5 + gape * 0.5]), darker(BONE, 0.2), 2.2, 0.8);
  if (gape) { // the way out of hell
    ink(g, shape([-10, 6 + gape * 0.4], [-12, -4], [6, -9], [32, -4], [28, 3], [8, 4 + gape * 0.4]), '#a82816', 0.6, '#1a1219');
    for (const [k, color] of [[0.82, '#ee5a1f'], [0.56, '#ff9a2e'], [0.3, '#ffe27a']]) { g.fillStyle = color; g.fill(ellipse(2, 1.4, 12 * k, (3 + gape * 0.52) * k)); }
    glow(g, 0, 2, 26, '255,140,40', 0.5 * beat * open);
  }
  const tooth = (x, y, h, w = 1.9) => cel(g, shape([x - w, y], [x - w * 0.5, y + h], [x + w * 0.6, y + h * 0.9], [x + w, y]), '#f6edd2', 0.6, 0.5);
  for (const [x, h] of [[-9, 4.4], [-4, 3.4], [1, 3.6], [6, 3], [11, 3]]) tooth(x, 5 + gape * 0.42 + (x + 9) * 0.02, -h);
  // The cranium: a heavy brow, a low dome, cheekbones like handles.
  cel(g, shape([-15, -5], [-15, -10, -10, -13], [-6, -20], [-1, -29, 14, -32], [36, -35, 48, -20], [55, -9, 46, 0], [40, 4, 34, -1], [28, 3, 22, -2], [10, 1, -4, -1], [-13, 1, -15, -5]), BONE, 3.2, 0.9);
  for (const [x, h] of [[-12, 4.6], [-7, 6.8], [-2, 4.2], [3, 4], [8, 3.6], [13, 3.2]]) tooth(x, -1.6 + Math.abs(x) * 0.02, h, x === -7 ? 2.2 : 1.8);
  for (const s of [[20, -30, 17, -43, 4, -49, 8, -38, 11, -31], [34, -30, 38, -44, 52, -50, 48, -38, 43, -27]]) cel(g, shape([s[0], s[1]], [s[2], s[3], s[4], s[5]], [s[6], s[7], s[8], s[9]]), '#cdb98a', 1.6, 0.8); // horns, one tip of them gone
  ink(g, shape([1, -19], [8, -24, 18, -21], [21, -15, 15, -10], [6, -8, 1, -19]), '#241a20', 0.7); // the eye
  ink(g, shape([-9, -12], [-5, -15], [-3.6, -10], [-7, -8.6]), '#241a20', 0.5); // the nose
  line(g, [[-1.6, -16.6], [8, -22.6], [20, -25.4]], 2.4, darker(BONE, 0.42));
  for (const p of [[[33, -32], [30, -25], [34, -21], [31, -15]], [[44, -14], [38, -12], [40, -7]], [[24, -4], [30, -7], [36, -6]]]) line(g, p, 0.7, darker(BONE, 0.55));
  for (const [x, y, r] of [[27, -28, 4], [41, -21, 3], [14, -30.6, 3]]) { g.fillStyle = '#8aa52e'; g.fill(shape(...Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * 6.283; const d = r * (0.75 + hash(i, r * 9) * 0.45); return [x + Math.cos(a) * d, y + Math.sin(a) * d * 0.5]; }))); } // moss
  if (open) {
    glow(g, 10.4, -15.4, 13, '255,130,40', Math.min(1, open * 3) * beat);
    ink(g, ellipse(9.8, -15, 3.4 + open * 1.4, 2.6 + open), '#ff8a1e', 0.4, '#8a2410');
    g.fillStyle = '#ffe27a';
    g.fill(ellipse(9, -15, 1.6 + open * 0.5, 1.3 + open * 0.4));
  }
}
