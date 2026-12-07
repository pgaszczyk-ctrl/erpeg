// Ustawienia gracza na tym urządzeniu (localStorage, każdy zapis/odczyt w try – w trybie prywatnym może nie działać).

const KLUCZ_TRZESIENIA = 'exp-trzesienie';

/** Trzęsienie ekranu i wibracja (upadek smoka górskiego): domyślnie włączone, wyłączalne w menu gry (osoby wrażliwe na ruch). */
export function trzesienieWlaczone(): boolean {
  try {
    return localStorage.getItem(KLUCZ_TRZESIENIA) !== '0';
  } catch {
    return true;
  }
}

const KLUCZ_GOR = 'exp-efekt-gor';

/** Efekt gór (rozmycie i mgła niżej położonego terenu, paralaksa): domyślnie włączony, wyłączalny w menu gry. */
export function efektGorWlaczony(): boolean {
  try {
    return localStorage.getItem(KLUCZ_GOR) !== '0';
  } catch {
    return true;
  }
}

export function ustawEfektGor(on: boolean) {
  try {
    localStorage.setItem(KLUCZ_GOR, on ? '1' : '0');
  } catch {
    /* bez zapamiętania */
  }
}

export function ustawTrzesienie(on: boolean) {
  try {
    localStorage.setItem(KLUCZ_TRZESIENIA, on ? '1' : '0');
  } catch {
    /* bez zapamiętania */
  }
}

// Szybkość pisania tekstu w dialogach (właściciel, 7 XII 2026): wolno / normalnie / szybko / od razu.
const KLUCZ_TEKSTU = 'exp-szybkosc-tekstu';
export type SzybkoscTekstu = 'wolno' | 'normalnie' | 'szybko' | 'od_razu';
export const SZYBKOSCI_TEKSTU: SzybkoscTekstu[] = ['wolno', 'normalnie', 'szybko', 'od_razu'];
/** Znaki na sekundę dla każdej szybkości (0 = od razu). */
export const ZNAKI_NA_S: Record<SzybkoscTekstu, number> = { wolno: 22, normalnie: 36, szybko: 65, od_razu: 0 };

/** Wybrana szybkość; bez wyboru „normalnie”, a przy prefers-reduced-motion „od razu”. */
export function szybkoscTekstu(): SzybkoscTekstu {
  try {
    const v = localStorage.getItem(KLUCZ_TEKSTU) as SzybkoscTekstu | null;
    if (v && SZYBKOSCI_TEKSTU.includes(v)) return v;
  } catch { /* domyślna */ }
  try {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return 'od_razu';
  } catch { /* brak matchMedia */ }
  return 'normalnie';
}

export function ustawSzybkoscTekstu(v: SzybkoscTekstu) {
  try {
    localStorage.setItem(KLUCZ_TEKSTU, v);
  } catch {
    /* bez zapamiętania */
  }
}
