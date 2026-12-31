// PROTOTYPE - NOT FOR PRODUCTION
// What the game itself draws on the land of painter.js: the smoke over every area that is not yours. forms.js has the buildings.
import { ellipse, hash, ink, line, shadow, shape } from '../../../js/paint.js';
import { MAP1 as M } from './layout.js';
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
const dot = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, r * 0.86, 0, 0, 7); g.fill(); };
/** Where the smoke lies over the areas in `hidden`: fire on the ground, and heaps of billows [x, y, size, id] from back to front. It covers no part of what stands on land you hold. */
export function smoke(hidden, list = puffs(hidden)) {
  const has = (x, y) => list.some(([u, v, r]) => ((u - x) / r) ** 2 + ((v - y) / r / 0.86) ** 2 < 1);
  const shown = (x, y) => homeside(x, y) || !hidden.includes(nearest(x, y));
  const boxes = [
    ...TAKEN.filter(([kind, x, y]) => (kind === 'bridge' ? shown(x - 40, y) || shown(x + 40, y) : shown(x, y))).map(([kind, x, y]) => { const [w, up, down] = ROOM[kind]; return [x - w, y - up, x + w, y + down]; }),
    ...M.farms.flatMap(([[x, y], f]) => [[x - 10, y - 13, x + 18, y + 4], ...f.map(([a, b, w, h]) => [a, b, a + w, b + h])]).filter(([a, b, c, d]) => shown((a + c) / 2, (b + d) / 2)),
  ];
  const covers = (x, y, k) => boxes.some(([a, b, c, d]) => x + 42 * k > a - 2 && x - 42 * k < c + 2 && y + 24 * k + 9 > b - 2 && y - 31 * k < d + 2);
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
  return { embers, fires, heaps: heaps.sort((p, q) => p[1] - q[1]) };
}
/** One heap of billows, lit from the fire below it. */
export function billow(g, x, y, k, id) {
  const lobes = [[-26, 3, 11], [25, 4, 12], [-13, -7, 15], [13, -5, 14], [0, 5, 17], [2, -14, 13]].map(([u, v, r], n) => [x + (u + (hash(id, n) - 0.5) * 9) * k, y + (v + (hash(n, id) - 0.5) * 6) * k, r * k * (0.85 + hash(id + 9, n) * 0.35)]);
  for (const [d, w, c] of [[8.4, 1.6, edge], [8.4, 0, ember], [5, 0, hot]]) for (const [u, v, r] of lobes) dot(g, u, v + d, r + w, c);
  for (const [u, v, r] of lobes) dot(g, u, v, r + 1.7, edge);
  for (const [u, v, r] of lobes) dot(g, u, v, r, dark);
  for (const [u, v, r] of lobes) dot(g, u - 0.6, v - r * 0.2, r * 0.9, mid);
  for (const [u, v, r] of [lobes[2], lobes[3], lobes[5]]) { // light along the top of the largest heads
    g.save(); g.beginPath(); g.ellipse(u, v, r, r * 0.86, 0, 0, 7); g.clip(); dot(g, u, v, r, lit); dot(g, u + r * 0.12, v + r * 0.24, r * 0.98, mid); g.restore();
  }
}
/** The fire on the ground under the smoke; each spot as large as `size` says. */
export function hellfire(g, { embers, fires }, size = () => 1) {
  for (const [list, c] of [[embers, ember], [fires, hot]]) for (const o of list) { const s = size(o); if (s > 0.02) dot(g, o[0], o[1], o[2] * s, c); }
}
/** The whole smoke at once, as a still picture. */
export function clouds(g, list, hidden) { const s = smoke(hidden, list); hellfire(g, s); for (const h of s.heaps) billow(g, ...h); }
/** The sign on a cloud that can be tapped: send a squad here. */
export function target(g, x, y) {
  shadow(g, x + 2, y + 2, 13, 5);
  ink(g, shape([x - 13, y - 2], [x + 13, y - 2], [x, y + 11]), '#e8452e', 1.8);
  ink(g, ellipse(x, y - 15, 19), '#e8452e', 2); ink(g, ellipse(x, y - 15, 14.6), '#fff3e0', 0);
  for (const s of [-1, 1]) { const p = [[x - s * 7.4, y - 7.6], [x + s * 7.4, y - 23]]; line(g, p, 4.4); line(g, p, 2.4, '#8b95a8'); line(g, [[x - s * 7, y - 11.4], [x - s * 2.8, y - 7.6]], 2.6, '#c08a50'); }
}
