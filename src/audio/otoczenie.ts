// Odgłosy świata (właściciel, 25.12.2026: „trzeba nam więcej efektów dźwiękowych”): wiatr, szum liści, woda, deszcz,
// ptaki w dzień, świerszcze, żaby i sowa nocą, dzięcioł w lesie, wrony nad polem, brzęczenie uli, zawodzenie jaskini.
// Wszystko liczone w telefonie (bez plików), z tego, co jest naprawdę dookoła bohatera: gruntu, pogody i pory dnia.
import { audio } from '../sfx';

export interface Okolica {
  /** Udziały 0..1. */
  las: number; pole: number; woda: number; miasto: number;
  ciemno: number; deszcz: number; snieg: boolean; zima: boolean;
  /** Wiatr w m/s. */
  wiatr: number;
  podZiemia: boolean;
  /** Siła 0..1 i strona −1..1 źródła. */
  jaskinia?: { sila: number; pan: number };
  ule?: { sila: number; pan: number };
  /** Bajkowe miejsce, coś parującego i zegar w pobliżu: siła 0..1. */
  magia?: number; para?: number; zegar?: number;
}

const KLUCZ = 'exp-odglosy';
let wlaczone = (() => { try { return localStorage.getItem(KLUCZ) !== '0' && new URLSearchParams(location.search).get('dzwieki') !== '0'; } catch { return true; } })();
export const odglosyWlaczone = () => wlaczone;
export function ustawOdglosy(v: boolean) { wlaczone = v; try { localStorage.setItem(KLUCZ, v ? '1' : '0'); } catch { /* tryb prywatny */ } }

const SR = 22050, TAU = Math.PI * 2;
const los = (a: number, b: number) => a + Math.random() * (b - a);
type Pisz = (d: Float32Array) => void;

/** Jeden ton z przesuwaną wysokością i miękką obwiednią, dopisany do próbki. */
function ton(d: Float32Array, start: number, dl: number, f0: number, f1: number, g: number, faluje = 0, tempo = 0) {
  let faza = 0;
  const n = Math.floor(dl * SR), o = Math.floor(start * SR);
  for (let i = 0; i < n && o + i < d.length; i++) {
    const u = i / n, f = (f0 + (f1 - f0) * u) * (1 + faluje * Math.sin(TAU * tempo * (i / SR)));
    faza += (TAU * f) / SR;
    d[o + i] += Math.sin(faza) * g * Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 0.7;
  }
}
/** Szum przepuszczony przez prosty rezonans. */
function szmer(d: Float32Array, start: number, dl: number, f: number, q: number, g: number, obw: (u: number) => number) {
  const w = (TAU * f) / SR, al = Math.sin(w) / (2 * q), a0 = 1 + al, c = 2 * Math.cos(w);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  const n = Math.floor(dl * SR), o = Math.floor(start * SR);
  for (let i = 0; i < n && o + i < d.length; i++) {
    const x = Math.random() * 2 - 1, y = (al * x - al * x2 + c * y1 - (1 - al) * y2) / a0;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    d[o + i] += y * g * obw(i / n);
  }
}

