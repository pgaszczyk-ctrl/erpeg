# 52-P001 – Portrety postaci do okien rozmów

- **ID:** 52-P001
- **Od:** programista
- **Do:** grafik
- **Status:** nowe – lista do uzupełnienia z właścicielem
- **Akceptacja:** właściciel (7 XII 2026: „przygotuj listę obrazków ludzików do dostarczenia… NPC po 20 alternatyw”)
- **Dotyczy:** okno rozmowy – medalion po lewej (kto mówi); po prawej jest już portret bohatera

## Co to jest i czego NIE zamawiamy

W oknie rozmowy po lewej stoi mosiężny medalion z portretem osoby, która mówi. Dziś pokazuje szarą
sylwetkę (placeholder) albo wycinek głowy z ludzika na mapie. Zamawiamy **tylko portrety do tych
medalionów**.

Ludziki chodzące po mapie **nie są** częścią zamówienia – gra rysuje je kodem (decyzja właściciela z 24 XI 2026:
„wszystko, co na mapie, rysujemy kodem”).

## Format każdego pliku

| Cecha | Wartość |
|---|---|
| Kadr | głowa i ramiona, postać zwrócona lekko w prawo (w stronę bohatera) |
| Rozmiar | 256×256 px (gra pokazuje 50–70 px; zostawiamy zapas na duże ekrany) |
| Tło | przezroczyste albo jednolite ciemne (#241a12); bez ramki – ramkę rysuje gra |
| Plik | PNG lub WebP bezstratny, nazwa dokładnie jak w tabelach (małe litery, bez polskich znaków) |
| Styl | jak portrety bohatera 01–25 (`public/portrety/bohater_NN.webp`): żywe kolory, czytelna twarz w 64 px |
| Spójność | ten sam strój i kolory, co ludzik na mapie (opisy niżej), żeby gracz poznał, kto mówi |

## A. Postacie unikalne (jeden portret na postać)

Oznaczenie: **U** = postać unikalna, występuje w grze raz.

### A1. Nabór do straży (samouczek – pierwsze, co widzi nowy gracz) – PRIORYTET 1

| Plik | Kto | Wygląd ludzika na mapie |
|---|---|---|
| `nabor_dowodca` | U · Dowódca naboru | mundur straży, granatowa czapka, czerwony płaszcz, ciemne włosy |
| `nabor_urzednik` | U · Urzędnik straży (też „Posterunek straży”) | mundur straży, siwe krótkie włosy, mankiety |
| `nabor_trener` | U · Trener | mundur z podwiniętymi rękawami, pas, ciemna jeżyk, śniada cera |
| `nabor_tadeusz` | U · Tadeusz, rekrut | mundur rekruta, brązowe krótkie włosy |
| `nabor_julka` | U · Julka, rekrutka | mundur rekruta, czarne włosy w kucyk |

Pierwsze trzy są już podpięte w kodzie: wystarczy wrzucić plik do `public/portrety/` i dopisać nazwę
w `src/content/portrety.ts`.

### A2. Stałe postacie z miasta – PRIORYTET 2

| Plik | Kto | Wygląd |
|---|---|---|
| `mag` | U · Mag Albrecht | fioletowa szata, spiczasta czapka ze złotym zdobieniem, długie siwe włosy, kostur |
| `margo` | U · Siostra Margo | ciemny strój, biały kaptur |
| `marek` | U · Dziadek Marek | siwe krótkie włosy, kaszkiet, brązowa kurtka |
| `iwonka` | U · Babcia Iwonka | siwy kok, różowa bluzka, szal |
| `grazynka` | U · Babcia Grażynka (Garbów) | siwy kok, zielona bluzka, czerwony szal |
| `luigi` | U · Luigi | śniada cera, czarna jeżyk, czerwona koszula |
| `martin` | U · Martin | rude włosy, turkusowa kurtka, zielony płaszcz |
| `sedzia` | U · Sędzia Areny | ciemny płaszcz, cylinder, siwe włosy |
| `gladiator` | U · Mechaniczny Gladiator | mosiężny automat |
| `elzet` | U · Elzet 10 (robot) | parujący robot |
| `pies` | U · Pies z Guliwera | czarno-biały pies (opcjonalnie) |

### A3. Postacie z misji fabularnych – PRIORYTET 3

„Serce Zębatka” (na produkcji):

| Plik | Kto |
|---|---|
| `misja_hela_trybik` | U · Hela Trybik (Targi Lublin) |
| `misja_bruno` | U · Cukiernik Bruno |
| `misja_bolek` | U · Maszynista Bolek |
| `misja_feliks` | U · Zawiadowca Feliks |
| `misja_wit` | U · Strażnik Bramy Wit |
| `misja_leon` | U · Stróż latarni Leon |
| `misja_lasuch` | U · Herszt Łasuch |
| `misja_zbroslaw` | U · Strażnik zamkowy Zbrosław |
| `misja_ignacy` | U · Zegarmistrz Ignacy |

„Czarci Wyrok” (serwer testowy) i kolejne historie – **do uzupełnienia** z właścicielem, kiedy będą gotowe.

## B. NPC – po 20 wariantów każdego rodzaju

Te osoby występują w grze wiele razy, więc potrzebujemy 20 różnych twarzy na rodzaj. Gra przypisze
każdej osobie jeden wariant na stałe (ta sama osoba zawsze z tą samą twarzą).

Warianty mają się różnić:

- **kolorem skóry:** 8 odcieni, od bardzo jasnej do bardzo ciemnej, mniej więcej po równo,
- **włosami:** fryzura i kolor (blond, rudy, brąz, czarny, siwy; u starszych więcej siwych i łysin),
- **strojem:** kolory i dodatki (czapka, szal, okulary, wąsy, broda u dorosłych mężczyzn).

Nazwy plików: `<rodzaj>_01` … `<rodzaj>_20`.

### B1. Mieszkańcy (przechodnie, osoby z prośbami) – PRIORYTET 1

| Rodzaj (nazwa pliku) | Kto | Sztuk |
|---|---|---|
| `mieszkaniec_m_dorosly` | mężczyzna dorosły | 20 |
| `mieszkaniec_k_dorosla` | kobieta dorosła | 20 |
| `mieszkaniec_m_starszy` | starszy pan | 20 |
| `mieszkaniec_k_starsza` | starsza pani | 20 |
| `mieszkaniec_m_dziecko` | chłopiec | 20 |
| `mieszkaniec_k_dziecko` | dziewczynka | 20 |

### B2. Role w mieście – PRIORYTET 2

| Rodzaj | Kto | Sztuk |
|---|---|---|
| `gazeciarz` | gazeciarz i gazeciarka (dzieci, kaszkiet, torba gazet) – mogą być pół na pół | 20 |
| `woznica` | woźnica i konduktor (dworce: płaszcz, cylinder albo czapka kolejarza) | 20 |
| `kapitan` | kapitan portu (granatowy płaszcz z mosiądzem, czapka) | 20 |
| `straganiarz` | kupiec przy straganie (fartuch, kaszkiet) | 20 |

### B3. Ludzie za ladą w budynkach – DO DECYZJI WŁAŚCICIELA

Dziś w tych miejscach medalion pokazuje szyld budynku. Jeśli właściciel zechce twarze, to po 20 sztuk na rodzaj:

`sprzedawca`, `bibliotekarka`, `urzednik`, `policjant`, `alchemik`, `mechanik`, `hotelarz`, `bankier`,
`lekarz`, `nauczyciel`.

## Kolejność dostaw

1. **Próba:** `nabor_dowodca` + 2 warianty `mieszkaniec_k_dorosla` (różna skóra i włosy) – do akceptacji
   stylu przez właściciela.
2. A1, potem B1.
3. A2 i B2.
4. A3 i to, co właściciel dopisze w B3.

## Po stronie programisty, po dostawie

- **Unikalni:** plik do `public/portrety/<nazwa>.webp` plus nazwa w `src/content/portrety.ts`. Nabór jest już
  podpięty, stałe postacie podpinają się po nazwie arkusza.
- **NPC:** trzeba dopisać wybór wariantu według płci, wieku i ziarna osoby (`LudzieChibi`). To mała zmiana,
  zrobię ją razem z pierwszą dostawą B1.
