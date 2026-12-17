import './shop.css';
import { itemAssetUrl } from './itemIcon';
import { session } from '../quests';
import { gear, ownedAmmo } from '../inventory';
import { AMUNICJA, STRZALY } from '../content/zuzycie';
import type { DialogRequest } from '../scenes/GameScene';
import type { ShopCategory, ShopEntry } from './shopData';

const categories: [ShopCategory, string, string][] = [
  ['all', 'Wszystko', 'miecz_mosiezny'], ['weapons', 'Broń', 'zelazny'],
  ['armour', 'Ochrona', 'tarcza_okuta'], ['supplies', 'Wyposażenie', 'siekiera'],
  ['ammo', 'Amunicja', 'strzaly'], ['magic', 'Magia', 'ksiega'], ['services', 'Usługi', 'ogniwo'],
  ['food', 'Jedzenie', 'grupa_owoce'],
];
const number = (n: number) => n.toLocaleString('pl-PL');
function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') {
  const e = document.createElement(tag); e.className = cls; e.textContent = text; return e;
}
function image(url: string, cls = '') {
  const img = el('img', cls); img.src = url; img.alt = ''; img.draggable = false; return img;
}
function button(text: string, cls: string, fn: () => void) {
  const b = el('button', cls, text); b.type = 'button'; b.onclick = fn; return b;
}
/** A small geometric tent for goods whose commissioned art has not arrived yet. */
function fallback(entry: ShopEntry) {
  if (entry.icon) return el('span', 's26-food-icon', entry.icon);
  if (entry.id.startsWith('tent:')) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 32 32'); svg.setAttribute('aria-hidden', 'true');
    // Code-drawn placeholder, matching the existing brass/cloth colours.
    svg.innerHTML = '<path d="M3 27 16 5 29 27Z" fill="#bc8750" stroke="#251b16" stroke-width="2"/><path d="M16 5 16 27 24 27Z" fill="#67402b"/><path d="M9 27 16 15 21 27Z" fill="#30221c"/><path d="M1 28H31M16 3V6" stroke="#d7b66b" stroke-width="2"/>';
    return svg;
  }
  return image(itemAssetUrl(entry.category === 'magic' ? 'ksiega' : 'ogniwo'));
}

export interface ShopHandle {
  revision: number;
  lastIndex: number;
  update: (d: DialogRequest) => void;
  message: (text: string) => void;
  destroy: () => void;
}

