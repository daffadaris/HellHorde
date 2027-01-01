// PROTOTYPE - NOT FOR PRODUCTION
// Outposts and mines as solid things: every part is a form in space (js/solids.js), painted in four flat tones with a thick line.
// They are modelled about 100 wide and drawn at SIZE. Points are [x, h, z]: to the right, up, and towards us.
import { darker, ellipse, hash, ink, lighter, line, shape } from '../../../js/paint.js';
import { SCORCHED, STONE as S, ground as soil } from './look.js';
import { IRON, raise } from '../../../js/joinery.js';
import { LINE, hollow, loft, poly, shade, solid, tube, view } from '../../../js/solids.js';

const SIZE = 0.53;
const slab = (x, z, w, d, h) => [[x - w / 2, h, z - d / 2], [x + w / 2, h, z - d / 2], [x + w / 2, h, z + d / 2], [x - w / 2, h, z + d / 2]];
/** A block from h0 to h1; `top` is how much narrower it is above. */
const box = (x, z, w, d, h0, h1, top = 1) => loft([slab(x, z, w, d, h0), slab(x, z, w * top, d * top, h1)]);
/** A round or cornered thing standing at x, z: a list of [radius, height]. */
const turned = (x, z, list, n = 16, round = true) => loft(list.map(([r, h]) => Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * Math.PI * 2; return [x + Math.cos(a) * r, h, z + Math.sin(a) * r]; })), round);
const lump = (x, z, r, h, seed, foot = 0) => loft([[1, 0], [1.06, 0.38], [0.74, 0.8], [0.24, 1]].map(([k, t], j) => Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * 6.2832 + seed; const s = r * k * (0.82 + hash(i + j * 7, seed * 9) * 0.36); return [x + Math.cos(a) * s, foot + h * t, z + Math.sin(a) * s]; })));
const prism = (x, z, r, h, lean = 0, tilt = 0, foot = 0) => loft([[0.8, 0], [1.1, 0.68], [0.08, 1]].map(([k, t]) => Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * 6.2832 + 0.4; return [x + Math.cos(a) * r * k + lean * h * t, foot + h * t, z + Math.sin(a) * r * k + tilt * h * t]; })));
const ring = (x, h, z, R, thick, deep, n = 28) => loft(Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * 6.2832; return [[R, -deep / 2], [R + thick, -deep / 2], [R + thick, deep / 2], [R, deep / 2]].map(([r, d]) => [x + Math.cos(a) * r, h + Math.sin(a) * r, z + d]); }));
const roof = (x, z, w, d, h0, h1, back = w) => loft([-1, 1].map((s) => [[x + s * w / 2, h0, z + d / 2], [x + s * w / 2, h0 - 3, z + d / 2 + 0.5], [x + s * w / 2, h0 - 3, z - d / 2], [x + s * w / 2, h0, z - d / 2], [x + s * back / 2, h1, z]]));

/** Stones on an upright face at depth z: some lighter, some darker, each with a lit edge above and a dark one below. */
function stones(g, V, list, color, z) {
  for (const [x, h, w, t] of list) {
    const p = [[x, h, z], [x + w, h, z], [x + w, h + t, z], [x, h + t, z]].map(V.at);
    g.fillStyle = darker(color, 0.4); g.fill(poly(p.map(([a, b]) => [a + 0.4, b + 1.5])));
    g.fillStyle = hash(x, h) > 0.45 ? lighter(color, 0.24) : darker(color, 0.1); g.fill(poly(p));
    line(g, [p[3], p[2]], 1.1, lighter(color, 0.62));
  }
}
const cloth = (g, V, x, h, z, w, long, color, mark) => { // a banner hung on a wall
  const p = [[x - w / 2, h, z], [x + w / 2, h, z], [x + w / 2, h - long, z], [x, h - long * 0.74, z], [x - w / 2, h - long, z]].map(V.at);
  ink(g, poly(p), color, 1.8, LINE);
  const q = [[x - w / 2, h, z], [x - w * 0.16, h, z], [x - w * 0.16, h - long * 0.8, z], [x - w / 2, h - long, z]].map(V.at); g.fillStyle = lighter(color, 0.24); g.fill(poly(q));
  const [a, b] = V.at([x, h - long * 0.36, z]); if (mark) ink(g, ellipse(a, b, w * 0.24, w * 0.26), mark, 1, LINE);
  line(g, [V.at([x - w / 2 - 2, h, z]), V.at([x + w / 2 + 2, h, z])], 4.2, LINE); line(g, [V.at([x - w / 2 - 2, h, z]), V.at([x + w / 2 + 2, h, z])], 2, '#d3a468');
};
const flag = (g, V, x, h, z, long, color, k = 1) => {
  const [[a, b], [c, d]] = [V.at([x, h, z]), V.at([x, h + long, z])];
  line(g, [[a, b], [c, d]], 5, LINE); line(g, [[a, b], [c, d]], 2.4, '#d3a468');
  const f = (p) => p.map((q) => q.map((v, i) => (i % 2 ? d + v * k : c + v * k)));
  ink(g, shape(...f([[1, 1], [14, -4, 30, 5], [24, 12], [31, 21], [16, 13, 1, 19]])), color, 2, LINE);
  g.fillStyle = lighter(color, 0.3); g.fill(shape(...f([[2, 2.4], [13, -1.6, 26, 5.4], [23, 9], [13, 4, 2, 8]])));
  ink(g, ellipse(c, d, 2.6), '#ffd35a', 1.2, LINE);
};
const fire = (g, x, y, k) => { for (const [s, c, o] of [[1, '#d3331a', 1.8], [0.68, '#ff8b2b', 0], [0.36, '#ffe27a', 0]]) ink(g, shape([x - 11 * k * s, y], [x - 17 * k * s, y - 12 * k * s, x - 8 * k * s, y - 24 * k * s], [x - 6 * k * s, y - 16 * k * s], [x - 3 * k * s, y - 28 * k * s, x + 2 * k * s, y - 40 * k * s], [x + 3 * k * s, y - 24 * k * s, x + 7 * k * s, y - 18 * k * s], [x + 9 * k * s, y - 24 * k * s], [x + 17 * k * s, y - 10 * k * s, x + 11 * k * s, y]), c, o, '#5c1410'); };
const ground = (g, rx, ry, ...earth) => { g.save(); g.translate(0, 2); soil(g, rx, ry, earth, 1.9); g.restore(); };
const model = (draw, size = SIZE) => (g, x, y, ...rest) => { g.save(); g.translate(x, y); g.scale(size, size); draw(g, view(0, 0, 0), ...rest); g.restore(); };

const STONES = S; const STONE = S.wall;
const WOOD = '#b0763c';
const BLACK = '#5a4a57'; const BONE = '#d8c8a6'; const CHAR = '#6b4a3a';
const skull = (g, V, x, h, z, k) => { const [u, v] = V.at([x, h, z]); const P = (a, b) => [u + a * k, v - b * k];
  ink(g, shape(P(-6, -9), P(-6.6, -3.4), [...P(-12, -2), ...P(-12, 4)], [...P(-11, 12.6), ...P(0, 12.6)], [...P(11, 12.6), ...P(12, 4)], [...P(12, -2), ...P(6.6, -3.4)], P(6, -9)), BONE, 2, LINE);
  g.fillStyle = lighter(BONE, 0.45); g.fill(ellipse(...P(-3, 7), 5.4 * k, 3 * k));
  for (const s of [-1, 1]) { ink(g, shape(P(s * 1.6, -1), P(s * 3, 4), P(s * 8.6, 4.4), P(s * 7.6, -1.4)), '#2a0d10', 0); g.fillStyle = '#ffb02e'; g.fill(ellipse(...P(s * 4.8, 1.2), 1.7 * k)); }
  for (const a of [-3, 0, 3]) line(g, [P(a, -5), P(a, -9)], 1.3, LINE); };
const crack = (g, V, pts, w = 3) => { const p = pts.map(V.at); line(g, p, w, '#c5361a'); line(g, p, w * 0.45, '#ffb347'); };
/** Boards: lines up the front of a box. */
const boards = (g, V, x, z, w, d, h0, h1, n, color) => { for (let i = 1; i < n; i++) { const u = x + (i / n - 0.5) * w; line(g, [V.at([u, h0 + 0.8, z + d / 2]), V.at([u, h1 - 0.8, z + d / 2])], 1.1, color); } };
const door = (g, V, w, high, z, hell, h0 = 0) => hollow(g, V, [[-w, h0, z], [-w, h0 + high * 0.6, z], [-w * 0.62, h0 + high * 0.9, z], [0, h0 + high, z], [w * 0.62, h0 + high * 0.9, z], [w, h0 + high * 0.6, z], [w, h0, z]], 4, hell ? '#3a1c1c' : '#5b3a20', hell ? '#ff7a22' : '#8a5a2e', (h) => {
  if (hell) { ink(h, ellipse(...V.at([0, h0, z]), w * 0.8, high * 0.5), '#ffcf4a', 0); return; }
  for (const x of [-w * 0.45, 0, w * 0.45]) line(h, [V.at([x, h0, z - 3]), V.at([x, h0 + high, z - 3])], 1, '#54351c'); line(h, [V.at([-w, h0 + high * 0.3, z - 3]), V.at([w, h0 + high * 0.3, z - 3])], 2, '#8b95a8'); line(h, [V.at([-w, h0 + high * 0.66, z - 3]), V.at([w, h0 + high * 0.66, z - 3])], 2, '#8b95a8'); }, 2);
