# Atlas łowisk i bestiariusza — etap 0: opinia i plan (13.12.2026)

Źródło: `docs/EXP-LORE_atlas_lowisk_i_bestiariusza.pdf` (35 s., makiety obejrzane), worek pkt 11 i 12, zadanie właściciela
z 13.12.2026 (role walki, 10 ataków specjalnych, lista stworów A–E, „Bez pająków”, forty). Ten etap nie zmienia gry.

## 1. Opinia względem obecnego kodu

### Na czym budujemy bez przebudowy
| Atlas | Co już jest | Ocena |
|---|---|---|
| Krótkie wejścia przy drodze | `przejete.ts` (dzienny wybór, wykluczenia szpital/szkoła/świątynia/pamięć), `LochyWejscia` (wejście przy drzwiach, dialog, zejście), `planDomu` | Dobra baza, ale cel jest inny: przejęte domy są celowo rzadkie (1 na kratkę 1 km). Krótkie wejścia to **osobny, gęstszy generator** z tą samą listą wykluczeń, nie podkręcenie `PRZEJETE`. |
| Duże łowiska | `Lowiska.ts` (kratka 1,1 km, obrzeże/głębia/rdzeń, odnowienie poza wzrokiem, mgiełka) | Zostaje bez zmian. Trzeba tylko zastąpić stały skład (wilki/wargi/chochliki/Kozioł) **profilem miejsca** (biom → lista gatunków na warstwę). |
| Obóz driad, bagno, rumowisko | `siedliska/` (plan, bramy, palisada, typy `bagno`/`rumowisko`, schronienia regionalne, rejestr kolizji, podłoże `klepisko`/`bloto`) | Obóz driad = nowy typ w `planTypy.ts` (szałasy `szalas`, żywe gałęzie zamiast pali, brak ogniska, matecznik w środku). Bagno już ma groble, płycizny i wyspy – dostaje tylko obsadę. Tanio. |
| Walka | `StworAI.ts`: zapowiedź → atak → odpoczynek, wspólny limit 2 wręcz + 1 dystans, pociski stopowane ścianą, `przejscie` przez bramy | To jest gotowy szkielet „ról”. Dziś są 3 rodzaje (`doskok`, `dystans`, `boss`); role SZ/WY/DY/ZA/OB/RO/TA to 7 profili w tym samym pliku + 10 modułów sztuczek. **Nie** osobna AI na gatunek. |
| Wygląd | `rysownik.ts` `modelStwora`: wilk/warg, chochlik, szkielet, driada, upiór, blob, kozioł (20–40 linii SDF na gatunek), klatki w workerach, cache po grupie 'S' | Każdy nowy gatunek to jedna funkcja modelu + wpis w `StworyChibi`. Makiety z s. 4 są z tego rysownika, więc styl się zgodzi. Koszt rośnie liniowo z liczbą gatunków – patrz niżej. |
| Łup i EXP | `content/stwory.ts`, panel „🐺 Stworki”, `stwory_lup`, ikony od grafika | Gotowe. Nowe trofea = nowe towary w grupie `surowce`/`trofea` + ikony (zamówienie u grafika – ikony plecaka robi grafik, świat my). |
| Pogoda / noc | `weather.kind`, `snowCm`, `temp`, `FogView.daylight`, noc z pkt 12 | Wystarczy; sygnały trzeba tylko podać do doboru obsady łowisk i scenek. |
| Lochy wielopoziomowe | `poziomyLochu` (`:p<n>`), jaskinia z `planLochu`, dom z piętrami i piwnicą, `balansPietra` | Brakuje tylko jawnego **przejścia piwnica → jaskinia** (nowy kafel „wyrwa”, id jaskini z id domu) i skrótu od środka. |
| Próba legendy | Etapy `badanie` (2 z 3 tropów), `zagadka`, `wybor`, `paragraf` | Jedna mechanika „próba ścieżek/znaków” = nowy etap oparty na `badanie` (kolejność tropów). |
| Księga | Kufer → Księga osiągnięć, `stats.kills` per rodzaj, aparat + galeria zdjęć | Księga stworów to nowa zakładka; licznik pokonanych już jest. Brakuje „widziany” i „pokonany elitarny”. |

