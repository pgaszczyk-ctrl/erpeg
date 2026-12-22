import { PRZEDMIOTY, type Przedmiot } from './przedmioty';

/**
 * Ciężar stroju (właściciel, 22.12.2026: „zbroi mocnych nie mogą nosić bez odpowiednio wysokiej krzepy”).
 * Metal i kość wymagają krzepy (Przedmiot.wymaganaKrzepa, przedmioty.ts). Za ciężka, ale już założona część chroni
 * najwyżej jak zwykła skórzana. Metal przeszkadza w czarach i odbiera łucznikowi krytyki kaftana.
 */
export const CIEZAR = {
  skorzane: { zbroja: 6, helm: 3, buty: 2 } as Record<string, number>,
  /** O tyle słabsze czary za metalową część (razem 30%). */
  czary: { zbroja: 0.2, helm: 0.05, buty: 0.05 } as Record<string, number>,
  /** Od tej krzepy część jest „ciężka”: każda dokłada tyle do kosztu staminy. */
  ciezkaOd: 8, koszt: 0.1,
};
/** Stroje z charakterem (Przedmiot.stroj). */
export const STROJE = {
  iskry: { czary: 0.2 },
  /** Pole po uniku: gaśnie po jednym ciosie, wraca co `coMs`. */
  kopula: { ms: 1000, coMs: 8000 },
  /** Unik dłuższy i chroniony przez cały ruch. */
  mgla: { metry: 13 },
  krytyk: { szansa: 0.15, mnoznik: 2 },
};
export const metalowy = (p?: Przedmiot) => !!p?.wymaganaKrzepa;

export const jestPancerzem = (p: Przedmiot) => ['zbroja', 'helm', 'buty'].includes(p.miejsce);
export const pancerze = () => PRZEDMIOTY.filter(jestPancerzem).sort((a, b) =>
  (a.baza ?? a.id).localeCompare(b.baza ?? b.id) || (a.jakosc ?? 0) - (b.jakosc ?? 0));
export const kluczPancerza = (id: string) => `pancerz_${id}`;
const domyslne = new Map(pancerze().map(p => [p.id, p.moc]));
export function ustawPancerze(values: Record<string, number>) {
  for (const p of pancerze()) {
    const n = values[kluczPancerza(p.id)];
    p.moc = Number.isInteger(n) && n >= 0 && n <= 10000 ? n : domyslne.get(p.id)!;
  }
}
/** Work in the caller's units, before its fractional-heart accumulator.
 * Magia i trucizna omijają pancerz. Eliksir działa na oba rodzaje ran. */
export function poPancerzu(obrazenia: number, pancerz: number, fizyczne = true, ochrona = 0) {
  return Math.max(0, obrazenia) * (1 - ochrona) * (fizyczne ? 30 / (30 + Math.max(0, pancerz)) : 1);
}

/** One armour drop at most; admin loot tables replace this fallback. */
export function losujPancerz(los: () => number, jakosc: (los: () => number) => number): string | null {
  if (los() >= .12) return null;
  const rodziny = ['skorzana_zbroja', 'skorzany_helm', 'skorzane_buty'];
  const id = rodziny[Math.min(2, Math.floor(Math.max(0, los()) * 3))];
  const q = jakosc(los);
  return q === 1 ? id : `${id}_jakosc${q}`;
}
