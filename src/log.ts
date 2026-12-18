// The character's recent log: what the game said and asked (toasts, dialogs and
// the buttons chosen), errors, map changes and where the hero walked. Kept only in
// memory (the last MAX entries) and sent with a bug report ("🐞 Znalazłem buga").

const MAX = 80;
const t0 = Date.now();
const entries: { t: number; e: string }[] = [];

/** Adds one line to the log. */
export function note(e: string) {
  entries.push({ t: Math.round((Date.now() - t0) / 1000), e: redactCredentials(e).replace(/\s+/g, ' ').slice(0, 160) });
  if (entries.length > MAX) entries.splice(0, entries.length - MAX);
}

/** The log for a bug report: seconds since the page opened + the line. */
export function recentLog() {
  return entries.map(({ t, e }) => `${t}s ${e}`);
}

/** Diagnostics must not forward credentials embedded in URLs, headers or RPC errors. */
export function redactCredentials(text: string, characterCode?: string, sessionToken?: string) {
  let safe = text
    .replace(/\bBearer\s+[^\s"',;]+/gi, 'Bearer [hidden]')
    .replace(/(\b(?:access_token|refresh_token|token_hash|code_verifier|p_token|p_idik|idik|password|kod|code|resume)["']?\s*[:=]\s*["']?)[^\s&"'#,}]+/gi, '$1[hidden]');
  if (sessionToken) safe = safe.replaceAll(sessionToken, '[hidden]');
  if (characterCode && /^[a-z0-9]{6,8}$/i.test(characterCode)) {
    const code = characterCode.slice(0, 4) + '[ -]?' + characterCode.slice(4);
    safe = safe.replace(new RegExp(code, 'gi'), '[hidden]');
  }
  return safe;
}
