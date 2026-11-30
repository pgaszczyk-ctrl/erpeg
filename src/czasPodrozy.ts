/**
 * Hero speed and how distances are shown (owner, 30 Nov 2026, „życie miasta – wdrożenie”, task 1).
 *
 * The hero walks PREDKOSC_PIESZO_KMH (60 km/h ≈ 32 px/s at 1.92 px/m), so 1 km = 1 minute. The player never sees
 * kilometres or metres: every distance on screen is a walking time from `formatCzasPodrozy`. Coordinates, thresholds
 * and maths stay in metres/km in the code – only the text changes. No DOM, no Phaser (unit-tested in Node).
 */
/** „ok.” / „about”: i18n.ts tells us the language (no import here, so Node tests can load this file). */
let angielski = false;
export function ustawJezykCzasu(jezyk: 'pl' | 'en') { angielski = jezyk === 'en'; }

/** Base walking speed in km/h; vehicles, level and hotel bonuses multiply it (Player.ts, settings.ts). */
export const PREDKOSC_PIESZO_KMH = 60;

/** Map pixels per metre at the plain world scale (CityMap.PX_PER_M without SKALA_SWIATA). */
const PX_NA_M = 1.92;

/** Walking speed in px/s for a km/h value and a world-scale factor. */
export function pxNaSekunde(kmh: number, skala = 1) {
  return (kmh / 3.6) * PX_NA_M * skala;
}

/**
 * The time to cover `metry` at `predkoscKmh` (default: on foot, whatever the hero rides now – owner: „napis jest stały
 * i przewidywalny”), e.g. 400 m → „<1 min”, 7.4 km → „ok. 7 min”, 100 km → „ok. 1 h 40 min”, 120 km → „ok. 2 h”,
 * 730 km → „ok. 12 h”. Trains pass their own speed (150 km/h: 100 km → „ok. 40 min”).
 */
export function formatCzasPodrozy(metry: number, predkoscKmh = PREDKOSC_PIESZO_KMH): string {
  const t = formatCzasKrotki(metry, predkoscKmh);
  return t.startsWith('<') ? t : `${angielski ? 'about' : 'ok.'} ${t}`;
}

/**
 * The bare time without „ok.” (for a sentence that already says „jakieś”, a map scale, a milestone's carving):
 * same rounding as formatCzasPodrozy – „<1 min”, „7 min”, „1 h 40 min”, „2 h”, „12 h”.
 */
export function formatCzasKrotki(metry: number, predkoscKmh = PREDKOSC_PIESZO_KMH): string {
  const min = (Math.max(0, metry) / 1000 / predkoscKmh) * 60;
  if (min < 1) return '<1 min';
  if (min <= 60) return `${Math.max(1, Math.round(min))} min`;
  if (min < 600) {
    const r = Math.round(min / 5) * 5;
    const h = Math.floor(r / 60), m = r % 60;
    return m ? `${h} h ${m} min` : `${h} h`;
  }
  return `${Math.round(min / 60)} h`;
}

/** The same for kilometres (most of the game keeps distances in km). */
export function formatCzasKm(km: number, predkoscKmh = PREDKOSC_PIESZO_KMH) {
  return formatCzasPodrozy(km * 1000, predkoscKmh);
}
