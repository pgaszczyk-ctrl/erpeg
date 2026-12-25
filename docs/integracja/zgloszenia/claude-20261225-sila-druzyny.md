# Siła wspólnego podziemia, EXP drużyny i próg łupu · Claude · 25.12.2026

- **Gałąź** `claude/kind-babbage-g2ebp1`, SHA kodu: 901ff719226a5c3c7f4128dd39fadce10d7d639a
- **Baza** `claude/bold-gauss-peehzd` 4cecadda98cf103095ddd2cbb55b11352e4b8f75 (wspólny przodek = baza)
- **Stan** GOTOWE DO SCALENIA (kod). Migracja czeka na osobną zgodę właściciela.
- **Zależności** tylko to, co już jest w 1.155. Niczego nie zastępuje. Nie dotyka `PRODUKCJA`, `produkcja/` ani `src/version.ts`.

## Dla gracza

- Pod ziemią wrogowie mają więcej życia, gdy zejdzie was więcej: ×1 / 1,7 / 2,4 / 3,1 dla 1–4 osób. Kto dojdzie później, podnosi je od razu. Ulica bez zmian.
- EXP rośnie tak samo, plus 10/20/30% za różne role (miecz, łuk, magia, leczenie), jeśli najsłabszy ma co najmniej 2/3 poziomu najsilniejszego. Za jednego wroga nikt nie dostaje więcej niż solo.
- Łup należy się od 10% wkładu w wroga, a leczenie liczy się jak obrażenia. Poniżej zostaje EXP i licznik zabójstw. Dotyczy też walk drużynowych na ulicy.

Fala V bandytów, 10. poziom, same wzory obrażeń (bez pudeł, dojścia, oporów i krytyków broni ciężkiej):

| Osoby | Dziś | Po zmianie |
|---|---|---|
| 1 | 33 s | 33 s |
| 2 | 21 s | 36 s |
| 3 | 15 s | 36 s |
| 4 | 10 s | 31 s |

## Technicznie

- `docs/sql/party_sila_156.sql`: kolumny `combat_site.crew` i `combat_credit.loot`, wiersz `DRUZYNA` w `combat_rule` (wszystkie liczby), cztery funkcje `crew_*`, pięć dokładnych podmian w `party_combat_d04`. **NIE wykonany na wspólnej bazie.**
- `docs/sql/party_sila_156_cofnij.sql`: wycofanie, odtwarza funkcję co do bajta.
- Udział EXP jest gotowy w `combat_credit.xp_weights` jako {gracz, reszta pod zerowym uuid}. Dlatego `party_rewards_d06`, `party_save_d06`, `earned147` i `sprawdz_walke` są bez zmian.
- Gra: `combatProtocol.ts`, `surface.ts`, `GameScene.ts` (łup i krótki napis „Jest was N. Wrogowie są twardsi.”).

## Kolejność i zgodność

SQL przed publikacją gry. Starsza gra na nowej bazie działa: widzi większe życie i dostaje poprawny EXP, tylko nie stosuje progu łupu. Nowa gra na starej bazie zachowuje się jak 1.155. Drugie uruchomienie SQL albo inna wersja `party_combat_d04` kończy się błędem bez zmian. Jeśli inna gałąź też podmienia `party_combat_d04`, trzeba ustalić kolejność i zaktualizować md5 w teście.

Możliwe konflikty: `GameScene.ts` (okolice `onEnemyKilled`, `uruchomJame`), `surface.ts` (`accept`), początek `CLAUDE.md`.

## Próby

Linux, Node 22.24, PGlite, Chromium. Wspólna baza była tylko czytana (treść i md5 funkcji, zbiorcze liczby graczy).

- `node scripts/tests/party-sila-sql.mjs`: PASS. Najpierw sprawdza, że lokalne `party_combat_d04` i `party_rewards_d06` mają md5 z żywej bazy z 25.12. Dalej życie przy dołączaniu, odejściu i nowym poziomie, EXP dla 1–4 osób przez prawdziwy cios i odbiór, zgodność z kodem gry i `part147`, progi 9/10%, leczący bez ciosu, ulica, drugie uruchomienie, wycofanie, uprawnienia.
- `node scripts/tests/party-podziemia-sql.mjs` (teraz z migracją), `leczenie-podziemia-sql.mjs`, `party-krytyki.mjs`: PASS.
- `VITE_TEST=1 npm run build`: PASS (z kontrolą typów).
- `OUT=dist PARTY_TEST=1 PARTY_PODZIEMIA=1 node scripts/tests/party-browser.mjs`: PASS. Komputer schodzi sam, telefon (emulacja) dołącza, życie rośnie ×1,7 w trakcie walki, poziomy 3–5 do końca, brak łupu poniżej progu przy rosnącym liczniku.
- Testy wymagają `@electric-sql/pglite` w `node_modules` (`npm i --no-save @electric-sql/pglite`).

## Nie sprawdzone

- Prawdziwe telefony, słabe łącze, trzy i cztery osoby w przeglądarkach (cztery tylko na poziomie serwera).
- Odczucie trudności. Liczby są punktem startowym, bo brakuje danych z prawdziwych wspólnych walk.
- Próg łupu pilnuje gra, a nie serwer, jak dotychczas przy łupie z wpisów `extra`.

## Poza zakresem, do dalszej pracy

Mocne zapowiedziane ciosy, ataki obszarowe i zmiana celu przez wrogów drużyny. Wspólny zestaw zasad dla solo i drużyny. Do tego czasu tank z leczącym nadal jest bardzo trwały. Szczelina Gryzla bez zmian.
