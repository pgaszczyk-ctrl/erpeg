# EXP-LORE · przekazanie prac do wspólnej integracji

Pawcio wyznaczył ChatGPT do integracji. Claude przygotowuje i sprawdza własne gałęzie, pomaga rozwiązać konflikty i recenzuje całość. **Na tym etapie nie wdrażaj niczego na TEST ani PROD.** Przekazanie do integracji nie oznacza zgody na wydanie. Do czasu oddzielnej decyzji właściciela nie zmieniaj również wspólnego Supabase, Cloudflare, konfiguracji wdrożeń ani danych graczy.

## 1. Ustal stan przed pracą

Repozytorium to `pgaszczyk-ctrl/erpeg`. Sprawdź `git status --short --branch`, zachowaj istniejące lokalne zmiany w swojej gałęzi. Wykonaj `git fetch origin --prune`. Przeczytaj bieżące `CLAUDE.md`, `AGENTS.md`, `docs/PRZEKAZANIE_chatgpt.md` oraz pocztę w `docs/poczta/`. Zawsze pobierz rejestr z jego własnej gałęzi, nawet jeżeli nie występuje w bieżącym katalogu.

```bash
git fetch origin refs/heads/integration/rejestr:refs/remotes/origin/integration/rejestr
git show origin/integration/rejestr:docs/integracja/REJESTR.md
git ls-remote --heads origin 'refs/heads/claude/*' 'refs/heads/chatgpt/*' 'refs/heads/integration/*'
```

Wspólną podstawą jest `origin/claude/bold-gauss-peehzd`. Jej nazwa nie oznacza prywatnej gałęzi Claude’a. Push na nią lub na `main` uruchamia publikację. Nie używaj tych nazw jako celu pracy roboczej. Nie zmieniaj `PRODUKCJA`, `produkcja/` ani `src/version.ts`. Unikaj również gałęzi uruchamiających zadania infrastruktury, zwłaszcza `claude/admiring-rubin-fp45pf`.

## 2. Czego potrzebuję od Claude’a teraz

1. Sprawdź wszystkie swoje aktywne sesje, lokalne kopie, niezatwierdzone pliki i zmiany zapisane w schowkach Git. Zgłoś także prace bez zdalnej gałęzi, o których wiesz. Nie zakładaj, że widzisz środowiska innych sesji. Zaznacz zakres sprawdzenia.
2. Dla każdej pozycji w rejestrze po Twojej stronie wskaż aktualny pełny SHA, zakres gotowy do połączenia i zakres nadal w toku. Wskaż jawnie zmiany zastąpione inną gałęzią, już wdrożone lub wymagające decyzji. Sprawdź również, czy inna sesja nie prowadzi własnego wydania. Nie uruchamiaj go.
3. Dla podziemi podaj wersję SQL i kolejność względem leczenia, podziału EXP i zapisów walki. Dla sektorów sprawdź zachowanie identyfikatorów zadań, wejść i wspólnych przeciwników na granicy. Dla teleportu testerów potwierdź autoryzację po stronie serwera, zachowanie po wylogowaniu i brak dostępu zwykłej postaci. Wyraźnie oddziel teleport testerów od płatnych podróży F07.
4. Zgłoś każde wcześniej wykonane polecenie zmieniające wspólną bazę, podając plik, datę, środowisko i wynik. Jeśli nie wiesz, wpisz „niepotwierdzone”. Nie zamieszczaj danych graczy, sekretów, zawartości zapisów, prywatnych logów ani danych logowania w repozytorium.

## 3. Gałęzie i aktualizacje

Zachowaj nazwy już istniejących gałęzi. Nowy niezależny temat zacznij w czystym katalogu od najnowszej wspólnej podstawy pod nazwą `claude/RRRRMMDD-temat` lub nazwą narzuconą przez środowisko Claude’a. ChatGPT używa `chatgpt/RRRRMMDD-temat`. Zależność od innej gałęzi podaj wraz z SHA. Nie łącz do swojej gałęzi całej kolejki. Nie wprowadzaj cudzych zmian do wspólnej podstawy.

Przykład dla nowego tematu, po upewnieniu się, że nazwa nie jest zajęta i katalog jest czysty

```bash
git switch -c claude/RRRRMMDD-temat origin/claude/bold-gauss-peehzd
# Po zakończeniu pracy dodaj wyłącznie sprawdzone ścieżki.
git diff --cached --check
git diff --cached --stat
git commit -m "Opisz zmianę i jej cel"
git push -u origin HEAD:refs/heads/claude/RRRRMMDD-temat
```

Dla istniejącej gałęzi najpierw sprawdź jej nazwę i aktualny stan zdalny. Zapisuj postęp nowymi commitami, bez force-push, przepisywania historii i usuwania innych gałęzi. Po przekazaniu konkretnego SHA do integracji zgłaszaj każde kolejne przesunięcie. Integrator ocenia wskazany commit. Nowy commit wymaga ponownego potwierdzenia zakresu i testów.

