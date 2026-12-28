// Paints the battlefield. Run through art/bake.html; the game only loads the finished pictures.
// The ground is made of outlined shapes: the edges of the land are traced from functions of a point, then drawn in flat colors.
// What stands on it is drawn with the brushes of js/paint.js.
import { MAP, TIDAL, FIELD, RIFT, BRIDGES, PORTALS, ROCKS, BONES, PITS, RAVINES, OUTPOSTS, ROADS, STREETS, HOUSES, CORE, CORES, CORNERS, LINES, SLOTS as ALL_SLOTS, RING, cliffs, curve, outside, overRift, highGround } from '../js/data.js';
import { AREA, hash, noise, fbm, rnd, rgb, darker, lighter, ellipse, shape, rect, ink, cel, line, glow, shadow, drum, block, cone, house, door, hole, flag, rock } from '../js/paint.js';
import { bush, cypress, deadTree, flame, olive, spire, tree, tuft } from '../js/scenery.js';
import { spot } from '../js/works.js';
import { round, trace as traced } from './trace.js';

const HEALED = new URLSearchParams(location.search).has('healed'); // the same land after the war: the light of the last victory uncovers it
const SLOTS = ALL_SLOTS.filter((s) => !s.annex);
const ANNEX = ALL_SLOTS.find((s) => s.annex === Number(new URLSearchParams(location.search).get('clear'))); // this plot of Bigger town is open, and what stood there is gone
const makesWay = (x, y, r) => Boolean(ANNEX) && Math.hypot(x - ANNEX.x, y - ANNEX.y) <= 10 + r;
const S = HEALED ? 2 : 3; // pixels per game unit; the healed land is only seen for a moment

const W = (AREA.x1 - AREA.x0) * S;
const H = (AREA.y1 - AREA.y0) * S;

// Any slow function of a point, sampled every 2 units and interpolated.
function grid(value) {
  const [w, h] = [(AREA.x1 - AREA.x0) / 2 + 2, (AREA.y1 - AREA.y0) / 2 + 2];
  const f = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) f[y * w + x] = value(x * 2 + AREA.x0, y * 2 + AREA.y0);
  return (x, y) => {
    const [gx, gy] = [Math.max(0, Math.min(w - 2, (x - AREA.x0) / 2)), Math.max(0, Math.min(h - 2, (y - AREA.y0) / 2))];
    const [ix, iy] = [Math.floor(gx), Math.floor(gy)];
    const [u, v] = [gx - ix, gy - iy];
    const k = iy * w + ix;
    return (f[k] * (1 - u) + f[k + 1] * u) * (1 - v) + (f[k + w] * (1 - u) + f[k + w + 1] * u) * v;
  };
}

// Distance to the nearest of some lines, less their half width `w`.
const distanceField = (lines) => {
  const parts = lines.flatMap((points) => points.slice(1).map((b, i) => { const a = points[i]; const [lx, ly] = [b.x - a.x, b.y - a.y]; return { a, lx, ly, long: lx * lx + ly * ly || 1, w: a.w ?? 0, more: (b.w ?? 0) - (a.w ?? 0), mx: a.x + lx / 2, my: a.y + ly / 2, r: Math.hypot(lx, ly) / 2 + Math.max(a.w ?? 0, b.w ?? 0) }; }));
  return grid((x, y) => {
    let best = 999;
    for (const { a, lx, ly, long, w, more, mx, my, r } of parts) {
      if ((x - mx) ** 2 + (y - my) ** 2 > (best + r) ** 2) continue; // too far away to matter
      const t = Math.max(0, Math.min(1, ((x - a.x) * lx + (y - a.y) * ly) / long));
      const d = Math.sqrt((x - a.x - lx * t) ** 2 + (y - a.y - ly * t) ** 2) - (w + more * t);
      if (d < best) best = d;
    }
    return best;
  });
};

// Roughly the distance to the edge of the nearest ellipse, positive inside.
const depthField = (list, rough) => grid((x, y) => Math.max(-99, ...list.map(([ex, ey, rx, ry], i) => (1 - Math.hypot((x - ex) / rx, (y - ey) / ry)) * Math.min(rx, ry) * 1.15 + (fbm(x + i * 90, y, 9) - 0.5) * rough)));

const trace = (f, hard) => { const loops = traced(f, hard, AREA); return { loops, path: outline(loops) }; };
const outline = (loops) => { const p = new Path2D(); for (const l of loops) { l.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); } return p; };

// Broken ground: the cells around the points of a jittered grid. Calls `visit` with each one's corners, middle and number.
function cells(size, squash, salt, visit, x0 = AREA.x0, y0 = AREA.y0, x1 = AREA.x1, y1 = AREA.y1) {
  const seed = (cx, cy) => [cx + 0.1 + hash(cx + salt, cy) * 0.8, cy + 0.1 + hash(cy, cx + salt + 50) * 0.8];
  for (let cy = Math.floor((y0 * squash) / size) - 1; cy <= (y1 * squash) / size + 1; cy++) for (let cx = Math.floor(x0 / size) - 1; cx <= x1 / size + 1; cx++) {
    const [px, py] = seed(cx, cy);
    let poly = [[px - 2, py - 2], [px + 2, py - 2], [px + 2, py + 2], [px - 2, py + 2]];
    for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) if (u || v) { // cut off what lies nearer to a neighbor
      const [qx, qy] = seed(cx + u, cy + v);
      const side = ([x, y]) => (x - (px + qx) / 2) * (qx - px) + (y - (py + qy) / 2) * (qy - py);
      poly = poly.flatMap((a, i) => {
        const b = poly[(i + 1) % poly.length];
        const [s, t] = [side(a), side(b)];
        const cut = s * t < 0 ? [[a[0] + ((b[0] - a[0]) * s) / (s - t), a[1] + ((b[1] - a[1]) * s) / (s - t)]] : [];
        return s <= 0 ? [a, ...cut] : cut;
      });
    }
    visit(poly.map(([x, y]) => [x * size, (y * size) / squash]), [px * size, (py * size) / squash], hash(cx * 7 + salt, cy * 13));
  }
}
// The corners drawn in towards the middle, each by its own distance.
const inset = (poly, [mx, my], by) => poly.map(([x, y], i) => { const l = Math.hypot(mx - x, my - y) || 1; const d = Math.min(0.9, (typeof by === 'number' ? by : by[i]) / l); return [x + (mx - x) * d, y + (my - y) * d]; });

// A strip that runs along a curve from point `i` on, `n` points long, `off` to its side, thin at both ends.
function strand(points, i, n, off, w) {
  const [left, right] = [[], []];
  for (let k = 0; k <= n; k++) {
    const [a, p, b] = [i + k - 1, i + k, i + k + 1].map((n) => points[Math.max(0, Math.min(points.length - 1, n))]);
    const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const [nx, ny] = [-(b.y - a.y) / l, (b.x - a.x) / l];
    const [at, half] = [off * (p.w ?? 1) + (noise(k * 0.4, i + off * 9) - 0.5) * w * 1.2, (Math.sin((k / n) * Math.PI) * w * (0.7 + noise(k * 0.6 + 40, i) * 0.6)) / 2];
    left.push([p.x + nx * (at + half), p.y + ny * (at + half)]); right.unshift([p.x + nx * (at - half), p.y + ny * (at - half)]);
  }
  return outline([round([...left, ...right])]);
}

const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// Two lands with the same parts. `lip` is the bright rim along an edge, `line` the dark one, `face` and `rib` the side of a cliff.
const LIVING = ({
  low: '#8fae26', lowDark: '#7f9d1f', high: '#a8c630', highDark: '#98b728', lip: '#cde04e', line: '#4f6d10',
  face: '#b8743c', rib: '#8a4f28', shine: '#d9965a', foot: '#6d8819', road: '#e2c78f', roadDark: '#d6b67a', roadShade: '#c49d62', roadLine: '#8d6236', verge: '#c9a052',
  ...(MAP.id === 4 && { // dry grass under a pale sky
    low: '#bfb764', lowDark: '#b1a857', high: '#d3cb80', highDark: '#c7be71', lip: '#ebe6ab', line: '#69601f',
    face: '#a9714a', rib: '#7c4a30', shine: '#cd9566', foot: '#968c42', road: '#efe0bb', roadDark: '#e3d0a8', roadShade: '#c9ad80', roadLine: '#80603a', verge: '#a98f4c',
  }),
  ...(MAP.id === 5 && { // sage hills, cream limestone, white roads
    low: '#9aad68', lowDark: '#8ea25d', high: '#b1c17c', highDark: '#a5b670', lip: '#dbe4aa', line: '#505c30',
    face: '#cdb486', rib: '#957a54', shine: '#eddcb4', foot: '#7c8f4e', road: '#f6eed8', roadDark: '#ece0c4', roadShade: '#cfbd96', roadLine: '#8c734e', verge: '#bdb07c',
  }),
  ...(MAP.id === 6 && { // the last green there is, under falling ash
    low: '#8f9c46', lowDark: '#83903d', high: '#a7b258', highDark: '#9aa64e', lip: '#ccd486', line: '#4c5422',
    face: '#8a7468', rib: '#5a4a48', shine: '#b09a8a', foot: '#6f7a36', road: '#d8c6a4', roadDark: '#cbb894', roadShade: '#a8936f', roadLine: '#6b5540', verge: '#9c9058',
  }),
});
const BASALT = MAP.id === 6; // cold black rock that broke into columns
const HELL = ({
  low: '#5d555c', lowDark: '#524a52', high: '#6c646b', highDark: '#615960', lip: '#8b8189', line: '#2f262e',
  face: '#443b45', rib: '#2c242d', shine: '#6d616d', foot: '#423a42', road: '#9a8c89', roadDark: '#8d7f7d', roadShade: '#776a6a', roadLine: '#3b3036', verge: '#746970',
  ...(BASALT && { // ash on the roads, so the horde stands out
    low: '#4b4757', lowDark: '#433f4e', high: '#625d70', highDark: '#595467', lip: '#8f8a9c', line: '#211c28',
    face: '#3f3a4b', rib: '#221d29', shine: '#6f6a7d', foot: '#38333f', road: '#b7aca8', roadDark: '#a99e9b', roadShade: '#857a7a', roadLine: '#2b242e', verge: '#6d6470',
  }),
});
const LAVA = ({ dark: '#c5361a', base: '#ee5a1f', warm: '#ff8b2b', bright: '#ffc83e', edge: '#ffe27a', crust: '#5a2e2e', crustLine: '#8a2a1a' });
const WATER = ({ far: '#2c7fa6', deep: '#3f9fc0', base: '#5bbdd2', edge: '#c4eef0' });
const TOWN = ({ earth: '#cfae78', dark: '#c29f68', green: '#93b02c', greenLine: '#5c7a18', stone: '#c9bba6', stoneDark: '#b5a690', joint: '#8c7c6a', line: '#8a6238', ...(MAP.id === 4 && { green: '#b3ac52', greenLine: '#6f6a24' }), ...(MAP.id === 6 && { green: '#93a14c', greenLine: '#59642c' }), ...(MAP.id === 5 && { earth: '#dcbd8e', dark: '#d2b080', green: '#9aac5f', greenLine: '#5f6d34', stone: '#d8c4a4', stoneDark: '#c8b18e' }) });
const DEEP = '#241a20';
const CLIFF = 11; // height of the cliff behind the field
const SHORE = 7; // and of the one that drops into the sea
const BANK = 4.6; // height of the high ground between the roads

