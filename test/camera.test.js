import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NEAREST, hold, placeAt, steer } from '../js/camera.js';

const screen = { w: 500, h: 280, ox: 20, oy: -30 };
const whole = hold({ z: 1, x: 0, y: 0 }, screen);
const near = (a, b) => { for (const axis of ['x', 'y']) assert.ok(Math.abs(a[axis] - b[axis]) < 1e-9, `${axis}: ${a[axis]} is not ${b[axis]}`); };

test('the whole map cannot be moved', () => {
  near(placeAt(whole, screen, { x: 0, y: 0 }), { x: -20, y: 30 });
  near(steer(whole, screen, 1, { x: 100, y: 100 }, { x: 300, y: 200 }), whole);
});

test('what is under the pointer stays there while the view gets nearer', () => {
  const at = { x: 640, y: 210 };
  near(placeAt(steer(whole, screen, 2, at), screen, at), placeAt(whole, screen, at));
});

test('dragging takes the map along', () => {
  const eye = steer(whole, screen, 2, { x: 500, y: 280 });
  const [from, to] = [{ x: 500, y: 280 }, { x: 560, y: 250 }];
  near(placeAt(steer(eye, screen, 1, from, to), screen, to), placeAt(eye, screen, from));
});

test('the view never leaves what the whole map shows, nor goes too near or too far', () => {
  const corner = steer(steer(whole, screen, 2, { x: 0, y: 0 }), screen, 1, { x: 0, y: 0 }, { x: 9999, y: 9999 });
  near(placeAt(corner, screen, { x: 0, y: 0 }), placeAt(whole, screen, { x: 0, y: 0 }));
  assert.equal(steer(whole, screen, 99, { x: 10, y: 10 }).z, NEAREST);
  assert.deepEqual(steer(corner, screen, 0.01, { x: 10, y: 10 }), whole);
});
