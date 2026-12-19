import type { Udzial } from '../posilki';
import type { ProfilStwora } from '../../content/lowiska';

type Punkt = { x: number; y: number };
type TypAtaku = 'wrecz' | 'dystans';
type Rezerwacja = { typ: TypAtaku; odMs: number };
export interface WariantFal {
  wrecz: 2 | 3;
  dystans: 1 | 2;
  ochronaMs: 1000 | 800 | 600;
  odstepMs: number;
  /** Mnożnik długości zapowiedzi, nigdy szybszy niż oryginał. */
  zapowiedz: number;
}

/** Parametry prób B12. Każdy gracz ma oddzielną instancję, wspólną dla jego posiłków. */
export const DOMYSLNE_FAL: Readonly<WariantFal> = {
  wrecz: 2, dystans: 2, ochronaMs: 800, odstepMs: 350, zapowiedz: 1,
};

export interface TaktykaFali {
  udzial: Udzial;
  koordynacja: KoordynacjaFal;
  tempo: number;
  odpoczynek: number;
}

export class KoordynacjaFal {
  private readonly wariant: WariantFal;
  private zajete = new Map<Udzial, Rezerwacja>();
  private strzelcy = new Map<Udzial, Punkt>();
  private kolejnyOdMs = 0;
  private ostatniaRana = -Infinity;

  constructor(wariant: Partial<WariantFal> = {}) {
    this.wariant = { ...DOMYSLNE_FAL, ...wariant };
    const { wrecz, dystans, ochronaMs, odstepMs, zapowiedz } = this.wariant;
    if (![2, 3].includes(wrecz) || ![1, 2].includes(dystans) || ![600, 800, 1000].includes(ochronaMs)
      || !Number.isFinite(odstepMs) || odstepMs <= 0 || !Number.isFinite(zapowiedz) || zapowiedz < 1)
      throw new RangeError('Nieprawidłowy wariant koordynacji fal');
  }

  ochronaMs(rodzinny: boolean) { return rodzinny ? 1000 : this.wariant.ochronaMs; }
  zapowiedzMs(ms: number, rodzinny: boolean) {
    return Math.round(ms * Math.max(rodzinny ? 1.25 : 1, this.wariant.zapowiedz));
  }

  /** Bez wyjątków dla liderów. Odstępy zapowiedzi obowiązują też między dwiema grupami. */
  rezerwuj(u: Udzial, typ: TypAtaku, now: number, rodzinny: boolean) {
    if (now < this.kolejnyOdMs || this.zajete.has(u)) return false;
    let wolne = rodzinny ? 1 : this.wariant[typ];
    for (const r of this.zajete.values()) if (r.typ === typ && --wolne === 0) return false;
    this.zajete.set(u, { typ, odMs: now });
    this.kolejnyOdMs = now + Math.max(rodzinny ? 600 : 0, this.wariant.odstepMs);
    return true;
  }

  zwolnij(u: Udzial) { this.zajete.delete(u); }
  usun(u: Udzial) {
    this.zwolnij(u);
    this.strzelcy.delete(u);
  }

  /** Np. starszy pocisk i równoczesny doskok. Dłuższą ochronę sprawdza Player.hurt. */
  pierwszyCios(now: number) {
    if (now === this.ostatniaRana) return false;
    this.ostatniaRana = now;
    return true;
  }

  stan() {
    const rezerwacje = Array.from(this.zajete, ([u, r]) => ({ id: u.czlonek.id, miejsce: u.miejsce.id, ...r }));
    const wrecz = rezerwacje.filter(r => r.typ === 'wrecz').length;
    return { wrecz, dystans: rezerwacje.length - wrecz, rezerwacje, kolejnyOdMs: this.kolejnyOdMs };
  }

  strzelec(u: Udzial, pozycja: Punkt) { this.strzelcy.set(u, pozycja); }

  /** Cel na otwartym łuku. Zostawiamy wolną stronę od gracza w kierunku odejścia od miejsca.
   * Tarczownik i psotnik osłaniają własnego strzelca. Boki wynikają ze stałych wejść B04. */
  cel(u: Udzial, p: Punkt, promien: number, m: number) {
    const { miejsce, plan, czlonek: c } = u;
    const dx = miejsce.x - p.x, dy = miejsce.y - p.y;
    const os = Math.hypot(dx, dy) < 3 * m ? plan.kierunekRad : Math.atan2(dy, dx);
    const wejscie = c.wejscie;
    const da = wejscie ? Math.atan2(wejscie.dyM, wejscie.dxM) - plan.kierunekRad : 0;
    const bok = Math.sin(da);
    let kat = os + (skrzydlo(u) ? (bok < 0 ? -1.18 : 1.18) : 0.9 * bok);
    if (c.rola === 'tarczownik' || c.rola === 'psotnik') {
      let najblizej = Infinity;
      for (const [k, s] of this.strzelcy) {
        if (u.plan !== k.plan) continue;
        const x = s.x - p.x, y = s.y - p.y;
        const d = Math.hypot(x, y);
        if (d < najblizej && x * Math.cos(os) + y * Math.sin(os) > 0) {
          najblizej = d;
          kat = Math.atan2(y, x) + 0.4 * bok;
        }
      }
    }
    return { x: p.x + promien * Math.cos(kat), y: p.y + promien * Math.sin(kat) };
  }
}

