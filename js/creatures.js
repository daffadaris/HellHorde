// The horde, seen from the side and a little from above: three flat colors each in a dark outline.
// Drawn in body radii, looking right, with the feet on 0,0 and the head towards -y. The sheet holds a mirrored copy for those who walk left.
//
// Rules behind the shapes, kept short so new creatures can follow them:
// - No round heads on round bodies. Everyone leans into the march, the head grows out of the bent back, edges are jagged, legs have knees.
// - One oversized feature per role, readable as a black blob: fork and horns, jaws, pincers, a hump on fists, a streaming cloak, goat horns and wings.
// - Mains differ in lightness, not only in hue, for color-blind players.
import { ENEMIES, MEN } from './data.js';
import { MEN_COLORS, MEN_REACH, paintMen } from './men.js';
import { FIEND_COLORS, FIEND_REACH, paintFiends } from './fiends.js';
import { INK, ellipse, shape } from './paint.js';

export const FRAMES = { walk: 0, windup: 4, blow: 5, hurt: 6, dead: 7 };
const COUNT = 8;
const REACH = { imp: 4.1, hound: 4.1, mite: 3.45, brute: 3.9, raider: 4.1, boss: 4.9 }; // half a frame, in body radii
/** The ground under a body: how far ahead of its feet the middle lies, and half its width, in body radii. */
export const STANCE = {
  hound: [0, 1.7], mite: [0, 1.7], brute: [0.4, 1.8], brood: [-0.5, 2.6], digger: [0.2, 2], scorpion: [0, 2.1], salamander: [-0.2, 2.6], furnace: [0.1, 1.8], archfiend: [0.2, 1.9],
  dog: [0, 1.7], warhound: [0, 1.7], knight: [0, 1.7], piglet: [0, 1.7], beastman: [0.2, 2.9],
};
export const PLAIN = [0, 1.25]; // everyone else
const GROUND = 0.6; // how far above the lower edge of its frame it stands
// Shade, main color, accent.
export const COLORS = {
  imp: ['#b01c22', '#ff4a34', '#ffe9b0'], hound: ['#8f3a12', '#f58a1c', '#fff3c4'], mite: ['#6e7f94', '#eef5f8', '#c82838'],
  brute: ['#6f3fb4', '#a868f0', '#fbeeff'], raider: ['#0f5f60', '#2cc7b8', '#ffd55a'], boss: ['#43303f', '#b81d33', '#ffb62e'],
};
const [SHADE, MAIN, ACCENT, DARK] = [0, 1, 2, 3];

// A strip through [x, y, half width] points with hard corners: arms, tails, shafts.
function strip(...points) {
  const sides = [[], []];
  points.forEach(([x, y, w], i) => {
    const [px, py] = points[Math.max(0, i - 1)];
    const [qx, qy] = points[Math.min(points.length - 1, i + 1)];
    const d = Math.hypot(qx - px, qy - py) || 1;
    sides[0].push([x - ((qy - py) / d) * w, y + ((qx - px) / d) * w]);
    sides[1].unshift([x + ((qy - py) / d) * w, y - ((qx - px) / d) * w]);
  });
  return shape(...sides[0], ...sides[1]);
}
// An arm: a strip with a round shoulder.
function arm(...points) {
  const [[x, y, w], [qx, qy]] = points;
  const d = Math.hypot(qx - x, qy - y) || 1;
  const [u, v] = [(qx - x) / d, (qy - y) / d];
  const p = strip(...points);
  p.moveTo(x - v * w, y + u * w);
  p.quadraticCurveTo(x - v * w - u * w * 1.3, y + u * w - v * w * 1.3, x - u * w, y - v * w);
  p.quadraticCurveTo(x + v * w - u * w * 1.3, y - u * w - v * w * 1.3, x + v * w, y - u * w);
  p.closePath();
  return p;
}
// The hind leg of a goat: a round thigh, knee to the front, hock to the back, down on a hoof. `to` is how far ahead of the hip it steps.
function leg(x, hip, to, w = 1) {
  const [knee, hock, hoof] = [x + to * 0.6 + 0.2 * w, x + to * 0.8 - 0.2 * w, x + to];
  return shape([x - 0.45 * w, hip], [x - 0.42 * w, hip - 0.55 * w, x, hip - 0.5 * w], [x + 0.5 * w, hip - 0.45 * w, x + 0.46 * w, hip], [knee + 0.42 * w, hip * 0.72, knee + 0.2 * w, hip * 0.46], [hock + 0.19 * w, hip * 0.28], [hoof + 0.46 * w, 0], [hoof - 0.2 * w, 0], [hock - 0.19 * w, hip * 0.28], [knee - 0.75 * w, hip * 0.6, x - 0.45 * w, hip]);
}
// Something held in a hand at `hx`, `hy` and pointing along `a`: `d` along it, `n` to its right.
const held = (hx, hy, a) => (d, n) => [hx + Math.cos(a) * d - Math.sin(a) * n, hy + Math.sin(a) * d + Math.cos(a) * n];
const placed = (parts, m) => parts.map(([path, ...rest]) => { const p = new Path2D(); p.addPath(path, m); return [p, ...rest]; });
const moved = (parts, dx, dy) => placed(parts, new DOMMatrix([1, 0, 0, 1, dx, dy]));
const turned = (parts, degrees, x, y) => placed(parts, new DOMMatrix().translate(x, y).rotate(degrees).translate(-x, -y));
const spot = (x, y, r, color = ACCENT) => [ellipse(x, y, r, r * 1.1), color, 0];

