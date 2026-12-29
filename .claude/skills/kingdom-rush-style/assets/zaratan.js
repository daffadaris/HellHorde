// The Zaratan of the old Arab books (al-Jahiz, Sindbad's first voyage): so old and so large that palms grow on its back. Sailors take it for an island and light a fire there; then it wakes.
// Drawn after sea turtles: a low round head and long front feet with dark plates and pale seams between them, and a shell of large plates with a jagged rim.
import { bend, darker, ellipse, glow, hash, ink, lighter, line, strand } from './paint.js';
import { flame } from './scenery.js';
import { LINE, loft, poly, solid, tube, view } from './solids.js';

const [SKIN, SEAM, SHELL, EDGE] = ['#2f8d7e', '#cfdc9c', '#a8602f', '#e9bf6c'];
const V = view(0, 0, 0.4);
const LIGHT = [-0.52, 0.72, 0.46];
const rad = Math.PI / 180;

/** Plates that lie on a bent surface: `at(p, q)` is a point of it, each cell is [p0, p1, q0, q1, color]. Between them the skin shows. */
function plates(g, at, cells, gap, hub, cut = 0.22) {
  for (const [p0, p1, q0, q1, color, seam = gap] of cells) {
    const [dp, dq] = [(p1 - p0) * seam, (q1 - q0) * seam];
    const [a, b, c, d] = [p0 + dp, p1 - dp, q0 + dq, q1 - dq];
    const [cp, cq] = [(b - a) * cut, (d - c) * cut];
    const m = V.turn(at((a + b) / 2, (c + d) / 2)); const h = V.turn(hub((a + b) / 2));
    const [e, f] = [[at(a, (c + d) / 2), at(b, (c + d) / 2)], [at((a + b) / 2, c), at((a + b) / 2, d)]].map(([x, y]) => { const [u, v] = [V.turn(x), V.turn(y)]; return [u[0] - v[0], u[1] - v[1], u[2] - v[2]]; });
    let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    const size = Math.hypot(...n) || 1;
    const out = n[0] * (m[0] - h[0]) + n[1] * (m[1] - h[1]) + n[2] * (m[2] - h[2]) < 0 ? -1 : 1;
    n = n.map((v) => (v / size) * out);
    if (n[1] * 0.46 + n[2] * 0.89 < 0.06) continue; // it looks away
    const lit = n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2];
    const walk = (x0, y0, x1, y1) => [0, 0.34, 0.67].map((t) => V.at(at(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t)));
    g.fillStyle = lit > 0.84 ? lighter(color, 0.3) : lit > 0.46 ? color : lit > 0.12 ? darker(color, 0.2) : darker(color, 0.42);
    g.fill(poly([...walk(a + cp, c, b - cp, c), ...walk(b, c + cq, b, d - cq), ...walk(b - cp, d, a + cp, d), ...walk(a, d - cq, a, c + cq)]));
  }
}

// ---------- the shell and the island on it ----------

const dome = (r, a) => { const lip = Math.max(0, r - 0.86) * 7; return [Math.cos(a) * 31 * r, 16 * Math.sqrt(Math.max(0, 1 - Math.min(1, r) ** 2 * 0.93)) - 1.4 + lip * 0.5, Math.sin(a) * 22.5 * r]; };
const round = (h, w, d, n, rough = 0, seed = 1) => Array.from({ length: n }, (_, j) => { const a = (j / n) * Math.PI * 2; const k = 1 + (hash(j * 11, seed) - 0.5) * rough; return [Math.cos(a) * w * k, h, Math.sin(a) * d * k]; });

