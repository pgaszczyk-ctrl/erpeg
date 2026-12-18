// "Continue" is local to this browser. Never send a character code as a cookie.
// A separate key avoids accidental TEST writes. Only a separate origin provides isolation.
import { sciezkaGry } from './sciezka';

const TESTOWA = sciezkaGry().startsWith('/test/');
const KLUCZ = TESTOWA ? 'exp-postac-test' : 'exp-postac';

export interface ZapamietanaPostac { name: string; code: string }

function czytaj(raw: string | null): ZapamietanaPostac | null {
  if (!raw) return null;
  try {
    const o = JSON.parse(raw) as Partial<ZapamietanaPostac>;
    return typeof o.name === 'string' && typeof o.code === 'string' && o.name && o.code ? { name: o.name, code: o.code } : null;
  } catch { return null; }
}

function usunStareCookie() {
  if (TESTOWA) return;
  try { document.cookie = 'exp-postac=; Max-Age=0; Path=/; SameSite=Lax'; } catch { /* cookies blocked */ }
}

export function zapamietajPostac(name: string, code: string) {
  if (!name || !code) return;
  const raw = JSON.stringify({ name, code });
  try {
    localStorage.setItem(KLUCZ, raw);
    if (localStorage.getItem(KLUCZ) === raw) usunStareCookie();
  } catch { /* Preserve any existing credential if storage is blocked. */ }
}

export function zapamietanaPostac(): ZapamietanaPostac | null {
  let saved: ZapamietanaPostac | null = null;
  try { saved = czytaj(localStorage.getItem(KLUCZ)); } catch { /* try legacy data */ }
  if (TESTOWA) return saved;
  try {
    const cookie = document.cookie.split(/;\s*/).find(x => x.startsWith(KLUCZ + '='));
    if (!cookie) return saved;
    const old = czytaj(decodeURIComponent(cookie.slice(KLUCZ.length + 1)));
    if (!old) return saved;
    // Do not overwrite another character's only local copy during migration.
    if (!saved || (saved.name === old.name && saved.code === old.code)) zapamietajPostac(old.name, old.code);
    return old;
  } catch { return saved; }
}

export function zapomnijPostac() {
  usunStareCookie();
  try { localStorage.removeItem(KLUCZ); } catch { /* no storage */ }
  try { sessionStorage.removeItem('erpeg-resume:' + sciezkaGry()); } catch { /* no storage */ }
}
