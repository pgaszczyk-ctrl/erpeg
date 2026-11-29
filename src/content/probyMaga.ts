// ============================================================================
//  PRÓBY MAGA – co robić w „Cieniu smoka” przed poziomem 5 (właściciel,
//  12.10.2026: „śmiało pisz i rób próby maga”; propozycja Q-20261012-P002).
//
//  0. Osmalona łuska: zaraz po przelocie cienia coś spada niedaleko – podnieś.
//  Potem pytasz o cienie w szkołach i świątyniach (jak dotąd) i trafiasz do maga.
//  Za słabego na smoka mag nie odsyła, tylko zleca próby, po kolei:
//   1. gang  – rozbij najbliższy gang chochlików (uciekły przed cieniem),
//   2. lekcja – w szkole albo bibliotece wysłuchaj opowieści o smokach i odpowiedz,
//   3. krag  – znajdź wypalony krąg w polu/lesie (strzałka tylko w okolicę),
//   4. mikstura – zanieś alchemikowi (stacja paliw) owoce/grzyby na miksturę.
//  Po każdej próbie mosiężny gołąb maga przynosi liścik z kawałkiem historii.
//  Próby, której nie da się zrobić (brak takiego miejsca w okolicy), gra
//  pomija, a jej EXP dolicza do następnej. Na poziomie 5 – wracasz do maga.
//  Teksty można dowolnie zmieniać. EXP do zbalansowania później.
//  Lore arkionu (biblia v2, 29.11.2026): mag mówi o „dziwnym cieple i drganiach”,
//  nie zdradza przyczyny (bez komety, Rdzy Umysłu, Paktu i Wojny o Tryby).
//  Teksty z { pl, en } czyta się przez tr().
// ============================================================================

export type Proba = 'gang' | 'lekcja' | 'krag' | 'mikstura';

type T = { pl: string; en: string };

