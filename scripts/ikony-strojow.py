#!/usr/bin/env python3
"""Ikony strojów z charakterem rysowane kodem (32×32, zapis ×2 = 64×64, jak paczka ikony12), zanim narysuje je grafik.
python3 -I scripts/ikony-strojow.py  →  public/items/<id>.png, potem scripts/miniatury-ziemia.py <id…>"""
import os
from PIL import Image
OB = (0x1e, 0x1a, 0x24)
K = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def h(s): return tuple(int(s[i:i+2], 16) for i in (1, 3, 5))
def ton(c, k): return tuple(max(0, min(255, round(v * k))) for v in c)
def ikona(id, glowny, spod, lam, znak, kaftan=False):
    im = Image.new('RGBA', (32, 32)); px = im.load(); g, s, z = h(glowny), h(spod), h(lam)
    for y in range(3, 29):
        # sylwetka: kaptur/kołnierz, ramiona, rozkloszowany dół (kaftan prostszy i krótszy)
        if kaftan and y > 26: continue
        pol = 3 + (y - 3) if y < 7 else 7 + (y - 7) * .8 if y < 11 else (8 + (y - 11) * .02 if kaftan else 10 + (y - 11) * .2)
        for x in range(32):
            d = x + .5 - 16
            if abs(d) > pol: continue
            otw = (2.2 if y < 9 else 1.2 + max(0, y - 9) * (.05 if kaftan else .17))
            if abs(d) < otw: c = ton(s, 1.1 if d < 0 else .85)
            elif abs(d) < otw + 1: c = z
            else:
                falda = (int(abs(d) * 1.0 + y * .12) % 4 == 0) and y > 11
                c = ton(g, (1.18 if d < -4 else 1.0 if d < 4 else .8) * (.78 if falda else 1))
            if (y == 28 or (kaftan and y == 26)) and abs(d) > otw: c = z
            px[x, y] = (*c, 255)
    if kaftan:
        for x in range(8, 24):
            if px[x, 19][3]: px[x, 19] = (*h('#5a3820'), 255)
        for x in (15, 16): px[x, 19] = (*z, 255)
        for y in (12, 15, 22): px[16, y] = (*z, 255)
        for y in range(11, 18):  # rękawy
            for x in (5, 6, 7, 24, 25, 26): px[x, y] = (*ton(g, 1.1 if x < 9 else .75), 255)
    else:
        for x, y in ((14, 9), (15, 9), (16, 9), (17, 9), (15, 10), (16, 10)): px[x, y] = (*z, 255)
    for x, y in znak: px[x, y] = (*ton(z, 1.25), 255)
    o = im.copy(); q = o.load()
    for y in range(32):
        for x in range(32):
            if not px[x, y][3] and any(0 <= x+a < 32 and 0 <= y+b < 32 and px[x+a, y+b][3] for a, b in ((1,0),(-1,0),(0,1),(0,-1))): q[x, y] = (*OB, 255)
    o.resize((64, 64), Image.NEAREST).save(os.path.join(K, 'public/items', id + '.png'))
ikona('plaszcz_iskier', '#c4552a', '#3a2430', '#f0c050', [(9,17),(10,16),(9,16),(10,15),(8,18),(22,20),(23,19),(22,19),(23,18),(9,24),(10,23)])
ikona('plaszcz_kopuly', '#2f6f9a', '#223348', '#a8e4f0', [(8,20),(8,19),(9,18),(10,18),(11,19),(11,20),(21,20),(21,19),(22,18),(23,18),(24,19),(24,20)])
ikona('plaszcz_mgly', '#7f8798', '#3a3f4c', '#d8deea', [(8,17),(9,17),(10,17),(7,21),(8,21),(9,21),(10,21),(22,19),(23,19),(24,19),(22,23),(23,23)])
ikona('kaftan_lowcy', '#4f6b35', '#6b4527', '#d0a548', [], True)