const bell = (g, x, y, k, color, tilt = 0) => { g.save(); g.translate(x, y); g.rotate(tilt); g.scale(k, k);
  ink(g, ellipse(0, 18.4, 3.4, 3), darker(color, 0.45), 1.8, LINE);
  ink(g, shape([-12.6, 17], [-8, 12, -8, 5], [-8, -6, 0, -6], [8, -6, 8, 5], [8, 12, 12.6, 17]), color, 2, LINE);
  g.fillStyle = lighter(color, 0.5); g.fill(shape([-7, 12.6], [-5.4, 7, -5, 1], [-3.4, -2.6, -1.6, -2], [-2.4, 6, -3.4, 12.6]));
  line(g, [[-10.4, 14.2], [10.4, 14.2]], 2, darker(color, 0.26)); g.restore(); };
/** A pointed roof on a square tower that flares out at its foot, with shingles. `w` and `d` are its eaves, `tall` its height. */
function hood(S, h, w, d, tall, color) {
  const at = [[1, 0], [0.62, 0.3], [0.02, 1]].map(([q, t]) => [(w / 2) * q, h + tall * t, (d / 2) * q]);
  S.put(loft([[w * 0.49, h - 0.7, d * 0.49], ...at].map(([a, b, c]) => [[-a, b, -c], [a, b, -c], [a, b, c], [-a, b, c]])), color);
  for (const [lower, upper, rows, cols, seed] of [[at[0], at[1], 1, 6, 1], [at[1], at[2], 3, 4, 2]]) {
    const side = (place) => (a, b) => { const [x, y, z] = lower.map((v, i) => v + (upper[i] - v) * b); return place(x * (a * 2 - 1), y, z, x, z * (a * 2 - 1)); };
    const [run, rise] = [lower[2] - upper[2], upper[1] - lower[1]];
    S.shingles(side((u, y, z) => [u, y, z]), [0, run, rise], color, rows, cols, seed);
    for (const e of [-1, 1]) S.shingles(side((_, y, z, x, v) => [x * e, y, -v]), [rise * e, run, 0], color, rows, cols, seed + 4);
  }
}
/** An outpost: a stone tower with a bell that warns of an attack. While hell holds it, its roof is burnt away, a fire stands in it behind a skull, and the bell lies on the ground. */
export const outpost = model((g, _, hell, yaw = -0.42) => {
  const m = yaw < 0 ? 1 : -1; // on which side its other wall shows
  const shade2 = (c, k) => (m > 0 ? darker(c, k) : c);
  const [stone, wood, blue] = [hell ? BLACK : STONE, hell ? CHAR : WOOD, '#3f86e0'];
  raise(g, (S) => {
    const [V, h] = [S.V, S.g];
    S.box(0, 0, 0, 12.4, 2.4, 11.4, darker(stone, 0.06), { top: 0.95 });
    S.box(0, 2.4, 0, 10.4, 8.2, 9.4, stone, { top: 0.92 });
    const beside = (out, h) => (m > 0 ? S.right(out, h, 0) : S.left(-out, h, 0));
    const [F, R] = [S.front(0, 0, 5), beside(5.1, 0)];
    blocks(h, (q, t) => S.at(F(q - 5.1 + t * 0.04, t, -0.28 - (t - 2.4) * 0.04)), 10, 2.4, 9.6, 1.9, 3, 4, 2); blocks(h, (q, t) => S.at(R(q - 4.6, t, 0.1 - (t - 2.4) * 0.05)), 9.2, 2.4, 9.6, 1.9, 3, 9, 2);
    S.slit(R, -0.6, 5, 2.8);
    for (const [u, z] of [[-4, 5.1], [0, 5.1], [4, 5.1]]) S.box(u, 9.2, z, 1.1, 1.6, 1.7, wood, { line: 0.34 });
    for (const z of [-3.2, 0.6]) S.box(5.5 * m, 9.2, z, 1.7, 1.6, 1.1, wood, { line: 0.34 });
    S.box(0, 10.6, 0, 12.8, 1.2, 11.8, lighter(wood, 0.1));
    const [e, y] = [[5.7, 5.2], 11.8];
    const post = (u, z, tall) => (hell ? S.spike([u, y, z], [u * 1.03, y + tall, z], 0.95, wood) : S.box(u, y, z, 1.25, 9.4, 1.25, wood, { line: 0.4 }));
    post(-e[0], -e[1], 9.4); post(e[0], -e[1], 5.4);
    if (hell) { const [a, b] = S.at([0, y, 0.6]); fire(h, a, b, 1.3); }
    else {
      S.box(0, 18.9, 3, 11.4, 1.3, 1.5, darker(wood, 0.1)); // the beam the bell hangs from, with its iron straps
      for (const u of [-1.3, 1.3]) S.box(u, 18.7, 3, 0.6, 1.6, 1.7, IRON, { line: 0.28 });
      const [a, b] = S.at([0, 16.9, 3]); bell(h, a, b, 0.98, '#f2b632');
    }
    const fence = (P, w, n, color) => { S.face([P(-w / 2, 0), P(-w / 2, 1.9), P(w / 2, 1.9), P(w / 2, 0)], darker(color, 0.5), 0.3); S.rail(P, w, 1.9, n, color); };
    fence(beside(6, y), 10, 3, shade2(wood, 0.24)); fence(S.front(0, y, 5.5), 11, 4, lighter(wood, 0.16));
    post(-e[0], e[1] + 0.2, 5); post(e[0] + 0.1, e[1] + 0.2, 7.4);
    if (!hell) { hood(S, 21, 15.4, 14.4, 7.6, '#3f7fd0'); S.flag(0, 28, 0, 3.4, blue, { long: 5.2 }); }
    const A = S.front(0, 0, 5.75);
    S.box(0, 0, 6.5, 5, 0.6, 2, lighter(stone, 0.1), { line: 0.36 });
    S.door(A, 0, 4, 5, hell ? { dark: true, frame: darker(stone, 0.3) } : { frame: lighter(stone, 0.34) });
    if (hell) S.face([A(-1.5, 0.1), A(-1.5, 2.6), A(0, 4), A(1.5, 2.6), A(1.5, 0.1)].map(([a, b, c]) => [a, b, c + 0.1]), '#ff8a22', 0.2, '#ffcf4a');
    for (const s of [-1, 1]) S.banner(S.front(0, 0, 5.1), s * 3.5, 9, 2.3, 5.4, hell ? '#d23b2a' : blue);
    S.banner(beside(5.3, 0), 2.6, 9, 2.3, 5.4, shade2(hell ? '#d23b2a' : blue, 0.22));
    if (hell) {
      const M = S.facing(0, 12.4, 6.6);
      for (const s of [-1, 1]) solid(h, V, tube([[4.6, -0.6], [8, 0.6], [9.6, 4], [8.4, 8]].map(([a, b]) => M(s * a, b)), (t) => 1.6 * (1 - t) ** 0.8 + 0.1, 10), BONE, 2.2);
      skull(h, V, ...M(0, 0), 1.16);
      const c = S.front(0, 0, 5.2); crack(h, V, [c(-0.3, 8.8), c(0.9, 7.6), c(-0.6, 6.4), c(0.4, 5.4)], 2.6);
    }
  }, { ground: null, k: 4.4, x: -2, y: -1, yaw });
  const V = view(0, 0, 0); const rock = hell ? '#4a3c48' : S.pale;
  for (const [x, z, r] of [[-46, 18, 7], [-39, 29, 5]]) solid(g, V, lump(x, z, r, r * 1.3, x), rock, 1.5);
  if (hell) { const [x, y] = V.at([45, 6, 34]); g.fillStyle = 'rgba(28,12,20,.34)'; g.fill(ellipse(x + 3, y + 7, 14, 5)); bell(g, x + 4, y - 2, 0.85, '#a98548', 1.95); } else solid(g, V, lump(44, 26, 7, 9, 44), rock, 1.5);
}, 0.58);

