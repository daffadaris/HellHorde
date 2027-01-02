// Conquest (prototypes/conquest-concept) draws and plays with files from js/. These tests fail when a change to js/ would stop it from starting.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const CONQUEST = '../prototypes/conquest-concept/';
const MINUTE = 60; // long enough for a company to march, a tower to shoot and a power to fall

test('Conquest finds everything it asks of the game files, up to the point where it needs a page', async () => {
  // Without a page its start ends at the first use of `document`. A name or file that is gone from js/ ends it sooner, with another error.
  const end = await import(`${CONQUEST}main.js`).then(() => null, (error) => error);
  assert.match(String(end), /^ReferenceError: document is not defined/);
});

test('Conquest plays a minute of battle with the devils, soldiers, towers and powers of the game', async () => {
  const { POWER_LIST, SITES, SPOTS, STEP, TOWERS, build, cast, create, holds, order, step } = await import(`${CONQUEST}sim.js`);
  for (let i = 0; i < POWER_LIST.length; i += 2) {
    const game = create(1, POWER_LIST.slice(i, i + 2));
    Object.assign(game, { gold: 1e6, iron: 1e6, crystal: 1e6 });
    const kinds = TOWERS.slice(i % TOWERS.length);
    SPOTS.filter((s) => s.place === 'tower' && holds(game, s.area)).slice(0, kinds.length).forEach((s, n) => assert.ok(build(game, s.i, kinds[n]), kinds[n]));
    assert.ok(order(game, game.companies[0], SITES[0].x, SITES[0].y), 'the company does not go');
    for (let t = 0; t < MINUTE / STEP; t++) {
      step(game);
      if (t === Math.round(MINUTE / STEP / 2)) for (const p of game.powers) { game.mana = 1e6; assert.ok(cast(game, p, SITES[0].x, SITES[0].y + 20), `${p} does not fall`); }
    }
    assert.ok(game.kills > 0, 'nothing was defeated');
    assert.ok(Number.isFinite(game.heart) && game.devils.every((d) => Number.isFinite(d.x + d.y + d.hp)), 'a number went missing');
  }
});

/** A battle with the company of the town and, with `barracks`, those of the Barracks in the town. No devil is on the map. */
async function emptyLand(barracks = false) {
  const sim = await import(`${CONQUEST}sim.js`);
  const game = sim.create(1);
  game.devils.length = 0; game.gold = 1e6;
  if (barracks) sim.SPOTS.filter((s) => s.place === 'tower' && s.area < 0).forEach((s) => assert.ok(sim.build(game, s.i, 'barracks')));
  const run = (seconds, each = () => {}) => { for (let t = 0; t < seconds / sim.STEP; t++) { sim.step(game); each(); } };
  return { sim, game, run, foot: sim.NODES[sim.SITES[0].foot] };
}
const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('a company of Conquest goes where it is sent, stays there in rows, and comes back when told', async () => {
  const { sim, game, run, foot } = await emptyLand();
  const [company] = game.companies; const home = sim.middleOf(company);
  const calm = () => { game.devils.length = 0; };
  for (const goal of [foot, home]) {
    assert.ok(sim.order(game, company, goal.x, goal.y));
    run(25, calm);
    assert.ok(apart(sim.middleOf(company), goal) < 20, `it stands ${Math.round(apart(sim.middleOf(company), goal))} away`);
    for (const a of company.men) for (const b of company.men) assert.ok(a === b || apart(a, b) > 5, 'two men stand on each other');
  }
});

test('each Barracks of Conquest raises one company with a number of its own, and six companies are the most', async () => {
  const { sim, game, run } = await emptyLand(true);
  run(3);
  assert.deepEqual(game.companies.map((c) => c.no), [1, 2, 3, 4]);
  sim.AREAS.forEach((_, a) => { game.sites[a].ours = true; });
  sim.SPOTS.filter((s) => s.place === 'tower').forEach((s) => sim.build(game, s.i, 'barracks'));
  run(3);
  assert.equal(game.companies.length, 6);
  for (const a of game.companies) for (const b of game.companies) assert.ok(a === b || a.no !== b.no);
});

test('no more than two small devils of Conquest fight one man, and nobody on foot gets past a company that holds the road', async () => {
  const { sim, game, run } = await emptyLand();
  const { MAP1 } = await import(`${CONQUEST}map/layout.js`);
  const [company] = game.companies; const [x, y] = MAP1.bridges.reduce((p, q) => (q[0] < p[0] ? q : p)); // the bridge to the town, where all roads meet
  assert.ok(sim.order(game, company, x, y)); run(25, () => { game.devils.length = 0; });
  const TOUGH = 1e6; // nobody falls, so the line stays whole
  for (const man of company.men) man.hp = TOUGH;
  for (let i = 0; i < 40; i++) { const e = sim.spawn(game, sim.AREAS.length, 'imp', false); e.hp = e.max = TOUGH; }
  let met = 0;
  run(40, () => {
    const on = new Map(); for (const e of game.devils) if (e.busy && e.foe) on.set(e.foe, (on.get(e.foe) ?? 0) + 1);
    for (const n of on.values()) assert.ok(n <= 2, `${n} devils fight one man`);
    met = Math.max(met, on.size);
  });
  assert.ok(met > 1, 'the devils never met the company');
  const imps = game.devils.filter((e) => e.hp > TOUGH / 2); const from = sim.middleOf(company);
  assert.ok(imps.every((e) => e.x > from.x - 30), 'a devil got past the line');
  assert.equal(game.heart, 100);
});

test('men who fell come again from home, and a company that is gone gathers there', async () => {
  const { sim, game, run, foot } = await emptyLand();
  const [company] = game.companies; const calm = () => { game.devils.length = 0; };
  sim.order(game, company, foot.x, foot.y); run(25, calm);
  company.men[0].hp = 0; run(40, calm);
  assert.equal(company.men.length, sim.strength(game, company)); assert.ok(company.men.every((t) => apart(t, foot) < 40), 'the new man never arrived');
  for (const t of company.men) t.hp = 0;
  run(60, calm);
  assert.equal(company.men.length, sim.strength(game, company)); assert.ok(company.men.every((t) => apart(t, foot) > 60), 'they gather at the front');
});
