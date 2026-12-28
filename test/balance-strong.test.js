import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LAST_WAVE } from '../js/data.js';
import { playAll } from './bots.js';

const NEW = { tech: {} }; // the first battle is played with nothing researched

test('a mixed plan wins in 10 to 22 minutes of fighting, and the horde does reach the town', async () => {
  let [won, breaches] = [0, 0];
  for (const { phase, minutes, waves } of await playAll('mixed', [1, 2, 3, 5], NEW)) {
    won += phase === 'won';
    assert.ok(minutes > 10 && minutes < 22, `${minutes} minutes`);
    assert.ok(Math.max(...waves.map((w) => w.peak)) > 350, 'the horde is never huge');
    breaches += waves.filter((w) => w.breaches).length;
  }
  assert.ok(won >= 3, `won ${won} of 4`);
  assert.ok(breaches >= 6, 'the wall hardly ever falls');
});

test('arms without an economy lose more often than they win', async () => {
  const lost = (await playAll('armsOnly', [1, 2, 3], NEW)).filter((g) => g.phase === 'lost').length;
  assert.ok(lost >= 2, `lost ${lost} of 3`);
});

test('Bolts alone fall late, so other towers matter', async () => {
  const [{ phase, wave }] = await playAll({ kinds: ['bolt'] }, [1], NEW);
  assert.equal(phase, 'lost');
  assert.ok(wave > 8 && wave <= LAST_WAVE);
});
