// The towers that the tech tree opens: for each the one thing that makes it worth building.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ENEMIES, KINDS, PITS, PORTALS, SECTIONS, SLOTS, slotsOf } from '../js/data.js';
import { STEP, build, createGame, fenceTo, previewRoute, startWave, step, upgrade } from '../js/sim.js';

const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const run = (game, seconds, each = () => {}) => { for (let t = 0; t < seconds / STEP && game.phase === 'fight'; t++) { step(game); each(game); } };
// Out in the field beside a pit, where no guard on a wall shoots along.
const pitBy = (i) => PITS.map(([x, y]) => ({ x, y })).sort((a, b) => gap(a, SLOTS[i]) - gap(b, SLOTS[i]))[0];
const [TOWER] = slotsOf('tower').filter((i) => SECTIONS.every((s) => gap(s, SLOTS[i]) > 90)).sort((a, b) => gap(pitBy(a), SLOTS[a]) - gap(pitBy(b), SLOTS[b]));

// One tower at full strength of the given form (or level 1), and real devils set around it. Everyone else stays at home.
function scene(kind, form, devils, slot = TOWER) {
  const game = createGame(1);
  game.gold = 1e6;
  assert.ok(build(game, slot, kind));
  if (form) while (upgrade(game, slot, form));
  startWave(game);
  run(game, 1);
  const [model] = game.enemies;
  Object.assign(game, { queue: [], fires: [], shots: [] });
  Object.assign(game.built[slot], { cooldown: 0, song: 1e9 }); // it has not fired yet, and the Piper is about to
  const { x, y } = SLOTS[slot];
  game.enemies = devils.map(({ type = 'imp', dx = 0, dy = 0, hp = 1e6, ...more }) => {
    const { hp: _, takes = {}, ...traits } = ENEMIES[type];
    return { ...model, type, def: { ...model.def, takes, ...traits }, x: x + dx, y: y + dy, px: x + dx, py: y + dy, hp, maxHp: hp, cooldown: 0.5, ...more };
  });
  return game;
}
const still = { frozen: 1e9 };
const lost = (e) => e.maxHp - e.hp;

test('dogs run past the crowd to get a Shaman', () => {
  const game = scene('kennel', null, [{ dx: 0, dy: 0 }, { dx: 0, dy: 0 }, { type: 'shaman' }]);
  const { post } = game.built[TOWER];
  const [near, , shaman] = game.enemies;
  Object.assign(near, { x: post.x + 14, y: post.y, ...still });
  Object.assign(shaman, { x: post.x + 40, y: post.y, ...still });
  run(game, 6);
  assert.ok(lost(shaman) > lost(near), `${lost(shaman)} against ${lost(near)}`);
});

test('every devil a bolt goes through tells the screen where it was hit', () => {
  const game = scene('bolt', null, [{ dx: 40, ...still }, { dx: 48, ...still }]);
  const hits = [];
  run(game, 1, (g) => hits.push(...g.events.filter((e) => e.type === 'struck')));
  for (const e of game.enemies) assert.ok(lost(e) > 0 && hits.some((h) => h.kind === 'bolt' && gap(h, e) < 1), `nothing shows at ${e.x}, ${e.y}`);
});

test('the dog of a fallen Beast master fights on, but not forever', () => {
  const game = scene('barracks', 'beasts', [{ dx: 200, ...still }]);
  const men = game.troops.length;
  Object.assign(game.enemies[0], { x: game.troops[0].x + 3, y: game.troops[0].y, frozen: 0 });
  game.enemies[0].def.atk = 1e6;
  run(game, 3);
  const dogs = game.troops.filter((t) => t.type === 'dog');
  assert.ok(dogs.length > 0 && game.troops.filter((t) => t.type === 'beastman').length === men);
  game.enemies[0].def.atk = 0;
  run(game, 20);
  assert.equal(game.troops.filter((t) => t.type === 'dog').length, 0);
});

