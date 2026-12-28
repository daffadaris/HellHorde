// The great sights of the big map, one per country. `paint(g, burnt)` draws around 0,0; `room` is how far to the sides and up or down nothing else may stand.
import { hash, darker, lighter, ellipse, shape, rect, ink, cel, line, glow, shadow, drum, block, cone, house, door, hole, flag, rock } from './paint.js';
import { bush, cypress, flame, spire, tuft } from './scenery.js';
import { crater } from './props.js';
import { WORLD } from './world.js';

const ROOFS = ['#c9573a', '#4a78b8', '#b0483a'];
export const cottage = (g, x, y, roof, burnt, k = 1) => {
  shadow(g, x + 2, y + 0.5, 11 * k, 4 * k);
  house(g, x, y, 15 * k, 7 * k, 7 * k, burnt ? '#6d6065' : '#efdfbb', burnt ? '#3d3239' : ROOFS[roof] ?? roof, false);
  door(g, x - 3 * k, y, 3.2 * k, 4.6 * k, '#7a4526', null);
  hole(g, x + 3.6 * k, y - 2 * k, 2.6 * k, 2.8 * k, burnt ? '#ff8b2b' : '#ffd35a');
};
const turret = (g, x, y, h, burnt, roof = '#4a78b8', r = 7.4) => {
  drum(g, x, y, r, h, burnt ? '#6f6370' : '#d8bd90', { top: r * 0.92, stones: 7 });
  cone(g, x, y - h, r * 1.19, r * 1.75, burnt ? '#3d3239' : roof);
};
const slit = (g, x, y, burnt) => hole(g, x, y, 2, 3.4, burnt ? '#ff8b2b' : '#5a3d30');
const wall = (g, [ax, ay], [bx, by], h, stone) => { // from a to b, with battlements
  cel(g, shape([ax, ay], [bx, by], [bx, by - h], [ax, ay - h]), stone, 1.4, 0.7);
  const n = Math.round(Math.hypot(bx - ax, by - ay) / 6.4);
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; block(g, ax + (bx - ax) * t, ay + (by - ay) * t - h, 3.6, 3, 1, stone); }
  for (let i = 0; i < n; i++) { const [t, v] = [hash(i, ax), 0.2 + hash(bx, i) * 0.5]; line(g, [[ax + (bx - ax) * t, ay + (by - ay) * t - h * v], [ax + (bx - ax) * t + 2.6, ay + (by - ay) * t - h * v + ((by - ay) / (bx - ax)) * 2.6]], 0.6, darker(stone, 0.4)); }
};
const ripple = (g, x, y, w, c) => { ink(g, ellipse(x, y, w, w * 0.24), c, 0); };
const fill = (g, path, color) => { g.fillStyle = color; g.fill(path); };

// One anatomical long bone with rounded condyles at both ends (matching art/map.js `long`).
function longBone(g, ax, ay, bx, by, w, color) {
  const [dx, dy] = [bx - ax, by - ay];
  const [l, k] = [(Math.hypot(dx, dy) || 1) / 2, w * 1.28];
  g.save();
  g.translate((ax + bx) / 2, (ay + by) / 2);
  g.rotate(Math.atan2(dy, dx));
  cel(g, shape(
    [-l, -k], [-l - k * 1.2, -k * 1.15, -l - k * 0.9, 0], [-l - k * 1.2, k * 1.15, -l, k],
    [-l + k * 1.5, w * 0.6], [l - k * 1.5, w * 0.6], [l, k],
    [l + k * 1.2, k * 1.15, l + k * 0.9, 0], [l + k * 1.2, -k * 1.15, l, -k],
    [l - k * 1.5, -w * 0.6], [-l + k * 1.5, -w * 0.6],
  ), color, Math.max(0.5, w * 0.45), 0.6);
  g.restore();
}

// Hexagonal basalt column cluster (matching art/map.js `pillar`).
function basaltCluster(g, x, y, w, h, stone, inkLine) {
  const n = Math.max(3, Math.round(w / 4.8));
  const each = (w * 2) / n;
  for (const row of [0, 1]) for (let i = 0; i < n - row; i++) {
    const u = x - w + each * (i + 0.5 + row * 0.5);
    const top = y - h * (row ? 0.34 : 0.62) - h * (row ? 0.32 : 0.38) * (1 - Math.abs(u - x) / w) * (0.55 + hash(u, y) * 0.45);
    const [r, base] = [each * 0.56, y - (1 - row) * 2 - Math.abs(u - x) * 0.1];
    cel(g, shape([u - r, top], [u + r, top], [u + r, base], [u + r * 0.5, base + r * 0.4], [u - r * 0.5, base + r * 0.4], [u - r, base]), stone, r * 0.4, 0.65, inkLine);
    ink(g, shape([u - r, top], [u - r * 0.5, top - r * 0.42], [u + r * 0.5, top - r * 0.42], [u + r, top], [u + r * 0.5, top + r * 0.42], [u - r * 0.5, top + r * 0.42]), lighter(stone, 0.28), 0.5, inkLine);
  }
}

