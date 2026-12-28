// The bosses of the last waves and the champions of wave 10, in the paint of the towers. Game units, feet on 0,0, looking right, heads towards -y.
// js/creatures.js paints every pose of them once. A pose: `step` -1..1 and `lift` 0..1 while walking, `state` 'rest', 'back', 'blow', 'special', 'after' (only Bellymaw: he swallows) or 'dead'.
import { STEEL, BRASS, part, oval, limb, limbOf, rooted, bent, curve, rivet, soft } from './craft.js';
import { INK, bend, darker, lighter, ellipse, shape, ink, line, glow } from './paint.js';

const BOLD = { w: 0.75, edge: 0.6 };
const FINE = { w: 0.5, edge: 0.34 };
/** A solid part, and what is painted on it without running over its edge. */
function solid(g, pts, color, inside, o = BOLD) {
  const path = part(g, pts, color, o);
  if (inside) { g.save(); g.clip(path); inside(g); g.restore(); g.save(); g.lineWidth = o.w; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke(path); g.restore(); }
  return path;
}
const turn = (g, a, x, y, draw) => { g.save(); g.translate(x, y); g.rotate(a); g.translate(-x, -y); draw(g); g.restore(); };
const horn = (g, from, mid, to, w, color) => {
  const pts = curve(from, mid, to, 9);
  solid(g, limbOf(pts, (q) => w * (1 - q * 0.96)), color, (h) => { for (const i of [1, 2, 3, 4, 5]) { const [x, y] = pts[i]; line(h, [[x - w, y + w * 0.35], [x, y - w * 0.1], [x + w, y + w * 0.35]], 0.3, darker(color, 0.42)); } }, FINE);
};
const claw = (g, x, y, w, h, color, lean = 0) => part(g, [[x - w, y], [x - w * 0.8 + lean * 0.4, y - h * 0.7, x + lean, y - h], [x + w * 0.9 + lean * 0.3, y - h * 0.5, x + w, y]], color, { w: 0.42, edge: 0.24, shine: 0.8 });
const crack = (g, pts, w = 0.7) => { line(g, pts, w * 1.9, '#a8321c'); line(g, pts, w, '#ff8a2a'); line(g, pts, w * 0.4, '#ffe08a'); };
const BONE = '#ead9b4';

// ---------- Bellymaw: a fat toad, more mouth than body ----------

const HIDE = '#935428';
const PALE = '#dba56c';
const wart = (g, x, y, r, hot) => { if (hot) glow(g, x, y, r * 3, '255,120,40', 0.5); part(g, oval(x, y, r, r * 0.82, 12), hot ? '#ff8f35' : lighter(HIDE, 0.22), { w: 0.4, edge: 0.28, shine: 0.75 }); };
const toes = (g, x, y, k, color) => { for (const d of [-2.6, 0, 2.6]) { part(g, oval(x + d * k, y - 1.1 * k, 1.7 * k, 1.25 * k, 12), color, { w: 0.5, edge: 0.32 }); claw(g, x + (d + 1.5) * k, y, 0.7 * k, 1.5 * k, BONE, 1.2 * k); } };
function bellymawWhole(g, { step = 0, lift = 0, state = 'rest' } = {}) {
  const dead = state === 'dead'; // sunk into himself, the eyes shut, the tongue on the ground
  if (dead) { g.save(); g.scale(1.1, 0.66); }
  const full = state === 'after'; // somebody is on the way down
  const gape = { back: 0.16, blow: 0.3, special: 0.46 }[state] ?? 0;
  const squat = state === 'back' ? 1.6 : -lift * 1.6;
  const reach = state === 'blow' ? 4 : 0;
  // the far legs
  solid(g, limbOf(curve([12, -9], [17, -7], [14 - step * 4 + reach, -4]), (q) => 4.2 - q * 1.4), darker(HIDE, 0.34)); toes(g, 15.6 - step * 4 + reach, -2.6, 0.95, darker(HIDE, 0.34));
  toes(g, -5 + step * 3.4, -2.6, 1, darker(HIDE, 0.36));
  g.save(); g.translate(reach * 0.4, squat);
  // the back
  solid(g, [[-20, -4], [-26, -12, -20, -20], [-14, -29, -3, -29], [8, -29.6, 12, -22], [16, -12, 12, -4], [0, -1, -20, -4]], HIDE, (h) => {
    soft(h, -10, -2, 20, 9, 0.5);
    for (const [x, y, r] of [[-17, -14, 3.4], [-9, -25, 4], [-4, -17, 3], [-13, -20, 2.6]]) { h.fillStyle = darker(HIDE, 0.2); h.fill(ellipse(x, y, r * 1.2, r)); }
  });
  for (const [x, y, r, hot] of [[-19.6, -15.6, 1.7, 0], [-16.4, -21.4, 2.1, 1], [-11, -26, 1.6, 0], [-6, -24, 1.4, 1], [-14, -15.4, 1.3, 0], [-5.4, -29, 1.9, 0]]) wart(g, x, y, r, hot);
  for (const [x, y, a, c] of [[-13.4, -23, -2.1, STEEL], [-9, -27, -1.75, '#8a5a34']]) turn(g, a, x, y, (h) => { line(h, [[x, y], [x + 9, y]], 1.2); line(h, [[x, y], [x + 9, y]], 0.66, '#9a6a3c'); if (c === STEEL) part(h, [[x + 8.4, y - 1.5], [x + 9.4, y - 0.5], [x + 9.4, y + 0.5], [x + 8.4, y + 1.5]], c, { w: 0.36, edge: 0.2 }); else line(h, [[x + 9, y - 0.5], [x + 10, y + 0.2]], 0.4); }); // what others left in him
  // the lower half of the mouth, with the belly under it
  const jaw = 1 + gape * 5;
  if (gape) { // into the throat
    solid(g, [[-5, -16], [2, -24 - gape * 26, 21, -20 - gape * 20], [27, -14, 24, -8 + jaw], [8, -5, -5, -16]], '#4a1420', (h) => { glow(h, 6, -13, 11, '255,110,30', 0.95); h.fillStyle = '#c23a4c'; h.fill(shape([-2, -12], [8, -16, 24, -11 + jaw], [22, 0, 4, -4])); });
  }
  if (state === 'special') licked(g, curve([3, -10], [14, -17], [TONGUE_ROOT[0], TONGUE_ROOT[1]], 8)); // its root; `tongue` goes on from there
  solid(g, [[-7, -15], [-3, -13.4 + jaw * 0.3, 8, -12.6 + jaw], [17, -12.2 + jaw, 24.4, -14.6 + jaw * 0.9], [29.6, -7, 23.6, -2.6], [14, 1.6, 0, -0.8], [-11, -3, -7, -15]], PALE, (h) => {
    soft(h, 6, 1, 21, 6, 0.42);
    for (const k of [0, 1, 2]) line(h, [[-7, -10 + k * 3], [6, -7.4 + jaw * 0.6 + k * 2.7], [18, -7.4 + jaw * 0.6 + k * 2.5], [28, -10.4 + jaw * 0.6 + k * 3]], 0.4, darker(PALE, 0.32));
    for (const [x, y] of [[-3, -8], [2, -4.6], [20, -5.4], [15, -3]]) { h.fillStyle = darker(PALE, 0.16); h.fill(ellipse(x, y, 1.1, 0.8)); }
  });
  for (const [x, s] of [[3, 1], [8.6, 0.8], [14.2, 1.15], [19.4, 0.8], [23, 1]]) claw(g, x, -12.4 + jaw * 0.85 - (x > 21 ? 1.4 : 0), 1.25 * s, 3.9 * s, BONE, 0.3);
  if (full) { // a bulge in his throat, a glow in the belly
    solid(g, [[2, -13], [4, -17, 13, -16.4], [27, -16, 30.6, -8], [30, 1.4, 17, 1.2], [3, 1, 2, -13]], lighter(PALE, 0.12), (h) => { soft(h, 17, 2, 14, 5, 0.4); glow(h, 16, -6, 11, '255,120,40', 0.75); for (const [a, b] of [[8, 0], [15, 0.6], [22, 0]]) line(h, curve([a, -13], [a + 2.4, -7], [a, -1 + b], 6), 0.5, darker(PALE, 0.3)); });
  }
  { // the near front leg, its shoulder tucked under the cheek
    const fx = 5 + step * 4.4 + reach * 1.6;
    g.save(); g.translate(-reach * 0.4, -squat);
    limb(g, bent([-0.6, -12.4 + squat], [5.4 + (fx - 5) * 0.4, -9 + squat], [fx + 0.6, -3], 0.7), (q) => 5 - q * 1.8, HIDE, { inside: (h) => { for (const [x, y, q] of [[0.6, -11 + squat, 1.2], [4, -8 + squat, 0.9]]) { h.fillStyle = darker(HIDE, 0.22); h.fill(ellipse(x, y, q * 1.3, q)); } } });
    toes(g, fx + 1.4, 0, 1.1, HIDE);
    g.restore();
  }
  if (dead) { g.save(); g.scale(1 / 1.1, 1 / 0.66); licked(g, curve([21, -11.4], [36, -10.6], [35.6, -1.6], 12), 4); part(g, oval(35.4, -1, 3.4, 1.8, 14), TONGUE, FINE); g.restore(); }
  // the upper half: head, eyes and horns, all on one piece
  turn(g, -gape + (full ? -0.05 : 0), -6, -16, (h) => {
    horn(h, [15.4, -25], [22, -30], [18.6, -38], 2.4, darker(BONE, 0.16));
    part(h, oval(17, -26, 3.7, 3.6, 18), darker(HIDE, 0.18), BOLD); if (dead || full) line(h, [[15.4, -25.6], [18, -24.6], [20.4, -25.6]], 0.8); else { ink(h, ellipse(18, -25.8, 2.3, 2.4), '#ffc83a', 0.5); h.fillStyle = INK; h.fill(ellipse(19, -25.6, 0.62, 1.9)); } // the far eye
    solid(h, [[-8, -17], [-7, -26, 3, -27.6], [14, -28, 21, -22.4], [26.4, -19, 25.4, -14.6], [17, -12.8, 8, -13.4], [-2, -14, -8, -17]], lighter(HIDE, 0.06), (q) => {
      soft(q, 8, -11.4, 21, 5, 0.42);
      for (const [x, y, r] of [[0, -21, 3], [14, -22.6, 2], [6, -18, 2]]) { q.fillStyle = darker(HIDE, 0.18); q.fill(ellipse(x, y, r * 1.3, r * 0.8)); }
    });
    line(h, [[-6.6, -16.6], [-1, -14.9], [8, -14.6], [17, -14], [25, -15.6]], 0.5, lighter(HIDE, 0.42)); // the lip
    for (const x of [6, 11.4, 17]) if (gape) turn(h, Math.PI, x, -13.4, (q) => claw(q, x, -13.4, 1.1, 3.2, BONE));
    for (const [x, y] of [[21.4, -20], [23.4, -19]]) { h.fillStyle = INK; h.fill(ellipse(x, y, 0.62, 0.42)); }
    for (const [x, y, r, hot] of [[-3.4, -20.6, 1.4, 1], [0.6, -17.8, 0.9, 0], [15, -19.6, 1, 0], [1.6, -24, 1, 0]]) wart(h, x, y, r, hot);
    horn(h, [3.6, -27.4], [-6.6, -31], [-5, -41.5], 2.9, BONE);
    part(h, oval(8.6, -27, 4.7, 4.5, 20), lighter(HIDE, 0.06), BOLD); // the near eye under its heavy lid
    if (dead) { line(h, [[6, -29], [11.6, -24.4]], 1.1); line(h, [[11.6, -29], [6, -24.4]], 1.1); } else if (full) line(h, [[5.4, -26.4], [8.8, -25], [12.6, -26.4]], 1); else { ink(h, ellipse(9.8, -26.5, 3.1, 3.2), '#ffc83a', 0.55); h.fillStyle = '#ffe890'; h.fill(ellipse(8.9, -25.4, 1.5, 1.5)); h.fillStyle = INK; h.fill(ellipse(11, -26.3, 0.85, 2.5)); h.fillStyle = '#fff'; h.fill(ellipse(10, -27.7, 0.6)); }
    if (!dead) solid(h, [[4, -28], [5.4, -32.6, 10, -31.8], [13.8, -31, 14, -26.4], [9, -29.4, 4, -28]], darker(HIDE, 0.1), null, { w: 0.6, edge: 0.4 });
  });
  // the near hind leg grows out of the back
  rooted(g, [-24, -18, 0, 2], [-17, -15], [-13.4, -7.6], (l) => solid(l, [[-19, -3], [-24, -12, -15, -14.6], [-6, -16, -4.6, -8], [-4, -2, -9, -1], [-16, 0, -19, -3]], lighter(HIDE, 0.04), (h) => { soft(h, -11, 0, 10, 5, 0.45); for (const [x, y, r] of [[-15, -10, 1.6], [-10, -11.6, 1.1]]) { h.fillStyle = darker(HIDE, 0.22); h.fill(ellipse(x, y, r * 1.3, r)); } }));
  g.restore();
  toes(g, -11 - step * 3.4, 0, 1.15, HIDE);
  if (dead) g.restore();
}

