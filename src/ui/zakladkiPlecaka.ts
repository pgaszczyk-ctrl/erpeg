import { tx } from '../i18n';
import { OWOCE, type Owoc } from '../content/sklepy';
import { bagUsed, fruitCount, kratkiZasobow, type Zakladka } from '../inventory';
import { PLECAK } from '../content/przedmioty';
import { goodsPicture, itemAssetUrl, rzeczUrl } from './itemIcon';
import { resourceNamesEn } from './resourceNames';

// Backpack | Zbiory | Trofea (owner, 23 Dec 2026: the backpack holds only items). The Trunk and the merchant
// share the tabs and the cells; a cell shows at most STOS_ZASOBU of one kind, the surplus takes the next one.

export type Widok = 'plecak' | Zakladka;

export const nazwaZakladki = (w: Widok) => (w === 'plecak' ? tx('Plecak', 'Backpack') : w === 'zbiory' ? tx('Zbiory', 'Harvest') : tx('Trofea', 'Trophies'));

export function nazwaZasobu(kind: Owoc) {
  const n = tx(OWOCE[kind].mnoga, resourceNamesEn[kind]);
  return n[0].toUpperCase() + n.slice(1);
}

/** The game's own small ground pictures, for goods the artist hasn't drawn yet (set by UIScene). */
let rysunekGry: (kind: Owoc) => string | undefined = () => undefined;
export function ustawRysunkiZasobow(f: typeof rysunekGry) { rysunekGry = f; }

export function obrazZasobu(kind: Owoc) {
  const img = new Image();
  img.src = goodsPicture(kind) ?? (kind === 'mikstura' ? rzeczUrl('mikstura') : null) ?? rysunekGry(kind) ?? itemAssetUrl('zlom');
  img.className = 'item-ico sl-ico';
  img.alt = '';
  img.draggable = false;
  return img;
}

/** Pictures instead of words (owner, 23 Dec 2026): a travel backpack, fruit, a fang between bat wings.
 * Placeholders until the artist's order 55-P001: then one picture each, public/ui/zakladki/<plecak|zbiory|trofea>.png. */
const OBRAZKI: Record<Widok, string[]> = {
  plecak: ['items/plecak.svg'],
  zbiory: [itemAssetUrl('grupa_owoce')],
  trofea: [itemAssetUrl('blona_skrzydla'), itemAssetUrl('blona_skrzydla'), itemAssetUrl('kiel')],
};

export function zakladkiPlecaka(teraz: Widok, wybierz: (w: Widok) => void) {
  const pasek = document.createElement('div');
  pasek.className = 'zp-pasek';
  pasek.setAttribute('role', 'group');
  pasek.setAttribute('aria-label', tx('Co niesiesz', 'What you carry'));
  for (const w of ['plecak', 'zbiory', 'trofea'] as const) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'zp-zakladka';
    b.dataset.widok = b.dataset.focus = w;
    b.setAttribute('aria-pressed', String(w === teraz));
    b.title = nazwaZakladki(w);
    b.setAttribute('aria-label', w === 'plecak' ? `${nazwaZakladki(w)} ${bagUsed()}/${PLECAK.miejsc}` : nazwaZakladki(w));
    const ikona = document.createElement('span');
    ikona.className = `zp-ikona zp-${w}`;
    for (const src of OBRAZKI[w]) ikona.append(Object.assign(new Image(), { src, alt: '', draggable: false }));
    b.append(ikona);
    if (w === 'plecak') {
      const n = document.createElement('small');
      n.textContent = `${bagUsed()}/${PLECAK.miejsc}`;
      b.append(n);
    }
    b.onclick = () => { if (w !== teraz) wybierz(w); };
    pasek.append(b);
  }
  return pasek;
}

export interface Kratka { kind: Owoc; n: number; cell: HTMLElement; klucz: string }

/** The cells of one tab, padded with empty ones to `min`. */
export function kratkiZakladki(z: Zakladka, min: number): { cells: HTMLElement[]; kratki: Kratka[] } {
  const nr: Partial<Record<Owoc, number>> = {};
  const kratki = kratkiZasobow(z).map(({ kind, n }) => {
    const cell = document.createElement('div');
    cell.className = 'sl-cell';
    const pic = document.createElement('span');
    pic.className = 'sl-pic';
    pic.append(obrazZasobu(kind));
    const ile = document.createElement('span');
    ile.className = 'sl-n';
    ile.textContent = String(n);
    cell.append(pic, ile);
    cell.title = `${nazwaZasobu(kind)} × ${n}${n < fruitCount(kind) ? ` (${tx('razem', 'total')} ${fruitCount(kind)})` : ''}`;
    cell.setAttribute('role', 'button');
    cell.setAttribute('aria-label', cell.title);
    cell.tabIndex = 0;
    const i = nr[kind] = (nr[kind] ?? -1) + 1;
    cell.dataset.zasob = `${kind}:${i}`;
    return { kind, n, cell, klucz: `${kind}:${i}` };
  });
  const cells = kratki.map((k) => k.cell);
  while (cells.length < min || cells.length % 5) {
    const pusta = document.createElement('div');
    pusta.className = 'sl-cell sl-empty';
    cells.push(pusta);
  }
  return { cells, kratki };
}

/** Said in an empty tab. */
export const pustaZakladka = (z: Zakladka) => (z === 'zbiory'
  ? tx('Owoce, warzywa, grzyby i drewno pojawią się tu, gdy je zbierzesz.', 'Fruit, vegetables, mushrooms and wood show up here once you gather them.')
  : tx('Kły, skóry i rudy pojawią się tu, gdy je zdobędziesz.', 'Fangs, hides and ores show up here once you win them.'));
