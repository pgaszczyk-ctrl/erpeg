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

## 2. Mniejszy pasek treningu z boku ekranu (01.12.2026)

- Pasek treningu nadal zajmuje dużo miejsca na środku widoku gry, jak na zgłoszonym zrzucie z walki ze szkieletem.
- Zmniejszyć pasek wyraźnie i przenieść go w boczną część HUD-u, tak żeby środek widoku gry był wolny.

## 3. Obrys przedmiotu z dostępną akcją (01.12.2026)

- Obecnie przy przedmiocie z dostępną akcją pojawia się kwadratowy znacznik.
- Zastąpić go obwódką biegnącą po konturze samego przedmiotu, żeby od razu było widać, którego obiektu dotyczy akcja.

## 4. Trzy tryby trudności w kreatorze postaci (01.12.2026)

- Na ekranie tworzenia postaci w wersji 1.096 nadal widać stary suwak z pięcioma poziomami trudności, jak na zgłoszonym zrzucie.
- Zastąpić suwak wyborem trzech ustalonych trybów: Family, Przygoda i Hardcore.

## 5. Wysoki priorytet — grafika znika po wyjściu z katakumb (aktualizacja 04.12.2026)

- Pilne. Na produkcji 1.101 po wyjściu z katakumb przy Cyruliczej w Lublinie, przy włączonym powiększeniu, postać, klapa i przechodnie zostali na zielonym tle. Bruk i budynki wracały fragmentami, a część widoku nadal była pusta przy ostatnim sprawdzeniu.
- Przejrzeć, jak gra przechowuje, wczytuje, rysuje i zwalnia zasoby powierzchni przy wejściu do lochu i powrocie. Wcześniejsza obserwacja wskazywała, że renderer próbuje rysować bardzo dużo rzeczy naraz. Zmierzyć obciążenie i ustalić, czy ma to związek z błędem.
- Pomysł do oceny przez programistę. Utrzymywać aktywny heks gracza i sześć sąsiednich. Po przejściu do sąsiedniego heksu wykorzystać cztery wspólne heksy, doczytać trzy nowe i zwolnić trzy opuszczone. Przy powrocie ponownie doczytać potrzebne fragmenty. Rozmiar rzędu 800 m² na heks to punkt wyjścia do pomiarów. Sprawdzić pokrycie całego kadru przy różnych poziomach powiększenia i koszt doczytywania podczas ruchu.
- Sprawdzić kilka kolejnych wejść i wyjść przy zwykłym i powiększonym widoku. Po powrocie cały widoczny obszar powinien się poprawnie wyświetlać.

## 6. Stary quest ze strażnikiem, łukiem i misiem nadal pojawia się w grze (01.12.2026)

- Nadal można trafić na quest ze strażnikiem, łukiem i misiem.
- Sprawdzić wcześniejsze ustalenia o wycofaniu tego questa. Jeśli miał zostać usunięty, ustalić, dlaczego nadal się pojawia, i wycofać go zgodnie z ustaleniami.

---

## 7. Rozwinięcie magii żywiołów (03.12.2026)

Czasy poniżej są wartościami startowymi do testów balansu.

| Żywioł | Zwykły atak | Mocny atak |
| --- | --- | --- |
| Lód | Spowalnia ruch na ok. 1,5 s. | Unieruchamia na ok. 1 s. Wróg może nadal atakować cele w zasięgu. |
| Prąd | Spowalnia ruch i tempo ataków na ok. 1 s. | Przerywa przygotowywany atak i ogłusza na ok. 0,75 s. |
| Ogień | Podpala na ok. 3 s. Płomień może przeskoczyć raz, na jednego pobliskiego wroga. | Podpala na ok. 4 s. Płomień może przeskoczyć dwa razy, kolejno po jednym wrogu. |

