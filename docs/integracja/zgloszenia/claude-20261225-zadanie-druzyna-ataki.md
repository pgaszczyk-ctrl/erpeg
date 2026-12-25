# Drużyna: serwer zna ataki specjalne, mróz, piorun, ogień i ogłuszenia

- **Zlecił:** właściciel, 25 XII 2026: „No to serwer też musi poznać tę ataki. Przygotuj zmiany lokalnie na gałęzi w taki sposób, żeby potem GPT scalił i wdrożył”.
- **Autor:** Claude. **Gałąź:** `claude/great-archimedes-kais5l`, ta sama co `claude-20261224-zywioly-broni.md` i `claude-20261225-zadanie-druzyna-jak-solo.md`. Scal razem, to jedno wydanie.
- **Status:** GOTOWE DO SCALENIA. Nic nie wdrożono, na wspólnej bazie nic nie uruchomiono (tylko odczyt: wersje funkcji są takie same jak w lokalnej kopii).

## Dla gracza

W drużynie atak specjalny, spowolnienie i ogłuszenie działają tak jak solo.

| Co | Było w drużynie | Jest |
| --- | --- | --- |
| Atak specjalny | jeden wróg ×2,2, pozostali ×0,38, niezależnie od ataku; zasięg zwykłego ciosu | własna siła, zasięg, żywioł i liczba celów każdego z 15 ataków |
| Ogłuszenie, oślepienie, zamrożenie atakiem | tylko obrazek u atakującego, wróg bił dalej | wróg stoi, traci zaczęty zamach, widzi to cała drużyna |
| Odrzut mocnym atakiem | brak | jak solo, w podziemiu nie przez ścianę |
| Mróz | tylko obrazek | wróg chodzi wolniej, mocny cios trzyma go w lodzie |
| Piorun | tylko obrazek | wróg wolniej chodzi i atakuje, mocny cios ogłusza |
| Ogień | palił od całej rany, bez oporu; nie przeskakiwał | jak solo, przeskakuje na sąsiada |
| Łańcuch piorunów Gromowładnego | serwer go odrzucał | działa |
| Zachwianie młotem | brak | jak solo |
| Zmęczony łucznik, cios łukiem z bliska | pełna siła | słabiej, jak solo |
| Duży wróg | trzeba było podejść bliżej niż solo | liczy się rozmiar ciała |

## Technicznie

- `docs/sql/party_ataki.sql`: tabela `combat_skill` (siła, zasięg, cele, żywioł, ogłuszenie), nowe kolumny w `combat_foe`, `combat_hit`, `combat_clock`, `combat_weapon`, `combat_kind`.
  Liczenie ciosu wychodzi z `party_combat_d04` do `combat_strike` i `combat_blow`; `combat_roll` jest teraz jego skrótem. `combat_tick` uwzględnia ogłuszenie, lód i zwolnienie. Podział EXP po śmierci wroga bez zmian.
- Serwer sam ustala atak z zapisanego sprzętu (`hero_special`), pilnuje odnowienia (5,33 s minus 0,5 s na sieć), liczby trafień i zasięgu. Gra podaje tylko, kogo trafiła, tak jak dotąd.
- Polecenie `hit` dostaje `effect: 'special'` z `skill`, `cast` (jedno użycie) i `part`, a zwykły strzał opcjonalne `power`. Wróg w odpowiedzi ma `fx` z czasami końca efektów. Nowy błąd `gear` = zapis nowej broni jest w drodze, gra ponawia przez 1,5 s.
- `src/party/surface.ts`: do 6 trafień jednej grupy w jednej paczce (atak obszarowy nie dochodzi po kawałku). `Slime.skutkiSerwera`: w drużynie mróz i piorun ustala serwer, gra zapala tylko ogień.
- `GameScene.nowySpecjal`: oznacza wszystkie trafienia jednego użycia. Poza drużyną nic się nie zmienia.
- Liczby w bazie pochodzą z plików gry: `WPISZ=1 node scripts/tests/party-ataki-dane.mjs` wpisuje je do migracji, a test pada, gdy się różnią.

## Kolejność wydania

1. Kopia żywych funkcji (`pg_get_functiondef`): `combat_roll`, `combat_special`, `combat_tick`, `party_combat_d04`.
2. `party_zywioly.sql`, `party_jak_solo.sql`, `party_ataki.sql`, w tej kolejności.
3. Od razu publikacja gry.

- Skrypt porównuje funkcje co do znaku i przy każdej różnicy przerywa bez zmian. Jeśli ktoś je zmienił, przenieś jego zmianę do skryptu, nie wyłączaj kontroli.
- Starsza gra na nowym serwerze działa: jej ataki specjalne liczą się jak dotąd.
- Nowa gra na serwerze bez tej migracji też działa: po pierwszej odmowie wraca do starych poleceń.

**Przy późniejszych zmianach:** nowa broń, wróg albo zmiana `WALKA_SPECJALNE` = nowa migracja z wierszami z `party-ataki-dane.mjs`. Nowy rodzaj ataku = także `hero_special` i `nowySpecjal` w miejscu trafienia.

## Testy

- `scripts/tests/party-ataki.mjs` (PGlite, `NODE_PATH`): 11 545 zestawów sprzętu daje ten sam atak co w grze; 126 648 porównań obrażeń i siły żywiołów, **0 różnic**.
  Do tego całe walki: limity, odnowienie, powtórzone polecenie, odrzut, każde ogłuszenie, boss, mróz, piorun, podpalenie i przeskok, łańcuch, krwawienie, zasięg, starsza gra, śmierć z nagrodą, śmieciowe polecenia, uprawnienia.
- `PARTY_ATAKI=1 PARTY_TEST=1 node scripts/tests/party-browser.mjs` (dwie przeglądarki): 14 z 15 ataków przyciskiem specjalnym (Blask Excaliboo tylko w teście bazy), ogłuszenie i lód widać u obu graczy, zmiana broni tuż przed atakiem. Z `PRZED=1` nowa gra na serwerze bez migracji.
- `PARTY_ATAKI=1 PARTY_PODZIEMIA=1`: całe wspólne podziemie na nowym serwerze. Bez zmian przechodzą `PARTY_JAK_SOLO=1`, `PARTY_COMBAT=1`, `PARTY_PODZIEMIA=1`, `party-jak-solo`, `party-zywioly`, `party-krytyki`, `party-podziemia-sql`, `krytyk-serwer`, `krytyk`, `druga-bron`, `afiksy`, `pancerz`, `shop-sales`, `dodatki-zywiolow`,
  a z tymi migracjami także `near/healing-check`, `healing-group`, `healing-153`.

## Co zostaje inaczej

- Na ulicy serwer nie zna budynków, więc odrzucony wróg może na chwilę stanąć w ścianie; zaraz wraca do gracza. Tak samo chodził już wcześniej.
- Płomieni na wrogu podpalonym przez kolegę nie widać, obrażenia się liczą.
- Zachowania wrogów (pancerz, kopiec, odsłonięcie po szarży) w drużynie nie ma, bo wrogami rusza serwer. Ta zmiana ich nie dodaje.
- Poza grupami solo liczy obie bronie żywiołem głównej ręki; serwer zawsze osobno.

Nie sprawdzono: prawdziwego telefonu i żywej bazy.
