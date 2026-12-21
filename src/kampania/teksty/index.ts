import type { Lang, Txt } from '../../i18n';
import { opisPunktu, t, tytuly, type IdPunktu } from './punkty';
export { opisPunktu, etapy, type IdPunktu } from './punkty';

type Wynik = 'piec' | 'pompa' | 'klan';
/** A read-only view over Q02. Supply only names from known public map features. */
export interface Kontekst {
  jezyk?: Lang;
  status?: 'oferta' | 'aktywna' | 'koniec';
  proby?: readonly string[];
  odlozona?: boolean;
  wariant?: string;
  wozPieca?: boolean;
  miejsce?: string;
  podetap?: number;
  wiedza?: { arkion: boolean; kometa: boolean };
  pytania?: readonly string[];
  tytul?: string;
  sluzba?: 'straz' | 'cywil' | 'pierwsza';
  powiernik?: 'julka' | 'marcin' | 'piekarka';
  trop?: '2A' | '2B' | '2C';
  tropy?: readonly string[];
  propozycja?: Wynik;
  zakonczenie?: Wynik;
  kopia?: boolean;
  cien?: boolean;
  luska?: boolean;
  lukMarcina?: boolean;
  klimat?: 'suchy' | 'zimny' | 'cieply';
  pogoda?: 'deszcz' | 'wiatr' | 'sucho' | 'snieg';
  bron?: 'luk' | 'inna' | 'brak';
  wozDostepny?: boolean;
  zagrozenie?: 'naped' | 'chochliki';
}

// This guard also applies to names imported from map data and saved journal entries.
export function nazwaDlaGracza(tekst: string, k: Kontekst, neutralna: Txt): string {
  const mineral = k.wiedza?.arkion;
  if ((!mineral && /arkion|ogień wieków|fire of ages/i.test(tekst)) ||
      (!(mineral && k.wiedza?.kometa) && /komet|comet|arkionid/i.test(tekst))) {
    return neutralna[k.jezyk ?? 'pl'];
  }
  return tekst;
}

const koszty: Record<Wynik, Txt> = {
  piec: t('Bryła zostaje pod piecem. Do pompy trzeba będzie wozić drewno.', 'The stone stays under the oven. The pump will need firewood deliveries.'),
  pompa: t('Pompa dostanie bryłę na pożyczkę. Piekarka na razie upiecze chleb raz dziennie.', 'The pump gets the stone on loan. For now the baker can bake once a day.'),
  klan: t('Pompa ogrzeje piec odzyskaną parą. Tylko klan będzie mógł naprawiać zawory.', 'Steam recovered from the pump will heat the oven. Only the clan may repair the valves.'),
};
const zlecenia: Record<Wynik, Txt> = {
  piec: t('Na tablicy czeka zlecenie dostawy opału do pompy.', 'The board has a job delivering firewood to the pump.'),
  pompa: t('Piekarka szuka oszczędniejszego palnika.', 'The baker needs a more efficient burner.'),
  klan: t('Trzeba sprawdzić pierwszy rachunek za serwis.', 'Someone needs to check the first repair bill.'),
};
const pomoc = {
  julka: t('Przy pierwszej dźwigni pomoże ci ktoś ze straży.', 'The guard will help with the first lever.'),
  marcin: t('Na szkicu widać boczne wejście do składu.', 'Marcin marked the side entrance.'),
  piekarka: t('U piekarki są już części od sąsiadów. Wystarczą na jedną naprawę wozu.', 'The neighbours set aside parts for one wagon repair.'),
};

const proby = {
  '3B': [
    t('Wyceluj różdżką w zatrzask. Obserwuj manę.', 'Aim the wand at the catch. Watch your mana.'),
    t('Uderz zatrzask nasyconym narzędziem.', 'Hit the catch with the infused tool.'),
    t('Odłóż narzędzia. Sprawdź wodę obok kamienia.', 'Put the tools down. Check the water by the stone.'),
  ],
  '6E': [
    t('Nałóż zapis z pieca na odczyt próbki.', 'Overlay the oven trace on the sample reading.'),
    t('Porównaj daty w księdze skarg.', 'Compare dates in the complaints book.'),
    t('Dopasuj trzy obserwacje do rysunku nieba.', 'Match three observations to the star chart.'),
  ],
  '8B': [
    t('Odczytaj ciśnienie ze stroika.', 'Use the tuning fork to check the pressure.'),
    t('Zwolnij hamulec przy ograniczniku.', 'Release the brake at the stop block.'),
    t('Przestaw zwrotnicę i osłoń mechanika.', 'Switch the track and cover the mechanic.'),
  ],
};

