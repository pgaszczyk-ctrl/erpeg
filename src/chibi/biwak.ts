// Timeline in tenths of a second. Only the worker's copy of the outfit is changed.
export const SEN = 47;
export const KONIEC = 60;
export const postep = (t: number, a: number, b: number) => {
  const x = Math.max(0, Math.min(1, (t-a)/(b-a)));
  return x*x*(3-2*x);
};

export function pozaBiwaku(t: number, helm: boolean) {
  const kuc = postep(t,0,7);
  const ogien = postep(t,4,10) - postep(t,13,16);
  const reka = helm ? postep(t,15,19) - postep(t,22,27) : 0;
  const zdejmij = helm ? postep(t,19,24) : 0;
  const rozwin = postep(t,25,30) - postep(t,34,38);
  const bok = postep(t,35,45);
  return {
    przysiad: kuc*(1-.65*bok),
    sy: 1-.16*kuc*(1-bok),
    pochyl: .13*kuc*(1-bok)+.34*ogien+.2*rozwin,
    przechyl: -.24*ogien + .3*rozwin + 1.48*bok,
    unos: 5.3*bok,
    glowaSkret: .68*ogien-.54*rozwin,
    ogien, reka, zdejmij, rozwin, bok,
    spi: t >= SEN,
  };
}
