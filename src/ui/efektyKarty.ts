import { OCHRONA } from '../content/esencje';
import { tx } from '../i18n';
import { aktywnyEliksir, gear, imbueOf } from '../inventory';
import { nazwaFlakonu } from './flakony';
import './efektyKarty.css';

/** Zegar sprawdza termin efektu. Nie zatrzymuje czasu podczas pauzy. */
export function efektyKarty(id: string, odswiez: () => void) {
  const panel = document.createElement('div');
  panel.className = 'k-efekty';
  const dodaj = (efekt: ReturnType<typeof imbueOf>, tekst: string) => {
    if (!efekt) return;
    const {until} = efekt;
    const wiersz = document.createElement('div'), czas = document.createElement('time');
    const opis = document.createElement('span');
    opis.textContent = efekt.e.ikona + ' ' + tekst;
    wiersz.append(opis, czas);
    panel.append(wiersz);
    function krok() {
      const s = Math.ceil((until - Date.now()) / 1000);
      if (s <= 0) { if (panel.isConnected) odswiez(); return; }
      czas.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
      window.setTimeout(() => { if (panel.isConnected) krok(); }, 1000);
    }
    krok();
  };
  const nasycenie = imbueOf(id);
  if (nasycenie && !nasycenie.e.cel) dodaj(nasycenie, nazwaFlakonu(nasycenie.e));
  dodaj(aktywnyEliksir(), tx('Otrzymane rany', 'Incoming damage') + ' −' + OCHRONA.eliksir * 100 + '%');
  if (nasycenie?.e.cel === 'zbroja' && gear.equip.zbroja !== id)
    dodaj(nasycenie, tx('Wosk po założeniu', 'Wax when equipped') + ' +' + OCHRONA.wosk);
  dodaj(imbueOf(gear.equip.zbroja), tx('Wosk · pancerz', 'Wax · armour') + ' +' + OCHRONA.wosk);
  return panel.childElementCount ? panel : null;
}
