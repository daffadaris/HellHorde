// What stands on one map only: ruins you restore and helpers you hire. Drawn like js/works.js, in game units, the ground under the middle at 0,0.
import { FLAT, INK, hash, darker, lighter, ellipse, shape, rect, ink, cel, line, glow, shadow, drum, block, rock, cone, house, flag } from './paint.js';
import { sign } from './icons.js';
import { worn } from './kingdom.js';

const WOOD = '#a86f3c';
const MARBLE = '#d8d3c4';
const flat = (g, path, color) => { g.fillStyle = color; g.fill(path); };
const byDepth = (n, turn, draw) => Array.from({ length: n }, (_, i) => [(i / n) * Math.PI * 2 + turn, i]).sort((a, b) => Math.sin(a[0]) - Math.sin(b[0])).forEach(([a, i]) => draw(a, i)); // the back ones first

// The board beside something you can still pay for.
function board(g, x, y, name) {
  shadow(g, x + 0.8, y + 0.2, 2.6, 1);
  cel(g, rect(x - 0.8, y - 5, 1.6, 5.4, 0.3), '#7a4a2a', 0.4, 0.5);
  g.save();
  g.translate(x, y - 7.4);
  g.rotate(0.07);
  cel(g, rect(-4.2, -3.7, 8.4, 7.4, 0.7), '#ead9b7', 0.7, 0.7);
  g.scale(0.34, 0.34);
  sign(g, name);
  g.restore();
}
const fire = (g, x, y, k = 1) => {
  glow(g, x, y - 2 * k, 6 * k, '255,150,50', 0.6);
  ink(g, shape([x - 1.8 * k, y], [x - 2.6 * k, y - 2.6 * k, x - 0.8 * k, y - 3.8 * k], [x - 0.4 * k, y - 2.8 * k], [x + 0.4 * k, y - 6 * k], [x + 1 * k, y - 3.2 * k], [x + 2.8 * k, y - 2.2 * k, x + 1.8 * k, y]), '#ff7a1e', 0.4, '#8a2410');
  flat(g, shape([x - 0.9 * k, y], [x - 1.2 * k, y - 1.6 * k, x + 0.2 * k, y - 3.4 * k], [x + 1.4 * k, y - 1.6 * k, x + 0.9 * k, y]), '#ffe27a');
};
const grass = (g, x, y, k = 1) => ink(g, shape([x - 2 * k, y + 0.4], [x - 2.4 * k, y - 1.6 * k], [x - 1 * k, y - 0.8 * k], [x - 0.3 * k, y - 2.6 * k], [x + 0.5 * k, y - 0.9 * k], [x + 1.9 * k, y - 1.9 * k], [x + 1.7 * k, y + 0.4]), '#7fae22', 0.35, '#35690c');

// A pale clearing, so they catch the eye on the dark ground of hell too.
function clearing(g, color) {
  const p = shape(...Array.from({ length: 30 }, (_, k) => { const a = (k / 30) * Math.PI * 2; const r = 1 - hash(k, 6) * 0.1; return [Math.cos(a) * 20.5 * r, 5 + Math.sin(a) * 8.6 * r]; }));
  ink(g, p, color, 0.6, darker(color, 0.55));
  g.save();
  g.clip(p);
  flat(g, ellipse(-3, 3.6, 14, 4.6), lighter(color, 0.2));
  g.restore();
}