### Co trzeba rozbudować
1. **Profil miejsca (biom)** – jedna funkcja `profilMiejsca(x, y)` → {biom, klimat, region kulturowy}: z `areaKindsAt`, `CityMap.zabudowa`, `stylRegionu`, `krajWPunkcie`, terenu (wysokość, nachylenie), śniegu i pory roku. Używają jej scenki, łowiska, siedliska i legendy. To jest krytyczny wspólny element etapów 1–4.
2. **Moduły sztuczek** w `StworAI` (sieć, kradzież, podział, zasłona, wezwanie, mimikra, pancerz, kałuża, odrzut, klątwa, szał) – każdy z zapowiedzią, kontrą i reakcją na żywioł z `magiaZywiolow.ts`.
3. **Zapowiedzi na ziemi.** Dziś czerwony obszar pod ciosem jest tylko na Rodzinnym i Młodym (`zasiegAtaku`, decyzja z 28.11) – od Przygody gracz czyta pozę. Zadanie wymaga „czytelnej zapowiedzi każdego ciosu” – patrz pytanie 5.
4. **Test „minuty do akcji”** – w Node, nie w przeglądarce: `CityMap` działa w Node (split-map), więc trasę liczę `roadPath` co 20 m i dla każdej próbki szukam najbliższego tropu/wejścia po drodze pieszej. Szybkie i powtarzalne. Przeglądarka tylko do zrzutów.

### Co proponuję uprościć, odłożyć lub odrzucić
- **Liczba gatunków.** Lista A–E to ok. 70 istot. Każda z 6 stanami, rolą, sztuczką, tropem, łupem, ikoną i kartą PL/EN to realnie 0,5–1 dnia pracy na zwykłego stwora i 1–2 dni na legendę. Proponuję fale po 6–10 gatunków i nie obiecywać całej listy w etapach 2–4. Lista D (świat) i większość E – dopiero gdy będą próbki map z tych regionów.
- **Chodnik obronny i wieża fortu (+1/+2).** Gra nie ma warstw wysokości na powierzchni (bohater nie wchodzi na nic). Mur, po którym się chodzi, to osobny system kolizji i rysowania. Propozycja: wieża i hala jako **wnętrza** (mapa z `planDomu`, jak piętra domu), mur tylko dekoracja z bramami. Chodzenie po murze – odrzucić albo osobna decyzja później.
- **Kradzież z plecaka / Kikimora przemieszczająca rzeczy.** Dla dzieci frustrujące. Propozycja: na Rodzinnym i Młodym kradzież tylko łupu z ziemi; Kikimora tylko zamienia miejscami dwa sloty, nigdy nie zabiera. Nic nie przepada (nora w pobliżu – zgodnie z zadaniem).
- **Zasłona (przyciemnienie ekranu).** Przy nocy z pkt 12 (85% mroku) może dać czarny ekran. Propozycja: w nocy zasłona tylko zmniejsza zasięg lampy, nie dokłada czerni.
- **Garaże i komórki z OSM.** `build-map` scala stykające się budynki i odrzuca małe bez adresu (< 25 m²), więc pojedyncze komórki często nie istnieją jako osobne bryły. Wejście „komórka” stawiam przy **ścianie dużego budynku od strony podwórka** (wolne miejsce, dojście z chodnika), a nie na konkretnym garażu z OSM.
- **Wnętrze dla każdej krótkiej scenki.** Wejście do wnętrza przeładowuje scenę (kilka sekund na telefonie). Krótkie scenki proponuję **na powierzchni** (trop → mała grupa → finał przy rekwizycie), a wnętrze tylko w wariancie „głębokim” (komórka → wyrwa → jaskinia).

### Jakość OSM poza Polską
- `building:levels`, nazwy i rodzaje budynków są rzadkie; landuse bywa pusty (Kambodża, Meksyk). Dlatego profil miejsca czyta to, co gra **już rysuje** (rodzaj podłoża w `areaKindsAt`, gęstość zabudowy `zabudowa`, linie dróg), a nie tagi OSM. Gdy klimat nieznany – szeroka fantastyczna obsada (chochlik, bandyta, wilk, kopacz, szczur).
- Wykluczenia (szkoła, szpital, świątynia) poza Polską rozpoznajemy po miejscach gry i nazwach – tak jak dziś `przejete.ts`. Ryzyko: nieopisany szpital w Kambodży. Akceptowalne, bo scenka stoi przy drodze, nie w budynku.
- Próbek map: są Lublin (z Nałęczowem i Miłocinem), Kraków, Warszawa, Zakopane, Berlin, Barcelona, Madryt, Singapur i inne. **Ryga, Acapulco, Kambodża – brak**; trzeba je wyciąć workflow „World map sample” (GitHub Actions).