function palm(g, x, y, h, lean, size) {
  const top = [x + lean, y - h];
  const trunk = bend([x, y], [x - lean * 0.2, y - h * 0.4], [x + lean * 0.4, y - h * 0.8], top, 8);
  ink(g, strand(trunk, 3.6 * size, 2 * size), '#b07c45', 1.1, LINE);
  for (const i of [1, 3, 5]) line(g, [[trunk[i][0] - 1.3 * size, trunk[i][1]], [trunk[i][0] + 1.3 * size, trunk[i][1] - 0.5]], 0.7, '#6e4526');
  const leaf = (u, v, color) => {
    const rib = Array.from({ length: 11 }, (_, i) => { const t = i / 10; return [top[0] + u * size * t, top[1] + (v * t * t - Math.sin(t * 2.7) * 4.6) * size]; });
    const edge = (side) => rib.map(([a, b], i) => { const w = Math.sin(Math.min(1, i / 10 + 0.1) * Math.PI) ** 0.6 * (i % 2 && side * v > -9 ? 3.2 : 2.3) * size; return [a - (side * w * v) / 30, b + side * w * 0.9]; });
    ink(g, poly([...edge(-1), ...edge(1).reverse()]), color, 0.62, LINE);
    line(g, rib.slice(1, 9), 0.7, lighter(color, 0.4));
  };
  for (const [u, v] of [[-8, -4.6], [8.6, -4.2]]) leaf(u, v, '#4a8a22');
  for (const [u, v] of [[-13.4, 4], [13.6, 4.6]]) leaf(u, v, '#5fa327');
  for (const [u, v] of [[-9.4, 9.4], [9.8, 9.6]]) leaf(u, v, '#82c234');
  for (const [u, v] of [[-1.5, 0.6], [1.3, 1]]) ink(g, ellipse(top[0] + u * size, top[1] + v * size, 1.4 * size), '#8a5327', 0.5, LINE);
}
const fern = (g, x, y, s) => { for (const [u, v, c] of [[-4, -2, '#4a8a22'], [4, -2, '#4a8a22'], [-2.2, -4.6, '#6aae2a'], [2.4, -4.4, '#6aae2a'], [0.2, -5.4, '#8cc83a']]) ink(g, strand([[x, y], [x + u * s * 0.6, y + v * s * 0.8], [x + u * s, y + v * s * 0.9]], 2 * s, 0.3), c, 0.6, LINE); };

function back(g) {
  const cells = [];
  solid(g, V, loft([1.04, 1, 0.94, 0.86, 0.74, 0.6, 0.4, 0.16].map((r) => Array.from({ length: 48 }, (_, j) => { const a = (j / 48) * Math.PI * 2; return dome(r * (r > 1 ? 1 + 0.03 * (j % 3 ? 0 : 1) : 1), a); })), true), EDGE, 1.7);
  for (let j = 0; j < 24; j++) cells.push([0.89, 1.05, (j / 24) * Math.PI * 2, ((j + 1) / 24) * Math.PI * 2, j % 2 ? '#8f4d26' : '#9a562a', 0.035]);
  for (let j = 0; j < 12; j++) cells.push([0.56, 0.895, ((j + 0.5) / 12) * Math.PI * 2, ((j + 1.5) / 12) * Math.PI * 2, SHELL, 0.022]);
  plates(g, dome, cells, 0.05, () => [0, 0, 0], 0.1);
  for (let j = 0; j < 12; j++) for (const u of [-0.22, 0, 0.22]) { // rays on the plates
    const a = ((j + 1 + u) / 12) * Math.PI * 2;
    if (V.near(dome(0.8, a)) > 5) line(g, [V.at(dome(0.85, a)), V.at(dome(0.78 - (u ? 0 : 0.03), a - u * 0.12))], 0.9, darker(SHELL, 0.34));
  }
  // The island: a ledge of rock, sand on it, and grass.
  const low = round(9.6, 20.4, 14, 26, 0.1, 3);
  solid(g, V, loft([low, low.map(([x, , z]) => [x * 0.99, 13, z * 0.99]), low.map(([x, , z]) => [x * 0.94, 14.4, z * 0.94]), low.map(([x, , z]) => [x * 0.3, 15, z * 0.3])]), '#b98348', 1.5);
  low.forEach(([x, h, z], j) => { if (V.near([x, h, z]) > 1) line(g, [V.at([x * 1.0, h + 0.4, z * 1.0]), V.at([x * 0.99, 12.4 - (j % 3) * 0.7, z * 0.99])], 1, '#6b3f22'); });
  g.fillStyle = '#f2dca2'; g.fill(poly(low.map(([x, , z]) => V.at([x * 0.95, 14.4, z * 0.95]))));
  const lawn = Array.from({ length: 34 }, (_, j) => { const a = (j / 34) * Math.PI * 2; const k = 1 + (j % 2 ? 0.05 : -0.05) + (hash(j, 5) - 0.5) * 0.08; return [2.4 + Math.cos(a) * 14.4 * k, 14.6, -1.4 + Math.sin(a) * 8.8 * k]; });
  ink(g, poly(lawn.map(V.at)), '#5f9a24', 0.8, '#3c6a14');
  g.fillStyle = '#86bf34'; g.fill(poly(lawn.map(([x, h, z]) => V.at([(x - 2) * 0.88 + 1.4, h + 0.6, (z + 2) * 0.86 - 2.6]))));
  g.fillStyle = '#a9d64a'; g.fill(ellipse(-6, -17.4, 5, 1.7)); g.fill(ellipse(3, -13.4, 3.4, 1.1));
  g.fillStyle = 'rgba(38,60,14,.38)'; for (const [x, y, r] of [[7, -15, 7], [14, -14.4, 5]]) g.fill(ellipse(x, y, r, r * 0.32));
  palm(g, 12, -16.6, 11, 7, 0.8);
  palm(g, 4, -16.4, 19, 1, 1.06);
  fern(g, -1, -17, 0.8); fern(g, 9, -12.4, 0.95); fern(g, 16.4, -13.4, 0.7);
  for (const [x, y, r] of [[-1.4, -8.4, 1.7], [1.4, -7.7, 1.2], [15.4, -9.6, 1.6]]) { ink(g, ellipse(x, y, r, r * 0.76), '#9c9088', 0.7, LINE); g.fillStyle = '#c9bfb2'; g.fill(ellipse(x - r * 0.25, y - r * 0.28, r * 0.5, r * 0.3)); }
  for (const [a, b, c, d] of [[-10.6, -9.6, -5.2, -11.2], [-10.6, -11.2, -5.2, -9.6]]) { line(g, [[a, b], [c, d]], 2.3, LINE); line(g, [[a, b], [c, d]], 1.1, '#a86a35'); } // the sailors' fire
}

