# EXP-LORE — Nabór do straży

Specyfikacja dla programisty · propozycja v1 · 4 grudnia 2026

## Przebieg i tempo

Gracz wybiera, czy chce dołączyć, a pierwsza dostawa kończy się od razu przyjęciem do szkolenia na posterunku. Stamtąd przechodzi do rzeczywistej próby z mieczem. Powroty zostają w dwóch miejscach, w których urzędnik podejmuje decyzję lub zamyka szkolenie. Stary ciąg z listem, łucznikiem i chochlikami przestaje startować u nowych postaci uruchamianych na v1. Chochliki zostają punktem odniesienia dla prędkości finałowych rekrutów. Istniejące postacie kończą rozpoczętą wersję, a ukończenie starej wersji wyklucza automatyczny reset szkolenia.

Cel dla playtestu to pierwszy cios do 5 minut od założenia postaci. Mierzyć osobno czas marszu, pierwsze trafienie, błędne interakcje i próby łuku. 1,5 km jest granicą wyszukiwania, a ścieżka powyżej docelowego czasu dojścia powinna uruchomić bliższy punkt zastępczy. Długie dojścia i blokada ponownej próby to główne ryzyka tempa.

## Generowanie i nawigacja

| Punkt | Reguła wyboru | Rozwiązanie zastępcze |
|---|---|---|
| Nabór | Trzy osoby łącznie, w tym dowódca. Około 100 m po przechodniej trasie od startu. Wykrzyknik nad dowódcą. Przy starcie widoczna wskazówka kierunkowa nawet poza kadrem. | Najbliższa otwarta przestrzeń po tej samej stronie przeszkody, w zasięgu mapy startowej. |
| Posterunek | Przechodnie wejście punktu straży/policji, potem urzędu. Preferuj bliższy cel, zacznij wyszukiwanie od 500 m promienia i rozszerz do 1,5 km od naboru. Nigdy nie odrzucaj celu tylko dlatego, że leży bliżej niż 500 m. Sortuj po długości dojścia. | Punkt mobilny przy dostępnej drodze lub na polanie. Można go umieścić bliżej niż 500 m. |
| Trener i kukła | Szukaj placu 200–400 m po trasie od posterunku. Jeden plac obsługuje miecz i łuk. Testuj wolną przestrzeń na pozycje startowe, manewr, cztery podejścia i linię strzału. | Najbliższa osiągalna zatoka lub wydzielony proceduralny plac treningowy osiągalny z posterunku. |
| Krypta C | Wybierz najbliższe osiągalne wejście i pierwszy poziom, którego trudność mieści się w budżecie wczesnej gry danej postaci. | Mała proceduralna krypta z pojedynczym poziomem i lokalnym motywem. |

Weryfikuj trasę od punktu interakcji do punktu interakcji na tej samej nawigacji, która uwzględnia kolizje gracza. Cel na mapie z trasą, strzałka do następnego zakrętu, a w zasięgu interakcji znacznik nad właściwym NPC. Jeżeli fragment mapy zmienił się po aktualizacji, przelicz trasę i przenieś cel do punktu zastępczego dopiero po stwierdzeniu braku przejścia. Zapisuj powiązania z miejscami i identyfikatory encji od chwili wyboru, aby wylogowanie lub odładowanie mapy nie zmieniało celów.

Zachowaj oddzielne obszary interakcji dla NPC, drzwi i kukły. Kliknięcie zwraca wskazaną encję. Podpowiedź dla E lub przycisku dotykowego wskazuje nazwę encji, a w kolizji z innymi dostępnymi celami preferuje aktywny cel questa. Podświetl bieżący wybór przed użyciem interakcji. Przy wejściu w trening przypnij mały licznik przy krawędzi ekranu, schowaj znaczniki nawigacji nad polem walki i odsłoń sylwetki oraz zapowiedzi ciosów.

## Ścieżka miecza