// Weapons and hands are placed along what they hold, see `held`. `far` is where the prongs or the blade begin.
const fork = (at, far) => [
  [strip([...at(far - 2.5, 0), 0.09], [...at(far, 0), 0.09]), ACCENT],
  [shape(at(far - 0.1, -0.12), [...at(far - 0.1, -0.7), ...at(far + 1, -0.72)], at(far + 0.35, -0.3), at(far + 1.2, 0), at(far + 0.35, 0.3), at(far + 1, 0.72), [...at(far - 0.1, 0.7), ...at(far - 0.1, 0.12)]), ACCENT],
];
const axe = (at, far) => [
  [strip([...at(far - 2.15, 0), 0.13], [...at(far + 0.9, 0), 0.13]), ACCENT],
  [shape(at(far, -0.1), [...at(far + 0.1, -0.7), ...at(far - 0.35, -1.25)], [...at(far + 1.7, -1.1), ...at(far + 1.6, 0)], [...at(far + 1.7, 1.1), ...at(far - 0.35, 1.25)], [...at(far + 0.1, 0.7), ...at(far, 0.1)]), SHADE],
  [shape(at(far - 0.35, -1.25), [...at(far + 1.7, -1.1), ...at(far + 1.6, 0)], [...at(far + 1.7, 1.1), ...at(far - 0.35, 1.25)], [...at(far + 1.25, 0.95), ...at(far + 1.2, 0)], [...at(far + 1.25, -0.95), ...at(far - 0.35, -1.25)]), ACCENT],
];
// A hand closed around something at `d`: the back of it above, three clawed fingers over the front.
const grip = (at, d, color) => [
  [shape(at(d - 0.38, 0.1), [...at(d - 0.44, -0.44), ...at(d, -0.44)], [...at(d + 0.44, -0.44), ...at(d + 0.38, 0.1)]), color],
  ...[-0.26, 0, 0.26].flatMap((k) => [
    [shape(at(d + k - 0.09, 0.2), at(d + k + 0.1, 0.2), [...at(d + k + 0.12, 0.42), ...at(d + k - 0.06, 0.5)]), ACCENT, 0.7],
    [shape(at(d + k - 0.13, 0.24), at(d + k - 0.13, -0.06), [...at(d + k, -0.24), ...at(d + k + 0.13, -0.06)], at(d + k + 0.13, 0.24), [...at(d + k, 0.36), ...at(d + k - 0.13, 0.24)]), color, 0.7],
  ]),
];
const hoof = (x, w) => [[shape([x - 0.26 * w, 0], [x - 0.2 * w, -0.34 * w], [x + 0.2 * w, -0.4 * w], [x + 0.48 * w, 0]), ACCENT], [strip([x + 0.2 * w, 0, 0.04], [x + 0.08 * w, -0.26 * w, 0.02]), DARK, 0]];
// Half a pair of pincers, opened by `a`; `s` is the side it bulges to.
function pincer(x, y, a, s) {
  const at = held(x, y, a);
  return [shape(at(-0.15, s * 0.28), [...at(1, s * 1.05), ...at(1.85, -s * 0.1)], [...at(0.95, s * 0.25), ...at(-0.05, -s * 0.24)]), ACCENT];
}

