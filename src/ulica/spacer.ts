import type { CityMap, Line } from '../map/CityMap';
import { PX_PER_M as M } from '../map/CityMap';
import { RUCH_ULICY } from '../content/ruchUlicy';
import { Trasa } from './trasa';
import { MARGINES, pozaKadrem, type Kadr } from './kadr';

type Punkt = { x: number; y: number };
const PIESZO = new Set(['major', 'medium', 'minor', 'pedestrian', 'path']);
const poChodniku = (l: Line) => PIESZO.has(l.kind) && !l.elevated && !l.bridge;
/** Waiting for someone: stand, a few steps back, look round, a few steps forth… [seconds] or [metres, ±]. */
type Ruch = { stoj: number } | { idz: number };

/**
 * Someone strolling. Starts exactly where Walker would (the same draws from `r`, so the same people stand in the same
 * places), but goes on into the next street instead of turning on the spot. Where nothing leads on, or the way is
 * closed, they wait about as if for someone and only then walk back.
 */
export class Spacer {
  x = 0;
  y = 0;
  /** Walked since they set out, px. */
  droga = 0;
  odcinek: number;
  private trasa?: Trasa;
  private od: number;
  private plan: Ruch[] = [];
  private poCzekaniu = false;
  private pauza = 4;
  private slepa = 0;
  private czas = 0;

  constructor(private pts: number[], private szer: number, private v: number, r: () => number, private city: Pick<CityMap, 'queryLines'>, private los: () => number = Math.random) {
    r();
    const seg = Math.floor(r() * Math.max(1, pts.length / 2 - 1));
    const t = this.od = seg + r();
    this.odcinek = this.nowyOdcinek();
    this.x = pts[seg * 2] + (pts[seg * 2 + 2] - pts[seg * 2]) * (t - seg);
    this.y = pts[seg * 2 + 1] + (pts[seg * 2 + 3] - pts[seg * 2 + 1]) * (t - seg);
  }

  private nowyOdcinek() { const [a, b] = RUCH_ULICY.odcinekM; return (a + this.los() * (b - a)) * M; }

  /** Back to the beginning (only out of the player's sight): their own spot, or the nearest one of their street that is out of the frame. */
  odNowa(kadr?: Kadr, r = Infinity): boolean {
    let i = this.od, kier: 1 | -1 = 1;
    const p = this.pts;
    const miejsce = (n: number) => { const a = Math.min(p.length / 2 - 2, Math.floor(n)), t = n - a; return { x: p[a * 2] + (p[a * 2 + 2] - p[a * 2]) * t, y: p[a * 2 + 1] + (p[a * 2 + 3] - p[a * 2 + 1]) * t }; };
    if (kadr && pozaKadrem(kadr, miejsce(i)) <= MARGINES) {
      let best = r;
      let znal = false;
      for (let n = 0; n < p.length / 2 - 1; n++) {
        const ile = Math.min(12, Math.ceil(Math.hypot(p[n * 2 + 2] - p[n * 2], p[n * 2 + 3] - p[n * 2 + 1]) / 40));
        for (let j = 0; j <= ile; j++) {
          const d = pozaKadrem(kadr, miejsce(n + j / ile));
          if (d > MARGINES && d < best) { best = d; i = n + j / ile; znal = true; }
        }
      }
      if (!znal) return false;
      kier = i < this.od ? 1 : -1;
    }
    const q = miejsce(i);
    this.x = q.x; this.y = q.y;
    this.trasa = new Trasa({ pts: p, width: this.szer }, i, kier);
    this.plan.length = 0;
    this.poCzekaniu = false;
    this.droga = 0;
    this.odcinek = this.nowyOdcinek();
    return true;
  }

  /** As if waiting for someone who doesn't come. */
  private czekaj(potemWroc: boolean) {
    const l = (a: number, b: number) => a + this.los() * (b - a);
    this.plan = [{ stoj: l(0.8, 2) }, { idz: -l(1.5, 3) }, { stoj: l(1.2, 3) }, { idz: l(1, 2) }, { stoj: l(0.8, 2.4) }];
    if (this.los() < 0.4) this.plan.push({ idz: -l(0.8, 2) }, { stoj: l(1, 2.5) });
    this.poCzekaniu = potemWroc;
  }

  get czeka() { return this.plan.length > 0; }

  /** One step; `mozna` = may they go from a to b (walls, other people's fights). */
  stepSafe(dt: number, mozna: (a: Punkt, b: Punkt) => boolean) {
    if (!dt) return;
    this.czas += dt;
    const t = this.trasa ??= new Trasa({ pts: this.pts, width: this.szer }, this.od, 1);
    const jest = t.dopelnij(24, (u) => {
      if (this.czas < this.slepa) return false;
      const ok = u.naNastepna(this.city, poChodniku, this.los, undefined, this.szer / 2 + 4);
      if (!ok) this.slepa = this.czas + 2;
      return ok;
    });
    const ruch = this.plan[0];
    let krok: number;
    if (ruch) {
      if ('stoj' in ruch) {
        ruch.stoj -= dt;
        if (ruch.stoj <= 0) this.koniecRuchu(t);
        return;
      }
      // Small, slow steps; never past the known way.
      krok = Math.sign(ruch.idz) * Math.min(Math.abs(ruch.idz) * M, this.v * 0.6 * dt);
      ruch.idz -= krok / M;
      if (Math.abs(ruch.idz) < 1e-6 || (krok < 0 ? t.zaPlecami : t.zapas) < Math.abs(krok) + 0.5) { this.koniecRuchu(t); return; }
    } else {
      this.pauza -= dt;
      if (this.pauza <= 0) {
        this.pauza = 6 + this.los() * 9;
        if (this.los() * 100 < RUCH_ULICY.pieszo.czekaNaSto) this.czekaj(false);
        else this.plan = [{ stoj: 1 + this.los() * 2.5 }];
        return;
      }
      if (!jest && t.zapas < 2) { this.czekaj(true); return; }
      krok = Math.min(t.zapas, this.v * dt);
    }
    const s0 = t.s;
    t.s += krok;
    const q = t.punkt();
    if (mozna({ x: this.x, y: this.y }, q)) {
      this.x = q.x;
      this.y = q.y;
      this.droga += Math.abs(krok);
      return;
    }
    t.s = s0;
    // The way is closed (a fight, a patrol, something built): wait about, then go back.
    if (ruch) this.koniecRuchu(t);
    else this.czekaj(true);
  }

  private koniecRuchu(t: Trasa) {
    this.plan.shift();
    if (this.plan.length || !this.poCzekaniu) return;
    this.poCzekaniu = false;
    t.zawroc();
    this.slepa = 0;
  }
}
