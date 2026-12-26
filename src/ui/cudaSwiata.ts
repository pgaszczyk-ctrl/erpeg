// Album „Cuda świata” w Księdze osiągnięć (właściciel 24.12.2026): każde miejsce z content/cudaSwiata.ts ma własną
// pieczęć. Rodzaje są zwinięte, żeby długa lista nie zasłoniła reszty Księgi; na górze najbliższe niezdobyte miejsce.
import { CUDA, RODZAJE_CUDOW, flagaCudu, ileCudow, nazwaCudu, odleglosc, zdobyty, type RodzajCudu } from '../content/cudaSwiata';
import { formatCzasPodrozy } from '../czasPodrozy';
import { lang, tr, tx } from '../i18n';
import { session } from '../quests';
import { strojPostaci } from '../chibi/LudzikChibi';
import { gear } from '../inventory';
import { maWidok, miniaturaCudu, przygotujWidokCudu } from './widokCudu';

const el = (tag: string, cls = '', text = '') => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** Które rodzaje gracz rozwinął (do zamknięcia gry). */
const rozwiniete = new Set<RodzajCudu>();

/** Odtwarza widok nad otwartym Kufrem: to samo ujęcie, które bohater zobaczył na miejscu. */
function odtworz(id: string, przycisk: HTMLElement) {
  if (przycisk.classList.contains('laduje')) return;
  przycisk.classList.add('laduje');
  przygotujWidokCudu(id, strojPostaci(session.look, session.name, gear.equip), 1, session.flagi[`cud-strona:${id}`] ?? 0, (w) => {
    przycisk.classList.remove('laduje');
    if (!w) { przycisk.classList.add('brak'); return; }
    if (!przycisk.isConnected) return w.porzuc();
    w.pokaz(() => przycisk.isConnected && przycisk.focus());
  });
}

const NA_STRONIE = 12;
/** Księga wspomnień: widoki zdobytych cudów, najnowsze pierwsze; dotknięcie obrazka odtwarza całą animację. */
export function ksiegaWspomnien() {
  const s = el('section', 'k-well');
  s.id = 'k-wspomnienia';
  const moje = CUDA.filter((c) => zdobyty(session.flagi, c.id) && maWidok(c.id)).sort((a, b) => session.flagi[flagaCudu(b.id)] - session.flagi[flagaCudu(a.id)]);
  s.append(el('div', 'k-plate', tx('Księga wspomnień', 'Book of memories')));
  if (!moje.length) { s.append(el('div', 'k-sub', tx('Dojdź do cudu świata, a jego widok zostanie tu na zawsze.', 'Reach a wonder of the world and its view stays here for good.'))); return s; }
  s.append(el('div', 'k-sub', tx('Dotknij obrazka, żeby zobaczyć to miejsce jeszcze raz.', 'Tap a picture to see the place again.')));
  const g = el('div', 'k-wsp'), kraje = new Intl.DisplayNames([lang], { type: 'region' }), dzien = new Intl.DateTimeFormat(lang === 'pl' ? 'pl-PL' : 'en-GB', { timeZone: 'UTC' }), stroj = strojPostaci(session.look, session.name, gear.equip);
  // Miniatury liczą się dopiero, gdy obrazek wchodzi na ekran.
  const widac = new IntersectionObserver((w) => { for (const e of w) if (e.isIntersecting) { widac.unobserve(e.target); const b = e.target as HTMLElement; void miniaturaCudu(b.dataset.cud!, stroj, session.flagi[`cud-strona:${b.dataset.cud!}`] ?? 0).then((u) => { if (u) (b.querySelector('.k-wsp-ob') as HTMLElement).style.backgroundImage = `url(${u})`; else b.classList.add('brak'); }); } }, { rootMargin: '120px' });
  let ile = 0;
  const wiecej = el('button', 'c-btn') as HTMLButtonElement;
  const dodaj = () => {
    for (const c of moje.slice(ile, ile + NA_STRONIE)) {
      const b = el('button', 'k-wsp-k') as HTMLButtonElement;
      b.type = 'button'; b.dataset.cud = c.id;
      b.setAttribute('aria-label', `${tx('Zobacz jeszcze raz', 'See again')}: ${nazwaCudu(c)}`);
      const ob = el('span', 'k-wsp-ob'); ob.append(el('span', 'k-wsp-gra'));
      b.append(ob, el('b', '', nazwaCudu(c)), el('span', 'k-wsp-kiedy', `${kraje.of(c.kraj)} · ${dzien.format(session.flagi[flagaCudu(c.id)] * 86_400_000)}`));
      b.onclick = () => odtworz(c.id, b);
      g.append(b); widac.observe(b);
    }
    ile += NA_STRONIE;
    wiecej.hidden = ile >= moje.length;
    wiecej.textContent = `${tx('Starsze wspomnienia', 'Older memories')} (${Math.max(0, moje.length - ile)})`;
  };
  wiecej.onclick = dodaj;
  dodaj();
  s.append(g, wiecej);
  return s;
}

