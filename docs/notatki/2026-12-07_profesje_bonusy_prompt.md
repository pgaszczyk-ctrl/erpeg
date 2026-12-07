# Prompt dla programisty: bonusy profesji, „Oko” (geody, trofea), HP i stosy

Skopiuj całość do nowego czatu programisty. Projekt powstał w rozmowie z właścicielem 7.12.2026. Liczby poniżej są wstępne (właściciel: „najpierw mechanizmy, balans później”), ale wszystkie mają trafić do panelu admina jako pokrętła.

## Kontekst
Gra ma trzy profesje (content/profesje.ts: rycerz, łowca, mag, od 5. poziomu u drzwi policji; ćwiczenie umiejętności ×1,5 główna / ×0,7 pozostałe). Chcemy, żeby każda dawała **inny rodzaj zysku**:

| Profesja | Zysk w codziennej grze | Zarobek |
|---|---|---|
| Rycerz („wojownik”) | HP rosnące z krzepą, większe stosy | więcej towaru z wyprawy (kopalnie już są, kilof też) |
| Łowca | trochę szybszy | trofea ze zwierząt |
| Mag | rozpoznaje kamienie i geody | rzadkie minerały |

Zasada: **miękkie blokowanie**. Wszyscy mogą wszystko; specjalista robi to szybciej/lepiej. Nowych umiejętności nie dodajemy, używamy istniejących (krzepa, celność, skupienie – ćwiczą się też w bibliotekach).

Osobny czat dodaje do gry **kamienie, które można podnosić**. Nie implementuj podnoszenia kamieni. Potrzebujesz od niego tylko jednego zdarzenia „gracz podniósł kamień X po raz pierwszy” (patrz punkt 1). Skoordynuj to, zanim zaczniesz.

## 1. „Oko”: wspólny mechanizm szansy z licznikiem pecha
Szansa na „coś więcej” zależy od poziomu umiejętności i liczby prób od ostatniego trafienia (licznik pecha). Wartości z tabeli właściciela (arkusz „Skupienie × kamień od ostatniego trafienia”, 21 wierszy × 20 kolumn; arkusz jest źródłem prawdy, poproś właściciela o plik xlsx/csv do docs/):
- poziom 0 → 0,001 w każdej kolumnie;
- kolumna 1 (pierwszy kamień po trafieniu): 0,01 → 0,17805 (poziomy 1→20), w przybliżeniu 0,01 + 0,00885 × (poziom − 1);
- kolumna 20: 0,027656 (poziom 1) … 0,915473 (poziom 20);
- w każdym wierszu szansa rośnie geometrycznie z kolumny na kolumnę; po kolumnie 20 zostaje na wartości z kolumny 20;
- średnio do trafienia: poziom 1 ≈ 43 kamienie, 3 ≈ 19, 5 ≈ 12, 10 ≈ 7, 20 ≈ 4.
Zasady: licznik rośnie tylko za kamienie **podniesione po raz pierwszy** (nie ten sam odłożony i podniesiony ponownie); po trafieniu licznik zeruje; zapisz go w sejfie (save, jak inne liczniki, `session.flagi`/własny klucz), osobno dla każdego źródła („kamienie”, „łowca”).
Implementacja: jedna czysta funkcja `szansaOka(poziom, licznik)` w `src/content/oko.ts` (dane tabeli z pliku + pokrętła skalujące całość), bez Math.random wewnątrz (przekaż rng, żeby dało się testować), PL/EN teksty, pokrętła w `content/ustawienia.ts` POKRETLA + USTAW.

### 1a. Mag: geody (umiejętność: skupienie)
- Trafienie z tabeli Oka przy podniesieniu kamienia = ten kamień jest **geodą** (przedmiot `geoda`, towar; otwarcie nie musi być osobną czynnością, możesz otwierać od razu lub kilofem/u jubilera, ustal z właścicielem).
- Zawartość geody (losowanie jednego z dziewięciu):
  - pospolite 60 %: kwarc 25, piryt 20, agat 15;
  - niepospolite 30 %: kalcyt 12, fluoryt 10, ametyst 8;
  - rzadkie 10 %: okruch_cieply 5, opal_ognisty 3,5, aleksandryt 1,5.
- Id przedmiotów: `geoda`, `kwarc`, `piryt`, `agat`, `kalcyt`, `fluoryt`, `ametyst`, `okruch_cieply`, `opal_ognisty`, `aleksandryt` (grupa `surowce`, plecak; stosy jak inne surowce). Ikony zamawia grafik (zamówienie 53-P001), do dostawy ikony zastępcze/emoji.
- **WAŻNE (lore)**: „akrion” z tabeli właściciela to w grze **arkion**, a według biblii fabularnej (docs/swiat-dla-autora.md) gracz nie może wiedzieć za dużo. Dlatego przedmiot to `okruch_cieply` z nazwą „Ciepły szary okruch”, a nazwa zmienia się z wiedzą postaci: `flagi['wiedza:KNOWS_MINERAL']` → „Bryła arkionu”, `'wiedza:KNOWS_COMET'` → „Złoża Pierwotne” (to samo robi `nazwaZloz` w content/odlamki.ts; nic jeszcze nie nadaje tych flag, więc na razie zawsze „Ciepły szary okruch”). To propozycja do potwierdzenia przez właściciela.
- Ceny wstępne (monety, sprzedaż u mechanika/jubilera/skupu, pokrętłami): kwarc 40, piryt 30, agat 60, kalcyt 90, fluoryt 120, ametyst 200, okruch_cieply 300, opal_ognisty 800, aleksandryt 3000.
- Zastosowania rzemieślnicze (soczewki, krzesiwa, imbuing ametystem itd.) **jeszcze nie istnieją**: na razie tylko towar. Opisy z tabeli właściciela zostaw w opisach przedmiotów (PL/EN), ale bez obietnic mechaniki. Ametyst w opisie: „odporność na piorun, ogień i magię”.

