// PROTOTYPE - NOT FOR PRODUCTION
// Soldiers and devils from straight above. Each looks along angle `a`, its middle on 0,0. Nobody shows eyes: from up here you see heads, backs, horns and weapons.
// Every kind has LOOKS different looks `v`: another weapon, headgear, horns, pattern or load, and another tone. What tells a kind from the others stays the same in all of them.
import { BRASS, SKIN, curve, limbOf, oval } from '../../../js/craft.js';
import { INK, darker, ellipse, hash, lighter } from '../../../js/paint.js';
import { banner, town } from '../../../js/folk.js';
import { blaze, brush } from './look.js';

export const LOOKS = 5;
const IRON = ['#a2aab8', '#bcc6d3', '#dbe3ec'];
const both = [-1, 1];
const shade = (g, a, rx, ry, far = 1) => { g.save(); g.translate(1.7 * far, 1.4 * far); g.rotate(a); g.fillStyle = 'rgba(28,12,20,.36)'; g.fill(ellipse(0, 0, rx, ry)); g.restore(); };
const feet = (b, step, color, wide = 1.4, r = 1.5) => { for (const s of both) b.solid(oval(0.4 + s * step * 1.9, s * wide, r, r * 0.64, 12), color, { w: 0.4 }); };
/** Something held at hx, hy and turned by `q`: gives points along it. */
const held = (hx, hy, q) => (u, v = 0) => [hx + u * Math.cos(q) - v * Math.sin(q), hy + u * Math.sin(q) + v * Math.cos(q)];
const mirror = (pts) => [...pts, ...pts.slice().reverse().map(([x, y]) => [x, -y])];

