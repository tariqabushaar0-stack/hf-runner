import fs from 'fs';
import { geoMercator, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';

const WIN = { lon0: 27.8, lon1: 32.8, lat0: 49.9, lat1: 52.4 };
const W = 1080, H = 1920;
const bbox = { type: 'Polygon', coordinates: [[
  [WIN.lon0, WIN.lat0], [WIN.lon0, WIN.lat1], [WIN.lon1, WIN.lat1], [WIN.lon1, WIN.lat0], [WIN.lon0, WIN.lat0]]] };
const proj = geoMercator().fitExtent([[30, 60], [W - 30, H - 60]], bbox);
const path = geoPath(proj);
const round = d => d.replace(/(\d+\.\d{2})\d+/g, '$1');

const topo = JSON.parse(fs.readFileSync('./node_modules/world-atlas/countries-50m.json', 'utf8'));
const countries = feature(topo, topo.objects.countries);
const keep = { '804': 'ukraine', '112': 'belarus', '643': 'russia', '616': 'poland', '498': 'moldova', '642': 'romania', '703': 'slovakia', '348': 'hungary' };
const out = { countries: {}, rivers: {}, lakes: {} };
function clipRing(ring, m = 0.12) {
  const x0 = WIN.lon0 - m, x1 = WIN.lon1 + m, y0 = WIN.lat0 - m, y1 = WIN.lat1 + m;
  const edges = [
    (p) => p[0] >= x0, (a, b) => { const t = (x0 - a[0]) / (b[0] - a[0]); return [x0, a[1] + t * (b[1] - a[1])]; },
    (p) => p[0] <= x1, (a, b) => { const t = (x1 - a[0]) / (b[0] - a[0]); return [x1, a[1] + t * (b[1] - a[1])]; },
    (p) => p[1] >= y0, (a, b) => { const t = (y0 - a[1]) / (b[1] - a[1]); return [a[0] + t * (b[0] - a[0]), y0]; },
    (p) => p[1] <= y1, (a, b) => { const t = (y1 - a[1]) / (b[1] - a[1]); return [a[0] + t * (b[0] - a[0]), y1]; },
  ];
  let pts = ring.slice();
  for (let e = 0; e < edges.length; e += 2) {
    const inside = edges[e], inter = edges[e + 1]; const next = [];
    for (let i = 0; i < pts.length; i++) {
      const cur = pts[i], prv = pts[(i + pts.length - 1) % pts.length];
      const ci = inside(cur), pi = inside(prv);
      if (ci) { if (!pi) next.push(inter(prv, cur)); next.push(cur); }
      else if (pi) next.push(inter(prv, cur));
    }
    pts = next; if (!pts.length) break;
  }
  return pts;
}
function clipGeom(g) {
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
  const outPolys = [];
  for (const poly of polys) {
    const rings = poly.map(r => clipRing(r)).filter(r => r.length > 2);
    if (rings.length) outPolys.push(rings);
  }
  return { type: 'MultiPolygon', coordinates: outPolys };
}
for (const f of countries.features) {
  const name = keep[f.id];
  if (name) { const g = clipGeom(f.geometry); if (g.coordinates.length) out.countries[name] = round(path(g)); }
}
// clip lon/lat lines to a slightly expanded window, splitting subpaths
function clipLine(coords, m = 0.35) {
  const inB = ([lo, la]) => lo >= WIN.lon0 - m && lo <= WIN.lon1 + m && la >= WIN.lat0 - m && la <= WIN.lat1 + m;
  const subs = []; let cur = [];
  for (const c of coords) {
    if (inB(c)) cur.push(c);
    else { if (cur.length > 1) subs.push(cur); cur = []; }
  }
  if (cur.length > 1) subs.push(cur);
  return subs;
}
function linesToPath(geom, name) {
  const lines = geom.type === 'LineString' ? [geom.coordinates] : geom.coordinates;
  let d = '';
  for (const line of lines) for (const sub of clipLine(line)) {
    d += sub.map((c, i) => `${i ? 'L' : 'M'}${proj(c).map(v => v.toFixed(1)).join(',')}`).join('');
  }
  return d;
}
const rivers = JSON.parse(fs.readFileSync('./rivers.geojson', 'utf8'));
for (const f of rivers.features) {
  const n = f.properties.name;
  if (n === 'Dnipro') out.rivers.dnipro = linesToPath(f.geometry);
  if (n === 'Pripyat') out.rivers.pripyat = linesToPath(f.geometry);
  if (n === 'Desna') out.rivers.desna = linesToPath(f.geometry);
}
const lakes = JSON.parse(fs.readFileSync('./lakes.geojson', 'utf8'));
for (const f of lakes.features) {
  if (f.properties.name === 'Kiev Reservoir') out.lakes.kiev_reservoir = round(path(f));
}
const P = (lo, la) => proj([lo, la]).map(v => Math.round(v));
out.points = {
  plant: P(30.10, 51.39), pripyat: P(30.06, 51.41), chernobyl: P(30.22, 51.27), kyiv: P(30.52, 50.45),
  zone_r: Math.abs(P(30.10, 51.39 + 30 / 111.0)[1] - P(30.10, 51.39)[1]),
  route: [[30.10, 51.39], [29.55, 51.72], [28.95, 52.05], [28.45, 52.38]].map(c => P(...c)),
};
fs.writeFileSync('/home/hatch/workspace/foreign-history-channel/chernobyl-ar/src/map_paths.json', JSON.stringify(out));
console.log('sizes:', Object.fromEntries(Object.entries(out.countries).map(([k, v]) => [k, v.length])),
  'dnipro', out.rivers.dnipro.length, 'pripyat', out.rivers.pripyat.length, 'reservoir', (out.lakes.kiev_reservoir || '').length);
console.log('points:', JSON.stringify(out.points));
