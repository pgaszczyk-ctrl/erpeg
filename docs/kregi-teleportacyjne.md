# Kręgi teleportacyjne – zadanie dla programisty

Status: ustalenia właściciela z 14–15 XII 2026 (czat 🛠 Technika). Nic z tego nie jest jeszcze w grze.
Zastępuje szkic „Kręgi teleportacyjne (szkic projektowy, 14 XII 2026)” tam, gdzie się różnią.
Wszystkie liczby to pokrętła w panelu admina (`src/content/ustawienia.ts` POKRETLA + `src/settings.ts` USTAW).
Teksty dwujęzyczne `{ pl, en }`.

## 1. Zasady w skrócie

- Gracz ładuje **kamień** w kręgu miasta A, dociera z nim do miasta B (pieszo, woźnicą, pociągiem, promem) i wstawia go w kręgu B. Od tej chwili **wszyscy** gracze mogą skakać **z A do B** (tylko w tę stronę).
- **Kamień się rozładowuje**, gdy gracz z nim skoczy teleportem albo pojedzie natychmiastową podróżą za diament. Pociąg, prom, woźnica, rower, hulajnoga – dozwolone. Postacie testowe (`immortal`, `infinite_resurrect`) nie ładują i nie wstawiają kamieni.
- Gracz ma przy sobie **jeden naładowany kamień naraz**.
- Kamień wstawiony w B **zostaje tam**. Gracz może w B robić questy albo naładować nowy kamień i nieść go dalej.
- **Cena skoku** (liczy gra, gracz jej nie ustala, nie ma marży ani przebijania):
  `cena = cenaPociągu(km) × max(2, godzinyPociągiem(km))`, bez górnej granicy.
  `cenaPociągu` i `godzinyPociągiem` jak dalekobieżny pociąg (`ridePrice(km, true)`, `rideKmh(true)` w `src/travel.ts`: 100 + 15/km, 120 km/h), km w linii prostej, także tam, gdzie pociągu nie ma.
  Przykłady z Lublina: Warszawa ok. 4 800, Berlin ok. 52 000, Paryż ok. 270 000, Pekin ok. 6 mln.
- **10% ceny dostaje ten, kto zaniósł kamień**, 90% znika z gry. Zarobek przychodzi listem do kufra (jak wygrane ducha na Arenie).
- **Ten, kto zaniósł kamień, skacze tą trasą za darmo**, dopóki kamień działa; jego skoki nie zużywają licznika.
- **Kamień wygasa po 23 użyciach albo po 3 dniach**, co nastąpi pierwsze.
- Na jednej trasie może czekać kilka kamieni: **działa ten wstawiony najwcześniej**, reszta czeka w kolejce i przejmuje trasę po jego wygaśnięciu.
- **Kufer działa wszędzie jak dziś** (dom + hotel, w którym bohater śpi). Nowość: po teleporcie kufer jedzie **pocztą pneumatyczną** i dociera z opóźnieniem (rozdz. 5).
- Przez krąg bohater zabiera **to, co ma na sobie i w plecaku**. Kufer idzie rurami.

## 2. Mapa świata

### 2.1 Które miasta mają krąg
- Domyślnie: każda miejscowość od `kregi_min_ludzi` (5 000) mieszkańców + każde miasto wojewódzkie (`MIASTA_WOJEWODZKIE`). Źródło liczby mieszkańców: lista miast z armat (`public/artillery/swiat.json`, GeoNames) uzupełniona o mniejsze miejscowości (GeoNames cities500 – ten sam skrypt `scripts/artillery/swiat.py`).
- Lista kręgów musi być **taka sama w grze i na serwerze** (jak `ma_miasta` dla armat): krąg ma stałe id (np. id GeoNames), nazwę PL/EN, lat/lon, kraj.
- Na mapie Lublina: Lublin + miejscowości z `townList` powyżej progu.

### 2.2 Gdzie stoi krąg (liczone, nic nie zapisujemy)
Wzorować się na `miejsceStacji` (`src/artillery/miejsce.ts`):
1. Szukaj od punktu miasta w promieniu 2 km (małe miejscowości 1 km), potem 4 km (małe 2 km).
2. Kolejność: plac/deptak (`plaza`, `pedestrian`) → park/skwer → parking. Minimum 2 500 m² (małe 600 m²).
3. Nie wolno: strefy zakazane z `profilMiejsca` (`src/miejsca/profil.ts`, szpitale, szkoły, świątynie, policja), miejsca pamięci (`wMiejscuPamieci`), cmentarze, jezdnie, woda, budynki w promieniu rysunku.
4. Nie na tym samym placu co: armata/właz Kulociągu, smocza fontanna / kocioł / wieża zegarowa (`src/map/landmarks.ts`), tablica z mapką miasta, stragany. Odstęp `kregi_odstep_m` 60 m.
5. Wygrywa wyższy typ miejsca, potem bliżej centrum, potem większy.
6. Nic nie znaleziono → krąg „wirtualny”: tylko operator z budką w wolnym miejscu przy centrum.
- Wynik deterministyczny (ten sam w każdej sesji), czekamy aż kafle wokół będą `ready`.

