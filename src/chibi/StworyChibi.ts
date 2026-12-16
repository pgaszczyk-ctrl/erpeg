// Monsters as code-drawn clay chibis, in the hero's style (owner, 24 Nov 2026: „rób stworki”). Each enemy kind is a set
// of primitives in chibi/rysownik.ts (wolf, warg, imp, skeleton, dryad, crypt wraith, water blob, brass goat) or the
// hero's figure in other clothes (bandit, gang bosses, zombie, wodnik). The pose comes from what the actor is doing –
// idle breathing, walking, the AI's wind-up (StworAI modelAttack start → contact), the strike (contact → end), a hit,
// the fall – and the frame (32 directions) from the shared worker pool. Gameplay stays on the Slime: only its texture,
// scale and origin are swapped (townsfolk: chibi/LudzieChibi.ts). `?stworyChibi=0` = the old drawn sprites.
import { OKAZ } from '../content/bestiariusz';
import Phaser from 'phaser';
import type { Slime } from '../objects/Slime';
import type { RodzajWroga } from '../content/fabula';
import { SKALA_POSTACI } from '../skala';
import { pracowniaChibi, CHIBI, type Klatka } from './LudzikChibi';
import { bezPajakow } from '../ustawieniaGracza';
import { NA_POSTACI } from '../content/naPostaci';

type Stroj = { npc?: boolean; o: Record<string, unknown>; wys: number; czworonog?: boolean; bron?: boolean; czar?: boolean };
const C = (o: Record<string, unknown>) => Object.assign({ styl: 'A' }, o);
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
  bandyta: { o: C({ kolory: BANDYTA, kaptur: 'kaptur', szal: 1, kolDod: { szal: '#a83a2a' }, bron: 'szabla', pas: 1, mankiet: 1 }), wys: 1, bron: true },
  herszt: { o: C({ kolory: HERSZT, plaszcz: 1, dol: 1, helm: 1, helmTyp: 'kaszkiet', bron: 'szabla', naramiennik: 1, mankiet: 1 }), wys: 1, bron: true },
  wielki_herszt: { o: C({ kolory: HERSZT, plaszcz: 1, dol: 1, helm: 1, helmTyp: 'kaszkiet', bron: 'miecz', naramiennik: 1, tarcza: 1, mankiet: 1 }), wys: 1, bron: true },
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

/** Strój stworka w tej chwili i klucz jego klatek (inny dla Przędziucha i kopca). */
export function strojStwora(a: Slime): { st: Stroj; klucz: string } | null {
  if (a.strojChibi) return { st: a.strojChibi, klucz: JSON.stringify(a.strojChibi.o) };
  const dane = a.getData('chibiStwor') as Stroj | undefined;
  if (dane) return { st: dane, klucz: JSON.stringify(dane.o) };
  if (a.mimikra) return a.kindId === 'skrzyniak' ? { st: SKRZYNIA_ZAMKNIETA, klucz: 'skrzynia-zam' } : a.kindId === 'kamiennik' ? { st: GLAZ, klucz: 'glaz' } : { st: KOPIEC, klucz: 'kopiec' };
  // Pancerz (etap 2b): zwinięty w kulę z zębatek.
  if (a.pancerzDo > a.scene.time.now && STROJE_STWOROW[a.kindId]) {
    const st = STROJE_STWOROW[a.kindId]!;
    return { st: { ...st, o: { ...st.o, zwiniety: 1 } }, klucz: a.kindId + '-zw' };
  }
  if ((a.kindId === 'pajak' || a.kindId === 'tkaczka') && bezPajakow()) return a.kindId === 'pajak' ? { st: PRZEDZIUCH, klucz: 'przedziuch' } : { st: WIELKI_PRZEDZIUCH, klucz: 'przedziuch+' };
  const st = STROJE_STWOROW[a.kindId];
  return st ? { st, klucz: a.kindId } : null;
}

/** Strój rodzaju do Księgi stworów (bez mimikry; „Bez pająków” uwzględnione). */
export function strojKsiegi(rodzaj: string): Stroj | undefined {
  if ((rodzaj === 'pajak' || rodzaj === 'tkaczka') && bezPajakow()) return rodzaj === 'pajak' ? PRZEDZIUCH : WIELKI_PRZEDZIUCH;
  return STROJE_STWOROW[rodzaj as RodzajWroga];
}

