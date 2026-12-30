// The whole world: six continents in one sea, seen from far up in the same small tiles as the big map. All but the first lie in shadow until they are made.
import { MAPS } from './maps.js';
import { ellipse, fbm, hash, ink, shape, smooth } from './paint.js';
import { banner, seaRock } from './props.js';
import { hold, steer } from './camera.js';
import { coastline, lighthouse, reef } from './seasights.js';
import { worldLife } from './worldlife.js';
import { kingdom } from './kingdom.js';
import { BOATS, LIGHT, REEF, SEA, ZARATAN, paintLand } from './land.js';
import { LANDMARKS } from './landmarks.js';
import { isOpen } from './progress.js';
import { R, middle, pieces, rims } from './tiles.js';
import { EDGE, LAND, isLand, spotAt, way } from './realm.js';

const SCALE = 0.42; // of the Homeland here, beside its own map
const AT = [20, 109]; // where the corner of its map lies
const GROWN = 1.12; // its sights are a little larger here, or they could not be told apart
export const STRAIT = 20; // water between two continents, at least
// The locked continents, in the order they open, each with a shape and colors of its own: `ground` holds spots [color, x, y]. They are made of ovals [x, y, half the width, half the height] with a rough edge. The lock hangs at `lock`.
const SHADE = 'rgba(12,14,58,.48)'; // the shadow that lies over them
export const LOCKED = [
  { name: 'in the south', lock: [404, 402], ground: [['#e8c56c', 300, 400], ['#e8c56c', 390, 388], ['#d9ad58', 460, 392], ['#c3b04e', 410, 430], ['#c3b04e', 520, 405], ['#5f9a3e', 445, 445], ['#a8b04c', 450, 485], ['#c98d4e', 440, 515], ['#6fa844', 540, 482]], blobs: [[360, 404, 106, 46], [444, 410, 68, 46], [454, 448, 58, 42], [448, 484, 38, 32], [440, 506, 20, 18], [514, 402, 26, 16], [534, 408, 20, 10], [540, 480, 13, 30]] }, // Africa, The Burning Sands: broad above, narrow below, a horn and one long island
  { name: 'in the east', lock: [716, 384], ground: [['#b9b566', 640, 350], ['#93ad58', 740, 345], ['#a3bd9a', 830, 338], ['#e2c078', 612, 425], ['#d3a659', 700, 385], ['#d99a4a', 708, 440], ['#79b04a', 785, 385], ['#4f9445', 800, 440], ['#e59db0', 912, 378], ['#4f9445', 886, 440], ['#4f9445', 766, 510], ['#4f9445', 636, 504]], blobs: [[730, 366, 136, 42], [652, 362, 66, 42], [610, 418, 26, 32], [634, 432, 22, 22], [708, 420, 38, 26], [708, 452, 22, 30], [708, 480, 10, 18], [788, 402, 52, 36], [790, 434, 19, 24], [802, 458, 10, 18], [846, 340, 30, 18], [872, 326, 14, 18], [915, 364, 11, 22], [906, 392, 16, 11], [886, 440, 12, 20], [766, 510, 24, 9], [636, 504, 17, 11]] }, // Asia: the largest, with India, Indochina and islands along its east
  { name: 'in the west', lock: [792, 122], ground: [['#e9f1f2', 716, 86], ['#5f8f55', 760, 88], ['#87ad4e', 850, 110], ['#e9f1f2', 895, 100], ['#cf8a55', 755, 140], ['#d9b264', 785, 170], ['#4c9244', 800, 205], ['#3f8a45', 860, 232], ['#8fae4c', 842, 285], ['#6fb04c', 896, 180], ['#6fb04c', 728, 238]], blobs: [[756, 108, 46, 42], [730, 94, 28, 16], [790, 132, 54, 32], [850, 102, 40, 34], [892, 122, 28, 24], [838, 156, 10, 20], [774, 164, 24, 24], [790, 190, 13, 24], [812, 210, 16, 10], [846, 226, 38, 26], [878, 238, 36, 22], [854, 258, 34, 28], [842, 284, 17, 28], [728, 238, 17, 9], [896, 180, 16, 8]] }, // the Americas: two halves and a thin bridge of land
  { name: 'in the north', lock: [606, 180], ground: [['#e9f1f2', 610, 74], ['#5a8a55', 586, 108], ['#5a8a55', 640, 112], ['#86b84e', 575, 180], ['#6fa04c', 625, 175], ['#d2b75c', 505, 222], ['#b9bd58', 580, 235], ['#d8c07c', 644, 232], ['#6cb04e', 472, 146], ['#d8c07c', 542, 285]], blobs: [[570, 184, 60, 30], [618, 184, 42, 34], [506, 218, 38, 30], [540, 190, 34, 22], [574, 218, 14, 22], [588, 242, 11, 20], [600, 260, 14, 10], [640, 214, 22, 24], [644, 238, 12, 16], [584, 100, 19, 27], [610, 77, 28, 10], [637, 96, 11, 18], [636, 134, 14, 30], [470, 134, 12, 22], [474, 160, 19, 15], [542, 285, 17, 12]] }, // Old Europe: small and torn, with three legs into the sea
  { name: 'at the North Pole', lock: [416, 34], ground: [['#f3f8f9', 260, 10], ['#d3e6ee', 360, 30], ['#f3f8f9', 440, 20], ['#b7d5e3', 452, 76], ['#d3e6ee', 560, 10], ['#f3f8f9', 640, 20], ['#f3f8f9', 120, 62], ['#d3e6ee', 200, 0], ['#f3f8f9', 400, -80]], blobs: [[410, -26, 200, 92], [560, -24, 110, 70], [200, -14, 130, 60], [446, 62, 30, 26], [456, 84, 17, 20], [250, 46, 30, 14], [690, 16, 28, 15], [120, 62, 18, 11]] }, // a long shelf of ice
];

