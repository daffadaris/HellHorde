// The enemies with tricks of their own, on the second map, which brings most of them.
import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.HELL_MAP = '2'; // read once, when js/data.js loads
const { CORE, ENEMIES, LAST_WAVE, PORTALS, SECTIONS, SLOTS, WALL, outside, slotsOf, waveGroups } = await import('../js/data.js');
const { STEP, build, cast, createGame, enemyHp, maxHp, previewRoute, startWave, step, upgrade } = await import('../js/sim.js');

const [PLOT] = slotsOf('plot');
const TOWER = slotsOf('tower').find((i) => outside(SLOTS[i].x, SLOTS[i].y) > 60); // on a rock, away from the guards on the wall
const run = (game, seconds, each = () => {}) => { for (let t = 0; t < seconds / STEP && game.phase === 'fight'; t++) { step(game); each(game); } };
// A real wave, so the enemies are made the way the game makes them; each is then put where the test wants it, as [type, x, y, health].
function fight(spots, setup = () => {}) {
  const game = createGame(1);
  game.gold = 1e5;
  setup(game);
  startWave(game);
  game.queue = spots.map(([type]) => ({ type, count: 1, gap: 1, at: 0 }));
  step(game);
  spots.forEach(([, x, y, hp], i) => Object.assign(game.enemies[i], { x, y, px: x, py: y }, hp && { hp, maxHp: hp }));
  return game;
}
const raise = (game, slot, kind, level = 1) => { build(game, slot, kind); while (game.built[slot].level < level) upgrade(game, slot); };

test('both maps bring enemies of their own, a new one after wave 10, and end with their own boss', () => {
  const first = (type) => Array.from({ length: LAST_WAVE }, (_, i) => i + 1).find((w) => waveGroups(w).some((g) => g.type === type));
  assert.equal(LAST_WAVE, 20);
  for (let w = 1; w <= LAST_WAVE; w++) assert.ok(waveGroups(w).length <= 4, `wave ${w} does not fit in the bar`);
  for (const type of ['winged', 'brood', 'bomber', 'shaman']) assert.ok(first(type) > 3, type);
  assert.ok(first('shaman') > 10);
  assert.equal(first('furnace'), LAST_WAVE);
});

test('a Winged devil flies over standing walls to the nearest building, then to the core', () => {
  const game = fight([['winged', PORTALS[0].x, PORTALS[0].y, 1e9]], (g) => build(g, PLOT, 'mine'));
  const walls = game.walls.map((w) => w.hp);
  run(game, 60);
  assert.equal(game.built[PLOT], null);
  run(game, 25);
  assert.deepEqual(game.walls.map((w) => w.hp), walls);
  assert.ok(game.coreHp < CORE.hp);
  assert.ok(Math.hypot(previewRoute(game, 'winged', PORTALS[0]).at(-1).x - CORE.x, previewRoute(game, 'winged', PORTALS[0]).at(-1).y - CORE.y) < 8);
});

test('Cannons, traps and soldiers can not touch a Winged devil, Bolts can', () => {
  const { x, y } = SLOTS[TOWER];
  const left = (kind) => { const g = fight([['winged', x - 30, y, 1e6]], (o) => raise(o, TOWER, kind)); run(g, 1.5); return g.enemies[0].hp; };
  assert.equal(left('cannon'), 1e6);
  assert.ok(left('bolt') < 1e6);
  const trap = slotsOf('trap')[0];
  const over = fight([['winged', SLOTS[trap].x, SLOTS[trap].y]], (g) => build(g, trap, 'spikes'));
  step(over);
  assert.equal(over.kills, 0);
  const men = fight([['winged', 0, 0, 1e6]], (g) => build(g, TOWER, 'barracks'));
  Object.assign(men.enemies[0], men.built[TOWER].post);
  run(men, 0.5, (g) => assert.equal(g.enemies[0].held, null));
  assert.equal(men.enemies[0].hp, 1e6);
});

