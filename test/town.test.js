// The town buildings that the tech tree opens: for each the one thing that makes it worth building.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ENEMIES, HEROES, KINDS, SECTIONS, SLOTS, slotsOf } from '../js/data.js';
import { SOULS } from '../js/tech.js';
import { STEP, armsOf, build, cast, createGame, harvest, income, invite, manaCost, previewRoute, startWave, step, upgrade } from '../js/sim.js';
import { PORTALS } from '../js/data.js';

const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const run = (game, seconds, each = () => {}) => { for (let t = 0; t < seconds / STEP && game.phase === 'fight'; t++) { step(game); each(game); } };
const PLOTS = slotsOf('plot');
const [TOWER] = slotsOf('tower').filter((i) => SECTIONS.every((s) => gap(s, SLOTS[i]) > 90));
const [TRAP] = slotsOf('trap');
const lost = (e) => e.maxHp - e.hp;
const still = { frozen: 1e9 };

// Buildings as [kind, form], at full strength of the form or at level 1; then a fight with just the given devils.
function town(works, devils = [], more = () => {}) {
  const game = createGame(1);
  game.gold = 1e6;
  works.forEach(([kind, form], n) => {
    const slot = { tower: TOWER, trap: TRAP }[KINDS[kind].place] ?? PLOTS[n];
    assert.ok(build(game, slot, kind), kind);
    if (form) while (upgrade(game, slot, form));
  });
  more(game);
  startWave(game);
  run(game, 1);
  const [model] = game.enemies;
  Object.assign(game, { queue: [], fires: [], shots: [] });
  game.enemies = devils.map(({ type = 'imp', hp = 1e6, ...rest }) => {
    const { hp: _, takes = {}, ...traits } = ENEMIES[type];
    return { ...model, type, def: { ...model.def, takes, ...traits }, px: rest.x, py: rest.y, hp, maxHp: hp, cooldown: 0.5, ...rest };
  });
  return game;
}
const open = { ...SLOTS[TOWER], ...still };
const FAR = { x: 60, y: 60, ...still }; // keeps the wave going
const ROAD = previewRoute(createGame(1), 'imp', PORTALS[0]);

test('a Mage school makes spells cheaper and stronger, and the Echo hall casts them twice', () => {
  const smite = (works) => { const game = town(works, [{ ...open }]); game.mana = 100; assert.ok(cast(game, 'smite', open.x, open.y)); const paid = 100 - game.mana; run(game, 3); return [paid, lost(game.enemies[0])]; };
  const [plain, school, echo] = [smite([]), smite([['school']]), smite([['school', 'echo']])];
  assert.ok(school[0] < plain[0] && school[1] > plain[1]);
  const { might, echoes } = KINDS.school.forms.echo.steps[1];
  assert.ok(Math.abs(echo[1] / plain[1] - (1 + might) * (1 + echoes)) < 0.01, `${echo[1] / plain[1]}`);
});

test('a Watchtower lets towers and archers see further, until it falls', () => {
  const game = town([['bolt'], ['lookout']], [FAR]);
  const { range } = KINDS.bolt.steps[0];
  assert.ok(armsOf(game, game.built[TOWER]).range > range);
  game.built[PLOTS[1]].hp = 0.1;
  Object.assign(game.enemies[0], { ...SLOTS[PLOTS[1]], px: 0, py: 0, over: true, frozen: 0 });
  run(game, 4);
  assert.deepEqual([game.built[PLOTS[1]], armsOf(game, game.built[TOWER]).range], [null, range]);
});

test('Spotters mark the strongest devil, and only that one', () => {
  const game = town([['lookout', 'marker']], [{ ...open }, { ...open, hp: 2e6 }]);
  run(game, 0.5);
  game.mana = 100;
  cast(game, 'smite', open.x, open.y);
  run(game, 0.5);
  assert.ok(Math.abs(lost(game.enemies[1]) / lost(game.enemies[0]) - 1.5) < 0.01);
});

test('the Alarm bell doubles the pace of the towers when a wall falls', () => {
  const shots = (broken) => {
    const game = town([['bolt'], ['lookout', 'alarm']], [{ ...open, x: open.x + 30 }]);
    if (broken) { game.walls[0].hp = 1; const s = SECTIONS[0]; game.rocks.push({ section: 0, dmg: 99, x: s.x, y: s.y, in: 0.01 }); }
    let n = 0;
    run(game, 6, () => { n += game.events.filter((e) => e.type === 'fire').length; });
    return n;
  };
  assert.ok(shots(true) >= shots(false) * 1.8);
});