export const PROBY_MAGA = {
  kolejnosc: ['gang', 'lekcja', 'krag', 'mikstura'] as Proba[],

  luska: {
    /** Jak daleko od bohatera spada łuska (metry). */
    odlegloscM: [35, 80] as [number, number],
    exp: 30,
    cel: 'Coś spadło z cienia – sprawdź, co to',
    znalezione: 'Na bruku leży jeszcze ciepła łuska, wielka jak dłoń. Pachnie dymem i… jabłkami? To nie był ptak. Trzeba zapytać mądrzejszych – w szkołach albo świątyniach ktoś musi coś wiedzieć.',
  },

  /** Mag do bohatera poniżej wymaganego poziomu – pierwszy raz. */
  wstep: {
    pl: 'Widziałeś cień… i masz smoczą łuskę! Nie mylisz się – to był smok. Ale na spotkanie z nim jesteś jeszcze za słaby: smoki są ostatnio rozdrażnione. Coś w okolicy dziwnie grzeje i drga, a one szukają ciepła i nie poznają przyjaciela.\n\nPotrzebuję jednak zwiadowcy. Zrobisz dla mnie kilka prób – po każdej mój mosiężny gołąb przyniesie ci liścik. A gdy osiągniesz {poziom}. poziom, wróć do mnie.',
    en: 'You saw the shadow… and you have a dragon scale! You are right – it was a dragon. But you are not ready to meet it yet: dragons have been restless lately. Something around here is strangely warm and trembling, and they go looking for heat and do not know a friend.\n\nStill, I need a scout. Do a few trials for me – after each one my brass pigeon will bring you a note. And when you reach level {poziom}, come back.',
  } as T,
  wstepBez: {
    pl: 'Widziałeś cień? Nie mylisz się – to był smok. Ale na spotkanie z nim jesteś jeszcze za słaby: smoki są ostatnio rozdrażnione. Coś w okolicy dziwnie grzeje i drga, a one szukają ciepła i nie poznają przyjaciela.\n\nPotrzebuję jednak zwiadowcy. Zrobisz dla mnie kilka prób – po każdej mój mosiężny gołąb przyniesie ci liścik. A gdy osiągniesz {poziom}. poziom, wróć do mnie.',
    en: 'You saw the shadow? You are right – it was a dragon. But you are not ready to meet it yet: dragons have been restless lately. Something around here is strangely warm and trembling, and they go looking for heat and do not know a friend.\n\nStill, I need a scout. Do a few trials for me – after each one my brass pigeon will bring you a note. And when you reach level {poziom}, come back.',
  } as T,
  /** Kolejne rozmowy z magiem w trakcie prób. */
  wTrakcie: 'Jak idzie? Teraz: {proba}.\n\nMasz {poziomTeraz}. poziom – na smoka potrzeba {poziom}.',
  poProbach: 'Zrobiłeś wszystko, o co prosiłem. Brakuje ci jeszcze {brak} EXP do {poziom}. poziomu. Rozbijaj gangi, odpowiadaj na pytania w szkołach, pomagaj ludziom – i wracaj.',
  gotowy: 'Masz już {poziom}. poziom! Wróć do maga – {cel}.',
  golab: '🕊 Mosiężny gołąb maga',
  nastepna: 'Następna próba: {proba}.',
  koniecProb: 'To była ostatnia próba. Nabieraj krzepy i wróć do mnie na {poziom}. poziomie.',
  krzepa: 'Nabierz krzepy: poziom {teraz}/{poziom} (brakuje {brak} EXP)',
  wroc: 'Wróć do maga: {cel}',

  gang: {
    /** Gra robi do tej próby własny gang: taki rodzaj (content/gangi.ts), mniej więcej tyle metrów od bohatera. */
    rodzaj: 'Mały gang',
    odlegloscM: 670,
    exp: 150,
    nazwa: 'rozbij gang chochlików',
    cel: 'Rozbij gang chochlików (czerwona mgła)',
    szukaj: 'Znajdź gang chochlików – czerwona mgła',
    zlecenie: 'Chochliki zawsze pierwsze czują smoka. Po przelocie cienia zbiły się w gangi i rozrabiają. Rozbij jeden z nich – jego herszt na pewno coś widział.',
    liscik: {
      pl: '„Brawo! Herszt wyśpiewał, że cień leciał nisko, nad samymi dachami. Chochliki uwielbiają ciepły metal – odkąd coś zaczęło grzać, kradną garnki z półek i biją się o złom. Stąd te gangi.”',
      en: '“Well done! The boss sang that the shadow flew low, right over the roofs. Imps love warm metal – ever since something began to warm up, they steal pots off shelves and fight over scrap. Hence the gangs.”',
    } as T,
  },
  lekcja: {
    exp: 120,
    nazwa: 'posłuchaj lekcji o smokach',
    cel: 'Lekcja o smokach: {miejsce}',
    zlecenie: 'Zajrzyj do najbliższej szkoły albo biblioteki. Tam pamiętają stare opowieści o smokach – posłuchaj uważnie.',
    tytul: '📖 Lekcja o smokach',
    zle: 'Hmm, nie do końca. Posłuchaj jeszcze raz.',
    koniec: 'Świetnie! Teraz wiesz o smokach więcej niż niejeden profesor.',
    liscik: {
      pl: '„Dobrze słuchałeś. Pamiętaj: nie każdy smok jest zły. Większość jest po prostu głodna ciepła – i może da się im pomóc.”',
      en: '“You listened well. Remember: not every dragon is evil. Most are simply hungry for warmth – and maybe they can be helped.”',
    } as T,
    /** Pierwsza odpowiedź jest poprawna (gra je tasuje). */
    rundy: [
      {
        opowiesc: {
          pl: 'Stare kroniki mówią, że smoki od zawsze mieszkały tam, gdzie ziemia jest ciepła: przy gorących źródłach, w jaskiniach, na skałach, które nie stygną nocą. Ludzie z gór żyli z nimi po sąsiedzku – pilnowali, żeby źródła płynęły, a smoki nie ruszały stad.',
          en: 'Old chronicles say dragons have always lived where the ground is warm: by hot springs, in caves, on rocks that do not cool at night. Mountain folk lived beside them as neighbours – they kept the springs flowing, and the dragons left the herds alone.',
        } as T,
        pytanie: { pl: 'Gdzie od zawsze mieszkały smoki?', en: 'Where have dragons always lived?' } as T,
        odpowiedzi: [
          { pl: 'Tam, gdzie ziemia jest ciepła', en: 'Where the ground is warm' },
          { pl: 'W wieżach zamków', en: 'In castle towers' },
          { pl: 'Na dnie morza', en: 'At the bottom of the sea' },
        ] as T[],
      },
      {
        opowiesc: {
          pl: 'Od jakiegoś czasu dzieją się dziwne rzeczy. Garnki brzęczą na półkach, choć nikt ich nie rusza. Niektóre mury są nocą ciepłe, a woda w starych studniach – cieplejsza niż zwykle. Smoki czują to pierwsze: robią się niespokojne i latają tam, gdzie wcześniej ich nie widziano.',
          en: 'For some time now strange things have been happening. Pots ring on shelves though nobody touches them. Some walls are warm at night, and water in old wells is warmer than usual. Dragons feel it first: they grow restless and fly where nobody saw them before.',
        } as T,
        pytanie: { pl: 'Co ostatnio niepokoi smoki?', en: 'What has been making dragons restless?' } as T,
        odpowiedzi: [
          { pl: 'Dziwne ciepło i drgania', en: 'Strange warmth and trembling' },
          { pl: 'Hałas pociągów', en: 'The noise of trains' },
          { pl: 'Brak jabłek', en: 'No apples' },
        ] as T[],
      },
      {
        opowiesc: {
          pl: 'Skąd to ciepło? Tego jeszcze nikt nie wie – ani ja, ani uczeni z biblioteki. Wiem tylko jedno: smok, który szuka ciepła, nie jest zły. Jest zmarznięty i rozdrażniony. Uspokaja go ciepło, nie miecz.',
          en: 'Where does the warmth come from? Nobody knows yet – not me, not the scholars at the library. I know only one thing: a dragon looking for warmth is not evil. It is cold and irritable. Warmth calms it, not a sword.',
        } as T,
        pytanie: { pl: 'Co uspokaja niespokojnego smoka?', en: 'What calms a restless dragon?' } as T,
        odpowiedzi: [
          { pl: 'Ciepło', en: 'Warmth' },
          { pl: 'Miecz', en: 'A sword' },
          { pl: 'Głośny krzyk', en: 'A loud shout' },
        ] as T[],
      },
    ],
  },
  krag: {
    exp: 200,
    nazwa: 'odszukaj miejsce lądowania smoka',
    cel: 'Szukaj wypalonego kręgu – gdzieś tutaj',
    zlecenie: 'Ludzie mówią, że za miastem coś wylądowało i spaliło trawę w krąg. Wiem tylko mniej więcej gdzie – resztę musisz wypatrzeć sam.',
    znalezione: 'Jest! Trawa wypalona w idealny krąg, a pośrodku kolejna łuska. Smok tu odpoczywał.',
    liscik: {
      pl: '„Krąg to ślad lądowania. Smok przysiadł, ogrzał się i poleciał dalej… Coraz lepiej wiem, gdzie jest jego leże.”',
      en: '“The circle is a landing mark. The dragon sat down, warmed itself and flew on… I am getting closer to knowing where its lair is.”',
    } as T,
    /** O ile metrów strzałka może się mylić. */
    mylenieM: 40,
  },
  mikstura: {
    exp: 100,
    ile: 15,
    nazwa: 'zanieś alchemikowi {ile} owoców lub grzybów',
    cel: 'Zanieś {ile} owoców/grzybów alchemikowi (masz {masz})',
    zlecenie: 'Bez mikstury nie podchodź do smoka – ogień parzy, a kwas gryzie. Zbierz {ile} owoców albo grzybów i zanieś je alchemikowi na stacji benzynowej. Uprzedziłem go.',
    zaMalo: 'Alchemik zagląda ci do plecaka: „Mag mówił o {ile} owocach albo grzybach. Masz {masz}. Wróć, jak uzbierasz.”',
    zrobione: 'Alchemik wrzuca owoce do bulgoczącego kociołka. „Proszę – mikstura od maga. Wypijesz ją, dotykając kotła życia na dole ekranu (albo klawiszem H). Wyleczy cię całego.”',
    liscik: { pl: '„Mikstura w plecaku? To dobrze. Ze smokiem nigdy nie wiadomo.”', en: '“A potion in your pack? Good. With a dragon you never know.”' } as T,
    /** Jak daleko (km) może być alchemik, żeby dało się zrobić próbę. */
    maksKm: 5,
  },
  /** Gołąb: jak daleko (m) od miejsca próby trzeba podejść, żeby zadziałała. */
  podejdzM: 12,
};