const TONGUE = '#d8485a';
const TONGUE_ROOT = [25, -15.4];
const SHRINK = { maw: 0.94, widow: 0.92, warlord: 0.8 };
/** Where the tongue leaves the mouth of Bellymaw, as he stands in his 'special' pose. */
export const MOUTH = TONGUE_ROOT.map((v) => v * SHRINK.maw);
function licked(g, pts, w = 4.2) { // open at both ends, so that one piece goes on where the other stops
  g.save(); g.lineJoin = 'round'; g.lineCap = 'butt';
  for (const [dx, dy, wide, color] of [[0, 0, w + 1.5, INK], [0, 0, w, darker(TONGUE, 0.22)], [-0.2, -0.5, w * 0.68, TONGUE], [-0.3, -w * 0.24, w * 0.16, '#ffb3b4']]) { g.lineWidth = wide; g.strokeStyle = color; g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x + dx, y + dy)); g.stroke(); }
  g.restore();
}
/** The tongue from `from` to the waist of whom it catches at `to`. `victim(g)` paints them with the waist on 0,0; the tongue goes around them. */
export function tongue(g, from, to, victim) {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const long = Math.hypot(dx, dy);
  const d = Math.sign(dx) || 1;
  licked(g, bend([from[0] - d * 0.4, from[1] - 0.06], [from[0] + d * long * 0.3, from[1] + long * 0.045], [from[0] + dx * 0.7, from[1] + dy * 0.7 - long * 0.16], [to[0] - d * 1.6, to[1] + 0.4], 18)); // it leaves the mouth the way its root points
  g.save(); g.translate(...to); g.scale(d, 1);
  if (victim) { g.save(); g.scale(d, 1); victim(g); g.restore(); }
  const coil = (y, w) => licked(g, curve([-3.6, y - 0.9], [0.4, y + 2.4], [3.9, y - 1.1], 8), w);
  if (victim) coil(1.4, 1.9);
  solid(g, victim ? [[2.6, -1.4], [4.4, -2.8, 5.6, -1.4], [6, 0.6, 4.2, 0.9], [2.8, 0.6, 2.6, -1.4]] : [[-3, -2.4], [1, -4.6, 4.6, -2.4], [6, 0.4, 3, 2.6], [-1, 3.4, -3, 2.2]], TONGUE, (h) => { h.fillStyle = '#ffb3b4'; h.fill(ellipse(victim ? 4 : 1, victim ? -1.3 : -2.4, 0.9, 0.5)); }, FINE);
  g.restore();
}

// ---------- Cinder Widow: a great glowing belly on eight thin legs, in a crown and a torn veil ----------

