// PROTOTYPE - NOT FOR PRODUCTION
// Question: do Bolt, Cannon, Hook, Blade thrower and Soul beam read apart on a phone with upright weapons, own materials and a crew?
// Date: 2026-12-28
// Same units and brushes as js/works.js: the ground under the tower's middle is 0,0 and things stand up towards -y. Weapons face right.
import { INK, FLAT, darker, lighter, ellipse, shape, rect, ink, cel, line, glow, shadow, drum, block, door, hole, crystal, rock } from '../../js/paint.js';
import { deckHeight, saw } from '../../js/works.js';

const [WOOD, DARKWOOD, IRON, GOLD, CREAM, SKIN, BLUE] = ['#a86f3c', '#7a4a2a', '#7d8496', '#ffc233', '#f3e6c8', '#ffd0a0', '#4b8cf2'];
const FOOT = 2.6;
const SIZE = { bolt: [9.6, 8.4], cannon: [10.4, 8.6], hook: [9.8, 8.6], blade: [9.8, 8.8], beam: [9.4, 7.8] };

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
    if (!m) ink(g, shape(on(t, -0.4, 0.16), on(t, -0.12, 0.84), on(t, 0.04, 0.84), on(t, -0.24, 0.16)), lighter(color, 0.45), 0);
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
    (g, t) => { boards(g, t, '#c08a50', 8); for (const v of [0.16, 0.72]) hoop(g, t, v, 1.5, '#e0cfa0'); deckOf(g, t, '#d8a868', '#8a5a34'); door(g, 0, FOOT + 4.4, 4.6, 7.6, '#6a4028', '#e0b070'); },
    (g, t) => { plain(g, t, '#b9b3a6', 12); deckOf(g, t, '#dcd6c8', '#8a5a34'); door(g, 0, FOOT + 4.4, 4.6, 7.6); for (const s of [-1, 1]) hole(g, s * 5.8, FOOT - 1.8, 1.4, 3.4, '#3a2228'); },
    (g, t) => { plain(g, t, '#ddd2b8', 12); hoop(g, t, 0.06, 1.5, GOLD); hoop(g, t, 0.84, 1.9, GOLD); deckOf(g, t, '#ffe08a', '#8a5a34'); door(g, 0, FOOT + 4.4, 4.6, 7.6, BLUE, GOLD); for (const s of [-1, 1]) hole(g, s * 5.8, FOOT - 1.8, 1.4, 3.4, '#3a2228'); },
  ],
  cannon: [
    (g, t) => { deckOf(g, t, '#c98f55', '#6a4430'); trunks(g, t, '#9a6034', 8); hoop(g, t, 0.36, 1.5, '#d8c08a'); },
    (g, t) => { boards(g, t, '#96582f', 7); for (const v of [0.1, 0.66]) hoop(g, t, v, 2, '#767c8c', '#d8dce6'); deckOf(g, t, '#9aa0ae', '#6a4430'); },
    (g, t) => { plain(g, t, '#6d6372', 11); hoop(g, t, 0.06, 1.7, '#e0a040', '#fff0b0'); hoop(g, t, 0.74, 2.2, '#e0a040', '#fff0b0'); deckOf(g, t, '#f0bc5a', '#5a4038'); },
  ],
  hook: [
    (g, t) => { boards(g, t, '#8a6a48', 6); brace(g, t, '#a98254'); deckOf(g, t, '#b08a5c', '#6f4c30'); },
    (g, t) => { boards(g, t, '#8a5c3a', 6); brace(g, t, '#8d95a6', '#e2e6ee'); hoop(g, t, 0.8, 1.7, '#8d95a6', '#e2e6ee'); deckOf(g, t, '#a9b0c0', '#6f4c30'); },
    (g, t) => { plain(g, t, '#8fa0a0', 10); brace(g, t, '#4d5464', GOLD); hoop(g, t, 0.8, 1.9, '#4d5464', GOLD); hoop(g, t, 0.02, 1.4, '#4d5464'); deckOf(g, t, '#c3d0ce', '#6f4c30'); },
  ],
  blade: [
    (g, t) => { layers(g, t, '#a87848', 4); deckOf(g, t, '#c99a62', '#7a5236'); },
    (g, t) => { plain(g, t, '#8d92a0', 13); hoop(g, t, 0.86, 1.3, '#a9aebc'); deckOf(g, t, '#b9bfcc', '#7a5236'); },
    (g, t) => { plates(g, t, '#a3b4cc', GOLD); hoop(g, t, 0.88, 1.5, GOLD); deckOf(g, t, '#dfe8f4', '#5d6478'); },
  ],
  beam: [
    (g, t) => { plain(g, t, '#4c4456'); const c = '#5a5066'; for (const [x, y, r] of [[-8.6, 4, 3.4], [8.4, 4.4, 3.2]]) rock(g, x, y, r, c); for (const [u, v, r] of [[-0.5, 0.5, 3], [0.42, 0.62, 3.2], [-0.05, 0.2, 3.4]]) { const [x, y] = on(t, u, v); cel(g, shape([x - r, y], [x - r * 0.5, y - r * 0.9], [x + r * 0.6, y - r * 0.8], [x + r, y + r * 0.1], [x + r * 0.2, y + r * 0.7]), c, 0.8, 0.3); } deckOf(g, t, '#6d6280', '#332a40'); },
    (g, t) => { plain(g, t, '#3d3358'); for (const [a, b, c] of [[-0.9, -0.45, '#6a5a94'], [-0.45, 0.05, '#4c4070'], [0.05, 0.5, '#3d3358'], [0.5, 0.92, '#2c2442']]) ink(g, shape(on(t, a, 0.06), on(t, a * 0.95, 0.96), on(t, b * 0.95, 0.96), on(t, b, 0.06)), c, 0.3); shine(g, t); window_(g, '#6d5c98'); deckOf(g, t, '#8a78b8', '#2a2040'); },
    (g, t) => { plain(g, t, '#3d3358'); for (const [a, b, c] of [[-0.9, -0.45, '#6a5a94'], [-0.45, 0.05, '#4c4070'], [0.05, 0.5, '#3d3358'], [0.5, 0.92, '#2c2442']]) ink(g, shape(on(t, a, 0.06), on(t, a * 0.95, 0.96), on(t, b * 0.95, 0.96), on(t, b, 0.06)), c, 0.3); shine(g, t); hoop(g, t, 0.05, 1.5, GOLD); hoop(g, t, 0.85, 1.7, GOLD); window_(g, GOLD); deckOf(g, t, '#ffe08a', '#2a2040'); },
  ],
};
const shine = (g, t) => ink(g, shape(on(t, -0.78, 0.2), on(t, -0.74, 0.9), on(t, -0.6, 0.9), on(t, -0.66, 0.2)), '#b9a8e8', 0);
function window_(g, frame) { // tall and pointed, lit from inside
  for (const [k, c] of [[1.55, frame], [1, '#ff7fe0'], [0.42, '#fff0fb']]) ink(g, shape([-1.8 * k, FOOT + 3 + k * 0.4], [-1.8 * k, FOOT - 2.4], [0, FOOT - 3.6 - 1.8 * k], [1.8 * k, FOOT - 2.4], [1.8 * k, FOOT + 3 + k * 0.4]), c, 0.35);
}
function brace(g, t, color, stud) { // crossed beams on the front
  for (const s of [-1, 1]) {
    const [[x0, y0], [x1, y1]] = [on(t, s * 0.74, 0.04), on(t, -s * 0.74, 0.92)];
    cel(g, shape([x0 - 1.2, y0], [x1 - 1.2, y1], [x1 + 1.2, y1], [x0 + 1.2, y0]), color, 0.5, 0.45);
  }
  if (stud) { const [x, y] = on(t, 0, 0.46); ink(g, ellipse(x, y, 1.7), stud, 0.45); }
}

