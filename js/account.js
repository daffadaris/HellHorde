// The account: signing in with Google through Supabase, and keeping the profiles of this device and of the cloud the same.
// Nothing here touches the page or the storage by itself, so that the tests can take the place of both.

const KEPT = 'hellhorde-cloud'; // who is signed in, and what both sides looked like when they last agreed
const PROOF = 'hellhorde-proof'; // shows on the way back from Google that it was this tab that left
const PATIENCE = 15000; // ms for one request

const encoded = (bytes) => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
const sha = async (text) => encoded(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))));

/**
 * `kept` and `trip` are storages, for good and for one tab. `saves` reaches the profiles: `list`, `read(n)` gives a text or null,
 * `write(n, text)` is false when it did not work, `clear(n)`, and `when(n)` is the time of the last save or null.
 */
export function createAccount({ url, key, fetch, kept, trip, saves, now = Date.now }) {
  let state = { user: null, session: null, agreed: {} };
  try { state = { ...state, ...JSON.parse(kept.getItem(KEPT)) }; } catch { /* unreadable or blocked: signed out */ }
  const keep = () => { try { kept.setItem(KEPT, JSON.stringify(state)); } catch { /* until the page closes */ } };
  let clashes = [];
  let status = 'idle'; // 'idle', 'busy', 'saved' or 'failed'
  let running = null;
  let queued = null; // one more after it, for what changed meanwhile
  let renewing = null;

  async function ask(path, { method = 'GET', body, headers = {}, token } = {}) {
    const answer = await fetch(`${url}${path}`, {
      method, signal: AbortSignal.timeout(PATIENCE), cache: 'no-store',
      headers: { apikey: key, ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (!answer.ok) throw Object.assign(new Error(`${method} ${path.split('?')[0]}: ${answer.status}`), { status: answer.status });
    const text = await answer.text();
    return text ? JSON.parse(text) : null;
  }
  function welcome({ access_token, refresh_token, expires_in, user }) {
    if (user.id !== state.user?.id) state.agreed = {}; // somebody else: nothing is agreed with them yet
    state.user = { id: user.id, email: user.email ?? '' };
    state.session = { access: access_token, refresh: refresh_token, until: now() + expires_in * 1000 };
    keep();
  }
  async function token() {
    if (state.session.until - now() > 60000) return state.session.access;
    renewing ??= ask('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: state.session.refresh } })
      .then(welcome, (error) => {
        if (error.status >= 400 && error.status < 500 && error.status !== 429) { state.session = null; keep(); } // no longer valid: they have to sign in again
        throw error;
      }).finally(() => { renewing = null; });
    await renewing;
    return state.session.access;
  }
  const row = (n) => `/rest/v1/saves?user_id=eq.${state.user.id}&profile=eq.${n}`;
  const rows = async (path, options) => ask(path, { ...options, token: await token() });

  /** Brings what is here to the cloud, if nobody changed it there since. False when somebody did. */
  async function push(n, text, known) {
    const version = crypto.randomUUID();
    const at = saves.when(n) ?? now();
    const body = { version, data: text, saved_at: new Date(at).toISOString() };
    const headers = { Prefer: 'return=representation' };
    const only = `${row(n)}&version=eq.${known}&select=version`;
    let done;
    if (text === null) done = await rows(only, { method: 'DELETE', headers });
    else if (known) done = await rows(only, { method: 'PATCH', body, headers });
    else {
      try { done = await rows('/rest/v1/saves?select=version', { method: 'POST', body: { ...body, profile: n }, headers }); } catch (error) {
        if (error.status !== 409) throw error;
        done = []; // another device was faster
      }
    }
    if (!done.length) return false;
    if (text === null) delete state.agreed[n]; else state.agreed[n] = { version, mark: await sha(text) };
    keep();
    return true;
  }
  /** Puts what the cloud has in place of profile `n`, unless it was played while this was on its way. */
  function pull(n, before, { version, data }, mark, pulled) {
    if (saves.read(n) !== before) return;
    if (!saves.write(n, data)) throw new Error(`profile ${n} could not be kept here`);
    state.agreed[n] = { version, mark };
    keep();
    pulled(n); // at once: the page must not save its old progress over it
  }

  async function round(busy, pulled) {
    const found = [];
    let again = false;
    const there = new Map((await rows(`/rest/v1/saves?user_id=eq.${state.user.id}&select=profile,version`)).map((r) => [r.profile, r]));
    for (const n of saves.list) {
      const agreed = state.agreed[n];
      const text = saves.read(n);
      const changed = text === null ? Boolean(agreed) : agreed?.mark !== await sha(text);
      const cloud = there.get(n);
      const moved = cloud?.version !== agreed?.version;
      if (!changed && !moved) continue;
      if (!moved) { if (!await push(n, text, agreed?.version)) again = true; continue; }
      if (text === null && !cloud) { delete state.agreed[n]; keep(); continue; } // deleted on both sides
      const [full] = cloud ? await rows(`${row(n)}&select=version,data,saved_at`) : [];
      if (cloud && !full) { again = true; continue; } // deleted this very moment
      const mark = full && await sha(full.data);
      if (full && full.data === text) { state.agreed[n] = { version: full.version, mark }; keep(); continue; }
      if (!changed && full) { if (!busy(n)) pull(n, text, full, mark, pulled); continue; }
      found.push({ n, here: text, hereAt: saves.when(n), cloud: full?.data ?? null, cloudAt: full ? Date.parse(full.saved_at) : null, version: full?.version, mark });
    }
    clashes = found;
    return again;
  }

  const account = {
    /** `{ id, email }`, or null when nobody is signed in. */
    get user() { return state.session ? state.user : null; },
    get status() { return status; },
    /** Profiles that changed both here and in the cloud: `{ n, here, hereAt, cloud, cloudAt }`, a side that is null was deleted. */
    get clashes() { return clashes; },

    /** The address to go to for signing in; `back` is the page to return to. */
    async leave(back) {
      const proof = encoded(crypto.getRandomValues(new Uint8Array(48)));
      trip.setItem(PROOF, proof);
      return `${url}/auth/v1/authorize?${new URLSearchParams({ provider: 'google', redirect_to: back, code_challenge: await sha(proof), code_challenge_method: 's256' })}`;
    },
    /** Ends signing in with what the address of the page holds. True when it worked, false when it failed, null when nobody was signing in here. */
    async arrive(search) {
      const params = new URLSearchParams(search);
      let proof = null;
      try { proof = trip.getItem(PROOF); trip.removeItem(PROOF); } catch { /* storage blocked: nobody left from here */ }
      if (!proof || !(params.has('code') || params.has('error'))) return null;
      if (!params.has('code')) return false;
      try { welcome(await ask('/auth/v1/token?grant_type=pkce', { method: 'POST', body: { auth_code: params.get('code'), code_verifier: proof } })); return true; } catch { return false; }
    },
    /**
     * Makes both sides the same where only one of them changed, and lists the others in `clashes`. True when the cloud was reached.
     * `busy(n)` holds back a profile that is in the middle of a battle; `pulled(n)` is called the moment one was replaced.
     */
    sync(busy = () => false, pulled = () => {}) {
      if (!account.user) return Promise.resolve(false);
      if (running) return queued ??= running.then(() => { queued = null; return account.sync(busy, pulled); });
      running = (async () => {
        status = 'busy';
        try {
          for (let tries = 0; tries < 3 && await round(busy, pulled); tries++);
          status = 'saved';
          return true;
        } catch { status = 'failed'; return false; } finally { running = null; }
      })();
      return running;
    },
    /** Settles a clash: keeps the side `'here'` or `'cloud'` of profile `n`. The next sync does the rest. False when the cloud's could not be kept here. */
    settle(n, side) {
      const clash = clashes.find((c) => c.n === n);
      if (!clash) return true;
      const { cloud, version, mark } = clash;
      if (side === 'cloud') {
        if (cloud === null) saves.clear(n); else if (!saves.write(n, cloud)) return false;
        if (cloud === null) delete state.agreed[n]; else state.agreed[n] = { version, mark };
      } else if (version) state.agreed[n] = { version, mark: '' }; // looks as if only this side had changed
      else delete state.agreed[n];
      clashes = clashes.filter((c) => c !== clash);
      keep();
      return true;
    },
    /** Signs out on this device. The profiles stay here. */
    async signOut() {
      const { session } = state;
      state.session = null;
      clashes = [];
      status = 'idle';
      keep();
      if (session) await ask('/auth/v1/logout?scope=local', { method: 'POST', token: session.access }).catch(() => {}); // offline: it runs out by itself
    },
    /** Deletes the account and all it holds in the cloud. The profiles stay on this device. False when that failed. */
    async remove() {
      try { await rows('/rest/v1/rpc/delete_account', { method: 'POST', body: {} }); } catch { return false; }
      state = { user: null, session: null, agreed: {} };
      clashes = [];
      status = 'idle';
      keep();
      return true;
    },
  };
  return account;
}
