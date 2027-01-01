// Solid things for the big map, drawn as if seen from above at a slant: a form is a net of faces, each face takes one of four flat tones by the way it looks,
// and a thick line runs around the whole. Points are [x, h, z]: to the right, up from the ground, and towards us.
import { darker, ellipse, ink, lighter } from './paint.js';

const [SIN, COS] = [0.46, 0.89]; // the slant; a circle on the ground is 0.46 high, like FLAT
const LIGHT = [-0.52, 0.72, 0.46]; // from the top left, a little in front
const CAST = [0.62, 0.2]; // where a shadow falls on the ground, for each unit of height
export const LINE = '#21130f';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const d = Math.hypot(...a) || 1; return a.map((v) => v / d); };
const middle = (pts) => pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length, s[2] + p[2] / pts.length], [0, 0, 0]);

/** Turns a thing by `yaw` (its front to the right) and leans it by `roll`, and puts it at x, y. With `flip` its front turns to the left. `lift` raises its front from the ground, around `hinge` behind it. */
export function view(x, y, yaw, roll = 0, k = 1, { flip = false, lift = 0, hinge = 0 } = {}) {
  const [c, s, p, q, d, e] = [Math.cos(yaw), Math.sin(yaw), Math.cos(roll), Math.sin(roll), Math.cos(lift), Math.sin(lift)];
  const turn = ([u, v, w]) => { const [h, z] = [v * d + w * e, w * d - v * e]; const [a, b] = [u * p + h * q, h * p - u * q]; return [(a * c + z * s) * (flip ? -1 : 1), b, z * c - a * s]; };
  const flat = ([u, h, z]) => [x + u * k, y + (z * SIN - h * COS) * k];
  const still = lift ? sub(view(0, 0, yaw, roll, 1, { flip }).turn([0, 0, hinge]), turn([0, 0, hinge])) : [0, 0, 0]; // so that the hinge stays where it is
  const put = (v) => turn(v).map((o, i) => o + still[i]);
  return { turn, k, at: (v) => flat(put(v)), cast: (v) => { const [u, h, z] = put(v); const [a, b] = flat([u, 0, z]); return [a + Math.max(0, h) * CAST[0] * k, b + Math.max(0, h) * CAST[1] * k]; }, near: (v) => turn(v)[2] };
}

/** How much light falls on a face that looks along `n`, and whether we see it. */
export const lit = (V, n) => dot(V.turn(unit(n)), LIGHT);
export const seen = (V, n) => { const m = V.turn(n); return m[1] * SIN + m[2] * COS > 0; };
/** The tone of `color` in that light: one of the four of `solid`. */
export const toned = (color, l) => (l < 0.12 ? darker(color, 0.42) : l < 0.46 ? darker(color, 0.17) : l < 0.84 ? color : lighter(color, 0.42));

export const poly = (pts, path = new Path2D()) => { pts.forEach((p, i) => (i ? path.lineTo(...p) : path.moveTo(...p))); path.closePath(); return path; };

/** Faces between rings of points, closed at both ends. A `round` one is shaded smoothly over its faces, others show each face. */
export function loft(rings, round = false) {
  const hubs = rings.map(middle);
  const out = (pts, from) => { const n = unit(cross(sub(pts[2], pts[0]), sub(pts[3] ?? pts[1], pts[1]))); return dot(n, sub(middle(pts), from)) < 0 ? n.map((v) => -v) : n; };
  const faces = [];
  const sum = rings.map((ring) => ring.map(() => [0, 0, 0]));
  for (let i = 1; i < rings.length; i++) rings[i].forEach((_, j) => {
    const e = (j + 1) % rings[i].length;
    const corners = [[i - 1, j], [i - 1, e], [i, e], [i, j]];
    const pts = corners.map(([a, b]) => rings[a][b]);
    const n = out(pts, middle([hubs[i - 1], hubs[i]]));
    for (const [a, b] of corners) sum[a][b] = sum[a][b].map((v, o) => v + n[o]);
    faces.push({ pts, n, corners });
  });
  if (round) for (const f of faces) f.each = f.corners.map(([a, b]) => unit(sum[a][b]));
  faces.push({ pts: rings[0], n: out(rings[0], hubs[1]) }, { pts: rings.at(-1), n: out(rings.at(-1), hubs.at(-2)) });
  return { faces, rings };
}

/** A round tube along `pts`, `wide(t)` thick from its middle, with `n` sides. */
export function tube(pts, wide, n = 14, round = true) {
  let a = null; // points sideways out of the tube, and turns with it
  return loft(pts.map((p, i) => {
    const d = unit(sub(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)]));
    a ??= cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]);
    a = unit(sub(a, d.map((v) => v * dot(a, d))));
    const b = cross(d, a);
    const r = wide(i / (pts.length - 1));
    return Array.from({ length: n }, (_, j) => { const t = (j / n) * Math.PI * 2; return p.map((v, o) => v + (a[o] * Math.cos(t) + b[o] * Math.sin(t)) * r); });
  }), round);
}

