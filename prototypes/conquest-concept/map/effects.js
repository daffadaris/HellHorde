// PROTOTYPE - NOT FOR PRODUCTION
// The effects that the game draws standing up, here from straight above: fire on the ground, ice that bursts out, lightning. All others come from js/vfx.js.
import { ellipse, glow, hash, ink, line, shape } from '../../../js/paint.js';
import { blaze } from './look.js';

/** Fire on the ground, 20 wide to each side; `beat` from 0 to 2. */
export function groundfire(g, beat) { glow(g, 0, 0, 22, '255,120,30', 0.45); for (const [x, y, r] of [[0, 0, 11], [-10, 5, 6.4], [9, -6, 7], [6, 9, 5.6], [-7, -9, 5]]) blaze(g, x, y, r, beat + Math.abs(x)); }
/** Ice that bursts out of the ground in a star, as far as 20. `u` runs from 0 to 1. */
export function burstOfIce(g, u) {
  const far = Math.min(1, u * 4); const gone = Math.max(0, (u - 0.6) / 0.4); g.globalAlpha = 1 - gone;
  ink(g, ellipse(0, 0, 13 * far), 'rgba(190,236,250,.55)', 0);
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.2832 + ring * 0.3; const l = (ring ? 12 : 17 + hash(i, 4) * 4) * far; const at = (q, d) => [Math.cos(a + d) * q, Math.sin(a + d) * q]; const lit = -Math.cos(a) * 0.62 - Math.sin(a) * 0.78 > 0; ink(g, shape(at(l * 0.12, 0), at(l * 0.6, -0.17), at(l, 0), at(l * 0.6, 0.17)), lit ? '#d6f4fd' : '#5cb4e2', 0.7, '#1f4a72'); g.fillStyle = lit ? '#f8feff' : '#8ad2f2'; g.fill(shape(at(l * 0.12, 0), at(l * 0.6, -0.17), at(l, 0))); }
  g.globalAlpha = 1;
}
/** Lightning that strikes from right above: a white heart, and arms that fork over the ground as far as 60. */
export function strike(g) {
  glow(g, 0, 0, 64, '190,170,255', 0.8);
  for (const [w, c] of [[7, '#5a3fb0'], [4, '#fff08a'], [1.8, '#ffffff']]) for (let i = 0; i < 9; i++) {
    let [x, y, a] = [0, 0, (i / 9) * 6.2832 + hash(i, 2) * 0.4]; const pts = [[x, y]]; const long = 4 + Math.floor(hash(i, 6) * 3);
    for (let k = 0; k < long; k++) { a += (hash(i, k + 10) - 0.5) * 1.5; x += Math.cos(a) * 10; y += Math.sin(a) * 10; pts.push([x, y]); if (k === 2) line(g, [[x, y], [x + Math.cos(a + 0.9) * 9, y + Math.sin(a + 0.9) * 9], [x + Math.cos(a + 0.5) * 16, y + Math.sin(a + 0.5) * 16]], w * 0.55, c); }
    line(g, pts, w * (i % 2 ? 0.7 : 1), c);
  }
  ink(g, shape(...Array.from({ length: 20 }, (_, i) => { const r = i % 2 ? 8 : 16 + hash(i, 3) * 6; return [Math.cos(i * 0.3142) * r, Math.sin(i * 0.3142) * r]; })), '#fff08a', 1.4, '#5a3fb0'); ink(g, ellipse(0, 0, 7), '#ffffff', 0);
}
