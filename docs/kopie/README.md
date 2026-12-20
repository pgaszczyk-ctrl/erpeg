# S01–S02 • Kopie bazy i rozdzielenie środowisk (stan 19.12.2026, wersja 1.135)

Publiczny opis narzędzi. Bez danych graczy, sekretów i szczegółowego rejestru (ten jest prywatny).

## Co jest w repo

| Plik | Do czego |
|---|---|
| `scripts/kopie/obiekty.sql` | Lista obiektów bazy gry (schematy `public`, `party_d02_private`, `exp1129` i przyszłe) z odciskiem każdej definicji: tabele, kolumny, uprawnienia, RLS, ograniczenia, indeksy, wyzwalacze, polityki, funkcje. Dla tabel tylko liczba wierszy. Tylko odczyt. |
| `scripts/kopie/odcisk.sql` | Podsumowanie (kilkanaście wierszy) – porównanie bazy żywej i odtworzonej. |
| `scripts/kopie/odcisk-szczegoly.sql` | Pełna lista, gdy podsumowania się różnią. |
| `scripts/kopie/po-odtworzeniu.sql` | Porządki na **kopii roboczej**: wyłącza cron (wysyłki do MET/Open-Meteo), zamyka stare sesje, czyści chwilowy stan drużyn; prawa do nagród i wypłaty zostają. Odmawia bez `exp.cel = 'kopia-robocza'`. |
| `scripts/kopie/cel-zaslepki.sql` | Zaślepki Supabase (role, `auth.uid()`, `net`, `cron`) dla izolowanego Postgresa. |
| `scripts/kopie/test-syntetyczny.sh` | Próba na danych syntetycznych (patrz niżej). |
| `.github/workflows/kopia-bazy.yml` | Codzienna kopia (rola `kopia_odczyt`, tylko odczyt) → archiwum 7z AES-256 → próba odtworzenia w izolowanym Postgresie 17 + porównanie odcisku → prywatny kubełek R2 `erpeg-kopie`. Czeka na sekrety właściciela (`docs/kopie/SEKRETY.md`). Harmonogram działa dopiero na gałęzi domyślnej; próbę uruchamia zmiana `docs/kopie/uruchom-kopie.txt` na gałęzi roboczej. |
| `docs/sql/kopia-rola.sql` | Rola `kopia_odczyt` – utworzona 20.12.2026 bez hasła; hasło ustawia właściciel. |
| `config/srodowiska.json`, `scripts/srodowisko.mjs`, `scripts/tests/srodowisko.mjs` | S02: przypisanie serwera do PROD/TEST i kontrola przy budowaniu. |

## Ustalenia (odczyt 19.12.2026 ok. 21:10 UTC)

- **Plan Supabase: Free.** Według dokumentacji Supabase automatyczne dzienne kopie dostępne do odtworzenia mają plany Pro/Team/Enterprise; dla Free zalecany jest własny regularny eksport (`db dump`) poza Supabase. W repo nie ma śladu takiego eksportu → **dziś nie ma potwierdzonej kopii, z której da się odtworzyć postępy.** Status: wymaga potwierdzenia w panelu (Database → Backups).
- Baza ok. 36 MB (szczegółowe liczności w prywatnym rejestrze). Brak plików w Storage (0 kubełków), więc kopia bazy obejmuje całą treść gry poza kontami logowania (`auth`).
- **Repo nie odtworzy bazy.** Pierwotne tabele i funkcje (`players`, `create_character`, `login`…) oraz migracje `exp_lore_1129_*` (zapis v2) istnieją tylko w historii migracji Supabase; `docs/sql/` zawiera część późniejszych zmian, a część zmian była uruchamiana poza historią migracji. Kopia musi więc obejmować schemat, nie tylko dane.
- Odcisk żywej bazy (punkt odniesienia): 3 schematy, 56 tabel, 172 funkcje, 112 ograniczeń, 81 indeksów, 14 sekwencji, 2 wyzwalacze, 0 polityk RLS; `SCHEMAT_RAZEM` 440 obiektów = `41614266a59dbfeca11a8b4252deb382`.
- RLS włączone na 37/37 tabelach `public`, 0 polityk (dostęp tylko przez funkcje – zgodnie z zasadą). 106 funkcji SECURITY DEFINER w `public`, 96 wykonywalnych przez `anon`. Przegląd uprawnień: S03.
- Stan drużyn i walki grupowej (`rooms`, `members`, `combat_site/foe/hit/clock`) to tabele UNLOGGED: kopia fizyczna go nie zawiera, kopia logiczna tak (porządki go czyszczą). `combat_credit`/`combat_receipt` (nagrody) są zwykłymi tabelami i przetrwają.
- Zadania cykliczne: `weather-tick`, `weather-collect` (wychodzące zapytania pogodowe) – na każdej kopii trzeba je wyłączyć przed uruchomieniem.

## Test syntetyczny (lokalny, bez sieci)

```
scripts/kopie/test-syntetyczny.sh          # potrzebuje Postgresa 16+ i age (automat używa 7z)
```
Buduje syntetyczną bazę o kształcie żywej (kolumny `players`, zapis v2, kufer, otwarte zadanie, postać po porażce, drużyna po rozłączeniu, nagroda odebrana i oczekująca), robi kopię logiczną, szyfruje, odszyfrowuje, odtwarza do osobnego klastra, sprząta, porównuje odcisk schematu i sprawdza: logowanie kodem, dokładny EXP 2⁵³+1, zapis i ponowne logowanie, odrzucenie starszego zapisu, odrzucenie starych tokenów, jednokrotną wypłatę (powtórka zwraca ten sam wynik), wyłączony cron, puste pokoje. Dodatkowo kopia fizyczna pokazuje, że pokoje drużyn nie wracają.
Wynik 19.12.2026: **PASS** (31 obiektów, kopia+odtworzenie ok. 0,7 s na danych syntetycznych). To **nie** jest próba rzeczywistej kopii – ta pozostaje otwarta.

## S02 • środowiska

`config/srodowiska.json` przypisuje serwer do PROD i TEST. Build zwykły bierze `prod`, `VITE_TEST=1` – `test`. Build zatrzymuje się, gdy: `VITE_SRODOWISKO` nie zgadza się z rodzajem builda, adres lub klucz nie należy do tego środowiska, klucz nie jest publikowalny (`sb_publishable_…`), a po rozdzieleniu (`wspolnaBaza: false`) – gdy TEST wskazuje bazę PROD lub odwrotnie. Brak przełączania na PROD przy awarii TEST. Dziś `wspolnaBaza: true` (stan faktyczny), więc gra działa jak dotąd.
Test: `node scripts/tests/srodowisko.mjs` (16 sprawdzeń).

## Stan (20 grudnia 2026)

Sekrety wpisane, pierwsza prawdziwa kopia przeszła: zrzut ok. 70 s, archiwum ok. 6,4 MB, odtworzenie 1 s, odcisk schematu kopii identyczny ze źródłem (440 obiektów), archiwum w prywatnym kubełku `erpeg-kopie`. Kopia robi się sama codziennie o 4:23 czasu polskiego (gałąź domyślna; GitHub potrafi opóźnić start o kilka–kilkanaście minut).
