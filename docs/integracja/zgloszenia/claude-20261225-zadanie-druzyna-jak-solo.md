# Zadanie dla GPT: walka drużynowa liczy to samo co solo

- **Zlecił:** właściciel, 25 XII 2026: „Walki drużynowe jak najbardziej mają uwzględniać te same statystyki”, potem „przygotuj wyrównanie, ale zrobi to już gpt”.
- **Przygotował:** Claude (opis i sprawdzenie; **kodu do tego zadania nie ma**). Żywą bazę tylko czytano.
- **Status:** DO ZROBIENIA. SQL na wspólnej bazie: przygotuj i pokaż właścicielowi, uruchom dopiero za jego zgodą.
- **Najpierw scal:** `claude-20261224-zywioly-broni.md` (dodatki żywiołów, `docs/sql/party_zywioly.sql`). To zadanie jest następnym krokiem.

## Cel dla gracza

Ta sama postać z tą samą bronią zadaje w drużynie tyle samo co solo. Karta broni mówi prawdę w obu przypadkach.

## Co się dziś różni

| # | Co | Solo | Drużyna |
| --- | --- | --- | --- |
| 1 | Zepsuta broń | baza 1–2, bez dodatków żywiołów i bez miażdżącego ciosu | pełna siła |
| 2 | Esencja na broni | cały cios zmienia żywioł na 10 minut | tylko mróz, tylko na `glut`/`wielki_glut`, od III fali |
| 3 | Esencja dębu | 40% szans na ogłuszenie 1,5 s | nigdy nie ogłusza |
| 4 | Obrażenia i wytrzymałość ustawione w panelu admina | działają od razu | serwer ich nie czyta |

Punkt 4 dziś nikomu nie szkodzi: `game_settings` jest puste, a wszystkie 66 broni ma w `combat_weapon` te same liczby co w grze (sprawdzone 25 XII).
Pierwsza zmiana w panelu rozjedzie jednak solo i drużynę.

## Skąd to się bierze

`party_combat_d04` czyta postać z `players.save` i podaje ją do `combat_roll`. Podaje tylko `equip`, `skills`, `exp`, a `nasycenia` wyłącznie dla chochlików od III fali.
O zużyciu (`zuzycie`) żadna funkcja drużyny nie wie.

## Co zrobić

Jedna nowa migracja (np. `docs/sql/party_jak_solo.sql`), uruchamiana po `party_zywioly.sql`, w tym samym stylu: jedna transakcja, podmiana dokładnie jednego
znanego fragmentu żywej funkcji, przerwanie przy każdej niezgodności.

1. **Zapis postaci.** W `party_combat_d04` podawaj zawsze `nasycenia` i `zuzycie`. Zostaw obsługę `undefined_column`.
2. **Zepsuta broń** (`combat_roll`, osobno dla każdej ręki).
   - Nowa kolumna `combat_weapon.durability` (null = nie zużywa się) z `Przedmiot.wytrzymalosc`, także dla wersji jakości i `~wampir`.
   - Zepsuta, gdy `zuzycie->>id >= durability`. Tekst z zapisu sprawdź wyrażeniem jak przy `skills`.
   - Wtedy baza 1–2. Zostają: umiejętność i mnożniki tej broni, tempo, zasięg i jej żywioł. Odpada `extra`.
   - **Nie używaj wiersza `kijek`**: ma 4–6, a solo (`bazaBroni(undefined)`) daje 1–2.
   - `combat_special`: bez miażdżącego ciosu. Krytyk łuku zostaje, bo solo też go nie odbiera.
   - Poziomu trudności nie trzeba znać: gdy broń się nie zużywa, gra nie zwiększa licznika.
3. **Esencje na broni.** Rozszerz blok `-- Chochlik frost` na każdego wroga i każdą falę: `mroz`, `ogien`, `piorun`, `swiatlo` → `element_id`.
   - Zostaw zabezpieczenia: broń z ręki, nie zastępczy kijek; `until` 13 cyfr; 1–600000 ms do końca.
   - `dab` nie zmienia żywiołu. `eliksir_ochronny` i `wosk_pancerza` dotyczą obrony, tu ich nie licz.
   - Esencja zmienia tylko część własną, `extra` zostaje (tak liczy solo: `zywiolBroni` + `dodatkiCiosu`).
