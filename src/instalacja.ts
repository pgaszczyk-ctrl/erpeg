import { tx } from './i18n';

interface OfertaInstalacji extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let oferta: OfertaInstalacji | null = null;
let zIkony = false;
let zainstalowana = false;
let trwa = false;

/** Capture launch mode before the first tap. Fullscreen API also matches display-mode: fullscreen. */
export function lapOferteInstalacji() {
  zIkony = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    oferta = e as OfertaInstalacji;
  });
  window.addEventListener('appinstalled', () => {
    oferta = null;
    zainstalowana = true;
    document.querySelectorAll<HTMLElement>('[data-install-link]').forEach(b => b.hidden = true);
  });
}

export const jakoAplikacja = () => zIkony;
export const ukryjInstalacje = () => zIkony || zainstalowana;
export const trwaInstalacja = () => trwa || !!document.querySelector('#instalacja[open]');
export const naIPhonie = () => typeof navigator !== 'undefined' && /iPhone|iPod/.test(navigator.userAgent);
export const safariIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const mobilna = () => safariIOS() || /Android/.test(navigator.userAgent) || matchMedia('(pointer: coarse)').matches;

export async function zainstaluj(): Promise<{ ok: boolean; jak?: string }> {
  if (trwa || ukryjInstalacje()) return { ok: false };
  if (oferta) {
    const o = oferta;
    oferta = null;
    trwa = true;
    try {
      // No await before prompt(): the original user activation is required.
      await o.prompt();
      return { ok: (await o.userChoice).outcome === 'accepted' };
    } catch {
      // Some browsers withdraw the offer before the tap. Show manual steps below.
    } finally { trwa = false; }
  }
  return { ok: false, jak: mobilna() ? tx(
    'W menu przeglądarki ⋮ wybierz „Zainstaluj aplikację” lub „Dodaj do ekranu głównego”. Jeśli brakuje tych opcji, otwórz grę w Chrome.',
    'In the browser menu ⋮ choose “Install app” or “Add to Home screen”. If neither appears, open the game in Chrome.'
  ) : tx('W Chrome lub Edge kliknij ikonę instalacji na pasku adresu lub wybierz instalację w menu ⋮.',
    'In Chrome or Edge, click the install icon in the address bar or choose Install from the ⋮ menu.') };
}

const POKAZANE = 'exp-instalacja-proponowana';
let pokazano = false;
function pierwszyRaz() {
  if (pokazano || ukryjInstalacje()) return false;
  try { return !localStorage.getItem(POKAZANE); } catch { return true; }
}

// The delayed GameScene offer remains desktop-only. Phones ask at the start menu.
export const proponowac = () => !mobilna() && !!oferta && pierwszyRaz();
export const proponowacNaStarcie = () => mobilna() && pierwszyRaz();

export function zaproponowano() {
  pokazano = true;
  try { localStorage.setItem(POKAZANE, String(Date.now())); } catch { /* once this page */ }
}
