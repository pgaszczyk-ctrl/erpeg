import type { Txt } from '../i18n';

// The newsboy (gazeciarz, owner 11 Oct 2026): in every town, more of them in bigger towns. He stands on
// a street corner, shouts and turns to the hero. A talk opens a short dialog first (read the paper,
// help deliver papers – every few newsboys –, goodbye). The „Kurier Parowy” / „The Steam Courier”:
//   • front page – news the owner writes in the admin panel (new quests, special tasks; RPC
//     kurier_wiesci, table kurier_wiesci, both languages) + the reporter's errand,
//   • „Ludzie” – daily rankings (RPC kurier_wydanie),
//   • „Z warsztatu” – what changed in the game and what is planned (NOWOSCI / PLANY below),
//   • a letter to the editors (RPC order_quest → quest_orders; untrusted player text, ideas only).
// Every text is two-language ({ pl, en }, read with tr() when shown – the language can change at login).

export const GAZETA = {
  tytul: { pl: 'Kurier Parowy', en: 'The Steam Courier' } as Txt,
  podtytul: { pl: 'Gazeta codzienna dla wszystkich exp-lorerów', en: 'The daily paper for every exp-lorer' } as Txt,
  /** How many newsboys a 1 km square gets, by how many places (shops, offices, temples…) it has. */
  ilu: [
    { miejsc: 60, ile: 3 },
    { miejsc: 25, ile: 2 },
    { miejsc: 6, ile: 1 },
  ],
  /** Their look: the artist's newsboy trial v2 (order 32: standing frames; they stand on a corner – owner OK). */
  wyglad: 'hd-gazeciarz',
  /** Masthead pictures per language (artist, 32-G003); a language without one gets a typeset masthead. */
  winieta: { pl: 'gazeta/winieta_poziomy.png', en: null } as Record<'pl' | 'en', string | null>, // EN + phone versions ordered: 32-P004
  imiona: [
    { pl: 'Gazeciarz Felek', en: 'Newsboy Felek' }, { pl: 'Gazeciarz Józek', en: 'Newsboy Józek' },
    { pl: 'Gazeciarz Staś', en: 'Newsboy Staś' }, { pl: 'Gazeciarz Kazio', en: 'Newsboy Kazio' },
    { pl: 'Gazeciarka Mania', en: 'Newsgirl Mania' }, { pl: 'Gazeciarka Zocha', en: 'Newsgirl Zocha' },
    { pl: 'Gazeciarz Tadzio', en: 'Newsboy Tadzio' }, { pl: 'Gazeciarka Hela', en: 'Newsgirl Hela' },
  ] as Txt[],
  okrzyki: [
    { pl: 'Nadzwyczajne wydanie! Nadzwyczajne wydanie!', en: 'Extra! Extra! Read all about it!' },
    { pl: 'Kurier Parowy! Najświeższe wieści!', en: 'The Steam Courier! Hot off the press!' },
    { pl: 'Smoki nad miastem? Czytajcie w Kurierze!', en: 'Dragons over the town? Read it in the Courier!' },
    { pl: 'Gazeta, gazeta! Kto chce gazetę?', en: 'Paper, paper! Who wants a paper?' },
    { pl: 'Nowe zadania dla śmiałków! Tylko w Kurierze!', en: 'New quests for the brave! Only in the Courier!' },
  ] as Txt[],
  /** Longest letter to the editors. */
  maksListu: 500,
};

/** The talk with a newsboy, before the paper. */
export const ROZMOWA = {
  czytaj: { pl: '📰 Poproszę Kuriera', en: '📰 A Courier, please' } as Txt,
  roznos: { pl: '🗞 Pomogę roznosić gazety', en: '🗞 I can help deliver papers' } as Txt,
  jakIdzie: { pl: '🗞 Jak tam roznoszenie?', en: '🗞 About the deliveries…' } as Txt,
  pa: { pl: '👋 Do widzenia', en: '👋 Goodbye' } as Txt,
  /** Said while the delivery is in progress. {ulica} {zostalo} */
  wToku: {
    pl: 'Jeszcze {zostalo} domów – {ulica}! Wsuń gazetę w drzwi albo do skrzynki – wystarczy podejść pod adres.',
    en: '{zostalo} more houses on {ulica}! Slip a paper under the door or into the box – just walk up to the address.',
  } as Txt,
  zrobione: { pl: 'Dzięki za pomoc! Dziś już wszystko rozniesione.', en: 'Thanks for the help! Everything is delivered for today.' } as Txt,
};

/**
 * Delivering papers (owner, 11 Oct 2026): every few newsboys ask for help – and not always the same way
 * („roznoszenie musi być różnorodne”): a street round nearby, a long round a kilometre or more away, or one
 * very important client a few kilometres off whom the newsboy forgot. `waga` = how often each kind comes.
 */
export const ROZNOSZENIE = {
  /** Which newsboys ask: one in `co` (by id). */
  co: 3,
  monetNaDom: 6,
  expNaDom: 10,
  /** Extra pay for the walk to the street / client. */
  monetNaKm: 25,
  expNaKm: 45,
  warianty: {
    /** A street near the newsboy. */
    blisko: { waga: 0.5, odM: 0, doM: 700, min: 3, max: 6 },
    /** A whole street in another part of town. */
    daleko: { waga: 0.3, odM: 800, doM: 1600, min: 6, max: 10 },
    /** One forgotten, very important subscriber far away (one address). */
    klient: { waga: 0.2, odM: 2200, doM: 3800 },
  },
  tytul: { pl: 'Roznoszenie gazet – {ulica}', en: 'Paper round – {ulica}' } as Txt,
  opis: {
    pl: 'Nie nadążam! Zanieś Kuriera do {ile} domów – {ulica}. Wystarczy podejść pod adres – gazetę wsuniesz w drzwi. Za ostatni dom od razu dostaniesz zapłatę.',
    en: 'I can’t keep up! Take the Courier to {ile} houses on {ulica}. Just walk up to each address and slip the paper under the door. You get paid at the last house.',
  } as Txt,
  tytulDaleko: { pl: 'Wielka runda – {ulica}', en: 'The big round – {ulica}' } as Txt,
  opisDaleko: {
    pl: 'Mamy kłopot w innej dzielnicy – {ulica}, jakieś {km} drogi stąd! Chłopak, który tam roznosi gazety, rozchorował się, a czeka {ile} prenumeratorów. Weźmiesz całą torbę? Zapłacę jak za dwóch.',
    en: 'The boy who delivers on {ulica} is sick in bed, and it’s a fair walk from here – about {km} away! {ile} subscribers are waiting. Will you take the whole bag? I’ll pay you double.',
  } as Txt,
  cel: { pl: 'Roznieś gazety: {ulica}', en: 'Deliver papers: {ulica}' } as Txt,
  dom: { pl: 'Tu mieszkają prenumeratorzy Kuriera. Wsunąć gazetę w szparę drzwi?', en: 'Courier subscribers live here. Slip a paper under the door?' } as Txt,
  przycisk: { pl: '🗞 Doręcz gazetę', en: '🗞 Deliver the paper' } as Txt,
  koniec: { pl: 'Ostatnia gazeta doręczona! Gazeciarz będzie zachwycony – zapłata już w sakiewce.', en: 'The last paper is delivered! The newsboy will be delighted – your pay is in your purse.' } as Txt,
  /** The forgotten client: {kto} (name with title), {adres}, {km}. */
  klienci: [
    { pl: 'pan mecenas Wiktor Zębaty', en: 'Counsellor Wiktor Zębaty' },
    { pl: 'pani radczyni Aurelia Mosiądz', en: 'Councillor Aurelia Mosiądz' },
    { pl: 'profesor astronomii Teodor Lunetka', en: 'Professor of astronomy Teodor Lunetka' },
    { pl: 'kapitan sterowca Bronisław Para', en: 'Airship captain Bronisław Para' },
    { pl: 'dyrektor fabryki zegarów Hipolit Tryb', en: 'Clock factory director Hipolit Tryb' },
    { pl: 'hrabina Eleonora Manometr', en: 'Countess Eleonora Manometr' },
  ] as Txt[],
  tytulKlient: { pl: 'Pilna gazeta: {adres}', en: 'Urgent paper: {adres}' } as Txt,
  opisKlient: {
    pl: 'O nie, zapomniałem! {kto} zawsze dostaje pierwszy egzemplarz, jeszcze ciepły z drukarni. Mieszka pod adresem {adres} – to jakieś {km} drogi stąd. Jeśli gazeta nie dotrze, redakcja mnie zwolni! Pobiegniesz? Płaci sowicie.',
    en: 'Oh no, I forgot! {kto} always gets the very first copy, still warm from the press. The address is {adres} – about {km} from here. If it doesn’t arrive, the editors will sack me! Will you run? They pay handsomely.',
  } as Txt,
  celKlient: { pl: 'Zanieś gazetę: {adres}', en: 'Deliver the paper: {adres}' } as Txt,
  koniecKlient: {
    pl: '{kto} odbiera Kuriera: „Nareszcie! Bez porannej gazety nie ruszam się z domu.” Dostajesz sowity napiwek.',
    en: '{kto} takes the Courier: “At last! I never leave the house without my morning paper.” You get a generous tip.',
  } as Txt,
};

