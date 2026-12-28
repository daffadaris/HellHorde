// The sixth map: a fort before the Mouth of Hell, lava that takes building spots, swimmers, and the last boss.
import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.HELL_MAP = '6'; // read once, when js/data.js loads
const { AREA } = await import('../js/paint.js');
const { CORE, ENEMIES, HOUSES, KINDS, LAST_WAVE, MAP, OUTPOSTS, PITS, PORTALS, ROCKS, SECTIONS, SLOTS, cliffs, highGround, outside, overRift, slotsOf, sunk, waveGroups } = await import('../js/data.js');
const { STEP, build, cast, createGame, earlyBonus, income, previewRoute, startWave, step, upgrade } = await import('../js/sim.js');

const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const run = (game, seconds, each = () => {}) => { for (let t = 0; t < seconds / STEP && game.phase === 'fight'; t++) { step(game); each(game); } };
const devil = (type, x, y, hp = 1e9) => ({ type, def: { takes: {}, ...ENEMIES[type] }, hp, maxHp: hp, x, y, px: x, py: y, bridge: 0, over: overRift(x, y), under: false, thirds: 3, wet: false, cooldown: 0, rhythm: 0, slow: 0, slowLeft: 0, frozen: 0, stun: -9, shove: 0, burn: 0, burnLeft: 0, brittle: 1, brittleLeft: 0, hurt: 0, aim: 0, left: 100 });
function fight(enemies, setup = () => {}) {
  const game = createGame(1);
  game.gold = 5000;
  setup(game);
  startWave(game);
  return Object.assign(game, { queue: [], enemies });
}
const LOW = SLOTS.flatMap((s, i) => (s.sinks < Infinity ? [i] : []));
const [griffin, sluice] = ['griffin', 'sluice'].map((kind) => slotsOf(kind)[0]);

test('the plan is sound: free spots, a closed wall, and enough ground the lava never takes', () => {
  assert.equal(MAP.id, 6);
  for (const { place, x, y, annex } of SLOTS) {
    for (const [rx, ry, w, h] of [...ROCKS, ...PITS]) assert.ok(((x - rx) / w) ** 2 + ((y - ry) / h) ** 2 > 1, `${place} ${x},${y} is on a boulder or over a pit`);
    if (place === 'plot' && !annex) for (const [hx, hy, w, h] of HOUSES) assert.ok(Math.hypot(x - hx, y - hy) > 8 + Math.min(w, h) / 2, `plot ${x},${y} is under a house`);
    if (place === 'plot') assert.ok(outside(x, y) < -10, `plot ${x},${y} is not in the fort`);
    if (place === 'claim') assert.ok(outside(x, y) > 10 && overRift(x, y), `camp ${x},${y} is not on open land`);
    assert.ok(y > cliffs(x)[0] && y < cliffs(x)[1] && x > AREA.x0 && x < AREA.x1, `${place} ${x},${y} is off the field`);
  }
  for (const o of OUTPOSTS) assert.ok(highGround(o.x, o.y) > 7, `${o.x},${o.y} is not on high ground`);
  for (const [x, y] of HOUSES) assert.ok(outside(x, y) < 0);
  assert.ok(outside(CORE.x, CORE.y) < -20);
  for (const s of SECTIONS) assert.ok(overRift(s.x, s.y));
  const towers = SLOTS.filter((s) => s.place === 'tower');
  assert.equal(LOW.length, 7);
  assert.ok(towers.length - LOW.length >= 12, 'too little ground is left at the end');
});

test('every portal reaches the wall', () => {
  const quiet = createGame(1);
  for (const p of PORTALS) for (const type of ['imp', 'salamander', 'archfiend']) { const end = previewRoute(quiet, type, p).at(-1); assert.ok(Math.abs(outside(end.x, end.y)) < 30, `${type} from ${p.x},${p.y}`); }
});

