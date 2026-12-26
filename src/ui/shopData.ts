import { nazwaBezJakosci } from '../content/przedmioty';
import { gwiazdkiPrzedmiotu } from '../content/rzadkosc';
import { tx } from '../i18n';
import { premiaWsparcia } from './efektyBroni';
import { cardName, nazwaWsparcia, pancerzRows, requirementRows, weaponRows, type StatRow } from './weaponStats';
import type { Przedmiot } from '../content/przedmioty';
import { itemPictureUrl, itemLargeUrl, goodsPicture, rzeczUrl } from './itemIcon';
import { OWOCE, type Owoc } from '../content/sklepy';
import { condition, gear, goodsByKind, item, type Slot } from '../inventory';
import { bagSaleOffer, type SaleSource } from '../shopSales';
import { esencja } from '../content/esencje';

export type ShopCategory = 'all' | 'weapons' | 'armour' | 'supplies' | 'ammo' | 'magic' | 'services' | 'food';
/** Presentation only: the existing shop callbacks still perform every transaction. */
export interface ShopEntry {
  id: string;
  index: number;
  name: string;
  category: ShopCategory;
  picture?: string | null;
  /** Bigger picture for the preview (order 45), when there is one. */
  pictureLarge?: string | null;
  icon?: string;
  costNote?: string;
  ingredients?: string;
  description: string;
  stats?: StatRow[];
  price?: number;
  sale?: SaleSource;
  itemId?: string;
  /** Extra availability rules tied to the place that built this offer. */
  available?: (quote: ShopEntry) => boolean;
  /** When set, price is per piece. */
  maxQuantity?: number;
  diamonds?: boolean;
  action?: string;
  /** Shown in the selling list, with an explanation instead of a sale. */
  disabledReason?: string;
  badge?: string;
  /** Rebuild stock after the existing callback, unless it already opens another dialog. */
  refresh?: boolean;
}
export interface ShopPresentation {
  badge?: import('../map/szyldy').Badge;
  id: string;
  science: boolean;
  portrait: string;
  subtitle: string;
  sellsAmmo?: boolean;
  emptyText?: string;
  entries: ShopEntry[];
  sales?: ShopEntry[];
  moveBag?: (from: number, to: number) => void;
  /** Several kinds of goods in one sale. */
  sellMany?: (list: { entry: ShopEntry; n: number }[]) => void;
  /** Goods wanted by quests in progress: a sale that leaves fewer gets a warning. */
  needed?: Partial<Record<Owoc, number>>;
}

export function shopItem(p: Przedmiot, index: number, price: number, mode: 'buy' | 'owned' = 'buy'): ShopEntry {
  const stats: StatRow[] = [];
  if (!p.pojazd && p.miejsce === 'bron') {
    stats.push(...weaponRows(p, mode));
  } else if (!p.pojazd && (p.miejsce === 'dystans' || ['helm', 'zbroja', 'buty'].includes(p.miejsce))) {
    stats.push([nazwaWsparcia(p), p.rodzaj ? `+${premiaWsparcia(p)}` : String(p.moc)], ...pancerzRows(p));
  }
  // Right under the main number, as on weapons.
  if (!p.pojazd && p.miejsce !== 'bron') stats.splice(1, 0, ...requirementRows(p));
  if (p.wytrzymalosc) {
    const left = mode === 'owned' ? condition(p.id)?.left : undefined;
    stats.push([tx('Wytrzymałość', 'Durability'), `${left ?? p.wytrzymalosc}/${p.wytrzymalosc}`]);
  }
  const stars = gwiazdkiPrzedmiotu(p.id);
  const category: ShopCategory = p.pojazd || p.narzedzie || p.uzycie ? 'supplies' : p.rodzaj === 'magia' ? 'magic'
    : p.miejsce === 'bron' ? 'weapons' : 'armour';
  return {
    id: `buy:${p.id}`, itemId: p.id, index, name: shopName(p) + (stars ? ` ${'★'.repeat(stars)}` : ''), category, picture: itemPictureUrl(p.id), pictureLarge: itemLargeUrl(p.id),
    description: tx(p.opis ?? '', descriptionsEN[p.baza ?? p.id] ?? p.opis ?? ''),
    stats,
    price: p.cenaDiamenty ?? price, diamonds: !!p.cenaDiamenty, action: tx('Kup', 'Buy'), refresh: true,
  };
}

