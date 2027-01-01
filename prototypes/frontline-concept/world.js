// PROTOTYPE - NOT FOR PRODUCTION
// The game's own data with what this mode adds: kinds of mines, and which spot belongs to which outpost.
import { GOODS, HOLDS } from './land.js';
import { KINDS, SLOTS } from '../../js/data.js';
import { C } from './config.js';

const give = (steps, list) => steps.forEach((s, i) => { delete s.pay; s.yields = list[i]; });
give(KINDS.camp.steps, C.yields.camp);
give(KINDS.camp.forms.keep.steps, C.yields.keep);
give(KINDS.camp.forms.reaper.steps, C.yields.reaper);
KINDS.camp.name = 'Gold camp';
KINDS.ironworks = { place: 'claim', name: 'Ironworks', forms: {}, steps: [{ cost: 80, hp: 150 }, { cost: 130, hp: 280 }, { cost: 190, hp: 480 }] };
KINDS.crystals = { place: 'claim', name: 'Crystal crane', forms: {}, steps: [{ cost: 90, hp: 150 }, { cost: 140, hp: 280 }, { cost: 200, hp: 480 }] };
give(KINDS.ironworks.steps, C.yields.ironworks);
give(KINDS.crystals.steps, C.yields.crystals);
/** What each kind of mine digs for. */
export const DIGS = { camp: 'gold', ironworks: 'iron', crystals: 'crystal' };
SLOTS.filter((s) => s.place === 'claim').forEach((s, i) => { s.good = GOODS[i]; });
HOLDS.forEach((h, i) => { for (const [x, y] of h.spots) SLOTS.find((s) => s.x === x && s.y === y).hold = i; });
export { HOLDS };
/** What is used in this mode: all but the Mine in town, as the mines lie outside the wall. */
export const KITTED = (powers) => [...powers, ...Object.keys(KINDS).filter((kind) => ['tower', 'wall', 'plot'].includes(KINDS[kind].place) && kind !== 'mine')];
