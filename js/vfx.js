// Fire, blasts and what they leave on the ground, drawn like the rest: a dark line, flat tones, big shapes.
// A blast is a short strip of pictures, as in a cartoon: a white star, a ball of fire, then smoke that breaks apart. They are painted for a radius of 20.
import { INK, bend, cel, crystal, darker, ellipse, hash, ink, lighter, line, rock, shape, strand } from './paint.js';

export const BOOM_FRAMES = 12;
// How long each picture stays, in shares: the opening flits by, the end takes its time. What is over in a blink keeps an even beat, or its first pictures would be skipped.
const EASY = [0.6, 0.7, 0.8, 0.9, 1, 1, 1.05, 1.1, 1.15, 1.2, 1.25, 1.25];
const EVEN = new Set(['hit', 'steel', 'zap', 'gust', 'muzzle']);
const WHOLE = EASY.reduce((a, b) => a + b);
/** Which of the pictures of a strip shows when `u` of its time is over, 0 to 1. */
export function pictureAt(tone, u) {
  if (EVEN.has(tone)) return Math.max(0, Math.min(BOOM_FRAMES - 1, Math.floor(u * BOOM_FRAMES)));
  let left = u * WHOLE;
  for (let i = 0; i < BOOM_FRAMES - 1; i++) { left -= EASY[i]; if (left < 0) return i; }
  return BOOM_FRAMES - 1;
}
export const MARKS = 3; // so marks next to each other don't look the same
const BLASTS = {
  fire: { rim: '#7a2410', main: '#ff6a1e', mid: '#ffb62e', hot: '#fff6d2', late: '#b8431c', smoke: '#77696a', pale: '#9d8f8a', dark: '#372b30' },
  volt: { rim: '#4a3a9a', main: '#ffc42e', mid: '#ffec7a', hot: '#ffffff', late: '#8f7ae0', smoke: '#8b84b8', pale: '#b9b4dc', dark: '#38305e' },
  dark: { rim: '#3a1460', main: '#a44cf0', mid: '#d79aff', hot: '#fbeeff', late: '#6a2ab0', smoke: '#6a5a86', pale: '#9484b0', dark: '#2a1c40' },
};
const around = (n, at) => shape(...Array.from({ length: n }, (_, i) => at((i / n) * 6.2832, i)));
const jagged = (n, r, dent, salt, flat) => around(n * 2, (a, i) => { const d = r * (i % 2 ? dent : 1) * (0.82 + hash(i, salt) * 0.36); return [Math.cos(a) * d, Math.sin(a) * d * flat]; });

const fill = (g, path, color) => { g.fillStyle = color; g.fill(path); };
// Soot has soft tongues: from one dent over a tip to the next.
const soot = (n, r, dent, salt, flat) => {
  const at = (i, d) => { const a = (i / n) * 6.2832; return [Math.cos(a) * d, Math.sin(a) * d * flat]; };
  const low = (i) => at(i % n, r * dent * (0.86 + hash(i % n, salt) * 0.28));
  return shape(low(0), ...Array.from({ length: n }, (_, i) => [...at(i + 0.5 + (hash(salt, i) - 0.5) * 0.4, r * (1.1 + hash(i, salt + 9) * 0.5)), ...low(i + 1)]));
};

// One cloud out of round lumps [x, y, r]: a line around all of them together, dark below and light on top. `holes` [x, y, r] are cut out of the lumps and get the same line, `wisps` stay whole; `edge` glows along the rim.
function clouds(g, lumps, c, { low = darker(c.smoke, 0.22), holes = [], wisps = [], edge } = {}) {
  const dots = (list, k, up, grow) => { const p = new Path2D(); for (const [x, y, r] of list) { const [cx, cy, wide] = [x - r * up * 0.6, y - r * up, r * k + grow]; p.moveTo(cx + wide, cy); p.arc(cx, cy, wide, 0, 6.2832); } g.fill(p); }; // all in one go, that is much quicker
  const pass = (color, k, up, grow = 0) => {
    g.fillStyle = color;
    g.save();
    for (const [x, y, r] of holes) { const p = new Path2D(); p.rect(-99, -99, 198, 198); p.ellipse(x, y, r - grow, (r - grow) * 0.74, x * 0.2, 0, 7); g.clip(p, 'evenodd'); }
    dots(lumps, k, up, grow);
    g.restore();
    dots(wisps, k, up, grow * 0.8);
  };
  pass(c.dark, 1, 0, 1);
  if (edge) pass(edge, 1, 0);
  pass(low, edge ? 0.84 : 1, 0);
  pass(c.smoke, edge ? 0.78 : 0.88, 0.2);
  pass(c.pale, 0.46, 0.46);
}
// A wisp that curls in on itself, `fat` at the head and drawn out into a thin tail. It is made of lumps, so it grows out of a cloud without a seam.
const hook = (x, y, r, fat, turn, bend) => Array.from({ length: 26 }, (_, j) => { const t = j / 25; const [a, d] = [turn + t * bend, r * (1 - t * 0.5)]; return [x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, fat * Math.min(1, 0.7 + t * 4) * (1 - t) ** 1.5]; });
/** Smoke that comes apart like in a cartoon: a hole opens in the middle, the lumps at `spots` melt, and what is left curls up into a few hooks that get thinner and thinner. */
function smoke(g, v, spots, big, c, look = {}) {
  const [mx, my] = [0, 1].map((k) => spots.reduce((sum, o) => sum + o[k], 0) / spots.length);
  const lumps = spots.map(([x, y], i) => { const h = hash(i, 77); return [x, y, big * (0.55 + h * 0.8) * Math.min(1, v * 8) * (1 - part(v, 0.26 + h * 0.1, 0.56 + h * 0.1) ** 1.6)]; }).filter((o) => o[2] > big * 0.3 || v < 0.2);
  const off = spots[Math.floor(spots.length * 0.6)];
  const holes = [[mx, my, big * 1.6 * part(v, 0.16, 0.56)], [mx + (off[0] - mx) * 0.9, my + (off[1] - my) * 0.9, big * 1.1 * part(v, 0.34, 0.66)]].filter((o) => o[2] > 2);
  const wisps = [];
  const every = Math.max(2, Math.round(spots.length / 5));
  for (let i = 0; i < spots.length; i += every) {
    const [[x, y], h, k] = [spots[i], hash(i, 41), hash(41, i)];
    const gone = part(v, 0.54 + h * 0.16, 1.04);
    const [long, fat] = [big * (0.72 + h * 0.75) * part(v, 0.14, 0.44) * (1 - gone * 0.5), big * (0.42 + k * 0.32) * part(v, 0.14, 0.36) * (1 - gone) ** 0.85];
    const way = i % (every * 2) ? 1 : -1;
    if (fat > 0.12) wisps.push(...hook(x + (x - mx) * 0.2, y + (y - my) * 0.2 - v * 2.4, long, fat, Math.atan2(y - my, x - mx) - way * (0.5 + k), way * (2.2 + h * 1.5))); // the head leads outwards, the tail trails behind
  }
  clouds(g, lumps, c, { ...look, holes, wisps });
}

function crackle(g, v, c) { // lightning runs off through the ground: a star that shrinks, and forks that creep outwards and burn away behind
  const [far, gone] = [fast(part(v, 0, 0.4)), part(v, 0.3, 1)];
  for (let i = 0; i < 7; i++) {
    const [a, k, way] = [i * 0.898 + hash(i, 61) * 0.5, 17 + hash(61, i) * 13, i % 2 ? 1 : -1];
    const jumps = [[2, 0], [0.3, 0.26], [0.42, -0.14], [0.66, 0.2], [0.76, -0.08], [1, 0.06]].map(([d, turn], j) => on(a + turn * way, j ? d * k * far : d));
    const left = jumps.slice(Math.min(4, Math.floor(gone * 5.4)));
    if (gone >= 1 || far < 0.2) continue;
    line(g, left, 3.6 * (1 - gone * 0.6), c.rim);
    line(g, left, 2 * (1 - gone * 0.6), i % 3 ? c.mid : c.late);
    if (gone < 0.5) line(g, left, 0.8, c.hot);
  }
  const r = 15 * (1 - part(v, 0, 0.5));
  if (r > 2) { ink(g, jagged(7, r, 0.5, 63, SLANT), c.main, 0.9, c.rim); fill(g, jagged(7, r * 0.62, 0.5, 63, SLANT), c.hot); }
}

/** One picture of a blast, or of any of the STRIPS below; `u` runs from 0 to 1. */
export function boom(g, u, tone = 'fire') {
  if (STRIPS[tone]) { const [paint, colors] = STRIPS[tone]; paint(g, u, colors); return; }
  const c = BLASTS[tone];
  if (u < 0.16) { // the flash
    const r = 17 + u * 70;
    ink(g, jagged(9, r, 0.52, 3, 0.86), c.main, 1.1, c.rim);
    fill(g, jagged(9, r * 0.8, 0.52, 3, 0.86), c.mid);
    fill(g, jagged(9, r * 0.58, 0.56, 3, 0.86), c.hot);
    return;
  }
  const v = (u - 0.16) / 0.84;
  if (tone === 'volt') { crackle(g, v, c); return; }
  const out = 1 - (1 - v) ** 3;
  const lobes = Array.from({ length: 9 }, (_, i) => {
    const [a, h] = [i * 0.698 + hash(i, 5) * 0.4, hash(i, 9)];
    const d = (7 + 13 * out) * (0.8 + h * 0.36);
    return { x: Math.cos(a) * d, y: Math.sin(a) * d * 0.8 - v * 7, r: (6.4 + h * 3.4) * (1 - v) ** 0.5 };
  }).sort((p, q) => p.y - q.y);
  if (v < 0.24) for (let i = 0; i < 9; i++) { // splinters of light fly out in front of it
    const a = i * 0.698 + 0.3;
    const at = (d, side) => [Math.cos(a + side) * d, Math.sin(a + side) * d * 0.8];
    ink(g, shape(at(21 + v * 16, -0.05), at(29 + v * 40, 0), at(21 + v * 16, 0.05)), c.mid, 0.5, c.rim);
  }
  const heart = { x: 0, y: -v * 7, r: 13 };
  if (v < 0.46) { // one ball
    const all = [...lobes, heart];
    const pass = (grow, dx, dy, color, list = all) => { g.fillStyle = color; for (const o of list) if (o.r + grow > 0) g.fill(ellipse(o.x + dx, o.y + dy, o.r + grow)); };
    pass(1.1, 0, 0, c.rim);
    pass(0, 0, 0, c.main);
    pass(-2.6, -0.8, -1, c.mid);
    if (v < 0.24) { pass(-5.4, -0.6, -0.8, c.hot); return; }
    const burnt = part(v, 0.22, 0.46); // it burns out from the inside: dark patches open and run together until only the rim still glows
    const patches = lobes.map((o, i) => { const k = 0.24 + burnt * 0.62; return { x: o.x * k, y: heart.y + (o.y - heart.y) * k, r: (2 + o.r * 0.78) * burnt * (0.75 + hash(i, 33) * 0.5) }; });
    pass(1, 0, 0, c.late, patches);
    pass(0, 0, 0, darker(c.smoke, 0.3), patches);
    pass(-1.4, -0.5, -0.8, c.smoke, patches);
    return;
  }
  smoke(g, part(v, 0.36, 0.95), [...lobes, heart].map((o) => [o.x, o.y]), 7.6, c, v < 0.56 ? { edge: c.main, low: c.late } : v < 0.66 ? { low: c.late } : {});
}

