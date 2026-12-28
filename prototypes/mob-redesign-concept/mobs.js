// PROTOTYPE - NOT FOR PRODUCTION
// The ordinary devils of the horde, in the paint of the bosses. Game units, feet on 0,0, looking right, heads towards -y.
// A pose: `step` -1..1 and `lift` 0..1 while walking, `state` 'rest', 'back', 'blow', 'hurt', 'dead' or, only for the Salamander, 'swim'.
// Few big shapes each, or a crowd of them turns into noise; none wears a color of the kingdom (blue, teal, violet, green, white).
import { part, oval, limb, limbOf, bent, curve, soft, rivet, BRASS } from '../../js/craft.js';
import { INK, darker, lighter, ellipse, shape, ink, line, glow } from '../../js/paint.js';

// Less shade than on the bosses: the ground of hell is dark, and they are small.
const N = { w: 0.42, edge: 0.34, dark: 0.24, light: 0.36 }; // the outline of small ones
const T = { w: 0.3, edge: 0.22, dark: 0.2, light: 0.4 }; // what is fastened to them
const B = { w: 0.55, edge: 0.46, dark: 0.28, light: 0.36 }; // big ones
const BONE = '#fdeec6';
/** A solid part, and what is painted on it without running over its edge. */
function solid(g, pts, color, inside, o = N) {
  const path = part(g, pts, color, o);
  if (inside) { g.save(); g.clip(path); inside(g); g.restore(); g.save(); g.lineWidth = o.w; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke(path); g.restore(); }
  return path;
}
const turn = (g, a, x, y, draw) => { g.save(); g.translate(x, y); g.rotate(a); g.translate(-x, -y); draw(g); g.restore(); };
const moved = (g, x, y, draw) => { g.save(); g.translate(x, y); draw(g); g.restore(); };
const leg = (g, pts, a, b, color, o) => limb(g, pts, (q) => a + (b - a) * q, color, { ...N, grain: Math.min(0.3, b * 0.25), ...o });
const horn = (g, from, mid, to, w, color, rings = 3, o = T) => {
  const pts = curve(from, mid, to, 9);
  solid(g, limbOf(pts, (q) => w * (1 - q * 0.96)), color, (h) => { for (let i = 1; i <= rings; i++) { const [x, y] = pts[i]; line(h, [[x - w, y + w * 0.35], [x, y - w * 0.1], [x + w, y + w * 0.35]], 0.18, darker(color, 0.42)); } }, o);
};
const fang = (g, x, y, w, h, color = BONE, lean = 0) => part(g, [[x - w, y], [x - w * 0.8 + lean * 0.4, y - h * 0.7, x + lean, y - h], [x + w * 0.9 + lean * 0.3, y - h * 0.5, x + w, y]], color, { w: 0.24, edge: 0.14, shine: 0.8 });
const tooth = (g, x, y, w, h) => turn(g, Math.PI, x, y, (q) => fang(q, x, y, w, h));
const crack = (g, pts, w = 0.4) => { line(g, pts, w * 1.9, '#a8321c'); line(g, pts, w, '#ff8a2a'); line(g, pts, w * 0.4, '#ffe08a'); };
/** A glowing eye under an angry brow. */
const eye = (g, x, y, r, { brow = 0.45, color = '#ffd23f' } = {}) => { ink(g, ellipse(x, y, r, r * 0.86), color, 0.2); g.fillStyle = INK; g.fill(ellipse(x + r * 0.3, y + r * 0.1, r * 0.3, r * 0.52)); if (brow) line(g, [[x - r * 1.3, y - r * 1.3], [x + r * 1.2, y - r * (1.3 - brow * 1.6)]], r * 0.6); };
const cross = (g, x, y, r) => { line(g, [[x - r, y - r], [x + r, y + r]], 0.36); line(g, [[x + r, y - r], [x - r, y + r]], 0.36); };
const flame = (g, x, y, w, h, lean = 0, tones = ['#e0502a', '#ff9a34', '#ffe08a']) => { [1, 0.66, 0.34].forEach((k, i) => { const p = shape([x - w * k, y], [x - w * k * 1.1 + lean * 0.3 * k, y - h * 0.5 * k, x + lean * k, y - h * k], [x + w * k * 1.1 + lean * 0.4 * k, y - h * 0.4 * k, x + w * k, y], [x, y + w * 0.5 * k, x - w * k, y]); if (i) { g.fillStyle = tones[i]; g.fill(p); } else ink(g, p, tones[0], 0.32); }); };
const held = (g, [x, y], a, draw) => { g.save(); g.translate(x, y); g.rotate(a); draw(g); g.restore(); };
const stick = (g, a, b, w, color = '#7a4f30') => { line(g, [a, b], w + 0.7); line(g, [a, b], w, color); line(g, [[a[0], a[1] - w * 0.2], [b[0], b[1] - w * 0.2]], w * 0.3, lighter(color, 0.4)); };
/** The box around a body, for a limb that shares its light. */
const boxOf = (pts) => { const xs = pts.flatMap((p) => p.filter((_, i) => i % 2 === 0)); const ys = pts.flatMap((p) => p.filter((_, i) => i % 2)); const [x, y] = [Math.min(...xs), Math.min(...ys)]; return [x, y, Math.max(...xs) - x, Math.max(...ys) - y]; };
const paws = (g, x, y, r, color) => part(g, oval(x, y, r, r * 0.9, 12), color, T); // a hand round something
const states = (state) => [state === 'back', state === 'blow'];

// ---------- Devil: little, red, all horns and grin ----------

const RED = '#f0402e';
const fork = (g) => { stick(g, [-3.2, 0], [4, 0], 0.5, '#8a5a3c'); solid(g, [[3.4, -0.5], [3.3, -2.3, 5, -2.2], [7, -1.9], [5, -1.2], [4.6, -0.5], [7.6, 0], [4.6, 0.5], [5, 1.2], [7, 1.9], [5, 2.2], [3.3, 2.3, 3.4, 0.5]], '#ffd070', null, T); };
const hoof = (g, x, color, k = 1) => solid(g, [[x - 0.9 * k, 0], [x - 0.8 * k, -1.2 * k], [x + 0.6 * k, -1.2 * k], [x + 1.3 * k, 0]], color, null, T);
function imp(g, { step = 0, lift = 0, state = 'rest' }) {
  if (state === 'dead') { // on his back, horns in the dirt
    moved(g, -1.6, -0.5, (h) => held(h, [1, 0], 0.06, fork));
    leg(g, curve([-3, -1.2], [-5.4, -3.4], [-6.4, -0.8], 6), 0.55, 0.3, darker(RED, 0.2));
    for (const [x, d] of [[-1.8, -1.2], [-0.4, 0.2]]) { leg(g, bent([x, -1.8], [x + d - 0.8, -3.6], [x + d - 2, -3.4]), 0.9, 0.6, d < 0 ? RED : darker(RED, 0.25)); turn(g, -1.9, x + d - 2, -3.4, (h) => moved(h, x + d - 2, -2.9, (q) => hoof(q, 0, '#4a2a2a'))); }
    solid(g, [[-3, -0.6], [-3.2, -3.2, -0.6, -3.3], [2, -3.2, 2.2, -0.4], [0, 0.2, -3, -0.6]], RED); solid(g, [[-3.1, -0.7], [-3, -2.6, -1.8, -3.2], [-0.6, -2.6], [-1.4, -1.8], [-0.4, -0.9], [-1.4, 0]], '#6b4530', null, T);
    horn(g, [3.6, -2.8], [3.2, -4.6], [5, -5.4], 0.7, BONE);
    solid(g, [[1.2, -0.6], [1, -3.6, 3.6, -3.7], [6.2, -3.4, 6, -1], [4.4, 0.3, 1.2, -0.6]], lighter(RED, 0.06)); cross(g, 3.2, -2.1, 0.5); cross(g, 4.9, -2, 0.42);
    horn(g, [5.4, -2.6], [7.4, -3.2], [7.8, -0.9], 0.7, BONE);
    leg(g, bent([-0.2, -2], [0.6, -0.8], [2.2, -0.3]), 0.7, 0.5, RED); return;
  }
  const [back, blow] = states(state);
  const [up, s] = [-lift * 3, step * 1.6];
  const [hand, a] = back ? [[-4.6, -5.8], -1.86] : blow ? [[4.5, -4.2], 0.08] : [[2.4, -3.2 + step * 0.2], -0.4];
  leg(g, bent([0.9, -2.8 + up], [2.1 - s * 0.4, -1.9 + up * 0.5], [0.9 - s, -0.9]), 1.05, 0.55, darker(RED, 0.34)); hoof(g, 0.9 - s, '#3a2226');
  turn(g, back ? -0.12 : blow ? 0.14 : 0, 0, -2, (h) => moved(h, 0, up, (b) => { leg(b, curve([-1.4, -2.8], [-5.2, -1.6], [-4.3, -5.4 + step * 0.4], 8), 0.6, 0.3, darker(RED, 0.16)); solid(b, [[-5.3, -5.2 + step * 0.4], [-4.5, -7.4 + step * 0.4], [-3.2, -5.4 + step * 0.4], [-4.3, -5.6 + step * 0.4]], darker(RED, 0.3), null, T); if (back) held(b, hand, a, fork); }));
  leg(g, bent([-0.8, -2.8 + up], [0.3 + s * 0.4, -1.9 + up * 0.5], [-0.9 + s, -0.9]), 1.15, 0.6, RED); hoof(g, -0.9 + s, '#4a2a2a');
  turn(g, back ? -0.12 : blow ? 0.14 : 0, 0, -2, (h) => moved(h, 0, up, (b) => {
    solid(b, [[-2.2, -2.6], [-2.5, -6, 0, -6], [2.4, -5.8, 2.2, -2.8], [1.6, -1.5, 0, -1.5], [-1.8, -1.5, -2.2, -2.6]], RED, (q) => { q.fillStyle = lighter(RED, 0.3); q.fill(ellipse(0.9, -3.4, 1.2, 1.5)); soft(q, 0, -1.4, 2.6, 1.2, 0.4); });
    solid(b, [[-2.2, -2.9], [0, -2, 2.3, -2.9], [2, -1.9], [1, -0.9], [0.2, -1.7], [-1, -0.7], [-2.1, -1.8]], '#6b4530', null, T);
    if (!back && !blow) leg(b, bent([1.6, -4.4], [2.8, -4], [3.6, -4.7]), 0.7, 0.55, darker(RED, 0.3)); // the far hand on the shaft
    // the head: broad, with a long chin
    horn(b, [2.6, -8.6], [4.6, -9.4], [4.5, -11.6], 0.85, darker(BONE, 0.14));
    solid(b, [[-1.6, -7.6], [-4.2, -8.7], [-3.4, -7], [-1.4, -6.2]], darker(RED, 0.16), null, T); // an ear
    solid(b, [[-2, -6.4], [-2.4, -9.5, 0.7, -9.6], [3.7, -9.5, 3.9, -7.3], [4.4, -5.6, 3.1, -4.6], [0.6, -3.9, -2, -6.4]], lighter(RED, 0.05), (q) => soft(q, 1.4, -4.4, 3, 1, 0.35));
    horn(b, [-0.3, -8.8], [-2.8, -9.4], [-1.8, -11.9], 1, BONE);
    eye(b, 1, -7.3, 0.72); eye(b, 3, -7.2, 0.6, { brow: -0.45 });
    ink(b, shape([0.4, -6], [2, -5.6, 3.7, -6.1], [3.2, -4.9, 2, -4.9], [0.9, -4.9, 0.4, -6]), '#4a1418', 0.24); for (const x of [1.2, 2.9]) tooth(b, x, -5.9, 0.28, 0.75);
    if (!back) held(b, hand, a, fork);
    leg(b, back ? bent([-1.2, -4.6], [-3, -4], hand) : blow ? bent([-1, -4.7], [1.6, -3.4], hand) : bent([-1.3, -4.6], [-0.4, -2.4], hand), 0.8, 0.66, RED, { root: 0.5, like: [-2.5, -6, 4.9, 4.5] });
  }));
}

// ---------- Bone devil: the same devil, dug up again ----------

