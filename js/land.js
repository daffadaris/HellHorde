// The big map as one still picture: every country in its own colors, burnt until its battles are won. What moves on it is in js/life.js.
import { hash, darker, lighter, mix as mixed, rgb, ellipse, shape, rect, ink, cel, line, glow, shadow, rock } from './paint.js';
import { acacia, bush, cactus, cypress, deadTree, oak, olive, poplar, reeds, spire, tree, willow } from './scenery.js';
import { chasm, gate, mesa, mill, nets, pine, pool, ruin, seaRock, sheep, skulls, stake, tent, tower, vent, vines } from './props.js';
import { EDGE, HOME, LAND, beside, bridges, inside, isLand, kinds, land, near, outline, ownerOf, rivers, road, shares, spotAt, way } from './realm.js';
import { TILES, around, middle, tileAt } from './tiles.js';
import { WORLD } from './world.js';
import { FLEET } from './boats.js';
import { coastline, lighthouse, reef } from './seasights.js';
import { LANDMARKS } from './landmarks.js';
import { cottage } from './village.js';

const band = (pts, grow = 0) => shape(...beside(pts, (i) => pts[i][2] + grow), ...beside(pts, (i) => -pts[i][2] - grow).reverse()); // a line with a width at every point

// ---------- colors ----------

const WATER = { flow: '#5bbdd2', gleam: '#c4eef0', deep: '#3f9fc0', bank: '#a8703e', bankRim: '#4f4a1c', bankLip: '#e2e08a' };
const LAVA = { flow: '#ee5a1f', gleam: '#ffc83e', deep: '#c5361a', bank: '#3a2c35', bankRim: '#241a22', bankLip: '#8b7a80' };
export const SEA = ['#4fb0c8', '#54b6cc', '#5fc3d6', '#a9e0e6', '#d4f1f2'];
const ROAD = [{ road: '#ecd3a0', rim: '#8d6236' }, { road: '#8d7f7d', rim: '#3b3036' }];
// The tiles of a country lean towards a color of their own, in the order of the road.
export const LEANS = [ // alive, then burnt
  ['#a3bf35', '#c3b446', '#8cba55', '#dcc27a', '#adba5e', '#81a34a', '#97954f', '#a3bf35'],
  ['#61555a', '#64504d', '#575664', '#6b5c54', '#5c5566', '#4e424d', '#5b4142', '#61555a'],
];
const GROUND = [
  { top: '#9ab53a', lip: '#d5e06a', rim: '#4c5a1a', lean: LEANS[0] },
  { top: '#5c5058', lip: '#8a7a80', rim: '#2c2229', lean: LEANS[1] },
];
const NORTH = [['#eef4f4', '#a9c0c8'], ['#4d434e', '#2f262e']]; // the ground at the ends of the world: snow, ash
export const STONE = [{ peak: '#aca094', snow: '#fdfaf0' }, { peak: '#4d424e', snow: '#6f6370' }]; // of the mountains

// ---------- ground ----------

const CRUST = (() => { // cracks between the plates of the burnt ground
  const at = (i, j) => [-EDGE + i * 24 + (hash(i, j) - 0.5) * 18, j * 17 - 150 + (hash(j, i + 90) - 0.5) * 12];
  const p = new Path2D();
  for (let j = 0; j < 46; j++) for (let i = 0; i < 58; i++) {
    if (hash(i * 3, j * 5) > 0.5) continue;
    p.moveTo(...at(i, j));
    p.lineTo(...at(i + 1, j));
    if ((i + j) % 2) { p.moveTo(...at(i, j)); p.lineTo(...at(i, j + 1)); }
  }
  return p;
})();
const GRASS = (() => { // light hand-drawn grass ticks on open green ground
  const p = new Path2D();
  for (let j = 0; j < 44; j++) for (let i = 0; i < 58; i++) {
    if (hash(i * 7 + 3, j * 11 + 5) > 0.36) continue;
    const [x, y] = [-EDGE + i * 24 + (hash(i, j + 17) - 0.5) * 18, j * 17 - 150 + (hash(j + 31, i) - 0.5) * 12];
    p.moveTo(x - 2, y); p.lineTo(x - 3, y - 2.6);
    p.moveTo(x, y + 0.4); p.lineTo(x + 0.4, y - 3.2);
    p.moveTo(x + 2, y); p.lineTo(x + 3.2, y - 2.2);
  }
  return p;
})();
const blend = (a, b, t) => { const [p, q] = [rgb(a), rgb(b)]; return `#${mixed(p, q, t).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`; };
const every = Array.from({ length: TILES }, (_, t) => t);
const LANDS = every.filter(isLand);
const ICE = outline((t) => kinds[t] === 'i', { passes: 2, step: 6.5, crag: 5.5, scale: 22 });
const COUNTRIES = Array.from({ length: HOME + 1 }, (_, n) => outline((t) => isLand(t) && ownerOf(t) === n, { passes: 4, step: 5.5, crag: 7, scale: 36 }));
const SNOW = outline((t) => isLand(t) && kinds[t] < 'a', { passes: 4, step: 5, crag: 6, scale: 30 });
const WOODFLOOR = outline((t) => isLand(t) && kinds[t].toLowerCase() === 't', { passes: 4, step: 5, crag: 6, scale: 28 });
const ROCKFLOOR = outline((t) => isLand(t) && kinds[t].toLowerCase() === 'm', { passes: 4, step: 5, crag: 5.5, scale: 26 });
const MEADOW = outline((t) => isLand(t) && kinds[t] === 'p' && hash(t, 9) > 0.5, { passes: 4, step: 5.5, crag: 6, scale: 30 });
const shelves = [1, 2].map((far) => { // shallow water shelves around the coast
  let reach = new Set(LANDS);
  for (let i = 0; i < far; i++) reach = new Set([...reach].flatMap((t) => [t, ...around(t)]));
  return outline((t) => reach.has(t), { passes: 5, step: 6, crag: 5.5, scale: 38 });
}).reverse();

