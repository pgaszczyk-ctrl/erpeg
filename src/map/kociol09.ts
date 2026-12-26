import { rurociagWzdluz, type Obraz } from '../gen';
import type { Kociol09 } from './rury09';
import type { Sprzet } from './sprzetyZiemia';

/** Parowy kocioł przy długim rurociągu: rura w ziemi, sam kocioł to bryła `kociol_parowy` (src/dekoracje/sprzety.ts). */
export function malujKociol(o: Obraz, ox: number, oy: number, k: Kociol09, postaw: (s: Sprzet) => void): [number, number] {
  rurociagWzdluz(o, [k.pipeX,k.pipeY,k.x,k.y], ox, oy, 0, 'nic', 'nic', true);
  const x = Math.round(k.x), y = Math.round(k.y), kat = -0.45 + ((((x * 7 + y * 13) % 5) + 5) % 5) * 0.15;
  postaw({ x, y: y - 4, typ: 'kociol_parowy', kat, seed: 0, skala: 0.85 });
  // Wylot komina (4.6, −2.6, 42) po obrocie i na ekranie.
  const c = Math.cos(kat), s = Math.sin(kat);
  return [Math.round(x + (4.6 * c + 2.6 * s - 14.7) * 0.85), Math.round(y - 4 + (4.6 * s - 2.6 * c - 42) * 0.85)];
}