| Etap | Zdarzenie i warunek zaliczenia | Efekt |
|---|---|---|
| Oferta | Rozmowa z dowódcą. „O proszę, kolejny zainteresowany? W obecnych czasach nie wiadomo, ilu rekrutów będziemy potrzebować. Chcesz się sprawdzić w straży?” | Tak uruchamia szkolenie. „Nie” otwiera potwierdzenie „Na pewno? Nauczyłbym cię podstaw. Oooj, szybko. Zresztą co lepszego masz do roboty?”. Drugie „nie” kończy rozmowę. „Jakbyś zmienił zdanie, porozmawiaj z kimś na posterunku”. Oferta pozostaje dostępna również u dowódcy. |
| Przyjęcie | Gracz akceptuje ofertę. | Jednorazowo wydaj miecz, pancerz i tarczę najniższej jakości oraz dokument zgłoszenia. Pokaż wyposażenie i zasady założenia. Jeżeli brakuje miejsca, zarezerwuj odbiór u dowódcy lub w interfejsie zadania. |
| Dostawa | Rozmowa na posterunku z dokumentem. | Urzędnik przyjmuje dokument. „No to co, rekrucie {imię}. Pora na pierwsze zadanie. Spokojnie, będzie łatwo”. Wskazuje trenera. |
| Kukła | Gracz rozmawia z trenerem i trafia kukłę mieczem 10 razy. | Krótka podpowiedź ruchu i zwykłego ataku wg aktualnych przypisań, także na telefonie. Licz potwierdzone trafienia, pokaż 10/10 i wezwij gracza. |
| Trener | Po rozmowie trener rozpoczyna sparing. „Kukła nie może ci oddać. Spróbuj ze mną”. Koniec przy utracie co najmniej ⅓ początkowej puli HP dowolnego uczestnika. | Ciosy trenera zadają 10% normalnych obrażeń. Zachowaj ułamki lub większą pulę techniczną, żeby 1 HP przy 5 HP nie niweczyło osłabienia. Utnij ostatnie obrażenia na progu sparingu. Pokaż jedną czytelną zapowiedź zamachu i podpowiedź zejścia z linii ataku. Oba wyniki prowadzą dalej. |
| Dwójka | „Nieźle! Tadeusz, Julka, do mnie”. Rekruci wchodzą z dwóch czytelnych pozycji. Po pierwszym trafieniu zadanym przez gracza pokaż naładowany mocny atak i jego koszt. Każdy odpada po zejściu do 50% startowego HP. | Bezpieczny sparing. Gdy gracz dojdzie do granicy porażki, zatrzymaj starcie, odtwórz pozycje i pozwól spróbować ponownie. Po wycofaniu obu trener wzywa gracza. |
| Dokument | „Będzie z ciebie jako-taki strażnik. Potrenuj jeszcze chwilę, ja wypiszę dokumenty”. Od tej rozmowy licz czas. Wydaj dokument przy powrocie, gdy upłynęło 60 s i krzepa ≥ 2 albo gdy upłynęło 300 s. | Zbyt wczesny powrót pokazuje warunek i dostępny czas. „Jeszcze chwilę, z mieczem w dłoni jestem jednak sprawniejszy niż z piórem”. Kukła dalej daje postęp umiejętności zgodnie z regułami treningu. |

Sparingi używają osobnej puli treningowej i rund bez śmierci, zużycia sprzętu, łupów lub doświadczenia za pokonanie osoby. Przy wyjściu poza plac zakończ próbę i odtwórz stan świata bez naliczania porażki. Tych samych rekrutów użyj później w finale. Zdarzenie trafienia musi pasować do bieżącego etapu, encji, gracza i typu broni, a jego ID chroni przed podwójnym zliczeniem.

## Decyzja na posterunku

Urzędnik odbiera dokument z treningu miecza. „No proszę, szybko poszło. Podobało się?”

