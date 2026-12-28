// PROTOTYPE - NOT FOR PRODUCTION
// Question: do Bolt, Cannon, Hook, Blade thrower and Soul beam read apart on a phone with upright weapons, own materials and a crew?
// Date: 2026-12-28
// Same units and brushes as js/works.js: the ground under the tower's middle is 0,0 and things stand up towards -y. Weapons face right.
import { INK, FLAT, darker, lighter, ellipse, shape, rect, ink, cel, line, glow, shadow, drum, block, door, hole, rock } from '../../js/paint.js';

const [WOOD, DARKWOOD, IRON, GOLD, CREAM, SKIN, BLUE] = ['#a86f3c', '#7a4a2a', '#7d8496', '#ffc233', '#f3e6c8', '#ffd0a0', '#4b8cf2'];
const FOOT = 2.6;
// Low and broad: with its weapon a tower is about 1.3 times as high as it is wide.
const HIGH = { bolt: [9.5, 10.5, 11.5], cannon: [8.8, 9.6, 10.4], hook: [9.5, 10.4, 11.2], blade: [9, 9.8, 10.6], beam: [9.5, 10.5, 11.5] };
/** How high the deck lies, from the foot of the drum. */
export const drumHeight = (kind, level) => HIGH[kind][level - 1];
const SIZE = { bolt: [9.4, 8.4], cannon: [9.8, 8.6], hook: [9.6, 8.6], blade: [9.6, 8.8], beam: [9.6, 8.6] };

// ---------- bodies ----------

/** A point on the front of the drum: `u` from -1 (left edge) to 1, `v` from 0 (foot) to 1 (deck). */
const on = ({ foot, top, h }, u, v) => { const r = foot + (top - foot) * v; return [u * r, FOOT - v * h + Math.sqrt(1 - u * u) * r * FLAT]; };
function hoop(g, t, v, thick, color, studs) {
  const [r, y] = [(t.foot + (t.top - t.foot) * v) * 1.03, FOOT - v * t.h];
  const p = new Path2D();
  p.ellipse(0, y, r, r * FLAT, 0, 0, Math.PI); p.ellipse(0, y - thick, r, r * FLAT, 0, Math.PI, 0, true); p.closePath();
  cel(g, p, color, 1.6, 0.4);
  if (studs) for (const u of [-0.8, -0.42, 0, 0.42, 0.8]) { const [x, sy] = on(t, u, v); ink(g, ellipse(x, sy - thick / 2, 0.55), studs, 0.22); }
}
function deckOf(g, t, rim, floor) {
  const y = FOOT - t.h;
  ink(g, ellipse(0, y, t.top * 1.06, t.top * 1.06 * FLAT), rim);
  ink(g, ellipse(0, y, t.top * 0.85, t.top * 0.85 * FLAT), floor, 0.3);
}
const plain = (g, t, color, stones = 0) => { drum(g, 0, FOOT, t.foot + 1.3, 2, darker(color, 0.12), { stones: 0 }); drum(g, 0, FOOT - 1.4, t.foot, t.h - 1.4, color, { top: t.top, stones, deck: false }); };
function boards(g, t, color, n) { // upright planks, some a little darker
  plain(g, t, color);
  for (let i = 0; i < n; i++) {
    const [a, b] = [-0.98 + (i / n) * 1.96, -0.98 + ((i + 1) / n) * 1.96];
    ink(g, shape(on(t, a, 0.04), on(t, a, 0.98), on(t, b, 0.98), on(t, b, 0.04)), [color, darker(color, 0.14), lighter(color, 0.16)][(i * 2 + (i > 3)) % 3], 0.25);
  }
}
function trunks(g, t, color, n) { // whole logs side by side, their cut ends on top
  drum(g, 0, FOOT, t.foot + 1.3, 2, darker(color, 0.3), { stones: 0 });
  const order = Array.from({ length: n }, (_, i) => -0.92 + (i / (n - 1)) * 1.84).sort((a, b) => Math.abs(b) - Math.abs(a));
  for (const u of order) {
    const [[x0, y0], [x1, y1]] = [on(t, u, 0), on(t, u, 1)];
    const w = 2.1;
    cel(g, shape([x0 - w, y0], [x1 - w * 0.9, y1 - 1], [x1 + w * 0.9, y1 - 1], [x0 + w, y0], [x0, y0 + 1.4, x0 - w, y0]), color, 0.8, 0.4);
    ink(g, ellipse(x1, y1 - 1, w * 0.9, w * 0.5), '#e8c48e', 0.35); ink(g, ellipse(x1, y1 - 1, w * 0.4, w * 0.2), '#c9985c', 0);
  }
}
function layers(g, t, color, n) { // heavy timbers laid round and round
  drum(g, 0, FOOT, t.foot + 1.3, 2, darker(color, 0.3), { stones: 0 });
  for (let i = 0; i < n; i++) { const v = i / n; const r = t.foot + (t.top - t.foot) * v + 0.4; drum(g, 0, FOOT - v * t.h, r, t.h / n, i % 2 ? color : darker(color, 0.14), { stones: 0, deck: false }); }
  for (const [u, v] of [[-0.6, 0.18], [0.45, 0.42], [-0.2, 0.62], [0.7, 0.85]]) { const [x, y] = on(t, u, v); line(g, [[x, y], [x, y - t.h / n + 0.6]], 0.4, darker(color, 0.6)); }
}
function plates(g, t, color, gold) { // steel, riveted
  plain(g, t, color);
  for (const [a, b, d] of [[-0.97, -0.56, 0], [0.56, 0.97, 0.34], [-0.56, 0.56, 0.12]]) {
    const m = (a + b) / 2;
    ink(g, shape(on(t, a, 0.06), on(t, a, 0.96), [...on(t, m, 1), ...on(t, b, 0.96)], on(t, b, 0.06), [...on(t, m, -0.02), ...on(t, a, 0.06)]), darker(color, d), 0.45);
    for (const v of [0.16, 0.76]) for (const u of [a + 0.07, b - 0.07]) { const [x, y] = on(t, u, v); ink(g, ellipse(x, y, 0.45), gold, 0.2); }
  }
}
const teeth = (g, t, color, cap, front) => { // a parapet: the back half goes behind the crew, the low front half before it
  const y = FOOT - t.h;
  const n = 9;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.52;
    if ((Math.sin(a) > 0.05) !== front) continue;
    const [x, sy] = [Math.cos(a) * t.top * 0.96, y + Math.sin(a) * t.top * 0.96 * FLAT + 0.6];
    block(g, x, sy, 2.9, front ? 1.9 : 2.8, 1, color);
    if (cap) block(g, x, sy - (front ? 1.9 : 2.8), 3.1, 0.8, 1, cap, 0.2);
  }
};

