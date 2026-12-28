import test from 'node:test';
import assert from 'node:assert/strict';
import { KINGDOMS, dress, kingdom, worn } from '../js/kingdom.js';
import { MEN_COLORS, dressMen } from '../js/men.js';

const [COAT, SHADE] = ['#4b8cf2', '#2b57ad']; // the soldier's
const light = (hex) => [1, 3, 5].reduce((sum, i) => sum + parseInt(hex.slice(i, i + 2), 16), 0);
const hue = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const [hi, d] = [Math.max(r, g, b), Math.max(r, g, b) - Math.min(r, g, b)];
  return 60 * (hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4);
};

test('worn_blueKingdom_changesNothing', () => {
  for (const blue of [COAT, SHADE, '#182447']) assert.equal(worn(blue, 'blue'), blue);
});

test('worn_everyKingdom_isAColorAndKeepsShadeDarkerThanCoat', () => {
  for (const id of Object.keys(KINGDOMS)) {
    for (const blue of [COAT, SHADE]) assert.match(worn(blue, id), /^#[0-9a-f]{6}$/);
    assert.ok(light(worn(SHADE, id)) < light(worn(COAT, id)), id);
  }
});

test('worn_kingdoms_differFromEachOtherAndNoneIsRed', () => {
  const coats = Object.keys(KINGDOMS).map((id) => worn(COAT, id));
  assert.equal(new Set(coats).size, coats.length);
  for (const id of Object.keys(KINGDOMS).filter((k) => k !== 'white')) assert.ok(hue(worn(COAT, id)) > 60 && hue(worn(COAT, id)) < 300, id);
});

test('dress_unknownKingdom_isIgnored', () => {
  dress('toString');
  assert.equal(kingdom, 'blue');
});

test('dressMen_afterDress_colorsTheArmyAndBackAgain', () => {
  const [army, others] = [structuredClone(MEN_COLORS.footman), structuredClone(MEN_COLORS.bones)];
  dress('green'); dressMen();
  assert.equal(MEN_COLORS.footman[1], worn(COAT, 'green'));
  assert.equal(MEN_COLORS.footman[2], army[2]); // steel stays steel
  assert.deepEqual(MEN_COLORS.bones, others);
  dress('blue'); dressMen();
  assert.deepEqual(MEN_COLORS.footman, army);
});
