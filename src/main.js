import * as sim from './sim.js';
import { S, MODEL, nodes, chainOf, posOf, PALETTE, MEGA_COLOR, MEGA_TOTAL } from './sim.js';
import { MapView } from './map.js';
import { ChaseView } from './chase.js';
import { STR, ABOUT } from './i18n.js';

const $ = (id) => document.getElementById(id);
const q = new URLSearchParams(location.search);
let lang = window.__mmLang || 'en';
const T = (k) => (STR[lang] && STR[lang][k]) || STR.en[k] || k;
function applyLang() {
  document.documentElement.lang = lang; document.title = lang === 'es' ? 'Red de Pelotones de Semis — Micro Mundos' : 'Semi Platoon Network — Tiny Worlds';
  document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = T(el.dataset.t); });
  $('aBody').innerHTML = ABOUT[lang]; buildSpeeds(); refreshInfo(true); const hb = document.getElementById('hubBack'); if (hb) hb.textContent = lang === 'en' ? '⌂ Menu' : '⌂ Menú';
}

// ---- sim setup ----
sim.setSeed(+(q.get('seed') || 20261109));
sim.init(+(q.get('density') || 300));
sim.advance(0.5);
const mapCanvas = $('map'); const mv = new MapView(mapCanvas);
const chase = new ChaseView($('chase'), $('tlabels'));
let view = 'map', pip = false; const isMobile = () => innerWidth < 700 || innerHeight < 500;

function resize() {
  mv.resize(innerWidth, innerHeight, Math.min(2, devicePixelRatio || 1));
  const cw = $('chaseWrap'); chase.resize(cw.clientWidth || innerWidth, cw.clientHeight || innerHeight);
}
addEventListener('resize', resize); resize();

// ---- speeds ----
const SPEEDS = [{ h: 0, l: '⏸' }, { h: 5 / 60, l: '5 min/s' }, { h: 20 / 60, l: '20 min/s' }, { h: 1, l: '1 h/s' }, { h: 3, l: '3 h/s' }];
let speedIdx = 2;
function buildSpeeds() { const box = $('speeds'); box.innerHTML = ''; SPEEDS.forEach((s, i) => { const b = document.createElement('button'); b.textContent = s.l; b.title = i === 0 ? T('pause') : s.l; b.className = i === speedIdx ? 'on' : ''; b.onclick = () => { speedIdx = i; buildSpeeds(); }; box.appendChild(b); }); }

// ---- controls ----
$('pToggle').onclick = () => $('panel').classList.toggle('collapsed');
if (!isMobile() && !q.get('collapsed')) $('panel').classList.remove('collapsed');
$('dens').oninput = (e) => { S.density = +e.target.value; $('densV').textContent = S.density; }; $('dens').value = S.density; $('densV').textContent = S.density;
$('mega').onchange = (e) => { if (e.target.checked) { sim.startMega(); select(S.mega.head); } else { sim.stopMega(); if (sel && sel.mega) select(null); } };
$('lbl').onchange = (e) => (mv.labels = e.target.checked); $('flw').onchange = (e) => (mv.flow = e.target.checked);
$('bReset').onclick = () => { const d = S.density; sim.init(d); sim.advance(0.5); $('mega').checked = false; select(null); mv.fit(); };
$('bLang').onclick = () => { lang = lang === 'en' ? 'es' : 'en'; try { localStorage.setItem('mm_lang', lang); } catch (e) {} const u = new URL(location.href); u.searchParams.set('lang', lang); history.replaceState(null, '', u); applyLang(); };
$('bAbout').onclick = () => $('about').classList.remove('hidden'); $('aClose').onclick = () => $('about').classList.add('hidden');
$('about').onclick = (e) => { if (e.target.id === 'about') $('about').classList.add('hidden'); };
$('vMap').onclick = () => setView('map'); $('vChase').onclick = () => setView('chase');
document.querySelectorAll('#chaseBar button').forEach((b) => (b.onclick = () => { document.querySelectorAll('#chaseBar button').forEach((x) => x.classList.toggle('on', x === b)); chase.setView(b.dataset.v); }));
$('bJump').onclick = () => jumpMega();
$('megaBadge').onclick = () => { if (!S.mega || !S.mega.head) { jumpMega(); return; } watchMega(); };

