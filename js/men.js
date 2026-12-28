// Your own side: the soldiers of the Barracks and the dead a Bone tower raises. Drawn like the horde in creatures.js, but upright.
import { ellipse, shape } from './paint.js';

const [SHADE, MAIN, ACCENT, DARK] = [0, 1, 2, 3];
export const MEN_REACH = { footman: 4.1, shield: 4.1, hunter: 5.3, bones: 3.9, plagued: 3.9, giant: 4.6, titan: 4.6, ranger: 4.1, crossbow: 4.1, dog: 4.1, warhound: 4.4, beastman: 5, piglet: 3.6, brawler: 4.3, slayer: 6, maiden: 4.6, drunkard: 5.4, ghost: 4.6, knight: 6.3 }; // half a frame, in body radii
// The blue of the town for soldiers, bone and a pale light for the risen.
export const MEN_COLORS = {
  footman: ['#2b57ad', '#4b8cf2', '#eef2f8'], shield: ['#27478c', '#3f74d6', '#ffd257'], hunter: ['#1d2c57', '#3a56a6', '#f4f0e4'],
  bones: ['#a8977c', '#f6efdc', '#7df5c2'], plagued: ['#87905a', '#e9e9bd', '#b9ff4d'], giant: ['#a8977c', '#f6efdc', '#7df5c2'],
  titan: ['#77705f', '#aba38c', '#8fc22a'], ranger: ['#2a5b3c', '#4fae5c', '#f3e6c8'], crossbow: ['#a8501e', '#4b7fe0', '#e3e8f0'],
  dog: ['#6e4428', '#b8783e', '#f6ead0'], warhound: ['#3a4152', '#7c879c', '#ffc93c'], beastman: ['#7a4a2a', '#4b8cf2', '#f0d9a8'], piglet: ['#c9567e', '#ff9ec0', '#ffe3ee'],
  brawler: ['#7a4426', '#e0913c', '#fbe6c4'], slayer: ['#3a2140', '#7b3f86', '#f3eee6'], maiden: ['#9a2438', '#e8455a', '#ffd257'], drunkard: ['#7a4426', '#4a9a5c', '#f7cfa0'], ghost: ['#3f9dbd', '#a6e8f7', '#ffffff'], knight: ['#243f8f', '#4b8cf2', '#fbf3df'],
};

