# Mosty i przejazdy przez budynki na mapie świata · Claude

| | |
|---|---|
| Gałąź | `claude/wizardly-cerf-6zfu38` |
| SHA kodu | `251641388d0bdb51a08cfa7710dc00d263a00404` |
| Baza i wspólny przodek | `4cecadda98cf103095ddd2cbb55b11352e4b8f75` (1.155, dołączona zwykłym scaleniem; 0 za bazą) |
| Rozmiar | 8 plików względem bazy. `git diff --check` czysty |
| **Stan** | **GOTOWE DO SCALENIA.** Właściciel: wydaje dopiero integrator, tej gałęzi nie wdrażano |

## Dla gracza
- Most w Maracaibo (Puente General Rafael Urdaneta) da się przejść. Pylony i bramki opłat były rysowane jako domy i zamykały drogę.
- Ta sama reguła działa na całym świecie: droga, która biegnie przez budynek, jest drożna.

## Technicznie
- `src/map/przejazdy.ts` (nowy): szuka obrysów przeciętych co najmniej na 3 m osią jezdni albo dowolnego mostu.
- Obrys bez adresu pod mostem lub z warstwą OSM ≥ 1 to konstrukcja i znika z mapy, razem z połówką z sąsiedniego kafla (`RawTile.nadDroga`).
- Pozostałe domy zostają, a `Building.przejazdy` otwiera w nich tylko pas wzdłuż drogi (`CityMap.isBlocked`).
- Bez nazw miast, krajów i identyfikatorów OSM. Mapa Lublina i miasteczek stacyjnych bez zmian.

## Zależności i konflikty
- Bez zależności. Wspólne pliki: `src/map/world.ts`, `src/map/CityMap.ts` (krotka `b` ma ósme, opcjonalne pole), `CLAUDE.md`.

## SQL, zapisy, wpływ na resztę
- Bez SQL, bez zmian w bazie i w formacie zapisu. Powrót do 1.155 jest bezpieczny.
- Kilka budynków na miasto znika z listy, więc zajęte domy, forty lub wejścia losowane z sąsiedztwa mogą tam wypaść inaczej niż w 1.155. W okresie mieszanym dwóch graczy z różnymi wersjami może to zobaczyć.
- Liczby budynków przed i po (promień 900 m, pomiar na bazie 1.154): Kraków 6070 → 6070, Warszawa 1590 → 1589, Berlin 2577 → 2573, Madryt 11704 → 11703, Szczecin 3823 → 3821, Singapur 2981 → 2977.

## Testy z 23.12.2026 (Node 22.24, po scaleniu z 1.155)
| Polecenie | Wynik |
|---|---|
| `npm run build` | OK, potem jeszcze raz `tsc --noEmit` i `vite build` na końcowym kodzie |
| `budynki-na-drodze.mjs` (nowy) | PASS: prawdziwe kafle Maracaibo, próbki Madrytu i Krakowa |
| `sektory.mjs`, `world-identity.mjs`, `brod.mjs` | PASS |
| `world-platform.mjs` | PASS po poprawce testu. W czystym 1.155 pada (brak `sektory.ts` na liście i `extent` w atrapie) |
| Gra w Chromium na prawdziwych kaflach, atrapa serwera | Bohater przeszedł przez miejsce dawnego „domu” (dł. −71.5904): 1280×720, 844×390, 390×844 |

## Niesprawdzone i uwagi
- Fizyczny telefon i płynność na nim. Drużyna na moście.
- `road-surfaces.mjs` nie uruchomiono: brak modułu `@napi-rs/canvas` w środowisku.
- `ucieczka-chochliki.mjs` pada (23 zamiast 24, 3 na 3 próby) tak samo w czystym 1.155. Nie wynika z tej zmiany, do sprawdzenia przez autora 1.155.
- Drewniany pomost na tym moście to osobna sprawa (`stylMostu`), bez decyzji właściciela.