// ---------- tiles ----------

// All in units of this view. The tiles are those of the big map, made small, and go on past its edges.
const [X0, Y0] = middle(0);
export const [WIDE, HIGH] = [R * 1.5 * SCALE, R * Math.sqrt(3) * SCALE];
const here = ([x, y]) => [AT[0] + x * SCALE, AT[1] + y * SCALE];
/** All tiles of a list that hang together, as lists. */
export function clumps(tiles) {
  const left = new Map(tiles.map((p) => [`${p[2]},${p[3]}`, p]));
  const out = [];
  for (const [key, p] of left) {
    left.delete(key);
    const clump = [p];
    for (const [, , i, j] of clump) for (const [u, v] of [[0, 1], [0, -1], [-1, 0], [1, 0], ...(i % 2 ? [[-1, 1], [1, 1]] : [[-1, -1], [1, -1]])]) { const k = `${i + u},${j + v}`; if (left.has(k)) { clump.push(left.get(k)); left.delete(k); } }
    out.push(clump);
  }
  return out;
}
const inland = ({ blobs }, i, x, y) => {
  let rough; // the edge is as rough on a large oval as on a small one
  return blobs.some(([u, v, w, h]) => { const d = 1 - Math.hypot((x - u) / w, (y - v) / h); return d > -0.45 && d + ((rough ??= fbm(x + i * 300 + 500, y + 500, 26)) - 0.5) * Math.min(0.9, 26 / Math.min(w, h)) > 0; });
};
/** Tells of a point whether nothing of `tiles` lies within `gap` of it. Only what is nearby is looked at. */
function clear(tiles, gap) {
  const key = (x, y) => Math.floor(x / gap) * 1000 + Math.floor(y / gap);
  const cells = new Map();
  for (const p of tiles) { const k = key(...p); if (cells.has(k)) cells.get(k).push(p); else cells.set(k, [p]); }
  return (x, y) => [-1001, -1000, -999, -1, 0, 1, 999, 1000, 1001].every((d) => (cells.get(key(x, y) + d) ?? []).every(([u, v]) => Math.hypot(u - x, v - y) > gap));
}
/** Works out all tiles, with `reach` of sea above and below and `aside` to the sides. Only done when the view is first seen: a page that goes straight into a battle has no use for them. */
export function chart(reach = EDGE, aside = EDGE) {
  const [left, top] = [-2 * Math.ceil((aside + here([X0, 0])[0]) / WIDE / 2), -Math.ceil((reach + here([0, Y0])[1]) / HIGH)];
  const every = []; // [x, y, column, row]
  for (let i = left; i * WIDE + here([X0, 0])[0] < LAND.w + aside; i++) for (let j = top; j * HIGH + here([0, Y0])[1] < LAND.h + reach; j++) every.push([here([X0, 0])[0] + i * WIDE, here([0, Y0])[1] + (j + Math.abs(i % 2) / 2) * HIGH, i, j]);
  const homeland = pieces(isLand).filter((piece) => piece.filter((t) => { const [x, y] = middle(t); return x > -40 && x < 1000 && y > -40 && y < 580; }).length > piece.length * 0.7).flat(); // other land that only shows at the edge of its map is left out
  const homes = homeland.map((t) => here(middle(t)));
  const shores = [];
  LOCKED.forEach((c, i) => { // each keeps its distance from those before it
    const free = clear([...homes, ...shores.flat()], STRAIT + HIGH);
    shores.push(clumps(every.filter(([x, y]) => inland(c, i, x, y) && free(x, y))).filter((clump) => clump.length > 5).flat());
  });
  // No lakes: water that doesn't reach the open sea is filled up.
  const dry = new Set(shores.flat());
  const [, ...lakes] = clumps(every.filter((p) => !dry.has(p))).sort((a, b) => b.length - a.length);
  for (const lake of lakes) if (lake.length < 40) shores.find((own) => own.some(([x, y]) => Math.hypot(x - lake[0][0], y - lake[0][1]) < HIGH * 1.1))?.push(...lake);
  return { every, homeland, homes, shores, reach, aside };
}
const [R_W, W_OPTS] = [R * SCALE, { passes: 3, step: 3.6 * SCALE, crag: 6.5 * SCALE, scale: 22 * SCALE }];
const CORNERS = [[2, 0], [1, 1], [-1, 1], [-2, 0], [-1, -1], [1, -1]];
/** Traces closed hex-edge boundary loops around a list of `[x, y, i, j]` tiles. */
function rimsOf(tiles) {
  const has = new Set(tiles.map(([, , i, j]) => `${i},${j}`));
  const next = new Map();
  for (const [x, y, i, j] of tiles) {
    const low = i & 1;
    [[1, low], [0, 1], [-1, low], [-1, low - 1], [0, -1], [1, low - 1]].forEach(([u, v], n) => {
      if (has.has(`${i + u},${j + v}`)) return;
      const [[ax, ay], [bx, by]] = [CORNERS[n], CORNERS[(n + 1) % 6]];
      next.set(`${3 * i + ax},${2 * j + low + ay}`, [[x + (ax * R_W) / 2, y + (ay * HIGH) / 2], `${3 * i + bx},${2 * j + low + by}`]);
    });
  }
  const loops = [];
  while (next.size) {
    const loop = [];
    for (let k = next.keys().next().value; next.has(k);) { const [p, to] = next.get(k); next.delete(k); loop.push(p); k = to; }
    loops.push(loop);
  }
  return loops;
}
const contour = (tiles, opts = W_OPTS) => rimsOf(tiles).reduce((all, pts) => { all.addPath(smooth(pts, opts)); return all; }, new Path2D());

