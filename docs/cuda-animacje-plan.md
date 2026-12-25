# Plan: animacje wszystkich cudów świata, Księga wspomnień i biom z satelity

Właściciel, 24.12.2026: „Wygląda rewelacyjnie. Zrób podobne dla pozostałych miejsc. Po pierwszym podejściu zapisuj taką animację i pozwól na jej odtworzenie z księgi wspomnień. Zaplanuj pracę, rozpocznij dziś po północy.” oraz „najpierw powinniśmy patrzeć na satelitę żeby określić biom danego miejsca a dopiero potem OpenStreetMap?”

Gałąź `claude/confident-archimedes-3fjlok`, **bez publikacji** (test i produkcja nietknięte, scala później GPT). Baza tylko do odczytu; żadnego SQL bez zgody właściciela. Każdy etap: sprawdzony, osobny commit i push, więc można przerwać w dowolnym miejscu.

## Stan 25.12.2026: etapy 1–6 zrobione na gałęzi
252 z 252 miejsc ma widok (30 wodospadów, 222 pozostałe), Księga wspomnień działa, 30 cudów stoi też w świecie gry (budowle na prawdziwych obrysach OSM). Nic nie jest opublikowane.

Miejsca, które wyglądają dobrze, ale trudno je poznać bez podpisu (warto dać im kiedyś własny rysunek): Giewont, Rysy, Olimp, Ben Nevis, Džabal Tubkal, Hua Shan, Roraima, Głowa Cukru, Fitz Roy, Torres del Paine, Aconcagua, Triglav, Hverfjall, Teide, Aso, Kilauea, Tongariro, Verdon, Tara, Vikos, Samaria, Colca, Wadi Mudżib, Kings Canyon, przełom Dunajca, Zion, Spitzkoppe, Dolina Księżycowa, Nā Pali, Cabo da Roca, Beppu, lodowiec Franciszka Józefa.

Czego nie sprawdzono: prawdziwy telefon; w świecie gry obejrzano na zrzutach 20 z 29 dużych obiektów.

## Stan wyjściowy
- 252 cuda, 13 rodzajów. Animację „Popatrz w górę” ma 29 wodospadów (bez Dettifoss). Zostają 223 miejsca.
- Dziś „już widziane” pamięta tylko urządzenie (localStorage `exp-widok:<id>`), a Księga nie umie odtworzyć widoku.

## Etap 1. Zasada rysowania całego świata: najpierw satelita, potem OSM
Właściciel, 24.12.2026: „Chciałbym taką zasadę dla całego świata, żeby tak wyglądała procedura rysowania. Najpierw satelita, potem osm.” To zasada ogólna, nie tylko dla cudów i tropików.

### Kolejność warstw (każde pytanie ma jedno źródło)
1. **Co tu rośnie i jaki jest klimat** → ekoregion (846 regionów świata) i strefa klimatyczna. Decyduje o gatunkach drzew, traw i krzewów, nigdy o tym, CZY rośnie las.
2. **Co pokrywa ziemię** → satelita: las, krzewy, trawa, mech, goła ziemia, śnieg, mokradło, pole, miasto.
3. **Jakiego koloru jest ziemia** → prawdziwy kolor ze zdjęcia satelitarnego, sprowadzony do palety gry (kolorowe góry Islandii, czerwona Australia, czarna lawa).
4. **Wysokość i nachylenie** → już mamy: piętra roślinności, połoniny, piargi.
5. **OSM na wierzch** → woda, drogi, budynki i konkretne obszary (las, pole, piasek, skała, plaża). Granica parku lub rezerwatu nie maluje niczego.
6. **Pora roku, pogoda i śnieg** → już mamy.

Wyjątki: w miastach i przy brzegu morza OSM wygrywa z satelitą; własne mapy Lublina i miasteczek bez zmian. Kolizje, drogi i stare zapisy bez zmian.

