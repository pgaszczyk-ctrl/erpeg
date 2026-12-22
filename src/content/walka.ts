// ============================================================================
//  WALKA – obrażenia, szybkość, celność, szybki i mocny atak
//
//  Z podstawowego zakresu broni losujemy liczbę całkowitą, potem stosujemy premie (content/bron.ts).
//  Życie potworów jest zdefiniowane w objects/Slime.ts.
//
//  Tabele: [poziom umiejętności, wartość]; między wierszami liczy się po równo
//  (np. poziom 4 leży w połowie między 3 a 5).
//    przerwa    – ile ms między atakami,
//    trafienie  – szansa trafienia w % (do tego trudność: `celnosc` w trudnosc.ts,
//                 +15 na Dziecięcym i Młodym; najwyżej 100%),
//    mocny…     – to samo dla mocnego ataku.
//
//  Stuknięcie (klik, spacja) = szybki atak. Przytrzymanie przez `mocnyPoMs`
//  i puszczenie = mocny atak (wokół bohatera rośnie złote kółko):
//    miecz: `mocnyMnoznik` razy mocniej, `zasiegMiecz` razy dalej, zawsze
//           trafia i ogłusza na `ogluszenieMs`;
//    łuk:   `mocnyMnoznik` razy mocniej, własna tabela trafienia.
//  Strzał z łuku może trafić krytycznie (`krytyk`; szansa z łuku, wprawy i lekkiego stroju – przedmioty.ts KRYTYK)
//  (nie działa na hersztów i smoki). Pudło: nad wrogiem napis „pudło!”.
//
//  Animacja ciosu: obrazek broni z ręki przelatuje łukiem `lukStopnie`
//  na zmianę z lewej do prawej i z prawej do lewej, w `ciosMs`.
// ============================================================================

export type Tabela = [poziom: number, wartosc: number][];

export const WALKA = {
  tempoGracza: 0.75,
  zaMoc: 1.5,
  mocnyPoMs: 1000,
  zasiegMiecz: 1.3,
  /** 19.11.2026 (raport): od 1. poziomu 4× miecz (ok. 1/3 ekranu), potem +6% na poziom (20. poziom ≈ 12× miecz;
   *  dawne 1.2/poziom dawało 44× – przesada w drugą stronę). */
  dystans: { start: 4, odPoziomu: 2, naPoziom: 1.06, mocny: 1.3, mocnyOd: 4, lotStartS: 0.55, lukLotuPx: 2.5 },
  /** Zwykły cios wybiera jednego przeciwnika w tym kącie przed bohaterem. */
  ciosStopnie: 70,
  /** Mocny atak (przycisk Q): szeroki łuk przed bohaterem, ×2,2 obrażeń, odrzut i krótkie ogłuszenie (raport 19.11.2026). */
  mocnyLukStopnie: 140,
  mocnyMnoznikLive: 2.2,
  miecz: {
    przerwa: [[1, 320], [2, 310], [3, 300], [5, 280], [10, 230], [15, 180], [20, 130]] as Tabela,
    trafienie: [[1, 85], [2, 90], [3, 93], [5, 96], [10, 99], [15, 100], [20, 100]] as Tabela,
    mocnyMnoznik: [[1, 3], [20, 5]] as Tabela,
    ogluszenieMs: 800,
  },
  luk: {
    przerwa: [[1, 650], [2, 630], [3, 610], [5, 570], [10, 470], [15, 370], [20, 270]] as Tabela,
    /** Łuk nie strzela częściej niż co tyle ms, choćby tabela mówiła mniej. */
    najkrotszaPrzerwa: 400,
    trafienie: [[1, 70], [2, 72], [3, 74], [5, 78], [10, 85], [15, 90], [20, 95]] as Tabela,
    mocnyTrafienie: [[1, 80], [2, 83], [3, 86], [5, 92], [10, 97], [15, 99], [20, 100]] as Tabela,
    mocnyMnoznik: 2,
    /** Krytyk zamiast zabicia jednym strzałem (właściciel, 22.12.2026): każdy łuk `baza` %, z poziomem celności do `poziomy`,
     *  reszta z łuku, kołczanu i lekkiego stroju; razem najwyżej `maks` %. */
    krytyk: { baza: 5, poziomy: [[1, 0], [20, 15]] as Tabela, mnoznik: 2.5, maks: 67 },
    /** Właściciel 8.12.2026 („łuk musi mieć 10% lepszy zasięg i obrażenia”): mnożniki tylko dla łuku/kuszy/pistoletu.
     *  22.12.2026: obrażenia 1,1 → 1,25 (dystans bije mocniej, ale w lekkim stroju i z zadyszką). */
    zasiegMnoznik: 1.1,
    obrazeniaMnoznik: 1.25,
    /** Tyle strzał wbitych w potwora wraca jako łup, gdy zginie (każda osobno, właściciel 8.12.2026: 80%). */
    zwrotStrzal: 0.8,
  },
  /** Miażdżący cios (właściciel, 22.12.2026): oburęczny młot, buzdygan i topór co jakiś czas zabierają część życia, które
   *  wrogowi zostało po ciosie – same nigdy nie dobijają. Bossowie, elity i dowódcy grup tracą mniej. */
  miazdzacy: { szansa: 0.1, zycie: 0.25, boss: 0.1 },
  /** Magia na razie: mocny czar tyle razy mocniej (pełna magia przyjdzie później). */
  mnoznikCzaru: 2.2,
  lukStopnie: 120,
  /**
   * Celowanie strzałą i czarem (właściciel 5.10.2026: „patrzę mniej więcej w kierunku wroga, to musi lecieć do celu”):
   * strzał leci prosto w najbliższy cel (potwór, tarcza albo kryształ treningowy) w tym stożku wokół kierunku,
   * jeśli nic go nie zasłania. Pudło dalej się zdarza (i pokazuje „pudło!”), ale lot jest w stronę celu.
   */
  celowanieStopnie: 60,
  /** Pełny kąt podglądu i naprowadzania. Kusza i pistolet zachowują poprzedni kąt. */
  wachlarzLuku: 10,
  wachlarzInnejBroni: 20,
  szybkiStrzalM: 8,
  /** Magia działa tak samo jak łuk (właściciel 6.12.2026), tylko naprowadzanie łapie wroga w szerszym wachlarzu. */
  wachlarzMagii: 100,
  bliskiMnoznik: 0.5,
  /** Czary: tyle razy mocniej (22.12.2026, razem z zadyszką i lekkim strojem maga). */
  magiaObrazeniaMnoznik: 1.15,
  /** ATAK bez celowania (klawisz, stuknięcie przycisku): najbliższy widoczny wróg w zasięgu, w dowolną stronę. */
  celAutoStopnie: 180,
  ciosMs: 150,
  /** Wielkość obrazka broni w punktach mapy (mocny cios trochę większy). */
  wielkoscBroni: 13,
};