// ---------- painting ----------

const COMPASS = [190, 474];

/** What the open sea holds, worked out once for all tiles: deeper water, drift ice, and places far from any coast where waves roll. */
function water({ every, homes, shores, reach, aside }) {
  const all = [...homes, ...shores.flat()];
  const [open, wide] = [clear(all, HIGH * 1.4), clear(all, 22)];
  return {
    deep: every.filter(([x, y]) => fbm(x + 500, y + 500, 46) + hash(x, y) * 0.16 > 0.6),
    floes: every.filter(([x, y]) => y < 112 && fbm(x + 900, y + 100, 30) * 0.8 + hash(x, y) * 0.2 > 0.44 + y / 700 && open(x, y)),
    waves: Array.from({ length: Math.floor((420 + reach) * (LAND.w + aside * 2) * 0.00031) }, (_, i) => [-aside + hash(i, 1) * (LAND.w + aside * 2), 110 + hash(1, i) * (420 + reach)]).filter(([x, y]) => wide(x, y) && [[COMPASS, 58], [here(LIGHT), 24], [here(ZARATAN), 34]].every(([[u, v], r]) => Math.hypot(x - u, y - v) > r)),
  };
}
function sea(g, { reach, aside, deepPath, floePath, allCoast }) {
  g.fillStyle = SEA[0];
  g.fillRect(-aside, -reach, LAND.w + aside * 2, LAND.h + reach * 2);
  g.fillStyle = 'rgba(30,110,150,.13)';
  g.fill(deepPath);
  g.lineJoin = 'round';
  g.save();
  g.translate(0, 1.5);
  for (const [width, color] of [[26, SEA[1]], [16, SEA[2]], [9, SEA[3]], [5.5, SEA[2]], [3.6, SEA[4]]]) { g.lineWidth = width; g.strokeStyle = color; g.stroke(allCoast); }
  g.restore();
  g.save();
  g.translate(0, 1.2);
  ink(g, floePath, '#8eb6c6', 0.8, '#3e6478');
  g.restore();
  ink(g, floePath, '#eef6f6', 0.8, '#4f7a90');
}
/** The Homeland as its own map shows it, only smaller, so that the two never differ. `k` is in canvas pixels per unit. */
function homeland(g, progress, { homeland: only, homePath }, { k, ox, oy }) {
  const at = [ox + AT[0], oy + AT[1]]; // where its corner lies on the canvas
  const out = document.createElement('canvas'); // no larger than what can be seen of it
  [out.width, out.height] = [Math.min(g.canvas.width, Math.ceil((at[0] + (LAND.w + EDGE) * SCALE) * k)), Math.min(g.canvas.height, Math.ceil((at[1] + (LAND.h + 64) * SCALE) * k))];
  if (out.width < 1 || out.height < 1 || at[0] * k > g.canvas.width + 40 * k || at[1] * k > g.canvas.height + 40 * k) return;
  paintLand(out, { k: k * SCALE, ox: at[0] / SCALE, oy: at[1] / SCALE, only, grown: GROWN, battles: MAPS.map(({ id, spot }) => ({ spot, won: progress.stars[id] > 0, open: isOpen(progress, id) })) });
  g.lineJoin = 'round';
  g.lineWidth = 2;
  g.strokeStyle = '#2b1a14';
  g.stroke(homePath); // the same dark coast as the other continents
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(out, 0, 0);
  g.restore();
  for (const { id, spot } of MAPS) { const { x, y } = spotAt(spot); const [u, v] = here([x, y]); g.save(); g.translate(u, v - 7); g.scale(0.5, 0.5); g.lineWidth = 0.01; banner(g, progress.stars[id] > 0); g.restore(); }
}
/** A locked continent in its own colors: rugged ground regions inside a cliff-edged coast. */
function land(g, { coast, regions }) {
  g.save();
  g.translate(0, 2);
  ink(g, coast, '#4a3a2e', 0.75, '#2b1a14');
  g.restore();
  g.save();
  g.clip(coast);
  g.fillStyle = regions[0][0];
  g.fill(coast);
  g.lineJoin = 'round';
  g.lineWidth = 2.2;
  for (const [color, path] of regions) { g.fillStyle = g.strokeStyle = color; g.fill(path); g.stroke(path); }
  g.restore();
  g.lineJoin = 'round';
  g.lineWidth = 1.4;
  g.strokeStyle = '#2b1a14';
  g.stroke(coast);
}
function compass(g, x, y, r) { // the four long points lie over the four short ones; each is light on one side and dark on the other
  ink(g, ellipse(x, y, r * 0.74), 'rgba(244,234,208,.45)', 1);
  for (const n of [1, 3, 5, 7, 0, 2, 4, 6]) {
    const at = (d, turn) => { const a = (n * Math.PI) / 4 - Math.PI / 2 + turn; return [x + Math.cos(a) * d, y + Math.sin(a) * d]; };
    for (const s of [-1, 1]) ink(g, shape([x, y], at(r * 0.24, (s * Math.PI) / 4), at(n % 2 ? r * 0.64 : r, 0)), s < 0 ? '#f4ead0' : n ? '#8d6236' : '#e8452e', 0.8);
  }
  ink(g, ellipse(x, y, r * 0.1), '#ffc93c', 0.9);
}

