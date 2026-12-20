// Phones play landscape, held like a game pad (owner, 26 Oct 2026; new-controls test, walka/live.ts). While a touch
// phone stands upright the game is shown turned on its side (obrot.ts; owner, 27 Oct 2026: no „turn your phone”
// card – the player sees the sideways game and turns the phone). On the first touch the game asks for full screen
// and locks landscape where the browser allows it (Android Chrome).
import { jakoAplikacja, trwaInstalacja } from '../instalacja';
import type Phaser from 'phaser';
import { resetTouch, resetKeys } from '../controls';
import { ustawObrot, ekranPionowo, jestObrocone } from '../obrot';
import { live } from '../walka/live';

let gra: Phaser.Game | null = null;
/** The login button was tapped: the page turns already under the loading cover (przedWejsciem). */
let wchodzi = false;
/** Only one fullscreen request or orientation lock may be pending. */
let wPelnym = false;
/** A scene restart ends one game scene and starts the next one: the page stays turned in between. */
let zwolnij: ReturnType<typeof setTimeout> | null = null;
let zablokowano = false;
let sluchacze = false;

const telefon = () => window.matchMedia('(pointer: coarse)').matches;

function sprawdz() {
  if (!gra && !wchodzi && !jakoAplikacja()) return;
  const obroc = telefon() && ekranPionowo();
  if (obroc === jestObrocone()) {
    if (obroc) ustawObrot(true); // keeps the turned size up to date
    return;
  }
  resetTouch();
  resetKeys();
  ustawObrot(obroc);
}

type WebKitRoot = HTMLElement & { webkitRequestFullscreen?: () => void | Promise<void> };
type WebKitDocument = Document & { webkitFullscreenElement?: Element; webkitFullscreenEnabled?: boolean };
const pelny = () => document.fullscreenElement || (document as WebKitDocument).webkitFullscreenElement;

/** A failed request (e.g. automatic login without activation) must not consume the next real gesture. */
async function zablokuj() {
  if (wPelnym || !telefon() || trwaInstalacja()) return;
  const root = document.documentElement as WebKitRoot;
  wPelnym = true;
  try {
    if (!pelny() && !jakoAplikacja()) {
      if (root.requestFullscreen && document.fullscreenEnabled !== false)
        await root.requestFullscreen({ navigationUI: 'hide' });
      else if (root.webkitRequestFullscreen && (document as WebKitDocument).webkitFullscreenEnabled !== false)
        await root.webkitRequestFullscreen();
      else return; // A Safari tab with video-only fullscreen. The page still turns in sprawdz().
    }
    if (!zablokowano && (gra || wchodzi || jakoAplikacja()) && screen.orientation) {
      await (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.('landscape');
      zablokowano = true;
    }
  } catch {
    // Orientation lock is optional. The turned page works without it.
    if (pelny() || jakoAplikacja()) zablokowano = true;
  } finally {
    wPelnym = false;
  }
}

function sluchaj() {
  if (sluchacze) return;
  sluchacze = true;
  // iOS reports the new size late after a turn (sometimes after the last resize event): check again a few times.
  let pozne: number[] = [];
  const jeszczeRaz = () => {
    pozne.forEach(clearTimeout);
    pozne = [150, 400, 800, 1500].map((t) => window.setTimeout(sprawdz, t));
  };
  window.addEventListener('resize', () => { sprawdz(); jeszczeRaz(); });
  window.addEventListener('orientationchange', jeszczeRaz);
  window.visualViewport?.addEventListener('resize', jeszczeRaz);
}

/**
 * Called from the tap on a login button (owner, 28 Oct 2026: the game started upright with the HUD in the wrong
 * place, then turned in the middle of play): full screen + landscape lock right in that tap, and the page turned
 * before the loading cover, so the game is laid out sideways from its first frame.
 */
export function przedWejsciem() {
  if (!telefon() || !live()) return;
  wchodzi = true;
  sluchaj();
  void zablokuj();
  sprawdz();
}

/** The login failed: the menu upright again. */
export function anulujWejscie() {
  if (!wchodzi) return;
  wchodzi = false;
  if (!gra && !jakoAplikacja()) ustawObrot(false);
}

// Capture the first activation, even on the menu. Some browsers expose only the prefixed events.
export function pelnyEkranOdDotyku() {
  // Installed iOS apps can ignore manifest orientation, even on the first screen.
  if (jakoAplikacja() && telefon()) {
    sluchaj();
    sprawdz();
    void zablokuj();
  }
  const tap = (e: Event) => {
    if (e.target instanceof Element && e.target.closest('[data-install-link], #instalacja')) return;
    if (!pelny() || !zablokowano) void zablokuj();
  };
  const changed = () => {
    if (!pelny()) zablokowano = false;
    sprawdz();
  };
  window.addEventListener('pointerup', tap, { passive: true, capture: true });
  window.addEventListener('touchend', tap, { passive: true, capture: true });
  document.addEventListener('fullscreenchange', changed);
  document.addEventListener('webkitfullscreenchange', changed);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { changed(); void zablokuj(); }
  });
}

export function wymusPoziom(game: Phaser.Game) {
  if (zwolnij) { clearTimeout(zwolnij); zwolnij = null; }
  gra = game;
  void zablokuj();
  wchodzi = false;
  sluchaj();
  sprawdz();
}

/** Leaving the game (menu): the page upright again – a moment later, so a scene restart doesn't turn it back and forth. */
export function zwolnijPoziom() {
  gra = null;
  if (zwolnij) clearTimeout(zwolnij);
  zwolnij = setTimeout(() => { zwolnij = null; if (!gra && !wchodzi && !jakoAplikacja()) ustawObrot(false); }, 400);
}
