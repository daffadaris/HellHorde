// PROTOTYPE - NOT FOR PRODUCTION
// What the game itself draws on the land of painter.js: which land belongs to which area, and the sign to attack. forms.js has the buildings.
import { ellipse, hash, ink, line, shape } from '../../../js/paint.js';
import { MAP1 as M } from './layout.js';

/** Which of the four areas a point belongs to. */
export const nearest = (x, y) => { let [best, d] = [0, 1e9]; M.areas.forEach(({ land }, a) => { for (const [u, v] of land) { const l = (u - x) ** 2 + (v - y) ** 2; if (l < d) [best, d] = [a, l]; } }); return best; };
const west = M.rivers[0];
/** The land on the side of the town, west of the first river: never lost. */
export const homeside = (x, y) => { for (let i = 1; i < west.length; i++) { const [a, b] = [west[i - 1], west[i]]; if (y < b[1] || i === west.length - 1) return x < a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]); } return false; };

/** Round patches that together cover the land of the areas in `hidden`: the green spreads patch by patch. */
export function puffs(hidden, x0 = -260, x1 = 1230) {
  const list = [];
  for (let j = 0; j < 28; j++) for (let i = 0; i < 50; i++) {
    const [x, y] = [x0 + i * 32 + (j % 2) * 16 + (hash(i, j * 3 + 1) - 0.5) * 18, -110 + j * 27 + (hash(i * 5 + 2, j) - 0.5) * 14];
    if (x > x1 || homeside(x - 30, y) || (hidden.length === 4 && Math.hypot(x - M.bridges[0][0], (y - M.bridges[0][1]) * 1.25) < 62)) continue;
    if (hidden.includes(nearest(x, y))) list.push([x, y, 19 + hash(i + 40, j + 9) * 12]);
  }
  return list;
}
/** The sign on a place that can be taken: send a company here. */
export function target(g, x, y) {
  g.fillStyle = 'rgba(20,8,14,.4)'; g.fill(ellipse(x + 4, y + 4, 20));
  ink(g, ellipse(x, y, 19), '#e8452e', 2); for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; const at = (q, d) => [x + Math.cos(a + d) * q, y + Math.sin(a + d) * q]; ink(g, shape(at(17, -0.3), at(24, 0), at(17, 0.3)), '#e8452e', 1.6); } ink(g, ellipse(x, y, 17.4), '#e8452e', 0); ink(g, ellipse(x, y, 14.6), '#fff3e0', 0);
  for (const s of [-1, 1]) { const p = [[x - s * 7.4, y + 7.4], [x + s * 7.4, y - 8]]; line(g, p, 4.4); line(g, p, 2.4, '#8b95a8'); line(g, [[x - s * 7, y + 3.6], [x - s * 2.8, y + 7.4]], 2.6, '#c08a50'); }
}
