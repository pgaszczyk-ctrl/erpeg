#!/usr/bin/env python3
"""RESOLVE Ecoregions 2017 (CC BY 4.0) → .cache/ziemia/eko.npy: numer ekoregionu (wiersz pliku + 1) w kratkach 0,1°, 0 = morze.
Uruchomienie: EKO=<folder z Ecoregions2017.shp> python3 -I scripts/ziemia/ekoregiony.py  (pyshp, Pillow)
Plik: https://storage.googleapis.com/teow2016/Ecoregions2017.zip"""
import sys, os, json
if os.environ.get('PYLIB'): sys.path.insert(0, os.environ['PYLIB'])
import numpy as np, shapefile
from PIL import Image, ImageDraw
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '.cache', 'ziemia'); os.makedirs(D, exist_ok=True)
r = shapefile.Reader(os.environ['EKO'] + '/Ecoregions2017', encoding='latin-1'); F = [f[0] for f in r.fields[1:]]
S = 2; im = Image.new('I', (3600 * S, 1800 * S)); g = ImageDraw.Draw(im); male = np.zeros((1800, 3600), 'i4'); opis = []
kol = []
for i in range(len(r)):
    s = r.shape(i); d = dict(zip(F, r.record(i))); opis.append([d['ECO_NAME'], d['BIOME_NUM'], d['REALM']]); P = list(s.parts) + [len(s.points)]
    for a, b in zip(P, P[1:]):
        q = np.array(s.points[a:b]); kol.append((-(np.ptp(q[:, 0]) * np.ptp(q[:, 1])), i, q))
# Od największych pierścieni do najmniejszych: dziura w regionie to osobny region i nadpisze ją jego własny pierścień.
kol.sort(key=lambda t: t[0])
for m, i, q in kol:
    p = np.stack([(q[:, 0] + 180) * 10 * S, (90 - q[:, 1]) * 10 * S], 1)
    pole = abs(np.dot(q[:, 0], np.roll(q[:, 1], 1)) - np.dot(q[:, 1], np.roll(q[:, 0], 1))) / 2; ccw = np.dot(q[:-1, 0], q[1:, 1]) - np.dot(q[1:, 0], q[:-1, 1])
    if ccw > 0: continue  # dziura (shapefile: przeciwnie do zegara)
    if pole > .02: g.polygon([tuple(v) for v in p], fill=i + 1)
    c = q.mean(0); y, x = int((90 - c[1]) * 10), int((c[0] + 180) * 10) % 3600
    if pole <= .02: male[min(1799, y), x] = i + 1
E = np.array(im)[::S, ::S].astype('i4'); E = np.where((E == 0) & (male > 0), male, E)
np.save(D + '/eko.npy', E.astype('u2')); json.dump(opis, open(D + '/eko.json', 'w'), ensure_ascii=False); print(int((E > 0).sum()), 'kratek lądu,', len(set(E.flat)) - 1, 'regionów z', len(opis))
