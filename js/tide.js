// The causeways of the harbor map: a bar of sand at low tide, posts in shallow water at high tide. Drawn by the game, because the tide moves.
import { hash, ellipse, shape, rect, ink, cel, line, drum } from './paint.js';

/** `wet` runs from 0, lying dry, to 1, covered. The ground under the middle is at 0,0, and it runs up and down the map. */
export function causeway(g, { long, wide }, wet, time) {
  // A strip with crumbling sides. The sand flares where it meets the shore; the shallows end before it.
  const edge = (grow, seed, end = 2) => {
    const side = (s) => Array.from({ length: 15 }, (_, i) => { const v = i / 7 - 1; return [s * (wide + grow + (end > 2 ? -(Math.abs(v) ** 6) * 7 : Math.abs(v) ** 4 * 5) + (hash(i, s + seed) - 0.5) * 3), v * (long - end)]; });
    return shape(...side(1), ...side(-1).reverse());
  };
  const lap = Math.sin(time * 1.6) * 0.6;
  for (const [color, grow] of [['#5bbdd2', 10], ['#8fd6dc', 5.6 + lap], ['#c4eef0', 2.8 + lap]]) { g.fillStyle = color; g.fill(edge(grow, grow | 0, 7)); }
  if (wet < 1) {
    g.globalAlpha = 1 - wet;
    ink(g, edge(0, 5), '#cda667', 0.5, '#8d6236');
    g.fillStyle = '#e6c98e';
    g.fill(edge(-1.6, 7));
    for (let k = 0; k < 16; k++) { // wet hollows and pebbles
      const [x, y] = [(hash(k, 21) - 0.5) * wide * 1.7, (hash(k, 34) - 0.5) * long * 1.8];
      if (k % 3) { g.fillStyle = '#cda667'; g.fill(ellipse(x, y, 1.6 + hash(k, 8) * 1.8, 0.7)); } else ink(g, ellipse(x, y, 1.2, 0.9), '#b9aea0', 0.3);
    }
    g.globalAlpha = 1;
  }
  if (wet > 0) {
    g.globalAlpha = wet;
    g.fillStyle = '#5bbdd2';
    g.fill(edge(2, 5, 4));
    g.fillStyle = '#82d2da';
    g.fill(edge(-2.5, 4, 9));
    g.globalAlpha = wet;
    for (let k = 0; k < 7; k++) { const y = (k / 6 - 0.5) * long * 1.7; const x = Math.sin(time * 0.9 + k * 2) * 2 + (hash(k, 4) - 0.5) * 8; line(g, [[x - 4, y], [x, y - 0.9], [x + 4, y]], 0.8, '#e8fbfa'); }
    g.globalAlpha = 1;
  }
  for (const s of [-1, 1]) for (const v of [-0.8, -0.28, 0.28, 0.8]) { // posts mark the way
    const [x, y] = [s * (wide + 1.6), v * long];
    if (wet > 0.5) { g.fillStyle = '#e8fbfa'; g.fill(ellipse(x, y + 0.4, 2.4, 1)); }
    drum(g, x, y, 1.1, 5.4 - wet * 2.6, '#8a5a34', { deck: '#d9a468' });
  }
}