// ---------- head and feet ----------

const along = (list, s) => { const u = Math.min(0.9999, Math.max(0, s)) * (list.length - 1); const i = Math.floor(u); const t = u - i; const [a, b, c, d] = [list[Math.max(0, i - 1)], list[i], list[i + 1], list[Math.min(list.length - 1, i + 2)]]; return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); };
const TOP = [17.5, 21.4, 23.6, 24.2, 23, 19.8, 17.4, 11.4]; // of the skull, from the nape to the tip of the beak
const LOW = [9.6, 6.8, 5.8, 5.8, 6.2, 6.8, 7, 7.2];
const WIDE = [4.6, 8, 9.5, 9.8, 9.2, 7.4, 5, 1.4];
const skull = (s, a) => { const [t, l] = [along(TOP, s), along(LOW, s)]; return [-31 - 27 * s, (t + l) / 2 + Math.sin(a) * (t - l) / 2, 4 + Math.cos(a) * along(WIDE, s)]; };
const NECK = Array.from({ length: 11 }, (_, i) => { const t = i / 10; return [-17 - 19 * t, -5 + 17.5 * t ** 1.5, 2 + 2 * t]; });

function face(g) { // it looks to the left, and a little towards us
  const neck = tube(NECK, (t) => 8.4 - t * 0.8, 24);
  solid(g, V, neck, SEAM, 1.6);
  const cells = [];
  for (let i = 0; i < 5; i++) for (let j = -1; j < 5; j++) cells.push([i * 0.2, (i + 1) * 0.2, (j * 32 + (i % 2) * 16 - 8) * rad, (j * 32 + 32 + (i % 2) * 16 - 8) * rad, SKIN]);
  const nape = (p, q) => { const u = p * 10; const i = Math.min(9, Math.floor(u)); const c = NECK[i].map((v, o) => v + (NECK[i + 1][o] - v) * (u - i)); const r = 8.4 - p * 0.8; return [c[0] + Math.sin(q) * r * 0.5, c[1] + Math.sin(q) * r * 0.86, c[2] + Math.cos(q) * r]; };
  plates(g, nape, cells, 0.07, (p) => nape(p, 0).map((v, o) => (o === 2 ? v - 9 : v)));
  solid(g, V, loft(Array.from({ length: 21 }, (_, i) => Array.from({ length: 28 }, (_, j) => skull(i / 20, (j / 28) * Math.PI * 2))), true), SEAM, 1.6);
  const HORN = '#d9a24c';
  const deg = (s0, s1, a0, a1, color = SKIN, gap = undefined) => [s0, s1, a0 * rad, a1 * rad, color, gap];
  plates(g, skull, [
    deg(0.02, 0.2, 84, 128), deg(0.02, 0.2, 40, 84), deg(0.02, 0.18, 2, 40),
    deg(0.2, 0.5, 66, 116), deg(0.5, 0.74, 62, 118), deg(0.22, 0.52, 116, 160), deg(0.18, 0.4, 30, 66), deg(0.18, 0.36, -2, 30),
    deg(0.4, 0.5, 12, 58, lighter(SKIN, 0.1)), deg(0.36, 0.52, -8, 12), deg(0.52, 0.68, -6, 8),
    deg(0.74, 0.9, -4, 172, HORN, 0.004), deg(0.87, 0.998, -14, 172, HORN, 0), deg(0.76, 0.97, -60, -16, darker(HORN, 0.16), 0.02),
  ], 0.05, (s) => [-31 - 27 * s, 13, 4]);
  const mouth = Array.from({ length: 15 }, (_, i) => { const t = i / 14; return V.at(skull(0.36 + t * 0.62, (-22 + Math.sin(t * 3.1) * 13 + t * 8) * rad)); });
  g.lineCap = 'round'; line(g, mouth, 1.25, LINE);
  const nose = V.at(skull(0.9, 58 * rad)); g.fillStyle = LINE; g.fill(ellipse(...nose, 0.9, 0.6));
  const [x, y] = V.at(skull(0.6, 33 * rad));
  ink(g, ellipse(x, y, 4, 3.7), '#ffe9a4', 1.3, LINE);
  g.fillStyle = '#e8912c'; g.fill(ellipse(x - 0.7, y + 0.3, 2.7, 2.8));
  g.fillStyle = LINE; g.fill(ellipse(x - 0.9, y + 0.4, 1.7, 2));
  g.fillStyle = '#fff'; g.fill(ellipse(x - 1.7, y - 0.7, 0.8));
  ink(g, new Path2D(`M${x - 5} ${y - 0.6}Q${x - 4} ${y - 5.4} ${x + 0.6} ${y - 5.2}Q${x + 5} ${y - 4.8} ${x + 5} ${y + 1}Q${x + 2.4} ${y - 2} ${x - 1} ${y - 1.9}Q${x - 3.4} ${y - 1.8} ${x - 5} ${y - 0.6}Z`), '#3fa594', 1.1, LINE); // a heavy lid
  line(g, [[x - 2.6, y + 5], [x + 0.8, y + 5.4], [x + 3.8, y + 4]], 1, darker(SKIN, 0.4));
}

