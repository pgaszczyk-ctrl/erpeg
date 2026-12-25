import { SPRZET_SZEFA } from '../content/sprzetZLupu';
import { obrazKatalogu } from '../content/katalog';
import { PRZEDMIOTY } from '../content/przedmioty';
import { condition } from '../inventory';
import type { Owoc, Grupa } from '../content/sklepy';

// Pixel-art pictures of items (public/items/<id>.png: the old 16×16 ones, and the artist's 64×64 – a 32×32
// grid shown 2× – from pack ikony12 as they arrive), shown
// enlarged without blur in the character sheet and the chest.

/** Items that have a picture (also loaded as Phaser textures `item-<id>` in BootScene). */
export const ITEM_PICTURES = [
  'rozdzka_rosy', 'rozdzka_serca', 'kostur_opiekuna', 'kostur_jutrzenki',
  'excalibur', 'luk_marcina',
  'kijek', 'zelazny', 'miecz_mosiezny', 'stalowy', 'szabla_hartowana', 'rycerski', 'karabela_damascenska', 'swietlisty', 'gromowladny',
  'luk', 'luk_refleksyjny', 'dlugi_luk', 'kusza', 'pistolet_parowy', 'rozdzka', 'kula', 'ksiega',
  'skorzana_zbroja', 'kolczuga', 'skorzany_helm', 'zelazny_helm', 'kapelusz', 'czapka_maga', 'korona',
  'skorzane_buty', 'zelazne_buty', 'podkowa_szczescia',
  'szklany_miecz', 'tarcza_drewniana', 'tarcza_okuta', 'siekiera', 'cukierniczy_cylinder',
  // Order 45 stage D: recruit kit, story rewards/talismans, food.
  'miecz_rekruta', 'luk_rekruta', 'rozdzka_szkolna', 'kapelusz_szkolny', 'karabin_trybunal', 'klasztorny_pochlaniacz',
  'plaszcz_cechmistrza', 'buty_biegacza', 'gwizdek_maszynisty', 'kluczyk_nakrecacz', 'kieszonkowy_chronometr',
  'zegarek_czeladnika', 'filtr_aetherowy', 'zlota_pilka', 'paczek', 'hamburger',
  // Owner's new items (25 Nov 2026).
  'miecz_dwureczny', 'topor_dwureczny', 'mlot_dwureczny', 'mlot_burzowy', 'rope_dart',
  ...SPRZET_SZEFA,
  'kostur_krysztalowy', 'kolczan_zloty', 'kolczan_lowcy', 'helm_rogaty', 'ksiega_grimuar',
  // Order 53 (13 Dec 2026): talismans made from trophies in the workshop.
  'latarenka_blon', 'naszyjnik_swietlikow', 'serce_arkionu', 'szczurzy_naszyjnik', 'kocie_oko', 'zebaty_bieg', 'rdzawy_napiersnik', 'zawor_golema',
  // Robes with a trick (22 Dec 2026): code-drawn icons (scripts/ikony-strojow.py) until the artist's.
  'plaszcz_iskier', 'plaszcz_kopuly', 'plaszcz_mgly', 'kaftan_lowcy',
  // Capes (25 Dec 2026): code-drawn too, artist order 56-P001.
  'peleryna_tropiciela', 'zbroja_mistrza',
  // The testers' teleport stone (scripts/ikona-kamienia.py), to be removed with it.
  'kamien_teleportacji',
];
// Vehicle pictures already load with MATERIAL_PICTURES; recognise them as backpack/shop items.
// (Order 45 D gave the recruit kit its own pictures; no stand-ins left.)
const pictureBase = (id: string) => {
  const base = obrazKatalogu(id)?.wzor ?? id;
  return PRZEDMIOTY.find(p => p.id === base)?.baza ?? base;
};
const HAVE = new Set([...ITEM_PICTURES, 'rower', 'hulajnoga_parowa', 'kilof']);

/**
 * Order 45 (A+B): the artist's 64 px exports are machine reductions of smooth 1254 px drawings, so their diagonal
 * edges step unevenly and look ragged when enlarged (owner, 1 Nov 2026). HTML windows show the original shrunk
 * smoothly to 256 px (public/items_hd, image-rendering auto via CSS); Phaser keeps the 64 px file (`phaserItemUrl`).
 */
