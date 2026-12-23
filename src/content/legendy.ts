// ============================================================================
//  LEGENDY POLSKIE (atlas łowisk i bestiariusza, etap 4; logika: scenes/Legendy.ts).
//  Rzadkie spotkania poza zwykłą obsadą łowiska, tylko w polskim profilu kulturowym (kraj PL). Każda legenda:
//  ślad przy łowisku widoczny z trasy → „próba znaków” (trzy znaki przy rozwidleniu, jeden pasuje do wskazówki)
//  → finał dalej niż zwykłe grupy. Dobry znak = legenda czeka spokojnie i można się z nią rozmówić (nagroda bez
//  walki albo walka z wyboru); zły znak = legenda jest rozgniewana i atakuje. Nagroda raz dziennie na miejsce.
//  Liczby DO TESTU. Teksty PL/EN.
// ============================================================================

import { tx } from '../i18n';

export type Legenda = 'borowy' | 'baba_wodna' | 'poludnica' | 'licho';

export const LEGENDY = {
  /** Kraje (krajWPunkcie), w których legendy się losują. Nieznany region – żadnych legend. */
  kraje: ['PL'] as string[],
  /** Szansa, że pasujące łowisko (nie park) ma miejsce legendy (stałe ziarno łowiska). */
  szansa: 0.35,
  /** Deszcz: Baba Wodna przy wodzie trafia się częściej (mnożnik szansy). */
  deszczBaba: 2,
  /** Geometria (ułamki promienia łowiska): start na skraju, rozwidlenie z trzema znakami, finał daleko na zewnątrz. */
  startR: 1.12, forkKat: 1.3, forkR: 1.22, znakiOdstepM: 9, finalKat: 2.6, finalR: 1.45,
  /** Ślad widać z tej odległości (m), podpowiedź w `podpowiedzM`, krok trasy zaliczony w `dojscieM`. */
  widacM: 140, podpowiedzM: 45, dojscieM: 8,
  /** Legenda pojawia się, gdy bohater jest bliżej finału niż `pokazM`; znika dalej niż `znikaM` (gdy nie walczy). */
  pokazM: 60, znikaM: 220,
  /** Pościg legendy tylko w obrębie tego koła (m) – droga powrotna na trakt zostaje wolna. */
  terenM: 26,
  /** Finał nie bliżej niż tyle metrów od traktu (główne drogi, tory) i nigdy w strefie zakazanej. */
  odTraktuM: 45,
  /** …i nie bliżej niż tyle metrów od jakiejkolwiek drogi kołowej czy chodnika (ścieżki są w porządku). */
  odDrogiM: 12,
  /** Nagroda pokojowa (raz dziennie): EXP i złoto; trofeum legendy idzie do plecaka. */
  nagroda: { exp: 220, zloto: [80, 140] as [number, number] },
  /** Walka: siła legendy (mnożnik obrażeń), życie z ENEMY_KINDS. Nagroda z łupu + zwykłe EXP stwora. */
  sila: 1,
  /** Południca: tylko w upale (prognoza > `tempOd` °C) i w porze południa (godziny lokalne). */
  poludnica: { tempOd: 25, godzinyOd: 11, godzinyDo: 15 },
  /** Borowy: duży las – las w co najmniej `lasNa` z 8 punktów na okręgu `lasPromienM` wokół łowiska. */
  borowy: { lasPromienM: 150, lasNa: 5 },
  /** Licho: tylko nocą. Moneta na odczepnego. */
  licho: { moneta: 10 },
  /** Baba Wodna: naprawa linki (pasek czynności, ms). */
  baba: { naprawaMs: 2600 },
};

/** Klątwa (sztuczka legend): ikona przy portrecie, opis po dotknięciu. */
export const KLATWA_TEKSTY = {
  udar: { nazwa: () => tx('Udar Południcy', 'Noon Witch’s heatstroke'), opis: () => tx('Słońce pali w głowę – idziesz wolniej. Minie z czasem; mikstura leczy od razu.', 'The sun burns your head – you walk slower. It passes with time; a potion cures it at once.') },
  pech: { nazwa: () => tx('Pech Licha', 'Licho’s ill luck'), opis: () => tx('Licho rzuciło na ciebie pecha – rzadziej trafiasz. Minie z czasem, mikstura leczy, a pokonane Licho zabiera pecha ze sobą.', 'Licho cursed you with ill luck – you hit less often. It passes with time, a potion cures it, and a beaten Licho takes it away.') },
  get rzucona() { return tx('🌀 Klątwa!', '🌀 A curse!'); },
  get zdjeta() { return tx('Klątwa zdjęta', 'The curse is lifted'); },
};

