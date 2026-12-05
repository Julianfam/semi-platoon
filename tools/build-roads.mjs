// Extract real interstate geometry (Natural Earth 10m roads, public domain) for each edge of our network graph.
import * as shp from 'shapefile';
import fs from 'fs';
import { NODES, HIGHWAYS } from '../src/network.js';
import { haversine } from '../src/proj.js';
const D = 'tools/data/ne_10m_roads';
const src = await shp.open(D + '.shp', D + '.dbf');
const feats = [];
for (;;) { const r = await src.read(); if (r.done) break; const p = r.value.properties; if (p.sov_a3 !== 'USA' || p.type === 'Ferry Route') continue; const g = r.value.geometry; const lines = g.type === 'LineString' ? [g.coordinates] : g.coordinates; feats.push({ name: String(p.name || ''), level: p.level, lines }); }
console.log('features', feats.length);
const key = (c) => c[0].toFixed(4) + ',' + c[1].toFixed(4);
function buildGraph(filter) {
  const V = new Map(); const pts = []; const adj = [];
  const vid = (c) => { const k = key(c); let i = V.get(k); if (i === undefined) { i = pts.length; V.set(k, i); pts.push(c); adj.push([]); } return i; };
  const ends = [];
  for (const f of feats) if (filter(f)) for (const l of f.lines) { let prev = -1; for (const c of l) { const i = vid(c); if (prev >= 0 && prev !== i) { const w = haversine(pts[prev][1], pts[prev][0], c[1], c[0]); adj[prev].push([i, w]); adj[i].push([prev, w]); } prev = i; } ends.push(vid(l[0]), vid(l[l.length - 1])); }
  // join near endpoints (gaps between NE pieces)
  const grid = new Map(); const cell = (c) => Math.floor(c[0] * 20) + ':' + Math.floor(c[1] * 20);
  pts.forEach((c, i) => { const k = cell(c); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); });
  for (const e of ends) { const c = pts[e]; const cx = Math.floor(c[0] * 20), cy = Math.floor(c[1] * 20); let best = -1, bd = 3.5;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const j of grid.get((cx + dx) + ':' + (cy + dy)) || []) { if (j === e || adj[e].some((a) => a[0] === j)) continue; const d = haversine(c[1], c[0], pts[j][1], pts[j][0]); if (d < bd && d > 0) { bd = d; best = j; } }
    if (best >= 0) { adj[e].push([best, bd * 1.5]); adj[best].push([e, bd * 1.5]); } }
  return { pts, adj, grid };
}
function nearest(G, lat, lon, maxMi) { let best = -1, bd = maxMi; G.pts.forEach((c, i) => { if (Math.abs(c[1] - lat) > 0.6 || Math.abs(c[0] - lon) > 0.8) return; const d = haversine(lat, lon, c[1], c[0]); if (d < bd) { bd = d; best = i; } }); return best; }
function dijkstra(G, s, t) {
  const dist = new Float64Array(G.pts.length).fill(Infinity), prev = new Int32Array(G.pts.length).fill(-1); dist[s] = 0;
  const heap = [[0, s]]; const push = (x) => { heap.push(x); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  while (heap.length) { const [d, u] = pop(); if (d > dist[u]) continue; if (u === t) break; for (const [v, w] of G.adj[u]) { const nd = d + w; if (nd < dist[v]) { dist[v] = nd; prev[v] = u; push([nd, v]); } } }
  if (!isFinite(dist[t])) return null; const path = [t]; while (path[0] !== s) path.unshift(prev[path[0]]); return { path: path.map((i) => G.pts[i]), len: dist[t] };
}
// Douglas–Peucker in degrees (approx)
function simplify(pts, tol) { if (pts.length < 3) return pts; const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1; const st = [[0, pts.length - 1]];
  while (st.length) { const [a, b] = st.pop(); let md = 0, mi = -1; const [x1, y1] = pts[a], [x2, y2] = pts[b]; const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1e-9;
    for (let i = a + 1; i < b; i++) { const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + x2 * y1 - y2 * x1) / L; if (d > md) { md = d; mi = i; } } if (md > tol) { keep[mi] = 1; st.push([a, mi], [mi, b]); } }
  return pts.filter((_, i) => keep[i]); }
const graphs = {}; const routeGraph = (hw) => { if (!graphs[hw]) { const [kind, num] = hw.split('-'); graphs[hw] = buildGraph((f) => (f.name === num || f.name === num + 'E' || f.name === num + 'W') && (kind === 'I' ? f.level === 'Interstate' : f.level === 'Federal')); } return graphs[hw]; };
const ALL = buildGraph((f) => f.level === 'Interstate' || f.level === 'Federal');
const out = {}; const done = new Set(); let ok = 0, fb = 0, straight = 0;
for (const [hw, seq] of HIGHWAYS) { const ids = seq.split(' ');
  for (let i = 0; i < ids.length - 1; i++) { const a = ids[i], b = ids[i + 1]; const k = a < b ? a + '|' + b : b + '|' + a; if (done.has(k)) continue; done.add(k);
    const A = NODES[a], B = NODES[b]; const direct = haversine(A[1], A[2], B[1], B[2]); let res = null, how = '';
    for (const [G, tag] of [[routeGraph(hw), 'route'], [ALL, 'all']]) { const s = nearest(G, A[1], A[2], 30), t = nearest(G, B[1], B[2], 30); if (s < 0 || t < 0) continue; const r = dijkstra(G, s, t); if (r && r.len < direct * 1.55 + 15) { res = r; how = tag; break; } }
    let line;
    if (res) { line = [[A[2], A[1]], ...res.path, [B[2], B[1]]]; if (how === 'route') ok++; else fb++; } else { line = [[A[2], A[1]], [B[2], B[1]]]; straight++; console.log('straight', hw, a, b); }
    if (a > b) line.reverse(); // store oriented from key's first node
    line = simplify(line, 0.012);
    out[k] = line.map((c) => [Math.round(c[0] * 1e4) / 1e4, Math.round(c[1] * 1e4) / 1e4]);
  } }
fs.writeFileSync('src/roads.json', JSON.stringify(out));
console.log({ ok, fb, straight, bytes: fs.statSync('src/roads.json').size });