const COAL = '#5c443e';
const VEIL = '#8a2c40';
const EMBER = '#ff9a3c';
/** One leg in one swing from the hip over the knee to the ground; `a` and `b` pull it up. It gets thinner, with rings of embers and a hot tip. */
function spiderLeg(g, hip, a, b, foot, w, color, root = 0) {
  const pts = bend(hip, a, b, foot, 22);
  limb(g, pts, (q) => w * (1.04 - q * 0.62 - Math.max(0, q - 0.86) * 2.1), color, { w: 0.62, edge: 0.42, root, inside: (h) => {
    for (const q of [0.36, 0.66]) { const i = Math.round(q * 22); h.lineCap = 'butt'; h.lineWidth = w * 0.95; h.strokeStyle = darker(color, 0.45); h.beginPath(); h.moveTo(...pts[i - 1]); h.lineTo(...pts[i + 1]); h.stroke(); h.lineWidth = w * 1.4 * 1.6; h.strokeStyle = '#ff8a2a'; const [[ax, ay], [bx, by]] = [pts[i - 1], pts[i + 1]]; const m = [(ax + bx) / 2, (ay + by) / 2]; const n = Math.hypot(bx - ax, by - ay) || 1; const [ux, uy] = [((bx - ax) / n) * 0.42, ((by - ay) / n) * 0.42]; h.beginPath(); h.moveTo(m[0] - ux, m[1] - uy); h.lineTo(m[0] + ux, m[1] + uy); h.stroke(); }
    h.lineCap = 'round'; line(h, pts.slice(19), w * 0.9, EMBER);
  } });
}
/** Her mark: an eye of embers that never shuts. */
function emberEye(g, x, y, k) {
  g.save(); g.translate(x, y); g.scale(k, k);
  for (const [a, b] of [[-6, -9.4], [-2, -11.4], [2.6, -11.4], [6.6, -9]]) line(g, [[a * 0.8, -5.6], [a, b]], 1.1, '#ff8a2a');
  ink(g, shape([-9.4, 0], [-4, -7.4, 1, -6.8], [6, -6, 9.4, 0.6], [4, 7.2, -1, 6.6], [-6, 6, -9.4, 0]), '#ffb347', 0.8, '#7a2414');
  g.fillStyle = '#fff0b0'; g.fill(ellipse(-0.6, -0.4, 4.6, 4.2)); ink(g, ellipse(0, 0, 1.7, 5.2), '#5a1c14', 0.4, '#7a2414'); g.fillStyle = '#fff'; g.fill(ellipse(-2.4, -2.4, 0.9));
  g.restore();
}
/** A round web, or a torn one, on any points around `hub`. */
function web(g, hub, at, tears = 0, w = 0.5) {
  const to = ([x, y], k) => [hub[0] + (x - hub[0]) * k, hub[1] + (y - hub[1]) * k];
  const thread = (pts, t) => { line(g, pts, t + 0.9, INK); line(g, pts, t, '#fff3dc'); };
  const kept = (i) => i >= [0, 4, 7][tears]; // it comes off from one side
  at.forEach((p, i) => { if (kept(i)) thread([hub, p], w * 1.5); });
  for (const k of [0.36, 0.68, 1]) at.forEach((p, i) => { if (!kept(i)) return; const q = at[(i + 1) % at.length]; thread(curve(to(p, k), to([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], k * 0.86), to(q, k), 5), w); });
  part(g, oval(...hub, w * 3.2, w * 2.8, 12), EMBER, { w: 0.45, edge: 0.3 });
}
/** Her net on its way to a tower, `r` wide. */
export const net = (g, r) => { glow(g, 0, 0, r * 1.5, '255,130,40', 0.5); web(g, [0, 0], Array.from({ length: 9 }, (_, i) => [Math.cos(i * 0.698) * r, Math.sin(i * 0.698) * r * 0.8]), 0, 0.5); };
/** Her web over a tower; `tears` of three are torn. */
export function webbed(g, tears = 0) {
  glow(g, 0, -6, 21, '255,120,40', 0.35);
  web(g, [0.6, -5.4], [[-3, -19], [4, -19.6], [10, -13.6], [13.6, -4], [14, 5.4], [5, 8.6], [-6, 8.4], [-14, 5], [-13, -4], [-9, -13]], tears, 0.85);
  if (tears) for (const p of [[[10, -13], [14, -9], [12.6, -4]], [[13.6, 0], [17, 3], [15, 7]]]) { const pts = curve(...p, 6); line(g, pts, 1.6, INK); line(g, pts, 0.8, '#fff3dc'); } // loose ends
}
function widowWhole(g, { step = 0, lift = 0, state = 'rest' } = {}) {
  const far = darker(COAL, 0.42);
  const near = darker(COAL, 0.1);
  if (state === 'dead') { // on her back, the legs curled in
    for (const [x, d] of [[-3, -1], [8, 1]]) spiderLeg(g, [x, -8], [x + d * 7, -20], [x + d * 10, -27], [x - d * 1, -25], 1.9, far);
    for (const [x, d] of [[-6, -1], [0, -1], [6, 1], [11, 1]]) spiderLeg(g, [x, -7], [x + d * 6, -18], [x + d * 8, -25], [x - d * 2, -22], 2.1, near);
    solid(g, [[-26, -3], [-27, -15, -14, -16], [-2, -16, 0, -5], [0, 0, -5, 0], [-22, 0, -26, -3]], COAL, (h) => { soft(h, -12, 0, 15, 5, 0.5); crack(h, [[-24, -4], [-21, -9], [-17, -13]], 0.7); emberEye(h, -11, -7.4, 0.62); });
    solid(g, [[1, -11], [-3, -4], [-6, -0.6], [-1, -1.6], [1.6, 0.6], [4, -2], [7.6, -10.6]], VEIL, null, FINE);
    solid(g, [[-2, -3], [-2, -11, 6, -11], [13, -11, 13, -3], [12, 0, 0, 0]], darker(COAL, 0.06));
    solid(g, [[10, -4], [11, -12, 18, -12], [25, -11, 25, -4], [24, 0, 18, 0], [11, 0, 10, -4]], lighter(COAL, 0.08), (h) => soft(h, 18, 1, 9, 4, 0.4));
    for (const x of [15.6, 21]) { line(g, [[x - 1.2, -6.4], [x + 1.2, -4]], 0.6); line(g, [[x + 1.2, -6.4], [x - 1.2, -4]], 0.6); }
    solid(g, [[25, 0], [23.4, -5.6], [26.4, -3.4], [28, -7], [30, -3.6], [33, -5.8], [32.4, 0]], BRASS, null, FINE);
    return;
  }
  const rear = { rest: 0, back: -0.13, blow: 0.12, special: -0.16 }[state];
  const up = -lift * 1.4;
  const [high, down] = [state === 'back' || state === 'special', state === 'blow'];
  const s = step * 2.6;
  // the far legs
  spiderLeg(g, [2, -15 + up], [-8, -30], [-29, -30], [-28 + s, -6], 1.9, far);
  spiderLeg(g, [5, -14 + up], [0, -20], [-4, -18], [-3 - s, -6], 1.8, far);
  spiderLeg(g, [9, -14 + up], [14, -18], [19, -16], [19 + s, -5.6], 1.8, far);
  if (high) spiderLeg(g, [12, -17 + up], [25, -22], [37, -20], [39, -33], 1.9, far);
  else spiderLeg(g, [12, -15 + up], down ? [26, -40] : [22, -30], down ? [44, -38] : [35, -31], down ? [40, -5] : [32 - s, -6], 1.9, far);
  turn(g, rear, 4, -8, (b) => {
    b.save(); b.translate(down ? 3.4 : 0, up);
    glow(b, -13, -26, 21, '255,110,30', 0.4);
    part(b, [[-24, -22.4], [-29, -21.4, -31.4, -16.4], [-27, -15, -22, -15.4]], darker(COAL, 0.25), FINE); // where the thread comes from
    solid(b, [[1, -20], [1, -33, -9, -38], [-20, -41, -26.6, -31], [-31, -22, -24, -15], [-15, -9.6, -5, -12.6], [1, -15, 1, -20]], COAL, (h) => {
      soft(h, -12, -10, 20, 9, 0.6);
      for (const q of [[[-27, -24], [-23, -27], [-22.6, -33]], [[-23, -27], [-19.4, -25.6]], [[-7, -37], [-5.6, -31], [-7.6, -27.6]], [[-5.6, -31], [0, -28]], [[-20, -14], [-16.4, -18], [-10, -15.4], [-3, -18.6]], [[-14, -40], [-14.4, -36]]]) crack(h, q, 0.8);
      glow(h, -13.4, -26, 10, '255,150,40', 0.7);
      emberEye(h, -13.4, -26.4, 1);
      h.fillStyle = 'rgba(255,240,225,.28)'; h.fill(shape([-26, -28], [-24, -36, -16, -38], [-22, -34, -23.6, -26.6]));
    });
    solid(b, [[-2, -15], [-1, -23, 7, -23.4], [15, -23, 15, -15], [14, -8.6, 6, -8.8], [-1, -9, -2, -15]], lighter(COAL, 0.06), (h) => { soft(h, 6, -8, 11, 5, 0.5); });
    b.restore();
  });
  // the near front leg comes from behind her face, or it would hide it
  if (high) spiderLeg(g, [12, -15 + up], [21, -22], [21, -36], [27, -45], 2.3, near);
  else spiderLeg(g, [12, -13 + up], down ? [22, -38] : [20, -26], down ? [38, -36] : [30, -27], down ? [34, 0] : [27 + s, 0], 2.3, near);
  spiderLeg(g, [3, -12 + up], [-5, -20], [-19, -21], [-20 - s, 0], 2.3, near, 3.5);
  spiderLeg(g, [6, -11 + up], [1, -18], [-10, -17], [-11 + s, 0], 2.3, near, 3.5);
  spiderLeg(g, [9, -11 + up], [12, -15], [10, -8], [9 - s, 0], 2.2, near, 3);
  turn(g, rear, 4, -8, (b) => {
    b.save(); b.translate(down ? 6 : 0, up + (down ? 1.4 : 0));
    solid(b, [[15, -28], [5, -30, 1, -23], [-1, -17, -5, -12], [-0.6, -13], [0, -8.4], [3.6, -12.4], [6, -8], [8.6, -13], [13, -18]], VEIL, (h) => { for (const q of [[[11, -27], [5, -24], [0, -13]], [[12, -25], [7, -20], [5, -11]]]) { line(h, q, 0.55, darker(VEIL, 0.45)); line(h, q.map(([x, y]) => [x - 0.7, y - 0.4]), 0.34, lighter(VEIL, 0.35)); } }, FINE);
    const open = state === 'rest' ? 0 : 1.6;
    for (const [x, d] of [[21, 1], [16, 0]]) { // the jaws
      solid(b, [[x - 2.8, -13], [x + 2.8, -13.4], [x + 3.2 + open * 0.4, -9], [x + 0.4, -7], [x - 2.6, -8.6]], d ? darker(COAL, 0.25) : lighter(COAL, 0.1), null, FINE);
      part(b, limbOf(curve([x + 1 + open * 0.3, -8.6], [x + 3.6 + open, -4.4], [x - 1.4 + open * 1.4, -1.6], 8), (q) => 1.5 * (1 - q * 0.94)), EMBER, { w: 0.46, edge: 0.28, shine: 0.8 });
    }
    solid(b, [[9, -18], [8.4, -27, 17, -27.4], [26.6, -27, 27, -18.6], [27, -11.6, 18, -11.2], [9.6, -11.4, 9, -18]], lighter(COAL, 0.12), (h) => { soft(h, 18, -10, 11, 4, 0.5); h.fillStyle = 'rgba(255,240,225,.24)'; h.fill(shape([10.6, -19], [11, -25, 16, -25.6], [12.8, -23, 12.4, -18.6])); });
    for (const [x, y, r] of [[17, -17.6, 2.9], [23.4, -17.8, 2.3], [12.4, -20.8, 1.3], [15.8, -22.6, 1.25], [20.4, -23, 1.15], [24.2, -22.4, 0.95]]) { glow(b, x, y, r * 2.2, '255,150,40', 0.5); ink(b, ellipse(x, y, r, r * 1.05), '#ffb63a', 0.46); b.fillStyle = '#fff3c0'; b.fill(ellipse(x - r * 0.25, y - r * 0.3, r * 0.45)); if (r > 2) { b.fillStyle = INK; b.fill(ellipse(x + r * 0.35, y + r * 0.1, r * 0.28, r * 0.66)); } }
    line(b, [[13, -20.6], [19.6, -19.4]], 1.2); line(b, [[21.6, -19.6], [26, -20.8]], 1.1); // a hard brow
    solid(b, [[10.6, -25], [8, -32], [12.2, -29.4], [13.4, -36], [16.6, -30.4], [19.4, -37.4], [21, -30.2], [25.4, -34.6], [24.6, -28.4], [27.8, -30], [25.6, -24.4], [18, -27.4, 10.6, -25]], BRASS, null, { w: 0.6, edge: 0.42, shine: 0.85 });
    for (const [x, y] of [[13.4, -27.6], [18.2, -28.6], [22.8, -27.6]]) { glow(b, x, y, 2.2, '255,80,30', 0.6); ink(b, ellipse(x, y, 0.85, 0.95), '#f0482a', 0.32); b.fillStyle = '#ffd0a0'; b.fill(ellipse(x - 0.3, y - 0.3, 0.3)); }
    b.restore();
  });
  if (state === 'special') { glow(g, 33, -39, 13, '255,140,50', 0.6); web(g, [33, -38.6], [[27, -45], [34, -47.6], [40, -43], [39, -33], [32.6, -29.6], [27.4, -35]], 0, 0.6); } // the net between her two front legs
}