/** Paints a form. The line around it is `width` thick. */
export function solid(g, V, { faces }, color, width = 1.7) {
  const tones = [new Path2D(), new Path2D(), new Path2D(), new Path2D()]; // each holds all that is at least that light
  const put = (at, path) => { // all one way round, so that they add up
    if (at.length < 3) return;
    poly(at.reduce((s, [x, y], i) => { const [u, v] = at[(i + 1) % at.length]; return s + x * v - u * y; }, 0) < 0 ? at.reverse() : at, path);
  };
  for (const { pts, n, each } of faces) {
    const m = V.turn(n);
    if (m[1] * SIN + m[2] * COS <= 0) continue; // it looks away
    const at = pts.map(V.at);
    const lit = each ? each.map((v) => dot(V.turn(v), LIGHT)) : at.map(() => dot(m, LIGHT));
    [-9, 0.12, 0.46, 0.84].forEach((least, i) => { // the part of the face that is light enough
      const part = [];
      at.forEach((q, j) => {
        const [e, l] = [(j + 1) % at.length, lit[j]];
        if (l > least) part.push(q);
        if (l > least !== lit[e] > least) { const t = (least - l) / (lit[e] - l); part.push([q[0] + (at[e][0] - q[0]) * t, q[1] + (at[e][1] - q[1]) * t]); }
      });
      put(part, tones[i]);
    });
  }
  g.lineJoin = 'round'; g.lineWidth = width * 2; g.strokeStyle = LINE;
  g.stroke(tones[0]);
  [darker(color, 0.42), darker(color, 0.17), color, lighter(color, 0.42)].forEach((c, i) => { g.fillStyle = c; g.fill(tones[i]); });
}

const hull = (pts) => { // the outline around points
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (all) => { const h = []; for (const q of all) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (q[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (q[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  return [...half(p), ...half(p.reverse())];
};
/** The shadow that `forms` ([view, form]) throw on the ground, all in one tone. */
export function shade(g, forms, color = 'rgba(28,12,20,.34)') {
  const path = new Path2D();
  for (const [V, { rings }] of forms) for (let i = 1; i < rings.length; i++) poly(hull([...rings[i - 1], ...rings[i]].map(V.cast)), path);
  g.fillStyle = color;
  g.fill(path);
}

/** A hole in a face: `pts` is its edge, and its floor lies `deep` behind it, so that the walls inside show. Then `inside(g)` paints what is in it. */
export function hollow(g, V, pts, deep, wall, floor, inside, width = 1.3) {
  const edge = poly(pts.map(V.at));
  ink(g, edge, wall, width, LINE);
  g.save();
  g.clip(edge);
  const m = middle(pts);
  g.fillStyle = floor;
  g.fill(poly(pts.map(([x, h, z]) => V.at([m[0] + (x - m[0]) * 0.94, m[1] + (h - m[1]) * 0.94, z - deep]))));
  if (inside) inside(g);
  g.restore();
}

/** Rings across the visible side of a tube, at the places `at` along it. */
export function rings(g, V, form, at, color, width = 1.2) {
  g.lineWidth = width; g.strokeStyle = color; g.lineCap = 'round';
  for (const t of at) {
    const ring = form.rings[Math.round(t * (form.rings.length - 1))];
    const hub = middle(ring);
    const seen = ring.map((p) => { const m = V.turn(sub(p, hub)); return m[1] * SIN + m[2] * COS > 0; });
    const from = seen.findIndex((s, i) => s && !seen.at(i - 1));
    if (from < 0) continue;
    const pts = [];
    for (let i = 0; i < ring.length && seen[(from + i) % ring.length]; i++) pts.push(V.at(ring[(from + i) % ring.length]));
    g.beginPath(); pts.slice(0, Math.ceil(pts.length * 0.8)).forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke();
  }
  g.lineCap = 'butt';
}

/** Clumps of moss at `pts` ([x, y, radius] in the picture), with trails of ivy ([x, y, length]). */
export function moss(g, pts, trails = []) {
  const fill = (path, color) => { g.fillStyle = color; g.fill(path); };
  for (const [x, y, long] of trails) {
    const at = (t) => [x + Math.sin(t * 4 + x) * 2, y + long * t];
    ink(g, poly([[x - 1, y], at(0.5), [at(1)[0], at(1)[1]], [at(0.5)[0] + 1.6, at(0.5)[1]], [x + 1, y]]), '#24460c', 0.3, '#24460c');
    for (let i = 1; i <= Math.round(long / 5); i++) { const [u, v] = at((i * 5) / long); ink(g, ellipse(u + (i % 2 ? 2.4 : -2.4), v, 3.1, 2.3), i % 2 ? '#7fbf2c' : '#64a01e', 0.8, '#24460c'); }
  }
  for (const [x, y, q] of pts) ink(g, ellipse(x, y, q, q * 0.78), '#467a14', 1.5, '#24460c');
  for (const [x, y, q] of pts) fill(ellipse(x - q * 0.1, y - q * 0.14, q * 0.9, q * 0.62), '#6fae22');
  for (const [x, y, q] of pts) { fill(ellipse(x - q * 0.25, y - q * 0.32, q * 0.52, q * 0.3), '#a4d23f'); fill(ellipse(x + q * 0.42, y - q * 0.02, q * 0.2, q * 0.13), '#a4d23f'); }
}