export function paintMap() {
  const map = document.createElement('canvas');
  const light = document.createElement('canvas'); // the molten parts alone, so the game can make them pulse
  for (const c of [map, light]) { c.width = W; c.height = H; }
  const g = map.getContext('2d', { willReadFrequently: true }); // thousands of clipped shapes: the graphics card runs out of memory
  const q = light.getContext('2d');
  for (const c of [g, q]) { c.scale(S, S); c.translate(-AREA.x0, -AREA.y0); }

  const toRift = distanceField([curve(RIFT)]);
  const toRoad = distanceField(ROADS.map(curve));
  const beyond = RING || MAP.coast || MAP.behind ? [] : [[[40, 0], [140, 0]], [[60, 0], [58, -36], [65, -96]], [[60, 0], [58, 34], [65, 112]]].map((l) => curve(l.map(([x, y]) => ({ x: CORE.x + x, y: CORE.y + y })))); // the town goes on past the field on wide screens
  const toStreet = distanceField([...STREETS.map(curve), ...beyond]);
  const height = grid((x, y) => highGround(x, y) + (fbm(x, y, 14) - 0.5) * 6);
  const toRavine = distanceField(RAVINES.map(curve));
  const pit = depthField(PITS, 3);
  // 1 where the land has turned to hell, 0 where it still lives. It creeps over the rift in tongues.
  const toMiddle = distanceField([curve(RIFT).map(({ x, y }) => ({ x, y }))]);
  const was = grid((x, y) => BASALT ? smooth(6, 60, outside(x, y) - Math.max(0, CORE.x - x) * 0.45 + (fbm(x + 40, y + 300, 40) - 0.5) * 90) : 1 - smooth(14, 95, toMiddle(x, y) * (overRift(x, y) ? 1 : -1) + (fbm(x + 40, y + 300, 44) - 0.5) * 120));
  const hell = HEALED ? () => 0 : was;
  const toWall = grid(outside);
  const isHell = (x, y) => hell(x, y) > 0.5;
  const clipped = (path, draw) => { g.save(); g.clip(path); draw(); g.restore(); };
  const fill = (path, color) => { g.fillStyle = color; g.fill(path); };
  const stroke = (path, width, color) => { g.lineJoin = 'round'; g.lineWidth = width; g.strokeStyle = color; g.stroke(path); };
  const all = rect(AREA.x0 - 20, AREA.y0 - 20, AREA.x1 - AREA.x0 + 40, AREA.y1 - AREA.y0 + 40);

  const patch = grid((x, y) => fbm(x + 300, y * 1.5, 24) - 0.52);
  const open = grid((x, y) => fbm(x + 260, y + 30, 34));
  const riverbed = curve(RIFT);
  const roads = ROADS.map(curve);
  const wall = grid((x, y) => { const [top, bottom] = cliffs(x); return BASALT && x < 68 ? -60 : top > bottom - 40 ? 60 : top - 4 - y + (fbm(x, 77, 9) - 0.5) * 5 - CLIFF; }); // above 0 on top of the northern cliff
  const beyondSouth = grid((x, y) => { const [top, bottom] = cliffs(x); return top > bottom - 40 || (BASALT && x < 68) ? -60 : y - bottom - 4 + (fbm(x, 177, 12) - 0.5) * 5; });
  const town = grid((x, y) => -toWall(x, y) + (fbm(x, y + 40, 11) - 0.5) * 9);
  const street = grid((x, y) => 4.6 - Math.min(toStreet(x, y), ...CORES.map((c) => Math.hypot(x - c.x, (y - c.y) / 0.8) - 20)));
  const road = grid((x, y) => 6.6 - toRoad(x, y) - (fbm(x, y + 900, 13) - 0.5) * 3);
  const both = (f, h) => (x, y) => Math.min(f(x, y), f(x, y - h)); // what is left of a hole below the bank at its back
  const riverside = (x, y) => 1.4 - toRift(x, y);
  const quay = (x) => MAP.coast && Math.abs(x - CORE.x) < 122;

  const ripples = (field, dense) => { // short waves lying on the water
    for (let y = AREA.y0; y < AREA.y1; y += 4.4) for (let x = AREA.x0; x < AREA.x1; x += 13) {
      const [u, v, l] = [x + hash(x, y) * 11, y + hash(y, x) * 3, 2.4 + hash(x, y + 9) * 4.4];
      if (hash(x + 5, y) > dense || field(u, v) < 2.6 || field(u - l, v) < 2 || field(u + l, v) < 2) continue;
      fill(shape([u - l, v], [u - l * 0.4, v - 1.5, u, v - 0.5], [u + l * 0.5, v + 0.5, u + l, v - 0.5], [u + l * 0.4, v + 1.3, u, v + 0.4], [u - l * 0.4, v - 0.5, u - l, v]), field(u, v) > 17 ? WATER.base : WATER.edge);
    }
  };
  const water = (field, dense = 0.42) => {
    const { path } = trace(field);
    const wavy = (deep) => trace((x, y) => field(x, y) - deep + (fbm(x, y * 1.6, 20) - 0.5) * 7).path;
    fill(path, WATER.base);
    clipped(path, () => { fill(wavy(6.5), WATER.deep); fill(wavy(17), WATER.far); ripples(field, dense); stroke(path, 3.4, WATER.edge); });
  };
  const slabs = [];
  cells(15, 1.2, 55, (...slab) => slabs.push(slab));
  const paint = (C, hard, front) => {
    const dead = C === HELL;
    // Rock below an edge of the land, `h` high. The rock hangs from the southern sides of what stands out, or with `inner` from the northern ones of a hole.
    const face = (loops, h, inner, K = C) => {
      const columns = [];
      for (const loop of loops) {
        const quads = loop.map((a, i) => { const b = loop[(i + 1) % loop.length]; return [a, b, [b[0], b[1] + h], [a[0], a[1] + h]]; });
        const rock = new Path2D();
        for (const [a, ...rest] of quads) { rock.moveTo(...a); for (const p of rest) rock.lineTo(...p); rock.closePath(); }
        stroke(rock, 1.6, K.line); fill(rock, K.line);
        let run = [];
        const side = inner ? 1 : -1;
        for (let i = 0; i <= loop.length; i++) {
          const [a, b] = [loop[i % loop.length], loop[(i + 1) % loop.length]];
          if (i < loop.length && (b[0] - a[0]) * side > 0.02) { if (!run.length) run.push(a); run.push(b); continue; }
          if (run.length) columns.push(side > 0 ? run : run.reverse());
          run = [];
        }
      }
      for (const run of columns) {
        const yAt = (x) => { const i = Math.max(1, run.findIndex((p) => p[0] >= x)); const [[ax, ay], [bx, by]] = [run[i - 1], run[i]]; return ay + ((by - ay) * (x - ax)) / (bx - ax || 1); };
        const end = run.at(-1)[0];
        for (let x = run[0][0]; x < end - 0.05;) {
          const n = Math.round(x * 5 + run[0][1]);
          const w = BASALT && dead ? 3.1 : 2.2 + hash(n, 3) * 3.2 + h * 0.12;
          const to = end - x - w < 1 ? end : x + w;
          const [low, tone] = [h * (0.8 + hash(n, 5) * 0.24), hash(n, 7)];
          const [y0, y1] = [yAt(x), yAt(to)];
          const slant = (to - x) * 0.36;
          fill(shape([x + 0.15, y0], [to - 0.15, y1], [to - 0.15 - hash(n, 9) * 0.6, y1 + low * 0.94], [x + (to - x) * 0.5, (y0 + y1) / 2 + low], [x + 0.2, y0 + low * 0.9]), tone > 0.3 ? K.face : darker(K.face, 0.12));
          fill(shape([x + 0.3, y0], [x + slant, y0 + 0.4], [x + slant * (0.7 + tone * 0.5), y0 + low * (0.5 + tone * 0.35)], [x + 0.35, y0 + low * 0.72]), K.shine);
          fill(shape([to - slant * 0.8, y1], [to - 0.15, y1], [to - 0.3, y1 + low * 0.92], [to - slant * 0.6, y1 + low * 0.96]), K.rib);
          if (h > 4 && tone > 0.62) line(g, [[x + 0.5, y0 + low * 0.5], [x + slant * 1.5, y0 + low * 0.58]], 0.4, K.rib);
          x = to;
        }
      }
      return columns;
    };

    // The open ground: patches of turf, or in hell slabs of rock with fire between them.
    const ground = (path, base, shade, broken) => clipped(path, () => {
      fill(path, base);
      if (!dead) {
        fill(trace(patch).path, shade);
        for (let k = 0; k < (AREA.x1 - AREA.x0) * (AREA.y1 - AREA.y0) * 0.0035; k++) { // blades of grass where two tones meet
          const [x, y] = [AREA.x0 + hash(k, 71) * (AREA.x1 - AREA.x0), AREA.y0 + hash(k, 72) * (AREA.y1 - AREA.y0)];
          if (Math.abs(patch(x, y)) < 0.05) for (const [u, l] of [[-0.9, 1.3], [0, 1.9], [0.9, 1.2]]) line(g, [[x + u * 0.6, y], [x + u, y - l]], 0.4, patch(x, y) > 0 ? darker(shade, 0.12) : lighter(base, 0.2));
        }
        if (front) { stroke(front, 13, shade); stroke(front, 9, '#a08a3a'); stroke(front, 4, darker('#a08a3a', 0.3)); }
        return;
      }
      slabs.forEach(([poly, middle, id]) => {
        const rough = poly.flatMap(([x, y], i) => { const [u, v] = poly[(i + 1) % poly.length]; return [0, 0.34, 0.67].map((t) => [x + (u - x) * t, y + (v - y) * t]); })
          .map(([x, y]) => [x + (noise(x * 0.5, y * 0.5) - 0.5) * 2.6, y + (noise(x * 0.5 + 50, y * 0.5) - 0.5) * 2]);
        const wide = rough.map(([x, y]) => (broken && hell(x, y) > 0.82 && toRift(x, y) > 5 ? Math.max(0, Math.min(1.7, (open(x, y) - 0.535) * 11)) : 0));
        const split = rough.map(([x, y], i) => wide[i] * 1.25 + Math.max(0, Math.min(0.42, (open(x, y) - 0.4) * 5)));
        const tone = patch(...middle) + (id - 0.5) * 0.09 > 0 ? base : shade;
        const top = inset(rough, middle, split);
        fill(outline([rough]), C.line);
        if (wide.some((w) => w > 0)) { fill(outline([inset(rough, middle, wide.map((w) => (w ? -0.1 : 0.3)))]), LAVA.bright); fill(outline([inset(rough, middle, wide.map((w) => w * 0.42 + (w ? 0 : 0.4)))]), LAVA.base); fill(outline([inset(rough, middle, wide.map((w) => (w ? w * 0.9 : 0.1)))]), C.line); }
        fill(outline([top]), tone); stroke(outline([top]), 0.12, tone);
        if (split.some((d) => d > 0.3)) for (let i = 0; i < top.length; i++) { // light catches the edges that look up
          const [[x, y], [u, v]] = [top[i], top[(i + 1) % top.length]];
          if ((v - y) - (u - x) * 1.3 < -0.6 && split[i] > 0.3 && split[(i + 1) % top.length] > 0.3) line(g, [[x + 0.35, y + 0.4], [u + 0.35, v + 0.4]], 0.5, C.lip);
          else if ((v - y) - (u - x) * 1.3 > 1.5 && wide[i] > 0.4) line(g, [[x - 0.4, y - 0.5], [u - 0.4, v - 0.5]], 0.8, C.foot);
        }
        if (id > 0.72) { const [mx, my] = middle; const a = id * 40; line(g, [[mx - 2 * Math.cos(a), my - 1.6 * Math.sin(a)], [mx + 0.4, my + 0.5], [mx + 2.6 * Math.cos(a + 0.5), my + 1.8 * Math.sin(a + 0.5)]], 0.35, C.rib); }
      });
      if (front) stroke(front, 1.8, C.line);
    });

    // Land that stands out: its shadow, its rock, and its top with a bright rim.
    const raised = (field, h, broken) => {
      const { loops, path } = trace(field, hard);
      if (h) { g.save(); g.translate(0, h); stroke(path, 4.6, C.foot); g.restore(); }
      const runs = h ? face(loops, h, false) : [];
      stroke(path, 1.7, C.line);
      const fringe = new Path2D(); // turf, or a last crumbling row of stone, hangs over the edge
      for (const run of runs) for (let i = 1; i < run.length; i++) {
        const [[ax, ay], [bx, by]] = [run[i - 1], run[i]];
        const n = Math.max(1, Math.round((bx - ax) / 1.9));
        for (let k = 0; k < n; k++) { const at = (t) => [ax + ((bx - ax) * (k + t)) / n, ay + ((by - ay) * (k + t)) / n]; const d = 0.5 + hash(Math.round((ax + k) * 7), 21) * h * 0.24; const [p, m, q2] = [at(0), at(0.5), at(1)]; fringe.moveTo(p[0], p[1] - 0.6); fringe.lineTo(p[0], p[1]); fringe.quadraticCurveTo(m[0], m[1] + d * 2, ...q2); fringe.lineTo(q2[0], q2[1] - 0.6); }
      }
      if (!dead) { stroke(fringe, 1.3, C.line); fill(fringe, C.lip); }
      ground(path, C.high, C.highDark, broken);
      clipped(path, () => { stroke(path, dead ? 3 : 3.6, C.lip); if (dead) { g.save(); g.translate(0.5, 0.6); stroke(path, 1, lighter(C.lip, 0.2)); g.restore(); } });
      for (const run of runs) for (const [x, y] of run) if (hash(Math.round(x * 9), Math.round(y * 9)) > 0.93) rock(g, x + 1, y + h + 1.4, 0.8 + hash(Math.round(x), 4) * 0.9, dead ? C.low : '#a39c96');
    };

    // Fire that flows along `bed`: streams of three heats, and crust that drifts on it in plates.
    const lava = (field, bed) => {
      const { path } = trace(field);
      fill(path, LAVA.base);
      clipped(path, () => {
        if (!bed) { fill(trace((x, y) => field(x, y) - 2.6).path, LAVA.warm); fill(trace((x, y) => Math.min(field(x, y) - 3.6, (fbm(x * 0.6, y, 7) - 0.53) * 20)).path, LAVA.bright); fill(trace((x, y) => Math.min(field(x, y) - 5, (fbm(x * 0.6 + 90, y, 8) - 0.58) * 20)).path, LAVA.base); stroke(path, 2.4, LAVA.edge); return; }
        for (const [color, n, w, wide] of [[LAVA.dark, 0.5, 6.5, 0.9], [LAVA.warm, 0.62, 5.2, 0.75], [LAVA.bright, 0.4, 3, 0.55]]) for (let k = 0; k < bed.length * n; k++) {
          const i = Math.floor(hash(k, w * 10) * bed.length);
          fill(strand(bed, i, 5 + Math.floor(hash(k, w * 10 + 1) * 9), (hash(k, w * 10 + 2) * 2 - 1) * wide, w * (0.6 + hash(k, w * 10 + 3) * 0.7)), color);
        }
        stroke(path, 6, LAVA.warm); stroke(path, 3.4, LAVA.edge);
        for (let k = 0; k < bed.length * 0.24; k++) { // crust
          const p = bed[Math.floor(hash(k, 401) * bed.length)];
          const [r, off] = [2.6 + hash(k, 402) ** 2 * 6.4, (hash(k, 403) * 2 - 1) * 0.62 * (p.w ?? 1)];
          const next = bed[Math.min(bed.length - 1, bed.indexOf(p) + 1)];
          const a = Math.atan2(next.y - p.y, next.x - p.x);
          const [cx, cy] = [p.x - Math.sin(a) * off, p.y + Math.cos(a) * off];
          if (field(cx, cy) < r * 0.8 + 1.5) continue;
          const plate = Array.from({ length: 8 }, (_, i) => { const t = (i / 8) * 6.283 + hash(k, i + 410) * 0.5; const d = r * (0.72 + hash(i, k + 420) * 0.45); const [u, v] = [Math.cos(t) * d * 1.35, Math.sin(t) * d * 0.72]; return [cx + u * Math.cos(a) - v * Math.sin(a), cy + u * Math.sin(a) + v * Math.cos(a)]; });
          const crust = outline([plate]);
          stroke(crust, 2.2, LAVA.bright); stroke(crust, 1, LAVA.crustLine); fill(crust, LAVA.crust);
          clipped(crust, () => { g.translate(-0.7, -0.9); fill(outline([inset(plate, [cx, cy], r * 0.3)]), '#74434a'); });
          if (r > 5) line(g, [plate[1], [cx + 0.6, cy], plate[5]], 0.7, LAVA.base);
        }
      });
    };
    // A hole in the land with rock at its back.
    const sunk = (field, h, K, draw) => {
      const { loops, path } = trace(field, hard);
      if (!loops.length) return;
      stroke(path, 1.8, C.line);
      clipped(path, () => { fill(path, C.line); face(loops, h, true, K); draw(both(field, h)); });
    };

    ground(all, C.low, C.lowDark, true);

    // ---- roads
    const lane = trace(road);
    stroke(lane.path, 6.8, C.verge); stroke(lane.path, 1.8, C.roadLine); fill(lane.path, C.roadShade);
    clipped(lane.path, () => {
      g.save(); g.translate(0.9, 1.3); fill(lane.path, C.road); g.restore();
      roads.forEach((r, n) => { for (let k = 0; k < r.length * 0.55; k++) fill(strand(r.map(({ x, y }) => ({ x, y })), Math.floor(hash(k, n + 81) * r.length), 3 + Math.floor(hash(k, n + 82) * 6), (hash(k, n + 83) > 0.5 ? 1 : -1) * (1.6 + hash(k, n + 84) * 2.4), 1.2 + hash(k, n + 85) * 1.3), C.roadDark); });
      cells(7, 1.5, 12, (poly, middle, id) => { if (id > 0.76 && road(...middle) > 2.6) { const slab = outline([inset(poly, middle, 0.8)]); fill(slab, id > 0.88 ? C.roadDark : lighter(C.road, 0.16)); stroke(slab, 0.45, C.roadShade); } });
    });

    raised(height, BANK, true);

    // ---- holes: ponds where the land lives, fire where it does not, ravines
    if (PITS.length) sunk(pit, 3.4, C, (f) => (dead ? lava(f) : water(f, 0.9)));
    if (RAVINES.length) sunk((x, y) => -toRavine(x, y), 3.4, C, (f) => { fill(trace(f, hard).path, DEEP); if (MAP.coast) { const wet = (x, y) => Math.min(f(x, y), 40 - toRift(x, y)); water(wet); } });

    // ---- the town
    const { loops: edges, path: yard } = trace(town);
    for (const loop of edges) loop.forEach((a, i) => { const b = loop[(i + 1) % loop.length]; if (toRoad(...a) > 6) line(g, [a, b], 1.6, TOWN.line); });
    clipped(yard, () => {
      fill(yard, TOWN.dark); fill(trace((x, y) => patch(x, y) + 0.02).path, TOWN.earth);
      const lawn = trace(grid((x, y) => fbm(x + 900, y, 17) - 0.56)).path;
      stroke(lawn, 1.4, TOWN.greenLine); fill(lawn, TOWN.green); clipped(lawn, () => stroke(lawn, 1.8, LIVING.lip));
      const paved = trace(street).path;
      stroke(paved, 1.5, TOWN.line); fill(paved, TOWN.joint);
      clipped(paved, () => cells(2.9, 1.35, 9, (poly, middle, id) => {
        if (street(...middle) < -2 || town(...middle) < -3) return;
        const stone = inset(poly, middle, 0.24);
        fill(outline([stone]), id > 0.6 ? TOWN.stone : id > 0.12 ? TOWN.stoneDark : darker(TOWN.stoneDark, 0.1));
        if (id > 0.45) { g.save(); g.translate(-0.12, -0.16); fill(outline([inset(stone, middle, 0.55)]), lighter(TOWN.stone, 0.22)); g.restore(); }
      }));
    });

    // ---- the cliffs that close the field, and the sea
    raised(wall, CLIFF, false);
    if (MAP.coast) {
      const { loops, path } = trace(beyondSouth, hard);
      stroke(path, 1.6, C.line); fill(path, C.line);
      const runs = face(loops, SHORE, true);
      for (const run of runs) for (let row = 0; row < 3; row++) for (let x = Math.floor(run[0][0] / 5.2) * 5.2 + row * 2.6; x < run.at(-1)[0]; x += 5.2) { // dressed stone below the harbor
        if (!quay(x) || !quay(x + 5.2)) continue;
        const at = (u) => { const i = Math.max(1, run.findIndex((p) => p[0] >= u)); const [[ax, ay], [bx, by]] = [run[i - 1], run[i]]; return ay + ((by - ay) * (Math.min(Math.max(u, ax), bx) - ax)) / (bx - ax || 1); };
        const [a, b, v] = [at(x), at(x + 5.2), 0.5 + row * 2.3];
        ink(g, shape([x + 0.2, a + v], [x + 5, b + v], [x + 5, b + v + 2], [x + 0.2, a + v + 2]), hash(Math.round(x), row) > 0.5 ? TOWN.stone : TOWN.stoneDark, 0.25, TOWN.joint);
      }
    } else raised(beyondSouth, 0, false);

    // ---- the rift
    const wet = MAP.coast || HEALED;
    sunk(riverside, 4.4, wet ? C : { line: C.line, face: '#7d3a2c', rib: C.rib, shine: '#b0502c' }, (f) => { if (wet) { if (!MAP.coast) water(f); } else lava(f, riverbed); });
  };

  const front = HEALED ? null : trace(grid((x, y) => hell(x, y) - 0.5)).path;
  paint(LIVING, false, front);
  if (front) clipped(front, () => paint(HELL, true, front));
  if (MAP.coast) water((x, y) => Math.max(both(riverside, 4.4)(x, y), beyondSouth(x, y) - SHORE)); // once for both lands, or a seam shows in the sea

  if (!HEALED) { // the molten parts are the only ones this red: what shows of them glows
    const [from, hot] = [g.getImageData(0, 0, W, H).data, q.createImageData(W, H)];
    for (let i = 0; i < from.length; i += 4) {
      const [r, y, b] = [from[i], from[i + 1], from[i + 2]];
      if (!(r > 235 && r - b > 110) && !(r > 185 && y < r * 0.5)) continue;
      const heat = 0.3 + Math.max(0, y - 90) * 0.0045;
      hot.data.set([255, 150 + heat * 80, 60, 255 * heat * 0.6], i);
    }
    q.putImageData(hot, 0, 0);
  }

  for (const b of BRIDGES) if (!TIDAL.includes(b)) (b === BRIDGES[MAP.ribs] ? ribs : bridge)(g, q, b); // the game itself draws what the tide moves over
  if (!HEALED) PORTALS.forEach((p, i) => { if (!MAP.late?.[i] && !(BASALT && i === 0)) gate(g, q, p); }); // nor what opens later
  for (const o of OUTPOSTS) (o.sinks < Infinity ? HEALED ? tarn : hollow : knoll)(g, o, isHell(o.x, o.y));
  for (const s of ANNEX ? [...SLOTS, ANNEX] : SLOTS) if (s.place !== 'wall') { g.save(); g.translate(s.x, s.y); spot(g, s.place, isHell(s.x, s.y)); g.restore(); }

  // Everything that stands, from the back to the front.
  const things = [];
  const stand = (x, y, draw) => things.push({ y, draw: () => draw(g, x, y) });
  const clear = (x, y, r) => !(BASALT && x > 856 && y > 130 && y < 350) && toRift(x, y) > r + 3 && toRavine(x, y) > r + 1 && pit(x, y) < -r - 1 && outside(x, y) > 12 + r && OUTPOSTS.every((o) => Math.hypot(x - o.x, y - o.y) > 17 + r)
    && SLOTS.every((s) => Math.hypot(x - s.x, y - s.y) > 14 + r) && PORTALS.every((p) => Math.hypot(x - p.x, y - p.y) > 20 + r) && (MAP.props ?? []).every(([kind, px, py]) => kind === 'peak' || Math.hypot(x - px, y - py) > 13 + r) && [...ROCKS, ...BONES].every((s) => Math.hypot(x - s[0], y - s[1]) > s[2] + 2 + r);
  const ends = RING ? [] : LINES.flatMap((l) => [l[0], l.at(-1)]); // where a wall meets the cliff
  for (let gy = AREA.y0; gy < AREA.y1 + 14; gy += 6.4) { // the woods, and the spires of hell, on the cliffs
    for (let gx = AREA.x0 - 4; gx < AREA.x1 + 6; gx += 8.4) {
      const [x, y] = [gx + (Math.round(gy / 6.4) % 2) * 4.2 + (rnd() - 0.5) * 3.4, gy + (rnd() - 0.5) * 2.6];
      const [top, bottom] = cliffs(x);
      if ((top < bottom - 40 && y > top - 4 - CLIFF - 3 && (MAP.coast || y < bottom + 13)) || toRift(x, y) < 8 || ends.some((c) => Math.hypot(x - c.x, (y - c.y - 9) / 1.4) < 15)) continue;
      if (MAP.behind && (ends.some((c) => Math.hypot(x - c.x, y - c.y + 4) < 20) || MAP.props.some(([kind, px, py, k]) => (kind === 'peak' || (kind === 'columns' && px < CORE.x)) && Math.abs(x - px) < 32 * k && y > py - 38 * k && y < py + 2))) continue;
      const thick = fbm(x, y, 40);
      if (HEALED && was(x, y) > 0.5) { if (thick <= 0.5 && rnd() < 0.2) rnd(); if (thick > 0.37) stand(x, y, (c, u, v) => grown(c, u, v, 4.6 + hash(u, v) * 1.9)); } // uses up as much chance as below, so that every other tree stays where it was
      else if (!isHell(x, y)) { if (thick > 0.37 && !BASALT) stand(x, y, (c, u, v) => grown(c, u, v, 4.6 + hash(u, v) * 1.9)); } else if (thick > 0.5) stand(x, y, (c, u, v) => spire(c, u, v, 8 + hash(u, v) * 13));
      else if (rnd() < 0.2) stand(x, y, rnd() < 0.5 ? deadTree : (c, u, v) => rock(c, u, v, 1.6 + hash(u, v) * 2, '#5a515c'));
    }
  }
  for (let k = 0; k < (AREA.x1 - AREA.x0) * FIELD.h * 0.0156; k++) { // small things on the field
    const [x, y] = [AREA.x0 + rnd() * (AREA.x1 - AREA.x0), rnd() * FIELD.h];
    const [top, bottom] = cliffs(x);
    if (y < top + 4 || y > bottom - 2 || !clear(x, y, 0) || toRoad(x, y) < 9.5) continue;
    const h = height(x, y);
    if (h < 2.6 && h > -BANK - 2) continue;
    if (isHell(x, y)) { if (k % 11 === 0) stand(x, y, (c, u, v) => rock(c, u, v, 0.9 + hash(u, v) * 1.7, '#5a515c')); else if (k % 47 === 1 && clear(x, y, 5)) stand(x, y, deadTree); else if (k % 61 === 2 && clear(x, y, 5)) stand(x, y, (c, u, v) => spire(c, u, v, 7 + hash(u, v) * 5)); }
    else if (k % 15 === 0 && clear(x, y, 4) && h > 4) stand(x, y, (c, u, v) => grown(c, u, v, 3.8 + hash(u, v) * 1.4));
    else if (k % 13 === 1) stand(x, y, (c, u, v) => rock(c, u, v, 0.8 + hash(u, v) * 1.2, '#a39c96'));
    else if (k % 3 === 0) stand(x, y, tuft);
    else if (k % 29 === 2) stand(x, y, flower);
  }
  for (const [x, y, rx, ry] of ROCKS) stand(x, y + ry * 0.6, (c, u, v) => { rock(c, u, v, rx * 1.05, isHell(x, y) ? '#6d636e' : '#a8a29e', ry * 1.7); rock(c, u + rx * 0.9, v + 1.6, rx * 0.4, isHell(x, y) ? '#5a515c' : '#96908c'); });
  HOUSES.forEach(([x, y, w, d, a], i) => makesWay(x, y, Math.max(w, d) / 2) || stand(x, y + (Math.abs(Math.sin(a)) > 0.7 ? w : d) * 0.36, (c, u, v) => home(c, u, v, w, d, a, i)));
  const free = (x, y, r) => toStreet(x, y) > 5 + r && outside(x, y) < -9 - r && y > cliffs(x)[0] + 6 && y < cliffs(x)[1] - 4 && CORES.every((c) => Math.hypot(x - c.x, y - c.y) > 24 + r)
    && SLOTS.every((s) => Math.hypot(x - s.x, y - s.y) > (s.place === 'plot' ? 15 : 12) + r) && HOUSES.every(([hx, hy, w, h]) => Math.hypot(x - hx, y - hy) > Math.max(w, h) / 2 + r + 1.5);
  const planted = [];
  const [west, north, south] = [Math.min(...CORNERS.map((c) => c.x)), Math.min(...CORNERS.map((c) => c.y)), Math.max(...CORNERS.map((c) => c.y))];
  const east = RING || MAP.coast || MAP.behind ? Math.max(...CORNERS.map((c) => c.x)) : AREA.x1;
  for (let k = 0; k < (east - west) * (south - north) * 0.03; k++) {
    const [x, y, r] = [west + rnd() * (east - west), north + rnd() * (south - north), 2.2 + rnd() * 1.4];
    if (!free(x, y, r) || planted.some((p) => Math.hypot(p[0] - x, p[1] - y) < 5.4)) continue;
    planted.push([x, y]);
    if (!makesWay(x, y, r + 5)) stand(x, y, k % 4 === 0 ? barrel : k % 4 === 1 ? (c, u, v) => grown(c, u, v, r + 0.8) : (c, u, v) => bush(c, u, v, leaves(u, v)));
  }
  for (const c of ends) stand(c.x, c.y, cornerTower); // the others carry the player's towers
  const trade = curve((MAP.trade ?? []).map(([x, y]) => ({ x, y })));
  for (let i = 1, gone = 12, side = 1; i < trade.length; i++) { // cypresses line the road between the towns
    const [a, b] = [trade[i - 1], trade[i]];
    gone += Math.hypot(b.x - a.x, b.y - a.y);
    if (gone < 11) continue;
    [gone, side] = [0, -side];
    const [nx, ny] = [-(b.y - a.y), b.x - a.x].map((n) => n / Math.hypot(b.x - a.x, b.y - a.y));
    const [x, y] = [b.x + nx * side * 12.5, b.y + ny * side * 12.5 + 2];
    if (clear(x, y, -3) && toRoad(x, y) > 8.5) stand(x, y, (c, u, v) => cypress(c, u, v, 13 + hash(u, v) * 5));
  }
  for (const [kind, x, y] of MAP.sea ?? []) stand(x, y, SEA[kind]);
  for (const [old, x, y, k] of MAP.props ?? []) {
    const kind = HEALED ? AFTER[old] ?? old : old;
    if (kind) stand(x, y, (c, u, v) => RELICT[kind](c, u, v, k ?? isHell(x, y)));
  }
  if (BASALT && !HEALED) stand(PORTALS[0].x, PORTALS[0].y + 40, () => mouth(g, q, PORTALS[0]));
  for (const t of things.sort((a, b) => a.y - b.y)) t.draw();
  return { map, glow: light };
}

