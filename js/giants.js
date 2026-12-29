// The two giants of the big map: the horned one that lies dead in the Bone Fields, and the Mouth of Hell. Both are solid forms (js/solids.js) around 0,0, the ground they stand on.
// Chunky on purpose: they are seen small, so few and big shapes and a thick line around each.
import { bend, darker, ellipse, glow, hash, ink, lighter, line, shape, strand } from './paint.js';
import { bush, tuft } from './scenery.js';
import { LINE, hollow, loft, moss, poly, rings, shade, solid, tube, view } from './solids.js';

const fill = (g, path, color) => { g.fillStyle = color; g.fill(path); };
const curve = (a, b, c, d, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const [t, u] = [i / n, 1 - i / n]; return a.map((_, o) => u ** 3 * a[o] + 3 * u * u * t * b[o] + 3 * u * t * t * c[o] + t ** 3 * d[o]); });
const crack = (g, pts, w, hot) => { fill(g, strand(pts, w, 0.2), LINE); if (hot) fill(g, strand(pts.slice(0, -1), w * 0.55, 0.2), '#ff8a1e'); };

/** A head as levels [h, half its width, how far it reaches to the front, and to the back]. `e` under 1 makes it boxy. */
function head(levels, e) {
  const at = (h) => { // smooth between the levels
    const i = Math.max(1, levels.findIndex((l) => l[0] >= h) === -1 ? levels.length - 1 : levels.findIndex((l) => l[0] >= h));
    const [a, b] = [levels[i - 1], levels[i]];
    const t = Math.min(1, Math.max(0, (h - a[0]) / (b[0] - a[0])));
    const u = t * t * (3 - 2 * t);
    return [1, 2, 3].map((o) => a[o] + (b[o] - a[o]) * u);
  };
  const pow = (v) => Math.sign(v) * Math.abs(v) ** e;
  return {
    ring: (h, n, rough = 0) => { const [w, f, b] = at(h); return Array.from({ length: n }, (_, j) => { const a = ((j + 0.5) / n) * Math.PI * 2; const k = 1 + (hash(j * 7, h) - 0.5) * rough; return [w * pow(Math.cos(a)) * k, h + (hash(j, h * 3) - 0.5) * rough * 26, (Math.sin(a) > 0 ? f : b) * pow(Math.sin(a)) * k]; }); },
    /** The point on its front at x, h; `out` stands off from it. */
    face: (x, h, out = 0) => { const [w, f] = at(h); return [x, h, f * Math.max(0, 1 - Math.min(1, Math.abs(x / w)) ** (2 / e)) ** (e / 2) + out]; },
  };
}
/** The points of a hole or a mark on the front of `skull`, with more between them so that they follow it. */
const on = (skull, pts, out = 0.4) => pts.flatMap(([x, h], i) => { const [u, v] = pts[(i + 1) % pts.length]; return [0, 0.34, 0.67].map((t) => skull.face(x + (u - x) * t, h + (v - h) * t, out)); });

/** A stone or a splinter of rock: rings of `n` rough corners, up to `h`, its tip moved by `lean`. */
const rock = (x, z, r, h, n, lean = 0, sharp = true) => loft((sharp ? [[0, 1], [0.24, 0.86], [0.5, 0.56], [0.76, 0.3], [1, 0.03]] : [[0, 0.95], [0.45, 1], [0.8, 0.72], [1, 0.34]]).map(([t, w], i) => Array.from({ length: n }, (_, j) => {
  const [a, k] = [((j + 0.3 * (i % 2)) / n) * Math.PI * 2, 1 + (hash(j * 13 + x, i * 7 + z) - 0.5) * 0.36];
  return [x + lean * t + Math.cos(a) * r * w * k, h * t + (i && t < 1 ? (hash(j + x, i) - 0.5) * h * 0.1 : 0), z + Math.sin(a) * r * w * k];
})));

