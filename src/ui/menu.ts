import type { CityMap } from '../map/CityMap';
import { api, type LoginResult } from '../api';
import { startSession, loadContent, saveNow, session } from '../quests';
import { PX_PER_M } from '../map/CityMap';
import { codeCard, codeFromLink } from './codeCard';
import { lang, tx } from '../i18n';
import { LADOWANIE } from '../content/ladowanie';
import { googleSignOut, googleToken, googleUser } from '../google';
import { askAccount, liniaRegulaminu } from './account';
import { logoTekst } from './logo';
import { wersjaNapis, TEST, TEST_POSTACIE } from '../version';
import { TRUDNOSCI, trudnoscZWieku } from '../content/trudnosc';
import { trybyPrzygody } from './trybyPrzygody';
import { podgladRekruta } from './rekrutMenu';
import { BOHATEROWIE } from '../content/wyglad';
import { randomLook, type Look } from '../look';
import { zapamietanaPostac, zapomnijPostac } from '../pamiecPostaci';
import { ukryjInstalacje, proponowacNaStarcie, safariIOS, mobilna } from '../instalacja';
import { oknoInstalacji } from './oknoInstalacji';
import { loadSettings } from '../settings';
import { PO_DEMO_START, PO_DEMO_KLUCZ } from '../content/demo';
import { showLoginMap, beginMapIntro } from './loadingMap';
import { przedWejsciem, anulujWejscie } from './poziomo';
import { sciezkaGry } from '../sciezka';
import { randomModul } from './modulPostac';
import { wyborPlci, BRAK_PLCI } from './wyborPlci';
import { losowaNazwaPostaci, MAKS_NAZWY_POSTACI } from '../content/tytulyPostaci';
import { przygotujMiasta, znajdzMiejsceStartu, type MiejsceStartu } from '../miastaStartu';
import { getMap, nameWorldMap } from '../travel';
import { worldMapId } from '../map/worldRules';

// The start screen (an HTML overlay above the game): new character, load
// character. Resolves once a character is ready to play.

const DEFAULT_START = 'Plac Zamkowy';
/** Living characters per account (the server checks it too). */

let root: HTMLDivElement | null = null;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, children: (Node | string)[] = []): HTMLElementTagNameMap[K] {
  const e = Object.assign(document.createElement(tag), props);
  for (const c of children) e.append(c);
  return e;
}

function field(label: string, input: HTMLInputElement, note?: string) {
  return el('label', { className: 'm-field' }, [el('span', {}, [label]), input, ...(note ? [el('small', {}, [note])] : [])]);
}

function input(props: Record<string, unknown>) {
  return el('input', { autocomplete: 'off', spellcheck: false, ...props });
}

function button(text: string, onClick: () => void, cls = '') {
  return el('button', { type: 'button', className: `m-btn ${cls}`, onclick: onClick }, [text]);
}

function formatDate(iso: string | null) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString(tx('pl-PL', 'en-GB'), { day: 'numeric', month: 'long', year: 'numeric' });
}