test('a Shaman heals those around it but not itself, and one Smite kills it', () => {
  const [x, y] = [PORTALS[0].x + 40, PORTALS[0].y];
  const game = fight([['shaman', x, y], ['brute', x + 10, y], ['brute', x + 90, y]]);
  const [shaman, near, far] = game.enemies;
  for (const e of game.enemies) e.hp /= 2;
  const before = [shaman.hp, near.hp, far.hp];
  run(game, 1.1);
  assert.ok(near.hp > before[1]);
  assert.deepEqual([shaman.hp, far.hp], [before[0], before[2]]);
  shaman.hp = shaman.maxHp;
  cast(game, 'smite', shaman.x, shaman.y);
  run(game, 0.3);
  assert.ok(shaman.hp <= 0);
});

test('a Bomber takes a bite out of the wall and dies doing it; shot far away it harms nobody, and a pit swallows it quietly', () => {
  const s = SECTIONS[0];
  const away = 26 / Math.hypot(s.x - CORE.x, s.y - CORE.y);
  const game = fight([['bomber', s.x + (s.x - CORE.x) * away, s.y + (s.y - CORE.y) * away, 1e5]]);
  run(game, 6);
  assert.equal(game.kills, 1);
  assert.ok(game.walls.some((w) => w.hp === WALL.hp[0] - ENEMIES.bomber.blast));
  const trap = slotsOf('trap')[0];
  const pit = fight([['bomber', SLOTS[trap].x, SLOTS[trap].y]], (g) => build(g, trap, 'spikes'));
  const seen = [];
  run(pit, 0.2, (g) => seen.push(...g.events.map((e) => e.type)));
  assert.equal(pit.kills, 1);
  assert.ok(!seen.includes('blast'));
});

test('a Bomber hurts the soldiers who stop it', () => {
  const game = fight([['bomber', 0, 0, 1e5], ['imp', PORTALS[0].x, PORTALS[0].y, 1e9]], (g) => raise(g, TOWER, 'barracks', 3)); // the imp keeps the wave going, or everyone would be healed
  const { x, y } = game.built[TOWER].post;
  Object.assign(game.enemies[0], { x, y, px: x, py: y });
  run(game, 0.5);
  assert.equal(game.kills, 1);
  assert.ok(game.troops.some((t) => t.hp < t.life));
});

test('Mites crawl out of a dead Broodmother, on her side of the rift, and the wave goes on until they are gone', () => {
  const game = fight([['brood', PORTALS[0].x + 40, PORTALS[0].y]]);
  cast(game, 'meteor', game.enemies[0].x, game.enemies[0].y);
  game.enemies[0].hp = 1;
  run(game, 0.8);
  assert.equal(game.phase, 'fight');
  assert.deepEqual(game.enemies.map((e) => [e.type, e.hp, e.over]), Array(ENEMIES.brood.brood).fill(['mite', enemyHp('mite', 1), false]));
  run(game, 3);
  assert.ok(new Set(game.enemies.map((e) => `${Math.round(e.x)},${Math.round(e.y)}`)).size > 4, 'they stay in one spot');
});

test('a Furnace silences the towers around it for a while, not those further off, and Frost hurts it most', () => {
  const { x, y } = SLOTS[TOWER];
  const shots = (dx) => {
    const game = fight([['furnace', x + dx, y, 1e9], ['imp', x - 20, y, 1e9]], (g) => raise(g, TOWER, 'bolt'));
    let n = 0;
    run(game, ENEMIES.furnace.scorch.every + 2, (g) => {
      Object.assign(g.enemies[0], { x: x + dx, y });
      Object.assign(g.enemies[1], { x: x - 20, y });
      if (g.time > ENEMIES.furnace.scorch.every + 0.1) n += g.events.filter((e) => e.type === 'fire').length;
    });
    return n;
  };
  assert.equal(shots(-ENEMIES.furnace.reach + 10), 0);
  assert.ok(shots(-ENEMIES.furnace.reach - 10) > 0);
  assert.ok(ENEMIES.furnace.takes.frost > 1);
});

test('hounds of a real wave turn on a camp close to their road', () => {
  const [camp] = slotsOf('claim');
  const { x, y } = SLOTS[camp];
  const away = Math.hypot(x - CORE.x, y - CORE.y) / 26;
  const game = fight([['hound', x - (x - CORE.x) / away, y - (y - CORE.y) / away, 1e9]], (g) => build(g, camp, 'camp'));
  run(game, 8);
  assert.ok(game.built[camp].hp < maxHp(game.built[camp]));
});
