# Karta broni: obrażenia fizyczne, żywioły jako dodatki

- **Autor:** Claude, na polecenie właściciela („obrażenia podawaj zawsze fizyczne, a plusy od żywiołów niżej… nie wdrażaj, przygotuj do scalenia dla gpt”; 25 XII: „bez ikonek, kolory mniej intensywne”, trzy nazwy par żywiołów)
- **Gałąź:** `claude/great-archimedes-kais5l`
- **Commity z kodem:** `a068e859`, `1ff5ed54`, `14304ced`, `e1af6a0d3b1e74ac982d1ad67b608e59ba4aa13c` (razem; dalsze commity: opisy i łatka oraz osobna zmiana z `claude-20261225-zadanie-druzyna-jak-solo.md`; scal całą gałąź; próbna nazwa „Tesli” została wycofana)
- **Baza i wspólny przodek:** `claude/bold-gauss-peehzd` @ `4cecadda98cf103095ddd2cbb55b11352e4b8f75`
- **Status:** GOTOWE DO SCALENIA, ale tylko razem z całą gałęzią. Całość (cztery części, jedno wydanie) i kolejność skryptów: `claude-20261225-zadanie-druzyna-wrogowie.md`. Nic nie wdrożono. `PRODUKCJA`, `produkcja/` i `src/version.ts` bez zmian.

## Dla gracza

1. „Obrażenia” to jedna liczba: tyle zada ta postać samą bronią, bez żywiołów. Zniknęły „Krzepa 3 +12%” i „Poziom postaci +39,89%”.
2. Wymagania stoją zaraz pod spodem, tak samo na broni i na zbroi.
3. Niżej każdy żywioł ma własny wiersz i kolor, zawsze zakresem: „Mróz +1–2”. Mróz niebieski, ogień pomarańczowy, piorun żółty, magia fioletowa, światło piaskowe. Kolory stonowane, bez obwódki i bez ikonek.
4. Jedna broń może mieć kilka żywiołów i wszystkie działają w walce.
5. Karta nie porównuje z założoną rzeczą („Obecna broń”, „Masz założone” zniknęły) i nie używa słowa „fizyczny”.

Zmiana w walce: cztery bronie biły w całości żywiołem, teraz biją fizycznie i dodają żywioł:
Gromowładny +1–9, Młot burzowy +1–12, Świetlisty +4–6, Excaliboo +6–10 (liczby startowe).
Są więc trochę mocniejsze na zwykłych wrogach, a słabsze na wrażliwych na ich żywioł.

## Technicznie

- `Przedmiot.dodatki` = `{ żywioł: [min, max] }`, stałe (poziom i krzepa ich nie podnoszą); `silaDodatkow` < 1 = tylko łagodniejsze spowolnienie.
- `dodatkiCiosu` (`inventory.ts`) → `losujAtak` → `rozliczAtak` (osobny opór na każdy żywioł) → `zastosujEfekty`.
- „Czy cios niesie żywioł” = `niesieZywiol(z)`. `zywiolBroni()` to już tylko esencja albo broń w całości żywiołowa.
- Karta: `dodatkiRows` w `ui/weaponStats.ts`, kolory `--zyw-*` w `index.html` = `ZYWIOLY.kolor`.
- Magiczne przyrostki (`content/afiksy.ts`, dalej niepodłączone do gry): zakres zamiast procentu ciosu.
- Pary żywiołów, `PARY_ZYWIOLOW`: wulkaniczny (ogień + piorun), sztormu (mróz + piorun), islandzki (mróz + ogień) od właściciela;
  zorzy (mróz + magia), feniksa (ogień + magia) i eteru (piorun + magia) zaproponował Claude, właściciel zatwierdził 25 XII.
  To przyrostki. W id: `stalowy~islandzki1`, zawsze stopień 1.

## Konflikty

| Z czym | Wynik `git merge-tree` |
| --- | --- |
| `bold-gauss-peehzd` @ 4cecadda | czysto |
| `claude/wizardly-cerf-6zfu38`, `chatgpt/20261223-kufer-postac` | tylko `CLAUDE.md`: zostaw obie notatki |
| `claude/confident-archimedes-3fjlok` @ b221304e | `CLAUDE.md`, `src/content/afiksy.ts`, `src/ui/weaponStats.ts`, `src/ui/character.ts` + poprawki bez konfliktu |

**`confident-archimedes` wymaga poprawki, której git nie pokaże.** `src/ui/efektyBroni.ts` nie zna dodatków, więc karta zaniżałaby moce
(łańcuch Gromowładnego 5–14 zamiast 5–20), a przy mocach zostałyby ikonki. Gotowe rozwiązanie, sprawdzone na scalonym drzewie, jest w pliku
`claude-20261224-zywioly-broni.z-confident.patch`:

