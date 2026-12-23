import { random } from '../../architecture/geometry';
import type { RodzajWroga } from '../../content/fabula';
import { PROFILE_BESTII } from '../../content/bestiariusz';
import { GRUPKA_SLABA } from '../../content/gangi';
import { WPLYW_NA_POTWORY, type Pogoda } from '../../content/pogoda';
import { TRUDNOSCI, DOMYSLNA_TRUDNOSC, type Trudnosc } from '../../content/trudnosc';
import type { Zywiol } from '../../content/zywioly';
import { bazaHpFali, oporWarty, RANGI, RODZINY, ROLE, type GatunekGrupy, type Ranga, type Rola } from './dane';

export type { GatunekGrupy, Ranga, Rola } from './dane';

export interface DaneGrupy {
  /** Klucz spotkania B03, łącznie z sesją i mapą. */
  ziarno: string | number;
  gatunek: GatunekGrupy;
  fala: Ranga;
  /** Fala II poza drużyną: ilu wychodzi (domyślnie tylu, ile w składzie; tyle samo ma serwer drużyny). */
  ile?: number;
  /** Po odwrocie o jeden niższa od fali. */
  ranga?: Ranga;
  /** Na I podaj pełną listę z mapy w kolejności punktów, w tym lidera scenki. */
  poczatek?: readonly { kind: RodzajWroga; elita?: boolean }[];
}

export interface CzlonekGrupy {
  /** Identyfikator w obrębie spotkania. Nie zmienia się po odwrocie. */
  id: string;
  kind: RodzajWroga;
  rola: Rola;
  stopien: 'zwykly' | 'lider' | 'elita' | 'czempion';
  ranga: Ranga;
  /** ID profilu B05. Brak = podstawowe odporności danego rodzaju. */
  profilOdpornosci?: Zywiol;
  /** B06 sprawdza dostępność na mapie. Na I używa pierwotnego punktu. */
  wejscie?: { dxM: number; dyM: number };
  /** Od rozpoczęcia walki, nie od wyświetlenia zapowiedzi fali. */
  pierwszyAtakPoMs: number;
  poscigM: number;
}

export interface PlanGrupy {
  fala: Ranga;
  ranga: Ranga;
  gatunek: GatunekGrupy;
  kontra: Zywiol;
  /** Od środka w stronę nadejścia, w układzie świata. */
  kierunekRad: number;
  czlonkowie: CzlonekGrupy[];
}

export function czyGatunekGrupy(kind: RodzajWroga): kind is GatunekGrupy {
  return Object.hasOwn(RODZINY, kind);
}

function pierwszaGrupa(dane: DaneGrupy, los: number) {
  if (dane.poczatek) {
    if (!dane.poczatek.length || dane.poczatek.filter(p => p.elita).length > 1)
      throw new RangeError('Oczekiwano niepustej grupy z najwyżej jednym liderem');
    return dane.poczatek;
  }
  // Wariant do prób bez mapy. Prawdziwa scenka i ulica mają już swoje punkty.
  const [min, max] = GRUPKA_SLABA.czlonkow;
  const ile = min + Math.floor(los * (max - min + 1));
  return Array.from({ length: ile }, () => ({ kind: dane.gatunek, elita: false }));
}

/** Plan jest funkcją miejsca i numeru fali. Ranga nie losuje innego składu
 * ani kierunku. Po obniżce zachowaj wyłącznie ocalałe ID i procent HP z B03. */
