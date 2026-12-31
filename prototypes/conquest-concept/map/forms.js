// PROTOTYPE - NOT FOR PRODUCTION
// Outposts and mines as solid things: every part is a form in space (js/solids.js), painted in four flat tones with a thick line.
// They are modelled about 100 wide and drawn at SIZE. Points are [x, h, z]: to the right, up, and towards us.
import { darker, ellipse, hash, ink, lighter, line, shape } from '../../../js/paint.js';
import { EARTH, SCORCHED, STONE as S, ground as soil } from './look.js';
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
const rubble = (g, V, n, rx, rz, color, seed) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832 + seed; const r = 2.4 + hash(i, seed) * 3.4; solid(g, V, lump(Math.cos(a) * rx, Math.sin(a) * rz, r, r * 1.2, i + seed), color, 1.1); } };
const model = (draw) => (g, x, y, ...rest) => { g.save(); g.translate(x, y); g.scale(SIZE, SIZE); draw(g, view(0, 0, 0), ...rest); g.restore(); };

const STONE = S.wall;
const WOOD = '#b0763c';
/** An outpost of ours: four stout corners around a yard, and a round tower with a blue roof standing in it. */
export const fort = model((g, V) => {
  ground(g, 66, 34, ...EARTH);
  const corner = (x, z) => [box(x, z, 24, 20, 0, 34, 0.76), box(x, z, 23, 19, 34, 42)];
  const [bl, br, fl, fr] = [corner(-36, -24), corner(36, -24), corner(-38, 26), corner(38, 26)];
  const tower = [turned(0, -8, [[24, 0], [19, 16], [18, 60]]), turned(0, -8, [[23, 58], [23, 70]]), turned(0, -8, [[28, 68], [15, 86], [2, 112]])];
  const round = loft([[1, 0], [0.9, 32]].map(([k, h]) => Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * 6.2832; return [Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.6 * 50 * k, h, 1 + Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.6 * 34 * k]; })));
  shade(g, [round, tower[0], tower[2]].map((f) => [V, f]));
  for (const p of [bl, br]) { solid(g, V, p[0], STONE, 2); solid(g, V, p[1], lighter(STONE, 0.24), 2); }
  solid(g, V, box(0, -28, 54, 9, 0, 27), STONE, 2);
  for (const s of [-1, 1]) solid(g, V, box(s * 38, 0, 9, 40, 0, 25), STONE, 2);
  g.fillStyle = darker(EARTH[0], 0.24); g.fill(poly([[-33, 0, -22], [33, 0, -22], [33, 0, 22], [-33, 0, 22]].map(V.at)));
  solid(g, V, tower[0], S.pale, 2);
  for (const [a, h, w] of [[-0.9, 22, 8], [0.4, 30, 9], [-0.2, 42, 9], [0.95, 46, 7], [-1, 52, 6], [0.5, 18, 8]]) { const [u, v] = V.at([Math.sin(a) * 18, h, -8 + Math.cos(a) * 18]); ink(g, shape([u - w / 2, v], [u + w / 2, v], [u + w / 2, v + 4.6], [u - w / 2, v + 4.6]), hash(h, w) > 0.5 ? '#e6ddcd' : S.dark, 0.8, '#877b6b'); }
  { const [u, v] = V.at([0, 41, 10]); ink(g, shape([u - 4.4, v + 7], [u - 4.4, v - 4, u, v - 8], [u + 4.4, v - 4, u + 4.4, v + 7]), '#ffd35a', 2, LINE); line(g, [[u, v - 6], [u, v + 6.4]], 1.6, LINE); }
  solid(g, V, tower[1], WOOD, 2);
  for (let a = -1.4; a <= 1.4; a += 0.28) line(g, [V.at([Math.sin(a) * 23, 58.6, -8 + Math.cos(a) * 23]), V.at([Math.sin(a) * 23, 69, -8 + Math.cos(a) * 23])], 1.1, '#6d4627');
  solid(g, V, tower[2], '#4a86cf', 2);
  for (const [r, h] of [[23.6, 74], [18.6, 81], [11.4, 92]]) { const p = []; for (let a = -1.45; a <= 1.46; a += 0.29) p.push(V.at([Math.sin(a) * r, h, -8 + Math.cos(a) * r])); line(g, p, 1.3, '#2d568c'); }
  flag(g, V, 0, 110, -8, 26, '#3f86e0', 0.95);
  solid(g, V, box(0, 28, 58, 10, 0, 27), STONE, 2);
  for (const x of [-22, -11, 11, 22]) solid(g, V, box(x, 28, 7.6, 10, 27, 33), lighter(STONE, 0.2), 1.5);
  stones(g, V, [[-27, 17, 8, 5], [-24, 6, 7, 5], [15, 18, 8, 5], [19, 7, 7, 5]], STONE, 33.2);
  for (const p of [fl, fr]) { solid(g, V, p[0], STONE, 2); solid(g, V, p[1], lighter(STONE, 0.24), 2); }
  stones(g, V, [[-48, 4, 8, 5], [-39, 13, 7, 5], [-45, 24, 7, 5], [31, 12, 7, 5], [40, 4, 8, 5], [37, 25, 7, 5]], STONE, 35);
  hollow(g, V, [[-10, 0, 33.2], [-10, 14, 33.2], [-6, 21, 33.2], [0, 23.5, 33.2], [6, 21, 33.2], [10, 14, 33.2], [10, 0, 33.2]], 6, '#7d6a50', '#4a2f1b', (h) => { for (const x of [-6, -2, 2, 6]) line(h, [V.at([x, 0, 30]), V.at([x, 24, 30])], 1, '#2b1a10'); for (const y of [6, 15]) line(h, [V.at([-10, y, 30]), V.at([10, y, 30])], 2, '#8b95a8'); }, 2.2);
});

