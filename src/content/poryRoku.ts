// Pory roku (właściciel 28.11.2026): drzewa liściaste wiosną kwitną, latem są zielone, jesienią brązowe,
// zimą gołe; owoce na drzewach tylko od maja do połowy listopada; zimą grzyby rosną w jaskiniach, nie w lesie;
// trawa i łąki zmieniają kolor z porą. W tropikach zawsze lato, na półkuli południowej pory odwrotnie.
// `?pora=wiosna|lato|jesien|zima` wymusza porę (testy), `?miesiac=1..12` (jak dla pól) wymusza miesiąc (1. dzień).

export type Pora = 'wiosna' | 'lato' | 'jesien' | 'zima';

export const PORY = {
  /** Bliżej równika niż tyle stopni szerokości – zawsze lato (zielone drzewa, owoce cały rok). */
  tropikiDo: 23.5,
  /** Granice w „miesiącach od 1 stycznia” (0 = 1 I, 2 = 1 III, 10.45 ≈ 15 XI); półkula południowa przesunięta o pół roku. */
  wiosnaOd: 2,
  latoOd: 5,
  jesienOd: 8,
  zimaOd: 10.45,
  /** Owoce na drzewach: od 1 maja do połowy listopada (i nigdy na gołych gałęziach). */
  owoceOd: 4,
  owoceDo: 10.45,
};

const PORY_LISTA: Pora[] = ['wiosna', 'lato', 'jesien', 'zima'];

function zAdresu(klucz: string): string | null {
  try {
    return new URLSearchParams(location.search).get(klucz);
  } catch {
    return null; // Node / Web Worker bez location
  }
}

/** „Miesiące od 1 stycznia” (0 … 11.97) dzisiaj, albo 1. dzień miesiąca z `?miesiac=`. */
export function chwilaRoku(teraz = new Date()): number {
  const q = Number(zAdresu('miesiac'));
  if (q >= 1 && q <= 12) return q - 1;
  return teraz.getMonth() + (teraz.getDate() - 1) / 31;
}

function wymuszona(): Pora | null {
  const q = zAdresu('pora');
  return q && (PORY_LISTA as string[]).includes(q) ? (q as Pora) : null;
}

/** Chwila roku na danej szerokości (półkula południowa: pół roku dalej). */
function chwilaNa(lat: number, f: number) {
  return lat < 0 ? (f + 6) % 12 : f;
}

/** Pora roku w miejscu o szerokości `lat`. */
export function poraRoku(lat: number, f = chwilaRoku()): Pora {
  const w = wymuszona();
  if (w) return w;
  if (Number.isFinite(lat) && Math.abs(lat) < PORY.tropikiDo) return 'lato';
  const t = chwilaNa(Number.isFinite(lat) ? lat : 52, f);
  if (t >= PORY.wiosnaOd && t < PORY.latoOd) return 'wiosna';
  if (t >= PORY.latoOd && t < PORY.jesienOd) return 'lato';
  if (t >= PORY.jesienOd && t < PORY.zimaOd) return 'jesien';
  return 'zima';
}

/** Czy na drzewach owocowych są teraz owoce. */
export function sezonOwocow(lat: number, f = chwilaRoku()): boolean {
  const pora = poraRoku(lat, f);
  if (pora === 'zima') return false;
  if (wymuszona()) return pora === 'lato' || pora === 'jesien';
  if (Number.isFinite(lat) && Math.abs(lat) < PORY.tropikiDo) return true;
  const t = chwilaNa(Number.isFinite(lat) ? lat : 52, f);
  return t >= PORY.owoceOd && t < PORY.owoceDo;
}

/** Zimą grzyby nie rosną w lesie, tylko w jaskiniach. */
export const grzybyWLesie = (lat: number) => poraRoku(lat) !== 'zima';

export const TEKSTY_POR = {
  pozaSezonem: { pl: '🍂 Bez owoców – urosną od maja', en: '🍂 No fruit – it grows back from May' },
  grzybyJaskinia: { pl: '🍄 Zimowe grzyby! Zimą rosną tylko w jaskiniach', en: '🍄 Winter mushrooms! In winter they grow only in caves' },
};