/** Pojedyncze odgłosy: długość (s) i przepis. Każdy ma kilka odmian, więc się nie powtarza jak nagranie. */
const GLOSY: Record<string, { dl: number; pisz: Pisz }> = {
  sikora: { dl: 1.1, pisz: (d) => { const f = los(4200, 5200); for (let i = 0; i < 4; i++) { ton(d, i * 0.24, 0.09, f, f * 0.98, 0.5); ton(d, i * 0.24 + 0.11, 0.1, f * 0.76, f * 0.75, 0.42); } } },
  kos: { dl: 1.7, pisz: (d) => { let t = 0; for (let i = 0; i < 6; i++) { const f = los(1700, 2900), dl = los(0.1, 0.24); ton(d, t, dl, f, f * los(0.8, 1.25), 0.5, 0.02, 24); t += dl + los(0.02, 0.09); } ton(d, t, 0.18, 5200, 6100, 0.16, 0.08, 60); } },
  wrobel: { dl: 0.8, pisz: (d) => { for (let i = 0; i < 4; i++) ton(d, i * los(0.15, 0.19), 0.06, los(3300, 3900), 2700, 0.42, 0.05, 90); } },
  dzieciol: { dl: 0.9, pisz: (d) => { for (let i = 0; i < 13; i++) szmer(d, i * 0.056, 0.03, 950, 4, 6.5 * Math.exp(-i * 0.09), (u) => Math.exp(-u * 7)); } },
  wrona: { dl: 1.5, pisz: (d) => { for (let i = 0; i < 3; i++) { const f = los(430, 520); for (const [m, g] of [[1, 0.3], [2, 0.26], [3, 0.18], [4, 0.1]]) ton(d, i * 0.46, 0.3, f * m, f * m * 0.8, g, 0.05, 78); szmer(d, i * 0.46, 0.28, 1500, 1.4, 0.6, (u) => Math.sin(Math.PI * u)); } } },
  sowa: { dl: 2.4, pisz: (d) => { ton(d, 0, 0.42, 390, 370, 0.5); ton(d, 0.85, 0.14, 380, 375, 0.36); ton(d, 1.08, 0.14, 380, 372, 0.4); ton(d, 1.34, 0.8, 392, 345, 0.52, 0.012, 9); } },
  swierszcz: { dl: 1.3, pisz: (d) => { const f = los(4100, 4600); for (let k = 0; k < 3; k++) for (let i = 0; i < 5; i++) ton(d, k * 0.4 + i * 0.042, 0.03, f, f * 0.99, 0.32); } },
  zaba: { dl: 1.1, pisz: (d) => { for (let k = 0; k < 2; k++) for (let i = 0; i < 9; i++) ton(d, k * 0.52 + i * 0.034, 0.026, los(560, 640), 430, 0.4 * Math.sin((Math.PI * (i + 1)) / 10)); } },
  plusk: { dl: 0.4, pisz: (d) => { ton(d, 0.02, 0.09, 420, 980, 0.34); ton(d, 0.12, 0.07, 620, 1350, 0.2); szmer(d, 0, 0.25, 1700, 1, 0.5, (u) => Math.exp(-u * 8)); } },
  dzwoneczki: { dl: 1.9, pisz: (d) => { const skala = [1568, 1760, 2093, 2349, 2637, 3136]; for (let i = 0; i < 5; i++) { const f = skala[Math.floor(Math.random() * 6)], t = i * los(0.13, 0.24); for (const [m, g] of [[1, 0.26], [2.76, 0.08]]) for (let k = 0, o = Math.floor(t * SR); k < 0.7 * SR && o + k < d.length; k++) d[o + k] += g * Math.sin((TAU * f * m * k) / SR) * Math.exp(-k / SR * 6); } } },
  sapniecie: { dl: 0.7, pisz: (d) => { szmer(d, 0, 0.6, 2600, 0.6, 1.1, (u) => Math.min(1, u * 12) * Math.exp(-u * 4)); } },
  tik: { dl: 0.7, pisz: (d) => { szmer(d, 0.01, 0.03, 2400, 5, 3.4, (u) => Math.exp(-u * 6)); szmer(d, 0.5, 0.03, 1900, 5, 3, (u) => Math.exp(-u * 6)); } },
  skrzyp: { dl: 1.1, pisz: (d) => { let t = 0; for (let i = 0; i < 26; i++) { ton(d, t, 0.018, 260 + i * 7, 230, 0.3 * Math.sin((Math.PI * i) / 26)); t += los(0.022, 0.044); } } },
};
const probki = new Map<string, AudioBuffer[]>();
function probka(a: AudioContext, id: string) {
  const l = probki.get(id) ?? [];
  if (l.length < 3) {
    const { dl, pisz } = GLOSY[id], b = a.createBuffer(1, Math.ceil(dl * SR), SR);
    pisz(b.getChannelData(0));
    l.push(b); probki.set(id, l);
    return b;
  }
  return l[Math.floor(Math.random() * l.length)];
}

