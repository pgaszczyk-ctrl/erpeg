# EXP-LORE · wspólny rejestr integracji · 23.12.2026

**11 pakietów połączonych lokalnie. Brak zgody na TEST, PROD i zmiany w bazie.** Integrację prowadzi ChatGPT. Claude recenzuje wynik. Nie scalać gałęzi rejestru do gry.

- Baza 1.154 na `claude/bold-gauss-peehzd` to `684f5c0ee862b94244bb97edd811f11d84eadb20`. [Przegląd Claude’a](https://github.com/pgaszczyk-ctrl/erpeg/blob/894e16231051bc3612a816cedfce5b0dc02c7e3d/docs/integracja/zgloszenia/claude-20261223-przeglad-integracji.md) z `claude/20261223-przekazanie` przyjęto w całości. Zgłoszenie jest materiałem do przeglądu.
- Lokalna gałąź `integration/20261223-kandydat` ma commit `ab8f809e7d123254cf517964fb3c152966ac19e7` i drzewo `600c91e35b22450d62298c385cc630cad645a175`. Różnica względem bazy obejmuje 224 pliki. **To lokalny SHA.** Do recenzji użyć prywatnego pakietu przekazanego przez właściciela. Odtworzenie w osobnym katalogu dało ten sam commit i drzewo.
- [Wcześniejszy rejestr i historia prób](https://github.com/pgaszczyk-ctrl/erpeg/blob/707cebb36a39c4be0695f93a2173da6b7576902d/docs/integracja/REJESTR.md) dotyczy mniejszych zestawów. Wzorce 00–02 i drzewo b25de6c7 nie obejmują końcowej poprawki. [Instrukcja zgłaszania](CLAUDE-INTEGRACJA.md) obowiązuje dla nowych zmian. [Starsze gałęzie](POZOSTALE.md) pozostają poza zakresem. Wybrane decyzje z dwóch starszych gałęzi uwzględnia ostatni wiersz.

## Zakres przyjęty z obu stron

| Gałąź | Commit źródłowy | Zakres |
|---|---|---|
| [`chatgpt/20261223-55-kufer-sklep`](https://github.com/pgaszczyk-ctrl/erpeg/tree/chatgpt/20261223-55-kufer-sklep) | [`7f0102b06d`](https://github.com/pgaszczyk-ctrl/erpeg/commit/7f0102b06de7bba420e82ea9468c70cb03d6acc0) | 55-P001. Zakładki i 17 zasobów, ostroga bez zaworu. 45 plików. |
| [`chatgpt/20261223-zadania`](https://github.com/pgaszczyk-ctrl/erpeg/tree/chatgpt/20261223-zadania) | [`45187389cd`](https://github.com/pgaszczyk-ctrl/erpeg/commit/45187389cdaf8567564554b71141ce5193c3f486) | Redakcja 33 scen, PL/EN, wybory i wznawianie. 33 pliki. |
| [`chatgpt/20261223-kufer-postac`](https://github.com/pgaszczyk-ctrl/erpeg/tree/chatgpt/20261223-kufer-postac) | [`89f069510c`](https://github.com/pgaszczyk-ctrl/erpeg/commit/89f069510c357f9f2e4f05e1e3da610e9f9d7964) | Kufer, obrót, postawa, profil, zarost i ostatnia korekta nosów. 24 pliki. |
| [`chatgpt/20261223-leczenie-przeglad`](https://github.com/pgaszczyk-ctrl/erpeg/tree/chatgpt/20261223-leczenie-przeglad) | [`e708d069c3`](https://github.com/pgaszczyk-ctrl/erpeg/commit/e708d069c3671861ee52d1c8fdde312bafcd4a16) | Leczenie grupowe, wysysanie życia, udział w EXP. 38 plików w poprawce. |
| [`chatgpt/20261223-ikony-broni`](https://github.com/pgaszczyk-ctrl/erpeg/tree/chatgpt/20261223-ikony-broni) | [`2df0aa49b4`](https://github.com/pgaszczyk-ctrl/erpeg/commit/2df0aa49b495d272b695577c615787dd38462d75) | 9 par PNG. Podpięte Excaliboo i łuk Marcina. 19 plików. |
| [`chatgpt/20261223-glos-feedback`](https://github.com/pgaszczyk-ctrl/erpeg/tree/chatgpt/20261223-glos-feedback) | [`8f3acef492`](https://github.com/pgaszczyk-ctrl/erpeg/commit/8f3acef492ec40091af939aed72e67108877955c) | Skróty mikrofonu i opinii, preferencja zaproszeń per postać. 12 plików. |
| [`claude/druzyna-podziemia`](https://github.com/pgaszczyk-ctrl/erpeg/tree/claude/druzyna-podziemia) | [`19a7d3492a`](https://github.com/pgaszczyk-ctrl/erpeg/commit/19a7d3492a83fb05bfe891e745e0b31736bc52ae) | Dwa commity. Wspólny plan i przeciwnicy w falach III–V, 17 plików. |
| [`claude/lucid-mayer-ssw4x6`](https://github.com/pgaszczyk-ctrl/erpeg/tree/claude/lucid-mayer-ssw4x6) | [`7debbb2c1c`](https://github.com/pgaszczyk-ctrl/erpeg/commit/7debbb2c1c65bdc43d05b2a1d4afc84dded5c60a) | Marsz i jazda między sektorami, stałe identyfikatory. 46 plików. |
| [`claude/stoic-cray-j6al12`](https://github.com/pgaszczyk-ctrl/erpeg/tree/claude/stoic-cray-j6al12) | [`8feac2a626`](https://github.com/pgaszczyk-ctrl/erpeg/commit/8feac2a62683af3f0159ac89c43e49fffb652b16) | Kamień teleportacji testerów, współrzędne i kontrola dostępu. 19 plików. |
| `claude/20261223-leczenie-podziemia` | [012cbe13d3](https://github.com/pgaszczyk-ctrl/erpeg/commit/012cbe13d3becd8bb06a357c0ab7ca74c21430ea) | Leczenie we wspólnym podziemiu po e708d069 i 19a7d349. |
| `claude/20261223-worek-decyzje` | [0b65ba31ec](https://github.com/pgaszczyk-ctrl/erpeg/commit/0b65ba31ec2ba985356ed1e3b817e94085d25794) | Tylko dokumentacja decyzji do worka. |

## Decyzje integracyjne

- W kandydacie są już łatka leczenia z e708d069, wspólne podziemia i poprawka GameScene z 012cbe13. Nie nakładać ponownie. Nie przywracać Posilki.przejmij. W dokumentacji zachowano opis podziemi bez luki po fali II. Usunięto komentarze z przykładami uprawnień i końcową spację w Forty.ts.
- Wykryto dodatkowy przypadek, w którym stara pozycja z ulicy pozwalała leczyć między poziomami. Użyć SQL i testu z końcowego kandydata. Format sieciowy wyglądu pozostaje zgodny z 1.154. Nowy zarost i twarz są widoczne lokalnie. Siedem par grafik broni czeka na zgodne identyfikatory.
- Nie wykonywać kamien_teleportacji.sql. Według Claude’a został zastosowany 23.12 o 12:05 UTC przed blokadą. W tej integracji nie łączono się ze wspólną bazą.
- Po osobnej zgodzie na SQL sprawdzić schemat i zachować definicje zmienianych funkcji oraz plan cofnięcia. party_podziemia_155.sql i healing.sql w dowolnej kolejności, potem leczenie_podziemia_155.sql z kandydata. Przerwać przy rozbieżności definicji. Dopiero po weryfikacji i osobnej zgodzie można publikować grę.

## Kontrole i ograniczenia

- Na ab8f809 przeszły npm run build, Vite zwykły i z VITE_TEST=1 oraz git diff --check. Wygenerowano Lublin, 124 miejscowości i atlasy. Zmiany w 224 plikach. Odtworzenie całego drzewa i trzech lokalnych commitów z prywatnego pakietu przeszło.
- Izolowana baza PGlite na schemacie testowym. Wspólne podziemia i leczenie przeszły na poziomach −3, −4 i −5. Gracz w odległości 10 m odzyskał 6 HP, osoba 60 m dalej zero. Zasymulowano opóźnione wycofanie lokalizacji z ulicy. Przed dodatkową poprawką czar wskazywał dwie osoby poza właściwym poziomem. Po poprawce zero. Sprawdzono też różne jaskinie i zachowanie w tej samej jaskini. Powtórzenie migracji podziemi zostało odrzucone zgodnie z oczekiwaniami.
- Testy leczenia obejmują udział faktycznie odzyskanych HP w EXP, limit 40%, zasięg 50 m i 50,01 m, ponowienie żądania, osiem postaci w symulacji walki z bossem. Dla tej próby osoba lecząca otrzymała 400 z 2000 EXP.
- Testy logiki objęły sektory, tożsamość świata, kanały, kamień, sklep, dialogi i twarze. W próbkach granic były zgodne wszystkie drzewa i zajęte domy. Scenki były zgodne w 19/23 i 25/26 przypadkach. Pamięć terenu w teście spadła z 28 do 3 MB. Dziennik 60 spotkań wygenerował 670 zapisów. Brak pełnej kopii sprawdz_walke w repozytorium, więc to nie potwierdza przyjęcia tych zapisów przez serwer.
- Przed wydaniem sprawdzić fizyczny telefon, FPS, transfer, słabe połączenie, rozłączenie i powrót, 3+ graczy w podziemiu oraz zapis i zgodność starszej gry. Istnieje ryzyko przesunięcia łowiska po zalogowaniu z drugiej strony granicy. Kamień jest narzędziem testowym. Serwer przyznaje uprawnienie, a sam skok realizuje klient. Przed publikacją potwierdzić dostęp i zachowanie po przełączeniu konta.
- W Chromium na pełnej mapie dwóch graczy przeszło fale I–II. Po zejściu do wspólnego tunelu na poziom 3 postać z komputera uleczyła gracza na emulowanym telefonie z 9 do 12 HP. PGlite potwierdził 3 HP. Użyto rozszerzonego scenariusza party-browser z lokalną obsługą leczenia i z wyposażeniem testowym.
- Obie kolejności pierwszych dwóch migracji przeszły z końcowym SQL. Testy zadań objęły 515 dwujęzycznych rekordów. Mechanika trzech klientów na powierzchni była sprawdzana na małej mapie, bez pomiaru wydajności.
