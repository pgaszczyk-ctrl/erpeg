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

interface Znak { opis: () => string }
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
    slad: () => tx('Pocięte gałązki', 'Cut twigs'),
    podpowiedz: () => tx('Między pniami ktoś pociął gałązki i ułożył je w znak…', 'Someone has cut twigs between the trunks and laid them in a sign…'),
    tytul: () => tx('🌲 Ślad gospodarza lasu', '🌲 The forest keeper’s sign'),
    wstep: () => tx('To nie robota drwala. Stary leśnik mówił: Borowy, gospodarz lasu, wiąże swoje ścieżki łykiem – kto pójdzie za węzłem, trafi do jego polany. Kto pójdzie złą drogą, rozgniewa go.\n\nDalej ścieżka się rozwidla. Idziesz?', 'This is no woodcutter’s work. The old forester used to say: Borowy, the keeper of the forest, ties his paths with bast – follow the knot and you reach his glade. Take the wrong path and you anger him.\n\nFurther on the path forks. Will you go?'),
    znaki: [
      { opis: () => tx('Węzeł z łyka zawiązany na gałęzi.', 'A knot of bast tied round a branch.') },
      { opis: () => tx('Świeżo złamana gałązka – przełom jeszcze jasny.', 'A freshly snapped twig – the break still pale.') },
      { opis: () => tx('Kopczyk z trzech kamieni.', 'A little cairn of three stones.') },
    ],
    dobryZnak: () => tx('Węzeł z łyka – to jego znak. Ścieżka prowadzi łukiem między pniami.', 'A bast knot – his sign. The path curves away between the trunks.'),
    zlyZnak: () => tx('Ścieżka zawraca… Las ucichł, coś cię obserwuje. Borowy wie, że nie szanujesz jego znaków.', 'The path turns back… The forest goes quiet, something is watching. Borowy knows you ignored his signs.'),
    rozmowa: () => tx('Na polanie stoi wysoki starzec w płaszczu z liści, wsparty na kosturze. Patrzy długo, a las wokół szumi jak oddech.\n„Przyszedłeś moją ścieżką. Czego chcesz w moim lesie?”', 'A tall old man in a cloak of leaves stands in the glade, leaning on a staff. He looks at you for a long time and the forest breathes around you.\n“You came by my path. What do you want in my forest?”'),
    pokojowo: () => tx('Pokłoń się gospodarzowi lasu', 'Bow to the keeper of the forest'),
    odejdz: () => tx('Odejdź cicho', 'Leave quietly'),
    walcz: () => tx('⚔ Zmierz się z nim', '⚔ Challenge him'),
    nagrodaTekst: () => tx('Borowy kiwa głową i wręcza ci gałązkę. „Las cię zapamięta.” Znika między drzewami.', 'Borowy nods and hands you a twig. “The forest will remember you.” He vanishes among the trees.'),
    gniew: () => tx('🌲 Borowy unosi kostur – las się gniewa!', '🌲 Borowy raises his staff – the forest is angry!'),
    pokonana: () => tx('Borowy rozsypuje się w liście. W mchu leży jego gałązka.', 'Borowy crumbles into leaves. His twig lies in the moss.'),
    trofeum: 'galazka_borowego',
  },
  baba_wodna: {
    slad: () => tx('Mokre odciski', 'Wet footprints'),
    podpowiedz: () => tx('Od ścieżki ku wodzie prowadzą mokre odciski bosych stóp…', 'Wet bare footprints lead from the path towards the water…'),
    tytul: () => tx('💧 Mokre ślady przy brzegu', '💧 Wet tracks by the bank'),
    wstep: () => tx('Ktoś wyszedł z wody i wrócił. Rybacy mówią o Babie Wodnej: pierze płótno nocą i suszy je na trzcinie, a kto jej pomoże, tego woda nie weźmie. Szukaj płótna na trzcinie – nie śladów rybaka.\n\nIdziesz za śladami?', 'Someone came out of the water and went back. Fishermen speak of the Water Hag: she washes linen at night and dries it on the reeds, and whoever helps her is spared by the water. Look for linen on the reeds – not a fisherman’s marks.\n\nWill you follow the tracks?'),
    znaki: [
      { opis: () => tx('Mokre płótno rozwieszone na trzcinie.', 'Wet linen hung on the reeds.') },
      { opis: () => tx('Porzucony spławik i zwinięta żyłka.', 'A dropped float and coiled line.') },
      { opis: () => tx('Odcisk buta z ćwiekami w błocie.', 'A hobnailed boot print in the mud.') },
    ],
    dobryZnak: () => tx('Płótno na trzcinie – jej. Ślady biegną wzdłuż brzegu.', 'Linen on the reeds – hers. The tracks run along the bank.'),
    zlyZnak: () => tx('To ślady rybaka… Na wodzie rosną kręgi. Baba Wodna widzi, że szukasz nie tego, co trzeba.', 'Those are a fisherman’s marks… Rings spread on the water. The Water Hag sees you looking for the wrong thing.'),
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
    wstep: () => tx('W upalne południe po polach chodzi Południca. Kto pracuje w skwarze, temu zadaje pytania – a kto nie odpowie, tego dopadnie udar. Babcia mówiła: idź tam, gdzie leży wianek z maków, nie tam, gdzie sierp.\n\nIdziesz na pole?', 'On a hot noon the Noon Witch walks the fields. She asks riddles of anyone working in the heat – and whoever fails is struck by heatstroke. Grandma used to say: go where the poppy wreath lies, not where the sickle is.\n\nWill you go into the field?'),
    znaki: [
      { opis: () => tx('Wianek z maków na miedzy.', 'A poppy wreath on the balk.') },
      { opis: () => tx('Sierp wbity w ziemię.', 'A sickle stuck into the ground.') },
      { opis: () => tx('Porzucony słomkowy kapelusz.', 'A dropped straw hat.') },
    ],
    dobryZnak: () => tx('Wianek z maków – jej znak. Trop prowadzi w głąb pola.', 'The poppy wreath – her sign. The trail leads into the field.'),
    zlyZnak: () => tx('Złe miejsce… Słońce nagle pali mocniej. Południca już cię widzi.', 'The wrong place… The sun suddenly burns harder. The Noon Witch has already seen you.'),
    rozmowa: () => tx('W drżącym od upału powietrzu stoi wysoka kobieta w bieli, z sierpem w dłoni. Mówi cicho, a każde słowo pali jak słońce:\n„Odpowiesz na moje pytanie?”', 'In the shimmering heat stands a tall woman in white, a sickle in her hand. She speaks softly and every word burns like the sun:\n“Will you answer my question?”'),
    pokojowo: () => tx('Odpowiem na pytanie', 'I will answer'),
    odejdz: () => tx('Uciekaj w cień', 'Run for the shade'),
    walcz: () => tx('⚔ Stań do walki', '⚔ Stand and fight'),
    nagrodaTekst: () => tx('Południca opuszcza sierp. „Mądrze.” Zostawia ci sierp na miedzy i rozpływa się w drżącym powietrzu.', 'The Noon Witch lowers her sickle. “Wisely.” She leaves her sickle on the balk and melts into the shimmering air.'),
    gniew: () => tx('☀ Południca unosi sierp – udar!', '☀ The Noon Witch raises her sickle – heatstroke!'),
    pokonana: () => tx('Południca znika w drżącym powietrzu. Na ziemi leży jej sierp.', 'The Noon Witch vanishes into the shimmering air. Her sickle lies on the ground.'),
    trofeum: 'sierp_poludnicy',
  },
  licho: {
    slad: () => tx('Rozsypana sól', 'Spilled salt'),
    podpowiedz: () => tx('Na ścieżce ktoś rozsypał sól… a obok coś mrugnęło jednym okiem.', 'Someone has spilled salt on the path… and something nearby blinked one eye.'),
    tytul: () => tx('👁 Rozsypana sól', '👁 Spilled salt'),
    wstep: () => tx('Rozsypana sól to zły znak – Licho jest blisko. Chude, obdarte, z jednym okiem; przynosi pecha. Mówią, że Licho siedzi tam, gdzie leży czarne pióro. Lepiej go nie wywoływać… ale jeśli już, to od strony, gdzie się nie spodziewa.\n\nIdziesz?', 'Spilled salt is a bad sign – Licho is near. Thin, ragged, one-eyed; it brings ill luck. They say Licho sits where a black feather lies. Better not to wake it… but if you do, come from where it doesn’t expect.\n\nWill you go?'),
    znaki: [
      { opis: () => tx('Czarne pióro wetknięte w płot.', 'A black feather stuck in a fence.') },
      { opis: () => tx('Dwa patyki ułożone na krzyż.', 'Two sticks laid crosswise.') },
      { opis: () => tx('Podkowa rzucona w trawę.', 'A horseshoe tossed into the grass.') },
    ],
    dobryZnak: () => tx('Czarne pióro. Licho siedzi dalej i jeszcze cię nie widzi – zajdziesz je od tyłu.', 'The black feather. Licho sits further on and hasn’t seen you yet – you will come up behind it.'),
    zlyZnak: () => tx('Zły znak… Coś chichocze za plecami. Licho już wie, że idziesz.', 'A bad sign… Something giggles behind you. Licho knows you are coming.'),
    rozmowa: () => tx('W zaroślach siedzi chude, obdarte stworzenie z jednym wielkim okiem. Jeszcze cię nie widzi – grzebie w ziemi i mruczy pod nosem.', 'A thin, ragged creature with one huge eye squats in the brush. It hasn’t noticed you yet – it digs in the dirt, muttering.'),
    pokojowo: () => tx('Rzuć mu monetę na odczepnego', 'Toss it a coin to be rid of it'),
    odejdz: () => tx('Odejdź, nie wywołuj Licha', 'Walk away, don’t wake Licho'),
    walcz: () => tx('⚔ Przepędź Licho', '⚔ Drive Licho away'),
    nagrodaTekst: () => tx('Licho łapie monetę, chichocze i znika w zaroślach. Pecha nie zostawiło.', 'Licho grabs the coin, giggles and vanishes into the brush. It left no ill luck behind.'),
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
  get bezMonet() { return tx('Nie masz monety…', 'You have no coin…'); },
  get blednaOdpowiedz() { return tx('„Źle!” Słońce uderza ci do głowy.', '“Wrong!” The sun strikes your head.'); },
  get naprawiasz() { return tx('Naprawiasz linkę…', 'Mending the line…'); },
  nagroda(exp: number, zloto: number) { return tx(`+${zloto} monet, +${exp} EXP i trofeum legendy.`, `+${zloto} coins, +${exp} EXP and the legend’s trophy.`); },
};