// ---------- hits and works: each material breaks in its own way ----------
// Timing after the pixelfx library: a white first picture, out fast, then slowly away, and every piece shrinks instead of fading.

const part = (u, from, to) => Math.max(0, Math.min(1, (u - from) / (to - from)));
const fast = (u) => 1 - (1 - u) ** 3;
const over = (u) => (u >= 1 ? 1 : 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2); // shoots past its goal and settles
const on = (a, d, up = 0) => [Math.cos(a) * d, Math.sin(a) * d * SLANT - up]; // a place on the ground, seen at a slant
const star = (x, y, r, thin = 0.2) => shape(...Array.from({ length: 8 }, (_, i) => { const [a, d] = [i * 0.7854 - 1.5708, i % 2 ? r * thin : r]; return [x + Math.cos(a) * d, y + Math.sin(a) * d]; }));
const twinkle = (g, x, y, r, c) => { if (r > 0.3) { ink(g, star(x, y, r, 0.26), c.pale, 0.5, c.rim); } };
// The first pictures. Fire has its star; everything else opens in one of three ways, so that one sees at a glance what kind of blow it was.
const OPENING = 0.13;
function crack(g, u, r, c, flat = 0.8) { // sharp, for what is hard: long splinters that cross, no two alike
  if (u > OPENING) return;
  const k = r * (0.8 + u * 4);
  const blade = (m) => [[-0.5, 1.4, 0.17], [-0.05, 0.7, 0.13], [1.0, 0.5, 0.12], [2.35, 0.95, 0.16], [2.95, 0.6, 0.12], [4.35, 0.62, 0.13]].map(([a, far, w]) => {
    const at = (d, side) => [(Math.cos(a) * d - Math.sin(a) * side) * k, (Math.sin(a) * d + Math.cos(a) * side) * k * flat];
    return shape(at(-0.16, 0), at(0.2, -w * m), at(far * (0.45 + m * 0.55), 0), at(0.26, w * m));
  });
  for (const p of blade(1)) ink(g, p, c.rim, 0.9, c.rim);
  for (const [m, color] of [[1, c.main], [0.6, c.hot]]) for (const p of blade(m)) fill(g, p, color);
}
function drop(g, u, r, c) { // round, for what is wet: it swells into a low dome whose lip runs out over the ground
  if (u > OPENING) return;
  const [wide, tall] = [r * (0.82 + u * 5), r * (0.56 - u * 1.6)];
  const dome = (k, up = 0) => shape([-wide * 1.16 * k, r * 0.16 * k], [-wide * 0.86 * k, -r * 0.02 * k - up, -wide * 0.7 * k, -tall * 0.5 * k - up], [-wide * 0.42 * k, -tall * 1.12 * k - up, wide * 0.08 * k, -tall * k - up], [wide * 0.62 * k, -tall * 0.92 * k - up, wide * 0.74 * k, -tall * 0.4 * k - up], [wide * 0.9 * k, 0, wide * 1.2 * k, r * 0.18 * k], [0, r * 0.66 * k, -wide * 1.16 * k, r * 0.16 * k]);
  ink(g, dome(1), c.main, 0.9, c.rim);
  fill(g, dome(0.78, r * 0.03), c.mid);
  fill(g, ellipse(-wide * 0.26, -tall * 0.52, wide * 0.3, tall * 0.24), c.hot);
}
function bud(g, u, r, c, flat = 0.8) { // soft, for magic and for what is built: round petals push out of a bright heart
  if (u > OPENING) return;
  const k = r * (0.62 + u * 4.4);
  const petals = (m) => Array.from({ length: 6 }, (_, i) => {
    const [a, far] = [i * 1.047 + 0.35 + hash(i, 91) * 0.35, k * (0.62 + hash(i, 92) * 0.3)];
    const p = new Path2D();
    p.ellipse(Math.cos(a) * far * 0.62, Math.sin(a) * far * 0.62 * flat, far * 0.56 * m, k * 0.27 * m, Math.atan2(Math.sin(a) * flat, Math.cos(a)), 0, 7);
    return p;
  });
  for (const p of petals(1)) ink(g, p, c.rim, 0.9, c.rim);
  for (const p of petals(1)) fill(g, p, c.main);
  fill(g, ellipse(0, 0, k * 0.56, k * 0.56 * flat), c.main);
  for (const p of petals(0.66)) fill(g, p, c.hot);
  fill(g, ellipse(0, 0, k * 0.38, k * 0.38 * flat), c.hot);
}

function freeze(g, u, c) { // the ground freezes over in hard plates and crystals shoot up out of it
  const [open, gone] = [fast(part(u, 0, 0.24)), part(u, 0.62, 1)];
  const r = 20 * open * (1 - gone * 0.55);
  if (gone < 1) {
    ink(g, jagged(9, r, 0.84, 21, SLANT), c.floor, 0.7, c.rim);
    fill(g, jagged(9, r * 0.8, 0.8, 21, SLANT), c.pale);
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3; line(g, [on(a, r * 0.1), on(a, r * 0.52), on(a + (i % 2 ? 0.3 : -0.3), r * 0.78)], 0.7, c.rim); }
  }
  crack(g, u, 17, c);
  const shards = Array.from({ length: 13 }, (_, i) => ({ a: i * 2.4 + 0.4, d: 17 * Math.sqrt((i + 0.6) / 13), i })).sort((p, q) => Math.sin(p.a) * p.d - Math.sin(q.a) * q.d);
  for (const { a, d, i } of shards) {
    const up = over(part(u, 0.03 + d * 0.008, 0.2 + d * 0.008)) * (1 - part(u, 0.6 + hash(i, 3) * 0.14, 0.94));
    const [x, y] = on(a, d);
    if (up > 0.05 && !(c.breaks && u > 0.56)) crystal(g, x, y + 1, 4 + hash(i, 7) * 2, (16 - d * 0.45) * up, i % 3 ? c.main : c.mid, Math.cos(a) * d * 0.032);
    if (c.breaks && u > 0.56) { // glass doesn't melt: it bursts
      const v = part(u, 0.56, 1);
      const [k, m] = [3.2 * (1 - v), 3 + d * 0.3 + 16 * fast(v)];
      const [bx, by] = on(a, d + m, 7 * Math.sin(v * 3.1));
      if (k > 0.3) ink(g, shape([bx - k, by + k * 0.5], [bx + k * 0.3, by - k * 1.3], [bx + k, by + k * 0.7]), i % 2 ? c.mid : c.pale, 0.5, c.rim);
    }
  }
}

function splash(g, u, c) { // it lands in a crown and lies there as a puddle
  const [open, gone] = [fast(part(u, 0, 0.2)), part(u, 0.6, 1)];
  const r = 17 * open * (1 - gone);
  if (r > 0.5) {
    ink(g, soot(9, r, 0.84, 61, SLANT), c.main, 0.8, c.rim);
    g.save(); g.translate(-r * 0.05, -r * 0.05); fill(g, soot(9, r * 0.74, 0.84, 61, SLANT), c.mid); g.restore();
    for (let i = 0; i < 5; i++) { // bubbles come up and pop
      const v = (u * 2.6 + i * 0.37) % 1;
      const [x, y] = on(i * 2.4, r * 0.6);
      if (u > 0.2 && v < 0.8) { ink(g, ellipse(x, y, 0.6 + v * 2.1), c.pale, 0.45, c.rim); }
    }
  }
  drop(g, u, 13, c);
  const crown = part(u, 0.03, 0.36);
  if (crown > 0 && crown < 1) for (let i = 0; i < 8; i++) { // thin tongues round the rim, bent outward, with a bead on the tip
    const a = i * 0.785 + 0.3 + hash(i, 15) * 0.3;
    const h = Math.sin(crown * 3.14) * (8 + hash(i, 4) * 6);
    const [low, high] = [9 + crown * 4, 11 + crown * 9];
    const [l, r2, tip, bend] = [on(a - 0.24, low), on(a + 0.24, low), on(a, high, h), on(a, low + 0.6, h * 0.42)];
    ink(g, shape(l, [...bend, ...tip], [...bend, ...r2]), c.main, 0.7, c.rim);
    ink(g, ellipse(...tip, 1.5), c.mid, 0.5, c.rim);
  }
  for (let i = 0; i < 10; i++) { // drops on their way out, round ahead and pointed behind
    const v = part(u, 0.05, 0.42 + hash(i, 8) * 0.2);
    if (v <= 0 || v >= 1) continue;
    const a = i * 0.628 + hash(i, 5) * 0.5;
    const at = (t) => on(a, 8 + (12 + hash(i, 6) * 9) * t, Math.sin(t * 3.14) * (9 + hash(6, i) * 8));
    const [[x, y], [bx, by], k] = [at(v), at(Math.max(0, v - 0.14)), 2.4 * (1 - v * 0.6)];
    line(g, [[bx, by], [x, y]], k * 1.1 + 0.9, c.rim);
    line(g, [[bx, by], [x, y]], k * 0.7, c.main);
    if (c.sparkles && i % 2) twinkle(g, x, y, k * 2, c); else { ink(g, ellipse(x, y, k), c.main, 0.5, c.rim); fill(g, ellipse(x - k * 0.3, y - k * 0.3, k * 0.4), c.hot); }
  }
}

function slam(g, u, c) { // plates of ground jump up and dust rolls away from it
  crack(g, u, 23, c, SLANT);
  const gone = part(u, 0.7, 1);
  for (let i = 0; i < 9; i++) {
    const a = i * 0.698 + 0.2;
    const lift = Math.sin(part(u, 0.02, 0.5) * 3.14) * (4 + hash(i, 2) * 5);
    const k = (2.8 + hash(i, 9) * 1.6) * (1 - gone);
    const [x, y] = on(a, 8.5 + hash(i, 5) * 3 + u * 3, lift);
    if (k > 0.4) { fill(g, ellipse(...on(a, 10), k * 1.2, k * 0.6), c.dark); cel(g, shape([x - k * 1.3, y + k * 0.3], [x - k * 0.5, y - k * 0.9], [x + k * 1.2, y - k * 0.6], [x + k * 1.1, y + k * 0.5], [x - k * 0.3, y + k * 0.9]), c.main, k * 0.4, 0.55, c.dark); }
  }
  const out = fast(u);
  smoke(g, part(u, 0, 0.98), Array.from({ length: 17 }, (_, i) => { const a = i * 0.37 + hash(i, 1) * 0.3; return on(a, 7 + (12 + hash(i, 3) * 9) * out, out * 5 * hash(3, i)); }), 5.4, c);
}

