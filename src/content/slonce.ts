// Cienie od prawdziwego słońca – etap 1 (właściciel, 30 XI 2026): kierunek cienia zostaje (w prawo-w dół, jak
// światło na dachach z północnego zachodu), zmienia się DŁUGOŚĆ (od wysokości słońca nad horyzontem) i SIŁA
// (zmierzch, noc, zachmurzenie). Liczone rzadko i zaokrąglane do kroków: zmiana kroku = przemalowanie kawałków mapy
// w tle (stary obraz zostaje do czasu nowego), nic na klatkę. Na razie tylko serwer testowy.

export const CIEN_SLONCA = {
  /** Włączone (gra i tak włącza je tylko na serwerze testowym); `?slonce=0|1` przełącza na tym urządzeniu (localStorage `exp-slonce`). */
  wlaczone: true,
  /** Wysokość słońca (°), przy której cień ma dzisiejszą długość (1×). */
  wzorStopni: 40,
  /** Najkrótszy / najdłuższy cień względem dzisiejszego. */
  minDl: 0.4,
  maksDl: 2.5,
  /** Krok zaokrąglenia długości i siły (mniej kroków = rzadsze przemalowywanie). */
  krokDl: 0.25,
  krokSily: 0.25,
  /** Słońce niżej niż `zanikOd` (°) – cień słabnie, przy `brakOd` znika (zmierzch, noc). */
  zanikOd: 8,
  brakOd: -1,
  /** Zachmurzenie poniżej `chmuryOd` nie osłabia cieni, przy pełnym zostaje `przyPelnych` siły. */
  chmuryOd: 0.25,
  przyPelnych: 0,
  /** Co ile ms gra przelicza słońce (sama zmiana kroku jest rzadsza: ~co 20–40 min). */
  coMs: 30_000,
};

/** Czas UTC i długość geograficzna bohatera. Przybliżenie NOAA z równaniem czasu.
 * Wschód/zachód przy −0,833° (górna krawędź tarczy i typowa refrakcja). */
export function wysokoscSlonca(lat: number, lon: number, d = new Date()): number {
  const rad = Math.PI / 180;
  const dni = d.getTime() / 86400000 - 10957.5; // od J2000
  const L = (280.46 + 0.9856474 * dni) * rad;
  const M = (357.528 + 0.9856003 * dni) * rad;
  const lambda = L + rad * (1.915 * Math.sin(M) + 0.02 * Math.sin(2 * M));
  const e = (23.439 - 0.0000004 * dni) * rad;
  const dec = Math.asin(Math.sin(e) * Math.sin(lambda));
  const ra = Math.atan2(Math.cos(e) * Math.sin(lambda), Math.cos(lambda));
  const H = (dni % 1) * 2 * Math.PI + lon * rad + L - ra;
  const phi = lat * rad;
  const s = Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H);
  return Math.asin(Math.max(-1, Math.min(1, s))) / rad;
}

/** Ciemna mapa: od godziny po zachodzie słońca w tym miejscu do wschodu (właściciel, 23 XII 2026).
 * Słońce jest pod horyzontem teraz i było już pod nim godzinę temu. */
export function nocnaMapa(lat: number, lon: number, d = new Date()): boolean {
  const pod = (t: number) => wysokoscSlonca(lat, lon, new Date(t)) < -0.833;
  return pod(d.getTime()) && pod(d.getTime() - 3_600_000);
}

/** Jasność nieba 0..1. Płynny zmierzch od +4,33° do końca zmierzchu cywilnego (−6°). */
export function jasnosc(stopnie: number) {
  const t = Math.min(1, Math.max(0, (stopnie + 6) / 10.334));
  return t * t * (3 - 2 * t);
}

export interface CienSlonca { /** długość względem dzisiejszej */ dl: number; /** 0 brak … 1 pełny */ sila: number }

/** Długość i siła cienia (zaokrąglone do kroków) z wysokości słońca (°) i zachmurzenia 0..1. */
export function cienZeSlonca(stopnie: number, chmury: number): CienSlonca {
  const C = CIEN_SLONCA;
  const krok = (v: number, k: number) => Math.round(v / k) * k;
  const tg = (a: number) => Math.tan((Math.max(1, a) * Math.PI) / 180);
  const dl = krok(Math.max(C.minDl, Math.min(C.maksDl, tg(C.wzorStopni) / tg(stopnie))), C.krokDl);
  const slonce = Math.max(0, Math.min(1, (stopnie - C.brakOd) / (C.zanikOd - C.brakOd)));
  const zakrycie = Math.max(0, Math.min(1, (chmury - C.chmuryOd) / (1 - C.chmuryOd)));
  const sila = krok(slonce * (1 - zakrycie * (1 - C.przyPelnych)), C.krokSily);
  return { dl, sila };
}

/** Dzisiejszy, stały cień (produkcja, podziemia, wyłączone). */
export const CIEN_STALY: CienSlonca = { dl: 1, sila: 1 };
