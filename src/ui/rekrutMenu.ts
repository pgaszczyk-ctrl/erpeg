import { SKORY_51, WLOSY_51, type Plec } from '../content/wygladPostaci';
import { fryzura, losowyWyglad } from './postacEdytor';

const KLATKI = 10;
const OKRES = 2600;
/** The figure is computed at the map's own size (owner, 7 Dec 2026: "jak w grze, piksele ostre")… */
const WYSOKOSC_MAPY = 24;
/** …and shown enlarged by a whole number of CSS px per figure pixel (no smoothing). */
const POWIEKSZENIE = 4;
/** Empty frame pixels kept around the figure (in figure px). */
const ZAPAS = 1;

interface Klatka {
  id: number;
  w: number;
  h: number;
  px: ArrayBuffer;
}

export function podgladRekruta() {
  const el = document.createElement('canvas');
  el.className = 'm-rekrut';
  el.setAttribute('aria-hidden', 'true');
  const ctx = el.getContext('2d')!;
  const wyglady = { k: losowyWyglad('k'), m: losowyWyglad('m') };
  const bezRuchu = matchMedia('(prefers-reduced-motion: reduce)');
  let worker: Worker | undefined;
  let animacja = 0;

  const ustaw = (plec: Plec) => {
    worker?.terminate();
    cancelAnimationFrame(animacja);
    const w = wyglady[plec];
    const o = {
      styl: 'A', plec, fryz: fryzura(plec, w.f).chibi,
      kolory: {
        skora: SKORY_51[w.s].hex, wlosy: WLOSY_51[w.w].hex,
        mundur: '#293552', spodnie: '#554031',
      },
      helm: 1, helmTyp: 'kaszkiet', mankiet: 1, dol: 1, oddechMenu: true,
    };
    const renderer = new Worker(new URL('../chibi/chibi.worker.ts', import.meta.url), { type: 'module' });
    worker = renderer;
    const klatki: ImageData[] = [];
    let kadr = { x: 0, y: 0, w: 1, h: 1 };
    const rysuj = (klatka: ImageData) => {
      if (el.width !== kadr.w || el.height !== kadr.h) {
        el.width = kadr.w;
        el.height = kadr.h;
        el.style.width = `${kadr.w * POWIEKSZENIE}px`;
        el.style.height = `${kadr.h * POWIEKSZENIE}px`;
      }
      // The frame cut to the crop, pixel rows copied (no offset tricks: a negative putImageData offset drew nothing).
      const wyc = new ImageData(kadr.w, kadr.h);
      for (let y = 0; y < kadr.h; y++) {
        const od = ((y + kadr.y) * klatka.width + kadr.x) * 4;
        wyc.data.set(klatka.data.subarray(od, od + kadr.w * 4), y * kadr.w * 4);
      }
      ctx.putImageData(wyc, 0, 0);
    };
    /** One crop for every breathing frame (the union of their opaque pixels), so nothing jumps. */
    const policzKadr = () => {
      let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
      for (const k of klatki) for (let y = 0; y < k.height; y++) for (let x = 0; x < k.width; x++) {
        if (k.data[(y * k.width + x) * 4 + 3] < 20) continue;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
      const k0 = klatki[0];
      if (x1 < 0) return { x: 0, y: 0, w: k0.width, h: k0.height };
      x0 = Math.max(0, x0 - ZAPAS); y0 = Math.max(0, y0 - ZAPAS);
      x1 = Math.min(k0.width - 1, x1 + ZAPAS); y1 = Math.min(k0.height - 1, y1 + ZAPAS);
      return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
    };
    let gotowych = 0;
    renderer.onmessage = ({ data }: MessageEvent<Klatka>) => {
      if (worker !== renderer || !el.isConnected) {
        renderer.terminate();
        return;
      }
      const { id, w, h, px } = data;
      klatki[id] = new ImageData(new Uint8ClampedArray(px), w, h);
      if (++gotowych < KLATKI) return;
      renderer.terminate();
      worker = undefined;
      kadr = policzKadr();
      rysuj(klatki[0]);
      let ostatnia = 0;
      const start = performance.now();
      const krok = (teraz: number) => {
        if (!el.isConnected) return;
        // rAF's timestamp can be a little before `start`: never a negative frame.
        const i = bezRuchu.matches ? 0 : Math.floor((Math.max(0, teraz - start) % OKRES) / OKRES * KLATKI) % KLATKI;
        if (i !== ostatnia) rysuj(klatki[i]);
        ostatnia = i;
        animacja = requestAnimationFrame(krok);
      };
      animacja = requestAnimationFrame(krok);
    };
    renderer.onerror = () => renderer.terminate();
    for (let id = 0; id < KLATKI; id++) {
      renderer.postMessage({ id, o, yaw: 0.18, faza: id / KLATKI, H: WYSOKOSC_MAPY });
    }
  };
  ustaw('k');
  return { el, ustaw, wyglad: (plec: Plec) => wyglady[plec] };
}
