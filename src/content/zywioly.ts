// ============================================================================
//  ŻYWIOŁY I ODPORNOŚCI (owner, 25 Nov 2026: „rób żywioły i odporności” – żeby gracz zmieniał sprzęt pod wroga)
//
//  Każdy cios i pocisk bohatera ma żywioł: zwykle `fizyczny` (miecz, strzała), czar różdżki to `magia`.
//  Inny żywioł daje: esencja wtarta w broń (alchemik), moc przedmiotu (Excalibur = światło, Gromowładny = piorun)
//  albo atak specjalny (Kula ognia = ogień, Łańcuch piorunów = piorun).
//  Wróg dostaje obrażenia × mnożnik z tabeli: < 1 odporny, > 1 słaby, 0 = całkiem odporny. Brak wpisu = 1.
//  Liczby to pierwsza próba, do zbalansowania.
// ============================================================================

import type { RodzajWroga } from './fabula';
import type { GatunekId } from './smoki';
import { tx } from '../i18n';

export type Zywiol = 'fizyczny' | 'ogien' | 'mroz' | 'piorun' | 'swiatlo' | 'magia';

export const ZYWIOLY: Record<Zywiol, { readonly nazwa: string; ikona: string; kolor: number }> = {
  fizyczny: { get nazwa() { return tx('Fizyczny', 'Physical'); }, ikona: '⚔', kolor: 0xd9d4c7 },
  ogien: { get nazwa() { return tx('Ogień', 'Fire'); }, ikona: '🔥', kolor: 0xff7a2e },
  mroz: { get nazwa() { return tx('Mróz', 'Frost'); }, ikona: '❄', kolor: 0x8fdcff },
  piorun: { get nazwa() { return tx('Piorun', 'Lightning'); }, ikona: '⚡', kolor: 0xfff06a },
  swiatlo: { get nazwa() { return tx('Światło', 'Light'); }, ikona: '☀', kolor: 0xfff3c4 },
  magia: { get nazwa() { return tx('Magia', 'Arcane'); }, ikona: '✦', kolor: 0xc79bff },
};

export type ZywiolMagiczny = Exclude<Zywiol, 'fizyczny'>;
/** Obrażenia od żywiołów dodane do fizycznych: „Mróz +1–2”. */
export type Dodatki = Partial<Record<ZywiolMagiczny, readonly [number, number]>>;
/** Kolejność wierszy na karcie. Kolory na karcie: index.html `--zyw` (stonowane); ZYWIOLY.kolor jest do walki. */
export const KOLEJNOSC_DODATKOW: readonly ZywiolMagiczny[] = ['mroz', 'ogien', 'piorun', 'magia', 'swiatlo'];

export type Odpornosci = Partial<Record<Zywiol, number>>;

