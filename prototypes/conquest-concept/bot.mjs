// PROTOTYPE - NOT FOR PRODUCTION
// Plays whole battles without a picture: node bot.mjs [battles] [style] [first seed]
import { C } from './config.js';
const put = (o, from) => { for (const [k, v] of Object.entries(from)) if (v && typeof v === 'object' && !Array.isArray(v)) put(o[k], v); else o[k] = v; };
if (globalThis.process?.env.SET) put(C, JSON.parse(process.env.SET)); // try other numbers without changing the file
const { GATES, NODES, SPOTS, STEP, anger, build, create, isGreen, priceOf, share, shut, step, upgrade } = await import('./sim.js');
const args = globalThis.process?.argv ?? []; // none in the browser, where a check lets the bot play the real page
const [battles, only, start] = [Number(args[2] ?? 4), args[3], Number(args[4] ?? 1)];
const front = (g) => { const f = NODES.filter((n) => g.side[n.i] && !n.town); return (s) => Math.min(...GATES.map((i, k) => (g.gates[k].hp > 0 ? Math.hypot(NODES[i].x - s.x, NODES[i].y - s.y) : 1e4))) + (f.length ? 0 : 0); };
const MIX = ['barracks', 'cannon', 'barracks', 'bolt', 'beam', 'barracks', 'frost'];
export const STYLES = {
  push(g) { // the free spot closest to hell, a mix of kinds, mines first
    const near = front(g);
    const mine = SPOTS.find((s) => s.place === 'mine' && !g.built[s.i] && isGreen(g, s.i));
    if (mine && g.built.filter(Boolean).length > 2) return build(g, mine.i, 'mine') || true;
    const free = SPOTS.filter((s) => s.place === 'tower' && !g.built[s.i] && isGreen(g, s.i)).sort((a, b) => near(a) - near(b))[0];
    const own = g.built.flatMap((b, i) => (b && b.kind !== 'mine' && b.level < 3 ? [i] : [])).sort((a, b) => near(SPOTS[a]) - near(SPOTS[b]))[0];
    const count = g.built.filter((b) => b && b.kind !== 'mine').length;
    if (free && (count < 4 || near(free) < 420) && !(own !== undefined && count % 3 === 2 && g.built[own].level < 2)) { const kind = MIX[count % MIX.length]; if (g.gold >= priceOf(kind)) build(g, free.i, kind); return; }
    if (own !== undefined) upgrade(g, own);
  },
  home(g) { // only the spots beside the town
    const free = SPOTS.find((s) => s.place === 'tower' && s.town && !g.built[s.i]);
    if (free) { const kind = MIX[g.built.filter(Boolean).length % MIX.length]; if (g.gold >= priceOf(kind)) build(g, free.i, kind); return; }
    const own = g.built.findIndex((b) => b && b.level < 3);
    if (own >= 0) upgrade(g, own);
  },
  guns(g) { // never a barracks
    const near = front(g);
    const free = SPOTS.filter((s) => s.place === 'tower' && !g.built[s.i] && isGreen(g, s.i)).sort((a, b) => near(a) - near(b))[0];
    const own = g.built.findIndex((b) => b && b.level < 3);
    if (free) { const kind = ['cannon', 'bolt', 'beam', 'frost'][g.built.filter(Boolean).length % 4]; if (g.gold >= priceOf(kind)) build(g, free.i, kind); } else if (own >= 0) upgrade(g, own);
  },
  men(g) { // nothing but barracks
    const near = front(g);
    const free = SPOTS.filter((s) => s.place === 'tower' && !g.built[s.i] && isGreen(g, s.i)).sort((a, b) => near(a) - near(b))[0];
    const own = g.built.findIndex((b) => b && b.level < 3);
    if (free) build(g, free.i, 'barracks'); else if (own >= 0) upgrade(g, own);
  },
  first(g) { // somebody new: looks up every 7 seconds and takes whatever is free
    if (Math.round(g.time) % 7) return;
    const free = SPOTS.filter((s) => !g.built[s.i] && isGreen(g, s.i));
    const pick = free[(Math.round(g.time) * 31) % (free.length || 1)];
    const own = g.built.findIndex((b) => b && b.kind !== 'mine' && b.level < 3);
    if (own >= 0 && Math.round(g.time) % 3 === 0) { upgrade(g, own); return; }
    if (pick) build(g, pick.i, pick.place === 'mine' ? 'mine' : MIX[Math.round(g.time / 7) % MIX.length]);
  },
  idle() {},
};
if (args[1]?.endsWith('bot.mjs')) for (const [name, play] of Object.entries(STYLES)) {
  if (only && !only.split(',').includes(name)) continue;
  for (let seed = start; seed < start + battles; seed++) {
    const g = create(seed);
    const line = []; const t0 = Date.now(); let most = 0; const gates = [];
    for (let n = 0; g.phase === 'play' && g.time < 1320; n++) {
      if (n % 30 === 0) play(g);
      step(g); for (const e of g.events) if (e.type === 'shut') gates.push((g.time / 60).toFixed(1)); g.events.length = 0; most = Math.max(most, g.devils.length);
      if (n % 3600 === 0) line.push(`${Math.round(share(g) * 100)}`);
    }
    console.log(name.padEnd(5), seed, g.phase.padEnd(4), `${(g.time / 60).toFixed(1)} min heart ${Math.round(g.heart)} land/2min ${line.join(' ')} gates ${gates.join(' ') || '-'} kills ${g.kills} fell ${g.lost} anger ${anger(g).toFixed(1)} most ${most} ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  }
}