export function planGrupy(dane: DaneGrupy): PlanGrupy {
  const { fala, ranga = fala, gatunek } = dane;
  if (!Number.isInteger(fala) || fala < 1 || fala > 5 || !Number.isInteger(ranga)
      || ranga < 1 || ranga > fala || fala - ranga > 1 || !czyGatunekGrupy(gatunek))
    throw new RangeError('Nieznana grupa lub niedozwolona para fala–ranga');

  const klucz = JSON.stringify([dane.ziarno, gatunek, fala]);
  const los = (cecha: string) => random(klucz, cecha);
  const { lider, kontra, opory, sklad } = RODZINY[gatunek];
  const kierunekRad = los('kierunek') * 2 * Math.PI;
  const plan: PlanGrupy = { fala, ranga, gatunek, kontra, kierunekRad, czlonkowie: [] };
  if (fala === 1) {
    plan.czlonkowie = pierwszaGrupa(dane, los('liczba')).map(({ kind, elita }, i) => ({
      id: '1/' + i, ranga, kind, rola: 'bazowa', stopien: elita ? 'lider' : 'zwykly',
      pierwszyAtakPoMs: 0, poscigM: ROLE.bazowa.poscigM,
    }));
    return plan;
  }

  const stale = sklad[fala];
  const miejsca = fala === 2 && dane.ile ? Array.from({ length: dane.ile }, (_, i) => stale[i % stale.length]) : stale;
  const szanse = RANGI[ranga];
  const warta = gatunek === 'glut' && ranga >= 3;
  const maOpor = warta || los('opor') < szanse.opor;
  const typ = los('typ');
  const indeks = Math.floor(typ * opory.length);
  const dodatkowy = maOpor && los('drugi') < szanse.drugiOpor;
  const strona = los('strona') < 0.5 ? -1 : 1;
  const role = miejsca.map((m, i) => typeof m === 'string' ? m : m[los('wariant' + i) < 0.5 ? 0 : 1]);
  // Skrzydłowi na skrajach. Kolejność ID i ataków pozostaje niezależna od ustawienia.
  const skrzydlo = (r: Rola) => r === 'flanka' || r === 'nozownik';
  const odchylenia = role.map((_, i) => 2 * i / (role.length - 1) - 1)
    .sort((a, b) => Math.abs(a) - Math.abs(b));
  plan.czlonkowie = role.map((rola, i) => {
    const { wejscieM, poscigM } = ROLE[rola];
    // Otwarty wachlarz po jednej stronie miejsca. Osłona bliżej środka,
    // strzelcy w drugim szeregu, wolne przejście po przeciwnej stronie.
    const odchylenie = skrzydlo(rola) ? odchylenia.pop()! : odchylenia.shift()!;
    const kat = kierunekRad + strona * odchylenie;
    const profil = warta ? oporWarty(fala, ranga, i, dodatkowy, typ)
      : i === 0 && maOpor ? opory[indeks]
      : i === 1 && dodatkowy ? opory[(indeks + 1) % opory.length] : undefined;
    return {
      id: fala + '/' + i, ranga, kind: i === 0 && fala === 5 ? lider : gatunek, rola, poscigM,
      stopien: i === 0 && ranga === 5 ? 'czempion' : i === 0 && ranga === 4 ? 'elita' : 'zwykly',
      ...(profil && { profilOdpornosci: profil }),
      wejscie: { dxM: wejscieM * Math.cos(kat), dyM: wejscieM * Math.sin(kat) },
      pierwszyAtakPoMs: i * 350,
    };
  });
  return plan;
}

export interface WarunkiGrupy {
  trudnosc: Pick<Trudnosc, 'hpWrogow' | 'obrazenia' | 'tempo' | 'wiek'>;
  pogoda: Pogoda;
  /** Gwiazdki miejsca z mapy. Ranga nigdy ich nie zastępuje. */
  gwiazdki: number;
}

export function silaTerenu(gwiazdki: number) {
  return gwiazdki === 3 ? 2.5 : gwiazdki === 2 ? 1.5 : 1;
}

/** B06/I2 – liczyć z surowego ENEMY_KINDS[kind].hp, nigdy z HP po spawnEnemy.
 * Wyniki hp i power zastępują wartości przed inicjalizacją StworAI (kopacze
 * zachowują własne skalowanie). wilkHost nadal stosuje trudnosc.obrazenia. */
export function parametryCzlonka(c: CzlonekGrupy, bazoweHp: number, warunki: WarunkiGrupy) {
  const { trudnosc, pogoda } = warunki;
  const r = RANGI[c.ranga], rola = ROLE[c.ranga === 1 ? 'bazowa' : c.rola];
  const gwiazdki = trudnosc.wiek === 6 ? 0 : warunki.gwiazdki;
  const teren = silaTerenu(gwiazdki);
  const sila = WPLYW_NA_POTWORY[c.kind]?.[pogoda]?.sila ?? 1;
  const zycie = (bazaHpFali(c.kind, c.ranga) ?? bazoweHp) * rola.hp * (trudnosc.hpWrogow * teren);
  const hp = sila === 1 ? zycie : Math.max(1, Math.round(zycie * sila));
  const power = r.cios * rola.cios * teren * sila;
  // Tylko do rejestru zdrowia B03 i pomiarów. StworAI sam stosuje te
  // współczynniki na aktorze. Nie nakładać ich powtórnie przy tworzeniu.
  const profil = PROFILE_BESTII[c.kind];
  const kopacz = profil?.rodzaj === 'wynurzenie' ? profil : undefined;
  const oslabienie = gwiazdki <= 1 ? kopacz?.slabszyNaPoziomie1 ?? 1 : 1;
  return {
    hp, power,
    maxHp: hp * oslabienie * (kopacz?.zyciePoSkalowaniu ?? 1),
    cios: power * trudnosc.obrazenia * oslabienie,
    // Na I zachowaj oryginalny profil StworAI. Na II–V tempo względem Przygody.
    tempo: c.ranga === 1 ? 1 : r.tempo * rola.tempo * trudnosc.tempo / TRUDNOSCI[DOMYSLNA_TRUDNOSC].tempo,
    odpoczynek: r.odpoczynek,
  };
}