// A bay town after the flood: `up` of a house still looks out of the water.
function sunken(g, x, y, k, roof, burnt, sea) {
  ripple(g, x, y + 1, 12 * k, sea.foam);
  g.save();
  g.beginPath(); g.rect(x - 20 * k, y - 40, 40 * k, 40); g.clip();
  g.translate(x, y + 5 * k); g.rotate((hash(x, 5) - 0.5) * 0.16);
  house(g, 0, 0, 16 * k, 7 * k, 8 * k, burnt ? '#6d6065' : '#efdfbb', burnt ? '#3d3239' : ROOFS[roof], roof === 2);
  g.restore();
  line(g, [[x - 9 * k, y], [x - 3 * k, y + 0.8], [x + 4 * k, y - 0.2], [x + 9 * k, y + 0.4]], 1.6, sea.foam);
}
function islet(g, x, y, w, burnt) {
  const p = (k, dy) => shape(...Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; const r = 0.9 + hash(i, Math.round(x)) * 0.2; return [x + Math.cos(a) * w * r * k, y + dy + Math.sin(a) * w * 0.4 * r * k]; }));
  ink(g, p(1.2, 4), burnt ? '#5d7a88' : '#a9e0e6', 0);
  ink(g, p(1, 3.4), burnt ? '#443b45' : '#b8743c', 0.9);
  ink(g, p(1, 0), burnt ? '#6f6570' : '#d6e07a', 0.8, burnt ? '#2f262e' : '#4f6d10');
  g.fillStyle = burnt ? '#5a5260' : '#8fbf5a'; g.fill(p(0.84, 0.4));
}
function planks(g, a, b, burnt) { // a foot bridge on piles
  const wood = burnt ? '#5a4a4c' : '#c08a50';
  for (let t = 0.12; t < 1; t += 0.25) { const [x, y] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; line(g, [[x, y], [x, y + 6]], 2, '#3a2418'); }
  line(g, [a, b], 6.4); line(g, [a, b], 4.6, wood);
  const n = Math.hypot(b[0] - a[0], b[1] - a[1]) / 3;
  for (let i = 1; i < n; i++) { const [x, y] = [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]; line(g, [[x, y - 2], [x, y + 2]], 0.6, darker(wood, 0.6)); }
}
// Tall slim houses of old families, crowded on a rock of white stone.
function hillTown(g, burnt, roof, salt, towers, houses) {
  const stone = burnt ? '#5b5360' : '#e6d5ae';
  shadow(g, 4, 9, 52, 17);
  cel(g, shape([-48, 0], [-47, 12], [-36, 18], [-18, 21], [2, 20], [20, 22], [38, 17], [48, 10], [49, -1], [0, -12]), burnt ? '#4a414e' : '#d3ba86', 4, 0.9);
  for (const u of [-38, -27, -15, -4, 9, 22, 33, 42]) line(g, [[u, 3 + hash(u, 1) * 4], [u + 1, 15 - Math.abs(u) * 0.06]], 1, darker(burnt ? '#4a414e' : '#d3ba86', 0.4));
  ink(g, ellipse(0, -1, 47, 12), burnt ? '#5c5566' : '#c4d08e', 0.8, burnt ? '#2f262e' : '#5b6a35');
  for (const [x, y, h, w, spired] of towers) {
    block(g, x, y, w, h, 2, stone);
    for (let v = 9; v < h - 5; v += 8) slit(g, x + (hash(v, salt) - 0.5) * 3, y - v, burnt);
    if (spired && !burnt) cone(g, x, y - h, w * 0.72, 9, roof); else { block(g, x, y - h, w + 2.4, 2.6, 2.4, stone); for (const u of [-0.4, 0, 0.4]) block(g, x + u * (w + 1), y - h - 2.4, 2, 2.4, 1, stone); }
  }
  for (const [x, y, k] of houses) cottage(g, x, y, roof, burnt, k);
  if (burnt) { flame(g, -30, 2, 1.7); flame(g, 32, 4, 1.5); } else { const [x, y, h, w] = towers.find((t) => t[4]); flag(g, x, y - h - w * 0.9, 9, salt ? '#3f86e0' : '#e8452e', 7); for (const [x, y] of [[-44, 5], [46, 4]]) cypress(g, x, y, 20); }
}

