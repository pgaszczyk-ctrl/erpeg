#!/usr/bin/env python3
"""Składa public/ziemia/<kolumna>_<wiersz>.bin (kafle 10°×10°, 100×100 kratek 0,1°) z danych .cache/ziemia:
eko.npy (ekoregiony.py), pokrycie.npy (pokrycie.py), s2/ (kolory.py) i przypisania regiony.json → numer profilu w src/content/flora.ts.
Kafel = zlib z 9 warstw po 10 000 bajtów: profil, mech %, goła ziemia %, podkład (0 nic, 1 las, 2 krzewy, 3 trawa, 4 pole, 5 goła, 6 lód, 7 mokradło),
kolor ciemny i jasny gołej ziemi (każdy jako 2 bajty RGB565), rezerwa. Same morza: brak pliku."""
import os, re, json, math, zlib, sys
import numpy as np
from PIL import Image
KAT = os.path.dirname(os.path.abspath(__file__)); D = KAT + '/../../.cache/ziemia'; OUT = KAT + '/../../public/ziemia'
E = np.load(D + '/eko.npy').astype(int); W = np.load(D + '/pokrycie.npy').astype(float) / 2.55; O = json.load(open(D + '/eko.json')); R = json.load(open(KAT + '/regiony.json'))
ID = re.findall(r"\{ id: '(\w+)'", open(KAT + '/../../src/content/flora.ts').read())
def profil(n, b, k):
    for p, r in R:
        if re.search(r, n): return p
    if b in (1, 3): return ('dzungla_ameryki' if k == 'Neotropic' or k == 'Nearctic' else 'dzungla_afryki' if k == 'Afrotropic' else 'dzungla_azji') if b == 1 else 'gory_iglaste'
    if b == 2: return 'suchy_tropik'
    if b == 4: return 'appalachy' if k == 'Nearctic' else 'gory_iglaste' if 'Himalaya' in n else 'step' if 'steppe' in n else 'europa'
    if b == 5: return 'gory_iglaste'
    if b == 6: return 'tajga'
    if b == 7: return 'sawanna' if k == 'Afrotropic' else 'suchy_tropik'
    if b == 8: return 'preria' if k in ('Nearctic', 'Neotropic') else 'step'
    if b == 10: return 'sawanna' if k == 'Afrotropic' else 'hale'
    if b == 12: return 'srodziemnomorski'
    if b == 13: return 'polpustynia'
    return 'europa'
T = [0] + [ID.index(profil(n, int(b), k)) for n, b, k in O]
if '-v' in sys.argv:
    g = {}
    for (n, *_), t in zip(O, T[1:]): g.setdefault(ID[t], []).append(n)
    for k in ID: print(f'{k} ({len(g.get(k, []))}):', '; '.join(g.get(k, []))[:420])
F = np.array(T)[E]; lad = E > 0
# Brzegi i małe wyspy: kratki morza dostają profil najbliższego lądu (do 4 kratek), żeby plaża i molo miały właściwą ziemię.
def rozlej(A, m, n):
    A = A.copy(); m = m.copy()
    for _ in range(n):
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)):
            q = np.roll(m, (dy, dx), (0, 1)) & ~m; A[q] = np.roll(A, (dy, dx), (0, 1))[q]; m |= q
    return A, m
# Kolory: piksele z6 na kratkę; bierzemy te, które nie są zielone ani wodą.
Z = 6; N = 256 * 2 ** Z; S = {}
def s2(x, y):
    k = (x, y)
    if k not in S:
        p = f'{D}/s2/{x}_{y}.jpg'
        S[k] = np.asarray(Image.open(p).convert('RGB')).astype('f4') if os.path.exists(p) and os.path.getsize(p) > 500 else None
    return S[k]
C = np.zeros((1800, 3600, 3), 'f4'); J = np.zeros((1800, 3600, 3), 'f4'); wag = np.zeros((1800, 3600), 'f4')
gola = W[..., 5]
for ty in range(2 ** Z):
    pasy = {}
    yy = np.arange(ty * 256, ty * 256 + 256); la = np.degrees(np.arctan(np.sinh(np.pi * (1 - 2 * (yy + .5) / N)))); gy = np.clip(((90 - la) * 10).astype(int), 0, 1799)
    for tx in range(2 ** Z):
        a = s2(tx, ty)
        if a is None: continue
        gx = (np.arange(tx * 256, tx * 256 + 256) + .5) * 3600 / N; gx = gx.astype(int)
        r, g, b = a[..., 0], a[..., 1], a[..., 2]; L = a.sum(2) / 3
        ok = (g <= np.maximum(r, b) * 1.06) & ~((b > r * 1.18) & (L < 95)) & (L > 14) & (L < 235)
        if not ok.any(): continue
        k = (gy[:, None] * 3600 + gx[None, :])[ok]; q = a[ok]; l = L[ok]; o = np.lexsort((l, k)); k, q = k[o], q[o]
        u, i, n = np.unique(k, return_index=True, return_counts=True)
        cs = np.concatenate([np.zeros((1, 3)), np.cumsum(q, 0, dtype='f8')])
        m = np.maximum(1, (n * .3).astype(int))
        yy2, xx2 = u // 3600, u % 3600
        C[yy2, xx2] += (cs[i + m] - cs[i]); J[yy2, xx2] += (cs[i + n] - cs[i + n - m]); wag[yy2, xx2] += m
    S.clear()