/** The reporter's errand: go to a place in town and write a note there (finishes on the spot). */
export const REPORTAZ = {
  /**
   * Where a reporter's errand may send the hero (owner, 12 Oct 2026: never a random business – „restauracja Lwów” –
   * the paper's business mentions are for paid partnerships later): only these public places, or a plain house address.
   */
  miejsca: ['library', 'school', 'university'] as string[],
  /** Share of errands that go to a plain address even when such a place is in range. */
  adres: 0.5,
  odM: 250,
  doM: 1100,
  monetNaKm: 30,
  minMonet: 15,
  expNaKm: 60,
  minExp: 25,
  cel: { pl: 'Spisz notatkę: {cel}', en: 'Write a note: {cel}' },
  // Losujemy cały temat. Jeśli ma dwa zakończenia, gracz wybiera treść notatki na miejscu.
  tematy: [
    {
      tytul: { pl: 'Kolorowa para · {cel}', en: 'Coloured steam · {cel}' },
      opis: { pl: 'Podobno z kanału bucha fioletowa para. Sprawdzisz, skąd się bierze? Na kartce mam tylko adres: {cel}.', en: 'We’ve had reports of purple steam rising from a drain. Can you find out where it comes from? All I have is an address: {cel}.' },
      koniec: { pl: 'Z kratki unosi się para. Tuż obok farbiarz wylewa do rynsztoka resztę barwnika. Po chwili para z fioletowej robi się zielona.', en: 'Steam rises through the grate. A dyer tips the last of his dye into the gutter. A moment later the steam turns from purple to green.' },
    },
    {
      tytul: { pl: 'Zamienione szyldy · {cel}', en: 'Swapped signs · {cel}' },
      opis: { pl: 'Ktoś nocą pozamieniał szyldy. Mieszkańcy winią chochliki. Sprawdź, czy ktoś je widział. Zacznij tutaj: {cel}.', en: 'Someone swapped the signs overnight. The neighbours blame the imps. Find out if anyone saw them. Start here: {cel}.' },
      koniec: { pl: 'Dozorca widział, jak chochliki zdejmowały szyldy. „Pierwszy powiesiły na swoim miejscu. A potem jeden drugiemu zaczął podawać na chybił trafił”.', en: 'The caretaker saw the imps taking down the signs. “The first one went back in the right place. Then they just started handing them to each other at random.”' },
    },
    {
      tytul: { pl: 'Smok w kałuży · {cel}', en: 'A dragon in a puddle · {cel}' },
      opis: { pl: 'Dziewczynka napisała do nas, że widziała w kałuży odbicie smoka. Sprawdzisz, co tam się stało? Podała ten adres: {cel}.', en: 'A girl wrote to us saying she saw a dragon reflected in a puddle. Can you find out what happened? Here’s the address she gave us: {cel}.' },
      scena: { pl: 'W kałuży kołysze się smok. Podnosisz głowę. Nad drzwiami skrzypi blaszany szyld.\n„Tego też widziałam” – mówi dziewczynka. „Tylko że tamten poleciał w drugą stronę”.', en: 'A dragon sways in the puddle. You look up. A tin sign creaks above the door.\n“I saw that one too,” says the girl. “But the other one flew the opposite way.”' },
      opcje: [
        {
          id: 'szyld',
          tekst: { pl: 'Opisz szyld', en: 'Describe the sign' },
          wynik: { pl: 'W kałuży odbija się blaszany smok z szyldu nad drzwiami. Kiedy mocniej zawieje, smok nawet macha skrzydłami.', en: 'The puddle reflects the tin dragon on the sign above the door. In a strong wind it even flaps its wings.' },
        },
        {
          id: 'dziewczynka',
          tekst: { pl: 'Przytocz słowa dziewczynki', en: 'Quote the girl' },
          wynik: { pl: 'Na szyldzie jest jeden smok. Dziewczynka, która przyglądała się kałuży, widziała dwa. „Tamten poleciał w drugą stronę” – opowiada.', en: 'There’s one dragon on the sign. The girl watching the puddle saw two. “The other one flew the opposite way,” she says.' },
        },
      ],
    },
    {
      tytul: { pl: 'Próba maszyny parowej · {cel}', en: 'Steam engine trial · {cel}' },
      opis: { pl: 'Dziś pierwszy pokaz nowej maszyny parowej. Konstruktor przysłał nam adres, ale ani słowa o tym, do czego służy. Zajrzyj tam i napisz, co udało ci się ustalić. Adres: {cel}.', en: 'A new steam engine goes on show today. The inventor sent us the address but didn’t say what it does. Go and take a look, then write up what you find. Address: {cel}.' },
      koniec: { pl: 'Maszyna zamiata bruk. Za pierwszym przejazdem zebrała pół worka liści. Za drugim trzeba było wyciągać ze szczotki fartuch konstruktora.', en: 'The machine sweeps the street. On the first pass it picked up half a sack of leaves. On the second, someone had to pull the inventor’s apron out of the brush.' },
    },
  ],
};