function sea(g) {
  g.fillStyle = SEA[0];
  g.fillRect(-EDGE, -EDGE, LAND.w + EDGE * 2, LAND.h + EDGE * 2);
  shelves.forEach((path, i) => { g.fillStyle = SEA[i + 1]; g.fill(path); });
  // Crisp coastal shallows and hand-drawn water ripple rings hugging the shore and cliff base.
  g.lineJoin = 'round';
  g.save();
  g.translate(0, 3.5);
  for (const [w, color] of [[24, SEA[2]], [14, SEA[3]], [10, SEA[2]], [6.5, '#eefaf4']]) { g.lineWidth = w; g.strokeStyle = color; g.stroke(land); }
  g.restore();
  for (const [w, color] of [[6, '#eefaf4']]) { g.lineWidth = w; g.strokeStyle = color; g.stroke(land); }
  for (let i = 0; i < 260; i++) { // waves
    const [x, y] = [-EDGE + hash(i, 1) * 1360, -40 + hash(1, i) * 620];
    if (![-14, 0, 14].some((d) => inside(shelves[1], x + d, y) || inside(ICE, x + d, y))) line(g, [[x - 6, y], [x - 3, y - 1.6], [x, y], [x + 3, y - 1.6], [x + 6, y]], 1, i % 3 ? '#8fd6de' : SEA[4]);
  }
  // Ice floes with subtle thickness edge underneath.
  g.save();
  g.translate(0, 2.4);
  ink(g, ICE, '#8eb6c6', 1.1, '#3e6478');
  g.restore();
  ink(g, ICE, '#eef6f6', 1.1, '#4f7a90');
}
/** The color of a tile: that of its country and of what stands on it. */
const tone = (t, burnt) => {
  const kind = kinds[t];
  const c = GROUND[+burnt].lean[ownerOf(t)];
  const base = kind < 'a' ? NORTH[+burnt][0] : c;
  return { t: darker(base, 0.1), m: burnt ? '#51464f' : blend('#a3968a', base, 0.25) }[kind.toLowerCase()] ?? base;
};
/** All ground, all burnt or all alive, inside a clip of where it is so. */
function floor(g, burnt) {
  const c = GROUND[+burnt];
  if (burnt) {
    // Raised coastal cliff face dropping down into the sea, giving the continents thickness.
    g.save();
    g.translate(0, 4.6);
    ink(g, land, '#2f242c', 1.4, '#2b1a14');
    g.restore();
  }
  g.save();
  g.clip(land);
  g.fillStyle = c.top;
  g.fill(land);
  g.lineJoin = 'round';
  g.lineWidth = 4;
  COUNTRIES.forEach((path, n) => { g.fillStyle = g.strokeStyle = c.lean[n]; g.fill(path); g.stroke(path); });
  g.fillStyle = burnt ? 'rgba(255,240,220,.04)' : 'rgba(255,250,215,.1)';
  g.fill(MEADOW);
  g.fillStyle = NORTH[+burnt][0];
  g.fill(SNOW);
  g.fillStyle = burnt ? 'rgba(24,14,24,.24)' : 'rgba(38,48,14,.14)';
  g.fill(WOODFLOOR);
  g.fillStyle = burnt ? '#51464f' : 'rgba(163,150,138,.66)';
  g.fill(ROCKFLOOR);
  if (!burnt) {
    g.globalAlpha = 0.28; g.lineCap = 'round'; g.lineWidth = 0.9; g.strokeStyle = c.rim; g.stroke(GRASS); g.globalAlpha = 1;
    for (const t of LANDS) if (kinds[t] === 'p' && ownerOf(t) === 3) {
      const [x, y] = middle(t);
      line(g, [[x - 8, y + 1.8], [x - 3, y - 0.8], [x + 3, y - 0.4], [x + 8, y + 2]], 1, hash(t, 2) > 0.5 ? '#cfa35e' : '#f4deaa'); // dunes
    }
  }
  if (burnt) { g.globalAlpha = 0.36; g.lineCap = 'round'; g.lineWidth = 1; g.strokeStyle = c.rim; g.stroke(CRUST); g.globalAlpha = 1; }
  for (const [w, color] of burnt ? [[6.2, '#4a3f45'], [4.4, '#6b5e60']] : [[6.4, '#c2a258'], [4.6, '#edd89e']]) { g.lineWidth = w; g.strokeStyle = color; g.stroke(land); } // coastal rim / beach
  g.restore();
  g.lineJoin = 'round';
  g.lineWidth = 1.6;
  g.strokeStyle = '#2b1a14';
  g.stroke(land);
  if (!burnt) FARMS.forEach((t) => farm(g, t));
}

