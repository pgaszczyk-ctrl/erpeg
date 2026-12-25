# Drużyna: wrogowie walczą jak solo, ściany na ulicy, płomienie kolegi

- **Zlecił:** właściciel, 25 XII 2026: „W grach multiplayer takie rzeczy to norma, chciałbym mieć to też u siebie”, potem „Kontynuuj pracę, bez wdrażania. GPT poczeka na całość”.
- **Autor:** Claude. **Gałąź:** `claude/great-archimedes-kais5l`.
- **Status:** GOTOWE DO SCALENIA. To ostatnia część całości. Nic nie wdrożono, na wspólnej bazie był tylko odczyt.
- **Scal razem** z `claude-20261224-zywioly-broni.md`, `claude-20261225-zadanie-druzyna-jak-solo.md` i `claude-20261225-zadanie-druzyna-ataki.md`. To jedno wydanie.

## Dla gracza

| Co | Było w drużynie | Jest |
| --- | --- | --- |
| Styl walki wroga | każdy podchodzi i bije tak samo | szarża, doskok, kopanie, zasadzka, szeroki zamach, strzał, jak solo |
| Unik | po zapowiedzi cios trafiał i tak | kto zejdzie z linii, nie dostaje |
| Pancerz, szał, sieci, kałuże, chmury, klątwy, odrzut | brak | jak solo |
| Pomocnicy bossa, podział Króla Szczurów | brak | są, wspólni dla całej drużyny |
| Kopiec i skrzyniak udający przedmiot | brak | czeka, pierwszy cios ×2 |
| Budynki na ulicy | wróg przechodził przez ścianę | obchodzi dom, nie bije przez ścianę |
| Ogień podłożony przez kolegę | niewidoczny | widać płomienie |

**Walki drużynowe będą trudniejsze niż dziś**, bo wrogowie używają wszystkiego, co mają solo.

## Jak to działa

- Serwer wybiera atak, chwilę i kierunek (`act` w odpowiedzi). Gra każdego gracza pokazuje go kodem gry solo (`StworAI` w trybie zdalnym) i sama sprawdza, czy trafił jej bohatera. Zapowiedź jest o 200 ms dłuższa niż solo, na opóźnienie sieci.
- `docs/sql/party_wrogowie.sql`: tabela `combat_mind` (94 wiersze: rodzaj wroga i rola), nowe kolumny w `combat_foe` i `combat_site`, nowe `combat_tick`, zmiany w `combat_strike`, `foe_effects`, `form_spawn`, `party_combat_d04` i trzech funkcjach `cave_*`, klucz `aid_strike` z numerem gracza.
- `src/party/profil.ts`: plan walki dla serwera z tych samych danych co gra solo. `src/party/ulica.ts`: plan ulicy, 80 × 80 kratek po 2 m, wysyłany raz, przy pierwszej fali.
- `src/party/surface.ts` (`prowadz`), `GameScene.uruchomWspolna` (`umysl`), `src/objects/StworAI.ts` (`serwer`, `zdalnie`), `src/walka/magiaZywiolow.ts` (`obcyPlomien`).
- Poza drużyną zachowanie wrogów się nie zmienia.

## Kolejność wydania

1. Kopia żywych funkcji (`pg_get_functiondef`): `combat_roll`, `combat_special`, `combat_tick`, `foe_effects` (jeśli jest), `form_spawn`, `cave_free`, `cave_line`, `cave_step`, `party_combat_d04`.
2. `party_zywioly.sql`, `party_jak_solo.sql`, `party_ataki.sql`, `party_wrogowie.sql`, w tej kolejności.
3. Od razu publikacja gry.

- Skrypt porównuje osiem funkcji co do znaku i przy każdej różnicy przerywa bez zmian. 25 XII o 13:20 UTC żywe `cave_free`, `cave_line`, `cave_step` i `form_spawn` były zgodne; pozostałe zmieniają wcześniejsze skrypty z tej listy.
- Starsza gra na nowym serwerze działa: dostaje zwykły cios jak dotąd. Nowa gra na serwerze bez ostatniej albo dwóch ostatnich migracji też działa, po staremu.
- **Wycofanie:** przywróć grę, potem kopie funkcji z punktu 1. Nowe tabele i kolumny mogą zostać. Klucz `aid_strike` może zostać tylko razem z nowym `party_combat_d04`; przy powrocie do starej funkcji wróć do `primary key(life,seq)`.

**Przy późniejszych zmianach:** nowy wróg albo zmiana jego profilu w `lowiska.ts`, `bestiariusz.ts` lub ról fal = nowa migracja z wierszami z `WPISZ=1 node scripts/tests/party-wrogowie-dane.mjs`. Test pada, gdy się różnią.

## Testy

- `scripts/tests/party-wrogowie.mjs` (PGlite): 69 rodzajów wrogów walczy; tempo, zapowiedź, unik, chybiona szarża, ściany, kopanie, flanka, sieć, brama palisady, limity atakujących, kopiec, pancerz, podpalenie, podział, wezwania, szał, przerwany zamach, śmieciowe polecenia, uprawnienia.
- `PARTY_WROGOWIE=1 PARTY_TEST=1 node scripts/tests/party-browser.mjs` (dwie przeglądarki): ta sama szarża u obu graczy, unik, kopacz, sieć, żołędzie, płomienie kolegi, szczur odpadający od króla, prawdziwy dom w Lublinie. `CZESC=szarza|kopacz|kilka|krol|dom` puszcza jedną część, `PRZED=2` = serwer bez tej migracji.
- `NOWY=1` puszcza pozostałe próby `party-browser.mjs` na serwerze ze wszystkimi czterema migracjami.
- Próby w przeglądarce puszczaj pojedynczo: na przeciążonym komputerze padają testy czasu.
- Przeszły na końcowej wersji: obie próby wyżej, `PARTY_ATAKI=1`, oraz z `NOWY=1`: `PARTY_COMBAT=1`, `PARTY_JAK_SOLO=1`, `PARTY_PODZIEMIA=1` (pięć poziomów) i zwykła. Z `PRZED=2` (`PARTY_WROGOWIE=1`) i `PRZED=1` (`PARTY_ATAKI=1`) nowa gra na starszym serwerze.
- Przeszły też: `party-ataki`, `party-jak-solo`, `party-zywioly`, `party-krytyki`, `party-podziemia-sql`, `party-spacing`, `fale-serwer`, `krytyk-serwer`, `krytyk`, `druga-bron`, `afiksy`, `pancerz`, `shop-sales`, `dodatki-zywiolow`, a z kompletem migracji `near/healing-check`, `healing-group`, `healing-153`.

## Co zostaje inaczej niż solo

- Łup z ziemi kradną tylko wrogowie solo.
- Kałuża wysuszona bronią znika tylko u tego, kto ją wysuszył.
- Wróg bez drogi do bohatera (objazd dłuższy niż ok. 48 m) czeka przy ścianie.
- Plan ulicy sięga 80 m od środka walki; dalej budynków serwer nie zna.
- Poza grupami solo liczy obie bronie żywiołem głównej ręki; serwer zawsze osobno.

Nie sprawdzono: dwóch prawdziwych graczy, prawdziwego telefonu, prawdziwego opóźnienia sieci i żywej bazy. Przed wydaniem na produkcję warto zagrać we dwoje na teście.
Krok walki 8 wrogów przy domu trwa w lokalnej bazie 11,6 ms zamiast 6,3 ms (bez planu ulicy tyle co dotąd), więc po wydaniu warto zerknąć na obciążenie bazy.