function setView(v) {
  view = v; document.body.classList.toggle('in3d', v === 'chase'); $('vMap').classList.toggle('on', v === 'map'); $('vChase').classList.toggle('on', v === 'chase');
  const cw = $('chaseWrap');
  if (v === 'chase') { chase.init(); cw.classList.remove('hidden', 'pip'); $('panel').classList.add('collapsed'); }
  else { if (pip && sel && !isMobile()) { chase.init(); cw.classList.remove('hidden'); cw.classList.add('pip'); } else cw.classList.add('hidden'); }
  requestAnimationFrame(resize);
}

// ---- selection & info ----
let sel = null;
function select(tr) { sel = tr; document.body.classList.toggle('sel', !!tr); mv.sel = tr; chase.selRef = tr; pip = !!tr && !isMobile() && !q.get('nopip'); if (!tr) mv.follow = false; setView(view); refreshInfo(true); }
const fmt = (n, d = 0) => n.toLocaleString(lang === 'es' ? 'es-CO' : 'en-US', { maximumFractionDigits: d, minimumFractionDigits: d });
function remaining(tr) { let d = -tr.t; for (let i = tr.ei; i < tr.route.lens.length; i++) d += tr.route.lens[i]; return Math.max(0, d); }
let lastInfo = 0;
function refreshInfo(force) {
  const el = $('info');
  if (!sel) { el.classList.add('hidden'); return; }
  el.classList.remove('hidden');
  const now = performance.now(); if (!force && now - lastInfo < 250) return; lastInfo = now;
  const tr = sel; const ch = chainOf(tr); const n = ch.length; const col = tr.mega ? MEGA_COLOR : tr.pid > 0 && n > 1 ? PALETTE[tr.pid % PALETTE.length] : '#9fb0c8';
  const roleKey = tr.state === 'charge' || (ch[0] && ch[0].state === 'charge') ? 'role_charge' : tr.state === 'wait' || (ch[0] && ch[0].state === 'wait') ? 'role_wait' : tr.state === 'queue' ? 'role_queue' : 'role_' + tr.role;
  const soc = tr.soc / MODEL.capKwh; const platSave = n > 1 ? ch.reduce((s, m) => s + m.save, 0) / n : 0;
  const gapRow = tr.target && tr.gap != null ? `<span>${T('gapClose')}</span><b>${fmt(tr.gap, 1)} mi</b>` : '';
  el.innerHTML = `<button class="x" id="iClose">✕</button><h3><i class="sw" style="background:${col}"></i>SEMI-${String(tr.id).padStart(4, '0')}${tr.mega ? ' ★' : ''}</h3>
  <div class="role">${T(roleKey)}${n > 1 ? ` · ${T('platoon')}: ${n} ${T('trucksN')} · ${T('pos')} ${ch.indexOf(tr) + 1}/${n}` : ''}</div>
  <div class="g"><span>${T('from')}</span><b>${nodes[tr.origin].name}</b><span>${T('to')}</span><b>${nodes[tr.dest].name}</b>
  <span>${T('spd')}</span><b>${fmt(tr.v, 0)} mph</b><span>${T('remaining')}</span><b>${fmt(remaining(tr), 0)} mi</b>
  <span>${T('savingNow')}</span><b style="color:#7dffb2">${tr.save ? '−' + Math.round(tr.save * 100) + '%' : '0%'}${n > 1 ? ` <small style="color:#93a3bd">(${T('platoon')} −${fmt(platSave * 100, 1)}%)</small>` : ''}</b>
  <span>${T('tripSaved')}</span><b>${fmt(tr.saved, 1)} kWh</b>${gapRow}
  <span>${T('battery')}</span><b>${Math.round(soc * 100)}% · ${fmt(tr.soc, 0)} kWh</b></div>
  <div class="bat"><i style="width:${Math.round(soc * 100)}%"></i></div>
  <div class="btns"><button id="iFollow">${mv.follow ? T('unfollow') : T('follow')}</button><button id="iChase" class="pri">${T('chase')} ▶</button></div>`;
  { const h = el.offsetHeight; if (h > 0) document.documentElement.style.setProperty('--infoH', h + 'px'); } // lets the mobile Controls chip sit above the card
  $('iClose').onclick = () => select(null);
  $('iFollow').onclick = () => { mv.follow = !mv.follow; if (mv.follow && mv.scale < mv.fitScale * 4) mv.scale = mv.fitScale * 6; refreshInfo(true); };
  $('iChase').onclick = () => setView('chase');
}

