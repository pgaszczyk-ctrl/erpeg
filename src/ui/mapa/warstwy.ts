import type { Place } from '../../map/CityMap';
import { tx } from '../../i18n';

// Map layers (owner, 23 Dec 2026): every kind of place belongs to one layer the player can switch on and off. The list
// of switches is the legend too. Choices stay on the device.

export type Warstwa = 'zadania' | 'podroz' | 'sklepy' | 'rzemioslo' | 'pomoc' | 'nauka' | 'noclegi' | 'urzedy';
type Rodzaj = Place['kind'];

export const WARSTWY: { id: Warstwa; nazwa: () => string; rodzaje: Rodzaj[]; ikona: string; domyslnie: boolean }[] = [
  { id: 'zadania', nazwa: () => tx('Zadania', 'Quests'), rodzaje: [], ikona: 'zadanie', domyslnie: true },
  { id: 'podroz', nazwa: () => tx('Dworce i porty', 'Stations, ports'), rodzaje: ['station', 'port'], ikona: 'station', domyslnie: true },
  { id: 'sklepy', nazwa: () => tx('Sklepy', 'Shops'), rodzaje: ['shop', 'merchant', 'gear'], ikona: 'shop', domyslnie: true },
  { id: 'rzemioslo', nazwa: () => tx('Alchemicy, warsztaty', 'Alchemists, workshops'), rodzaje: ['alchemist', 'maker', 'workshop'], ikona: 'alchemist', domyslnie: true },
  { id: 'pomoc', nazwa: () => tx('Szpitale, straż', 'Hospitals, guard'), rodzaje: ['hospital', 'police'], ikona: 'hospital', domyslnie: true },
  { id: 'nauka', nazwa: () => tx('Szkoły, biblioteki', 'Schools, libraries'), rodzaje: ['library', 'school', 'university'], ikona: 'library', domyslnie: false },
  { id: 'noclegi', nazwa: () => tx('Noclegi', 'Lodging'), rodzaje: ['hotel', 'camp'], ikona: 'hotel', domyslnie: false },
  { id: 'urzedy', nazwa: () => tx('Banki, urzędy, świątynie', 'Banks, offices, temples'), rodzaje: ['bank', 'office', 'church'], ikona: 'bank', domyslnie: false },
];

/** From the most useful: which icon leads when several stand in one spot. */
const WAZNOSC: Rodzaj[] = ['station', 'port', 'hospital', 'police', 'alchemist', 'workshop', 'maker', 'library', 'hotel', 'bank', 'gear', 'merchant', 'shop', 'university', 'office', 'church', 'camp', 'school'];
export const waznosc = (r: Rodzaj) => WAZNOSC.indexOf(r);

const KLUCZ = 'exp-mapa-warstwy';
let stan: Set<Warstwa> | null = null;

export function wlaczone(): Set<Warstwa> {
  if (stan) return stan;
  stan = new Set(WARSTWY.filter((w) => w.domyslnie).map((w) => w.id));
  try {
    const z: unknown = JSON.parse(localStorage.getItem(KLUCZ) ?? 'null');
    if (Array.isArray(z)) stan = new Set(WARSTWY.filter((w) => z.includes(w.id)).map((w) => w.id));
  } catch { /* private mode or an odd value: the defaults */ }
  return stan;
}

export function przelacz(id: Warstwa) {
  const s = wlaczone();
  if (!s.delete(id)) s.add(id);
  try { localStorage.setItem(KLUCZ, JSON.stringify([...s])); } catch { /* private mode */ }
}

export const nazwaRodzaju = (r: Rodzaj): string => ({
  shop: tx('Sklep', 'Shop'), school: tx('Szkoła', 'School'), church: tx('Świątynia', 'Temple'), office: tx('Urząd', 'Office'),
  hospital: tx('Szpital', 'Hospital'), police: tx('Straż', 'Guard post'), library: tx('Biblioteka', 'Library'), merchant: tx('Targ', 'Market'),
  station: tx('Dworzec', 'Station'), hotel: 'Hotel', bank: 'Bank', university: tx('Uczelnia', 'University'), alchemist: tx('Alchemik', 'Alchemist'),
  gear: tx('Sklep ze sprzętem', 'Gear shop'), camp: tx('Kemping', 'Camp site'), maker: tx('Wytwórca', 'Maker'), workshop: tx('Warsztat', 'Workshop'), port: 'Port',
})[r];
