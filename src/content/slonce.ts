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

/** Wysokość słońca nad horyzontem w stopniach (deklinacja z dnia roku, godzina słoneczna z długości i strefy czasowej urządzenia). */
export function wysokoscSlonca(lat: number, lon: number, d = new Date()): number {
  const start = new Date(d.getFullYear(), 0, 0);
  const doy = Math.floor((d.getTime() - start.getTime()) / 86400000);
  const decl = (-23.44 * Math.PI / 180) * Math.cos((2 * Math.PI / 365) * (doy + 10));
  const phi = (lat * Math.PI) / 180;
  const tz = -d.getTimezoneOffset() / 60;
  const noon = 12 + tz - lon / 15;
  const h = d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
  const H = ((h - noon) * 15 * Math.PI) / 180;
  const s = Math.sin(phi) * Math.sin(decl) + Math.cos(phi) * Math.cos(decl) * Math.cos(H);
  return (Math.asin(Math.max(-1, Math.min(1, s))) * 180) / Math.PI;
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