### 2.3 Wygląd (rysowany kodem – zasada właściciela: wszystko na mapie rysuje kod)
- Średnica ok. **30–40 m** (4–6 wzrostów bohatera, jak armata), nie 150 m.
- Pierścienie od zewnątrz: misa z wodą i strumieniami → kamienny pierścień ze znakami → wewnętrzna woda → wysepka z **wrotami**: mosiężny pierścień z parą i ciepłym, delikatnym światłem. Własny wygląd, nie kopia wrót ze Stargate (bez szewronów i 39 glifów). Lekki steampunk: mosiądz, para, bez laserowego blasku.
- Kamienny pomost na wysepkę, 4 mosiężne pylony z parą po rogach, budka „Odjazdy / Departures” z tablicą cen.
- Kolory i ornamenty wg regionów budynków `src/content/styleRegionow.ts` (domyślny/Polska: żeliwo, mosiądz, błękit; śródziemnomorski: kafle, bursztyn; azja: czarna laka, miedź, czerwień; itd.).
- Rysowanie jak armata/zabytki: obraz z kodu, NEAREST, piksel świata = ½ px mapy, cień jak budynki (`cienZeSlonca`), głębokość wg podstawy. Woda w misie może mieć animowane fale (`Korony.fala`), para z pylonów (`Korony.steam`).
- Kolizje: woda i obrzeże misy blokują, pomost i plac chodliwe. Wrota = cel interakcji (E / AKCJA / kliknięcie).
- Krąg widać z daleka jak armatę (wycięcie we mgle – `odkryte` w FogView), ale używać można dopiero, gdy bohater go widzi.

### 2.4 Operator i życie przy kręgu
- **Operator** przy budce: postać chibi (`src/chibi/LudzieChibi.ts`, nowy wpis w STALI, strój z mosiężną czapką). Imię z lokalnej listy (`content/imionaLokalne.ts`). E / AKCJA → okno operatora (rozdz. 3).
- **Przybycia**: co kilka sekund błysk wrót i ktoś wychodzi albo wchodzi na pomost i znika:
  - prawdziwi gracze z dziennika skoków (ostatnie minuty) z napisem „Kasia_W przybyła z Lublina”,
  - poza tym zwykli mieszkańcy **bez imion** (nie udajemy graczy).
- Animacja własnego skoku: bohater wchodzi na pomost → błysk i para → ekran przejścia (jak lot armatą, krócej) → bohater wychodzi z wrót w B.

### 2.5 Ekran mapy (minimapa)
- Ikona kręgu na mapie, gdy gracz go zobaczył. Karta: nazwa + „🧭 Prowadź” (`prowadzDo`).
- Mapa podróżnika (`src/huby.ts`): kręgi jako czwarty rodzaj hubu.

## 3. GUI – okno operatora

Ten sam styl i układ co okno sklepu HTML (`src/ui/shop.ts`, `shop.css`): kwestia operatora u góry, zakładki, środek, karta szczegółów, jeden duży przycisk. Escape/wstecz zamyka, gra śpi jak w sklepie. Telefon: musi się zmieścić bez przewijania na poziomym ekranie (844×390, 740×360).

### 3.1 Zakładka „Podróż”
- **Kołowrotek jak koło fortuny**: widać wybrany cel na środku i po jednym nad i pod nim, np.
  `Gdańsk (ok. 6 h 20 min)` / **`Poznań (ok. 5 h 10 min)`** / `Warszawa (ok. 2 h 30 min)`.
- Cele **alfabetycznie**, w nawiasie **czas pieszo** (`formatCzasPodrozy` z `src/czasPodrozy.ts`). **Nigdy kilometrów** (zasada gry).
- Tylko cele z aktywnym kamieniem z tego kręgu. Brak tras → operator: „Nikt jeszcze nie przyniósł tu kamienia. Bądź pierwszy!”.
- Obsługa: przeciągnięcie palcem, strzałki ↑/↓, kółko myszy, dotknięcie celu nad/pod środkiem.
- Pod kołowrotkiem: cena, kto przyniósł kamień, ile zostało (użycia i czas), ile kamieni w kolejce.
- Przycisk „Teleportuj · 4 800”. Za mało złota → przycisk wyłączony z „Brakuje 1 200”. Własny kamień → „Leć za darmo (twój kamień)”.
- Przy cenie powyżej `kregi_potwierdz_od` (np. 20 000) pytanie „Na pewno?”.
- Operator komentuje wybór („Paryż? Kamień przyniosła Wędrowiec_Kasia…”).
- Przypomnienie przed skokiem: „Kufer pójdzie rurami i dotrze ok. 1 h 10 min po tobie.”