const BLACK = '#5a4a57';
/** The outpost while hell holds it: a twisted spire with a fire on it, horns around it, and a maw for a gate. */
export const lair = model((g, V) => {
  ground(g, 66, 34, ...SCORCHED);
  const twist = (x, z, list, lean) => loft(list.map(([r, h], j) => Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * 6.2832 + j * 0.34; return [x + Math.cos(a) * r + lean * j, h, z + Math.sin(a) * r]; })));
  const spire = twist(0, -8, [[27, 0], [20, 18], [17, 38], [13, 58], [16, 72], [13, 78]], 0);
  const horn = (s, z, k) => tube([[s * 30, 0, z], [s * 47, 16 * k, z], [s * 50, 38 * k, z], [s * 39, 60 * k, z], [s * 24, 72 * k, z]], (t) => 10.4 * (1 - t) ** 0.8 + 0.4, 10);
  const horns = [horn(-1, -16, 1), horn(1, -16, 1), horn(-1, 22, 0.66), horn(1, 22, 0.66)];
  shade(g, [spire, ...horns].map((f) => [V, f]));
  solid(g, V, horns[0], '#cdbb9c', 2); solid(g, V, horns[1], '#cdbb9c', 2);
  solid(g, V, turned(0, 0, [[44, 0], [38, 12], [30, 15]], 9, false), BLACK, 2);
  solid(g, V, spire, BLACK, 2.2);
  for (const [x, h, s] of [[-4, 26, 1], [5, 44, -1], [-3, 58, 1]]) { const [u, v] = V.at([x, h, 6]); line(g, [[u, v], [u + s * 5, v - 5], [u + s * 3, v - 10], [u + s * 8, v - 15]], 3, '#c5361a'); line(g, [[u, v], [u + s * 5, v - 5], [u + s * 3, v - 10], [u + s * 8, v - 15]], 1.3, '#ffb347'); }
  const [fx, fy] = V.at([0, 78, -8]);
  fire(g, fx, fy + 2, 1);
  for (const [x, z] of [[-14, -2], [14, -2], [0, 6]]) solid(g, V, prism(x, z - 4, 4.6, 22, x / 70, 0, 66), BLACK, 1.7);
  cloth(g, V, -25, 30, 27, 13, 24, '#d23b2a', '#ffd35a'); cloth(g, V, 25, 30, 27, 13, 24, '#d23b2a', '#ffd35a');
  // The gate: a skull with a burning mouth.
  const bone = '#d8c8a6';
  solid(g, V, loft([[15, 0, 0.8], [18, 9, 1], [21, 22, 1], [17, 33, 0.9], [7, 39, 0.6]].map(([r, h, d]) => Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * 6.2832; return [Math.cos(a) * r, h, 26 + Math.sin(a) * 12 * d]; })), true), bone, 2.2);
  const P = (x, h) => V.at([x, h, 38]);
  for (const s of [-1, 1]) { ink(g, shape(P(s * 3, 21), P(s * 6, 28), P(s * 15, 27), P(s * 13, 18)), '#2a0d10', 1.6, LINE); const [u, v] = P(s * 8.6, 22.6); ink(g, ellipse(u, v, 2.8, 2.4), '#ff8b2b', 0); g.fillStyle = '#ffe27a'; g.fill(ellipse(u - 0.5, v - 0.6, 1.2)); }
  ink(g, shape(P(-2, 14), P(0, 19), P(2, 14)), '#2a0d10', 1);
  ink(g, shape(P(-11, -2), P(-11, 11), P(11, 11), P(11, -2)), '#8a1c10', 2, LINE); ink(g, shape(P(-8, -2), P(-6, 6), P(0, 8), P(6, 6), P(8, -2)), '#ff8b2b', 0);
  for (const x of [-8.4, -2.8, 2.8, 8.4]) ink(g, shape(P(x - 2.7, 11.6), P(x, 5), P(x + 2.7, 11.6)), '#f3ead0', 1.1, LINE);
  solid(g, V, horns[2], '#cdbb9c', 2); solid(g, V, horns[3], '#cdbb9c', 2);
});

