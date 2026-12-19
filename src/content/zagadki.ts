// ============================================================================
//  ZAGADKI I MĄDRALE (postacie z zagadkami)
//  Mądrale stoją na ulicach ok. 500 m od szkół i kościołów. Każdy ma jedną
//  zagadkę dziennie (jedna próba). Zagadki dobiera się do wieku gracza
//  (podanego przy tworzeniu postaci, domyślnie 7 lat). Każdy mądrala ma swoją
//  trudność: łatwy (o poziom niżej), zwykły albo trudny (o poziom wyżej).
//
//  Część zagadek to rachunki losowane przez grę, reszta jest wpisana niżej.
//  W każdej zagadce PIERWSZA odpowiedź jest dobra – gra sama je potasuje.
// ============================================================================

export interface Zagadka {
  pytanie: string;
  /** Pierwsza odpowiedź jest dobra, pozostałe złe. */
  odpowiedzi: string[];
}

export interface Poziom {
  nazwa: string;
  /** Dla graczy do tylu lat włącznie. */
  wiekDo: number;
  /** Nagroda za dobrą odpowiedź (monety i tyle samo EXP). */
  nagroda: number;
  zagadki: Zagadka[];
}

export const POZIOMY: Poziom[] = [
  {
    nazwa: 'maluch',
    wiekDo: 7,
    nagroda: 20,
    zagadki: [
      { pytanie: 'Które zwierzę robi „muu”?', odpowiedzi: ['Krowa', 'Kot', 'Kaczka', 'Pies'] },
      { pytanie: 'Które zwierzę robi „kwa kwa”?', odpowiedzi: ['Kaczka', 'Koń', 'Owca', 'Świnka'] },
      { pytanie: 'Jak nazywa się mama cielaczka?', odpowiedzi: ['Krowa', 'Kura', 'Koza', 'Klacz'] },
      { pytanie: 'Kto ma długą szyję i je liście z wysokich drzew?', odpowiedzi: ['Żyrafa', 'Słoń', 'Lew', 'Zebra'] },
      { pytanie: 'Jakie zwierzę ma paski i wygląda jak koń?', odpowiedzi: ['Zebra', 'Tygrys', 'Osioł', 'Żyrafa'] },
      { pytanie: 'Co wyjdzie, gdy zmieszasz żółty i niebieski?', odpowiedzi: ['Zielony', 'Fioletowy', 'Pomarańczowy', 'Brązowy'] },
      { pytanie: 'Co wyjdzie, gdy zmieszasz czerwony i żółty?', odpowiedzi: ['Pomarańczowy', 'Zielony', 'Różowy', 'Szary'] },
      { pytanie: 'Co wyjdzie, gdy zmieszasz czerwony i niebieski?', odpowiedzi: ['Fioletowy', 'Zielony', 'Żółty', 'Biały'] },
      { pytanie: 'Co wyjdzie, gdy zmieszasz czerwony i biały?', odpowiedzi: ['Różowy', 'Czarny', 'Zielony', 'Niebieski'] },
      { pytanie: 'Ile nóg ma pająk?', odpowiedzi: ['8', '6', '4', '10'] },
      { pytanie: 'Ile nóg ma kura?', odpowiedzi: ['2', '4', '6', '3'] },
      { pytanie: 'Jakiego koloru jest banan, gdy jest dojrzały?', odpowiedzi: ['Żółty', 'Niebieski', 'Czerwony', 'Fioletowy'] },
      { pytanie: 'Co świeci na niebie w dzień?', odpowiedzi: ['Słońce', 'Księżyc', 'Latarnia', 'Gwiazdka z choinki'] },
      { pytanie: 'Która pora roku jest najzimniejsza?', odpowiedzi: ['Zima', 'Lato', 'Wiosna', 'Jesień'] },
      { pytanie: 'Ile kół ma rower?', odpowiedzi: ['2', '3', '4', '1'] },
      { pytanie: 'Co ma więcej nóg: kot czy kura?', odpowiedzi: ['Kot', 'Kura', 'Tyle samo', 'Żadne nie ma nóg'] },
    ],
  },
  {
    nazwa: 'uczeń',
    wiekDo: 9,
    nagroda: 30,
    zagadki: [
      { pytanie: 'Która planeta jest najbliżej Słońca?', odpowiedzi: ['Merkury', 'Ziemia', 'Mars', 'Jowisz'] },
      { pytanie: 'Jak nazywa się nasza galaktyka?', odpowiedzi: ['Droga Mleczna', 'Andromeda', 'Wielki Wóz', 'Kosmiczna Autostrada'] },
      { pytanie: 'Która planeta ma piękne pierścienie?', odpowiedzi: ['Saturn', 'Mars', 'Wenus', 'Merkury'] },
      { pytanie: 'Kto był pierwszym koronowanym królem Polski?', odpowiedzi: ['Bolesław Chrobry', 'Mieszko I', 'Kazimierz Wielki', 'Jan III Sobieski'] },
      { pytanie: 'Jak nazywa się rzeka, która płynie przez Lublin?', odpowiedzi: ['Bystrzyca', 'Wisła', 'Odra', 'Warta'] },
      { pytanie: 'Jaka jest stolica Polski?', odpowiedzi: ['Warszawa', 'Kraków', 'Lublin', 'Gdańsk'] },
      { pytanie: 'Kolega mówi „No super, znowu pada deszcz”. Czy naprawdę się cieszy?', odpowiedzi: ['Nie, żartuje (to sarkazm)', 'Tak, uwielbia deszcz', 'Tak, bo lubi parasole', 'Nie wiadomo, co to deszcz'] },
      { pytanie: 'Mama widzi bałagan i mówi „Pięknie posprzątane!”. Co ma na myśli?', odpowiedzi: ['Że trzeba posprzątać', 'Że jest czysto', 'Że lubi bałagan', 'Że idzie na zakupy'] },
      { pytanie: 'Ile to jest tuzin?', odpowiedzi: ['12', '10', '20', '6'] },
      { pytanie: 'Ile dni ma tydzień?', odpowiedzi: ['7', '5', '10', '12'] },
      { pytanie: 'Co jest cięższe: kilogram piór czy kilogram żelaza?', odpowiedzi: ['Ważą tyle samo', 'Żelazo', 'Pióra', 'Zależy od pogody'] },
      { pytanie: 'Które zwierzę jest ssakiem?', odpowiedzi: ['Delfin', 'Rekin', 'Pingwin', 'Żółw'] },
      { pytanie: 'W którą stronę wschodzi Słońce?', odpowiedzi: ['Na wschodzie', 'Na zachodzie', 'Na północy', 'Na południu'] },
      { pytanie: 'Ile nóg mają razem 3 psy?', odpowiedzi: ['12', '9', '6', '15'] },
    ],
  },
  {
    nazwa: 'odkrywca',
    wiekDo: 12,
    nagroda: 45,
    zagadki: [
      { pytanie: 'Jaka jest następna liczba: 2, 4, 8, 16, …?', odpowiedzi: ['32', '24', '20', '64'] },
      { pytanie: 'Jaka jest następna liczba: 1, 1, 2, 3, 5, 8, …?', odpowiedzi: ['13', '11', '12', '16'] },
      { pytanie: 'W którym roku była bitwa pod Grunwaldem?', odpowiedzi: ['1410', '1569', '966', '1683'] },
      { pytanie: 'Co zawarto w Lublinie w 1569 roku?', odpowiedzi: ['Unię lubelską', 'Pokój toruński', 'Traktat wersalski', 'Hołd pruski'] },
      { pytanie: 'Ile trwa jeden obrót Ziemi wokół Słońca?', odpowiedzi: ['Około roku', 'Dzień', 'Miesiąc', 'Tydzień'] },
      { pytanie: 'Która planeta jest największa w Układzie Słonecznym?', odpowiedzi: ['Jowisz', 'Saturn', 'Ziemia', 'Neptun'] },
      { pytanie: 'Jaki gaz wydychamy?', odpowiedzi: ['Dwutlenek węgla', 'Tlen', 'Hel', 'Wodór'] },
      { pytanie: 'Przy jakiej temperaturze zamarza woda?', odpowiedzi: ['0 °C', '100 °C', '10 °C', '−10 °C'] },
      { pytanie: 'Kto napisał „Pana Tadeusza”?', odpowiedzi: ['Adam Mickiewicz', 'Henryk Sienkiewicz', 'Juliusz Słowacki', 'Bolesław Prus'] },
      { pytanie: 'Kto odkrył polon i rad?', odpowiedzi: ['Maria Skłodowska-Curie', 'Mikołaj Kopernik', 'Albert Einstein', 'Izaak Newton'] },
      { pytanie: 'Ojciec Ani ma trzy córki: Ewę, Ulę i…?', odpowiedzi: ['Anię', 'Olę', 'Kasię', 'Zosię'] },
      { pytanie: 'Na lekcji pada: „Ależ ty jesteś punktualny!” do kogoś spóźnionego 20 minut. To…', odpowiedzi: ['Sarkazm', 'Pochwała', 'Pytanie', 'Przeprosiny'] },
      // Właściciel, 19 XII 2026: Normalny = 12+, wiedza z klas 4–8 podstawówki, trivia, trochę matematyki.
      { pytanie: 'Który kontynent jest największy?', odpowiedzi: ['Azja', 'Afryka', 'Ameryka Północna', 'Europa'] },
      { pytanie: 'Jak nazywa się najdłuższa rzeka Europy?', odpowiedzi: ['Wołga', 'Dunaj', 'Ren', 'Wisła'] },
      { pytanie: 'Ile mniej więcej kości ma dorosły człowiek?', odpowiedzi: ['206', '106', '306', '56'] },
      { pytanie: 'Jak nazywa się zamiana wody w parę wodną?', odpowiedzi: ['Parowanie', 'Skraplanie', 'Krzepnięcie', 'Topnienie'] },
      { pytanie: 'Które zwierzę jest płazem?', odpowiedzi: ['Żaba', 'Jaszczurka', 'Wąż', 'Żółw'] },
      { pytanie: 'Który ocean leży między Europą a Ameryką Północną?', odpowiedzi: ['Atlantycki', 'Spokojny', 'Indyjski', 'Arktyczny'] },
      { pytanie: 'Kto namalował „Mona Lisę”?', odpowiedzi: ['Leonardo da Vinci', 'Michał Anioł', 'Rafael', 'Rembrandt'] },
      { pytanie: 'Co ma szyjkę, choć nie ma głowy?', odpowiedzi: ['Butelka', 'Wieszak', 'Szalik', 'Krzesło'] },
      { pytanie: 'Ile wynosi suma kątów w każdym czworokącie?', odpowiedzi: ['360°', '180°', '270°', '540°'] },
      { pytanie: 'Jak nazywa się trójkąt, który ma wszystkie boki równe?', odpowiedzi: ['Równoboczny', 'Równoramienny', 'Prostokątny', 'Rozwartokątny'] },
      { pytanie: 'W którym roku odbył się chrzest Polski?', odpowiedzi: ['966', '1000', '1025', '1410'] },
      { pytanie: 'Jaka wojna zaczęła się 1 września 1939 roku?', odpowiedzi: ['II wojna światowa', 'I wojna światowa', 'Wojna stuletnia', 'Wojna polsko-bolszewicka'] },
      { pytanie: 'Ile województw ma Polska?', odpowiedzi: ['16', '12', '18', '49'] },
      { pytanie: 'Jak nazywa się najwyższy szczyt Polski?', odpowiedzi: ['Rysy', 'Giewont', 'Śnieżka', 'Kasprowy Wierch'] },
      { pytanie: 'Co znaczy, że ktoś ma „złote serce”?', odpowiedzi: ['Że jest dobry i życzliwy', 'Że jest bogaty', 'Że choruje na serce', 'Że jest chciwy'] },
      { pytanie: 'Która część mowy odpowiada na pytania „kto? co?”?', odpowiedzi: ['Rzeczownik', 'Czasownik', 'Przymiotnik', 'Przysłówek'] },
      { pytanie: 'Kto napisał „W pustyni i w puszczy”?', odpowiedzi: ['Henryk Sienkiewicz', 'Adam Mickiewicz', 'Bolesław Prus', 'Jan Brzechwa'] },
      { pytanie: 'Pasterz miał 17 owiec. Uciekły wszystkie oprócz 9. Ile owiec mu zostało?', odpowiedzi: ['9', '8', '17', '0'] },
      { pytanie: 'Ile miesięcy w roku ma 28 dni?', odpowiedzi: ['Wszystkie 12', 'Jeden', 'Dwa', 'Zależy od roku'] },
      { pytanie: 'Biegniesz w wyścigu i wyprzedzasz zawodnika na drugim miejscu. Na którym miejscu jesteś?', odpowiedzi: ['Na drugim', 'Na pierwszym', 'Na trzecim', 'Na ostatnim'] },
      { pytanie: 'Jak Księżyc zwrócony jest do Ziemi?', odpowiedzi: ['Zawsze tą samą stroną', 'Co noc inną stroną', 'Odwraca się raz w miesiącu', 'Raz w roku pokazuje drugą stronę'] },
      { pytanie: 'Jak nazywa się warstwa atmosfery, która chroni nas przed promieniowaniem UV?', odpowiedzi: ['Warstwa ozonowa', 'Warstwa węglowa', 'Pas chmur burzowych', 'Warstwa mgły'] },
      { pytanie: 'Ile centymetrów kwadratowych ma jeden decymetr kwadratowy?', odpowiedzi: ['100', '10', '1000', '10 000'] },
      { pytanie: 'Liczba 0,25 to inaczej…', odpowiedzi: ['1/4', '1/2', '2/5', '1/25'] },
      { pytanie: 'Kto był pierwszym królem z dynastii Jagiellonów?', odpowiedzi: ['Władysław Jagiełło', 'Kazimierz Wielki', 'Zygmunt Stary', 'Ludwik Węgierski'] },
      { pytanie: 'Jak nazywa się największa gorąca pustynia świata?', odpowiedzi: ['Sahara', 'Gobi', 'Atakama', 'Kalahari'] },
      { pytanie: 'Które zwierzę biega najszybciej na lądzie?', odpowiedzi: ['Gepard', 'Lew', 'Antylopa', 'Koń'] },
      { pytanie: 'Które z tych ciał niebieskich jest gwiazdą?', odpowiedzi: ['Słońce', 'Księżyc', 'Jowisz', 'Wenus'] },
      { pytanie: 'Kiedy w Polsce jest najdłuższy dzień w roku?', odpowiedzi: ['Około 21 czerwca', 'Około 21 grudnia', 'Około 21 marca', '1 stycznia'] },
      { pytanie: 'Ile serc ma ośmiornica?', odpowiedzi: ['3', '1', '2', '8'] },
      { pytanie: 'Do jakiej gromady zwierząt należy wieloryb?', odpowiedzi: ['Ssaki', 'Ryby', 'Płazy', 'Gady'] },
      { pytanie: 'Jak nazywa się obrót Ziemi wokół własnej osi, który daje dzień i noc?', odpowiedzi: ['Ruch obrotowy', 'Ruch obiegowy', 'Zaćmienie', 'Grawitacja'] },
      { pytanie: 'Jeśli wszystkie smoki ziejące ogniem są gorące, a smok Burza zieje ogniem, to…', odpowiedzi: ['Burza jest gorący', 'Burza może być zimny', 'Burza nie jest smokiem', 'Nie da się nic powiedzieć'] },
      { pytanie: 'Jak nazywa się wyraz o przeciwnym znaczeniu, np. „ciepły – zimny”?', odpowiedzi: ['Antonim', 'Synonim', 'Homonim', 'Zdrobnienie'] },
    ],
  },
  {
    nazwa: 'mędrzec',
    wiekDo: 999,
    nagroda: 70,
    zagadki: [
      { pytanie: 'Kilobajt w informatyce to 2 do potęgi 10 bajtów. Ile to bajtów?', odpowiedzi: ['1024', '1000', '512', '2048'] },
      { pytanie: 'Kto sformułował teorię heliocentryczną?', odpowiedzi: ['Mikołaj Kopernik', 'Galileusz', 'Ptolemeusz', 'Kepler'] },
      { pytanie: 'Światło Słońca leci do Ziemi około…', odpowiedzi: ['8 minut', '8 sekund', '8 godzin', '8 dni'] },
      { pytanie: 'Pociąg jedzie 90 km/h. Ile przejedzie w 20 minut?', odpowiedzi: ['30 km', '45 km', '18 km', '20 km'] },
      { pytanie: 'Jeśli wszystkie chochliki są rogate, a Bob jest chochlikiem, to Bob…', odpowiedzi: ['jest rogaty', 'nie jest rogaty', 'może być bez rogów', 'nie jest chochlikiem'] },
      { pytanie: 'Kij i piłka kosztują razem 110 zł. Kij jest o 100 zł droższy. Ile kosztuje piłka?', odpowiedzi: ['5 zł', '10 zł', '1 zł', '15 zł'] },
      { pytanie: 'W którym roku Polska odzyskała niepodległość?', odpowiedzi: ['1918', '1945', '1989', '1791'] },
      { pytanie: 'Co oznacza „ironia”?', odpowiedzi: ['Mówienie odwrotnie niż się myśli', 'Mówienie bardzo cicho', 'Rymowanie', 'Kłamanie dla zysku'] },
      { pytanie: 'Która liczba jest liczbą pierwszą?', odpowiedzi: ['97', '91', '87', '93'] },
      { pytanie: 'Ile wynosi suma kątów w trójkącie?', odpowiedzi: ['180°', '360°', '90°', '270°'] },
      // Właściciel, 19 XII 2026: Hardkor = wiedza do końca liceum, bez wiedzy studenckiej.
      { pytanie: 'Jaki jest wzór sumaryczny soli kuchennej?', odpowiedzi: ['NaCl', 'KCl', 'NaOH', 'CaCO₃'] },
      { pytanie: 'Ile wynosi pH roztworu obojętnego (w 25 °C)?', odpowiedzi: ['7', '0', '14', '1'] },
      { pytanie: 'Którą część komórki nazywa się jej „elektrownią”?', odpowiedzi: ['Mitochondrium', 'Rybosom', 'Jądro komórkowe', 'Aparat Golgiego'] },
      { pytanie: 'Jednostką siły w układzie SI jest…', odpowiedzi: ['Niuton', 'Dżul', 'Wat', 'Paskal'] },
      { pytanie: 'Kto sformułował trzy zasady dynamiki?', odpowiedzi: ['Izaak Newton', 'Galileusz', 'Albert Einstein', 'Archimedes'] },
      { pytanie: 'Kto jest autorem „Dziadów”?', odpowiedzi: ['Adam Mickiewicz', 'Juliusz Słowacki', 'Zygmunt Krasiński', 'Cyprian Kamil Norwid'] },
      { pytanie: 'Kto napisał „Kordiana”?', odpowiedzi: ['Juliusz Słowacki', 'Adam Mickiewicz', 'Zygmunt Krasiński', 'Stanisław Wyspiański'] },
      { pytanie: 'Za „Chłopów” literackiego Nobla dostał…', odpowiedzi: ['Władysław Reymont', 'Henryk Sienkiewicz', 'Stefan Żeromski', 'Bolesław Prus'] },
      { pytanie: 'W którym roku umownie upadło Cesarstwo Zachodniorzymskie?', odpowiedzi: ['476', '1453', '395', '800'] },
      { pytanie: 'Kto stanął na czele powstania w 1794 roku?', odpowiedzi: ['Tadeusz Kościuszko', 'Józef Piłsudski', 'Romuald Traugutt', 'Józef Poniatowski'] },
      { pytanie: 'Kto był ostatnim królem Rzeczypospolitej przed rozbiorami?', odpowiedzi: ['Stanisław August Poniatowski', 'Jan III Sobieski', 'August II Mocny', 'Zygmunt III Waza'] },
      { pytanie: 'Monteskiusz zaproponował trójpodział władzy na…', odpowiedzi: ['Ustawodawczą, wykonawczą i sądowniczą', 'Królewską, kościelną i szlachecką', 'Miejską, wiejską i wojskową', 'Ludową, partyjną i sądową'] },
      { pytanie: 'Ile wynosi sinus kąta 30°?', odpowiedzi: ['1/2', '√3/2', '1', '0'] },
      { pytanie: 'Twierdzenie Pitagorasa dotyczy trójkątów…', odpowiedzi: ['Prostokątnych', 'Równobocznych', 'Rozwartokątnych', 'Wszystkich'] },
      { pytanie: 'Do jakiej potęgi trzeba podnieść 2, żeby otrzymać 64?', odpowiedzi: ['6', '5', '8', '32'] },
      { pytanie: 'Ile przekątnych ma sześciokąt?', odpowiedzi: ['9', '6', '12', '15'] },
      { pytanie: 'Iloczyn 2³ · 2⁴ to inaczej…', odpowiedzi: ['2⁷', '2¹²', '4⁷', '2¹'] },
      { pytanie: 'Prosta y = 2x + 3 przecina oś Y w punkcie…', odpowiedzi: ['(0, 3)', '(3, 0)', '(0, 2)', '(2, 3)'] },
      { pytanie: 'Liczba podzielna przez 6 jest na pewno podzielna przez…', odpowiedzi: ['2 i 3', '4', '12', '9'] },
      { pytanie: 'Jakim wzorem liczymy pole koła o promieniu r?', odpowiedzi: ['πr²', '2πr', 'πd', 'r²/2'] },
      { pytanie: 'Którego gazu jest najwięcej w powietrzu?', odpowiedzi: ['Azotu', 'Tlenu', 'Dwutlenku węgla', 'Argonu'] },
      { pytanie: 'Który pierwiastek ma symbol Fe?', odpowiedzi: ['Żelazo', 'Fluor', 'Fosfor', 'Srebro'] },
      { pytanie: 'Ile chromosomów ma zwykle komórka ciała człowieka?', odpowiedzi: ['46', '23', '48', '64'] },
      { pytanie: 'Jak nazywa się najbliższa Słońcu inna gwiazda?', odpowiedzi: ['Proxima Centauri', 'Syriusz', 'Gwiazda Polarna', 'Betelgeza'] },
      { pytanie: 'Dźwięk w powietrzu biegnie z prędkością mniej więcej…', odpowiedzi: ['340 m/s', '34 m/s', '3400 m/s', '300 000 km/s'] },
      { pytanie: 'Jak nazywa się zmiana kierunku światła na granicy powietrza i wody?', odpowiedzi: ['Załamanie', 'Odbicie', 'Polaryzacja', 'Interferencja'] },
      { pytanie: 'Odkrycie Ameryki w 1492 roku umownie otwiera epokę…', odpowiedzi: ['Nowożytną', 'Starożytną', 'Średniowieczną', 'Oświecenia'] },
      { pytanie: 'Na wyspie rycerze zawsze mówią prawdę, a łotrzy zawsze kłamią. Kto może powiedzieć „Jestem łotrem”?', odpowiedzi: ['Nikt z mieszkańców wyspy', 'Tylko rycerz', 'Tylko łotr', 'Każdy z nich'] },
      { pytanie: 'Rycerze zawsze mówią prawdę, łotrzy zawsze kłamią. A mówi: „B jest łotrem”. B mówi: „A i ja jesteśmy tacy sami”. Kim są?', odpowiedzi: ['A rycerzem, B łotrem', 'A łotrem, B rycerzem', 'Obaj rycerzami', 'Obaj łotrami'] },
      { pytanie: 'Z 8 jednakowych monet jedna jest lżejsza. Ile ważeń na wadze szalkowej wystarczy, żeby ją na pewno znaleźć?', odpowiedzi: ['2', '3', '1', '4'] },
      { pytanie: 'Ślimak wspina się na słup wysoki na 10 m: za dnia 3 m w górę, nocą zsuwa się 2 m. Którego dnia dotrze na szczyt?', odpowiedzi: ['8.', '10.', '7.', '9.'] },
      { pytanie: 'Jeśli „niektórzy mędrcy są leniwi”, a „wszyscy leniwi śpią długo”, to na pewno…', odpowiedzi: ['niektórzy mędrcy śpią długo', 'wszyscy mędrcy śpią długo', 'żaden mędrzec nie śpi długo', 'wszyscy śpiący długo są mędrcami'] },
    ],
  },
];

