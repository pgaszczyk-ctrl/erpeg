// ============================================================================
//  GRAFIKI ŚWIATA (podłoże, dachy) od grafika – public/swiat/<plik>.png
//  Pliki są rysowane 3× większe niż na mapie (1 m ≈ 6 px w pliku) i muszą się
//  kafelkować. Gra używa tylko tych z listy MAMY – dopisz nazwę pliku, gdy
//  trafi do public/swiat/. Bez pliku zostaje dotychczasowy, rysowany wygląd.
// ============================================================================

/** Ground textures: kind of area on the map → file name. */
export const PODLOZE_PLIKI: Record<string, string> = {
  grass: 'podloze_trawa',
  park: 'podloze_park',
  forest: 'podloze_las',
  scrub: 'podloze_zarosla',
  wetland: 'podloze_mokradlo',
  water: 'podloze_woda',
  farmland: 'podloze_pole',
  cemetery: 'podloze_cmentarz',
  allotments: 'podloze_dzialki',
  pitch: 'podloze_boisko',
  playground: 'podloze_plac_zabaw',
  parking: 'podloze_parking',
  plaza: 'podloze_plac',
  paved: 'podloze_bruk',
  sand: 'podloze_piasek',
  rock: 'podloze_skala',
  glacier: 'podloze_lodowiec',
  // Not areas: the earthen roads and paths, and the wild land outside the map.
  track: 'podloze_droga',
  outside: 'podloze_puszcza',
};

/**
 * Roof textures (the sunny side) in place of the drawn roof colours, in the
 * same order as ROOFS in MapRenderer (reds, browns, greys): a building keeps
 * its colour family, and one without its file yet stays a plain colour.
 */
export const DACHY_PLIKI = [
  'dach_dachowka_czerwona_jasna', 'dach_dachowka_czerwona_jasna', 'dach_dachowka_czerwona_jasna',
  'dach_dachowka_brazowa_jasna', 'dach_dachowka_brazowa_jasna', 'dach_lupek_jasna',
  'dach_dachowka_brazowa_jasna', 'dach_lupek_jasna', 'dach_dachowka_czerwona_jasna',
];

/** Front walls (48 × 24, repeat sideways, bottom = ground): materials, picked per building by its seed. */
export const SCIANY = [
  { plik: 'sciana_tynk_kremowy', udzial: 0.6 },
  { plik: 'sciana_cegla', udzial: 0.4 },
];

/** Gas lamps along the town streets (sheet of 2 frames 24 × 72: day, night) and chimneys with steam on roofs (3 frames 18 × 30). */
export const LATARNIE = { plik: 'latarnia_gazowa', klatki: 2, coM: 32, ulice: ['major', 'medium', 'minor', 'pedestrian'] };
export const KOMINY = { plik: 'komin_para', klatki: 3, naIleDomow: 3, odM2: 60 };

/**
 * Ozdobne drzewa i krzaki na trawnikach i w parkach (nie da się ich ściąć ani zerwać): siatka co `coM`
 * metrów, w każdym oczku z taką szansą coś rośnie; `drzew` = jaka część to duże drzewa (reszta krzaki).
 */
export const ZIELEN = {
  drzewo: 'drzewo_lisciaste', krzak: 'krzak', klatki: 2, coM: 16,
  szansa: { park: 0.45, grass: 0.12, cemetery: 0.3 } as Record<string, number>,
  drzew: 0.55,
};

/**
 * Dekoracje ulic (paczka 04b): pliki i gdzie gra je stawia. `coM` = co ile metrów wzdłuż drogi.
 */
export const DEKORACJE = {
  lawka: { plik: 'lawka', coM: 38 },          // przy ścieżkach w parkach
  kosz: { plik: 'kosz_mosiezny' },           // przy co drugiej ławce
  hydrant: { plik: 'hydrant_parowy', coM: 95 },       // chodniki ulic
  slup: { plik: 'slup_ogloszeniowy', coM: 170 },       // większe ulice
  studzienka: { plik: 'studzienka_para', klatki: 3, coM: 260, ulice: ['major', 'medium'] }, // w bruku większych ulic (rzadko – właściciel: było za gęsto)
  donica: { plik: 'donica_kwiaty', klatki: 2 },     // przy drzwiach sklepów, szkół, kościołów, bibliotek, hoteli, urzędów
  skrzynie: { plik: 'skrzynie_beczki' },      // przy sklepach i wozach kupców
  welocyped: { plik: 'welocyped_test25' }, // przy szkołach i bibliotekach
  poczta: { plik: 'automat_pneumatyczny' },   // przy pocztach, skrzynkach pocztowych i paczkomatach
};

/**
 * Miejsca szczególne (paczka 04d): najwyżej jedno na plac. Wieża zegarowa na placu
 * co najmniej `odM2` m² z ratuszem/urzędem miasta w promieniu `przyRatuszuM`,
 * fontanna na placach od `odM2`, smoczy kocioł na co trzecim mniejszym placu od
 * `odM2` (i zawsze na lubelskim Rynku). `podstawa` = twarda podstawa w punktach
 * mapy (szer. × gł.), reszta obrazka nie zatrzymuje bohatera, tylko go zasłania.
 */