// What the living ground of a country is marked by.
const farm = (g, t) => { // the field under the plough, in three parcels between hedges
  const [x, y] = middle(t);
  const turn = [0.25, -0.3, 1.2][Math.floor(hash(t, 61) * 3)];
  const crops = [['#e6c659', '#c99f38'], ['#a9c043', '#7f9c2c'], ['#c4cf57', '#9aae38'], ['#b98a4c', '#94683a']];
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.clip(rect(-10.5, -9.5, 21, 19, 5.5));
  [[-15, -15, 30, 11.5], [-15, -2.5, 15.5, 18], [1.5, -2.5, 14, 18]].forEach(([u, v, w, h], i) => {
    const [soil, row] = crops[Math.floor(hash(t * 3 + i, 63) * crops.length)];
    g.fillStyle = soil;
    g.fillRect(u, v, w, h);
    g.strokeStyle = row;
    g.lineWidth = 0.9;
    g.beginPath();
    if (i === 1) for (let k = u + 1.6; k < u + w; k += 2.6) { g.moveTo(k, v); g.lineTo(k, v + h); } else for (let k = v + 1.6; k < v + h; k += 2.6) { g.moveTo(u, k); g.lineTo(u + w, k); }
    g.stroke();
  });
  g.restore();
};

// ---------- scenery ----------