/** Jak często rachunek zamiast zagadki z listy (0–1). */
export const SZANSA_NA_RACHUNEK = 0.5;
/** Od poziomu „odkrywca” (Normalny i Hardkor): jak często zadanie tekstowe lub logiczne wymyślone przez grę (zagadkiLogiczne.ts) zamiast zagadki z listy. */
export const SZANSA_NA_LOGICZNA = 0.3;

/** Ilu mądrali: jeden na tyle szkół i kościołów (reszta miejsc stoi pusta). */
export const MADRALA_CO_ILE_MIEJSC = 4;
/** Jak daleko od szkoły lub kościoła stoi mądrala (w metrach). */
export const MADRALA_ODLEGLOSC_M = 500;

/** Mądrale: kto prosi o pomoc (`k` – kobieta, do form typu „miałam/miałem”). Prośby są w content/prosby.ts. */
export const MADRALE: { imie: string; powitanie: string; k: boolean }[] = [
  { imie: 'Pani Krysia', powitanie: 'Och, dobrze, że jesteś! Pomożesz mi?', k: true },
  { imie: 'Pan Zbyszek', powitanie: 'Przepraszam, mogę o coś zapytać?', k: false },
  { imie: 'Babcia Zosia', powitanie: 'Dziecko drogie, pomóż starszej pani…', k: true },
  { imie: 'Listonosz Heniek', powitanie: 'Zanim pobiegnę dalej – mam pytanie!', k: false },
  { imie: 'Sąsiadka Ela', powitanie: 'Hej! Masz chwilkę?', k: true },
  { imie: 'Dziadek Józef', powitanie: 'Młody człowieku, pomóż dziadkowi!', k: false },
  { imie: 'Pani Bibliotekarka', powitanie: 'Ciii… Szeptem: pomożesz mi?', k: true },
  { imie: 'Student Kuba', powitanie: 'Siema! Ratuj, mam zagwozdkę.', k: false },
];

/** Biblioteki: zagadki bibliotekarki – najwyżej tyle na jedno wejście do gry, każda za tyle EXP. */
export const BIBLIOTEKA_ZAGADKI = { naSesje: 3, exp: 10 };
