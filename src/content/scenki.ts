// ============================================================================
//  SCENKI – krótkie wejścia przy drodze (atlas łowisk i bestiariusza, etap 1;
//  docs/EXP-LORE_atlas_lowisk_i_bestiariusza.pdf s. 13–15). Cel: w ciągu minuty
//  marszu po przechodnim terenie gracz widzi trop i może zacząć akcję.
//
//  Scenka = trop przy drodze (widać go z trasy) → mała grupa obecnych stworów
//  (2–4) + jedna elitka przy rekwizycie → finał: AKCJA przy rekwizycie po
//  przepędzeniu grupy. Nagroda raz na cykl miejsca (do następnego logowania).
//  Liczby i teksty tylko tutaj; kod w src/scenki/plan.ts i src/scenes/Scenki.ts.
// ============================================================================

import type { RodzajWroga } from './fabula';
import type { Zabudowa } from '../miejsca/profil';
import type { Owoc } from './sklepy';

/** Wspólne rozpoznanie miejsca (src/miejsca/profil.ts). */
export const PROFIL = {
  /** CityMap.zabudowa od ilu = miasto, od ilu = wieś (niżej dzicz). */
  miastoOd: 0.5,
  wiesOd: 0.12,
  /** Promień rozglądania się za lasem, polem, wodą, budynkiem (m). */
  okolicaM: 45,
  /** Linie tranzytowe: pas neutralny – żadnej scenki ani pościgu przy nich. */
  trakty: ['major', 'rail', 'tram'],
  traktSzukajM: 90,
};

export const SCENKI = {
  /** Wersja planu: zmiana = inne położenia (stabilne id wejścia = mapa + kratka + wersja). */
  wersja: 1,
  /** Kratka losowania – w każdej co najwyżej jedna scenka. */
  kratkaM: 200,
  /** Szansa, że kratka z pasującą drogą dostanie scenkę (wg zabudowy). */
  // Właściciel 13.12.2026: „scenek może być mniej – chodzi głównie o łowiska i domy z walką w środku”.
  szansa: { miasto: 0.35, wies: 0.3, dzicz: 0.25 } as Record<Zabudowa, number>,
  /** Rodzaje dróg, przy których może leżeć trop (bez dróg tranzytowych). */
  drogi: ['medium', 'minor', 'service', 'track', 'pedestrian', 'path'],
  /** Co ile metrów próbkujemy drogę w kratce. */
  probkaM: 18,
  /** Rekwizyt (finał) leży tyle metrów od drogi (od…do). */
  odDrogiM: [14, 34] as [number, number],
  /** Pas neutralny: rekwizyt i grupa co najmniej tyle od drogi tranzytowej/toru (m). */
  odTraktuM: 45,
  /** Od drzwi ważnych miejsc (sklepy, przystanki…) i od domu bohatera (m). */
  odMiejscM: 35,
  /** Od innego wejścia (lochu, zajętego domu) – tyle m. */
  odWejsciaM: 25,
  /** Grupa rozstawia się wokół rekwizytu w promieniu (m). */
  grupaM: [5, 12] as [number, number],
  /** Teren grupy (m) – za nim stwory odpuszczają pościg (droga obok zostaje bezpieczna). */
  terenM: 26,
  /** Bohater bliżej niż tyle m od rekwizytu → grupa się pojawia; dalej niż despawnM → znika (gdy nie walczy). */
  aktywacjaM: 85,
  despawnM: 150,
  /** Trop: widać go z tej odległości (m), wtedy pada podpowiedź (raz na scenkę). */
  widacM: 55,
  /** Ile śladów prowadzi od drogi do rekwizytu. */
  sladow: 4,
  /** Dodatkowe tropy z innych dróg w promieniu (m) od rekwizytu – najwyżej tyle. */
  inneDrogiM: 110,
  innychTropow: 3,
  /** Doliczane do czasu „minuty do akcji” na przeczytanie podpowiedzi (s). */
  podpowiedzS: 5,
  /** Próg testu (s). */
  progS: 60,
  /** Zasięg AKCJI przy rekwizycie (px świata). */
  zasiegPx: 22,
};

