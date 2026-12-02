# Katalog przedmiotów, skarbce i zestawy

## Obsługa panelu

Po zalogowaniu do panelu wybierz **Katalog i skarbce**. Nagłówek pokazuje aktualne środowisko. Przycisk **Opublikuj katalog** sprawdza cały formularz i zapisuje jedną wersję danych. Gra pobiera ją przy następnym wejściu. Otwarty formularz jest szkicem do czasu publikacji. Odświeżenie strony przed zapisem odrzuca ten szkic. TEST i PROD mają odrębne katalogi, choć korzystają z jednej bazy.

### Przedmioty

1. Kliknij **Dodaj przedmiot** i wybierz istniejący wzór odpowiedniego typu. Wzór ustala slot, zachowanie po założeniu oraz mechanikę wynikającą z rodzaju broni.
2. Ustaw nazwę, opis, moc bazową i cenę. Cena 0 oznacza brak sprzedaży. Nowy przedmiot jest osobnym ID. Jakość i zakres obrażeń wzoru nie przechodzą do nowego wpisu.
3. Opcjonalnie wgraj PNG lub WebP z przezroczystym tłem. Formaty wejściowe przyjmują 22–2048 px na bok i do 1,5 MB. Przeglądarka zachowuje proporcje, normalizuje grafikę do 256 px na dłuższym boku i generuje PNG łupu 22 × 22 px. Wycina przezroczyste marginesy, dopasowuje sylwetkę do pola 20 × 20 i dodaje ciemny obrys. Jest to wersja przeglądarkowa z własnym skalowaniem. Wynik może odbiegać od generatora Pillow używanego do zasobów w repozytorium.
4. Przypisz przedmiot do dodatkowego łupu wybranego skarbca. W opublikowanym katalogu zachowaj ID i wzór, aby wcześniejsze zapisy nadal działały. Jeśli przedmiot ma przestać wypadać, usuń odwołania w profilach.

### Skarbce

1. Dodaj profil i wpisz rozkład pięciu jakości. Suma musi wynosić 100%. Rozkład dotyczy losowań wyposażenia, które skrzynia wykonywała już wcześniej.
2. Jeśli profil ma dawać dodatkowe przedmioty, dodaj wiersz z przedmiotem i szansą. Każdy wiersz losuje się raz i niezależnie. Wpis 0,1% daje średnio jedno trafienie na 1000 otwarć. Wpis 100% daje jedną sztukę przy każdym kwalifikującym się otwarciu.
3. Przypisz profil do zwykłych albo ukrytych skrzyń i podaj przedział pięter włącznie. Przedziały tego samego rodzaju nie mogą się pokrywać. Nieprzypisane skrzynie zachowują domyślną tabelę. Skrzynie fabularne korzystają z dotychczasowych zasad. Otwarcia, strażnik, monety, mikstury, diamenty i EXP nadal korzystają z mechaniki lochu.

### Zestawy

1. Dodaj zestaw i wybierz co najmniej dwie części zajmujące różne sloty. Każdy przedmiot może należeć do jednego zestawu.
2. Dodaj bonus i ustaw próg liczbowy albo **Komplet**. Komplet to wszystkie obecne części. Bonusy z osiągniętych progów sumują się. Ta sama część liczy się raz, a przedmioty w plecaku nie liczą się do progu.
3. Wybierz efekt obsługiwany przez grę. Dostępne są pancerz, życie w połówkach serca, celność w punktach procentowych i prędkość chodzenia w procentach. Gra przelicza wartości z faktycznie założonego wyposażenia. Części zestawu są zielone. Pozostałe klasy mają kolory biały, niebieski, żółty, fioletowy i złoty zgodnie z rzadkością.

## Dane i bezpieczeństwo zapisu

- `docs/sql/katalog-przedmiotow.sql` tworzy tabelę z osobnym wierszem TEST i PROD. Odczyt katalogu gry jest publiczny tak jak dane wyposażenia. Tabela nie pozwala klientowi na bezpośrednie zapisy. Zapis korzysta z istniejącego sprawdzania hasła administratora i dziennika zmian.
- Jedna transakcja zapisuje cały katalog. Numer rewizji i blokada per środowisko uniemożliwiają ciche nadpisanie zmian innego administratora. Odpowiedź o konflikcie wymaga ponownego wczytania stanu przed publikacją. Serwer odrzuca usunięcie już opublikowanego ID lub zmianę jego wzoru. Limit zapisu to 950 kB razem z obrazami.
- `src/content/katalog.ts` zawiera walidację zależności, identyfikatorów, wagi jakości i progów zestawów. Gra powtarza walidację przed zastosowaniem danych. Brak katalogu przy pierwszym uruchomieniu pozostawia grę na wbudowanym wyposażeniu. Sloty plecaka z ID nowego przedmiotu są zachowywane również wtedy, gdy definicja chwilowo się nie załaduje.
- `src/quests.ts` pobiera katalog równolegle z pozostałą konfiguracją. `src/inventory.ts` sumuje bonusy. `src/scenes/GameScene.ts` stosuje profil przy otwarciu skrzyni. `src/admin/katalogEditor.ts` zawiera formularze.
- Przy wycofaniu konfiguracji skarbca usuń przypisania. Przy wycofaniu zestawu usuń jego definicję. Zachowaj wszystkie wcześniej opublikowane przedmioty, aby nie utracić kompatybilności zapisów.

## Weryfikacja wdrożenia

Najpierw na TEST opublikuj przedmiot, profil ze 100% na dodatkowy przedmiot i regułę obejmującą piętro istniejącej skrzyni. Po ponownym wejściu otwórz kwalifikującą się skrzynię, podnieś przedmiot i sprawdź jego obecność po ponownym logowaniu. Dodaj dwie części z różnych slotów, ustaw bonus pancerza i porównaj wynik przed oraz po zdjęciu jednej części. Spróbuj zapisać sumę jakości inną niż 100% i nakładające się przedziały. W drugim oknie sprawdź konflikt rewizji. Katalog PROD opublikuj w jego panelu po sprawdzeniu ustawień na TEST.

## Zakres tej integracji

Profile obejmują istniejące skrzynie krypt według typu i piętra. Ręczne stawianie skrzyń na mapie, worki i nowe reguły ponownego otwarcia wymagają oddzielnej obsługi w świecie. Nowy przedmiot powstaje ze wzoru wyposażenia. Dowolne składniki i pełny edytor wszystkich odziedziczonych parametrów pozostają do dodania. Panel używa istniejących mechanik bonusów. Nowe efekty, takie jak mana lub odporności, wymagają konkretnej integracji z walką.
