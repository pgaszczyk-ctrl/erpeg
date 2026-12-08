// „Nabór do straży” – the start tutorial v2 (design docs/EXP-LORE_samouczek.md, commit 585580a; owner 6 Dec 2026).
// Numbers in one place; texts live next to the logic (src/scenes/NaborStrazy.ts) in both languages.

export const NABOR = {
  /** The recruitment point: this far along a walkable way from the start (m). */
  naborM: 100,
  /** Guard post search: first ring, then the limit (m along a walkable way from the recruitment point). */
  posterunekOdM: 500,
  posterunekDoM: 1500,
  /** Training square: this far along a walkable way from the guard post (m). */
  placOdM: 200,
  placDoM: 400,
  /** The square needs this much free ground round its middle (m). */
  placPromienM: 11,
  /** Radius of the trampled ground and the rope fence round it (m) – wider than the free room, so the fight has space. */
  placOgrodzenieM: 18,
  /** The dummy stands on grass/earth at least this far from a street's edge (owner, 6 Dec 2026). */
  kuklaOdUlicyM: 15,
  /** Leaving the square this far from its middle ends a sparring round without counting it (m). */
  placWyjscieM: 34,
  /** Hits on the dummy with a sword / with the bow, hits on the moving trainer's shield. */
  kuklaMiecz: 10,
  kuklaLuk: 5,
  tarczaLuk: 5,
  /** Extra shield hits when the bow skill can't grow any more (max level). */
  tarczaZaPoziom: 5,
  /** Trainer's sparring: it ends (passed) once he has lost this share of his life. */
  trenerKoniec: 1 / 3,
  /** Partners hit like ordinary enemies (owner, 7 Dec 2026): a normal enemy blow × this. */
  trenerCios: 1,
  rekrutCios: 1,
  /** Every fighting round on the square stops when the hero's life falls to this share (owner, 7 Dec 2026). */
  przerwaPrzyZyciu: 0.5,
  /** The pair (Tadeusz, Julka): each leaves at this share of their life. */
  dwojkaOdpada: 0.5,
  /** Partners' life in the hero's own blows (so the length doesn't depend on the weapon). */
  trenerCiosow: 18,
  rekrutCiosow: 6,
  /** The document after the sword path: 60 s and krzepa ≥ 2, or 300 s anyway. */
  dokumentS: 60,
  dokumentKrzepa: 2,
  dokumentMaksS: 300,
  /** Branch C: healing potions handed over with the cellar task (owner, 7 Dec 2026). */
  miksturyKrypta: 4,
  /** Branch B: the trainer wants this krzepa. */
  bKrzepa: 3,
  /** Bow defence: four recruits at this share of the reference imp's speed; two hits each; five tries in a row. */
  obronaPredkosc: 0.5,
  obronaTrafien: 2,
  obronaPodejsc: 5,
  /** After the last failed defence try the trainer is ready again after this many minutes (owner, 8 Dec 2026: 5, not an hour). */
  obronaPrzerwaMin: 5,
  /** …but never so fast that the hero can't shoot them all in time (seconds of reserve per needed shot). */
  obronaZapas: 1.6,
  /** Arrows given with the bow (A) and Łuk Strażnika Marcina (C). */
  strzaly: 99,
  /** Salwa of Marcin's bow: five arrows at these angles (degrees) from the aim. */
  salwaMarcina: [-24, -12, 0, 12, 24],
};
