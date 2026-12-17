// OSM LineStrings from a prepared extract, or supplementary regional OSM
// GeoJSON sequences (osmium export). Never infer a structure from layer alone.
import { readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
const types = {
  motorway: 'major',
  trunk: 'major',
  primary: 'major',
  secondary: 'medium',
  tertiary: 'medium',
  residential: 'minor',
  unclassified: 'minor',
  service: 'service',
  living_street: 'minor',
  pedestrian: 'pedestrian',
  track: 'track',
  footway: 'path',
  cycleway: 'path',
  path: 'path',
  bridleway: 'path',
};
export function structures(rows) {
  const out = [];
  for (const s of rows) {
    if (!s.includes('"highway"') || (!s.includes('"bridge"') && !s.includes('"tunnel"'))) continue;
    const { geometry: g, properties: t } = JSON.parse(s.replace(/^\x1e/, ''));
    if (g?.type !== 'LineString' || !types[t.highway] || t.access === 'private' || t.footway === 'sidewalk') continue;
    const bridge = t.bridge && t.bridge !== 'no',
      tunnel = t.tunnel === 'yes';
    if (!!bridge === tunnel) continue;
    const layer = Number(t.layer ?? (bridge ? 1 : -1));
    if (!Number.isFinite(layer) || (bridge && layer < 0) || (tunnel && layer > 0)) continue;
    out.push([bridge ? 1 : -1, types[t.highway], layer, g.coordinates.map(([lon, lat]) => [lon, lat])]);
  }
  return out;
}
export function readSpans(file) {
  return structures(gunzipSync(readFileSync(file)).toString().split('\n'));
}
export function regional(dir = 'data/levels') {
  const bins = new Map();
  if (!existsSync(dir)) return [];
  for (const f of readdirSync(dir)
    .sort()
    .filter((f) => f.endsWith('.geojsonseq.gz'))) {
    for (const entry of readSpans(dir + '/' + f)) {
      const xs = entry[3].map((p) => Math.floor(p[0] * 10)),
        ys = entry[3].map((p) => Math.floor(p[1] * 10));
      for (let x = Math.min(...xs); x <= Math.max(...xs); x++)
        for (let y = Math.min(...ys); y <= Math.max(...ys); y++) {
          const key = x + '_' + y;
          if (!bins.has(key)) bins.set(key, []);
          bins.get(key).push(entry);
        }
    }
  }
  mkdirSync('public/map/levels', { recursive: true });
  for (const [k, v] of bins) writeFileSync('public/map/levels/' + k + '.json', JSON.stringify(v));
  return [...bins.keys()];
}
