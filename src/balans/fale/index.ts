/** Logika miejsca na czas jednego logowania. Nie zna aktorów, mapy ani zegara silnika. */
export const PRZERWA_MS = 5_000;
export const GRANICA_M = 200;
export type NumerFali = 1 | 2 | 3 | 4 | 5;
export type MiejsceFal = Readonly<{ mapa: string; zrodlo: 'ulica' | 'scenka'; id: string }>;
export type PunktFal = Readonly<{ x: number; y: number }>;
export type UczestnikFali = Readonly<{ id: string; maxHp: number }>;
export type Ocalaly = UczestnikFali & Readonly<{ hp: number }>;
export type NagrodaFali = Readonly<{ fala: NumerFali; ranga: NumerFali; odebrana: boolean }>;
export type PowodKonca = 'odwrot' | 'porazka' | 'zwyciestwo';

export interface StanFal {
  klucz: MiejsceFal;
  srodek: PunktFal;
  /** Zero oznacza oczekiwanie na bezpieczne ustawienie pierwszej grupy. */
  fala: NumerFali | 0;
  ranga: NumerFali | 0;
  ocalali: readonly Ocalaly[];
  polegli: readonly string[];
  oczekuje: NumerFali | null;
  pozostaloMs: number;
  blokada: boolean;
  powod: PowodKonca | null;
  nagrody: readonly NagrodaFali[];
}

export interface KlatkaFal {
  /** Rosnący numer w sesji. Cała klatka trafia tu po rozliczeniu ruchu i walki. */
  nr: number;
  dtMs: number;
  odlegloscM: number;
  pauza?: boolean;
  pozaPowierzchnia?: boolean;
  porazka?: boolean;
  /** Tylko zmiany. Brak aktora w kadrze nie jest śmiercią. */
  zdrowie?: readonly Readonly<{ id: string; hp: number }>[];
  /** Zwróć cały skład z unikatowymi ID albo null, gdy nie można ustawić wszystkich. */
  przygotuj?: (fala: NumerFali) => readonly UczestnikFali[] | null;
  /** Adapter statystyk. Bez niego zachowujemy dotychczasową skalę HP. */
  maxPoOdwrocie?: (id: string, ranga: NumerFali) => number;
}

export type ZdarzenieFali = Readonly<{ fala: NumerFali; ranga: NumerFali }> & (
  | { typ: 'nadejscie'; ocalali: readonly Ocalaly[] }
  | { typ: 'zgon'; id: string }
  | { typ: 'zwyciestwo' }
  | { typ: 'zapowiedz' } // fala i ranga nadchodzącej grupy
  | { typ: 'koniec'; powod: PowodKonca; anulowana: NumerFali | null }
);

interface ZapisMiejsca {
  stan: StanFal;
  nr: number;
  rozliczeni: number;
}

export interface ZapisFal {
  wersja: 1;
  sesja: string;
  miejsca: ZapisMiejsca[];
}

function maksimum(hp: number) {
  if (!Number.isFinite(hp) || hp <= 0) throw new RangeError('Nieprawidłowe maksimum HP');
  return hp;
}

function poczatek(klucz: MiejsceFal, srodek: PunktFal): ZapisMiejsca {
  if (!Number.isFinite(srodek.x) || !Number.isFinite(srodek.y)) throw new RangeError('Brak środka spotkania');
  return {
    nr: -1, rozliczeni: 0,
    stan: {
      klucz: { mapa: klucz.mapa, zrodlo: klucz.zrodlo, id: klucz.id }, srodek: { x: srodek.x, y: srodek.y },
      fala: 0, ranga: 0, ocalali: [], polegli: [], oczekuje: 1, pozostaloMs: 0,
      blokada: false, powod: null, nagrody: [],
    },
  };
}

export class SpotkanieFal {
  private dane: ZapisMiejsca;

  constructor(zapis: ZapisMiejsca) {
    this.dane = zapis;
  }

  /** Migawka do odtworzenia widoku. Do samego pomiaru odległości wystarczy odlegloscM(). */
  get stan(): Readonly<StanFal> { return structuredClone(this.dane.stan); }
  zapisz() { return structuredClone(this.dane); }
  // Bez klonowania pełnej historii spotkania w każdej klatce.
  get oczekuje() { return this.dane.stan.oczekuje; }
  get ostatniaKlatka() { return this.dane.nr; }