/** All that stands still, on the whole of `canvas`, `k` of its pixels to a unit, with the corner of the world at `ox`, `oy` units. */
function picture(canvas, view, progress, tiles) {
  const { k, ox, oy } = view;
  const g = canvas.getContext('2d');
  g.setTransform(k, 0, 0, k, ox * k, oy * k);
  sea(g, tiles);
  tiles.locked.forEach((c) => land(g, c));
  g.fillStyle = SHADE;
  g.fill(tiles.lockedCoast);
  homeland(g, progress, tiles, view);
  const put = (draw, x, y, size, ...rest) => { g.save(); g.translate(x, y); g.scale(size, size); g.lineWidth = 0.01; draw(g, 0, 0, ...rest); g.restore(); }; // a canvas ignores a width of 0 and would keep the last one
  put(compass, ...COMPASS, 1, 50);
  for (const bank of tiles.reefs) bank.paint(g);
  lighthouse(g, ...tiles.light);
  tiles.rocks.forEach(([x, y], i) => put(seaRock, x, y, 1, 2.6 + (i % 2)));
}
/** What stands and floats around the continents, plus smoothed contours built once from the hex base. */
function dress(tiles) {
  const coast = [...tiles.homes, ...tiles.shores.flat()];
  const [calm, deep] = [clear(coast, 17), clear(coast, 27)];
  const afloat = ([x, y]) => calm(x, y);
  const wet = water(tiles);
  const homeSet = new Set(tiles.homeland);
  const homePath = rims((t) => homeSet.has(t)).reduce((all, pts) => { all.addPath(smooth(pts, { map: here })); return all; }, new Path2D());
  const locked = LOCKED.map(({ ground }, i) => {
    const own = tiles.shores[i];
    const groups = new Map(ground.map(([color]) => [color, []]));
    for (const p of own) {
      const [x, y] = [p[0] + (fbm(p[0] + 700, p[1] + 500, 18) - 0.5) * 34, p[1] + (fbm(p[0] + 500, p[1] + 900, 18) - 0.5) * 34];
      groups.get(ground.reduce((a, b) => (Math.hypot(b[1] - x, b[2] - y) < Math.hypot(a[1] - x, a[2] - y) ? b : a))[0]).push(p);
    }
    return { coast: contour(own), regions: [...groups].filter(([, list]) => list.length).map(([color, list]) => [color, contour(list, { passes: 4, step: 5.5 * SCALE, crag: 6 * SCALE, scale: 34 * SCALE })]) };
  });
  const lockedCoast = locked.reduce((all, { coast: path }) => { all.addPath(path); return all; }, new Path2D());
  const allCoast = new Path2D();
  allCoast.addPath(homePath);
  allCoast.addPath(lockedCoast);
  return Object.assign(tiles, wet, {
    coast, homePath, locked, lockedCoast, allCoast,
    deepPath: contour(wet.deep, { passes: 5, step: 6 * SCALE, crag: 5.5 * SCALE, scale: 38 * SCALE }),
    floePath: contour(wet.floes, { passes: 2, step: 6.5 * SCALE, crag: 5 * SCALE, scale: 22 * SCALE }),
    beast: [...here(ZARATAN), 0.46], light: [...here(LIGHT), 0.52], // what floats around the Homeland floats here too, in the same places
    reefs: [reef(REEF.spine.filter((_, i) => i % 2 === 0).map(here), 0.44, -1), reef(coastline(tiles.shores.flat(), [232, 392], 18.5, 142, -1), 0.76, 1)],
    boats: [...BOATS.map(([x, y, ...how]) => [...here([x, y]), ...how, 0.44]).filter(([x, y]) => Math.abs(x - 221) > 72 || Math.abs(y - 316) > 44), // not under its name
      ...[[300, 498, -1, 'dhow'], [486, 340, 1, 'pinisi'], [694, 284, -1, 'junk'], [930, 304, 1, 'jukung'], [590, 500, 1, 'cog'], [92, 436, 1, 'longship']].filter(afloat).map((b) => [...b, 0.72])],
    rocks: [[130, 520], [560, 380], [690, 240], [945, 440], [22, 88], [470, 300]].filter(afloat),
    deeps: [[560, 318], [884, 306], [380, 500]].filter(([x, y]) => deep(x, y)),
  });
}
/** The surf: a bright line along every coast that comes and goes (index.html), at half the sharpness. */
function foam(canvas, { k, ox, oy }, { allCoast }) {
  const f = canvas.getContext('2d');
  f.setTransform(1, 0, 0, 1, 0, 0);
  f.clearRect(0, 0, canvas.width, canvas.height);
  f.setTransform(k / 2, 0, 0, k / 2, ox * k / 2, oy * k / 2);
  f.globalCompositeOperation = 'source-over';
  f.lineJoin = 'round';
  f.save();
  f.translate(0, 1.5);
  f.lineWidth = 6.5;
  f.strokeStyle = '#f4ffff';
  f.stroke(allCoast);
  f.globalCompositeOperation = 'destination-out';
  f.fill(allCoast);
  f.lineWidth = 2;
  f.stroke(allCoast);
  f.restore();
  f.globalCompositeOperation = 'destination-out';
  f.fill(allCoast);
  f.lineWidth = 7; f.stroke(shape(...way.map(here), ...way.map(here).reverse())); // not over the bridges, nor over the harbor
  for (const m of LANDMARKS) f.fill(ellipse(...here([m.x, m.y]), m.room[0] * 0.5, m.room[1] * 0.5));
}

