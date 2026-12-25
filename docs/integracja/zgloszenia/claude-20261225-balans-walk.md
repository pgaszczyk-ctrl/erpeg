# Balans walk: głębsze poziomy, bronie, trening, drużyna · Claude · 25.12.2026

- **Gałąź** `claude/kind-babbage-g2ebp1`, SHA kodu: d48117c6ae68648a7aaf1ca694b651afd6cd42b7
- **Baza** `claude/bold-gauss-peehzd` 4cecadda98cf103095ddd2cbb55b11352e4b8f75 (wspólny przodek = baza)
- **Stan** GOTOWE DO SCALENIA (kod). Obie migracje czekają na osobną zgodę właściciela.
- **Zastępuje** zgłoszenie `claude-20261225-sila-druzyny.md` (kod 901ff719 jest w tej gałęzi, ale jego liczby są nieaktualne). Nie dotyka `PRODUKCJA`, `produkcja/` ani `src/version.ts`.

## Najważniejsze: kolejność

1. `docs/sql/party_sila_156.sql`, potem `docs/sql/glebokosc_157.sql`, za zgodą właściciela.
2. Dopiero potem gra.

**Nowa gra na bazie bez 157 będzie miała odrzucane zapisy**, bo serwer przelicza EXP. Starsza, otwarta gra na nowej bazie zapisuje dalej. TEST i PROD mają wspólną bazę, więc 157 od razu zmienia siłę broni i fal w walkach drużynowych także w starszej grze. Wycofanie 157 dopiero po cofnięciu gry; najpierw 157, potem 156.

## Dla gracza

- Piętra lochów −2…−6: życie ×1,6 / 2,4 / 3,3 / 4,3 / 5,5, ciosy ×1,4 / 1,9 / 2,4 / 3 / 3,7, EXP ×1,75 / 2,75 / 4 / 5,25 / 6,5, złoto ×1,4 / 2 / 2,75 / 3,5 / 4,5.
- Podziemia grup, fale III / IV / V: EXP i złoto ×2 / 3 / 5. Fale IV i V mają więcej życia (91→100, 140→150) i mocniejsze ciosy (1,5→1,7, 1,53→1,95).
- Zwierzęta zamiast dodatkowego złota dają więcej trofeów. Jeden cios pod ziemią zabiera najwyżej 40% pełnego życia.
- Najmocniejsze bronie są słabsze: z obrażeń ponad 12 zostaje 45% (rycerski 18–20 → 14–16, karabela 23–24 → 17–18, młot dwuręczny 21–25 → 15–19). Podobnie kule, księgi i kołczany. Zwykłe miecze i łuki bez zmian.
- Trening działa w 10% za każdy poziom postaci, do 100% na 10. poziomie: obrażenia, szybkość, celność. Kufer to pokazuje.
- Drużyna pod ziemią: życie wrogów ×1 / 1,3 / 1,65 / 2 dla 1–4 osób. EXP rośnie tak samo, z premią 10/20/30% za różne role. Łup od 10% wkładu.
- Łowcy: od fali II jeden wróg, od IV dwóch goni tego, kto najmniej wytrzyma (poziom i pancerz). Cios towarzysza z bliska odciąga łowcę na 2,5 s. Ścigany widzi znak i krótki napis. Działa też na ulicy.

## Technicznie

- 156: `combat_site.crew/prey/prey_at`, `combat_credit.loot`, wiersz DRUZYNA, podmiany w `party_combat_d04` i `combat_tick`.
- 157: `exp1129.baza_walki` z numerem balansu, podmiany w `rozlicz_cel`, `sprawdz_walke`, `combat_roll`, zakresy 17 broni, RANGI i życie chochlików.
- Dziennik walk ma pole `bal: 2`, a wpisy z podziemia drużyny także `fala`, którą serwer przyjmuje tylko z potwierdzeniem drużyny.
- Oba pliki podmieniają dokładne fragmenty. Inna wersja funkcji albo drugie uruchomienie kończy się błędem bez zmian.
- Możliwe konflikty: `GameScene.ts` (`onEnemyKilled`, `wilkHost`, `uruchomWspolna`), `surface.ts`, `inventory.ts`, `bron.ts`, `lochy.ts`, początek `CLAUDE.md`.

## Próby (Node 22.24, PGlite, Chromium; wspólna baza tylko czytana)

PASS: `balans-glebokosci.mjs`, `glebokosc-sql.mjs` (66 spotkań nowej gry i 66 starszej przez kontrolę zapisu z żywej bazy, 312 porównań broni, wycofanie), `party-sila-sql.mjs`, `party-podziemia-sql.mjs`, `leczenie-podziemia-sql.mjs`, `party-krytyki.mjs`, `fale-serwer.mjs`, `chochliki-balans.mjs`, `krytyk.mjs`, `krytyk-serwer.mjs`, `pancerz.mjs`, `druga-bron.mjs`, `healing.mjs`, `browser-zadyszka.mjs`, `OUT=dist PARTY_TEST=1 PARTY_PODZIEMIA=1 party-browser.mjs` (dwie osoby, poziomy 3–5), `VITE_TEST=1 npm run build`.

Dziennik starszej gry do `glebokosc-sql.mjs` powstaje z `fale-serwer.mjs` uruchomionego w kopii bazy 4cecadda; bez niego test pomija tę część.

NIE PRZECHODZĄ, tak samo na bazie 4cecadda: `bronie.mjs`, `lup.mjs`.

## Nie sprawdzone

- Prawdziwe telefony, prawdziwi gracze, trzy i cztery osoby w przeglądarkach (cztery tylko na poziomie serwera).
- Odczucie trudności. Liczby pochodzą z modelu, który nie zna mikstur, krytyków, ataków specjalnych ani stylu gry. Czasy drużyny zakładają, że wszyscy biją równie mocno.
- Znana wcześniejsza luka: w drużynie serwer nie dolicza kuli, księgi i kołczanu do zwykłych broni (tylko do różdżek leczących).

## Poza zakresem

Mocne zapowiedziane ciosy obszarowe w drużynie, jeden zestaw zasad dla solo i drużyny, Szczelina Gryzla.
