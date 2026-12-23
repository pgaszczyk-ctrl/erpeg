# Worek na później

Pomysły odłożone na później. Co niedzielę rano Claude otwiera ten plik i podsumowuje, co w nim zostało do zrobienia.
Gdy coś zostanie zrobione albo odrzucone, przenieś to do sekcji „Zamknięte” na dole (z datą i jednym zdaniem dlaczego).

---

## 1. Wysokość terenu: wzgórza w miastach i góry, które widać (odłożone 29.11.2026, wracamy ok. 6.12.2026)

### Pomysł (właściciel)
- Wzgórza i różnice wysokości mają być widoczne i ładne także w mieście: Zamek Królewski na skarpie w Warszawie,
  wzgórze zamkowe w Lublinie, Droga pod Reglami w Zakopanem.
- Góry mają robić wrażenie, a strome zbocza mogą wyglądać na strome.
- Kłopot: strome zbocza zwrócone na północ odwracają się od kamery i znikają, więc nie widać, jak po nich iść.
- Wzór wyglądu: zrzut z gry w stylu CrossCode, który przysłałeś (tarasy z wysokimi skalnymi ścianami, trawa na krawędziach,
  głębia z chmurami tam, gdzie teren urywa się w dół).
- Nie chcemy znaków wysokości (schodów, murów oporowych dodawanych tylko po to, żeby pokazać wzniesienie).
- Jedno źródło wysokości dla całego świata: **Copernicus GLO-30** (30 m, cała Ziemia). Bez osobnych danych dla Polski.
  Działa wszędzie tak samo, np. w Kuala Lumpur, bez ręcznej pracy dla pojedynczych miejsc.

### Co już sprawdziliśmy (makieta na silniku gry, 29.11.2026)
- Kod makiety jest na gałęzi `ccr-0ce68f6f-r135xq` i włącza się tylko z parametrem `?wzgorza=<plik wysokości>`
  (`src/makieta/wzgorza.ts`).
- **Obrót mapy w 4 strony działa** (`?obrot=0|90|180|270`, `src/map/CityMap.ts` `obrocRzut`): kamera może stanąć na
  północy, południu, wschodzie albo zachodzie, a generator, kolizje i teren działają w obróconym układzie bez zmian.
  To odpowiedź na zbocza od północy: z drugiej strony stają się widoczne.
  Haczyk: obrazki od grafika (Zamek Lubelski, Targi, Brama Krakowska) mają tylko jeden widok.
- **Ciągłe wypiętrzenie terenu** (każdy punkt ziemi przesunięty w górę ekranu o swoją wysokość, ukosem ścian budynków):
  działa, ale efekt jest za słaby. Nawet przy trzykrotnym przewyższeniu wzgórze w Lublinie tylko się przesuwa.
- **Tarasy liczone wprost z wysokości** (wysokość w stopniach): krawędzie przecinają drogi koślawo, więc ta wersja została
  odrzucona.
- Copernicus to model powierzchni (z budynkami i koronami drzew). Makieta odfiltrowuje budynki prostym filtrem
  (wycina wybrzuszenia węższe niż ok. 60 m); las zostaje trochę wyżej.
- Przy okazji: próbka mapy Warszawy (`data/world-sample/warszawa.pmtiles`) i naprawa instalacji narzędzia `pmtiles`
  w workflow „World map sample”.

### Proponowane rozwiązanie (do zrobienia)
1. **Ściany tylko tam, gdzie teren naprawdę się urywa**: skarpa warszawska, zbocza wzgórza zamkowego, brzegi wąwozów,
   zbocza gór. Łagodne stoki zostają ciągłe, tylko lekko wypiętrzone i cieniowane.
2. **Krawędź ściany prowadzona po zieleni**, nigdy w poprzek ulicy ani przez budynek.
3. **Każda droga, która przecina krawędź, staje się rampą**: stopień rozłożony wzdłuż drogi, z murkiem po bokach
   (jak ścieżki w CrossCode). Od tego zależy, czy da się chodzić od każdej strony.
