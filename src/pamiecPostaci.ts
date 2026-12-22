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
  try { sessionStorage.removeItem(pending()); } catch { /* no storage */ }
  try { localStorage.removeItem(KLUCZ); } catch { /* no storage */ }
  try { sessionStorage.removeItem('erpeg-resume:' + sciezkaGry()); } catch { /* no storage */ }
}


// Resume only the selected account or the saved device shortcut. Never read credentials from a URL.
const pending = () => 'erpeg-choice:' + sciezkaGry();
export function wznowLink(name: string, konto: boolean) {
  const path = location.origin + sciezkaGry();
  try {
    sessionStorage.setItem(pending(), JSON.stringify({name, konto, until:Date.now()+300000}));
    return path + '#wznow';
  } catch { return path; }
}

export function wznowienie(): {name: string; konto: boolean} | null {
  const hash = location.hash.slice(1);
  const fields = new URLSearchParams(hash);
  if (hash !== 'wznow' && !['postac','kod','resume'].some(k => fields.has(k))) return null;
  history.replaceState(null, '', sciezkaGry() + location.search);
  try {
    sessionStorage.removeItem('erpeg-resume:' + sciezkaGry());
    if (hash !== 'wznow') return null;
    const raw = sessionStorage.getItem(pending());
    sessionStorage.removeItem(pending());
    const item = JSON.parse(raw ?? 'null');
    if (item?.until > Date.now() && typeof item.name === 'string' && typeof item.konto === 'boolean')
      return {name:item.name, konto:item.konto};
  } catch { /* The ordinary menu remains available. */ }
  return null;
}