/** By kind: `up` is whether it has been paid for. */
export const RELICS = {
  // A round temple on two steps. Three columns still carry a piece of the ring; restored, a caught storm hangs over it.
  shrine(g, up) {
    shadow(g, 1.8, 4.4, 17.5, 8);
    drum(g, 0, 4, 15.4, 2.2, darker(MARBLE, 0.16), { stones: 7 });
    drum(g, 0, 1.6, 12.8, 2.2, MARBLE, { stones: 5, deck: '#b9b3a6' });
    ink(g, ellipse(0, -0.6, 8.6, 8.6 * FLAT), up ? '#5c86c8' : '#a09a8c', 0.4);
    const [r, high, foot] = [10.4, up ? 10.4 : 13, -0.4];
    const column = (x, y, h) => {
      block(g, x, y + 0.7, 4.2, 1.2, 0.8, MARBLE);
      cel(g, rect(x - 1.5, y - h, 3, h - 0.2, 0.3), MARBLE, 0.7, 0.42);
      line(g, [[x + 0.1, y - h + 0.8], [x + 0.1, y - 1]], 0.3, darker(MARBLE, 0.4));
    };
    const at = (a) => [Math.cos(a) * r, foot + Math.sin(a) * r * FLAT];
    const storm = () => { // held above the ring by four sparks
      glow(g, 0, -19.6, 13, '110,180,255', 0.9);
      for (const s of [-1, 1]) for (const z of [[[s * 10.6, -14], [s * 8.4, -16.4], [s * 7.4, -15.4], [s * 4, -18.6]], [[s * 6, -9.8], [s * 5.4, -12.4], [s * 3.6, -12.4], [s * 2.4, -15.8]]]) { line(g, z, 1.7, '#2a56b0'); line(g, z, 0.9, '#fffbd0'); }
      ink(g, ellipse(0, -19.6, 5.4), '#3f7fe0', 0.7);
      flat(g, shape([-4, -18], [-4.6, -22.6, 0.6, -24.2], [-1.2, -21.6, 2.2, -21.4], [0.4, -17.8, -4, -18]), '#9ad8ff');
      const z = [[-0.6, -23], [1.4, -20.6], [-0.8, -19.4], [1.8, -16.2]];
      line(g, z, 1.6, '#2a56b0'); line(g, z, 0.9, '#fffbd0');
    };
    byDepth(7, 0.22, (a, i) => {
      const [x, y] = at(a);
      if (up) { if (i === 2 || Math.sin(a) < 0) return column(x, y, high); return; }
      if (i > 3) column(x, y, high); else column(x, y, [3.4, 2, 5.4, 2.6][i]);
    });
    if (up) {
      drum(g, 0, 0.8, 3.6, 3.4, '#8f9cc0', { deck: '#dff0ff' });
      byDepth(7, 0.22, (a, i) => { if (i !== 2 && Math.sin(a) >= 0) column(...at(a), high); });
      const ring = new Path2D(ellipse(0, foot - high, r + 2.6, (r + 2.6) * FLAT));
      ring.addPath(ellipse(0, foot - high - 0.2, r - 1.8, (r - 1.8) * FLAT));
      const side = new Path2D(); // the front edge of the ring
      side.ellipse(0, foot - high, r + 2.6, (r + 2.6) * FLAT, 0, 0, Math.PI);
      side.ellipse(0, foot - high - 2.6, r + 2.6, (r + 2.6) * FLAT, 0, Math.PI, 0, true);
      side.closePath();
      g.save(); g.translate(0, -2.6);
      g.lineWidth = 0.9; g.strokeStyle = INK; g.stroke(ring); g.fillStyle = lighter(MARBLE, 0.4); g.fill(ring, 'evenodd');
      g.restore();
      cel(g, side, MARBLE, 1.4);
      for (let i = 1; i < 8; i++) { const a = (i / 8) * Math.PI; const [x, y] = [Math.cos(a) * (r + 2.6), foot - high + Math.sin(a) * (r + 2.6) * FLAT]; ink(g, rect(x - 0.7, y - 1.9, 1.4, 1.2), '#ffc233', 0.25); }
      storm();
    } else {
      cel(g, shape([-10.8, -16.6], [-9.4, -18.4], [-4.6, -19.6], [1.8, -19.8], [9.6, -17.8], [11.8, -16.2], [11.4, -13.4], [8.4, -14.6], [0, -16.2], [-6, -15.4], [-10.6, -13.6]), MARBLE, 1.2); // what is left of the ring
      for (const [x, y, w, a] of [[-10, 8, 6.4, 0.3], [3.4, 9.6, 5, -0.2]]) { g.save(); g.translate(x, y); g.rotate(a); shadow(g, 0.6, 1.6, w * 0.6, 1.2); cel(g, rect(-w / 2, -1.7, w, 3.2, 0.5), MARBLE, 0.8); ink(g, ellipse(w / 2, -0.1, 0.9, 1.6), lighter(MARBLE, 0.4), 0.4); g.restore(); }
      grass(g, -5.4, 4.6, 1.1); grass(g, 7.6, 5.4, 0.9); grass(g, -13.4, 3.4, 0.8);
      line(g, [[-3.6, -1.4], [-1, -0.4], [0.4, -1.6], [3.4, 0.2]], 0.4, '#5f594e');
      board(g, 13.4, 8.6, 'hammer');
    }
  },
  // A giant's front door. While nobody pays him he only looks out of it.
  cave(g, up) {
    const stone = '#9a9184';
    shadow(g, 2, 5, 18.5, 7.6);
    cel(g, shape([-17, 5.6], [-17.4, 0, -13.6, -3.4], [-12.8, -10, -7, -12.4], [-3.6, -18.6, 3, -17.4], [9.6, -17, 11.4, -10.4], [16.6, -7, 16.4, 0], [18, 3.4, 16.6, 6], [0, 8.6, -17, 5.6]), stone, 2.6);
    for (const p of [[[-12.6, -3], [-9, -5], [-8.6, -9.4]], [[11, -9.4], [9.4, -5.4], [12.4, -2.6]], [[-4.4, -16.4], [-2.6, -13.4]]]) line(g, p, 0.45, darker(stone, 0.55));
    ink(g, shape([-13.4, -4.6], [-12.4, -10.6, -7, -12.8], [-3.4, -19.4, 3.2, -18], [9.8, -17.4, 11.8, -10.4], [9.6, -11.6, 8.4, -13], [6.6, -11.4, 4.6, -14.6], [2.4, -12.6, 0.4, -15.4], [-2.6, -12.6, -4.4, -13.6], [-7, -8, -8.6, -10.6], [-11, -8, -13.4, -4.6]), '#7fae22', 0.55, '#35690c');
    flat(g, shape([-12, -7.4], [-11.2, -10.8, -6.8, -12], [-3, -18.2, 3, -17], [-1, -16.6, -3.6, -14.4], [-6.2, -10.6, -8.6, -11.8], [-10.4, -9.8, -12, -7.4]), '#a5cf3a');
    ink(g, shape([-8.4, 6.6], [-8.8, -3.6, -5.4, -7.6], [-1, -11.6, 4.6, -8.6], [8.6, -5, 8, 6.4], [0, 7.8, -8.4, 6.6]), '#241a20', 0.7);
    flat(g, shape([-6.4, 6.8], [-6.6, -2.4, -3.8, -5.6], [0, -8.2, 3.6, -6.2], [6.2, -3.4, 6, 6.6]), up ? '#6b3a22' : '#170f14');
    for (const [x, y, r] of [[-11.6, 7.4, 3.6], [11.6, 7.6, 3.2], [-7.4, 8.8, 2]]) rock(g, x, y, r, stone);
    grass(g, 14.6, 7.6); grass(g, -15.4, 7.4, 0.8);
    if (up) {
      fire(g, 0.4, 6.6, 1.25);
      for (const s of [-1, 1]) line(g, [[0.4 - s * 3, 7.4], [0.4 + s * 3, 6]], 1.5, INK), line(g, [[0.4 - s * 3, 7.4], [0.4 + s * 3, 6]], 0.8, WOOD);
      flag(g, 6.4, -14.6, 7.4, worn('#3f74d6'));
    } else {
      for (const s of [-1, 1]) ink(g, shape([0.2 + s * 1, -1.6], [0.2 + s * 3.6, -3], [0.2 + s * 3.2, -0.7], [0.2 + s * 1.5, -0.5]), '#ffd84a', 0.3);
      flat(g, shape([-3, 2.6], [0.2, 1.6, 3.4, 2.6], [2.8, 4], [1.6, 3], [0.8, 4.2], [-0.4, 3], [-1.4, 4], [-2.2, 3]), '#4a3a40'); // and grins
      board(g, 15, 10.4, 'coin');
    }
  },
  // Twigs as thick as arms, woven into a bowl on a stump of black rock. An egg nobody warms, or the dragon that came out of it.
  nest(g, up) {
    const black = '#6b5a6c';
    clearing(g, '#a8958a');
    shadow(g, 2, 6, 17, 7.4);
    for (const [x, h, w] of [[-12.4, 7, 4], [12.8, 8.4, 4.4]]) cel(g, shape([x - w, 6], [x - w * 0.4, 6 - h * 0.6], [x + w * 0.1, 6 - h], [x + w * 0.5, 6 - h * 0.5], [x + w, 6.4]), black, 1);
    cel(g, shape([-11.6, 6.4], [-9.4, 0], [-10, -4], [10, -4], [9, 0.4], [11.6, 6.4], [4, 8.6], [-4, 8.6]), black, 2);
    for (const p of [[[-5, -2], [-6.4, 2], [-4.6, 7.6]], [[3.4, -2], [4.8, 2.4], [3.4, 7.8]]]) line(g, p, 0.5, darker(black, 0.6));
    const twigs = (front) => {
      for (let i = 0; i < 22; i++) {
        const a = (front ? 0 : Math.PI) + ((i % 11) / 10) * Math.PI;
        const [x, y] = [Math.cos(a) * 12.6, -4.6 + Math.sin(a) * 12.6 * 0.4 + (i > 10 ? 2.2 : -0.6)];
        const t = -Math.cos(a) * 0.5 + (hash(i, front ? 3 : 7) - 0.5) * 0.9;
        const l = 4.4 + hash(i, 11) * 2.6;
        const p = [[x - Math.cos(t) * l, y - Math.sin(t) * l * 0.6], [x + Math.cos(t) * l, y + Math.sin(t) * l * 0.6]];
        line(g, p, 2.3); line(g, p, 1.4, ['#b98046', '#d3a05c', '#94602f'][i % 3]);
      }
    };
    cel(g, shape([-13, -6], [-11.4, 0.6, 0, 1.4], [11.4, 0.6, 13, -6]), '#94602f', 1.6);
    twigs(false);
    ink(g, ellipse(0, -5.4, 11, 4.2), '#3a2418', 0.4);
    if (up) dragon(g);
    else {
      cel(g, shape([-4.4, -4], [-5.4, -11, 0, -15.4], [5.4, -11, 4.4, -4], [0, -2.4, -4.4, -4]), '#b9d3cb', 1.4);
      for (const [x, y, r] of [[-1.6, -9.6, 0.9], [1.7, -7, 1.1], [1, -11.4, 0.6]]) flat(g, ellipse(x, y, r, r * 1.2), '#5f7a76');
      line(g, [[-3.6, -7.6], [-2, -6.6], [-1.4, -8], [0.4, -6.4]], 0.5, '#33403f');
    }
    twigs(true);
    if (!up) board(g, 14.6, 10.6, 'hammer');
  },
  // A log house with a buck's antlers over the door.
  lodge(g, up) {
    const log = '#b87a44';
    clearing(g, '#a8958a');
    shadow(g, 2, 6, 18, 7.4);
    if (up) for (const x of [-15, 14.6]) { cel(g, rect(x - 0.7, -4, 1.4, 10, 0.3), WOOD, 0.4); }
    house(g, 0, 6, 19, 9, 8.4, log, up ? '#3fa356' : '#93a077', true, 7);
    for (let y = 4; y > -3; y -= 2.2) line(g, [[-9.2, y], [9.2, y]], 0.4, darker(log, 0.5));
    for (const s of [-1, 1]) for (let y = 5; y > -3; y -= 2.2) ink(g, ellipse(s * 9.6, y - 0.1, 1.15), '#d9a468', 0.4);
    cel(g, rect(-3, -2.6, 6, 8.8, 0.6), '#5a3620', 0.7);
    ink(g, ellipse(1.7, 2, 0.5), '#ffc233', 0.2);
    for (const s of [-1, 1]) { ink(g, rect(s * 6.2 - 1.5, -1.6, 3, 3.2, 0.4), up ? '#ffd45a' : '#2b2430', 0.5); line(g, [[s * 6.2, -1.6], [s * 6.2, 1.6]], 0.35); }
    for (const s of [-1, 1]) { // antlers
      for (const [w, c] of [[1.9, INK], [1.05, '#f3e6c8']]) { line(g, [[s * 0.8, -5], [s * 3.4, -6.4], [s * 5, -9.4], [s * 4.6, -12]], w, c); line(g, [[s * 3.2, -6.3], [s * 6.6, -6.8]], w, c); line(g, [[s * 4.6, -8.6], [s * 7.4, -10]], w, c); line(g, [[s * 2.4, -5.8], [s * 2.2, -9]], w, c); }
    }
    cel(g, shape([-1.6, -6.2], [1.6, -6.2], [1.1, -3.4], [0, -2.4], [-1.1, -3.4]), '#a5714a', 0.5);
    if (up) {
      flag(g, 0, -11, 8, '#4fae5c');
      for (const [x, d] of [[-15, 1], [14.6, -1]]) { g.save(); g.translate(x, -4.6); ink(g, ellipse(0, 0, 4, 4.4), '#f3e6c8', 0.6); ink(g, ellipse(0, 0, 2.6, 2.9), '#e2574a', 0.25); ink(g, ellipse(0, 0, 1.1, 1.2), '#ffd45a', 0.2); line(g, [[0, 0], [d * 5.6, -2.8]], 0.9); line(g, [[0, 0], [d * 5.6, -2.8]], 0.4, '#f4f1ea'); g.restore(); }
    } else {
      line(g, [[3.6, -7.2], [8.4, -2.6]], 1.6); line(g, [[3.6, -7.2], [8.4, -2.6]], 0.9, WOOD); // boarded up
      grass(g, -8.6, 7.4); grass(g, 6.8, 7.8, 1.1);
      board(g, 15, 9.8, 'coin');
    }
  },
  // A white tower on black rocks. The top has fallen in; restored, its lamp throws two beams.
  light(g, up) {
    const lime = up ? '#f1ebdc' : '#c9c1b0';
    shadow(g, 2, 6, 17, 7);
    for (const [x, y, r] of [[-10.6, 5.4, 5], [10.8, 5.8, 4.6], [-4.6, 8.4, 3.6], [5.4, 8.8, 3.2]]) rock(g, x, y, r, '#8a8088');
    drum(g, 0, 4.6, 9.4, 3, '#a59a8c', { stones: 6 });
    const wide = (h) => 7.6 - h * 0.17; // it grows thinner towards the top
    const band = (from, to, color) => {
      const [a, b] = [wide(from), wide(to)];
      cel(g, shape([-a, 1.4 - from], [-b, 1.4 - to], [b, 1.4 - to], [a, 1.4 - from], [a, 1.4 - from + a * FLAT * 1.1, 0, 1.4 - from + a * FLAT * 1.1], [-a, 1.4 - from + a * FLAT * 1.1, -a, 1.4 - from]), color, 1.8);
    };
    const red = up ? '#dc4a34' : '#a8695c';
    if (up) {
      for (const s of [-1, 1]) for (const [to, k] of [[15, 0.5], [19, 0.75], [23, 1]]) { g.fillStyle = 'rgba(255,236,150,.22)'; g.fill(shape([0, -22.6], [s * to, -21.4 - 5 * k], [s * (to + 1.6), -21.4, s * to, -21.4 + 5 * k], [0, -20.2])); }
      glow(g, 0, -21.4, 12, '255,225,120', 0.9);
      ink(g, rect(-2.6, -24.4, 5.2, 6, 0.6), '#ffe88a', 0.6);
      flat(g, ellipse(-0.4, -21.4, 1.3, 1.9), '#fffbe0');
      for (const x of [-2.6, 2.6]) line(g, [[x, -24.4], [x, -18.6]], 0.7);
      cone(g, 0, -24, 4, 4.6, '#dc4a34');
      ink(g, ellipse(0, -28.8, 0.9), '#ffc233', 0.35);
      for (const [f, t, c] of [[12, 17, lime], [8, 12.6, red], [4, 8.6, lime], [0, 4.6, red]]) band(f, t, c);
      drum(g, 0, -16.6, 6, 1.5, '#8c7f74', { deck: '#b8ab9c' });
      for (const x of [-5.4, -2.8, 2.8, 5.4]) line(g, [[x, -17.6 + (Math.abs(x) < 4 ? 1.6 : 0)], [x, -20 + (Math.abs(x) < 4 ? 1.6 : 0)]], 0.6);
      line(g, [[-5.6, -20], [-2.8, -18.4], [2.8, -18.4], [5.6, -20]], 0.7);
      ink(g, rect(-2.6, -24, 5.2, 5.2, 0.6), '#ffe88a', 0.5); line(g, [[0, -24], [0, -18.8]], 0.5);
    } else {
      cel(g, shape([-6.2, -5], [-5.4, -11.6], [-3.2, -10], [-1.6, -13.8], [0.4, -10.6], [2.8, -12], [3.4, -8.6], [6, -7.6], [6.2, -5], [0, -2]), lime, 1.6);
      for (const [f, t, c] of [[4, 8, lime], [0, 4.6, red]]) band(f, t, c);
      line(g, [[-1.6, -13], [-0.4, -9.4], [-2, -6.6], [-0.6, -3.4]], 0.5, '#5f564e');
      for (const [x, y, w, a] of [[-11.4, 9.6, 6, 0.4], [9.8, 10.2, 5, -0.3]]) { g.save(); g.translate(x, y); g.rotate(a); cel(g, rect(-w / 2, -1.7, w, 3.4, 0.5), a > 0 ? red : lime, 0.8); g.restore(); }
      grass(g, -7, 7.4); grass(g, 7.4, 6.6, 0.9);
    }
    ink(g, shape([-2.2, 5.2], [-2.2, 1.6], [-2.2, -0.6, 0, -0.6], [2.2, -0.6, 2.2, 1.6], [2.2, 5.2]), up ? '#7a4526' : '#241a1c', 0.6);
    if (up) ink(g, rect(-1, -9.6, 2, 2.8, 1), '#ffd45a', 0.4); else { ink(g, rect(-1, -7.4, 2, 2.6, 1), '#241a1c', 0.4); board(g, 15.4, 8.4, 'hammer'); }
  },
  // A gable with an empty arch, and the bell on the ground before it. Restored, the bell hangs again.
  chapel(g, up) {
    const [stone, roof] = ['#c3b8a4', '#5d6f9e'];
    shadow(g, 2, 5, 17, 7);
    const bell = (x, y, k, a = 0) => {
      g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k);
      ink(g, ellipse(0, 1, 1.1, 1.3), '#7a4a1c', 0.4);
      cel(g, shape([-4.4, 0.6], [-3, -1.4, -2.8, -4.4], [-2.4, -7.4, 0, -7.6], [2.4, -7.4, 2.8, -4.4], [3, -1.4, 4.4, 0.6], [0, 2, -4.4, 0.6]), '#ffc233', 1, 0.55);
      line(g, [[-3.4, -1.4], [0, -0.4], [3.4, -1.4]], 0.5, '#a86a10');
      g.restore();
    };
    if (up) {
      house(g, 5, 5.4, 18, 7, 7, stone, roof);
      cel(g, rect(-13.4, -14, 11, 20, 0.4), stone, 1.6, 0.55);
      ink(g, shape([-11.4, -4.6], [-11.4, -9.4], [-11.4, -12.6, -7.9, -12.6], [-4.4, -12.6, -4.4, -9.4], [-4.4, -4.6]), '#3a2a3a', 0.5);
      glow(g, -7.9, -8.4, 9, '255,220,120', 0.7);
      bell(-7.9, -6.4, 0.72);
      cel(g, shape([-15, -13.4], [-7.9, -25], [-0.8, -13.4], [-7.9, -11.4, -15, -13.4]), roof, 1.6, 0.6);
      line(g, [[-7.9, -24.6], [-7.9, -28]], 1.2); ink(g, ellipse(-7.9, -28.2, 1.5), '#ffc233', 0.45);
      ink(g, shape([-10, 6], [-10, 1.6], [-10, -1, -7.9, -1], [-5.8, -1, -5.8, 1.6], [-5.8, 6]), '#7a4526', 0.5);
      for (const x of [2, 7.4, 12]) ink(g, rect(x - 0.9, -0.8, 1.8, 3.8, 0.9), '#ffd45a', 0.35);
    } else {
      cel(g, shape([-13, 4], [-13, -5], [-8, -11], [-4.4, -13.4], [-1, -18], [3, -13.4], [6, -12.2], [8, -7], [11.6, -5.4], [11.6, 4]), stone, 2, 0.6);
      ink(g, shape([-4.4, 1.6], [-4.4, -5], [-4.4, -10, -0.6, -11], [3.2, -10, 3.2, -5], [3.2, 1.6]), '#7d9a34', 0.55); // sky and grass show through the arch
      line(g, [[-0.6, -10.6], [-0.6, 1.4]], 1.1, stone); line(g, [[-4, -4.6], [3, -4.6]], 1, stone);
      for (const [x, y] of [[-10, -3], [-8, 1], [6.4, -3.6], [8.8, 0.6], [5.4, -9]]) ink(g, rect(x - 1.3, y - 0.8, 2.6, 1.4, 0.3), darker(stone, 0.16), 0.2, darker(stone, 0.5));
      ink(g, shape([4, -12.6], [8, -9, 7.6, -4], [9.4, -1, 8, 2.8], [11, 2, 11.8, -3], [11, -8, 4, -12.6]), '#7fae22', 0.4, '#35690c'); // ivy
      for (const [x, y, r] of [[-14.4, 6, 2.6], [13.4, 6, 2.2], [9, 8, 1.7]]) rock(g, x, y, r, stone);
      bell(-7.4, 7.4, 1, 0.9);
      grass(g, -1.6, 5.4); grass(g, 5, 6.6, 0.8);
      board(g, 17, 10, 'hammer');
    }
  },
  // A barrow with a stone door between two swords. When they are awake, a rider of blue light stands on top.
  tomb(g, up) {
    const [turf, stone] = ['#7f9a2c', '#aaa296'];
    shadow(g, 2, 5, 18.5, 7.4);
    cel(g, shape([-18, 5.4], [-16, -4, -9, -7.6], [0, -11.4, 9, -7.6], [16, -4, 18, 5.4], [0, 9.4, -18, 5.4]), turf, 2.6, 0.6, '#35480c');
    for (const [x, y] of [[-12, 0], [-9.6, -4.4], [11.4, -2], [13.4, 2.2]]) grass(g, x, y, 0.7);
    cel(g, shape([-8.4, 7.6], [-8, -2.6], [-5.6, -5.4], [5.6, -5.4], [8, -2.6], [8.4, 7.6], [0, 9], [-8.4, 7.6]), stone, 1.4, 0.55);
    const gap = shape([-4.6, 8], [-4.6, 0.6], [-4.6, -3, 0, -3], [4.6, -3, 4.6, 0.6], [4.6, 8]);
    ink(g, gap, up ? '#2c5a9c' : '#8a8378', 0.5);
    if (up) { flat(g, shape([-3, 8], [-3, 1.6], [-3, -1, 0, -1], [3, -1, 3, 1.6], [3, 8]), '#7cc4f4'); flat(g, shape([-1.6, 8], [-1.6, 3], [0, 1.4], [1.6, 3], [1.6, 8]), '#e4f6ff'); glow(g, 0, 4, 12, '130,200,255', 0.6); }
    else { line(g, [[0, -2.6], [0, 7.8]], 0.5); ink(g, shape([-2.2, 0.4], [2.2, 0.4], [2.2, 3, 0, 5], [-2.2, 3, -2.2, 0.4]), '#6d675e', 0.3); line(g, [[-3.6, -1.4], [-2.4, 1], [-3.4, 3]], 0.35); }
    for (const s of [-1, 1]) { // swords stuck in the ground
      const x = s * 11.6;
      cel(g, shape([x - 0.9, 7.6], [x - 0.9, -3], [x + 0.9, -3], [x + 0.9, 7.6]), '#c8ced8', 0.5, 0.45);
      cel(g, rect(x - 3, -4.2, 6, 1.6, 0.5), '#a87c30', 0.4, 0.45); cel(g, rect(x - 0.6, -8, 1.2, 3.8, 0.4), '#6e3f1c', 0.3, 0.4); ink(g, ellipse(x, -8.4, 1), '#ffc233', 0.35);
    }
    if (up) { g.save(); g.translate(0, -8); g.scale(1.25, 1.25); rider(g, 0); g.restore(); } else { cel(g, shape([-3.4, -8.6], [-3.8, -13.4, 0, -13.8], [3.8, -13.4, 3.4, -8.6], [0, -7.8]), '#8f98a6', 1, 0.5); line(g, [[-2.4, -11], [2.4, -11]], 0.9); line(g, [[0, -10.8], [0, -8.4]], 0.6); board(g, 18, 9.6, 'coin'); } // a helmet somebody left
  },
  // A throwing engine from an older war. Broken, the arm lies in the grass and a wheel is off; `thrown` shows it just after a shot.
  mangonel(g, up, thrown) {
    const pale = '#c08a50';
    shadow(g, 1, 5.4, 18, 6.4);
    const wheel = (x, y, r = 4.2) => { cel(g, ellipse(x, y, r), WOOD, 1, 0.55); ink(g, ellipse(x, y, r * 0.62), darker(WOOD, 0.35), 0.4); for (const a of [0.4, 1.45, 2.5]) line(g, [[x - Math.cos(a) * r * 0.7, y - Math.sin(a) * r * 0.7], [x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7]], 1, pale); ink(g, ellipse(x, y, 1.1), '#8d96a2', 0.35); };
    const beam = (a, b, w, color = WOOD) => { line(g, [a, b], w + 1.1); line(g, [a, b], w, color); };
    const arm = (x, y, a, load) => { // from the axle up to the bowl
      g.save(); g.translate(x, y); g.rotate(a);
      beam([0, 3], [0, -17], 2, pale);
      for (const v of [-4, -9]) line(g, [[-1.4, v], [1.4, v + 0.6]], 0.9, '#6b4226');
      if (load) rock(g, 0, -17.4, 3.4, '#a8a29e', 5.4);
      cel(g, shape([-4.6, -19], [-4, -14, 0, -14], [4, -14, 4.6, -19], [0, -16.6, -4.6, -19]), darker(WOOD, 0.12), 0.8, 0.5);
      g.restore();
    };
    if (up) {
      wheel(-9, 2.6); wheel(9, 2.6);
      beam([-14, 2], [14, 2], 2.6);
      if (!thrown) arm(-3, 0.6, -1.02, true);
      beam([-6, 1], [3, -14], 2.4); beam([10.4, 1], [3.4, -14], 2.4); beam([-1.6, -14.4], [8, -14.4], 2.8); ink(g, rect(-0.4, -16.4, 6.8, 4, 1.4), '#c8553a', 0.5); // the padded bar that stops the arm
      if (thrown) arm(-3, 0.6, 0.3, false);
      ink(g, ellipse(-3, 0.8, 3, 2.6), '#e6d3a6', 0.5); line(g, [[-5, 0], [-1, 1.8]], 0.5); line(g, [[-5, 1.8], [-1, 0]], 0.5); // the twisted rope
      cel(g, shape([-16, 7.4], [16, 7.4], [15.4, 4.4], [-15.4, 4.4]), WOOD, 0.8, 0.5);
      wheel(-10.4, 7.4, 4.6); wheel(10.4, 7.4, 4.6);
      for (const [x, y] of [[16.6, 10], [19.4, 8.4], [18, 6.6]]) rock(g, x, y, 1.9, '#a8a29e');
    } else {
      wheel(-9, 2.6);
      beam([-12, 4], [13, 0.4], 2.6); beam([-4, 2], [2.4, -10], 2.4); beam([9.6, 0.6], [6.4, -7.4], 2.4);
      cel(g, shape([-14, 8.4], [15, 4.6], [14.4, 1.8], [-14.6, 5.4]), WOOD, 0.8, 0.5);
      wheel(-9.6, 8, 4.6);
      g.save(); g.translate(-9, 13); g.rotate(1.5); arm(0, 0, 0, false); g.restore();
      g.save(); g.translate(-17, 10); g.scale(1, 0.55); wheel(0, 0, 4.4); g.restore();
      ink(g, shape([3, -9], [6, -5, 5, 0], [7.4, 3, 6, 6], [8.6, 5, 9, 0], [8.6, -5, 3, -9]), '#7fae22', 0.4, '#35690c'); // ivy
      grass(g, -4, 9.6); grass(g, 5, 9.4, 0.8);
      board(g, 18, 9, 'hammer');
    }
  },
  // A stump of basalt columns with straw on top. Untamed, the griffin sleeps with its beak in its feathers; tamed it sits up and watches the road.
  griffin(g, up, away) {
    const stone = '#7c7488';
    clearing(g, '#a59a98');
    shadow(g, 2, 6.4, 16, 6.6);
    for (const [x, top, base, w] of [[-7, -5.4, 4.4, 3.4], [7.4, -4.4, 4.6, 3.4], [0.4, -8.6, 5.4, 3.8], [-11, 0.6, 6.2, 3], [11.4, 1.4, 6.6, 2.8], [-4, -5, 7.6, 3.6], [4.2, -6, 7.8, 3.6]]) { // six-sided, the back ones first
      cel(g, shape([x - w, top], [x + w, top], [x + w, base], [x + w * 0.5, base + 1.4], [x - w * 0.5, base + 1.4], [x - w, base]), stone, 1.2, 0.6);
      line(g, [[x + w * 0.5, top + 1.4], [x + w * 0.5, base + 1.2]], 0.5, darker(stone, 0.45));
      ink(g, shape([x - w, top], [x - w * 0.5, top - 1.4], [x + w * 0.5, top - 1.4], [x + w, top], [x + w * 0.5, top + 1.4], [x - w * 0.5, top + 1.4]), lighter(stone, 0.3), 0.5);
    }
    ink(g, shape([-9, -6], [-6, -9.4, 0, -9], [7, -9.6, 9, -5.8], [4, -3.4], [0, -4.6], [-5, -3]), '#d8b45c', 0.6); // straw
    for (const [x, y, a] of [[-8.4, -5.4, -0.4], [-4, -4, 0.5], [2, -4.4, -0.2], [7.6, -5, 0.5], [-1, -6.4, 0.1]]) line(g, [[x - 2, y - a * 2], [x + 2, y + a * 2]], 0.6, '#94702c');
    if (away) { ink(g, shape([-3, -7], [1, -9, 4, -7.6], [1, -6, -3, -7]), FEATHER[0], 0.35); return; }
    if (up) { g.save(); g.translate(-1, -6); sitting(g); g.restore(); return; }
    const [wing, fur, white] = FEATHER;
    cel(g, shape([-10, -6], [-10.4, -13, -2, -13.4], [7, -13.4, 8.4, -6], [0, -4, -10, -6]), fur, 1.6); // curled up
    cel(g, shape([8, -7.4], [4.4, -10.8, 1, -9], [-2, -7.4, -1.6, -5.4], [3, -4.4, 8, -7.4]), white, 1); ink(g, shape([-1.8, -8], [-4.6, -6.6, -3.8, -4.4], [-1, -5.4]), '#ffb62e', 0.45); line(g, [[1.6, -7.4], [3.6, -7]], 0.6);
    cel(g, shape([-8.6, -8], [-8, -14.6, 0, -14.8], [7, -14, 9.4, -8.4], [6, -9.4], [4.6, -7.8], [2, -9.2], [-0.4, -7.4], [-3, -9], [-5.6, -7]), wing, 1.2);
    line(g, [[-10, -6.4], [-13, -4], [-12.4, 0.4]], 1.8); line(g, [[-10, -6.4], [-13, -4], [-12.4, 0.4]], 0.9, fur); ink(g, ellipse(-12.4, 1.2, 1.3, 1.8), wing, 0.4);
    board(g, 15.4, 11, 'coin');
  },
  // Two posts, a gate board between them and a wheel to wind it up with. `open`: the fire runs out into the channel.
  sluice(g, up, open) {
    const stone = '#8d8494';
    shadow(g, 0, 7, 18, 6);
    const post = (x, h, lean = 0) => { line(g, [[x, 7], [x + lean, 7 - h]], 3.6); line(g, [[x, 7], [x + lean, 7 - h]], 2.4, WOOD); line(g, [[x - 0.7, 6], [x + lean - 0.7, 8 - h]], 0.6, '#c08a50'); };
    const wheel = (x, y, r) => { cel(g, ellipse(x, y, r), '#a9aebb', 0.8, 0.55); ink(g, ellipse(x, y, r * 0.62), '#4b4556', 0.4); for (const a of [0.2, 1.25, 2.3]) line(g, [[x - Math.cos(a) * r * 0.8, y - Math.sin(a) * r * 0.8], [x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8]], 1, '#a9aebb'); ink(g, ellipse(x, y, 1.1), '#ffb62e', 0.35); };
    cel(g, shape([-19, 8], [-18, -5], [-7, -6.4], [-7, 8.6]), stone, 1.6, 0.6); cel(g, shape([19, 8], [18, -5], [7, -6.4], [7, 8.6]), stone, 1.6, 0.6); // the dam
    for (const s of [-1, 1]) for (const [x, y] of [[10, -2], [14, 2.4], [9.6, 5]]) line(g, [[s * (x - 2), y], [s * (x + 2.4), y]], 0.5, darker(stone, 0.45));
    ink(g, rect(-7, -7, 14, 15.4), '#2a1a22', 0.5);
    if (open) {
      glow(g, 0, 4, 20, '255,140,40', 0.55);
      ink(g, shape([-6.4, -2], [6.4, -2], [7, 5], [10.4, 9, 8, 11], [0, 13, -8, 11], [-10.4, 9, -7, 5]), '#ff7a1e', 0.5, '#8a2410');
      flat(g, shape([-3.6, -2], [3.8, -2], [4, 5], [5, 8.4, 0, 9.4], [-5, 8.4, -4, 5]), '#ffd34a');
    } else { for (const [x, k] of [[-4.6, 0.7], [1, 1], [4.8, 0.6]]) flat(g, shape([x - 0.5, 8], [x - 0.3, 4 - k], [x + 0.5, 8]), '#ff8a1e'); } // it seeps through the cracks
    const lift = open ? -9.4 : 0;
    if (up) {
      for (const x of [-4.8, -1.6, 1.6, 4.8]) cel(g, rect(x - 1.6, -6 + lift, 3.2, 12.6), '#8a5a34', 0.7, 0.5);
      for (const y of [-3.6, 3]) { ink(g, rect(-6.6, y + lift, 13.2, 1.8, 0.4), '#a9aebb', 0.45); for (const x of [-4.8, 0, 4.8]) flat(g, ellipse(x, y + 0.9 + lift, 0.45), INK); }
      for (const x of [-3.6, 3.6]) line(g, [[x, -6 + lift], [x, -19]], 0.8, '#565059'); // chains
      post(-8.4, 27); post(8.4, 27);
      cel(g, rect(-11.4, -21.4, 22.8, 3.6, 0.6), WOOD, 0.8, 0.55);
      wheel(0, -20, 5);
      for (const x of [-12.6, 12.6]) { ink(g, shape([x - 1.6, -9], [x + 1.6, -9], [x + 1, -6], [x - 1, -6]), '#565059', 0.4); fire(g, x, -8.8, 0.8); }
    } else {
      cel(g, shape([-6.6, -2], [-3.6, -4.4], [-3.4, 7.4], [-6.6, 7.4]), '#8a5a34', 0.7, 0.5); cel(g, shape([-3, 0.4], [-0.2, -2], [0, 7.4], [-3, 7.4]), '#8a5a34', 0.7, 0.5); cel(g, shape([3.6, -4.4], [6.6, -1], [6.6, 7.4], [3.4, 7.4]), '#8a5a34', 0.7, 0.5);
      post(-8.4, 23, -0.8); post(8.4, 13, 1.4);
      g.save(); g.translate(1, -9); g.rotate(0.46); cel(g, rect(-12, -1.8, 21, 3.4, 0.6), WOOD, 0.8, 0.5); g.restore(); // the beam came down on one side
      g.save(); g.translate(-15.4, 10); g.scale(1, 0.6); wheel(0, 0, 5); g.restore();
      board(g, 17.4, 11.4, 'hammer');
    }
  },
  // Crates and an awning. Until it is hired the wagon stands here too; then it is on the road.
  caravan(g, up) {
    shadow(g, 1, 5.4, 18, 6.6);
    const crate = (x, y, k) => { block(g, x, y, 6 * k, 5 * k, 2 * k, WOOD); line(g, [[x - 2.6 * k, y - 4.6 * k], [x + 2.6 * k, y - 0.4 * k]], 0.5, darker(WOOD, 0.4)); };
    const sack = (x, y) => cel(g, shape([x - 2.8, y], [x - 3.6, y - 4.4, x - 0.8, y - 5.6], [x - 1.4, y - 7], [x + 1.4, y - 7], [x + 0.8, y - 5.6], [x + 3.6, y - 4.4, x + 2.8, y]), '#dcc79a', 0.8, 0.55);
    for (const x of [-13, 1]) { line(g, [[x, 4], [x, -12]], 1.9); line(g, [[x, 4], [x, -12]], 1, '#c08a50'); }
    crate(-8.6, 3.4, 1); crate(-3, 3.8, 0.9); crate(-6, -1.6, 0.85); sack(3.4, 4);
    for (let i = 0; i < 4; i++) cel(g, shape([-15.6 + i * 4.8, -8], [-13.6 + i * 4.2, -14.6], [-9.4 + i * 4.2, -14.6], [-10.8 + i * 4.8, -8], [-13.2 + i * 4.8, -5.6, -15.6 + i * 4.8, -8]), i % 2 ? '#f3e8d0' : '#2f8f8a', 0.8, 0.5); // the awning
    if (up) { sack(9, 5.4); crate(12.6, 1.6, 0.9); flag(g, 1, -14, 5.4, '#2f8f8a', 5.6); ink(g, ellipse(9.6, 9, 3.2, 1.6), '#ffc233', 0.45); ink(g, ellipse(8.6, 8, 2.2, 1.2), '#ffd45a', 0.4); }
    else { g.save(); g.translate(14, 7.4); g.scale(0.86, 0.86); cart(g, 0); g.restore(); board(g, -16.4, 10.4, 'coin'); }
  },
  // At anchor with its sails furled until it is paid; then under full sail, with the gun ports open.
  ship(g, up) {
    const [hull, pale] = ['#7d4a2c', '#f0c060'];
    flat(g, ellipse(0, 6, 21, 5), '#c4eef0');
    flat(g, ellipse(1, 6.6, 16, 3.4), '#3f9fc0');
    const mast = (x, h) => { line(g, [[x, 0], [x, -h]], 1.9); line(g, [[x, 0], [x, -h]], 1, '#c08a50'); };
    line(g, [[14, -4.6], [21, -8.6]], 1.8); line(g, [[14, -4.6], [21, -8.6]], 0.9, '#c08a50'); // bowsprit
    mast(-7, 21); mast(5, 23);
    const sail = (x, y, w, h, color) => {
      line(g, [[x - w, y], [x + w, y]], 1.6); line(g, [[x - w, y], [x + w, y]], 0.8, '#c08a50');
      if (up) cel(g, shape([x - w * 0.92, y + 0.6], [x + w * 0.92, y + 0.6], [x + w * 1.45, y + h * 0.55, x + w, y + h], [x, y + h * 0.86, x - w, y + h], [x - w * 0.55, y + h * 0.5, x - w * 0.92, y + 0.6]), color, 1.2, 0.5);
      else cel(g, shape([x - w * 0.9, y + 0.4], [x, y + 2.6, x + w * 0.9, y + 0.4], [x + w * 0.8, y + 2], [x, y + 3.8, x - w * 0.8, y + 2]), '#e6d9bd', 0.6, 0.4);
    };
    sail(-7, -19, 4.2, 6, '#e8553a'); sail(-7, -12, 5.2, 8, '#f3e8d0');
    sail(5, -21, 4.4, 6.6, '#e8553a'); sail(5, -13.4, 5.6, 9, '#f3e8d0');
    if (up) { cel(g, shape([20, -8.4], [11, -15.4], [12.4, -6.6]), '#f3e8d0', 0.9); ink(g, ellipse(5.8, -9.6, 1.5, 1.4), '#2b1a14', 0); line(g, [[4, -7.4], [7.6, -6]], 0.7); line(g, [[7.6, -7.4], [4, -6]], 0.7); }
    cel(g, shape([-18, -8], [-12, -7.4], [-11.6, -3], [10, -2.6], [16.4, -5.6], [14.6, 3, 9.6, 6.6], [0, 7.8, -13, 6.6], [-17.4, 2, -18, -8]), hull, 1.8, 0.7);
    line(g, [[-17.4, -4.4], [-11.6, -0.6], [10, -0.2], [15.4, -3]], 1.3, pale);
    line(g, [[-16.6, 1.4], [0, 4.4], [12.4, 2.6]], 0.4, darker(hull, 0.5));
    for (const x of [-8.4, -3, 2.4, 7.8]) { ink(g, rect(x - 1.3, 0.8, 2.6, 2.4, 0.3), up ? '#1c1216' : darker(hull, 0.25), 0.45); if (up) { ink(g, rect(x - 0.7, 1.3, 1.4, 2.6, 0.5), '#565059', 0.35); } }
    ink(g, rect(-16, -5.6, 2.6, 2.4, 0.4), '#ffd45a', 0.4); // the captain's window
    if (up) { flag(g, 5, -22.6, 5.4, '#2b1a14', 5.6); flag(g, -7, -20.6, 4.4, '#e8553a', 4.4); }
    else { line(g, [[13.4, -2.6], [17.4, 6]], 0.5, '#5a4a44'); board(g, 15.4, 11, 'coin'); }
  },
};

