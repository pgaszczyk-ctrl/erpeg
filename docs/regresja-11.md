# EXP-LORE 11 · Regresja 2,5D · 17 grudnia 2026

Badany kod gry na `chatgpt/praca` w `2fb25723` zawiera 01–10, 07b i F2. TEST na GitHubie ma `89d3adb3`. Lokalny odpowiednik reguł z tego commita to `518992db`. Nie nakładano patchy. Logowanie i zapis działają na danych testowych przechwyconych w przeglądarce. Nie wykonywano SQL ani publikacji.

## Sprawdzone scenariusze

| Obszar | Wynik i sposób sprawdzenia |
|---|---|
| Drzewa | W zimowej scenie Lublina podstawiono jabłoń oraz drzewo do ścięcia. Zero akcji zbioru jabłek. Bez siekiery można było zebrać chrust. Po jednym zrzucie znikały wybór, etykieta i reakcja na kliknięcie. W Berlinie sprawdzono też powrót jabłek latem. |
| NPC i walka | Test wyboru w Chromium na komputerze i w emulacji dotyku. Zmiana NPC zeruje czas etykiety, pojawia się ona po 1,25 s. W kontrolowanej scenie z wyciszeniem ostrzeżenia wszystkich trzech bandytów były widoczne przed pościgiem. W 57 klatkach ruchu podczas zamachu było 0 klatek bez kroku. Sprawdzono cztery fazy chodu i biegu oraz powrót do ruchu. |
| Biblioteki | W Lublinie filie 2, 24 i 15 miały dostępne drzwi i widoczny szyld w 12 z 12 widoków. W filii 24 sprawdzono wejście przez szyld, rozmowę i naukę oraz oddzielne zakładki kupna i sprzedaży. W Marsylii otwarto Bibliothèque municipale du Panier na mapie świata. Jedna wieża, widoczny szyld, dostępne drzwi w 4 obrotach. Dodatkowo sprawdzono obrysy Panier i Alcazar z próbki OSM. |
| Zima i obrót | Przy 16 cm śniegu po doczytaniu kafla widać pranie na podwórku. Tablicę można wskazać w czterech kierunkach. |
| Nowy Targ | `browser-poziomy.mjs`, archiwum gry `world-20261103.pmtiles` przez lokalny serwer Range. Oba kierunki na Ludźmierskiej, DK47 na wiadukcie i nad tunelem oraz wewnątrz tunelu. 8/8 przejść, oba portale z zawracaniem, brak zeskoku i zmiany poziomu przy uniku na 4 krawędziach. Wznowienie na +1 oraz −1 zachowało współrzędne i poziom. |
| Woda | `brod.mjs` testuje kolizje i prędkość na sztucznych pasach wody z obu stron. 16 m w 6,78 s prosto i 9,60 s po skosie. Przy 18 m blokada i możliwy odwrót. |
| Tatry | Wycinek Zakopanego z repozytorium i lokalne wysokości Terrarium. Dwie odrębne blokady Siklawy. Drożne 384/384 próbki ścieżek do 75 m od progu. Najbliższa próbka w odległości 16 m. W 28 × 28 komórkach wokół Siklawy generator zwrócił 30 stad owiec i 133 stada kozic. Dla każdego wykonano 100 kroków symulacji i sprawdzono położenie każdego zwierzęcia. Liczby opisują cały wycinek, jednocześnie na ekranie jest tylko część stad. W osobnej próbie przeglądarkowej 25 owiec na hali zachowało prawidłowe położenie. |
| Inne mapy | Berlin i Singapur przeszły próby mostu i tunelu, w tym odtworzenie po zmianie początku układu współrzędnych. W Berlinie ponowne logowanie zachowało odebraną nagrodę. Testy odkryć objęły także Barcelonę. Sprawdzono stada w Alpach Julijskich i progi wodne w Islandii i Oregonie. |

## Trzy trasy w Lublinie

Pełny lokalny indeks zawiera 78 190 brył, 1052 kafle i 4569 wpisów odkryć. Czas marszu oblicza test `browser-odkrycia.mjs` na podstawie prędkości, nawierzchni, nachylenia i dostępności akcji. Trasy są próbkowane w scenie z pustą historią odkryć. Czasy pomijają postoje, walkę i ładowanie. Uwzględniają dystans od początku i do końca trasy.

| Trasa | Długość | Blokady | Najdłuższa przerwa, same odkrycia | Odkrycia z usługami |
|---|---:|---:|---:|---:|
| Stare Miasto | 4617 m | 0 | 105,8 s | 58,0 s |
| Rury | 6204 m | 0 | 78,3 s | 61,6 s |
| Obrzeża | 7621 m | 0 | 102,4 s | 65,9 s |

Przyjęte w etapie 05 kryterium maksymalnej przerwy wynosi 180 s. Wiele odstępów jest krótszych niż dwie minuty. Nie zmieniano gęstości. Po ponownym wczytaniu lokalnego zapisu bez pól poziomu i identyfikatora konstrukcji postać wróciła na poziom 0, zachowała 11 jabłek i flagę skrytki. Skrytka nie oferowała ponownego odbioru.

## Grodzka i powrót z katakumb

