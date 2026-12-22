import { dodatkowaPremia, POZIOM_BAZOWY } from './progresja';
// Stamina (sword/bow) and mana (magic) – the owner's test package of 26 Oct 2026 (walka/live.ts), numbers from
// the brief „walka i łowiska” 3A, marked as TEST VALUES to tune. Time units: seconds of active play.

import { WALKA } from './walka';

export const ZASOBY = {
  /** Stamina: base maximum, + per character level above 1 („samo zwiększa ilość” – more on higher levels). */
  stamina: { max: 100, naPoziom: 4, regen: 15, regenNaPoziom: 0.5, dodatkowyLimit: 24, dodatkowaRegen: 2, opoznienieS: 1.5 },
  /** Mana: slower to come back than stamina. */
  mana: { max: 60, naPoziom: 8, regen: 4, regenNaPoziom: 0.35, dodatkowyLimit: 48, dodatkowaRegen: 1.4, opoznienieS: 3 },
  /** Outside every red mist (a safe zone) both come back this many times faster. */
  bezpiecznieRazy: 1.6,
  /** Inside a red mist stamina comes back at this share (still enough to fight; owner: "szybko się odnawia"). */
  wMgleRazy: 0.7,

  /** In a fight (a hostile creature within walkaM metres) both come back this much slower – and hardly at all on the
   *  run (owner, 22 Dec 2026: circling a gang and hacking away must not work). */
  walkaRazy: 0.5,
  walkaBiegRazy: 0.1,
  walkaM: 80,

  /** Costs (paid once when the action starts). */
  koszt: {
    /** An ordinary sword swing – in a fight also one that misses (a swing with nobody around is free). */
    cios: 8,
    /** The strong attack / skill with a sword or bow. */
    mocny: 25,
    /** An ordinary bow shot. */
    strzal: 9,
    /** An ordinary spell; the last one may take what is left, then the mage is out of breath. */
    czar: 6,
    /** The strong spell / magic skill. */
    mocnyCzar: 20,
    /** Running inside a red mist, per second (D2-like: you can't run and fight forever). */
    biegNaS: 3,
  },
  /** The tube warns (and the hero pants) under this share: the next few attacks end in ZADYSZKA. */
  wyczerpanyPonizej: 0.25,
  /** Bow: a tired archer hits this much worse (points) and this much weaker (share of damage). */
  lukCelnoscMinus: 15,
  lukSilaMin: 0.8,

  /** Life coming back in a safe zone: half-hearts per second, after this long without a blow. */
  zycieNaS: 0.5,
  zyciePoS: 4,
  /** Strong attack / skill cooldown (s), on top of its cost. */
  mocnyCooldownS: 4 / WALKA.tempoGracza,
};

/**
 * Out of breath (owner, 22 Dec 2026): an attack that empties stamina (mana for a mage) makes the hero stop, then walk
 * slowly – no attack, no dodge, enemies can strike. A shield with metal body armour skips the full stop (the knight's
 * advantage). Family difficulty: shorter. `wraca` = share of the tube back at the end.
 */
export const ZADYSZKA = {
  stoiMs: 800, krokMs: 1200, chod: 0.3, wraca: 0.35, wracaMana: 0.4,
  rodzinny: { stoiMs: 400, krokMs: 600 },
};
/** An ordinary blow slows the hero for a moment, so it can't be thrown at a full run. */
export const CIOS_W_BIEGU = { ms: 250, chod: 0.4 };

function limit(z: typeof ZASOBY.stamina, poziom: number) {
  const stopnie = Math.max(0, Math.min(POZIOM_BAZOWY, poziom) - 1);
  return Math.round(z.max + z.naPoziom * stopnie + z.dodatkowyLimit * dodatkowaPremia(poziom));
}

function regeneracja(z: typeof ZASOBY.stamina, poziom: number) {
  return z.regen + z.regenNaPoziom * Math.min(POZIOM_BAZOWY, poziom) + z.dodatkowaRegen * dodatkowaPremia(poziom);
}

