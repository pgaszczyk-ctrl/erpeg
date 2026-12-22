import { naIPhonie } from './instalacja';
import { hudKompakt } from './ui/kompakt';
// How many canvas pixels per CSS pixel the game draws. 1 = like before (the
// browser enlarges the picture on phones); 2 = the phone's real pixels, so the
// detailed 64 px characters stay sharp. `?ostrosc=1|2` forces it (tests).
// Scenes lay out the HUD in CSS pixels: UIScene zooms its camera by OSTROSC,
// GameScene multiplies its zoom by it.

const forced = Number(new URLSearchParams(location.search).get('ostrosc'));
/** Remembered on a phone that was too slow at the sharper picture (see watchSpeed). A new key on 27 Oct 2026: the
 * game got much lighter, so phones that were switched to the plain picture before get measured once more. */
const SLOW_KEY = 'exp-ostrosc-2';
const slow = (() => {
  try {
    return localStorage.getItem(SLOW_KEY) === '1';
  } catch {
    return false;
  }
})();
/** A computer (mouse, no touch screen): its screen usually has 1–1.5 device px per CSS px. */
const komputer = typeof matchMedia === 'function' && matchMedia('(pointer: fine)').matches && !matchMedia('(pointer: coarse)').matches;
/**
 * Smaller desktop windows draw at least 2 canvas px per CSS px (owner, 11 Oct 2026: on a computer the game looked
 * „poszarpana”): at 1 px the world's pixels landed on 2 or 3 screen px by turns; now every world pixel
 * is a whole number of canvas px and the browser shrinks the picture smoothly to the screen.
 */
/** A laptop running on battery (index.html asks the Battery API before the game loads; Chrome/Edge only). */
export const NA_BATERII = (globalThis as { __naBaterii?: boolean }).__naBaterii === true;
// A native 1:1 desktop already displays every rendered pixel. Don't allocate
// a 7+ MP buffer for a Full HD window on the first visit (before watchSpeed).
const duzeOkno = komputer && window.devicePixelRatio === 1 && window.innerWidth * window.innerHeight >= 1_600_000;
// Start at the lighter resolution on iPhone, including the first session. Keep the explicit override.
export const OSTROSC = forced >= 1 && forced <= 3 ? Math.floor(forced) : slow || duzeOkno || naIPhonie() ? 1
  : komputer && !NA_BATERII ? Math.max(2, Math.min(3, Math.ceil(window.devicePixelRatio || 1)))
  : Math.max(1, Math.min(2, Math.floor(window.devicePixelRatio || 1)));

/** Below this many frames a second the sharper picture is too much for the phone. Was 35 (owner, 28 Oct 2026: still
 * felt slow – a phone at ~39 fps kept 4× the pixels; its processor had become 3× lighter, so the plain picture runs smooth). */
const MIN_FPS = 50;

/**
 * After 15 s of playing, measures the frame rate for 10 s; a phone that can't
 * keep up with the sharper picture gets the plain one from the next start.
 */
export function watchSpeed(fps: () => number, playing: () => boolean) {
  if (OSTROSC === 1 || forced) return;
  let played = 0;
  const samples: number[] = [];
  const t = setInterval(() => {
    if (document.hidden || !playing()) return;
    if (++played <= 15) return;
    samples.push(fps());
    if (samples.length < 10) return;
    clearInterval(t);
    const avg = samples.reduce((a, b) => a + b, 0) / samples.length;
    if (avg < MIN_FPS) {
      try {
        localStorage.setItem(SLOW_KEY, '1');
      } catch {
        /* private window: stays sharp */
      }
    }
  }, 1000);
}

/** Size of the game's box in CSS pixels. */
export function cssSize(el: HTMLElement) {
  return { w: el.clientWidth || window.innerWidth, h: el.clientHeight || window.innerHeight };
}

