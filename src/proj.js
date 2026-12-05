// Albers equal-area conic (continental US). Output in miles, y up.
const D = Math.PI / 180, R = 3958.8;
const p1 = 29.5 * D, p2 = 45.5 * D, p0 = 37.5 * D, l0 = -96 * D;
const n = (Math.sin(p1) + Math.sin(p2)) / 2;
const C = Math.cos(p1) ** 2 + 2 * n * Math.sin(p1);
const r0 = Math.sqrt(C - 2 * n * Math.sin(p0)) / n;
export function project(lon, lat) {
  const r = Math.sqrt(C - 2 * n * Math.sin(lat * D)) / n;
  const t = n * (lon * D - l0);
  return [R * r * Math.sin(t), R * (r0 - r * Math.cos(t))];
}
export function haversine(lat1, lon1, lat2, lon2) {
  const a = Math.sin((lat2 - lat1) * D / 2) ** 2 + Math.cos(lat1 * D) * Math.cos(lat2 * D) * Math.sin((lon2 - lon1) * D / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}