// ---- pointer input on map ----
const pts = new Map(); let downAt = null, moved = 0, pinchD = 0;
mapCanvas.addEventListener('pointerdown', (e) => { mapCanvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); downAt = [e.clientX, e.clientY]; moved = 0; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinchD = Math.hypot(a[0] - b[0], a[1] - b[1]); } hideTip(); });
mapCanvas.addEventListener('pointermove', (e) => {
  if (!pts.has(e.pointerId)) return; const prev = pts.get(e.pointerId); const cur = [e.clientX, e.clientY]; pts.set(e.pointerId, cur);
  if (pts.size === 1) { mv.pan(cur[0] - prev[0], cur[1] - prev[1]); moved += Math.abs(cur[0] - prev[0]) + Math.abs(cur[1] - prev[1]); if (moved > 6) mv.follow = false; }
  else if (pts.size === 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinchD) mv.zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, d / pinchD); pinchD = d; moved += 10; }
});
const up = (e) => { if (pts.size === 1 && moved < 6 && downAt) { const t = mv.pick(e.clientX, e.clientY); select(t); } pts.delete(e.pointerId); if (pts.size < 2) pinchD = 0; };
mapCanvas.addEventListener('pointerup', up); mapCanvas.addEventListener('pointercancel', (e) => pts.delete(e.pointerId));
mapCanvas.addEventListener('wheel', (e) => { e.preventDefault(); mv.zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015)); hideTip(); }, { passive: false });
addEventListener('keydown', (e) => { if (e.key === ' ') { speedIdx = speedIdx ? 0 : 2; buildSpeeds(); } if (e.key === 'Escape') { select(null); $('about').classList.add('hidden'); $('panel').classList.add('collapsed'); } });
let tipHidden = false; function hideTip() { if (tipHidden) return; tipHidden = true; $('tip').style.opacity = 0; }
setTimeout(hideTip, 9000);