/** Pytania Południcy (prosto, o polu i słońcu). Pierwsza odpowiedź dobra – kolejność przycisków tasowana. */
export const PYTANIA_POLUDNICY: { pytanie: () => string; odp: (() => string)[] }[] = [
  { pytanie: () => tx('Co rośnie, choć nikt go nie sieje, i kłuje, choć nie ma zębów?', 'What grows though no one sows it, and stings though it has no teeth?'), odp: [() => tx('Pokrzywa', 'A nettle'), () => tx('Żyto', 'Rye'), () => tx('Mak', 'A poppy')] },
  { pytanie: () => tx('Kiedy cień jest najkrótszy?', 'When is a shadow shortest?'), odp: [() => tx('W samo południe', 'At high noon'), () => tx('O świcie', 'At dawn'), () => tx('O zmierzchu', 'At dusk')] },
  { pytanie: () => tx('Z czego piecze się chleb?', 'What is bread baked from?'), odp: [() => tx('Z mąki ze zboża', 'Flour from grain'), () => tx('Z maku', 'Poppy seeds'), () => tx('Ze słomy', 'Straw')] },
  { pytanie: () => tx('Co robi rozsądny żniwiarz w największy skwar?', 'What does a wise reaper do in the worst heat?'), odp: [() => tx('Odpoczywa w cieniu i pije wodę', 'Rests in the shade and drinks water'), () => tx('Kosi szybciej', 'Reaps faster'), () => tx('Zdejmuje kapelusz', 'Takes off his hat')] },
  { pytanie: () => tx('Co rano wstaje zza lasu, a wieczorem chowa się za pole?', 'What rises behind the forest every morning and hides behind the field at night?'), odp: [() => tx('Słońce', 'The sun'), () => tx('Księżyc', 'The moon'), () => tx('Mgła', 'Fog')] },
];
