// Which part of the map is on the screen. An eye is { z, x, y }: `z` times nearer than the whole map, with x,y in the middle.
// A screen is { w, h, ox, oy }: half its size, and where the map's origin is on it while the whole map shows. All in game units.

export const NEAREST = 3;

const clamp = (v, from, to) => Math.max(from, Math.min(to, v));

/** The eye, moved so that nothing shows that the whole map does not show. */
export function hold(eye, { w, h, ox, oy }) {
  const z = clamp(eye.z, 1, NEAREST);
  const keep = (at, half, o) => clamp(at + o, half / z, half * 2 - half / z) - o;
  return { z, x: keep(eye.x, w, ox), y: keep(eye.y, h, oy) };
}

/** How far a blow throws the picture: `left` of its `full` force remains, `t` is in seconds. It swings instead of jumping about, and runs out softly. Never more than half of `full` either way. */
export function sway(left, full, t) {
  if (!(left > 0)) return { x: 0, y: 0 };
  const force = (left * Math.min(1, left / full)) / 2;
  const swing = (a, b, c) => 0.6 * Math.sin(t * a + c) + 0.4 * Math.sin(t * b + c * 2.7);
  return { x: force * swing(61, 97, 1), y: force * swing(53, 89, 2.2) };
}

/** The place on the map at a point of the screen. */
export const placeAt = (eye, { w, h }, { x, y }) => ({ x: eye.x + (x - w) / eye.z, y: eye.y + (y - h) / eye.z });

/** The eye `times` nearer, with what was on the screen at `from` now at `to`. */
export function steer(eye, screen, times, from, to = from) {
  const at = placeAt(eye, screen, from);
  const z = clamp(eye.z * times, 1, NEAREST);
  return hold({ z, x: at.x - (to.x - screen.w) / z, y: at.y - (to.y - screen.h) / z }, screen);
}