const ORE = { gold: '#f5b52a', iron: '#c4623a', crystal: '#bd72ee' };
const heap = (g, V, x, z, kind, k = 1) => { // what lies ready to be carried off
  if (kind === 'crystal') { for (const [u, w, r, h, l] of [[-7, -3, 4, 15, -0.3], [7, -3, 4, 14, 0.3], [0, 0, 5, 21, 0], [4, 5, 3, 9, 0.3], [-5, 5, 3, 9, -0.3]]) solid(g, V, prism(x + u * k, z + w * k, r * k, h * k, l), ORE[kind], 1.5); return; }
  for (const [u, w, r, f] of [[-8, -2, 6, 0], [8, -2, 6, 0], [0, -5, 6, 0], [-3, 5, 6, 0], [6, 6, 4.6, 0], [0, 0, 6, 7]]) solid(g, V, lump(x + u * k, z + w * k, r * k, r * 1.4 * k, u + 9, f * k), ORE[kind], 1.4);
};
/** Rock with ore in it, where nobody digs yet. */
export const deposit = model((g, V, kind, burnt) => {
  const rocks = [[-20, -10, 17, 25], [18, -12, 18, 30], [-1, -16, 17, 36], [26, 8, 12, 15], [-27, 10, 12, 14]];
  shade(g, rocks.map(([x, z, r, h], i) => [V, lump(x, z, r, h, i + 1)]));
  const rock = burnt ? '#7a6d78' : '#9c948f';
  rocks.slice(0, 3).sort((a, b) => a[1] - b[1]).forEach(([x, z, r, h], i) => solid(g, V, lump(x, z, r, h, i + 1), rock, 2));
  if (kind === 'crystal') { for (const [x, z, r, h, l] of [[-14, -2, 6, 27, -0.3], [13, -2, 6, 28, 0.32], [0, 4, 9, 44, 0.02]]) solid(g, V, prism(x, z, r, h, l), ORE.crystal, 1.9); } else for (const [x, z, r, f] of [[-20, 4, 6, 5], [-8, -2, 6.4, 18], [6, 0, 7, 9], [20, 0, 6.4, 14], [14, 4, 5, 2], [-3, 8, 5.6, 0]]) solid(g, V, lump(x, z, r, r * 1.5, x + 30, f), ORE[kind], 1.6);
  for (const [x, z, r, h] of rocks.slice(3)) solid(g, V, lump(x, z, r, h, x + 40), rock, 1.8);
  if (kind === 'crystal') solid(g, V, prism(15, 16, 4, 14, 0.3), ORE.crystal, 1.5); else { solid(g, V, lump(9, 18, 6, 8, 2.2), ORE[kind], 1.5); solid(g, V, lump(-13, 17, 5, 7, 3.1), ORE[kind], 1.5); }
});

/** Gold: a stamp mill. The river turns the wheel, the wheel lifts the stamps that crush the ore. */
export const mill = model((g, _, yaw = -0.36) => {
  raise(g, (S) => {
    const wall = '#e6cfa2';
    const [u, w, d] = [5, 11, 9.4];
    S.box(u, 0, 0, w + 0.8, 3.4, d + 0.6, STONES.dark);
    const beside = (out) => (yaw < 0 ? S.right(u + w / 2 + out, 3.4, 0) : S.left(u - w / 2 - out, 3.4, 0));
    if (yaw < 0) S.stones(S.right(u + w / 2 + 0.5, 0, 0), d, 2.6, darker(STONES.dark, 0.3), 4, 3);
    S.box(u, 3.4, 0, w, 4.6, d, wall);
    { const R = beside(0.05); S.brace(R, [-d / 2 + 0.5, 0], [-d / 2 + 0.5, 4.6], 1); S.brace(R, [d / 2 - 0.5, 0], [d / 2 - 0.5, 4.6], 1); S.window(R, 0, 1.2, 2, 2); }
    
    S.gable(u, 8, 0, w, d, 6.4, '#b5533a', { axis: 'z', wall, over: 1.8, ends: 1.2, thick: 0.9, rows: 3, cols: 4, sag: 0.8, trim: '#d19a5c' });
    const F = S.front(u, 0, d / 2 + 0.1);
    // the open bay with its three stamps
    const bay = (a, b, c, e) => [F(a, b), F(a, e), F(c, e), F(c, b)];
    S.face(bay(-3, 1, 4.2, 7.4), '#33201a', 0.4);
    for (const [x, up] of [[-1.7, 0.2], [0.6, 1.7], [2.9, 0.6]]) { S.face(bay(x - 0.5, 3.4 + up, x + 0.5, 7.4), '#d3a468', 0.26); S.face(bay(x - 0.95, 1.6 + up, x + 0.95, 3.6 + up), '#aeb7c6', 0.34); }
    for (const x of [-3.6, 4.8]) S.box(u + x, 0.2, d / 2 + 0.5, 1.3, 7.8, 1.3, WOOD, { line: 0.4 });
    S.box(u + 0.2, 7.4, d / 2 + 0.6, 12.4, 1.3, 1.3, lighter(WOOD, 0.12), { line: 0.4 });
    S.window(F, 0, 9.4, 2, 2, { frame: '#8f5c34' });
    // the wheel on its axle, half in the stream
    const [x, h, z] = [-7.6, 5.4, 5.6]; const R = 4.4;
    { const [a, b] = S.at([x, 0, z + 0.6]); const c = S.g; ink(c, ellipse(a - 5, b + 1, 22, 6.4), '#dff3ea', 0); c.fillStyle = '#7cc7c6'; c.fill(ellipse(a - 5, b + 1.8, 17, 4.2)); }
    S.put(tube([[x, h, 2], [x, h, z + 1.6]], () => 0.9, 10), '#8b95a8', 0.4);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI + 0.2; const q = [Math.cos(a) * (R + 0.4), Math.sin(a) * (R + 0.4)]; S.put(tube([[x - q[0], h - q[1], z], [x + q[0], h + q[1], z]], () => 0.52, 6), '#a06a36', 0.34); }
    S.put(ring(x, h, z, R, 1.3, 2.8), WOOD);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.2832 + 0.1; const [tx, th] = [Math.cos(a), Math.sin(a)]; const c = [x + tx * (R + 1.5), h + th * (R + 1.5)]; S.put(loft([-1.8, 1.8].map((o) => [[-0.8, -0.44], [1.1, -0.44], [1.1, 0.44], [-0.8, 0.44]].map(([m, n]) => [c[0] + tx * m - th * n, c[1] + th * m + tx * n, z + o]))), '#d39c60', 0.32); }
    S.put(tube([[x, h, z + 1.2], [x, h, z + 2.6]], () => 1.25, 10), '#aeb7c6', 0.4);
  }, { ground: null, k: 4, yaw, x: 0, y: -4 });
  heap(g, view(0, 0, 0), 34, 30, 'gold', 1.1);
});

/** Iron: a furnace of brick. Ore and charcoal go in above, the iron runs out at the foot. */
export const furnace = model((g, _, yaw = -0.3) => {
  const V = view(0, 0, yaw);
  const B = '#b9603f';
  const shed = roof(33, -8, 42, 40, 33, 48, 34);
  const stack = [turned(-12, -4, [[31, 0], [29, 9]]), turned(-12, -4, [[27, 9], [19, 58]]), turned(-12, -4, [[23, 57], [23, 65]])];
  shade(g, [...stack, shed].map((f) => [V, f]));
  for (const [x, z] of [[18, -22], [50, -22]]) solid(g, V, box(x, z, 5, 5, 0, 34), WOOD, 1.6);
  solid(g, V, box(34, 4, 11, 9, 0, 9, 0.8), '#7a4d2b', 1.7); solid(g, V, box(34, 4, 21, 10, 9, 16, 1.06), '#8b95a8', 1.7); // the anvil
  for (const [x, z] of [[16, 9], [50, 9]]) solid(g, V, box(x, z, 5, 5, 0, 34), WOOD, 1.6);
  solid(g, V, shed, '#8f6a45', 2);
  for (const t of [0.34, 0.68]) line(g, [V.at([33 - 20, 33 + 15 * t, -8 + 20 * (1 - t)]), V.at([33 + 20, 33 + 15 * t, -8 + 20 * (1 - t)])], 1.4, '#5c3f26');
  solid(g, V, stack[0], S.dark, 2);
  solid(g, V, stack[1], B, 2.2);
  for (let h = 14, j = 0; h < 56; h += 7, j++) { const r = 27 - (8 * (h - 9)) / 49; const p = []; for (let a = -1.45; a <= 1.46; a += 0.29) p.push(V.at([-12 + Math.sin(a) * r, h, -4 + Math.cos(a) * r])); line(g, p, 1.2, '#7a3524'); for (let a = -1.2 + (j % 2) * 0.24; a < 1.3; a += 0.48) line(g, [V.at([-12 + Math.sin(a) * r, h, -4 + Math.cos(a) * r]), V.at([-12 + Math.sin(a) * (r - 1), h + 7, -4 + Math.cos(a) * (r - 1)])], 1.1, '#7a3524'); if (h < 52) for (const a of [-0.95 + j * 0.37, 0.2 + j * 0.21].filter((v) => v < 0.9)) { const q = [[a, h + 1], [a + 0.4, h + 1], [a + 0.4, h + 6], [a, h + 6]].map(([e, f]) => V.at([-12 + Math.sin(e) * (r - 0.4), f, -4 + Math.cos(e) * (r - 0.4)])); g.fillStyle = j % 2 ? '#db8258' : '#9c4a30'; g.fill(poly(q)); } }
  for (const h of [24, 44]) { const r = 27.4 - (8 * (h - 9)) / 49; const p = []; for (let a = -1.5; a <= 1.51; a += 0.25) p.push(V.at([-12 + Math.sin(a) * r, h, -4 + Math.cos(a) * r])); line(g, p, 5.4, LINE); line(g, p, 3, '#6d7486'); }
  solid(g, V, stack[2], S.dark, 2);
  { const [u, v] = V.at([-12, 65, -4]); ink(g, ellipse(u, v, 18, 8), '#8a1c10', 1.8, LINE); g.fillStyle = '#ff8b2b'; g.fill(ellipse(u, v + 1, 14, 5.6)); fire(g, u, v + 4, 1.12); g.save(); g.beginPath(); g.rect(u - 40, v, 80, 20); g.clip(); g.lineWidth = 2; g.strokeStyle = LINE; g.stroke(ellipse(u, v, 18, 8)); g.restore(); }
  hollow(g, V, [[-23, 0, 25], [-23, 13, 25], [-19, 21, 24], [-12, 24, 24], [-5, 21, 24], [-1, 13, 25], [-1, 0, 25]], 8, '#7a3524', '#ff8b2b', (h) => { const [u, v] = V.at([-12, 3, 20]); h.fillStyle = '#ffe27a'; h.fill(ellipse(u, v, 8, 7)); }, 2.6);
  { const a = [V.at([-15, 0, 26]), V.at([-9, 0, 26]), V.at([-3, 0, 44]), V.at([-16, 0, 48])]; ink(g, poly(a), '#ff8b2b', 1.8, '#5c1410'); g.fillStyle = '#ffe27a'; g.fill(poly([V.at([-13.4, 0, 26]), V.at([-10.6, 0, 26]), V.at([-7, 0, 42]), V.at([-12, 0, 44])])); }
  heap(g, V, 25, 34, 'iron', 1.15); heap(g, V, -46, 18, 'iron', 0.8);
});

