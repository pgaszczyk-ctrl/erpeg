"""Offline waterway=waterfall index. GeoNames CC BY 4.0, OSM contributors ODbL.
python scripts/wodospady.py allCountries.zip data/*.geojsonseq.gz *.osm.pbf
Only the .pbf reader needs pyosmium. Pass planet.osm.pbf or regional extracts.
"""
import gzip
import json
import math
import sys
import zipfile
from pathlib import Path

points = {}


def add(lat, lon, height=None, osm=True):
    try:
        metres = max(0, round(float(height)))
    except (ValueError, TypeError):
        metres = 0
    key = round(lat, 7), round(lon, 7)
    # Negative = less precise gazetteer location, zero = confirmed OSM without height.
    points[key] = max(points.get(key, -1), metres if osm else -1)


for path in sys.argv[1:]:
    if path.endswith('.pbf'):
        import osmium
        nodes = osmium.FileProcessor(path, osmium.osm.NODE).with_filter(
            osmium.filter.TagFilter(('waterway', 'waterfall')))
        for node in nodes:
            add(node.location.lat, node.location.lon, node.tags.get('height'))
    elif path.endswith('.zip'):
        with zipfile.ZipFile(path) as archive, archive.open('allCountries.txt') as rows:
            for row in rows:
                if b'\tH\tFLLS\t' in row:
                    fields = row.split(b'\t')
                    add(float(fields[4]), float(fields[5]), osm=False)
    elif path.endswith('.geojsonseq.gz'):
        with gzip.open(path) as rows:
            for row in rows:
                if b'waterfall' not in row:
                    continue
                f = json.loads(row.lstrip(b'\x1e'))
                p = f['properties']
                if f['geometry']['type'] == 'Point' and p.get('waterway') == 'waterfall':
                    lon, lat = f['geometry']['coordinates']
                    add(lat, lon, p.get('height'))
    else:
        raise ValueError(path)

if not points:
    raise ValueError('No waterfall records')
grid = {}
for (lat, lon), height in sorted(points.items()):
    cell = math.floor(lat) * 360 + math.floor(lon)
    grid.setdefault(cell, []).extend([lat, lon, height])
Path('src/map/wodospady.json').write_text(json.dumps(grid, separators=(',', ':'))+'\n')
print(len(points), 'waterfalls in', len(grid), 'cells')
