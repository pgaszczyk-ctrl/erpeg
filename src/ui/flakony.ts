import { tx } from '../i18n';
import { mocEsencji } from './efektyBroni';
import { ALCHEMIK } from '../content/sklepy';
import { OCHRONA, type Esencja } from '../content/esencje';

const english: Record<string, [string, string]> = {
  eliksir_ochronny: ['Protective elixir', `Take ${OCHRONA.eliksir * 100}% less damage from attacks. Another dose refreshes the duration.`],
  wosk_pancerza: ['Armour wax', `Adds ${OCHRONA.wosk} armour while you wear this piece. A new coating replaces the previous one.`],
  dab: ['Oak essence', 'Hits can briefly stun a monster.'],
  mroz: ['Frost essence', 'Frost slows foes and strong hits freeze them. Imps, water creatures and the fire dragon are vulnerable. Undead and wolves resist frost.'],
  ogien: ['Fire essence', 'Fire spreads to nearby foes. Dryads, zombies and the forest dragon burn easily. Imps and water creatures resist fire.'],
  piorun: ['Storm essence', 'Lightning slows foes and strong hits stun them. Water creatures and brass automatons are vulnerable. The mountain dragon resists lightning.'],
  swiatlo: ['Light essence', 'Light deals double damage to skeletons, ghosts and the shadow dragon.'],
};
export function nazwaFlakonu(e?: Esencja) {
  return e ? tx(e.nazwa, english[e.id]?.[0] ?? e.nazwa) : tx('Mikstura leczenia', 'Healing potion');
}
export function opisFlakonu(e?: Esencja) {
  if (!e) return tx(`Pełne zdrowie, zdjęcie klątwy i +${ALCHEMIK.premiaSerc} ♥.`,
    `Restores full health, lifts curses and grants +${ALCHEMIK.premiaSerc} ♥.`);
  if (e.efekt === 'oglusz') {
    const chance = Math.round(e.szansa * 100), seconds = e.ms / 1000;
    return tx(`Każdy cios ma ${chance}% szans na ogłuszenie przeciwnika na ${String(seconds).replace('.', ',')} s.`,
      `Each hit has a ${chance}% chance to stun the enemy for ${seconds} s.`);
  }
  const moc = mocEsencji(e.zywiol);
  return tx(e.opis, english[e.id]?.[1] ?? e.opis) + (moc ? ` ${moc}` : '');
}

export function celFlakonu(e: Esencja) {
  if (e.cel === 'postac') return tx('W Kufrze wybierz eliksir i naciśnij „Wypij”.', 'Select the elixir in the Trunk and choose Drink.');
  if (e.cel === 'zbroja') return tx('Przeciągnij wosk na zbroję w Kufrze.', 'Drag the wax onto body armour in the Trunk.');
  return tx('Przeciągnij flakon na broń w Kufrze.', 'Drag the flask onto a weapon in the Trunk.');
}
