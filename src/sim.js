import { NODES, HIGHWAYS } from './network.js';
import { project, haversine } from './proj.js';
import ROADS from './roads.json' with { type: 'json' };

// ---- Model constants (approximate; see About panel) ----
export const MODEL = {
  kwhPerMile: 1.7,          // Tesla Semi, PepsiCo avg reported in NACFE Run on Less (2023); Tesla claims <2 kWh/mi
  rangeMi: 500,             // Tesla claim (loaded)
  capKwh: 850,              // assumption: ~500 mi × 1.7 kWh/mi
  chargeKw: 750,            // Megacharger power used at PepsiCo Sacramento
  saveLead: 0.04, saveMid: 0.12, saveTail: 0.10, // ~0.5 s gaps; NREL / NRC-PATH / NACFE ranges
  gapRealM: 15,             // ≈0.5 s at ~65 mph
  gapMapMi: 0.5,            // display spacing on the map (exaggerated for visibility)
  gridKgPerKwh: 0.37,       // US grid average (EIA, approx)
  dieselMpg: 6.5, dieselKgPerGal: 10.18,
  roadFactor: 1.1,          // road distance ≈ great-circle × 1.1
};
const G = MODEL.gapMapMi;

export const PALETTE = ['#4fd1ff', '#ff6b9a', '#7dff8a', '#c38bff', '#ff9f43', '#3dffd5', '#ff5e5e', '#a8ff3d', '#5e8bff', '#ff7ae0', '#43c9a0', '#ffd23d'];
export const MEGA_COLOR = '#ffc94d';

// ---- Graph ----
// Each edge follows real interstate geometry (Natural Earth 10m roads), oriented from the alphabetically-first node.
function makeEdge(key, a, b, hw) {
  const first = key.split('|')[0]; let line = ROADS[key];
  if (!line) { const A = NODES[first], B = NODES[key.split('|')[1]]; line = [[A[2], A[1]], [B[2], B[1]]]; }
  const n = line.length, px = new Float64Array(n), py = new Float64Array(n), cum = new Float64Array(n); let real = 0;
  for (let i = 0; i < n; i++) { const [x, y] = project(line[i][0], line[i][1]); px[i] = x; py[i] = y; if (i) { cum[i] = cum[i - 1] + Math.hypot(x - px[i - 1], y - py[i - 1]); real += haversine(line[i - 1][1], line[i - 1][0], line[i][1], line[i][0]); } }
  return { key, a, b, hw: [hw], first, px, py, cum, plen: cum[n - 1] || 1, len: Math.max(real, 1) * 1.02 };
}
export const nodes = {}; export const edges = {}; const adj = {};
for (const [id, [name, lat, lon, hub]] of Object.entries(NODES)) { const [x, y] = project(lon, lat); nodes[id] = { id, name, lat, lon, hub: !!hub, x, y }; adj[id] = []; }
for (const [hw, seq] of HIGHWAYS) {
  const ids = seq.split(' ');
  for (let i = 0; i < ids.length - 1; i++) {
    const a = ids[i], b = ids[i + 1]; const key = a < b ? a + '|' + b : b + '|' + a;
    if (!edges[key]) { edges[key] = makeEdge(key, a, b, hw); adj[a].push(b); adj[b].push(a); }
    else if (!edges[key].hw.includes(hw)) edges[key].hw.push(hw);
  }
}
export const edgeOf = (a, b) => edges[a < b ? a + '|' + b : b + '|' + a];
export const HUBS = Object.values(nodes).filter((n) => n.hub).map((n) => n.id);

function dijkstra(src, dst, pref) {
  const dist = { [src]: 0 }, prev = {}, done = new Set(); const q = [[0, src]];
  while (q.length) {
    let bi = 0; for (let i = 1; i < q.length; i++) if (q[i][0] < q[bi][0]) bi = i;
    const [d, u] = q.splice(bi, 1)[0]; if (done.has(u)) continue; done.add(u); if (u === dst) break;
    for (const v of adj[u]) { const e = edgeOf(u, v); const w = e.len * (pref ? pref(e) : 1); const nd = d + w; if (dist[v] === undefined || nd < dist[v]) { dist[v] = nd; prev[v] = u; q.push([nd, v]); } }
  }
  if (dist[dst] === undefined) return null;
  const path = [dst]; while (path[0] !== src) path.unshift(prev[path[0]]); return path;
}
const pathCache = new Map();
export function shortest(a, b) { const k = a + '>' + b; if (!pathCache.has(k)) pathCache.set(k, dijkstra(a, b)); return pathCache.get(k); }