// ---------- what lies in the sea ----------

const foam = (g, x, y, rx, ry) => ink(g, ellipse(x, y, rx, ry), '#c4eef0', 0);
const SEA = {
  // The street of the town goes on over the water, on planks.
  pier(g, x, y) {
    for (const py of [6, 18, 30]) for (const s of [-1, 1]) { foam(g, x + s * 6.6, y + py + 4, 3, 1.2); cel(g, rect(x + s * 6.6 - 1.2, y + py - 4, 2.4, 8.4, 0.4), '#7a4a2a', 0.7); }
    ink(g, rect(x - 6.4, y - 5, 12.8, 36, 0.6), '#6b4226', 0.6);
    for (let py = -4.6; py < 30; py += 3) ink(g, rect(x - 6.2 + hash(py, 3) * 0.8, y + py, 12 - hash(py, 7) * 0.8, 2.5, 0.3), hash(py, 1) > 0.5 ? '#c98f56' : '#b87a44', 0.25, '#5a3620');
    for (const s of [-1, 1]) for (const py of [4, 29]) drum(g, x + s * 6.4, y + py, 1.3, 3.6, '#8a5a34', { deck: '#d9a468' });
    barrel(g, x - 3, y + 12); barrel(g, x - 1, y + 14.6);
    block(g, x + 3.4, y + 23, 4.6, 3.6, 2, '#c98f56');
  },
  boat(g, x, y) {
    foam(g, x, y + 1.6, 12, 3.4);
    cel(g, shape([x - 10, y - 3.4], [x - 7.6, y + 2.4, x - 3, y + 2.6], [x + 5, y + 2.8], [x + 9.4, y + 1.4, x + 11, y - 4.6], [x, y - 1.6, x - 10, y - 3.4]), '#a86f3c', 1.2, 0.55);
    line(g, [[x - 9.4, y - 1.9], [x, y - 0.1], [x + 10, y - 2.6]], 0.8, '#f3e8d0');
    line(g, [[x, y - 1], [x, y - 17]], 1.7); line(g, [[x, y - 1], [x, y - 17]], 0.8, '#c08a50');
    cel(g, shape([x + 0.9, y - 16.4], [x + 9.6, y - 10, x + 8.8, y - 4], [x + 0.9, y - 5]), '#f3e8d0', 1.1);
    cel(g, shape([x - 0.9, y - 14.6], [x - 6.6, y - 8.6, x - 6.4, y - 4.8], [x - 0.9, y - 5.2]), '#d9634a', 0.8);
  },
  // A ship that came too late, or too early: the stern and two masts still stand out of the water.
  wreck(g, x, y) {
    const wood = '#6d5a56';
    foam(g, x + 1, y + 1.4, 21, 4.6);
    g.save(); g.translate(x, y); g.rotate(-0.16);
    for (const [mx, h, yard] of [[-2, 25, 7], [9, 17, 5]]) { line(g, [[mx, 0], [mx, -h]], 2.2); line(g, [[mx, 0], [mx, -h]], 1.2, '#8d7a72'); line(g, [[mx - yard, -h * 0.72], [mx + yard, -h * 0.76]], 1.6); line(g, [[mx - yard, -h * 0.72], [mx + yard, -h * 0.76]], 0.8, '#8d7a72'); }
    cel(g, shape([-8, -17.4], [-2.8, -18], [-3, -10], [-4.4, -12], [-5.6, -8.4], [-6.6, -11.4], [-7.8, -9.4]), '#b9b0a8', 0.9);
    cel(g, shape([-19, 3], [-18.6, -8.6], [-15, -9], [-14.4, -6], [-7, -4.4], [-5.4, -6.4], [-3.6, -3], [2, -2.4], [3.4, -4.8], [5, -1.8], [13, -0.6], [16.4, 3]), wood, 1.6, 0.6);
    for (const u of [-15.6, -11, -6.4, -1.4]) ink(g, ellipse(u, -2 + (u + 16) * 0.13, 1, 1.1), '#1c1216', 0.3);
    line(g, [[-18.4, -4.6], [-4, -1.8], [13, 1.2]], 0.5, darker(wood, 0.5));
    g.restore();
    line(g, [[x - 21, y + 2.2], [x - 9, y + 3.2], [x + 4, y + 2.6], [x + 18, y + 3]], 1.6, '#c4eef0');
  },
  reef(g, x, y) {
    foam(g, x, y + 1.2, 11, 3.4);
    for (const [dx, dy, h] of [[-4, -1, 9], [4.4, -0.6, 7], [0.6, 0.8, 13]]) spire(g, x + dx, y + dy, h + hash(x, dx) * 5);
    line(g, [[x - 9, y + 2.2], [x, y + 3.2], [x + 9, y + 2]], 1.3, '#c4eef0');
  },
};

