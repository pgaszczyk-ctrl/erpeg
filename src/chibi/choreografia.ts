export type SytuacjaCiosu = 'stoi' | 'przod' | 'bok' | 'tyl';
type KlatkaMiecza = readonly [kat: number, wysokosc: number, wysuniecie: number, pochylenie: number, krok: number, obrot?: number];
type Profil = {
  strona: -1 | 1;
  klatki: readonly [KlatkaMiecza, KlatkaMiecza, KlatkaMiecza, KlatkaMiecza, KlatkaMiecza];
  slad: readonly [number, number];
};

// Preparation, contact, follow-through, weight transfer and guard. Angles are local to the torso.
const MIECZ = {
  ciecie:     { strona:  1, slad: [0, 0.59], klatki: [[1.32, .20, 1, -.06, -.15], [.74, .11, 1.08, .15, .65, .21], [-.84, -.14, 1.18, .24, .93, -.28], [-1.28, -.26, .88, .10, .37, -.32], [-.44, .36, .65, 0, 0]] },
  powrot:     { strona: -1, slad: [0, 0.57], klatki: [[-1.22, -.16, .95, .04, -.2], [-.69, -.08, 1.10, .11, .59, -.22], [.93, .26, 1.14, .18, .77, .25], [1.32, .19, .91, .05, .28, .31], [.42, .39, .65, 0, 0]] },
  ukos:       { strona:  1, slad: [0, 0.61], klatki: [[.82, 1.10, .74, -.12, -.3], [.36, .63, 1, .07, .5], [-.50, -.58, 1, .20, .58], [-.83, -.74, .83, .11, .26], [.24, .33, .65, 0, 0]] },
  odDolu:     { strona: -1, slad: [0, 0.61], klatki: [[-.75, -.83, .76, .23, -.28], [-.33, -.43, 1, .18, .4], [.47, .77, 1, -.14, .55], [.82, .95, .79, -.09, .25], [.35, .39, .65, 0, 0]] },
  pchniecie:  { strona:  1, slad: [0, 0.42], klatki: [[.13, .08, .49, -.09, -.12], [.03, .04, 1, .24, .8], [.02, .04, 1.3, .25, .92], [.11, .02, .75, .10, .42], [.28, .34, .65, 0, 0]] },
  polobrot:   { strona: -1, slad: [0, 0.62], klatki: [[-.94, .08, .92, .13, -.28, -.74], [-.38, .06, 1, .14, .40, -.50], [.55, .08, 1, .13, .53, .58], [.78, .26, .79, .04, .32, 1.10], [.30, .32, .65, 0, 0, .20]] },
  wykrok:     { strona:  1, slad: [0, 0.62], klatki: [[1.06, .37, .82, -.06, -.35], [.84, .19, 1.03, .24, .95], [-.91, -.13, 1, .25, 1.10], [-1.32, -.2, .86, .16, .61], [.15, .34, .65, .05, 0]] },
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
// Sample all six distinct poses inside their time windows, including the shorter contact.
export const PROBKI_MIECZA = [0, .15, .32, .51, .72, .9] as const;
export function pozaMiecza(wariant: WariantMiecza, postep: number) {
  const { klatki, slad } = MIECZ[wariant];
  // Snap through contact, then let the weight settle. Keep the spin on its full clock.
  const faza = PROGI.findIndex(t => postep < t * (wariant === 'wirMiecza' || t >= .64 ? 1 : .72));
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

// Sample the continuous path between body poses, independently of worker latency.
// One-handed contact is immediate, so its leading arc is already visible at t=0.
export type Ciecie = WariantMiecza | 'wymach' | 'ukosOburacz' | 'wir';
export function torCiecia(ruch: Ciecie, u: number) {
  const duzy = ruch === 'wymach' || ruch === 'ukosOburacz' || ruch === 'wir';
  const wir = ruch === 'wir' || ruch === 'wirMiecza';
  const ruchy = duzy ? CIEZKIE[ruch === 'ukosOburacz' ? 'ukos' : 'wymach'] : MIECZ[ruch].klatki;
  const n = duzy ? 4 : ruch === 'pchniecie' ? 2 : 3;
  const i = Math.min(n - 1, Math.floor(u * n));
  const x = ruchy[i], y = ruchy[i+1];
  const mix = (j: number) => (x[j] ?? 0) * (1 - (u*n-i)) + (y[j] ?? 0) * (u*n-i);
  return {
    a: wir ? .78 : mix(0), h: wir ? .09 : mix(1), wysuniecie: wir ? .85 : mix(2),
    pochyl: wir ? .13 : mix(3), obrot: wir ? u * Math.PI * 2 : mix(5),
    wypad: duzy || wir ? 0 : Math.max(-.55, Math.min(.55, mix(4) * .52)),
  };
}

export function postepCiecia(ruch: Ciecie, p: number) {
  if (ruch === 'wir' || ruch === 'wirMiecza') return Math.min(1, p / .9);
  if (ruch === 'wymach' || ruch === 'ukosOburacz') return Math.min(1, p * 1.5);
  if (ruch === 'pchniecie') return Math.min(1, .5 + p / .44);
  return Math.min(1, (1 + p / .22) / 3);
}

// Discrete poses let the worker reuse the same silhouette across all 64 directions.
export const RZUTY = ['petla', 'niskiRzut', 'obrotLiny'] as const;
export type RzutLiny = typeof RZUTY[number] | 'lina';
export type RuchOburacz = 'wymach' | 'ukos' | 'ziemia' | 'wir' | RzutLiny;
export function ruchLiny(ruch: RuchOburacz): ruch is RzutLiny {
  return ruch === 'lina' || RZUTY.some(r => r === ruch);
}

// The first 40% of a normal cast winds up. The rapid chain skips it.
export function pozaLiny(ruch: RzutLiny, p: number) {
  const szybki = ruch === 'lina', niski = ruch === 'niskiRzut', wir = ruch === 'obrotLiny';
  const i = Math.max(0, Math.min(15, Math.round(p * 15)));
  const zamach = !szybki && i < 6;
  const u = Math.min(1, i / 6);
  const napiecie = zamach ? Math.sin(Math.PI * u) : 0;
  const sila = szybki ? (i < 2 || i > 12 ? 0 : i < 5 || i > 10 ? .58 : 1)
    : zamach ? 0 : i < 8 ? .72 : i <= 10 ? 1 : Math.max(0, (14 - i) / 4);
  const przysiad = niski ? Math.min(1, i / 4, (15 - i) / 6) : .22 * sila;
  const obrot = wir ? u * 2 * Math.PI : -.83 * napiecie;
  return {
    poza: { typ: 'lina', a: .15 + .85 * sila - .43 * napiecie,
      wys: (niski ? -.55 : wir ? 1 : 3.2) * napiecie + .45 * sila, bok: napiecie },
    obrot, tnie: false, przysiad, pochyl: .19 * sila - .12 * napiecie + .11 * przysiad,
    wykrok: .95 * sila - .46 * napiecie + .39 * przysiad,
    przechyl: (niski ? .16 : -.1) * napiecie, glowaSkret: (wir ? -.47 : .48) * napiecie,
  };
}

// Screen-space offset relative to the projected hand. The cord opens out, then recoils before release.
export function petlaLiny(ruch: RzutLiny, u: number) {
  const r = (ruch === 'niskiRzut' ? 8 : 15) * Math.sin(Math.PI * Math.max(0, Math.min(1, u)));
  const a = u * Math.PI * (ruch === 'petla' ? 3 : 2);
  return { x: Math.cos(a) * r, y: (Math.sin(a) * .54 - (ruch === 'petla' ? .74 : .12)) * r };
}

const CIEZKIE: Record<'wymach' | 'ukos' | 'ziemia', KlatkaMiecza[]> = {
  wymach: [[1.38, .32, .25, -.07, -.25, .48], [.88, .18, .6, 0, .14, .25],
    [.08, .04, 1, .12, .85], [-.91, -.08, .7, .14, .78, -.21], [-1.25, -.06, .3, .06, .36, -.38], [.48, .54, .12, 0, 0]],
  ukos: [[-1.23, -.22, .18, .08, -.22, -.38], [-.72, -.09, .65, .1, .32, -.21],
    [-.03, .25, 1, .08, .93], [.67, .64, .82, -.02, .85, .2], [1.01, .93, .38, -.09, .52, .29], [.67, .8, .15, -.03, .16, .08]],
  ziemia: [[.94, 1.24, .55, -.17, -.35], [.32, .91, 1, -.06, .16],
    [0, .19, 1.1, .19, 1], [0, .19, 1.1, .19, 1], [.1, .42, .7, .12, .7], [.38, .62, .35, .02, .12]],
};

export function pozaOburacz(ruch: RuchOburacz, p: number) {
  if (ruchLiny(ruch)) return pozaLiny(ruch, p);
  if (ruch === 'wir') {
    const obrot = Math.min(1, p / .9) * Math.PI * 2;
    return { poza: { typ: 'ostrze', a: .82, h: .09, wysuniecie: .65, roll: 0 }, pochyl: .08, wykrok: .35, obrot, tnie: p < .92 };
  }
  const i = Math.min(5, Math.floor(p * 6));
  const [a, h, wysuniecie, pochyl, wykrok, obrot = 0] = CIEZKIE[ruch][i];
  // Roll is measured from the horizontal tangent towards the elevation tangent.
  const roll = ruch === 'ziemia' ? -Math.PI / 2 : ruch === 'ukos' ? .53 : Math.PI + .12;
  const kontakt = ruch === 'ziemia' && (i === 2 || i === 3);
  return { poza: { typ: 'ostrze', a, h, wysuniecie, roll, kontakt }, pochyl, wykrok, obrot,
    tnie: ruch === 'ziemia' ? i <= 2 : i < 5 };
}

export type WariantLuku = 'szybki' | 'w_miejscu' | 'bieg' | 'bok' | 'odwrot' | 'specjalny';

export function wybierzStrzal(sytuacja: SytuacjaCiosu, celowany: boolean, specjalny: boolean): WariantLuku {
  if (specjalny) return 'specjalny';
  if (sytuacja === 'tyl') return 'odwrot';
  if (sytuacja === 'bok') return 'bok';
  if (sytuacja === 'przod') return 'bieg';
  return celowany ? 'w_miejscu' : 'szybki';
}