/** Crystal: an open pit, and a crane that a man in a wheel can work alone. */
export const crane = model((g, _, yaw = 0.3) => {
  const V = view(0, 0, yaw);
  const mast = box(-26, -4, 10, 10, 0, 84, 0.86);
  const wheel = ring(-26, 25, 12, 14, 5, 12, 22);
  const arm = loft([[-42, 74], [40, 90]].map(([x, h]) => [[x, h, -9], [x, h + 8, -9], [x, h + 8, 0], [x, h, 0]]));
  const load = prism(32, 2, 9, 32, 0, 0, 26);
  shade(g, [mast, wheel, load].map((f) => [V, f]));
  const [px, py] = V.at([20, 0, 4]);
  ink(g, ellipse(px, py, 35, 16), '#6d4f36', 2.2, LINE); g.fillStyle = '#4a3428'; g.fill(ellipse(px, py + 3, 30, 12)); g.fillStyle = '#2b1d1a'; g.fill(ellipse(px, py + 5, 24, 8.6));
  for (const [x, z, r, h] of [[-8, -26, 8, 10], [10, -32, 9, 12], [30, -30, 9, 11], [48, -18, 8, 9]]) solid(g, V, lump(x, z, r, h, x + 50), '#9c8f84', 1.6);
  g.save(); g.clip(ellipse(px, py - 14, 34, 28)); for (const [x, z, r, h, l] of [[4, 6, 5, 20, -0.25], [38, 8, 5, 18, 0.28], [18, -6, 6, 20, 0.05]]) solid(g, V, prism(x, z, r, h, l, 0, -8), ORE.crystal, 1.6); g.restore();
  for (const [x, z, r, h] of [[-12, 26, 8, 8], [54, 20, 8, 9], [38, 38, 8, 8], [8, 40, 7, 7]]) solid(g, V, lump(x, z, r, h, x + 60), '#aa9d90', 1.6);
  solid(g, V, box(-26, 6, 46, 9, 0, 6), WOOD, 1.8); solid(g, V, box(-26, -4, 10, 38, 0, 6), WOOD, 1.8);
  solid(g, V, mast, '#c08a50', 2.1);
  solid(g, V, tube([[-25, 46, -4], [8, 80, -4]], () => 3.6, 6, false), WOOD, 1.8);
  solid(g, V, arm, '#c99556', 2.1);
  for (const x of [-26, -8, 14]) { const h = 74 + ((x + 42) / 82) * 16; const [a, b] = [V.at([x, h - 1, 0.5]), V.at([x, h + 9, 0.5])]; line(g, [a, b], 5, LINE); line(g, [a, b], 2.6, '#7c8598'); }
  { const [a, b] = [V.at([32, 92, 1]), V.at([32, 58, 2])]; line(g, [a, b], 3.4, LINE); line(g, [a, b], 1.3, '#e8d6a4'); const [c, d] = [V.at([-26, 38, 12]), V.at([32, 97, 0])]; line(g, [c, d], 3, LINE); line(g, [c, d], 1.2, '#e8d6a4'); }
  solid(g, V, tube([[32, 93, -4], [32, 93, 6]], () => 6, 12), '#8b95a8', 1.8);
  solid(g, V, load, ORE.crystal, 2);
  for (const h of [38, 48]) { const [a, b] = [V.at([22, h, 9]), V.at([42, h, 9])]; const [m, n] = V.at([32, h, 13]); g.lineCap = 'round'; for (const [w, c] of [[4, LINE], [1.8, '#e8d6a4']]) { g.lineWidth = w; g.strokeStyle = c; g.stroke((() => { const p = new Path2D(); p.moveTo(...a); p.quadraticCurveTo(m, n + 3, ...b); return p; })()); } }
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI + 0.3; solid(g, V, tube([[-26 - Math.cos(a) * 15, 25 - Math.sin(a) * 15, 13], [-26 + Math.cos(a) * 15, 25 + Math.sin(a) * 15, 13]], () => 1.6, 6), '#a06a36', 1.2); }
  solid(g, V, wheel, WOOD, 2); solid(g, V, tube([[-26, 25, 12], [-26, 25, 21]], () => 4.4, 10), '#aeb7c6', 1.6);
  heap(g, V, -44, 26, 'crystal', 0.95);
});

