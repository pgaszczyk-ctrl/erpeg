// TEST HUD A (29 Oct 2026): the selector also switches level-unlocked skills of the current weapon.
// Training-place selection stays available; production keeps its training-only rule until release.
// The skill on the „special” button (new controls test, walka/live.ts). One active skill per weapon kind,
// changed ONLY at a training place (owner, 26 Oct 2026: „umiejętności będziemy zmieniać tylko w ośrodkach
// treningowych takich jak stadiony, siłownie lub biblioteki w przypadku magów”): sword and bow skills at a
// stadium judge / sports training stations / fitness centres, magic at a library. Numbers are TEST VALUES.
import { PRZEDMIOTY, type Umiejetnosc } from './przedmioty';
import { tx } from '../i18n';

export type IdUmiejetnosci = 'mocny' | 'zamach' | 'tarcza' | 'mocny_strzal' | 'przebicie' | 'salwa' | 'mocny_czar' | 'wachlarz' | 'krag' | 'blask'
  | 'parowy' | 'belt' | 'lodowa_fala' | 'ziemia' | 'wir' | 'seria' | 'uzdrowienie';

export interface Umiej {
  id: IdUmiejetnosci;
  nazwa: string;
  ikona: string;
  bron: Umiejetnosc;
  opis: string;
  /** Needs this level of the weapon skill (0 = from the start). */
  poziom: number;
}

export const UMIEJETNOSCI: Umiej[] = [
  { id: 'mocny', get nazwa() { return tx('Mocny cios', 'Strong blow'); }, ikona: '💥', bron: 'miecz', poziom: 0, get opis() { return tx('Potężny cios przed siebie: dalej, mocniej, zawsze trafia i ogłusza.', 'A mighty blow ahead: farther, harder, always hits and stuns.'); } },
  { id: 'wir', get nazwa() { return tx('Wir', 'Whirlwind'); }, ikona: '🌀', bron: 'miecz', poziom: 0,
    get opis() { return tx('Pełny obrót. Każdy pobliski wróg otrzymuje jeden cios.', 'Spin once and hit each nearby enemy once.'); } },
  { id: 'seria', get nazwa() { return tx('Potrójny błysk', 'Triple Flash'); }, ikona: '⚡', bron: 'miecz', poziom: 0,
    get opis() { return tx('Szybka seria do trzech różnych wrogów w zasięgu liny.', 'A quick series against up to three different foes in reach.'); } },
  { id: 'zamach', get nazwa() { return tx('Zamach', 'Sweep'); }, ikona: '🌀', bron: 'miecz', poziom: 3, get opis() { return tx('Obrót z bronią: trafia każdego wroga dookoła (słabiej niż mocny cios).', 'A spin with your weapon: hits every enemy around (weaker than a strong blow).'); } },
  { id: 'tarcza', get nazwa() { return tx('Uderzenie tarczą', 'Shield bash'); }, ikona: '🛡', bron: 'miecz', poziom: 0, get opis() { return tx('Pchnięcie tarczą przed siebie: odrzuca i ogłusza wrogów.', 'A shove with your shield: knocks enemies back and stuns them.'); } },
  { id: 'przebicie', get nazwa() { return tx('Strzał przebijający', 'Piercing shot'); }, ikona: '🎯', bron: 'luk', poziom: 0, get opis() { return tx('Mocny strzał, który przelatuje przez kilku wrogów.', 'A strong shot that flies through several enemies.'); } },
  { id: 'blask', get nazwa() { return tx('Blask Excaliboo', 'Excaliboo’s Radiance'); }, ikona: '☀', bron: 'miecz', poziom: 0, get opis() { return tx('Fala światła dookoła: rani wszystkich wrogów w pobliżu i oślepia ocalałych. Nieumarli dostają podwójnie.', 'A wave of light all round: hurts every enemy nearby and blinds the survivors. The undead take double.'); } },
  { id: 'krag', get nazwa() { return tx('Krąg mocy', 'Circle of power'); }, ikona: '🔮', bron: 'magia', poziom: 0, get opis() { return tx('Fala magii wokół ciebie: rani wszystkich wrogów w pobliżu.', 'A wave of magic around you: hurts every enemy nearby.'); } },
  { id: 'mocny_strzal', get nazwa() { return tx('Mocny strzał', 'Strong shot'); }, ikona: '🎯', bron: 'luk', poziom: 0, get opis() { return tx('Napięta do końca cięciwa: mocniej i celniej.', 'A fully drawn bowstring: harder and more accurate.'); } },
  { id: 'salwa', get nazwa() { return tx('Salwa', 'Volley'); }, ikona: '🏹', bron: 'luk', poziom: 0, get opis() { return tx('Strzały naraz w wachlarzu, prosto z kołczanu.', 'Several arrows at once in a fan, straight from the quiver.'); } },
  { id: 'parowy', get nazwa() { return tx('Strzał parowy', 'Steam blast'); }, ikona: '💨', bron: 'luk', poziom: 0, get opis() { return tx('Pistolet wypuszcza cały zapas pary: gorący podmuch przed tobą odrzuca i oszałamia wrogów.', 'The pistol vents all its steam: a hot blast ahead knocks enemies back and dazes them.'); } },
  { id: 'belt', get nazwa() { return tx('Bełt ogłuszający', 'Stunning bolt'); }, ikona: '🔩', bron: 'luk', poziom: 0, get opis() { return tx('Ciężki bełt z pełnym naciągiem: mocno rani, odrzuca i ogłusza trafionego.', 'A heavy, fully drawn bolt: hurts hard, knocks back and stuns.'); } },
  { id: 'uzdrowienie', get nazwa() { return tx('Uzdrowienie', 'Mend'); }, ikona: '💚', bron: 'magia', poziom: 0,
    get opis() { return tx('Leczy wszystkich pozostałych rannych graczy w promieniu 50 m.', 'Heal all other wounded players within 50 m.'); } },
  { id: 'lodowa_fala', get nazwa() { return tx('Lodowa fala', 'Frost wave'); }, ikona: '❄', bron: 'magia', poziom: 0, get opis() { return tx('Kryształ kostura wypuszcza falę mrozu: lodowe kolce przed tobą ranią i zamrażają.', 'The staff’s crystal releases a frost wave: ice spikes ahead hurt and freeze.'); } },
  { id: 'ziemia', get nazwa() { return tx('Uderzenie w ziemię', 'Ground slam'); }, ikona: '🪨', bron: 'miecz', poziom: 0, get opis() { return tx('Narzędzie wbite z całej siły w ziemię: pęknięcia rozchodzą się dookoła i ogłuszają wrogów.', 'Your tool slammed into the ground: cracks run all round and stun enemies.'); } },
  { id: 'mocny_czar', get nazwa() { return tx('Mocny czar', 'Strong spell'); }, ikona: '✨', bron: 'magia', poziom: 0, get opis() { return tx('Skupiony czar: znacznie silniejszy pocisk.', 'A focused spell: a much stronger missile.'); } },
  { id: 'wachlarz', get nazwa() { return tx('Kula ognia', 'Fireball'); }, ikona: '🔥', bron: 'magia', poziom: 3, get opis() { return tx('Wielka kula ognia, która wybucha i pali wszystkich dookoła.', 'A great ball of fire that bursts and burns everyone around.'); } },
];