export const maxStaminy = (poziom: number) => limit(ZASOBY.stamina, poziom);
export const maxMany = (poziom: number) => limit(ZASOBY.mana, poziom);

/** The hero's stamina and mana now (saved as `zasoby` {s, m}; a save without them starts full, once). */
export const zasoby = {
  s: 100,
  m: 60,
  /** Active-play second of the last spend (regeneration waits ZASOBY.*.opoznienieS after it). */
  sAt: -99,
  mAt: -99,
  czas: 0,
  /** Active-play second of the last blow the hero took (life waits ZASOBY.zyciePoS after it). */
  ranyAt: -99,
  mocnyAt: -99,
};

/** Takes `n` stamina if there is that much; false = not enough (nothing taken). */
export function wydajStamine(n: number, poziom: number, wymagaj = true) {
  if (wymagaj && zasoby.s < n) return false;
  zasoby.s = Math.max(0, Math.min(maxStaminy(poziom), zasoby.s - n));
  zasoby.sAt = zasoby.czas;
  return true;
}

export function wydajMane(n: number, poziom: number, wymagaj = true) {
  if (wymagaj && zasoby.m < n) return false;
  zasoby.m = Math.max(0, Math.min(maxMany(poziom), zasoby.m - n));
  zasoby.mAt = zasoby.czas;
  return true;
}

/** One step of active play (dt s): both come back, faster in a safe zone. */
export function regenerujZasoby(dt: number, poziom: number, bezpiecznie: boolean, walka = false, biegnie = false) {
  zasoby.czas += dt;
  const bitwa = walka ? biegnie ? ZASOBY.walkaBiegRazy : ZASOBY.walkaRazy : 0;
  const k = bitwa || (bezpiecznie ? ZASOBY.bezpiecznieRazy : ZASOBY.wMgleRazy);
  if (zasoby.czas - zasoby.sAt >= ZASOBY.stamina.opoznienieS)
    zasoby.s = Math.min(maxStaminy(poziom), zasoby.s + regeneracja(ZASOBY.stamina, poziom) * k * dt);
  if (zasoby.czas - zasoby.mAt >= ZASOBY.mana.opoznienieS)
    zasoby.m = Math.min(maxMany(poziom), zasoby.m + regeneracja(ZASOBY.mana, poziom) * (bitwa || (bezpiecznie ? ZASOBY.bezpiecznieRazy : 1)) * dt);
}

/** Share of stamina 0..1. */
export const udzialStaminy = (poziom: number) => zasoby.s / maxStaminy(poziom);
export const wyczerpany = (poziom: number) => udzialStaminy(poziom) < ZASOBY.wyczerpanyPonizej;

/** From the save (or full when there is nothing yet). */
export function wczytajZasoby(z: { s?: number; m?: number } | undefined, poziom: number) {
  zasoby.s = Number.isFinite(z?.s) ? Math.min(maxStaminy(poziom), Math.max(0, z!.s!)) : maxStaminy(poziom);
  zasoby.m = Number.isFinite(z?.m) ? Math.min(maxMany(poziom), Math.max(0, z!.m!)) : maxMany(poziom);
  zasoby.sAt = zasoby.mAt = zasoby.ranyAt = zasoby.mocnyAt = -99;
  zasoby.czas = 0;
}

export const zapiszZasoby = () => ({ s: Math.round(zasoby.s), m: Math.round(zasoby.m) });

// For browser tests (scripts/tests/browser-live.mjs).
(globalThis as Record<string, unknown>).__zasoby = zasoby;

/** Read before paying the cost. Inspecting a weapon must never spend stamina or mana. */
export function silaStrzalu(skill: 'luk' | 'magia', poziom: number) {
  if (skill === 'magia') return 1;
  return ZASOBY.lukSilaMin + (1 - ZASOBY.lukSilaMin) * udzialStaminy(poziom);
}