// A covered cart on two wheels, the axle over 0,0.
function cart(g, turn) {
  const wheel = (x, y) => { cel(g, ellipse(x, y, 4), WOOD, 0.9, 0.5); ink(g, ellipse(x, y, 2.6), '#e9d3a0', 0.35); for (let k = 0; k < 3; k++) { const a = turn + (k * Math.PI) / 3; line(g, [[x - Math.cos(a) * 3, y - Math.sin(a) * 3], [x + Math.cos(a) * 3, y + Math.sin(a) * 3]], 0.8, darker(WOOD, 0.2)); } ink(g, ellipse(x, y, 0.9), '#6b4226', 0.3); };
  cel(g, shape([-8, -3], [-8.6, -7], [8, -7], [7.4, -3]), WOOD, 0.9, 0.5);
  cel(g, shape([-8.2, -6.6], [-9.8, -15, -4, -15.6], [0, -16.6, 4.4, -15.6], [9.4, -15, 7.8, -6.6], [0, -5.8, -8.2, -6.6]), '#f3e8d0', 1.2, 0.65);
  for (const x of [-4, 0.6, 5]) line(g, [[x, -15.6], [x + 0.5, -6.4]], 0.5, '#b9a27a');
  ink(g, shape([-8, -10.6], [0, -9.6, 8.4, -10.6], [8.2, -8.8], [0, -7.8, -8, -8.8]), '#2f8f8a', 0.35);
  wheel(0, -3.4);
}
/** The merchants on the road, looking right: an ox before a covered cart. `beat` runs from 0 to 1 through a stride. */
export function caravan(g, beat) {
  const s = Math.sin(beat * Math.PI * 2);
  const hide = '#b9683c';
  shadow(g, 0, 0.4, 17, 3.6);
  const leg = (x, k, color) => cel(g, shape([x - 1.1, -5], [x + 1.1, -5], [x + 0.9 + k * 1.3, 0], [x - 0.9 + k * 1.3, 0]), color, 0.4, 0.45);
  line(g, [[-2, -5.4], [9, -6.6]], 1.9); line(g, [[-2, -5.4], [9, -6.6]], 1, '#c08a50');
  leg(7, -s, darker(hide, 0.22)); leg(13, s, darker(hide, 0.22));
  cel(g, shape([5, -4], [4.2, -10, 8, -10.4], [11, -12, 13.4, -10.4], [16.4, -9, 15, -4], [10, -2.6, 5, -4]), hide, 1, 0.6);
  leg(6.2, s, hide); leg(14, -s, hide);
  cel(g, shape([13.6, -10], [15, -12.4, 17.6, -11.4], [20, -10, 20.4, -7], [19.6, -5.4, 17.6, -6], [15.4, -7, 13.6, -10]), hide, 0.7, 0.55);
  ink(g, shape([16.4, -11.4], [16.6, -14.6, 19.4, -15.4], [18.2, -13.4, 18.2, -11]), '#f3e8d0', 0.4); ink(g, ellipse(18, -9, 0.6), INK, 0);
  ink(g, shape([12.2, -11.6], [14.4, -12], [15.2, -5.4], [13.2, -4.8]), '#c08a50', 0.4); // the yoke
  g.save(); g.translate(-7.4, -0.4 - Math.abs(s) * 0.3); cart(g, beat * Math.PI * 0.66); g.restore();
}

