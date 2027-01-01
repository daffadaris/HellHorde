// The boats on the maps, seven kinds from seas all over the world, solid and seen from above at a slant like the Zaratan. Drawn once each into a picture.
import { darker, ellipse, ink, line } from './paint.js';
import { LINE, loft, poly, solid, tube, view } from './solids.js';

const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** Draws on one boat: u runs to the bow, h up, z towards us. `dir` 1 sails to the right, -1 to the left; the light stays where it is. */
export function yard(g, dir, turn = 0.3) {
  const V = view(0, 0, -turn * dir);
  const P = ([u, h, z]) => [u * dir, h, z];
  const at = (p) => V.at(P(p));
  const pole = (a, b, w = 1.3, color = '#a8713c') => { line(g, [at(a), at(b)], w + 1.7, LINE); line(g, [at(a), at(b)], w, color); };
  const rope = (...pts) => line(g, pts.map(at), 0.5, '#4a2f20');
  /** `form(t)` from stern 0 to bow 1: [place along it, height of its side, half its width]. */
  const hull = (form, color, { low = -3, belt = null, deck = '#d9a867', planks = [0.36, 0.68], width = 1.3 } = {}) => {
    const parts = Array.from({ length: 13 }, (_, i) => form(i / 12));
    solid(g, V, loft(parts.map(([u, h, w]) => [[u, h, -w], [u, h, w], [u * 0.93, low + (h - low) * 0.42, w * 0.86], [u * 0.8, low, w * 0.3], [u * 0.8, low, -w * 0.3], [u * 0.93, low + (h - low) * 0.42, -w * 0.86]].map(P))), color, width);
    const side = (k, i) => { const [u, h, w] = parts[i]; return at([u * (1 - 0.1 * k), h + (low - h) * k, w * (1 - 0.12 * k)]); };
    if (belt) { g.fillStyle = belt; g.fill(poly([...parts.map((_, i) => side(0.03, i)), ...parts.map((_, i) => side(0.3, i)).reverse()])); }
    for (const k of planks) line(g, parts.slice(1, -1).map((_, i) => side(k, i + 1)), 0.5, darker(color, 0.45));
    const rim = [...parts.map(([u, h, w]) => at([u * 0.95, h, w * 0.7])), ...parts.map(([u, h, w]) => at([u * 0.95, h, -w * 0.7])).reverse()];
    ink(g, poly(rim), deck, 0.6, LINE);
  };
  /** A sail between four corners [foot at the back, foot in front, head in front, head at the back], full of wind. `bands`: [from, to, color] up the sail. */
  const sail = ([a, b, c, d], color, { belly = 3, bands = [], seams = 0, width = 1 } = {}) => {
    const S = (p, q) => { const v = lerp(lerp(a, b, p), lerp(d, c, p), q); const k = Math.sin(p * Math.PI) * Math.sin((0.12 + q * 0.76) * Math.PI) * belly; return at([v[0] + k * 0.6, v[1] - k * 0.1, v[2] + k]); };
    const run = (p0, q0, p1, q1) => Array.from({ length: 9 }, (_, i) => S(p0 + ((p1 - p0) * i) / 8, q0 + ((q1 - q0) * i) / 8));
    const strip = (q0, q1, p0 = 0, p1 = 1) => poly([...run(p0, q0, p1, q0), ...run(p1, q0, p1, q1), ...run(p1, q1, p0, q1), ...run(p0, q1, p0, q0)]);
    const [near, far] = dir > 0 ? [0, 1] : [1, 0]; // the light comes from the left
    ink(g, strip(0, 1), color, width, LINE);
    for (const [q0, q1, paint] of bands) { g.fillStyle = paint; g.fill(strip(q0, q1)); }
    g.fillStyle = 'rgba(50,16,40,.24)'; g.fill(strip(0, 1, ...[0.66, 1].map((p) => Math.abs(near - p)).sort()));
    g.fillStyle = 'rgba(255,250,215,.42)'; g.fill(strip(0.08, 0.92, ...[0.1, 0.27].map((p) => Math.abs(near - p)).sort()));
    for (let i = 1; i <= seams; i++) line(g, run(0, i / (seams + 1), 1, i / (seams + 1)), 0.9, darker(color, 0.55));
    ink(g, strip(0, 1), 'rgba(0,0,0,0)', width * 0.7, LINE);
    return S;
  };
  const flag = ([u, h, z], color, long = 6) => { const [x, y] = at([u, h, z]); ink(g, poly([[x, y - 3.4], [x - dir * long * 0.5, y - 3], [x - dir * long, y - 1.4], [x - dir * long * 0.5, y - 0.8], [x, y]]), color, 0.6, LINE); };
  return { V, P, at, pole, rope, hull, sail, flag };
}
/** The side of a hull: `mid` high in the middle, `bow` and `stern` at its ends, `wide` across. */
export const sheer = (long, mid, bow, stern, wide, blunt = 0) => (t) => { const e = t * 2 - 1; const end = e > 0 ? bow : stern; return [e * long, mid + (end - mid) * Math.abs(e) ** 2.4, Math.max(0.25, wide * (1 - Math.abs(e) ** (e < 0 && blunt ? 5 : 2.3) * (e < 0 ? 1 - blunt : 1)))]; };