/** How far the outside of the jaw faces us where it runs along the angle `a`. */
const facing = (V, a) => { const n = [-Math.sin(a), Math.cos(a)]; return V.near([n[0] * -1, 0, n[1] * -1]); };

const plants = (g, list) => { for (const [x, y, k] of list) { g.save(); g.translate(x, y); g.scale(k, k); bush(g, 0, 0); g.restore(); } };

// ---------- the giant of the Bone Fields ----------

const SKULL = head([[-4, 20, 32, 6], [8, 22, 36, 10], [18, 27, 36, 16], [26, 38, 34, 26], [33, 43, 32, 34], [40, 37, 29, 40], [50, 37, 34, 44], [58, 38, 37, 44], [68, 37, 33, 42], [78, 30, 25, 36], [86, 18, 14, 22], [90, 4, 2, 6]], 0.82);
/** Horns like a ram's: out of the temple, back, down and round to the front. */
const RAM = (s) => tube(Array.from({ length: 41 }, (_, i) => {
  const t = i / 40;
  const [a, r] = [1.35 + t * 5.3, 24 - t * 12];
  return [s * (30 + 22 * (1 - (1 - t) ** 3) + 8 * t) + Math.cos(a) * r * 0.5, 50 + Math.sin(a) * r, -10 + Math.cos(a) * r * 0.95];
}), (t) => 11 * (1 - t) ** 0.7 + 0.5, 16);
/** The upper teeth, set side by side around the bow of the jaw: [x, z, the way along the jaw]. */
const SET = (() => {
  const bow = Array.from({ length: 81 }, (_, i) => { const a = 0.12 + (i / 80) * (Math.PI - 0.24); return [22 * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.82, 35 * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.82]; });
  const run = bow.reduce((l, [x, z], i) => [...l, i ? l[i - 1] + Math.hypot(x - bow[i - 1][0], z - bow[i - 1][1]) : 0], []);
  const n = 11;
  return { bow, step: run.at(-1) / n, teeth: Array.from({ length: n }, (_, k) => { const i = Math.max(1, run.findIndex((l) => l >= ((k + 0.5) / n) * run.at(-1))); const [p, q] = [bow[i - 1], bow[Math.min(80, i + 1)]]; return [...bow[i], Math.atan2(q[1] - p[1], q[0] - p[0])]; }) };
})();