/** The bigger picture for children (owner, 6 Oct 2026: kids couldn't make out the details): ~30 % closer. */
export const PRZYBLIZENIE = 1.3;
/** Third step (owner, 27 Oct 2026: „dodaj jeszcze jeden poziom zooma, 2x bliżej niż obecny default”). */
export const PRZYBLIZENIE_MOCNE = 2;
const ZOOM_KEY = 'exp-przyblizenie';
// Show the entire slope initially, and keep preview zoom choices out of normal play.
const previewZoom = import.meta.env?.VITE_TEST === '1' && ['rury','kasprowy'].includes(new URLSearchParams(location.search).get('makieta') ?? '');
// Touch screens (compact HUD) start one step closer (owner, 29 Nov 2026: the hero was tiny next to the HUD); a choice made
// with the magnifier is remembered as before.
/** 0 = the usual picture, 1 = ~30 % closer, 2 = twice as close (remembered on this device). */
let automat = false;
export const automatycznaKamera = () => automat;
let zoomPoziom = (() => {
  try {
    if(previewZoom)return 0;
    const zapis = localStorage.getItem(ZOOM_KEY);
    automat = zapis === null;
    const v = Number(zapis);
    if (zapis === null && hudKompakt()) return 1;
    return v === 1 || v === 2 ? v : 0;
  } catch {
    return 0;
  }
})();
/** Is a bigger picture on (any step)? */
export const przyblizenie = () => zoomPoziom > 0;
export const poziomPrzyblizenia = () => zoomPoziom;
/** The game camera's zoom for the usual one `z` at the current step (whole canvas px per map px). */
export function zoomZPrzyblizeniem(z: number, krok = 1, poziom = zoomPoziom) {
  // `krok`: the zoom is kept a multiple of it – the 09 world is painted at 2 picture px per map px, and at an odd zoom
  // each of them fell on 1.5 or 2.5 screen px: the cobbles and roofs "crawled" and flickered while walking (owner,
  // 27 Oct 2026). Every step is at least one `krok` closer than the one before.
  const dol = (v: number) => Math.max(krok, Math.floor(v / krok) * krok);
  const gora = (v: number) => Math.max(krok, Math.ceil(v / krok) * krok);
  const z0 = dol(z);
  const z1 = Math.max(z0 + krok, gora(z0 * PRZYBLIZENIE));
  if (poziom === 1) return z1;
  if (poziom === 2) return Math.max(z1 + krok, gora(z0 * PRZYBLIZENIE_MOCNE));
  return z0;
}
/** Keep the three manual steps in order. Offer auto again after one full cycle.
 * Returning to the original step restores the default on this device. */
export function nastepnePrzyblizenie(dopuszczaAutomat = false) {
  const powrot = dopuszczaAutomat && !previewZoom && !automat && zoomPoziom === Number(hudKompakt());
  if (!powrot) zoomPoziom = (zoomPoziom + 1) % 3;
  automat = powrot;
  try {
    if (powrot) localStorage.removeItem(ZOOM_KEY);
    else if (!previewZoom) localStorage.setItem(ZOOM_KEY, String(zoomPoziom));
  } catch {
    /* no storage: only for this visit */
  }
  return zoomPoziom;
}

/** One scale in canvas pixels. Only transitions may leave the terrain pixel grid. */
export class KameraSpaceru {
  private tryb = '';
  private kandydat = '';
  private trwa = 0;
  private od = 0;
  private czas = 0;
  private start: number;
  private cel: number;
  private readonly zwykla: number;
  private readonly spacer: number;
  private readonly bieg: number;
  private readonly jazda: number;

  constructor(zwykla: number, siatka: number, poczatek: number) {
    this.zwykla = zwykla;
    const ostry = (ratio: number) => Math.round(zwykla * ratio / siatka) * siatka;
    const marszG01 = Math.max(ostry(1.45), poczatek, hudKompakt() ? 4 * OSTROSC : 0);
    const biegG01 = hudKompakt() && zwykla <= 2 * OSTROSC ? poczatek : ostry(1.2);
    // Keep an integral terrain grid. For equal distances prefer the wider view.
    const blisko = (z: number) => Math.max(siatka, Math.ceil(z / siatka - .5) * siatka);
    this.spacer = blisko(marszG01 * 1.25);
    this.bieg = Math.min(this.spacer, blisko(biegG01 * 1.10));
    this.jazda = Math.max(zwykla, blisko(biegG01 * .90));
    this.cel = this.start = poczatek;
  }

  krok(ms: number, z: number, ruch: boolean, biegnie: boolean, walka: boolean, celowanie: boolean, jazda = false) {
    if (celowanie) return z;
    const dt = Math.min(50, ms);
    // A brief stop never pumps the camera. Settle into the walking view after a pause.
    const nowy = walka ? 'walka' : jazda ? 'jazda' : ruch && biegnie ? 'bieg' : 'spacer';
    if (nowy !== this.kandydat) {
      this.kandydat = nowy;
      this.trwa = 0;
    }
    this.trwa += dt;
    const zwloka = walka ? 100 : this.tryb === 'walka' ? 1000 : jazda || (ruch && biegnie) ? 240 : ruch ? 380 : 850;
    if (nowy && nowy !== this.tryb && this.trwa >= zwloka) {
      this.tryb = nowy;
      const cel = walka ? this.zwykla : jazda ? this.jazda : nowy === 'bieg' ? this.bieg : this.spacer;
      if (cel !== this.cel) {
        this.cel = cel;
        this.start = z;
        this.od = 0;
        this.czas = walka ? 560 : 820;
      }
    }
    if (this.od >= this.czas) return z;
    this.od += dt;
    if (this.od >= this.czas) return this.cel;
    const u = this.od / this.czas;
    return this.start + (this.cel - this.start) * u * u * (3 - 2 * u);
  }
}
