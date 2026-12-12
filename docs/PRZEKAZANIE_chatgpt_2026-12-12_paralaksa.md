## 12.12.2026 — TEST, paralaksa względem gracza, dymki i ślady

- Rzezba i KameraTerenu deformują wspólną siatkę wierzchołków w ramach rysowania tekstur mapy przez Phaser WebGL. Usunąłem pełnoekranowy filtr i jego mgłę wysokościową. Odkrywanie mapy i noc nadal działają jako osobne warstwy. Ta sama projekcja służy obiektom, celom i obsłudze dotyku. Skala przy graczu wynosi 1. Nie zmieniałem wysokości, kolizji ani tempa marszu.
- Przełącznik Efekt gór pozostaje w menu. W podglądach makieta=rury i makieta=kasprowy można wymusić paralaksa=1 albo paralaksa=0 bez zapisywania ustawień.
- comicBurst, Slime, Player i GameScene trzymają animację pudła, trafienia i ran w lokalnych osiach ekranu. GameScene i sladyStop przy pokryciu śniegiem od 65% wyłączają trawę na butach i kurz. Ślad zależy od miejscowego śniegu i obrotu kamery.
- Kompilację TEST, browser-wysokosci i chód na Kasprowym sprawdziłem w Chromium. Test obejmuje cztery kierunki kamery, dymki, HP, drzewa, domy, ślady, skalę i odwracalność współrzędnych. Porównanie w jednej sesji przy 1536 × 684 nie wykazało stałego spadku płynności. Do oceny na fizycznym telefonie. Bez zmian bazy i wersji produkcyjnej.