| Opcja dialogowa | Dalszy przebieg |
|---|---|
| A · „Melduję, że jestem gotowy na więcej” | Wydaj podstawowy łuk, kołczan i 99 strzał. Skieruj do trenera łuku na tym samym placu. |
| B · „Liczyłem na porządny trening…” | Trener zleca krzepę ≥ 3. Jeżeli poziom już osiągnięto, uzna go przy rozmowie. Wydaje dwie fiolki leczenia i miecz średniej jakości. Po powrocie posterunek pokazuje A, C i D. |
| C · „Nie wiem, po co mi ten trening, walkę mam we krwi” | Oczyść poziom 1 wskazanej krypty. Ostatni kwalifikowany wróg zostawia gwarantowany **Łuk Strażnika Marcina**, podpisany na grzbiecie. Urzędnik ogląda go. „Oho, łuk Marcina. Nie było go w pobliżu? Może mu ukradli… Dobrze wiedzieć, wyślę patrol. A ty weź ten łuk i zanieś do trenera”. Dalej A z łukiem Marcina zamiast podstawowego, z 99 strzałami i kołczanem. |
| D · „Ta cała straż to strata czasu, wypisuję się” | Potwierdzenie „Na pewno? Siłą cię nie zatrzymamy”. „Zostaję” wraca do aktualnej listy. „Odchodzę” zwraca trzy konkretne sztuki podstawowego sprzętu i kończy szkolenie statusem rezygnacji. |

Kontrakt C. Przypnij zestaw wymaganych zabójstw do instancji danego zadania. Gwarantowany łuk można odzyskać ze skrzyni w instancji lub przy posterunku, jeżeli zabrakło miejsca albo porzucono instancję po oczyszczeniu. Jeden przedmiot na postać. Parametry najniższego bazowego poziomu łuku, indywidualna nazwa i specjalny atak **Salwa**. Propozycja pierwszego strojenia układu pięciu równoczesnych strzał względem kierunku celowania to −24°, −12°, 0°, +12°, +24°. W zwykłej walce zużyj pięć strzał. W treningu zwykły strzał jest jedynym zaliczanym typem i Salwa jest wyłączona, żeby każdy rekrut wymagał dwóch celnych akcji.

Wyposażenie pożyczone oznacz ID instancji przedmiotu i wyłącz sprzedaż, upuszczanie i handel do zakończenia. Zwrot uwzględnia przedmioty założone i w plecaku. Miecz średniej jakości i fiolki to nagroda B. Przy ukończeniu zwolnij blokadę startowych przedmiotów. Rezygnacja D jest terminalna jako stan samouczka. Wcześniejsza odmowa zachowuje możliwość startu. Propozycja pozwolenia na opuszczenie aktywnego szkolenia po dowolnym etapie to osobna decyzja, potrzebna przed publikacją jeśli gracz ma móc zrezygnować także podczas blokady łuku.

## Ścieżka łuku