// Each part is [path, color, outline, a number below 1 for a finer line inside]; later parts lie in front. `step` swings the legs, `lift` bobs the body, `reach` throws the arm forward,
// `raised` is true while it winds up for a blow.
const BODY = {
  // A crouching little devil: a wedge of a face on a bent back, big horns, and a fork carried out in front.
  imp({ step, lift, reach, raised }) {
    const y = -1.3 - lift;
    const [hx, hy, a] = raised ? [-1.45, y - 1.3, -1.78] : reach > 0.5 ? [1.45, y + 0.1, 0.12] : [1.2, y + 0.28, -0.16];
    const at = held(hx, hy, a);
    const far = raised ? 1.6 : reach > 0.5 ? 1.05 : 1.1;
    const hand = [arm([0, y - 0.6, 0.24], [raised ? -0.95 : 0.5, y + (raised ? -0.25 : 0.12), 0.21], [hx, hy, 0.23]), MAIN];
    const tail = raised ? 0.75 : 0; // out of the way of the arm
    return [
      [shape([-0.4, y + 0.2], [-1.5, y + 0.5 + tail, -1.45, y - 0.45 + tail], [-1.8, y - 0.4 + tail], [-1.35, y - 1.15 + tail], [-1, y - 0.4 + tail], [-1.22, y - 0.42 + tail], [-1.15, y + 0.05 + tail, -0.4, y - 0.15]), SHADE],
      [leg(0.15, y + 0.15, -step * 0.6, 0.72), SHADE],
      [leg(-0.2, y + 0.15, step * 0.6, 0.8), MAIN],
      [shape([-0.5, y + 0.3], [-1.1, y - 0.4, -0.55, y - 1.05], [0, y - 1.4, 0.45, y - 1], [0.8, y - 0.35, 0.3, y + 0.3]), MAIN],
      [shape([0.1, y - 1.3], [-0.6, y - 1.35, -1, y - 1.95], [-0.4, y - 1.95, 0, y - 1.85]), SHADE],
      [shape([-0.2, y - 1.8], [-1.15, y - 2.35, -0.65, y - 3.2], [-0.35, y - 2.5, 0.35, y - 2.15]), ACCENT],
      [shape([0.45, y - 2.1], [0.75, y - 2.85, 1.55, y - 3.1], [1.5, y - 2.4, 1.1, y - 1.85]), ACCENT],
      [shape([-0.45, y - 1.6], [-0.3, y - 2.2, 0.3, y - 2.2], [1.25, y - 1.95], [1.35, y - 1.5], [2.05, y - 0.95], [1.5, y - 0.45, 0.95, y - 0.55], [0.2, y - 0.75], [-0.1, y - 1.1, -0.45, y - 1.6]), MAIN],
      [shape([0.55, y - 1.02], [1.1, y - 0.85, 1.72, y - 1.02], [1.2, y - 0.45, 0.55, y - 1.02]), DARK, 0],
      [shape([1.05, y - 0.94], [1.42, y - 0.97], [1.22, y - 0.7]), ACCENT, 0],
      [shape([0.52, y - 1.75], [1.12, y - 1.5], [1.1, y - 1.16, 0.78, y - 1.2], [0.48, y - 1.3, 0.52, y - 1.75]), ACCENT, 0], spot(0.9, y - 1.4, 0.12, DARK),
      ...fork(at, far), hand,
    ];
  },
  // Deep chest, no waist, and jaws that open to the ears. Its mane is fire.
  hound({ step, lift, reach }) {
    const y = -1.4 - lift;
    const b = Math.max(0, reach) * 0.5; // it throws itself into the bite, the paws stay where they are
    const j = reach > 0 ? reach * 0.6 : reach * 0.4;
    const gape = 0.3 - reach * 0.42; // wide before the bite, shut on it
    const s = step * 1.05;
    return [
      ...moved([[shape([-1.3, y - 0.45], [-2, y - 0.4, -2.35, y - 1.25], [-2, y - 0.1, -1.3, y - 0.1]), SHADE]], b, 0),
      [leg(-0.85 + b, y + 0.3, 0.1 + s - b, 0.85), SHADE],
      [strip([0.75 + b, y + 0.1, 0.27], [0.75 + b - s * 0.4, y * 0.42, 0.19], [0.75 - s, -0.14, 0.16], [1.1 - s, -0.08, 0.12]), SHADE],
      ...moved([[shape([-1.65, y + 0.1], [-1.65, y - 0.6, -0.9, y - 0.55], [-0.2, y - 0.45, 0.35, y - 0.95], [1.3, y - 0.8, 1.2, y + 0.1], [1, y + 0.75, 0.55, y + 0.6], [0.1, y + 0.1, -0.35, y + 0.05], [-0.7, y + 0.5, -1.1, y + 0.5]), MAIN]], b, 0),
      [leg(-1.15 + b, y + 0.3, 0.1 - s - b, 1), MAIN],
      [strip([0.5 + b, y + 0.1, 0.32], [0.5 + b + s * 0.4, y * 0.42, 0.21], [0.55 + s, -0.14, 0.17], [0.95 + s, -0.08, 0.12]), MAIN],
      ...moved([
      [shape([1.2, y - 0.2], [0.6, y + 0.5, 0.3, y - 0.15], [-0.1, y - 0.1, -0.45, y - 0.45], [-0.2, y - 0.6, -0.1, y - 0.8], [-0.6, y - 0.8, -1, y - 1.3], [-0.4, y - 1.2, 0, y - 1.35], [-0.3, y - 1.7, -0.3, y - 2.2], [0.1, y - 1.75, 0.5, y - 1.7], [0.6, y - 2, 0.85, y - 2.35], [1, y - 1.8, 1.4, y - 1.4]), ACCENT],
      [shape([1 + j, y - 0.8], [2.4 + j, y - 0.6], [2.2 + j, y + gape], [1.1 + j, y + 0.1]), DARK],
      [shape([0.85 + j, y - 0.5], [1.2 + j, y - 0.1 + gape * 0.6, 2.35 + j, y - 0.12 + gape], [2.35 + j, y + 0.14 + gape, 1.9 + j, y + 0.16 + gape], [1 + j, y + 0.1 + gape * 0.7, 0.75 + j, y - 0.1]), MAIN],
      [shape([1.75 + j, y - 0.08 + gape * 0.85], [1.95 + j, y - 0.42 + gape], [2.1 + j, y - 0.08 + gape]), ACCENT, 0],
      [shape([0.7 + j, y - 0.4], [0.7 + j, y - 1.1], [0.35 + j, y - 1.45, 0.45 + j, y - 1.95], [0.95 + j, y - 1.75, 1.2 + j, y - 1.4], [1.8 + j, y - 1.3, 2.5 + j, y - 1.05], [2.9 + j, y - 0.85, 2.65 + j, y - 0.5], [1.9 + j, y - 0.42, 1.4 + j, y - 0.5], [1.1 + j, y - 0.2, 0.7 + j, y - 0.4]), MAIN],
      [shape([1.7 + j, y - 0.5], [2.6 + j, y - 0.52], [2.42 + j, y - 0.12], [2.22 + j, y - 0.45], [1.98 + j, y - 0.2]), ACCENT, 0],
      [shape([1.15 + j, y - 1.1], [1.75 + j, y - 0.88], [1.35 + j, y - 0.82]), ACCENT, 0], spot(2.6 + j, y - 0.88, 0.13, DARK),
      ], b, 0),
    ];
  },
  // A tick from hell: a low ridged shell of bone with one red band, on three thick legs, and pincers nearly as long as its body.
  mite({ step, lift, reach }) {
    const y = -1.25 - lift * 0.5;
    const open = 0.32 - reach * 0.4; // gaping before the bite, shut on it
    const x = 1.05 + reach * 0.12;
    return [
      ...[-1.1, -0.1, 0.9].map((v, i) => [strip([v, y + 0.15, 0.32], [v * 1.35, y * 0.5, 0.29], [v * 1.35 + (i % 2 ? -0.45 : 0.45) * step + 0.1, -0.05, 0.19]), SHADE]),
      pincer(x, y - 0.22, -open, -1),
      [shape([-2, y + 0.3], [-1.75, y - 0.35, -1.15, y - 0.6], [-1.2, y - 1.15], [-0.6, y - 0.88], [-0.3, y - 0.95, -0.1, y - 0.96], [0.05, y - 1.4], [0.45, y - 0.85], [1.2, y - 0.6, 1.3, y], [1.2, y + 0.45, 0.6, y + 0.45], [-0.8, y + 0.55, -2, y + 0.3]), MAIN],
      [shape([-0.72, y - 0.84], [-0.1, y - 0.94], [0.2, y - 0.2, -0.05, y + 0.47], [-0.7, y + 0.46], [-0.4, y - 0.2, -0.72, y - 0.84]), ACCENT, 0],
      spot(0.6, y - 0.34, 0.2, DARK), spot(0.95, y - 0.2, 0.15, DARK),
      pincer(x, y + 0.3, open, 1),
    ];
  },
  // A hunchback that walks on its fists. The hump is the highest thing on it, the jaw the widest; slabs of armor grow from its back.
  brute({ step, lift, reach, raised }) {
    const y = -1.35 - lift * 0.5;
    const [fx, fy] = raised ? [0.55, y - 3.5] : [0.4 + step * 0.35 + Math.max(0, reach), -0.5];
    const [ex, ey] = raised ? [-0.75, y - 2.15] : [(fx - 0.2) * 0.5 - 0.25, y - 0.15];
    const f = 0.65 + Math.max(0, reach) * 0.75 - step * 0.3; // the far fist comes down ahead of the near one
    const slab = (...p) => [shape(...p.map(([a, b]) => [a, y + b])), ACCENT];
    return [
      [strip([0.9, y - 1, 0.4], [1.6 + f * 0.6, y - 0.35, 0.36], [1.85 + f, -0.75, 0.34]), SHADE],
      [shape([1.45 + f, -0.85], [2.3 + f, -0.85], [2.55 + f, -0.4, 2.4 + f, 0], [1.35 + f, 0]), SHADE],
      [leg(-0.6, y + 0.3, -step * 0.3, 1.05), SHADE],
      slab([-1.2, -0.7], [-2.15, -1.35], [-0.8, -1.6]), slab([-0.95, -1.35], [-1.3, -2.65], [0, -2]),
      [shape([-1.4, y + 0.35], [-1.85, y - 0.7, -1, y - 1.55], [-0.1, y - 2.4, 0.9, y - 1.75], [1.5, y - 1.2, 1.3, y - 0.7], [1, y + 0.1, 0.5, y + 0.3], [-0.5, y + 0.7, -1.4, y + 0.35]), MAIN],
      slab([-0.25, -1.85], [0.2, -2.8], [0.95, -1.75], [0.35, -1.5]),
      [leg(-1.05, y + 0.35, step * 0.3, 1.15), MAIN],
      [shape([-0.7, y + 0.45], [-1.45, y + 0.2], [-1.4, y - 0.15], [-0.4, y + 0.15, 0.55, y - 0.05], [0.65, y + 0.15], [0.05, y + 0.75]), DARK],
      [arm([-0.05, y - 0.95, 0.52], [ex, ey, 0.42], [fx, fy, 0.38]), MAIN],
      [shape([fx - 0.5, fy - 0.35], [fx + 0.4, fy - 0.4], [fx + 0.8, fy, fx + 0.55, fy + 0.5], [fx - 0.5, fy + 0.5], [fx - 0.75, fy + 0.1, fx - 0.5, fy - 0.35]), MAIN],
      [shape(...[[-0.55, -0.5], [0.4, -0.55], [0.48, -0.25], [-0.6, -0.18]].map(([a, b]) => [fx + a, fy + (raised ? -b : b)])), ACCENT],
      ...moved([
      [shape([0.75, y - 0.6], [0.6, y - 1.5, 0.85, y - 1.95], [1.5, y - 2, 1.95, y - 1.5], [2.25, y - 1.1, 2.1, y - 0.6]), MAIN],
      [shape([0.7, y - 0.85], [1.4, y - 0.6, 2.35, y - 0.85], [2.55, y - 0.2, 1.8, y + 0.1], [1.1, y + 0.15, 0.7, y - 0.85]), SHADE],
      [shape([1.05, y - 0.6], [1, y - 1.05, 1.22, y - 1.35], [1.3, y - 0.95, 1.5, y - 0.6]), ACCENT], [shape([1.8, y - 0.62], [1.95, y - 1.05, 2.3, y - 1.35], [2.4, y - 0.9, 2.2, y - 0.6]), ACCENT],
      [shape([1.3, y - 1.35], [1.95, y - 1.18], [1.65, y - 1]), ACCENT, 0], [strip([1.1, y - 1.6, 0.1], [2.02, y - 1.27, 0.12]), DARK, 0], // small eyes under one heavy brow
      ], 0.3, -0.4),
    ];
  },
  // A gaunt thief in a hurry: a pointed hood that droops down its back, a short torn cloak, a hooked nose, and fire held out ahead.
  raider({ step, lift, reach, raised }) {
    const y = -1.4 - lift;
    const [tx, ty] = raised ? [2.6, y - 1] : [2.6 + reach * 0.15, y - 0.3 + reach * 0.15];
    const f = lift * 0.8 + step * 0.12; // the cloak flutters
    return [
      [leg(0.05, y + 0.2, -step * 0.85, 0.85), SHADE],
      [shape([0.3, y - 1.1], [-0.8, y - 1.05, -1, y - 0.3], [-1.15, y + 0.2, -1.7, y + 0.5 - f], [-0.7, y + 0.6, 0.1, y + 0.2]), SHADE],
      [leg(-0.25, y + 0.2, step * 0.85, 0.95), MAIN],
      ...turned([
      [shape([-0.5, y + 0.3], [-0.6, y - 0.75, 0.15, y - 1.05], [0.95, y - 1, 0.75, y - 0.3], [0.65, y + 0.1, 0.35, y + 0.35]), MAIN],
      [shape([-0.52, y + 0.02], [0.1, y + 0.15, 0.68, y - 0.05], [0.55, y + 0.24], [0, y + 0.42, -0.52, y + 0.3]), DARK, 0],
      [strip([0.2, y - 0.9, 0.2], [0.5, y - 1.7, 0.2]), MAIN], // the neck
      [strip([tx - 0.25, ty + 0.75, 0.12], [tx + 0.1, ty - 0.45, 0.14]), SHADE],
      [shape([tx - 0.2, ty - 0.35], [tx - 0.65, ty - 0.9, tx - 0.2, ty - 1.4], [tx + 0.05, ty - 1.8, tx - 0.25, ty - 2.3], [tx + 0.65, ty - 1.9, tx + 0.5, ty - 1.2], [tx + 0.65, ty - 1.3, tx + 0.7, ty - 1.55], [tx + 1, ty - 0.75, tx + 0.4, ty - 0.35]), ACCENT],
      ...moved([
      [shape([0.95, y - 1.5], [1.7, y - 1.25, 1.62, y - 0.7], [1.3, y - 0.95, 0.9, y - 0.95]), MAIN],
      [shape([1.35, y - 2], [0.4, y - 2.35, -0.35, y - 2.95], [-1.5, y - 2.3, -1.75, y - 0.55], [-1.25, y - 1.3, -0.55, y - 1.45], [-0.3, y - 0.8, 0.3, y - 0.6], [0.8, y - 0.6, 0.95, y - 0.85], [0.75, y - 1.4, 1.35, y - 2]), MAIN],
      [shape([1.12, y - 1.85], [0.4, y - 1.6, 0.6, y - 1], [0.8, y - 0.75, 1.05, y - 1.05], [1.4, y - 1.4, 1.12, y - 1.85]), DARK, 0],
      spot(0.78, y - 1.36, 0.12), spot(1.12, y - 1.4, 0.11),
      ], 0.05, -0.72),
      [arm([0.1, y - 0.5, 0.25], [raised ? 1.4 : 0.95, y + (raised ? -0.15 : 0.1), 0.2], [tx, ty, 0.22]), MAIN],
      ], reach > 0.5 ? 12 : 0, 0, y + 0.3),
    ];
  },
  // The Hell King: a goat's long face under horns wider than his shoulders, bent over an axe he carries low, wings folded behind him.
  boss({ step, lift, reach, raised }) {
    const y = -1.7 - lift * 0.4;
    const blow = reach > 0.5;
    const flap = raised ? 0.9 : lift * 1.4 + reach * 0.3; // the wings go up and the tail down to let the axe swing back
    const stride = blow ? 0.65 : step * 0.35;
    const lean = (parts) => (blow ? turned(parts, 13, 0, y + 0.3) : parts);
    const at = raised ? held(-1.6, y - 0.4, -2.95) : blow ? held(1.6, y - 0.35, 0.3) : held(1.65, y, -0.12);
    const [near, far] = raised ? [0.55, -0.5] : [-0.5, 0.72]; // where his hands are on the shaft
    const farArm = [strip(...(raised ? [[1.2, y - 1.15, 0.42], [0.2, y - 0.5, 0.35]] : [[1.2, y - 1.2, 0.44], [2.25, y - 0.95, 0.34]]), [...at(far, 0), 0.28]), raised ? MAIN : SHADE];
    const nearArm = [[arm([-0.5, y - 1.3, 0.46], raised ? [-1.15, y - 0.85, 0.36] : [-0.3, y - 0.3, 0.37], [...at(near, 0), 0.29]), MAIN], ...grip(at, near, MAIN)];
    return [
      ...lean([
      [shape([0.7, y - 1.7], [1, y - 2.9 - flap, 2.3, y - 3.4 - flap], [2, y - 2.7, 2.75, y - 2.1 - flap], [2, y - 2, 1.7, y - 1.2]), MAIN], [strip([1, y - 2, 0.12], [2.15, y - 3.2 - flap, 0.05]), SHADE, 0],
      [shape([-0.2, y - 1.5], [-0.9, y - 3 - flap, -2.2, y - 3.5 - flap], [-2, y - 2.8, -3.1, y - 2 - flap], [-2.4, y - 1.8, -2.9, y - 0.5 - flap * (raised ? 1 : 0.5)], [-2, y - 0.9, -1.7, y + 0.1], [-1.2, y - 0.4, -0.4, y - 0.3]), MAIN],
      ...[[-2.05, -3.3 - flap], [-2.85, -1.95 - flap], [-2.65, -0.65 - flap * (raised ? 1 : 0.5)]].map(([x, v]) => [strip([-0.5, y - 1.3, 0.2], [x * 0.55, y + v * 0.72 - 0.35, 0.14], [x, y + v, 0.05]), SHADE, 0]), // the fingers of the wing
      ]),
      ...moved([[shape([-0.4, y + 0.3], [-1.6, y + 1.1, -2, y + 0.2], [-2.35, y + 0.3], [-2, y - 0.5], [-1.45, y + 0.05], [-1.75, y + 0.1], [-1.4, y + 0.5, -0.4, y - 0.1]), MAIN]], 0, raised ? 0.45 : 0),
      [leg(0.4, y + 0.15, 0.1 + stride, 1.25), SHADE], ...hoof(0.5 + stride, 1.25),
      [leg(-0.45, y + 0.15, -0.05 - stride, 1.4), MAIN], ...hoof(-0.5 - stride, 1.4),
      ...lean([
      ...(raised ? axe(at, 1.3) : [farArm]),
      [shape([-0.65, y + 0.2], [-0.8, y - 0.5, -1, y - 1.1], [-1, y - 2.1, 0.1, y - 2.1], [1.5, y - 2.1, 1.6, y - 1.2], [1.5, y - 0.6, 0.85, y - 0.4], [0.7, y - 0.1, 0.65, y + 0.2]), MAIN],
      [shape([-0.2, y - 1.05], [0.65, y - 0.8], [1.55, y - 1.1], [1.35, y - 0.5], [0.7, y - 0.12], [0.05, y - 0.4]), SHADE, 0.5], [shape([0.65, y - 0.72], [0.9, y - 0.48], [0.66, y - 0.24], [0.42, y - 0.46]), ACCENT, 0], // his breastplate
      [shape([-0.72, y + 0.05], [0, y + 0.25, 0.75, y + 0.05], [0.95, y + 0.6, 0.8, y + 0.95], [0.4, y + 0.7], [0.1, y + 1.15], [-0.25, y + 0.7], [-0.8, y + 1], [-0.95, y + 0.5, -0.72, y + 0.05]), DARK],
      [shape([-0.75, y - 0.08], [0, y + 0.12, 0.75, y - 0.08], [0.75, y + 0.18], [0, y + 0.38, -0.75, y + 0.18]), ACCENT],
      ...(raised ? [...nearArm, farArm, ...grip(at, far, MAIN)] : [...axe(at, 1.3), ...grip(at, far, SHADE), ...nearArm]),
      [shape([-0.35, y - 1.25], [-1.2, y - 0.9, -1.5, y - 1.5], [-1.45, y - 1.8], [-1.75, y - 2.4], [-1.1, y - 2.1], [-0.4, y - 2.3, -0.2, y - 1.8]), SHADE], [shape([-1.48, y - 1.75], [-1.75, y - 2.4], [-1.1, y - 2.1]), ACCENT, 0], // a spiked shoulder plate
      [shape([-0.35, y - 1.85], [-0.1, y - 2.6, 0.6, y - 2.9], [1.6, y - 2.4], [1.35, y - 2, 1.4, y - 1.55], [0.5, y - 1.2, -0.35, y - 1.85]), MAIN], // the neck
      ...moved([
      [shape([0.3, y - 2.45], [-1.7, y - 2.6, -1.15, y - 4.3], [-0.75, y - 3.3, 0.7, y - 3.1]), ACCENT],
      [shape([0.95, y - 3.05], [1.6, y - 3.4, 1.7, y - 4.4], [2.5, y - 3.4, 1.45, y - 2.6]), ACCENT],
      [shape([0.15, y - 2], [-0.1, y - 3.2, 0.75, y - 3.15], [1.4, y - 3.1, 1.55, y - 2.6], [1.7, y - 2.35, 2.15, y - 2.1], [2.5, y - 1.8, 2.15, y - 1.5], [1.7, y - 1.35, 1.3, y - 1.5], [0.5, y - 1.3, 0.15, y - 2]), MAIN],
      [shape([0.75, y - 1.75], [1.4, y - 1, 2.1, y - 1.05], [2.6, y - 1.15, 2.5, y - 1.6], [1.7, y - 1.5, 0.75, y - 1.75]), MAIN], // a jaw that juts out under his nose
      [shape([1.05, y - 1.72], [1.7, y - 1.6, 2.4, y - 1.72], [2, y - 1.4, 1.05, y - 1.72]), DARK, 0],
      [shape([1.65, y - 1.42], [1.7, y - 1.85, 1.62, y - 2.02], [1.95, y - 1.8, 1.98, y - 1.42]), ACCENT], [shape([2.12, y - 1.42], [2.2, y - 1.75, 2.2, y - 1.95], [2.48, y - 1.7, 2.42, y - 1.45]), ACCENT], spot(2.02, y - 2, 0.08, DARK),
      [shape([0.7, y - 2.55], [1.4, y - 2.28], [1.2, y - 2.05, 0.85, y - 2.15], [0.65, y - 2.25, 0.7, y - 2.55]), ACCENT, 0], [shape([1.05, y - 2.4], [1.22, y - 2.34], [1.08, y - 2.12]), DARK, 0], [strip([0.55, y - 2.72, 0.07], [1.5, y - 2.32, 0.1]), DARK, 0],
      ], 0.3, -0.6),
      ]),
    ];
  },
};

