#!/usr/bin/env python3
"""ESA WorldCover 2021 v200 (10 m, CC BY 4.0) → udziały 11 klas w kratkach 0,1° całego świata (.cache/ziemia/pokrycie.npy).
Z każdego pliku (3×3°) czyta tylko nagłówek i najmniejszy podgląd (żądania Range, ok. 100 kB zamiast 60 MB).
Uruchomienie: python3 -I scripts/ziemia/pokrycie.py  (numpy, imagecodecs; wznawia od miejsca przerwania)"""
import sys, os, struct, json, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '.cache', 'ziemia')
if os.environ.get('PYLIB'): sys.path.insert(0, os.environ['PYLIB'])
import numpy as np
import imagecodecs
B = 'https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_%s_Map.tif'
KLASY = [10, 20, 30, 40, 50, 60, 70, 80, 90, 95, 100]
def pobierz(u, a, b):
    for i in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers={'Range': f'bytes={a}-{b}'}), timeout=30) as r: return r.read()
        except urllib.error.HTTPError as e:
            if e.code in (403, 404): return None
            time.sleep(1.5 * 2 ** i)
        except Exception: time.sleep(1.5 * 2 ** i)
    raise RuntimeError(u)
def katalogi(h):
    e = '<' if h[:2] == b'II' else '>'
    big = struct.unpack(e + 'H', h[2:4])[0] == 43
    off = struct.unpack(e + ('Q' if big else 'I'), h[8:16] if big else h[4:8])[0]
    T = {1: 'B', 2: 'c', 3: 'H', 4: 'I', 16: 'Q', 12: 'd'}; out = []
    while off and off + 8 < len(h):
        n = struct.unpack(e + ('Q' if big else 'H'), h[off:off + (8 if big else 2)])[0]; p = off + (8 if big else 2); d = {}
        for _ in range(n):
            tag, ty = struct.unpack(e + 'HH', h[p:p + 4]); c = struct.unpack(e + ('Q' if big else 'I'), h[p + 4:p + (12 if big else 8)])[0]
            if ty in T:
                s = struct.calcsize(T[ty]) * c; q = p + (12 if big else 8)
                if s > (8 if big else 4): q = struct.unpack(e + ('Q' if big else 'I'), h[q:q + (8 if big else 4)])[0]
                if q + s <= len(h): d[tag] = struct.unpack(e + str(c) + T[ty], h[q:q + s])
                else: d[tag] = None
            p += 20 if big else 12
        out.append(d); off = struct.unpack(e + ('Q' if big else 'I'), h[p:p + (8 if big else 4)])[0]
    return out
def kafel(n):
    u = B % n; h = pobierz(u, 0, 131071)
    if h is None: return n, None
    k = katalogi(h); d = min((x for x in k if x.get(256) and x.get(324) and x.get(325)), key=lambda x: x[256][0])
    w, hh, tw, th = d[256][0], d[257][0], d[322][0], d[323][0]; o = np.zeros((hh, w), 'u1'); kom = d[259][0]
    for i, (a, s) in enumerate(zip(d[324], d[325])):
        if not s: continue
        b = h[a:a + s] if a + s <= len(h) else pobierz(u, a, a + s - 1)
        t = np.frombuffer(imagecodecs.zlib_decode(b) if kom in (8, 32946) else imagecodecs.lzw_decode(b), 'u1').reshape(th, tw)
        if (d.get(317) or (1,))[0] == 2: t = np.cumsum(t, 1, dtype='u1')
        y, x = i // -(-w // tw) * th, i % -(-w // tw) * tw; o[y:y + th, x:x + tw] = t[:hh - y, :w - x]
    r = np.zeros((30, 30, 12), 'f4'); yy = np.arange(hh) * 30 // hh; xx = np.arange(w) * 30 // w
    for j, c in enumerate(KLASY + [0]): np.add.at(r[..., j], (yy[:, None], xx[None, :]), (o == c).astype('f4'))
    return n, (r / np.maximum(r.sum(2, keepdims=True), 1) * 255).round().astype('u1')
def main():
    os.makedirs(D, exist_ok=True); p, q = D + '/pokrycie.npy', D + '/pokrycie-gotowe.json'
    S = np.load(p) if os.path.exists(p) else np.zeros((1800, 3600, 12), 'u1'); G = set(json.load(open(q))) if os.path.exists(q) else set()
    ile = float(os.environ.get('SEKUND', 100)); t0 = time.time()
    N = [(la, lo, f"{'N' if la >= 0 else 'S'}{abs(la):02d}{'E' if lo >= 0 else 'W'}{abs(lo):03d}") for la in range(-60, 84, 3) for lo in range(-180, 180, 3)]
    if os.environ.get('TYLKO'): N = [x for x in N if x[2] in os.environ['TYLKO'].split(',')]
    N = [x for x in N if x[2] not in G]; M = {x[2]: x for x in N}
    def praca(x): return kafel(x[2]) if time.time() - t0 < ile else (x[2], 'pozniej')
    with ThreadPoolExecutor(24) as ex:
        for n, r in ex.map(praca, N):
            if isinstance(r, str): continue
            G.add(n)
            if r is not None: la, lo, _ = M[n]; y = (90 - la - 3) * 10; x = (lo + 180) * 10; S[y:y + 30, x:x + 30] = r
    np.save(p, S); json.dump(sorted(G), open(q, 'w')); print(len(G), 'z', 48 * 120, 'kafli, ląd w', int((S[..., :11].sum(2) > 0).sum()), 'kratkach,', round(time.time() - t0), 's')
if __name__ == '__main__': main()
