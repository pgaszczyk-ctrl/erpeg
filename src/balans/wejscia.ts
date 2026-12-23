// Którędy wychodzą posiłki i dokąd prowadzi droga w dół (właściciel, 23.12.2026: dwie fale na powierzchni, od trzeciej
// trzeba zejść za nimi). Każdy gatunek ma własne wejście i własne podziemie. Bez Phasera – liczy się też w Node.
import { PX_PER_M as M, type Building, type CityMap } from '../map/CityMap';
import type { GatunekGrupy } from './grupy/dane';
import { hashLochu } from '../loch/plan';
import { rng } from '../rng';
import { tx } from '../i18n';

type Punkt = { x: number; y: number };
export type TypWejscia = 'krata' | 'norka' | 'tunel' | 'jama' | 'drzwi' | 'klapa';
export type Podziemie = 'kanal' | 'norka' | 'tunel' | 'jama' | 'melina';
export interface Wejscie extends Punkt {
  typ: TypWejscia;
  /** Kierunek od wejścia na zewnątrz (drzwi: od ściany); brak = wychodzą na wszystkie strony. */
  kat?: number;
  budynek?: Building;
}
export type MiejsceWejscia = Punkt & { zrodlo: string; gatunek: GatunekGrupy };

export const PODZIEMIE: Record<TypWejscia, Podziemie> = {
  krata: 'kanal', norka: 'norka', tunel: 'tunel', jama: 'jama', drzwi: 'melina', klapa: 'melina',
};

export const WEJSCIA = {
  /** Fala II wyskakuje, gdy bohater jest tak blisko wejścia (m), najwcześniej tyle ms po pokonaniu pierwszej grupy. */
  budziM: 14,
  oddechMs: 2500,
  /** Ilu wychodzi w fali II (od–do). W drużynie serwer ustawia zawsze czterech. */
  ile: [3, 6] as [number, number],
  /** Co ile ms wychodzi następny i jak daleko od wejścia staje (m). */
  coMs: 480,
  dystansM: [6.5, 11] as [number, number],
  /** Chwila po wyjściu ostatniego, zanim ruszą (ms). */
  potemMs: 450,
  /** Mgiełka wokół wydarzenia (m) – mieszkańcy tu nie wchodzą. */
  mgielkaM: 30,
  mgielkaDrzwiM: 18,
};

export const TEKSTY_WEJSC: Record<Podziemie, { nazwa: () => string; schodze: () => string; opis: () => string; kto: () => string; zostalo: () => string; wyjscie: () => string }> = {
  kanal: {
    nazwa: () => tx('Kanały', 'Sewers'), schodze: () => tx('Schodzę do kanału', 'Enter the sewers'),
    opis: () => tx('Krata jest odsunięta. Z dołu słychać plusk i kroki. Reszta czeka na dole.', 'The grate is pushed aside. Splashing and footsteps echo below. The rest are waiting down there.'),
    kto: () => tx('Coś chrobocze pod kratą…', 'Something scratches under the grate…'),
    zostalo: () => tx('Zostało w kanale', 'Left in the sewers'), wyjscie: () => tx('Wyjście na ulicę', 'Street exit'),
  },
  norka: {
    nazwa: () => tx('Chochlicza nora', 'Imp burrow'), schodze: () => tx('Wchodzę do nory', 'Enter the burrow'),
    opis: () => tx('Dziura pachnie jabłkami i mokrą ziemią. Reszta chochlików siedzi w środku na zapasach.', 'The hole smells of apples and wet soil. The rest of the imps sit inside on their stores.'),
    kto: () => tx('Z norki dochodzi chichot…', 'Giggling comes from the burrow…'),
    zostalo: () => tx('Zostało w norze', 'Left in the burrow'), wyjscie: () => tx('Wyjście z nory', 'Burrow exit'),
  },
  tunel: {
    nazwa: () => tx('Tunel kopaczy', 'Digger tunnel'), schodze: () => tx('Schodzę do tunelu', 'Enter the tunnel'),
    opis: () => tx('Świeża ziemia osypuje się w głąb. Kopacze ryją dalej na dole.', 'Fresh soil trickles into the dark. The diggers keep burrowing below.'),
    kto: () => tx('Ziemia drży pod nogami…', 'The ground trembles underfoot…'),
    zostalo: () => tx('Zostało w tunelu', 'Left in the tunnel'), wyjscie: () => tx('Wyjście z tunelu', 'Tunnel exit'),
  },
  jama: {
    nazwa: () => tx('Wilcza jama', 'Wolf den'), schodze: () => tx('Wchodzę do jamy', 'Enter the den'),
    opis: () => tx('Z ciemności świecą oczy. Reszta watahy wycofała się w głąb.', 'Eyes glint in the dark. The rest of the pack has drawn back inside.'),
    kto: () => tx('Z jamy słychać warczenie…', 'Growling comes from the den…'),
    zostalo: () => tx('Zostało w jamie', 'Left in the den'), wyjscie: () => tx('Wyjście z jamy', 'Den exit'),
  },
  melina: {
    nazwa: () => tx('Kryjówka bandytów', 'Bandit hideout'), schodze: () => tx('Wchodzę za nimi', 'Follow them in'),
    opis: () => tx('Drzwi zostały uchylone. W środku ktoś przesuwa skrzynie.', 'The door is ajar. Someone is shifting crates inside.'),
    kto: () => tx('Za drzwiami ktoś szepcze…', 'Someone whispers behind the door…'),
    zostalo: () => tx('Zostało w kryjówce', 'Left in the hideout'), wyjscie: () => tx('Wyjście na ulicę', 'Street exit'),
  },
};

