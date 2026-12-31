// PROTOTYPE - NOT FOR PRODUCTION
// Plays whole battles without a picture: node bot.mjs [battles] [style] [first seed]
globalThis.Path2D ??= class { addPath() {} }; // the map file paints too
const { C } = await import('./config.js');
const put = (o, from) => { for (const [k, v] of Object.entries(from)) if (v && typeof v === 'object' && !Array.isArray(v)) put(o[k], v); else o[k] = v; };
if (globalThis.process?.env.SET) put(C, JSON.parse(process.env.SET)); // try other numbers without changing the file
const { AREAS, SITES, SPOTS, STEP, TO, anger, build, canPay, cast, create, holds, open, priceOf, rally, ready, send, shut, step, upgrade } = await import('./sim.js');
const args = globalThis.process?.argv ?? []; // none in the browser, where a check lets the bot play the real page
const [battles, only, start] = [Number(args[2] ?? 4), args[3], Number(args[4] ?? 1)];
const goals = (g) => SITES.flatMap((_, s) => (open(g, s) && !g.sites[s].ours ? [s] : []));
const free = (g) => SPOTS.filter((s) => !g.built[s.i] && holds(g, s.area));
const towers = (g) => g.built.filter((b) => b && !C.mines[b.kind]);
const tryBuild = (g, i, kind) => canPay(g, priceOf(kind)) && build(g, i, kind);
/** The next thing to take: a gate that is open to you first. */
const next = (g) => goals(g).sort((a, b) => (SITES[b].kind === 'gate') - (SITES[a].kind === 'gate') || g.sites[a].max - g.sites[b].max)[0];
function sendAll(g, atLeast) { const s = next(g); const n = ready(g); if (s !== undefined && n.length >= atLeast) for (const _ of n) send(g, s); }
function help(g) { AREAS.forEach((_, a) => { if (g.sites[a].ours && g.sites[a].hp < 70 && !g.squads.some((q) => q.goal === a)) send(g, a); }); }
function spells(g) { // on the thickest crowd that can be seen
  for (const p of g.powers) {
    if (g.mana < 45) return;
    const e = g.devils.filter((d) => d.seen).map((d) => ({ d, n: g.devils.reduce((s, o) => s + (Math.hypot(o.x - d.x, o.y - d.y) < 34 ? 1 : 0), 0) })).sort((a, b) => b.n - a.n)[0];
    if (e?.n > 6) cast(g, p, e.d.x, e.d.y);
  }
}
const want = (g, mix) => { const have = (k) => towers(g).filter((b) => b.kind === k).length; const all = mix.filter((k) => Object.keys(C.also[k] ?? {}).every((r) => g[r] > 0 || g.built.some((b) => b?.kind === r))); return all.sort((a, b) => have(a) / mix.filter((k) => k === a).length - have(b) / mix.filter((k) => k === b).length)[0]; };
const front = (g) => { const s = next(g) ?? 0; return (p) => Math.hypot(p.x - SITES[s].x, p.y - SITES[s].y); };
const MIX = ['barracks', 'barracks', 'barracks', 'bolt', 'bolt', 'cannon', 'cannon', 'beam', 'frost'];
function grow(g, spots, mix) { // builds close to the front, and makes every third thing better
  const near = front(g);
  const mine = spots.find((s) => s.place === 'mine');
  if (mine && towers(g).length > 2) { tryBuild(g, mine.i, mine.good); return; }
  const spot = spots.filter((s) => s.place === 'tower').sort((a, b) => near(a) - near(b))[0];
  const own = g.built.flatMap((b, i) => (b && !C.mines[b.kind] && b.level < 3 && Object.keys(priceOf(b.kind, b.level + 1)).every((r) => r === 'gold' || g[r] > 0) ? [i] : [])).sort((a, b) => g.built[a].level - g.built[b].level || near(SPOTS[a]) - near(SPOTS[b]))[0];
  const kind = want(g, mix);
  if (spot && (towers(g).length < 5 || near(spot) < 190) && !(own !== undefined && towers(g).length % 4 === 3 && g.built[own].level < 2)) tryBuild(g, spot.i, kind);
  else if (own !== undefined) upgrade(g, own);
}
export const STYLES = {
  push(g) { grow(g, free(g), MIX); help(g); spells(g); sendAll(g, rally(g) === null ? 2 : 4); },
  first(g) { // somebody new: looks up every 7 seconds, builds whatever fits, taps now and then
    if (Math.round(g.time) % 7) return;
    const n = Math.round(g.time / 7);
    const list = free(g);
    const own = g.built.findIndex((b) => b && !C.mines[b.kind] && b.level < 3);
    if (own >= 0 && n % 3 === 0) upgrade(g, own);
    else if (list.length) { const s = list[(n * 31) % list.length]; tryBuild(g, s.i, s.place === 'mine' ? s.good : MIX[(n * 5) % MIX.length]); }
    const s = goals(g); if (s.length) for (let i = 0; i < 2; i++) send(g, s[n % s.length]);
    if (n % 3 === 0) spells(g);
  },
  wait(g) { grow(g, free(g), MIX); }, // builds well, but never taps an outpost and has no powers
  home(g) { grow(g, free(g).filter((s) => s.area < 0), MIX); }, // only inside the town
  guns(g) { grow(g, free(g), ['bolt', 'bolt', 'cannon', 'beam', 'frost']); help(g); spells(g); sendAll(g, 2); }, // never a Barracks
  men(g) { grow(g, free(g), ['barracks']); help(g); spells(g); sendAll(g, 3); }, // nothing else
  idle() {},
};
if (args[1]?.endsWith('bot.mjs')) for (const [name, play] of Object.entries(STYLES)) {
  if (only && !only.split(',').includes(name)) continue;
  for (let seed = start; seed < start + battles; seed++) {
    const g = create(seed, name === 'push' ? [['meteor', 'freeze'], ['smite', 'blessing'], ['knights', 'dragon']][seed % 3] : undefined);
    const log = []; const t0 = Date.now(); let most = 0; let men = 0;
    const note = (what) => log.push(`${what}@${(g.time / 60).toFixed(1)}`);
    for (let n = 0; g.phase === 'play' && g.time < 1500; n++) {
      if (n % 30 === 0) play(g);
      step(g);
      for (const e of g.events) { if (e.type === 'taken') note(['Fork', 'North', 'South', 'Heights'][e.a]); if (e.type === 'retaken') note(`LOST${e.a}`); if (e.type === 'shut') note('gate'); }
      g.events.length = 0; most = Math.max(most, g.devils.length); men = Math.max(men, g.troops.length);
    }
    console.log(name.padEnd(5), seed, g.phase.padEnd(4), `${(g.time / 60).toFixed(1)} min heart ${Math.round(g.heart)} | ${log.join(' ')} | kills ${g.kills} towers ${towers(g).length} fell ${g.lost} anger ${anger(g).toFixed(1)} most ${most}/${men} left ${Math.round(g.gold)}g ${g.iron}i ${g.crystal}c ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  }
}
