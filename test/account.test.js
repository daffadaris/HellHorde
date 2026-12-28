import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAccount } from '../js/account.js';
import { fakeCloud } from './fake-cloud.js';

const storage = () => { const all = new Map(); return { getItem: (k) => all.get(k) ?? null, setItem: (k, v) => all.set(k, v), removeItem: (k) => all.delete(k) }; };

/** A device with its own profiles. */
function device(cloud, profiles = {}) {
  const own = new Map(Object.entries(profiles).map(([n, text]) => [Number(n), text]));
  const clock = { now: 1e12 };
  const kept = storage();
  const parts = {
    url: 'https://cloud.test', key: 'public', fetch: cloud.fetch, kept, trip: storage(), now: () => clock.now,
    saves: { list: [1, 2, 3], read: (n) => own.get(n) ?? null, write: (n, text) => { own.set(n, text); return true; }, clear: (n) => own.delete(n), when: () => 5000 },
  };
  return { own, clock, parts, account: createAccount(parts) };
}
async function signIn({ account }) {
  await account.leave('https://game.test/');
  assert.equal(await account.arrive('?code=good'), true);
}
/** Two devices of one player that agree on profile 1. */
async function pair() {
  const cloud = fakeCloud();
  const [a, b] = [device(cloud, { 1: 'start' }), device(cloud)];
  await signIn(a);
  await a.account.sync();
  b.parts.kept.setItem('hellhorde-cloud', JSON.stringify({ ...JSON.parse(a.parts.kept.getItem('hellhorde-cloud')), agreed: {} })); // the same session, as the fake knows only one
  b.account = createAccount(b.parts);
  await b.account.sync();
  return { cloud, a, b };
}

test('the way to Google names this page and proves who left', async () => {
  const { account } = device(fakeCloud());
  const to = new URL(await account.leave('https://game.test/'));
  assert.equal(to.pathname, '/auth/v1/authorize');
  assert.equal(to.searchParams.get('provider'), 'google');
  assert.equal(to.searchParams.get('redirect_to'), 'https://game.test/');
  assert.equal(to.searchParams.get('code_challenge').length, 43);
});

test('a code nobody here asked for, a refusal and a bad code sign nobody in', async () => {
  const { account } = device(fakeCloud());
  assert.equal(await account.arrive('?code=good'), null);
  await account.leave('https://game.test/');
  assert.equal(await account.arrive('?error=access_denied'), false);
  await account.leave('https://game.test/');
  assert.equal(await account.arrive('?code=bad'), false);
  assert.equal(account.user, null);
  assert.equal(await account.sync(), false);
});

test('progress reaches a second device, and goes back', async () => {
  const { cloud, a, b } = await pair();
  assert.equal(b.own.get(1), 'start');
  b.own.set(1, 'further');
  await b.account.sync();
  assert.equal(cloud.rows.get(1).data, 'further');
  const pulled = [];
  await a.account.sync(undefined, (n) => pulled.push(n));
  assert.deepEqual([a.own.get(1), pulled], ['further', [1]]);
});

test('nothing is sent or fetched while nothing changed', async () => {
  const { cloud, a } = await pair();
  cloud.calls.length = 0;
  await a.account.sync();
  assert.deepEqual(cloud.calls, ['GET /rest/v1/saves']);
});

for (const [side, wanted] of [['here', 'mine'], ['cloud', 'theirs']]) {
  test(`played on both devices: nothing is lost until the player keeps ${side}`, async () => {
    const { cloud, a, b } = await pair();
    b.own.set(1, 'theirs');
    await b.account.sync();
    a.own.set(1, 'mine');
    await a.account.sync();
    assert.deepEqual([a.own.get(1), cloud.rows.get(1).data], ['mine', 'theirs']);
    const [clash] = a.account.clashes;
    assert.deepEqual([clash.n, clash.here, clash.cloud, clash.cloudAt], [1, 'mine', 'theirs', 5000]);
    assert.ok(a.account.settle(1, side));
    await a.account.sync();
    await b.account.sync();
    assert.deepEqual([a.own.get(1), cloud.rows.get(1).data, b.own.get(1), a.account.clashes.length], [wanted, wanted, wanted, 0]);
  });
}

test('a save that lands in the cloud in between is not overwritten', async () => {
  const { cloud, a } = await pair();
  a.own.set(1, 'mine');
  cloud.before = () => cloud.rows.set(1, { ...cloud.rows.get(1), version: 'other', data: 'theirs' });
  await a.account.sync();
  assert.equal(cloud.rows.get(1).data, 'theirs');
  assert.equal(a.account.clashes.length, 1);
});

test('a profile deleted on one device is not taken from the other without asking', async () => {
  const { cloud, a, b } = await pair();
  a.own.delete(1);
  await a.account.sync();
  assert.equal(cloud.rows.size, 0);
  await b.account.sync();
  assert.equal(b.own.get(1), 'start');
  assert.equal(b.account.clashes[0].cloud, null);
  b.account.settle(1, 'cloud');
  await b.account.sync();
  assert.deepEqual([b.own.has(1), cloud.rows.size], [false, 0]);
});

test('a battle under way is left alone', async () => {
  const { a, b } = await pair();
  b.own.set(1, 'further');
  await b.account.sync();
  await a.account.sync((n) => n === 1);
  assert.equal(a.own.get(1), 'start');
  await a.account.sync();
  assert.equal(a.own.get(1), 'further');
});

test('without a connection the progress stays and is sent later', async () => {
  const { cloud, a } = await pair();
  a.own.set(1, 'offline');
  cloud.down = true;
  assert.equal(await a.account.sync(), false);
  assert.deepEqual([a.account.status, a.account.user.id], ['failed', 'u1']);
  cloud.down = false;
  assert.equal(await a.account.sync(), true);
  assert.equal(cloud.rows.get(1).data, 'offline');
});

test('a change made during a sync goes out with the next', async () => {
  const { cloud, a } = await pair();
  a.own.set(1, 'one');
  const first = a.account.sync();
  cloud.before = () => a.own.set(1, 'two');
  await Promise.all([first, a.account.sync()]);
  assert.equal(cloud.rows.get(1).data, 'two');
});

test('a session is renewed in time, and one that ended signs out', async () => {
  const { cloud, a } = await pair();
  a.clock.now += 3600e3;
  assert.equal(await a.account.sync(), true);
  assert.ok(cloud.calls.includes('POST /auth/v1/token'));
  a.clock.now += 7200e3;
  cloud.valid = false;
  assert.equal(await a.account.sync(), false);
  assert.equal(a.account.user, null);
  assert.equal(a.own.get(1), 'start');
});

test('signing out and deleting the account keep the profiles of the device', async () => {
  const { cloud, a } = await pair();
  assert.equal(await a.account.remove(), true);
  assert.deepEqual([cloud.rows.size, a.account.user, a.own.get(1)], [0, null, 'start']);
  await signIn(a);
  await a.account.signOut();
  assert.deepEqual([a.account.user, a.own.get(1)], [null, 'start']);
});
