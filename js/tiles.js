// The six-sided tiles of the big map: where they lie and what touches what. Used by the maker of the land (art/world.js) and by its painters.
// A tile is a number, counted along the rows from the top left corner of the picture, EDGE past the land. Every other column sits half a tile lower.
export const R = 13; // from the middle to a corner, in units
const H = R * Math.sqrt(3);
const [X0, Y0] = [-200, -200];
export const COLS = 71;
export const ROWS = 43;
export const TILES = COLS * ROWS;

export const middle = (t) => { const i = t % COLS; return [X0 + i * R * 1.5, Y0 + (Math.floor(t / COLS) + (i % 2) / 2) * H]; };
/** The tile a point lies in; past the edge of the picture, the nearest one. */
export function tileAt(x, y) {
  const c = Math.round((x - X0) / (R * 1.5));
  let [best, least] = [0, Infinity];
  for (let i = Math.max(0, Math.min(COLS - 1, c - 1)); i <= Math.max(0, Math.min(COLS - 1, c + 1)); i++) {
    const j = Math.max(0, Math.min(ROWS - 1, Math.round((y - Y0) / H - (i % 2) / 2)));
    const [u, v] = middle(j * COLS + i);
    const d = (u - x) ** 2 + (v - y) ** 2;
    if (d < least) [best, least] = [j * COLS + i, d];
  }
  return best;
}
/** The six tiles around one, clockwise from the lower right; -1 where the picture ends. Side `n` lies between corner `n` and the next. */
export const around = (t) => {
  const [i, j] = [t % COLS, Math.floor(t / COLS)];
  const low = i % 2;
  return [[1, low], [0, 1], [-1, low], [-1, low - 1], [0, -1], [1, low - 1]].map(([u, v]) => (i + u < 0 || i + u >= COLS || j + v < 0 || j + v >= ROWS ? -1 : (j + v) * COLS + i + u));
};
export const corner = (t, n, size = 1) => { const [x, y] = middle(t); const a = (n * Math.PI) / 3; return [x + Math.cos(a) * R * size, y + Math.sin(a) * R * size]; };
/** The outlines around all tiles for which `has(t)` holds, as closed lines. */
export function rims(has) {
  const next = new Map();
  const key = ([x, y]) => `${Math.round(x * 2)},${Math.round(((y - Y0) * 2) / H)}`; // corners lie on whole numbers of these
  for (let t = 0; t < TILES; t++) if (has(t)) around(t).forEach((q, n) => { if (q < 0 || !has(q)) { const a = corner(t, n); next.set(key(a), [a, key(corner(t, (n + 1) % 6))]); } });
  const loops = [];
  while (next.size) {
    const loop = [];
    for (let k = next.keys().next().value; next.has(k);) { const [p, to] = next.get(k); next.delete(k); loop.push(p); k = to; }
    loops.push(loop);
  }
  return loops;
}
/** All tiles that hang together, as lists. */
export function pieces(has) {
  const seen = new Set();
  const out = [];
  for (let t = 0; t < TILES; t++) {
    if (!has(t) || seen.has(t)) continue;
    const piece = [t];
    seen.add(t);
    for (const p of piece) for (const q of around(p)) if (q >= 0 && has(q) && !seen.has(q)) { seen.add(q); piece.push(q); }
    out.push(piece);
  }
  return out;
}
/** The cheapest way over tiles from `a` to the first for which `there(t)` holds; `cost(t)` for stepping on one. */
export function path(a, there, cost) {
  const [best, from] = [new Map([[a, 0]]), new Map()];
  const open = new Set([a]);
  while (open.size) {
    let t = -1;
    for (const q of open) if (t < 0 || best.get(q) < best.get(t)) t = q;
    open.delete(t);
    if (there(t)) { const way = [t]; while (from.has(way[0])) way.unshift(from.get(way[0])); return way; }
    for (const q of around(t)) { if (q < 0) continue; const d = best.get(t) + cost(q); if (d < (best.get(q) ?? Infinity)) { best.set(q, d); from.set(q, t); open.add(q); } }
  }
  return null;
}
