import { PX_PER_M as M } from '../map/CityMap';

type Punkt = { x: number; y: number };
type Strefa = Punkt & { r: number };
export const ODSTEP = 18 * M;
const ALARM = 34 * M;
const odleglosc = (a: Punkt, b: Punkt) => Math.hypot(a.x - b.x, a.y - b.y);
const kopia = (p: Punkt) => ({ x: p.x, y: p.y });

/** The walker/errand cursor stays on its street until the return is complete. */
export interface Ucieczka {
  slad: Punkt[];
  droga: Punkt[];
  sprawdz: number;
  czekaj: number;
}

/** One local snapshot per frame. A patrol is an obstacle, only an ongoing attack raises the alarm. */
export class RuchUliczny {
  private strefy: Strefa[] = [];
  private walka: Punkt[] = [];
  private planowano = false;

  constructor(private wolne: (x: number, y: number) => boolean,
              private mur: (x: number, y: number) => boolean) {}

  strefa(p: Punkt, r = ODSTEP) { this.strefy.push({ x: p.x, y: p.y, r }); }
  atak(p: Punkt) { this.walka.push(kopia(p)); }

  // A newly streamed zone can include someone already standing here. Allow steps out.
  bezpiecznie(x: number, y: number, z?: Punkt) {
    for (const p of this.strefy) {
      if (Math.abs(p.x - x) >= p.r || Math.abs(p.y - y) >= p.r) continue;
      const d = (x - p.x) ** 2 + (y - p.y) ** 2;
      if (d < p.r ** 2 && (!z || d <= (z.x - p.x) ** 2 + (z.y - p.y) ** 2)) return false;
    }
    return true;
  }

  przejscie(a: Punkt, b: Punkt) {
    const n = Math.max(1, Math.ceil(odleglosc(a, b)));
    for (let i = 1; i <= n; i++) {
      const x = a.x + (b.x - a.x) * i / n, y = a.y + (b.y - a.y) * i / n;
      if (!this.bezpiecznie(x, y, a) || !this.wolne(x, y)) return false;
    }
    return true;
  }

  private dystans(p: Punkt) {
    let d = Infinity;
    for (const w of this.walka) d = Math.min(d, odleglosc(w, p));
    return d;
  }

  pozaWalka(p: Punkt) { return this.dystans(p) >= ODSTEP; }

  private zasloniety(p: Punkt) {
    for (const w of this.walka) {
      const d = odleglosc(p, w);
      if (d > ALARM * 2) continue;
      let mur = false;
      for (let i = 2; i < d; i += 2) {
        if (this.mur(p.x + (w.x - p.x) * i / d, p.y + (w.y - p.y) * i / d)) { mur = true; break; }
      }
      if (!mur) return false;
    }
    return true;
  }

  /** Bounded local search, including bends around corners. Prefer a wall between
   * the civilian and the fight. In open country take the safest reachable point. */
  private oslona(start: Punkt) {
    const krok = 4 * M, prog = this.dystans(start);
    let droga: Punkt[] = [], wynik = prog;
    const kolejka = [{ p: kopia(start), sciezka: [] as Punkt[] }];
    const odwiedzone = new Set([0]);
    for (let i = 0; i < kolejka.length && i < 80; i++) {
      const { p, sciezka } = kolejka[i];
      if (sciezka.length >= 5) continue;
      for (let j = 0; j < 8; j++) {
        const a = j * Math.PI / 4;
        const x = Math.round((p.x - start.x) / krok) + Math.round(Math.cos(a));
        const y = Math.round((p.y - start.y) / krok) + Math.round(Math.sin(a));
        const key = x * 16 + y;
        if (odwiedzone.has(key)) continue;
        const q = { x: start.x + x * krok, y: start.y + y * krok };
        const d = this.dystans(q);
        if (d < prog - M || !this.przejscie(p, q)) continue;
        odwiedzone.add(key);
        const path = [...sciezka, q];
        kolejka.push({ p: q, sciezka: path });
        const ocena = d - path.length * M + (d >= ODSTEP && this.zasloniety(q) ? 40 * M : 0);
        if (ocena > wynik) { wynik = ocena; droga = path; }
      }
    }
    return droga;
  }

  /** Retrace the checked waypoints. Recheck even the return leg against late tiles. */
  ewakuuj(f: Punkt & { ucieczka?: Ucieczka }, dt: number, now: number) {
    let u = f.ucieczka;
    const blisko = this.dystans(f) < ALARM;
    if (!u && !blisko) return false;
    if (!u) u = f.ucieczka = { slad: [kopia(f)], droga: [], sprawdz: 0, czekaj: 0 };
    if (blisko || this.dystans(u.slad[0]) < ALARM) u.czekaj = now + 800;
    const powrot = now >= u.czekaj;
    if (powrot) {
      u.droga.length = 0;
      u.sprawdz = 0;
    } else if (blisko && !u.droga.length && now >= u.sprawdz && !this.planowano &&
               (!u.sprawdz || !this.pozaWalka(f) || !this.zasloniety(f))) {
      // Spread the search over frames when several witnesses react at once.
      this.planowano = true;
      // Save bends even when a new threat interrupts the trip back.
      if (odleglosc(f, u.slad[u.slad.length - 1]) > 0.01) u.slad.push(kopia(f));
      u.droga = this.oslona(f);
      u.sprawdz = now + 900;
    }
    const cel = powrot ? u.slad[u.slad.length - 1] : u.droga[0];
    if (!cel || !dt) return true;
    const d = odleglosc(f, cel), krok = (powrot ? 17 : 35) * dt;
    const t = d <= krok ? 1 : krok / d;
    const p = { x: f.x + (cel.x - f.x) * t, y: f.y + (cel.y - f.y) * t };
    if (!this.przejscie(f, p)) {
      if (!powrot) { u.droga.length = 0; u.sprawdz = now + 250; }
      return true;
    }
    f.x = p.x;
    f.y = p.y;
    if (t === 1) {
      if (powrot) {
        u.slad.pop();
        if (!u.slad.length) f.ucieczka = undefined;
      } else {
        u.droga.shift();
        if (u.droga.length) u.slad.push(kopia(f));
      }
    }
    return true;
  }
}
