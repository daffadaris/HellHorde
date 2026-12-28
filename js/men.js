// Your own side: the soldiers of the Barracks, whoever comes out of the Tavern and those for hire. Drawn like the horde in creatures.js, but upright.
import { worn } from './kingdom.js';
import { ellipse, shape } from './paint.js';

const [SHADE, MAIN, ACCENT, DARK] = [0, 1, 2, 3];
export const MEN_REACH = { footman: 4.1, shield: 4.1, hunter: 4.8, titan: 4.6, ranger: 4.1, crossbow: 4.1, brawler: 4.3, slayer: 6, maiden: 4.6, drunkard: 5.4, ghost: 4.6, knight: 6.3 }; // half a frame, in body radii
// The blue of the town for soldiers, a pale light for the ghosts.
export const MEN_COLORS = {
  footman: ['#2b57ad', '#4b8cf2', '#eef2f8'], shield: ['#27478c', '#3f74d6', '#ffd257'], hunter: ['#182447', '#34508f', '#e0ae68'],

  titan: ['#6f675a', '#aca491', '#7fb02a'], ranger: ['#2a5b3c', '#4fae5c', '#f3e6c8'], crossbow: ['#a8501e', '#4b7fe0', '#e3e8f0'],

  brawler: ['#7a4426', '#e0913c', '#fbe6c4'], slayer: ['#3a2140', '#7b3f86', '#f3eee6'], maiden: ['#b07a2c', '#fbf6ea', '#ffc93c'], drunkard: ['#7a3f22', '#f4b98c', '#efe3c8'], ghost: ['#3f9dbd', '#a6e8f7', '#ffffff'], knight: ['#243f8f', '#4b8cf2', '#fbf3df'],
};

// Which of those colors are the cloth of the town. The risen and the hired wear their own.
const CLOTH = { footman: [SHADE, MAIN], shield: [SHADE, MAIN], hunter: [SHADE, MAIN], crossbow: [MAIN], knight: [SHADE, MAIN] };
const BLUES = structuredClone(MEN_COLORS);
/** Puts the army into the color of the kingdom. What is painted already stays as it is. */
export function dressMen() {
  for (const [type, cloth] of Object.entries(CLOTH)) for (const i of cloth) MEN_COLORS[type][i] = worn(BLUES[type][i]);
}
dressMen();