m = wag > 0; C[m] /= wag[m, None]; J[m] /= wag[m, None]
C, m1 = rozlej(C, m & lad, 25); J, _ = rozlej(J, m & lad, 25)
SOL = (gola > 55) & (W[..., 6] < 2) & (C.mean(2) > 175) & (J.max(2) - J.min(2) < 34)  # białe solniska (Uyuni)
# Zdjęcia są ciemne i przymglone: rozjaśnienie, trochę więcej nasycenia i różnicy między tonem ciemnym a jasnym.
def popraw(a, cel):
    a = a.copy(); L = a.mean(2, keepdims=True); a = L + (a - L) * np.clip(1.4 - (L - 95) / 210, .92, 1.4); a[..., 1] *= 1 - np.clip((L[..., 0] - 120) / 900, 0, .1)
    L2 = 255 * np.clip(L / 255, 0, 1) ** .72 * cel; L2 = np.where(L2 > 150, 150 + (L2 - 150) * .55, L2); return np.clip(a * L2 / np.maximum(L, 1), 0, 250)
C, J = popraw(C, .92), popraw(J, 1.12)
# Gdzie gołej ziemi prawie nie ma, zdjęcie widzi przez mgłę zielony las: tam zwykły brąz zamiast sinego koloru.
siny = np.clip((1.22 - C[..., 0] / np.maximum(C[..., 2], 1)) / .2, 0, 1) * np.clip((18 - W[..., 5] - W[..., 10]) / 12, 0, 1)
WUL = np.isin(F, [ID.index(q) for q in ('islandia', 'laurowy', 'wulkaniczna')])[..., None]
C = C + siny[..., None] * (np.where(WUL, [58, 55, 60], [96, 78, 54]) - C); J = J + siny[..., None] * (np.where(WUL, [112, 107, 110], [154, 131, 96]) - J)
d = J.mean(2) - C.mean(2); brak = np.maximum(0, 26 - d)[..., None]; C = np.clip(C - brak * .45, 8, 250); J = np.clip(J + brak * .55, 8, 250)
def c565(a): a = a.astype(int); v = (a[..., 0] >> 3) << 11 | (a[..., 1] >> 2) << 5 | (a[..., 2] >> 3); return v
F2, m2 = rozlej(np.where(SOL, ID.index('solnisko'), F), lad, 4)
K = np.stack([W[..., 0] + W[..., 9], W[..., 1], W[..., 2], W[..., 3], W[..., 5] + W[..., 10], W[..., 6], W[..., 8]], 2); suma = K.sum(2); P = np.where(suma > 4, K.argmax(2) + 1, 0)
bezw = np.maximum(1, W[..., :7].sum(2) + W[..., 8] + W[..., 9] + W[..., 10]); mech = W[..., 10] / bezw * 100; gol = W[..., 5] / bezw * 100
c, j = c565(C), c565(J)
os.makedirs(OUT, exist_ok=True)
for f in os.listdir(OUT): os.remove(OUT + '/' + f)
ile = 0
for wy in range(18):
    for wx in range(36):
        s = np.s_[wy * 100:wy * 100 + 100, wx * 100:wx * 100 + 100]
        if not m2[s].any(): continue
        b = np.stack([np.where(m2[s], F2[s], 255), mech[s], gol[s], P[s], c[s] >> 8, c[s] & 255, j[s] >> 8, j[s] & 255, np.zeros((100, 100))]).round().astype('u1')
        b[1:, ~m2[s]] = 0
        z = zlib.compress(b.tobytes(), 9); open(f'{OUT}/{wx}_{wy}.bin', 'wb').write(z); ile += len(z)
print(len(os.listdir(OUT)), 'plików,', ile // 1024, 'kB; mech maks', mech.max().round())
for n, la, lo in [('Landmannalaugar', 63.983, -19.06), ('Sprengisandur', 64.65, -18.4), ('Reynisfjara', 63.404, -19.045), ('Furnas', 37.76, -25.32), ('Tarnica', 49.075, 22.726), ('Lublin', 51.25, 22.57), ('Uluru', -25.34, 131.03), ('Sahara', 23, 10), ('Grand Canyon', 36.1, -112.1), ('Uyuni', -20.1, -67.5), ('Danxia', 38.97, 100.07), ('Angel', 5.97, -62.53), ('Hawaje', 19.42, -155.29), ('Serengeti', -2.33, 34.83), ('Olympic NP', 47.86, -123.93), ('Szkocja', 57.0, -5.0)]:
    y, x = int((90 - la) * 10), int((lo + 180) * 10); print(f"{n:16} {ID[F2[y, x]]:18} mech {mech[y, x]:3.0f} goła {gol[y, x]:3.0f} podkład {P[y, x]} ", '#%02x%02x%02x' % tuple(int(v) for v in C[y, x]), '#%02x%02x%02x' % tuple(int(v) for v in J[y, x]))
