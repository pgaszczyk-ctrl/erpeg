import { DOMYSLNA_TRUDNOSC, TRUDNOSCI } from '../content/trudnosc';
import { tx } from '../i18n';
import './trybyPrzygody.css';

/**
 * The adventure-mode picker on the new-character form (owner, 7 Dec 2026): a carousel –
 * the chosen card big in the middle, its neighbours smaller and dimmed at the sides.
 * Click a side card, arrow keys or a swipe switch it; Normal is chosen by default.
 */
const PLANSZE = [
  { poziom: 0, obraz: 'rodzinny', podpis: () => tx('dziecięco łatwo', "child's play") },
  { poziom: DOMYSLNA_TRUDNOSC, obraz: 'przygoda', podpis: () => tx('naprzód, przygodo!', 'onward to adventure!') },
  { poziom: 4, obraz: 'hardkor', podpis: () => tx('wyzwanie dla ambitnych', 'a challenge for the ambitious') },
] as const;

/** Swipe distance (CSS px) that switches the card. */
const SWIPE_PX = 30;

export function trybyPrzygody() {
  const el = document.createElement('div');
  el.className = 'm-warianty';
  el.setAttribute('role', 'radiogroup');
  el.setAttribute('aria-label', tx('Wariant przygody', 'Adventure mode'));
  el.tabIndex = -1;
  const tor = document.createElement('div');
  tor.className = 'm-warianty-rzad';
  const ostrzezenie = document.createElement('small');
  ostrzezenie.className = 'm-wariant-ostrzezenie';
  ostrzezenie.setAttribute('aria-live', 'polite');
  let wybrana = PLANSZE.findIndex((p) => p.poziom === DOMYSLNA_TRUDNOSC);
  const przyciski = PLANSZE.map(({ poziom: id, obraz, podpis }, i) => {
    const trudnosc = TRUDNOSCI[id];
    const opis = id === DOMYSLNA_TRUDNOSC ? tx('Normalny', 'Normal') : tx(trudnosc.nazwa, trudnosc.en);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'm-wariant';
    b.dataset.wariant = obraz;
    b.setAttribute('role', 'radio');
    const img = document.createElement('img');
    img.alt = '';
    img.width = 288;
    img.height = 202;
    img.draggable = false;
    img.src = `${import.meta.env.BASE_URL}ui/warianty/${obraz}.webp`;
    const znaczek = document.createElement('span');
    znaczek.className = 'm-wariant-znaczek';
    znaczek.setAttribute('aria-hidden', 'true');
    znaczek.textContent = '✓';
    const nazwa = document.createElement('span');
    nazwa.className = 'm-wariant-nazwa';
    nazwa.textContent = opis;
    const pod = document.createElement('small');
    pod.className = 'm-wariant-podpis';
    pod.textContent = podpis();
    b.append(img, znaczek, nazwa, pod);
    b.onclick = () => { if (!przesunieto) ustaw(i); };
    return b;
  });
  function ustaw(i: number) {
    wybrana = Math.max(0, Math.min(PLANSZE.length - 1, i));
    przyciski.forEach((b, j) => {
      const d = j - wybrana;
      b.dataset.poz = d === 0 ? 'srodek' : d < 0 ? (d === -1 ? 'lewo' : 'poza-lewo') : (d === 1 ? 'prawo' : 'poza-prawo');
      b.setAttribute('aria-pressed', String(d === 0));
      b.setAttribute('aria-checked', String(d === 0));
      b.tabIndex = d === 0 ? 0 : -1;
      b.setAttribute('aria-hidden', String(Math.abs(d) > 1));
    });
    ostrzezenie.textContent = PLANSZE[wybrana].poziom === 4
      ? tx('Wrogowie: +20% życia i obrażeń. Śmierć: −10% całego EXP, także poniżej progu poziomu.',
        'Enemies: +20% health and damage. Death: −10% of total XP, which can cost levels.')
      : '';
  }
  // Keyboard: arrows (also Home/End) while the carousel has focus.
  el.addEventListener('keydown', (e) => {
    const krok = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : 0;
    const cel = e.key === 'Home' ? 0 : e.key === 'End' ? PLANSZE.length - 1 : wybrana + krok;
    if (!krok && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    e.stopPropagation();
    ustaw(cel);
    przyciski[wybrana].focus({ preventScroll: true });
  });
  // Swipe with a finger (or a dragged mouse).
  let start: { x: number; y: number; id: number } | null = null;
  let przesunieto = false;
  tor.addEventListener('pointerdown', (e) => { start = { x: e.clientX, y: e.clientY, id: e.pointerId }; przesunieto = false; });
  tor.addEventListener('pointermove', (e) => {
    if (!start || e.pointerId !== start.id) return;
    const dx = e.clientX - start.x;
    if (Math.abs(dx) >= SWIPE_PX && Math.abs(dx) > Math.abs(e.clientY - start.y)) {
      przesunieto = true;
      ustaw(wybrana + (dx < 0 ? 1 : -1));
      start = null;
    }
  });
  const koniec = () => { start = null; setTimeout(() => { przesunieto = false; }, 0); };
  tor.addEventListener('pointerup', koniec);
  tor.addEventListener('pointercancel', koniec);
  tor.append(...przyciski);
  el.append(tor, ostrzezenie);
  ustaw(wybrana);
  return { el, wybrany: () => PLANSZE[wybrana].poziom };
}
