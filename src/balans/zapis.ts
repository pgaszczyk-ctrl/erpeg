import { KARA_OD_POZIOMU } from '../content/historia';
import { dokladnyProg, postepPostaci, type LiczbaEXP } from '../content/progresja';

export const EXP_V2 = 2 as const;

// Nie pozwalamy BigInt zamieniać null, pustych tekstów, ułamków ani już zaokrąglonego Number.
function liczba(x: unknown, zeZnakiem = false): bigint {
  if (typeof x === 'bigint' || (typeof x === 'number' && Number.isSafeInteger(x)) ||
      (typeof x === 'string' && (zeZnakiem ? /^-?[0-9]+$/ : /^[0-9]+$/).test(x))) {
    const n = BigInt(x);
    if (zeZnakiem || n >= 0n) return n;
  }
  throw new RangeError('Nieprawidłowa wartość EXP.');
}

/** Granica JSON. Wartość dziesiętna bez ograniczenia do liczby bitów klienta. */
export function zapiszExp(exp: LiczbaEXP): string {
  return String(liczba(exp));
}

/** Nigdy nie sumuj tekstu otrzymanego z zapisu za pomocą +=. */
export function dodajExp(exp: LiczbaEXP, zmiana: LiczbaEXP): string {
  return zapiszExp(liczba(exp) + liczba(zmiana, true));
}

/** Odczyt jest niezależny od migracji. Brak wersji nie upoważnia do przeliczenia. */
export function odczytajDokladnyExp(exp: unknown, wersja: unknown): string {
  if (wersja !== EXP_V2) throw new Error('Zapis wymaga wersji EXP 2.');
  return String(liczba(exp));
}

/** Adapter dla liczbowej sesji gry. Sprawdź przed jakąkolwiek zmianą stanu gracza. */
export function odczytajExp(exp: unknown, wersja: unknown): number {
  const x = Number(odczytajDokladnyExp(exp, wersja));
  if (!Number.isSafeInteger(x)) throw new RangeError('Ten zapis wymaga obsługi dużych wartości EXP.');
  return x;
}

/** Dotyczy tylko osobnej migracji rekordów o znanej wersji. Wynik v2 czytamy bez zmiany. */
export function migrujExp(exp: LiczbaEXP, wersja: unknown): string {
  if (wersja !== 1) return odczytajDokladnyExp(exp, wersja);
  const x = liczba(exp);
  if (x >= 19000n) return String(dokladnyProg(20) + (x - 19000n));
  let poziom = 1n;
  while (x >= 50n * poziom * (poziom + 1n)) poziom++;
  const postep = x - 50n * (poziom - 1n) * poziom;
  const od = dokladnyProg(poziom), koszt = dokladnyProg(poziom + 1n) - od;
  return String(od + postep * koszt / (100n * poziom));
}

/** Przeliczenie wstecz z kopii i przyrostu netto. Ujemny wynik wstrzymuje operację. */
export function cofnijExp(przed: LiczbaEXP, po: LiczbaEXP, teraz: LiczbaEXP): string {
  if (migrujExp(przed, 1) !== zapiszExp(po)) throw new Error('Niespójna kopia migracji EXP.');
  return dodajExp(przed, liczba(teraz) - liczba(po));
}

/** Porażka. Odwrót nie wywołuje tej funkcji. Limit Przygody jest wyłącznie wariantem testowym. */
export function karaExp(exp: LiczbaEXP, hardkor: boolean, limitPrzygody = false): bigint {
  const { poziom, zdobyto, exp: x } = postepPostaci(exp);
  if (hardkor) return (x + 9n) / 10n;
  if (poziom < BigInt(KARA_OD_POZIOMU)) return 0n;
  const strata = zdobyto / 2n;
  const limit = 25n * (poziom > 20n ? 20n : poziom);
  return limitPrzygody && strata > limit ? limit : strata;
}
