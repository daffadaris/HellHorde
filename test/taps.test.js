import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freeWhenZoomed, noTapZoom } from '../js/taps.js';

globalThis.MouseEvent ??= class extends Event { constructor(type, init) { super(type, init); Object.assign(this, { clientX: init.clientX, clientY: init.clientY }); } };

/** A page with one thing on it. `touch` puts a finger down at `x` and lifts it at `to`; it tells whether the browser was kept from its own answer. */
function page(own = false) {
  const on = {};
  const clicks = [];
  noTapZoom({ addEventListener: (type, f) => { on[type] = f; } });
  const target = { closest: () => (own ? {} : null), dispatchEvent: (e) => clicks.push([e.clientX, e.clientY]) };
  const touch = (time, x = 50, to = x, others = []) => {
    let kept = false;
    on.touchstart({ touches: [{ clientX: x, clientY: 9 }, ...others] });
    on.touchend({ touches: others, changedTouches: [{ clientX: to, clientY: 9 }], timeStamp: time, cancelable: true, target, preventDefault: () => { kept = true; } });
    return kept;
  };
  return { touch, clicks };
}

test('a double tap never reaches the browser, but its second tap is still a click', () => {
  const { touch, clicks } = page();
  assert.deepEqual([touch(1000), touch(1200), touch(1400)], [false, true, true]); // three quick taps tear a web
  assert.deepEqual(clicks, [[50, 9], [50, 9]]);
});

test('slow taps, drags, two fingers and buttons are left alone', () => {
  const slow = page();
  assert.deepEqual([slow.touch(1000), slow.touch(1500)], [false, false]);
  const drag = page();
  assert.deepEqual([drag.touch(1000), drag.touch(1200, 50, 90)], [false, false]);
  const pinch = page();
  assert.deepEqual([pinch.touch(1000), pinch.touch(1200, 50, 50, [{ clientX: 9, clientY: 9 }])], [false, false]);
  const button = page(true);
  assert.deepEqual([button.touch(1000), button.touch(1200)], [false, false]);
  for (const p of [slow, drag, pinch, button]) assert.deepEqual(p.clicks, []);
});

test('a page that is zoomed in all the same can be pinched out', () => {
  let resize;
  const seen = { scale: 1, addEventListener: (_, f) => { resize = f; } };
  const names = new Set();
  freeWhenZoomed({ classList: { toggle: (name, on) => (on ? names.add(name) : names.delete(name)) } }, seen);
  seen.scale = 2; resize();
  assert.ok(names.has('zoomed'));
  seen.scale = 1; resize();
  assert.ok(!names.has('zoomed'));
});