function cenaLicha() {
  const n = LEGENDY.licho.moneta;
  const few = n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14);
  return `${n} ${tx(n === 1 ? 'monetę' : few ? 'monety' : 'monet', n === 1 ? 'coin' : 'coins')}`;
}

interface Znak { opis: () => string; wybierz?: () => string }
export interface OpisLegendy {
  /** Nazwa śladu przy łowisku (AKCJA) i podpowiedź z trasy. */
  slad: () => string;
  podpowiedz: () => string;
  /** Okno po zbadaniu śladu: tytuł, tekst ze wskazówką, przyciski. */
  tytul: () => string;
  wstep: () => string;
  /** Trzy znaki przy rozwidleniu – pierwszy jest właściwy (kolejność na mapie losowana). */
  znaki: [Znak, Znak, Znak];
  dobryZnak: () => string;
  zlyZnak: () => string;
  /** Rozmowa z legendą w finale (gdy spokojna). */
  rozmowa: () => string;
  /** Napis nad legendą / dialog: przyciski pokojowe (pierwszy = nagroda), na końcu walka. */
  pokojowo: () => string;
  odejdz: () => string;
  walcz: () => string;
  nagrodaTekst: () => string;
  gniew: () => string;
  pokonana: () => string;
  /** Trofeum (towar) z nagrody pokojowej. */
  trofeum: string;
}

