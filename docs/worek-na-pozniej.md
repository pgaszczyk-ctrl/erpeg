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

---

## 12. Wyraźna noc na powierzchni — światło i nocne spotkania (11.12.2026)

**Cel.** Noc ma zmieniać wygląd świata i sposób podróżowania. Poza światłem otoczenie jest przyciemnione o 80–90% (start od 85%). Gazowe latarnie rzucają ciepłą poświatę na chodnik, około 30% okien świeci, a lampa bohatera oświetla teren dookoła. Budynki i drzewa zatrzymują światło bohatera i rzucają cień od niego. Na powierzchni nocą spotyka się średnio o 70% więcej wrogich zwierząt i o 20% więcej bandytów niż w dzień. Niektóre nocne patrole bandytów chodzą swobodnie po mieście. Na zwykłych cmentarzach sporadycznie pojawiają się duchy. Na ulicach zostaje ok. 10% dziennej liczby przechodniów.

### Co mamy w kodzie

- `src/map/Fog.ts` liczy światło dzienne z położenia na mapie. Noc 21:00–06:00 według zegara urządzenia jest liczona osobno w `Townsfolk.ts` i `MapRenderer.ts`. Wspólny stan pory dnia jest potrzebny, aby lampy, oświetlenie i spotkania zmieniały się razem także podczas gry. Mgła przyciemnia pergamin i zamglenie (parametr `nocCiemnosc: 0.78`), a jej maska wycina ten efekt w polu widzenia.
- `WeatherFx.ts` ma ciepły stożek lampy bohatera z małą poświatą wokół, bez blokowania przez przeszkody. Promienie `visionPolygon` kończą się na obrysach budynków, a przy tym oznaczają odkryte pola. `MapRenderer.ts` i `ziemia09.ts` mają dane wygenerowanych drzew i dzienne cienie budynków i koron. Dzienne cienie są malowane w kawałkach mapy z kierunku północno-zachodniego. Ruchome światło 360° wymaga oddzielnej maski z obliczeniami podobnymi do mgły.
- Gazowe latarnie mają klatkę dzienną i nocną oraz już wyznaczone miejsca przy ulicach. Generator w `src/gen/budynki.ts` barwi nocą około 45% zwykłych szyb, część bulajów świeci według osobnej reguły. Można wykorzystać te same miejsca i grafikę. Rozświetlenie ulicy i ścian wymaga osobnego nałożenia światła.
- `Townsfolk.ts` liczy dziś 30% przechodniów na noc przy planowaniu komórki i przechowuje raz wygenerowaną listę. `StreetEnemies` ma mnożnik gęstości 1,5 przy uruchomieniu sceny i podmianę chochlików na bandytów, ale domyślny tryb walki na żywo pomija tę podmianę i używa małych grup związanych z obszarem czerwonej mgły. `Lowiska.ts` planuje własne stałe łowiska i obozy. Zmiana jednego mnożnika da wynik inny od 1,7× dla zwierząt i 1,2× dla bandytów.
- `Lochy.ts` wyszukuje obszary mapy `cemetery` i wyklucza miejsca pamięci. `Etapy.ts` ma już półprzezroczysty niebieski wygląd zjawy. To podstawa dla nocnych spotkań na powierzchni. Upiór krypty to osobny boss.

### Plan wdrożenia

