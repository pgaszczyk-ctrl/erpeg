# Przedmioty magiczne: gwiazdki, kolory i cechy (propozycja, 22 XII 2026)

Status: **niepodłączone**. Nowe są tylko `src/content/afiksy.ts`, `scripts/tests/afiksy.{mjs,ts}` i ten plik.
Gra ich nie importuje. Liczby są startowe. Test: `node scripts/tests/afiksy.mjs`.

## Zasada

- **Gwiazdki (1–5) = jakość wykonania**: istniejące `jakosc` 0–4, te same obrażenia i pancerz co dziś.
- **Kolor = liczba cech magicznych**: biały 0, niebieski 1, żółty 2, fioletowy 3, złoty = przedmiot imienny. Zielony zostaje dla zestawów.
- **Gwiazdki ma każdy sprzęt, który może być magiczny.** Dziś pięć wersji jakości ma tylko 9 rodzin; resztę liczy `wersjeJakosci`,
  a obecna sztuka zostaje bez zmian jako 2 gwiazdki. Id nowych wersji jak dziś: `<id>_jakosc<q>`.
- Każdy stopień cechy ma własną nazwę (Spragniony / Żarłoczny / Wampirzy).
- **Bez krwi i okrucieństwa w słownictwie** (właściciel: grają też młodsi). „Krwawienie” topora dwuręcznego w obecnej grze
  (`weaponStats.ts`) też zmienić, np. na „Zadrapanie”.
- **Excaliboo zastępuje Excalibura** pod tym samym id `excalibur` (`IMIENNE`).
- Przyrostek broni zawsze oznacza żywioł i zawsze te same liczby, niezależnie od koloru przedmiotu.

## Skąd dzisiejszy błąd

`rzadkoscPrzedmiotu` (`src/content/rzadkosc.ts`) robi kolor wprost z jakości: 2 → niebieski, 3 → żółty, 4 → „Mityczny”.
Dlatego mistrzowski miecz treningowy (9–11 obrażeń, zero mocy) świeci na fioletowo. Każdy przedmiot z `efekt` jest
z kolei od razu „Unikatem”, także talizmany robione u mechanika.

## Zapis

Cechy są częścią id: `stalowy_jakosc2~mroz2.wampir3` (przyrostek.przedrostek.moc). Plecak, założone rzeczy, skrzynia,
zużycie i esencje już trzymają id jako tekst, więc układ zapisu się nie zmienia.

## Ryzyka, od najważniejszego

1. **Starsza wersja gry kasuje nieznane przedmioty.** `normalizeSlot` (`inventory.ts`) zwraca `null` dla nieznanego id
   i następny zapis utrwala stratę. TEST i produkcja mają wspólne zapisy. Najpierw na OBA serwery musi trafić samo
   czytanie nowych id (jak przy mgle, 1.038), dopiero potem losowanie. Uszkodzone id zostawiamy w plecaku.
2. **Walka drużynowa liczy się na serwerze.** `combat_roll` (`docs/sql/party_combat_d04.sql`) szuka broni po dokładnym id;
   brak wiersza = obrażenia kijka. Potrzebne `split_part(id,'~',1)` i podział żywiołów w SQL, z testem PGlite.
   Wysysanie życia liczyć od obrażeń potwierdzonych przez serwer (`confirm` w `partyHit`).
3. **Podział żywiołów działa dziś tylko dla drugiej ręki i tylko w falach** (`rozliczAtak`: `cel.obronaFali && …`).
   Trzeba go uogólnić na listę wkładów u każdego wroga. Część ataków woła samo `meleeDamage`/`shotDamage` i żywiołu nie dzieli.
4. **Esencja dziś zastępuje cały żywioł broni.** Propozycja: zmienia tylko część własną, a magiczna zostaje.
5. **Zużycie i esencja są zapisane po id**, więc dwie identyczne sztuki mają je wspólne. Tak jest już dziś.

## Kolejność podłączenia

| Krok | Co | Gdzie |
|---|---|---|
| 1 | Kolory: jakość → gwiazdki, każdy zwykły przedmiot biały, talizmany z jedną mocą niebieskie, lista imiennych złotych | `rzadkosc.ts`, `slots.ts` `qualityDots`, `index.html` `.weapon-quality`, nazwy bez „— mistrzowski” w `weaponStats.ts` i `shopData.ts` |
| 2 | Czytanie nowych id na TEST i produkcji | `item()` i `normalizeSlot()` w `inventory.ts`, bezpośrednie `PRZEDMIOTY.find` w `GameScene.ts`, `itemIcon.ts`, `admin.ts`, `umiejetnosci.ts` |
| 3 | Podział żywiołów i siła efektu | `balans/odpornosc/{atak,index}.ts`, `walka/magiaZywiolow.ts` |
| 4 | To samo w walce drużynowej | nowa migracja SQL |
| 5 | Przedrostki | `cooldown`, `hitChance`, `gearAimBonus`, `luckyCoins`, `defense`, obsługa `trafienie` w `GameScene.ts` |
| 6 | Losowanie w łupie i skrzyniach, karta przedmiotu | `losujSprzet`, `losujLup` w `stwory.ts`, skrzynia i `upuscPrzedmiot` w `GameScene.ts`, `character.ts` `itemCard` |
| 7 | Moce fioletowe i przedmioty imienne | `obszar()` i łańcuch piorunów już istnieją |

Nowe id `_jakosc<q>` dla 27 pozycji też są nieznane starszej grze i `combat_weapon`, więc mogą wypadać dopiero po krokach 2 i 4.
W kroku 1 te rzeczy tylko pokazują swoje obecne gwiazdki (2, a stałe znaleziska bandytów i kości 4).

Krok 1 sam usuwa zgłoszony problem, nie dotyka zapisów ani serwera i może wyjść osobno.

## Uwagi do balansu

- Bohater zaczyna z 10 punktami życia. Leczenie 1 punktu przy każdym trafieniu dawałoby ok. 23% życia na sekundę na
  początku i ponad 5 punktów na sekundę przy krzepie 20. Stąd limit czasu w `wysysanie()`.
- Żaden z 50 zwykłych wrogów w `ODPORNOSCI` nie jest odporny na piorun ani magię. Bez kilku takich wpisów „burzy”
  byłaby zawsze lepsza od „zamieci” i „pożogi”.
- Mróz spowalnia dziś przy każdym trafieniu do 45% prędkości. `SILA_EFEKTU` osłabia to na niższych stopniach.