// ---------- the Warlord: four arms, two cleavers and a drum ----------

const RED = '#b8352f';
const HAIR = '#2f2226';
function cleaver(g, [x, y], a) {
  turn(g, a, x, y, (h) => {
    line(h, [[x - 3.4, y], [x + 7, y]], 2); line(h, [[x - 3.4, y], [x + 7, y]], 1.2, '#7a4d2c'); for (const k of [-2, -0.6, 2.4, 4]) line(h, [[x + k, y - 0.6], [x + k + 0.7, y + 0.6]], 0.42, '#c49a62');
    solid(h, [[x + 6, y + 2], [x + 5.4, y - 3.4], [x + 11, y - 6.8, x + 19, y - 5.2], [x + 17.4, y - 1.6], [x + 18.6, y + 3.6], [x + 12, y + 2.4], [x + 10.6, y + 3.8], [x + 9, y + 2.2]], '#8d94a4', (q) => { line(q, [[x + 6, y - 3.2], [x + 11, y - 5.4], [x + 19, y - 4.6]], 1.7, '#e8edf4'); line(q, [[x + 9, y + 0.8], [x + 12, y - 0.6]], 0.36, '#5b6170'); line(q, [[x + 13, y + 0.6], [x + 15.4, y - 1.6]], 0.36, '#5b6170'); }, { w: 0.65, edge: 0.45, shine: 0.85 });
    for (const k of [7.4, 9.6]) rivet(h, x + k, y - 0.8, 0.5, BRASS);
  });
}
const fist = (g, [x, y], color, a = 0) => turn(g, a, x, y, (h) => { part(h, oval(x, y, 2.9, 2.6, 14), color, { w: 0.6, edge: 0.4 }); for (const k of [-1.2, 0, 1.2]) line(h, [[x + 0.5, y + k], [x + 2.3, y + k]], 0.4, darker(color, 0.5)); });
/** An arm in one piece with a leather band around the wrist; with `root` it grows out of the body behind it. */
function limb4(g, from, elbow, to, color, w = 3.5, root = 0) {
  limb(g, bent(from, elbow, to), (q) => w * (1.1 - q * 0.32), color, { root });
  const [dx, dy] = [to[0] - elbow[0], to[1] - elbow[1]];
  const at = (q) => [elbow[0] + dx * q, elbow[1] + dy * q];
  const n = Math.hypot(dx, dy) || 1; const [ux, uy] = [(-dy / n) * w, (dx / n) * w];
  const [a, b] = [at(0.52), at(0.86)];
  part(g, [[a[0] - ux, a[1] - uy], [a[0] + ux, a[1] + uy], [b[0] + ux * 0.95, b[1] + uy * 0.95], [b[0] - ux * 0.95, b[1] - uy * 0.95]], '#5a4038', { w: 0.5, edge: 0.34 });
  for (const s of [-0.5, 0.4]) rivet(g, (a[0] + b[0]) / 2 + ux * s, (a[1] + b[1]) / 2 + uy * s, 0.5, BRASS);
}
const stick = (g, hand, end) => { line(g, [hand, end], 1.7); line(g, [hand, end], 1, BONE); part(g, oval(...end, 2, 1.8, 12), BONE, { w: 0.5, edge: 0.34 }); };
function warlordWhole(g, { step = 0, lift = 0, state = 'rest' } = {}) {
  if (state === 'dead') { // face down over his burst drum
    turn(g, 0.5, 6, -9, (d) => { d.translate(-0.5, -3.4); solid(d, [[-5, -17], [16, -17], [16, -3], [-5, -3]], '#8a4a28', (h) => { for (let i = 0; i < 6; i++) line(h, [[-5 + i * 3.6, -17], [-3.2 + i * 3.6, -4], [-1.4 + i * 3.6, -17]], 0.6, '#f0d9a8'); }); solid(d, oval(5.5, -17.4, 11.4, 4, 24), BRASS); ink(d, ellipse(5.5, -17.6, 9.6, 3), '#f0d9a8', 0.5); d.fillStyle = '#2a1512'; d.fill(shape([-1, -17.4], [3, -19.2], [5, -18], [10, -19.4], [11, -17], [6, -15.8], [2, -16.6])); }); // his drum, burst
    solid(g, [[-25, 0], [-26, -7, -18, -7], [-12, -7.6], [-9, 0]], darker(RED, 0.2)); solid(g, [[-16, 0], [-17, -13, -4, -14], [9, -14, 11, -5], [11, 0]], RED, (h) => { soft(h, -3, 1, 16, 6, 0.5); line(h, [[-12, -9], [-4, -7], [6, -9]], 0.6, darker(RED, 0.5)); });
    solid(g, [[9, 0], [8, -9, 15, -10], [22, -9, 22, -2], [21, 0]], lighter(RED, 0.04)); horn(g, [14, -9], [22, -15], [28, -9], 2.4, BONE); line(g, [[16, -4.4], [18.6, -5.4]], 0.7); claw(g, 20.6, -1, 0.9, 2.8, BONE);
    limb(g, bent([-5, -9], [-13, -3.6], [-20.6, -2.4]), (q) => 3 - q * 0.6, RED, { root: 5 }); cleaver(g, [-24, -2], 3.1); return;
  }
  const blow = state === 'blow';
  const back = state === 'back';
  const drums = state === 'special';
  const bob = -lift * 1.5 + (back ? 0.8 : 0);
  // legs
  const legs = [[5.4, blow ? 4 : step * 3.6, darker(RED, 0.34)], [-5.4, blow ? -2.6 : -step * 3.6, darker(RED, 0.08)]];
  for (const [x, d, c] of legs) {
    solid(g, limbOf(curve([x, -11 + bob], [x + d * 0.7 + 1.4, -6], [x + d, -1.8]), (q) => 5 - q * 1.6), c);
    g.save(); if (x > 0) g.translate(0, -2.4); // the far foot stands further back
    solid(g, [[x + d - 4, 0], [x + d - 4.2, -3.8], [x + d + 1, -4.6], [x + d + 6.6, -2.4, x + d + 6.4, 0]], darker('#5a4038', x > 0 ? 0.25 : 0), null, FINE); part(g, [[x + d + 3.4, 0], [x + d + 3.2, -2.6], [x + d + 7.4, 0]], '#8d94a4', FINE); g.restore();
  }
  g.save(); g.translate(0, bob); if (blow) turnIn(g, 0.12); if (back) turnIn(g, -0.08);
  for (const [x, a, h] of [[-9, -0.3, 23], [-3, -0.1, 26]]) turn(g, a, x, -26, (q) => { // the torn banners on his back
    line(q, [[x, -22], [x, -26 - h * 0.86]], 1.7); line(q, [[x, -22], [x, -26 - h * 0.86]], 0.95, '#8a5a34'); const y = -26 - h * 0.8;
    solid(q, [[x - 0.4, y], [x - 9.6, y - 1 + step], [x - 8.4, y + 4], [x - 11.4, y + 7.4 + step], [x - 7.6, y + 8], [x - 8, y + 12.6], [x - 4, y + 9.6], [x - 0.4, y + 11]], '#e09a2c', (p) => { for (const k of [2.6, 4.8, 7]) line(p, [[x - k, y + 2.6], [x - k - 1, y + 7.4]], 0.8, '#5a2018'); }, FINE); claw(q, x, y - 1, 1, 3.6, BONE);
  });
  // the far arms
  const hands = {
    rest: { U: [[20.6, -27], [22.6, -35 - step], -1.15], u: [[-19.4, -26], [-20.4, -34.6 + step], -1.95], L: [[20.6, -17], [15.6, -23.4 - step * 1.4]], l: [[-14.6, -15], [-4.6, -19.6 + step * 1.6]] },
    back: { U: [[19, -36], [13, -45], -2.1], u: [[-18.4, -34], [-15.4, -44], -2.5], L: [[20.6, -17], [15.8, -24]], l: [[-14.8, -16], [-5, -20]] },
    blow: { U: [[21, -25], [28.6, -20], 0.45], u: [[-5, -22], [14, -16], 0.62], L: [[20.6, -17], [16.4, -22.6]], l: [[-14.6, -15], [-8, -19]] },
    special: { U: [[21.4, -24], [27.4, -17.4], 0.5], u: [[-20, -23], [-25, -15.4], 2.6], L: [[22, -26], [22.6, -36]], l: [[-17, -26], [-15.6, -37]] },
  }[state];
  const dark = darker(RED, 0.3);
  { const [e, h, a] = hands.U; cleaver(g, h, a); limb4(g, [10.6, -30], e, h, dark, 3.4); fist(g, h, dark, a); }
  // the trunk
  solid(g, [[-12.6, -11], [-16.4, -22, -13, -30], [-9, -37, 1, -36.6], [11, -36.6, 13.6, -29.6], [16, -20, 12, -11], [0, -7, -12.6, -11]], RED, (h) => {
    soft(h, 0, -8, 17, 8, 0.5);
    for (const q of [[[-9.6, -24], [-4, -21.4], [1.6, -23.4], [7, -21.4], [11.4, -24]], [[1.6, -31], [1.6, -23.6]], [[-6, -16.6], [1, -15], [8, -16.6]]]) { line(h, q, 0.7, darker(RED, 0.42)); line(h, q.map(([x, y]) => [x + 0.4, y + 0.7]), 0.36, lighter(RED, 0.3)); }
    for (const y of [-29, -26.6]) line(h, [[-12, y], [-8.4, y + 1.6], [-5.4, y + 0.6]], 0.9, '#f0dcc0'); // war paint
  });
  // belt and cloth
  solid(g, [[-13, -12.6], [0, -8.6, 13, -12.6], [13, -8.4], [0, -4.6, -13, -8.4]], '#5a4038', null, FINE); for (const x of [-10, -6, 6.6, 10.4]) rivet(g, x, -9.8 + (1 - Math.abs(x) / 13) * 2.6, 0.72, BRASS);
  solid(g, [[-6, -7.4], [6, -7.4], [7, -2], [3.6, -3.6], [0.6, 0.6], [-2.4, -3], [-6.6, -1]], '#e09a2c', (h) => line(h, [[-5, -5.6], [0, -4.6], [5.6, -5.6]], 0.7, '#5a2018'), FINE);
  { // the drum on his belly
    line(g, [[-11, -30], [-5, -22], [-6.6, -17]], 2.3); line(g, [[-11, -30], [-5, -22], [-6.6, -17]], 1.4, '#7a5236'); line(g, [[12, -30], [13, -23], [15.4, -17]], 2.3); line(g, [[12, -30], [13, -23], [15.4, -17]], 1.4, '#7a5236');
    solid(g, [[-7.6, -17.4], [16.4, -17.4], [18, -11, 14.4, -5.4], [4.4, -1, -5.6, -5.4], [-9.2, -11, -7.6, -17.4]], '#8a4a28', (h) => {
      for (let i = 0; i < 7; i++) { const x = -7 + i * 3.8; line(h, [[x, -15], [x + 1.9, -4], [x + 3.8, -15]], 0.6, '#f0d9a8'); }
      soft(h, 12, -6, 10, 9, 0.4);
    });
    solid(g, [[-6.8, -7.6], [4.4, -2.6, 15.6, -7.6], [15, -5], [4.4, -0.2, -6.2, -5]], BRASS, null, FINE);
    solid(g, oval(4.4, -17.4, 12.6, 4.6, 26), BRASS, null, BOLD); const skin = ellipse(4.4, -17.7, 10.8, 3.6); ink(g, skin, '#f0d9a8', 0.5); g.save(); g.clip(skin); soft(g, 9, -16, 8, 3, 0.3); if (drums) { glow(g, 4, -18, 11, '255,120,40', 0.9); for (const r of [3, 6, 9]) { g.strokeStyle = '#e0602a'; g.lineWidth = 0.6; g.stroke(ellipse(2, -17.7, r, r * 0.33)); } } g.restore();
  }
  { const [e, h] = hands.L; const end = drums ? [30, -45] : [7, -21.6]; limb4(g, [10.6, -24], e, h, dark, 2.8, 4); stick(g, h, end); fist(g, h, darker(RED, 0.2), 2.8); } // over the drum from the far side
  // the head
  const nod = blow ? 1.4 : 0;
  g.save(); g.translate(nod, nod * 0.6);
  horn(g, [11.4, -40], [20.6, -45], [20, -34.6], 2.6, darker(BONE, 0.16));
  solid(g, [[0, -31], [-2.4, -41, 5, -43.6], [13.4, -44.4, 14.6, -37], [15.8, -33], [14, -28.6], [7, -26.4, 2, -28.4]], lighter(RED, 0.05), (h) => { soft(h, 7, -26.4, 9, 4, 0.45); line(h, [[2.6, -43], [4.6, -37.6]], 0.9, '#f0dcc0'); line(h, [[0.8, -41.6], [2.8, -36.6]], 0.9, '#f0dcc0'); });
  solid(g, [[1.6, -31.4], [7, -30, 15.4, -31.8], [16.8, -28, 13, -26], [7, -24, 2.6, -27]], lighter(RED, 0.12), null, { w: 0.6, edge: 0.4 }); // the jaw
  if (drums) { ink(g, shape([3.6, -31.4], [9, -32.4, 15, -31.8], [14.6, -26.6, 9.4, -25.8], [4.4, -26, 3.6, -31.4]), '#4a1420', 0.6); g.fillStyle = '#d8485a'; g.fill(ellipse(9.4, -27.2, 3, 1.1)); } else line(g, [[3.4, -30.6], [8, -29.6], [15.2, -31]], 0.8); // he roars to the beat
  for (const [x, s] of [[5.8, 1], [13.6, 0.95]]) claw(g, x, -29.4, 1.2 * s, 4.2 * s, BONE, 0.2);
  for (const [x, r] of [[7.6, 1.5], [12.6, 1.25]]) { glow(g, x, -35.4, 3, '255,190,50', 0.7); ink(g, ellipse(x, -35.4, r, r * 0.85), '#ffd23f', 0.4); g.fillStyle = INK; g.fill(ellipse(x + 0.5, -35.3, 0.42, 0.6)); }
  line(g, [[4.4, -38.4], [9, -36.6]], 1.5); line(g, [[11.4, -36.6], [14.8, -37.8]], 1.3); g.fillStyle = INK; g.fill(ellipse(11.4, -32.9, 0.45, 0.4)); g.fill(ellipse(13.2, -33, 0.45, 0.4));
  solid(g, [[9.6, -43.6], [9, -50, 1, -50.4 + step * 0.5], [-7, -50.6, -10.4, -44 + step], [-6.6, -46.4, -4.4, -45], [-5.4, -43.4, -8, -40.4 + step], [-3, -43.4, 0, -42.4], [4, -45, 9.6, -43.6]], HAIR, (h) => { for (const k of [0, 2]) line(h, [[7 - k, -45.6 + k * 0.4], [1 - k, -48 + k], [-6, -45.6 + k]], 0.45, '#5d474c'); }, FINE); part(g, [[1.4, -44.4], [2.8, -49.4], [6.4, -49], [6.2, -44.6]], BRASS, { w: 0.5, edge: 0.32 });
  horn(g, [2.4, -39.6], [-8.4, -45], [-8, -32.6], 3, BONE);
  g.restore();
  // the near arms
  { // a shoulder plate of bone
    const [e, h, a] = hands.u; const arm = () => { if (!blow) cleaver(g, h, a); limb4(g, [-10.4, -30], e, h, lighter(RED, 0.04), 3.8, 4); if (blow) cleaver(g, h, a); fist(g, h, lighter(RED, 0.06), a); };
    { const [e2, h2] = hands.l; const end = drums ? [-22, -46] : [0.6, -21]; stick(g, h2, end); limb4(g, [-9.6, -21.6], e2, h2, RED, 3.1, 5); fist(g, h2, lighter(RED, 0.06), -0.6); }
    arm();
    solid(g, [[-17, -28], [-17.6, -35.4, -10, -35.8], [-4.4, -35.4, -5, -29.4], [-10, -30.6, -17, -28]], BONE, (q) => line(q, [[-16, -30], [-10, -32.4], [-5.4, -31.4]], 0.45, darker(BONE, 0.4)), { w: 0.62, edge: 0.44 }); for (const [x, y] of [[-14.6, -34], [-9.6, -35.4]]) claw(g, x, y + 0.6, 1.2, 4, BONE, -1);
  }
  g.restore();
}
function turnIn(g, a) { g.translate(0, -10); g.rotate(a); g.translate(0, 10); }

