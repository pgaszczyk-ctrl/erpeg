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
      // The biggest sections only (scene methods are nested, so a frame has dozens).
      for (const [k, v] of Object.entries(kubel).filter(([, v]) => v >= 1).sort((a, b) => b[1] - a[1]).slice(0, 12)) s[k] = Math.round(v);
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

const ZMIERZONE = Symbol('zmierzone');
type Fn = (...a: unknown[]) => unknown;
function owin(obj: Record<string | symbol, unknown>, klucz: string, nazwa: string) {
  const f = obj[klucz];
  if (typeof f !== 'function' || (f as { [ZMIERZONE]?: boolean })[ZMIERZONE]) return;
  const g = function (this: unknown, ...a: unknown[]) {
    const t0 = performance.now();
    try { return (f as Fn).apply(this, a); } finally { dodaj(nazwa, performance.now() - t0); }
  };
  (g as unknown as { [ZMIERZONE]: boolean })[ZMIERZONE] = true;
  obj[klucz] = g;
}

/**
 * Where „logika” goes (owner, 7 Dec 2026: hitches of 200–400 ms of pure game logic on his PC, none of the named
 * sections): every method of the scene's class and the `update` of every helper object it holds get their own section
 * (`g.<method>` / `g.<field>`), plus the scene's update list (creatures' preUpdate). Nested calls count in both.
 * Called again a few seconds in, for helpers made later; wrapping twice is skipped.
 */
/** Passed to scale.on/off by reference: a wrapped copy would leave the first listener behind. */
const BEZ = new Set(['constructor', 'create', 'init', 'preload', 'update', 'fitZoom', 'layout', 'przerysujDialog']);

export function mierzScene(scena: object, p: string) {
  const o = scena as Record<string, unknown>;
  const proto = Object.getPrototypeOf(scena) as Record<string, unknown>;
  for (const k of Object.getOwnPropertyNames(proto)) {
    if (BEZ.has(k)) continue;
    const d = Object.getOwnPropertyDescriptor(proto, k);
    if (!d || typeof d.value !== 'function') continue;
    if (!Object.prototype.hasOwnProperty.call(o, k)) o[k] = d.value;
    owin(o, k, `${p}.${k}`);
  }
  for (const k of Object.keys(o)) {
    const v = o[k];
    if (!v || typeof v !== 'object' || k === 'sys' || k === 'game') continue;
    const u = v as Record<string, unknown>;
    if (typeof u.update === 'function' && !(u.update as { [ZMIERZONE]?: boolean })[ZMIERZONE]) {
      if (!Object.prototype.hasOwnProperty.call(u, 'update')) u.update = u.update as Fn;
      owin(u, 'update', `${p}.${k}`);
    }
  }
  const lista = (o.sys as { updateList?: Record<string, unknown> } | undefined)?.updateList;
  if (lista) {
    if (!Object.prototype.hasOwnProperty.call(lista, 'update')) lista.update = lista.update as Fn;
    owin(lista, 'update', `${p}.lista`);
  }
}