### 3.2 Zakładka „Wstaw kamień”
- Widoczna, gdy gracz ma naładowany kamień z innego kręgu.
- Pokazuje: „Kamień z: Lublin → otworzy trasę Lublin → Warszawa”, cenę dla podróżnych, ile dostanie gracz za skok (10%), „ważny 23 użycia albo 3 dni”.
- Gdy na trasie działa już kamień: „Trafisz do kolejki jako N-ty”.
- Kamień rozładowany (teleport/diament) → „Kamień wygasł w drodze” i nic nie wstawia.
- Kamień z tego samego miasta → nie da się wstawić.

### 3.3 Zakładka „Naładuj”
- Lista warunków z ✓/✗: pusty kamień, opłata, lokalny składnik, poziom/konto (rozdz. 7).
- Podpowiedź, skąd wziąć brakujący składnik (jak „Zrób” u kowala / „Wytwórz” u mechanika).
- Przycisk „Naładuj”. Gdy gracz ma już naładowany kamień: „Dwa naładowane kamienie by się rozładowały”.
- Tu można kupić pusty kamień (domyślnie – rozdz. 7).

### 3.4 Pozostałe miejsca w GUI
- **Przedmiot „Kamień teleportacyjny”** w plecaku (`src/content/przedmioty.ts`): stan pusty / naładowany. Karta w Kufrze: „Naładowany w: Lublin”, „Rozładuje się przy teleporcie lub podróży za diament”. Nie da się go sprzedać ani włożyć do kufra, gdy jest naładowany.
  Ikony (pusty, naładowany) 64 px + 256 px HD zamawia się u grafika (ikony przedmiotów robi grafik).
- **Kufer → Dziennik / nowa sekcja „Moje kamienie”**: trasy z kamieniami gracza, ile użyć i czasu zostało, ile zarobiły, kamienie w kolejce.
- **List z zarobkiem** w kufrze (dom/hotel): „Twój kamień Lublin → Paryż przeniósł 3 podróżnych. Zarobek: 81 000.” Złoto do kufra, nie do plecaka (plecak przepada w szpitalu).
- **Kufer w drodze**: otwarcie kufra w hotelu/domu przed dotarciem → „Twój kufer jeszcze w rurach, dotrze za ok. 40 min.” Licznik w Kufrze → Zasoby.
- Kurier Parowy (opcjonalnie później): „Nowe połączenia” w Wieściach.

## 4. Serwer (Supabase)

Wszystko, co dotyczy złota innych graczy, liczy i sprawdza serwer (jak armaty: `ma_lot`, `docs/sql/artillery-generator.sql`).
- Tabele: `kregi` (lista kręgów jak `ma_miasta`), `kregi_kamienie` (gracz, z_kregu, do_kregu, naladowany_at, wstawiony_at, uzycia, wygasa, stan), `kregi_skoki` (dziennik skoków: kto, skąd, dokąd, cena, kiedy).
- RPC (z tokenem postaci):
  - `krag_naladuj(token, krag)` – sprawdza warunki, pobiera opłatę, zapisuje miejsce i czas ładowania.
  - `krag_wstaw(token, krag)` – sprawdza, że to inne miasto i że **minął czas co najmniej odległość ÷ 120 km/h** od naładowania (szybciej się nie da bez teleportu). Ustawia kolejkę.
  - `krag_trasy(krag)` – aktywne trasy z kręgu, cena, właściciel, ile zostało.
  - `krag_skok(token, z, do)` – liczy cenę tym samym wzorem co klient, pobiera złoto, 10% listem do kufra właściciela, zwiększa licznik, zwraca miejsce przybycia. Darmowo dla właściciela. Odporny na ponowienie (jak paragon armaty).
  - `krag_rozladuj(token)` – klient zgłasza teleport/diament z naładowanym kamieniem (serwer i tak rozładowuje przy każdym `krag_skok` i podróży za diament).
  - `krag_przybycia(krag)` – ostatnie przybycia prawdziwych graczy (imię, skąd).
