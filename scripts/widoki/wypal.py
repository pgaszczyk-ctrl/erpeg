#!/usr/bin/env python3
"""Prawdziwa rzeźba i kolory wokół cudu świata → public/widoki/<id>.bin (kilkadziesiąt kB), z których gra rysuje „Popatrz” (src/gen/widokTerenu.ts).
Źródła: wysokości AWS Terrarium (te same co w grze), kolor Sentinel-2 cloudless 2016 EOX (CC BY 4.0; NOWSZE roczniki niekomercyjne – nie używać),
pokrycie ESA WorldCover 2021 (CC BY 4.0). Pobiera raz do .cache/widoki, po 4 żądania naraz. Miejsca i kadry: scripts/widoki/miejsca.json.
Uruchomienie: PYLIB=<katalog z imagecodecs> python3 -I scripts/widoki/wypal.py matterhorn fudzi …   (bez nazw = wszystkie, których brakuje)
Siatka biegunowa wokół oka: NA kierunków × NR odległości (gęściej tam, gdzie coś widać); komórek niewidocznych nie zapisuje."""
import sys, os, json, math, time, zlib, struct, subprocess, io
from concurrent.futures import ThreadPoolExecutor
K = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); C = K + '/.cache/widoki'; os.makedirs(C, exist_ok=True)
sys.path.insert(0, K + '/scripts/ziemia')
if os.environ.get('PYLIB'): sys.path.insert(0, os.environ['PYLIB'])
import numpy as np
from PIL import Image
import pokrycie as P
import imagecodecs
R0 = 6371000.0
NA, NR = 384, 320
ZR = {'t': 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png', 's': 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg'}
def plik(co, z, x, y):
    f = f'{C}/{co}/{z}_{x}_{y}'
    if not os.path.exists(f):
        os.makedirs(os.path.dirname(f), exist_ok=True)
        subprocess.run(['curl', '-sS', '-f', '-m', '40', '--retry', '5', '--retry-delay', '2', '-A', 'exp-lore-build', '-o', f, ZR[co].format(z=z, x=x, y=y)], stderr=subprocess.DEVNULL)
    return f if os.path.exists(f) else None