const KINDS = {
  dhow(g, d) { // Arabia: one tall blade of a sail on a mast that leans forward
    const { pole, rope, hull, sail, flag } = yard(g, d);
    hull(sheer(15.5, 1.8, 9.4, 5.6, 5, 0.5), '#9a5f33', { belt: '#2f9c93' });
    pole([-1, 1.6, 0], [3, 19, 0], 1.5);
    sail([[-11, 5.4, 0], [12.4, 8.4, 0], [11.4, 10.2, 0], [-7, 31, 0]], '#fff1d2', { belly: 4.4, bands: [[0.0, 0.13, '#e8b04a'], [0.36, 0.375, '#cfa878'], [0.6, 0.615, '#cfa878'], [0.82, 0.84, '#cfa878']] });
    pole([13.6, 7.6, 1], [-7.8, 32, 1], 0.9);
    rope([-11, 5.4, 0], [-12.4, 4.6, 0]);
    flag([-7.8, 32, 1], '#2f9c93');
  },
  jukung(g, d) { // Bali: a slim hull between two floats, and a bright sail that stands on its point
    const { V, P, pole, rope, hull, sail, at } = yard(g, d);
    const float = (z) => solid(g, V, tube([[-13, -1.4, z], [-6, -2, z], [6, -2, z], [13.6, -0.6, z]].map(P), () => 0.8, 8), '#f4e3b4', 1);
    const arms = (s) => { for (const u of [-6, 6]) { const bow = [[u, 3, 0], [u, 5, s * 5], [u, 3.4, s * 9.4], [u, -1.6, s * 11]].map(at); line(g, bow, 2.5, LINE); line(g, bow, 1.1, '#f4e3b4'); } };
    float(-11); arms(-1);
    hull(sheer(13, 1.6, 6.4, 5.6, 2.9), '#fdf6e6', { belt: '#e8452e', deck: '#3aa0c8', planks: [0.42] });
    pole([4, 2, 0], [3, 13, 0], 1);
    sail([[7, 4.6, 0], [7.2, 4.4, 0], [3.4, 26, 0], [-15, 20, 0]], '#f0503a', { belly: 4, bands: [[0.42, 0.58, '#ffd35a'], [0.58, 0.74, '#2f8fc4'], [0.74, 0.86, '#ffd35a']] });
    pole([7.4, 3.6, 0.6], [3.2, 27, 0.6], 0.8, '#d9b06a'); pole([7.4, 3.6, 0.6], [-15.8, 20.4, 0.6], 0.8, '#d9b06a');
    rope([-15, 20, 0], [-10, 4, 0]);
    arms(1); float(11);
  },
  pinisi(g, d) { // Sulawesi: two masts, sails like curtains, and three jibs before the bow
    const { pole, rope, hull, sail, flag } = yard(g, d, 0.24);
    const form = sheer(15.5, 2.2, 6, 5.6, 4.8, 0.6);
    pole([13, 5.4, 0], [23, 9.4, 0], 1);
    hull(form, '#f7efe0', { belt: '#2f6fb0', planks: [0.5] });
    pole([-8, 2, 0], [-8, 23, 0], 1.2); pole([4, 2, 0], [4, 29, 0], 1.3);
    for (const [u, h, q] of [[22, 9.4, 1], [15.4, 7.4, 0.74]]) sail([[u - 9 * q, 7.4, 0], [u, h, 0], [4.8, 27 * q + 1, 0], [4.6, 26.4 * q + 1, 0]], '#fff4dc', { belly: 1, width: 0.45 });
    sail([[-16, 5.6, 0], [-8.6, 5, 0], [-8.6, 15.6, 0], [-14.6, 18.6, 0]], '#fff4dc', { belly: 2 });
    sail([[-14, 19.6, 0], [-8.6, 17, 0], [-8.4, 22.6, 0], [-8.8, 22.8, 0]], '#e8b04a', { belly: 1 });
    sail([[-6.6, 5.4, 0], [3.4, 5, 0], [3.4, 19, 0], [-4.8, 22.4, 0]], '#fff4dc', { belly: 2.6 });
    sail([[-4, 23.4, 0], [3.4, 20.4, 0], [3.6, 28, 0], [3.2, 28.4, 0]], '#e8b04a', { belly: 1.2 });
    rope([4, 29, 0], [22.6, 9.6, 0]);
    flag([4, 29, 0], '#e8452e', 5);
  },
  junk(g, d) { // China: a high stern, and red sails with battens like a fan
    const { V, P, pole, hull, sail, flag } = yard(g, d);
    hull(sheer(13.5, 2.6, 6.4, 9.6, 5.4, 0.75), '#7a4630', { belt: '#e2a93c', planks: [0.46, 0.7] });
    solid(g, V, loft([[-1, 9.6], [-1, 13]].map(([, h]) => [[-13, h, -4], [-13, h, 4], [-7, h - 3.4, 4.4], [-7, h - 3.4, -4.4]].map(P))), '#a8412c', 1);
    pole([7.4, 2.6, 0], [8.4, 18, 0], 1.1); pole([-2, 2.6, 0], [-2, 27, 0], 1.4);
    const fan = { belly: 2.2, seams: 4 };
    sail([[4, 6, 0], [11.6, 6.6, 0], [11.8, 14, 0], [5.4, 18.6, 0]], '#d8432c', { ...fan, seams: 3 });
    sail([[-10, 8.4, 0], [3.4, 7.4, 0], [4.4, 20.4, 0], [-6.6, 27.6, 0]], '#e04a30', fan);
    flag([-2, 27.4, 0], '#ffd35a', 5);
  },
  longship(g, d) { // the North: high curled ends, shields along the side, a striped sail
    const { V, P, at, pole, rope, hull, sail } = yard(g, d);
    const form = sheer(18, 0.8, 5.6, 5.2, 4);
    const curl = (pts) => { const all = pts.map(P); const smooth = all.slice(1).flatMap((b, i) => [0, 0.34, 0.67].map((t) => { const [o, a, c] = [all[Math.max(0, i - 1)], all[i], all[Math.min(all.length - 1, i + 2)]]; return a.map((v, k) => v + 0.5 * t * (b[k] - o[k] + t * (2 * o[k] - 5 * v + 4 * b[k] - c[k] + t * (3 * (v - b[k]) + c[k] - o[k])))); })); solid(g, V, tube([...smooth, all.at(-1)], (t) => 1.35 - t * 0.55, 9), '#8a5630', 0.9); };
    curl([[-15.4, 2.6, 0], [-18.6, 6.4, 0], [-19.6, 11, 0], [-18, 14.8, 0], [-15.4, 14.4, 0], [-15.8, 12, 0]]);
    hull(form, '#8a5630', { planks: [0.34, 0.6, 0.8] });
    curl([[15.4, 2.6, 0], [18.4, 6.4, 0], [19.2, 11, 0], [19.8, 15, 0]]);
    const snout = [[17.4, 17.6], [19.2, 18.8], [21.4, 17.4], [25, 16.2], [24.8, 14.6], [21.6, 14.2], [19, 13.6], [17.8, 14.8]].map(([u, h]) => at([u, h, 1])); // a dragon
    ink(g, poly(snout), '#8a5630', 0.9, LINE);
    const [x, y] = at([20.6, 16.2, 1]); g.fillStyle = '#ffd35a'; g.fill(ellipse(x, y, 0.9));
    pole([0, 1.4, 0], [0, 23.4, 0], 1.4);
    const S = sail([[-9.4, 7, 2], [9, 7, 2], [9.4, 22, 0], [-9.4, 22, 0]], '#fff1d2', { belly: 4.4 });
    for (const p of [0, 0.4, 0.8]) { g.fillStyle = '#d8432c'; const w = 0.2; g.fill(poly([...Array.from({ length: 7 }, (_, i) => S(p, i / 6)), ...Array.from({ length: 7 }, (_, i) => S(p + w, 1 - i / 6))])); }
    ink(g, poly([...Array.from({ length: 9 }, (_, i) => S(i / 8, 0)), ...Array.from({ length: 9 }, (_, i) => S(1, i / 8)), ...Array.from({ length: 9 }, (_, i) => S(1 - i / 8, 1)), ...Array.from({ length: 9 }, (_, i) => S(0, 1 - i / 8))]), 'rgba(0,0,0,0)', 1, LINE);
    pole([-10.4, 22.4, 0], [10.4, 22.4, 0], 0.9);
    rope([-9.4, 7, 2], [-11, 3.4, 0]); rope([9, 7, 2], [11, 3.4, 0]);
    [0.17, 0.3, 0.43, 0.56, 0.69, 0.82].forEach((t, i) => { const [u, h, w] = form(t); const [a, b] = at([u, h - 0.2, w + 0.5]); ink(g, ellipse(a, b, 2.1, 2.2), ['#ffd35a', '#2f6fb0', '#e8452e'][i % 3], 0.8, LINE); g.fillStyle = '#e9e2d4'; g.fill(ellipse(a, b, 0.8)); });
  },
  cog(g, d) { // the kingdom's own: round and high, with a castle at each end and its shield on the sail
    const { V, P, pole, rope, hull, sail, flag } = yard(g, d);
    hull(sheer(12.5, 3, 5.6, 5.6, 6, 0.5), '#a56a38', { planks: [0.3, 0.55, 0.8] });
    const castle = (u0, u1, h) => { solid(g, V, loft([[h, 1], [h + 3.4, 1.1]].map(([y, k]) => [[u0 * k, y, -4.4 * k], [u0 * k, y, 4.4 * k], [u1, y, 4.6 * k], [u1, y, -4.6 * k]].map(P))), '#c98a48', 1); for (const u of [u0 * 1.05, (u0 + u1) / 2, u1]) solid(g, V, loft([[h + 3.4], [h + 5.2]].map(([y]) => [[u - 0.9, y, 4], [u - 0.9, y, 5], [u + 0.9, y, 5], [u + 0.9, y, 4]].map(P))), '#c98a48', 0.7); };
    castle(-12, -6.4, 5); castle(11.6, 8, 5);
    pole([0, 3, 0], [0, 27, 0], 1.6);
    const S = sail([[-9, 9.4, 2], [8.4, 9.4, 2], [8.8, 24, 0], [-9, 24, 0]], '#2f73c4', { belly: 4.6 });
    const q = (p, r) => S(d > 0 ? p : 1 - p, r);
    ink(g, poly([q(0.34, 0.78), q(0.7, 0.78), q(0.69, 0.42), q(0.52, 0.2), q(0.35, 0.42)]), '#ffd35a', 0.8, LINE);
    ink(g, poly([q(0.42, 0.7), q(0.62, 0.7), q(0.61, 0.46), q(0.52, 0.34), q(0.43, 0.46)]), '#fff6e0', 0.4, '#b98a2c');
    pole([-10, 24.4, 0], [9.8, 24.4, 0], 1);
    rope([-9, 9.4, 2], [-10.4, 8, 0]); rope([8.4, 9.4, 2], [10, 8, 0]);
    flag([0, 27.4, 0], '#ffd35a', 7);
  },
  fisher(g, d) { // a rowing boat: someone under a wide hat, a rod, and a lamp
    const { at, pole, rope, hull } = yard(g, d);
    hull(sheer(11, 1.8, 4.6, 3.6, 4.4, 0.4), '#4f9a8a', { belt: '#fff1d2', deck: '#8a5a34', planks: [0.62] });
    for (const u of [-4.6, 3.4]) pole([u, 1.8, -3], [u, 1.8, 3], 1.4, '#d9a867');
    pole([8, 3, 0], [8.6, 14, 0], 0.9);
    const [lx, ly] = at([8.6, 12.4, 1]); g.fillStyle = 'rgba(255,200,90,.35)'; g.fill(ellipse(lx, ly + 1.4, 5)); ink(g, ellipse(lx, ly + 1.4, 1.9, 2.3), '#ffd35a', 0.9, LINE);
    const [x, y] = at([-2.6, 2.4, 0]);
    ink(g, poly([[x - 3.6, y + 0.6], [x - 2.6, y - 6.4], [x + 2.6, y - 6.4], [x + 3.6, y + 0.6]]), '#d8432c', 1.1, LINE);
    ink(g, ellipse(x, y - 8, 2.4, 2.6), '#c98a5c', 0.9, LINE);
    ink(g, poly([[x - 5.6, y - 8.2], [x, y - 13.4], [x + 5.6, y - 8.2], [x, y - 6.8]]), '#f0c964', 1.1, LINE);
    line(g, [[x - 3.4, y - 9.2], [x, y - 12]], 0.8, '#fff0b8');
    const tip = at([-15, 15, 3]); line(g, [[x - d * 2, y - 3.4], tip], 1.9, LINE); line(g, [[x - d * 2, y - 3.4], tip], 0.7, '#d9a867');
    rope([-15, 15, 3], [-15.4, -1, 4]);
    const [fx, fy] = at([-15.4, -1, 4]); ink(g, ellipse(fx, fy, 1.2), '#e8452e', 0.6, LINE);
  },
};
export const FLEET = Object.keys(KINDS);