// How they lie when they are dead: sprawled where they fell, limbs and weapons apart, so the kinds still differ.
const fang = (x, y, w, h, lean = 0) => shape([x - w, y], [x - w * 0.6 + lean * 0.4, y - h * 0.6, x + lean, y - h], [x + w * 0.8, y - h * 0.5, x + w, y]);
const DEAD = {
  imp: () => [
    ...fork(held(1.45, -0.34, -0.13), 0.8),
    [strip([-0.9, -0.5, 0.24], [-1.65, -1.05, 0.18], [-2.15, -0.35, 0.13]), SHADE],
    [shape([-1.25, 0], [-1.4, -0.85, -0.5, -0.85], [0.4, -0.85, 0.5, 0]), MAIN],
    [strip([-0.95, -0.28, 0.27], [-1.8, -0.36, 0.2], [-2.7, -0.13, 0.13]), MAIN],
    [fang(0.55, -0.85, 0.26, 1.05, -0.75), ACCENT],
    [shape([0.3, -0.2], [0.2, -1.2, 0.95, -1.2], [1.45, -1.05], [2.1, -0.4], [1.5, -0.1, 0.3, -0.2]), MAIN], [fang(1.15, -1.05, 0.26, 0.95, 0.4), ACCENT], [strip([1, -0.72, 0.08], [1.45, -0.5, 0.08]), DARK, 0],
    [arm([-0.35, -0.55, 0.22], [-0.45, -0.12, 0.18], [0.25, -0.1, 0.17]), MAIN],
  ],
  hound: () => [
    [strip([-1.2, -0.6, 0.3], [-2, -1.05, 0.19], [-2.7, -1, 0.12]), SHADE], [strip([0.35, -0.7, 0.24], [0.6, -1.45, 0.16], [1.15, -1.7, 0.11]), SHADE], // stiff legs
    [shape([-1.7, 0], [-1.75, -0.85, -0.8, -0.75], [0.2, -0.65, 0.7, -0.85], [1.3, -0.6, 1.2, 0]), MAIN],
    [strip([-1.2, -0.3, 0.32], [-2.1, -0.4, 0.2], [-3, -0.13, 0.13]), MAIN],
    [shape([0.3, 0], [0, -0.45], [0.4, -0.5], [0.35, -1.1], [0.85, -0.85], [1.1, -1.35], [1.5, -0.8], [1.6, 0]), ACCENT],
    [shape([1.4, -0.2], [2.5, -0.5], [2.75, -0.02], [1.5, 0]), DARK],
    [shape([1.15, -0.35], [1, -0.95, 1.1, -1.35], [1.5, -1.2, 1.7, -1], [2.5, -0.95, 3, -0.7], [3.1, -0.4, 2.8, -0.35], [1.9, -0.3, 1.15, -0.35]), MAIN], [strip([1.65, -0.8, 0.08], [2.05, -0.66, 0.08]), DARK, 0],
    [strip([0.5, -0.25, 0.24], [0.85, -0.12, 0.16], [1.5, -0.1, 0.12]), MAIN],
  ],
  mite: () => [ // on its back, legs curled, pincers fallen open
    ...[-0.95, -0.1, 0.75].map((x) => [strip([x, -0.6, 0.27], [x * 1.4 - 0.1, -1.35, 0.23], [x * 0.7 + 0.25, -1.75, 0.12]), SHADE]),
    pincer(1.1, -0.45, -0.7, -1),
    [shape([-1.8, -0.75], [-1.5, 0.05, -0.2, 0], [1.3, 0.05, 1.4, -0.65], [0, -0.45, -1.8, -0.75]), MAIN],
    [shape([-0.75, -0.6], [-0.05, -0.55], [0, -0.03], [-0.5, -0.06]), ACCENT, 0],
    pincer(1.1, -0.32, -0.2, 1),
  ],
  brute: () => [
    [strip([0.8, -0.8, 0.4], [1.9, -0.5, 0.34], [2.7, -0.35, 0.32]), SHADE], [shape([2.55, 0], [2.5, -0.75, 3, -0.75], [3.6, -0.7, 3.55, 0]), SHADE],
    [strip([-1.2, -0.75, 0.42], [-2.1, -1.1, 0.34], [-2.85, -0.75, 0.24]), SHADE],
    [fang(-1.05, -0.95, 0.42, 1.05, -0.6), ACCENT], [fang(-0.15, -1.2, 0.45, 1.1, -0.35), ACCENT],
    [shape([-1.7, 0], [-1.8, -1.1, -0.7, -1.25], [0.5, -1.6, 1, -0.9], [1.1, 0, 0.9, 0]), MAIN],
    [strip([-1.2, -0.4, 0.42], [-2.2, -0.45, 0.35], [-3, -0.26, 0.26]), MAIN],
    [shape([0.95, -0.4], [0.8, -1.4, 1.35, -1.45], [2.1, -1.35, 2.3, -0.5]), MAIN], [shape([0.85, -0.5], [1.6, -0.35, 2.45, -0.5], [2.5, 0, 1.9, 0], [1, 0, 0.85, -0.5]), SHADE],
    [fang(1.3, -0.38, 0.17, 0.6), ACCENT], [fang(2, -0.38, 0.17, 0.6), ACCENT], [strip([1.35, -1.08, 0.09], [2, -0.92, 0.09]), DARK, 0],
    [arm([-0.35, -0.85, 0.42], [-0.75, -0.3, 0.34], [0, -0.3, 0.3]), MAIN], [shape([-0.1, 0], [-0.15, -0.6, 0.25, -0.62], [0.75, -0.55, 0.7, 0]), MAIN],
  ],
  raider: () => [
    [strip([1.9, -0.13, 0.13], [2.8, -0.16, 0.13]), SHADE], [shape([2.7, 0], [2.6, -0.5, 2.85, -0.95], [3.4, -0.6, 3.3, 0]), ACCENT], // the torch burns on
    [strip([-0.7, -0.4, 0.24], [-1.5, -0.85, 0.18], [-2.2, -0.4, 0.13]), SHADE],
    [arm([0.2, -0.35, 0.2], [1.2, -0.16, 0.17], [2, -0.14, 0.18]), MAIN],
    [shape([-1.1, 0], [-1.2, -0.6, -0.4, -0.65], [0.4, -0.75, 0.6, 0]), MAIN],
    [strip([-0.8, -0.24, 0.26], [-1.8, -0.3, 0.19], [-2.7, -0.12, 0.13]), MAIN],
    [shape([0.4, -0.75], [-0.5, -0.95, -0.95, -0.3], [-0.3, -0.35, 0.3, -0.1]), SHADE],
    [shape([1.3, -0.7], [1.95, -0.65, 1.95, -0.25], [1.6, -0.35, 1.2, -0.3]), MAIN],
    [shape([1.45, -1], [0.9, -1.5, 0.3, -1.4], [-0.3, -1.4, -0.75, -1.15], [-0.1, -1.05, 0.3, -0.5], [0.5, -0.1, 1.05, -0.2], [1.1, -0.6, 1.45, -1]), MAIN],
    [shape([1.25, -0.92], [0.7, -0.85, 0.75, -0.45], [0.9, -0.3, 1.1, -0.4]), DARK, 0],
  ],
  boss: () => [
    ...placed(axe(held(0, 0, 0), 0), new DOMMatrix([1, 0, 0, 0.4, 3.05, -0.25])), // flat on the ground
    ...moved([
    [shape([0, -0.8], [-0.5, -2.2, -1.9, -2.7], [-1.9, -2, -3, -1.9], [-2.5, -1.4, -2.9, -0.7], [-1.5, -0.8, -0.6, -0.3]), MAIN],
    ...[[-1.8, -2.55], [-2.8, -1.8]].map(([x, v]) => [strip([-0.3, -0.9, 0.18], [x, v, 0.05]), SHADE, 0]),
    [strip([-1.3, -0.7, 0.45], [-2.3, -1.2, 0.33], [-3, -0.7, 0.22]), SHADE], [shape([-2.8, -0.9], [-2.75, -0.5], [-3.5, -0.35], [-3.4, -0.8]), ACCENT],
    [shape([-1.7, 0], [-1.7, -1.1, -0.6, -1.2], [0.6, -1.5, 1.2, -0.9], [1.4, 0, 1.1, 0]), MAIN],
    [shape([-1.15, -1.08], [-0.75, -1.2], [-0.6, -0.6, -0.75, 0], [-1.2, 0], [-1, -0.6, -1.15, -1.08]), ACCENT],
    [strip([-1.4, -0.42, 0.46], [-2.4, -0.5, 0.34], [-3.3, -0.24, 0.22]), MAIN], [shape([-3.15, -0.48], [-3.15, -0.02], [-3.95, 0], [-3.8, -0.5]), ACCENT],
    [shape([1.3, -1.15], [-0.1, -1.4, 0.35, -2.9], [0.8, -2, 1.8, -1.6]), ACCENT],
    [shape([0.95, -0.3], [0.8, -1.5, 1.6, -1.6], [2.3, -1.6, 2.6, -1.05], [3.6, -0.85, 3.5, -0.4], [3.2, 0, 1.3, 0]), MAIN], [strip([1.8, -0.36, 0.05], [3.3, -0.36, 0.05]), DARK, 0],
    [shape([1.95, -1.4], [2.7, -1.6, 2.9, -2.6], [3.5, -1.6, 2.5, -1]), ACCENT], [strip([1.65, -1.05, 0.09], [2.35, -0.85, 0.09]), DARK, 0], [fang(2.9, -0.34, 0.14, 0.45), ACCENT],
    [arm([-0.05, -0.85, 0.42], [-0.45, -0.3, 0.33], [0.4, -0.24, 0.27]), MAIN], ...grip(held(0.55, -0.24, 1.57), 0, MAIN),
    ], -0.7, 0),
  ],
};