export function showShop(initial: DialogRequest, choose: DialogRequest['onChoose']): ShopHandle {
  let request = initial;
  let selected = request.shop!.entries[0]?.id;
  let selectedCategory: string | undefined;
  let selectedPos = 0;
  let category: ShopCategory = 'all';
  const compact = window.matchMedia('(max-width: 700px), (max-height: 600px)');
  let message = '';
  let historyEntry = true;
  let lastAction = 0;
  const previouslyFocused = document.activeElement as HTMLElement | null;
  const root = el('div', 'm-screen s26-screen'); root.id = 'shop';
  const box = el('section', 's26-box'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-labelledby', 's26-title'); root.append(box); document.body.append(root);
  history.pushState({ ...history.state, expShop: true }, '');
  const back = () => { historyEntry = false; choose(handle.lastIndex); };
  window.addEventListener('popstate', back);

  const render = () => {
    const data = request.shop!;
    const focusKey = (document.activeElement as HTMLElement)?.dataset.focus;
    const scroll = box.querySelector('.s26-stock')?.scrollTop ?? 0;
    const categoryScroll = box.querySelector('.s26-categories')?.scrollLeft ?? 0;
    box.replaceChildren();
    const head = el('header', 's26-head');
    const title = el('h2', '', request.title.replace(/^[^\p{L}\p{N}]+/u, '')); title.id = 's26-title';
    const close = button('×', 's26-close', () => choose(handle.lastIndex)); close.setAttribute('aria-label', 'Zamknij sklep'); close.dataset.focus = 'close';
    head.append(title, close);
    const bar = el('div', 's26-bar');
    const tabs = el('div', 's26-tabs'); tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', 'Kupowanie i sprzedaż');
    const science = data.banner === 'naukowiec';
    const selling = request.tabs?.active === (science ? 2 : 1);
    if (science) tabs.setAttribute('aria-label', 'Naukowiec i sklep');
    const aktywna = request.tabs?.active ?? 0;
    (request.tabs?.labels.map(label => label.replace(/^[^\p{L}\p{N}]+/u, '').toUpperCase()) ?? [request.shop?.entries.some(e => e.id.startsWith('make:')) ? 'WYTWÓRZ' : 'KUPUJ', 'SPRZEDAJ']).forEach((name, i) => {
      const active = aktywna === i;
      const b = button(name, `s26-tab${active ? ' on' : ''}`, () => {
        if (aktywna !== i) choose(-1 - i); else render();
      });
      b.dataset.focus = `tab:${i}`; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(active));
      b.disabled = i === 1 && !request.tabs; if (b.disabled) b.title = 'To miejsce nie prowadzi skupu';
      tabs.append(b);
    });
    const money = el('div', 's26-money');
    const gold = el('span'); gold.append(image('hud/zloto_16.png'), el('span', 's26-digits', number(session.coins)));
    const diamonds = el('span'); diamonds.append(image(itemAssetUrl('diament')), el('span', 's26-digits', number(session.diamenty)));
    money.append(gold, diamonds); money.setAttribute('aria-label', `${session.coins} monet, ${session.diamenty} diamentów`);
    bar.append(tabs);
    if (compact.matches) head.append(money); else bar.append(money);
    const subtitle = el('p', 's26-subtitle', data.subtitle);
    const body = el('div', 's26-body');
    const left = el('div', 's26-left');
    if (science && aktywna === 0) {
      // Actions use the dialog's callbacks directly. They never enter stock or inventory.
      const photo = image('portrety/bohater_14.webp');
      photo.alt = 'Naukowiec w okularach';
      const speaker = el('div', 's26-speaker');
      speaker.append(photo, el('p', '', request.text));
      const actions = el('div', 's26-choices');
      request.buttons.slice(0,-1).forEach((label, i) => {
        const b = button(label.replace(/^[^\p{L}\p{N}]+/u,''), 's26-action', () => choose(i));
        b.dataset.focus = 'choice:'+i;
        actions.append(b);
      });
      const notice = el('p','s26-message',message);
      notice.setAttribute('role','status');
      actions.append(notice);
      const panel = el('div','s26-science');
      panel.append(speaker,actions);
      box.append(head,bar,panel);
      if (focusKey) box.querySelector<HTMLButtonElement>('.s26-tab.on')?.focus({preventScroll:true});
      return;
    }
    if (!science) {
      const banner = el('picture', 's26-banner');
      const mobile = el('source'); mobile.media = '(max-width: 700px)'; mobile.srcset = `sklepy/${data.banner}_telefon.png`;
      const bannerImg = image(`sklepy/${data.banner}_poziomy.png`); bannerImg.alt = data.banner === 'decathlon' ? 'Decathlon wypalony w drewnianym szyldzie' : 'Kupiec przy swoim towarze';
      banner.append(mobile, bannerImg); left.append(banner);
    }
    const assortment = el('section', 's26-assortment');
    assortment.append(el('h3', '', selling ? 'Skup' : 'Asortyment'));
    const row = el('div', 's26-stock-row');
    const filters = el('nav', 's26-categories'); filters.setAttribute('aria-label', 'Kategorie towarów');
    const ammunition = data.sellsAmmo ? ownedAmmo() : [];
    const available = categories.filter(([c]) => c === 'all' || data.entries.some(e => e.category === c)
      || (!selling && c === 'ammo' && ammunition.length > 0));
    if (!available.some(([c]) => c === category)) category = 'all';
    const entries = data.entries.filter(e => category === 'all' || e.category === category);
    // The bought thing left the offer: stay on the next thing of its kind at the same place, not on the first cell
    // (report #23: a second „KUP” bought arrows).
    if (!entries.some(e => e.id === selected)) {
      const sameKind = entries.filter(e => e.category === selectedCategory);
      selected = (sameKind[Math.min(selectedPos, sameKind.length - 1)] ?? entries[Math.min(selectedPos, entries.length - 1)] ?? entries[0])?.id;
    }
    { const cur = entries.find(e => e.id === selected); if (cur) { selectedCategory = cur.category; selectedPos = entries.filter(e => e.category === cur.category).indexOf(cur); } }
    available.forEach(([id, name, pic]) => {
      const b = button('', `s26-category${category === id ? ' on' : ''}`, () => { category = id; render(); });
      b.dataset.focus = `category:${id}`; b.setAttribute('aria-label', name); b.setAttribute('aria-pressed', String(category === id)); b.title = name;
      b.append(image(itemAssetUrl(pic)), el('span', '', name)); filters.append(b);
    });
    const card = el('div', 's26-stock-card');
    const categoryName = available.find(([id]) => id === category)![1];
    const cardTitle = el('h4', 's26-category-title', categoryName === 'Wszystko' ? 'Wszystkie towary' : categoryName);
    cardTitle.id = 's26-category-title'; card.setAttribute('aria-labelledby', cardTitle.id);
    card.append(cardTitle);
    if (!selling && ammunition.length) {
      const quivers = el('div', 's26-quivers'); quivers.setAttribute('aria-live', 'polite');
      quivers.setAttribute('aria-label', 'Twój zapas amunicji');
      ammunition.forEach(k => {
        const full = gear.ammo[k] >= STRZALY.kolczan;
        const supply = el('div', `s26-quiver${full ? ' full' : ''}`);
        supply.append(image(itemAssetUrl(k)), el('span', '', AMUNICJA[k].nazwa),
          el('strong', '', `${gear.ammo[k]} / ${STRZALY.kolczan}`));
        if (full) supply.append(el('span', 's26-quiver-full', 'PEŁNY'));
        quivers.append(supply);
      });
      card.append(quivers);
    }
    const stock = el('div', 's26-stock');
    entries.forEach(entry => {
      const b = button('', `s26-cell${entry.id === selected ? ' selected' : ''}`, () => {
        selected = entry.id; render();
      });
      b.dataset.entry = entry.id; b.dataset.focus = entry.id; b.setAttribute('aria-label', entry.name); b.setAttribute('aria-pressed', String(entry.id === selected)); b.title = entry.name;
      b.append(entry.picture ? image(entry.picture) : fallback(entry));
      if (entry.badge) b.append(el('span', 's26-badge', entry.badge));
      stock.append(b);
    });
    // Empty brass slots complete the grid without inventing additional merchandise.
    for (let i = entries.length; i < Math.max(12, Math.ceil(entries.length / 6) * 6); i++) {
      const empty = el('span', 's26-cell empty'); empty.setAttribute('aria-hidden', 'true'); stock.append(empty);
    }
    if (!entries.length) card.append(el('p', 's26-empty', data.emptyText ?? (selling ? 'Plecak jest pusty.'
      : category === 'ammo' ? 'Zapas amunicji jest pełny. Nie musisz dokupować więcej.' : 'Brak towarów w tej kategorii.')));
    card.append(stock); row.append(filters, card); assortment.append(row); left.append(assortment);
    const right = el('div', 's26-right');
    const detail = el('section', 's26-detail'); detail.setAttribute('aria-label', 'Szczegóły przedmiotu');
    const entry = entries.find(e => e.id === selected);
    if (entry) {
      const hero = el('div', 's26-hero-image'); const big = entry.pictureLarge && entry.pictureLarge !== entry.picture; hero.append(entry.picture ? image(big ? entry.pictureLarge! : entry.picture, big ? 'item-hd' : '') : fallback(entry));
      detail.append(hero, el('h3', '', entry.name));
      const stats = el('dl', 's26-stats');
      for (const [label, value] of entry.stats ?? []) stats.append(el('dt', '', label), el('dd', '', value));
      detail.append(stats);
      if (entry.description) detail.append(el('p', 's26-description', entry.description));
      const pay = (entry.price === undefined ? '' : `${number(entry.price)} ${entry.diamonds ? entry.price === 1 ? 'DIAMENT' : 'DIAMENTÓW' : 'MONET'}`)
        + (entry.costNote ? ` + ${entry.costNote}` : '');
      let quantity = 1;
      const action = button('', 's26-action', () => {
        if (performance.now() - lastAction < 350) return;
        lastAction = performance.now(); choose(entry.index, quantity);
      }); action.dataset.focus = 'action'; action.dataset.action = entry.id;
      action.append(el('strong', '', entry.action ?? (selling ? 'SPRZEDAJ' : 'KUP')), el('span', '', pay));
      action.disabled = !!entry.disabledReason;
      if (entry.disabledReason) detail.append(el('p', 's26-description', entry.disabledReason));
      if (entry.maxQuantity !== undefined) {
        const max = entry.maxQuantity;
        const row = el('div', 's26-quantity');
        const field = el('input');
        field.type = 'number';
        field.inputMode = 'numeric';
        field.min = '1';
        field.max = String(max);
        field.value = '1';
        field.setAttribute('aria-label', 'Liczba sztuk do sprzedaży');
        const minus = button('−', '', () => set(quantity - 1));
        const plus = button('+', '', () => set(quantity + 1));
        minus.setAttribute('aria-label', 'Odejmij sztukę');
        plus.setAttribute('aria-label', 'Dodaj sztukę');
        const total = action.querySelector('span')!;
        const update = () => {
          quantity = field.valueAsNumber;
          const valid = Number.isSafeInteger(quantity) && quantity >= 1 && quantity <= max;
          action.disabled = !valid || !!entry.disabledReason;
          minus.disabled = !valid || quantity <= 1;
          plus.disabled = !valid || quantity >= max;
          total.textContent = valid ? `${number(quantity * entry.price!)} MONET` : `1–${max} szt.`;
        };
        const set = (n: number) => { field.value = String(n); update(); };
        field.oninput = update;
        field.onfocus = () => field.select();
        row.append(minus, field, el('span', '', '/ ' + max), plus);
        detail.append(row);
        update();
      }
      detail.append(action);
    } else if (!selling && category === 'ammo' && ammunition.length) {
      const hero = el('div', 's26-hero-image'); hero.append(image(itemAssetUrl(ammunition[0])));
      detail.append(hero, el('h3', '', 'Zapas pełny'), el('p', 's26-description',
        `Masz po ${STRZALY.kolczan} sztuk posiadanej amunicji. Kolejne zakupy będą dostępne po jej zużyciu.`));
    } else {
      detail.append(el('h3', '', selling ? 'Pusty plecak' : 'Brak towaru'), el('p', '', data.emptyText ?? (selling ? 'W zakładce Sprzedaj pojawią się zbiory i sprzęt z twojego plecaka.' : 'Masz już najlepsze rzeczy dostępne w tym sklepie.')));
    }
    const notice = el('p', 's26-message', message); notice.setAttribute('role', 'status');
    const exit = button('WYJDŹ', 's26-exit', () => choose(handle.lastIndex)); exit.dataset.focus = 'exit';
    // Keep the action outside the scrollable description, including on short landscape screens.
    const info = el('div', 's26-info');
    [...detail.children].filter(e => !e.matches('.s26-action, .s26-quantity')).forEach(e => info.append(e));
    detail.prepend(info);
    right.append(detail, notice, exit); body.append(left, right);
    box.append(head, bar, subtitle, body);
    stock.scrollTop = scroll;
    filters.scrollLeft = categoryScroll;
    // Reveal the chosen folder without scrolling the entire shop on a phone.
    const activeCategory = filters.querySelector<HTMLElement>('.on');
    if (activeCategory) {
      if (activeCategory.offsetLeft < filters.scrollLeft) filters.scrollLeft = activeCategory.offsetLeft;
      else if (activeCategory.offsetLeft + activeCategory.offsetWidth > filters.scrollLeft + filters.clientWidth)
        filters.scrollLeft = activeCategory.offsetLeft + activeCategory.offsetWidth - filters.clientWidth;
    }
    const focused = [...box.querySelectorAll<HTMLElement>('[data-focus]')].find(e => e.dataset.focus === focusKey);
    focused?.focus({ preventScroll: true });
  };
  const resize = () => render();
  compact.addEventListener('change', resize);
  // Keep keyboard focus in this window; normal arrow/Tab/Enter button navigation stays native.
  const key = (e: KeyboardEvent) => {
    if (e.key !== 'Tab') return;
    const focusable = [...box.querySelectorAll<HTMLElement>('button:not(:disabled), input, summary')].filter(e => e.getClientRects().length);
    const first = focusable[0], last = focusable.at(-1);
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
  };
  root.addEventListener('keydown', key);
  const handle: ShopHandle = {
    revision: 0, lastIndex: request.buttons.length - 1,
    update(d) {
      const oldTab = request.tabs?.active; request = d; handle.lastIndex = d.buttons.length - 1; handle.revision++;
      if (oldTab !== d.tabs?.active) { category = 'all'; selected = d.shop!.entries[0]?.id; message = ''; }
      render();
    },
    message(text) { message = text; const p = box.querySelector('.s26-message'); if (p) p.textContent = text; },
    destroy() {
      compact.removeEventListener('change', resize);
      window.removeEventListener('popstate', back); root.remove();
      if (historyEntry) { historyEntry = false; history.back(); }
      previouslyFocused?.focus({ preventScroll: true });
    },
  };
  render(); box.querySelector<HTMLButtonElement>('.s26-close')?.focus({ preventScroll: true });
  return handle;
}