function makeRoute(nodeList) {
  const dirs = [], lens = [];
  for (let i = 0; i < nodeList.length - 1; i++) { dirs.push(nodeList[i] + '>' + nodeList[i + 1]); lens.push(edgeOf(nodeList[i], nodeList[i + 1]).len); }
  let total = 0; for (const l of lens) total += l;
  return { nodes: nodeList, dirs, lens, total };
}

// ---- Random ----
let seed = 12345; export function rand() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
export function setSeed(s) { seed = s >>> 0; }

// ---- State ----
export const S = {
  trucks: [], time: 6, nextId: 1, density: 220, pidNext: 1,
  tot: { used: 0, saved: 0, gal: 0, miles: 0, platMiles: 0, trips: 0 },
  mega: null, stats: {},
};

const W_CITIES = { NYC: 3, LA: 3, CHI: 3, DAL: 2.5, HOU: 2.5, ATL: 2.5, PHX: 2, SEA: 2, OAK: 2, DEN: 2, PHL: 2, MIA: 1.6, JAX: 1.6, DC: 1.6, BOS: 1.6, MEM: 1.5, KC: 1.4, STL: 1.3, SLC: 1.4, IND: 1.3, CMH: 1.2, DET: 1.3, MSP: 1.3, ELP: 1.2, SAT: 1.2 };
const wOf = (id) => W_CITIES[id] || 0.8;
function pickWeighted(list) { let s = 0; for (const id of list) s += wOf(id); let r = rand() * s; for (const id of list) { r -= wOf(id); if (r <= 0) return id; } return list[list.length - 1]; }
function pickOD() {
  for (let k = 0; k < 40; k++) {
    const a = pickWeighted(HUBS), b = pickWeighted(HUBS); if (a === b) continue;
    const A = nodes[a], B = nodes[b]; const dlon = Math.abs(A.lon - B.lon); const d = haversine(A.lat, A.lon, B.lat, B.lon);
    if (d < 700) continue; if (dlon < 14 && rand() < 0.75) continue; // favour long east–west hauls
    return [a, b];
  }
  return ['LA', 'NYC'];
}

function newTruck(route, opts = {}) {
  const t = {
    id: S.nextId++, route, ei: 0, t: 0, v: 0, cruise: opts.cruise || 59 + rand() * 7,
    soc: MODEL.capKwh * (opts.soc ?? (0.55 + rand() * 0.4)), lead: null, follower: null, target: null, pid: 0,
    mega: !!opts.mega, state: 'drive', chargeLeft: 0, saved: 0, used: 0, miles: 0, cool: 0, nextScan: 0,
    origin: route.nodes[0], dest: route.nodes[route.nodes.length - 1], role: 'solo', save: 0, group: opts.group, joinNode: opts.joinNode,
  };
  S.trucks.push(t); return t;
}

function spawnBackground(seedOnRoad) {
  const [a, b] = pickOD(); const p = shortest(a, b); if (!p) return;
  const tr = newTruck(makeRoute(p));
  if (seedOnRoad) { let d = rand() * tr.route.total * 0.95; let i = 0; while (d > tr.route.lens[i]) { d -= tr.route.lens[i]; i++; } tr.ei = i; tr.t = d; tr.soc = MODEL.capKwh * (0.3 + rand() * 0.6); }
  tr.v = tr.cruise * 0.9;
}

