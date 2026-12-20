// Outfits of townsfolk and fixed characters (moved out of LudzieChibi.ts, 20 Dec 2026, so the frame atlas
// generator in Node – scripts/chibi-atlas.mjs – builds exactly the same outfit objects as the game).
import { SKORY_51, WLOSY_51 } from '../content/wygladPostaci';
import { GLADIATOR } from './strojeStworow';

/** Height of an adult townsperson in world px (CHIBI.wysokosc). */
export const WYSOKOSC_LUDZI = 24;

export type Stroj = { o: Record<string, unknown>; H: number };
export type Plec = 'k' | 'm';
export type Wiek = 'dziecko' | 'dorosly' | 'starszy';

const C = (o: Record<string, unknown>) => Object.assign({ styl: 'A' }, o);
const SKORA = SKORY_51.map((s) => s.hex.toLowerCase());
const WLOSY = WLOSY_51.map((s) => s.hex.toLowerCase());
const SIWE = ['#d8d4cc', '#b8b4ac', '#e8e4dc'];
/** Muted steampunk clothes: rust, olive, navy, plum, mustard, slate, linen, teal. */
const GORA = ['#8a4a36', '#56663a', '#3a4a6e', '#6e3a52', '#9a7638', '#5a5e66', '#d2bd96', '#2f6464'];
const DOL = ['#3a3030', '#4a3a2a', '#2a3040', '#5a4a3a', '#3a4434'];
const FRYZ: Record<Plec, string[]> = { k: ['dlugie', 'kok', 'warkocz', 'bob', 'kucyk', 'warkocze', 'koczki', 'afro'], m: ['krotkie', 'jez', 'krotkie', 'afro', 'dlugie'] };
const H_DOROSLY = WYSOKOSC_LUDZI, H_STARSZY = WYSOKOSC_LUDZI - 1, H_DZIECKO = Math.round(WYSOKOSC_LUDZI * 0.76);
/** Outfits per gender and age: enough variety on a street, few enough to cache. */
export const WARIANTOW = 5;

const pick = <T,>(a: T[], n: number) => a[((n % a.length) + a.length) % a.length];

/** One of the shared townsfolk outfits (deterministic by variant number). */
export function mieszkaniec(plec: Plec, wiek: Wiek, v: number): Stroj {
  const n = v * 7 + (plec === 'k' ? 3 : 0) + (wiek === 'starszy' ? 11 : wiek === 'dziecko' ? 5 : 0);
  const skora = pick(SKORA, n * 3 + 1), wlosy = wiek === 'starszy' ? pick(SIWE, n) : pick(WLOSY, n * 5 + 2);
  const o: Record<string, unknown> = { kolory: { skora, wlosy, mundur: pick(GORA, n * 3), spodnie: pick(DOL, n), czapka: pick(['#2a2226', '#4a3a30', '#303868'], n), szal: pick(GORA, n + 3) },
    fryz: pick(FRYZ[plec], n + (wiek === 'starszy' ? 1 : 0)), podwiniete: wiek !== 'starszy' && n % 3 === 0 ? 1 : undefined };
  if (plec === 'k') { o.plec = 'k'; if (wiek !== 'dziecko' || n % 2) o.dol = 1; if (wiek === 'starszy') { o.fryz = 'kok'; o.szal = n % 2 ? 1 : undefined; } }
  if (wiek === 'starszy' && plec === 'm') o.eq = { helm: { typ: 'helm', ksztalt: n % 2 ? 'cylinder' : 'kaszkiet', kolor: pick(['#2a2226', '#4a3a30', '#3a3a44'], n) } };
  if (wiek === 'dorosly' && plec === 'm' && n % 4 === 1) o.eq = { helm: { typ: 'helm', ksztalt: 'kapelusz', kolor: pick(['#4a3a30', '#2a2226', '#5a4a2a'], n) } };
  if (wiek === 'dorosly' && n % 5 === 2) o.szal = 1;
  for (const k of Object.keys(o)) if (o[k] === undefined) delete o[k];
  return { o: C({ rolaNPC: 'cywil', ...o }), H: wiek === 'dziecko' ? H_DZIECKO : wiek === 'starszy' ? H_STARSZY : H_DOROSLY };
}