// ---------- ours ----------
const HAIR = ['#7d4f2e', '#b5652e', '#3f2c26', '#d9b25a', '#8f8a86'];
function weapon(b, kind, at, steel, gold, level) {
  const wood = '#8a5a3c';
  if (kind === 'sword') { const L = 4.3 + level * 0.35; b.solid([at(0.4, -0.66), at(L, -0.66), at(L + 1.4, 0), at(L, 0.66), at(0.4, 0.66)], steel, { w: 0.42, edge: 0.22, shine: 0.9 }); b.solid([at(0, -1.5), at(0.8, -1.5), at(0.8, 1.5), at(0, 1.5)], gold, { w: 0.34, edge: 0.15 }); }
  if (kind === 'spear') { b.rod([at(-3.4), at(5.4)], 0.55, wood); b.solid([at(5.2, -0.9), at(6.2, -1), at(8.2, 0), at(6.2, 1), at(5.2, 0.9)], steel, { w: 0.4, edge: 0.2, shine: 0.9 }); }
  if (kind === 'axe') { b.rod([at(-1.4), at(4.4)], 0.65, wood); b.solid([at(2.7, 0.3), at(2.3, 2.6), at(4, 3), at(5.3, 2.2), at(4.5, 0.3), at(4.5, -0.9), at(2.7, -0.9)], steel, { w: 0.42, edge: 0.22, shine: 0.9 }); }
  if (kind === 'mace') { b.rod([at(-1), at(3.4)], 0.65, wood); for (let i = 0; i < 6; i++) { const q = i * 1.047; b.flat([at(4.3 + Math.cos(q) * 2.1, Math.sin(q) * 2.1), at(4.3 + Math.cos(q + 0.5) * 1.1, Math.sin(q + 0.5) * 1.1), at(4.3 + Math.cos(q - 0.5) * 1.1, Math.sin(q - 0.5) * 1.1)], gold, 0.35); } const [x, y] = at(4.3); b.solid(oval(x, y, 1.35), steel, { w: 0.4, edge: 0.22 }); }
  if (kind === 'great') { const L = 7.2; b.solid([at(0.6, -0.9), at(L, -0.9), at(L + 1.8, 0), at(L, 0.9), at(0.6, 0.9)], steel, { w: 0.45, edge: 0.26, shine: 0.9 }); b.mark([at(1.4), at(L - 0.5)], 0.35, darker(steel, 0.3)); b.solid([at(-0.1, -2), at(0.8, -2), at(0.8, 2), at(-0.1, 2)], gold, { w: 0.36, edge: 0.15 }); b.rod([at(-2.2), at(-0.1)], 0.5, '#5e3f28'); }
}
export function footman(g, a, { step = 0, hit = 0, level = 1, v = 0, dead = false } = {}) {
  const b = brush(g, a, 1.2); if (!dead) shade(g, a, 3.9, 4.9);
  const coat = [town(level), darker(town(level), 0.14), lighter(town(level), 0.12), town(level), darker(town(level), 0.07)][v]; const steel = IRON[level - 1]; const gold = level > 2 ? BRASS : '#6d7588';
  const kind = ['sword', 'spear', 'axe', 'mace', 'great'][v]; const hair = HAIR[v];
  feet(b, step, '#4a352e');
  if (level > 2) { const w = step * 0.4; b.solid([[0, -2.9], [-3.2, -3.2, -5, -2.5 + w], [-4.5, -1.2 + w], [-5.3, w], [-4.5, 1.2 + w], [-5, 2.5 + w], [-3.2, 3.2, 0, 2.9]], darker(coat, 0.15)); }
  const thrust = kind === 'spear'; // a spear goes straight ahead, the others swing across
  const [hx, hy, q] = hit > 0 ? (thrust ? [3.6, 2.8, -0.1] : [3.8, 1.6, -0.5]) : hit < 0 ? (thrust ? [-0.4, 3.6, 0.04] : [0.6, 4.6, 1.1]) : [2.7 + step * 0.5, 3.3, thrust ? 0.03 : 0.12];
  weapon(b, kind, held(hx, hy, q), steel, gold, level);
  b.arm([[0, 2.7], [1.5, 3.6], [hx, hy]], 0.95, coat); b.solid(oval(hx, hy, 0.85), SKIN, { w: 0.34, edge: 0.2 });
  if (kind === 'great') { b.arm([[0, -2.7], [2.2, -2.2], [hx - 0.6, hy - 1.3]], 0.95, coat); b.solid(oval(hx - 0.5, hy - 1.2, 0.8), SKIN, { w: 0.34, edge: 0.2 }); } else b.arm([[0, -2.7], [1.4, -3.4], [2.6, -2.5]], 0.95, coat);
  const m = step * 0.3; const face = level > 1 ? banner() : '#a8713f'; const rim = level > 2 ? BRASS : level > 1 ? steel : '#8a5a34';
  if (kind === 'sword' || kind === 'mace') { // a long shield, tipped back a little so that its face shows
    b.solid([[2, -5.3 + m], [5, -4.8 + m, 5.3, -2.3 + m], [5, 0.2 + m, 2, 0.7 + m], [3, -2.3 + m, 2, -5.3 + m]], rim); b.solid([[2.9, -4.5 + m], [4.5, -4 + m, 4.6, -2.3 + m], [4.5, -0.6 + m, 2.9, -0.1 + m], [3.4, -2.3 + m, 2.9, -4.5 + m]], face, { w: 0.25, edge: 0.2 });
  } else if (kind !== 'great') { b.solid(oval(3.2, -3 + m, 1.7, 2.7, 18), rim); b.solid(oval(3.4, -3 + m, 1.15, 2, 16), face, { w: 0.25, edge: 0.2 }); b.solid(oval(3.6, -3 + m, 0.6, 0.8, 10), steel, { w: 0.28, edge: 0.15 }); }
  b.solid(oval(-0.3, 0, 2.1, 3.5, 20), coat);
  for (const s of both) b.solid(oval(-0.2, s * 2.85, 1.35, 1.2, 14), level === 1 ? darker(coat, 0.12) : steel, { w: 0.4 });
  b.solid(oval(1.9, 0, 1.3, 1.5, 14), hair, { w: 0.4 }); b.solid(oval(2.5, 0, 0.55, 0.5, 10), '#e9a878', { w: 0.24, edge: 0.14 }); // beard and nose
  const hat = ['#8a6242', '#a3adbd', '#cdd6e1'][level - 1]; const strap = level > 1 ? gold : '#5e3f28';
  if (v === 2) { b.solid(oval(0.1, 0, 3.1, 3, 24), hat, { shine: 0.8 }); b.solid(oval(-0.1, 0, 1.9, 1.85, 18), lighter(hat, 0.1), { w: 0.34, edge: 0.3 }); b.solid(oval(-0.1, 0, 0.5, 0.5, 8), strap, { w: 0.26, edge: 0.1 }); } // a hat with a brim
  else if (v === 3 && level < 3) { b.solid(oval(0.1, 0, 2.3, 2.3, 20), hair); for (const y of [-1.2, 0, 1.2]) b.mark([[1.5, y], [-1.7, y * 0.7]], 0.3, darker(hair, 0.35)); b.solid(oval(-2.2, 0, 0.95, 0.85, 10), hair, { w: 0.38, edge: 0.2 }); if (level === 2) b.solid([[1.1, -2.1], [1.8, -1.6], [2, 0], [1.8, 1.6], [1.1, 2.1], [1, 0]], steel, { w: 0.3, edge: 0.15 }); } // bareheaded, his hair in a knot
  else { b.solid(oval(0.1, 0, 2.5, 2.4, 22), hat, { shine: 0.85 });
    if (v === 0) b.solid([[2.9, -0.45], [-2, -0.45], [-2, 0.45], [2.9, 0.45]], strap, { w: 0.28, edge: 0.15 });
    if (v === 1) { b.solid([[2, -0.4], [2, 0.4], [-2, 0.4], [-2, -0.4]], strap, { w: 0.26, edge: 0.12 }); b.solid([[0.5, -2], [-0.3, -2], [-0.3, 2], [0.5, 2]], strap, { w: 0.26, edge: 0.12 }); b.solid(oval(0.1, 0, 0.75, 0.75, 10), steel, { w: 0.3, edge: 0.15 }); }
    if (v === 3) for (const s of both) b.solid([[0.9, s * 2], [-0.6, s * 3.9], [-2.9, s * 3.9], [-1.4, s * 3], [-1, s * 1.9]], '#fff3e0', { w: 0.38, edge: 0.22 }); // wings
    if (v === 4) { b.solid([[1.2, -2.15], [1.9, -1.6], [2.3, 0], [1.9, 1.6], [1.2, 2.15], [1.2, 0]], strap, { w: 0.3, edge: 0.15 }); for (const y of [-0.9, 0.9]) b.mark([[0.9, y], [-1.8, y * 0.8]], 0.3, darker(hat, 0.34)); } }
  if (level > 2 && v !== 3) { const w = v === 1 ? 0.5 : 1; b.solid([[1, 0], [0.6, -0.75 * w, -0.6, -0.7 * w], [-2, -1.1 * w, -3.3, -1 * w], [-2.8, 0], [-3.3, 1 * w], [-2, 1.1 * w, -0.6, 0.7 * w], [0.6, 0.75 * w, 1, 0]], v === 2 ? '#fff3e0' : banner(), { w: 0.4 }); }
}
const HORSES = [['#e9e4da', '#b9b0a4'], ['#8c6a4e', '#3d2a22'], ['#5b4a46', '#2c2223'], ['#c79a63', '#f0e2c0'], ['#a9a4a6', '#5f5a60']];
export function knight(g, a, { step = 0, hit = 0, v = 0, dead = false } = {}) {
  const b = brush(g, a, 1.2); if (!dead) shade(g, a, 7.4, 3.9, 1.3);
  const [hide, mane] = HORSES[v]; const cloth = [banner(), '#2f5dbd', banner(), '#3f70cc', '#2f5dbd'][v];
  for (const [x, s] of [[3, 1], [3, -1], [-3.6, 1], [-3.6, -1]]) b.solid(oval(x + step * s * (x > 0 ? 1.6 : -1.6), s * 1.9, 1.3, 0.8, 10), darker(hide, 0.3), { w: 0.4 });
  b.solid(limbOf(curve([-5.4, 0], [-8, step * 0.9], [-9.4, step * 1.6], 8), (t) => 0.9 * (1 - t * 0.7)), mane, { w: 0.42 });
  b.solid(mirror([[6, 0], [5, -1.6], [2, -2.3], [-2, -2.3], [-5, -2.4], [-6.2, -1.3]]), hide);
  b.solid(mirror([[3.4, 0], [3.2, -2.7], [0.5, -2.9], [-4.6, -3.2], [-5.6, -2], [-4.8, -1]]), cloth); for (const s of both) b.mark([[3, s * 2.1], [-4.6, s * 2.5]], 0.5, v % 2 ? '#fff3e0' : BRASS);
  b.solid(mirror([[10.4, 0], [10, -0.9], [7.8, -1.2], [5.6, -1.5], [4.4, -1]]), hide); for (const s of both) b.solid([[7.2, s * 0.7], [6.4, s * 1.9], [6.1, s * 0.8]], hide, { w: 0.34, edge: 0.18 });
  b.solid([[7.2, -0.42], [7.2, 0.42], [3.4, 0.7], [3.4, -0.7]], mane, { w: 0.34, edge: 0.16 }); if (v === 1 || v === 4) b.solid([[10, 0], [8.8, -0.6], [7.8, 0], [8.8, 0.6]], BRASS, { w: 0.3, edge: 0.14 });
  const at = held(hit > 0 ? 2.6 : 1.2, 2.9, hit < 0 ? 0.16 : -0.04);
  b.rod([at(-4), at(10)], 0.8, '#fff3e0'); for (let u = -3; u < 10; u += 2.4) b.mark([at(u, -0.3), at(u + 0.9, 0.3)], 0.55, v === 3 ? '#c94630' : cloth); b.solid([at(9.6, -1), at(13, 0), at(9.6, 1)], IRON[2], { w: 0.4, edge: 0.2, shine: 0.9 });
  b.arm([[-0.4, 2.2], [0.8, 3.2], [1.4, 2.9]], 1, IRON[1]); b.arm([[-0.4, -2.2], [1, -2.6], [2.4, -0.9]], 1, IRON[1]);
  b.solid(oval(-0.9, 0, 1.9, 3.1, 20), IRON[2]); b.solid(oval(-0.5, 0, 2.2, 2.1, 20), IRON[2], { shine: 0.9 }); b.solid([[1.9, -0.4], [-2.3, -0.4], [-2.3, 0.4], [1.9, 0.4]], BRASS, { w: 0.26, edge: 0.13 });
  b.solid([[0, 0], [-1.4, -1, -3.6, -0.9], [-3, 0], [-3.6, 0.9], [-1.4, 1, 0, 0]], [banner(), '#fff3e0', '#c94630', BRASS, banner()][v], { w: 0.4 });
}