/** A dead knight on his horse, looking right, hooves on 0,0. `beat` runs from 0 to 1 through a stride. */
export function rider(g, beat) {
  const [line1, deep, pale, white] = ['#1f3f78', '#4f8fd8', '#a9dcfb', '#f2fbff'];
  const s = Math.sin(beat * Math.PI * 2);
  const part = (path, color, w = 0.45) => ink(g, path, color, w, line1);
  const limb = (x, y, a, b, color) => part(shape([x - 0.8, y], [x + 0.8, y], [x + a + 0.5, y + b], [x + a - 0.6, y + b]), color);
  limb(3, -3.4, 2.6 + s * 1.6, 3.4 - Math.abs(s) * 0.8, deep); limb(-3, -3.4, -2 - s * 1.6, 3.4, deep);
  part(shape([-4.6, -5.4], [-8, -6.4 - s * 0.6, -9.4, -3.4 + s], [-6.6, -4, -4.4, -3.6]), white); // tail
  part(shape([-5, -3.4], [-5.4, -6.8, -2.4, -6.8], [2.4, -6.8], [4, -10.6], [6, -11.6], [6.2, -10.6], [9.4, -8.4], [8.8, -7], [6.4, -7.6], [5.2, -3.8], [2, -2.4, -5, -3.4]), pale);
  part(shape([1.8, -6.6], [2.6, -9.6], [4.4, -11.2], [4.6, -9.6], [3.4, -6.4]), white, 0.3); // mane
  limb(3.6, -3.2, 3.4 - s * 1.8, 2.8, pale); limb(-3.8, -3.2, -1 + s * 2, 3.2 - Math.abs(s) * 0.6, pale);
  part(shape([-0.6, -6], [1.4, -6.4], [2.4, -3.2], [0.6, -2.8]), deep); // his leg
  part(shape([-2.6, -6.4], [-6.4, -9, -7, -12], [-3.4, -11.6, -0.6, -12.2]), deep); // cape
  part(shape([-2, -6.2], [-2.4, -11.4, 0, -11.6], [2.2, -11.4, 1.8, -6.2]), pale);
  part(shape([-1.4, -11.4], [-1.8, -15.4, 0.6, -15.4], [2.6, -15.2, 2.6, -13.4], [2.4, -11.4]), white);
  line(g, [[0.6, -13.6], [2.6, -13.4]], 0.7, line1);
  part(shape([0, -15.2], [-2.6, -17.4, -4.6, -15], [-2.4, -15.4, -1, -14.4]), deep, 0.35); // plume
  line(g, [[-3.4, -9.6], [14, -8.6]], 1.4, line1); line(g, [[-3.4, -9.6], [14, -8.6]], 0.6, white);
  part(shape([1.8, -10.8], [4, -9.2], [1.8, -7.8]), deep, 0.35);
}