// ---------- the town, the bridges, and what grows and stands on the land ----------
const DEEP = 0.46; // how much of a step towards us shows in the picture
const PLAN = view(0, 0, 0); // things that are placed by their point in the picture: [x, h, y / DEEP]
/** Rows of large blocks on a face of stone. `P(s, t)` is a place on it, `s` from 0 to `w` along and `t` from `t0` to `t1` up; `k` keeps the lines of a small scale thin. */
function blocks(g, P, w, t0, t1, high, wide, seed, k = 1) {
  const rows = Math.max(1, Math.round((t1 - t0) / high)); const step = (t1 - t0) / rows; const n = Math.max(1, Math.round(w / wide));
  for (let i = 0; i < rows; i++) for (let j = -1; j < n; j++) {
    const edge = (q) => Math.max(0, Math.min(w, ((q + (i % 2) * 0.5 + (hash(q + 3, i * 5 + seed) - 0.5) * 0.3) / n) * w));
    const [a, b] = [j < 0 ? 0 : edge(j), j === n - 1 && i % 2 === 0 ? w : edge(j + 1)]; if (b - a < w / n / 5) continue;
    const t = t0 + i * step; const m = [0, 0.5, 1].map((q) => a + (b - a) * q); const pts = [...m.map((x) => P(x, t)), ...m.reverse().map((x) => P(x, t + step))];
    const h = hash(j + 11, i * 3 + seed);
    if (h > 0.66 || h < 0.3) { g.fillStyle = h > 0.66 ? 'rgba(255,246,222,.3)' : 'rgba(92,60,24,.17)'; g.fill(poly(pts)); }
    g.strokeStyle = 'rgba(74,48,30,.5)'; g.lineWidth = 0.55 * k; g.stroke(poly(pts));
  }
}
/** How thick the towers of the town wall are, and the two at its gate. */
export const TOWER = [12.5, 14];
/** A straight piece of the town wall from a to b (points in the picture): a wide foot, courses of blocks, a paved walk on top, and on its outer edge a breastwork with merlons that covers the men behind it. It starts and ends at the skin of its towers, `ra` and `rb` from their middles. Like a tower, it is a part for `raiseWall`. */
export function wallPiece(a, b, out, ra = 0, rb = 0) {
  const mid = (a[1] + b[1]) / 2; const east = b[0] > a[0]; // the tower on the left throws its shadow along the wall
  const [p, q] = [[a[0], a[1] / DEEP], [b[0], b[1] / DEEP]];
  const whole = Math.hypot(q[0] - p[0], q[1] - p[1]); const [u, v] = [(q[0] - p[0]) / whole, (q[1] - p[1]) / whole];
  const skin = (k) => (k ? Math.sqrt(k * k - 49) : 0); const d = whole - skin(ra) - skin(rb); p[0] += u * skin(ra); p[1] += v * skin(ra); const [m, n] = [-v * out, u * out]; // away from the town
  const at = (t, s, h) => [p[0] + u * t + m * s, h, p[1] + v * t + n * s];
  const bar = (t0, t1, s0, s1, h0, h1) => loft([t0, t1].map((t) => [at(t, s0, h0), at(t, s1, h0), at(t, s1, h1), at(t, s0, h1)]));
  const [foot, body] = [bar(ra ? -4 : 0, d + (rb ? 4 : 0), -8.4, 8.4, 0, 4), bar(0, d, -7, 7, 4, 18)];
  const long = Math.hypot(u, v * DEEP); // how long a step along it looks
  const near = n > 0.12 ? 1 : n < -0.12 ? -1 : 0; // the side that looks at us: the outer one, the inner one, or neither
  const face = (s) => (t, h) => PLAN.at(at(t, s, h));
  const dim = (P, s0, s1) => { for (const [end, r, left] of [[0, ra, east], [d, rb, !east]]) if (r) { const w = (left ? 6.5 : 2.6) / Math.max(0.5, long) * (end ? -1 : 1); g.fillStyle = 'rgba(62,36,22,.34)'; g.fill(poly([P(end, s0), P(end + w, s0), P(end + w * (left ? 0.6 : 1), s1), P(end, s1)])); } }; // it is darker in the corner at a tower
  let g; const paint = (to) => { g = to;
    solid(g, PLAN, body, S.wall, 1.2);
    if (near) blocks(g, face(near * 7.05), d, 4, 18, 4.7, 9 / long, Math.round(d)); if (near) dim(face(near * 7.05), 4, 18);
    { const walk = [[0, -7], [d, -7], [d, 7], [0, 7]].map(([t, s]) => PLAN.at(at(t, s, 18))); g.fillStyle = '#e6d8b4'; g.fill(poly(walk)); for (let t = 7; t < d - 2; t += 8 / long) line(g, [PLAN.at(at(t, -6.4, 18)), PLAN.at(at(t, 3.6, 18))], 0.6, '#ab9a74'); dim((t, s) => PLAN.at(at(t, s, 18)), -7, 7); ink(g, poly(walk), 'rgba(0,0,0,0)', 1, LINE); }
    const count = Math.max(1, Math.round((d * long - 6) / 11)); const gap = (d - 4) / count; const half = Math.min(gap * 0.31, 3.3 / Math.max(0.62, long));
    const teeth = Array.from({ length: count }, (_, i) => 2 + gap * (i + 0.5)); if (v < 0) teeth.reverse();
    const curb = () => solid(g, PLAN, bar(0, d, -7.4, -5.2, 17.6, 19.4), S.pale, 0.9);
    if (near >= 0) curb();
    solid(g, PLAN, bar(0, d, 3.8, 7.4, 17.6, 21.4), S.pale, 1);
    for (const t of teeth) solid(g, PLAN, bar(t - half, t + half, 3.8, 7.4, 21.4, 25.6), lighter(S.pale, 0.16), 1);
    if (near < 0) curb();
  };
  return { y: mid, foot: [PLAN, foot], cast: [[PLAN, foot], [PLAN, body], [PLAN, bar(0, d, 4, 7, 18, 25)]], paint };
}
/** A tower of the town wall: of the same blocks as the wall, with a fighting floor sunk behind its breastwork, which stands out on brackets. Outside it has arrow slits, and a door where it looks into the town (`inner`); `turn` is where that is, 0 towards us. It rises well above the wall, so that the walk ends at its side and not in its crown. The two at the gate are taller still and carry a banner and a flag. */
export function wallTower(x, y, big, inner, turn = 0) {
  const V = view(x, y, 0); const T = S.pale;
  const [r, h] = big ? [TOWER[1], 46] : [TOWER[0], 37];
  const lip = r + 2.4;
  const spin = (a, k, t) => [Math.sin(a) * k, t, Math.cos(a) * k]; // a is 0 towards us
  const parts = [turned(0, 0, [[r + 2, 0], [r + 0.9, 4]], 18), turned(0, 0, [[r, 4], [r - 0.8, h]], 18), turned(0, 0, [[lip - 0.4, h + 1], [lip, h + 2], [lip, h + 7]], 18)];
  const paint = (g) => {
    solid(g, V, parts[1], S.wall, 1.2);
    const wide = 2.5; blocks(g, (s, t) => V.at(spin(s / (r - 0.3) - wide / 2, r - 0.3 - (t / h) * 0.6, t)), wide * (r - 0.3), 4, h - 1, 4.7, 8, Math.round(x));
    const slit = (a, t) => { const P = (s, e) => V.at(spin(a + s / r, r, t + e)); ink(g, poly([P(-0.9, 0), P(-0.9, 6.4), P(0.9, 6.4), P(0.9, 0)]), '#2b1a14', 0.7, LINE); ink(g, poly([P(-2.2, 2.6), P(-2.2, 4.2), P(2.2, 4.2), P(2.2, 2.6)]), '#2b1a14', 0); };
    if (big) cloth(g, view(x, y, turn), 0, h - 3, r + 0.6, 9, 17, '#3f86e0', '#ffd35a');
    else if (inner) { const P = (e, k) => [[-3 - e, 0], [-3 - e, 7], [-1.8 - e / 2, 9.6 + e / 2], [0, 10.6 + e], [1.8 + e / 2, 9.6 + e / 2], [3 + e, 7], [3 + e, 0]].map(([s, t]) => V.at(spin(turn + s / k, k, t))); ink(g, poly(P(1.3, r + 1)), T, 1, LINE); ink(g, poly(P(0, r + 1)), '#8a5a2e', 0.8, LINE); for (const t of [3.4, 7]) line(g, [-2.8, 0, 2.8].map((q) => V.at(spin(turn + q / r, r + 1, t))), 0.9, '#4a4450'); slit(turn, 20); }
    else for (const [q, t] of [[-0.45, 14], [0.45, 21]]) if (Math.abs(turn + q) < 1.1) slit(turn + q, t);
    for (let i = -4; i <= 4; i++) { const a = i * 0.34; const [c, e] = [spin(a, r - 0.4, h - 4), spin(a, lip - 0.2, h + 1.4)]; const w = 1.5 * Math.max(0.35, Math.cos(a)); const [[u0, v0], [u1, v1]] = [V.at(c), V.at(e)]; ink(g, poly([[u0 - w * 0.6, v0], [u0 + w * 0.6, v0], [u1 + w, v1], [u1 - w, v1]]), i > 1 ? darker(T, 0.34) : i > -2 ? darker(T, 0.1) : T, 0.8, LINE); }
    solid(g, V, parts[2], T, 1.3);
    { // the floor, sunk behind the breastwork
      const round = (k, t) => poly(Array.from({ length: 26 }, (_, i) => V.at(spin((i / 26) * 6.2832, k, t)))); const hole = round(lip - 3, h + 7);
      g.save(); g.clip(hole); g.fillStyle = darker(S.wall, 0.3); g.fill(hole); ink(g, round(lip - 3, h + 2.6), '#b57d48', 0.9, LINE); g.clip(round(lip - 3, h + 2.6)); for (let d = -11; d <= 11; d += 3.7) line(g, [V.at([d, h + 2.6, -14]), V.at([d, h + 2.6, 14])], 0.6, '#7d5430'); g.restore();
      ink(g, hole, 'rgba(0,0,0,0)', 1, LINE);
    }
    const tooth = (a) => { const at = (q, k, t) => [Math.cos(q) * k, t, Math.sin(q) * k]; return loft([-0.21, 0.21].map((d) => [at(a + d, lip - 3.2, h + 7), at(a + d, lip, h + 7), at(a + d, lip, h + 11.6), at(a + d, lip - 3.2, h + 11.6)])); };
    const teeth = Array.from({ length: 9 }, (_, i) => Math.PI / 2 - turn + ((i + 0.5) / 9) * Math.PI * 2);
    const row = (front) => { for (const a of teeth.filter((q) => (Math.sin(q) >= 0) === front).sort((p, q) => Math.sin(p) - Math.sin(q))) solid(g, V, tooth(a), lighter(T, 0.16), 1); };
    row(false); if (big) flag(g, V, 0, h + 3, 0, 25, '#3f86e0', 0.55); row(true);
  };
  return { y, foot: [V, parts[0]], cast: parts.map((f) => [V, f]), paint };
}
/** A leaf of the town gate that stands open: thick boards between two iron bands, from `x`, `y` along the road. */
export function gateLeaf(x, y, yaw, long = 19, high = 19) {
  const V = view(x, y, yaw); const leaf = box(long / 2, 0, long, 2.4, 0.6, high);
  const paint = (g) => {
    solid(g, V, leaf, '#a06a3c', 1.2);
    const F = (s, t) => V.at([s, t, 1.3]);
    for (let s = 3.8; s < long - 1; s += 3.8) line(g, [F(s, 1.4), F(s, high - 1)], 0.6, '#5f3d22');
    for (const t of [4.4, 13.6]) { line(g, [F(0.4, t), F(long - 0.6, t)], 3, LINE); line(g, [F(0.4, t), F(long - 0.6, t)], 1.7, '#8b95a8'); for (let s = 1.9; s < long; s += 3.8) { g.fillStyle = '#4a4450'; g.fill(ellipse(...F(s, t), 0.5)); } }
  };
  return { y, cast: [[V, leaf]], paint };
}
/** Builds the wall of a town from its parts as one thing: one shadow on the ground, one foot that runs on from wall to tower without a seam, and then every part from the back to the front, so that a wall that comes towards us stands before the tower behind it and ends at the one before it. */
export function raiseWall(g, parts) {
  shade(g, parts.flatMap((p) => p.cast));
  const feet = parts.filter((p) => p.foot); for (const p of feet) solid(g, ...p.foot, S.dark, 1.3); for (const p of feet) solid(g, ...p.foot, S.dark, 0.01);
  [...parts].sort((a, b) => a.y - b.y).forEach((p) => p.paint(g));
}

