# Quizy UML beta — katalog i edycja

Panel zaczyna pracę od katalogu. Zawiera miejskie szablony z `src/content/questy/`, zadania lokalne z adminowego przeglądu misji, prolog „Nabór do straży” oraz ostatni szkic dla każdego projektu. Katalog rozdziela trzy grupy. Kategoria projektu jest zapisywana w `editor.category`. Historia poprzednich zapisów pozostaje dostępna w „Zapisane questy”.

Wybranie zadania otwiera jego szkic albo tworzy roboczą reprezentację misji z gry. Dla misji z gry `editor.source` przechowuje oryginalną definicję. Niektóre mechaniki źródłowe, np. szczegóły rozstrzygnięcia zagadki lub układanki, wymagają późniejszego mapowania przez programistę, więc zapis szkicu nie aktualizuje oryginału. Edytor pokazuje nazwy czynności, warunków, kroków i przedmiotów. Identyfikatory są widoczne w eksporcie JSON.

Migracja [quizy-uml-kategorie.sql](sql/quizy-uml-kategorie.sql) dodaje kategorię do istniejącej listy szkiców. Dla starszych zapisów bez kategorii interfejs korzysta z kategorii questa źródłowego albo pokazuje szkic w grupie lokalnej.