4. **Głębia w dół**: tam, gdzie teren opada daleko, w tle mgła i dalekie zbocza (jak chmury na wzorcowym zrzucie).
5. **Obrót kamery w 4 strony** jako opcja dla gracza, dopiero gdy zabytki od grafika dostaną widoki z 4 stron
   albo zostaną narysowane kodem.
6. Najpierw prototyp na wzgórzu zamkowym w Lublinie i skarpie warszawskiej, zrzuty dla właściciela, potem decyzja.

Uwaga: to większa robota w generatorze mapy (rozpoznawanie stromych krawędzi, rampy na drogach), a nie szybka nakładka
na obraz.

---

## 10. Wysoki priorytet — NPC generowani z kodu (04.12.2026)

- Zastąpić obecne modele GLB i sprite’y NPC postaciami generowanymi z kodu przy użyciu tego samego mechanizmu co główny bohater.
- Zachować rozpoznawalny wygląd ważnych NPC oraz ich dotychczasowe funkcje i interakcje w grze.
- **Częściowo zrobione (06.12.2026, TEST, gałąź ccr-2b620258-exgzzy):** kodem są już ludzie, stałe postacie i stwory, a teraz także rywal i Gladiator na arenie, Elzet 10 w walce, straganiarz w hali kulociągu, pasażerowie kul, kapitan portu (własny strój), zjawy (znów niebieskie) oraz konie z wozami (koń na dyszlu pod różnym kątem do wozu, ustawiony wzdłuż drogi).
- **Zostało:** smoki – na razie wszystkie spotkania wyłączone (`SMOKI_WLACZONE` w src/content/smoki.ts), do przerobienia kompleksowo; portrety rozmówców – od grafika, lista w docs/poczta/do-grafika/2026-12-06_52-P001_portrety_rozmowcow.md (po dostawie trzeba je podpiąć w grze pod nowymi nazwami).

---

## 11. Atlas łowisk i bestiariusza — opinia i plan wdrożenia (11.12.2026)

**Dla programisty.** Przeczytaj [Atlas łowisk i bestiariusza EXP-LORE](EXP-LORE_atlas_lowisk_i_bestiariusza.pdf). Obejmuje krótkie akcje w mieście i poza nim, piwnice i wielopoziomowe lochy, regionalny bestiariusz z wpływem pogody i pory dnia oraz forty jako całe osady (strony 29–35).

1. **Zaopiniuj pomysły w odniesieniu do obecnego kodu.** Wskaż, co można oprzeć na istniejącym generatorze łowisk, siedlisk i lochów, co wymaga rozbudowy, a co Twoim zdaniem warto uprościć, odłożyć lub odrzucić. Uwzględnij jakość danych OSM poza Polską oraz wydajność na telefonie.
2. **Przygotuj plan wdrożenia etapami.** Zaproponuj najmniejszy grywalny pilotaż, kolejność prac, zależności, orientacyjną pracochłonność i decyzje potrzebne od właściciela. Oszacuj osobno krótkie aktywności, bestiariusz i forty wielobudynkowe.
3. **Zaproponuj testy odbioru.** Sprawdź, jak mierzyć dostęp do pierwszej akcji w ciągu minuty w mieście i w dziczy, jak dać początkującemu bezpieczny odwrót przed elitą oraz jak zachować przejazd główną drogą obok fortu. Dwa schematy Miłocina z atlasu potraktuj jako kandydatów do weryfikacji na mapie.

Na tym etapie oddaj opinię i plan do decyzji właściciela. Wdrożenie zmian w grze jest kolejnym zadaniem.

