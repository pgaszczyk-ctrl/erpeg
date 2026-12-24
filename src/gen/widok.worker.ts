// Scena spod wodospadu liczona w tle (gen/widokWodospadu.ts): najpierw przygotowanie (ok. sekundy), potem klatka na każde żądanie.
import { nowy, type Obraz } from './wspolne';
import { rysujWodospad, type OpisWodospadu } from './wodospad';
import { bocznieUrwiska, kameraWidoku, przygotujScene, rysujWidok, type ScenaWodospadu } from './widokWodospadu';

export type DoWidoku = { opis: OpisWodospadu; bohater: Obraz; jasno: number } | { t: number; w: number; h: number; px?: ArrayBuffer };
let scena: ScenaWodospadu | undefined;
self.onmessage = (e: MessageEvent<DoWidoku>) => {
  const d = e.data, wyslij = (self as unknown as Worker).postMessage.bind(self) as (m: unknown, t?: Transferable[]) => void;
  if ('opis' in d) {
    scena = przygotujScene(d.opis, rysujWodospad(d.opis), bocznieUrwiska(d.opis).map(rysujWodospad), d.bohater, d.jasno);
    return wyslij({ gotowe: true });
  }
  if (!scena) return;
  // Ten sam bufor krąży tam i z powrotem, bez śmiecenia pamięcią co klatkę.
  const o: Obraz = d.px && d.px.byteLength === d.w * d.h * 4 ? { w: d.w, h: d.h, px: new Uint32Array(d.px) } : nowy(d.w, d.h);
  rysujWidok(o, scena, kameraWidoku(scena, d.t), d.t);
  wyslij({ w: d.w, h: d.h, px: o.px.buffer }, [o.px.buffer]);
};
