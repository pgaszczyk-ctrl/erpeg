import { TECHNIKI } from '../style';
import {
  mnoznikZywiolu, NIEWRAZLIWOSC_DO_POZIOMU, ODPORNOSC_POCZATKUJACEGO,
  type Odpornosci, type Zywiol,
} from '../../content/zywioly';

export interface ObronaFali {
  readonly profilOdpornosci?: Zywiol;
  /** Wyklucza losowanie natychmiastowego zabicia, nie ogranicza zwykłych obrażeń. */
  readonly chroniony: boolean;
}

/** Przekazać członka aktualnej rangi z B04 również po odwrocie lub odtworzeniu. */
export function profilObrony(czlonek: {
  readonly stopien: 'zwykly' | 'lider' | 'elita' | 'czempion';
  readonly profilOdpornosci?: Zywiol;
}): ObronaFali {
  const { stopien, profilOdpornosci } = czlonek;
  return { profilOdpornosci, chroniony: stopien !== 'zwykly' || !!profilOdpornosci };
}

interface Wklad {
  readonly sila: number;
  readonly zywiol: Zywiol;
}

export interface ZrodlaAtaku {
  readonly razem: number;
  readonly zywiol: Zywiol;
  readonly druga?: Wklad;
  /** Obrażenia od żywiołów dodane do ciosu (już w `razem`); `efekt` 0–1 = siła spowolnienia. */
  readonly dodatki?: readonly (Wklad & { readonly efekt: number })[];
}

interface Cel {
  readonly odpornosc?: Odpornosci;
  readonly obronaFali?: ObronaFali;
  readonly poziomWroga: number;
  readonly kindId: string;
}

interface Cios {
  readonly zrodla?: ZrodlaAtaku;
  readonly zywiol?: Zywiol;
  readonly rodzaj?: 'ostrze' | 'tepe' | 'strzala' | 'magia' | 'inne';
  readonly bohater?: boolean;
  readonly podpalenie?: boolean;
  readonly mocny?: boolean;
  readonly mlot?: boolean;
}

/** Tarcza od frontu pozostaje osobną obroną kierunkową. Silny cios ją omija. */
export function rozliczAtak(cel: Cel, sila: number, fx: Cios, tarcza = false) {
  const profil = cel.obronaFali?.profilOdpornosci;
  const zrodla = cel.obronaFali && !fx.podpalenie ? fx.zrodla : undefined;
  // Dodatki od żywiołów liczą się u każdego wroga, nie tylko w falach.
  const dodane = fx.podpalenie || !fx.zrodla?.razem ? [] : fx.zrodla.dodatki ?? [];
  const typ = fx.podpalenie ? 'ogien' : zrodla?.zywiol ?? fx.zywiol ?? 'fizyczny';

  function rozlicz(zywiol: Zywiol, baza: number) {
    const kosci = cel.kindId === 'szkielet' && zywiol === 'fizyczny';
    let mnoznik = mnoznikZywiolu(cel.odpornosc, zywiol, profil);
    if (kosci && profil !== zywiol) {
      if (fx.rodzaj === 'strzala') mnoznik = 0;
      if (fx.rodzaj === 'tepe') mnoznik = 1;
    }
    if (tarcza && !fx.mocny && zywiol === 'fizyczny') mnoznik *= fx.mlot ? .25 + .75 * TECHNIKI.przebicie : .25;
    if (fx.bohater && mnoznik <= 0 && cel.poziomWroga <= NIEWRAZLIWOSC_DO_POZIOMU)
      mnoznik = ODPORNOSC_POCZATKUJACEGO;
    return { zywiol, mnoznik, obrazenia: baza * mnoznik, kosci };
  }

  // Siła zawiera już np. premię mocnego ciosu. Podziel ją w proporcji
  // wylosowanych wkładów. Jeden żywioł obu broni wywołuje jeden efekt.
  const pomoc = zrodla?.druga;
  const dodatkowaSila = pomoc && zrodla.razem > 0 && pomoc.zywiol !== typ
    ? sila * (pomoc.sila / zrodla.razem) : 0;
  const dodatki = dodane.map((d) => ({ ...rozlicz(d.zywiol, sila * (d.sila / fx.zrodla!.razem)), efekt: d.efekt }));
  const silaDodatkow = dodane.reduce((suma, d) => suma + sila * (d.sila / fx.zrodla!.razem), 0);
  const pierwsza = rozlicz(typ, sila - dodatkowaSila - silaDodatkow);
  const druga = pomoc && dodatkowaSila > 0 ? rozlicz(pomoc.zywiol, dodatkowaSila) : undefined;
  const obrazenia = [druga, ...dodatki].reduce((suma, w) => suma + (w?.obrazenia ?? 0), pierwsza.obrazenia);
  // Jeden dymek. Priorytet ma informacja o silnym oporze, także dla drugiej ręki.
  const opis = druga && (druga.zywiol === profil || pierwsza.mnoznik === 1) ? druga : pierwsza;
  const mroz = (pierwsza.zywiol === 'mroz' && pierwsza.obrazenia > 0)
    || (druga?.zywiol === 'mroz' && druga.obrazenia > 0)
    || dodatki.some((d) => d.zywiol === 'mroz' && d.obrazenia > 0);
  return { pierwsza, druga, dodatki, obrazenia, opis, mroz };
}

/** Podpalenie przelicza opór celu przy każdym tiku (również po przeskoku).
 * W falach podstawą podpalenia jest więc wyłącznie udział ognia przed oporem.
 * Poza falami zachowujemy dotychczasowe liczenie od faktycznej rany. */
export function zastosujEfekty(
  wynik: ReturnType<typeof rozliczAtak>, rana: number, fala: boolean,
  efekt: (zywiol: Zywiol, ile: number, sila: number) => void,
) {
  function dodaj(wklad: typeof wynik.pierwsza, sila = 1) {
    const { zywiol, obrazenia, mnoznik } = wklad;
    if (obrazenia <= 0 || (zywiol !== 'mroz' && zywiol !== 'piorun' && zywiol !== 'ogien')) return;
    const ile = wynik.druga || wynik.dodatki.length ? rana * (obrazenia / wynik.obrazenia) : rana;
    efekt(zywiol, fala && zywiol === 'ogien' ? ile / mnoznik : ile, sila);
  }
  dodaj(wynik.pierwsza);
  if (wynik.druga) dodaj(wynik.druga);
  for (const d of wynik.dodatki) dodaj(d, d.efekt);
}