test('the Trap workshop: deeper pits, a crew that empties them, powder under all of them', () => {
  const room = (works) => { const game = town(works, [FAR]); return armsOf(game, game.built[TRAP]).room; };
  assert.ok(room([['spikes'], ['trapper']]) > room([['spikes']]));
  const crew = town([['spikes'], ['trapper', 'crew']], [FAR], () => {});
  crew.built[TRAP].full = 20;
  run(crew, 2);
  assert.ok(Math.abs(crew.built[TRAP].full - (20 - 2 * KINDS.trapper.forms.crew.steps[1].clears)) < 0.5);
  const at = { x: SLOTS[TRAP].x, y: SLOTS[TRAP].y };
  const powder = town([['tar'], ['trapper', 'powder']], [{ ...at, speed: 0 }, { x: at.x + 20, y: at.y, ...still }]);
  let bangs = 0;
  run(powder, 1, () => { bangs += powder.events.filter((e) => e.type === 'powder').length; });
  assert.ok(bangs === 1 && lost(powder.enemies[1]) > 50, `${bangs} bangs, ${lost(powder.enemies[1])}`);
});

test('every fifth shot under a Siege yard is a big one, and Thunder shots stun', () => {
  const hits = (works) => {
    const game = town(works, [{ ...open, x: open.x + 30 }]);
    game.built[TOWER].loads = 0;
    const [e] = game.enemies;
    const all = [];
    let was = e.hp;
    run(game, 8, () => { if (e.hp < was) all.push(Math.round(was - e.hp)); was = e.hp; });
    return [all.slice(0, 5), e.stun];
  };
  const { dmg } = KINDS.bolt.steps[0];
  const [five] = hits([['bolt'], ['siege']]);
  assert.deepEqual(five.map((n) => n > dmg * 1.5), [false, false, false, false, true]);
  assert.ok(hits([['bolt'], ['siege', 'thunderer']])[1] > -9);
});

test('a Soul temple draws more souls out of the dead, a Soul spring mana too', () => {
  const die = (works) => { const game = town(works, [FAR, ...Array.from({ length: 200 }, () => ({ ...open, hp: 0.001 }))]); Object.assign(game, { mana: 14, kills: 0, reaped: 0 }); cast(game, 'smite', open.x, open.y); run(game, 0.5); return [harvest(game), game.mana]; };
  const [plain, temple, spring] = [die([]), die([['temple']]), die([['temple', 'spring']])];
  assert.equal(plain[0], 200 * SOULS.perKill);
  assert.ok(temple[0] > plain[0] && Math.abs(temple[1] - plain[1]) < 0.01);
  assert.ok(spring[1] > plain[1] + 10);
});

test('the dragon burns the fullest road, and two riders burn two', () => {
  const mid = ROAD[Math.floor(ROAD.length * 0.3)];
  const crowd = Array.from({ length: 60 }, (_, i) => ({ ...ROAD[Math.floor(ROAD.length * 0.3) + (i % 12)], ...still }));
  const flight = (form) => { const game = town([['stable', form]], [...crowd, { ...open }]); let rides = []; run(game, 12, () => { rides.push(...game.events.filter((e) => e.type === 'ride')); }); return [rides, game]; };
  const [[first], game] = flight('cinder');
  assert.ok(first.at.some((p) => gap(p, mid) < 25));
  assert.ok(game.enemies.slice(0, 60).filter((e) => lost(e) > 0).length > 40 && lost(game.enemies[60]) === 0);
  const [none] = [town([['stable']], [{ ...open }])];
  let rides = 0;
  run(none, 15, () => { rides += none.events.filter((e) => e.type === 'ride').length; });
  assert.equal(rides, 0); // not for one little devil
});

test('the Tavern sends brawlers to the gates, who stay away once they fall and are back next wave', () => {
  const game = town([['tavern']], [FAR]);
  const { brawlers } = KINDS.tavern.steps[0];
  assert.equal(game.troops.length, brawlers);
  for (const t of game.troops) assert.ok(ROAD.length && Math.min(...PORTALS.flatMap((p) => previewRoute(game, 'imp', p)).map((q) => gap(q, t))) < 25);
  game.troops[0].hp = 0.01;
  Object.assign(game.enemies[0], { x: game.troops[0].x + 3, y: game.troops[0].y, frozen: 0, over: true });
  run(game, 20);
  assert.equal(game.troops.filter((t) => t.hp > 0).length, brawlers - 1);
  game.enemies = [];
  step(game);
  assert.deepEqual([game.phase, game.troops.filter((t) => t.hp > 0).length], ['build', brawlers]);
});