// ---------- crew ----------

const limb = (g, points, color, w = 1.5) => { line(g, points, w + 0.8); line(g, points, w, color); };
const fist = (g, [x, y], color = SKIN) => ink(g, shape([x - 0.8, y - 0.6], [x + 0.6, y - 0.8], [x + 0.9, y + 0.4], [x - 0.4, y + 0.8]), color, 0.32);
const MAN = 1; // everybody on a tower is drawn at this one size: about 11.5 units from foot to crown, like the soldiers on the ground
const LEGS = 1.3; // how much longer the legs are than the coat leaves free
/** Somebody with his feet on x, y, looking right. `back` and `front` are arms: shoulder, elbow, hand. `face` holds what sits on the head, `behind` what he has on his back. */
function man(g, x, y, { w = 2.1, coat, pants = '#4a3d3a', skin = SKIN, sleeve = coat, back, front, hold, wear, face, behind, head = true, skirt = 0 }) {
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
        ink(h, shape([-1.6, -8.8], [-4.2, -8.2], [-3.6, -7.2], [-4.4, -6.2], [-1.6, -7.8]), scarf, 0.35);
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
  mage(g, x, y, level) { // a robe to the floor and a tall bent hood with two lit eyes in it
    const robe = ['#5d5470', '#6a4aa0', '#7a3fc0'][level - 1];
    man(g, x, y, {
      w: 1.9, coat: robe, skirt: 0.9, head: false, sleeve: robe, skin: '#ffc8f0', back: [[1, -5.6], [3.6, -6.6], [5.4, -8.6]], front: [[-1, -5.6], [1.8, -5], [4.8, -5.6]],
      wear(h) {
        if (level > 1) ink(h, shape([-0.6, -6], [0.9, -6], [1.5, -0.6], [-0.9, -0.5]), level > 2 ? GOLD : '#d98af0', 0.3);
      },
      face(h) {
        cel(h, shape([-2.5, -5.4], [-2.8, -9, -1.4, -10.6], [-2.2, -12, -3.6, -12.4], [-1, -13.8, 1.2, -11], [2.8, -9.6, 2.4, -5.8], [0.4, -4.8]), robe, 0.7, 0.45);
        ink(h, shape([-0.4, -6.2], [-0.8, -9.2, 0.8, -9.8], [2.4, -8.8, 1.9, -6.2]), '#1e1428', 0.3);
        for (const ex of [0.5, 1.55]) ink(h, ellipse(ex, -7.9, 0.34, 0.5), '#ff9ae8', 0);
        if (level > 2) ink(h, ellipse(-0.2, -5.2, 0.8), GOLD, 0.25);
      },
    });
  },
};