/** Zapętlone tła. Koniec próbki przenika się z początkiem, żeby nie było słychać szwu. */
const TLA: Record<string, Pisz> = {
  wiatr: (d) => { let l = 0, m = 0; for (let i = 0; i < d.length; i++) { l += 0.035 * (Math.random() * 2 - 1 - l); m += 0.02 * (l - m); d[i] = (l + m) * 2.6; } },
  liscie: (d) => { szmer(d, 0, d.length / SR, 3300, 0.55, 0.8, (u) => 0.55 + 0.45 * Math.sin(u * TAU * 3) * Math.sin(u * TAU * 7)); },
  woda: (d) => { szmer(d, 0, d.length / SR, 620, 0.7, 0.55, () => 1); for (let i = 0; i < 90; i++) { const f = los(420, 1300); ton(d, los(0, d.length / SR - 0.1), los(0.03, 0.08), f, f * 1.5, los(0.03, 0.11)); } },
  deszcz: (d) => { szmer(d, 0, d.length / SR, 5200, 0.35, 0.42, () => 1); for (let i = 0; i < 260; i++) szmer(d, los(0, d.length / SR - 0.05), 0.02, los(1800, 4200), 3, los(0.2, 0.9), (u) => Math.exp(-u * 6)); },
  jaskinia: (d) => { const s = d.length / SR; for (const [f, g] of [[74, 0.3], [111, 0.2], [148.5, 0.12]]) ton(d, 0, s, f, f, g, 0.02, 1 / s * 2); szmer(d, 0, s, 190, 5, 1.4, (u) => 0.6 + 0.4 * Math.sin(u * TAU * 2)); },
  ule: (d) => {
    // Kilka pszczół o bliskiej wysokości: dudnią ze sobą. Prosta pętla, bo liczy się w trakcie gry.
    for (const f of [196, 207, 223, 241]) for (let i = 0, w = (TAU * f) / SR, v = (TAU * (f % 5 + 3)) / SR; i < d.length; i++) { const x = Math.sin(w * i + 0.9 * Math.sin(v * i)); d[i] += 0.1 * x + 0.09 * x * x * x; }
  },
};
type Tlo = { g: GainNode; p: StereoPannerNode | null; zrodlo: AudioBufferSourceNode };

export class OdglosySwiata {
  private wyjscie?: GainNode;
  private a?: AudioContext;
  private tla = new Map<string, Tlo>();
  private czeka = new Map<string, number>();
  private koniec = false;
  readonly stats: Record<string, number> = {};
  private widocznosc = () => { if (document.hidden) this.cisza(); };

  constructor() { document.addEventListener('visibilitychange', this.widocznosc); }

  private cisza() { if (this.wyjscie && this.a) this.wyjscie.gain.setTargetAtTime(0, this.a.currentTime, 0.12); }

  private tlo(id: string, glos: number, pan = 0) {
    const a = this.a!;
    let t = this.tla.get(id);
    if (!t) {
      if (glos < 0.004) return;
      const dl = 5, n = dl * SR, z = Math.floor(0.4 * SR), caly = new Float32Array(n + z), b = a.createBuffer(1, n, SR), d = b.getChannelData(0);
      TLA[id](caly);
      d.set(caly.subarray(0, n));
      for (let i = 0; i < z; i++) { const u = i / z; d[i] = caly[i] * Math.sqrt(u) + caly[n + i] * Math.sqrt(1 - u); }
      const zrodlo = a.createBufferSource(), g = a.createGain(), p = typeof a.createStereoPanner === 'function' ? a.createStereoPanner() : null;
      zrodlo.buffer = b; zrodlo.loop = true; g.gain.value = 0;
      zrodlo.connect(g);
      if (p) g.connect(p).connect(this.wyjscie!); else g.connect(this.wyjscie!);
      zrodlo.start(0, Math.random() * dl);
      this.tla.set(id, t = { g, p, zrodlo });
    }
    this.stats[id] = glos;
    t.g.gain.setTargetAtTime(glos, a.currentTime, 0.9);
    t.p?.pan.setTargetAtTime(Math.max(-1, Math.min(1, pan)), a.currentTime, 0.3);
  }

  /** Od czasu do czasu odezwie się `id`: `czesto` = średni odstęp w s, 0 = wcale. */
  private glos(id: string, czesto: number, glos: number, now: number) {
    if (czesto <= 0) { this.czeka.delete(id); return; }
    const kiedy = this.czeka.get(id);
    if (kiedy === undefined) { this.czeka.set(id, now + los(0.2, 1.1) * czesto * 1000); return; }
    if (now < kiedy) return;
    this.czeka.set(id, now + los(0.45, 1.6) * czesto * 1000);
    const a = this.a!, s = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter(), dal = Math.random();
    s.buffer = probka(a, id);
    s.playbackRate.value = los(0.93, 1.07);
    // Dalszy głos jest cichszy i mniej ostry.
    g.gain.value = glos * (1 - 0.65 * dal);
    f.type = 'lowpass'; f.frequency.value = 9000 - 5500 * dal;
    s.connect(f).connect(g);
    if (typeof a.createStereoPanner === 'function') { const p = a.createStereoPanner(); p.pan.value = los(-0.9, 0.9); g.connect(p).connect(this.wyjscie!); } else g.connect(this.wyjscie!);
    s.start();
    s.onended = () => { s.disconnect(); f.disconnect(); g.disconnect(); };
    this.stats[id] = (this.stats[id] ?? 0) + 1;
  }