export const bones = (burnt) => ({ bone: burnt ? '#c3af99' : '#ead9ac', horn: burnt ? '#937a6b' : '#c4a470' });
let made; // the forms of the head, once
const headForms = () => (made ??= [
  loft(Array.from({ length: 34 }, (_, i) => -4 + 94 * Math.sin((i / 33) * 1.571)).map((h) => SKULL.ring(h, 40)), true),
  RAM(-1), RAM(1),
]);
/** The head of the giant through the view `H`, without its shadow. `fire`, 0 to 1, burns in its eyes. */
export function cranium(g, H, { burnt = false, fire = +burnt } = {}) {
  const [skull, near, far] = headForms();
  const { bone, horn } = bones(burnt);
  const [wall, dark] = fire ? ['#8c2a18', '#2c0d13'] : ['#8d7657', '#2b1d1c'];
  solid(g, H, far, darker(horn, 0.12));
  rings(g, H, far, [0.14, 0.26, 0.38, 0.5, 0.62], darker(horn, 0.6));
  solid(g, H, skull, bone, 2);
  // The cheekbones run back past a hollow at the temple.
  hollow(g, H, [[-37, 50, 14], [-41, 52, -2], [-40, 48, -18], [-41, 36, -20], [-44, 32, -4], [-38, 34, 16]], 0, darker(bone, 0.42), darker(bone, 0.42), null, 1);
  solid(g, H, tube(curve([-32, 31, 24], [-49, 29, 10], [-49, 33, -10], [-38, 40, -30], 12), (t) => 4.6 - t * 1.6, 10), bone, 1.3);

  // Eyes: deep, with walls inside, under a brow that runs out thin.
  for (const s of [1, -1]) {
    const eye = [[5, 38], [5, 47], [11, 55], [22, 57], [31, 53], [33, 43], [25, 34], [13, 32.5]].map(([x, h]) => [x * s, h]);
    hollow(g, H, on(SKULL, eye), 12, wall, dark, fire > 0 && (() => {
      const [x, y] = H.at(SKULL.face(s * 18.5, 44, -6));
      for (const [r, c] of [[10, '#d8401a'], [7, '#ff9422'], [3.8, '#ffe27a']]) fill(g, ellipse(x, y, r * fire, r * 0.84 * fire), c);
    }), 1.5);
    solid(g, H, tube(curve([1, 47], [10, 61], [28, 67], [41, 50], 12).map(([x, h]) => SKULL.face(s * Math.min(x, 36.5), h, 0.4)), (t) => 0.8 + Math.sin(Math.min(1, t * 1.02) * 3.1) * 4.6, 12), bone, 1.2);
  }
  hollow(g, H, on(SKULL, [[0, 41], [4, 35], [7, 27], [3.8, 24.6], [0, 27.4], [-3.8, 24.6], [-7, 27], [-4, 35]]), 8, wall, dark, null, 1.1);
  // Teeth around the bow of the jaw, the far ones first, in front of the dark of the mouth; their roots stand out in the bone above them.
  const ivory = burnt ? '#eadbb9' : '#fbf3dc';
  const teeth = SET.teeth.map(([x, z, a], i) => { const eye = i === 3 || i === 7; const back = i < 3 || i > 7; return { x, z, a, w: SET.step * (eye ? 0.62 : 0.53), long: eye ? 19 : back ? 11 : 12.5, tip: eye ? 0.14 : 0.8 }; })
    .filter(({ a }) => facing(H, a) > 0.12).sort((p, q) => H.near([p.x, 0, p.z]) - H.near([q.x, 0, q.z]));
  const seen = SET.bow.filter((_, i) => facing(H, Math.atan2(SET.bow[Math.min(80, i + 1)][1] - SET.bow[Math.max(0, i - 1)][1], SET.bow[Math.min(80, i + 1)][0] - SET.bow[Math.max(0, i - 1)][0])) > 0.05);
  fill(g, poly([...seen.map(([x, z]) => [x, 15, z]), ...seen.map(([x, z]) => [x * 0.97, -4, z * 0.97]).reverse()].map(H.at)), dark);
  for (const { x, z, a, w, long, tip } of teeth) {
    solid(g, H, loft([[0, 0.84], [0.3, 1], [0.62, 0.94], [0.9, tip * 0.9], [1, tip * 0.55]].map(([t, k]) => Array.from({ length: 12 }, (_, j) => {
      const [u, v] = [Math.cos(j * 0.5236) * w * k, Math.sin(j * 0.5236) * 3 * (0.4 + k * 0.6)];
      return [x * 1.02 + Math.cos(a) * u - Math.sin(a) * v, 15 - long * t, z * 1.02 + Math.sin(a) * u + Math.cos(a) * v];
    })), true), ivory, 1);
  }
  for (const { x, z, w } of teeth) solid(g, H, tube([[x * 0.99, 21, z * 0.96], [x * 1.02, 17.5, z], [x * 1.03, 13.5, z * 1.02]], (t) => w * (0.45 + t * 0.62), 10), bone, 0.8);
  const mark = (pts, w, hot) => crack(g, pts.map(([x, h]) => H.at(SKULL.face(x, h))), w, hot);
  mark([[9, 87], [5, 80], [11, 74], [6, 68], [9, 62]], 3.4, burnt);
  mark([[11, 74], [18, 72], [21, 66]], 2.2, burnt);
  mark([[-10, 80], [-15, 74], [-11, 69]], 2.4, false);
  solid(g, H, near, horn, 2);
  rings(g, H, near, [0.12, 0.22, 0.32, 0.42, 0.52, 0.62, 0.72], darker(horn, 0.6));
  solid(g, H, tube(curve([-28, 75, -3], [-32, 75, -4], [-36, 74, -6], [-41, 72.5, -8], 10), (t) => 1 + 12.4 * Math.sqrt(1 - (1 - Math.min(1, t * 1.15)) ** 2), 16), bone, 1.6); // the bone it grows from
  if (fire) for (const s of [1, -1]) glow(g, ...H.at(SKULL.face(s * 18, 42)), 24, '255,130,35', 0.45 * fire);
}
/** What it throws on the ground, for `shade`. */
export const headShadow = (H) => headForms().map((f) => [H, f]);
/** Moss and ivy over the head. */
export function overgrown(g, H) {
  const top = (x, h, q, out = 0) => [...H.at(SKULL.face(x, h, out)), q];
  moss(g, [top(-23, 80, 7), top(-13, 85, 9), top(1, 88, 11), top(16, 85, 9.5), top(26, 78, 7)], [[...H.at(SKULL.face(-24, 78)), 20], [...H.at(SKULL.face(26, 76)), 18], [...H.at(SKULL.face(-8, 84)), 11]]);
  const [hx, hy] = H.at([-50, 82, -22]);
  moss(g, [[hx - 5, hy + 4, 6], [hx + 5, hy, 7.5]], [[hx - 6, hy + 6, 16]]);
}

