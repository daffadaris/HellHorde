// What moves on the big map, on a canvas of its own above the picture: the horde before the next battle, fire and smoke where hell reigns, mills, boats and birds where it is gone.
import { castOf } from './data.js';
import { FRAMES, paintCreatures } from './creatures.js';
import { ellipse, glow, hash, ink, line, shape } from './paint.js';
import { boat, sails } from './props.js';
import { BOATS, MILLS, SMALLER, isLocked, seats } from './land.js';
import { LANDMARKS } from './landmarks.js';
import { R, around, corner, middle } from './tiles.js';
import { FAR, SPOTS, dry, farTiles, inside, isLand, land, near, outlines, rivers, road, shares, spotAt, way } from './realm.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const HEALING = 1.9; // seconds until the last tile of a country begins to turn green
const FLIP = 0.32; // seconds a tile takes to turn over
const SIZE = 1.05; // creatures are drawn this much larger than in a battle
const TALLEST = 4.8; // body radius of the greatest, or a Hell King would hide the flag
const [MOUTH, FIRE] = LANDMARKS.slice(-2);
const SPEED = 9; // units a second along the road

const smoke = (g, x, y, t, wide, high) => {
  for (let i = 0; i < 9; i++) {
    const age = (t / 9 + i / 9) % 1;
    const [px, py, r] = [x + Math.sin(age * 4 + i) * wide * 0.3 + age * wide, y - age * high, wide * (0.16 + age * 0.4)];
    g.globalAlpha = Math.min(1, age * 8, (1 - age) * 2.2) * 0.85;
    ink(g, ellipse(px, py, r, r * 0.84), '#4a3e49', 0.7, '#241a22');
    g.fillStyle = '#6a5b68';
    g.fill(ellipse(px - r * 0.22, py - r * 0.26, r * 0.64, r * 0.46));
  }
  g.globalAlpha = 1;
};

