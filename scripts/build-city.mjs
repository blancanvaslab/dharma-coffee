/**
 * Builds the Semarang city plan for the last chapter of Our Story from OpenStreetMap data
 * (© OpenStreetMap contributors, ODbL 1.0). Streets, rivers and railways around
 * Jl. Wotgandul Barat are fetched from the Overpass API, simplified, and written to
 * src/data/city.ts as SVG paths in metres east / south of No. 14 (local Web Mercator).
 *
 *   node scripts/build-city.mjs                          fetch from Overpass
 *   node scripts/build-city.mjs city.json region.json    use saved Overpass responses
 *
 * Two queries: every street around No. 14, and the main roads of greater Semarang for the
 * approach. Lines are cut where they leave the Natural Earth coastline the atlas draws, so no
 * road ever runs into the sea of the map.
 *
 * Nothing is drawn by hand: every line is an OSM way, and every label is an OSM name.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { feature } from 'topojson-client';
import { geoBounds, geoContains } from 'd3-geo';

const root = fileURLToPath(new URL('..', import.meta.url));
const ORIGIN = { lon: 110.42453, lat: -6.97891 }; // Jl. Wotgandul Barat No. 14 (src/content.ts)
const BBOX = [-7.01, 110.385, -6.945, 110.465]; // south, west, north, east
const ROADS =
  'motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|motorway_link|trunk_link|primary_link|secondary_link|tertiary_link';
const QUERY = `[out:json][timeout:90];(way["highway"~"^(${ROADS})$"](${BBOX});way["waterway"~"^(river|canal)$"](${BBOX});way["railway"="rail"](${BBOX}););out tags geom;`;
const REGION_BBOX = [-7.16, 110.22, -6.9, 110.62];
const REGION_QUERY = `[out:json][timeout:90];(way["highway"~"^(motorway|trunk|primary|motorway_link|trunk_link)$"](${REGION_BBOX}););out tags geom;`;

async function load(file, query) {
  if (file) return JSON.parse(readFileSync(file, 'utf8'));
  for (let i = 0; i < 10; i++) {
    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': 'map-build-script/1.0' },
      body: 'data=' + encodeURIComponent(query),
    });
    const text = await res.text();
    if (text.startsWith('{')) return JSON.parse(text);
    await new Promise((r) => setTimeout(r, 10000 * (i + 1)));
  }
  throw new Error('Overpass did not answer, try again later');
}

// Local Web Mercator around the origin, in metres (x east, y south): the same projection as the atlas
const R = Math.PI / 180;
const EARTH = 6378137;
const k = Math.cos(ORIGIN.lat * R);
const mercY = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * R) / 2));
const local = (lon, lat) => [(lon - ORIGIN.lon) * R * EARTH * k, -(mercY(lat) - mercY(ORIGIN.lat)) * EARTH * k];

// Douglas-Peucker, tolerance in metres
function simplify(pts, tol) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = pts[a];
    const [bx, by] = pts[b];
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    let max = 0;
    let idx = -1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((pts[i][0] - ax) * dy - (pts[i][1] - ay) * dx) / len;
      if (d > max) {
        max = d;
        idx = i;
      }
    }
    if (max > tol && idx > 0) {
      keep[idx] = 1;
      stack.push([a, idx], [idx, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

const toPath = (pts) => {
  let d = `M${Math.round(pts[0][0])} ${Math.round(pts[0][1])}`;
  let [px, py] = [Math.round(pts[0][0]), Math.round(pts[0][1])];
  for (let i = 1; i < pts.length; i++) {
    const x = Math.round(pts[i][0]);
    const y = Math.round(pts[i][1]);
    if (x === px && y === py) continue;
    d += `l${x - px} ${y - py}`;
    [px, py] = [x, y];
  }
  return d;
};

const classOf = (t) => {
  if (t.waterway) return 'river';
  if (t.railway) return 'rail';
  const h = t.highway.replace('_link', '');
  if (/motorway|trunk|primary|secondary/.test(h)) return 'major';
  if (/tertiary|unclassified/.test(h)) return 'minor';
  return 'local';
};

// Natural Earth land around Semarang, the same coastline as the atlas
const topo = JSON.parse(readFileSync(root + 'node_modules/world-atlas/land-10m.json', 'utf8'));
const landAll = feature(topo, topo.objects.land);
const near = landAll.features.flatMap((f) =>
  (f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : [f.geometry.coordinates])
    .map((coordinates) => ({ type: 'Feature', geometry: { type: 'Polygon', coordinates } }))
    .filter((g) => {
      const [[w, s], [e, n]] = geoBounds(g);
      return e > REGION_BBOX[1] && w < REGION_BBOX[3] && n > REGION_BBOX[0] && s < REGION_BBOX[2];
    }),
);
const land = { type: 'FeatureCollection', features: near };
const onLand = (lon, lat) => geoContains(land, [lon, lat]);
/** Splits a way into the runs that stay on land */
const landRuns = (geometry) => {
  const runs = [];
  let run = [];
  for (const g of geometry) {
    if (onLand(g.lon, g.lat)) run.push(local(g.lon, g.lat));
    else {
      if (run.length > 1) runs.push(run);
      run = [];
    }
  }
  if (run.length > 1) runs.push(run);
  return runs;
};