### 1b. Łowca: trofea (umiejętność: celność)
- Przy zabiciu zwierzęcia (wilk, warg, później inne) rzut Oka z licznikiem „łowca”, opartym na poziomie **celności**. Trafienie = dodatkowe trofeum z tabeli gatunku (obok zwykłego łupu, który zostaje bez zmian):
  - wilk: skora_wilka, kly_wilka (pospolite), rzadziej coś lepszego;
  - warg: skora_warga, pazur_warga, kly_wilka;
  - boss łowiska Kozioł: rog_koziola (rzadkie).
- Zabicie **strzałą** daje podwójną szansę (czysty strzał nie niszczy skóry); szczególnie przy natychmiastowym zabiciu strzałą (`krytyk`).
- Tabela trofeów na gatunek jako dodatkowa kolumna w istniejącej tabeli łupu z panelu admina (`stwory_lup`, content/stwory.ts, admin „🐺 Stworki”), żeby właściciel mógł stroić bez programisty.
- Ceny wstępne: skora_wilka 25, kly_wilka 20, skora_warga 60, pazur_warga 45, rog_koziola 400. Skupuje je na początek sklep sportowy/myśliwski (powód dla łowcy, żeby wracał do miasta).
- Nowe przedmioty: `skora_wilka`, `skora_warga`, `kly_wilka`, `pazur_warga`, `rog_koziola` (istniejący `kiel` zostaje). Ikony: 53-P001.

## 2. Rycerz: HP z krzepą i większe stosy
- **HP**: ok. +1 % maksymalnego HP na poziom krzepy, razem do +15–20 % (pokrętła: procent na poziom, limit). Mnoży się z premią za poziom postaci (`zyciePostaci`, PREMIA_POZIOMU) i z trudnością. Dotyczy tylko rycerza.
  - Serca są dyskretne (pół serca): zaokrąglij do pół serca; na Hardkorze (2 serca) zaokrąglaj w górę od krzepy 5, żeby bonus był widoczny.
  - Miejsce wpięcia: tam, gdzie ustawia się `PLAYER.maxHp` (login, `GameScene.applyLevel`), plus przeliczenie po zmianie poziomu krzepy.
- **Stosy**: stały bonus od profesji, nie od krzepy: +25 % pojemności slotu (mikstury 99 → 124, grupy towarów 200 → 250). Miejsce: `stosGrupy(g)` w `src/inventory.ts` (mikstury MIKSTURY_MAKS, inne PLECAK.owocowNaMiejsce). **Nie zwiększaj liczby slotów plecaka** (siatka 5×4, Kufer ma się mieścić bez przewijania). Wyposażenie (miecze, zbroje) się nie układa w stosy i nic się tu nie zmienia. Zmiana profesji (za 1 💎) przelicza limity; nadmiarowe sztuki nie znikają (slot może tymczasowo przekraczać nowy limit, nowe kupno/podniesienie już nie).

## 3. Łowca: szybkość
- +5 % prędkości marszu od 5. poziomu postaci, rosnące do +10 % (jak premia za poziom, `szybkoscPostaci`), tylko dla łowcy.
- **Obowiązkowy limit łącznego bonusu** do prędkości (poziom postaci do +30 %, buty biegacza +10 %, hotel +20 %, plus to): pokrętło, wstępnie +60 % sumarycznie, żeby nic się nie sumowało bez końca.
- Wrogowie trzymają proporcję do bazowej prędkości (`PREDKOSC_WROGOW`), więc łowca ich realnie wyprzedzi. Sprawdź walkę z wargami i zadania na czas (`naCzas`).

## 4. Pokrętła w panelu admina (POKRETLA)
Wszystko powyżej jako pokrętła (grupa „Profesje”): mnożnik szansy Oka (maga i łowcy osobno), HP % na poziom krzepy i limit, bonus stosów %, bonus szybkości łowcy min/maks i limit łączny, mnożnik szansy trofeum za strzał, ceny minerałów i trofeów.

## 5. Testy i dokumentacja
- Test w Node: `node --experimental-strip-types scripts/tests/oko.mjs` – symulacja 100 000 serii na kilku poziomach, średnia liczba prób do trafienia zgadza się z tabelą (±3 %), po kolumnie 20 szansa stała, licznik zeruje się po trafieniu, tabela geody sumuje się do 100 % i rozkład po 100 000 losowań zgadza się z podanym (±0,5 pkt proc.).
- Test przeglądarkowy w stylu browser-*.mjs (VITE_TEST, TELEFON=1): stosy rycerza i nie-rycerza, HP przy krzepie 1/5/10/20, prędkość łowcy, trofeum po zabiciu wilka strzałą.
- Na końcu dopisz notatkę do CLAUDE.md (wpis „Profesje i Oko”) oraz do docs/ekonomia.md (nowe towary i ceny). Najpierw TEST; na produkcję tylko gdy właściciel poprosi (patch w produkcja/, jak zwykle).

## 6. Pytania do właściciela, zanim zaczniesz
1. Czy otwarcie geody ma być osobną czynnością (np. kilofem, u jubilera), czy automatycznie po podniesieniu?
2. Czy „Ciepły szary okruch” zamiast „akrion” jest OK (lore: gracz nie zna jeszcze nazwy)?
3. Czy rycerz i łowca też mogą badać kamienie (rekomendacja: tak, miękkie blokowanie – skupienie ćwiczą wolniej, ×0,7, więc rzadziej trafiają)?
