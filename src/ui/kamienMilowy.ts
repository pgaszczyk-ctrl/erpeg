// Kamień milowy. Przeliczamy wyłącznie rysunek i jego pola dotyku, również przy uśpionej grze.
import type { RysunekKamienia } from '../kamienie/rysunek';
import { tx } from '../i18n';

let otwarte: HTMLElement | null = null;
export const kamienOtwarty = () => !!otwarte;

export function pokazKamien(draw: () => RysunekKamienia, loading: Promise<void> | undefined,
  onProwadz: (i: number) => void, onClose: () => void, rotate?: () => void) {
  const el = document.createElement('div');
  el.className = 'm-screen';
  el.id = 'kamien-milowy';
  el.style.cssText = 'position:fixed;inset:0;z-index:40;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:rgba(20,16,24,0.55);touch-action:none';
  const hint = document.createElement('div');
  hint.style.cssText = 'font:600 15px "Alegreya Sans",sans-serif;color:#ffe9c7;text-shadow:0 1px 0 #1e1a24,0 0 3px #1e1a24;text-align:center;max-width:90vw';
  const close = () => {
    el.remove();
    otwarte = null;
    onClose();
  };
  const button = (icon: string, label: string, right: number, run: () => void) => {
    const b = document.createElement('button');
    b.textContent = icon;
    b.setAttribute('aria-label', label);
    b.className = 'm-btn';
    b.style.cssText = `position:absolute;top:12px;right:${right}px;width:44px;height:44px;font-size:20px`;
    b.onclick = (e) => { e.stopPropagation(); run(); };
    el.append(b);
  };
  el.onclick = close;
  el.append(hint);
  if (rotate) button('↻', tx('Obróć kamerę', 'Rotate camera'), 64, rotate);
  button('✕', tx('Zamknij', 'Close'), 12, close);
  document.body.append(el);
  otwarte = el;

  const refresh = () => {
    if (otwarte !== el) return;
    const { canvas: c, wiersze } = draw();
    const fit = Math.min((innerWidth - 24) / c.width, (innerHeight * 0.72) / c.height);
    const skala = fit < 2 ? fit : Math.floor(fit);
    c.style.cssText = `width:${c.width * skala}px;height:${c.height * skala}px;image-rendering:pixelated;cursor:pointer;filter:drop-shadow(0 4px 0 rgba(0,0,0,.35))`;
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', tx('Kamień milowy', 'Milestone'));
    hint.textContent = wiersze.length ? tx('Dotknij nazwy, a strzałka poprowadzi tam drogą.', 'Tap a name and the arrow will guide you there.')
      : loading ? tx('Odczytywanie…', 'Reading…') : tx('Litery starł czas.', 'Time has worn the letters away.');
    c.onclick = (e) => {
      e.stopPropagation();
      // offsetX/Y stay in the canvas axes on an upright phone with a rotated page.
      const px = (e.offsetX / c.clientWidth) * c.width, py = (e.offsetY / c.clientHeight) * c.height;
      const i = wiersze.findIndex((w) => px >= w.x && px <= w.x + w.w && py >= w.y && py <= w.y + w.h);
      if (i >= 0) { close(); onProwadz(i); }
    };
    el.querySelector('canvas')?.remove();
    el.prepend(c);
  };
  refresh();
  if (loading) void loading.then(() => { loading = undefined; refresh(); });
  return refresh;
}
