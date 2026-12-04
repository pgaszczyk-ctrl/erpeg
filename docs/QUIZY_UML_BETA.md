# Quizy UML beta

Zakładka panelu `/admin.html` służy do projektowania i sprawdzania przepływu. Zachowuje tablicę przeciąganych kart, połączenia, inspektor, rozkład automatyczny, import/eksport i symulację z dostarczonego przez właściciela HTML.

## Zapis i odbiór JSON

- **Zapisz na serwerze** tworzy osobny zapis wersji roboczej. Ponowienie tego samego żądania zwraca istniejący zapis. Niedokończony projekt można zapisać do późniejszej weryfikacji.
- **Zapisane questy** pokazuje ostatnie 100 zapisów. Wybrany zapis otwiera się na tablicy. Można go pobrać przez **Eksportuj JSON**.
- Programista ma również do dyspozycji `public.admin_uml_quest_drafts`, gdzie `quest` zawiera cały JSON, a `id` identyfikuje konkretny zapis. `quest_id` jest identyfikatorem logicznym projektu. Wersje o takim samym `quest_id` mogą mieć różną treść.
- Migracja [quizy-uml-beta.sql](sql/quizy-uml-beta.sql) tworzy tabelę i trzy wywołania panelu, oparte na dotychczasowym sprawdzaniu hasła admina. Iframe działa w izolacji, otrzymuje port komunikacyjny wyłącznie do listy, zapisu i otwarcia. Hasło pozostaje w kodzie nadrzędnego panelu.

## Kontrakt dokumentu

`start` wskazuje główny węzeł, `entries` zawiera alternatywne wejścia. `entry.level` i wszystkie wpisy w `entry.requires` są wymagane w symulacji. `entry.location` i `entry.giver` są teraz opisami projektowymi. `nodes[].links[]` zawiera cel, etykietę, warunki i `mode` (domyślnie `all`, opcjonalnie `any`). `effects` zawiera przyznanie, odbiór, założenie, zdjęcie albo ustawienie wartości. `editor.positions` odtwarza układ kart po wczytaniu.

Do późniejszej integracji wymagane jest osobne mapowanie zdarzeń, warunków oraz przedmiotów na mechanikę świata. Tekstowe miejsce startu wymaga zastąpienia danymi mapy i regułami weryfikacji dojścia. Katalog wyboru obejmuje 12 istniejących projektów miejskich. Inne identyfikatory można wpisać ręcznie. Programista powinien zweryfikować zależności między questami i dopuszczalne nagrody przed wykorzystaniem JSON w grze.

Symulator odtwarza graf, zmienne i własny ekwipunek w pamięci zakładki. Edytor nie jest trybem prób w grze i nie uruchamia serwerowego cyklu 24 godzin dla iluzji, recenzji patronów ani publikacji questów.

## Zasoby interfejsu

`public/admin-uml/` zawiera dostarczony przez właściciela edytor, skompilowane klasy Tailwind 3.4.17 oraz lokalny podzbiór ikon Font Awesome Free 6.5.1. CSS jest gotowym zasobem statycznym. Gra nie ładuje go podczas rozgrywki.