const OLD = '#f4e2b0';
const femur = (g) => { stick(g, [-0.8, 0], [4.2, 0], 0.75, OLD); for (const v of [-0.55, 0.55]) part(g, oval(4.6, v, 0.75, 0.72, 10), OLD, T); };
function risen(g, { step = 0, lift = 0, state = 'rest' }) {
  const skull = (b, dead) => {
    horn(b, [2.6, -8.4], [4.4, -9], [3.9, -9.9], 0.8, darker(OLD, 0.2), 1); // broken off
    solid(b, [[-2, -6.6], [-2.4, -9.5, 0.7, -9.6], [3.7, -9.5, 3.8, -7.2], [3.7, -6], [2.9, -5.9], [2.8, -4.9], [0.3, -4.9], [0, -6], [-1.6, -5.8, -2, -6.6]], lighter(OLD, 0.12), (q) => { soft(q, 0, -5.4, 3, 1.4, 0.3); line(q, [[-0.8, -9.6], [-0.2, -8.6], [-1, -7.9]], 0.24, darker(OLD, 0.55)); });
    horn(b, [-0.3, -8.8], [-2.8, -9.4], [-1.8, -11.9], 1, darker(OLD, 0.12));
    for (const [x, r] of [[0.9, 0.95], [3, 0.76]]) { b.fillStyle = '#2b1a14'; b.fill(ellipse(x, -7.3, r, r * 1.05)); if (!dead) { glow(b, x, -7.2, 1.1, '255,130,40', 0.9); b.fillStyle = '#ffb03a'; b.fill(ellipse(x + 0.1, -7.2, 0.42, 0.42)); } }
    b.fillStyle = INK; b.fill(shape([1.9, -6.4], [2.3, -5.9], [1.6, -5.9])); for (const x of [0.9, 1.6, 2.3]) line(b, [[x, -5.6], [x, -4.9]], 0.24);
  };
  const bone = (h, pts, dark = 0, w = 0.5) => { leg(h, pts, w, w * 0.86, darker(OLD, dark), { edge: 0.2 }); };
  if (state === 'dead') { // a heap
    for (const [a, b, d] of [[[-5, -0.5], [-1.4, -1], 0.2], [[-3.6, -1.6], [0.6, -0.4], 0], [[-1, -2], [3, -1.2], 0.12]]) { bone(g, [a, b], d); for (const p of [a, b]) part(g, oval(...p, 0.7, 0.62, 10), darker(OLD, d), T); }
    moved(g, 2, 5.2, (h) => skull(h, true)); return;
  }
  const [back, blow] = states(state);
  const [up, s] = [-lift * 3, step * 1.6];
  const [hand, a] = back ? [[-3, -7.4], -1.9] : blow ? [[4.2, -4.2], 0.3] : [[2.8, -3], -1.05];
  bone(g, bent([0.8, -2.6 + up], [1.9 - s * 0.4, -1.8 + up * 0.5], [0.9 - s, -0.5]), 0.3); solid(g, [[0.2 - s, 0], [0.4 - s, -0.8], [2 - s, 0]], darker(OLD, 0.3), null, T);
  turn(g, back ? -0.12 : blow ? 0.14 : 0, 0, -2, (h) => moved(h, 0, up, (b) => {
    if (back) held(b, hand, a, femur);
    leg(b, curve([-0.8, -2.6], [-4.6, -1.8], [-4.2, -4.6], 7), 0.42, 0.2, darker(OLD, 0.2));
    if (!back && !blow) bone(b, bent([1.2, -4.8], [2.8, -4.6], [3.4, -3.8]), 0.32, 0.42);
    leg(b, [[-0.2, -2.3], [0, -5.6]], 0.55, 0.5, darker(OLD, 0.25)); // the spine, then ribs over it
    for (const [y, w] of [[-5.1, 1.9], [-4, 1.7], [-3, 1.3]]) solid(b, limbOf(curve([-w, y], [0.2, y + 1.3], [w + 0.2, y - 0.1], 8), (q) => 0.36 - Math.abs(q - 0.5) * 0.2), OLD, null, T);
    solid(b, [[-1.6, -2.6], [0, -2, 1.7, -2.6], [1.3, -1.4], [0.4, -1.8], [-1.1, -1.2]], darker(OLD, 0.08), null, T);
  }));
  bone(g, bent([-0.7, -2 + up], [0.4 + s * 0.4, -1.6 + up * 0.5], [-0.8 + s, -0.5])); solid(g, [[-1.5 + s, 0], [-1.3 + s, -0.9], [0.5 + s, 0]], OLD, null, T);
  turn(g, back ? -0.12 : blow ? 0.14 : 0, 0, -2, (h) => moved(h, 0, up, (b) => { skull(b); if (!back) held(b, hand, a, femur); bone(b, back ? bent([-1.4, -4.9], [-3.2, -5.2], hand) : blow ? bent([-1.2, -4.9], [1.4, -3.4], hand) : bent([-1.4, -4.9], [-0.6, -2.4], hand)); }));
}

// ---------- Hound: a hyena of hell, all shoulders and jaws ----------

const FUR = '#ff9a30';
const MANE = '#5e302a';
function houndHead(g, open, dead) {
  solid(g, [[-0.6, -2], [-1.4, -4.6], [0.6, -4.2, 1, -2.4]], darker(FUR, 0.34), null, T); // ears
  turn(g, open * 0.6, 0, 0.6, (h) => { solid(h, [[-1, 0.3], [2.6, 0.9, 5, 0.7], [5.5, 1.6, 4.4, 2.1], [1.4, 2.6, -1, 1.8]], darker(FUR, 0.2), null, N); for (const x of [2.6, 3.7, 4.7]) fang(h, x, 1, 0.3, 0.95); });
  if (open > 0.15) { g.fillStyle = '#5a1620'; g.fill(shape([-0.4, 0.4], [4.6, 0.5], [4, 0.6 + open * 2.2], [0, 1.6])); }
  solid(g, [[-2.4, 1.2], [-2.9, -2.2, -0.4, -2.8], [1.4, -3.2, 2.6, -2], [4.6, -2, 6.2, -1.2], [6.8, -0.2, 6, 0.6], [3.4, 0.8, 1.6, 0.9], [0, 2.4, -2.4, 1.2]], FUR, (q) => { q.fillStyle = MANE; q.fill(shape([4.7, -2.4], [3.9, -0.6, 4.4, 1], [7, 1], [7, -2.4])); });
  for (const x of [2.6, 3.8, 5.2]) tooth(g, x, 0.5, 0.3, 1.05);
  if (dead) cross(g, 1.9, -1.2, 0.5); else eye(g, 2, -1.2, 0.72);
  solid(g, [[-1.2, -2.2], [-1.8, -4.8, 0, -5], [1.6, -4, 1, -2.2]], darker(FUR, 0.1), (q) => { q.fillStyle = MANE; q.fill(ellipse(0, -3.4, 0.6, 1)); }, T);
}
/** Its cream mane streams back from the neck and hides where the head begins. */
const ruff = (g, wave = 0) => solid(g, [[0.4, -2.6], [-1, -4.4, -3.4, -4.4 + wave], [-2.4, -3], [-4.4, -3.2, -6, -2.2 + wave], [-3.8, -1.6], [-5, -0.8, -5.6, 0.6 + wave], [-3.2, 0], [-3.4, 1.4, -3, 2.8], [-1.6, 1.4], [-0.4, 2.2, 0.2, 2.4], [-0.2, 0.4, 0.4, -2.6]], '#fff0c4', (q) => { for (const [x, y, u, v] of [[-0.4, -1.6, -2.8, -2.6], [-0.6, -0.4, -3, -1], [-0.6, 0.8, -2.2, 1]]) line(q, [[x, y], [u, v]], 0.28, '#d8a868'); }, T);
function hound(g, { step = 0, lift = 0, state = 'rest' }) {
  const spots = (q, list) => { q.fillStyle = MANE; for (const [x, y, r] of list) q.fill(ellipse(x, y, r, r * 0.8)); };
  const paw = (x, c) => solid(g, [[x - 0.9, 0], [x - 0.9, -1.2, x + 0.4, -1.2], [x + 1.8, -1, x + 1.8, 0]], c, null, T);
  const brush = (b, x, y, a) => held(b, [x, y], a, (h) => solid(h, [[-0.4, -0.5], [1.4, -1.5, 3.8, -0.4], [2.8, 0], [3.4, 0.9], [1.2, 1.2, -0.4, 0.5]], MANE, null, T)); // the tuft of its tail
  if (state === 'dead') { // on its side, all four legs stiff
    const stiff = (x, d, c) => { leg(g, [[x, -2], [x + d * 0.5, -4], [x + d, -5.4]], 1, 0.62, c); turn(g, d * 0.3, x + d, -5.4, (h) => solid(h, [[x + d - 0.9, -5.2], [x + d - 0.9, -6.6, x + d + 0.2, -6.7], [x + d + 1.2, -6.4, x + d + 1, -5.2]], MANE, null, T)); };
    stiff(-3.4, -0.4, darker(FUR, 0.3)); stiff(2.4, 0.6, darker(FUR, 0.3));
    leg(g, curve([-6, -1.4], [-7.6, -2], [-8.6, -1.2], 6), 0.5, 0.4, FUR); brush(g, -8.4, -1.1, Math.PI - 0.1);
    solid(g, [[-6.4, -0.6], [-6.8, -3.4, -3, -3.4], [0.6, -4, 3.6, -3], [5, -0.2, 3, 0], [-4, 0.3, -6.4, -0.6]], FUR, (q) => spots(q, [[-4.6, -1.6, 0.8], [-2.4, -1, 0.7], [-1.4, -2.6, 0.6]]));
    stiff(-4.8, -1, FUR); stiff(1, 0.2, FUR);
    moved(g, 4.8, -1.7, (h) => { turn(h, 0.06, 0, 0, (q) => houndHead(q, 0.05, true)); h.scale(0.8, 0.75); ruff(h); }); return;
  }
  const [back, blow] = states(state);
  const [up, s, m] = [0.7 - lift * 2.6, step * 3.4, back ? -1.4 : blow ? 2 : 0]; // long and low: it is made to run
  g.save(); g.translate(-1.4, 0);
  const pts = [[-6.6, -4.2], [-6.9, -6.8, -3.6, -6.8], [-0.4, -6.7, 2, -7.8], [5.4, -8.2, 5.8, -5.4], [5.6, -3.4, 3, -3.3], [-0.2, -4.6, -2.8, -3.9], [-6, -2.8, -6.6, -4.2]];
  const run = (x, d, hip, knee, c, p, o) => { leg(g, bent([x + m * 0.8, hip + up], [x + d * 0.5 + knee, -2.5 + up * 0.5], [x + d, -0.8]), o ? 1.5 : 1.35, 0.62, c, o ?? {}); paw(x + d, p); };
  run(-5, -s * 0.8 - 0.8, -4.8, 1, darker(FUR, 0.34), darker(MANE, 0.2)); run(4.2, s * 0.8 + 1.4, -4.8, -0.5, darker(FUR, 0.34), darker(MANE, 0.2));
  run(-5.2, s - 1.2, -4.8, 1.1, FUR, MANE);
  turn(g, back ? -0.08 : blow ? 0.08 : 0, -2, -3, (h) => moved(h, m, up, (b) => {
    leg(b, curve([-5.8, -5.8], [-8, -6.4], [-9, -5.2 - step * 0.8], 7), 0.55, 0.42, FUR); brush(b, -8.8, -5.3 - step * 0.8, Math.PI - 0.5 - step * 0.2);
    solid(b, pts, FUR, (q) => spots(q, [[-4.4, -5.5, 0.75], [-2.2, -5.1, 0.62], [-0.2, -6, 0.68], [-2.8, -6.5, 0.4], [-5.8, -5.6, 0.42]]));
  }));
  run(3, -s + 1.2 + (blow ? 1.6 : 0), -5.4, -0.7, FUR, MANE, { root: 1.4, like: boxOf(pts) });
  turn(g, back ? -0.08 : blow ? 0.08 : 0, -2, -3, (h) => moved(h, m + 6, up - 6.6, (b) => { turn(b, back ? -0.3 : blow ? 0.16 : 0.08, 0, 0, (q) => houndHead(q, back ? 1 : blow ? 0.12 : 0.36)); ruff(b, step * 0.4); }));
  g.restore();
}

// ---------- Mite: a tick, all shell and pincers ----------