export function shopGoods(kind: Owoc, index: number, count: number): ShopEntry {
  const good = OWOCE[kind];
  return { id: `sell:${kind}`, index, name: goodsName(kind), category: good.jadalne ? 'food' : 'supplies',
    picture: goodsPicture(kind) ?? (kind === 'mikstura' ? rzeczUrl('mikstura') : null), icon: '◆', sale: { kind, count },
    description: '', badge: String(count),
    price: good.cena, maxQuantity: count, action: tx('Sprzedaj', 'Sell') };
}

export function shopBagItem(slot: Exclude<Slot, { goods: unknown }>, index: number, bagIndex: number): ShopEntry {
  const offer = bagSaleOffer(slot);
  const p = 'item' in slot ? item(slot.item) : undefined;
  const entry: ShopEntry = p ? shopItem(p, index, offer.price, 'owned') : {
    id: '', index, name: 'esencja' in slot ? essenceName(slot.esencja) : tx('Nieznany przedmiot', 'Unknown item'),
    category: 'magic', picture: 'esencja' in slot ? rzeczUrl(`esencja_${slot.esencja}`) : undefined,
    description: tx('Flakonik esencji z twojego plecaka.', 'A flask of essence from your backpack.'),
  };
  return { ...entry, id: `sell:bag:${bagIndex}`, index, diamonds: false, refresh: false,
    ...(p?.leczenie ? { category: 'food' } : p && (p.miejsce.startsWith('talizman') || p.miejsce === 'amulet') ? { category: 'supplies' } : {}),
    sale: { slot, position: bagIndex, itemId: p?.id },
    price: offer.reason ? undefined : offer.price, action: offer.reason ? tx('Nie na sprzedaż', 'Not for sale') : tx('Sprzedaj', 'Sell'), disabledReason: offer.reason,
  };
}

