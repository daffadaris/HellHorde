// Where everything lies on the big map: the tiles of the land, the road with its places, the rivers and the countries, all made by art/world.js.
// In units; LAND is always on the screen and the picture goes on EDGE past it.
import { hash, shape } from './paint.js';
import { TILES, middle, rims, tileAt } from './tiles.js';
import { WORLD } from './world.js';

export const LAND = { w: 960, h: 540 };
export const EDGE = 200;

const curve = (pts) => { // through all the points, ten steps from each to the next, for lines that wind
  const out = [];
  pts.forEach((b, i) => {
    if (i === pts.length - 1) return;
    const [a, c, d] = [pts[Math.max(0, i - 1)], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    for (let n = 0; n < 10; n++) { const t = n / 10; out.push(b.map((v, k) => 0.5 * (2 * v + (c[k] - a[k]) * t + (2 * a[k] - 5 * v + 4 * c[k] - d[k]) * t * t + (3 * v - a[k] - 3 * c[k] + d[k]) * t ** 3))); }
  });
  return [...out, pts.at(-1)];
};
export const wobble = (pts, k, salt = 0) => pts.map(([x, y], i) => [x + (hash(i, salt) - 0.5) * k, y + (hash(salt, i) - 0.5) * k]);
/** Moves a line sideways by `by(i)`, to the right of the way it runs. */
export const beside = (pts, by) => pts.map(([x, y], i) => {
  const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]];
  const n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [x - ((b[1] - a[1]) / n) * by(i), y + ((b[0] - a[0]) / n) * by(i)];
});

// The road through all the land. A third number marks a place for a battle; js/maps.js says which battle stands where (`spot`).
// Places without a battle yet are only road, but nothing is painted on them, so a new battle needs no new picture here.
const WAY = WORLD.way;
const STOPS = WAY.flatMap(([, , stop], i) => (stop ? [i] : []));
/** The places for battles in the order of the road, counted from 1. */
export const spotAt = (n) => { const [x, y] = WAY[STOPS[n - 1]]; return { x, y }; };
export const SPOTS = STOPS.length;
export const way = curve(WAY.map(([x, y]) => [x, y]));
/** The road from one place to another further on. */
export const road = (from, to) => way.slice(STOPS[from - 1] * 10, STOPS[to - 1] * 10 + 1);

/** What a tile is: see `kinds` in art/world.js. */
export const { kinds } = WORLD;
const every = Array.from({ length: TILES }, (_, t) => t);
export const isLand = (t) => kinds[t] !== '~' && kinds[t] !== 'i';
/** One path around all tiles for which `has(t)` holds. */
export const outline = (has) => rims(has).reduce((all, pts) => { all.addPath(shape(...pts)); return all; }, new Path2D());
export const land = outline(isLand);

// x, y and half the width. The first springs from the jaws of the Mouth, the second falls from the ring of stones.
export const { rivers } = WORLD;
export const near = (pts, x, y) => Math.min(...pts.map((p) => Math.hypot(p[0] - x, p[1] - y) - (p[2] ?? 0)));
export const bridges = WORLD.bridges.map(([from, to]) => ({ from, to })); // wherever the road crosses water

/** The country of a tile, in the order of the road. The last one is the home that hell never reached. */
export const ownerOf = (t) => Number(WORLD.owners[t]);
export const HOME = 7;
/** The country past the Mouth of Hell, black until the Mouth is won. */
export const FAR = 6;
export const farTiles = every.filter((t) => isLand(t) && ownerOf(t) === FAR);
export const outlines = Array.from({ length: HOME + 1 }, (_, c) => outline((t) => isLand(t) && ownerOf(t) === c));
const probe = document.createElement('canvas').getContext('2d');
export const inside = (path, x, y) => probe.isPointInPath(path, x, y);
/** Whether a point lies on land, `gap` units from the sea. */
export const dry = (x, y, gap = 0) => [[0, 0], [gap, 0], [-gap, 0], [0, gap], [0, -gap]].every(([u, v]) => inside(land, x + u, y + v));
const countryAt = (x, y) => ownerOf(tileAt(x, y));

/** What each of the battles at `spots` frees: the tiles of its country, shared with the other battles there by which is nearer. */
export const shares = (spots) => {
  const homes = spots.map((p) => countryAt(p.x, p.y));
  const tiles = spots.map(() => []);
  for (const t of every) {
    if (!isLand(t)) continue;
    const [x, y] = middle(t);
    let [best, least] = [-1, Infinity];
    spots.forEach((p, i) => { const d = Math.hypot(p.x - x, p.y - y); if (homes[i] === ownerOf(t) && d < least) [best, least] = [i, d]; });
    if (best >= 0) tiles[best].push(t);
  }
  return tiles.map((own, i) => { const has = new Set(own); return { country: homes[i], tiles: own, path: outline((t) => has.has(t)) }; });
};
