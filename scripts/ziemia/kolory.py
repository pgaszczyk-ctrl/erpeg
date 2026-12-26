#!/usr/bin/env python3
"""Prawdziwy kolor lądu: Sentinel-2 cloudless 2016, EOX (Copernicus), CC BY 4.0, przybliżenie 6 (ok. 2,4 km na piksel) → .cache/ziemia/s2/<x>_<y>.jpg.
Warstwa bez roku w nazwie = 2016. NOWSZE roczniki są niekomercyjne: nie używać. Spokojnie: 4 żądania naraz, tylko ląd, tylko raz (gra korzysta z gotowego pliku)."""
import os, subprocess, json, time, math
from concurrent.futures import ThreadPoolExecutor
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '.cache', 'ziemia'); os.makedirs(D + '/s2', exist_ok=True)
import numpy as np
L = np.load(D + '/eko.npy') > 0; Z = 6; N = 2 ** Z; t0 = time.time(); ile = float(os.environ.get('SEKUND', 100)); K = []
for y in range(N):
    a, b = [math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * q / N)))) for q in (y, y + 1)]
    if a < -58: continue
    for x in range(N):
        if L[max(0, int((90 - a) * 10)):int((90 - b) * 10) + 1, int(x * 3600 / N):int((x + 1) * 3600 / N) + 1].any(): K.append((x, y))
def w(k):
    f = f'{D}/s2/{k[0]}_{k[1]}.jpg'
    if os.path.exists(f) or time.time() - t0 > ile: return
    subprocess.run(['curl', '-sS', '-f', '-m', '30', '--retry', '4', '--retry-delay', '3', '-A', 'exp-lore-build', '-o', f, f'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{Z}/{k[1]}/{k[0]}.jpg'], stderr=subprocess.DEVNULL)
with ThreadPoolExecutor(4) as ex: list(ex.map(w, K))
print(len(os.listdir(D + '/s2')), 'z', len(K), round(time.time() - t0), 's')