// Each note concerns what the player knows on arrival. The two discoveries unlock on completion.
function notatka(id: IdPunktu, k: Kontekst): Txt {
  switch (id) {
    case '1A': return t('Przy okienku straży czeka piekarka. Dyżurny i Julka słuchają jej zgłoszenia.', 'The baker is at the guard post. Julka and the duty clerk are listening to her report.');
    case '1B': return k.kopia ? t('Mam odbitkę zgłoszenia. Zniknął mosiężny smok.', 'I have a copy of the report. A brass dragon is missing.') : t('Z pieca zniknął mosiężny smok.', 'A brass dragon is missing from the oven.');
    case '1C': return t('Piec wygasł, ale blachy wciąż dzwonią.', 'The oven is out, but the trays still rattle.');
    case '1D': return t('Julka widziała, gdzie spadła łuska. Złota strzałka prowadzi do Julki. Zaczeka, jeśli zostanę w tyle.', 'Julka saw where the scale fell. The gold arrow points to her. She’ll wait for me.');
    case '2A': return t('Pod łuską były ślady chochlików. Dogonię tragarza, pokonam obstawę i przeszukam skrzynię.','Imp prints under the scale. Catch the carrier, beat the guards and search the crate.');
    case '2B': return t('Chochliki schowały zawór w worku. Ciepło zdradzi, w którym. Mogę zmienić trop w dzienniku.','The imps hid the valve in a sack. Its heat will give it away. I can change leads in the journal.');
    case '2C': return t('Chochliki lubią ciepły metal. Zostawię gorącą pokrywkę przy skrzyni, odejdę na 8 m i wrócę po zawór.','Imps love warm metal. Leave a hot lid by the crate, retreat 8 m and return for the valve.');
    case '2D': return t('Na zaworze widnieje siódemka. Pokażę go alchemiczce. Może wie, dlaczego wciąż jest gorący.', 'A seven on the valve. I’ll ask the alchemist why it’s still hot.');
    case '3A': return t('Zawór trzeba z powrotem przykręcić do pieca.', 'The valve needs to go back on the oven.');
    case '3B': return t('Trzy gwizdy. Niski, wysoki, środkowy. Z włazu wypadł guzik munduru.', 'Three whistles. Low, high, middle. A uniform button fell out of the hatch.');
    case '3C': return t('Różdżka kieruje zaklęciem. Esencja działa przy uderzeniu. Kamień grzeje sam.', 'A wand directs a spell. Essence acts on impact. The stone heats on its own.');
    case '3D': return t('Za bramą leży płaszcz straży.', 'A guard’s cloak lies beyond the gate.');
    case '4A': return t('Klamra Marcina ma ten sam numer co zawór. Co oznacza jabłko?', 'Marcin’s buckle bears the valve’s number. What does the apple mean?');
    case '4B': return t('Dwa stroiki wymagają 3 rud miedzi, 2 zębatek i 1 nici lub włóczki.', 'Two tuning forks need 3 copper ore, 2 gears and 1 thread or yarn.');
    case '4C': return t('Jeden stroik został przy piecu. Drugi mam przy sobie.', 'One fork stayed with the oven. I have the other.');
    case '5A': return k.wiedza?.arkion ? t('To arkion. Część brył wciąż leży tam, gdzie spadły. Inne rozwieźli kupcy.', 'It’s arkion. Some stones still lie where they fell. Traders carried others away.') : t('Obie próbki drgają tak samo.', 'The two samples vibrate in unison.');
    case '5B': case '5C': case '5D': return k.tropy?.length ? t('Mam jeden dowód. Potrzebuję drugiego.', 'I have one piece of evidence. I need another.') : t('Na kopii dla patrolu ktoś wytarł adres.', 'Someone erased the address on the patrol copy.');
    case '5E': return t('Dwa tropy prowadzą do Marcina.', 'Two leads point to Marcin.');
    case '6A': return t('Brakuje połowy znaku. W składzie nr 7 przechowują formę.', 'Half the mark is missing. Depot No. 7 holds the mould.');
    case '6B': return t('Mam odlew znaku z zaworu.', 'I have a cast of the valve mark.');
    case '6C': return t('Zniknęły tylko pieczone jabłka. Na pokrywie widać ślad pazura.', 'Only the baked apples are gone. There’s a claw mark on the lid.');
    case '6D': return t('Cień skręcił za smugą pary.', 'The shadow turned to follow the steam.');
    case '6E': return t('Dokument przyznaje piekarzom prawo do bryły na czas pracy pieca.', 'The deed grants the family use of the stone while the oven is in service.');
    case '6F': return k.wiedza?.arkion && k.wiedza.kometa ? t('Po tysiącu lat wraca kometa Arkion. Kamień z pieca nosi jej imię.', 'The comet Arkion is back after a thousand years. The stone in the oven bears its name.') : t('Mam pieczęć i zapis z archiwum.', 'I have the seal and the archive record.');
    case '7A': return t('Pełna pieczęć pozwoli wstrzymać odbiór.', 'The complete seal can stop the collection.');
    case '7B': return t('Odbiór wstrzymany. Pompa wciąż wymaga pracy rąk.', 'Collection is on hold. The pump still runs on muscle.');
    case '7C': return t('Mocowania wymagają 2 rud żelaza, 3 zębatek i 2 garści sadzy.', 'The mounts need 2 iron ore, 3 gears and 2 handfuls of soot.');
    case '7D': return t('Trzeba odzyskać kocioł na opał.', 'We need to recover the wood-fired boiler.');
    case '8A': case '8B': return k.powiernik ? pomoc[k.powiernik] : t('Do kotła prowadzą dwie drogi.', 'Two routes lead to the boiler.');
    case '8C': return t('Droga do kotła jest wolna.', 'The way to the boiler is clear.');
    case '8D': return k.propozycja ? koszty[k.propozycja] : t('Mamy jeden zapasowy kocioł i jedną bryłę.', 'We have one spare boiler and one stone.');
    case '8E': return k.zakonczenie ? zlecenia[k.zakonczenie] : t('Piekarka dała mi dwa jabłka.', 'The baker gave me two apples.');
  }
}

export function widokEtapu(id: string, k: Kontekst = {}) {
  const l = k.jezyk ?? 'pl';
  const { nazwa, cel } = opisPunktu(id, k.wariant, l);
  const i = id as IdPunktu;
  const krok = id === '3B' || id === '6E' || id === '8B' ? proby[id][k.podetap ?? 0] : undefined;
  const miejsce = nazwaDlaGracza(k.miejsce?.trim() || nazwa, k, t(nazwa,nazwa));
  const zadanie = k.status === 'koniec' ? t('Sprawdź wiadomość od gołębia.', 'Read the pigeon’s message.') :
    id === '1D' && k.luska ? t('Wybierz trop po oględzinach.', 'Pick a lead after the inspection.') :
    id === '8D' && k.propozycja ? t('Potwierdź lub zmień decyzję.', 'Confirm or revise your decision.') :
    id === '8A' && k.podetap === 1 ? t('Odeprzyj III falę lub wybierz boczny tor.', 'Repel wave III or take the side track.') :
    id === '2B' && (k.pogoda === 'sucho' || k.klimat === 'suchy') ? t('Znajdź worek z roztopionym woskiem.', 'Find the sack with melted wax.') : krok;
  return { nazwa, cel: zadanie?.[l] ?? cel, miejsce, tytul: tytuly[Number(id[0])][l], wpis: notatka(i,k)[l] };
}