/** `size()` gives the canvas its size and place: { k, ox, oy }, in canvas pixels per unit and units. */
export function life(canvas, size) {
  const g = canvas.getContext('2d');
  let scene = null;
  let healing = null;
  let frame = 0;
  let [began, last] = [0, 0];

  // Where hell's army waits for battle `next`, and the road it comes down.
  function muster(battles, next, alive) {
    const { spot, id } = battles[next];
    const flag = spotAt(spot);
    const cast = castOf(id).filter((type) => type !== 'risen');
    const kind = (i) => (hash(i, id) < 0.76 ? 'imp' : cast[Math.floor(hash(id, i * 3) * cast.length)]);
    const camp = [];
    for (let i = 0; i < 400 && camp.length < 30; i++) {
      const [a, r] = [hash(i, 51) * Math.PI * 2, 0.35 + hash(51, i) * 0.65];
      const [x, y] = [flag.x + Math.cos(a) * 112 * r, flag.y + 6 + Math.sin(a) * 58 * r];
      const underFlag = Math.abs(x - flag.x) < 64 && y > flag.y - 46 && y < flag.y + 38;
      if (underFlag || alive(x, y) || !dry(x, y, 8) || near(way, x, y) < 10 || rivers.some((v) => near(v, x, y) < 6) || camp.some((c) => Math.hypot(c.x - x, (c.y - y) * 1.6) < 11)) continue;
      if (LANDMARKS.some((m) => ((x - m.x) / m.room[0]) ** 2 + ((y - m.y) / m.room[1]) ** 2 < 0.85)) continue;
      camp.push({ x, y, type: camp.length ? kind(i) : cast.at(-1), beat: hash(i, 9) });
    }
    const goal = LANDMARKS.find((m) => m.spot === spot) ?? flag;
    for (const c of camp) c.left = goal.x < c.x;
    const path = road(spot, Math.min(SPOTS, spot + 4)).slice(6).reverse(); // it ends short of the flag
    const steps = [0];
    for (let i = 1; i < path.length; i++) steps.push(steps[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
    const column = Array.from({ length: Math.floor(steps.at(-1) / 8) }, (_, i) => ({ start: i * 8, side: (hash(i, 7) - 0.5) * 9, type: kind(i + 400), beat: hash(i, 8) }));
    return { camp, path, steps, column };
  }

  /** Shows the land as `battles` ({ spot, id, won, open }) stand; `alive` tells what hell has left. */
  function set(battles, alive) {
    const { k } = size();
    const next = battles.findIndex((b) => b.open && !b.won);
    const army = next < 0 ? null : muster(battles, next, alive);
    const types = army && [...new Set([...army.camp, ...army.column].map((c) => c.type))];
    const boats = BOATS.map(([x, y, flip, sail]) => { // drawn once each
      const c = Object.assign(document.createElement('canvas'), { width: Math.ceil(36 * k), height: Math.ceil(34 * k) });
      const q = c.getContext('2d');
      q.setTransform(k, 0, 0, k, 18 * k, 26 * k);
      boat(q, 0, 0, flip, sail);
      return { x, y, picture: c };
    });
    // Runs of river, each all lava or all water.
    const locked = isLocked(battles);
    const flows = rivers.flatMap((r) => r.reduce((runs, [x, y, w]) => {
      if (w < 3.4 || !inside(land, x, y) || (locked && inside(outlines[FAR], x, y))) return runs;
      const live = alive(x, y);
      if (runs.at(-1)?.live !== live) runs.push({ live, pts: [] });
      runs.at(-1).pts.push([x, y]);
      return runs;
    }, []));
    scene = { battles, army, sheets: army && paintCreatures(k * SIZE, types), boats, flows, mills: MILLS.filter(([x, y]) => alive(x, y)), birds: battles[0].won,
      fires: LANDMARKS.filter((m) => m.spot >= MOUTH.spot && !(locked && m === FIRE) && !battles.find((b) => b.spot === m.spot)?.won) };
  }

  function creature({ type, beat }, x, y, left, step, k) {
    const { sheet, cell, foot } = scene.sheets[type];
    const [w, reach] = [cell / k, cell / k / 2];
    const shrink = Math.min(1, (TALLEST * 8.2) / w);
    const i = FRAMES.walk + (Math.floor(step + beat * 4) % 4);
    g.drawImage(sheet, i * cell, left ? cell : 0, cell, cell, x - reach * shrink, y - (foot / k) * shrink, w * shrink, w * shrink);
  }

  function draw(t) {
    const { k, ox, oy } = size();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.setTransform(k, 0, 0, k, ox * k, oy * k);
    const { army, boats, flows, mills, birds, fires } = scene;
    for (const { live, pts } of flows) { // streaks that drift down the rivers
      for (const [dash, side, color] of [[[7, 17], -1.4, live ? '#e4fbfb' : '#ffe27a'], [[4, 21], 1.5, live ? '#c4eef0' : '#ffb347']]) {
        g.save();
        g.translate(side, 0);
        g.setLineDash(dash);
        g.lineDashOffset = -t * (live ? 16 : 7) - side * 5;
        line(g, pts, 1, color);
        g.restore();
      }
    }
    if (fires.includes(MOUTH)) { // the Mouth breathes
      const breath = 0.5 + 0.5 * Math.sin(t * 1.3);
      const m = MOUTH.size;
      glow(g, MOUTH.x, MOUTH.y + 8 * m, 88 * m, '255,130,30', 0.25 + breath * 0.35);
      for (const s of [-1, 1]) glow(g, MOUTH.x + s * 34 * m, MOUTH.y - 45 * m, 34 * m, '255,170,40', 0.3 + breath * 0.45);
    }
    if (fires.includes(FIRE)) { glow(g, FIRE.x, FIRE.y - 56 * FIRE.size, 46 * FIRE.size, '255,120,30', 0.4 + 0.2 * Math.sin(t * 2.1)); smoke(g, FIRE.x, FIRE.y - 58 * FIRE.size, t, 22 * FIRE.size, 88 * FIRE.size); }
    boats.forEach(({ x, y, picture }, i) => {
      g.save();
      g.translate(x + Math.sin(t * 0.12 + i * 2) * 13, y + Math.sin(t * 1.4 + i) * 0.9);
      g.rotate(Math.sin(t * 1.1 + i * 1.7) * 0.05);
      g.drawImage(picture, -18, -26, 36, 34);
      g.restore();
    });
    for (const [x, y, turn] of mills) { g.save(); g.translate(x, y); g.scale(SMALLER, SMALLER); g.translate(-x, -y); sails(g, x, y, turn + t * 0.7); g.restore(); }
    if (army) {
      const { camp, path, steps, column } = army;
      const long = steps.at(-1);
      const all = camp.map((c) => ({ ...c, step: t * 2.2, a: 1 }));
      for (const c of column) {
        const d = (c.start + t * SPEED) % long;
        const i = Math.max(1, steps.findIndex((s) => s > d));
        const u = (d - steps[i - 1]) / (steps[i] - steps[i - 1]);
        const [p, q] = [path[i - 1], path[i]];
        all.push({ ...c, x: p[0] + (q[0] - p[0]) * u, y: p[1] + (q[1] - p[1]) * u + 2 + c.side * 0.6, left: q[0] < p[0], step: t * 7, a: Math.min(1, 0.35 + (d / long) * 1.1, d / 12, (long - d) / 8) }); // out of the dark, and into the crowd
      }
      all.sort((a, b) => a.y - b.y);
      for (const c of all) { g.globalAlpha = Math.max(0, c.a); creature(c, c.x, c.y, c.left, c.step, k); }
      g.globalAlpha = 1;
    }
    if (birds) { // a flock now and then
      const way = ((t + 4) % 26) / 14;
      if (way < 1) for (let i = 0; i < 6; i++) {
        const [x, y] = [1130 - way * 700 + Math.abs(i - 2) * 11, 232 + Math.sin(way * 5) * 24 + (i - 2) * 8];
        const flap = Math.sin(t * 9 + i) * 2.6;
        const wings = [[x - 5, y - flap], [x - 1.6, y - 1.4], [x, y], [x + 1.6, y - 1.4], [x + 5, y - flap]];
        line(g, wings, 2.6); line(g, wings, 1.3, '#fffaf0');
      }
    }
  }

  // Life spreads tile by tile from the battle just won; then the smoke lifts from the country of the next one. `before` is the picture from before the win.
  function heal(passed) {
    healing.t += Math.min(passed, 0.05); // the first picture of the new land may take a second to appear: wait for it
    const { t, before, turns, done } = healing;
    const { k, ox, oy } = size();
    const hex = (tile, wide) => shape(...[0, 1, 2, 3, 4, 5].map((n) => { const [x, y] = corner(tile, n, 1.03); return [middle(tile)[0] + (x - middle(tile)[0]) * wide, y]; }));
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'copy';
    g.drawImage(before, 0, 0);
    g.globalCompositeOperation = 'destination-out';
    g.setTransform(k, 0, 0, k, ox * k, oy * k);
    g.beginPath();
    for (const { tile, at } of turns) if (t > at + FLIP) g.fill(hex(tile, 1));
    g.globalCompositeOperation = 'source-over';
    for (const { tile, at, flips } of turns) { // each turns over like a card: burnt side, then green
      const u = (t - at) / FLIP;
      if (!flips || u <= 0 || u > 1) continue;
      ink(g, hex(tile, 1), '#2b1a14', 0);
      ink(g, hex(tile, Math.abs(1 - 2 * u)), u < 0.5 ? '#ee7a2f' : '#c9dc5a', 0.8, u < 0.5 ? '#ffc83e' : '#f4f7b0');
    }
    if (t < turns.at(-1).at + FLIP) return;
    healing = null;
    began = 0;
    done();
  }

  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (now - last < 30) return; // about 30 pictures a second are enough here
    const passed = (now - last) / 1000;
    last = now;
    if (healing) { heal(passed); return; }
    began ||= now;
    draw((now - began) / 1000);
  }
  const stop = () => { cancelAnimationFrame(frame); frame = 0; };
  return {
    set, stop,
    start() {
      if (calm.matches) { stop(); draw(3); } else if (!frame) { last = 0; frame = requestAnimationFrame(tick); }
    },
    /** Plays the healing of the `n`th battle over the new picture, then calls `done`. */
    heal(before, n, done) {
      if (calm.matches) { done(); return; }
      const at = seats(scene.battles);
      const lands = shares(at);
      const order = (i, from, since, long, flips) => { // from the flag outwards
        const away = (lands[i]?.tiles ?? []).map((tile) => { const [x, y] = middle(tile); return { tile, flips, d: Math.hypot(x - from.x, y - from.y) + hash(tile, 71) * R * 1.6 }; });
        const most = Math.max(...away.map((a) => a.d), 1);
        return away.map((a) => ({ ...a, at: since + (a.d / most) * long }));
      };
      const own = new Set(lands[n].tiles);
      const wet = lands[n].tiles.flatMap((t) => around(t).flatMap((q) => (q < 0 ? [] : [q, ...around(q)]))).filter((t) => t >= 0 && !isLand(t) && !own.has(t) && own.add(t)); // the water beside it, with what stands there and the bridges
      lands[-1] = { tiles: wet };
      if (scene.battles[n].spot === MOUTH.spot) lands[n + 1] = { tiles: farTiles }; // the black lifts
      const turns = [...order(-1, spotAt(scene.battles[n].spot), 0, HEALING, false), ...order(n, spotAt(scene.battles[n].spot), 0, HEALING, true), ...order(n + 1, spotAt(scene.battles[n].spot), HEALING + 0.2, 0.5, false)].sort((p, q) => p.at - q.at);
      healing = { before, turns, done, t: 0 };
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = 'copy';
      g.drawImage(before, 0, 0); // at once, or the new land would show for a moment
      g.globalCompositeOperation = 'source-over';
    },
  };
}