const arm = bend([4, -4], [-7, 3], [-14, 8], [-27, 15], 10); // a front foot, from the shoulder
function foot(g) {
  const wide = (t) => 5.4 * Math.sin(Math.min(1, 0.32 + t * 0.7) * Math.PI) ** 0.6 + 0.4;
  const side = (s, k = 1) => arm.map(([x, y], i) => { const [a, b] = [arm[Math.max(0, i - 1)], arm[Math.min(10, i + 1)]]; const d = Math.hypot(b[0] - a[0], b[1] - a[1]); const w = wide(i / 10) * s * k; return [x + ((b[1] - a[1]) / d) * w, y - ((b[0] - a[0]) / d) * w * 0.8]; });
  ink(g, poly([...side(1), ...side(-1).reverse()].map(([x, y]) => [x + 0.6, y + 1.8])), darker(SKIN, 0.5), 1.5, LINE); // how thick it is
  const top = poly([...side(1), ...side(-1).reverse()]);
  ink(g, top, SEAM, 1.2, LINE);
  g.save(); g.clip(top);
  for (let i = 0; i < 10; i++) for (const [s, a, b] of [[1, 0.1, 0.96], [-1, 0.1, 0.96]]) {
    const [p, q] = [side(s, a), side(s, b)];
    if (i % 2 !== (s > 0 ? 0 : 1) || !p[i + 2]) { if (i || s > 0) continue; }
    const e = Math.min(10, i + 2);
    const in1 = (u, v) => [u[0] + (v[0] - u[0]) * 0.1, u[1] + (v[1] - u[1]) * 0.1];
    const quad = [p[i], p[e], q[e], q[i]];
    g.fillStyle = s > 0 ? lighter(SKIN, 0.12) : darker(SKIN, 0.12);
    g.fill(poly(quad.map((v) => in1(v, quad.reduce((m, w) => [m[0] + w[0] / 4, m[1] + w[1] / 4], [0, 0])))));
  }
  g.restore();
}