function kwestie(id: IdPunktu, k: Kontekst): Txt[] {
  const suchy = k.klimat === 'suchy';
  switch (id) {
    case '1A': return [
      t('Julka pomaga dziś dyżurnemu przyjmować zgłoszenia. Do okienka podchodzi piekarka i kładzie na ladzie dwie okopcone śruby.',
        'Julka is sorting forms at the guard post. A woman in an apron sets two sooty screws down in front of the duty clerk.'),
      t('Piekarka — Ukradli mi smoka.\nDyżurny straży — A jak duży był ten smok?\nPiekarka — Ważył osiem kilo. I był przykręcony dwiema śrubami do ciężkiej podstawki.',
        'Baker — Someone stole my dragon.\nClerk — How big?\nBaker — Eight kilos. Fastened to a heavy base with two screws.'),
      t('Piekarka — No co się tak patrzycie? Mosiężny był. To zawór, którym wypuszczam parę z pieca. Bez niego nie upiekę chleba.',
        'Baker — Brass. It’s the valve I use to let steam out of the oven. I can’t bake today without it.'),
      k.sluzba==='cywil'
        ? t('Dyżurny straży — Ja przyjmę zgłoszenie, a Julkę wyślę do piekarni. Pomożesz jej obejrzeć piec?',
          'Clerk — I’ll take the report. Julka is on duty with me today. Will you help her inspect the oven?')
        : t('Dyżurny straży — No, to macie z Julką pierwszą wspólną sprawę. Ja wpiszę kradzież do księgi, a wy sprawdźcie, co się stało w piekarni.',
          'Clerk — I’m keeping the duty log today. Julka has finished training too. You two will look into this together.'),
      k.sluzba==='cywil'
        ? t('Julka — Podpiszesz się jako świadek zgłoszenia? Potwierdzasz tylko, że piekarka zgłosiła przy tobie kradzież. Samej kradzieży przecież żadne z nas nie widziało.',
          'Julka — I need someone to witness the report. Your signature only confirms you heard the baker’s account. Neither of us saw the theft.')
        : t('Julka — Ja spiszę, co mówi piekarka, a ty podpisz się tutaj. Wtedy będzie wiadomo, kto prowadzi sprawę.',
          'Julka — I’ll write down what the baker says. Will you sign here? That way the post knows who took the case.'),
      t('Julka — Tylko mocniej przyciśnij pióro, żeby podpis odbił się przez kalkę na ostatniej kartce.',
        'Julka — Press hard. There’s carbon paper underneath.'),
    ];
    case '1B': return [
      k.wozPieca?t('Piekarka — Pomóżcie mi odchylić płachtę. Piec mam tu, na wozie. Zobaczcie, co mi zostało ze smoka.','The baker lifts the cover of her wagon and puts the screws back on the shelf. Julka looks inside with you.'):
        t('Piekarka — Chodźcie do pieca. Pokażę wam, gdzie stał smok i jak to wszystko rano zastałam.','The baker opens the door and puts the screws back on the shelf by the oven. Julka kneels by the empty base.'),
      t('Piekarka — Tu, przy tych dwóch otworach, miał ogon. A śruby ktoś mi równiutko ułożył na półce, o tak, jedna obok drugiej.','Baker — The tail went here. See those holes? I found the screws on the shelf. Just like this, side by side.'),
      t('Julka — Podstaw rękę pod rurę. Czujesz, jakie ciepłe powietrze z niej leci? I jeszcze ta blacha na półce tak dziwnie dzwoni.','Julka — Warm air is still coming from the pipe. Hear that tray rattling on the shelf? Let’s see what’s shaking it.'),
    ];
    case '1C': return [
      k.pogoda === 'deszcz' || k.pogoda === 'wiatr' ? t('Piekarka — Zajrzyjcie pod daszek. Ktoś mi tam po workach z mąką łaził. Widzicie te małe ślady?','Baker — Under the awning! Someone walked over the flour sacks.') :
        t('Piekarka — A kto mi tu po mące chodził? Popatrzcie tylko, jakie małe stópki!','Baker — Look at the flour. Such tiny footprints!'),
      t('Julka — Ślady prowadzą na zewnątrz. Zanim za nimi pójdziemy, zdejmijmy tę blachę. Chcę sprawdzić, czy półka też drży.','Julka — The prints lead outside. Before we follow them, let’s move that tray. Maybe the whole shelf is shaking.'),
    ];
    case '1D': return [
      k.luska?t('Julka — Pamiętasz, jak połyskiwała tamta łuska? Takie same zielone drobinki widziałam w mące przy piecu.','Julka — Remember that scale? I saw flecks just like it in the flour.'):
        t('Julka — Ależ ta zielona łuska jest ciepła! Powąchaj. Mnie to pachnie dymem i pieczonym jabłkiem.','A green scale glints in the flour. It’s still warm and smells of smoke and baked apple.'),
      t('Julka — Widzisz te małe ślady w mące? Łuska spadła prosto na nie. Czyli zanim smok nadleciał, ktoś już tędy szedł.','Julka — Under the scale! The same little tracks as at the oven. They were here before the dragon flew over.'),
      t('Julka — To chochliki! Znam te ślady z naszej spiżarni. Kiedyś zabrały nam garnek z zupą. Jak wystygła, oddały go razem z zupą.','Julka — I’ve seen prints like these in our pantry. Imps! They take anything warm. See where they dragged a sack?'),
      t('Julka — Widzisz tę smugę mąki? Tędy ciągnęły worek. Możesz jeszcze dogonić tragarza albo po cichu przeszukać worki.','Julka — Follow the flour and fight the carrier, or quietly search the sacks. Maybe they’d even trade the valve for a hot lid.'),
      t('Julka — A może wymienią zawór na gorącą pokrywkę? Ja tymczasem zapytam alchemiczkę, czemu łuska wciąż jest ciepła. Co wybierasz?','Julka — I’ll fetch the alchemist. Maybe she knows why that scale is warm. How will you get the valve?'),
    ];
    case '2A': return [t('Spod wieka skrzyni wystaje znajomy mosiężny ogon. Tuż obok leży srebrna łyżka, której chochliki nawet nie tknęły.','A brass tail sticks out of the crate. Beside it lies a silver spoon. The imps never touched it.')];
    case '2B': return [suchy || k.pogoda === 'sucho' ? t('Każdy z trzech worków ma woskową pieczęć. Jeśli zawór jest jeszcze gorący, na jednym z nich wosk powinien się roztopić.','Three sacks, all sealed with wax. A hot valve inside one should have melted its seal.') :
      t('Wszystkie trzy worki są mokre. Tam, gdzie gorący zawór dotyka płótna, powinno już być sucho.','Rain soaked the sacks. The fabric should be dry where the hot valve touches it.')];
    case '2C': return [t('Za skrzynią chichoczą chochliki. Podgrzej pokrywkę na żarze, zostaw ją przy skrzyni i oddal się o osiem metrów.','Something giggles behind the crate. A lid rests on the embers. Heat it, leave it by the crate and step back eight metres.')];
    case '2D': return [
      t('Julka — Daj mi na chwilę tego smoka. O, na brzuchu ma wybitą siódemkę! Pokażmy go alchemiczce.', 'Julka is already there. You hand the alchemist the valve. A seven is stamped on the dragon’s brass belly.'),
      k.trop === '2B' ? t('Alchemiczka — Skąd było wiadomo, w którym worku szukać smoka?\n— Ciepło było czuć nawet przez płótno.\n— A piec wygasł kilka godzin temu. Do tej pory mosiądz powinien już wystygnąć.', 'Alchemist — How did you find the valve?\n— I could feel the heat through the sack.\n— But the burner went out hours ago. Where’s that heat coming from?') :
      k.trop === '2C' ? t('Alchemiczka — I co, spodobała im się pokrywka?\n— Ledwie zdążyła się nagrzać, a już ją zabrały. W zamian zostawiły zawór.\n— No proszę, a tyle się mówi, że chochliki kradną. Z nimi po prostu trzeba się umieć targować.', 'Alchemist — What happened to the lid?\n— It vanished as soon as it got hot. They left the valve.\n— So a bit of warmth was all they wanted.') :
      t('Alchemiczka — Myślisz, że za taki zawór można dostać dużo pieniędzy?\n— Pewnie mniej niż za srebrną łyżkę, a tę chochliki zostawiły.\n— Bo przy łyżce łapek sobie nie ogrzeją. A ten smok wciąż jest ciepły, choć piec dawno wygasł.', 'Alchemist — How much was the valve worth?\n— Less than the silver spoon. And they left the spoon behind.\n— Feel the valve. Still warm, isn’t it? The oven went out hours ago.'),
      k.proby?.includes('mikstura') ? t('Alchemiczka — Zanim przykręcimy zawór, musimy go schłodzić. Pamiętasz jeszcze, jak się warzy esencję mrozu?', 'Alchemist — You’ve passed the brewing trial. Remember the recipe?') :
      t('Alchemiczka — Zawór jest za gorący, żeby go przykręcić. Schłodzimy go esencją mrozu. Masz może 5 warzyw i 2 grzyby? Tyle nam trzeba na jeden flakon.', 'Alchemist — We need to cool the valve before we fit it. Let’s brew some frost. Do you have 5 vegetables and 2 mushrooms?')];
    case '3A': return [t('Gdy przykręcasz smoka do podstawki, jego łuski unoszą się z gwizdem. Najpierw dolna, potem górna i na końcu środkowa. Spod klapy włazu wypada guzik od munduru straży.\nPiekarka — A ja wczoraj słyszałam, jak ktoś od spodu stukał w tę klapę. Byłam pewna, że to znowu rury.', 'Three brass scales lift in turn. Bottom, top, middle. A guard uniform button drops out of the hatch.\nBaker — Someone knocked from below yesterday. I thought it was the pipes.')];
    case '3B': return [[
      t('Majster — To ja tu pilnuję kotłowni. Zatrzask się zaciął, ale jak go schłodzimy, powinien puścić. Spróbuj moją różdżką.', 'Mechanic — Here, borrow my wand. Try freezing the catch.'),
      t('Majster — A teraz spróbuj młotkiem. Wczoraj nasyciłem go mrozem, więc dobrze się przyjrzyj, gdzie masz palce.', 'Mechanic — Now take the hammer. I infused it with frost yesterday. Watch where you tap.'),
      t('Majster — Palnik zgasł, a woda w misce dalej się grzeje. I jak ja mam piekarce policzyć za opał? Od trzydziestu lat się nad tym głowię.', 'Mechanic — The burner’s out, but the water’s still heating up. That’s why I haven’t been able to write an honest fuel bill in thirty years.'),
    ][k.podetap ?? 0]];
    case '3C': return [t('Majster — Słyszysz ten tupot? Nadciąga druga grupa. Możesz z nimi walczyć albo otworzyć zawór i przejść bokiem, zanim znowu buchnie para.', 'Mechanic — More are coming. We can open the valve and slip past between bursts of steam.')];
    case '3D': return [k.lukMarcina ? t('Julka — Widzisz ten podpis na podszewce? Taki sam był na łuku z piwnic. To płaszcz Marcina.', 'The same signature as on the bow. Marcin.') :
      t('Julka — Przyniosłam listę dyżurów. Porównaj podpis Marcina z tym na podszewce. To jego płaszcz!', 'Julka — Compare the signature with the duty roster. It’s Marcin’s cloak.')];
    case '4A': return [
      k.wariant === 'targ' ? t('Sprzedawczyni — Też mnie to jabłko zastanawiało. W obu skrzyniach mam gruszki, a tylko na jednej ktoś odbił taki znak.', 'Trader — Both crates hold pears. Why does only one have an apple stamp?') :
      k.wariant === 'woz' ? t('Sadownik — Śruby możesz zostawić w spokoju. Zajrzyj pod skrzynię. Widzisz to jabłko na spodzie?', 'Grower — Look under the crate of bolts. See the apple?') :
      t('Sadownik — Z takim jabłkiem przywozili do nas nawet gwoździe. Po tym znaku poznasz, kto przywiózł towar.', 'Grower — The stamp tells you who carried the crate.'),
      t((k.wariant === 'targ' ? 'Sprzedawczyni' : 'Sadownik') + ' — Moja babka mówiła, że jej babka zostawiała dwa jabłka. Jedno dla smoka, drugie dla tego, co przyniósł kamień.', (k.wariant === 'targ' ? 'Trader' : 'Grower') + ' — My gran said her gran used to leave two apples. One for the dragon and one for whoever brought the stone.'),
    ];
    case '4B': return [t('Majster — U nas o tych jabłkach śpiewali. Kamień targał mój pradziad, a o nim ani słowa. Złożymy dwa stroiki i sprawdzimy, co właściwie przywiózł.', 'Mechanic — Lovely. My great-grandfather lugged it uphill and they didn’t even put his name in the song.')];
    case '4C': return [t('Jeden stroik zapisał na płytce drgania kamienia spod pieca. Porównaj ten ślad z pozostałymi. Które dwie płytki do siebie pasują?', 'Hold the plates together. The iron is cooling. Which two traces have the same shape?')];
    case '5A': return [k.kopia ? t('Julka — Dobrze, że masz swoją kopię. Z naszej ktoś wytarł adres piekarni. Tylko po co miałby utrudniać patrolowi znalezienie pieca?', 'Julka — Got your copy? Look, the owner’s box is missing!') : t('Julka — Ktoś wytarł z naszej kopii adres piekarni. W aktach jeszcze go widać. Sprawdźmy, kto jeszcze miał w rękach te kartki.', 'Julka — The street’s gone from the patrol copy. Someone used an eraser.')];
    case '5B': return [t('Woźnica — Ja zawsze dostaję spodnią kartkę. Pokaż mi, gdzie tu mam wpisać właściciela, bo odkąd jeżdżę, jeszcze tej rubryki nie znalazłem.', 'Driver — I always get the bottom sheet. Where do I put the owner’s name?')];
    case '5C': return [t('Pod sadzą widać znajome jabłko. Tuż obok ktoś narysował kredą strzałkę, jakby chciał pokazać, który piec zabrać.', 'The disused oven has an apple mark too. Beside it is a chalk arrow.')];
    case '5D': return [t('W bębnie gołębia znajdujesz kartkę. „Wystarczy wymazać numer domu. Bez niego woźnica do nich nie trafi”.', 'A message is stuck inside the drum. “Without the house number the wagon won’t go there.”')];
    case '5E': return [
      t('Marcin — Pamiętasz, po co wam była kalka? Przeczytaj, co masz nad podpisem na ostatniej kartce.\n— „Zlecam odbiór porzuconego metalu”. Zaraz, to ja im zlecam, żeby zabrali piec? Przecież to było zgłoszenie kradzieży!\n— Na papierze tak. Dlatego pomagam kartografom wymazywać adresy z kopii dla wozaków.\n— Bez adresu woźnica nie wie, po który piec przyjechać. Dobrze rozumiem?', 'Marcin — Read what you signed on the bottom sheet.\n— “I request collection of abandoned metal.” But I was reporting a theft!\n— Exactly. That’s why I help the mapmakers. I erase addresses from the drivers’ lists.\n— So they won’t know where to collect the oven?'),
      t('Julka — To czemu adres piekarni zniknął z mojej kartki, a woźnica dalej go ma?\nMarcin — Bo tym razem pomyliłem kopie. Pobiegłem za nim, ale wóz już wyjechał.', 'Julka — Then why is the address missing from my copy?\nMarcin — I mixed up the copies. By the time I realised, the driver had left.'),
    ];
    case '6A': return [t('Piekarka — Zrobiłam odlew znaku z zaworu. Kustoszka ze składu numer siedem ma drugą część pieczęci. Pokaż jej odlew, a potwierdzi, do kogo należy kamień.', 'Baker — Take the cast. The depot has the other half of the seal. The paper alone won’t do.')];
    case '6B': return [t('Woźnica — Widzisz, jaki wybredny? Surowych nawet nie tknął, a po pieczonych nie zostawił nam ani ogryzka.', 'Driver — Didn’t touch the raw ones. As for the baked ones, even the cores are gone!')];
    case '6C': return [t('Woźnica — Patrz, jak ten smok zawraca, kiedy wypuszczam parę. Jeśli znowu zejdzie tak nisko, wpadnie prosto na ludzi. Odciągniemy go?', 'Driver — See? It turned after the steam. We need to vent it away from the passengers.')];
    case '6D': return [t('Kustoszka — Takich jabłek mam w księgach całe strony. Po czym poznam, że to akurat znak z waszego pieca?\n— W naszym jabłku brakuje końcówki ogonka.\n— A u mnie w szufladzie od lat leży sam ogonek. Sprawdźmy, czy pasuje.', 'Keeper — How do you know that’s your mark?\n— The apple’s missing its stem.\n— Precisely. I’ve got the stem.')];
    case '6E': return [[
      t('Kustoszka — Dopóki piekarka piecze chleb, nikt nie ma prawa zabrać jej kamienia. Ale zerknij jeszcze na odczyt z pieca. Chyba wiem, czemu tak wam dzwonią blachy.', 'Keeper — “To the bakers’ family while the oven remains in use.” Signed by a dwarven carrier. Now compare the traces.'),
      t('Kustoszka — Nasza próbka drgnęła dokładnie w tej samej chwili co kamień pod piecem. Sprawdźmy w księdze skarg, czy komuś już wcześniej tak dzwoniło w kuchni.', 'Keeper — A hundred and fifty years ago, and three hundred years ago, pots rattled for a few nights. This time the tremors have been growing for weeks.'),
      t('Kustoszka — Dawniej po kilku nocach był spokój. Tym razem od tygodni jest coraz gorzej. Porównaj te trzy nowe szkice nieba ze starymi rysunkami. Coś ci pokażę.', 'Keeper — Three observations from this year and a thousand-year-old drawing. Match them up before you turn the card over.'),
    ][k.podetap ?? 0]];
    case '6F': return [notatka(id,k)];
    case '7A': return [t('Przewoźnik — Mam zlecenie na odbiór kamienia z piekarni. Pokaż, co ci dali w składzie. Jeśli pieczęć się zgadza, wstrzymam odbiór.', 'Carrier — Show me what you got from the depot. If the halves match, I’ll put collection on hold.')];
    case '7B': return [t('Tadeusz — Przejmiesz na chwilę dźwignię? Muszę wreszcie zawiązać but.\n— Długo już tak pompujesz?\n— Jak zaczynałem, tylko jeden miałem rozwiązany.', 'Tadeusz — Hold this? I’d like to tie my shoe at last.\n— Been here long?\n— When I started, it was the other one that was untied.')];
    case '7C': return [t('Piekarka — Dobrze, pieca nam nie rozbiorą. Tylko ile jeszcze Tadeusz da radę tak pompować? Przydałby się drugi kocioł.', 'Baker — Hold on. If we leave, who will pump the water?')];
    case '7D': return [k.zagrozenie === 'naped' ? t('Majster — Drogi do kotła pilnuje golem. Jego pancerz zatrzymuje 95% zwykłego ciosu. Masz piorun? Jeśli nie, rozłącz pancerz korbą.', 'Mechanic — The shield stops 95% of a physical hit. Try lightning or disconnect it with the crank.') :
      k.zagrozenie === 'chochliki' ? t('Majster — Pamiętasz, jak chochliki garnęły się do ciepła? Ten wielki też tak ma. Przyda ci się mróz.', 'Mechanic — Imps. Got any frost left?') : t('Majster — Sprawdź, co im szkodzi, zanim ruszymy po kocioł. Jeśli będzie ich za dużo, przeprowadzimy wóz bocznym torem.', 'Mechanic — Check what hurts them first. Here’s the side track.')];
    case '8A': return [k.powiernik ? pomoc[k.powiernik] : notatka(id,k)];
    case '8B': return [proby['8B'][k.podetap ?? 0]];
    case '8C': return [t('Majster — Kocioł jest cały. Zaciągnij hamulec, zanim go załadujemy. Ostatnim razem musiałem gonić wóz.', 'Mechanic — The boiler’s intact! Take the other end. Mind the slope.')];
    case '8D': return [k.propozycja ? ({
      piec:t('Piekarka — Jak kamień zostanie u mnie, chleba wystarczy dla wszystkich. Kto się podejmie wozić drewno do pompowni?', 'Baker — You’ll have bread by morning. Who’ll bring Tadeusz his firewood?'),
      pompa:t('Piekarka — Mogę pożyczyć kamień pompowni. Na drewnie upiekę chleb raz dziennie. Uprzedźcie tylko ludzi, żeby przyszli rano.', 'Baker — All right, you can borrow the stone. Tell everyone to get their bread in the morning.'),
      klan:t('Piekarka — Dobrze rozumiem tę umowę? Jeśli w nocy pęknie zawór, mam czekać na majstra z klanu, nawet gdy pod ręką mam swojego?', 'Baker — If a valve breaks in the night, do I still have to wait for your mechanic?'),
    })[k.propozycja] : k.pytania?.includes('podpis') ? t('Przewoźnik — Sprawdźcie sami. Tym razem na każdej kopii jest miejsce na nazwisko właściciela. Pozostaje ustalić, dokąd zawieźć kamień.', 'Carrier — This time every copy has a box for the owner.') : t('Piekarka — Zanim cokolwiek podpiszę, chcę wiedzieć, czym jutro rozpalę w piecu i kto będzie pompował wodę.', 'Baker — Let’s settle the terms before we sign.'), notatka(id,k)];
    case '8E': return k.status === 'koniec' ? [suchy ? t('„Przyślijcie kogoś, kto zna się na smokach. Nasz odleciał i od tamtej pory skała jest zimna”.', '“Send someone who knows dragons. Ours has flown away. The rock has gone cold.”') :
      t('„Przyślijcie kogoś, kto zna się na smokach. Nasz odleciał i od tamtej pory źródło jest zimne”.', '“Send someone who knows dragons. Ours has flown away. The spring has gone cold.”')] :
      [k.pytania?.includes('jablka') ? t('Piekarka — Podobno woli pieczone, więc upiekłam dwa jabłka. Jedno dla ciebie, drugie dla smoka. Zobaczymy, czy nasz smakosz po nie wróci.', 'Baker — Already baked. One for you, one for the one who sleeps under the rock.') :
        t('Piekarka — Weź te dwa jabłka. Jedno dla ciebie, a drugie zostaw dla smoka. Może jeszcze tu zagląda.', 'Baker — One apple for you. One for the one who sleeps under the rock.')];
  }
}