export const OPISY_LEGEND: Record<Legenda, OpisLegendy> = {
  borowy: {
    slad: () => tx('Splecione gałązki', 'Twisted twigs'),
    podpowiedz: () => tx('Dwie młode brzozy splotły się gałęziami…', 'Two young birches have grown together, their branches entwined…'),
    tytul: () => tx('🌲 Ślad gospodarza lasu', '🌲 The forest keeper’s sign'),
    wstep: () => tx('Przypominają ci się słowa leśnika.\n„Widzisz te dwie brzózki? Raz rozplątałem im gałęzie. Na drugi dzień patrzę, a one znowu splecione. Borowy tak znaczy drogę do swojej polany. Dalej już cię nie poprowadzę”.', 'You remember what the forester told you.\n“See those two birches? I pulled their branches apart once. Next morning they were all tangled up again. That’s how Borowy marks the way to his clearing. You’re on your own from here.”'),
    znaki: [
      { opis: () => tx('Gałęzie dwóch drzew oplotły się tak ciasno, że trudno je rozdzielić. Na obu widać świeże pąki.', 'The branches of two trees are wound tight around each other. Both have fresh buds.'), wybierz: () => tx('Idź pod gałęziami', 'Walk under the branches') },
      { opis: () => tx('Ktoś przywiązał do sosny dwie gałązki. Wyschły już na wiór.', 'Someone tied two twigs to a pine. Both are dry and brittle.'), wybierz: () => tx('Idź w stronę sosny', 'Head towards the pine') },
      { opis: () => tx('Na pniu widać dwa głębokie nacięcia. W jednym utkwił kawałek sznurka.', 'There are two deep cuts in the trunk. A scrap of string is caught in one of them.'), wybierz: () => tx('Idź za nacięciami', 'Follow the cuts') },
    ],
    dobryZnak: () => tx('Kawałek dalej rośnie druga taka para drzew. Za nimi widać polanę.', 'Another pair of trees grows the same way up ahead. Beyond them is a clearing.'),
    zlyZnak: () => tx('Pod butem pęka sucha gałąź. Z głębi lasu dobiega stukot kostura. Coraz bliżej.', 'A twig snaps underfoot. Somewhere in the woods a staff taps against the ground. It’s getting closer.'),
    rozmowa: () => tx('Starzec opiera się na kosturze. „Mało kto tu trafia. Czego szukasz w moim lesie?”', 'The old man leans on his staff. “Few people find their way here. What are you looking for in my woods?”'),
    pokojowo: () => tx('Pokłoń się gospodarzowi lasu', 'Bow to the keeper of the forest'),
    odejdz: () => tx('Odejdź cicho', 'Leave quietly'),
    walcz: () => tx('⚔ Zmierz się z nim', '⚔ Challenge him'),
    nagrodaTekst: () => tx('Borowy odwzajemnia ukłon i podaje ci gałązkę. „Weź. Na pamiątkę”.', 'Borowy bows in return and hands you a twig. “Here. A keepsake.”'),
    gniew: () => tx('🌲 Borowy unosi kostur – las się gniewa!', '🌲 Borowy raises his staff – the forest is angry!'),
    pokonana: () => tx('Borowy rozsypuje się w liście. W mchu leży jego gałązka.', 'Borowy crumbles into leaves. His twig lies in the moss.'),
    trofeum: 'galazka_borowego',
  },
  baba_wodna: {
    slad: () => tx('Mokre odciski', 'Wet footprints'),
    podpowiedz: () => tx('Od ścieżki ku wodzie prowadzą mokre odciski bosych stóp…', 'Wet bare footprints lead from the path towards the water…'),
    tytul: () => tx('💧 Mokre ślady przy brzegu', '💧 Wet tracks by the bank'),
    wstep: () => tx('Rybacy mówią, że Baba Wodna przychodzi tu nocą prać. Na mokrym piasku obok śladów bosych stóp odcisnęły się frędzle. Trzy krótkie, jeden długi. I znów trzy krótkie, jeden długi.', 'The fishers say the Water Hag comes here at night to do her washing. Beside the bare footprints in the wet sand you can see the imprint of a fringe. Three short strands, one long. Then three short, one long again.'),
    znaki: [
      { opis: () => tx('Na trzcinie wisi chusta. Tylko co czwarty frędzel sięga wody.', 'A shawl hangs from the reeds. Only every fourth strand of fringe reaches the water.'), wybierz: () => tx('Obejrzyj chustę', 'Examine the shawl') },
      { opis: () => tx('Pod wierzbą schnie szal. Ktoś równiutko przyciął wszystkie frędzle.', 'A scarf is drying under the willow. The fringe is neatly trimmed to an even length.'), wybierz: () => tx('Podejdź do szala', 'Go to the scarf') },
      { opis: () => tx('Na kamieniu leży ręcznik. Z każdego rogu zwisa długi chwost.', 'A towel lies on a stone. A long tassel hangs from each corner.'), wybierz: () => tx('Podnieś ręcznik', 'Pick up the towel') },
    ],
    dobryZnak: () => tx('Frędzle pasują do śladów w piasku. Za trzcinami słychać plusk.', 'The fringe matches the marks in the sand. You hear a splash beyond the reeds.'),
    zlyZnak: () => tx('Spod nóg osuwa ci się kamień i z pluskiem wpada do wody. Ktoś krzyczy w trzcinach.', 'A stone slips underfoot and splashes into the water. Someone cries out in the reeds.'),
    rozmowa: () => tx('Na brzegu stoi blada kobieta w mokrej koszuli, z włosami jak wodorosty. Obok zerwana linka, a płótno pływa w płyciźnie.\n„Pomożesz, czy będziesz się gapić?”', 'A pale woman in a wet shift stands on the bank, hair like waterweed. Beside her a snapped line, the linen floating in the shallows.\n“Will you help, or just stare?”'),
    pokojowo: () => tx('Napraw zerwaną linkę', 'Mend the snapped line'),
    odejdz: () => tx('Wycofaj się na ląd', 'Back off to dry land'),
    walcz: () => tx('⚔ Odpędź ją od brzegu', '⚔ Drive her from the bank'),
    nagrodaTekst: () => tx('Płótno znów schnie na lince. Baba Wodna uśmiecha się po raz pierwszy i daje ci kawałek płótna. „Woda cię nie weźmie.” Znika w płyciźnie.', 'The linen dries on the line again. The Water Hag smiles for the first time and gives you a strip of it. “The water won’t take you.” She sinks into the shallows.'),
    gniew: () => tx('💧 Na wodzie rosną kręgi – Baba Wodna atakuje!', '💧 Rings spread on the water – the Water Hag attacks!'),
    pokonana: () => tx('Baba Wodna rozpływa się w płyciźnie. Na brzegu zostaje jej płótno.', 'The Water Hag dissolves into the shallows. Her linen stays on the bank.'),
    trofeum: 'plotno_baby_wodnej',
  },
  poludnica: {
    slad: () => tx('Wydeptany krąg w zbożu', 'A trodden ring in the crop'),
    podpowiedz: () => tx('Na skraju pola ktoś wydeptał krąg w zbożu – w samo południe…', 'At the edge of the field someone trod a ring into the crop – at high noon…'),
    tytul: () => tx('☀ Krąg w zbożu', '☀ A ring in the crop'),
    wstep: () => tx('W samym środku wydeptanego kręgu leży kilka czerwonych płatków. Dalej w zbożu widać wąską ścieżkę. Babcia mawiała, że w taki skwar Południca wychodzi na pole i zadaje żniwiarzom zagadki.', 'A few red petals lie in the middle of the trampled circle. A narrow path leads into the grain. Gran used to say that in heat like this the Noon Witch walks the fields, asking the reapers riddles.'),
    znaki: [
      { opis: () => tx('Wianek z maków na miedzy.', 'A poppy wreath on the balk.') },
      { opis: () => tx('Sierp wbity w ziemię.', 'A sickle stuck into the ground.') },
      { opis: () => tx('Porzucony słomkowy kapelusz.', 'A dropped straw hat.') },
    ],
    dobryZnak: () => tx('W wianku brakuje kilku płatków. Kolejne leżą w zbożu, tuż przy ścieżce.', 'A few petals are missing from the wreath. More lie in the grain beside the path.'),
    zlyZnak: () => tx('Złe miejsce… Słońce nagle pali mocniej. Południca już cię widzi.', 'The wrong place… The sun suddenly burns harder. The Noon Witch has already seen you.'),
    rozmowa: () => tx('Kobieta w bieli zatrzymuje się na miedzy. „Mam dla ciebie zagadkę. Zgadniesz, dostaniesz nagrodę”. Poprawia chwyt na sierpie. „A jak nie, to się zmierzymy. Zaryzykujesz?”', 'A woman in white stops at the edge of the field. “I’ve got a riddle for you. Get it right and I’ll give you a prize.” She tightens her grip on her sickle. “Get it wrong and you’ll have to fight me. Care to try?”'),
    pokojowo: () => tx('Odpowiem na pytanie', 'I will answer'),
    odejdz: () => tx('Uciekaj w cień', 'Run for the shade'),
    walcz: () => tx('⚔ Stań do walki', '⚔ Stand and fight'),
    nagrodaTekst: () => tx('„Zgadza się”. Południca podaje ci sierp trzonkiem do przodu i znika w zbożu.', '“That’s right.” The Noon Witch hands you her sickle, handle first, and disappears into the grain.'),
    gniew: () => tx('☀ Południca unosi sierp – udar!', '☀ The Noon Witch raises her sickle – heatstroke!'),
    pokonana: () => tx('Południca znika w drżącym powietrzu. Na ziemi leży jej sierp.', 'The Noon Witch vanishes into the shimmering air. Her sickle lies on the ground.'),
    trofeum: 'sierp_poludnicy',
  },
  licho: {
    slad: () => tx('Rozsypana sól', 'Spilled salt'),
    podpowiedz: () => tx('Na ścieżce ktoś rozsypał sól… a obok coś mrugnęło jednym okiem.', 'Someone has spilled salt on the path… and something nearby blinked one eye.'),
    tytul: () => tx('👁 Rozsypana sól', '👁 Spilled salt'),
    wstep: () => tx('W rozsypanej soli widać odcisk drobnych palców. Dalej na płocie siedzi wrona. Na twój widok zrywa się z głośnym krakaniem. Z zarośli odpowiada jej chichot. Licho gdzieś tu jest.', 'Tiny fingerprints mark the spilled salt. A crow on the fence takes off with a loud caw as you approach. A giggle answers from the bushes. Licho is nearby.'),
    znaki: [
      { opis: () => tx('Czarne pióro wetknięte w płot.', 'A black feather stuck in a fence.') },
      { opis: () => tx('Dwa patyki ułożone na krzyż.', 'Two sticks laid crosswise.') },
      { opis: () => tx('Podkowa rzucona w trawę.', 'A horseshoe tossed into the grass.') },
    ],
    dobryZnak: () => tx('Czarne pióro. Licho siedzi dalej i jeszcze cię nie widzi – zajdziesz je od tyłu.', 'The black feather. Licho sits further on and hasn’t seen you yet – you will come up behind it.'),
    zlyZnak: () => tx('Zły znak… Coś chichocze za plecami. Licho już wie, że idziesz.', 'A bad sign… Something giggles behind you. Licho knows you are coming.'),
    rozmowa: () => tx('Licho siedzi w trawie i liczy drobne. „Osiem… dziewięć… Zaraz, ta już była”. Zaczyna od początku. Jeszcze cię nie zauważyło.', 'Licho sits in the grass, counting coins. “Eight… nine… Wait, I counted that one.” It starts over. It hasn’t noticed you yet.'),
    pokojowo: () => tx(`Rzuć mu ${cenaLicha()}`, `Toss it ${cenaLicha()}`),
    odejdz: () => tx('Wycofaj się', 'Back away'),
    walcz: () => tx('⚔ Przepędź Licho', '⚔ Drive Licho away'),
    nagrodaTekst: () => tx('Licho zgarnia pieniądze w obie garście i daje drapaka.', 'Licho scoops up the coins in both hands and scurries off.'),
    gniew: () => tx('👁 Licho chichocze – pech!', '👁 Licho giggles – ill luck!'),
    pokonana: () => tx('Licho piszczy i rozwiewa się jak dym. Zostało tylko jego oko.', 'Licho squeals and drifts away like smoke. Only its eye remains.'),
    trofeum: 'oko_licha',
  },
};