const ORE = { gold: '#f5b52a', iron: '#c4623a', crystal: '#bd72ee' };
const heap = (g, V, x, z, kind, k = 1) => { // what lies ready to be carried off
  if (kind === 'crystal') { for (const [u, w, r, h, l] of [[-7, -3, 4, 15, -0.3], [7, -3, 4, 14, 0.3], [0, 0, 5, 21, 0], [4, 5, 3, 9, 0.3], [-5, 5, 3, 9, -0.3]]) solid(g, V, prism(x + u * k, z + w * k, r * k, h * k, l), ORE[kind], 1.5); return; }
  for (const [u, w, r, f] of [[-8, -2, 6, 0], [8, -2, 6, 0], [0, -5, 6, 0], [-3, 5, 6, 0], [6, 6, 4.6, 0], [0, 0, 6, 7]]) solid(g, V, lump(x + u * k, z + w * k, r * k, r * 1.4 * k, u + 9, f * k), ORE[kind], 1.4);
};
/** Rock with ore in it, where nobody digs yet. */
export const deposit = model((g, V, kind, burnt) => {
  ground(g, 46, 24, ...(burnt ? SCORCHED : EARTH));
  const rocks = [[-20, -10, 17, 25], [18, -12, 18, 30], [-1, -16, 17, 36], [26, 8, 12, 15], [-27, 10, 12, 14]];
  shade(g, rocks.map(([x, z, r, h], i) => [V, lump(x, z, r, h, i + 1)]));
  const rock = burnt ? '#7a6d78' : '#9c948f';
  rocks.slice(0, 3).sort((a, b) => a[1] - b[1]).forEach(([x, z, r, h], i) => solid(g, V, lump(x, z, r, h, i + 1), rock, 2));
  if (kind === 'crystal') { for (const [x, z, r, h, l] of [[-14, -2, 6, 27, -0.3], [13, -2, 6, 28, 0.32], [0, 4, 9, 44, 0.02]]) solid(g, V, prism(x, z, r, h, l), ORE.crystal, 1.9); } else for (const [x, z, r, f] of [[-20, 4, 6, 5], [-8, -2, 6.4, 18], [6, 0, 7, 9], [20, 0, 6.4, 14], [14, 4, 5, 2], [-3, 8, 5.6, 0]]) solid(g, V, lump(x, z, r, r * 1.5, x + 30, f), ORE[kind], 1.6);
  for (const [x, z, r, h] of rocks.slice(3)) solid(g, V, lump(x, z, r, h, x + 40), rock, 1.8);
  if (kind === 'crystal') solid(g, V, prism(15, 16, 4, 14, 0.3), ORE.crystal, 1.5); else { solid(g, V, lump(9, 18, 6, 8, 2.2), ORE[kind], 1.5); solid(g, V, lump(-13, 17, 5, 7, 3.1), ORE[kind], 1.5); }
});

