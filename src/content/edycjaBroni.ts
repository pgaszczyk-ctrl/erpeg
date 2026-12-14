import { bronie } from './bron';
import type { Przedmiot } from './przedmioty';
import { UMIEJETNOSCI } from './umiejetnosci';
import { TEST } from '../version';

const bron = bronie();
const defaults = new Map(bron.map(p => [p.id, { ...p }]));
const elements = ['fizyczny', 'ogien', 'mroz', 'piorun', 'swiatlo', 'magia'] as const;
const ammo = ['strzaly', 'belty', 'naboje'] as const;
// Persisted option numbers must stay stable even if the UI reorders attacks.
const attacks = ['mocny', 'zamach', 'tarcza', 'przebicie', 'blask', 'krag', 'mocny_strzal', 'salwa', 'parowy', 'belt', 'lodowa_fala', 'ziemia', 'mocny_czar', 'wachlarz', 'wir', 'seria'] as const;

export const statystykiBroni = {
  moc: { label: 'Moc bazowa', max: 10000 },
  wymaganyPoziom: { label: 'Wymagany poziom postaci', max: 1000 },
  wymaganySkill: { label: 'Wymagana umiejętność', max: 1000 },
  mocWymaga: { label: 'Próg odblokowania mocy', max: 1000 },
  cena: { label: 'Cena bazowa w monetach', max: 100000000 },
  cenaDiamenty: { label: 'Cena w diamentach', max: 1000000 },
} as const;

export const opcjeBroni = {
  zywiol: elements,
  amunicja: ammo,
  specjalny: attacks,
};

export function kluczEdycjiBroni(id: string, field: string) {
  const keys: Record<string, string> = { moc: 'm', wymaganyPoziom: 'p', wymaganySkill: 's', mocWymaga: 'w', cena: 'c', cenaDiamenty: 'd', zywiol: 'z', amunicja: 'a', specjalny: 'u', lancuch: 'l' };
  return `${TEST ? 'tb' : 'eb'}_${keys[field]}_${id}`;
}

const integer = (n: number, min: number, max: number) => Number.isSafeInteger(n) && n >= min && n <= max;
const radices = [1000, 10001, 21, 1001, 1001];

export function kodujLancuch(magia: number, procent: number, skoki: number, mnoznik: number, zasieg: number) {
  const parts = [magia, Math.round(procent * 100), skoki, Math.round(mnoznik * 100), Math.round(zasieg * 100)];
  if (parts.some((n, k) => !integer(n, 1, radices[k] - 1)))
    throw new Error('Sprawdź parametry łańcucha: magia 1–999, szansa 0,01–100%, skoki 1–20, mnożnik i zasięg 0,01–10.');
  return parts.reduce((value, part, index) => value * radices[index] + part, 0);
}

function odkodujLancuch(code: number): Przedmiot['lancuch'] {
  if (!integer(code, 1, radices.reduce((a, b) => a * b, 1) - 1)) return undefined;
  const decoded = radices.reduceRight<number[]>((parts, radix) => {
    const n = code % radix;
    code = Math.floor(code / radix);
    parts.unshift(n);
    return parts;
  }, []);
  const [magia, chance, skoki, factor, reach] = decoded;
  if (decoded.some(n => n === 0)) return undefined;
  return { magia, szansa: chance / 10000, skoki, mnoznik: factor / 100, zasiegW: reach / 100 };
}

function option<T>(code: number, options: readonly T[], fallback: T | undefined) {
  return integer(code, 0, options.length) ? options[code - 1] : fallback;
}

export function ustawEdycjeBroni(values: Record<string, number>, mnoznikCeny = 1) {
  for (const p of bron) {
    const base = defaults.get(p.id)!;
    const value = (field: string) => values[kluczEdycjiBroni(p.id, field)];
    const stat = <K extends keyof typeof statystykiBroni>(field: K) => {
      const n = value(field);
      return integer(n, 0, statystykiBroni[field].max) ? n : base[field];
    };
    p.moc = stat('moc')!;
    p.wymaganyPoziom = stat('wymaganyPoziom');
    p.wymaganySkill = Math.max(1, stat('wymaganySkill') ?? 1);
    p.mocWymaga = stat('mocWymaga');
    p.cena = Math.round(stat('cena')! * mnoznikCeny);
    p.cenaDiamenty = stat('cenaDiamenty');
    p.zywiol = option(value('zywiol'), elements, base.zywiol);
    p.amunicja = option(value('amunicja'), ammo, base.amunicja);
    const attack = option(value('specjalny'), attacks, base.specjalny);
    p.specjalny = attack && UMIEJETNOSCI.some(a => a.id === attack && a.bron === (p.rodzaj ?? 'miecz')) ? attack : undefined;
    const chain = value('lancuch');
    p.lancuch = chain === 0 ? undefined : odkodujLancuch(chain) ?? base.lancuch;
  }
}
