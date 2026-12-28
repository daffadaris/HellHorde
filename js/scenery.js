// Trees, rocks and fire, for the battle maps (art/) and the big map.
import { hash, lighter, ellipse, shape, ink, cel, line, shadow } from './paint.js';

export function flame(g, x, y, k = 1) {
  ink(g, shape([x - 1.7 * k, y], [x - 2.6 * k, y - 2.4 * k, x - 0.9 * k, y - 3.6 * k], [x - 0.6 * k, y - 2.8 * k], [x + 0.2 * k, y - 5.8 * k], [x + 0.8 * k, y - 3.4 * k], [x + 2.8 * k, y - 2.2 * k, x + 1.7 * k, y]), '#ff7a1e', 0.4, '#8a2410');
  g.fillStyle = '#ffe27a';
  g.fill(shape([x - 0.9 * k, y], [x - 1.2 * k, y - 1.6 * k, x + 0.1 * k, y - 3.2 * k], [x + 1.4 * k, y - 1.6 * k, x + 0.9 * k, y]));
}

// A ball of leaves on a short trunk.
export function tree(g, x, y, r, leaves) {
  const green = leaves ?? ['#62a516', '#58991a', '#6fb01c'][Math.floor(hash(x * 3, y * 3) * 3)];
  const [dark, shade] = leaves ? ['#5a2c0c', '#a85a14'] : ['#24480a', '#35690c'];
  shadow(g, x + r * 0.35, y + 0.3, r * 1.05, r * 0.42);
  cel(g, shape([x - r * 0.24, y - r], [x - r * 0.4, y + 0.4], [x + r * 0.4, y + 0.4], [x + r * 0.24, y - r]), '#7a5030', r * 0.16, 0.4, '#2c1a10');
  const cy = y - r * 1.35;
  ink(g, ellipse(x, cy, r, r * 0.88), shade, 0.7, dark);
  g.save();
  g.clip(ellipse(x, cy, r, r * 0.88));
  g.fillStyle = green;
  g.fill(ellipse(x - r * 0.1, cy - r * 0.14, r * 0.95, r * 0.8));
  g.fillStyle = lighter(green, 0.34);
  g.fill(ellipse(x - r * 0.22, cy - r * 0.36, r * 0.68, r * 0.46));
  g.fillStyle = green;
  g.fill(ellipse(x - r * 0.12, cy - r * 0.16, r * 0.7, r * 0.45));
  g.fillStyle = shade;
  for (let k = 0; k < 4; k++) g.fill(ellipse(x + (hash(k, x) - 0.5) * r * 1.2, cy + (hash(y, k) - 0.4) * r * 0.8, r * 0.1, r * 0.07));
  g.restore();
}
export function bush(g, x, y, leaves = '#62a516') {
  shadow(g, x + 0.6, y + 0.4, 3.2, 1.2);
  for (const [dx, dy, r] of [[-1.5, -1, 1.5], [1.6, -0.9, 1.4], [0, -1.7, 1.8]]) cel(g, ellipse(x + dx, y + dy, r, r * 0.9), leaves, 0.6, 0.4, leaves === '#62a516' ? '#24480a' : '#5a2c0c');
}
export function tuft(g, x, y) {
  const k = 0.8 + hash(x, y) * 0.6;
  g.fillStyle = hash(y, x) > 0.5 ? '#c3da44' : '#5f7f14';
  g.fill(shape([x - 1.6 * k, y - 1.3 * k], [x - 0.6 * k, y - 0.7 * k], [x, y - 2 * k], [x + 0.6 * k, y - 0.7 * k], [x + 1.6 * k, y - 1.2 * k], [x + 0.7 * k, y], [x - 0.7 * k, y]));
}

