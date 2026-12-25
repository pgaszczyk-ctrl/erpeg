// Zapis dużego cudu stojącego na mapie (public/widoki/teren/<id>.bin): rysunek w rzucie gry, na jakiej linii stoi każdy jego piksel
// (żeby bohater mógł przejść między nogami wieży), cień na ziemi, co blokuje i które budynki z mapy zastępuje.
import { unzlibSync, zlibSync } from 'fflate';
import { czytajRysunek, zapiszRysunek } from './rysunekBin';
import type { Obraz } from './wspolne';

/** Pasy głębokości: co tyle px mapy osobny obrazek. */
export const PAS = 12;
export interface OpisCudu {
  /** Lewy górny róg rysunku i cienia względem środka (px mapy). */ x0: number; y0: number; cx0: number; cy0: number; cw: number; ch: number;
  /** Pierwszy pas (numer × PAS px mapy od środka). */ pas0: number;
  /** Prostokąty, które blokują (px mapy od środka): x0, y0, x1, y1… */ bloki: number[];
  /** Obrysy, które zastępuje (px mapy od środka). */ strefa: number[][];
  /** Otoczka strefy: tu nie rosną drzewa. */ otoczka: number[];
  /** Chmura na szczycie: x, y (na ekranie, px mapy od środka) i szerokość. */ chmura?: [number, number, number];
  /** Prawdziwa wysokość (px mapy). */ wys: number;
  /** Budowla, po której się chodzi: chodniki [pół szerokości, x, y…] (px mapy od środka); pas 255 to jej podłoga i ściany w dół. */ kladki?: number[][];
}
export interface CudNaMapie { opis: OpisCudu; o: Obraz; /** Numer pasa każdego piksela + 1 (0 = nic). */ pasy: Uint8Array; cien: Uint8Array; /** Chodnik i ściany w dół bez tego, co na nich stoi (tak samo duży rysunek): widać je przez prześwit w wieży. */ podloga?: Obraz }

export function zapiszCud(c: CudNaMapie): Uint8Array {
  const s = [new TextEncoder().encode(JSON.stringify(c.opis)), zapiszRysunek(c.o), zlibSync(c.pasy, { level: 9 }), zlibSync(c.cien, { level: 9 }), ...(c.podloga ? [zapiszRysunek(c.podloga)] : [])], b = new Uint8Array(4 + s.reduce((a, q) => a + q.length + 4, 0)), v = new DataView(b.buffer);
  b.set([0x43, 0x55, 0x44, 2]); let i = 4; for (const q of s) { v.setUint32(i, q.length); b.set(q, i + 4); i += 4 + q.length; }
  return b;
}
export function czytajCud(b: Uint8Array): CudNaMapie | null {
  if (b[0] !== 0x43 || b[1] !== 0x55 || b[2] !== 0x44 || b[3] !== 2) return null;
  const v = new DataView(b.buffer, b.byteOffset), s: Uint8Array[] = []; for (let i = 4; i < b.length;) { const n = v.getUint32(i); s.push(b.subarray(i + 4, i + 4 + n)); i += 4 + n; }
  return { opis: JSON.parse(new TextDecoder().decode(s[0])), o: czytajRysunek(s[1]), pasy: unzlibSync(s[2]), cien: unzlibSync(s[3]), podloga: s[4] && czytajRysunek(s[4]) };
}