Punktem odniesienia jest ponownie uruchomiona wersja sprzed 01, `ba17229d`. Każdą parę mierzono kolejno na jednym hoście, w kolejności AB, BA, AB. Trzy pomiary dzienne i trzy nocne dla każdej wersji. Identyczny skrypt z 01, Node 24.24.0, Xeon Platinum 8573C, Linux, Chromium 158.0.8127.0, Playwright 1.62.1, Canvas 2D, emulacja dotyku 390 × 844 i DPR 1. Wycinek centrum jak w [pomiarze 01](fps-lublin.md), 11 100 brył i pusty indeks podróży w obu wersjach. Indeksy utworzone osobno z tych samych danych. Historyczny przebieg używał Playwright 1.66. Nie można potwierdzić tożsamości fizycznego hosta z 16 grudnia.

P95 liczono z odstępów między kolejnymi wywołaniami requestAnimationFrame, metodą najbliższej rangi. Podano klatki powyżej 33 ms i wszystkie zmierzone klatki. Rozgrywka obejmuje trzy marsze, walkę i wyjście z krypty. Pomiar powrotu zawiera zmianę sceny i 3,5 s po jej załadowaniu. Próby nie obejmują sprzętowego WebGL ani fizycznego telefonu.

| Odcinek lub seria | P95 bazy | P95 11 | Różnica | >33 ms w bazie | >33 ms w 11 | Różnica |
|---|---:|---:|---:|---:|---:|---:|
| Start | 81,4 ms | 58,3 ms | -23,1 ms | 255/1888 | 215/1992 | -40 |
| Pierwszy marsz | 45,8 ms | 58,3 ms | +12,5 ms | 120/1306 | 153/1235 | +33 |
| Droga powrotna | 47,5 ms | 50,9 ms | +3,4 ms | 123/1350 | 127/1306 | +4 |
| Powtórny marsz | 27,6 ms | 21,3 ms | -6,3 ms | 55/1493 | 25/1545 | -30 |
| Walka | 21,9 ms | 20,5 ms | -1,4 ms | 32/1583 | 20/1598 | -12 |
| Powrót z krypty | 21,6 ms | 24,4 ms | +2,8 ms | 36/1420 | 43/1393 | +7 |
| Rozgrywka | 33,3 ms | 34,2 ms | +0,9 ms | 366/7152 | 368/7077 | +2 |
| Łącznie ze startem | 39,9 ms | 38,1 ms | -1,8 ms | 621/9040 | 583/9069 | -38 |
| Rozgrywka za dnia | 36,8 ms | 35,1 ms | -1,7 ms | 219/3484 | 190/3498 | -29 |
| Rozgrywka nocą | 29,4 ms | 33,0 ms | +3,6 ms | 147/3668 | 178/3579 | +31 |
| Rozgrywka w parze 1 | 26,7 ms | 24,7 ms | -2,0 ms | 78/2512 | 62/2503 | -16 |
| Rozgrywka w parze 2 | 29,5 ms | 40,9 ms | +11,4 ms | 97/2428 | 161/2271 | +64 |
| Rozgrywka w parze 3 | 47,1 ms | 39,2 ms | -7,9 ms | 191/2212 | 145/2303 | -46 |

W drugiej próbie wersji 11 pierwszy marsz za dnia osiągnął p95 141,4 ms, powrót 96,6 ms, a ponowne przejście 19,4 ms. W drugiej próbie bazy nocny rozruch osiągnął 171,5 ms. Żadnej z tych próbek nie wykluczono. Nie wykryto brakujących fragmentów terenu po odsłonięciu mapy.

## Kontrola pierwszego marszu nocą

W trzech pełnych parach pierwszy marsz nocą w wersji 11 miał wyższe p95, łącznie 36,0 → 47,4 ms i 38/708 → 67/654 klatek ponad 33 ms. W dwóch dodatkowych parach odtworzono tylko start i pierwszy marsz nocą, kończąc skrypt 01 po pomiarze `first`. Poniższe wyniki pozostają poza tabelą pełnych przejść.

| Kolejność | P95 bazy | P95 11 | >33 ms w bazie | >33 ms w 11 |
|---|---:|---:|---:|---:|
| 11, baza | 42,5 ms | 39,7 ms | 16/226 | 13/233 |
| Baza, 11 | 43,1 ms | 37,2 ms | 19/236 | 16/229 |

W obu próbach kontrolnych kierunek różnicy się odwrócił. Przy tym rozrzucie nie potwierdzono powtarzalnej regresji wynikającej ze zmian kodu. Pozostaje test pierwszego marszu na fizycznym telefonie z zimnym buforem danych.

## Powtórzenie

Wymagane są Node 24, lokalne zależności gry, Playwright z Chromium oraz pngjs dla testu Tatr. Playwright i pngjs mogą pochodzić z zewnętrznego katalogu ustawionego w NODE_PATH. Polecenia z katalogu projektu po zbudowaniu map. Katalogi do porównania podaje się parami w kolejności baza i wersja badana, niezależnie od kolejności ich uruchomienia.

```sh
VITE_TEST=1 npm run build
npx rolldown scripts/tests/tatry-11.ts --platform node --format esm --file .cache/tatry-11.mjs
node .cache/tatry-11.mjs
npx rolldown scripts/tests/odkrycia-lublin.ts --platform node --format esm --file .cache/odkrycia.mjs
node .cache/odkrycia.mjs
CANVAS=1 TRASY=.cache/odkrycia.json DEVICE=pion node scripts/tests/browser-odkrycia.mjs
node scripts/tests/porownaj-fps.mjs base1-fps now1-fps base2-fps now2-fps base3-fps now3-fps
```