/** The default skill of a weapon kind (the first, available from the start). */
export const domyslnaUmiejetnosc = (b: Umiejetnosc) => UMIEJETNOSCI.find((u) => u.bron === b && u.poziom === 0)!;

/**
 * The special attack comes from the equipment, not from a choice (owner, 24 Nov 2026: „dwa ataki, będą wynikały
 * z broni lub offhandu”; no skill tree): the second hand decides when it holds something that has its own special,
 * otherwise the weapon itself. Shields work with every one-handed weapon from skill 1 (their passive powers need
 * the item's `mocWymaga`). Two-handed weapons have their own skills.
 */
export function specjalnyZEkwipunku(bron: Umiejetnosc, drugaReka: string | null | undefined, bronId?: string | null): IdUmiejetnosci {
  const druga = drugaReka ?? '', id = bronId ?? '';
  if (bron === 'miecz') {
    const chwyt = PRZEDMIOTY.find(p => p.id === id)?.oburacz;
    if (chwyt) return chwyt === 'lina' ? 'seria' : 'wir';
    if (druga.startsWith('tarcza_')) return 'tarcza';
    // Tools in hand (owner, 30 Nov 2026: „dodaj brakujące ataki”): a slam; sabres: the wide strong blow.
    if (id === 'siekiera' || id === 'kilof') return 'ziemia';
    if (id.startsWith('szabla') || id.startsWith('karabela')) return 'mocny';
    return 'zamach';
  }
  if (bron === 'luk') {
    if (id === 'pistolet_parowy') return 'parowy';
    if (id === 'kusza') return 'belt';
    if (id === 'luk_marcina') return 'salwa';
    return druga.startsWith('kolczan') ? 'salwa' : 'przebicie';
  }
  if (PRZEDMIOTY.find(p => p.id === id)?.pomoc) return 'uzdrowienie';
  if (id.startsWith('kostur')) return 'lodowa_fala';
  if (druga.startsWith('kula')) return 'wachlarz';
  if (druga.startsWith('ksiega')) return 'mocny_czar';
  return 'krag';
}

export const umiejetnoscOId = (id: IdUmiejetnosci) => UMIEJETNOSCI.find((u) => u.id === id)!;