type Opcja = { id: string; tekst: string; odpowiedz?: string; pytanie: boolean; przeczytana: boolean };

function opcje(id: IdPunktu, k: Kontekst): Opcja[] {
  const l = k.jezyk ?? 'pl';
  const lista: Opcja[] = [];
  if (k.status === 'koniec') return lista;
  const dodaj = (kod: string, pl: string, en: string, odpowiedz?: Txt, pytanie = false) => {
    lista.push({ id:kod, tekst:l === 'pl' ? pl : en, odpowiedz:odpowiedz?.[l], pytanie, przeczytana:pytanie && !!k.pytania?.includes(kod) });
  };
  const pytaj = (kod: string, pl: string, en: string, odpowiedz: Txt) => dodaj(kod,pl,en,odpowiedz,true);
  switch (id) {
    case '1A':
      dodaj('kopia','Po co nam aż trzy kartki?', 'Why three copies?', t('Julka — Jedna zostaje w straży, drugą dostanie piekarka, a trzecią wozacy. Muszą wiedzieć, dokąd odwieźć smoka, jak już go znajdziemy.', 'Julka — One for the guard, one for the baker and one for the drivers in case they need to return the goods. Take ours. Let’s go.'));
      dodaj('piec','Najpierw obejrzę piec.', 'Inspect first', t('Julka — Dobrze, wezmę zgłoszenie ze sobą. Jak już obejrzymy piec, dopiszemy, co trzeba, i wtedy się podpiszesz.', 'Julka — I’ll bring the form. You can sign after the inspection. Meet me at the oven.'));
      if (!k.odlozona) dodaj('pozniej','Wrócę później.', 'Later.');
      return lista;
    case '1D': case '2A': case '2B': case '2C':
      if (id !== '2A') dodaj('2A','Dopadnę tragarza (walka)', 'Flour – fight');
      if (id !== '2B') dodaj('2B','Zajrzę do worków', 'Search sacks');
      if (id !== '2C') dodaj('2C','Podrzucę pokrywkę', 'Leave bait');
      if (id !== '1D') lista.unshift({id:'dalej',pytanie:false,przeczytana:false,tekst:l==='pl'?'Zabiorę zawór':'Take the valve'});
      return lista;
    case '2D':
      pytaj('mroz','Co jeszcze można zamrozić?', 'Why frost?', t('Alchemiczka — Spróbuj kiedyś przepędzić chochlika ogniem. Jeszcze ci zniesie drewna na podpałkę. Za to mrozu nie cierpią.', 'An imp sits beside an oven by choice. Good luck chasing it off with fire.'));
      pytaj('grot','A jeśli nie umiem czarować?', 'I can manage without spells.', k.bron === 'brak' ? t('Alchemiczka — Wystarczy ci zwykła broń. Jak już jakąś znajdziesz, nasyć ją esencją. Do tego czasu zachowaj flakon.', 'Keep the vial until you find a weapon.') :
        k.bron === 'luk' ? t('Alchemiczka — Otwórz plecak i przeciągnij flakon na łuk. Potem już tylko celnie strzelaj, a strzały zaniosą mróz tam, gdzie trzeba.', 'Drag the vial onto your bow in the backpack. Your arrows will carry the frost.') : t('Alchemiczka — Wystarczy, że nasycisz broń esencją. Kiedy trafisz przeciwnika, mróz zrobi swoje.', 'Infuse your weapon. The essence releases on a hit.'));
      dodaj('flakon','Mam już flakon mrozu.', 'Show a vial.');
      break;
    case '3B':
      pytaj('mana','Czy to różdżka daje mi manę?', 'Do I have mana without a wand?', t('Majster — Gdyby tak było, nosiłbym ze sobą ze trzy. Różdżką tylko celujesz, a na zaklęcie zużywasz własną manę.', 'Yes. The wand just aims the spell. The mana comes from you.'));
      pytaj('wegiel','To po co nam jeszcze węgiel?', 'Why bother with coal?', t('Majster — Jak wyjmiesz ten kamień spod pieca, ogrzejesz nim całą chałupę. Tylko kto z nas pójdzie powiedzieć piekarce, że go zabieramy?', 'Take the stone from this oven and you could heat another. What will you tell the baker upstairs?'));
      break;
    case '3C':
      dodaj('walka','Odeprę drugą falę.', 'Fight wave two.');
      dodaj('obejscie','Odkręcę zawór i przejdę bokiem.', 'Open the valve.');
      return lista;
    case '4A':
      pytaj('jablka','Smoki jedzą jabłka?', 'Do dragons eat apples?', t('Raz zostało na noc jedno surowe. Rano leżało dokładnie tam, gdzie wieczorem. Tyle że upieczone.', 'There was a raw one here once. By morning it was in the same spot. Baked.'));
      pytaj('droga','Po co wieźć kamień tak daleko?', 'Why carry a stone so far?', t('Pomyśl, co wychodzi taniej. Raz przywieźć kamień czy do końca życia płacić za dowóz drewna?', 'Cheaper to move a stone once than firewood every winter.'));
      dodaj('dalej','Pokażę ten znak majstrowi.', 'Let me see the sample.');
      return lista;
    case '5A': case '5B': case '5C': case '5D':
      if (id !== '5A' && k.tropy?.length) break;
      for (const trop of ['5B','5C','5D']) if (id !== trop && !k.tropy?.includes(trop)) {
        dodaj(trop,opisPunktu(trop).nazwa,opisPunktu(trop,'','en').nazwa);
      }
      return lista;
    case '5E':
      if (k.lukMarcina) pytaj('luk','A jak twój łuk trafił do rabusiów?', 'What about your bow?', t('Kiedy dopadli mnie rabusie, zdążyłem złapać tylko dokumenty. Łuk został u nich. Widzę, że na szkolenie jakoś trafił.', 'I escaped with the paperwork and left my bow with the thieves. At least one of us made it to training.'));
      dodaj('julka','Julka, spisz zeznanie Marcina.', 'Come with me to Julka.', pomoc.julka);
      dodaj('marcin','Narysuj mi drogę do składu części.', 'Show me your route.', pomoc.marcin);
      dodaj('piekarka','Najpierw powiemy piekarce.', 'Let’s tell the baker first.', pomoc.piekarka);
      return lista;
    case '6A':
      dodaj('pieszo','Pójdę pieszo.', 'I’ll walk.');
      if (k.wozDostepny !== false) dodaj('woz','Pojadę wozem.', 'I’ll take the wagon.');
      return lista;
    case '6C':
      if (!k.pytania?.includes('prowiant')) pytaj('para','Odprowadź parę.', 'Redirect the steam.', t('Gdy kierujesz strumień pary na bok, smok skręca za nim i omija ludzi.', 'The shadow follows the warm plume.'));
      if (!k.pytania?.includes('para')) pytaj('prowiant','Schowaj prowiant.', 'Stow the provisions.', t('Chowasz kosze, a woźnica wypuszcza parę z bocznego zaworu. Smok rusza za parą. Nawet nie spojrzał na prowiant.', 'The driver opens the valve. The shadow follows the steam.'));
      break;
    case '6F':
      if (k.wiedza?.arkion && k.wiedza.kometa) {
        pytaj('okres','Wraca co sto pięćdziesiąt lat?', 'Every hundred and fifty years?', t('Co sto pięćdziesiąt lat przelatujemy przez smugę okruchów, którą po sobie zostawiła. Na samą kometę trzeba poczekać mniej więcej tysiąc lat.', 'That’s when we cross the trail of debris. The comet itself returns about every thousand years.'));
        pytaj('smok','Smok leciał za nią?', 'Was the dragon following it?', t('A za czym skręcił, kiedy woźnica otworzył zawór? Podejrzewam, że smokowi bardziej zależy na cieple.', 'Remember how it turned after the steam? The dragon wants warmth.'));
      }
      pytaj('odbior','Kto podpisał odbiór?', 'Who signed for collection?', t('Na liście przewozowym zamiast podpisu jest pieczęć pompowni. To tam ma trafić kamień z piekarni.', 'The waybill bears the pump house seal.'));
      break;
    case '7C':
      pytaj('drewno','Na ile starczy wam drewna?', 'How long will the wood last?', t('Piekarka — Do soboty. Jak przestanę piec bułki, to może i do niedzieli.', 'Baker — Until Saturday. Sunday if I stop making rolls.'));
      pytaj('podpis','Widziałeś moją kopię zgłoszenia?', 'Did you see what I signed?', t('Przewoźnik — Dostaję tylko spodnią kartkę. Daj no swoją… A to ciekawe. U ciebie jest miejsce na nazwisko właściciela.', 'Carrier — I get the bottom sheet. Let me see yours… Oh. You have an extra box.'));
      pytaj('umowa','Jeden kamień wystarczy na piec i pompę?', 'Can you fix both?', t('Majster — Da się ogrzać piec parą z pompowni. Tylko uprzedzam, że jak podpiszecie umowę z klanem, zawory może naprawiać tylko nasz człowiek.', 'Mechanic — I’ll get the pump going and recover the steam. When a valve sticks, you’ll send for me. Only me.'));
      break;
    case '8A':
      if (k.podetap === 1) dodaj('zwyciestwo','Przygotuj III falę.', 'Prepare for wave III.');
      else dodaj('walka','Broń wozu.', 'Defend the wagon.');
      dodaj('obejscie','Wybierz boczny tor.', 'Take the side track.');
      return lista;
    case '8D':
      if (k.propozycja) dodaj('potwierdz','Potwierdź decyzję.', 'Confirm the decision.');
      if (k.propozycja !== 'piec') dodaj('piec','Zostaw bryłę przy piecu.', 'Keep the stone at the oven.');
      if (k.propozycja !== 'pompa') dodaj('pompa','Wypożycz bryłę pompowni.', 'Lend it to the pump house.');
      if (k.propozycja !== 'klan') dodaj('klan','Sprawdź umowę z klanem.', 'Review the clan’s terms.');
      return lista;
    case '8E':
      pytaj('owoc','A jeśli nie przyjdzie?', 'And if it doesn’t come?', t('To jutro zjemy oba. O ile z twojego coś zostanie.', 'Then we’ll eat both tomorrow.'));
      break;
  }
  dodaj('dalej','Dalej','Continue');
  return lista;
}

