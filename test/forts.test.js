import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS, MEN } from '../js/data.js';
import { ARMY } from '../js/army.js';
import { FORMS } from '../js/forms.js';
import { mouth } from '../js/forts.js';

const towers = Object.entries(KINDS).filter(([, k]) => k.place === 'tower');

test('forms_everyTowerFormInTheGame_isPainted', () => {
  assert.deepEqual(Object.keys(FORMS).sort(), towers.flatMap(([, k]) => Object.keys(k.forms)).sort());
});

test('army_everySoldierInTheGame_isPainted', () => {
  assert.deepEqual(Object.keys(ARMY).sort(), Object.keys(MEN).sort());
});

test('mouth_everyTowerAndForm_liesOnTheTowerAndTurnsWithIt', () => {
  for (const [kind, { forms }] of towers) for (const form of [undefined, ...Object.keys(forms)]) {
    const [x, y] = mouth(kind, form);
    assert.ok(Math.abs(x) <= 14 && y < 0 && y > -26, `${kind} ${form}`);
    assert.deepEqual(mouth(kind, form, true), [-x, y]);
  }
});
