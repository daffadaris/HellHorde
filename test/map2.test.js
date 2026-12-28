// The second map: the town in the middle, the wall and the rift closed around it. The rules themselves are tested on the first map.
import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.HELL_MAP = '2'; // read once, when js/data.js loads
const { BRIDGES, CORE, ENEMIES, HOUSES, MAP, OUTPOSTS, PITS, PORTALS, ROCKS, SECTIONS, SLOTS, highGround, onBridge, outside, overRift, slotsOf } = await import('../js/data.js');
const { STEP, build, chooseBridge, createGame, maxHp, previewRoute, startWave, step } = await import('../js/sim.js');
const { playAll } = await import('./bots.js');

const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const run = (game, seconds, each = () => {}) => { for (let t = 0; t < seconds / STEP && game.phase === 'fight'; t++) { step(game); each(game); } };
function fight(spots, setup = () => {}) {
  const game = createGame(1);
  game.gold = 5000;
  setup(game);
  startWave(game);
  game.queue = [];
  game.enemies = spots.map(([type, x, y, hp = 1e9]) => ({ type, def: { takes: {}, ...ENEMIES[type] }, hp, maxHp: hp, x, y, px: x, py: y, bridge: 0, over: false, cooldown: 0, rhythm: 0, slow: 0, slowLeft: 0, frozen: 0, stun: 0, shove: 0, burn: 0, burnLeft: 0, brittle: 1, brittleLeft: 0, hurt: 0, aim: 0 }));
  return game;
}

test('the plan is sound: spots are free, outposts out of reach, the town inside the wall and the wall inside the rift', () => {
  assert.equal(MAP.id, 2);
  for (const { place, x, y, annex } of SLOTS) {
    for (const [rx, ry, w, h] of [...ROCKS, ...PITS]) assert.ok(((x - rx) / w) ** 2 + ((y - ry) / h) ** 2 > 1, `${place} ${x},${y} is on a boulder or over a pit`);
    if (place === 'plot' && !annex) for (const [hx, hy, w, h] of HOUSES) assert.ok(Math.hypot(x - hx, y - hy) > 8 + Math.min(w, h) / 2, `plot ${x},${y} is under a house`);
    if (place === 'plot') assert.ok(outside(x, y) < -10, `plot ${x},${y} is not in the town`);
    if (place === 'claim') assert.ok(outside(x, y) > 20 && overRift(x, y), `camp ${x},${y} is not between the wall and the rift`);
  }
  for (const o of OUTPOSTS) assert.ok(highGround(o.x, o.y) > 8, `${o.x},${o.y} is not on high ground`);
  for (const [x, y] of HOUSES) assert.ok(outside(x, y) < 0);
  for (const s of SECTIONS) assert.ok(overRift(s.x, s.y));
  for (const p of PORTALS) assert.ok(!overRift(p.x, p.y));
});

test('every gate has a way over every bridge, and together they come over all of them', () => {
  const quiet = createGame(1);
  for (const gate of PORTALS) {
    BRIDGES.forEach((bridge, b) => {
      const route = previewRoute(quiet, 'imp', gate, b);
      assert.ok(route.some((p) => gap(p, bridge) < 6) && Math.abs(outside(route.at(-1).x, route.at(-1).y)) < 30, `no way from ${gate.x},${gate.y} over bridge ${b}`);
    });
  }
  assert.equal(new Set(PORTALS.map((p) => chooseBridge(quiet, 'imp', p))).size, BRIDGES.length);
});

test('nobody counts as across before crossing a bridge, and the horde reaches the wall on every side', () => {
  const crossed = new Set();
  const sides = new Set();
  for (const seed of [2, 3]) { // the few devils of one first wave don't always take every gate
    const game = createGame(seed);
    for (const w of game.walls) w.hp = 1e5;
    startWave(game);
    run(game, 40, (g) => {
      for (const e of g.enemies) {
        e.hp = 1e9; // the guards would pick them off one by one
        if (BRIDGES.some((b) => onBridge(e, b))) crossed.add(e);
        assert.ok(!e.over || crossed.has(e), `across at ${Math.round(e.x)},${Math.round(e.y)} without a bridge`);
        if (e.striking) sides.add(Math.round(Math.atan2(e.y - CORE.y, (e.x - CORE.x) * 0.77) / (Math.PI / 2)) & 3);
      }
    });
  }
  assert.equal(sides.size, 4);
});

test('a guard finishes off a straggler at any section, whichever way it faces', () => {
  SECTIONS.forEach(({ a, b, x, y }, i) => {
    const len = gap(a, b);
    const game = fight([['imp', x - ((b.y - a.y) / len) * 14, y + ((b.x - a.x) / len) * 14, 10]]);
    assert.ok(outside(game.enemies[0].x, game.enemies[0].y) > 10, `section ${i} faces the town`);
    run(game, 6);
    assert.equal(game.walls[i].hp > 0 && game.kills, 1, `section ${i}`);
  });
});

test('hounds turn on the camp of their own side only', () => {
  const camps = slotsOf('claim');
  for (const camp of camps) for (const from of camps) {
    const { x, y } = SLOTS[from];
    const away = gap(SLOTS[from], CORE) / 26; // start between the camp and the wall
    const game = fight([['hound', x - (x - CORE.x) / away, y - (y - CORE.y) / away]], (g) => build(g, camp, 'camp'));
    run(game, 8);
    assert.equal(game.built[camp].hp < maxHp(game.built[camp]), camp === from, `hounds at ${from}, camp at ${camp}`);
  }
});

test('soldiers take their first post outside the wall, whichever tower spot their Barracks stands on', () => {
  const game = createGame(1);
  game.gold = 1e5;
  for (const slot of slotsOf('tower')) {
    build(game, slot, 'barracks');
    const { x, y } = game.built[slot].post;
    assert.ok(outside(x, y) > 4, `the post of ${slot} at ${x},${y} is not outside the wall`);
  }
});

test('the dragon breathes along a line, at flyers too, and leaves the ground burning', () => {
  const [slot] = slotsOf('nest');
  const { x, y } = SLOTS[slot];
  const game = fight([['imp', x + 40, y], ['winged', x + 80, y + 4], ['imp', x + 40, y + 50]], (g) => assert.ok(build(g, slot, 'nest')));
  Object.assign(game.enemies[0], { left: 1 }); // it aims at whoever has come furthest
  Object.assign(game.enemies[1], { left: 50 });
  Object.assign(game.enemies[2], { left: 50 });
  for (const e of game.enemies) e.frozen = 99;
  step(game);
  assert.deepEqual(game.enemies.map((e) => e.hp < 1e9), [true, true, false]);
  assert.ok(game.fires.length > 3);
});

test('rangers keep their place and shoot at flyers', () => {
  const [slot] = slotsOf('lodge');
  const game = fight([], (g) => assert.ok(build(g, slot, 'lodge')));
  const before = game.troops.map(({ x, y }) => [x, y]);
  assert.equal(before.length, 4);
  const { x, y } = game.built[slot].post;
  game.enemies = fight([['winged', x + 30, y]]).enemies;
  game.enemies[0].frozen = 99;
  run(game, 1.2);
  assert.ok(game.enemies[0].hp < 1e9);
  assert.deepEqual(game.troops.map((t) => [t.x, t.y]), before);
});

const { checkAnnex } = await import('./annex.js');
checkAnnex();