// Your own soldiers are drawn the same way.
const WALKERS = { ...ENEMIES, ...MEN, piglet: { size: 2.4 } }; // what a witch hut makes of a devil
const men = paintMen({ strip, fang, leg, moved });
Object.assign(BODY, men.body);
Object.assign(DEAD, men.dead);
Object.assign(COLORS, MEN_COLORS);
Object.assign(REACH, MEN_REACH);
// So are the enemies with tricks of their own.
const fiends = paintFiends({ strip, arm, leg, fang, held, placed, moved, turned, spot });
Object.assign(BODY, fiends.body);
Object.assign(DEAD, fiends.dead);
Object.assign(COLORS, FIEND_COLORS);
Object.assign(REACH, FIEND_REACH);

// The dead are darker, whoever was just hit flashes lighter.
const shift = (color, k, to) => `rgb(${[1, 3, 5].map((i) => Math.round(Math.min(255, parseInt(color.slice(i, i + 2), 16) * k + to))).join()})`;

const POSES = [
  ...[[0, 0.16], [0.8, 0], [0, 0.16], [-0.8, 0]].map(([step, lift]) => ({ step, lift, reach: 0 })),
  { step: -0.5, lift: 0.05, reach: -0.7, raised: true },
  { step: 0.7, lift: 0, reach: 0.9 },
  { step: 0.4, lift: 0.3, reach: -0.4 },
];