function hills(g, x, y, t, color) { // the ground itself in soft waves, light on the left, with only a thin crest
  const fill = (path, c) => { g.fillStyle = c; g.fill(path); };
  for (const [u, v, w] of [[-4.6, -4, 8], [5.4, -2.4, 7.4], [-6, 4.4, 7], [3.4, 5.4, 8.6]]) {
    const [px, py, h] = [x + u + (hash(t, u) - 0.5) * 2.4, y + v + 2 + (hash(u, t) - 0.5) * 2, w * (0.62 + hash(t, v) * 0.2)];
    fill(shape([px - w, py], [px - w * 0.55, py - h, px, py - h], [px + w * 0.5, py - h, px + w, py], [px, py + w * 0.34, px - w, py]), darker(color, 0.17));
    fill(shape([px - w, py], [px - w * 0.55, py - h, px, py - h], [px + w * 0.3, py - h * 0.4, px, py + w * 0.16], [px - w * 0.5, py + w * 0.14, px - w, py]), lighter(color, 0.16));
    line(g, Array.from({ length: 9 }, (_, i) => { const k = i / 4.5 - 0.89; return [px + k * w, py - h * (1 - Math.abs(k) ** 2.4)]; }), 0.8, darker(color, 0.42));
  }
}
/** A mountain: a summit between two shoulders. Every top has a ridge running down from it, light on its left and in the shade on its right. */
export function peak(g, x, y, w, h, c) {
  const r = (k) => hash(k, Math.round(x * 3 + y));
  const at = (u, v) => [x + u * w, y - v * h];
  const climb = (a, b, salt, n = 4) => Array.from({ length: n }, (_, i) => { const t = (i + 1) / (n + 1); return [a[0] + (b[0] - a[0]) * t + (r(salt + i) - 0.5) * w * 0.09, a[1] + (b[1] - a[1]) * (t + (i % 2 ? 0.05 : -0.05))]; }); // rough, from one point to another
  const [tip, west, east] = [at((r(1) - 0.5) * 0.3, 1), at(-0.5 - r(2) * 0.12, 0.44 + r(3) * 0.24), at(0.48 + r(4) * 0.14, 0.4 + r(5) * 0.26)];
  const saddle = [at(-0.32, (y - west[1]) / h * 0.86), at(0.34, (y - east[1]) / h * 0.86)];
  const feet = Array.from({ length: 9 }, (_, i) => [x + w * (0.92 - i * 0.23), y + w * (i % 2 ? 0.04 : 0.12) + (r(i + 50) - 0.5) * 3]);
  const body = shape(at(-1, 0), ...climb(at(-1, 0), west, 10, 3), west, saddle[0], ...climb(saddle[0], tip, 20), tip, ...climb(tip, saddle[1], 30), saddle[1], east, ...climb(east, at(1, 0), 40, 3), at(1, 0), ...feet);
  const zig = (from, u, salt) => [from, ...climb(from, [x + u * w, y + w * 0.14], salt, 5).map(([px, py], i) => [px + (i % 2 ? -1 : 1) * w * 0.06, py]), [x + u * w, y + w * 0.2]];
  const [ridge, spurW, spurE] = [zig(tip, 0.12, 60), zig(west, -0.52, 70), zig(east, 0.62, 80)];
  const shade = [shape(...ridge, [x + w * 1.4, y + w * 0.2], [x + w * 1.4, y - h * 1.1], [tip[0], y - h * 1.1]), shape(...spurW, [x - w * 0.24, y + w * 0.2], at(-0.3, 0.2), saddle[0])];
  const lit = shape(...spurE, [x + w * 0.36, y + w * 0.2], at(0.42, 0.18), saddle[1]); // the light side of the east shoulder
  const line0 = 0.56 + r(6) * 0.08; // where the snow ends, in teeth
  const snow = shape([x - w * 1.2, y - h * 1.1], ...Array.from({ length: 17 }, (_, i) => at(-0.8 + i * 0.1, line0 + (i % 2 ? 0.1 : -0.1) * (0.4 + r(90 + i)))), [x + w * 1.2, y - h * 1.1]);
  shadow(g, x + w * 0.1, y + w * 0.1, w * 1.08, w * 0.17);
  g.save();
  g.clip(body);
  const [mid, dark] = [c.peak, darker(c.peak, 0.4)];
  const paint = (path, color) => { g.fillStyle = color; g.fill(path); };
  paint(body, mid);
  paint(shape(tip, ...climb(tip, at(-0.3, 0), 110).map(([px, py], i) => [px + (i % 2 ? w * 0.05 : 0), py]), at(-0.36, 0), at(-0.6, 0.3), saddle[0]), lighter(c.peak, 0.26));
  paint(shape(at(-1.1, 0.1), west, at(-0.66, 0.2), at(-0.74, -0.1), at(-1.1, -0.1)), lighter(c.peak, 0.26));
  shade.forEach((path) => paint(path, dark));
  paint(lit, darker(c.peak, 0.16));
  for (let i = 0; i < 6; i++) { // gullies, down and away from the ridge
    const [u, v] = [[-0.16, 0.36], [-0.3, 0.2], [0.24, 0.5], [0.3, 0.22], [-0.72, 0.16], [0.78, 0.14]][i];
    const [[px, py], d] = [at(u + (r(120 + i) - 0.5) * 0.06, v), u < 0 ? -1 : 1];
    paint(shape([px, py - h * 0.1], [px + d * w * 0.05, py], [px + d * w * 0.11, py + h * 0.13], [px + d * w * 0.02, py + h * 0.05]), i % 3 === 0 && u < 0 ? darker(c.peak, 0.3) : darker(c.peak, 0.62));
  }
  paint(snow, c.snow);
  g.save();
  g.clip(snow);
  shade.forEach((path) => paint(path, darker(c.snow, 0.24)));
  paint(lit, c.snow);
  g.restore();
  g.restore();
  line(g, ridge.slice(0, 5), 0.7, '#2b1a24');
  line(g, spurW.slice(0, 4), 0.6, '#2b1a24');
  line(g, spurE.slice(0, 4), 0.6, '#2b1a24');
  g.lineWidth = Math.min(1.1, w * 0.06);
  g.strokeStyle = '#2b1a24';
  g.stroke(body);
}
const PEAKS = (() => { // three mountain tiles that touch carry one great mountain, the others a small one each
  const left = new Set(LANDS.filter((t) => kinds[t].toLowerCase() === 'm'));
  const out = [];
  for (const t of [...left]) {
    const [right, below, west] = around(t);
    const three = [[t, right, below], [t, west, below]].find((all) => all.every((q) => left.has(q)));
    if (!three || hash(t, 23) > 0.85) continue;
    three.forEach((q) => left.delete(q));
    out.push([(middle(three[1])[0] + middle(t)[0] * 2) / 3, middle(t)[1] + 22, 25 + hash(t, 22) * 3, 35 + hash(22, t) * 8]);
  }
  for (const t of left) { const [x, y] = middle(t); out.push([x, y + 9.5, 14.5, 19 + hash(22, t) * 6]); }
  return out;
})();
const STAMPS = { // drawn once per size and turned out by the hundred
  tree: [26, 30, (g, v) => tree(g, v, 0, 6.4 + v * 0.5)],
  oak: [40, 36, (g, v) => oak(g, 0, 0, 7.6 + v * 0.6)],
  poplar: [22, 40, (g, v) => poplar(g, 0, 0, 22 + v * 2)],
  goldOak: [40, 36, (g, v) => oak(g, 0, 0, 7 + v * 0.6, 'gold')],
  redOak: [40, 36, (g, v) => oak(g, 0, 0, 7 + v * 0.6, 'red')],
  birch: [22, 40, (g, v) => poplar(g, 0, 0, 20 + v * 2, 'gold')],
  willow: [36, 32, (g, v) => willow(g, v * 7, 0, 8 + v * 0.5)],
  acacia: [50, 38, (g, v) => acacia(g, 0, 0, 7.6 + v * 0.7)],
  cypress: [18, 36, (g, v) => cypress(g, 0, 0, 20 + v * 2)],
  olive: [26, 28, (g, v) => olive(g, 0, 0, 6 + v * 0.5)],
  pine: [22, 30, (g, v) => pine(g, v, 0, 5.6 + v * 0.35, true)],
  fir: [22, 30, (g, v) => pine(g, v, 0, 5.8 + v * 0.35, false)],
  darkOak: [40, 36, (g, v) => oak(g, 0, 0, 7 + v * 0.6, 'dark')],
  dead: [40, 40, (g, v) => { g.scale(1.9, 1.9); deadTree(g, v * 13, 0); }],
};
const SHIFT = { dead: (v) => v * 24.7, willow: (v) => v * 7, tree: (v) => v, pine: (v) => v, fir: (v) => v }; // these are drawn off 0, as their shape comes from where they stand
const TREES = 0.36; // how large they are beside those of a battle
function stamper(k) {
  const kept = {};
  return (g, name, v, x, y) => {
    const [w, h] = STAMPS[name].map((v) => v * TREES);
    const c = kept[name + v] ??= (() => {
      const c = Object.assign(document.createElement('canvas'), { width: Math.ceil(w * k), height: Math.ceil(h * k) });
      const q = c.getContext('2d');
      q.scale(k, k);
      q.translate(w / 2, h * 0.86);
      q.scale(TREES, TREES);
      q.translate(-(SHIFT[name]?.(v) ?? 0), 0);
      STAMPS[name][2](q, v);
      return c;
    })();
    g.drawImage(c, Math.round((x - w / 2) * k) / k, Math.round((y - h * 0.86) * k) / k, c.width / k, c.height / k);
  };
}