1. Trener pokazuje ekwipunek. „Łuk trzymasz tak. Naciągasz i puszczasz. Proste, nie? Zdejmij miecz i tarczę, załóż łuk i kołczan i pokaż, co potrafisz”. Quest sprawdza aktualny sprzęt. Jeśli system automatycznie zdejmuje kolidujące przedmioty, zaakceptuj ten sam stan końcowy. HUD pokazuje liczbę dostępnych strzał, gdy łuk i kołczan są założone.
2. Pięć trafień w kukłę. Przed pierwszym strzałem pokaż, jak wybrać cel i nacisnąć atak dla bieżącego urządzenia. Pozycja, zasięg i linia widzenia mają osobne komunikaty. Pokaż znaczniki trafienia i licznik 0–5.
3. „Póki cel stoi w miejscu, dasz sobie radę. A jak z ruchomym?”. Trener z tarczą robi uniki w oznaczonym pasie kilkanaście metrów od gracza, wewnątrz zasięgu słabego łuku. Pięć potwierdzonych trafień w tarczę trenera. „Ta tarcza musi posłużyć jeszcze innym rekrutom. Postrzelaj do celu dla wprawy i wróć”. Zapisz bieżący poziom łuku w tej chwili. Wymagaj wzrostu o 1, a przy osiągniętym limicie użyj dodatkowych pięciu trafień zamiast niemożliwego awansu.
4. „Tadeusz, Julka, zawołajcie jeszcze Kamila i Rafała. {imię}, nie pozwól im się zbliżyć”. Czterech rekrutów startuje w zasięgu strzału i z wystarczającym dystansem na reakcję. Poruszają się z 50% prędkości referencyjnego chochlika. Ich kontakt oznacza dotknięcie strefy gracza przez rekruta, omijającego przeszkody. Dwa trafienia w tego samego rekruta wyłączają go z rundy. Przy kontakcie przerwij bez obrażeń poza próbą, przywróć pozycje po krótkim odliczaniu i wyświetl numer podejścia.
5. Pięć podejść w serii łącznie z pierwszym. Po piątym kontakcie „Odpocznij, wróć za jakiś czas i spróbujemy znowu”. Zapisz drugi **ściśle przyszły** slot :00 lub :30 w czasie świata opartym na wspólnym zegarze UTC, a godzinę pokaż w czasie lokalnym gracza. 09:20 → 10:00, 09:31 → 10:30, 09:30 dokładnie → 10:30. Powrót po czasie wymaga rozmowy i zeruje licznik serii. Jednoczesny kontakt i ostatnie trafienie w tej samej aktualizacji rozlicz kontaktem jako pierwszym. Komunikat blokady pokazuje konkretną godzinę i pozwala odejść robić inne rzeczy.
6. Wyłączenie czwórki przed kontaktem daje dokument. Urzędnik odbiera go i zapisuje ukończenie. Samouczek nie wymaga magii.

Trening korzysta z osobnej amunicji ćwiczebnej przy założonym kołczanie. HUD informuje o tym na placu, a 99 strzał pozostaje do późniejszej gry. Trening zapisuje pojedyncze etapy i wyniki, a po przerwaniu rundy pozwala wznowić ją od początku bez uzupełniania zasobów świata.

## Wpis do worka pomysłów · strzelanie z łuku · wysoki priorytet

Przejrzeć ścieżkę od wyboru celu przez lot pocisku po kolizję i komunikat trafienia. Ustalić, czy kukła ma collider identyfikowany jako cel bojowy, czy kliknięcie wybiera kukłę czy sąsiedni obiekt i czy strzał rozlicza tę samą encję, którą wskazywał HUD. Zdefiniować wybór kukły, tarczy ruchomego trenera, NPC i celu w zwykłej walce oraz reguły zmiany celu po śmierci lub utracie widoczności. Gracz ma widzieć wybrany cel, przyczynę braku strzału i faktyczne trafienie. Test z przeszkodą, kilkoma celami na linii strzału oraz przy dotyku. To warunek wydania części łuczniczej, także dla gracza bez łuku Marcina. Położenie komendy nie ma zależeć od katakumb ani sztywnego WASD / Spacja / Q / E.

## Zajawka magii

Pierwsze wejście do osiągalnej biblioteki może wywołać ofertę uczonego. „A może interesujesz się, hmmm… mniej konwencjonalnymi praktykami?”. Pierwszy zdobyty dowolny typ różdżki może odpalić alternatywny wstęp, z myślą bohatera i wskazaniem najbliższej dostępnej biblioteki. Oba wyzwalacze korzystają ze wspólnego statusu questa, żeby nie startować go dwukrotnie. Gdy biblioteka jest niedostępna, zachowaj wskazówkę i znajdź osiągalnego uczonego w punkcie zastępczym. Różdżkę można założyć i rzucać czary przed szkoleniem. Przy skupieniu < 2 obrażenia dodatnie zaokrąglaj do najbliższej liczby całkowitej po przemnożeniu przez 0,10, z minimum 1 przy rzeczywistym trafieniu i zachowaniem 0 przy odporności. Od skupienia 2 obowiązują zwykłe obrażenia. Źródło pierwszego awansu musi zapewnić osobno projektowany quest magii.

