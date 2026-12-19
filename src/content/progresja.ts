// Progi B00. Przez JSON duże liczby przechodzą jako zapis dziesiętny.
// Odrzucamy niepewne liczby JS, bo konwersja na bigint nie odzyska utraconych cyfr.
export type LiczbaEXP = number | string | bigint;
const PROGI = [
  0n, 100n, 300n, 600n, 1400n, 2400n, 3900n, 6400n, 9900n, 14400n,
  20400n, 28400n, 38900n, 52400n, 69400n, 90900n, 117900n, 151400n, 192400n, 242400n,
] as const;
export const POZIOM_BAZOWY = PROGI.length;

function calkowita(n: LiczbaEXP, min: bigint) {
  if ((typeof n === 'number' && Number.isSafeInteger(n)) ||
      (typeof n === 'string' && /^\d+$/.test(n)) || typeof n === 'bigint') {
    const v = BigInt(n);
    if (v >= min) return v;
  }
  throw new RangeError('Nieprawidłowa liczba. Duży EXP lub poziom podaj jako tekst dziesiętny albo bigint.');
}

function bezpieczna(n: bigint) {
  if (n > BigInt(Number.MAX_SAFE_INTEGER)) throw new RangeError('Wartość wymaga dokładnego interfejsu bigint.');
  return Number(n);
}

function prog(poziom: bigint): bigint {
  const d = poziom - BigInt(POZIOM_BAZOWY);
  return d <= 0n ? PROGI[Number(poziom) - 1]
    : PROGI[POZIOM_BAZOWY - 1] + d * (55000n + 5000n * d);
}

export const dokladnyProg = (poziom: LiczbaEXP) => prog(calkowita(poziom, 1n));

function obliczPostep(wartosc: LiczbaEXP) {
  const exp = calkowita(wartosc, 0n);
  let poziom = 1n, koniec = BigInt(POZIOM_BAZOWY);
  // prog(poziom) <= exp < prog(koniec). Wyszukiwanie logarytmiczne także dla tekstowego EXP.
  while (prog(koniec) <= exp) {
    poziom = koniec;
    koniec *= 2n;
  }
  while (koniec - poziom > 1n) {
    const srodek = (poziom + koniec) / 2n;
    if (prog(srodek) <= exp) poziom = srodek;
    else koniec = srodek;
  }
  const od = prog(poziom), doProgu = prog(koniec);
  const zdobyto = exp - od, koszt = doProgu - od, brakuje = doProgu - exp;
  // Tylko wizualizacja może stracić precyzję. Nie pokazuj 100% przed samym awansem.
  const udzial = koszt <= BigInt(Number.MAX_SAFE_INTEGER)
    ? Number(zdobyto) / Number(koszt)
    : Number(zdobyto * 10n ** 15n / koszt) / 1e15;
  return Object.freeze({ exp, poziom, od, koszt, zdobyto, brakuje, udzial });
}

// Odczyty klatki gry, HUD i ekwipunku współdzielą jedno obliczenie aż do zmiany EXP.
let ostatni: { wartosc: LiczbaEXP; wynik: ReturnType<typeof obliczPostep> } | undefined;
export function postepPostaci(exp: LiczbaEXP) {
  if (!ostatni || ostatni.wartosc !== exp) ostatni = { wartosc: exp, wynik: obliczPostep(exp) };
  return ostatni.wynik;
}

// Dotychczasowy interfejs liczbowy gry. Pełny zakres obsługują dokladnyProg i postepPostaci.
export const expNaPoziom = (poziom: number) => bezpieczna(dokladnyProg(poziom));
export const poziomPostaci = (exp: LiczbaEXP) => bezpieczna(postepPostaci(exp).poziom);

/** Poziomy powyżej 20 mają osobny, malejący przyrost każdej premii. */
export function dodatkowaPremia(poziom: number) {
  const d = Math.max(0, poziom - POZIOM_BAZOWY);
  return d / (d + 30);
}
