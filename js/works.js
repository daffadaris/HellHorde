// The free places of the town and the traps, in game units. The ground under the middle is 0,0; things stand up from there, towards -y. Buildings are in town.js, walls in walls.js.
import { KINDS } from './data.js';
import { INK, hash, darker, lighter, ellipse, shape, rect, ink, cel, line, glow, shadow, rock } from './paint.js';

const WOOD = '#a86f3c';
const DARKWOOD = '#7a4a2a';
const GOLD = '#ffc233';
const byDepth = (n, turn, draw) => Array.from({ length: n }, (_, i) => (i / n) * Math.PI * 2 + turn).sort((a, b) => Math.sin(a) - Math.sin(b)).forEach(draw); // the back ones first

function flame(g, x, y, k = 1) {
  glow(g, x, y - 2 * k, 5 * k, '255,120,30', 0.8);
  ink(g, shape([x - 1.7 * k, y], [x - 2.6 * k, y - 2.4 * k, x - 0.9 * k, y - 3.6 * k], [x - 0.6 * k, y - 2.8 * k], [x + 0.2 * k, y - 5.8 * k], [x + 0.8 * k, y - 3.4 * k], [x + 2.8 * k, y - 2.2 * k, x + 1.7 * k, y]), '#ff7a1e', 0.4, '#8a2410');
  g.fillStyle = '#ffe27a';
  g.fill(shape([x - 0.9 * k, y], [x - 1.2 * k, y - 1.6 * k, x + 0.1 * k, y - 3.2 * k], [x + 1.4 * k, y - 1.6 * k, x + 0.9 * k, y]));
}

// Trodden ground with a torn rim.
function dirt(g, rx, ry, color, salt) {
  const p = shape(...Array.from({ length: 34 }, (_, k) => { const a = (k / 34) * Math.PI * 2; const r = 1 - hash(k, salt) * 0.11; return [Math.cos(a) * rx * r, Math.sin(a) * ry * r]; }));
  ink(g, p, color, 0.55, darker(color, 0.55));
  g.save();
  g.clip(p);
  g.fillStyle = darker(color, 0.14);
  g.fill(ellipse(rx * 0.3, ry * 0.75, rx, ry * 0.6));
  g.fillStyle = lighter(color, 0.18);
  g.fill(ellipse(-rx * 0.2, -ry * 0.15, rx * 0.6, ry * 0.42));
  g.restore();
}

