// A review sheet: node sheet.cjs <js/file.js> <export> <out.png> [seconds, for example 2,9,20] [size, 7 for the Zaratan and about 2.5 for a giant] [background color]
// The export is either `maker(k)`, which returns `draw(g, x, y, t)`, or a function `paint(g)` that draws once around 0, 0.
const { chromium } = require('playwright');
const [http, fs, path] = [require('http'), require('fs'), require('path')];

const [file, name, out, times = '2', size = '7', back = '#4db3cd'] = process.argv.slice(2);
if (!out) { console.error('usage: sheet.cjs <js/file.js> <export> <out.png> [seconds] [size] [background]'); process.exit(1); }
const root = process.cwd(); // run it from the root of the project
const types = { '.js': 'text/javascript', '.html': 'text/html' };
const server = http.createServer((q, r) => {
  if (q.url === '/') { r.writeHead(200, { 'content-type': 'text/html' }); r.end('<!doctype html><body style="margin:0"></body>'); return; }
  const at = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (!at.startsWith(root + path.sep)) { r.writeHead(403); r.end(); return; }
  fs.readFile(at, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(at)] ?? 'application/octet-stream' }); r.end(d); });
});
server.listen(0, '127.0.0.1', async () => {
  const browser = await chromium.launch();
  let failed = null;
  try {
    const seconds = times.split(',').map(Number);
    const [w, h] = [900, 700];
    const page = await browser.newPage({ viewport: { width: w * Math.min(2, seconds.length), height: h * Math.ceil(seconds.length / 2) } });
    page.on('pageerror', (e) => { failed ??= e; });
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.evaluate(async ({ file, name, seconds, size, back, w, h }) => {
      const make = (await import(`/${file}`))[name];
      const canvas = Object.assign(document.createElement('canvas'), { width: innerWidth, height: innerHeight });
      document.body.append(canvas);
      const g = canvas.getContext('2d');
      g.fillStyle = back; g.fillRect(0, 0, innerWidth, innerHeight);
      let made = null;
      try { made = make(8); } catch { /* it wants a canvas */ }
      const draw = typeof made === 'function' ? made : (q) => make(q);
      seconds.forEach((t, i) => {
        const [x, y] = [(i % 2) * w, Math.floor(i / 2) * h];
        for (const [u, v, k] of [[480, 420, size], [90, 90, size / 4.6], [220, 90, size / 7.8]]) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x + u, y + v); g.scale(k, k); draw(g, 0, 0, t); g.restore(); }
      });
    }, { file, name, seconds, size: Number(size), back, w, h });
    await page.screenshot({ path: out });
  } catch (e) { failed ??= e; }
  await browser.close();
  server.close();
  if (failed) { console.error(failed); process.exitCode = 1; } else console.log(out);
});
