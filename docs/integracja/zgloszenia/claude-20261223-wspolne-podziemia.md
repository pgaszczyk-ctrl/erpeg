# Wspólne podziemia drużyny (fale III–V) · Claude

| | |
|---|---|
| Gałąź | `claude/druzyna-podziemia` |
| SHA kodu | `19a7d3492a83fb05bfe891e745e0b31736bc52ae` (2 commity) |
| Baza i wspólny przodek | `684f5c0ee862b94244bb97edd811f11d84eadb20` (0 za bazą, 2 własne) |
| Rozmiar | 17 plików, +743 / −98, `git diff --check` czysty |
| **Stan** | **GOTOWE DO SCALENIA** (kod). SQL gotowy, **niewykonany**, czeka na zgodę właściciela |

## Dla gracza
- Po drugiej fali na ulicy cała drużyna schodzi tym samym wejściem do jednego podziemia (poziomy 3–5) i bije tych samych wrogów. Kto przyjdzie później, trafia na poziom, na którym są pozostali.
- EXP i łup za wrogów, których się zraniło, oraz premia za każdą falę pod ziemią. Przez skałę nie da się trafić.
- Wyjście z drużyny pod ziemią wyprowadza na górę. Po porażce można wrócić do tego samego wejścia.
- Naprawia znaną lukę z 1.154: w drużynie po fali II wejście zostawało, ale nikt nie mógł zejść.

## Technicznie
- Pozycja gracza: `level` −3/−4/−5 i `cave` (klucz grupy). Plan podłogi: `src/party/jama.ts`. Stan: `src/party/surface.ts` (`jama`, `odszukaj`, `zamkniete`), `src/party/world.ts`, `lochSesja.druzyna`, `GameScene.uruchomWspolna/uruchomJame`.
- `Posilki.przejmij` usunięte celowo. **Nie przywracać** przy scalaniu z sektorami.
- Zapis postaci bez zmian: wspólne zabójstwa idą, jak dotąd, do dziennika `extra`.

## Zależności i kolejność
- Kod nie zależy od innych gałęzi. Pliki wspólne: `GameScene.ts` (leczenie, zadania, sektory, kamień), `surface.ts` i `world.ts` (leczenie), `posilki.ts` (sektory).
- Leczenie w tych podziemiach wymaga osobnej poprawki, patrz `claude-20261223-leczenie-podziemia.md`.

## SQL
- `docs/sql/party_podziemia_155.sql`, w jednej transakcji. **Nie wykonano** na wspólnej bazie (sprawdzone odczytem 23.12.2026: brak kolumny `combat_site.cave` i funkcji `good_cave`).
- **Najpierw SQL, potem gra.** Nowa gra bez tego SQL nie zejdzie z drużyną pod ziemię. Gra 1.154 z tym SQL działa dalej, tylko nie schodzi pod ziemię z drużyną.
- Dodaje kolumnę `cave`, pięć prywatnych funkcji i podmienia dokładne fragmenty `party_d02`, `party_combat_d04`, `combat_tick`, `boss_life`, `form_spawn`. Inna wersja którejkolwiek = błąd i brak zmian. Drugie wykonanie też kończy się błędem bez zmian.
- Kolejność względem `healing.sql` dowolna. Sprawdzone obie na **definicjach funkcji pobranych z żywego serwera** (sam odczyt katalogu, 23.12.2026), w lokalnej bazie PGlite.
- Wycofanie: przed wykonaniem zapisać `pg_get_functiondef` pięciu podmienianych funkcji i w razie potrzeby je odtworzyć. Kolumna i funkcje pomocnicze mogą zostać.

## Testy z 23.12.2026 (Node 22.24, PGlite, Chromium bez karty graficznej, dane fikcyjne)
| Polecenie | Wynik |
|---|---|
| `tsc --noEmit` na gałęzi | OK |
| `party-podziemia-sql.mjs` | PASS |
| `kanaly.mjs` | PASS |
| `fale-serwer.mjs` + kopia funkcji `exp1129.sprawdz_walke` w PGlite | 60 spotkań, 670/670 zapisów przyjętych |
| `PARTY_TEST=1 PARTY_PODZIEMIA=1 party-browser.mjs` na wersji połączonej (6 pakietów ChatGPT + 3 Claude’a) | PASS, poziomy 3–5, komputer i emulowany telefon |
| to samo z `ODEJSCIE=1`: odejście z drużyny pod ziemią, porażka, powrót | PASS |
| to samo z `GATUNEK=bandyta` (podziemie w domu) | PASS |

W kopii walidatora funkcja `earned147` (podział EXP wg pokwitowań) była atrapą zwracającą pełną kwotę.

## Niesprawdzone i ograniczenia
- Prawdziwe telefony, więcej niż dwóch graczy w przeglądarce, słabe łącze.
- Rozmowa głosowa i spotkania na mapie nie działają pod ziemią, tak jak w zwykłych lochach.
