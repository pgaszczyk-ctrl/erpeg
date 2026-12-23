// Jaki materiał ma który loch (dla src/loch/rzut.ts): kolory, wysokość ścian, obudowa, okna.
import { DEKOR_LOCHU, LOCHY, UKRYTY_POZIOM, jaskiniowy } from '../content/lochy';
import { KOLORY_PODZIEMI } from './podziemiaObraz';
import type { PlanLochu } from './plan';
import type { KoloryRzutu, OpisRzutu } from './rzut';

const PIWNICA: KoloryRzutu = { plyta: ['#5a5a5e', '#535357', '#616166', '#4e4e52'], spoina: '#2c2c30', wierzch: '#201d1f', lico: '#7c4a3c', licoCien: '#4c2d24', akcent: '#56703f' };
const DOM_CEGLA: KoloryRzutu = { plyta: ['#7c5636', '#744f31', '#865e3c', '#6d4a2d'], spoina: '#3a2618', wierzch: '#241a16', lico: '#9a5a44', licoCien: '#5c342b', akcent: '#56703f' };
const DOM_DESKI: KoloryRzutu = { ...DOM_CEGLA, lico: '#94795c', licoCien: '#5e4b39' };

/** `D` = px płótna na px mapy. Zwraca opis rysunku i kratki okien (pod nimi plamy dnia). */
export function wygladRzutu(p: PlanLochu, D: number): { opis: OpisRzutu; okna: { x: number; y: number }[] } {
  const pod = (x: number, y: number) => x >= 0 && y >= 0 && x < p.w && y < p.h && p.siatka[y * p.w + x] === 1;
  const baza = { W: p.w * p.T * D, H: p.h * p.T * D, t: p.T * D, seed: p.seed, pod };
  const okna: { x: number; y: number }[] = [];
  if (p.ukrytyPoziom) {
    const U = UKRYTY_POZIOM.kolory;
    return { okna, opis: { ...baza, K: { plyta: U.jasny, spoina: U.zlotoCien, wierzch: U.wierzch, lico: U.lico, licoCien: U.licoCien, akcent: U.zloto }, podloga: 'marmur', sciana: 'marmur', wys: 34 } };
  }
  if (p.rodzaj === 'dom') {
    const piwnica = p.poziom === 0 || (!!p.kanal && p.poziom > 3), sciana = piwnica ? 'cegla' as const : p.dom?.sciany ?? 'cegla' as const;
    const stan = new Map<number, 1 | 2 | 3>();
    // Okno tylko w ścianie zewnętrznej (przegroda ma podłogę z obu stron), co 2 kratki.
    if (!piwnica) for (let y = 2; y + 1 < p.h; y++) for (let x = 1; x + 1 < p.w; x++) {
      if ((x + p.seed) % 2 || pod(x, y) || pod(x, y - 1) || pod(x, y - 2) || !pod(x, y + 1) || !pod(x - 1, y + 1) || !pod(x + 1, y + 1)) continue;
      const h = ((Math.imul(x, 2654435761) ^ Math.imul(y, 40503) ^ p.seed) >>> 0) % 100;
      stan.set((y + 1) * p.w + x, h < 30 ? 3 : h < 55 ? 2 : 1); okna.push({ x, y });
    }
    const para = p.dom?.steampunk ?? 0;
    return { okna, opis: { ...baza, K: piwnica ? PIWNICA : sciana === 'deski' ? DOM_DESKI : DOM_CEGLA, podloga: piwnica ? 'plyty' : 'deski', sciana, wys: 34,
      listwa: !piwnica, mech: piwnica ? .24 : 0, ubytki: piwnica ? .03 : .012, rura: piwnica && !para ? 1 : para, okno: piwnica ? undefined : (x, y) => stan.get(y * p.w + x) ?? 0 } };
  }
  const K = (p.kanal && KOLORY_PODZIEMI[p.kanal]) || LOCHY[p.rodzaj].kolory;
  if (jaskiniowy(p.rodzaj)) {
    const kopalnia = p.rodzaj === 'kopalnia' || p.kanal === 'tunel';
    return { okna, opis: { ...baza, K, podloga: 'ziemia', sciana: 'ziemia', oble: true, wys: p.kanal === 'norka' ? 26 : 30, stemple: kopalnia, pyl: p.rodzaj === 'kopalnia',
      korzenie: p.kanal === 'norka' || p.kanal === 'jama', mech: p.kanal || kopalnia ? 0 : .3, kapanie: p.kanal || kopalnia ? 0 : DEKOR_LOCHU.kapanie } };
  }
  return { okna, opis: { ...baza, K, podloga: 'plyty', sciana: 'cegla', wys: 34, mech: .28, ubytki: .05, rura: p.kanal === 'kanal' ? 1 : 0, kapanie: DEKOR_LOCHU.kapanie } };
}