// ---- HUD ----
let lastHud = 0;
function hud() {
  const st = S.stats; const tot = S.tot; const pct = tot.saved / Math.max(1e-9, tot.saved + tot.used);
  $('hTrucks').textContent = fmt(st.road); $('hPlat').textContent = fmt(st.plat); $('hLargest').textContent = fmt(st.largest);
  $('hSaved').textContent = tot.saved > 9999 ? fmt(tot.saved / 1000, 1) + ' MWh' : fmt(tot.saved, 0) + ' kWh';
  $('hPct').textContent = fmt(pct * 100, 1) + '%';
  const co2 = tot.saved * MODEL.gridKgPerKwh; $('hCo2').textContent = co2 > 999 ? fmt(co2 / 1000, 1) + ' t' : fmt(co2, 0) + ' kg';
  $('hGal').textContent = fmt(tot.gal, 0) + ' gal'; $('hShare').textContent = fmt((tot.platMiles / Math.max(1, tot.miles)) * 100, 0) + '%';
  const day = Math.floor(S.time / 24) + 1, hh = Math.floor(S.time % 24), mm = Math.floor((S.time * 60) % 60);
  $('hClock').textContent = `${T('day')} ${day} · ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  const mb = $('megaBadge');
  if (S.mega) { const M = S.mega; const n = st.megaChain;
    const txt = M.head ? (n > 1 || M.head.state !== 'queue' ? `★ ${T('megaStatus')}: ${n}/${MEGA_TOTAL} ${T('trucksN')} · ${n >= M.peak && n < MEGA_TOTAL ? T('megaBuilding') : T('megaPeak') + ' ' + M.peak}` : `★ ${T('megaStatus')} · ${T('megaQueued')}`) : `★ ${T('megaStatus')} ${T('megaArrived')} · ${T('megaPeak')} ${M.peak}`;
    mb.innerHTML = `${txt}<span class="mb"><i style="width:${Math.round(((M.head ? n : M.peak) / MEGA_TOTAL) * 100)}%"></i></span>`;
    megaToasts();
  } else { mb.textContent = T('jumpCta'); seenGroups = null; }
}

// ---- mega-convoy: join toasts + fast-forward ----
let seenGroups = null;
function megaToasts() {
  const M = S.mega; if (!M || !M.head) return; const ch = chainOf(M.head); const gs = new Set(ch.map((t) => t.group));
  if (!seenGroups || seenGroups.mega !== M) { seenGroups = { mega: M, set: gs }; return; }
  for (const g of gs) if (!seenGroups.set.has(g)) { const G = M.groups[g]; const k = ch.filter((t) => t.group === g).length; let last = 0; ch.forEach((t, i) => { if (t.group === g) last = i + 1; }); toast(`+${k} ${G.origin !== G.join ? T('joinedFrom') + ' ' + nodes[G.origin].name + ' ' : ''}${T('joinedAt')} ${nodes[G.join].name} → ${last}/${MEGA_TOTAL}`); }
  seenGroups.set = gs;
}
function toast(msg) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg; $('toasts').appendChild(d); setTimeout(() => (d.style.opacity = 0), 4200); setTimeout(() => d.remove(), 5200); while ($('toasts').children.length > 3) $('toasts').firstChild.remove(); }
let jumping = false;
export function watchMega() {
  const M = S.mega; if (!M || !M.head) return; const ch = chainOf(M.head); const mid = ch[Math.floor(ch.length / 2)];
  select(M.head); const p = posOf(mid); const want = isMobile() ? 16 : 30; mv.focusOn(p[0], p[1], want); mv.follow = false; refreshInfo(true);
}
async function jumpMega() {
  if (jumping) return; jumping = true; hideTip();
  if (!S.mega || !S.mega.head || S.stats.megaChain >= MEGA_TOTAL) { $('mega').checked = true; sim.startMega(); seenGroups = null; }
  const ov = $('ff'); ov.classList.remove('hidden'); const t0 = S.time; let guard = 0;
  while (S.stats.megaChain < MEGA_TOTAL && S.mega && S.mega.head && guard++ < 400) {
    const t1 = performance.now(); while (performance.now() - t1 < 45) sim.advance(0.25);
    const n = S.stats.megaChain; $('ffTxt').textContent = `${T('ff')} · ${T('day')} ${Math.floor(S.time / 24) + 1} · ${n}/${MEGA_TOTAL}`; $('ffBar').style.width = Math.round((n / MEGA_TOTAL) * 100) + '%';
    hud(); await new Promise((r) => requestAnimationFrame(r));
  }
  ov.classList.add('hidden'); jumping = false; speedIdx = 1; buildSpeeds(); watchMega(); seenGroups = null;
}

// ---- loop ----
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  const hrs = SPEEDS[speedIdx].h * dt; if (hrs > 0) sim.advance(hrs);
  if (sel && (sel.state === 'done' || !S.trucks.includes(sel))) select(null);
  if (view === 'map' || pip) mv.draw(dt);
  const cw = $('chaseWrap'); if (!cw.classList.contains('hidden')) { cw.classList.toggle('empty', !sel); chase.update(sel, dt, lang); }
  if (now - lastHud > 200) { hud(); lastHud = now; }
  refreshInfo(false);
  requestAnimationFrame(frame);
}
applyLang();
if (q.get('mega') === '1') { $('mega').checked = true; sim.startMega(); }
requestAnimationFrame(frame);

// ---- QA hooks ----
window.__qa = {
  S, sim, mv,
  ff(h) { const step = 0.25; for (let t = 0; t < h; t += step) sim.advance(Math.min(step, h - t)); },
  speed(i) { speedIdx = i; buildSpeeds(); },
  select(tr) { select(tr); }, view: setView,
  largest() { let best = null, n = 0; for (const t of S.trucks) if (!t.lead && t.follower && !t.mega && t.state === 'drive' && t.v > 40) { const k = chainOf(t).length; if (k > n) { n = k; best = t; } } return best; },
  focus(tr, z) { const p = posOf(tr); mv.focusOn(p[0], p[1], mv.fitScale * z); },
  mega() { $('mega').checked = true; sim.startMega(); }, chaseView: (v) => chase.setView(v), jump: () => jumpMega(), watch: () => watchMega(), get jumping() { return jumping; },
};

// mobile: outside tap closes the Controls panel (2026-11-10)
document.addEventListener('pointerdown', (e) => { if (isMobile() && !$('panel').classList.contains('collapsed') && !$('panel').contains(e.target)) { $('panel').classList.add('collapsed'); } }, true);
