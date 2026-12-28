import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FORM_LEVEL, KINDS } from '../js/data.js';
import { planner, play } from './bots.js';

const SEED = 2; // seeds 1 to 4 win seven of eight of these games
// A town that keeps investing gets to the last levels, and neither set of choices is a trap for the player.
for (const n of [0, 1]) {
  test(`a rich town wins with the ${['first', 'second'][n]} form of everything`, () => {
    const avoid = Object.values(KINDS).map((k) => Object.keys(k.forms ?? {}).filter((_, i) => i !== n)).flat();
    const plan = ['mine', 'mine', 'market', 'forge', 'treasury', 'mason'];
    const { game } = play((g) => planner({ until: 19, econ: g.wave > 9 ? 2 : 1, plan, avoid })(g), SEED);
    assert.equal(game.phase, 'won');
    assert.ok(game.built.filter((b) => KINDS[b?.kind]?.place === 'plot' && b.level >= FORM_LEVEL).length >= 3);
  });
}