const data = await load(process.argv[2], QUERY);
const region = await load(process.argv[3], REGION_QUERY);
const out = { regional: '', major: '', minor: '', local: '', rail: '', river: '', home: '' };
const named = new Map();
const LOCAL_RADIUS = 3000;

for (const e of data.elements) {
  if (!e.geometry || e.geometry.length < 2) continue;
  const cls = classOf(e.tags);
  const pts = e.geometry.map((g) => local(g.lon, g.lat));
  if (cls === 'local' && pts.every(([x, y]) => Math.hypot(x, y) > LOCAL_RADIUS)) continue;
  const tol = cls === 'local' ? 4 : 2.5;
  for (const run of cls === 'river' ? [pts] : landRuns(e.geometry)) {
    const s = simplify(run, tol);
    if (s.length < 2) continue;
    const d = toPath(s);
    if (e.tags.name === 'Jalan Wotgandul Barat') out.home += d;
    else out[cls] += d;
  }
  if (e.tags.name) {
    const list = named.get(e.tags.name) ?? [];
    list.push(pts);
    named.set(e.tags.name, list);
  }
}

// Main roads of greater Semarang, for the approach from the regional view
for (const e of region.elements) {
  if (!e.geometry || e.geometry.length < 2) continue;
  for (const run of landRuns(e.geometry)) {
    const s = simplify(run, 18);
    if (s.length >= 2) out.regional += toPath(s);
  }
}

// Selective labels, each placed on the longest straight run of its own OSM way near No. 14
const STREETS = [
  ['Jalan Wotgandul Barat', 'Wotgandul Barat', 0],
  ['Jalan Gajah Mada', 'Jl. Gajah Mada'],
  ['Jalan Pemuda', 'Jl. Pemuda'],
  ['Jalan Pekojan', 'Jl. Pekojan'],
  ['Jalan Pandanaran', 'Jl. Pandanaran'],
  ['Jalan Dokter Cipto', 'Jl. Dr. Cipto'],
  ['Sungai Semarang', 'Sungai Semarang'],
  ['Banjir Kanal Barat', 'Banjir Kanal Barat'],
];
const streetLabels = [];
for (const [osm, text, minDist = 140] of STREETS) {
  const ways = named.get(osm);
  if (!ways) {
    console.warn('missing', osm);
    continue;
  }
  let best = null;
  for (const pts of ways) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[i + 1];
      const len = Math.hypot(bx - ax, by - ay);
      const mx = (ax + bx) / 2;
      const my = (ay + by) / 2;
      const dist = Math.hypot(mx, my);
      if (dist > 2600 || dist < minDist || len < 60) continue;
      const score = len - dist * 0.25;
      if (!best || score > best.score) best = { score, x: mx, y: my, a: (Math.atan2(by - ay, bx - ax) * 180) / Math.PI };
    }
  }
  if (!best) {
    console.warn('no segment for', osm);
    continue;
  }
  let a = best.a;
  if (a > 90) a -= 180;
  if (a < -90) a += 180;
  streetLabels.push({ text, home: osm === 'Jalan Wotgandul Barat', x: Math.round(best.x), y: Math.round(best.y), angle: Math.round(a), water: /Sungai|Kanal/.test(text) });
}

// Districts and stations: OSM place / station nodes (coordinates from the Overpass query of Dec 2026)
const PLACES = [
  { text: 'Pecinan', lon: 110.4251185, lat: -6.9748863, kind: 'district' },
  { text: 'Kranggan', lon: 110.425876, lat: -6.9764397, kind: 'district' },
  { text: 'Kauman', lon: 110.4245682, lat: -6.9724037, kind: 'district' },
  { text: 'Jagalan', lon: 110.4301655, lat: -6.9802859, kind: 'district' },
  { text: 'Sekayu', lon: 110.413759, lat: -6.9804477, kind: 'district' },
  { text: 'Purwodinatan', lon: 110.4289409, lat: -6.9714236, kind: 'district' },
  { text: 'Semarang Poncol', lon: 110.4146257, lat: -6.9728706, kind: 'station' },
  { text: 'Semarang Tawang', lon: 110.4277247, lat: -6.9641258, kind: 'station' },
];
const placeLabels = PLACES.map((p) => {
  const [x, y] = local(p.lon, p.lat);
  return { text: p.text, x: Math.round(x), y: Math.round(y), kind: p.kind };
});

const head = `/* Generated by scripts/build-city.mjs. Do not edit by hand.
   Source: © OpenStreetMap contributors, ODbL 1.0 (openstreetmap.org/copyright). Overpass API, ${data.osm3s?.timestamp_osm_base ?? ''}.
   Coastline cut: Natural Earth 1:10m land (public domain). */
`;
writeFileSync(
  root + 'src/data/city.ts',
  `${head}
/** Paths in metres east (x) and south (y) of Jl. Wotgandul Barat No. 14, local Web Mercator. */
export const city = ${JSON.stringify(out)};

export const cityStreetLabels = ${JSON.stringify(streetLabels)};

export const cityPlaceLabels = ${JSON.stringify(placeLabels)};
`,
);
console.log(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, Math.round(v.length / 1024) + ' KB'])), streetLabels);
