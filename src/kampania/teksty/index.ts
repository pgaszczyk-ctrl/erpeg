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
  julka: t('Straż pomoże przy pierwszej dźwigni.', 'The guard will help with the first lever.'),
  marcin: t('Marcin zaznaczył boczne wejście.', 'Marcin marked the side entrance.'),
  piekarka: t('Sąsiedzi odłożyli części na jedną naprawę wozu.', 'The neighbours set aside parts for one wagon repair.'),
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
    case '1A': return k.sluzba === 'cywil' ? t('Julka może przyjąć moje zeznanie.', 'Julka can take my statement.') : t('Przy posterunku czeka piekarka.', 'A baker is waiting at the post.');
    case '1B': return k.kopia ? t('Mam odbitkę zgłoszenia. Zniknął mosiężny smok.', 'I have a copy of the report. A brass dragon is missing.') : t('Z pieca zniknął mosiężny smok.', 'A brass dragon is missing from the oven.');
    case '1C': return t('Piec wygasł, ale blachy wciąż dzwonią.', 'The oven is out, but the trays still rattle.');
    case '1D': return t('Pusta półka też drży. Co przeleciało nad piecem?', 'Even the empty shelf shakes. What flew over the oven?');
    case '2A': case '2B': case '2C': return t('Co takiego było w tym zaworze, że komuś chciało się go wykręcać?', 'What made that valve worth the trouble of unscrewing it?');
    case '2D': return t('Chochliki zbierały ciepły metal. Na zaworze widnieje siódemka.', 'The imps collected warm metal. There is a seven on the valve.');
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
      t('Piekarka — Ukradli mi smoka.\nUrzędnik — Jak dużego?\nPiekarka — Osiem kilo. Przytwierdzony na dwie śruby do ciężkiej podstawki.',
        'Baker — Someone stole my dragon.\nClerk — How big?\nBaker — Eight kilos. Fastened to a heavy base with two screws.'),
      k.sluzba === 'cywil' ? t('Julka — Ja przyjmę zgłoszenie. Podpiszesz się jako świadek?', 'Julka — I’ll take the report. Can you sign as a witness?') :
      k.sluzba === 'pierwsza' ? t('Julka — Po pierwszej służbie wiesz już, jak obchodzić się z papierami.', 'Julka — After your first duty you know your way around paperwork.') :
        t('Urzędnik — To twój pierwszy dyżur, prawda? Przyjmij zgłoszenie.', 'Clerk — First shift, right? Take her report.'),
      t('Julka — Podpisz tu, pod opisem kradzieży. Dociśnij pióro, żeby przeszło przez kalkę.', 'Julka — Sign below the description of the theft. Press hard so it goes through the carbon paper.'),
    ];
    case '1B': return [t('Piekarka — Tu był ogon. Tu śruby. A z tej dziurki cały czas leci ciepłe powietrze.', 'Baker — Tail here. Screws here. And warm air keeps coming out of this little hole.')];
    case '1C': return [
      k.pogoda === 'deszcz' || k.pogoda === 'wiatr' ? t('Piekarka — Zajrzyj pod daszek. Ktoś po workach przeszedł!', 'Baker — Look under the awning. Someone walked across the sacks!') :
        t('Piekarka — Cała podłoga w mące. Jakie małe stópki!', 'Baker — Flour all over the floor. Look at those tiny feet!'),
      k.cien ? t('Piekarka — Też pamiętam ten cień. Półka zatrzęsła się wcześniej.', 'Baker — I remember that shadow too. The shelf shook first.') :
        t('Piekarka — Co to za świst? Patrz w górę!', 'Baker — What’s that whistling? Look up!'),
    ];
    case '1D': return [k.tytul === 'Brat smoków' ? t('Piekarka — Podobno smoki cię słuchają. Ten też lubi jabłka?', 'Baker — They say dragons listen to you. Does this one like apples too?') :
      k.tytul === 'Pogromca smoka' ? t('Piekarka — Odłóż broń. Najpierw zobaczmy, co go tu sprowadziło.', 'Baker — Put your weapon away. Let’s see what brought it here first.') :
      k.luska ? t('Piekarka — Pamiętasz tamtą łuskę? Tego drugiego smoka wam nie zważę.', 'Baker — Remember that scale? You can weigh the other dragon yourselves.') :
      t('Łuska jest ciepła. Pachnie dymem i jabłkami.\nPiekarka — Tego drugiego wam nie zważę.', 'The scale is warm. It smells of smoke and apples.\nBaker — You can weigh the other one yourselves.')];
    case '2A': return [t('Tragarz — Puść! Przecież srebrną łyżkę zostawiliśmy!', 'Carrier — Let go! We left the silver spoon, didn’t we?')];
    case '2B': return [suchy || k.pogoda === 'sucho' ? t('Mędrzec — Przyjrzyj się pieczęciom. Która się rozlała?', 'Sage — Look at the wax seals. Which one melted?') :
      t('Mędrzec — Wszystkie worki zmokły. Który zdążył wyschnąć?', 'Sage — All the sacks got wet. Which one dried out?')];
    case '2C': return [t('Majster — Zostaw pokrywkę i cofnij się. Założę się, że wybiorą cieplejszą rzecz.', 'Mechanic — Leave the lid and step back. I bet they’ll take whichever is warmer.')];
    case '2D': return [
      k.trop === '2B' ? t('Alchemiczka — Jak się udało znaleźć zawór?\n— Przez worek było czuć ciepło.\n— A piec od rana zimny. Daj, sprawdzę.', 'Alchemist — How did you find the valve?\n— I could feel the heat through the sack.\n— And the oven’s been cold all morning. Let me see.') :
      k.trop === '2C' ? t('Alchemiczka — Co się stało z pokrywką?\n— Zniknęła, jak tylko się nagrzała. Został zawór.\n— Czyli wystarczyło im trochę ciepła.', 'Alchemist — What happened to the lid?\n— It vanished as soon as it got hot. They left the valve.\n— So a bit of warmth was all they wanted.') :
      t('Alchemiczka — Ile był wart ten zawór?\n— Mniej niż srebrna łyżka. A łyżkę zostawili.\n— Dotknij zaworu. Ciepły, prawda? A piec już dawno wygasł.', 'Alchemist — How much was the valve worth?\n— Less than the silver spoon. And they left the spoon behind.\n— Feel the valve. Still warm, isn’t it? The oven went out hours ago.'),
      k.proby?.includes('mikstura') ? t('Alchemiczka — Próbę warzenia masz już za sobą. Pamiętasz przepis?', 'Alchemist — You’ve passed the brewing trial. Remember the recipe?') :
      t('Alchemiczka — Przyda ci się flakon mrozu. Piekarka przyniosła prawie wszystko. Masz 5 warzyw i 2 grzyby?', 'Alchemist — Let’s brew some frost. The baker brought most of it. I still need 5 vegetables and 2 mushrooms.')];
    case '3A': return [t('Trzy mosiężne łuski unoszą się po kolei. Dolna, górna, środkowa. Z włazu wypada guzik od munduru straży.\nPiekarka — Wczoraj ktoś stukał od spodu. Myślałam, że to rury.', 'Three brass scales lift in turn. Bottom, top, middle. A guard uniform button drops out of the hatch.\nBaker — Someone knocked from below yesterday. I thought it was the pipes.')];
    case '3B': return [[
      t('Majster — Weź moją różdżkę. Spróbuj zamrozić zatrzask.', 'Mechanic — Here, borrow my wand. Try freezing the catch.'),
      t('Majster — Teraz weź młotek. Wczoraj nasyciłem go mrozem. Uważaj, gdzie stukasz.', 'Mechanic — Now take the hammer. I infused it with frost yesterday. Watch where you tap.'),
      t('Majster — Palnik zgasł, a woda dalej się grzeje. Właśnie dlatego od trzydziestu lat nie potrafię wystawić uczciwego rachunku za opał.', 'Mechanic — The burner’s out, but the water’s still heating up. That’s why I haven’t been able to write an honest fuel bill in thirty years.'),
    ][k.podetap ?? 0]];
    case '3C': return [t('Majster — Idą następni. Możemy otworzyć zawór i przejść bokiem, między wyrzutami pary.', 'Mechanic — More are coming. We can open the valve and slip past between bursts of steam.')];
    case '3D': return [k.lukMarcina ? t('Ten sam podpis co na łuku. Marcin.', 'The same signature as on the bow. Marcin.') :
      t('Julka — Porównaj podpis z listą dyżurów. To płaszcz Marcina.', 'Julka — Compare the signature with the duty roster. It’s Marcin’s cloak.')];
    case '4A': return [
      k.wariant === 'targ' ? t('Sprzedawczyni — W obu skrzyniach gruszki. Czemu tylko jedna ma znak jabłka?', 'Trader — Both crates hold pears. Why does only one have an apple stamp?') :
      k.wariant === 'woz' ? t('Sadownik — Zajrzyj pod skrzynię ze śrubami. Widzisz jabłko?', 'Grower — Look under the crate of bolts. See the apple?') :
      t('Sadownik — Znak na skrzyni mówi, kto ją wiózł.', 'Grower — The stamp tells you who carried the crate.'),
      t((k.wariant === 'targ' ? 'Sprzedawczyni' : 'Sadownik') + ' — Moja babka mówiła, że jej babka zostawiała dwa jabłka. Jedno dla smoka, drugie dla tego, co przyniósł kamień.', (k.wariant === 'targ' ? 'Trader' : 'Grower') + ' — My gran said her gran used to leave two apples. One for the dragon and one for whoever brought the stone.'),
    ];
    case '4B': return [t('Majster — Pięknie. Mój pradziad taszczył to pod górę, a w piosence nawet imienia mu nie zostawili.', 'Mechanic — Lovely. My great-grandfather lugged it uphill and they didn’t even put his name in the song.')];
    case '4C': return [t('Przyłóż płytki do siebie. Żelazo stygnie. Które dwie rysy mają ten sam kształt?', 'Hold the plates together. The iron is cooling. Which two traces have the same shape?')];
    case '5A': return [k.kopia ? t('Julka — Masz odbitkę? Spójrz, brakuje rubryki dla właściciela!', 'Julka — Got your copy? Look, the owner’s box is missing!') : t('Julka — Na kopii dla patrolu zniknęła ulica. Ktoś tu użył gumki.', 'Julka — The street’s gone from the patrol copy. Someone used an eraser.')];
    case '5B': return [t('Woźnica — Tę dolną zawsze dostaję ja. Gdzie mam wpisać właściciela?', 'Driver — I always get the bottom sheet. Where do I put the owner’s name?')];
    case '5C': return [t('Na nieczynnym piecu też jest jabłko. Tuż obok strzałka z kredy.', 'The disused oven has an apple mark too. Beside it is a chalk arrow.')];
    case '5D': return [t('W bębnie została wiadomość. „Bez numeru domu wóz do nich nie pojedzie”.', 'A message is stuck inside the drum. “Without the house number the wagon won’t go there.”')];
    case '5E': return [
      t('Marcin — Przeczytaj, pod czym się podpisujesz na ostatniej kartce.\n— „Zlecam odbiór porzuconego metalu”. Przecież to było zgłoszenie kradzieży!\n— Właśnie. Dlatego pomagam kartografom. Wycieram adresy z list dla wozaków.\n— Żeby nie wiedzieli, skąd zabrać piec?', 'Marcin — Read what you signed on the bottom sheet.\n— “I request collection of abandoned metal.” But I was reporting a theft!\n— Exactly. That’s why I help the mapmakers. I erase addresses from the drivers’ lists.\n— So they won’t know where to collect the oven?'),
      t('Julka — To czemu adres zniknął z mojej kopii?\nMarcin — Pomyliłem kartki. Kiedy się zorientowałem, woźnica już odjechał.', 'Julka — Then why is the address missing from my copy?\nMarcin — I mixed up the copies. By the time I realised, the driver had left.'),
    ];
    case '6A': return [t('Piekarka — Weź odlew. W składzie mają drugą połowę pieczęci. Sama kartka im nie wystarczy.', 'Baker — Take the cast. The depot has the other half of the seal. The paper alone won’t do.')];
    case '6B': return [t('Woźnica — Surowych nie ruszył. A po pieczonych nawet ogryzków nie ma!', 'Driver — Didn’t touch the raw ones. As for the baked ones, even the cores are gone!')];
    case '6C': return [t('Woźnica — Widzisz? Skręcił za parą. Trzeba ją puścić dalej od ludzi.', 'Driver — See? It turned after the steam. We need to vent it away from the passengers.')];
    case '6D': return [t('Kustoszka — Skąd wiesz, że to wasz znak?\n— Brakuje ogonka.\n— Właśnie. Ogonek jest u mnie.', 'Keeper — How do you know that’s your mark?\n— The apple’s missing its stem.\n— Precisely. I’ve got the stem.')];
    case '6E': return [[
      t('Kustoszka — „Rodzinie piekarzy, na czas pracy pieca”. Podpisał krasnoludzki przewoźnik. A teraz porównaj wykresy.', 'Keeper — “To the bakers’ family while the oven remains in use.” Signed by a dwarven carrier. Now compare the traces.'),
      t('Kustoszka — Sto pięćdziesiąt i trzysta lat temu garnki dzwoniły przez kilka nocy. Teraz drgania narastają od tygodni.', 'Keeper — A hundred and fifty years ago, and three hundred years ago, pots rattled for a few nights. This time the tremors have been growing for weeks.'),
      t('Kustoszka — Trzy obserwacje z tego roku i jeden rysunek sprzed tysiąca lat. Dopasuj je. Dopiero wtedy odwróć kartę.', 'Keeper — Three observations from this year and a thousand-year-old drawing. Match them up before you turn the card over.'),
    ][k.podetap ?? 0]];
    case '6F': return [notatka(id,k)];
    case '7A': return [t('Przewoźnik — Pokaż, co masz ze składu. Jeśli obie połowy pasują, wstrzymam odbiór.', 'Carrier — Show me what you got from the depot. If the halves match, I’ll put collection on hold.')];
    case '7B': return [t('Tadeusz — Potrzymasz? Chciałbym wreszcie zawiązać but.\n— Długo tak stoisz?\n— Jak zaczynałem, był drugi rozwiązany.', 'Tadeusz — Hold this? I’d like to tie my shoe at last.\n— Been here long?\n— When I started, it was the other one that was untied.')];
    case '7C': return [t('Piekarka — Chwileczkę. Jak odejdziemy, kto będzie tłoczył wodę?', 'Baker — Hold on. If we leave, who will pump the water?')];
    case '7D': return [k.zagrozenie === 'naped' ? t('Majster — Osłona zatrzyma 95% zwykłego ciosu. Użyj pioruna albo rozłącz osłonę korbą.', 'Mechanic — The shield stops 95% of a physical hit. Try lightning or disconnect it with the crank.') :
      k.zagrozenie === 'chochliki' ? t('Majster — Chochliki. Masz jeszcze mróz?', 'Mechanic — Imps. Got any frost left?') : t('Majster — Najpierw sprawdź, co im szkodzi. Tu jest boczny tor.', 'Mechanic — Check what hurts them first. Here’s the side track.')];
    case '8A': return [k.powiernik ? pomoc[k.powiernik] : notatka(id,k)];
    case '8B': return [proby['8B'][k.podetap ?? 0]];
    case '8C': return [t('Majster — Kocioł cały! Złap z tamtej strony. Tylko uważaj, tu jest z górki.', 'Mechanic — The boiler’s intact! Take the other end. Mind the slope.')];
    case '8D': return [k.propozycja ? ({
      piec:t('Piekarka — Chleb będzie na rano. A kto przywiezie drewno dla Tadeusza?', 'Baker — You’ll have bread by morning. Who’ll bring Tadeusz his firewood?'),
      pompa:t('Piekarka — Dobrze, pożyczę wam kamień. Tylko uprzedźcie ludzi, żeby przyszli po chleb rano.', 'Baker — All right, you can borrow the stone. Tell everyone to get their bread in the morning.'),
      klan:t('Piekarka — A jak zawór pęknie w nocy, też będę czekać na waszego majstra?', 'Baker — If a valve breaks in the night, do I still have to wait for your mechanic?'),
    })[k.propozycja] : k.pytania?.includes('podpis') ? t('Przewoźnik — Tym razem pole dla właściciela jest na każdej kopii.', 'Carrier — This time every copy has a box for the owner.') : t('Piekarka — Zanim podpiszemy, ustalmy warunki.', 'Baker — Let’s settle the terms before we sign.'), notatka(id,k)];
    case '8E': return k.status === 'koniec' ? [suchy ? t('„Przyślijcie kogoś, kto zna się na smokach. Nasz odleciał. Skała wystygła”.', '“Send someone who knows dragons. Ours has flown away. The rock has gone cold.”') :
      t('„Przyślijcie kogoś, kto zna się na smokach. Nasz odleciał. Źródło wystygło”.', '“Send someone who knows dragons. Ours has flown away. The spring has gone cold.”')] :
      [k.pytania?.includes('jablka') ? t('Piekarka — Już upieczone. Jedno dla ciebie, drugie dla tego, co sypia pod skałą.', 'Baker — Already baked. One for you, one for the one who sleeps under the rock.') :
        t('Piekarka — Jedno jabłko dla ciebie. Drugie dla tego, co sypia pod skałą.', 'Baker — One apple for you. One for the one who sleeps under the rock.')];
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
      dodaj('kopia','Aż trzy kartki?', 'Why three copies?', t('Julka — Jedna dla nas, druga dla właściciela, trzecia dla wozaków. Weź naszą.', 'Julka — One for us, one for the owner, one for the drivers. Take ours.'));
      dodaj('piec','Najpierw obejrzę piec.', 'I’ll inspect the oven first.', t('Julka — Słusznie. Ostatnio przyjęłam zgłoszenie o wyciu wilków. Ktoś uczył się grać na flecie.', 'Julka — Wise. Last time someone reported howling wolves, it was a flute lesson.'));
      if (!k.odlozona) dodaj('pozniej','Później.', 'Later.');
      return lista;
    case '1D': case '2A': case '2B': case '2C':
      if (id !== '2A') dodaj('2A','Sprawdzę ślady mąki.', 'Follow the flour trail.');
      if (id !== '2B') dodaj('2B','Pójdę za śladem ciepła.', 'Follow the heat.');
      if (id !== '2C') dodaj('2C','Przygotuję przynętę.', 'Make a decoy.');
      if (id !== '1D') dodaj('dalej','Odbierz zawór.', 'Take the valve.');
      return lista;
    case '2D':
      pytaj('mroz','Po co mi mróz?', 'Why frost?', t('Chochlik przy piecu siedzi z własnej woli. Spróbuj go stamtąd wygonić ogniem.', 'An imp sits beside an oven by choice. Good luck chasing it off with fire.'));
      pytaj('grot','Obejdę się bez czarów.', 'I can manage without spells.', k.bron === 'brak' ? t('Zachowaj flakon, aż znajdziesz broń.', 'Keep the vial until you find a weapon.') :
        k.bron === 'luk' ? t('Przeciągnij flakon na łuk w plecaku. Mróz przejdzie na strzały.', 'Drag the vial onto your bow in the backpack. Your arrows will carry the frost.') : t('Nasyć broń. Esencja uwolni się przy trafieniu.', 'Infuse your weapon. The essence releases on a hit.'));
      dodaj('flakon','Pokaż flakon.', 'Show a vial.');
      break;
    case '3B':
      pytaj('mana','Bez różdżki też mam manę?', 'Do I have mana without a wand?', t('Masz. Różdżka tylko kieruje zaklęciem. To ty zużywasz manę.', 'Yes. The wand just aims the spell. The mana comes from you.'));
      pytaj('wegiel','To po co komu węgiel?', 'Why bother with coal?', t('Wyjmij kamień spod tego pieca, a może zapalisz drugi. Tylko co powiesz tej na górze?', 'Take the stone from this oven and you could heat another. What will you tell the baker upstairs?'));
      break;
    case '3C':
      dodaj('walka','Odeprzyj drugą falę.', 'Fight wave two.');
      dodaj('obejscie','Otwórz zawór.', 'Open the valve.');
      return lista;
    case '4A':
      pytaj('jablka','Smoki jedzą jabłka?', 'Do dragons eat apples?', t('Kiedyś leżało tu surowe. Rano było w tym samym miejscu. Upieczone.', 'There was a raw one here once. By morning it was in the same spot. Baked.'));
      pytaj('droga','Po co wieźć kamień tak daleko?', 'Why carry a stone so far?', t('Taniej przewieźć kamień raz niż drewno co zimę.', 'Cheaper to move a stone once than firewood every winter.'));
      dodaj('dalej','Chcę zobaczyć próbkę.', 'Let me see the sample.');
      return lista;
    case '5A': case '5B': case '5C': case '5D':
      if (id !== '5A' && k.tropy?.length) break;
      for (const trop of ['5B','5C','5D']) if (id !== trop && !k.tropy?.includes(trop)) {
        dodaj(trop,opisPunktu(trop).nazwa,opisPunktu(trop,'','en').nazwa);
      }
      return lista;
    case '5E':
      if (k.lukMarcina) pytaj('luk','A twój łuk?', 'What about your bow?', t('Uciekłem z papierami, łuk zostawiłem rabusiom. Dobrze, że chociaż jedno z nas trafiło na szkolenie.', 'I escaped with the paperwork and left my bow with the thieves. At least one of us made it to training.'));
      dodaj('julka','Idziesz ze mną do Julki.', 'Come with me to Julka.', pomoc.julka);
      dodaj('marcin','Pokaż, którędy chodzicie.', 'Show me your route.', pomoc.marcin);
      dodaj('piekarka','Najpierw powiemy piekarce.', 'Let’s tell the baker first.', pomoc.piekarka);
      return lista;
    case '6A':
      dodaj('pieszo','Pójdę pieszo.', 'I’ll walk.');
      if (k.wozDostepny !== false) dodaj('woz','Pojadę wozem.', 'I’ll take the wagon.');
      return lista;
    case '6C':
      if (!k.pytania?.includes('prowiant')) pytaj('para','Odprowadź parę.', 'Redirect the steam.', t('Cień skręca za ciepłą smugą.', 'The shadow follows the warm plume.'));
      if (!k.pytania?.includes('para')) pytaj('prowiant','Schowaj prowiant.', 'Stow the provisions.', t('Woźnica otwiera zawór. Cień podąża za parą.', 'The driver opens the valve. The shadow follows the steam.'));
      break;
    case '6F':
      if (k.wiedza?.arkion && k.wiedza.kometa) {
        pytaj('okres','Wraca co sto pięćdziesiąt lat?', 'Every hundred and fifty years?', t('Wtedy przechodzimy przez smugę okruchów. Sama kometa wraca mniej więcej co tysiąc lat.', 'That’s when we cross the trail of debris. The comet itself returns about every thousand years.'));
        pytaj('smok','Smok leciał za nią?', 'Was the dragon following it?', t('Pamiętasz, jak skręcił za parą? Smok szuka ciepła.', 'Remember how it turned after the steam? The dragon wants warmth.'));
      }
      pytaj('odbior','Kto podpisał odbiór?', 'Who signed for collection?', t('Na liście przewozowym widnieje pieczęć pompowni.', 'The waybill bears the pump house seal.'));
      break;
    case '7C':
      pytaj('drewno','Na ile starczy wam drewna?', 'How long will the wood last?', t('Piekarka — Do soboty. Jak przestanę piec bułki, może do niedzieli.', 'Baker — Until Saturday. Sunday if I stop making rolls.'));
      pytaj('podpis','Widziałeś, co podpisuję?', 'Did you see what I signed?', t('Przewoźnik — Ja dostaję spodnią kartkę. Pokaż swoją… O. U was jest jeszcze jedna rubryka.', 'Carrier — I get the bottom sheet. Let me see yours… Oh. You have an extra box.'));
      pytaj('umowa','Naprawisz oba?', 'Can you fix both?', t('Majster — Pompę uruchomię. Parę odzyskam. A jak wam się zatnie zawór, poślecie po mnie. Tylko po mnie.', 'Mechanic — I’ll get the pump going and recover the steam. When a valve sticks, you’ll send for me. Only me.'));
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
      pytaj('owoc','A jeśli nie przyjdzie?', 'And if it doesn’t come?', t('To jutro zjemy oba.', 'Then we’ll eat both tomorrow.'));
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
