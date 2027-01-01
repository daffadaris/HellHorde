// PROTOTYPE - NOT FOR PRODUCTION
// The pictures this mode adds. Mines and outposts are those of the Conquest prototype, made smaller to fit beside the towers of the game.
import * as F from '../conquest-concept/map/forms.js';
import { BUILDINGS } from '../../js/town.js';
import { INK, ellipse, ink, line, shape } from '../../js/paint.js';
import { sign } from '../../js/icons.js';
import { DIGS } from './world.js';

const sized = (g, k, y, draw) => { g.save(); g.translate(0, y); g.scale(k, k); draw(); g.restore(); };
const grown = (level) => 0.4 + level * 0.05;
BUILDINGS.ironworks = (g, level) => sized(g, grown(level), 7, () => F.furnace(g, 0, 0));
BUILDINGS.crystals = (g, level) => sized(g, grown(level), 7, () => F.crane(g, 0, 0));
export const MINES = { digs: DIGS, lode: (g, good) => sized(g, 0.58, 5, () => F.deposit(g, 0, 0, good, false)) };
export const outpost = (g, own) => sized(g, 0.66, 7, () => F.outpost(g, 0, 0, !own));
export const lockedSpot = (g) => { g.scale(0.7, 0.7); sign(g, 'lock'); };
/** What is left of a gate: cold stones over the hole. */
export function seal(g) {
  ink(g, ellipse(0, 2, 15, 9), '#6d6472', 1);
  for (const [x, y, r] of [[-9, 0, 5], [0, -4, 6], [9, 0, 5], [-4, 4, 5.4], [6, 5, 5]]) { ink(g, ellipse(x, y, r, r * 0.8), '#9a919c', 0.9); g.fillStyle = '#b9b1ba'; g.fill(ellipse(x - r * 0.25, y - r * 0.25, r * 0.5, r * 0.34)); }
  line(g, [[-6, -3], [-2, 1], [-4, 5]], 0.7, INK);
}
export const GOODS = {
  gold: (g) => sign(g, 'coin'),
  iron: (g) => { ink(g, shape([-8, 5], [-5, -5], [3, -5], [5, 5]), '#a9b0bd', 1.3); ink(g, shape([5, 5], [3, -5], [6, -7], [9, 2]), '#727a88', 1.3); ink(g, shape([-5, -5], [-2, -7], [6, -7], [3, -5]), '#dfe5ee', 1.3); },
  crystal: (g) => { ink(g, shape([0, -9], [5, -4], [3.6, 8], [-3.6, 8], [-5, -4]), '#a04ee8', 1.4); ink(g, shape([0, -9], [1, -2], [0, 8], [-3.6, 8], [-5, -4]), '#d19bff', 0.6); },
  gate: (g) => sized(g, 0.42, 7.5, () => F.portal(g, 0, 0)),
};
