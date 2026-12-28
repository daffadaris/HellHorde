// Spots the lava swallows on the map of the Mouth. Drawn by the game, because the lava rises during the battle.
import { hash, ellipse, shape, ink, cel, line, glow } from './paint.js';

const blob = (r, seed, flat = 0.74) => shape(...Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * 6.283; const d = r * (0.9 + hash(i, seed) * 0.2); return [Math.cos(a) * d, Math.sin(a) * d * flat]; }));

/** A pool that has swallowed a tower's foundation. `full` runs from 0, dry, to 1. */
export function pool(g, full, seed, time = 0) {
  g.save();
  g.scale(full, full);
  glow(g, 0, 0, 27, '255,120,30', 0.4);
  ink(g, blob(16.6, seed), '#2c232c', 0.7);
  ink(g, blob(14.8, seed), '#e2491b', 0.5, '#8a2410');
  g.fillStyle = '#ff8a22'; g.fill(blob(11.6, seed + 1));
  g.fillStyle = '#ffc93c'; g.fill(blob(6.6 + Math.sin(time * 1.3 + seed) * 0.6, seed + 2));
  for (const [x, y, a] of [[-6.4, -5.4, -0.4], [7.6, 1.6, 0.5], [-3.4, 6, 0.1]]) { // what is left of the foundation
    g.save(); g.translate(x, y); g.rotate(a);
    cel(g, shape([-3, 1.6], [-2.6, -1.6], [2.4, -2], [3, 1.4]), '#6b6070', 0.7, 0.5);
    g.restore();
  }
  for (let i = 0; i < 3; i++) { // bubbles
    const age = (time * 0.6 + i / 3 + seed * 0.17) % 1;
    const a = hash(i, seed + Math.floor(time * 0.6 + i / 3 + seed * 0.17)) * 6.283;
    ink(g, ellipse(Math.cos(a) * 7, Math.sin(a) * 4.6, 0.5 + age * 1.8), age > 0.85 ? '#fff0b0' : '#ffb02e', 0.35, '#c5361a');
  }
  g.restore();
}

/** Glowing cracks around a spot the lava will take. `near` is 1 in the wave before, less while there is time. */
export function doomed(g, near, seed, time = 0) {
  const beat = 0.7 + Math.sin(time * 3 + seed) * 0.3;
  if (near === 1) glow(g, 0, 1, 24, '255,110,30', 0.55 * beat);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.283 + hash(i, seed) * 0.5;
    const at = (d, bend) => [Math.cos(a + bend) * d, 1 + Math.sin(a + bend) * d * 0.74];
    const crack = [at(12, 0), at(14.4, 0.12), at(16, -0.05), at(17.6 + near * 3 * hash(i, 9), 0.1)];
    line(g, crack, 1.9, '#3a1a18');
    line(g, crack, 0.9, near === 1 ? '#ffb02e' : '#ff6a22');
  }
}