### Telefon
- Krótkie scenki: planowane z wyprzedzeniem w kratkach 250 m, zapamiętane; stwory powstają dopiero < 220 m od bohatera (jak łowiska), znikają poza wzrokiem. Budżet: wspólny limit żywych stworów z łowiskami (`pobliskieMax`) + nowy limit „aktywnych scenek” (propozycja 3).
- Nowe gatunki: klatki chibi liczone w workerach, ale każdy nowy wygląd w kadrze to ok. 8 kierunków × kilka póz przy pierwszym spotkaniu. Limit „najwyżej 4 nowe gatunki w kadrze naraz” i prefetch tylko gatunków z profilu okolicy.
- Moduły sztuczek: rysunki na jednej wspólnej warstwie Graphics (jak `OprawaWalki`), limit efektów (jak `LIMIT_EFEKTOW` u smoków).
- Każdy etap: pomiar fps (fpslog + `browser-profil.mjs`) w centrum, w lesie i po wyjściu z lochu względem obecnej wersji.

### Weryfikacja Miłocina (dane OSM)
Miłocin (gm. Jastków, 22,314 / 51,271) leży **na mapie Lublina** (6,9 km od środka koła Nałęczowa). W promieniu 1,8 km jest **1785 budynków** (z budynkami gospodarczymi), 12 odcinków drogi `secondary`, kolej z przystankiem Miłocin Lubelski. To długa ulicówka, nie odosobnione skupisko 10–30 domów. Wniosek: oba układy z atlasu są możliwe tylko jako **fragmenty** osady przy bocznych ulicach, z kryterium „10–30 domów mieszkalnych” (≥ 50 m², nie szopy), a mur nie może przeciąć drogi wojewódzkiej ani torów. Czy drogi 830/secondary biegną przez środek zaznaczonych miejsc – do sprawdzenia rysunkiem na mapie gry na początku etapu 6.

## 2. Plan etapów 1–6

S = do 1 dnia, M = 2–4 dni, L = tydzień, XL = ponad tydzień (orientacyjnie, praca agenta z testami i zrzutami).

### Etap 1 – gęstość akcji na obecnych stworach (L)
- `profilMiejsca` (M) – wspólny dla wszystkich dalszych etapów.
- Generator punktów akcji przy drogach pieszych (M): kratka 250 m, kandydaci = podwórko przy ścianie budynku od ulicy (miasto), punkt przy drodze (wieś), trop przy ścieżce (poza zabudową); wykluczenia jak w `przejete.ts` + miejsca pamięci + neutralny pas wzdłuż dróg `major`/tranzytowych i torów.
- 6–8 scenek z katalogu (M): 02 zaplecze pawilonu (bandyci), 04 studzienka (glut jako szczury – do czasu szczura), 05 komórki (chochliki), 06 róg osiedla (bandyci), 09 zagroda (chochliki), 10 sad (chochliki), 13 miedza (wilki), 16 nora na skraju lasu (wilk/warg). Każda: trop widoczny z drogi → mała grupa 2–4 + elitka → finał przy rekwizycie, nagroda raz na cykl miejsca (dzień logowania).
- Test „minuty do akcji” w Node (M): Lublin centrum, osiedle (np. Czechów), Nałęczów, sztuczna mapa bez POI; Ryga po wycięciu próbki. Raport: każda próbka > 60 s z punktem i przyczyną.
- Kartki na tablicach: nowy rodzaj „scenka” (S).

### Etap 2 – bestiariusz jako kolekcja + pierwsza fala (proponuję podział)
- 2a (L): Księga stworów w Kufrze (cień → karta po spotkaniu, region, licznik, odznaka elity), ramka „Nowy w Księdze” w aparacie, opcja „Bez pająków” (Przędziuch, włóczka, zagadka wyłączona, działa w locie), role SZ/WY/ZA/RO jako profile, sztuczki **Sieć, Kradzież, Podział, Kałuża, Mimikra**, stwory **pająk/tkaczka, kopacz, szczur + Szczurzy Król**, trofea z ikonami (zamówienie u grafika).
- 2b (L): fala A (Kominiarz, Rdzawiec, Zębatkowy żuk, Gacek, Dachowiec, Rurowy golem, Skrzyniak), wymiana trofeów i wytwarzanie talizmanów (zasięg lampy – `zasiegLampy` już przyjmuje bonus).

