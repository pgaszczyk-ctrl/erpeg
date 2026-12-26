// Flora świata: co rośnie i jaka jest ziemia w regionach przyrodniczych (właściciel, 24.12.2026: „najpierw satelita, potem OSM…
// czy to Azory, Islandia na środku wyspy z kolorowymi piaskami czy Bieszczady”).
// Numer profilu = miejsce na liście FLORA; te same numery siedzą w plikach public/ziemia (scripts/ziemia/zloz.py przypisuje
// 846 ekoregionów do profili wg scripts/ziemia/regiony.json). NOWE PROFILE TYLKO NA KOŃCU listy, potem uruchomić zloz.py.
// O tym, CZY rośnie las, trawa czy nic, decyduje satelita i OSM (map/dzungla.ts, map/world.ts); profil mówi tylko, JAKI to las.
// Bez Phasera i DOM-u (używa go też Web Worker).
import type { OdmianaTrawy, StylGolej, StylMchu, StylPlazy } from '../gen/ziemie';

type Wagi = [string, number][];
export interface ProfilFlory {
  id: string;
  /** Skład drzew: las (obie odmiany), zarośla, park, luźno na trawie, mokradło (domyślnie jak las). Brak = drzewa jak w Polsce. */
  las?: Wagi; zarosla?: Wagi; park?: Wagi; trawa?: Wagi; mokradlo?: Wagi;
  /** Ile razy gęściej (rzadziej) rosną: [las, zarośla, luźno na trawie]. */
  gestosc?: [number, number, number];
  runi: OdmianaTrawy;
  gola: StylGolej;
  plaza: StylPlazy;
  /** Mech na ziemi: rodzaj, udział w lesie, udział na gołej ziemi (gdy satelita nie wie lepiej). */
  mech: StylMchu; wLesie: number; naGolej?: number;
  /** Wilgotny las tropikalny: zielone poszycie, wielkie liście, małpoludy i chupacabry (Lowiska). */
  dzungla?: boolean;
  /** Dno lasu: domyślnie liście albo igły. */
  sciolka?: 'igly' | 'liscie' | 'sucha';
}

const TROPIK_KRZAKI: Wagi = [['krzak_lisc', 0.32], ['krzak', 0.18], ['krzak_kwitnacy', 0.07], ['krzak_banan', 0.1], ['paprotnik', 0.13], ['cekropia', 0.08], ['tropikalne', 0.07], ['palma', 0.05]];
const TROPIK_PARK: Wagi = [['palma', 0.35], ['lapacho', 0.12], ['lapacho_rozowe', 0.12], ['tropikalne', 0.2], ['figowiec', 0.09], ['krzak_kwitnacy', 0.12]];
const TROPIK_TRAWA: Wagi = [['palma', 0.3], ['tropikalne', 0.15], ['lapacho', 0.05], ['lapacho_rozowe', 0.05], ['krzak_banan', 0.15], ['krzak_lisc', 0.3]];
const TROPIK_BAGNO: Wagi = [['figowiec', 0.3], ['palma', 0.25], ['krzak_bambus', 0.15], ['krzak_lisc', 0.2], ['paprotnik', 0.1]];