  odlegloscM(pozycja: PunktFal, pxNaMetr: number) {
    if (!Number.isFinite(pxNaMetr) || pxNaMetr <= 0) throw new RangeError('Nieprawidłowa skala mapy');
    const { x, y } = this.dane.stan.srodek;
    const d = Math.hypot(pozycja.x - x, pozycja.y - y) / pxNaMetr;
    // Po przekątnej 120 × 160 m przy skali 1,92 wynik bywa równy 200,0000000000002.
    // Koryguj tylko błąd reprezentacji współrzędnych, bez zaokrąglania dystansu na HUD.
    const blad = 4 * Number.EPSILON * Math.max(Math.abs(x), Math.abs(y), GRANICA_M * pxNaMetr) / pxNaMetr;
    return Math.abs(d - GRANICA_M) <= blad ? GRANICA_M : d;
  }

  /** Zgłoszenie przed usunięciem modelu. Pierwsze zgłoszenie usuwa z listy ocalałych.
   * Zdarzenia, w tym zwycięstwo, zwróci dopiero krok po wszystkich trafieniach. */
  zabity(id: string): boolean {
    const s = this.dane.stan;
    if (!s.ocalali.some(o => o.id === id)) return false;
    s.ocalali = s.ocalali.filter(o => o.id !== id);
    s.polegli = [...s.polegli, id];
    return true;
  }

  /** Przed ukryciem modelu można zapamiętać ranę bez czekania na koniec klatki. */
  ustawHp(id: string, hp: number) {
    if (!Number.isFinite(hp)) throw new RangeError('Nieprawidłowe HP');
    if (hp <= 0) return this.zabity(id);
    const s = this.dane.stan;
    const o = s.ocalali.find(w => w.id === id);
    if (!o) return false;
    if (o.hp !== hp) s.ocalali = s.ocalali.map(w => w === o ? { ...o, hp: Math.min(hp, o.maxHp) } : w);
    return true;
  }

  /** Odbiór rekwizytu lub nagrody grupowej. Brak miejsca na łup pozwala ponowić próbę. */
  odbierz(fala: NumerFali, wydaj?: (nagroda: NagrodaFali) => boolean): NagrodaFali | null {
    const s = this.dane.stan;
    const prawo = s.nagrody.find(n => n.fala === fala && !n.odebrana);
    if (!prawo) return null;
    const wydana = { ...prawo, odebrana: true };
    s.nagrody = s.nagrody.map(n => n === prawo ? wydana : n);
    let ok = false;
    try {
      ok = !wydaj || wydaj({ ...prawo }) === true;
      return ok ? { ...wydana } : null;
    } finally {
      if (!ok) s.nagrody = s.nagrody.map(n => n === wydana ? prawo : n);
    }
  }

