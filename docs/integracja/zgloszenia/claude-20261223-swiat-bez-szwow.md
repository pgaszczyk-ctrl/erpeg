# Świat bez szwów (marsz i jazda między sektorami) · Claude

| | |
|---|---|
| Gałąź | `claude/lucid-mayer-ssw4x6` |
| SHA kodu | `7debbb2c1c65bdc43d05b2a1d4afc84dded5c60a` (1 commit) |
| Baza i wspólny przodek | `684f5c0ee862b94244bb97edd811f11d84eadb20` (0 za bazą, 1 własny) |
| Rozmiar | 46 plików, +1240 / −311. `git diff --check`: jedna końcowa spacja w `src/scenes/Forty.ts:236`, do usunięcia przy scalaniu |
| **Stan** | **GOTOWE DO SCALENIA**. Przed wydaniem na PROD potrzebna próba na fizycznym telefonie |

## Dla gracza
- Poza Lublinem idzie się i jedzie bez ekranu wczytywania na liniach co 0,1 stopnia. Rower, mgła, zadania i nocleg nie znikają.
- Drzewa, obozy, scenki i zajęte domy są takie same, niezależnie od której strony się przyszło.
- Ekran wczytywania zostaje między Lublinem a światem i przy 124 miasteczkach stacyjnych (etap 3, bez zgody właściciela).

## Technicznie
- Treść liczona z kratek należy do sektora, w którym leży środek kratki: `src/map/sektory.ts` (`kratki`, `kto`, `wlasciciel`, `naTeMape`, `calyUWlasciciela`). Nowa treść świata musi z tego korzystać, a nie z `city.id` i własnej kratki.
- `CityMap.zwolnij` zwalnia kafle dalej niż 7 km. `MapRenderer` maluje dalej do przodu przy szybkiej jeździe.

## Identyfikatory (pytanie z instrukcji)
- **Zadania gazety:** `gazetaId(city, folk)` podaje sektor właściciela. W wersji połączonej zachowane.
- **Przeciwnicy na granicy:** klucz grupy (`surface.ts register`) i klucz dziennika walk idą od właściciela kratki, więc obaj gracze trafiają do tej samej walki. Wewnątrz sektora klucze są takie jak w 1.154.
- **Wejścia:** lochy, forty i zajęte domy mają identyfikator właściciela.

## Zależności i konflikty
- Bez zależności. Konflikty: `src/quests.ts` (redakcja zadań) i `src/balans/posilki.ts` (wspólne podziemia). Wzorzec `02-sektory.patch` jest poprawny: jedyne linie, których brakuje po scaleniu, to `przejmij`, a to usunięcie celowe.

## SQL i zapisy
- **Bez zmian SQL.** Bez zmian w bazie.
- Format zapisu bez zmian. Punkty zapisane na sąsiedniej mapie są przenoszone przy wczytaniu. Powrót do 1.154 jest bezpieczny.
- Dziennik walk sprawdzony kopią walidatora z serwera, także dla walki „za linią” (gracz na mapie sąsiada): 620/620 zapisów w obu wariantach, w wersji połączonej 670/670.

## Testy z 23.12.2026 (Node 22.24, Chromium bez karty graficznej, próbka Krakowa)
| Polecenie | Wynik |
|---|---|
| `tsc --noEmit` | OK |
| `sektory.mjs` | PASS: drzewa i zajęte domy zgodne w 100 %, miejsca 305/306 i 416/417, scenki 19/23 i 25/26, pamięć 28 → 3 MB po odejściu |
| `world-identity.mjs` na wersji połączonej | PASS |
| `browser-swiat-bez-szwow.mjs` na wersji połączonej, komputer | PASS: 0 zmian mapy, 0 pustych klatek |
| to samo, telefon 740×360 | PASS |
| `browser-szew-obozy.mjs` na wersji połączonej | PASS: 6 łowisk z 7 identycznych, siódme (przy linii) po zalogowaniu z drugiej strony stoi ok. 300 m dalej |

## Niesprawdzone i ograniczenia
- Płynność i transfer na prawdziwym telefonie. W teście jedna klatka trwała 1,5 s, ale bez karty graficznej i przy obciążonym komputerze.
- Łowisko przy linii może mieć ten sam identyfikator, ale inne miejsce, zależnie od strony logowania. Dwóch graczy z dwóch stron linii przy takim łowisku nie sprawdzano, może widzieć je w różnych punktach.
- Fort dokładnie na linii (w próbce żaden tam nie stał) i drużyna przechodząca linię razem w przeglądarce.
- Tuż przy linii kilka procent scenek i łowisk może się różnić po ponownym zalogowaniu po drugiej stronie. Groby, dojrzałe warzywa i faktura ziemi nie są przeliczone na właściciela.
- W okresie mieszanym gracz 1.154 i gracz nowej wersji mogą tuż przy linii widzieć inną treść.
