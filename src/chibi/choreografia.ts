export type SytuacjaCiosu = 'stoi' | 'przod' | 'bok' | 'tyl';
type KlatkaMiecza = readonly [kat: number, wysokosc: number, wysuniecie: number, pochylenie: number, krok: number, obrot?: number];
type Profil = {
  strona: -1 | 1;
  klatki: readonly [KlatkaMiecza, KlatkaMiecza, KlatkaMiecza, KlatkaMiecza, KlatkaMiecza];
  slad: readonly [number, number];
};

// Preparation, contact, follow-through, weight transfer and guard. Angles are local to the torso.
const MIECZ = {
  ciecie:     { strona:  1, slad: [0, 0.59], klatki: [[1.32, .20, 1, -.06, -.15], [.64, .02, 1, .10, .45], [-.72, -.12, 1, .14, .55], [-1.22, -.26, .88, .04, .2], [-.44, .36, .65, 0, 0]] },
  powrot:     { strona: -1, slad: [0, 0.57], klatki: [[-1.22, -.16, .95, .04, -.2], [-.56, .02, 1, .08, .35], [.82, .18, 1, .13, .45], [1.32, .12, .91, .04, .14], [.42, .39, .65, 0, 0]] },
  ukos:       { strona:  1, slad: [0, 0.61], klatki: [[.82, 1.10, .74, -.12, -.3], [.36, .63, 1, .07, .5], [-.50, -.58, 1, .20, .58], [-.83, -.74, .83, .11, .26], [.24, .33, .65, 0, 0]] },
  odDolu:     { strona: -1, slad: [0, 0.61], klatki: [[-.75, -.83, .76, .23, -.28], [-.33, -.43, 1, .18, .4], [.47, .77, 1, -.14, .55], [.82, .95, .79, -.09, .25], [.35, .39, .65, 0, 0]] },
  pchniecie:  { strona:  1, slad: [0, 0.42], klatki: [[.13, .08, .49, -.09, -.12], [.03, .04, 1, .24, .8], [.02, .04, 1.3, .25, .92], [.11, .02, .75, .10, .42], [.28, .34, .65, 0, 0]] },
  polobrot:   { strona: -1, slad: [0, 0.62], klatki: [[-.94, .08, .92, .13, -.28, -.74], [-.38, .06, 1, .14, .40, -.50], [.55, .08, 1, .13, .53, .58], [.78, .26, .79, .04, .32, 1.10], [.30, .32, .65, 0, 0, .20]] },
  wykrok:     { strona:  1, slad: [0, 0.62], klatki: [[1.06, .37, .82, -.06, -.35], [.52, .19, 1.03, .24, .95], [-.69, -.13, 1, .25, 1.10], [-.96, -.2, .86, .16, .61], [.15, .34, .65, .05, 0]] },
  odchylenie: { strona: -1, slad: [0, 0.55], klatki: [[-.87, .31, .75, -.20, -.80], [-.48, .22, 1, -.23, -.70], [.66, .22, 1, -.22, -.48], [1.01, .37, .86, -.15, -.4], [.24, .41, .65, -.04, 0]] },
  znadGlowy:  { strona:  1, slad: [0, 0.52], klatki: [[.28, 1.46, .73, -.20, -.33], [.13, 1.10, .96, .08, .58], [.00, -.42, 1.13, .30, .84], [.07, -.76, .92, .26, .52], [.20, .30, .70, .07, .17]] },
  wirMiecza:  { strona:  1, slad: [0, 0.83], klatki: [[1.06, .14, 1, .15, -.18], [.72, .12, 1, .18, .43], [.75, .04, 1, .18, -.35], [.83, .05, 1, .12, .33], [.50, .30, .69, .04, 0]] },
} satisfies Record<string, Profil>;

export type WariantMiecza = keyof typeof MIECZ;
const PODSTAWOWE: Record<SytuacjaCiosu, readonly WariantMiecza[]> = {
  stoi: ['ciecie', 'powrot', 'ukos', 'pchniecie', 'odDolu', 'polobrot'],
  przod: ['wykrok', 'ciecie', 'powrot', 'pchniecie', 'ukos', 'odDolu', 'polobrot'],
  bok: ['powrot', 'polobrot', 'ciecie', 'odDolu', 'ukos'],
  tyl: ['odchylenie', 'powrot', 'ukos', 'ciecie', 'odDolu'],
};

export function sytuacjaCiosu(kat: number, krok?: { x: number; y: number }): SytuacjaCiosu {
  if (!krok) return 'stoi';
  const d = Math.hypot(krok.x, krok.y);
  if (d < 0.06) return 'stoi';
  const dot = (Math.cos(kat) * krok.x + Math.sin(kat) * krok.y) / d;
  return dot < -0.55 ? 'tyl' : dot > 0.62 ? 'przod' : 'bok';
}

export function wybierzCiecie(sytuacja: SytuacjaCiosu, ostatnie: readonly WariantMiecza[], moznaPchnac: boolean) {
  const zgodne = PODSTAWOWE[sytuacja].filter(v => moznaPchnac || v !== 'pchniecie');
  if (!ostatnie.length) return zgodne[0];
  const mozliwe = zgodne.filter(v => !ostatnie.slice(0, 2).includes(v));
  const strona = MIECZ[ostatnie[0]].strona;
  const wiek = (v: WariantMiecza) => ostatnie.includes(v) ? ostatnie.indexOf(v) : ostatnie.length;
  mozliwe.sort((a, b) => wiek(b) - wiek(a) || Number(MIECZ[a].strona === strona) - Number(MIECZ[b].strona === strona));
  return mozliwe[0] ?? zgodne[0];
}

// Existing gameplay resolves a melee blow immediately. These frames begin at contact and show the follow-through.
const PROGI = [.14, .3, .48, .64, .82, 1];
const ULAMEK = [0, .16, .32, .50, .68, .84, 1];
export function pozaMiecza(wariant: WariantMiecza, postep: number) {
  const { klatki, slad } = MIECZ[wariant];
  const faza = PROGI.findIndex(t => postep < t);
  const i = faza < 0 ? 6 : faza;
  const z = postep < 0 ? klatki[0] : i < 2 ? klatki[1] : i < 4 ? klatki[2] : klatki[Math.min(4, i - 1)];
  const p = i === 1 ? klatki[2] : i === 3 ? klatki[3] : z;
  const pol = i === 1 || i === 3 ? .5 : 0;
  const [a, h, zasieg, pochyl, krok, obrot] = z;
  const miks = (x: number, y: number) => x + (y - x) * pol;
  return {
    poza: { typ: 'ostrze', a: miks(a, p[0]), h: miks(h, p[1]), wysuniecie: miks(zasieg, p[2]) },
    pochyl: miks(pochyl, p[3]),
    wykrok: miks(krok, p[4]),
    wyp: Math.max(-.55, Math.min(.55, krok * .52)),
    obrot: wariant === 'wirMiecza' ? ULAMEK[i] * Math.PI * 2 : miks(obrot ?? 0, p[5] ?? 0),
    tnie: postep >= slad[0] && postep < slad[1],
  };
}

export type WariantLuku = 'szybki' | 'w_miejscu' | 'bieg' | 'bok' | 'odwrot' | 'specjalny';

export function wybierzStrzal(sytuacja: SytuacjaCiosu, celowany: boolean, specjalny: boolean): WariantLuku {
  if (specjalny) return 'specjalny';
  if (sytuacja === 'tyl') return 'odwrot';
  if (sytuacja === 'bok') return 'bok';
  if (sytuacja === 'przod') return 'bieg';
  return celowany ? 'w_miejscu' : 'szybki';
}
