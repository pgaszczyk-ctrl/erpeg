# Leczenie obszarowe i wysysanie życia · 23 grudnia 2026

Wariant lokalny na podstawie 1.153 (b852cea81328085c894849a565415ad71a7764b8). Zastępuje wcześniejszy wariant leczenia jednego gracza. Bez publikacji, modyfikacji wspólnej bazy i migracji zapisów.

## Czar maga

Po nauce magii można kupić poniższy sprzęt w bibliotece. Podstawowy atak pozostaje magiczny. H lub zielone serce leczy każdego innego rannego, żywego gracza w promieniu 50 m włącznie. Na powierzchni czar działa też poza drużyną, w szczelinie tylko w tym samym starciu. Obowiązują blokady kontaktów. Mag widzi krótkie zielone połączenia z widocznymi celami. Liczba przy nazwie czaru oznacza liczbę wybranych odbiorców.

Moc podano na osobę. Koszt many i czas odnowienia są wspólne dla całego rzutu. Jeśli nie ma celów, mana wraca. Przykładowo Kostur Jutrzenki za 26 many przywraca 6, 2 i 4 HP graczom, którym brakuje odpowiednio 11, 2 i 4 HP. Czar nie odnawia dodatkowych serc. Odbiorcy mają osobne potwierdzenia, więc ponowienie rzutu ani potwierdzenia nie powiela leczenia.

| Przedmiot | Ręce | Skupienie | Bazowe obrażenia | HP na osobę | Mana | Odnowienie | Złoto |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Różdżka rosy | 1 | 1 | 4–6 | 2 | 12 | 3 s | 2 400 |
| Różdżka serca | 1 | 3 | 6–8 | 3 | 16 | 3 s | 6 800 |
| Kostur opiekuna | 2 | 4 | 9–11 | 4 | 20 | 4 s | 11 500 |
| Kostur Jutrzenki | 2 | 7 | 12–15 | 6 | 26 | 4 s | 27 000 |

Różdżka serca i Kostur opiekuna mają tę samą wydajność ciągłą 1 HP/s. Kostur daje o 1 HP większy jednorazowy ratunek i kosztuje 5 many na HP. Różdżka pozwala dodatkowo wyposażyć kulę lub księgę. Jutrzenka daje 1,5 HP/s, ale proste leczenie małych ran jest nią kosztowne.

## Podział EXP

Odbiorca zamyka rany w kolejności ich powstania. Mikstura, własny leech i pozostałe wywołania heal również zmniejszają rejestr ran. Liczą się przyjęte przed śmiercią wroga potwierdzenia dotyczące tego samego wspólnego przeciwnika lub aktywnego bossa. Na ulicy można leczyć obcych. Poza wspólną walką nie powstaje prawo do EXP.

Dla każdej uleczonej rany dzielimy przywrócone HP przez maksymalne HP pacjenta. Suma tych udziałów to H. Wspólny udział leczących wynosi min(40%, H/(2+H)) przed zaokrągleniem. Dzielimy go proporcjonalnie do udziałów leczenia, resztę proporcjonalnie do obrażeń. Jedna osoba może zdobyć obie części. Gra używa istniejącego podziału całkowitej puli z resztami. Wyższe maksymalne HP tanka nie zwiększa automatycznie wartości uleczenia całego paska.

## Wysysanie życia

Stalowy miecz ze skrzyni poza misją może mieć jeden z trzech stopni wysysania. Spragniony ma 10%, Żarłoczny 15%, Wampirzy 20% szans na odzyskanie 1 HP przy celnym zamachu. Dawne wartości wynosiły 25%, 35% i 50%. Po odzyskaniu HP kolejne 2 sekundy nie dają leczenia, również po zmianie broni. Liczy się tylko pierwsze bezpośrednie trafienie z dodatnimi obrażeniami w ramach danego zamachu. Efekty ciągłe, krytyki i kolejni trafieni wrogowie nie dodają losowań. W walce wspólnej liczy się potwierdzenie serwera. Pełne zdrowie nie zużywa odnowienia. Przy braku 0,25 HP wraca tylko 0,25 HP.

### Symulacja 10 sekund walki

Postać na poziomie 10, początkowo 16/16 HP i pełna kondycja. Jeden cel, ciągły atak z zadyszką, utrata 1 HP w sekundach 1–9. Po 10 000 prób na wariant przy identycznych trafieniach i losowaniach dla starej i nowej reguły. Wyniki to średnia liczba odzyskanych HP z 9 utraconych.

| Krzepa | Odstęp | Zamachy | I przed → po | II przed → po | III przed → po |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 5 | 373 ms | 23 | 4,42 → 1,41 | 5,87 → 1,88 | 7,40 → 2,23 |
| 10 | 307 ms | 23 | 4,22 → 1,35 | 5,41 → 1,77 | 6,66 → 2,08 |
| 20 | 173 ms | 29 | 4,58 → 1,62 | 5,86 → 2,07 | 7,16 → 2,38 |