/** A house that stands cornerwise, so that its gable and a whole slope of its roof show. Four kinds: a plain one, a long one with a stone chimney, one with a round stair tower, and one with a porch. */
export function cottage(g, x, y, i, roofColor, wall) {
  const kind = i % 4; const beam = ['#b57d48', '#a06a3c'][i % 2];
  const light = hash(i, 9) > 0.45 ? '#ffd35a' : '#6d93b0';
  const [w, d, tall, rise] = [[7, 6.6, 4.5, 4.9], [8.6, 5.4, 5.2, 4], [6.2, 6, 4.9, 4.5], [6.8, 6.2, 4.5, 4.7]][kind];
  const along = kind === 1; const yaw = [0.58, -0.36, -0.5, 0.42, -0.7, 0.26, 0.34, -0.6][i % 8]; const m = yaw < 0 ? 1 : -1; // on which side its other wall shows
  if (yaw < 0) roofColor = lighter(roofColor, 0.07); // it lies in the shade
  raise(g, (S) => {
    const u = kind === 2 ? -1.2 * m : 0;
    const stone = '#b3a796';
    const shady = yaw < 0;
    const side = shady ? S.right(u + w / 2 + 0.05, 0, 0) : S.left(u - w / 2 - 0.05, 0, 0);
    if (kind === 2) { // its stair tower
      S.round(3.3 * m, 0, -1.4, [[0, 2.5], [0.9, 2.5], [1, 2.2], [7.4, 2.1]], lighter(wall, 0.1), { line: 0.44 });
      S.window(S.around(3.3 * m, 0, -1.4, 2.2, 0.1), 0, 4.6, 1.1, 1.6, { light, frame: null, cross: false });
      S.spire(3.3 * m, 7.2, -1.4, 3.1, 5.2, roofColor, { rows: 2, flare: 0.24 });
    }
    S.box(u, 0, 0, w + 0.6, 1, d + 0.6, stone, { line: 0.4 });
    S.box(u, 1, 0, w, tall - 1, d, wall);
    S.window(side, shady ? -0.5 : 0.5, 1.7, 1.8, 1.8, { light, frame: beam, cross: false });
    S.gable(u, tall, 0, w, d, rise, roofColor, { axis: along ? 'u' : 'z', wall: lighter(wall, 0.08), over: 1.3, ends: 1, thick: 0.7, rows: 3, cols: along ? 4 : 3, sag: 0.7, trim: lighter(beam, 0.24) });
    const F = S.front(u, 0, d / 2 + 0.05);
    if (kind === 0) { // its chimney comes out of the slope that we see
      const on = (a) => tall + 0.9 + rise * (1 - Math.abs(a) / (w / 2));
      const c = (a, h) => [[a - 0.9, -2.2], [a - 0.9, -0.3], [a + 0.9, -0.3], [a + 0.9, -2.2]].map(([m, z]) => [m, h ?? on(m), z]);
      S.put(loft([c(1.9 * m), c(1.9 * m, tall + rise + 0.9)]), '#b0a394'); S.box(1.9 * m, tall + rise + 0.9, -1.25, 2.5, 0.8, 2.5, '#c8bcaa', { line: 0.4 });
    }
    const post = (s) => S.box(u + s, 0.4, d / 2 + 0.2, 0.8, tall - 0.2, 0.7, beam, { line: 0.34 });
    if (kind % 2) for (const s of [-1, 1]) post(s * (w / 2 - 0.3));
    if (along) {
      S.door(F, -1.5 * m, 2.4, 3.9, { frame: beam, arch: false }); S.window(F, 1.6 * m, 1.6, 1.9, 1.8, { light, frame: beam });
      const c = [m * (w / 2 - 0.3), 0.2]; // a thick chimney of field stones before the end wall
      S.box(c[0], 0, c[1], 2.6, 3.6, 3.8, '#b0a394', { top: 0.96 }); S.box(c[0], 3.6, c[1], 2.5, 1.5, 3.6, '#b0a394', { top: 0.68 });
      S.chimney(c[0], 5.1, c[1], 4.6, { w: 1.7, color: '#b0a394' });
      const Q = S.front(c[0], 0, c[1] + 1.9); for (const [m, t, q] of [[-1.1, 0.5, 1.2], [0, 1.9, 1.1], [0.3, 0.4, 0.8]]) S.face([Q(m, t), Q(m, t + 0.9), Q(m + q, t + 0.9), Q(m + q, t)], m ? '#8f8375' : '#cfc4b2', 0.14, '#5d5349');
    } else {
      S.box(u, tall - 0.5, d / 2 + 0.25, w + 0.8, kind === 3 ? 0.75 : 0.6, 0.6, lighter(beam, 0.14), { line: 0.34 });
      if (kind === 3) S.brace(F, [0, tall + 0.5], [0, tall + rise - 1.2], 0.7, beam); else S.window(F, 0, tall + 0.85, 1.3, 1.5, { light: '#ffd35a', frame: beam, cross: false });
      S.door(F, kind === 3 ? -0.9 * m : 0, 2.5, 3.8, { frame: null });
    }
    if (kind === 3) { // a porch on two posts beside the door, with hay under it
      const P = -w / 2 - 1.9; // as if it stood on the left
      S.ball(-m * (P + 0.9), 1, 1, 1.3, '#f0bd3c'); S.ball(-m * (P + 1.2), 0.7, 2.4, 0.95, '#e8ad2c');
      for (const z of [-2, 3]) S.box(-m * (P - 0.5), 0, z, 0.8, 3, 0.8, beam, { line: 0.34 });
      const slope = [[P - 1.2, 2.9], [P + 2.3, 4.6]];
      S.put(loft([0, -0.7].map((o) => [[...slope[0], -3], [...slope[0], 3.7], [...slope[1], 3.7], [...slope[1], -3]].map(([a, b, c]) => [-m * a, b + o, c]))), roofColor);
      S.shingles((a, b) => [-m * (slope[0][0] + (slope[1][0] - slope[0][0]) * b), slope[0][1] + (slope[1][1] - slope[0][1]) * b + 0.02, -3 + 6.7 * a], [1.7 * m, 3.5, 0], roofColor, 2, 3, 6);
    }
    if (i % 3 === 0) { S.rock(u - w / 2 - 0.3, 0, d / 2 + 0.5, 0.9, 1.1, stone, 2); S.rock(u - w / 2 + 0.9, 0, d / 2 + 1, 0.6, 0.8, stone, 4); }
  }, { ground: null, x: kind === 3 ? x - 2 * m : x, y: y - 3, yaw, k: 2.75, width: 0.48 });
}
const ball = (x, z, h, r) => turned(x, z, [[0.36, -0.94], [0.82, -0.58], [1, 0], [0.82, 0.58], [0.36, 0.94]].map(([k, t]) => [r * k, h + r * 0.94 * t]), 11);
/** A leafy tree or, for some, a fir. `r` is about half its width. */
export function leafy(g, x, y, r, i, color) {
  g.save(); g.translate(x, y); g.scale(r / 15, r / 15);
  const V = PLAN;
  if (i % 5 === 3) {
    const parts = [turned(0, 0, [[15, 9], [13, 13], [2, 30]], 9, false), turned(0, 0, [[12, 23], [10.4, 26], [1.6, 41]], 9, false), turned(0, 0, [[8.6, 34], [0.6, 53]], 9, false)];
    shade(g, parts.map((f) => [V, f])); solid(g, V, turned(0, 0, [[3.4, 0], [2.8, 12]], 7), '#6d4627', 2.2);
    for (const p of parts) solid(g, V, p, darker(color, 0.16), 2.4);
  } else {
    const at = [[0, -5, 26, 10.6], [-8, 1, 18, 9.4], [8.4, 0, 17.4, 9.6], [0.4, 5, 15, 9.8]].map(([u, w, h, s], n) => ball(u + (hash(i, n) - 0.5) * 4, w, h + (hash(n, i) - 0.5) * 3, s * (0.92 + hash(i + 5, n) * 0.18)));
    shade(g, at.map((f) => [V, f])); solid(g, V, turned(0, 2, [[3.6, 0], [3, 12]], 7), '#6d4627', 2.2);
    for (const f of at) solid(g, V, f, color, 2.4);
    for (const f of at) solid(g, V, f, color, 0.01); // the crown reads as one, with no line inside it
  }
  g.restore();
}
/** What hell leaves of a tree: a black trunk with a few claws of branches. */
export function charred(g, x, y, r, i) {
  g.save(); g.translate(x, y); g.scale((r / 15) * (i % 2 ? 1 : -1), r / 15);
  const V = PLAN; const c = '#54434a'; const top = 34 + hash(i, 3) * 10;
  const parts = [tube([[0, 0, 0], [1, top * 0.4, 0], [-2, top * 0.7, 0], [3, top, 0]], (t) => 4.8 * (1 - t) + 0.7, 8), tube([[0.6, top * 0.45, 1], [8, top * 0.62, 1], [10, top * 0.86, 1]], (t) => 2.8 * (1 - t) + 0.5, 7), tube([[-1, top * 0.62, 1], [-9, top * 0.72, 1], [-12, top * 0.95, 1]], (t) => 2.4 * (1 - t) + 0.5, 7)];
  shade(g, parts.map((f) => [V, f])); for (const p of [parts[1], parts[2], parts[0]]) solid(g, V, p, c, 1.9);
  g.restore();
}
/** Bones of something large, a skull, or black spikes that broke out of the ground. */
export function remains(g, x, y, kind, k = 0.5) {
  g.save(); g.translate(x, y); g.scale(k, k); const V = PLAN; const bone = '#d8c8a6';
  if (kind === 0) { const ribs = [-18, -8, 2, 12].map((u, n) => [tube([[u, 0, -10], [u - 4, 17 + (n % 2) * 3, -8], [u - 2, 25 + (n % 2) * 3, 0]], (t) => 3 * (1 - t) + 0.7, 7), tube([[u, 0, 11], [u - 5, 16 + (n % 2) * 3, 11], [u - 3, 25 + (n % 2) * 3, 3]], (t) => 3 * (1 - t) + 0.7, 7)]); shade(g, ribs.flat().map((f) => [V, f])); for (const [b] of ribs) solid(g, V, b, darker(bone, 0.12), 1.8); solid(g, V, tube([[-26, 2, 0], [0, 3.4, 0], [24, 1, 0]], () => 2.6, 7), bone, 1.8); for (const [, f] of ribs) solid(g, V, f, bone, 1.8); }
  else if (kind === 1) { const head = ball(0, 0, 11, 13); shade(g, [[V, head]]); solid(g, V, head, bone, 2); const [u, v] = V.at([0, 9, 12]); for (const s of [-1, 1]) ink(g, ellipse(u + s * 5, v, 3.4, 3.8), '#2a0d10', 1.2, LINE); ink(g, shape([u - 1.4, v + 6], [u, v + 3], [u + 1.4, v + 6]), '#2a0d10', 0.6); for (const s of [-4, 0, 4]) ink(g, shape([u + s - 2, v + 7.4], [u + s + 2, v + 7.4], [u + s + 1.6, v + 11.4], [u + s - 1.6, v + 11.4]), '#efe3c6', 1.1, LINE); }
  else { const parts = [[-11, 0, 6, 26, -0.28], [10, 0, 6, 24, 0.3], [0, -4, 8, 40, 0.04], [2, 9, 5, 16, 0.12]].map((p) => prism(p[0], p[1], p[2], p[3], p[4])); shade(g, parts.map((f) => [V, f])); for (const p of parts) solid(g, V, p, '#5a4a57', 1.9); }
  g.restore();
}
/** A gate of hell: two horned pillars on a step, and fire standing between them. */
export const portal = model((g, _, yaw = 0) => {
  const V = view(0, 0, yaw);
  ground(g, 46, 24, ...SCORCHED);
  const step = box(0, 2, 72, 34, 0, 6, 0.94);
  const pillar = (s) => tube([[s * 26, 5, 0], [s * 31, 30, 0], [s * 28, 54, 0], [s * 15, 76, 0], [s * 2, 88, 0]], (t) => 12 * (1 - t) ** 0.7 + 0.5, 9, false);
  const [l, r] = [pillar(-1), pillar(1)];
  shade(g, [step, l, r].map((f) => [V, f])); solid(g, V, step, '#6a5965', 2);
  const at = (x, h) => V.at([x, h, 0]);
  const glow = (k) => shape(at(-23 * k, 6), at(-27 * k, 32 * k), at(-17 * k, 56 * k), at(0, 74 * k), at(17 * k, 56 * k), at(27 * k, 32 * k), at(23 * k, 6));
  ink(g, glow(1), '#c5361a', 1.8, '#5c1410'); g.fillStyle = '#ff8b2b'; g.fill(glow(0.76)); g.fillStyle = '#ffd35a'; g.fill(glow(0.46));
  for (const [x, h, s] of [[-13, 26, 1], [11, 38, -1], [-4, 50, 1]]) line(g, [at(x, h), at(x + s * 5, h + 7), at(x + s * 2, h + 13)], 2.4, '#ffe9a0');
  solid(g, V, l, '#6a5562', 2.2); solid(g, V, r, '#6a5562', 2.2);
  for (const s of [-1, 1]) for (const [u, h, w] of [[31, 24, 9], [31, 40, 8]]) { const p = [at(s * (u - w), h + 2), at(s * u, h - 1), at(s * (u + w), h + 2)]; line(g, p, 3.4, LINE); line(g, p, 1.6, '#ff8b2b'); }
  for (const s of [-1, 1]) solid(g, V, tube([[s * 36, 40, 2], [s * 48, 48, 2], [s * 50, 66, 2]], (t) => 6 * (1 - t) + 0.5, 8), '#cdbb9c', 1.9);
  g.save(); g.translate(...V.at([0, 80, 8])); g.scale(0.62, 0.62); g.translate(0, 12); const head = ball(0, 0, 11, 13); solid(g, PLAN, head, '#d8c8a6', 2.4); for (const s of [-1, 1]) { ink(g, shape([s * 2, -10], [s * 9, -14], [s * 8, -6]), '#2a0d10', 1.4, LINE); g.fillStyle = '#ff8b2b'; g.fill(ellipse(s * 6, -9.4, 1.7)); } for (const s of [-4, 0, 4]) ink(g, shape([s - 2, -2], [s + 2, -2], [s, 4]), '#efe3c6', 1.1, LINE); g.restore();
});
/** Where a tower can be built: trodden earth in a loose ring of field stones, with a sign. */
export function plot(g, x, y, burnt) {
  g.save(); g.translate(x, y); g.scale(0.56, 0.56); const V = PLAN;
  for (const [u, v, w] of [[-9, -2, 5], [6, 3, 6], [3, -6, 4]]) line(g, [[u, v], [u + w, v + 1]], 1.1, burnt ? '#4a3f3e' : '#a57f48');
  const list = Array.from({ length: 13 }, (_, i) => ((i + hash(i, 4) * 0.4) / 13) * 6.2832).filter((_, i) => i !== 3).sort((a, b) => Math.sin(a) - Math.sin(b));
  const stone = (a, i) => { const r = 4 + hash(i, 7) * 1.8; solid(g, V, lump(Math.cos(a) * 29, Math.sin(a) * 33, r, r * 1.15, i + 2), burnt ? '#8a7d86' : [S.wall, S.dark, S.pale][i % 3], 2); };
  list.filter((a) => Math.sin(a) < 0).forEach(stone);
  solid(g, V, box(0, 0, 3.6, 3.6, 0, 17), WOOD, 2); solid(g, V, box(0, 2, 20, 2.6, 13, 27), '#e2c08a', 2);
  { const [u, v] = V.at([0, 20, 3.6]); ink(g, shape([u - 5, v + 4.4], [u - 5, v - 4.4], [u - 2.4, v - 4.4], [u - 2.4, v - 1.6], [u - 1.2, v - 1.6], [u - 1.2, v - 4.4], [u + 1.2, v - 4.4], [u + 1.2, v - 1.6], [u + 2.4, v - 1.6], [u + 2.4, v - 4.4], [u + 5, v - 4.4], [u + 5, v + 4.4]), '#6d4124', 0); }
  list.filter((a) => Math.sin(a) >= 0).forEach((a, i) => stone(a, i + 7));
  g.restore();
}
/** A bridge of stone: one arch as wide as the stream, held by a ring of wedge stones, large slabs to walk on, and low curbs that end in square blocks on the banks. `yaw` turns it into its road. */
export function bridge(g, x, y, yaw = 0, foul = false) {
  g.save(); g.translate(x, y); const V = view(0, 0, yaw);
  const [L, Z, A] = [31, 20, 15.5]; const top = (u) => 8 * (1 - (u / L) ** 2);
  const run = Array.from({ length: 13 }, (_, i) => -L + (i * L * 2) / 12);
  const long = (z0, z1, h0, h1, us = run) => loft(us.map((u) => [[u, top(u) + h0, z0], [u, top(u) + h0, z1], [u, top(u) + h1, z1], [u, top(u) + h1, z0]]));
  const { wall: B, pale } = S;
  const bend = (k, n = 9) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (1 - i / n); return [Math.cos(a) * A * k, -12 + Math.sin(a) * (14 + (k - 1) * A)]; }); // the arch, and its ring of stones at k above 1
  const on = (z) => ([u, h]) => V.at([u, h, z]);
  const arch = bend(1, 16); const foam = foul ? '#a3a552' : '#dff3ea';
  // What lies on the water: the shadow of the arch, in its own round shape. The arch itself stays open, so that the river of the map runs through it.
  g.fillStyle = 'rgba(14,34,48,.4)'; g.fill(poly([...arch.map(on(Z)), ...Array.from({ length: 11 }, (_, k) => { const a = (k / 10) * Math.PI; return V.at([2 + Math.cos(a) * (A - 1), -14, Z + 2 + Math.sin(a) * 12]); })]));
  g.save(); g.clip(poly(arch.map(on(Z))));
  ink(g, poly([...arch.map(on(Z)), ...arch.map(([u, h]) => V.at([u * 0.86 + 1.2, h * 0.9 - 7.2, Z])).reverse()]), '#33343f', 0.5, '#1c2530'); // the vault, seen from below
  g.restore();
  const side = [...run.map((u) => [u, top(u) - 0.6]), [L, -5], [A + 5, -12], ...[...arch].reverse(), [-A - 5, -12], [-L, -5]];
  ink(g, poly(side.map(on(Z))), darker(B, 0.1), 1.4, LINE);
  g.save(); g.clip(poly(side.map(on(Z)))); blocks(g, (s, t) => V.at([s - L, t, Z]), L * 2, -12, 9, 4.6, 9, 5); g.restore();
  { const [i0, o0] = [bend(1), bend(1.27)]; for (let i = 0; i < 9; i++) ink(g, poly([i0[i], i0[i + 1], o0[i + 1], o0[i]].map(on(Z))), i === 4 ? lighter(pale, 0.3) : i % 2 ? pale : darker(pale, 0.1), 0.8, LINE); }
  for (const e of [-1, 1]) { // each side stands on a footing of stone, and the water breaks on it
    const u = e * (A + 3.4); g.fillStyle = foam; g.fill(ellipse(...V.at([u - e * 1.6, -15, Z + 2]), 6.6, 2.5)); solid(g, V, lump(u, Z + 1, 5.6, 5, 3 + e, -15), S.dark, 1.1);
  }
  solid(g, V, long(-Z, Z, -2, 0), '#bdac86', 1.3);
  for (let i = 0; i < 12; i++) { // slabs across the way one walks
    const [a, b] = [run[i], run[i + 1]]; const cuts = i % 2 ? [-Z + 2, -4, 9, Z - 2] : [-Z + 2, -10, 3, Z - 2];
    for (let j = 0; j < 3; j++) { const q = poly([[a, cuts[j]], [b, cuts[j]], [b, cuts[j + 1]], [a, cuts[j + 1]]].map(([u, z]) => V.at([u, top(u), z]))); g.fillStyle = ['#d8caa6', '#c5b48e', '#e2d5b2', '#cebf9a'][Math.floor(hash(i, j * 7 + 2) * 4)]; g.fill(q); g.strokeStyle = '#8f7d5a'; g.lineWidth = 0.6; g.stroke(q); }
  }
  const curb = (z) => { for (let i = 0; i < 6; i++) solid(g, V, long(z - 2.3, z + 2.3, -0.4, 5, [run[i * 2], run[i * 2 + 1], run[i * 2 + 2]]), i % 2 ? pale : lighter(pale, 0.14), 1); };
  const end = (u, z) => { solid(g, V, box(u, z, 7.4, 7.4, -4, 8, 0.94), B, 1.1); solid(g, V, box(u, z, 8.6, 8.6, 8, 10.4, 0.8), lighter(pale, 0.14), 1.1); };
  curb(-Z); end(-L, -Z); end(L, -Z); curb(Z); end(yaw < 0 ? -L : L, Z); end(yaw < 0 ? L : -L, Z);
  g.restore();
}

