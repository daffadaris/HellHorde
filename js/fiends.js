// The enemies with tricks of their own, drawn by the same rules as the rest of the horde (see js/creatures.js):
// body radii, looking right, feet on 0,0, three flat colors, one oversized feature each.
import { ellipse, shape } from './paint.js';

export const FIEND_REACH = { bomber: 5.3, shaman: 5.7, winged: 6.2, brood: 4.6, furnace: 5.4, digger: 5.4, caller: 5.6, risen: 4.6, scorpion: 5.6, salamander: 5, archfiend: 6 }; // half a frame, in body radii
export const FIEND_COLORS = {
  bomber: ['#5a3b2a', '#c9853f', '#ffe45c'], shaman: ['#2f6b34', '#7ccf4a', '#f6f0d2'], winged: ['#7a1650', '#e0408f', '#ffe1b8'],
  brood: ['#7d8a3a', '#d3dc7a', '#c82838'], furnace: ['#3c3a4c', '#98a0b8', '#ff9a24'],
  digger: ['#2b3a66', '#5f8bd6', '#ffc4ae'],
  caller: ['#5c4a12', '#c9a227', '#b8ffd9'], risen: ['#b09c66', '#fbf1d0', '#35d68c'], scorpion: ['#333c86', '#6f83ea', '#ffb545'],
  salamander: ['#40344c', '#ffd21f', '#fff6c9'], archfiend: ['#8c1f42', '#ecdcc6', '#ff8f1f'],
};
const [SHADE, MAIN, ACCENT, DARK] = [0, 1, 2, 3];

