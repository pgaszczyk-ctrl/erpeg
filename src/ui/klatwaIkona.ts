// Ikona Klątwy przy portrecie (atlas łowisk, etap 4): okrągła mosiężna plakietka pod portretem bohatera z rysunkiem
// stanu (udar: palące słońce, pech: czarne oko) i sekundami do końca. Dotknięcie = krótki opis. Rysowane kodem (SVG).
import { KLATWA_TEKSTY } from '../content/legendy';

const SVG = {
  udar: '<svg viewBox="0 0 16 16" width="20" height="20" shape-rendering="crispEdges"><circle cx="8" cy="8" r="4" fill="#ffb030" stroke="#1e1a24"/>'
    + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = i * Math.PI / 4; return `<rect x="${(8 + Math.cos(a) * 6.2 - 0.8).toFixed(1)}" y="${(8 + Math.sin(a) * 6.2 - 0.8).toFixed(1)}" width="1.6" height="1.6" fill="#e0502a"/>`; }).join('') + '</svg>',
  pech: '<svg viewBox="0 0 16 16" width="20" height="20" shape-rendering="crispEdges"><ellipse cx="8" cy="8" rx="6.5" ry="4.2" fill="#f0e8d8" stroke="#1e1a24"/><circle cx="8" cy="8" r="2.6" fill="#8a2a2a"/><circle cx="8" cy="8" r="1.2" fill="#101010"/></svg>',
};

let el: HTMLDivElement | null = null;
let typ: 'udar' | 'pech' | null = null;

function pozycja() {
  if (!el) return;
  const p = document.querySelector('.tel-portret, #hud .hud-av') as HTMLElement | null;
  const r = p?.getBoundingClientRect();
  if (r && r.width) { el.style.left = `${Math.round(r.right - 14)}px`; el.style.top = `${Math.round(r.bottom - 14)}px`; }
  else { el.style.left = '12px'; el.style.top = '96px'; }
}

/** Pokaż/odśwież ikonę (sekundy do końca) albo schowaj (null). */
export function ikonaKlatwy(t: 'udar' | 'pech' | null, sekundy = 0, toast?: (s: string) => void) {
  if (!t) { el?.remove(); el = null; typ = null; return; }
  if (!el) {
    el = document.createElement('div');
    el.id = 'klatwa-ikona';
    el.style.cssText = 'position:fixed;z-index:6;width:30px;height:30px;border-radius:50%;background:#3a2a2a;border:2px solid #c8a048;'
      + 'box-shadow:0 0 0 1px #1e1a24,0 2px 0 #1e1a24;display:flex;align-items:center;justify-content:center;cursor:pointer;'
      + 'animation:klatwaPuls 1.6s ease-in-out infinite;';
    const s = document.createElement('style');
    s.textContent = '@keyframes klatwaPuls{0%,100%{box-shadow:0 0 0 1px #1e1a24,0 0 0 0 rgba(200,40,40,.0)}50%{box-shadow:0 0 0 1px #1e1a24,0 0 8px 2px rgba(200,40,40,.55)}}'
      + '#klatwa-ikona b{position:absolute;right:-6px;bottom:-6px;font:700 10px/1 "Pixelify Sans",sans-serif;color:#fff;background:#1e1a24;border-radius:6px;padding:1px 3px}';
    el.append(s);
    el.addEventListener('pointerdown', (ev) => { ev.stopPropagation(); if (typ) toast?.(`${KLATWA_TEKSTY[typ].nazwa()}: ${KLATWA_TEKSTY[typ].opis()}`); });
    document.body.append(el);
  }
  if (typ !== t) {
    typ = t;
    for (const c of [...el.children]) if (c.tagName !== 'STYLE') c.remove();
    el.insertAdjacentHTML('beforeend', SVG[t] + '<b></b>');
    el.title = KLATWA_TEKSTY[t].nazwa();
  }
  const b = el.querySelector('b');
  if (b) b.textContent = String(Math.max(0, Math.ceil(sekundy)));
  pozycja();
}