### Źródła
| Źródło | Co daje | Dokładność | Licencja | Stan |
|---|---|---|---|---|
| `landcover` w mapie gry | 7 rodzajów pokrycia | ok. 80 m | już w grze | działa, od tego zaczynamy |
| ESA WorldCover 2021 | 11 rodzajów, w tym mech i porosty, mokradła, namorzyny | 10 m | CC BY 4.0 | sprawdzone, da się pobierać |
| RESOLVE Ecoregions 2017 | 846 ekoregionów | granice obszarów | CC BY 4.0 (pole w pliku) | sprawdzone, pobrane |
| Köppen–Geiger (Beck 2023) | 30 stref klimatu | 1 km | CC BY 4.0, potwierdzić przy pliku | adres dopuszczony, ale strona nie oddaje pliku automatom (kod 202, pusto); nie obchodzić. Nie jest konieczne: gatunki daje ekoregion, a piętra wysokość |
| Sentinel-2 cloudless **2016** (EOX) | prawdziwy kolor | 10 m | CC BY 4.0; **nowsze roczniki tylko niekomercyjnie, nie używać** | adres dopuszczony 24.12.2026, sprawdzone. Warstwa `s2cloudless_3857` (bez roku w nazwie = 2016), adres `…/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg`. Tylko do przygotowania danych: gra nie może pytać cudzego serwera przy każdym graczu |

Nowe źródła trzeba podpisać w grze i na stronie, jak OSM i pogodę.

### Pomiar 24.12.2026
Pod 252 cudami (`scripts/tests/biom-spis.ts`): satelita mówi, co tam jest, w 232 miejscach; OSM w 82, w 93 zna tylko granicę parku lub rezerwatu, w 77 nic.

| Miejsce | OSM | WorldCover (4 km wokół) | Ekoregion |
|---|---|---|---|
| Landmannalaugar | rezerwat | goła 57%, mech 36%, trawa 7% | Iceland boreal birch forests and alpine tundra |
| środek Islandii | goła skała | goła 89%, mech 7%, trawa 4% | jw. |
| Azory, Furnas | nic | drzewa 68%, trawa 21%, woda 7% | Azores temperate mixed forests |
| Azory, Lagoa do Fogo | nic | drzewa 77%, trawa 16%, woda 6% | jw. |
| Tarnica | trawa | drzewa 71%, trawa 29% | Carpathian montane forests |
| dolina Wetliny | las | drzewa 95%, trawa 4% | jw. |

Wnioski: (a) żadne źródło nie wystarcza samo: ekoregion środka Islandii mówi „lasy brzozowe”, a satelita widzi gołą ziemię; (b) szeroka klasa biomu też myli: Bieszczady są tam „iglaste”, a rosną głównie buki, więc gatunki przypisujemy do ekoregionu własną tabelą, a nie z nazwy klasy.

### Wykonanie
1. Reguła warstw na istniejącym `landcover` dla całego świata (uogólnić `src/map/dzungla.ts`); nowe rodzaje podłoża: mech, tundra, czarna i kolorowa ziemia, step, sawanna.
2. Ekoregiony jako mały plik w grze + tabela gatunków; zastępują zgadywanie z szerokości geograficznej.
3. Kolor ziemi ze zdjęć, średni kolor gołej ziemi, trawy i lasu na ekoregion i kratkę, zapisany jako mały plik w grze; zdjęcia są ciemne, więc trzeba je rozjaśnić do palety gry.
4. WorldCover 10 m: próba na wycinkach. Własna kopia dla całego świata trafiłaby do magazynu mapy właściciela – **dopiero po jego zgodzie**.
Sprawdzenie: przed/po dla Islandii, Azorów, Bieszczad, sawanny, pustyni, tajgi, stepu, Alp, wybrzeża i miasta; czas ładowania kafelka; testy dzungla, siedliska, cuda-swiata, road-surfaces.