// ---------- what an old battle left ----------

const BONE = '#e6d9b4';
const leaves = (x, y) => (MAP.id === 6 ? ['#7f8f3a', '#8c9440', '#74873a'][Math.floor(hash(x * 3, y * 3) * 3)] : MAP.id === 4 ? ['#8f9a3c', '#c9963a', '#a8a042'][Math.floor(hash(x * 3, y * 3) * 3)] : undefined); // undefined: green
const vertebra = (g, x, y, k) => { cel(g, shape([x - 5 * k, y + 1], [x - 5 * k, y - 4 * k], [x - 1.4 * k, y - 5 * k], [x, y - 9 * k], [x + 1.6 * k, y - 5 * k], [x + 5 * k, y - 4 * k], [x + 5 * k, y + 1], [x, y + 3 * k, x - 5 * k, y + 1]), BONE, 1, 0.6); };
// One long bone with knuckles at both ends.
function long(g, x, y, length, a, w) {
  g.save(); g.translate(x, y); g.rotate(a);
  shadow(g, 2, w * 1.2, length * 0.56, w);
  const [l, k] = [length / 2, w * 1.25];
  cel(g, shape([-l, -k], [-l - k * 1.3, -k * 1.2, -l - k, 0], [-l - k * 1.4, k * 1.3, -l, k], [-l + k * 1.6, w * 0.6], [l - k * 1.6, w * 0.6], [l, k], [l + k * 1.4, k * 1.2, l + k, 0], [l + k * 1.3, -k * 1.3, l, -k], [l - k * 1.6, -w * 0.6], [-l + k * 1.6, -w * 0.6]), BONE, w * 0.45, 0.65);
  g.restore();
}
const grown = (g, x, y, r) => { if (MAP.id !== 5) tree(g, x, y, r, leaves(x, y)); else if (fbm(x + 500, y, 26) + (hash(x, y) - 0.5) * 0.3 > 0.53) cypress(g, x, y, r * 3); else olive(g, x, y, r * 0.95); };