const SHELL = '#dc3a58';
function mite(g, { step = 0, lift = 0, state = 'rest' }) {
  const [back, blow] = states(state);
  const jaw = (x, y, a, side, color) => held(g, [x, y], a, (h) => solid(h, [[-0.3, side * 0.5], [1.2, side * 1.9, 3.4, side * 0.1], [3.2, -side * 0.3], [1.3, side * 0.5, 0.2, -side * 0.5]], color, null, T));
  if (state === 'dead') { // on its back
    for (const [x, d] of [[-1.8, -0.9], [-0.5, -0.3], [0.8, 0.5], [1.8, 1]]) leg(g, bent([x, -1.6], [x + d, -3.5], [x + d * 0.4, -3.8]), 0.42, 0.26, '#3c2024', T);
    jaw(2.6, -1.2, -0.7, -1, '#f6d48a'); jaw(2.6, -0.9, 0.05, 1, '#f6d48a');
    solid(g, [[-3.6, -1.8], [-3.2, 0.2, -0.2, 0.1], [2.8, 0.1, 2.9, -1.6], [0, -2.6, -3.6, -1.8]], darker(SHELL, 0.1), (q) => { q.fillStyle = '#7a3a40'; q.fill(shape([-3.6, -1.9], [0, -2.8, 3, -1.7], [0, -0.5, -3.6, -1.9])); line(q, curve([-3.6, -1.8], [0, -0.5], [2.9, -1.6], 8), 0.3); }); return;
  }
  const [up, s, m] = [-lift * 2, step * 0.9, blow ? 1.7 : back ? -0.8 : 0];
  for (const [i, x] of [-2, 0, 2].entries()) { const d = i % 2 ? s : -s; leg(g, bent([x + 0.5, -1.8 + up], [x + 1 + d * 0.5, -1.6], [x + 0.7 + d, -0.6]), 0.42, 0.3, '#2e181c', T); }
  g.save(); g.translate(m, up);
  jaw(2.8, -2.3, back ? -0.7 : blow ? -0.12 : -0.4, -1, darker('#f6d48a', 0.24));
  solid(g, oval(2.4, -2.1, 1.35, 1.2, 14), '#7a3a40', null, T);
  for (const [x, y] of [[-2.9, -3.9], [-1, -4.7], [1, -4.3]]) fang(g, x, y + 0.5, 0.75, 2, '#7a3a40', -0.9);
  solid(g, [[-4.2, -1.1], [-3.9, -4.7, -0.6, -4.9], [2.2, -4.7, 2.7, -1.9], [1.6, -0.8, -4.2, -1.1]], SHELL, (q) => { soft(q, -0.6, -0.9, 3.8, 1.2, 0.45); for (const x of [-2.2, 0.4]) crack(q, curve([x, -5], [x + 1.1, -3.2], [x + 0.5, -0.8], 6), 0.3); });
  eye(g, 3, -2.6, 0.48, { brow: 0 });
  jaw(2.7, -1.6, back ? 0.55 : blow ? 0 : 0.26, 1, '#f6d48a');
  g.restore();
  for (const [i, x] of [-2.6, -0.8, 1.1].entries()) { const d = i % 2 ? -s : s; leg(g, bent([x, -1.7 + up], [x - 0.5 + d * 0.5, -1.5], [x - 0.3 + d, -0.4]), 0.5, 0.32, '#7a3a40', T); }
}

// ---------- Brute: a mountain on its knuckles, grown over with lava rock ----------

const SKIN = '#c27a80';
const ROCK = '#4a3a3a';
const slab = (g, pts) => solid(g, pts, ROCK, null, { ...B, edge: 0.7, shine: 0.5 });
function brute(g, { step = 0, lift = 0, state = 'rest' }) {
  const fist = (h, x, y, c) => { solid(h, [[x - 2.6, y + 1.8], [x - 3, y - 2.2, x, y - 2.3], [x + 3.2, y - 2.2, x + 2.8, y + 1.8], [x, y + 2.6, x - 2.6, y + 1.8]], c, null, B); for (const k of [-0.9, 0.7]) line(h, [[x + k, y + 0.3], [x + k, y + 2]], 0.4, darker(c, 0.5)); };
  const foot = (x, c) => { solid(g, [[x - 2.2, 0], [x - 2.4, -2.6, x, -2.7], [x + 3.4, -2.4, x + 3.6, 0]], c, null, B); for (const k of [1.2, 2.4]) line(g, [[x + k, -0.9], [x + k + 0.1, 0]], 0.36, darker(c, 0.5)); };
  const cuff = (h, x, y, a) => held(h, [x, y], a, (q) => { slab(q, [[-2.4, -3], [0.6, -3.5], [2.6, -2.4], [2.3, 2.6], [-0.6, 3.3], [-2.7, 2.2]]); crack(q, [[-2.2, 0.6], [-0.6, -0.4], [0.4, 0.8], [2.2, 0]], 0.34); }); // rock round a wrist
  if (state === 'dead') { // face down, his arms stretched out
    leg(g, bent([4, -4], [9, -4], [12.6, -2]), 2.3, 1.8, darker(SKIN, 0.3), B); fist(g, 14.4, -2.3, darker(SKIN, 0.3));
    leg(g, bent([-7, -3], [-10, -3.4], [-12.4, -2]), 2.3, 1.8, SKIN, B); solid(g, [[-12, -0.2], [-14.6, 0, -14.8, -2.6], [-14.6, -4.4, -12.6, -4], [-11.6, -2, -12, -0.2]], SKIN, null, B);
    solid(g, [[-9, -0.4], [-10, -7.2, -3, -8], [5, -8.4, 6.4, -3], [6.6, 0, 5, 0], [-6, 0.6, -9, -0.4]], SKIN, null, B);
    solid(g, [[-9.2, -0.6], [-9.6, -4.4], [-6.6, -5], [-5.8, -2.4], [-6.8, 0]], '#5a3a2a', null, N);
    slab(g, [[-7.6, -5.2], [-7.4, -8.4], [-4.4, -10.4], [-1.8, -9], [-1.6, -6], [-4.6, -4.4]]); slab(g, [[-2.8, -6.4], [-2.2, -9.6], [1.6, -10.8], [5, -8.4], [4.6, -5.4], [0.8, -4.6]]); crack(g, [[-6.6, -7.4], [-4.8, -7.8], [-3, -7], [-0.6, -8.6], [1.4, -7], [3.8, -7.4]], 0.4);
    solid(g, [[5.6, -0.2], [4.8, -5, 8, -5.4], [11.6, -5, 11.6, -1.4], [11, 0.2, 5.6, -0.2]], lighter(SKIN, 0.06), null, B); slab(g, [[4.8, -3.6], [5, -6.6], [8.4, -7.4], [11.4, -5.8], [11.4, -4.2], [8, -4.6]]); cross(g, 8.6, -2.8, 0.7); fang(g, 10.8, -0.6, 0.6, 2.4); return;
  }
  const [back, blow] = states(state);
  const [up, s] = [-lift * 2.4, step * 2.2];
  leg(g, bent([-1.4, -6 + up], [0.8 - s * 0.4, -3.6], [-1 - s, -1.6]), 2.6, 1.8, darker(SKIN, 0.4), B); foot(-1 - s, darker(SKIN, 0.44));
  const reach = blow ? -1.4 : 0;
  leg(g, bent([5.4, -12.6 + up], [11, -10 + up], [10.6 + s * 0.6 + reach, -4]), 2.5, 2, darker(SKIN, 0.32), B); fist(g, 10.8 + s * 0.6 + reach, -2.4, darker(SKIN, 0.32));
  leg(g, bent([-6.4, -6 + up], [-5 + s * 0.4, -3.6], [-7 + s, -1.6]), 3.2, 2, SKIN, B); foot(-7 + s, darker(SKIN, 0.06));
  const pts = [[-9.4, -6], [-11.4, -14, -5.6, -16.6], [1, -19, 6.4, -15.6], [9.4, -11, 6, -7.4], [2.6, -4, -3, -4], [-8, -3.4, -9.4, -6]];
  turn(g, back ? -0.1 : blow ? 0.1 : 0, -5, -3, (h) => moved(h, 0, up, (b) => {
    solid(b, pts, SKIN, null, B);
    solid(b, [[-9, -6.6], [-3, -4.4, 4, -6.4], [3.6, -3.6], [1, -4.4], [-1, -2.2], [-3.6, -4], [-6.4, -2.4], [-9, -4]], '#6b4530', null, N);
    // lava rock on his back, all of one piece once: the crack runs right across
    slab(b, [[-10.4, -8], [-13, -11.2], [-11.8, -14.6], [-8.4, -14.8], [-6, -11], [-7.6, -7.6]]);
    slab(b, [[-0.6, -13.6], [-2.4, -17.6], [0.4, -21], [4.4, -19.4], [6, -15.8], [3.4, -13]]);
    slab(b, [[-9.4, -12.8], [-10.4, -17], [-7.6, -20.4], [-3.6, -20], [-0.6, -16.6], [-2, -13], [-6, -11.6]]);
    crack(b, [[-11.8, -11.4], [-9.8, -12.2], [-8.6, -15], [-6.2, -15.4], [-4.4, -17.6], [-1.8, -16.4], [0.8, -18.4], [2.6, -16.6], [4.8, -17]], 0.46); crack(b, [[-6.2, -15.4], [-5.4, -13]], 0.36); crack(b, [[2.6, -16.6], [2.2, -14.4]], 0.34);
    moved(b, back ? 0.4 : 0, back ? -0.4 : blow ? -2 : 0, (q) => { // the head hangs in front of the chest
      solid(q, [[4.2, -9.6], [3.6, -15, 8, -15.2], [12.6, -15, 12.8, -10.8], [13, -7, 9, -6.6], [4.8, -6.6, 4.2, -9.6]], lighter(SKIN, 0.07), null, B);
      slab(q, [[3.6, -12.2], [3.8, -15.6], [6.4, -17.8], [10.6, -17], [13.2, -14.4], [12.8, -12.6], [8, -13.6]]); crack(q, [[5.2, -14.6], [7.2, -15.6], [9, -14.8], [11.4, -15.4]], 0.32);
      eye(q, 8, -11.4, 0.95, { brow: 0 }); eye(q, 11.2, -11.3, 0.8, { brow: 0 }); line(q, [[6.4, -12.8], [9.4, -12]], 0.7); line(q, [[10.2, -12], [12.6, -12.6]], 0.7);
      line(q, [[6.4, -8.4], [9, -9.2], [12, -8.6]], 0.55); fang(q, 7.2, -8.2, 0.7, 2.6); fang(q, 11.2, -8.4, 0.62, 2.3);
    });
    // the near arm
    const x = 1.4 - s * 0.5;
    const [elbow, hand] = back ? [[-9.4, -14.6], [-5.4, -23]] : blow ? [[5, -7.4], [12.4, -4.2]] : [[1.4, -8.6], [x, -4.2 - up]];
    leg(b, bent([-2.8, -9.4], elbow, hand, 0.55), 3.1, 2.2, SKIN, { ...B, root: 1.6, like: boxOf(pts) });
    if (back) { cuff(b, -7.3, -19.6, 0.4); fist(b, -4.4, -24.8, lighter(SKIN, 0.04)); } else if (blow) { cuff(b, 9.2, -5.4, -1.2); fist(b, 13, -4.2, lighter(SKIN, 0.04)); } else { cuff(b, x, -6.6 - up, 0); fist(b, x, -2.4 - up, lighter(SKIN, 0.04)); }
  }));
}


// ---------- Raider: a thief in a ragged hood, with a torch and a full sack ----------

