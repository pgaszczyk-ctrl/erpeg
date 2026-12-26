// Co mówi obsługa wypożyczalni (właściciel, 25.12.2026: wypożyczalnia ma mieć wiatę i obsługę). Powitanie zależy od
// klimatu wiaty (pojazdy/wiata.ts), zasady są wszędzie te same.
import { tr, tx } from '../i18n';
import type { Klimat } from '../pojazdy/wiata';

const POWITANIE: Record<Klimat, { pl: string; en: string }> = {
  mrozny: { pl: 'Chodź pod dach, ogrzej ręce przy kominku. Rower czy hulajnoga?', en: 'Come under the roof and warm your hands by the stove. Bicycle or scooter?' },
  umiarkowany: { pl: 'Dzień dobry! Łańcuchy naoliwione, dzwonki dzwonią. Co bierzesz?', en: 'Good day! Chains oiled, bells ringing. What will it be?' },
  sloneczny: { pl: 'Schowaj się w cieniu, zanim się rozpuścisz. Rower czy hulajnoga?', en: 'Get in the shade before you melt. Bicycle or scooter?' },
  tropikalny: { pl: 'Pod daszkiem sucho, nawet jak zaraz lunie. Czym pojedziesz?', en: 'It’s dry in here even when the sky opens up. What will you ride?' },
};
const POWROT = { pl: 'O, wracasz! Oddajesz czy zamieniasz?', en: 'Back already! Returning it or swapping?' };

export const rozmowaWypozyczalni = (klimat: Klimat, maPojazd: boolean) =>
  `${tr(maPojazd ? POWROT : POWITANIE[klimat])}\n${tx('Płacisz raz na sesję. Hulajnoga parowa potrzebuje opału: stuknij ikonę pieca.', 'You pay once per session. The steam scooter needs fuel: tap the stove icon.')}`;
