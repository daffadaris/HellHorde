// The spells that the tech tree opens: for each the one thing that makes it worth its mana.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ENEMIES, PORTALS, POWERS, SECTIONS, SLOTS, slotsOf } from '../js/data.js';
import { allOpen } from '../js/tech.js';
import { STEP, aimed, build, cast, createGame, previewRoute, startWave, step, upgrade } from '../js/sim.js';

const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const run = (game, seconds, each = () => {}) => { for (let t = 0; t < seconds / STEP && game.phase === 'fight'; t++) { step(game); each(game); } };
const lost = (e) => e.maxHp - e.hp;
const still = { frozen: 1e9 };
const ROAD = previewRoute(createGame(1), 'imp', PORTALS[0]);
const SPOT = ROAD.filter((p) => SECTIONS.every((s) => gap(s, p) > 60)).at(-1); // on the road, a good way before the walls
const BACK = ROAD[ROAD.indexOf(SPOT) - 12]; // where the horde comes from
const FAR = { x: ROAD[0].x, y: ROAD[0].y, ...still }; // keeps the wave going
const PLOTS = slotsOf('plot');

// A fight with just the given devils, everything open and the given nodes researched.
function field(devils, nodes = [], more = () => {}) {
  const game = createGame(1, { tech: allOpen(Object.fromEntries(nodes.map((id) => [id, 1]))) });
  game.gold = 1e6;
  more(game);
  startWave(game);
  run(game, 1);
  const [model] = game.enemies;
  game.queue = [];
  game.enemies = devils.map(({ type = 'imp', hp = 1e6, ...rest }) => {
    const { hp: _, takes = {}, ...traits } = ENEMIES[type];
    return { ...model, type, def: { ...model.def, takes, ...traits }, px: rest.x, py: rest.y, hp, maxHp: hp, cooldown: 0.5, ...rest };
  });
  return game;
}
const call = (game, power, at, to) => { game.mana = 100; assert.ok(cast(game, power, at.x, at.y, to), power); };

test('Fury: towers in the circle shoot twice as fast, and only for a while', () => {
  const [TOWER] = slotsOf('tower').filter((i) => SECTIONS.every((s) => gap(s, SLOTS[i]) > 90));
  const shots = (spot, seconds = 6, skip = 0) => {
    const game = field([{ ...SLOTS[TOWER], ...still }], [], (g) => assert.ok(build(g, TOWER, 'cannon')));
    if (spot) call(game, 'fury', spot);
    run(game, skip);
    let n = 0;
    run(game, seconds, (g) => { n += g.events.filter((o) => o.type === 'fire').length; });
    return n;
  };
  const plain = shots(null);
  assert.ok(shots(SLOTS[TOWER]) >= plain * 1.7, `${shots(SLOTS[TOWER])} shots instead of ${plain}`);
  assert.ok(Math.abs(shots({ x: SLOTS[TOWER].x + 80, y: SLOTS[TOWER].y }) - plain) <= 1);
  assert.ok(Math.abs(shots(SLOTS[TOWER], 6, 9) - shots(null, 6, 9)) <= 1);
});

test('Golden curse: more damage and double gold, and Greed hands it on', () => {
  const worth = (cursed, nodes) => {
    const game = field([{ ...SPOT, type: 'brute', hp: 40, ...still }, { x: SPOT.x + 48, y: SPOT.y, type: 'brute', ...still }, FAR], nodes);
    const [first, second] = game.enemies;
    if (cursed) call(game, 'curse', { x: SPOT.x - 6, y: SPOT.y });
    run(game, 1);
    const gold = game.gold;
    call(game, 'smite', SPOT);
    run(game, 0.5);
    call(game, 'smite', SPOT);
    run(game, 0.5);
    return { gold: game.gold - gold, dead: first.hp <= 0, passed: second.marked > 0 };
  };
  const [plain, cursed, greedy] = [worth(false), worth(true), worth(true, ['avarice'])];
  assert.ok(plain.dead && Math.abs(cursed.gold - plain.gold * 2) < 0.01, `${cursed.gold} gold instead of ${plain.gold}`);
  assert.deepEqual([cursed.passed, greedy.passed], [false, true]);
  const game = field([{ ...SPOT, ...still }, FAR]);
  call(game, 'curse', SPOT);
  run(game, 1);
  call(game, 'smite', SPOT);
  run(game, 1);
  assert.ok(Math.abs(lost(game.enemies[0]) - POWERS.smite.dmg * 1.35) < 0.01);
});