export function paintFiends({ strip, arm, leg, fang, held, placed, moved, turned, spot }) {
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
    // An old crook-back under a goat skull, with a feather crest, leaning on a staff that glows at the top.
    shaman({ step, lift, reach, raised }) {
      const y = -1.35 - lift;
      const up = raised ? 0.9 : 0;
      const tx = 2.05 + Math.max(0, reach) * 0.5;
      const f = lift * 0.8 + step * 0.1;
      return [
        ...[[-1.75, -1.75], [-1.9, -2.5], [-1.5, -3.1]].map(([a, b]) => [shape([-0.75, y - 0.9], [a, y + b + 0.5, a - 0.1, y + b - f], [a + 0.55, y + b + 0.35, -0.2, y - 1.4]), SHADE]), // quills along the hump
        [shape([0.55, y + 0.35], [0.95, y - 0.3, 0.6, y - 0.8], [-0.2, y - 0.6], [-0.2, y + 0.4]), SHADE],
        [leg(0.2, y + 0.3, -step * 0.45, 0.8), SHADE],
        [shape([-0.2, y - 1.7], [-1.5, y - 1.4, -1.45, y - 0.2], [-1.5, y + 0.6, -1.95, y + 1.05 - f], [-1.2, y + 0.85], [-0.85, y + 1.25 - f], [-0.35, y + 0.8], [0.1, y + 1.1], [0.45, y + 0.55], [0.75, y - 0.4, 0.5, y - 1.3]), MAIN], // a ragged pelt over the hump
        [strip([-1.4, y - 0.05, 0.14], [-0.5, y + 0.2, 0.15], [0.55, y - 0.02, 0.14]), SHADE, 0],
        [strip([tx + 0.05, 0 - up, 0.13], [tx - 0.05, y - 1.4 - up, 0.13], [tx + 0.12, y - 2.6 - up, 0.12]), SHADE],
        ...larger([
        [shape([tx - 0.45, y - 2.7 - up], [tx - 0.75, y - 3.5 - up, tx + 0.05, y - 4 - up], [tx - 0.1, y - 3.4 - up, tx + 0.15, y - 3.2 - up], [tx + 0.45, y - 3.5 - up, tx + 0.35, y - 3.95 - up], [tx + 1.1, y - 3.3 - up, tx + 0.6, y - 2.65 - up], [tx + 0.1, y - 2.35 - up, tx - 0.45, y - 2.7 - up]), MAIN], // the claw at its top
        [shape([tx - 0.12, y - 2.9 - up], [tx + 0.12, y - 3.3 - up], [tx + 0.36, y - 2.9 - up], [tx + 0.12, y - 2.6 - up]), ACCENT, 0],
        ], 1.55, tx + 0.1, y - 2.5 - up),
        [shape([0.55, y - 1.95], [0.3, y - 2.95, -0.5, y - 2.85], [-1.25, y - 2.65, -1.05, y - 1.8], [-0.85, y - 1.35, -0.4, y - 1.5], [-0.68, y - 1.75, -0.6, y - 2.05], [-0.35, y - 2.4, 0.15, y - 1.6]), ACCENT], [strip([-0.3, y - 2.8, 0.05], [-0.28, y - 2.35, 0.05]), DARK, 0], [strip([-0.98, y - 2.35, 0.05], [-0.6, y - 2.1, 0.05]), DARK, 0], // a ram's horn
        [shape([0.15, y - 1.4], [0.05, y - 2.3, 0.75, y - 2.3], [1.2, y - 2.2, 1.3, y - 1.7], [1.7, y - 1.2, 1.5, y - 0.6], [1, y - 0.5, 0.75, y - 0.95]), ACCENT], // the skull: long, flat, no lower jaw
        [shape([0.5, y - 1.95], [1, y - 1.85], [0.95, y - 1.4, 0.62, y - 1.5]), DARK, 0], spot(0.8, y - 1.67, 0.1, MAIN),
        [strip([1.05, y - 0.95, 0.05], [1.2, y - 0.8, 0.05]), DARK, 0],
        [arm([-0.35, y - 0.75, 0.27], [0.35, y - 0.1, 0.22], [tx - 0.02, y - 0.75 - up, 0.24]), MAIN],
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
    // A swollen egg sac dragged along on four crooked legs; the brood shows through the skin.
    brood({ step, lift, reach }) {
      const y = -1.3 - lift * 0.4;
      const swell = lift * 0.8;
      const b = Math.max(0, reach) * 0.4;
      const legs = (x, s, side, color) => [strip([x, y + 0.1, 0.26], [x + side * 0.75, y - 0.75, 0.21], [x + side * 1.05 + s, y * 0.4, 0.17], [x + side * 0.85 + s, 0, 0.1]), color];
      const egg = (a, c, r) => [[shape([a - r, y + c], [a - r, y + c - r * 1.2, a, y + c - r * 1.15], [a + r, y + c - r * 1.1, a + r, y + c], [a + r, y + c + r * 0.9, a, y + c + r * 0.85], [a - r, y + c + r * 0.9, a - r, y + c]), SHADE, 0], spot(a + r * 0.15, y + c - r * 0.1, r * 0.42)];
      return [
        legs(0.2, -step * 0.6, 1, SHADE), legs(-1.5, step * 0.6, -1, SHADE),
        ...[[-3, -1.3, 0.62], [-2.35, -2.35, 0.7], [-1.2, -2.6, 0.62], [-3.05, -0.2, 0.5]].flatMap(([a, c, r]) => [[shape([a - r, y + c - swell], [a - r, y + c - r * 1.3 - swell, a, y + c - r * 1.2 - swell], [a + r, y + c - r * 1.2 - swell, a + r, y + c - swell], [a, y + c + r - swell, a - r, y + c - swell]), MAIN], spot(a - r * 0.1, y + c - r * 0.4 - swell, r * 0.5)]), // eggs that bulge out of her back
        [shape([-0.35, y + 0.15], [-0.9, y + 0.95, -2, y + 0.75], [-3.3, y + 0.4, -3.2, y - 0.9 - swell], [-2.9, y - 2.3 - swell, -1.6, y - 2.2 - swell], [-0.5, y - 2 - swell, -0.35, y - 0.7]), MAIN],
        ...[[-2.35, -1.05, 0.5], [-1.25, -1.35, 0.44], [-1.7, -0.1, 0.46]].flatMap((e) => egg(...e)),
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
    // A mole of a devil: no neck, a body that slopes into its snout, and hands like shovels.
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
      return [
        [strip([-1.6, y + 0.1, 0.22], [-2.5, y - 0.15 - lift, 0.15], [-3.1, y - 0.75 - lift, 0.06]), ACCENT], // a bare tail
        [arm([0.9, y - 0.7, 0.36], [far[0] - 0.2, far[1] - 0.1, 0.32]), SHADE], ...paw(...far, 1, SHADE),
        [shape([-0.2 - step * 0.35, y + 0.3], [0.5 - step * 0.35, y + 0.2], [0.4 - step * 0.35, -0.4], [0.9 - step * 0.35, 0], [-0.25 - step * 0.35, 0]), SHADE],
        [shape([-1.35, y + 0.55], [-2.25, y - 0.1, -1.9, y - 1.1], [-1.35, y - 2.4, 0.1, y - 2.3], [1.2, y - 2.3, 1.85, y - 1.75], [2.5, y - 1.65, 3.2, y - 1.6], [3.35, y - 1.35, 3.1, y - 1.22], [2.1, y - 0.75, 1.5, y + 0.1], [0.6, y + 0.85, -1.35, y + 0.55]), MAIN],
        [shape([-1.3, y + 0.45], [-0.4, y + 0.2, 0.4, y - 0.05], [1.2, y - 0.3, 1.75, y - 0.55], [1.7, y - 0.2, 1.5, y + 0.1], [0.6, y + 0.8, -1.3, y + 0.45]), SHADE, 0], // the belly in shadow
        [shape([2.85, y - 1.7], [3.15, y - 1.98, 3.5, y - 1.85], [3.8, y - 1.6, 3.55, y - 1.35], [3.3, y - 1.15, 2.9, y - 1.2]), ACCENT], // the snout
        [strip([1.05, y - 1.98, 0.12], [1.75, y - 1.62, 0.16], [1.95, y - 1.57, 0.05]), DARK, 0], spot(1.55, y - 1.62, 0.13), // a small eye under a heavy brow
        [shape([1.75, y - 1.12], [2.2, y - 1.08, 2.75, y - 1.2], [2.3, y - 0.82, 1.85, y - 0.8]), DARK, 0], [fang(2.35, y - 0.88, 0.12, 0.34), ACCENT, 0],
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
    // A siege engine on eight legs: flat and low, and the tail is a throwing arm as big as the rest of it, with a hot rock in its cup.
    scorpion({ step, lift, reach, raised }) {
      const y = -0.95 - lift * 0.5;
      const thrown = reach > 0.5;
      const f = lift * 0.4 + step * 0.06;
      const tail = raised ? [[-1.9, -0.5], [-2.75, -1.05], [-3.2, -1.95], [-3.1, -2.9]] : thrown ? [[-1.75, -0.7], [-2, -1.75], [-1.5, -2.75], [-0.55, -3.35]] : [[-1.9, -0.6], [-2.5, -1.45], [-2.45 - f, -2.45], [-1.75 - f, -3.2]];
      const [cx, cy, a] = raised ? [-2.5, y - 3.75, 10] : thrown ? [-0.1, y - 4.2, 95] : [-0.85 - f, y - 3.75, 40];
      const cup = [
        [shape([cx - 0.3, cy + 0.85], [cx - 1.25, cy + 0.55, cx - 1.2, cy - 0.45], [cx - 0.95, cy - 0.95], [cx - 0.75, cy - 0.2, cx - 0.4, cy + 0.15], [cx, cy + 0.3], [cx + 0.4, cy + 0.15, cx + 0.75, cy - 0.2], [cx + 0.95, cy - 0.95], [cx + 1.2, cy - 0.45, cx + 1.25, cy + 0.55], [cx + 0.3, cy + 0.85]), SHADE],
      ];
      const rock = [[shape([cx - 0.85, cy - 0.1], [cx - 0.95, cy - 0.85], [cx - 0.3, cy - 1.35], [cx + 0.55, cy - 1.2], [cx + 0.95, cy - 0.5], [cx + 0.6, cy + 0.15], [cx - 0.2, cy + 0.3]), ACCENT], [shape([cx - 0.4, cy - 0.35], [cx - 0.1, cy - 0.85], [cx + 0.4, cy - 0.6], [cx + 0.1, cy - 0.15]), DARK, 0]];
      const thin = (x, s, color) => [strip([x, y + 0.1, 0.2], [x + s * 0.75, y - 0.45, 0.15], [x + s * 1.3 + step * Math.sign(s) * 0.22, -0.06, 0.08]), color];
      const claw = (x, v, k, color) => [
        [strip([1.1, y + 0.05, 0.24], [x - 0.75 * k, v + 0.42, 0.2], [x - 0.2, v + 0.1, 0.22]), color],
        [shape([x - 0.45 * k, v + 0.3 * k], [x - 0.5 * k, v - 0.75 * k, x + 0.45 * k, v - 0.8 * k], [x + 1.2 * k, v - 0.7 * k, x + 1.5 * k, v - 0.15 * k], [x + 0.8 * k, v - 0.35 * k, x + 0.45 * k, v - 0.08 * k], [x + 0.9 * k, v + 0.02, x + 1.25 * k, v + 0.3 * k], [x + 0.5 * k, v + 0.65 * k, x - 0.45 * k, v + 0.3 * k]), color],
      ];
      return [
        thin(-0.9, -1, SHADE), thin(-0.1, 0.55, SHADE), thin(0.6, 1, SHADE), ...claw(2.1, y - 0.55 + step * 0.1, 0.85, SHADE),
        ...tail.slice(0, 4).map(([x, v], i) => [ellipse(x, y + v, 0.66 - i * 0.06, 0.6 - i * 0.05), i % 2 ? MAIN : SHADE]).reverse(),
        ...turned([...(thrown ? [] : rock), ...cup], a, cx, cy + 0.85),
        [shape([-2, y + 0.1], [-2.05, y - 0.8, -0.9, y - 0.95], [0.4, y - 1.1, 1.25, y - 0.7], [1.95, y - 0.35, 1.75, y + 0.15], [1.2, y + 0.6, 0, y + 0.55], [-1.6, y + 0.6, -2, y + 0.1]), MAIN],
        ...[-1.2, -0.35].map((x) => [strip([x, y - 0.85, 0.07], [x - 0.12, y - 0.3, 0.05]), SHADE, 0]), // plates
        [shape([0.65, y - 0.98], [1.2, y - 1.05, 1.5, y - 0.55], [1.95, y - 0.35, 1.75, y + 0.12], [1.1, y - 0.05, 0.65, y - 0.98]), SHADE, 0.5],
        spot(1.32, y - 0.42, 0.2), spot(1.38, y - 0.42, 0.09, DARK),
        thin(-0.75, -1.2, MAIN), thin(-0.25, -0.35, MAIN), thin(0.45, 0.7, MAIN), ...claw(2.3, y + 0.12 - step * 0.1, 1.15, MAIN),
      ];
    },
    // A long low lizard under a sail as big as itself. In the lava only the sail shows, so that is dark against the glow.
    salamander({ step, lift, reach, raised }) {
      const y = -0.75 - lift * 0.4;
      const [far, up] = reach > 0.5 ? [0.45, 0] : raised ? [-0.35, -0.4] : [0, step * 0.06];
      const foot = (x, s, color) => [strip([x, y + 0.1, 0.3], [x + s * 0.3 - 0.3, y + 0.35, 0.22], [x + s * 0.35 + 0.1, -0.12, 0.17], [x + s * 0.35 + 0.6, -0.05, 0.12]), color];
      const ribs = [[-2.15, -1.7], [-1.75, -2.95], [-0.8, -3.75], [0.3, -3.5], [1.05, -2.35]].map(([x, v]) => [x - lift * 0.5, y + v]);
      return [
        foot(1.05, -step, SHADE), foot(-1.05, step, SHADE),
        [shape([-1.5, y - 0.3], ribs[0], [-1.7, y - 2.1], ribs[1], [-1.05, y - 2.8], ribs[2], [-0.15, y - 3], ribs[3], [0.75, y - 2.55], ribs[4], [1.05, y - 0.4]), SHADE],
        ...ribs.map(([x, v], i) => [strip([-1.1 + i * 0.5, y - 0.4, 0.1], [x * 0.94, v + 0.35, 0.06]), MAIN, 0]),
        [shape([-1.2, y - 0.45], [-2.4, y - 0.5, -3, y - 0.95 + step * 0.25], [-3.7, y - 1.3 + step * 0.3, -4.1, y - 0.7 + step * 0.2], [-3.4, y - 0.6 + step * 0.2, -2.7, y + 0.15], [-1.9, y + 0.6, -1.1, y + 0.4]), MAIN],
        [shape([-1.7, y + 0.1], [-1.5, y - 0.75, 0, y - 0.7], [1.2, y - 0.7, 1.7, y - 0.2], [1.5, y + 0.45, 0, y + 0.45], [-1.4, y + 0.55, -1.7, y + 0.1]), MAIN],
        ...moved([
          [shape([1, y + 0.1], [1.1, y - 0.7], [1.75, y - 1.15, 2.2, y - 0.95], [3.2, y - 0.75, 3.55, y - 0.25], [3.4, y + 0.05], [2.4, y + 0.1]), MAIN],
          [shape([1.2, y], [2.3, y + 0.12], [3.4, y + 0.02 + Math.max(0, reach) * 0.3], [2.9, y + 0.45 + Math.max(0, reach) * 0.3, 1.9, y + 0.5], [1.3, y + 0.4]), ACCENT],
          spot(2.15, y - 0.6, 0.24), spot(2.24, y - 0.6, 0.11, DARK), [ellipse(1.45, y - 0.45, 0.2, 0.15), SHADE, 0],
        ], far, up),
        ...[[-0.9, -0.2, 0.32], [0.15, -0.35, 0.26], [0.75, 0, 0.2], [-2.3, -0.1, 0.24]].map(([x, v, r]) => [ellipse(x, y + v, r, r * 0.65), SHADE, 0]),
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
      const flame = (x, v, k = 1) => [shape([x - 0.24 * k, v + 0.15], [x - 0.42 * k, v - 0.3 * k, x - 0.05, v - (0.8 + lift) * k], [x + 0.45 * k, v - 0.25 * k, x + 0.24 * k, v + 0.15]), ACCENT, 0.7];
      const antler = (beam, tines) => [
        ...tines.map(([x, v, tx, tv]) => [strip([x, v, 0.2], [(x + tx) / 2, (v + tv) / 2 + 0.12, 0.16], [tx, tv, 0.08]), SHADE]),
        [strip(...beam.map(([x, v], i) => [x, v, 0.3 - i * 0.065])), SHADE], ...[beam[3], ...tines.map((t) => t.slice(2))].map(([x, v], i) => flame(x, v, i ? 0.8 : 1.1)),
      ];
      const claws = (x, v, color) => [[shape([x - 0.55, v - 0.45], [x, v - 0.75, x + 0.6, v - 0.4], [x + 0.75, v + 0.1], [x - 0.5, v + 0.2]), color], ...[-0.35, 0.1, 0.55].map((d) => [shape([x + d - 0.17, v + 0.02], [x + d + 0.35, v + 0.15, x + d + 0.3, v + 0.6], [x + d + 0.18, v + 0.02]), SHADE, 0.6])];
      const [fx, fy] = raised ? [2.7, y - 3.1] : blow ? [3.4, -0.7] : [2.5 - step * 0.35, -0.62];
      const [nx, ny] = raised ? [-2.3, y - 2.6] : blow ? [2.3, -0.65] : [0.55 + step * 0.45, -0.6];
      const foot = (x, w, color) => [[leg(x, y + 0.2, step * 0.1, w), color]];
      const skull = [
        ...antler([[0.9, -1], [1.6, -1.75], [1.75, -2.5], [1.45, -3.2]], [[1.55, -1.7, 2.5, -2.1], [1.75, -2.4, 2.5, -2.95]]),
        ...antler([[-0.35, -0.95], [-1.25, -1.7], [-1.45, -2.6], [-0.95, -3.45]], [[-1.1, -1.6, -2.3, -1.75], [-1.45, -2.35, -2.45, -2.85], [-0.8, -1.3, -0.35, -2.2]]),
        [shape([-0.5, 0], [0.4, -0.7], [2.3, -0.35], [2.2, 0.1], ...turnedPoint(gape, [2.2, 0.35], [0.5, 0.75])), DARK],
        [shape([-0.1, 0.05], [0.5, -0.4], [1.2, -0.1], ...turnedPoint(gape, [1.1, 0.3], [0.4, 0.5])), ACCENT, 0],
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
    // A walking smelter: an iron belly with a barred mouth full of fire, chimneys for shoulders, a small head sunk between them.
    furnace({ step, lift, reach, raised }) {
      const y = -1.5 - lift * 0.3;
      const blow = Math.max(0, reach);
      const glow = lift * 1.2;
      const [fx, fy] = raised ? [1.1, y - 3.6] : blow ? [2.2, -0.75] : [-1.75 + step * 0.3, -0.85];
      const [ex, ey] = raised ? [-0.6, y - 2.9] : blow ? [0.2, y - 1.05] : [-2.15 + step * 0.1, y - 0.55];
      const chimney = (x, top, w, color) => [
        [shape([x - w * 0.8, y - 1.6], [x - w, y + top], [x + w, y + top], [x + w * 0.8, y - 1.6]), color],
        [shape([x - w * 1.25, y + top + 0.3], [x - w * 1.25, y + top - 0.15], [x + w * 1.25, y + top - 0.15], [x + w * 1.25, y + top + 0.3]), SHADE],
        [shape([x - w * 0.8, y + top - 0.15], [x - w * 1.1, y + top - 0.9 - glow, x - w * 0.2, y + top - 1.1 - glow], [x, y + top - 0.7], [x + w * 0.5, y + top - 1.5 - glow], [x + w * 1.2, y + top - 0.6, x + w * 0.8, y + top - 0.15]), ACCENT],
      ];
      const foot = (x, w, color) => [shape([x - 0.55 * w, y + 0.6], [x + 0.5 * w, y + 0.6], [x + 0.55 * w, -0.45], [x + 0.95 * w, -0.3, x + 0.95 * w, 0], [x - 0.7 * w, 0], [x - 0.75 * w, -0.5]), color];
      return [
        [arm([1.2, y - 1.3, 0.42], [2 + blow * 0.5, y - 0.8, 0.36], [2.35 + blow - step * 0.15, -0.95, 0.34]), SHADE], [shape([1.85 + blow, -1.1], [2.95 + blow, -1.15], [3.1 + blow, -0.2], [1.95 + blow, -0.15]), SHADE],
        foot(0.65 - step * 0.35, 0.85, SHADE), foot(-0.65 + step * 0.35, 0.95, MAIN),
        ...turned(chimney(-1.05, -3.7, 0.5, MAIN), -24, -1, y - 1.4), ...turned(chimney(-0.1, -3.4, 0.4, MAIN), -5, 0, y - 1.4),
        [shape([-1.35, y + 0.75], [-2.1, y - 0.3, -1.75, y - 1.35], [-1.2, y - 2.35, 0.1, y - 2.25], [1.4, y - 2.1, 1.75, y - 1], [1.9, y + 0.1, 1.25, y + 0.75], [0, y + 1.05, -1.35, y + 0.75]), MAIN],
        [strip([-1.75, y - 1.2, 0.13], [-0.2, y - 1.5, 0.15], [1.65, y - 1.15, 0.13]), SHADE, 0], // a riveted band
        [shape([-0.65, y + 0.45], [-0.85, y - 0.6, 0.35, y - 1], [1.45, y - 0.7, 1.35, y + 0.4], [0.35, y + 0.7, -0.65, y + 0.45]), DARK],
        [shape([-0.45, y + 0.38], [-0.6, y - 0.1, -0.2, y - 0.35 - glow], [0, y - 0.1], [0.3, y - 0.8 - glow], [0.65, y - 0.15], [1, y - 0.5 - glow], [1.3, y, 1.2, y + 0.35], [0.35, y + 0.58, -0.45, y + 0.38]), ACCENT, 0],
        ...[-0.2, 0.38, 0.95].map((x) => [strip([x, y - 0.95, 0.1], [x + 0.02, y + 0.62, 0.1]), SHADE, 0.6]),
        [shape([1, y - 2.35], [0.35, y - 2.9, 0.55, y - 3.55], [1, y - 3.1, 1.5, y - 2.75]), SHADE], [shape([1.9, y - 2.5], [2.4, y - 2.9, 2.45, y - 3.45], [2.8, y - 2.8, 2.35, y - 2.2]), SHADE], // horns of slag
        [shape([0.65, y - 1.3], [0.85, y - 2.75], [2.35, y - 2.6], [2.65, y - 1.75], [2.3, y - 1.35]), MAIN], // a bucket of a helmet
        [shape([1.2, y - 2.2], [2.5, y - 2.1], [2.55, y - 1.82], [1.15, y - 1.9]), DARK, 0], [shape([1.5, y - 2.12], [1.95, y - 2.1], [1.9, y - 1.92], [1.5, y - 1.94]), ACCENT, 0], [shape([2.15, y - 2.1], [2.45, y - 2.08], [2.45, y - 1.92], [2.15, y - 1.93]), ACCENT, 0],
        [shape([0.75, y - 1.6], [1.6, y - 1.35, 2.75, y - 1.65], [2.85, y - 1, 2.4, y - 0.75], [1.4, y - 0.65, 0.75, y - 1.6]), SHADE], [fang(1.5, y - 1.42, 0.15, 0.4), ACCENT], [fang(2.3, y - 1.42, 0.15, 0.4), ACCENT], // a jaw like a coal shovel
        [arm([-1.1, y - 1.3, 0.55], [ex, ey, 0.42], [fx - 0.1, fy - 0.3, 0.4]), MAIN],
        [shape([fx - 0.7, fy - 0.55], [fx + 0.7, fy - 0.6], [fx + 0.85, fy + 0.6], [fx - 0.75, fy + 0.65]), SHADE], [shape([fx - 0.72, fy - 0.15], [fx + 0.76, fy - 0.2], [fx + 0.8, fy + 0.15], [fx - 0.74, fy + 0.2]), ACCENT, 0], // fists like hammers
      ];
    },
  };

  const dead = {
    bomber: () => [ // what is left of the keg
      [shape([-1.9, 0], [-1.75, -0.8], [-1.2, -0.35], [-0.9, -1], [-0.5, -0.3], [-0.1, 0]), SHADE], [shape([0.9, 0], [1.1, -0.75], [1.6, -0.2], [2.2, -0.45], [2.1, 0]), SHADE],
      [strip([-0.6, -0.25, 0.25], [0.4, -0.35, 0.3], [1.3, -0.12, 0.16]), MAIN], [shape([-1.3, -0.35], [-0.7, -0.6], [-0.6, -0.4], [-1.2, -0.15]), ACCENT],
    ],
    shaman: () => [
      [strip([-2.6, -0.15, 0.12], [2.5, -0.35, 0.12]), SHADE], [shape([2.3, -0.1], [2.4, -0.9, 3.1, -0.9], [2.8, -0.5], [3.3, -0.2], [2.8, 0.1, 2.3, -0.1]), MAIN],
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
      [shape([1.3, -0.1], [1.4, -0.65, 1.9, -0.45], [2.1, -0.2, 1.9, 0]), ACCENT], [strip([0.7, -0.65, 0.07], [1.05, -0.45, 0.07]), DARK, 0],
      ...[-1.5, 0.2].map((x) => [shape([x - 0.45, -0.7], [x - 0.55, -1.8], [x - 0.15, -1.1], [x + 0.05, -2], [x + 0.3, -1.1], [x + 0.6, -1.7], [x + 0.5, -0.7]), ACCENT]),
    ],
    scorpion: () => [ // on its back, legs in the air, the rock beside it
      ...[-1.1, -0.4, 0.4, 1].map((x) => [strip([x, -0.5, 0.15], [x + 0.35, -1.3, 0.12], [x - 0.05, -1.6, 0.07]), SHADE]),
      [shape([-1.9, -0.05], [-1.7, -0.95, 0, -0.95], [1.6, -0.9, 1.7, -0.05]), MAIN], [strip([-1.5, -0.3, 0.3], [-2.4, -0.25, 0.26], [-3, -0.3, 0.2]), SHADE],
      [shape([1.5, -0.1], [1.6, -0.75, 2.2, -0.7], [2.9, -0.6, 2.8, -0.35], [2.3, -0.35], [2.6, -0.05]), MAIN], [shape([-3.9, 0], [-4, -0.6], [-3.4, -0.9], [-2.9, -0.4], [-3.1, 0]), ACCENT],
    ],
    salamander: () => [ // on its side, the sail folded over the ground
      [shape([-1.4, -0.4], [-1.9, -1.5], [-0.9, -1.3], [-0.5, -1.9], [0.2, -1.3], [1.1, -1.6], [1.1, -0.4]), SHADE],
      [shape([-0.9, -0.05], [-2.4, 0.1, -3.7, -0.5], [-2.6, -0.8, -1.2, -0.75], [0.3, -1.05, 1.4, -0.6], [2.6, -0.8, 3.1, -0.2], [2.4, 0.05, 1.3, -0.05]), MAIN],
      ...[[-0.8, 0.28], [0.3, 0.24], [-2, 0.2]].map(([x, r]) => [ellipse(x, -0.42, r, r * 0.6), SHADE, 0]), [strip([2.1, -0.55, 0.06], [2.5, -0.4, 0.06]), DARK, 0],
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
      ...[[-2.5, -0.5, 24], [-1.4, -1.4, -14]].flatMap(([x, y, a]) => turned([[shape([x - 0.3, y + 1], [x - 0.35, y - 0.7], [x + 0.35, y - 0.7], [x + 0.3, y + 1]), MAIN], [shape([x - 0.45, y - 0.4], [x - 0.45, y - 0.8], [x + 0.45, y - 0.8], [x + 0.45, y - 0.4]), SHADE]], a, x, y + 1)),
      [shape([-1.8, 0], [-2, -1.4, -0.8, -1.7], [0.8, -1.9, 1.4, -1], [1.7, -0.3, 1.5, 0]), MAIN],
      [shape([-0.8, -0.2], [-0.9, -1.1, 0.1, -1.2], [1, -1, 0.9, -0.25]), DARK], [shape([-0.5, -0.25], [-0.2, -0.6], [0.1, -0.4], [0.4, -0.7], [0.6, -0.25]), ACCENT, 0],
      ...[-0.3, 0.3].map((x) => [strip([x, -1.1, 0.09], [x + 0.05, -0.2, 0.09]), SHADE, 0.6]),
      [shape([1.3, 0], [1.2, -0.95, 1.9, -1], [2.8, -0.9, 2.8, 0]), MAIN], [strip([1.7, -0.7, 0.09], [2.4, -0.55, 0.09]), DARK, 0], [fang(2, -0.1, 0.13, 0.4), ACCENT],
      [arm([-0.9, -0.9, 0.42], [-1.5, -0.4, 0.36], [-2.4, -0.35, 0.34]), MAIN], [shape([-3.4, 0], [-3.4, -0.85], [-2.4, -0.85], [-2.35, 0]), SHADE],
    ],
  };
  return { body, dead };
}