// ---------- the horde ----------
const BONE = '#fdeec6';
/** A pair of horns. Their kind is a list: root, bend and tip on the right side, and how thick. */
const HORNS = { curved: [[0.5, 1.7], [0.6, 4.4], [3.4, 4], 0.95], wide: [[0, 1.9], [-0.4, 4.6], [1.4, 6], 0.85], back: [[0.2, 1.6], [-0.6, 3.4], [-4.2, 3.2], 0.9], ahead: [[1.1, 1.5], [3, 2.8], [5.6, 1.9], 0.8], ram: [[0.4, 1.7], [-3.6, 5.4], [1.8, 4.2], 1.05], stub: [[0.8, 1.6], [1.2, 2.6], [1.6, 3.1], 0.85] };
const horns = (b, kind, { color = BONE, one = false, k = 1 } = {}) => { const [p, q, r, w] = HORNS[kind]; for (const s of both) { const [u, v] = one && s < 0 ? [HORNS.stub[1], HORNS.stub[2]] : [q, r]; b.solid(limbOf(curve([p[0] * k, s * p[1] * k], [u[0] * k, s * u[1] * k], [v[0] * k, s * v[1] * k], 9), (t) => w * k * (1 - t * 0.9)), color, { w: 0.42, edge: 0.25 }); } };
const IMPS = [['#f0402e', 'curved', 'fork'], ['#dc2f2c', 'wide', 'sickle'], ['#f55a30', 'back', 'torch'], ['#c9283a', 'ahead', 'cleaver'], ['#ee4a44', 'ram', 'club']];
export function imp(g, a, { step = 0, hit = 0, v = 0, dead = false, beat = 0 } = {}) {
  const [RED, horn, tool] = IMPS[v]; const b = brush(g, a, 1.12); if (!dead) shade(g, a, 3.2, 4);
  const w = step * 1.1;
  const tail = curve([-1.4, 0], [-4, -1.8 + w], [-6, 0.6 + w], 9); b.arm(tail, 0.42, darker(RED, 0.14)); b.flat([[-5.6, -0.8 + w], [-8, 1.4 + w], [-5.5, 1.9 + w], [-5.9, 0.6 + w]], darker(RED, 0.3), 0.4);
  feet(b, step, '#4a2a2a', 1.3, 1.3);
  const [hx, hy, q] = hit > 0 ? [4.4, 2, -0.12] : hit < 0 ? [0.2, 3.4, 0.05] : [2.4 + step * 0.4, 3, -0.06]; const at = held(hx, hy, q);
  b.rod([at(-2.6), at(2.4)], 0.6, '#8a5a3c');
  if (tool === 'fork') b.solid([at(1.9, -0.4), at(1.9, -1.45), at(4.5, -1.5), at(3.1, -0.75), at(3, -0.4), at(5, 0), at(3, 0.4), at(3.1, 0.75), at(4.5, 1.5), at(1.9, 1.45), at(1.9, 0.4)], '#ffd070', { w: 0.4, edge: 0.25 });
  if (tool === 'sickle') b.solid([at(1.8, 0.5), at(2.2, 3.2, 4.8, 2.6), at(6.4, 1.8, 6.2, -1), at(5.2, 1.2, 4, 1.2), at(3, 1.1, 2.8, -0.4)], '#d8cfc8', { w: 0.4, edge: 0.22, shine: 0.85 });
  if (tool === 'torch') { const [x, y] = b.t(at(3.4)); blaze(g, x, y, 2.5, beat); }
  if (tool === 'cleaver') b.solid([at(1.6, -0.4), at(5, -0.5), at(5.4, 0.8), at(4.8, 2.4), at(1.7, 2.1)], '#cfc4bd', { w: 0.42, edge: 0.24, shine: 0.85 });
  if (tool === 'club') { b.solid([at(1.2, -0.6), at(4.2, -1.4), at(5.6, -0.8), at(5.6, 0.8), at(4.2, 1.4), at(1.2, 0.6)], '#9a6a40', { w: 0.42 }); for (const [u, s] of [[3.2, -1.1], [4.6, -1.3], [3.2, 1.1], [4.6, 1.3]]) b.flat([at(u - 0.5, s), at(u, s * 2.1), at(u + 0.5, s)], BONE, 0.3); }
  b.arm([[0, 2.2], [1.2, 3.1], [hx, hy]], 0.85, RED); b.arm([[0, -2.2], [1.6, -3.3], [3 - step * 0.5, -2.6]], 0.85, RED);
  b.solid(oval(-0.7, 0, 1.9, 2.9, 18), darker(RED, 0.12)); b.solid([[-2.5, -1.3], [-1.4, 0], [-2.5, 1.3], [-3, 0]], '#6b4530', { w: 0.35, edge: 0.2 });
  for (const s of both) b.solid([[0.6, s * 2], [-0.6, s * 4.3], [-0.9, s * 2]], darker(RED, 0.14), { w: 0.4, edge: 0.24 });
  b.solid([[3.5, 0], [3.4, -1.5, 1.9, -2.3], [-0.2, -3.1, -1.8, -1.8], [-2.7, 0, -1.8, 1.8], [-0.2, 3.1, 1.9, 2.3], [3.4, 1.5, 3.5, 0]], RED); // the head: chin ahead, crown behind
  if (v === 1) b.solid([[2.2, 0], [1, -0.8], [-2.4, -0.7], [-3.4, 0], [-2.4, 0.7], [1, 0.8]], '#3d2428', { w: 0.35, edge: 0.2 }); // a mane
  else if (v === 3) b.solid(mirror([[2.5, 0], [1.9, -1.4], [0, -1.7], [-0.6, -0.9]]), BONE, { w: 0.38, edge: 0.24 }); // a skull for a cap
  else if (v === 4) for (const y of [-1, 0, 1]) b.mark([[1.9, y * 0.7], [-1.5, y]], 0.5, darker(RED, 0.45)); // paint of soot
  else for (const x of [-1.9, -0.5, 0.9]) b.flat([[x - 0.9, 0], [x + 0.35, -0.6], [x + 0.35, 0.6]], v === 2 ? '#ffb02e' : darker(RED, 0.4), 0.28);
  horns(b, horn, { one: v === 3 });
}
const MITES = [['#c0283e', '#ffb02e'], ['#8f2436', '#f0603a'], ['#d8452e', '#3d1a22'], ['#a83048', '#fdeec6'], ['#7a2a30', '#ff8b2b']];
export function mite(g, a, { step = 0, hit = 0, v = 0, dead = false } = {}) {
  const [shell, mark] = MITES[v]; const b = brush(g, a, 1.05); if (!dead) shade(g, a, 3, 2.6, 0.8);
  for (const s of both) for (const [i, x] of [-1.4, 0, 1.4].entries()) { const w = step * (i % 2 ? 0.8 : -0.8) * s; b.mark([[x, s * 1.4], [x + w + (i - 1) * 0.5, s * 2.9], [x + w * 1.6 + (i - 1) * 1.5, s * 3.9]], 0.95, INK); b.mark([[x, s * 1.4], [x + w + (i - 1) * 0.5, s * 2.9], [x + w * 1.6 + (i - 1) * 1.5, s * 3.7]], 0.4, '#8a4a44'); }
  const open = hit > 0 ? 0.3 : hit < 0 ? 1.5 : 0.8; for (const s of both) b.solid(limbOf(curve([2.4, s * 0.8], [3.8, s * (1.6 + open)], [5.6 + (hit > 0 ? 0.7 : 0), s * (0.1 + open * 0.6)], 7), (t) => 0.62 * (1 - t * 0.85)), BONE, { w: 0.38, edge: 0.2 });
  b.solid(oval(2.3, 0, 1.3, 1.35, 14), darker(shell, 0.3), { w: 0.4 });
  b.solid(mirror([[2.2, 0], [1.9, -1.6], [0.2, -2.5], [-2, -2.2], [-3.3, -0.9]]), shell, { shine: 0.75 }); b.mark([[2, 0], [-3.2, 0]], 0.4);
  if (v === 0) for (const s of both) b.mark([[1.2, s * 1.1], [-2.2, s * 1.3]], 0.5, mark);
  if (v === 1) for (const x of [1, -0.5, -2]) b.flat([[x - 0.9, 0], [x + 0.5, -0.7], [x + 0.5, 0.7]], mark, 0.3);
  if (v === 2) for (const s of both) for (const [x, y] of [[0.9, 1.1], [-0.6, 1.5], [-1.9, 0.9]]) b.dot(x, s * y, 0.5, mark, 0);
  if (v === 3) { for (const s of both) b.mark([[0.4, s * 0.5], [-0.4, s * 2.1]], 0.5, mark); b.solid(limbOf([[2.8, 0], [5, 0]], (t) => 0.6 * (1 - t * 0.9)), mark, { w: 0.36, edge: 0.2 }); } // a horn
  if (v === 4) for (const s of both) { b.mark([[1.3, s * 0.4], [0.2, s * 1.2], [-0.9, s * 0.6], [-2, s * 1.4]], 0.5, mark); } // cracks with fire in them
}
const HOUNDS = [['#ee9a2c', BONE, '#7a3a20'], ['#d97a28', '#4a2c28', '#4a2c28'], ['#c9502c', '#f3b04a', '#5a2420'], ['#b8763a', '#e9d3a0', '#5f3a24'], ['#7a5148', '#f0562a', '#ffa62e']];
export function hound(g, a, { step = 0, hit = 0, v = 0, dead = false } = {}) {
  const [fur, mane, mark] = HOUNDS[v]; const b = brush(g, a, 1.12); if (!dead) shade(g, a, 5.4, 2.6);
  const far = hit > 0 ? 1.1 : hit < 0 ? -0.8 : 0;
  b.arm(curve([-4, 0], [-6.2, step * 1.2], [-7.6, step * 2], 8), 0.45, fur); b.solid(oval(-7.9, step * 2.2, 1.1, 0.75, 10), mark === '#ffa62e' ? '#f0562a' : mark, { w: 0.36, edge: 0.2 });
  for (const [x, s, k] of [[2.4, 1, 1], [2.4, -1, -1], [-3, 1, -1], [-3, -1, 1]]) b.solid(oval(x + 0.6 + step * k * 1.9, s * 1.9, 1.35, 0.75, 12), darker(fur, 0.18), { w: 0.4 });
  b.solid(mirror([[3.4, 0], [2.6, -1.7], [0, -1.45], [-2.6, -1.9], [-4.4, -1.1]]), fur);
  if (v === 0 || v === 3) for (const [x, y] of [[-3.2, 0.7], [-2.2, -0.8], [-1, 0.5], [0.2, -0.6], [-3.6, -0.4]]) b.dot(x, y, 0.46, mark, 0);
  if (v === 1) for (const x of [-3.2, -1.9, -0.6, 0.6]) b.mark([[x, -1.3], [x + 0.5, 0], [x, 1.3]], 0.5, mark);
  if (v === 2) for (const x of [-3.6, -2.2, -0.8]) b.solid([[x - 1.1, 0], [x + 0.5, -0.8], [x + 0.5, 0.8]], BONE, { w: 0.32, edge: 0.18 });
  if (v === 4) b.mark([[-3.8, 0.2], [-2.6, -0.5], [-1.4, 0.5], [0, -0.2], [1, 0.3]], 0.6, mark); // fire under its skin
  b.solid([[4.2 + far, 0], [3.6, -1.6], [2.8, -2.9], [1.8, -2], [0.6, -2.6], [0.5, -1.1], [-0.9, 0], [0.5, 1.1], [0.6, 2.6], [1.8, 2], [2.8, 2.9], [3.6, 1.6]], mane, { w: 0.42 });
  for (const s of both) b.solid([[3.6 + far, s * 1], [2.6 + far, s * 2.7], [2.4 + far, s * 0.9]], fur, { w: 0.38, edge: 0.2 });
  b.solid(mirror([[7.6 + far, 0], [7.4 + far, -0.8], [5.6 + far, -0.95], [4.4 + far, -1.6], [2.9 + far, -1.3]]), fur); b.solid(oval(7.2 + far, 0, 0.75, 0.7, 10), '#3d2428', { w: 0.28, edge: 0.16 });
  if (hit > 0) for (const s of both) b.flat([[6.4 + far, s * 0.9], [7.4 + far, s * 1.6], [7 + far, s * 0.7]], BONE, 0.28);
}
const BRUTES = [['#a8697a', '#4f434a'], ['#8f5a5c', '#3d3438'], ['#b06a58', '#5c4a44'], ['#96607f', '#463a48'], ['#a07468', '#6a5a52']];
export function brute(g, a, { step = 0, hit = 0, v = 0, dead = false } = {}) {
  const [skin, stone] = BRUTES[v]; const b = brush(g, a, 1.15); if (!dead) shade(g, a, 6.6, 8, 1.5);
  for (const s of both) b.solid(oval(-2.6 - s * step * 1.6, s * 3.1, 2.3, 1.7, 14), darker(skin, 0.2));
  const reach = hit > 0 ? 3.2 : hit < 0 ? -2.6 : 0;
  for (const s of both) { const x = 4.6 + s * step * 1.5 + reach; b.arm([[0, s * 4.6], [2.6 + reach * 0.5, s * 6.6], [x, s * 4.6]], 1.9, skin); b.solid(oval(x + 0.6, s * 4.4, 2.3, 2, 16), lighter(skin, 0.08)); for (const k of [-0.9, 0, 0.9]) b.mark([[x + 1.4, s * 4.4 + k], [x + 2.5, s * 4.4 + k]], 0.45); b.solid([[1.2 + reach * 0.3, s * 5], [2.6 + reach * 0.4, s * 7.9], [0, s * 7.8], [-1.4, s * 5.6]], stone, { edge: 0.5 }); }
  b.solid(oval(-0.6, 0, 4.6, 5.7, 24), skin);
  b.solid(mirror([[7, 0], [6.8, -1.5], [5.2, -2.4], [3, -2.2], [2, -1.2]]), skin); // the head, low between the shoulders
  for (const s of both) b.solid([[6.2, s * 1.2], [7.8, s * 1.9], [6.8, s * 0.6]], BONE, { w: 0.34, edge: 0.18 });
  b.solid(mirror([[5.8, 0], [5.4, -1.7], [3.6, -2], [2.6, -1]]), stone, { edge: 0.45 });
  const PLATES = [[[-1.2, -3, 2.9], [-1.4, 2.8, 3.1], [-3.6, 0, 2.6], [1, 0.2, 2.4]], [[-0.6, 0, 3.6], [-3, -3, 2.2], [-3, 3, 2.2], [0.8, -4, 1.7], [0.8, 4, 1.7]], [[1.2, 0, 2.2], [-1.2, 0, 2.5], [-3.9, 0, 2.2], [-0.6, -3.8, 2], [-0.6, 3.8, 2]], [[-0.4, -2.8, 2.8], [-0.4, 2.8, 2.8], [-3.4, -1.9, 2.1], [-3.4, 1.9, 2.1]], [[-1.4, 0.4, 4.1], [1.4, -3.4, 1.8], [1, 3.9, 1.7]]][v];
  for (const [i, [x, y, r]] of PLATES.entries()) b.solid(Array.from({ length: 7 }, (_, n) => { const q = n * 0.8976 + i; const k = r * (0.88 + hash(n, i + v * 5) * 0.3); return [x + Math.cos(q) * k, y + Math.sin(q) * k]; }), i % 2 ? lighter(stone, 0.06) : stone, { edge: 0.6 });
  if (v === 2) for (const x of [1.4, -1, -3.6]) b.solid([[x - 2, 0], [x + 0.9, -1], [x + 0.9, 1]], '#8d7f7c', { w: 0.4, edge: 0.25 });
  else for (const [x, y, r] of PLATES) { const p = [[x - r * 0.7, y - r * 0.2], [x - r * 0.2, y + r * 0.2], [x + r * 0.15, y - r * 0.25], [x + r * 0.7, y + r * 0.1]]; b.mark(p, 0.75, '#c5361a'); b.mark(p, 0.38, v === 1 ? '#ffd35a' : '#ff9a3a'); }
  if (v === 1 || v === 3) horns(b, v === 1 ? 'ahead' : 'ram', { k: 1.5 });
}
const RAIDERS = [['#f2c22c', '#8a6a4c'], ['#e0742a', '#6f5040'], ['#b8402c', '#a08058'], ['#d8b070', '#5c463c'], ['#4f3f3c', '#b5835a']];
export function raider(g, a, { step = 0, hit = 0, v = 0, dead = false } = {}) {
  const [cloth, fur] = RAIDERS[v]; const b = brush(g, a, 1.12); if (!dead) shade(g, a, 4.2, 4);
  b.arm(curve([-1.8, 0], [-4.6, 1.8 + step], [-6.2, -0.4 + step * 1.6], 8), 0.38, fur); feet(b, step, darker(fur, 0.2), 1.4, 1.5);
  const [hx, hy, q] = hit > 0 ? [4.3, 1.4, -0.35] : hit < 0 ? [0.4, 4, 0.9] : [2.6 + step * 0.5, 3.1, 0]; const at = held(hx, hy, q);
  b.solid([at(0.4, -0.6), at(3.4, -1), at(5.2, 0), at(3.4, 1), at(0.4, 0.6)], '#ff8b2b', { w: 0.42, edge: 0.3, shine: 0.85 }); b.mark([at(1.2), at(3.8)], 0.4, '#ffe58a'); b.solid([at(-0.3, -1.1), at(0.5, -1.1), at(0.5, 1.1), at(-0.3, 1.1)], '#5f4a44', { w: 0.3, edge: 0.12 });
  b.arm([[0, 2.3], [1.4, 3.2], [hx, hy]], 0.85, fur); b.arm([[0, -2.3], [1.6, -3], [3 - step * 0.5, -2.4]], 0.85, fur);
  b.solid(oval(-0.5, 0, 2, 3, 18), cloth);
  // the loot on its back
  if (v === 0) { b.solid([[-1, -1.7], [-3, -2.6, -4.6, -1.3], [-5.2, 0, -4.6, 1.3], [-3, 2.6, -1, 1.7]], '#b98a58'); b.solid(oval(-1.2, 0, 0.8, 1.1, 10), '#a07040', { w: 0.36, edge: 0.2 }); }
  if (v === 1) { b.solid([[-1, -2.3], [-4.2, -2.3], [-4.2, 2.3], [-1, 2.3]], '#9a6238'); for (const y of [-1.3, 1.3]) b.mark([[-1.1, y], [-4.1, y]], 0.55, '#d9a441'); b.solid(oval(-4, 0, 0.6, 0.7, 8), '#ffd23a', { w: 0.28, edge: 0.14 }); } // a chest
  if (v === 2) { b.solid(oval(-2.9, 0, 2, 2.1, 20), '#d9a441', { shine: 0.9 }); b.solid(oval(-2.9, 0, 1.2, 1.25, 16), '#8a5a24', { w: 0.3, edge: 0.18 }); for (const [x, y] of [[-3.2, -0.3], [-2.5, 0.4], [-3.3, 0.6]]) b.dot(x, y, 0.42, '#ffd23a', 0.2); } // a pot of gold
  if (v === 3) { b.solid([[-1, -3.4], [-2, -3.6], [-3.2, 3.4], [-2.2, 3.6]], '#7a4a2c', { w: 0.4, edge: 0.22 }); for (const y of [-2, 0, 2]) b.solid(oval(-2.2 - y * 0.16, y, 1.3, 0.8, 10), '#c96a4a', { w: 0.36, edge: 0.2 }); } // hams on a pole
  if (v === 4) { b.rod([[-4.6, -2.4], [-1, 2.2]], 0.6, '#d9a441'); b.solid(oval(-3, 0, 1.7, 1.7, 16), '#e9d9b8'); b.mark([[-4.2, 0], [-1.8, 0]], 0.4, '#b5442f'); } // a roll of cloth and a candlestick
  b.solid(oval(0.3, 0, 2.3, 2.35, 20), cloth); b.mark([[2, 0], [-1.8, 0]], 0.35, darker(cloth, 0.35)); // the hood
  for (const s of both) b.solid([[1.3, s * 1.1], [-0.5, s * 3.3], [-0.7, s * 1.4]], fur, { w: 0.38, edge: 0.2 });
  b.solid(mirror([[5, 0], [4.7, -0.75], [3, -0.95], [1.9, -1.3], [1.5, -0.6]]), fur); b.solid(oval(4.7, 0, 0.6, 0.55, 8), '#33201f', { w: 0.26, edge: 0.14 });
}
const WINGED = [['#e0408e', '#ff8fc0'], ['#c42f5c', '#f27a8a'], ['#e85a62', '#ffb08a'], ['#8f2f58', '#d0608c'], ['#d14a30', '#ffae5c']];
export function winged(g, a, { step = 0, hit = 0, v = 0, dead = false } = {}) {
  const [skin, web] = WINGED[v]; const b = brush(g, a, 1.1); const open = dead ? 0.75 : 1 + step * 0.16; const sweep = -step * 1.1 + (hit < 0 ? -1.4 : hit > 0 ? 1.2 : 0);
  for (const s of both) { // arm of the wing, three fingers and the skin between them
    const q = (x, y) => [x + sweep * (y / 7), s * y * open];
    const wing = [[[0.8, 1.4], [2.8, 4.6], [2, 9.4], [-1.8, 8.2], [-2.6, 6], [-4.2, 5], [-3.4, 3], [-4, 1.2]], [[0.8, 1.4], [3.4, 4], [4, 8.4], [0.4, 8.4], [-1.2, 6.4], [-3.4, 6.2], [-3, 3.6], [-4, 1.2]], [[0.8, 1.4], [2, 5], [-0.4, 9.6], [-2.4, 7.4], [-3.6, 7], [-4.2, 4.6], [-5, 3.4], [-3.6, 1.2]], [[0.8, 1.4], [3, 4.4], [2.6, 8.6], [0.4, 7], [-2.4, 7.6], [-2.6, 5], [-5, 4], [-3.8, 1.2]], [[0.8, 1.4], [3.2, 5], [1.6, 9.8], [-0.8, 7], [-3, 7.8], [-3.2, 4.8], [-5.4, 4.4], [-3.6, 1.2]]][v].map(([x, y]) => q(x, y));
    b.solid(wing, web, { edge: 0.3 }); for (const i of [3, 5]) b.mark([wing[1], wing[i]], 0.45, darker(web, 0.4)); b.arm([wing[0], wing[1], wing[2]], (t) => 0.75 * (1 - t * 0.6), skin); b.solid([[wing[1][0] - 0.5, wing[1][1]], [wing[1][0] + 1.5, wing[1][1] + s * 0.4], [wing[1][0], wing[1][1] + s * 0.9]], BONE, { w: 0.32, edge: 0.16 });
  }
  b.arm(curve([-2, 0], [-4.4, step * 0.8], [-6.4, step * 1.4], 8), 0.45, skin); b.flat([[-6, step * 1.4 - 1], [-8.2, step * 1.4], [-6, step * 1.4 + 1]], darker(skin, 0.3), 0.36);
  b.solid(mirror([[1.6, 0], [1.2, -1.6], [-0.8, -1.7], [-2.6, -0.8]]), skin); if (v % 2) for (const x of [-0.6, -1.8]) b.flat([[x - 0.9, 0], [x + 0.3, -0.6], [x + 0.3, 0.6]], darker(skin, 0.4), 0.26);
  b.solid(mirror([[3.9, 0], [3.5, -1.2], [1.8, -1.9], [0.4, -1.2]]), skin);
  if (v === 0 || v === 3) for (const s of both) b.solid([[2, s * 1.2], [0.2, s * 3.3], [0.7, s * 1]], skin, { w: 0.36, edge: 0.2 }); else horns(b, v === 1 ? 'back' : v === 2 ? 'wide' : 'ahead', { k: 0.7 });
}
const SHAMANS = [['#a3283e', 'ram'], ['#7a2438', 'antler'], ['#c4562c', 'feather'], ['#6a3a34', 'hood'], ['#b8344e', 'skull']];
export function shaman(g, a, { step = 0, hit = 0, v = 0, dead = false, beat = 0 } = {}) {
  const [robe, hat] = SHAMANS[v]; const b = brush(g, a, 1.15); if (!dead) shade(g, a, 4.4, 4.6, 1.2);
  const w = step * 0.5;
  b.solid([[1.8, -2.6], [0.4, -3.8, -2, -3.9 + w], [-4.4, -3.6 + w, -5, -1.6 + w], [-4.3, w], [-5, 1.6 + w], [-4.4, 3.6 + w, -2, 3.9 + w], [0.4, 3.8, 1.8, 2.6]], robe, { edge: 0.45 }); for (const y of [-2, 0, 2]) b.mark([[-1.5, y * 0.7], [-4.2, y + w]], 0.4, darker(robe, 0.35)); b.mark([[-3.6, -3.2 + w], [-4.5, -1.5 + w], [-3.9, w], [-4.5, 1.5 + w], [-3.6, 3.2 + w]], 0.5, '#e8a63a');
  const hx = hit > 0 ? 4.6 : hit < 0 ? 2 : 3.2; const at = held(hx, 3.1, 0);
  b.rod([at(-4), at(2)], 0.65, '#7a5030'); { const [x, y] = b.t(at(3)); blaze(g, x, y, hit > 0 ? 3.4 : 2.6, beat); } for (const s of both) b.solid(limbOf(curve(at(1.6, s * 0.3), at(2.4, s * 2), at(4.4, s * 1.3), 6), (t) => 0.5 * (1 - t * 0.8)), BONE, { w: 0.32, edge: 0.16 });
  b.arm([[0.4, 2.2], [1.8, 3.3], [hx, 3.1]], 0.95, robe); b.arm([[0.4, -2.2], [1.8, -3.1], [3.2, -2.2]], 0.95, robe); b.solid(oval(hx, 3.1, 0.75), '#d8b48a', { w: 0.32, edge: 0.18 });
  b.solid(oval(0, 0, 2, 3.1, 18), lighter(robe, 0.08));
  if (v === 2) for (let i = 0; i < 7; i++) { const q = Math.PI + (i - 3) * 0.42; b.solid([[0.4 + Math.cos(q - 0.13) * 2, Math.sin(q - 0.13) * 2], [0.4 + Math.cos(q) * 5.2, Math.sin(q) * 5.2], [0.4 + Math.cos(q + 0.13) * 2, Math.sin(q + 0.13) * 2]], i % 2 ? '#f0b23a' : '#b8302c', { w: 0.34, edge: 0.2 }); }
  b.solid(mirror([[4.4, 0], [4.1, -0.9], [2.4, -1.3], [1, -2], [-1, -1.7], [-1.6, -0.7]]), hat === 'hood' ? darker(robe, 0.2) : hat === 'skull' ? '#f3e2bd' : '#cdbfae'); b.solid([[3.6, -0.5], [5.6, 0], [3.6, 0.5]], '#8d8078', { w: 0.34, edge: 0.18 }); // head and beard
  if (hat === 'ram') { for (const s of both) { b.solid(limbOf([...curve([0.4, s * 1.4], [-2.6, s * 3.6], [0.4, s * 4.4], 8), ...curve([0.4, s * 4.4], [3, s * 4.4], [2, s * 2.6], 6).slice(1)], (t) => 1 * (1 - t * 0.75)), '#c9a76a', { w: 0.42, edge: 0.26 }); } }
  if (hat === 'antler') for (const s of both) { b.arm(curve([0.4, s * 1.2], [-0.6, s * 3.6], [1.6, s * 5.8], 8), (t) => 0.5 * (1 - t * 0.5), '#b98a58'); b.arm([[0.1, s * 3.2], [2.2, s * 3.8]], 0.34, '#b98a58'); b.arm([[0.4, s * 4.6], [-1.2, s * 5.8]], 0.34, '#b98a58'); }
  if (hat === 'hood') { b.solid(mirror([[2.9, 0], [2, -1.9], [0, -2.4], [-2, -1.4], [-4, 0]]), robe); b.mark([[2.4, 0], [-3.4, 0]], 0.4, '#e8a63a'); horns(b, 'stub', { k: 1.1 }); }
  if (hat === 'skull') { horns(b, 'wide', { color: '#e8cf98', k: 1 }); for (const s of both) b.mark([[3.2, s * 0.35], [2.2, s * 0.6]], 0.4, darker('#f3e2bd', 0.5)); }
}
const BROODS = [['#f2b45a', '#6b3434'], ['#e88a5a', '#4a2a30'], ['#f0cf7a', '#7a4630'], ['#d96a5a', '#5a2a34'], ['#e9b98a', '#3d2c30']];
export function brood(g, a, { step = 0, hit = 0, v = 0, dead = false } = {}) {
  const [sac, body] = BROODS[v]; const b = brush(g, a, 1.15); if (!dead) shade(g, a, 7.4, 5.4, 1.4);
  for (const s of both) for (let i = 0; i < 4; i++) { const x = 1.6 + i * 0.9; const w = step * (i % 2 ? 1 : -1) * s * 0.9; const p = [[x, s * 1], [x + (i - 1.2) * 1.5 + w, s * 4.2], [x + (i - 1.3) * 2.6 + w * 1.5, s * 6.3]]; b.mark(p, 1.3, INK); b.mark(p, 0.62, lighter(body, 0.16)); }
  const LUMPS = [[[-4.6, 0, 4.2, 3.9], [-2, -2.3, 2.2, 2], [-2, 2.3, 2.2, 2]], [[-3.8, -2.4, 3.1, 3], [-3.8, 2.4, 3.1, 3], [-6.4, 0, 2.6, 2.6]], [[-3, 0, 3, 3.1], [-6, 0, 2.9, 2.7], [-8.3, 0, 1.9, 1.7]], [[-4.4, 0, 4.4, 4.4]], [[-2.4, 0, 2.4, 2.6], [-4.8, -2.5, 2.4, 2.2], [-4.8, 2.5, 2.4, 2.2], [-7, 0, 2.2, 2.2]]][v];
  for (const [x, y, rx, ry] of LUMPS) { b.solid(oval(x, y, rx, ry, 22), sac, { shine: 0.8, edge: 0.55 }); const n = rx > 3.6 ? 4 : rx > 2.3 ? 2 : 1; for (let i = 0; i < n; i++) { const q = i * (6.28 / n) + v; const d = n > 1 ? rx * 0.48 : 0; b.solid(oval(x + Math.cos(q) * d, y + Math.sin(q) * d, 0.95, 0.75, 10), '#c0283e', { w: 0.26, edge: 0.16 }); } } // the Mites inside
  b.solid(oval(1.8, 0, 2.4, 1.9, 18), body); if (v === 1 || v === 4) for (const x of [0.6, 2]) b.flat([[x - 0.9, 0], [x + 0.5, -0.7], [x + 0.5, 0.7]], BONE, 0.3);
  b.solid(oval(4.6, 0, 1.7, 1.7, 16), body); const open = hit > 0 ? 0.2 : hit < 0 ? 1.4 : 0.7; for (const s of both) { b.solid(limbOf(curve([5.6, s * 0.8], [7, s * (1.3 + open)], [8.2, s * open * 0.5], 6), (t) => 0.55 * (1 - t * 0.85)), BONE, { w: 0.36, edge: 0.18 }); const f = curve([5, s * 1], [6.4, s * 2.8], [8.6, s * (3.4 + step * 0.4)], 6); b.mark(f, 0.85, INK); b.mark(f, 0.34, lighter(body, 0.3)); }
}
const BOMBERS = ['#9a7466', '#7a5c56', '#b08a6c', '#6a5048', '#a5685a'];
export function bomber(g, a, { step = 0, hit = 0, v = 0, dead = false, beat = 0 } = {}) {
  const fur = BOMBERS[v]; const b = brush(g, a, 1.15); if (!dead) shade(g, a, 4.4, 4.2, 1.4);
  b.arm(curve([-1.8, 0], [-5, 1.6 + step], [-7, -0.8 + step * 1.5], 9), 0.36, '#d99a92'); feet(b, step * 1.2, darker(fur, 0.2), 1.5, 1.5);
  b.solid(oval(-0.4, 0, 2.2, 2.7, 18), fur); for (const s of both) { b.arm([[0.2, s * 2], [0.8, s * 3.6], [-0.4, s * 3.5]], 0.8, fur); b.solid(oval(2.1, s * 2, 1.35, 1.35, 14), lighter(fur, 0.06), { w: 0.4 }); b.solid(oval(2.2, s * 2, 0.7, 0.7, 10), '#e8a8a0', { w: 0.2, edge: 0.12 }); }
  b.solid(mirror([[5.8, 0], [5.2, -0.8], [3.4, -1.5], [1.6, -1.4]]), fur); b.solid(oval(5.7, 0, 0.6, 0.6, 8), '#e88a8a', { w: 0.28, edge: 0.14 });
  const fuse = (x, y, r = 1.8) => { const [p, q] = b.t([x, y]); blaze(g, p, q, r * (hit ? 1.5 : 1), beat); };
  if (v === 0) { b.solid(oval(-0.8, 0, 3.1, 3.1, 24), '#a8683a', { edge: 0.5 }); b.solid(oval(-0.8, 0, 2.3, 2.3, 20), '#c0834c', { w: 0.34 }); for (const y of [-1.2, 0, 1.2]) b.mark([[-2.7, y], [1.1, y]], 0.32, '#6f4528'); fuse(-0.8, 0); } // a barrel on its end
  if (v === 1) { b.solid(oval(-0.8, 0, 3.3, 3.3, 24), '#4a4650', { edge: 0.6, shine: 0.75 }); b.solid(oval(-0.5, 0, 1, 1, 12), '#8d8790', { w: 0.34, edge: 0.2 }); fuse(-0.5, 0, 1.6); } // an iron ball
  if (v === 2) { b.solid([[-3.4, -2.6], [1.8, -2.6], [1.8, 2.6], [-3.4, 2.6]], '#8a5a34'); for (let i = 0; i < 6; i++) b.solid(oval(-2.3 + (i % 3) * 1.5, i < 3 ? -1.1 : 1.1, 0.85, 0.85, 10), '#d8402c', { w: 0.32, edge: 0.18 }); fuse(-0.8, 0, 1.5); } // a crate of fire sticks
  if (v === 3) { b.solid(oval(-0.8, 0, 3.2, 3.2, 10), '#b5603c', { edge: 0.55 }); b.solid(oval(-0.8, 0, 1.9, 1.9, 16), '#33201f', { w: 0.4, edge: 0.1 }); fuse(-0.8, 0, 2.3); } // a pot of burning oil
  if (v === 4) { for (const s of both) { b.solid([[-3.6, s * 0.2], [2, s * 0.2], [2, s * 3], [-3.6, s * 3]], '#a8683a'); for (const x of [-2.6, 1]) b.mark([[x, s * 0.4], [x, s * 2.8]], 0.7, '#6d6670'); } fuse(-0.8, 0, 1.9); } // two kegs side by side
}

