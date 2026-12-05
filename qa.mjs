import puppeteer from 'puppeteer-core';
import fs from 'fs';
const out = '/workspace/semi-platoon/capturas'; fs.mkdirSync(out, { recursive: true });
const ARGS = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'];
const BASE = process.env.BASE || 'file:///workspace/semi-platoon/dist/index.html';
const only = process.argv[2];
const errors = [];
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ARGS });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function open(w, h, qs) {
  const p = await browser.newPage(); await p.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: w < 700, hasTouch: w < 700 });
  p.on('pageerror', (e) => errors.push(`${w} ${qs}: ${e.message}`)); p.on('console', (m) => { if (m.type() === 'error') errors.push(`${w} console: ${m.text()}`); });
  await p.goto(`${BASE}?${qs}`, { waitUntil: 'load' }); await p.waitForFunction(() => !!window.__qa); await sleep(800); return p;
}
const shot = async (p, n) => { await p.screenshot({ path: `${out}/${n}.png` }); console.log('shot', n); };
if (!only || only === 'map') {
  const p = await open(1280, 800, 'lang=en'); await p.evaluate(() => { __qa.speed(0); __qa.ff(10); }); await sleep(600); await shot(p, '01_map_overview_1280');
  // platoon close-up
  await p.evaluate(() => { const t = __qa.largest(); __qa.select(t.follower); __qa.focus(t, 22); }); await sleep(2500); await shot(p, '02_platoon_closeup_map_1280');
  await p.evaluate(() => __qa.view('chase')); await sleep(2500); await shot(p, '03_platoon_chase_1280');
  await p.evaluate(() => __qa.chaseView('side')); await sleep(2500); await shot(p, '04_platoon_chase_side_1280');
  await p.close();
}
if (!only || only === 'mega') {
  const p = await open(1280, 800, 'lang=en&nopip=1'); await p.evaluate(() => { __qa.speed(0); __qa.ff(4); __qa.mega(); __qa.ff(50); }); await sleep(400);
  const info = await p.evaluate(() => ({ n: __qa.S.stats.megaChain, peak: __qa.S.mega.peak, at: __qa.S.mega.head && __qa.sim.nodes[__qa.S.mega.head.route.nodes[__qa.S.mega.head.ei]].name }));
  console.log('mega', info);
  await shot(p, '05_mega_overview_1280');
  await p.evaluate(() => { const t = __qa.S.mega.head; __qa.select(t); __qa.focus(t, 7); }); await sleep(600); await shot(p, '06_mega_zoom_1280');
  await p.evaluate(() => { __qa.view('chase'); __qa.chaseView('top'); }); await sleep(3000); await shot(p, '07_mega_chase_aerial_1280');
  await p.close();
}
if (!only || only === 'mobile') {
  const p = await open(390, 844, 'lang=es'); await p.evaluate(() => { __qa.speed(0); __qa.ff(8); }); await sleep(500); await shot(p, '08_mobile_es_390');
  await p.evaluate(() => { const t = __qa.largest(); __qa.select(t); __qa.focus(t, 10); }); await sleep(500); await shot(p, '09_mobile_selected_390');
  await p.evaluate(() => __qa.view('chase')); await sleep(2500); await shot(p, '11_mobile_chase_390');
  await p.evaluate(() => { __qa.view('map'); document.getElementById('bAbout').click(); }); await sleep(300); await shot(p, '10_mobile_about_390');
  await p.close();
}
await browser.close();
console.log('errors', JSON.stringify(errors, null, 1));
