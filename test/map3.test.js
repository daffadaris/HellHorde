// The third map: the town by the sea, with crossings that the tide covers, and devils that dig.
import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.HELL_MAP = '3'; // read once, when js/data.js loads
const { BRIDGES, CORE, CORNERS, ENEMIES, HOUSES, LAST_WAVE, MAP, OUTPOSTS, PITS, PORTALS, ROCKS, SECTIONS, SLOTS, TIDAL, cliffs, highGround, highTide, onBridge, outside, overRift, slotsOf } = await import('../js/data.js');
const { STEP, build, chooseBridge, createGame, previewRoute, rally, startWave, step } = await import('../js/sim.js');

const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const run = (game, seconds, each = () => {}) => { for (let t = 0; t < seconds / STEP && game.phase === 'fight'; t++) { step(game); each(game); } };
const devil = (type, x, y, hp = 1e9) => ({ type, def: { takes: {}, ...ENEMIES[type] }, hp, maxHp: hp, x, y, px: x, py: y, bridge: 0, over: false, under: false, cooldown: 0, rhythm: 0, slow: 0, slowLeft: 0, frozen: 0, stun: -9, shove: 0, burn: 0, burnLeft: 0, brittle: 1, brittleLeft: 0, hurt: 0, aim: 0, left: 100 });
function fight(enemies, setup = () => {}, wave = 1) {
  const game = createGame(1);
  Object.assign(game, { gold: 5000, wave });
  setup(game);
  startWave(game);
  return Object.assign(game, { queue: [], enemies });
}
const LOW = 1, HIGH = MAP.tide.high[0];
const at = (wave) => Object.assign(createGame(1), { wave });

test('the plan is sound: spots are free, outposts out of reach, the town between the wall and the sea', () => {
  assert.equal(MAP.id, 3);
  for (const { place, x, y, annex } of SLOTS) {
    for (const [rx, ry, w, h] of [...ROCKS, ...PITS]) assert.ok(((x - rx) / w) ** 2 + ((y - ry) / h) ** 2 > 1, `${place} ${x},${y} is on a boulder or over a pit`);
    if (place === 'plot' && !annex) for (const [hx, hy, w, h] of HOUSES) assert.ok(Math.hypot(x - hx, y - hy) > 8 + Math.min(w, h) / 2, `plot ${x},${y} is under a house`);
    if (place === 'plot') assert.ok(outside(x, y) < -10, `plot ${x},${y} is not in the town`);
    if (place === 'claim') assert.ok(outside(x, y) > 20 && overRift(x, y), `camp ${x},${y} is not between the wall and the water`);
    assert.equal(y > cliffs(x)[1], place === 'ship', `${place} ${x},${y} is on the wrong side of the shore`);
  }
  for (const o of OUTPOSTS) assert.ok(highGround(o.x, o.y) > 8, `${o.x},${o.y} is not on high ground`);
  for (const [x, y] of HOUSES) assert.ok(outside(x, y) < 0);
  for (const s of SECTIONS) assert.ok(overRift(s.x, s.y));
  for (const p of PORTALS) assert.ok(!overRift(p.x, p.y));
  for (const c of [CORNERS[0], CORNERS.at(-1)]) assert.ok(cliffs(c.x)[1] - c.y < 8, 'there is a way around the end of the wall');
});

test('at low tide the horde comes over every crossing, at high tide over the bridges only', () => {
  assert.ok(!highTide(1) && !highTide(LAST_WAVE));
  for (const gate of PORTALS) {
    BRIDGES.forEach((bridge, b) => {
      const route = previewRoute(at(LOW), 'imp', gate, b);
      assert.ok(route.some((p) => gap(p, bridge) < 6) && Math.abs(outside(route.at(-1).x, route.at(-1).y)) < 30, `no way from ${gate.x},${gate.y} over crossing ${b}`);
    });
  }
  const used = (wave, type) => new Set(PORTALS.map((p) => BRIDGES[chooseBridge(at(wave), type, p)]));
  assert.equal(used(LOW, 'imp').size, BRIDGES.length);
  for (const type of ['imp', 'raider', 'hound', 'digger']) for (const b of used(HIGH, type)) assert.ok(!TIDAL.includes(b), type);
});

test('through a whole high tide nobody sets foot on a causeway, and every gate still leads to the wall', () => {
  const game = at(HIGH);
  for (const w of game.walls) w.hp = 1e5;
  startWave(game);
  run(game, 62, (g) => {
    for (const e of g.enemies) {
      e.hp = 1e9;
      assert.ok(!TIDAL.some((b) => onBridge(e, b)), `walks on water at ${Math.round(e.x)},${Math.round(e.y)}`);
    }
  });
  assert.ok(game.enemies.filter((e) => e.over).length > game.enemies.length * 0.95);
});

