import { PX_PER_M as M } from '../map/CityMap';

type Punkt = { x: number; y: number };
type Strefa = Punkt & { r: number };
export const ODSTEP = 18 * M;
const ALARM = 34 * M;
const CHOCHLIKI = 200 * M;
type Wolne = (x: number, y: number) => boolean;
type Rower = { wolne: Wolne; obroc: (cel: Punkt) => boolean };
const odleglosc = (a: Punkt, b: Punkt) => Math.hypot(a.x - b.x, a.y - b.y);
const kopia = (p: Punkt) => ({ x: p.x, y: p.y });

/** The walker/errand cursor stays on its street until the return is complete. */
export interface Ucieczka {
  slad: Punkt[];
  droga: Punkt[];
  sprawdz: number;
  czekaj: number;
  kanal?: boolean;
  slepe?: Punkt[];
  cofa?: boolean;
}

/** One local snapshot per frame. A patrol is an obstacle, only an ongoing attack raises the alarm. */
export class RuchUliczny {
  private strefy: Strefa[] = [];
  private walka: Punkt[] = [];
  private planowano = false;
  private chochliki: Punkt[] = [];
  private proby = 24; // shared by all fleeing pedestrians and riders per frame

  constructor(private wolne: (x: number, y: number) => boolean,
              private mur: (x: number, y: number) => boolean) {}

  strefa(p: Punkt, r = ODSTEP) { this.strefy.push({ x: p.x, y: p.y, r }); }
  atak(p: Punkt, chochlik = false) {
    const q = kopia(p);
    this.walka.push(q);
    if (chochlik) this.chochliki.push(q);
  }

  private najblizszy(p: Punkt) {
    let od = CHOCHLIKI ** 2, cel: Punkt | undefined;
    for (const w of this.chochliki) {
      const d = (w.x - p.x) ** 2 + (w.y - p.y) ** 2;
      if (d < od) { od = d; cel = w; }
    }
    return cel;
  }

  pozaChochlikami(p: Punkt) { return !this.najblizszy(p); }

  /** Skip searching all nearby roads when a single alarm covers the whole area. */
  calyObszarZagrozony(p: Punkt, r: number) {
    return r < CHOCHLIKI && this.chochliki.some(w => odleglosc(p, w) + r < CHOCHLIKI);
  }

  // A newly streamed zone can include someone already standing here. Allow steps out.
  bezpiecznie(x: number, y: number, z?: Punkt) {
    for (const p of this.strefy) {
      if (Math.abs(p.x - x) >= p.r || Math.abs(p.y - y) >= p.r) continue;
      const d = (x - p.x) ** 2 + (y - p.y) ** 2;
      if (d < p.r ** 2 && (!z || d <= (z.x - p.x) ** 2 + (z.y - p.y) ** 2)) return false;
    }
    return true;
  }

  przejscie(a: Punkt, b: Punkt, wolne = this.wolne, probka = 1) {
    if (this.chochliki.length && !this.pozaChochlikami(b) && this.pozaChochlikami(a)) return false;
    const n = Math.max(1, Math.ceil(odleglosc(a, b) / probka));
    for (let i = 1; i <= n; i++) {
      const x = a.x + (b.x - a.x) * i / n, y = a.y + (b.y - a.y) * i / n;
      if (!this.bezpiecznie(x, y, a) || !wolne(x, y)) return false;
    }
    return true;
  }

  private dystans(p: Punkt) {
    let d = Infinity;
    for (const w of this.walka) d = Math.min(d, odleglosc(w, p));
    return d;
  }

  pozaWalka(p: Punkt) { return this.pozaChochlikami(p) && this.dystans(p) >= ODSTEP; }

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