/** `spot` is the battle whose win frees it. */
const SIZES = [0.5, 0.5, 0.5, 0.5, 0.5, 0.44, 0.66]; // on the big map, so that the land stays greater than what stands on it
const stands = (i, dx = 0, dy = 0) => ({ spot: WORLD.spots[i], x: WORLD.marks[i][0] + dx, y: WORLD.marks[i][1] + dy, size: SIZES[i] }); // by the place of its battle
export const LANDMARKS = [
  { ...stands(0), room: [45, 31], paint(g, burnt) { // a walled city: three gates, a keep above the roofs
    const stone = burnt ? '#6f6370' : '#d6bf94';
    shadow(g, 5, 12, 86, 30);
    ink(g, shape([-74, 0], [-56, -22], [0, -32], [56, -22], [74, 0], [44, 26], [-44, 26]), burnt ? '#4d454d' : '#d9bd86', 0.8);
    wall(g, [-74, 0], [-52, -22], 9, darker(stone, 0.12)); wall(g, [-52, -22], [0, -31], 9, darker(stone, 0.12)); wall(g, [0, -31], [52, -22], 9, darker(stone, 0.12)); wall(g, [52, -22], [74, 0], 9, darker(stone, 0.12));
    for (const [x, y] of [[-52, -21], [52, -21]]) turret(g, x, y, 15, burnt, ROOFS[1], 6);
    for (const [x, y, i] of [[-34, -15, 0], [33, -16, 2], [-50, -5, 1], [51, -6, 0]]) cottage(g, x, y, i, burnt, 0.95);
    // the keep
    for (const x of [-15, 15]) turret(g, x, -14, 33, burnt, ROOFS[1], 5.4);
    block(g, 0, -8, 27, 27, 5, stone, 3);
    for (const x of [-8, 0, 8]) slit(g, x, -23, burnt);
    door(g, 0, -8, 8, 12);
    block(g, 0, -40, 15, 13, 3, stone, 2);
    for (const x of [-5.6, 0, 5.6]) block(g, x, -53, 3.4, 3.2, 1.4, stone);
    slit(g, 0, -44, burnt);
    if (!burnt) flag(g, 0, -56, 15, '#e8452e', 11);
    for (const [x, y, i] of [[-31, 0, 2], [30, -1, 1], [-13, 6, 1], [12, 7, 0], [-46, 8, 0], [47, 8, 2], [-27, 13, 1], [28, 13, 0]]) cottage(g, x, y, i, burnt, 0.95);
    if (burnt) for (const [x, y, k] of [[-34, -20, 2.2], [20, 2, 1.8], [44, -8, 2]]) flame(g, x, y, k);
    // the front wall and its gates
    wall(g, [-74, 2], [-44, 28], 13, stone); wall(g, [44, 28], [74, 2], 13, stone); wall(g, [-44, 28], [44, 28], 14, stone);
    for (const [x, y] of [[-59, 17], [0, 31], [59, 17]]) { // gatehouses
      block(g, x, y, 17, 19, 3, stone, 2);
      door(g, x, y, 9, 12, burnt ? '#c5361a' : '#7a4526', burnt ? '#4d424e' : '#a58d63');
      for (const u of [-6, 0, 6]) block(g, x + u, y - 19, 3.6, 3, 1.4, stone);
      if (!burnt) cel(g, shape([x - 2.6, y - 17.6], [x + 2.6, y - 17.6], [x + 2.6, y - 13], [x, y - 11], [x - 2.6, y - 13]), '#3f86e0', 0.6, 0.5);
    }
    for (const [x, y] of [[-75, 4], [-42, 31], [42, 31], [75, 4]]) turret(g, x, y, 21, burnt);
  } },
  { ...stands(1), room: [43, 26], paint(g, burnt) { // a town in a ring of standing stones; in hell's hands they burn
    g.scale(1.4, 1.4);
    shadow(g, 3, 4, 58, 30);
    ink(g, ellipse(0, 0, 53, 27), burnt ? '#8a2a1a' : '#4fa9c6', 1, burnt ? '#2f262e' : '#5a4a1c');
    ink(g, ellipse(0, 0, 49, 24.4), burnt ? '#ee5a1f' : '#5bbdd2', 0);
    ink(g, ellipse(0, 0.4, 45, 21.8), burnt ? '#ffb02e' : '#c4eef0', 0);
    ink(g, ellipse(0, 0.5, 42, 20), burnt ? '#5d555c' : '#b9c23c', 0.7, burnt ? '#2f262e' : '#5a4a1c');
    ink(g, ellipse(0, 3, 27, 11), burnt ? '#4d454d' : '#d9bd86', 0);
    const ring = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2 + 0.26).sort((a, b) => Math.sin(a) - Math.sin(b));
    const stone = (a) => { // tall slabs, each with a rune
      const [x, y, h] = [Math.cos(a) * 50, Math.sin(a) * 25 + 2, 16 + hash(Math.round(a * 9), 4) * 6];
      if (burnt) { spire(g, x, y, h + 2); flame(g, x + 4, y + 2, 1.5); return; }
      shadow(g, x + 1.6, y + 0.4, 6, 2.2);
      const lean = (hash(4, Math.round(a * 9)) - 0.5) * 3;
      cel(g, shape([x - 4, y], [x - 3.6 + lean, y - h * 0.86], [x - 0.6 + lean, y - h], [x + 3.4 + lean, y - h * 0.9], [x + 4.4, y], [x, y + 1.4]), '#b9b3a6', 1.4, 0.7);
      line(g, [[x - 1 + lean * 0.5, y - h * 0.66], [x + 1.4 + lean * 0.5, y - h * 0.54], [x - 0.6 + lean * 0.5, y - h * 0.4]], 0.9, '#5bbdd2');
    };
    for (const a of ring) if (Math.sin(a) < 0) stone(a);
    cottage(g, -19, -1, 0, burnt, 0.9);
    cottage(g, 19, 0, 2, burnt, 0.9);
    turret(g, 0, 3, 27, burnt, '#c9573a');
    slit(g, 0, -12, burnt);
    if (!burnt) flag(g, 0, -36, 8, '#ffc42e', 7);
    cottage(g, -11, 12, 1, burnt, 0.9);
    cottage(g, 12, 12, 0, burnt, 0.9);
    for (const a of ring) if (Math.sin(a) >= 0) stone(a);
  } },
  { ...stands(2), room: [38, 29], paint(g, burnt) { // the sea took the lower town; those who stayed live on what looks out of it
    const sea = { foam: burnt ? '#7d9aa6' : '#d4f1f2' };
    ink(g, ellipse(0, 6, 72, 34), burnt ? '#3f6577' : '#7fd0dc', 0);
    ink(g, ellipse(-6, 0, 34, 12), burnt ? '#34586a' : '#63c0d2', 0);
    sunken(g, -48, -14, 0.9, 1, burnt, sea);
    sunken(g, 34, -20, 0.85, 0, burnt, sea);
    // the church, leaning, its clock long stopped
    ripple(g, 0, 1, 17, sea.foam);
    g.save();
    g.beginPath(); g.rect(-60, -90, 120, 91); g.clip();
    g.rotate(0.09);
    block(g, 0, 8, 17, 38, 3, burnt ? '#6f6370' : '#e3cda0', 2.4);
    ink(g, ellipse(0, -20, 4.6), burnt ? '#ff8b2b' : '#fff6df', 0.8);
    line(g, [[0, -20], [0, -23]], 0.9); line(g, [[0, -20], [2.2, -19]], 0.9);
    door(g, 0, 0, 6, 9, '#4a3a34');
    cel(g, shape([-11, -30], [0, -60], [11, -30], [0, -26, -11, -30]), burnt ? '#3d3239' : '#4a78b8', 2.6, 0.7);
    ink(g, ellipse(0, -61, 1.8), '#ffc93c', 0.6);
    g.restore();
    line(g, [[-13, 1], [-4, 2], [6, 0.6], [14, 1.6]], 1.8, sea.foam);
    islet(g, -40, 14, 21, burnt);
    islet(g, 34, 12, 23, burnt);
    islet(g, 2, 34, 17, burnt);
    planks(g, [-22, 15], [14, 13], burnt);
    planks(g, [-30, 21], [-10, 32], burnt);
    planks(g, [44, 4], [66, -20], burnt);
    cottage(g, -46, 13, 0, burnt, 0.95);
    cottage(g, -33, 17, 1, burnt, 0.9);
    cottage(g, 27, 11, 2, burnt, 0.95);
    turret(g, 43, 13, 20, burnt, '#c9573a', 5.6);
    cottage(g, 1, 35, 1, burnt, 1);
    sunken(g, 58, 26, 0.8, 1, burnt, sea);
    sunken(g, -62, 34, 0.75, 0, burnt, sea);
    // a mast and a bow: the ship that came to help
    g.translate(-26, 2);
    ripple(g, -26, 48, 15, sea.foam);
    line(g, [[-22, 47], [-17, 22]], 2.8); line(g, [[-22, 47], [-17, 22]], 1.4, '#c08a50');
    line(g, [[-26, 30], [-10, 33]], 1.8); line(g, [[-26, 30], [-10, 33]], 0.8, '#c08a50');
    cel(g, shape([-39, 48], [-41, 38, -36, 34], [-27, 41, -19, 44], [-19, 48]), burnt ? '#5a4a4c' : '#8a5a34', 1.4, 0.8);
    line(g, [[-41, 48.4], [-28, 49.6], [-13, 48]], 1.6, sea.foam);
  } },
  { ...stands(3), room: [53, 29], paint(g, burnt) { // something huge lay down here to die (matched to Battle 4's canon giant in js/skull.js & art/map.js)
    g.scale(1.52, 1.52);
    const bone = burnt ? '#b8a998' : '#e8dbb6';
    const [boneShade, boneDeep, hornCol] = [darker(bone, 0.22), darker(bone, 0.46), burnt ? '#9c8b7e' : '#cdb98a'];
    const [sandBase, sandShade, sandHi] = burnt ? ['#826d5d', '#6b584b', '#9c8674'] : ['#e0bc74', '#cfa35a', '#f6e0a8'];
    shadow(g, 0, 8, 70, 16);
    fill(g, ellipse(-10, 5, 34, 8.5), burnt ? '#291a1c' : '#6c4f2c');
    if (burnt) glow(g, -8, 5, 28, '255,95,25', 0.28);

    const spineY = (x) => 4.5 + Math.sin((x + 54) * 0.065) * 3;
    // Half-buried leg bones behind the hips, and the cracked pelvis.
    longBone(g, -68, 12, -52, 5, 2.3, boneShade);
    longBone(g, -64, 15, -46, 17, 1.8, bone);
    cel(g, shape([-52, 6.5], [-55, -3.5, -48, -9.5], [-41, -7.5, -40, 2.5], [-45, 8.5]), boneShade, 0.9, 0.6);

    // Vaulted ribcage: far ribs first, then spine, then near ribs.
    const ribData = [
      { x: -41, h: 19, lean: -4, broken: false }, { x: -32, h: 27, lean: -3, broken: true },
      { x: -22, h: 34, lean: -1, broken: false }, { x: -12, h: 37, lean: 0, broken: false },
      { x: -1, h: 35, lean: 2, broken: false }, { x: 9, h: 29, lean: 4, broken: true },
      { x: 18, h: 22, lean: 5, broken: false },
    ];
    for (const { x, h, lean, broken } of ribData) {
      const [sy, rh] = [spineY(x), broken ? h * 0.6 : h];
      const [tipX, tipY] = [x + 10 + lean * 0.6, sy - rh - 1];
      cel(g, broken
        ? shape([x + 3, sy - 1], [x - 2, sy - rh * 0.55, tipX - 3, tipY + 2], [tipX + 0.5, tipY - 1.5], [tipX + 2.5, tipY + 3], [x + 5, sy - rh * 0.45, x + 7.5, sy - 1])
        : shape([x + 3, sy - 1], [x - 3, sy - rh * 0.65, tipX, tipY], [x + 7, sy - rh * 0.58, x + 8, sy - 1]), boneShade, 0.85, 0.55);
    }
    if (burnt) {
      line(g, [[-25, 5.5], [-13, 4], [-3, 6.5], [8, 5]], 2, '#b82a14');
      line(g, [[-23, 5.5], [-13, 4], [-3, 6.5], [6, 5]], 0.85, '#ffbe38');
    }
    for (let x = -46; x <= 25; x += 7.2) {
      const [sy, k] = [spineY(x), 0.86 + 0.2 * Math.sin(((x + 46) / 72) * Math.PI)];
      cel(g, shape(
        [x - 4.2 * k, sy + 2.2 * k], [x - 4.2 * k, sy - 2.6 * k], [x - 1.3 * k, sy - 3.6 * k], [x, sy - 7.6 * k],
        [x + 1.4 * k, sy - 3.6 * k], [x + 4.2 * k, sy - 2.6 * k], [x + 4.2 * k, sy + 2.2 * k], [x, sy + 3.6 * k, x - 4.2 * k, sy + 2.2 * k],
      ), bone, 0.9, 0.55);
    }
    for (const { x, h, lean, broken } of ribData) {
      const [sy, rh] = [spineY(x), broken ? h * 0.58 : h];
      const [bx, by, midX, tipX, tipY] = [x - 1.5, sy + 6.8, x - 13.5 + lean * 0.5, x + 3.5 + lean, sy - rh];
      cel(g, broken
        ? shape([bx - 2.4, by], [midX - 2, sy - rh * 0.55, tipX - 5, tipY + 2], [tipX - 1.5, tipY - 2], [tipX + 1.5, tipY + 3], [midX + 6, sy - rh * 0.45, bx + 2.6, by])
        : shape([bx - 2.4, by], [midX - 2, sy - rh * 0.62, tipX, tipY], [midX + 6.5, sy - rh * 0.52, bx + 2.6, by]), bone, 1.15, 0.65);
    }
    // Shoulder blade and arm thrown forward, the splayed hand open on the sand.
    cel(g, shape([11, 5.5], [9, -6.5, 16, -11.5], [24, -9.5, 27, 0.5], [23, 8.5], [15, 10.5]), boneShade, 1.1, 0.62);
    shadow(g, 30, 19.5, 22, 4.5);
    longBone(g, 20, 9.5, 31, 17.8, 2.2, boneShade);
    longBone(g, 32, 17.5, 48, 19.6, 1.85, bone);
    for (const [fx, fy, w] of [[58, 16.5, 0.9], [61.5, 20, 0.95], [59.5, 23.6, 0.9], [54.5, 26.2, 0.85]]) longBone(g, 48, 19.6, fx, fy, w, bone);

    // The giant's horned skull (mirrored from js/skull.js so it faces east out of the ribcage).
    g.save();
    g.translate(61, 4);
    g.rotate(0.08);
    g.scale(-0.78, 0.78);
    const gape = burnt ? 8.5 : 1.5;
    cel(g, shape([-13, 5 + gape * 0.5], [-9, 11 + gape * 0.6, 8, 11 + gape * 0.4], [30, 10, 44, 5], [47, -4], [38, -6], [30, 1, 8, 3 + gape * 0.3], [-2, 4 + gape * 0.4, -13, 5 + gape * 0.5]), boneShade, 2.2, 0.85);
    const jawInside = shape([-10, 6 + gape * 0.4], [-12, -4], [6, -9], [32, -4], [28, 3], [8, 4 + gape * 0.4]);
    if (burnt) {
      ink(g, jawInside, '#a82816', 0.6, '#1a1219');
      for (const [k, color] of [[0.82, '#ee5a1f'], [0.56, '#ff9a2e'], [0.3, '#ffe27a']]) fill(g, ellipse(2, 1.6, 12 * k, (3 + gape * 0.5) * k), color);
      glow(g, 0, 2, 24, '255,140,40', 0.42);
    } else fill(g, jawInside, '#2a1c1a');
    const tooth = (x, y, h, w = 1.9) => cel(g, shape([x - w, y], [x - w * 0.5, y + h], [x + w * 0.6, y + h * 0.9], [x + w, y]), burnt ? '#dfd1b4' : '#f6edd2', 0.6, 0.55);
    for (const [x, h] of [[-9, 4.4], [-4, 3.4], [1, 3.6], [6, 3], [11, 3]]) tooth(x, 5 + gape * 0.42 + (x + 9) * 0.02, -h);
    cel(g, shape([20, -30], [17, -45, 2, -52], [7, -39, 11, -30]), darker(hornCol, 0.1), 1.6, 0.85);
    for (const r of [[[12, -35], [16, -34], [19, -36]], [[10, -41], [14, -40], [16, -42]]]) line(g, r, 0.75, darker(hornCol, 0.42));
    cel(g, shape([-15, -5], [-15, -10, -10, -13], [-6, -20], [-1, -29, 14, -32], [36, -35, 48, -20], [55, -9, 46, 0], [40, 4, 34, -1], [28, 3, 22, -2], [10, 1, -4, -1], [-13, 1, -15, -5]), bone, 3.2, 0.95);
    for (const [x, h] of [[-12, 4.6], [-7, 7], [-2, 4.2], [3, 4], [8, 3.6], [13, 3.2]]) tooth(x, -1.6 + Math.abs(x) * 0.02, h, x === -7 ? 2.2 : 1.8);
    cel(g, shape([34, -29], [38, -45, 53, -53], [49, -46], [51, -42], [47, -36, 43, -27]), hornCol, 1.7, 0.85);
    for (const r of [[[37, -34], [41, -33], [45, -35]], [[40, -40], [44, -39], [48, -41]]]) line(g, r, 0.75, darker(hornCol, 0.42));
    ink(g, shape([1, -19], [8, -24, 18, -21], [21, -15, 15, -10], [6, -8, 1, -19]), '#241a20', 0.75);
    ink(g, shape([-9, -12], [-5, -15], [-3.6, -10], [-7, -8.6]), '#241a20', 0.55);
    line(g, [[-1.6, -16.6], [8, -22.6], [20, -25.4]], 2.5, boneDeep);
    for (const p of [[[33, -32], [30, -25], [34, -21], [31, -15]], [[44, -14], [38, -12], [40, -7]], [[24, -4], [30, -7], [36, -6]]]) line(g, p, 0.75, darker(bone, 0.55));
    if (burnt) {
      glow(g, 10.4, -15.4, 15, '255,130,40', 0.75);
      ink(g, ellipse(10, -15, 4.4, 3.4), '#ff8a1e', 0.45, '#8a2410');
      fill(g, ellipse(9.2, -15, 2.1, 1.6), '#ffe27a');
    } else {
      for (const [x, y, r] of [[27, -28, 4.2], [41, -21, 3.2], [14, -30.6, 3.2]]) {
        fill(g, shape(...Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * 6.283; const d = r * (0.75 + hash(i, r * 9) * 0.45); return [x + Math.cos(a) * d, y + Math.sin(a) * d * 0.5]; })), '#8aa52e');
      }
    }
    g.restore();

    // Sand or ash blown seamlessly against the ribs.
    for (const [pts, shadePts, hi] of [
      [[[-62, 11], [-44, 6, -24, 8], [-10, 10, -2, 13], [-28, 16, -62, 11]], [[-58, 12], [-30, 13, -6, 13], [-28, 16, -58, 12]], [[-50, 9], [-34, 7.8], [-15, 10]]],
      [[[-6, 12], [8, 7.5, 22, 10], [28, 13, 14, 16], [0, 15.5, -6, 12]], [[-2, 13.5], [14, 14, 25, 13.5], [14, 16, -2, 13.5]], [[2, 10.2], [14, 9.8], [22, 11.8]]],
    ]) {
      fill(g, shape(...pts), sandBase);
      fill(g, shape(...shadePts), sandShade);
      line(g, hi, 1.2, sandHi);
    }
    if (!burnt) for (const [ux, uy] of [[-48, 12], [-24, 13.5], [7, 14], [34, 13]]) tuft(g, ux, uy);
  } },
  { ...stands(4, -34, 2), room: [34, 26], paint(g, burnt) { // two towns that never agreed, each with its towers
    g.scale(1.16, 1.16);
    hillTown(g, burnt, '#cf6440', 0, [[-21, -6, 42, 10], [5, -8, 56, 11, true], [27, -5, 33, 9.4]], [[-36, 1, 0.9], [-9, -2, 0.95], [15, -1, 0.9], [38, 0, 0.9], [-24, 9, 1], [0, 10, 1.05], [25, 9, 1]]);
  } },
  { ...stands(4, 34, -2), room: [30, 24], paint(g, burnt) {
    g.scale(1.02, 1.02);
    hillTown(g, burnt, '#4f7db0', 1, [[-30, -5, 28, 10], [-8, -8, 34, 14, true], [14, -7, 50, 8.4], [30, -5, 24, 10]], [[-20, 0, 0.95], [3, -1, 0.9], [24, 1, 1], [-37, 6, 0.9], [-12, 9, 1.1], [12, 10, 0.95], [36, 8, 0.9]]);
  } },
  { ...stands(5, 0, 6), room: [68, 54], paint(g, burnt) { // the mouth: volcanic demon skull of rock (matched to Battle 6's canon mouth() in art/map.js)
    g.scale(1.36, 1.36);
    const stone = burnt ? '#5f5769' : '#8d8a92';
    const [stoneLight, stoneDark, bone] = [lighter(stone, 0.18), darker(stone, 0.36), burnt ? '#cdbfa8' : '#dcd3c0'];
    const [inkLine, basaltCol] = [burnt ? '#1a1219' : '#2b1a14', burnt ? '#504a5e' : '#7b7880'];

    shadow(g, 4, 13, 88, 25);
    // Hexagonal basalt columns & spires flanking the skull.
    basaltCluster(g, -64, 14, 22, 54, basaltCol, inkLine);
    basaltCluster(g, 64, 14, 22, 56, basaltCol, inkLine);
    if (burnt) { spire(g, -84, 12, 26); spire(g, 84, 12, 24); }
    else { rock(g, -82, 13, 9, '#848088', 17); rock(g, 82, 13, 9, '#848088', 16); }

    // Swept ribbed ivory horns and temple rock ear-fins.
    for (const s of [-1, 1]) {
      cel(g, shape([s * 26, -54], [s * 48, -54, s * 68, -74], [s * 82, -90, s * 66, -120], [s * 94, -88, s * 82, -52], [s * 70, -32, s * 42, -28]), bone, 3.4, 1.05, inkLine);
      for (const r of [[[s * 36, -52], [s * 43, -43], [s * 45, -32]], [[s * 49, -57], [s * 56, -48], [s * 59, -37]], [[s * 60, -65], [s * 67, -57], [s * 70, -47]], [[s * 68, -77], [s * 75, -71], [s * 78, -63]], [[s * 71, -90], [s * 77, -86], [s * 79, -80]]]) {
        line(g, r, 1, darker(bone, 0.44));
      }
      cel(g, shape([s * 44, -30], [s * 64, -31, s * 73, -42], [s * 64, -18, s * 47, -12]), stoneDark, 1.8, 0.9, inkLine);
    }

    // Chiseled volcanic demon-skull cranium.
    const headPath = shape(
      [-52, 16], [-56, 2], [-60, -14], [-47, -27], [-53, -44], [-37, -64],
      [-18, -74], [-7, -71], [0, -84], [7, -71], [18, -74], [37, -64],
      [53, -44], [47, -27], [60, -14], [56, 2], [52, 16],
      [34, 24], [22, 22], [0, 24], [-22, 22], [-34, 24],
    );
    cel(g, headPath, stone, 6.2, 1.25, inkLine);
    g.save();
    g.clip(headPath);
    fill(g, shape([0, -84], [7, -71], [18, -74], [37, -64], [53, -44], [47, -27], [60, -14], [56, 2], [52, 16], [36, 22], [40, -6], [28, -22], [12, -38], [2, -52]), stoneDark);
    fill(g, shape([-37, -64], [-18, -74], [-7, -71], [0, -83], [-4, -50], [-24, -45], [-52, -42]), stoneLight);
    fill(g, shape([-60, -14], [-46, -24], [-30, -15], [-38, 12], [-51, 16], [-56, 2]), lighter(stone, 0.12));
    for (const s of [-1, 1]) fill(g, shape([s * 36, -8], [s * 54, -10], [s * 48, 12], [s * 36, 14]), darker(stone, 0.48));
    g.restore();

    line(g, [[-7, -70], [-5, -49], [-10, -41]], 1.3, darker(stone, 0.56));
    line(g, [[7, -70], [5, -49], [10, -41]], 1.3, darker(stone, 0.56));
    for (const p of [[[-27, -62], [-19, -52], [-24, -45], [-15, -40]], [[27, -62], [20, -52], [25, -45], [16, -40]], [[-49, -6], [-41, 2], [-46, 10]], [[49, -6], [42, 2], [47, 10]], [[-2, -62], [3, -53], [-1, -44]]]) {
      line(g, p, 1.9, burnt ? '#8a2410' : darker(stone, 0.6));
      if (burnt) line(g, p, 0.85, '#ff8a1e');
    }

    // Deep-set burning slit eyes aligned with js/life.js's glow at (474 ± 36, 135).
    for (const s of [-1, 1]) {
      ink(g, shape([s * 8, -26], [s * 17, -44, s * 40, -44], [s * 46, -31], [s * 34, -22, s * 10, -22]), '#1a1219', 1.15, '#120b12');
      line(g, [[s * 7, -30], [s * 18, -42], [s * 35, -44], [s * 48, -37]], 3.2, s < 0 ? stoneLight : stone);
      line(g, [[s * 6, -29], [s * 18, -41], [s * 35, -43], [s * 48, -36]], 1.2, inkLine);
      line(g, [[s * 12, -21], [s * 32, -22], [s * 54, -14]], 1.35, inkLine);
      if (burnt) {
        fill(g, shape([s * 11, -28], [s * 21, -40, s * 39, -38], [s * 40, -27.5, s * 11, -28]), '#ff8a1e');
        fill(g, ellipse(s * 24.5, -33, 5.2, 5), '#ffe27a');
        fill(g, ellipse(s * 24.5, -33, 1.8, 4.5), '#8a2410');
      } else fill(g, shape([s * 13, -27], [s * 23, -37.5, s * 38, -36.5], [s * 37, -27, s * 13, -27]), '#29242e');
    }
    for (const s of [-1, 1]) ink(g, shape([s * 1.6, -18], [s * 3.6, -27.5], [s * 8.4, -19], [s * 5.2, -14.5]), '#1a1219', 0.65, inkLine);

    // Roaring furnace maw pouring lava (or cool mountain waterfall grotto when healed).
    const maw = shape([-36, 18], [-42, 0, -29, -13], [-12, -19, 0, -17], [12, -19, 29, -13], [42, 0, 36, 18], [18, 25, 0, 24], [-18, 25, -36, 18]);
    ink(g, maw, burnt ? '#7e1d14' : '#1f1a24', 1.35, inkLine);
    g.save();
    g.clip(maw);
    if (burnt) {
      fill(g, shape([-38, 24], [-34, -2], [-24, -9], [-15, -3], [-6, -15], [4, -6], [14, -14], [24, -4], [36, 2], [38, 24]), '#c5361a');
      fill(g, shape([-28, 26], [-24, 4], [-16, -4], [-8, 2], [0, -10], [8, 1], [17, -5], [25, 6], [28, 26]), '#ee5a1f');
      fill(g, shape([-16, 26], [-13, 8, -7, 0], [0, -4, 7, 1], [14, 9, 16, 26]), '#ff9a2e');
      fill(g, shape([-8, 26], [-6, 12, -2, 5], [2, 6, 7, 13], [8, 26]), '#ffc83e');
      line(g, [[-5, 6], [-7, 14], [-4, 22]], 1.4, '#ffe27a');
      line(g, [[4, 8], [6, 16], [3, 23]], 1.1, '#ee5a1f');
    } else {
      fill(g, shape([-16, 26], [-13, 2, -6, -4], [0, -5, 6, -4], [13, 2, 16, 26]), '#3f9fc0');
      fill(g, shape([-11, 26], [-9, 4, -3, -1], [3, -1, 9, 4], [11, 26]), '#5bbdd2');
      line(g, [[-5, 2], [-6, 20]], 1.8, '#d4f7f9');
      line(g, [[1.5, 0], [2, 19]], 1.4, '#c4eef0');
      line(g, [[6, 5], [7, 20]], 1.1, '#d4f7f9');
      for (const [fx, fy, fr] of [[-12, 21, 5], [-5, 23, 6], [3, 22.5, 5.8], [11, 21, 4.8]]) fill(g, ellipse(fx, fy, fr, fr * 0.55), '#eefcfb');
    }
    g.restore();

    // Curved fangs & lower jaw tusks.
    const fang = (x, y, w, h, lean = 0) => cel(g, shape([x - w, y], [x - w * 0.35 + lean * 0.45, y + h * 0.62, x + lean, y + h], [x + w * 0.75 + lean * 0.25, y + h * 0.52, x + w, y]), burnt ? '#efe3cb' : '#dfd7c6', 1.2, 0.72, inkLine);
    for (const [x, y, w, h, lean] of [[-25, -11, 5.5, 22, 2.6], [-12, -14.5, 4.2, 13.5, 0.8], [0, -15.5, 4.4, 16, 0], [12, -14.5, 4.2, 13.5, -0.8], [25, -11, 5.5, 22, -2.6], [-26, 22, 5.3, -18.5, 3], [26, 22, 5.3, -18.5, -3], [-16, 23, 3.4, -10.5, 1.2], [16, 23, 3.4, -10.5, -1.2]]) {
      fang(x, y, w, h, lean);
    }

    // Flanking boulders and the broken iron chain posts that once held the Mouth shut.
    const iron = burnt ? '#7b7786' : '#8e8a94';
    for (const s of [-1, 1]) {
      rock(g, s * 42, 23, 6.5, basaltCol, 9);
      const [px, py] = [s * 58, 20];
      drum(g, px, py + 2, 6, 3, basaltCol);
      drum(g, px, py, 3.4, 13, iron, { top: 2.8 });
      for (let i = 0; i < 3; i++) cel(g, rect(px - s * (5 + i * 5.2) - 3.2, py - 5 + i * 3.8 - 1.7, 6.4, 3.4, 1.6), iron, 0.5, 0.55, inkLine);
    }

    if (burnt) glow(g, 0, 8, 68, '255,130,35', 0.38);
    else { // organic moss cushions & draping teardrop ivy once hell is gone
      const mossCloud = (lobes) => {
        for (const [x, y, rx, ry] of lobes) ink(g, ellipse(x, y, rx, ry), '#3f7412', 0.85, '#24460c');
        g.fillStyle = '#6ba81e';
        for (const [x, y, rx, ry] of lobes) g.fill(ellipse(x - 0.8, y - 0.8, rx * 0.86, ry * 0.82));
        g.fillStyle = '#a4cf42';
        for (const [x, y, rx, ry] of lobes) g.fill(ellipse(x - rx * 0.22, y - ry * 0.25, rx * 0.44, ry * 0.36));
      };
      mossCloud([[-30, -62, 9, 5.5], [-21, -68, 10, 6], [-12, -65, 7, 4.5]]);
      mossCloud([[15, -67, 8.5, 5], [25, -64, 9.5, 5.5], [34, -57, 7, 4.5]]);
      mossCloud([[-48, -42, 7.5, 4.5], [-39, -45, 6.5, 4]]);
      for (const [vx, vy, len, dir] of [[-48, -38, 28, -1], [-40, -42, 18, 1], [47, -38, 26, 1], [39, -43, 18, -1]]) {
        line(g, [[vx, vy], [vx + dir * 2.5, vy + len * 0.48], [vx - dir * 1.2, vy + len]], 1.3, '#24460c');
        for (let t = 0.16; t <= 0.94; t += 0.22) {
          const [lx, ly, sd] = [vx + Math.sin(t * 3.1) * dir * 2.2, vy + len * t, Math.round(t * 10) % 2 ? 1 : -1];
          ink(g, shape([lx, ly], [lx + sd * 3.8, ly - 1.8, lx + sd * 5, ly + 1.5], [lx + sd * 2.4, ly + 3.2, lx, ly + 1.4]), sd > 0 ? '#6aa81c' : '#8ac034', 0.45, '#24460c');
        }
      }
      for (const [x, y] of [[-22, -69], [24, -65], [-54, -2], [54, -2]]) bush(g, x, y);
    }
  } },
  { ...stands(6), room: [34, 39], paint: (g, burnt) => crater(g, 0, 0, 54, 56, burnt) }, // the fire mountain, for battles still to come
];