// Afloat where no button, counter or edge of the screen cuts them off (the places in js/world.js do not know about those).
export const ZARATAN = [366, 80];
export const LIGHT = WORLD.light;
export const REEF = reef(coastline(LANDS.map(middle), [262, 150], 31, 150, 1), 0.9, -1);
export const BOATS = [[34, 350], [318, 506], [652, 500], [520, 514], [602, 76], [252, 88], [253, 451]].map(([x, y], i) => [x, y, i % 2 ? 1 : -1, FLEET[i]]);
// What stands on a tile by itself: each scene fills its tile and shows one thing. First while the land is alive, then while it burns.
export const SMALLER = 0.62; // houses and the like, beside the smaller landmarks
const put = (...things) => (g, x, y) => { for (const [u, v, k, draw, ...rest] of things) { g.save(); g.translate(x + u, y + v); g.scale(k, k); g.translate(-x - u, -y - v); draw(g, x + u, y + v, ...rest); g.restore(); } };
const home = (roof) => (g, x, y) => cottage(g, x, y, roof, false, 0.85);
const stone = (r, color, h) => (g, x, y) => rock(g, x, y, r, color, h);
const roofs = (...colors) => put(...[[0, -6], [-7, -3.4], [7, -3.4], [-2.6, -0.8], [4, 0.6], [-8.4, 3], [8.4, 4.4], [-3.6, 4.8], [2.4, 6.2], [-1, 10]].map(([u, v], i) => [u, v, 0.4, home(colors[i % colors.length])])); // a small town: many roofs close together
const milled = put([0, 5, SMALLER, mill], [-7.6, 6.4, 0.4, home(0)], [7.4, 7.4, 0.4, home(0)]);
const flock = put(...[[-6, -4], [1, -6], [6, -1], [-2, 0], [-8, 3], [3, 5], [-3, 7]].map(([u, v]) => [u, v, 0.7, sheep]));
const shore = put([-7, 1, 0.4, home(1)], [0, -2.4, 0.4, home(1)], [7, 0.6, 0.4, home(0)], [-3, 6, 0.6, nets], [6.4, 7.4, 0.5, nets]);
const marsh = put(...[[-7, -3], [0, -5], [7, -2], [-3, 1], [4, 3], [-8, 5], [-1, 8], [7, 8]].map(([u, v]) => [u, v, 0.62, reeds]));
const cacti = put([-7, -1, 0.8, cactus, 9], [0, -3, 0.8, cactus, 11], [7, 1, 0.8, cactus, 9], [-3, 5, 0.8, cactus, 10], [4, 8, 0.8, cactus, 8]);
const vineyard = put(...[-6, -2, 2, 6, 10].map((v, i) => [0, v, 0.5, vines, [3, 5, 6, 5, 3][i], false]));
const stones = put([-4, 1, 1, stone(4.6, '#8d8a90', 11)], [4.4, 2, 1, stone(4, '#8d8a90', 8)], [0.6, 7, 1, stone(3.2, '#8d8a90', 4)]);
const [table, burntTable] = [false, true].map((burnt) => put([0, 7, 1, mesa, 13, 14, burnt]));
const camp = put([-4, 1, 0.95, tent, 1], [6, 4, 0.8, tent, 1], [0, 8, 0.8, stake]);
const portal = put([0, 7, 0.95, gate]);
const lava = put([0, 2, 1, pool, 17, 7]);
const vents = put([-5, 1, 1, vent], [5, 0, 1, vent], [0, 7, 1, vent]);
const bones = put([-3, 3, 1, skulls], [6, 5, 0.9, stake]);
const needles = put([-4.6, 3, 1, spire, 18], [4.6, 2, 1, spire, 14], [0.4, 8, 1, spire, 10]);
const razed = put([-4, 0, 0.8, ruin], [4, 6, 0.8, ruin]);
const SCENES = [
  [[roofs(0, 1, 0), camp], [milled, razed], [flock, bones], [roofs(1, 0, 0), portal], [null, lava]], // the farms before the city
  [[put([0, 6, 0.7, tower, false]), put([0, 6, 0.7, tower, true])], [roofs('#8a5a2c', 0, '#8a5a2c'), camp], [flock, lava], [null, bones]], // the highland
  [[roofs(1, 1, 0), portal], [shore, camp], [marsh, lava], [marsh, bones], [marsh, razed]], // the bay
  [[table, burntTable], [table, burntTable], [cacti, portal], [cacti, bones], [cacti, vents]], // the canyon
  [[vineyard, razed], [roofs('#cf6440', 0, '#cf6440'), camp], [vineyard, lava], [vineyard, vents], [flock, bones]], // the white hills
  [[stones, needles], [null, portal], [stones, needles], [null, lava], [null, vents]], // before the Mouth
  [[stones, needles], [null, lava], [null, vents], [stones, needles], [null, bones]], // the fire mountain
  [[roofs(0, 1, 1)], [milled], [flock], [roofs(0, 0, 1)]],
];
const PROPS = WORLD.sites.flatMap((sites, n) => sites.slice(0, SCENES[n].length).map(([x, y], i) => [x, y, ...SCENES[n][i]]));
const FARMS = LANDS.filter((t) => { // the open tiles beside a city or a town
  const [x, y] = middle(t);
  if (kinds[t] !== 'p' || ![0, 1, 4, 7].includes(ownerOf(t)) || near(way, x, y) < 9 || rivers.some((v) => near(v, x, y) < 9) || around(t).some((q) => !isLand(q))) return false;
  const city = LANDMARKS.some((m) => { const d = Math.hypot((x - m.x) / m.room[0], (y - m.y) / m.room[1]); return d > 1 && d < 1.75; });
  return (city || around(t).some((q) => PROPS.some(([u, v, live]) => tileAt(u, v) === q && (live === milled || SCENES.some((all) => all[0][0] === live || all[1][0] === live))))) && hash(t, 62) > 0.2;
});
const plain = LANDS.filter((t) => { // open ground with nothing on it
  const [x, y] = middle(t);
  return kinds[t].toLowerCase() === 'p' && !FARMS.includes(t) && near(way, x, y) > 8 && rivers.every((v) => near(v, x, y) > 7) && LANDMARKS.every((m) => ((x - m.x) / m.room[0]) ** 2 + ((y - m.y) / m.room[1]) ** 2 > 1.1);
});
const CHASMS = plain.filter((t) => hash(t, 31) > 0.95).map(middle);
export const MILLS = PROPS.filter((p) => p[2] === milled).map(([x, y], i) => [x - 3.5, y + 4, i * 0.7]); // the sails are drawn in js/life.js
const WOODS = [['oak', 'tree'], ['goldOak', 'redOak', 'birch'], ['willow', 'oak'], ['acacia'], ['olive', 'cypress'], ['darkOak', 'fir'], ['fir'], ['oak', 'tree']]; // the most common first; one look for every country