const FEATHER = ['#b4503a', '#e0a040', '#fbf3df']; // the griffin's wings, fur and head
// The head of an eagle, its neck at 0,0, looking right.
function eagle(g, k = 1) {
  const white = FEATHER[2];
  g.save();
  g.scale(k, k);
  cel(g, shape([-4.4, 3], [-5.4, -3], [-7, -5.4], [-4, -6], [-4, -9.4], [-0.6, -8], [3, -8.6, 4.6, -5.4], [4.6, -2, 2.6, -0.4], [4.4, 1.6], [2, 2], [1.6, 4.6], [-1, 3], [-2.4, 5.4]), white, 1.2);
  ink(g, shape([3.6, -6.4], [8, -6.4, 8.6, -1.4], [6.6, -3, 3.6, -2]), '#ffb62e', 0.5); line(g, [[4, -3.4], [6.4, -3.8]], 0.4, '#8a5a10');
  ink(g, ellipse(2, -4.6, 0.9), '#ffb62e', 0.35); flat(g, ellipse(2.2, -4.6, 0.45), INK); line(g, [[0.2, -6.4], [3.6, -5.6]], 0.9);
  g.restore();
}
// Upright like a cat, one wing half open behind it.
function sitting(g) {
  const [wing, fur, white] = FEATHER;
  line(g, [[-7, 0], [-13, 1], [-14.6, -5], [-12.4, -8]], 2.2); line(g, [[-7, 0], [-13, 1], [-14.6, -5], [-12.4, -8]], 1.2, fur); ink(g, shape([-12.8, -7], [-15, -10, -12, -13], [-9.6, -10, -12.8, -7]), wing, 0.5);
  cel(g, shape([-1, -8], [-7, -13], [-9, -25], [-6, -22], [-5, -27.4], [-2, -22.6], [0.6, -26.4], [1.6, -20], [4, -21.4], [4, -8]), darker(wing, 0.25), 1.2); // the far wing
  cel(g, shape([-8, 1.4], [-10, -5, -5, -8], [-3, -13, 1, -14.6], [6, -14, 6.6, -8], [6.4, -3], [7.6, 1.6], [3.4, 1.6], [2.4, -2], [1.4, 1.6], [-8, 1.4]), fur, 1.6);
  cel(g, shape([-1, -15], [6.6, -14.6], [8, -9, 5.4, -5.4], [4.2, -7.4], [2.6, -5], [1.2, -7.6], [-0.6, -6.6], [-1, -15]), white, 0.9); // the breast
  for (const x of [2.2, 6.4]) ink(g, shape([x - 1.6, 1.8], [x - 1, 0.2], [x + 1.4, 0.2], [x + 2.4, 1.8]), '#ffb62e', 0.4);
  cel(g, shape([1.4, -12.6], [-4, -16, -9.4, -14], [-14, -11], [-10.6, -10.4], [-13, -7], [-8.6, -7.6], [-9.4, -3.6], [-4.6, -5.6], [-1, -4, 1.4, -12.6]), wing, 1.4); // the near wing, folded
  line(g, [[-9, -12], [-3, -10.4], [0, -11]], 0.6, darker(wing, 0.5)); line(g, [[-8, -8.6], [-3.4, -8]], 0.6, darker(wing, 0.5));
  g.save(); g.translate(3, -15); eagle(g); g.restore();
}
/** On the wing, seen from straight above and heading right like the dragon, to be turned the way it flies. `beat` is 0 to 3. */
export function griffin(g, beat = 0) {
  const [wing, fur, white] = FEATHER;
  const [span, sweep] = [[1, 2.4], [0.86, 0.8], [0.64, -3], [0.84, -0.8]][beat];
  line(g, [[-8, 0], [-14, 1.4], [-20, -0.6]], 2.4); line(g, [[-8, 0], [-14, 1.4], [-20, -0.6]], 1.3, fur); ink(g, shape([-19.4, -0.6], [-21, -3.4, -25, -1.2], [-22, 1.8, -19.4, -0.6]), wing, 0.5); // a tail with a tuft
  for (const s of [-1, 1]) {
    ink(g, shape([-6, s * 1.6], [-10.6, s * 4.8], [-14.4, s * 4.2], [-14.6, s * 6], [-10, s * 7], [-4, s * 4]), fur, 0.5); // hind legs trail behind
    const at = (x, y) => [x + (y / 25) * sweep, s * y * span];
    const tips = [[9, 22], [4.6, 25], [-0.4, 24.4], [-4.8, 21.4], [-8, 17], [-9.4, 11.6]];
    const notch = (a, b) => at((a[0] + b[0]) / 2 + 2.2, (a[1] + b[1]) / 2 - 2.6);
    ink(g, shape([6, s * 1.8], [...at(11.4, 7), ...at(11.6, 14)], at(...tips[0]), ...tips.slice(1).flatMap((t, i) => [notch(tips[i], t), at(...t)]), [-5, s * 2.6]), darker(wing, 0.25), 0.7);
    ink(g, shape([6, s * 1.8], [...at(11.4, 7), ...at(11.6, 14)], at(9.4, 20), [...at(4, 17), ...at(-1.6, 13)], [...at(-3, 8), -4, s * 2.4]), wing, 0);
    for (const [u, v] of [[8.8, 16], [6.6, 11], [4.4, 6.4]]) line(g, [at(u, v), at(u - 5.6, v + 0.6)], 0.6, darker(wing, 0.5));
    ink(g, shape([8, s * 2.6], [11.4, s * 4], [14, s * 3.4], [12.6, s * 4.8], [13.4, s * 6], [10.6, s * 5.4], [7, s * 4.2]), '#ffb62e', 0.4); // talons tucked in
  }
  ink(g, shape([-9.4, 0], [-8.6, -3.8, -3, -3.6], [2, -4.6, 6, -3.4], [9, -2, 9, 0], [9, 2, 6, 3.4], [2, 4.6, -3, 3.6], [-8.6, 3.8, -9.4, 0]), fur, 0.7);
  ink(g, shape([1.4, 0], [3.4, -1.6], [2.6, -3.8], [6, -3.8], [8.4, -4.4], [10.6, -3.2], [15, -2.8, 16.4, -1.2], [16.4, 1.2], [15, 2.8, 10.6, 3.2], [8.4, 4.4], [6, 3.8], [2.6, 3.8], [3.4, 1.6]), white, 0.6); // the ruff and the head
  ink(g, shape([15.4, -1.7], [18.6, -1.6, 20.6, 0], [18.6, 1.6, 15.4, 1.7]), '#ffb62e', 0.5);
  for (const s of [-1, 1]) { ink(g, shape([10.6, s * 2.8], [7.4, s * 5.6], [12.4, s * 3]), white, 0.4); line(g, [[12.6, s * 1.9], [15, s * 1.4]], 0.8, INK); }
}