### Etap 3 – dzicz i woda (XL, proponuję 3a/3b)
- 3a: obóz driad (typ siedliska) z dębowcem i starszą driadą, gawra, groble/bagno z bagniakiem, zagroda, suche łowisko; dobór obsady wg biomu w łowiskach; tropienie i wybór „zwykłe łowisko / trop okazowy”; nagroda rośnie z odległością od zabudowy; sztuczki **Odrzut, Wezwanie, Pancerz, Zasłona**.
- 3b: fale B i C; pora dnia i pogoda (bez nakładania mnożników nocy – pytanie 3).
  - **Zrobione 13.12.2026 (TEST):** fala B (gekon cierniowy, jeżozwierz, kamiennik, kozica, szpon stepowy, sęp) + śnieżny wilk; pora dnia i pogoda zmieniają skład nowych grup łowisk (bez mnożnika liczby); trop okazowy przeniesiony z 3a. Fala C (wąż pnączowy, trzcinowy łowca, krab brzegowy, szronowy upiór, gorącznik) przesunięta do **3c** – to inne siedliska (ciepłe zarośla, brzegi, zimne ruiny, gorące źródła).

  - **Zrobione 13.12.2026 (TEST), etap 3c:** fala C – wąż pnączowy i trzcinowy łowca w ciepłym wilgotnym pasie (tropiki + Azja/Afryka/Ameryka Łacińska), krab brzegowy tylko nad morzem (mapy świata rozpoznają „ocean”), szronowy upiór w zimnych kryptach i jaskiniach (północ albo zima), gorącznik głęboko w jaskiniach i kopalniach; szadź po stożku szronu.

### Etap 4 – legendy (M–L)
Wspólna „próba znaków” (rozszerzony etap `badanie`), Borowy, Baba Wodna, Południca (temperatura z prognozy > 25 °C), Licho; sztuczka **Klątwa** z ikoną stanu przy portrecie. Reszta legend jako lista.

  - **Zrobione 13.12.2026 (TEST), etap 4:** Borowy, Baba Wodna, Południca (upał > 25 °C w południe), Licho (noc) – tylko w Polsce, rzadko przy łowiskach; wspólna „próba znaków” (trzy znaki przy rozwidleniu, jeden pasuje do wskazówki): dobry znak = spokojne spotkanie i nagroda bez walki, zły = walka; Klątwa (udar/pech) z ikoną przy portrecie; nagroda raz dziennie na miejsce.

### Etap 5 – wielopoziomowe podziemia (L)
Wyrwa w piwnicy domu → jaskinia −1…−5 (id jaskini z id wejścia), skrót od środka, powrót z pełnym kadrem (test wyjścia jak po błędzie z katakumbami 05.12). „Zapis na −3” – patrz pytanie 6.

  - **Zrobione 13.12.2026 (TEST), etap 5:** w piwnicy części zajętych domów (60 %) wyrwa w podłodze → jaskinia pod domem na 2–4 poziomy (−2…−5), ta sama dla tego domu tego dnia, trudność rośnie z głębokością, na najgłębszym skrzynia ze strażnikiem; na −3 stary szyb z drabiną – użyty od środka odblokowuje skrót na ten dzień (od drzwi domu „Szybem na −3”), pozycja pod ziemią się nie zapisuje (wejście zostaje na powierzchni). Wyjście szybem sprawdzone pełnym kadrem powierzchni.

### Etap 6 – forty (XL)
Generator skupisk (domy ≥ 50 m², grupowanie po odległości i drogach lokalnych), obwód poza domami, bramy na styku ulic, odrzucenie gdy w obwodzie jest szkoła/szpital/miejsce pamięci/wojsko lub gdy mur tnie drogę tranzytową/tory; świątynia neutralna; brak fortu w promieniu od domu; wyzwolenie na cykl. Wieża/hala jako wnętrza, mur bez chodzenia (patrz wyżej). Pilotaż: oba fragmenty Miłocina.

### Kolejność i zależności
`profilMiejsca` (1) → scenki (1) → role + sztuczki (2a) → siedliska dziczy (3a) → legendy (4, potrzebują profilu kulturowego i próby) → podziemia (5, niezależne – można przesunąć przed 3) → forty (6, korzystają z siedlisk i wnętrz). Najmniejszy grywalny pilotaż: **etap 1 na Lublinie** (osiedle + Nałęczów) z obecnymi stworami.

