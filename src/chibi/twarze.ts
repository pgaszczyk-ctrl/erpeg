// Stable indices in look.wyg.t and look.wyg.z. Retired face 3 falls back to classic.
export const LICZBA_TWARZY = 3;
export const numerTwarzy = (n: unknown) =>
  typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < LICZBA_TWARZY ? n : 0;
export const numerZarostu = (p: unknown, z: unknown): number =>
  p === 'm' && (z === 1 || z === 2) ? z : 0;

export const TWARZE = {
  m: [
    { policzki:1.04, dol:3.98, broda:2.16, skos:.54, luk:1.12, oczy:.36, wysokosc:5, brwi:0, nos:.30 },
    { policzki:1.16, dol:4.16, broda:2.43, skos:.44, luk:1.26, oczy:.40, wysokosc:5, brwi:1, nos:.36 },
    { policzki:.965, dol:4.22, broda:2.07, skos:.48, luk:1.01, oczy:.34, wysokosc:4, brwi:2, nos:.31 },
  ],
  k: [
    { policzki:1.02, dol:3.89, broda:2, skos:.56, luk:1.14, oczy:.37, wysokosc:5, brwi:0, nos:.28, nosY:-.65, nosZ:5.09 },
    { policzki:1.16, dol:4.04, broda:2.27, skos:.44, luk:1.27, oczy:.41, wysokosc:5, brwi:1, nos:.34, nosY:-.47, nosZ:5.01 },
    { policzki:.94, dol:4.08, broda:1.88, skos:.52, luk:1.05, oczy:.34, wysokosc:5, brwi:2, nos:.31, nosY:-.79, nosZ:5.17, grzbiet:true },
  ],
} as const;