export function stworyChibi(): boolean {
  try { if (new URLSearchParams(location.search).get('stworyChibi') === '0') return false; } catch { /* default */ }
  return true;
}

const KIERUNKI = 32, KROK_K = CHIBI.katy / KIERUNKI;
const HOP: [number, number][] = [[0, 1], [0, 1.03]];
const SMIERC = [0.45, 0.95, 1.45];

type Stan = { saved: { texture: string; frame: string | number; sx: number; sy: number; ox: number; oy: number; flip: boolean }; yaw: number; k: number; ostatnia?: Klatka };

export class StworyChibi {
  private stany = new Map<Slime, Stan>();
  private znane = new Set<string>();
  private p;
  constructor(private scene: Phaser.Scene) { this.p = pracowniaChibi(scene.textures); }

  /** Render height (world px) of an actor's chibi. */
  private H(a: Slime, st: Stroj) { return Math.min(64, Math.round(20 * st.wys * Math.pow(a.kind.scale || 1, 0.85) * (a.okaz ? OKAZ.powiekszenie : 1))); }

  /** The pose's renderer options and walk phase for what the actor does now. */
  private poza(a: Slime, st: Stroj, now: number): { o: Record<string, unknown>; faza: number; pr: number } {
    const t = a.czasModelu(now), base = st.o, z = (d: Record<string, unknown>) => Object.assign({}, base, d);
    if (a.isDead) {
      const i = Math.min(2, Math.floor(Math.max(0, t - a.modelDeathAt) / (a.modelDeathMs / 3.2)));
      return { o: z({ przechyl: SMIERC[i], pochyl: -0.15 }), faza: 0, pr: 25 };
    }
    if (t - a.modelHitAt < 180) return { o: z({ pochyl: -0.26, przechyl: 0.12 }), faza: 0, pr: 22 };
    const atak = a.modelAttack;
    if (atak && t < atak.end) {
      const zamach = t < atak.contact;
      if (st.czworonog) return { o: zamach ? z({ poza: 'zamach', sy: 0.86, pochyl: 0.12 }) : z({ poza: 'cios', unos: 2.4, wypad: 3.6, pochyl: -0.1 }), faza: 0, pr: 30 };
      if (st.czar) return { o: z({ poza: { typ: 'czar', a: zamach ? 0 : 1 }, pochyl: zamach ? -0.12 : 0.14 }), faza: 0, pr: 30 };
      if (st.bron) return { o: z({ poza: { typ: 'cios', a: zamach ? -0.9 : 2.1 }, pochyl: zamach ? -0.14 : 0.2, wypad: zamach ? 0 : 1.6 }), faza: 0, pr: 30 };
      return { o: z({ poza: zamach ? 'zamach' : 'cios', pochyl: zamach ? -0.16 : 0.24, wypad: zamach ? 0 : 2, sy: zamach ? 0.95 : 1 }), faza: 0, pr: 30 };
    }
    if (a.vel.lengthSq() > 1 && !a.isDazed(now)) {
      const v = Math.min(2.5, Math.max(0.6, a.vel.length() / 22));
      return { o: z({ chod: 1 }), faza: Math.floor(((t / 1000) * 2.2 * v) % 1 * 4) / 4, pr: 12 };
    }
    const [unos, sy] = HOP[Math.floor(t / 700) % 2];
    return { o: sy === 1 ? base : z({ unos, sy }), faza: 0, pr: 10 };
  }

  private katIdx(yaw: number) { const n = KIERUNKI; return ((((Math.round((yaw / (Math.PI * 2)) * n)) % n) + n) % n) * KROK_K; }

  /** Movement frames of a kind in the background, once (standing + walking at every 2nd direction, then all). */
  private zamowRodzaj(kind: string, st: Stroj, H: number) {
    const id = kind + ':' + H;
    if (this.znane.has(id)) return;
    this.znane.add(id);
    for (const krok of [KROK_K * 4, KROK_K]) for (let k = 0; k < CHIBI.katy; k += krok) {
      const pr = krok === KROK_K * 4 ? 4 : 0.5;
      this.p.klatka(st.o, k, 0, pr + 0.2, H, 'S');
      for (const f of [0, 0.25, 0.5, 0.75]) this.p.klatka(Object.assign({}, st.o, { chod: 1 }), k, f, pr, H, 'S');
    }
  }

