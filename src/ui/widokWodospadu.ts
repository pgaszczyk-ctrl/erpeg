// „Popatrz w górę” (właściciel, 24.12.2026): pełnoekranowe ujęcie spod wielkiego wodospadu. Kamera z góry schodzi za plecy
// bohatera, podnosi się wzdłuż wody aż po niebo i zostaje na obrazie z całym wodospadem. Dotknięcie albo klawisz zamyka.
import type { OpisWodospadu } from '../gen/wodospad';
import { WIDOK_MS } from '../gen/widokWodospadu';
import type { Obraz } from '../gen/wspolne';
import { tx } from '../i18n';

const STYL = `
#widok{position:fixed;inset:0;z-index:60;background:#0c1418;opacity:0;transition:opacity .45s;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none}
#widok.on{opacity:1}
#widok canvas{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated}
#widok p{position:absolute;left:0;right:0;bottom:max(14px,env(safe-area-inset-bottom));margin:0;text-align:center;pointer-events:none;color:#fff6dc;opacity:0;transition:opacity .8s;text-shadow:0 2px 0 #1e1a24,2px 0 0 #1e1a24,-2px 0 0 #1e1a24,0 -2px 0 #1e1a24,0 4px 0 #1e1a24}
#widok.koniec p{opacity:1}
#widok b{display:block;font:32px var(--font-naglowki);line-height:1}
#widok span{font:17px var(--font-karty)}
@media (max-height:480px){#widok b{font-size:25px}#widok span{font-size:15px}}`;

let otwarty: (() => void) | null = null;
export const widokOtwarty = () => !!otwarty;
export const zamknijWidok = () => otwarty?.();

export interface GotowyWidok { pokaz(koniec: () => void): void; porzuc(): void }

/** Liczy scenę w tle; `gotowe` dostaje ją dopiero, gdy pierwsza klatka może wejść od razu. Bez Web Workera po prostu nic nie pokaże. */
export function przygotujWidok(opis: OpisWodospadu, bohater: Obraz, jasno: number, nazwa: string, gotowe: (w: GotowyWidok | null) => void): () => void {
  let w: Worker;
  try { w = new Worker(new URL('../gen/widok.worker.ts', import.meta.url), { type: 'module' }); } catch { gotowe(null); return () => {}; }
  const porzuc = () => w.terminate();
  w.onerror = () => { porzuc(); gotowe(null); };
  w.onmessage = () => gotowe({ porzuc, pokaz: (koniec) => pokaz(w, nazwa, koniec) });
  w.postMessage({ opis, bohater, jasno });
  return porzuc;
}

function pokaz(w: Worker, nazwa: string, koniec: () => void) {
  if (!document.getElementById('widok-styl')) { const s = document.createElement('style'); s.id = 'widok-styl'; s.textContent = STYL; document.head.append(s); }
  const okno = document.createElement('div'), c = document.createElement('canvas'), p = document.createElement('p'), b = document.createElement('b'), n = document.createElement('span');
  okno.id = 'widok'; okno.setAttribute('role', 'img'); okno.setAttribute('aria-label', nazwa);
  b.textContent = nazwa;
  n.textContent = matchMedia('(pointer: coarse)').matches ? tx('Dotknij, żeby wrócić', 'Tap to go back') : tx('Kliknij albo naciśnij spację, żeby wrócić', 'Click or press Space to go back');
  p.append(b, n); okno.append(c, p); document.body.append(okno);
  const g = c.getContext('2d')!, spokoj = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let start = 0, zamkniete = false, nastepna = 0;
  // Piksel obrazu = całkowita liczba pikseli ekranu, wysokość kadru ok. 290 px.
  const rozmiar = () => { const dpr = window.devicePixelRatio || 1, k = Math.max(1, Math.round((innerHeight * dpr) / 290)); return { w: Math.ceil((innerWidth * dpr) / k), h: Math.ceil((innerHeight * dpr) / k) }; };
  const popros = (px?: ArrayBuffer) => {
    if (zamkniete) return;
    const teraz = performance.now(), t = spokoj ? WIDOK_MS : start ? Math.max(0, teraz - start) : 0;
    if (start && t > WIDOK_MS - 2200) okno.classList.add('koniec');
    w.postMessage({ t, ...rozmiar(), px }, px ? [px] : []);
  };
  w.onmessage = (e: MessageEvent<{ w: number; h: number; px: ArrayBuffer }>) => {
    if (zamkniete) return;
    const d = e.data;
    if (c.width !== d.w || c.height !== d.h) { c.width = d.w; c.height = d.h; }
    g.putImageData(new ImageData(new Uint8ClampedArray(d.px as ArrayBuffer), d.w, d.h), 0, 0);
    if (!start) { start = performance.now() + 250; requestAnimationFrame(() => okno.classList.add('on')); }
    // Najwyżej 30 klatek na sekundę: wystarcza, a telefon się nie grzeje.
    const czekaj = Math.max(0, nastepna - performance.now());
    nastepna = Math.max(nastepna, performance.now()) + 33;
    setTimeout(() => requestAnimationFrame(() => popros(d.px)), czekaj);
  };
  const zamknij = () => {
    if (zamkniete) return;
    zamkniete = true; otwarty = null;
    w.terminate();
    removeEventListener('keydown', klawisz, true);
    okno.classList.remove('on');
    okno.style.pointerEvents = 'none';
    setTimeout(() => okno.remove(), 460);
    koniec();
  };
  const otwartoAt = performance.now();
  const klawisz = (e: KeyboardEvent) => { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat && performance.now() - otwartoAt > 500) zamknij(); };
  // Gest, który przyprowadził bohatera pod wodospad, nie może od razu zamknąć widoku.
  okno.addEventListener('pointerup', (e) => { e.stopPropagation(); if (performance.now() - otwartoAt > 700) zamknij(); });
  for (const n of ['pointerdown', 'touchstart', 'touchmove', 'touchend', 'mousedown', 'click']) okno.addEventListener(n, (e) => e.stopPropagation());
  addEventListener('keydown', klawisz, true);
  otwarty = zamknij;
  w.onerror = zamknij;
  popros();
}
