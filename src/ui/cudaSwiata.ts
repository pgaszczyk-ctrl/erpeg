// Album „Cuda świata” w Księdze osiągnięć (właściciel 24.12.2026): każde miejsce z content/cudaSwiata.ts ma własną
// pieczęć. Rodzaje są zwinięte, żeby długa lista nie zasłoniła reszty Księgi; na górze najbliższe niezdobyte miejsce.
import { CUDA, RODZAJE_CUDOW, flagaCudu, ileCudow, nazwaCudu, odleglosc, zdobyty, type RodzajCudu } from '../content/cudaSwiata';
import { formatCzasPodrozy } from '../czasPodrozy';
import { lang, tr, tx } from '../i18n';
import { session } from '../quests';

const el = (tag: string, cls = '', text = '') => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** Które rodzaje gracz rozwinął (do zamknięcia gry). */
const rozwiniete = new Set<RodzajCudu>();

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