function draw(g, type, frame) {
  const dead = frame === FRAMES.dead;
  const [dim, light] = dead ? [0.62, 0] : frame === FRAMES.hurt ? [1, 110] : [1, 0];
  g.fillStyle = 'rgba(30,14,20,.36)';
  const [mid, wide] = dead ? [0, 1.9] : STANCE[type] ?? PLAIN;
  g.fill(ellipse(mid, -0.04, wide, 0.36));
  g.lineJoin = 'round';
  g.strokeStyle = INK;
  const { size } = WALKERS[type];
  const pen = (1.12 * (size / 2.3) ** 0.4) / size; // big ones get a thicker line than small ones, but not by as much as they are bigger
  const parts = dead ? DEAD[type]() : BODY[type](POSES[frame]);
  g.lineWidth = pen;
  for (const [path, , line = 1] of parts) if (line) g.stroke(path); // one bold line around the whole, thin ones inside
  g.lineWidth = pen * 0.6;
  const paint = (color) => (color === DARK ? INK : shift(COLORS[type][color], dim, light));
  parts.forEach(([path, color, line = 1], i) => {
    g.lineWidth = pen * 0.6 * line;
    if (line) g.stroke(path);
    g.fillStyle = paint(color);
    g.fill(path);
    if (color !== MAIN || !line) return;
    g.save(); // whatever lies in front leaves a dark edge on it, so every limb stands out from the body
    g.clip(path);
    g.lineWidth = pen * 2.1;
    g.strokeStyle = paint(SHADE);
    for (const [front, c, bold = 1] of parts.slice(i + 1)) if (bold && c !== ACCENT) g.stroke(front);
    g.restore();
  });
}

