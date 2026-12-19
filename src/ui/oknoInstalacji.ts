import { tx } from '../i18n';
import { safariIOS, ukryjInstalacje, zainstaluj, zaproponowano } from '../instalacja';
import './oknoInstalacji.css';

const ikona = '<img src="./ikona-192.png" alt="" width="56" height="56">';
const znak = (path: string) => `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
const udostepnij = znak('M8 9H5Q3 9 3 11V20Q3 22 5 22H19Q21 22 21 20V11Q21 9 19 9H16 M12 15V2 M7 7L12 2L17 7');
const plus = znak('M6 3H18Q21 3 21 6V18Q21 21 18 21H6Q3 21 3 18V6Q3 3 6 3 M7 12H17 M12 7V17');

function przycisk(napis: string, klik: () => void, glowny = false) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = glowny ? 'm-btn m-primary' : 'm-btn';
  b.textContent = napis;
  b.onclick = klik;
  return b;
}

export function oknoInstalacji(skąd: 'start' | 'menu' | 'gra'): Promise<void> {
  if (ukryjInstalacje() || document.getElementById('instalacja')) return Promise.resolve();
  const d = document.createElement('dialog');
  d.id = 'instalacja';
  d.setAttribute('aria-labelledby', 'inst-tytul');
  d.innerHTML = '<header></header><h2 id="inst-tytul"></h2><section aria-hidden="true"></section><p aria-live="polite"></p><footer></footer>';
  const znakGry = d.querySelector('header')!;
  const tytul = d.querySelector('h2')!;
  const obraz = d.querySelector('section')!;
  const opis = d.querySelector('p')!;
  const akcje = d.querySelector('footer')!;
  const zamknij = () => d.close();
  const koniec = tx('Zamknij', 'Close');
  let zegar = 0;
  const wynik = new Promise<void>(resolve => {
    d.onclose = () => { clearTimeout(zegar); d.remove(); resolve(); };
  });
  document.body.append(d);
  znakGry.innerHTML = ikona;
  tytul.textContent = tx('Graj na pełnym ekranie!', 'Play in full screen!');
  opis.textContent = tx('Dodaj Exp-lore do ekranu głównego. Uruchom grę z ikony, żeby grać bez pasków przeglądarki.',
    'Add Exp-lore to your Home Screen. Launch it from the icon to play without browser bars.');

  function safari() {
    znakGry.remove();
    const kroki = [
      [tx('Udostępnij', 'Share'), tx('W Safari stuknij Udostępnij. Jeśli nie widzisz ikony, otwórz menu •••.', 'Tap Share in Safari. If the icon is hidden, open the ••• menu.'),
        `<span>‹　›</span><b class="cel">${udostepnij}</b><span>▤　❐</span>`],
      [tx('Do ekranu głównego', 'Add to Home Screen'), tx('Przewiń listę. Jeśli trzeba, stuknij „Pokaż więcej”, potem wybierz wiersz z plusem.', 'Scroll down. Tap Show More if needed, then select the row with the plus.'),
        `<span>${tx('Do ekranu głównego', 'Add to Home Screen')}</span><b class="cel">${plus}</b>`],
      [tx('Otwórz jako aplikację www', 'Open as Web App'), tx('Włącz przełącznik. Jeśli jest już zielony lub go nie ma, przejdź dalej.', 'Turn on the switch. If it’s already green or missing, continue.'),
        `<span>${tx('Otwórz jako aplikację www', 'Open as Web App')}</span><b class="cel suwak"></b>`],
      [tx('Dodaj', 'Add'), tx('Stuknij „Dodaj” w prawym górnym rogu ekranu.', 'Tap Add at the top right of the screen.'),
        `<span>${tx('Anuluj', 'Cancel')}</span><b class="cel">${tx('Dodaj', 'Add')}</b>`],
      [tx('Uruchom Exp-lore', 'Launch Exp-lore'), tx('Na ekranie głównym stuknij ikonę gry i obróć telefon poziomo.', 'Tap the game icon on your Home Screen and turn your phone sideways.'),
        `<b class="cel">${ikona}</b>`],
    ];
    let i = 0;
    let auto = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const wstecz = przycisk('‹', () => pokaz(i - 1, false));
    const dalej = przycisk('›', () => pokaz(i + 1, false));
    wstecz.setAttribute('aria-label', tx('Poprzedni krok', 'Previous step'));
    dalej.setAttribute('aria-label', tx('Następny krok', 'Next step'));
    const pauza = przycisk('', () => pokaz(i === kroki.length - 1 ? 0 : i, !auto));
    akcje.replaceChildren(wstecz, pauza, dalej, przycisk(koniec, zamknij, true));
    function pokaz(n: number, graj: boolean) {
      clearTimeout(zegar);
      i = n;
      auto = graj && i < kroki.length - 1;
      const [tyt, tekst, rys] = kroki[i];
      tytul.textContent = tyt;
      obraz.innerHTML = `<small>Safari　◆　${i + 1} / ${kroki.length}</small><div>${rys}</div>`;
      opis.textContent = tekst;
      wstecz.disabled = i === 0;
      dalej.disabled = i === kroki.length - 1;
      pauza.textContent = auto ? tx('Pauza', 'Pause') : dalej.disabled ? tx('Powtórz', 'Replay') : tx('Odtwórz', 'Play');
      if (auto) zegar = window.setTimeout(() => pokaz(i + 1, true), 3800);
    }
    pokaz(0, auto);
    pauza.focus();
  }

  async function instaluj() {
    start.disabled = true;
    const r = await zainstaluj();
    if (!d.open) return;
    if (!r.ok && !r.jak) { zamknij(); return; }
    tytul.textContent = r.ok ? tx('Gotowe!', 'Ready!') : tx('Dodaj ikonę gry', 'Add the game icon');
    opis.textContent = r.jak ?? tx('Uruchom Exp-lore z ikony na ekranie głównym.', 'Launch Exp-lore from the Home Screen icon.');
    akcje.replaceChildren(przycisk(koniec, zamknij, true));
    akcje.querySelector('button')?.focus();
  }

  const ios = safariIOS();
  const start = przycisk(ios ? tx('Pokaż jak', 'Show me how') : tx('Zainstaluj', 'Install'), ios ? safari : instaluj, true);
  akcje.append(start, przycisk(tx('Później', 'Later'), zamknij));
  d.showModal();
  zaproponowano();
  if (skąd !== 'start' && ios) safari();
  else if (skąd === 'menu') void instaluj();
  return wynik;
}