// The growth on open tiles, by country.
const bushes = (color) => put([-3.6, 1, 0.8, bush, color], [4, 4, 0.62, bush, color]);
const GROWTH = [bushes(), bushes('#d98a1c'), put([-3, 1, 0.8, reeds], [4, 4, 0.7, reeds]), put([-3, 2, 1, cactus, 9], [5, 5, 1, stone(2.6, '#c97845')]), bushes('#8fa05e'), bushes(), put([-3, 1, 1, stone(3.2, '#8d8a90')], [4, 4, 1, stone(2.4, '#8d8a90')]), bushes()];

function crossing(g, { from, to }, burnt) { // a bridge that follows the road, on piles
  const deck = way.slice(Math.max(0, from - 3), to + 4);
  const plank = burnt ? '#6a5558' : '#b8824a';
  const edge = (s) => beside(deck, () => s * 4.6);
  for (const [x, y] of alongEvery(edge(-1), 13)) { line(g, [[x, y], [x, y + 6]], 3); line(g, [[x, y], [x, y + 5.6]], 1.6, darker(plank, 0.3)); }
  for (const [x, y] of alongEvery(edge(1), 13)) { line(g, [[x, y], [x, y + 6]], 3); line(g, [[x, y], [x, y + 5.6]], 1.6, darker(plank, 0.3)); }
  cel(g, shape(...edge(1), ...edge(-1).reverse()), plank, 1.2, 1);
  const [a, b] = [alongEvery(edge(1), 4.6), alongEvery(edge(-1), 4.6)];
  for (let i = 1; i < Math.min(a.length, b.length) - 1; i++) line(g, [a[i], b[Math.round((i / (a.length - 1)) * (b.length - 1))]], 0.8, darker(plank, 0.6));
  for (const s of [-1, 1]) { line(g, edge(s), 2.4); line(g, edge(s), 1.1, lighter(plank, 0.3)); }
}
const alongEvery = (pts, gap) => { // points on the line, `gap` apart
  const out = [pts[0]];
  let left = gap;
  for (let i = 1; i < pts.length; i++) { const [[ax, ay], [bx, by]] = [pts[i - 1], pts[i]]; const n = Math.hypot(bx - ax, by - ay); let d = left; for (; d <= n; d += gap) out.push([ax + ((bx - ax) * d) / n, ay + ((by - ay) * d) / n]); left = d - n; }
  return out;
};
// Rivers, steps in the ground and the road, as they look where the land burns or where it lives.
function lines(g, burnt) {
  const c = burnt ? LAVA : WATER;
  g.save();
  g.clip(land);
  for (const [grow, color] of [[3, c.bankRim], [2.3, c.bankLip], [1.3, c.bank], [0, '#2b1a14'], [-0.6, c.deep], [-1.6, c.flow]]) { g.fillStyle = color; for (const r of rivers) g.fill(band(r.map(([x, y, w], i) => [x, y, r[0][2] > 1 ? w + grow : Math.max(0, (w + grow) * Math.min(1, i / 12))]))); }
  for (const r of rivers) for (let i = 3; i < r.length - 3; i += 2) if (r[i][2] > 3) { const u = (hash(i, 4) - 0.5) * 1.3 * (r[i][2] - 3); line(g, [r[i], r[i + 1], ...(i % 3 ? [] : [r[i + 2]])].map(([x, y], k) => [x + u, y + k * 0.6]), i % 3 ? 0.8 : 1.4, i % 4 ? c.gleam : c.deep); }
  g.restore();
  const r = ROAD[+burnt];
  for (const [grow, color] of [[1, r.rim], [0, r.road]]) { g.fillStyle = color; for (let i = 0; i < way.length - 1; i += 40) g.fill(band(way.slice(i, i + 42).map(([x, y], k) => [x, y, 3.1 + hash(i + k, 71) * 0.7 + grow]))); }
  // Stones lie on the burnt road only: beside the red dots of the way so far they would blur them.
  if (burnt) for (let i = 1; i < way.length; i += 2) ink(g, ellipse(way[i][0] + (hash(i, 72) - 0.5) * 6, way[i][1] + (hash(72, i) - 0.5) * 5, 0.9, 0.6), i % 4 === 1 ? lighter(r.road, 0.4) : darker(r.road, 0.3), 0);
}