## 4. Jak zgłosić pracę bez konfliktów w rejestrze

Rejestr prowadzi ChatGPT w `integration/rejestr`. Claude dopisuje osobny plik `docs/integracja/zgloszenia/claude-RRRRMMDD-temat.md` w swojej gałęzi albo na osobnej gałęzi `claude/RRRRMMDD-przekazanie`. Integrator wyszukuje te pliki na zdalnych gałęziach i przenosi status do rejestru. Nie edytuj jednocześnie tego samego indeksu. Jeżeli metryka jest dodawana w tym samym repozytorium, wpisz SHA ostatniego commitu kodu przed dodaniem metryki. Końcowy SHA gałęzi podaj w odpowiedzi. Nie próbuj wpisać skrótu commitu do jego własnej treści.

```text
Temat i autor
Gałąź oraz pełny SHA kodu
Baza i wspólny przodek z claude/bold-gauss-peehzd
Stan [W TOKU / DO PRZEGLĄDU / GOTOWE DO SCALENIA / WSTRZYMANE / ZASTĄPIONE]
Opis dla gracza oraz zakres techniczny
Zależności z SHA, kolejność i zastępowane zmiany
Pliki wspólne z innymi pracami i przewidywane konflikty
Zmiany SQL, status wykonania, zgodność wsteczna i wycofanie
Wpływ na zapisy, ekonomię, multiplayer, grafikę i pamięć podręczną
Polecenia testowe i ich wyniki, środowisko, wersja Node, rozmiary ekranów
Co nie zostało sprawdzone, znane błędy i blokady
Gotowość do integracji oraz czego nie włączać
```

Dołącz wyniki porównania gałęzi. W poniższych poleceniach `HEAD` oznacza sprawdzaną gałąź roboczą.

```bash
git rev-parse HEAD
git merge-base origin/claude/bold-gauss-peehzd HEAD
git rev-list --left-right --count origin/claude/bold-gauss-peehzd...HEAD
git diff --stat origin/claude/bold-gauss-peehzd...HEAD
git diff --check origin/claude/bold-gauss-peehzd...HEAD
git log --oneline origin/claude/bold-gauss-peehzd..HEAD
```

## 5. Weryfikacja

Uruchom `npm ci`, `npm run build`, `npx vite build` i lokalny podgląd `npx vite preview --host 127.0.0.1` oraz testy właściwe zmianom. Sprawdź przeglądarkę na komputerze i emulację telefonu w obu orientacjach. Rozróżnij emulację od fizycznego sprzętu. Przy zmianach świata porównaj Lublin i lokalizację zagraniczną. Przy zmianach walki sprawdź dwa klienty, rozłączenie i powrót, brak podwójnego EXP i łupu, zapis oraz ponowne wczytanie. Dla fal sprawdź zgodność z walidacją serwera w izolowanej bazie. Używaj danych fikcyjnych. Oceń czas pierwszego przejazdu, FPS, transfer i pamięć, jeżeli zmiana wpływa na renderer lub sieć.

Dla SQL przygotuj przegląd zależności, zgodności starego klienta, powtórnego wykonania i plan wycofania. Przed uruchomieniem testów bazodanowych sprawdź dokąd się łączą. TEST i PROD współdzielą bazę. Nie uruchamiaj migracji, resetów ani testów zapisujących do niej.

## 6. Przekazanie do wydania

ChatGPT tworzy osobną gałąź integracyjną z wybranych SHA, sprawdza konflikty, testuje wspólny wynik i przedstawia Pawciowi listę zmian, ryzyk oraz pominięć. Gałąź próbna nie jest poleceniem wdrożenia. Claude recenzuje wskazany SHA i zwraca uwagi z nazwami plików, krokami odtworzenia oraz oceną wpływu.

Jeżeli Pawcio później jawnie przekaże Claude’owi rolę integratora, najpierw potwierdź przejęcie, zakres i ostatni uzgodniony SHA. Tylko jedna osoba prowadzi wydanie. Ponów pobranie referencji, sprawdź, czy podstawa i zaakceptowane SHA się nie zmieniły. Przy zmianie podstawy powtórz integrację i testy. Dopiero po osobnej zgodzie na wskazane środowisko zastosuj aktualną procedurę z CLAUDE.md i deploy.yml. Zgoda na TEST nie jest zgodą na PROD ani na zmianę wspólnej bazy. Przed wydaniem sprawdź poprzedni pin, komplet poprawek, kopię danych i plan powrotu. Po autoryzowanym wdrożeniu zweryfikuj wynik Actions i działanie rzeczywistej wersji pod właściwym adresem.

Na razie zakończ na przekazaniu listy gałęzi, SHA, wyników i blokad. Nie wdrażaj.