test('the lava takes a spot for good and pays back all that was spent on it, soldiers and all', () => {
  const slot = LOW.find((i) => SLOTS[i].sinks === 7);
  const game = createGame(1);
  Object.assign(game, { wave: 6, gold: 5000 });
  assert.ok(build(game, slot, 'barracks') && upgrade(game, slot));
  const spent = 5000 - game.gold;
  assert.ok(spent > 0 && game.troops.some((t) => t.slot === slot));
  startWave(game);
  Object.assign(game, { queue: [], enemies: [] });
  const before = game.gold;
  let told = [];
  run(game, 9, (g) => { told = told.concat(g.events.filter((e) => e.type === 'sink')); });
  assert.equal(game.wave, 7);
  assert.equal(told.length, LOW.filter((i) => SLOTS[i].sinks === 7).length);
  assert.equal(game.built[slot], null);
  assert.equal(told.reduce((sum, e) => sum + e.gold, 0), spent);
  assert.equal(Math.round(game.gold - before - game.payout.total), spent);
  assert.ok(!game.troops.some((t) => t.slot === slot));
  assert.ok(sunk(slot, 7) && !build(game, slot, 'bolt'), 'nobody builds on lava');
  assert.ok(build(game, LOW.find((i) => SLOTS[i].sinks > 7), 'bolt'), 'the others are still there');
});

test('a wave called early raises the lava too', () => {
  const slot = LOW.find((i) => SLOTS[i].sinks === 7);
  const game = createGame(1);
  Object.assign(game, { wave: 6, gold: 5000 });
  build(game, slot, 'bolt');
  startWave(game);
  run(game, 60, (g) => { g.queue = []; g.coreHp = 1e6; g.enemies.length = Math.min(g.enemies.length, 3); if (earlyBonus(g) !== null) g.stop = true; if (g.stop) g.phase = 'pause'; });
  game.phase = 'fight';
  assert.notEqual(earlyBonus(game), null);
  assert.ok(startWave(game));
  assert.equal(game.wave, 7);
  assert.equal(game.built[slot], null);
  assert.ok(game.events.some((e) => e.type === 'sink' && e.gold > 0));
});

test('a Salamander swims where others need a bridge, and the wall stops it', () => {
  const start = PORTALS[0];
  const [swimmer, walker] = ['salamander', 'imp'].map((type) => devil(type, start.x, start.y));
  const game = fight([swimmer, walker]);
  let wet = 0;
  let dipped = false;
  run(game, 60, () => { wet += Number(swimmer.wet); dipped ||= walker.wet; });
  assert.ok(wet > 60 && !dipped, `swam for ${wet} steps`);
  assert.ok(overRift(swimmer.x, swimmer.y));
  assert.ok(outside(swimmer.x, swimmer.y) > -3 && game.walls.some((w) => w.hp < 1e6), 'it went through the wall');
  assert.ok(ENEMIES.salamander.takes.frost >= 3);
});

test('the Archfiend roars at each third, and devils climb out of every pool and find the fort', () => {
  const boss = devil('archfiend', 700, 190, 9000);
  const game = fight([boss], (g) => { g.wave = 20; });
  Object.assign(game, { coreHp: 1e9 });
  const roars = [];
  const listen = (g) => { g.coreHp = 1e9; roars.push(...g.events.filter((e) => e.type === 'roar')); };
  run(game, 1, listen);
  assert.equal(roars.length, 0);
  const strike = (hp) => { boss.hp = hp; game.mana = 100; assert.ok(cast(game, 'smite', boss.x, boss.y)); };
  strike(5900);
  run(game, 1, listen);
  assert.equal(roars.length, 1);
  assert.equal(roars[0].at.length, LOW.length);
  assert.equal(game.enemies.filter((e) => e.type === 'imp').length, LOW.length * ENEMIES.archfiend.rouses);
  strike(2900);
  run(game, 1, listen);
  assert.equal(roars.length, 2);
  boss.def.speed = 0;
  run(game, 45, listen);
  for (const e of game.enemies.filter((o) => o.type === 'imp')) assert.ok(outside(e.x, e.y) < 40, `one is stuck at ${Math.round(e.x)},${Math.round(e.y)}`);
});

