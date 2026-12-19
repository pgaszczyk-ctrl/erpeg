import type { GatunekGrupy } from './grupy';
import type { Plan, Udzial } from './posilki';

type Stos = { co: string; ile: number };
type Premia = { skladnik: Stos; trofeum: Stos };

// Istniejące towary i sprzęt. Zwierzęta pozostawiają tylko surowce.
// U wilków cenną zdobyczą jest cały komplet futer, u kopaczy i szczurów trofeum lidera.
const PREMIE: Record<GatunekGrupy, Premia> = {
  glut:    { skladnik: { co: 'jablko', ile: 5 },       trofeum: { co: 'skorzany_helm_jakosc3', ile: 1 } },
  bandyta: { skladnik: { co: 'drewno', ile: 1 },       trofeum: { co: 'kamien_na_sznurku', ile: 1 } },
  kopacz:  { skladnik: { co: 'ruda_zelaza', ile: 1 },  trofeum: { co: 'zloty_pazur', ile: 1 } },
  wilk:    { skladnik: { co: 'kiel', ile: 1 },         trofeum: { co: 'futro_sniezne', ile: 5 } },
  szczur:  { skladnik: { co: 'szczurzy_zab', ile: 2 }, trofeum: { co: 'ogon_krola', ile: 1 } },
};

/** Premia za rozbicie pełnej grupy. Pierwszą wypłatą i rekwizytem zarządza źródło.
 * Po odwrocie pozostaje wyłącznie zwykły łup z zabitych przeciwników. */
export function premiaGrupy(plan: Plan, los: () => number): Stos[] {
  const { fala, ranga, gatunek } = plan;
  if (fala === 1 || ranga < fala) return [];
  const { skladnik, trofeum } = PREMIE[gatunek];
  if (fala === 2 && los() >= .5) return [];
  const lup = [{ ...skladnik }];
  if (fala === 5 || (fala === 4 && los() < .20)) lup.push({ ...trofeum });
  return lup;
}

/** Raz za członka, po potwierdzeniu przez Posilki.zabity. Pełna ranga nie
 * mnoży EXP. Osłabieni ocalali mają proporcjonalnie mniejszą wartość. */
export function expCzlonka({ plan }: Udzial, baza: number) {
  return Math.round(baza * plan.ranga / plan.fala);
}
