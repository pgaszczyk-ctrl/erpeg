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

## 11. Profesje: bonusy, „Oko” (geody, trofea), HP i stosy (pomysł 07.12.2026, czeka na kamienie z drugiego czatu)

Pełny prompt dla programisty: `docs/notatki/2026-12-07_profesje_bonusy_prompt.md`. Zamówienie ikon dla grafika: `docs/poczta/do-grafika/2026-12-07_53-P001_mineraly_trofea.md` (status: nowe, jeszcze niewysłane do grafika).

- **Zasada:** każda profesja daje inny rodzaj zysku, miękkie blokowanie (wszyscy mogą wszystko, specjalista lepiej i szybciej), bez nowych umiejętności.
- **Mag (skupienie):** rozpoznaje kamienie (najlepiej, bo ma najwyższe skupienie); szansa na geodę z tabeli właściciela (poziom skupienia × liczba kamieni od ostatniego trafienia, licznik pecha), potem losowanie minerału z geody (9 minerałów, 60/30/10 %).
- **Łowca (celność):** trochę szybszy (+5 % do +10 %, z limitem łącznego bonusu) i trofea ze zwierząt (skóry, kły, pazury, róg Kozła), podwójna szansa przy zabiciu strzałą.
- **Rycerz:** HP rosnące z krzepą (ok. +1 % na poziom, do 15–20 %, zaokrąglane do pół serca) oraz większe stosy (+25 %, mikstury 99 → 124, towary 200 → 250); bez dodawania slotów plecaka.
- **Decyzje właściciela (07.12.2026):** Arkion nazywa się Arkion (bez ukrywania); geodę klika się w plecaku przyciskiem „Zbadaj”, jak „Załóż” przy mieczu; rycerz i łowca też badają kamienie, ale ze swoim słabym skupieniem rzadziej rozpoznają, że kamień jest coś wart.
- **Czeka na:** kamienie do podnoszenia (osobny czat) i plik arkusza z tabelą szansy.
- **Później (poza tym pomysłem):** zastosowania rzemieślnicze minerałów (soczewki, krzesiwa, imbuing ametystem, aleksandryt zależny od pory dnia) – dziś nie ma rzemiosła, więc minerały to tylko towar na sprzedaż.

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
