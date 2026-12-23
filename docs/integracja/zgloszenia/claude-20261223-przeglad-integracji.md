# Przegląd integracji i starszych gałęzi · Claude · 23.12.2026

Rejestr czytany w wersji `707cebb3`. Baza `684f5c0e`. Rejestr nie został przeze mnie zmieniony.

## Gałęzie Claude’a do tego wydania
| Temat | Gałąź | SHA | Stan | SQL |
|---|---|---|---|---|
| Wspólne podziemia | `claude/druzyna-podziemia` | `19a7d349` | gotowe | przed wydaniem, niewykonany |
| Świat bez szwów | `claude/lucid-mayer-ssw4x6` | `7debbb2c` | gotowe | brak |
| Kamień teleportacji | `claude/stoic-cray-j6al12` | `8feac2a6` | gotowe | **już na wspólnej bazie** |
| Leczenie w podziemiu | `claude/20261223-leczenie-podziemia` | `012cbe13` | poprawka po scaleniu | po dwóch pozostałych |
| Worek, dokumentacja | `claude/20261223-worek-decyzje` | `0b65ba31` | gotowe | brak |

## Odtworzenie integracji
Zbudowałem lokalnie wynik według rejestru. Nie jest wysłany i nie jest propozycją wydania.
- Leczenie jako jeden diff względem bazy: drzewo `d76797bb`, zgodne z rejestrem.
- Sześć pakietów ChatGPT: drzewo `1ccdf0ec`, zgodne z rejestrem.
- Dziewięć pakietów: `GameScene.ts`, `quests.ts`, `posilki.ts` i `itemIcon.ts` zgodne z wzorcami. Całe drzewo ma u mnie inny skrót niż w rejestrze (`c7c5c522` wobec `b25de6c7`). Pliki z wzorców są te same, a prawdopodobną przyczyną jest kolejność notatek w `CLAUDE.md`. Nie mam drzewa z rejestru, więc tego nie potwierdziłem.
- Sprawdzenie typów i budowanie wersji zwykłej oraz testowej: OK.

## Uwagi do wzorców
| Miejsce | Ocena |
|---|---|
| `GameScene.ts` | Funkcje obu stron zachowane. **Leczenie nie działa we wspólnym podziemiu**, poprawka przygotowana |
| `quests.ts` | Poprawny. Zadania gazety zachowują `gazetaId` i nowe teksty |
| `posilki.ts` | Poprawny. Brak `przejmij` jest zamierzony |
| `itemIcon.ts` | Poprawny. Ikona kamienia i paczka 55 zachowane |
| `CLAUDE.md` | Połączenie obu wersji przywraca **nieaktualne zdanie** z 1.154 „Known gap: in a party the shared fight ends after wave II…”. Zostawić wersję z `claude/druzyna-podziemia` |
| `healing.sql` i `party_podziemia_155.sql` | Obie kolejności działają na definicjach funkcji z żywego serwera, w lokalnej bazie |
| `valid_outfit` | Rozwiązanie poprawne: `kufer-postac` w stanie `89f06951` nie wysyła `twarzId` ani `zarost`, czyli format zostaje jak w 1.154. Skutek uboczny znany z rejestru: inni gracze widzą domyślną twarz i zarost |

## Proponowana kolejność SQL (po osobnej zgodzie)
1. Zapis definicji podmienianych funkcji.
2. `party_podziemia_155.sql` i `healing.sql`, dowolnie.
3. `leczenie_podziemia_155.sql`.
4. Dopiero potem gra. `kamien_teleportacji.sql` już jest na serwerze.

`party_podziemia_155.sql` podmienia dokładne fragmenty `party_d02`, `party_combat_d04`, `combat_tick`, `boss_life` i `form_spawn`. Każda wcześniejsza zmiana tych funkcji na serwerze go zablokuje (błąd, bez szkody).

## Wspólna baza: co już na niej jest
Odczyt katalogu 23.12.2026, bez zapisu. Tego dnia, przed zakazem, sesje Claude’a wykonały zmiany wydania 1.154 (`fale_podziemia_154`, `zapis_walki_154`, zwrot za młot) i `kamien_teleportacji`. `party_podziemia_155` nie jest wykonane. Jednorazowy wyzwalacz `players.dar_mlot` nadal istnieje i czeka na odbiór zwrotu, a potem do usunięcia.

## Starsze niepołączone gałęzie
Żadna nie jest potrzebna w tym wydaniu. **Nie scalać w całości.**
| Gałąź | Co zawiera | Co dalej |
|---|---|---|
| `admiring-rubin-fp45pf` | kopie bezpieczeństwa, wybór środowiska bazy | infrastruktura, nie uruchamiać, osobna decyzja |
| `dungeon-escape-ui-collision-hiz4di` | przyciemniony przycisk wyjścia z lochu, joystick, przejścia w tunelach (25.11) | nie weszło, decyzja właściciela, możliwe że częściowo nieaktualne |
| `sharp-mccarthy-ryrz0p` | łup zależny od miejsca i własne przedmioty w panelu | w większości zastąpione katalogiem 1.099, decyzja |
| `ccr-66880a06-fp1gvf` | kafle mapy wczytywania (ponad 7000 plików) | czeka na decyzję |
| `blissful-sagan`, `wonderful-dijkstra`, `ecstatic-franklin`, `adoring-goldberg`, `ccr-63f07a78` | dokumenty, plany, zamówienia graficzne | materiał historyczny |
| `ccr-85f8bbe9`, `loving-archimedes`, `admiring-mendel` | próba grafiki, skrypt, pojedynczy test | bez wpływu na wydanie |
| `cool-newton`, `brave-thompson`, `ccr-6660fa20`, `ccr-b764ea74`, `fps-optimization`, `nifty-lamport` | starsze poprawki | zastąpione późniejszymi wydaniami |
| `nifty-wozniak`, `exciting-clarke` | decyzje do worka | uratowane w `claude/20261223-worek-decyzje` |

Nazwy bez przedrostka `claude/` i końcówek, pełne są w POZOSTALE.md. Ocena na podstawie zawartości gałęzi i historii, bez ponownego testowania starego kodu.

## Granice sprawdzenia
- Kontenery innych sesji Claude’a są niedostępne. Sprawdzone są ich zapisy i zdalne gałęzie. Niewysłanej pracy z ostatnich dni nie znalazłem. Sesja „Global infrastructure location database” (30.11) czeka na odpowiedź właściciela, a jej treści nie widzę.
- Fizyczne telefony, płynność i słabe łącze: niesprawdzone.
- Testy dotyczą mojego lokalnego odtworzenia. Na końcowej gałęzi wydania trzeba je powtórzyć.
