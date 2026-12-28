import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LAST_WAVE } from '../js/data.js';
import { playAll } from './bots.js';

const NEW = { tech: {} }; // the first battle is played with nothing researched
const falls = (name, plan, from, to) => test(name, async () => {
  for (const { phase, wave } of await playAll(plan, [1, 2], NEW)) {
    assert.equal(phase, 'lost');
    assert.ok(wave >= from && wave <= to, `fell in wave ${wave}`);
  }
});

falls('building nothing loses early', 'nothing', 2, 5);
falls('only an economy loses early', 'econOnly', 3, 9);
falls('only Cannons loses', { kinds: ['cannon'] }, 5, LAST_WAVE);
falls('only Frost loses', { kinds: ['frost'] }, 5, LAST_WAVE);
falls('only archers loses', { kinds: ['archers'] }, 5, LAST_WAVE);
falls('only traps loses', { kinds: ['tar', 'spikes'] }, 5, LAST_WAVE);

test('a gold camp with a tower beside it is worth taking', async () => {
  const won = (await playAll({ claims: [1], until: 19 }, [1, 2, 4], NEW)).filter((g) => g.phase === 'won').length;
  assert.ok(won >= 2, `won ${won} of 3`);
});