/** Gold: a stamp mill. The river turns the wheel, the wheel lifts the stamps that crush the ore. */
export const mill = model((g, V) => {
  ground(g, 58, 29, ...EARTH);
  const base = box(16, -4, 58, 40, 0, 15, 0.94);
  const upper = box(16, -4, 51, 35, 15, 37);
  const top = roof(16, -4, 64, 48, 37, 66, 56);
  const wheel = ring(-31, 26, 20, 24, 6, 13);
  shade(g, [base, upper, top, wheel].map((f) => [V, f]));
  solid(g, V, base, S.dark, 2); stones(g, V, [[-9, 3, 8, 5], [4, 8, 7, 4], [31, 3, 8, 5], [22, 9, 7, 4]], S.dark, 16);
  solid(g, V, upper, '#c99556', 2);
  for (let x = -7; x < 42; x += 5.4) line(g, [V.at([x, 16, 13.6]), V.at([x, 36, 13.6])], 1.1, '#7d5630');
  hollow(g, V, [[-1, 6, 14.4], [-1, 31, 14.4], [31, 31, 14.4], [31, 6, 14.4]], 9, '#7d5630', '#2b1a14', (h) => { [[5, 0], [15, 5], [25, 1]].forEach(([x, up]) => { const p = (u, v) => V.at([u, v, 9]); ink(h, poly([p(x - 2.4, 14 + up), p(x + 2.4, 14 + up), p(x + 2.4, 34), p(x - 2.4, 34)]), '#d3a468', 1.2, LINE); ink(h, poly([p(x - 4.4, 7 + up), p(x + 4.4, 7 + up), p(x + 4.4, 14 + up), p(x - 4.4, 14 + up)]), '#aeb7c6', 1.4, LINE); }); }, 2.2);
  solid(g, V, top, '#a8553a', 2.2);
  for (const t of [0.24, 0.5, 0.76]) { const w = 32 - 4 * t; line(g, [V.at([16 - w, 37 + 29 * t, -4 + 24 * (1 - t)]), V.at([16 + w, 37 + 29 * t, -4 + 24 * (1 - t)])], 1.5, '#6d2f22'); for (let x = -26 + (t === 0.5 ? 4 : 0); x < 28; x += 8) line(g, [V.at([16 + x, 37 + 29 * t, -4 + 24 * (1 - t)]), V.at([16 + x, 37 + 29 * (t - 0.24), -4 + 24 * (1.24 - t)])], 1, '#6d2f22'); }
  // The wheel, half in the stream.
  { const [u, v] = V.at([-31, 0, 22]); ink(g, ellipse(u, v + 1, 34, 7), '#dff3ea', 0); g.fillStyle = '#7cc7c6'; g.fill(ellipse(u, v + 2, 27, 4.6)); }
  solid(g, V, tube([[-31, 26, 8], [-31, 26, 32]], () => 5, 10), '#8b95a8', 1.6);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI + 0.2; solid(g, V, tube([[-31 - Math.cos(a) * 25, 26 - Math.sin(a) * 25, 22], [-31 + Math.cos(a) * 25, 26 + Math.sin(a) * 25, 22]], () => 2.1, 6), '#a06a36', 1.4); }
  solid(g, V, wheel, WOOD, 2);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832 + 0.1; const c = [-31 + Math.cos(a) * 31, 26 + Math.sin(a) * 31]; const [tx, th] = [Math.cos(a), Math.sin(a)]; solid(g, V, loft([12, 28].map((z) => [[-3.6, -1.8], [4.6, -1.8], [4.6, 1.8], [-3.6, 1.8]].map(([p, q]) => [c[0] + tx * p - th * q, c[1] + th * p + tx * q, z]))), '#d39c60', 1.3); }
  solid(g, V, tube([[-31, 26, 27], [-31, 26, 34]], () => 5.6, 10), '#aeb7c6', 1.6);
  heap(g, V, 38, 31, 'gold', 1.15);
});

