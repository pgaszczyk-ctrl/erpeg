import { sciezkaGry } from '../sciezka';
import { tx } from '../i18n';
import { emailReset, emailSignIn, emailSignUp, cancelGoogleSignIn, googleSignIn, googleToken, googleUser, type GoogleSession } from '../google';

// The player account window (HTML, above the menu or the game): sign in with
// e-mail and password, create an account, "forgot password", or Google.
// Resolves with the signed-in session, or null when closed.

function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, children: (Node | string)[] = []): HTMLElementTagNameMap[K] {
  const e = Object.assign(document.createElement(tag), props);
  for (const c of children) e.append(c);
  return e;
}

/** A signed-in session (asks for one if needed), or null. */
export async function askAccount(why = tx('Zaloguj się, aby wczytać postacie zapisane na koncie.', "Sign in to load characters saved to your account."), startWith?: 'google'): Promise<GoogleSession | null> {
  if (googleUser() && (await googleToken())) return googleUser();
  return new Promise((resolve) => {
    const root = el('div', { className: 'm-screen', id: 'account' });
    const box = el('form', { className: 'm-box' });
    const email = el('input', { type: 'email', name: 'email', autocomplete: 'email', placeholder: 'e-mail', className: 'm-input', required: true });
    const pass = el('input', { type: 'password', name: 'password', autocomplete: 'current-password', placeholder: tx('hasło (co najmniej 8 znaków)', "Password (at least 8 characters)"), className: 'm-input', minLength: 8 });
    const msg = el('p', { className: 'm-error', role: 'alert' });
    const info = el('p', {});
    const signIn = el('button', { type: 'submit', className: 'm-btn m-primary' }, [tx('Zaloguj', "Sign in")]);
    const signUp = el('button', { type: 'button', className: 'm-btn' }, [tx('Załóż konto', "Create account")]);
    const forgot = el('button', { type: 'button', className: 'm-btn' }, [tx('Nie pamiętam hasła', "Forgot password?")]);
    const google = el('button', { type: 'button', className: 'm-btn m-google' }, [tx('🔵 Zaloguj przez Google', "🔵 Sign in with Google")]);
    const termsLink = linkRegulaminu;
    const cancel = el('button', { type: 'button', className: 'm-btn' }, [tx('Anuluj', "Cancel")]);
    box.append(el('h2', {}, [tx('👤 Konto gry', "👤 Game account")]), el('p', {}, [why]), email, pass, msg, info, signIn, signUp, forgot, google, el('p', { className: 'account-terms' }, [tx('Zakładając konto, akceptujesz ', 'By creating an account, you accept '), termsLink(), '.']), cancel);
    root.append(box);
    document.body.append(root);
    const pending = new AbortController();
    const done = (s: GoogleSession | null) => {
      pending.abort();
      cancelGoogleSignIn();
      root.remove();
      resolve(s);
    };
    const run = async (btn: HTMLButtonElement, fn: () => Promise<void>) => {
      if (pending.signal.aborted || box.getAttribute('aria-busy') === 'true') return;
      box.setAttribute('aria-busy', 'true');
      msg.textContent = '';
      info.textContent = '';
      btn.disabled = true;
      try {
        await fn();
      } catch (e) {
        msg.textContent = (e as Error).message;
        msg.scrollIntoView({ block: 'nearest' });
      } finally {
        box.removeAttribute('aria-busy');
        btn.disabled = false;
      }
    };
    const need = (withPass: boolean) => {
      if (!/.+@.+\..+/.test(email.value.trim())) throw new Error(tx('Wpisz adres e-mail.', "Enter your email address."));
      if (withPass && pass.value.length < 8) throw new Error(tx('Hasło musi mieć co najmniej 8 znaków.', "Your password must be at least 8 characters long."));
    };
    box.onsubmit = (e) => {
      e.preventDefault();
      run(signIn, async () => {
        need(true);
        done(await emailSignIn(email.value, pass.value, pending.signal));
      });
    };
    signUp.onclick = () =>
      run(signUp, async () => {
        need(true);
        const s = await emailSignUp(email.value, pass.value, pending.signal);
        if (s) return done(s);
        info.textContent = tx('📧 Wysłaliśmy e-mail z linkiem. Kliknij go, a potem wróć tutaj i zaloguj się.', "📧 We sent you an email with a link. Open it, then return here to sign in.");
      });
    forgot.onclick = () =>
      run(forgot, async () => {
        need(false);
        await emailReset(email.value);
        info.textContent = tx('📧 Jeśli to konto istnieje, wysłaliśmy link do ustawienia nowego hasła.', "📧 If this account exists, we sent you a password reset link.");
      });
    const openGoogle = () =>
      run(google, async () => {
        done(await googleSignIn());
      });
    google.onclick = openGoogle;
    cancel.onclick = () => done(null);
    // Keep the popup in the original tap, with the same cancellation and error UI.
    if (startWith === 'google') void openGoogle();
    else email.focus();
  });
}

/** A link to the game's terms (public/regulamin.html), opening in a new tab. */
export function linkRegulaminu(): HTMLAnchorElement {
  const url = new URL(tx('regulamin.html', 'terms.html'), `${location.origin}${sciezkaGry()}`).href;
  return el('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, [tx('regulamin gry', 'the game terms')]) as HTMLAnchorElement;
}

/** The small line under a new-character button: making a character accepts the terms. */
export function liniaRegulaminu(): HTMLElement {
  return el('p', { className: 'm-terms' }, [tx('Tworząc postać, akceptujesz ', 'By creating a character, you accept '), linkRegulaminu(), '.']);
}