const BODY = {
  bolt: [
    (g, t) => { boards(g, t, '#c08a50', 8); for (const v of [0.12, 0.8]) hoop(g, t, v, 1.5, '#e0cfa0'); deckOf(g, t, '#d8a868', '#8a5a34'); },
    (g, t) => { plain(g, t, '#b9b3a6', 12); deckOf(g, t, '#dcd6c8', '#8a5a34'); for (const s of [-1, 1]) hole(g, s * 5.7, FOOT - t.h * 0.3, 1.4, 3.4, '#3a2228'); },
    (g, t) => { plain(g, t, '#ddd2b8', 12); hoop(g, t, 0.06, 1.5, GOLD); hoop(g, t, 0.84, 1.9, GOLD); deckOf(g, t, '#ffe08a', '#8a5a34'); for (const s of [-1, 1]) hole(g, s * 5.7, FOOT - t.h * 0.3, 1.4, 3.4, '#3a2228'); },
  ],
  cannon: [
    (g, t) => { deckOf(g, t, '#c98f55', '#6a4430'); trunks(g, t, '#9a6034', 8); hoop(g, { ...t, foot: t.foot * 1.13, top: t.top * 1.13 }, 0.36, 1.5, '#d8c08a'); },
    (g, t) => { boards(g, t, '#96582f', 7); for (const v of [0.1, 0.66]) hoop(g, t, v, 2, '#767c8c', '#d8dce6'); deckOf(g, t, '#9aa0ae', '#6a4430'); },
    (g, t) => { plain(g, t, '#6d6372', 11); hoop(g, t, 0.06, 1.7, '#e0a040', '#fff0b0'); hoop(g, t, 0.74, 2.2, '#e0a040', '#fff0b0'); deckOf(g, t, '#f0bc5a', '#5a4038'); },
  ],
  hook: [
    (g, t) => { boards(g, t, '#8a6a48', 6); deckOf(g, t, '#b08a5c', '#6f4c30'); },
    (g, t) => { boards(g, t, '#8a5c3a', 6); hoop(g, t, 0.8, 1.7, '#8d95a6', '#e2e6ee'); deckOf(g, t, '#a9b0c0', '#6f4c30'); },
    (g, t) => { plain(g, t, '#8fa0a0', 10); hoop(g, t, 0.8, 1.9, '#4d5464', GOLD); hoop(g, t, 0.02, 1.4, '#4d5464'); deckOf(g, t, '#c3d0ce', '#6f4c30'); },
  ],
  blade: [
    (g, t) => { layers(g, t, '#a87848', 5); deckOf(g, t, '#c99a62', '#7a5236'); },
    (g, t) => { plain(g, t, '#8d92a0', 13); hoop(g, t, 0.86, 1.3, '#a9aebc'); deckOf(g, t, '#b9bfcc', '#7a5236'); },
    (g, t) => { plates(g, t, '#a3b4cc', GOLD); hoop(g, t, 0.88, 1.5, GOLD); deckOf(g, t, '#dfe8f4', '#5d6478'); },
  ],
  beam: [
    (g, t) => { plain(g, t, '#4c4456'); const c = '#5a5066'; for (const [u, v, r] of [[-0.5, 0.36, 3.2], [0.46, 0.42, 3.2], [-0.02, 0.12, 3.6], [-0.1, 0.68, 3.2], [0.62, 0.76, 2.4], [-0.72, 0.8, 2.2]]) { const [x, y] = on(t, u, v); cel(g, shape([x - r, y], [x - r * 0.5, y - r * 0.9], [x + r * 0.6, y - r * 0.8], [x + r, y + r * 0.1], [x + r * 0.2, y + r * 0.7]), c, 0.8, 0.3); } deckOf(g, t, '#6d6280', '#332a40'); },
    (g, t) => { plain(g, t, '#3d3358'); for (const [a, b, c] of [[-0.9, -0.45, '#6a5a94'], [-0.45, 0.05, '#4c4070'], [0.05, 0.5, '#3d3358'], [0.5, 0.92, '#2c2442']]) ink(g, shape(on(t, a, 0.06), on(t, a * 0.95, 0.96), on(t, b * 0.95, 0.96), on(t, b, 0.06)), c, 0.3); shine(g, t); deckOf(g, t, '#8a78b8', '#2a2040'); },
    (g, t) => { plain(g, t, '#3d3358'); for (const [a, b, c] of [[-0.9, -0.45, '#6a5a94'], [-0.45, 0.05, '#4c4070'], [0.05, 0.5, '#3d3358'], [0.5, 0.92, '#2c2442']]) ink(g, shape(on(t, a, 0.06), on(t, a * 0.95, 0.96), on(t, b * 0.95, 0.96), on(t, b, 0.06)), c, 0.3); shine(g, t); hoop(g, t, 0.05, 1.5, GOLD); hoop(g, t, 0.85, 1.7, GOLD); deckOf(g, t, '#ffe08a', '#2a2040'); },
  ],
};
const shine = (g, t) => ink(g, shape(on(t, -0.78, 0.2), on(t, -0.74, 0.9), on(t, -0.6, 0.9), on(t, -0.66, 0.2)), '#b9a8e8', 0);

// ---------- crew ----------

const limb = (g, points, color, w = 1.5) => { line(g, points, w + 0.8); line(g, points, w, color); };
const fist = (g, [x, y], color = SKIN) => ink(g, shape([x - 0.8, y - 0.6], [x + 0.6, y - 0.8], [x + 0.9, y + 0.4], [x - 0.4, y + 0.8]), color, 0.32);
const MAN = 0.68; // everybody on a tower is drawn at this one size, about two thirds of a soldier on the ground, so that the weapon leads
const LEGS = 1.3; // how much longer the legs are than the coat leaves free
/** Somebody with his feet on x, y, looking right. `back` and `front` are arms: shoulder, elbow, hand. `face` holds what sits on the head, `behind` what he has on his back. */
function man(g, x, y, { w = 2.1, coat, pants = '#4a3d3a', skin = SKIN, sleeve = coat, back, front, hold, wear, face, behind, head = true, skirt = 0 }) {
  shade(g, x + 0.3, y, 2);
  g.save(); g.translate(x, y); g.scale(MAN, MAN);
  g.save(); g.translate(0, -LEGS);
  behind?.(g);
  if (back) { limb(g, back, darker(sleeve, 0.18), 1.35); fist(g, back.at(-1), skin); }
  g.restore();
  for (const s of [-1, 1]) ink(g, shape([s * w * 0.48 - 0.85, -2.6 - LEGS], [s * w * 0.48 + 0.8, -2.6 - LEGS], [s * w * 0.48 + 0.75, -0.7], [s * w * 0.48 + 1.4, 0], [s * w * 0.48 - 0.85, 0]), pants, 0.4);
  g.translate(0, -LEGS);
  cel(g, shape([-w * 0.85, -6.3], [w * 0.8, -6.4], [w * 1.02, -4], [w * 1.02 + skirt, -1.5 + (skirt && LEGS)], [-w * 1.05 - skirt, -1.4 + (skirt && LEGS)], [-w * 1.05, -4]), coat, 0.7, 0.45);
  wear?.(g);
  g.save(); g.translate(0.05, -5.9); g.scale(0.96, 0.96); g.translate(0, 5.9);
  if (head) {
    ink(g, shape([-1.3, -5.6], [-1.5, -9], [1.5, -9.1], [1.6, -8], [2.3, -7.4], [1.7, -7], [1.6, -6.1], [0.5, -5.5]), skin, 0.46); // a chin and a nose
    ink(g, ellipse(0.95, -7.9, 0.34, 0.46), INK, 0);
  }
  face?.(g);
  g.restore();
  hold?.(g);
  if (front) { limb(g, front, sleeve, 1.35); fist(g, front.at(-1), skin); }
  g.restore();
}
const beard = (g, color, long = 1) => ink(g, shape([-1.4, -7.4], [0.2, -7], [1.9, -6.9], [2.2, -6], [0.9, -4.2 + (1 - long)], [-0.8, -5]), color, 0.38);
const belt = (g, w, color, buckle) => { ink(g, shape([-w * 1.1, -3.6], [w * 1.08, -3.7], [w * 1.08, -2.7], [-w * 1.1, -2.6]), color, 0.25); if (buckle) ink(g, rect(0.1, -3.8, 1.3, 1.3, 0.2), buckle, 0.25); };

