// Turns functions of a point into outlines. Used by the painter of the battle maps (map.js) and the maker of the big map (world.js).

// Outlines of everywhere `f` is above 0, as closed loops with the inside on the right hand (marching squares).
// `box` is the part of the plane to look at, sampled every `step` units. `hard` edges are chipped straight like rock, the others run round like turf.
export function trace(f, hard, box, step = 2) {
  const pad = step * 8;
  const [w, h] = [(box.x1 - box.x0 + pad * 2) / step + 1, (box.y1 - box.y0 + pad * 2) / step + 1].map(Math.floor);
  const v = new Float32Array(w * h).fill(-1); // the rim stays outside, so every loop closes beyond the picture
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) v[y * w + x] = f(x * step + box.x0 - pad, y * step + box.y0 - pad);
  const next = new Map();
  const WAYS = { 1: 'TL', 2: 'RT', 3: 'RL', 4: 'BR', 5: 'TLBR', 6: 'BT', 7: 'BL', 8: 'LB', 9: 'TB', 10: 'RTLB', 11: 'RB', 12: 'LR', 13: 'TR', 14: 'LT' };
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) {
    const k = y * w + x;
    const ways = WAYS[(v[k] > 0) + (v[k + 1] > 0) * 2 + (v[k + w + 1] > 0) * 4 + (v[k + w] > 0) * 8] ?? '';
    const edge = { T: k * 2, B: (k + w) * 2, L: k * 2 + 1, R: (k + 1) * 2 + 1 };
    for (let i = 0; i < ways.length; i += 2) next.set(edge[ways[i]], edge[ways[i + 1]]);
  }
  const at = (key) => {
    const [a, b] = [key >> 1, (key >> 1) + (key & 1 ? w : 1)];
    const t = v[a] / (v[a] - v[b]);
    return [((a % w) + (key & 1 ? 0 : t)) * step + box.x0 - pad, (Math.floor(a / w) + (key & 1 ? t : 0)) * step + box.y0 - pad];
  };
  const loops = [];
  while (next.size) {
    const loop = [];
    for (let key = next.keys().next().value; next.has(key);) { loop.push(at(key)); const to = next.get(key); next.delete(key); key = to; }
    const area = loop.reduce((sum, [x, y], i) => { const [u, z] = loop[(i + 1) % loop.length]; return sum + x * z - u * y; }, 0) / 2;
    if (Math.abs(area) > 9) loops.push(hard ? fewer(loop, 1) : round(fewer(loop, 0.45)));
  }
  return loops;
}
// The same loop without the points that lie closer than `far` to the line between their neighbors.
export function fewer(loop, far) {
  const keep = (a, b) => {
    const [[ax, ay], [bx, by]] = [loop[a], loop[b % loop.length]];
    const l = Math.hypot(bx - ax, by - ay);
    let [most, at] = [far, 0];
    for (let i = a + 1; i < b; i++) { const [x, y] = loop[i]; const d = l < 0.01 ? Math.hypot(x - ax, y - ay) : Math.abs((x - ax) * (by - ay) - (y - ay) * (bx - ax)) / l; if (d > most) [most, at] = [d, i]; }
    return at ? [...keep(a, at), ...keep(at, b)] : [loop[a]];
  };
  const half = loop.length >> 1;
  return [...keep(0, half), ...keep(half, loop.length)];
}
export const round = (loop) => loop.flatMap(([x, y], i) => { // corners become curves between the middles of the sides
  const [[ax, ay], [bx, by]] = [loop.at(i - 1), loop[(i + 1) % loop.length]];
  return [0.12, 0.37, 0.63, 0.88].map((t) => { const [p, q, r] = [(1 - t) ** 2 / 2, (1 - t) * t * 2 + (1 - t) ** 2 / 2 + t * t / 2, t * t / 2]; return [ax * p + x * q + bx * r, ay * p + y * q + by * r]; });
});