export const FLORA: ProfilFlory[] = [
  // 0: Europa Środkowa – dokładnie to, co gra rysowała dotąd (Lublin i miasteczka zawsze mają ten profil).
  { id: 'europa', runi: 'zwykla', gola: 'ziemia', plaza: 'zlota', mech: 'dywan', wLesie: 0.1 },
  // 1: Karpaty, Alpy Dynarskie, Apeniny, Pireneje: buk i jodła, świerk wyżej.
  { id: 'buczyna', las: [['buk', 0.5], ['jodla', 0.18], ['swierk', 0.14], ['klon', 0.1], ['brzoza', 0.08]], zarosla: [['krzak', 0.6], ['jalowiec', 0.15], ['brzoza', 0.15], ['buk', 0.1]], park: [['buk', 0.35], ['klon', 0.25], ['lipa', 0.25], ['krzak', 0.15]], runi: 'alpejska', gola: 'rumosz', plaza: 'szara', mech: 'dywan', wLesie: 0.2 },
  // 2: Atlantyckie wyspy brytyjskie, Bretania, Kantabria: dęby, wrzos, bardzo zielono i omszone.
  { id: 'atlantycki', las: [['dab', 0.4], ['brzoza', 0.2], ['buk', 0.12], ['sosna', 0.13], ['klon', 0.08], ['krzak', 0.07]], zarosla: [['wrzosowisko', 0.5], ['krzak_zolty', 0.25], ['krzak', 0.15], ['brzoza', 0.1]], park: [['dab', 0.35], ['buk', 0.2], ['lipa', 0.2], ['klon', 0.1], ['krzak', 0.15]], trawa: [['krzak_zolty', 0.4], ['krzak', 0.3], ['dab', 0.3]], gestosc: [1, 1, 0.7], runi: 'bujna', gola: 'rumosz', plaza: 'szara', mech: 'dywan', wLesie: 0.45 },
  // 3: Azory, Madera: laurowe lasy mgielne, japońskie kryptomerie, hortensje przy łąkach, czarny piasek.
  { id: 'laurowy', las: [['laur', 0.42], ['kryptomeria', 0.3], ['paprotnik', 0.13], ['hortensja', 0.15]], zarosla: [['hortensja', 0.4], ['krzak_lisc', 0.2], ['laur', 0.2], ['paprotnik', 0.2]], park: [['laur', 0.3], ['paprotnik', 0.2], ['hortensja', 0.3], ['palma', 0.2]], trawa: [['hortensja', 0.6], ['laur', 0.2], ['kryptomeria', 0.2]], gestosc: [1, 1, 1.3], runi: 'bujna', gola: 'lawa', plaza: 'czarna', mech: 'dywan', wLesie: 0.55 },
  // 4: Tajga.
  { id: 'tajga', las: [['swierk', 0.42], ['sosna', 0.2], ['modrzew', 0.18], ['brzoza', 0.16], ['brzoza_karlowata', 0.04]], zarosla: [['brzoza_karlowata', 0.6], ['brzoza', 0.2], ['swierk', 0.1], ['jalowiec', 0.1]], park: [['brzoza', 0.4], ['swierk', 0.35], ['modrzew', 0.15], ['krzak', 0.1]], trawa: [['brzoza', 0.4], ['swierk', 0.3], ['brzoza_karlowata', 0.3]], runi: 'zwykla', gola: 'rumosz', plaza: 'szara', mech: 'dywan', wLesie: 0.5, naGolej: 0.2, sciolka: 'igly' },
  // 5: Tundra.
  { id: 'tundra', las: [['brzoza_karlowata', 0.55], ['brzoza', 0.25], ['modrzew', 0.12], ['swierk', 0.08]], zarosla: [['brzoza_karlowata', 0.85], ['wrzosowisko', 0.15]], park: [['brzoza', 0.6], ['brzoza_karlowata', 0.4]], trawa: [['brzoza_karlowata', 0.75], ['wrzosowisko', 0.25]], gestosc: [0.6, 0.6, 0.35], runi: 'tundra', gola: 'rumosz', plaza: 'szara', mech: 'porosty', wLesie: 0.4, naGolej: 0.3 },
  // 6: Islandia (i Jan Mayen, Wyspy Owcze bez lawy → 'atlantycki'): lawa pod bąbelkowym mchem, czarne plaże, karłowate brzozy.
  { id: 'islandia', las: [['brzoza_karlowata', 0.6], ['brzoza', 0.3], ['swierk', 0.1]], zarosla: [['brzoza_karlowata', 0.8], ['wrzosowisko', 0.2]], park: [['brzoza', 0.6], ['swierk', 0.2], ['brzoza_karlowata', 0.2]], trawa: [['brzoza_karlowata', 0.8], ['wrzosowisko', 0.2]], gestosc: [0.9, 0.7, 0.2], runi: 'islandzka', gola: 'lawa', plaza: 'czarna', mech: 'babelkowy', wLesie: 0.4, naGolej: 0.18 },
  // 7: Arktyka i Antarktyda: goły rumosz i porosty.
  { id: 'arktyka', las: [['brzoza_karlowata', 1]], zarosla: [['brzoza_karlowata', 1]], trawa: [['brzoza_karlowata', 1]], gestosc: [0.2, 0.2, 0], runi: 'tundra', gola: 'rumosz', plaza: 'szara', mech: 'porosty', wLesie: 0.3, naGolej: 0.12 },
  // 8: Śródziemnomorze.
  { id: 'srodziemnomorski', las: [['pinia', 0.34], ['dab_korkowy', 0.3], ['oliwka', 0.1], ['cyprys', 0.12], ['krzak', 0.14]], zarosla: [['krzak', 0.35], ['lawenda', 0.15], ['krzak_zolty', 0.15], ['oliwka', 0.15], ['jalowiec', 0.12], ['dab_korkowy', 0.08]], park: [['cyprys', 0.3], ['pinia', 0.25], ['palma', 0.2], ['oliwka', 0.1], ['krzak_kwitnacy', 0.15]], trawa: [['oliwka', 0.4], ['krzak', 0.2], ['cyprys', 0.2], ['lawenda', 0.2]], gestosc: [0.75, 0.9, 1.1], runi: 'srodziemna', gola: 'rumosz', plaza: 'zlota', mech: 'dywan', wLesie: 0.04, sciolka: 'sucha' },
  // 9: Step.
  { id: 'step', las: [['dab', 0.35], ['topola', 0.2], ['brzoza', 0.25], ['krzak', 0.2]], zarosla: [['krzak', 0.5], ['krzak_suchy', 0.5]], park: [['topola', 0.45], ['lipa', 0.2], ['krzak', 0.35]], trawa: [['krzak', 0.6], ['krzak_suchy', 0.4]], gestosc: [0.8, 0.6, 0.15], runi: 'step', gola: 'ziemia', plaza: 'zlota', mech: 'dywan', wLesie: 0.03, sciolka: 'sucha' },
  // 10: Preria.
  { id: 'preria', las: [['dab', 0.4], ['topola', 0.25], ['klon', 0.2], ['krzak', 0.15]], zarosla: [['krzak', 0.7], ['jalowiec', 0.3]], park: [['klon', 0.35], ['dab', 0.3], ['topola', 0.2], ['krzak', 0.15]], trawa: [['krzak', 0.6], ['topola', 0.4]], gestosc: [0.9, 0.7, 0.25], runi: 'preria', gola: 'ziemia', plaza: 'zlota', mech: 'dywan', wLesie: 0.05 },
  // 11: Sawanna Afryki.
  { id: 'sawanna', las: [['akacja', 0.45], ['tropikalne', 0.15], ['baobab', 0.06], ['krzak', 0.24], ['krzak_suchy', 0.1]], zarosla: [['krzak_suchy', 0.45], ['akacja', 0.25], ['krzak', 0.25], ['baobab', 0.05]], park: [['akacja', 0.35], ['palma', 0.2], ['lapacho', 0.1], ['krzak_kwitnacy', 0.15], ['tropikalne', 0.2]], trawa: [['akacja', 0.4], ['krzak_suchy', 0.35], ['krzak', 0.17], ['baobab', 0.08]], gestosc: [0.65, 0.6, 0.8], runi: 'sawanna', gola: 'ziemia', plaza: 'zlota', mech: 'dywan', wLesie: 0, sciolka: 'sucha' },
  // 12: Suchy las tropikalny (miombo, Dekan, Caatinga, Jukatan).
  { id: 'suchy_tropik', las: [['tropikalne', 0.35], ['akacja', 0.18], ['lapacho', 0.1], ['lapacho_rozowe', 0.08], ['krzak_suchy', 0.14], ['krzak', 0.15]], zarosla: [['krzak_suchy', 0.4], ['krzak', 0.35], ['akacja', 0.15], ['kaktus', 0.1]], park: TROPIK_PARK, trawa: [['akacja', 0.3], ['krzak', 0.35], ['krzak_suchy', 0.2], ['palma', 0.15]], gestosc: [0.8, 0.75, 0.8], runi: 'sawanna', gola: 'ziemia', plaza: 'zlota', mech: 'dywan', wLesie: 0.02, sciolka: 'sucha' },
  // 13: Dżungla Ameryk (te same gatunki, które właściciel widział przy Salto Ángel).
  { id: 'dzungla_ameryki', las: [['tropikalne', 0.2], ['kapok', 0.09], ['figowiec', 0.09], ['palma', 0.12], ['cekropia', 0.1], ['paprotnik', 0.1], ['lapacho', 0.03], ['lapacho_rozowe', 0.03], ['krzak_banan', 0.1], ['krzak_lisc', 0.1], ['krzak_bambus', 0.04]], zarosla: TROPIK_KRZAKI, park: TROPIK_PARK, trawa: TROPIK_TRAWA, mokradlo: TROPIK_BAGNO, runi: 'tropikalna', gola: 'ziemia', plaza: 'zlota', mech: 'dywan', wLesie: 0.12, dzungla: true },
  // 14: Dżungla Azji i Oceanii: więcej bambusa, fikusów i palm, bez cekropii i lapacho.
  { id: 'dzungla_azji', las: [['tropikalne', 0.28], ['kapok', 0.08], ['figowiec', 0.17], ['palma', 0.14], ['paprotnik', 0.1], ['krzak_banan', 0.09], ['krzak_lisc', 0.08], ['krzak_bambus', 0.06]], zarosla: [['krzak_lisc', 0.3], ['krzak_bambus', 0.14], ['krzak', 0.18], ['krzak_banan', 0.13], ['paprotnik', 0.13], ['palma', 0.12]], park: [['palma', 0.4], ['figowiec', 0.2], ['tropikalne', 0.2], ['krzak_kwitnacy', 0.2]], trawa: [['palma', 0.4], ['krzak_banan', 0.2], ['krzak_lisc', 0.25], ['figowiec', 0.15]], mokradlo: TROPIK_BAGNO, runi: 'tropikalna', gola: 'ziemia', plaza: 'biala', mech: 'dywan', wLesie: 0.14, dzungla: true },
  // 15: Dżungla Afryki.
  { id: 'dzungla_afryki', las: [['tropikalne', 0.36], ['kapok', 0.14], ['figowiec', 0.12], ['palma', 0.12], ['paprotnik', 0.06], ['krzak_banan', 0.08], ['krzak_lisc', 0.12]], zarosla: [['krzak_lisc', 0.4], ['krzak', 0.25], ['krzak_banan', 0.15], ['tropikalne', 0.1], ['palma', 0.1]], park: [['palma', 0.4], ['tropikalne', 0.3], ['krzak_kwitnacy', 0.3]], trawa: [['palma', 0.3], ['krzak_banan', 0.2], ['krzak_lisc', 0.3], ['tropikalne', 0.2]], mokradlo: TROPIK_BAGNO, runi: 'tropikalna', gola: 'ziemia', plaza: 'zlota', mech: 'dywan', wLesie: 0.1, dzungla: true },
  // 16: Pustynia piaszczysta (Sahara, Arabia).
  { id: 'pustynia', las: [['palma', 0.7], ['akacja', 0.2], ['krzak_suchy', 0.1]], zarosla: [['krzak_suchy', 0.9], ['akacja', 0.1]], park: [['palma', 0.75], ['krzak_kwitnacy', 0.25]], trawa: [['krzak_suchy', 0.8], ['palma', 0.2]], gestosc: [0.6, 0.25, 0.12], runi: 'polpustynna', gola: 'piasek', plaza: 'zlota', mech: 'dywan', wLesie: 0, sciolka: 'sucha' },
  // 17: Półpustynia i pustynia kamienista (Azja Środkowa, Bliski Wschód, Karru).
  { id: 'polpustynia', las: [['krzak_suchy', 0.35], ['topola', 0.2], ['akacja', 0.2], ['jalowiec', 0.25]], zarosla: [['krzak_suchy', 0.85], ['jalowiec', 0.15]], park: [['topola', 0.4], ['palma', 0.25], ['krzak_kwitnacy', 0.35]], trawa: [['krzak_suchy', 0.9], ['jalowiec', 0.1]], gestosc: [0.5, 0.35, 0.2], runi: 'polpustynna', gola: 'zwir', plaza: 'zlota', mech: 'dywan', wLesie: 0, sciolka: 'sucha' },
  // 18: Pustynie Ameryki Północnej: saguaro, jukki, kreozot.
  { id: 'sonora', las: [['jalowiec', 0.35], ['jukka', 0.25], ['krzak_suchy', 0.2], ['kaktus', 0.2]], zarosla: [['krzak_suchy', 0.45], ['kaktus', 0.2], ['jukka', 0.17], ['krzak', 0.18]], park: [['palma', 0.4], ['kaktus', 0.25], ['jukka', 0.2], ['krzak_kwitnacy', 0.15]], trawa: [['krzak_suchy', 0.5], ['kaktus', 0.28], ['jukka', 0.22]], gestosc: [0.5, 0.4, 0.45], runi: 'polpustynna', gola: 'ziemia', plaza: 'zlota', mech: 'dywan', wLesie: 0, sciolka: 'sucha' },
  // 19: Czerwony środek Australii.
  { id: 'australia_sucha', las: [['eukaliptus', 0.6], ['akacja', 0.2], ['krzak_suchy', 0.2]], zarosla: [['krzak_suchy', 0.5], ['krzak', 0.25], ['eukaliptus', 0.25]], park: [['eukaliptus', 0.6], ['palma', 0.15], ['krzak_kwitnacy', 0.25]], trawa: [['eukaliptus', 0.35], ['krzak_suchy', 0.65]], gestosc: [0.5, 0.45, 0.3], runi: 'spinifex', gola: 'ziemia', plaza: 'zlota', mech: 'dywan', wLesie: 0, sciolka: 'sucha' },
  // 20: Lasy eukaliptusowe Australii.
  { id: 'eukaliptusy', las: [['eukaliptus', 0.68], ['akacja', 0.08], ['paprotnik', 0.08], ['krzak', 0.16]], zarosla: [['krzak', 0.4], ['krzak_zolty', 0.25], ['eukaliptus', 0.2], ['krzak_suchy', 0.15]], park: [['eukaliptus', 0.45], ['palma', 0.15], ['jakaranda', 0.2], ['krzak_kwitnacy', 0.2]], trawa: [['eukaliptus', 0.7], ['krzak', 0.3]], gestosc: [0.8, 0.85, 1], runi: 'sawanna', gola: 'ziemia', plaza: 'zlota', mech: 'dywan', wLesie: 0.05, sciolka: 'sucha' },
  // 21: Nowa Zelandia i Valdivia: bukany południowe, paprocie drzewiaste, mech wszędzie.
  { id: 'poludniowy_deszczowy', las: [['laur', 0.4], ['paprotnik', 0.24], ['buk', 0.16], ['kryptomeria', 0.08], ['krzak_lisc', 0.12]], zarosla: [['krzak', 0.45], ['paprotnik', 0.25], ['krzak_zolty', 0.2], ['laur', 0.1]], park: [['laur', 0.3], ['paprotnik', 0.35], ['krzak_kwitnacy', 0.35]], trawa: [['paprotnik', 0.35], ['krzak', 0.45], ['laur', 0.2]], runi: 'bujna', gola: 'rumosz', plaza: 'szara', mech: 'dywan', wLesie: 0.7 },
  // 22: Patagonia, wyspy subantarktyczne, Otago: żółte kępy traw, lenga.
  { id: 'patagonia', las: [['lenga', 0.7], ['krzak', 0.3]], zarosla: [['krzak_suchy', 0.55], ['krzak', 0.35], ['lenga', 0.1]], park: [['lenga', 0.4], ['topola', 0.4], ['krzak', 0.2]], trawa: [['krzak_suchy', 0.6], ['krzak', 0.4]], gestosc: [0.9, 0.55, 0.15], runi: 'kepowa', gola: 'zwir', plaza: 'szara', mech: 'dywan', wLesie: 0.35 },
  // 23: Páramo, puna, wysokie góry Afryki: rozety, kępy traw.
  { id: 'paramo', las: [['espeletia', 0.45], ['krzak', 0.35], ['laur', 0.2]], zarosla: [['espeletia', 0.55], ['krzak', 0.25], ['krzak_suchy', 0.2]], park: [['laur', 0.4], ['espeletia', 0.3], ['krzak_kwitnacy', 0.3]], trawa: [['espeletia', 0.75], ['krzak', 0.25]], gestosc: [0.7, 0.7, 0.6], runi: 'kepowa', gola: 'zwir', plaza: 'szara', mech: 'dywan', wLesie: 0.4, naGolej: 0.08 },
  // 24: Hale wysokich gór i Tybet: niska trawa, dużo kwiatów, piargi.
  { id: 'hale', las: [['swierk', 0.45], ['modrzew', 0.25], ['jalowiec', 0.3]], zarosla: [['kosodrzewina', 0.4], ['jalowiec', 0.35], ['krzak_kwitnacy', 0.25]], park: [['swierk', 0.4], ['topola', 0.4], ['krzak', 0.2]], trawa: [['jalowiec', 0.6], ['krzak', 0.4]], gestosc: [0.7, 0.7, 0.15], runi: 'alpejska', gola: 'rumosz', plaza: 'szara', mech: 'porosty', wLesie: 0.2, naGolej: 0.1 },
  // 25: Deszczowe lasy północnego Pacyfiku: olbrzymy i mech na wszystkim.
  { id: 'olbrzymy', las: [['sekwoja', 0.32], ['jodla', 0.36], ['swierk', 0.12], ['klon', 0.08], ['paprotnik_niski', 0.12]], zarosla: [['krzak', 0.5], ['paprotnik_niski', 0.3], ['jodla', 0.2]], park: [['sekwoja', 0.2], ['klon', 0.35], ['jodla', 0.25], ['krzak', 0.2]], trawa: [['jodla', 0.5], ['krzak', 0.5]], runi: 'bujna', gola: 'rumosz', plaza: 'szara', mech: 'dywan', wLesie: 0.75, sciolka: 'igly' },
  // 26: Suche góry iglaste (Góry Skaliste, Sierra Nevada, Himalaje, Anatolia, Meksyk).
  { id: 'gory_iglaste', las: [['sosna', 0.45], ['jodla', 0.25], ['swierk', 0.14], ['jalowiec', 0.09], ['krzak', 0.07]], zarosla: [['krzak', 0.4], ['jalowiec', 0.3], ['sosna', 0.15], ['krzak_suchy', 0.15]], park: [['sosna', 0.4], ['klon', 0.2], ['topola', 0.2], ['krzak', 0.2]], trawa: [['sosna', 0.4], ['jalowiec', 0.3], ['krzak', 0.3]], gestosc: [0.85, 0.8, 0.5], runi: 'alpejska', gola: 'rumosz', plaza: 'szara', mech: 'dywan', wLesie: 0.12, sciolka: 'igly' },
  // 27: Japonia, Korea, Mandżuria: klony, sosny, wiśnie, bambus.
  { id: 'azja_wschodnia', las: [['klon', 0.24], ['buk', 0.16], ['dab', 0.12], ['kryptomeria', 0.18], ['sosna', 0.14], ['krzak_bambus', 0.08], ['krzak_kwitnacy', 0.08]], zarosla: [['krzak_bambus', 0.25], ['krzak_kwitnacy', 0.25], ['krzak', 0.35], ['klon', 0.15]], park: [['wisnia', 0.35], ['klon', 0.25], ['sosna', 0.2], ['krzak_kwitnacy', 0.2]], trawa: [['wisnia', 0.3], ['krzak', 0.4], ['sosna', 0.3]], runi: 'zwykla', gola: 'rumosz', plaza: 'szara', mech: 'dywan', wLesie: 0.35 },
  // 28: Południowe Chiny, Tajwan: wiecznie zielone lasy i bambusowe gaje.
  { id: 'podzwrotnikowy', las: [['laur', 0.36], ['krzak_bambus', 0.24], ['sosna', 0.15], ['paprotnik', 0.08], ['krzak_lisc', 0.1], ['klon', 0.07]], zarosla: [['krzak_bambus', 0.35], ['krzak', 0.35], ['krzak_kwitnacy', 0.15], ['krzak_lisc', 0.15]], park: [['wisnia', 0.2], ['laur', 0.3], ['krzak_bambus', 0.2], ['sosna', 0.15], ['krzak_kwitnacy', 0.15]], trawa: [['krzak_bambus', 0.3], ['laur', 0.3], ['krzak', 0.4]], runi: 'tropikalna', gola: 'ziemia', plaza: 'zlota', mech: 'dywan', wLesie: 0.25 },
  // 29: Namorzyny.
  { id: 'namorzyny', las: [['namorzyn', 0.75], ['palma', 0.15], ['krzak_lisc', 0.1]], zarosla: [['namorzyn', 0.6], ['krzak_lisc', 0.4]], park: TROPIK_PARK, trawa: [['palma', 0.6], ['namorzyn', 0.4]], mokradlo: [['namorzyn', 1]], runi: 'tropikalna', gola: 'glina', plaza: 'szara', mech: 'dywan', wLesie: 0.05, dzungla: true },
  // 30: Tropikalne rozlewiska (Pantanal, Sudd, Okawango, Everglades).
  { id: 'rozlewiska', las: [['palma', 0.35], ['figowiec', 0.2], ['tropikalne', 0.25], ['krzak', 0.2]], zarosla: [['krzak', 0.5], ['palma', 0.3], ['krzak_lisc', 0.2]], park: TROPIK_PARK, trawa: [['palma', 0.6], ['krzak', 0.4]], mokradlo: [['palma', 0.5], ['krzak', 0.3], ['figowiec', 0.2]], gestosc: [0.7, 0.7, 0.7], runi: 'tropikalna', gola: 'glina', plaza: 'zlota', mech: 'dywan', wLesie: 0.05 },
  // 31: Fynbos, kwongan, wrzosowiska suchych gór.
  { id: 'fynbos', las: [['krzak', 0.4], ['akacja', 0.25], ['krzak_kwitnacy', 0.35]], zarosla: [['krzak_kwitnacy', 0.32], ['krzak', 0.33], ['krzak_zolty', 0.2], ['wrzosowisko', 0.15]], park: [['pinia', 0.3], ['jakaranda', 0.3], ['krzak_kwitnacy', 0.4]], trawa: [['krzak_kwitnacy', 0.5], ['krzak', 0.5]], gestosc: [0.8, 1, 0.9], runi: 'srodziemna', gola: 'rumosz', plaza: 'biala', mech: 'dywan', wLesie: 0.02, sciolka: 'sucha' },
  // 32: Wyspy koralowe.
  { id: 'koralowa', las: [['palma', 0.65], ['tropikalne', 0.12], ['krzak_lisc', 0.13], ['krzak_banan', 0.1]], zarosla: [['krzak_lisc', 0.4], ['krzak', 0.3], ['palma', 0.3]], park: [['palma', 0.7], ['krzak_kwitnacy', 0.3]], trawa: [['palma', 0.75], ['krzak_kwitnacy', 0.25]], gestosc: [0.85, 0.8, 1.3], runi: 'tropikalna', gola: 'ziemia', plaza: 'biala', mech: 'dywan', wLesie: 0.02 },
  // 33: Tropikalne wyspy wulkaniczne (Hawaje, Galapagos, Reunion, Komory): lawa, czarne plaże, bujne doliny.
  { id: 'wulkaniczna', las: [['tropikalne', 0.25], ['paprotnik', 0.22], ['palma', 0.2], ['krzak_kwitnacy', 0.13], ['krzak_lisc', 0.12], ['krzak_banan', 0.08]], zarosla: [['krzak', 0.4], ['paprotnik', 0.25], ['krzak_kwitnacy', 0.2], ['krzak_suchy', 0.15]], park: [['palma', 0.6], ['krzak_kwitnacy', 0.4]], trawa: [['palma', 0.4], ['krzak', 0.35], ['krzak_kwitnacy', 0.25]], runi: 'bujna', gola: 'lawa', plaza: 'czarna', mech: 'porosty', wLesie: 0.2, naGolej: 0.08 },
  // 34: Wschód Ameryki Północnej: klony i dęby, jesienią czerwone.
  { id: 'appalachy', las: [['klon', 0.35], ['dab', 0.25], ['buk', 0.12], ['sosna', 0.13], ['brzoza', 0.08], ['krzak', 0.07]], zarosla: [['krzak', 0.65], ['klon', 0.15], ['sosna', 0.2]], park: [['klon', 0.45], ['dab', 0.3], ['krzak', 0.25]], trawa: [['klon', 0.4], ['dab', 0.2], ['krzak', 0.4]], runi: 'zwykla', gola: 'ziemia', plaza: 'zlota', mech: 'dywan', wLesie: 0.2 },
  // 35: Kalifornia, Chile: czaparal.
  { id: 'czaparal', las: [['dab_korkowy', 0.45], ['sosna', 0.25], ['krzak', 0.3]], zarosla: [['krzak', 0.5], ['krzak_suchy', 0.25], ['krzak_zolty', 0.15], ['jukka', 0.1]], park: [['palma', 0.4], ['dab_korkowy', 0.2], ['jakaranda', 0.2], ['krzak_kwitnacy', 0.2]], trawa: [['dab_korkowy', 0.55], ['krzak', 0.45]], gestosc: [0.75, 0.9, 0.7], runi: 'srodziemna', gola: 'ziemia', plaza: 'zlota', mech: 'dywan', wLesie: 0.02, sciolka: 'sucha' },
  // 36: Solniska (Uyuni, Etosza, Makgadikgadi, Rann of Kutch): goła ziemia to sól.
  { id: 'solnisko', las: [['akacja', 0.6], ['krzak_suchy', 0.4]], zarosla: [['krzak_suchy', 1]], trawa: [['krzak_suchy', 1]], gestosc: [0.4, 0.3, 0.1], runi: 'polpustynna', gola: 'sol', plaza: 'biala', mech: 'dywan', wLesie: 0 },
  // 37: Pustynia skalista (Atakama, Namib nad oceanem, Synaj): żwir i kamienie, prawie nic nie rośnie.
  { id: 'pustynia_skalna', las: [['krzak_suchy', 0.6], ['palma', 0.4]], zarosla: [['krzak_suchy', 0.7], ['kaktus', 0.3]], park: [['palma', 0.7], ['krzak_kwitnacy', 0.3]], trawa: [['krzak_suchy', 1]], gestosc: [0.4, 0.2, 0.08], runi: 'polpustynna', gola: 'rumosz', plaza: 'zlota', mech: 'dywan', wLesie: 0, sciolka: 'sucha' },
];

export const profilFlory = (n: number): ProfilFlory => FLORA[n] ?? FLORA[0];