// ---- Geometry helpers ----
export function posOf(tr, out = [0, 0, 0]) {
  const r = tr.route; const i = Math.min(tr.ei, r.dirs.length - 1);
  return posOnEdge(r.nodes[i], r.nodes[i + 1], tr.t / r.lens[i], out);
}
// point at fraction f along the road from node a to node b
export function posOnEdge(a, b, f, out = [0, 0, 0]) {
  const e = edgeOf(a, b); f = Math.max(0, Math.min(1, f)); const fwd = e.first === a; const n = e.px.length;
  const s = (fwd ? f : 1 - f) * e.plen; let lo = 0, hi = n - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (e.cum[m] <= s) lo = m; else hi = m; }
  const seg = e.cum[hi] - e.cum[lo] || 1e-9, u = (s - e.cum[lo]) / seg;
  out[0] = e.px[lo] + (e.px[hi] - e.px[lo]) * u; out[1] = e.py[lo] + (e.py[hi] - e.py[lo]) * u;
  out[2] = fwd ? Math.atan2(e.py[hi] - e.py[lo], e.px[hi] - e.px[lo]) : Math.atan2(e.py[lo] - e.py[hi], e.px[lo] - e.px[hi]); return out;
}
// Distance from position (route r, edge index ei, t) forward to truck B (null if B not within next 4 edges of the route)
function distAt(r, ei, t, B) {
  if (B.state === 'queue' || B.state === 'done') return null;
  const bd = B.route.dirs[B.ei]; let acc = -t;
  for (let k = 0; k < 5 && ei + k < r.dirs.length; k++) { if (r.dirs[ei + k] === bd) return acc + B.t; acc += r.lens[ei + k]; }
  return null;
}
export const distAhead = (A, B) => distAt(A.route, A.ei, A.t, B);
// Miles from A until A's route and B's route diverge (B must be on A's route ahead or on same edge)
function sharedAhead(A, B) {
  const r = A.route, bd = B.route.dirs[B.ei]; let acc = -A.t, j = -1;
  for (let k = 0; k < 5 && A.ei + k < r.dirs.length; k++) { if (r.dirs[A.ei + k] === bd) { j = A.ei + k; break; } acc += r.lens[A.ei + k]; }
  if (j < 0) return -1;
  let m = 0; while (j + m < r.dirs.length && B.ei + m < B.route.dirs.length && r.dirs[j + m] === B.route.dirs[B.ei + m]) { acc += r.lens[j + m]; m++; }
  if (j + m >= r.dirs.length) return 1e6; // A's route ends while still shared
  return acc;
}

// ---- Chains ----
export function chainHead(tr) { let h = tr, n = 0; while (h.lead && n++ < 500) h = h.lead; return h; }
export function chainOf(tr) { const out = []; let h = chainHead(tr), n = 0; while (h && n++ < 500) { out.push(h); h = h.follower; } return out; }
function recolor(head, pid) { let h = head, n = 0; while (h && n++ < 500) { h.pid = pid; h = h.follower; } }
function couple(X, L) {
  // X (a chain head) attaches behind L (a tail)
  const front = chainOf(L).length, back = chainOf(X).length;
  X.lead = L; L.follower = X; X.target = null;
  if (X.mega || L.mega) { recolor(chainHead(L), -1); return; }
  const pid = front >= back ? (L.pid || S.pidNext++) : (X.pid || S.pidNext++);
  recolor(chainHead(L), pid);
}
function decouple(X) {
  const L = X.lead; if (!L) return; L.follower = null; X.lead = null; X.cool = 0.25;
  const front = chainOf(L), back = chainOf(X);
  if (front.length < 2 && !L.mega) L.pid = 0;
  if (!X.mega) { if (back.length < 2) X.pid = 0; else if (back.length > front.length) { recolor(chainHead(L), front.length < 2 ? 0 : S.pidNext++); } else recolor(X, S.pidNext++); }
}

