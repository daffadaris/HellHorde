// The people of the town, who come out of their houses when the last devil has fallen.
import { worn } from './kingdom.js';
import { INK, cel, darker, ellipse, ink, line, shape } from './paint.js';

const DRESS = [['#b8483a', '#e8c06a'], ['#3f6fb0', '#f3e6c8'], ['#5f8a3a', '#d99a4a'], ['#8a5a9c', '#f0d9a8']]; // clothes, hat
const SKIN = '#f2c79a';
export const KINDS_OF_PEOPLE = DRESS.length * 3;

/** One of them, feet at 0,0, about 10 high. `up`: the arms are thrown up, and they cheer. */
export function citizen(g, kind, up) {
  const [cloth, hat] = DRESS[kind % DRESS.length];
  const role = Math.floor(kind / DRESS.length); // 0 a stout farmer under straw, 1 a woman in kerchief and apron, 2 a boy with a flag
  g.save();
  if (role === 2) g.scale(0.84, 0.84);
  if (role !== 1) for (const s of [-1, 1]) ink(g, shape([s * 0.3, -2], [s * 0.4, 0.1], [s * 2.4, 0.1], [s * 2, -0.8], [s * 1.6, -2]), '#5a3826', 0.35); // boots
  if (role === 0) { cel(g, shape([-1.4, -5.6], [-3, -3.4, -2.4, -1.4], [2.4, -1.4], [3, -3.4, 1.4, -5.6]), cloth, 0.6, 0.4); line(g, [[-2.5, -2.6], [2.5, -2.6]], 0.8, '#5a3826'); }
  if (role === 1) { cel(g, shape([-1.1, -5.6], [-1.4, -3, -3.6, 0.1], [0, 0.8, 3.6, 0.1], [1.4, -3, 1.1, -5.6]), cloth, 0.7, 0.4); ink(g, shape([-0.8, -4], [-1.8, -0.6], [0, 0, 1.8, -0.6], [0.8, -4]), '#fff3dc', 0.2); }
  if (role === 2) { cel(g, shape([-1.2, -5.4], [-2.2, -1.4], [-0.8, -2], [0, -1.2], [0.8, -2], [2.2, -1.4], [1.2, -5.4]), cloth, 0.5, 0.4); } // a ragged shirt
  for (const s of [-1, 1]) { // arms
    const [hand, bend] = up ? [[s * 3.6, -9], [s * 3.3, -5.8]] : [[s * 3.2, -2.8], [s * 2.9, -4.4]];
    line(g, [[s * 1.2, -5], bend, hand], 2); line(g, [[s * 1.2, -5], bend, hand], 1.1, cloth); ink(g, ellipse(...hand, 0.75), SKIN, 0.35);
  }
  if (role === 2) { // the flag of the town, taller than he is
    const [x, y] = up ? [3.6, -9] : [3.2, -2.8];
    line(g, [[x, y + 1.6], [x, y - 7]], 1); line(g, [[x, y + 1.6], [x, y - 7]], 0.45, '#c08a50');
    cel(g, up ? shape([x, y - 7], [x + 3, y - 8, x + 5.8, y - 6.4], [x + 4.4, y - 5], [x + 5.6, y - 3.4], [x + 3, y - 4.4, x, y - 3.2]) : shape([x, y - 7], [x + 3, y - 6, x + 5.8, y - 7.4], [x + 4.6, y - 5.4], [x + 5.8, y - 4], [x + 3, y - 2.6, x, y - 3.2]), worn('#4b8cf2'), 0.5, 0.35);
  }
  // the face: wide at the jaw, a nose, a mouth that is open when they cheer
  ink(g, shape([-1.9, -8.6], [-2.3, -5.6, -0.6, -5.1], [0, -4.9, 0.6, -5.1], [2.3, -5.6, 1.9, -8.6]), SKIN, 0.4);
  for (const s of [-1, 1]) ink(g, ellipse(s * 0.85, -7.2, 0.26, 0.36), INK, 0);
  if (up) ink(g, shape([-0.75, -6.4], [0.75, -6.4], [0.5, -5.3, 0, -5.3], [-0.5, -5.3, -0.75, -6.4]), '#7a2a24', 0); else line(g, [[-0.6, -6], [0.6, -6]], 0.3);
  if (role === 0) { ink(g, shape([-4.4, -7.4], [-1.6, -9.6, 0, -9.6], [1.6, -9.6, 4.4, -7.4], [0, -8.8, -4.4, -7.4]), hat, 0.4); cel(g, shape([-2, -8.8], [-1.6, -11.6, 0.4, -11.2], [2.2, -11, 2, -8.8], [0, -9.4, -2, -8.8]), hat, 0.5, 0.4); line(g, [[-1.9, -9.2], [0, -9.7], [1.9, -9.2]], 0.6, darker(cloth, 0.2)); ink(g, shape([-1.6, -6.2], [0, -5.6, 1.6, -6.2], [1.6, -4, 0, -3.8], [-1.6, -4, -1.6, -6.2]), '#8a5a34', 0.3); }
  if (role === 1) { cel(g, shape([-2.3, -5.6], [-3, -10.4, 0, -10.4], [3, -10.4, 2.3, -5.6], [2, -8.4, 0, -8.5], [-2, -8.4, -2.3, -5.6]), hat, 0.5, 0.4); ink(g, shape([-0.2, -5], [-1.4, -5.4], [-1.2, -4], [0, -4.6], [1.2, -4], [1.4, -5.4]), hat, 0.25); }
  if (role === 2) { cel(g, shape([-2.2, -8], [-2.4, -10.4, 0.2, -10.4], [2.2, -10.4, 4, -12.4], [3.6, -9.6, 2.2, -8], [0, -8.8, -2.2, -8]), hat, 0.5, 0.4); }
  g.restore();
}