export const MIEJSCA = {
  fontanna: { plik: 'fontanna_smok', odM2: 3000, podstawa: [18, 5] as [number, number] },
  kociol: { plik: 'kociol_publiczny', odM2: 1500, podstawa: [15, 4] as [number, number] },
  wieza: { plik: 'wieza_zegarowa', odM2: 1500, przyRatuszuM: 150, podstawa: [19, 5] as [number, number] },
  /** Smoczy kocioł na lubelskim Rynku (misja Martina „Zmarznięty smok” go rozpala). */
  kociolLublin: { lat: 51.24787, lon: 22.56818, przy: 'Rynek 1' },
};

/**
 * Wozy woźniców (paczka „wozy konne final”): ładunek × maść, każdy plik 2 klatki
 * (koń stoi / przestępuje) po 248 × 198, pokazane tak, żeby klatka miała
 * `wysokosc` punktów mapy (koń wyraźnie wyższy od ludzika; pliki zmniejszone do 156×125 na klatkę, żeby piksel był gruby jak u ludzików). Wóz stoi przy stacji,
 * wybierany po id stacji; klatki zmieniają się co `klatkaMs`.
 */
export const WOZY = {
  ladunki: ['pusty', 'maszyna', 'paczki', 'pasazerowie', 'beczki', 'worki'],
  masci: ['brazowy', 'czarny', 'szary', 'kasztan'],
  /** Koń i wóz rysowane kodem (src/chibi/rysownik.ts `zaprzeg`): skala modelu = wysokość bohatera-chibi (px klatki). */
  wysokoscModelu: 30,
  /** Kąty konia do wozu (radiany, znak losowy): prosto, lekko, ~30°, ~50° (właściciel 6.12.2026: „nie zawsze 180 stopni”). */
  skrety: [0, 0.26, 0.52, 0.87, 0, 0.35],
  klatkaMs: [1400, 2600] as [number, number],
  /** Przerwa między zachowaniami konia (machnięcie ogonem, łeb w dół, noga, parsknięcie), ms. */
  przerwaMs: [1800, 6000] as [number, number],
};

/** Przyrządy treningowe (paczka 07): 3 klatki (stoi, trafiony, wraca); kukła ma w grze `wysokosc` punktów mapy (jak mieszkaniec), reszta w tej samej skali. */
export const TRENING = {
  /** Dawna wysokość (px mapy obrazka 100 px) – gdy postacie są w pełnej wielkości (SKALA_POSTACI 1). */
  wysokosc: 22,
  klatkaMs: 110,
  /**
   * Proporcje względem wzrostu postaci (zadanie „HUD, Kufer, proporcje” część C, 5.10.2026): obiekty na skalę
   * człowieka wymiarujemy względem postaci, nie w metrach. Kukła ≈ wzrost postaci, tarcza trochę niższa, kryształ trochę wyższy.
   */
  wzgledemPostaci: { kukla_treningowa: 1.0, kukla_treningowa_druga: 1.0, tarcza_strzelnicza: 0.9, krysztal_magii: 1.1 } as Record<string, number>,
  /** Widoczna wysokość obrazków grafika (px, od czubka do podstawy), żeby liczyć skalę z sylwetki, nie z płótna. */
  sylwetka: { kukla_treningowa: 94, kukla_treningowa_druga: 94, tarcza_strzelnicza: 83, krysztal_magii: 93 } as Record<string, number>,
  /** Odstęp między stanowiskami na boisku (px mapy) przy pełnej wielkości postaci; mnożony przez SKALA_POSTACI. */
  odstep: 18,
};

/** Szyldy nad drzwiami miejsc (wycięte z planszy grafika, 86 × 84): szerokość w grze w punktach mapy (dawne znaczki miały 14). */
export const SZYLDY = { szerokosc: 16 };

/**
 * Szyldy na słupach (G14, wygląd 09; właściciel 6.10: szyld wiszący na ścianie „nie wiadomo co to jest”):
 * żeliwny słup od grafika tuż obok drzwi, na nim tablica rodzaju miejsca (22×20 px obrazu), nocą świeci lampka.
 * `odDrzwiM` – jak daleko od drzwi wzdłuż ściany (pierwsze wolne), `odSciany` – ile punktów mapy przed ścianą,
 * `kolysanie` – stopnie, o ile buja się tablica na ramieniu, `lampa` – poświata lampki nocą.
 */
export const SLUPY_SZYLDOW = {
  tablice: { shop: 'sklep', school: 'szkola', church: 'kosciol', office: 'urzad', hospital: 'szpital', police: 'policja', library: 'biblioteka', hotel: 'hotel', bank: 'bank', university: 'szkola', alchemist: 'alchemik', gear: 'sportowy', camp: 'kemping' } as Record<string, string>,
  odDrzwiM: [3.5, 4.5, 2.5, 5.5],
  odSciany: 3,
  kolysanie: 4,
  lampa: { promien: 7, mocno: 0.75, plama: 0.35 },
};

