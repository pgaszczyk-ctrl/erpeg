# TEST · 14 grudnia 2026 · Postać i świat w 2,5D

Kontynuacja prac z [opisu ruchu i walki](2026-12-14-ruch-2-5d.md). Pełny widok 3D nadal jest zamrożony. Bez zmian w produkcji, danych graczy, parametrach ataku i kolizjach.

- W src/chibi ludzik ugina kolana i łokcie, przenosi ciężar, porusza głową. Gracz ma osiem faz marszu i biegu, a w czasie dogrywania klatek korzysta z dostępnych póz. Celowanie i walka mają oddzielne animacje. Połączono z 6e9ae42, w tym z przysiadem, chwytem dwuręcznym i wariantami włosów.
- W src/ui/rekrutMenu.ts większy portret bez czapki, mruganie i oddech, obrót, losowanie wyglądu i podgląd chodu. Ten sam fryzId trafia do rysownika. Na TEST kreator pozostaje podglądem.
- W src/gen/pobocza.ts brzegi drogi zależą od współrzędnych świata. Modyfikowana jest kopia podłoża do rysowania, przed śniegiem. W src/sladyStop.ts dodano efekty kroku zależne od pory roku i nawierzchni. W src/walka/oprawa.ts zmieniono smugi i efekty trafień.
- W src/map/miniatury.ts Zamek Lubelski ma cztery ustawienia kamery, a złoża żelaza sześć wariantów. Oba obiekty mają też wersje zimowe. Rysunki na mapie są generowane lokalnie. Inne zabytki oraz ikony w plecaku zachowują dotychczasowe źródła.
- Weryfikacja obejmuje npm run build, Vite TEST, scripts/tests/zywy-swiat.mjs, choreografia.mjs i celowanie-reczne.mjs. Sprawdzone w Chromium w trakcie prac także kreator, wydobycie i ruch z walką, w tym 390 × 844. Do oceny na sprzęcie pozostaje płynność na fizycznym telefonie.

Podgląd przez /test/?lang=pl#nowa oraz /test/?makieta=rury&pora=zima&pogoda=snieg&snieg=26&lang=pl.