const CREW = {
  bolt(g, x, y, level, aims) { // lean, in the blue of the town; one aims, the other has the next bolt ready
    const coat = ['#5f7fb0', '#3f74d6', '#2f5fc8'][level - 1];
    man(g, x, y, {
      w: 1.8, coat, back: aims ? [[1, -5.6], [2.8, -4.4], [4.6, -4.6]] : null, front: aims ? [[-1, -5.4], [-1.6, -3.6], [1.2, -3.4]] : [[-1, -5.6], [-2.8, -7], [-2.5, -10]],
      wear: (h) => belt(h, 1.8, '#5a3520', level > 2 && GOLD),
      face(h) {
        if (level === 1) cel(h, shape([-1.9, -8.2], [-1.4, -10.2, 0.4, -10.4], [2, -10, 1.9, -8.6], [0, -9, -1.9, -8.2], [-3.4, -6.4], [-2, -6.2], [-1.2, -7.6]), coat, 0.5, 0.4); // a hood pushed back
        else { cel(h, shape([-1.9, -7.4], [-2, -10.4, 0.2, -10.8], [2.2, -10.4, 2.1, -8.6], [0.4, -8.9], [-0.6, -7.2]), '#dfe6f0', 0.5, 0.42); if (level > 2) { cel(h, shape([-0.6, -10.6], [-2, -13.4, -5, -11.8], [-3.6, -11, -1.6, -9.6]), '#e8472e', 0.4, 0.4); ink(h, shape([-2, -8.7], [2.2, -9.3], [2.2, -8.6], [-2, -7.9]), GOLD, 0.25); } }
      },
      hold: aims ? null : (h) => { line(h, [[-3.9, -6.4], [-1.4, -14]], 1.5); line(h, [[-3.9, -6.4], [-1.4, -14]], 0.7, CREAM); ink(h, shape([-2.4, -13.4], [-0.8, -16], [-0.3, -12.9]), '#f2f0ea', 0.4); },
    });
  },
  gunner(g, x, y, level) { // stout, sooty, a beard and a burning match on a pole
    man(g, x, y, {
      w: 2.4, coat: ['#8a5a3c', '#7a4038', '#a83a30'][level - 1], pants: '#33292c', skin: '#e2ac80', front: [[-0.6, -5.4], [0.2, -3.2], [2.8, -3.6]],
      wear: (h) => belt(h, 2.4, '#2f2428', level > 1 && (level > 2 ? GOLD : IRON)),
      face(h) {
        beard(h, '#4a2f28', 1.2);
        if (level < 3) cel(h, shape([-2, -8.2], [-1.9, -10.6, 0.2, -10.7], [2.2, -10.5, 2, -8.7]), ['#5a4034', '#7d8496'][level - 1], 0.5, 0.42);
        else cel(h, shape([-3.6, -8.4], [-2, -9.2], [-1.6, -11.4], [1.6, -11.4], [2, -9.2], [3.8, -8.7], [0, -7.9, -3.6, -8.4]), '#2f3448', 0.5, 0.42);
        if (level > 2) ink(h, shape([-1.9, -9.7], [1.9, -9.7], [2, -8.9], [-2, -8.9]), GOLD, 0.2);
      },
      
    });
  },
  loader(g, x, y, level) { // bare arms, a cannonball over his head
    man(g, x, y, {
      w: 2.3, coat: ['#c9a06a', '#a9603c', '#3f74d6'][level - 1], sleeve: '#e2ac80', skin: '#e2ac80', back: [[1.4, -5.8], [3, -8], [2, -11]], front: [[-1.4, -5.8], [-2.9, -8], [-1.4, -11]],
      face(h) { if (level > 1) cel(h, shape([-1.8, -8.4], [-1.6, -9.9, 0.2, -10], [1.9, -9.8, 1.8, -8.7]), level > 2 ? GOLD : '#c0402e', 0.4, 0.38); else ink(h, shape([-1.6, -7.8], [-1.7, -9.7], [1.5, -9.7], [1.5, -9], [-0.6, -8.8]), '#4a2f28', 0.35); },
      hold(h) { cel(h, ellipse(0.3, -12.6, 2.1), '#464a5a', 0.8, 0.48); h.fillStyle = '#c4ccd8'; h.fill(ellipse(-0.5, -13.2, 0.5, 0.36)); },
    });
  },
  winch(g, x, y, level, side) { // broad, in a headscarf, leaning into the crank
    g.save(); g.translate(x, y); g.scale(side, 1); g.rotate(0.1);
    man(g, 0, 0, {
      w: 2.2, coat: ['#c8b48c', '#4f8f8a', '#3f74d6'][level - 1], skin: side > 0 ? '#d99a6c' : SKIN, sleeve: side > 0 ? '#d99a6c' : SKIN, back: [[1.4, -5.6], [3, -5.2], [4.4, -3.6]], front: [[-1, -5.6], [1, -3.6], [4, -3]],
      wear: (h) => belt(h, 2.2, '#5a3520', level > 2 && GOLD),
      face(h) {
        const scarf = ['#a8553c', '#d0452e', '#e8472e'][level - 1];
        if (level < 3) cel(h, shape([-1.8, -8], [-1.8, -10.2, 0.2, -10.3], [2, -10, 1.7, -8.8]), scarf, 0.4, 0.4); else cel(h, shape([-1.9, -7.6], [-1.9, -10.6, 0.2, -10.8], [2.3, -10.4, 2.1, -8.7]), '#c9d2de', 0.4, 0.4);
        if (side > 0) ink(h, shape([-1.6, -8.8], [-4.2, -8.2], [-3.6, -7.2], [-4.4, -6.2], [-1.6, -7.8]), scarf, 0.35); // the other's would touch the hook
        if (side < 0) beard(h, '#b8602c', 0.6);
      },
    });
    g.restore();
  },
  smith(g, x, y, level) { // the biggest of them: bald, a leather apron, a hammer
    man(g, x, y, {
      w: 2.5, coat: ['#8f9bb0', '#4a6ea8', '#2f5fc8'][level - 1], skin: '#e6b088', sleeve: '#e6b088', back: [[1.6, -5.6], [3.4, -4.6], [4.8, -5.2]], front: [[-1.4, -5.5], [-1.6, -3.4], [0.8, -4.2]],
      wear(h) {
        cel(h, shape([-1, -5.6], [2.2, -5.7], [2.8, -0.9], [-1.6, -0.9]), level > 2 ? '#8a5230' : '#7a5236', 0.5, 0.35); belt(h, 2.5, '#3f2a20', level > 1 && (level > 2 ? GOLD : '#c4ccd8'));
        if (level > 2) cel(h, shape([-3.3, -4.8], [-2.8, -6.8, -0.8, -6.3], [-1, -4.6]), '#dfe8f4', 0.4, 0.38);
      },
      face(h) {
        beard(h, '#c8662a', 1.1);
        ink(h, shape([-1.6, -8.8], [-1.5, -10, 0, -10.1], [1.6, -10, 1.5, -8.8]), '#e6b088', 0.4); // no hair at all
        if (level > 1) ink(h, shape([-1.8, -9.2], [1.7, -9.3], [1.7, -8.5], [-1.8, -8.4]), level > 2 ? GOLD : '#c0402e', 0.25);
      },
      hold(h) { line(h, [[1.4, -3.6], [-3.4, -7.6]], 1.4); line(h, [[1.4, -3.6], [-3.4, -7.6]], 0.7, '#c08a50'); cel(h, shape([-5, -7.7], [-2.6, -10.4], [-1.2, -9.1], [-3.6, -6.4]), level > 2 ? GOLD : '#7d8496', 0.6, 0.42); },
    });
  },
  mage(g, x, y, level) { // an old man of the town in a blue robe down to the floor, wide sleeves, a pointed hood, his hands held out to the crystal
    const robe = ['#6f8fc0', '#3f74d6', '#2f5fc8'][level - 1];
    const trim = ['#d9cba6', '#ff9ae0', GOLD][level - 1];
    const sleeve = (from, to, color) => { // narrow at the shoulder, hanging open at the wrist
      const [[ax, ay], [bx, by]] = [from, to];
      ink(g, shape([bx - 0.3, by - 0.7], [bx + 1.1, by - 1.5], [bx + 1.9, by - 0.9], [bx + 1.2, by + 0.5], [bx - 0.2, by + 0.6]), SKIN, 0.36); // an open hand
      cel(g, shape([ax - 0.7, ay - 0.7], [bx, by - 0.9], [bx + 0.5, by + 0.5], [bx - 0.7, by + 2.4], [ax + 1.4, ay + 1.7, ax - 0.7, ay + 1]), color, 0.45, 0.42);
      line(g, [[bx, by - 0.6], [bx + 0.2, by + 0.5], [bx - 0.7, by + 1.9]], 0.6, trim);
    };
    shade(g, x + 0.3, y, 2.4);
    g.save(); g.translate(x, y); g.scale(MAN, MAN);
    sleeve([1, -6.6], [3.9, -7.6], darker(robe, 0.2));
    cel(g, shape([-1.5, -7.6], [1.5, -7.6], [1.6, -4, 2.5, -0.2], [0, 0.8, -3, 0], [-2, -3.6, -1.5, -7.6]), robe, 0.8, 0.45);
    for (const [u, v] of [[-1.1, -2.2], [0.9, 1.3]]) line(g, [[u * 0.6, -3.6], [v, -0.6]], 0.35, darker(robe, 0.5));
    line(g, [[-2.6, -0.5], [-0.2, 0], [2.1, -0.6]], 0.8, trim);
    if (level > 1) ink(g, shape([-1.9, -4.6], [1.8, -4.7], [2, -3.7], [-2.1, -3.6]), trim, 0.3); // his sash
    sleeve([-1, -6], [3.2, -4.7], robe);
    g.save(); g.translate(0.2, -LEGS - 5.9); g.scale(0.96, 0.96); g.translate(0, 5.9); // his head sits where everybody's does
    ink(g, shape([-1.2, -5.6], [-1.4, -9], [1.5, -9.1], [1.6, -8.1], [2.4, -7.4], [1.7, -7], [1.6, -6.1], [0.5, -5.5]), SKIN, 0.46);
    ink(g, ellipse(1, -8, 0.34, 0.46), INK, 0);
    line(g, [[0.5, -9], [1.6, -8.9]], 0.55, '#f4f1f6');
    ink(g, shape([-0.5, -7.2], [1.2, -6.9], [2.2, -6.8], [2.4, -5, 1.4, -2.9], [-0.2, -4, -0.6, -5.6]), '#f4f1f6', 0.4);
    cel(g, shape([-0.7, -5], [-2.7, -5.2], [-3, -8.4, -1.9, -9.8], [-2.8, -10.4, -3.4, -11.8], [-0.6, -11.6, 1.6, -9.7], [0, -9.3, -0.6, -7.6]), robe, 0.6, 0.45);
    line(g, [[1.3, -9.6], [0, -9], [-0.7, -7.6], [-0.9, -5.4]], 0.65, trim);
    g.restore();
    g.restore();
  },
};