/** Ogólne napisy legend. */
export const LEGENDY_TEKSTY = {
  get idz() { return tx('Idę tropem', 'I follow the trail'); },
  get zostaw() { return tx('Zostawiam to', 'I leave it'); },
  get zbadaj() { return tx('Zbadaj', 'Examine'); },
  get zbadajZnak() { return tx('Zbadaj znak', 'Examine the sign'); },
  get znakTytul() { return tx('Znak przy rozwidleniu', 'A sign at the fork'); },
  get wybierz() { return tx('Idę tą drogą', 'I take this way'); },
  get inny() { return tx('Obejrzę inne', 'I’ll look at the others'); },
  get rozwidlenie() { return tx('Rozwidlenie – obejrzyj znaki', 'The fork – look at the signs'); },
  get proba() { return tx('Przy rozwidleniu leżą trzy znaki. Który pasuje do wskazówki?', 'Three signs lie at the fork. Which one fits the clue?'); },
  get finalCel() { return tx('Miejsce legendy', 'The legend’s place'); },
  get porozmawiaj() { return tx('Porozmawiaj', 'Talk'); },
  get dzisJuz() { return tx('Dziś już tu byłeś – legenda wróci jutro.', 'You have been here today – the legend returns tomorrow.'); },
  get bezMonet() { return tx(`Potrzebujesz ${LEGENDY.licho.moneta} ${LEGENDY.licho.moneta === 1 ? 'monety' : 'monet'}.`, `You need ${cenaLicha()}.`); },
  get blednaOdpowiedz() { return tx('„Źle!” Słońce uderza ci do głowy.', '“Wrong!” The sun strikes your head.'); },
  get naprawiasz() { return tx('Naprawiasz linkę…', 'Mending the line…'); },
  nagroda(exp: number, zloto: number) { return tx(`+${zloto} monet, +${exp} EXP i trofeum legendy.`, `+${zloto} coins, +${exp} EXP and the legend’s trophy.`); },
};