/** A dragon in flight with its rider, seen from straight above and heading right, to be turned the way it flies. `beat` is 0 to 3. */
export function flier(g, beat) {
  const [scale, dark, skin, bone] = ['#d8453a', '#8f2436', '#ef8a4a', '#ffdca0'];
  const [span, sweep, sway] = [[1, 3, 1.6], [0.88, 1, 0.4], [0.66, -4, -1.6], [0.84, -1, -0.4]][beat];
  for (const s of [-1, 1]) {
    ink(g, shape([-9, s * 2], [-13, s * 6.4], [-17, s * 6.6], [-18.6, s * 8.6], [-16.4, s * 8], [-16.6, s * 9.6], [-13.6, s * 8], [-7, s * 4]), dark, 0.6); // hind legs trail behind
    const at = (x, y) => [x + (Math.abs(y) / 30) * sweep, s * y * span];
    const [wrist, ...tips] = [at(12, 15), at(4, 31), at(-6, 27), at(-13, 17)];
    const hip = [-9, s * 2.4];
    const skinOf = (k) => { // sagging between the fingers
      const pull = (a, b) => [((a[0] + b[0]) / 2) * k + wrist[0] * (1 - k), ((a[1] + b[1]) / 2) * k + wrist[1] * (1 - k)];
      return shape([5, s * 2.4], [9, s * 7, ...wrist], [...pull(wrist, tips[0]).map((v, n) => v + (n ? 0 : 2.4)), ...tips[0]], [...pull(tips[0], tips[1]), ...tips[1]], [...pull(tips[1], tips[2]), ...tips[2]], [...pull(tips[2], hip), ...hip]);
    };
    ink(g, skinOf(0.8), dark, 0.9);
    g.save();
    g.clip(skinOf(0.8));
    ink(g, shape([5, s * 2.4], wrist, tips[0], [(tips[0][0] + tips[1][0]) / 2, (tips[0][1] + tips[1][1]) / 2], [2, s * 9 * span], hip), skin, 0); // the front half catches the light
    g.restore();
    for (const to of tips) line(g, [wrist, to], 1, dark);
    for (const [w, c] of [[3.6, INK], [2.2, scale]]) line(g, [[4, s * 2.6], [9.4, s * 8 * span], wrist], w, c); // the arm
    line(g, [wrist, tips[0]], 1.9, INK); line(g, [wrist, tips[0]], 0.9, scale);
    ink(g, shape([wrist[0] - 1.2, wrist[1]], [wrist[0] + 4.4, wrist[1] + s * 1.6], [wrist[0] + 1, wrist[1] - s * 1.4]), bone, 0.5);
  }
  ink(g, shape([-7, -2.8], [-16, -2.4 - sway, -23, 1.4 - sway], [-29, 4 - sway, -34, 1 + sway], [-29, 6.2 - sway, -22, 3.8 - sway], [-15, 1.4, -7, 2.8]), scale, 0.9); // the tail
  ink(g, shape([-32.6, 1.4 + sway], [-34.4, -2.8 + sway], [-42, 0.8 + sway], [-35, 5 + sway]), bone, 0.6);
  ink(g, shape([-10, 0], [-9, -3.6, -2, -4.4], [5, -5, 8, -2.6], [13, -1.6, 17, -1.9], [17, 1.9], [13, 1.6, 8, 2.6], [5, 5, -2, 4.4], [-9, 3.6, -10, 0]), scale, 0.9); // body and neck
  for (const s of [-1, 1]) ink(g, shape([18.6, s * 2], [14, s * 3, 11.4, s * 6], [16, s * 5.4, 20.4, s * 2.6]), bone, 0.6); // horns laid back
  ink(g, shape([15.6, -2], [18, -4.2, 21, -3.2], [24, -2.2, 27.4, -1.7], [28.6, 0, 27.4, 1.7], [24, 2.2, 21, 3.2], [18, 4.2, 15.6, 2]), scale, 0.9);
  ink(g, shape([17.6, 0], [21, -1.3], [26.6, 0], [21, 1.3]), skin, 0);
  for (const s of [-1, 1]) { ink(g, shape([20, s * 2.9], [22.8, s * 1.4], [23.4, s * 2.5]), '#fff06a', 0.35); g.fillStyle = INK; g.fill(ellipse(27, s * 0.8, 0.4)); }
  for (const [x, r] of [[13.4, 1.2], [10, 1.5], [-6.4, 1.7], [-10.4, 1.5], [-14.6, 1.2], [-18.6, 1]]) ink(g, shape([x + r, 0], [x, -r * 0.7], [x - r * 1.9, 0], [x, r * 0.7]), bone, 0.4); // spines
  line(g, [[-3, 4.4], [16, 6.4]], 1.8, INK); line(g, [[-3, 4.4], [16, 6.4]], 0.8, '#c98a4a'); ink(g, shape([15.4, 5], [20.6, 7], [15.2, 7.8]), '#eef2f8', 0.5); // his lance
  ink(g, shape([1.4, -3], [-5, -3, -11.4, -4.6 - sway], [-9.8, -1.6 - sway], [-12.4, 0.6 - sway], [-9.8, 2.2 - sway], [-11, 4.6 - sway], [-5, 3, 1.4, 3]), worn('#2b57ad'), 0.7); // a cape in the wind
  ink(g, shape([-0.8, -4.8], [2, -5, 3, -3], [2.6, 0], [3, 3], [2, 5, -0.8, 4.8], [-1.8, 0]), worn('#4b8cf2'), 0.6); // shoulders
  ink(g, shape([-2.4, 0], [-0.6, -2.2, 2, -1.7], [3.6, 0], [2, 1.7], [-0.6, 2.2, -2.4, 0]), '#eef2f8', 0.6); // helmet
}