// ---------- solid things: a front, a lit top and a dark side, seen at the same slant as the drums ----------

const BACK = [0.62, -0.42]; // where a point goes on the picture for each unit it lies further back
const curve = ([ax, ay], [cx, cy], [bx, by], n = 8) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; const u = 1 - t; return [u * u * ax + 2 * u * t * cx + t * t * bx, u * u * ay + 2 * u * t * cy + t * t * by]; });
const round = (x, y, rx, ry = rx, n = 28) => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * Math.PI * 2) * rx, y + Math.sin((i / n) * Math.PI * 2) * ry]);
const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
/** The outline `points` as a slab `deep` units thick, its front face where the points are. */
function slab(g, points, deep, color, d = 0.6, face = 0.42) {
  const [dx, dy] = BACK.map((v) => v * deep);
  const turn = Math.sign(points.reduce((sum, [x, y], i) => { const [u, v] = points[(i + 1) % points.length]; return sum + x * v - u * y; }, 0)) || 1;
  const sides = points.map(([x, y], i) => {
    const [u, v] = points[(i + 1) % points.length];
    const long = Math.hypot(u - x, v - y) || 1;
    const [nx, ny] = [((v - y) / long) * turn, (-(u - x) / long) * turn];
    return { q: shape([x, y], [u, v], [u + dx, v + dy], [x + dx, y + dy]), seen: nx * dx + ny * dy > 0.001, nx, ny, x, y };
  });
  g.lineJoin = 'round'; g.lineWidth = 0.9; g.strokeStyle = INK;
  for (const e of sides) if (e.seen) g.stroke(e.q);
  for (const e of sides) if (e.seen) {
    const c = e.ny < -0.7 ? lighter(color, 0.5) : e.nx > 0.35 ? darker(color, 0.52) : color;
    g.fillStyle = g.strokeStyle = c; g.lineWidth = 0.12; g.fill(e.q); g.stroke(e.q);
  }
  sides.forEach((e, i) => { // a line where two sides meet in a corner
    const before = sides[(i + sides.length - 1) % sides.length];
    if ((e.seen || before.seen) && e.nx * before.nx + e.ny * before.ny < 0.75) line(g, [[e.x, e.y], [e.x + dx, e.y + dy]], 0.38);
  });
  cel(g, shape(...points), color, d, face);
}
/** The shade a thing throws on the deck. */
let deckWide = 0; // half the width of the deck being drawn on; 0 when there is none
function shade(g, x, y, rx, ry = rx * FLAT) {
  g.save();
  if (deckWide) g.clip(ellipse(0, 0, deckWide, deckWide * FLAT));
  g.fillStyle = 'rgba(30,14,22,.38)'; g.fill(ellipse(x, y, rx, ry));
  g.restore();
}
/** A round bar along `points`, thick in the middle and thinner at the ends, lit along its upper left. */
function bar(points, thick, thin) {
  const n = points.length - 1;
  const edge = points.map(([x, y], i) => {
    const [[ax, ay], [bx, by]] = [points[Math.max(0, i - 1)], points[Math.min(n, i + 1)]];
    const long = Math.hypot(bx - ax, by - ay);
    const w = thin + (thick - thin) * Math.sin((i / n) * Math.PI);
    return [[x + ((by - ay) / long) * w, y - ((bx - ax) / long) * w], [x - ((by - ay) / long) * w, y + ((bx - ax) / long) * w]];
  });
  return [...edge.map((e) => e[0]), ...edge.map((e) => e[1]).reverse()];
}
/** The same, but running out into a point. */
function barb(points, thick) {
  const n = points.length - 1;
  const edge = points.slice(0, n).map(([x, y], i) => {
    const [[ax, ay], [bx, by]] = [points[Math.max(0, i - 1)], points[i + 1]];
    const long = Math.hypot(bx - ax, by - ay) || 1;
    const w = thick * (i > n * 0.6 ? 1 - ((i / n - 0.6) / 0.4) * 0.7 : 1) * (i ? 1 : 0.8);
    return [[x + ((by - ay) / long) * w, y - ((bx - ax) / long) * w], [x - ((by - ay) / long) * w, y + ((bx - ax) / long) * w]];
  });
  return [...edge.map((e) => e[0]), points[n], ...edge.map((e) => e[1]).reverse()];
}

// ---------- weapons with their crew, standing on the deck ----------

