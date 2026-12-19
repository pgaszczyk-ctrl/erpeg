# D06 dla D05 · 19.12.2026 · baza 0a1b6540

Po migracji D04 uruchom w jednej transakcji plik `docs/sql/party_rewards_d06.sql` (ma BEGIN/COMMIT).
Wymaga prywatnego `combat_credit` z kontraktu, istniejących `exp1129.zablokuj_token(text)` i
`save_game_v2(text,jsonb,text)`. D04 wpisuje w transakcji śmierci po jednym wierszu dla każdego
aktywnego uczestnika w zasięgu, także bez ostatniego ciosu. Nie kasuj nieodebranych wpisów przy
zmianie lidera, wyjściu ani po usunięciu pokoju. D06 nie może sam ustalić odległości z pięciu pól.
Zachowaj w D04 możliwość odtworzenia celu po deathId i enemyKey (mapa, grupa, fala, numer, gatunek).
D06 nie przelicza zasług na podstawie późniejszej pozycji.

## Dwa obowiązkowe podpięcia

W obu plikach importuj `{ rewards }` z odpowiedniej ścieżki do `party/rewardClient`.

1. W `src/quests.ts`, w `saveNow` bezpośrednio po `const snapshot=structuredClone(data)...`
   dodaj `const saveSnapshot = rewards.capture();`. Wewnątrz istniejącego `send` zmień wyłącznie
   `return api.save(token, snapshot, exp, ...)` na `return saveSnapshot(token, snapshot, exp, ...)`.
   Zachowaj timeout, saveChain, retain, obsługę mgły i potwierdz. Bez zgłoszeń adapter wywołuje api.save.
   Nie pobieraj listy zgłoszeń dopiero w kolejce. Wcześniejsza migawka nie może potwierdzić późniejszej śmierci.
2. W GameScene przechwyć wspólnego aktora **przed** WeakSet rozliczeniGrup, posilki.zabity i łupem.
   Lokalny hit i obserwacja zera HP nie przyznają nic. Dopiero ostateczny stan D04 z deathId, także
   z odczytu po wznowieniu, wywołuje poniższą ścieżkę. Wyodrębnij dotychczasowe ciało
   onEnemyKilled jako np. finishKill. Solo wywołuje je bezpośrednio. Dla wspólnych zwykłych wrogów
   powierzchniowych użyj go tylko w callbacku, po sprawdzeniu zgodności klucza, życia i wersji.
   Nie kieruj tu pojedynków, lochów, specjalnych śmierci fabularnych ani celów bez zwykłego wpisu walki.

```ts
const kind = s.kindId;
const cel = celAktora(s);
const status = await rewards.settle({deathId, enemyKey}, kind, cel ? 'ruchy' : 'extra', () => {
  if (!stillSameLife() || (cel && zaplacono(cel))) return false;
  const before = session.stats.kills[kind] ?? 0;
  this.finishKill(s);
  return (session.stats.kills[kind] ?? 0) === before + 1;
});
if (status === 'staged') this.zapisSpotkania();
```

`stillSameLife` to warunek D05 po oczekiwaniu na sieć. Zachowaj aktora do rozliczenia.
Callback działa synchronicznie. Używa istniejących wyplata/extraExp, indywidualnych dropów,
licznika i warunków misji. Nie dodawaj osobnej pętli po członkach ani drugiego EXP.
Łup na ziemi trzeba podnieść tak jak solo. Nieodebrany przedmiot na mapie nie trafia do zapisu.
Dla nieuprawnionych usuń widok i zsynchronizuj falę bez nagrody, licznika i misji.
`duplicate` oznacza trwającą lub oczekującą na zapis obsługę, `unavailable` brak kredytu albo
zrealizowaną wypłatę, `skipped` brak zmiany lokalnej. Nigdy nie wracaj awaryjnie do wypłaty solo.

## Wznowienie

Po błędzie sieci przy odczycie ponów settle. Po błędzie zapisu ponów saveNow, bez ponownego
wywołania finishKill. W razie wyjątku w połowie samego callbacku przerwij grę i wczytaj ostatni
potwierdzony stan. Przy ponownym logowaniu i odtworzeniu świata użyj `await rewards.pending()`,
następnie `pending(ostatniWiersz)` dla kolejnych stron po 32. Przetwarzaj w kolejności po odtworzeniu
właściwej instancji celu z D04. Nie przypisuj nagrody do nowego życia ani do dowolnej obecnej misji.
Zapisuj partiami przed limitem 256. Bez odpytywania w każdej klatce.

Serwer sprawdza sesję, środowisko, prawo, klucz, jednoznaczny wpis dziennika i przyrost zabójstw.
Zapis i pokwitowanie są atomowe. Nie ma zmiany formatu zapisu ani wyłączenia starego RPC.
Przyporządkowanie nieprzezroczystego enemyKey do gatunku i celu wymaga D04/D05.
Obowiązują dotychczasowe granice walidacji save_game_v2, w tym zaufanie do części ekwipunku.

## Testy

Node 24 po npm ci. Uruchom `node scripts/tests/party-rewards.mjs` z @electric-sql/pglite
(lub PGLITE_MODULE). Test używa migracji D02 i D06, lokalnego kontraktu D04, zastępczej sesji
i zapisu v2 oraz rzeczywistych modułów balansu. `node scripts/tests/party-rewards-browser.mjs`
wymaga Playwright (PLAYWRIGHT_MODULE, BROWSER_EXECUTABLE) i sprawdza adapter z atrapą RPC.
Po podpięciu D05 sprawdź dwa klienty, ponowienie zapisu oraz odbiór po zmianie lidera na pełnym stosie.