// ---- Mega-convoy scenario ----
const BACKBONE = 'OAK SAC RNO WMC ELK SLC RSP RAW CHY NPL LNK OMA DSM DVN JOL GRY TOL CLE YNG CLF NYC'.split(' ');
// [origin, join node on the I-80 backbone, trucks, final destination] — ordered so the convoy fans out cleanly on the East Coast
const MEGA_GROUPS = [['OAK', 'OAK', 10, 'NYC'], ['SAC', 'SAC', 5, 'NYC'], ['RNO', 'RNO', 4, 'NYC'], ['LA', 'SLC', 8, 'BOS'], ['BOI', 'SLC', 6, 'BOS'], ['DEN', 'CHY', 8, 'PHL'], ['KC', 'OMA', 5, 'PHL'], ['DAL', 'DSM', 8, 'PHL'], ['STL', 'JOL', 8, 'DC'], ['MSP', 'GRY', 8, 'DC']];
export const MEGA_TOTAL = MEGA_GROUPS.reduce((s, g) => s + g[2], 0);
export function startMega() {
  stopMega();
  const M = { t0: S.time, groups: [], head: null, cruise: 58, joined: 0, peak: 0, done: false };
  S.mega = M;
  const etaHead = {}; { let d = 0; for (let i = 0; i < BACKBONE.length; i++) { if (i) d += edgeOf(BACKBONE[i - 1], BACKBONE[i]).len; etaHead[BACKBONE[i]] = d / M.cruise + Math.floor(d / 380) * 0.8; } }
  MEGA_GROUPS.forEach(([o, j, n, dest], gi) => {
    const feed = o === j ? [o] : shortest(o, j); const bi = BACKBONE.indexOf(j);
    const g = { gi, origin: o, join: j, trucks: [], depart: 0 };
    let feedLen = 0; for (let i = 1; i < feed.length; i++) feedLen += edgeOf(feed[i - 1], feed[i]).len;
    g.depart = S.time + Math.max(0, etaHead[j] - (feedLen / M.cruise + Math.floor(feedLen / 300) * 1.0) - 4);
    for (let k = 0; k < n; k++) {
      const tail = dest === 'NYC' ? ['NYC'] : shortest('NYC', dest);
      const list = feed.concat(BACKBONE.slice(bi + 1), tail.slice(1));
      const tr = newTruck(makeRoute(list), { mega: true, cruise: M.cruise, soc: 0.95, group: gi, joinNode: j });
      tr.state = 'queue'; tr.pid = -1; tr.qIndex = k; tr.v = 0; g.trucks.push(tr);
    }
    M.groups.push(g);
  });
  M.head = M.groups[0].trucks[0];
}
export function stopMega() {
  if (!S.mega) return;
  for (const tr of S.trucks) if (tr.mega && tr.state !== 'done') { tr.state = 'done'; if (tr.lead) tr.lead.follower = null; if (tr.follower) tr.follower.lead = null; tr.lead = tr.follower = null; }
  S.trucks = S.trucks.filter((t) => t.state !== 'done'); for (const t of S.trucks) if (t.target && t.target.mega) t.target = null; S.mega = null;
}
function megaMainTail() { const M = S.mega; if (!M || !M.head || M.head.state === 'done') return null; const c = chainOf(M.head); return c[c.length - 1]; }
function passedNode(tr, node) { const i = tr.route.nodes.indexOf(node); return i >= 0 && tr.state !== 'queue' && tr.ei >= i; }
function megaPassed(node) { const h = S.mega && S.mega.head; return !!h && passedNode(h, node); }

function tryRelease(tr) {
  const M = S.mega; const g = M.groups[tr.group];
  const prev = tr.qIndex > 0 ? g.trucks[tr.qIndex - 1] : null;
  if (prev) {
    if (prev.state === 'queue' || prev.state === 'wait') return;
    const d = distAt(tr.route, 0, 0, prev); if (d === null || d < G) return;
    tr.state = 'drive'; tr.v = prev.v; if (d < G * 1.6 && !tr.follower) couple(tr, prev); else tr.target = prev; return;
  }
  if (tr.group === 0) { if (S.time >= g.depart) { tr.state = 'drive'; tr.v = M.cruise; } return; }
  if (g.origin !== g.join) { if (S.time >= g.depart) { tr.state = 'drive'; tr.v = 40; } return; }
  joinMain(tr, 0, 0);
}
// a feeder head stopped at its join node (route edge index ei, t) – enter behind the main convoy tail
function joinMain(tr, ei, t) {
  if (!megaPassed(tr.joinNode)) return false;
  const tail = megaMainTail(); if (!tail || tail === tr) return false;
  const d = distAt(tr.route, ei, t, tail);
  if (d === null ? !passedNode(tail, tr.joinNode) : d < G) return false;
  tr.ei = ei; tr.t = t; tr.state = 'drive'; tr.v = tail.v;
  if (d !== null && d < G * 1.6) couple(tr, tail); else tr.target = tail;
  return true;
}