**Legendy — ODŁOŻONE, wrócić później (decyzja właściciela 13.12.2026).** Na teraz wchodzą tylko polskie: Borowy, Baba Wodna, Południca, Licho (etap 4). Do późniejszego włączenia (atlas s. 19–21, 26–27 i lista E zadania): Troll (Skandynawia), Satyry (Grecja), Minotaur (Kreta), Kelpie (Szkocja), Hiisi (Finlandia), Huldufólk (Islandia), Duch Gór / Krakonoš (Karkonosze), Kappa i Yuki-onna (Japonia), Naga (Kambodża), Ahuítzotl (Meksyk), Curupira (Brazylia), Kikimora (Polska, bagna i stare chaty). Każda: region kulturowy, rdzeń łowiska, wspólna „próba znaków”, nagroda raz na cykl miejsca.

**Etap 0 oddany (13.12.2026):** opinia, plan etapów 1–6 i 10 pytań w [docs/atlas/ETAP0_opinia_i_plan.md](atlas/ETAP0_opinia_i_plan.md). Czeka na decyzje właściciela.

---

## 12. Wyraźna noc na powierzchni — światło i nocne spotkania (11.12.2026)

**Wersja do TEST z 12.12.2026.** Zgodnie z decyzją po makiecie gra dochodzi płynnie do 85% mroku wraz z lokalnym końcem zmierzchu cywilnego. Świecą latarnie i około 30% okien. Lampa bohatera ma 90% promienia z makiety. Duch cmentarny to walczący potwór z łupem i EXP. Szczegóły, testy i ograniczenia są w [przekazaniu](PRZEKAZANIE_chatgpt.md).

**Do dalszej pracy po ocenie TEST**

- Podłączyć premie do zasięgu lampy z założonych talizmanów. Parametr jest już w `zasiegLampy`.
- Porównać płynność w centrum i gęstym lesie na telefonie oraz po powrocie z lochu. Sprawdzić świt i zmierzch w dłuższej sesji.
- Ocenić po kilku spacerach gęstość dodatkowych wrogów i zasięg pościgu patroli. Cele to średnio 1,70× zwierząt, 1,20× bandytów i 0,10× przechodniów. Sprawdzić także dzielnice bez dziennych bandytów, gdzie dopuszczono jeden patrol na km².
- Produkcja po odrębnej decyzji właściciela.

---

## 13. Forty — pozostałe załogi regionalne (15.12.2026, właściciel: „następne załogi dodaj do worka na później”)

Zrobione i na TEST: Parowi Rabusie z Doliny (Ameryka Pn.) i Kajmanie Bractwo (Brazylia). Tam, gdzie nie ma jeszcze
swojej załogi, w fortach stoją Wolne Chorągwie (mur jest już regionalny). Propozycje, kolejność i zasady:
[docs/atlas/ETAP6_zalogi_swiata.md](atlas/ETAP6_zalogi_swiata.md), sekcja 2. Do zrobienia, po jednej:

- Indie, Azja Płd. – **Kompania Mosiężnego Słonia** (skarb: kocioł słonia; mur lateryt).
- Chiny, Mongolia, Tajwan – **Bractwo Jadeitowej Małpy** (wieża fajerwerków; bambus).
- Afryka Subsaharyjska – **Hienie Bractwo** (kopiec łupów z bębnem; glina).
- Bliski Wschód, Afryka Pn., Azja Śr. – **Synowie Piaskowej Burzy** (cysterna; suszona cegła).
- Meksyk, Ameryka Śr., Andy – **Kojoty z Przełęczy** (wóz z łupem; suszona cegła).
- Japonia, Korea – **Klan Kruczych Masek** (dzwon alarmowy; mur japoński).
- Azja Płd.-Wsch. – **Rzeczni Piraci Mglistej Delty** (parowa łódź w szopie; bambus).

Przy okazji: skarb fortu (drezyna Rabusiów, szopa Kajmanów) bywa częściowo zasłonięty dachem sąsiedniego domu –
odsunąć go od domów. Uwaga do testów: w małych próbkach mapy świata test Node nie stawia fortów (otoczenie 2 km
wychodzi poza próbkę), a gra stawia – test przeglądarkowy trzeba zaczynać tuż przy forcie.

