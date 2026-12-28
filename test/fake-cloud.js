// Stands in for Supabase: just what js/account.js asks of it.
export function fakeCloud() {
  const cloud = { rows: new Map(), down: false, valid: true, calls: [], before: null };
  const answer = (status, body) => new Response(body === undefined ? null : JSON.stringify(body), { status });
  const session = (n) => ({ access_token: `access-${n}`, refresh_token: `refresh-${n}`, expires_in: 3600, user: { id: 'u1', email: 'player@example.com' } });
  let turn = 0;
  cloud.fetch = async (address, { method = 'GET', body, headers = {} } = {}) => {
    const { pathname, searchParams: q } = new URL(address);
    cloud.calls.push(`${method} ${pathname}`);
    if (cloud.down) throw new TypeError('no connection');
    const sent = body && JSON.parse(body);
    if (pathname === '/auth/v1/token') {
      if (q.get('grant_type') === 'pkce') return sent.auth_code === 'good' && sent.code_verifier ? answer(200, session(++turn)) : answer(400, {});
      return cloud.valid ? answer(200, session(++turn)) : answer(400, {});
    }
    if (pathname === '/auth/v1/logout') return answer(204);
    if (!Object.entries(headers).some(([name, value]) => name.toLowerCase() === 'authorization' && value === `Bearer access-${turn}`)) return answer(401, {});
    if (pathname === '/rest/v1/rpc/delete_account') { cloud.rows.clear(); return answer(204); }
    if (method !== 'GET') { cloud.before?.(); cloud.before = null; }
    if (method === 'POST') {
      if (cloud.rows.has(sent.profile)) return answer(409, {});
      cloud.rows.set(sent.profile, sent);
      return answer(201, [sent]);
    }
    const is = (name) => q.get(name)?.replace('eq.', '');
    const hit = [...cloud.rows.values()].filter((r) => (!is('profile') || r.profile === Number(is('profile'))) && (!is('version') || r.version === is('version')));
    if (method === 'PATCH') for (const r of hit) cloud.rows.set(r.profile, { ...r, ...sent });
    if (method === 'DELETE') for (const r of hit) cloud.rows.delete(r.profile);
    return answer(200, hit);
  };
  return cloud;
}
