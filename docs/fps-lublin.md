# EXP-LORE 01 · Płynność na Grodzkiej

## Jak powtórzyć

W dwóch katalogach z tym samym zestawem danych uruchom wersję bazową i badaną kolejno, na tej samej maszynie. Użyj w obu tej samej kopii `scripts/tests/browser-fps-lublin.mjs`. Potrzebne są Node 24, Playwright i Chromium. Playwright może być zainstalowany poza repozytorium. Wtedy ustaw `PLAYWRIGHT_MODULE` na ścieżkę do modułu i opcjonalnie `BROWSER_EXECUTABLE` na plik Chromium.

```sh
npm ci
VITE_TEST=1 npm run build
npx vite preview --host 127.0.0.1 --port 4173 --strictPort
```

W drugim terminalu, przy włączonym podglądzie, wykonaj poniższe polecenia. Zmień katalogi wynikowe w kolejnym przebiegu.

```sh
OUT=work/webgl-przed node scripts/tests/browser-fps-lublin.mjs
CANVAS=1 OUT=work/canvas-przed node scripts/tests/browser-fps-lublin.mjs
```

- Domyślnie obie pory dnia mają osobny kontekst przeglądarki. `LIGHT=day` lub `LIGHT=night` wybiera jedną. `PORT` zmienia port. Test blokuje ruch poza lokalnym podglądem i podstawia odpowiedzi Supabase. Nie wymaga konta.
- Start w Lublinie przy Rynku, marsz ul. Grodzką (ok. 91 m) przez x=15360 i y=10240, marsz powrotny, ponownie ta sama trasa. X przecina granicę kafla 1 km i kwadratu 512 px. Skrypt podaje kierunek ruchu, zachowuje prędkość, kolizje i animacje. Granica nie wymusza pobrania danych, które gra mogła wczytać wcześniej.
- Po marszu pojawia się wilk. Test wysyła 10 naciśnięć spacji. Postać jest nieśmiertelna. Dopiero po walce skrypt przestawia postać przy najbliższym wejściu typu `krypta` i korzysta z mechanizmu zejścia oraz powrotu gry. Okno powrotu obejmuje zmianę sceny i 3,5 s po jej gotowości.
- JSON zawiera surowe znaczniki czasu z `performance.now()` w kolejnych wywołaniach `requestAnimationFrame`, percentyle metodą najbliższej rangi, liczbę odstępów powyżej 33 ms, sumy z `__odcinki`, próbki sterty JS, liczbę kluczy w `loadedTiles` (także puste), czas obliczeń workera i stan tekstur. Czasy zagnieżdżonych funkcji nakładają się. `readyAt` pierwszej fazy liczy czas od początku nawigacji. `returnMs` liczy oczekiwanie na gotowość od ostatniej klatki przed wyjściem. Pomiar RAF nie potwierdza fizycznego wyświetlenia każdej klatki.
- `gaps` zlicza odkryte klatki bez choćby jednego wymaganego obrazu terenu. `drawnOutside` liczy zgłoszenia obrazów terenu spoza prostokąta kamery na liście renderowania Phasera. Nie mierzy liczby pikseli przetwarzanych przez GPU. Test zapisuje zrzuty po marszu i powrocie. Sprawdź również postać, dachy, mgłę i światło.

## Pomiar lokalny 16.12.2026

Baza TEST `ba17229d`. Linux, Xeon Platinum 8573C, Chromium 158.0.8127.0 headless, Playwright 1.66, emulacja dotyku 390×844, DPR 1, ostrość 1, domyślny zoom, tryb live, bez sztucznego spowolnienia CPU. Lato bez śniegu, bez wiatru, słońce 40° lub −10°. Oba buildy używały tego samego lokalnego wycinka OSM z repozytorium. Zachowano granicę Lublina i obiekty z przynajmniej jednym wierzchołkiem w zakresie 22,519–22,616 E i 51,222–51,272 N, 11 100 scalonych brył. Podczas pomiarów indeks podróży między miastami był pusty. Pełny zestaw danych może zmienić koszt startu i doczytywania. Generowanie pełnej mapy przerwano po ponad 20 minutach, zanim powstał plik Lublina. Osobna kompilacja TEST z wycinkiem centrum i 124 miejscowościami przeszła.

### Canvas 2D

Jeden przebieg na wariant przy zmiennym obciążeniu współdzielonego komputera. Liczby pokazują skalę przycięć. Nie da się przypisać całej różnicy poprawce. Kolumny podają p50 / p95 / p99 w ms oraz liczbę klatek ponad 33 ms wśród wszystkich.