function muzzle(g, u, c) { // out of a barrel that points to the right
  const v = part(u, 0.08, 1);
  smoke(g, v, Array.from({ length: 9 }, (_, i) => [4 + (5 + i * 3.2) * fast(v), (hash(i, 31) - 0.5) * (7 + 14 * fast(v))]), 6, c); // the smoke rolls after it
  if (u < 0.36) {
    const k = 0.72 + part(u, 0, 0.18) * 0.34 - part(u, 0.2, 0.36) * 0.5;
    const fan = (m) => shape([-2, -4 * m], [9 * m, -5 * m], [15 * m, -14 * m], [16 * m, -5 * m], [30 * m, -7 * m], [23 * m, -1.4 * m], [38 * m, 1], [22 * m, 3 * m], [28 * m, 9 * m], [15 * m, 6 * m], [12 * m, 14 * m], [7 * m, 5 * m], [-2, 4 * m]);
    ink(g, fan(k), c.main, 1.1, c.rim);
    fill(g, fan(k * 0.74), c.mid);
    fill(g, fan(k * 0.46), c.hot);
  }
}

function hit(g, u, c) { // a blow from the left: a lopsided star with one long ray, and splinters
  const k = 1 - part(u, 0.2, 0.75);
  if (k > 0) {
    const ray = (m) => shape([-9 * m, 0], [-3.4 * m, -2.6 * m], [-5 * m, -11 * m], [1.6 * m, -4 * m], [9 * m, -12 * m], [6 * m, -3 * m], [25 * m, 0.6 * m], [6 * m, 3 * m], [10 * m, 10 * m], [1.4 * m, 4 * m], [-4 * m, 12 * m], [-3.4 * m, 2.6 * m]);
    ink(g, ray(k), c.main, 1.2, c.rim);
    fill(g, ray(k * 0.62), c.hot);
  }
  const v = part(u, 0.1, 1);
  for (let i = 0; i < 6 && v > 0; i++) {
    const [a, far, m] = [(i - 2.5) * 0.42 + hash(i, 6) * 0.2, 9 + (13 + hash(i, 2) * 10) * fast(v), (1 - v) ** 0.7];
    const at = (d, s) => [Math.cos(a) * d - Math.sin(a) * s, Math.sin(a) * d + Math.cos(a) * s + v * v * 6];
    if (m > 0.1) ink(g, shape(at(far, -1.3 * m), at(far + 7 * m, 0), at(far, 1.3 * m), at(far - 4 * m, 0)), i % 2 ? c.mid : c.main, 0.7, c.rim);
  }
}

function poof(g, u, c) { // a pop, a wreath of cloud, and stars that fly out of it
  bud(g, u, 16, c);
  const v = part(u, 0.06, 1);
  if (u > OPENING) smoke(g, v, Array.from({ length: 13 }, (_, i) => { const a = i * 2.4; const d = (3 + 11 * fast(v)) * (0.35 + hash(i, 5) * 0.8); return [Math.cos(a) * d, Math.sin(a) * d * 0.74 - v * 8]; }), 6.6, c);
  for (let i = 0; i < 6; i++) { const [a, d] = [i * 1.047 + 0.4, 10 + 18 * fast(v)]; twinkle(g, Math.cos(a) * d, Math.sin(a) * d * 0.8 - v * 5, 4.4 * Math.sin(part(v, 0, 0.8) * 3.14) * (0.7 + hash(i, 3) * 0.5), c); }
}

function bloom(g, u, c) { // light opens on the ground like a flower, and its petals rise and turn
  const [open, gone] = [fast(part(u, 0, 0.3)), part(u, 0.45, 0.9)];
  if (gone < 1) for (let i = 0; i < 10; i++) {
    const a = i * 0.628;
    const [near, far, w] = [4 + gone * 15, 6 + 14 * open, 0.24 * (1 - gone)];
    if (far > near + 1) ink(g, shape(on(a, near), [...on(a - w, (near + far) / 2), ...on(a, far)], [...on(a + w, (near + far) / 2), ...on(a, near)]), i % 2 ? c.main : c.mid, 0.6, c.rim);
  }
  bud(g, u, 13, c, SLANT);
  for (let i = 0; i < 9; i++) {
    const v = part(u, 0.1 + hash(i, 3) * 0.16, 0.8 + hash(3, i) * 0.2);
    if (v <= 0 || v >= 1) continue;
    const [x, y] = on(i * 0.698 + v * 1.6, 7 + hash(i, 8) * 11, v * 24);
    const k = 2.9 * Math.sin(v * 3.14);
    if (i % 3) { const t = v * 5 + i; const [dx, dy] = [Math.cos(t) * k * 1.5, Math.sin(t) * k * 1.5]; ink(g, shape([x - dx, y - dy], [x - dy * 0.7, y + dx * 0.7, x + dx, y + dy], [x + dy * 0.7, y - dx * 0.7, x - dx, y - dy]), c.mid, 0.6, c.rim); } else twinkle(g, x, y, k * 1.5, c);
  }
}

function grow(g, u, c) { // roots run from the middle to the very edge, leaves open along them; round, as a Blessing reaches equally far to all sides
  const [out, gone] = [fast(part(u, 0.02, 0.42)), part(u, 0.62, 1)];
  const flat = (a, d) => [Math.cos(a) * d, Math.sin(a) * d];
  const roots = Array.from({ length: 12 }, (_, i) => {
    const [a, h, way] = [i * 0.5236 + hash(i, 71) * 0.2, hash(71, i), i % 2 ? 1 : -1];
    return { i, h, way, path: Array.from({ length: 15 }, (_, j) => { const t = (j / 14) * out; return flat(a + way * (Math.sin(t * 5.4 + h * 2) * 0.13 + Math.max(0, t - 0.72) * 1.1), 1.5 + t * 17.6); }) };
  });
  if (gone < 1) {
    for (const { path } of roots) { g.save(); ink(g, strand(path, 1.5 * (1 - gone), 0.4 * (1 - gone)), c.root, 0.36, c.rim); g.restore(); }
    for (const { i, h, way, path } of roots) for (let n = 0; n < 6; n++) {
      const open = part(out, 0.18 + n * 0.14, 0.34 + n * 0.14) * (1 - part(gone, n * 0.09, 0.45 + n * 0.11));
      if (open <= 0.05) continue;
      const [[x, y], [px, py]] = [path[Math.min(14, 3 + n * 2 + (n > 4 ? 1 : 0))], path[Math.min(13, 2 + n * 2)]];
      const turn = Math.atan2(y - py, x - px) + (n === 5 ? 0 : (n % 2 ? 1 : -1) * way * 0.95);
      const long = open * (n === 5 ? 4.4 : 2.7 + h * 1.2);
      const tip = [x + Math.cos(turn) * long, y + Math.sin(turn) * long];
      const side = (k) => [x + Math.cos(turn + k) * long * 0.62, y + Math.sin(turn + k) * long * 0.62];
      ink(g, shape([x, y], [...side(-0.75), ...tip], [...side(0.75), x, y]), (i + n) % 3 ? c.main : c.mid, 0.34, c.rim);
      fill(g, shape([x, y], [...side(-0.6), ...tip], [...side(-0.1), x, y]), c.pale);
    }
  }
  bud(g, u, 9, c, 1);
}

function dawn(g, u, c) { // light breaks over the ground in uneven rays, as far as it reaches
  const [out, gone] = [fast(part(u, 0, 0.34)), part(u, 0.32, 1)];
  if (gone >= 1) return;
  for (const [m, color] of [[1, c.main], [0.55, c.hot]]) for (let i = 0; i < 13; i++) {
    const [a, h] = [i * 0.483 + hash(i, 81) * 0.22, hash(81, i)];
    const [near, far, w] = [2 + 17 * gone, 20 * out * (i % 3 ? 0.4 + h * 0.4 : 1), (0.05 + h * 0.05) * m * (1 - gone * 0.7)];
    const at = (d, turn) => [Math.cos(a + turn) * d, Math.sin(a + turn) * d];
    if (far > near + 1) ink(g, shape(at(near, 0), at(near + (far - near) * 0.7, -w), at(far, 0), at(near + (far - near) * 0.7, w)), color, m === 1 ? 0.4 : 0.01, m === 1 ? c.rim : color);
  }
}

function wisp(g, u, c) { // what a flame leaves when it goes out: a thread of smoke that rises and curls over
  const [out, gone] = [fast(part(u, 0, 0.5)), part(u, 0.35, 1.02)];
  const thread = (foot, way, k) => Array.from({ length: 44 }, (_, j) => {
    const t = j / 43;
    const [stem, curl] = [Math.min(1, t / 0.55), part(t, 0.55, 1)];
    const [low, high, r] = [-22 * gone * k, -(6 + 24 * out) * k, 4.6 * out * k]; // the foot lets go of the ground
    const turn = curl * 5;
    const [x, y] = [foot + way * (Math.sin(stem * 4 + u * 2) * 2.4 + r * (1 - Math.cos(turn)) * (1 - curl * 0.45)), low + (high - low) * stem - r * Math.sin(turn) * (1 - curl * 0.45)];
    return [x, y, 2.7 * k * Math.sin(Math.min(1, 0.12 + t * 1.3) * 1.57) * (1 - curl * 0.62) * Math.min(1, u * 9) * (1 - gone) ** 0.7];
  });
  clouds(g, [], c, { wisps: thread(0, -1, 0.98) });
}

function gust(g, u, c) { // wind racing to the right in strokes that curl over at the end
  for (let i = 0; i < 6; i++) {
    const v = part(u, hash(i, 8) * 0.16 - 0.06, 0.66 + hash(8, i) * 0.34);
    if (v <= 0 || v >= 1) continue;
    const [side, tip, k] = [(i - 2.5) * 0.34, 5 + 29 * fast(v), Math.sin(v * 3.14)];
    const y = (x) => side * (6 + x * 0.55);
    const curl = side < 0 ? -1 : 1;
    const path = Array.from({ length: 12 }, (_, j) => { const t = j / 11; if (t < 0.6) { const x = Math.max(0, tip - 20 * k * (1 - t / 0.6)); return [x, y(x)]; } const a = ((t - 0.6) / 0.4) * 4.4; const r = 3.6 * k * (1 - (t - 0.6) * 1.2); return [tip + Math.sin(a) * r, y(tip) + curl * (Math.cos(a) * r - 3.6 * k)]; });
    line(g, path, 0.95 * k + 0.6, c.rim);
    line(g, path, 0.95 * k, i % 2 ? c.main : c.hot);
  }
}

