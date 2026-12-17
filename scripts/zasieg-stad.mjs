// Usage: node scripts/zasieg-stad.mjs 5_Sh_2010_Da.tif 5220170.mvt 5220171.mvt
// DOI and exact queries in docs/PRZEKAZANIE_chatgpt.md. Aggregation only, no individual locations.
import { VectorTile } from '@mapbox/vector-tile';
import { PbfReader } from 'pbf';
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const [, , tif, ...tiles] = process.argv;
const chamois = new Set();
for (const file of tiles) {
  const layer = new VectorTile(new PbfReader(readFileSync(file))).layers.occurrence;
  for (let i = 0; i < layer.length; i++) {
    const feature = layer.feature(i),
      p = feature.loadGeometry()[0][0];
    if (feature.properties.total < 4) continue;
    const x = (p.x * 512) / layer.extent,
      y = (p.y * 512) / layer.extent;
    if (!Number.isInteger(x) || !Number.isInteger(y)) throw Error('GBIF grid changed');
    chamois.add(y * 512 + x);
  }
}
// Regional livestock presence, not a population prediction for an individual pasture.
// Pool 3×3 GLW cells. Keep rows in runs, skipping oceans and sparse areas.
const rows = JSON.parse(
  execFileSync(
    'python3',
    [
      '-c',
      `
import json,sys,numpy as np
from osgeo import gdal
gdal.UseExceptions()
a=gdal.Open(sys.argv[1]).ReadAsArray()
assert a.shape==(2160,4320)
b=(a.reshape(720,3,1440,3).max(axis=(1,3))>=25)
print(json.dumps([np.flatnonzero(np.diff(np.r_[False,r,False])).tolist() for r in b]))
`,
      tif,
    ],
    { maxBuffer: 2000000 },
  ),
);
writeFileSync(
  'src/map/zasieg-stad.json',
  JSON.stringify({ sheep: rows, chamois: [...chamois].sort((a, b) => a - b) }) + '\n',
);
