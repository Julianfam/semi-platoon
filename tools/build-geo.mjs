import fs from 'fs';
import { feature, mesh } from 'topojson-client';
import { presimplify, simplify, quantile } from 'topojson-simplify';
import { project } from '../src/proj.js';
const rd = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const skip = new Set(['02', '15', '72', '60', '66', '69', '78']);
let us = rd('node_modules/us-atlas/states-10m.json');
us.objects.states.geometries = us.objects.states.geometries.filter((g) => !skip.has(g.id));
us = presimplify(us); us = simplify(us, quantile(us, 0.12));
const pr = (ring) => { const o = []; let lx = 1e9, ly = 1e9; for (const [lo, la] of ring) { const [x, y] = project(lo, la); const X = Math.round(x * 10) / 10, Y = Math.round(y * 10) / 10; if (Math.abs(X - lx) + Math.abs(Y - ly) < 0.5) continue; o.push(X, Y); lx = X; ly = Y; } return o; };
const polys = (geom) => (geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates);
const states = feature(us, us.objects.states).features.map((f) => ({ n: f.properties.name, r: polys(f.geometry).flatMap((p) => p.map(pr)).filter((r) => r.length >= 6) }));
const borders = mesh(us, us.objects.states, (a, b) => a !== b).coordinates.map(pr).filter((r) => r.length >= 4);
const nation = mesh(us, us.objects.states, (a, b) => a === b).coordinates.map(pr).filter((r) => r.length >= 4);
let w = rd('node_modules/world-atlas/countries-50m.json');
w.objects.countries.geometries = w.objects.countries.geometries.filter((g) => ['124', '484', '192', '044', '320', '084'].includes(g.id));
w = presimplify(w); w = simplify(w, quantile(w, 0.15));
const neigh = [];
for (const f of feature(w, w.objects.countries).features) for (const p of polys(f.geometry)) {
  const ring = p[0]; if (!ring.some(([lo, la]) => la < 58 && lo > -140 && lo < -50)) continue;
  const r = pr(ring); if (r.length >= 6) neigh.push(r);
}
const out = { states, borders, nation, neigh };
fs.writeFileSync('src/geodata.json', JSON.stringify(out));
console.log('states', states.length, 'bytes', fs.statSync('src/geodata.json').size);