  /** Co ok. 0,4 s: co słychać w tym miejscu. */
  update(o: Okolica, now: number) {
    if (this.koniec) return;
    if (!wlaczone || document.hidden) { this.cisza(); return; }
    // Przeglądarka pozwala grać dopiero po pierwszym dotknięciu; do tego czasu nie zakładamy niczego.
    if (!this.a) {
      if (!navigator.userActivation?.hasBeenActive) return;
      const a = audio();
      if (!a || a.state !== 'running') return;
      this.a = a;
      this.wyjscie = a.createGain(); this.wyjscie.gain.value = 0;
      this.wyjscie.connect(a.destination);
    }
    this.wyjscie!.gain.setTargetAtTime(0.55, this.a.currentTime, 0.8);
    const poryw = 0.72 + 0.28 * Math.sin(now / 2900) * Math.sin(now / 7300 + 1), w = Math.min(1, o.wiatr / 11), dach = o.podZiemia ? 0 : 1, dzien = 1 - o.ciemno, sucho = o.deszcz < 0.1;
    this.tlo('wiatr', dach * (0.05 + 0.34 * w) * poryw * (1 - 0.45 * o.miasto));
    this.tlo('liscie', dach * (o.zima ? 0.25 : 1) * o.las * (0.025 + 0.16 * w) * poryw);
    this.tlo('woda', dach * 0.2 * o.woda);
    this.tlo('deszcz', dach * 0.26 * o.deszcz);
    this.tlo('jaskinia', o.podZiemia ? 0.1 : 0.16 * (o.jaskinia?.sila ?? 0), o.podZiemia ? 0 : o.jaskinia?.pan ?? 0);
    this.tlo('ule', o.zima || !sucho || dzien < 0.3 ? 0 : 0.14 * (o.ule?.sila ?? 0), o.ule?.pan ?? 0);
    const ptaki = dach && sucho && dzien > 0.35 ? 1 : 0, cieplo = !o.zima && !o.snieg;
    this.glos('sikora', ptaki * (o.las > 0.2 ? 9 : o.miasto < 0.8 ? 17 : 0), 0.13, now);
    this.glos('kos', ptaki && cieplo ? (o.las > 0.2 ? 13 : 24) : 0, 0.12, now);
    this.glos('wrobel', ptaki && o.miasto > 0.25 ? 11 : 0, 0.1, now);
    this.glos('dzieciol', ptaki && o.las > 0.45 ? 26 : 0, 0.16, now);
    this.glos('wrona', dach && dzien > 0.35 && o.pole > 0.2 ? 18 : 0, 0.13, now);
    this.glos('sowa', dach && o.ciemno > 0.7 && o.las > 0.2 ? 24 : 0, 0.18, now);
    this.glos('swierszcz', dach && sucho && cieplo && o.ciemno > 0.5 && o.miasto < 0.8 ? 1.9 : 0, 0.06, now);
    this.glos('zaba', dach && cieplo && o.ciemno > 0.4 && o.woda > 0.25 ? 4 : 0, 0.12, now);
    this.glos('plusk', dach && o.woda > 0.35 ? 9 : 0, 0.13, now);
    this.glos('dzwoneczki', o.magia ? 6 : 0, 0.13 * (o.magia ?? 0), now);
    this.glos('sapniecie', o.para ? 4 : 0, 0.16 * (o.para ?? 0), now);
    this.glos('tik', o.zegar ? 1 : 0, 0.2 * (o.zegar ?? 0), now);
    this.glos('skrzyp', dach && o.las > 0.4 && w > 0.25 ? 21 : 0, 0.1, now);
  }

  destroy() {
    if (this.koniec) return;
    this.koniec = true;
    document.removeEventListener('visibilitychange', this.widocznosc);
    this.cisza();
    const tla = [...this.tla.values()], wy = this.wyjscie;
    setTimeout(() => { for (const t of tla) { try { t.zrodlo.stop(); } catch { /* już stoi */ } t.g.disconnect(); } wy?.disconnect(); }, 700);
  }
}
