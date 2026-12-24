# Plan: animacje wszystkich cudów świata, Księga wspomnień i biom z satelity

Właściciel, 24.12.2026: „Wygląda rewelacyjnie. Zrób podobne dla pozostałych miejsc. Po pierwszym podejściu zapisuj taką animację i pozwól na jej odtworzenie z księgi wspomnień. Zaplanuj pracę, rozpocznij dziś po północy.” oraz „najpierw powinniśmy patrzeć na satelitę żeby określić biom danego miejsca a dopiero potem OpenStreetMap?”

Gałąź `claude/confident-archimedes-3fjlok`, **bez publikacji** (test i produkcja nietknięte, scala później GPT). Baza tylko do odczytu; żadnego SQL bez zgody właściciela. Każdy etap: sprawdzony, osobny commit i push, więc można przerwać w dowolnym miejscu.

## Stan wyjściowy
- 252 cuda, 13 rodzajów. Animację „Popatrz w górę” ma 29 wodospadów (bez Dettifoss). Zostają 223 miejsca.
- Dziś „już widziane” pamięta tylko urządzenie (localStorage `exp-widok:<id>`), a Księga nie umie odtworzyć widoku.

## Etap 1. Biom: najpierw satelita, potem OSM
Pomiar pod wszystkimi 252 cudami na mapie gry (`scripts/tests/biom-spis.ts`, sam odczyt):

| | satelita (`landcover`) | OSM (`landuse`) |
|---|---|---|
| nie wie nic | 20 | 77 |
| zna tylko granicę parku lub rezerwatu | – | 93 |
| mówi, co tam naprawdę jest | 232 | 82 |

Zasady:
1. Podkład = satelita (forest, grassland, scrub, barren, farmland, glacier, urban_area) + szerokość geograficzna i wysokość (dżungla / sawanna / step / pustynia / tundra / las iglasty).
2. OSM leży na wierzchu tylko tam, gdzie mówi coś konkretnego: woda, drogi, budynki, las, pole, piasek, skała, mokradło, plaża.
3. Granica parku narodowego i rezerwatu to nie biom: nie maluje trawnika ani parku miejskiego na podkładzie.
4. Wyjątki: miasta i wsie (satelita ma ok. 80 m dokładności, OSM wygrywa), brzeg morza (tam satelita ma luki: 20 miejsc), małe skały i polany z OSM. Satelita też się myli (Angkor = „pole”), więc konkretny obszar OSM zawsze wygrywa.
5. Mapa Lublina i miasteczek (własne pliki, bogaty OSM) bez zmian. Kolizje, drogi i stare zapisy bez zmian.
6. Uogólnić `src/map/dzungla.ts` na cały świat; z biomu korzystają podłoże, drzewa, łowiska i siedliska.
Sprawdzenie: te same miejsca przed/po (sawanna, pustynia, tundra, step, tajga, Alpy, Polska, miasto), czas ładowania kafelka, testy dzungla/siedliska/cuda-swiata/road-surfaces.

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

## Etap 5. Dettifoss i duże obiekty w samym świecie
Tam, gdzie mapa nie pokazuje nic (skały, drzewa, gejzery, budowle), duży rysunek w terenie jak przy wodospadach. Dopiero po animacjach.

## Etap 6. Sprawdzenie i raport
Plansza wszystkich 252 kadrów do obejrzenia przez właściciela, test w przeglądarce (komputer, telefon, PL/EN, odtwarzanie z Księgi, ograniczony ruch), tsc, pełna budowa, dotychczasowe testy, CLAUDE.md i docs/PRZEKAZANIE_chatgpt.md. Uczciwa lista miejsc, które jeszcze nie są rozpoznawalne.