const RELICT = {
  vines(g, x, y, burnt) { // one row of a vineyard; burnt where hell has come
    const n = 6;
    shadow(g, x + 1, y + 0.8, n * 3.6, 1.6);
    for (const s of [-1, 1]) line(g, [[x + s * n * 3.2, y + 0.6], [x + s * n * 3.2, y - 6.6]], 1.3);
    line(g, [[x - n * 3.2, y - 4.6], [x + n * 3.2, y - 4.6]], 0.5, '#6b4a2c');
    for (let i = 0; i < n; i++) {
      const u = x + (i - (n - 1) / 2) * 6;
      if (burnt) { line(g, [[u, y], [u - 0.8, y - 3], [u + 1.6, y - 5.4]], 1.1, '#1d151b'); line(g, [[u - 0.6, y - 2.6], [u - 2.4, y - 5]], 0.8, '#1d151b'); continue; }
      line(g, [[u, y + 0.4], [u + 0.4, y - 3]], 1.2, '#5a3a22');
      cel(g, shape([u - 3.2, y - 3], [u - 3.6, y - 6.6, u - 0.6, y - 7], [u + 2.6, y - 7.6, u + 3.2, y - 4], [u + 1.4, y - 1.6, u - 3.2, y - 3]), hash(u, y) > 0.5 ? '#6f9440' : '#7ea24a', 0.7, 0.45, '#33451c');
      if (hash(y, u) > 0.35) for (const [dx, dy] of [[-0.7, 0], [0.7, 0], [0, 1.1]]) ink(g, ellipse(u + dx, y - 3.4 + dy, 0.85), '#6d3f8c', 0.2);
    }
  },
  hay(g, x, y) {
    shadow(g, x + 1, y + 0.4, 5.6, 2.2);
    cel(g, shape([x - 5, y], [x - 5.6, y - 6, x - 0.6, y - 9.4], [x + 5.4, y - 6.4, x + 5, y], [x, y + 1.8, x - 5, y]), '#e9c25a', 1.2, 0.6);
    line(g, [[x - 0.6, y - 8.4], [x - 0.6, y - 12]], 0.9, '#6b4226');
    for (const [a, b, c] of [[-3, -3, 0.8], [0.6, -5, 1], [2.6, -2.4, 0.8], [-1, -1.4, 0.7]]) line(g, [[x + a, y + b], [x + a + c, y + b + 1.8]], 0.4, '#a87c28');
  },
  sheep(g, x, y) {
    shadow(g, x, y + 0.2, 3.2, 1.1);
    const s = hash(x, y) > 0.5 ? 1 : -1;
    for (const u of [-1.4, 1.2]) line(g, [[x + u, y - 1.4], [x + u, y + 0.2]], 0.9);
    ink(g, ellipse(x, y - 2.5, 2.8, 2), '#fbf4e4', 0.5); ink(g, ellipse(x + s * 2.7, y - 3, 1.1, 1.2), '#4a3a34', 0.3);
  },
  shrine(g, x, y) { // a saint by the roadside, with flowers
    shadow(g, x + 1, y + 0.6, 6, 2.2);
    block(g, x, y, 7.4, 3, 2, '#d8c4a4'); block(g, x, y - 3, 5.4, 8, 1.6, '#efe2c4');
    ink(g, shape([x - 1.7, y - 4], [x - 1.7, y - 8], [x - 1.7, y - 10, x, y - 10], [x + 1.7, y - 10, x + 1.7, y - 8], [x + 1.7, y - 4]), '#3d6fa8', 0.35);
    ink(g, ellipse(x, y - 7.8, 0.8), '#f3d9b8', 0.2); ink(g, shape([x - 1, y - 4], [x, y - 7.2], [x + 1, y - 4]), '#fbf4e4', 0.2);
    cel(g, shape([x - 4, y - 10.6], [x, y - 14.6], [x + 4, y - 10.6]), '#c9573a', 0.7, 0.5);
    for (const [u, v] of [[-4.4, 1], [-3, 1.8], [3.4, 1.6], [4.6, 0.8]]) ink(g, ellipse(x + u, y + v, 0.9), '#e8452e', 0.25);
  },
  burnt(g, x, y) { // what is left of a farm: two walls, a chimney, a beam
    shadow(g, x + 1, y + 1, 15, 4.4);
    cel(g, shape([x - 12, y], [x - 12, y - 9], [x - 9, y - 11], [x - 6.6, y - 7], [x - 3, y - 8], [x - 0.6, y - 4], [x + 3, y - 5], [x + 5, y - 2], [x + 6, y]), '#8d7f7a', 1.2, 0.55);
    ink(g, rect(x - 9.4, y - 5.6, 2.6, 3), '#241a20', 0.4);
    block(g, x + 9, y - 0.6, 5, 17, 2, '#7a6c68'); hole(g, x + 9, y - 3, 1.6, 2.2);
    line(g, [[x - 5, y - 0.6], [x + 4, y - 9]], 2.4); line(g, [[x - 5, y - 0.6], [x + 4, y - 9]], 1.2, '#4a3632');
    flame(g, x - 2, y + 0.6, 0.9); flame(g, x + 4.6, y + 1, 0.7);
  },
  neck(g, x, y) { for (const [dx, dy, k] of [[-9, -2, 1.05], [2, -1, 1.15], [13, 1, 1.2]]) vertebra(g, x + dx, y + dy, k); },
  hand(g, x, y) { long(g, x - 2, y + 2, 20, -1.1, 2); for (const [a, l] of [[-2.7, 8], [-2.2, 10], [-1.75, 10], [-1.2, 8]]) long(g, x - 7 + Math.cos(a) * 9, y - 9 + Math.sin(a) * 6, l, a, 1); },
  bone(g, x, y) { long(g, x, y, 52, 0.2, 3.8); },
  leg(g, x, y) { long(g, x + 2, y + 17, 36, 2.67, 2.8); long(g, x, y - 3, 46, 0.42, 3.6); },
  ox(g, x, y) { // a pack ox of the old army: long horned skull, humped back, ribs into the ground
    shadow(g, x + 1, y + 1, 19, 4);
    for (let i = 0; i < 6; i++) { const [u, h] = [x - 6 + i * 3.7, 11.5 - Math.abs(i - 1.6) * 1.5]; cel(g, shape([u - 1, y - h], [u - 3.4, y - h * 0.4, u - 0.4, y + 0.6], [u - 0.6, y - h * 0.5, u + 1.2, y - h]), BONE, 0.6, 0.5); }
    const back = shape([x - 9, y - 9], [x - 2, y - 15, x + 6, y - 11], [x + 13, y - 8, x + 19, y - 1], [x + 12, y - 5.4, x + 6, y - 8.4], [x - 2, y - 12, x - 9, y - 6]);
    cel(g, back, BONE, 0.8, 0.6);
    cel(g, shape([x - 10, y - 8], [x - 16, y - 13, x - 13, y - 17], [x - 11.6, y - 12, x - 8, y - 10]), '#cbb98c', 0.6, 0.5);
    cel(g, shape([x - 8, y - 9], [x - 13, y - 9], [x - 19, y - 2.4], [x - 17.6, y + 0.6], [x - 11, y - 1.6], [x - 8, y - 4]), BONE, 0.8, 0.6);
    ink(g, ellipse(x - 12, y - 5.8, 1.2, 1), '#2b1a14', 0);
  },
  sword(g, x, y) {
    const a = (hash(x, y) - 0.5) * 0.9;
    shadow(g, x + 1, y + 0.3, 3, 1);
    g.save(); g.translate(x, y); g.rotate(a);
    cel(g, rect(-0.8, -9, 1.6, 9.4), '#b9b4b0', 0.4, 0.45); cel(g, rect(-2.8, -10, 5.6, 1.4, 0.4), '#8a5a2c', 0.3, 0.4); cel(g, rect(-0.6, -13, 1.2, 3.2, 0.4), '#5a3620', 0.2, 0.4);
    g.restore();
  },
  shield(g, x, y) {
    shadow(g, x + 0.8, y + 0.8, 4.2, 1.6);
    const c = hash(y, x) > 0.5 ? '#4a78b8' : '#b8483a';
    g.save(); g.translate(x, y); g.rotate(0.4);
    cel(g, shape([-3.8, -6], [0, -7], [3.8, -6], [3.8, -1.6, 0, 1.4], [-3.8, -1.6, -3.8, -6]), c, 0.8, 0.5); line(g, [[0, -6.4], [0, 0.4]], 1, '#e9dcc0'); line(g, [[-3.2, -3.8], [3.2, -3.8]], 1, '#e9dcc0');
    g.restore();
  },
  banner(g, x, y) {
    shadow(g, x + 1, y + 0.3, 3, 1);
    line(g, [[x, y], [x + 1.6, y - 20]], 1.8); line(g, [[x, y], [x + 1.6, y - 20]], 0.9, '#9a6a3c');
    cel(g, shape([x + 1.8, y - 19.6], [x + 7, y - 18.4, x + 11, y - 19.4], [x + 10, y - 15], [x + 11.6, y - 13], [x + 8.4, y - 12.6], [x + 7, y - 8.6], [x + 5, y - 12], [x + 2, y - 10.4]), '#4a78b8', 0.9, 0.5);
    ink(g, ellipse(x + 1.6, y - 20.4, 1), '#ffc233', 0.35);
  },
  cart(g, x, y) {
    shadow(g, x, y + 1.4, 10, 3);
    g.save(); g.translate(x, y); g.rotate(-0.22);
    cel(g, shape([-9, -3], [7, -3], [8.4, -7], [-10, -7]), '#8a5a34', 0.8, 0.5); line(g, [[7, -4], [15, 1]], 1.6); line(g, [[7, -4], [15, 1]], 0.8, '#8a5a34');
    ink(g, ellipse(-4, -1.6, 3.6), '#6b4226', 0.6); ink(g, ellipse(-4, -1.6, 2.2), '#b1a857', 0.4); line(g, [[-7.4, -1.6], [-0.6, -1.6]], 0.7, '#6b4226'); line(g, [[-4, -5], [-4, 1.8]], 0.7, '#6b4226');
    g.restore();
  },
  grave(g, x, y) {
    ink(g, ellipse(x + 0.6, y + 2, 3.6, 1.9), '#8f7a48', 0.35, '#69501f');
    cel(g, shape([x - 2.4, y], [x - 2.4, y - 4.6], [x - 2.4, y - 7, x, y - 7], [x + 2.4, y - 7, x + 2.4, y - 4.6], [x + 2.4, y]), '#b3aca0', 0.6, 0.45);
    line(g, [[x - 1, y - 4.6], [x + 1, y - 4.6]], 0.4, '#6d675e'); line(g, [[x - 1, y - 3], [x + 1, y - 3]], 0.4, '#6d675e');
  },
  columns(g, x, y, k) { shadow(g, x + 2, y + 2, 21 * k, 6 * k); pillar(g, x, y, 19 * k, 48 * k); pillar(g, x - 11 * k, y + 5 * k, 9 * k, 20 * k); },
  tent(g, x, y) {
    shadow(g, x + 1, y + 1, 11, 3.4);
    cel(g, shape([x - 10, y + 1], [x - 1, y - 12], [x + 9.4, y + 0.6], [x, y + 2.4]), hash(x, y) > 0.5 ? '#e3d2ac' : '#c98a5a', 1.4, 0.7);
    ink(g, shape([x - 3.4, y + 1.8], [x - 1, y - 9.4], [x + 2.6, y + 1.9]), '#3a2620', 0.5); cel(g, shape([x + 0.4, y - 7], [x + 5.4, y + 1.2], [x + 2.6, y + 1.8]), '#f1e3c2', 0.5, 0.4);
    line(g, [[x - 1, y - 11], [x - 0.4, y - 15]], 1); cel(g, shape([x - 6.6, y - 5.2], [x - 3.2, y - 6], [x - 3.8, y - 2.6], [x - 7, y - 1.8]), '#8a9ab0', 0.5, 0.4); // a patch
  },
  campfire(g, x, y) {
    for (let i = 0; i < 7; i++) ink(g, ellipse(x + Math.cos(i * 0.9) * 4.4, y + Math.sin(i * 0.9) * 2.4, 1.2, 0.9), '#9a929c', 0.35);
    glow(g, x, y - 2, 13, '255,150,50', 0.5); line(g, [[x - 2.6, y + 0.6], [x + 2.6, y - 0.8]], 1.4, '#6b4226'); flame(g, x, y + 0.4, 1);
    for (const s of [-1, 1]) { line(g, [[x + s * 9 - 3, y + 2], [x + s * 9 + 3, y + 2.6]], 3); line(g, [[x + s * 9 - 3, y + 2], [x + s * 9 + 3, y + 2.6]], 1.8, '#a86f3c'); } // logs to sit on
  },
  chain(g, x, y, s) { // an iron post, and the links it lost: `s` is the side of the Mouth it stood on
    const iron = '#8b8794';
    shadow(g, x + 2, y + 2, 12, 4);
    drum(g, x, y + 2, 9, 4, '#565064'); drum(g, x, y - 1, 5, 20, iron, { top: 4 });
    ink(g, rect(x - 5.4, y - 12, 10.8, 3, 0.8), '#c9702c', 0.5); ink(g, rect(x - 5.2, y - 19.6, 10.4, 2.6, 0.8), '#c9702c', 0.5); // rust
    const at = [[8, -14, 0.9], [15, -8, 0.9], [22, -1 , 0.5], [31, 2, 0.05], [40, 1.4 - s * 2, -0.3], [53, 4 - s * 5, 0.4]];
    at.forEach(([u, v, a], i) => { g.save(); g.translate(x + u, y + v); g.rotate(a); if (i % 2) cel(g, rect(-5.6, -1.4, 11.2, 2.8, 1.4), iron, 0.6, 0.6); else { const p = rect(-6, -3.6, 12, 7.2, 3.6); p.addPath(rect(-3, -1.1, 6, 2.2, 1.1)); g.lineWidth = 1.1; g.strokeStyle = '#2b1a14'; g.stroke(p); g.fillStyle = iron; g.fill(p, 'evenodd'); line(g, [[-4, -2.4], [3.4, -2.4]], 0.7, lighter(iron, 0.4)); } g.restore(); });
  },
  idol(g, x, y) { // a squat horned thing of black stone, embers in its eyes
    shadow(g, x + 1, y + 1, 8, 3);
    block(g, x, y + 2, 13, 3.4, 2.4, '#565064');
    for (const s of [-1, 1]) cel(g, shape([x + s * 3.4, y - 13], [x + s * 9.6, y - 14, x + s * 8, y - 20.6], [x + s * 12.6, y - 13, x + s * 4.4, y - 8.6]), '#8f8a9c', 0.8, 0.55);
    cel(g, shape([x - 5.6, y - 0.6], [x - 6, y - 14, x, y - 15.6], [x + 6, y - 14, x + 5.6, y - 0.6]), '#6d667c', 1.6, 0.7);
    for (const s of [-1, 1]) ink(g, shape([x + s * 1, y - 9.6], [x + s * 4, y - 11.4], [x + s * 3.4, y - 8.6]), '#ff8a1e', 0.35);
    ink(g, shape([x - 3, y - 6], [x + 3, y - 6], [x + 2, y - 2.8], [x - 2, y - 2.8]), '#1a1219', 0.4); for (const u of [-1.4, 1.4]) ink(g, shape([x + u - 0.7, y - 6], [x + u, y - 4], [x + u + 0.7, y - 6]), '#efe3cb', 0.2);
  },
  vent(g, x, y) { // a chimney of the fire below
    shadow(g, x + 1, y + 1, 9, 3.2);
    cel(g, shape([x - 9, y + 1], [x - 5, y - 2.4, x - 3.4, y - 7.4], [x + 3.4, y - 7.4], [x + 4.6, y - 2.4, x + 8.4, y + 1], [x, y + 3.4, x - 9, y + 1]), '#6a5560', 1.4, 0.6);
    ink(g, ellipse(x, y - 7.4, 3.5, 1.5), '#ff8a1e', 0.6, '#1a1219'); ink(g, ellipse(x, y - 7.2, 1.7, 0.7), '#ffe27a', 0);
    line(g, [[x + 1, y - 6.4], [x + 2, y - 3], [x + 1.4, y - 0.4]], 1.1, '#ee5a1f');
    for (const [u, v, r] of [[0.6, -12, 2.4], [2.8, -16.6, 3.2], [1, -22, 2.4]]) { g.fillStyle = 'rgba(190,180,190,.42)'; g.fill(ellipse(x + u, y + v, r, r * 0.8)); }
  },
  peak(g, x, y, k) {
    const [h, w] = [(48 + hash(x, y) * 16) * k, (31 + hash(y, x) * 7) * k];
    const j = (k) => (hash(k, x) - 0.5) * 5;
    const ridge = [[x - w, y], [x - w * 0.62, y - h * 0.4 + j(1)], [x - w * 0.36, y - h * 0.5], [x + j(2), y - h], [x + w * 0.3, y - h * 0.62], [x + w * 0.5, y - h * 0.56 + j(3)], [x + w, y]];
    ink(g, shape(...ridge, [x, y + 6, x - w, y]), MAP.id === 5 ? '#a98f68' : '#8b7265', 0.9);
    g.fillStyle = MAP.id === 5 ? '#dcc89c' : '#b39a86'; g.fill(shape([x - w * 0.97, y - 0.6], ...ridge.slice(1, 4), [x - w * 0.06, y - h * 0.5], [x - w * 0.24, y - h * 0.3], [x - w * 0.16, y + 2])); // the side in the light
    ink(g, shape([x + j(2), y - h], [x - w * 0.2, y - h * 0.73], [x - w * 0.09, y - h * 0.68], [x, y - h * 0.76], [x + w * 0.09, y - h * 0.64], [x + w * 0.18, y - h * 0.76]), '#f7f1e2', 0.4);
    line(g, [[x + w * 0.4, y - h * 0.4], [x + w * 0.3, y - h * 0.22], [x + w * 0.46, y - h * 0.08]], 0.7, '#5e483f');
  },
};

