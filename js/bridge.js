// A bridge of stone, lying on a road whichever way that runs. One arch spans what flows below, and the arch is open, so that the river of the map shows through.
import { darker, ellipse, hash, lighter } from './paint.js';
import { raise } from './joinery.js';
import { loft, poly } from './solids.js';

const [WALL, PALE, DARK] = ['#c6b692', '#dfd2b0', '#a8966f'];
const SLABS = ['#d8caa6', '#c5b48e', '#e2d5b2', '#cebf9a'];
const block = (x, z, w, d, h0, h1, top = 1) => loft([[h0, 1], [h1, top]].map(([h, q]) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + (a * w * q) / 2, h, z + (b * d * q) / 2])));
/** What it takes to lie `long` to each side along the road and `wide` across it, both as seen on the map: how it is turned, and its true half sizes. `askew` turns it a little against the road. */
export const spanOf = (dx, dy, long, wide, askew = 0) => { const down = Math.abs(dy) > Math.abs(dx); return { yaw: (down ? -Math.PI / 2 : 0) + askew, L: down ? long / 0.46 : long, Z: down ? wide : wide / 0.46 }; };
/** The bridge with its middle on x, y. `L` and `Z` are half its length and width on the ground, `A` half the width of its arch, `rise` how far its middle stands higher, and `deep` how far the river lies below. `grain` is how coarse its stones and lines are. `foam` is null where nothing breaks on its footings. With `rail` only the railing on our side is painted, to hide the feet of those who cross. */
export function bridge(g, x, y, { yaw = 0, L = 31, Z = 20, A = L / 2, rise = 8, deep = 12, k = 1, grain = 1, foam = '#dff3ea', shade = 'rgba(14,34,48,.4)', stones = [WALL, PALE, DARK], rail = false } = {}) {
  const [B, pale, dark] = stones; const q = grain;
  raise(g, (S) => {
    const h = S.g;
    const top = (u) => rise * (1 - (u / L) ** 2);
    const run = Array.from({ length: 13 }, (_, i) => -L + (i * L * 2) / 12);
    const strip = (z0, z1, h0, h1, us = run) => loft(us.map((u) => [[u, top(u) + h0, z0], [u, top(u) + h0, z1], [u, top(u) + h1, z1], [u, top(u) + h1, z0]]));
    const bend = (q, n = 9) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (1 - i / n); return [Math.cos(a) * A * q, -deep + Math.sin(a) * (deep + 2 + (q - 1) * A)]; });
    const s = Math.cos(yaw) >= 0 ? 1 : -1; // the side that we see
    const on = (out = 0) => ([u, t]) => [u * s, t, s * (Z + out)];
    if (!rail && Math.abs(Math.cos(yaw)) > 0.05) {
      const arch = bend(1, 16);
      h.fillStyle = shade; h.fill(poly([...arch.map(on()), ...Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * Math.PI; return [(2 + Math.cos(a) * (A - 1)) * s, -deep - 2, s * (Z + 2 + Math.sin(a) * 12)]; })].map(S.at))); // on what flows below
      h.save(); h.clip(poly(arch.map(on()).map(S.at)));
      S.face([...arch.map(on()), ...arch.map(([u, t]) => [u * 0.86 + 1.2, t * 0.9 - 7.2]).reverse().map(on())], '#33343f', 0.5 * q, '#1c2530'); // the vault, seen from below
      h.restore();
      const side = [...run.map((u) => [u, top(u) - 0.6]), [L, -5], [A + 5, -deep], ...[...arch].reverse(), [-A - 5, -deep], [-L, -5]].map(on());
      S.face(side, darker(B, 0.1), 1.3 * q);
      h.save(); h.clip(poly(side.map(S.at))); S.blocks((a, t) => on(0)([a - L, t]), L * 2, -deep, rise + 1, 4.6 * q, 9 * q, 5); h.restore();
      const [i0, o0] = [bend(1), bend(1.27)];
      for (let i = 0; i < 9; i++) S.face([i0[i], i0[i + 1], o0[i + 1], o0[i]].map(on()), i === 4 ? lighter(pale, 0.3) : i % 2 ? pale : darker(pale, 0.1), 0.7 * q);
      for (const e of [-1, 1]) { const u = e * (A + 3.4); if (foam) { h.fillStyle = foam; h.fill(ellipse(...S.at([u - e * 1.6, -deep - 3, s * (Z + 2)]), 6.6 * S.k, 2.5 * S.k)); } S.rock(u, -deep - 3, s * (Z + 1), 2.6 + 3 * q, 2 + 3 * q, dark, 3 + e); }
    }
    if (!rail) S.put(strip(-Z, Z, -2, 0), '#bdac86', 1.1 * q);
    for (let i = rail ? Infinity : 0, rows = Math.round(L * 2 / (5.2 * q)), cols = Math.max(2, Math.round(Z * 2 / (13 * q))); i < rows; i++) { // slabs across the way one walks
      const cuts = Array.from({ length: cols + 1 }, (_, j) => (j === 0 || j === cols ? j : j + (i % 2 ? 0.22 : -0.22) + (hash(i, j) - 0.5) * 0.3) / cols * 2 - 1);
      for (let j = 0; j < cols; j++) { const [a, b] = [i, i + 1].map((v) => -L + (v * L * 2) / rows); const slab = poly([[a, cuts[j]], [b, cuts[j]], [b, cuts[j + 1]], [a, cuts[j + 1]]].map(([u, c]) => S.at([u, top(u), c * (Z - 2 * q)]))); h.fillStyle = SLABS[Math.floor(hash(i, j * 7 + 2) * 4)]; h.fill(slab); h.strokeStyle = '#8f7d5a'; h.lineWidth = 0.55 * q * S.k; h.stroke(slab); }
    }
    const parts = [];
    for (const z of rail ? [s * Z] : [-Z, Z]) {
      const n = Math.max(3, Math.round(L / (5.2 * q)));
      for (let i = 0; i < n * 2; i += 2) { const us = [0, 1, 2].map((j) => -L + ((i + j) * L) / n); parts.push([us[1], z, () => S.put(strip(z - 2.1 * q, z + 2.1 * q, -0.4, 4.6 * q, us), i % 4 ? pale : lighter(pale, 0.14), 0.9 * q)]); }
      for (const u of [-L, L]) parts.push([u, z, () => { S.put(block(u, z, 7 * q, 7 * q, -4 * q, 7.4 * q, 0.94), B, q); S.put(block(u, z, 8.2 * q, 8.2 * q, 7.4 * q, 9.8 * q, 0.8), lighter(pale, 0.14), q); }]);
    }
    S.sorted(parts);
  }, { ground: null, shadow: null, x, y, yaw, k, width: 1.1 * q });
}
