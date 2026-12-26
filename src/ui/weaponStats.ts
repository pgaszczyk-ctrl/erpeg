import { styl } from '../balans/style';
import { CIEZAR } from '../content/pancerz';
import { WALKA } from '../content/walka';
import { UMIEJETNOSCI, nazwaBezJakosci, type Przedmiot } from '../content/przedmioty';
import { dodatkiBroni, miazdzaca, powerRequirement, powerSkill, szansaKrytyku, udzialDrugiej, gear, item, podgladTrafienia, poziomTeraz, skillLevel } from '../inventory';
import type { ZakresTrafienia } from '../content/bron';
import { tx } from '../i18n';
import { ZYWIOLY, type Zywiol } from '../content/zywioly';
import { moceBroni, zakres } from './efektyBroni';

/** The third value is the row's CSS class: `brak` = red, `zyw-…` = the element's colour (index.html --zyw-*). */
export type StatRow = [string, string] | [string, string, 'brak' | `zyw-${Zywiol}`];

function format([min, max]: ZakresTrafienia) {
  return min === max ? String(min) : `${min}–${max}`;
}

/** One weapon's own numbers, never a comparison with the one in hand (owner, 25 Dec 2026).
 * Selecting the equipped off hand shows its part of the current pair, never a second copy. */
export function weaponRows(p: Przedmiot, mode: 'owned' | 'buy' | 'off' = 'owned'): StatRow[] {
  const worn = item(gear.equip.bron);
  const main = mode === 'off' && worn ? worn : p;
  const hit = podgladTrafienia(main, mode === 'buy');
  const skill = p.rodzaj ?? 'miecz';
  // The physical part of a hit in this hero's hands, one range (owner, 24 Dec 2026: „obrażenia podawaj zawsze
  // fizyczne, a plusy od żywiołów niżej”). The bare weapon and the skill and level bonuses are the arithmetic behind
  // it, never shown. In the off hand: what this weapon adds to the pair.
  const ile = mode === 'off' ? hit.druga : hit.razem;
  const rows: StatRow[] = [[tx('Obrażenia', 'Damage'), ile[1] > 0 ? format(ile) : tx('brak', 'none')]];
  if (p.pomoc) {
    const { hp, mana, sekundy, obieRece } = p.pomoc;
    rows.push([tx('Na osobę', 'Per player'), '+' + hp + ' HP · 50 m'],
      [tx('Mana / odnowienie', 'Mana / cooldown'), mana + ' / ' + sekundy + ' s'],
      [tx('Chwyt', 'Grip'), obieRece ? tx('Oburącz', 'Two hands') : tx('Jedna ręka', 'One hand')]);
  }
  rows.push(...requirementRows(p));
  rows.push(...dodatkiRows(p, mode === 'off' ? udzialDrugiej(worn, p) : 1));
  const [min, max] = hit.druga;
  if (max > 0 && mode !== 'off') {
    const share = min === max ? String(min) : format(hit.druga);
    rows.push([tx('W tym druga ręka', 'Off-hand share'), max ? share : tx('Nieaktywna', 'Inactive')]);
  }
  if (skill === 'luk' && mode !== 'off') rows.push([tx('Krytyk ×2,5', 'Critical ×2.5'), `${Math.round(szansaKrytyku(main.id) * 100)}% · ${zakres([hit.razem[0] * WALKA.luk.krytyk.mnoznik, hit.razem[1] * WALKA.luk.krytyk.mnoznik])}`]);
  rows.push(...moceBroni(p, mode));
  if (p.oburacz && p.oburacz !== 'lina') {
    const s = styl(p);
    rows.push([tx('Zasięg','Reach'), '+'+Math.round((s.zasieg-1)*100)+'%'],
      [tx('Czas zamachu','Swing time'), '+'+Math.round((s.czas-1)*100)+'%'],
      [tx('Kondycja','Stamina'), '×'+s.koszt]);
    // The greatsword's second target and the axe's scratch are damage: efektyBroni.ts shows their range.
    if (p.oburacz === 'mlot') rows.push([tx('Efekt','Effect'), tx('Przebicie i zachwianie','Pierce and stagger')]);
    if (miazdzaca(p)) {
      const M = WALKA.miazdzacy, pct = (n: number) => `${Math.round(n * 100)}%`;
      rows.push([tx('Miażdżący cios', 'Crushing blow'), pct(M.szansa)],
        [tx('Zabiera życia (boss)', 'Takes life (boss)'), `${pct(M.zycie)} (${pct(M.boss)})`]);
    }
  }
  return rows;
}