/** Same distance for preview, aim assist and projectile collision; independent of character level. */
export function zasiegDystansu(poziom: number, zasiegMiecza: number, mocny = false) {
  const p = WALKA.dystans;
  return zasiegMiecza * p.start * p.naPoziom ** Math.max(0, poziom - p.odPoziomu + 1)
    * (mocny && poziom >= p.mocnyOd ? p.mocny : 1);
}

/** The table's value at that level (straight lines between its rows). */
export function zTabeli(t: Tabela, poziom: number) {
  if (poziom <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) {
    const [l1, v1] = t[i];
    if (poziom <= l1) {
      const [l0, v0] = t[i - 1];
      return v0 + ((v1 - v0) * (poziom - l0)) / (l1 - l0);
    }
  }
  return t[t.length - 1][1];
}

/**
 * Special attacks that come from the equipment (owner, 24 Nov 2026; content/umiejetnosci.ts specjalnyZEkwipunku).
 * Numbers are a first try, to be balanced later.
 */
export const WALKA_SPECJALNE = {
  /** Zamach (sword alone): a spin – everyone within zasieg × the sword's reach all round takes ×mnoznik. */
  wir: { zasieg: 1.55, mnoznik: 1.65 },
  seria: { zasieg: 2.4, mnoznik: 1.5, cele: 3, zamachMs: 240, lotMs: 150, powrotMs: 210, szybkiMs: 134 },
  zamach: { zasieg: 1.3, mnoznik: 1.6 },
  /** Strzał przebijający: flies through this many more enemies after the first hit. */
  przebicie: 2,
  /** Uderzenie tarczą: reach (× the sword's), arc, damage share, stun. */
  tarcza: { zasieg: 1.2, katStopnie: 100, mnoznik: 1.5, ogluszenieMs: 1200 },
  /** Krąg mocy: reach (× the sword's) all round, damage share of a spell. */
  krag: { zasieg: 1.8, mnoznik: 1.55 },
  /** Kula ognia (wand + orb): one big fireball that bursts where it lands – the struck enemy takes ×bezposrednio,
   *  everyone within zasieg × the sword's reach of the burst takes ×obszar (owner, 28 Nov 2026: was five small balls). */
  kulaOgnia: { bezposrednio: 2.2, obszar: 1.4, zasieg: 1.6, predkosc: 150 },
  /** Salwa (bow + quiver): this many arrows in a fan, `rozrzut` rad between them; a golden quiver adds 2. */
  salwa: { mnoznik: 1.2, strzal: 3, zlotyDodaje: 2, rozrzut: 0.18 },
  /** Strzał parowy (steam pistol): a hot cone ahead – reach (× the sword's), arc, share of a shot, daze; one bullet. */
  parowy: { zasieg: 2.4, katStopnie: 70, mnoznik: 1.75, oszolomienieMs: 900 },
  /** Bełt ogłuszający (crossbow): a heavy bolt – share of a shot, stun of the struck enemy. */
  belt: { mnoznik: 2.4, ogluszenieMs: 1500 },
  /** Lodowa fala (crystal staff): frost spikes in a cone – reach (× the sword's), arc, share of a spell, freeze. */
  lodowaFala: { zasieg: 2.6, katStopnie: 80, mnoznik: 1.5, zamrozenieMs: 1600 },
  /** Uderzenie w ziemię (axe, pickaxe): cracks all round – reach (× the sword's), share of a blow, stun. */
  ziemia: { zasieg: 1.7, mnoznik: 1.6, ogluszenieMs: 1100 },
  /** Blask Excalibura: reach all round, damage share of a blow (light element), how long the survivors are blinded. */
  blask: { zasieg: 1.8, mnoznik: 1.7, oslepienieMs: 900 },
};