  /** Probe a short, walkable leg away from the closest imp. Try tangents at
   * walls instead of running the shelter search for the whole neighbourhood. */
  private wybieg(f: Punkt, w: Punkt, u: Ucieczka, wolne?: Wolne) {
    const kat = Math.atan2(f.y - w.y, f.x - w.x);
    const skok = 4 * M;
    const z = u.slad[u.slad.length - 2];
    // Continue along the same side of a wall if two turns are equally safe.
    const strona = z && (f.x - w.x) * (f.y - z.y) < (f.y - w.y) * (f.x - z.x) ? -1 : 1;
    for (const j of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7]) {
      if (!this.proby) break;
      this.proby--;
      const a = kat + strona * j * Math.PI / 8;
      const p = { x: f.x + skok * Math.cos(a), y: f.y + skok * Math.sin(a) };
      // Don't oscillate between two walls or between two nearby attackers.
      const obok = (q: Punkt) => (q.x - p.x) ** 2 + (q.y - p.y) ** 2 < (skok / 2) ** 2;
      if (u.slad.some(obok) || u.slepe?.some(obok)) continue;
      if (j && odleglosc(p, w) < Math.min(10 * M, odleglosc(f, w))) continue;
      if (this.przejscie(f, p, wolne, .5)) return [p];
    }
    // A blind courtyard. Retreat one checked segment and try the other fork.
    if (this.proby && u.slad.length > 1 && (u.slepe?.length ?? 0) < 40) {
      (u.slepe ??= []).push(kopia(f));
      u.cofa = true;
      return [u.slad[u.slad.length-2]];
    }
    return [];
  }

  /** Retrace the checked waypoints. Recheck even the return leg against late tiles. */
  ewakuuj(f: Punkt & { ucieczka?: Ucieczka }, dt: number, now: number, rower?: Rower) {
    let u = f.ucieczka;
    const w = this.najblizszy(f);
    const blisko = !!w || (!rower && this.dystans(f) < ALARM);
    if (!u && !blisko) return false;
    if (!u) u = f.ucieczka = { slad: [kopia(f)], droga: [], sprawdz: 0, czekaj: 0 };
    if (w && !u.kanal) { u.kanal = true; u.droga.length = 0; u.sprawdz = 0; }
    if (blisko || !this.pozaChochlikami(u.slad[0]) || (!rower && this.dystans(u.slad[0]) < ALARM))
      u.czekaj = now + 800;
    const powrot = now >= u.czekaj;
    if (powrot || (u.kanal && !blisko)) {
      u.droga.length = 0;
      u.cofa = false;
      u.sprawdz = 0;
    } else if (blisko && !u.droga.length && now >= u.sprawdz && dt > 0 &&
               (w ? this.proby > 0 : !this.planowano && (!u.sprawdz || !this.pozaWalka(f) || !this.zasloniety(f)))) {
      // Save bends even when a new threat interrupts the trip back.
      if (odleglosc(f, u.slad[u.slad.length - 1]) > 0.01) u.slad.push(kopia(f));
      if (w) {
        u.cofa = false;
        u.droga = this.wybieg(f, w, u, rower?.wolne);
        u.sprawdz = u.droga.length ? 0 : now + 300;
      } else {
        this.planowano = true;
        u.droga = this.oslona(f);
        u.sprawdz = now + 900;
      }
    }
    const cel = powrot ? u.slad[u.slad.length - 1] : u.droga[0];
    if (!cel || !dt) return true;
    const d = odleglosc(f, cel), krok = (rower ? (powrot ? 12 : 22) * M : powrot ? 17 : 35) * dt;
    if (rower && d > .01 && !rower.obroc(cel)) return true;
    const t = d <= krok ? 1 : krok / d;
    const p = { x: f.x + (cel.x - f.x) * t, y: f.y + (cel.y - f.y) * t };
    if (d > .01 && !this.przejscie(f, p, rower?.wolne)) {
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
        if (u.cofa) { u.slad.pop(); u.cofa = false; }
        u.droga.shift();
        if (u.droga.length) u.slad.push(kopia(f));
      }
    }
    return true;
  }
}