- Wygasanie: po 23 użyciach albo 3 dniach (czas serwera, `server_now`).
- Postacie testowe nie mogą ładować ani wstawiać.

## 5. Kufer w rurach (poczta pneumatyczna)

- Prędkość rur: `kregi_rury_kmh` = **1 235 km/h** (prędkość dźwięku). Lublin → Warszawa ok. 7 min, Paryż ok. 1 h 10 min, Nowy Jork / Pekin ok. 6 h.
- Opóźnienie liczy się **tylko po teleporcie i po podróży za diament** (wszystko inne jest wolniejsze od rur, więc kufer zawsze jest pierwszy).
- Zapis w save: `kuferWDrodze { koniec }` (czas serwera).
  Po skoku z A do B: `koniec = max(stary koniec, teraz) + odległość(A, B) ÷ prędkość rur`.
- Do `koniec` kufer jest niedostępny w hotelu i (domyślnie) w domu.
- Lore dla tekstów: przez krąg człowiek zabiera tylko to, co ma na sobie i w plecaku; rzeczy idą rurami poczty pneumatycznej (słupki poczty już stoją w grze, `CityMap.posts`).

## 6. Pokrętła (panel admina, grupa „Kręgi”)

| Klucz | Domyślnie | Co robi |
|---|---|---|
| `kregi_min_ludzi` | 5 000 | od ilu mieszkańców miasto ma krąg |
| `kregi_mnoznik_min` | 2 | cena skoku co najmniej × cena pociągu |
| `kregi_udzial` | 0,10 | część ceny dla tego, kto zaniósł kamień |
| `kregi_uzycia` | 23 | po ilu skokach kamień wygasa |
| `kregi_dni` | 3 | po ilu dniach kamień wygasa |
| `kregi_rury_kmh` | 1 235 | prędkość kufra w rurach |
| `kregi_oplata_ladowania` | do ustalenia | opłata za ładowanie |
| `kregi_cena_kamienia` | do ustalenia | cena pustego kamienia |
| `kregi_potwierdz_od` | 20 000 | od jakiej ceny pytać „Na pewno?” |
| `kregi_min_poziom` | 5 | od jakiego poziomu można ładować/wstawiać |
| `kregi_max_kamieni` | 5 | ile kamieni gracza może działać naraz |

Cena skoku musi być liczona tak samo w grze i na serwerze (test zgodności jak `scripts/tests/artillery-generator.mjs`).

## 7. Nierozstrzygnięte – z propozycją domyślną (do potwierdzenia przez właściciela)

1. **Zasięg wg rangi miasta** (mała miejscowość – kraj, duże – kontynent, stolica – świat) ze starego szkicu kłóci się z przykładem właściciela Lublin → Pekin, a kontynentów nie ma w danych. **Propozycja: bez ograniczeń zasięgu**, cena i tak rośnie z odległością.
2. **Czekanie na kufer także w domu**: propozycja tak.
3. **Skąd pusty kamień**: propozycja – kupuje się u operatora kręgu.
4. **Ładowanie**: legenda miejska tylko w kilku miastach pilotowych (questy pisze właściciel), wszędzie indziej opłata + trofeum typowe dla łowisk w okolicy (trofea z `src/content/bestiariusz.ts`).
5. **Zabezpieczenie przed kontami na chwilę**: poziom 5 + konto e-mail/Google, żeby ładować i wstawiać.
6. **Czy naładowany, niewstawiony kamień wygasa**: propozycja nie.
7. **Płatność diamentami przy ogromnych cenach** (1 💎 = 1 mln): propozycja na razie tylko złoto.

## 8. Kolejność prac (propozycja)

1. Lista kręgów + miejsce na mapie + rysunek kręgu i operatora (bez skoków).
2. Kamień, ładowanie, wstawianie, serwer, zakładki „Naładuj” i „Wstaw kamień”.
3. Skok, kołowrotek „Podróż”, listy z zarobkiem, „Moje kamienie”.
4. Kufer w rurach.
5. Przybycia przy kręgu, ekran mapy, Kurier.

## 9. Testy do zrobienia

- Węzeł: deterministyczne miejsca kręgów w Lublinie i próbkach świata (Kraków, Barcelona), żadnego w strefie zakazanej, zgodność ceny gra ↔ SQL.
- Przeglądarka (komputer + telefon `TELEFON=1`, ekran poziomy i obrócony): podejście do operatora, ładowanie, przejazd z kamieniem pociągiem, wstawienie, skok drugą postacią, list z 10% w kufrze, kufer „w rurach” i dotarcie, wygaśnięcie po licznikach, rozładowanie przy teleporcie.