4. **Ustawienia z panelu.** Czytaj `public.game_settings` tak jak `ustawBronie` w `src/content/bron.ts`:
   - `bron_<id>_zakres` = min × 10001 + max (min ≥ 1, max od min do 10000), inaczej liczby z tabeli. Dla `[min, min]` górna granica to min + 1 (`bazaBroni`).
   - `bron_<id>_trwalosc` = liczba 1–1000000, inaczej baza × `wytrzymalosc_mnoznik` (0,1–20, szklany miecz zawsze × 1), zaokrąglone, co najmniej 1.
5. **Dąb w kliencie.** `Slime.hit` w drużynie oddaje cios przez `partyHit` i zwraca `false`, zanim zmieni życie, więc `GameScene.essenceHit` się nie wywołuje.
   Wywołaj go po potwierdzeniu trafienia, tak jak `efekt-zywiolu`. Najpierw sprawdź, czy ogłuszenie zobaczą też inni gracze; jeśli nie, zapisz to jako ograniczenie.

## Pułapka: serwer widzi ostatni zapis, nie bieżącą chwilę

Cichy zapis idzie co 3 minuty i nigdy w walce ani pod ziemią (`cichyZapis`). Bez dodatkowej zmiany esencja nałożona tuż przed walką nie zadziała,
broń zepsuta w walce będzie dalej biła mocno, a naprawiona będzie bić słabo aż do następnego zapisu.

Propozycja:
- po nałożeniu esencji i po naprawie broni zapisz od razu (`saveNow`), także pod ziemią;
- zepsucie w środku walki: klient dopisuje do `hit` pole `broken: true`. Jest bezpieczne, bo może tylko osłabić własny cios. **Najpierw serwer, potem klient**:
  funkcja odrzuca nieznane pola, więc odwrotna kolejność zatrzyma ciosy w całej drużynie. Brak pola = jak dotąd.
- `until` liczy zegar telefonu. Zegar spieszący się choćby o sekundę daje ponad 600000 ms zaraz po nałożeniu; dodaj zapas (np. 2 minuty).

Nie przyjmuj od klienta żywiołu ani siły ciosu.

## Kiedy uruchomić

Kolumna i ustawienia z panelu nic nie zmieniają w obecnej grze. Punkty 1–3 też wyrównują do tego, co obecna gra liczy solo, więc mogą wejść przed klientem.
Inaczej niż `party_zywioly.sql`, które ma iść razem z wydaniem. Jeśli wszystko ma pójść w jednym wydaniu: `party_zywioly.sql`, ta migracja, potem gra.

## Sprawdzenie

Rozszerz `scripts/tests/party-zywioly.mjs` (PGlite, `PGLITE_MODULE`; najpierw `dodatki-zywiolow.mjs`) albo zrób obok nowy test:

- [ ] `durability` w SQL = `wytrzymalosc` w `PRZEDMIOTY` dla wszystkich 66 broni; test pada, gdy ktoś zmieni jedno bez drugiego.
- [ ] `rycerski`: przed progiem 18–20 × mnożnik, na progu 1–2 × ten sam mnożnik. To samo dla łuku i broni w drugiej ręce.
- [ ] Zepsuta broń z `extra` nie dodaje żywiołów, a zepsuty młot nigdy nie daje `crush`.
- [ ] Każda z czterech esencji na wrogu słabym i odpornym = wynik z `ODPORNOSCI`; po terminie, na innej broni i na zastępczym kijku = zwykły cios.
- [ ] Mróz na chochlikach od III fali daje dokładnie to co przed zmianą.
- [ ] `bron_rycerski_zakres` i `bron_rycerski_trwalosc` działają, a błędne wartości są pomijane.
- [ ] Uszkodzony zapis (`zuzycie` jako tekst, liczba ujemna, brak pola) nie zatrzymuje walki.
- [ ] Drugie uruchomienie migracji przerywa się bez zmian.
- [ ] Bez zmian przechodzą: `party-krytyki`, `party-podziemia-sql`, `krytyk-serwer`, testy leczenia.
- [ ] W przeglądarce (`PARTY_TEST=1 party-browser.mjs`): esencja nałożona tuż przed walką działa od pierwszego ciosu.

## Do decyzji właściciela, nie zmieniaj sam

Komunikat mówi, że zepsuta broń „bije jak kijek”, ale solo daje jej 1–2, a zwykły kijek ma 4–6. Zepsuta broń jest więc wyraźnie słabsza od kijka.
Na razie wyrównaj drużynę do obecnego solo.