/** One bone of the back, `r` big: the body and its spike. */
export const vertebra = (r, z = 0, i = 0) => [
  loft([[0, 1], [6, 1.05], [9, 0.6]].map(([h, w]) => Array.from({ length: 10 }, (_, j) => { const a = (j / 10) * 6.283; return [Math.cos(a) * r * w * 1.1, h * r * 0.13, z + Math.sin(a) * r * w * 0.72]; }))),
  tube([[0, 5, z], [0, 11, z - 3], [0, 16 - i * 0.7, z - 7]], (t) => 3.4 - t * 2.6, 8),
];
/** The fingers of its hand, which reach out of the ground at x, y. */
export const fingers = (x, y) => [[-13, -4, 24, 0.75], [-4, 3, 33, 1], [6, 5, 31, 0.95], [15, 1, 22, 0.8]].map(([u, z, h, k]) => [
  view(x, y, 0.35, 0, k),
  tube([[u, -4, z], [u * 1.25, h * 0.3, z - 1], [u * 1.4, h * 0.56, z]], () => 3.7, 10),
  tube([[u * 1.4, h * 0.56, z], [u * 1.36, h * 0.9, z + 5], [u * 1.2, h * 1.02, z + 13], [u * 1.1, h * 0.84, z + 19]], (t) => 3.6 - t * 3, 10),
]);
export const claw = (g, hand, bone) => { for (const [F, ...parts] of hand) for (const part of parts) solid(g, F, part, bone, 1.4); };