## Zapis, wdrożenie i odbiór

Przechowuj wersję oraz stan questa, wybrane miejsca, liczniki, ID bieżącego spotkania, termin blokady, poziom bazowy łuku i rejestr przyznanych nagród. Zmiana stanu i odbiór nagrody powinny być atomowe albo mieć trwały zapis do wznowienia. Ponowienie rozmowy czy wczytanie nie może dodać drugiej broni ani zgubić podpisanego dokumentu. Angielska lokalizacja korzysta z tych samych identyfikatorów i parametrów dialogu.

1. Przejdź cały A na nowej postaci w Lublinie z własnymi przypisaniami klawiszy i na dotyku. Nawigacja omija narożniki, kliknięcie z trenerem obok drzwi otwiera właściwy dialog, a HUD odsłania cele.
2. Uruchom start przy samotnej drodze, rozłączonych dróżkach i gęstej zabudowie. Sprawdź każdy punkt zastępczy i przywrócenie celów po restarcie.
3. Przejdź B → C → A, B → A, D → zostaję, D → odchodzę, odmowę przy naborze i późniejszy start. Sprawdź pełny ekwipunek i ponowną rozmowę po wydaniu nagrody.
4. Sprawdź dokładne progi HP, 9/10 kukły, dwa różne cele łuku, zmianę wyposażenia w trakcie, 4/5 podejść, blokadę po piątym i odnowienie po slocie. Wyloguj się podczas rundy i podczas blokady. Sprawdź wynik na wszystkich trybach trudności.
5. Sprawdź migrację postaci aktywnej i ukończonej oraz oba wejścia do magii w dowolnej kolejności. Porównaj czas do pierwszego ciosu z obecną ścieżką.

Kolejność prac. Najpierw rozmieszczenie, nawigacja i pewne interakcje. Następnie miecz i decyzje z posterunku. Następnie poprawki łuku i pełna ścieżka końcowa. Włącz v1 dla nowych postaci po przejściu pełnego przebiegu, żeby nie zostawiać ich na etapie, którego silnik nie obsługuje. HTML dołączony do projektu jest edytorem grafu i formatem wymiany projektu. Integracja wymaga mapowania zdarzeń, warunków i efektów na system gry.

## Praca z edytorem

Otwórz HTML w przeglądarce. Przykład naboru jest już wczytany. Wybierz węzeł z listy albo mapy. W panelu edycji przejście wskazuje następny węzeł i zawiera etykietę opcji dialogowej lub zdarzenia. Węzły biblioteki i różdżki mają własne wejścia. Symulację można uruchomić od dowolnego węzła. Wartości warunków wpisuje się ręcznie jako liczby, true/false lub tekst. Gdy osiągnięcie celu wymaga kilku alternatywnych warunków, zrób przejście dla każdego wariantu.

Eksport zapisuje `version`, `title`, `start`, opcjonalne w przebiegu dodatkowe `entries` i tablicę `nodes`. Węzeł zawiera stabilne `id`, typ, zdarzenie oraz `effects` i `links`. Przejście ma jeden cel. Wszystkie jego warunki łączą się przez AND. Silnik gry musi dostarczyć określone pola stanu i wykonać efekty zgodne z ID przedmiotów. Liczniki trafień, jednorazowe efekty, czasy i reguły dotyczące mapy opisano powyżej. Symulacja edytora sprawdza wybory i predykaty. Ręczne wprowadzanie stanu pozwala przetestować warunki bez rozgrywania walki.

Przykład integracji. Zdarzenie `hit:sword:dummy` w etapie `dummy` zwiększa `swordDummyHits` po walidacji encji i broni. Przejście do `duel` jest dostępne przy wartości co najmniej 10. W silniku start sparingu następuje po interakcji z trenerem, po osiągnięciu tej wartości. Projekt zapisuje się lokalnie w przeglądarce, a do przekazania programiście służy wyeksportowany JSON.