const layer = (canvas) => Object.assign(document.createElement('canvas'), { width: canvas.width, height: canvas.height }).getContext('2d');
/** What a battle frees is measured from between its flag and its landmark. */
export const seats = (battles) => battles.map(({ spot }) => { const [p, m] = [spotAt(spot), LANDMARKS.find((l) => l.spot === spot)]; return m ? { x: (p.x * 2 + m.x) / 3, y: (p.y * 2 + m.y) / 3 } : p; });

/** Paints the land on the whole canvas, `k` canvas pixels per unit, with the land's corner at `ox`, `oy` units.
 * `battles`, in the order of the road: { spot, won, open }. Returns a test for whether hell has left a point.
 * For the view of the whole world (js/worldview.js): `only`, the tiles to paint, without the sea and what floats on it, and `grown`, how much larger the sights stand there. */
export function paintLand(canvas, { k, ox, oy, battles, only, grown = 1 }) {
  const other = new Set(only && LANDS.filter((t) => !only.includes(t)));
  const g = canvas.getContext('2d');
  const base = (q) => { q.setTransform(k, 0, 0, k, ox * k, oy * k); return q; };
  base(g);
  const parts = shares(seats(battles));
  const healedTiles = new Set(LANDS.filter((t) => ownerOf(t) === HOME));
  parts.forEach(({ tiles }, i) => { if (battles[i].won) tiles.forEach((t) => healedTiles.add(t)); });
  const healed = outline((t) => healedTiles.has(t));
  const alive = (x, y) => inside(healed, x, y);

  if (!only) sea(g);
  floor(g, true);
  lines(g, true);
  for (const [x, y] of CHASMS) if (!alive(x, y)) chasm(g, [[x - 10, y, 0.4], [x - 3, y + 2, 2.4], [x + 4, y - 1, 2.6], [x + 10, y + 1, 0.4]]);
  g.save();
  g.translate(0, 4.6);
  g.clip(healed);
  ink(g, land, '#7b5b3a', 1.4, '#2b1a14');
  g.restore();
  g.save();
  g.clip(healed);
  floor(g, false);
  lines(g, false);
  g.restore();
  // Where hell and life meet, the grass burns.
  const mask = base(layer(canvas));
  mask.fill(healed);
  mask.lineWidth = 0.8;
  mask.stroke(healed);
  const rim = layer(canvas);
  g.save();
  g.clip(land);
  g.setTransform(1, 0, 0, 1, 0, 0);
  for (const [width, color] of [[4.6, '#2b1a14'], [3.2, '#ee5a1f'], [1.5, '#ffc83e']]) {
    rim.globalCompositeOperation = 'copy';
    rim.drawImage(mask.canvas, 0, 0);
    rim.globalCompositeOperation = 'source-over';
    for (let a = 0; a < 6.2; a += Math.PI / (only ? 2 : 4)) rim.drawImage(mask.canvas, Math.cos(a) * width * k, Math.sin(a) * width * k);
    rim.globalCompositeOperation = 'source-in';
    rim.fillStyle = color;
    rim.fillRect(0, 0, canvas.width, canvas.height);
    rim.globalCompositeOperation = 'destination-out';
    rim.drawImage(mask.canvas, 0, 0);
    g.drawImage(rim.canvas, 0, 0);
  }
  g.restore();

  for (const b of bridges) crossing(g, b, ![b.from - 5, b.to + 5].some((i) => way[i] && alive(...way[i]))); // free as soon as one end is

  const next = battles.findLast((b) => b.open);
  if (next && !next.won) { const { x, y } = spotAt(next.spot); glow(g, x, y, 120, '255,120,40', 0.34); }
  const [first, last] = [battles[0], next];
  if (last !== first) alongEvery(road(first.spot, last.spot), 17).slice(1, -1).forEach(([x, y]) => ink(g, ellipse(x, y, 2.1), '#e8452e', 0.8)); // the way so far, in dots

  // Everything that stands, from the back to the front, each in the state of the ground under it.
  const stamp = stamper(k);
  const things = [];
  const add = (x, y, draw, burnt) => { if (x > -ox - 60 && x < canvas.width / k - ox + 60 && !other.has(tileAt(x, y))) things.push({ y, draw, burnt: burnt ?? !alive(x, y) }); };
  for (const [x, y, w, h] of PEAKS) add(x, y, (q, burnt) => peak(q, x, y, w, h, STONE[+burnt]));
  for (const t of LANDS) {
    const [[x, y], kind] = [middle(t), kinds[t].toLowerCase()];
    if (kind === 'h') add(x, y - 6, (q, burnt) => hills(q, x, y, t, tone(t, burnt)));
    if (kind === 't') for (let n = 0; n < 14; n++) { // many small trees all over the tile, so that woods run on from one to the next
      const [ring, turn] = n < 9 ? [9.4, n * 0.698 + 0.2] : [4.4, n * 1.257];
      const [tx, ty] = [x + Math.cos(turn) * ring + (hash(t, n) - 0.5) * 3.4, y + 3 + Math.sin(turn) * ring * 0.84 + (hash(n, t) - 0.5) * 3];
      const names = kinds[t] === 'T' ? ['pine'] : WOODS[ownerOf(t)];
      const name = names[Math.floor(hash(t, n + 40) ** 2.2 * names.length)];
      if (name === 'acacia' && n % 2) continue; // broad crowns
      const v = Math.floor(hash(tx, 3) * 6);
      add(tx, ty, (q, burnt) => { if (!burnt) stamp(q, name, v, tx, ty); else if (n % 3 === 0) stamp(q, 'dead', v, tx, ty); }, !alive(x, y));
    }
  }
  for (const [x, y, live, dead] of PROPS) add(x, y + 5, (q, burnt) => (burnt ? dead : live)?.(q, x, y), !alive(x, y));
  plain.forEach((t, i) => {
    if (hash(t, 33) > 0.1) return;
    const [x, y] = middle(t);
    add(x, y + 4, (q, burnt) => { if (!burnt) GROWTH[ownerOf(t)](q, x, y); else if (i % 3 === 0) needles(q, x, y); else if (i % 3 === 1) put([-3, 1, 1, stone(3.4, '#4d434e')], [4, 4, 1, stone(2.4, '#4d434e')])(q, x, y); }, !alive(x, y));
  });
  for (const m of LANDMARKS) {
    const won = battles.find((b) => b.spot === m.spot)?.won;
    add(m.x, m.y + 10, (q) => { q.save(); q.translate(m.x, m.y); const k = m.size * (m.full ? 1 : grown); q.scale(k, k); m.paint(q, !won); q.restore(); }, !won);
  }
  things.sort((a, b) => a.y - b.y).forEach((t) => t.draw(g, t.burnt));

  if (!only) {
    REEF.paint(g);
    lighthouse(g, ...LIGHT, 0.95);
    WORLD.rocks.filter(([x, y]) => !REEF.over(x, y)).forEach(([x, y], i) => seaRock(g, x, y, 3.4 + (i % 3) * 1.1));
  }

  // Smoke dims what cannot be reached yet, so the next battle stands out.
  const smoked = new Set();
  parts.forEach(({ tiles }, i) => { if (!battles[i].open) tiles.forEach((t) => smoked.add(t)); });
  if (!battles.every((b) => b.won)) {
    const claimed = new Set(parts.map((p) => p.country));
    LANDS.forEach((t) => { const c = ownerOf(t); if (c !== HOME && !claimed.has(c)) smoked.add(t); });
  }
  if (smoked.size) {
    g.save();
    g.clip(land);
    g.fillStyle = `rgba(24,12,24,${only ? 0.24 : 0.5})`; // small as it is there, all would be black
    g.fill(outline((t) => smoked.has(t)));
    g.restore();
  }
  if (only) {
    const cut = outline((t) => other.has(t));
    g.globalCompositeOperation = 'destination-out';
    g.lineWidth = 10;
    g.lineJoin = 'round';
    for (const dy of [0, 5]) { g.save(); g.translate(0, dy); g.fill(cut); g.stroke(cut); g.restore(); }
    g.globalCompositeOperation = 'source-over';
    return alive;
  }
  g.save();
  g.setTransform(canvas.width, 0, 0, canvas.height, 0, 0);
  const dusk = g.createRadialGradient(0.5, 0.5, 0.5, 0.5, 0.5, 0.8);
  dusk.addColorStop(0, 'rgba(30,14,20,0)');
  dusk.addColorStop(1, 'rgba(30,14,20,.5)');
  g.fillStyle = dusk;
  g.fillRect(0, 0, 1, 1);
  g.restore();
  return alive;
}