test('Black hole: pulls them into a heap, no bosses, and Collapse gives back what was done inside', () => {
  const ring = [0, 1, 2, 3].map((k) => ({ x: SPOT.x + [18, -18, 0, 0][k], y: SPOT.y + [0, 0, 8, -8][k], ...still }));
  const game = field([...ring, { ...SPOT, x: SPOT.x + 24, type: 'boss', ...still }, FAR]);
  const before = game.enemies.map((e) => gap(e, SPOT));
  call(game, 'hole', SPOT);
  run(game, 2);
  assert.ok(game.enemies.slice(0, 4).every((e) => gap(e, SPOT) < 5), 'in a heap');
  assert.equal(gap(game.enemies[4], SPOT), before[4]);
  const burst = (nodes) => {
    const g = field([...ring, FAR], nodes);
    call(g, 'hole', SPOT);
    run(g, 2);
    call(g, 'meteor', SPOT);
    run(g, 4);
    assert.equal(g.whirls.length, 0);
    return lost(g.enemies[0]);
  };
  assert.ok(Math.abs(burst(['collapse']) / burst([]) - 2) < 0.02); // each of them once more
});

test('Call to arms: knights ride small ones down, hold the spot, and go when their time is up', () => {
  const game = field([{ x: SPOT.x, y: SPOT.y, ...still }, { ...BACK, hp: 1e6 }, FAR]);
  call(game, 'knights', SPOT);
  run(game, 0.3);
  const start = game.troops.map((t) => gap(t, SPOT));
  assert.equal(game.troops.length, POWERS.knights.men);
  assert.ok(start.every((d) => d > 40), 'they start down the road');
  run(game, 2.5);
  assert.ok(game.troops.every((t) => !t.rides && gap(t, SPOT) < 40));
  assert.ok(lost(game.enemies[0]) >= POWERS.knights.tramples);
  let held = false;
  run(game, 8, (g) => { held ||= Boolean(g.enemies[1].held); });
  assert.ok(held);
  run(game, 10);
  assert.equal(game.troops.length, 0);
  assert.equal(game.phase, 'fight');
});

test('Last oath: knights whose time is up mend what is around them', () => {
  const [near] = SECTIONS.map((s, i) => ({ i, spot: ROAD.reduce((a, b) => (gap(b, s) < gap(a, s) ? b : a)) , s })).sort((p, q) => gap(p.spot, p.s) - gap(q.spot, q.s));
  const health = (nodes) => {
    const game = field([FAR], nodes);
    game.walls[near.i].hp = 50;
    call(game, 'knights', near.spot);
    run(game, 20);
    assert.equal(game.troops.length, 0);
    return game.walls[near.i].hp;
  };
  assert.equal(health([]), 50);
  assert.ok(health(['oath']) > 100);
});

test('Conductor: Smite finds every frozen devil on the field', () => {
  const hit = (nodes) => {
    const game = field([{ ...SPOT, ...still }, FAR, { ...BACK }], nodes);
    call(game, 'smite', SPOT);
    run(game, 0.3);
    return game.enemies.map((e) => Math.round(lost(e)));
  };
  const { dmg } = POWERS.smite;
  assert.deepEqual(hit([]), [dmg, 0, 0]);
  assert.deepEqual(hit(['conductor']), [dmg, Math.round(dmg * 0.6), 0]);
});

test('Dragon ride: burns the line that was dragged, or the road after a tap, and comes back with Way home', () => {
  const to = { x: SPOT.x - 90, y: SPOT.y - 60 };
  const on = (k) => ({ x: SPOT.x + (to.x - SPOT.x) * k, y: SPOT.y + (to.y - SPOT.y) * k, ...still });
  const burnt = (nodes = [], seconds = 6) => {
    const game = field([on(0.1), on(0.9), { x: SPOT.x + 45, y: SPOT.y - 60, ...still }, FAR], nodes);
    call(game, 'dragon', SPOT, to);
    run(game, seconds);
    return game.enemies.map(lost);
  };
  const [first, last, beside] = burnt();
  assert.ok(first > 80 && last > 80 && beside === 0, `${[first, last, beside]}`);
  const early = burnt([], 0.9);
  assert.ok(early[0] > 0 && early[1] === 0, 'the dragon needs time to get there');
  assert.ok(burnt(['homeward'], 12)[1] > burnt([], 12)[1] * 1.7);
  const { a, b } = aimed(createGame(1), 'dragon', SPOT.x, SPOT.y);
  assert.ok(Math.abs(gap(a, b) - POWERS.dragon.long) < 1);
  const wide = aimed(createGame(1), 'dragon', 100, 100, { x: 900, y: 100 });
  assert.ok(Math.abs(gap(wide.a, wide.b) - POWERS.dragon.long) < 1);
});

