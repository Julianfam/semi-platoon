import geo from './geodata.json';
import { nodes, edges, S, posOf, PALETTE, MEGA_COLOR, edgeIndex, chainOf } from './sim.js';

const MAJOR = new Set(['SEA', 'POR', 'OAK', 'LA', 'SD', 'PHX', 'LV', 'SLC', 'DEN', 'ELP', 'DAL', 'HOU', 'SAT', 'OKC', 'KC', 'OMA', 'MSP', 'CHI', 'STL', 'MEM', 'NSH', 'ATL', 'JAX', 'MIA', 'NOL', 'DET', 'CLE', 'PIT', 'NYC', 'BOS', 'PHL', 'DC', 'CLT', 'IND', 'ABQ', 'BIL', 'BOI', 'RNO', 'SAC']);
function ringsPath(rings) { const p = new Path2D(); for (const r of rings) { p.moveTo(r[0], -r[1]); for (let i = 2; i < r.length; i += 2) p.lineTo(r[i], -r[i + 1]); p.closePath(); } return p; }
function linesPath(lines) { const p = new Path2D(); for (const r of lines) { p.moveTo(r[0], -r[1]); for (let i = 2; i < r.length; i += 2) p.lineTo(r[i], -r[i + 1]); } return p; }

export class MapView {
  constructor(canvas) {
    this.c = canvas; this.ctx = canvas.getContext('2d');
    this.land = ringsPath(geo.states.flatMap((s) => s.r)); this.neigh = ringsPath(geo.neigh);
    this.borders = linesPath(geo.borders); this.nation = linesPath(geo.nation);
    this.hw = new Path2D(); this.ePath = {}; for (const e of Object.values(edges)) { const p = new Path2D(); p.moveTo(e.px[0], -e.py[0]); for (let i = 1; i < e.px.length; i++) p.lineTo(e.px[i], -e.py[i]); this.ePath[e.key] = p; this.hw.addPath(p); }
    // label positions: midpoint of longest edge per highway
    const best = {}; for (const e of Object.values(edges)) { const h = e.hw[0]; if (!best[h] || e.len > best[h].len) best[h] = e; }
    this.shields = Object.entries(best).map(([h, e]) => { const m = e.px.length >> 1; return { h, x: e.px[m], y: e.py[m] }; });
    this.cx = 0; this.cy = 0; this.scale = 1; this.fitScale = 1; this.labels = true; this.flow = true; this.sel = null; this.follow = false; this.hover = null;
    this.tmp = [0, 0, 0]; this.dpr = 1; this.w = 1; this.h = 1; this.t = 0; this.screenPos = new Map();
  }
  resize(w, h, dpr) {
    this.w = w; this.h = h; this.dpr = dpr; this.c.width = Math.round(w * dpr); this.c.height = Math.round(h * dpr); this.c.style.width = w + 'px'; this.c.style.height = h + 'px';
    const first = this.fitScale === 1; this.fitScale = Math.min(w / 2650, h / 1750); if (first) this.fit();
  }
  fit() { this.scale = this.fitScale * (this.w < 600 ? 1.12 : 0.98); this.cx = this.w < 600 ? 60 : 30; this.cy = 20; }
  focusOn(x, y, sc) { this.cx = x; this.cy = y; if (sc) this.scale = sc; }
  toScreen(x, y) { return [(x - this.cx) * this.scale + this.w / 2, -(y - this.cy) * this.scale + this.h / 2]; }
  toWorld(sx, sy) { return [(sx - this.w / 2) / this.scale + this.cx, -(sy - this.h / 2) / this.scale + this.cy]; }
  zoomAt(sx, sy, f) {
    const [wx, wy] = this.toWorld(sx, sy); const ns = Math.max(this.fitScale * 0.7, Math.min(this.fitScale * 120, this.scale * f));
    this.scale = ns; this.cx = wx - (sx - this.w / 2) / ns; this.cy = wy + (sy - this.h / 2) / ns;
  }
  pan(dx, dy) { this.cx -= dx / this.scale; this.cy += dy / this.scale; }
  colorOf(tr) { if (tr.mega) return MEGA_COLOR; if (tr.pid > 0 && (tr.lead || tr.follower)) return PALETTE[tr.pid % PALETTE.length]; return tr.target ? '#e8eefc' : '#9fb0c8'; }
  pick(sx, sy) {
    let best = null, bd = 18 * 18;
    for (const [tr, p] of this.screenPos) { const dx = p[0] - sx, dy = p[1] - sy, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = tr; } }
    return best;
  }
  draw(dtReal) {
    const { ctx, dpr, w, h } = this; this.t += dtReal;
    if (this.follow && this.sel && this.sel.state !== 'done' && this.sel.state !== 'queue') { posOf(this.sel, this.tmp); this.cx += (this.tmp[0] - this.cx) * 0.15; this.cy += (this.tmp[1] - this.cy) * 0.15; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const g = ctx.createRadialGradient(w * 0.5, h * 0.45, 0, w * 0.5, h * 0.45, Math.max(w, h) * 0.8);
    g.addColorStop(0, '#0b1a2e'); g.addColorStop(1, '#040912'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const s = this.scale;
    ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * (w / 2 - this.cx * s), dpr * (h / 2 + this.cy * s));
    ctx.fillStyle = '#0e1b2b'; ctx.fill(this.neigh);
    ctx.fillStyle = '#13263a'; ctx.fill(this.land, 'evenodd');
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(140,175,215,0.14)'; ctx.lineWidth = 0.8 / s; ctx.stroke(this.borders);
    ctx.strokeStyle = 'rgba(150,200,255,0.35)'; ctx.lineWidth = 1.2 / s; ctx.stroke(this.nation);
    // highways
    ctx.strokeStyle = 'rgba(90,140,200,0.18)'; ctx.lineWidth = 5 / s; ctx.stroke(this.hw);
    ctx.strokeStyle = 'rgba(150,190,240,0.55)'; ctx.lineWidth = 1.3 / s; ctx.stroke(this.hw);
    if (this.flow) {
      const idx = edgeIndex(); const cnt = {};
      for (const [k, a] of idx) { const [p, q] = k.split('>'); const key = p < q ? p + '|' + q : q + '|' + p; cnt[key] = (cnt[key] || 0) + a.length; }
      for (const key in cnt) { const e = edges[key]; if (!e) continue; const dens = cnt[key] / Math.max(30, e.len) * 60; const zk = Math.max(0.25, Math.min(1, 6 / (s / this.fitScale))); const al = Math.min(0.55, 0.06 + dens * 0.05) * zk;
        ctx.strokeStyle = `rgba(255,190,90,${al})`; ctx.lineWidth = (1.5 + Math.min(4, dens) * zk) / s; ctx.stroke(this.ePath[key]); }
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // shields
    const zf = s / this.fitScale;
    if (zf > 1.6) { ctx.font = '600 10px Inter,system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const sh of this.shields) { const [x, y] = this.toScreen(sh.x, sh.y); if (x < -30 || y < -30 || x > w + 30 || y > h + 30) continue; const tw = ctx.measureText(sh.h).width + 8; ctx.fillStyle = 'rgba(25,60,140,0.9)'; ctx.strokeStyle = 'rgba(220,230,255,0.7)'; ctx.lineWidth = 1; rr(ctx, x - tw / 2, y - 7, tw, 14, 3); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillText(sh.h, x, y + 0.5); } }
    // cities
    const charging = {}; for (const tr of S.trucks) if (tr.state === 'charge') { const id = tr.chargeNode; charging[id] = (charging[id] || 0) + chainOf(tr).length; }
    const waiting = {}; for (const tr of S.trucks) if (tr.state === 'wait' || tr.state === 'queue') { const id = tr.state === 'wait' ? tr.route.nodes[tr.ei + 1] : tr.route.nodes[0]; waiting[id] = (waiting[id] || 0) + 1; }
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    for (const n of Object.values(nodes)) {
      const [x, y] = this.toScreen(n.x, n.y); if (x < -60 || y < -20 || x > w + 60 || y > h + 20) continue;
      if (charging[n.id]) { const c = charging[n.id], pulse = 0.5 + 0.5 * Math.sin(this.t * 4 + n.x); ctx.strokeStyle = `rgba(94,255,168,${0.35 + 0.35 * pulse})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, 4.5 + Math.min(12, c) * 0.35 + pulse * 1.5, 0, 7); ctx.stroke();
        if (zf > 2.5 || c >= 4) { ctx.fillStyle = '#5effa8'; ctx.font = '700 10px Inter,system-ui'; ctx.fillText('⚡' + c, x + 6, y - 8); } }
      if (waiting[n.id]) { ctx.strokeStyle = 'rgba(255,201,77,0.8)'; ctx.setLineDash([3, 3]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, 8 + Math.min(10, waiting[n.id]) * 0.5, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
      if (!n.hub) continue;
      ctx.fillStyle = '#dce8ff'; ctx.beginPath(); ctx.arc(x, y, MAJOR.has(n.id) ? 2.6 : 1.8, 0, 7); ctx.fill();
      if (this.labels && (MAJOR.has(n.id) ? zf > 0.95 : zf > 2.2)) { ctx.font = (MAJOR.has(n.id) ? '600 11px' : '500 10px') + ' Inter,system-ui,sans-serif'; ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillText(n.name, x + 5.5, y + 1); ctx.fillStyle = 'rgba(220,232,255,0.85)'; ctx.fillText(n.name, x + 5, y); }
    }
    // trucks
    this.screenPos.clear(); const tmp = this.tmp; const big = s * 0.5 > 9; const selChain = this.sel ? new Set(chainOf(this.sel)) : null;
    // link lines first
    ctx.lineWidth = Math.max(0.7, Math.min(1.8, s * 0.06)); ctx.lineCap = 'round';
    for (const tr of S.trucks) {
      if (tr.state === 'queue' || tr.state === 'wait') continue;
      posOf(tr, tmp); const off = lane(tmp[2], s); const sx = (tmp[0] - this.cx) * s + w / 2 + off[0], sy = -(tmp[1] - this.cy) * s + h / 2 + off[1];
      if (sx < -40 || sy < -40 || sx > w + 40 || sy > h + 40) continue;
      this.screenPos.set(tr, [sx, sy, tmp[2]]);
    }
    for (const [tr, p] of this.screenPos) {
      const L = tr.lead || tr.target; if (!L) continue; const q = this.screenPos.get(L); if (!q) continue;
      ctx.strokeStyle = tr.lead ? hexA(this.colorOf(tr), 0.55) : 'rgba(255,255,255,0.35)'; if (!tr.lead) ctx.setLineDash([2, 4]);
      ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); ctx.setLineDash([]);
    }
    for (const [tr, p] of this.screenPos) {
      const col = this.colorOf(tr); const inPl = tr.lead || tr.follower; const gapPx = 0.5 * s; const r = inPl ? Math.max(1.1, Math.min(tr.mega ? 2.6 : 2.8, gapPx * 0.42)) : 2.2;
      if (big) {
        const L = Math.min(18, Math.max(6, gapPx * 0.62)); ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(-p[2]);
        ctx.fillStyle = 'rgba(2,6,14,0.85)'; ctx.fillRect(-L * 0.86, -L * 0.23, L * 1.22, L * 0.46);
        ctx.fillStyle = '#e9eef6'; ctx.fillRect(-L * 0.8, -L * 0.17, L * 0.78, L * 0.34);
        ctx.fillStyle = col; ctx.fillRect(-L * 0.8, -L * 0.17, L * 0.78, L * 0.08); ctx.fillRect(0.02 * L, -L * 0.16, L * 0.26, L * 0.32);
        ctx.fillStyle = '#fff6c8'; ctx.fillRect(L * 0.27, -L * 0.14, L * 0.04, L * 0.08); ctx.fillRect(L * 0.27, L * 0.06, L * 0.04, L * 0.08);
        ctx.restore();
      } else {
        if (inPl && gapPx > 5.5) { ctx.fillStyle = hexA(col, tr.mega ? 0.16 : 0.22); ctx.beginPath(); ctx.arc(p[0], p[1], Math.min(r * 2.2, gapPx * 0.5), 0, 7); ctx.fill(); }
        if (inPl && gapPx > 3) { ctx.fillStyle = 'rgba(4,9,18,0.9)'; ctx.beginPath(); ctx.arc(p[0], p[1], r + 0.8, 0, 7); ctx.fill(); }
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7); ctx.fill();
      }
      if (selChain && selChain.has(tr) && (tr === this.sel || selChain.size < 16)) { ctx.strokeStyle = tr === this.sel ? '#ffffff' : 'rgba(255,255,255,0.45)'; ctx.lineWidth = tr === this.sel ? 2 : 1; ctx.beginPath(); ctx.arc(p[0], p[1], big ? Math.max(6, gapPx * 0.55) : r + 4, 0, 7); ctx.stroke(); }
    }
    // mega convoy label
    if (S.mega && S.mega.head && this.screenPos.get(S.mega.head)) { const p = this.screenPos.get(S.mega.head); const n = chainOf(S.mega.head).length; if (n > 1) { ctx.font = '700 12px Inter,system-ui'; ctx.textAlign = 'left'; const txt = `▶ ${n}`; ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillText(txt, p[0] + 9, p[1] - 9); ctx.fillStyle = MEGA_COLOR; ctx.fillText(txt, p[0] + 8, p[1] - 10); } }
    // scale bar
    const miles = niceMiles(110 / s); const px = miles * s; ctx.strokeStyle = 'rgba(220,232,255,0.7)'; ctx.lineWidth = 1.5; const bx = w - px - 16, by = h - (w < 700 ? 96 : 70);
    ctx.beginPath(); ctx.moveTo(bx, by - 4); ctx.lineTo(bx, by); ctx.lineTo(bx + px, by); ctx.lineTo(bx + px, by - 4); ctx.stroke(); ctx.fillStyle = 'rgba(220,232,255,0.8)'; ctx.font = '500 10px Inter,system-ui'; ctx.textAlign = 'center'; ctx.fillText(`${miles} mi`, bx + px / 2, by - 8);
  }
}
function lane(a, s) { const o = Math.min(4, 1.2 + s * 0.05); return [Math.sin(a) * o, Math.cos(a) * o]; } // right-hand traffic (screen y down)
function niceMiles(v) { const p = Math.pow(10, Math.floor(Math.log10(v))); const m = v / p; return (m < 2 ? 1 : m < 5 ? 2 : 5) * p; }
function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
