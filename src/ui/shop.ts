import { headerBadge } from '../map/szyldy';
import './shop.css';
import { itemAssetUrl } from './itemIcon';
import { session } from '../quests';
import { blueprints } from '../astral/memory';
import { gear, ownedAmmo } from '../inventory';
import { AMUNICJA, STRZALY } from '../content/zuzycie';
import type { DialogRequest } from '../scenes/GameScene';
import type { ShopCategory, ShopEntry } from './shopData';

import { bagCells, slotCell } from './slots';
import { naEkranie } from '../obrot';
import { lang, tx } from '../i18n';
import { zakladkiPlecaka, kratkiZakladki, nazwaZakladki, nazwaZasobu, obrazZasobu, pustaZakladka, type Widok } from './zakladkiPlecaka';
import { zakladkaZasobu } from '../inventory';

const number = (n: number) => n.toLocaleString(lang === 'pl' ? 'pl-PL' : 'en-GB');
function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') {
  const e = document.createElement(tag); e.className = cls; e.textContent = text; return e;
}
function image(url: string, cls = '') {
  const img = el('img', cls); img.src = url; img.alt = ''; img.draggable = false; return img;
}
function button(text: string, cls: string, fn: () => void) {
  const b = el('button', cls, text); b.type = 'button'; b.onclick = fn; return b;
}
function fallback(entry: ShopEntry) {
  if (entry.id.startsWith('tent:')) return image(itemAssetUrl(entry.id));
  if (entry.icon) return el('span', 's26-food-icon', entry.icon);
  return image(itemAssetUrl(entry.category === 'magic' ? 'ksiega' : 'ogniwo'));
}

function picture(e: ShopEntry, large = false) {
  if (e.sale && 'kind' in e.sale) return obrazZasobu(e.sale.kind);
  const url = large && e.pictureLarge || e.picture;
  return url ? image(url, large ? 'item-hd' : '') : fallback(e);
}

function price(e: ShopEntry, n = 1) {
  if (e.price === undefined) return '';
  const total = e.price * n;
  const few = total % 10 >= 2 && total % 10 <= 4 && (total % 100 < 12 || total % 100 > 14);
  const unit = e.diamonds ? (total === 1 ? tx('diament', 'diamond') : tx(few ? 'diamenty' : 'diamentów', 'diamonds'))
    : (total === 1 ? tx('moneta', 'coin') : tx(few ? 'monety' : 'monet', 'coins'));
  return number(total) + ' ' + unit + (e.costNote ? ' + ' + e.costNote : '');
}