export type Rekwizyt = 'skrzynie' | 'krata' | 'wyrwa' | 'pakunek' | 'zagroda' | 'kosz' | 'snopek' | 'nora';
export type Slad = 'buty' | 'drobne' | 'lapy' | 'owoce';
/** Gdzie scenka pasuje: zabudowa i warunek okolicy. */
export type Geometria = 'przy_budynku' | 'ulica' | 'utwardzone' | 'przy_polu' | 'przy_drzewach' | 'skraj_lasu' | 'zagroda';

export interface OpisScenki {
  /** Numer z katalogu atlasu (s. 13–14). */
  nr: number;
  nazwa: { pl: string; en: string };
  zabudowa: Zabudowa[];
  geometria: Geometria;
  waga: number;
  /** Grupa: rodzaj i ile (od…do), elitka przy rekwizycie. */
  grupa: { kind: RodzajWroga; ile: [number, number]; /** Etap 3a: co drugi członek innego rodzaju (zagroda: kopacze przy paszy). */ domieszka?: RodzajWroga };
  elita: RodzajWroga;
  rekwizyt: Rekwizyt;
  slad: Slad;
  /** Podpowiedź przy tropie (widać z drogi). */
  trop: { pl: string; en: string };
  /** AKCJA przy rekwizycie, gdy grupa jeszcze stoi. */
  zaWczesnie: { pl: string; en: string };
  /** Krótki czasownik na guziku AKCJA. */
  akcja: { pl: string; en: string };
  /** Finał po przepędzeniu grupy. */
  final: { pl: string; en: string };
  nagroda: { monety: [number, number]; exp: number; owoce?: [Owoc, number] };
}

/**
 * Osiem scenek etapu 1 z obecnymi stworami (dopóki nie przyjdą szczur, kopacz… – etap 2 podmieni obsadę).
 * Elitka = ta sama sylwetka większa (chochlik → wielki chochlik, bandyta → herszt, wilk → warg).
 */