/** Pierwsza odpowiedź jest poprawna, przyciski są tasowane. */
export const PYTANIA_POLUDNICY: { pytanie: () => string; odp: (() => string)[] }[] = [
  {
    pytanie: () => tx('Południca wskazuje sierpem na gruszę. „Rano jej cień miał dziesięć kroków długości. Potem ledwie trzy. Teraz znów ma dziesięć. Co się z nim stanie za chwilę?”', 'The Noon Witch points her sickle at a pear tree’s shadow. “This morning it was ten paces long. Then barely three. Now it’s ten again. What will it do next?”'),
    odp: [() => tx('Wydłuży się', 'Get longer'), () => tx('Skróci się', 'Get shorter'), () => tx('Zostanie taki sam', 'Stay the same')],
  },
  {
    pytanie: () => tx('„Pełny dzban waży sześć funtów. Gdy wyleję połowę wody, waży cztery. Ile waży sam dzban?”', '“A full jug weighs six pounds. When I pour out half the water, it weighs four. How much does the empty jug weigh?”'),
    odp: [() => tx('Dwa funty', 'Two pounds'), () => tx('Trzy funty', 'Three pounds'), () => tx('Cztery funty', 'Four pounds')],
  },
  {
    pytanie: () => tx('„Dwóch ojców i dwóch synów przyszło na żniwa. Każdy dostał po sierpie, a sierpy rozdałam tylko trzy. Jak to możliwe?”', '“Two fathers and two sons came for the harvest. Each got a sickle, but I handed out only three. Who came?”'),
    odp: [() => tx('Dziadek, ojciec i syn', 'Grandfather, father and son'), () => tx('Dwóch braci i kuzyn', 'Two brothers and a cousin'), () => tx('Dwóch braci i ich ojciec', 'Two brothers and their father')],
  },
];