// ---------- the champions of wave 10 ----------

const BRISTLE = '#7a463a';
/** Tusker: a hell boar, all shoulder and tusks. He charges with his head down. */
function tuskerWhole(g, { step = 0, lift = 0, state = 'rest' } = {}) {
  const hoof = (x, c) => solid(g, [[x - 2.6, 0], [x - 2.4, -3], [x + 2, -3], [x + 3.6, 0]], c, null, FINE);
  if (state === 'dead') { // on his side
    solid(g, [[-20, -2], [-21, -13, -8, -14], [4, -17, 12, -11], [16, -4, 12, 0], [-16, 0, -20, -2]], BRISTLE, (h) => soft(h, -2, 1, 18, 5, 0.5));
    solid(g, [[-19, -4], [-22, -9], [-17.6, -9], [-20, -14], [-14, -11.6], [-12, -3], [-14, 0], [-19, 0]], HAIR, null, FINE);
    for (const [x, d] of [[-13, -3], [-7, 2], [3, -2]]) { limb(g, [[x, -6], [x + d - 2, -15]], (q) => 3.1 - q * 1.1, BRISTLE, { root: 5 }); part(g, [[x + d - 4, -15], [x + d - 3.6, -18.6], [x + d - 0.4, -18.6], [x + d, -15]], '#3a2a2c', FINE); }
    solid(g, [[8, -8], [10, -13, 17, -11], [26, -8, 28, -4], [28, 0, 22, 0], [10, 0], [7, -3, 8, -8]], lighter(BRISTLE, 0.08)); horn(g, [21, -4], [28, -8], [24, -14], 1.9, BONE); line(g, [[14, -7.4], [16.6, -5]], 0.7); line(g, [[16.6, -7.4], [14, -5]], 0.7);
    return;
  }
  const [back, blow] = [state === 'back', state === 'blow'];
  const up = -lift * 1.4;
  const s = step * 4;
  const dark = darker(BRISTLE, 0.34);
  // the far legs
  for (const [x, d] of [[-9, s], [11, -s + (blow ? 5 : 0)]]) { g.save(); g.translate(0, -3); limb(g, bent([x, -9 + up], [x + d * 0.4 + 1.2, -6 + up * 0.5], [x + d, -3]), (q) => 3.8 - q * 1.6, dark); hoof(x + d, '#2c2024'); g.restore(); }
  turn(g, back ? 0.06 : blow ? -0.1 : 0, -8, 0, (b) => {
    b.save(); b.translate(back ? -2.4 : blow ? 3.6 : 0, up);
    line(b, curve([-19, -17], [-26, -20], [-24.6, -12]), 2.2); line(b, curve([-19, -17], [-26, -20], [-24.6, -12]), 1.2, BRISTLE); solid(b, [[-26, -13], [-23, -13.4], [-22.6, -8], [-25, -9.4], [-27, -7]], HAIR, null, FINE); // the tail
    solid(b, [[-20, -11], [-22, -21, -12, -23.4], [-4, -31, 7, -29], [18, -26, 18.6, -15], [18, -6.4, 8, -5.6], [-6, -6.8, -14, -5.4], [-19, -6, -20, -11]], BRISTLE, (h) => {
      soft(h, -2, -4, 20, 7, 0.55);
      for (const [x, y] of [[-14, -17], [-9, -12], [-15, -11], [-4, -17], [-7, -21]]) line(h, [[x + 1.6, y - 1.2], [x, y], [x - 2, y + 1.6]], 0.5, darker(BRISTLE, 0.4));
    });
    solid(b, [[-15, -21.4], [-17, -27], [-11.4, -25.4], [-10.6, -31.6], [-5.4, -28], [-3, -35.6], [1.4, -30.4], [6, -36.6], [8.4, -30.4], [14.4, -34], [14, -27], [19.4, -28], [16, -21], [6, -27.6, -4, -25.6], [-9, -21, -15, -21.4]], HAIR, (h) => { for (const [x, y] of [[-10, -28], [-3, -31], [5.6, -32], [13, -30]]) { glow(h, x, y - 2.4, 4, '255,120,40', 0.8); } }, FINE); // the mane smoulders
    b.restore();
  });
  for (const [x, d, k] of [[-13.4, -s, 1.6], [5.6, s + (blow ? 6 : back ? -3 : 0), -1]]) { limb(g, bent([x + (back ? -2 : blow ? 3.4 : 0), -16.4 + up], [x + d * 0.35 - k, -7.6 + up * 0.5], [x + d, -3]), (q) => 5.8 - Math.min(1, q * 1.25) * 3.4, BRISTLE, { root: 3 }); hoof(x + d, '#3a2a2c'); }
  turn(g, back ? 0.06 : blow ? -0.1 : 0, -8, 0, (b) => {
    b.save(); b.translate(back ? -2.4 : blow ? 3.6 : 0, up);
    // a plate of bone on the shoulder
    solid(b, [[-3, -20], [-1, -26.6, 7, -25], [11.4, -21, 9, -14], [5, -11.6, 1, -13], [-3, -15, -3, -20]], BONE, (h) => { line(h, [[-1, -20], [3, -22.4], [7.6, -20]], 0.5, darker(BONE, 0.4)); line(h, [[0, -16], [3.4, -18], [7, -15.6]], 0.5, darker(BONE, 0.4)); }, { w: 0.62, edge: 0.44 });
    for (const [x, y] of [[-0.6, -23.6], [4, -25], [8.4, -23]]) claw(b, x, y, 1.3, 4, BONE, -1.4);
    turn(b, back ? 0.1 : blow ? -0.34 : -0.05, 14, -16, (h) => { // the head hangs low
      horn(h, [28, -8.4], [37, -6], [36, -17.4], 1.9, darker(BONE, 0.16));
      solid(h, [[10, -21], [15, -27.4, 22, -23], [30, -19, 34.6, -14.6], [37, -9, 32, -6.4], [22, -2.6, 14, -5.6], [8, -9, 10, -21]], lighter(BRISTLE, 0.08), (q) => { soft(q, 22, -3.6, 13, 4, 0.5); for (const y of [-17.4, -15.4]) line(q, [[26, y], [29.6, y + 1.2]], 0.46, darker(BRISTLE, 0.4)); });
      solid(h, [[13.6, -22], [9, -29.4], [17, -27], [19, -22.6]], darker(BRISTLE, 0.12), null, FINE); // the ear
      solid(h, oval(34, -10.6, 2.6, 4, 16), '#d08a72', null, { w: 0.6, edge: 0.4 }); for (const y of [-12, -9.4]) { h.fillStyle = INK; h.fill(ellipse(34.6, y, 0.6, 0.8)); }
      line(h, [[18, -7.6], [24, -6.4], [31, -7.6]], 0.8); // the mouth
      glow(h, 22, -16.6, 4, '255,190,50', 0.8); ink(h, ellipse(22, -16.6, 1.8, 1.5), '#ffd23f', 0.46); h.fillStyle = INK; h.fill(ellipse(22.6, -16.5, 0.5, 0.9)); line(h, [[18.4, -19.6], [24.6, -17.4]], 1.5);
      horn(h, [24, -6.4], [35.6, -1.4], [35, -17], 2.7, BONE); horn(h, [18.6, -6.6], [23.4, -4.4], [23.6, -11.4], 1.4, BONE);
    });
    b.restore();
  });
}