const TOP = {
  bolt(g, level) { // a crossbow as tall as a man and a half, aimed over the parapet
    const metal = ['#9a6c44', '#aeb6c6', GOLD][level - 1];
    shade(g, 2.6, 1.6, 6.2);
    CREW.bolt(g, -6.2, 1.2, level, false);
    g.save(); g.translate(0, 1.2); g.scale(0.94, 0.94);
    slab(g, [[3.6, 0], [2.2, -4], [3.8, -4], [5.4, 0]], 1.2, darker(DARKWOOD, 0.2), 0.4); // the far leg
    g.restore(); CREW.bolt(g, -2.6, 0.6, level, true); g.save(); g.translate(0, 1.2); g.scale(0.94, 0.94);
    slab(g, [[-0.6, 1.2], [0.8, -4], [2.8, -4], [1.4, 1.2]], 1.4, DARKWOOD, 0.4);
    g.save(); g.translate(0, -0.3);
    const span = 6.9 + level * 0.5;
    const [high, low] = [[2.2, -5 - span], [3, -5 + span * 0.44]];
    slab(g, [[-7, -3.6], [7.4, -5.4], [7.4, -3.3], [-7, -1.4]], 2, WOOD, 0.5);
    const bow = [...curve(high, [8.4, -5 - span * 0.7], [6.9, -5]), ...curve([6.9, -5], [8, -5 + span * 0.34], low).slice(1)];
    slab(g, bar(bow, 1.35 + level * 0.12, 0.6), 2.1, metal, 0.6);
    if (level > 1) for (const [x, y] of [high, low]) cel(g, ellipse(x + 0.3, y, 1), level > 2 ? '#dfe5ee' : IRON, 0.4, 0.35); // caps where the string is tied
    slab(g, box(5.6, -7.3, 2.6, 5), 2.2, darker(metal, 0.12), 0.4); // the block that holds the bow
    for (const w of [[0.95, INK], [0.42, '#fff6e0']]) line(g, [[high[0] + 0.5, high[1]], [-3, -4.4], [low[0] + 0.5, low[1]]], w[0], w[1]);
    for (let i = 0; i < level; i++) {
      const y = -5.4 + (i - (level - 1) / 2) * 2;
      line(g, [[-2.8, y + 0.9], [8, y - 0.5]], 1.4); line(g, [[-2.8, y + 0.9], [8, y - 0.5]], 0.7, CREAM);
      ink(g, shape([7.4, y - 1.7], [11.2, y - 0.8], [8, y - 0.5]), '#ffffff', 0.4); ink(g, shape([8, y - 0.5], [11.2, y - 0.8], [7.5, y + 0.9]), '#9aa3b4', 0.4); // two faces of the head
    }
    g.restore(); g.restore();
  },
  cannon(g, level) { // one fat barrel, its mouth in the air
    const [steel, trim] = [['#6d7486', '#94786a', '#545a6e'][level - 1], ['#b9ab98', '#c4ccd8', '#ffc233'][level - 1]];
    const wheel = (x, y, q, far) => {
      slab(g, round(x, y, q * 0.86, q), 1.5, far ? '#5f3a24' : '#8a5630', 0.6);
      if (far) return;
      ink(g, ellipse(x, y, q * 0.6, q * 0.7), '#3a2018', 0.25);
      for (let i = 0; i < 3; i++) { const a = i * 1.05 + 0.3; const [c, e] = [Math.cos(a) * q * 0.62, Math.sin(a) * q * 0.72]; line(g, [[x - c, y - e], [x + c, y + e]], 1.5); line(g, [[x - c, y - e], [x + c, y + e]], 0.9, '#b87a44'); }
      cel(g, ellipse(x - 0.3, y + 0.15, q * 0.27, q * 0.3), trim, 0.4, 0.35);
    };
    shade(g, 2.6, 1.8, 8);
    CREW.loader(g, -2.6, -2, level);
    wheel(4.4, -1.6, 3.3, true);
    slab(g, [[-4.6, 2.2], [-3.6, -3], [3.4, -3.4], [4.6, 2.2]], 2.6, DARKWOOD, 0.6);
    g.save(); g.translate(1.2, -4.2); g.rotate(-0.6);
    const [r, long] = [3.3 + level * 0.2, 8.4 + level * 0.4];
    const tube = (x0, x1, a, b) => { const q = new Path2D(); q.moveTo(x0, -a); q.lineTo(x1, -b); q.ellipse(x1, 0, b * 0.42, b, 0, Math.PI * 1.5, Math.PI / 2, true); q.lineTo(x0, a); q.ellipse(x0, 0, a * 0.42, a, 0, Math.PI / 2, Math.PI * 1.5); q.closePath(); return q; }; // we see its front end, so its rings curve away to the back
    cel(g, ellipse(-5.4, 0, 1.4), trim, 0.5, 0.4);
    const band = (q, a, color) => { // lit along the top, dark along the belly
      ink(g, q, color, 0.5); g.save(); g.clip(q);
      g.fillStyle = darker(color); g.fill(rect(-8, a * 0.34, 30, a * 2)); g.fillStyle = darker(color, 0.6); g.fill(rect(-8, a * 0.72, 30, a * 2));
      g.fillStyle = lighter(color, 0.55); g.fill(rect(-8, -a * 0.74, 30, a * 0.36)); g.restore();
    };
    band(tube(-3.4, long + 1, r * 1.05, r * 0.82), r, steel);
    for (const x of [2.6, -2.6]) band(tube(x, x + 1.7, r * 1.14, r * 1.08), r * 1.1, trim);
    band(tube(long - 1.4, long + 0.8, r * 1.16, r * 1.16), r * 1.16, trim);
    ink(g, ellipse(long + 0.8, 0, r * 0.49, r * 1.16), lighter(trim, 0.4), 0.45); // the lip and the hole in it
    ink(g, ellipse(long + 0.9, 0, r * 0.35, r * 0.84), '#1e1418', 0.4);
    g.restore();
    wheel(0.6, 0, 3.6);
    CREW.gunner(g, -6.8, 1.7, level);
    line(g, [[-5.6, -0.4], [-3.6, -3.4]], 1.1); line(g, [[-5.6, -0.4], [-3.6, -3.4]], 0.5, '#c08a50'); // the match, at the touch-hole
    glow(g, -3.4, -4.2, 2.4, '255,150,40', 0.9); ink(g, shape([-4.2, -3.4], [-4.3, -4.7, -3.4, -5.8], [-2.7, -4.5, -3, -3.3]), '#ff9a2a', 0.35, '#8a2410');
  },
  hook(g, level) { // a gallows that hangs its hook out over the road
    const [timber, metal] = [['#a87444', '#96603a', '#6f7686'][level - 1], ['#8b92a2', '#c4ccd8', GOLD][level - 1]];
    const high = -11.4 - level * 0.4;
    shade(g, 0.6, 0.4, 6.4);
    slab(g, box(-3.6, -1.4, 6, 2.2), 3, darker(timber, 0.14), 0.4); // the foot of the post
    slab(g, box(-2.4, high, 3.2, -1.4 - high), 2.4, timber, 0.6);
    slab(g, [[0.8, high + 7.8], [6, high + 2.2], [7.8, high + 2.2], [0.8, high + 10]], 1.6, darker(timber, 0.08), 0.4);
    slab(g, box(-5.6, high - 1.5, 15, 3), 2.6, timber, 0.6);
    if (level > 1) for (const x of [-4.6, 5]) slab(g, box(x, high - 1.9, 1.7, 3.8), 3.2, metal, 0.4); // iron bands right around the beam
    slab(g, round(-3.7, high + 2.3, 1.2, 1.2, 16), 1, metal, 0.3); // the wheel the rope runs over
    line(g, [[-2.6, -1.4], [-3.7, high + 2.6]], 1.2); line(g, [[-2.6, -1.4], [-3.7, high + 2.6]], 0.5, '#d8c8a0');
    CREW.winch(g, -6.3, 1.8, level, 1);
    CREW.winch(g, 0.8, 1.9, level, -1);
    g.save(); g.translate(-1.1, 0.5); g.scale(0.68, 0.68);
    slab(g, box(-0.3, -3.6, 1.2, 6.4), 1.6, DARKWOOD, 0.3);
    { // the rope drum lies across, its near end towards us
      const q = new Path2D(); q.moveTo(-4.2, -4.2); q.lineTo(-0.4, -4.2); q.lineTo(-0.4, 0.6); q.lineTo(-4.2, 0.6); q.closePath();
      ink(g, q, '#dcc89c', 0.5);
      g.save(); g.clip(q); g.fillStyle = '#b89a68'; g.fill(rect(-7, -1.2, 9, 3)); g.fillStyle = '#8a6c48'; g.fill(rect(-7, -0.1, 9, 2)); g.fillStyle = '#f8ecc8'; g.fill(rect(-7, -3.7, 9, 0.8)); g.restore();
      for (const x of [-3, -1.9, -0.8]) { const c = new Path2D(); c.ellipse(x, -1.8, 0.7, 2.4, 0, Math.PI / 2, Math.PI * 1.5); g.lineWidth = 0.32; g.strokeStyle = '#6a4a30'; g.stroke(c); }
    }
    slab(g, box(-5.6, -3.6, 1.2, 6.4), 1.6, DARKWOOD, 0.3);
    g.restore();
    const [x, end] = [8, high + 4.8];
    slab(g, box(x - 0.9, high + 1.3, 1.8, 1.3), 1.6, metal, 0.3); // the shackle under the beam
    for (let y = high + 2.4, i = 0; y < end; y += 1.5, i++) { const p = i % 2 ? rect(x - 0.35, y, 0.7, 1.9, 0.35) : ellipse(x, y + 1, 0.8, 1.05); for (const [w, c] of [[1.3, INK], [0.6, '#dfe5ee']]) { g.lineWidth = w; g.strokeStyle = c; g.stroke(p); } }
    const q = 0.84 + level * 0.04;
    const claw = [[x, end + 0.6], [x + 0.1, end + 2.2 * q], ...curve([x + 0.1, end + 2.2 * q], [x + 3, end + 4.2 * q], [x + 0.6, end + 6 * q], 7).slice(1), ...curve([x + 0.6, end + 6 * q], [x - 3, end + 7 * q], [x - 3.2, end + 2.8 * q], 7).slice(1)];
    slab(g, barb(claw, 0.92 * q), 1.4, metal, 0.45);
    slab(g, round(x, end + 0.5, 1.15, 1.15, 16), 1.2, metal, 0.3); ink(g, ellipse(x, end + 0.5, 0.42), INK, 0); // the eye it hangs by
  },
  blade(g, level) { // one great toothed blade on edge, held by two leaning posts
    const [r, x, y] = [6.4 + level * 0.35, 1.8, -8 - level * 0.3];
    const timber = ['#8a5a34', '#6f4a34', '#5d6478'][level - 1];
    const steel = ['#b4bcc8', '#d2dae4', '#e6eef8'][level - 1];
    const [wide, teeth] = [0.84, 9 + level]; // turned a little away from us, so its thick rim shows
    shade(g, x + 1, 1, 7);
    CREW.smith(g, -6.2, 1.6, level);
    g.save(); g.translate(0.4, 0); g.scale(0.88, 0.88);
    const [bx, by] = BACK.map((v) => v * 3.4);
    g.save(); g.translate(bx, by); // the pair of posts behind the blade
    for (const s of [-1, 1]) slab(g, [[x + s * 3.7 - 1, 1.2], [x - 0.9 + s * 0.3, y - 0.6], [x + 0.9 + s * 0.3, y - 0.6], [x + s * 3.7 + 1, 1.2]], 1.2, darker(timber, 0.24), 0.4);
    g.restore();
    const rim = Array.from({ length: teeth }, (_, i) => { const a = (i / teeth) * Math.PI * 2; const b = a + 0.16; const c = a + (Math.PI * 2 / teeth) * 0.98; return [[x + Math.cos(a) * r * wide * 0.82, y + Math.sin(a) * r * 0.82], [x + Math.cos(b) * r * wide * 1.08, y + Math.sin(b) * r * 1.08], [x + Math.cos((b + c) / 2) * r * wide * 0.92, y + Math.sin((b + c) / 2) * r * 0.92]]; }).flat();
    slab(g, rim, 1.7, steel, 1.2, 0.45);
    ink(g, ellipse(x, y, r * wide * 0.6, r * 0.6), darker(steel, 0.3), 0.3); // a hollow ground into the face, then the raised middle
    ink(g, ellipse(x + 0.35, y + 0.3, r * wide * 0.54, r * 0.54), darker(steel, 0.12), 0);
    for (const s of [-1, 1]) slab(g, [[x + s * 3.8 - 1.1, 2.3], [x - 1 + s * 0.3, y - 1], [x + 1 + s * 0.3, y - 1], [x + s * 3.8 + 1.1, 2.3]], 1.4, timber, 0.5);
    slab(g, round(x - 0.5, y + 0.3, 1.5, 1.7, 18), 1.6, ['#8a5a34', '#e0893a', GOLD][level - 1], 0.4);
    g.restore();
  },
  beam(g, level) { // a crystal in a ring of stone; the claws that guard it rise from the ground, see SIDES
    const horn = ['#7a6e8c', '#5d4c88', '#5d4c88'][level - 1];
    const h = 8.6 + level * 0.6;
    shade(g, 2.6, 1.4, 6);
    drum(g, 3, 1, 4.2, 2, darker(horn, 0.1), { stones: 0, deck: '#2a1836' }); // the ring, lit from above
    ink(g, ellipse(3, -1, 3.3, 3.3 * FLAT), '#ff8ae0', 0.3); g.fillStyle = '#ffe0f8'; g.fill(ellipse(3, -1, 2.2, 2.2 * FLAT));
    glow(g, 3, -8, 8.4, '255,95,208', 0.75);
    { // the crystal, cut with a front, a lit and a dark face and a sloping crown
      const [cx, w, base, top] = [3, 2.6 + level * 0.25, -0.4, -3.4 - h];
      const [sh, lo] = [top + 3.8, base - 3.6];
      ink(g, shape([cx - w, sh + 0.6], [cx - 0.4, top], [cx + w, sh], [cx + w * 0.86, lo], [cx, base], [cx - w * 0.86, lo + 0.4]), '#f25cc4', 0.5);
      const f = (color, ...q) => { g.fillStyle = color; g.fill(shape(...q)); };
      const [l, m] = [cx - w * 0.3, cx + w * 0.5];
      f('#ffb4e8', [cx - w, sh + 0.6], [l, sh + 1.6], [l, lo + 1], [cx - w * 0.86, lo + 0.4]);
      f('#f25cc4', [l, sh + 1.6], [m, sh + 1.2], [m, lo + 0.8], [l, lo + 1]);
      f('#a83a92', [m, sh + 1.2], [cx + w, sh], [cx + w * 0.86, lo], [m, lo + 0.8]);
      f('#ffe2f6', [cx - 0.4, top], [cx - w, sh + 0.6], [l, sh + 1.6]); f('#ff94da', [cx - 0.4, top], [l, sh + 1.6], [m, sh + 1.2]); f('#c84eae', [cx - 0.4, top], [m, sh + 1.2], [cx + w, sh]);
      f('#e07cc4', [cx - w * 0.86, lo + 0.4], [l, lo + 1], [cx, base]); f('#b83c9c', [l, lo + 1], [m, lo + 0.8], [cx, base]); f('#7a2470', [m, lo + 0.8], [cx + w * 0.86, lo], [cx, base]);
      for (const e of [[[l, sh + 1.6], [l, lo + 1]], [[m, sh + 1.2], [m, lo + 0.8]], [[cx - w, sh + 0.6], [l, sh + 1.6], [m, sh + 1.2], [cx + w, sh]]]) line(g, e, 0.26, '#8a2a78');
    }
    CREW.mage(g, -4.2, 1.8, level);
  },
};

