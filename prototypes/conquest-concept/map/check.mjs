// PROTOTYPE - NOT FOR PRODUCTION
// Says what overlaps or is cut off on the map of layout.js. `node check.mjs`; with `spots` it also looks for good places for towers.
globalThis.Path2D ??= class { addPath() {} };
const { MAP1: M } = await import('./layout.js');
const { HEIGHTS, RIVERS, ROOM, TAKEN, TRAILS, gap, seaAt, within } = await import('./painter.js');
const box = ([kind, x, y]) => { const [w, up, down] = ROOM[kind]; return [x - w, y - up, x + w, y + down]; };
const hit = (a, b) => Math.min(a[2] - b[0], b[2] - a[0], a[3] - b[1], b[3] - a[1]);
const { x0, x1, y0, y1 } = M.view;
const FARMS = M.farms.flatMap(([[x, y], f]) => [[x - 19, y - 30, x + 19, y + 7], ...f.map(([a, b, w, h]) => [a, b, a + w, b + h])]);
const edge = (b) => [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]], [(b[0] + b[2]) / 2, b[3]], [b[0], (b[1] + b[3]) / 2], [b[2], (b[1] + b[3]) / 2]];
const HILL = HEIGHTS.map((h) => [...h, h[0]]);
function faults(thing, others) {
  const [kind, x, y] = thing; const b = box(thing); const out = [];
  if (kind === 'spot') for (const o of others) if (o !== thing && o[0] !== 'bridge' && o[2] < y && hit([x - 20, y - 40, x + 20, y], box(o)) > 9) out.push(`its tower hides ${o[0]} ${Math.round((o[1] - 28) / 0.5675)},${Math.round((o[2] - 14) / 0.5675)}`);
  if (b[0] < x0 || b[1] < y0 || b[2] > x1 || b[3] > y1) out.push('leaves the picture');
  for (const o of others) if (o !== thing && hit(b, box(o)) > 0) out.push(`overlaps ${o[0]} ${Math.round(o[1])},${Math.round(o[2])} by ${hit(b, box(o)).toFixed(1)}`);
  if (FARMS.some((f) => hit(b, f) > 0)) out.push('overlaps a farm');
  if (kind !== 'bridge') {
    if (kind !== 'gold' && RIVERS.some((r) => Math.min(...edge([b[0], y - 8, b[2], b[3]]).map(([u, v]) => gap(u, v, r))) < 17)) out.push('stands in the river');
    if (b[3] > Math.min(...[b[0], x, b[2]].map(seaAt)) - 12) out.push('stands on the beach');
    if (HEIGHTS.some((h, i) => edge(b).some(([u, v]) => within(u, v, h) || within(u, v - 16, h) || gap(u, v, HILL[i]) < 3))) out.push('touches a cliff');
    if (kind !== 'gate' && kind !== 'outpost') { const d = Math.min(...edge([b[0], y - 6, b[2], b[3]]).map(([u, v]) => Math.min(...TRAILS.map((t) => gap(u, v, t))))); if (d < 13) out.push(`stands on the road (${d.toFixed(1)})`); const up = Math.min(...[[x, b[1]], [b[0] + 5, b[1]], [b[2] - 5, b[1]]].map(([u, v]) => Math.min(...TRAILS.map((t) => gap(u, v, t))))); if (kind !== 'spot' && up < 12) out.push('hides the road behind it'); }
  }
  return out;
}
if (process.argv[2] === 'spots') {
  const fixed = TAKEN.filter(([k]) => k !== 'spot'); const found = [];
  const square = (x, y) => M.areas.some(({ outpost: [u, v] }) => ((x - u) / 62) ** 2 + ((y - v - 6) / 46) ** 2 < 1);
  for (const [n, a] of M.areas.entries()) for (let k = 0; k < [4, 5, 5, 5][n]; k++) {
    let best = null;
    for (let y = y0 + 16; y < y1; y += 4) for (let x = x0 + 18; x < x1 - 17; x += 4) {
      let [near, d] = [0, 1e9]; M.areas.forEach(({ land }, i) => land.forEach(([u, v]) => { const l = Math.hypot(u - x, v - y); if (l < d) [near, d] = [i, l]; }));
      const road = Math.min(...TRAILS.map((t) => gap(x, y, t))); if (near !== n || road < 30 || road > 46 || square(x, y) || within(x, y, M.town.wall) || x < 340) continue;
      const t = ['spot', x, y]; if (faults(t, [...fixed, ...found]).length) continue;
      const apart = Math.min(150, ...found.map(([, u, v]) => Math.hypot(u - x, (v - y) * 1.2))); if (apart < 52) continue;
      const far = Math.hypot(x - a.outpost[0], y - a.outpost[1]);
      const score = far * (k < 3 ? 1 : 0.25) + road * 1.4 - Math.min(apart, 90) * (k < 3 ? 0.9 : 1.6);
      if (!best || score < best[0]) best = [score, t];
    }
    if (best) found.push(best[1]); else console.log('no place left in', a.name);
  }
  console.log(JSON.stringify(found.map(([, x, y]) => [Math.round((x - 28) / 0.5675), Math.round((y - 14) / 0.5675)])));
} else if (process.argv[2] === 'nudge') { // the nearest place without a fault for every spot
  const all = TAKEN.map((t) => [...t]); const spots = all.filter(([k]) => k === 'spot');
  for (let round = 0; round < 4; round++) for (const t of spots) {
    if (!faults(t, all).length) continue;
    const [, x, y] = t; const tries = []; for (let u = -30; u <= 30; u += 1.5) for (let v = -30; v <= 30; v += 1.5) tries.push([Math.hypot(u, v), x + u, y + v]);
    const best = tries.sort((a, b) => a[0] - b[0]).find(([, u, v]) => !faults(Object.assign(t, [t[0], u, v]), all).length); if (!best) { t[1] = x; t[2] = y; }
  }
  for (const t of spots) for (const f of faults(t, all)) console.log(Math.round((t[1] - 28) / 0.5675), Math.round((t[2] - 14) / 0.5675), f);
  console.log(JSON.stringify(spots.map(([, x, y]) => [Math.round((x - 28) / 0.5675), Math.round((y - 14) / 0.5675)])));
} else {
  FARMS.forEach((f, i) => FARMS.forEach((o, j) => { if (j > i && hit(f, o) > 0) console.log('farms overlap', i, j); }));
  const wall = [...M.town.wall, M.town.wall[0]]; let n = 0;
  for (const [x, y] of M.town.spots) { // the foot of a tower in the town, and the wall with all its height
    const foot = [[-21, 2], [-15, 9], [0, 12], [15, 9], [21, 2], [-15, -6], [15, -6]].map(([u, v]) => [x + u, y + v]);
    const near = Math.min(...foot.flatMap(([u, v]) => [0, 9, 18, 26].map((h) => gap(u, v + (v > M.town.middle[1] ? h : 0), wall)))) - 8;
    const tower = Math.min(...M.town.wall.flatMap(([a, b]) => foot.map(([u, v]) => Math.max(Math.abs(u - a) - 16, v - b - 7, b - 50 - v))));
    if (near < 0 || tower < 0) { n++; console.log('a tower in the town stands on the wall', Math.round((x - 28) / 0.5675), Math.round((y - 14) / 0.5675), near.toFixed(1), tower.toFixed(1)); }
  }
  for (const t of TAKEN) for (const f of faults(t, TAKEN)) { n++; console.log(t[0], Math.round((t[1] - 28) / 0.5675), Math.round((t[2] - 14) / 0.5675), f); }
  console.log(n ? `${n} faults` : `${TAKEN.length} things, nothing overlaps`);
}
