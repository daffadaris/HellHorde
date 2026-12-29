// What moves on the world view, on a canvas of its own above the picture: the sea, what swims and sails on it, clouds, and the fire that still burns in the Homeland.
import { ROOM, boat } from './boats.js';
import { MOUTH, FIRE, flock, smoke } from './life.js';
import { ellipse, glow, hash, ink, shape } from './paint.js';
import { LAND } from './realm.js';
import { beam } from './seasights.js';
import { zaratan } from './zaratan.js';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const BLOW = 17; // seconds from one whale to the next
const CLOUDS = [[0, 60, 1.1, 5], [170, 236, 0.8, 7], [420, 330, 1.25, 4.4], [640, 150, 0.9, 6.4], [860, 452, 1.15, 5.2], [1040, 270, 0.75, 7.6], [300, 500, 0.85, 6]]; // [x, y, size, speed]
const PUFFS = [[[-26, 4, 13, 8], [-10, -4, 15, 13], [9, -7, 17, 15], [26, 2, 14, 10], [0, 6, 30, 7]], [[-22, 3, 14, 9], [-3, -5, 18, 14], [18, 1, 16, 11], [0, 6, 28, 7]], [[-30, 5, 12, 7], [-15, -2, 14, 11], [2, -8, 15, 14], [17, -3, 13, 11], [32, 5, 12, 7], [0, 7, 34, 6]]];

function whale(g, t) { // up for a breath, then down again, tail last; `t` runs from 0 to 1
  const up = Math.min(1, t * 5, Math.max(0, (0.72 - t) * 6));
  g.save();
  g.beginPath(); g.rect(-60, -60, 120, 61); g.clip();
  if (up > 0) {
    const y = (1 - up) * 13;
    ink(g, shape([-17, 4 + y], [-15, -10 + y, 3, -10 + y], [17, -9 + y, 19, 4 + y]), '#3d6f94', 1);
    ink(g, shape([-13, -1 + y], [-9, -8 + y, 2, -8.4 + y], [-6, -5 + y, -13, -1 + y]), '#6f9fc0', 0);
  }
  const tail = Math.min(1, Math.max(0, (t - 0.7) * 8), Math.max(0, (1 - t) * 9));
  if (tail > 0) { const y = (1 - tail) * 16; ink(g, shape([-1.6, 4 + y], [-1, -5 + y], [-6, -8 + y, -11, -14 + y], [-4, -15 + y, 0, -10 + y], [4, -15 + y, 11, -14 + y], [6, -8 + y, 1, -5 + y], [1.6, 4 + y]), '#3d6f94', 1); }
  g.restore();
  const spray = (t - 0.2) / 0.34;
  if (spray > 0 && spray < 1) for (const [side, r] of [[-1, 1], [1, 1], [-0.45, 0.8], [0.45, 0.8]]) for (let i = 0; i < 5; i++) { const a = Math.min(1, spray * 2.4) * (i / 4); g.globalAlpha = Math.min(1, (1 - spray) * 2.5); ink(g, ellipse(9 + side * a * 9, -9 - Math.sin(a * 2.2) * 15 * r, 1.9 - a * 0.7), '#eafcfd', 0.5, '#5f9fb8'); }
  g.globalAlpha = Math.min(1, t * 6, (1 - t) * 5);
  for (const w of [21, 15]) { g.lineWidth = 0.9; g.strokeStyle = '#c4eef0'; g.stroke(ellipse(0, 2, w + Math.sin(t * 20) * 1.4, w * 0.2)); }
  g.globalAlpha = 1;
}

