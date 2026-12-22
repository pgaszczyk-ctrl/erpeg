import { lang, tx } from './i18n';
import { RPC } from './api';
import { sciezkaGry } from './sciezka';

// The initiating tab alone holds the PKCE verifier. The popup carries only a
// random channel name across the OAuth redirect, never a persisted session.
const AUTH = RPC.url.replace('/rest/v1/rpc/', '/auth/v1');
const KEY = sciezkaGry().startsWith('/test/') ? 'erpeg-google-test' : 'erpeg-google';
const CHANNEL = KEY + '-return';
const TTL = 180_000;
let cancelPending: (() => void) | undefined;
const cancelled = () => tx('Logowanie przez Google przerwane.', 'Google sign-in was cancelled.');

function randomId() {
  return base64url(crypto.getRandomValues(new Uint8Array(32)));
}

function base64url(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

export interface GoogleSession {
  access_token: string;
  refresh_token: string;
  /** Seconds since 1970. */
  expires_at: number;
  email: string;
}

function read(): GoogleSession | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return s?.access_token ? s : null;
  } catch {
    return null;
  }
}

function store(s: GoogleSession | null) {
  try {
    if (s) localStorage.setItem(KEY, JSON.stringify(s));
    else localStorage.removeItem(KEY);
  } catch {
    // private mode: signed in for this page only
  }
}

function emailOf(jwt: string) {
  try {
    const p = JSON.parse(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return String(p.email ?? '');
  } catch {
    return '';
  }
}

/** No unverified session from a URL may replace the user's account. */
export function catchGoogleReturn(): boolean {
  const q = new URLSearchParams(location.search);
  if (!q.has('google')) return false;
  history.replaceState(null, '', gameUrl());
  const th = q.get('token_hash'), ty = q.get('type');
  if (th && ty && ['signup', 'recovery', 'magiclink', 'email_change'].includes(ty) && !q.has('code')) {
    void verifyEmailLink(th, ty);
    return true;
  }
  const msg = document.createElement('div');
  msg.style.cssText = PAGE;
  msg.textContent = tx('Link do logowania jest nieaktualny. Wróć do gry i poproś o nowy.', 'This sign-in link is invalid. Return to the game and request a new one.');
  document.body.replaceChildren(msg);
  try {
    const id = sessionStorage.getItem(CHANNEL);
    sessionStorage.removeItem(CHANNEL);
    if (!id) return true;
    const channel = new BroadcastChannel(id);
    const code = q.get('code');
    const valid = code && code.length <= 2048 && q.getAll('code').length === 1 && !q.has('error') && !th;
    channel.postMessage(valid ? code : null);
    channel.close();
    msg.textContent = valid ? tx('Wróć do gry, aby dokończyć logowanie.', 'Return to the game to finish signing in.') : cancelled();
    setTimeout(() => window.close(), 650);
  } catch { /* Leave the safe fallback visible if storage is unavailable. */ }
  return true;
}

const PAGE = 'font:18px/1.5 Georgia,serif;color:#f3e6c4;background:#1b140e;min-height:100vh;box-sizing:border-box;margin:0;padding:48px 20px;text-align:center';
const gameUrl = () => `${location.origin}${sciezkaGry()}`;

async function verifyEmailLink(tokenHash: string, type: string) {
  document.body.innerHTML = `<div style="${PAGE}"><h1 style="font-size:32px">Exp-lore</h1><p>${tx('Sprawdzam link…', 'Checking the link…')}</p></div>`;
  try {
    const r = await fetch(`${AUTH}/verify`, {
      method: 'POST',
      headers: { apikey: RPC.headers.apikey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, token_hash: tokenHash }),
    });
    const j = await r.json();
    if (!r.ok || !j.access_token) throw new Error(j.msg ?? j.error_description ?? 'bad link');
    // Recovery credentials are only needed to submit the password form.
    if (type === 'recovery') return newPasswordPage(j.access_token);
    keep(j);
    document.body.innerHTML = `<div style="${PAGE}"><h1 style="font-size:32px">Exp-lore</h1>
      <p>✅ ${tx('Konto potwierdzone! Jesteś zalogowany.', 'Account confirmed! You are signed in.')}</p>
      <p><a href="${gameUrl()}" style="display:inline-block;margin-top:12px;padding:12px 26px;border:3px double #c99b59;color:#f3e6c4;text-decoration:none;font-weight:bold">▶ ${tx('Do gry', 'Play')}</a></p></div>`;
  } catch {
    document.body.innerHTML = `<div style="${PAGE}"><h1 style="font-size:32px">Exp-lore</h1>
      <p>❌ ${tx('Ten link wygasł albo był już użyty. Wróć do gry i poproś o nowy.', 'This link has expired or was already used. Go back to the game and ask for a new one.')}</p>
      <p><a href="${gameUrl()}" style="color:#f2d28e">${tx('Do gry', 'Back to the game')}</a></p></div>`;
  }
}