## Etap 2. Wspólny silnik widoku i Księga wspomnień
- `widokWodospadu` → ogólna scena: niebo (pora dnia), dal, główny motyw, pierwszy plan, bohater od tyłu, kamera z góry → za plecy → w górę → kadr z podpisem. Motyw podaje własny ruch kamery (w głąb kanionu patrzy się w dół, nie w górę).
- Zapis: widok należy do postaci, nie do urządzenia. Zdobyty cud (`session.flagi['cud:<id>']`, już w zapisie i znany serwerowi) = wspomnienie. Bez nowego pola, więc bez dodatkowej zmiany na serwerze. Zapisujemy przepis na scenę, nie film: odtworzenie jest ostre na każdym ekranie i nic nie waży.
- Kufer → Księga: „Księga wspomnień” z miniaturami zdobytych miejsc i ▶ (kiedy zdobyte, kraj). Niezdobyte zostają zasłonięte. Działa też dla miejsc zdobytych wcześniej i z dala od nich.
- Pierwsze dojście: samo się włącza (nie w walce, nie w rozmowie), potem AKCJA „Popatrz”.

## Etap 3. Miejsca, które pokaże prawdziwa rzeźba terenu (do 134)
Góry 28, wulkany 24, kaniony 20, lodowce i fiordy 11, jeziora 17, pustynie 14, wybrzeża 20. Widok liczony z prawdziwych wysokości, których gra już używa, z kolorami biomu z etapu 1: Matterhorn ma wyglądać jak Matterhorn. Dodatki: dym i lawa, śnieg, lód, fale, wydmy, odbicie w wodzie.
Najpierw próba: Matterhorn, Wielki Kanion, Fudżi, Morskie Oko lub inne jezioro, Sossusvlei. Gdy z danych wysokości nie da się rozpoznać miejsca (wąskie iglice, klify), przechodzi do etapu 4.

## Etap 4. Miejsca z własnym rysunkiem (88 + to, co odpadnie z etapu 3)
Skały 24, jaskinie 12, gejzery 10, lasy i drzewa 12, dzieła ludzi 30. Rodziny kształtów z parametrami (łuk skalny, iglica, kolumny bazaltowe, sala jaskini, słup wody, olbrzymie drzewo, piramida, wieża, świątynia…), a najbardziej znane dostają własną sylwetkę. Miejsca święte: tylko widok z zewnątrz.

## Etap 5. Duże cuda w samym świecie (zrobione)
Budowle stoją na swoich prawdziwych obrysach z OSM, w rzucie gry i w skali mapy (1 m = 1,92 px), razem z kolizją i cieniem. Pod wieżą Eiffla i między kolumnami da się chodzić, najwyższe giną w chmurach. Przy pierwszym podejściu kamera odjeżdża od bohatera, a potem otwiera się „Popatrz” od tej strony, z której przyszedł.
Kolejność po zmianie modelu: `osm-obrysy.mjs` → `teren.mjs <id>` → `strony.mjs <id>` (wszystkie w scripts/widoki).
Bez obrysu w OSM, więc w skali do postaci: Chrystus w Rio, Stonehenge, moai, Delicate Arch, baobaby, Old Man of Storr, Szamanka na Bajkale, wrak Navagio, wyspy Uros, żółwie, Dłoń Pustyni, góry lodowe.
Znane braki: miasteczko pod Mont-Saint-Michel to zwykłe domy z gry; tło w „Popatrz” jest zawsze z jednego punktu, obraca się tylko budowla.

## Etap 6. Sprawdzenie i raport
Plansza wszystkich 252 kadrów do obejrzenia przez właściciela, test w przeglądarce (komputer, telefon, PL/EN, odtwarzanie z Księgi, ograniczony ruch), tsc, pełna budowa, dotychczasowe testy, CLAUDE.md i docs/PRZEKAZANIE_chatgpt.md. Uczciwa lista miejsc, które jeszcze nie są rozpoznawalne.