| Etap | Przed (ms) | >33 / N | Po (ms) | >33 / N |
|---|---:|---:|---:|---:|
| Rozruch · dzień | 16,9 / 127,0 / 553,7 | 47 / 287 | 16,8 / 72,4 / 294,5 | 41 / 333 |
| Pierwszy marsz · dzień | 16,7 / 65,6 / 304,9 | 19 / 206 | 16,7 / 44,5 / 153,9 | 18 / 219 |
| Droga powrotna · dzień | 16,7 / 34,0 / 72,6 | 14 / 241 | 16,7 / 41,3 / 96,9 | 21 / 227 |
| Powtórka · dzień | 16,6 / 35,2 / 67,7 | 13 / 239 | 16,7 / 24,8 / 67,0 | 8 / 246 |
| Walka · dzień | 16,7 / 20,8 / 41,1 | 4 / 267 | 16,7 / 19,7 / 32,2 | 2 / 268 |
| Wyjście z krypty · dzień | 16,7 / 24,2 / 73,0 | 8 / 227 | 16,7 / 31,4 / 109,3 | 9 / 219 |
| Rozruch · noc | 16,7 / 69,2 / 268,1 | 41 / 317 | 16,9 / 80,1 / 287,7 | 51 / 324 |
| Pierwszy marsz · noc | 16,7 / 31,5 / 177,2 | 11 / 243 | 19,8 / 53,8 / 307,7 | 31 / 184 |
| Droga powrotna · noc | 16,6 / 32,3 / 41,0 | 11 / 250 | 17,2 / 38,1 / 59,1 | 20 / 220 |
| Powtórka · noc | 16,7 / 21,6 / 36,9 | 3 / 263 | 16,7 / 26,2 / 53,8 | 5 / 252 |
| Walka · noc | 16,7 / 18,9 / 30,4 | 2 / 270 | 16,7 / 19,3 / 30,9 | 2 / 267 |
| Wyjście z krypty · noc | 16,7 / 23,2 / 86,1 | 5 / 225 | 16,7 / 29,2 / 56,8 | 8 / 235 |

Serię Canvas wykonano po zatrzymaniu kompilacji pełnego Lublina. Rozruch do gotowego widoku trwał w dzień 10,9 → 10,0 s, nocą 8,8 → 9,9 s. Gotowość po wyjściu z krypty zajęła odpowiednio 1,55 → 1,68 s i 1,86 → 1,64 s. Mimo poprawy niektóre odcinki są wolniejsze. Nocą p95 pierwszego marszu wzrosło z 31,5 do 53,8 ms, choć najdłuższa klatka skróciła się z 833 do 449 ms. W dzień p95 marszu powrotnego i wyjścia z krypty również wzrosło. Przy pojedynczym przejściu i zmiennym obciążeniu hosta nie da się wiarygodnie oddzielić drobnych różnic od szumu.

### Co zajmowało czas

