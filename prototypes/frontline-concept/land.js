// PROTOTYPE - NOT FOR PRODUCTION
// Battle 1 of the game, with more mines on your land and two outposts of hell. It has to run before js/data.js reads the map.
import { MAPS } from '../../js/maps.js';

const M = MAPS[0];
M.name = 'The Three Gates';
/** What lies in the ground at each claim. */
export const GOODS = ['gold', 'gold', 'gold', 'iron', 'iron', 'crystal'];
M.claims = [[738, 404], [590, 238], [486, 286], [668, 98], [530, 124], [606, 416]];
M.outposts.push([196, 210], [268, 318], [190, 394]);
/** The two outposts: where each stands, where soldiers gather on the road, and its tower spots, by their place. */
export const HOLDS = [
  { name: 'North outpost', short: 'North', x: 252, y: 156, at: { x: 246, y: 184 }, spots: [[318, 126], [306, 232], [196, 210]] },
  { name: 'South outpost', short: 'South', x: 214, y: 322, at: { x: 216, y: 291 }, spots: [[344, 388], [268, 318], [190, 394]] },
];
