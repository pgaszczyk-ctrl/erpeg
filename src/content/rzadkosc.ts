import { czescZestawu } from './katalog';
// Kolor przedmiotu (poświata, ramka): biały = zwykły, niebieski = jedna magiczna cecha, żółty i fioletowy = więcej cech
// (docs/przedmioty-magiczne.md, jeszcze nie wypadają), złoty = przedmiot imienny, zielony = zestaw. Jakość to gwiazdki.
// Bez Phasera – używają tego też okna HTML (Kufer, sklep).
import { PRZEDMIOTY } from './przedmioty';
import { grupaPrzedmiotu } from './afiksy';
import { tx } from '../i18n';

export type Rzadkosc = 'kiepski' | 'zwykly' | 'niepospolity' | 'rzadki' | 'epicki' | 'unikat' | 'zestaw';

export interface OpisRzadkosci {
  readonly nazwa: string;
  /** Kolor poświaty na ziemi (Phaser) i w okienkach (CSS). */
  kolor: number;
  css: string;
  /** 0 = bez poświaty; im więcej, tym większa i jaśniejsza. */
  poziom: number;
  /** Słup światła nad przedmiotem na ziemi (epickie i unikaty). */
  slup: boolean;
}

export const RZADKOSCI: Record<Rzadkosc, OpisRzadkosci> = {
  zestaw: { get nazwa() { return tx('Zestaw', 'Set'); }, kolor: 0x4fe36a, css: '#5fe37a', poziom: 4, slup: true },
  kiepski: { get nazwa() { return tx('Kiepski', 'Poor'); }, kolor: 0x9a9a9a, css: '#9a9a9a', poziom: 0, slup: false },
  zwykly: { get nazwa() { return tx('Zwykły', 'Common'); }, kolor: 0xffffff, css: '#f2ead8', poziom: 0, slup: false },
  niepospolity: { get nazwa() { return tx('Magiczny', 'Magic'); }, kolor: 0x72b8ff, css: '#72b8ff', poziom: 1, slup: false },
  rzadki: { get nazwa() { return tx('Rzadki', 'Rare'); }, kolor: 0xffe36c, css: '#ffe36c', poziom: 2, slup: false },
  epicki: { get nazwa() { return tx('Mityczny', 'Mythic'); }, kolor: 0xb45cff, css: '#c27bff', poziom: 3, slup: true },
  unikat: { get nazwa() { return tx('Legendarny', 'Legendary'); }, kolor: 0xffa52e, css: '#ffb347', poziom: 4, slup: true },
};

/** Przedmioty imienne (złote). */
const IMIENNE = new Set(['korona', 'excalibur', 'swietlisty', 'gromowladny']);

/** Kolor = magia, gwiazdki = jakość (właściciel, 22.12.2026): dobrze wykuty, ale zwykły miecz jest biały. */
export function rzadkoscPrzedmiotu(id: string): Rzadkosc {
  const p = PRZEDMIOTY.find((x) => x.id === id);
  if (!p) return 'zwykly';
  if (czescZestawu(id)) return 'zestaw';
  if (IMIENNE.has(p.id)) return 'unikat';
  return !p.fabularny && (p.efekt || p.zywiol || p.dodatki || p.bieg || p.pomoc || p.id.includes('~wampir')) ? 'niepospolity' : 'zwykly';
}

/** 1–5 gwiazdek broni i pancerza; sprzęt bez wersji jakości to zwykłe 2 gwiazdki. null = rzecz bez gwiazdek (talizman, nagroda, narzędzie). */
export function gwiazdkiPrzedmiotu(id: string): number | null {
  const p = PRZEDMIOTY.find((x) => x.id === id);
  if (!p || IMIENNE.has(p.id) || !(p.baza || p.pomoc || grupaPrzedmiotu(p))) return null;
  return (p.jakosc ?? 1) + 1;
}
