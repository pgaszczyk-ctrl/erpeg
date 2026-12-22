import type { Line } from './map/CityMap';

type Linia = Pick<Line, 'pts' | 'width' | 'kind' | 'elevated'>;
type Wektor = { x: number; y: number };
const odchylenie = Math.tan(50 * Math.PI / 180);
const naLuku = Math.tan(60 * Math.PI / 180);

/** Test in screen axes, including vertical shortening. Input is a single
 * screen arrow already rotated to a unit vector on the map. */
function zgodny(dx: number, dy: number, wejscie: Wektor, skrot: number, limit: number) {
  const wprzod = dx * wejscie.x + dy * wejscie.y;
  const wBok = Math.abs(dx * wejscie.y - dy * wejscie.x);
  return wprzod > 0 && wBok * skrot <= wprzod * limit;
}

export class ProwadzenieSciezka {
  private linia?: Linia;

  przerwij() { this.linia = undefined; }

  /** Pure steering. Never move the player here. Use only a path under the
   * feet, prefer the current polyline at crossings, look ahead along bends. */
  kierunek(linie: readonly Linia[], x: number, y: number, wejscie: Wektor,
           metr: number, pojazd: boolean, skrot: number): Wektor {
    let wybor: Linia | undefined, wynik = Infinity;
    let px = 0, py = 0, nastepny = 0, krok = 0;
    for (const l of linie) {
      if (l.elevated || (l.kind !== 'path' && l.kind !== 'track' && l.kind !== 'pedestrian')) continue;
      const p = l.pts, kontynuacja = l === this.linia;
      const r = l.width / 2 + (kontynuacja ? .45 * metr : 0);
      for (let i = 0; i + 3 < p.length; i += 2) {
        const ax = p[i], ay = p[i + 1], dx = p[i + 2] - ax, dy = p[i + 3] - ay;
        const dl2 = dx * dx + dy * dy;
        if (!dl2) continue;
        const znak = dx * wejscie.x + dy * wejscie.y < 0 ? -1 : 1;
        const t = ((x - ax) * dx + (y - ay) * dy) / dl2;
        if (znak > 0 ? t >= 1 : t <= 0) continue;
        const u = Math.max(0, Math.min(1, t)), a = ax + u * dx, b = ay + u * dy;
        const d2 = (a - x) ** 2 + (b - y) ** 2;
        if (d2 > r * r || !zgodny(znak * dx, znak * dy, wejscie, skrot, kontynuacja ? naLuku : odchylenie)) continue;
        const zgodnosc = Math.abs(dx * wejscie.x + dy * wejscie.y) / Math.sqrt(dl2);
        const koszt = Math.sqrt(d2) / metr + .8 * (1 - zgodnosc) - (kontynuacja ? .85 : 0);
        if (koszt >= wynik) continue;
        wybor = l;
        wynik = koszt;
        px = a; py = b;
        krok = 2 * znak;
        nastepny = znak > 0 ? i + 2 : i;
      }
    }
    this.linia = wybor;
    if (!wybor) return wejscie;

    // Follow the line in either OSM order. Extend the tangent at an end
    // instead of steering sideways towards the final point or turning back.
    const p = wybor.pts;
    let dystans = (pojazd ? 5 : 2.6) * metr;
    for (let i = nastepny; i >= 0 && i < p.length; i += krok) {
      const dx = p[i] - px, dy = p[i + 1] - py, dl = Math.hypot(dx, dy);
      if (!dl) continue;
      const j = i + krok;
      if (dl >= dystans || j < 0 || j >= p.length ||
          !zgodny(p[j] - p[i], p[j + 1] - p[i + 1], wejscie, skrot, naLuku)) {
        px += dx * dystans / dl;
        py += dy * dystans / dl;
        break;
      }
      px = p[i]; py = p[i + 1];
      dystans -= dl;
    }
    const dx = px - x, dy = py - y, dl = Math.hypot(dx, dy);
    if (dx * wejscie.x + dy * wejscie.y <= 0) return wejscie;
    return { x: dx / dl, y: dy / dl };
  }
}