/** Every label of the paper itself. */
export const STRONY = {
  wiesci: { pl: 'Wieści', en: 'News' } as Txt,
  ludzie: { pl: 'Ludzie', en: 'People' } as Txt,
  warsztat: { pl: 'Z warsztatu', en: 'Workshop' } as Txt,
  zlecenie: { pl: 'Zlecenie', en: 'Assignment' } as Txt,
  list: { pl: 'Do redakcji', en: 'Letters' } as Txt,
  lamiglowka: { pl: 'Łamigłówka', en: 'Puzzle' } as Txt,
  zamknij: { pl: 'Złóż gazetę', en: 'Fold the paper' } as Txt,
  sprzedaje: { pl: 'Sprzedaje: {kto}', en: 'Sold by {kto}' } as Txt,
  okolica: { pl: 'okolica', en: 'hereabouts' } as Txt,
  // Front page
  wiesciTytul: { pl: 'Z pierwszej strony', en: 'Front page' } as Txt,
  wiesciPusto: { pl: 'Dziś redakcja nie ma nowych wieści o zadaniach w tej okolicy. Zajrzyj jutro – albo poczytaj, co słychać w warsztacie gry!', en: 'No quest news for these parts today. Look again tomorrow – or read what’s new in the game’s workshop!' } as Txt,
  wczytuje: { pl: 'Gazeciarz wyciąga z torby najświeższe wydanie…', en: 'The newsboy pulls the latest edition from his bag…' } as Txt,
  rodzaj: {
    zadanie: { pl: 'Nowe zadanie', en: 'New quest' },
    specjalne: { pl: 'Zadanie specjalne', en: 'Special task' },
    wiesc: { pl: 'Wieści', en: 'News' },
  } as Record<string, Txt>,
  gdzie: { pl: 'Gdzie: {miejsce}', en: 'Where: {miejsce}' } as Txt,
  // Workshop
  warsztatNowe: { pl: 'Co nowego w grze', en: 'What’s new in the game' } as Txt,
  warsztatPlany: { pl: 'Redakcja zdradza plany', en: 'The editors reveal their plans' } as Txt,
  planyUwaga: { pl: 'Plany mogą się zmienić – piszcie do redakcji, co chcielibyście zobaczyć!', en: 'Plans may change – write to the editors about what you’d like to see!' } as Txt,
  // Assignment
  zlecenieTytul: { pl: 'Zlecenie dla reportera', en: 'An assignment for a reporter' } as Txt,
  zlecenieBrak: { pl: 'Dziś redakcja nie ma dla ciebie zlecenia w tej okolicy. Zajrzyj do innego gazeciarza.', en: 'The editors have no assignment for you around here today. Try another newsboy.' } as Txt,
  wez: { pl: 'Biorę zlecenie', en: 'Take the assignment' } as Txt,
  wziete: { pl: 'To zlecenie już masz – strzałka pokaże ci drogę.', en: 'You already have this assignment – the arrow shows the way.' } as Txt,
  pelno: { pl: 'Masz już komplet zadań. Skończ któreś i wróć po to zlecenie.', en: 'Your quest log is full. Finish one and come back for this.' } as Txt,
  zrobione: { pl: 'To zlecenie już wykonane. Dziękujemy!', en: 'This assignment is done. Thank you!' } as Txt,
  // Letters
  listTytul: { pl: 'List do redakcji', en: 'A letter to the editors' } as Txt,
  listOpis: { pl: 'Opisz przygodę, którą chcesz przeżyć, miejsce, które warto pokazać w grze, albo pomysł na zadanie. Redakcja czyta każdy list – najlepsze trafią do gry!', en: 'Describe an adventure you’d like to have, a place worth showing in the game, or an idea for a quest. The editors read every letter – the best ones make it into the game!' } as Txt,
  listPoczatek: { pl: 'Szanowna Redakcjo…', en: 'Dear Editors…' } as Txt,
  wyslij: { pl: 'Wyślij list', en: 'Send the letter' } as Txt,
  zaKrotki: { pl: 'Napisz choć kilka słów.', en: 'Write at least a few words.' } as Txt,
  wysylam: { pl: 'Gazeciarz zanosi list do redakcji…', en: 'The newsboy runs the letter to the editors…' } as Txt,
  wyslany: { pl: 'Dziękujemy! List trafił do redakcji.', en: 'Thank you! Your letter reached the editors.' } as Txt,
  limit: { pl: 'Redakcja ma dziś od ciebie dość listów – spróbuj za godzinę.', en: 'The editors have enough letters from you for now – try again in an hour.' } as Txt,
  blad: { pl: 'Nie udało się wysłać (brak internetu?). Spróbuj jeszcze raz.', en: 'Couldn’t send it (no internet?). Try again.' } as Txt,
};

/** „Łamigłówka dnia” (src/lamiglowki.ts, src/ui/lamiglowka.ts): one kind a day for everyone, the puzzle by the
 *  character's difficulty level. The reward isn't told up front (owner's rule, 7 Oct 2026). */
