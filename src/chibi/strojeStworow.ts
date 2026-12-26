import type { RodzajWroga } from '../content/fabula';
import { NA_POSTACI } from '../content/naPostaci';

export type Stroj = { npc?: boolean; o: Record<string, unknown>; wys: number; czworonog?: boolean; bron?: boolean; czar?: boolean };
const C = (o: Record<string, unknown>) => Object.assign({ styl: 'A', rolaNPC: 'stwor' }, o);
/** The Mechanical Gladiator (Arena stand-in rival, robot Elzet 10): bronze knight with a shield and amber eyes. */
export const GLADIATOR = C({ kolory: { skora: '#a9b1bd', wlosy: '#5a5e66', mundur: '#9a7638', spodnie: '#5a4a2a' }, helm: 1, naramiennik: 1, tarcza: 1, bron: 'miecz', bezRumiencow: true, kolorOczu: '#ffb347' });
const KRASNOLUD = { skora: '#e2a880', wlosy: '#b05a24', mundur: '#7a5a2a', spodnie: '#3e3028', czapka: '#5a4a3a' };
const RABUS = { skora: '#d8a070', wlosy: '#4a3020', mundur: '#6a4a2e', spodnie: '#3a4a5a' };
const KAPELUSZ_DOLINY = { typ: 'helm', ksztalt: 'kowbojski', kolor: '#7a5a34', zdobienie: '#3a2a1a' } as const;
const KAJMAN = { skora: '#5a8a3e', wlosy: '#3a5a2a', mundur: '#7a5a34', spodnie: '#5a4a2a' };
const BANDYTA = { skora: '#e0a878', wlosy: '#3a2a22', mundur: '#5a3a2a', spodnie: '#2a2a30' };
const HERSZT = { skora: '#d99a6a', wlosy: '#2a2020', mundur: '#4a2a22', spodnie: '#1f1f26', czapka: '#2a2226', plaszcz: '#8a2a24' };
export const STROJE_STWOROW: Partial<Record<RodzajWroga, Stroj>> = {
  wilk: { o: C({ stwor: 'wilk' }), wys: 0.78, czworonog: true },
  warg: { o: C({ stwor: 'warg' }), wys: 0.78, czworonog: true },
  glut: { o: C({ stwor: 'chochlik' }), wys: 0.7 },
  wielki_glut: { o: C({ stwor: 'chochlik' }), wys: 0.7 },
  szkielet: { o: C({ stwor: 'szkielet', bron: 1 }), wys: 1 },
  driada: { o: C({ stwor: 'driada' }), wys: 1, czar: true },
  duch: { o: C({ stwor: 'upior' }), wys: 0.9 },
  upior: { o: C({ stwor: 'upior' }), wys: 1 },
  blob: { o: C({ stwor: 'blob' }), wys: 0.6 },
  koziol: { o: C({ stwor: 'koziol' }), wys: 1.05 },
  bandyta: { o: C({ rolaNPC: 'bandyta', kolory: BANDYTA, kaptur: 'kaptur', szal: 1, kolDod: { szal: '#a83a2a' }, bron: 'szabla', pas: 1, mankiet: 1 }), wys: 1, bron: true },
  herszt: { o: C({ rolaNPC: 'herszt', kolory: HERSZT, plaszcz: 1, dol: 1, helm: 1, helmTyp: 'kaszkiet', bron: 'szabla', naramiennik: 1, mankiet: 1 }), wys: 1, bron: true },
  wielki_herszt: { o: C({ rolaNPC: 'herszt', kolory: HERSZT, plaszcz: 1, dol: 1, helm: 1, helmTyp: 'kaszkiet', bron: 'miecz', naramiennik: 1, tarcza: 1, mankiet: 1 }), wys: 1, bron: true },
  zombie: { o: C({ kolory: { skora: '#93b07c', wlosy: '#4a3a2a', mundur: '#6a5a4a', spodnie: '#3e4a5a' }, rekaPrzod: 1, kolorOczu: '#f2f0c8', bezRumiencow: true, ustaD: { y: -0.42, w: 0.18 } }), wys: 1 },
  // A townsperson who took up the hero's challenge (duel): plain clothes, bare fists.
  // Elzet 10 standing up to fight (scenes/Elzet.ts): the same bronze figure as the sitting robot.
  elzet: { o: GLADIATOR, wys: 1.05, bron: true },
  wojownik: { o: C({ kolory: { skora: '#e0a878', wlosy: '#3b2a20', mundur: '#8a4a36', spodnie: '#3a3030' }, fryz: 'krotkie', podwiniete: 1, pas: 1 }), wys: 1 },
  // Atlas bestiariusza, etap 2a (13.12.2026): rysowane kodem wg makiet z PDF (s. 4).
  szczur: { o: C({ stwor: 'szczur' }), wys: 0.5, czworonog: true },
  // Fala A (etap 2b).
  kominiarz: { o: C({ stwor: 'kominiarz' }), wys: 0.62 },
  rdzawiec: { o: C({ stwor: 'rdzawiec' }), wys: 0.45, czworonog: true },
  zebatkowy_zuk: { o: C({ stwor: 'zuk' }), wys: 0.6, czworonog: true },
  nakrecany_taran: { o: C({ stwor: 'zuk', elita: 1 }), wys: 0.62, czworonog: true },
  gacek: { o: C({ stwor: 'gacek' }), wys: 0.55 },
  dachowiec: { o: C({ stwor: 'kot' }), wys: 0.55, czworonog: true },
  rurowy_golem: { o: C({ stwor: 'golem' }), wys: 0.72 },
  skrzyniak: { o: C({ stwor: 'skrzynia' }), wys: 0.6 },
  szczurzy_krol: { o: C({ stwor: 'krol' }), wys: 0.55, czworonog: true },
  kopacz: { o: C({ stwor: 'kopacz' }), wys: 0.72, czworonog: true },
  stary_kopacz: { o: C({ stwor: 'kopacz', stary: 1 }), wys: 0.72, czworonog: true },
  pajak: { o: C({ stwor: 'pajak' }), wys: 0.55, czworonog: true },
  tkaczka: { o: C({ stwor: 'pajak', tkaczka: 1 }), wys: 0.55, czworonog: true },
  // Dzicz i woda (etap 3a).
  starsza_driada: { o: C({ stwor: 'driada', starsza: 1 }), wys: 1, czar: true },
  debowiec: { o: C({ stwor: 'debowiec' }), wys: 0.95 },
  stary_debowiec: { o: C({ stwor: 'debowiec', stary: 1 }), wys: 0.95 },
  niedzwiedz: { o: C({ stwor: 'niedzwiedz' }), wys: 0.85, czworonog: true },
  stary_niedzwiedz: { o: C({ stwor: 'niedzwiedz', stary: 1 }), wys: 0.85, czworonog: true },
  bagniak: { o: C({ stwor: 'bagniak' }), wys: 0.5 },
  szeroki_bagniak: { o: C({ stwor: 'bagniak', szeroki: 1 }), wys: 0.55 },
  pniak: { o: C({ stwor: 'pniak' }), wys: 0.45 },
  dzik: { o: C({ stwor: 'dzik' }), wys: 0.6, czworonog: true },
  piaskowy_szczypiec: { o: C({ stwor: 'szczypiec' }), wys: 0.45, czworonog: true },
  duzy_szczypiec: { o: C({ stwor: 'szczypiec', duzy: 1 }), wys: 0.48, czworonog: true },
  gekon_cierniowy: { o: C({ stwor: 'gekon' }), wys: 0.38, czworonog: true },
  jezozwierz: { o: C({ stwor: 'jezozwierz' }), wys: 0.5, czworonog: true },
  kamiennik: { o: C({ stwor: 'kamiennik' }), wys: 1.1 },
  kozica: { o: C({ stwor: 'kozica' }), wys: 0.75, czworonog: true },
  szpon_stepowy: { o: C({ stwor: 'szpon' }), wys: 0.85 },
  sep: { o: C({ stwor: 'sep' }), wys: 0.7 },
  sniezny_wilk: { o: C({ stwor: 'wilk', snieg: 1 }), wys: 0.75, czworonog: true },
  waz_pnaczowy: { o: C({ stwor: 'waz' }), wys: 0.6, czworonog: true },
  trzcinowy_lowca: { o: C({ stwor: 'gekon', lowca: 1 }), wys: 0.55, czworonog: true },
  krab_brzegowy: { o: C({ stwor: 'szczypiec', krab: 1 }), wys: 0.45, czworonog: true },
  szronowy_upior: { o: C({ stwor: 'upior', szron: 1 }), wys: 1 },
  goracznik: { o: C({ stwor: 'goracznik' }), wys: 0.6 },
  // Dżungla (24.12.2026): małpoludy i chupacabry.
  malpolud: { o: C({ stwor: 'malpa' }), wys: 0.95 },
  malpolud_miotacz: { o: C({ stwor: 'malpa', miotacz: 1 }), wys: 0.9 },
  stary_malpolud: { o: C({ stwor: 'malpa', stary: 1 }), wys: 1 },
  chupacabra: { o: C({ stwor: 'chupacabra' }), wys: 1.12 },
  stara_chupacabra: { o: C({ stwor: 'chupacabra', stary: 1 }), wys: 1 },
  // Legendy (etap 4): ludzkie sylwetki w strojach z opowieści, Licho – chude, jednookie.
  borowy: { o: C({ kolory: { skora: '#b89a74', wlosy: '#5a4a2a', mundur: '#3e5a2a', spodnie: '#3a2a1a', plaszcz: '#4a6a2e' }, kaptur: 'kaptur', plaszcz: 1, dol: 1, fryz: 'dlugie', bron: 'kostur', kolorOczu: '#c8e060', bezRumiencow: true }), wys: 1.3, bron: true },
  baba_wodna: { o: C({ plec: 'k', kolory: { skora: '#a8c8c0', wlosy: '#2e4a44', mundur: '#dcdcd0', spodnie: '#5a7a8a' }, fryz: 'dlugie', dol: 1, kolorOczu: '#2a6a7a', bezRumiencow: true }), wys: 1 },
  poludnica: { o: C({ plec: 'k', kolory: { skora: '#f2e8d8', wlosy: '#e8d890', mundur: '#f8f4ea', spodnie: '#f0ead8' }, fryz: 'warkocz', dol: 1, bron: 'szabla', kolorOczu: '#7a5a2a' }), wys: 1.2, bron: true },
  licho: { o: C({ stwor: 'chochlik', licho: 1 }), wys: 0.72 },
  // Forty (etap 6): krasnoludy Klanu Żarowych Trybów – niscy, krępi, z brodą; mosiądz i miedź.
  krasnolud_wartownik: { o: C({ kolory: KRASNOLUD, broda: 1, helm: 1, naramiennik: 1, tarcza: 1, eq: { bron: NA_POSTACI.siekiera }, pas: 1, mankiet: 1, kolorOczu: '#3a2a1a' }), wys: 0.78, bron: true },
  krasnolud_kusznik: { o: C({ kolory: { ...KRASNOLUD, wlosy: '#6a4a2a', mundur: '#4a5a3a' }, broda: 1, helm: 1, helmTyp: 'kaszkiet', eq: { bron: NA_POSTACI.kusza }, pas: 1, kolorOczu: '#3a2a1a' }), wys: 0.76, bron: true },
  krasnolud_majster: { o: C({ kolory: { ...KRASNOLUD, wlosy: '#3a2a22', mundur: '#6a3a22', spodnie: '#3a2a22' }, broda: 2, podwiniete: 1, dol: 1, eq: { bron: NA_POSTACI.kilof }, naramiennik: 1, kolorOczu: '#3a2a1a' }), wys: 0.82, bron: true },
  krasnolud_wodz: { o: C({ kolory: { ...KRASNOLUD, wlosy: '#d8d0c0', mundur: '#8a2a1e', plaszcz: '#a8742a' }, broda: 2, plaszcz: 1, dol: 1, helm: 1, naramiennik: 1, eq: { bron: NA_POSTACI.siekiera, helm: NA_POSTACI.helm_rogaty }, kolorOczu: '#ff9a30' }), wys: 0.9, bron: true },
  // Forty Ameryki Pn. (etap 6, załogi świata): Parowi Rabusie z Doliny – kapelusze, chusty, długie płaszcze, mosiądz.
  rabus_zabijaka: { o: C({ kolory: RABUS, szal: 1, kolDod: { szal: '#b03a2a' }, eq: { helm: KAPELUSZ_DOLINY, bron: { ...NA_POSTACI.zelazny, dl: 0.6 } }, pas: 1, mankiet: 1, podwiniete: 1 }), wys: 1, bron: true },
  rabus_rewolwerowiec: { o: C({ kolory: { ...RABUS, mundur: '#3a3a44', plaszcz: '#a88a5a' }, plaszcz: 1, dol: 1, szal: 1, kolDod: { szal: '#2a4a6a' }, eq: { helm: { ...KAPELUSZ_DOLINY, kolor: '#2a2428', zdobienie: '#c8922a' }, bron: NA_POSTACI.pistolet_parowy }, pas: 1 }), wys: 1, bron: true },
  rabus_dynamitard: { o: C({ kolory: { ...RABUS, wlosy: '#7a4a2a', mundur: '#8a6a3a', spodnie: '#4a3a2a' }, podwiniete: 1, dol: 1, szal: 1, kolDod: { szal: '#c0302a' }, eq: { helm: NA_POSTACI.skorzany_helm, bron: NA_POSTACI.kilof }, naramiennik: 1, pas: 1 }), wys: 1.02, bron: true },
  rabus_herszt: { o: C({ kolory: { ...RABUS, wlosy: '#2a2226', mundur: '#6a1e22', plaszcz: '#2a2428', spodnie: '#2a2a30' }, plaszcz: 1, dol: 1, naramiennik: 1, eq: { helm: { typ: 'helm', ksztalt: 'cylinder', kolor: '#1e1a20', zdobienie: '#c8922a' }, bron: { typ: 'bron', ksztalt: 'kostur', kolor: '#2a2226', kolor2: '#2a2226', zdobienie: '#c8922a' } }, kolorOczu: '#e8b048' }), wys: 1.1, bron: true },
  // Forty Brazylii: Kajmanie Bractwo – kajmanoludzie z pyskiem, ogonem i grzebieniem łusek; skórzane przepaski, mosiądz.
  kajman_straznik: { o: C({ kolory: KAJMAN, pysk: 1, ogon: 1, kolDod: { pletwa: '#3a5a28' }, tarcza: 1, eq: { bron: { typ: 'bron', ksztalt: 'kostur', kolor: '#7a5a34', kolor2: '#7a5a34', krysztal: '#c8c8d0' } }, pas: 1, kolorOczu: '#e8c040', bezRumiencow: true }), wys: 1, bron: true },
  kajman_harpunnik: { o: C({ kolory: { ...KAJMAN, skora: '#6a9a48', mundur: '#4a6a7a' }, pysk: 1, ogon: 1, kolDod: { pletwa: '#40602c' }, eq: { bron: { typ: 'bron', ksztalt: 'karabin', kolor: '#c8922a', kolor2: '#6a4a2a' } }, pas: 1, kolorOczu: '#e8c040', bezRumiencow: true }), wys: 0.98, bron: true },
  kajman_mulowy: { o: C({ kolory: { ...KAJMAN, skora: '#5a6a3a', mundur: '#5a4a30', spodnie: '#4a3a24' }, pysk: 1, ogon: 1, kolDod: { pletwa: '#3a4224' }, podwiniete: 1, dol: 1, naramiennik: 1, eq: { bron: { typ: 'bron', ksztalt: 'mlot', kolor: '#6a5a40', kolor2: '#4a3424' } }, kolorOczu: '#e8c040', bezRumiencow: true }), wys: 1.05, bron: true },
  kajman_stary: { o: C({ kolory: { ...KAJMAN, skora: '#6a7a5a', mundur: '#8a2a2a', plaszcz: '#3a5a32' }, pysk: 1, ogon: 1, kolDod: { pletwa: '#4a5040' }, plaszcz: 1, naramiennik: 1, eq: { helm: { typ: 'helm', ksztalt: 'korona', kolor: '#e8dcc0', zdobienie: '#c8922a' }, bron: { typ: 'bron', ksztalt: 'topor', kolor: '#a8a8b0', kolor2: '#5a3a24', zdobienie: '#c8922a' } }, kolorOczu: '#ffb030', bezRumiencow: true }), wys: 1.12, bron: true },
  wodnik: { o: C({ kolory: { skora: '#4a9a8a', wlosy: '#2b6a6a', mundur: '#2b5a6a', spodnie: '#1f3a4a' }, pletwa: 1, bron: 'kostur', kolorOczu: '#ffe04a', bezRumiencow: true }), wys: 1, czar: true },
};