/** How high up a cursed creature turns to gold, in body radii above the ground. Whatever flies has its feet up in the air. */
export const goldTo = (type) => (WALKERS[type].flies ? 5.1 : 1.9);
/** What a curse lays over a creature: one frame of its sheet, `n` across and `row` down, in gold from its feet up to its chest. `k` is pixels per game unit. One at a time, as all of a boss at once would hold up the game. */
export function halfGold({ sheet, cell, foot }, type, k, n, row) {
  const gold = Object.assign(document.createElement('canvas'), { width: cell, height: cell });
  const g = gold.getContext('2d');
  const lay = (how) => { g.globalCompositeOperation = how; g.drawImage(sheet, n * cell, row * cell, cell, cell, 0, 0, cell, cell); };
  const over = (how, color) => { g.globalCompositeOperation = how; g.fillStyle = color; g.fillRect(0, 0, cell, cell); };
  lay('source-over');
  over('saturation', '#808080'); // light and dark stay, so the lines and shades of the creature do too
  over('color-dodge', '#8c8c8c');
  over('multiply', '#ffc62e');
  lay('destination-in');
  const unit = WALKERS[type].size * k;
  const edge = Array.from({ length: 9 }, (_, j) => [(j / 8) * cell, foot - unit * goldTo(type) + (j % 2 ? 0.3 : -0.16) * unit * (0.6 + ((j * 5) % 4) * 0.25)]); // ragged, and it shines
  g.globalCompositeOperation = 'source-atop';
  g.strokeStyle = '#fff3b4';
  g.lineWidth = unit * 0.22;
  g.beginPath();
  for (const [x, y] of edge) g.lineTo(x, y);
  g.stroke();
  g.globalCompositeOperation = 'destination-out';
  g.lineTo(cell, 0);
  g.lineTo(0, 0);
  g.fill();
  return gold;
}

