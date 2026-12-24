// Zapis gotowego rysunku (bryły, panoramy) w public/widoki: paleta do 255 barw + numery, spakowane. 0 = przezroczyste.
import { unzlibSync, zlibSync } from 'fflate';
import { nowy, type Obraz } from './wspolne';

export function zapiszRysunek(o: Obraz): Uint8Array {
  const licz = new Map<number, number>();
  // Za dużo barw: coraz grubsze zaokrąglenie składowych, aż wejdą do palety.
  for (let krok = 1; ; krok++) {
    const Q = (v: number) => Math.min(255, Math.round(v / krok) * krok), skrot = (c: number) => (Q(c & 255) | (Q(c >>> 8 & 255) << 8) | (Q(c >>> 16 & 255) << 16)) >>> 0;
    licz.clear();
    for (let i = 0; i < o.px.length; i++) if (o.px[i] >>> 24) { const k = skrot(o.px[i]); licz.set(k, (licz.get(k) ?? 0) + 1); }
    if (licz.size > 255 * 6 && krok < 40) continue;
    const pal = [...licz].sort((a, b) => b[1] - a[1]).map(([c]) => c), P = pal.slice(0, 255), nr = new Map(P.map((c, i) => [c, i + 1]));
    // Rzadkie barwy dostają najbliższą z palety.
    for (const c of pal.slice(255)) { let naj = 1, d = 1e9; P.forEach((q, i) => { const e = ((q & 255) - (c & 255)) ** 2 + ((q >>> 8 & 255) - (c >>> 8 & 255)) ** 2 * 1.6 + ((q >>> 16) - (c >>> 16)) ** 2; if (e < d) { d = e; naj = i + 1; } }); nr.set(c, naj); }
    const b = new Uint8Array(5 + P.length * 3 + o.px.length); b[0] = o.w >> 8; b[1] = o.w & 255; b[2] = o.h >> 8; b[3] = o.h & 255; b[4] = P.length;
    P.forEach((c, i) => { b[5 + i * 3] = c & 255; b[6 + i * 3] = c >>> 8 & 255; b[7 + i * 3] = c >>> 16 & 255; });
    for (let i = 0; i < o.px.length; i++) if (o.px[i] >>> 24) b[5 + P.length * 3 + i] = nr.get(skrot(o.px[i]))!;
    return zlibSync(b, { level: 9 });
  }
}
export function czytajRysunek(z: Uint8Array): Obraz {
  const b = unzlibSync(z), o = nowy(b[0] << 8 | b[1], b[2] << 8 | b[3]), n = b[4], P = new Uint32Array(n + 1);
  for (let i = 0; i < n; i++) P[i + 1] = (0xff000000 | b[7 + i * 3] << 16 | b[6 + i * 3] << 8 | b[5 + i * 3]) >>> 0;
  for (let i = 0; i < o.px.length; i++) o.px[i] = P[b[5 + n * 3 + i]];
  return o;
}
