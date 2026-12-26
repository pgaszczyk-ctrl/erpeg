# Przedmioty magiczne: gwiazdki, kolory i cechy (propozycja, 22 XII 2026)

Status: krok 1 (kolory i gwiazdki) wydany w 1.150; z kroku 2 działa tylko ochrona nieznanych id przed skasowaniem. Reszta **niepodłączona**.
Liczby są startowe. Test: `node scripts/tests/afiksy.mjs`.

## Zasada

- **Gwiazdki (1–5) = jakość wykonania**: istniejące `jakosc` 0–4, te same obrażenia i pancerz co dziś.
- **Kolor = liczba cech magicznych**: biały 0, niebieski 1, żółty 2, fioletowy 3, złoty = przedmiot imienny. Zielony zostaje dla zestawów.
- **Gwiazdki ma każdy sprzęt, który może być magiczny.** Dziś pięć wersji jakości ma tylko 9 rodzin; resztę liczy `wersjeJakosci`,
  a obecna sztuka zostaje bez zmian jako 2 gwiazdki. Wszystkie bronie, także 3 rodziny z katalogu, dostają mniejszy krok (ok. +6% na gwiazdkę), więc posiadane 3–5★ miecze lekko osłabną. Id nowych wersji jak dziś: `<id>_jakosc<q>`.
- Każdy stopień cechy ma własną nazwę (Spragniony / Żarłoczny / Wampirzy).
- **Bez krwi i okrucieństwa w słownictwie** (właściciel: grają też młodsi). „Krwawienie” topora dwuręcznego w obecnej grze
  (`weaponStats.ts`) też zmienić, np. na „Zadrapanie”.
- **Excaliboo zastępuje Excalibura** pod tym samym id `excalibur` (`IMIENNE`).
- **Karta zawsze pokazuje zakres obrażeń mocy, nie samą nazwę** (właściciel, 24 XII 2026): `opisCech(…, cios)` z zakresem trafienia tej postaci;
  dzisiejsze bronie i esencje robi `src/ui/efektyBroni.ts`.
- Przyrostek broni zawsze oznacza żywioł i zawsze te same liczby, niezależnie od koloru przedmiotu.

### Obrażenia od żywiołów (właściciel, 24 XII 2026; zastępuje wcześniejszy podział 80/20)

- **„Obrażenia” na karcie są zawsze fizyczne. Żywioły to dodatki pod spodem, każdy we własnym wierszu i zawsze zakresem: „Mróz +1–2”.** Bez procentów, ikonek, słowa „fizyczny” i porównania z bronią w ręce (właściciel, 25 XII 2026).
- Kolory: mróz niebieski, ogień pomarańczowy, piorun żółty, magia fioletowy, światło piaskowe. Na karcie stonowane, bez obwódki (`--zyw` w `index.html`); jaskrawe `ZYWIOLY.kolor` zostaje dla walki.
- Jedna broń może mieć kilka żywiołów: `Przedmiot.dodatki`, np. `{ mroz: [1, 2], ogien: [2, 4] }`. Takiej broni jeszcze nie ma w katalogu, mechanizm jest gotowy.
- Dodatek jest stały (poziom i krzepa go nie podnoszą), więc karta pokazuje dokładnie to, co dostaje wróg. Każdy żywioł ma własny opór celu.
- Stopnie przyrostka: +1–2, +2–4, +3–6; piorun +1–3, +1–6, +1–9 (`zakresDodatku`). Stopień 2 wypada na broni o średnim ciosie od 12, stopień 3 od 20 (`STOPIEN_OD_CIOSU`).
- **Dwa żywioły = też przyrostek** (`PARY_ZYWIOLOW`), jedna cecha, więc sam daje kolor niebieski. Stoi po nazwie; przymiotnik odmienia się z bronią („szabla islandzka”).

  | Żywioły | Nazwa | Fioletowa nazwa własna | Skąd |
  |---|---|---|---|
  | ogień + piorun | wulkaniczny | Wulkaniczne Echo | właściciel |
  | mróz + piorun | sztormu | Sztormowe Echo | właściciel |
  | mróz + ogień | islandzki | Islandzkie Echo | właściciel |
  | mróz + magia | zorzy | Polarne Echo | zatwierdził właściciel |
  | ogień + magia | feniksa | Odrodzone Echo | zatwierdził właściciel |
  | piorun + magia | eteru | Eteryczne Echo | zatwierdził właściciel |

  Każdy żywioł daje tyle co na 1. stopniu (+1–2, piorun +1–3), razem średnio 3–3,5, czyli jak 2. stopień jednego żywiołu.
  Wypada zamiast niego w `SZANSA_PARY` (35%) przypadków, od wroga z 3 gwiazdkami i na broni o średnim ciosie od 12. Bez stopni: jedna nazwa, jedne liczby.
  Światło na razie nie łączy się w pary.