export const OPISY_SCENEK: Record<string, OpisScenki> = {
  zaplecze: {
    nr: 2, nazwa: { pl: 'Zaplecze pawilonu', en: 'Behind the pavilion' }, zabudowa: ['miasto'], geometria: 'przy_budynku', waga: 1,
    grupa: { kind: 'bandyta', ile: [2, 3] }, elita: 'herszt', rekwizyt: 'skrzynie', slad: 'buty',
    trop: { pl: '👣 Świeże ślady butów i rozsypane gwoździe prowadzą na zaplecze. Ktoś szykuje tam skradziony towar.', en: '👣 Fresh boot prints and spilled nails lead behind the building. Someone is loading stolen goods there.' },
    zaWczesnie: { pl: 'Bandyci pilnują skrzyń. Najpierw ich przegoń.', en: 'Bandits are guarding the crates. Drive them off first.' },
    akcja: { pl: 'Otwórz bramę', en: 'Open the gate' },
    final: { pl: '🚪 Otwierasz bramę zaplecza. Kupiec z naprzeciwka zabiera swój towar i wciska ci kilka monet.', en: '🚪 You open the yard gate. The shopkeeper from across the street takes back his goods and presses a few coins into your hand.' },
    nagroda: { monety: [14, 26], exp: 30 },
  },
  studzienka: {
    nr: 4, nazwa: { pl: 'Studzienka', en: 'The drain' }, zabudowa: ['miasto'], geometria: 'utwardzone', waga: 1,
    // Etap 2a: szczury z atlasu (s. 7: „Szczury zatkały odpływ”) z Szczurzym Królem.
    grupa: { kind: 'szczur', ile: [3, 5] }, elita: 'szczurzy_krol', rekwizyt: 'krata', slad: 'drobne',
    trop: { pl: '🐀 Drobne ślady, piski i zapach stęchlizny. Szczury zbudowały suche gniazdo przy kracie odpływu.', en: '🐀 Tiny tracks, squeaking and a musty smell. Rats have built a dry nest by the drain grate.' },
    zaWczesnie: { pl: 'Krata jest oblężona przez szczury. Przegoń najpierw Króla i jego dwór.', en: 'Rats crowd the grate. Chase off the King and his court first.' },
    akcja: { pl: 'Podnieś kratę', en: 'Lift the grate' },
    final: { pl: '💧 Podnosisz kratę i wyciągasz zatkane śmieci. Woda znów spływa – a w gnieździe błyszczy kilka monet.', en: '💧 You lift the grate and pull out the clog. The water drains again – and a few coins glint in the nest.' },
    nagroda: { monety: [8, 16], exp: 22 },
  },
  komorki: {
    nr: 5, nazwa: { pl: 'Komórki lokatorskie', en: 'Tenant sheds' }, zabudowa: ['miasto', 'wies'], geometria: 'przy_budynku', waga: 1,
    // Etap 2a: kopacze z atlasu (s. 7: „Kopacze wydrążyli przejście do zapasów”), elita: stary kopacz.
    grupa: { kind: 'kopacz', ile: [2, 3] }, elita: 'stary_kopacz', rekwizyt: 'wyrwa', slad: 'drobne',
    trop: { pl: '🕳 Przy ścianie kopce świeżej ziemi i wyrwa. Kopacze wydrążyli przejście do czyichś zapasów.', en: '🕳 Mounds of fresh soil and a hole by the wall. Diggers have tunnelled into someone’s stores.' },
    zaWczesnie: { pl: 'Kopacze wciąż ryją przy wyrwie.', en: 'Diggers are still burrowing by the hole.' },
    akcja: { pl: 'Zatkaj wyrwę', en: 'Plug the hole' },
    final: { pl: '🧱 Wyciągasz skrzynkę lokatora i zatykasz wyrwę cegłami. W skrzynce zostało coś dla ciebie.', en: '🧱 You pull out the tenant’s crate and plug the hole with bricks. Something in the crate is left for you.' },
    nagroda: { monety: [10, 18], exp: 24 },
  },
  rog: {
    nr: 6, nazwa: { pl: 'Róg osiedla', en: 'The estate corner' }, zabudowa: ['miasto'], geometria: 'ulica', waga: 0.9,
    grupa: { kind: 'bandyta', ile: [2, 3] }, elita: 'herszt', rekwizyt: 'pakunek', slad: 'buty',
    trop: { pl: '🚬 Niedopałki i wydeptana trawa – ktoś stoi tu na czatach i obserwuje dostawy.', en: '🚬 Cigarette butts and trampled grass – someone keeps watch here over the deliveries.' },
    zaWczesnie: { pl: 'Czatownik ma oko na pakunek. Przepędź go.', en: 'The lookout has his eye on the parcel. Drive him off.' },
    akcja: { pl: 'Oddaj pakunek', en: 'Return the parcel' },
    final: { pl: '📦 Tragarz wyłania się zza rogu, dziękuje i odnosi pakunek. Zostawia ci napiwek.', en: '📦 The porter steps out from behind the corner, thanks you and carries the parcel off. He leaves you a tip.' },
    nagroda: { monety: [12, 22], exp: 26 },
  },
  zagroda: {
    nr: 9, nazwa: { pl: 'Zagroda', en: 'The pen' }, zabudowa: ['wies'], geometria: 'zagroda', waga: 1.2,
    grupa: { kind: 'glut', ile: [3, 4], domieszka: 'kopacz' }, elita: 'wielki_glut', rekwizyt: 'zagroda', slad: 'drobne',
    trop: { pl: '🌾 Rozsypana pasza ciągnie się od drogi do zagrody. Chochliki podkradają ją dla swoich szczurów.', en: '🌾 Spilled feed trails from the road to the pen. Imps are stealing it for their rats.' },
    zaWczesnie: { pl: 'Poganiacz z bandą stoi przy furtce.', en: 'The drover and his gang are at the gate.' },
    akcja: { pl: 'Otwórz furtkę', en: 'Open the gate' },
    final: { pl: '🐐 Otwierasz furtkę – zwierzęta wracają na podwórze gospodarza. Gospodyni macha z ganku i rzuca ci kilka monet.', en: '🐐 You open the gate – the animals trot back to the farmyard. The farmer waves from the porch and tosses you a few coins.' },
    nagroda: { monety: [10, 18], exp: 24 },
  },
  sad: {
    nr: 10, nazwa: { pl: 'Sad', en: 'The orchard' }, zabudowa: ['miasto', 'wies', 'dzicz'], geometria: 'przy_drzewach', waga: 1,
    grupa: { kind: 'glut', ile: [2, 4] }, elita: 'wielki_glut', rekwizyt: 'kosz', slad: 'owoce',
    trop: { pl: '🍎 Nadgryzione jabłka na poboczu. Ktoś zebrał owoce w jednym miejscu i ich pilnuje.', en: '🍎 Bitten apples by the roadside. Someone has gathered fruit in one spot and is guarding it.' },
    zaWczesnie: { pl: 'Chochliki siedzą na koszu z owocami.', en: 'Imps are sitting on the fruit basket.' },
    akcja: { pl: 'Zbierz owoce', en: 'Take the fruit' },
    final: { pl: '🧺 Kosz jest twój – owoce wracają do plecaka, a pod spodem leży kilka monet.', en: '🧺 The basket is yours – the fruit goes into your backpack, and a few coins lie underneath.' },
    nagroda: { monety: [4, 10], exp: 20, owoce: ['jablko', 6] },
  },
  miedza: {
    nr: 13, nazwa: { pl: 'Miedza', en: 'The field edge' }, zabudowa: ['wies', 'dzicz'], geometria: 'przy_polu', waga: 1,
    grupa: { kind: 'wilk', ile: [2, 3] }, elita: 'warg', rekwizyt: 'snopek', slad: 'lapy',
    trop: { pl: '🐺 Wydeptane uprawy i ślady łap. Stado weszło w pole za zapachem jedzenia.', en: '🐺 Trampled crops and paw prints. A pack has come into the field after the smell of food.' },
    zaWczesnie: { pl: 'Największa sztuka pilnuje snopka – odgoń ją.', en: 'The biggest one is guarding the sheaf – drive it off.' },
    akcja: { pl: 'Postaw snopek', en: 'Stand the sheaf up' },
    final: { pl: '🌾 Stado wycofuje się z pola. Rolnik ustawia przewrócony snopek i dziękuje ci groszem.', en: '🌾 The pack retreats from the field. The farmer stands the toppled sheaf back up and thanks you with a few coins.' },
    nagroda: { monety: [10, 18], exp: 30 },
  },
  nora: {
    nr: 16, nazwa: { pl: 'Nora na skraju lasu', en: 'The den at the forest edge' }, zabudowa: ['wies', 'dzicz'], geometria: 'skraj_lasu', waga: 1.1,
    grupa: { kind: 'wilk', ile: [2, 3] }, elita: 'warg', rekwizyt: 'nora', slad: 'lapy',
    trop: { pl: '🩸 Ślady wleczonej zdobyczy znikają w zaroślach. Na skraju lasu jest nora drapieżnika.', en: '🩸 Drag marks vanish into the undergrowth. There is a predator’s den at the forest edge.' },
    zaWczesnie: { pl: 'Drapieżniki strzegą nory.', en: 'Predators are guarding the den.' },
    akcja: { pl: 'Przeszukaj norę', en: 'Search the den' },
    final: { pl: '👜 W norze leży zgubiona sakwa podróżnego – kilka monet ocalało.', en: '👜 A traveller’s lost pouch lies in the den – a few coins survived.' },
    nagroda: { monety: [12, 24], exp: 34 },
  },
};

/** Kartka na tablicy: „Ktoś widział…” – prowadzi do scenki przy drodze, zapłata u zleceniodawcy. */
export const KARTKA_SCENKI = {
  /** Scenka w odległości od…do (m) od tablicy. */
  odlegloscM: [200, 1200] as [number, number],
  nagroda: 25,
  zaKazde100m: 4,
  tytul: { pl: 'Ktoś widział…', en: 'Someone saw…' },
  tresc: {
    pl: 'Mieszkańcy skarżą się na kłopot: {scenka} – niedaleko ulicy {miejsce}. Zajrzyj tam, zrób porządek i zgłoś się po zapłatę: {zleca}.',
    en: 'Locals complain about trouble: {scenka} – not far from {miejsce}. Take a look, sort it out and collect your pay at {zleca}.',
  },
  cel: { pl: 'Sprawdź kłopot przy ulicy {miejsce}', en: 'Check the trouble by {miejsce}' },
  koniec: { pl: 'Dziękujemy. Tak trzymać!', en: 'Thank you. Keep it up!' },
};
