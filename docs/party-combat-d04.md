# D04 · wspólna walka powierzchniowa · 19.12.2026

D05 uruchamia jednorazowo cały plik `docs/sql/party_combat_d04.sql` po D02, przed D06, jako właściciel tabel. D04 nie zmienia D02, zapisów, scen ani wersji. Na jedną sesję gracza, środowisko, pokój i miejsce utwórz jedną `CombatReplica` z `src/party/combatProtocol.ts`. W trybie solo, demo i we wnętrzach pomiń D04. Przy zmianie sesji lub pokoju odrzuć spóźnione odpowiedzi i usuń repliki.

## Podłączenie

1. Po synchronizacji D02 z aktualną pozycją na powierzchni wyślij POST jak w `src/party/client.ts`, do `RPC.url + COMBAT_RPC`. Treść to `{p_token:session.token,p_realm:TEST?'test':'prod',p_cmd:cmd}`. Użyj identyfikatora pokoju z D02. Bez danych gracza w URL i logach.
2. Wywołaj `start` dla całej grupy, najwyżej 4 nowe miejsca/s. Stały identyfikator miejsca zawiera mapę oraz ID generatora, bez numeru logowania. Dla punktów bez ID użyj pierwotnych współrzędnych geograficznych, zaokrąglonych tak samo na wszystkich klientach, oraz stałego numeru w planie. Współrzędne w stopniach z CityMap.toLatLon. Nie wysyłaj kolejności tworzenia sprite’ów. Pierwszy poprawny skład wygrywa, kolejne otwarcia czytają stan. Dopasuj po slot, usuń lokalne nadmiarowe kopie i odtwórz brakujące. Po ponownym wejściu zawsze przyjmij zwróconą falę i życie.
3. Wyłącz lokalne AI, odejmowanie HP i lokalną wypłatę dla przejętych wrogów. Wysyłaj `read` co ok. 250–400 ms podczas walki, rzadziej poza walką. Maksymalnie jedno odpytywanie w locie na grupę. Zatrzymaj po ukryciu karty. Serwer przy żądaniach robi jeden krok dla całej grupy, nie częściej niż co 180 ms. Najniższy aktywny seat to driver, dowolny obecny członek może wznowić odczyt. Wygaszenie pozycji po 6 s, cios wymaga pozycji do 2,5 s. Zmiana prowadzącego nie tworzy nowego życia.
4. Na kontakt broni wyślij `combatHit(snapshot,lifeId)`. Ponów tę samą komendę z tym samym UUID tylko po utracie odpowiedzi. Pole at to czas serwera z migawki, ważny 4 s. Użyj `replica.receive(result,selfSeat)`. Wyświetl HP tylko po applied, rozlicz ack osobno po actionId. Wiatrak i inne ataki wielocelowe wymagają osobnego rozszerzenia, obowiązuje wspólny odstęp na gracza. Przy przerwie sieci zamroź rozliczanie i odczytaj ponownie.
5. Interpoluj pozycję. W windup pokaż ostrzeżenie na cel target (seat), do attackAt. Tylko events z repliki wywołują lokalną obronę, unik i obrażenia gracza. Pole phase oznacza 1 powyżej połowy HP, 2 do połowy, 3 do ćwierci, 0 po śmierci. Przy deathId i eligible użyj D06. Uprawnienie w combat_credit powstaje raz dla obecnych, pobliskich członków, którzy zadali dodatnie obrażenia. Klucz enemy_key ma format kind|wave|slot|groupKey. Nie zawiera kwoty. Śmierć bez prawa do nagrody także usuwa aktora.
6. Gdy nextAt nie jest null, zapowiedz następną falę. Po 5 s otwórz ją przez start, z tym samym środkiem i pełnym planem (slot = czlonek.id, np. 2/0). Źródła ulica i scenka używają najliczniejszego gatunku I fali spośród składu, mechanizm fal działa dla rodzin B04. Źródło spawn jest jednorazowe. Wyślij reset po wyjściu za 200 m po synchronizacji D02. Serwer odmówi, jeśli ktoś jeszcze jest blisko. Odwrót zachowuje udział HP i życie ocalałych, obniża rangę raz i blokuje kolejne fale. closed blokuje posiłki, ocalałych nadal można dobić.

```ts
const scope = {partyId:party.id, groupKey:combatGroupKey('ulica', mapId+':'+siteId)};
const cmd: CombatCommand = {...scope, op:'start', wave:1, ...center,
  enemies:[{slot:'1/0',kind:'bandyta', ...home}]};
const read: CombatCommand = {...scope, op:'read'};
```

## Granice i test

Serwer używa wspólnego profilu Przygoda (HP ×2), bazowych katalogów z 1.133 i ostatnio zapisanego sprzętu oraz treningu. Premia poziomu jest ograniczona do 20. Nie ma pełnej symulacji efektów czasowych, zużycia, ustawień panelu ani indywidualnych zachowań gatunków. Ruch liniowy nie zna przeszkód OSM. D02 przyjmuje pozycje od klientów, a pierwsza lista spawnów pochodzi z generatora klienta. Serwer sprawdza typy, limity, zasięg i kolejne fale, nie potwierdza niezależnie istnienia miejsca na mapie ani uczciwości zapisów. Przed otwartą ekonomią potrzebna jest weryfikacja źródła spawnów i zapisów. Dane walk są tymczasowe jak pokój D02, uprawnienia trwałe.

Test na pustej, jednorazowej instancji PostgreSQL na 127.0.0.1 z użytkownikiem postgres, bez ról anon i authenticated. Node 24, pakiet pg dostępny w katalogu nadrzędnym. Test zakłada własną bazę i dwie role, na koniec je usuwa. Uruchom `D04_TEST_PORT=54904 node scripts/tests/party-combat-d04.mjs`. Generator sekcji catalog wymaga tsx i polecenia `node --import tsx scripts/tests/party-combat-catalog.mjs`. Test scen po podłączeniu do gry należy do D05.