/** `reopen`: go straight to this character (e.g. after dying in the game). */
export function showMenu(city: CityMap, reopen?: { name: string; code: string }): Promise<void> {
  showLoginMap();
  void loadSettings(); // the resurrection price etc. (also awaited by loadContent)
  const contentReady = loadContent(); // Read-only content while the player fills in the form.
  return new Promise((resolve) => {
    root?.remove();
    root = el('div', { id: 'menu' });
    document.body.append(root);
    const box = el('div', { className: 'm-box' });
    root.append(box);

    const screen = (...children: (Node | string)[]) => {
      box.replaceChildren(el('h1', {}, [logoTekst()]), el('p', { className: 'm-sub' }, [tx('Przygoda palcem po mapie', 'Finger-on-the-map adventure')]), ...children, el('p', { className: 'm-ver' }, [wersjaNapis()]), el('p', { className: 'm-ver' }, [tx('Mapy: © OpenStreetMap · Pogoda: MET Norway · Śnieg: Open-Meteo.com', "Maps: © OpenStreetMap · Weather: MET Norway · Snow: Open-Meteo.com")]));
      const languages = el('select', { 'ariaLabel': 'Language / Język' }, [el('option', {value:'pl'}, ['Polski']), el('option', {value:'en'}, ['English'])]);
      languages.value = lang;
      languages.onchange = () => {
        try { localStorage.setItem('exp-language', languages.value); } catch { /* URL still works */ }
        const url = new URL(location.href);
        url.searchParams.set('lang', languages.value);
        if (box.querySelector('.m-warianty')) url.hash = 'nowa';
        location.href = url.href;
      };
      box.append(languages);
      if (!mobilna() || (!proponowacNaStarcie() && !box.querySelector('.m-warianty') && !TEST)) box.querySelector('input')?.focus();
    };
    const error = () => el('p', { className: 'm-error' });
    const busy = async (btn: HTMLButtonElement, err: HTMLElement, fn: () => Promise<void>, waiting?: string) => {
      if (btn.disabled) return;
      err.textContent = '';
      const label = [...btn.childNodes];
      btn.disabled = true;
      btn.setAttribute('aria-busy', 'true');
      if (waiting) btn.replaceChildren(waiting);
      // Entering the game: a phone turns sideways right now, in this tap (ui/poziomo.ts).
      const wejscie = waiting === tx('Wchodzisz do gry…', 'Entering the game…');
      if (wejscie) przedWejsciem();
      try {
        await fn();
      } catch (e) {
        if (wejscie) anulujWejscie();
        err.textContent = (e as Error).message;
      } finally {
        btn.disabled = false;
        btn.removeAttribute('aria-busy');
        if (waiting) btn.replaceChildren(...label);
      }
    };
    const play = async (r: LoginResult, gdzie?: MiejsceStartu | null) => {
      przedWejsciem(); // a code link logs in without a tap: the page still turns before the loading cover
      if (root) beginMapIntro(root);
      // Show the response before session/scene preparation can occupy the thread.
      await Promise.all([contentReady, new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())))]);
      startSession(r);
      // A start outside the Lublin map (owner, 8 Nov 2026): the load point is that spot on its world map
      // (home stays in Lublin, like for every hotel guest); enterWorld finds a walkable spot near it.
      if (r.newCharacter && gdzie) {
        const id = worldMapId(gdzie.lat, gdzie.lon);
        nameWorldMap(id, gdzie.nazwa);
        const m = await getMap(id);
        session.at = { m: id, ...m.fromLatLon(gdzie.lat, gdzie.lon) };
      }
      if (r.newCharacter) await saveNow(session.hp);
      root = null;
      resolve();
    };

    // The character played last on this device (a cookie: owner, 26 Oct 2026 – „temporary account”):
    // one tap carries on. Without the code or an account it's at the player's own risk.
    const kontynuuj = () => {
      const z = zapamietanaPostac();
      if (!z) return [];
      const err = error();
      const b: HTMLButtonElement = button(`▶ ${tx('Kontynuuj', 'Continue')}: ${z.name}`, () =>
        busy(b, err, async () => {
          try {
            await login(z.name, z.code, undefined, undefined, true);
          } catch (e) {
            if (/Nie ma takiej postaci/i.test((e as Error).message)) zapomnijPostac();
            throw e;
          }
        }, tx('Wchodzisz do gry…', 'Entering the game…')), 'm-primary');
      const forget = el('button', { type: 'button', className: 'm-link', onclick: () => { zapomnijPostac(); main(); } }, [tx('Zapomnij tę postać na tym urządzeniu', 'Forget this character on this device')]);
      return [b, err, forget];
    };

    // „📲 Zainstaluj grę” under the start buttons (owner, 26 Oct 2026: an icon on the phone/computer like an app).
    const instaluj = () => {
      if (ukryjInstalacje()) return [];
      const b = button(safariIOS() ? tx('Pełny ekran bez pasków Safari', 'Full screen without Safari toolbars')
        : tx('📲 Zainstaluj grę', '📲 Install game'), () => void oknoInstalacji('menu'));
      b.className = 'm-link';
      b.dataset.installLink = '';
      return [b];
    };

    // The test server: only loading the test characters (and the one played last on this device).
    const main = () =>
      TEST ? load() : screen(
        ...kontynuuj(),
        button(tx('Nowa postać', "New character"), newCharacter, zapamietanaPostac() ? '' : 'm-primary'),
        button(tx('Wczytaj postać', "Load character"), load),
        ...instaluj(),
      );

    const newCharacter = () => {
      let poDemo = false;
      try { poDemo = localStorage.getItem(PO_DEMO_KLUCZ) === '1'; } catch { /* no storage: the normal form */ }
      const name = input({ maxLength: MAKS_NAZWY_POSTACI, placeholder: tx('np. Dobrawa Łaskawa', 'e.g. John the Builder') });
      // A ready name (owner, 8 Nov 2026): the player may keep it or type their own.
      name.value = losowaNazwaPostaci();
      name.addEventListener('focus', () => name.select(), { once: true });
      const rekrut = podgladRekruta();
      const plec = wyborPlci(name, losowaNazwaPostaci, rekrut.ustaw);
      rekrut.panel.prepend(plec.el);
      const start = input({ placeholder: tx('np. Zamkowa 9, Lublin albo Paryż', 'e.g. Zamkowa 9, Lublin or Paris') });
      przygotujMiasta();
      // "📍": the phone's location as the start, if the game has a map of it.
      let geoStart: { x: number; y: number } | null = null;
      let geoSwiat: MiejsceStartu | null = null;
      const geoInfo = el('small', { className: 'm-geo' });
      start.addEventListener('input', () => {
        geoStart = null;
        geoSwiat = null;
        geoInfo.textContent = '';
      });
      const geoBtn = el('button', { type: 'button', className: 'm-eye', title: tx('Użyj mojej lokalizacji', 'Use my location') }, ['📍']) as HTMLButtonElement;
      geoBtn.onclick = () => {
        if (!navigator.geolocation) {
          geoInfo.textContent = tx('Ten telefon nie podaje lokalizacji.', 'Location is unavailable on this device.');
          return;
        }
        geoBtn.disabled = true;
        geoInfo.textContent = tx('Szukam, gdzie jesteś…', 'Finding your location…');
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            geoBtn.disabled = false;
            const { latitude: lat, longitude: lon } = pos.coords;
            if (!city.hasLatLon(lat, lon)) {
              // Anywhere on Earth: the world map there.
              geoStart = null;
              geoSwiat = { nazwa: tx('Twoja okolica', 'Your area'), lat, lon };
              start.value = `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
              geoInfo.textContent = tx('✅ Zaczniesz tutaj, tam gdzie jesteś.', '✅ You will start right here, where you are.');
              return;
            }
            const p = city.fromLatLon(lat, lon);
            geoStart = city.freeNear(p.x, p.y);
            const here = city.describe(geoStart.x, geoStart.y);
            start.value = city.nearestAddress(geoStart.x, geoStart.y) ?? (here === 'bezdroża Lublina' ? city.streetNear(geoStart.x, geoStart.y, 1500) ?? 'okolice Lublina' : here);
            geoInfo.textContent = `${tx('✅ Twój domek stanie tutaj', '✅ Your home will be here')}: ${start.value}`;
          },
          (e) => {
            geoBtn.disabled = false;
            geoInfo.textContent = e.code === e.PERMISSION_DENIED ? tx('Nie pozwoliłeś sprawdzić lokalizacji – wpisz adres.', "Location access was denied. Enter an address.") : tx('Nie udało się ustalić lokalizacji – spróbuj jeszcze raz albo wpisz adres.', "Your location could not be found. Try again or enter an address.");
          },
          { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
        );
      };
      const tryby = trybyPrzygody();
      const err = error();
      plec.el.addEventListener('click', () => { if (err.textContent === BRAK_PLCI()) err.textContent = ''; });
      // Optionally assigned to the player's account (then loaded from a list, no code needed).
      const linkBox = el('div', { className: 'm-field' });
      const linkCheck = el('input', { type: 'checkbox', checked: true });
      const showLink = () => {
        const u = googleUser();
        linkBox.replaceChildren(u
          ? el('label', { className: 'm-check' }, [linkCheck, `${tx(' Przypisz do konta', ' Link to account')} (${u.email || tx('zalogowano', 'signed in')})`])
          : button(tx('👤 Zaloguj się, żeby przypisać postać do konta', "👤 Sign in to link this character to your account"), () => signInThen(err, showLink)));
      };
      showLink();
      const go: HTMLButtonElement = button(tx('Stwórz postać', 'Create character'), () =>
        busy(go, err, async () => {
          const nazwa = name.value.trim();
          if (nazwa.length < 2 || nazwa.length > MAKS_NAZWY_POSTACI) {
            throw new Error(tx('Imię musi mieć od 2 do 40 znaków.', 'The name must be 2 to 40 characters long.'));
          }
          const p0 = plec.plec();
          if (!p0) throw new Error(BRAK_PLCI());
          // Every hero starts as a young guard; the gender is the player's (owner, 22 Nov 2026), the rest is drawn.
          const look: Look = { ...randomLook(), postac: Math.floor(Math.random() * BOHATEROWIE.length), modul: randomModul(p0), guard3d: p0, wyg: rekrut.wyglad(p0) };
          const place = poDemo ? PO_DEMO_START.nazwa : start.value.trim() || DEFAULT_START;
          let p = poDemo ? city.fromLatLon(PO_DEMO_START.lat, PO_DEMO_START.lon) : geoStart ?? (geoSwiat ? null : city.findAnyStart(place, DEFAULT_START));
          let gdzie: MiejsceStartu | null = poDemo ? null : geoSwiat;
          if (!p && !gdzie) {
            // Not an address on the Lublin map: a town (or address) anywhere in the world.
            const ll = place.match(/^\s*(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)\s*$/);
            gdzie = ll ? { nazwa: place, lat: Number(ll[1]), lon: Number(ll[2]) } : await znajdzMiejsceStartu(place, lang);
            if (!gdzie) throw new Error(tx(`Nie znalazłem miejsca: „${place}”. Wpisz miasto (np. „Paryż”, „Garbów”) albo ulicę z numerem.`, `Couldn't find „${place}”. Type a town (e.g. „Paris”) or a street with a number.`));
            if (city.hasLatLon(gdzie.lat, gdzie.lon)) {
              const q = city.fromLatLon(gdzie.lat, gdzie.lon);
              p = city.freeNear(q.x, q.y);
              gdzie = null;
            }
          }
          // Home is always on the Lublin map (only Lublin has one): a world start keeps the default home.
          if (!p) p = city.findStart(DEFAULT_START)!;
          const token = googleUser() && linkCheck.checked ? await googleToken() : null;
          const r = await api.createCharacter(nazwa, place, p.x, p.y, PX_PER_M, TRUDNOSCI[tryby.wybrany()].wiek, look);
          if (!poDemo) r.newCharacter = true;
          if (token) await api.linkGoogle(r.player.name, r.player.idik, token).catch(() => {});
          if (poDemo) try { localStorage.removeItem(PO_DEMO_KLUCZ); } catch { /* nothing to clear */ }
          // Straight into the game (owner, 26 Oct 2026: no code screen first – the code waits in the Kufer,
          // the HUD portrait reminds about it, the device remembers the character).
          await play(r, gdzie);
        }), 'm-primary');
      if (TEST) {
        go.disabled = true;
        go.textContent = tx('Podgląd kreatora', 'Character creator preview');
      }
      screen(
        el('h2', {}, [tx('Nowa postać', 'New character')]),
        rekrut.el,
        field(tx('Imię', 'Name'), name, tx('⚠ Imienia nie można później zmienić.', '⚠ You can’t change the name later.')),
        // After the demo the adventure starts in front of Targi Lublin: no address to choose (owner 7.10.2026).
        poDemo
          ? el('div', { className: 'm-field' }, [el('span', {}, [tx('Start przygody', "Adventure start")]), el('small', {}, [`🏛 ${PO_DEMO_START.nazwa}`])])
          : el('label', { className: 'm-field' }, [
              el('span', {}, [tx('Miejsce startu', 'Start place')]),
              el('div', { className: 'm-pass' }, [start, geoBtn]),
              geoInfo,
            ]),
        linkBox,
        tryby.el,
        err,
        go,
        liniaRegulaminu(),
        button(tx('Wstecz', "Back"), main),
      );
    };

    /** Signs in to the player account (e-mail or Google), then runs `then`. */
    const signInThen = async (err: HTMLElement, then: () => void) => {
      err.textContent = '';
      if (await askAccount()) then();
    };

    /**
     * The account's characters: the last played on top, then "new
     * character", then the others.
     */
    const account = async () => {
      const err = error();
      const list = el('div', { className: 'm-list m-chars' }, [tx('Wczytuję…', "Loading…")]);
      const u = googleUser();
      screen(
        el('h2', {}, [tx('Twoje postacie', "Your characters")]),
        el('p', { className: 'm-sub' }, [u?.email ?? '']),
        list, err,
        button(tx('Wyloguj z konta', "Sign out"), () => {
          googleSignOut();
          load();
        }),
        button(tx('Wstecz', "Back"), load),
      );
      try {
        const token = await googleToken();
        if (!token) return load(undefined, tx('Sesja wygasła – zaloguj się ponownie.', "Your session expired. Sign in again."));
        const chars = await api.myCharacters(token);
        const row = (c: (typeof chars)[number], first = false) => {
          const mode = TRUDNOSCI[trudnoscZWieku(c.age ?? 12)];
          const lvl = tx(mode.nazwa, mode.en);
          const b = el('button', { type: 'button', className: `m-btn m-char${first ? ' m-primary' : ''}` }, [
            el('b', {}, [c.name]),
            el('small', {}, [`${c.exp} EXP${lvl ? ` · ${lvl}` : ''}${c.last_seen ? ` · ${tx('grano', 'played')} ${formatDate(c.last_seen)}` : ''}`]),
          ]);
          b.onclick = () => busy(b, err, () => login(c.name, c.idik), tx('Wchodzisz do gry…', 'Entering the game…'));
          return b;
        };
        const newBtn = el('button', { type: 'button', className: 'm-btn' }, [tx('➕ Nowa postać', "➕ New character")]);
        newBtn.onclick = newCharacter;
        const [lastOne, ...rest] = chars;
        list.replaceChildren(...(lastOne ? [row(lastOne, true)] : []), newBtn, ...rest.map((c) => row(c)));
        if (!chars.length) list.append(el('p', {}, [tx('Na tym koncie nie ma jeszcze postaci. Stwórz nową albo przypisz istniejącą przyciskiem przy kodzie postaci.', "This account has no characters yet. Create one or link an existing character using the button next to its code.")]));
      } catch (e) {
        list.replaceChildren();
        err.textContent = (e as Error).message;
      }
    };

    /** After creating a character (or when an old one got its new code). */
    const showCode = (r: LoginResult, title: string) => {
      const err = error();
      const go: HTMLButtonElement = button('Mam kod – graj', () => busy(go, err, async () => {
        remember(r.player.name, r.player.idik, box.querySelector<HTMLFormElement>('.m-remember'));
        await play(r.player.dead ? await api.szpitalPowrot(r.player.name, r.player.idik) : r);
      }, tx('Wchodzisz do gry…', 'Entering the game…')), 'm-primary');
      screen(
        el('h2', {}, [title]),
        el('p', {}, ['Tym kodem zalogujesz się do postaci. Możesz też połączyć ją z kontem e-mail.']),
        codeCard(r.player.name, r.player.idik),
        rememberForm(r.player.name, r.player.idik),
        err, go,
      );
    };

    const login = async (name: string, code: string, password?: string, form?: HTMLFormElement, zUrzadzenia = false) => {
      if (TEST && !zUrzadzenia && !TEST_POSTACIE.some((n) => n.toLowerCase() === name.toLowerCase())) {
        throw new Error('Na serwerze testowym grają tylko postacie testowe.');
      }
      const r = await api.login(name, code.replace(/[^0-9a-z]/gi, ''), password);
      if (r.new_code) return showCode(r, 'Nowy kod postaci');
      remember(r.player.name, r.player.idik, form);
      // Death isn't final any more (owner, 26 Oct 2026): a character that died in the old game wakes up in hospital.
      await play(r.player.dead ? await api.szpitalPowrot(r.player.name, r.player.idik) : r);
    };

    const load = (prefill?: { name: string; code: string }, prefillError?: string) => {
      // A real form with username/password fields, so the browser offers to remember them.
      const name = input({ maxLength: MAKS_NAZWY_POSTACI, value: prefill?.name ?? '', name: 'username', autocomplete: 'username' });
      const code = input({
        maxLength: 9, placeholder: tx('8 znaków', "8 characters"), className: 'm-upper', value: prefill?.code ?? '',
        type: 'password', name: 'password', autocomplete: 'current-password',
      });
      const eye = el('button', {
        type: 'button', className: 'm-eye', title: tx('Pokaż kod', "Show code"),
        onclick: () => (code.type = code.type === 'password' ? 'text' : 'password'),
      }, ['👁']);
      const pass = input({ type: 'password', autocomplete: 'off' });
      // Old characters (a 6-character IDIK) still need their password once.
      const passField = field(tx('Hasło', "Password"), pass, tx('Tylko stare postacie z 6-znakowym IDIK-iem, ostatni raz – potem dostaniesz nowy kod.', "For older characters with a 6-character code. You will get a new code after signing in."));
      const oldCode = () => code.value.replace(/[^0-9a-z]/gi, '').length === 6;
      const update = () => (passField.style.display = oldCode() ? '' : 'none');
      code.oninput = update;
      update();
      const err = error();
      if (prefillError) err.textContent = prefillError;
      const go = el('button', { type: 'submit', className: 'm-btn m-primary' }, [tx('Wczytaj', "Load")]);
      const form = el('form', { className: 'm-card', action: '#', method: 'post' }, [
        field(tx('Imię', "Name"), name),
        el('label', { className: 'm-field' }, [el('span', {}, [tx('Kod postaci', "Character code")]), el('div', { className: 'm-pass' }, [code, eye])]),
        passField, err, go,
      ]);
      form.onsubmit = (e) => {
        e.preventDefault();
        busy(go, err, () => login(name.value.trim(), code.value, oldCode() ? pass.value : undefined, form), tx('Wchodzisz do gry…', 'Entering the game…'));
      };
      const gErr = error();
      const gBtn: HTMLButtonElement = button(tx('👤 Wczytaj z konta (e-mail lub Google)', "👤 Load from account (email or Google)"), () =>
        busy(gBtn, gErr, async () => {
          if (googleUser() && (await googleToken())) return account();
          await signInThen(gErr, account);
        }), 'm-google');
      // (the test characters' names are not shown: they are only for the owner)
      if (TEST) return screen(...kontynuuj(), el('h2', {}, [tx('Wczytaj postać testową', 'Load test character')]), form, ...(mobilna() ? instaluj() : []), button(tx('Podgląd kreatora', 'Preview character creator'), newCharacter));
      screen(el('h2', {}, [tx('Wczytaj postać', "Load character")]), gBtn, gErr, el('p', { className: 'm-or' }, [tx('albo imieniem i kodem:', "or use a name and character code:")]), form, button(tx('Wstecz', "Back"), main));
    };

    // Keep account dialogs and automatic login behind the first-run offer.
    const start = () => {
      // Opened from the QR code / shared link: load that character right away.
      const fromLink = codeFromLink() ?? reopen;
      if (fromLink) {
        screen(el('p', {}, [LADOWANIE[Math.floor(Math.random() * LADOWANIE.length)]]));
        login(fromLink.name, fromLink.code).catch((e) => load(fromLink, (e as Error).message));
        return;
      }
      // Links from the landing page (/news): #nowa, #wczytaj, #konto open that screen.
      const goTo = location.hash.slice(1);
      if (['nowa', 'wczytaj', 'konto'].includes(goTo)) history.replaceState(null, '', sciezkaGry() + location.search);
      if (goTo === 'nowa') newCharacter();
      else if (goTo === 'wczytaj') load();
      else if (goTo === 'konto' && !TEST) {
        main();
        void (async () => {
          if (googleUser() && (await googleToken())) return account();
          if (await askAccount()) account();
        })();
      } else main();
    };
    if (proponowacNaStarcie()) {
      main();
      void oknoInstalacji('start').then(() => {
        if (location.hash || reopen) start();
      });
    } else start();
  });
}

/** Lets the browser (password manager) remember name + code. */
function remember(name: string, code: string, form?: HTMLFormElement | null) {
  try {
    const PC = (window as unknown as { PasswordCredential?: new (d: { id: string; password: string; name: string }) => Credential }).PasswordCredential;
    if (PC) navigator.credentials.store(new PC({ id: name, password: code, name })).catch(() => {});
    // Other browsers notice a submitted form with a password field.
    else if (form && form.classList.contains('m-remember')) form.requestSubmit();
  } catch {
    // Not supported: nothing to do.
  }
}

/** A hidden form with name + code, submitted so browsers offer to save them. */
function rememberForm(name: string, code: string) {
  const f = el('form', { className: 'm-remember', action: '#', method: 'post' }, [
    el('input', { name: 'username', autocomplete: 'username', value: name, readOnly: true }),
    el('input', { type: 'password', name: 'password', autocomplete: 'new-password', value: code, readOnly: true }),
  ]);
  f.onsubmit = (e) => e.preventDefault();
  return f;
}
