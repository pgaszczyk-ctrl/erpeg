import { legacyText } from './questy/text';
import { tx } from '../i18n';
// ============================================================================
//  KSIĘGA OSIĄGNIĘĆ (Kufer → zakładka „Księga osiągnięć”).
//  Pieczęcie liczone z tego, co gra już zapisuje (statystyki, poziom, tytuł).
//  Nowa pieczęć = nowy wpis tutaj; `ile` mówi, ile już jest, `cel` – ile trzeba.
// ============================================================================

export interface StanDoOsiagniec {
  km: number;
  zabite: number;
  gangi: number;
  pojedynki: number;
  misje: number;
  owoce: number;
  zarobione: number;
  poziom: number;
  tytul: string | null;
  hasla: number;
  /** Zdobyte cuda świata (content/cudaSwiata.ts; każdy ma też własną pieczęć w Księdze). */
  cuda: number;
}

export interface Osiagniecie {
  /** Stable id: the server keeps it in the newspaper's daily records (kurier_dni). Never change one. */
  id: string;
  ikona: string;
  nazwa: string;
  opis: string;
  cel: number;
  ile: (s: StanDoOsiagniec) => number;
}

const achievements: Osiagniecie[] = [
  { id: 'ziemia', ikona: '💎', nazwa: tx('Okrążenie Ziemi','Around the Earth'), opis: tx('Obejdź Ziemię dookoła – łącznie ok. 668 h drogi.','Walk once around the Earth – about 668 h on the road in total.'), cel:40075, ile:(s)=>s.km },
  { id: 'km1', ikona: '🥾', nazwa: 'Pierwsze kroki', opis: 'Przejdź pierwszą minutę drogi.', cel: 1, ile: (s) => s.km },
  { id: 'km25', ikona: '🗺', nazwa: 'Wędrowiec', opis: 'Bądź w drodze łącznie 25 min.', cel: 25, ile: (s) => s.km },
  { id: 'km100', ikona: '🧭', nazwa: 'Podróżnik', opis: 'Bądź w drodze łącznie 1 h 40 min.', cel: 100, ile: (s) => s.km },
  { id: 'krew', ikona: '⚔', nazwa: 'Pierwsza krew', opis: 'Pokonaj pierwszego potwora.', cel: 1, ile: (s) => s.zabite },
  { id: 'zabite100', ikona: '👹', nazwa: 'Pogromca chochlików', opis: 'Pokonaj 100 potworów.', cel: 100, ile: (s) => s.zabite },
  { id: 'gangi5', ikona: '🏴', nazwa: 'Postrach gangów', opis: 'Rozbij 5 gangów.', cel: 5, ile: (s) => s.gangi },
  { id: 'pojedynki10', ikona: '🤺', nazwa: 'Mistrz pojedynków', opis: 'Wygraj 10 pojedynków z mieszkańcami.', cel: 10, ile: (s) => s.pojedynki },
  { id: 'misje10', ikona: '📜', nazwa: 'Zaufany', opis: 'Wykonaj 10 zleceń.', cel: 10, ile: (s) => s.misje },
  { id: 'sadownik', ikona: '🍎', nazwa: 'Sadownik', opis: 'Zbierz 500 owoców i warzyw.', cel: 500, ile: (s) => s.owoce },
  { id: 'kupiec', ikona: '💰', nazwa: 'Kupiec', opis: 'Zarób łącznie 10 000 złota.', cel: 10_000, ile: (s) => s.zarobione },
  { id: 'poziom10', ikona: '⭐', nazwa: 'Doświadczony', opis: 'Osiągnij 10. poziom.', cel: 10, ile: (s) => s.poziom },
  { id: 'poziom20', ikona: '👑', nazwa: 'Mistrz', opis: 'Osiągnij 20. poziom.', cel: 20, ile: (s) => s.poziom },
  { id: 'smok', ikona: '🐉', nazwa: 'Cień smoka', opis: 'Zakończ historię smoka (dowolnym tytułem).', cel: 1, ile: (s) => (s.tytul ? 1 : 0) },
  { id: 'haslo', ikona: '🤫', nazwa: 'Wtajemniczony', opis: 'Zdradź komuś tajemne hasło.', cel: 1, ile: (s) => s.hasla },
  { id: 'cud1', ikona: '🌍', nazwa: tx('Pierwszy cud', 'First wonder'), opis: tx('Dotrzyj do jednego z cudów świata.', 'Reach one of the wonders of the world.'), cel: 1, ile: (s) => s.cuda },
  { id: 'cuda10', ikona: '🧳', nazwa: tx('Łowca cudów', 'Wonder hunter'), opis: tx('Dotrzyj do 10 cudów świata.', 'Reach 10 wonders of the world.'), cel: 10, ile: (s) => s.cuda },
  { id: 'cuda50', ikona: '🌐', nazwa: tx('Obieżyświat', 'Globetrotter'), opis: tx('Dotrzyj do 50 cudów świata.', 'Reach 50 wonders of the world.'), cel: 50, ile: (s) => s.cuda },
];

export const OSIAGNIECIA: Osiagniecie[] = achievements.map(a => ({...a,nazwa:legacyText(a.nazwa),opis:legacyText(a.opis)}));

/** Ids of the badges a player holds now (sent to the server for the „Kurier Parowy” rankings). */
export function zdobyteOdznaki(s: StanDoOsiagniec): string[] {
  return OSIAGNIECIA.filter((o) => o.ile(s) >= o.cel).map((o) => o.id);
}

export function odznaka(id: string): Osiagniecie | undefined {
  return OSIAGNIECIA.find((o) => o.id === id);
}
