// PROTOTYPE - NOT FOR PRODUCTION
// Paints the land of painter.js into two pictures beside this file. `npm start` first, then: node bake.mjs
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const { chromium } = createRequire(`${process.env.NODE_PATH ?? '/opt/node22/lib/node_modules'}/`)('playwright');
const browser = await chromium.launch();
await Promise.all([['hell', true], ['green', false]].map(async ([name, burnt]) => {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log(e.stack));
  await page.goto('http://localhost:8080/prototypes/conquest-concept/map/blank.html');
  const url = await page.evaluate(async (dead) => {
    const [{ paintLand }, { LAND1: M }] = await Promise.all([import('./painter.js'), import('./layout.js')]);
    const { x0, x1, y0, y1 } = M.painted;
    const c = Object.assign(document.createElement('canvas'), { width: (x1 - x0) * 2, height: (y1 - y0) * 2 });
    const g = c.getContext('2d'); g.setTransform(2, 0, 0, 2, -x0 * 2, -y0 * 2);
    paintLand(g, dead);
    return c.toDataURL('image/webp', 0.84);
  }, burnt);
  writeFileSync(new URL(`${name}.webp`, import.meta.url), Buffer.from(url.split(',')[1], 'base64'));
}));
await browser.close();