const HOODED = '#ffd23c';
const MUTT = '#94624c';
function raider(g, { step = 0, lift = 0, state = 'rest' }) {
  const cloth = '#c69a62';
  const sack = (h, x, y, a = 0) => held(h, [x, y], a, (k) => { solid(k, [[-3, 1], [-3.4, -3, -0.4, -3.4], [2.6, -3.4, 2.8, 0.4], [2, 2.6, -0.4, 2.6], [-2.6, 2.6, -3, 1]], cloth, (q) => { line(q, [[-1.6, -2.4], [-1, -0.6]], 0.26, darker(cloth, 0.45)); line(q, [[0.8, 0.2], [1.6, 1.6]], 0.26, darker(cloth, 0.45)); }); solid(k, [[-0.6, -3.1], [-1.4, -4.7], [0.2, -4.3], [1.4, -4.9], [1, -3.1]], cloth, null, T); line(k, [[-0.8, -3.2], [1.1, -3.2]], 0.5, '#5e3a24'); });
  const coin = (h, x, y) => part(h, oval(x, y, 0.8, 0.7, 12), '#ffd35a', { w: 0.26, edge: 0.18 });
  const face = (b, dead) => { // a jackal in a ragged hood; its neck lies at 0,0
    solid(b, [[-0.6, 1], [-1, -3.4, 2, -3.8], [3.8, -3.8, 4.4, -2.2], [6.8, -1.8, 7.4, -0.4], [7.4, 0.8, 6, 0.9], [3, 1.2, 1.6, 1.8]], MUTT, null, N);
    ink(b, ellipse(7, -0.9, 0.66, 0.54), '#2b1a1c', 0.2); line(b, [[3, 0.3], [6.4, 0.3]], 0.26); if (!dead) for (const x of [4.2, 5.7]) tooth(b, x, 0.4, 0.28, 0.85);
    if (dead) cross(b, 3, -1.7, 0.5); else eye(b, 3, -1.7, 0.78);
    if (!dead) solid(b, [[-0.4, 1.4], [-3.4, 1.4, -5.6, 3.6], [-3.8, 3.4], [-3.6, 5], [-1.6, 3.8], [-0.4, 5.2], [0.8, 3.6], [2.6, 3.4], [2.4, 1.4]], darker(HOODED, 0.12), null, T); // its collar
    for (const [x, c] of [[1.4, 0.3], [-1.6, 0]]) solid(b, [[x - 1, -3.4], [x - 1.7, -6.8], [x + 1.2, -3.8]], darker(MUTT, c), (q) => { q.fillStyle = PINKISH; q.fill(shape([x - 0.6, -3.4], [x - 1.2, -5.8], [x + 0.5, -3.6])); }, T);
    solid(b, [[2.2, -3], [0.6, -4.8, -1.4, -4.6], [-4.6, -4, -4.2, 0.4], [-3.8, 2.4, -2, 2.6], [0.6, 3, 1.8, 1.8], [0.4, 0.4, 0.8, -1.2], [1.2, -2.4, 2.2, -3]], HOODED, (q) => { line(q, curve([-2.4, -3.6], [-3.4, -1], [-2, 1.6], 6), 0.28, darker(HOODED, 0.42)); line(q, curve([2.4, -3], [0.4, -1.6], [1.6, 2], 7), 0.7, darker(HOODED, 0.3)); part(q, [[-2.4, -0.4], [-1, -0.8], [-0.6, 0.6], [-2, 1]], darker(HOODED, 0.24), { w: 0.18, edge: 0.1 }); });
  };
  const shirt = '#7a5240';
  if (state === 'dead') { // flat on his belly, the loot gone
    moved(g, -2.6, 0, (h) => { solid(h, [[-9.6, -0.2], [-10.2, -3.4, -7.6, -3.4], [-5.2, -3.6, -4.6, -0.2]], cloth, (q) => line(q, [[-8.2, -2.2], [-7, -1.6]], 0.26, darker(cloth, 0.45))); line(h, [[-9.6, -1.9], [-9.9, -0.4]], 0.5, '#5e3a24'); for (const [x, y] of [[-10.8, -0.6], [-12, -0.5], [-10.4, -1.7]]) coin(h, x, y); });
    leg(g, bent([-2.8, -1.2], [-4.4, -1.4], [-6, -0.8]), 0.9, 0.56, MUTT); solid(g, [[-5.6, -1.4], [-5.6, -0.1], [-7.2, -0.1], [-7.4, -2.4], [-6.6, -2.6]], '#4a2f26', null, T);
    solid(g, [[-3.6, -0.2], [-3.8, -2.6, -1, -2.8], [2, -2.8, 2.2, -0.2]], shirt); leg(g, bent([0, -1.4], [1.6, -0.6], [3.4, -0.5]), 0.8, 0.6, MUTT);
    g.save(); g.translate(3.6, -1.3); g.scale(0.96, 0.72); face(g, true); g.restore(); return;
  }
  const [back, blow] = states(state);
  const [up, s] = [-lift * 3.4, step * 4.2]; // long strides: he runs
  const boot = (x, y, a, c) => held(g, [x, y], a, (h) => solid(h, [[-0.8, 0.9], [-0.9, -0.5], [0.6, -0.6], [2, 0.9]], c, null, T));
  const stride = (hip, d, c, k) => { const lag = Math.max(0, -d) * 0.24; leg(g, bent([hip, -4.4 + up], [hip + 1.6 + d * 0.4, -2.7 + up * 0.5], [hip + d - 0.2, -1 - lag]), 1.25, 0.62, c); boot(hip + d - 0.2, -0.9 - lag, lag * 0.7, k); };
  stride(0.6, -s, darker(MUTT, 0.38), '#33201c'); stride(-0.6, s, MUTT, '#4a2f26');
  const [hand, a] = back ? [[-5.8, -13.2], -0.35] : blow ? [[8.6, -5], 1.2] : [[4.8, -3.2 + step * 0.4], 0.9];
  turn(g, back ? -0.04 : blow ? 0.2 : 0.14, 0, -4, (h) => moved(h, blow ? 1.6 : back ? -0.6 : 0, up, (b) => {
    leg(b, curve([-1.6, -4.4], [-4.4, -3], [-6.6, -4 - step * 0.8], 7), 0.55, 0.34, MUTT); // the tail
    const [x, y] = [-3.6, -8.8 + step * 0.5]; // the sack jumps on his back
    for (const [u, v] of [[-0.6, -4.2], [0.7, -4.4]]) coin(b, x + u, y + v); sack(b, x, y, -0.14);
    const pts = [[-2, -3.4], [-2.4, -7.4, -0.4, -8], [2.8, -8, 2.8, -4], [2.4, -2.8], [1.2, -3.8], [0.2, -2.4], [-0.8, -3.6], [-2, -3.4]];
    solid(b, pts, shirt); line(b, [[-2, -4.7], [2.7, -4.8]], 0.6, '#4a2c20'); part(b, [[0.6, -5.3], [1.8, -5.3], [1.8, -4.2], [0.6, -4.2]], BRASS, T);
    leg(b, bent([2, -6.4], [0.6, -8.6], [-1.4, -9.4]), 0.75, 0.6, darker(MUTT, 0.2)); // the far hand holds it by the neck
    moved(b, 2.4, -8.6, (q) => turn(q, back ? -0.16 : -0.06, 0, 0, (k) => face(k)));
    held(b, hand, a, (q) => { stick(q, [0, 1.7], [0, -2.4], 0.75, '#8a5a3c'); flame(q, 0, -2, 1.35, 4.8 + step * 0.6, -0.4 - step * 0.3); });
    leg(b, back ? bent([-0.6, -6.2], [-4.6, -7.6], hand) : blow ? bent([-0.6, -6], [3.6, -3.8], hand) : bent([-0.6, -6], [0.8, -2.6], hand), 1, 0.74, MUTT, { root: 0 }); paws(b, ...hand, 1, lighter(MUTT, 0.08));
    solid(b, [[-1.9, -5], [-2.2, -7.4, -0.4, -7.4], [0.9, -7.2, 0.7, -5.2], [-0.4, -4.6, -1.9, -5]], shirt, null, T); // a short sleeve
  }));
}

// ---------- Bomber: a rat bent double under a powder keg ----------

const RAT = '#b98a68';
const PINKISH = '#e09a86';
function bomber(g, { step = 0, lift = 0, state = 'rest' }) {
  const ratHead = (b, dead) => {
    part(b, oval(1.6, -7.6, 1.5, 1.6, 14), darker(RAT, 0.2), T);
    solid(b, [[0.2, -3.8], [-0.2, -7.2, 2.4, -7.4], [4.6, -7.2, 7.4, -4.6], [7.6, -3.2, 5.4, -3], [2, -2.2, 0.2, -3.8]], RAT, (q) => soft(q, 3, -2.8, 4, 1, 0.4)); part(b, oval(7.3, -4.5, 0.72, 0.62, 12), PINKISH, T);
    part(b, [[5.2, -3.1], [6.4, -3.2], [6.3, -1.8], [5.4, -1.8]], '#f4e8c6', { w: 0.24, edge: 0.14 });
    for (const v of [-0.4, 0.2]) line(b, [[5.8, -3.9], [4, -3.4 + v * 1.6]], 0.16, darker(RAT, 0.55));
    if (dead) cross(b, 3.6, -5.2, 0.42); else eye(b, 3.7, -5.4, 0.72);
    solid(b, oval(0.8, -7, 1.6, 1.8, 16), RAT, (q) => { q.fillStyle = PINKISH; q.fill(ellipse(0.9, -6.9, 0.9, 1.1)); }, T);
  };
  if (state === 'dead') { // what the blast leaves: a scorched rat between broken staves
    soft(g, 0, 0, 10, 2.6, 0.85); for (const [x, y, a] of [[-6.4, -0.7, 0.12], [-3.4, -2.6, -0.75], [0.6, -3.2, -1.25], [9.2, -0.7, -0.14]]) held(g, [x, y], a, (h) => solid(h, [[-2, -0.5], [2, -0.7], [2.6, 0], [1.8, 0.5], [-1.8, 0.5]], '#7a4c2c', null, T));
    solid(g, [[-3.6, -0.2], [-3.8, -2.8, -0.6, -2.9], [1.4, -2.8, 1.6, -0.2]], darker(RAT, 0.3)); moved(g, 0.2, 2.6, (h) => ratHead(h, true)); return;
  }
  const [back, blow] = states(state);
  const [up, s] = [-lift * 3, step * 2];
  const paw = (x, c) => solid(g, [[x - 0.8, 0], [x - 0.8, -0.9], [x + 0.6, -1], [x + 2, 0]], c, null, T);
  leg(g, bent([0.8, -3 + up], [2.4 - s * 0.4, -2 + up * 0.5], [0.6 - s, -0.7]), 1.1, 0.56, darker(RAT, 0.4)); paw(0.6 - s, darker(PINKISH, 0.35));
  leg(g, curve([-1.6, -3 + up], [-5.4, -0.8], [-7, -3.4 + step * 0.5], 9), 0.5, 0.26, PINKISH);
  leg(g, bent([-1, -3 + up], [0.8 + s * 0.4, -2 + up * 0.5], [-1 + s, -0.7]), 1.3, 0.62, RAT); paw(-1 + s, PINKISH);
  moved(g, 0, up, (b) => {
    const [tilt, kx, ky] = [back ? -0.2 : blow ? 0.22 : 0.05 + step * 0.03, back ? -1.4 : blow ? 1 : -0.6, -12.6];
    leg(b, bent([1.8, -5.4], [4.6, -6.6], [4 + (blow ? 1 : back ? -0.6 : 0), -9.2]), 0.85, 0.64, darker(RAT, 0.3)); // the far arm
    solid(b, [[-2.8, -2.6], [-3.2, -6.4, -0.4, -6.8], [2.8, -6.8, 2.8, -3.4], [1.6, -1.6, -0.6, -1.8], [-2.4, -1.8, -2.8, -2.6]], RAT, (q) => { q.fillStyle = lighter(RAT, 0.3); q.fill(ellipse(1.4, -3.4, 1.4, 1.5)); });
    turn(b, tilt, kx, -7, (k) => { // the keg
      const [w, top, low] = [4.3, ky - 4.9, -7];
      line(k, [[kx + 0.6, top], [kx + 1, top - 1.8], [kx + 0.2, top - 3]], 0.95); line(k, [[kx + 0.6, top], [kx + 1, top - 1.8], [kx + 0.2, top - 3]], 0.45, '#cdb88c'); glow(k, kx + 0.1, top - 3.6, 3.2, '255,150,40', 0.7); flame(k, kx + 0.1, top - 2.6, 1.1, 3.4 + lift * 6, step * 0.8);
      solid(k, [[kx - w + 0.7, low], [kx - w - 0.9, ky, kx - w + 0.7, top], [kx, top - 1.6, kx + w - 0.7, top], [kx + w + 0.9, ky, kx + w - 0.7, low], [kx, low + 1.5, kx - w + 0.7, low]], '#b8703e', (q) => {
        for (const u of [-2.6, -0.9, 0.9, 2.6]) line(q, [[kx + u * 0.92, top - 1.6], [kx + u * 1.16, ky], [kx + u * 0.92, low + 1.6]], 0.26, '#5a321e');
        for (const v of [top + 1.7, low - 1.5]) { line(q, curve([kx - w - 1, v], [kx, v + 1.5], [kx + w + 1, v], 8), 1.7, INK); line(q, curve([kx - w - 1, v], [kx, v + 1.5], [kx + w + 1, v], 8), 1.1, '#6a5f60'); line(q, curve([kx - w, v - 0.3], [kx, v + 1.1], [kx + 0.4, v + 0.5], 6), 0.24, '#b8aca8'); }
        soft(q, kx + 3.4, ky, 2.6, 6, 0.4);
      }, { ...N, w: 0.46, edge: 0.4 });
      part(k, oval(kx, top + 0.1, w - 0.8, 1.15, 20), '#b87844', T); part(k, oval(kx + 0.6, top, 0.8, 0.45, 12), '#3a2420', { w: 0.2, edge: 0.05 });
      flame(k, kx, ky + 2, 1.7, 4.2, 0.3, ['#4a1d18', '#e8542a', '#ffc45a']); // the mark burned into it
    });
    paws(b, 4 + (blow ? 1 : back ? -0.6 : 0), -9.4, 0.85, darker(PINKISH, 0.2)); ratHead(b);
    leg(b, bent([-1.6, -4.8], [-4.8, -5], [-4 + (blow ? 1.2 : back ? -0.8 : 0), -8.4 + (back ? 0.6 : 0)]), 1, 0.7, RAT, { root: 0.8, like: [-3, -6.8, 5.8, 5.2] }); paws(b, -3.9 + (blow ? 1.2 : back ? -0.8 : 0), -8.8 + (back ? 0.6 : 0), 0.92, PINKISH);
  });
}

