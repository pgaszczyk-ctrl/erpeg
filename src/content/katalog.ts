import { PRZEDMIOTY, type Miejsce } from './przedmioty';
import { TEST } from '../version';

export const SRODOWISKO_KATALOGU = TEST ? 'test' : 'prod';
export interface PrzedmiotKatalogu {
  id: string;
  wzor: string;
  nazwa: string;
  opis: string;
  moc: number;
  cena: number;
  obraz?: string;
  miniatura?: string;
}
export interface ProfilSkarbca {
  id: string;
  nazwa: string;
  jakosci: number[];
  lup: { id: string; szansa: number }[];
}
export interface RegulaSkarbca {
  profil: string;
  rodzaj: 'zwykly' | 'ukryty';
  od: number;
  do: number;
}
export const EFEKTY_ZESTAWU = {
  pancerz: 'Pancerz (pkt)',
  zycie: 'Maksymalne życie (połówki serca)',
  celnosc: 'Celność (p.p.)',
  bieg: 'Szybkość chodzenia (%)',
} as const;
export type EfektZestawu = keyof typeof EFEKTY_ZESTAWU;
export interface ZestawKatalogu {
  id: string;
  nazwa: string;
  czesci: string[];
  bonusy: { od: number | 'komplet'; efekt: EfektZestawu; wartosc: number }[];
}
export interface Katalog {
  przedmioty: PrzedmiotKatalogu[];
  profile: ProfilSkarbca[];
  reguly: RegulaSkarbca[];
  zestawy: ZestawKatalogu[];
}
export interface WersjaKatalogu { rewizja: number; katalog: Katalog }

export const pustyKatalog = (): Katalog => ({ przedmioty: [], profile: [], reguly: [], zestawy: [] });
const wbudowane = new Map(PRZEDMIOTY.map(p => [p.id, p]));
let katalog = pustyKatalog();
let obrazy = new Map<string, PrzedmiotKatalogu>();
let czesciZestawow = new Set<string>();

export const wzoryKatalogu = () => [...wbudowane.values()].filter(p => !p.fabularny && !p.pojazd);
export const obrazKatalogu = (id: string) => obrazy.get(id);
export const czescZestawu = (id: string) => czesciZestawow.has(id);

const idOk = (id: unknown) => typeof id === 'string' && /^[a-z0-9_]{1,32}$/.test(id);
const labelOk = (n: unknown) => typeof n === 'string' && n.trim().length > 0 && n.length <= 80;
const zakres = (n: unknown, min: number, max: number) => typeof n === 'number' && Number.isFinite(n) && n >= min && n <= max;
const png = (u: unknown, max: number) => typeof u === 'string' && u.length <= max && /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(u);
const kinds = ['zwykly', 'ukryty'];

