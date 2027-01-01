// PROTOTYPE - NOT FOR PRODUCTION
// What the game itself draws on the land of painter.js: the smoke over every area that is not yours. forms.js has the buildings.
import { ellipse, hash, ink, line, shape } from '../../../js/paint.js';
import { BIG, MAP1 as M } from './layout.js';
import { ROOM, TAKEN } from './painter.js';

/** Which of the four areas a point belongs to. */
export const nearest = (x, y) => { let [best, d] = [0, 1e9]; M.areas.forEach(({ land }, a) => { for (const [u, v] of land) { const l = (u - x) ** 2 + (v - y) ** 2; if (l < d) [best, d] = [a, l]; } }); return best; };
const west = M.rivers[0];
/** The land on the side of the town, west of the first river: never hidden, never lost. */
export const homeside = (x, y) => { for (let i = 1; i < west.length; i++) { const [a, b] = [west[i - 1], west[i]]; if (y < b[1] || i === west.length - 1) return x < a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]); } return false; };

/** The puffs under the smoke over the areas in `hidden`. */
export function puffs(hidden, x0 = -260, x1 = 1230) {
  const list = [];
  for (let j = 0; j < 28; j++) for (let i = 0; i < 50; i++) {
    const [x, y] = [x0 + i * 32 + (j % 2) * 16 + (hash(i, j * 3 + 1) - 0.5) * 18, -110 + j * 27 + (hash(i * 5 + 2, j) - 0.5) * 14];
    if (x > x1 || homeside(x - 30, y) || (hidden.length === 4 && Math.hypot(x - M.bridges[0][0], (y - M.bridges[0][1]) * 1.25) < 62)) continue;
    if (hidden.includes(nearest(x, y))) list.push([x, y, 19 + hash(i + 40, j + 9) * 12]);
  }
  return list;
}
const [edge, ember, hot, dark, mid, lit] = ['#1a1015', '#c5361a', '#ff8b2b', '#382c36', '#51424f', '#78646f'];
const dot = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
/** Where the smoke lies over the areas in `hidden`: fire on the ground, and heaps of billows [x, y, size, id], the lowest first. It covers no part of what stands on land you hold. */
export function smoke(hidden, list = puffs(hidden)) {
  const has = (x, y) => list.some(([u, v, r]) => ((u - x) / r) ** 2 + ((v - y) / r / 0.86) ** 2 < 1);
  const shown = (x, y) => homeside(x, y) || !hidden.includes(nearest(x, y));
  const boxes = [
    ...TAKEN.map(([kind, x, y]) => [kind, x / BIG, y / BIG]).filter(([kind, x, y]) => (kind === 'bridge' ? shown(x - 40, y) || shown(x + 40, y) : shown(x, y))).map(([kind, x, y]) => { const [w, up, down] = ROOM[kind].map((v) => v / BIG); return [x - w, y - up, x + w, y + down]; }),
    ...M.farms.flatMap(([[x, y], f]) => [[x - 10, y - 10, x + 10, y + 10], ...f.map(([a, b, w, h]) => [a, b, a + w, b + h])]).filter(([a, b, c, d]) => shown((a + c) / 2, (b + d) / 2)),
  ];
  const covers = (x, y, k) => boxes.some(([a, b, c, d]) => x + 42 * k > a - 2 && x - 42 * k < c + 2 && y + 34 * k > b - 2 && y - 33 * k < d + 2);
  const embers = list.filter(([x, y]) => !covers(x, y, 1.9) && [[0, 48], [52, 0], [-52, 0], [0, -48], [-38, 38], [38, 38]].every(([u, v]) => has(x + u, y + v))).map(([x, y, r]) => [x, y, r + 5]);
  const fires = list.filter(([x, y]) => hash(x, y) > 0.5 && !covers(x, y, 1.9) && [[0, 44], [44, 0], [-44, 0], [0, -44]].every(([u, v]) => has(x + u, y + v))).map(([x, y, r]) => [x, y, r * 0.9]);
  const heaps = [];
  for (let j = 0; j < 24; j++) for (let i = 0; i < 32; i++) {
    const [x, y] = [-250 + i * 58 + (j % 2) * 31 + (hash(i, j) - 0.5) * 30, -80 + j * 33 + (hash(j, i + 7) - 0.5) * 14];
    if (homeside(x - 40, y) || !hidden.includes(nearest(x, y))) continue;
    if (hash(i * 3 + 1, j * 5) < 0.13 && [[0, 60], [70, 0], [-70, 0], [0, -60]].every(([u, v]) => has(x + u, y + v))) continue; // a hollow with fire in it
    let k = 1.12 + hash(i + 3, j + 5) * 0.5;
    while (k > 0.5 && covers(x, y, k)) k -= 0.08; // smaller beside a building, or none at all
    if (k > 0.5) heaps.push([x, y, k, i * 31 + j]);
  }
  return { embers, fires, heaps: heaps.sort((p, q) => hash(p[3], 5) - hash(q[3], 5)) };
}
/** One heap of billows from above, lit from the top left, with the fire below it glowing around its edge. */
export function billow(g, x, y, k, id) {
  const lobes = [[-25, 4, 12], [24, 5, 13], [-14, -14, 15], [14, -15, 15], [-9, 17, 14], [12, 18, 13], [0, 1, 18]].map(([u, v, r], n) => [x + (u + (hash(id, n) - 0.5) * 9) * k, y + (v + (hash(n, id) - 0.5) * 8) * k, r * k * (0.9 + hash(id + 9, n) * 0.35)]);
  for (const [w, c] of [[5.4, edge], [4, ember], [2.6, hot]]) for (const [u, v, r] of lobes) dot(g, u, v, r + w, c);
  for (const [u, v, r] of lobes) dot(g, u, v, r + 1.5, edge);
  for (const [u, v, r] of lobes) { dot(g, u, v, r, dark); g.save(); g.beginPath(); g.arc(u, v, r, 0, 7); g.clip(); dot(g, u - r * 0.16, v - r * 0.2, r * 0.9, mid); g.restore(); }
  for (const [u, v, r] of lobes.slice(2)) { // curls of light on the heads that rise highest
    dot(g, u - r * 0.26, v - r * 0.3, r * 0.56, lit); dot(g, u - r * 0.14, v - r * 0.15, r * 0.52, mid);
  }
}
/** A patch of fire from above: tongues of uneven length all around. */
function tongues(g, x, y, r, c) {
  const n = 11; g.fillStyle = c; g.beginPath();
  for (let i = 0; i <= n; i++) {
    const [a, b] = [(i / n) * 6.2832, ((i - 0.62) / n) * 6.2832]; const far = r * (0.82 + hash(Math.round(x) + (i % n), Math.round(y)) * 0.36);
    if (!i) g.moveTo(x + Math.cos(a) * far, y + Math.sin(a) * far); else g.quadraticCurveTo(x + Math.cos(b) * r * 0.58, y + Math.sin(b) * r * 0.58, x + Math.cos(a) * far, y + Math.sin(a) * far);
  }
  g.fill();
}
/** The fire on the ground under the smoke; each spot as large as `size` says. */
export function hellfire(g, { embers, fires }, size = () => 1) {
  for (const [list, c] of [[embers, ember], [fires, hot]]) for (const o of list) { const s = size(o); if (s > 0.02) tongues(g, o[0], o[1], o[2] * s, c); }
}
/** The whole smoke at once, as a still picture. */
export function clouds(g, list, hidden) { const s = smoke(hidden, list); hellfire(g, s); for (const h of s.heaps) billow(g, ...h); }
/** The sign on a cloud that can be tapped: send a squad here. */
export function target(g, x, y) {
  g.fillStyle = 'rgba(20,8,14,.4)'; g.fill(ellipse(x + 4, y + 4, 20));
  ink(g, ellipse(x, y, 19), '#e8452e', 2); for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; const at = (q, d) => [x + Math.cos(a + d) * q, y + Math.sin(a + d) * q]; ink(g, shape(at(17, -0.3), at(24, 0), at(17, 0.3)), '#e8452e', 1.6); } ink(g, ellipse(x, y, 17.4), '#e8452e', 0); ink(g, ellipse(x, y, 14.6), '#fff3e0', 0);
  for (const s of [-1, 1]) { const p = [[x - s * 7.4, y + 7.4], [x + s * 7.4, y - 8]]; line(g, p, 4.4); line(g, p, 2.4, '#8b95a8'); line(g, [[x - s * 7, y + 3.6], [x - s * 2.8, y + 7.4]], 2.6, '#c08a50'); }
}
