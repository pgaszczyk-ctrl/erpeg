// ============================================================================
//  TALIZMANY Z TROFEÓW — atlas bestiariusza, etap 2b (właściciel 13.12.2026: „trofea wymieniamy na złoto”,
//  zadanie: „wytwarzanie talizmanów, np. zasięg lampy”). Trofea sprzedaje się w każdym sklepie (grupa surowce),
//  a w warsztacie mechanika (zakładka „Wytwórz”) zamienia się je z dopłatą w talizmany z content/przedmioty.ts.
//  Liczby: WARTOŚCI DO TESTU. Bez Phasera.
// ============================================================================

import type { Owoc } from './sklepy';

export interface PrzepisTalizmanu {
  /** Id przedmiotu (content/przedmioty.ts, miejsce 'talizman'). */
  przedmiot: string;
  skladniki: { co: Owoc; ile: number }[];
  zloto: number;
}

/** Premia do zasięgu lampy bohatera (map/Noc.ts zasiegLampy) za jedną Latarenkę z błon. */
export const LAMPA_TALIZMANU = 0.25;

export const PRZEPISY_TALIZMANOW: PrzepisTalizmanu[] = [
  { przedmiot: 'latarenka_blon', skladniki: [{ co: 'blona_skrzydla', ile: 4 }, { co: 'sadza', ile: 2 }], zloto: 80 },
  { przedmiot: 'naszyjnik_swietlikow', skladniki: [{ co: 'wloczka', ile: 6 }, { co: 'zywica', ile: 4 }, { co: 'blona_skrzydla', ile: 4 }], zloto: 220 },
  { przedmiot: 'serce_arkionu', skladniki: [{ co: 'rdzen_kamiennika', ile: 2 }, { co: 'perla_bagna', ile: 2 }, { co: 'szronowy_krysztal', ile: 3 }], zloto: 800 },
  { przedmiot: 'szczurzy_naszyjnik', skladniki: [{ co: 'szczurzy_zab', ile: 8 }], zloto: 40 },
  { przedmiot: 'kocie_oko', skladniki: [{ co: 'koci_was', ile: 4 }], zloto: 60 },
  { przedmiot: 'zebaty_bieg', skladniki: [{ co: 'zebatki', ile: 5 }], zloto: 100 },
  { przedmiot: 'rdzawy_napiersnik', skladniki: [{ co: 'rdzawy_pancerzyk', ile: 6 }, { co: 'zebatki', ile: 1 }], zloto: 80 },
  { przedmiot: 'zawor_golema', skladniki: [{ co: 'mosiezny_zawor', ile: 1 }, { co: 'zebatki', ile: 2 }], zloto: 150 },
];