// The old catalogue has Polish-only names. Keep custom and already localised items intact.
const essenceEN: Record<string, string> = {
  dab: 'Oak essence', mroz: 'Frost essence', ogien: 'Fire essence', piorun: 'Storm essence', swiatlo: 'Light essence',
};
function essenceName(id: string) {
  const name = esencja(id)?.nazwa ?? id;
  return tx(name, essenceEN[id] ?? name);
}
const descriptionsEN: Record<string, string> = {
  rower: 'Ride 25% faster. Keep it in your backpack and use the map icon to mount or dismount.',
  hulajnoga_parowa: 'Ride 40% faster. Keep it in your backpack and use the map icon to mount or dismount.',
  kilof: 'Mine ore even with the pickaxe in your backpack.',
  siekiera: 'Keep it in your backpack to gather logs instead of brushwood. You can also fight with it.',
  miecz_mosiezny: 'Golden brass with rivets and a cog on the guard.',
  szabla_hartowana: 'A Polish sabre with an iridescent tempered blade.',
  karabela_damascenska: 'A Damascus steel sabre. Its grip is always warm to the touch.',
  szklany_miecz: 'Powerful but brittle. Breaks after 15 hits on any difficulty.',
  kostur_krysztalowy: 'Wooden claws hold a violet crystal.',
  kula: 'Hold it in your off hand to strengthen wand spells.',
  ksiega: 'Hold it in your off hand for much stronger wand spells.',
  ksiega_grimuar: 'Brass fittings and a star set with amethyst. Greatly strengthens wand spells in your off hand.',
  kolczan_lowcy: 'Patched green canvas and leather. Equip in your off hand for stronger bow shots.',
  kolczan_zloty: 'An ornate brass tube. Equip in your off hand for much stronger bow shots.',
  tarcza_drewniana: 'A round plank shield. Equip in your off hand for +1 defence.',
  tarcza_okuta: 'Iron rim and brass boss. Equip in your off hand for +3 defence.',
  helm_rogaty: 'A golden helmet with a nose guard and two white horns.',
  korona: 'A royal reward. Also available with a secret password.',
  kamien_teleportacji: 'A stone for testers. Give it coordinates and it takes you to the nearest place where you can stand. It never runs out.',
  paczek: 'A doughnut from the bakery. Someone with a sweet tooth would love it.',
  hamburger: 'Made entirely from vegetables. Healing uses potions and edible crops first.',
  podkowa_szczescia: 'Wear it to earn 10% more coins from monsters and gangs.',
  swietlisty: 'See 50% farther and burn undead foes with light.',
  gromowladny: 'At level 8 and Strength 6, strikes nearby foes with lightning. With Focus 3, lightning may jump between enemies.',
  karabin_trybunal: 'A steam-powered sniper rifle. Pass judgement from afar.',
  gwizdek_maszynisty: 'A brass steam whistle. Wear it to walk 4% faster.',
  kluczyk_nakrecacz: 'A winding key for clockwork. Wear it to walk 4% faster.',
  kieszonkowy_chronometr: 'Ticks like a heartbeat. Wear it to walk 4% faster.',
  cukierniczy_cylinder: 'Smells of icing. Gives one extra heart.',
  zegarek_czeladnika: 'A steady ticking helps your aim. +10% accuracy.',
  filtr_aetherowy: 'A gift from the hermit. Deflects wild aether. +1 defence.',
  klasztorny_pochlaniacz: 'Worn by the Dominicans during the Great Gear War.',
  plaszcz_cechmistrza: 'For the Guardian of the Heart of the City.',
  zlota_pilka: 'A keepsake from Elzet 10. Wear it for +10% accuracy.',
  buty_biegacza: 'Magic shoes from Elzet 10. Walk 10% faster.',
};
const equipmentEN: Record<string, string> = {
  kapelusz_szkolny: 'Practice hat', gwizdek_maszynisty: 'Engine driver’s whistle', kluczyk_nakrecacz: 'Winding key',
  kieszonkowy_chronometr: 'Pocket chronometer', cukierniczy_cylinder: 'Confectioner’s top hat', zegarek_czeladnika: 'Journeyman’s watch',
  filtr_aetherowy: 'Aether filter', klasztorny_pochlaniacz: 'Monastery absorber', plaszcz_cechmistrza: 'Guildmaster’s cloak',
  zlota_pilka: 'Golden ball pendant', buty_biegacza: 'Runner’s shoes',
  rower: 'Steam bicycle', hulajnoga_parowa: 'Steam scooter', kolczan_lowcy: 'Hunter’s quiver', kolczan_zloty: 'Golden quiver',
  tarcza_drewniana: 'Wooden shield', tarcza_okuta: 'Reinforced shield', skorzana_zbroja: 'Leather armour',
  kolczuga: 'Chain mail', skorzany_helm: 'Leather helmet', zelazny_helm: 'Iron helmet', helm_rogaty: 'Golden horned helmet',
  kapelusz: 'Robin Hood’s hat', czapka_maga: 'Mage’s hat', korona: 'Crown', skorzane_buty: 'Leather boots',
  zelazne_buty: 'Iron boots', kula: 'Glass orb', ksiega: 'Spellbook', ksiega_grimuar: 'Purple grimoire',
  peleryna_tropiciela: 'Tracker’s cape', zbroja_mistrza: 'Master knight’s armour',
  kamien_teleportacji: 'Teleport stone', paczek: 'Doughnut', hamburger: 'Veggie burger', podkowa_szczescia: 'Lucky horseshoe',
};
export function shopName(p: Przedmiot) {
  const name = equipmentEN[p.baza ?? p.id];
  if (!name) return cardName(p);
  return tx(nazwaBezJakosci(p.nazwa), name);
}

