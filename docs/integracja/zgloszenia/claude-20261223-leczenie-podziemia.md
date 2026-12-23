# Leczenie towarzysza we wspólnym podziemiu · Claude

Poprawka na styku dwóch prac: grupowego leczenia (ChatGPT, `e708d069`) i wspólnych podziemi (Claude, `19a7d349`). Każda osobno działa, dopiero razem mają tę wadę.

| | |
|---|---|
| Gałąź | `claude/20261223-leczenie-podziemia` |
| SHA kodu | `012cbe13d3becd8bb06a357c0ab7ca74c21430ea` |
| Baza i wspólny przodek | `684f5c0ee862b94244bb97edd811f11d84eadb20` |
| Zależności | leczenie `e708d069c3671861ee52d1c8fdde312bafcd4a16` **i** podziemia `19a7d3492a83fb05bfe891e745e0b31736bc52ae`. Bez obu nie ma do czego jej przyłożyć |
| **Stan** | **GOTOWE DO SCALENIA po obu pracach nadrzędnych** |

## Problem
Po scaleniu wzorcami z rejestru gracz pod ziemią nie może leczyć drużyny:
1. `GameScene.ts` włącza leczenie tylko na powierzchni i w świecie astralnym (`this.healing = !this.city.loch || astral`).
2. Funkcja serwera `aid_distance` z `healing.sql` liczy odległość tylko dla `level = '0'`, a podziemia mają −3, −4 i −5.

Pomiar w lokalnej bazie: powierzchnia +6 życia, poziom −3 **0**, po poprawce +6 na −3, −4 i −5. Inny poziom lub inne podziemie nadal nie leczy.

## Zawartość
- `docs/integracja/poprawki/leczenie-podziemia-GameScene.patch`: jedna linia, nakładana **po** scaleniu obu prac (`git apply`). Nakłada się na wynik wzorców z rejestru.
- `docs/sql/leczenie_podziemia_155.sql`: jedna funkcja, bez zmian danych, można wykonać ponownie.
- `scripts/tests/leczenie-podziemia-sql.mjs`: test w PGlite. Na samej gałęzi się nie uruchomi, bo potrzebuje obu plików SQL z prac nadrzędnych.

## SQL (niewykonany, wymaga zgody właściciela)
`party_podziemia_155.sql` i `healing.sql` w dowolnej kolejności, **potem** `leczenie_podziemia_155.sql`. Przy braku któregoś z nich lub innej wersji funkcji kończy się błędem bez zmian. Obie kolejności sprawdzone na definicjach funkcji z żywego serwera, w lokalnej bazie. Wycofanie: ponownie utworzyć `aid_distance` z `healing.sql`.

## Testy z 23.12.2026
| Test | Wynik |
|---|---|
| `leczenie-podziemia-sql.mjs` na wersji połączonej | PASS |
| `healing-group.mjs` na wersji połączonej z poprawką | PASS |
| `tsc --noEmit` na wersji połączonej z poprawką | OK |
| Dwóch graczy w przeglądarce, leczenie na poziomie 3 | PASS: 3 → 7 życia, komputer leczy emulowany telefon. W bazie testowej nie było tabeli `rift` z `party_d07.sql` (na serwerze jest), stąd jeden komunikat w dzienniku; samo leczenie przeszło |

## Ograniczenia
Fizyczne telefony i trzech graczy pod ziemią niesprawdzone. Jeżeli leczenie ma celowo nie działać pod ziemią, tej poprawki nie włączać. To decyzja właściciela.