/** The crossing through the giant's chest: its spine is the way, the far ribs stand up, the near ones hang down into the rift. */
function ribs(g, q, { x, y, long: l, wide }) {
  q.save(); q.globalCompositeOperation = 'destination-out'; q.fillRect(x - l, y - wide, l * 2, wide * 2 + 4); q.restore();
  g.fillStyle = 'rgba(60,16,10,.4)'; g.fill(rect(x - l + 4, y + wide - 2, l * 2 - 8, 9, 3));
  const at = (i) => x - l - 3 + i * ((l * 2 + 6) / 6);
  for (let i = 6; i >= 0; i--) { // hanging ribs, behind the deck
    const [u, h] = [at(i), 19 - Math.abs(i - 3) * 2.6];
    cel(g, shape([u - 3, y + wide - 2], [u - 9, y + wide + h * 0.7, u + 1, y + wide + h], [u - 2.4, y + wide + h * 0.6, u + 2.6, y + wide - 2]), darker(BONE, 0.14), 1.1, 0.7);
  }
  for (let i = 0; i < 7; i++) { // standing ribs
    const [u, h] = [at(i), 41 - Math.abs(i - 3) * 4.4];
    cel(g, shape([u - 3.2, y - wide + 3], [u - 9.4, y - wide - h * 0.62, u + 5.4, y - wide - h], [u - 1.6, y - wide - h * 0.62, u + 2.8, y - wide + 3]), BONE, 1.4, 0.75);
  }
  for (let i = 0; i < 7; i++) { // the spine, wide enough to walk on
    const u = at(i);
    cel(g, shape([u - 4.2, y - wide], [u, y - wide - 2.6], [u + 4.2, y - wide], [u + 3.8, y], [u + 4.4, y + wide], [u, y + wide + 2.4], [u - 4.4, y + wide], [u - 3.8, y]), i % 2 ? BONE : '#ddcfa6', 1.4, 0.65);
    line(g, [[u - 1.4, y - 4], [u - 0.6, y + 3.4]], 0.5, darker(BONE, 0.4));
  }
}

