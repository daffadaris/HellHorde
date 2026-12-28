// PROTOTYPE - NOT FOR PRODUCTION
// Three new bosses in the paint of the towers. Game units, feet on 0,0, looking right, heads towards -y.
// `pose`: step -1..1 and lift 0..1 while walking, `state` 'rest', 'back', 'blow', 'special' or 'dead'. `young` is the champion of wave 10.
import { STEEL, BRASS, part, oval, limbOf, curve, rivet, soft } from '../../js/craft.js';
import { INK, darker, lighter, ellipse, shape, ink, line, glow } from '../../js/paint.js';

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

const HIDE = '#a9772f';
const PALE = '#e6c583';
const wart = (g, x, y, r, hot) => { if (hot) glow(g, x, y, r * 3, '255,120,40', 0.5); part(g, oval(x, y, r, r * 0.82, 12), hot ? '#ff8f35' : lighter(HIDE, 0.22), { w: 0.4, edge: 0.28, shine: 0.75 }); };
const toes = (g, x, y, k, color) => { for (const d of [-2.6, 0, 2.6]) { part(g, oval(x + d * k, y - 1.1 * k, 1.7 * k, 1.25 * k, 12), color, { w: 0.5, edge: 0.32 }); claw(g, x + (d + 1.5) * k, y, 0.7 * k, 1.5 * k, BONE, 1.2 * k); } };
function bellymawWhole(g, { step = 0, lift = 0, state = 'rest', catches = null } = {}, young = false) {
  if (state === 'dead') { // on his back, belly up, the tongue hanging out
    for (const [x, d] of [[-11, -1], [9, 1]]) { solid(g, limbOf(curve([x, -10], [x + d * 5, -17], [x + d * 3, -21]), (q) => 3.4 - q * 1.4), darker(HIDE, 0.2)); for (const k of [-1.7, 0, 1.7]) claw(g, x + d * 3 + k, -20.6, 0.6, 2.4, BONE); }
    solid(g, [[-23, -2], [-25, -13, -14, -19], [-4, -23.6, 6, -18.4], [12, -15, 14, -8], [15, 0, 6, 0], [-20, 0, -23, -2]], HIDE);
    solid(g, [[-19.4, -8], [-18, -19, -6, -20.4], [6, -20, 10.4, -10], [8, -5.6, -4, -5.4], [-16, -5.6, -19.4, -8]], PALE, (h) => { soft(h, -4, -4, 16, 5, 0.35); for (const y of [-16.6, -13.2, -9.8]) line(h, [[-20, y + 2], [-5, y], [12, y + 2]], 0.4, darker(PALE, 0.3)); for (const [x, y] of [[-12, -15], [2, -16.6], [-1, -8.4]]) { h.fillStyle = darker(PALE, 0.16); h.fill(ellipse(x, y, 1.1, 0.8)); } });
    if (!young) horn(g, [17, -2], [18, 0.6], [27, -0.4], 2, darker(BONE, 0.2));
    solid(g, [[6, -9], [8, -15.6, 17, -14.4], [27, -12.6, 28.4, -5], [28.6, 0, 22, 0], [9, 0], [5, -3, 6, -9]], lighter(HIDE, 0.04), (h) => soft(h, 17, 0.6, 13, 4, 0.4));
    line(g, [[8.6, -8.8], [17, -9.6], [27.6, -7]], 0.9); for (const x of [12, 17.6, 23]) turn(g, Math.PI, x, -9, (h) => claw(h, x, -9, 1, 2.8, BONE)); // upside down, so his lower teeth point down
    solid(g, limbOf(curve([25, -7.6], [31, -8.6], [32.6, -1.2]), (q) => 1.7 - q * 0.5), '#d8485a', null, FINE);
    part(g, oval(15.6, -3.6, 2.6, 2.4, 14), '#e8d6a0', { w: 0.6, edge: 0.4 }); line(g, [[14.4, -4.8], [16.8, -2.4]], 0.7); line(g, [[16.8, -4.8], [14.4, -2.4]], 0.7);
    return;
  }
  const gape = { rest: 0, back: 0.16, blow: 0.3, special: 0.42 }[state];
  const squat = state === 'back' ? 1.6 : -lift * 1.6;
  const reach = state === 'blow' ? 4 : 0;
  // the far legs
  solid(g, limbOf(curve([12, -9], [17, -7], [14 - step * 4 + reach, -1.4]), (q) => 4.2 - q * 1.4), darker(HIDE, 0.34)); toes(g, 15.6 - step * 4 + reach, 0, 0.95, darker(HIDE, 0.34));
  toes(g, -5 + step * 3.4, 0, 1, darker(HIDE, 0.36));
  g.save(); g.translate(reach * 0.4, squat);
  // the back
  solid(g, [[-20, -4], [-26, -12, -20, -20], [-14, -29, -3, -29], [8, -29.6, 12, -22], [16, -12, 12, -4], [0, -1, -20, -4]], HIDE, (h) => {
    soft(h, -10, -2, 20, 9, 0.5);
    for (const [x, y, r] of [[-17, -14, 3.4], [-9, -25, 4], [-4, -17, 3], [-13, -20, 2.6]]) { h.fillStyle = darker(HIDE, 0.2); h.fill(ellipse(x, y, r * 1.2, r)); }
  });
  for (const [x, y, r, hot] of [[-19.6, -15.6, 1.7, 0], [-16.4, -21.4, 2.1, 1], [-11, -26, 1.6, 0], [-6, -24, 1.4, 1], [-14, -15.4, 1.3, 0], [-5.4, -29, 1.9, 0], [-20.6, -9.6, 1.3, 1]]) wart(g, x, y, r, hot);
  if (!young) for (const [x, y, a, c] of [[-13.4, -23, -2.1, STEEL], [-9, -27, -1.75, '#8a5a34']]) turn(g, a, x, y, (h) => { line(h, [[x, y], [x + 9, y]], 1.2); line(h, [[x, y], [x + 9, y]], 0.66, '#9a6a3c'); if (c === STEEL) part(h, [[x + 8.4, y - 1.5], [x + 9.4, y - 0.5], [x + 9.4, y + 0.5], [x + 8.4, y + 1.5]], c, { w: 0.36, edge: 0.2 }); else line(h, [[x + 9, y - 0.5], [x + 10, y + 0.2]], 0.4); }); // what others left in him
  // the lower half of the mouth, with the belly under it
  const jaw = 1 + gape * 5;
  if (gape) { // into the throat
    solid(g, [[-5, -16], [2, -24 - gape * 26, 21, -20 - gape * 20], [27, -14, 24, -8 + jaw], [8, -5, -5, -16]], '#4a1420', (h) => { glow(h, 6, -13, 11, '255,110,30', 0.95); h.fillStyle = '#c23a4c'; h.fill(shape([-2, -12], [8, -16, 24, -11 + jaw], [22, 0, 4, -4])); });
  }
  solid(g, [[-7, -15], [-3, -13.4 + jaw * 0.3, 8, -12.6 + jaw], [17, -12.2 + jaw, 24.4, -14.6 + jaw * 0.9], [29.6, -7, 23.6, -2.6], [14, 1.6, 0, -0.8], [-11, -3, -7, -15]], PALE, (h) => {
    soft(h, 6, 1, 21, 6, 0.42);
    for (const k of [0, 1, 2]) line(h, [[-7, -10 + k * 3], [6, -7.4 + jaw * 0.6 + k * 2.7], [18, -7.4 + jaw * 0.6 + k * 2.5], [28, -10.4 + jaw * 0.6 + k * 3]], 0.4, darker(PALE, 0.32));
    for (const [x, y] of [[-3, -8], [2, -4.6], [20, -5.4], [15, -3]]) { h.fillStyle = darker(PALE, 0.16); h.fill(ellipse(x, y, 1.1, 0.8)); }
  });
  for (const [x, s] of [[3, 1], [8.6, 0.8], [14.2, 1.15], [19.4, 0.8], [23, 1]]) claw(g, x, -12.4 + jaw * 0.85 - (x > 21 ? 1.4 : 0), 1.25 * s, 3.9 * s, BONE, 0.3);
  if (state === 'special') { // the tongue brings someone in
    solid(g, limbOf([...curve([5, -12], [18, -19], [27, -15], 8), ...curve([27, -15], [33, -12], [38, -9], 6).slice(1)], (q) => 2.5 - q * 1), '#d8485a', (h) => line(h, [[5, -12.6], [18, -16.4], [28, -14.6], [38, -9.6]], 0.5, '#f58a94'), FINE);
    if (catches) { g.save(); g.translate(40, -4.6); catches(g); g.restore(); }
    solid(g, limbOf(curve([36.6, -9.8], [40, -11.6], [43.4, -9], 8), (q) => 1.5 - q * 0.5), '#d8485a', null, FINE);
  }
  // the upper half: head, eyes and horns, all on one piece
  turn(g, -gape, -6, -16, (h) => {
    if (!young) horn(h, [15.4, -25], [22, -30], [18.6, -38], 2.4, darker(BONE, 0.16));
    part(h, oval(17, -26, 3.7, 3.6, 18), darker(HIDE, 0.18), BOLD); ink(h, ellipse(18, -25.8, 2.3, 2.4), '#ffc83a', 0.5); h.fillStyle = INK; h.fill(ellipse(19, -25.6, 0.62, 1.9)); // the far eye
    solid(h, [[-8, -17], [-7, -26, 3, -27.6], [14, -28, 21, -22.4], [26.4, -19, 25.4, -14.6], [17, -12.8, 8, -13.4], [-2, -14, -8, -17]], lighter(HIDE, 0.06), (q) => {
      soft(q, 8, -11.4, 21, 5, 0.42);
      for (const [x, y, r] of [[0, -21, 3], [14, -22.6, 2], [6, -18, 2]]) { q.fillStyle = darker(HIDE, 0.18); q.fill(ellipse(x, y, r * 1.3, r * 0.8)); }
    });
    line(h, [[-6.6, -16.6], [-1, -14.9], [8, -14.6], [17, -14], [25, -15.6]], 0.5, lighter(HIDE, 0.42)); // the lip
    for (const x of [6, 11.4, 17]) if (gape) turn(h, Math.PI, x, -13.4, (q) => claw(q, x, -13.4, 1.1, 3.2, BONE));
    for (const [x, y] of [[21.4, -20], [23.4, -19]]) { h.fillStyle = INK; h.fill(ellipse(x, y, 0.62, 0.42)); }
    for (const [x, y, r, hot] of [[-3.4, -20.6, 1.4, 1], [0.6, -17.8, 0.9, 0], [15, -19.6, 1, 0], [1.6, -24, 1, 0]]) wart(h, x, y, r, hot);
    if (!young) horn(h, [3.6, -27.4], [-6.6, -31], [-5, -41.5], 2.9, BONE);
    part(h, oval(8.6, -27, 4.7, 4.5, 20), lighter(HIDE, 0.06), BOLD); // the near eye under its heavy lid
    ink(h, ellipse(9.8, -26.5, 3.1, 3.2), '#ffc83a', 0.55); h.fillStyle = '#ffe890'; h.fill(ellipse(8.9, -25.4, 1.5, 1.5)); h.fillStyle = INK; h.fill(ellipse(11, -26.3, 0.85, 2.5)); h.fillStyle = '#fff'; h.fill(ellipse(10, -27.7, 0.6));
    solid(h, [[4, -28], [5.4, -32.6, 10, -31.8], [13.8, -31, 14, -26.4], [9, -29.4, 4, -28]], darker(HIDE, 0.1), null, { w: 0.6, edge: 0.4 });
  });
  // the near legs
  solid(g, [[-19, -3], [-24, -12, -15, -14.6], [-6, -16, -4.6, -8], [-4, -2, -9, -1], [-16, 0, -19, -3]], lighter(HIDE, 0.04), (h) => { soft(h, -11, 0, 10, 5, 0.45); for (const [x, y, r] of [[-15, -10, 1.6], [-10, -11.6, 1.1]]) { h.fillStyle = darker(HIDE, 0.22); h.fill(ellipse(x, y, r * 1.3, r)); } });
  g.restore();
  toes(g, -11 - step * 3.4, 0, 1.15, HIDE);
  const fx = 5 + step * 4.4 + reach * 1.6;
  solid(g, [[-3.4, -12.6 + squat], [1, -17 + squat, 6.4, -12.4 + squat], [8.4, -8 + squat, fx + 3.6, -3.4], [fx + 4.4, -0.6, fx + 1, -0.4], [fx - 3.6, 0, fx - 3.4, -3], [-3.4, -7 + squat, -3.4, -12.6 + squat]], lighter(HIDE, 0.04), (h) => { for (const [x, y, q] of [[0.6, -12 + squat, 1.2], [3.6, -8.6 + squat, 0.9]]) { h.fillStyle = darker(HIDE, 0.22); h.fill(ellipse(x, y, q * 1.3, q)); } }); toes(g, fx + 1.4, 0, 1.1, HIDE);
}