/** A free place for `place`. Towers and camps show theirs tilted like everything that stands; plots and traps lie flat. `bad`: it lies in hell.  On a corner of the wall only the board of it is drawn ('sign'). */
export function spot(g, place, bad) {
  const earth = bad ? '#8f7d77' : '#c4a472';
  const stone = bad ? '#c0b7b1' : '#d3c39c'; // that of the walls
  if (place === 'tower') { // a foundation: one ring of big stones around a paved floor, and a small board
    dirt(g, 13.6, 9.8, earth, 0);
    const [rx, ry, y0, up, n] = [10.6, 7.7, -0.9, 2.2, 10];
    const at = (a, k, down = 0) => [Math.cos(a) * rx * k, y0 + down + Math.sin(a) * ry * k];
    const arc = (a, b, k) => [0, 0.33, 0.67, 1].map((t) => at(a + (b - a) * t, k));
    ink(g, ellipse(0, y0 + up, rx, ry), darker(stone, 0.45), 0.7);
    ink(g, ellipse(0, y0, rx, ry), stone, 0.7);
    for (let k = 0; k < n; k++) {
      const [a, b] = [(k / n) * Math.PI * 2, ((k + 1) / n) * Math.PI * 2];
      const lit = Math.cos((a + b) / 2 + 2.36); // the side towards the light is paler
      g.fillStyle = lit > 0.3 ? lighter(stone, 0.28) : lit < -0.5 ? darker(stone, 0.14) : lighter(stone, 0.06);
      g.fill(shape(...arc(a + 0.05, b - 0.05, 0.975), ...arc(b - 0.05, a + 0.05, 0.76)));
      line(g, [at(a, 0.76), at(a, 1)], 0.5, darker(stone, 0.6));
      if (Math.sin(a) > 0.05) line(g, [at(a, 1), at(a, 1, up)], 0.45, darker(stone, 0.65));
    }
    const floor = darker(stone, 0.3);
    ink(g, ellipse(0, y0 + 0.2, rx * 0.75, ry * 0.75), darker(stone, 0.42), 0.55);
    for (const [k, w, m] of [[0.7, 0.3, 9], [0.36, 0.36, 4]]) for (let i = 0; i < m; i++) {
      const [a, b] = [(i / m) * Math.PI * 2 + 0.3 + 0.04 / k, ((i + 1) / m) * Math.PI * 2 + 0.3 - 0.04 / k];
      g.fillStyle = hash(i, m) > 0.5 ? floor : darker(floor, 0.07);
      g.fill(shape(...arc(a, b, k), ...arc(b, a, k - w + 0.02)));
    }
  }
  if (place === 'tower' || place === 'sign') { // the board that says so
    g.save();
    g.translate(0, -1.2);
    g.scale(0.79, 0.79);
    shadow(g, 1.6, 0.4, 3, 1.1);
    cel(g, rect(-0.9, -5, 1.8, 5.6, 0.3), DARKWOOD, 0.4, 0.55);
    g.translate(0, -7.2);
    g.rotate(0.06);
    cel(g, rect(-4.6, -3.5, 9.2, 6.8, 0.6), '#ead9b7', 0.7, 0.75);
    g.fillStyle = '#4e311f';
    g.fill(shape([-2.7, 2.1], [-2.7, -2], [-1.5, -2], [-1.5, -1], [-0.6, -1], [-0.6, -2], [0.6, -2], [0.6, -1], [1.5, -1], [1.5, -2], [2.7, -2], [2.7, 2.1]));
    g.restore();
  }
  if (place === 'plot') { // beaten earth in a square of stones
    ink(g, rect(-12, -11.2, 24, 24, 1), darker(stone, 0.42), 0.6);
    ink(g, rect(-10, -10, 20, 20, 0.6), earth, 0.4);
    gravel(g, earth, 40, 9, 1);
    for (let k = 0; k < 8; k++) for (const [x, y] of [[-12 + k * 3, -12], [-12 + k * 3, 9], [-12, -12 + k * 3], [9, -12 + k * 3]]) cel(g, rect(x + 0.1, y + 0.1, 2.8, 2.8, 0.7), hash(k, x + y) > 0.5 ? stone : darker(stone, 0.1), 0.5, 0.35);
  }
  if (place === 'claim') { // a trodden clearing with a vein of gold breaking out, claimed with two flags
    dirt(g, 13, 8.8, earth, 2);
    for (const [x, y] of [[-9.4, -2], [7.6, -2.8]]) {
      shadow(g, x + 0.8, y + 0.3, 1.6, 0.7);
      line(g, [[x, y], [x, y - 8.4]], 1.4, INK);
      line(g, [[x, y - 0.4], [x, y - 8]], 0.6, WOOD);
      ink(g, shape([x + 0.3, y - 8.2], [x + 5.8, y - 6.2], [x + 0.3, y - 4.2]), '#ffb92a', 0.55);
    }
    for (const [x, y, r] of [[-4.2, 0.2, 3.3], [4, -0.2, 3], [0, 3.2, 3.7]]) {
      rock(g, x, y, r, bad ? '#7a7078' : '#8b8280');
      for (const [s, h] of [[-0.42, 1.2], [0.4, 1.08]]) {
        const m = x + r * s;
        ink(g, shape([m - r * 0.46, y - r * 0.42], [m, y - r * h], [m + r * 0.46, y - r * 0.42], [m, y + r * 0.08]), '#e5951a', 0.45, '#5f3806');
        g.fillStyle = '#ffd23f';
        g.fill(shape([m - r * 0.4, y - r * 0.44], [m, y - r * h * 0.94], [m + r * 0.1, y - r * 0.4], [m, y]));
      }
    }
  }
  if (place === 'trap') { // gravel in the road, ringed with studs: the whole trap will fill it
    ink(g, ellipse(0, 0, 10), earth, 0.4, darker(earth, 0.42));
    gravel(g, earth, 46, 8.4);
    for (let k = 0; k < 16; k++) cel(g, ellipse(Math.cos(k * 0.3927) * 10, Math.sin(k * 0.3927) * 10, 1), stone, 0.4, 0.35);
  }
}

