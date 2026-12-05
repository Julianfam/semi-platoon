import puppeteer from 'puppeteer-core';
const out = '/workspace/semi-platoon/capturas';
const ARGS = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'];
const BASE = process.env.BASE || 'file:///workspace/semi-platoon/dist/index.html';
const only = process.argv[2]; const errors = [];
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ARGS });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function open(w, h, qs) { const p = await browser.newPage(); await p.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: w < 700, hasTouch: w < 700 });
  p.on('pageerror', (e) => errors.push(`${w}: ${e.message}`)); p.on('console', (m) => { if (m.type() === 'error') errors.push(`${w} console: ${m.text()}`); });
  await p.goto(`${BASE}${BASE.includes('?') ? '&' : '?'}${qs}`, { waitUntil: 'load' }); await p.waitForFunction(() => !!window.__qa); await sleep(800); return p; }
const shot = async (p, n) => { await p.screenshot({ path: `${out}/v02_${n}.png` }); console.log('shot', n); };
if (!only || only === 'desk') {
  const p = await open(1280, 800, 'lang=en&collapsed=1');
  await p.evaluate(() => { __qa.speed(0); __qa.ff(10); }); await sleep(500); await shot(p, '01_map_overview_1280');
  await p.evaluate(() => { __qa.mv.focusOn(-1000, 300, __qa.mv.fitScale * 4.5); }); await sleep(400); await shot(p, '02_real_roads_west_1280');
  await p.evaluate(() => { const t = __qa.largest(); __qa.select(t.follower || t); __qa.focus(t, 40); }); await sleep(2500); await shot(p, '03_platoon_closeup_1280');
  await p.evaluate(() => __qa.view('chase')); await sleep(2500); await shot(p, '04_chase_behind_1280');
  await p.evaluate(() => __qa.chaseView('side')); await sleep(2500); await shot(p, '05_chase_side_1280');
  await p.evaluate(() => { __qa.view('map'); __qa.select(null); __qa.jump(); }); await p.waitForFunction(() => !__qa.jumping, { timeout: 240000 }); await sleep(400); await p.evaluate(() => __qa.speed(0));
  console.log('mega', await p.evaluate(() => ({ n: __qa.S.stats.megaChain, at: __qa.sim.nodes[__qa.S.mega.head.route.nodes[__qa.S.mega.head.ei]].name })));
  await sleep(600); await shot(p, '06_mega_70_zoom_1280');
  await p.evaluate(() => __qa.mv.fit()); await sleep(400); await shot(p, '07_mega_overview_1280');
  await p.evaluate(() => { __qa.view('chase'); __qa.chaseView('top'); }); await sleep(3000); await shot(p, '08_mega_chase_aerial_1280');
  await p.evaluate(() => __qa.chaseView('chase')); await sleep(2500); await shot(p, '09_mega_chase_behind_1280');
  await p.close();
}
if (!only || only === 'mobile') {
  const p = await open(390, 844, 'lang=es'); await p.evaluate(() => { __qa.speed(0); __qa.ff(8); }); await sleep(500); await shot(p, '10_mobile_es_390');
  await p.evaluate(() => { __qa.jump(); }); await sleep(1500); await shot(p, '11_mobile_jumping_390'); await p.waitForFunction(() => !__qa.jumping, { timeout: 240000 }); await p.evaluate(() => __qa.speed(0)); await sleep(600); await shot(p, '12_mobile_mega_390');
  await p.evaluate(() => __qa.view('chase')); await sleep(2500); await shot(p, '13_mobile_chase_390');
  await p.close();
}
await browser.close(); console.log('errors', JSON.stringify(errors));