const HOOD = '#44302a';
const RUST = '#8a4e30';
const FLESH = '#c8693f';
const wood = (g, a, b, w) => { line(g, [a, b], w + 1.1); line(g, [a, b], w, '#8a5a34'); line(g, [[a[0], a[1] - w * 0.2], [b[0], b[1] - w * 0.2]], w * 0.3, '#c08a55'); };
/** His axe, held at x, y and pointing along `a`. */
function headAxe(g, [x, y], a, flip = 1) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(1, flip);
  wood(g, [-9, 0], [23, 0], 1.7);
  for (const k of [-5, -3.4, 3, 4.6]) line(g, [[k, -1.2], [k + 0.8, 1.2]], 0.5, '#e0b070');
  solid(g, [[15, -1.8], [14, -7, 8.6, -11.6], [16, -14.4, 25, -11.4], [23, -6, 21.4, -1.8]], STEEL, (h) => { soft(h, 18, -1, 9, 5, 0.4); line(h, [[8.8, -11.4], [16.4, -13.6], [24.8, -11.2]], 2, '#eef3f8'); line(h, [[13, -9.4], [16, -6]], 0.4, '#5b6170'); line(h, [[20.6, -8.8], [19, -5]], 0.4, '#5b6170'); }, { w: 0.7, edge: 0.46, shine: 0.85 });
  solid(g, [[15.4, 1.8], [18, 7.4], [21, 1.8]], darker(STEEL, 0.2), null, FINE); solid(g, [[14.4, -2.2], [22, -2.2], [22, 2.2], [14.4, 2.2]], '#5b6170', null, FINE); for (const k of [16.2, 20.2]) rivet(g, k, 0, 0.6, BRASS);
  g.restore();
}
/** The Headsman: a hunchback under a tall pointed hood, who drags an axe as long as he is tall. */
function headsmanWhole(g, { step = 0, lift = 0, state = 'rest' } = {}) {
  if (state === 'dead') { // face down, the hood fallen flat, the axe at his feet
    headAxe(g, [-12, -1.4], Math.PI, -1);
    solid(g, [[-24, 0], [-25, -6, -19, -6.6], [-10, -7], [-9, 0]], '#54382e'); solid(g, [[-14, 0], [-15, -15, -3, -16], [9, -15, 10, -4], [10, 0]], FLESH, (h) => { soft(h, -2, 1, 14, 5, 0.5); line(h, [[-9, -9], [-3, -12], [3, -9]], 0.7, darker(FLESH, 0.4)); });
    solid(g, [[-13, -5], [-4, -7.4, 6, -5], [6, -2], [-4, -4, -13, -2]], '#3f2c2a', null, FINE);
    solid(g, [[7, 0], [5, -10, 13, -11.4], [20, -12, 27, -5], [33, -1], [28, 0]], HOOD, (h) => line(h, [[10, -8], [18, -8.6], [27, -3.4]], 0.5, darker(HOOD, 0.5)));
    limb(g, bent([2.4, -10], [-5.4, -3.2], [5, -2.4]), (q) => 2.9 - q * 0.9, FLESH, { root: 4 }); return;
  }
  const [back, blow] = [state === 'back', state === 'blow'];
  const bob = -lift * 1.5 + (back ? 0.6 : 0);
  for (const [x, d, c] of [[4.6, blow ? 5 : step * 3.6, 0.3], [-4.8, blow ? -3 : -step * 3.6, 0]]) {
    g.save(); if (c) g.translate(0, -2.4); // the far foot stands further back
    solid(g, limbOf(curve([x, -9 + bob], [x + d * 0.6 + 1, -6], [x + d, -2]), (q) => 4.2 - q * 1.2), darker('#54382e', c));
    solid(g, [[x + d - 3.4, 0], [x + d - 3.6, -4.4], [x + d + 1.4, -4.8], [x + d + 6, -2.6, x + d + 5.8, 0]], darker('#3f2c2a', c), null, FINE); g.restore();
  }
  g.save(); g.translate(0, bob);
  // the axe: dragged behind him, swung up over the hood, brought down in front
  const [hand, a, far] = back ? [[-5, -45], -2.5, [6, -43]] : blow ? [[17, -15], 0.5, [22, -12.4]] : [[-14, -12 + step * 0.4], 2.72, [14.6, -17 + step]];
  if (!blow) headAxe(g, hand, a, -1);
  if (blow) turnIn(g, 0.14); if (back) turnIn(g, -0.08);
  limb4(g, [9, -25], back ? [22, -35] : blow ? [18.6, -21] : [16.6, -23], back ? far : blow ? [20, -13.6] : far, darker(FLESH, 0.3), 2.9); fist(g, back ? far : blow ? [20, -13.6] : far, darker(FLESH, 0.28), 0.6);
  // the hump and the belly
  solid(g, [[-10, -9], [-18, -17, -16.6, -27], [-14, -36.6, -3, -35.6], [9, -33, 11.6, -22], [13, -13, 10, -9], [0, -5.6, -10, -9]], FLESH, (h) => { soft(h, 0, -7, 15, 7, 0.5); for (const [x, y] of [[-12.6, -30], [-14, -25.6], [-13.6, -21]]) { line(h, [[x - 2, y + 1], [x + 0.6, y - 0.6], [x + 3, y + 0.6]], 0.8, darker(FLESH, 0.42)); } line(h, [[-9, -17], [-6, -14.6], [-2, -15.6]], 0.7, darker(FLESH, 0.42)); });
  solid(g, [[-3, -26], [7, -26], [11, -16, 9, -2.4], [6, -4.4], [2.6, -1.4], [-1, -4], [-4.6, -1.6], [-7.6, -4], [-7.6, -16, -3, -26]], '#74492f', (h) => { soft(h, 5, -4, 9, 8, 0.45); for (const [x, y, r] of [[-2, -12, 2], [4, -8, 1.5], [2, -17, 1.2]]) { h.fillStyle = 'rgba(70,14,16,.55)'; h.fill(ellipse(x, y, r * 1.3, r)); } line(h, [[-6, -8], [1, -6.6], [9, -8]], 0.5, '#3f2519'); }, FINE);
  solid(g, [[-11.8, -13.4], [0, -9.8, 11.8, -13.4], [11.6, -10], [0, -6.4, -11.4, -10]], '#3f2c2a', null, FINE); solid(g, [[-1, -11.6], [4.6, -11.8], [4.6, -7], [-1, -7]], BRASS, null, FINE); line(g, [[-7, -9], [-7.6, -4.6]], 0.7, '#e0c08a'); ink(g, ellipse(-7.8, -4, 1.4, 1.5), BRASS, 0.5);
  // the hood hangs forward from the hump; its long tip flops back
  solid(g, [[-3, -30], [-1, -41, 5, -44], [2, -50, -7, -52.6 + step * 0.6], [6, -54.6, 11, -46], [17.6, -39, 17.4, -29], [16.4, -21.6], [13, -24.6], [10, -19], [6.6, -23.4], [3, -19.6], [0, -24.4], [-3, -30]], HOOD, (h) => { soft(h, 8, -20, 12, 5, 0.5); line(h, [[7, -47], [9.6, -39], [9, -26]], 0.55, darker(HOOD, 0.5)); for (const y of [-44, -41]) line(h, [[7.2, y], [10, y + 0.4]], 0.55, '#d9b38a'); line(h, [[1.6, -40], [-0.4, -33]], 0.6, lighter(HOOD, 0.3)); });
  for (const [x, w] of [[7, 1.8], [13.2, 1.5]]) { ink(g, shape([x - w * 1.5, -34], [x, -35.6, x + w * 1.5, -33], [x + w, -30, x - w, -31]), '#1c1014', 0.4); glow(g, x + 0.2, -32.6, 3.6, '255,150,40', 0.8); g.fillStyle = '#ffd23f'; g.fill(ellipse(x + 0.3, -32.6, w * 0.66, w * 0.54)); }
  if (blow) headAxe(g, hand, a - 0.14);
  limb4(g, [-9, -26], back ? [-15.6, -36] : blow ? [3, -17] : [-15.6, -20], hand, FLESH, 3.4, 5); fist(g, hand, lighter(FLESH, 0.08), a);
  solid(g, [[-16, -23.4], [-17, -31, -9.6, -31.6], [-3.6, -31, -4, -25], [-9.6, -26.4, -16, -23.4]], RUST, (q) => line(q, [[-14.8, -26], [-9.6, -28.2], [-4.6, -27.2]], 0.5, lighter(RUST, 0.45)), { w: 0.62, edge: 0.44 }); for (const x of [-12, -7.6]) rivet(g, x, -28.8, 0.7, BRASS);
  g.restore();
}