test('a wave called early lets the sea in on those on a causeway, and turns the others around', () => {
  const [causeway] = TIDAL;
  const away = { x: causeway.x, y: causeway.y - 60 };
  const game = fight([devil('imp', causeway.x, causeway.y), devil('imp', away.x, away.y), devil('winged', causeway.x, causeway.y)], undefined, HIGH - 1);
  for (const e of game.enemies) e.bridge = BRIDGES.indexOf(causeway);
  const [wet, dry, flyer] = game.enemies;
  assert.ok(startWave(game));
  assert.ok(wet.hp <= 0 && dry.hp > 0 && flyer.hp > 0);
  assert.ok(!TIDAL.includes(BRIDGES[dry.bridge]));
  game.queue = [];
  run(game, 40);
  assert.ok(dry.over);
});

test('soldiers take no post on ground that floods', () => {
  const slot = slotsOf('tower').find((i) => gap(SLOTS[i], TIDAL[0]) < 80);
  const game = createGame(1);
  game.gold = 5000;
  assert.ok(build(game, slot, 'barracks'));
  assert.equal(rally(game, slot, TIDAL[0].x, TIDAL[0].y + 10), false);
});

test('a digger leaves the wall whole, nothing reaches it below, and inside it fights again', () => {
  const s = SECTIONS.findIndex(({ gate }) => gate);
  const { x, y } = SECTIONS[s];
  const out = 40 / gap(SECTIONS[s], CORE);
  const game = fight([devil('digger', x - (CORE.x - x) * out, y - (CORE.y - y) * out)]);
  const [e] = game.enemies;
  let [below, came] = [0, []];
  run(game, 12, (g) => {
    came.push(...g.events.filter(({ type }) => type === 'dig').map(({ up }) => up));
    if (!e.under) return;
    below ||= e.hp;
    assert.equal(e.hp, below, 'something hit it under the ground');
  });
  assert.deepEqual(came, [false, true]);
  assert.ok(game.walls.every((w, i) => w.hp === at(1).walls[i].hp));
  assert.ok(outside(e.x, e.y) < -10 && e.hp < below, 'it is not inside the wall, or the core lets it be');
});

test('a digger walks through a gap like everyone else, and soldiers stop it before the wall', () => {
  const { x, y } = SECTIONS[5];
  const open = fight([devil('digger', x, y - 40)], (g) => g.walls.forEach((w) => { w.hp = 0; }));
  run(open, 6, (g) => assert.ok(!g.enemies[0].under));
  const slot = slotsOf('tower').find((i) => gap(SLOTS[i], SECTIONS[5]) < 25);
  const held = fight([devil('digger', x, y - 60)], (g) => { assert.ok(build(g, slot, 'barracks') && rally(g, slot, x, y - 30)); });
  held.troops.forEach((t) => { t.hp = t.life = 1e6; });
  run(held, 8);
  assert.ok(!held.enemies[0].under && outside(held.enemies[0].x, held.enemies[0].y) > 12);
});

test('the light of the tower dazzles a line of devils, and they take more damage in it', () => {
  const [slot] = slotsOf('light');
  const { x, y } = SLOTS[slot];
  const game = fight([devil('imp', x + 40, y - 40), devil('winged', x + 80, y - 80), devil('imp', x - 40, y - 40)], (g) => assert.ok(build(g, slot, 'light')));
  Object.assign(game.enemies[0], { left: 1, frozen: 99 });
  for (const e of game.enemies.slice(1)) Object.assign(e, { left: 2000, frozen: 99 });
  step(game);
  assert.deepEqual(game.enemies.map((e) => e.brittleLeft > 0), [true, true, false]);
});

test('the corsairs reach every gate of the town, but nothing in the air', () => {
  const [slot] = slotsOf('ship');
  for (const s of SECTIONS.filter(({ gate }) => gate)) {
    const game = fight([devil('imp', s.x, s.y - 12), devil('winged', s.x, s.y - 12)], (g) => assert.ok(build(g, slot, 'ship')));
    for (const e of game.enemies) e.frozen = 99;
    const [walker, flyer] = game.enemies;
    game.walls.forEach((w) => { w.hp = 0; }); // no guards
    run(game, 3);
    assert.ok(walker.hp < 1e9 && flyer.hp === 1e9, `gate at ${s.x},${s.y}`);
  }
});

const { checkAnnex } = await import('./annex.js');
checkAnnex();