/** Odporności zwykłych wrogów (rodzaj z ENEMY_KINDS). */
export const ODPORNOSCI: Partial<Record<RodzajWroga, Odpornosci>> = {
  // Chochliki to ogniste stworki: ogień je łaskocze, mróz boli.
  glut: { ogien: 0.5, mroz: 1.5 },
  wielki_glut: { ogien: 0.5, mroz: 1.5 },
  // Driada to drewno i liście.
  driada: { ogien: 1.75, mroz: 0.75 },
  starsza_driada: { ogien: 1.75, mroz: 0.75 },
  debowiec: { ogien: 1.5, fizyczny: 0.8 },
  pniak: { ogien: 1.75 },
  stary_debowiec: { ogien: 1.5, fizyczny: 0.8 },
  bagniak: { piorun: 1.75, ogien: 0.75 },
  szeroki_bagniak: { piorun: 1.75, ogien: 0.75 },
  niedzwiedz: { mroz: 0.75 },
  stary_niedzwiedz: { mroz: 0.75 },
  piaskowy_szczypiec: { mroz: 1.5, ogien: 0.75 },
  gekon_cierniowy: { mroz: 1.5, ogien: 0.75 },
  jezozwierz: { ogien: 1.25 },
  kamiennik: { fizyczny: 0.75, piorun: 1.5, mroz: 0.75 },
  kozica: { mroz: 0.75 },
  szpon_stepowy: { mroz: 1.25 },
  sep: { piorun: 1.5 },
  sniezny_wilk: { mroz: 0.5, ogien: 1.5 },
  waz_pnaczowy: { mroz: 1.5 },
  // Dżungla: futro małpoludów łatwo się pali; chupacabry są nocne – światło je razi, a z chłodem sobie nie radzą.
  malpolud: { ogien: 1.4 },
  malpolud_miotacz: { ogien: 1.4 },
  stary_malpolud: { ogien: 1.3, fizyczny: 0.9 },
  chupacabra: { swiatlo: 1.6, mroz: 1.25 },
  stara_chupacabra: { swiatlo: 1.5, mroz: 1.25 },
  trzcinowy_lowca: { piorun: 1.5, mroz: 1.25 },
  krab_brzegowy: { piorun: 1.5 },
  szronowy_upior: { mroz: 0, ogien: 1.75, swiatlo: 1.5, fizyczny: 0.75 },
  // Krasnoludy: mosiężne pancerze – piorun przechodzi, ogień ich nie rusza (żyją przy piecach).
  krasnolud_wartownik: { ogien: 0.6, piorun: 1.4 },
  // Parowi Rabusie: przywykli do prochu i ognia, ale nie do mrozu; mosiężne pistolety przewodzą piorun.
  // Kajmanie Bractwo: zimnokrwiste i z rzeki – mróz i piorun bolą; gruba łuska tłumi zwykłe ciosy u starszych.
  kajman_straznik: { mroz: 1.4, piorun: 1.3 },
  kajman_harpunnik: { mroz: 1.4, piorun: 1.3 },
  kajman_mulowy: { mroz: 1.4, piorun: 1.4, fizyczny: 0.9 },
  kajman_stary: { mroz: 1.3, piorun: 1.3, fizyczny: 0.85 },
  rabus_zabijaka: { mroz: 1.3 },
  rabus_rewolwerowiec: { mroz: 1.3, piorun: 1.3 },
  rabus_dynamitard: { ogien: 0.5, mroz: 1.4 },
  rabus_herszt: { ogien: 0.7, mroz: 1.3, fizyczny: 0.9 },
  krasnolud_kusznik: { ogien: 0.6, piorun: 1.4 },
  krasnolud_majster: { ogien: 0.5, piorun: 1.5 },
  krasnolud_wodz: { ogien: 0.5, piorun: 1.4, fizyczny: 0.9 },
  goracznik: { ogien: 0, mroz: 1.75 },
  borowy: { ogien: 1.5, mroz: 0.75 },
  baba_wodna: { piorun: 1.5, ogien: 0.75 },
  poludnica: { ogien: 0.5, mroz: 1.5, swiatlo: 0.75 },
  licho: { swiatlo: 1.75, fizyczny: 0.9 },
  duzy_szczypiec: { mroz: 1.5, ogien: 0.75 },
  // Nieumarli: światło i ogień ich palą, zimno im nie szkodzi.
  zombie: { ogien: 1.5, swiatlo: 1.5, mroz: 0 },
  szkielet: { fizyczny: 0.75, swiatlo: 2, mroz: 0, ogien: 0.25 }, // ogień ledwo liże gołe kości i ich nie zapala (magiaZywiolow.ts)
  duch: { fizyczny: 0.8, swiatlo: 2, magia: 1.25, mroz: 0.5 },
  upior: { fizyczny: 0.6, swiatlo: 2, magia: 1.25, mroz: 0.5 },
  // Woda: piorun przewodzi, ogień syczy i gaśnie, mróz ścina.
  blob: { piorun: 2, ogien: 0.5, mroz: 1.5 },
  wodnik: { piorun: 1.75, ogien: 0.5, mroz: 1.5 },
  // Mosiężny automat: twardy, ognia i mrozu się nie boi, piorun przepala mu tryby.
  koziol: { fizyczny: 0.8, ogien: 0.5, mroz: 0.5, piorun: 1.5 },
  // Zwierzęta w grubych futrach.
  wilk: { mroz: 0.5, ogien: 1.25 },
  warg: { mroz: 0.5, ogien: 1.25 },
};

/** Smoki według gatunku (wszystkie mają rodzaj `smok`). */
export const ODPORNOSCI_SMOKOW: Record<GatunekId, Odpornosci> = {
  ognisty: { ogien: 0, mroz: 1.5 },
  lesny: { ogien: 1.5, mroz: 0.75 },
  kwasowy: { piorun: 1.25, ogien: 0.75 },
  trujacy: { swiatlo: 1.5, magia: 0.75 },
  gorski: { fizyczny: 0.85, piorun: 0.5, mroz: 1.25 },
  cien: { swiatlo: 1.75, magia: 0.5 },
};

/**
 * Stworki na poziomie NIEWRAZLIWOSC_DO_POZIOMU (gwiazdki łowiska / piętro lochu; bez gwiazdek = poziom 1) nie są
 * całkiem niewrażliwe (właściciel, 8 XII 2026: „zdejmij niewrażliwości ze stworów na poziomie 1… poziomie wrogów, a nie
 * człowieka”): ×0 działa wtedy jak zwykła odporność ×0.5.
 */
export const NIEWRAZLIWOSC_DO_POZIOMU = 1;
export const ODPORNOSC_POCZATKUJACEGO = 0.5;

/** Profil pojedynczego wroga z fali zastępuje wpis tego samego typu.
 * Nigdy nie zmieniamy współdzielonej tabeli gatunku. */
export const MNOZNIK_OPORU_FALI = 0.05;
export function mnoznikZywiolu(o: Odpornosci | undefined, z: Zywiol, profil?: Zywiol) {
  if (profil === z) return MNOZNIK_OPORU_FALI;
  return o?.[z] ?? 1;
}

/** Krótki dopisek przy liczbie obrażeń. */
export function opisMnoznika(m: number): string | null {
  if (m <= 0) return tx('NIEWRAŻLIWY', 'IMMUNE');
  if (m < 0.95) return tx('odporny', 'resists');
  if (m > 1.05) return tx('SŁABOŚĆ!', 'WEAK!');
  return null;
}

/** Słaby i odporny wróg w jednym zdaniu (dla podpowiedzi raz na sesję). */
export function opisOdpornosci(o: Odpornosci | undefined) {
  const slaby = Object.entries(o ?? {}).filter(([, m]) => m! > 1.05).map(([z]) => ZYWIOLY[z as Zywiol]);
  const odporny = Object.entries(o ?? {}).filter(([, m]) => m! < 0.95).map(([z]) => ZYWIOLY[z as Zywiol]);
  return { slaby, odporny };
}