export function albumCudow(gdzie?: { lat: number; lon: number } | null) {
  const s = el('section', 'k-well');
  s.id = 'k-cuda';
  const kraje = new Intl.DisplayNames([lang], { type: 'region' }), dzien = new Intl.DateTimeFormat(lang === 'pl' ? 'pl-PL' : 'en-GB', { timeZone: 'UTC' });
  s.append(el('div', 'k-plate', tx('Cuda świata', 'Wonders of the world')),
    el('div', 'k-sub', `${tx('Zdobyte', 'Reached')}: ${ileCudow(session.flagi)} / ${CUDA.length}`));
  if (gdzie) {
    const brak = CUDA.filter((c) => !zdobyty(session.flagi, c.id)).map((c) => ({ c, m: odleglosc(gdzie.lat, gdzie.lon, c.lat, c.lon) })).sort((a, b) => a.m - b.m)[0];
    if (brak) s.append(el('div', 'k-sub', `🧭 ${tx('Najbliżej', 'Nearest')}: ${nazwaCudu(brak.c)} (${kraje.of(brak.c.kraj)}) – ${formatCzasPodrozy(brak.m)} ${tx('pieszo w linii prostej', 'on foot as the crow flies')}`));
  }
  for (const rodzaj of Object.keys(RODZAJE_CUDOW) as RodzajCudu[]) {
    const lista = CUDA.filter((c) => c.rodzaj === rodzaj), { ikona, nazwa } = RODZAJE_CUDOW[rodzaj];
    const d = el('details', 'k-cuda') as HTMLDetailsElement;
    d.open = rozwiniete.has(rodzaj);
    d.append(el('summary', '', `${ikona} ${tr(nazwa)} · ${lista.filter((c) => zdobyty(session.flagi, c.id)).length} / ${lista.length}`));
    // Pieczęcie powstają dopiero po rozwinięciu.
    const wypelnij = () => {
      if (d.querySelector('.k-seals')) return;
      const g = el('div', 'k-seals');
      for (const c of lista) {
        const kiedy = session.flagi[flagaCudu(c.id)], k = el('div', `k-seal${kiedy ? ' k-seal-on' : ''}`);
        k.append(el('div', 'k-seal-ic', ikona), el('div', 'k-seal-name', nazwaCudu(c)), el('div', 'k-seal-desc', `${kraje.of(c.kraj)}. ${tr(c.opis)}`));
        if (kiedy) k.append(el('div', 'k-seal-pr', `✓ ${dzien.format(kiedy * 86_400_000)}`));
        g.append(k);
      }
      d.append(g);
    };
    if (d.open) wypelnij();
    d.addEventListener('toggle', () => { if (d.open) { rozwiniete.add(rodzaj); wypelnij(); } else rozwiniete.delete(rodzaj); });
    s.append(d);
  }
  return s;
}