- `silaDodatkow` poniżej 1 (przyrostki: `SILA_EFEKTU`) = tylko łagodniejsze spowolnienie, bez zamrożenia i ogłuszenia mocnym ciosem.
- Gromowładny (+1–9), Młot burzowy (+1–12), Świetlisty (+4–6) i Excaliboo (+6–10) działają tak samo: ich cios jest teraz fizyczny. Drużyna: `docs/sql/party_zywioly.sql`.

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
2. **Walka drużynowa liczy się na serwerze.** Zasada właściciela (25 XII): drużyna uwzględnia te same statystyki co walka solo, więc żadna cecha nie wchodzi do łupu, dopóki serwer jej nie liczy. `combat_roll` (`docs/sql/party_combat_d04.sql`) szuka broni po dokładnym id;
   brak wiersza = obrażenia kijka. Potrzebne `split_part(id,'~',1)`; dodatki żywiołów liczy już `docs/sql/party_zywioly.sql` (kolumna `extra`, test `party-zywioly.mjs`).
   Wysysanie życia liczyć od obrażeń potwierdzonych przez serwer (`confirm` w `partyHit`).
3. ~~Podział żywiołów tylko w falach~~ Zrobione 24 XII: `rozliczAtak` liczy `dodatki` u każdego wroga. Uderzenie tarczą, Lodowa fala i strzał z bliska
   wliczają dodatki w sumę, ale bez osobnych oporów (wołają samo `meleeDamage`/`shotDamage`).
4. **Esencja dziś zastępuje cały żywioł broni.** Propozycja: zmienia tylko część własną, a magiczna zostaje.
5. **Zużycie i esencja są zapisane po id**, więc dwie identyczne sztuki mają je wspólne. Rozwiązanie: numer sztuki
   `stalowy~mroz2#k7f3a2` (`nowyNumer`). Dostaje go każda rzecz magiczna przy wypadnięciu, a biała przy pierwszym zaklęciu
   (zamiana id w tym samym miejscu plecaka lub na postaci). Numer musi być wolny we wszystkich rzeczach postaci, także w skrzyni.
   Porównania z katalogiem (misje, `takeItem`, `owns`, obrazek, wygląd, serwer) idą przez `bazaId`.
6. ~~Esencje w drużynie nie działają~~ Zrobione 25 XII w `docs/sql/party_jak_solo.sql` (czeka na wydanie). Zaklęcia i esencje dodać w tej samej migracji.

## Siła (cel: magia pomaga, nie wygrywa)

Przeciw zwykłemu wrogowi, przy tej samej liczbie gwiazdek, na najsłabszej broni, na której dany stopień może wypaść: niebieski do +33%,
żółty do +43%, fioletowy do +54% (`szacunekSily`, pilnuje tego test). Na mocniejszej broni znacznie mniej, bo dodatek jest stały.
5★ do 2★: najwyżej +25%.

## Łup

- Bez progów poziomu gracza. `szansaKoloru` = baza według siły wroga × (1 + 0,1 × poziom gracza, do 30.) × premia źródła.
  Wzór właściciela: żółty z 3★ 0,5%, na 20. poziomie 1,5%. Na 2. poziomie z 1★ ok. 1 żółty na 100 000 pokonanych.
- Procent dotyczy sprzętu, który wypadł. `SZANSA_SPRZETU` 2–6% na wroga z rękami zastępuje dzisiejsze „3% bandyta, 2% szkielet,
  reszta nic” w `losujSprzet`. Zwierzęta nadal tylko trofea.
- Fioletowe i złote tylko z hersztów: od siły 3 i od siły 4. Gwiazdki: `SZANSE_GWIAZDEK` według siły wroga.
- Siła wroga = `Slime.poziomWroga`: teren daje 1–3 (`CityMap.huntStars`), piętro lochu do 5. Uwaga: na poziomie Rodzinnym
  `huntStars` stworów to 0, więc do łupu brać gwiazdki TERENU, inaczej dzieci nigdy nie dostaną lepszych rzeczy.