export const LAMIGLOWKA = {
  nagrodaExp: 100,
  tytul: { pl: 'Łamigłówka dnia', en: 'Puzzle of the day' } as Txt,
  nazwy: {
    sudoku: { pl: 'Sudoku 6×6', en: 'Sudoku 6×6' },
    kakuro: { pl: 'Kakuro', en: 'Kakuro' },
    krzyzowka: { pl: 'Matematyczna krzyżówka', en: 'Number crossword' },
    trasa: { pl: 'Najkrótsza trasa', en: 'The shortest route' },
    krolowe: { pl: 'Królowe', en: 'Queens' },
  } as Record<string, Txt>,
  zasady: {
    sudoku: { pl: 'Wpisz cyfry od 1 do 6 tak, by w każdym wierszu, każdej kolumnie i każdym prostokącie 3×2 każda cyfra była dokładnie raz.', en: 'Fill in digits 1 to 6 so that every row, every column and every 3×2 box holds each digit exactly once.' },
    kakuro: { pl: 'W białe pola wpisz cyfry od 1 do 9. Liczba nad ukośną kreską to suma cyfr w prawo, liczba pod nią – suma cyfr w dół. W jednym ciągu cyfry nie mogą się powtarzać.', en: 'Fill the white cells with digits 1 to 9. The number above the slash is the sum of the digits to the right, the one below it – of the digits downwards. No digit repeats within one run.' },
    krzyzowka: { pl: 'W puste pola wpisz liczby lub znaki działań. Wiersze czytamy od lewej, kolumny z góry. Liczymy jak w szkole: najpierw mnożenie i dzielenie, potem dodawanie i odejmowanie.', en: 'Fill the empty cells with numbers or operation signs. Rows read from the left, columns from the top. Work it out like at school: multiplication and division first, then addition and subtraction.' },
    trasa: { pl: 'Każda liczba to metry. Wyznacz drogę od startu w lewym dolnym rogu do mety w prawym górnym, krok po kroku w bok, w górę lub w dół, tak by suma metrów była najmniejsza. Dotknij pola obok końca trasy, by ją przedłużyć; dotknij pola na trasie, by ją do niego skrócić.', en: 'Every number is metres. Find the way from the start in the bottom-left corner to the finish in the top-right one, step by step sideways, up or down, so that the metres add up to the least. Tap a cell next to the end of the route to extend it; tap a cell on the route to cut it back there.' },
    krolowe: { pl: 'Postaw po jednej królowej ♛ w każdym wierszu, każdej kolumnie i każdym kolorowym obszarze. Królowe nie mogą się stykać – nawet rogami. Dotknij pola raz, by postawić krzyżyk (tu nie ma królowej), drugi raz – królową, trzeci – by wyczyścić.', en: 'Place one queen ♛ in every row, every column and every coloured area. Queens may not touch – not even at the corners. Tap a cell once to mark a cross (no queen here), twice for a queen, a third time to clear it.' },
  } as Record<string, Txt>,
  zasadyTytul: { pl: 'Zasady', en: 'Rules' } as Txt,
  poziom: { pl: 'Trudność: {poziom}', en: 'Difficulty: {poziom}' } as Txt,
  sprawdz: { pl: 'Sprawdź', en: 'Check' } as Txt,
  wyczysc: { pl: 'Od nowa', en: 'Start over' } as Txt,
  niePelne: { pl: 'Jeszcze nie wszystkie pola są wypełnione.', en: 'Not every cell is filled in yet.' } as Txt,
  malo: { pl: 'Postaw wszystkie {n} królowe.', en: 'Place all {n} queens.' } as Txt,
  zle: { pl: 'Coś się nie zgadza… Popatrz jeszcze raz!', en: 'Something doesn’t add up… Take another look!' } as Txt,
  dlugosc: { pl: 'Twoja trasa: {m}', en: 'Your route: {m}' } as Txt,
  krotsza: { pl: 'Dotarłeś na metę ({m}), ale da się krócej!', en: 'You reached the finish ({m}), but there’s a shorter way!' } as Txt,
  brawo: { pl: 'Brawo! Łamigłówka rozwiązana. +{exp} EXP', en: 'Well done! Puzzle solved. +{exp} EXP' } as Txt,
  juz: { pl: 'Dzisiejsza łamigłówka rozwiązana – jutro w Kurierze nowa!', en: 'Today’s puzzle is solved – a new one in tomorrow’s Courier!' } as Txt,
  start: { pl: 'Start', en: 'Start' } as Txt,
  meta: { pl: 'Meta', en: 'Finish' } as Txt,
  stopka: { pl: 'Codziennie nowa łamigłówka – ta sama dla wszystkich graczy na tym samym poziomie trudności.', en: 'A new puzzle every day – the same for every player on the same difficulty level.' } as Txt,
};

/** „Ludzie” – the daily rankings (RPC kurier_wydanie; test characters never appear). */
export const RANKINGI = {
  tytul: { pl: 'Ludzie z naszych łamów', en: 'People in the news' } as Txt,
  wczoraj: { pl: 'Wydanie z {dzien}: kto wędrował najdalej i kto dokonał rzeczy wielkich.', en: 'Edition of {dzien}: who walked the farthest and who did great things.' } as Txt,
  dzis: { pl: 'Pierwsze wydanie rankingów – redakcja liczy na bieżąco, co dzieje się dzisiaj.', en: 'The first edition of the rankings – the editors count today’s deeds as they happen.' } as Txt,
  brak: { pl: 'Dziś gazeciarz nie dostał rankingów z drukarni (brak połączenia?). Zajrzyj później.', en: 'The rankings didn’t arrive from the printers today (no connection?). Look again later.' } as Txt,
  pusto: { pl: 'Tu wczoraj było cicho – może ty trafisz do jutrzejszego wydania?', en: 'All quiet here yesterday – maybe you’ll make tomorrow’s edition?' } as Txt,
  km: { pl: 'Najdalej wędrowali', en: 'Farthest walkers' } as Txt,
  wybitne: { pl: 'Wybitne osiągnięcia', en: 'Outstanding deeds' } as Txt,
  swiat: { pl: 'Świat', en: 'World' } as Txt,
  gratulacje: { pl: 'Gratulacje od redakcji!', en: 'Congratulations from the editors!' } as Txt,
  moje: { pl: 'Wczoraj do twojej Księgi osiągnięć trafiła nowa pieczęć: {odznaki}. Kurier Parowy pisze o tobie!', en: 'Yesterday a new seal joined your Book of Deeds: {odznaki}. The Steam Courier writes about you!' } as Txt,
  mojeDzis: { pl: 'Dziś do twojej Księgi osiągnięć trafiła nowa pieczęć: {odznaki}. Kurier Parowy pisze o tobie!', en: 'Today a new seal joined your Book of Deeds: {odznaki}. The Steam Courier writes about you!' } as Txt,
  mojeKm: { pl: 'Czas w drodze tego dnia: {km}.', en: 'Time on the road that day: {km}.' } as Txt,
  stopka: { pl: 'Rankingi drukujemy codziennie o północy. Liczy się czas w drodze pieszo i pieczęcie z Księgi osiągnięć.', en: 'Rankings are printed every midnight. Time on the road on foot and seals from the Book of Deeds count.' } as Txt,
};

export interface Wiesc {
  data: string;
  tytul: Txt;
  tresc: Txt;
}

