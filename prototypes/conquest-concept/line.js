// PROTOTYPE - NOT FOR PRODUCTION
// Roads as lines that a company can stand on in rows, and the ground that everybody keeps to.

/** A line through `points`, with how far along each of them lies. */
export function lineOf(points) {
  const p = points.filter((q, i) => !i || Math.hypot(q.x - points[i - 1].x, q.y - points[i - 1].y) > 0.5);
  if (p.length === 1) p.unshift({ x: p[0].x - 10, y: p[0].y });
  const s = [0];
  for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y));
  return { p, s, long: s.at(-1) };
}
function on(r, s) { // past its ends the line goes straight on
  let i = 0;
  while (i < r.p.length - 2 && r.s[i + 1] < s) i++;
  const t = (s - r.s[i]) / (r.s[i + 1] - r.s[i]);
  return [r.p[i].x + (r.p[i + 1].x - r.p[i].x) * t, r.p[i].y + (r.p[i + 1].y - r.p[i].y) * t];
}
/** The point `s` along the line and `off` to its right, and which way the line runs there. Bends are rounded. */
export function at(r, s, off = 0) {
  const [[a, b], [c, d], [x, y]] = [on(r, s - 7), on(r, s + 7), on(r, s)];
  const way = Math.atan2(d - b, c - a);
  return { x: x - Math.sin(way) * off, y: y + Math.cos(way) * off, way };
}
/** The same line, walked the other way. */
export const turned = (r) => lineOf([...r.p].reverse());

/** Where the roads are: for a place, the closest point in the middle of a road. */
export function groundOf(nodes, { x0, x1, y0, y1 }, size = 4, far = 44) {
  const [cols, rows] = [Math.ceil((x1 - x0) / size), Math.ceil((y1 - y0) / size)];
  const [px, py, pd] = [new Float32Array(cols * rows), new Float32Array(cols * rows), new Float32Array(cols * rows).fill(1e9)];
  for (const n of nodes) for (const m of n.next) {
    if (m < n.i) continue;
    const o = nodes[m]; const [dx, dy] = [o.x - n.x, o.y - n.y]; const l = dx * dx + dy * dy || 1;
    for (let j = Math.max(0, Math.floor((Math.min(n.y, o.y) - far - y0) / size)); j < Math.min(rows, (Math.max(n.y, o.y) + far - y0) / size); j++) for (let i = Math.max(0, Math.floor((Math.min(n.x, o.x) - far - x0) / size)); i < Math.min(cols, (Math.max(n.x, o.x) + far - x0) / size); i++) {
      const [x, y] = [x0 + (i + 0.5) * size, y0 + (j + 0.5) * size];
      const t = Math.max(0, Math.min(1, ((x - n.x) * dx + (y - n.y) * dy) / l));
      const [u, v] = [n.x + dx * t, n.y + dy * t]; const d = (u - x) ** 2 + (v - y) ** 2; const c = i + j * cols;
      if (d < pd[c]) [px[c], py[c], pd[c]] = [u, v, d];
    }
  }
  return (x, y) => { const c = Math.floor((x - x0) / size) + Math.floor((y - y0) / size) * cols; return pd[c] < 1e9 ? [px[c], py[c]] : null; };
}