/** Order 53: trophies of the bestiary with the artist's icons (64 px in items/, 256 px in items_hd/). */
const TROFEA_53 = [
  'sadza', 'rdzawy_pancerzyk', 'zebatki', 'sprezyna', 'blona_skrzydla', 'koci_was', 'mosiezny_zawor', 'zab_skrzyniaka', 'szczurzy_zab', 'pazur_kopacza', 'nic_pajecza', 'wloczka', 'ogon_krola', 'zloty_pazur', 'jedwab_tkaczki', 'motek', 'zywica', 'twarda_kora', 'serce_debu', 'skora_niedzwiedzia', 'pazur_niedzwiedzia', 'kiel_niedzwiedzia', 'skora_bagniaka', 'perla_bagna', 'kiel_dzika', 'karapaks', 'szczypce', 'kolec', 'rdzen_kamiennika', 'rog_kozicy', 'pazur_szpona', 'pioro_sepa', 'futro_sniezne',
];
/** Order 55: the unidentified stone and the remaining creature trophies. */
const ZASOBY_55 = [
  'kamien', 'skora_weza', 'luska_trzcinowa', 'skorupa_kraba', 'szronowy_krysztal', 'zarzacy_wegielek',
  'zarowy_tryb', 'lont', 'luska_naboju', 'parowa_ostroga', 'luska_kajmana', 'zab_kajmana', 'zloty_kiel_kajmana',
  'galazka_borowego', 'plotno_baby_wodnej', 'sierp_poludnicy', 'oko_licha',
] satisfies Owoc[];
const HD = new Set([
  ...ZASOBY_55,
  'excalibur', 'luk_marcina',
  'swietlisty', 'gromowladny', 'kolczuga', 'ksiega', 'czapka_maga', 'kapelusz', 'zelazny', 'stalowy',
  'luk', 'luk_refleksyjny', 'dlugi_luk', 'rozdzka', 'kula', 'zlom', 'zlom_miedziany',
  // stage D
  'miecz_rekruta', 'luk_rekruta', 'rozdzka_szkolna', 'kapelusz_szkolny', 'karabin_trybunal', 'klasztorny_pochlaniacz',
  'plaszcz_cechmistrza', 'buty_biegacza', 'gwizdek_maszynisty', 'kluczyk_nakrecacz', 'kieszonkowy_chronometr',
  'zegarek_czeladnika', 'filtr_aetherowy', 'zlota_pilka', 'paczek', 'hamburger',
  'jablko', 'sliwka', 'winogrono', 'marchewka', 'brokul', 'salata', 'grzyb', 'kiel', 'luska',
  'esencja_dab', 'esencja_mroz', 'mikstura', 'namiot',
  // C1 (weapons, shields, boots, talisman, hats)
  'rycerski', 'miecz_mosiezny', 'szabla_hartowana', 'karabela_damascenska', 'szklany_miecz', 'szklany_miecz_pekniety',
  'kusza', 'pistolet_parowy', 'siekiera', 'tarcza_drewniana', 'tarcza_okuta', 'skorzany_helm', 'skorzane_buty',
  'zelazne_buty', 'podkowa_szczescia', 'cukierniczy_cylinder',
  // C2 (the artist sent ready 256 px versions): ammo, materials, vehicles, crops, group icons
  'strzaly', 'belty', 'naboje', 'ladunek_magii', 'drewno', 'chrust', 'kij', 'kilof', 'wegiel', 'ruda_zelaza', 'miedz',
  'piasek', 'odlamek_komety', 'sztaba_zelaza', 'sztaba_stali', 'sztaba_mosiadzu', 'szklo', 'ogniwo', 'ogniwo_puste',
  'diament', 'rower', 'hulajnoga_parowa', 'ziemniak', 'kapusta', 'burak', 'dynia', 'grupa_owoce', 'grupa_warzywa', 'grupa_grzyby',
  'miecz_dwureczny', 'topor_dwureczny', 'mlot_dwureczny', 'mlot_burzowy', 'rope_dart',
  ...SPRZET_SZEFA,
  'kostur_krysztalowy', 'kolczan_zloty', 'kolczan_lowcy', 'helm_rogaty', 'ksiega_grimuar',
  // Order 53 (53-G001): bestiary trophies + talismans (256 px; three made smoothly from the 1254 px originals).
  ...TROFEA_53, 'latarenka_blon', 'szczurzy_naszyjnik', 'kocie_oko', 'zebaty_bieg', 'rdzawy_napiersnik', 'zawor_golema',
]);

/** The file Phaser loads as `item-<id>` (small textures: the pixel export, not the smooth HD picture). */
export function phaserItemUrl(id: string) {
  return HD.has(id) ? `items/${id}.png` : itemAssetUrl(id);
}

/** Detailed illustrations released in 1.015, without resampling the original files. */
export function itemAssetUrl(id: string) {
  if (id === 'tent:0' || id === 'namiot') return 'items/spiwor.svg';
  if (id === 'tent:1') return 'items/super_spiwor.svg';
  if (id === 'naszyjnik_swietlikow' || id === 'serce_arkionu') return `items/${id}.svg`;
  if (HD.has(id)) return `items_hd/${id}.png`;
  if (id === 'skorzana_zbroja') return 'proby31/skorzana_zbroja.png';
  return id === 'skorzany_helm' ? 'sklepy/skorzany_helm.png' : `items/${id}.png`;
}

/** Items with a 256 px picture from the artist's original (order 45) for big views: the Kufer's item card and the shop's preview. */
const DUZE = new Set(['rycerski', 'korona', 'kijek', 'zelazny_helm']);
/** The picture's URL for a big view (over 64 px), else the ordinary one. */
export function itemLargeUrl(id: string): string | null {
  if (obrazKatalogu(id)?.obraz) return itemPictureUrl(id);
  const pic = pictureOf(id);
  return DUZE.has(pic) ? `items/duze/${pic}.png` : itemPictureUrl(id);
}