test('the sluice waits for a crowd on its road and then burns all of it', () => {
  const [x, y] = MAP.sluice[2];
  const crowd = (n) => Array.from({ length: n }, (_, i) => Object.assign(devil('imp', x - 6 + i, y, 1e5), { stun: 60 }));
  const quiet = fight(crowd(3), (g) => { assert.ok(build(g, sluice, 'sluice')); });
  let pours = 0;
  const count = (g) => { pours += g.events.filter((e) => e.type === 'pour').length; };
  run(quiet, 5, count);
  assert.equal(pours, 0);
  const busy = fight(crowd(12), (g) => { build(g, sluice, 'sluice'); });
  run(busy, 5, count);
  assert.equal(pours, 1);
  assert.ok(busy.enemies.every((e) => e.hp < 1e5));
});

test('the griffin dives on the thickest crowd, flyers too', () => {
  const { x, y } = SLOTS[griffin];
  const held = (type, u, v) => Object.assign(devil(type, u, v, 1e5), { stun: 60 });
  const lone = held('imp', x + 30, y);
  const crowd = Array.from({ length: 14 }, (_, i) => held(i % 2 ? 'winged' : 'imp', x + 150 + (i % 5) * 2, y + 80 + i));
  const game = fight([lone, ...crowd], (g) => { assert.ok(build(g, griffin, 'griffin')); });
  run(game, 4);
  assert.equal(lone.hp, 1e5);
  assert.ok(crowd.filter((e) => e.hp < 1e5).length >= 10);
  assert.ok(crowd.some((e) => e.type === 'winged' && e.hp < 1e5));
});

test('the lava rises in light waves, Salamanders start small, and only the last wave brings the Archfiend', () => {
  const size = (w) => waveGroups(w).reduce((sum, g) => sum + g.count, 0);
  for (const w of new Set(LOW.map((i) => SLOTS[i].sinks))) assert.ok(size(w) < size(w + 1), `wave ${w} is no breather`);
  const first = Array.from({ length: LAST_WAVE }, (_, i) => i + 1).find((w) => waveGroups(w).some((g) => g.type === 'salamander'));
  assert.ok(first >= 3 && waveGroups(first).find((g) => g.type === 'salamander').count <= 8);
  for (let w = 1; w <= LAST_WAVE; w++) { assert.ok(waveGroups(w).length <= 4); assert.equal(waveGroups(w).some((g) => g.type === 'archfiend'), w === LAST_WAVE); }
  assert.ok(KINDS.griffin.steps[0].cost + KINDS.sluice.steps[0].cost < 5 * income(createGame(1)).total + 1000);
});

test('the Piper drowns no Salamander, and the Devil slinger throws nobody into the lava', () => {
  const spot = slotsOf('tower').find((i) => !(SLOTS[i].sinks < Infinity));
  const raise = (kind, form) => (game) => { game.gold = 1e6; build(game, spot, kind); while (upgrade(game, spot, form)); Object.assign(game.built[spot], { cooldown: 0, song: 1e9 }); };
  const at = (type, dx) => devil(type, SLOTS[spot].x + dx, SLOTS[spot].y + 10);
  const [swimmer, walker] = [at('salamander', 8), at('imp', -8)];
  step(fight([swimmer, walker], raise('drum', 'piper')));
  assert.ok(walker.tune > 0 && !(swimmer.tune > 0));
  const lone = devil('salamander', PORTALS[1].x, PORTALS[1].y);
  let pool; // somewhere it swims, in reach of a tower that stays dry
  run(fight([lone]), 60, () => { const near = slotsOf('tower').find((i) => !(SLOTS[i].sinks < Infinity) && gap(SLOTS[i], lone) < 60); if (lone.wet && near !== undefined) pool ??= { x: lone.x, y: lone.y, near }; });
  const throws = (type) => {
    const [brute, mark] = [devil('brute', SLOTS[pool.near].x, SLOTS[pool.near].y + 10, 2e9), devil(type, pool.x, pool.y)];
    mark.wet = type === 'salamander';
    step(fight([mark, brute], (game) => { game.gold = 1e6; build(game, pool.near, 'hook'); while (upgrade(game, pool.near, 'slinger')); game.built[pool.near].cooldown = 0; }));
    return Boolean(brute.aloft);
  };
  assert.deepEqual([throws('salamander'), throws('imp')], [false, true]);
});

const { checkAnnex } = await import('./annex.js');
checkAnnex();
