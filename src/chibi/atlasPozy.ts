// Poses that come ready from the frame atlas (scripts/chibi-atlas.mjs, owner 20 Dec 2026: „rozwiąż raz na zawsze
// problem niezaładowanych zasobów”). Node-safe: the generator and the game build the same pose objects here, so a
// frame's key (Pracownia.klucz = group|H|JSON|angle|phase) is identical in both and the atlas frame replaces the
// worker's one pixel for pixel. Change a pose here and the atlas simply stops matching (the worker draws it again).
import { STROJ_CHIBI } from '../content/wygladPostaci';

/** All angles of a chibi turn (CHIBI.katy). */
export const KATY = 64;
/** Townsfolk look in 8 directions (LudzieChibi), creatures in 16 (StworyChibi). */
export const KIERUNKI_LUDZI = 8;
export const KIERUNKI_STWOROW = 16;
export const FAZY4 = [0, 0.25, 0.5, 0.75];

export const zChodem = (o: Record<string, unknown>) => Object.assign({}, o, { chod: 1 });
export const zOddechem = (o: Record<string, unknown>) => Object.assign({}, o, { oddechMenu: true });
/** A creature's idle hop (StworyChibi HOP[1]). */
export const zPodskokiem = (o: Record<string, unknown>) => Object.assign({}, o, { unos: 0, sy: 1.03 });

export type PozaAtlasu = { o: Record<string, unknown>; fazy: number[] };
/** A townsperson: standing, breathing (4 phases), walking (4 phases). */
export const pozyLudzi = (o: Record<string, unknown>): PozaAtlasu[] => [
  { o, fazy: [0] }, { o: zChodem(o), fazy: FAZY4 }, { o: zOddechem(o), fazy: FAZY4 },
];
/** A creature: standing, the idle hop, walking (4 phases). */
export const pozyStwora = (o: Record<string, unknown>): PozaAtlasu[] => [
  { o, fazy: [0] }, { o: zPodskokiem(o), fazy: [0] }, { o: zChodem(o), fazy: FAZY4 },
];

/** A creature's render height (StworyChibi.H) from its outfit's height and its kind's size. */
export const wysokoscStwora = (wys: number, scale: number, okaz = 1) =>
  Math.min(64, Math.round(20 * wys * Math.pow(scale || 1, 0.85) * okaz));

/**
 * Stand-in walkers for the hero and party members (group 'Z', townsfolk size): a plain recruit of each gender, shown
 * only while the character's own walking frames are not computed yet – never a standing frame in motion.
 */
export const ZASTEPCZY: Record<'k' | 'm', Record<string, unknown>> = {
  m: { styl: 'A', rekrut: true, kolory: { skora: '#e0ac85', wlosy: '#5e3e2a', mundur: STROJ_CHIBI.koszula, spodnie: STROJ_CHIBI.spodnie, szal: '#c64430' }, fryz: 'krotkie', bron: 'galaz', podwiniete: 1 },
  k: { styl: 'A', rekrut: true, plec: 'k', kolory: { skora: '#e0ac85', wlosy: '#5e3e2a', mundur: STROJ_CHIBI.koszula, spodnie: STROJ_CHIBI.spodnie, szal: '#c64430' }, fryz: 'kucyk', bron: 'galaz', podwiniete: 1 },
};
export const H_ZASTEPCZY = 24;