- W drużynie każdy losuje swój łup według własnego poziomu. Losowanie zostaje w `rozliczenie.ts`, żeby ponowne wczytanie nie dawało nowego rzutu.
- Czasy w makiecie to szacunek (100 wrogów, w tym 40 z rękami, 4 hersztów, 3 skrzynie na godzinę), NIE pomiar.
- Złote i część fioletowych lepiej dawać też za trudne misje: sam los to za mało, żeby były celem.

## Zaklęcia u kowala (`zaklecia.ts`)

- Jedno na sztukę, wspólne miejsce z esencją alchemika; także na złote. Kolor i nazwa bez zmian, turkusowa wstążka z czasem.
- 60 min walki; czas ucieka tylko założonej rzeczy (`uplywWalki`). Obecne esencje zostają na 10 min zegara.
- Żywioł przenosi część własnych obrażeń, suma się nie zmienia. Ta sama cecha się nie sumuje (`silniejsza`).
- Zapis: nowe pole `zaklecia: { "<id z numerem>": { z, stopien, ms } }`, zapisywane zwykłym zapisem, nie co klatkę.
  Starsza gra nie zna tego pola i zgubi zaklęcie przy zapisie, więc wchodzi dopiero po kroku 2.

## Kolejność podłączenia

| Krok | Co | Gdzie |
|---|---|---|
| 1 | Kolory: jakość → gwiazdki, każdy zwykły przedmiot biały, talizmany z jedną mocą niebieskie, lista imiennych złotych | `rzadkosc.ts`, `slots.ts` `qualityDots`, `index.html` `.weapon-quality`, nazwy bez „— mistrzowski” w `weaponStats.ts` i `shopData.ts` |
| 2 | Czytanie nowych id na TEST i produkcji | `item()` i `normalizeSlot()` w `inventory.ts`, bezpośrednie `PRZEDMIOTY.find` w `GameScene.ts`, `itemIcon.ts`, `admin.ts`, `umiejetnosci.ts` |
| 3 | Dodatki żywiołów i siła efektu (gotowe 24 XII) | `balans/odpornosc/{atak,index}.ts`, `walka/magiaZywiolow.ts` |
| 4 | To samo w walce drużynowej | nowa migracja SQL |
| 5 | Przedrostki | `cooldown`, `hitChance`, `gearAimBonus`, `luckyCoins`, `defense`, obsługa `trafienie` w `GameScene.ts` |
| 6 | Losowanie w łupie i skrzyniach, karta przedmiotu | `losujSprzet`, `losujLup` w `stwory.ts`, skrzynia i `upuscPrzedmiot` w `GameScene.ts`, `character.ts` `itemCard` |
| 7 | Zaklęcia: zakładka u mechanika, `inCombat()` jako zegar, wstążka w `slots.ts` i na karcie | `zaklecia.ts`, `GameScene.ts`, migracja z kroku 4 |
| 8 | Moce fioletowe i przedmioty imienne | `obszar()` i łańcuch piorunów już istnieją |

Nowe id `_jakosc<q>` dla 27 pozycji też są nieznane starszej grze i `combat_weapon`, więc mogą wypadać dopiero po krokach 2 i 4.
W kroku 1 te rzeczy tylko pokazują swoje obecne gwiazdki (2, a stałe znaleziska bandytów i kości 4).

Krok 1 sam usuwa zgłoszony problem, nie dotyka zapisów ani serwera i może wyjść osobno.

## Uwagi do balansu

- Zestawy (zielone) odłożone: `docs/worek-na-pozniej.md` punkt 14.
- Bohater zaczyna z 10 punktami życia. Leczenie 1 punktu przy każdym trafieniu dawałoby ok. 23% życia na sekundę na
  początku i ponad 5 punktów na sekundę przy krzepie 20. Stąd limit czasu w `wysysanie()`.
- Żaden z 50 zwykłych wrogów w `ODPORNOSCI` nie jest odporny na piorun ani magię. Bez kilku takich wpisów „burzy”
  byłaby zawsze lepsza od „zamieci” i „pożogi”.
- Mróz spowalnia dziś przy każdym trafieniu do 45% prędkości. `SILA_EFEKTU` osłabia to na niższych stopniach.