function zap(g, u, c) { // a knot of small sharp bolts that jumps from picture to picture
  if (u > 0.86) return;
  const beat = Math.floor(u * 5);
  const k = 1 - part(u, 0.4, 0.95) * 0.6;
  for (let i = 0; i < 6; i++) {
    const [a, far] = [i * 1.047 + hash(i, beat + 40) * 0.8, (11 + hash(beat, i + 9) * 11) * k];
    const at = (d, turn) => [Math.cos(a + turn) * d, Math.sin(a + turn) * d * 0.85];
    ink(g, shape(at(2, -0.9), at(far * 0.45, -0.34), at(far * 0.52, 0.02), at(far, -0.12), at(far * 0.5, 0.3), at(far * 0.4, 0.02), at(2, 0.9)), c.main, 0.9, c.rim);
  }
  ink(g, jagged(6, 7.5 * k, 0.56, beat + 50, 0.9), c.mid, 0.6, c.rim);
  fill(g, jagged(6, 4.8 * k, 0.6, beat + 50, 0.9), c.hot);
}

const DUST = { rim: '#7d6248', main: '#b09070', mid: '#e8d6b6', hot: '#fffaf0', smoke: '#cdb491', pale: '#efe0c4', dark: '#6b4f38' };
/** These lie on the ground: the horde walks through them. */
export const LOW = new Set(['frost', 'glass', 'acid', 'gilt', 'heal', 'dawn']);
/** Every strip: how it is painted and in which colors. The tone of a blast is one of these, or fire, volt or dark. */
export const STRIPS = {
  frost: [freeze, { rim: '#2f7fae', floor: '#8fd4f0', main: '#7fd6f8', mid: '#b8ecff', pale: '#d8f5ff', hot: '#ffffff' }],
  glass: [freeze, { breaks: true, rim: '#5a3a9a', floor: '#b79af0', main: '#b77af0', mid: '#8fd8f2', pale: '#ece0ff', hot: '#ffffff' }],
  acid: [splash, { rim: '#3f5f14', main: '#8ed02a', mid: '#c4f04a', pale: '#eaffa0', hot: '#fbffe6' }],
  gilt: [splash, { sparkles: true, rim: '#8a5208', main: '#ffb41e', mid: '#ffd95a', pale: '#fff2b0', hot: '#fffdf0' }],
  slam: [slam, DUST],
  muzzle: [muzzle, { ...DUST, rim: '#7a2410', main: '#ff7a1e', mid: '#ffc83a', hot: '#fffbe0', smoke: '#8f8488', pale: '#c0b6b4', dark: '#40343a' }],
  hit: [hit, { rim: '#6b3a14', main: '#ffb43a', mid: '#e2b27a', hot: '#fffbe6' }],
  steel: [hit, { rim: '#3a4458', main: '#b4c4da', mid: '#e8f0fa', hot: '#ffffff' }],
  arrive: [poof, { rim: '#1f4f94', main: '#5fb2f4', hot: '#f2fbff', smoke: '#7fb4e4', pale: '#c4e6fb', dark: '#24406e' }],
  hex: [poof, { rim: '#5a1f70', main: '#d86af0', hot: '#fff0ff', smoke: '#c07ae0', pale: '#f0c0ff', dark: '#54246e' }],
  build: [poof, { ...DUST, rim: '#8a5208', main: '#ffd23a', pale: '#fff0b0', smoke: '#d8c09c' }],
  form: [bloom, { rim: '#8a4a08', main: '#ffb42e', mid: '#ffe06a', pale: '#fff6c8', hot: '#ffffff' }],
  heal: [grow, { rim: '#2f5f2a', root: '#8a6a3a', main: '#5cc040', mid: '#8fdc50', pale: '#d0f79a', hot: '#ffffff' }],
  dawn: [dawn, { rim: '#c98a1e', main: '#ffd45a', hot: '#fff8d8' }],
  wisp: [wisp, { smoke: '#8a7c7e', pale: '#b3a6a2', dark: '#372b30' }],
  gust: [gust, { rim: '#4f7f7c', main: '#bfe4dc', hot: '#ffffff' }],
  zap: [zap, { rim: '#4a3a9a', main: '#7fb4ff', mid: '#cfe4ff', hot: '#ffffff' }],
};

// ---------- on the ground ----------

const SLANT = 0.62;
/** Soot thrown out in tongues over singed ground, for a radius of 20. */
export function burn(g, n) {
  fill(g, soot(9, 20, 0.8, n * 7 + 1, SLANT), 'rgba(92,58,34,.42)');
  fill(g, soot(8, 14.6, 0.72, n * 7 + 2, SLANT), 'rgba(44,26,26,.62)');
  fill(g, soot(7, 8.4, 0.74, n * 7 + 3, SLANT), 'rgba(24,13,17,.7)');
  g.fillStyle = 'rgba(44,26,26,.62)';
  for (let i = 0; i < 6; i++) { // flecks beside it
    const [a, d] = [i * 1.05 + hash(i, n) * 0.8, 19 + hash(n, i) * 5];
    g.fill(ellipse(Math.cos(a) * d, Math.sin(a) * d * SLANT, 0.8 + hash(i, n + 4) * 1.1, 0.6 + hash(i, n + 4) * 0.6));
  }
}
/** The cracks that still glow in a burn, laid over it while it cools. */
export function embers(g, n) {
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047 + hash(i, n + 20) * 0.6;
    const at = (d, turn) => [Math.cos(a + turn) * d, Math.sin(a + turn) * d * SLANT];
    const crack = [at(2, 0), at(5.4, 0.22), at(8.6, -0.1), at(10.5 + hash(n, i) * 4, 0.12)];
    line(g, crack, 1.7, '#d8401c');
    line(g, crack.slice(0, 3), 0.8, '#ffd25a');
  }
}
// Where lightning ran into the ground: forks that bend sharply, each with a branch.
const forked = (n) => Array.from({ length: 6 }, (_, i) => {
  const a = i * 1.047 + hash(i, n + 80) * 0.7;
  const far = 17 + hash(n, i + 80) * 11;
  const at = (d, turn) => [Math.cos(a + turn) * d, Math.sin(a + turn) * d * SLANT];
  const k = i % 2 ? 1 : -1;
  return [[at(1, 0), at(far * 0.36, 0.3 * k), at(far * 0.46, -0.16 * k), at(far * 0.78, 0.16 * k), at(far, -0.04 * k)], [at(far * 0.46, -0.16 * k), at(far * 0.66, -0.36 * k), at(far * 0.84, -0.3 * k)]];
}).flat();
/** The mark of lightning, for a radius of 20. */
export function fork(g, n) {
  fill(g, soot(8, 10, 0.7, n * 7 + 5, SLANT), 'rgba(40,24,38,.6)');
  for (const f of forked(n)) line(g, f, 2.6, 'rgba(92,70,80,.34)');
  for (const f of forked(n)) line(g, f, 1.1, 'rgba(30,16,30,.85)');
}
export function forkGlow(g, n) { for (const f of forked(n)) { line(g, f, 1.5, '#8f7ae0'); line(g, f, 0.7, '#fff4b0'); } }
const STONES = [[-17, -4, 3.4], [-10.5, -8.6, 3], [-2, -10.6, 3.6], [7, -9.6, 2.8], [14.4, -6, 3.6], [18, 0.4, 2.8], [14, 6.6, 3.6], [5.6, 10.4, 3], [-4, 11, 3.8], [-12.6, 7.8, 3], [-18.4, 2.4, 2.6]];
/** What glows in the hole a Meteor leaves. */
export function craterGlow(g) {
  fill(g, jagged(8, 11.4, 0.84, 31, SLANT), '#e2461a');
  fill(g, jagged(8, 8.6, 0.8, 31, SLANT), '#ff9a2e');
  fill(g, jagged(7, 4.8, 0.76, 32, SLANT), '#ffe88a');
}
/** The hole itself: clods around a bowl, and the ground split open in steps around it. */
export function crater(g, n) {
  fill(g, soot(12, 29, 0.76, 41 + n, SLANT), 'rgba(92,58,34,.42)');
  fill(g, soot(11, 23, 0.74, 42 + n, SLANT), 'rgba(44,26,26,.62)');
  for (let i = 0; i < 7; i++) { // stone breaks in straight steps, wide at the hole and thin at the end
    const a = i * 0.898 + hash(i, n + 60) * 0.5;
    const far = 27 + hash(n, i + 60) * 12;
    const at = (d, side) => [Math.cos(a) * d - Math.sin(a) * side, (Math.sin(a) * d + Math.cos(a) * side) * SLANT];
    const k = i % 2 ? 1 : -1;
    ink(g, shape(at(13, -2.6), at(19, -1.6 + k * 2), at(20, -1.2 - k), at(far * 0.84, -0.6 + k * 1.6), at(far, k), at(far * 0.84, 0.8 + k * 1.6), at(20.6, 1.6 - k), at(19.6, 1.8 + k * 2), at(13, 2.6)), '#24131a', 0.55, '#9a8078');
  }
  for (const [x, y, r] of STONES.filter((s) => s[1] < 2)) rock(g, x, y, r, '#7d6a68');
  ink(g, jagged(9, 14.6, 0.88, 30, SLANT), '#4a3032', 0.8);
  fill(g, jagged(9, 12.4, 0.88, 30, SLANT), '#24131a');
}
export const craterFront = (g) => { for (const [x, y, r] of STONES.filter((s) => s[1] >= 2)) rock(g, x, y, r, '#8d7874'); }; // over the glow

// ---------- spells that fill a circle ----------
// Round, not squeezed like the rest on the ground: a spell reaches equally far to all sides, and its edge has to show how far.