/** `el` and `signs` are the helpers of the page; `enter()` goes to the big map of the Homeland, `closed()` says that a land is not open yet. Returns `nodes(sharp)`, which builds the view for a sharpness in pixels, and `start` and `stop` for what moves on it.
 * Two fingers, the wheel or + and - zoom, and a finger or the mouse moves the map while it is nearer, as in a battle. The whole world, painted once, moves along at once; what is on the screen is painted anew, sharp, as soon as it rests. */
export function worldView({ el, signs, progress, stars, enter, closed }) {
  const [whole, near, surf, moving] = ['', 'near', 'surf', 'moving'].map((className) => el('canvas', { ariaHidden: 'true', className }));
  const globe = el('div', { className: 'globe' });
  const alive = worldLife(moving);
  const knock = (lock) => { closed(); lock.getAnimations().forEach((a) => a.cancel()); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) lock.animate({ translate: ['-50% -50%', 'calc(-50% - 5px) -50%', 'calc(-50% + 5px) -50%', '-50% -50%'] }, { duration: 130, iterations: 2 }); };
  const locks = LOCKED.map(({ name }) => el('button', { className: 'continent locked', ariaDisabled: 'true', ariaLabel: `Unknown land ${name}, locked`, onclick: (event) => knock(event.currentTarget) }, signs('lock', 40)));
  let home;
  let tiles;
  let sharp = 1;
  let k = 1; // CSS pixels to a unit while the whole world shows
  let eye = { z: 1, x: 0, y: 0 }; // see js/camera.js
  let close; // the view that `near` and `surf` were painted for
  let painted = '';

  // ---------- the eye ----------
  const frame = () => { const [w, h] = [innerWidth / k / 2, innerHeight / k / 2]; return { w, h, ox: w - LAND.w / 2, oy: h - LAND.h / 2 }; };
  /** Where the eye looks: CSS pixels to a unit, and the corner of the world in units from that of the screen. */
  const view = ({ z, x, y } = eye) => { const { w, h } = frame(); return { k: k * z, ox: w / z - x, oy: h / z - y }; };
  const fine = (v) => ({ ...v, k: v.k * sharp });
  const share = (px, all) => `${(px / all) * 100}%`; // in percent, as wide screens zoom the page
  const place = (node, [x, y], { k: n, ox, oy }) => Object.assign(node.style, { left: share((x + ox) * n, innerWidth), top: share((y + oy) * n, innerHeight) });
  function show() {
    const v = view();
    const shift = (canvas, was) => { canvas.style.transform = was.k === v.k && was.ox === v.ox && was.oy === v.oy ? '' : `translate(${share((v.ox - was.ox) * v.k, innerWidth)}, ${share((v.oy - was.oy) * v.k, innerHeight)}) scale(${v.k / was.k})`; };
    shift(whole, view(hold({ z: 1, x: 0, y: 0 }, frame())));
    for (const canvas of [near, surf]) shift(canvas, close);
    near.hidden = close.k === k; // the whole world is sharp enough
    Object.assign(home.style, { width: share(LAND.w * SCALE * v.k, innerWidth), height: share(LAND.h * SCALE * v.k, innerHeight) });
    place(home, here([LAND.w / 2, LAND.h / 2]), v);
    LOCKED.forEach(({ lock }, i) => place(locks[i], lock, v));
    alive.look(fine(v));
  }
  let due = 0;
  let rest;
  function turn(to) {
    eye = hold(to, frame());
    due ||= requestAnimationFrame(() => { due = 0; show(); });
    settle();
  }
  function settle() { clearTimeout(rest); rest = setTimeout(() => { if (globe.isConnected && !fingers.size) sharpen(); }, 300); } // not between two swipes: it takes a moment
  function sharpen() {
    const v = view();
    if (v.k === close.k && v.ox === close.ox && v.oy === close.oy) return;
    close = v;
    if (v.k !== k) { [near.width, near.height] = [whole.width, whole.height]; picture(near, fine(v), progress, tiles); }
    foam(surf, fine(v), tiles);
    people(v);
    show();
  }
  const people = (v) => {
    const next = MAPS.find((m) => !progress.stars[m.id]);
    alive.set({ ...tiles, size: fine(v), sky: frame(), grown: GROWN, home: here, next: next && here(Object.values(spotAt(next.spot))), won: (spot) => MAPS.some((m) => m.spot === spot && progress.stars[m.id] > 0) });
  };

  // ---------- fingers, mouse and keys ----------
  const fingers = new Map(); // their last events, by pointer
  let dragged = false; // these fingers move the map, so they tap nothing
  const pointOf = (event) => ({ x: event.clientX / k, y: event.clientY / k });
  const zoomBy = (times, at) => turn(steer(eye, frame(), times, at));
  globe.addEventListener('pointerdown', (event) => { fingers.set(event.pointerId, event); dragged = fingers.size > 1; });
  globe.addEventListener('pointermove', (event) => {
    const was = fingers.get(event.pointerId);
    if (!was) return;
    if (!dragged) {
      if (eye.z === 1 || Math.hypot(event.clientX - was.clientX, event.clientY - was.clientY) < 8) return; // still a tap
      dragged = true;
      globe.setPointerCapture(event.pointerId);
    }
    const [from, to] = [pointOf(was), pointOf(event)];
    const other = [...fingers.values()].find((f) => f.pointerId !== event.pointerId);
    fingers.set(event.pointerId, event);
    if (!other) { turn(steer(eye, frame(), 1, from, to)); return; }
    const o = pointOf(other);
    const middle = (p) => ({ x: (p.x + o.x) / 2, y: (p.y + o.y) / 2 });
    const apart = (p) => Math.max(1, Math.hypot(p.x - o.x, p.y - o.y));
    turn(steer(eye, frame(), apart(to) / apart(from), middle(from), middle(to)));
  });
  for (const end of ['pointerup', 'pointercancel']) addEventListener(end, (event) => { if (fingers.delete(event.pointerId) && !fingers.size && dragged) settle(); });
  globe.addEventListener('click', (event) => { if (dragged && event.detail) event.stopPropagation(); }, { capture: true }); // a key has no detail
  globe.addEventListener('wheel', (event) => {
    event.preventDefault(); // or a pinch on a touchpad zooms the page
    const turned = event.deltaY * (event.deltaMode ? 30 : 1) * (event.ctrlKey ? 6 : 1); // lines or pixels; a pinch comes in small steps
    zoomBy(1.0018 ** -Math.max(-120, Math.min(120, turned)), pointOf(event));
  }, { passive: false });
  addEventListener('keydown', (event) => {
    const times = { '+': 1.25, '=': 1.25, '-': 0.8, 0: 0 }[event.key]; // 0 shows the whole world again
    if (times === undefined || event.ctrlKey || event.metaKey || !globe.isConnected || globe.closest('[hidden], [inert]') || globe.parentNode.querySelector('.tree')) return;
    zoomBy(times, { x: frame().w, y: frame().h });
  });
  globe.addEventListener('focusin', ({ target }) => { // for playing with keys: a land past the edge comes into sight
    const spot = target === home ? here([LAND.w / 2, LAND.h / 2]) : LOCKED[locks.indexOf(target)]?.lock;
    if (!spot || !target.matches(':focus-visible')) return;
    const { k: n, ox, oy } = view();
    const [x, y] = [(spot[0] + ox) * n, (spot[1] + oy) * n];
    if (x < 40 || y < 60 || x > innerWidth - 40 || y > innerHeight - 40) turn({ ...eye, x: spot[0], y: spot[1] });
  });
  for (const canvas of [whole, near]) canvas.addEventListener('click', (event) => { // anywhere on a locked continent counts as its lock
    const { k: n, ox, oy } = view();
    const [x, y] = [event.clientX / n - ox, event.clientY / n - oy];
    const i = tiles.shores.findIndex((own) => own.some(([u, v]) => Math.hypot(u - x, v - y) < HIGH * 0.7));
    if (i >= 0) knock(locks[i]);
  });

  function paint() {
    const now = JSON.stringify([innerWidth, innerHeight, sharp, progress.stars, kingdom]);
    if (now === painted) return;
    painted = now;
    const { ox, oy } = frame();
    if (!tiles || oy > tiles.reach || ox > tiles.aside) tiles = dress(chart(Math.max(EDGE, oy), Math.max(EDGE, ox)));
    const [width, height] = [Math.round(innerWidth * sharp), Math.round(innerHeight * sharp)];
    for (const canvas of [whole, moving]) [canvas.width, canvas.height] = [width, height];
    [surf.width, surf.height] = [width >> 1, height >> 1];
    const v = view({ z: 1, x: LAND.w / 2, y: LAND.h / 2 });
    picture(whole, fine(v), progress, tiles);
    close = {}; // painted anew below
  }
  const nodes = (sharpness) => {
    sharp = sharpness;
    k = Math.min(innerWidth / LAND.w, innerHeight / LAND.h); // on a screen that is very high or very wide there is only more sea: no continent may be cut off
    eye = hold(eye, frame());
    home = el('button', { className: 'continent', ariaLabel: `The Homeland, ${stars().replace('/', ' of ')} stars`, onclick: enter }, el('span', { className: 'plaque' }, el('b', { textContent: 'The Homeland' }), el('span', {}, signs('star', 16), stars())));
    paint();
    sharpen();
    show();
    globe.replaceChildren(whole, near, surf, moving, home, ...locks);
    return [globe];
  };
  return { nodes, start: alive.start, stop: alive.stop };
}
