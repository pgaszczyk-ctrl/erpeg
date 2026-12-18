import { api } from '../api';
import { googleToken } from '../google';
import { askAccount } from './account';
import { pixelLogo } from './logo';
import { sciezkaGry } from '../sciezka';

// A reload stays in the same tab. Only a disposable reference belongs in
// the URL. If storage is unavailable fall back to the ordinary load screen.
const resumeKey = () => 'erpeg-resume:' + sciezkaGry();
export function codeLink(name: string, code: string) {
  const base = location.origin + sciezkaGry();
  try {
    const id = crypto.randomUUID();
    sessionStorage.setItem(resumeKey(), JSON.stringify({ id, name, code, until: Date.now() + 300_000 }));
    return base + '#resume=' + id;
  } catch {
    return base + '#wczytaj';
  }
}

export function codeFromLink(): { name: string; code: string } | null {
  const h = new URLSearchParams(location.hash.slice(1));
  if (!h.has('resume') && !h.has('kod') && !h.has('postac')) return null;
  history.replaceState(null, '', sciezkaGry() + location.search);
  if (h.has('resume')) {
    try {
      const item = JSON.parse(sessionStorage.getItem(resumeKey()) ?? 'null');
      if (!item || item.id !== h.get('resume')) return null;
      sessionStorage.removeItem(resumeKey());
      if (item.until > Date.now() && typeof item.name === 'string' && typeof item.code === 'string')
        return { name: item.name, code: item.code };
    } catch { /* Missing storage or corrupted tab state. */ }
    return null;
  }
  // Existing players may only have their old saved link.
  const name = h.get('postac'), code = h.get('kod');
  return name && code ? { name, code } : null;
}

/** "Assign to the account" (e-mail or Google): then the character loads from the account's list. */
function googleLink(name: string, code: string) {
  const msg = el('p', { className: 'm-note' });
  const btn = el('button', { type: 'button', className: 'm-btn m-google' }, ['👤 Przypisz do konta']) as HTMLButtonElement;
  btn.onclick = async () => {
    msg.textContent = '';
    btn.disabled = true;
    try {
      const u = await askAccount('Zaloguj się albo załóż konto – postać przypisana do konta wczytasz z listy, bez kodu.');
      const token = u ? await googleToken() : null;
      if (!token) return;
      await api.linkGoogle(name, code, token);
      msg.textContent = `✅ Postać przypisana do ${u?.email || 'konta'}. Wczytasz ją przyciskiem „Wczytaj z konta”.`;
    } catch (e) {
      msg.textContent = `❌ ${(e as Error).message}`;
    } finally {
      btn.disabled = false;
    }
  };
  return el('div', { className: 'm-card' }, [btn, msg]);
}

/**
 * Links the character to a player account (e-mail or Google). Resolves with the account's e-mail (or '')
 * once linked, null when the player gave up.
 */
export async function linkToAccount(name: string, code: string): Promise<string | null> {
  const u = await askAccount('Zaloguj się albo załóż konto – postać przypisana do konta wczytasz z listy, bez kodu.');
  const token = u ? await googleToken() : null;
  if (!token) return null;
  await api.linkGoogle(name, code, token);
  return u?.email || '';
}

/** The code with a space in the middle, easier to read and copy by hand. */
export function prettyCode(code: string) {
  return code.length === 8 ? `${code.slice(0, 4)} ${code.slice(4)}` : code;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, children: (Node | string)[] = []) {
  const e = Object.assign(document.createElement(tag), props);
  for (const c of children) e.append(c);
  return e;
}

/** Everything about one character's code. */
export function codeCard(name: string, code: string): HTMLElement {
  const save = el('button', { type: 'button', className: 'm-btn', onclick: () => saveCodePicture(name, code) }, ['📷 Zapisz jako obrazek']);
  const parts: (Node | string)[] = [
    el('div', { className: 'm-code-row' }, [el('span', {}, ['Imię:']), el('b', {}, [name])]),
    el('div', { className: 'm-idik' }, [prettyCode(code)]),
    el('p', { className: 'm-note' }, ['Zachowaj kod dla siebie. Kto zna imię i kod, ma dostęp do postaci.']),
    save,
    googleLink(name, code),
  ];

  return el('div', { className: 'm-card' }, parts);
}

export function saveCodePicture(name: string, code: string) {
  const c = pictureCanvas(name, code);
  const a = document.createElement('a');
  a.href = c.toDataURL('image/png');
  a.download = `exp-lore-${name}.png`;
  a.click();
}

function pictureCanvas(name: string, code: string) {
  const c = document.createElement('canvas');
  c.width = 360;
  c.height = 200;
  const g = c.getContext('2d')!;
  g.fillStyle = '#1e1a24';
  g.fillRect(0, 0, c.width, c.height);
  const logo = pixelLogo(undefined, 3);
  g.imageSmoothingEnabled = false;
  g.drawImage(logo, (c.width - logo.width) / 2, 12);
  g.textAlign = 'center';
  g.fillStyle = '#ffffff';
  g.font = '20px monospace';
  g.fillText(name, 180, 76, c.width - 28);
  g.fillStyle = '#fff2a8';
  g.font = 'bold 40px monospace';
  g.fillText(prettyCode(code), 180, 140);
  g.fillStyle = '#9aa39a';
  g.font = '14px monospace';
  g.fillText('Prywatny kod • nie udostępniaj', 180, 178);
  return c;
}

let open: HTMLDivElement | null = null;

export function isCodeOpen() {
  return !!open;
}

/** The code card as an overlay during the game (from the ☰ menu). */
export function showCodeOverlay(name: string, code: string) {
  open?.remove();
  const root = el('div', { id: 'codecard', className: 'm-screen' });
  const close = () => {
    root.remove();
    open = null;
  };
  root.onclick = (e) => {
    if (e.target === root) close();
  };
  const box = el('div', { className: 'm-box' }, [
    el('h2', {}, ['Twój kod postaci']),
    el('p', {}, ['Imię i ten kod wystarczą, żeby wczytać postać na każdym urządzeniu.']),
    codeCard(name, code),
    el('button', { type: 'button', className: 'm-btn m-primary', onclick: close }, ['Zamknij']),
  ]);
  root.append(box);
  document.body.append(root);
  open = root;
}
