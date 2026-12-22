# L02 · Wycinki do testów portów

© OpenStreetMap contributors, ODbL 1.0, https://www.openstreetmap.org/copyright

Wycinki z danych Geofabrik do L01, grudzień 2026. Pliki pl.geojsonseq.gz i mt.geojsonseq.gz to źródła poniższych map. Geometria wyrobisk i schodów pozostaje w public/lotniska/0.json i 1.json. Rejestr w src/porty/porty.json przechowuje środkowe punkty schodów przeliczone przez origin z każdego planu. Współrzędne przelicza aktywna mapa. Identyfikator p01 lub p02 jest trwały w zapisie gracza.

```sh
node scripts/build-map.mjs --src scripts/lotniska/pl.geojsonseq.gz --out public/lotniska/port-0.json --bbox 22.681,51.225,22.751,51.252
node scripts/build-map.mjs --src scripts/lotniska/mt.geojsonseq.gz --out public/lotniska/port-1.json --bbox 14.451,35.826,14.515,35.870
```

Skrypt tworzy mapy pilotażowe, 383 i 1207 budynków. Główny generator świata pozostaje bez zmian. W wersji 1.143 dostęp do dwóch portów zapewnia zadanie F07.

## L08 · Pełne obrysy i wyjście do miasta

Generator pracuje na kompletnym wycinku OSM dla jednego portu z katalogu. Zestawia kod ICAO z polem `ident`. Wymaga zamkniętego wielokąta `aeroway=aerodrome` w całości na mapie, pasa i publicznego dojścia. Wycinek powinien zawierać także otoczenie, drogi, dostęp pieszy, ograniczenia wjazdu, bariery, budynki, wodę, kolej, obiekty chronione oraz infrastrukturę lotniska. Nie da się zweryfikować kompletności tych warstw z samego punktu katalogowego. Dane trzeba przygotować przed budowaniem gry.

Po przygotowaniu obu kompaktowych map poleceniami z sekcji L02 odtworzenie sprawdzonych planów wygląda tak.

```sh
node scripts/lotniska/generuj.mjs scripts/lotniska/pl.geojsonseq.gz lotniska/port-0.json --zapisz
node scripts/lotniska/generuj.mjs scripts/lotniska/mt.geojsonseq.gz lotniska/port-1.json --zapisz
node --test scripts/tests/f07.mjs
```

Dla nowego portu podaj jego wycinek i plik mapy przygotowany przez `scripts/build-map.mjs`, np. `lotniska/port-ICAO.json` względem katalogu public. Bez `--zapisz` program podaje wynik i nie zapisuje zmian. Zapis aktualizuje plan, indeks, drzwi i rejestr portów, zachowując identyfikator portu. Wpisy z mapą powierzchni usuwane są z listy umownych hal. Przy zmianie rzutu gotowego wycinka albo zastępowaniu dawnego dziedzińca osobną mapą należy ponownie sprawdzić stare pozycje zapisane w pikselach.

Generator cofa obrys o 9 m i wycina otwory, przeszkody oraz marginesy bezpieczeństwa. Zostawia obszary o powierzchni co najmniej 1800 m², które mieszczą kolejne wcięcie 9 m. Tarasy powstają co 7 m, najwyżej dziewięć poziomów. Schody biegną od drogi ku wnętrzu wyrobiska. Przed zapisem program sprawdza miejsce na poręcze, odstęp od usług i połączenie z drogą w silniku gry. Brak bezpiecznego zejścia przerywa zapis. To oprawa terenu i wejścia do hali. Nie zmienia zasad ruchu po powierzchni ani wydobycia w lochach.

### Pokrycie i próby

- Pełne plany wygenerowano dla dwóch dostępnych wycinków. Świdnik ma 23 wyrobiska i dwa wejścia, Luqa ma 55 wyrobisk i jedno wejście. W całym rejestrze 3270 portów pozostałe 3268 pozycji nie ma zweryfikowanych obrysów.
- W 1.143 działają mapy fabularne dwóch portów. Płatna sieć i jej serwer są odrębnymi pracami lokalnymi.
