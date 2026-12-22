#!/usr/bin/env python3
"""Game fonts from Jersey 15 (OFL): public/fonts/jersey-exp.woff2 and the bold jersey-exp-gruby.woff2 for headings.
Both are enlarged (smaller em) to the size of the old Alegreya Sans. The bold one is a real pixel bold – each glyph
joined with itself one design pixel to the right – so every device draws the same shape instead of its own fake bold.
Needs: pip install fonttools brotli skia-pathops. Run: python3 -I scripts/fonty/jersey.py"""
import os
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.transformPen import TransformPen
from pathops import Path, union
TU = os.path.dirname(os.path.abspath(__file__))
WYJ = os.path.join(TU, '../../public/fonts')
SKALA, PIKSEL = 1.16, 50

def zrob(rodzina, plik, gruby):
    f = TTFont(os.path.join(TU, 'Jersey15-Regular.ttf'))
    for t in ('fpgm', 'prep', 'cvt ', 'gasp'):
        if t in f: del f[t]
    gs, glyf, hmtx = f.getGlyphSet(), f['glyf'], f['hmtx']
    nowe = {}
    for n in f.getGlyphOrder():
        kopie = []
        for dx in ((0, PIKSEL) if gruby else (0,)):
            p = Path(); gs[n].draw(TransformPen(p.getPen(glyphSet=gs), (1, 0, 0, 1, dx, 0))); kopie.append(p)
        pen = TTGlyphPen(None)
        union([k for k in kopie], pen)
        nowe[n] = pen.glyph()
    for n, g in nowe.items():
        glyf[n] = g; g.recalcBounds(glyf)
        w = hmtx[n][0]
        hmtx[n] = (w + (PIKSEL if gruby and w else 0), getattr(g, 'xMin', 0) or 0)
    f['head'].unitsPerEm = round(f['head'].unitsPerEm / SKALA)
    for r in f['name'].names:
        if r.nameID in (1, 4, 16): r.string = rodzina
        if r.nameID == 6: r.string = rodzina.replace(' ', '')
    f.flavor = 'woff2'
    f.save(os.path.join(WYJ, plik))
    print(plik, os.path.getsize(os.path.join(WYJ, plik)))

zrob('Jersey Exp', 'jersey-exp.woff2', False)
zrob('Jersey Exp Gruby', 'jersey-exp-gruby.woff2', True)