- Po ok. 1 s od podpalenia płomień szuka najbliższego podatnego wroga w małym promieniu. Jeśli wrogowie się rozbiegną i w zasięgu zabraknie celu, łańcuch gaśnie. Każdy kolejny cel pali się krócej. Jedno trafienie może podpalić łącznie maksymalnie dwa cele zwykłym atakiem i trzy mocnym.
- Kolejne bezpośrednie trafienie ogniem odświeża podpalenie. Płomień przeniesiony przez wroga nie odświeża trwającego podpalenia i nie wraca na cele już objęte tym samym łańcuchem.
- Szkielety otrzymują co najwyżej niewielkie obrażenia od bezpośredniego trafienia ogniem. Nie zapalają się ani nie przekazują płomienia. Driady i treefolki otrzymują większe obrażenia od podpalenia, przy tym samym limicie przeskoków.
- Po mocnym unieruchomieniu lodem albo ogłuszeniu prądem wróg zyskuje krótką ochronę przed kolejnym mocnym efektem obu żywiołów, żeby nie dało się blokować go w nieskończoność.

---

## 8. Wysoki priorytet — przepustowość przejść i zakleszczanie przy budynkach (04.12.2026)

- Na produkcji 1.101 przy Cyruliczej w Lublinie postać weszła w wąski pas między płotem a budynkiem z fioletowym dachem. Powrót na chodnik wymagał wielu prób, a wznowienie gry przywróciło pozycję w tym samym miejscu.
- Sprawdzić minimalną szerokość przejść po uwzględnieniu kolizji postaci, ogrodzeń i narożników. Jeśli gracz może wejść w przesmyk, powinien też móc z niego wyjść zwykłym ruchem.
- Rozważyć dzielenie wyjątkowo dużych lub długich brył na mniejsze segmenty i dodawanie między nimi czytelnych, przechodnich przesmyków. Sprawdzić na Cyruliczej, czy poprawka ułatwia dojście do kryjówki, oraz na kilku innych gęsto zabudowanych ulicach.

---

## 9. Wysoki priorytet — przebudowa questa startowego (04.12.2026)

- Wprowadzić nowy samouczek „Nabór do straży” dla nowych postaci. Zastąpić powtarzalną trasę z listem przewidywalnym naborem, treningiem miecza i łuku oraz wyborami na posterunku. Stare, rozpoczęte wersje obsłużyć zgodnie z projektem.
- Generować osiągalne miejsca naboru i szkolenia w dowolnym miejscu startu, z punktami zastępczymi. Prowadzić gracza po przechodniej trasie i rozdzielić interakcje z NPC, drzwiami i celami treningowymi.
- **Zależność o wysokim priorytecie — przeprojektować celowanie i trafienia łuku.** Sprawdzić wybór celu, przeszkody i kolizje pocisków. Gracz ma widzieć, w kogo celuje, dlaczego strzał jest niedostępny i co faktycznie trafił. Potwierdzić działanie na kukle, ruchomym trenerze i kilku rekrutach przed włączeniem nowego samouczka.
- Projekt i kryteria odbioru: [EXP-LORE_samouczek.md](https://github.com/pgaszczyk-ctrl/erpeg/blob/585580a6829d54430669c7d56f9530a7ba8c13de/docs/EXP-LORE_samouczek.md).

---

## 10. Wysoki priorytet — NPC generowani z kodu (04.12.2026)

- Zastąpić obecne modele GLB i sprite’y NPC postaciami generowanymi z kodu przy użyciu tego samego mechanizmu co główny bohater.
- Zachować rozpoznawalny wygląd ważnych NPC oraz ich dotychczasowe funkcje i interakcje w grze.
- **Częściowo zrobione (06.12.2026, TEST, gałąź ccr-2b620258-exgzzy):** kodem są już ludzie, stałe postacie i stwory, a teraz także rywal i Gladiator na arenie, Elzet 10 w walce, straganiarz w hali kulociągu, pasażerowie kul, kapitan portu (własny strój), zjawy (znów niebieskie) oraz konie z wozami (koń na dyszlu pod różnym kątem do wozu, ustawiony wzdłuż drogi).
- **Zostało:** smoki – na razie wszystkie spotkania wyłączone (`SMOKI_WLACZONE` w src/content/smoki.ts), do przerobienia kompleksowo; portrety rozmówców – od grafika, lista w docs/poczta/do-grafika/2026-12-06_52-P001_portrety_rozmowcow.md (po dostawie trzeba je podpiąć w grze pod nowymi nazwami).

---

## Zamknięte

(nic)
