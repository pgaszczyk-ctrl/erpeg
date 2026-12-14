# Widok 3D na TEST

**14 grudnia 2026. Eksperyment zamrożony na TEST.** Stare linki z `widok=3d` otwierają klasyczną grę. Za ponowną aktywację odpowiada `dostep.ts`. Poniżej opis zachowanego eksperymentu.

Wersja z 13 grudnia 2026. Parametr `widok=3d` przełącza powierzchnię, a `fps3d=1` pokazuje licznik klatek. W budynkach i podziemiach działa dotychczasowy widok.

- Makieta `?makieta=rury&widok=3d&fps3d=1` uruchamia spacer bez konta. Po lewej jest piwnica. Na wprost stoi bandyta. Podejście na 11 m uruchamia spotkanie. W zwykłej sesji moduł `rury.js` nie dodaje tych obiektów.
- Do zimowej próby dopisz `&pogoda=snieg&snieg=26&pora=zima`. Samo `snieg` ustala grubość pokrywy. Opady i mgłę wyświetla `sky.js`.
- Lupa zmienia odległość kamery, przeciąganie obraca, dwa palce przybliżają. Przy ścianach sprawdź, czy widać bohatera po pełnym obrocie. Zwykły atak przełącza cztery animacje. Ruch specjalny zależy od umiejętności.
- Dodatkowi przechodnie są dekoracją. Postacie związane z zadaniami i interakcje należą do gry.

Po kompilacji TEST uruchom w Chromium `node scripts/tests/browser-widok3d.mjs` i `node scripts/tests/browser-widok3d-loch.mjs`. Osobno zmierz płynność na fizycznym telefonie w poziomie.
