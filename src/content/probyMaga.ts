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
  wTrakcie: { pl: 'Jak ci idzie?\n\nTwoja próba – {proba}. Poziom {poziomTeraz}/{poziom}.', en: 'How’s it going?\n\nYour trial – {proba}. Level {poziomTeraz}/{poziom}.' },
  poProbach: { pl: 'To już wszystkie próby. Do {poziom}. poziomu brakuje ci {brak} EXP. Pomagaj ludziom, rozbijaj gangi albo odpowiadaj na pytania w szkołach. Potem wróć do mnie.', en: 'That’s all the trials. You need {brak} more EXP to reach level {poziom}. Help people, break up gangs or answer questions at schools. Then come back to me.' },
  gotowy: { pl: 'Masz już {poziom}. poziom! Wróć do maga – {cel}.', en: 'You’ve reached level {poziom}! Return to the wizard at {cel}.' },
  golab: { pl: '🕊 Mosiężny gołąb maga', en: '🕊 The wizard’s brass pigeon' },
  nastepna: { pl: 'Następna próba: {proba}.', en: 'Next trial: {proba}.' },
  koniecProb: { pl: 'To była ostatnia próba. Wróć do mnie na {poziom}. poziomie.', en: 'That was the last trial. Come back when you reach level {poziom}.' },
  krzepa: { pl: 'Nabierz krzepy: poziom {teraz}/{poziom} (brakuje {brak} EXP)', en: 'Grow stronger: level {teraz}/{poziom} ({brak} EXP to go)' },
  wroc: { pl: 'Wróć do maga: {cel}', en: 'Return to the wizard at {cel}' },

  gang: {
    /** Gra robi do tej próby własny gang: taki rodzaj (content/gangi.ts), mniej więcej tyle metrów od bohatera. */
    rodzaj: 'Mały gang',
    odlegloscM: 670,
    exp: 150,
    nazwa: { pl: 'rozbij gang chochlików', en: 'break up a gang of imps' },
    cel: { pl: 'Rozbij gang chochlików (czerwona mgła)', en: 'Break up a gang of imps (red mist)' },
    szukaj: { pl: 'Znajdź gang chochlików – czerwona mgła', en: 'Look for a gang of imps in the red mist' },
    zlecenie: { pl: 'Chochliki zawsze pierwsze wyczuwają smoka. Odkąd przeleciał nad miastem, zbierają się w gangi i rozrabiają. Rozbij jeden z nich. Może herszt coś widział.', en: 'Imps are always the first to sense a dragon. Ever since it flew over town, they’ve been forming gangs and causing trouble. Break one up. Their leader might have seen something.' },
    liscik: {
      pl: '„Brawo! Herszt wyśpiewał, że cień leciał nisko, nad samymi dachami. Chochliki uwielbiają ciepły metal – odkąd coś zaczęło grzać, kradną garnki z półek i biją się o złom. Stąd te gangi.”',
      en: '“Well done! The boss sang that the shadow flew low, right over the roofs. Imps love warm metal – ever since something began to warm up, they steal pots off shelves and fight over scrap. Hence the gangs.”',
    } as T,
  },
  lekcja: {
    exp: 120,
    nazwa: { pl: 'posłuchaj lekcji o smokach', en: 'take a lesson on dragons' },
    cel: { pl: 'Lekcja o smokach · {miejsce}', en: 'Dragon lesson · {miejsce}' },
    zlecenie: { pl: 'Zajrzyj do szkoły albo biblioteki. Zapytaj, dlaczego smoki przylatują do miasta.', en: 'Stop by a school or library. Ask why dragons are coming into town.' },
    tytul: { pl: '📖 Lekcja o smokach', en: '📖 A lesson on dragons' },
    koniec: { pl: 'Właśnie tak. Przy piecu za młynem smok się ogrzeje, a ludzie zdążą zejść z rynku.', en: 'Exactly. The dragon can warm up by the kiln while everyone gets out of the square.' },
    liscik: {
      pl: '„Jeśli znów zobaczysz smoka nad dachami, rozejrzyj się za dymem z komina.”',
      en: '“If you see a dragon over the rooftops again, look for smoke from a chimney.”',
    } as T,
    /** Pierwsza odpowiedź jest poprawna (gra je tasuje). */
    rundy: [
      {
        opowiesc: {
          pl: 'W górach smoki grzeją się przy gorących źródłach. Kiedy jedno stygnie, lecą tam, gdzie jest cieplej. Od tygodnia trzyma mróz. W dolinie są trzy źródła, a ty masz tylko jedną noc, żeby zobaczyć smoka.',
          en: 'In the mountains, dragons warm themselves by hot springs. When one cools down, they fly somewhere warmer. It’s been freezing for a week. There are three springs in the valley, and you’ve only got one night to see a dragon.',
        },
        pytanie: { pl: 'Gdzie zaczekasz?', en: 'Where will you wait?' },
        odpowiedzi: [
          { pl: 'Przy źródle, które wciąż paruje', en: 'By the spring that’s still steaming' },
          { pl: 'Przy łusce wmarzniętej w lód', en: 'By the scale frozen in the ice' },
          { pl: 'Przy śladach pazurów na lodzie', en: 'By the claw marks on the ice' },
        ],
        zle: { pl: 'Smok tam był, to pewne. Ale czy wróci, skoro woda zamarzła?', en: 'A dragon’s been there, all right. But would it come back once the water froze?' },
      },
      {
        opowiesc: {
          pl: 'W mieście widziano smoka nad trzema domami. W każdym garnki dzwoniły na półkach, a ściany były ciepłe. Tylko że w dwóch domach od rana palono w piecach.',
          en: 'A dragon flew over three houses in town. In all three, pots rattled on the shelves and the walls felt warm. But in two of them, the stoves had been lit since morning.',
        },
        pytanie: { pl: 'W którym domu sprawdzisz, czy coś oprócz pieca grzeje ściany?', en: 'Where would it be easiest to check whether the heat came from something else?' },
        odpowiedzi: [
          { pl: 'W domu z zimnym piecem', en: 'In the house with a cold stove' },
          { pl: 'Tam, gdzie najgłośniej dzwoniło', en: 'Where the rattling was loudest' },
          { pl: 'Tam, gdzie smok był najdłużej', en: 'Where the dragon stayed longest' },
        ],
        zle: { pl: 'A skąd będziesz wiedzieć, czy to przypadkiem piec nie nagrzał ścian?', en: 'How could you rule out the stove warming the walls?' },
      },
      {
        opowiesc: {
          pl: 'A teraz wyobraź sobie, że smok krąży nad kominem piekarni. Na rynku przed piekarnią jest pełno ludzi. Za młynem stoi piec do wypalania cegieł. Nikogo tam dziś nie ma.',
          en: 'Now imagine a dragon circling the bakery chimney. The square outside is packed. There’s a brick kiln behind the mill, and nobody’s there today.',
        },
        pytanie: { pl: 'Jak odciągniesz smoka od ludzi?', en: 'How will you lure the dragon away from the crowd?' },
        odpowiedzi: [
          { pl: 'Rozpalę piec za młynem', en: 'Light the kiln behind the mill' },
          { pl: 'Dołożę drewna w piekarni', en: 'Stoke the bakery oven' },
          { pl: 'Wygaszę piec w piekarni', en: 'Put out the bakery fire' },
        ],
        zle: { pl: 'Smok poleci tam, gdzie będzie mu najcieplej. Dokąd go w ten sposób skierujesz? Kto tam jest?', en: 'The dragon will head for the warmest spot. Where would that send it? Who’s there?' },
      },
    ],
  },
  krag: {
    exp: 200,
    nazwa: { pl: 'znajdź miejsce lądowania smoka', en: 'find where the dragon landed' },
    cel: { pl: 'Dotrzyj w okolice znacznika. Szukaj spalonej trawy.', en: 'Go to the marked area and look for scorched grass.' },
    wObszarze: { pl: 'Rozejrzyj się za wypalonym kręgiem. Od znacznika dzieli go najwyżej {m} m.', en: 'Look for a circle of scorched grass within {m} m of the marker.' },
    zlecenie: { pl: 'Podobno smok wylądował za miastem. Zaznaczę ci na mapie, gdzie mniej więcej go widziano. Szukaj spalonej trawy.', en: 'Someone saw a dragon land outside town. I’ll mark the general area on your map. Look for scorched grass.' },
    znalezione: { pl: 'Pośrodku wypalonego kręgu leży smocza łuska.', en: 'A dragon scale lies in the middle of the scorched circle.' },
    liscik: {
      pl: '„A więc tu wylądował. Teraz już wiem, w której okolicy szukać jego leża.”',
      en: '“So that’s where it landed. Now I know where to look for its lair.”',
    } as T,
    /** O ile metrów strzałka może się mylić. */
    mylenieM: 40,
  },
  mikstura: {
    exp: 100,
    ile: 15,
    nazwa: { pl: 'zanieś alchemikowi {ile} składników', en: 'bring the alchemist {ile} ingredients' },
    cel: { pl: 'Zanieś alchemikowi owoce, warzywa lub grzyby ({masz}/{ile})', en: 'Bring the alchemist fruit, vegetables or mushrooms ({masz}/{ile})' },
    zlecenie: { pl: 'Przed spotkaniem ze smokiem przyda ci się mikstura. Zanieś alchemikowi na stacji benzynowej {ile} składników. Możesz mieszać owoce, warzywa i grzyby.', en: 'Best take a potion with you when you go to meet the dragon. Bring the alchemist at the petrol station {ile} ingredients. Any mix of fruit, vegetables and mushrooms will do.' },
    zaMalo: { pl: 'Na miksturę potrzebuję {ile} składników. Masz {masz}. Przynieś jeszcze trochę owoców, warzyw albo grzybów.', en: 'I need {ile} ingredients for the potion. You have {masz}. Bring me a bit more fruit, vegetables or mushrooms.' },
    potwierdz: { pl: 'Tyle wystarczy. Zerknij jeszcze, co wybrałem. Może chcesz coś zostawić sobie na drogę?', en: 'That’s enough. Have a look at what I’ve picked out. Want to keep anything for the road?' },
    oddaj: { pl: 'Oddaj {ile} składników', en: 'Hand over {ile} ingredients' },
    zrobione: { pl: 'Proszę, twoja mikstura. Jak oberwiesz, wypij ją, a wrócisz do pełni sił.\n\nUżyj przycisku LECZ lub klawisza {klawisz}.', en: 'Here’s your potion. If you get hurt, drink it to restore all your health.\n\nUse the HEAL button or press {klawisz}.' },
    liscik: { pl: '„Mikstura w plecaku? To dobrze. Ze smokiem nigdy nie wiadomo.”', en: '“A potion in your pack? Good. With a dragon you never know.”' } as T,
    /** Jak daleko (km) może być alchemik, żeby dało się zrobić próbę. */
    maksKm: 5,
  },
  /** Gołąb: jak daleko (m) od miejsca próby trzeba podejść, żeby zadziałała. */
  podejdzM: 12,
};