// ---------- big things on the drum, so that no two outlines are alike: [behind it, before it] ----------

const TRIM = ['#b98a50', '#8d95a6', GOLD];
/** A sharpened stake from its foot [x, y] to its point. */
function stake(g, [x, y], [u, v], color, cap) {
  const long = Math.hypot(u - x, v - y);
  const [ax, ay] = [(u - x) / long, (v - y) / long];
  const p = (along, side) => [x + ax * along - ay * side, y + ay * along + ax * side];
  const q = shape(p(0, -0.95), p(long - 2.4, -0.85), [u, v], p(long - 2.4, 0.85), p(0, 0.95));
  cel(g, q, color, 0.5, 0.42);
  if (cap) cel(g, shape(p(long - 3, -0.95), p(long - 2.4, -0.95), [u, v], p(long - 2.4, 0.95), p(long - 3, 0.95)), cap, 0.4, 0.38);
}
const both = (draw) => { for (const s of [-1, 1]) draw(s); };
const SIDES = {
  bolt: [ // a ring of sharpened stakes
    (g, t, level) => both((s) => stake(g, [s * 8.8, 0.6], [s * 12.6, -6], '#9a6c40', [null, '#c4ccd8', GOLD][level - 1])),
    (g, t, level) => both((s) => { for (const [a, b] of [[[8.6, 4.2], [12.8, -1.4]], [[5.6, 6.6], [9.4, 1.6]]]) stake(g, [a[0] * s, a[1]], [b[0] * s, b[1]], '#b07c48', [null, '#c4ccd8', GOLD][level - 1]); }),
  ],
  cannon: [ // feet of stone that take the kick, and its shot in a heap
    (g) => both((s) => cel(g, shape([s * 7, -3.4], [s * 9.8, -2.6], [s * 12.8, 1.6], [s * 12.2, 3], [s * 7, 2.6]), '#837c86', 0.7, 0.45)),
    (g, t, level) => {
      both((s) => { slab(g, [[s * 6.8 - 2.2, 7], [s * 6.8 - 1.9, 2.8], [s * 6.8 + 1.9, 2.8], [s * 6.8 + 2.2, 7]], 1.6, '#9a939e', 0.6); if (level > 1) ink(g, rect(s * 6.8 - 2.2, 4.4, 4.4, 1.1, 0.2), TRIM[level - 1], 0.3); });
      for (const [x, y] of [[8.6, 7.4], [11.8, 6.8], [10.3, 4.6]]) { cel(g, ellipse(x, y, 1.75), '#4a4e60', 0.7, 0.42); g.fillStyle = '#c4ccd8'; g.fill(ellipse(x - 0.6, y - 0.7, 0.42, 0.3)); }
    },
  ],
  blade: [ // saws let into the wall
    (g, t, level) => both((s) => {
      const [x, y, q] = [s * 9.4, -1.4, 4];
      const n = 9;
      slab(g, Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [[x + Math.cos(a) * q * 0.76, y + Math.sin(a) * q * 0.8], [x + Math.cos(a + 0.2) * q * 0.98, y + Math.sin(a + 0.2) * q * 1.05]]; }).flat(), 1, ['#b4bcc8', '#d2dae4', '#e6eef8'][level - 1], 0.8, 0.42);
    }),
    (g, t, level) => both((s) => ink(g, shape([s * 7.9, -4.6], [s * 9, -4.4], [s * 9.2, 2.6], [s * 8.1, 2.8]), darker(TRIM[level - 1], 0.3), 0.35)), // the slot each one runs in
  ],
  hook: [ // long props, so that a pull on the hook does not topple it
    (g, t, level) => both((s) => stake(g, [s * 12, 0], [s * 7, -6.4], ['#8a6a48', '#7a5030', '#5d6478'][level - 1])),
    (g, t, level) => both((s) => {
      const timber = ['#b08a58', '#a06c40', '#7c8698'][level - 1];
      cel(g, shape([s * 11.6 - 1, 5.6], [s * 7 - 0.9, FOOT - t.h + 4], [s * 7 + 0.9, FOOT - t.h + 4], [s * 11.6 + 1, 5.6]), timber, 0.5, 0.45);
      slab(g, box(s * 11.4 - 1.7, 4.8, 3.4, 1.5), 1, level > 1 ? TRIM[level - 1] : darker(timber, 0.2), 0.3);
      ink(g, ellipse(s * 7.2, FOOT - t.h + 5, 0.6), TRIM[level - 1], 0.3);
    }),
  ],
  beam: [ // claws that rise from the ground and close over the crystal
    () => {},
    (g, t, level) => both((s) => {
      const [horn, tip] = [['#6f6480', '#5d4c88', '#5d4c88'][level - 1], ['#a89cba', '#c8b8f0', GOLD][level - 1]];
      const top = FOOT - t.h - 7;
      const spine = curve([s * 9.2, 5.6], [s * 13.8, -3.4], [s * 8, top], 12);
      const edge = (k) => spine.map(([x, y], i) => [x + k * 2 * (1 - i / 12.6), y]);
      const q = [...edge(-1), ...edge(1).reverse()];
      slab(g, q, 0.9, horn, 0.8, 0.45);
      const all = shape(...q);
      g.save(); g.clip(all); g.fillStyle = tip; g.fill(rect(-16, top - 1, 32, 4.4)); g.restore();
      for (const i of [3, 5, 7]) line(g, [edge(-0.9)[i], [spine[i][0], spine[i][1] + 0.9], edge(0.9)[i]], 0.35, darker(horn, 0.55)); // rings, as on a horn
      drum(g, s * 9.2, 6.8, 2.6, 1.7, darker(horn, 0.2), { stones: 0, deck: horn });
    }),
  ],
};