Osobna próba obciążeniowa symuluje celny zamach co 10 ms i same udane losowania. W ciągu 10 s zarówno przeciw jednemu, jak i ośmiu celom odzyskano najwyżej 5 HP.

## Sprawdzone scenariusze

- W szczelinie Gryzla w próbie z ośmioma postaciami czar przywrócił trzem łącznie 12 HP. Wykluczono maga, postać zdrową, martwą, gracza z innej instancji i gracza 50,01 m od maga. Cel oddalony dokładnie o 50 m dostał leczenie.
- Na ulicy jedna osoba może być widoczna jednocześnie jako członek drużyny i przechodzień. Otrzymuje tylko jeden efekt. Inny przechodzień dostaje odrębne leczenie. Blokada kontaktów, wylogowanie i przeterminowany meldunek wykluczają cel.
- Trzy klienty w Chromium. Klawisz H i Kostur Jutrzenki uzupełniły 2 brakujące HP, po wydaniu ostatnich 26 many mag dostał zadyszki. Wspólna pula 100 EXP podzieliła się na 94 i 6. Późniejsze dotknięcie przycisku z Różdżką rosy i kulą dało +2 HP członkowi drużyny i +1 HP graczowi spoza niej. Sprawdzono oba połączenia. Rany bez przypisanego wspólnego wroga nie przyznały EXP.
- Próba SQL podziału 2000 EXP za Gryzla. Przy wyleczeniu 6 z 12 HP jednego gracza wojownik dostał 1600, a mag bez własnego ataku 400 EXP. Sprawdzono powtórki, miksturę przed odebraniem czaru i ograniczenie udziału leczenia do 40%.

## Kontrola lokalna

Archiwum zawiera dwie wersje tej samej zmiany. Zastosuj tylko jedną.

- Na czystą wersję 1.153 (b852cea) służy pełny plik `leczenie.patch`.
- Na 1.153 z już nałożoną poprzednią łatką leczenia służy `aktualizacja.patch`.

Obie wersje sprawdzono przez odtworzenie i porównanie drzew Git. Przed zastosowaniem sprawdź zgodność przez `git apply --check` z nazwą odpowiedniej łatki. Zmiana zachowuje numer wersji oraz wskaźnik wydania.

Schemat SQL jest przeznaczony dla czystej, lokalnej bazy z migracjami gry do 1.153. Jeśli poprzednią wersję leczenia zastosowano w bazie próbnej, do testu trzeba postawić nową bazę. docs/sql/healing.sql rozszerza D04, D07 i 147 oraz wymaga street i party_krytyki_153. Kopia party_combat_przed_153 jest wyłącznie do odtworzenia stanu sprzed 1.153 w izolowanym teście. Skrypty zakładają osobną pustą bazę i samodzielnie tworzą dane próbne. Nie kieruj ich do wspólnego serwera.

```sh
npm run build
node scripts/tests/krytyk.mjs
node scripts/tests/krytyk-serwer.mjs
node scripts/tests/party-krytyki.mjs
node scripts/tests/afiksy.mjs
node scripts/tests/healing.mjs
node scripts/near/exp147-check.mjs
node scripts/near/boss-exp-check.mjs
node scripts/near/healing-check.mjs
node scripts/near/healing-group.mjs
node scripts/near/healing-153.mjs
node scripts/near/healing-browser.mjs
```

Użyto Node 24, Chromium, Playwright i @electric-sql/pglite. Opcjonalny tryb HEAL_BIN wymaga pg i lokalnego katalogu bin z initdb i pg_ctl. BROWSER_EXECUTABLE wskazuje plik Chromium. Logowanie, zapis oraz inicjacja rany były kontrolowane przez test. W grze działały pełne klienty, lokalne RPC obecności, leczenia, podziału i rozstrzygnięcia walki. Weryfikacja obejmuje przydział udziałów EXP, bez trwałego zapisu kont. Próba bossa jest osobnym testem SQL.

## Ograniczenia

Weryfikacja położenia opiera się na ostatnich meldunkach. Stan HP i many oraz trafienie gracza przez bossa częściowo pochodzą z klienta. Serwer sprawdza m.in. dystans, zapisany sprzęt, umiejętność, czas, powtórki i granice obrażeń. Przed publikacją wskazana jest kontrola wydatku many i HP po stronie serwera oraz próby z opóźnieniem sieci i zapisem. Bardzo późne potwierdzenie po zamknięciu walki nie zmienia wypłat. Nowo wyposażona broń musi zostać zapisana, aby serwer rozpoznał czar.