/** Every kind: how it is painted, and how much room it needs to each side. */
export const UNITS = { footman: [footman, 13], knight: [knight, 19], imp: [imp, 11], mite: [mite, 8], hound: [hound, 12], brute: [brute, 15], raider: [raider, 11], winged: [winged, 14], shaman: [shaman, 11], brood: [brood, 14], bomber: [bomber, 11] };
export const POSES = { walk: 0, windup: 4, blow: 5, hurt: 6, dead: 7 };
const STEPS = [0, 1, 0, -1];
/** Paints one picture of a unit on 0,0. */
export function paintUnit(g, type, v, pose, a, level = 1) {
  const draw = UNITS[type][0];
  if (pose === POSES.dead) { g.fillStyle = 'rgba(40,10,18,.4)'; const r = UNITS[type][1] * 0.42; g.fill(ellipse(0.6, 0.6, r * 1.1, r)); g.fill(ellipse(-r * 0.7, r * 0.6, r * 0.45, r * 0.4)); draw(g, a + 0.5, { step: 1.5, hit: -1, v, level, dead: true }); } else draw(g, a, { step: pose < 4 ? STEPS[pose] : pose === POSES.hurt ? 0.6 : 0, hit: pose === POSES.windup ? -1 : pose === POSES.blow ? 1 : 0, v, level, beat: pose % 3 });
  const wash = { [POSES.dead]: 'rgba(40,16,28,.34)', [POSES.hurt]: 'rgba(255,244,224,.5)' }[pose];
  if (wash) { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = wash; g.fillRect(-30, -30, 60, 60); g.restore(); }
}
/** A head and two shoulders, for the crews on the towers. */
export function man(g, x, y, a, coat, hat, k = 1) {
  const b = brush(g, a, k, x, y); g.fillStyle = 'rgba(28,12,20,.34)'; g.fill(ellipse(x + 1.1, y + 1, 3.2 * k));
  b.arm([[0, 2.4], [1.8, 2.8], [3.2, 1.6]], 0.8, coat); b.arm([[0, -2.4], [1.8, -2.8], [3.2, -1.6]], 0.8, coat); for (const s of both) b.solid(oval(3.2, s * 1.6, 0.75, 0.75, 10), SKIN, { w: 0.32, edge: 0.18 });
  b.solid(oval(-0.3, 0, 1.8, 3, 16), coat); b.solid(oval(0.3, 0, 2, 2, 18), hat, { shine: 0.8 });
}