---

## 14. Zestawy przedmiotów, zielone (22.12.2026, właściciel: „zapomniałem o zestawach, to na kiedyś”)

- W grze działa już podstawa: `katalog.ts` (`zestawy`, bonusy za 2 części, 3 części, komplet) i edytor w panelu admina. Kolor zielony jest dla nich zarezerwowany.
- Do wymyślenia: jakie zestawy, skąd wypadają części i od którego poziomu, oraz jak mają się do cech magicznych, gwiazdek i zaklęć z `docs/przedmioty-magiczne.md`.
- Na start: części zestawu nie losują cech, ale mogą mieć gwiazdki i zaklęcie u kowala. Komplet nie powinien być silniejszy od fioletowych rzeczy na tych samych miejscach.

---

## 15. NAJWYŻSZY PRIORYTET — Kręgi teleportacyjne i kufer w rurach (15.12.2026)

**Najważniejszy punkt w worku: robić jako pierwszy.**

### Decyzja właściciela (czat 🛠 Technika, 14–15.12.2026)
- W miastach stoją kręgi teleportacyjne (fontanna z mosiężnymi wrotami, rysowane kodem). Gracz ładuje kamień w mieście A,
  dociera z nim do B (pieszo, woźnicą, pociągiem, promem; teleport i diament go rozładowują) i wstawia go w B.
  Od tej chwili **wszyscy** mogą skakać z A do B (asynchroniczny RPG: korzystam z tras, które zanieśli inni).
- Cena skoku = cena pociągu × godziny jazdy pociągiem, co najmniej 2 × cena pociągu, bez górnej granicy.
  10% dla tego, kto zaniósł kamień (listem do kufra), reszta znika z gry. On sam lata tą trasą za darmo.
- Kamień wygasa po 23 użyciach albo 3 dniach; kolejka kamieni na trasie (działa najwcześniej wstawiony).
- Kufer jak dziś jest wszędzie; po teleporcie dochodzi pocztą pneumatyczną z prędkością dźwięku (Warszawa ok. 7 min,
  Paryż ok. 1 h 10 min, Nowy Jork ok. 6 h).
- Okno operatora: kołowrotek celów (wybrany + dwa sąsiednie, alfabetycznie, czas pieszo w nawiasie), zakładki
  Podróż / Wstaw kamień / Naładuj.

### Pełne zadanie dla programisty
- **`docs/kregi-teleportacyjne.md`** — mapa świata, GUI, serwer, pokrętła, kolejność prac i testy.
- Przed startem właściciel potwierdza rozdział 7 tego dokumentu (m.in. bez limitu zasięgu kamienia, czekanie na kufer
  także w domu).

---

## 16. Parowy ślizgacz — szybszy rejs po morzach (15.12.2026)

### Decyzja właściciela
- Nowa opcja u kapitana portu: **„Parowy ślizgacz”**, płynie **140 km/h** (2× szybciej niż zwykły prom, `PROM.kmh` 70).
- Cena: **1 💎 + dwukrotność ceny zwykłego biletu w złocie** (cena promu to dziś `PROM.oplata` 150 + `PROM.zaKm` 6 za km).
- Ślizgacz trzeba **narysować kodem na mapie**: stoi przy porcie obok kapitana, z mosiądzem, kotłem, parą i płozami,
  z kadłubem uniesionym nad wodą. Bez świecenia i magii. Zasada: wszystko na mapie rysujemy kodem.

### Stan dzisiejszy (sprawdzony)
- Zwykły prom płynie 70 km/h od 1.11.2026. Atlantyk (Gdynia → Nowy Jork, ok. 7000 km) zajmuje ok. 4 dni.
  Ślizgacz skróci to do ok. 2 dni. Krótkie linie trwają kilka godzin.