// ---- Charging ----
function nextHubDist(tr, fromIdx) { let d = 0; for (let i = fromIdx; i < tr.route.dirs.length; i++) { d += tr.route.lens[i]; const n = tr.route.nodes[i + 1]; if (nodes[n].hub) return d; } return d; }
function maybeCharge(head, nodeIdx) {
  const n = nodes[head.route.nodes[nodeIdx]];
  const need = Math.min(nextHubDist(head, nodeIdx), head.route.lens[nodeIdx] || 0) + 45; const ch = chainOf(head);
  let minMi = 1e9; for (const m of ch) minMi = Math.min(minMi, m.soc / (MODEL.kwhPerMile * 0.97));
  if (minMi >= need) return;
  if (head.justCharged === nodeIdx) return;
  let hrs = 0; for (const m of ch) hrs = Math.max(hrs, Math.max(0, 0.92 * MODEL.capKwh - m.soc) / (MODEL.chargeKw * 0.9));
  head.state = 'charge'; head.justCharged = nodeIdx; head.chargeLeft = hrs + 0.1; head.chargeNode = n.id; head.v = 0;
}

// ---- Step ----
const Kp = 18; // 1/h
let idx = new Map();
function buildIndex() {
  idx = new Map();
  for (const tr of S.trucks) { if (tr.state === 'queue' || tr.state === 'done') continue; const k = tr.route.dirs[tr.ei]; let a = idx.get(k); if (!a) idx.set(k, (a = [])); a.push(tr); }
  for (const a of idx.values()) a.sort((p, q) => p.t - q.t);
}
export const edgeIndex = () => idx;

const JOIN_MI = 35;
function findTarget(X) {
  const r = X.route; let acc = -X.t; const myLen = chainOf(X).length;
  for (let k = 0; k < 3 && X.ei + k < r.dirs.length; k++) {
    const a = idx.get(r.dirs[X.ei + k]);
    if (a) for (const B of a) {
      const d = acc + B.t; if (d <= 0.05 || d > JOIN_MI) continue; if (B === X || B.follower || B.state === 'wait') continue;
      if (B.mega !== X.mega) continue;
      if (!X.mega) { if (chainOf(B).length + myLen > 12) continue; }
      if (sharedAhead(X, B) < Math.max(40, d * 3)) continue;
      if (chainHead(B) === X) continue;
      return B;
    }
    acc += r.lens[X.ei + k]; if (acc > JOIN_MI) break;
  }
  return null;
}

