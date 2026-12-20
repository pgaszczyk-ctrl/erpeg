export type Kierunek = { x: number; y: number };

export const CELOWANIE = {
  obrotLukuNaS: 1440 * Math.PI / 180,
  naciagMs: 650,
  obrotNaS: 480 * Math.PI / 180,
  uniesienieS: 0.19,
  ustalenieS: 0.075,
  chodLuk: 0.8,
  zwalnianieS: 0.14,
  powrotS: 0.12,
};

export function naciagLuku(ms: number) {
  return Math.max(0, Math.min(1, ms / CELOWANIE.naciagMs));
}

export function zasiegNaciagu(max: number, naciag: number) {
  return max * (0.55 + 0.45 * naciag);
}

// Pełny naciąg usuwa losowe pudło na placu, poza nim odzyskuje połowę szansy na pudło.
export function szansaZLuku(baza: number, naciag: number, trening: boolean, szybki = false) {
  if (szybki) return baza * 0.9;
  return baza + (1 - baza) * naciag * (trening ? 1 : 0.5);
}

export type PozaCelowania = {
  kat: number;
  uniesienie: number;
  ustalenie: number;
  rodzaj: 'luk' | 'magia';
};

const PELNY_OBROT = 2 * Math.PI;

export function roznicaKata(od: number, doKata: number) {
  const d = ((doKata - od + Math.PI) % PELNY_OBROT + PELNY_OBROT) % PELNY_OBROT - Math.PI;
  return d === -Math.PI ? Math.PI : d;
}

/** One press owns the world-space direction shown in the fan and used on release. */
export class CelowanieReczne {
  poza?: PozaCelowania;
  kierunek?: Kierunek;
  chod = 1;
  private gest = 0;
  private rodzaj?: string;
  private celChodu = 1;
  private startChodu = 1;
  private uplynelo = 0;

  aktualizuj(gest: number, bron: string, rodzaj: PozaCelowania['rodzaj'], cel: Kierunek, patrzy: Kierunek, dt: number) {
    if (!this.poza || this.gest !== gest || this.rodzaj !== bron) {
      this.gest = gest;
      this.rodzaj = bron;
      this.poza = { kat: Math.atan2(patrzy.y, patrzy.x), uniesienie: 0, ustalenie: 0, rodzaj };
    }
    const p = this.poza;
    const d = cel.x || cel.y ? roznicaKata(p.kat, Math.atan2(cel.y, cel.x)) : 0;
    const predkosc = rodzaj === 'luk' ? CELOWANIE.obrotLukuNaS : CELOWANIE.obrotNaS;
    const krok = predkosc * dt;
    p.kat = roznicaKata(0, p.kat + Math.max(-krok, Math.min(krok, d)));
    p.uniesienie = Math.min(1, p.uniesienie + dt / CELOWANIE.uniesienieS);
    // Settle alongside the last part of the turn, immediately reacting to new input.
    p.ustalenie = Math.abs(d) <= krok + predkosc * CELOWANIE.ustalenieS
      ? Math.min(1, p.ustalenie + dt / CELOWANIE.ustalenieS) : 0;
    return this.kierunek = { x: Math.cos(p.kat), y: Math.sin(p.kat) };
  }

  pusc(gest: number, bron: string) {
    const dir = this.gest === gest && this.rodzaj === bron ? this.kierunek : undefined;
    this.wyczysc();
    return dir;
  }

  wyczysc() {
    this.poza = this.kierunek = undefined;
    this.rodzaj = undefined;
  }

  predkosc(luk: boolean, dt: number) {
    const cel = luk ? CELOWANIE.chodLuk : 1;
    if (this.celChodu !== cel) {
      this.celChodu = cel;
      this.startChodu = this.chod;
      this.uplynelo = 0;
    }
    this.uplynelo += dt;
    const t = Math.min(1, this.uplynelo / (luk ? CELOWANIE.zwalnianieS : CELOWANIE.powrotS));
    return this.chod = this.startChodu + (cel - this.startChodu) * t;
  }

  anuluj() {
    this.wyczysc();
    this.chod = this.celChodu = this.startChodu = 1;
    this.uplynelo = 0;
  }
}