// Pebbles within `r` of the middle, in a circle or in a square.
function gravel(g, earth, n, r, square) {
  for (let k = 0; k < n; k++) {
    const [a, d] = [hash(k, 21) * 6.28, Math.sqrt(hash(k, 5)) * r];
    const [x, y] = square ? [(hash(k, 21) * 2 - 1) * r, (hash(k, 5) * 2 - 1) * r] : [Math.cos(a) * d, Math.sin(a) * d];
    g.fillStyle = k % 3 ? darker(earth, 0.3) : lighter(earth, 0.3);
    g.fill(ellipse(x, y, 0.35 + hash(k, 8) * 0.4, 0.3 + hash(k, 8) * 0.25));
  }
}

// ---------- traps ----------

const LIE = 0.8; // traps are drawn a little deeper than other things on the ground: they really are as large as their circle
const blob = (r, salt, k = 1) => shape(...Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * Math.PI * 2; const d = r * k * (0.9 + Math.sin(a * 3 + salt) * 0.06 + Math.sin(a * 5 + salt * 2) * 0.05); return [Math.cos(a) * d, Math.sin(a) * d * LIE]; }));
function pit(g, r, rim) {
  ink(g, ellipse(0, 0, r, r * LIE), rim, 0.5);
  ink(g, ellipse(0, 0.3, r - 1.7, (r - 1.7) * LIE), '#4a2f2a', 0.4);
  ink(g, ellipse(0, 1.3, r - 2.6, (r - 2.9) * LIE), '#1f1114', 0);
}
const spike = (g, x, y, w, h, color, tip) => {
  ink(g, shape([x - w, y], [x, y - h], [x + w, y], [x, y + w * 0.6, x - w, y]), darker(color, 0.3), 0.4);
  g.fillStyle = lighter(color, 0.3);
  g.fill(shape([x - w, y], [x, y - h], [x + w * 0.15, y + w * 0.3]));
  if (tip) { g.fillStyle = tip; g.fill(shape([x - w * 0.34, y - h * 0.66], [x, y - h], [x + w * 0.34, y - h * 0.66])); }
};

