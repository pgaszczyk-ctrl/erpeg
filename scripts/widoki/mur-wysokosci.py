#!/usr/bin/env python3
"""Prawdziwe wysokości wokół Wielkiego Muru w Mutianyu (AWS Terrarium, te same co w grze) → .cache/mur-wys.json dla scripts/widoki/teren/mur-widok.ts.
python3 -I scripts/widoki/mur-wysokosci.py   (siatka co 12 m, metry od środka muru z miejsca.ts: x na wschód, z na południe)"""
import sys, os, json, math, re
K = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); sys.argv = sys.argv[:1]; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
zr = open(K + '/scripts/widoki/wypal.py').read(); zr = zr[:zr.index('\nKAT = {}')].replace('import pokrycie as P\n', '').replace('import imagecodecs\n', '')
exec(compile(zr.replace('__file__', repr(K + '/scripts/widoki/wypal.py')), 'wypal', 'exec'))
la, lo = map(float, re.search(r'wielkimur: \[([-\d.]+), ([-\d.]+)\]', open(K + '/scripts/widoki/teren/miejsca.ts').read()).groups())
S, x0, z0, w, h = 12, -3000, -3400, 480, 520
X, Z = np.meshgrid(x0 + np.arange(w) * S, z0 + np.arange(h) * S); H, brak = probki('t', 13, la - Z / 111320, lo + X / (111320 * math.cos(math.radians(la))))
assert not brak.any(); json.dump({'x0': x0, 'z0': z0, 's': S, 'w': w, 'h': h, 'v': [round(float(v), 1) for v in H[..., 0].ravel()]}, open(K + '/.cache/mur-wys.json', 'w')); print(H.min(), H.max(), len(H))