const goodsEN: Record<Owoc, string> = {
  jablko: 'Apple', sliwka: 'Plum', winogrono: 'Grape', marchewka: 'Carrot', brokul: 'Broccoli',
  salata: 'Lettuce', ziemniak: 'Potato', kapusta: 'Cabbage', burak: 'Beetroot', dynia: 'Pumpkin',
  grzyb: 'Mushroom', drewno: 'Wood', chrust: 'Brushwood', mikstura: 'Healing potion', kamien: 'Stone',
  ruda_zelaza: 'Iron ore', miedz: 'Copper ore', wegiel: 'Coal', luska: 'Dragon scale', kiel: 'Fang',
  szczurzy_zab: 'Rat tooth', pazur_kopacza: 'Hard claw', zloty_pazur: 'Golden claw',
  nic_pajecza: 'Spider thread', wloczka: 'Yarn', ogon_krola: 'Tangled tails', jedwab_tkaczki: 'Weaver’s silk', motek: 'Golden yarn',
  sadza: 'Soot', rdzawy_pancerzyk: 'Rusty shell', zebatki: 'Cogs', sprezyna: 'Ram spring', blona_skrzydla: 'Wing membrane',
  koci_was: 'Cat whisker', mosiezny_zawor: 'Brass valve', zab_skrzyniaka: 'Chest monster tooth', zywica: 'Resin',
  twarda_kora: 'Hard bark', serce_debu: 'Oak heart', skora_niedzwiedzia: 'Bear hide', pazur_niedzwiedzia: 'Bear claw',
  kiel_niedzwiedzia: 'Bear fang', skora_bagniaka: 'Bog creature hide', perla_bagna: 'Bog pearl', kiel_dzika: 'Boar tusk',
  karapaks: 'Carapace', szczypce: 'Pincers', kolec: 'Spine', rdzen_kamiennika: 'Stone core', rog_kozicy: 'Chamois horn',
  pazur_szpona: 'Talon', pioro_sepa: 'Vulture feather', futro_sniezne: 'Snow fur', skora_weza: 'Snakeskin',
  luska_trzcinowa: 'Reed scale', skorupa_kraba: 'Crab shell', szronowy_krysztal: 'Frost crystal', zarzacy_wegielek: 'Ember',
  zarowy_tryb: 'Glowing gear', lont: 'Fuse', luska_naboju: 'Cartridge case', parowa_ostroga: 'Steam spur',
  luska_kajmana: 'Caiman scale', zab_kajmana: 'Caiman tooth', zloty_kiel_kajmana: 'Golden caiman fang',
  galazka_borowego: 'Forest spirit’s twig', plotno_baby_wodnej: 'Water hag’s cloth', sierp_poludnicy: 'Noonwraith’s sickle', oko_licha: 'Licho eye',
};

export const goodsName = (kind: Owoc) => tx(OWOCE[kind].nazwa, goodsEN[kind]);

export type BuyingPolicy = 'all' | 'workshop' | 'none';

/** Goods are quoted once per kind, even when carried in several mixed stacks. */
export function backpackOffers(start: number, policy: BuyingPolicy) {
  const stock = goodsByKind();
  const sales: ShopEntry[] = [];
  const refuse = tx('Ten punkt nie skupuje tego towaru.', 'This shop does not buy this item.');
  for (const kind of Object.keys(stock) as Owoc[]) {
    const n = stock[kind];
    if (!n || !OWOCE[kind]) continue;
    const entry = shopGoods(kind, start + sales.length, n);
    if (!entry.price || policy === 'none' || (policy === 'workshop' && !['ruda_zelaza', 'miedz', 'wegiel', 'drewno'].includes(kind))) {
      entry.disabledReason = refuse;
      entry.price = undefined;
    }
    sales.push(entry);
  }
  gear.bag.forEach((slot, i) => {
    if (!slot || 'goods' in slot) return;
    const entry = shopBagItem(slot, start + sales.length, i);
    if (policy !== 'all') {
      entry.disabledReason = refuse;
      entry.price = undefined;
    }
    sales.push(entry);
  });
  return sales;
}