/** The sign on the front, one for each tower: its own shape, color and picture; the frame shows the level. */
function sign(g, kind, level, t) {
  const y = on(t, 0, 0.5)[1];
  const frame = TRIM[level - 1];
  const plate = (points, color, inner = 0.76) => { slab(g, points, 0.9, frame, 0.5, 0.45); ink(g, shape(...points.map(([x, v]) => [x * inner, v * inner])), color, 0.35); };
  g.save(); g.translate(0, y);
  if (kind === 'bolt') { // a shield with a bolt
    plate([[-3.7, -3.7], [0, -4.3], [3.7, -3.7], [3.6, 0.8], [2, 3.2], [0, 4.6], [-2, 3.2], [-3.6, 0.8]], BLUE);
    line(g, [[0, 2.6], [0, -1]], 1.5); line(g, [[0, 2.6], [0, -1]], 0.8, CREAM);
    ink(g, shape([-1.6, -0.6], [0, -3], [1.6, -0.6]), '#ffffff', 0.35); ink(g, shape([-1.2, 2.9], [-1.2, 1.7], [0, 0.9], [1.2, 1.7], [1.2, 2.9], [0, 2.1]), '#e8472e', 0.3);
  } else if (kind === 'cannon') { // a burning ball
    plate(round(0, 0, 4.1, 4.1, 24), '#e2702a', 0.8);
    ink(g, shape([-1.7, 0.6], [-2.4, -1.6], [-1.1, -1], [-0.4, -3], [0.7, -1.2], [2, -2], [1.7, 0.6]), '#ffd24a', 0.3);
    cel(g, ellipse(0, 0.9, 1.7), '#33323f', 0.6, 0.35);
  } else if (kind === 'blade') { // a saw on dark red
    plate(round(0, 0, 4.4, 4.4, 6), '#8c2f3a', 0.8);
    ink(g, shape(...Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; const q = i % 2 ? 1.75 : 2.7; return [Math.cos(a) * q, Math.sin(a) * q]; })), '#f0f4fa', 0.35); ink(g, ellipse(0, 0, 0.75), '#8c2f3a', 0.3);
  } else if (kind === 'hook') { // a hook on a green board
    plate(box(-3.6, -3.7, 7.2, 7.4), '#2f8f86', 0.8);
    const claw = [[0.5, -1.2], [0.6, 0], ...curve([0.6, 0], [2.4, 1.4], [0.3, 2.3], 6).slice(1), ...curve([0.3, 2.3], [-2.2, 2.7], [-2.1, -0.7], 6).slice(1)];
    ink(g, shape(...barb(claw, 0.75)), CREAM, 0.4);
    for (const [w, c] of [[1.5, INK], [0.75, CREAM]]) { g.lineWidth = w; g.strokeStyle = c; g.stroke(ellipse(0.5, -1.9, 0.8)); }
  } else { // an eye of light
    plate([[0, -5], [3.7, 0], [0, 5], [-3.7, 0]], '#24163a', 0.78);
    glow(g, 0, 0, 3.4, '255,110,215', 0.8);
    ink(g, shape([0, -2.6], [1.7, 0], [0, 2.6], [-1.7, 0]), '#ff7fe0', 0.35); g.fillStyle = '#ffe6fa'; g.fill(shape([0, -2.6], [0, 0.4], [-1.7, 0]));
  }
  g.restore();
}

/** Trodden earth around the foot, and the stones that lie in it. See-through, so it takes on the color of the field. */
function earth(g, t) {
  const n = 26;
  const rag = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; const q = (t.foot + 3.6) * (i % 2 ? 1.04 : 0.93 + ((i * 7) % 5) * 0.012); return [Math.cos(a) * q, FOOT + 1 + Math.sin(a) * q * 0.52]; });
  g.fillStyle = 'rgba(112,80,50,.55)'; g.fill(shape(...rag));
  g.fillStyle = 'rgba(70,46,32,.35)'; g.fill(ellipse(0.8, FOOT + 1, t.foot + 1.9, (t.foot + 1.9) * 0.5));
}
function pebbles(g, t) {
  for (const [a, q, d] of [[0.5, 0.75, 2.6], [1.2, 0.55, 2.1], [1.9, 0.7, 2.4], [2.75, 0.6, 2.8], [1.55, 0.4, 3.1]]) {
    const [x, y] = [Math.cos(a) * (t.foot + d), FOOT + 1.2 + Math.sin(a) * (t.foot + d) * 0.5];
    cel(g, ellipse(x, y, q * 1.3, q), '#a29a92', 0.3, 0.28);
  }
}

/** The crew one by one, for the line-up: each draws himself at the x he is given. */
export const crewLine = (g, level) => [(x) => CREW.bolt(g, x, 0, level, true), (x) => CREW.gunner(g, x, 0, level), (x) => CREW.loader(g, x, 0, level), (x) => CREW.smith(g, x, 0, level), (x) => CREW.winch(g, x, 0, level, 1), (x) => CREW.mage(g, x, 0, level)];
/** The whole tower as proposed; `bare` leaves out the ground it stands on. Next to a neighbor it takes little more room than today's. */
export function newTower(g, kind, level, bare = false) {
  const t = { foot: SIZE[kind][0], top: SIZE[kind][1], h: drumHeight(kind, level) };
  if (!bare) { earth(g, t); shadow(g, 1, FOOT + 1, t.foot + 2.4); pebbles(g, t); }
  SIDES[kind][0](g, t, level);
  BODY[kind][level - 1](g, t);
  const stone = { bolt: [null, '#c9c3b6', '#ece2c8'], blade: [null, '#a4a9b6', null] }[kind]?.[level - 1];
  if (stone) teeth(g, t, stone, level > 2 && GOLD, false);
  deckWide = t.top * 1.02;
  g.save(); g.translate(0, FOOT - t.h); TOP[kind](g, level); g.restore();
  deckWide = 0;
  if (stone) teeth(g, t, stone, level > 2 && GOLD, true);
  SIDES[kind][1](g, t, level);
  sign(g, kind, level, t);
}

