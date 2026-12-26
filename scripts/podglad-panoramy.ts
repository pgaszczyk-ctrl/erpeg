// Podgląd widoków z prawdziwej rzeźby: bash .cache/pp.sh wynik.png matterhorn,fudzi 12600 [szer]  (kilka miejsc albo kilka czasów)
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { PUSTY_TEREN, czytajWidok, kameraTerenu, przygotujTeren, rysujTeren } from '../src/gen/widokTerenu';
import { nowy } from '../src/gen/wspolne';
import { czytajRysunek } from '../src/gen/rysunekBin';
import { kadrZeStrony, maTeren, rysunkiWidoku } from '../src/content/widoki';
import { ZIEMIA, floraW, wczytajFlore } from '../src/map/flora';
import { CUDA } from '../src/content/cudaSwiata';
import { renderuj } from '../src/chibi/rysownik';
import { STROJE_STWOROW } from '../src/chibi/strojeStworow';
const STR = Number(process.env.STRONA ?? 0);
ZIEMIA.zrodlo = async (k) => (existsSync(`public/ziemia/${k}.bin`) ? new Uint8Array(readFileSync(`public/ziemia/${k}.bin`)) : null);
// Miejsca z myślnikiem na początku nie istnieją jeszcze w danych: pomijane.
const [, , plik, ids, czasy, szer, kolu] = process.argv, W = +(szer ?? 515), H = 290, T = (czasy ?? '12600').split(',').map(Number), I = ids.split(',').filter((i) => !maTeren(i) || existsSync(`public/widoki/${i}.bin`));
const f = renderuj({ ...STROJE_STWOROW.wojownik!.o }, Math.PI, 0, 27), bohater = { w: f.w, h: f.h, px: new Uint32Array(f.px.buffer, f.px.byteOffset, f.w * f.h) };
const n = I.length * T.length, kol = Math.min(+(kolu ?? 3), n), out = new PNG({ width: W * kol, height: H * Math.ceil(n / kol) }), Q = new Uint32Array(out.data.buffer, out.data.byteOffset, out.width * out.height);
let nr = 0;
for (const id of I) {
  const c = CUDA.find((q) => q.id === id)!; await wczytajFlore(c.lat, c.lon);
  const m = floraW(c.lat, c.lon), t0 = performance.now(), rys = Object.fromEntries(rysunkiWidoku(kadrZeStrony(id, STR)).filter((n) => existsSync(`public/widoki/rys/${n}.bin`)).map((n) => [n, czytajRysunek(new Uint8Array(readFileSync(`public/widoki/rys/${n}.bin`)))])), s = przygotujTeren(maTeren(id) ? czytajWidok(new Uint8Array(readFileSync(`public/widoki/${id}.bin`))) : PUSTY_TEREN, kadrZeStrony(id, STR), bohater, 1, m ? { flora: { w: () => m.profil, mech: m.mech, gola: m.gola, barwy: m.barwy } } : undefined, m?.profil.runi, id.length * 7919 + id.charCodeAt(0) * 131, m?.profil.las?.map(([g]) => g), m?.profil.zarosla?.map(([g]) => g), rys), t1 = performance.now();
  for (const t of T) { const o = nowy(W, H); rysujTeren(o, s, kameraTerenu(s, t), t); for (let y = 0; y < H; y++) Q.set(o.px.subarray(y * W, y * W + W), (Math.floor(nr / kol) * H + y) * out.width + (nr % kol) * W); nr++; }
  console.log(id, 'przygotowanie', Math.round(t1 - t0), 'ms; klatka', Math.round((performance.now() - t1) / T.length), 'ms; f', s.f.toFixed(2), 'środek', s.cel.toFixed(2));
}
writeFileSync(plik, PNG.sync.write(out));