// ---------- Shaman: an old goat in a blood-red robe, his staff burns rose ----------

const ROBE = '#c63458';
const GOAT = '#f0dab2';
const ROSE = ['#b02a5a', '#ff6f9c', '#ffd9e2'];
function shaman(g, { step = 0, lift = 0, state = 'rest' }) {
  const WOOD = '#8a5a3c';
  const staff = (h, big = 1) => { stick(h, [0, 0], [0, -15.6], 0.75, WOOD); if (big) glow(h, 0, -18, 4.6 * big, '255,90,140', 0.6); for (const s of [-1, 1]) solid(h, limbOf(curve([s * 0.2, -14.4], [s * 2.8, -15.4], [s * 1.7, -18.6], 7), (q) => 0.62 * (1 - q * 0.9)), BONE, null, T); if (big) flame(h, 0, -15.6, 1.3 * (0.6 + big * 0.4), 5.2 * big, step * 0.8, ROSE); for (const y of [-13.4, -12.4]) line(h, [[-0.6, y], [0.6, y + 0.4]], 0.4, BRASS); };
  const head = (b, dead) => {
    solid(b, [[0.4, -11.4], [0.6, -15.6, 3.4, -15.4], [6, -15, 8.2, -11.4], [8.4, -9.8, 6.8, -9.6], [4.4, -9.6, 3.4, -8.8], [0.8, -8.6, 0.4, -11.4]], GOAT, (q) => { q.fillStyle = darker(GOAT, 0.42); q.fill(shape([7.4, -12], [9, -10], [7, -9], [6.6, -10.4])); });
    line(b, [[5.6, -10.4], [7.2, -10.6]], 0.3);
    if (dead) cross(b, 4.6, -12.6, 0.5); else eye(b, 4.6, -12.7, 0.8);
    // a great horn, rolled up like a ram's
    const roll = Array.from({ length: 17 }, (_, i) => { const q = i / 16; const a = -1.1 - q * 5; const r = 3.5 * (1 - q * 0.62); return [0.4 + Math.cos(a) * r, -12.4 + Math.sin(a) * r]; });
    solid(b, limbOf(roll, (q) => 1.45 * (1 - q * 0.82)), '#c0946a', (q) => { for (let i = 1; i < 15; i++) { const [x, y] = roll[i]; const [u, v] = [x - 0.4, y + 12.4]; const d = Math.hypot(u, v) || 1; line(q, [[x - (u / d) * 1.4, y - (v / d) * 1.4], [x + (u / d) * 1.4, y + (v / d) * 1.4]], 0.22, '#6e4a34'); } }, { ...N, w: 0.4 });
  };
  const beard = (b, x, y) => solid(b, [[x - 1.2, y - 0.6], [x + 1.4, y - 0.8], [x + 1.6, y + 1.4, x + 0.5, y + 4.6], [x - 0.4, y + 3.2], [x - 1.6, y + 1.6, x - 1.2, y - 0.6]], darker(GOAT, 0.16), (q) => line(q, [[x + 0.1, y], [x + 0.2, y + 2.8]], 0.24, darker(GOAT, 0.45)), T);
  if (state === 'dead') { // on his belly, the staff before him, its flame gone
    solid(g, [[-8, -0.8], [-7.4, -2.8], [-5, -3.6, -2, -5], [3, -5.6, 4, -2.4], [4.2, -0.4], [-2, 0, -8, -0.8]], ROBE, (q) => { line(q, [[-6, -1.6], [-1, -3]], 0.3, darker(ROBE, 0.45)); line(q, [[-7.4, -3], [-6.6, 0]], 0.7, '#ffc65a'); });
    hoof(g, -8.6, '#4a2f26', 1.1); moved(g, 2.2, 8.2, (h) => head(h, true)); held(g, [-6, 0.7], Math.PI / 2 - 0.03, (h) => { h.scale(0.94, 0.94); staff(h, 0); }); return;
  }
  const [back, blow] = states(state);
  const [up, s] = [-lift * 3, step * 1.4];
  hoof(g, 1.8 - s, '#33201c', 1.2); hoof(g, -1.4 + s, '#4a2f26', 1.2);
  const [px, py, lean] = back ? [9.4, -2.6, 0] : blow ? [9.6, -0.4, 0.26] : [9.6, -0.2 + (step > 0 ? -0.6 : 0), 0];
  const pts = [[-3.4, -10.8], [-0.8, -13, 2, -11.6], [4, -9, 4.4, -3], [5, -0.9], [3.4, -1.7], [2, -0.6], [0.4, -1.6], [-1.4, -0.5], [-2.8, -1.6], [-4.6, -0.8], [-4.6, -6, -3.4, -10.8]];
  moved(g, 0, up, (b) => {
    turn(b, back ? -0.06 : blow ? 0.1 : 0, 0, -2, (h) => {
      solid(h, [[-3, -11.4], [-5.8, -11, -6.2, -6], [-7.4, -2.8], [-5.4, -3.6], [-4.4, -1.6], [-2, -4]], darker(ROBE, 0.35), null, N); // the pelt behind
      solid(h, pts, ROBE, (q) => { for (const [x, y] of [[-2.4, -5], [0.4, -3.8]]) line(q, [[x, y], [x - 0.5, y + 3]], 0.3, darker(ROBE, 0.45)); line(q, [[-5, -3], [0, -2.4], [5, -3.2]], 0.7, '#ffc65a'); });
      head(h);
    });
    const [hx, hy] = [px - Math.sin(-lean) * 6.6, py - 6.6 - up];
    held(b, [px, py - up], lean, (h) => staff(h, back ? 0.8 : blow ? 1.55 : 1));
    leg(b, bent([-0.6, -8.4], [3, -4.8], [hx - 1, hy + 0.2], 0.6), 1.5, 1.75, ROBE, { root: 1.2, like: boxOf(pts) }); paws(b, hx, hy, 1.05, GOAT); beard(b, 3.6 + (blow ? 1 : 0), -9);
  });
}

// ---------- Winged devil: a bat with a devil's face ----------

const BAT = '#d63a7e';
const WEB = '#ff86b4';
function winged(g, { step = 0, lift = 0, state = 'rest' }) {
  const face = (b, dead) => {
    for (const [x, d, c] of [[1.9, 1, 0.24], [-1.1, -1, 0]]) { solid(b, [[x - 1.1, -1.6], [x + d * 1.5, -5.6], [x + 1.1, -1.6]], darker(BAT, c), (q) => { q.fillStyle = darker(BAT, 0.5); q.fill(shape([x - 0.4, -1.4], [x + d * 1, -4.2], [x + 0.6, -1.4])); }, T); }
    solid(b, [[-2.6, -0.2], [-2.6, -2.8, 0.4, -2.9], [3.4, -2.8, 3.5, 0], [3.4, 2, 1, 2.3], [-2, 2.2, -2.6, -0.2]], BAT, (q) => soft(q, 0.6, 2.4, 3, 1, 0.4));
    if (dead) { cross(b, 0.6, -0.5, 0.46); cross(b, 2.6, -0.5, 0.36); } else { eye(b, 0.6, -0.5, 0.82); eye(b, 2.8, -0.4, 0.62, { brow: -0.45 }); }
    ink(b, shape([0.2, 0.8], [2, 1.1, 3.4, 0.6], [2.8, 1.9, 1.8, 1.9], [0.7, 1.8, 0.2, 0.8]), '#4a1418', 0.2); for (const x of [0.9, 2.6]) tooth(b, x, 0.9, 0.26, 0.9);
  };
  /** One wing: an arm, three fingers and the skin between them. */
  const wing = (b, x, y, side, tip, color) => {
    const [ex, ey, tx, ty] = [x + side * 4.6, y - 2.4 + tip * 0.55, x + side * 9.6, y - 0.6 + tip];
    const [f1, f2] = [[x + side * 7.6, y + 4 + tip * 0.2], [x + side * 4, y + 4.6 + tip * 0.05]];
    solid(b, [[x, y - 0.6], [ex, ey], [x + side * 8, ey + (ty - ey) * 0.3 - 0.6, tx, ty], [x + side * 7.4, (ty + f1[1]) / 2, ...f1], [x + side * 5.6, y + 2.6 + tip * 0.2, ...f2], [x + side * 2.2, y + 2.6, x + side * 0.6, y + 3]], color, (q) => { for (const f of [f1, f2]) line(q, [[ex, ey], f], 0.4, darker(color, 0.42)); soft(q, x, y + 1, 3.4, 4, 0.16); });
    solid(b, limbOf([[x, y], ...curve([x, y], [x + side * 2.4, ey + 0.8], [ex, ey], 5).slice(1), ...curve([ex, ey], [x + side * 8, ey + (ty - ey) * 0.3 - 0.6], [tx, ty], 5).slice(1)], (q) => 0.72 - q * 0.5), side < 0 ? BAT : '#a82a56', null, T);
    fang(b, ex, ey + 0.2, 0.4, 1.3, BONE, side * 0.3);
  };
  if (state === 'dead') {
    solid(g, [[-9, -0.4], [-7.4, -3.6], [-3, -3.4], [-1, -0.6], [-3.4, -1.2, -4.6, 0], [-6.4, -1, -9, -0.4]], darker(WEB, 0.12), (q) => { line(q, [[-7.2, -3.4], [-6, 0]], 0.36, darker(WEB, 0.5)); line(q, [[-7.2, -3.4], [-3, -0.6]], 0.36, darker(WEB, 0.5)); });
    solid(g, [[4.4, -0.4], [6, -3.2], [9, -1.6], [9.4, 0], [6.8, -0.8, 4.4, -0.4]], darker(WEB, 0.3), null, T);
    solid(g, [[-3.4, -0.2], [-3.4, -2.8, -0.6, -2.8], [2, -2.6, 2, -0.2]], BAT); moved(g, 2.4, -2.4, (h) => turn(h, 0.2, 0, 0, (q) => face(q, true))); return;
  }
  const [back, blow] = states(state);
  const beat = back ? -8 : blow ? 2.4 : -2.6 - step * 4.2;
  turn(g, back ? -0.14 : blow ? 0.24 : 0, 0, -14, (h) => moved(h, blow ? 1.4 : 0, -13.6 - lift * 4 + step * 0.6, (b) => {
    wing(b, 1.2, -1.4, 1, beat, '#d9527c');
    leg(b, curve([-0.8, 2.6], [-3, 4], [-4.2, 2.4], 7), 0.5, 0.28, darker(BAT, 0.2)); solid(b, [[-4.4, 2.8], [-5.4, 0.6], [-3.4, 1.6]], darker(BAT, 0.35), null, T);
    for (const [x, c, f] of [[1.6, 0.3, blow ? 1.6 : 0.4], [-0.3, 0.05, blow ? 1.2 : 0]]) { leg(b, bent([x, 2.4], [x + 0.6 + f * 0.6, 4], [x + 0.1 + f, 5.4]), 0.75, 0.46, darker(BAT, c)); for (const d of [-0.5, 0.5]) turn(b, Math.PI, x + 0.1 + f + d, 5.5, (q) => fang(q, x + 0.1 + f + d, 5.5, 0.32, 1.1, BONE)); }
    solid(b, [[-1.6, -1.4], [-2.2, 2.6, 0.6, 3.6], [3, 3, 2.8, -1.4], [0.6, -2.4, -1.6, -1.4]], BAT, (q) => { q.fillStyle = lighter(BAT, 0.3); q.fill(ellipse(1, 1.6, 1.1, 1.5)); });
    wing(b, -0.8, -1.4, -1, beat, WEB);
    moved(b, 0.6, -3.8, (q) => face(q));
  }));
}

// ---------- Broodmother: a queen who drags her young along in a swollen belly ----------