/** How much room a boat takes around the point where it floats: [left, up, width, height]. */
export const ROOM = [28, 38, 56, 50];
/** A boat of a kind from `FLEET`. `flip` -1 sails to the left. */
export function boat(g, x, y, flip = 1, kind = 'cog') {
  g.save();
  g.translate(x, y);
  g.fillStyle = '#d6f4f5'; g.fill(ellipse(0, kind === 'jukung' ? 1.6 : 2.4, 17.4, kind === 'jukung' ? 8.6 : 4.8));
  g.fillStyle = 'rgba(20,70,90,.35)'; g.fill(ellipse(1, 3, 14, 3.2));
  if (kind !== 'fisher') { // it sails: a wake behind, a wave at the bow
    g.lineCap = 'round';
    for (const [u, v, w, h] of [[-16, 5.2, 7, 1.4], [-19, 1.6, 6, 1], [-14.6, 8, 5, 1.2]]) { g.lineWidth = 1.1; g.strokeStyle = '#eefbfb'; g.stroke(new Path2D(`M${u * flip} ${v}Q${(u - w * 0.5) * flip} ${v + h} ${(u - w) * flip} ${v + h * 0.4}`)); }
    g.fillStyle = '#ffffff'; g.fill(new Path2D(`M${12 * flip} 4.6Q${17 * flip} 3.4 ${20 * flip} -0.4Q${20 * flip} 4.6 ${14 * flip} 7Z`));
    g.lineCap = 'butt';
  }
  g.beginPath(); g.rect(-40, -60, 80, 60 + 1); g.ellipse(0, 1, 40, kind === 'jukung' ? 10 : 4.4, 0, 0, Math.PI); g.save(); g.clip(); // what is under water does not show
  KINDS[kind](g, flip);
  g.restore();
  g.restore();
}
export const fleet = (g) => FLEET.forEach((kind, i) => boat(g, ((i % 4) - 1.55) * 50, Math.floor(i / 4) * 52 - 10, i % 2 ? -1 : 1, kind)); // all of them side by side, to look at