export function skrzydlo(u: Udzial) {
  return u.czlonek.rola === 'flanka' || u.czlonek.rola === 'nozownik';
}

/** Pościg może wieść za róg budynku. Cofamy się po przyjętych przez silnik
 * pozycjach zamiast ciągle naciskać na mur. Historia dotyczy tylko żywego aktora. */
export class PowrotFali {
  private trasa: Punkt[] = [];

  zanotuj(s: Punkt, m: number) {
    const koniec = this.trasa.at(-1);
    if (koniec && Math.hypot(s.x - koniec.x, s.y - koniec.y) < 2 * m) return;
    // Odrzuć pętle po krążeniu i ogranicz pamięć również przy długiej walce.
    const i = this.trasa.findIndex(p => Math.hypot(s.x - p.x, s.y - p.y) < 2 * m);
    if (i >= 0) this.trasa.length = i;
    if (this.trasa.length === 128) this.trasa.shift();
    this.trasa.push({ x: s.x, y: s.y });
  }

  cel(s: Punkt, dom: Punkt, m: number) {
    for (let p = this.trasa.at(-1); p; p = this.trasa.at(-1)) {
      if (Math.hypot(s.x - p.x, s.y - p.y) >= m) return p;
      this.trasa.pop();
    }
    return dom;
  }

  wyczysc() { this.trasa.length = 0; }
}

/** Profil wyłącznie dla aktora z planu posiłków. Bez zmiany wspólnych danych gatunku.
 * Nie dokładamy pomocników poza planem ani kradzieży łupu z poprzedniej fali. */
export function profilFali(baza: ProfilStwora, f: TaktykaFali): ProfilStwora {
  const { czlonek: c } = f.udzial;
  const ruch = {
    predkosc: baza.predkosc * f.tempo,
    odpoczynekMs: Math.round(baza.odpoczynekMs * f.odpoczynek),
    wzrokM: Math.min(baza.wzrokM, c.poscigM + 12), gubiM: c.poscigM + 22,
  };
  // Ranga wpływa na liczby z B04. Po odwrocie kusznik nadal strzela z kuszy.
  if (c.rola === 'dobosz' && baza.rodzaj === 'dystans') return {
    ...ruch, rodzaj: 'dystans', trzymaM: [9, 13], uciekaOdM: 6,
    rzut: { ...baza.rzut, zapowiedzMs: 1100 },
  };
  if (c.rola === 'kusznik') return {
    ...ruch, rodzaj: 'dystans', trzymaM: [13, 18], uciekaOdM: 8,
    rzut: { zasiegM: 25, predkosc: 27, promienM: 0.5, zapowiedzMs: 1000, obrazenie: 1 },
  };
  if (c.rola === 'osilek') return {
    ...ruch, rodzaj: 'taran', odslonietyMs: 1250,
    zamach: { zasiegM: 6, polKata: 0.85, zapowiedzMs: 1150, obrazenie: 1.5 },
  };
  if (c.rola === 'szarza' && baza.rodzaj === 'wynurzenie') return {
    ...ruch, rodzaj: 'szarza', odslonietyMs: 1250,
    szarza: { odM: 5, zasiegM: 14, dlugoscM: 15, szerM: 1.2, predkosc: 28, zapowiedzMs: 1100, obrazenie: baza.kopanie.obrazenie, coMs: 5500 },
    ugryz: baza.klin,
  };
  if (c.rola === 'skalny' && baza.rodzaj === 'wynurzenie') return {
    ...ruch, rodzaj: 'taran', odslonietyMs: 1350,
    zamach: { ...baza.klin, zasiegM: 5, polKata: 1, zapowiedzMs: 1050 },
  };
  if (c.kind === 'glut' && (c.rola === 'psotnik' || c.rola === 'flanka')) return {
    ...ruch, rodzaj: 'doskok',
    doskok: { zasiegM: 6, trafienieM: 0.8, predkosc: 27, ms: 280, zapowiedzMs: 750, obrazenie: 1 },
  };
  if (c.rola === 'skok' && baza.rodzaj === 'doskok') return {
    ...ruch, rodzaj: 'doskok', doskok: baza.doskok,
    skok: { odM: 8, zasiegM: 14, predkosc: 36, ms: 420, zapowiedzMs: 1100, obrazenie: baza.doskok.obrazenie, coMs: 6000 },
  };
  // Zachowaj liniowe kopanie zwykłych kopaczy, śledzenie tylko u starego.
  // Kałuże skracamy, by nie blokować ucieczki. Lider wchodzi jawnie, bez mimikry.
  const kaluza = baza.sztuczki?.kaluza;
  const sztuczki = kaluza ? { kaluza: { ...kaluza, trwaMs: 1800, spowolnienie: 0.75 } } : undefined;
  return { ...baza, ...ruch, sztuczki, roj: false };
}
