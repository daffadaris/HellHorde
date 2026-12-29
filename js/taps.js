// A phone may zoom into the page on a double tap, whatever `touch-action` says, and nothing zooms it out again because pinching belongs to the game.

const TWICE = 400; // milliseconds: a tap this soon after another is a double tap to a phone
const STILL = 12; // pixels a finger may slide in a tap
const OWN = 'button, a, input, select, label'; // these never zoom, and need their own click

/** Keeps the browser from zooming on a double tap anywhere in `page`. The second tap still arrives as a click. */
export function noTapZoom(page) {
  let from = null; // where the only finger came down
  let last = -Infinity;
  page.addEventListener('touchstart', (event) => { from = event.touches.length === 1 ? event.touches[0] : null; }, { passive: true });
  page.addEventListener('touchend', (event) => {
    const to = event.changedTouches[0];
    const tap = from && !event.touches.length && Math.hypot(to.clientX - from.clientX, to.clientY - from.clientY) < STILL;
    const again = tap && event.timeStamp - last < TWICE;
    last = tap ? event.timeStamp : -Infinity;
    if (!again || !event.cancelable || event.target.closest(OWN)) return;
    event.preventDefault(); // this also takes the click away, so it is given back
    event.target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: to.clientX, clientY: to.clientY }));
  }, { passive: false });
}

/** Marks the page while it is zoomed in all the same, so that the style sheet lets two fingers zoom it out. */
export function freeWhenZoomed(root, seen) {
  seen?.addEventListener('resize', () => root.classList.toggle('zoomed', seen.scale > 1.01));
}
