import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.HELL_MAP = '5'; // the players' threads inherit it
const { playAll } = await import('./bots.js');

test('on the fifth map a mixed plan mostly wins and arms alone lose', { concurrency: true }, async () => {
  const [mixed, arms] = await Promise.all([playAll('mixed', [1, 2, 3, 4, 5, 6]), playAll('armsOnly', [1, 2, 3])]);
  assert.ok(mixed.filter(({ phase }) => phase === 'won').length >= 3, `won ${mixed.filter(({ phase }) => phase === 'won').length} of ${mixed.length}`);
  for (const { phase, minutes, waves } of mixed) {
    if (phase === 'won') assert.ok(minutes > 10 && minutes < 24, `${minutes} minutes`);
    assert.ok(waves.some((w) => w.breaches), 'the wall never fell');
  }
  assert.ok(arms.filter(({ phase }) => phase === 'lost').length >= 2);
});
