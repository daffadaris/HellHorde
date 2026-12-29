// The head of the giant on the bone fields, as on the big map (js/giants.js). Late in the battle it lifts itself and becomes a gate, so the game draws it instead of the map painter.
import { ellipse, glow, ink } from './paint.js';
import { cranium, headShadow, overgrown } from './giants.js';
import { shade, view } from './solids.js';

const SIZE = 0.43;
const seen = (open) => view(40, -5, 0.7, -0.05, 1, { flip: true, lift: Math.max(0, (open - 0.2) / 0.8) * 0.3, hinge: -40 }); // it looks to the left, at the town
/** Its pictures on the way from asleep to open. */
export const LIFTS = [0, 0.2, 0.36, 0.52, 0.68, 0.84, 1];
/** `open` runs from 0, asleep, over 0.2, when its eyes begin to burn, to 1. Its jaw is at 0,0. Once the land is `healed`, moss grows on it. */
export function skull(g, open, healed) {
  const H = seen(open);
  g.save();
  g.scale(SIZE, SIZE);
  shade(g, headShadow(H));
  if (open > 0.2) { // the way out of hell
    const wide = Math.min(1, (open - 0.2) * 2.4);
    ink(g, ellipse(17, 4, 52 * wide, 23 * wide), '#3a303b', 2, '#1a1219');
    for (const [k, color] of [[0.88, '#a82816'], [0.74, '#ee5a1f'], [0.52, '#ff9a2e'], [0.28, '#ffe27a']]) { g.fillStyle = color; g.fill(ellipse(16, 5, 52 * k * wide, 23 * k * wide)); }
  }
  cranium(g, H, { fire: Math.min(1, open * 3) });
  if (healed) overgrown(g, H);
  g.restore();
}
/** The glow of its fire, at the second `time`. */
export function skullFire(g, open, time) {
  const beat = 0.75 + Math.sin(time * 2.4) * 0.25;
  const [x, y] = seen(open).at([0, 44, 30]);
  glow(g, x * SIZE, y * SIZE, 20, '255,130,40', Math.min(1, open * 3) * 0.55 * beat);
  if (open > 0.2) glow(g, 8, 3, 30, '255,140,40', 0.5 * beat * open);
}
