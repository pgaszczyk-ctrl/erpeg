// Jak wróg walczy w drużynie (docs/sql/party_wrogowie.sql). Serwer wybiera atak, moment i kierunek, a gra każdego gracza pokazuje go
// kodem gry solo (objects/StworAI.ts) i sama sprawdza, czy trafił w jego bohatera. Dlatego obie strony biorą te same liczby:
// `profilDruzyny` = profil, którym atak rysuje i liczy gra; `planSerwera` = to samo ułożone dla serwera (wiersze combat_mind).
import { profilStwora, type ProfilStwora } from '../content/lowiska';
import { profilFali, type TaktykaFali } from '../balans/koordynacja/index';
import { ROLE, type Rola } from '../balans/grupy/dane';

/** `rola` pusta albo 'bazowa' = pierwsza grupa (zwykły stwór); od II fali rola zmienia ataki tak jak solo. */
export function profilDruzyny(kind: string, damage: number, rola?: string): { profil: ProfilStwora; oslab: number } {
  const baza = profilStwora(kind, damage);
  // Serwer nie zna gwiazdek okolicy: kopacze biją jak na pierwszym poziomie.
  const oslab = baza.rodzaj === 'wynurzenie' ? baza.slabszyNaPoziomie1 ?? 1 : 1;
  if (!rola || rola === 'bazowa' || !(rola in ROLE)) return { profil: baza, oslab };
  const czlonek = { kind, rola, poscigM: ROLE[rola as Rola].poscigM };
  return { profil: profilFali(baza, { tempo: 1, odpoczynek: 1, udzial: { czlonek } } as unknown as TaktykaFali), oslab };
}

/** Jeden atak dla serwera. Odległości w metrach między środkami, czasy w ms. */
export interface RuchSerwera {
  a: string;
  /** Miejsce w limicie atakujących: w = wręcz, d = z daleka; bez = nie zajmuje. */
  t?: 'w' | 'd';
  /** Zasięg decyzji. */
  lo?: number; hi: number;
  /** Zapowiedź, odnowienie. */
  wind: number; cool?: number;
  /** Tylko po czystej linii; kierunek śledzi cel przez pierwszą część zapowiedzi. */
  line?: true; track?: true;
  /** Szansa, gdy warunki są spełnione. */
  p?: number;
  /** Bieg: długość, czas, pół szerokości trafienia. */
  len?: number; ms?: number; w?: number;
  /** Rana (połówki serca) i zasięg zwykłego trafienia: tylko dla starszej gry i dla leczenia. */
  dmg?: number; reach?: number;
  /** Tyle ms po ciosie wróg jest odsłonięty (×1,5) i odpoczywa; `miss` = tylko po chybionej szarży. */
  open?: number; miss?: number;
  /** Pancerz: ile trwa. Wezwanie: kto, ilu i ile razy. */
  shell?: number; kind?: string; n?: number; uses?: number;
  /** Tylko z boku (zasadzka) albo z tej odległości. */
  flank?: number;
}
export interface PlanSerwera {
  sight: number; lose: number; speed: number; rest: number; want: number; wait?: number;
  /** Odległość, z której szarżuje, gdy szarża jest gotowa. */
  charge?: number; flank?: number; swarm?: true; boss?: true;
  moves: RuchSerwera[];
  /** Pod ziemią: prędkość, najdłużej ms, czy skręca za celem, wyjście. */
  dive?: { speed: number; ms: number; home?: true; up: RuchSerwera };
  mimic?: { near: number; up: RuchSerwera };
  rage?: { at: number; speed: number; rest: number };
  split?: { at: number[]; kind: string };
}