// It sits up in the nest and looks right: a long neck, a wedge of a head swept back into horns, one wing raised behind.
function dragon(g) {
  const [scale, dark, belly] = ['#2fa39a', '#1d6b70', '#ffd27a'];
  cel(g, shape([-3, -8], [-9, -13], [-17, -23], [-15.6, -15.4], [-20, -14], [-15, -9.6], [-16.6, -6.4], [-8, -5]), dark, 1.2); // wing
  for (const to of [[-16.4, -22], [-19, -14], [-15.8, -6.8]]) line(g, [[-5, -8.4], to], 0.7, '#123f44');
  cel(g, shape([-8, -3.4], [-9, -9.4, -3, -11.4], [2, -13, 5.4, -9], [7.6, -5.4, 6.4, -3], [0, -1.4, -8, -3.4]), scale, 1.8); // body
  cel(g, shape([-1.4, -10], [-1.8, -17, 3.6, -20.6], [7.4, -20, 8, -17.4], [3.4, -15.4, 5.6, -9.6], [6, -6, 3.8, -3.4], [0, -5, -1.4, -10]), scale, 1.3); // neck
  ink(g, shape([4, -16.6], [2.4, -13, 4.6, -9.6], [6, -6, 3.8, -3.2], [6.8, -4, 6.8, -8], [6.4, -12, 5.4, -15.4]), belly, 0.4);
  for (const [x, y] of [[-1.2, -12.6], [-0.4, -16.2], [2, -19.4]]) cel(g, shape([x + 0.6, y - 1.8], [x - 3, y - 1.8], [x - 0.2, y + 1.4]), belly, 0.4, 0.4); // spines
  for (const [dx, dy] of [[0, 0], [1.6, 1]]) cel(g, shape([4.4 + dx, -20.6 + dy], [0.6 + dx, -23.4 + dy, -2.6 + dx, -23.4 + dy], [1 + dx, -20.6 + dy, 3.4 + dx, -18.4 + dy]), belly, 0.5); // horns
  cel(g, shape([2.8, -19.4], [4.6, -22.6, 8.6, -21.8], [11, -20.6], [15.4, -19.4], [15.8, -17.6], [11.4, -17], [9.8, -15.4, 5.4, -15.4], [2.6, -16.6, 2.8, -19.4]), scale, 1); // head
  line(g, [[15.4, -17.7], [11.4, -17.9], [8.8, -16.9]], 0.5, '#123f44');
  ink(g, shape([12, -17.3], [12.8, -15.8], [13.4, -17.4]), '#fff6e0', 0.25);
  ink(g, shape([7.4, -19.8], [10.4, -19.4], [8.6, -18.3]), '#fff06a', 0.35); line(g, [[9, -19.4], [8.9, -18.6]], 0.5);
  flat(g, ellipse(14.2, -19, 0.35), INK);
  cel(g, shape([1, -4.2], [2.6, -6.4, 5.4, -5.4], [7.8, -4, 7.4, -2.2], [1.4, -1.8]), dark, 0.6); // a claw on the rim
}