/** Paints it once for a sharpness of `k` pixels per unit. Returns `draw(g, x, y, t)`: how it lies at the second `t`. It looks to the left. */
export function zaratan(k) {
  const [W, H, X, Y] = [130, 90, 76, 60];
  const sprite = (paint) => { const c = Object.assign(document.createElement('canvas'), { width: Math.ceil(W * k), height: Math.ceil(H * k) }); const q = c.getContext('2d'); q.setTransform(k, 0, 0, k, X * k, Y * k); paint(q); return c; };
  const [island, head, paw] = [sprite(back), sprite(face), sprite(foot)];
  return (g, x, y, t) => {
    const cycle = (t % 30) / 30; // it swims, then dozes until only an island is seen, and wakes again
    const under = Math.min(1, Math.max(0, (cycle - 0.62) * 7)) * Math.min(1, Math.max(0, (0.97 - cycle) * 9));
    const deep = under * under * (3 - 2 * under);
    const sink = deep * 11.5 + Math.sin(t * 0.9) * 0.6;
    const [rx, ry, lean] = [33.6 - deep * 11.6, 11.6 - deep * 4.2, -0.09]; // it lies a little turned, and so does the water around it
    const show = (picture, dx = 0, dy = 0) => g.drawImage(picture, dx - X, dy - Y, W, H);
    const wet = (cx, cy, a, b, turn, over, paint) => { // only what is above the water
      const [u, v] = [Math.cos(turn) * a, Math.sin(turn) * a];
      g.save(); g.beginPath();
      g.moveTo(cx - 90, cy - 90); g.lineTo(cx - 90, cy - v - over); g.lineTo(cx - u, cy - v - over); g.lineTo(cx - u, cy - v);
      g.ellipse(cx, cy, a, b, turn, Math.PI, 0, true);
      g.lineTo(cx + u, cy + v - over); g.lineTo(cx + 90, cy + v - over); g.lineTo(cx + 90, cy - 90);
      g.closePath(); g.clip(); paint(); g.restore();
    };
    const oval = (cx, cy, a, b, turn) => { const p = new Path2D(); p.ellipse(cx, cy, a, b, turn, 0, 7); return p; };
    const foam = (cx, cy, a, b, turn = 0) => { const o = Math.sin(t * 1.6) * 0.8; g.fillStyle = 'rgba(214,244,245,.45)'; g.fill(oval(cx, cy, a + 5 - o, b + 4.2 - o, turn)); g.fillStyle = '#e2f8f8'; g.fill(oval(cx, cy, a + 2 + o * 0.5, b + 1.8, turn)); };
    const swim = Math.sin(t * 0.8);
    g.save();
    g.translate(x, y);
    for (const [px, py, turn, wide, tall] of [[22, 6, 2.9 - swim * 0.12, 0.6, -0.6], [24, -3, 3.1 + swim * 0.12, 0.55, 0.4]]) { // the far feet, through the water
      g.save(); g.translate(px, py + deep * 4); g.rotate(turn); g.scale(wide, tall); g.globalAlpha = 0.5 * (1 - deep); show(paw); g.restore();
    }
    foam(0, 0.4, rx, ry, lean);
    if (deep < 0.98) { g.save(); g.globalAlpha = 1 - deep; g.translate(-2, 9 + deep * 6); g.rotate(swim * 0.13 - 0.1); show(paw); g.restore(); }
    wet(0, 0.4, rx, ry, lean, 5 + 3 * (1 - deep), () => {
      show(island, 0, sink);
      if (deep < 0.15) { glow(g, -8, -12 + sink, 10, '255,170,60', 0.5); flame(g, -8, -10.6 + sink, 0.95 + Math.sin(t * 9) * 0.06); }
      else if (deep < 0.9) for (let i = 0; i < 3; i++) { g.globalAlpha = 0.6 * (1 - deep); g.fillStyle = '#eef6f6'; g.fill(ellipse(-8 + Math.sin(t * 2 + i) * 2, -16 + sink - i * 5 - deep * 6, 2 + i)); g.globalAlpha = 1; } // the fire goes out
    });
    if (deep < 0.74) {
      const [low, left] = [Math.min(1, deep * 5), Math.sqrt(1 - (deep / 0.74) ** 2)]; // the water climbs from the neck to the whole head, and closes over it
      const [nx, ny, nr, nh] = [-20 - low * 17, 9.4 + low, (12 + low * 7.8) * left, (4.8 + low * 1.2) * left];
      foam(nx, ny, nr, nh);
      wet(nx, ny, nr, nh, 0, 2.6, () => { g.translate(nx, ny); g.rotate(Math.sin(t * 0.7) * 0.045); g.translate(-nx, -ny); show(head, 0, deep * 34 + Math.sin(t * 0.7) * 0.8); });
    }
    g.restore();
  };
}
