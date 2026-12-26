import { pokazPostacie } from './listaPostaci';
import type { CityMap } from '../map/CityMap';
import { api, type LoginResult } from '../api';
import { startSession, loadContent, saveNow, session } from '../quests';
import { PX_PER_M } from '../map/CityMap';
import { lang, tx } from '../i18n';
import { LADOWANIE } from '../content/ladowanie';
import { googleSignOut, googleToken, googleUser } from '../google';
import { askAccount, liniaRegulaminu } from './account';
import { logoTekst } from './logo';
import { wersjaNapis, TEST, TEST_POSTACIE } from '../version';
import { TRUDNOSCI } from '../content/trudnosc';
import { trybyPrzygody } from './trybyPrzygody';
import { podgladRekruta } from './rekrutMenu';
import { BOHATEROWIE } from '../content/wyglad';
import { randomLook, type Look } from '../look';
import { zapamietanaPostac, zapomnijPostac, wznowienie } from '../pamiecPostaci';
import { ukryjInstalacje, proponowacNaStarcie, safariIOS, mobilna } from '../instalacja';
import { oknoInstalacji } from './oknoInstalacji';
import { loadSettings } from '../settings';
import { PO_DEMO_START, PO_DEMO_KLUCZ } from '../content/demo';
import { showLoginMap, beginMapIntro } from './loadingMap';
import { przedWejsciem, anulujWejscie } from './poziomo';
import { sciezkaGry } from '../sciezka';
import { randomModul } from './modulPostac';
import { wyborPlci, BRAK_PLCI } from './wyborPlci';
import { bladNazwy, losowaNazwaPostaci, MAKS_NAZWY_POSTACI } from '../content/tytulyPostaci';
import { przygotujMiasta, znajdzMiejsceStartu, type MiejsceStartu } from '../miastaStartu';
import { getMap, nameWorldMap } from '../travel';
import { worldMapId } from '../map/worldRules';

// The start screen (an HTML overlay above the game): new character, load
// character. Resolves once a character is ready to play.

