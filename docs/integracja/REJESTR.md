# EXP-LORE · wspólny rejestr integracji

**23 grudnia 2026 · trwa przegląd · bez zgody na TEST, PROD i zmiany w bazie.**

Integrację prowadzi ChatGPT. Claude przekazuje własne SHA i recenzuje wynik. [Instrukcja dla Claude’a](CLAUDE-INTEGRACJA.md) zawiera sposób dopisywania nowych zgłoszeń. [Pozostałe gałęzie](POZOSTALE.md) dokumentują starsze prace. Ten rejestr jest migawką na gałęzi `integration/rejestr`. Nie aktualizuje się sam. Przed każdym scaleniem porównaj SHA z GitHubem i odśwież tabelę. Nie scalaj gałęzi rejestru do gry.

**Podstawa próby** to [684f5c0](https://github.com/pgaszczyk-ctrl/erpeg/commit/684f5c0ee862b94244bb97edd811f11d84eadb20) na `claude/bold-gauss-peehzd`, wersja 1.154. Pin `PRODUKCJA` wskazuje `db3758c44f8098f3280c844ff33fae0b406152f9`. Zmiany po pinie obejmują dokumentację, wskaźnik i dwa pliki SQL, nie stanowią osobnego pakietu funkcji do dołączenia. Nie rezerwujemy numeru kolejnego wydania. Nazwy plików z numerem 155 są robocze.

## Kolejka w kolejności próbnego łączenia

Każdy skrót prowadzi do pełnego, niezmiennego commitu. Numeracja plików dotyczy różnic względem podstawy lub treści samej łatki. Zestawy dotykają częściowo tych samych plików.

| Gałąź | Commit | Zakres | Stan i uwagi |
|---|---|---|---|
| [`chatgpt/20261223-55-kufer-sklep`](https://github.com/pgaszczyk-ctrl/erpeg/tree/chatgpt/20261223-55-kufer-sklep) | [`7f0102b06d`](https://github.com/pgaszczyk-ctrl/erpeg/commit/7f0102b06de7bba420e82ea9468c70cb03d6acc0) | 55-P001. Zakładki i 17 zasobów, ostroga bez zaworu. 45 plików. | Kod. Sprawdzić razem z kartą postaci i zakupami. |
| [`chatgpt/20261223-zadania`](https://github.com/pgaszczyk-ctrl/erpeg/tree/chatgpt/20261223-zadania) | [`45187389cd`](https://github.com/pgaszczyk-ctrl/erpeg/commit/45187389cdaf8567564554b71141ce5193c3f486) | Redakcja 33 scen, PL/EN, wybory i wznawianie. 33 pliki. | Kod. Zachować identyfikatory zadań gazety na granicach sektorów. |
| [`chatgpt/20261223-kufer-postac`](https://github.com/pgaszczyk-ctrl/erpeg/tree/chatgpt/20261223-kufer-postac) | [`89f069510c`](https://github.com/pgaszczyk-ctrl/erpeg/commit/89f069510c357f9f2e4f05e1e3da610e9f9d7964) | Kufer, obrót, postawa, profil, zarost i ostatnia korekta nosów. 24 pliki. | Kod. Bez odrzuconej wersji oczu i portretów. |
| [`chatgpt/20261223-leczenie-przeglad`](https://github.com/pgaszczyk-ctrl/erpeg/tree/chatgpt/20261223-leczenie-przeglad) | [`e708d069c3`](https://github.com/pgaszczyk-ctrl/erpeg/commit/e708d069c3671861ee52d1c8fdde312bafcd4a16) | Leczenie grupowe, wysysanie życia, udział w EXP. 38 plików w poprawce. | **Patch do zastosowania raz**, patrz poniżej. SQL tylko do przeglądu. |
| [`chatgpt/20261223-ikony-broni`](https://github.com/pgaszczyk-ctrl/erpeg/tree/chatgpt/20261223-ikony-broni) | [`2df0aa49b4`](https://github.com/pgaszczyk-ctrl/erpeg/commit/2df0aa49b495d272b695577c615787dd38462d75) | 9 par PNG. Podpięte Excaliboo i łuk Marcina. 19 plików. | Kod i grafiki. 7 par bez zgodnych identyfikatorów w katalogu. Nie przypisywać na podstawie podobieństwa nazw. |
| [`chatgpt/20261223-glos-feedback`](https://github.com/pgaszczyk-ctrl/erpeg/tree/chatgpt/20261223-glos-feedback) | [`8f3acef492`](https://github.com/pgaszczyk-ctrl/erpeg/commit/8f3acef492ec40091af939aed72e67108877955c) | Skróty mikrofonu i opinii, preferencja zaproszeń per postać. 12 plików. | Kod. Ponowne logowanie nie wznawia połączenia. |
| [`claude/druzyna-podziemia`](https://github.com/pgaszczyk-ctrl/erpeg/tree/claude/druzyna-podziemia) | [`19a7d3492a`](https://github.com/pgaszczyk-ctrl/erpeg/commit/19a7d3492a83fb05bfe891e745e0b31736bc52ae) | Dwa commity. Wspólny plan i przeciwnicy w falach III–V, 17 plików. | Próba lokalna. Wymaga oceny party_podziemia_155.sql i potwierdzenia autora. |
| [`claude/lucid-mayer-ssw4x6`](https://github.com/pgaszczyk-ctrl/erpeg/tree/claude/lucid-mayer-ssw4x6) | [`7debbb2c1c`](https://github.com/pgaszczyk-ctrl/erpeg/commit/7debbb2c1c65bdc43d05b2a1d4afc84dded5c60a) | Marsz i jazda między sektorami, stałe identyfikatory. 46 plików. | Próba lokalna. Sprawdzić przejścia drużyny i trwałość odkryć. |
| [`claude/stoic-cray-j6al12`](https://github.com/pgaszczyk-ctrl/erpeg/tree/claude/stoic-cray-j6al12) | [`8feac2a626`](https://github.com/pgaszczyk-ctrl/erpeg/commit/8feac2a62683af3f0159ac89c43e49fffb652b16) | Kamień teleportacji testerów, współrzędne i kontrola dostępu. 19 plików. | Próba lokalna. Wymaga oceny kamien_teleportacji.sql. Poza podróżami F07. |

### Jak odtworzyć wynik

Pracuj w osobnym katalogu od dokładnej podstawy. Dołączaj zapisane SHA, nie bieżące końce gałęzi. Nie uruchamiaj po drodze żadnego SQL. Po konflikcie w dokumentacji zachowaj notatki obu autorów. Nie zastępuj całego pliku jedną stroną.

1. Połącz pierwsze trzy pozycje. Cofnięte warianty sylwetki i wcześniejsze paczki ikon nie są dodatkowymi zadaniami.
2. Leczenie jest dostarczone jako samodzielny diff. Scalenie jego gałęzi przeniesie wyłącznie materiał do przeglądu. Zastosuj poniższe polecenia w osobnym czystym katalogu, a wynikowy lokalny commit dołącz do próby. Sprawdzony identyfikator drzewa to `d76797bbc4fb28fa79881484471ccab2ec69df64`.

```bash
git worktree add --detach ../leczenie-1154 684f5c0ee862b94244bb97edd811f11d84eadb20
cd ../leczenie-1154
git show e708d069c3671861ee52d1c8fdde312bafcd4a16:docs/integracja/leczenie/leczenie.patch > ../leczenie.patch
git apply --check --index ../leczenie.patch
git apply --index ../leczenie.patch
git diff --cached --check
git write-tree
```

3. Dołącz grafiki broni i skróty HUD. Dla `src/ui/itemIcon.ts` zachowaj rejestr czterech przedmiotów leczących, ZASOBY_55 oraz dwie dedykowane grafiki zamiast dawnych zamienników. [Wzorzec ikon](00-ikony.patch) jest różnicą pojedynczego pliku względem 684f5c0.
4. Następnie dołącz wspólne podziemia. W `src/scenes/GameScene.ts` zostaw jeden punkt startu `uruchomWspolna` i przenieś do niego obsługę `life`, `seq` i `aid-wound`. Mierz utratę HP po obrażeniach. Nie usuwaj warunku `!s.wychodzi`. Zachowaj `bindHealing`, `zamknieteWDruzynie` i `Zejscie`. [Wzorzec po tym kroku](01-druzyna.patch) pokazuje różnicę w GameScene względem sześciu połączonych pakietów.
5. Przy sektorach zachowaj `gazetaId(city, folk)` z gałęzi sektorów, treść, wybory i zakończenia z redakcji w `src/quests.ts`. W `src/balans/posilki.ts` nie przywracaj dawnego przejścia na samotną falę III przez `przejmij`. [Wzorzec sektorów](02-sektory.patch) pokazuje oba pliki względem kroku 4.
6. Przy teleporcie dla testerów zachowaj osobno wymagania dostępu i zasady F07. Połącz wpisy w CLAUDE.md. W lokalnej próbie usunięto jedną końcową spację w `src/scenes/Forty.ts`. Trzy wzorce w tym katalogu służą do porównania, nie nakładaj ich dodatkowo na rozwiązane konflikty.

## Korekta po próbie multiplayera

**Użyj końcówki 89f069510c dla kufer-postac.** Wcześniejszy stan przesyłał twarzId i zarost w danych dla innych graczy. Obecny walidator valid_outfit w izolowanej bazie przyjął poprzedni format i odrzucił każde z nowych pól osobno oraz oba razem. Przywrócono format sieciowy 1.154. Własny wybór twarzy i zarostu działa lokalnie. Inni gracze zobaczą domyślne warianty do czasu osobnego rozszerzenia protokołu.

Po korekcie przeszły TypeScript, Vite i próba trzech klientów na małej mapie testowej z PGlite i obiema zmianami SQL (podziemia, następnie leczenie). Użyto lokalnej kompilacji bez flagi TEST i atrap usług. Wszystkie połączenia z zewnętrznymi usługami blokowano lub przechwytywano. Wykorzystano test healing-browser.mjs z podstawioną mapą i pozycjami. Kostur przywrócił 2 HP i dał 6 ze 100 EXP leczącemu w tej konkretnej walce. Różdżka z kulą przywróciła 2 i 1 HP w jednym rzucie, widoczne były dwa połączenia. Przeszły też kontrola wysysania życia, limit HP i oferta biblioteki. Nie potwierdza to wydajności na pełnej mapie.

## Wynik prób lokalnych

Identyfikatory drzew poniżej dotyczą końcowych poprawek. Pełny przebieg budowania map, testy interfejsu i logiki wykonano podczas integracji przed ostatnią korektą formatu sieciowego. Po niej powtórzono wskazane wyżej kontrole wspólnej wersji oraz sprawdzono odtworzenie obu różnic w czystych indeksach Git.

- Sześć pakietów ChatGPT dało 157 plików różnicy i drzewo `1ccdf0ec30ec6c54bf303d34b3107b4148842dc5`. Przeszły npm run build z VITE_TEST=1, osobny Vite build, TypeScript, kontrola diffu, testy questów i wariantów PL/EN, naboru, sprzedaży, chibi, afiksów, krytyków, leczenia i faktycznych udziałów EXP. Chromium sprawdziło obrót w kufrze w trzech rozmiarach oraz zasoby na komputerze. Dwóch klientów z symulowanym mikrofonem przeszło próbę zaproszeń, izolacji ustawień, dźwięku w obie strony i wyciszania.
- Próba sześciu pakietów oraz trzech gałęzi Claude’a dała 219 plików różnicy i drzewo `b25de6c71f4d77e64b9ddcfb619c085b1da9bf63`. Przeszły TypeScript, lokalny Vite build ze wspólnymi wygenerowanymi mapami i atlasami, diff --check, testy party-podziemia-sql, teleport, sektory, kanaly i kampania-dialogi. Po przekroczeniu czasu łącznego testu zasobów na pierwszej kopii powtórzono warianty mobilne osobno na drugiej. Wszystkie przeszły w emulacji 844×390, 390×844 i 667×375.
- W oddzielnych bazach PGlite sprawdzono obie kolejności healing.sql i party_podziemia_155.sql na testowym schemacie leczenia. W obu kolejnościach przeszedł healing-group z ośmioma postaciami, trzema odbiorcami, limitem odległości, ponowieniami i EXP. To nie jest potwierdzenie stanu działającego serwera. Wdrożenie SQL pozostaje zablokowane do oceny zgodności działających funkcji i zgody właściciela.
- Trzyklientowa próba przeglądarkowa na pełnej mapie nie doszła do rzutu czaru. Jeden klient nie zakończył ładowania mapy w 180 s. Powtórzyć na docelowych urządzeniach i sprawdzić obciążenie przy równoczesnym starcie.
- Przed wydaniem sprawdzić pełną rozgrywkę drużynową z leczeniem w podziemiu po rozłączeniu, zaakceptowanie zapisu na reprezentatywnej kopii schematu, ponowne logowanie, uprawnienia kamienia i zgodność starszego klienta. Potrzebne są też testy na fizycznym telefonie i pomiar FPS oraz transferu na granicy sektorów. Wspólna próba nie jest opublikowaną gałęzią wydawniczą.

## Czego nie dodawać drugi raz

- W historii 1.142–1.143 są już wyprawy, bossowie, odstępy, serie ataków, część zmian fabularnych, wypożyczalnie i obsługa odzyskiwania atlasów.
- W 1.144–1.149 są wylogowanie, spotkania, EXP za obrażenia, menu bez kodów, imiona, pojazdy i ścieżki, znajomi, głos, kanały i porty F07. Sprawdzaj różnice funkcji. Starsze paczki i makiety nie są identyczne z wydanymi wersjami.
- Baza 1.154 zawiera już zmiany plecaka, mapy, wejść pod ziemię i wycofania Młota burzowego ze sprzedaży. Wspólne podziemia drużynowe to osobna nowsza praca.
- `chatgpt/praca` ma 7 własnych commitów i jest 616 commitów za bazą. Nie scalać hurtowo. Dawne zlecenia graficzne i dokumentację porównać indywidualnie.
- `claude/admiring-rubin-fp45pf` ma 13 własnych commitów i jest 71 za bazą. Kod kopii częściowo odpowiada obecnemu. Osobno przejrzeć wybór środowiska, vite.config.ts i docs/kopie/uruchom-kopie.txt. Nie uruchamiać workflow kopii.
- [Laboratorium](https://github.com/pgaszczyk-ctrl/erpeg/tree/chatgpt/20261223-laboratorium/docs/integracja/laboratorium) `e957449a446e835bac635aa8109483b803cd6c2e` zawiera wybrane jawne fragmenty historycznych prac H, M i N oraz opis W01. To materiały porównawcze. Nie zawierają całych archiwów, prywatnego S01–S10, bazy, danych map ani kont. Nie są gotowe do scalenia.

Zakres obejmuje dostępne migawki i zdalne gałęzie. Niewysłane zmiany innych sesji musi zgłosić ich autor. Po każdym zgłoszeniu aktualizujemy wpis z pełnym SHA i sprawdzamy, czy nie zmieniła się baza.