/** One frame of a sheet, `n` across and `row` down, as a flat dark shape, cut like a stencil: its lines are left open, or a small one would be a blot. The shadow at its feet is left out. */
export function silhouette({ sheet, cell }, n, row) {
  const dark = Object.assign(document.createElement('canvas'), { width: cell, height: cell });
  const g = dark.getContext('2d');
  g.drawImage(sheet, n * cell, row * cell, cell, cell, 0, 0, cell, cell);
  const picture = g.getImageData(0, 0, cell, cell);
  const { data } = picture;
  for (let i = 0; i < data.length; i += 4) {
    const light = (data[i] + data[i + 1] + data[i + 2]) / 3; // that of INK is 30
    data[i + 3] = data[i + 3] < 200 ? 0 : Math.max(0, Math.min(255, (light - 36) * 9));
  }
  g.putImageData(picture, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = INK;
  g.fillRect(0, 0, cell, cell);
  return dark;
}

/** One picture with every frame of every creature, at `k` pixels per game unit. `at[type]` is where its row starts; the one below it looks left.
 * `foot` is how far down in its frame it stands. */
export function paintCreatures(k, types = Object.keys(BODY)) {
  return Object.fromEntries(types.map((type) => {
    const size = WALKERS[type].size * k;
    const cell = Math.ceil(size * REACH[type] * 2);
    const foot = cell - size * GROUND;
    const sheet = Object.assign(document.createElement('canvas'), { width: cell * COUNT, height: cell * 2 }); // one each: a sheet for all is larger than some phones allow
    const g = sheet.getContext('2d');
    for (let i = 0; i < COUNT * 2; i++) {
      const left = i >= COUNT;
      g.save();
      g.setTransform(left ? -size : size, 0, 0, size, ((i % COUNT) + 0.5) * cell, (left ? cell : 0) + foot);
      draw(g, type, i % COUNT);
      g.restore();
    }
    return [type, { sheet, cell, foot }];
  }));
}