/** „Co nowego” – newest first. Written for players, short and without jargon. Update with each release. */
export const NOWOSCI: Wiesc[] = [
  {
    data: '23.12.2026', tytul: { pl: 'Zejdź za nimi pod ziemię', en: 'Follow them underground' },
    tresc: { pl: 'Na ulicy walczysz z dwiema grupami. Reszta ucieka do kanału, nory, tunelu, jamy albo meliny i tam na ciebie czeka. Wszystkie podziemia mają nowe ściany i podłogi, a z jaskini wychodzisz po linie przez dziurę w stropie.', en: 'On the street you fight two groups. The rest flee into a sewer, burrow, tunnel, den or hideout and wait for you there. Every underground has new walls and floors, and you leave a cave by a rope through a hole in the roof.' },
  },
  {
    data: '23.12.2026', tytul: { pl: 'Plecak tylko na przedmioty', en: 'The backpack is for items only' },
    tresc: { pl: 'Owoce, drewno, grzyby, kamienie i mikstury nie zajmują już plecaka. W Kufrze i u kupca mają osobną zakładkę Zbiory, a kły, skóry i rudy zakładkę Trofea. W jednej kratce mieści się 99 sztuk, reszta trafia do następnej. Kupcowi możesz teraz sprzedać kilka rodzajów naraz, a gdy coś jest potrzebne do zadania, ostrzeże cię przed sprzedażą.', en: 'Fruit, wood, mushrooms, stones and potions no longer take up your backpack. In the Trunk and at the merchant’s they have their own Harvest tab, while fangs, hides and ores go to Trophies. A cell holds 99 pieces and the rest goes into the next one. You can now sell several kinds at once, and the merchant warns you when a quest still needs something.' },
  },
  {
    data: '23.12.2026', tytul: { pl: 'Nowa mapa', en: 'A new map' },
    tresc: { pl: 'Mapa ma trzy widoki: dzielnicę, okolicę i świat. Pokazuje tylko to, co znasz: miejsca, w których byłeś, i te przepisane z cudzej mapy. Podaje nazwy ulic, a przełącznikami obok wybierasz, które miejsca widać. Dotknij pustego miejsca, żeby postawić własną gwiazdkę i ją nazwać. Dotknij ikony i wybierz „Prowadź”, a strzałka pokaże drogę. Na miejscu cel sam zaświeci. Godzinę po zachodzie słońca mapa robi się ciemna, a o wschodzie znów jasna.', en: 'The map has three views: the district, the region and the world. It shows only what you know: places you have been to and those copied from somebody’s map. It names the streets, and the switches beside it choose which places to see. Tap an empty spot to put your own star there and name it. Tap an icon and choose “Guide me”, and an arrow shows the way. When you get there, the place itself lights up. An hour after sunset the map turns dark, and at sunrise it is light again.' },
  },
  {
    data: '22.12.2026', tytul: { pl: 'Walka z oddechem', en: 'Mind your breath' },
    tresc: { pl: 'Cios mieczem idzie tam, gdzie idziesz, a stojąc sam wybierasz kierunek. Każdy atak męczy. Gdy zabraknie sił albo many, łapie cię zadyszka: przystajesz i przez chwilę nie walczysz. Wrogowie celują dłużej, więc uciekaj unikiem, a nie bieganiem w kółko. Żelazne zbroje wymagają krzepy, a metal przeszkadza w czarach. Dla magów są trzy nowe płaszcze w bibliotekach, dla łuczników kaftan łowcy w sklepach. Strzała nie zabija już fartem za jednym razem, ale może trafić krytycznie, 2,5 raza mocniej. Szansa rośnie z wprawą i lekkim strojem. Ciężkie młoty i topory miażdżą: czasem zabierają od razu część życia, nawet bossowi. Za to bossowie mają go teraz więcej. W drużynie działa to tak samo.', en: 'A sword blow goes the way you walk, and standing still you choose the direction. Every attack tires you. When stamina or mana runs out you lose your breath: you stop and cannot fight for a moment. Enemies track you longer, so dodge instead of running in circles. Iron armour needs Strength, and metal gets in the way of spells. Mages will find three new cloaks in libraries, archers a hunter’s jerkin in shops. Arrows no longer win by a lucky instant kill, but they can land a critical hit 2.5 times as hard. The chance grows with practice and light gear. Heavy hammers and axes crush: now and then they take a share of life at once, even from a boss. In return, bosses now have more of it. It works the same in a party.' },
  },
  {
    data: '22.12.2026', tytul: { pl: 'Kolor to magia, gwiazdki to jakość', en: 'Colour is magic, stars are quality' },
    tresc: { pl: 'Jakość broni i pancerza pokazują teraz gwiazdki, od jednej do pięciu. Kolor zostaje dla magii: biały sprzęt jest zwykły, niebieski ma magiczną właściwość, a złoty jest jedyny w swoim rodzaju. Siła Twoich rzeczy się nie zmieniła. Excalibur nazywa się teraz Excaliboo i podobno mieszka w nim duch.', en: 'Stars, one to five, now show the quality of weapons and armour. Colour is kept for magic: white gear is ordinary, blue has a magical property and gold is one of a kind. Your things are as strong as before. Excalibur is now called Excaliboo, and they say a ghost lives in it.' },
  },
  {
    data: '07.12.2026', tytul: { pl: 'Rozmowy pisane na żywo', en: 'Talks written as you watch' },
    tresc: { pl: 'Rozmowy i zadania pojawiają się litera po literze. Dotknięcie pokazuje od razu cały akapit, a odpowiedzi czekają, aż przeczytasz wszystko. Tempo zmienisz w Ustawieniach (wolno, normalnie, szybko, od razu). Przy tworzeniu postaci wariant przygody wybierasz z dużych kart – przesuń palcem albo użyj strzałek.', en: 'Talks and quests now appear letter by letter. A tap shows the whole paragraph at once, and the answers wait until you have read it all. Change the pace in Settings (slow, normal, fast, instant). When you create a character, pick the adventure mode from big cards – swipe or use the arrow keys.' },
  },
  {
    data: '29.11.2026', tytul: { pl: 'Więcej miejsca na telefonie', en: 'More room on phones' },
    tresc: { pl: 'Na małych telefonach trzymanych poziomo przyciski zajmują dużo mniej miejsca. Atak stoi w prawym dolnym rogu, a reszta ciasno wokół niego. „Akcja” pojawia się tylko obok kogoś lub czegoś, „Lecz” tylko gdy jesteś ranny. Nazwa miasta i pogoda wysuwają się na chwilę, gdy się zmienią, a zadanie to kółko z liczbą – dotknij, żeby otworzyć dziennik. Widok startuje trochę bliżej.', en: 'On small phones held sideways the buttons take far less room. Attack sits in the bottom-right corner with the rest close around it. “Act” appears only next to someone or something, “Heal” only when you are hurt. The town and weather slide out for a moment when they change, and the quest is a numbered dot – tap it to open the journal. The view starts a little closer.' },
  },
  {
    data: '29.11.2026', tytul: { pl: 'Mikstury zamiast serduszek', en: 'Potions instead of hearts' },
    tresc: { pl: 'Pokonane stwory nie gubią już serduszek – czasem zostawiają miksturę leczenia. Mikstura kosztuje teraz u alchemika 200 złota, a na jednym miejscu w plecaku mieści się ich 99 (miejsc możesz zająć ile chcesz). Planuj wyprawy z zapasem!', en: 'Defeated creatures no longer drop hearts – now and then they leave a healing potion. An alchemist now asks 200 gold for one, and 99 of them fit in one backpack slot (use as many slots as you like). Plan your hunts with a supply!' },
  },
  {
    data: '24.11.2026', tytul: { pl: 'Muzyka na powitanie', en: 'A welcome tune' },
    tresc: { pl: 'Od otwarcia gry do pokazania mapy gra nowy utwór „Brassbound Horizons”, który płynnie przechodzi w muzykę świata. Przeglądarki puszczają dźwięk dopiero po pierwszym dotknięciu ekranu albo klawiszu.', en: 'From opening the game until the map appears, a new piece, “Brassbound Horizons”, plays and fades smoothly into the world’s music. Browsers allow sound only after the first tap or key press.' },
  },
  {
    data: '21.11.2026', tytul: { pl: 'Drogowskazy niebezpieczeństwa', en: 'Danger signposts' },
    tresc: { pl: 'Na dużych skrzyżowaniach i rondach w miastach stoją drewniane drogowskazy z niedbale namalowanym stworem i strzałką do najbliższego obozu potworów – z odległością i kierunkiem. Podejdź, przeczytaj i każ strzałce prowadzić. Bohater w biegu macha też rękami.', en: 'Big crossings and roundabouts in towns now have wooden signposts with a hastily painted creature and an arrow to the nearest monster camp – with the distance and direction. Walk up, read it and let the arrow guide you. The running hero now swings his arms too.' },
  },
  {
    data: '21.11.2026', tytul: { pl: 'Żywsza walka i ruch', en: 'Livelier fights and movement' },
    tresc: { pl: 'Bohater tnie mieczem na trzy sposoby – z prawej, z lewej i znad głowy – a ostrze zostawia w powietrzu smugę. Trafienia sypią iskrami, potwory odchylają się od ciosu, a pokonane rozsypują się w kurz, kości albo iskierki. Mocne ciosy i krytyki mają większe gwiazdki i krótki wstrząs, rany bohatera to czerwone liczby. Nowe odgłosy trafień i kroków zależnie od podłoża. Bohater biegnie pochylony, rusza i hamuje płynnie, wzbija kurz, a kamera wysuwa się w stronę marszu. Potwory zapowiadają atak cieniem na ziemi zamiast czerwonych pól, a w lochach kamera trzyma bohatera na środku.', en: 'The hero swings the sword three ways – from the right, from the left and overhead – and the blade leaves a trail. Hits throw sparks, monsters reel from blows and fall apart into dust, bones or sparkles. Strong blows and criticals get bigger stars and a short shake, the hero’s wounds show as red numbers. New hit and footstep sounds by the ground. The hero runs leaning forward, starts and stops smoothly, kicks up dust, and the camera looks ahead. Monsters announce attacks with a shadow on the ground instead of red areas, and in dungeons the camera keeps the hero centred.' },
  },
  {
    data: '21.11.2026', tytul: { pl: 'Stałe siedliska potworów', en: 'Monster settlements' },
    tresc: { pl: 'Z dala od miast powstały stałe obozy bandytów: od małej czujki po wielką twierdzę z palisadą, wieżami, namiotami, ogniskami, garami i rożnami, a czasem z wejściem do jaskini pełnej potworów. Kształt schronień zależy od kraju – szałasy, jurty, chaty albo wełniane namioty. Są też rumowiska głazów z wilkami i wargami oraz bagna z błotem, które spowalnia. Herszt pokonany wraca dopiero po kilku godzinach.', en: 'Far from towns there are now permanent bandit camps: from a small lookout to a great fortress with a palisade, towers, tents, campfires, cauldrons and roasts, sometimes with a cave full of monsters. Shelters depend on the country – brush huts, yurts, round huts or wool tents. There are also boulder fields with wolves and wargs, and swamps with slowing mud. A defeated chief comes back only after a few hours.' },
  },
  {
    data: '20.11.2026', tytul: { pl: 'Mosiądz, dzwonnice i bluszcz', en: 'Brass, belfries and ivy' },
    tresc: { pl: 'Dachy ratuszy, bibliotek i uczelni bywają mosiężne, miedziane albo patynowane, z lukarnami i mosiężną listwą. Szkoły mają drewniane dzwonnice z dzwonem, niektóre domy okrągłe wieżyczki, stare mury porasta bluszcz, a na dachach bloków stoją drewniane zbiorniki na wodę, świetliki i kominki. Wieże przechylają się teraz tak jak ściany.', en: 'Town hall, library and university roofs are brass, copper or green with patina, with dormers and a brass ridge. Schools have wooden belfries with a bell, some houses round turrets, ivy climbs old walls, and tower-block roofs carry wooden water tanks, skylights and stacks. Towers now lean like the walls.' },
  },
  {
    data: '20.11.2026', tytul: { pl: 'Para i mosiądz na dachach', en: 'Steam and brass on the roofs' },
    tresc: { pl: 'Nowe dachy dostały steampunkowe detale: hale dworców mają mosiężne żebra i dymiące wyloty, fabryczne kominy buchają parą, mansardy mają okrągłe lukarny w mosiężnych ramach, obserwatoria wysuwają lunety, ratusze mają parowe gwizdki, maszty iskrzą cewką, a w ogródkach na dachach stoją parowe fontanny.', en: 'The new roofs got steampunk details: station halls have brass ribs and steaming vents, factory chimneys puff steam, mansards have round brass-framed dormers, observatories poke out telescopes, town halls have steam whistles, masts crackle with their coil and roof gardens have steam fountains.' },
  },
  {
    data: '20.11.2026', tytul: { pl: 'Szklane hale i zielone dachy', en: 'Glass halls and green roofs' },
    tresc: { pl: 'Dworce kolejowe dostały szklane, łukowe hale na żelaznych żebrach, część bloków ma na dachu ogródek z krzewami i ścieżkami, kamienice z mansardą okrągłą wieżyczkę na narożniku, a fabryczne hale ceglany komin. Ozdoby na ścianach są teraz przechylone razem ze ścianą.', en: 'Railway stations got arched glass halls on iron ribs, some blocks have a roof garden with bushes and paths, mansard tenements a round corner turret, and factory halls a brick chimney. Wall ornaments now lean with their wall.' },
  },
  {
    data: '20.11.2026', tytul: { pl: 'Dachy z charakterem', en: 'Roofs with character' },
    tresc: { pl: 'Biblioteki poznasz po wieży owiniętej mosiężną spiralą, uczelnie po kopule obserwatorium, ratusze po wieży z zegarem, a wieżowce po maszcie z cewką. W górach chaty są drewniane, ze stromym gontem, małe domy mają czasem dwuspadowe dachy, kamienice w dużych miastach mansardy z lukarnami, a fabryczne hale zębate szedy ze szkłem.', en: 'You will know a library by its tower wound with a brass spiral, a university by its observatory dome, a town hall by its clock tower and a tower block by its mast with a coil. Mountain cottages are wooden with steep shingle roofs, small houses sometimes have gable roofs, big-city tenements mansards with dormers and factory halls saw-tooth roofs with glass.' },
  },
  {
    data: '20.11.2026', tytul: { pl: 'Każdy strażnik inny, cerkwie i palmy', en: 'Every guard different, onion domes and palms' },
    tresc: { pl: 'Twój strażnik nosi teraz własne kolory munduru, spodni i włosów, a postacie są większe i czytelniejsze. Pierwsza służba prowadzi przez kawałek prawdziwego miasta. Cerkwie mają cebulaste kopuły, meczety minarety, na południu rosną palmy i cyprysy, na północy brzozy i świerki. Przed wyborem profesji szef straży poprosi o dwa zlecenia z posterunku.', en: 'Your guard now wears their own colours of uniform, trousers and hair, and characters are bigger and easier to read. First duty leads through a piece of the real town. Orthodox churches have onion domes, mosques have minarets, palms and cypresses grow in the south, birches and spruces in the north. Before you choose a profession the guard chief asks for two assignments from the post.' },
  },
  {
    data: '20.11.2026', tytul: { pl: 'Łuk trafia, potwory płacą, profesje', en: 'Bows hit, monsters pay, professions' },
    tresc: { pl: 'Pierwsza służba nie może już zabić, a kończy się nagrodą 700 monet i wskazówką, dokąd iść. Łuk sam celuje w najbliższego wroga, strzela dalej i celniej. Mocny atak spod przycisku Q zamiata szerokim łukiem. Wrogowie w walce mają nazwę i pasek życia, a z potworów wypada złoto, kły, mikstury i rzadkie przedmioty. Od 5. poziomu wybierzesz u szefa straży profesję: rycerza, łowcę albo maga. Gra zapisuje się sama co kilka minut, do 5. poziomu porażka nic nie kosztuje. Za granicą ludzie mają lokalne imiona, a ulice zapis łaciński.', en: 'First duty can no longer kill you and ends with 700 coins and a hint where to go. The bow aims at the nearest enemy by itself and shoots further and more accurately. The strong attack on Q sweeps a wide arc. Enemies in a fight show their name and a life bar, and monsters drop gold, fangs, potions and rare items. From level 5 the guard chief lets you choose a profession: knight, hunter or mage. The game saves itself every few minutes and until level 5 a defeat costs nothing. Abroad people have local names and streets are shown in Latin letters.' },
  },
  {
    data: '05.11.2026', tytul: { pl: 'Armaty, Kulociąg i nowe przygody', en: 'Cannons, Ballway and new adventures' },
    tresc: { pl: 'Podróżuj armatami i Kulociągiem, odkrywaj spójny świat i podejmij Czarci Wyrok w Lublinie. Na miejskich tablicach czekają zlecenia oraz kartka na Twoje pomysły. Kilofem wydobędziesz rudę żelaza. Poprawiliśmy też sklepy na telefonach, sprzedaż ekwipunku, wybór rozmówcy, budynki, ulice i arenę.', en: 'Travel by cannon and Ballway, explore a consistent world and take on The Devil’s Verdict in Lublin. City boards offer jobs and a note for your ideas. Mine iron ore with a pickaxe. Mobile shops, equipment sales, interaction selection, buildings, streets and the arena have also been improved.' },
  },
  {
    data: '27.10.2026', tytul: { pl: 'Płynniej i czytelniej', en: 'Smoother and easier to read' },
    tresc: { pl: 'Gra działa płynniej na telefonach: mapa, mgła i bohater rysują się znacznie lżej, budynki i bruk nie migoczą już przy chodzeniu, a nowy kawałek miasta przygotowuje się wcześniej w stronę, w którą idziesz. Kurier Parowy na telefonie trzymanym poziomo otwiera się jak prawdziwa gazeta – po lewej tytuł i działy, po prawej artykuł.', en: 'The game runs more smoothly on phones: the map, the fog and the hero are much lighter to draw, buildings and cobbles no longer flicker while walking, and the next piece of the city is prepared earlier in the direction you walk. On a phone held sideways the Steam Courier opens like a real paper – the masthead and sections on the left, the article on the right.' },
  },
  {
    data: '26.10.2026', tytul: { pl: 'Porażka to nie koniec', en: 'Defeat is not the end' },
    tresc: { pl: 'Pokonany bohater budzi się w najbliższym szpitalu. Traci złoto z plecaka i połowę postępu na bieżącym poziomie – ale żyje dalej. Nowe postacie od razu wchodzą do gry z krótkim samouczkiem, który prowadzi do gazeciarza po pierwsze zlecenie.', en: 'A defeated hero wakes up in the nearest hospital, losing the gold in the backpack and half of the progress in the current level – but lives on. New characters go straight into the game with a short tutorial that leads to a newsboy for the first errand.' },
  },
  {
    data: '21.10.2026', tytul: { pl: 'Nowe ludziki', en: 'New little people' },
    tresc: { pl: 'Postacie, które składasz z głowy i ciałka, dostały nowe rysunki: krótsze, pękate nóżki i całe głowy – brody, warkocze i podbródki nie są już ucięte.', en: 'The heroes you build from a head and a body got new drawings: shorter, chubby legs and whole heads – beards, braids and chins are no longer cut off.' },
  },
  {
    data: '20.10.2026', tytul: { pl: 'Walka na tury i Arena Cechu', en: 'Turn-based fights and the Guild Arena' },
    tresc: { pl: 'Potwory czekają teraz w grupkach – możesz podejść i walczyć na tury, odejść, a z bandytami nawet się dogadać. Smoki też walczą na tury. Na stadionach stoją sędziowie Areny Cechu. Nowy HUD: portret w lewym górnym rogu, dotknij go, by otworzyć menu i plecak. Nowe postacie składasz z płci i koloru skóry, a starzy bohaterowie mogą w Kufrze wybrać „Nowy wygląd”.', en: 'Monsters now wait in small groups – walk up and fight them in turns, walk away, or even make a deal with bandits. Dragons fight in turns too. Arena judges stand at the stadiums. A new HUD: your portrait at the top left – tap it for the menu and backpack. New heroes are made from a gender and skin tone, and older heroes can pick „New look” in the Trunk.' },
  },
  {
    data: '18.10.2026', tytul: { pl: 'Nowy początek przygody', en: 'A new start to the adventure' },
    tresc: { pl: 'Nowi gracze zaczynają od snu pod Zamkiem Lubelskim: wystarczy wpisać imię. Jabłko spada na głowę, wraca pamięć, a na dziedzińcu czeka smok – walka idzie na tury, z podpowiedziami jak uderzać i jak się leczyć. Po pobudce przed Targami Lublin czeka Hela Trybik. Zamknięte podwórka mają teraz bramy.', en: 'New players start with a dream below Lublin Castle: just type a name. An apple falls on your head, your memory comes back, and a dragon waits in the courtyard – the fight is turn-based, with hints on how to strike and heal. After waking up in front of Targi Lublin, Hela Trybik is waiting. Closed courtyards now have gates.' },
  },
  {
    data: '15.10.2026', tytul: { pl: 'Nowa łamigłówka: Królowe', en: 'A new puzzle: Queens' },
    tresc: { pl: 'Od dziś w Kurierze także Królowe: po jednej królowej w każdym wierszu, kolumnie i kolorowym obszarze, a żadne dwie się nie stykają. Pięć rodzajów łamigłówek zmienia się codziennie.', en: 'From today the Courier also prints Queens: one queen in every row, column and coloured area, and no two of them touching. Five kinds of puzzle take turns every day, and the number crossword now works like at school: multiplication and division first.' },
  },
  {
    data: '13.10.2026', tytul: { pl: 'Promy po całym świecie', en: 'Ferries all over the world' },
    tresc: { pl: 'W portach czekają kapitanowie. Z każdego portu nad morzem dopłyniesz do głównego portu kraju, a stamtąd do krajów obok i liniowcami za ocean. Zapytaj kapitana o dowolny kraj – wyznaczy drogę z przesiadkami. Rejs trwa naprawdę, także gdy zamkniesz grę.', en: 'Captains wait in the ports. From any sea port you can sail to the country’s main port, from there to the countries next door, and by ocean liner across the sea. Ask a captain about any country – he will plan a way with changes. The voyage takes real time, even with the game closed.' },
  },
  {
    data: '13.10.2026', tytul: { pl: 'Mapa podróżnika', en: 'The traveller’s map' },
    tresc: { pl: 'Woźnica, kapitan albo bibliotekarka dadzą ci przepisać ze swojej mapy dworce i porty okolicy. Na twojej mapie zostaną na zawsze, a dotykając ikonki ustawisz strzałkę, która cię tam zaprowadzi.', en: 'A coachman, a captain or a librarian will let you copy the stations and ports of the area from their map. They stay on your map for good, and tapping one sets an arrow that leads you there.' },
  },
  {
    data: '13.10.2026', tytul: { pl: 'Próby maga i bez limitu zadań', en: 'The wizard’s trials and no quest limit' },
    tresc: { pl: 'Zanim zmierzysz się ze smokiem, mag zleci ci próby: rozbić gang, wysłuchać lekcji, znaleźć wypalony krąg i przynieść owoce alchemikowi. Możesz też brać tyle zadań naraz, ile chcesz. Mapa pokazuje teraz kontury lądów, a dzikie smoki dymią z legowisk widocznych z daleka.', en: 'Before you face the dragon, the wizard sets you trials: break up a gang, hear a lesson, find a burnt circle and bring fruit to the alchemist. You can also take as many quests at once as you like. The map now shows the coastlines, and wild dragons’ lairs smoke so you can see them from afar.' },
  },
  {
    data: '12.10.2026', tytul: { pl: 'Łamigłówka dnia', en: 'Puzzle of the day' },
    tresc: { pl: 'W Kurierze Parowym codziennie nowa łamigłówka: sudoku, kakuro, matematyczna krzyżówka albo najkrótsza trasa. Taka sama dla wszystkich na twoim poziomie trudności – porównajcie się ze znajomymi!', en: 'Every day the Steam Courier prints a new puzzle: sudoku, kakuro, a number crossword or the shortest route. The same for everyone on your difficulty level – compare with your friends!' },
  },
  {
    data: '12.10.2026', tytul: { pl: 'Nowy herb i krótsze demo', en: 'A new emblem and a shorter demo' },
    tresc: { pl: 'Gra ma nowe logo – okrągły herb z globusem, który na początku dema obraca się jak moneta. Gazeta ma zawsze ten sam, duży rozmiar, a reporterskie zlecenia prowadzą do szkół, bibliotek i zwykłych adresów. Na laptopie na baterii gra rysuje prostszy obraz, żeby nie zwalniać.', en: 'The game has a new logo – a round emblem with a globe that spins like a coin at the start of the demo. The paper always keeps one large size, and reporter errands lead to schools, libraries and plain addresses. On a laptop running on battery the game draws a plainer picture to stay smooth.' },
  },
  {
    data: '11.10.2026', tytul: { pl: 'Kurier w nowej szacie', en: 'The Courier gets a new look' },
    tresc: { pl: 'Gazeta wygląda teraz jak prawdziwa gazeta, a na pierwszej stronie redakcja ogłasza nowe zadania. Gazeciarze najpierw zagadują – a co trzeci poprosi o pomoc w roznoszeniu gazet po ulicy.', en: 'The paper now looks like a real paper, and the front page announces new quests. Newsboys chat first – and every third one asks for help delivering papers along a street.' },
  },
  {
    data: '11.10.2026', tytul: { pl: 'Codzienne rankingi w Kurierze', en: 'Daily rankings in the Courier' },
    tresc: { pl: 'Na stronie „Ludzie” gazeta pisze, kto wczoraj najdłużej wędrował na świecie, w twoim kraju i mieście, i kto zdobył wybitne pieczęcie. Jeśli i ty zdobędziesz pieczęć – redakcja ci pogratuluje!', en: 'The “People” page tells who walked the longest yesterday in the world, your country and your town, and who earned outstanding seals. Earn one yourself and the editors will congratulate you!' },
  },
  {
    data: '11.10.2026', tytul: { pl: 'Gazeciarze na ulicach!', en: 'Newsboys on the streets!' },
    tresc: { pl: 'W każdym mieście na rogach ulic stoją gazeciarze z Kurierem Parowym. Mają zlecenia reporterskie i przyjmują listy do redakcji.', en: 'In every town newsboys stand on street corners with the Steam Courier. They have reporter assignments and take letters to the editors.' },
  },
  {
    data: '11.10.2026', tytul: { pl: 'Lampa na złą pogodę', en: 'A lamp for bad weather' },
    tresc: { pl: 'Po zmroku, w deszczu i we mgle bohater niesie ciepłe światło lampy – widać go i to, co ma tuż obok.', en: 'After dark, in rain and fog your hero carries a warm lamp – you can see them and what’s close by.' },
  },
  {
    data: '10.10.2026', tytul: { pl: 'Nowa maszyneria na dole ekranu', en: 'New machinery at the bottom of the screen' },
    tresc: { pl: 'Kocioł życia, rurka doświadczenia z manometrem, mosiężne bulaje i para. Wystarczy dotknąć kotła, by się uleczyć.', en: 'A life boiler, an experience tube with a gauge, brass portholes and steam. Touch the boiler to heal.' },
  },
  {
    data: '9.10.2026', tytul: { pl: 'Rowery i parowe hulajnogi', en: 'Bicycles and steam scooters' },
    tresc: { pl: 'Rower lub parową hulajnogę wynajmiesz za monety przy stojaku W. Wróć do tego samego pojazdu bez dodatkowej opłaty.', en: 'Rent a bicycle or steam scooter for coins at a rack marked W. Remount the same vehicle for free.' },
  },
  {
    data: '9.10.2026', tytul: { pl: '25 bohaterów do wyboru', en: '25 heroes to choose from' },
    tresc: { pl: 'W Kufrze możesz zmienić wygląd bohatera – jest aż 25 postaci.', en: 'Change your hero’s look in the Trunk – there are 25 characters.' },
  },
];