type Selection = { entries: ShopEntry[]; position?: number };
function tradeGestures(root: HTMLElement, drop: (cell: HTMLElement, target: HTMLElement) => void) {
  type Gesture = { id: number; x: number; y: number; time: number; cell?: HTMLElement; pane?: HTMLElement;
    top: number; scrolling?: boolean; ghost?: HTMLElement; hot?: HTMLElement | null };
  let drag: Gesture | undefined;
  let suppress = false;
  const clear = () => {
    if (!drag) return;
    drag.cell?.classList.remove('sl-lifted');
    drag.ghost?.remove();
    drag.hot?.classList.remove('s26-hot');
    drag = undefined;
  };
  root.addEventListener('pointerdown', e => {
    suppress = false;
    if (drag || !e.isPrimary || e.button !== 0) { suppress = true; clear(); return; }
    const t = e.target as HTMLElement;
    const cell = t.closest<HTMLElement>('[data-entry]') ?? undefined;
    const pane = t.closest<HTMLElement>('.s26-scroll') ?? undefined;
    if (!cell && (!pane || e.pointerType === 'mouse')) return;
    drag = { cell, pane, top: pane?.scrollTop ?? 0, id: e.pointerId, time: performance.now(), ...naEkranie(e.clientX, e.clientY) };
    cell?.setPointerCapture(e.pointerId);
  });
  const aim = (e: PointerEvent, cell: HTMLElement) => {
    const t = document.elementFromPoint(e.clientX, e.clientY);
    const selector = cell.closest('.s26-vendor') ? '.s26-player'
      : cell.dataset.zone === 'bag' ? '.s26-vendor, [data-zone="bag"]' : '.s26-vendor';
    const target = t?.closest<HTMLElement>(selector);
    return target && root.contains(target) && target !== cell ? target : null;
  };
  root.addEventListener('pointermove', e => {
    const d = drag;
    if (!d || e.pointerId !== d.id) return;
    const p = naEkranie(e.clientX, e.clientY), dx = p.x - d.x, dy = p.y - d.y;
    if (!d.ghost && !d.scrolling && Math.hypot(dx, dy) < 8) return;
    suppress = true;
    // A quick swipe along a scrollable list scrolls. A hold or a sideways move lifts the item.
    if (!d.ghost && !d.scrolling && e.pointerType !== 'mouse' && d.pane && d.pane.scrollHeight > d.pane.clientHeight + 1
        && (!d.cell || (Math.abs(dy) > Math.abs(dx) && performance.now() - d.time < 220))) d.scrolling = true;
    if (d.scrolling && d.pane) { d.pane.scrollTop = d.top - dy; return; }
    if (!d.cell) return;
    if (!d.ghost) {
      d.ghost = el('div', 's26-ghost');
      d.ghost.append((d.cell.querySelector('.sl-pic') ?? d.cell).cloneNode(true));
      d.cell.classList.add('sl-lifted');
      root.append(d.ghost);
    }
    d.ghost.style.left = p.x + 'px';
    d.ghost.style.top = p.y + 'px';
    d.hot?.classList.remove('s26-hot');
    d.hot = aim(e, d.cell);
    d.hot?.classList.add('s26-hot');
  });
  root.addEventListener('pointerup', e => {
    const d = drag;
    if (!d || e.pointerId !== d.id) return;
    const target = d.ghost && d.cell && aim(e, d.cell);
    clear();
    if (target && d.cell) drop(d.cell, target);
  });
  root.addEventListener('click', e => {
    if (suppress && e.detail) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  root.oncontextmenu = e => { if ((e.target as Element).closest('[data-entry]')) e.preventDefault(); };
  root.ondragstart = e => e.preventDefault();
  const interrupt = () => { if (drag) suppress = true; clear(); };
  root.addEventListener('pointercancel', interrupt);
  root.addEventListener('lostpointercapture', interrupt);
  window.addEventListener('blur', interrupt);
  window.addEventListener('resize', interrupt);
  document.addEventListener('visibilitychange', interrupt);
  return { interrupt, destroy() {
    clear();
    window.removeEventListener('blur', interrupt);
    window.removeEventListener('resize', interrupt);
    document.removeEventListener('visibilitychange', interrupt);
  } };
}

export interface ShopHandle {
  revision: number;
  lastIndex: number;
  update: (d: DialogRequest) => void;
  message: (text: string) => void;
  destroy: () => void;
  cancel: () => boolean;
}

export function showShop(initial: DialogRequest, choose: DialogRequest['onChoose']): ShopHandle {
  let request = initial;
  let selected = '';
  let category: ShopCategory = 'all';
  let weapons = false;
  let widok: Widok = 'plecak';
  /** Picking several cells of goods for one sale: cell key → its kind and count. */
  let kilka: Map<string, { entry: ShopEntry; n: number }> | null = null;
  let message = '';
  let historyEntry = true;
  const previouslyFocused = document.activeElement as HTMLElement | null;
  const root = el('div', 'm-screen s26-screen'); root.id = 'shop';
  const box = el('section', 's26-box'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-labelledby', 's26-title'); root.append(box); document.body.append(root);
  const overlay = el('div', 's26-overlay');
  const choices = new Map<HTMLElement, Selection>();
  let origin: HTMLElement | null = null;
  const cancel = () => {
    if (!overlay.isConnected) return false;
    overlay.remove(); box.inert = false;
    origin?.focus({ preventScroll: true });
    return true;
  };
  const gestures = tradeGestures(root, (cell, target) => {
    const selection = choices.get(cell);
    if (!selection || box.inert) return;
    if (target.dataset.zone === 'bag' && selection.position !== undefined) {
      request.shop!.moveBag?.(selection.position, Number(target.dataset.key));
      return;
    }
    select(cell);
    const entry = selection.entries[0];
    if (!entry.disabledReason && entry.price !== undefined) confirm(selection, entry);
  });
  history.pushState({ ...history.state, expShop: true }, '');
  const back = () => {
    if (cancel()) { history.pushState({ ...history.state, expShop: true }, ''); return; }
    historyEntry = false; choose(handle.lastIndex);
  };
  window.addEventListener('popstate', back);

  function select(cell: HTMLElement) {
    const choice = choices.get(cell);
    if (!choice) return;
    selected = cell.dataset.focus!;
    for (const c of choices.keys()) c.setAttribute('aria-pressed', String(c === cell));
    showCard(box.querySelector('.s26-detail')!, choice, choice.entries[0], false);
  }

  // Reuse the shop overlay so Escape, Back and focus restoration work as in a trade.
  // This is a read-only recollection. It must not enter the stock or sale array.
  function showBlueprint(plans: ReturnType<typeof blueprints>, index=0) {
    const plan=plans[index];
    if (!box.inert) origin = document.activeElement as HTMLElement;
    box.inert = true;
    const panel = el('section', 's26-confirm s26-blueprint');
    panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-label', plan.title);
    const page = el('ol', 's26-scroll');
    page.tabIndex = 0;
    for (const [part, text] of plan.known) {
      const row = el('li');
      row.append(el('strong', '', part), el('p', '', text));
      page.append(row);
    }
    for (let i = 0; i < plan.missing; i++) page.append(el('li', 's26-forgotten', tx('Brak wspomnienia', 'Memory missing')));
    const close = button(tx('Wróć', 'Back'), 's26-action s26-cancel', cancel);
    const select=el('select','s26-plans') as HTMLSelectElement;
    select.setAttribute('aria-label',tx('Schematy','Blueprints'));
    for(const entry of plans)select.append(el('option','',entry.title+' · '+entry.progress));
    select.selectedIndex=index;
    select.onchange=()=>showBlueprint(plans,select.selectedIndex);
    panel.append(plans.length>1?select:el('small','',tx('Kowal · Legendarny schemat','Smith · Legendary blueprint')),
      el('h3', '', plan.title + ' · ' + plan.progress),
      el('p', '', plan.complete
        ? tx('„Znamy już cały schemat. Teraz potrzebujemy materiałów.”',
             '“We have the whole blueprint. Now we need materials.”')
        : tx('„Pamiętasz więcej, niż myślisz. Gdy znajdziesz kolejny pergamin, opowiedz mi, co widzisz.”',
             '“You remember more than you think. When you find another scroll, tell me what you see.”')),
      page, close);
    overlay.replaceChildren(panel); root.append(overlay);
    (plans.length>1?select:close).focus({ preventScroll: true });
  }

  function confirm(choice: Selection, entry: ShopEntry, count = 1) {
    if (box.inert || entry.disabledReason) return;
    origin = document.activeElement as HTMLElement;
    box.inert = true;
    const panel = el('section', 's26-confirm');
    panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-label', entry.name);
    overlay.replaceChildren(panel); root.append(overlay);
    showCard(panel, choice, entry, true, count);
    panel.querySelector<HTMLElement>('.s26-cancel')?.focus({ preventScroll: true });
  }

  function showCard(panel: HTMLElement, choice: Selection, e: ShopEntry, pending: boolean, count = 1) {
    panel.replaceChildren();
    const sale = !!e.sale;
    const label = sale ? tx('Sprzedajesz', 'Selling') : e.price === undefined || e.category === 'services' ? tx('Usługa', 'Service') : tx('Kupujesz', 'Buying');
    const source = choice.position !== undefined ? tx('Pole ', 'Slot ') + (choice.position + 1) : sale && 'kind' in e.sale! ? nazwaZakladki(zakladkaZasobu(e.sale.kind)) : '';
    const about = el('div', 's26-about s26-scroll');
    about.append(el('small', '', label + (sale ? ' · ' + source : '')), el('h3', '', e.name));
    if (e.price !== undefined) about.append(el('div', 's26-unit', price(e) + (e.category === 'ammo' ? tx(' / zestaw', ' per pack') : tx(' / szt.', ' each'))));
    if (choice.entries.length > 1) {
      const kinds = el('div', 's26-kinds');
      kinds.setAttribute('role', 'group');
      kinds.setAttribute('aria-label', tx('Rodzaj towaru', 'Kind of goods'));
      for (const entry of choice.entries) {
        const kind = button('', 's26-kind', () => {
          if (entry === e) return;
          showCard(panel, choice, entry, pending);
          panel.querySelector<HTMLElement>('.s26-kind[aria-pressed=true]')?.focus();
        });
        kind.append(picture(entry), el('span', '', entry.name + ' × ' + entry.maxQuantity));
        kind.setAttribute('aria-pressed', String(entry === e));
        kind.disabled = !!entry.disabledReason;
        kinds.append(kind);
      }
      about.append(kinds);
    }
    if (pending) panel.setAttribute('aria-label', e.name);
    const pic = el('div', 's26-hero-image');
    pic.append(picture(e, true));
    panel.append(pic, about);
    const info = el('div', 's26-info s26-scroll');
    if (e.disabledReason) info.append(el('strong', '', e.disabledReason));
    if (!pending) {
      const stats = el('dl', 's26-stats');
      for (const [label, value, cls = ''] of e.stats ?? []) stats.append(el('dt', cls, label), el('dd', cls, value));
      info.append(stats);
      if (e.description) info.append(el('p', '', e.description));
      panel.append(info);
    }
    const actions = el('div', 's26-actions');
    const max = e.maxQuantity ?? 1;
    const qty = el('div', 's26-quantity');
    const field = el('input');
    const minus = button('−', '', () => set(field.valueAsNumber - 1));
    const plus = button('+', '', () => set(field.valueAsNumber + 1));
    const total = el('span');
    total.setAttribute('aria-live', 'polite');
    const action = button('', pending ? 's26-action s26-commit' : 's26-action s26-review', () => {
      if (!action.isConnected || action.disabled || !valid()) return;
      if (!pending) {
        if (e.price === undefined) choose(e.index);
        else confirm(choice, e, field.valueAsNumber);
        return;
      }
      action.disabled = true;
      cancel();
      choose(e.index, field.valueAsNumber);
    });
    action.dataset.action = e.id;
    action.append(el('strong', '', e.disabledReason && e.sale ? tx('Nie na sprzedaż', 'Unavailable') : e.action ?? tx('Kup', 'Buy')), total);
    const valid = () => Number.isSafeInteger(field.valueAsNumber) && field.valueAsNumber >= 1 && field.valueAsNumber <= max;
    const uwaga = el('div', 's26-uwaga');
    uwaga.setAttribute('role', 'status');
    const update = () => {
      uwaga.textContent = valid() ? ostrzezenie([{ entry: e, n: field.valueAsNumber }]) : '';
      action.disabled = !valid() || !!e.disabledReason;
      minus.disabled = !valid() || field.valueAsNumber <= 1;
      plus.disabled = !valid() || field.valueAsNumber >= max;
      total.textContent = valid() ? price(e, field.valueAsNumber) : '1–' + max;
    };
    const set = (n: number) => { field.value = String(n); update(); };
    field.type = 'number'; field.inputMode = 'numeric'; field.min = '1'; field.max = String(max);
    field.setAttribute('aria-label', tx('Liczba sztuk', 'Quantity'));
    minus.setAttribute('aria-label', tx('Odejmij sztukę', 'Remove one'));
    plus.setAttribute('aria-label', tx('Dodaj sztukę', 'Add one'));
    field.oninput = update; field.onfocus = () => field.select();
    set(count);
    if (e.maxQuantity !== undefined && !e.disabledReason) {
      const wszystkie = button('Max ' + max, 's26-maks', () => set(max));
      wszystkie.setAttribute('aria-label', tx('Wszystkie: ', 'All: ') + max);
      qty.append(minus, field, plus, wszystkie);
    }
    else if (pending) qty.append(el('span', '', e.category === 'ammo' ? tx('Liczba zestawów · 1', 'Packs · 1') : tx('Liczba sztuk · 1', 'Quantity · 1')));
    if (pending) {
      const dismiss = button(tx('Anuluj', 'Cancel'), 's26-exit s26-cancel', cancel);
      actions.append(dismiss);
      const sum = el('div', 's26-sum', sale ? tx('Otrzymasz', 'You receive') : tx('Zapłacisz', 'You pay'));
      sum.append(total);
      panel.append(qty, uwaga);
      if (e.ingredients) panel.append(el('div', 's26-ingredients', e.ingredients));
      panel.append(sum);
    } else actions.append(qty, uwaga);
    actions.append(action); panel.append(actions);
  }

  /** Says which quests would go short after the sale. */
  function ostrzezenie(list: { entry: ShopEntry; n: number }[]) {
    const brak = list.flatMap(({ entry: { sale }, n }) => {
      const chce = sale && 'kind' in sale ? request.shop!.needed?.[sale.kind] ?? 0 : 0;
      return sale && 'kind' in sale && chce && sale.count - n < chce ? [`${nazwaZasobu(sale.kind)} × ${chce}`] : [];
    });
    return brak.length ? tx('Potrzebne do zadania: ', 'Needed for a quest: ') + brak.join(', ') : '';
  }

  /** The card while several cells are being picked. */
  function pokazKilka(panel: HTMLElement) {
    const razem = new Map<string, { entry: ShopEntry; n: number }>();
    for (const { entry, n } of kilka!.values()) razem.set(entry.id, { entry, n: (razem.get(entry.id)?.n ?? 0) + n });
    const list = [...razem.values()], suma = list.reduce((a, { entry, n }) => a + entry.price! * n, 0);
    panel.classList.add('s26-kilka');
    const lista = el('dl', 's26-stats');
    for (const { entry, n } of list) {
      const kind = entry.sale && 'kind' in entry.sale ? nazwaZasobu(entry.sale.kind) : entry.name;
      lista.append(el('dt', '', `${kind} × ${n}`), el('dd', '', number(entry.price! * n)));
    }
    const info = el('div', 's26-info s26-scroll');
    info.append(list.length ? lista : el('p', '', tx('Dotknij kratek, które chcesz sprzedać.', 'Tap the cells you want to sell.')));
    const uwaga = el('div', 's26-uwaga', ostrzezenie(list));
    uwaga.setAttribute('role', 'status');
    const actions = el('div', 's26-actions');
    const sprzedaj = button('', 's26-action s26-review', () => {
      if (!sprzedaj.isConnected || !list.length) return;
      sprzedaj.disabled = true;
      kilka = null;
      request.shop!.sellMany?.(list);
    });
    sprzedaj.dataset.action = 'sell:many';
    sprzedaj.disabled = !list.length;
    sprzedaj.append(el('strong', '', tx('Sprzedaj', 'Sell')), el('span', '', suma ? number(suma) + tx(' monet', ' coins') : ''));
    const anuluj = button(tx('Anuluj', 'Cancel'), 's26-exit', () => { kilka = null; render(); });
    actions.append(uwaga, sprzedaj, anuluj);
    panel.replaceChildren(el('h3', '', tx('Sprzedaż kilku rodzajów', 'Selling several kinds')), info, actions);
  }

  function render() {
    gestures.interrupt(); cancel(); choices.clear();
    const data = request.shop!, sales = data.sales ?? [];
    const scroll = [...box.querySelectorAll('.s26-scroll')].map(e => e.scrollTop);
    const focus = (document.activeElement as HTMLElement)?.dataset.focus;
    box.replaceChildren();
    const head = el('header', 's26-head');
    const title = el('h2', '', request.title.replace(/^[^\p{L}\p{N}]+/u, '')); title.id = 's26-title';
    if (data.badge) title.prepend(headerBadge(data.badge));
    const close = button('×', 's26-close', () => choose(handle.lastIndex));
    close.setAttribute('aria-label', tx('Zamknij sklep', 'Close shop')); close.dataset.focus = 'close';
    const money = el('div', 's26-money');
    money.append(image('hud/zloto_16.png'), el('b', '', number(session.coins)), image(itemAssetUrl('diament')), el('b', '', number(session.diamenty)));
    money.setAttribute('aria-label', tx(`${session.coins} monet, ${session.diamenty} diamentów`, `${session.coins} coins, ${session.diamenty} diamonds`));
    head.append(title);
    const plans = data.badge === 'anvil' ? blueprints(session.flagi,session.stats.kills.Gryzel,lang) : [];
    const plan=plans.find(p=>p.latest)??plans[0];
    if (request.tabs || plan) {
      const tabs = el('div', 's26-tabs');
      request.tabs?.labels.forEach((name, i) => {
        const active = request.tabs!.active === i;
        const b = button(name, 's26-tab' + (active ? ' on' : ''), () => { if (!active) choose(-1 - i); });
        b.dataset.focus = 'tab:' + i; b.setAttribute('aria-pressed', String(active)); tabs.append(b);
      });
      if (plan) {
        const open = button(tx('Schematy ', 'Blueprints ') + plans.length, 's26-tab', () => showBlueprint(plans,plans.indexOf(plan)));
        open.dataset.focus = 'gryzel-blueprint';
        open.setAttribute('aria-haspopup', 'dialog');
        tabs.append(open);
      }
      head.append(tabs);
    }
    head.append(money, close);
    const notice = el('div', 's26-message', message);
    notice.setAttribute('role', 'status');
    box.append(head);
    if (data.science && request.tabs?.active === 0) {
      const panel = el('div', 's26-science');
      const speaker = el('div', 's26-speaker s26-scroll');
      speaker.append(image(data.portrait), el('p', '', request.text));
      const actions = el('div', 's26-choices s26-scroll');
      request.buttons.slice(0, -1).forEach((label, i) => actions.append(button(label, 's26-action', () => choose(i))));
      panel.append(speaker, actions); box.append(panel, notice);
      return;
    }
    const body = el('div', 's26-body');
    const vendor = el('section', 's26-vendor');
    const player = el('section', 's26-player');
    function register(cell: HTMLElement, entries: ShopEntry[], position?: number, klucz?: string) {
      if (!entries.length) return;
      entries.sort((a, b) => Number(!!a.disabledReason) - Number(!!b.disabledReason));
      const e = entries[0];
      choices.set(cell, { entries, position });
      cell.dataset.entry = e.id;
      cell.dataset.focus = position === undefined ? klucz ?? e.id : 'slot:' + position;
      cell.title = entries.map(v => v.name).join(' · ');
      cell.setAttribute('role', 'button'); cell.setAttribute('aria-label', cell.title);
      cell.tabIndex = 0;
      cell.onclick = () => select(cell);
      cell.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); select(cell); } };
    }
    const heading = el('div', 's26-line');
    const filter = el('div', 's26-categories');
    filter.setAttribute('role', 'group');
    filter.setAttribute('aria-label', tx('Kategoria oferty', 'Offer category'));
    const ammo = data.sellsAmmo ? ownedAmmo() : [];
    const categories: Record<ShopCategory, string> = {
      all: tx('Wszystko', 'All'), weapons: tx('Broń', 'Weapons'), armour: tx('Ochrona', 'Armour'),
      supplies: tx('Wyposażenie', 'Supplies'), ammo: tx('Amunicja', 'Ammo'), magic: tx('Magia', 'Magic'),
      services: tx('Usługi', 'Services'), food: tx('Jedzenie', 'Food'),
    };
    const icons = {
      weapons: 'zelazny', armour: 'tarcza_okuta', supplies: 'namiot', ammo: 'strzaly',
      magic: 'ksiega', services: 'mlot_kowalski', food: 'jablko',
    };
    const available = (Object.keys(categories) as ShopCategory[]).filter(id =>
      id === 'all' || data.entries.some(e => e.category === id) || (id === 'ammo' && ammo.length));
    if (!available.includes(category)) category = 'all';
    for (const id of available) {
      const tab = button('', 's26-stock-tab', () => {
        if (category === id) return;
        category = id; selected = ''; render();
        box.querySelector('.s26-stock')!.scrollTop = 0;
      });
      tab.dataset.focus = 'category:' + id;
      tab.title = categories[id];
      tab.setAttribute('aria-label', categories[id]);
      tab.setAttribute('aria-pressed', String(id === category));
      tab.append(id === 'all' ? el('span', 's26-all') : image(itemAssetUrl(icons[id])), el('span', 's26-caption', categories[id]));
      filter.append(tab);
    }
    heading.append(el('h3', '', category === 'all' ? tx('Oferta kupca', 'Merchant') : categories[category]));
    vendor.append(heading);
    if (ammo.length) {
      const quivers = el('div', 's26-quivers');
      for (const k of ammo) {
        const name = tx(AMUNICJA[k].nazwa, { strzaly: 'Arrows', belty: 'Bolts', naboje: 'Bullets' }[k]);
        const counter = el('span', 's26-ammo');
        const icon = image(itemAssetUrl(k));
        icon.alt = name; counter.title = name;
        counter.append(icon, el('span', '', name), gear.ammo[k] + '/' + STRZALY.kolczan);
        quivers.append(counter);
      }
      heading.append(quivers);
    }
    if (available.length > 2 || available.includes('ammo')) vendor.append(filter);
    const stock = el('div', 's26-stock s26-grid s26-scroll');
    const offers = category === 'all' ? data.entries : data.entries.filter(e => e.category === category);
    offers.forEach(e => {
      const cell = slotCell(e.itemId ? { item: e.itemId } : null, { zone: 'bag', i: e.index });
      cell.querySelector('.sl-strzaly')?.remove(); // own ammo is already shown above the offer
      cell.removeAttribute('data-zone'); cell.removeAttribute('data-key');
      if (!e.itemId) {
        cell.classList.remove('sl-empty');
        const pic = el('span', 'sl-pic'); pic.append(picture(e)); cell.append(pic);
      }
      if (e.badge || e.category === 'ammo') cell.append(el('b', 'sl-n', e.badge ?? '+' + e.id.split(':')[2]));
      register(cell, [e]); stock.append(cell);
    });
    for (let i = offers.length; i < Math.max(20, Math.ceil(offers.length / 5) * 5); i++)
      stock.append(el('div', 'sl-cell sl-empty'));
    const portrait = image(data.portrait, 's26-portrait');
    portrait.alt = data.science ? tx('Naukowiec', 'Scientist') : tx('Kupiec', 'Merchant');
    vendor.append(stock, portrait);
    const line = el('div', 's26-line s26-narzedzia');
    let siatka: HTMLElement;
    const detail = el('section', 's26-detail');
    if (widok === 'plecak') {
      siatka = el('div', 's26-grid s26-bag');
      const toggle = button(weapons ? tx('Wszystkie', 'All items') : tx('Tylko broń', 'Weapons only'), 's26-filter', () => { weapons = !weapons; render(); });
      toggle.dataset.focus = 'weapons';
      toggle.setAttribute('aria-pressed', String(weapons));
      line.append(toggle);
      bagCells().forEach((cell, i) => {
        if (gear.bag[i]) {
          const entries = sales.filter(({ sale }) => sale && 'position' in sale && sale.position === i);
          register(cell, entries, i);
          cell.classList.toggle('dim', weapons && !entries.some(e => e.category === 'weapons' || e.category === 'magic' && e.itemId));
        }
        siatka.append(cell);
      });
    } else {
      siatka = el('div', 's26-grid s26-zasoby s26-scroll');
      const { cells, kratki } = kratkiZakladki(widok, 20);
      siatka.append(...cells);
      for (const { kind, n, cell, klucz } of kratki) {
        const entry = sales.find(({ sale }) => sale && 'kind' in sale && sale.kind === kind);
        if (!entry) continue;
        cell.classList.toggle('dim', !!entry.disabledReason);
        if (!kilka) { register(cell, [entry], undefined, 'sell:' + klucz); continue; }
        cell.dataset.focus = 'sell:' + klucz;
        cell.setAttribute('aria-pressed', String(kilka.has(klucz)));
        cell.onclick = () => {
          if (entry.disabledReason || !kilka) return;
          if (!kilka.delete(klucz)) kilka.set(klucz, { entry, n });
          cell.setAttribute('aria-pressed', String(kilka.has(klucz)));
          pokazKilka(detail);
        };
        cell.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); cell.click(); } };
      }
      const wiele = button(tx('Sprzedaj kilka rodzajów', 'Sell several kinds'), 's26-filter', () => { kilka = kilka ? null : new Map(); render(); });
      wiele.dataset.focus = 'kilka';
      wiele.setAttribute('aria-pressed', String(!!kilka));
      if (kilka || kratki.some(({ kind }) => sales.some(({ sale, disabledReason }) => !disabledReason && sale && 'kind' in sale && sale.kind === kind))) line.append(wiele);
      else if (!kratki.length) line.append(el('span', 's26-pusto', pustaZakladka(widok)));
    }
    const zakladki = zakladkiPlecaka(widok, w => { widok = w; selected = ''; kilka = null; render(); });
    player.append(zakladki, siatka, line);
    body.append(vendor, player);
    box.append(body, detail, notice);
    if (kilka) pokazKilka(detail);
    const previous = [...choices.keys()].find(c => c.dataset.focus === selected);
    const sold = selected.startsWith('slot:') || selected.startsWith('sell:');
    const first = previous ?? (!sold && stock.querySelector<HTMLElement>('[data-entry]'));
    if (kilka) { /* the picked cells are listed instead */ }
    else if (first) select(first);
    else detail.append(el('h3', '', sold ? tx('Wybierz przedmiot', 'Select an item') : category === 'ammo' ? tx('Zapas pełny', 'Ammo full') : data.emptyText || tx('Brak towaru', 'Out of stock')));
    box.querySelectorAll('.s26-scroll').forEach((e, i) => { if (!e.matches('.s26-info')) e.scrollTop = scroll[i] ?? 0; });
    if (focus) [...box.querySelectorAll<HTMLElement>('[data-focus]')].find(c => c.dataset.focus === focus)?.focus({ preventScroll: true });
  }
  root.addEventListener('keydown', e => {
    if (e.key === 'Escape' && (cancel() || root.querySelector('.s26-ghost'))) {
      gestures.interrupt(); e.preventDefault(); e.stopPropagation(); return;
    }
    if (e.key !== 'Tab') return;
    const active = box.inert ? overlay : box;
    const focusable = [...active.querySelectorAll<HTMLElement>('button:enabled,input,[tabindex="0"]')];
    const first = focusable[0], last = focusable.at(-1);
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
  });
  const handle: ShopHandle = {
    revision: 0, lastIndex: request.buttons.length - 1, cancel,
    update(d) {
      if (request.tabs?.active !== d.tabs?.active || request.shop?.id !== d.shop?.id) {
        category = 'all'; weapons = false; message = ''; selected = '';
      }
      kilka = null;
      request = d; handle.lastIndex = d.buttons.length - 1; handle.revision++;
      render();
    },
    message(text) { message = text; const p = box.querySelector('.s26-message'); if (p) p.textContent = text; },
    destroy() {
      gestures.destroy();
      window.removeEventListener('popstate', back); root.remove();
      if (historyEntry) { historyEntry = false; history.back(); }
      previouslyFocused?.focus({ preventScroll: true });
    },
  };
  render(); box.querySelector<HTMLButtonElement>('.s26-close')?.focus({ preventScroll: true });
  return handle;
}
