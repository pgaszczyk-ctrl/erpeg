// ============================================================================
//  ZAKLĘCIA U KOWALA – PROPOZYCJA, NIEPODŁĄCZONA DO GRY (22 XII 2026)
//
//  Kowal (dziś mechanik) zaklina SZTUKĘ przedmiotu na godzinę WALKI. Nazwa i kolor przedmiotu się nie zmieniają:
//  dochodzi turkusowa wstążka w rogu z czasem i jedna turkusowa linia w opisie. Złote też można zaklinać.
//  Jedno miejsce na przedmiot, wspólne z esencją alchemika: nowe zastępuje stare. Zapis: id z numerem sztuki → { z, ms }.
// ============================================================================

import type { Owoc } from './sklepy';
import type { Zywiol } from './zywioly';
import { opisEfektu, wklady, type Cechy, type Efekt, type Grupa, type ZywiolMagiczny } from './afiksy';

interface Txt { pl: string; en: string }
interface Zaklecie {
  readonly nazwa: Txt;
  readonly grupa: Grupa;
  /** Żywioł: tyle pkt % obrażeń własnych broni zmienia żywioł. Suma się nie zmienia. */
  readonly zywiol?: ZywiolMagiczny;
  readonly efekt?: Efekt;
  readonly wartosci: readonly [number, number, number];
  readonly trofeum: Owoc;
}
export const ZAKLECIA: Record<string, Zaklecie> = {
  mroz: { nazwa: { pl: 'Szron', en: 'Rime' }, grupa: 'bron', zywiol: 'mroz', wartosci: [15, 20, 25], trofeum: 'szronowy_krysztal' },
  ogien: { nazwa: { pl: 'Płomień', en: 'Flame' }, grupa: 'bron', zywiol: 'ogien', wartosci: [15, 20, 25], trofeum: 'zarzacy_wegielek' },
  piorun: { nazwa: { pl: 'Iskra', en: 'Spark' }, grupa: 'bron', zywiol: 'piorun', wartosci: [15, 20, 25], trofeum: 'zebatki' },
  swiatlo: { nazwa: { pl: 'Blask', en: 'Glow' }, grupa: 'bron', zywiol: 'swiatlo', wartosci: [15, 20, 25], trofeum: 'zywica' },
  magia: { nazwa: { pl: 'Szept', en: 'Whisper' }, grupa: 'bron', zywiol: 'magia', wartosci: [15, 20, 25], trofeum: 'nic_pajecza' },
  pragnienie: { nazwa: { pl: 'Pragnienie', en: 'Thirst' }, grupa: 'bron', efekt: 'wysysanie', wartosci: [15, 12, 9], trofeum: 'blona_skrzydla' },
  pospiech: { nazwa: { pl: 'Pośpiech', en: 'Haste' }, grupa: 'bron', efekt: 'tempo', wartosci: [2, 3, 5], trofeum: 'pazur_szpona' },
  oko: { nazwa: { pl: 'Bystre oko', en: 'Keen eye' }, grupa: 'bron', efekt: 'celnosc', wartosci: [2, 4, 6], trofeum: 'pioro_sepa' },
  luska: { nazwa: { pl: 'Łuska', en: 'Scale' }, grupa: 'pancerz', efekt: 'pancerz', wartosci: [1, 2, 3], trofeum: 'karapaks' },
  krzepa: { nazwa: { pl: 'Krzepa', en: 'Vigour' }, grupa: 'pancerz', efekt: 'zycie', wartosci: [1, 2, 3], trofeum: 'skora_niedzwiedzia' },
  lekkosc: { nazwa: { pl: 'Lekki krok', en: 'Light step' }, grupa: 'pancerz', efekt: 'bieg', wartosci: [2, 3, 4], trofeum: 'futro_sniezne' },
};
export type StopienZaklecia = 1 | 2 | 3;
/** Stopnie: poziom postaci, złoto i sztuki trofeum. */
export const KOWAL = { czasMs: 60 * 60_000, poziom: [5, 12, 20], zloto: [300, 900, 2500], trofea: [3, 6, 12] } as const;

export interface Zaklety { z: string; stopien: StopienZaklecia; ms: number }

/** Wpis z zapisu; uszkodzony albo nieznany = null (znika samo zaklęcie, nigdy przedmiot). */
export function odczytajZaklecie(o: unknown): Zaklety | null {
  const v = o as Partial<Zaklety> | null;
  if (!v || typeof v.z !== 'string' || !Object.prototype.hasOwnProperty.call(ZAKLECIA, v.z) || ![1, 2, 3].includes(v.stopien as number)) return null;
  return Number.isFinite(v.ms) && v.ms! > 0 ? { z: v.z, stopien: v.stopien!, ms: Math.min(v.ms!, KOWAL.czasMs) } : null;
}

/** Czas ucieka tylko założonej rzeczy i tylko w walce. Jeden długi odstęp (karta w tle) liczy się najwyżej jako sekunda. */
export function uplywWalki(v: Zaklety, dt: number, wWalce: boolean, zalozony: boolean): Zaklety | null {
  if (!wWalce || !zalozony || !(dt > 0)) return v;
  const ms = v.ms - Math.min(dt, 1000);
  return ms > 0 ? { ...v, ms } : null;
}

/** Wkłady żywiołów razem z zaklęciem: część własna przechodzi na żywioł zaklęcia, cecha stała zostaje. */
export function wkladyZaklete(c: Cechy, v?: Zaklety | null, wlasny: Zywiol = 'fizyczny') {
  const lista = wklady(c, wlasny), z = v && ZAKLECIA[v.z];
  if (!z?.zywiol || z.zywiol === wlasny) return lista;
  const ile = Math.min(lista[0].czesc, z.wartosci[v!.stopien - 1] / 100);
  lista[0].czesc -= ile;
  const taki = lista.find((w) => w.zywiol === z.zywiol);
  if (taki) taki.czesc += ile; else lista.push({ zywiol: z.zywiol, czesc: ile });
  return lista;
}

/** Ta sama cecha na przedmiocie i w zaklęciu nie sumuje się: działa silniejsza (przy wysysaniu krótsza przerwa). */
export function silniejsza(efekt: Efekt, a: number, b: number) {
  if (!a || !b) return a || b;
  return efekt === 'wysysanie' ? Math.min(a, b) : Math.max(a, b);
}

export function opisZaklecia(v: Zaklety, zywioly: Record<Zywiol, { nazwa: string }>, jezyk: 'pl' | 'en' = 'pl') {
  const z = ZAKLECIA[v.z], n = z.wartosci[v.stopien - 1];
  const co = z.zywiol ? `${n}% ${jezyk === 'pl' ? 'obrażeń zmienia się w' : 'of damage becomes'}: ${zywioly[z.zywiol].nazwa.toLowerCase()}` : opisEfektu(z.efekt!, n, jezyk);
  return `${z.nazwa[jezyk]} ${'I'.repeat(v.stopien)}: ${co}`;
}
/** Napis na wstążce: pełne minuty walki, w ostatniej minucie sekundy. */
export const czasNaWstazce = (ms: number) => (ms >= 60_000 ? `${Math.ceil(ms / 60_000)} min` : `${Math.ceil(ms / 1000)} s`);
