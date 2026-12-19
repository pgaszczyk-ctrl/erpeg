import { dodatkowaPremia, POZIOM_BAZOWY } from './progresja';
import { WALKA } from './walka';
import { PRZEDMIOTY, type Przedmiot } from './przedmioty';

/** Persistent numeric settings use the existing authenticated admin RPC.
 * A range is one integer, so saving can never publish half of a min/max pair. */
export const BRON_BONUS = { poziom: .02, wyszkolenie: .06, poPiatym: .02 };
export const bronie = () => PRZEDMIOTY.filter(p => p.miejsce === 'bron').sort((a, b) =>
  (a.baza ?? a.id).localeCompare(b.baza ?? b.id) || (a.jakosc ?? 0) - (b.jakosc ?? 0));
export const kluczTrwalosci = (id: string) => `bron_${id}_trwalosc`;
export const kluczBroni = (id: string) => `bron_${id}_zakres`;
export function kodujZakres(min: number, max: number) {
  if (!Number.isInteger(min) || !Number.isInteger(max) || min < 1 || max < min || max > 10000) throw new Error('Obrażenia: liczby całkowite od 1 do 10000; minimum nie większe od maksimum.');
  return min * 10001 + max;
}
const trwalosc = new Map(bronie().map(p => [p.id, p.wytrzymalosc]));
const bazowe = new Map(bronie().map(p => [p.id, p.obrazenia && [...p.obrazenia] as [number, number]]));
export function ustawBronie(values: Record<string, number>) {
  for (const p of bronie()) {
    const life = values[kluczTrwalosci(p.id)];
    if (Number.isInteger(life) && life >= 1 && life <= 1000000) p.wytrzymalosc = life;
    else {
      const base = trwalosc.get(p.id), multiplier = Number.isFinite(values.wytrzymalosc_mnoznik) ? Math.max(.1, Math.min(20, values.wytrzymalosc_mnoznik)) : 1;
      p.wytrzymalosc = base ? Math.max(1, Math.round(base * (p.szklany ? 1 : multiplier))) : undefined;
    }
    const n = values[kluczBroni(p.id)];
    const min = Math.floor(n / 10001), max = n % 10001;
    p.obrazenia = Number.isInteger(n) && min >= 1 && max >= min && max <= 10000
      ? [min, max] : bazowe.get(p.id)?.slice() as [number, number] | undefined;
  }
}
export type ZakresTrafienia = [number, number];

/** The card and the die use the very same base range. Equal legacy admin
 * endpoints get a second outcome without editing the saved settings. */
export function bazaBroni(p?: Przedmiot): ZakresTrafienia {
  if (p?.obrazenia) {
    const [min, max] = p.obrazenia;
    return min === 10000 ? [9999, 10000] : [min, Math.max(min + 1, max)];
  }
  const moc = p?.moc ?? 1;
  if (moc <= 1) return [1, 2];
  if (moc === 2) return [2, 3];
  const srodek = 1 + WALKA.zaMoc * moc;
  return [Math.floor(srodek - .5), Math.ceil(srodek + .5)];
}

export function premiaBroni(poziom: number, skill: number) {
  const stopnie = Math.max(0, skill - 1);
  const trening = BRON_BONUS.wyszkolenie * Math.min(stopnie, 4) + BRON_BONUS.poPiatym * Math.max(0, stopnie - 4);
  const postac = BRON_BONUS.poziom * Math.max(0, Math.min(poziom, POZIOM_BAZOWY) - 1) + .10 * dodatkowaPremia(poziom);
  return { trening, postac, mnoznik: 1 + trening + postac };
}

/** No RNG means an internal average for enemy scaling. Roll the base before multiplying. */
export function losujTrafienie([min, max]: ZakresTrafienia, los?: () => number) {
  if (min === max) return min;
  if (!los) return (min + max) / 2;
  return min + Math.min(max - min, Math.floor(Math.max(0, los()) * (max - min + 1)));
}
