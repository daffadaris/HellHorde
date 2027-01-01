// The small buildings that stand about on the maps: houses, slim towers, mills, and what hell leaves of them. Each stands with its middle on x, y.
import { darker, hash, lighter } from './paint.js';
import { DARK, GOLD, raise } from './joinery.js';
import { loft } from './solids.js';
import { along, bar } from './walls.js';

const SCORCHED = { wall: '#6d6065', roof: '#43373f', stone: '#6f6370', light: '#ff8b2b' };
const up = (g, x, y, k, paint, o = {}) => raise(g, paint, { ground: null, x, y, k, ...o });

/** A house `w` by `d`, its ridge along the front or, with `end`, its gable to us. `yaw` turns it. */
export function house(g, x, y, { w = 8, d = 6.4, tall = 4, k = 1, yaw = -0.42, end = false, wall = '#f0dfb6', roof = '#c9573a', light = '#ffd35a', door = true, chimney = true, seed = 1 } = {}) {
  up(g, x, y, k, (S) => {
    const side = yaw < 0 ? S.right(w / 2 + 0.05, 0, 0) : S.left(-w / 2 - 0.05, 0, 0);
    S.box(0, 0, 0, w + 0.5, 0.8, d + 0.5, '#a99a84', { line: 0.3 });
    S.box(0, 0.7, 0, w, tall - 0.7, d, wall);
    if (chimney) S.chimney(w * 0.24, tall, -d * 0.16, end ? 5.4 : 4.6, { w: 1.5, color: '#a5938a' });
    S.gable(0, tall, 0, w, d, (end ? w : d) * 0.56, roof, { axis: end ? 'z' : 'u', wall: lighter(wall, 0.1), rows: 3, cols: Math.max(2, Math.round((end ? d : w) / 2.8)), over: 0.8, ends: 0.6, thick: 0.6 });
    const F = S.front(0, 0, d / 2 + 0.05);
    if (door) S.door(F, w * (end ? 0 : -0.2), 1.9, 3, { frame: null });
    if (end) S.window(F, 0, tall + 0.5, 1.2, 1.4, { light, frame: DARK, cross: false }); else S.window(F, w * 0.22, 1.3, 1.6, 1.6, { light, frame: DARK });
    S.window(side, hash(seed, 3) - 0.5, 1.3, 1.5, 1.6, { light, frame: DARK });
  }, { yaw });
}
const ROOFS = ['#c9573a', '#4a78b8', '#b0483a'];
/** A house of the big map; `roof` is a number or a color. */
export function cottage(g, x, y, roof, burnt, k = 1) {
  house(g, x, y - 1.6 * k, { k: 1.62 * k, wall: burnt ? SCORCHED.wall : undefined, roof: burnt ? SCORCHED.roof : ROOFS[roof] ?? roof, light: burnt ? SCORCHED.light : undefined, seed: Math.round(x) });
}
/** A round tower `h` high with a pointed roof, `r` wide to each side. */
export function turret(g, x, y, h, burnt, roof = '#4a78b8', r = 7.4, k = 1.5) {
  up(g, x, y - 1, k, (S) => {
    const [stone, q, tall] = [burnt ? SCORCHED.stone : '#dcc59a', r / k, h / k / 0.89];
    S.tower(0, 0, 0, q * 0.9, tall - 2, stone, { top: q * 0.8, stones: 5, seed: Math.round(x) });
    S.round(0, tall - 2.6, 0, [[0, q * 0.8], [0.8, q], [3, q]], lighter(stone, 0.16));
    S.slit(S.around(0, 0, 0, q * 0.86, -0.1), 0, tall * 0.42, 2.2);
    S.spire(0, tall + 0.2, 0, q * 1.3, q * 2, burnt ? SCORCHED.roof : roof, { rows: 2, knob: burnt ? null : GOLD });
  });
}
/** A slim square tower of an old family, as in San Gimignano; `roof` gives it a pointed roof instead of battlements. */
export function slimTower(g, x, y, w, h, stone, { burnt = false, roof = null, k = 1, seed = 1, yaw = -0.42 } = {}) {
  up(g, x, y, k, (S) => {
    const [q, tall, color] = [w / k * 0.8, h / k / 0.89, burnt ? SCORCHED.stone : stone];
    S.box(0, 0, 0, q + 0.7, 1.2, q + 0.7, darker(color, 0.12), { line: 0.36 });
    S.box(0, 1.2, 0, q, tall - 1.2, q, color);
    const [F, R] = [S.front(0, 0, q / 2 + 0.05), yaw < 0 ? S.right(q / 2 + 0.05, 0, 0) : S.left(-q / 2 - 0.05, 0, 0)];
    for (let t = 2.4, i = 0; t < tall - 4; t += 3.1, i++) { S.stones(F, q, 2, color, 1, seed + i); S.stones(R, q, 2, darker(color, 0.4), 1, seed + i + 5); }
    for (let t = tall * 0.34, i = 0; t < tall - 4; t += tall * 0.24, i++) S.slit(i % 2 ? R : F, 0, t, 1.8);
    for (const P of [F, R]) S.door(P, 0, q * 0.36, 2.6, { dark: !burnt, color: SCORCHED.light, frame: null });
    const open = tall - 4.2; // the arches under its top
    for (const P of [F, R]) { const A = (s, t, o) => P(s, t + open, o); S.door(A, 0, q * 0.4, 2.8, { dark: true, frame: lighter(color, 0.3) }); }
    if (roof && !burnt) {
      S.box(0, tall, 0, q + 1, 0.9, q + 1, lighter(color, 0.2), { line: 0.4 });
      const e = q / 2 + 0.9;
      S.put(loft([[[-e, tall + 0.9, -e], [-e, tall + 0.9, e], [e, tall + 0.9, e], [e, tall + 0.9, -e]], [[-0.1, tall + 0.9 + q, -0.1], [-0.1, tall + 0.9 + q, 0.1], [0.1, tall + 0.9 + q, 0.1], [0.1, tall + 0.9 + q, -0.1]]]), roof);
    } else { S.box(0, tall, 0, q + 1.2, 1.2, q + 1.2, lighter(color, 0.16), { line: 0.4 }); S.parapet(0, tall + 1.2, 0, q + 1.2, q + 1.2, color, { size: q * 0.34, gap: q * 0.2, high: 1.5 }); }
  }, { yaw });
}
/** A town wall from a to b, `h` high, with battlements on its outer side. */
export function rampart(g, [ax, ay], [bx, by], h, stone, k = 1.4) {
  const way = along({ a: { x: ax, y: ay }, b: { x: bx, y: by } });
  raise(g, (S) => {
    const tall = h / 0.89;
    bar(S, way.P, 0, way.long, 0, tall, -2.2 * k, 2.2 * k, stone, 0.5 * k);
    const n = Math.max(2, Math.round(way.long / 8.4));
    const F = way.face(2.2 * k);
    for (let i = 0; i < n; i++) { const m = ((i + 0.2 + hash(i, way.long) * 0.6) / n) * way.long; const t = tall * (0.2 + hash(i, 3) * 0.45); S.face([F(m - 1.6, t, 0.05), F(m - 1.6, t + 1.7, 0.05), F(m + 1.6, t + 1.7, 0.05), F(m + 1.6, t, 0.05)], i % 3 ? darker(stone, 0.2) : lighter(stone, 0.3), 0.2, darker(stone, 0.5)); }
    for (let i = 0; i < n; i++) { const m = ((i + 0.5) / n) * way.long; bar(S, way.P, m - 2.3, m + 2.3, tall, tall + 3.4, 1, 2.2 * k, lighter(stone, 0.14), 0.5 * k); }
  }, { ground: null, yaw: 0, y: 0 });
}
/** A windmill without its sails: white and tapered, with a cap of shingles. */
export function millHouse(g, x, y) {
  up(g, x, y - 1, 1.15, (S) => {
    S.round(0, 0, 0, [[0, 5.4], [1, 5.3], [1.6, 4.8], [13.6, 3.5], [14.4, 4], [15, 4]], '#f6e8c8');
    const P = S.around(0, 0, 0, 5, -0.15);
    S.door(P, 0, 2.4, 3.8, { frame: '#b7aa98' }); S.window(S.around(0, 0, 0, 4.5, 0.6), 0, 6, 1.5, 1.8);
    S.spire(0, 14.8, 0, 5, 6.4, '#c9573a', { rows: 2 });
  });
}
/** What is left of a farm: two broken walls and the beams of its roof. */
export function farmRuin(g, x, y) {
  up(g, x, y - 1, 1.4, (S) => {
    const wall = (pts, o0, o1) => S.put(loft([o0, o1].map((z) => pts.map(([a, b]) => [a, b, z]))), SCORCHED.wall);
    wall([[-5.4, 0], [-5.4, 5], [-3, 3.4], [-1, 6], [1.6, 2.6], [5.4, 3.6], [5.4, 0]], -3.6, -2.7);
    S.pole([-3.4, 0.4, 2], [1.6, 6.6, -2.4], 0.5, '#3a2c30'); S.pole([2, 0.4, 2.6], [4.6, 5.6, -2.6], 0.5, '#3a2c30');
    S.fire(1.2, 0.2, -0.4, 0.62);
    wall([[-5.4, 0], [-5.4, 6.4], [-4.2, 5], [-3, 5.6], [-1.6, 2.4], [0.4, 1.6], [0.4, 0]], 2.7, 3.6);
    S.face([[-4.4, 1.8], [-4.4, 3.8], [-2.8, 3.8], [-2.8, 1.8]].map(([a, b]) => [a, b, 3.65]), SCORCHED.light, 0.4);
  });
}
