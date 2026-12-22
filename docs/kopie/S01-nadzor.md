# S01 · nadzór nad kopią

Obowiązuje czas Europe/Warsaw. Zwykła próba GitHub Actions o 04:23.
Od 05:30 do 06:20 co 5 minut jest 11 terminów kontroli. Pierwsze wywołanie
awaryjne i do 10 ponowień. Terminy są stałe, także po zmianie czasu.
GitHub może je opóźniać lub pomijać. Alarm o 07:00 działa niezależnie
w ChatGPT właściciela. Wymaga potwierdzenia próby odtworzenia, zgodności
schematu i wysyłki do R2. Awaria dostępu do wyników też wymaga uwagi.

## GitHub i R2

- Wspólna grupa concurrency kopia-bazy. Trwający przebieg nie jest
  przerywany. Przed każdym eksportem odczyt metadanych R2. Błąd odczytu
  kończy próbę błędem. Istniejąca para dzienna pomija eksport.
- Dla dnia w Polsce powstają exp-lore-YYYYMMDD.7z i .sha256.
  Starsze kompletne pary UTC z tej samej daty są rozpoznawane podczas przejścia.
  Warunek If-None-Match: * blokuje nadpisanie. SHA-256 jest też w metadanych
  archiwum. Po przerwaniu wysyłki kontrola odtwarza brakujący plik sumy
  z metadanych. HEAD sprawdza długość i metadane. Nie pobiera kopii.
- Niezgodny schemat, błąd odtworzenia, nieprawidłowy wynik porównania
  liczby wierszy lub archiwum większe niż 100 MiB zatrzymują publikację.
  Limit wielkości to bezpiecznik wzrostu. Kontroluj łączny limit konta
  i osobno regułę usuwania po 30 dniach dla erpeg-kopie.
- Próba używa lokalnego archiwum i izolowanego PG17. Nie dowodzi odtworzenia
  z obiektu pobranego z R2 ani uruchomienia usług Supabase.
- Awaryjnie użyj Run workflow na gałęzi domyślnej, pole day zostaw puste.
  Nie ponawiaj starych przebiegów sprzed zabezpieczenia. Wykonują stary kod.

## Cloudflare Workers Free

Folder cloudflare/s01 jest samodzielny. Worker nie obsługuje ruchu HTTP.
Jedna reguła UTC */5 3-5 * * * uwzględnia czas letni i zimowy. Poza oknem
kontroli nie wysyła żądań. Przy sukcesie lub aktywnym przebiegu nie zleca
następnego. Niepełna odpowiedź API wstrzymuje próbę. Ostateczne sprawdzenie
R2 odbywa się w GitHub Actions.

1. Przed aktywacją potwierdź wolny wyzwalacz i limit na planie Free. Nie
   aktywuj płatnego planu. W katalogu cloudflare/s01 użyj Wrangler 4
   (wrangler login, wrangler deploy, wrangler secret put GH_ACTIONS_TOKEN).
   Alternatywnie użyj panelu Cloudflare, wklej worker.mjs jako moduł,
   wyłącz workers.dev i podglądy, ustaw sekret i pojedynczy cron z konfiguracji.
2. Sekret ma być tokenem fine-grained GitHub ograniczonym do erpeg,
   Actions: Read and write oraz automatycznego Metadata: Read.
   Obejmuje zarządzanie Actions całego repozytorium. Ustaw wygaśnięcie,
   zaplanuj odnowienie, nie wpisuj go w repozytorium ani na czacie.
   Worker nie potrzebuje haseł bazy ani R2.
3. Po potwierdzeniu zdarzeń Worker Cron i poprawnego odczytu GitHuba
   można ustawić zmienną repozytorium S01_CF_ACTIVE=true. Wyłączy to
   dodatkowe kontrole GitHuba, pozostawiając 04:23 i workflow_dispatch.
   Brak zmiennej oznacza działanie zapasowych kontroli także po stronie GitHuba.
   Wyłączenie Workera wymaga uprzedniego usunięcia tej zmiennej.

Testy bez sieci z katalogu głównego

    python3 scripts/kopie/test-r2.py
    node --test cloudflare/s01/worker.test.mjs