// ---------- Cinder Widow: a spider out of the coals, in a crown and a torn veil ----------

const COAL = '#4b3b46';
const VEIL = '#7d2a3c';
function spiderLeg(g, hip, knee, foot, w, color) {
  const [bx, by] = [foot[0] + (knee[0] - foot[0]) * 0.36, foot[1] + (knee[1] - foot[1]) * 0.36];
  solid(g, limbOf(curve([bx, by], [(bx + foot[0]) / 2 + (knee[0] > hip[0] ? 1 : -1), (by + foot[1]) / 2], foot, 6), (q) => w * 0.62 * (1 - q * 0.9)), darker(color, 0.2), null, FINE);
  solid(g, limbOf(curve(knee, [(knee[0] + bx) / 2 + (knee[0] > hip[0] ? 1.4 : -1.4), (knee[1] + by) / 2 - 0.6], [bx, by], 6), (q) => w * (0.95 - q * 0.3)), color, null, FINE);
  solid(g, limbOf(curve(hip, [(hip[0] + knee[0]) / 2, Math.min(hip[1], knee[1]) + 1], knee, 7), (q) => w * (0.8 + Math.sin(q * 3.1) * 0.35)), lighter(color, 0.05), null, FINE);
  part(g, oval(...knee, w * 0.86, w * 0.86, 12), color, FINE);
  const d = Math.sign(knee[0] - hip[0]) || 1;
  claw(g, knee[0] + d * 0.3, knee[1] - w * 0.4, w * 0.42, w * 1.9, '#d9b38a', d * w * 0.7);
  crack(g, [[knee[0] - 0.5, knee[1] + 0.5], [knee[0] + 0.6, knee[1] - 0.3]], 0.42);
}
function widowWhole(g, { step = 0, lift = 0, state = 'rest' } = {}, young = false) {
  if (state === 'dead') { // on her back, the legs drawn in
    solid(g, [[-20, -1], [-23, -13, -9, -14], [3, -14, 3, -3], [2, 0, -18, 0]], COAL, (h) => { crack(h, [[-16, -3], [-12, -8], [-8, -5], [-3, -10]], 0.6); });
    solid(g, [[1, -1], [0, -9, 9, -9], [17, -9, 16, -2], [15, 0, 3, 0]], darker(COAL, 0.12));
    for (const [x, k, f] of [[-5, -13, -1], [0, -11, 3], [5, 2, 6], [9, 18, 11], [13, 21, 15]]) spiderLeg(g, [x, -7], [k, -17], [f, -20 + Math.abs(x) * 0.2], 1.7, darker(COAL, 0.1));
    if (!young) solid(g, [[17, 0], [16, -4], [18.4, -2.6], [19.6, -5.4], [21.4, -2.8], [24, -4.6], [23.6, 0]], BRASS, null, FINE);
    return;
  }
  const rear = { rest: 0, back: -0.2, blow: 0.1, special: -0.26 }[state];
  const up = -lift * 1.2;
  const near = darker(COAL, 0.02);
  const far = darker(COAL, 0.36);
  const strike = state === 'blow' ? 1 : state === 'back' || state === 'special' ? -1 : 0;
  // the far legs, thinner and darker
  for (const [hx, kx, ky, fx, s] of [[-1, -15, -31, -20, 1], [2, -4, -33.6, -8, -1], [5, 12, -32, 14, 1]]) spiderLeg(g, [hx, -16 + up], [kx + step * s, ky + up], [fx + step * s * 2.6, -1.6], 1.6, far);
  spiderLeg(g, [8, -16 + up], strike ? [27, -32] : [27 - step, -28 + up], strike > 0 ? [38, -9] : strike < 0 ? [38, -31] : [32 - step * 2.6, -1.6], 1.6, far);
  turn(g, rear, 0, -8, (b) => {
    b.save(); b.translate(0, up);
    // the abdomen
    glow(b, -13, -21, 19, '255,110,30', 0.34);
    solid(b, [[0, -15], [-1, -30, -14, -31.4], [-27, -31, -27.4, -18], [-26.6, -8.6, -14, -8], [-2, -8, 0, -15]], COAL, (h) => {
      soft(h, -13, -6, 18, 9, 0.6);
      for (const q of [[[-23, -14], [-20, -18.4], [-21.6, -23], [-17, -27]], [[-20, -18.4], [-14, -17], [-11, -11.6]], [[-14, -17], [-10, -21.6], [-12, -28]], [[-10, -21.6], [-4, -20]]]) crack(h, q, 0.75);
      h.fillStyle = '#ffb347'; h.fill(shape([-18, -24.6], [-10.6, -24.6], [-13.6, -20.4], [-10.4, -15.6], [-18.2, -15.6], [-15, -20.4])); h.fillStyle = '#fff0b0'; h.fill(shape([-16, -23.4], [-12.6, -23.4], [-14.3, -20.9])); h.fill(shape([-14.3, -19.6], [-12.4, -16.8], [-16.2, -16.8])); // the widow's hourglass, burning
    });
    for (const [x, y, l, n] of [[-24, -25.6, 4.4, -2.6], [-18.6, -30, 5.2, -1.6], [-12, -31, 5, 0.2]]) claw(b, x, y + 1, 1.5, l, '#d9b38a', n);
    part(b, [[-26.6, -15.4], [-30.6, -15.6], [-28.6, -12.6], [-25.6, -11.6]], darker(COAL, 0.25), FINE); // where the thread comes from
    // the chest
    solid(b, [[-4, -13], [-5, -23, 5, -23.6], [13, -23, 12.6, -14.6], [11, -8.6, 3, -8.8], [-3, -9, -4, -13]], lighter(COAL, 0.06), (h) => { soft(h, 4, -8, 11, 5, 0.5); crack(h, [[-1, -15], [2, -18], [1, -21.4]], 0.5); });
    b.restore();
  });
  spiderLeg(g, [7, -13 + up], strike > 0 ? [21, -27] : strike < 0 ? [23, -30] : [15 + step, -24 + up], strike > 0 ? [36, -3] : strike < 0 ? [35, -38] : [17 + step * 2.6, 0], 2.05, near); // from behind her face, or it would hide it
  turn(g, rear, 0, -8, (b) => {
    b.save(); b.translate(4, up - 1);
    // the head
    if (!young) solid(b, [[7, -29], [-2, -31, -7, -24], [-11, -18, -17.4, -13], [-12, -13.6], [-12.6, -9.6], [-7.4, -13], [-5.4, -8.6], [-1.6, -14], [2, -11], [5, -18], [9, -22]], VEIL, (h) => { for (const q of [[[5, -27], [-3, -23], [-8, -15]], [[6, -25], [0, -19], [-4, -12]], [[7, -23], [3, -17]]]) { line(h, q, 0.5, darker(VEIL, 0.45)); line(h, q.map(([x, y]) => [x - 0.6, y - 0.5]), 0.3, lighter(VEIL, 0.35)); } for (const [x, y] of [[-6, -17], [0, -22], [-10, -14.6]]) { h.fillStyle = darker(VEIL, 0.6); h.fill(ellipse(x, y, 0.7, 0.5)); } }, FINE);
    for (const [x, d] of [[17.6, 0.8], [13.6, 0]]) { // the jaws
      const open = strike ? 1.8 : 0;
      solid(b, [[x - 2.6, -16.6], [x + 2.4, -17], [x + 3 + open * 0.4, -12.4], [x + 0.4, -10.4], [x - 2.2, -12]], d ? darker(COAL, 0.22) : lighter(COAL, 0.12), null, FINE);
      part(b, limbOf(curve([x + 1.4 + open * 0.3, -12], [x + 3.2 + open, -8.4], [x - 0.6 + open * 1.6, -5.4], 7), (q) => 1.25 * (1 - q * 0.94)), '#ff9a3c', { w: 0.44, edge: 0.26, shine: 0.8 });
    }
    solid(b, [[5, -18], [4.4, -28.4, 13, -28.8], [21.4, -28.4, 21.6, -20], [21.2, -14.6, 14, -14.4], [6, -14.4, 5, -18]], lighter(COAL, 0.1), (h) => { soft(h, 13, -13.6, 10, 4, 0.5); });
    for (const [x, y, r] of [[13.6, -20.4, 2.3], [18.8, -20.6, 1.8], [10.4, -23.6, 1.15], [14.4, -24.6, 1.1], [18, -24.4, 0.95], [9.4, -19.6, 0.85]]) { glow(b, x, y, r * 2.4, '255,150,40', 0.5); ink(b, ellipse(x, y, r, r * 1.05), '#ffb63a', 0.42); b.fillStyle = '#fff3c0'; b.fill(ellipse(x - r * 0.25, y - r * 0.3, r * 0.45)); if (r > 1.5) { b.fillStyle = INK; b.fill(ellipse(x + r * 0.35, y + r * 0.1, r * 0.3, r * 0.62)); } }
    line(b, [[10.4, -23], [15.4, -22.2]], 0.95); line(b, [[17.4, -22.4], [20.8, -23.4]], 0.85); // a hard brow
    if (!young) { // the crown of thorns
      b.save(); b.translate(13.4, -27); b.scale(0.84, 0.8); b.translate(-13.4, 27);
      solid(b, [[5.4, -26.4], [3, -34.4], [7.4, -30.4], [8.4, -38], [12, -31.6], [14.8, -39.4], [16.4, -31.6], [21, -36.6], [20.8, -30], [24, -32], [21.6, -25.4], [13, -28.6, 5.4, -26.4]], BRASS, null, { w: 0.6, edge: 0.42, shine: 0.85 });
      for (const [x, y] of [[8.4, -28.8], [13.2, -29.8], [18.4, -29]]) { glow(b, x, y, 2.4, '255,80,30', 0.6); ink(b, ellipse(x, y, 0.95, 1.05), '#f0482a', 0.32); b.fillStyle = '#ffd0a0'; b.fill(ellipse(x - 0.3, y - 0.35, 0.34)); }
      b.restore();
    }
    b.restore();
  });
  // the near legs
  for (const [hx, kx, ky, fx, s] of [[-2, -21, -27, -27, -1], [0, -10, -25, -13.4, 1], [4, 8, -23.4, 6, -1]]) spiderLeg(g, [hx, -13 + up], [kx + step * s, ky + up], [fx + step * s * 2.6, 0], 2.05, near);
  if (state === 'special') {
    const thread = (pts, w) => { line(g, pts, w + 0.7, '#5a2018'); line(g, pts, w, '#ffb05a'); line(g, pts, w * 0.4, '#fff0c0'); };
    const [x, y] = [38, -36.6];
    for (const from of [[34, -35], [35.6, -40]]) thread([from, [x, y]], 0.5);
    glow(g, x, y, 11, '255,140,50', 0.8);
    for (const d of [[4, 9], [8, -3], [7, 4]]) thread(curve([x, y], [x + d[0], y + d[1] * 0.3], [x + d[0] * 1.6, y + d[1]], 6), 0.5);
    part(g, oval(x, y, 3.5, 3.3, 16), '#ff9a3c', { w: 0.6, edge: 0.4 }); for (const a of [0.3, 1.4, 2.5]) line(g, [[x - Math.cos(a) * 3, y - Math.sin(a) * 2.9], [x + 0.6, y + 0.4], [x + Math.cos(a) * 3, y + Math.sin(a) * 2.9]], 0.36, '#fff0c0');
  }
}
/** Her web over a tower: glowing threads; `tears` of three are torn. */
export function webbed(g, tears = 0) {
  const at = [[-14, 5], [-13, -4], [-9, -13], [-3, -19], [4, -19.6], [10, -13.6], [13.6, -4], [14, 5.4], [5, 8.6], [-6, 8.4]];
  glow(g, 0, -6, 21, '255,120,40', 0.35);
  const hub = [0.6, -5.4];
  const to = ([x, y], k) => [hub[0] + (x - hub[0]) * k, hub[1] + (y - hub[1]) * k];
  const thread = (pts, w) => { line(g, pts, w + 0.7, '#5a2018'); line(g, pts, w, '#ffb05a'); line(g, pts, w * 0.45, '#fff0c0'); };
  const kept = (i) => i % 3 >= tears;
  at.forEach((p, i) => { if (kept(i)) thread([hub, p], 0.7); });
  for (const k of [0.3, 0.55, 0.8, 1]) at.forEach((p, i) => { if (!kept(i)) return; const [a, b] = [to(p, k), to(at[(i + 1) % at.length], k)]; const m = to([(p[0] + at[(i + 1) % at.length][0]) / 2, (p[1] + at[(i + 1) % at.length][1]) / 2], k * 0.86); thread(curve(a, m, b, 5), 0.5); });
  part(g, oval(...hub, 1.6, 1.4, 12), '#ff9a3c', { w: 0.45, edge: 0.3 });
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
function sausage(g, [ax, ay], [bx, by], wa, wb, color) { // round at both ends, so that an elbow is round too
  const a = Math.atan2(by - ay, bx - ax);
  const cap = (x, y, r, from) => Array.from({ length: 9 }, (_, i) => { const t = from + (i / 8) * Math.PI; return [x + Math.cos(t) * r, y + Math.sin(t) * r]; });
  solid(g, [...cap(ax, ay, wa, a + Math.PI / 2), ...cap(bx, by, wb, a - Math.PI / 2)], color);
}
function limb4(g, from, elbow, to, color, w = 3.5) {
  sausage(g, from, elbow, w * 1.08, w * 0.92, color); sausage(g, elbow, to, w * 0.98, w * 0.76, color);
  const [dx, dy] = [to[0] - elbow[0], to[1] - elbow[1]];
  const at = (q) => [elbow[0] + dx * q, elbow[1] + dy * q];
  const n = Math.hypot(dx, dy) || 1; const [ux, uy] = [(-dy / n) * w, (dx / n) * w];
  const [a, b] = [at(0.52), at(0.86)];
  part(g, [[a[0] - ux, a[1] - uy], [a[0] + ux, a[1] + uy], [b[0] + ux * 0.95, b[1] + uy * 0.95], [b[0] - ux * 0.95, b[1] - uy * 0.95]], '#5a4038', { w: 0.5, edge: 0.34 });
  for (const s of [-0.5, 0.4]) rivet(g, (a[0] + b[0]) / 2 + ux * s, (a[1] + b[1]) / 2 + uy * s, 0.5, BRASS);
}
const stick = (g, hand, end) => { line(g, [hand, end], 1.7); line(g, [hand, end], 1, BONE); part(g, oval(...end, 2, 1.8, 12), BONE, { w: 0.5, edge: 0.34 }); };
function warlordWhole(g, { step = 0, lift = 0, state = 'rest' } = {}, young = false) {
  if (state === 'dead') { // face down over his burst drum
    if (!young) turn(g, 0.5, 6, -9, (d) => { d.translate(-0.5, -3.4); solid(d, [[-5, -17], [16, -17], [16, -3], [-5, -3]], '#8a4a28', (h) => { for (let i = 0; i < 6; i++) line(h, [[-5 + i * 3.6, -17], [-3.2 + i * 3.6, -4], [-1.4 + i * 3.6, -17]], 0.6, '#f0d9a8'); }); solid(d, oval(5.5, -17.4, 11.4, 4, 24), BRASS); ink(d, ellipse(5.5, -17.6, 9.6, 3), '#f0d9a8', 0.5); d.fillStyle = '#2a1512'; d.fill(shape([-1, -17.4], [3, -19.2], [5, -18], [10, -19.4], [11, -17], [6, -15.8], [2, -16.6])); }); // his drum, burst
    solid(g, [[-25, 0], [-26, -7, -18, -7], [-12, -7.6], [-9, 0]], darker(RED, 0.2)); solid(g, [[-16, 0], [-17, -13, -4, -14], [9, -14, 11, -5], [11, 0]], RED, (h) => { soft(h, -3, 1, 16, 6, 0.5); line(h, [[-12, -9], [-4, -7], [6, -9]], 0.6, darker(RED, 0.5)); });
    solid(g, [[9, 0], [8, -9, 15, -10], [22, -9, 22, -2], [21, 0]], lighter(RED, 0.04)); horn(g, [14, -9], [22, -15], [28, -9], 2.4, BONE); line(g, [[16, -4.4], [18.6, -5.4]], 0.7); claw(g, 20.6, -1, 0.9, 2.8, BONE);
    solid(g, limbOf([[-6, -9], [-13, -3], [-20, -1.8]], () => 2.6), RED); cleaver(g, [-24, -2], 3.1); return;
  }
  const blow = state === 'blow';
  const back = state === 'back';
  const drums = state === 'special';
  const bob = -lift * 1.5 + (back ? 0.8 : 0);
  // legs
  const legs = [[5.4, blow ? 4 : step * 3.6, darker(RED, 0.34)], [-5.4, blow ? -2.6 : -step * 3.6, darker(RED, 0.08)]];
  for (const [x, d, c] of legs) {
    solid(g, limbOf(curve([x, -11 + bob], [x + d * 0.7 + 1.4, -6], [x + d, -1.8]), (q) => 5 - q * 1.6), c);
    solid(g, [[x + d - 4, 0], [x + d - 4.2, -3.8], [x + d + 1, -4.6], [x + d + 6.6, -2.4, x + d + 6.4, 0]], darker('#5a4038', x > 0 ? 0.25 : 0), null, FINE); part(g, [[x + d + 3.4, 0], [x + d + 3.2, -2.6], [x + d + 7.4, 0]], '#8d94a4', FINE);
  }
  g.save(); g.translate(0, bob); if (blow) turnIn(g, 0.12); if (back) turnIn(g, -0.08);
  if (!young) for (const [x, a, h] of [[-9, -0.3, 23], [-3, -0.1, 26]]) turn(g, a, x, -26, (q) => { // the torn banners on his back
    line(q, [[x, -22], [x, -26 - h * 0.86]], 1.7); line(q, [[x, -22], [x, -26 - h * 0.86]], 0.95, '#8a5a34'); const y = -26 - h * 0.8;
    solid(q, [[x - 0.4, y], [x - 9.6, y - 1 + step], [x - 8.4, y + 4], [x - 11.4, y + 7.4 + step], [x - 7.6, y + 8], [x - 8, y + 12.6], [x - 4, y + 9.6], [x - 0.4, y + 11]], '#e09a2c', (p) => { for (const k of [2.6, 4.8, 7]) line(p, [[x - k, y + 2.6], [x - k - 1, y + 7.4]], 0.8, '#5a2018'); }, FINE); claw(q, x, y - 1, 1, 3.6, BONE);
  });
  // the far arms
  const hands = {
    rest: { U: [[20.6, -27], [22.6, -35 - step], -1.15], u: [[-19.4, -26], [-20.4, -34.6 + step], -1.95], L: [[20.6, -17], [15.6, -23.4 - step * 1.4]], l: [[-14.6, -15], [-4.6, -19.6 + step * 1.6]] },
    back: { U: [[19, -36], [13, -45], -2.1], u: [[-18.4, -34], [-15.4, -44], -2.5], L: [[20.6, -17], [15.8, -24]], l: [[-14.8, -16], [-5, -20]] },
    blow: { U: [[21, -25], [28.6, -20], 0.45], u: [[-5, -22], [14, -16], 0.62], L: [[20.6, -17], [16.4, -22.6]], l: [[-14.6, -15], [-8, -19]] },
    special: { U: [[20.8, -33], [21.6, -42], -1.3], u: [[-19.6, -32], [-20.8, -41], -1.85], L: [[21.4, -18.4], [21.6, -28]], l: [[-14.8, -14], [-3.4, -17.6]] },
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
  if (!young) { // the drum on his belly
    line(g, [[-11, -30], [-5, -22], [-6.6, -17]], 2.3); line(g, [[-11, -30], [-5, -22], [-6.6, -17]], 1.4, '#7a5236'); line(g, [[12, -30], [13, -23], [15.4, -17]], 2.3); line(g, [[12, -30], [13, -23], [15.4, -17]], 1.4, '#7a5236');
    solid(g, [[-7.6, -17.4], [16.4, -17.4], [18, -11, 14.4, -5.4], [4.4, -1, -5.6, -5.4], [-9.2, -11, -7.6, -17.4]], '#8a4a28', (h) => {
      for (let i = 0; i < 7; i++) { const x = -7 + i * 3.8; line(h, [[x, -15], [x + 1.9, -4], [x + 3.8, -15]], 0.6, '#f0d9a8'); }
      soft(h, 12, -6, 10, 9, 0.4);
    });
    solid(g, [[-6.8, -7.6], [4.4, -2.6, 15.6, -7.6], [15, -5], [4.4, -0.2, -6.2, -5]], BRASS, null, FINE);
    solid(g, oval(4.4, -17.4, 12.6, 4.6, 26), BRASS, null, BOLD); const skin = ellipse(4.4, -17.7, 10.8, 3.6); ink(g, skin, '#f0d9a8', 0.5); g.save(); g.clip(skin); soft(g, 9, -16, 8, 3, 0.3); if (drums) { glow(g, 4, -18, 11, '255,120,40', 0.9); for (const r of [3, 6, 9]) { g.strokeStyle = '#e0602a'; g.lineWidth = 0.6; g.stroke(ellipse(2, -17.7, r, r * 0.33)); } } g.restore();
  }
  if (!young) { const [e, h] = hands.L; const end = drums ? [21.4, -37] : [7, -21.6]; limb4(g, [13.6, -23.4], e, h, dark, 2.8); stick(g, h, end); fist(g, h, darker(RED, 0.2), 2.8); } // over the drum from the far side
  // the head
  const nod = blow ? 1.4 : 0;
  g.save(); g.translate(nod, nod * 0.6);
  horn(g, [11.4, -40], [20.6, -45], [20, -34.6], 2.6, darker(BONE, 0.16));
  solid(g, [[0, -31], [-2.4, -41, 5, -43.6], [13.4, -44.4, 14.6, -37], [15.8, -33], [14, -28.6], [7, -26.4, 2, -28.4]], lighter(RED, 0.05), (h) => { soft(h, 7, -26.4, 9, 4, 0.45); line(h, [[2.6, -43], [4.6, -37.6]], 0.9, '#f0dcc0'); line(h, [[0.8, -41.6], [2.8, -36.6]], 0.9, '#f0dcc0'); });
  solid(g, [[1.6, -31.4], [7, -30, 15.4, -31.8], [16.8, -28, 13, -26], [7, -24, 2.6, -27]], lighter(RED, 0.12), null, { w: 0.6, edge: 0.4 }); // the jaw
  line(g, [[3.4, -30.6], [8, -29.6], [15.2, -31]], 0.8); for (const [x, s] of [[5.8, 1], [13.6, 0.95]]) claw(g, x, -29.4, 1.2 * s, 4.2 * s, BONE, 0.2);
  for (const [x, r] of [[7.6, 1.5], [12.6, 1.25]]) { glow(g, x, -35.4, 3, '255,190,50', 0.7); ink(g, ellipse(x, -35.4, r, r * 0.85), '#ffd23f', 0.4); g.fillStyle = INK; g.fill(ellipse(x + 0.5, -35.3, 0.42, 0.6)); }
  line(g, [[4.4, -38.4], [9, -36.6]], 1.5); line(g, [[11.4, -36.6], [14.8, -37.8]], 1.3); g.fillStyle = INK; g.fill(ellipse(11.4, -32.9, 0.45, 0.4)); g.fill(ellipse(13.2, -33, 0.45, 0.4));
  solid(g, [[9.6, -43.6], [9, -50, 1, -50.4 + step * 0.5], [-7, -50.6, -10.4, -44 + step], [-6.6, -46.4, -4.4, -45], [-5.4, -43.4, -8, -40.4 + step], [-3, -43.4, 0, -42.4], [4, -45, 9.6, -43.6]], HAIR, (h) => { for (const k of [0, 2]) line(h, [[7 - k, -45.6 + k * 0.4], [1 - k, -48 + k], [-6, -45.6 + k]], 0.45, '#5d474c'); }, FINE); part(g, [[1.4, -44.4], [2.8, -49.4], [6.4, -49], [6.2, -44.6]], BRASS, { w: 0.5, edge: 0.32 });
  horn(g, [2.4, -39.6], [-8.4, -45], [-8, -32.6], 3, BONE);
  g.restore();
  // the near arms
  { // a shoulder plate of bone
    const [e, h, a] = hands.u; const arm = () => { if (!blow) cleaver(g, h, a); limb4(g, [-11, -30], e, h, lighter(RED, 0.04), 3.8); if (blow) cleaver(g, h, a); fist(g, h, lighter(RED, 0.06), a); };
    if (!young) { const [e2, h2] = hands.l; const end = drums ? [4, -18.6] : [0.6, -21]; stick(g, h2, end); limb4(g, [-11, -21], e2, h2, RED, 3.1); fist(g, h2, lighter(RED, 0.06), -0.6); }
    arm();
    solid(g, [[-17, -28], [-17.6, -35.4, -10, -35.8], [-4.4, -35.4, -5, -29.4], [-10, -30.6, -17, -28]], BONE, (q) => line(q, [[-16, -30], [-10, -32.4], [-5.4, -31.4]], 0.45, darker(BONE, 0.4)), { w: 0.62, edge: 0.44 }); for (const [x, y] of [[-14.6, -34], [-9.6, -35.4]]) claw(g, x, y + 0.6, 1.2, 4, BONE, -1);
  }
  g.restore();
}
function turnIn(g, a) { g.translate(0, -10); g.rotate(a); g.translate(0, 10); }
/** Kingdom Rush's measure: about one and a half towers tall and nearly two wide. */
const sized = (draw, k) => (g, pose, young) => { g.save(); g.scale(k, k); draw(g, pose, young); g.restore(); };
export const bellymaw = sized(bellymawWhole, 0.94);
export const widow = sized(widowWhole, 0.92);
export const warlord = sized(warlordWhole, 0.8);