```
git merge --no-commit --no-ff <druga gałąź>
P="src/content/afiksy.ts src/ui/weaponStats.ts src/ui/efektyBroni.ts src/ui/character.ts scripts/tests/opisy-mocy.ts scripts/tests/afiksy.ts scripts/tests/browser-opisy-mocy.mjs"
git checkout b221304e -- $P
git apply docs/integracja/zgloszenia/claude-20261224-zywioly-broni.z-confident.patch
```

W `CLAUDE.md` zostaw obie notatki. Na nowszym `a662bc4d` łatka też pasuje, bo te siedem plików się nie zmieniło. Przy jeszcze nowszym porównaj zmiany w tych plikach.

## SQL

`docs/sql/party_zywioly.sql`: **przygotowany, nieuruchomiony. Właściciel zgodził się 25 XII** („walki drużynowe jak najbardziej mają uwzględniać te same statystyki”).
Uruchom go razem z wydaniem na produkcję, nie wcześniej: baza jest wspólna, a obecna gra liczy te cztery bronie solo po staremu. Dodaje kolumnę `combat_weapon.extra`
i dopisek w `combat_roll`. Bez niego gra działa, a w walkach drużynowych te cztery bronie liczą się po staremu.
Żywą funkcję `combat_roll` porównano 25 XII (sam odczyt): oba miejsca, które skrypt podmienia, są w niej dokładnie raz, a cztery bronie są w tabeli.
Jeśli ktoś ją do wydania zmieni, skrypt się przerwie i niczego nie zapisze.

Inne różnice drużyna/solo, które były już wcześniej i których ten skrypt NIE usuwa: serwer nie wie o zepsutej broni (bije dalej pełną siłą),
a z esencji na broni liczy tylko mróz przeciw chochlikom od III fali. Wyrównuje to `party_jak_solo.sql`, opis w `claude-20261225-zadanie-druzyna-jak-solo.md`.
Wycofanie jest opisane w komentarzu pliku.

## Wpływ

- Zapisy, ceny, łup, EXP i grafika: bez zmian.
- Drużyna: do uruchomienia SQL walka solo i drużynowa różnią się dla tych czterech broni.

## Testy (Node 22.24)

- Bez błędów: `tsc --noEmit`, build testowy, `shop-sales`, `krytyk`, `krytyk-serwer`, `druga-bron`, `pancerz`, `afiksy`, `dodatki-zywiolow`.
- `party-zywioly.mjs` (PGlite, `PGLITE_MODULE`; najpierw `dodatki-zywiolow.mjs`): także na `combat_roll` po zmianach z 23 XII (leczenie, warta chochlików).
- `browser-dodatki.mjs`: Kufer, sklep i prawdziwy cios na 1280×800, 844×390 i telefonie trzymanym pionowo.
- `browser-zywioly.mjs`: komputer i telefon. Test logował się starym sposobem, został naprawiony.
- Scalone drzewo z `confident-archimedes`: `tsc`, `opisy-mocy`, `afiksy`, `shop-sales`, `druga-bron`, `dodatki-zywiolow`, `krytyk`, `browser-dodatki` (komputer i telefon),
  `browser-opisy-mocy` (komputer, kopia z małą mapą zamiast mapy Lublina).

Nie przechodzą, a na bazie padają w tym samym miejscu: `lup.mjs`, `bronie.mjs`, `browser-druga-bron.mjs` (pioruny z drugiej ręki), `browser-specjalne.mjs`.
`browser-magia-zywiolow.mjs` po naprawie logowania staje na „wolf was winding up”. Tego kroku nie porównano z bazą.
`browser-weapon-eq.mjs` staje na starym warunku rozmiaru ikony.
`browser-shop-mobile.mjs` nie rusza, bo loguje się starym linkiem z kodem. Sklep sprawdzono w `browser-dodatki`.

## Nie sprawdzono

- Prawdziwego telefonu, walki drużynowej w przeglądarce z nowym SQL i żywej bazy.
- Balansu w dłuższej grze.

## Czego tu nie ma

- Wypadania broni z żywiołami. Nazwy, liczby i szanse par są gotowe w `afiksy.ts`, ale losowanie czeka na kroki 2 i 4 z `docs/przedmioty-magiczne.md`.
- Uderzenie tarczą, Lodowa fala i strzał z bliska wliczają dodatki w sumę, bez osobnych oporów.
- Różdżki dalej zadają obrażenia magiczne, a esencja dalej zamienia cały cios na swój żywioł.
