# Forty na świecie – sprawdzenie i propozycja załóg i murów (14.12.2026)

Właściciel: „sprawdź na próbkach świata, krasnoludy tylko w Europie. Zaproponuj alternatywy per obszar
geograficzny, np. coś innego na pewno w Indiach niż Chinach, inne niż w Brazylii itd. I mury też inne, w Chinach
bardziej z bambusa, w Afryce z gliny itd.”

## 1. Sprawdzenie na próbkach świata

Test: `node scripts/tests/forty-swiat.mjs` – każda próbka PMTiles (data/world-sample, nowe wiejskie
w data/world-sample/wsie z workflow `world-sample-forty.yml`) staje się mapą świata jak w grze, planer stawia
forty w kratkach 3 km i sprawdza je regułami testu Lublina (mur nie na domu, nic zakazanego w środku, tranzyt poza
murem, przez bramy da się wyjść). Okolica fortu (koło 2 km) musi leżeć w próbce, bo za krawędzią nie ma danych.

| Próbka | Kraj / region | Forty | Uwagi |
|---|---|---|---|
| Zakopane (Podhale) | PL / Europa | 3 krasnoludów | |
| Bawaria (Rosenheim) | DE / Europa | 1 Chorągwi | reszta to przedmieścia – słusznie bez fortu |
| Galicja | ES / Europa | 0 | przysiółki po 4–7 domów – za małe na fort |
| Kerala | IN | 3 | wieś gęsta jak przedmieścia, mieści się |
| Kilimandżaro | TZ | 1 | |
| Rwanda | RW | 1 | domy rozproszone po wzgórzach |
| Serra Gaúcha | BR | 1 | |
| Vermont | US | 1 | |
| Nagano | JP | 0 | próbka to głównie miasto Matsumoto |
| Yangshuo, Anji | CN | 0 | prawie brak budynków w OSM (644 i 586) |
| Oaxaca | MX | 0 | prawie brak budynków w OSM (266) |
| centra miast (Barcelona, Berlin, Kraków…) | | 0 | słusznie |

Co trzeba było poprawić (gra, `src/forty/plan.ts`):
- **Krasnoludy tylko w Europie** (`ZALOGI.tryby.obszar = wEuropie`, Europa geograficzna od Azorów i Islandii po Ural).
  Poza Europą na razie zawsze Wolne Chorągwie.
- **Gęsta wieś Afryki i Indii** miała zero fortów: reguła „odludzia” liczyła budynki w 1 i 2 km (progi z Lublina),
  a tam jest dużo małych domów. Drugie podejście liczy też udział powierzchni domów (≤ 3 % w 1 km, ≤ 2,5 % w 2 km;
  forty Lublina mają 0,4–2,3 %, przedmieścia 4–12 %).
- **Rozproszone zagrody** (Rwanda, Vermont): drugie podejście łączy domy do 45 m (zwykle 26 m).
- Drugie podejście działa tylko, gdy zwykłe nie dało fortu – **wszystkie dotychczasowe forty Lublina zostały
  identyczne**, doszło 11 nowych (35 → 46).
- **Szybkość**: planowanie jednej kratki potrafiło trwać 2,3 s (zacięcie w grze). Woda sprawdzana tylko z obrysami
  wody, sąsiedzi domów przez siatkę: cały Lublin 16 s → 5 s, najgorsza kratka 0,4 s.

Słabe miejsca: Chiny i Meksyk mają w OSM bardzo mało budynków na wsi – fortów tam prawie nie będzie, dopóki mapa
świata ich nie ma (dotyczy też innych rzeczy gry opartych na budynkach).

## 2. Propozycja: obszary, załogi i mury

Plansza murów (rysowane kodem, gotowe do podpięcia): `work/forty/mury-plansza.png` – `scripts/podglad-murow.ts`,
kod `src/siedliska/muryRegionow.ts` (jeszcze nie używany w grze).

