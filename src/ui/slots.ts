import { itemIcon, goodsPicture, rzeczUrl } from './itemIcon';
import { palecPrzewija, ustawTrzymanie } from './przewijanie';
import { naEkranie } from '../obrot';
import { tx } from '../i18n';
import { item, goodsN, goodsLabel, imbueOf, gear, type Slot, type Place } from '../inventory';
import { JAKOSCI_BRONI, JAKOSCI_PANCERZA, PLECAK, MIEJSCA, type Miejsce } from '../content/przedmioty';
import { GRUPY } from '../content/sklepy';
import { nazwaFlakonu, opisFlakonu, celFlakonu } from './flakony';
import { esencja } from '../content/esencje';
import { rzadkoscPrzedmiotu, RZADKOSCI } from '../content/rzadkosc';

// Item grids shared by the character sheet (equipment + backpack) and the
// chest (chest + backpack): one look for a slot, and dragging things between
// slots with pointer events (mouse and fingers alike). A short tap without
// dragging is a tap.

/** Items without a picture yet (the „Serce Zębatka” rewards) – until the artist draws them. */
const ITEM_EMOJI: Record<string, string> = { gwizdek_maszynisty: '🚂', kluczyk_nakrecacz: '🗝', kieszonkowy_chronometr: '⏱', cukierniczy_cylinder: '🎩', paczek: '🍩', hamburger: '🍔' };
export const SLOT_ICON: Record<Miejsce, string> = { bron: '🗡', dystans: '🛡', zbroja: '🦺', helm: '⛑', buty: '🥾', amulet: '📿', talizman: '🧿', talizman2: '🧿', talizman3: '🧿' };
/** Greyed pictures in empty equipment places (what goes there). */
const EMPTY_PIC: Partial<Record<Miejsce, string>> = { bron: 'zelazny', dystans: 'tarcza_drewniana', zbroja: 'skorzana_zbroja', helm: 'skorzany_helm', buty: 'skorzane_buty', talizman: 'podkowa_szczescia', talizman2: 'podkowa_szczescia', talizman3: 'podkowa_szczescia' };