/** What stands where a street of the town ends: a well, a market stall, or a cart of hay. */
export function townSight(g, x, y, kind) {
  g.save(); g.translate(x, y); g.scale(0.66, 0.66); const V = view(0, 0, [0.34, -0.3, 0.16][kind]);
  if (kind === 0) {
    const rim = turned(0, 0, [[12, 0], [11, 10]], 14); shade(g, [[V, rim], [V, roof(0, 0, 30, 24, 28, 40, 26)]]); for (const s of [-1, 1]) solid(g, V, box(s * 11, -2, 3, 3, 0, 30), WOOD, 1.6);
    solid(g, V, rim, '#b9ae9d', 1.9); const [u, v] = V.at([0, 10, 0]); ink(g, ellipse(u, v, 8.4, 3.7), '#1f4a59', 1.2, LINE); line(g, [V.at([0, 28, 0]), V.at([0, 17, 0])], 1.4, LINE); solid(g, V, turned(0, 0, [[2.8, 12], [3.4, 17]], 9), WOOD, 1.4); solid(g, V, roof(0, 0, 32, 24, 28, 40, 28), '#c9573a', 1.9);
  } else if (kind === 1) {
    const cloth = loft([-1, 1].map((s) => [[s * 20, 32, -9], [s * 20, 32, -7], [s * 20, 22, 14], [s * 20, 20, 14]])); shade(g, [[V, box(0, 2, 36, 14, 0, 12)], [V, cloth]]); for (const s of [-1, 1]) solid(g, V, box(s * 17, -8, 3, 3, 0, 32), WOOD, 1.6);
    solid(g, V, box(0, 4, 36, 12, 0, 11), '#c08a50', 1.8); [-12, -4, 4, 12].forEach((u, i) => solid(g, V, ball(u, 6, 13, 3.6), ['#d9694a', '#e8c14a', '#8fae34', '#d9694a'][i], 1.4)); for (const s of [-1, 1]) solid(g, V, box(s * 17, 12, 3, 3, 0, 22), WOOD, 1.6);
    solid(g, V, cloth, '#f1e4c6', 1.9); for (const u of [-14, -2, 10]) { g.fillStyle = '#d9533c'; g.fill(poly([[u, 32, -7], [u + 6, 32, -7], [u + 6, 22, 14], [u, 22, 14]].map(V.at))); }
  } else { const tub = box(0, 0, 30, 16, 6, 14, 1.1); shade(g, [[V, tub]]); solid(g, V, lump(0, -1, 15, 17, 3, 11), '#e8c04a', 1.8); solid(g, V, tub, '#b0763c', 1.9); solid(g, V, tube([[14, 8, 0], [30, 3, 3]], () => 1.6, 6), WOOD, 1.5); for (const s of [-1, 1]) { solid(g, V, ring(s * 8, 6, 10, 4, 2.4, 2.4, 14), '#8a5a32', 1.5); } }
  g.restore();
}

