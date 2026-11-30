// Compact HUD on touch screens (owner, 29 Nov 2026, iPhone screenshot: „GUI zajmuje tyle miejsca, że nie da się grać”;
// 30 Nov: „też na innych urządzeniach, np. Galaxy S9; tablet trzymany dwoma rękami – joystick blisko krawędzi i
// odpowiednio wyskalowany”). Every touch screen (phones and tablets) gets it; the controls grow with the screen's
// shorter side (`skalaKontrolek`). Decided once per page, so the layout never jumps mid-game; `?kompakt=0|1` forces it.
const wymus = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('kompakt');

/** Shorter screen side (CSS px) at which the controls have their phone size, and the size where they stop growing. */
export const SKALA_OD_PX = 390;
export const SKALA_DO_PX = 820;
/** The controls' size on the biggest tablets (× the phone size). */
export const SKALA_MAKS = 1.45;

let stan: boolean | null = null;
export function hudKompakt(): boolean {
  if (stan !== null) return stan;
  if (wymus === '0' || wymus === '1') return (stan = wymus === '1');
  if (typeof window === 'undefined') return (stan = false);
  const dotyk = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  return (stan = dotyk);
}

/** The screen's shorter side in CSS px (the same for an upright phone and its turned page). */
function krotszyBok() {
  if (typeof window === 'undefined') return SKALA_OD_PX;
  const s = window.screen;
  return Math.min(s?.width || window.innerWidth, s?.height || window.innerHeight, window.innerWidth, window.innerHeight);
}

/** How much bigger the compact controls are: 1 on phones, growing on tablets up to SKALA_MAKS (so thumbs of a
 * two-handed grip still reach them, and they don't look like stamps on a big screen). */
let skala: number | null = null;
export function skalaKontrolek(): number {
  if (skala !== null) return skala;
  if (!hudKompakt()) return (skala = 1);
  const t = Math.max(0, Math.min(1, (krotszyBok() - SKALA_OD_PX) / (SKALA_DO_PX - SKALA_OD_PX)));
  return (skala = Math.round((1 + t * (SKALA_MAKS - 1)) * 100) / 100);
}

/** Puts the `hud-kompakt` class on <body> (CSS of hud.ts / hudLive.ts reads it). */
export function zastosujKompakt() {
  if (typeof document === 'undefined') return;
  document.body.classList.toggle('hud-kompakt', hudKompakt());
  document.body.style.setProperty('--ks', String(skalaKontrolek()));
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