// ---------- what stands on the ground ----------

const fire = (g, q, x, y, r) => { for (const [c, k] of [[g, 0.7], [q, 0.7]]) glow(c, x, y, r * 3.4, '255,130,40', k); };
function flower(g, x, y) {
  tuft(g, x, y);
  for (const [dx, dy] of [[-1, -1.6], [0.8, -1.9]]) { ink(g, ellipse(x + dx, y + dy, 0.75), hash(x, y) > 0.5 ? '#fff6e0' : '#ff7a5a', 0.25); ink(g, ellipse(x + dx, y + dy, 0.25), '#ffc233', 0); }
}
function barrel(g, x, y) {
  shadow(g, x + 0.5, y + 0.2, 2.2, 0.9);
  drum(g, x, y, 1.6, 3, '#a86f3c', { deck: '#c98f56' });
  line(g, [[x - 1.6, y - 1.2], [x, y - 0.5], [x + 1.6, y - 1.2]], 0.4, '#5a3620');
}

function bridge(g, q, b) {
  if (b.dy) { bridgeAcross(g, q, b); return; }
  const { x, y, long, wide } = b;
  q.save();
  q.globalCompositeOperation = 'destination-out';
  q.fillRect(x - long, y - wide - 3, long * 2, wide * 2 + 11);
  q.restore();
  const stone = '#b8a99c';
  // The side towards us, with two arches the lava shines through.
  cel(g, rect(x - long, y + wide - 1, long * 2, 8, 0.6), darker(stone, 0.2), 1.6, 0.55);
  for (const s of [-1, 1]) ink(g, shape([x + s * 9 - 5, y + wide + 7.2], [x + s * 9 - 5, y + wide + 2, x + s * 9, y + wide + 1.8], [x + s * 9 + 5, y + wide + 2, x + s * 9 + 5, y + wide + 7.2]), MAP.coast ? '#3f9fc0' : '#ee5a1f', 0.5);
  ink(g, rect(x - long - 1, y - wide, long * 2 + 2, wide * 2, 0.4), '#a89a8e', 0.55);
  g.save();
  g.clip(rect(x - long - 1, y - wide, long * 2 + 2, wide * 2, 0.4));
  for (let row = 0, sy = y - wide - 1; sy < y + wide; row++, sy += 4) {
    for (let sx = x - long - 1 - hash(row, 2) * 4, col = 0; sx < x + long; col++) {
      const w = 4.6 + hash(col, row + x) * 3;
      ink(g, rect(sx + 0.3, sy + 0.3, w - 0.6, 3.4, 0.8), hash(col * 3, row + y) > 0.5 ? '#cdbfb0' : '#bfb0a2', 0.22, '#7a6a60');
      sx += w;
    }
  }
  g.restore();
  for (const s of [-1, 1]) {
    const py = y + s * wide + (s > 0 ? 1.6 : 0.4);
    for (let i = 0; i < 9; i++) block(g, x - long + 2.4 + (i * (long * 2 - 4.8)) / 8, py, (long * 2 - 4.8) / 8 + 0.1, 2.2, 1.6, stone);
    for (const e of [-1, 1]) {
      const bx = x + e * (long + 0.4);
      drum(g, bx, py + 0.8, 2.4, 5, stone, { stones: 0 });
      fire(g, q, bx, py - 5.4, 2);
      flame(g, bx, py - 3.8, 0.8);
    }
  }
}

// A bridge that leads up or down the map: we look along it, so its side shows only at the parapet nearest to us.
function bridgeAcross(g, q, { x, y, long, wide }) {
  q.save();
  q.globalCompositeOperation = 'destination-out';
  q.fillRect(x - wide - 3, y - long, wide * 2 + 6, long * 2);
  q.restore();
  const stone = '#b8a99c';
  g.fillStyle = 'rgba(60,16,10,.45)';
  g.fill(rect(x - wide - 1, y - long + 3, wide * 2 + 8, long * 2 - 6, 2)); // its shadow on the lava
  ink(g, rect(x - wide, y - long - 1, wide * 2, long * 2 + 2, 0.4), '#a89a8e', 0.55);
  g.save();
  g.clip(rect(x - wide, y - long - 1, wide * 2, long * 2 + 2, 0.4));
  for (let row = 0, sy = y - long - 1; sy < y + long; row++, sy += 4) {
    for (let sx = x - wide - hash(row, 2) * 4, col = 0; sx < x + wide; col++) {
      const w = 4.6 + hash(col, row + x) * 3;
      ink(g, rect(sx + 0.3, sy + 0.3, w - 0.6, 3.4, 0.8), hash(col * 3, row + y) > 0.5 ? '#cdbfb0' : '#bfb0a2', 0.22, '#7a6a60');
      sx += w;
    }
  }
  g.restore();
  for (const e of [-1, 1]) {
    if (e > 0) for (const s of [-1, 1]) for (let i = 0; i < 9; i++) block(g, x + s * (wide + 0.6), y - long + 5 + (i * (long * 2 - 7)) / 8, 3, 2.4, 3.4, stone);
    for (const s of [-1, 1]) {
      const [bx, by] = [x + s * (wide + 0.6), y + e * long + 1.6];
      drum(g, bx, by, 2.4, 5, stone, { stones: 0 });
      fire(g, q, bx, by - 6.2, 2);
      flame(g, bx, by - 4.6, 0.8);
    }
  }
}

// A gate of hell: a burning pool in a ring of black fangs.
function gate(g, q, { x, y }) {
  shadow(g, x + 2, y + 3, 21, 15);
  const fang = (a) => spire(g, x + Math.cos(a) * 15.6, y + Math.sin(a) * 11 + 2, 8 + (Math.sin(a) < 0 ? 9 : 0) + hash(Math.round(a * 9), 3) * 4);
  const ring = Array.from({ length: 13 }, (_, i) => (i / 13) * Math.PI * 2 + 0.24).sort((a, b) => Math.sin(a) - Math.sin(b));
  ink(g, ellipse(x, y + 1, 16.6, 12.4), '#3a303b', 0.6, '#1a1219');
  for (const a of ring) if (Math.sin(a) < 0) fang(a);
  for (const [r, c] of [[13.4, '#a82816'], [11.8, '#ee5a1f'], [8.8, '#ff9a2e'], [5.4, '#ffd54a'], [2.4, '#fff6cf']]) ink(g, ellipse(x, y + 1, r, r * 0.72), c, r > 13 ? 0.6 : 0, '#1a1219');
  for (let k = 0; k < 3; k++) { // it turns
    const p = [];
    for (let t = 0; t <= 1; t += 0.08) p.push([x + Math.cos(k * 2.09 + t * 3) * (3 + t * 8.6), y + 1 + Math.sin(k * 2.09 + t * 3) * (3 + t * 8.6) * 0.72]);
    line(g, p, 1, '#c5361a');
  }
  glow(q, x, y + 1, 17, '255,150,50', 0.8);
  for (const a of ring) if (Math.sin(a) >= 0 && Math.abs(Math.cos(a)) > (Math.cos(a) > 0 ? 0.99 : 0.2)) fang(a); // open on the side of the road
}

