import { audio } from '../../sfx';
import { rng } from '../../rng';
import type { GatunekGrupy } from '../grupy/dane';

const HZ = 22050;
const probki = new Map<GatunekGrupy, Float32Array<ArrayBuffer>>();

/** Jeden krótki samplowany sygnał na rodzinę. Wspólny bufor bez pobierania plików. */
export function motyw(g: GatunekGrupy) {
  const poprzedni = probki.get(g);
  if (poprzedni) return poprzedni;
  const los = rng(918);
  const a = new Float32Array(Math.ceil(HZ * (g === 'wilk' ? 1.65 : 1.05)));
  function ton(start: number, czas: number, od: number, doHz: number, sila: number, atak: number, zanik: number, szum = 0) {
    let faza = 0, drganie = 0;
    for (let i = 0, j = Math.round(start * HZ); i < czas * HZ && j < a.length; i++, j++) {
      const t = i / HZ;
      const hz = od + (doHz - od) * t / czas;
      faza += 2 * Math.PI * hz / HZ;
      drganie += (los() * 2 - 1 - drganie) * 0.26;
      const obwiednia = Math.min(1, t / atak, (czas - t) / 0.04) * Math.exp(-zanik * t);
      a[j] += sila * obwiednia * (Math.sin(faza) + szum * drganie);
    }
  }
  switch (g) {
    case 'glut':
      // Dwa garnki różnej średnicy i krótszy trzeci stuk obręczy.
      for (const [t, f] of [[0, 675], [0.19, 920], [0.43, 675]]) {
        ton(t, .55, f, f, .16, .002, 9, .35);
        ton(t, .4, f * 1.61, f * 1.61, .095, .002, 13);
        ton(t, .2, f * 2.43, f * 2.43, .07, .002, 20);
      }
      break;
    case 'bandyta':
      for (const t of [0, .23, .42]) ton(t, .18, 123, 51, .27, .006, 24, 1.7);
      ton(.51, .2, 1020, 1570, .13, .045, 2, .08);
      ton(.68, .3, 1570, 1300, .11, .03, 3, .06);
      break;
    case 'kopacz':
      for (const t of [0, .14, .52]) {
        ton(t, .42, 102, 39, .3, .012, 10, .45);
        ton(t, .18, 193, 72, .12, .005, 22, 1.4);
      }
      break;
    case 'wilk':
      // Wycie z krótkim podjazdem i równolegle opadającą drugą harmoniczną.
      for (const h of [1, 2]) {
        ton(0, .36, 285 * h, 510 * h, .19 / h, .18, .4);
        ton(.315, 1.3, 510 * h, 331 * h, .16 / h, .052, 1.2, .05);
        ton(.41, 1.19, 509 * h, 335 * h, .045 / h, .11, 1.3);
      }
      break;
    case 'szczur':
      for (const t of [0, .18, .43, .58]) ton(t, .12, 2100, 1260, .09, .018, 11, .4);
  }
  probki.set(g, a);
  return a;
}

export function zagraj(gatunek: GatunekGrupy) {
  const a = audio();
  if (!a || a.state !== 'running') return;
  const dane = motyw(gatunek);
  const src = a.createBufferSource(), gain = a.createGain();
  src.buffer = a.createBuffer(1, dane.length, HZ);
  src.buffer.copyToChannel(dane, 0);
  src.connect(gain).connect(a.destination);
  src.onended = () => { src.disconnect(); gain.disconnect(); };
  src.start();
  return () => {
    gain.gain.setTargetAtTime(0, a.currentTime, .006);
    src.stop(a.currentTime + .03);
  };
}
