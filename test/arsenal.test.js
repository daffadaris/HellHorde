// The towers that the tech tree opens: for each the one thing that makes it worth building.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ENEMIES, KINDS, PITS, PORTALS, SECTIONS, SLOTS, slotsOf } from '../js/data.js';
import { KIT } from '../js/tech.js';
import { STEP, build, createGame, previewRoute, startWave, step, upgrade } from '../js/sim.js';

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
  Object.assign(game.built[slot], { cooldown: 0 }); // it has not fired yet
  const { x, y } = SLOTS[slot];
  game.enemies = devils.map(({ type = 'imp', dx = 0, dy = 0, hp = 1e6, ...more }) => {
    const { hp: _, takes = {}, ...traits } = ENEMIES[type];
    return { ...model, type, def: { ...model.def, takes, ...traits }, x: x + dx, y: y + dy, px: x + dx, py: y + dy, hp, maxHp: hp, cooldown: 0.5, ...more };
  });
  return game;
}
const still = { frozen: 1e9 };
const lost = (e) => e.maxHp - e.hp;

test('every devil a bolt goes through tells the screen where it was hit', () => {
  const game = scene('bolt', null, [{ dx: 40, ...still }, { dx: 48, ...still }]);
  const hits = [];
  run(game, 1, (g) => hits.push(...g.events.filter((e) => e.type === 'struck')));
  for (const e of game.enemies) assert.ok(lost(e) > 0 && hits.some((h) => h.kind === 'bolt' && gap(h, e) < 1), `nothing shows at ${e.x}, ${e.y}`);
});

test('a hook drags them back along their way, but no Hell King', () => {
  const way = (type) => {
    const game = scene('hook', 'chains', [{ type }]);
    const [e] = game.enemies;
    const road = previewRoute(game, 'imp', PORTALS[0]).filter((p) => gap(p, SLOTS[TOWER]) < 70).at(-1) ?? assert.fail('no road in reach');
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

test('whole waves run with every form of every tower on the field', () => {
  for (const kind of KIT.towers.all) {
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
