// The local hero's last attack, shown to party members as a short animation.
// Only a counter, a kind and an angle leave the device (no damage, no target).
export type RodzajAtaku = 'cios' | 'mocny' | 'luk' | 'czar';
export const RODZAJE_ATAKU: readonly RodzajAtaku[] = ['cios', 'mocny', 'luk', 'czar'];
/** An attack is sent with the hero's pose this long after it starts. */
export const ATAK_WIDOCZNY_MS = 1500;
let numer = 0, rodzaj: RodzajAtaku = 'cios', kat = 0, kiedy = -Infinity;

/** kat: the hero's facing (atan2(facing.x, facing.y)) in map coordinates. */
export function zapiszAtak(r: RodzajAtaku, k: number, teraz = performance.now()) {
  numer = numer % 999999 + 1;
  rodzaj = r; kat = k; kiedy = teraz;
}

export function ostatniAtak(teraz = performance.now()) {
  return teraz - kiedy < ATAK_WIDOCZNY_MS ? { numer, rodzaj, kat } : undefined;
}
