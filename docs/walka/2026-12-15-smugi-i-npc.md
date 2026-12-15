# TEST · 15 grudnia 2026 · Cięcia mieczem i widoczność postaci

- W `src/chibi/choreografia.ts` i `rysownik.ts` ostrze wyznacza ciągły tor między pozami. `LudzikChibi.ts` próbkuje go już przy pierwszym zwykłym cięciu i uwzględnia kierunek kamery. `src/walka/oprawa.ts` rysuje zwężający się ślad przed i za postacią. Na śniegu pomaga ciemna krawędź. Ślad wygasa przez 265 ms. Zasięg, obrażenia i odstępy między atakami pozostały bez zmian.
- W `LudzikChibi.ts` ostatnia wyświetlana klatka bohatera pozostaje w użyciu do czasu podmiany. Wcześniej po ośmiu sekundach od startu brak gotowej pozy mógł przywrócić stary wygląd strażnika. W `chibi.worker.ts` nieudane zlecenie zwalnia miejsce w kolejce.
- W `src/chibi/LudzieChibi.ts` pierwsza klatka mieszkańca ma wyższy priorytet. Postać źródłowa znika dopiero po uzyskaniu zastępstwa. Nocne ograniczenie ruchu oraz dobór ulic pozostały bez zmian.

## Sprawdzenie

Po zbudowaniu wersji TEST (`VITE_TEST=1 npx vite build`) z mapą Lublina uruchom `node scripts/tests/browser-ciecie.mjs` z zainstalowanymi Playwright i Chromium. Można wskazać plik przeglądarki przez BROWSER_EXECUTABLE i katalog wersji przez TEST_DIST.

W Chromium sprawdzono Rury w śniegu, pierwszy poziom, cztery kierunki i cztery szybkie zmiany broni w pionie i poziomie. Test kontroluje też widoczność dodatkowego NPC przed i po przygotowaniu klatki. Osobno w dziennej próbie na mapie Lublina widać było jednocześnie dwoje przechodniów z wygenerowanymi sylwetkami. Przeszły też browser-ruch-walka, choreografia, zywy-swiat i celowanie-reczne. Wymaga obserwacji na fizycznym telefonie. Nie odtworzono osobno podmiany bohatera na starszą kobietę.