/** „Plany redakcji” – what we are working on (no dates promised). */
export const PLANY: Wiesc[] = [
  { data: 'w planach', tytul: { pl: 'Diamentowa ochrona', en: 'Diamond protection' }, tresc: { pl: 'Diamenty wrócą do gry jako ochrona: po porażce uratują złoto z plecaka i doświadczenie.', en: 'Diamonds will come back as protection: after a defeat they will save the gold in your backpack and your experience.' } },
  { data: 'wkrótce', tytul: { pl: 'Gazeciarz z prawdziwego zdarzenia', en: 'A proper newsboy' }, tresc: { pl: 'Nasz rysownik szkicuje gazeciarzy i gazeciarki z torbą pełną gazet oraz nową, papierową szatę Kuriera.', en: 'Our artist is sketching newsboys and newsgirls with bags full of papers, and the Courier’s new paper look.' } },
  { data: 'wkrótce', tytul: { pl: 'Smoki w pełnej krasie', en: 'Dragons in full glory' }, tresc: { pl: 'Leśny i trujący smok dostaną nowe, bajkowe rysunki i pełne ruchy.', en: 'The forest and poison dragons will get new fairy-tale drawings and full animations.' } },
  { data: 'w planach', tytul: { pl: 'Zabytki Lublina', en: 'Lublin’s landmarks' }, tresc: { pl: 'Nowy Ratusz, Archikatedra z Wieżą Trynitarską – rysowane jak Zamek i Brama Krakowska.', en: 'The New Town Hall, the Cathedral and the Trinitarian Tower – drawn like the Castle and the Kraków Gate.' } },
  { data: 'w planach', tytul: { pl: 'Więcej przygód', en: 'More adventures' }, tresc: { pl: 'Nowe historie pisane ręcznie – także z waszych listów do redakcji!', en: 'New hand-written stories – some from your letters to the editors!' } },
  { data: 'w planach', tytul: { pl: 'Gra po angielsku', en: 'The whole game in English' }, tresc: { pl: 'Cała gra w dwóch językach, z wyborem przy tworzeniu postaci.', en: 'The whole game in two languages, chosen when you create your character.' } },
];
