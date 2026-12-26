// ============================================================================
//  RUCH NA ULICY – spacerowicze, rowerzyści, hulajnogiści i jadące wozy.
//  Zasada właściciela (24 grudnia 2026): nikt nie pojawia się ani nie znika na
//  oczach gracza. Wszyscy wchodzą zza krawędzi ekranu, jadą lub idą dalej swoją
//  drogą, a znikają dopiero poza kadrem albo w drzwiach domu, w mgle.
//  Odległości w metrach, czasy w sekundach.
// ============================================================================
export const RUCH_ULICY = {
  /** Po takim odcinku ktoś może zniknąć, ale tylko poza kadrem. W kadrze jedzie i idzie dalej bez limitu. */
  odcinekM: [200, 600] as [number, number],
  /** Ile sekund poza kadrem, zanim zniknie (gracz, który za nim idzie, zdąży go dogonić). */
  pozaKadremS: 4,
  mgla: {
    /** Wyjście zza rogu lub zza mgły i schowanie się za róg. */
    wzrokS: 0.45,
    /** Rozpłynięcie się w drzwiach domu. */
    domS: 1,
  },
  jazda: {
    /** Ilu jadących naraz: na zmianę 1 i 2, średnio 1,5 (wcześniej 3). */
    ilu: [1, 2],
    zmianaS: 90,
    /** Co który jadący jest na hulajnodze parowej (4 = jedna czwarta). */
    coKtoryHulajnoga: 4,
    /** Przerwa między kolejnymi jadącymi. */
    przerwaS: [2, 7] as [number, number],
    /** Prędkość roweru i hulajnogi (m/s): najmniejsza i rozrzut. */
    rower: [6, 4] as [number, number],
    hulajnoga: [8, 3] as [number, number],
  },
  pieszo: {
    /** Czekanie na kogoś: ile razy na sto postojów. Na końcu ulicy zawsze. */
    czekaNaSto: 12,
    /** Przerwa, zanim ta sama osoba znów wyjdzie na ulicę. */
    wracaS: [10, 25] as [number, number],
  },
  noc: {
    /** Po zmroku ludzie z ulicy rozchodzą się do domów w ciągu tylu sekund, do drzwi nie dalej niż tyle metrów. */
    rozchodzaS: 40,
    drzwiM: 45,
  },
  woz: {
    /** Kiedy szukać dalszej drogi (jednostki toru przed koniem) i jak daleko ją układać (px mapy). */
    zapas: 260,
    dalejPx: 380,
  },
};
