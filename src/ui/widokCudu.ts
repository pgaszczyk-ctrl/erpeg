// Widok cudu świata: skąd wziąć scenę (wodospad z generatora albo prawdziwa rzeźba z public/widoki) – ta sama na miejscu
// i z Księgi wspomnień. Zdobyte miejsce (`cud:<id>` w zapisie postaci) = wspomnienie; niczego więcej nie zapisujemy.
import { CUDA, nazwaCudu } from '../content/cudaSwiata';
import { WIDOKI_TERENU, kadrZeStrony, maTeren, rysunkiWidoku } from '../content/widoki';
import { WIELKIE_WODOSPADY, opisRysunku } from '../content/wielkieWodospady';
import { PANORAMA_MS } from '../gen/widokTerenu';
import { floraW, wczytajFlore } from '../map/flora';
import type { OpisWidoku } from '../gen/widok.worker';
import { przygotujWidok, type GotowyWidok } from './widokWodospadu';

export const maWidok = (id: string) => id in WIELKIE_WODOSPADY || WIDOKI_TERENU.has(id);

/** Ziarno miejsca: te same chmury, drzewa i kępy za każdym razem. */
const ziarno = (id: string) => { let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 99991; return h; };

async function opisWidoku(id: string, strona = 0): Promise<OpisWidoku | null> {
  if (id in WIELKIE_WODOSPADY) return { wodospad: opisRysunku(id) };
  const c = CUDA.find((q) => q.id === id);
  if (!c || !maWidok(id)) return null;
  const kadr = kadrZeStrony(id, strona), nazwy = rysunkiWidoku(kadr);
  // Serwer na brak pliku może odesłać stronę HTML: zlib zaczyna się od bajtu 0x78.
  const plik = async (n: string) => { const r = await fetch(`widoki/${n}.bin`), b = r.ok ? await r.arrayBuffer() : null; if (!b || new Uint8Array(b)[0] !== 0x78) throw new Error(`widok ${n}`); return b; };
  const [teren, rys] = await Promise.all([maTeren(id) ? plik(id) : null, Promise.all(nazwy.map((n) => plik(`rys/${n}`))), wczytajFlore(c.lat, c.lon)]);
  return { teren, rys: Object.fromEntries(nazwy.map((n, i) => [n, rys[i]])), kadr, seed: ziarno(id), flora: floraW(c.lat, c.lon) };
}

const miniatury = new Map<string, Promise<string | null>>();
let kolej: Promise<unknown> = Promise.resolve();
/** Ostatni kadr widoku jako mały obrazek do Księgi wspomnień (liczony w tle, po jednym naraz; do zamknięcia gry). */
export function miniaturaCudu(id: string, stroj: Record<string, unknown>, strona = 0): Promise<string | null> {
  const klucz = `${id}@${strona}`;
  let p = miniatury.get(klucz);
  if (!p) {
    p = kolej.then(async () => {
      const opis = await opisWidoku(id, strona);
      if (!opis) return null;
      return new Promise<string | null>((ok) => {
        const w = new Worker(new URL('../gen/widok.worker.ts', import.meta.url), { type: 'module' }), daj = (u: string | null) => { w.terminate(); clearTimeout(limit); ok(u); }, limit = setTimeout(() => daj(null), 20_000);
        w.onerror = () => daj(null);
        w.onmessage = (e: MessageEvent<{ gotowe?: true; w: number; h: number; px: ArrayBuffer }>) => {
          const d = e.data;
          if (d.gotowe) { w.postMessage({ t: PANORAMA_MS, w: 320, h: 180 }); return; }
          const c = document.createElement('canvas'); c.width = d.w; c.height = d.h;
          c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(d.px), d.w, d.h), 0, 0);
          daj(c.toDataURL('image/webp', 0.9));
        };
        w.postMessage({ opis, stroj, jasno: 1 });
      });
    }).catch(() => null);
    kolej = p;
    miniatury.set(klucz, p);
    // Nieudana próba (brak sieci) nie zostaje na zawsze.
    void p.then((u) => { if (!u) miniatury.delete(klucz); });
  }
  return p;
}

/** Przygotowuje widok w tle; `gotowe(null)` = nie da się (brak sieci, brak rysunku). Zwraca przerwanie. */
export function przygotujWidokCudu(id: string, stroj: Record<string, unknown>, jasno: number, strona: number, gotowe: (w: GotowyWidok | null) => void): () => void {
  let porzuc = () => {}, koniec = false;
  opisWidoku(id, strona).then((o) => {
    if (koniec) return;
    if (!o) return gotowe(null);
    porzuc = przygotujWidok(o, stroj, jasno, nazwaCudu(CUDA.find((q) => q.id === id)!), gotowe);
  }).catch(() => { if (!koniec) gotowe(null); });
  return () => { koniec = true; porzuc(); };
}
