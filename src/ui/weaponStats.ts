import { styl } from '../balans/style';
import { WALKA } from '../content/walka';
import { UMIEJETNOSCI, type Przedmiot } from '../content/przedmioty';
import { gear, item, podgladTrafienia } from '../inventory';
import type { ZakresTrafienia } from '../content/bron';
import { tx } from '../i18n';

type Row = [string, string];

function format([min, max]: ZakresTrafienia) {
  return `${min}–${max}`;
}

/** Compare complete ordinary hits, including only the support available to each weapon.
 * Selecting the equipped off hand shows its part of the current pair, never a second copy. */
export function weaponRows(p: Przedmiot, mode: 'owned' | 'buy' | 'off' = 'owned'): Row[] {
  const worn = item(gear.equip.bron);
  const main = mode === 'off' && worn ? worn : p;
  const hit = podgladTrafienia(main, mode === 'buy');
  const weapon = mode === 'off' ? podgladTrafienia(p) : hit;
  const { baza, skill, stopien, premia, zablokowana } = weapon;
  const en = { miecz: 'Strength', luk: 'Accuracy', magia: 'Focus' }[skill];
  const rows: Row[] = [[tx('Obrażenia', 'Damage'), format(baza)]];
  if (zablokowana) rows.push([tx('Dostępność', 'Availability'), tx('🔒 Po odblokowaniu', '🔒 Once unlocked')]);
  rows.push([`${tx(UMIEJETNOSCI[skill].nazwa, en)} ${stopien}`, `+${Math.round(premia.trening * 100)}%`]);
  if (premia.postac) {
    const format = { style: 'percent', maximumFractionDigits: 2, roundingMode: 'halfEven' } as const;
    rows.push([tx('Poziom postaci', 'Level bonus'), '+' + premia.postac.toLocaleString(tx('pl-PL','en-US'), format)]);
  }
  if (skill === 'luk') rows.push([tx('Premia łucznicza', 'Archery bonus'), `+${Math.round((WALKA.luk.obrazeniaMnoznik - 1) * 100)}%`]);
  rows.push([tx('Trafienie', 'Hit damage'), format(hit.razem)]);
  const [min, max] = hit.druga;
  if (max > 0 || mode === 'off') {
    const share = min === max ? String(min) : format(hit.druga);
    rows.push([tx('W tym druga ręka', 'Off-hand share'), max ? share : tx('Nieaktywna', 'Inactive')]);
  }
  if (mode !== 'off' && worn && worn.id !== p.id) {
    rows.push([tx('Obecna broń', 'Equipped'), format(podgladTrafienia(worn).razem)]);
  }
  if (p.oburacz && p.oburacz !== 'lina') {
    const s = styl(p);
    rows.push([tx('Zasięg','Reach'), '+'+Math.round((s.zasieg-1)*100)+'%'],
      [tx('Czas zamachu','Swing time'), '+'+Math.round((s.czas-1)*100)+'%'],
      [tx('Kondycja','Stamina'), '×'+s.koszt],
      [tx('Efekt','Effect'), p.oburacz==='miecz' ? tx('Drugi cel 38%','2nd target 38%') :
        p.oburacz==='topor' ? tx('Krwawienie','Bleeding') : tx('Przebicie i zachwianie','Pierce and stagger')]);
  }
  return rows;
}

export function skillRow(p: Przedmiot): Row {
  const skill = p.rodzaj ?? 'miecz';
  const en = { miecz: 'Strength', luk: 'Accuracy', magia: 'Focus' }[skill];
  return [tx(`Wymaga ${UMIEJETNOSCI[skill].dopelniacz}`, `Requires ${en}`), String(p.wymaganySkill ?? 1)];
}

// Older catalogue entries still have Polish-only names. Keep the catalogue and custom items intact.
const englishNames: Record<string, string> = {
  miecz_rekruta: 'Guard practice sword', luk_rekruta: 'Old practice bow', rozdzka_szkolna: 'Practice wand',
  kijek: 'Stick', kilof: 'Pickaxe', siekiera: 'Axe', zelazny: 'Training sword', miecz_mosiezny: 'Brass sword',
  stalowy: 'Steel sword', szabla_hartowana: 'Tempered sabre', rycerski: 'Knight’s sword',
  karabela_damascenska: 'Damascus karabela', szklany_miecz: 'Glass sword', luk: 'Bow',
  luk_refleksyjny: 'Recurve bow', dlugi_luk: 'Longbow', kusza: 'Crossbow', pistolet_parowy: 'Steam pistol',
  rozdzka: 'Wand', kostur_krysztalowy: 'Crystal staff', swietlisty: 'Radiant sword',
  gromowladny: 'Thunder sword', karabin_trybunal: 'Tribunal rifle',
};

export function cardName(p: Przedmiot) {
  const name = p.miejsce === 'bron' ? englishNames[p.baza ?? p.id] : undefined;
  if (!name) return p.nazwa;
  const quality = p.jakosc === undefined ? undefined : ['poor', 'ordinary', 'solid', 'excellent', 'masterwork'][p.jakosc];
  return tx(p.nazwa, quality ? name + ' — ' + quality : name);
}