// A page can include an exchange. Split it before assigning buttons so each
// tap reveals one turn and only the last speaker offers the actual choices.
function wypowiedzi(strony: string[]) {
  let poprzedni: string | undefined
  let prawa = true
  return strony.flatMap(strona => {
    let pierwszy: string | undefined
    return strona.split('\n').map(linia => {
      const zapis = /^(.*?)— (.+)$/.exec(linia)
      // Within a two-person exchange a bare dash alternates hero and NPC.
      const mowi = zapis ? zapis[1].trim() || (poprzedni === '@' ? pierwszy : '@') : undefined
      if (mowi && !pierwszy) pierwszy = mowi
      if (poprzedni !== undefined && poprzedni !== mowi) prawa = !prawa
      poprzedni = mowi ?? ''
      return { mowi, prawa, tekst: zapis?.[2] ?? linia }
    })
  })
}

/** Store a cursor only while presenting a conversation. Closing it triggers no game event.
 * The caller may apply a returned wybor via Q02 AFTER checking inventory/location/combat. */
export interface Kursor {
  etap: string;
  podetap: number;
  strona: number;
  odpowiedz?: string;
}

export function rozmowa(id: string, k: Kontekst = {}, zapis?: Kursor) {
  const opis = widokEtapu(id,k);
  const i = id as IdPunktu;
  const l = k.jezyk ?? 'pl';
  const podetap = k.podetap === 1 || k.podetap === 2 ? k.podetap : 0;
  const strony = wypowiedzi(kwestie(i,{...k,podetap}).map(s=>s[l]));
  const stary = zapis?.etap === id && zapis.podetap === podetap ? zapis : undefined;
  const strona = stary && Number.isInteger(stary.strona) && strony[stary.strona] ? stary.strona : 0;
  const kursor: Kursor = {etap:id,podetap,strona};
  const lista = strona === strony.length-1 ? opcje(i,k) : [];
  const odpowiedz = lista.find(o=>o.id===stary?.odpowiedz);
  if (odpowiedz?.odpowiedz) kursor.odpowiedz=odpowiedz.id;
  const wpis = strony[strona];
  const replika = odpowiedz?.odpowiedz ? wypowiedzi([odpowiedz.odpowiedz])[0] : undefined;
  const mowi = replika?.mowi ?? wpis.mowi;
  const prawa = mowi === wpis.mowi ? wpis.prawa : !wpis.prawa;
  const tekst = replika ? replika.tekst : wpis.tekst;
  const przyciski = odpowiedz?.odpowiedz || strona < strony.length-1
    ? [{id:'nastepna',tekst:t('Dalej','Continue')[l]}]
    : lista.map(o=>({id:o.id, tekst:o.tekst}));
  function wybierz(kod:string):{kursor?:Kursor;wybor?:string}|null {
    if (!przyciski.some(p=>p.id===kod)) return null;
    if (odpowiedz?.odpowiedz) return {
      kursor: odpowiedz.pytanie ? {etap:id,podetap,strona} : undefined,
      wybor: odpowiedz.przeczytana ? undefined : odpowiedz.id,
    };
    if (kod==='nastepna') return {kursor:{...kursor,strona:strona+1}};
    const opcja = lista.find(o=>o.id===kod);
    if (opcja?.odpowiedz) return {kursor:{...kursor,odpowiedz:kod}};
    return {wybor:kod};
  }
  return {...opis,tekst,mowi,prawa,kursor,opcje:przyciski,wybierz};
}
