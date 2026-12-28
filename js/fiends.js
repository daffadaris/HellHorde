// The enemies with tricks of their own, drawn by the same rules as the rest of the horde (see js/creatures.js):
// body radii, looking right, feet on 0,0, three flat colors, one oversized feature each.
import { ellipse, shape } from './paint.js';

export const FIEND_REACH = { bomber: 5.3, shaman: 5.7, winged: 6.2, brood: 4.6, furnace: 5.4, digger: 5.4, caller: 5.6, risen: 4.6, scorpion: 5.6, salamander: 5, archfiend: 6 }; // half a frame, in body radii
export const FIEND_COLORS = {
  bomber: ['#5a3b2a', '#c9853f', '#ffe45c'], shaman: ['#2f6b34', '#7ccf4a', '#f6f0d2'], winged: ['#7a1650', '#e0408f', '#ffe1b8'],
  brood: ['#7d8a3a', '#d3dc7a', '#c82838'], furnace: ['#3b3540', '#8f8893', '#ff9a24'],
  digger: ['#4f3b38', '#a3877a', '#ff9f8c'],
  caller: ['#5c4a12', '#c9a227', '#b8ffd9'], risen: ['#b09c66', '#fbf1d0', '#35d68c'], scorpion: ['#66201a', '#c4502e', '#ffd98a'],
  salamander: ['#40344c', '#ffd21f', '#fff6c9'], archfiend: ['#8c1f42', '#ecdcc6', '#ff8f1f'],
};
const [SHADE, MAIN, ACCENT, DARK] = [0, 1, 2, 3];