/** How they look alive and dead, like BODY and DEAD in creatures.js, which lends its brushes. */
export const paintMen = ({ strip, fang, leg, moved }) => {
const body = {
  dog: (pose) => hunting(pose),
  warhound: (pose) => hunting(pose, true),
  // The master holds the leash, the dog pulls ahead of him.
  beastman(pose) {
    const y = -1.35 - pose.lift * 0.5;
    const blow = Math.max(0, pose.reach);
    const [hx, hy] = pose.raised ? [-0.7, y - 1.9] : [-0.9 + blow * 1.6, y - 0.4 - blow * 0.9];
    const at = blade(hx - 0.9, hy, pose.raised ? -1.9 : blow ? -0.25 : -2.35);
    return [
      ...moved([
        [boot(0.2, y, -pose.step), SHADE], [boot(-0.2, y, pose.step), SHADE],
        [shape([-0.75, y + 0.4], [-0.85, y - 1], [0, y - 1.35], [0.75, y - 1], [0.65, y + 0.4], [0, y + 0.65]), MAIN],
        [shape([-1.15, y - 0.5], [-1.2, y - 1.35, -0.3, y - 1.4], [0.9, y - 1.4, 1, y - 0.7], [0.5, y - 0.95], [0.1, y - 0.6], [-0.4, y - 0.9], [-0.7, y - 0.45]), SHADE], // furs on his shoulders
        [shape([-0.55, y - 1.1], [-0.65, y - 2.1], [0.8, y - 2.1], [0.75, y - 1.25], [0.3, y - 0.95]), ACCENT],
        [shape([0.3, y - 1.8], [0.75, y - 1.75], [0.5, y - 1.5]), DARK, 0],
        [shape([-0.95, y - 1.75], [-1.15, y - 3.1], [-0.55, y - 2.7], [0.35, y - 2.85], [0.75, y - 3.2], [0.95, y - 1.95], [0.1, y - 2.15]), MAIN], // a hood with ears
      ], -1.1, 0),
      [shape(at(-0.6, -0.1), at(1.5, -0.12), at(1.4, -0.75), at(2.3, -0.6), at(2.45, 0), at(1.6, 0.14), at(-0.6, 0.1)), ACCENT, 0.3],
      [strip([-1.5, y - 0.9, 0.24], [hx - 0.9, hy, 0.2]), MAIN],
      [strip([-0.6, y - 0.5, 0.06], [0.7, y + 0.1, 0.05], [1.5, y + 0.25, 0.06]), DARK, 0],
      ...moved(hunting(pose, false, SHADE), 1.35, 0).map(([path, color, ...rest]) => [path, color, ...rest]),
    ];
  },
  // From the tavern: a chest like a door on short legs, a flat cap, sleeves rolled up and a stool to hit with.
  brawler({ step, lift, reach, raised }) {
    const y = -1.15 - lift * 0.6;
    const blow = Math.max(0, reach);
    const [hx, hy] = raised ? [0.2, y - 2.6] : blow ? [0.7 + blow * 0.9, y - 0.9] : [-0.2, y - 0.9];
    const at = blade(hx, hy, raised ? -2 : blow ? -1.9 + blow * 1.7 : -2.65); // over his shoulder while he walks
    return [
      [boot(0.3, y, -step), SHADE], [boot(-0.35, y, step), SHADE],
      [strip([0.6, y - 1.1, 0.28], [1.1, y - 0.7, 0.26], [hx + 0.2, hy + 0.1, 0.24]), ACCENT],
      [shape([-0.85, y + 0.35], [-1.35, y - 1.2, -0.7, y - 1.6], [0.7, y - 1.6], [1.25, y - 1.1, 0.85, y + 0.35], [0, y + 0.55]), MAIN],
      [shape([-0.1, y - 1], [0.8, y - 0.95], [0.85, y + 0.3], [0.7, y + 0.95], [-0.2, y + 0.8]), ACCENT], // the apron
      [shape([-0.35, y - 1.35], [-0.4, y - 2.2], [0.75, y - 2.2], [1, y - 1.75], [0.7, y - 1.25]), ACCENT],
      [shape([0.05, y - 1.55], [0.95, y - 1.7], [1.05, y - 1.4], [0.5, y - 1.1]), SHADE, 0.16], [ellipse(0.55, y - 1.85, 0.1, 0.13), DARK, 0], // moustache and an eye
      [shape([-0.65, y - 2], [-0.8, y - 2.75, 0.2, y - 2.65], [1, y - 2.45], [1.4, y - 2.1], [0.4, y - 2.15]), SHADE], // the cap
      ...[[1.7, -0.75], [1.9, 0], [1.7, 0.75]].map(([d, n]) => [strip([...at(1, n * 0.5), 0.1], [...at(d + 0.55, n), 0.1]), SHADE, 0.2]),
      [shape(at(0.75, -0.95), at(1.2, -0.95), at(1.2, 0.95), at(0.75, 0.95)), MAIN, 0.4],
      [strip([-0.85, y - 1.15, 0.3], [-1.15, y - 0.45, 0.27], raised ? [-0.6, y - 0.3, 0.28] : [-0.55 - blow * 0.3, y - 0.1, 0.3]), ACCENT],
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
  // The shield maiden: wings on her helmet, a braid behind her and a round shield as wide as she is tall.
  maiden({ step, lift, reach, raised }) {
    const y = -1.4 - lift * 0.5;
    const blow = Math.max(0, reach);
    const out = blow * 0.5;
    const [hx, hy] = raised ? [-0.9, y - 2] : [-0.7 + blow * 2, y - 1.15 - blow * 0.2];
    const at = blade(hx, hy, raised ? -2 : -2.1 + blow * 2.1);
    return [
      [strip([-0.45, y - 1.7, 0.24], [-1.35, y - 1.2 - lift, 0.22], [-1.65, y - 0.2 - lift, 0.16], [-1.45, y + 0.3, 0.06]), ACCENT, 0.6],
      [boot(0.2, y, -step), SHADE], [boot(-0.25, y, step), SHADE],
      [shape([-0.65, y - 1], [-0.95, y + 0.65], [-0.3, y + 0.5], [0.1, y + 0.8], [0.8, y + 0.55], [0.6, y - 1], [0, y - 1.3]), MAIN],
      [shape(at(0.35, -0.15), at(2.1, -0.17), at(2.5, 0), at(2.1, 0.17), at(0.35, 0.15)), ACCENT, 0.3], [strip([...at(0.35, -0.42), 0.1], [...at(0.35, 0.42), 0.1]), DARK, 0],
      [shape([-0.45, y - 1.05], [-0.55, y - 2.2], [0.85, y - 2.2], [0.8, y - 1.25], [0.35, y - 0.95]), ACCENT], [ellipse(0.5, y - 1.7, 0.1, 0.16), DARK, 0],
      [shape([-0.75, y - 1.6], [-0.85, y - 2.75, 0.2, y - 2.8], [1.05, y - 2.75, 1, y - 1.95], [0.55, y - 2.05], [0.1, y - 1.95], [-0.2, y - 1.3]), MAIN],
      [shape([-0.35, y - 2.1], [-1, y - 2.5], [-1.5, y - 3.5], [-0.85, y - 3.2], [-0.6, y - 3.6], [-0.3, y - 3], [0.05, y - 2.35]), ACCENT, 0.5],
      [ellipse(0.75 + out, y - 0.3, 1.05, 1.3), SHADE], [ellipse(0.82 + out, y - 0.3, 0.78, 1), MAIN, 0], [shape([0.8 + out, y - 1.05], [1.08 + out, y - 0.5], [1.5 + out, y - 0.3], [1.08 + out, y - 0.1], [0.8 + out, y + 0.45], [0.56 + out, y - 0.1], [0.2 + out, y - 0.3], [0.56 + out, y - 0.5]), ACCENT, 0.2],
      [strip([-0.5, y - 0.95, 0.24], [(hx - 0.6) / 2 - 0.3, y - 0.6, 0.2], [hx, hy, 0.22]), MAIN],
    ];
  },
  // The drunken giant: mostly belly, his small head low between the shoulders, a barrel over it before he throws.
  drunkard({ step, lift, reach, raised }) {
    const y = -1.25 - lift * 0.4;
    const blow = Math.max(0, reach);
    const up = raised || reach < -0.2;
    const [bx, by] = up ? [0.2, y - 4.1] : [1.9 + blow * 0.8, y - 0.9 + blow * 0.5];
    const stump = (x, s, c) => [shape([x - 0.5, y - 0.1], [x + 0.55, y - 0.1], [x + s * 0.4 + 0.45, -0.4], [x + s * 0.4 + 0.85, 0], [x + s * 0.4 - 0.55, 0], [x + s * 0.4 - 0.45, -0.5]), c];
    return [
      stump(0.5, -step, SHADE), stump(-0.55, step, SHADE),
      [strip([1, y - 1.9, 0.4], up ? [1.75, y - 2.8, 0.36] : [1.7, y - 1.4, 0.36], [bx + (up ? 0.75 : 0), by + (up ? 0.3 : 0), 0.34]), ACCENT],
      [shape([-1.35, y + 0.2], [-2, y - 1.6, -1, y - 2.5], [0.2, y - 2.9, 1, y - 2.4], [2, y - 1.5, 1.5, y - 0.1], [0.9, y + 0.6, 0, y + 0.55], [-0.9, y + 0.55, -1.35, y + 0.2]), MAIN],
      [shape([-0.15, y - 0.75], [0.6, y - 1.3, 1.45, y - 0.95], [1.65, y - 0.2, 1.2, y + 0.2], [0.5, y + 0.5, -0.1, y + 0.2], [-0.35, y - 0.3, -0.15, y - 0.75]), ACCENT, 0.4], [ellipse(0.85, y - 0.25, 0.1, 0.14), DARK, 0], // the shirt never reached that far
      [shape([-0.1, y - 1.9], [-0.15, y - 3, 0.55, y - 3], [1.45, y - 3, 1.35, y - 2.1], [1, y - 1.7, 0.4, y - 1.65]), ACCENT],
      [shape([0.05, y - 2.15], [0.8, y - 2.3], [1.55, y - 2.2], [1.45, y - 1.55], [0.8, y - 1.15], [0.2, y - 1.45]), SHADE, 0.3], [shape([1.05, y - 2.6], [1.9, y - 2.75, 1.85, y - 2.25], [1.5, y - 2, 1.05, y - 2.2]), ACCENT, 0.4], [strip([0.7, y - 2.55, 0.06], [1.02, y - 2.6, 0.06]), DARK, 0], // beard, swollen nose, one eye shut
      [shape([-0.25, y - 2.5], [-0.35, y - 3.35, 0.5, y - 3.3], [1.2, y - 3.3, 1.2, y - 2.85], [0.4, y - 2.85]), SHADE, 0.3],
      [shape([bx - 1.05, by - 0.75], [bx, by - 1.05, bx + 1.05, by - 0.75], [bx + 1.35, by, bx + 1.05, by + 0.75], [bx, by + 1.05, bx - 1.05, by + 0.75], [bx - 1.35, by, bx - 1.05, by - 0.75]), SHADE],
      ...[-0.5, 0.5].map((d) => [strip([bx + d, by - 0.85, 0.12], [bx + d * 1.25, by, 0.12], [bx + d, by + 0.85, 0.12]), ACCENT, 0]),
      [strip([-1.05, y - 1.9, 0.44], up ? [-1.5, y - 2.8, 0.38] : [-1.5, y - 0.9, 0.4], up ? [bx - 0.9, by + 0.3, 0.34] : [bx - 1.1, by + 0.25, 0.34]), ACCENT],
    ];
  },
  // One of the fallen: helmet, sword and shoulders as they were, below the belt only mist.
  ghost({ step, lift, reach, raised }) {
    const y = -1.9 - lift * 0.4;
    const w = step * 0.25;
    const blow = Math.max(0, reach);
    const [hx, hy] = raised ? [-0.6, y - 1.9] : [0.55 + blow * 1.1, y - 0.6];
    const at = blade(hx, hy, raised ? -2.1 : -1.5 + blow * 1.5);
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
  // What a witch leaves of a devil: all snout and ears, on legs too short for it.
  piglet({ step, lift }) {
    const y = -1.15 - lift * 1.4;
    const foot = (x, s, c) => [strip([x, y + 0.4, 0.26], [x + s * 0.4, -0.1, 0.2]), c];
    return [
      [strip([-1.4, y - 0.3, 0.12], [-1.95, y - 0.75, 0.1], [-1.55, y - 1, 0.1], [-1.9, y - 1.35, 0.07]), MAIN, 0.6],
      foot(-0.7, -step, SHADE), foot(0.75, step, SHADE),
      [shape([-1.5, y], [-1.6, y - 1.2, -0.3, y - 1.25], [1.1, y - 1.4, 1.35, y - 0.4], [1.5, y + 0.6, 0.6, y + 0.7], [-1.3, y + 0.85, -1.5, y]), MAIN],
      foot(-1, step, MAIN), foot(0.4, -step, MAIN),
      [shape([0.55, y - 1], [0.3, y - 2.05], [1.2, y - 1.4]), SHADE], [shape([1.15, y - 1.1], [1.35, y - 2, 1.8, y - 1.9], [1.7, y - 1.1]), SHADE],
      [shape([0.5, y - 0.4], [0.6, y - 1.35, 1.35, y - 1.3], [2, y - 1.15], [2.05, y - 0.1], [1.4, y + 0.25, 0.9, y + 0.15], [0.5, y, 0.5, y - 0.4]), MAIN],
      [ellipse(2.05, y - 0.6, 0.3, 0.48), ACCENT], [ellipse(2.1, y - 0.75, 0.07, 0.12), DARK, 0], [ellipse(2.1, y - 0.42, 0.07, 0.12), DARK, 0],
      [ellipse(1.35, y - 0.82, 0.13, 0.18), DARK, 0],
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
      [shape([0.95, y - 0.95], [1.2, y - 0.97], [1.22, y - 0.6], [1.55, y - 0.62], [1.54, y - 0.38], [1.24, y - 0.36], [1.22, y + 0.3], [1.02, y - 0.02], [0.98, y - 0.34], [0.72, y - 0.32], [0.7, y - 0.56], [0.97, y - 0.58]), ACCENT, 0],
      [strip([-0.55, y - 0.9, 0.26], [(hx - 0.55) / 2 - 0.35, y - 0.35, 0.22], [hx, hy, 0.22]), SHADE],
    ];
  },
  // The wall that walks: a shield as tall as he is, a gold crest over it and a spear out past the edge.
  shield({ step, lift, reach }) {
    const y = -1.3 - lift * 0.4;
    const out = Math.max(0, reach) * 0.9 + Math.min(0, reach) * 0.5;
    return [
      [boot(0.15, y, -step * 0.7), SHADE], [boot(-0.35, y, step * 0.7), SHADE],
      [shape([-0.95, y + 0.45], [-1, y - 0.9], [-0.3, y - 1.3], [0.55, y - 1], [0.5, y + 0.45]), MAIN],
      [shape([-1.2, y - 0.55], [-1.05, y - 1.25], [-0.4, y - 1.25], [-0.45, y - 0.7]), ACCENT],
      [shape([-0.7, y - 1.1], [-1, y - 2.5, 0.05, y - 2.5], [0.9, y - 2.4, 0.87, y - 1.6], [0.7, y - 1.1]), MAIN],
      [shape([-1.25, y - 1.6], [-1.4, y - 3.1, -0.1, y - 3.15], [0.55, y - 3.1, 0.75, y - 2.55], [-0.5, y - 2.8, -0.65, y - 1.75]), ACCENT],
      [shape([0.05, y - 1.85], [0.86, y - 1.75], [0.8, y - 1.42], [0.08, y - 1.5]), DARK, 0],
      [strip([-0.9 + out, y - 0.95, 0.09], [2.1 + out, y - 1.35, 0.09]), SHADE, 0.2],
      [shape([1.95 + out, y - 1.65], [2.95 + out, y - 1.45], [2.05 + out, y - 1]), ACCENT, 0.2],
      [shape([0.35, y - 1.55], [1.05, y - 1.8], [1.65, y - 1.5], [1.65, y + 0.75], [1.05, y + 1.15], [0.35, y + 0.8]), MAIN],
      [shape([1.05, y - 1.7], [1.65, y - 1.5], [1.65, y + 0.75], [1.05, y + 1.1]), SHADE, 0],
      [shape([0.72, y - 0.3], [1.02, y - 0.85], [1.32, y - 0.3], [1.02, y + 0.3]), ACCENT, 0.16],
    ];
  },
  // Demon hunters: a brim that hides the face, a long coat and a blade longer than the man.
  hunter({ step, lift, reach }) {
    const y = -1.45 - lift * 0.6;
    const f = step * 0.15 + lift * 0.6;
    const [hx, hy] = [0.65 + Math.max(0, reach) * 0.7, y - 0.45 + Math.min(0, reach) * 1.1];
    const at = blade(hx, hy, -2.45 + Math.max(0, reach) * 2.6 - Math.min(0, reach) * 0.5);
    return [
      [boot(0.2, y, -step), SHADE], [boot(-0.2, y, step), SHADE],
      [shape([-0.6, y - 1], [-1.35, y + 0.6 - f], [-1.05, y + 0.65], [-0.95, y + 1.05 - f], [-0.35, y + 0.7], [0, y + 0.95], [0.7, y + 0.5], [0.65, y - 0.95], [0, y - 1.25]), MAIN],
      [shape([0.05, y - 1], [0.55, y - 0.95], [0.6, y + 0.45], [0.2, y + 0.7]), SHADE, 0],
      [strip([-0.7, y - 0.05, 0.12], [0.66, y - 0.15, 0.12]), ACCENT, 0],
      [shape(at(0.2, -0.2), at(2.9, -0.26), at(3.4, 0.06), at(2.9, 0.26), at(0.2, 0.2)), ACCENT, 0.2], [strip([...at(0.15, -0.55), 0.13], [...at(0.15, 0.55), 0.13]), SHADE, 0.16], [strip([...at(-0.8, 0), 0.1], [...at(0.1, 0), 0.1]), SHADE, 0.16],
      [shape([-0.4, y - 1.05], [-0.45, y - 1.75], [0.7, y - 1.75], [0.75, y - 1.25], [0.3, y - 0.95]), DARK, 0.2],
      [shape([0.3, y - 1.5], [0.74, y - 1.42], [0.4, y - 1.28]), ACCENT, 0],
      [shape([-0.75, y - 1.2], [-1.55, y - 1.05 - f], [-1.35, y - 0.75], [0.35, y - 0.72], [0.55, y - 1.05]), ACCENT, 0.2], // a pale scarf
      [shape([-1.35, y - 1.6], [-0.55, y - 1.95], [-0.45, y - 2.85], [0.1, y - 2.65], [0.65, y - 2.8], [0.7, y - 1.95], [1.55, y - 1.55], [0.6, y - 1.6]), MAIN],
      [shape([-0.53, y - 2.15], [0.68, y - 2.15], [0.7, y - 1.9], [-0.56, y - 1.9]), SHADE, 0],
      [strip([-0.45, y - 0.85, 0.24], [0.05, y - 0.3, 0.2], [hx, hy, 0.22]), MAIN],
    ];
  },
  bones: (pose) => skeleton(pose),
  plagued: (pose) => skeleton(pose, true),
  // The Colossus: a rib cage as wide as a gate with a light in it, a horned skull sunk between the shoulders, and a thigh bone for a club.
  giant({ step, lift, reach, raised }) {
    const y = -1.6 - lift * 0.4;
    const [hx, hy] = raised ? [1.95, y - 2.35] : [1.75 + Math.max(0, reach) * 0.35, y - 0.35 + Math.max(0, reach) * 0.6];
    const at = blade(hx, hy, raised ? -1.9 : -1.3 + Math.max(0, reach) * 1.25);
    const knob = (x, v, r, c = MAIN) => [shape([x - r, v - r * 0.4], [x - r * 0.3, v - r], [x + r * 0.7, v - r * 0.8], [x + r, v + r * 0.2], [x + r * 0.2, v + r], [x - r * 0.8, v + r * 0.7]), c, 0.18];
    const limb = (color, ...p) => [...p.slice(1).map((q, i) => [strip([...p[i], 0.17], [...q, 0.17]), color, 0.2]), ...p.map(([x, v]) => knob(x, v, 0.3, color))];
    const rib = (dy, w) => [strip([-w, y + dy + 0.22, 0.11], [-w * 0.3, y + dy, 0.12], [w * 0.75, y + dy - 0.02, 0.12], [w, y + dy + 0.18, 0.09]), MAIN, 0.14];
    return [
      ...limb(SHADE, [0.4, y + 0.3], [0.65 - step * 0.2, y * 0.48], [0.45 - step * 0.35, -0.35]), [shape([0.1 - step * 0.35, -0.35], [0.75 - step * 0.35, -0.4], [1.2 - step * 0.35, 0], [0.05 - step * 0.35, 0]), SHADE],
      ...limb(MAIN, [-0.4, y + 0.3], [-0.2 + step * 0.2, y * 0.48], [-0.45 + step * 0.35, -0.35]), [shape([-0.8 + step * 0.35, -0.35], [-0.15 + step * 0.35, -0.4], [0.3 + step * 0.35, 0], [-0.85 + step * 0.35, 0]), MAIN],
      [shape([-1.15, y - 1.6], [1, y - 1.7], [1, y - 0.6], [0.5, y + 0.1], [-0.55, y + 0.1], [-1.05, y - 0.6]), DARK],
      [shape([-0.5, y - 0.95], [0, y - 1.35], [0.55, y - 0.95], [0.35, y - 0.25], [-0.25, y - 0.25]), ACCENT, 0],
      rib(-1.2, 1), rib(-0.78, 0.92), rib(-0.36, 0.72),
      [shape([-0.75, y], [0.7, y], [0.6, y + 0.45], [0.25, y + 0.35], [0, y + 0.65], [-0.3, y + 0.35], [-0.65, y + 0.5]), MAIN],
      ...limb(SHADE, [1.15, y - 1.45], [1.75, y - 0.95], [hx, hy]),
      [shape([-0.55, y - 1.35], [-1.7, y - 1.05], [-1.95, y - 1.6], [-1.4, y - 2.15], [-0.55, y - 1.95]), MAIN], [shape([-1.55, y - 1.9], [-2.05, y - 2.85], [-1.05, y - 2.15]), MAIN], [shape([-0.95, y - 2.1], [-0.95, y - 2.95], [-0.45, y - 2.05]), MAIN],
      ...limb(MAIN, [-1.45, y - 1.2], [-1.75, y - 0.35], [-1.35, y + 0.35]), [shape([-1.65, y + 0.35], [-1.05, y + 0.3], [-0.85, y + 1], [-1.15, y + 0.75], [-1.3, y + 1.15], [-1.5, y + 0.75], [-1.8, y + 0.95]), MAIN],
      [shape([-0.3, y - 1.6], [-0.75, y - 2.75, 0.3, y - 2.8], [1.4, y - 2.8, 1.25, y - 1.85], [1.1, y - 1.65], [0.95, y - 1.15], [0.2, y - 1.15]), MAIN],
      [shape([0.02, y - 2], [0.45, y - 2.18], [0.52, y - 1.68], [0.12, y - 1.62]), DARK, 0], [shape([0.7, y - 2.18], [1.1, y - 2.05], [0.98, y - 1.7], [0.7, y - 1.72]), DARK, 0],
      [shape([0.16, y - 1.98], [0.44, y - 1.88], [0.24, y - 1.72]), ACCENT, 0], [shape([0.78, y - 2.02], [1.02, y - 1.92], [0.84, y - 1.78]), ACCENT, 0],
      ...[0.36, 0.6, 0.82].map((x) => [strip([x, y - 1.48, 0.035], [x, y - 1.2, 0.035]), DARK, 0]),
      [shape([-0.35, y - 2.4], [-1.1, y - 3, -0.75, y - 3.7], [-0.35, y - 3.05, 0.15, y - 2.7]), ACCENT], [shape([0.8, y - 2.6], [1.45, y - 3, 1.4, y - 3.65], [1.9, y - 2.7, 1.15, y - 2.25]), ACCENT],
      [shape(at(-0.8, -0.16), at(1.4, -0.2), at(1.65, -0.6), at(2.1, -0.4), at(2.05, 0), at(2.1, 0.45), at(1.65, 0.6), at(1.4, 0.2), at(-0.8, 0.16)), MAIN],
      knob(hx, hy, 0.32),
    ];
  },
  // The giant for hire: a walking hill. No neck, the head juts out of the chest; grass and a young tree grow on the back, a whole trunk for a club.
  titan({ step, lift, reach, raised }) {
    const y = -1.3 - lift * 0.4;
    const [hx, hy] = raised ? [1.9, y - 2.9] : [2.55 - Math.max(0, reach) * 0.4, y + 0.1 + Math.max(0, reach) * 0.2];
    const at = blade(hx, hy, raised ? -2.3 : -1.3 + Math.max(0, reach) * 1.35);
    const leg = (x, s, c) => [shape([x - 0.55, y - 0.1], [x + 0.55, y - 0.1], [x + s * 0.4 + 0.5, -0.5], [x + s * 0.4 + 0.95, 0], [x + s * 0.4 - 0.6, 0], [x + s * 0.4 - 0.5, -0.6]), c];
    return [
      leg(0.45, -step, SHADE), leg(-0.6, step, MAIN),
      [strip([-0.95, y - 2.2, 0.15], [-1.15, y - 3.2, 0.13]), DARK], [shape([-1.9, y - 2.85], [-2, y - 3.6, -1.2, y - 3.7], [-0.4, y - 3.8, -0.45, y - 3], [-1, y - 2.6, -1.9, y - 2.85]), ACCENT],
      [strip([0.9, y - 1.6, 0.4], [1.7, y - 1.05, 0.34], [hx, hy, 0.34]), SHADE],
      [shape([-1.5, y + 0.25], [-2.3, y - 1.1, -1.35, y - 2.1], [-0.2, y - 2.9, 1, y - 2.2], [1.75, y - 1.4, 1.25, y - 0.2], [0.6, y + 0.45, -0.3, y + 0.45], [-1, y + 0.45, -1.5, y + 0.25]), MAIN],
      [shape([-0.3, y + 0.4], [0.3, y - 0.3, 1.45, y - 0.85], [1.35, y - 0.3, 1.1, y], [0.6, y + 0.45, -0.3, y + 0.4]), SHADE, 0],
      [shape([-1.95, y - 0.75], [-2, y - 1.6, -1.3, y - 2.15], [-0.2, y - 2.95, 0.95, y - 2.25], [0.5, y - 1.8], [0.15, y - 2.15], [-0.3, y - 1.5], [-0.75, y - 1.85], [-1.15, y - 1.05], [-1.5, y - 1.4]), ACCENT, 0.7],
      [shape([0.45, y - 1.55], [0.55, y - 2.35, 1.3, y - 2.35], [2.1, y - 2.3, 2.15, y - 1.75], [2.45, y - 1.45], [2.15, y - 1.2], [2.2, y - 0.75, 1.5, y - 0.6], [0.55, y - 0.6, 0.45, y - 1.55]), MAIN],
      [shape([1.05, y - 2], [2.15, y - 1.85], [2.1, y - 1.5], [1.1, y - 1.62]), SHADE, 0], [shape([1.45, y - 1.72], [1.95, y - 1.66], [1.7, y - 1.42]), ACCENT, 0], // the brow, and an eye under it
      [strip([1.15, y - 0.98, 0.06], [2.05, y - 1.02, 0.06]), DARK, 0], [shape([1.35, y - 1], [1.5, y - 1.35], [1.68, y - 1]), DARK, 0],
      [shape(at(-0.9, -0.2), at(1.3, -0.26), at(2.4, -0.5), at(2.65, -0.1), at(2.5, 0.42), at(1.3, 0.28), at(-0.9, 0.2)), SHADE], [strip([...at(1.2, -0.3), 0.1], [...at(1.2, 0.3), 0.1]), ACCENT, 0], [shape(at(1.7, -0.36), at(2, -0.85), at(2.15, -0.42)), SHADE],
      [strip([hx - 0.15, hy - 0.25, 0.3], [hx + 0.15, hy + 0.22, 0.3]), SHADE],
      [strip([-0.95, y - 1.35, 0.46], [-1.15, y - 0.35, 0.38], [-0.6, y + 0.35, 0.4]), MAIN], [strip([-0.75, y + 0.62, 0.05], [-0.4, y + 0.6, 0.05]), DARK, 0],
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
      [shape([-0.4, y - 1.05], [-0.5, y - 1.95], [0.85, y - 1.95], [0.8, y - 1.25], [0.4, y - 0.95]), ACCENT],
      [shape([0.35, y - 1.72], [0.8, y - 1.66], [0.6, y - 1.42]), DARK, 0],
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
// A hunting dog: a deep chest, a thin waist, ears that fly, a collar with a tag. The great one has a spiked collar, armor on its back and jaws like a gate.
function hunting({ step, lift, reach }, great = false, fur = MAIN) {
  const y = -1.45 - lift;
  const j = Math.max(0, reach) * 0.7; // the lunge
  const s = step * 1.1;
  const gape = 0.14 - Math.min(0, reach) * 0.5;
  const w = great ? 1.25 : 1;
  const back = fur === MAIN ? SHADE : DARK;
  return [
    [great ? strip([-1.3, y - 0.3, 0.2], [-2.2, y - 0.2, 0.14], [-2.7, y + 0.35, 0.06]) : strip([-1.2, y - 0.35, 0.16], [-2, y - 0.95, 0.14], [-2.05, y - 1.75, 0.06]), fur],
    [leg(-0.9, y + 0.25, s * 0.8, 0.62 * w), back], [strip([0.75 + j, y, 0.24 * w], [0.75 + j - s * 0.45, y * 0.45, 0.16 * w], [0.85 + j - s, -0.08, 0.15 * w]), back],
    [shape([-1.45, y + 0.1], [-1.5, y - 0.6, -0.7, y - 0.62], [0, y - 0.55, 0.6 + j, y - 0.9 * w], [1.35 + j, y - 0.7, 1.2 + j, y + 0.1], [0.9 + j, y + 0.62 * w, 0.45 + j, y + 0.5], [-0.2, y + 0.02, -0.8, y + 0.25], [-1.3, y + 0.4, -1.45, y + 0.1]), fur],
    ...(great ? [[shape([-1.1, y - 0.6], [-0.9, y - 1.2], [-0.5, y - 0.75], [-0.15, y - 1.35], [0.2, y - 0.8], [0.5, y - 1.45], [0.85, y - 0.8], [0.5, y - 0.3, -0.3, y - 0.2], [-1, y - 0.2, -1.1, y - 0.6]), SHADE]] : [[shape([0.5 + j, y + 0.45], [0.7 + j, y - 0.1, 1.2 + j, y - 0.2], [1.2 + j, y + 0.35, 0.8 + j, y + 0.55]), ACCENT, 0]]),
    [leg(-1.1, y + 0.25, -s * 0.8, 0.7 * w), fur], [strip([0.5 + j, y, 0.27 * w], [0.5 + j + s * 0.45, y * 0.45, 0.17 * w], [0.6 + j + s, -0.08, 0.16 * w]), fur],
    [great ? shape([1.3 + j, y - 0.9], [2.65 + j, y - 0.6 + gape * 2.4], [2.6 + j, y - 0.05 + gape * 2.4], [1.7 + j, y + 0.1 + gape], [1.2 + j, y - 0.3]) : shape([1.55 + j, y - 0.95], [2.65 + j, y - 0.75 + gape * 2.4], [2.5 + j, y - 0.45 + gape * 2.4], [1.5 + j, y - 0.45]), great ? SHADE : fur],
    [great ? shape([0.7 + j, y - 0.35], [0.6 + j, y - 1.6, 1.4 + j, y - 1.75], [2 + j, y - 1.65], [2.15 + j, y - 1.4], [2.75 + j, y - 1.42, 2.8 + j, y - 1.1], [2.8 + j, y - 0.62], [1.9 + j, y - 0.55], [1.4 + j, y - 0.25, 0.7 + j, y - 0.35]) : shape([0.75 + j, y - 0.45], [0.7 + j, y - 1.5, 1.35 + j, y - 1.65], [1.95 + j, y - 1.6, 2.1 + j, y - 1.25], [2.9 + j, y - 1.1], [2.9 + j, y - 0.72], [1.9 + j, y - 0.62], [1.4 + j, y - 0.35, 0.75 + j, y - 0.45]), fur],
    ...(great ? [[shape([1.85 + j, y - 0.6], [1.98 + j, y - 0.28], [2.12 + j, y - 0.6]), ACCENT, 0.3], [shape([2.35 + j, y - 0.62], [2.52 + j, y - 0.12], [2.7 + j, y - 0.64]), ACCENT, 0.3]] : [[shape([2 + j, y - 0.66], [2.85 + j, y - 0.76], [2.85 + j, y - 1], [2.2 + j, y - 0.98]), ACCENT, 0]]),
    great ? [shape([0.75 + j, y - 1.3], [0.2 + j, y - 2.35], [0.95 + j, y - 2.05], [1.35 + j, y - 1.55], [1.1 + j, y - 1.15]), back] : [shape([1.05 + j, y - 1.5], [0.35 + j, y - 1.75 - lift, 0.15 + j, y - 1.05 - lift], [0.6 + j, y - 0.85, 1.05 + j, y - 1.05]), back],
    [strip([0.62 + j, y - 0.95, 0.17], [1.15 + j, y - 0.25, 0.17]), great ? ACCENT : DARK, 0.3], ...(great ? [[shape([0.5 + j, y - 0.7], [0.1 + j, y - 0.35], [0.75 + j, y - 0.45]), ACCENT, 0.3], [shape([0.8 + j, y - 0.4], [0.5 + j, y + 0.1], [1.05 + j, y - 0.15]), ACCENT, 0.3]] : []),
    great ? [shape([1.5 + j, y - 1.42], [1.98 + j, y - 1.2], [1.6 + j, y - 1.12]), ACCENT, 0] : [ellipse(1.6 + j, y - 1.2, 0.12, 0.15), DARK, 0], [ellipse((great ? 2.72 : 2.85) + j, y - (great ? 1.18 : 1.02), 0.15), DARK, 0],
  ];
}
// All skull and ribs, with a light in the eyes and a bone to hit with. The plagued carry a swollen belly of gas.
function skeleton({ step, lift, reach, raised }, plagued) {
  const y = -1.25 - lift * 0.6;
  const [hx, hy] = raised ? [0.9, y - 2.5] : [0.95 + Math.max(0, reach) * 0.6, y - 0.55];
  const at = blade(hx, hy, raised ? -2.5 : -1.3 + Math.max(0, reach) * 1.2);
  const flap = step * 0.25;
  return [
    plagued ? [shape([-0.2, y - 0.1], [-1.9, y - 0.1, -1.7, y - 1.2], [-1.4, y - 2, -0.4, y - 1.5]), ACCENT] // a hump, full to bursting
      : [shape([-0.1, y - 1.4], [-1.3, y - 1.3], [-2.2, y - 0.6 + flap], [-1.6, y - 0.5], [-1.9, y + 0.4 + flap], [-1, y - 0.1], [-0.3, y - 0.4]), ACCENT], // what is left of a cloak
    [strip([0.15, y, 0.15], [0.3 - step * 0.35, y * 0.5, 0.13], [0.1 - step * 0.65, -0.08, 0.13], [0.45 - step * 0.65, -0.05, 0.1]), SHADE],
    [strip([-0.15, y, 0.16], [0.02 + step * 0.35, y * 0.5, 0.14], [-0.2 + step * 0.65, -0.08, 0.14], [0.2 + step * 0.65, -0.05, 0.1]), MAIN],
    [shape([-0.6, y - 1.05], [0.5, y - 1.15], [0.55, y - 0.35], [0.25, y + 0.1], [-0.35, y + 0.1], [-0.6, y - 0.4]), DARK],
    ...(plagued ? [[shape([-0.45, y - 0.75], [0.35, y - 0.85], [0.95, y - 0.25], [0.6, y + 0.3], [-0.35, y + 0.3], [-0.85, y - 0.2]), ACCENT, 0.2]] : [[-0.85, 0.55], [-0.48, 0.48]].map(([dy, w]) => [strip([-w, y + dy + 0.08, 0.1], [w, y + dy - 0.04, 0.1]), MAIN, 0])),
    [strip([-0.45, y + 0.02, 0.15], [0.4, y + 0.02, 0.15]), MAIN, 0.16],
    [shape([-0.65, y - 1.4], [-1.15, y - 2.75, 0.1, y - 2.8], [1.15, y - 2.8, 1, y - 1.75], [0.85, y - 1.6], [0.8, y - 1.05], [0.05, y - 1.05], [-0.1, y - 1.35]), MAIN],
    [shape([-0.1, y - 1.95], [0.32, y - 2.1], [0.4, y - 1.65], [0.02, y - 1.6]), DARK, 0], [shape([0.58, y - 2.08], [0.9, y - 1.95], [0.8, y - 1.65], [0.56, y - 1.68]), DARK, 0],
    [shape([0.03, y - 1.95], [0.32, y - 1.85], [0.12, y - 1.68]), ACCENT, 0], [shape([0.62, y - 1.96], [0.84, y - 1.86], [0.68, y - 1.72]), ACCENT, 0],
    ...(plagued ? [[shape([-0.75, y - 1.9], [-1.05, y - 2.45], [-0.6, y - 2.8], [-0.2, y - 2.6], [-0.35, y - 2.1]), ACCENT, 0.18], [shape([0.2, y - 2.65], [0.25, y - 3], [0.6, y - 3], [0.65, y - 2.6]), ACCENT, 0.18]] // boils
      : [[shape([-0.95, y - 1.95], [-1.05, y - 2.7, -0.3, y - 3], [0, y - 3.7], [0.35, y - 3.05], [1.2, y - 2.8, 1.25, y - 2.15], [0.5, y - 2.3], [0.42, y - 1.7], [0.3, y - 2.3]), SHADE]]), // the helmet he was buried in
    ...[0.22, 0.46, 0.66].map((x) => [strip([x, y - 1.36, 0.04], [x, y - 1.1, 0.04]), DARK, 0]),
    [shape(at(-0.35, -0.11), at(1.1, -0.12), at(1.25, -0.36), at(1.6, -0.2), at(1.55, 0), at(1.6, 0.24), at(1.25, 0.36), at(1.1, 0.12), at(-0.35, 0.11)), MAIN, 0.2],
    [strip([-0.4, y - 0.95, 0.14], [0.1, y - 0.4, 0.12], [hx, hy, 0.15]), MAIN],
  ];
}

const sword = [strip([-2.2, -0.15, 0.11], [0.3, -0.2, 0.15]), ACCENT];
const helmet = [[shape([0.8, 0], [0.7, -1.1, 1.5, -1.15], [2.3, -1, 2.3, 0]), ACCENT], [strip([1.35, -0.55, 0.12], [2.1, -0.4, 0.12]), DARK, 0]];
const face = [[shape([0.8, 0], [0.7, -1, 1.4, -1], [2.1, -0.9, 2.1, 0]), ACCENT], [strip([1.45, -0.55, 0.06], [1.85, -0.5, 0.06]), DARK, 0]];
const hood = (color, tip) => [shape([0.6, 0], [0.4, -1.3, 1.3, -1.25], [2, -1.2, ...tip], [2, -0.9], [1.35, -0.85], [1.1, 0]), color];
const plume = [shape([1.1, -1], [0.6, -1.7, -0.2, -1.4], [0.5, -1.1], [0.2, -0.7], [1, -0.7]), MAIN];
const dead = {
  footman: fallenMan([sword], [plume, ...helmet]), knight: fallenMan([[strip([-3.4, -0.1, 0.08], [1.2, -0.2, 0.12]), ACCENT]], [plume, ...helmet]),
  shield: fallenMan([[shape([-3, 0], [-2.8, -0.55], [-1, -0.75], [-0.8, 0]), MAIN], [strip([-2.4, -0.3, 0.1], [-1.4, -0.35, 0.1]), ACCENT, 0]], [[shape([0.7, -0.9], [0.9, -1.9, 1.9, -1.7], [2.7, -1.3, 2.6, -0.4], [2, -1]), ACCENT], [shape([0.8, 0], [0.7, -1.1, 1.5, -1.15], [2.3, -1, 2.3, 0]), MAIN], [strip([1.5, -0.5, 0.12], [2.2, -0.4, 0.12]), DARK, 0]]),
  hunter: fallenMan([sword], [...face, [strip([2, -1, 0.12], [3.5, -0.12, 0.12]), SHADE], [shape([2.3, -0.95], [2.9, -1.4], [3.5, -0.9], [3.2, -0.35]), MAIN]]), // the hat has rolled off
  crossbow: fallenMan([[strip([-2.4, -0.2, 0.14], [-0.8, -0.25, 0.14]), SHADE], [strip([-2, -0.9, 0.1], [-2.5, -0.2, 0.12], [-1.9, 0.05, 0.1]), ACCENT]], [...face, [strip([2.2, -0.12, 0.13], [3.9, -0.12, 0.13]), MAIN], [shape([2.5, -0.2], [2.5, -0.95, 3.05, -0.95], [3.6, -0.95, 3.6, -0.2]), ACCENT]]),
  ranger: fallenMan([[strip([-2.6, -0.1, 0.1], [-1.6, -0.75, 0.12], [-0.6, -0.2, 0.1]), SHADE]], [...face, hood(MAIN, [2.9, -1.7])]),
  beastman: fallenMan([[strip([-2.4, -0.15, 0.12], [-0.4, -0.2, 0.12]), SHADE], [shape([-2.7, 0], [-2.8, -0.8], [-2, -0.7], [-2, 0]), ACCENT]], [...face, hood(MAIN, [2.3, -1.8])]),
  slayer: fallenMan([[strip([-3.4, -0.1, 0.1], [0.4, -0.2, 0.1]), SHADE], [shape([-3.4, -0.1], [-3.9, -1.3, -2.3, -1.6], [-3.1, -1.1, -3, -0.2]), ACCENT]], [[shape([0.4, -0.2], [0.5, -0.9], [1.6, -0.7], [1.5, 0]), ACCENT], ...face, hood(MAIN, [2.8, -1.4])]),
  brawler: fallenMan([[shape([-2.9, 0], [-2.9, -0.4], [-1.5, -0.4], [-1.5, 0]), MAIN], [strip([-2.7, -0.4, 0.1], [-3, -1.2, 0.1]), SHADE], [strip([-1.8, -0.4, 0.1], [-1.5, -1.2, 0.1]), SHADE]], [...face, [shape([1.6, -0.95], [2.1, -1.6, 2.7, -1.1], [2.9, -0.6], [2, -0.8]), SHADE]]),
  drunkard: fallenMan([[shape([-3.3, 0], [-3.6, -0.7, -3.2, -1.35], [-2, -1.35], [-1.6, -0.7, -1.9, 0]), SHADE], [strip([-2.95, -1.2, 0.08], [-3, -0.1, 0.08]), ACCENT, 0], [strip([-2.2, -1.2, 0.08], [-2.2, -0.1, 0.08]), ACCENT, 0]], [...face, [shape([0.7, 0], [0.6, -0.9], [1.3, -0.6], [1.6, 0]), SHADE]], 1.5), // a belly like a hill
  maiden: fallenMan([sword, [ellipse(-2, -0.5, 0.75, 0.5), MAIN], [ellipse(-2, -0.5, 0.3, 0.2), ACCENT, 0]], [[shape([1, -0.9], [0.5, -1.9], [1.5, -1.5], [1.8, -2], [1.9, -1]), ACCENT], [shape([0.8, 0], [0.7, -1.1, 1.5, -1.15], [2.3, -1, 2.3, 0]), MAIN], [strip([1.5, -0.5, 0.12], [2.2, -0.4, 0.12]), DARK, 0]]),
  ghost: () => [[shape([-1.6, 0], [-1.2, -0.7], [-0.4, -0.4], [0.2, -1], [0.8, -0.5], [1.7, 0]), MAIN], [strip([-0.9, -0.15, 0.08], [1, -0.2, 0.08]), ACCENT, 0]],
  dog: () => downed(), warhound: () => downed(true), piglet: () => [ // on its back, all fours up
    ...[-0.9, -0.45, 0.35, 0.8].map((x, i) => [strip([x, -0.9, 0.24], [x + (i % 2 ? 0.16 : -0.1), -1.75, 0.2]), i % 2 ? MAIN : SHADE]),
    [strip([-1.4, -0.5, 0.1], [-1.9, -0.8, 0.09], [-1.8, -0.35, 0.08]), SHADE],
    [shape([-1.5, 0], [-1.8, -1.1, -0.3, -1.15], [1, -1.2, 1.3, -0.5], [1.3, 0]), MAIN], [shape([1, 0], [0.8, -1.1, 1.7, -1.05], [2.5, -0.9, 2.4, 0]), MAIN],
    [shape([1.2, -0.1], [0.7, 0.05], [1, -0.7]), SHADE], [ellipse(2.4, -0.45, 0.24, 0.36), ACCENT], [strip([1.7, -0.6, 0.06], [2, -0.5, 0.06]), DARK, 0],
  ],
  bones: () => bonePile(), plagued: () => bonePile(), giant: () => bonePile(true), titan: () => [[shape([-2.6, 0], [-2.6, -1.2, -1.2, -1.5], [0.2, -1.9, 1.2, -1.2], [2.6, -1.1, 2.7, 0]), MAIN], [shape([-2.3, -0.9], [-1.4, -1.6, -0.2, -1.65], [0.6, -1.7, 1.1, -1.25], [0.3, -0.9], [-0.4, -1.2], [-1, -0.7], [-1.6, -1]), ACCENT, 0.4], [shape([1.4, 0], [1.4, -0.9, 2.2, -0.9], [3.2, -0.8, 3.1, 0]), MAIN], [strip([1.9, -0.45, 0.06], [2.5, -0.4, 0.06]), DARK, 0]],
};
function downed(armed) { // on its side, legs and tail stretched out
  return [
    [strip([-1.3, -0.5, 0.16], [-2.1, -0.75, 0.12], [-2.8, -0.45, 0.08]), SHADE], [strip([-0.7, -0.5, 0.22], [-1.1, -1.15, 0.15], [-1.7, -1.25, 0.12]), SHADE], [strip([0.6, -0.6, 0.2], [1.1, -1.25, 0.14], [1.7, -1.2, 0.11]), SHADE],
    [shape([-1.6, 0], [-1.8, -0.9, -0.9, -0.85], [-0.1, -0.6, 0.6, -0.9], [1.3, -0.8, 1.3, 0]), MAIN], [strip([-0.9, -0.12, 0.2], [-2.1, -0.12, 0.15]), MAIN], [strip([0.8, -0.12, 0.18], [1.5, 0.02, 0.13]), MAIN],
    ...(armed ? [[shape([1, -0.7], [0.9, -1.3], [1.4, -1], [1.7, -1.4], [1.8, -0.8]), ACCENT]] : []),
    [shape([1.1, -0.1], [1, -0.95, 1.7, -0.95], [2.1, -0.85, 2.2, -0.55], [3, -0.45], [3.1, -0.1], [2.1, 0]), MAIN], [shape([1.2, -0.8], [0.7, -0.6, 0.8, 0], [1.3, 0, 1.5, -0.6]), SHADE],
    [ellipse(3, -0.35, 0.15), DARK, 0], [strip([1.8, -0.62, 0.06], [2.05, -0.5, 0.06]), DARK, 0], [shape([2.5, -0.1], [2.7, 0.2, 2.9, -0.05]), ACCENT, 0.2],
  ];
}
// A soldier on his back; what he carried lies to the left, what he wore on his head to the right.
function fallenMan(arms, head, belly = 1) {
  return () => [
    ...arms,
    [shape([-1.9, 0], [-2, -0.6, -1.5, -0.6], [-0.8, -0.5], [-0.6, 0]), SHADE],
    [shape([-1, 0], [-0.9, -0.9 * belly, 0, -belly], [0.9, -0.9 * belly, 1, 0]), MAIN], [strip([-0.7, -0.4, 0.13], [0.8, -0.45, 0.13]), SHADE, 0],
    ...head,
  ];
}
function bonePile(horned) {
  return [
    ...(horned ? [[fang(0.05, -1.2, 0.35, 1.3, -0.5), ACCENT], [fang(1.3, -1.15, 0.35, 1.2, 0.6), ACCENT]] : []),
    [strip([-1.9, -0.2, 0.2], [-0.2, -0.75, 0.2]), SHADE], [strip([-1.5, -0.75, 0.2], [0.2, -0.15, 0.2]), MAIN], [strip([-0.9, -0.15, 0.2], [2, -0.2, 0.2]), SHADE],
    [shape([-0.2, -0.35], [-0.4, -1.5, 0.6, -1.55], [1.7, -1.5, 1.6, -0.6], [1.3, -0.1], [0.4, -0.05]), MAIN],
    [ellipse(0.45, -0.8, 0.24, 0.3), DARK, 0], [ellipse(1.15, -0.78, 0.22, 0.28), DARK, 0],
  ];
}
return { body, dead };
};