type Wolne = (x: number, y: number) => boolean;

/** Wolna prosta droga między punktami (bez murów i wody). */
function droga(a: Punkt, b: Punkt, wolne: Wolne, pomin = 0) {
  const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.ceil(d / 2);
  for (let i = 1; i <= n; i++) if (d * i / n > pomin && !wolne(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n)) return false;
  return true;
}

/** Wolne miejsce na dziurę obok rekwizytu (ten sam punkt przy każdym wejściu do gry). */
function obok(m: MiejsceWejscia, wolne: Wolne, odM: number, doM: number): Punkt {
  const r = rng(hashLochu(`wejscie|${Math.round(m.x / M)}|${Math.round(m.y / M)}`));
  for (let i = 0; i < 48; i++) {
    const a = r() * Math.PI * 2, d = (odM + (doM - odM) * r()) * M;
    const p = { x: Math.round(m.x + Math.cos(a) * d), y: Math.round(m.y + Math.sin(a) * d) };
    if (wolne(p.x, p.y) && wolne(p.x - 7, p.y) && wolne(p.x + 7, p.y) && wolne(p.x, p.y + 9) && droga(m, p, wolne, 6)) return p;
  }
  return { x: m.x, y: m.y };
}

/** Drzwi w ścianie najbliższego zwykłego budynku. Ściany od północy zasłania dach, więc bierzemy je na końcu. */
function drzwi(city: CityMap, m: MiejsceWejscia, wolne: Wolne): Wejscie | undefined {
  const R = 34 * M;
  let min = Infinity, w: Wejscie | undefined;
  for (const b of city.query({ x0: m.x - R, y0: m.y - R, x1: m.x + R, y1: m.y + R }).buildings) {
    if (b.open || b.misa || (b.x1 - b.x0) * (b.y1 - b.y0) < 110 * M * M || city.places.some(p => p.building === b)) continue;
    const r = b.rings[0];
    for (let i = 0; i < r.length; i += 2) {
      const j = (i + 2) % r.length, dx = r[j] - r[i], dy = r[j + 1] - r[i + 1], L = Math.hypot(dx, dy);
      if (L < 9) continue;
      const t = Math.max(5 / L, Math.min(1 - 5 / L, ((m.x - r[i]) * dx + (m.y - r[i + 1]) * dy) / (L * L)));
      const x = r[i] + dx * t, y = r[i + 1] + dy * t;
      let nx = -dy / L, ny = dx / L;
      if (city.buildingAt(x + nx * 3, y + ny * 3)) { nx = -nx; ny = -ny; }
      let zaslania = ny < .35;
      for (let k = 6; k <= 48 && !zaslania; k += 6) zaslania = city.buildingAt(x, y + k) === b; // skrzydło przed drzwiami
      const d = Math.hypot(x - m.x, y - m.y) + (zaslania ? 40 * M : 0);
      if (d >= min || d > R + 40 * M || Math.hypot(x - m.x, y - m.y) > R) continue;
      const q = { x: x + nx * 7, y: y + ny * 7 };
      if (!wolne(q.x, q.y) || !wolne(x + nx * 14, y + ny * 14) || !droga(q, m, wolne)) continue;
      min = d;
      w = { x: x + nx * 1.5, y: y + ny * 1.5, typ: 'drzwi', kat: Math.atan2(ny, nx), budynek: b };
    }
  }
  return w;
}