const SAC = '#f6cf88';
const CHITIN = '#8c4240';
function brood(g, { step = 0, lift = 0, state = 'rest' }) {
  const thin = (h, pts, c, w = 0.72, o) => leg(h, pts, w, 0.3, c, o);
  const sickle = (h, a, side, c) => held(h, [2.8, 0.6], a, (q) => solid(q, [[-0.4, side * 0.6], [1.2, side * 2, 3.8, side * 0.1], [3.4, -side * 0.3], [1.4, side * 0.6, 0.2, -side * 0.5]], c, null, T)); // jaws like those of her young
  const head = (b, dead, open = 0.3) => {
    for (const [d, c] of [[1.4, 0.3], [0, 0]]) thin(b, curve([0.6 + d, -2], [1.4 + d, -5.4], [4 + d, -5.8 + d * 0.3], 8), darker(CHITIN, c), 0.4);
    sickle(b, -open - 0.1, -1, '#d8b070');
    solid(b, [[-2.4, -0.4], [-2.2, -3.2, 0.8, -3.2], [4, -3, 4, -0.2], [3.6, 2, 0.8, 2], [-2.2, 1.8, -2.4, -0.4]], lighter(CHITIN, 0.1));
    sickle(b, open + 0.3, 1, '#f6d48a');
    if (dead) { cross(b, 0.6, -0.8, 0.5); cross(b, 2.6, -0.8, 0.42); } else { eye(b, 0.7, -0.8, 0.9); eye(b, 2.8, -0.8, 0.7, { brow: -0.4 }); }
  };
  /** One of her young, curled up in the belly. */
  const young = (q, x, y, k, a) => held(q, [x, y], a, (h) => {
    h.scale(k, k); h.strokeStyle = '#7a2430'; h.lineWidth = 0.3; h.lineJoin = 'round';
    for (const x0 of [-1.4, -0.2, 1]) line(h, [[x0, 0.8], [x0 - 0.5, 2]], 0.4, '#7a2430');
    for (const side of [-1, 1]) { const p = shape([1.5, side * 0.3], [2.4, side * 2.3, 3.9, side * 1.3], [2.8, side * 1.3, 2.2, -side * 0.1]); h.fillStyle = '#fff3cc'; h.fill(p); h.stroke(p); }
    const p = shape([-2.4, 1], [-2.4, -2, 0, -2], [2, -2, 2.1, 1]); h.fillStyle = SHELL; h.fill(p); h.stroke(p); for (const x0 of [-1, 0.4]) line(h, [[x0, -1.8], [x0 + 0.3, 0.9]], 0.3, '#ffc65a');
  });
  if (state === 'dead') { // burst and empty
    const skin = [[-13.6, -0.2], [-14.6, -3], [-12, -2.6], [-11.4, -5.4], [-8.6, -3.4], [-6.6, -6.2], [-4.4, -3.6], [-2.4, -4.6], [-1, -2], [0.6, -0.2]];
    solid(g, skin, darker(SAC, 0.12), (q) => { q.fillStyle = darker(SAC, 0.6); q.fill(shape([-12.6, -0.6], [-11, -3.4], [-8.4, -1.8], [-6.4, -4], [-4.2, -2], [-2, -0.6])); });
    for (const [x, d, c] of [[0.6, -1, 0.3], [3, 0.6, 0.3]]) thin(g, bent([x, -2], [x + d, -6], [x + d + 1.4, -4.6]), darker(CHITIN, c));
    solid(g, [[-0.4, -0.2], [-0.6, -3.8, 2.4, -3.8], [5.2, -3.6, 5, -0.2]], CHITIN); for (const [x, d] of [[1.4, -0.8], [3.6, 0.4]]) thin(g, bent([x, -2], [x + d, -5.2], [x + d + 1.4, -3.8]), CHITIN, 0.72, { root: 0.8 });
    moved(g, 7.2, -2.2, (h) => head(h, true, 0.1)); return;
  }
  const [back, blow] = states(state);
  const [up, s, m] = [-lift * 2, step * 1.5, back ? -1.2 : blow ? 2.6 : 0];
  const walk = (x, d, c, o) => { const way = (x - 1.6) * 0.8; thin(g, bent([x + m, -5.8 + up], [x + way + d * 0.5 + m * 0.6, -8 + up * 0.5], [x + way * 1.6 + d + m * 0.3, -0.3], 0.3), c, 0.75, o); }; // the first reach forward, the last back
  walk(0.4, -s, darker(CHITIN, 0.35)); walk(2.8, s, darker(CHITIN, 0.35)); walk(5.4, -s, darker(CHITIN, 0.35));
  { // the belly drags behind her: lumps of pale skin, one of her young in each
    const w = step * 0.35;
    solid(g, limbOf(curve([-3, -4.6], [0, -6.4 + up], [2 + m, -6.4 + up], 6), (q) => 3 - q * 1), darker(SAC, 0.12), null, B); // its stalk
    solid(g, [[-1, -7], [-2, -10.2 - w, -5, -10.2 - w], [-7, -10 - w, -7.4, -9.4], [-8.4, -14.2 + w, -12, -14 + w], [-15.2, -13.6 + w, -15.8, -10], [-17.4, -10.6 - w, -19.4, -8.4 - w], [-21.4, -6 - w, -22, -2.4], [-22, 0, -19, 0], [-9, 0.6, -3.4, 0], [-0.4, -0.4, 0, -3.6], [0, -5.6, -1, -7]], SAC, (q) => {
      for (const [x, y, z, k, a] of [[-18.4, -4.6 - w * 0.5, 5, 0.8, -0.3], [-11.8, -6.4 + w * 0.5, 7, 1.2, 0.1], [-4.4, -5 - w * 0.5, 5, 0.86, 0.16]]) { glow(q, x, y, z, '255,140,50', 0.6); young(q, x - 0.6 * k, y, k, a); }
      for (const [x, y, d] of [[-7.4, -9.4, 0.9], [-15.8, -10, -0.7]]) { line(q, curve([x, y], [x + d * 2.4, y * 0.5], [x + d * 0.4, 0], 9), 0.55, darker(SAC, 0.5)); line(q, curve([x - 0.7, y + 0.6], [x - 0.7 + d * 2.4, y * 0.5], [x - 0.7 + d * 0.4, 0], 9), 0.4, 'rgba(255,250,228,.6)'); } // the folds between the rings
      for (const [a, c, b] of [[[-6.4, -8.8], [-5, -9.6], [-3.2, -9]], [[-14, -11.6], [-12.4, -13.4], [-9.8, -12.4]], [[-19.8, -7], [-18.6, -9], [-17, -8.8]]]) line(q, curve(a, c, b, 7), 0.6, 'rgba(255,250,228,.85)');
    }, B);
  }
  turn(g, back ? -0.12 : blow ? 0.1 : 0, 0, -5, (h) => moved(h, m, up, (b) => {
    solid(b, [[-1.8, -4.8], [-2, -9, 1.4, -9.4], [6, -9.6, 6.6, -6.4], [6.4, -3.8, 2, -3.8], [-1, -3.8, -1.8, -4.8]], CHITIN, (q) => { for (const x of [0.6, 3.6]) line(q, curve([x, -9.8], [x + 1.2, -6.4], [x + 0.2, -3.6], 6), 0.36, darker(CHITIN, 0.5)); });
    for (const x of [0, 3.2]) fang(b, x, -8.7, 0.7, 2.2, '#a85a4c', -0.6);
    moved(b, 8.6, -8 + (back ? -1 : blow ? 1 : 0), (q) => head(q, false, back ? 0.6 : blow ? 0 : 0.26));
  }));
  walk(-0.4, s, CHITIN); walk(1.8, -s, CHITIN); walk(4.2, s + (blow ? 1.4 : 0), CHITIN);
}

// ---------- Digger: a mole with a star for a nose and spades for hands ----------

const VELVET = '#ae948a';
const NOSE = '#ff9f8c';
function digger(g, { step = 0, lift = 0, state = 'rest' }) {
  const spade = (h, x, y, a, c) => held(h, [x, y], a, (q) => { for (const d of [-1.7, 0, 1.7]) solid(q, [[1, d - 0.95], [4.4, d * 1.2 - 1, 6.4 - Math.abs(d) * 0.4, d * 1.35 + 0.3], [4, d * 1.2 + 0.9, 1, d + 0.95]], '#fbe6bc', null, T); solid(q, [[-1.6, -1.6], [-0.4, -3.1, 1.6, -2.8], [2.8, 0, 1.6, 2.8], [-0.4, 3.1, -1.6, 1.6]], c, null, N); });
  const snout = (b, x, y, dead) => { // the star, the teeth and the eye; x, y is the tip of the nose
    for (let i = 0; i < 7; i++) { const a = -2.1 + i * 0.7; solid(b, limbOf([[x, y], [x + Math.cos(a) * 1.5, y + Math.sin(a) * 1.5], [x + Math.cos(a + 0.1) * 2.6, y + Math.sin(a + 0.1) * 2.6]], (q) => 0.62 - q * 0.34), NOSE, null, T); }
    part(b, oval(x + 0.1, y, 1.05, 1.05, 14), lighter(NOSE, 0.12), T); b.fillStyle = INK; b.fill(ellipse(x + 0.3, y, 0.3, 0.4));
    line(b, [[x - 5, y + 1.7], [x - 3.4, y + 1.3], [x - 1.8, y + 1.2]], 0.3); for (const k of [4, 2.8]) tooth(b, x - k, y + 1.3, 0.34, 1.05);
    if (dead) cross(b, x - 4.6, y - 1.6, 0.5); else eye(b, x - 4.5, y - 1.9, 0.72);
  };
  const fur = (q, list) => { for (const [x, y] of list) line(q, [[x + 0.8, y - 0.8], [x, y], [x - 1, y + 0.9]], 0.3, darker(VELVET, 0.42)); };
  const sole = (x, k) => solid(g, [[x - 1.4, 0], [x - 1.2, -1.3, x + 0.4, -1.3], [x + 3, -1.2, x + 3, 0]], k, null, T);
  if (state === 'dead') { // on his back, spades up
    leg(g, bent([0.4, -3], [0.4, -5.4], [1, -6.6]), 1.7, 1.4, darker(VELVET, 0.3)); spade(g, 1.4, -7.4, -1.25, darker(NOSE, 0.25));
    for (const [x, c, k] of [[-4.6, 0.3, 0.3], [-6.6, 0, 0]]) { leg(g, bent([x, -3], [x - 0.4, -5], [x + 0.2, -6]), 1.1, 0.8, darker(VELVET, c)); turn(g, -1.4, x + 0.2, -6, (h) => moved(h, x - 0.4, -5.2, (q) => solid(q, [[-0.6, 0], [-0.6, -1.3, 0.6, -1.3], [2.6, -1.2, 2.6, 0]], darker(NOSE, k), null, T))); }
    const pts = [[-8, -0.6], [-8.6, -4.4, -4.4, -4.6], [0, -5, 4, -4.6], [8, -4.4, 10.4, -2.4], [10.6, -0.8, 8.6, -0.6], [5, 0.4, 1, 0], [-0.4, 0.8], [-2, 0], [-3.6, 0.8], [-5, 0], [-6.6, 0.4], [-8, -0.6]];
    solid(g, pts, VELVET, (q) => fur(q, [[-5, -2], [-2.4, -1.4]])); snout(g, 10.4, -2, true);
    leg(g, bent([-2, -2.6], [-2.4, -5.2], [-1.8, -6.4]), 1.7, 1.4, VELVET, { root: 1, like: boxOf(pts) }); spade(g, -1.6, -7.2, -1.75, NOSE); return;
  }
  const [back, blow] = states(state);
  const [up, s, m] = [-lift * 2, step * 1.5, back ? -0.8 : blow ? 1.4 : 0];
  const hind = (x, c, k) => { leg(g, bent([x + 0.6 + m * 0.5, -4.6 + up], [x + 1.8, -2.4], [x, -0.9]), 2.1, 1, c); sole(x, k); };
  const [near, far] = back ? [[[-4.8, -19], -1.95, [-5.6, -13]], [[9.4, -18.4], -1.1, [8.4, -13.4]]] : blow ? [[[7.8, -3.6], 0.3, [4.4, -4]], [[10.2, -5], 0.2, [7.6, -5.6]]] : [[[4.8 + s * 0.5, -2.9], 0.12, [2.6, -3.6]], [[8.2 - s * 0.5, -3.2], 0.1, [6, -4.2]]];
  hind(-1.4 - s, darker(VELVET, 0.36), darker(NOSE, 0.4));
  moved(g, m, back ? up : 0, (b) => { leg(b, bent([4, -8.4], far[2], far[0]), 2, 1.6, darker(VELVET, 0.34)); spade(b, ...far[0], far[1], darker(NOSE, 0.28)); });
  leg(g, curve([-7.6 + m, -5 + up], [-10.4, -6], [-11.6, -8.4 + step * 0.5], 8), 0.7, 0.34, NOSE);
  hind(-6 + s, VELVET, NOSE);
  // body and head are one piece
  const pts = [[-7.6, -4], [-9, -10.4, -5, -12.2], [-5.4, -14.4], [-2.8, -13.4], [-1.8, -15.6], [0.4, -13.8], [2.2, -15.6], [3.6, -13.4], [7.4, -14, 10, -11.6], [12.4, -10.4, 12.6, -9], [12.4, -7.6, 10.4, -7.4], [8.4, -6.8, 7, -5.6], [5, -2.6, -1, -2.6], [-6, -2.2, -7.6, -4]];
  turn(g, back ? -0.16 : blow ? 0.1 : 0, -4, -3, (h) => moved(h, m, up, (b) => {
    solid(b, pts, VELVET, (q) => { fur(q, [[-6, -9], [-3.6, -11], [-4.4, -6.4], [-0.4, -11], [3.4, -11]]); soft(q, -2, -2.4, 7, 1.2, 0.3); }, { ...N, w: 0.5, edge: 0.4 });
    snout(b, 12.6, -9);
    leg(b, bent([-0.8, -7.4], near[2], near[0]), 2.3, 1.7, VELVET, { root: 1.4, like: boxOf(pts) }); spade(b, ...near[0], near[1], NOSE);
  }));
}