const ASH = '#7a5a4c';
const flame = (g, x, y, w, h, lean) => { for (const [k, c] of [[1, '#e0502a'], [0.66, '#ff9a34'], [0.34, '#ffe08a']]) { const p = shape([x - w * k, y], [x - w * k * 0.9 + lean * 0.3 * k, y - h * 0.5 * k, x + lean * k, y - h * k], [x + w * k + lean * 0.4 * k, y - h * 0.4 * k, x + w * k, y]); if (k === 1) ink(g, p, c, 0.6); else { g.fillStyle = c; g.fill(p); } } };
/** One of his heads, the neck at 0,0, looking right. `open` is how far the mouth is. */
function dogHead(g, x, y, a, k, open, color, dead = false) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k);
  horn(g, [-2, -5.4], [-8, -8.6], [-9.6, -15], 1.7, darker(BONE, 0.08));
  turn(g, open * 0.55, -1, 1, (h) => { solid(h, [[-3, 1], [3, 2.6, 12.4, 1.6], [13.6, 4, 10, 5.2], [3, 6.6, -3, 4]], darker(color, 0.14), null, FINE); for (const t of [6.4, 9, 11.4]) claw(h, t, 2.6, 0.6, 2.2, BONE); });
  if (open > 0.2) { g.fillStyle = '#5a1620'; g.fill(shape([-1, 0.6], [11.6, 1], [10.6, 1.6 + open * 5.4], [0, 3.4])); glow(g, 4, 2.6, 6, '255,120,40', 0.9); }
  solid(g, [[-6.6, 3], [-8, -5, -2, -7.4], [3, -8.8, 6, -5], [10, -5, 14.4, -3.2], [16, -1, 14.4, 1.2], [9, 1.6, 4.4, 2], [0, 5.4, -6.6, 3]], color, (h) => { soft(h, 2, 3.4, 10, 3, 0.45); for (const q of [7.6, 9.4]) line(h, [[q, -4.2], [q + 0.6, -2.6]], 0.42, darker(color, 0.42)); });
  for (const t of [6.4, 9.6, 12.8]) turn(g, Math.PI, t, 1, (h) => claw(h, t, 1, 0.75, 2.7, BONE));
  ink(g, ellipse(14.2, -2.4, 1.5, 1.2), '#2c1c20', 0.4);
  if (dead) { line(g, [[2.2, -4.6], [4.8, -2.2]], 0.7); line(g, [[4.8, -4.6], [2.2, -2.2]], 0.7); } else { glow(g, 3.4, -3.4, 3.6, '255,180,50', 0.8); ink(g, ellipse(3.6, -3.4, 1.5, 1.2), '#ffd23f', 0.4); g.fillStyle = INK; g.fill(ellipse(4.2, -3.3, 0.4, 0.8)); line(g, [[0.6, -5.8], [6, -4.2]], 1.2); }
  solid(g, [[-3.4, -5.6], [-7.4, -12.4], [1, -8.2], [1.6, -6]], darker(color, 0.16), null, FINE);
  g.restore();
}
const collar = (g, x, y, a, r) => turn(g, a, x, y, (h) => { for (const d of [-0.9, -0.1, 0.7]) turn(h, -Math.PI / 2, x, y + d * r * 0.8, (q) => claw(q, x, y + d * r * 0.8 - 1, 0.8, 3, BONE)); solid(h, [[x - 1.5, y - r], [x + 1.5, y - r], [x + 1.7, y + r], [x - 1.3, y + r]], '#8a3a2c', null, FINE); for (const d of [-0.55, 0, 0.55]) rivet(h, x + 0.1, y + d * r, 0.55, BRASS); });
/** The Gatehound: the watchdog of the Mouth, one body and three heads, a mane of fire. */
function gatehoundWhole(g, { step = 0, lift = 0, state = 'rest' } = {}) {
  const paw = (x, c) => { for (const d of [0, 1.9, 3.8]) { part(g, oval(x + d, -1.2, 1.7, 1.35, 12), c, { w: 0.5, edge: 0.32 }); claw(g, x + d + 1.4, 0, 0.6, 1.3, BONE, 1); } };
  if (state === 'dead') { // on his side, all three heads down
    solid(g, [[-20, -2], [-21, -12, -9, -13], [4, -15, 10, -9], [12, 0, 6, 0], [-16, 0, -20, -2]], ASH, (h) => { soft(h, -4, 1, 16, 5, 0.5); crack(h, [[-13, -5], [-9, -8], [-4, -6]], 0.6); });
    for (const [x, d] of [[-13, -3], [-7, 2], [2, -2]]) { limb(g, [[x, -6], [x + d - 1, -16]], (q) => 2.9 - q * 1.1, ASH, { root: 5 }); for (const o of [-1.4, 0, 1.4]) claw(g, x + d - 1 + o, -17, 0.6, 2, BONE); }
    solid(g, limbOf(curve([-18, -4], [-27, -4], [-29, -1.4], 8), (q) => 2 - q), darker(ASH, 0.1), null, FINE);
    for (const [x, y, a, k] of [[11, -11, 0.3, 0.8], [17, -5.4, 0.16, 0.86], [9, -4.4, 0.1, 0.9]]) dogHead(g, x, y, a, k, 0.1, darker(ASH, 0.05), true); return;
  }
  const [back, blow] = [state === 'back', state === 'blow'];
  const up = -lift * 1.5;
  const s = step * 4.4;
  const far = darker(ASH, 0.36);
  const [H, M, L] = back ? [[9, -42, -0.7, 0.7], [23, -33, -0.34, 0.5], [27, -19, 0.06, 0.35]] : blow ? [[17, -40, -0.1, 0.9], [31, -28, 0.1, 1], [25, -14.6, 0.24, 0.8]] : [[11, -41 + step * 0.6, -0.42, 0.6], [26, -31 - step * 0.6, -0.06, 0.14], [22, -17 + step * 0.4, 0.12, 0.3]];
  for (const [x, d, k] of [[-10, s, -1], [11, -s + (blow ? 6 : 0), 1]]) { limb(g, curve([x + (back ? -2 : blow ? 3 : 0), -14 + up], [x + d * 0.4 - k * 2.4 * (k < 0 ? 1 : -0.4), -7], [x + d, -4.4]), (q) => 3.4 - q * 1.5, far); g.save(); g.translate(0, -3); paw(x + d - 1, far); g.restore(); }
  turn(g, back ? -0.08 : blow ? 0.06 : 0, -12, -4, (b) => {
    b.save(); b.translate(back ? -2.6 : blow ? 4 : 0, up);
    const tail = curve([-17, -18], [-27, -20], [-26, -30], 10); // it burns at the end
    flame(b, -26, -27, 3, 10 + step, -2.4); solid(b, limbOf(tail, (q) => 2 - q * 1), darker(ASH, 0.1), null, FINE);
    for (const [x, y, w, h] of [[-12, -19, 3, 7], [-7.6, -19, 3.6, 10], [-2, -20, 4.2, 13], [3.6, -22, 4.4, 16]]) flame(b, x, y, w, h + step * (x % 2 ? 1 : -1), -6); // the mane
    limb(b, bent([9, -20], [(9 + H[0]) / 2 - 1.4, (H[1] - 21) / 2], [H[0] - 1, H[1]], 0.8), (q) => 6 - q * 1.6, darker(ASH, 0.24)); collar(b, H[0] - 4.4, H[1] + 5, -0.9, 4.4); dogHead(b, H[0], H[1], H[2], 0.9, H[3], darker(ASH, 0.2));
    limb(b, bent([7, -19], [14, -24], [M[0] - 1, M[1]], 0.8), (q) => 6.6 - q * 1.8, darker(ASH, 0.1)); collar(b, M[0] - 6, M[1] + 2.4, -0.4, 4.6); dogHead(b, M[0], M[1], M[2], 1, M[3], darker(ASH, 0.06));
    solid(b, [[-19, -13], [-20.6, -21, -11, -22], [-2, -21.6, 4, -25], [13, -29, 17, -19], [18, -9.6, 9, -8.6], [1, -11.6, -6, -10], [-16, -7, -19, -13]], ASH, (h) => {
      soft(h, 0, -6, 19, 7, 0.55);
      for (const x of [-4, -0.6, 2.8]) line(h, curve([x, -18], [x + 2, -14.6], [x + 0.6, -11.6], 5), 0.6, darker(ASH, 0.42)); // ribs
    });
    b.restore();
  });
  { // the near legs, then the lowest head before them
    const d = s + (blow ? 7 : back ? -2 : 0);
    limb(g, bent([5.6 + (back ? -2 : blow ? 3.4 : 0), -19 + up], [6.4 + d * 0.35 + 1, -8 + up * 0.5], [6.4 + d, -2.8]), (q) => 5.8 - Math.min(1, q * 1.2) * 3.6, ASH, { root: 3 }); paw(5 + d, ASH);
  }
  turn(g, back ? -0.08 : blow ? 0.06 : 0, -12, -4, (b) => {
    b.save(); b.translate(back ? -2.6 : blow ? 4 : 0, up);
    limb(b, bent([7, -19], [13, -17], [L[0] - 1, L[1]], 0.8), (q) => 6.4 - q * 1.5, ASH, { root: 3 }); collar(b, L[0] - 5.6, L[1] + 0.6, 0, 4.9); dogHead(b, L[0], L[1], L[2], 1.06, L[3], lighter(ASH, 0.07));
    b.restore();
  });
  { const d = -s; const m = back ? -2.4 : blow ? 3.6 : 0; rooted(g, [-24, -24, 0, 2], [-13, -21 + up], [-13, -12 + up], (l) => solid(l, [[-19.4 + m, -14 + up], [-19 + m, -21 + up, -11 + m, -20 + up], [-5 + m, -18 + up, -7.4 + m, -11.6 + up], [-11 + d * 0.4, -8, -11.4 + d * 0.8, -5], [-10.6 + d, -1.4], [-15 + d, -1.2], [-15.8 + d * 0.8, -6], [-19 + d * 0.3 + m * 0.6, -9 + up, -19.4 + m, -14 + up]], ASH, (h) => soft(h, -11, -8, 6, 5, 0.4))); paw(-13.4 + d, lighter(ASH, 0.02)); }
}

const sized = (draw, k) => (g, pose) => { g.save(); g.scale(k, k); draw(g, pose); g.restore(); };
/** Every boss and champion by its name in ENEMIES. About one and a half towers tall and nearly two wide, as in Kingdom Rush; the champions are smaller. */
export const BOSSES = {
  maw: sized(bellymawWhole, SHRINK.maw), widow: sized(widowWhole, SHRINK.widow), warlord: sized(warlordWhole, SHRINK.warlord),
  tusker: sized(tuskerWhole, 0.72), headsman: sized(headsmanWhole, 0.66), gatehound: sized(gatehoundWhole, 0.64),
};
