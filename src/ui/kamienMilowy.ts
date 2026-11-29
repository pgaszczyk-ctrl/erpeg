// Zbliżenie kamienia milowego (właściciel, 29.11.2026: „zamiast menu kamieni chciałbym takie coś widzieć”): rysunek
// z src/kamienie/rysunek.ts powiększony w pikselach na środku ekranu. Dotknięcie wyrytej nazwy = „Prowadź”,
// dotknięcie obok, ✕ albo Escape zamyka.
import type { RysunekKamienia } from '../kamienie/rysunek';
import { tx } from '../i18n';

let otwarte: HTMLElement | null = null;
export const kamienOtwarty = () => !!otwarte;

export function pokazKamien(r: RysunekKamienia, podpowiedz: boolean, onProwadz: (i: number) => void, onClose: () => void) {
  zamknij();
  const el = document.createElement('div');
  el.className = 'm-screen';
  el.id = 'kamien-milowy';
  el.style.cssText = 'position:fixed;inset:0;z-index:40;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:rgba(20,16,24,0.55);touch-action:none';
  const skala = Math.max(2, Math.floor(Math.min((innerWidth - 24) / r.canvas.width, (innerHeight * 0.72) / r.canvas.height)));
  const c = r.canvas;
  c.style.cssText = `width:${c.width * skala}px;height:${c.height * skala}px;image-rendering:pixelated;cursor:pointer;filter:drop-shadow(0 4px 0 rgba(0,0,0,.35))`;
  c.setAttribute('role', 'img');
  c.setAttribute('aria-label', tx('Kamień milowy', 'Milestone'));
  const hint = document.createElement('div');
  hint.style.cssText = 'font:600 15px "Alegreya Sans",sans-serif;color:#ffe9c7;text-shadow:0 1px 0 #1e1a24,0 0 3px #1e1a24;text-align:center;max-width:90vw';
  hint.textContent = podpowiedz ? tx('Dotknij nazwy, a strzałka poprowadzi tam drogą.', 'Tap a name and the arrow will guide you there.') : tx('Litery starł czas.', 'Time has worn the letters away.');
  const x = document.createElement('button');
  x.textContent = '✕';
  x.setAttribute('aria-label', tx('Zamknij', 'Close'));
  x.className = 'm-btn';
  x.style.cssText = 'position:absolute;top:12px;right:12px;width:44px;height:44px;font-size:20px';
  const zamknijIOddaj = () => { zamknij(); onClose(); };
  x.onclick = (e) => { e.stopPropagation(); zamknijIOddaj(); };
  c.onclick = (e) => {
    e.stopPropagation();
    // offsetX/Y are in the element's own (untransformed) box – also when the page is turned on an upright phone.
    const px = (e.offsetX / c.clientWidth) * c.width, py = (e.offsetY / c.clientHeight) * c.height;
    const i = r.wiersze.findIndex((w) => px >= w.x && px <= w.x + w.w && py >= w.y && py <= w.y + w.h);
    if (i >= 0) { zamknijIOddaj(); onProwadz(i); }
  };
  el.onclick = zamknijIOddaj;
  el.append(c, hint, x);
  document.body.append(el);
  otwarte = el;
}

function zamknij() {
  otwarte?.remove();
  otwarte = null;
}