/** „Mróz +1–2”: every element the weapon adds, its own row and quiet colour, no icon (owner, 25 Dec 2026); red with the needed skill while asleep. */
export function dodatkiRows(p: Przedmiot, udzial = 1): StatRow[] {
  const spi = !!powerRequirement(p.id), skill = powerSkill(p.id);
  const en = { miecz: 'Strength', luk: 'Accuracy', magia: 'Focus' }[skill];
  const od = spi ? tx(` od ${UMIEJETNOSCI[skill].dopelniacz} ${p.mocWymaga}`, ` from ${en} ${p.mocWymaga}`) : '';
  return dodatkiBroni(p).map(({ zywiol, zakres }) => [`${ZYWIOLY[zywiol].nazwa}${od}`,
    `+${format([Math.round(zakres[0] * udzial), Math.max(1, Math.round(zakres[1] * udzial))])}`, spi ? 'brak' : `zyw-${zywiol}`]);
}
/** What the first row of armour, a shield, a quiver or an orb counts. */
export const nazwaWsparcia = (p: Przedmiot) => p.rodzaj === 'magia' ? tx('Obrażenia czarów', 'Spell damage')
  : p.rodzaj === 'luk' ? tx('Obrażenia strzał', 'Arrow damage') : tx('Pancerz', 'Armour');

/** Shared by the shop and inventory. Test actual levels, never the projected hit stats. */
export function requirementRows(p: Przedmiot): StatRow[] {
  const rows: StatRow[] = [];
  function add(label: string, required: number, current: number) {
    const value = String(required);
    rows.push(current < required ? [label, value, 'brak'] : [label, value]);
  }
  if (p.wymaganyPoziom) add(tx('Wymaga poziomu', 'Requires level'), p.wymaganyPoziom, poziomTeraz());
  if (p.wymaganaKrzepa) add(tx('Wymaga krzepy', 'Requires Strength'), p.wymaganaKrzepa, skillLevel('miecz'));
  if (p.miejsce === 'bron') {
    const skill = p.rodzaj ?? 'miecz';
    const en = { miecz: 'Strength', luk: 'Accuracy', magia: 'Focus' }[skill];
    add(tx('Wymaga ' + UMIEJETNOSCI[skill].dopelniacz, 'Requires ' + en), p.wymaganySkill ?? 1, skillLevel(skill));
  }
  return rows;
}

// Older catalogue entries still have Polish-only names. Keep the catalogue and custom items intact.
const englishNames: Record<string, string> = {
  miecz_rekruta: 'Guard practice sword', luk_rekruta: 'Old practice bow', rozdzka_szkolna: 'Practice wand',
  kijek: 'Stick', kilof: 'Pickaxe', siekiera: 'Axe', zelazny: 'Training sword', miecz_mosiezny: 'Brass sword',
  stalowy: 'Steel sword', szabla_hartowana: 'Tempered sabre', rycerski: 'Knight’s sword',
  karabela_damascenska: 'Damascus karabela', szklany_miecz: 'Glass sword', luk: 'Bow',
  luk_refleksyjny: 'Recurve bow', dlugi_luk: 'Longbow', kusza: 'Crossbow', pistolet_parowy: 'Steam pistol',
  rozdzka_rosy: 'Dew wand',
  rozdzka_serca: 'Heart wand',
  kostur_opiekuna: 'Guardian staff',
  kostur_jutrzenki: 'Dawn staff',
  rozdzka: 'Wand', kostur_krysztalowy: 'Crystal staff', swietlisty: 'Radiant sword',
  gromowladny: 'Thunder sword', karabin_trybunal: 'Tribunal rifle',
};

export function cardName(p: Przedmiot) {
  if (p.id.includes('~wampir')) return p.nazwa;
  const name = p.miejsce === 'bron' ? englishNames[p.baza ?? p.id] : undefined;
  if (!name) return nazwaBezJakosci(p.nazwa);
  return tx(nazwaBezJakosci(p.nazwa), name);
}

/** Light gear and quivers: their part of a shot's critical chance. */
export const krytykRows = (p: Przedmiot): StatRow[] => p.krytyk ? [[tx('Krytyk z łuku', 'Bow critical'), `+${p.krytyk}%`]] : [];

/** Armour: what its metal does to a mage and an archer (content/pancerz.ts CIEZAR). */
export function pancerzRows(p: Przedmiot): StatRow[] {
  if (!p.wymaganaKrzepa) return krytykRows(p);
  const row: StatRow[] = [[tx('Metal: krytyki z łuku', 'Metal: bow criticals'), tx('bez premii stroju', 'no gear bonus')]];
  row.push([tx('Metal: czary', 'Metal: spells'), `−${Math.round((CIEZAR.czary[p.miejsce] ?? 0) * 100)}%`]);
  if (p.wymaganaKrzepa >= CIEZAR.ciezkaOd) row.push([tx('Ciężar: koszt ciosów', 'Weight: attack cost'), `+${Math.round(CIEZAR.koszt * 100)}%`]);
  return row;
}