export function planSerwera(P: ProfilStwora, oslab: number): PlanSerwera {
  const S = P.sztuczki ?? {}, moves: RuchSerwera[] = [];
  const rana = (x: number) => +(x * oslab).toFixed(3);
  if (S.wezwanie) moves.push({ a: 'wezwanie', hi: S.wezwanie.odM, wind: S.wezwanie.zapowiedzMs, cool: S.wezwanie.coMs, kind: S.wezwanie.rodzaj, n: S.wezwanie.ile, uses: S.wezwanie.maks });
  if (S.siec) moves.push({ a: 'siec', t: 'd', lo: S.siec.odM, hi: S.siec.zasiegM, wind: S.siec.zapowiedzMs, cool: S.siec.coMs, line: true, track: true });
  if (S.pancerz) moves.push({ a: 'pancerz', hi: S.pancerz.odM, wind: S.pancerz.zapowiedzMs, cool: S.pancerz.coMs, shell: S.pancerz.trwaMs });
  if (S.zaslona) moves.push({ a: 'zaslona', t: S.zaslona.naSobie ? 'w' : 'd', lo: S.zaslona.odM, hi: S.zaslona.zasiegM, wind: S.zaslona.zapowiedzMs, cool: S.zaslona.coMs, track: true, ...(S.zaslona.naSobie ? {} : { line: true as const }) });
  const klin = (a: string, k: { zasiegM: number; zapowiedzMs: number; obrazenie: number }, o: Partial<RuchSerwera> = {}): RuchSerwera =>
    ({ a, t: 'w', hi: k.zasiegM, wind: k.zapowiedzMs, track: true, dmg: rana(k.obrazenie), reach: k.zasiegM, ...o });
  const bieg = (a: string, k: { zapowiedzMs: number; obrazenie: number; predkosc: number }, len: number, w: number, o: Partial<RuchSerwera>): RuchSerwera =>
    ({ a, t: 'w', hi: 0, wind: k.zapowiedzMs, track: true, len: +len.toFixed(2), ms: Math.round(len / k.predkosc * 1000), w, dmg: rana(k.obrazenie), ...o });
  const plan: PlanSerwera = { sight: P.wzrokM, lose: P.gubiM, speed: P.predkosc, rest: P.odpoczynekMs, want: 0, moves };
  if (P.roj) plan.swarm = true;
  switch (P.rodzaj) {
    case 'taran':
      moves.push(klin('zamach', P.zamach, { open: P.odslonietyMs }));
      plan.want = P.zamach.zasiegM * 0.75;
      break;
    case 'szarza':
      moves.push(klin('ugryz', P.ugryz), bieg('szarza', P.szarza, P.szarza.dlugoscM, P.szarza.szerM, { lo: P.szarza.odM, hi: P.szarza.zasiegM, cool: P.szarza.coMs, line: true, miss: P.odslonietyMs }));
      plan.want = P.ugryz.zasiegM * 0.8;
      plan.charge = P.szarza.odM + 4;
      break;
    case 'wynurzenie': {
      const k = P.kopanie;
      moves.push(klin('klin', P.klin), { a: 'kopanie', t: 'w', lo: k.odM, hi: 999, wind: k.zakopMs, cool: k.coMs, track: true });
      plan.want = P.klin.zasiegM * 0.8;
      plan.dive = { speed: k.predkoscPod, ms: k.maksPodMs, ...(k.naprowadzany ? { home: true as const } : {}),
        up: { a: 'wynurz', t: 'w', hi: 0, wind: k.grudkiMs, dmg: rana(k.obrazenie), reach: k.promienM } };
      break;
    }
    case 'zasadzka':
      moves.push(bieg('doskok', P.doskok, P.doskok.predkosc * P.doskok.ms / 1000, P.doskok.trafienieM, { hi: P.doskok.zasiegM, flank: 3 }));
      plan.want = P.doskok.zasiegM * 0.8;
      plan.flank = P.flankaM;
      break;
    case 'dystans':
      moves.push({ a: 'rzut', t: 'd', lo: P.uciekaOdM * 0.6, hi: P.rzut.zasiegM, wind: P.rzut.zapowiedzMs, line: true, track: true, dmg: rana(P.rzut.obrazenie), reach: P.rzut.zasiegM });
      plan.want = (P.trzymaM[0] + P.trzymaM[1]) / 2;
      break;
    case 'boss':
      moves.push(klin('rogi', P.rogi, { p: 0.5 }),
        { a: 'tupniecie', t: 'w', hi: Math.max(P.rogi.zasiegM, P.tupniecie.promienM * 0.8), wind: P.tupniecie.zapowiedzMs, dmg: rana(P.tupniecie.obrazenie), reach: P.tupniecie.promienM },
        bieg('taran', P.taran, P.taran.dlugoscM, P.taran.szerM, { hi: P.taran.zasiegM, cool: P.taran.coMs }));
      plan.want = P.rogi.zasiegM * 0.7;
      plan.boss = true;
      break;
    case 'doskok':
      if (P.klin) moves.push(klin('klin', P.klin));
      if (P.skok) moves.push(bieg('skok', P.skok, P.skok.predkosc * P.skok.ms / 1000, P.doskok.trafienieM, { lo: P.skok.odM, hi: P.skok.zasiegM, cool: P.skok.coMs }));
      moves.push(bieg('doskok', P.doskok, P.doskok.predkosc * P.doskok.ms / 1000, P.doskok.trafienieM, { hi: P.doskok.zasiegM }));
      plan.want = P.doskok.zasiegM * 0.8;
      plan.wait = P.doskok.zasiegM * 1.25;
      break;
  }
  plan.want = +plan.want.toFixed(2);
  if (S.mimikra) plan.mimic = { near: S.mimikra.budziM, up: { a: 'budzenie', t: 'w', hi: 0, wind: S.mimikra.zapowiedzMs, dmg: rana(S.mimikra.obrazenie), reach: S.mimikra.budziM + 1 } };
  if (S.szal) plan.rage = { at: S.szal.progHp, speed: S.szal.predkosc, rest: S.szal.odpoczynek };
  if (S.podzial) plan.split = { at: S.podzial.progi, kind: S.podzial.rodzaj };
  return plan;
}