// ---------- Bonecaller: a vulture in mourning, who wears the bones of the dead ----------

const PLUME = '#74595e';
const NECK = '#ea846c';
const GHOST = '#fff0a0';
function caller(g, { step = 0, lift = 0, state = 'rest' }) {
  const head = (b, open, dead) => {
    turn(b, open * 0.6, 1, 0.8, (h) => solid(h, [[0.6, 0.4], [4.6, 1, 7, 2.6], [4, 2.6, 0.6, 1.9]], darker('#ffc860', 0.24), null, T));
    solid(b, [[1.6, -1.8], [6, -1.8, 8.6, 1.2], [8.8, 2.6, 8, 3.8], [7, 1.6, 4.4, 1.2], [1.6, 1]], '#ffc860', (q) => line(q, [[3.6, -0.6], [5, -0.3]], 0.3, darker('#ffc860', 0.5)));
    solid(b, [[-2.4, 0.4], [-2.6, -3, 0, -3], [2.6, -2.9, 2.6, 0], [2.4, 1.8, 0.4, 1.8], [-1.8, 2, -2.4, 0.4]], NECK, (q) => soft(q, 0, 2, 3, 1, 0.4));
    if (dead) cross(b, 0.6, -0.6, 0.5); else { glow(b, 0.7, -0.7, 2, '255,236,130', 0.8); eye(b, 0.7, -0.6, 0.84, { color: GHOST }); }
    // half a skull for a cap
    solid(b, [[-2.8, -0.6], [-3.2, -4.6, 0.2, -4.6], [3, -4.6, 3, -1.8], [1.4, -2.2], [0.6, -1.7], [-0.6, -2.3], [-1.6, -0.6]], BONE, (q) => { q.fillStyle = INK; q.fill(ellipse(0.2, -3.4, 0.62, 0.56)); q.fill(ellipse(2, -3.3, 0.46, 0.5)); }, T);
    horn(b, [-1.6, -4], [-3.4, -4.8], [-3, -7], 0.62, BONE, 2);
  };
  const rib = (h, x, y, l, a) => turn(h, a, x, y, (q) => solid(q, limbOf(curve([x, y], [x - 2.4, y - l * 0.6], [x + 0.2, y - l], 8), (t) => 0.84 * (1 - t * 0.85)), BONE, null, T));
  if (state === 'dead') {
    for (const y of [-1.2, -2.6]) { leg(g, [[-7, y], [-11, y + 0.4]], 0.7, 0.5, '#d99a4a'); solid(g, [[-10.8, y - 0.2], [-12.4, y - 1.4], [-11.9, y - 0.2], [-13, y + 0.5], [-10.8, y + 1]], '#d99a4a', null, T); }
    rib(g, -4, -3.6, 4.8, -0.7); rib(g, -1.2, -4.2, 5.2, -0.4);
    solid(g, [[-10.4, -0.2], [-8.6, -2.6], [-6, -4.6, -2, -5], [3, -5, 3.4, -1.4], [3.2, 0], [-4, 0.4], [-6.6, -0.6], [-10.4, -0.2]], PLUME, (q) => { soft(q, -2, 0, 8, 2, 0.4); for (const x of [-6, -3.4, -0.8]) line(q, [[x + 1.6, -3.2], [x - 0.8, -0.8]], 0.3, lighter(PLUME, 0.3)); });
    leg(g, bent([2.4, -2.4], [4.6, -3], [6.4, -1.8]), 1.2, 1, NECK); moved(g, 7.6, -2, (h) => turn(h, 0.06, 0, 0, (q) => { q.scale(0.86, 0.86); head(q, 0.1, true); })); return;
  }
  const [back, blow] = states(state);
  const [up, s] = [-lift * 3, step * 1.9];
  const claw = (x, c) => { for (const d of [-0.4, 0.9]) solid(g, [[x + d - 0.6, 0], [x + d - 0.4, -0.9], [x + d + 0.8, -0.8], [x + d + 1.9, 0]], c, null, T); };
  const YELLOW = '#d99a4a';
  leg(g, bent([1, -5 + up], [0.2 - s * 0.3, -2.8 + up * 0.5], [1 - s, -0.7]), 0.9, 0.5, darker(YELLOW, 0.35)); claw(1 - s, darker(YELLOW, 0.35));
  leg(g, bent([-1.4, -5 + up], [-2.2 + s * 0.3, -2.8 + up * 0.5], [-1.2 + s, -0.7]), 1, 0.55, YELLOW); claw(-1.2 + s, YELLOW);
  turn(g, back ? -0.1 : blow ? 0.16 : 0, 0, -5, (h) => moved(h, 0, up, (b) => {
    for (const [x, y, l, a] of [[-5, -11.4, 6.8, -0.5], [-1.8, -13.8, 7.6, -0.16]]) rib(b, x, y + 1, l, a); // ribs of the dead, tied to his back
    if (back) solid(b, [[1.4, -10], [4.4, -13, 6.6, -17.6], [7.8, -21, 10.4, -22.6], [10.4, -20.4], [12.6, -20.6], [11.6, -18], [13.4, -17], [11.4, -14.8], [12, -13], [7, -8.4, 2, -8]], darker(PLUME, 0.26), (q) => { for (const [x, y] of [[9.6, -21], [11.4, -18.6], [11, -15]]) line(q, [[4.6, -10.4], [x, y]], 0.32, darker(PLUME, 0.55)); }, N); // the far wing: he calls them up
    solid(b, [[-9.6, -2.6], [-7.2, -4.4], [-7, -10, -3.4, -13], [1, -16, 3.8, -12.4], [5.4, -8, 2.4, -5], [0, -3.4, -4, -4.4], [-6.4, -2.4], [-7, -3.4], [-9.6, -2.6]], PLUME, (q) => { soft(q, -1, -4, 7, 2, 0.4); q.fillStyle = lighter(PLUME, 0.12); q.fill(ellipse(2.6, -7.6, 2.4, 3.4)); });
    // the neck: bare, in one curve out of a ruff
    const [nx, ny, bx, by] = back ? [6.6, -21, 5.6, -14] : blow ? [8.6, -10.6, 7, -15.4] : [5.8, -16.6 + step * 0.3, 7.4, -11.6];
    leg(b, curve([2, -12], [bx, by], [nx, ny], 10), 1.7, 1.35, NECK);
    solid(b, [[-1.6, -12.6], [-1, -15.6], [0.6, -14.4], [2, -15.8], [2.8, -13.8], [4.8, -14.2], [4.4, -12], [6.2, -11.2], [4.6, -9.8], [5.2, -7.8], [3, -8.8], [1.6, -8], [1.6, -10.4], [-0.4, -10.6], [-0.4, -12], [-1.6, -12.6]], '#f0dfbc', (q) => { for (const [x, y, u, v] of [[0.6, -13.4, 0.4, -12], [2.4, -12.6, 2.2, -10.8], [3.8, -11.4, 3.2, -9.8]]) line(q, [[x, y], [u, v]], 0.28, darker('#f0dfbc', 0.42)); }, T); // the ruff
    moved(b, nx, ny, (q) => turn(q, back ? -0.35 : blow ? 0.34 : 0.12, 0, 0, (r) => head(r, back ? 1 : blow ? 0.1 : 0.2)));
    // the near wing hangs like a cloak, or is spread to call
    const wing = back ? [[-1, -7.6], [0.4, -11, -3.4, -13], [-6, -16.4, -7.4, -22.4], [-9.4, -20.6], [-11, -21.6], [-11.4, -18.8], [-13.8, -18.6], [-12.8, -15.8], [-14.4, -14.4], [-12, -12.4], [-12.4, -10.8], [-8, -7.6, -1, -7.6]] : [[-5.4, -10.8], [-2.6, -13.4, 0, -11], [1.4, -7.4, 0.6, -3.8], [-0.6, -4.8], [-1.6, -2.4], [-3, -4.2], [-4.4, -1.6], [-5.6, -3.6], [-7.6, -1.4], [-7.6, -6.4, -5.4, -10.8]];
    solid(b, wing, lighter(PLUME, 0.12), (q) => { if (back) for (const [x, y] of [[-8.4, -20], [-11.4, -17.4], [-12.2, -13.4]]) line(q, [[-3.4, -9.6], [x, y]], 0.32, darker(PLUME, 0.5)); else for (const x of [-5, -3, -1]) line(q, [[x + 1.2, -9.4], [x - 0.2, -4.6]], 0.34, darker(PLUME, 0.5)); }, { ...N, edge: 0.55, shine: 0.72 });
  }));
}

// ---------- Scorpion: hurls rocks of lava with its tail ----------