// Dawne nazwy mogą być dłuższe. Limit kreatora nie dotyczy logowania.
const SZKIC_NAZWY = 'exp-new-character-language';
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

    let watch: AbortController | undefined;
    const screen = (...children: (Node | string)[]) => {
      watch?.abort();
      box.classList.remove('m-signed');
      box.parentElement!.scrollTop = 0;
      box.replaceChildren(el('h1', {}, [logoTekst()]), el('p', { className: 'm-sub' }, [tx('Przygoda palcem po mapie', 'Finger-on-the-map adventure')]), ...children, el('p', { className: 'm-ver' }, [wersjaNapis()]), el('p', { className: 'm-ver' }, [tx('Mapy: © OpenStreetMap · Pogoda: MET Norway · Śnieg: Open-Meteo.com · Flora i ziemia: ESA WorldCover 2021, RESOLVE Ecoregions 2017, Sentinel-2 cloudless 2016 (EOX, Copernicus)', "Maps: © OpenStreetMap · Weather: MET Norway · Snow: Open-Meteo.com · Flora and soil: ESA WorldCover 2021, RESOLVE Ecoregions 2017, Sentinel-2 cloudless 2016 (EOX, Copernicus)")]));
      const languages = el('select', { 'ariaLabel': 'Language / Język' }, [el('option', {value:'pl'}, ['Polski']), el('option', {value:'en'}, ['English'])]);
      languages.value = lang;
      languages.onchange = () => {
        try { localStorage.setItem('exp-language', languages.value); } catch { /* URL still works */ }
        const url = new URL(location.href);
        url.searchParams.set('lang', languages.value);
        if (box.querySelector('.m-warianty')) {
          url.hash = 'nowa';
          const name = box.querySelector<HTMLInputElement>('input[data-edited-name]')?.value;
          const plec = box.querySelector<HTMLElement>('[data-plec][aria-checked="true"]')?.dataset.plec;
          try { sessionStorage.setItem(SZKIC_NAZWY, JSON.stringify({ name, plec })); } catch { /* private mode */ }
        }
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
    const play = async (r: LoginResult, gdzie?: MiejsceStartu | null, rememberDevice = true) => {
      przedWejsciem(); // a restored session starts without a tap: the page still turns before the loading cover
      watch?.abort();
      if (root) beginMapIntro(root);
      // Show the response before session/scene preparation can occupy the thread.
      await Promise.all([contentReady, new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())))]);
      startSession(r, rememberDevice);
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

    const kontynuuj = () => {
      const z = zapamietanaPostac();
      if (!z) return [];
      const err = error();
      const b: HTMLButtonElement = button('▶ ' + z.name, () =>
        busy(b, err, async () => {
          try {
            await login(z.name, z.code, 'device');
          } catch (e) {
            if (/Nie ma takiej postaci/i.test((e as Error).message)) zapomnijPostac();
            throw e;
          }
        }, tx('Wchodzisz do gry…', 'Entering the game…')), 'm-primary');
      const note = el('small', { className: 'm-sub' }, [tx(
        'Ta przeglądarka pamięta postać. Do gry potrzebujesz połączenia z serwerem.',
        'This browser remembers your character. Playing requires a server connection.')]);
      const forget = el('button', { type: 'button', className: 'm-link', onclick: () => {
        if (!confirm(tx('Usunąć skrót z tego urządzenia? Jeśli postać nie jest na koncie, możesz utracić do niej dostęp.',
          'Remove the shortcut from this device? You may lose access if the character is not linked to an account.'))) return;
        zapomnijPostac();
        main();
      } }, [tx('Zapomnij tę postać na tym urządzeniu', 'Forget this character on this device')]);
      return [el('section', {className:'m-device'}, [
        el('strong', {}, [tx('Skrót na tym urządzeniu', 'Shortcut on this device')]), b, err, note, forget,
      ])];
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

    const signOut = () => {
      googleSignOut();
      main();
    };
    const accountActions = () => {
      const open = async (via?: 'google') => {
        if (await askAccount(undefined, via)) account();
      };
      return [
        button(tx('Zaloguj przez Google', 'Sign in with Google'), () => open('google'), 'm-google'),
        button(tx('Zaloguj przez e-mail', 'Sign in with email'), () => open()),
      ];
    };

    // The test server: only loading the test characters (and the one played last on this device).
    const main = (): void => {
      if (googleUser()) return void account();
      screen(
        ...accountActions(),
        ...kontynuuj(),
        button(TEST ? tx('Podgląd kreatora','Preview character creator') : tx('Nowa postać', 'New character'), () => newCharacter(), zapamietanaPostac() ? '' : 'm-primary'),
        ...instaluj(),
      );
    };

    const newCharacter = () => {
      let poDemo = false;
      try { poDemo = localStorage.getItem(PO_DEMO_KLUCZ) === '1'; } catch { /* no storage: the normal form */ }
      const name = input({ maxLength: MAKS_NAZWY_POSTACI, placeholder: tx('np. Gniewko Miedzianooki', 'e.g. Aldren Blackthorn') });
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
      // Optionally assign the new character to this account.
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
          const blad = bladNazwy(nazwa);
          if (blad) throw new Error(blad);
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
          const linked = token && await api.linkGoogle(r.player.name, r.player.idik, token).catch(() => null);
          if (poDemo) try { localStorage.removeItem(PO_DEMO_KLUCZ); } catch { /* nothing to clear */ }
          if (linked && linked.ok) r.player.konto = true;
          await play(r, gdzie, !r.player.konto);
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
      return { name, plec };
    };

    /** Signs in to the player account (e-mail or Google), then runs `then`. */
    const signInThen = async (err: HTMLElement, then: () => void) => {
      err.textContent = '';
      if (await askAccount()) then();
    };

    const account = async (): Promise<void> => {
      const user = googleUser();
      if (!user) return main();
      const err = error();
      const list = el('div', {className:'m-list m-chars m-roster'}, [tx('Wczytuję…','Loading…')]);
      const heading = el('p', {className:'m-identity'}, [
        tx('Zalogowano','Signed in'), el('strong', {}, [user.email || tx('Konto gracza','Player account')]),
      ]);
      const logout = button(tx('Wyloguj','Sign out'), signOut);
      const create = button(TEST ? tx('Podgląd kreatora','Preview character creator') : tx('Nowa postać','New character'), () => newCharacter());
      screen(heading, list, err, logout, create, ...instaluj());
      box.classList.add('m-signed');
      const current = () => {
        if (!list.isConnected) return false;
        const now = googleUser();
        if (now && now.email === user.email) return true;
        main();
        return false;
      };
      // Switching accounts or signing out in another tab must clear an open list.
      watch = new AbortController();
      window.addEventListener('storage', () => { current(); }, {signal:watch.signal});
      try {
        const token = await googleToken();
        if (!current()) return;
        if (!token) throw new Error();
        const chars = await api.myCharacters(token);
        if (!current()) return;
        pokazPostacie(list, chars, (c, b) => busy(b, err, async () => {
          if (!current()) return;
          box.inert = true;
          try {
            if (!await googleToken()) throw new Error(tx('Odśwież logowanie.', 'Please sign in again.'));
            if (current()) await login(c.name, c.idik, 'account');
          } finally { box.inert = false; }
        }, tx('Wchodzisz do gry…','Entering the game…')));
      } catch {
        if (!current()) return;
        list.replaceChildren(button(tx('Spróbuj ponownie','Retry'), account));
        err.textContent = tx('Nie udało się wczytać postaci. Sprawdź połączenie lub zaloguj się ponownie.',
          'Could not load characters. Check your connection or sign in again.');
      }
    };
    const login = async (name: string, key: string, source: 'device' | 'account' | 'hospital') => {
      if (TEST && source !== 'device' && !TEST_POSTACIE.some(n => n.toLowerCase() === name.toLowerCase())) {
        throw new Error('Na serwerze testowym grają tylko postacie testowe.');
      }
      const r = await api.login(name, key);
      const ready = r.player.dead ? await api.szpitalPowrot(r.player.name, r.player.idik) : r;
      await play(ready, undefined, source !== 'account' && !ready.player.konto);
    };

    const resume = async (choice: {name: string; konto: boolean}) => {
      if (choice.konto) {
        const token = await googleToken();
        if (token) {
          const chars = await api.myCharacters(token);
          const hero = chars.find(c => c.name === choice.name);
          if (hero && token === googleUser()?.access_token) return login(hero.name, hero.idik, 'account');
        }
      } else {
        const saved = zapamietanaPostac();
        if (saved?.name === choice.name) return login(saved.name, saved.code, 'device');
      }
      main();
    };

    const start = () => {
      const choice = wznowienie();
      if (reopen || choice) {
        screen(el('p', {}, [LADOWANIE[Math.floor(Math.random() * LADOWANIE.length)]]));
        const enter = reopen ? login(reopen.name, reopen.code, 'hospital') : resume(choice!);
        void enter.catch(() => { anulujWejscie(); main(); });
        return;
      }
      // Links from the landing page (/news): #nowa, #wczytaj, #konto open that screen.
      const goTo = location.hash.slice(1);
      if (['nowa', 'wczytaj', 'konto'].includes(goTo)) history.replaceState(null, '', sciezkaGry() + location.search);
      if (goTo === 'nowa') {
        const { name, plec } = newCharacter();
        // Jednorazowo po zmianie języka. Zwykła sugestia losuje się w nowym języku.
        try {
          const raw = sessionStorage.getItem(SZKIC_NAZWY);
          sessionStorage.removeItem(SZKIC_NAZWY);
          if (!raw) return;
          const draft = JSON.parse(raw);
          if (typeof draft.name === 'string' && draft.name.length <= MAKS_NAZWY_POSTACI) {
            name.value = draft.name;
            name.dataset.editedName = '1';
          }
          if (draft.plec === 'k' || draft.plec === 'm') {
            plec.el.querySelector<HTMLButtonElement>(`[data-plec="${draft.plec}"]`)?.click();
          }
        } catch { /* storage unavailable or invalid draft */ }
      }
      else if (goTo === 'wczytaj') main();
      else if (goTo === 'konto' && !TEST) {
        main();
        void (async () => {
          if (!googleUser() && await askAccount()) account();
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