test('acid makes a Brute as soft as anyone, and gilded devils pay more', () => {
  const bolt = (acid) => {
    const game = scene('bolt', null, [{ type: 'brute', dx: -40, ...still, acid }]);
    run(game, 3);
    return lost(game.enemies[0]);
  };
  assert.ok(bolt(1e9) > bolt(0) * 3);
  const pays = (form) => {
    const game = scene('alchemist', form, [{ type: 'brute', dx: -40, ...still, hp: 150 }, { dx: 150, ...still }]);
    const { gold } = game;
    run(game, 8);
    return game.gold - gold;
  };
  assert.ok(Math.abs(pays('gilder') / ENEMIES.brute.bounty - 2.2) < 0.01 && Math.abs(pays('mire') / ENEMIES.brute.bounty - 1) < 0.01);
});

test('acid never lets a Cannon hit what flies', () => {
  const game = scene('cannon', null, [{ type: 'winged', dx: -30, ...still, acid: 1e9 }]);
  run(game, 4);
  assert.equal(lost(game.enemies[0]), 0);
});

test('a hook drags them back along their way, but no Hell King', () => {
  const way = (type) => {
    const game = scene('hook', 'chains', [{ type }]);
    const [e] = game.enemies;
    const road = previewRoute(game, 'imp', PORTALS[0]).filter((p) => gap(p, SLOTS[TOWER]) < 90).at(-1) ?? assert.fail('no road in reach');
    Object.assign(e, road, { px: road.x, py: road.y });
    let [best, most] = [Infinity, 0];
    run(game, 10, () => { most = Math.max(most, e.left - best); best = Math.min(best, e.left); });
    return most;
  };
  assert.ok(way('imp') > 40);
  assert.ok(way('boss') < 25);
});

test('a thrown Brute hits harder than a thrown Devil', () => {
  const hit = (hp) => {
    const game = scene('hook', 'slinger', [{ type: 'brute', dx: -30, hp, ...still }, ...[0, 3, 6].map((d) => ({ dx: -80 + d, dy: 4, hp: 900, ...still }))]);
    let slams = 0;
    run(game, 4, (g) => { slams += g.events.filter((e) => e.type === 'slam').length; });
    assert.ok(slams > 0);
    return Math.max(...game.enemies.slice(1).map(lost), 900 * (game.enemies.length < 4));
  };
  assert.ok(hit(1500) > hit(910) + 100);
});

test('the ray of a Sun mirror burns everyone around it once on its way round, flyers too', () => {
  const devils = [0, 1, 2, 3, 4, 5].map((i) => ({ type: i % 2 ? 'winged' : 'imp', dx: Math.cos(i) * 60, dy: Math.sin(i) * 60, ...still }));
  const game = scene('mirror', null, devils);
  game.built[TOWER].aim = 0.5;
  const [{ dmg, sweeps }] = KINDS.mirror.steps;
  run(game, (2 * Math.PI) / sweeps);
  for (const e of game.enemies) assert.ok(lost(e) >= dmg && lost(e) <= dmg * 2, `${lost(e)}`);
});

test('a Burning fence runs to the nearest tower and burns who stands in it, and only them', () => {
  const other = slotsOf('tower').filter((i) => i !== TOWER).sort((a, b) => gap(SLOTS[a], SLOTS[TOWER]) - gap(SLOTS[b], SLOTS[TOWER]))[0];
  const [dx, dy] = [(SLOTS[other].x - SLOTS[TOWER].x) / 2, (SLOTS[other].y - SLOTS[TOWER].y) / 2];
  const game = scene('mirror', 'fence', [{ dx, dy, ...still }, { dx: -dx, dy: -dy, ...still }]);
  run(game, 1);
  assert.deepEqual(fenceTo(game, TOWER), []);
  assert.ok(lost(game.enemies[0]) < 200); // only the ray that goes round
  build(game, other, 'drum'); // shoots nobody itself
  run(game, 2);
  assert.deepEqual(fenceTo(game, TOWER), [other]);
  assert.ok(lost(game.enemies[0]) > lost(game.enemies[1]) + 300);
});

