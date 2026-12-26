import { losujTrafienie } from '../../content/bron';
import type { Przedmiot } from '../../content/przedmioty';
import type { Zywiol } from '../../content/zywioly';
import { bronDrugiejReki, dodatkiCiosu, gear, item, skladnikiCiosu, weaponRequirement, zywiolBroni } from '../../inventory';
import type { ZrodlaAtaku } from './index';

/**
 * Jeden rzut na broń, te same zakresy, wymagania i udział drugiej ręki co w ekwipunku.
 * Zachowaj wynik w pocisku do zderzenia. Zmiana broni ani wygaśnięcie esencji
 * nie zmienią już żywiołu. Siła naciągu i mnożnik specjału skalują razem obie ręce
 * oraz dodatki od żywiołów (Przedmiot.dodatki), które zawsze zachowują własny żywioł.
 */
export function losujAtak(strzal?: Przedmiot, wymuszony?: Zywiol, los = Math.random): ZrodlaAtaku {
  const bron = strzal ?? item(gear.equip.bron);
  const zywiol = (p?: Przedmiot): Zywiol =>
    wymuszony ?? zywiolBroni(p?.id ?? null) ?? (p?.rodzaj === 'magia' ? 'magia' : 'fizyczny');
  if (weaponRequirement(bron?.id)) return { razem: 0, zywiol: zywiol(bron) };

  const { pierwsza, druga } = skladnikiCiosu(bron, !!strzal, false);
  const sila = losujTrafienie(pierwsza.baza, los) * pierwsza.mnoznik;
  const dodatki = dodatkiCiosu(bron, !!strzal, los);
  const plus = dodatki.reduce((suma, d) => suma + d.sila, 0);
  if (!druga) return { razem: sila + plus, zywiol: zywiol(bron), dodatki };

  const dodatek = losujTrafienie(druga.baza, los) * druga.mnoznik;
  const pomoc = bronDrugiejReki();
  // Kołczan lub kula wzmacnia pierwszy pocisk i nie jest drugą bronią.
  return {
    razem: sila + dodatek + plus, zywiol: zywiol(bron), dodatki,
    druga: pomoc && { sila: dodatek, zywiol: zywiol(pomoc) },
  };
}