/** „Bez pająków” (ustawieniaGracza.ts): pająk i tkaczka rysowane jako Przędziuch – sprawdzane co klatkę, więc działa od razu. */
const PRZEDZIUCH: Stroj = { o: C({ stwor: 'przedziuch' }), wys: 0.6 };
const WIELKI_PRZEDZIUCH: Stroj = { o: C({ stwor: 'przedziuch', tkaczka: 1 }), wys: 0.6 };
/** Mimikra starego kopacza: kopiec ziemi (Slime.mimikra). */
const KOPIEC: Stroj = { o: C({ stwor: 'kopiec' }), wys: 0.6, czworonog: true };
/** Mimikra skrzyniaka: zamknięta skrzynia z jednym zębem w szparze wieka. */
/** Mimikra kamiennika: omszały głaz z jedną jasną szczeliną (etap 3b). */
const GLAZ: Stroj = { o: C({ stwor: 'glaz' }), wys: 1, czworonog: true };
const SKRZYNIA_ZAMKNIETA: Stroj = { o: C({ stwor: 'skrzynia', zamknieta: 1 }), wys: 0.6 };

export const START_STWOROW: Record<string, Stroj> = {
  ...STROJE_STWOROW, przedziuch: PRZEDZIUCH, 'przedziuch+': WIELKI_PRZEDZIUCH,
  kopiec: KOPIEC, glaz: GLAZ, 'skrzynia-zam': SKRZYNIA_ZAMKNIETA,
};
export { PRZEDZIUCH, WIELKI_PRZEDZIUCH, KOPIEC, GLAZ, SKRZYNIA_ZAMKNIETA };