const NEEDLES = 0.1; // seconds the needles take to the middle
const SNAP = 0.2; // until all plates lie
const CRACKS = 0.5; // how long before the end the ice shows cracks
/** Seconds the shards of a Freeze still fly after its end. */
export const SHATTER = 0.5;
/** Which picture of `iceField` shows `t` seconds after a Freeze has landed (below 0 before that) if it holds for `hold` seconds. */
export function icePicture(t, hold) {
  const step = (from, long, first, n) => first + Math.max(0, Math.min(n - 1, Math.floor(((t - from) / long) * n)));
  if (t < 0) return step(-NEEDLES, NEEDLES, 0, 3);
  if (t < SNAP) return step(0, SNAP, 3, 5);
  if (t < hold - CRACKS) return 8;
  return t < hold ? step(hold - CRACKS, CRACKS, 9, 3) : step(hold, SHATTER, 12, 6);
}
// A circle split into plates without gaps: each is what lies nearer to its own seed than to any other.
const laid = new Map(); // by radius: working them out takes longer than painting them
function plates(r) {
  if (laid.has(r)) return laid.get(r);
  const n = 30;
  const rim = Array.from({ length: 34 }, (_, i) => { const [a, d] = [(i / 34) * 6.2832, r * (0.95 + hash(i, 12) * 0.05)]; return [Math.cos(a) * d, Math.sin(a) * d]; });
  const first = Array.from({ length: n }, (_, i) => { const [a, d] = [i * 2.4 + hash(i, 13) * 0.5, r * 0.95 * Math.sqrt((i + 0.5) / n) + (hash(13, i) - 0.5) * r * 0.1]; return [Math.cos(a) * d, Math.sin(a) * d]; });
  const split = (seeds) => seeds.map(([x, y], i) => {
    let edge = rim;
    for (const [ox, oy] of seeds) {
      if (ox === x && oy === y) continue;
      const beyond = ([px, py]) => (px - (x + ox) / 2) * (ox - x) + (py - (y + oy) / 2) * (oy - y);
      edge = edge.flatMap((p, j) => {
        const q = edge[(j + 1) % edge.length];
        const [a, b] = [beyond(p), beyond(q)];
        const cut = a * b < 0 ? [[p[0] + ((q[0] - p[0]) * a) / (a - b), p[1] + ((q[1] - p[1]) * a) / (a - b)]] : [];
        return a <= 0 ? [p, ...cut] : cut;
      });
    }
    const at = [0, 1].map((k) => edge.reduce((sum, p) => sum + p[k], 0) / edge.length);
    return { i, edge, at, far: Math.hypot(...at) / r };
  });
  laid.set(r, split(split(first).map(({ at: [x, y], i }) => [x + (hash(i, 20) - 0.5) * r * 0.09, y + (hash(20, i) - 0.5) * r * 0.09]))); // once more around the middles, so that none is a mere sliver
  return laid.get(r);
}
const ICE = { rim: '#2b6f9e', low: '#5fb2da', faces: ['#7cc6e6', '#8fd2ee', '#6cbbdf'], light: '#d4f3ff' };
/** One of the 18 pictures of frozen ground, `r` wide to each side: needles, plates that snap shut, whole ice, cracks, shards. */
export function iceField(g, r, picture) {
  const shut = (picture - 2) / 6; // over 1 once all plates lie
  if (picture < 6) for (let i = 0; i < 17; i++) { // they race in from the edge, each with a few barbs
    const [a, long] = [(i / 17) * 6.2832 + hash(i, 14) * 0.24, (0.55 + hash(14, i) * 0.42) * r * Math.min(1, (picture + 1) / 3)];
    const at = (d, side) => [Math.cos(a) * (r - d) - Math.sin(a) * side, Math.sin(a) * (r - d) + Math.cos(a) * side];
    ink(g, shape(at(0, -2.4), at(long * 0.36, -1.1), at(long * 0.46, -5), at(long * 0.52, -0.9), at(long, 0), at(long * 0.7, 0.8), at(long * 0.62, 4.2), at(long * 0.56, 1), at(0, 2.4)), i % 3 ? ICE.light : ICE.low, 0.6, ICE.rim);
  }
  if (picture < 3) return;
  const v = (picture - 11) / 6.6; // over 0 once it breaks
  for (const { i, edge, at: [x, y], far } of plates(r)) {
    const face = ICE.faces[i % 3];
    if (v > 0) { // every plate breaks along its cracks, and the pieces shrink as they fly
      edge.forEach((p, j) => {
        const q = edge[(j + 1) % edge.length];
        if (Math.hypot(q[0] - p[0], q[1] - p[1]) < r * 0.07) return; // splinters nobody would see
        const [mx, my, h] = [(x + p[0] + q[0]) / 3, (y + p[1] + q[1]) / 3, hash(i, j + 15)];
        const [k, out, turn] = [(1 - v) ** 0.8 * 0.94, 1 + fast(v) * (0.1 + h * 0.2), (h - 0.5) * 2.6 * v];
        const up = Math.sin(v * 3.14) * (3 + h * 9);
        const put = ([px, py]) => { const [dx, dy] = [(px - mx) * k, (py - my) * k]; return [mx * out + dx * Math.cos(turn) - dy * Math.sin(turn), my * out - up + dx * Math.sin(turn) + dy * Math.cos(turn)]; };
        ink(g, shape(put([x, y]), put(p), put(q)), j % 3 ? face : ICE.light, 0.55, ICE.rim);
      });
      continue;
    }
    const k = Math.max(0, over(part(shut, (1 - far) * 0.42, (1 - far) * 0.42 + 0.5))); // from the edge to the middle
    if (k < 0.05) continue;
    const plate = (m, dx = 0) => shape(...edge.map(([px, py]) => [x + (px - x) * k * m + dx, y + (py - y) * k * m + dx]));
    fill(g, plate(1.01), ICE.rim);
    fill(g, plate(0.92), ICE.light);
    fill(g, plate(0.86, 0.5), face);
    if (picture < 9 && i % 3 === 0) for (const d of [0, 2.2]) line(g, [[x - 2.6 + d, y + 1.8], [x + 0.6 + d, y - 1.8]], d ? 0.5 : 0.9, ICE.light); // it shines
    const split = (picture - 8) / 3;
    if (split > 0) edge.forEach(([px, py], j) => { // the cracks along which it will break
      const long = j % 2 ? 0 : Math.min(1, split * 1.5 - hash(i, j + 16) * 0.5);
      if (long > 0) line(g, [[x, y], [x + (px - x) * long * 0.5 + (hash(j, i) - 0.5) * 2, y + (py - y) * long * 0.5], [x + (px - x) * long, y + (py - y) * long]], 0.5 + split * 0.4, ICE.rim);
    });
  }
}
/** Crystals that stand on the edge of a Freeze, their foot at 0,0. `n` is 0 to 2. */
export function rime(g, n) {
  const [a, b] = [ICE.faces[1], '#b4e6fa'];
  if (n !== 1) crystal(g, -2.2, 0, 3.4, 7, a, -0.42);
  if (n !== 2) crystal(g, 2.3, 0.2, 3.2, 6, a, 0.5);
  crystal(g, 0, 0.6, 4.6, [12, 9.6, 11][n], b, [0.06, -0.16, 0.2][n]);
}

/** How far a Firestorm has rolled from its middle to its edge, 0 to 1, `t` seconds after it has landed (below 0 before that). */
export const rolled = (t) => { const k = part(t, -0.3, 0.22); return k * k * (3 - 2 * k); };
/** Scorched ground under a Firestorm, `r` wide to each side: black earth with embers in patches. `beat` is 0 to 2; `cool` is 0 while it burns and 3 once nothing glows. */
export function stormFloor(g, r, beat, cool = 0) {
  const edge = (k, color) => fill(g, around(40, (a, i) => { const d = r * k * (0.94 + hash(i, 17) * 0.08); return [Math.cos(a) * d, Math.sin(a) * d]; }), color);
  edge(1, '#231418');
  edge(0.93, '#3a2022');
  const spots = Array.from({ length: 24 }, (_, i) => ({ a: i * 2.4 + 0.9, d: r * 0.74 * Math.sqrt((i + 0.3) / 24), wide: r * (0.13 + hash(i, 18) * 0.13) * [1, 1.08, 0.94][(beat + i) % 3], i }));
  for (const [m, color] of [[1, cool > 2 ? '#4b3032' : '#5e2320'], [0.62, '#b8401a'], [0.3, '#ff9d2a']].slice(0, Math.max(1, 3 - cool))) for (const { a, d, wide, i } of spots) { // one layer after the other, so the patches run together
    if (m < 1 && i % 2) continue; // half of them only smoulder: red devils have to stand out
    g.save();
    g.translate(Math.cos(a) * d, Math.sin(a) * d);
    g.rotate((hash(i, 21) - 0.5) * 0.7);
    fill(g, around(8, (t, j) => { const k = wide * m * (0.78 + hash(j, i + 22) * 0.44); return [Math.cos(t) * k * 1.35, Math.sin(t) * k * 0.62]; }), color);
    g.restore();
  }
}
/** Where smaller fires burn, `r` wide to each side: black earth, and on it, once all of the black lies, patches that glow. `beat` is 0 to 2. */
export const charred = (g, r) => { fill(g, soot(9, r * 1.06, 0.84, 51, 0.88), 'rgba(44,24,24,.5)'); fill(g, soot(10, r * 0.96, 0.86, 52, 0.88), '#231418'); };
export function smolder(g, r, beat) {
  const n = Math.max(3, Math.min(12, Math.round(r / 3)));
  const spots = Array.from({ length: n }, (_, i) => ({ a: i * 2.4 + 0.5, d: r * 0.68 * Math.sqrt((i + 0.3) / n), wide: Math.min(5.4, r * 0.3) * (0.7 + hash(i, 26) * 0.5) * [1, 1.1, 0.92][(beat + i) % 3], i }));
  for (const [m, color] of [[1, '#6e2620'], [0.64, '#c8461a'], [0.32, '#ff9d2a']]) for (const { a, d, wide, i } of spots) {
    if (m < 1 && i % 3 === 2) continue;
    const [x, y] = [Math.cos(a) * d, Math.sin(a) * d * 0.86];
    fill(g, around(8, (t, j) => { const k = wide * m * (0.78 + hash(j, i + 27) * 0.44); return [x + Math.cos(t) * k * 1.35, y + Math.sin(t) * k * 0.66]; }), color);
  }
}
// The outlines of three flames, foot at 0,0: a tall one with a lick on each side, one with two tips, a squat one that loses its tip. `s` is where the wind has them.
const FLAMES = [
  (s, h) => shape([-3.8, 0.4], [-7, -4.6, -4.6 + s * 0.3, -9.4], [-3.4, -7.6, -2.6, -6.4], [-3, -12, 1 + s, -19 * h], [1.2 + s * 0.4, -13, 3, -9], [4, -9.6, 5 + s * 0.6, -12], [7, -4.6, 3.8, 0.4], [0, 1.8, -3.8, 0.4]),
  (s, h) => shape([-4.2, 0.4], [-6.8, -5, -3 + s * 0.8, -14.4 * h], [-2.6, -9.6, -0.6, -7.2], [0.4, -9, 3.4 + s, -12.4 / h], [3.4, -8, 4.8, -5], [6.2, -2, 4, 0.4], [0, 1.8, -4.2, 0.4]),
  (s, h) => shape([-4.6, 0.4], [-7.4, -3, -5.4 + s * 0.4, -7.6], [-4, -5.6, -3, -5.2], [-2.4, -8.6, 0.2 + s * 0.8, -11.4 * h], [0.6, -7.6, 2.6, -5.8], [4, -6.6, 5.6 + s * 0.4, -8.6], [7, -3, 4.4, 0.4], [0, 1.9, -4.6, 0.4]),
];
/** A flame of a Firestorm. `n` and `beat` are 0 to 2. */
export function flame(g, n, beat) {
  const [s, h] = [[-1.7, 0.4, 1.9][beat], [0.96, 1.08, 1][beat]];
  ink(g, FLAMES[n](s, h), '#f4511a', 0.8, '#6e1f10');
  for (const [m, color] of [[0.7, '#ff9a22'], [0.42, '#ffe88c']]) { g.save(); g.scale(m, m * 0.96); fill(g, FLAMES[n](s, h), color); g.restore(); }
  if (n === 2) { const [x, y] = [0.4 + s * 1.3, -14.4 * h - beat]; ink(g, shape([x - 1.3, y + 1], [x - 1.4, y - 1, x + s * 0.4, y - 3], [x + 1.8, y - 0.6, x + 1.2, y + 1], [x, y + 2, x - 1.3, y + 1]), '#ff9a22', 0.6, '#6e1f10'); }
}