function el(tag: string, cls = '', text = '') {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

/** Five pixel squares; the filled count is the quality rank, also accessible as text. */
export function qualityDots(id: string) {
  const p = item(id);
  const q = p?.jakosc;
  const nazwy = p?.miejsce === 'bron' ? JAKOSCI_BRONI : JAKOSCI_PANCERZA;
  if (q === undefined) return null;
  const dots = el('span', 'weapon-quality');
  dots.setAttribute('role', 'img'); dots.setAttribute('aria-label', `Jakość: ${nazwy[q]}, ${q + 1} z 5`);
  dots.title = nazwy[q];
  for (let i = 0; i < 5; i++) dots.append(el('i', i <= q ? 'filled' : ''));
  return dots;
}

export function slotIcon(s: Slot): Node | string {
  if ('goods' in s) {
    const pic = goodsPicture(s.goods);
    if (!pic) return GRUPY[s.goods].ikona;
    const img = document.createElement('img');
    img.src = pic;
    img.className = 'item-ico sl-ico';
    img.alt = '';
    img.draggable = false;
    return img;
  }
  if ('esencja' in s) {
    const url = rzeczUrl(`esencja_${s.esencja}`);
    if (!url) return esencja(s.esencja)?.ikona ?? '🧪';
    const img = document.createElement('img');
    img.src = url;
    img.className = 'item-ico sl-ico';
    img.alt = '';
    img.draggable = false;
    return img;
  }
  const p = item(s.item);
  if (!p) return '?';
  return itemIcon(p.id, 'item-ico sl-ico') ?? ITEM_EMOJI[p.id] ?? (p.efekt ? '✨' : p.rodzaj === 'magia' ? '🪄' : SLOT_ICON[p.miejsce]);
}

export function slotLabel(s: Slot) {
  if ('goods' in s) return goodsLabel(s);
  if ('esencja' in s) {
    const e = esencja(s.esencja);
    return e ? `${nazwaFlakonu(e)} · ${e.minut} min. ${opisFlakonu(e)} ${celFlakonu(e)}` : s.esencja;
  }
  const p = item(s.item);
  const imb = imbueOf(s.item);
  return p ? `${p.nazwa}${p.opis ? ` – ${p.opis}` : ''}${p.leczenie ? ` Leczy: +${p.leczenie} ${p.leczenie === 1 ? 'serce' : p.leczenie < 5 ? 'serca' : 'serc'}. Zużywane po miksturach i jadalnych zbiorach.` : ''}${imb ? ` ${imb.e.ikona} ${nazwaFlakonu(imb.e)} · ${imb.minutes} min.` : ''}` : s.item;
}

const key = (p: Place) => (p.zone === 'eq' ? p.m : String(p.i));

/** One slot. `m` = an equipment place (an empty one shows a greyed picture of what goes there). */
export function slotCell(s: Slot | null, place: Place, extra = '') {
  const c = el('div', `sl-cell${s ? '' : ' sl-empty'}${extra ? ` ${extra}` : ''}`);
  c.dataset.zone = place.zone;
  c.dataset.key = key(place);
  if (s) {
    c.dataset.full = '1';
    const pic = el('span', 'sl-pic');
    pic.append(slotIcon(s));
    c.append(pic);
    if ('goods' in s) c.append(el('span', 'sl-n', String(goodsN(s))));
    if ('esencja' in s && !rzeczUrl(`esencja_${s.esencja}`)) c.append(el('span', 'sl-flask', '🧪'));
    if ('item' in s) {
      const dots = qualityDots(s.item); if (dots) c.append(dots);
      // Better than common glows in its rarity's colour (uncommon green, rare blue, epic purple, unique orange).
      const rz = rzadkoscPrzedmiotu(s.item);
      if (RZADKOSCI[rz].poziom > 0) { c.classList.add('rz', `rz-${rz}`); c.style.setProperty('--rz', RZADKOSCI[rz].css); }
      // A quiver shows the arrows left (owner, 8 Dec 2026).
      const kol = item(s.item);
      if (kol?.miejsce === 'dystans' && kol.rodzaj === 'luk') {
        const n = el('span', 'sl-n sl-strzaly', `🏹${gear.ammo.strzaly}`);
        n.title = `Strzały: ${gear.ammo.strzaly}`;
        c.append(n);
      }
      const imb = imbueOf(s.item);
      if (imb) {
        const b = el('span', 'sl-imb', `${imb.e.ikona}${imb.minutes}′`);
        b.style.borderColor = imb.e.kolor;
        c.append(b);
      }
    }
    c.title = slotLabel(s);
  } else if (place.zone === 'eq') {
    const ghost = EMPTY_PIC[place.m] ? itemIcon(EMPTY_PIC[place.m]!, 'item-ico sl-ico item-ghost') : null;
    const pic = el('span', 'sl-pic sl-ghost');
    pic.append(ghost ?? SLOT_ICON[place.m]);
    c.append(pic);
    c.title = MIEJSCA[place.m];
  }
  if (place.zone === 'eq') c.append(el('span', 'sl-tag', MIEJSCA[place.m]));
  return c;
}

/** Backpack coordinates are shared by all views. Never filter before assigning data-key. */
export function bagCells(lockedRows = false) {
  const cells = Array.from({ length: PLECAK.miejsc }, (_, i) =>
    slotCell(gear.bag[i] ?? null, { zone: 'bag', i }));
  if (lockedRows) {
    const lock = el('div', 'k-zablokowane');
    lock.title = tx('10 zablokowanych miejsc', '10 locked slots');
    lock.setAttribute('role', 'img');
    lock.setAttribute('aria-label', lock.title);
    for (let i = 0; i < 10; i++) lock.append(el('span'));
    lock.append(el('b'));
    cells.push(lock);
  }
  return cells;
}

export function placeOf(c: HTMLElement): Place | null {
  const z = c.dataset.zone;
  if (!z || c.dataset.key == null) return null;
  return z === 'eq' ? { zone: 'eq', m: c.dataset.key as Miejsce } : { zone: z as 'bag' | 'chest', i: Number(c.dataset.key) };
}

/**
 * Dragging between the slots inside `root`. `drop` moves a thing, `tap` is a
 * tap without dragging. Returns a function that removes the listeners.
 */
export function slotDrag(root: HTMLElement, h: { drop: (from: Place, to: Place) => void; tap: (at: Place) => void }) {
  // A finger must rest on a thing for TRZYMAJ_MS before it lifts (owner, 8 Nov 2026: sliding the trunk scrolled
  // nothing and tapped whatever it started on); moving sooner is a scroll (ui/przewijanie.ts), never a tap.
  const TRZYMAJ_MS = 220;
  const PROG = 9;
  let drag: { from: Place; cell: HTMLElement; ghost: HTMLElement | null; x: number; y: number; id: number; t: number; dotyk: boolean; zly: boolean } | null = null;
  const down = (e: PointerEvent) => {
    const c = (e.target as HTMLElement).closest<HTMLElement>('.sl-cell');
    const from = c && placeOf(c);
    if (!c || !from) return;
    const dotyk = e.pointerType !== 'mouse';
    if (!dotyk) e.preventDefault();
    drag = { from, cell: c, ghost: null, x: e.clientX, y: e.clientY, id: e.pointerId, t: performance.now(), dotyk, zly: false };
  };
  ustawTrzymanie(() => !!drag && (drag.ghost !== null || (!drag.zly && !!drag.cell.dataset.full && performance.now() - drag.t >= TRZYMAJ_MS)));
  const place = (g: HTMLElement, e: PointerEvent) => {
    const q = naEkranie(e.clientX, e.clientY);
    g.style.left = `${q.x}px`;
    g.style.top = `${q.y}px`;
  };
  const move = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dist = Math.hypot(e.clientX - drag.x, e.clientY - drag.y);
    if (!drag.ghost && drag.dotyk && (palecPrzewija() || (dist > PROG && performance.now() - drag.t < TRZYMAJ_MS))) {
      drag.zly = true; // a scroll, not a drag or a tap
      return;
    }
    if (drag.zly) return;
    if (!drag.ghost && drag.cell.dataset.full && dist > 6) {
      const g = el('div', 'sl-drag');
      const pic = drag.cell.querySelector('.sl-pic');
      if (pic) g.append(pic.cloneNode(true));
      document.body.append(g);
      drag.ghost = g;
      drag.cell.classList.add('sl-lifted');
    }
    if (drag.ghost) place(drag.ghost, e);
  };
  const up = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    d.cell.classList.remove('sl-lifted');
    if (d.ghost) {
      d.ghost.remove();
      const t = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.closest<HTMLElement>('.sl-cell');
      const to = t && root.contains(t) ? placeOf(t) : null;
      if (to && e.type === 'pointerup') h.drop(d.from, to);
    } else if (e.type === 'pointerup' && !d.zly && !palecPrzewija() && Math.hypot(e.clientX - d.x, e.clientY - d.y) <= PROG) h.tap(d.from);
  };
  root.addEventListener('pointerdown', down);
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  return () => {
    root.removeEventListener('pointerdown', down);
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', up);
  };
}