/** How they look alive and dead, like BODY and DEAD in creatures.js, which lends its brushes. */
export const paintMen = ({ strip }) => {
const body = {
  // From the tavern: bald, a moustache wider than his head, sleeves rolled up and a stool held by one leg.
  brawler({ step, lift, reach, raised }) {
    const y = -1.15 - lift * 0.6;
    const blow = Math.max(0, reach);
    const [hx, hy, ex, ey] = raised ? [-0.55, y - 2.9, -1.35, y - 1.9] : blow ? [1.75, y - 0.45, 0.4, y - 0.45] : [-1.45, y - 0.1, -1.5, y - 0.8];
    const at = blade(hx, hy, raised ? -1.75 : blow ? 0.05 : -2.3);
    return [
      [boot(0.35, y, -step), SHADE], [boot(-0.4, y, step), SHADE],
      [strip([0.75, y - 1.1, 0.3], [1.35, y - 0.65, 0.27], [1.6 - blow * 0.6, y - 1.05, 0.27]), ACCENT],
      [shape([-0.8, y + 0.35], [-1.3, y - 0.7], [-1.15, y - 1.4], [-0.4, y - 1.65], [0.7, y - 1.6], [1.25, y - 1.1], [0.95, y + 0.3], [0.1, y + 0.6]), MAIN],
      [shape([-0.82, y - 0.05], [1, y - 0.1], [0.95, y + 0.22], [-0.8, y + 0.28]), DARK, 0], [shape([0.35, y - 0.12], [0.78, y - 0.13], [0.76, y + 0.27], [0.36, y + 0.29]), ACCENT, 0],
      [shape([-0.3, y - 1.3], [-0.45, y - 2.4], [-0.1, y - 2.85], [0.6, y - 2.85], [0.95, y - 2.4], [1.3, y - 1.95], [0.95, y - 1.75], [0.9, y - 1.15], [0.3, y - 0.95]), ACCENT], // bald, a jaw like a box
      [shape([-0.32, y - 1.75], [-0.5, y - 2.15], [-0.15, y - 2.15], [-0.05, y - 1.8]), ACCENT, 0.4], [strip([0.35, y - 2.4, 0.08], [0.95, y - 2.25, 0.08]), DARK, 0], [ellipse(0.68, y - 2.12, 0.09, 0.11), DARK, 0],
      [shape([0.55, y - 1.85], [1.15, y - 1.85], [1.55, y - 1.65], [1.95, y - 2.05], [1.85, y - 1.35], [1.25, y - 1.2], [0.75, y - 1.45], [0.3, y - 1.15], [-0.2, y - 1.3], [-0.1, y - 1.75], [0.2, y - 1.6]), SHADE, 0.6], // the moustache
      ...[-1, 1].map((n) => [strip([...at(1.55, n * 0.6), 0.13], [...at(0.05, n * 1), 0.11]), SHADE, 0.5]), // a stool: three legs and a seat
      [strip([...at(-0.45, 0), 0.12], [...at(1.6, 0), 0.14]), SHADE, 0.5], [shape(at(1.5, -1.05), at(1.95, -0.95), at(1.95, 0.95), at(1.5, 1.05)), MAIN, 0.7],
      [strip([hx, hy, 0.29], [ex + (hx - ex) * 0.2, ey + (hy - ey) * 0.2, 0.3]), ACCENT], [strip([-0.75, y - 1.2, 0.38], [ex, ey, 0.37]), MAIN], // the sleeve ends at the elbow
    ];
  },
  // The old demon hunter: a beard to the belt, a horned skull on the shoulder and a scythe that takes two hands.
  slayer({ step, lift, reach }) {
    const y = -1.65 - lift * 0.6;
    const f = step * 0.2 + lift * 0.8;
    const blow = Math.max(0, reach);
    const [hx, hy] = [0.75 + blow * 0.7, y - 0.55 + Math.min(0, reach) * 0.9];
    const at = blade(hx, hy, -1.95 + blow * 1.9 + Math.min(0, reach) * 0.4);
    return [
      [shape(at(2.35, -0.3), at(2.85, -0.1), [...at(3.1, 1.6), ...at(1.6, 2.7)], [...at(2.4, 1.5), ...at(2.2, 0.2)]), ACCENT, 0.5], [strip([...at(-1.6, 0), 0.11], [...at(2.7, 0), 0.11]), SHADE, 0.3],
      [boot(0.2, y, -step), SHADE], [boot(-0.2, y, step), SHADE],
      [shape([-0.6, y - 1.1], [-1.75, y + 0.5 - f], [-1.35, y + 0.75], [-1.3, y + 1.25 - f], [-0.6, y + 0.8], [0, y + 1.05], [0.75, y + 0.6], [0.7, y - 1], [0, y - 1.4]), MAIN],
      [shape([0.35, y - 0.9], [0.68, y - 0.95], [0.74, y + 0.55], [0.4, y + 0.75]), SHADE, 0],
      [shape([-0.45, y - 1.1], [-0.55, y - 2.35], [0.35, y - 2.65], [0.95, y - 2.2], [0.85, y - 1.3]), MAIN], // the hood
      [shape([0.2, y - 1.5], [0.25, y - 2.2], [0.9, y - 2.15], [0.85, y - 1.5]), DARK, 0.2], [ellipse(0.62, y - 1.92, 0.15, 0.1), ACCENT, 0],
      [shape([0.05, y - 1.65], [0.95, y - 1.7], [1, y - 0.9], [0.55, y + 0.25], [0.2, y - 0.6]), ACCENT, 0.5], // the beard
      [shape([-1.3, y - 1.35], [-2.2, y - 1.85, -1.9, y - 2.6], [-1.45, y - 2, -1, y - 1.75]), ACCENT, 0.4], [shape([-0.55, y - 1.75], [-0.35, y - 2.2, -0.7, y - 2.75], [-1.05, y - 2.2, -0.95, y - 1.75]), ACCENT, 0.4],
      [shape([-1.4, y - 0.95], [-1.45, y - 1.8, -0.8, y - 1.8], [-0.2, y - 1.7, -0.3, y - 1.05], [-0.6, y - 0.6], [-1.1, y - 0.6]), ACCENT, 0.5], [ellipse(-1.05, y - 1.25, 0.16, 0.2), DARK, 0], [ellipse(-0.6, y - 1.25, 0.15, 0.19), DARK, 0],
      [strip([-0.55, y - 0.85, 0.26], [0, y - 0.3, 0.22], [hx, hy, 0.24]), MAIN],
    ];
  },
  // The shield maiden: wings on her helmet, a braid to her knees and a round shield. White and gold, as no devil is.
  maiden({ step, lift, reach, raised }) {
    const y = -1.45 - lift * 0.5;
    const blow = Math.max(0, reach);
    const out = blow * 0.4;
    const [hx, hy] = raised ? [-0.95, y - 2] : [-0.95 + blow * 2.3, y - 0.75 - blow * 0.35];
    const at = blade(hx, hy, raised ? -2 : -2.2 + blow * 2.2);
    const w = lift * 1.2 + step * 0.15;
    const steel = [[shape(at(0.35, -0.17), at(2.1, -0.2), at(2.6, 0), at(2.1, 0.2), at(0.35, 0.17)), MAIN, 0.4], [strip([...at(0.35, -0.45), 0.11], [...at(0.35, 0.45), 0.11]), ACCENT, 0.4]];
    return [
      ...(raised ? [] : steel),
      [boot(0.2, y, -step), SHADE], [boot(-0.25, y, step), SHADE],
      [shape([-0.6, y - 1], [-1.05, y + 0.6], [-0.55, y + 0.5], [-0.2, y + 0.85], [0.25, y + 0.5], [0.85, y + 0.6], [0.6, y - 1], [0, y - 1.3]), MAIN],
      [shape([-0.75, y - 0.2], [0.68, y - 0.2], [0.72, y + 0.05], [-0.82, y + 0.05]), ACCENT, 0],
      [shape([-0.35, y - 1], [-0.45, y - 2.1], [0.8, y - 2.15], [1.05, y - 1.65], [0.75, y - 1.1], [0.3, y - 0.95]), MAIN], [ellipse(0.55, y - 1.72, 0.1, 0.17), DARK, 0], [strip([0.55, y - 1.28, 0.045], [0.82, y - 1.34, 0.045]), DARK, 0],
      [shape([-0.2, y - 2.1], [-0.05, y - 1.2, -0.6, y - 0.9], [-1.1, y - 0.5, -1.05 - w, y + 0.3], [-1, y + 0.75, -1.5 - w, y + 1.05], [-1.75 - w, y + 0.4], [-1.75, y - 0.7, -1.15, y - 1.2], [-0.95, y - 1.6, -0.85, y - 2.1]), ACCENT], // the braid
      ...[[-0.85, y - 1.15, 0.5], [-1.25, y - 0.55, 0.3], [-1.4 - w * 0.6, y + 0.1, 0.1]].map(([x, v, d]) => [strip([x - 0.3, v - d * 0.3, 0.05], [x + 0.02, v + 0.16, 0.06], [x + 0.3, v - 0.1, 0.05]), SHADE, 0]),
      [shape([-0.85, y - 1.75], [-0.9, y - 2.75, 0.05, y - 2.85], [0.95, y - 2.8, 1.05, y - 2.05], [0.62, y - 1.95], [0.5, y - 2.1], [-0.2, y - 2]), ACCENT],
      [shape([0.15, y - 2.15], [-0.35, y - 2.75], [-0.7, y - 3.7], [-0.95, y - 3.25], [-1.35, y - 3.55], [-1.35, y - 2.95], [-1.8, y - 2.95], [-1.15, y - 2.2], [-0.45, y - 1.95]), MAIN], // a wing
      [strip([-0.2, y - 2.3, 0.04], [-0.95, y - 3.05, 0.04]), SHADE, 0], [strip([-0.4, y - 2.15, 0.04], [-1.2, y - 2.7, 0.04]), SHADE, 0],
      [ellipse(0.95 + out, y + 0.2, 1, 1.12), SHADE], [ellipse(1.02 + out, y + 0.2, 0.76, 0.87), ACCENT, 0], [ellipse(1.06 + out, y + 0.2, 0.3, 0.35), MAIN, 0.4],
      ...(raised ? steel : []), [strip([-0.5, y - 0.95, 0.25], [(hx - 0.6) / 2 - 0.35, y - 0.6, 0.22], [hx, hy, 0.23]), MAIN],
    ];
  },
  // The drunken giant: a belly over his belt, a pelt over one shoulder, a beard like a bush. The barrel rides on his shoulder and he leans to stay under it.
  drunkard({ step, lift, reach, raised }) {
    const y = -1.25 - lift * 0.4;
    const blow = Math.max(0, reach);
    const lean = 0.1 + step * 0.1;
    const p = (...q) => q.map((n, i) => (i % 2 ? y + n : n - q[i + 1] * lean)); // leans from the hips
    const [bx, by] = raised ? p(0.3, -4.6) : blow ? [2.7, y - 0.9] : p(-1.35, -3.35);
    const stump = (x, s, c) => [shape([x - 0.5, y - 0.1], [x + 0.55, y - 0.1], [x + s * 0.4 + 0.45, -0.4], [x + s * 0.4 + 0.85, 0], [x + s * 0.4 - 0.55, 0], [x + s * 0.4 - 0.45, -0.5]), c];
    const [sx, sy] = p(-1.15, -1.95);
    const barrel = [
      [shape([bx - 1.05, by - 0.75], [bx, by - 1.05, bx + 1.05, by - 0.75], [bx + 1.35, by, bx + 1.05, by + 0.75], [bx, by + 1.05, bx - 1.05, by + 0.75], [bx - 1.35, by, bx - 1.05, by - 0.75]), SHADE],
      ...[-0.5, 0.5].map((d) => [strip([bx + d, by - 0.85, 0.12], [bx + d * 1.25, by, 0.12], [bx + d, by + 0.85, 0.12]), ACCENT, 0]),
    ];
    return [
      stump(0.55, -step, SHADE), stump(-0.6, step, SHADE), ...(blow || raised ? [] : barrel),
      raised ? [strip([...p(1, -1.9), 0.42], [...p(1.9, -2.9), 0.36], [bx + 0.95, by + 0.45, 0.34]), MAIN] : [strip([...p(1, -1.8), 0.42], [...p(1.9, -1.1), 0.36], [2.1 + blow * 0.5, y - 0.4 + step * 0.15, 0.36]), MAIN],
      [shape(p(-1.3, 0.2), p(-1.75, -1.2), p(-1.6, -2.1), p(-0.7, -2.65), p(0.9, -2.5), p(1.45, -1.7), p(2.15, -1, 1.95, -0.1), p(1.4, 0.6, 0, 0.5)), MAIN], [shape(p(1.35, -0.3), p(1.55, -0.42), p(1.58, -0.18)), DARK, 0],
      [shape([-1.4, y - 0.05], [0.2, y + 0.35], [1.75, y + 0.1], [1.5, y + 0.85], [0.95, y + 0.6], [0.5, y + 0.95], [0, y + 0.6], [-0.5, y + 0.95], [-0.9, y + 0.55], [-1.45, y + 0.75]), SHADE], // a hide around his hips
      [shape(p(-1.75, -1.6), p(-1.5, -2.35), p(-0.5, -2.8), p(0.35, -2.5), p(0.3, -1.6), p(0.65, -1.45), p(0.45, -0.95), p(0.9, -0.7), p(0.5, -0.35), p(0.75, 0.1), p(-0.1, 0), p(-0.45, 0.3), p(-0.8, -0.1), p(-1.4, 0.1), p(-1.35, -0.6), p(-1.75, -0.8)), ACCENT], // the pelt
      [shape(p(0.15, -1.9), p(0, -2.9), p(0.5, -3.4), p(1.3, -3.35), p(1.75, -2.8), p(1.7, -2.1), p(1, -1.7)), MAIN],
      [shape(p(0.1, -2.2), p(-0.45, -2.5), p(-0.25, -2.95), p(-0.4, -3.4), p(0.15, -3.4), p(0.35, -3.85), p(0.8, -3.5), p(1.3, -3.7), p(1.4, -3.25), p(0.75, -3.1), p(0.5, -2.6)), SHADE, 0.6],
      [strip([...p(0.8, -2.75), 0.06], [...p(1.15, -2.7), 0.06]), DARK, 0], [strip([...p(1.4, -3), 0.07], [...p(1.75, -2.85), 0.07]), DARK, 0], [ellipse(...p(1.62, -2.7), 0.09, 0.12), DARK, 0],
      [shape(p(0.3, -2.35), p(1, -2.45), p(2.05, -2.25), p(2.45, -1.75), p(2.05, -1.7), p(2.2, -1.1), p(1.65, -1.3), p(1.4, -0.65), p(1.05, -1.15), p(0.55, -0.8), p(0.5, -1.35), p(0.05, -1.3), p(0.25, -1.8)), SHADE, 0.7], // the beard
      [shape(p(1, -1.95), p(1.75, -2), p(1.5, -1.6)), DARK, 0], [shape(p(1.15, -1.96), p(1.35, -1.97), p(1.27, -1.78)), ACCENT, 0], // a grin with one tooth
      [shape(p(1.2, -2.65), p(2.1, -2.85, 2.15, -2.35), p(1.8, -2.05, 1.2, -2.25)), MAIN, 0.6],
      ...(blow || raised ? barrel : []),
      [strip([sx, sy, 0.46], ...(raised ? [[...p(-1.75, -3), 0.4], [bx - 0.95, by + 0.45, 0.35]] : blow ? [[0.2, y - 0.9, 0.42], [bx - 1, by + 0.45, 0.36]] : [[...p(-2.35, -2.3), 0.4], [bx - 0.75, by + 0.35, 0.35]])), MAIN],
    ];
  },
  // One of the fallen: helmet, sword and shoulders as they were, below the belt only mist.
  ghost({ step, lift, reach, raised }) {
    const y = -1.9 - lift * 0.4;
    const w = step * 0.25;
    const blow = Math.max(0, reach);
    const [hx, hy] = raised ? [-0.6, y - 1.9] : [1.35 + blow * 0.3, y - 0.45];
    const at = blade(hx, hy, raised ? -2.1 : -1.2 + blow * 1.2); // clear of his face
    return [
      [shape([-0.8, y - 1.1], [-1.1, y + 0.2, -1.7, y + 0.6 + w], [-1.2, y + 0.75], [-2.4, y + 1.55 - w], [-1.2, y + 1.35], [-1.6, y + 1.9], [-0.1, y + 1.3], [0.8, y + 0.4, 0.8, y - 1], [0, y - 1.45]), MAIN],
      [shape([0.1, y - 0.9], [0.65, y - 0.9], [0.45, y + 0.35], [-0.2, y + 1], [0.1, y + 0.1]), SHADE, 0],
      [shape([-1.15, y - 0.55], [-1.15, y - 1.35, -0.4, y - 1.4], [-0.2, y - 0.75]), ACCENT, 0.5],
      [shape([-0.65, y - 1.05], [-0.8, y - 2.4], [0.2, y - 3.1], [1.05, y - 2.35], [0.95, y - 1.3], [0.25, y - 0.85]), MAIN],
      [shape([0, y - 2.15], [1, y - 2.05], [0.95, y - 1.75], [0.62, y - 1.75], [0.58, y - 1.1], [0.38, y - 1.1], [0.34, y - 1.78], [0, y - 1.85]), DARK, 0], [ellipse(0.24, y - 1.98, 0.11, 0.08), ACCENT, 0], [ellipse(0.74, y - 1.93, 0.11, 0.08), ACCENT, 0],
      [shape([-0.1, y - 2.8], [-0.9, y - 3.5, -1.8, y - 3], [-1.3, y - 2.85], [-1.5, y - 2.3], [-0.6, y - 2.4]), ACCENT, 0.5],
      [shape(at(0.35, -0.16), at(2.3, -0.16), at(2.75, 0), at(2.3, 0.16), at(0.35, 0.16)), ACCENT, 0.3], [strip([...at(0.35, -0.45), 0.1], [...at(0.35, 0.45), 0.1]), SHADE, 0.2],
      [strip([-0.65, y - 0.95, 0.26], [(hx - 0.6) / 2, y - 0.4, 0.22], [hx, hy, 0.22]), MAIN],
    ];
  },
  // Rides in when he is called: a white horse under a long cloth, a plume, and a lance longer than the horse.
  knight({ step, lift, reach, raised }) {
    const y = -2.75 - lift * 0.9;
    const blow = Math.max(0, reach);
    const s = step * 1.3;
    const hoof = (x, d, c) => [strip([x, y + 1.3, 0.3], [x + d * 0.55, y * 0.36, 0.17], [x + d, -0.12, 0.2]), c];
    const [hx, hy] = [0.55 + blow * 0.7, y - 0.95];
    const at = blade(hx, hy, raised ? -0.95 : blow ? 0.1 : -0.42);
    const n = [1.6 + blow * 0.3, y - 0.9 + blow * 0.25 - lift * 0.4]; // where the head begins
    return [
      [shape([-1.9, y + 0.2], [-3.1, y + 0.1 - lift, -3.3, y + 1.5 - lift * 2], [-2.7, y + 1.1, -2.1, y + 1.1]), ACCENT, 0.7], // the tail
      hoof(-1.35, -s, SHADE), hoof(1.05, s, SHADE), hoof(-1.75, s * 0.9, ACCENT), hoof(1.35, -s * 0.9, ACCENT),
      [shape([n[0] - 0.75, n[1] - 0.1], [n[0] - 0.35, n[1] - 1.15, n[0] + 0.35, n[1] - 0.75], [n[0] + 1.6, n[1] + 0.35], [n[0] + 1.55, n[1] + 0.85], [n[0] + 1.05, n[1] + 0.95], [n[0] + 0.1, n[1] + 0.55]), ACCENT], // the head
      [shape([n[0] - 0.35, n[1] - 0.65], [n[0] - 0.25, n[1] - 1.45], [n[0] + 0.2, n[1] - 0.75]), ACCENT, 0.6], [ellipse(n[0] + 0.4, n[1] - 0.1, 0.12, 0.16), DARK, 0], [ellipse(n[0] + 1.35, n[1] + 0.48, 0.1, 0.09), DARK, 0],
      [shape([-2.15, y + 0.15], [-2, y - 0.25, -1.1, y - 0.15], [0.35, y - 0.1], [n[0] - 0.75, n[1] - 0.75, n[0] - 0.15, n[1] - 0.8], [n[0] + 0.3, n[1] + 0.35, 1.95, y + 0.35], [2.15, y + 1.5 - s * 0.12], [1.55, y + 1.3], [1.1, y + 1.9 - s * 0.1], [0.45, y + 1.35], [-0.15, y + 1.95], [-0.75, y + 1.4], [-1.35, y + 2 + s * 0.1], [-1.75, y + 1.4], [-2.5, y + 1.7 + s * 0.14]), MAIN], // the cloth
      [shape([1.72, y - 0.1], [1.98, y + 0.4], [2.15, y + 1.5 - s * 0.12], [1.55, y + 1.3], [1.1, y + 1.9 - s * 0.1], [0.45, y + 1.35], [-0.15, y + 1.95], [-0.75, y + 1.4], [-1.35, y + 2 + s * 0.1], [-1.75, y + 1.4], [-2.5, y + 1.7 + s * 0.14], [-2.3, y + 0.95], [-1.75, y + 0.75], [-1.35, y + 1.25], [-0.75, y + 0.7], [-0.15, y + 1.25], [0.45, y + 0.7], [1.1, y + 1.2], [1.5, y + 0.6]), SHADE, 0],
      [strip([n[0] - 0.05, n[1] + 0.4, 0.08], [0.6, y - 0.75, 0.07]), DARK, 0], // the reins
      [strip([-0.05, y - 0.1, 0.36], [0.6, y + 0.55, 0.3], [0.35, y + 1.35, 0.22], [0.75, y + 1.45, 0.18]), ACCENT], // his leg
      [shape([-0.75, y + 0.05], [-0.85, y - 1.45, -0.1, y - 1.55], [0.6, y - 1.5, 0.5, y + 0.05], [-0.1, y + 0.35]), SHADE],
      [shape([-0.6, y - 1.35], [-0.65, y - 2.45, 0.1, y - 2.5], [0.85, y - 2.45, 0.8, y - 1.6], [0.45, y - 1.2]), ACCENT], [strip([0.2, y - 1.95, 0.09], [0.82, y - 1.9, 0.09]), DARK, 0], [strip([0.52, y - 1.9, 0.05], [0.5, y - 1.45, 0.05]), DARK, 0],
      [shape([0.1, y - 2.35], [0, y - 3.15, -0.8, y - 3.05], [-1.7, y - 2.8, -1.65, y - 1.75 - lift], [-1.2, y - 2.3, -0.4, y - 2.35]), MAIN, 0.8], // the plume
      [shape(at(-1.5, -0.1), at(0.5, -0.17), at(4.6, 0), at(0.5, 0.17), at(-1.5, 0.1)), ACCENT, 0.5], [shape(at(0.35, -0.16), at(0.35, -0.42), at(0.75, -0.14), at(0.75, 0.14), at(0.35, 0.42), at(0.35, 0.16)), SHADE, 0.3],
      [strip([-0.45, y - 1.15, 0.26], [-0.15, y - 0.55, 0.24], [hx, hy, 0.24]), ACCENT],
    ];
  },
  // Your side stands upright where the horde crouches. A foot soldier: steel helmet with a plume, a kite shield in front, a sword.
  footman({ step, lift, reach, raised }) {
    const y = -1.35 - lift * 0.5;
    const [hx, hy] = raised ? [-0.75, y - 2.1] : [-0.15 + Math.max(0, reach) * 1.5, y - 0.75];
    const at = blade(hx, hy, raised ? -2.2 : -1.75 + Math.max(0, reach) * 1.75);
    return [
      [boot(0.2, y, -step), SHADE], [boot(-0.2, y, step), SHADE],
      [shape([-0.7, y + 0.35], [-0.8, y - 0.95], [-0.1, y - 1.3], [0.7, y - 0.95], [0.65, y + 0.35], [0, y + 0.6]), MAIN],
      [shape([-0.75, y - 0.12], [0.68, y - 0.12], [0.66, y + 0.14], [-0.74, y + 0.14]), DARK, 0],
      [shape([-0.35, y - 2.45], [-1.15, y - 2.95], [-1.75, y - 2.1], [-1.2, y - 2.2], [-0.6, y - 1.85]), MAIN],
      [shape([-0.65, y - 1.05], [-0.95, y - 2.6, 0.1, y - 2.6], [0.95, y - 2.5, 0.92, y - 1.6], [0.75, y - 1.05], [0.2, y - 0.8, -0.65, y - 1.05]), ACCENT],
      [shape([0.1, y - 1.85], [0.92, y - 1.8], [0.86, y - 1.5], [0.55, y - 1.5], [0.5, y - 1.05], [0.3, y - 1.05], [0.3, y - 1.5], [0.1, y - 1.55]), DARK, 0],
      [shape(at(0.35, -0.13), at(1.9, -0.13), at(2.3, 0), at(1.9, 0.13), at(0.35, 0.13)), ACCENT, 0.2], [strip([...at(0.35, -0.42), 0.1], [...at(0.35, 0.42), 0.1]), DARK, 0],
      [shape([0.55, y - 1.05], [1.55, y - 1.15], [1.7, y - 0.2], [1.2, y + 0.65], [0.6, y - 0.1]), MAIN],
      [shape([0.86, y + 0.02], [0.92, y - 0.46], [0.76, y - 0.5], [0.72, y - 0.92], [0.88, y - 0.93], [0.9, y - 0.76], [1.05, y - 0.77], [1.05, y - 0.95], [1.22, y - 0.96], [1.23, y - 0.78], [1.38, y - 0.79], [1.38, y - 0.97], [1.53, y - 0.98], [1.54, y - 0.56], [1.4, y - 0.5], [1.46, y], [1.18, y + 0.2]), ACCENT, 0], [shape([1.05, y + 0.1], [1.04, y - 0.3, 1.17, y - 0.32], [1.31, y - 0.3, 1.3, y + 0.1], [1.18, y + 0.2]), MAIN, 0], // the town's sign: a tower
      [strip([-0.55, y - 0.9, 0.26], [(hx - 0.55) / 2 - 0.35, y - 0.35, 0.22], [hx, hy, 0.22]), SHADE],
    ];
  },
  // The wall that walks: a shield from his chin to his toes, a gold crest over it and a spear out past the edge.
  shield({ step, lift, reach }) {
    const y = -1.3 - lift * 0.4;
    const out = Math.max(0, reach) * 0.9 + Math.min(0, reach) * 0.5;
    return [
      [boot(0.15, y, -step * 0.7), SHADE], [boot(-0.35, y, step * 0.7), SHADE],
      [shape([-0.95, y + 0.45], [-1, y - 0.9], [-0.3, y - 1.3], [0.55, y - 1], [0.5, y + 0.45]), MAIN],
      [shape([-1.2, y - 0.55], [-1.05, y - 1.25], [-0.4, y - 1.25], [-0.45, y - 0.7]), ACCENT],
      [shape([-0.7, y - 1.1], [-1, y - 2.5, 0.05, y - 2.5], [0.9, y - 2.4, 0.87, y - 1.6], [0.7, y - 1.1]), MAIN],
      [shape([-1.25, y - 1.6], [-1.4, y - 3.1, -0.1, y - 3.15], [0.55, y - 3.1, 0.75, y - 2.55], [-0.5, y - 2.8, -0.65, y - 1.75]), ACCENT],
      [shape([-0.05, y - 2.05], [0.92, y - 1.95], [0.86, y - 1.42], [0, y - 1.5]), DARK, 0], [ellipse(0.28, y - 1.75, 0.12, 0.14), ACCENT, 0], [ellipse(0.66, y - 1.71, 0.11, 0.14), ACCENT, 0],
      [strip([-0.9 + out, y - 0.65, 0.1], [2.1 + out, y - 0.95, 0.1]), SHADE, 0.4],
      [shape([1.95 + out, y - 1.3], [2.95 + out, y - 1.05], [2.05 + out, y - 0.6]), ACCENT, 0.4],
      [shape([0.35, y - 0.95], [1.05, y - 1.2], [1.65, y - 0.9], [1.65, y + 0.75], [1.05, y + 1.15], [0.35, y + 0.8]), MAIN],
      [shape([1.05, y - 1.1], [1.65, y - 0.9], [1.65, y + 0.75], [1.05, y + 1.1]), SHADE, 0],
      [shape([0.72, y - 0.05], [1.02, y - 0.6], [1.32, y - 0.05], [1.02, y + 0.55]), ACCENT, 0.4],
    ];
  },
  // Demon hunters: a tall hat gone crooked, a collar up to the eyes and a stake as long as the man.
  hunter({ step, lift, reach, raised }) {
    const y = -1.45 - lift * 0.6;
    const f = step * 0.15 + lift * 0.6;
    const blow = Math.max(0, reach);
    const [hx, hy] = raised ? [-0.35, y - 0.55] : [1.2 + blow * 0.3, y - 0.25 - blow * 0.4];
    const at = blade(hx, hy, raised ? -0.12 : -1.32 + blow * 1.5);
    return [
      [boot(0.2, y, -step), SHADE], [boot(-0.2, y, step), SHADE],
      [shape([-0.6, y - 1], [-1.45, y + 0.6 - f], [-1.1, y + 0.6], [-1, y + 1.05 - f], [-0.35, y + 0.65], [0, y + 0.95], [0.7, y + 0.5], [0.65, y - 0.95], [0, y - 1.25]), MAIN],
      [shape([0.05, y - 1], [0.55, y - 0.95], [0.6, y + 0.45], [0.2, y + 0.7]), SHADE, 0],
      [shape([-0.8, y - 0.12], [0.66, y - 0.2], [0.68, y + 0.06], [-0.9, y + 0.14]), ACCENT, 0],
      [shape([-0.45, y - 0.95], [-0.5, y - 1.95], [0.85, y - 1.95], [0.85, y - 1.1]), DARK, 0.2],
      [shape([0.2, y - 1.72], [0.78, y - 1.55], [0.35, y - 1.42]), ACCENT, 0],
      [shape([-0.75, y - 0.8], [-1.15, y - 1.75], [-0.45, y - 1.5], [0.25, y - 1.2], [0.95, y - 1.45], [0.85, y - 0.8], [0.1, y - 0.55]), SHADE], // the collar
      [shape([-0.8, y - 1.85], [-0.75, y - 2.6], [-1.05, y - 2.75], [-1.85, y - 2.45], [-1.6, y - 3], [-0.95, y - 3.35], [-0.6, y - 3.2], [-0.2, y - 3.4], [0.3, y - 3.05], [0.45, y - 2.6], [0.85, y - 1.85]), MAIN], [strip([-0.75, y - 2.62, 0.03], [-0.35, y - 2.85, 0.07], [0.1, y - 2.8, 0.03]), DARK, 0], [shape([-0.79, y - 2.3], [0.62, y - 2.3], [0.84, y - 1.9], [-0.8, y - 1.9]), SHADE, 0], [shape([0.05, y - 2.42], [0.52, y - 2.42], [0.6, y - 1.88], [0.08, y - 1.88]), ACCENT, 0], [shape([0.2, y - 2.27], [0.4, y - 2.27], [0.44, y - 2.03], [0.22, y - 2.03]), SHADE, 0],
      [shape([-1.75, y - 1.5], [-0.8, y - 2.02], [0.8, y - 2.02], [1.5, y - 1.7], [1.15, y - 1.6], [0.85, y - 1.72], [0.4, y - 1.7], [-0.2, y - 1.75], [-0.55, y - 1.55], [-0.9, y - 1.7]), MAIN], // the brim, torn
      [shape(at(-1.1, -0.17), at(0.9, -0.2), at(1.15, -0.5), at(1.4, -0.24), at(2.1, -0.27), at(3, 0.04), at(2.1, 0.25), at(0.6, 0.2), at(0.35, 0.42), at(0.15, 0.18), at(-1.1, 0.17)), ACCENT, 0.6], [strip([...at(2.05, -0.27), 0.03], [...at(2.2, 0), 0.05], [...at(2.05, 0.25), 0.03]), SHADE, 0], [strip([...at(0.7, 0.02), 0.03], [...at(1.7, -0.03), 0.05]), SHADE, 0], // a branch, its twigs hacked off
      [strip([-0.5, y - 0.85, 0.25], [raised ? -0.95 : 0.15, y - 0.3, 0.21], [hx, hy, 0.23]), MAIN],
    ];
  },
  // The giant for hire: a hill that got up. Slabs for shoulders, the head sunk between them, a dead tree on his back and its trunk's twin for a club.
  titan({ step, lift, reach, raised }) {
    const y = -1.3 - lift * 0.4;
    const blow = Math.max(0, reach);
    const [hx, hy] = raised ? [2, y - 3] : [2.65 - blow * 0.95, y + 0.05 + blow * 0.35];
    const at = blade(hx, hy, raised ? -2.2 : -1.25 + blow * 1.3);
    const leg = (x, s, c) => [shape([x - 0.6, y - 0.1], [x + 0.6, y - 0.1], [x + s * 0.4 + 0.5, -0.55], [x + s * 0.4 + 0.95, 0], [x + s * 0.4 - 0.65, 0], [x + s * 0.4 - 0.5, -0.6]), c];
    return [
      leg(0.45, -step, SHADE), leg(-0.65, step, MAIN),
      [strip([-0.6, y - 2.2, 0.62], [-0.95, y - 2.95, 0.36], [-1.05, y - 3.45, 0.32], [-0.7, y - 4.2, 0.2], [-1.15, y - 5.1, 0.05]), SHADE], [strip([-1, y - 3.2, 0.17], [-1.95, y - 3.75, 0.12], [-2, y - 4.6, 0.04]), SHADE], [strip([-1.6, y - 3.55, 0.09], [-2.55, y - 3.5, 0.04]), SHADE], [strip([-0.75, y - 4, 0.13], [-0.05, y - 4.3, 0.09], [0.45, y - 4.1, 0.04]), SHADE], [shape([-2, y - 4.4], [-2.45, y - 4.75], [-2.1, y - 5.1], [-1.75, y - 4.8]), ACCENT, 0.6], [shape([0.35, y - 4.2], [0.75, y - 4.5], [0.95, y - 4.1], [0.6, y - 3.85]), ACCENT, 0.6], // the tree, two leaves left on it
      [shape([0.6, y - 1.5], [0.75, y - 2.75], [1.5, y - 3.05], [2.35, y - 2.5], [2.4, y - 1.3], [1.5, y - 0.8]), SHADE], // the far shoulder
      [strip([1.9, y - 1.6, 0.44], [2.35, y - 0.9, 0.38], [hx, hy, 0.36]), SHADE],
      [shape([-1.35, y + 0.3], [-1.75, y - 0.9], [-1.2, y - 2.3], [0.3, y - 2.45], [1.4, y - 1.6], [1.55, y - 0.6], [0.95, y + 0.25], [0.2, y + 0.55], [-0.8, y + 0.5]), MAIN],
      [shape([0.35, y + 0.45], [0.75, y - 0.35], [1.5, y - 0.75], [1.5, y - 0.45], [0.95, y + 0.25]), SHADE, 0], [strip([-0.5, y + 0.4, 0.03], [-0.25, y - 0.1, 0.08], [-0.5, y - 0.4, 0.06], [-0.2, y - 0.85, 0.02]), SHADE, 0],
      [shape([0.4, y - 0.9], [0.5, y - 1.85], [1.1, y - 2.2], [2, y - 2.1], [2.35, y - 1.65], [2.2, y - 1.4], [2.55, y - 0.95], [2.15, y - 0.35], [1.15, y - 0.3]), MAIN], // the head: a boulder with a jaw
      [shape([0.75, y - 1.75], [2.4, y - 1.8], [2.3, y - 1.45], [1.5, y - 1.3], [0.85, y - 1.4]), SHADE, 0.4], [shape([1.35, y - 1.36], [2, y - 1.42], [1.72, y - 1.12]), ACCENT, 0],
      [strip([1, y - 0.72, 0.05], [1.45, y - 0.85, 0.08], [1.8, y - 0.68, 0.08], [2.3, y - 0.8, 0.05]), DARK, 0],
      [shape([-2.35, y - 1.2], [-2.2, y - 2.3], [-1.35, y - 2.95], [-0.1, y - 2.6], [0.25, y - 1.7], [-0.35, y - 1], [-1.6, y - 0.75]), MAIN], // the near shoulder, grass on it
      [shape([-2.4, y - 1.75], [-2.2, y - 2.4], [-1.35, y - 3.05], [-0.05, y - 2.7], [0.2, y - 2.1], [-0.15, y - 2.25], [-0.35, y - 1.75], [-0.75, y - 2.25], [-1.1, y - 1.6], [-1.45, y - 2.1], [-1.8, y - 1.45], [-2, y - 1.9]), ACCENT, 0.7],
      [shape(at(-0.9, -0.2), at(1.3, -0.26), at(2.4, -0.5), at(2.65, -0.1), at(2.5, 0.42), at(1.3, 0.28), at(-0.9, 0.2)), SHADE], [shape(at(1.7, -0.36), at(2, -0.85), at(2.15, -0.42)), SHADE],
      [shape([hx - 0.4, hy - 0.4], [hx + 0.25, hy - 0.45], [hx + 0.45, hy + 0.1], [hx + 0.1, hy + 0.45], [hx - 0.4, hy + 0.3]), SHADE],
      [shape([-1.9, y - 1], [-0.8, y - 1.05], [-0.75, y - 0.3], [-1.75, y - 0.2]), MAIN], [shape([-1.95, y - 0.35], [-0.85, y - 0.45], [-0.4, y + 0.4], [-0.75, y + 0.85], [-1.75, y + 0.8], [-2.15, y + 0.25]), MAIN], // an arm of two blocks
    ];
  },
  // A crossbowman: a hat like a bowl, a shield as tall as he is on his back, the crossbow at his cheek when he aims.
  crossbow({ step, lift, reach, raised }) {
    const y = -1.4 - lift * 0.5;
    const [bx, by] = raised ? [0.35, y - 1.2] : [0.3, y - 0.3 + Math.max(0, reach) * 0.2];
    const out = Math.max(0, reach) * 0.7;
    return [
      [boot(0.2, y, -step), SHADE], [boot(-0.2, y, step), SHADE],
      [shape([-2.05, y - 1.75], [-1.5, y - 2.35, -0.7, y - 2], [-0.6, y + 0.35], [-1.25, y + 0.95], [-2, y + 0.45]), MAIN], [strip([-1.45, y - 1.9, 0.14], [-1.4, y + 0.6, 0.14]), ACCENT, 0],
      [shape([-0.65, y - 1.1], [-0.85, y + 0.6], [0, y + 0.8], [0.75, y + 0.55], [0.6, y - 1], [0, y - 1.3]), MAIN],
      [shape([-0.76, y - 0.1], [0.68, y - 0.1], [0.7, y + 0.16], [-0.8, y + 0.16]), DARK, 0],
      [shape([-0.4, y - 1.05], [-0.5, y - 1.95], [0.85, y - 1.95], [0.8, y - 1.25], [0.4, y - 0.95]), DARK], [ellipse(0.24, y - 1.42, 0.13, 0.16), ACCENT, 0], [ellipse(0.64, y - 1.4, 0.12, 0.16), ACCENT, 0], // only his eyes show under the brim
      [shape([-0.62, y - 1.85], [-0.7, y - 2.95, 0.15, y - 2.95], [1, y - 2.95, 0.92, y - 1.85]), ACCENT],
      [shape([-1.3, y - 1.62], [-0.9, y - 2.15, 0.15, y - 2.15], [1.2, y - 2.15, 1.6, y - 1.62], [0.15, y - 1.8, -1.3, y - 1.62]), ACCENT],
      [strip([bx - 0.55 + out, by + 0.12, 0.2], [bx + 0.6 + out, by, 0.15], [bx + 2 + out, by - 0.04, 0.12]), SHADE],
      [strip([bx + 1.25 + out, by - 1.15, 0.08], [bx + 1.75 + out, by - 0.6, 0.14], [bx + 1.9 + out, by, 0.17], [bx + 1.75 + out, by + 0.6, 0.14], [bx + 1.25 + out, by + 1.15, 0.08]), ACCENT],
      [strip([bx + 1.25 + out, by - 1.15, 0.03], [bx + (raised ? 0.6 : 1.1) + out, by, 0.03], [bx + 1.25 + out, by + 1.15, 0.03]), DARK, 0],
      [strip([-0.3, y - 0.9, 0.24], [0.15, y - 0.45, 0.2], [bx + 0.75 + out, by + 0.16, 0.22]), MAIN],
    ];
  },
  // A ranger for hire: a pointed hood, a cloak to the knee and a bow as tall as he is.
  ranger({ step, lift, reach, raised }) {
    const y = -1.4 - lift * 0.5;
    const pull = raised ? 0.95 : 0; // the string, drawn back to the cheek
    const [bx, by] = [1.45, y - 0.75];
    return [
      [boot(0.2, y, -step * (raised ? 0.4 : 1)), SHADE], [boot(-0.2, y, step), SHADE],
      [shape([-0.6, y - 1.1], [-1.5, y + 0.5], [-0.9, y + 0.45], [-0.6, y + 0.85], [0, y + 0.5], [0.6, y + 0.6], [0.65, y - 1], [0, y - 1.35]), MAIN],
      [shape([0.1, y - 1], [0.62, y - 1], [0.58, y + 0.55], [0.2, y + 0.45]), SHADE, 0],
      [strip([-1.15, y - 1.9, 0.12], [-0.35, y - 0.3, 0.14]), SHADE], ...[-0.18, 0.1].map((d) => [shape([-1.3 + d, y - 1.9], [-1.55 + d, y - 2.45], [-1.15 + d, y - 2.4], [-1 + d, y - 1.95]), ACCENT, 0.16]), // the quiver
      [strip([bx - 0.4, by - 1.75, 0.04], [bx - 0.4 - pull, by, 0.04], [bx - 0.4, by + 1.75, 0.04]), ACCENT, 0.1],
      [strip([bx - 0.55, by - 1.9, 0.07], [bx + 0.05, by - 1.25, 0.13], [bx + 0.3, by, 0.17], [bx + 0.05, by + 1.25, 0.13], [bx - 0.55, by + 1.9, 0.07]), SHADE],
      ...(raised ? [[strip([bx - 1.3, by, 0.06], [bx + 0.9, by, 0.06]), ACCENT, 0.12], [shape([bx + 0.8, by - 0.22], [bx + 1.4, by], [bx + 0.8, by + 0.22]), ACCENT, 0.12]] : []),
      [shape([-0.3, y - 1.05], [-0.4, y - 2, 0.35, y - 2.05], [0.85, y - 2, 0.8, y - 1.35], [0.5, y - 0.95]), ACCENT],
      [shape([0.35, y - 1.72], [0.82, y - 1.66], [0.6, y - 1.42]), DARK, 0],
      [shape([-0.75, y - 0.9], [-0.85, y - 2.2, -0.1, y - 2.45], [-0.9, y - 2.75, -1.35, y - 2.5], [-0.5, y - 3.2, 0.35, y - 2.7], [0.95, y - 2.4, 1.1, y - 1.8], [0.5, y - 2.05, 0.2, y - 1.75], [0, y - 1.2, 0.2, y - 0.85]), MAIN], // the hood
      [strip([-0.2, y - 0.9, 0.2], raised ? [-0.45, y - 0.6, 0.18] : [0.4, y - 0.4, 0.18], [bx - 0.35 - pull * 0.9, by + 0.05, 0.2]), MAIN], ...(raised ? [[strip([0.4, y - 0.85, 0.17], [bx + 0.2, by, 0.18]), MAIN]] : []),
    ];
  },
};
// A straight leg with a boot, for those who walk like people. `at` in blade(): along the weapon and across it.
function boot(x, hip, step, w = 1) {
  const to = x + step * 0.6;
  return shape([x - 0.3 * w, hip], [x + 0.3 * w, hip], [(x + to) / 2 + 0.3 * w, hip * 0.5], [to + 0.24 * w, -0.3], [to + 0.6 * w, -0.02], [to - 0.28 * w, 0], [(x + to) / 2 - 0.26 * w, hip * 0.48]);
}
const blade = (x, y, a) => (d, n) => [x + Math.cos(a) * d - Math.sin(a) * n, y + Math.sin(a) * d + Math.cos(a) * n];
const sword = [strip([-2.2, -0.15, 0.11], [0.3, -0.2, 0.15]), ACCENT];
const helmet = [[shape([0.8, 0], [0.7, -1.1, 1.5, -1.15], [2.3, -1, 2.3, 0]), ACCENT], [strip([1.35, -0.55, 0.12], [2.1, -0.4, 0.12]), DARK, 0]];
const face = [[shape([0.8, 0], [0.7, -1, 1.4, -1], [2.1, -0.9, 2.1, 0]), ACCENT], [strip([1.45, -0.55, 0.06], [1.85, -0.5, 0.06]), DARK, 0]];
const hood = (color, tip) => [shape([0.6, 0], [0.4, -1.3, 1.3, -1.25], [2, -1.2, ...tip], [2, -0.9], [1.35, -0.85], [1.1, 0]), color];
const plume = [shape([1.1, -1], [0.6, -1.7, -0.2, -1.4], [0.5, -1.1], [0.2, -0.7], [1, -0.7]), MAIN];
const dead = {
  footman: fallenMan([sword], [plume, ...helmet]), knight: fallenMan([[strip([-3.4, -0.1, 0.08], [1.2, -0.2, 0.12]), ACCENT]], [plume, ...helmet]),
  shield: fallenMan([[shape([-3, 0], [-2.8, -0.55], [-1, -0.75], [-0.8, 0]), MAIN], [strip([-2.4, -0.3, 0.1], [-1.4, -0.35, 0.1]), ACCENT, 0]], [[shape([0.7, -0.9], [0.9, -1.9, 1.9, -1.7], [2.7, -1.3, 2.6, -0.4], [2, -1]), ACCENT], [shape([0.8, 0], [0.7, -1.1, 1.5, -1.15], [2.3, -1, 2.3, 0]), MAIN], [strip([1.5, -0.5, 0.12], [2.2, -0.4, 0.12]), DARK, 0]]),
  hunter: fallenMan([sword], [...face, [strip([2, -1, 0.12], [3.5, -0.12, 0.12]), SHADE], [shape([2.3, -0.95], [2.9, -1.4], [4.1, -1.3], [3.6, -0.75], [3.2, -0.35]), MAIN]]), // the hat has rolled off
  crossbow: fallenMan([[strip([-2.4, -0.2, 0.14], [-0.8, -0.25, 0.14]), SHADE], [strip([-2, -0.9, 0.1], [-2.5, -0.2, 0.12], [-1.9, 0.05, 0.1]), ACCENT]], [...face, [strip([2.2, -0.12, 0.13], [3.9, -0.12, 0.13]), MAIN], [shape([2.5, -0.2], [2.5, -0.95, 3.05, -0.95], [3.6, -0.95, 3.6, -0.2]), ACCENT]]),
  ranger: fallenMan([[strip([-2.6, -0.1, 0.1], [-1.6, -0.75, 0.12], [-0.6, -0.2, 0.1]), SHADE]], [...face, hood(MAIN, [2.9, -1.7])]),
  slayer: fallenMan([[strip([-3.4, -0.1, 0.1], [0.4, -0.2, 0.1]), SHADE], [shape([-3.4, -0.1], [-3.9, -1.3, -2.3, -1.6], [-3.1, -1.1, -3, -0.2]), ACCENT]], [[shape([0.4, -0.2], [0.5, -0.9], [1.6, -0.7], [1.5, 0]), ACCENT], ...face, hood(MAIN, [2.8, -1.4])]),
  brawler: fallenMan([[shape([-2.9, 0], [-2.9, -0.4], [-1.5, -0.4], [-1.5, 0]), MAIN], [strip([-2.7, -0.4, 0.1], [-3, -1.2, 0.1]), SHADE], [strip([-2.2, -0.4, 0.1], [-2.2, -1.3, 0.1]), SHADE], [strip([-1.8, -0.4, 0.1], [-1.5, -1.2, 0.1]), SHADE]], [...face, [shape([1.6, -0.35], [2.1, -0.6], [2.5, -0.95], [2.5, -0.3], [2, -0.1]), SHADE, 0.5]]),
  drunkard: fallenMan([[shape([-3.3, 0], [-3.6, -0.7, -3.2, -1.35], [-2, -1.35], [-1.6, -0.7, -1.9, 0]), SHADE], [strip([-2.95, -1.2, 0.08], [-3, -0.1, 0.08]), ACCENT, 0], [strip([-2.2, -1.2, 0.08], [-2.2, -0.1, 0.08]), ACCENT, 0]], [...face, [shape([0.7, 0], [0.6, -0.9], [1.3, -0.6], [1.6, 0]), SHADE]], 1.5), // a belly like a hill
  maiden: fallenMan([sword, [ellipse(-2, -0.5, 0.75, 0.5), SHADE], [ellipse(-2, -0.5, 0.5, 0.32), ACCENT, 0]], [[shape([1, -0.9], [0.5, -1.9], [1.5, -1.5], [1.8, -2], [1.9, -1]), MAIN], [shape([0.8, 0], [0.7, -1.1, 1.5, -1.15], [2.3, -1, 2.3, 0]), ACCENT], [strip([1.5, -0.5, 0.12], [2.2, -0.4, 0.12]), DARK, 0]]),
  ghost: () => [[shape([-1.6, 0], [-1.2, -0.7], [-0.4, -0.4], [0.2, -1], [0.8, -0.5], [1.7, 0]), MAIN], [strip([-0.9, -0.15, 0.08], [1, -0.2, 0.08]), ACCENT, 0]],

titan: () => [[strip([-1, -1.2, 0.2], [-2, -2, 0.14], [-2.9, -1.9, 0.05]), SHADE], [strip([-1.8, -1.85, 0.12], [-1.9, -2.6, 0.04]), SHADE], [shape([-2.7, 0], [-2.5, -1.1], [-1.4, -1.6], [0.2, -1.5], [1.2, -1], [2, 0]), MAIN], [shape([-2.4, -1], [-1.4, -1.7], [0.2, -1.6], [0.9, -1.15], [0.3, -0.9], [-0.4, -1.2], [-1, -0.7], [-1.6, -1]), ACCENT, 0.4], [shape([1.3, 0], [1.4, -0.8], [2.1, -1.1], [2.9, -0.8], [3.2, 0]), MAIN], [strip([1.9, -0.45, 0.06], [2.5, -0.4, 0.06]), DARK, 0]],
};
// A soldier on his back; what he carried lies to the left, what he wore on his head to the right.
function fallenMan(arms, head, belly = 1) {
  return () => [
    ...arms,
    [shape([-1.9, 0], [-2, -0.6, -1.5, -0.6], [-0.8, -0.5], [-0.6, 0]), SHADE],
    [shape([-1, 0], [-0.9, -0.9 * belly, 0, -belly], [0.9, -0.9 * belly, 1, 0]), MAIN], [strip([-0.7, -0.4, 0.13], [0.8, -0.45, 0.13]), SHADE, 0],
    ...head,
  ];
}
return { body, dead };
};