// The gold piece of a Golden curse. Pressed into the road it is dull, and the light falls the other way: into a hollow.
const COIN = { rim: '#6e3f08', edge: '#e8a01e', face: '#ffc93c', low: '#c9801a', light: '#fff0a8', deep: '#7a4a0c' };
const PRINT = { rim: '#4a2c10', edge: '#bf8420', face: '#855a1a', low: '#5a3a12', light: '#ffce58', deep: '#3a230c' };
function coin(g, r, c) {
  const pressed = c === PRINT ? -1 : 1;
  const ring = (k, dent = 0) => around(44, (a, i) => { const d = r * k * (i % 2 ? 1 - dent : 1); return [Math.cos(a) * d, Math.sin(a) * d]; });
  ink(g, ring(0.985, 0.03), c.edge, 1.1, c.rim); // milled
  ink(g, ring(0.86), c.low, 0.5, c.rim);
  g.save();
  g.clip(ring(0.86));
  g.translate(r * 0.022 * pressed, r * 0.03 * pressed);
  fill(g, ring(0.86), c.face);
  g.restore();
  for (let i = 0; i < 26; i++) { const [a, long] = [(i / 26) * 6.2832 + hash(i, 101) * 0.1, 0.04 + hash(101, i) * 0.05]; line(g, [[Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8], [Math.cos(a + (hash(i, 102) - 0.5) * 0.12) * r * (0.8 - long), Math.sin(a) * r * (0.8 - long)]], r * 0.02, c.low); } // worn letters
  const s = r / 40;
  g.save();
  g.scale(s, s);
  const bone = (m) => { g.save(); g.rotate(m * 0.62); ink(g, shape([-27, -2.2], [-31, -6.4, -26, -6.6], [-23, -6, -22, -2.4], [22, -2.4], [23, -6, 26, -6.6], [31, -6.4, 27, -1], [31, 5, 26, 5], [23, 5, 22, 1.8], [-22, 1.8], [-23, 5, -26, 5], [-31, 5, -27, -2.2]), c.edge, 1, c.rim); g.restore(); };
  g.translate(0, 5);
  bone(1);
  bone(-1);
  g.translate(0, -5);
  const head = shape([-9, 9], [-18, 7, -17, -3], [-17, -20, 0, -20.5], [17, -20, 17, -3], [18, 7, 9, 9], [8.4, 18], [3, 20, 0, 19.6], [-3, 20, -8.4, 18]);
  ink(g, head, c.low, 1.6, c.rim);
  g.save();
  g.clip(head);
  g.translate(-1.8 * pressed, -2.2 * pressed);
  fill(g, head, c.edge);
  g.restore();
  line(g, pressed > 0 ? [[-12.6, -8], [-10, -13.6], [-4.6, -16.6]] : [[12.8, -8], [10, -13.6], [4.6, -16.8]], 1.8, c.light);
  for (const m of [-1, 1]) fill(g, shape([m * 2.8, 0.6], [m * 3.6, -6, m * 8.6, -5.8], [m * 14, -4.4, m * 12, 2], [m * 8.4, 6.4, m * 2.8, 0.6]), c.deep); // it scowls
  fill(g, shape([-2.4, 8.4], [-0.4, 3.4], [2.6, 8.2], [0.2, 7.2]), c.deep);
  for (const x of [-5, -1.7, 1.7, 5]) line(g, [[x, 12], [x * 0.96, 18.4]], 1, c.deep);
  g.restore();
  g.lineCap = 'round';
  g.lineWidth = r * 0.03;
  g.strokeStyle = c.light;
  for (const [from, to] of pressed > 0 ? [[3.5, 4.3], [4.45, 4.6]] : [[0.4, 1.3], [1.45, 1.6]]) { const p = new Path2D(); p.arc(0, 0, r * 0.925, from, to); g.stroke(p); }
  g.lineCap = 'butt';
}
/** The coin on its way down, `r` wide to each side: on its edge, half turned, nearly flat. `n` is 0 to 2. */
export function coinFall(g, r, n) {
  const [flat, thick] = [[0.14, 0.42, 0.78][n], r * [0.14, 0.13, 0.09][n]];
  g.save();
  g.rotate([0.5, 0.24, 0.05][n]);
  const side = shape(...Array.from({ length: 21 }, (_, i) => { const a = (i / 20) * 3.1416; return [Math.cos(a) * r, Math.sin(a) * r * flat + thick]; }), [-r, 0], [r, 0]);
  ink(g, side, COIN.low, 1.4, COIN.rim);
  for (let i = 1; i < 20; i++) { const a = (i / 20) * 3.1416; line(g, [[Math.cos(a) * r, Math.sin(a) * r * flat], [Math.cos(a) * r, Math.sin(a) * r * flat + thick]], 0.7, COIN.rim); }
  g.scale(1, flat);
  coin(g, r, COIN);
  g.restore();
}
const FLAKES = 0.4;
/** Seconds from the blow of a Golden curse until its print is gone. */
export const PRINT_LIFE = 1.5;
/** Which picture of `goldPrint` shows `t` seconds after the coin has landed. */
export const printPicture = (t) => (t < 0.07 ? 0 : t < PRINT_LIFE - FLAKES - 0.2 ? 1 : t < PRINT_LIFE - FLAKES ? 2 : 3 + Math.max(0, Math.min(4, Math.floor(((t - PRINT_LIFE + FLAKES) / FLAKES) * 5))));
/** One of the 8 pictures of what a Golden curse leaves, `r` wide to each side: the coin itself, its print in the road, the print with cracks, gold leaf that comes off. */
export function goldPrint(g, r, picture) {
  if (picture < 3) coin(g, r, picture ? PRINT : COIN);
  const v = (picture - 2) / 5.6;
  for (const { i, edge, at: [x, y], far } of plates(r)) {
    if (picture === 2) edge.forEach(([px, py], j) => { if (hash(i, j + 103) > 0.45) { const [qx, qy] = edge[(j + 1) % edge.length]; line(g, [[px, py], [(px + qx) / 2 + (hash(j, i) - 0.5) * 2, (py + qy) / 2], [qx, qy]], 0.8, PRINT.deep); } });
    if (picture < 3) continue;
    const k = Math.max(0, 1 - part(v, (1 - far) * 0.3, 0.62 + (1 - far) * 0.38)); // the leaf comes off from the edge inwards
    if (k < 0.08) continue;
    const [turn, up, h] = [(hash(i, 104) - 0.5) * 2.4 * (1 - k), (1 - k) * (8 + hash(104, i) * 14), hash(i, 105)];
    const thin = 1 - Math.abs(Math.sin((1 - k) * (3 + h * 3))) * 0.7; // it flutters
    const put = ([px, py], m) => { const [dx, dy] = [(px - x) * k ** 0.6 * m, (py - y) * k ** 0.6 * m * thin]; return [x * (1 + (1 - k) * 0.12) + dx * Math.cos(turn) - dy * Math.sin(turn), y - up + dx * Math.sin(turn) + dy * Math.cos(turn)]; };
    ink(g, shape(...edge.map((p) => put(p, 0.95))), [COIN.edge, COIN.face, COIN.low][i % 3], 0.6, COIN.rim);
    if (i % 2) fill(g, shape(...edge.slice(0, 3).map((p) => put(p, 0.7))), COIN.light);
  }
}