/** The fixed characters' own clothes. */
export const STALI: Record<string, Stroj> = {
  mag: { o: C({ kolory: { skora: '#e8b48e', wlosy: '#e8e4dc', mundur: '#4a2f6e', spodnie: '#2f2440' }, dol: 1, plaszcz: 1, fryz: 'dlugie', bron: 'kostur', eq: { helm: { typ: 'helm', ksztalt: 'spiczasta', kolor: '#4a2f6e', zdobienie: '#d0a548' } } }), H: H_STARSZY },
  margo: { o: C({ plec: 'k', kolory: { skora: '#f1c7a5', wlosy: '#2a2226', mundur: '#2a2830', spodnie: '#2a2830' }, dol: 1, kaptur: 'kaptur', kolDod: { kaptur: '#f2ece0' } }), H: H_DOROSLY },
  marek: { o: C({ kolory: { skora: '#e8b48e', wlosy: '#d8d4cc', mundur: '#5a4a3a', spodnie: '#3a3030' }, fryz: 'krotkie', eq: { helm: { typ: 'helm', ksztalt: 'kaszkiet', kolor: '#4a4a52' } } }), H: H_STARSZY },
  iwonka: { o: C({ plec: 'k', kolory: { skora: '#f1c7a5', wlosy: '#d8d4cc', mundur: '#8a4a5a', spodnie: '#3a3030', szal: '#d2bd96' }, dol: 1, fryz: 'kok', szal: 1 }), H: H_STARSZY },
  grazynka: { o: C({ plec: 'k', kolory: { skora: '#e0ac85', wlosy: '#b8b4ac', mundur: '#56663a', spodnie: '#3a3030', szal: '#9a3a2a' }, dol: 1, fryz: 'kok', szal: 1 }), H: H_STARSZY },
  luigi: { o: C({ kolory: { skora: '#c68b62', wlosy: '#1f1a1a', mundur: '#b83a2a', spodnie: '#2a3040' }, fryz: 'jez', podwiniete: 1, pas: 1 }), H: H_DOROSLY },
  martin: { o: C({ kolory: { skora: '#f1c7a5', wlosy: '#7a3d22', mundur: '#2f6464', spodnie: '#4a3a2a', plaszcz: '#3a4434' }, fryz: 'krotkie', plaszcz: 1 }), H: H_DOROSLY },
  woznica: { o: C({ kolory: { skora: '#e0ac85', wlosy: '#3b2a20', mundur: '#3a4434', spodnie: '#2a2a30', plaszcz: '#2f3a2a', szal: '#8a3a2a' }, plaszcz: 1, dol: 1, szal: 1, eq: { helm: { typ: 'helm', ksztalt: 'cylinder', kolor: '#2a2226' } } }), H: H_DOROSLY },
  gazeciarz: { o: C({ kolory: { skora: '#f1c7a5', wlosy: '#5e3e2a', mundur: '#d2bd96', spodnie: '#4a3a2a', czapka: '#4a3a30' }, helm: 1, helmTyp: 'kaszkiet', podwiniete: 1, pas: 1 }), H: H_DZIECKO },
  sedzia: { o: C({ kolory: { skora: '#e8b48e', wlosy: '#d8d4cc', mundur: '#2a2830', spodnie: '#2a2830' }, dol: 1, plaszcz: 1, kolDod: { plaszcz: '#2a2830' }, eq: { helm: { typ: 'helm', ksztalt: 'cylinder', kolor: '#2a2226' } } }), H: H_STARSZY },
  gladiator: { o: GLADIATOR, H: H_DOROSLY + 2 },
  // Harbour master (ports): navy coat with brass, a captain's cap – no longer the coachman in a blue tint.
  kapitan: { o: C({ kolory: { skora: '#e0ac85', wlosy: '#d8d4cc', mundur: '#24305a', spodnie: '#1f2338', plaszcz: '#24305a', czapka: '#1a2040' }, plaszcz: 1, kolDod: { plaszcz: '#24305a' }, fryz: 'krotkie', helm: 1, helmTyp: 'kaszkiet', pas: 1 }), H: H_STARSZY },
  // The trader in the Ballway hall (HalaScene): apron over a shirt, flat cap.
  straganiarz: { o: C({ rolaNPC: 'handel', kolory: { skora: '#e8b48e', wlosy: '#5e3e2a', mundur: '#8a5a3a', spodnie: '#3a3030', szal: '#d8c8a0', czapka: '#5a6a4a' }, helm: 1, helmTyp: 'kaszkiet', szal: 1, podwiniete: 1, pas: 1 }), H: H_DOROSLY },
  // The black-and-white dog: the wolf's body in a dog's coat.
  pies: { o: C({ stwor: 'wilk', pies: 1 }), H: Math.round(WYSOKOSC_LUDZI * 0.62) },
};

// The pedestrian driver and the cart share the G04 art direction.
for (const [id, st] of Object.entries(STALI)) {
  if (id !== 'woznica' && !st.o.rolaNPC) st.o.rolaNPC = 'cywil';
}
