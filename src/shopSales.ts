import { condition, gear, fruitCount, moveThing, item, takeFruit, zablokowany, type Slot } from './inventory';
import { tx } from './i18n';
import { OWOCE, SKUP_SPRZETU, type Owoc } from './content/sklepy';

/** Only ordinary priced items can be resold; rewards and premium goods retain their existing rules. */
export function bagSaleOffer(slot: Slot): { price: number; reason?: string } {
  if ('goods' in slot) return { price: 0, reason: tx('Wybierz rodzaj i liczbę sztuk.', 'Choose a kind and quantity.') };
  if (!('item' in slot)) return { price: 0, reason: tx('Kupiec nie skupuje esencji. Zachowaj ją do nasycenia broni.', 'Keep this essence to imbue a weapon. The merchant does not buy it.') };
  const p = item(slot.item);
  if (!p) return { price: 0, reason: tx('Kupiec nie zna tego przedmiotu.', 'The merchant does not recognise this item.') };
  if (zablokowany(p.id)) return { price: 0, reason: tx('Sprzęt pożyczony ze straży — do końca szkolenia nie da się go sprzedać.', 'Kit lent by the guard — it cannot be sold until the training ends.') };
  if (p.fabularny) return { price: 0, reason: tx('Przedmiot fabularny — kupiec go nie skupuje.', 'Quest items cannot be sold.') };
  if (p.cenaDiamenty) return { price: 0, reason: tx('Kupiec nie skupuje przedmiotów kupowanych za diamenty.', 'Items bought with diamonds cannot be sold.') };
  if (p.cena <= 0) return { price: 0, reason: tx('Nagroda lub przedmiot bez ceny odkupu — kupiec go nie skupuje.', 'Rewards and items without a resale price cannot be sold.') };
  const wear = condition(p.id);
  return { price: Math.max(1, Math.floor(p.cena * SKUP_SPRZETU.czescCeny * (wear ? wear.left / wear.max : 1))) };
}

/** Sell this exact backpack object once. A stale selection must never remove a shifted or equipped item. */
export function sellBagItem(slot: Slot): number {
  if (!('item' in slot)) return 0;
  const at = gear.bag.indexOf(slot), { price } = bagSaleOffer(slot);
  if (at < 0 || price <= 0) return 0;
  gear.bag[at] = null;
  return price;
}

/** One kind per sale, even when a stack holds several kinds or the stock spans stacks. */
export function sellGoodsKind(kind: Owoc, quantity: number): number {
  const price = OWOCE[kind]?.cena;
  if (!Number.isSafeInteger(quantity) || quantity < 1 || !(price > 0)) return 0;
  return takeFruit(kind, quantity) ? quantity * price : 0;
}

export type SaleSource =
  | { kind: Owoc; count: number }
  | { slot: Slot; position: number; itemId?: string };

/** Recheck the quoted kind or the exact instance in its original cell before removing anything. */
export function sellQuoted(source: SaleSource, unit: number, quantity: number) {
  if (!Number.isSafeInteger(unit * quantity) || unit <= 0) return 0;
  if ('kind' in source) {
    if (OWOCE[source.kind]?.cena !== unit || fruitCount(source.kind) !== source.count) return 0;
    return sellGoodsKind(source.kind, quantity);
  }
  const { slot, position, itemId } = source;
  if (quantity !== 1 || gear.bag[position] !== slot || !('item' in slot) || slot.item !== itemId
    || bagSaleOffer(slot).price !== unit) return 0;
  return sellBagItem(slot);
}

/** Several kinds at once: every quote is checked before anything leaves. */
export function sellSeveral(list: { source: SaleSource; unit: number; n: number }[]) {
  const ok = list.length > 0 && new Set(list.map(({ source }) => 'kind' in source && source.kind)).size === list.length
    && list.every(({ source, unit, n }) => 'kind' in source && unit > 0 && OWOCE[source.kind]?.cena === unit
      && fruitCount(source.kind) === source.count && Number.isSafeInteger(n) && n > 0 && n <= source.count);
  return ok ? list.reduce((sum, { source, unit, n }) => sum + sellQuoted(source, unit, n), 0) : 0;
}

/** At the counter even a flask on a sword or two matching stacks must only swap. */
export function moveInShop(from: number, to: number, snapshot: (Slot | null)[]) {
  const a = snapshot[from], b = snapshot[to];
  if (!a || from === to || b === undefined || gear.bag[from] !== a || gear.bag[to] !== b) return false;
  if (b && ('esencja' in a || ('goods' in a && 'goods' in b && a.goods === b.goods))) {
    [gear.bag[from], gear.bag[to]] = [b, a];
  } else {
    moveThing({ zone: 'bag', i: from }, { zone: 'bag', i: to });
  }
  return gear.bag[to] === a;
}