- Przy powtórzeniu marszu w dzień wstępna próba wykazała 948 ms w `GameScene.updateFog` z 1929 ms logiki, w tym 554 ms rysowania mgły i 389 ms widoczności. Podczas tej powtórki nie wróciło żadne nowe zlecenie ziemi. W próbie kontrolnej pominięcie samych obrysów zmieniło medianę aktualizacji widoczności z 5,3–5,9 do 2,7 ms.
- `FogView` zachowuje jeden obraz obrysów z zapasem 16 pikseli tekstury z każdej strony. Gdy kadr się mieści, budynki, ich geometria i wysokości są te same, nakłada go w nowym położeniu. Zachowana jest częstotliwość obliczania widoczności, rozmywanie i liczba promieni. `Explored` zapamiętuje ostatni blok 64×64 i unieważnia go przy wczytaniu. W kadrze 211×97,5 px maska z zapasem zajmuje ok. 0,11 MiB RGBA.
- Kontrola samego `FogView.update` na 100 pozycjach tej trasy, 12 budynków, po 6 serii na wariant, w jednej stronie Chromium Canvas. Dla tej samej kamery, stanu odkrycia i list budynków wywoływano na przemian kod bazowy oraz zmieniony. Mediana 3,0 → 0,4 ms, p95 4,9 → 4,1 ms, p99 6,1 → 5,6 ms. To czas wywołania funkcji, bez symulacji całej klatki. Odczyt kanału alfa w osobnym przebiegu wykazał różnice w 7391 z 1 804 800 pikseli, maksymalnie 2/255. Przyczyną może być zaokrąglanie przy składaniu warstw.
- Najdłuższa klatka pierwszego dziennego marszu przed zmianą trwała 803 ms, z czego 738 ms zajęło `Forty.update`. W osobnej próbie profilującej 111 pełnych zapytań `CityMap.query` zajęło łącznie 745 ms. Tylko trzy pobierały listy początkowe, pozostałe służyły do policzenia liczby budynków i zajmowanej przez nie powierzchni. Każde sortowało także drogi i obszary. Teraz planer odrzuca zbyt bliskie domu propozycje przed liczeniem zagęszczenia. Pobiera wyłącznie budynki, zachowuje kolejność sumowania powierzchni po ID. Porównanie 27 decyzji w centrum i 288 par wyników liczby budynków oraz powierzchni dało identyczny wynik. Na osobnym wycinku Miłocina wszystkie pięć planów fortów było identycznych bajt po bajcie. W teście powtórnego planowania poprawiono odtwarzanie współrzędnych dwóch nazwanych fortów, które wcześniej traktowano jak numery kratki.
- Po zmianie w najdłuższej klatce pierwszego marszu w dzień (495 ms) było 173 ms planowania fortów i 213 ms przygotowania zleceń terenu. W całym tym marszu `ziemia09.worker.ts` zwrócił 5 wyników, obliczenia jednego trwały 738–1230 ms w tle. W powtórce było 0 wyników. `CityMap.loadedTiles` wzrosło z 60 do 112 wpisów i pozostało na 112. Na kolejny pomiar zasługują `groundOrder` i praca przy dołączaniu kafli. Czas workera nie jest czasem blokady ekranu.
- Po zmianie w dziennej powtórce lista renderowania objęła 144 zgłoszenia terenu spoza kadru z 984 łącznie. Przy powrocie z krypty było to 627 z 845. Nie zmieniano zapasu wokół kamery ani kolejki terenu. W obu wariantach Canvas po odsłonięciu mapy nie wykryto brakujących kwadratów terenu.
- Sterta JS w sześciu próbkach po zmianie miała za dnia 123, 124, 155, 140, 151 i 158 MiB, nocą 189, 120, 163, 150, 135 i 170 MiB. Tekstury ziemi utrzymywały 4 kwadraty, łącznie 16 MiB. Krótki test nie pozwala wykluczyć wycieku. Nie obejmuje pełnej pamięci GPU ani wielu cykli powrotu.

### WebGL przez SwiftShader

Osobne uruchomienie w tym samym Chromium, bez `CANVAS=1`. Zmienny koszt programowego przetwarzania grafiki dominuje. Po zmianie wszystkie klatki marszu i walki oraz 69 z 70 klatek przy wyjściu z krypty przekroczyły 33 ms. Dla kontroli wersję bazową uruchomiono ponownie po wersji zmienionej, bez równoległej kompilacji. Zapis z takiego środowiska nie pozwala wnioskować o szybkości układu graficznego telefonu.

| Etap | Przed (ms) | >33 / N | Po (ms) | >33 / N |
|---|---:|---:|---:|---:|
| Rozruch · dzień | 21,1 / 225,6 / 586,4 | 64 / 213 | 17,4 / 128,1 / 454,8 | 67 / 260 |
| Pierwszy marsz · dzień | 102,2 / 209,5 / 1125,5 | 92 / 92 | 100,8 / 252,6 / 361,9 | 92 / 92 |
| Droga powrotna · dzień | 104,1 / 157,5 / 173,6 | 91 / 91 | 100,4 / 158,6 / 199,7 | 91 / 91 |
| Powtórka · dzień | 78,3 / 126,8 / 149,2 | 91 / 91 | 83,0 / 180,5 / 272,1 | 91 / 91 |
| Walka · dzień | 79,4 / 115,0 / 219,1 | 64 / 64 | 80,8 / 106,9 / 237,8 | 68 / 68 |
| Wyjście z krypty · dzień | 50,6 / 159,5 / 1033,3 | 71 / 71 | 52,1 / 109,4 / 901,9 | 69 / 70 |

## Kolejny pomiar

Wymagany jest odczyt na fizycznym telefonie z pełną mapą. Zachowaj trasę i kolejność prób. Zanotuj model, system, przeglądarkę, DPR, ustawienie ostrości, częstotliwość ekranu, temperaturę i rodzaj sieci. Porównaj co najmniej trzy pary w zmiennej kolejności. Zaplanuj również kilka powrotów z krypty oraz dłuższy marsz przez nowe kafle. Cel 60 FPS oznacza około 16,7 ms na klatkę. Sama mediana bliska 16,7 ms nie wyklucza przycięć.

Dodatkowe kontrole lokalne sprawdzają pauzę, zapis i ponowne użycie maski. Test maski korzysta z tych samych ustawień Playwright. Test fortów wymaga danych Miłocina i porównuje ponowne planowanie również dla nazwanych fortów pilotażowych.

```sh
node scripts/tests/fps-pauses.mjs
node scripts/tests/mgla-zapis.mjs
node scripts/tests/fog-cache.mjs
node scripts/tests/forty-plan.mjs
```
