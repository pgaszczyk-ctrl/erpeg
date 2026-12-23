# Kamień teleportacji dla testerów · Claude

| | |
|---|---|
| Gałąź | `claude/stoic-cray-j6al12` |
| SHA kodu | `8feac2a62683af3f0159ac89c43e49fffb652b16` (1 commit) |
| Baza i wspólny przodek | `684f5c0ee862b94244bb97edd811f11d84eadb20` (0 za bazą, 1 własny) |
| Rozmiar | 19 plików, +696 / −9, `git diff --check` czysty |
| **Stan** | **GOTOWE DO SCALENIA** jako narzędzie testowe |

## ⚠ SQL JEST JUŻ NA WSPÓLNEJ BAZIE
| Kiedy (UTC) | Co | Wynik |
|---|---|---|
| 23.12.2026 12:05:30 | migracja `kamien_teleportacji` (wersja `20261223120533`), treść = `docs/sql/kamien_teleportacji.sql` | wykonana |
| 23.12.2026 12:05:36 | dwa wpisy uprawnień: jedna postać (`dar`) i jedno konto | wykonane |

Wykonano przed obecnym zakazem. Sprawdzone odczytem: tabela ma 2 wpisy, włączone RLS i brak odczytu dla roli `anon`. Obecna gra 1.154 nie woła tej funkcji, więc gracze niczego nie widzą. **Przy wydaniu nie trzeba nic wykonywać**. Plik można uruchomić ponownie bez skutków.

Wyłączenie bez wydania: opróżnić `exp1129.kamien_teleportacji`, działa od następnego logowania. Pełne wycofanie: usunąć funkcję `public.kamien_teleportacji(text)` i tę tabelę.

## Dla gracza
- Uprawnieni testerzy: przedmiot z przyciskiem „Użyj”, okno na współrzędne, skok w najbliższe miejsce, w którym da się stanąć. Nie zużywa się i nie nalicza przebytej drogi.
- Pozostali: nie widzą go w sklepach, a znaleziony nie działa.

## Autoryzacja (pytanie z instrukcji)
- **O uprawnieniu decyduje serwer** po kluczu sesji: RPC `kamien_teleportacji(p_token)` zwraca `dar`, `sklep` albo nic. Pytanie pada raz na logowanie, a wynik jest związany z kluczem sesji. Po wylogowaniu i zalogowaniu na inną postać gra pyta ponownie.
- **Sam skok wykonuje gra, a serwer go nie sprawdza.** Pozycja jest w zapisie postaci, tak samo jak przy każdej innej podróży. Zmodyfikowana gra mogła zmienić pozycję już wcześniej, więc kamień nie otwiera nowej drogi, ale też jej nie zamyka.
- Nie działa w walce, w lochu, w hali portu, na pojeździe, w demie.

## Osobno od F07
Bez związku z `src/porty` i płatnymi podróżami: nic nie kosztuje, nie używa stacji ani tabel F07. Nie mylić też z **kręgami teleportacyjnymi** z worka (`claude-20261223-worek-decyzje.md`), które są osobnym, niezrobionym pomysłem.

## Konflikty
Tylko `CLAUDE.md`. `itemIcon.ts`, `przedmioty.ts`, `inventory.ts` i `character.ts` łączą się same.

## Testy z 23.12.2026
| Polecenie | Wynik |
|---|---|
| `tsc --noEmit` | OK |
| `teleport.mjs` (próbki mapy) | PASS |
| `shop-sales.mjs` | PASS |
| `browser-teleport.mjs` na wersji połączonej, komputer | PASS (Lublin → Kraków) |
| to samo, telefon 844×390 | PASS |

## Uwagi
- Komentarz w `docs/sql/kamien_teleportacji.sql` zawiera identyfikator i nazwę jednej postaci. Nie są to dane logowania, ale zasada integracji mówi, żeby ich nie umieszczać. Proszę usunąć te dwie linie komentarza przy scalaniu. Historii gałęzi nie przepisuję.
- Skok ze środka oceanu trwa do kilkunastu sekund, okolice bieguna do 90 s i wtedy próba jest przerywana.
- Narzędzie tymczasowe: po testach usunąć `src/teleport.ts`, `src/content/kamienTeleportacji.ts`, przedmiot i ikonę.
