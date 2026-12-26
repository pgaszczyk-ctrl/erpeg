# Walka drużynowa liczy cios tak samo jak solo; zepsuta broń bije jak kijek

- **Zlecił:** właściciel, 25 XII 2026: „Walki drużynowe jak najbardziej mają uwzględniać te same statystyki”; „Niech bije jak kijek, 4–6, dopisz to i możesz zrobić lokalnie ale bez scalania. To scalenie i deploy czeka na gpt”.
- **Autor:** Claude. **Gałąź:** `claude/great-archimedes-kais5l`, ta sama co `claude-20261224-zywioly-broni.md`; scal razem.
- **Status:** GOTOWE DO SCALENIA, ale tylko razem z całą gałęzią. Całość (cztery części, jedno wydanie) i kolejność skryptów: `claude-20261225-zadanie-druzyna-wrogowie.md`. Nic nie wdrożono, na wspólnej bazie nic nie uruchomiono (tylko odczyt).

## Dla gracza

1. Zepsuta broń bije jak kijek: 4–6 zamiast dotychczasowych 1–2. Komunikat w grze jest teraz prawdziwy. Trening i poziom dalej ją wzmacniają, dodane żywioły nie działają do naprawy.
2. Ta sama postać z tą samą bronią zadaje w drużynie tyle samo co solo.

## Co się różniło w drużynie

| Co | Było w drużynie |
| --- | --- |
| Zepsuta broń | biła pełną siłą, młot dalej miażdżył |
| Esencje mrozu, ognia, burzy i światła | tylko mróz na chochliki od III fali |
| Esencja dębu | nigdy nie ogłuszała |
| Kołczan, kula, księga | działały tylko z dwiema różdżkami leczącymi |
| Płaszcz iskier i metal przy czarach | działały tylko przy broni leczącej |
| Premia za poziom powyżej 20 | brak |
| Młot i kij na szkielecie | bez przewagi broni tępej |
| Druga broń przy pistolecie, różdżce, kilofie i siekierze | inny udział albo broń, która solo nie walczy |
| Obrażenia i wytrzymałość z panelu admina | nie docierały (dziś `game_settings` jest puste) |

## Technicznie

- `docs/sql/party_jak_solo.sql`: `combat_roll` napisane od nowa, małe funkcje `weapon_now`, `weapon_broken`, `weapon_essence`, `element_left`, nowe kolumny w `combat_weapon` i `combat_gear`,
  dwie podmiany w `party_combat_d04` i jedna w `combat_special`.
- `src/inventory.ts`: zepsuta broń bierze bazę z `kijek`; `sprzetDoWalki()` = to, z czego serwer liczy cios.
- `GameScene.zapiszSprzetDruzyny`: serwer liczy z ostatniego zapisu, a cichy zapis nie działa w walce ani pod ziemią. W drużynie każda zmiana broni, stroju lub esencji, naprawa i zepsucie zapisują się od razu.
- `ack.stun` w odpowiedzi serwera: wróg gubi zamach i ma gwiazdki u tego, kto trafił. Starsza gra pomija to pole, a wróg i tak nie uderza.

## Kolejność wydania

1. Kopia trzech żywych funkcji (`pg_get_functiondef`): `combat_roll`, `combat_special`, `party_combat_d04`.
2. `party_zywioly.sql`, potem `party_jak_solo.sql`, potem `party_ataki.sql` (`claude-20261225-zadanie-druzyna-ataki.md`), na końcu `party_wrogowie.sql` (`claude-20261225-zadanie-druzyna-wrogowie.md`).
3. Od razu publikacja gry. Między krokiem 2 a 3 obecna gra różni się od drużyny tylko dla czterech magicznych broni i broni zepsutej.

Drugi skrypt porównuje te trzy funkcje co do znaku z oczekiwanymi i przy każdej różnicy przerywa bez zmian. 25 XII żywe wersje były identyczne z lokalną kopią, na której go sprawdzono.
Jeśli ktoś je do tego czasu zmieni, trzeba przenieść jego zmianę do skryptu, a nie wyłączać kontrolę.

**Przy późniejszych zmianach:** nowa broń, wytrzymałość, kula lub kołczan = wiersz w grze i w bazie. Test pada, gdy się rozjadą.

## Testy

- `scripts/tests/party-jak-solo.mjs` (PGlite, `NODE_PATH`; najpierw `dodatki-zywiolow.mjs`): 34 080 porównań prawdziwego kodu gry z funkcją serwera, najniższy i najwyższy rzut.
  Wszystkie 66 broni × druga ręka, strój, esencje, zużycie, poziomy 1–40, ustawienia z panelu. **0 różnic**; bez migracji (`PRZED=1`) 7795 na 32 136.
  Do tego uszkodzone zapisy, ogłuszenie dębem (ok. 40%), miażdżenie, uprawnienia i odmowa drugiego uruchomienia.
- `PARTY_JAK_SOLO=1 PARTY_TEST=1 node scripts/tests/party-browser.mjs` (dwie przeglądarki, pełna mapa Lublina): zepsucie i esencja w środku walki są na serwerze po ok. 0,1 s,
  obrażenia mieszczą się w zakresie z karty, dąb ogłusza, bez zmian w broni nie ma dodatkowych zapisów.
- Nowa gra z dotychczasowym serwerem: `PARTY_COMBAT=1` i `PARTY_PODZIEMIA=1` w tym samym teście, bez błędów. `browser-dodatki`: komputer i telefon.
- Bez zmian przechodzą: `party-zywioly`, `party-krytyki`, `party-podziemia-sql`, `krytyk-serwer`, `krytyk`, `druga-bron`, `afiksy`, `shop-sales`, `pancerz`,
  a z tą migracją także `near/healing-check`, `healing-group`, `healing-153`.

## Czego to nie wyrównuje

- Ataki specjalne, spowolnienie i ogłuszenia: osobna migracja z tego samego wydania, `claude-20261225-zadanie-druzyna-ataki.md`.
- Poza grupami solo liczy obie bronie żywiołem głównej ręki; serwer zawsze osobno, tak jak solo w grupach.
- Zasięgu ciosu nie porównywano.

Nie sprawdzono: prawdziwego telefonu i żywej bazy.