export function giant(g, burnt) {
  const { bone } = bones(burnt);
  const [soil, soilLit, soilDark] = burnt ? ['#6d5a52', '#947d6f', '#453637'] : ['#dcb46a', '#f6deA0', '#ab7f42'];
  const stones = burnt ? '#665a6a' : '#bba488';
  const H = view(26, 1, 0.55, -0.07); // the head looks over its shoulder, to the right
  const B = view(-30, 3, 1.12); // the chest lies behind it

  // What it is made of. The ribs stand open to the sky, a far and a near row.
  const ribs = [[22, 27, 62], [2, 28, 66], [-18, 26, 56], [-37, 21, 42]].map(([z, w, h]) => [1, -1].map((s) => tube(curve([s * w * 0.72, -8, z], [s * w * 1.5, h * 0.5, z - 2], [s * w * 1.1, h * 1.12, z + 3], [s * 4, h, z + 7]), (t) => 5.2 * (t < 0.4 ? 0.85 + t * 0.4 : 1.01 * (1 - ((t - 0.4) / 0.6) ** 2.4)) + 0.3, 12)));
  const spine = [30, 17, 4, -9, -22, -35, -48, -60].map((z, i) => vertebra(7.4 - i * 0.42, z, i));
  const hand = fingers(92, 11);

  // The bed it lies in: a hollow with its far rim, and the shadows on it.
  fill(g, shape([-108, 2], [-96, -18, -62, -19], [-20, -30, 26, -24], [80, -26, 100, -8], [114, 5, 98, 18], [60, 34, 10, 31], [-50, 30, -88, 20], [-112, 14, -108, 2]), soilDark);
  line(g, bend([-100, -4], [-70, -24], [30, -36], [96, -9], 20), 3, soilLit);
  if (burnt) glow(g, -40, 0, 46, '255,90,25', 0.5);
  shade(g, [...headShadow(H), ...ribs.flat().map((r) => [B, r]), ...hand.flatMap(([F, a, b]) => [[F, a], [F, b]])]);

  for (const [f] of [...ribs].reverse()) solid(g, B, f, darker(bone, 0.2), 1.4);
  for (const part of [...spine].reverse()) part.forEach((form, i) => solid(g, B, form, bone, 1.2 - i * 0.1));
  for (const [, n] of [...ribs].reverse()) solid(g, B, n, bone, 1.7);

  cranium(g, H, { burnt });

  claw(g, hand, bone);

  // The ground it sank into, over the feet of the bones.
  const drift = (pts, lit) => { ink(g, shape(...pts), soil, 1.1, darker(soil, 0.55)); line(g, lit, 2.2, soilLit); };
  drift([[-103, 18], [-88, 9, -70, 13], [-48, 9, -26, 15], [-14, 18, -10, 25], [-60, 31, -103, 18]], [[-86, 15], [-72, 16.5], [-52, 15], [-36, 17]]);
  drift([[-10, 25], [4, 12, 22, 19], [42, 15, 60, 20], [72, 15, 80, 23], [34, 36, -10, 25]], [[2, 20.5], [20, 23], [42, 20.5], [58, 23]]);
  drift([[76, 18], [84, 9, 96, 13], [108, 11, 112, 17], [96, 25, 76, 18]], [[88, 14.5], [100, 16]]);
  const S = view(0, 0, 0);
  for (const [x, y, r] of [[-104, 16, 5], [-14, 26, 7], [-3, 29, 4.4], [79, 24, 6]]) solid(g, view(x, y, 0), rock(0, 0, r, r * 1.3, 7, 0, false), stones, 1.2);
  if (burnt) return;
  overgrown(g, H); // life took it back
  plants(g, [[72, 26, 2.3], [-24, 24, 2], [-88, 21, 1.6]]);
  for (const [x, y] of [[-66, 25], [26, 32], [94, 25]]) tuft(g, x, y);
}
/** What the giant covers of the river behind it, `k` times as big at x, y, added to `path`. js/life.js keeps the streaks of the river off it. */
export const cover = (path, x, y, k) => { path.moveTo(x + 104 * k, y - 40 * k); path.ellipse(x + 28 * k, y - 40 * k, 76 * k, 62 * k, 0, 0, Math.PI * 2, true); };

// ---------- the Mouth of Hell ----------

const DEMON = head([[-3, 60, 46, 44], [22, 57, 47, 48], [44, 64, 50, 52], [56, 74, 47, 54], [66, 66, 41, 54], [80, 68, 50, 54], [91, 65, 46, 50], [102, 52, 30, 40], [112, 32, 14, 28], [119, 8, 2, 10]], 0.7);
const M = view(-14, 1, 0.36); // so that the river still leaves at 0,24
/** Where js/life.js lets its eyes glow. */
export const EYES = [1, -1].map((s) => M.at(DEMON.face(s * 32, 66)));