1. **Noc na TEST.** Ujednolić porę dnia na powierzchni na podstawie istniejącego obliczenia światła słonecznego dla współrzędnych bieżącej okolicy. Udostępnić wymuszanie dnia, zmierzchu i nocy tylko do testów. Nadać nocy chłodny granat, 85% przyciemnienia obszarów poza światłem, płynną zmianę o zmierzchu i świcie. Wykorzystać położenie gazowych latarni i stały wybór ~30% kwalifikujących się okien (budynek, ściana, piętro, okno). Zaliczyć do tej puli też bulaje i zachować wygląd okien zabitych deskami lub wybitych. Rozjaśnić szybę, fragment elewacji i ziemię tuż przy lampie, bez dziennej jasności w całym mieście. Oświetlenie ma odsłaniać szczegóły planszy. HUD, cele i komunikaty bojowe pozostają czytelne.
2. **Cienie od lampy bohatera.** Światło rozchodzi się promieniście 360° od postaci z miękkim spadkiem zasięgu. Ograniczyć obszar światła do widocznego terenu i przyciąć promienie o obrysy ścian oraz pnie i zwarte korony wczytanych drzew. Cienie mają zmieniać kierunek po obejściu przeszkody. Użyć dostępnych danych lokalnych o drzewach, z aktualizacją po ścięciu i wczytaniu kawałka mapy. Zacząć od jednej maski światła dla widoku, z ograniczoną rozdzielczością i częstotliwością przeliczania, oraz prostych stałych poświat przy latarniach i oknach. Maska oświetlenia jest efektem wizualnym. Zapis odkrytej mapy i zasady widoczności interakcji zostają po stronie obecnej mgły. Światło latarni i okien samo nie odsłania nieodkrytych miejsc. Unikać odmalowywania mapy i cieni wszystkich latarni przy każdym kroku.
3. **Przechodnie i wrogowie.** Zostawić stabilną dzienną listę mieszkańców i wybierać z niej nocą ok. 10% tą samą regułą dla wszystkich wczytanych ulic. Aktywne rozmowy, NPC fabularni, samouczek i podstawowe usługi (np. transport) zachowują dostępność. Dla losowych spotkań na powierzchni dodać osobne limity nocnych miejsc dla wrogich zwierząt (1,70×) i bandytów (1,20×), z ułamkami rozliczanymi deterministycznie w zbiorze komórek. Policzyć wspólnie łowiska i spotkania poza nimi, z wykluczeniem bossów i obsady misji. Zastąpić ogólny nocny mnożnik i nocną podmianę chochlików tam, gdzie obowiązuje nowy bilans, żeby premie się nie sumowały. Trzymać zwierzęta głównie w naturalnym terenie. Część budżetu bandytów przeznaczyć na małe patrole miejskie z kolizjami, trasą po dostępnych bocznych ulicach i limitem pościgu. Tam, gdzie dzienna baza bandytów wynosi zero, rozliczać patrole w skali dzielnicy lub mapy ze wspólnej puli. Jeśli baza całego pilota jest zerowa, jawnie opisać osobną małą stawkę nocnych patroli. Omijać punkt startu, szpital, kluczowe drzwi i obszary samouczka. Sprawdzić również, jak patrol wpływa na regenerację i możliwość ucieczki. Przełączać pule także w już odwiedzonej okolicy, stopniowo i poza kadrem. Wróg w walce zostaje do końca starcia. Zachować limity aktywnych stworów, odnowę, pokonane grupy i nagrody.
4. **Duchy cmentarne.** Zacząć od nieagresywnych, niebieskawych zjaw na alejkach. Propozycja pilotażu to 15% szansy na jedną krótką zjawę na kwalifikujący się cmentarz danej nocy, z wynikiem ustalanym przez identyfikator cmentarza i noc. Bez ponawiania losowania po oddaleniu się, wczytaniu fragmentu lub ponownym wejściu. Cmentarze dostępne w OSM, z wyjątkiem miejsc pamięci, z osobnym limitem dla pobliskich zjaw. Pilotaż bez łupów i EXP. Decyzję o walce ze zjawami podjąć po obejrzeniu pilota.

Szacunek do potwierdzenia po pierwszym pomiarze to 1–2 dni robocze na pilota światła, 2–3 na cienie i populację oraz 1–2 na zjawy i testy całości. Pierwszy odbiór po świetle, drugi po nocnych spotkaniach.

### Prompt dla programisty

> Przeczytaj punkt 12 i powiązany punkt 11 o Atlasie łowisk i bestiariusza. Potwierdź podane ścieżki w aktualnym kodzie. Zacznij od grywalnego pilota na TEST w Lublinie z wymuszaniem dnia, zmierzchu i nocy. Pokaż tę samą ulicę za dnia i w nocy, obejście narożnika i drzewa z lampą 360° oraz noc na zwykłym cmentarzu. Następnie podłącz pule 1,70× i 1,20×, miejskie patrole i 0,10× przechodniów według powyższego planu. Dorzuć sumy dziennych i nocnych spotkań ze stałej próbki komórek oraz pomiar płynności przed i po na telefonie, podczas chodzenia po centrum i lesie. Zarejestruj czasy klatek i przycięcia, szczególnie podczas przejścia przez zmierzch. Sprawdź też świt podczas walki, podróż, powrót z katakumb, aktywną rozmowę, dostęp do usług oraz miejsca pamięci. Użyj istniejącego raportu FPS i narzędzi do testów przeglądarkowych. Pokaż zrzuty i krótki klip z telefonu, podaj wyniki i różnice względem planu. Poproś właściciela o decyzję po pilotażu przed wydaniem na produkcję.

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