export function deadTree(g, x, y) {
  shadow(g, x + 1.4, y + 0.2, 4, 1.4);
  const limbs = (width, color) => {
    let n = Math.round(x * 31 + y * 17);
    const grow = (px, py, a, len, w) => {
      if (len < 1.3) return;
      const [ex, ey] = [px + Math.cos(a) * len, py + Math.sin(a) * len];
      line(g, [[px, py], [ex, ey]], w + width, color);
      grow(ex, ey, a - 0.4 - hash(n++, 1) * 0.5, len * 0.7, w * 0.6);
      grow(ex, ey, a + 0.35 + hash(n++, 2) * 0.5, len * 0.64, w * 0.56);
    };
    grow(x, y, -1.57 + (hash(x, y) - 0.5) * 0.3, 4.6, 1.7);
  };
  limbs(0.9, '#1d151b');
  limbs(0, '#7a6a70');
}
// A needle of black rock, its left side in the light, fire at some of the feet.
export function spire(g, x, y, h) {
  const w = 2.4 + h * 0.2;
  const j = (k) => hash(k, Math.round(x * 5 + y));
  shadow(g, x + w * 0.4, y + 0.4, w * 1.4, w * 0.5);
  const tip = [x + (j(1) - 0.5) * w * 0.5, y - h];
  ink(g, shape([x - w, y], [x - w * 0.62, y - h * (0.3 + j(2) * 0.12)], [x - w * 0.36, y - h * 0.4], tip, [x + w * 0.4, y - h * (0.4 + j(3) * 0.14)], [x + w * 0.66, y - h * 0.3], [x + w, y], [x + w * 0.3, y + w * 0.3], [x - w * 0.4, y + w * 0.32]), '#352c37', 0.55, '#1a1219');
  g.fillStyle = '#6f6370';
  g.fill(shape([x - w * 0.95, y - 0.2], [x - w * 0.6, y - h * 0.3], [x - w * 0.34, y - h * 0.4], tip, [x - w * 0.1, y - h * 0.5], [x - w * 0.34, y - h * 0.2], [x - w * 0.5, y]));
  g.fillStyle = '#4d424e';
  g.fill(shape([x - w * 0.5, y], [x - w * 0.34, y - h * 0.2], [x - w * 0.1, y - h * 0.5], tip, [x + w * 0.1, y - h * 0.4], [x - w * 0.02, y]));
  if (j(4) > 0.72) line(g, [[x + w * 0.4, y - 0.4], [x + w * 0.2, y - h * 0.16], [x + w * 0.42, y - h * 0.3]], 0.6, '#ff8b2b');
}

// ---------- the trees of single countries ----------

// Leaves in lobes: [x, y, size, flatness], all in crown sizes `r`. Colors: outline, shade, main, light.
function crown(g, x, y, r, lobes, [rim, shade, main, light]) {
  for (const [dx, dy, k, flat = 0.86] of lobes) ink(g, ellipse(x + dx * r, y + dy * r, k * r, k * r * flat), shade, 0.7, rim);
  g.fillStyle = main;
  for (const [dx, dy, k, flat = 0.86] of lobes) g.fill(ellipse(x + dx * r - r * 0.08, y + dy * r - r * 0.1, k * r * 0.86, k * r * flat * 0.79));
  g.fillStyle = light;
  for (const [dx, dy, k, flat = 0.86] of lobes) g.fill(ellipse(x + dx * r - r * 0.18, y + dy * r - r * 0.24 * flat, k * r * 0.4, k * r * flat * 0.3));
}
const trunk = (g, pts, r, color) => { line(g, pts, r * 0.36); line(g, pts, r * 0.18, color); };

