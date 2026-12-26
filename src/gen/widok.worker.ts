// Widoki cudów świata liczone w tle: spod wodospadu (gen/widokWodospadu.ts) albo z prawdziwej rzeźby terenu (gen/widokTerenu.ts).
// Najpierw przygotowanie (do ok. sekundy), potem klatka na każde żądanie. Ten sam silnik gra na miejscu i z Księgi wspomnień.
import { nowy, type Obraz } from './wspolne';
import { rysujWodospad, type OpisWodospadu } from './wodospad';
import { bocznieUrwiska, kameraWidoku, przygotujScene, rysujWidok } from './widokWodospadu';
import { czytajRysunek } from './rysunekBin';
import { PUSTY_TEREN, czytajWidok, kameraTerenu, przygotujTeren, rysujTeren, type KadrWidoku } from './widokTerenu';
import { renderuj } from '../chibi/rysownik';
import type { MiejsceFlory } from '../map/flora';

export type OpisWidoku = { wodospad: OpisWodospadu } | { teren: ArrayBuffer | null; rys: Record<string, ArrayBuffer>; kadr: KadrWidoku; seed: number; flora: MiejsceFlory | null };
export type DoWidoku = { opis: OpisWidoku; /** Strój bohatera (chibi/LudzikChibi.ts strojPostaci). */ stroj: Record<string, unknown>; jasno: number } | { t: number; w: number; h: number; px?: ArrayBuffer };

let klatka: ((o: Obraz, t: number) => void) | undefined;
self.onmessage = (e: MessageEvent<DoWidoku>) => {
  const d = e.data, wyslij = (self as unknown as Worker).postMessage.bind(self) as (m: unknown, t?: Transferable[]) => void;
  if ('opis' in d) {
    const f = renderuj(d.stroj, Math.PI, 0, 27), bohater: Obraz = { w: f.w, h: f.h, px: new Uint32Array(f.px.buffer, f.px.byteOffset, f.w * f.h) }, q = d.opis;
    if ('wodospad' in q) {
      const s = przygotujScene(q.wodospad, rysujWodospad(q.wodospad), bocznieUrwiska(q.wodospad).map(rysujWodospad), bohater, d.jasno);
      klatka = (o, t) => rysujWidok(o, s, kameraWidoku(s, t), t);
    } else {
      const m = q.flora, p = m?.profil;
      const s = przygotujTeren(q.teren ? czytajWidok(new Uint8Array(q.teren)) : PUSTY_TEREN, q.kadr, bohater, d.jasno, m && p ? { flora: { w: () => p, mech: m.mech, gola: m.gola, barwy: m.barwy } } : undefined, p?.runi, q.seed, p?.las?.map(([g]) => g), p?.zarosla?.map(([g]) => g), Object.fromEntries(Object.entries(q.rys).map(([n, b]) => [n, czytajRysunek(new Uint8Array(b))])));
      klatka = (o, t) => rysujTeren(o, s, kameraTerenu(s, t), t);
    }
    return wyslij({ gotowe: true });
  }
  if (!klatka) return;
  // Ten sam bufor krąży tam i z powrotem, bez śmiecenia pamięcią co klatkę.
  const o: Obraz = d.px && d.px.byteLength === d.w * d.h * 4 ? { w: d.w, h: d.h, px: new Uint32Array(d.px) } : nowy(d.w, d.h);
  klatka(o, d.t);
  wyslij({ w: d.w, h: d.h, px: o.px.buffer }, [o.px.buffer]);
};