test('Meteor: says whom it hit and who fell, for the dark shapes in its flash', () => {
  const game = field([{ ...SPOT }, { ...SPOT, type: 'boss' }, { ...SPOT, under: true }, { ...BACK }]);
  game.enemies[0].hp = 10;
  call(game, 'meteor', SPOT);
  const struck = [];
  run(game, 1, () => struck.push(...game.events.filter((e) => e.power === 'meteor')));
  assert.deepEqual(struck[0].at.map((o) => [o.type, o.fell]), [['imp', true], ['boss', false]]);
});

test('Banish: back to the gate, bosses only part of the way, and Scars cost a quarter', () => {
  const game = field([{ ...SPOT }, { ...SPOT, type: 'winged' }, { ...SPOT, type: 'boss' }, { ...BACK, x: BACK.x, y: BACK.y }], ['scars']);
  const [imp, winged, boss] = game.enemies;
  call(game, 'banish', SPOT);
  const struck = [];
  run(game, 1.4, () => struck.push(...game.events.filter((e) => e.power === 'banish')));
  const { at } = struck[0];
  assert.deepEqual(at.map((o) => o.type), ['imp', 'winged', undefined], 'the doors swallow all but the boss');
  for (const { to } of at.slice(0, 2)) assert.ok(Math.min(...PORTALS.map((p) => gap(p, to))) < 30, 'and show at which gate they come out');
  for (const e of [imp, winged]) assert.ok(Math.min(...PORTALS.map((p) => gap(p, e))) < 60 && !e.over && Math.abs(lost(e) - 2.5e5) < 1);
  assert.ok(gap(boss, SPOT) > 50 && gap(boss, SPOT) < POWERS.banish.hauls + 5, `${gap(boss, SPOT)}`);
  assert.equal(lost(boss), 0);
});

test('Thorn wall: stops the horde until it is chewed through, but not flyers, and nobody is caught in it', () => {
  const crowd = Array.from({ length: 12 }, (_, i) => ({ x: BACK.x + (i % 4) * 5 - 8, y: BACK.y + Math.floor(i / 4) * 5 - 5 }));
  const game = field([...crowd, { ...BACK, type: 'winged' }, { ...SPOT }, FAR]);
  const start = game.enemies.map((e) => gap(e, SPOT));
  call(game, 'hedge', SPOT);
  run(game, 0.3);
  const [hedge] = game.hedges;
  assert.ok(gap(hedge.a, hedge.b) >= 16);
  const caught = game.enemies.at(-2);
  assert.ok(gap(caught, SPOT) > 4);
  run(game, 12);
  assert.ok(hedge.hp < hedge.life, 'they chew');
  assert.ok(game.enemies.slice(0, 12).some((e) => lost(e) > 0), 'and get pricked');
  assert.ok(game.enemies.slice(0, 12).filter((e) => e.striking).length >= 6);
  assert.ok(gap(game.enemies[12], SPOT) > start[12], 'a flyer goes on');
  hedge.hp = 0.5;
  run(game, 6);
  assert.deepEqual([game.hedges.length, game.brush], [0, null]);
  assert.ok(game.enemies.slice(0, 12).some((e) => gap(e, SPOT) > 60), 'and on they go');
});

test('Thorn wall: grows across every bridge road too, thicker when called twice, and Seeds leave brambles', () => {
  const game = field([FAR, { ...BACK }], ['seeds']);
  call(game, 'hedge', SPOT);
  run(game, 0.3);
  const { hp } = game.hedges[0];
  call(game, 'hedge', SPOT);
  run(game, 0.3);
  assert.ok(game.hedges.length === 1 && game.hedges[0].hp > hp * 1.5);
  game.hedges[0].hp = 0;
  run(game, 0.1);
  assert.ok(game.fires.length > 1 && game.fires.every((f) => f.kind === 'bramble'));
  for (const p of ROAD.filter((_, i) => i % 6 === 0)) assert.ok(aimed(createGame(1), 'hedge', p.x, p.y), `${p.x}, ${p.y}`);
});

test('a Mage school repeats every spell, and nothing of them outlives the wave', () => {
  const school = (g) => { assert.ok(build(g, PLOTS[0], 'school')); while (upgrade(g, PLOTS[0], 'echo')); };
  for (const power of Object.keys(POWERS)) {
    const game = field([{ ...SPOT }, FAR], [], school);
    call(game, power, SPOT);
    let landed = 0;
    run(game, 10, (g) => { landed += g.events.filter((o) => o.type === 'power').length; });
    assert.equal(landed, 2, power);
    game.enemies = [];
    step(game);
    assert.equal(game.phase, 'build');
    for (const key of ['strikes', 'fires', 'whirls', 'furies', 'hedges']) assert.equal(game[key].length, 0, `${power}: ${key}`);
    assert.ok(game.brush === null && game.troops.every((t) => t.slot !== null));
    JSON.stringify(game);
  }
});
