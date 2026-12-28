import test from 'node:test';
import assert from 'node:assert/strict';
import { ENEMIES, LAST_WAVE, MAP, SLOTS, gatesAt, slotsOf, waveGroups } from '../js/data.js';
import { STEP, build, clearOut, createGame, startWave, step, tear } from '../js/sim.js';

const [TOWER, NEXT, THIRD] = slotsOf('tower');
const { maw: { trick: GULP, reach: TONGUE }, widow: { trick: WEB, reach: THROW }, warlord: { trick: DRUM, reach: LOUD } } = ENEMIES;
const HP = 1e6;
const devil = (type, x, y) => ({ type, def: { takes: {}, ...ENEMIES[type], speed: 0 }, hp: HP, maxHp: HP, x, y, px: x, py: y, bridge: 0, over: false, under: false, wet: false, cooldown: 1e9, rhythm: 0, slow: 0, slowLeft: 0, frozen: 0, stun: 0, shove: 0, burn: 0, burnLeft: 0, brittle: 1, brittleLeft: 0, hurt: 0, aim: 0, left: 100, trick: ENEMIES[type].trick?.every ?? 0, wind: 0, rest: 0, haste: 0, hasteLeft: 0 });
/** A fight against just these, with towers that never shoot and soldiers that stay where they are put. */
function fight(enemies, setup = () => {}) {
  const game = createGame(1);
  game.gold = 1e5;
  setup(game);
  startWave(game);
  Object.assign(game, { queue: [], enemies, coreHp: 1e9 });
  return game;
}
/** One soldier of a Barracks who stands at x, y. */
function soldier(game, x, y) {
  const [man] = game.troops;
  game.troops = [man];
  return Object.assign(man, { x, y, hx: x, hy: y });
}
const barracks = (g) => assert.ok(build(g, THIRD, 'barracks'));
/** Runs until the trick is done or the time is up; `each` sees every step. Gives all events. */
function play(game, seconds, each = () => {}) {
  const seen = [];
  for (let t = 0; t < seconds && game.phase === 'fight'; t += STEP) { each(game); step(game); seen.push(...game.events); }
  return seen;
}
const { x: X, y: Y } = SLOTS[TOWER];

test('wave 10 brings a champion, only the last wave a boss, and the two have nothing in common', () => {
  for (let w = 1; w <= LAST_WAVE; w++) {
    const kings = waveGroups(w).filter((g) => ENEMIES[g.type].king);
    assert.equal(kings.length, w === 10 || w === LAST_WAVE ? 1 : 0, `wave ${w}`);
    for (const g of kings) assert.equal(Boolean(ENEMIES[g.type].trick), w === LAST_WAVE);
  }
  assert.ok(ENEMIES.tusker.size < ENEMIES.maw.size && MAP.id === 1 && gatesAt(LAST_WAVE, 'maw').length > 0);
});

test('Bellymaw swallows a soldier in reach of his tongue and heals from it', () => {
  const boss = devil('maw', X, Y);
  boss.hp = HP / 2;
  const game = fight([boss], barracks);
  soldier(game, X + TONGUE - 25, Y);
  const seen = play(game, GULP.every + GULP.winds + 0.5, (g) => { for (const t of g.troops) if (t.hp > 0) Object.assign(t, { hp: 30, x: X + TONGUE - 25, y: Y }); });
  assert.equal(seen.filter((e) => e.type === 'gulp').length, 1);
  assert.equal(game.troops.filter((t) => t.hp > 0).length, 0);
  assert.ok(boss.hp > HP / 2 + HP * GULP.heals * 0.9); // the soldier has struck him a little
});

test('whoever leaves while Bellymaw opens his mouth is safe, and he tries again later', () => {
  const boss = devil('maw', X, Y);
  const game = fight([boss], barracks);
  const man = soldier(game, X + 30, Y);
  const seen = play(game, GULP.every + GULP.winds + 0.5, () => { Object.assign(man, { hp: 30, x: X + (boss.wind > 0 ? TONGUE + 60 : 30), y: Y }); });
  assert.ok(seen.some((e) => e.type === 'wind') && !seen.some((e) => e.type === 'gulp'));
  assert.ok(man.hp > 0 && boss.trick > GULP.every - 1);
});

test('the Cinder Widow webs the nearest towers; three taps or some seconds set one free', () => {
  const boss = devil('widow', X, Y);
  const slots = [TOWER, NEXT, THIRD];
  const game = fight([boss], (g) => { for (const s of slots) assert.ok(build(g, s, 'bolt')); });
  const near = slotsOf('tower').filter((i) => game.built[i] && Math.hypot(SLOTS[i].x - X, SLOTS[i].y - Y) < THROW);
  const seen = play(game, WEB.every + WEB.winds + 0.2);
  const [{ at }] = seen.filter((e) => e.type === 'web');
  assert.equal(at.length, Math.min(WEB.count, near.length));
  assert.equal(at[0], TOWER);
  const shots = () => play(game, 1.5).filter((e) => e.type === 'fire' && e.from?.x === X).length;
  assert.equal(shots(), 0);
  for (let n = 0; n < WEB.taps; n++) assert.equal(tear(game, TOWER), true);
  assert.equal(tear(game, TOWER), false);
  assert.equal(game.built[TOWER].web, null);
  boss.trick = 1e9;
  play(game, WEB.lasts);
  assert.ok(slots.every((s) => !game.built[s].web));
});

test('the drum of the Warlord makes devils near him faster for a while, not those far off', () => {
  const boss = devil('warlord', X, Y);
  const [near, far] = [devil('imp', X + LOUD - 20, Y), devil('imp', X + LOUD + 40, Y)];
  const game = fight([boss, near, far]);
  const seen = play(game, DRUM.every + DRUM.winds + 0.2);
  assert.equal(seen.filter((e) => e.type === 'drum').length, 1);
  assert.ok(near.hasteLeft > 0 && near.haste === DRUM.haste && !(far.hasteLeft > 0) && !(boss.hasteLeft > 0));
  play(game, DRUM.lasts);
  assert.ok(near.hasteLeft <= 0);
});

test('ice stops a trick', () => {
  const boss = devil('warlord', X, Y);
  const game = fight([boss, devil('imp', X + 20, Y)]);
  const seen = play(game, DRUM.every * 2, () => { boss.frozen = 1; });
  assert.ok(!seen.some((e) => e.type === 'drum' || e.type === 'wind'));
});

test('a battle saved with a boss of before starts its wave again', () => {
  const game = createGame(1);
  assert.equal(clearOut(game), false);
  game.queue = [{ type: 'archfiend', count: 1, gap: 1, at: 0 }];
  assert.equal(clearOut(game), true);
});