/** The heart of the town: a great crystal on round steps, between two fires, with the cloth of the kingdom before it. */
export const heart = model((g, V) => {
  const steps = [turned(0, 0, [[42, 0], [42, 7]], 24), turned(0, 0, [[31, 7], [31, 14]], 24), turned(0, 0, [[20, 14], [18, 22]], 20)];
  const posts = [-1, 1].map((s) => turned(s * 34, 10, [[6.4, 5], [5.2, 9], [5, 26], [7, 28], [7, 32]], 12));
  const shards = [prism(-11, -3, 5.4, 30, -0.34, 0, 20), prism(11, -3, 5.4, 30, 0.34, 0, 20), prism(0, 0, 11, 60, 0, 0, 20)];
  shade(g, [...steps, ...posts, ...shards].map((f) => [V, f]));
  solid(g, V, steps[0], S.wall, 2.1); solid(g, V, steps[1], S.pale, 2); solid(g, V, steps[2], '#6e5f88', 2);
  for (const [r, h, n, o] of [[42.2, 1, 11, 0], [31.2, 8, 8, 0.2]]) for (let i = 0; i < n; i++) { const a = -1.3 + (2.6 * (i + 0.5)) / n + o; line(g, [V.at([Math.sin(a) * r, h, Math.cos(a) * r]), V.at([Math.sin(a) * r, h + 5, Math.cos(a) * r])], 1.1, S.dark); }
  for (const f of shards) solid(g, V, f, ORE.crystal, 2.1);
  posts.forEach((f, i) => { solid(g, V, f, S.wall, 1.9); const [u, v] = V.at([(i * 2 - 1) * 34, 32, 10]); fire(g, u, v + 1, 0.52); });
  cloth(g, V, 0, 15, 32, 14, 24, '#3f86e0', '#ffd35a');
});
/** A round bush, some with flowers or berries. */
export function shrub(g, x, y, i, dead) {
  g.save(); g.translate(x, y); g.scale(0.56, 0.56); const V = PLAN;
  const at = [[-5, 0, 5, 5.6], [5, 0, 4.6, 5.4], [0, 1, 7, 6.8]].map(([u, w, h, s], n) => ball(u + (hash(i, n) - 0.5) * 2, w, h, s * (0.94 + hash(i + 5, n) * 0.14))); const color = dead ? '#54474c' : ['#5f9430', '#6ba336', '#558f2c'][i % 3];
  shade(g, at.map((f) => [V, f])); for (const f of at) solid(g, V, f, color, 2.1); for (const f of at) solid(g, V, f, color, 0.01);
  if (!dead && i % 3 === 0) for (const [u, v] of [[-6, -4], [0, -9], [5, -4], [-1, -3]]) ink(g, ellipse(u, v, 1.5), ['#f0787a', '#ffd35a'][i % 2], 0.6, LINE);
  g.restore();
}
/** A barrel. */
export function barrel(g, x, y) {
  g.save(); g.translate(x, y); g.scale(0.42, 0.42); const V = PLAN; const f = turned(0, 0, [[6, 0], [7.4, 7], [6, 14]], 14); shade(g, [[V, f]]); solid(g, V, f, WOOD, 2.1);
  for (const [h, r] of [[3, 6.7], [11, 6.7]]) { const p = []; for (let a = -1.5; a <= 1.51; a += 0.3) p.push(V.at([Math.sin(a) * r, h, Math.cos(a) * r])); line(g, p, 1.9, '#6d7486'); }
  const [u, v] = V.at([0, 14, 0]); g.fillStyle = '#8a5a32'; g.fill(ellipse(u, v, 4.4, 2)); g.restore();
}
/** Field stones, two or three together. */
export function stoneheap(g, x, y, i, burnt, k = 1) {
  g.save(); g.translate(x, y); g.scale(0.55 * k, 0.55 * k); const V = PLAN; const list = [[0, 0, 8, 10], [10, 5, 5, 6], [-8, 7, 4, 4.6]].slice(0, 1 + (i % 3)).map(([u, w, r, h], n) => lump(u, w, r, h, i + n + 1)); shade(g, list.map((f) => [V, f])); for (const f of list) solid(g, V, f, burnt ? '#6a6068' : S.dark, 2.1); g.restore();
}
/** What is left of a temple older than the town. */
export function pillars(g, x, y, i) {
  g.save(); g.translate(x, y); g.scale(0.55, 0.55); const V = PLAN; const list = [[-24, -12, 22], [-9, -26, 31], [9, -26, 17], [24, -8, 27], [15, 20, 9], [-15, 20, 13]].map(([u, w, h]) => [w, turned(u, w, [[6, 0], [6, 3], [4.8, 4], [4.4, h + (hash(u, i) - 0.5) * 5]], 12)]);
  shade(g, list.map(([, f]) => [V, f])); list.sort((a, b) => a[0] - b[0]).forEach(([, f]) => solid(g, V, f, S.wall, 2.1)); solid(g, V, lump(2, 14, 6, 7, i + 3), S.dark, 2); g.restore();
}
