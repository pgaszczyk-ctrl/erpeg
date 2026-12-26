/// <reference types="vite/client" />
import { tx } from './i18n';
// The game's version, shown in the menu. Production (exp-lore.app) is built
// from the commit named in PRODUKCJA (repo root); every release to production
// adds 0.001. The test server (exp-lore.app/test/) is built from the newest
// code with VITE_TEST=1 and says so on screen.

export const WERSJA = '1.156';

/** Built for the test server? */
export const TEST = import.meta.env.VITE_TEST === '1';

declare const __BUILD__: string;
/** Commit and build time (UTC), put in by vite.config.ts. */
export const BUILD = typeof __BUILD__ === 'string' ? __BUILD__ : '';

/** A simultaneous release shows the same version on both servers. Further test builds preview the next version. */
declare const __WSPOLNE_WYDANIE__: boolean;
export const WERSJA_TEST = typeof __WSPOLNE_WYDANIE__ !== 'undefined' && __WSPOLNE_WYDANIE__ ? WERSJA : (Number(WERSJA) + 0.001).toFixed(3);

export const wersjaNapis = () => (TEST ? `🧪 ${tx('SERWER TESTOWY', 'TEST SERVER')} · ${tx('wersja', 'version')} ${WERSJA_TEST}-test (${BUILD})` : `${tx('wersja', 'version')} ${WERSJA}`);

/** The only characters that can play on the test server (names). */
export const TEST_POSTACIE = ['Arceus', 'Jam'];
