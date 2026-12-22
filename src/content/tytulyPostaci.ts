import { lang, tx } from '../i18n';
import { generatorImion, MAKS_NAZWY_POSTACI } from './imiona';

export { MAKS_NAZWY_POSTACI };
const generuj = generatorImion();

export function losowaNazwaPostaci(plec: 'k' | 'm' = Math.random() < 0.5 ? 'k' : 'm'): string {
  return generuj(lang, plec);
}

export function bladNazwy(nazwa: string): string {
  const max = MAKS_NAZWY_POSTACI;
  return nazwa.length >= 2 && nazwa.length <= max ? '' :
    tx(`Imię musi mieć od 2 do ${max} znaków.`, `The name must be 2 to ${max} characters long.`);
}
