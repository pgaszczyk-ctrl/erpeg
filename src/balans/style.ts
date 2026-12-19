import type { Przedmiot } from '../content/przedmioty';

// All distances relative to ordinary melee reach. One swing costs stamina once,
// even when the greatsword hits a second target.
export const STYLE = {
  zwykly: { czas:1, zasieg:1, koszt:1 },
  para: { czas:1, zasieg:1, koszt:1.5 },
  miecz: { czas:1.35, zasieg:1.32, koszt:1.45 },
  topor: { czas:1.50, zasieg:1.17, koszt:1.65 },
  mlot: { czas:1.70, zasieg:1.12, koszt:1.90 },
  lina: { czas:1, zasieg:1, koszt:1 }, // własny lot i powrót
};
export const TECHNIKI = {
  ciecie: .38, kat: 110, krwawienie: .09, tiki: [600,1200],
  zachwianieMs: 180, przerwaMs: 2400, przebicie: .5,
  blok: .18, poBloku: .5,
};
export function styl(p?: Przedmiot, druga = false) {
  return STYLE[p?.oburacz ?? (druga && !p?.rodzaj ? 'para' : 'zwykly')];
}
export function blokTarczy(id: string | null | undefined, fizyczne: boolean, los = Math.random) {
  return fizyczne && id?.startsWith('tarcza_') && los() < TECHNIKI.blok ? TECHNIKI.poBloku : 1;
}
