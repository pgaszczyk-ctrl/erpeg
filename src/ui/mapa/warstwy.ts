import type { Place } from '../../map/CityMap';
import { tx } from '../../i18n';

// Map layers (owner, 23 Dec 2026): every kind of place belongs to one layer the player can switch on and off. The list
// of switches is the legend too. Choices stay on the device.

export type Warstwa = 'wlasne' | 'zadania' | 'podroz' | 'sklepy' | 'rzemioslo' | 'pomoc' | 'nauka' | 'noclegi' | 'urzedy';
type Rodzaj = Place['kind'];

/** The views with switches (owner, 23 Dec 2026: none on the world); each remembers its own choices. */
export type Widoczek = 'dzielnica' | 'okolica';

export const WARSTWY: { id: Warstwa; nazwa: () => string; rodzaje: Rodzaj[]; ikona: string; domyslnie: Widoczek[] }[] = [
  { id: 'wlasne', nazwa: () => tx('Własne miejsca', 'My places'), rodzaje: [], ikona: 'wlasne', domyslnie: ['dzielnica', 'okolica'] },
  { id: 'zadania', nazwa: () => tx('Zadania', 'Quests'), rodzaje: [], ikona: 'zadanie', domyslnie: ['dzielnica', 'okolica'] },
  { id: 'podroz', nazwa: () => tx('Dworce i porty', 'Stations, ports'), rodzaje: ['station', 'port'], ikona: 'station', domyslnie: ['dzielnica', 'okolica'] },
  { id: 'sklepy', nazwa: () => tx('Sklepy', 'Shops'), rodzaje: ['shop', 'merchant', 'gear'], ikona: 'shop', domyslnie: ['dzielnica'] },
  { id: 'rzemioslo', nazwa: () => tx('Alchemicy, warsztaty', 'Alchemists, workshops'), rodzaje: ['alchemist', 'maker', 'workshop'], ikona: 'alchemist', domyslnie: ['dzielnica'] },
  { id: 'pomoc', nazwa: () => tx('Szpitale, straż', 'Hospitals, guard'), rodzaje: ['hospital', 'police'], ikona: 'hospital', domyslnie: ['dzielnica'] },
  { id: 'nauka', nazwa: () => tx('Szkoły, biblioteki', 'Schools, libraries'), rodzaje: ['library', 'school', 'university'], ikona: 'library', domyslnie: [] },
  { id: 'noclegi', nazwa: () => tx('Noclegi', 'Lodging'), rodzaje: ['hotel', 'camp'], ikona: 'hotel', domyslnie: [] },
  { id: 'urzedy', nazwa: () => tx('Banki, urzędy, świątynie', 'Banks, offices, temples'), rodzaje: ['bank', 'office', 'church'], ikona: 'bank', domyslnie: [] },
];

/** From the most useful: which icon leads when several stand in one spot. */
const WAZNOSC: Rodzaj[] = ['station', 'port', 'hospital', 'police', 'alchemist', 'workshop', 'maker', 'library', 'hotel', 'bank', 'gear', 'merchant', 'shop', 'university', 'office', 'church', 'camp', 'school'];
export const waznosc = (r: Rodzaj) => WAZNOSC.indexOf(r);

const KLUCZ = 'exp-mapa-warstwy';
let stan: Record<Widoczek, Set<Warstwa>> | null = null;

export function wlaczone(w: Widoczek): Set<Warstwa> {
  if (stan) return stan[w];
  let z: Partial<Record<Widoczek, unknown>> = {};
  try { z = JSON.parse(localStorage.getItem(KLUCZ) ?? '{}') ?? {}; } catch { /* private mode or an odd value: the defaults */ }
  const zestaw = (v: Widoczek) => {
    const zapis = z[v];
    return new Set(WARSTWY.filter((q) => (Array.isArray(zapis) ? zapis.includes(q.id) : q.domyslnie.includes(v))).map((q) => q.id));
  };
  stan = { dzielnica: zestaw('dzielnica'), okolica: zestaw('okolica') };
  return stan[w];
}

export function przelacz(w: Widoczek, id: Warstwa) {
  const s = wlaczone(w);
  if (!s.delete(id)) s.add(id);
  try { localStorage.setItem(KLUCZ, JSON.stringify({ dzielnica: [...stan!.dzielnica], okolica: [...stan!.okolica] })); } catch { /* private mode */ }
}

export const nazwaRodzaju = (r: Rodzaj): string => ({
  shop: tx('Sklep', 'Shop'), school: tx('Szkoła', 'School'), church: tx('Świątynia', 'Temple'), office: tx('Urząd', 'Office'),
  hospital: tx('Szpital', 'Hospital'), police: tx('Straż', 'Guard post'), library: tx('Biblioteka', 'Library'), merchant: tx('Targ', 'Market'),
  station: tx('Dworzec', 'Station'), hotel: 'Hotel', bank: 'Bank', university: tx('Uczelnia', 'University'), alchemist: tx('Alchemik', 'Alchemist'),
  gear: tx('Sklep ze sprzętem', 'Gear shop'), camp: tx('Kemping', 'Camp site'), maker: tx('Wytwórca', 'Maker'), workshop: tx('Warsztat', 'Workshop'), port: 'Port',
})[r];
