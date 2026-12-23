// A small, repeatable set of portrait poses. No world actions, projectiles or combat timers.
const okres = 5000, krok = 65, czasCiosu = 15 * krok;

export function kadrKufra(ms: number, uzbrojony: boolean) {
  const cykl = ms % okres;
  const pokaz = uzbrojony && ms >= okres;
  if (pokaz && cykl < czasCiosu) return 6 + Math.floor(cykl / krok);
  const od = pokaz ? czasCiosu : 0;
  return Math.round(2.5 * (1 - Math.cos(4 * Math.PI * (cykl - od) / (okres - od))));
}

export function pozaKufra(stroj: Record<string, unknown>, kadr: number, yaw = -.38) {
  if (kadr === 0) return { o: stroj, faza: 0 };
  if (kadr <= 5) return { o: { ...stroj, mina: kadr === 5 ? 'usmiech' : '', oddech: 1, pochyl: kadr * .006 }, faza: kadr / 10 };

  const ks = (stroj.eq as {bron?:{ksztalt:string}})?.bron?.ksztalt;
  const t = (kadr - 5) / 16;
  const gladko = (v: number) => .5 - .5 * Math.cos(Math.PI * Math.min(1, Math.max(0, v)));
  const przejscie = gladko(t / .3) * gladko((1-t) / .34);
  const cios = gladko((t-.3)/.27);
  const pochyl = przejscie * (-.045 + .15 * cios);
  let poza;
  if (ks === 'luk' || ks === 'kusza' || ks === 'karabin' || ks === 'pistolet') {
    const puszczona = t >= .56;
    poza = { typ: 'luk', uniesienie: przejscie, puszczona,
      a: puszczona ? 0 : gladko(t/.55), odrzut: puszczona ? 1-gladko((t-.56)/.17) : 0 };
  } else if (ks === 'kostur' || ks === 'galaz' || ks === 'rozdzka') {
    poza = { typ: 'cel-czar', a: przejscie * (1 - .5 * cios), przejscie };
  } else if (ks === 'lina') {
    poza = { typ: 'lina', a: cios * przejscie * .66, wys: .8 * przejscie, przejscie };
  } else if (ks) {
    const miecz = ks === 'miecz';
    // A foreshortened cut from the front, a higher parry in profile.
    const dluga = ['wielki_miecz','topor','mlot','buzdygan'].includes(ks);
    const profil = dluga ? Math.abs(Math.sin(yaw)) : 0;
    poza = { typ: 'ostrze', przejscie, a: (miecz ? -1 : 1) * (1.14 - (dluga ? 1.24 : 1.65) * cios),
      h: 1.06 - (.83 - .66 * profil ** 2) * cios, wysuniecie: .16 + .22 * cios,
      roll: miecz ? Math.PI/2 : ks === 'siekiera' ? Math.PI + .78 * przejscie
        : ks === 'topor' ? 2.47 + 1.26 * przejscie : .7 + .65 * cios };
  }
  return { o: { ...stroj, mina: t >= .22 && t < .77 ? 'zlosc' : '', poza, pochyl }, faza: 0 };
}
