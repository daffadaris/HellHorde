import { test } from 'node:test';
import assert from 'node:assert/strict';

// Node has no canvas: these stand in for it and refuse what a real one would choke on.
const sound = (name, values) => { for (const v of values) if (typeof v === 'number') assert.ok(Number.isFinite(v), `${name} got ${v}`); };
const checked = (extra = {}) => new Proxy(extra, {
  get: (o, name) => o[name] ?? ((...values) => {
    sound(String(name), values);
    if (name === 'ellipse') assert.ok(values[2] >= 0 && values[3] >= 0, `an ellipse of ${values[2]} by ${values[3]}`);
  }),
  set: (o, name, value) => { sound(String(name), [value]); o[name] = value; return true; },
});
globalThis.Path2D = function Path2D() { return checked(); };
const { BOOM_FRAMES, SHATTER, STRIPS, boom, flame, iceField, icePicture, pictureAt, rime, rolled, stormFloor } = await import('../js/vfx.js');
const { sway } = await import('../js/camera.js');

const TONES = ['fire', 'volt', 'dark', ...Object.keys(STRIPS)];
const STEPS = 2000;

test('every strip shows all its pictures once, in order', () => {
  for (const tone of TONES) {
    const seen = Array.from({ length: STEPS + 1 }, (_, i) => pictureAt(tone, i / STEPS));
    assert.deepEqual([...new Set(seen)], Array.from({ length: BOOM_FRAMES }, (_, i) => i), tone);
    assert.ok(seen.every((o, i) => !i || o >= seen[i - 1]), tone);
  }
});

test('a blast opens fast and takes its time to go', () => {
  const share = (i) => Array.from({ length: STEPS }, (_, n) => pictureAt('fire', n / STEPS)).filter((o) => o === i).length / STEPS;
  assert.ok(share(0) < share(BOOM_FRAMES - 1) * 0.6);
  assert.ok(share(0) + share(1) < 0.12, 'the white star is over in a blink');
});

test('every picture of every strip can be painted', () => {
  for (const tone of TONES) for (let i = 0; i < BOOM_FRAMES; i++) assert.doesNotThrow(() => boom(checked(), i / BOOM_FRAMES, tone), `${tone} ${i}`);
});

test('a blow swings the picture without jumps, no further than half its force, and ends', () => {
  const FORCE = 5;
  const FRAME = 1 / 240;
  let before = sway(FORCE, FORCE, 0);
  for (let t = FRAME; t < 0.4; t += FRAME) {
    const now = sway(Math.max(0, FORCE - t * 14), FORCE, t);
    for (const axis of ['x', 'y']) {
      assert.ok(Math.abs(now[axis]) <= FORCE / 2);
      assert.ok(Math.abs(now[axis] - before[axis]) < FORCE * 0.2, `jumps by ${now[axis] - before[axis]}`);
    }
    before = now;
  }
  assert.deepEqual(before, { x: 0, y: 0 });
});

test('a Freeze runs through its pictures in order: needles before it lands, whole ice while it holds, shards after', () => {
  for (const hold of [2, 4, 5.2]) { // an echo, the plain spell, and one with Long frost
    const seen = Array.from({ length: STEPS + 1 }, (_, i) => icePicture(-0.1 + (hold + 0.1 + SHATTER) * (i / STEPS), hold));
    assert.deepEqual([...new Set(seen)], Array.from({ length: 18 }, (_, i) => i));
    assert.ok(seen.every((o, i) => !i || o >= seen[i - 1]));
    assert.ok(icePicture(-0.01, hold) < 3);
    assert.equal(icePicture(hold / 2, hold), 8);
    assert.ok(icePicture(hold - 0.01, hold) < 12 && icePicture(hold, hold) === 12, 'it breaks when the hold is over, not sooner');
  }
});

test('a Firestorm rolls from its middle to its edge without going back', () => {
  const out = Array.from({ length: 101 }, (_, i) => rolled(-0.4 + i * 0.01));
  assert.equal(out[0], 0);
  assert.equal(out.at(-1), 1);
  assert.ok(out.every((o, i) => !i || o >= out[i - 1]));
  assert.ok(rolled(0.25) === 1, 'it is at the edge by the first bite of the fire');
});

test('every picture of both spells can be painted', () => {
  for (const r of [30, 46, 60]) for (let i = 0; i < 18; i++) assert.doesNotThrow(() => iceField(checked(), r, i), `ice ${i}`);
  for (let n = 0; n < 3; n++) for (let beat = 0; beat < 3; beat++) assert.doesNotThrow(() => { rime(checked(), n); stormFloor(checked(), 40, beat, n); flame(checked(), n, beat); });
});
