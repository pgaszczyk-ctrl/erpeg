// Compact HUD for small phones held sideways (owner, 29 Nov 2026, iPhone screenshot: „GUI zajmuje tyle miejsca, że nie da
// się grać”). Decided once per page from the screen's shorter side (the turned page keeps the same min), so the layout
// never jumps mid-game; `?kompakt=0|1` forces it for comparison.
const wymus = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('kompakt');

/** Shorter screen side up to this many CSS px on a touch screen = compact HUD. */
export const KOMPAKT_DO_PX = 500;

let stan: boolean | null = null;
export function hudKompakt(): boolean {
  if (stan !== null) return stan;
  if (wymus === '0' || wymus === '1') return (stan = wymus === '1');
  if (typeof window === 'undefined') return (stan = false);
  const dotyk = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const s = window.screen;
  const krotszy = Math.min(s?.width || window.innerWidth, s?.height || window.innerHeight, window.innerWidth, window.innerHeight);
  return (stan = dotyk && krotszy <= KOMPAKT_DO_PX);
}

/** Puts the `hud-kompakt` class on <body> (CSS of hud.ts / hudLive.ts reads it). */
export function zastosujKompakt() {
  if (typeof document !== 'undefined') document.body.classList.toggle('hud-kompakt', hudKompakt());
}

/** Shows `el` (class `pokaz`) for `ms`, then hides it again; a new call restarts the timer. */
const timery = new WeakMap<HTMLElement, number>();
export function pokazNaChwile(el: HTMLElement, ms: number) {
  el.classList.add('pokaz');
  const t = timery.get(el);
  if (t) window.clearTimeout(t);
  timery.set(el, window.setTimeout(() => el.classList.remove('pokaz'), ms));
}

/** The screen's safe-area insets (notch, rounded corners) in CSS px, for things drawn in the canvas. */
export function bezpieczneMarginesy(): { l: number; r: number; t: number; b: number } {
  if (typeof document === 'undefined') return { l: 0, r: 0, t: 0, b: 0 };
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
  document.body.append(d);
  const c = getComputedStyle(d);
  const v = { l: parseFloat(c.paddingLeft) || 0, r: parseFloat(c.paddingRight) || 0, t: parseFloat(c.paddingTop) || 0, b: parseFloat(c.paddingBottom) || 0 };
  d.remove();
  return v;
}
