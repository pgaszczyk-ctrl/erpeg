import { tx } from '../i18n';
import { ALCHEMIK, GRUPY, type Grupa } from '../content/sklepy';
import { PLECAK } from '../content/przedmioty';
import type { Esencja } from '../content/esencje';
import { goodsPicture, rzeczUrl } from './itemIcon';
import { groupNamesEn } from './resourceNames';
import { przewijanieDotykiem } from './przewijanie';
import './alchemist.css';

export interface AlchemyRecipe {
  id: string;
  essence?: Esencja;
  owned: number;
  fits: boolean;
  ingredients: { group: Grupa | 'food'; have: number; need: number }[];
}
export interface AlchemyState {
  recipes: AlchemyRecipe[];
  foodCost: number;
  price: number;
  coins: number;
  used: number;
  revision: string;
}
export interface Alchemist {
  place: string;
  read(): AlchemyState;
  confirm(id: string, revision: string): Promise<'ok' | 'changed' | 'error'>;
}

const english: Record<string, [string, string]> = {
  dab: ['Oak essence', 'Hits can briefly stun a monster.'],
  mroz: ['Frost essence', 'Frost slows foes and strong hits freeze them. Imps, water creatures and the fire dragon are vulnerable. Undead and wolves resist frost.'],
  ogien: ['Fire essence', 'Fire spreads to nearby foes. Dryads, zombies and the forest dragon burn easily. Imps and water creatures resist fire.'],
  piorun: ['Storm essence', 'Lightning slows foes and strong hits stun them. Water creatures and brass automatons are vulnerable. The mountain dragon resists lightning.'],
  swiatlo: ['Light essence', 'Light deals double damage to skeletons, ghosts and the shadow dragon.'],
};
function name(e?: Esencja) {
  return e ? tx(e.nazwa, english[e.id]?.[0] ?? e.nazwa) : tx('Mikstura leczenia', 'Healing potion');
}
function effect(e?: Esencja) {
  if (!e) return tx(`Pełne zdrowie, zdjęcie klątwy i +${ALCHEMIK.premiaSerc} ♥.`,
    `Restores full health, lifts curses and grants +${ALCHEMIK.premiaSerc} ♥.`);
  if (e.efekt === 'oglusz') {
    const chance = Math.round(e.szansa * 100), seconds = e.ms / 1000;
    return tx(`Każdy cios ma ${chance}% szans na ogłuszenie przeciwnika na ${String(seconds).replace('.', ',')} s.`,
      `Each hit has a ${chance}% chance to stun the enemy for ${seconds} s.`);
  }
  return tx(e.opis, english[e.id]?.[1] ?? e.opis);
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') {
  const node = document.createElement(tag);
  node.className = cls;
  node.textContent = text;
  return node;
}
function picture(url: string) {
  const img = el('img');
  img.alt = '';
  img.src = url;
  return img;
}
function flask(e?: Esencja) {
  const icon = el('span', 'flask');
  // The Trunk has dedicated art for oak and frost. Other elements use
  // a tinted flask with their own symbol so colour isn't the only cue.
  const art = e ? rzeczUrl(`esencja_${e.id}`) : rzeczUrl('mikstura');
  const img = picture(art ?? rzeczUrl('esencja_mroz')!);
  if (!art && e) {
    img.style.filter = `hue-rotate(${({ogien: 165, piorun: 75, swiatlo: 212} as Record<string, number>)[e.id] ?? 0}deg)`;
    icon.append(el('b', '', e.ikona));
  }
  icon.prepend(img);
  return icon;
}