Zasady przy wyborze załóg: to zwierzoludzie, automaty i bandy wyjętych spod prawa – **nie** prawdziwe narody ani
istoty czczone w religiach (np. bez rakszasów, nagów, dżinów, bóstw). Każda załoga ma te same role co krasnoludy:
wartownik (wręcz), strzelec, majster (pilnuje „maszyny”), szef + obstawa, i swój „skarb” zamiast maszyny/wozowni.

| Obszar | Załoga (propozycja) | Kto i jak walczy | „Maszyna” / skarb | Mur |
|---|---|---|---|---|
| Europa | Klan Żarowych Trybów (62 %) i Wolne Chorągwie (38 %) | jak teraz | ciepła maszyna / wozownia | kamień / bale |
| Chiny, Mongolia, Tajwan | **Bractwo Jadeitowej Małpy** | małpi rozbójnicy z kijami, skaczą z muru (zasadzka); strzelec rzuca petardami; majster bije w gong (wezwanie); szef Mosiężny Małpi Król (automat) | wieża fajerwerków | bambus wiązany sznurem |
| Japonia, Korea | **Klan Kruczych Masek** | górscy banici w kruczych maskach: włócznia, łuk, „wachlarz wiatru” (odrzut); szef Wielki Kruk | dzwon alarmowy pod daszkiem | kamienny cokół, biały tynk, daszek z dachówki |
| Azja Płd.-Wsch. | **Rzeczni Piraci Mglistej Delty** | harpunnicy, sieci (Sieć), szef kapitan z mechanicznym krokodylem | parowa łódź w szopie | bambus (później: na palach nad wodą) |
| Indie, Azja Płd. | **Kompania Mosiężnego Słonia** | najemnicy karawan: tarcza i szabla, procarz; szef to mosiężny słoń-automat (taran, parowa trąba = odrzut) | kocioł słonia | lateryt z bielonymi blankami |
| Bliski Wschód, Afryka Pn., Azja Śr. | **Synowie Piaskowej Burzy** | karawanowi rabusie z oswojonymi mosiężnymi skorpionami (nasze szczypce), szef Herszt Wydm (zasłona piasku) | cysterna z wodą | suszona cegła, schodkowe blanki |
| Afryka Subsaharyjska | **Hienie Bractwo** | hienoludzie: stado okrąża (zasadzka), oszczepnik, bębniarz (wezwanie), szefowa Matka Stada (szał) | kopiec łupów z bębnem | ubijana glina z kołkami (+ później kolczasta boma) |
| Meksyk, Ameryka Śr., Andy | **Kojoty z Przełęczy** | kojotoludzie – złodzieje (Kradzież), proca, szef Stary Kojot | wóz z łupem | suszona cegła (+ płot z opuncji) |
| Brazylia, Amazonia | **Kajmanie Bractwo** | kajmanoludzie z rzek: wynurzają się z wody, pancerz, harpunnik, szef Stary Kajman (odrzut) | łodzie w szopie | pnie palm z pnączami |
| Ameryka Pn. | **Parowi Rabusie z Doliny** | banda z Dzikiego Zachodu: pistolety parowe, dynamit (kałuża ognia), szef w cylindrze | drezyna parowa | bale (blokhauzy w narożnikach) |
| Australia, Oceania, Syberia | na razie Wolne Chorągwie | | wozownia | bale |

## 3. Koszt i kolejność (propozycja)

1. **Mury wg regionu** – podpięcie gotowych rysunków do fortów (wybór stylu po położeniu, droga wartowników,
   cień, poziom muru): ok. pół sesji. Od razu daje różne forty na świecie, załoga na razie Chorągwie.
2. **Każda załoga** – 3–4 nowe rodzaje stworów rysowane kodem (zwierzoludzie potrzebują nowych głów w rysowniku),
   profile walki, karty Księgi, łupy i trofea, teksty PL/EN, rekwizyt „maszyny”: ok. jednej sesji na załogę.
   Proponowana kolejność: tam, gdzie najczęściej grają gracze (Europa jest gotowa), potem Ameryka Pn., Brazylia,
   Indie, Chiny, Afryka, Bliski Wschód, Meksyk, Japonia, Azja Płd.-Wsch.