const znane = new WeakMap<CityMap, Map<string, Wejscie>>();

/** Wejście wydarzenia. Ten sam wynik dla tego samego miejsca, dopiero gdy okolica jest wczytana. */
export function wejscie(city: CityMap, m: MiejsceWejscia, wolnePunkty?: Wolne): Wejscie {
  let mapa = znane.get(city);
  if (!mapa) znane.set(city, mapa = new Map());
  const k = `${m.zrodlo}|${m.gatunek}|${Math.round(m.x)}|${Math.round(m.y)}`;
  const stare = mapa.get(k);
  if (stare) return stare;
  const wolne: Wolne = (x, y) => city.isFree(x, y, 3, 3) && !city.waterDepth(x, y, 0, true) && (!wolnePunkty || wolnePunkty(x, y));
  const R = 36 * M;
  const gotowe = city.ready({ x0: m.x - R, y0: m.y - R, x1: m.x + R, y1: m.y + R });
  let w: Wejscie;
  if (m.gatunek === 'bandyta') w = (gotowe && drzwi(city, m, wolne)) || { ...obok(m, wolne, 4, 9), typ: 'klapa' };
  // Rekwizyt studzienki, wyrwy i nory jest zarazem wejściem. Na ulicy grupa stoi już wokół środka.
  else if (m.gatunek === 'szczur') w = { x: m.x, y: m.y, typ: 'krata' };
  else if (m.gatunek === 'kopacz') w = { x: m.x, y: m.y, typ: 'tunel' };
  else if (m.gatunek === 'glut' && m.zrodlo === 'ulica' && city.roadAt(m.x, m.y)) w = { x: m.x, y: m.y, typ: 'krata' };
  else {
    const typ = m.gatunek === 'wilk' ? 'jama' : 'norka';
    w = m.zrodlo === 'ulica' ? { x: m.x, y: m.y, typ } : { ...obok(m, wolne, 5, 9), typ };
  }
  if (gotowe) mapa.set(k, w);
  return w;
}

/**
 * Gdzie stają po wyjściu: na przemian po prawej i lewej, raz bliżej, raz dalej na skos (drzwi: przed ścianą).
 * Kolejność = kolejność wychodzenia. null = za ciasno.
 */
export function rozstawWyjscie(w: Wejscie, ile: number, ziarno: string, wolne: Wolne, gracz?: Punkt): Punkt[] | null {
  const r = rng(hashLochu('wyjscie|' + ziarno));
  const os = w.kat ?? r() * Math.PI * 2, szer = w.kat === undefined ? Math.PI : Math.PI * .44;
  const [od, doo] = WEJSCIA.dystansM, out: Punkt[] = [];
  const poza = w.typ === 'drzwi' ? 5 : 0;
  for (let i = 0; i < ile; i++) {
    let p: Punkt | undefined;
    for (let t = 0; t < 60 && !p; t++) {
      const strona = (i + (t >> 3)) % 2 ? -1 : 1;
      // Najpierw po równo na boki, przy ciasnocie gdziekolwiek.
      const dalej = t < 24 ? ((i >> 1) + .15 + .8 * r()) / Math.ceil(ile / 2) : r();
      const a = os + strona * szer * (.08 + .92 * dalej), d = (od + (doo + t * .06 - od) * r()) * M;
      const q = { x: w.x + Math.cos(a) * d, y: w.y + Math.sin(a) * d };
      const odstep = t < 40 ? 2.4 * M : 1.6 * M;
      if (!wolne(q.x, q.y) || out.some(o => Math.hypot(o.x - q.x, o.y - q.y) < odstep) ||
          (gracz && Math.hypot(gracz.x - q.x, gracz.y - q.y) < 2.5 * M) || !droga(w, q, wolne, poza + 2)) continue;
      p = q;
    }
    if (!p) return null;
    out.push(p);
  }
  return out;
}