export function googleUser(): GoogleSession | null {
  return read();
}

export function googleSignOut() {
  cancelPending?.();
  const session = read();
  store(null);
  // Capture the token before clearing local state. Revoke the account session
  // too; removing browser storage alone leaves a stolen refresh token usable.
  if (session) void fetch(`${AUTH}/logout?scope=local`, {
    method: 'POST',
    headers: { apikey: RPC.headers.apikey, Authorization: `Bearer ${session.access_token}` },
  }).catch(() => { /* Local logout must still work without a connection. */ });
}

/** Is Google sign-in switched on in the server settings? */
export async function googleEnabled(): Promise<boolean> {
  try {
    const r = await fetch(`${AUTH}/settings`, { headers: { apikey: RPC.headers.apikey } });
    const s = await r.json();
    return !!s?.external?.google;
  } catch {
    return false;
  }
}

/** Open synchronously on the click. Only this request can complete this login. */
export async function googleSignIn(): Promise<GoogleSession> {
  cancelPending?.();
  const verifier = randomId();
  const id = randomId();
  const channel = new BroadcastChannel(id);
  const win = window.open('about:blank', '_blank', 'width=480,height=640');
  if (!win) {
    channel.close();
    throw new Error(tx('Zezwól na okienka i spróbuj ponownie.', 'Allow pop-ups and try again.'));
  }
  const before = read()?.access_token;
  const deadline = Date.now() + TTL;
  let cancelledLogin = false;
  let rejectLogin!: (e: Error) => void;
  const response = new Promise<string>((resolve, reject) => {
    rejectLogin = reject;
    channel.onmessage = ({ data }) => {
      channel.onmessage = null;
      if (typeof data === 'string' && data) resolve(data);
      else reject(new Error(cancelled()));
    };
  });
  const cancel = () => {
    cancelledLogin = true;
    rejectLogin(new Error(cancelled()));
  };
  cancelPending = cancel;
  const timeout = setTimeout(cancel, TTL);
  const check = () => {
    if (cancelledLogin || Date.now() >= deadline || read()?.access_token !== before) throw new Error(cancelled());
  };
  try {
    win.sessionStorage.setItem(CHANNEL, id);
    win.opener = null;
    const start = async () => {
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
      if (!(await googleEnabled())) throw new Error(tx('Logowanie przez Google niedostępne.', 'Google sign-in unavailable.'));
      check();
      const query = new URLSearchParams({ provider: 'google', prompt: 'select_account', redirect_to: backUrl(), hl: lang,
        code_challenge: base64url(new Uint8Array(digest)), code_challenge_method: 's256' });
      win.location.replace(`${AUTH}/authorize?${query}`);
      return response;
    };
    const code = await Promise.race([start(), response]);
    check();
    const tokens = await auth('/token?grant_type=pkce', { auth_code: code, code_verifier: verifier });
    check();
    if (!tokens.access_token || !tokens.refresh_token) throw new Error(cancelled());
    return keep(tokens);
  } finally {
    clearTimeout(timeout);
    if (cancelPending === cancel) cancelPending = undefined;
    channel.close();
    win.close();
  }
}

export function cancelGoogleSignIn() { cancelPending?.(); }

let refreshing: { token: string; promise: Promise<string | null> } | undefined;

/** A valid access token (refreshed when it's about to expire), or null. */
export async function googleToken(): Promise<string | null> {
  const s = read();
  if (!s) return null;
  if (s.expires_at - 60 > Date.now() / 1000) return s.access_token;
  if (refreshing?.token === s.refresh_token) return refreshing.promise;
  const promise = refresh(s);
  refreshing = { token: s.refresh_token, promise };
  try { return await promise; }
  finally { if (refreshing?.promise === promise) refreshing = undefined; }
}

async function refresh(s: GoogleSession): Promise<string | null> {
  const unchanged = () => read()?.refresh_token === s.refresh_token;
  try {
    const r = await fetch(`${AUTH}/token?grant_type=refresh_token`, {
      method: 'POST',
      headers: { apikey: RPC.headers.apikey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: s.refresh_token }),
    });
    if (!r.ok) {
      if ((r.status === 400 || r.status === 401) && unchanged()) store(null);
      return null;
    }
    const t = await r.json();
    if (!t.access_token || !unchanged()) return null;
    const next = { access_token: t.access_token, refresh_token: t.refresh_token ?? s.refresh_token, expires_at: Math.floor(Date.now() / 1000) + (t.expires_in ?? 3600), email: emailOf(t.access_token) || s.email };
    store(next);
    return next.access_token;
  } catch {
    // A transient network failure should not erase a valid session.
    return null;
  }
}