export function worldLife(canvas) {
  const g = canvas.getContext('2d');
  let scene = null;
  let frame = 0;
  let [began, last] = [0, 0];

  /** `size`: { k, ox, oy }, in canvas pixels per unit and units. `boats`: [x, y, flip, kind, size]. `reefs`: from seasights.js. `beast` and `light`: [x, y, size] of the Zaratan and the lighthouse. `waves`, `deeps`: places on open water. `sky`: { ox, oy } while the whole world shows, for what comes in from the edges of the sea. `grown` is how much larger the sights of the Homeland are than on its map, `home` turns a point of the big map into one here, `next` is the battle that waits, `won(spot)` tells what is free. */
  function set({ size, sky, reefs, beast, light, boats, waves, deeps, home, grown, next, won }) { // all pictures are made at this size, and again when the eye rests somewhere nearer
    const sprite = (w, h, x, y, draw) => { const c = Object.assign(document.createElement('canvas'), { width: Math.ceil(w * size.k), height: Math.ceil(h * size.k) }); const q = c.getContext('2d'); q.setTransform(size.k, 0, 0, size.k, x * size.k, y * size.k); draw(q); return c; };
    scene = { size, sky, made: size.k, reefs, light, waves, deeps, next,
      boats: boats.map(([x, y, flip, kind, s]) => ({ x, y, s, picture: sprite(ROOM[2] * s, ROOM[3] * s, ROOM[0] * s, ROOM[1] * s, (q) => { q.scale(s, s); boat(q, 0, 0, flip, kind); }) })),
      beast: { at: beast, draw: zaratan(size.k * beast[2]) },
      clouds: CLOUDS.map(([, , s], i) => { // each at its own size with its shadow, so that no picture is ever stretched
        const [q, paint] = [s * 1.1, (g, color, dx, dy, w, h) => { g.fillStyle = color; for (const [x, y, u, v] of PUFFS[i % PUFFS.length]) g.fill(ellipse(x + dx, y + dy, u * w, v * h)); }];
        const [white, dark] = [sprite(124 * q, 90 * q, 50 * q, 28 * q, (g) => { g.scale(q, q); paint(g, '#cfe3ec', 0, 0, 1, 1); paint(g, '#ffffff', -1, -2, 0.92, 0.8); }), sprite(124 * q, 90 * q, 50 * q, 28 * q, (g) => { g.scale(q, q); paint(g, '#16264a', 13, 36, 1, 1); })];
        const c = Object.assign(document.createElement('canvas'), { width: white.width, height: white.height });
        const g = c.getContext('2d');
        g.globalAlpha = 0.17; g.drawImage(dark, 0, 0); g.globalAlpha = 0.8; g.drawImage(white, 0, 0);
        return { picture: c, x: 50 * q, y: 28 * q };
      }),
      lights: [['150,255,205', 0], ['150,205,255', 5]].map(([color, o]) => { // a curtain of light in the sky, made once; it drifts
        const c = Object.assign(document.createElement('canvas'), { width: 560, height: 48 });
        const q = c.getContext('2d');
        for (let x = 0; x < 560; x += 2) {
          const strong = Math.sin((x / 560) * Math.PI) * Math.max(0, 0.55 + 0.45 * Math.sin(x * 0.03 + o));
          const [low, high] = [36 + Math.sin(x * 0.022 + o) * 9, 26 * (0.65 + 0.35 * Math.sin(x * 0.13 + o) * Math.sin(x * 0.31))];
          const f = q.createLinearGradient(0, low - high, 0, low + 3);
          f.addColorStop(0, `rgba(${color},0)`); f.addColorStop(0.85, `rgba(${color},${0.75 * strong})`); f.addColorStop(1, `rgba(${color},0)`);
          q.fillStyle = f; q.fillRect(x, low - high, 2, high + 3);
        }
        return c;
      }),
      fires: [[MOUTH, 0], [FIRE, 1]].filter(([m]) => !won(m.spot)).map(([m, smokes]) => ({ at: home([m.x, m.y - (smokes ? 56 : 6) * m.size * grown]), smokes })) };
  }

  function draw(t) {
    const { size: { k, ox, oy }, sky, made, reefs, light, beast, lights, boats, clouds, waves, deeps, fires, next } = scene;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.setTransform(k, 0, 0, k, ox * k, oy * k);
    const put = (x, y, size, paint) => { g.save(); g.translate(x, y); g.scale(size, size); g.lineWidth = 0.01; paint(); g.restore(); };

    const seen = (x, y, r) => x > -ox - r && y > -oy - r && x < canvas.width / k - ox + r && y < canvas.height / k - oy + r;

    // Waves roll a little way, each in its own time, and fade. Those that are about as bright are drawn at once.
    const sets = Array.from({ length: 8 }, () => new Path2D());
    waves.forEach(([x, y], i) => {
      if (!seen(x, y, 10)) return;
      const u = (t / 5 + i * 0.618) % 1;
      const swell = Math.sin(u * Math.PI);
      const [s, lift, path] = [x + (u - 0.5) * 9, 1.3 + swell * 0.7, sets[Math.min(3, Math.floor(swell * 4)) * 2 + (i % 3 ? 0 : 1)]];
      path.moveTo(s - 4.6, y); path.lineTo(s - 2.3, y - lift); path.lineTo(s, y); path.lineTo(s + 2.3, y - lift); path.lineTo(s + 4.6, y);
    });
    g.lineWidth = 0.9;
    g.lineJoin = g.lineCap = 'round';
    sets.forEach((path, i) => { g.globalAlpha = 0.12 + (i >> 1) * 0.28; g.strokeStyle = i % 2 ? '#e4fbfb' : '#a4e0e6'; g.stroke(path); });
    g.lineCap = 'butt';
    g.globalAlpha = 1;

    for (const r of reefs) if (r.spine.some(([x, y]) => seen(x, y, 24))) r.live(g, t);
    beam(g, light[0], light[1], t, light[2]);
    if (seen(beast.at[0], beast.at[1], 40)) put(...beast.at, () => beast.draw(g, 0, 0, t));
    if (deeps.length) {
      const n = Math.floor((t + BLOW - 4) / BLOW);
      const u = ((t + BLOW - 4) % BLOW) / 5.5;
      if (n > 0 && u < 1) put(...deeps[n % deeps.length], 0.9, () => whale(g, u));
    }
    boats.forEach(({ x, y, s, picture }, i) => {
      if (!seen(x, y, 45)) return;
      g.save();
      g.translate(x + Math.sin(t * 0.14 + i * 2) * 11 * s, y + Math.sin(t * 1.5 + i) * 0.7);
      g.rotate(Math.sin(t * 1.2 + i * 1.7) * 0.06);
      g.drawImage(picture, -ROOM[0] * s, -ROOM[1] * s, ROOM[2] * s, ROOM[3] * s);
      g.restore();
    });

    for (const { at: [x, y], smokes } of fires) {
      if (!seen(x, y, 50)) continue;
      const breath = 0.5 + 0.5 * Math.sin(t * 1.4 + smokes);
      glow(g, x, y, smokes ? 12 : 18, '255,120,30', 0.2 + breath * 0.25);
      if (smokes) smoke(g, x, y - 1, t, 8, 36);
    }
    if (next) for (const o of [0, 0.5]) { // the battle that waits calls
      const u = (t * 0.55 + o) % 1;
      g.globalAlpha = (1 - u) * 0.9;
      g.lineWidth = 1.8; g.strokeStyle = '#ffd35a';
      g.stroke(ellipse(...next, 10 + u * 15, 5 + u * 7.5)); // flat on the ground, at the foot of its flag
    }
    g.globalAlpha = 1;

    // The Pole: curtains of light in the sky, and snow.
    const top = -sky.oy;
    const polar = -oy < top + 140;
    if (polar) lights.forEach((picture, i) => { g.globalAlpha = 0.6 + 0.35 * Math.sin(t * 0.5 + i * 2); g.drawImage(picture, (i ? 380 : 60) + Math.sin(t * 0.07 + i * 2) * 70, top - 6 + i * 8, 560, 48); });
    g.globalAlpha = 1;
    const snow = [new Path2D(), new Path2D()];
    if (polar) for (let i = 0; i < 60; i++) {
      const u = (t * (0.05 + hash(i, 3) * 0.05) + hash(i, 9)) % 1;
      const [x, y, r] = [-160 - sky.ox + hash(9, i) * (LAND.w + 320 + sky.ox * 2) + Math.sin(t * 0.7 + i) * 6 + u * 14, top + u * 118, 0.9 + hash(i, 1) * 0.7];
      snow[u > 0.72 ? 1 : 0].moveTo(x + r, y); snow[u > 0.72 ? 1 : 0].arc(x, y, r, 0, 7);
    }
    g.fillStyle = '#fff';
    snow.forEach((path, i) => { g.globalAlpha = i ? 0.4 : 0.85; g.fill(path); });
    g.globalAlpha = 1;

    // Clouds from the west, their shadows below them.
    const beside = Math.max(260, sky.ox + 60); // they come and go out of sight, on a wide screen too
    const wide = LAND.w + beside * 2;
    g.setTransform(1, 0, 0, 1, 0, 0);
    clouds.forEach(({ picture, x, y }, i) => {
      const [u, v, , speed] = CLOUDS[i];
      const at = Math.round((((u + t * speed) % wide) - beside - x + ox) * k);
      const [w, h] = [picture.width, picture.height].map((n) => (n * k) / made);
      if (at < canvas.width && at + w > 0) g.drawImage(picture, at, Math.round((v - y + oy) * k), w, h);
    });
    g.setTransform(k, 0, 0, k, ox * k, oy * k);
    const way = ((t + 3) % 24) / 20; // gulls cross now and then
    if (way < 1) put(-60 - sky.ox + way * (LAND.w + 160 + sky.ox * 2), 380 - way * 170 + Math.sin(way * 7) * 16, 0.75, () => { g.scale(-1, 1); flock(g, 0, 0, t); });
  }

  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (now - last < 30) return;
    last = now;
    began ||= now;
    draw((now - began) / 1000);
  }
  return {
    set,
    /** Moves the eye at once, together with the picture below. */
    look(size) { if (!scene) return; scene.size = size; draw(calm() || !began ? 5 : (performance.now() - began) / 1000); },
    start() { if (calm()) draw(5); else if (!frame) { last = 0; frame = requestAnimationFrame(tick); } },
    stop() { cancelAnimationFrame(frame); frame = 0; },
  };
}
