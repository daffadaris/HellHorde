// Brushes shared by the map painter (art/) and the sprites. Everything is drawn in game units.
//
// The look: a storybook seen from above at a slant. Rules that hold for everything:
// - A dark brown line around every shape, thicker on the outside than between parts.
// - Three flat tones per color, light from the top left. No gradients, no noise.
// - Things stand upright. A circle on the ground is a flat ellipse (FLAT), and what is lower on the map stands in front.
import { MAP, FIELD } from './data.js';

export const AREA = { ...MAP.painted, y0: -110, y1: FIELD.h + 110 }; // the painted map is wider than the field, for tall and wide screens
export const INK = '#2b1a14';
export const FLAT = 0.45; // height of a circle that lies on the ground, seen at a slant

export function hash(x, y) {
  let h = Math.imul(Math.round(x), 374761393) + Math.imul(Math.round(y), 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
let seed = 11;
export const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;

export function noise(x, y) {
  const [ix, iy] = [Math.floor(x), Math.floor(y)];
  const u = (x - ix) ** 2 * (3 - 2 * (x - ix));
  const v = (y - iy) ** 2 * (3 - 2 * (y - iy));
  const top = hash(ix, iy) * (1 - u) + hash(ix + 1, iy) * u;
  return top + (hash(ix, iy + 1) * (1 - u) + hash(ix + 1, iy + 1) * u - top) * v;
}
export const fbm = (x, y, size) => 0.5 * noise(x / size, y / size) + 0.27 * noise((x / size) * 2.1 + 7, (y / size) * 2.1) + 0.15 * noise((x / size) * 4.3, (y / size) * 4.3 + 5) + 0.08 * noise((x / size) * 9, (y / size) * 9);
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hex = (c) => `#${c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;
export const darker = (color, k = 0.38) => hex(mix(rgb(color), [44, 20, 40], k));
export const lighter = (color, k = 0.42) => hex(mix(rgb(color), [255, 250, 215], k));

// ---------- shapes ----------

export const ellipse = (x, y, rx, ry = rx) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, 0, 0, 7); return p; };
export const shape = (...pts) => { // closed; [x, y] is a corner, [cx, cy, x, y] a curve
  const p = new Path2D();
  pts.forEach((q, i) => (i ? (q.length === 4 ? p.quadraticCurveTo(...q) : p.lineTo(...q)) : p.moveTo(...q)));
  p.closePath();
  return p;
};
/** Turns a closed polygon of hex edges into a rugged, hand-drawn coastline: erases the hex grid, then adds crisp coastal crags. */
export function smooth(pts, { passes = 4, step = 4.5, crag = 4.5, scale = 28, map } = {}) {
  let p = pts.map((q) => [...q]);
  const taubin = (arr, k) => arr.map(([x, y], i) => {
    const [ax, ay] = arr[(i - 1 + arr.length) % arr.length];
    const [bx, by] = arr[(i + 1) % arr.length];
    return [x + k * ((ax + bx) / 2 - x), y + k * ((ay + by) / 2 - y)];
  });
  for (let i = 0; i < passes; i++) p = taubin(taubin(p, 0.5), -0.56);
  // Resample to fine spacing so coastal crags and coves stay crisp instead of blobby.
  const fine = [];
  for (let i = 0; i < p.length; i++) {
    const [ax, ay] = p[i];
    const [bx, by] = p[(i + 1) % p.length];
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / step));
    for (let j = 0; j < n; j++) fine.push([ax + ((bx - ax) * j) / n, ay + ((by - ay) * j) / n]);
  }
  if (crag) {
    const rough = (x, y) => (noise(x / scale, y / scale) - 0.5) * 0.58 + (noise((x / scale) * 2.3 + 19, (y / scale) * 2.3 + 7) - 0.5) * 0.3 + (noise((x / scale) * 4.8 + 41, (y / scale) * 4.8 + 31) - 0.5) * 0.14;
    p = fine.map(([x, y]) => [x + rough(x + 137, y + 293) * crag * 2, y + rough(x + 619, y + 431) * crag * 2]);
  } else {
    p = fine;
  }
  if (map) p = p.map(map);
  return shape(...p);
}
export const rect = (x, y, w, h, r = 0) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };

/** Points on a curve from the first to the last, pulled towards the two between. */
export const bend = ([ax, ay], [bx, by], [cx, cy], [dx, dy], n = 12) => Array.from({ length: n + 1 }, (_, i) => { const [t, u] = [i / n, 1 - i / n]; return [[ax, bx, cx, dx], [ay, by, cy, dy]].map((p) => u ** 3 * p[0] + 3 * u * u * t * p[1] + 3 * u * t * t * p[2] + t ** 3 * p[3]); });
/** A stem, a root or an arm along `points`: `a` wide where it starts and `b` where it ends. */
export const strand = (points, a, b) => {
  const last = points.length - 1;
  const side = (k) => points.map(([x, y], i) => { const [p, q] = [points[Math.max(0, i - 1)], points[Math.min(last, i + 1)]]; const w = (k * (a + ((b - a) * i) / last)) / 2 / (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1); return [x - (q[1] - p[1]) * w, y + (q[0] - p[0]) * w]; });
  return shape(...side(1), ...side(-1).reverse());
};

/** One flat shape in an outline. `width` is the part of the line that shows. */
export function ink(g, path, fill, width = 0.45, line = INK) {
  g.lineJoin = 'round';
  g.strokeStyle = line;
  g.lineWidth = width * 2;
  if (width) g.stroke(path); // a canvas ignores a width of 0 and would draw the last one
  g.fillStyle = fill;
  g.fill(path);
}

/** A shape in three tones: light along the top left edge, shade along the bottom right one, `d` wide. */
export function cel(g, path, color, d = 1, width = 0.45, line = INK) {
  ink(g, path, darker(color), width, line);
  g.save();
  g.clip(path);
  g.translate(-d, -d * 0.6);
  g.clip(path);
  g.fillStyle = lighter(color);
  g.fill(path);
  g.translate(d * 1.5, d * 0.95);
  g.fillStyle = color;
  g.fill(path);
  g.restore();
}

export function line(g, points, width = 0.4, color = INK) {
  g.lineJoin = g.lineCap = 'round';
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.stroke();
  g.lineCap = 'butt';
}

export function glow(g, x, y, r, color, strength = 1) {
  const f = g.createRadialGradient(x, y, 0, x, y, r);
  f.addColorStop(0, `rgba(${color},${strength})`);
  f.addColorStop(1, `rgba(${color},0)`);
  g.fillStyle = f;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

export const shadow = (g, x, y, rx, ry = rx * FLAT) => { g.fillStyle = 'rgba(30,14,20,.27)'; g.fill(ellipse(x, y, rx, ry)); };

// ---------- solids, standing on x, y ----------

/** A round tower: `r` wide at the foot, `top` at the deck, `h` high. `stones` marks some of them on the wall. */
export function drum(g, x, y, r, h, color, { top = r, stones = 0, deck = lighter(color, 0.2) } = {}) {
  const side = new Path2D();
  side.ellipse(x, y, r, r * FLAT, 0, 0, Math.PI);
  side.lineTo(x - top, y - h);
  side.ellipse(x, y - h, top, top * FLAT, 0, Math.PI, 0);
  side.closePath();
  cel(g, side, color, r * 0.3);
  for (let i = 0; i < stones; i++) {
    const [u, v] = [(hash(i, r * 9) - 0.5) * 1.5, 0.12 + hash(r * 7, i) * 0.72];
    const w = 1.4 + hash(i, 4);
    const [sx, sy] = [x + u * r - w / 2, y - v * h + Math.sqrt(1 - u * u) * r * FLAT];
    ink(g, rect(sx, sy, w, 1.1, 0.35), i % 3 ? darker(color, 0.16) : lighter(color, 0.25), 0.16, darker(color, 0.55));
  }
  if (deck) ink(g, ellipse(x, y - h, top, top * FLAT), deck, 0.4);
}

/** A square block: its front, `w` by `h`, and its top, `depth` deep. */
export function block(g, x, y, w, h, depth, color, d = Math.min(w, h) * 0.22) {
  const back = Math.min(w * 0.06, depth * 0.2);
  cel(g, rect(x - w / 2, y - h, w, h, 0.25), color, d);
  ink(g, shape([x - w / 2, y - h], [x - w / 2 + back, y - h - depth], [x + w / 2 - back, y - h - depth], [x + w / 2, y - h]), lighter(color, 0.38), 0.4);
}

export const hole = (g, x, y, w, h, light = '#ffd35a') => ink(g, rect(x - w / 2, y - h, w, h, w * 0.4), light, 0.3);

/** A cut crystal standing on its point, tilted by `a`. */
export function crystal(g, x, y, w, h, color, a = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  const [u, top] = [w / 2, -h];
  ink(g, shape([0, 0], [-u, -h * 0.22], [-u * 0.8, -h * 0.72], [0, top], [u * 0.8, -h * 0.72], [u, -h * 0.22]), color, 0.45, darker(color, 0.75));
  g.fillStyle = lighter(color, 0.6);
  g.fill(shape([-u, -h * 0.22], [-u * 0.8, -h * 0.72], [0, top], [-u * 0.15, -h * 0.66], [-u * 0.25, -h * 0.2]));
  g.fillStyle = darker(color, 0.3);
  g.fill(shape([0, 0], [u, -h * 0.22], [u * 0.8, -h * 0.72], [u * 0.35, -h * 0.6], [u * 0.3, -h * 0.2]));
  g.restore();
}

export function flag(g, x, y, h, color, w = 5) {
  line(g, [[x, y], [x, y - h]], 1.1);
  line(g, [[x, y], [x, y - h]], 0.45, '#c08a50');
  cel(g, shape([x + 0.3, y - h], [x + w * 0.5, y - h - 0.7, x + w, y - h + 0.6], [x + w * 0.72, y - h + 1.9], [x + w, y - h + 3.4], [x + w * 0.5, y - h + 2.4, x + 0.3, y - h + 3.2]), color, 0.5, 0.35);
}

/** A gray rock, `r` wide to each side. */
export function rock(g, x, y, r, color = '#8d8a90', h = r * 1.1) {
  shadow(g, x + r * 0.2, y, r * 1.15, r * 0.42);
  const j = (k) => 0.85 + hash(k, Math.round(x * 7 + y * 3)) * 0.3;
  cel(g, shape([x - r, y], [x - r * 0.85 * j(1), y - h * 0.62], [x - r * 0.2, y - h * j(2)], [x + r * 0.55 * j(3), y - h * 0.8], [x + r, y - h * 0.15], [x + r * 0.6, y + r * 0.3], [x - r * 0.5, y + r * 0.32]), color, r * 0.36, Math.min(0.5, r * 0.16));
  if (r > 2) line(g, [[x - r * 0.1, y - h * 0.62], [x + r * 0.1, y - h * 0.3], [x - r * 0.06, y - h * 0.08]], 0.3, darker(color, 0.6));
}

/** Gives what is on a canvas the clear colors of the maps: wood like the timber of the houses, cloth like the blue of the banners. */
export function tune(c) {
  const g = c.getContext('2d', { willReadFrequently: true }); const p = g.getImageData(0, 0, c.width, c.height); const d = p.data;
  for (let i = 0; i < d.length; i += 4) {
    const [r, n, b] = [d[i], d[i + 1], d[i + 2]]; const [v, low] = [Math.max(r, n, b), Math.min(r, n, b)]; if (!d[i + 3] || v === low) continue;
    const s = 1 - low / v; const a = (r === v ? (n - b) / (v - low) : n === v ? 2 + (b - r) / (v - low) : 4 + (r - n) / (v - low)) * 60; // how strong the color is, and which
    const wood = a > 12 && a < 50 ? Math.min(1, Math.max(0, (s - 0.16) / 0.12)) : 0; const cloth = a > 203 && a < 235 ? Math.min(1, Math.max(0, (s - 0.2) / 0.12)) : 0;
    const more = Math.min(1 + wood * 0.42 + cloth * 0.75, Math.max(s, 0.72) / s); const up = Math.min(1 + (wood * 0.13 + cloth * 0.1) * Math.min(1, v / 110), 255 / v);
    for (const [k, q] of [[0, r], [1, n], [2, b]]) d[i + k] = Math.max(0, v - (v - q) * more) * up;
  }
  g.putImageData(p, 0, 0);
}