export const TRAPS = {
  tar(g, level) {
    const r = KINDS.tar.radius;
    ink(g, blob(r, 1), '#4a3a44', 0.5);
    ink(g, blob(r, 1, 0.86), '#241a26', 0.3);
    for (const [x, y, w] of [[-5, -4.6, 4.4], [3.6, 2.6, 5], [-3, 5.4, 3]]) { g.fillStyle = '#5f4d68'; g.fill(ellipse(x, y, w, w * 0.3)); }
    for (let i = 0; i < 3 + level * 2; i++) { // bubbles
      const [a, d, b] = [hash(i, 4) * 6.28, hash(i, 5) * r * 0.68, 0.9 + hash(i, 6) * 1.1];
      ink(g, ellipse(Math.cos(a) * d, Math.sin(a) * d * LIE, b, b * 0.85), '#4d3d58', 0.3, '#140c16');
      ink(g, ellipse(Math.cos(a) * d - b * 0.3, Math.sin(a) * d * LIE - b * 0.3, b * 0.28), '#d8c9e6', 0);
    }
    for (let i = 0; i < (level - 1) * 7; i++) { const a = (i / ((level - 1) * 7)) * Math.PI * 2; rock(g, Math.cos(a) * r * 0.94, Math.sin(a) * r * 0.94 * LIE + 1, 1.5 + hash(i, 7) * 0.7, level < 3 ? '#a39c9a' : i % 3 ? '#7d7690' : GOLD); }
  },
  pitch(g, level) {
    glow(g, 0, 0, 17, '255,96,24', 0.7);
    TRAPS.tar(g, 1);
    const n = level === 5 ? 11 : 7;
    const pools = Array.from({ length: n }, (_, i) => { const d = 11.4 * Math.sqrt((i + 0.4) / n); return [Math.cos(i * 2.4) * d, Math.sin(i * 2.4) * d * LIE + 1.4, 0.8 + hash(i, 9) * 0.5]; });
    for (const [x, y, k] of pools.sort((a, b) => a[1] - b[1])) flame(g, x, y, k);
  },
  grasp(g, level) {
    TRAPS.tar(g, 1);
    glow(g, 0, 0, 14, '110,230,170', 0.4);
    const hand = (x, y, k, a) => {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.scale(k, k);
      const fingers = [[-1.6, -6], [-0.5, -7], [0.7, -6.8], [1.8, -5.6]];
      for (const [w, c] of [[1.7, INK], [0.95, '#a9e2c4']]) { for (const [u, v] of fingers) line(g, [[u * 0.7, -3.4], [u * 1.3, v + 1.4], [u * 1.1 + 0.3, v]], w, c); line(g, [[1.2, -2.6], [2.9, -3.6]], w, c); }
      cel(g, shape([-1.1, 0.6], [-1.6, -4], [1.6, -4], [1.1, 0.6]), '#a9e2c4', 0.5, 0.35);
      ink(g, ellipse(0, 0.6, 2.4, 0.9), '#140c16', 0);
      g.restore();
    };
    const n = level === 5 ? 7 : 5;
    byDepth(n, 0.4, (a) => hand(Math.cos(a) * 9, Math.sin(a) * 7 + 2.6, 1, Math.cos(a) * 0.35));
    hand(0, 3.4, level === 5 ? 1.7 : 1.35, 0);
  },
  spikes(g, level) {
    const r = KINDS.spikes.radius;
    pit(g, r, ['#c08a50', '#b7b0ae', '#8d879c'][level - 1]);
    const color = ['#e6cfa0', '#cdd4e0', GOLD][level - 1];
    for (let y = -5; y <= 6.4; y += 2.7) for (let x = -7.2 + (Math.round(y / 2.7) % 2) * 1.5; x <= 8; x += 3) if (Math.hypot(x, y / LIE) < r - 2.6) spike(g, x, y + 1, 1, 3 + level * 0.5, color);
  },
  maw(g, level) { // a round mouth in the ground
    const r = KINDS.spikes.radius;
    ink(g, ellipse(0, 0, r, r * LIE), '#c23f4c', 0.55);
    ink(g, ellipse(0, 0.4, r - 2.2, (r - 2.2) * LIE), '#5a1626', 0.45);
    ink(g, ellipse(0, 1.4, 4.4, 3), '#1c060c', 0);
    ink(g, shape([-3, 4.4], [0, 0, 3, 4.4], [2.4, 7.6, 0, 7.4], [-2.4, 7.6, -3, 4.4]), '#ff7a8c', 0.35); // tongue
    const n = level === 5 ? 15 : 11;
    byDepth(n, 0.2, (a) => { const [x, y] = [Math.cos(a), Math.sin(a) * LIE]; ink(g, shape([x * 9.6 - y * 2, y * 9.6 + x * 1.5], [x * 4.8, y * 4.8 + 0.4], [x * 9.6 + y * 2, y * 9.6 - x * 1.5]), level === 5 ? '#ffe08a' : '#fff6e0', 0.35); });
    for (const s of [-1, 1]) { ink(g, ellipse(s * 5, -8.6, 1.9, 1.6), '#ffe27a', 0.45); ink(g, ellipse(s * 4.7, -8.4, 0.6, 1.1), INK, 0); }
  },
  grave(g, level) { // few spikes, but each as tall as a giant
    const r = KINDS.spikes.radius;
    pit(g, r, level === 5 ? GOLD : '#8d879c');
    for (const [x, y, k] of level === 5 ? [[0, -1.6, 1], [-5, 1.6, 1], [5, 1.6, 1], [0, 5.4, 1.2]] : [[-4.4, 1, 1], [4.4, 1, 1], [0, 5, 1.2]]) spike(g, x, y + 1, 2.2 * k, 12 * k, '#cdd4e0', '#d8362e');
  },
};