/** Iron: a furnace of brick. Ore and charcoal go in above, the iron runs out at the foot. */
export const furnace = model((g, V) => {
  ground(g, 58, 29, ...EARTH);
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
export const crane = model((g, V) => {
  ground(g, 60, 30, ...EARTH);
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
/** A straight piece of wall from a to b (points in the picture), with a walk on it and merlons along its outer edge. */
export function wallPiece(g, a, b, out) {
  const [p, q] = [[a[0], a[1] / DEEP], [b[0], b[1] / DEEP]];
  const d = Math.hypot(q[0] - p[0], q[1] - p[1]); const [u, v] = [(q[0] - p[0]) / d, (q[1] - p[1]) / d]; const [m, n] = [-v * out, u * out]; // away from the town
  const at = (t, s, h) => [p[0] + u * t + m * s, h, p[1] + v * t + n * s];
  const bar = (t0, t1, s0, s1, h0, h1) => loft([t0, t1].map((t) => [at(t, s0, h0), at(t, s1, h0), at(t, s1, h1), at(t, s0, h1)]));
  const body = bar(0, d, -6.5, 6.5, 0, 14);
  shade(g, [[PLAN, body]]);
  solid(g, PLAN, body, S.wall, 1.3);
  const face = n > 0.15 ? 6.6 : n < -0.15 ? -6.6 : 0; // the long side that looks at us
  if (face) for (let t = 5, i = 0; t < d - 6; t += 8, i++) { const h = [2.4, 7.2][i % 2]; const c = [[t, h], [t + 5, h], [t + 5, h + 3.4], [t, h + 3.4]].map(([k, l]) => PLAN.at(at(k, face, l))); g.fillStyle = i % 3 ? '#a99e8d' : '#8a7f70'; g.fill(poly(c)); line(g, [c[3], c[2]], 0.6, '#d6ccbb'); }
  for (let t = 6; t < d - 4; t += 9) line(g, [PLAN.at(at(t, -5, 14)), PLAN.at(at(t, 3, 14))], 0.5, '#978c7c');
  const count = Math.max(1, Math.round((d - 8) / 11)); const gap = (d - 4) / count;
  const teeth = Array.from({ length: count }, (_, i) => 2 + gap * (i + 0.5)); if (v < 0) teeth.reverse();
  for (const t of teeth) solid(g, PLAN, bar(t - 3, t + 3, 2.6, 6.6, 14, 19), '#d2c8b7', 1);
}
/** A tower of the town wall: low, broad and open on top, of the same stone as the wall. The two at the gate are taller and carry a banner and a flag. */
export function wallTower(g, x, y, big) {
  const V = PLAN; const T = S.pale;
  const [r, h] = big ? [13.5, 34] : [12, 21];
  const lip = r + 2.2;
  g.save(); g.translate(x, y);
  const parts = [turned(0, 0, [[r + 1.6, 0], [r + 0.4, 4]], 18), turned(0, 0, [[r, 4], [r - 0.8, h]], 18), turned(0, 0, [[r - 0.4, h - 1], [lip, h + 3], [lip, h + 6]], 18)];
  shade(g, [parts[0], parts[1], parts[2]].map((f) => [V, f]));
  solid(g, V, parts[0], S.dark, 1.3); solid(g, V, parts[1], S.wall, 1.3);
  const list = [[-0.95, 0.24], [0.2, 0.2], [1.02, 0.34], [-0.4, 0.44], [0.62, 0.58], [-1.05, 0.66], [-0.1, 0.78], [1.1, 0.82]];
  for (const [a, k] of list) { if (Math.abs(a) < 0.3 && k < 0.6) continue; const [u, v] = V.at([Math.sin(a) * r, 3 + (h - 5) * k, Math.cos(a) * r]); const w = 5 * Math.cos(a * 0.9); ink(g, shape([u - w / 2, v], [u + w / 2, v], [u + w / 2, v + 2.6], [u - w / 2, v + 2.6]), k * 10 % 2 > 1 ? '#d0c6b5' : '#978c7c', 0); }
  if (big) cloth(g, V, 0, h - 3, r + 0.6, 9, 17, '#3f86e0', '#ffd35a');
  else { const [u, v] = V.at([0, 13, r]); ink(g, shape([u - 1.3, v + 3.4], [u - 1.3, v - 2, u, v - 3.4], [u + 1.3, v - 2, u + 1.3, v + 3.4]), '#2b1a14', 0.8, LINE); }
  const tooth = (a) => { const c = [-0.2, 0.2]; const at = (q, k, t) => [Math.cos(q) * k, t, Math.sin(q) * k]; return loft(c.map((d) => [at(a + d, lip - 4, h + 6), at(a + d, lip, h + 6), at(a + d, lip, h + 11), at(a + d, lip - 4, h + 11)])); };
  const teeth = Array.from({ length: 9 }, (_, i) => Math.PI / 2 + ((i + 0.5) / 9) * Math.PI * 2);
  solid(g, V, parts[2], T, 1.3);
  { const p = Array.from({ length: 24 }, (_, i) => V.at([Math.cos(i / 24 * 6.2832) * (lip - 3.4), h + 6, Math.sin(i / 24 * 6.2832) * (lip - 3.4)])); ink(g, poly(p), '#a8713d', 1, LINE); g.save(); g.clip(poly(p)); for (let d = -9; d <= 9; d += 3.6) line(g, [V.at([d, h + 6, -14]), V.at([d, h + 6, 14])], 0.6, '#6d4627'); g.restore(); } // the boards the guards stand on
  for (const a of teeth.filter((q) => Math.sin(q) < 0).sort((p, q) => Math.sin(p) - Math.sin(q))) solid(g, V, tooth(a), T, 1);
  if (big) { g.save(); g.translate(0, 0); flag(g, V, 0, h + 6, 0, 22, '#3f86e0', 0.55); g.restore(); }
  for (const a of teeth.filter((q) => Math.sin(q) >= 0).sort((p, q) => Math.sin(p) - Math.sin(q))) solid(g, V, tooth(a), T, 1);
  g.restore();
}
/** A cottage, turned a little so that its front and one side show. */
export function cottage(g, x, y, i, roofColor, wall) {
  const V = view(0, 0, i % 2 ? 0.42 : -0.42); if (i % 2) roofColor = darker(roofColor, 0.14); // the lit side
  g.save(); g.translate(x, y); g.scale(0.66, 0.66); // so that its door is as high as those of the towers
  const [w, d, h] = [28 + (i % 3) * 2, 21, 13];
  const body = box(0, 0, w, d, 0, h); const top = roof(0, 0, w + 7, d + 7, h, h + 15, w + 3);
  shade(g, [[V, body], [V, top]]);
  solid(g, V, body, wall, 1.8);
  const F = (u, k) => V.at([u, k, d / 2 + 0.1]);
  ink(g, poly([F(-9, 0), F(-9, 9.6), F(-3, 9.6), F(-3, 0)]), '#7a4526', 1.4, LINE); ink(g, poly([F(3, 3.6), F(3, 9.4), F(9.4, 9.4), F(9.4, 3.6)]), i % 4 === 0 ? '#ffd35a' : '#5d7f9c', 1.4, LINE); line(g, [F(6.2, 3.6), F(6.2, 9.4)], 1, LINE);
  const chimney = box(8, -3, 5.4, 5.4, h + 3, h + 21); solid(g, V, chimney, '#a5938a', 1.6);
  solid(g, V, top, roofColor, 1.8);
  for (const t of [0.3, 0.62]) { const k = (d + 7) / 2; const e = (w + 7) / 2 - 2 * t; line(g, [V.at([-e, h + 15 * t, k * (1 - t)]), V.at([e, h + 15 * t, k * (1 - t)])], 1.1, darker(roofColor, 0.34)); for (let u = -e + 5 + t * 6; u < e - 2; u += 7) line(g, [V.at([u, h + 15 * t, k * (1 - t)]), V.at([u, h + 15 * (t - 0.28), k * (1.28 - t)])], 0.9, darker(roofColor, 0.34)); }
  g.restore();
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
export const portal = model((g, V) => {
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
  g.save(); g.translate(x, y); g.scale(0.5, 0.5); const V = PLAN;
  ground(g, 27, 14.4, ...(burnt ? ['#625553', '#2a2024'] : EARTH));
  for (const [u, v, w] of [[-9, -2, 5], [6, 3, 6], [3, -6, 4]]) line(g, [[u, v], [u + w, v + 1]], 1.1, burnt ? '#4a3f3e' : '#a57f48');
  const list = Array.from({ length: 13 }, (_, i) => ((i + hash(i, 4) * 0.4) / 13) * 6.2832).filter((_, i) => i !== 3).sort((a, b) => Math.sin(a) - Math.sin(b));
  const stone = (a, i) => { const r = 4 + hash(i, 7) * 1.8; solid(g, V, lump(Math.cos(a) * 29, Math.sin(a) * 33, r, r * 1.15, i + 2), burnt ? '#8a7d86' : [S.wall, S.dark, S.pale][i % 3], 2); };
  list.filter((a) => Math.sin(a) < 0).forEach(stone);
  solid(g, V, box(0, 0, 3.6, 3.6, 0, 17), WOOD, 2); solid(g, V, box(0, 2, 20, 2.6, 13, 27), '#e2c08a', 2);
  { const [u, v] = V.at([0, 20, 3.6]); ink(g, shape([u - 5, v + 4.4], [u - 5, v - 4.4], [u - 2.4, v - 4.4], [u - 2.4, v - 1.6], [u - 1.2, v - 1.6], [u - 1.2, v - 4.4], [u + 1.2, v - 4.4], [u + 1.2, v - 1.6], [u + 2.4, v - 1.6], [u + 2.4, v - 4.4], [u + 5, v - 4.4], [u + 5, v + 4.4]), '#6d4124', 0); }
  list.filter((a) => Math.sin(a) >= 0).forEach((a, i) => stone(a, i + 7));
  g.restore();
}
/** A bridge of stone on two arches, with a pier that parts the stream, low walls and four round posts. `lean` tilts it with the road. */
export function bridge(g, x, y, lean = 0, foul = false) {
  g.save(); g.transform(1, lean, 0, 1, x, y); const V = PLAN;
  const [L, Z] = [30, 21]; const top = (u) => 7.5 * (1 - (u / L) ** 2);
  const run = Array.from({ length: 13 }, (_, i) => -L + (i * L * 2) / 12);
  const long = (z0, z1, h0, h1) => loft(run.map((u) => [[u, top(u) + h0, z0], [u, top(u) + h0, z1], [u, top(u) + h1, z1], [u, top(u) + h1, z0]]));
  g.fillStyle = 'rgba(16,30,40,.36)'; g.fill(poly([[-15, -9, Z], [15, -9, Z], [18, -9, Z + 18], [-11, -9, Z + 18]].map(V.at)));
  const { wall: B, pale } = S;
  const face = [...run.map((u) => [u, top(u) - 1, Z]), [L - 2, -6, Z], [20, -10, Z], [-20, -10, Z], [-L + 2, -6, Z]].map(V.at);
  ink(g, poly(face), darker(B, 0.2), 1.4, LINE);
  for (const s of [-1, 1]) { const arch = [[3.6, -11], [3.6, -3], [6.4, 1.2], [11, 2.6], [15.6, 0.6], [18.6, -4], [18.6, -11]].map(([u, h]) => V.at([s * u, h, Z])); ink(g, poly(arch), foul ? '#26271a' : '#1f4a59', 1.2, LINE); line(g, [[2.4, -2.6], [5.6, 2.8], [11, 4.4], [16.8, 2], [19.8, -3]].map(([u, h]) => V.at([s * u, h, Z])), 1.2, lighter(B, 0.3)); }
  const pier = loft([-11, 1].map((h) => [[-4, h, Z - 4], [4, h, Z - 4], [4, h, Z + 3], [0, h, Z + 10], [-4, h, Z + 3]])); { const [u, v] = V.at([0, -11, Z + 6]); ink(g, ellipse(u, v + 0.6, 8, 3), foul ? '#a3a552' : '#e6f5ea', 0); } solid(g, V, pier, B, 1.2);
  const deck = long(-Z, Z, -2, 0); solid(g, V, deck, '#a89c8a', 1.3);
  for (let i = 0, u = -L + 0.6; u < L - 2; u += 5, i++) for (let z = -Z + 3 + (i % 2) * 3; z < Z - 6; z += 9) { const [a, b] = [u + 0.4, Math.min(L, u + 4.4)]; g.fillStyle = ['#cbc0ae', '#b8ac9a', '#d6ccbb', '#aea290'][Math.floor(hash(i, z * 7) * 4)]; g.fill(poly([[a, top(a), z], [b, top(b), z], [b, top(b), Math.min(Z - 3, z + 8)], [a, top(a), Math.min(Z - 3, z + 8)]].map(V.at))); }
  const post = (u, z) => { solid(g, V, turned(u, z, [[5, -3], [4.4, 11]], 12), B, 1.2); solid(g, V, turned(u, z, [[5.4, 11], [5.4, 13.4], [3, 15.6]], 12), pale, 1.2); };
  const side = (z) => { solid(g, V, long(z - 2.4, z + 2.4, 0, 6), pale, 1.2); for (let i = 1; i < 12; i++) { const u = run[i]; line(g, [V.at([u, top(u) + 1, z + 2.5]), V.at([u, top(u) + 5.4, z + 2.5])], 0.5, '#8d816f'); } };
  side(-Z); post(-L, -Z); post(L, -Z); side(Z); post(-L, Z); post(L, Z);
  g.restore();
}

/** What stands where a street of the town ends: a well, a market stall, or a cart of hay. */
export function townSight(g, x, y, kind) {
  g.save(); g.translate(x, y); g.scale(0.66, 0.66); const V = PLAN;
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
  g.save(); g.translate(x, y); g.scale(0.5, 0.5); const V = PLAN; const f = turned(0, 0, [[6, 0], [7.4, 7], [6, 14]], 14); shade(g, [[V, f]]); solid(g, V, f, WOOD, 2.1);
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