test('a piglet hurts nobody, does not blow up, and a Hell King is never one', () => {
  const game = scene('witch', 'coven', [{ type: 'bomber', dx: -30, ...still }, { type: 'boss', dx: 30, ...still }]);
  run(game, 3);
  const [pig, king] = game.enemies;
  assert.ok(pig.pig > 0 && !(king.pig > 0) && king.slowLeft > 0);
  pig.hp = 0.001;
  build(game, slotsOf('tower').filter((i) => i !== TOWER).sort((a, b) => gap(SLOTS[a], SLOTS[TOWER]) - gap(SLOTS[b], SLOTS[TOWER]))[0], 'bolt');
  Object.assign(pig, { x: (pig.x + SLOTS[game.built.findLastIndex((b) => b?.kind === 'bolt')].x) / 2 });
  let blasts = 0;
  run(game, 5, (g) => { blasts += g.events.filter((e) => e.type === 'blast').length; if (g.enemies.includes(pig)) pig.pig = 5; });
  assert.ok(!game.enemies.includes(pig));
  assert.equal(blasts, 0);
});

test('a blade jumps on as often as it may, and a Grinder leaves it spinning', () => {
  const row = Array.from({ length: 12 }, (_, i) => ({ dx: -20 - i * 6, ...still }));
  const game = scene('blade', null, row);
  run(game, 1.2);
  assert.equal(game.enemies.filter((e) => lost(e) > 0).length, KINDS.blade.steps[0].bounces);
  const grinder = scene('blade', 'grinder', row);
  run(grinder, 1);
  assert.ok(grinder.fires.some((f) => f.kind === 'blade'));
});

test('brambles hold them, and Healing roots mend soldiers', () => {
  const walked = (on) => {
    const game = scene('bramble', null, [{ dx: -20, dy: 10 }]);
    if (!on) game.built[TOWER].cooldown = 1e9;
    const [e] = game.enemies;
    const from = e.left;
    run(game, 0.1);
    const start = { x: e.x, y: e.y };
    run(game, 3);
    assert.ok(from !== undefined);
    return gap(start, e);
  };
  assert.ok(walked(true) < walked(false) * 0.7);
  const game = scene('bramble', 'balm', [{ dx: 300, ...still }]);
  const near = slotsOf('tower').filter((i) => i !== TOWER).sort((a, b) => gap(SLOTS[a], SLOTS[TOWER]) - gap(SLOTS[b], SLOTS[TOWER]))[0];
  build(game, near, 'barracks');
  run(game, 0.2);
  const [man] = game.troops;
  Object.assign(man, { x: SLOTS[TOWER].x, y: SLOTS[TOWER].y + 12, hp: 1 });
  run(game, 1);
  assert.ok(man.hp > 5);
});

test('the Piper leads them over an edge, Brutes too, but never a Hell King', () => {
  const pit = pitBy(TOWER);
  const [dx, dy] = [pit.x - SLOTS[TOWER].x, pit.y - SLOTS[TOWER].y];
  const far = 1 + 32 / Math.hypot(dx, dy); // on the other side of the pit
  const at = (k) => ({ dx: dx * far + k * 3, dy: dy * far });
  const game = scene('drum', 'piper', [{ ...at(0) }, { type: 'brute', ...at(1) }, { type: 'boss', ...at(2) }]);
  const [imp, brute, king] = game.enemies;
  let fell = 0;
  run(game, 9, (g) => { fell += g.events.filter((e) => e.type === 'fall').length; });
  assert.equal(fell, 2);
  assert.ok(imp.hp <= 0 && brute.hp <= 0 && king.hp > 0);
});

test('whole waves run with every new tower on the field', () => {
  for (const kind of ['kennel', 'alchemist', 'hook', 'mirror', 'witch', 'blade', 'bramble', 'barracks', 'drum']) {
    for (const form of Object.keys(KINDS[kind].forms)) {
      const game = createGame(2);
      Object.assign(game, { gold: 1e6, wave: 13 });
      for (const slot of slotsOf('tower').slice(0, 4)) { build(game, slot, kind); while (upgrade(game, slot, form)); }
      startWave(game);
      run(game, 22, (g) => { for (const e of g.enemies) if (!Number.isFinite(e.x + e.y + e.hp)) assert.fail(`${form}: a ${e.type} is nowhere`); });
      assert.ok(Number.isFinite(game.gold), form);
    }
  }
});