test('one hero sits at the table, the one who was asked, each with a way of their own', () => {
  const duel = (who, devils) => { const game = town([['tavern', 'heroes']], devils(createGame(1)), (g) => assert.ok(invite(g, PLOTS[0], who))); return game; };
  const calm = town([['tavern', 'heroes']], [FAR]);
  assert.deepEqual(calm.troops.map((t) => t.type), [Object.keys(HEROES)[0]]);
  assert.equal(invite(calm, PLOTS[0], 'nobody'), false);
  assert.ok(invite(calm, PLOTS[0], 'maiden'));
  assert.equal(calm.troops[0].type, 'slayer'); // the next wave
  const home = duel('slayer', () => [FAR]).troops[0];
  const by = (dx, rest = {}) => ({ x: home.x + dx, y: home.y, ...still, ...rest });
  const hunt = duel('slayer', () => [by(6), by(34, { type: 'brute', hp: 2e6 })]);
  run(hunt, 5);
  assert.ok(lost(hunt.enemies[1]) > 1000 && lost(hunt.enemies[1]) > lost(hunt.enemies[0]));
  const crowd = () => Array.from({ length: 12 }, (_, i) => by(5 + (i % 3), { frozen: 0, stun: 1e9 }));
  const hold = duel('maiden', crowd);
  run(hold, 2);
  assert.ok(hold.enemies.filter((e) => lost(e) > 0).length > 7);
  const brawl = duel('drunkard', () => crowd().map((e) => ({ ...e, x: 2 * home.x - e.x }))); // out in the open, the wall would stop them
  run(brawl, 2);
  assert.ok(brawl.enemies.filter((e) => gap(e, brawl.troops[0]) > 11).length > 8);
});

test('the Hall of the fallen brings back as ghosts who fell in the wave before', () => {
  const game = town([['barracks'], ['tavern', 'fallen']], [FAR], (g) => { g.fell = [{ x: 100, y: 100 }, { x: 120, y: 100 }]; });
  assert.equal(game.troops.filter((t) => t.type === 'ghost').length, 2);
  const [man] = game.troops.filter((t) => t.type === 'footman');
  man.hp = 0.01;
  Object.assign(game.enemies[0], { x: man.x + 3, y: man.y, frozen: 0 });
  run(game, 3);
  assert.equal(game.fell.length, 1);
});

test('the Betting house pays well after a clean wave and nothing after a breach', () => {
  const game = town([['treasury', 'bets']], [FAR]);
  game.gold = 300;
  const { interest, bets } = KINDS.treasury.forms.bets.steps[1];
  assert.equal(income(game).interest, Math.round(300 * interest * bets));
  game.walls[0].hp = 1;
  game.rocks.push({ section: 0, dmg: 99, x: 0, y: 0, in: 0.01 });
  run(game, 0.1);
  assert.equal(income(game).interest, 0);
  game.enemies = [];
  step(game);
  assert.ok(game.phase === 'build' && income(game).interest > 0); // the next bet
});

test('a spell charges everything beside a Rune forge for a while', () => {
  const dealt = (spell) => { const game = town([['bolt'], ['forge', 'runes']], [{ ...open, x: open.x + 30 }]); game.mana = 100; if (spell) assert.ok(cast(game, 'smite', 60, 60)); run(game, 4); return lost(game.enemies[0]); };
  assert.ok(Math.abs(dealt(true) / dealt(false) - 1 - KINDS.forge.forms.runes.steps[1].runs) < 0.15);
});

test('a saved run keeps its Tavern, heroes and all', () => {
  const game = createGame(1);
  game.gold = 1e6;
  build(game, PLOTS[0], 'tavern');
  while (upgrade(game, PLOTS[0], 'heroes'));
  invite(game, PLOTS[0], 'drunkard');
  const back = { ...createGame(), ...JSON.parse(JSON.stringify(game)) };
  assert.deepEqual(back.troops, game.troops);
  startWave(back);
  run(back, 5);
  assert.equal(back.troops.length, 1);
  assert.ok(manaCost(back, 'smite') > 0);
});