// ---------------------------------------------------------------- e-mail + password

/** Where links in account e-mails lead back to (this page, caught by catchGoogleReturn). */
const backUrl = () => `${location.origin}${sciezkaGry()}?google=1`;

const AUTH_ERRORS: [RegExp, string, string][] = [
  [/invalid login credentials/i, 'Zły e-mail albo hasło.', 'Invalid email or password.'],
  [/email not confirmed/i, 'Najpierw potwierdź e-mail – kliknij link, który wysłaliśmy.', 'Confirm your email using the link we sent you.'],
  [/already registered|already been registered|user already exists/i, 'To konto już istnieje – zaloguj się.', 'This account already exists. Sign in.'],
  [/password should be at least|weak password/i, 'Hasło jest za krótkie (co najmniej 8 znaków).', 'Your password must be at least 8 characters long.'],
  [/unable to validate email|invalid.*email|email address .* is invalid/i, 'To nie wygląda na poprawny adres e-mail.', 'Enter a valid email address.'],
  [/rate limit|too many/i, 'Za dużo prób – spróbuj za kilka minut.', 'Too many attempts. Try again in a few minutes.'],
  [/signups not allowed|signup is disabled/i, 'Zakładanie kont jest wyłączone na serwerze gry.', 'Account registration is currently disabled.'],
];

async function auth(path: string, body: unknown, method = 'POST', bearer?: string, signal?: AbortSignal) {
  let r: Response;
  try {
    r = await fetch(`${AUTH}${path}`, {
      method, signal,
      headers: { apikey: RPC.headers.apikey, 'Content-Type': 'application/json', ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}) },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(tx('Brak połączenia z serwerem gry. Sprawdź internet.', "Could not connect to the game server. Check your connection."));
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const msg = String(j.error_description ?? j.msg ?? j.message ?? j.error ?? `${tx('Błąd serwera', 'Server error')} (${r.status})`);
    const known = AUTH_ERRORS.find(([re]) => re.test(msg));
    throw new Error(known ? tx(known[1], known[2]) : msg);
  }
  return j;
}

function keep(t: { access_token: string; refresh_token?: string; expires_in?: number }) {
  const s = { access_token: t.access_token, refresh_token: t.refresh_token ?? '', expires_at: Math.floor(Date.now() / 1000) + (t.expires_in ?? 3600), email: emailOf(t.access_token) };
  store(s);
  return s;
}

/** Signs in with e-mail and password. */
export async function emailSignIn(email: string, password: string, signal?: AbortSignal): Promise<GoogleSession> {
  const j = await auth('/token?grant_type=password', { email: email.trim(), password }, 'POST', undefined, signal);
  signal?.throwIfAborted();
  return keep(j);
}

/**
 * Creates an account. Signed in right away when the server doesn't ask to
 * confirm e-mails; otherwise null (a confirmation link was sent).
 */
export async function emailSignUp(email: string, password: string, signal?: AbortSignal): Promise<GoogleSession | null> {
  const j = await auth(`/signup?redirect_to=${encodeURIComponent(backUrl())}`, { email: email.trim(), password }, 'POST', undefined, signal);
  signal?.throwIfAborted();
  return j.access_token ? keep(j) : null;
}

/** Sends a "set a new password" link. */
export async function emailReset(email: string) {
  await auth(`/recover?redirect_to=${encodeURIComponent(backUrl())}`, { email: email.trim() });
}

/** The page the reset link opens: a form for the new password. */
function newPasswordPage(token: string) {
  const css = 'font:18px Jersey Exp, sans-serif;color:#fff;background:#1b2a1b;padding:40px;text-align:center;min-height:100vh;box-sizing:border-box';
  document.body.innerHTML = `<form style="${css}"><p>🔑 ${tx('Nowe hasło do konta gry', 'New password for your game account')}</p>
    <input type="password" autocomplete="new-password" minlength="8" required style="font:18px Jersey Exp, sans-serif;padding:8px;width:260px"><br><br>
    <button style="font:18px Jersey Exp, sans-serif;padding:8px 20px">${tx('Zapisz', 'Save')}</button><p class="msg"></p></form>`;
  const form = document.querySelector('form')!;
  const msg = form.querySelector('.msg')!;
  form.onsubmit = async (e) => {
    e.preventDefault();
    try {
      await auth('/user', { password: form.querySelector('input')!.value }, 'PUT', token);
      msg.textContent = tx('✅ Hasło zmienione. Wróć do gry.', "✅ Password changed. Return to the game.");
      setTimeout(() => window.close(), 1500);
    } catch (err) {
      msg.textContent = `❌ ${(err as Error).message}`;
    }
  };
}
