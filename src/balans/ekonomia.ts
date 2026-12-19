// Kalkulator do prób balansu. Nie zmienia sakiewki, plecaka ani stanu walki.
import { ALCHEMIK, OWOCE, SKUP_SPRZETU, type Owoc } from '../content/sklepy';
import { PRZEDMIOTY } from '../content/przedmioty';
import { AMUNICJA, cenaAmunicji, ZUZYCIE, type Amunicja } from '../content/zuzycie';
import { ESENCJE, cenaEsencji } from '../content/esencje';

const przedmioty = new Map(PRZEDMIOTY.map(p => [p.id, p]));

/** Cena sprzedaży tego, co trafiło do plecaka. Nie sprzedajemy użytego sprzętu,
 * diamentów ani amunicji. Zwrot pocisków odejmujemy od kosztu uzupełnienia. */
export function wartoscLupu(lup: readonly { co: string; ile: number }[]) {
  const przychod = { zloto:0, materialy:0, wartoscMaterialow:0, sprzet:0, wartoscSprzetu:0, mikstury:0, diamenty:0,
    strzaly:0, belty:0, naboje:0 };
  for (const {co, ile} of lup) {
    if (co === 'zloto') przychod.zloto += ile;
    else if (co === 'mikstura' || co === 'serce') przychod.mikstury += ile;
    else if (co === 'diament') przychod.diamenty += ile;
    else if (Object.hasOwn(AMUNICJA,co)) przychod[co as Amunicja] += ile;
    else if (Object.hasOwn(OWOCE,co)) {
      przychod.materialy += ile;
      przychod.wartoscMaterialow += OWOCE[co as Owoc].cena * ile;
    } else {
      const p = przedmioty.get(co);
      if (!p) throw Error('Nieznany łup ' + co);
      przychod.sprzet += ile;
      if (!p.fabularny && !p.cenaDiamenty && p.cena > 0)
        przychod.wartoscSprzetu += Math.max(1, Math.floor(p.cena * SKUP_SPRZETU.czescCeny)) * ile;
    }
  }
  return przychod;
}

/** Przedziały kosztu utraconego skupu. Zestaw na jedno nałożenie na jedną broń. */
export function kosztPrzygotowania(zywiol: string) {
  const dawki = [ESENCJE.find(e=>e.zywiol===zywiol), ...ESENCJE.filter(e=>e.cel)];
  let min = 0, max = 0, zakup = 0;
  for (const e of dawki) {
    if (!e) throw Error('Brak esencji dla ' + zywiol);
    zakup += cenaEsencji(e);
    for (const [grupa,ile] of Object.entries(e.przepis)) {
      const ceny = Object.values(OWOCE).filter(t=>t.grupa===grupa).map(t=>t.cena);
      min += Math.min(...ceny) * ile;
      max += Math.max(...ceny) * ile;
      if (e.cel) zakup += Math.min(...ceny) * ile;
    }
  }
  return { min, max, zakup };
}

/** Rozliczenie partii po walce. Każda mikstura leczy raz. Tylko nadwyżka
 * trafia do skupu, tylko niedobór trzeba dokupić u alchemika. */
export function bilans(p: ReturnType<typeof wartoscLupu>, bron: string, zuzycie: number, wypito: number,
    preparaty: number, utrataZlota: number) {
  const b = przedmioty.get(bron);
  if (!b) throw Error('Nieznana broń ' + bron);
  const naboje = b.rodzaj === 'luk' ? b.amunicja ?? 'strzaly' : undefined;
  const amunicja = naboje ? cenaAmunicji(naboje, Math.max(0,zuzycie-p[naboje])) : 0;
  const naprawa = b.wytrzymalosc ? Math.ceil(b.cena * ZUZYCIE.naprawaCzescCeny * zuzycie / b.wytrzymalosc) : 0;
  const zakup = Math.max(0,wypito-p.mikstury) * ALCHEMIK.cena;
  const sprzedaz = Math.max(0,p.mikstury-wypito) * OWOCE.mikstura.cena;
  const gotowka = p.zloto - utrataZlota - amunicja - naprawa - zakup - preparaty;
  return { amunicja, naprawa, zakup, sprzedaz, gotowka, netto:gotowka+sprzedaz+p.wartoscMaterialow+p.wartoscSprzetu };
}