// ---------- the soldier of the Barracks ----------

/** How he stands: `step` moves his feet, `arm` is where the sword goes: at rest, drawn back or struck. */
export const STANCES = { rest: { step: 0, arm: 'rest' }, walk: { step: 1, arm: 'rest' }, back: { step: -0.6, arm: 'back' }, blow: { step: 1.2, arm: 'blow' } };
/** The basic soldier, as tall as today's, his feet on 0,0, looking right. Levels 1 to 3 of the Barracks give him better gear. */
export function newSoldier(g, level, { step, arm } = STANCES.rest) {
  const coat = ['#6f8fc0', '#3f74d6', '#2f5fc8'][level - 1];
  const steel = ['#9aa1b0', '#c4ccd8', '#e3e9f2'][level - 1];
  const skin = '#ffd0a0';
  const lean = arm === 'blow' ? 0.9 : arm === 'back' ? -0.4 : 0;
  shadow(g, 0.4, 0.1, 4.6, 1.3);
  if (level > 2) cel(g, shape([-1.4 + lean, -6.6], [-4.4 + lean, -4, -4.9, -0.9], [-3.4, -1.3], [-2.6, -0.6], [-1, -1.4], [0.6, -5]), '#2347a0', 0.6, 0.45); // a short cloak
  for (const s of [1, -1]) cel(g, shape([s * 1.5 - 1.1, -2.8], [s * 1.5 + 1.1, -2.8], [s * 1.5 + 1.1 + s * step * 0.7, -1.1], [s * 1.5 + 2 + s * step * 0.7, -0.1], [s * 1.5 - 1.2 + s * step * 0.7, 0]), ['#5a4034', '#4a4654', '#8d95a6'][level - 1], 0.4, 0.45);
  g.save(); g.translate(lean, 0);
  cel(g, shape([-2.5, -6.7], [2.3, -6.8], [2.9, -4], [2.8, -1.7], [0, -1.2, -2.9, -1.7], [-3, -4]), coat, 0.8, 0.5); // broad, and as low as he is wide
  if (level > 1) { cel(g, shape([-2.4, -6.8], [2.2, -6.9], [2.5, -4.4], [0, -3.6, -2.7, -4.3]), steel, 0.7, 0.4); if (level > 2) line(g, [[-2.6, -4.4], [0, -3.8], [2.5, -4.5]], 0.6, GOLD); }
  ink(g, shape([-2.95, -3.4], [2.85, -3.5], [2.85, -2.5], [-2.95, -2.4]), '#5a3520', 0.35); ink(g, rect(-0.7, -3.7, 1.5, 1.5, 0.2), level > 2 ? GOLD : steel, 0.3);
  // his head: a face that can be seen, under a cap, a helmet, a helmet with a plume
  if (level > 2) cel(g, shape([-0.2, -11.4], [-2.4, -13.9, -5.2, -11.9], [-4.2, -11.6], [-4.8, -9.9], [-2.9, -10.4, -1.4, -9.6]), BLUE, 0.6, 0.45);
  ink(g, shape([-1.6, -6.3], [-1.8, -9.6], [2.2, -9.7], [2.4, -8.6], [3.2, -7.9], [2.4, -7.5], [2.2, -6.4], [0.8, -5.7]), skin, 0.48);
  ink(g, shape([-1.8, -8], [-0.4, -7.6], [0.6, -6.9], [2.3, -6.9], [2.1, -6.2], [0.8, -5.6], [-1.5, -6.2]), '#8a5230', 0.35); // a short beard
  ink(g, ellipse(1.3, -8.3, 0.42, 0.55), INK, 0);
  if (level === 1) cel(g, shape([-2.2, -8], [-2.2, -11, 0.2, -11.2], [2.6, -11, 2.7, -9], [0.4, -9.4], [-1, -7.7]), BLUE, 0.6, 0.45); // a padded cap in the town's blue
  else {
    cel(g, shape([-2.3, -7.2], [-2.4, -11.4, 0.2, -11.7], [2.8, -11.4, 2.8, -9.1], [0.2, -9.5], [-0.7, -8.9], [-0.8, -6.9]), steel, 0.7, 0.48);
    ink(g, shape([-2.3, -9.6], [2.8, -10], [2.8, -9.1], [0.2, -9.4], [-2.3, -8.7]), level > 2 ? GOLD : '#8d95a6', 0.3);
    ink(g, shape([1.9, -9.4], [2.6, -9.4], [2.7, -7.7], [2.2, -7.7]), level > 2 ? GOLD : steel, 0.28); // the bar over his nose
  }
  const shieldAt = arm === 'blow' ? [1.4, -3.3] : [3.9, -3.7];
  const shield = () => {
    g.save(); g.translate(...shieldAt);
    if (level === 1) { slab(g, round(0, 0, 2.5, 2.8, 20), 0.8, '#a8743c', 0.5, 0.45); ink(g, ellipse(0, 0, 1.75, 2), BLUE, 0.3); line(g, [[-0.9, -1.7], [-0.9, 1.7]], 0.25, '#2347a0'); line(g, [[0.9, -1.7], [0.9, 1.7]], 0.25, '#2347a0'); cel(g, ellipse(0, 0, 0.95), steel, 0.4, 0.35); }
    else {
      const q = [[-2.5, -3], [0, -3.5], [2.5, -3], [2.4, 0.6], [1.4, 2.4], [0, 3.6], [-1.4, 2.4], [-2.4, 0.6]];
      slab(g, q, 0.8, level > 2 ? GOLD : steel, 0.5, 0.45); ink(g, shape(...q.map(([x, y]) => [x * 0.74, y * 0.76])), BLUE, 0.3);
      ink(g, shape([-1.05, 1.1], [-0.8, -0.5], [-1.15, -0.6], [-1.15, -1.7], [-0.6, -1.7], [-0.6, -1.2], [-0.25, -1.2], [-0.25, -1.7], [0.25, -1.7], [0.25, -1.2], [0.6, -1.2], [0.6, -1.7], [1.15, -1.7], [1.15, -0.6], [0.8, -0.5], [1.05, 1.1]), '#ffffff', 0); // the town's tower
    }
    g.restore();
  };
  const sword = ([x, y], angle) => {
    g.save(); g.translate(x, y); g.rotate(angle);
    const [long, w] = [4.9 + level * 0.45, 0.76 + level * 0.1];
    ink(g, shape([0.6, -w], [long, -w], [long + 1.5, 0], [long, w], [0.6, w]), steel, 0.45); g.fillStyle = darker(steel, 0.35); g.fill(shape([0.7, 0.05], [long + 1.3, 0.05], [long, w - 0.1], [0.7, w - 0.1]));
    ink(g, rect(-1.4, -0.4, 2, 0.8, 0.2), '#5a3520', 0.3); ink(g, rect(0.2, -1.6, 0.9, 3.2, 0.3), level > 2 ? GOLD : '#8d95a6', 0.35);
    g.restore();
  };
  const [hand, angle] = { rest: [[-3.7, -4.2], -1.85], back: [[-3.2, -8], -2.6], blow: [[3.7, -5.5], 0.05] }[arm];
  const elbow = arm === 'rest' ? [-3.7, -5.4] : arm === 'back' ? [-4, -6.6] : [0.8, -4.6];
  const reach = () => { sword(hand, angle); limb(g, [[-2.1, -5.9], elbow, hand], coat, 1.7); fist(g, hand, skin); if (level > 1) cel(g, ellipse(-2.2, -6, 1.35, 1.15), steel, 0.5, 0.42); };
  if (arm === 'blow') { shield(); reach(); } else { reach(); shield(); }
  g.restore();
}
