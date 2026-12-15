// Renders the social preview image (src/assets/og.jpg, 1200×630) from the elevation drawing.
// Uses the built stylesheets and fonts, so it builds the site first. Run with `npm run og`.
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

import { startServer } from './serve.mjs';
import { UNITS, summary } from '../src/assets/js/data.js';
import { elevationSvg } from '../src/assets/js/elevation-svg.js';
import { formatNumber } from '../src/assets/js/format.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
execFileSync(process.execPath, [join(root, 'scripts', 'build.mjs')], { stdio: 'inherit' });

const stats = summary();
// The drawing without the level marks and most of the ground, so it is wide enough for the card.
const drawing = elevationSvg(UNITS, { interactive: false }).replace(/viewBox="[^"]*"/, 'viewBox="-0.9 -31.5 89.9 32.2"');
const html = `<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<link rel="stylesheet" href="assets/css/style.css">
<link rel="stylesheet" href="assets/css/drawings.css">
<style>
  html, body { margin: 0; width: 1200px; height: 630px; overflow: hidden; background: var(--paper); }
  .og { box-sizing: border-box; width: 1200px; height: 630px; display: grid; grid-template-columns: 410px minmax(0, 1fr); }
  .og-text { display: flex; flex-direction: column; padding: 62px 0 54px 64px; }
  .og-title { margin: 18px 0 0; font: 400 112px/0.9 var(--serif); letter-spacing: -0.015em; color: var(--ink); }
  .og-title em { color: var(--green); }
  .og-lead { margin: 26px 0 0; font: 400 20px/1.5 var(--sans); color: var(--ink-2); }
  .og-mark { margin: auto 0 0; font: 500 13px/1.7 var(--mono); letter-spacing: 0.12em; text-transform: uppercase; color: var(--muted); }
  .og-art { display: flex; flex-direction: column; padding: 70px 64px 40px 40px; }
  .og-facts { display: grid; grid-template-columns: repeat(3, auto); justify-content: end; gap: 0 36px; margin: 0; }
  .og-facts div { border-left: 1px solid var(--line-2); padding-left: 16px; }
  .og-facts dt { font: 500 12px/1.4 var(--mono); letter-spacing: 0.12em; text-transform: uppercase; color: var(--muted); }
  .og-facts dd { margin: 6px 0 0; font: 400 30px/1.1 var(--serif); color: var(--ink); }
  .og-drawing { margin: auto -30px 0 -40px; }
  .og-drawing svg { display: block; width: 100%; height: auto; }
</style>
</head>
<body>
<div class="og">
  <div class="og-text">
    <p class="eyebrow">Łódź, Bielniki</p>
    <h1 class="og-title">Kwartał<br><em>Lniany</em></h1>
    <p class="og-lead">Dwa budynki przy Parku Bielniki, dziedziniec bez samochodów i&nbsp;tramwaj dwie minuty od furtki.</p>
    <p class="og-mark">Wątek Development<br>projekt demonstracyjny</p>
  </div>
  <div class="og-art">
    <dl class="og-facts">
      <div><dt>Mieszkania</dt><dd>${stats.total}, od ${formatNumber(Math.floor(stats.minArea))} do ${formatNumber(Math.ceil(stats.maxArea))}&nbsp;m²</dd></div>
      <div><dt>Wolne</dt><dd>${stats.free}</dd></div>
      <div><dt>Oddanie</dt><dd>IV kw. 2027</dd></div>
    </dl>
    <div class="og-drawing">${drawing}</div>
  </div>
</div>
</body>
</html>`;

const server = await startServer({ root: join(root, 'dist') });
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? 'msedge', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto(base);
  await page.setContent(html.replace('<head>', `<head><base href="${base}">`), { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(root, 'src', 'assets', 'og.jpg'), type: 'jpeg', quality: 86 });
  console.log('Zapisano src/assets/og.jpg (1200×630).');
} finally {
  await browser.close();
  server.close();
}