/** Pictures that change with wear: the glass sword shows its cracks once a third of its blows is left (ikony12 B2). */
const CRACKED: Record<string, string> = { szklany_miecz: 'szklany_miecz_pekniety' };
/**
 * Raw materials (ikony12 A1/A2, 64×64 like the items): only wood (`drewno`) and brushwood (`chrust`) are backpack goods so far;
 * chrust, kij (bow material, not the stick weapon `kijek`), wegiel, ruda_zelaza, miedz wait for crafting.
 */
export const MATERIAL_PICTURES = [
  'drewno', 'chrust', 'kij', 'wegiel', 'ruda_zelaza', 'miedz',
  // A2: for the smith later.
  'piasek', 'odlamek_komety', 'sztaba_zelaza', 'sztaba_stali', 'sztaba_mosiadzu', 'szklo',
  // A3/D1: power cells (full/empty) and the pickaxe – for later.
  'ogniwo', 'ogniwo_puste', 'kilof',
  // D2: vehicles and scrap for later; the diamond is shown in the Kufer's Zasoby.
  'rower', 'hulajnoga_parowa', 'diament', 'zlom', 'zlom_miedziany',
];
/** Goods shown with a material picture instead of the game's small texture / the group's emoji. */
const GOODS_PICTURES: Partial<Record<Owoc | Grupa, string>> = {
  drewno: 'drewno', chrust: 'chrust', ruda_zelaza: 'ruda_zelaza', miedz: 'miedz', wegiel: 'wegiel',
  // Order 45 D
  jablko: 'jablko', sliwka: 'sliwka', winogrono: 'winogrono', marchewka: 'marchewka', brokul: 'brokul', salata: 'salata',
  grzyb: 'grzyb', kiel: 'kiel', luska: 'luska', ziemniak: 'ziemniak', kapusta: 'kapusta', burak: 'burak', dynia: 'dynia',
  // Backpack groups instead of the bright, detailed emoji (owner, 5 Oct 2026): the artist's apple (HUD pack) and
  // Noto emoji run through docs/paczka-dla-artysty/8_wyrownanie/wyrownaj.py (24 px, world palette, outline; sources
  // in scripts/ikony-grup/), centred in 32×32 and shown 2× like the other icons.
  // Order 45 C2 (1 Nov 2026): the artist's own group icons.
  owoce: 'grupa_owoce', warzywa: 'grupa_warzywa', grzyby: 'grupa_grzyby',
  // Healing potions as a backpack good (29 Nov 2026).
  mikstura: 'mikstura', mikstury: 'mikstura',
  // Orders 53 and 55: keep the tiny 8×8 ground sprites separate from the inventory.
  ...Object.fromEntries([...TROFEA_53, ...ZASOBY_55].map(t => [t, t])),
};

/** The picture URL of a backpack good or goods group, if it has one. */
export function goodsPicture(what: Owoc | Grupa): string | undefined {
  const f = GOODS_PICTURES[what];
  return f ? itemAssetUrl(f) : undefined;
}

/** Pictures of things that aren't items or goods (order 45 D): essence flasks `esencja_<id>`, the potion, the rolled sleeping bag. */
export function rzeczUrl(id: 'mikstura' | 'namiot' | `esencja_${string}`): string | null {
  return HD.has(id) ? itemAssetUrl(id) : null;
}

/** Ammunition pictures (ikony12 C2), textures `item-<kind>`: arrows, bolts, bullets, a magic charge. */
export const AMMO_PICTURES = ['strzaly', 'belty', 'naboje', 'ladunek_magii'];
/** Extra pictures to load (BootScene) besides ITEM_PICTURES. */
export const ITEM_VARIANTS = [...Object.values(CRACKED), ...AMMO_PICTURES, ...MATERIAL_PICTURES];

/** The picture file for an item now (its cracked variant when worn down). */
function pictureOf(id: string) {
  const base = pictureBase(id);
  const v = CRACKED[base];
  if (!v) return base;
  const c = condition(id);
  return c && c.left <= c.max / 3 ? v : base;
}

/** Phaser texture key of an item's picture, or null. */
export function itemTexture(id: string) {
  if (obrazKatalogu(id)?.obraz) return `item-${id}`;
  return HAVE.has(pictureBase(id)) ? `item-${pictureOf(id)}` : null;
}

/** The picture's URL (relative, like the game's base ./), or null when the item has none yet. */
export function itemPictureUrl(id: string): string | null {
  const image = obrazKatalogu(id)?.obraz;
  if (image) return image;
  return HAVE.has(pictureBase(id)) ? itemAssetUrl(pictureOf(id)) : null;
}

/** An <img> of the item, or null when it has no picture yet. */
export function itemIcon(id: string, className = 'item-ico'): HTMLImageElement | null {
  const url = itemPictureUrl(id);
  if (!url) return null;
  const img = document.createElement('img');
  img.src = url; // relative: the game is built with base ./
  img.className = className;
  img.alt = '';
  img.draggable = false;
  return img;
}