function step(dt) {
  S.time += dt; buildIndex();
  const M = S.mega;
  for (const tr of S.trucks) {
    if (tr.state === 'done') continue;
    if (tr.cool > 0) tr.cool -= dt;
    if (tr.state === 'queue') { if (M) tryRelease(tr); continue; }
    if (tr.state === 'wait') { joinMain(tr, tr.ei + 1, 0); continue; }
    if (tr.state === 'charge') {
      tr.chargeLeft -= dt; for (const m of chainOf(tr)) m.soc = Math.min(0.92 * MODEL.capKwh, m.soc + MODEL.chargeKw * 0.9 * dt);
      if (tr.chargeLeft <= 0) { tr.state = 'drive'; } continue;
    }
    const L = tr.lead;
    if (L) {
      if (L.state === 'done' || L.state === 'queue') { decouple(tr); }
      else { const sh = sharedAhead(tr, L); if (sh < 1.2) { decouple(tr); tr.v *= 0.97; } }
    }
    if (tr.lead) {
      const gap = distAhead(tr, tr.lead);
      if (gap === null) { decouple(tr); }
      else { tr.v = Math.max(0, Math.min(tr.cruise + 14, tr.lead.v + Kp * (gap - G))); tr.gap = gap; }
    }
    if (!tr.lead) {
      // chain head
      if (tr.target) { const T = tr.target; if (T.state === 'done' || T.state === 'queue' || T.follower || chainHead(T) === tr || sharedAhead(tr, T) < 10) tr.target = null; }
      if (!tr.target && tr.cool <= 0 && S.time >= tr.nextScan) { tr.nextScan = S.time + 0.03 + rand() * 0.03; tr.target = findTarget(tr); }
      let vdes = tr.cruise;
      if (tr.target) {
        const d = distAhead(tr, tr.target);
        if (d === null || d < 0) tr.target = null;
        else {
          tr.gap = d;
          if (d < G * 1.35) couple(tr, tr.target);
          else vdes = Math.min(tr.cruise + 10, Math.max(tr.target.v + 2, tr.target.v + 6 * (d - G)));
          if (tr.target && tr.target.state === 'charge') vdes = Math.min(vdes, 30 + 20 * Math.min(1, d / 3));
        }
      }
      if (!tr.lead) { const A = 900 * dt; tr.v += Math.max(-A, Math.min(A, vdes - tr.v)); }
      else { tr.v = tr.lead.v; }
    }
  }
  // move + energy
  for (const tr of S.trucks) {
    if (tr.state !== 'drive') continue;
    const d = tr.v * dt; if (d <= 0) continue;
    const ch = tr.lead || tr.follower; let f = 0;
    if (ch) f = !tr.lead ? MODEL.saveLead : tr.follower ? MODEL.saveMid : MODEL.saveTail;
    tr.role = !ch ? (tr.target ? 'joining' : 'solo') : !tr.lead ? 'lead' : tr.follower ? 'middle' : 'tail'; tr.save = f;
    const base = MODEL.kwhPerMile * (0.55 + 0.45 * (tr.v / 60) ** 2) * d;
    const used = base * (1 - f), saved = base * f;
    tr.soc = Math.max(0, tr.soc - used); tr.used += used; tr.saved += saved; tr.miles += d;
    S.tot.used += used; S.tot.saved += saved; S.tot.gal += (d * f) / MODEL.dieselMpg; S.tot.miles += d; if (ch) S.tot.platMiles += d;
    tr.t += d;
    while (tr.state === 'drive' && tr.t >= tr.route.lens[tr.ei]) {
      if (tr.ei >= tr.route.dirs.length - 1) { tr.state = 'done'; S.tot.trips++; break; }
      const over = tr.t - tr.route.lens[tr.ei]; const nodeIdx = tr.ei + 1;
      if (tr.mega && !tr.lead && M && tr.route.nodes[nodeIdx] === tr.joinNode && tr.group > 0 && !tr.joined) {
        tr.joined = true;
        if (!(chainHead(tr) === M.head)) { tr.t = tr.route.lens[tr.ei]; tr.state = 'wait'; tr.v = 0; if (joinMain(tr, nodeIdx, 0)) {} break; }
      }
      if (!tr.lead) { tr.t = tr.route.lens[tr.ei]; maybeCharge(tr, nodeIdx); if (tr.state === 'charge') break; }
      tr.ei++; tr.t = over;
    }
  }
  // cleanup
  let removed = false;
  for (const tr of S.trucks) if (tr.state === 'done') { if (tr.lead) decouple(tr); if (tr.follower) decouple(tr.follower); removed = true; }
  if (removed) { S.trucks = S.trucks.filter((t) => t.state !== 'done'); for (const t of S.trucks) if (t.target && t.target.state === 'done') t.target = null; }
  if (M && M.head && M.head.state === 'done') M.head = null;
}

function topUp(dt) {
  let n = 0; for (const t of S.trucks) if (!t.mega) n++;
  const want = S.density; if (n < want) { const k = Math.min(want - n, Math.max(1, Math.ceil(dt * want / 6))); for (let i = 0; i < k; i++) spawnBackground(false); }
  else if (n > want + 5) { // gently retire extra solo trucks
    let extra = n - want; for (const t of S.trucks) { if (extra <= 0) break; if (!t.mega && !t.lead && !t.follower && t.state === 'drive') { t.state = 'done'; extra--; } }
    S.trucks = S.trucks.filter((t) => t.state !== 'done');
  }
}

export function init(density) {
  S.trucks = []; S.time = 6; S.density = density; S.tot = { used: 0, saved: 0, gal: 0, miles: 0, platMiles: 0, trips: 0 }; S.mega = null;
  for (let i = 0; i < density; i++) spawnBackground(true);
}

export function advance(hours) {
  let left = hours; while (left > 1e-9) { const dt = Math.min(0.004, left); topUp(dt); step(dt); left -= dt; }
  computeStats();
}

function computeStats() {
  let road = 0, plat = 0, inPlat = 0, largest = 0, charging = 0, megaChain = 0;
  for (const tr of S.trucks) {
    if (tr.state === 'queue') continue; road++;
    if (tr.state === 'charge') charging++;
    if (!tr.lead && tr.follower) { const n = chainOf(tr).length; plat++; inPlat += n; if (n > largest) largest = n; }
  }
  if (S.mega && S.mega.head) { megaChain = chainOf(S.mega.head).length; S.mega.peak = Math.max(S.mega.peak, megaChain); }
  S.stats = { road, plat, inPlat, largest, charging, megaChain };
}