/** The battlefield (art/map.js) sees it through another view `V`, and `clear` leaves out the rocks on the side of its roads. */
export function mouth(g, burnt, V = M, clear = false) {
  const stone = burnt ? '#5c5164' : '#918d96';
  const skin = burnt ? '#8d7d86' : '#b1abab';
  const horn = burnt ? '#c0ab94' : '#e8dab8';
  const [wall, deep] = burnt ? ['#8a2416', '#2c0a12'] : ['#5b5560', '#1d1822'];

  const peaks = (list) => list.filter(([x]) => !clear || x < 40).map(([x, z, r, h, lean]) => rock(x, z, r, h, 7, lean));
  const behind = peaks([[4, -58, 40, 168, -6], [-46, -52, 38, 128, -8], [52, -54, 40, 140, 10], [-86, -22, 30, 92, -6], [90, -24, 32, 104, 6]]);
  const before = peaks([[-108, 4, 22, 58, -4], [112, 2, 22, 66, 5], [-84, 16, 20, 44, -2], [94, 22, 16, 36, 3]]);
  const skull = loft([-3, 22, 44, 56, 66, 80, 91, 102, 112, 119].map((h) => DEMON.ring(h, 14, 0.13)));
  const arc = (s) => curve([s * 48, 94, -8], [s * 96, 82, 0], [s * 138, 118, 8], [s * 98, 178, 14], 24);
  const whole = tube(arc(1), (t) => 17 * (1 - t) ** 0.8 + 0.8, 14);
  const broken = tube(arc(-1).slice(0, 16), (t) => 17 * (1 - t * 0.64) ** 0.8, 14); // the left one lost its tip

  fill(g, clear ? ellipse(62, 12, 84, 36) : ellipse(6, 8, 138, 44), 'rgba(20,8,18,.3)');
  if (burnt) glow(g, 0, -60, 130, '255,80,25', 0.3);
  shade(g, [[V, skull], [V, whole], [V, broken], ...[...behind, ...before].map((p) => [V, p])]);
  const nearer = (p, q) => V.near(p.rings[0][0]) - V.near(q.rings[0][0]);
  for (const p of behind.sort(nearer)) solid(g, V, p, darker(stone, 0.1), 1.7);
  if (burnt) for (const pts of [[[60, 104, -34], [55, 86, -28], [62, 70, -24]], [[-90, 70, -8], [-84, 52, -2], [-92, 36, 4], [-86, 18, 6]], [[94, 74, -6], [100, 54, -2], [92, 38, 4], [98, 20, 6]]]) crack(g, pts.map(V.at), 4, true);

  solid(g, V, whole, horn, 2);
  rings(g, V, whole, [0.26, 0.36, 0.46, 0.56, 0.66], darker(horn, 0.6), 1.4);
  solid(g, V, broken, horn, 2);
  rings(g, V, broken, [0.4, 0.55, 0.7, 0.85], darker(horn, 0.6), 1.4);
  const end = broken.rings.at(-1).map(V.at);
  const [cx, cy] = end.reduce(([a, b], [x, y]) => [a + x / end.length, b + y / end.length], [0, 0]);
  ink(g, poly(end.flatMap(([x, y], i) => { const k = [1.05, 0.72, 1.3, 0.8][i % 4]; return [[cx + (x - cx) * k, cy + (y - cy) * k - (i % 4 === 2 ? 5 : 0)]]; })), darker(horn, 0.34), 1.5, LINE); // hollow inside

  solid(g, V, skull, skin, 2.4);

  // The maw: a cave, and the fire (or the spring) that comes out of it.
  const maw = [[-46, -2], [-49, 22], [-40, 39], [-22, 46], [0, 43], [22, 46], [40, 39], [49, 22], [46, -2]];
  const floor = (pts, h) => poly(pts.map(([x, z]) => V.at([x, h, z])));
  const pool = (w, c) => fill(g, floor([[-w * 1.5, -6], [w * 1.5, -6], [w * 1.25, 34], [w, 50], [w, 70], [-w, 70], [-w, 50], [-w * 1.25, 34]], 0), c);
  hollow(g, V, on(DEMON, maw), 34, wall, deep, () => {
    if (burnt) {
      const back = (pts, z, c) => fill(g, poly(pts.map(([x, h]) => V.at([x, h, z]))), c); // flames at the back
      back([[-50, 0], [-40, 26], [-28, 16], [-16, 36], [-4, 22], [10, 38], [20, 20], [34, 30], [50, 0]], 4, '#a42a18');
      back([[-40, 0], [-30, 14], [-20, 9], [-8, 24], [4, 13], [14, 24], [24, 10], [40, 0]], 12, '#e8551c');
      pool(32, '#e8551c'); pool(22, '#ff9c2c'); pool(12, '#ffe27a');
    } else {
      fill(g, poly([[-13, 46], [13, 46], [16, 0], [-16, 0]].map(([x, h]) => V.at([x, h, 8]))), '#3c9cc0');
      fill(g, poly([[-8, 44], [9, 44], [11, 0], [-11, 0]].map(([x, h]) => V.at([x, h, 9]))), '#74cfe0');
      for (const x of [-5, 1, 7]) line(g, [[x, 40, 10], [x * 1.2, 5, 10]].map(V.at), 2, '#e4fbfb');
      pool(24, '#3c9cc0'); pool(15, '#74cfe0');
      for (const [x, r] of [[-15, 6], [-5, 8], [6, 8], [16, 6]]) fill(g, ellipse(...V.at([x, 2, 14]), r, r * 0.55), '#f2fdfd');
    }
  }, 1.8);

  // Eyes and nose, cut deep; the brow hangs over them like a cliff.
  for (const s of [1, -1]) {
    hollow(g, V, on(DEMON, [[12, 60], [15, 69], [32, 78], [52, 78], [55, 68], [44, 58], [25, 54]].map(([x, h]) => [x * s, h])), 12, wall, deep, burnt && (() => {
      const slit = (k, c) => fill(g, poly([[17, 61], [26, 69], [48, 74], [47, 66], [38, 59], [26, 57]].map(([x, h]) => V.at(DEMON.face(s * (33 + (x - 33) * k), 65 + (h - 65) * k, -5)))), c);
      slit(1.05, '#ee5a1f'); slit(0.68, '#ffc83e'); slit(0.34, '#fff3b8');
    }), 1.5);
    solid(g, V, tube([[1, 58], [9, 69], [28, 82], [50, 88], [64, 82], [70, 68]].map(([x, h]) => DEMON.face(s * Math.min(66, x), h, 1.5)), (t) => 1.6 + Math.sin(t * 3.1) * 7, 7, false), lighter(skin, 0.08), 1.6);
    hollow(g, V, on(DEMON, [[2.4, 53], [4.6, 63], [12.5, 56], [9.5, 51.6]].map(([x, h]) => [x * s, h])), 6, wall, deep, null, 1.2);
  }
  // Teeth, the far side first.
  const ivory = burnt ? '#eadbb9' : '#fbf3dc';
  const point = (t) => (1 - t ** 1.7) * (1 - t * 0.12) + 0.03; // full at the root, sharp at the end
  const fang = ([x, h], long, r, lean) => { const [u, , z] = DEMON.face(x, h, 0); solid(g, V, tube(curve([u, h + 0.5, z - 1], [u - lean * 0.6, h - long * 0.3, z + 5], [u - lean * 0.4, h - long * 0.7, z + 5], [u + lean, h - long, z - 1], 10), (t) => r * point(t), 12), ivory, 1.4); };
  const upper = [[34, 41, 37, 9.4], [20.5, 45.5, 20, 6.8], [8.5, 44, 14, 5.6], [-2, 43.5, 11, 5], [-13, 44.5, 16, 6], [-25, 45.5, 11, 5.4], [-37.5, 40, 38, 9.8]];
  for (const [x, h, long, r] of upper) fang([x, h], long, r, -Math.sign(x) * 1.6);
  // The lip of rock their roots sit in.
  const lip = [[51, 26], [44, 39], [24, 47.5], [0, 45], [-24, 47.5], [-44, 39], [-51, 26]].flatMap(([x, h], i, all) => (i ? [[(x + all[i - 1][0]) / 2, (h + all[i - 1][1]) / 2], [x, h]] : [[x, h]])).map(([x, h]) => DEMON.face(x, h, 1.5));
  solid(g, V, tube(lip, (t) => 2.6 + Math.sin(t * 3.1416) * 1.4 + (hash(t * 50, 3) - 0.5) * 1.2, 7, false), lighter(skin, 0.06), 1.5);
  // The lower jaw lies in the ground, open in the middle where the river leaves. Its tusks stand behind its rim.
  for (const s of [1, -1]) {
    for (const [x, z, r, h, long] of [[62, 38, 16, 16, 20], [46, 50, 14, 11, 12], [30, 58, 10, 8, 0]]) {
      if (clear && s * x > 60) continue;
      const w = r * 0.46;
      if (long) solid(g, V, tube(curve([s * (x - 5), 0, z - 5], [s * (x - 1), h * 0.6 + long * 0.4, z], [s * (x - 2), h * 0.6 + long * 0.7, z], [s * (x - 5), h * 0.6 + long, z - 3], 10), (t) => w * point(t), 12), ivory, 1.4);
      solid(g, V, rock(s * x, z + 5, r, h, 8, 0, false), skin, 1.7);
    }
  }
  for (const p of before.sort(nearer)) solid(g, V, p, stone, 1.7);
  for (const [x, y, r] of [[-104, 26, 9], [-78, 38, 6], [70, 44, 6.5], [112, 30, 8]]) if (!clear || x > 0) solid(g, view(x, y, 0), rock(0, 0, r, r * 1.2, 7, 0, false), stone, 1.4);
  const mark = (pts, w, hot) => crack(g, pts.map(([x, h]) => V.at(DEMON.face(x, h, 1))), w, hot);
  mark([[2, 114], [-4, 106], [4, 98], [-2, 91], [2, 82]], 4.6, burnt);
  mark([[-36, 104], [-28, 100], [-30, 94]], 2.8, false);
  mark([[56, 54], [51, 46], [56, 36], [52, 26]], 3.4, burnt);
  mark([[-56, 52], [-51, 44], [-56, 34], [-52, 24]], 3.4, burnt);

  if (burnt) { glow(g, 2, 8, 70, '255,130,35', 0.34); return; }
  const top = (x, h, q) => [...V.at(DEMON.face(x, h, 1)), q];
  moss(g, [top(-56, 95, 8), top(-46, 100, 11), top(-31, 107, 12), top(-16, 112, 9)], [[...V.at(DEMON.face(-56, 92)), 30], [...V.at(DEMON.face(-40, 99)), 14], [...V.at(DEMON.face(-22, 108)), 16]]);
  moss(g, [top(20, 109, 9), top(34, 104, 11), top(47, 97, 9)], [[...V.at(DEMON.face(46, 96)), 14], [...V.at(DEMON.face(26, 106)), 15]]);
  moss(g, [top(68, 57, 8), top(-68, 57, 8)], [[...V.at(DEMON.face(68, 54)), 28], [...V.at(DEMON.face(-68, 54)), 24]]);
  plants(g, [[-82, 36, 2.6], [92, 40, 2.8], [-112, 28, 2], [58, 46, 1.8]].filter(([x]) => !clear || x > 0));
}