export function paintFiends({ strip, arm, leg, fang, held, placed, moved, turned, spot }) {
  // A crack with something glowing at the bottom: [x, y, half width] along it.
  const crack = (...points) => [[strip(...points.map(([x, y, w]) => [x, y, w * 1.25])), SHADE, 0], [strip(...points.map(([x, y, w]) => [x, y, w * 0.5])), ACCENT, 0]];
  const larger = (parts, k, x, y) => placed(parts, new DOMMatrix().translate(x, y).scale(k).translate(-x, -y));
  // Corners of a jaw that has swung open by `a` degrees.
  const turnedPoint = (a, ...points) => points.map(([x, y]) => { const [c, s] = [Math.cos(a * Math.PI / 180), Math.sin(a * Math.PI / 180)]; return [(x + 0.3) * c - (y - 0.1) * s - 0.3, (x + 0.3) * s + (y - 0.1) * c + 0.1]; });
  const body = {
    // A wiry runner bent double under a powder keg bigger than itself, with the fuse lit.
    bomber({ step, lift, reach, raised }) {
      const y = -1.25 - lift;
      const spark = lift * 2; // the flame dances
      const keg = [
        [shape([-1.75, y - 0.55], [-2.1, y - 1.7, -1.5, y - 2.75], [-0.3, y - 3.45, 0.95, y - 2.9], [1.3, y - 1.8, 0.95, y - 0.85], [-0.4, y - 0.25, -1.75, y - 0.55]), SHADE],
        [shape([-1.5, y - 2.72], [-0.3, y - 3.4, 0.92, y - 2.88], [1.05, y - 2.5], [-0.3, y - 2.95, -1.68, y - 2.3]), ACCENT, 0.6],
        [shape([-1.86, y - 1.2], [-0.35, y - 0.95, 1.1, y - 1.45], [1.02, y - 1.05], [-0.4, y - 0.5, -1.8, y - 0.8]), ACCENT, 0.6],
        [strip([-0.3, y - 3.05, 0.12], [-0.5, y - 3.7, 0.1], [-1, y - 3.95, 0.09]), DARK],
        [shape([-1.05, y - 3.65], [-1.75, y - 3.75, -1.6, y - 4.5 - spark], [-1.3, y - 4.3], [-1.05, y - 5 - spark], [-0.75, y - 4.35], [-0.45, y - 4.5], [-0.45, y - 3.8, -1.05, y - 3.65]), ACCENT],
      ];
      return [
        [leg(0.3, y + 0.15, -step * 0.75, 0.75), SHADE],
        [arm([0.5, y - 0.4, 0.22], [1.15, y - 0.6, 0.19], [0.8, y - 1.6, 0.2]), SHADE],
        [leg(-0.25, y + 0.15, step * 0.75, 0.85), MAIN],
        [shape([-0.7, y + 0.3], [-1.15, y - 0.3, -0.7, y - 0.8], [0.3, y - 1.1, 1, y - 0.6], [0.9, y, 0.35, y + 0.35]), MAIN],
        ...turned(larger(keg, 1.3, 0.35, y - 0.7), raised ? -10 : reach > 0.5 ? 24 : 0, 0, y - 0.6),
        [shape([0.75, y - 1.15], [1, y - 1.5], [1.7, y - 1.35, 2.05, y - 0.85], [2.6, y - 0.55, 2.5, y - 0.3], [1.9, y - 0.2, 1.5, y + 0.05], [0.9, y + 0.05, 0.6, y - 0.4]), MAIN], // a long rat's face, chin out
        [shape([0.95, y - 1.25], [0.35, y - 1.55, 0.35, y - 2], [1.05, y - 1.85, 1.35, y - 1.35]), MAIN], // an ear laid back
        [shape([1.35, y - 0.24], [1.8, y - 0.42, 2.35, y - 0.38], [1.9, y - 0.12, 1.5, y - 0.05]), DARK, 0], [shape([1.6, y - 0.32], [1.95, y - 0.38], [1.8, y - 0.16]), ACCENT, 0],
        [shape([1.25, y - 1], [1.8, y - 0.8], [1.45, y - 0.65]), ACCENT, 0], spot(1.55, y - 0.8, 0.1, DARK),
        [arm([-0.35, y - 0.35, 0.25], [-1.05, y - 0.1, 0.21], [-1.35, y - 0.95, 0.22]), MAIN],
      ];
    },
    // An old crook-back under a ram's skull, with quills along the hump, leaning on a staff: a claw of bone closed around a green flame.
    shaman({ step, lift, reach, raised }) {
      const y = -1.35 - lift;
      const up = raised ? 0.9 : 0;
      const tx = 2.05 + Math.max(0, reach) * 0.5;
      const top = y - 2.75 - up; // of the staff
      const f = lift * 0.8 + step * 0.1;
      const curl = Array.from({ length: 17 }, (_, i) => { const [a, t] = [(8 - i * 18.6) * Math.PI / 180, i / 16]; const r = 0.95 - t * 0.12 + Math.max(0, t - 0.8) * 1.3; return [-0.4 + Math.cos(a) * r, y - 2.02 + Math.sin(a) * r, 0.42 - t * 0.38 + (i % 3 === 1 ? 0.07 : 0)]; }); // its horn, thick at the brow, the tip hooked forward under the cheek
      const talon = (...p) => [shape(...p.map((q) => q.map((v, i) => (i % 2 ? top + v : tx + 0.1 + v)))), ACCENT];
      return [
        ...[[-1.75, -1.75], [-1.9, -2.5], [-1.5, -3.1]].map(([a, b]) => [shape([-0.75, y - 0.9], [a, y + b + 0.5, a - 0.1, y + b - f], [a + 0.55, y + b + 0.35, -0.2, y - 1.4]), SHADE]), // quills along the hump
        [shape([0.55, y + 0.35], [0.95, y - 0.3, 0.6, y - 0.8], [-0.2, y - 0.6], [-0.2, y + 0.4]), SHADE],
        [leg(0.2, y + 0.3, -step * 0.45, 0.8), SHADE],
        [shape([-0.2, y - 1.7], [-1.5, y - 1.4, -1.45, y - 0.2], [-1.5, y + 0.6, -1.95, y + 1.05 - f], [-1.2, y + 0.85], [-0.85, y + 1.25 - f], [-0.35, y + 0.8], [0.1, y + 1.1], [0.45, y + 0.55], [0.75, y - 0.4, 0.5, y - 1.3]), MAIN], // a ragged pelt over the hump
        [strip([-1.4, y - 0.05, 0.14], [-0.5, y + 0.2, 0.15], [0.55, y - 0.02, 0.14]), SHADE, 0],
        [strip([tx + 0.05, 0 - up, 0.13], [tx - 0.05, y - 1.4 - up, 0.13], [tx + 0.1, top + 0.1, 0.13]), SHADE],
        talon([-0.1, 0.2], [-1.15, 0, -1, -1.15], [-0.62, -0.5, 0, -0.2]), talon([0.1, 0.2], [1.25, 0.05, 1, -0.95], [0.66, -0.45, 0.1, -0.2]),
        [shape(...[[-0.45, -0.25], [-0.85, -0.85, -0.45, -1.5], [-0.25, -1.1], [0.1, -2.25], [0.3, -1.2], [0.6, -1.55], [0.85, -0.7, 0.4, -0.2], [0, 0.05]].map((q) => q.map((v, i) => (i % 2 ? top + v - f * 0.8 : tx + 0.1 + v)))), MAIN],
        talon([-0.3, 0.3], [-0.5, -0.35, -0.12, -0.75], [0.05, -0.3, 0.32, 0.3]), // the talon in front
        [strip(...curl), ACCENT], ...[2, 5, 8, 11].map((i) => { const [[x, v, w], [px, pv], [qx, qv]] = [curl[i], curl[i - 1], curl[i + 1]]; const d = Math.hypot(qx - px, qv - pv); const [u, n] = [(qv - pv) / d, (px - qx) / d]; return [strip([x + u * w * 0.9, v + n * w * 0.9, 0.07], [x - u * w * 0.2, v - n * w * 0.2, 0.03]), SHADE, 0]; }),
        [shape([0.05, y - 1.45], [-0.05, y - 2.25, 0.65, y - 2.35], [1.2, y - 2.25, 1.3, y - 1.75], [1.75, y - 1.25, 1.6, y - 0.75], [1.1, y - 0.6, 0.75, y - 0.95]), ACCENT], // the skull: long, flat, no lower jaw
        [shape([0.5, y - 1.95], [1, y - 1.85], [0.95, y - 1.4, 0.62, y - 1.5]), DARK, 0], spot(0.8, y - 1.67, 0.1, MAIN),
        [strip([1.3, y - 1.15, 0.05], [1.5, y - 1.02, 0.05]), DARK, 0],
        [arm([-0.35, y - 0.7, 0.27], [0.55, y + 0.15, 0.22], [tx - 0.02, y - 0.25 - up * 0.35, 0.24]), MAIN], // low, clear of the teeth
      ];
    },
    // All wing: two torn sails far wider than the skinny body that hangs under them, claws first.
    winged({ step, lift, reach, raised }) {
      const y = -5 - lift;
      const flap = raised ? 1.3 : reach > 0.5 ? -0.9 : step; // up on one stride, down on the next
      const tip = -1.7 - flap * 1.5;
      const wing = (s, x, color) => [
        [shape([x, y - 0.75], [x + s * 0.9, y - 1.1 + tip * 0.5, x + s * 2.3, y - 0.6 + tip], [x + s * 3.2, y - 0.9 + tip * 0.75, x + s * 3.9, y + 0.15 + tip * 0.3], [x + s * 3.1, y - 0.2 + tip * 0.2, x + s * 2.7, y + 0.35 + tip * 0.1], [x + s * 2.1, y - 0.25, x + s * 1.6, y + 0.45], [x + s * 0.9, y - 0.15, x, y + 0.2]), color],
        [strip([x, y - 0.7, 0.17], [x + s * 2.3, y - 0.6 + tip, 0.08]), SHADE, 0], [strip([x + s * 2.2, y - 0.55 + tip, 0.1], [x + s * 2.7, y + 0.2 + tip * 0.1, 0.04]), SHADE, 0], [strip([x + s * 1.4, y - 0.75 + tip * 0.55, 0.1], [x + s * 1.6, y + 0.3, 0.04]), SHADE, 0],
        [shape([x + s * 2.1, y - 0.45 + tip], [x + s * 2.25, y - 1.25 + tip], [x + s * 2.6, y - 0.55 + tip]), ACCENT],
      ];
      return [
        ...wing(1, 0.35, MAIN),
        [strip([-0.35, y + 0.6, 0.2], [-1.3, y + 1, 0.15], [-2.1, y + 0.55, 0.1]), SHADE], [shape([-1.95, y + 0.75], [-2.7, y + 0.75], [-2.35, y - 0.05], [-1.95, y + 0.4]), ACCENT],
        [strip([0.4, y + 0.6, 0.23], [0.85, y + 1.15, 0.17], [0.55, y + 1.65, 0.12]), SHADE], [shape([0.35, y + 1.55], [0.75, y + 1.6], [1.05, y + 2.15], [0.65, y + 1.95], [0.45, y + 2.2]), ACCENT],
        [shape([-0.55, y - 0.65], [0.1, y - 1.1, 0.75, y - 0.6], [0.8, y + 0.3, 0.25, y + 0.95], [-0.5, y + 0.9, -0.6, y + 0.3]), MAIN],
        [strip([-0.1, y + 0.65, 0.26], [0.2, y + 1.3, 0.19], [-0.15, y + 1.8, 0.13]), MAIN], [shape([-0.35, y + 1.7], [0.05, y + 1.75], [0.35, y + 2.35], [-0.05, y + 2.1], [-0.3, y + 2.35]), ACCENT],
        ...wing(-1, -0.2, MAIN),
        [shape([0.3, y - 1.35], [-0.3, y - 1.75, -0.25, y - 2.35], [0.3, y - 2.1, 0.75, y - 1.65]), ACCENT],
        [shape([0.15, y - 0.75], [0.1, y - 1.6, 0.8, y - 1.6], [1.4, y - 1.45, 2.1, y - 0.75], [2.15, y - 0.35], [1.75, y - 0.5], [1.2, y - 0.3, 0.6, y - 0.35]), MAIN], // a beak of a face
        [shape([1, y - 0.55], [1.5, y - 0.6, 1.95, y - 0.55], [1.4, y - 0.15, 0.9, y - 0.35]), DARK, 0.4],
        [shape([0.7, y - 1.25], [1.3, y - 1], [0.95, y - 0.85]), ACCENT, 0],
      ];
    },
    // A torn egg sac dragged along on four crooked legs. The eggs are all sizes, and some have split open.
    brood({ step, lift, reach }) {
      const y = -1.3 - lift * 0.4;
      const swell = lift * 0.8;
      const b = Math.max(0, reach) * 0.4;
      const legs = (x, s, side, color) => [strip([x, y + 0.1, 0.26], [x + side * 0.75, y - 0.75, 0.21], [x + side * 1.05 + s, y * 0.4, 0.17], [x + side * 0.85 + s, 0, 0.1]), color];
      const egg = (x, v, r, a, open) => turned([ // pointed at the top; `open` ones show what is inside
        [shape([x - r, v], [x - r * 1.02, v - r * 1.15, x - r * 0.1, v - r * 1.3], [x + r * 0.9, v - r * 1.25, x + r, v - r * 0.1], [x + r * 0.95, v + r * 0.9, x, v + r], [x - r * 0.95, v + r * 0.9, x - r, v]), MAIN],
        ...(open ? [[shape([x - r * 0.86, v - r * 0.62], [x - r * 0.5, v - r * 0.9], [x - r * 0.2, v - r * 0.5], [x + r * 0.15, v - r * 0.95], [x + r * 0.45, v - r * 0.55], [x + r * 0.88, v - r * 0.72], [x + r * 0.75, v - r * 1.3], [x - r * 0.1, v - r * 1.45], [x - r * 0.75, v - r * 1.25]), DARK, 0.5], [shape([x - r * 0.62, v - r * 0.85], [x - r * 1.05, v - r * 1.85, x - r * 0.05, v - r * 2.15], [x - r * 0.4, v - r * 1.6, x - r * 0.12, v - r * 0.75]), ACCENT, 0.8], [shape([x + r * 0.62, v - r * 0.75], [x + r * 1.1, v - r * 1.6, x + r * 0.25, v - r * 1.95], [x + r * 0.45, v - r * 1.45, x + r * 0.15, v - r * 0.8]), ACCENT, 0.8]] : [[strip([x + r * 0.35, v - r * 0.75, 0.04], [x + r * 0.6, v - r * 0.35, 0.09], [x + r * 0.5, v + r * 0.15, 0.04]), SHADE, 0]]), // pincers feel their way out of the broken shell
      ], a, x, v);
      return [
        legs(0.2, -step * 0.6, 1, SHADE), legs(-1.5, step * 0.6, -1, SHADE),
        ...egg(-1.05, y - 1.65 - swell, 0.42, 24), ...egg(-3.3, y - 0.75 - swell, 0.46, -62), ...egg(-1.75, y - 2 - swell, 0.6, 10), ...egg(-2.65, y - 1.95 - swell, 0.88, -14, true),
        [shape([-0.35, y + 0.15], [-0.75, y + 0.75, -1.3, y + 0.6], [-1.7, y + 1.05, -2.35, y + 0.75], [-3.1, y + 0.75, -3.1, y + 0.1], [-3.55, y - 0.5, -3, y - 1.1 - swell], [-2.75, y - 1.95 - swell, -1.85, y - 1.75 - swell], [-0.9, y - 2.05 - swell, -0.75, y - 1.2], [-0.35, y - 1, -0.35, y - 0.4]), MAIN], // sagging, not round
        [shape([-2.8, y - 1.05 - swell], [-2.35, y - 1], [-2.2, y - 0.7], [-1.95, y - 0.6], [-1.9, y - 0.25], [-1.6, y - 0.05], [-1.55, y + 0.35], [-1.95, y + 0.15], [-2.15, y - 0.15], [-2.4, y - 0.2], [-2.5, y - 0.55], [-2.75, y - 0.65]), SHADE, 0.6], [shape([-2.62, y - 0.92 - swell], [-2.4, y - 0.82], [-2.25, y - 0.55], [-2.05, y - 0.48], [-1.98, y - 0.15], [-1.7, y + 0.15], [-2.05, y - 0.1], [-2.3, y - 0.32], [-2.42, y - 0.62]), ACCENT, 0], // a tear in the skin
        [strip([-2.75, y + 0.35, 0.05], [-2.4, y + 0.45, 0.09], [-2.05, y + 0.3, 0.04]), SHADE, 0],
        [strip([-0.6, y - 0.3, 0.34], [0.4, y - 0.45, 0.24], [0.9, y - 0.6, 0.3]), MAIN], // a waist like a wasp's
        legs(-0.95, -step * 0.6, -1, MAIN), legs(-0.15, step * 0.6, 1, MAIN),
        ...moved([
          [shape([1.2, y - 0.35], [2.05, y - 0.3, 2, y + 0.8 - b], [1.7, y + 0.35, 1.05, y + 0.2]), ACCENT],
          [shape([-0.35, y - 0.3], [-0.1, y - 1, 0.45, y - 1.05], [0.75, y - 1.45], [0.95, y - 1], [1.35, y - 1.2], [1.4, y - 0.8], [2, y - 0.4, 1.85, y - 0.05], [1.2, y + 0.2, 0.7, y + 0.12], [0.2, y + 0.1, -0.35, y - 0.3]), MAIN],
          [shape([0.75, y - 0.05], [1.4, y + 0.15, 1.2, y + 1.05 - b], [0.95, y + 0.55, 0.35, y + 0.2]), ACCENT],
          spot(1.35, y - 0.62, 0.2), spot(0.95, y - 0.8, 0.24), spot(0.6, y - 0.5, 0.15), spot(1.1, y - 0.32, 0.13), // a cluster of red eyes
          spot(1.38, y - 0.62, 0.08, DARK), spot(0.98, y - 0.8, 0.1, DARK),
          [strip([-0.05, y - 0.85, 0.09], [0.45, y - 1.12, 0.09]), SHADE, 0],
        ], 0.85 + b, -0.1),
      ];
    },
    // A blind thing from under the ground: no neck, stub horns, a snout that ends in a ring of raw feelers, and hands like shovels.
    digger({ step, lift, reach, raised }) {
      const y = -1.55 - lift * 0.6;
      const paw = (x, py, a, k, color) => { // the palm, and four thick claws fanned out from it
        const at = (d, n) => [x + (Math.cos(a) * d - Math.sin(a) * n) * k, py + (Math.sin(a) * d + Math.cos(a) * n) * k];
        return [
          ...[[-0.68, -0.3], [-0.24, -0.1], [0.22, 0.1], [0.64, 0.3]].map(([n, turn]) => [shape(at(0.55, n - 0.24), [...at(1.25, n - 0.2 + turn * 0.4), ...at(1.95 - Math.abs(turn) * 0.5, n + turn * 0.95)], [...at(1.15, n + 0.3 + turn * 0.4), ...at(0.5, n + 0.24)]), ACCENT, 0.8]),
          [shape(at(-0.55, -0.35), [...at(-0.2, -1.05), ...at(0.7, -0.95)], [...at(1.05, 0), ...at(0.7, 0.95)], [...at(-0.2, 1.05), ...at(-0.55, 0.35)]), color],
        ];
      };
      const near = raised ? [-0.9, y - 2.55, -1.75] : reach > 0.5 ? [2.75, y + 0.35, 0.1] : [1.75 + step * 0.5, -1.15 - Math.max(0, step) * 0.3, 0.08 - step * 0.12];
      const far = raised ? [0.9, y - 2.75, -1.2] : reach > 0.5 ? [3.2, y, 0.05] : [2.5 - step * 0.5, -1.2 - Math.max(0, -step) * 0.3, 0.05 + step * 0.12];
      const [nx, ny] = [3.05, y - 1.42];
      const feeler = (a, long, w, color) => { const [u, v] = [Math.cos(a + step * 0.08), Math.sin(a + step * 0.08)]; return [strip([nx + u * 0.15, ny + v * 0.15, w], [nx + u * long * 0.6 - v * 0.1, ny + v * long * 0.6 + u * 0.1, w * 0.85], [nx + u * long, ny + v * long, w * 0.3]), color]; };
      return [
        [strip([-1.6, y + 0.1, 0.22], [-2.5, y - 0.15 - lift, 0.15], [-3.1, y - 0.75 - lift, 0.06]), ACCENT], // a bare tail
        [arm([0.9, y - 0.7, 0.36], [far[0] - 0.2, far[1] - 0.1, 0.32]), SHADE], ...paw(...far, 1, SHADE),
        [shape([-0.2 - step * 0.35, y + 0.3], [0.5 - step * 0.35, y + 0.2], [0.4 - step * 0.35, -0.4], [0.9 - step * 0.35, 0], [-0.25 - step * 0.35, 0]), SHADE],
        [fang(1.45, y - 1.8, 0.24, 0.95, -0.12), SHADE], // the far horn
        [shape([-1.35, y + 0.55], [-2.25, y - 0.1, -1.95, y - 1], [-1.9, y - 1.75], [-1.5, y - 1.65], [-1.25, y - 2.35], [-0.8, y - 2.1], [-0.35, y - 2.65], [0, y - 2.2], [1.1, y - 2.25, 1.75, y - 1.8], [2.4, y - 1.75, 3, y - 1.7], [3.15, y - 1.4, 2.95, y - 1.15], [2.1, y - 0.75, 1.5, y + 0.1], [0.6, y + 0.85, -1.35, y + 0.55]), MAIN], // bristles down the back
        [shape([-1.3, y + 0.45], [-0.4, y + 0.2, 0.4, y - 0.05], [1.2, y - 0.3, 1.75, y - 0.55], [1.7, y - 0.2, 1.5, y + 0.1], [0.6, y + 0.8, -1.3, y + 0.45]), SHADE, 0], // the belly in shadow
        [fang(0.75, y - 1.95, 0.3, 1.2, -0.4), SHADE], // and the near one
        [strip([1.15, y - 1.85, 0.12], [1.85, y - 1.52, 0.15], [2.05, y - 1.5, 0.05]), DARK, 0], [shape([1.35, y - 1.58], [1.75, y - 1.45], [1.45, y - 1.36]), ACCENT, 0], // half blind under a heavy brow
        [shape([1.6, y - 1.08], [2.1, y - 1.02, 2.7, y - 1.15], [2.3, y - 0.72, 1.75, y - 0.7]), DARK, 0], [fang(1.95, y - 0.76, 0.1, 0.28), ACCENT, 0], [fang(2.35, y - 0.82, 0.12, 0.3), ACCENT, 0],
        feeler(-1.75, 0.8, 0.17, ACCENT), feeler(1.7, 0.7, 0.17, ACCENT), feeler(-1.05, 1.1, 0.2, ACCENT), feeler(1.05, 0.95, 0.19, ACCENT), feeler(-0.35, 1.2, 0.2, ACCENT), feeler(0.38, 1.1, 0.2, ACCENT), [shape([nx - 0.12, ny - 0.22], [nx + 0.24, ny - 0.1], [nx + 0.2, ny + 0.2], [nx - 0.1, ny + 0.22]), DARK, 0], // the snout
        [shape([-1.75 + step * 0.35, y + 0.2], [-0.75 + step * 0.35, y + 0.4], [-0.8 + step * 0.35, -0.4], [-0.25 + step * 0.35, 0], [-1.6 + step * 0.35, 0]), MAIN],
        [arm([-0.2, y - 0.75, 0.46], [near[0] - 0.4, near[1] - 0.05, 0.34]), MAIN], ...paw(...near, 1.2, MAIN),
      ];
    },
    // An undertaker of a bird: a cloak for a back, stick legs, a bill as long as its body, and a pouch full of the souls it calls with. A dead thing's ribs stand up from its shoulders.
    caller({ step, lift, reach, raised }) {
      const y = -1.75 - lift;
      const call = raised ? -34 : reach > 0.5 ? 16 : 0; // the head goes up to call and down to strike
      const f = lift * 1.2 + step * 0.12;
      const stilt = (x, s, color) => [strip([x, y + 0.2, 0.22], [x - 0.3 + s * 0.5, y * 0.48, 0.15], [x + s, -0.16, 0.12], [x + s + 0.62, -0.05, 0.08]), color];
      return [
        ...[[-1.75, -3.5, 0.2], [-0.95, -4.1, 0.24], [0, -4.2, 0.24]].map(([a, b, w]) => [shape([a * 0.55 - w, y - 1.6], [a - 0.75, y + b * 0.62, a - 0.1, y + b - f * 0.3], [a - 0.2, y + b * 0.66, a * 0.55 + w * 1.5, y - 1.6]), ACCENT]),
        stilt(0.15, -step * 0.6, SHADE), stilt(-0.35, step * 0.6, SHADE),
        [shape([0.75, y - 1.2], [0.9, y - 2.5, -0.25, y - 2.6], [-1.6, y - 2.4, -1.95, y - 0.6], [-2.15, y + 0.4, -2.75, y + 1.15 - f], [-1.95, y + 0.85], [-1.6, y + 1.3 - f], [-1.05, y + 0.7], [-0.6, y + 1.05 - f], [-0.15, y + 0.5], [0.7, y + 0.35, 0.75, y - 1.2]), MAIN],
        [shape([-0.35, y - 1.7], [-1.3, y - 1.2, -1.5, y + 0.15], [-1.95, y + 0.8, -2.3, y + 0.95], [-1.3, y + 0.7, -0.85, y - 0.15], [-0.6, y - 1, -0.35, y - 1.7]), SHADE, 0], // a fold of the cloak
        ...turned([
          [shape([-0.3, y - 2.35], [0.35, y - 2.5, 0.65, y - 3.05], [1.35, y - 2.35], [1.15, y - 1.55, 0.6, y - 1.2], [0.1, y - 1.35], [-0.05, y - 1.75]), SHADE, 0.7],
          [shape([0.95, y - 2.25], [0.4, y - 1.5, 0.75, y - 0.75], [1.2, y - 0.3, 1.5, y - 0.85], [1.75, y - 1.5, 1.6, y - 2.2]), ACCENT], // the pouch
          [shape([1.3, y - 2.5], [2.1, y - 2.05, 3.25, y - 0.65], [2.2, y - 1.45, 1.25, y - 2.05]), SHADE],
          [shape([0.6, y - 2.85], [0.55, y - 3.6, 1.2, y - 3.6], [1.85, y - 3.5, 2.15, y - 2.85], [3.2, y - 1.95, 3.75, y - 0.75], [2.7, y - 1.75, 1.6, y - 2.2], [0.85, y - 2.2, 0.6, y - 2.85]), MAIN],
          [strip([1.5, y - 2.42, 0.05], [2.5, y - 1.8, 0.04]), DARK, 0],
          [shape([1.05, y - 3.1], [1.7, y - 3], [1.5, y - 2.65, 1.1, y - 2.75]), DARK, 0], spot(1.36, y - 2.9, 0.13),
          [strip([0.95, y - 3.32, 0.07], [1.8, y - 3.02, 0.09]), DARK, 0],
        ], call, 0.4, y - 2),
      ];
    },
    // A siege engine on eight legs: flat and low. The tail is jagged plates, and ends in a claw of bone around a rock that still glows.
    scorpion({ step, lift, reach, raised }) {
      const y = -1.35 - lift * 0.5;
      const thrown = reach > 0.5;
      const f = lift * 0.4 + step * 0.06;
      const tail = raised ? [[-1.7, -0.4], [-2.75, -0.95], [-3.25, -1.9], [-3.05, -2.85]] : thrown ? [[-1.55, -0.6], [-2.05, -1.6], [-1.65, -2.6], [-0.75, -3.25]] : [[-1.7, -0.5], [-2.55, -1.3], [-2.55 - f, -2.3], [-1.9 - f, -3.1]];
      const [cx, cy, a] = raised ? [-2.4, y - 3.7, 12] : thrown ? [-0.1, y - 4.1, 95] : [-0.95 - f, y - 3.7, 42];
      const plate = ([x, v], i) => { // drawn from its root to the next one, with a spike on the outside
        const [nx, nv] = tail[i + 1] ?? [cx, cy + 0.6 - y];
        const at = held(x, y + v, Math.atan2(nv - v, nx - x));
        const w = 0.72 - i * 0.08;
        return [shape(at(-0.45, -w * 0.7), [...at(-0.1, -w), ...at(-0.2, -w * 1.95)], [...at(0.45, -w * 1.5), ...at(0.8, -w * 0.62)], at(0.8, w * 0.55), [...at(0.2, w * 1.05), ...at(-0.45, w * 0.75)]), i % 2 ? MAIN : SHADE];
      };
      const talon = (...p) => [shape(...p.map((q) => q.map((n, i) => (i % 2 ? cy + n : cx + n)))), ACCENT];
      const rock = [[shape([cx - 1, cy + 0.05], [cx - 0.75, cy - 0.6], [cx - 0.85, cy - 1.05], [cx - 0.2, cy - 1.3], [cx + 0.15, cy - 1.65], [cx + 0.75, cy - 1.2], [cx + 0.8, cy - 0.7], [cx + 1.1, cy - 0.25], [cx + 0.6, cy + 0.35], [cx - 0.5, cy + 0.4]), SHADE], [strip([cx - 0.75, cy - 0.85, 0.04], [cx - 0.35, cy - 0.8, 0.13], [cx, cy - 0.45, 0.15], [cx + 0.45, cy - 0.5, 0.13], [cx + 0.95, cy - 0.2, 0.04]), ACCENT, 0], [strip([cx + 0.4, cy - 0.5, 0.13], [cx + 0.45, cy - 0.95, 0.1], [cx + 0.2, cy - 1.4, 0.04]), ACCENT, 0]];
      const open = thrown ? 0.35 : 0;
      const thin = (x, s, color) => [strip([x, y + 0.2, 0.24], [x + s * 1.05, y + 0.25, 0.17], [x + s * 1.5 + step * Math.sign(s) * 0.22, -0.04, 0.07]), color];
      const claw = (x, v, k, color) => [
        [strip([1, y + 0.3, 0.24], [x - 0.75 * k, v + 0.5, 0.2], [x - 0.2, v + 0.1, 0.22]), color],
        [shape([x - 0.45 * k, v + 0.3 * k], [x - 0.6 * k, v - 0.45 * k], [x - 0.1 * k, v - 0.6 * k], [x, v - 0.95 * k], [x + 0.35 * k, v - 0.62 * k], [x + 1.2 * k, v - 0.6 * k, x + 1.6 * k, v - 0.05 * k], [x + 1.05 * k, v - 0.22 * k], [x + 0.9 * k, v - 0.02 * k], [x + 0.75 * k, v - 0.18 * k], [x + 0.45 * k, v], [x + 0.85 * k, v + 0.05 * k, x + 1.3 * k, v + 0.4 * k], [x + 0.5 * k, v + 0.7 * k, x - 0.45 * k, v + 0.3 * k]), color],
      ];
      return [
        thin(-1.05, -0.9, SHADE), thin(-0.15, 0.4, SHADE), thin(0.6, 0.85, SHADE), ...claw(2.45, y - 0.5 + step * 0.1, 0.8, SHADE),
        thin(-0.95, -1.25, MAIN), thin(-0.45, -0.6, MAIN), thin(0.3, 0.75, MAIN), thin(0.85, 1, MAIN),
        ...tail.map(plate).reverse(),
        ...turned([talon([-0.3, 0.75], [-1.5 - open, 0.25, -1.1 - open, -1.05], [-0.8 - open, -0.2, 0, 0.35]), talon([0.3, 0.75], [1.5 + open, 0.25, 1.15 + open, -0.95], [0.8 + open, -0.2, 0, 0.35]), ...(thrown ? [] : rock), talon([-0.4, 0.8], [-0.5, 0.05, -0.05, -0.45], [0.2, 0.05, 0.4, 0.8])], a, cx, cy + 0.85),
        [shape([-2.05, y + 0.15], [-2, y - 0.5], [-1.6, y - 0.75], [-1.45, y - 1.1], [-1, y - 0.88], [-0.75, y - 1.25], [-0.25, y - 0.92], [0.1, y - 1.2], [0.5, y - 0.88], [1.1, y - 0.85, 1.35, y - 0.6], [1.95, y - 0.35, 1.75, y + 0.15], [1.2, y + 0.5, 0, y + 0.45], [-1.6, y + 0.5, -2.05, y + 0.15]), MAIN], // ridged plates
        ...[[-1.05, -0.8], [-0.3, -0.85], [0.45, -0.8]].map(([x, v]) => [strip([x, y + v, 0.07], [x - 0.2, y - 0.2, 0.09], [x - 0.1, y + 0.35, 0.05]), SHADE, 0]),
        [strip([1, y - 0.72, 0.09], [1.62, y - 0.42, 0.11]), DARK, 0], [shape([1.12, y - 0.5], [1.58, y - 0.28], [1.2, y - 0.2]), ACCENT, 0],
        ...claw(2.55, y + 0.32 - step * 0.1, 1.1, MAIN),
      ];
    },
    // A long low lizard under a sail as big as itself, cracked like cooling lava. In the lava only the sail shows, so that is dark against the glow.
    salamander({ step, lift, reach, raised }) {
      const y = -0.75 - lift * 0.4;
      const [far, up] = reach > 0.5 ? [0.45, 0] : raised ? [-0.35, -0.4] : [0, step * 0.06];
      const gape = raised ? 0.75 : reach > 0.5 ? 0.12 : 0.32 + lift;
      const foot = (x, s, color) => [strip([x, y + 0.1, 0.3], [x + s * 0.3 - 0.3, y + 0.35, 0.22], [x + s * 0.35 + 0.1, -0.12, 0.17], [x + s * 0.35 + 0.6, -0.05, 0.12]), color];
      const ribs = [[-2.15, -1.7], [-1.75, -2.95], [-0.8, -3.75], [0.3, -3.5], [1.05, -2.35]].map(([x, v]) => [x - lift * 0.5, y + v]);
      const tooth = (x, v, w, h, lean = 0) => [shape([x - w, v], [x + lean, v + h], [x + w, v]), ACCENT, 0.6];
      return [
        foot(1.05, -step, SHADE), foot(-1.05, step, SHADE),
        [shape([-1.5, y - 0.3], ribs[0], [-1.7, y - 2.1], ribs[1], [-1.05, y - 2.8], ribs[2], [-0.15, y - 3], ribs[3], [0.75, y - 2.55], ribs[4], [1.05, y - 0.4]), SHADE],
        ...ribs.map(([x, v], i) => [strip([-1.1 + i * 0.5, y - 0.4, 0.1], [x * 0.94, v + 0.35, 0.06]), MAIN, 0]),
        [shape([-1.2, y - 0.45], [-2.4, y - 0.5, -3, y - 0.95 + step * 0.25], [-3.7, y - 1.3 + step * 0.3, -4.2, y - 0.6 + step * 0.2], [-3.4, y - 0.6 + step * 0.2, -2.7, y + 0.15], [-1.9, y + 0.6, -1.1, y + 0.4]), MAIN],
        [shape([-1.7, y + 0.1], [-1.5, y - 0.75, 0, y - 0.7], [1.2, y - 0.7, 1.7, y - 0.2], [1.5, y + 0.45, 0, y + 0.45], [-1.4, y + 0.55, -1.7, y + 0.1]), MAIN],
        ...crack([-3, y - 0.5 + step * 0.15, 0.03], [-2.6, y - 0.32, 0.09], [-2.2, y - 0.3, 0.1], [-1.8, y - 0.05, 0.03]), ...crack([-2.45, y - 0.32, 0.08], [-2.3, y, 0.03]), ...crack([-0.8, y - 0.62, 0.05], [-0.62, y - 0.3, 0.12], [-0.2, y - 0.12, 0.14], [0.25, y - 0.18, 0.12], [0.6, y - 0.5, 0.04]), ...crack([-0.25, y - 0.12, 0.12], [-0.3, y + 0.15, 0.1], [-0.1, y + 0.4, 0.04]),
        ...moved([
          [shape([1.05, y - 0.55], [0.5, y - 0.9, 0.35, y - 1.6], [1.1, y - 1.15, 1.7, y - 1]), SHADE], // a horn laid back
          [shape([1.15, y - 0.2], [2.6, y - 0.4], [3.45, y - 0.25], [3.3, y + gape], [1.6, y + 0.35]), DARK],
          [shape([1, y - 0.15], [1.5, y + 0.1], [2.3, y + gape * 0.6], [3.3, y + 0.02 + gape], [3.45, y + 0.25 + gape], [2.5, y + 0.5 + gape * 0.7, 1.7, y + 0.5], [1.1, y + 0.4]), MAIN],
          tooth(2.1, y + 0.05 + gape * 0.45, 0.13, -0.3), tooth(2.65, y + 0.03 + gape * 0.75, 0.14, -0.4, 0.1), tooth(3.15, y + 0.06 + gape, 0.13, -0.48, -0.06),
          [shape([1, y + 0.1], [0.95, y - 0.7], [1.35, y - 0.9], [1.8, y - 1.25, 2.3, y - 0.95], [2.6, y - 0.75], [3, y - 0.9], [3.75, y - 0.7, 3.8, y - 0.25], [3.65, y - 0.02], [2.6, y - 0.08], [1.7, y - 0.02]), MAIN], // a long snout with a knob on it
          tooth(3.45, y - 0.06, 0.15, 0.5, 0.05), tooth(2.95, y - 0.09, 0.13, 0.32, -0.08), tooth(2.4, y - 0.09, 0.14, 0.42, 0.08),
          [shape([1.65, y - 0.72], [2.4, y - 0.5], [2, y - 0.36, 1.7, y - 0.42]), ACCENT, 0], [strip([2.02, y - 0.64, 0.05], [2, y - 0.42, 0.05]), DARK, 0], [strip([1.5, y - 0.88, 0.09], [2.5, y - 0.55, 0.13]), DARK, 0], // a slit under a heavy brow
          [shape([3.3, y - 0.6], [3.58, y - 0.52], [3.35, y - 0.42]), DARK, 0],
        ], far, up),
        foot(1, step, MAIN), foot(-1.1, -step, MAIN),
      ];
    },
    // The one the Mouth was keeping back: a pale giant that is mostly jaws, dragging its fists, with antlers that burn at the tips.
    archfiend({ step, lift, reach, raised }) {
      const y = -1.75 - lift * 0.3;
      const blow = reach > 0.5;
      const gape = raised ? 34 : blow ? 6 : 15 + lift * 30;
      const [hx, hy, tilt] = raised ? [0.75, y - 2.5, -30] : blow ? [1.75, y - 1.55, 16] : [1.3, y - 1.95 - lift * 0.3, 2];
      const tooth = (x, v, w, h) => [shape([x - w, v], [x + w * 0.1, v + h], [x + w, v]), MAIN, 0.6];
      const horn = (x, v, tx, tv, w) => [shape([x - w, v], [(x + tx) / 2 - w * 1.4, (v + tv) / 2 + 0.5, tx, tv], [(x + tx) / 2 + w * 0.9, (v + tv) / 2 + 0.15, x + w, v]), SHADE];
      const flame = (x, v, k, s = 1) => [shape(...[[-0.22, 0.18], [-0.75, -0.35, -0.3, -0.85], [0, -1.2, -0.3, -1.75 - lift], [0.6, -1.45, 0.45, -0.7], [0.62, -0.8, 0.66, -1.05], [0.95, -0.2, 0.26, 0.18]].map((q) => q.map((n, i) => (i % 2 ? v + n * k : x + n * k * s)))), ACCENT, 0.7]; // no two of a size
      const antler = (beam, tines, sizes) => [
        ...tines.map(([x, v, tx, tv]) => [strip([x, v, 0.2], [(x + tx) / 2, (v + tv) / 2 + 0.12, 0.16], [tx, tv, 0.08]), SHADE]),
        [strip(...beam.map(([x, v], i) => [x, v, 0.3 - i * 0.065])), SHADE], ...[beam[3], ...tines.map((t) => t.slice(2))].map(([x, v], i) => flame(x, v, sizes[i], i % 2 ? -1 : 1)),
      ];
      const claws = (x, v, color) => [[shape([x - 0.55, v - 0.45], [x, v - 0.75, x + 0.6, v - 0.4], [x + 0.75, v + 0.1], [x - 0.5, v + 0.2]), color], ...[-0.35, 0.1, 0.55].map((d) => [shape([x + d - 0.17, v + 0.02], [x + d + 0.35, v + 0.15, x + d + 0.3, v + 0.6], [x + d + 0.18, v + 0.02]), SHADE, 0.6])];
      const [fx, fy] = raised ? [2.7, y - 3.1] : blow ? [3.4, -0.7] : [2.5 - step * 0.35, -0.62];
      const [nx, ny] = raised ? [-2.3, y - 2.6] : blow ? [2.3, -0.65] : [0.55 + step * 0.45, -0.6];
      const foot = (x, w, color) => [[leg(x, y + 0.2, step * 0.1, w), color]];
      const skull = [
        ...antler([[0.9, -1], [1.6, -1.75], [1.75, -2.5], [1.45, -3.2]], [[1.55, -1.7, 2.5, -2.1], [1.75, -2.4, 2.5, -2.95]], [0.72, 0.62, 0.42]),
        ...antler([[-0.35, -0.95], [-1.25, -1.7], [-1.45, -2.6], [-0.95, -3.45]], [[-1.1, -1.6, -2.3, -1.75], [-1.45, -2.35, -2.45, -2.85], [-0.8, -1.3, -0.35, -2.2]], [0.8, 0.45, 0.68, 0.36]),
        [shape([-0.5, 0], [0.4, -0.7], [2.3, -0.35], [2.2, 0.1], ...turnedPoint(gape, [2.2, 0.35], [0.5, 0.75])), DARK],
        ...(gape > 10 ? [[(([a, b, c, d, e, f]) => shape(a, [...b, ...c], [...d, ...e], f))(turnedPoint(gape / 2, [0.3, -0.1], [1, -0.05], [1.95, -0.12], [1.25, 0.3], [0.7, 0.32], [0.3, 0.32])), ACCENT, 0]] : []), // the fire in its throat, a tongue behind the teeth
        ...turned([
          [shape([-0.8, -0.1], [0.1, 0.25], [2.2, 0.3], [2.75, 0], [2.7, 0.75, 1.7, 0.95], [0.3, 1.25, -0.75, 0.75]), MAIN],
          tooth(0.75, 0.32, 0.15, -0.4), tooth(1.25, 0.32, 0.15, -0.45), tooth(1.75, 0.32, 0.15, -0.4), tooth(2.4, 0.2, 0.2, -0.75),
        ], gape, -0.3, 0.1),
        tooth(0.7, -0.18, 0.16, 0.4), tooth(1.15, -0.14, 0.16, 0.5), tooth(1.6, -0.14, 0.16, 0.42), tooth(2.2, -0.2, 0.21, 0.75),
        [shape([-0.95, 0.35], [-1.35, -1, -0.2, -1.4], [0.9, -1.75, 1.5, -1.1], [2.5, -1, 2.7, -0.45], [2.65, -0.15], [0.4, -0.12], [-0.2, 0.55]), MAIN],
        [shape([0.2, -0.95], [1, -1.2], [1.55, -0.95], [1.2, -0.62], [0.5, -0.6]), SHADE, 0], [shape([0.6, -0.88], [1.35, -0.85], [1.05, -0.65]), ACCENT, 0],
        [shape([2.2, -0.75], [2.5, -0.65], [2.25, -0.55]), DARK, 0],
      ];
      return [
        [strip([-1, y + 0.2, 0.3], [-2, y + 0.9, 0.22], [-3, y + 0.7, 0.16], [-3.4, y - 0.1 - lift, 0.12]), MAIN], [shape([-3.4, y - 0.05 - lift], [-4.1, y - 0.35 - lift, -4, y - 0.65 - lift], [-3.45, y - 1.3 - lift], [-2.8, y - 0.75 - lift], [-2.75, y - 0.4 - lift, -3.4, y - 0.05 - lift]), SHADE],
        [arm([1.1, y - 1.5, 0.5], raised ? [2.1, y - 1.9, 0.42] : [2.2 + (blow ? 0.4 : 0), y - 0.75, 0.42], [fx, fy - 0.2, 0.36]), SHADE], ...claws(fx, fy, SHADE),
        ...foot(0.55 - step * 0.3, 1.5, SHADE), ...foot(-0.75 + step * 0.3, 1.7, MAIN),
        ...[[-1.6, -1, -2.5, -1.4], [-1.5, -1.8, -2.4, -2.5]].map(([x, v, tx, tv]) => horn(x, y + v + 0.3, tx, y + tv + 0.3, 0.36)),
        [shape([-1.2, y + 0.45], [-2.1, y - 0.6, -1.7, y - 1.7], [-1.2, y - 2.8, 0.2, y - 2.7], [1.6, y - 2.4, 1.75, y - 1.2], [1.6, y, 0.8, y + 0.5], [-0.2, y + 0.8, -1.2, y + 0.45]), MAIN],
        [shape([0.3, y - 0.95], [1.5, y - 1], [1.45, y - 0.3], [0.95, y + 0.25], [0.35, y - 0.1]), SHADE, 0], [strip([0.45, y - 0.6, 0.07], [1.4, y - 0.7, 0.07]), MAIN, 0], [strip([0.5, y - 0.2, 0.07], [1.25, y - 0.3, 0.07]), MAIN, 0],
        [shape([-1, y + 0.05], [0.3, y + 0.45], [1.1, y + 0.05], [1, y + 0.9], [0.55, y + 0.65], [0.2, y + 1.2], [-0.2, y + 0.75], [-0.7, y + 1.1]), SHADE],
        ...placed(turned(skull, tilt, 0, 0), new DOMMatrix().translate(hx, hy).scale(0.98, 1.24)),
        [arm([-0.75, y - 1.55, 0.68], raised ? [-1.7, y - 1.4, 0.52] : [blow ? 0.6 : -0.75 + step * 0.15, y - 0.55, 0.5], [nx, ny - 0.2, 0.42]), MAIN], ...claws(nx, ny, MAIN),
      ];
    },
    // What gets up of a devil: its horns, its ribs and a leg bone for a club.
    risen({ step, lift, reach, raised }) {
      const y = -1.35 - lift;
      const [hx, hy, a] = raised ? [-0.9, y - 1.9, -2.2] : reach > 0.5 ? [1.6, y - 0.1, 0.35] : [1.15, y - 0.1, -0.95];
      const at = held(hx, hy, a);
      const shin = (x, s, color) => [strip([x, y + 0.25, 0.17], [x + s * 0.7 + 0.22, y * 0.42, 0.13], [x + s, -0.16, 0.13], [x + s + 0.55, -0.06, 0.1]), color];
      return [
        shin(0.15, -step * 0.6, SHADE), shin(-0.2, step * 0.6, MAIN),
        [strip([0, y + 0.3, 0.2], [-0.3, y - 0.45, 0.17], [0.05, y - 1.25, 0.17]), SHADE], // the spine
        ...[-0.05, -0.5, -0.95].map((v, i) => [shape([-0.4 + i * 0.12, y + v], [0.35, y + v - 0.35, 0.95 - i * 0.05, y + v + 0.02], [0.85, y + v + 0.3, 0.4, y + v + 0.28], [0.65, y + v + 0.02, -0.4 + i * 0.12, y + v + 0.22]), MAIN, 0.8]),
        [shape([-0.35, y - 1.9], [-1.35, y - 2.35, -0.85, y - 3.35], [-0.45, y - 2.65, 0.2, y - 2.3]), MAIN],
        [shape([0.45, y - 2.2], [0.6, y - 2.8], [0.85, y - 2.55], [1.1, y - 2.75], [1.05, y - 2]), MAIN], // this horn is broken off
        [shape([-0.45, y - 1.6], [-0.45, y - 2.35, 0.3, y - 2.35], [1.2, y - 2.25, 1.4, y - 1.65], [1.75, y - 1.4], [1.7, y - 1.1], [1.25, y - 1.15], [1.15, y - 0.85], [0.55, y - 0.9], [0.4, y - 1.2, -0.45, y - 1.6]), MAIN],
        [shape([0.45, y - 1.85], [1.1, y - 1.75], [1.05, y - 1.3, 0.7, y - 1.3], [0.35, y - 1.4, 0.45, y - 1.85]), DARK, 0], spot(0.8, y - 1.55, 0.17),
        [strip([0.7, y - 1.12, 0.04], [0.72, y - 0.92, 0.04]), DARK, 0], [strip([0.95, y - 1.12, 0.04], [0.95, y - 0.92, 0.04]), DARK, 0], [shape([1.42, y - 1.45], [1.6, y - 1.38], [1.45, y - 1.25]), DARK, 0],
        [strip([...at(-0.5, 0), 0.13], [...at(1.5, 0), 0.13]), MAIN], ...[-0.22, 0.22].map((n) => [ellipse(...at(1.65, n), 0.25), MAIN, 0.8]),
        [strip([0.1, y - 0.95, 0.15], [raised ? -0.5 : 0.45, y - 0.35 - (raised ? 0.6 : 0), 0.12], [hx, hy, 0.17]), MAIN],
      ];
    },
    // A kiln that walks: a cracked iron belly with a mouth full of fire, crooked chimneys for shoulders, fists of cooled slag, a small head sunk between them.
    furnace({ step, lift, reach, raised }) {
      const y = -1.5 - lift * 0.3;
      const blow = Math.max(0, reach);
      const glow = lift * 1.2;
      const [fx, fy] = raised ? [1.1, y - 3.6] : blow ? [2.2, -0.75] : [-1.75 + step * 0.3, -0.85];
      const [ex, ey] = raised ? [-0.6, y - 2.9] : blow ? [0.2, y - 1.05] : [-2.15 + step * 0.1, y - 0.55];
      const chimney = (x, top, w, bend, color) => { // built of lumps, one leaning on the other
        const mid = (top - 1.6) / 2;
        return [
          [shape([x - w * 1.15, y - 1.5], [x - w * 0.95 + bend * 0.5, y + mid + 0.5], [x - w * 1.2 + bend, y + mid], [x - w * 0.75 + bend * 0.7, y + mid - 0.45], [x - w * 0.95 + bend * 0.2, y + top], [x + w * 0.95 + bend * 0.2, y + top], [x + w * 0.7 + bend * 0.8, y + mid - 0.4], [x + w * 1.05 + bend, y + mid + 0.1], [x + w * 0.8 + bend * 0.4, y + mid + 0.55], [x + w * 1.2, y - 1.5]), color],
          [shape([x - w * 0.8, y + top - 0.1], [x - w * 1.5, y + top - 0.8 - glow, x - w * 0.7, y + top - 1.3 - glow], [x - w * 0.35, y + top - 0.8], [x + w * 0.15, y + top - 1.75 - glow], [x + w * 0.5, y + top - 0.85], [x + w * 1.1, y + top - 1.15], [x + w * 1.3, y + top - 0.4, x + w * 0.8, y + top - 0.05]), ACCENT],
          [shape([x - w * 1.35, y + top + 0.35], [x - w * 1.5, y + top - 0.05], [x - w * 0.9, y + top - 0.35], [x - w * 0.35, y + top - 0.08], [x + w * 0.3, y + top - 0.3], [x + w * 0.75, y + top - 0.02], [x + w * 1.4, y + top - 0.25], [x + w * 1.25, y + top + 0.4], [x, y + top + 0.22]), SHADE], // a broken rim
        ];
      };
      const fist = (x, v, color = SHADE) => [shape([x - 0.8, v + 0.05], [x - 0.75, v - 0.5], [x - 0.25, v - 0.62], [x + 0.05, v - 0.82], [x + 0.55, v - 0.6], [x + 0.95, v - 0.2], [x + 0.75, v + 0.2], [x + 0.85, v + 0.6], [x + 0.1, v + 0.72], [x - 0.65, v + 0.62]), color];
      const foot = (x, w, color) => [shape([x - 0.55 * w, y + 0.6], [x + 0.5 * w, y + 0.6], [x + 0.45 * w, -0.6], [x + 0.9 * w, -0.45], [x + 1.05 * w, 0], [x - 0.7 * w, 0], [x - 0.85 * w, -0.35], [x - 0.55 * w, -0.65]), color];
      const bar = (x, bow) => [strip([x - 0.05, y - 0.95, 0.13], [x + bow, y - 0.2, 0.09], [x + 0.05, y + 0.66, 0.14]), SHADE, 0.6];
      return [
        [arm([1.2, y - 1.3, 0.42], [2 + blow * 0.5, y - 0.8, 0.36], [2.35 + blow - step * 0.15, -0.95, 0.34]), SHADE], fist(2.45 + blow, -0.65),
        foot(0.65 - step * 0.35, 0.85, SHADE), foot(-0.65 + step * 0.35, 0.95, MAIN),
        ...turned(chimney(-1.05, -3.6, 0.5, -0.3, MAIN), -20, -1, y - 1.4), ...turned(chimney(-0.1, -3.1, 0.38, 0.26, MAIN), -4, 0, y - 1.4),
        [shape([-1.35, y + 0.75], [-1.95, y + 0.1], [-1.95, y - 0.75], [-1.65, y - 1.5], [-1.05, y - 2.1], [-0.2, y - 2.3], [0.7, y - 2.15], [1.5, y - 1.6], [1.8, y - 0.7], [1.75, y + 0.15], [1.25, y + 0.75], [0, y + 1.05, -1.35, y + 0.75]), MAIN], // cast in one rough piece
        ...crack([-1.75, y - 0.7, 0.05], [-1.35, y - 0.95, 0.13], [-1.15, y - 1.4, 0.13], [-0.6, y - 1.55, 0.12], [-0.35, y - 1.95, 0.05]), ...crack([-1.3, y - 1.05, 0.11], [-1.05, y - 0.6, 0.1], [-1.2, y - 0.2, 0.05]), ...crack([0.55, y - 1.95, 0.05], [0.75, y - 1.45, 0.12], [0.6, y - 1.1, 0.05]),
        [shape([-0.75, y + 0.35], [-0.8, y - 0.35], [-0.35, y - 0.85], [0.1, y - 0.8], [0.45, y - 1.1], [1.05, y - 0.75], [1.45, y - 0.15], [1.3, y + 0.45], [0.35, y + 0.75, -0.75, y + 0.35]), DARK],
        [shape([-0.5, y + 0.33], [-0.65, y - 0.1, -0.25, y - 0.35 - glow], [0, y - 0.1], [0.3, y - 0.75 - glow], [0.65, y - 0.15], [1, y - 0.5 - glow], [1.3, y, 1.15, y + 0.38], [0.35, y + 0.58, -0.5, y + 0.33]), ACCENT, 0],
        bar(-0.22, -0.12), bar(0.38, 0.1), bar(0.95, 0.16),
        [shape([1, y - 2.35], [0.35, y - 2.9, 0.55, y - 3.55], [1, y - 3.1, 1.5, y - 2.75]), SHADE], [shape([1.9, y - 2.5], [2.4, y - 2.9, 2.45, y - 3.45], [2.8, y - 2.8, 2.35, y - 2.2]), SHADE], // horns of slag
        [shape([0.65, y - 1.3], [0.6, y - 2.05], [0.95, y - 2.75], [1.45, y - 2.6], [1.85, y - 2.85], [2.4, y - 2.5], [2.7, y - 1.85], [2.35, y - 1.35]), MAIN], // a head like a lump of ore
        [shape([1.15, y - 2.2], [1.65, y - 2.12], [1.85, y - 1.85], [1.5, y - 1.72], [1.1, y - 1.85]), DARK, 0], [shape([1.25, y - 2.06], [1.7, y - 1.93], [1.35, y - 1.84]), ACCENT, 0], [shape([2.05, y - 2.1], [2.5, y - 2.15], [2.55, y - 1.85], [2.15, y - 1.78]), DARK, 0], [shape([2.12, y - 1.94], [2.45, y - 2.05], [2.35, y - 1.86]), ACCENT, 0], // two holes, not alike
        [strip([1, y - 2.36, 0.08], [1.85, y - 2.02, 0.12], [2.6, y - 2.24, 0.07]), SHADE, 0],
        [shape([0.7, y - 1.65], [1.15, y - 1.45], [1.7, y - 1.52], [2.3, y - 1.4], [2.8, y - 1.7], [2.85, y - 1.05], [2.45, y - 0.72], [1.4, y - 0.7], [0.85, y - 1.05]), SHADE], [fang(1.4, y - 1.38, 0.15, 0.4, -0.06), ACCENT], [fang(1.95, y - 1.4, 0.11, 0.24), ACCENT], [fang(2.4, y - 1.4, 0.16, 0.48, 0.06), ACCENT],
        [arm([-1.1, y - 1.3, 0.55], [ex, ey, 0.42], [fx - 0.1, fy - 0.3, 0.4]), MAIN],
        fist(fx, fy), [strip([fx - 0.78, fy - 0.3, 0.05], [fx - 0.4, fy - 0.2, 0.1], [fx - 0.2, fy + 0.1, 0.12], [fx + 0.25, fy + 0.15, 0.11], [fx + 0.45, fy + 0.45, 0.08], [fx + 0.5, fy + 0.65, 0.03]), ACCENT, 0], [strip([fx + 0.2, fy + 0.13, 0.1], [fx + 0.35, fy - 0.2, 0.08], [fx + 0.3, fy - 0.65, 0.03]), ACCENT, 0], // still hot inside
      ];
    },
  };

  const dead = {
    bomber: () => [ // what is left of the keg
      [shape([-1.9, 0], [-1.75, -0.8], [-1.2, -0.35], [-0.9, -1], [-0.5, -0.3], [-0.1, 0]), SHADE], [shape([0.9, 0], [1.1, -0.75], [1.6, -0.2], [2.2, -0.45], [2.1, 0]), SHADE],
      [strip([-0.6, -0.25, 0.25], [0.4, -0.35, 0.3], [1.3, -0.12, 0.16]), MAIN], [shape([-1.3, -0.35], [-0.7, -0.6], [-0.6, -0.4], [-1.2, -0.15]), ACCENT],
    ],
    shaman: () => [
      [strip([-2.6, -0.15, 0.12], [2.5, -0.35, 0.12]), SHADE], [shape([2.3, -0.1], [2.4, -0.9, 3.1, -0.9], [2.8, -0.5], [3.3, -0.2], [2.8, 0.1, 2.3, -0.1]), ACCENT],
      [shape([-1.9, 0], [-1.7, -0.9, -0.6, -1], [0.5, -0.9, 0.7, 0]), MAIN], [strip([-1.4, -0.2, 0.2], [-2.3, -0.35, 0.16], [-2.8, -0.1, 0.12]), MAIN],
      ...[[-0.2, -1.6], [0.3, -1.8]].map(([a, b]) => [shape([0.5, -0.5], [a, b], [0.9, -0.6]), ACCENT]),
      [shape([0.6, -0.1], [0.6, -0.95, 1.2, -0.95], [2, -0.75, 2.2, -0.25], [1.6, 0, 0.6, -0.1]), ACCENT], [shape([1.05, -0.65], [1.45, -0.6], [1.25, -0.35]), DARK, 0],
    ],
    winged: () => [
      [shape([0.2, -0.3], [1, -1.6, 2.4, -1.5], [2.2, -1, 3.3, -0.4], [2.3, -0.5, 1.9, 0], [1.2, -0.3, 0.2, 0]), MAIN], [strip([0.4, -0.5, 0.12], [2.3, -1.4, 0.06]), SHADE, 0],
      [shape([-0.3, -0.2], [-1.3, -1.1, -2.6, -0.8], [-2.4, -0.4, -3.2, 0], [-1.6, -0.1, -0.3, 0]), MAIN], [strip([-0.4, -0.35, 0.12], [-2.4, -0.7, 0.06]), SHADE, 0],
      [shape([-0.8, 0], [-0.7, -0.75, 0.1, -0.75], [0.7, -0.6, 0.7, 0]), MAIN], [shape([0.5, -0.05], [0.5, -0.8, 1, -0.75], [1.6, -0.5, 1.9, -0.05]), MAIN], [strip([0.85, -0.5, 0.07], [1.2, -0.32, 0.07]), DARK, 0],
    ],
    brood: () => [ // an empty skin
      ...[-1.5, -0.5, 0.6].map((x) => [strip([x, -0.3, 0.22], [x * 1.3, -1.2, 0.17], [x * 1.1 + 0.4, -1.55, 0.09]), SHADE]),
      [shape([-2.4, 0], [-2.3, -0.55], [-1.7, -0.4], [-1.3, -0.85], [-0.8, -0.35], [-0.2, -0.7], [0.3, -0.45], [0.8, 0]), MAIN], [shape([-1.9, -0.05], [-1.2, -0.45, -0.3, -0.05]), SHADE, 0],
      [shape([0.5, 0], [0.5, -0.8, 1.2, -0.75], [1.8, -0.5, 1.8, 0]), MAIN], [shape([1.6, -0.2], [2.3, -0.35, 2.5, 0], [1.7, 0.05]), ACCENT],
    ],
    digger: () => [
      [strip([-1.7, -0.2, 0.18], [-2.7, -0.25, 0.08]), ACCENT], [shape([-1.8, 0], [-1.9, -1.1, -0.7, -1.15], [0.8, -1.2, 1.5, -0.35], [1.4, 0]), MAIN],
      ...[[2, -0.75], [2.35, -0.45], [2.4, -0.08]].map(([x, v]) => [strip([1.35, -0.28, 0.16], [x, v, 0.06]), ACCENT]), [strip([0.7, -0.65, 0.07], [1.05, -0.45, 0.07]), DARK, 0],
      ...[-1.5, 0.2].map((x) => [shape([x - 0.45, -0.7], [x - 0.55, -1.8], [x - 0.15, -1.1], [x + 0.05, -2], [x + 0.3, -1.1], [x + 0.6, -1.7], [x + 0.5, -0.7]), ACCENT]),
    ],
    scorpion: () => [ // on its back, legs in the air, the rock beside it
      ...[-1.1, -0.4, 0.4, 1].map((x) => [strip([x, -0.5, 0.15], [x + 0.35, -1.3, 0.12], [x - 0.05, -1.6, 0.07]), SHADE]),
      [shape([-1.9, -0.05], [-1.7, -0.95, 0, -0.95], [1.6, -0.9, 1.7, -0.05]), MAIN], [strip([-1.5, -0.3, 0.3], [-2.4, -0.25, 0.26], [-3, -0.3, 0.2]), SHADE],
      [shape([1.5, -0.1], [1.6, -0.75, 2.2, -0.7], [2.9, -0.6, 2.8, -0.35], [2.3, -0.35], [2.6, -0.05]), MAIN], [shape([-3.9, 0], [-4, -0.6], [-3.4, -0.9], [-2.9, -0.4], [-3.1, 0]), SHADE], [strip([-3.8, -0.5, 0.04], [-3.5, -0.35, 0.09], [-3.15, -0.5, 0.04]), ACCENT, 0],
    ],
    salamander: () => [ // on its side, the sail folded over the ground
      [shape([-1.4, -0.4], [-1.9, -1.5], [-0.9, -1.3], [-0.5, -1.9], [0.2, -1.3], [1.1, -1.6], [1.1, -0.4]), SHADE],
      [shape([-0.9, -0.05], [-2.4, 0.1, -3.7, -0.5], [-2.6, -0.8, -1.2, -0.75], [0.3, -1.05, 1.4, -0.6], [2.6, -0.8, 3.1, -0.2], [2.4, 0.05, 1.3, -0.05]), MAIN],
      [strip([-2.3, -0.4, 0.05], [-1.8, -0.55, 0.12], [-1.3, -0.35, 0.11], [-0.7, -0.55, 0.13], [-0.1, -0.35, 0.12], [0.6, -0.55, 0.05]), SHADE, 0], [strip([2.1, -0.55, 0.06], [2.5, -0.4, 0.06]), DARK, 0],
    ],
    archfiend: () => [
      [shape([-2.3, 0], [-2.5, -1.3, -1, -1.6], [0.8, -1.8, 1.4, -0.8], [1.5, 0]), MAIN], [arm([-1, -0.9, 0.5], [-2, -0.4, 0.4], [-3.4, -0.25, 0.3]), MAIN],
      [shape([1, 0], [0.8, -0.9], [1.6, -0.5], [3.6, -0.4], [3.7, 0]), MAIN], [shape([1.1, -0.8], [3.4, -0.5], [3.3, -0.75], [1.4, -1.2]), DARK],
      [shape([0.7, -0.8], [0.5, -2, 1.7, -2.1], [3, -2, 3.8, -1.2], [3.7, -0.9], [1.6, -1]), MAIN], ...[1.9, 2.5, 3.3].map((x) => [shape([x - 0.15, -1], [x, -0.6], [x + 0.17, -0.97]), MAIN, 0.6]),
      [strip([1.1, -1.8, 0.28], [0.3, -2.4, 0.22], [-0.7, -2.4, 0.1]), SHADE], [strip([0.4, -2.3, 0.18], [0.1, -3.1, 0.08]), SHADE], [strip([1.8, -1.9, 0.26], [2.1, -2.7, 0.2], [1.7, -3.3, 0.09]), SHADE], [strip([2.05, -2.5, 0.16], [2.8, -2.9, 0.07]), SHADE],
      [strip([1.6, -1.6, 0.08], [2.3, -1.45, 0.08]), DARK, 0],
    ],
    caller: () => [
      ...[[-1.1, -1.7], [-0.4, -2]].map(([a, b]) => [shape([a, -0.5], [a - 0.7, b * 0.7, a - 0.3, b], [a - 0.1, b * 0.7, a + 0.4, -0.6]), ACCENT]),
      [strip([-1.7, -0.3, 0.2], [-2.6, -0.7, 0.14], [-3.1, -0.15, 0.1]), SHADE],
      [shape([-2.2, 0], [-1.9, -1, -0.5, -1.05], [0.6, -0.9, 0.8, 0]), MAIN], [shape([0.6, 0], [0.5, -0.65, 1, -0.6], [1.4, -0.4, 1.3, 0]), ACCENT],
      [shape([0.9, -0.35], [0.95, -1.05, 1.5, -1], [2.1, -0.85, 3.6, -0.1], [2.1, -0.2, 0.9, -0.35]), MAIN], [strip([1.3, -0.72, 0.07], [1.7, -0.6, 0.07]), DARK, 0],
    ],
    risen: () => [ // a heap of bones
      [strip([-1.9, -0.15, 0.15], [-0.6, -0.4, 0.15]), SHADE], [strip([-0.9, -0.12, 0.16], [0.7, -0.45, 0.16]), MAIN], [strip([0.2, -0.1, 0.13], [1.7, -0.2, 0.13]), MAIN],
      ...[-0.7, -0.2].map((x) => [shape([x, -0.2], [x - 0.1, -1, x + 0.6, -0.9], [x + 0.1, -0.7, x + 0.25, -0.2]), MAIN]),
      [shape([0.6, -0.2], [0.5, -1, 1.1, -1], [1.8, -0.9, 1.9, -0.3], [1.3, -0.05, 0.6, -0.2]), MAIN], [shape([1.05, -0.75], [1.5, -0.65], [1.25, -0.4]), DARK, 0],
    ],
    furnace: () => [
      ...[[-2.5, -0.5, 24], [-1.4, -1.4, -14]].flatMap(([x, y, a]) => turned([[shape([x - 0.4, y + 1], [x - 0.5, y + 0.2], [x - 0.25, y - 0.7], [x + 0.3, y - 0.7], [x + 0.25, y + 0.1], [x + 0.45, y + 1]), MAIN], [shape([x - 0.5, y - 0.35], [x - 0.45, y - 0.85], [x, y - 0.65], [x + 0.5, y - 0.9], [x + 0.4, y - 0.4]), SHADE]], a, x, y + 1)),
      [shape([-1.8, 0], [-2, -1.4, -0.8, -1.7], [0.8, -1.9, 1.4, -1], [1.7, -0.3, 1.5, 0]), MAIN],
      [shape([-0.8, -0.2], [-0.9, -1.1, 0.1, -1.2], [1, -1, 0.9, -0.25]), DARK], [shape([-0.5, -0.25], [-0.2, -0.6], [0.1, -0.4], [0.4, -0.7], [0.6, -0.25]), ACCENT, 0],
      ...[-0.3, 0.3].map((x) => [strip([x, -1.1, 0.09], [x + 0.05, -0.2, 0.09]), SHADE, 0.6]),
      [shape([1.3, 0], [1.2, -0.95, 1.9, -1], [2.8, -0.9, 2.8, 0]), MAIN], [strip([1.7, -0.7, 0.09], [2.4, -0.55, 0.09]), DARK, 0], [fang(2, -0.1, 0.13, 0.4), ACCENT],
      [arm([-0.9, -0.9, 0.42], [-1.5, -0.4, 0.36], [-2.4, -0.35, 0.34]), MAIN], [shape([-3.5, 0], [-3.6, -0.5], [-3.1, -0.95], [-2.6, -0.75], [-2.25, -0.4], [-2.35, 0]), SHADE],
    ],
  };
  return { body, dead };
}
