// PROTOTYPE - NOT FOR PRODUCTION
// Plays battles without a picture: node bot.mjs [battles] [style]. It looks up every second, or every few for a slower player.
import { KITTED, HOLDS } from './world.js';
import { SLOTS, KINDS, FORM_LEVEL } from '../../js/data.js';
import { createGame, step, build, upgrade, upgradeWall, wallPrice, price, repairAll, send, canSend, setWaits, squadsAt, isShut, cast, STEP, starsOf, alsoFor, has } from './sim.js';

const at = (x, y) => SLOTS.findIndex((s) => s.x === x && s.y === y);
const wallAt = (k) => SLOTS.findIndex((s) => s.section === k);
const FORMS = { bolt: 'storm', cannon: 'hellfire', frost: 'shatter', beam: 'prism', barracks: 'shields', archers: 'torch', camp: 'keep', forge: 'war', mason: 'raiser' };
const OUT = [[at(738, 404), 'camp'], [at(706, 262), 'bolt'], [at(590, 238), 'camp'], [at(560, 206), 'barracks'], [at(616, 344), 'bolt'], [at(668, 98), 'ironworks'], [at(616, 104), 'bolt'], [at(450, 258), 'barracks'], [at(606, 416), 'crystals'],
  [at(486, 286), 'camp'], [at(492, 374), 'cannon'], [at(474, 146), 'cannon'], [wallAt(1), 'archers'], [wallAt(4), 'archers'], [at(530, 124), 'ironworks'], [at(864, 190), 'bolt'], [at(864, 310), 'bolt'], [at(848, 228), 'frost'], [at(882, 228), 'forge'], [at(848, 267), 'frost'],
  [at(306, 232), 'barracks'], [at(318, 126), 'cannon'], [at(344, 388), 'cannon'], [at(268, 318), 'barracks'], [at(190, 394), 'bolt'], [at(196, 210), 'bolt'], [at(894, 186), 'mason'], [wallAt(2), 'archers'], [wallAt(3), 'archers'], [wallAt(0), 'archers'], [wallAt(5), 'archers']];
const HOME = [[wallAt(1), 'archers'], [wallAt(4), 'archers'], [at(864, 190), 'bolt'], [at(864, 310), 'bolt'], [at(848, 228), 'cannon'], [at(848, 267), 'bolt'], [at(842, 174), 'bolt'], [at(834, 320), 'bolt'], [wallAt(2), 'archers'], [wallAt(3), 'archers'], [at(825, 208), 'bolt'], [at(822, 284), 'bolt'], [at(882, 228), 'forge'], [at(894, 186), 'mason'], [wallAt(0), 'archers'], [wallAt(5), 'archers'], [at(706, 262), 'barracks']];
const MASS = [[at(738, 404), 'camp'], [at(560, 206), 'barracks'], [at(590, 238), 'camp'], [at(668, 98), 'ironworks'], [at(616, 344), 'barracks'], [at(530, 124), 'ironworks'], [at(450, 258), 'barracks'], [at(486, 286), 'camp'], [at(616, 104), 'barracks'], [at(492, 374), 'barracks'], [at(474, 146), 'barracks'], [at(706, 262), 'barracks']];
export const STYLES = {
  good: { list: OUT, look: 1, gather: 3, casts: true }, // gathers three squads, builds on all of the land
  slow: { list: OUT, look: 7, gather: 2, casts: false }, // a new player
  trickle: { list: OUT, look: 1, gather: 0, casts: true }, // every squad goes straight on
  home: { list: HOME, look: 1, gather: 3, casts: true }, // builds only at the wall, no mines
  turtle: { list: OUT, look: 1, never: true, casts: true }, // builds everywhere and never attacks
  barracks: { list: MASS, look: 1, gather: 3, casts: true },
  nobarracks: { list: OUT.map(([s, k]) => [s, k === 'barracks' ? 'bolt' : k]), look: 1, gather: 3, casts: true },
  nothing: { list: [], look: 1e9 },
};
export function think(game, style) {
  repairAll(game);
  for (let n = 0; n < 4; n++) if (!spend(game, style)) break;
  if (!style.never) {
    while (canSend(game) && send(game));
    HOLDS.forEach((_, i) => setWaits(game, i, game.holds[i].waits ? squadsAt(game, i) <= style.gather : squadsAt(game, i) + squadsAt(game, i, false) < 2 && style.gather > 0));
  }
  if (style.casts && game.mana > 70) {
    const list = game.enemies.filter((e) => e.guards === undefined);
    let best = [7, null];
    for (let i = 0; i < list.length; i += 9) { const n = list.filter((o) => Math.hypot(o.x - list[i].x, o.y - list[i].y) < 34).length; if (n > best[0]) best = [n, list[i]]; }
    if (best[1]) cast(game, 'meteor', best[1].x, best[1].y);
  }
}
function spend(game, { list }) {
  const next = list.find(([slot]) => !game.built[slot] && !isShut(game, slot) && has(game, alsoFor(list.find(([s]) => s === slot)[1], 1)));
  const ups = game.built.flatMap((b, i) => {
    if (!b) return [];
    const form = b.level >= FORM_LEVEL - 1 ? b.form ?? FORMS[b.kind] : undefined;
    const cost = b.level >= FORM_LEVEL - 1 && !form ? null : price(game, b.kind, b.level, form);
    return cost === null || !has(game, alsoFor(b.kind, b.level + 1)) ? [] : [{ cost: cost * (b.kind === 'barracks' ? 0.8 : 1), act: () => upgrade(game, i, form) }];
  });
  game.walls.forEach((w, i) => { const cost = wallPrice(game, i); if (cost !== null && w.hp && game.wave > 5 + w.level * 3) ups.push({ cost, act: () => upgradeWall(game, i) }); });
  const up = ups.sort((a, b) => a.cost - b.cost)[0];
  if (next && (!up || price(game, next[1]) <= up.cost * 1.3)) return build(game, ...next);
  return up?.act();
}
export function play(seed, name, minutes = 30, watch = () => {}) {
  const style = STYLES[name];
  const game = createGame(seed, { kit: KITTED(['meteor', 'freeze']) });
  let due = 0;
  for (let t = 0; t < minutes * 60 / STEP && game.phase === 'fight'; t++) {
    if (game.time >= due) { due += style.look; if (style.list.length) think(game, style); }
    step(game);
    watch(game);
  }
  return game;
}
if (globalThis.process?.argv[1]?.endsWith('bot.mjs')) {
  const [n = 2, only] = process.argv.slice(2);
  for (const name of only ? only.split(',') : Object.keys(STYLES)) for (let seed = 1; seed <= n; seed++) {
    const began = Date.now();
    const log = [];
    const game = play(seed, name, 30, (g) => { for (const e of g.events) if (['taken', 'overrun', 'shut'].includes(e.type)) log.push(`${e.type}${e.hold ?? e.gate}@${(g.time / 60).toFixed(1)}`); });
    console.log(name.padEnd(11), seed, game.phase.padEnd(5), `${(game.time / 60).toFixed(1)} min, level ${game.wave}, core ${Math.ceil(game.coreHp)}, low ${Math.ceil(game.low)}, stars ${game.phase === 'won' ? starsOf(game) : 0}, lost ${game.lost}, gold ${Math.round(game.gold)}, iron ${Math.round(game.iron)}, crystal ${Math.round(game.crystal)}, squads ${game.squads.count}, gates ${game.gates.map((g) => Math.ceil(g.hp)).join('/')} | ${log.join(' ')} (${Math.round((Date.now() - began) / 1000)} s)`);
  }
}
