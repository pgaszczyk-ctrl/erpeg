# 16.12.2026 · Lokalnie 05 · Odkrywanie Lublina

- TEST `claude/bold-gauss-peehzd` na `ba17229`. W tym katalogu brakowało obiektu `1b58947`. Baza `f96f830` powstała w osobnym klonie z TEST + po jednym aktualnym patchu 03 i 04. Nie dokładać starego 03 ani 02–03. Uruchomić ponownie `npm run map`. Bez SQL, publikacji i zmian produkcji.
- `scripts/split-map.mjs`, `scripts/tablice/{odkrycia,osobliwosci}.mjs` i `src/map/CityMap.ts` dodają do indeksu punkty przy rzeczywistych drogach, ścieżkach i pocztach w granicach Lublina. Priorytet poczty i głównych tras, minimum 360 m między punktami, 60 m od usług. Pomijamy cmentarze i miejsca pamięci. Skróty poza miasto nie dostają punktów.
- `src/scenes/{Odkrycia,GameScene}.ts` tworzą w okolicy gracza szyldy z piktogramem i wykrzyknikiem pod mgłą. Bez nowych pętli po całym mieście w klatce. Ochrona w promieniu 24 m wokół czynnego punktu korzysta z mechanizmu 03. Zajęte budynki nie są wybierane przy punktach. Brak nowych przeciwników. Skrytka daje jedno jabłko lub drewno, a pompa, depesza i poczta po 3 monety za dobrą odpowiedź. Po nagrodzie zapisujemy identyfikator w `flagi`, ukrywamy szyld i akcję. Zamknięcie, brak miejsca i zła odpowiedź nie zużywają punktu.

## Pomiar na pełnym indeksie

Porównanie pierwszego przejścia przy pustej historii odkryć. Obie wersje na tym samym pełnym zestawie OSM repozytorium (78 190 brył, 1052 kafle, 1125 dotychczasowych miejsc). Nowy indeks zawiera 674 dodatkowe punkty, w tym 224 pompy, 182 depesze, 257 skrytek oraz 11 punktów pocztowych. Zajmuje o 24 311 B więcej. Po usunięciu nowego pola indeksy były identyczne. Niezależne ponowne wygenerowanie z danych źródłowych dało te same 674 wpisy w tej samej kolejności.

`scripts/tests/odkrycia-lublin.ts` sprawdza ponowne wczytanie, wolne miejsce, drogi, bufor, zagadki i zapisuje połączone odcinki CityMap.roadPath. Brak połączenia przerywa test. `scripts/tests/browser-odkrycia.mjs` wczytuje kafle i próbkuje ścieżkę w scenie gry co najwyżej co piksel. Przy każdym potencjalnym spotkaniu obraca gracza do celu i sprawdza widoczność oraz możliwość wybrania akcji. Prędkość 32 px/s na poziomie 1, modyfikatory nawierzchni i nachylenia z gry. Dostępne lokalne wysokości Rur, bez zdalnych kafli. To czas symulowany, bez postojów na dialogi, walkę i ładowanie. Uwzględniono początek i koniec, zero zablokowanych próbek. Test obejmuje stałe usługi z wejściem i nowe interakcje. Jedne drzwi liczą się raz. Pominięto usługi losowe, dekoracje, tropy, dynamiczne grupy, zwykłe zbiory i komunikaty. Nie symulowano pełnej wędrówki wszystkich NPC ani generowania roślinności odległej od kamery.

| Trasa | Marsz | Punkty przed → po | Najdłużej przed → po | Wszystkie przerwy po zmianie, s |
| --- | --- | --- | --- | --- |
| Racławickie – Stare Miasto – Kalinowszczyzna | 4,62 km / 283 s | 8 → 10 | 84,3 → 77,4 s | 4,2 / 30 / 26,8 / 27,6 / 27 / 3,2 / 3,4 / 17,9 / 77,4 / 24,2 / 41,4 |
| Roztocze – Rury – Muzyczna | 6,20 km / 394 s | 6 → 8 | 114,0 → 98,7 s | 15,3 / 98,7 / 11,6 / 2,7 / 12,3 / 51,9 / 35,6 / 92,9 / 72,6 |
| Kraśnicka – Węglin – zachodnie obrzeża | 7,62 km / 480 s | 2 → 9 | 172,5 → 97,8 s | 36,9 / 26,2 / 24,1 / 57,4 / 21,3 / 28,2 / 57,1 / 65,9 / 64,7 / 97,8 |