  krok(k: KlatkaFal): ZdarzenieFali[] {
    if (!Number.isSafeInteger(k.nr) || k.nr < 0 || !Number.isFinite(k.dtMs) || k.dtMs < 0
      || (!k.pozaPowierzchnia && (!Number.isFinite(k.odlegloscM) || k.odlegloscM < 0))) {
      throw new RangeError('Nieprawidłowe dane klatki fal');
    }
    const d = this.dane, s = d.stan;
    const wynik: ZdarzenieFali[] = [];
    if (k.nr <= d.nr) return wynik;
    d.nr = k.nr;
    if (k.zdrowie) for (const o of k.zdrowie) this.ustawHp(o.id, o.hp);

    const { fala, ranga } = s;
    if (fala && ranga) {
      // 1. Rozlicz zgony według rangi z chwili trafienia, także po powrocie z odwrotu.
      const wygrana = d.rozliczeni < s.polegli.length && !s.ocalali.length;
      for (let i = d.rozliczeni; i < s.polegli.length; i++) {
        wynik.push({ typ: 'zgon', fala, ranga, id: s.polegli[i] });
      }
      if (wygrana) {
        s.nagrody = [...s.nagrody, { fala, ranga, odebrana: false }];
        wynik.push({ typ: 'zwyciestwo', fala, ranga });
      }
      // 2. Najpierw koniec serii. Mijanie nierozbitej I, nawet z daleka, nie jest odwrotem.
      const odwrot = (fala > 1 || wygrana || s.oczekuje !== null)
        && !k.pozaPowierzchnia && k.odlegloscM > GRANICA_M;
      const powod = k.porazka ? 'porazka' : wygrana && fala === 5 ? 'zwyciestwo' : odwrot ? 'odwrot' : null;
      let rangaPo = ranga;
      if (!s.blokada && powod === 'odwrot' && ranga > 1 && s.ocalali.length) {
        rangaPo = (ranga - 1) as NumerFali;
        s.ocalali = s.ocalali.map(o => {
          const maxHp = maksimum(k.maxPoOdwrocie?.(o.id, rangaPo) ?? o.maxHp);
          return { id: o.id, hp: (o.hp / o.maxHp) * maxHp, maxHp };
        });
        s.ranga = rangaPo;
      }
      d.rozliczeni = s.polegli.length;
      if (s.blokada) return wynik;
      if (powod) {
        wynik.push({ typ: 'koniec', fala, ranga: rangaPo, powod, anulowana: s.oczekuje });
        s.blokada = true;
        s.powod = powod;
        s.oczekuje = null;
        s.pozostaloMs = 0;
        return wynik;
      }
      // 3. Czas klatki z ostatnim trafieniem nie skraca pięciu sekund zapowiedzi.
      if (wygrana) {
        const kolejna = (fala + 1) as NumerFali;
        s.oczekuje = kolejna;
        s.pozostaloMs = PRZERWA_MS;
        wynik.push({ typ: 'zapowiedz', fala: kolejna, ranga: kolejna });
        return wynik;
      }
    }

    // 4. Gotowość na całą grupę sprawdzamy dopiero po odliczeniu i kontroli granicy.
    const nastepna = s.oczekuje;
    if (!nastepna || k.pauza || k.pozaPowierzchnia || k.porazka) return wynik;
    s.pozostaloMs = Math.max(0, s.pozostaloMs - k.dtMs);
    if (s.pozostaloMs > 1e-8) return wynik; // błąd sumowania np. 300 × 1000/60 ms
    s.pozostaloMs = 0;
    const sklad = k.przygotuj?.(nastepna);
    if (!sklad?.length) return wynik;
    const zajete = new Set(s.polegli);
    s.ocalali = sklad.map(({ id, maxHp }) => {
      if (!id || zajete.has(id)) throw new Error('Każdy wróg musi mieć własne ID w serii');
      zajete.add(id);
      return { id, maxHp, hp: maksimum(maxHp) };
    });
    s.fala = s.ranga = nastepna;
    s.oczekuje = null;
    wynik.push({ typ: 'nadejscie', fala: nastepna, ranga: nastepna, ocalali: structuredClone(s.ocalali) });
    return wynik;
  }
}

function kluczMiejsca(k: MiejsceFal) {
  return JSON.stringify([k.mapa, k.zrodlo, k.id]);
}

/** Jeden egzemplarz na logowanie, poza cyklem życia sceny. Zapis to lokalna migawka w pamięci. */
export class SesjaFal {
  private zapis: ZapisFal;
  private miejsca = new Map<string, SpotkanieFal>();

  constructor(sesja: string, zapis?: ZapisFal) {
    if (!sesja) throw new Error('Brak identyfikatora sesji');
    if (zapis && zapis.wersja !== 1) throw new Error('Nieznana wersja zapisu fal');
    this.zapis = zapis?.sesja === sesja ? structuredClone(zapis) : { sesja, wersja: 1, miejsca: [] };
    for (const m of this.zapis.miejsca) this.miejsca.set(kluczMiejsca(m.stan.klucz), new SpotkanieFal(m));
  }

  otworz(klucz: MiejsceFal, srodek: PunktFal): SpotkanieFal {
    const id = kluczMiejsca(klucz);
    const znane = this.miejsca.get(id);
    if (znane) return znane;
    const zapis = poczatek(klucz, srodek);
    const nowe = new SpotkanieFal(zapis);
    this.zapis.miejsca.push(zapis);
    this.miejsca.set(id, nowe);
    return nowe;
  }

  usun(k:MiejsceFal) {
    const id=kluczMiejsca(k);
    this.miejsca.delete(id);
    this.zapis.miejsca=this.zapis.miejsca.filter(m=>kluczMiejsca(m.stan.klucz)!==id);
  }

  zapisz(): ZapisFal { return structuredClone(this.zapis); }
}