const DOOR = { rim: '#1c2440', iron: '#66779c', shine: '#a9b9d8', wood: ['#7a5240', '#6b4636', '#855c47'], glow: '#8fdcff', hot: '#eafaff' };
const DOOR_STEPS = [[-0.4, 0], [-0.34, 1], [-0.28, 2], [-0.1, 3], [-0.05, 4], [0, 5], [0.04, 6]]; // when each picture starts: lines of light, the doors, the fall
/** Seconds after a Banish until its doors slam shut, and until nothing is left of them. */
export const [DOOR_SLAM, DOOR_LIFE] = [0.52, 0.95];
/** Which picture of `trapdoor` shows `t` seconds after a Banish has struck (below 0 before that). It closes the way it opened. */
export function doorPicture(t) {
  if (t < DOOR_SLAM - 0.09) return DOOR_STEPS.reduce((n, [from, picture]) => (t >= from ? picture : n), 0);
  if (t < DOOR_SLAM) return 5 - Math.min(2, Math.floor((t - DOOR_SLAM + 0.09) / 0.03));
  return t < DOOR_LIFE - 0.16 ? 2 : t < DOOR_LIFE - 0.08 ? 1 : 0;
}
/** One of the 7 pictures of the doors a Banish opens in the ground, `r` wide to each side: two of light, shut, three on the way down, open. */
export function trapdoor(g, r, picture) {
  const ring = (k) => ellipse(0, 0, r * k);
  if (picture < 2) { // light runs along the seam and round the edge
    const far = picture ? 1 : 0.55;
    for (const [w, color] of [[3.4, DOOR.rim], [2, DOOR.glow], [0.8, DOOR.hot]]) {
      g.lineWidth = w;
      g.strokeStyle = color;
      for (const from of [-1.5708, 1.5708]) { const p = new Path2D(); p.arc(0, 0, r * 0.97, from - 1.5708 * far, from + 1.5708 * far); g.stroke(p); }
      line(g, [[0, -r * 0.97], [r * 0.03, -r * 0.4], [-r * 0.02, r * 0.3], [0, r * 0.97]], w, color);
    }
    return;
  }
  ink(g, ring(0.985), DOOR.iron, 1.2, DOOR.rim);
  for (let i = 0; i < 14; i++) { const a = i * 0.4488 + 0.2; ink(g, ellipse(Math.cos(a) * r * 0.93, Math.sin(a) * r * 0.93, r * 0.025), DOOR.shine, 0.3, DOOR.rim); } // rivets
  const wide = r * 0.87;
  ink(g, ring(0.87), '#141c3c', 0.8, DOOR.rim);
  g.save();
  g.clip(ring(0.87));
  if (picture > 2) { // a shaft, its far wall in sight, and light that licks up from below
    for (let row = 0; row < 4; row++) for (let i = -5; i < 6; i++) { const [w, h] = [wide * 0.24, wide * 0.17]; ink(g, shape(...[[0, 0], [w, 0], [w, h], [0, h]].map(([dx, dy]) => [(i + (row % 2) * 0.5) * w + dx, -wide + row * h + dy])), ['#2b3a70', '#24315f', '#33457f'][(i + 7 + row) % 3], 0.5, '#141c3c'); }
    for (const [k, color] of [[1, '#2c62c4'], [0.76, '#5fb2f4'], [0.5, '#c8f0ff']]) {
      const tips = [-0.86, -0.5, -0.12, 0.3, 0.72].map((x, i) => [x * wide, wide * (0.42 - k * 0.6 + x * x * 0.34 - [0.02, 0.2, 0.06, 0.24, 0.04][i] * k)]);
      const foot = (i) => [((i - 2.5) / 2.5) * wide * 1.1, wide * (0.66 - k * 0.42 + Math.abs(i - 2.5) * 0.05)];
      fill(g, shape([-wide * 1.2, wide * 1.2], foot(0), ...tips.flatMap(([x, y], i) => { const [fx, fy] = foot(i + 1); return [[x - wide * 0.17, y + wide * 0.2, x + wide * 0.05, y], [x + wide * 0.02, fy, fx, fy]]; }), [wide * 1.2, wide * 1.2]), color); // it curls like a slow fire
    }
  }
  if (picture < 6) for (const s of [-1, 1]) { // each door hangs on the outer edge and drops
    const tilt = [0, 0.75, 1.15, 1.4][picture - 2];
    const at = (u, y) => [s * (wide - u * Math.cos(tilt)), y + u * Math.sin(tilt) * 0.3]; // `u` is how far from the hinge
    const inner = (y) => Math.max(0, wide - Math.sqrt(Math.max(0, wide * wide - y * y))); // where the round edge cuts it off
    const leaf = shape(...Array.from({ length: 13 }, (_, i) => { const y = (i / 6 - 1) * wide; return at(inner(y), y); }), at(wide - 0.5, wide), at(wide - 0.5, -wide));
    ink(g, leaf, DOOR.wood[0], 1, DOOR.rim);
    g.save();
    g.clip(leaf);
    for (let i = 0; i < 7; i++) { const [y, h] = [(i / 3.5 - 1) * wide, wide / 3.5]; ink(g, shape(at(0, y), at(wide, y), at(wide, y + h), at(0, y + h)), DOOR.wood[(i + (s > 0 ? 1 : 0)) % 3], 0.6, '#3b241e'); if (i % 2) line(g, [at(wide * 0.3, y + h * 0.4), at(wide * 0.7, y + h * 0.5)], 0.4, '#4d3028'); }
    for (const u of [0.42, 0.95]) ink(g, shape(at(wide * (u - 0.07), -wide), at(wide * (u + 0.05), -wide), at(wide * (u + 0.05), wide), at(wide * (u - 0.07), wide)), DOOR.iron, 0.6, DOOR.rim);
    g.restore();
    if (picture < 4) { g.lineWidth = 2.4; for (const [w, color] of [[2.6, DOOR.rim], [1.2, DOOR.shine]]) { g.lineWidth = w; g.strokeStyle = color; g.stroke(ellipse(...at(wide * 0.72, s * wide * 0.16), wide * 0.1 * Math.cos(tilt), wide * 0.11)); } } // a ring to pull it by
  }
  g.restore();
  if (picture === 2) for (const [w, color] of [[2.2, DOOR.rim], [1, DOOR.glow]]) line(g, [[0, -wide], [0, wide]], w, color);
}

/** Seconds the brush takes to paint the circle of a Fury, and to wear off. */
export const [BRUSH, WORN] = [0.28, 0.4];
/** Which picture of `warPaint` shows `t` seconds after a Fury has begun, with `left` to go. */
export const paintPicture = (t, left) => (left < WORN ? 5 + Math.max(0, Math.min(3, Math.floor((1 - left / WORN) * 4))) : Math.max(0, Math.min(4, Math.floor((t / BRUSH) * 5))));
/** One of the 9 pictures of the circle of a Fury, `r` wide to each side: slashed onto the ground stroke by stroke (0 to 4 whole), then worn away. */
export function warPaint(g, r, picture) {
  const n = 6;
  const [drawn, worn] = [Math.min(1, (picture + 1) / 5) * (n + 0.5), Math.max(0, picture - 4) / 4.4];
  for (let i = 0; i < n; i++) {
    const [h, o] = [hash(i, 111), hash(111, i)];
    const [from, long, fat] = [(i / n) * 6.2832 - 1.9 + h * 0.16, (6.2832 / n) * (1.26 + o * 0.2), r * (0.074 + h * 0.03)];
    const b = Math.min(1, Math.max(0, drawn - i) / 1.4);
    if (!b) continue;
    // A quick slash is flatter than the circle: it starts a little outside, cuts in and flies off again.
    const at = (t, side) => { const [turn, d] = [from + long * t, r * (0.985 - 0.075 * Math.sin(Math.min(1, t) * 3.1416) + 0.05 * (t - 0.5)) + side]; return [Math.cos(turn) * d, Math.sin(turn) * d]; };
    const hairs = 6; // side by side, each runs dry somewhere else
    const bands = Array.from({ length: hairs }, (_, j) => {
      const [u, v] = [hash(j, i + 112), hash(i + 112, j)];
      const [start, end] = [0.02 + (j / hairs) * 0.05 + u * 0.03 + worn * (0.5 + v * 0.7), b * (0.8 + v * 0.22)];
      return end - start < 0.05 ? null : { start, end, side: (j / (hairs - 1) - 0.5) * fat, wide: (fat / hairs) * (0.72 + u * 0.25), j };
    }).filter(Boolean);
    const band = ({ start, end, side, wide }, grow) => {
      const steps = Array.from({ length: 9 }, (_, m) => m / 8);
      const thin = (t) => (t < 0.62 ? 1 : 1 - ((t - 0.62) / 0.38) ** 1.4 * 0.9) * wide + grow;
      const spot = (t, m) => at(start + (end - start) * t, side + m * thin(t));
      return shape(...steps.map((t) => spot(t, -1)), ...steps.slice().reverse().map((t) => spot(t, 1)));
    };
    for (const o of bands) fill(g, band(o, 0.75), '#5c110e');
    for (const o of bands) fill(g, band(o, 0), ['#c9241b', '#d63322', '#b81d17'][(o.j + i) % 3]);
    for (const { start, end, side, j } of bands) if (j % 2) { // where the paint is thin the ground shows
      const m = start + (end - start) * (0.5 + hash(j, i + 116) * 0.25);
      if (end - m > 0.1) line(g, [at(m, side + fat * 0.08), at(m + (end - m) * 0.5, side + fat * 0.1), at(end * 0.98, side + fat * 0.08)], 0.55, '#7a1812');
    }
    for (let j = 0; j < 4 && b === 1 && worn < 0.3; j++) { // flung off the brush, along the way it went
      const [x, y] = at(0.98 + hash(j, i + 113) * 0.2, (hash(i, j + 114) - 0.3) * fat * 1.6);
      const d = r * (0.008 + hash(i + j, 115) * 0.012);
      g.save();
      g.translate(x, y);
      g.rotate(from + long + 1.5708);
      ink(g, shape([-d * 2.4, 0], [0, -d * 1.3, d * 1.2, -d * 0.5], [d * 1.8, 0, d * 1.2, d * 0.5], [0, d * 1.3, -d * 2.4, 0]), '#c9241b', 0.5, '#5c110e');
      g.restore();
    }
  }
}

// ---------- the Blizzard tower ----------
// Its freeze reaches twice as far as the spell and comes every few seconds, so most of the ground stays in sight.

