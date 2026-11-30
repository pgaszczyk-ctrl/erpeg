# Frames (PNG + czasy.json with screencast timestamps in s) → a looping animated WebP (a GIF at half the size) with real frame times.
# Usage: python3 -I scripts/klatki-animacja.py <dir> <out.webp> [crop share]   (called by scripts/nagraj-ataki.mjs)
import json, os, sys
from PIL import Image

d, out = sys.argv[1], sys.argv[2]
kadr = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0  # share of the frame kept around its centre
pliki = sorted(f for f in os.listdir(d) if f.endswith('.png'))
czasy = json.load(open(os.path.join(d, 'czasy.json')))
klatki, dl = [], []
for i, f in enumerate(pliki):
    t = (czasy[i + 1] - czasy[i]) if i + 1 < len(czasy) else 0.08
    im = Image.open(os.path.join(d, f)).convert('RGB')
    if kadr < 1:
        w, h = im.size; cw, ch = int(w * kadr), int(h * kadr)
        im = im.crop(((w - cw) // 2, (h - ch) // 2, (w + cw) // 2, (h + ch) // 2))
    ms = max(20, int(round(t * 1000)))
    # At most ~20 frames a second: a frame shorter than 50 ms is merged into the previous one's time.
    if klatki and dl[-1] < 50: dl[-1] += ms; klatki[-1] = im; continue
    klatki.append(im); dl.append(ms)
# A short pause on the last frame so the loop reads as „attack – rest – attack”.
dl[-1] = max(dl[-1], 500)
klatki[0].save(out, save_all=True, append_images=klatki[1:], duration=dl, loop=0, quality=80, method=4)
print(out, len(klatki), 'klatek,', sum(dl), 'ms,', os.path.getsize(out) // 1024, 'kB')
