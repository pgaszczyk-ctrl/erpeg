#!/usr/bin/env python3
"""Ikona Kamienia teleportacji (przedmiot testowy) rysowana kodem: 32×32, zapis ×2 = 64×64, jak paczka ikony12.
python3 -I scripts/ikona-kamienia.py  →  public/items/kamien_teleportacji.png, potem scripts/miniatury-ziemia.py kamien_teleportacji"""
import math, os
from PIL import Image
K = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OB = (0x1e, 0x1a, 0x24)
SZARY = [(0x3d, 0x40, 0x4b), (0x58, 0x5c, 0x68), (0x7a, 0x7f, 0x8a), (0xa3, 0xa8, 0xad)]
RUNA = [(0x1f, 0x6f, 0x78), (0x3f, 0xb8, 0xb0), (0xb4, 0xf5, 0xe0)]
im = Image.new('RGBA', (32, 32)); px = im.load()
def brzeg(a): return 1 + .06 * math.sin(3 * a + .6) + .05 * math.sin(5 * a + 2)
for y in range(32):
    for x in range(32):
        dx, dy = (x + .5 - 16) / 13, (y + .5 - 16.5) / 11.5
        r = math.hypot(dx, dy) / brzeg(math.atan2(dy, dx))
        if r > 1: continue
        sw = -dx * .6 - dy * .8 - (r ** 3) * .35          # światło z północnego zachodu
        c = SZARY[3 if sw > .42 else 2 if sw > .02 else 1 if sw > -.55 else 0]
        # wyryta spirala, świeci od środka
        kat = math.atan2(dy * 11.5, dx * 13); d = math.hypot(dx * 13, dy * 11.5)
        faza = (d / 3.6 - kat / (2 * math.pi)) % 1
        if d < 8.6 and faza < .36: c = RUNA[2 if d < 3 else 1 if d < 6.6 else 0]
        px[x, y] = (*c, 255)
o = im.copy(); q = o.load()
for y in range(32):
    for x in range(32):
        if not px[x, y][3] and any(0 <= x+a < 32 and 0 <= y+b < 32 and px[x+a, y+b][3] for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))): q[x, y] = (*OB, 255)
o.resize((64, 64), Image.NEAREST).save(os.path.join(K, 'public/items/kamien_teleportacji.png'))