/**
 * Snop światła pod szyldem (właściciel, 12 Oct 2026: szyldy słabo widać, a złota poświata wyglądała nienaturalnie):
 * miękki stożek z lampy w dół na chodnik, jak latarnia – w dzień delikatny (`dzien`), nocą mocniejszy (`noc`).
 * Co `mrugCoMs` (losowo w tym zakresie, każdy szyld swój rytm) krótko mruga przez `mrugMs` jak przy zwarciu
 * albo przeciążeniu sieci, żeby spacerowicz zauważył, że coś tu jest. Wymiary w punktach mapy.
 */
export const SNOP_SZYLDU = {
  szer: 24,
  dlug: 22,
  dzien: 0.45,
  noc: 0.85,
  kolor: [255, 214, 140] as [number, number, number],
  mrugCoMs: [7000, 18000] as [number, number],
  mrugMs: 650,
  /**
   * Za dnia (grafik 36-G002, właściciel: „w dzień musi mrugać częściej, w nocy super”): co `coMs` (każde miejsce
   * swój rytm) podwójny błysk – `blysk` przez `blyskMs`, `przygas` przez `przygasMs`, znów `blysk` – potem `baza`.
   * Alfa warstwy ADD (snop, lampa). Noc bez zmian: `noc` i mruganie co `mrugCoMs`.
   */
  dzienRytm: { coMs: [2000, 3000] as [number, number], baza: 0.35, blysk: 0.85, przygas: 0.15, blyskMs: 100, przygasMs: 120 },
  /** Grafika snopu (snop.png 64×64): gdzie lampa i gdzie plama na ziemi (piksele obrazka). */
  plik: { lampaY: 8.4, ziemiaY: 55.5, rozmiar: 64 },
  /**
   * Bujanie tablicy w przód i w tył (36-G002): kolejność klatek i czasy (ms). Tablica sklepu ma 3 klatki od grafika
   * (32×32, zaczep 16, 8.5, widoczna ~24 px szerokości), pozostałe wychylają się kodem (`przod`/`tyl`: skala i cień).
   */
  bujanie: {
    kroki: [[1, 400], [0, 220], [1, 400], [2, 220]] as [number, number][],
    zaczepY: 8.5,
    szerRysunku: 24,
    przod: { sx: 1.04, sy: 1.0, kolor: 0xffffff },
    tyl: { sx: 1.0, sy: 0.88, kolor: 0xcfc6bc },
  },
};

/**
 * Złota poświata pod szyldami (żeby było widać, gdzie sklep itp.): delikatniejsza
 * niż czerwona pod wrogami. `promien` w punktach mapy, `mocno` 0–1, `kolor`,
 * `pulsMs` – powolne falowanie (0 = stała).
 */
export const POSWIATA_SZYLDU = { promien: 17, mocno: 0.85, kolor: [255, 206, 84] as [number, number, number], pulsMs: 1600 };

/** How many times bigger the artist draws than the map shows. */
export const SKALA_PLIKOW = 3;

/** Files already in public/swiat/ (add the name when the artist's file arrives). */
import { MGLA } from './mgla';

export const MAMY: string[] = ['podloze_trawa', 'podloze_bruk', 'dach_dachowka_czerwona_jasna', 'dach_dachowka_brazowa_jasna', 'dach_lupek_jasna', 'podloze_droga', 'podloze_plac', 'podloze_park', 'podloze_las', 'podloze_woda', 'podloze_pole', 'podloze_zarosla', 'sciana_tynk_kremowy_gladka', 'sciana_tynk_kremowy_okno', 'sciana_tynk_kremowy_drzwi', 'sciana_cegla_gladka', 'sciana_cegla_okno', 'sciana_cegla_drzwi', 'latarnia_gazowa', 'komin_para', MGLA.plik, 'drzewo_jablon', 'drzewo_sliwa', 'winorosl', 'sosna', 'grzyb', 'kloda', 'drzewo_lisciaste', 'krzak', 'lawka', 'kosz_mosiezny', 'hydrant_parowy', 'slup_ogloszeniowy', 'studzienka_para', 'donica_kwiaty', 'skrzynie_beczki', 'welocyped', 'welocyped_test25', 'automat_pneumatyczny', 'fontanna_smok', 'kociol_publiczny', 'wieza_zegarowa', 'drogowskaz', 'kukla_treningowa', 'kukla_treningowa_druga', 'tarcza_strzelnicza', 'krysztal_magii', 'swinka', ...['sklep', 'szkola', 'kosciol', 'urzad', 'szpital', 'policja', 'biblioteka', 'hotel', 'bank', 'alchemik', 'sklep_sportowy', 'kemping'].map((n) => `szyld_${n}`)];