export function showAlchemist(model: Alchemist, leave: () => void) {
  const root = el('div', 'm-screen');
  root.id = 'alchemist';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', tx('Stół alchemika', 'Alchemy table'));
  const box = el('section', 'table');
  root.append(box);
  const head = el('header'), close = el('button', 'close', '×');
  const balance = el('b'), capacity = el('span', 'capacity');
  close.setAttribute('aria-label', tx('Zamknij', 'Close'));
  head.append(el('h2', '', tx('⚗️ Alchemik', '⚗️ Alchemist')), el('span', 'place', model.place),
    capacity, picture('hud/zloto_16.png'), balance, close);
  const shelf = el('div', 'shelf'), book = el('div', 'book'), detail = el('div', 'detail');
  const brew = el('button', 'brew', tx('Uwarz', 'Brew'));
  const stove = el('div', 'stove'), pot = el('div', 'pot');
  pot.append(picture('swiat/kociol_publiczny.png'), el('i'), el('i'), el('i'));
  stove.append(pot, brew);
  book.append(detail, stove);
  const offer = el('aside'), price = el('strong'), stock = el('span'), shortage = el('b', 'short');
  const buy = el('button', 'buy', tx('Kup', 'Buy'));
  const cost = el('div', 'cost');
  cost.append(picture('hud/zloto_16.png'), price);
  offer.append(el('h3', '', tx('Gotowa mikstura', 'Ready-made potion')), flask(), stock, cost, shortage, buy);
  const status = el('div', 'status');
  status.setAttribute('role', 'status');
  box.append(head, shelf, book, offer, status);
  document.body.append(root);
  const cleanup = [shelf, detail].map(przewijanieDotykiem);
  let state = model.read(), selected = state.recipes[0];
  let pending = false, closing = false, readyAt = 0;
  const tiles = state.recipes.map(r => {
    const tile = el('button', 'tile');
    tile.dataset.recipe = r.id;
    tile.setAttribute('aria-label', name(r.essence));
    tile.append(flask(r.essence), el('span', '', r.essence ? name(r.essence) : tx('Mikstura', 'Potion')));
    tile.onclick = () => {
      if (pending) return;
      selected = state.recipes.find(v => v.id === r.id)!;
      render();
    };
    shelf.append(tile);
    return tile;
  });

  function render(message = '') {
    const { essence, fits, ingredients } = selected;
    const potion = state.recipes[0];
    capacity.textContent = tx('Plecak ', 'Bag ') + state.used + '/' + PLECAK.miejsc;
    balance.textContent = String(state.coins);
    tiles.forEach(t => t.setAttribute('aria-pressed', String(t.dataset.recipe === selected.id)));
    const title = el('div', 'title');
    title.append(el('h3', '', name(essence)), el('b', '', (essence?.minut ?? ALCHEMIK.premiaMinut) + ' min'));
    detail.replaceChildren(title, el('p', '', effect(essence)));
    const labels = el('div', 'row labels');
    labels.append(el('span', '', tx('Składniki', 'Ingredients')), el('span', '', tx('Masz / potrzeba', 'Have / need')));
    detail.append(labels);
    for (const { group, have, need } of ingredients) {
      const row = el('div', 'row');
      const label = el('span', 'ingredient');
      const food = group === 'food';
      for (const kind of food ? ['jablko', 'marchewka', 'grzyb'] as const : [group]) {
        const url = goodsPicture(kind);
        if (url) label.append(picture(url));
      }
      label.append(food ? tx('Jadalne', 'Edibles') : tx(GRUPY[group].nazwa, groupNamesEn[group]));
      row.append(label, el('b', 'amount', `${have} / ${need}`), have >= need
        ? el('b', 'enough', tx('✓ Jest', '✓ Enough'))
        : el('b', 'short', tx('Brak ', 'Need ') + (need - have)));
      detail.append(row);
    }
    const full = tx('Brak miejsca w plecaku', 'No room in bag');
    const hint = essence ? tx('Przeciągnij flakon na broń w Kufrze.', 'Drag the flask onto a weapon in the Trunk.')
      : tx('Owoce, warzywa i grzyby, od najtańszych.', 'Fruit, vegetables and mushrooms, cheapest first.');
    detail.append(el('p', 'hint', hint));
    detail.scrollTop = 0;
    brew.disabled = !fits || ingredients.some(i => i.have < i.need);
    buy.disabled = !potion.fits || state.coins < state.price;
    price.textContent = String(state.price);
    stock.textContent = tx('W plecaku ', 'In bag ') + potion.owned;
    shortage.textContent = !potion.fits ? full : state.coins < state.price ? tx('Brak ', 'Need ') + (state.price - state.coins) : '';
    status.textContent = message || (!fits ? full : essence ? tx('Flakony w plecaku ', 'Flasks in bag ') + selected.owned : '');
    if (!fits && message) status.textContent += ' · ' + full;
  }

  async function confirm(buying: boolean, event: MouseEvent) {
    if (pending || !root.isConnected || event.detail > 1 || performance.now() < readyAt) return;
    pending = true;
    readyAt = performance.now() + 450;
    brew.disabled = buy.disabled = true;
    status.textContent = tx('Zapisywanie…', 'Saving…');
    const result = await model.confirm(buying ? 'buy' : selected.id, state.revision);
    pending = false;
    if (!root.isConnected) return;
    if (closing && result === 'ok') return leave();
    closing = false;
    state = model.read();
    selected = state.recipes.find(r => r.id === selected.id) ?? state.recipes[0];
    if (result !== 'ok') {
      render(result === 'changed' ? tx('Zapasy się zmieniły. Sprawdź przepis.', 'Supplies changed. Check the recipe.')
        : tx('Nie udało się zapisać. Przywrócono zapasy.', 'Save failed. Supplies restored.'));
      return;
    }
    const product = buying ? state.recipes[0] : selected;
    const verb = buying ? tx('Kupiono', 'Purchased') : tx('Uwarzono', 'Brewed');
    render('✓ ' + verb + ' · ' + name(product.essence) + tx(' +1  ·  W plecaku ', ' +1  ·  In bag ') + product.owned);
    if (!buying) {
      pot.classList.remove('bubble');
      void pot.offsetWidth;
      pot.classList.add('bubble');
    }
  }
  // A second finger can change the recipe between pointerdown and click.
  let pressed: AlchemyRecipe | undefined;
  brew.onpointerdown = () => { pressed = selected; };
  brew.onclick = event => {
    if (event.detail && pressed && pressed !== selected) return;
    void confirm(false, event);
  };
  buy.onclick = event => void confirm(true, event);
  close.onclick = () => {
    if (pending) { closing = true; status.textContent = tx('Zamykanie po zapisie…', 'Closing after save…'); }
    else leave();
  };
  root.onkeydown = e => { if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault(); };
  render();
  tiles[0].focus({ preventScroll: true });
  return { destroy() { cleanup.forEach(f => f()); root.remove(); } };
}