// ---------- weapons with their crew, standing on the deck ----------

const TOP = {
  bolt(g, level) { // a crossbow as tall as a man and a half, aimed over the parapet
    const metal = ['#8d6a4a', '#aeb6c6', GOLD][level - 1];
    CREW.bolt(g, -7, 1.4, level, false);
    CREW.bolt(g, -1.6, 1, level, true);
    cel(g, shape([-0.8, 2.6], [0.6, -4], [3.4, -4], [5, 2.6], [3.4, 2.6], [2, -1.6], [0.8, 2.6]), DARKWOOD, 0.5);
    cel(g, shape([-7.4, -4.6], [8, -6.3], [8, -3.7], [-7.6, -2]), WOOD, 0.7, 0.5);
    const span = 7.6 + level * 0.9;
    const p = new Path2D(`M2.6 ${-5 - span}Q9.6 ${-5 - span * 0.6} 7.8 -5Q9.6 ${-5 + span * 0.55} 3 ${-5 + span * 0.86}`);
    line(g, [[2.6, -5 - span], [-3, -4.4], [3, -5 + span * 0.86]], 0.9); line(g, [[2.6, -5 - span], [-3, -4.4], [3, -5 + span * 0.86]], 0.4, '#fff6e0');
    g.lineCap = 'round';
    for (const [w, c] of [[3.4 + level * 0.3, INK], [2.1 + level * 0.3, metal]]) { g.lineWidth = w; g.strokeStyle = c; g.stroke(p); }
    g.lineCap = 'butt';
    for (let i = 0; i < level; i++) { const y = -5 + (i - (level - 1) / 2) * 1.9; line(g, [[-2.6, y + 0.6], [8, y - 0.4]], 1.2); line(g, [[-2.6, y + 0.6], [8, y - 0.4]], 0.6, CREAM); ink(g, shape([7.4, y - 1.6], [10.8, y - 0.6], [7.6, y + 0.9]), '#f2f0ea', 0.45); }
  },
  cannon(g, level) { // one fat barrel, its mouth in the air
    const [steel, trim] = [['#6d7486', '#8a7468', '#545a6e'][level - 1], ['#b9ab98', '#c4ccd8', '#ffc233'][level - 1]];
    CREW.loader(g, -1.2, -1.6, level);
    cel(g, shape([-4.4, 2.8], [-3.6, -2.6], [5, -3.4], [7.8, 2.8]), DARKWOOD, 0.7);
    g.save(); g.translate(0.6, -3.4); g.rotate(-0.6);
    const [r, long] = [3.3 + level * 0.2, 8.6 + level * 0.5];
    cel(g, shape([-4, -r * 1.05], [long, -r * 0.8], [long, r * 0.8], [-4, r * 1.05], [-6.6, 0, -4, -r * 1.05]), steel, 1.4, 0.55);
    g.fillStyle = lighter(steel, 0.65); g.fill(rect(-3, -r * 0.66, long, r * 0.24, 0.3));
    for (const x of [-2.6, 2.4]) cel(g, rect(x, -r * 1.1, 1.8, r * 2.2, 0.4), trim, 0.5, 0.4);
    cel(g, rect(long - 1.6, -r * 1.12, 2.4, r * 2.24, 0.6), trim, 0.6, 0.5);
    ink(g, ellipse(long + 0.9, 0, 1.1, r * 0.78), '#1e1418', 0.35);
    g.restore();
    const wheel = (x, y, q) => { cel(g, ellipse(x, y, q), '#8a5630', 0.8, 0.55); ink(g, ellipse(x, y, q * 0.68), '#4a2c20', 0.25); for (let i = 0; i < 3; i++) { const a = i * 1.05 + 0.3; line(g, [[x - Math.cos(a) * q * 0.7, y - Math.sin(a) * q * 0.7], [x + Math.cos(a) * q * 0.7, y + Math.sin(a) * q * 0.7]], 0.9, '#b87a44'); } ink(g, ellipse(x, y, q * 0.26), trim, 0.35); };
    wheel(1.4, 0, 3.7);
    CREW.gunner(g, -7.4, 2, level);
    line(g, [[-6.4, -0.6], [-2.8, -4.6]], 1.4); line(g, [[-6.4, -0.6], [-2.8, -4.6]], 0.7, '#c08a50'); // the match, at the touch-hole
    glow(g, -2.4, -5.6, 3, '255,150,40', 0.9); ink(g, shape([-3.4, -4.6], [-3.6, -6.4, -2.4, -7.8], [-1.4, -6, -1.9, -4.5]), '#ff9a2a', 0.4, '#8a2410');
  },
  hook(g, level) { // a gallows that hangs its hook out over the road
    const [timber, metal] = [['#a87444', '#96603a', '#6f7686'][level - 1], ['#8b92a2', '#c4ccd8', GOLD][level - 1]];
    const high = -16.6 - level * 0.9;
    cel(g, shape([-2.6, 1], [-2.2, high], [0.9, high], [1.3, 1]), timber, 0.7, 0.5);
    cel(g, shape([0, high + 8.6], [7.4, high + 1.6], [8.4, high + 3], [0.4, high + 10.8]), darker(timber, 0.12), 0.4, 0.45);
    cel(g, shape([-5.8, high - 1.5], [9.8, high - 1.9], [9.8, high + 1.1], [-5.8, high + 1.3]), timber, 0.7, 0.5);
    if (level > 1) for (const x of [-4.8, 6]) cel(g, rect(x, high - 2.2, 1.7, 3.8, 0.3), metal, 0.3, 0.35);
    line(g, [[-0.6, -3], [-4.6, high + 1.6]], 1.2); line(g, [[-0.6, -3], [-4.6, high + 1.6]], 0.5, '#d8c8a0');
    CREW.winch(g, -7.6, 2, level, 1);
    CREW.winch(g, 3, 2.4, level, -1);
    for (const s of [-1, 1]) cel(g, shape([-2.3 + s * 2.8 - 0.7, 3], [-2.3 + s * 2.8 - 0.5, -3.4], [-2.3 + s * 2.8 + 0.5, -3.4], [-2.3 + s * 2.8 + 0.7, 3]), DARKWOOD, 0.3, 0.4);
    cel(g, rect(-4.9, -3.6, 5.2, 4, 1.4), WOOD, 0.8, 0.45);
    for (const x of [-3.8, -2.5, -1.2]) line(g, [[x, -3.2], [x + 0.6, 0]], 0.7, '#e8d8b0');
    const end = high + 4.2;
    for (let y = high + 1.4, i = 0; y < end; y += 1.7, i++) { const p = i % 2 ? rect(8 - 0.4, y, 0.8, 2, 0.4) : ellipse(8, y + 1, 0.85, 1.15); for (const [w, c] of [[1.3, INK], [0.6, '#dfe5ee']]) { g.lineWidth = w; g.strokeStyle = c; g.stroke(p); } }
    const q = 1 + level * 0.1; // the hook
    cel(g, shape([7.1, end], [8.9, end], [9, end + 3 * q], [11, end + 5 * q, 8.6, end + 7 * q], [5, end + 8.4 * q, 4, end + 3 * q], [5.8, end + 4.6 * q], [6.2, end + 6.2 * q, 7.4, end + 5.4 * q], [8, end + 4.4 * q, 7.1, end + 3 * q]), metal, 0.6, 0.6);
  },
  blade(g, level) { // one great toothed blade on edge, held by two leaning posts
    const [r, x, y] = [6.5 + level * 0.35, 3.2, -8.2 - level * 0.3];
    const timber = ['#8a5a34', '#6f4a34', '#5d6478'][level - 1];
    CREW.smith(g, -6.6, 1.8, level);
    cel(g, shape([x + 5.4, 0.4], [x + 0.6, y - 1.4], [x + 2.4, y - 1.8], [x + 7.6, 0.4]), darker(timber, 0.2), 0.4, 0.45);
    saw(g, x, y, r, 8 + level, ['#c2c8d2', '#dfe5ee', '#f0f6ff'][level - 1], INK);
    for (const [q, c] of [[r * 0.5, darker('#c2c8d2', 0.18)], [r * 0.38, ['#c2c8d2', '#dfe5ee', '#f0f6ff'][level - 1]]]) ink(g, ellipse(x, y, q), c, 0.22);
    cel(g, shape([x - 6.2, 2.8], [x - 0.9, y - 1], [x + 1, y - 0.6], [x - 3.8, 2.8]), timber, 0.5, 0.5);
    cel(g, shape([x + 3.6, 3], [x - 0.8, y - 0.6], [x + 1, y - 1.2], [x + 6, 3]), timber, 0.5, 0.5);
    cel(g, ellipse(x, y, 1.5), ['#8a5a34', '#e0893a', GOLD][level - 1], 0.4, 0.45);
  },
  beam(g, level) { // a crystal that floats between two horns
    const [horn, tip] = [['#7a6e8c', '#5d4c88', '#5d4c88'][level - 1], ['#a89cba', '#c8b8f0', GOLD][level - 1]];
    const h = 11 + level * 1.1;
    const claw = (s, x, front) => {
      const q = shape([x - 2, 1.6 + front], [x + s * 5.2, -5, x - s * 0.4, -h - 5], [x + s * 1.4, -5.6, x + 1.8, 1.6 + front]);
      cel(g, q, horn, 0.8, 0.5);
      g.save(); g.clip(q); g.fillStyle = tip; g.fill(rect(x - 6, -h - 6, 12, 5.4)); g.restore();
    };
    CREW.mage(g, -7, 1.8, level);
    claw(1, 7, -1);
    glow(g, 3, -8.6, 9, '255,95,208', 0.75);
    crystal(g, 2.4, -2 - level * 0.2, 5.4 + level * 0.6, h + 1, '#f25cc4', 0.16);
    claw(-1, 0.6, 1.4);
    for (const [x, y, k] of [[8.8, -14, 0.8], [-1.6, -15.4, 0.7]].slice(0, level - 1)) ink(g, shape([x - k, y], [x, y - k * 1.7], [x + k, y], [x, y + k * 1.7]), '#ffc0f0', 0.35);
  },
};

/** The crew one by one, for the line-up: each draws himself at the x he is given. */
export const crewLine = (g, level) => [(x) => CREW.bolt(g, x, 0, level, true), (x) => CREW.gunner(g, x, 0, level), (x) => CREW.loader(g, x, 0, level), (x) => CREW.smith(g, x, 0, level), (x) => CREW.winch(g, x, 0, level, 1), (x) => CREW.mage(g, x, 0, level)];
/** The whole tower as proposed. Everything stays about within the foot of the drum, so neighbors keep their room. */
export function newTower(g, kind, level) {
  const t = { foot: SIZE[kind][0], top: SIZE[kind][1], h: deckHeight(kind, level) + FOOT };
  shadow(g, 1.6, FOOT + 1, t.foot + 4.4);
  BODY[kind][level - 1](g, t);
  const stone = { bolt: [null, '#c9c3b6', '#ece2c8'], blade: [null, '#a4a9b6', null] }[kind]?.[level - 1];
  if (stone) teeth(g, t, stone, level > 2 && GOLD, false);
  g.save(); g.translate(0, FOOT - t.h); TOP[kind](g, level); g.restore();
  if (stone) teeth(g, t, stone, level > 2 && GOLD, true);
}
