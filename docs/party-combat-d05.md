# D05 · integracja 1.134

Kolejność migracji po D02 to party_combat_d04.sql, party_rewards_d06.sql i party_d05.sql. Ostatnia łączy do 12 komend w żądaniu. Przed aktualizacją klienta trzeba sprawdzić, czy funkcje przyjmują rolę anon i odrzucają nieprawidłową sesję. Stary klient nadal używa D02.

Osobne światy TEST i PROD mają ten sam schemat. Replicę wyznaczają pokój, źródło i stałe ID miejsca z mapy. Grupy miejskie i scenki mają kolejne fale. Łowiska, nocne patrole i stałe stanowiska mają pojedyncze cele. Serwer odmierza 5 s, wybiera ofiarę, blokuje ją na czas ostrzeżenia, rozstrzyga cios i kontroluje odwrót po 200 m. Klient interpoluje pozycje, pokazuje znak wykrzyknika, stosuje ochronę gracza i rozlicza D06. Wyłączenie lokalnego StworAI wyklucza drugie obrażenia od tego samego ataku. Sygnał dwóch wykrzykników dotyczy własnej postaci.

Wspólna śmierć z uprawnieniem trafia do istniejącej ścieżki łupu i EXP. Dodatkowe fale są aktorami serwera i używają wpisów extra. Pierwszy skład korzysta z istniejących wpisów aktorów. Finał grupy wymagający kompletu lokalnych wpisów może być niedostępny, jeśli postać nie brała udziału we wszystkich zabiciach. D06 potwierdza wpis i zapis w jednej transakcji. Powtórzenie używa tego samego identyfikatora. Nie przechowywać tokenów ani odpowiedzi w dziennikach.

## Ograniczenia

- Wspólny profil statystyk i ostatni zapis sprzętu. Serwer rozróżnia zwykłe i mocne trafienie, kolejne cele tego samego zamachu, krwawienie oraz ogień. Rozstrzyga je w uproszczonym modelu. Nie odtwarza każdej techniki broni i każdego zachowania gatunku z gry solo.
- Serwer nie widzi geometrii OSM. Pozycja bohatera i pierwszy skład pochodzą z klienta. Nie jest to pełna ochrona gospodarki przed zmodyfikowanym klientem.
- Wspólne są cele załadowane w tym samym miejscu. Zapisane wcześniej wyczyszczenie terenu, różnice danych mapy lub blokada przy NPC mogą uniemożliwić pierwsze spotkanie. Osobne pozostają lochy, pojedynki, smoki i scenariusze fabularne.
- Utrata odpowiedzi nie oznacza wyjścia z pokoju. Powrót do istniejącego celu odtwarza stan serwera. Nie ma globalnej skrzynki z łupami z niezaładowanych lub wygasłych spotkań. Zapis nie przenosi niepodniesionego przedmiotu na inną mapę.

## Testy

Po zbudowaniu obu wariantów uruchom scripts/tests/party-browser.mjs w Node 24 z PARTY_COMBAT=1 (dodatkowo PARTY_TEST=1 dla dist-test). Bez PARTY_COMBAT uruchamia się test interfejsu i ruchu. Scenariusz tworzy kontrolowany cel przez GameScene.spawnEnemy i wywołuje Slime.hit. Używa rzeczywistej synchronizacji D02 oraz migracji D04–D06 na PGlite. Login i wewnętrzny zapis v2 są zastąpione lokalnymi odpowiednikami. Wyścig o końcowy cios wymaga testu party-combat-d04.mjs na pustej bazie PostgreSQL. Osobne testy nagród to party-rewards.mjs i party-rewards-browser.mjs.
