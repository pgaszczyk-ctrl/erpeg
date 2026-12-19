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

/** Efekt gór (skala, rozmycie i mgła względem wysokości gracza): domyślnie włączony, wyłączalny w menu gry. */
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

// „Bez pająków” (właściciel, 13 XII 2026, atlas bestiariusza): pająki i tkaczki zastępuje Przędziuch (kłębek włóczki
// na nóżkach – ta sama rola i siła), sieć staje się splątaną włóczką, nić – włóczką, a zagadka o nogach pająka nie
// jest losowana. Domyślnie WŁĄCZONE w trybie Rodzinnym, wyłączone w pozostałych; gracz zmienia to w każdym trybie
// (Ustawienia). Działa od razu, bez przeładowania – wszystko, co pokazuje pająka, pyta tę funkcję w chwili rysowania.
const KLUCZ_PAJAKOW = 'exp-bez-pajakow';
let domyslnieBezPajakow = false;

/** Domyślna wartość, gdy gracz nic nie wybrał (startSession: tryb Rodzinny = true). */
export function ustawDomyslneBezPajakow(on: boolean) {
  domyslnieBezPajakow = on;
}

export function bezPajakow(): boolean {
  try {
    const q = new URLSearchParams(location.search).get('pajaki');
    if (q === '0') return true;
    if (q === '1') return false;
    const v = localStorage.getItem(KLUCZ_PAJAKOW);
    if (v === '1') return true;
    if (v === '0') return false;
  } catch { /* domyślna */ }
  return domyslnieBezPajakow;
}

export function ustawBezPajakow(on: boolean) {
  try {
    localStorage.setItem(KLUCZ_PAJAKOW, on ? '1' : '0');
  } catch {
    /* bez zapamiętania */
  }
}

const KLUCZ_NOCY = 'exp-ciemnosc-nocy';
export const NOC = { min: 40, max: 90, domyslna: 70 } as const;

function ograniczCiemnosc(v: number) {
  return Number.isFinite(v) ? Math.min(NOC.max, Math.max(NOC.min, Math.round(v))) : NOC.domyslna;
}

// Renderowanie korzysta z pamięci, również przy wyłączonym zapisie w przeglądarce.
let ciemnosc: number = NOC.domyslna;
try {
  const v = localStorage.getItem(KLUCZ_NOCY);
  if (v?.trim()) ciemnosc = ograniczCiemnosc(Number(v));
} catch { /* ustawienie na czas sesji */ }

export function ciemnoscNocy() { return ciemnosc; }

export function ustawCiemnoscNocy(v: number) {
  ciemnosc = ograniczCiemnosc(v);
  try { localStorage.setItem(KLUCZ_NOCY, String(ciemnosc)); } catch { /* tylko w pamięci */ }
}