  private najblizsza(o: Record<string, unknown>, k: number, faza: number, H: number) {
    const n = CHIBI.katy;
    for (let d = 0; d <= n / 2; d += KROK_K) for (const kk of d ? [k + d, k - d] : [k]) {
      const r = this.p.ma(o, ((kk % n) + n) % n, faza, H, 'S');
      if (r) return r;
    }
    return undefined;
  }

  update(enemies: Slime[], now: number) {
    const view = this.scene.cameras.main.worldView;
    const widac = new Set<Slime>();
    for (const a of enemies) {
      if (!a.active || a.ownLook || a.inAir) continue;
      const sk = strojStwora(a);
      if (!sk) continue;
      const st = sk.st;
      if (a.x < view.x - 80 || a.x > view.right + 80 || a.y < view.y - 80 || a.y > view.bottom + 80) continue;
      widac.add(a);
      const H = this.H(a, st);
      this.zamowRodzaj(sk.klucz, st, H);
      let s = this.stany.get(a);
      const atak = a.modelAttack && a.czasModelu(now) < a.modelAttack.end ? a.modelAttack : undefined;
      const yaw = atak ? Math.atan2(Math.cos(atak.aim), Math.sin(atak.aim)) : a.vel.lengthSq() > 1 ? Math.atan2(a.vel.x, a.vel.y) : s?.yaw ?? 0;
      const k = this.katIdx(yaw);
      const { o, faza, pr } = this.poza(a, st, now);
      const kl = this.p.klatka(o, k, faza, pr, H, 'S') ?? this.najblizsza(o, k, faza, H)
        ?? (a.isDead ? undefined : this.p.ma(st.o, k, 0, H, 'S') ?? this.najblizsza(st.o, k, 0, H)) ?? s?.ostatnia
        ?? (st.npc ? this.p.klatka(st.o, 0, 0, 30, H, 'N') : undefined);
      if (!kl) {
        if (st.npc) a.setCrop(0, 0, 0, 0); // Hide the generic bandit until this NPC's first frame.
        continue;
      }
      if (!s && st.npc) a.setCrop();
      if (!s) {
        s = { saved: { texture: a.texture.key, frame: a.frame.name, sx: a.scaleX, sy: a.scaleY, ox: a.originX, oy: a.originY, flip: a.flipX }, yaw, k };
        this.stany.set(a, s);
        a.anims.stop();
        a.model3d = true;
        a.modelDeathMs = 700;
        if (a.kind.tint && a.tintTopLeft === a.kind.tint) a.clearTint();
      }
      s.yaw = yaw; s.k = k; s.ostatnia = kl;
      const sc = 0.5;
      if (a.texture.key !== kl.klucz) a.setTexture(kl.klucz);
      a.setScale(sc).setFlipX(false).setOrigin(kl.ox / kl.w, (kl.oy - (8 * SKALA_POSTACI) / sc) / kl.h);
    }
    // Actors that died this frame leave the enemies list but still fade: keep their last pose until destroyed.
    for (const [a, s] of this.stany) {
      if (!a.active) { this.stany.delete(a); continue; }
      if (widac.has(a)) continue;
      if (a.isDead) {
        const sk = strojStwora(a);
        if (!sk) continue;
        const st = sk.st, H = this.H(a, st);
        const { o } = this.poza(a, st, now);
        const kl = this.p.klatka(o, s.k, 0, 25, H, 'S') ?? s.ostatnia;
        if (kl && a.texture.key !== kl.klucz) a.setTexture(kl.klucz).setOrigin(kl.ox / kl.w, (kl.oy - (8 * SKALA_POSTACI) / 0.5) / kl.h);
      }
    }
  }

  /** Back to the drawn sprites (scene shutdown or switch-off). */
  destroy() {
    for (const [a, s] of this.stany) {
      a.model3d = false;
      if (!a.active) continue;
      const v = s.saved;
      a.setTexture(v.texture, v.frame).setScale(v.sx, v.sy).setOrigin(v.ox, v.oy).setFlipX(v.flip);
      if (a.kind.tint) a.setTint(a.kind.tint);
    }
    this.stany.clear();
  }
}