const RUSTY = '#d8643a';
const DARKRED = '#8a3a30';
function scorpion(g, { step = 0, lift = 0, state = 'rest' }) {
  const rock = (h, x, y, r) => { glow(h, x, y, r * 1.8, '255,120,40', 0.55); solid(h, [[x - r * 1.1, y + r * 0.5], [x - r * 0.9, y - r * 0.4], [x - r * 0.3, y - r * 0.6], [x + r * 0.1, y - r * 1.15], [x + r * 0.8, y - r * 0.8], [x + r * 1.2, y + r * 0.1], [x + r * 0.7, y + r * 0.9], [x - r * 0.5, y + r]], '#6a5452', (q) => { crack(q, [[x - r, y + r * 0.3], [x - r * 0.4, y + r * 0.1], [x - r * 0.1, y + r * 0.4], [x + r * 0.5, y], [x + r * 1.2, y + r * 0.2]], 0.46); crack(q, [[x + r * 0.5, y], [x + r * 0.4, y - r * 0.6]], 0.36); }, { ...B, edge: 0.6 }); };
  /** One of its tail's rings after another along a curve, thinner towards the end; it is one piece underneath. */
  const tail = (h, pts) => { leg(h, pts, 2.4, 1.4, DARKRED, { w: 0.5 }); const n = 5; for (let i = 0; i < n; i++) { const at = Math.round(((i + 0.55) / n) * (pts.length - 1)); const [x, y] = pts[at]; const [p, q] = [pts[Math.max(0, at - 1)], pts[Math.min(pts.length - 1, at + 1)]]; const r = 2.9 - i * 0.28; held(h, [x, y], Math.atan2(q[1] - p[1], q[0] - p[0]), (k) => solid(k, [[-1.7, -r * 0.8], [0, -r * 1.12, 1.7, -r * 0.92], [2.2, 0, 1.7, r * 0.92], [0, r * 1.12, -1.7, r * 0.8], [-1.1, 0, -1.7, -r * 0.8]], RUSTY, null, N)); } };
  const pincer = (h, x, y, a, c, open) => held(h, [x, y], a, (q) => { turn(q, open, 1, 0.4, (k) => solid(k, [[0.4, 0.2], [3.6, 0.2, 6, 1.6], [4.2, 2.8, 0.6, 1.9]], darker(c, 0.2), null, N)); solid(q, [[-1.6, 0], [-1.4, -2.8, 1.6, -2.7], [5, -2.4, 6.4, 0.6], [4, -0.2, 2.4, 0.7], [0.6, 2, -1.6, 0]], c, null, N); });
  const face = (h, dead) => { if (dead) { cross(h, 7.6, -4.2, 0.5); } else { eye(h, 7.6, -5.2, 0.95); eye(h, 9.9, -5.1, 0.74, { brow: -0.4 }); } for (const [x, d] of [[8, 0.2], [10, 0.1]]) tooth(h, x, -2.4 + d, 0.4, 1.3); };
  if (state === 'dead') { // flat, legs in the air
    pincer(g, 8.6, -3.6, -0.5, darker(RUSTY, 0.3), 0.4);
    tail(g, curve([-7, -1.8], [-12, -2.2], [-16, -1.2], 12)); part(g, [[-16.6, -2.2], [-19, -1.6], [-19.4, 0], [-17, -0.4]], '#f0c878', T);
    for (const [x, d] of [[-5.4, -1.2], [-2.4, -0.4], [0.8, 0.5], [3.8, 1.2]]) leg(g, bent([x, -2.6], [x + d, -6.6], [x + d * 0.3, -7.6]), 0.75, 0.36, DARKRED);
    solid(g, [[-7.8, -0.4], [-8, -4.2, -3, -4], [3, -4.2, 8, -3.6], [10.4, -3, 10, -0.4], [1, 0.3, -7.8, -0.4]], RUSTY, (q) => { soft(q, 0, 0, 10, 1.6, 0.4); for (const x of [-4.4, -1, 2.4]) line(q, [[x, -4.4], [x + 0.6, 0]], 0.4, darker(RUSTY, 0.5)); }); pincer(g, 10, -1.6, 0.12, RUSTY, 0.4); cross(g, 7.8, -2.2, 0.5); return;
  }
  const [back, blow] = states(state);
  const [up, s] = [-0.8 - lift * 1.6, step * 1.4];
  const walk = (x, d, c) => leg(g, bent([x, -3.4 + up], [x + 0.4 + x * 0.24 + d * 0.4, -5.8 + up * 0.5], [x + 0.6 + x * 0.4 + d, -0.3], 0.3), 0.85, 0.36, c);
  const dark = darker(DARKRED, 0.25);
  for (const [i, x] of [-5, -2.2, 0.6, 3.4].entries()) { g.save(); g.translate(1.4, -0.7); walk(x, i % 2 ? s : -s, dark); g.restore(); }
  moved(g, 0, up, (b) => {
    leg(b, bent([6, -4.6], [9.4, -7.6], [11.4, -6.6]), 1, 0.8, dark); pincer(b, 12.4, -6.6, blow ? 0 : -0.2, darker(RUSTY, 0.3), blow ? 0.1 : 0.4);
    const pts = back ? curve([-7, -5], [-19, -3], [-19.6, -17], 14) : blow ? curve([-7, -5], [-17, -24], [0, -24], 14) : curve([-7, -5], [-19, -13], [-9.6, -23.4 + step * 0.3], 14);
    const [ex, ey] = pts.at(-1);
    if (!blow) rock(b, ex + 3.2, ey - 1.4, 3.6);
    tail(b, pts);
    // two claws at the end hold the rock
    const grip = (a, side) => held(b, [ex, ey], a, (h) => solid(h, [[-1, -1.1 * side], [2.6, -2.8 * side, 5.4, -0.6 * side], [2.8, -1.2 * side, 0.8, 0.8 * side]], '#f0c878', null, T));
    if (blow) { grip(0.5, 1); grip(0.6, -1); } else { grip(-0.95, 1); grip(0.55, -1); }
    part(b, oval(ex, ey, 1.5, 1.4, 14), RUSTY, N);
    solid(b, [[-9, -3.6], [-8.8, -7.4, -4, -7.4], [2, -7.8, 7, -7.4], [11, -6.8, 11, -3.8], [10.6, -1.9, 6, -2], [-2, -1.6, -7, -2], [-8.8, -2.2, -9, -3.6]], RUSTY, (q) => { soft(q, 0, -1.6, 11, 1.8, 0.45); for (const x of [-5.6, -2.4, 0.8, 4]) { line(q, curve([x, -8], [x + 1.4, -4.6], [x, -1.4], 7), 0.5, darker(RUSTY, 0.52)); line(q, curve([x + 0.6, -8], [x + 2, -4.6], [x + 0.6, -1.4], 7), 0.24, lighter(RUSTY, 0.4)); } }, { ...N, w: 0.5, edge: 0.4 });
    solid(b, [[5, -2.4], [3.8, -8, 7.4, -8.2], [12, -8, 12, -4], [11.6, -1.4, 5, -2.4]], lighter(RUSTY, 0.12), null, N); face(b);
  });
  for (const [i, x] of [-6, -3.2, -0.4, 2.6].entries()) walk(x, i % 2 ? -s : s, DARKRED);
  moved(g, 0, up, (b) => { leg(b, bent([5, -3.6], [8.6, -0.9], [12, -2.4]), 1.2, 0.9, DARKRED, { root: 0.8 }); pincer(b, 13, -2.8, blow ? -0.1 : 0.05, lighter(RUSTY, 0.05), blow ? 0.05 : 0.42); });
}

// ---------- Salamander: black and yellow, with a sail of fire ----------

const PITCH = '#54363a';
const AMBER = '#ffb52c';
function salamander(g, { step = 0, lift = 0, state = 'rest' }) {
  const blots = (q, list) => { q.fillStyle = PITCH; for (const [x, y, r, k] of list) q.fill(ellipse(x, y, r, r * k)); };
  const sail = (h, k) => {
    const tips = [[-8.4, -8.6], [-6.4, -13.4], [-2.6, -17], [1.6, -16.4], [4.4, -12]].map(([x, y]) => [x, -5 + (y + 5) * k]);
    solid(h, [[-9.4, -4.6], tips[0], [-7.4, tips[0][1] - 0.4, ...tips[1]], [-4.6, tips[1][1] - 0.2, ...tips[2]], [-0.6, tips[2][1] + 1.8, ...tips[3]], [2.4, tips[3][1] + 2.6, ...tips[4]], [5.4, -5]], '#7a3038', (q) => { for (const [i, t] of tips.entries()) { line(q, [[-6.8 + i * 2.6, -4.4], t], 1.1, '#e0602a'); line(q, [[-6.8 + i * 2.6, -4.4], t], 0.6, '#ffd84a'); } });
    for (const [x, y] of tips) turn(h, x * 0.05, x, y, (q) => fang(q, x, y + 0.5, 0.42, 1.8, '#ffd84a'));
  };
  const head = (b, open, dead) => {
    turn(b, open * 0.55, 0, 0.4, (h) => { solid(h, [[-1.4, 0], [3.6, 0.8, 7, 0.4], [7.6, 1.6, 6, 2], [2, 2.4, -1.4, 1.8]], lighter(AMBER, 0.5), null, N); for (const x of [3.2, 5, 6.4]) fang(h, x, 0.7, 0.34, 1); });
    if (open > 0.3) { b.fillStyle = '#6a1a1c'; b.fill(shape([0, 0.2], [6.4, 0.3], [5.6, 0.3 + open * 3], [0.6, 1.6])); }
    solid(b, [[-3.2, 1], [-3.6, -2.8, 0, -3.4], [2.6, -3.8, 3.8, -2.4], [6.8, -2, 8, -0.8], [8.2, 0.4, 7, 0.5], [3, 0.8, 0.6, 1.6], [-1.8, 2, -3.2, 1]], AMBER, (q) => blots(q, [[-0.6, -2.6, 1.2, 0.5], [5.4, -1.5, 1, 0.45]]));
    for (const x of [2.8, 4.6, 6.4]) tooth(b, x, 0.4, 0.34, 1.05);
    if (dead) cross(b, 2.4, -1.6, 0.56); else eye(b, 2.4, -1.7, 0.9, { color: '#fff3b0' });
    b.fillStyle = INK; b.fill(ellipse(7.2, -0.7, 0.26, 0.2));
  };
  const toes = (x, c) => { for (const t of [0, 1]) solid(g, [[x + 0.2 + t, 0], [x + 0.4 + t, -0.8], [x + 2 + t, 0]], c, null, T); };
  const back0 = [[-7.8, -3.6], [-7.4, -6.6, -3, -6.8], [2.6, -7.4, 6.6, -6.2], [8, -3.6, 6, -2.4], [1, -1.2, -3.6, -1.5], [-7, -1.6, -7.8, -3.6]];
  if (state === 'swim') { // only his back and the sail stick out of the lava; he bobs with the step
    moved(g, -2, 2.7 + step * 0.4, (h) => {
      sail(h, 1); solid(h, [[-12.4, 1], [-10.4, -5.6, -2, -6], [5.4, -6.2, 8.2, 1]], AMBER, (q) => blots(q, [[-5, -4.4, 1.4, 0.5], [-0.8, -5, 1.6, 0.45], [3, -4.4, 1.2, 0.5]]));
      solid(h, [[8.2, 1], [7.8, -5.4, 10, -6], [12, -6, 12.6, -4.6], [16, -4.4, 16.4, 1]], AMBER, (q) => blots(q, [[14, -3.7, 0.9, 0.5]])); eye(h, 10.9, -4.5, 0.9, { color: '#fff3b0' });
    });
    return;
  }
  if (state === 'dead') {
    solid(g, limbOf(curve([-6, -1.4], [-11, -2.4], [-15, -0.5], 10), (q) => 1.5 * (1 - q * 0.8)), AMBER, (q) => blots(q, [[-9.4, -1.9, 1, 0.5]]));
    moved(g, 0, 2.6, (h) => sail(h, 0.5)); const pts = [[-7.6, -0.4], [-7.8, -3.4, -3, -3.6], [2.4, -3.8, 5.4, -2.6], [5.4, 0, 3, 0], [-5, 0.3, -7.6, -0.4]]; solid(g, pts, AMBER, (q) => blots(q, [[-4.6, -2, 1.3, 0.55], [-0.6, -2.6, 1.2, 0.5], [2.6, -1.2, 1, 0.6]]));
    leg(g, bent([-4.6, -1.6], [-5.6, -0.6], [-3.4, -0.5]), 0.95, 0.6, AMBER, { root: 0.8, like: boxOf(pts) }); toes(-4, PITCH);
    moved(g, 6.4, -1.8, (h) => turn(h, 0.08, 0, 0, (q) => head(q, 0.12, true))); return;
  }
  const [back, blow] = states(state);
  const [up, s, m] = [-lift * 1.4, step * 2, back ? -1.6 : blow ? 3 : 0];
  const foot = (x, d, c, o) => { leg(g, bent([x + m * 0.8, -3.4 + up], [x - 1.4 + d * 0.5 + m * 0.4, -1.6], [x + 0.6 + d, -0.6]), 1.2, 0.66, c, o); toes(x + d, darker(PITCH, o ? 0 : 0.3)); };
  foot(-2.6, -s, darker(AMBER, 0.36)); foot(5.6, s, darker(AMBER, 0.36));
  moved(g, m, up, (b) => {
    const tail = curve([-6, -4], [-12.4 - m * 0.5, -1], [-15.6, -5.4 - step * 0.8], 12);
    solid(b, limbOf(tail, (q) => 2.1 * (1 - q * 0.86)), AMBER, (q) => blots(q, [[-8.4, -3.2, 1.1, 0.55], [-11.4, -3, 0.9, 0.5], [-13.8, -4, 0.7, 0.6]]));
    sail(b, 1 + step * 0.02 + (back ? 0.06 : 0));
    solid(b, back0, AMBER, (q) => { q.fillStyle = lighter(AMBER, 0.5); q.fill(shape([-7, -1], [-1, -2.9, 7, -2.6], [7, 0], [-7, 0])); blots(q, [[-5.2, -5.4, 1.4, 0.5], [-1.4, -5.8, 1.7, 0.45], [2.8, -5.6, 1.4, 0.5], [0.8, -4, 0.7, 0.6], [-3.4, -3.8, 0.6, 0.6]]); });
    moved(b, 8.4, -5.6 + (back ? -0.8 : blow ? 0.4 : step * 0.2), (q) => turn(q, back ? -0.18 : blow ? 0.1 : 0.04, 0, 0, (r) => head(r, back ? 1 : blow ? 0.1 : 0.45)));
  });
  foot(-5.4, s, AMBER, {}); foot(3.2, -s + (blow ? 2 : 0), AMBER, { root: 0.8, like: boxOf(back0) });
}

/** Every ordinary devil by its name in ENEMIES. */
export const MOBS = { imp, hound, mite, brute, raider, bomber, shaman, winged, brood, digger, caller, risen, scorpion, salamander };