- Woźnice mają już przyspieszenie 2× za 💎 (`chooseSpeed`, `rideMs(km, times)`). Przy wdrożeniu warto użyć tego samego mechanizmu.

### Do ustalenia przy wdrożeniu
- Czy ślizgacz pływa na wszystkich liniach, czy tylko na długich (między portami flagowymi i na liniowcach, rejsy ponad dzień).
  Propozycja: tylko na długich.
- Ekran podróży (`drawSea` w journey.ts) powinien pokazywać ślizgacz zamiast zwykłego statku.

### Fabuła (zgodnie z biblią arkionu)
- Nie nazywamy go „łodzią arkionową”: gracz nie może za wcześnie poznać arkionu.
- Kapitan mówi tylko, że kotły grzeją się „od ciepłych kamieni z dalekich złóż”.
- Słowo „arkion” pojawia się w opisie dopiero przy fladze `wiedza:KNOWS_MINERAL`.

### Pomysł obok (już w planach)
- W czasie długiego rejsu gazetę przynosi mosiężny gołąb, a w niej łamigłówka i drobna nagroda.
  To skraca odczuwane czekanie bez zmiany prędkości.

---

## Zamknięte

- **5. Grafika znika po wyjściu z katakumb** (zrobione 05.12.2026, TEST): kolejka rysowania mapy pomija już niepotrzebne zlecenia, a narysowana okolica i wysokie budynki są zapamiętywane na czas pobytu w lochu – po wyjściu kadr jest pełny w ok. 0,1–0,4 s (wcześniej do ~55 s); pomysł z heksami niepotrzebny.
- **9 (część: celowanie i trafienia łuku) — 06.12.2026, tylko serwer TEST.** Z łuku strzela się, przesuwając ATAK w stronę celu: widać tylko blady stożek 45°, a strzała leci w najbliższego wroga w nim; samo stuknięcie działa tylko na wroga tuż obok (na zmianę strzał z bliska i cios łukiem, połowa obrażeń strzały); bez znaczków i komunikatów; sprawdzone na kukle, ruchomym celu i kilku wrogach z przeszkodą (`scripts/tests/browser-celowanie.mjs`). Reszta punktu 9 (samouczek) zostaje otwarta.
- 3. Obrys celu akcji (05.12.2026) – sprawdzone: obwódka biegnie po konturze obiektu, a bez obrazka jest mała złota elipsa; kwadrat zostaje tylko w trybie próbnym `?makieta=rysowana`. Bez zmian w kodzie.
- 4. Trzy tryby w kreatorze (05.12.2026) – sprawdzone: od 1.101 kreator ma Family / Normalny / Hardcore zamiast suwaka. Bez zmian w kodzie.
- 6. Stary quest strażnik/łuk/miś (05.12.2026) – sprawdzone: `PROLOG_WLACZONY = false`, aktywny zapis jest oznaczany jako „pominięty”, nic nowego się nie uruchamia. Bez zmian w kodzie.
- 2. Pasek treningu (05.12.2026) – ćwiartka okręgu przyklejona do przycisku ataku (w trybie na żywo), środek ekranu wolny (TEST).
- **Punkt 8, przepustowość przejść (05.12.2026):** bohater przy zablokowanym kroku próbuje teraz skrętów do ok. 80° (także idąc w jedną stronę), a gdy mimo to stoi zakleszczony, zostaje przesunięty na najbliższe luźne miejsce; test na prawdziwej mapie (Cyrulicza, Rybna, Lubartowska, Grodzka) znajduje pułapki: 5 → 1 przed zabezpieczeniem, 0 po nim. Dzielenia budynków nie było potrzeba.
- **7. Rozwinięcie magii żywiołów** — zrobione 06.12.2026 na serwerze TEST: lód spowalnia/unieruchamia, prąd spowalnia/ogłusza, ogień podpala i przeskakuje (2 cele zwykłym, 3 mocnym), z ochroną przed blokowaniem; liczby w `src/content/magiaZywiolow.ts`.