## 3. Testy odbioru (propozycja)
- **Minuta do akcji**: skrypt Node z trasami (Lublin centrum, osiedle, Nałęczów, mapa bez POI, Ryga); prędkość marszu z `PLAYER.speed`; czas = długość drogi pieszej do najbliższego tropu/wejścia widocznego z trasy + 5 s na podpowiedź; próg 60 s; raport z punktem i przyczyną.
- **Bezpieczny odwrót**: test przeglądarkowy – elita/legenda w rdzeniu, bohater wycofuje się na trakt; stwór porzuca pościg przed granicą neutralnego pasa (także nocą i w deszczu); dla każdej scenki sprawdzenie, że z punktu walki są dwie drogi wyjścia (flood fill jak `reachesFar`).
- **Przejazd obok fortu**: każda linia `major`/`medium` i tor przecinające obwód kandydata = kandydat odrzucony; test: wszystkie odcinki takich linii w promieniu fortu pozostają przechodnie (`isBlocked` false) i poza zasięgiem aktywacji warty.
- **Bramy**: test szczelin – flood fill przez bramę ma przejść, przez mur nie.
- **Sztuczki**: dla każdej – zapowiedź widoczna (rysunek przed efektem), kontra wręcz i z dystansu, żywioł działa, limit ataków zachowany.
- **Wydajność**: fpslog i profil w centrum, lesie, po wyjściu z lochu – porównanie z obecną wersją na tej samej maszynie.

## 4. Pytania do właściciela
1. **Krasnoludy (Klan Żarowych Trybów)** – wchodzą do biblii świata? Biblia ich nie zna.
2. **Maszyny „zasilane arkionem” w forcie** przed KNOWS_COMET – propozycja: „ciepłe maszyny / piece na ciepły kamień”, słowo „arkion” dopiero z wiedzą KNOWS_MINERAL.
3. **Noc**: zostają wartości z TEST (1,70× zwierząt) czy atlasowe +20–30%? Nie nakładam obu.
4. **Forty**: promień bez fortów wokół domu (propozycja 3 km) i długość cyklu wyzwolenia (propozycja: do następnego logowania, jak przejęte domy, albo 24 h).
5. **Zapowiedzi na ziemi**: od Przygody są dziś wyłączone (Twoja decyzja z 28.11). Propozycja: zwykłe ciosy jak teraz (poza), **ataki specjalne zawsze ze znakiem na ziemi** na każdym poziomie trudności. Zgoda?
6. **„Zapis na −3”** a zakaz zmian w zapisie postaci: propozycja – nie zapisujemy pozycji pod ziemią, tylko **odblokowany skrót/punkt powrotu na −3** w danych postaci (jak flagi), wejście z powierzchni prowadzi wtedy od razu na −3.
7. **„tix”** – w grze nie ma takiej waluty. To nowa waluta (jaka, do czego?) czy chodzi o złoto?
8. **Kradzież z plecaka** na Rodzinnym/Młodym – tylko z ziemi (propozycja wyżej)?
9. **Chodzenie po murach fortu** – odpuszczamy na rzecz wnętrz wieży/hali?
10. **Skala listy stworów** – akceptujesz fale po 6–10 gatunków i przesunięcie listy D/E na później?

## 5. Decyzje właściciela (13.12.2026)
1. Krasnoludy wchodzą do świata – opis dodany do `docs/swiat-dla-autora.md` (sekcja 4). Ich maszyny to „ciepłe maszyny”.
2. Noc: zostają wartości z TEST (pkt 12 worka), atlasowe +20–30% odrzucone.
3. Forty: brak fortu w promieniu 3 km od domu gracza. Długość cyklu wyzwolenia – propozycja: do następnego logowania (jak przejęte domy).
4. Stwory rysuję sam, kodem (ten sam generator co bohater), wzorując się na makietach z PDF.
5. Atak specjalny bez znaku na ziemi i bez strzałek: zapowiedź na samym stworze – poza, kumulacja energii, lekka czerwona mgiełka wokół niego. Gracz ma się odsunąć i nauczyć ruchu stwora. Zwykłe ciosy bez zmian.
6. Poziomy trudności to Rodzinny, Normalny i Hardkor (Młody istnieje w kodzie tylko dla starszych postaci).
7. Kradzież: stwory nigdy nie kradną z plecaka – tylko łup leżący na ziemi.
8. Mury fortu: chodzenie po murze tak, jako osobny poziom narysowany jak piwnica, ale tłem jest obraz fortu z góry (zdjęcie powierzchni).
9. Gatunki ze świata (lista D) wchodzą; legendy poza czterema polskimi odłożone – oznaczone w worku (pkt 11).
10. „tix” – nie wiadomo, skąd; nie budujemy tej waluty, trofea wymieniamy na złoto.