export function cypress(g, x, y, h) {
  const w = h * 0.17;
  shadow(g, x + w * 0.8, y + 0.3, w * 1.5, w * 0.6);
  line(g, [[x, y + 0.4], [x, y - 2]], 1.8);
  ink(g, shape([x - w * 0.6, y - 1.2], [x - w * 1.5, y - h * 0.38, x - w * 0.5, y - h * 0.72], [x + (hash(x, y) - 0.5) * 1.4, y - h], [x + w * 0.7, y - h * 0.7], [x + w * 1.4, y - h * 0.36, x + w * 0.6, y - 1.2]), '#33532a', 0.6, '#1c2b16');
  g.fillStyle = '#557a3a'; g.fill(shape([x - w * 0.5, y - 2.2], [x - w * 1.15, y - h * 0.38, x - w * 0.4, y - h * 0.7], [x, y - h * 0.92], [x, y - h * 0.5, x - w * 0.5, y - 2.2]));
}
export function olive(g, x, y, r) {
  shadow(g, x + r * 0.35, y + 0.3, r * 1.15, r * 0.42);
  for (const s of [-1, 1]) trunk(g, [[x, y], [x + s * r * 0.3, y - r * 0.6], [x + s * r * 0.55, y - r * 1.2]], r, '#a08a6a');
  crown(g, x, y, r, [[-0.62, -1.3, 0.62], [0.66, -1.24, 0.58], [0.04, -1.72, 0.72]], ['#39452a', '#74875a', '#a4b688', '#c6d3a8']);
}
const OAKS = { green: ['#24480a', '#3f7410', '#6aa81c', '#a5cf42'], gold: ['#5a2c0c', '#b0641a', '#e09a24', '#f7c94c'], red: ['#4f1a10', '#8f3018', '#cc5226', '#ee8440'], dark: ['#152c20', '#28523a', '#3f7a4c', '#6ba468'] };
export function oak(g, x, y, r, color = 'green') { // broad, on a forked trunk
  shadow(g, x + r * 0.4, y + 0.3, r * 1.35, r * 0.48);
  for (const s of [-0.5, 0.45]) trunk(g, [[x, y + 0.4], [x, y - r * 0.5], [x + s * r, y - r * 1.1]], r * 1.2, '#7a5030');
  crown(g, x, y, r, [[-0.78, -1.12, 0.6], [0.8, -1.06, 0.56], [-0.3, -1.66, 0.68], [0.42, -1.58, 0.62], [0, -1.1, 0.62]], OAKS[color]);
}
export function poplar(g, x, y, h, color = 'green') { // a tall flame of leaves; in gold it is a birch
  const [rim, shade, main, light] = OAKS[color];
  const w = h * 0.2;
  shadow(g, x + w * 0.7, y + 0.3, w * 1.4, w * 0.55);
  line(g, [[x, y + 0.4], [x, y - h * 0.4]], 2.2);
  line(g, [[x, y + 0.2], [x, y - h * 0.4]], 1.1, color === 'gold' ? '#f3ead6' : '#7a5030');
  const leaf = (k, dx, dy) => shape([x + dx - w * 0.5 * k, y - h * 0.2 + dy], [x + dx - w * 1.7 * k, y - h * 0.5, x + dx, y - h * (0.1 + 0.9 * k)], [x + dx + w * 1.7 * k, y - h * 0.5, x + dx + w * 0.5 * k, y - h * 0.2 + dy], [x + dx, y - h * 0.12 + dy, x + dx - w * 0.5 * k, y - h * 0.2 + dy]);
  ink(g, leaf(1, 0, 0), shade, 0.7, rim);
  g.fillStyle = main; g.fill(leaf(0.84, -w * 0.16, -1));
  g.fillStyle = light; g.fill(shape([x - w * 0.62, y - h * 0.42], [x - w * 0.8, y - h * 0.62, x - w * 0.12, y - h * 0.82], [x - w * 0.1, y - h * 0.58, x - w * 0.62, y - h * 0.42]));
}
export function willow(g, x, y, r) { // hangs down to the water
  shadow(g, x + r * 0.3, y + 0.3, r * 1.3, r * 0.45);
  trunk(g, [[x, y + 0.4], [x + r * 0.1, y - r]], r * 1.3, '#7d6844');
  crown(g, x, y, r, [[-0.6, -1.3, 0.58], [0.62, -1.26, 0.56], [0, -1.62, 0.72]], ['#2c4a22', '#5d8a3a', '#8bb556', '#bcd97e']);
  for (let i = 0; i < 7; i++) {
    const u = x + (i / 6 - 0.5) * r * 2.3;
    const [top, foot] = [y - r * (1.35 - Math.abs(i - 3) * 0.1), y - r * (0.12 + hash(i, x) * 0.3)];
    ink(g, shape([u - r * 0.17, top], [u - r * 0.24, foot - r * 0.3, u, foot], [u + r * 0.2, foot - r * 0.3, u + r * 0.17, top]), i % 2 ? '#8bb556' : '#6f9c46', 0.4, '#2c4a22');
  }
}
export function acacia(g, x, y, r) { // a flat roof over bare ground
  shadow(g, x + r * 0.3, y + 0.4, r * 1.7, r * 0.5);
  for (const s of [-1, 1]) trunk(g, [[x, y + 0.4], [x + s * r * 0.12, y - r * 0.7], [x + s * r * 0.85, y - r * 1.55]], r * 0.95, '#8a6440');
  crown(g, x, y, r, [[-0.85, -1.62, 0.82, 0.38], [0.95, -1.7, 0.78, 0.38], [0.1, -1.95, 1.05, 0.34]], ['#3d3a12', '#7d7a2c', '#aaa53c', '#d3cc66']);
}
export function cactus(g, x, y, h) {
  shadow(g, x + 1, y + 0.3, h * 0.3, h * 0.1);
  for (const [wide, color] of [[h * 0.26, '#22391c'], [h * 0.16, '#5b8a3e']]) {
    line(g, [[x, y], [x, y - h]], wide, color);
    line(g, [[x, y - h * 0.34], [x - h * 0.3, y - h * 0.38], [x - h * 0.3, y - h * 0.72]], wide * 0.8, color);
    line(g, [[x, y - h * 0.48], [x + h * 0.28, y - h * 0.52], [x + h * 0.28, y - h * 0.86]], wide * 0.8, color);
  }
  line(g, [[x - h * 0.03, y - h * 0.1], [x - h * 0.03, y - h * 0.92]], h * 0.05, '#93bb5c');
}
export function reeds(g, x, y) {
  for (let i = 0; i < 6; i++) {
    const [u, h] = [x + (i - 2.5) * 1.5, 5 + hash(i, x) * 5];
    const lean = (hash(x, i) - 0.4) * 3;
    line(g, [[u, y], [u + lean * 0.4, y - h * 0.6], [u + lean, y - h]], 1.1, i % 2 ? '#3f6a2c' : '#6d9a3c');
    if (i % 3 === 1) line(g, [[u + lean * 0.8, y - h * 0.8], [u + lean, y - h]], 1.9, '#7a4a26');
  }
}