Pytania do właściciela: czy obszary i załogi pasują (każdą można zmienić); czy Japonia osobno od Chin; czy
zaczynamy od murów (punkt 1).

## 4. Zrobione: mury wg obszaru (15.12.2026, właściciel: „Akceptuję. Działaj.”)

- `content/forty.ts` `obszarSwiata(lat, lon)` (11 obszarów: europa, chiny, japonia, azja_pd_wsch, indie, bliski_wschod,
  afryka, meksyk_andy, brazylia, ameryka_pn, inne), `MUR_OBSZARU`, `stylMuru(załoga, położenie)` – krasnoludy zawsze
  kamień, Chorągwie mur swojego obszaru (Europa i Ameryka Pn. bale). Planer zapisuje styl w forcie (`fort.mur`).
- W grze: rysunek muru, droga wartowników (korona albo ganek), cień, balustrada poziomu „na murze”.
- Sprawdzone w grze na próbkach: Kerala lateryt, Rwanda glina, Yangshuo bambus, Vermont bale, Lublin kamień/bale
  (`scripts/tests/browser-forty-swiat.mjs`, plansza `work/forty/mury-w-grze.png`). Mur japoński, suszona cegła i palmy
  idą tą samą drogą rysowania, ale w próbkach nie ma tam fortu (Nagano, Oaxaca bez fortu; w Serra Gaúcha forty leżą
  przy krawędzi próbki).
- Załoga poza Europą to na razie wciąż Wolne Chorągwie – następny krok: załogi po kolei.

## 5. Zrobione: Parowi Rabusie z Doliny – Ameryka Północna (15.12.2026, właściciel: „rób dalej i wrzucaj na test”)

- Załoga `rabusie` w `content/forty.ts` ZALOGI (obszar `ameryka_pn`). Wolne Chorągwie stoją już tylko tam, gdzie obszar nie
  ma własnej załogi. W Europie losowanie jest bez zmian.
- Stwory: Zabijaka z Doliny (wypad z nożem, cios pięścią odrzuca), Rewolwerowiec (parowy pistolet z dystansu), Dynamitard
  (dynamit leci w miejsce bohatera, wybucha i zostawia płomienie – lód je gasi), Herszt w cylindrze (szeroki cios laską,
  para z płaszcza, gwizd na zabijaków, szał). Kapelusz z Doliny to nowy kształt w rysowniku.
- Skarb fortu: drezyna parowa z łupem (rysunek kodem, dźwignia pompy się kołysze, z komina dym). Dom rady i mur należą do
  frakcji `rabusie`.
- Trofea: lont, łuska naboju, parowa ostroga (szef).
- Kolejna załoga: Brazylia (Kajmanie Bractwo).

## 6. Zrobione: Kajmanie Bractwo – Brazylia i Amazonia (15.12.2026, właściciel: „kontynuuj”)

- Załoga `kajmany` (obszar `brazylia`, mur z pni palm). Kajmanoludzie: rysownik ma teraz pysk (`o.pysk`: szczęki, zęby,
  nozdrza) oraz ogon z grzebieniem łusek (`o.ogon`) dla zwykłej sylwetki postaci.
- Stwory: Kajmani strażnik (wypad z włócznią, łuski jak pancerz z kolcami), Kajmani harpunnik (harpun na sprężynie),
  Mułowy kajman (nurkuje w ziemię jak w rzekę, wynurza się pod bohaterem, zostawia muł), Stary Kajman (zamach ogonem
  odrzuca, łuski, syk na strażników, szał).
- Skarb fortu: szopa łodzi pod liśćmi palm (dwie dłubanki, skrzynka z łupem, wiosło). Trofea: łuska i ząb kajmana,
  złoty kieł (szef).
- Pozostałe załogi przeniesione do worka na później (docs/worek-na-pozniej.md, pkt 13) – decyzja właściciela 15.12.2026.
