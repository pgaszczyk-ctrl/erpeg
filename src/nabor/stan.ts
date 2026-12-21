// State of „Nabór do straży” (the start tutorial v2), kept in the saved Story object next to the old first duty.
// Pure functions only (Node tests load this file: scripts/tests/nabor-stan.mjs).

export const NABOR_ID = 'nabor.straz.v2';

export const ETAPY = [
  'oferta', 'dostawa', 'trener', 'kukla', 'sparing', 'dwojka', 'dokument', 'decyzja', 'b_krzepa', 'c_krypta', 'c_luk',
  'luk_sprzet', 'luk_kukla', 'luk_tarcza', 'luk_cwicz', 'luk_obrona', 'luk_dokument', 'koniec',
] as const;
export type EtapNaboru = typeof ETAPY[number];
export type MiejsceNaboru = 'nabor' | 'posterunek' | 'plac' | 'krypta';

export interface PunktNaboru {
  lat: number;
  lon: number;
  nazwa: string;
  /** A stand-in (no fitting place was found within reach). */
  zastepczy: boolean;
  /** The guard post's place id (a real police station / office), when it is one. */
  placeId?: string;
}

export interface NaborState {
  wersja: 2;
  /** oferta = not decided yet; odmowa = said no (may still start); aktywny; ukonczony; rezygnacja (D, resume at the post). */
  status: 'oferta' | 'odmowa' | 'aktywny' | 'ukonczony' | 'rezygnacja';
  etap: EtapNaboru;
  mapa: string;
  miasto: string;
  miejsca: Partial<Record<MiejsceNaboru, PunktNaboru>>;
  /** Counters: dummy (sword), dummy (bow), shield, tries in the bow defence. */
  kuklaMiecz: number;
  kuklaLuk: number;
  tarcza: number;
  tarczaExtra: number;
  podejscia: number;
  /** Server-clock ms of the talk that started the paperwork. */
  dokumentOd?: number;
  /** Bow level when the shield round was passed. */
  lukBaza?: number;
  /** Server-clock ms until which the bow defence is closed. */
  blokadaDo?: number;
  wznowOd?: number;
  depozyt?: string[];
  /** One-time rewards already given (ids). */
  nagrody: string[];
  /** Items that didn't fit into the backpack: picked up later from a guard/trainer/clerk. */
  oczekujace: string[];
  /** Lent kit actually handed over (returned on D, unlocked on completion). */
  pozyczone: string[];
  /** Papers carried: zgloszenie (application), dokument (sword path), luk_marcina_notka. */
  papiery: string[];
  /** Branches of the post decision already done (B can be chosen once). */
  galezie: ('A' | 'B' | 'C')[];
  /** Which bow the bow path uses (A: the basic one, C: Marcin's). */
  luk?: string;
  /** Started at a police door by an older character (no recruitment point). */
  zPosterunku?: boolean;
}

export function nowyNabor(): NaborState {
  return {
    wersja: 2, status: 'oferta', etap: 'oferta', mapa: '', miasto: '', miejsca: {}, kuklaMiecz: 0, kuklaLuk: 0, tarcza: 0, tarczaExtra: 0,
    podejscia: 0, nagrody: [], oczekujace: [], pozyczone: [], papiery: [], galezie: [],
  };
}

/** Fills in what an older save (or a hand edit) lacks, never losing what is there. */
export function napraw(s: Partial<NaborState> | undefined): NaborState | undefined {
  if (!s || typeof s !== 'object') return undefined;
  const n = nowyNabor();
  const out = { ...n, ...s } as NaborState;
  for (const k of ['nagrody', 'oczekujace', 'pozyczone', 'papiery', 'galezie'] as const) if (!Array.isArray(out[k])) (out as unknown as Record<string, unknown[]>)[k] = [];
  if (!ETAPY.includes(out.etap)) out.etap = n.etap;
  out.miejsca = out.miejsca && typeof out.miejsca === 'object' ? out.miejsca : {};
  return out;
}

/** May the recruitment start for this character? Old first duty completed = never (design: no automatic reset). */
export function mozeZaczac(nabor: NaborState | undefined, staryProlog: { status?: string } | undefined, staraMisja: string | undefined) {
  if (nabor && nabor.status !== 'oferta' && nabor.status !== 'odmowa') return false;
  if (staryProlog?.status === 'completed' || staraMisja === 'done') return false;
  return true;
}

export function przejdz(s: NaborState, z: EtapNaboru, na: EtapNaboru): boolean {
  if (s.status !== 'aktywny' || s.etap !== z) return false;
  s.etap = na;
  if (na === 'koniec') s.status = 'ukonczony';
  return true;
}

export function razem(s: NaborState, id: string, daj: () => void): boolean {
  if (s.nagrody.includes(id)) return false;
  daj();
  s.nagrody.push(id);
  return true;
}

/** The second strictly future :00 or :30 (UTC-based ms): 09:20 → 10:00, 09:31 → 10:30, 09:30 → 10:30. */
export function drugiSlot(ms: number): number {
  const pol = 30 * 60_000;
  const pierwszy = Math.floor(ms / pol) * pol + pol;
  return pierwszy + pol;
}

/** Is the paperwork ready? 60 s with krzepa ≥ 2, or 300 s. */
export function dokumentGotowy(odMs: number | undefined, terazMs: number, krzepa: number, o: { dokumentS: number; dokumentKrzepa: number; dokumentMaksS: number }) {
  if (odMs === undefined) return false;
  const s = (terazMs - odMs) / 1000;
  return s >= o.dokumentMaksS || (s >= o.dokumentS && krzepa >= o.dokumentKrzepa);
}

/** Hits needed in the shield/practice step: bow up by one level, or extra hits when the level is already maxed. */
export function lukCwiczenieZaliczone(baza: number | undefined, teraz: number, maks: number, extra: number, extraIle: number) {
  if (baza === undefined) return false;
  if (baza >= maks) return extra >= extraIle;
  return teraz >= baza + 1;
}

/** On everywhere since 1.106 (owner, 6 Dec 2026: „wszystkie na test i prod”); `?nabor=0|1` overrides it. */
export function naborWlaczony(): boolean {
  try {
    const q = new URLSearchParams(location.search).get('nabor');
    if (q === '0') return false;
    if (q === '1') return true;
  } catch { /* Node / no page */ }
  return true;
}

// Old saves have no deadline and can resume immediately. Only the clerk can
// resume a paused application. mozeZaczac deliberately rejects a fresh start.
export function przerwijNabor(s: NaborState, teraz: number) {
  if (s.status !== 'aktywny' || s.etap !== 'decyzja') return false;
  s.status = 'rezygnacja';
  s.wznowOd = teraz + 60_000;
  s.depozyt = [...s.pozyczone];
  s.oczekujace = s.oczekujace.filter(id => !s.pozyczone.includes(id));
  s.pozyczone = [];
  return true;
}
export function doWznowienia(s: NaborState, teraz: number) {
  return Math.max(0, Math.ceil(((s.wznowOd ?? 0) - teraz) / 1000));
}
export function wznowNabor(s: NaborState, teraz: number, wydaj: (id:string)=>void) {
  if (s.status !== 'rezygnacja' || doWznowienia(s, teraz)) return false;
  s.status = 'aktywny';
  s.etap = 'decyzja';
  if (!s.papiery.includes('dokument')) s.papiery.push('dokument');
  for (const id of s.depozyt ?? ['miecz_rekruta','tarcza_drewniana']) wydaj(id);
  delete s.depozyt;
  delete s.wznowOd;
  return true;
}
