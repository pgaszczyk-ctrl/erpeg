// Where a hitch went (owner, 7 Dec 2026: „co 2-3 sekundy gra się zacina”). Named sections add their time into the
// bucket of the current frame (between two Phaser steps – worker answers and tile downloads land between steps,
// so they count too); a frame longer than ZACIECIE_MS keeps its bucket in a short list for the slow-frame log.
// Costs one performance.now() pair per measured call.

export const ZACIECIE_MS = 50;
let kubel: Record<string, number> = {};
let suma: Record<string, number> = {};
let poprzedni = 0;
const zaciecia: { ms: number; t: number; s: Record<string, number> }[] = [];

/** Runs `fn`, adding its time to section `nazwa` of this frame. */
export function odcinek<T>(nazwa: string, fn: () => T): T {
  const t0 = performance.now();
  try {
    return fn();
  } finally {
    dodaj(nazwa, performance.now() - t0);
  }
}

export function dodaj(nazwa: string, ms: number) {
  kubel[nazwa] = (kubel[nazwa] ?? 0) + ms;
  suma[nazwa] = (suma[nazwa] ?? 0) + ms;
}

/** Called at the start of every Phaser step: closes the previous frame's bucket. */
export function nowaKlatka(t: number) {
  if (poprzedni) {
    const ms = t - poprzedni;
    if (ms > ZACIECIE_MS && ms < 1000) {
      const s: Record<string, number> = {};
      for (const [k, v] of Object.entries(kubel)) if (v >= 1) s[k] = Math.round(v);
      zaciecia.push({ ms: Math.round(ms), t: Math.round(t), s });
      if (zaciecia.length > 12) zaciecia.shift();
    }
  }
  poprzedni = t;
  kubel = {};
}

/** The last long frames with their sections (ms), newest last. */
export function ostatnieZaciecia() { return zaciecia.slice(); }

Object.assign(globalThis, { __dodajOdcinek: dodaj });
if (typeof window !== 'undefined') Object.assign(window, { __odcinki: { suma: () => suma, zaciecia: ostatnieZaciecia, zeruj: () => { suma = {}; zaciecia.length = 0; } } });