// The Mouth itself, seen from the side: jaws wide enough for an army, an eye that burns, horns like towers. 0,0 is between its lips.
function mouth(g, q, { x, y }) {
  const [stone, bone] = ['#5f5769', '#cdbfa8'];
  g.save(); q.save();
  g.translate(x, y); q.translate(x, y);
  shadow(g, 80, 48, 120, 22);
  const horn = (path, ridges) => { cel(g, path, bone, 5, 1.2); for (const r of ridges) line(g, r, 1.3, darker(bone, 0.4)); };
  horn(shape([112, -88], [150, -120, 128, -176], [112, -204, 84, -206], [104, -186, 100, -156], [98, -122, 84, -96]), [[[90, -112], [106, -112], [126, -122]], [[98, -134], [114, -136], [134, -146]], [[101, -158], [114, -162], [130, -168]]]); // the far horn
  for (const [u, h, w] of [[176, 118, 17], [212, 92, 15], [150, 100, 13], [246, 70, 14]]) pillar(g, u, 46, w, h); // the mountain it grew out of
  // The throat, and what runs out of it.
  ink(g, shape([-8, -20], [40, -34, 104, -22], [126, 6, 104, 34], [40, 46, -4, 34], [-14, 8, -8, -20]), '#7e1d14', 1.2, '#1a1219');
  for (const [k, c] of [[0.86, '#c5361a'], [0.66, '#ee5a1f'], [0.44, '#ff9a2e'], [0.22, '#ffe27a']]) ink(g, ellipse(58, 6, 54 * k, 27 * k), c, 0);
  g.fillStyle = '#ee5a1f'; g.fill(shape([80, -8], [52, -4, 30, -7], [10, -10, -10, -7], [-30, -4, -52, -11], [-64, 2, -52, 14], [-34, 8, -14, 13], [8, 18, 32, 14], [56, 12, 80, 20]));
  for (const p of [[[34, -7], [10, -9], [-10, -7], [-30, -6], [-50, -10]], [[34, 14], [8, 16.5], [-14, 13], [-34, 10.4], [-50, 13]]]) line(g, p, 1.6, '#ffe27a');
  g.fillStyle = '#ffc83e'; g.fill(shape([84, 0], [50, 4, 26, -1], [4, -4, -14, 0], [-34, 4, -56, -2], [-60, 3, -54, 6], [-32, 9, -12, 7], [8, 5, 28, 9], [52, 12, 84, 10]));
  glow(q, 40, 4, 78, '255,140,40', 0.9);
  glow(g, 30, 2, 70, '255,130,40', 0.45);
  const tooth = (u, v, w, h, lean = 0) => cel(g, shape([u - w, v], [u - w * 0.4 + lean * 0.4, v + h * 0.6, u + lean, v + h], [u + w * 0.8, v + h * 0.5, u + w, v]), '#efe3cb', 1.6, 0.8);
  // The lower jaw rests on the ground.
  for (const [u, v, h] of [[92, 34, -13], [74, 37, -17], [54, 39, -15], [34, 39, -20], [16, 37, -15]]) tooth(u, v, 5.4, h, -2);
  cel(g, shape([-2, 30], [-6, 44, 10, 50], [54, 66, 120, 58], [176, 52, 190, 8], [130, -4], [104, 30], [60, 42, 16, 36], [6, 32, -2, 30]), stone, 5, 1.2);
  tooth(1, 34, 6, -27, -5); // a tusk
  for (const p of [[[30, 48], [40, 53], [38, 58]], [[72, 47], [80, 55], [96, 54]], [[118, 36], [126, 46], [142, 44]]]) line(g, p, 1.2, darker(stone, 0.7));
  // The upper jaw and the skull.
  for (const [u, v, h] of [[98, -18, 13], [80, -23, 17], [60, -26, 16], [40, -28, 21], [22, -28, 15]]) tooth(u, v, 5.6, h, -1);
  cel(g, shape([-12, -24], [-20, -42, -8, -52], [4, -62, 16, -58], [30, -64, 44, -84], [62, -108, 100, -104], [156, -100, 178, -52], [196, -10, 190, 34], [150, 30, 128, 6], [112, -18, 84, -21], [40, -28, 10, -24], [0, -20, -12, -24]), stone, 7, 1.3);
  tooth(-2, -25, 6.4, 30, -3); // the fang over the lip
  horn(shape([92, -92], [114, -136, 74, -166], [48, -182, 22, -172], [44, -160, 52, -140], [58, -118, 56, -94], [72, -84, 92, -92]), [[[58, -108], [74, -104], [94, -112]], [[55, -126], [72, -124], [93, -136]], [[49, -142], [64, -144], [82, -156]]]); // the near horn
  cel(g, shape([20, -60], [34, -72, 54, -78], [84, -84, 104, -70], [100, -60, 88, -62], [62, -68, 28, -50]), lighter(stone, 0.16), 2.4, 1); // the brow
  ink(g, shape([42, -56], [62, -68, 88, -61], [84, -44, 62, -44], [48, -46, 42, -56]), '#1a1219', 1, '#1a1219');
  ink(g, shape([47, -55.5], [64, -64, 83, -58.6], [80, -48, 63, -48], [52, -49, 47, -55.5]), '#ff8a1e', 0);
  ink(g, ellipse(64, -55.6, 5, 6), '#ffe27a', 0); ink(g, ellipse(62.6, -55.4, 1.7, 5), '#8a2410', 0); // it looks at the fort
  glow(q, 64, -55, 30, '255,140,40', 0.9); glow(g, 64, -55, 24, '255,130,40', 0.35);
  ink(g, shape([-7, -43], [-3, -50, 5, -47], [4, -41, -3, -39]), '#1a1219', 0.8, '#1a1219'); // the nostril
  cel(g, shape([128, -34], [150, -52, 160, -84], [172, -60, 166, -30], [152, -10, 134, -16]), lighter(stone, 0.1), 2, 0.9); // an ear of rock
  for (const p of [[[26, -46], [38, -38], [34, -32]], [[96, -48], [108, -40], [104, -30], [116, -24]], [[120, -84], [128, -72], [122, -62]], [[148, 0], [158, 10], [154, 22]]]) { line(g, p, 1.6, '#8a2410'); line(g, p, 0.8, '#ff8a1e'); line(q, p, 1.2, '#ff8a1e'); } // it is burning inside
  for (const p of [[[12, -52], [20, -46], [16, -40]], [[84, -96], [92, -90], [90, -82]], [[160, -26], [170, -20], [168, -6]]]) line(g, p, 1.2, darker(stone, 0.7));
  g.restore(); q.restore();
}
// Basalt that cooled into six-sided columns, broken off at different heights. `h` is that of the tallest.
function pillar(g, x, y, w, h, stone = '#565064') {
  const n = Math.max(3, Math.round(w / 3.4));
  const each = (w * 2) / n;
  for (const row of [0, 1]) for (let i = 0; i < n - row; i++) {
    const u = x - w + each * (i + 0.5 + row * 0.5);
    const top = y - h * (row ? 0.32 : 0.6) - h * (row ? 0.34 : 0.4) * (1 - Math.abs(u - x) / w) * (0.5 + hash(u, y) * 0.5) ;
    const [r, base] = [each * 0.56, y - (1 - row) * 2 - Math.abs(u - x) * 0.12];
    cel(g, shape([u - r, top], [u + r, top], [u + r, base], [u + r * 0.5, base + r * 0.4], [u - r * 0.5, base + r * 0.4], [u - r, base]), stone, r * 0.4, 0.6);
    ink(g, shape([u - r, top], [u - r * 0.5, top - r * 0.42], [u + r * 0.5, top - r * 0.42], [u + r, top], [u + r * 0.5, top + r * 0.42], [u - r * 0.5, top + r * 0.42]), lighter(stone, 0.3), 0.5);
  }
}

const AFTER = { idol: 'shrine', burnt: 'hay', vent: '' }; // what stands there once hell is gone
const tarn = (g, { x, y }) => { for (const [r, c] of [[17, '#4f6d10'], [16, '#c4eef0'], [14.6, '#5bbdd2'], [10, '#3f9fc0']]) ink(g, ellipse(x, y + 1, r, r * 0.68), c, 0); };
// Low ground by the road, already warm: the lava will take it.
function hollow(g, { x, y }) {
  const ring = (r, seed) => shape(...Array.from({ length: 30 }, (_, k) => { const a = (k / 30) * Math.PI * 2; const d = r * (0.92 + hash(k, x + seed) * 0.12); return [x + Math.cos(a) * d, y + 1 + Math.sin(a) * d * 0.7]; }));
  ink(g, ring(18.4, 1), '#7c4038', 0.6, '#2a1a1e');
  ink(g, ring(16, 2), '#4a2b30', 0.5, '#2a1a1e');
}

// The rock an outpost stands on.
function knoll(g, { x, y }, bad) {
  shadow(g, x + 2, y + 6, 18, 9);
  if (BASALT) for (let u = -13.6; u <= 14; u += 5.4) { const [h, r] = [8.4 + hash(u, x) * 5 - Math.abs(u) * 0.22, 2.8]; cel(g, shape([x + u - r, y + 2], [x + u + r, y + 2], [x + u + r, y + h], [x + u + r * 0.5, y + h + 1.2], [x + u - r * 0.5, y + h + 1.2], [x + u - r, y + h]), '#565064', 1.1, 0.55); }
  const [top, stone] = BASALT ? [bad ? '#77718a' : '#8fa04a', '#565064'] : bad ? ['#7a7079', '#4d434e'] : MAP.id === 5 ? ['#b1c17c', '#bfa273'] : ['#a8c630', '#a8703e'];
  if (!BASALT) cel(g, shape([x - 16, y + 2], [x - 15, y + 8], [x - 8, y + 11.4], [x, y + 12.4], [x + 9, y + 11], [x + 15.4, y + 7.4], [x + 16, y + 2]), stone, 2.6, 0.6);
  if (!BASALT) for (const u of [-10, -4.6, 1.4, 7, 12]) line(g, [[x + u, y + 6], [x + u + 0.5, y + 10.4]], 0.6, darker(stone, 0.5));
  const p = Array.from({ length: 40 }, (_, k) => { const a = (k / 40) * Math.PI * 2; const r = (k % 2 ? 1 : 0.95) - hash(k, x) * 0.05; return [x + Math.cos(a) * 17 * r, y + 1 + Math.sin(a) * 10.4 * r]; });
  ink(g, shape(...p), lighter(top, 0.35), 0.6, bad ? '#2f262e' : '#4f6d10');
  ink(g, ellipse(x, y + 0.6, 14.6, 8.2), top, 0);
}

const second = (x, y) => LINES.length > 1 && Math.hypot(x - CORES[1].x, y - CORES[1].y) < Math.hypot(x - CORES[0].x, y - CORES[0].y); // of the Twin Towns: slate roofs there, red tiles here
function cornerTower(g, x, y) {
  shadow(g, x + 2, y + 3, 14);
  drum(g, x, y + 2.6, 10, 2, '#a3937e');
  drum(g, x, y + 1, 8.6, 14, '#c9ab7c', { top: 7.8, stones: 10 });
  door(g, x, y + 4.6, 3.6, 5);
  cone(g, x, y - 13, 10, 11, second(x, y) ? '#c9573a' : '#4a78b8');
  flag(g, x, y - 23, 6, second(x, y) ? '#3f8fe0' : '#e8452e');
}

const ROOFS = ['#c9573a', '#b0483a', '#4a78b8', '#c9573a', '#8a5a9c', '#a86a3a'];
function home(g, x, y, w, d, a, i) {
  const end = Math.abs(Math.sin(a)) > 0.7; // which side it turns to us
  const wide = (end ? d : w) * 0.94;
  const roof = MAP.id !== 5 ? ROOFS[Math.floor(hash(i, 5) * ROOFS.length)] : (second(x, y) ? ['#5b7fa8', '#6c8fb4', '#4d6e96'] : ['#cf6440', '#bd5636', '#dc7a4e'])[i % 3];
  // Old families there build upward. Only where the tower hides nothing you can tap.
  if (MAP.id === 5 && hash(i, 8) < 0.62 && [...SLOTS, ...CORES, ...(ANNEX ? [ANNEX] : [])].every((s) => Math.abs(s.x - x) > 14 || s.y > y + 2 || s.y < y - 42)) {
    const [h, t] = [20 + hash(i, 3) * 13, Math.min(7.6, wide * 0.72)];
    const stone = ['#e0c99c', '#d3b98a', '#e9d8b4'][i % 3];
    shadow(g, x + 2, y + 0.4, t, 2.6);
    block(g, x, y, t, h, 1.6, stone);
    for (let v = 5; v < h - 6; v += 6.4) hole(g, x + (hash(i, v) - 0.5) * t * 0.4, y - v - 2, 1.3, 1.9);
    for (let v = 3; v < h - 3; v += 4.6) line(g, [[x - t * 0.36, y - v], [x - t * 0.36 + 1.6, y - v]], 0.35, darker(stone, 0.3));
    if (i % 3 === 1) cone(g, x, y - h, t * 0.66, 5, roof); else { block(g, x, y - h, t + 1.6, 2, 1.8, stone); for (const u of [-0.42, 0, 0.42]) block(g, x + u * (t + 0.6), y - h - 2, 1.7, 1.9, 0.8, stone); }
    return;
  }
  const wall = ['#efdfbb', '#e6cfa2', '#f3e8d0'][i % 3];
  shadow(g, x + 1.4, y + 0.2, wide * 0.62, 2.4);
  house(g, x, y, wide, 4.4, end ? 4 : 4.8, wall, roof, end, w * 0.42);
  if (end) { door(g, x, y, 2.2, 3.2, '#7a4526', null); hole(g, x, y - 4.6, 1.2, 1.3); } else {
    door(g, x - wide * 0.2, y, 2.2, 3.2, '#7a4526', null);
    hole(g, x + wide * 0.18, y - 1.2, 1.7, 1.8);
    block(g, x + wide * 0.26, y - 6.6, 1.8, 3.4, 0.9, '#a5938a');
  }
}