Na pierwszej trasie przybyły sygnał na Racławickich i skrytka na Krakowskim Przedmieściu. Na drugiej sygnał na Roztoczu i skrytka na Wołodyjowskiego. Na trzeciej trzy pompy, dwie skrytki i dwie depesze. Najdłuższe luki po zmianie to apteka – Dworek Szlachecki, sygnał na Roztoczu – SP 42 i ostatnia depesza – koniec trasy. W żadnym z tych trzech spacerów wcześniejsza przerwa nie przekroczyła 180 s. Wyniku nie przenosić na całą mapę ani kolejną wizytę po odebraniu nagród.

## Płynność

Lokalny Chromium, Canvas, emulacja telefonu 390 × 844. Trzy kolejne okna po 12 s marszu tam i z powrotem przy skrytce na Zana. Mierzone odstępy requestAnimationFrame, 3 s rozgrzewki. Bez pobierania danych z serwera gry. Budowy zakończone przed pomiarem. Warunki letnie, dzień. To osobny test od skanowania tras.

| Wersja · próba | p50 / p95 / p99 w ms | Powyżej 33 ms | Maks. w ms |
| --- | --- | --- | --- |
| 04 · 1 | 16,6 / 25,7 / 57,0 | 15/663 | 234,7 |
| 04 · 2 | 16,6 / 29,9 / 97,2 | 28/613 | 308,4 |
| 04 · 3 | 16,7 / 24,9 / 72,5 | 22/666 | 186,9 |
| 05 · 1 | 16,6 / 28,5 / 64,2 | 23/655 | 179,5 |
| 05 · 2 | 16,6 / 21,1 / 24,8 | 4/718 | 72,7 |
| 05 · 3 | 16,7 / 20,2 / 24,3 | 4/720 | 41,2 |

Wyniki zawierają również opóźnienia środowiska. Klatki powyżej 33 ms stanowiły 65 z 1942 (3,3%) przed i 31 z 2093 (1,5%) po zmianie. Rozrzut prób nie pozwala przypisać przyspieszenia samym odkryciom. Potrzebny pomiar WebGL na prawdziwym telefonie. Test na wycinku sprawdził również widok 1280 × 800. Próba WebGL w renderowaniu programowym na tym komputerze była bardzo wolna i w jednym przebiegu desktopowym nie osiągnęła minimum przebytej drogi. Kontrolę interakcji na desktopie ukończono w Canvas.

Testy przechwytują wywołanie zapisu i sprawdzają stan plecaka, flagę, ponowne wywołanie, anulowanie, błędne odpowiedzi oraz nagrodę za dobre. Sprawdzone kompilacje lokalne i TEST, wybór akcji, wieże nauki oraz sprzedaż.

## Powtórzenie

W obu katalogach zbudować `VITE_TEST=1 npm run build` (Node 24). W katalogu 05 po zbudowaniu wykonać poniższe polecenia. W ostatnim poleceniu podać ścieżkę do katalogu dist wersji 04. Playwright i Chromium mogą być wskazane przez PLAYWRIGHT_MODULE i BROWSER_EXECUTABLE. Konto testowe, żądania serwera przechwycone lokalnie.

```sh
npx rolldown scripts/tests/odkrycia-lublin.ts --file .cache/odkrycia.mjs --platform node --format esm
node .cache/odkrycia.mjs
TRASY=.cache/odkrycia.json DEVICE=pion REPEATS=3 CANVAS=1 node scripts/tests/browser-odkrycia.mjs
TRASY=.cache/odkrycia.json DEVICE=pion REPEATS=3 CANVAS=1 PRZED=1 BUILD_DIR=../04/dist node scripts/tests/browser-odkrycia.mjs
```