export function sprawdzKatalog(k: Katalog) {
  if (!k || !Array.isArray(k.przedmioty) || !Array.isArray(k.profile) || !Array.isArray(k.reguly) || !Array.isArray(k.zestawy))
    throw new Error('Nieprawidłowa struktura katalogu.');
  const ids = new Map([...wbudowane].map(([id, p]) => [id, p.miejsce]));
  for (const p of k.przedmioty) {
    const base = wbudowane.get(p?.wzor);
    if (!p || !idOk(p.id) || !p.id.startsWith('nowy_') || ids.has(p.id) || !base || base.fabularny || base.pojazd || !labelOk(p.nazwa)
      || typeof p.opis !== 'string' || p.opis.length > 700 || !Number.isInteger(p.moc) || !zakres(p.moc, 0, 10000)
      || !Number.isInteger(p.cena) || !zakres(p.cena, 0, 100000000) || Boolean(p.obraz) !== Boolean(p.miniatura)
      || (p.obraz && (!png(p.obraz, 180000) || !png(p.miniatura, 10000))))
      throw new Error(`Sprawdź ID, wzór, statystyki i grafikę przedmiotu: ${p?.id ?? 'brak ID'}.`);
    ids.set(p.id, base.miejsce);
  }
  const profiles = new Set<string>();
  for (const p of k.profile) {
    if (!p || !idOk(p.id) || profiles.has(p.id) || !labelOk(p.nazwa) || !Array.isArray(p.jakosci) || p.jakosci.length !== 5
      || p.jakosci.some(n => !zakres(n, 0, 100)) || Math.abs(p.jakosci.reduce((a,b) => a+b, 0) - 100) > 1e-8
      || !Array.isArray(p.lup) || p.lup.length > 30 || p.lup.some(w => !w || !ids.has(w.id) || !zakres(w.szansa, 0.0001, 100)))
      throw new Error(`Sprawdź profil skarbca ${p?.id ?? ''}: suma jakości 100%, poprawne przedmioty i szanse.`);
    profiles.add(p.id);
  }
  for (const [i, r] of k.reguly.entries()) {
    if (!r || !profiles.has(r.profil) || !kinds.includes(r.rodzaj) || !Number.isInteger(r.od) || !Number.isInteger(r.do)
      || !zakres(r.od, 1, 1000) || !zakres(r.do, r.od, 1000)
      || k.reguly.slice(0, i).some(other => r.rodzaj === other.rodzaj && r.od <= other.do && r.do >= other.od))
      throw new Error('Sprawdź przypisania skarbca. Przedziały pięter tego samego rodzaju nie mogą się nakładać.');
  }
  const sets = new Set<string>(), assigned = new Set<string>();
  for (const s of k.zestawy) {
    if (!s || !idOk(s.id) || sets.has(s.id) || !labelOk(s.nazwa) || !Array.isArray(s.czesci) || s.czesci.length < 2 || !Array.isArray(s.bonusy) || !s.bonusy.length)
      throw new Error(`Zestaw ${s?.id ?? ''} wymaga nazwy, co najmniej dwóch części i bonusu.`);
    sets.add(s.id);
    const slots = new Set<Miejsce>();
    for (const id of s.czesci) {
      const slot = ids.get(id);
      if (!slot || slots.has(slot) || assigned.has(id)) throw new Error(`Zestaw ${s.nazwa}: część ${id} jest nieznana, zajmuje ten sam slot lub należy już do zestawu.`);
      slots.add(slot);
      assigned.add(id);
    }
    const used = new Set<string>();
    for (const b of s.bonusy) {
      const n = b?.od === 'komplet' ? slots.size : b?.od;
      const key = `${n}:${b?.efekt}`;
      if (!b || !Number.isInteger(n) || !zakres(n, 2, slots.size) || !Object.hasOwn(EFEKTY_ZESTAWU, b.efekt)
        || !zakres(b.wartosc, 0.01, 100) || used.has(key)) throw new Error(`Zestaw ${s.nazwa}: sprawdź próg, efekt i wartość bonusu.`);
      used.add(key);
    }
  }
}

export function ustawKatalog(next: Katalog) {
  sprawdzKatalog(next);
  for (const p of katalog.przedmioty) {
    const index = PRZEDMIOTY.findIndex(i => i.id === p.id);
    if (index >= 0) PRZEDMIOTY.splice(index, 1);
  }
  obrazy = new Map(next.przedmioty.map(p => [p.id, p]));
  PRZEDMIOTY.push(...next.przedmioty.map(p => {
    const base = wbudowane.get(p.wzor)!;
    return { ...base, id: p.id, nazwa: p.nazwa, opis: p.opis, moc: p.moc, cena: p.cena,
      baza: undefined, jakosc: undefined, obrazenia: undefined, cenaDiamenty: undefined };
  }));
  czesciZestawow = new Set(next.zestawy.flatMap(s => s.czesci));
  katalog = next;
}

export const profilSkrzyni = (poziom: number, ukryty: boolean) => {
  const rule = katalog.reguly.find(r => r.rodzaj === (ukryty ? 'ukryty' : 'zwykly') && poziom >= r.od && poziom <= r.do);
  return katalog.profile.find(p => p.id === rule?.profil);
};

export function bonusZestawu(efekt: EfektZestawu, slots: Readonly<Partial<Record<Miejsce, string | null>>>) {
  if (!czesciZestawow.size) return 0;
  let sum = 0;
  const equipped = new Set(Object.values(slots));
  for (const s of katalog.zestawy) {
    const count = s.czesci.filter(id => equipped.has(id)).length;
    for (const b of s.bonusy) if (b.efekt === efekt && count >= (b.od === 'komplet' ? s.czesci.length : b.od)) sum += b.wartosc;
  }
  return sum;
}