def probki(co, z, lat, lon):
    """Dwuliniowo z kafelków web mercator."""
    n = 2 ** z * 256; fx = (lon + 180) / 360 * n - .5; s = np.sin(np.radians(lat)); fy = (.5 - np.log((1 + s) / (1 - s)) / (4 * math.pi)) * n - .5
    ix, iy = np.floor(fx).astype(int), np.floor(fy).astype(int); kaf = {(a // 256 % 2 ** z, b // 256) for dx in (0, 1) for dy in (0, 1) for a, b in np.unique(np.stack([(ix + dx).ravel(), (iy + dy).ravel()]) // 256, axis=1).T * 256}
    kaf = sorted(kaf); T = {}
    with ThreadPoolExecutor(4) as ex:
        for k, f in zip(kaf, ex.map(lambda k: plik(co, z, *k), kaf)):
            if f:
                a = np.asarray(Image.open(f).convert('RGB')).astype('f4'); T[k] = (a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768)[..., None] if co == 't' else a
    kan = 1 if co == 't' else 3; out = np.zeros(lat.shape + (kan,), 'f4'); brak = np.zeros(lat.shape, bool)
    for dx in (0, 1):
        for dy in (0, 1):
            x, y = ix + dx, iy + dy; w = np.abs(1 - dx - (fx - ix)) * np.abs(1 - dy - (fy - iy)); v = np.zeros_like(out); tx, ty = x // 256 % 2 ** z, y // 256
            for k in kaf:
                m = (tx == k[0]) & (ty == k[1])
                if not m.any(): continue
                if k in T: v[m] = T[k][y[m] % 256, x[m] % 256]
                else: brak |= m
            out += v * w[..., None]
    return out, brak
KAT = {}
def pokrycie(lat, lon, poziom):
    """Klasa WorldCover (najbliższy piksel) z podglądu ok. 10·2^poziom m."""
    o = np.zeros(lat.shape, 'u1'); la = np.floor(lat / 3).astype(int) * 3; lo = np.floor(lon / 3).astype(int) * 3
    for a, b in {(int(p), int(q)) for p, q in zip(la.ravel(), lo.ravel())}:
        n = f"{'N' if a >= 0 else 'S'}{abs(a):02d}{'E' if b >= 0 else 'W'}{abs(b):03d}"; u = P.B % n; m = (la == a) & (lo == b)
        if n not in KAT: h = P.pobierz(u, 0, 262143); KAT[n] = h and [x for x in P.katalogi(h) if x.get(256)]
        if not KAT[n]: o[m] = 80; continue
        d = sorted(KAT[n], key=lambda x: -x[256][0])[min(poziom, len(KAT[n]) - 1)]; w, hh, tw, th = d[256][0], d[257][0], d[322][0], d[323][0]
        x = np.clip(((lon - b) / 3 * w).astype(int), 0, w - 1); y = np.clip(((a + 3 - lat) / 3 * hh).astype(int), 0, hh - 1); nr = y // th * -(-w // tw) + x // tw
        if not d.get(324) or not d.get(325):
            print('bez spisu', n, poziom); o[m] = 0; continue
        for i in np.unique(nr[m]):
            f = f'{C}/w/{n}_{poziom}_{i}'
            if not os.path.exists(f):
                os.makedirs(C + '/w', exist_ok=True); s = d[325][i]; open(f, 'wb').write(P.pobierz(u, d[324][i], d[324][i] + s - 1) if s else b'')
            r = open(f, 'rb').read()
            if not r: continue
            t = np.frombuffer(imagecodecs.zlib_decode(r) if d[259][0] in (8, 32946) else imagecodecs.lzw_decode(r), 'u1').reshape(th, tw)
            if (d.get(317) or (1,))[0] == 2: t = np.cumsum(t, 1, dtype='u1')
            q = m & (nr == i); o[q] = t[y[q] % th, x[q] % tw]
    return o
def warstwami(r, prog, f):
    """Bliżej dokładniejsze kafelki, płynnie zszyte na granicy."""
    out = None
    for i, (z, do) in enumerate(prog):
        od = prog[i - 1][1] if i else 0; m = (r > od * .8) & (r <= do * 1.0001)
        if not m.any(): continue
        v = f(z, m); out = np.zeros(r.shape + v.shape[1:], 'f4') if out is None else out
        w = np.ones(m.sum()) if not i else np.clip((r[m] - od * .8) / (od * .2), 0, 1); w = w[:, None] if v.ndim > 1 else w; out[m] = out[m] * (1 - w) + v * w
    return out
def wypal(id, c):
    t0 = time.time(); la0, lo0 = c['oko']; daleko = c.get('daleko', 40) * 1000; bliz = c.get('blisko', 12.0)
    if 'cel' in c:
        a, b = map(math.radians, (la0, c['cel'][0])); dl = math.radians(c['cel'][1] - lo0)
        az = math.degrees(math.atan2(math.sin(dl) * math.cos(b), math.cos(a) * math.sin(b) - math.sin(a) * math.cos(b) * math.cos(dl)))
        odl = R0 * math.acos(min(1, math.sin(a) * math.sin(b) + math.cos(a) * math.cos(b) * math.cos(dl)))
    else: az, odl = c['kierunek'], 0
    szer = c.get('szer', 100); A = np.radians(az + (np.arange(NA) / (NA - 1) - .5) * szer)
    G = np.geomspace(bliz, daleko, 900); aa, rr = np.meshgrid(A, G)  # [r, az]
    d = rr / R0; sla = math.radians(la0); lat = np.arcsin(math.sin(sla) * np.cos(d) + math.cos(sla) * np.sin(d) * np.cos(aa)); lon = math.radians(lo0) + np.arctan2(np.sin(aa) * np.sin(d) * math.cos(sla), np.cos(d) - math.sin(sla) * np.sin(lat))
    lat, lon = np.degrees(lat), (np.degrees(lon) + 540) % 360 - 180
    k = math.cos(sla)  # piksel mercatora maleje ku biegunom
    zt = 14 if c.get('dokladnie') else 13
    H = warstwami(rr, [(zt, 2500), (12, 9000), (10, 30000), (8, 1e9)], lambda z, m: probki('t', z, lat[m], lon[m])[0][:, 0])
    B = warstwami(rr, [(14, 1800), (12, 7000), (10, 28000), (8, 1e9)], lambda z, m: probki('s', z, lat[m], lon[m])[0])
    W = np.zeros(rr.shape, 'u1')
    for lv, a, b in ((1, 0, 2500), (3, 2500, 14000), (5, 14000, 1e9)):
        m = (rr > a) & (rr <= b)
        if m.any(): W[m] = pokrycie(lat[m], lon[m], lv)
    W[(W == 0) & (H <= 1)] = 80
    z0 = float(probki('t', zt, np.array([la0]), np.array([lo0]))[0][0, 0]); 
    if 'wys' in c: z0 = c['wys']
    if 'wys' not in c: z0 = max(z0, float(np.percentile(H[G < 45], 88)))  # stoimy na miejscu, z którego coś widać, nie w dołku
    H = np.where((W == 80) & (H < 1) & (H > -60), np.maximum(H, 0) * 0, H)  # morze bez dna
    krz = rr ** 2 / (2 * R0) * .87; nad = c.get('nad', 3)
    if odl > 900:  # pagórek albo las tuż przed nami nie może zasłaniać celu: podnosimy oko, aż go widać
        T0 = H + (W == 10) * 15 - krz; sr = slice(int(NA / 2 - 5 / szer * NA), int(NA / 2 + 5 / szer * NA) + 1); cel = (G > odl * .8) & (G < odl * 1.25); przed = G < odl * .8
        naj = (-1, nad)
        for n in (nad, 6, 10, 16, 25, 40, 60, 90):
            if n < nad: continue
            e = (T0[:, sr] - z0 - n) / G[:, None]; a = e[cel].max(0); p = e[przed].max(0); d2 = np.maximum(a, a.max() * .5 - .02); pod = np.minimum(a.max() - .035, a.max() * .55)
            u = float((p < np.maximum(pod, d2 - .05)).mean())
            if u > naj[0] + .12: naj = (u, n)
            if u > .7: break
        nad = naj[1]
    oko = z0 + nad
    # Cień na stoku bywa w mapie pokrycia wodą: woda leży płasko.
    st = np.hypot(np.gradient(H, axis=0) / np.maximum(1, np.gradient(rr, axis=0)), np.gradient(H, axis=1) / np.maximum(1, rr * math.radians(szer) / (NA - 1))); W[(W == 80) & (st > .07) & ((H > 2) | (H < -20))] = 60
    # Co widać z oka i z podniesionej kamery.
    wid = np.zeros(rr.shape, bool)
    for wz in (0, c.get('dzwig', 40) * .5, c.get('dzwig', 40)):
        e = (H + (W == 10) * 15 - krz - oko - wz) / rr; mx = np.maximum.accumulate(e, 0); wid |= e >= mx - .0012
    # Okręgi: równo w skali logarytmicznej, dwa razy gęściej tam, gdzie widać skoki (grań, krawędź kanionu); pod nogami rzadko.
    sk = np.abs(np.diff((H - krz) / rr, axis=0, prepend=((H - krz) / rr)[:1])); sk[G < 250] = 0; sk = (sk * wid).mean(1); sk = np.convolve(np.pad(sk, 6, 'edge'), np.ones(13) / 13, 'valid')
    waga = np.where(G < 120, .25, .6 + .4 * wid.mean(1) + np.minimum(1.6, sk / max(1e-9, sk[G > 250].mean())))
    cum = np.cumsum(waga); I = np.unique(np.searchsorted(cum, np.linspace(cum[0], cum[-1], NR))); I = np.minimum(I, 899)
    V = np.maximum.reduceat(wid, I, axis=0); V = V | np.roll(V, 1, 0) | np.roll(V, -1, 0); V[:, 1:] |= V[:, :-1]; V[:, :-1] |= V[:, 1:]
    h, b, w, r = H[I], B[I], W[I], G[I]
    # Rozjaśnienie jak w kolory.py: zdjęcia są ciemne; paleta 64 kolorów na miejsce.
    # Bez niebieskiej mgiełki powietrza; głęboki cień nie ma własnego koloru, więc bierze go od otoczenia i pokrycia.
    b = np.maximum(0, b - np.percentile(b[V], 1.5, axis=0) * .8); L = b @ np.array([.3, .59, .11]); sr = b[V & (L > 25)].mean(0) if (V & (L > 25)).any() else b[V].mean(0); u = np.clip((L - 14) / 46, 0, 1)[..., None]
    b = b * u + (1 - u) * sr / max(1, sr @ np.array([.3, .59, .11])) * np.maximum(L, 20)[..., None]; b[..., 2] = np.where(b[..., 0] + b[..., 1] < 330, np.minimum(b[..., 2], np.maximum(b[..., 0], b[..., 1]) * 1.02), b[..., 2])
    b[..., 2] = np.minimum(b[..., 2], np.maximum(b[..., 0], b[..., 1]) * 1.05); b[..., 0] = np.where(b[..., 1] > 150, np.maximum(b[..., 0], b[..., 1] * .96), b[..., 0])
    b[..., 2] = np.where((b[..., 0] >= b[..., 1]) & (b.sum(-1) < 400), np.minimum(b[..., 2], b[..., 1] * .97), b[..., 2])  # brunatna ziemia bez fioletu
    g6 = (w == 60) & (b.sum(-1) < 510); b[..., 0] = np.where(g6, np.maximum(b[..., 0], b[..., 1] * 1.01), b[..., 0]); b[..., 2] = np.where(g6, np.minimum(b[..., 2], b[..., 1] * .96), b[..., 2])
    L = np.maximum(12, b @ np.array([.3, .59, .11]))[..., None]
    zi = np.isin(w, (10, 20, 30, 40, 90, 95)); b = np.where(zi[..., None], b * np.minimum(1, 128 / L), b); L = np.where(zi[..., None], np.minimum(L, 128), L)
    for q, k0, w0 in ((10, (52, 92, 46), .62), (95, (52, 92, 46), .62), (20, (112, 116, 62), .3), (30, (126, 140, 66), .34), (40, (150, 146, 76), .3), (90, (92, 118, 70), .4)):
        k0 = np.array(k0, 'f4'); b = np.where((w == q)[..., None], b * (1 - w0) + w0 * k0 / (k0 @ np.array([.3, .59, .11])) * L, b)
    b = np.clip((b / 255) ** .80 * 255 * c.get('jasniej', 1.18), 0, 255)
    im = Image.fromarray(b.astype('u1')).quantize(64, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE); pal = np.array(im.getpalette()[:192] + [0] * 192)[:192].astype('u1'); bi = np.asarray(im).copy()
    KL = {10: 1, 20: 2, 30: 3, 40: 4, 50: 5, 60: 6, 70: 7, 80: 8, 90: 9, 95: 1, 100: 10}; wi = np.zeros_like(w)
    for q, v in KL.items(): wi[w == q] = v
    # Wysokość w krokach rosnących z odległością (daleko i tak nie widać metra); niewidoczne = jak sąsiad z lewej.
    krok = np.maximum(.25, r * .00035)[:, None]; hq = np.round((h - oko) / krok).astype('i4')
    for j in range(1, NA):
        m = ~V[:, j]; hq[m, j] = np.minimum(hq[m, j - 1], hq[m, j]); bi[m, j] = bi[m, j - 1]; wi[m, j] = wi[m, j - 1]
    # Niewidoczna komórka nie może wystawać ponad to, co ją zasłania.
    dh = np.diff(hq, axis=1, prepend=0).astype('i4'); dh = np.clip(dh, -32768, 32767).astype('<i2').view('u1').reshape(len(I), NA, 2)
    nag = json.dumps({'na': NA, 'nr': len(I), 'szer': szer, 'az': round(az, 2), 'oko': round(oko, 1), 'odl': round(odl), 'krz': 1, 'r': [round(float(x), 1) for x in r], 'krok': [round(float(x), 4) for x in krok[:, 0]]}, separators=(',', ':')).encode()
    dane = struct.pack('<I', len(nag)) + nag + pal.tobytes() + dh[..., 0].tobytes() + dh[..., 1].tobytes() + bi.astype('u1').tobytes() + wi.tobytes()
    o = zlib.compress(dane, 9); open(f'{K}/public/widoki/{id}.bin', 'wb').write(o)
    e = (h - krz[I] - oko) / r[:, None]; print(f"{id:16s} {len(o) / 1024:5.0f} kB  oko {oko:6.0f} m  az {az:6.1f}  cel {odl / 1000:5.1f} km  najwyżej {math.degrees(math.atan(e.max())):5.1f}° ({np.degrees(A[np.unravel_index(e.argmax(), e.shape)[1]]) - az:+.0f}°)  najniżej {math.degrees(math.atan(np.where(V, e, 0)[r > 60].min())):5.1f}°  widać {V.mean():.2f}  nad {nad}  {time.time() - t0:.0f} s", flush=True)
if __name__ == '__main__':
    M = json.load(open(K + '/scripts/widoki/miejsca.json')); X = sys.argv[1:] or [k for k in M if not os.path.exists(f'{K}/public/widoki/{k}.bin')]
    for x in X:
        try: wypal(x, M[x])
        except Exception as e:
            if len(X) == 1: raise
            print(x, 'BŁĄD', type(e).__name__, e, flush=True)