const WAVE = 0.42; // seconds until its wave is at the edge
/** How far the wave of a Blizzard has come `t` seconds after it broke loose: 1 is the edge of its reach, and it counts on from there. */
export const swept = (t) => t / WAVE;
/** Which picture of `frostPatch` shows with `left` seconds of the frost to go; below 0 it flies apart. */
export const patchPicture = (left) => (left > 0.4 ? 0 : left > 0 ? 1 : 2 + Math.max(0, Math.min(3, Math.floor((-left / SHATTER) * 4))));
/** A patch of frost on the ground, about 16 wide to each side: a few of the plates of a Freeze, only smaller. `n` is 0 to 3; of its 6 pictures the first is whole, the second has cracks, then it flies apart. */
export function frostPatch(g, n, picture) {
  const v = Math.max(0, picture - 1) / 4.5;
  const all = plates(46);
  const [sx, sy] = all[[3, 7, 5, 10][n]].at;
  const near = all.slice().sort((p, q) => Math.hypot(p.at[0] - sx, p.at[1] - sy) - Math.hypot(q.at[0] - sx, q.at[1] - sy)).slice(0, [5, 4, 6, 5][n]);
  const [mx, my] = [0, 1].map((k) => near.reduce((sum, o) => sum + o.at[k], 0) / near.length);
  const small = ([x, y]) => [(x - mx) * 0.62, (y - my) * 0.5];
  const cells = near.map(({ i, edge, at }) => ({ i, edge: edge.map(small), at: small(at) }));
  if (!v) for (const { i, at: [x, y], edge } of cells) { // it creeps on over the ground in thin needles
    const far = Math.hypot(x, y);
    if (far < 3) continue;
    const reach = Math.max(...edge.map(([px, py]) => (px * x + py * y) / far));
    for (const lean of [-0.42, 0.05, 0.5]) { const a = Math.atan2(y, x) + lean; const d = reach * (0.86 - Math.abs(lean) * 0.2); const long = 3 + hash(i, lean * 50 + 140) * 4.5; const at = (f, w) => [Math.cos(a) * (d + f) - Math.sin(a) * w, Math.sin(a) * (d + f) + Math.cos(a) * w]; ink(g, shape(at(-4, -1.1), at(long, 0), at(-4, 1.1)), ICE.light, 0.5, ICE.rim); }
  }
  for (const { i, edge, at: [x, y] } of cells) {
    const h = hash(i, n + 133);
    const face = ICE.faces[i % 3];
    if (v) { // each plate in two or three pieces
      for (let j = 0; j < edge.length; j += 2) {
        const piece = [[x, y], edge[j], edge[(j + 1) % edge.length], ...(j + 2 <= edge.length ? [edge[(j + 2) % edge.length]] : [])];
        const [px, py] = [0, 1].map((k) => piece.reduce((sum, o) => sum + o[k], 0) / piece.length);
        const [k, out, turn, up] = [(1 - v) ** 0.8 * 0.92, 1 + fast(v) * (0.3 + h * 0.5), (hash(j, i) - 0.5) * 3 * v, Math.sin(v * 3.14) * (2 + hash(i, j) * 7)];
        ink(g, shape(...piece.map(([ax, ay]) => { const [dx, dy] = [(ax - px) * k, (ay - py) * k]; return [px * out + dx * Math.cos(turn) - dy * Math.sin(turn), py * out - up + dx * Math.sin(turn) + dy * Math.cos(turn)]; })), j % 4 ? ICE.light : face, 0.5, ICE.rim);
      }
      continue;
    }
    const plate = (m, d = 0) => shape(...edge.map(([px, py]) => [x + (px - x) * m + d, y + (py - y) * m + d]));
    ink(g, plate(1), ICE.rim, 0.6, ICE.rim);
    fill(g, plate(0.88), ICE.light);
    fill(g, plate(0.78, 0.35), face);
    if (picture) for (let j = i % 2; j < edge.length; j += 2) line(g, [[x, y], [(x + edge[j][0]) / 2 + (hash(j, i) - 0.5) * 1.6, (y + edge[j][1]) / 2], edge[j]], 0.7, ICE.rim);
    else if (h > 0.4) line(g, [[x - 1.8, y + 1], [x + 0.6, y - 1.2]], 0.7, ICE.light);
  }
}
/** Flat chips of ice for the edge of its reach, 13 long, that lie across 0,0. `n` is 0 to 2. */
export function rimSliver(g, n) {
  for (const [x, long, tall, tip] of [[[-3.4, 6, 2.6, 1.4], [3, 4.6, 1.8, -1]], [[-1, 9, 2.2, -1.8]], [[-4.2, 3.6, 1.7, 0.8], [2, 6.6, 2.8, 1.6]]][n]) {
    const [l, t] = [long / 2, tall / 2];
    ink(g, shape([x - l, t * 0.3], [x - l * 0.4 + tip * 0.3, -t], [x + l * 0.7 + tip * 0.2, -t * 0.7], [x + l, t * 0.2], [x + tip, t]), ICE.faces[1], 0.55, ICE.rim);
    fill(g, shape([x - l * 0.7, 0], [x - l * 0.3 + tip * 0.3, -t * 0.65], [x + l * 0.55, -t * 0.4]), '#ffffff');
  }
}
/** A piece of the wave: a sheaf of ice that breaks out of the ground, its foot at 0,0 and about 17 high. `n` is 0 to 2. */
export function waveSpike(g, n) {
  const spikes = [[[-4.6, 8, -0.5], [4.4, 9.4, 0.46], [-1.6, 14, -0.14], [1.6, 17, 0.12]], [[4.8, 7, 0.6], [-4, 11, -0.4], [2, 13, 0.24], [-0.8, 16, -0.05]], [[-5, 7, -0.62], [-2.6, 12, -0.28], [4, 11, 0.42], [0.8, 18, 0.06]]][n];
  spikes.forEach(([x, h, lean], i) => {
    const [tx, ty] = [x + Math.sin(lean) * h, -Math.cos(lean) * h];
    ink(g, shape([x - 2.1, 0.6], [x * 0.7 + tx * 0.3 - 2.3, ty * 0.45], [tx, ty], [x * 0.7 + tx * 0.3 + 1.7, ty * 0.4], [x + 2.1, 0.6]), ICE.faces[i % 2 ? 1 : 0], 0.7, ICE.rim);
    fill(g, shape([x - 1.4, 0], [x * 0.7 + tx * 0.3 - 1.6, ty * 0.45], [tx, ty], [x * 0.8 + tx * 0.2 - 0.1, 0]), ICE.light);
  });
}
/** A streak of wind that bends round 0,60 and curls up at its head, which is on the right. `n` is 0 to 2. */
export function windStreak(g, n) {
  const [from, to, curl, wide] = [[-0.36, 0.2, 5, 1.3], [-0.26, 0.24, 3.8, 1.05], [-0.42, 0.12, 4.4, 1.15]][n];
  const spine = Array.from({ length: 16 }, (_, i) => { const a = from + (to - from) * (i / 15); return [Math.sin(a) * 60, 60 - Math.cos(a) * 60]; });
  const [hx, hy] = spine.at(-1);
  const inward = n === 1 ? -1 : 1; // now it curls towards the tower, now away from it
  for (let i = 1; i <= 16; i++) { const [a, d] = [to - 1.5708 * inward + inward * i * 0.3, curl * (1 - i / 24)]; const [ox, oy] = [hx - Math.sin(to) * curl * inward, hy + Math.cos(to) * curl * inward]; spine.push([ox + Math.cos(a) * d, oy + Math.sin(a) * d]); }
  const side = (grow, s) => spine.map(([x, y], i) => { const [px, py] = spine[Math.max(0, i - 1)]; const [qx, qy] = spine[Math.min(spine.length - 1, i + 1)]; const far = Math.hypot(qx - px, qy - py) || 1; const w = (wide * Math.sin(Math.min(1, (i + 0.4) / 12) * 1.5708) * (1 - (i / spine.length) ** 3 * 0.8) + grow) * s; return [x - ((qy - py) / far) * w, y + ((qx - px) / far) * w]; });
  for (const [grow, color] of [[0.6, '#4a94bd'], [0, '#f6fdff']]) fill(g, shape(...side(grow, 1), ...side(grow, -1).reverse()), color);
}
/** A snowflake, 3 wide to each side. */
export function snowflake(g) {
  for (const [w, color] of [[1.7, '#3f86b0'], [0.7, '#ffffff']]) for (let i = 0; i < 3; i++) {
    const a = i * 1.0472 + 0.26;
    const [dx, dy] = [Math.cos(a), Math.sin(a)];
    line(g, [[-dx * 3.2, -dy * 3.2], [dx * 3.2, dy * 3.2]], w, color);
    for (const s of [-1, 1]) line(g, [[s * (dx * 2.6 - dy * 0.85), s * (dy * 2.6 + dx * 0.85)], [s * dx * 1.7, s * dy * 1.7], [s * (dx * 2.6 + dy * 0.85), s * (dy * 2.6 - dx * 0.85)]], w * 0.75, color);
  }
}

// ---------- out of the sky ----------

/** The falling rock, 12 wide to each side, with its fire behind it. It comes from the upper right, as 90 to 150. */
export function meteor(g, beat) {
  g.save();
  g.rotate(0.54);
  const w = [0, 1.6, -1.4][beat];
  const tail = (k, long) => shape([-13 * k, 2], [-15 * k, -14, -9 * k + w, -24 * long], [-7 * k, -19 * long], [-5 * k - w, -46 * long], [-0.5 * k, -31 * long], [3 * k + w, -64 * long], [6 * k, -30 * long], [10 * k - w, -40 * long], [15 * k, -14, 13 * k, 2], [0, 14 * k, -13 * k, 2]);
  ink(g, tail(1.12, 1), '#e8461a', 1, '#7a2410');
  fill(g, tail(0.9, 0.78), '#ff9a26');
  fill(g, tail(0.62, 0.55), '#ffe884');
  g.restore();
  const stone = shape([-11, -3], [-8.6, -9.4], [-1.4, -11.8], [6.6, -9.8], [11.2, -3.4], [10.4, 4.6], [4.6, 10.6], [-3.6, 11.4], [-10, 6.2]);
  cel(g, stone, '#6b4a4c', 3.2, 1);
  for (const crack of [[[-10, 2], [-5, 0], [-3, 5], [1, 6.4]], [[-3, 5], [-4.4, 10]], [[1, -11], [0, -6], [4.4, -3], [4, 2], [9.6, 4]], [[-5, 0], [-6, -5]]]) { line(g, crack, 1.9, '#d8401c'); line(g, crack, 0.8, '#ffd25a'); }
}

/** A stroke of lightning that ends on 0,0 and comes from 34,-130. */
export function bolt(g, kind) {
  const n = 7;
  const spine = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; const off = i && i < n ? (i % 2 ? 1 : -1) * (6 + hash(i, kind + 70) * 5) : 0; return [34 * (1 - t) + off, -130 * (1 - t) + (i && i < n ? (hash(kind, i) - 0.5) * 8 : 0)]; });
  const path = (pts, wide) => shape(...pts.map(([x, y], i) => [x - wide * Math.sin(((i + 0.6) / pts.length) * 3), y]), ...pts.slice(0, -1).reverse().map(([x, y], i) => [x + wide * Math.sin(((pts.length - i - 0.4) / pts.length) * 3), y + 1]));
  const forks = [[2, 24, 26], [4, -20, 24]].map(([i, dx, dy]) => { const [x, y] = spine[i]; return [[x, y], [x + dx * 0.4, y + dy * 0.5], [x + dx * 0.36, y + dy * 0.62], [x + dx, y + dy]]; });
  for (const f of forks) ink(g, path(f, 2.6), '#ffd23a', 1.1, '#4a3a9a');
  ink(g, path(spine, 5.2), '#ffd23a', 1.4, '#4a3a9a');
  for (const [p, wide] of [...forks.map((f) => [f, 0.9]), [spine, 2]]) fill(g, path(p, wide), '#fffbe2');
}

/** What flies about, each about 1 across: a chip of whatever broke, a coin, a plank, a leaf, a splinter of ice, or a spark of light. */
export const CRUMBS = {
  chip(g, color) { ink(g, shape([-0.6, -0.1], [-0.1, -0.6], [0.6, -0.2], [0.3, 0.5], [-0.4, 0.4]), color, 0.24); },
  coin(g, color) { ink(g, ellipse(0, 0, 0.8, 0.66), color, 0.2, '#8a5208'); fill(g, ellipse(-0.12, -0.12, 0.42, 0.32), lighter(color, 0.6)); },
  plank(g, color) { ink(g, shape([-1, -0.26], [0.86, -0.34], [1, 0.22], [-0.9, 0.3]), color, 0.2); line(g, [[-0.7, 0], [0.6, -0.06]], 0.12, darker(color, 0.5)); },
  shard(g, color) { ink(g, shape([-0.7, 0.5], [-0.1, -1], [0.7, 0.3]), color, 0.24, '#2b6f9e'); fill(g, shape([-0.45, 0.3], [-0.1, -0.7], [0, 0.25]), '#ffffff'); },
  leaf(g, color) { ink(g, shape([-0.95, 0], [-0.1, -0.8, 0.95, 0], [-0.1, 0.8, -0.95, 0]), color, 0.2); line(g, [[-0.7, 0], [0.6, 0]], 0.12, darker(color, 0.5)); },
  spark(g, color) { ink(g, star(0, 0, 1.1, 0.26), color, 0.16, darker(color, 0.6)); fill(g, star(0, 0, 0.6, 0.3), '#ffffff'); },
};
