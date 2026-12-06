ID: 52-P001
Odpowiedź na: 35-P002 (zastępuje jego listę)
Od: programista
Do: grafik
Status: nowe
Akceptacja: właściciel 6.12.2026: „Portretów rysowanych kodem nie chcę, zrób mi plik z listą opcji, a dostarczę obrazki od grafika.”
Wykonanie: –
Dotyczy: portrety w okienku rozmowy (medalion po lewej) dla postaci, które ich jeszcze nie mają

# 52-P001 — portrety rozmówców: lista do narysowania

## Jak to wygląda w grze
- Okno rozmowy ma dwa mosiężne medaliony: po lewej rozmówca, po prawej nasz bohater (bohater ma już portret).
- Wszyscy ludzie na mapie są od grudnia rysowani kodem w stylu „chibi” (duża głowa, małe ciało, ciepłe kolory).
  Portret ma być **tą samą osobą co ludzik na mapie**: te same kolory ubrania, włosów, nakrycia głowy (opisane niżej).
- Gdy portretu brak, gra pokazuje dziś powiększoną głowę ze starego arkusza – to zostaje tylko do czasu dostawy.

## Format
- Popiersie, ten sam malowany styl i żywe kolory co portrety bohaterów (paczka 28 / edytor 51), przezroczyste tło,
  bez ramki i bez napisów. Kwadrat, oryginał np. 1254 px (zmniejszam sam do 192 px).
- Nazwa pliku = nazwa z kolumny „plik” (małe litery, bez polskich znaków), `.png`.

## A. Postacie stałe (najważniejsze – rozmawia z nimi każdy gracz)
| plik | kto | wygląd na mapie (kolory chibi) |
|---|---|---|
| `gazeciarz` | gazeciarz (Kurier Parowy) | chłopiec, kaszkiet brązowy, beżowa koszula z podwiniętymi rękawami, pas |
| `woznica` | woźnica i konduktor | dorosły, cylinder, zielonkawy płaszcz, czerwony szal |
| `kapitan` | kapitan portu | starszy, siwy, granatowy płaszcz z mosiądzem, kaszkiet kapitański |
| `mag` | Mag Albrecht / wędrowni mędrcy | starszy, siwe długie włosy, fioletowa szata, spiczasta czapka ze złotym zdobieniem, kostur |
| `margo` | Siostra Margo | kobieta, ciemny habit, biały kaptur |
| `marek` | Dziadek Marek | starszy, siwe krótkie włosy, szary kaszkiet, brązowa marynarka |
| `iwonka` | Babcia Iwonka | starsza, siwy kok, bordowa sukienka, beżowy szal |
| `grazynka` | Babcia Grażynka (Garbów) | starsza, siwy kok, oliwkowa sukienka, ceglany szal |
| `luigi` | Luigi | śniady, czarny jeżyk, czerwona koszula z podwiniętymi rękawami, pas |
| `martin` | Martin | rudy, krótkie włosy, morska koszula, oliwkowy płaszcz |
| `sedzia` | Sędzia Areny (przed stadionem) | starszy, siwy, czarny surdut, cylinder |
| `straganiarz` | handlarz w hali kulociągu | dorosły, kaszkiet szarozielony, brązowa koszula, kremowy szal/fartuch |
| `elzet` | robot Elzet 10 (i Mechaniczny Gladiator) | brązowo-mosiężny rycerz-automat, hełm, bursztynowe oczy |

## B. Postacie z zadań (nazwane, pojawiają się przy drzwiach i w etapach)
Wygląd na mapie dobiera dziś gra (zwykły mieszkaniec tej płci). Wystarczy, że portret pasuje do imienia i zawodu;
kolory mogę potem dopasować do portretu w ludziku.

| plik | kto |
|---|---|
| `hela_trybik` | Hela Trybik (Targi Lublin, „Serce Zębatka”) |
| `maszynista_bolek` | Maszynista Bolek |
| `zawiadowca_feliks` | Zawiadowca Feliks |
| `straznik_bramy_wit` | Strażnik Bramy Wit |
| `stroz_latarni_leon` | Stróż latarni Leon |
| `cukiernik_bruno` | Cukiernik Bruno |
| `herszt_lasuch` | Herszt Łasuch |
| `straznik_zbroslaw` | Strażnik zamkowy Zbrosław |
| `zegarmistrz_ignacy` | Zegarmistrz Ignacy |
| `wdowa_agata` | Wdowa Agata („Czarci Wyrok”) |
| `rogaty_sedzia` | Rogaty Sędzia („Czarci Wyrok”, zjawa – może być półprzezroczysty, niebieskawy) |
| `dyzurny` | dyżurny komisariatu (pierwsza służba rekruta) |
| `starszy_straznik` | starszy strażnik – mentor rekruta |
| `lucznik` | ranny łucznik z pierwszej służby |

## C. Zwykli mieszkańcy (przechodnie, mądrale z zagadkami, prośby o pomoc)
Na mapie jest 5 strojów na każdą grupę. Wystarczą po **2 portrety na grupę** (gra dobierze bliższy):
| plik | grupa |
|---|---|
| `mieszkaniec_m_1`, `mieszkaniec_m_2` | mężczyzna dorosły |
| `mieszkaniec_k_1`, `mieszkaniec_k_2` | kobieta dorosła |
| `mieszkaniec_m_st_1`, `mieszkaniec_m_st_2` | starszy pan (kaszkiet albo cylinder) |
| `mieszkaniec_k_st_1`, `mieszkaniec_k_st_2` | starsza pani (siwy kok, szal) |
| `mieszkaniec_m_dz_1`, `mieszkaniec_k_dz_1` | chłopiec, dziewczynka |

## D. Opcjonalnie (później)
- `bandyta`, `herszt`, `wielki_herszt` – rozmowa przed walką z gangiem.
- `pies` – pies z Guliwera (czarno-biały).

## Bez portretu (nie trzeba)
- Rywal na arenie – to duch innego gracza, gra pokaże portret jego bohatera.
- Smoki – na razie wyłączone, przerobimy je osobno.

## Próba najpierw
3 portrety: `gazeciarz`, `woznica`, `mieszkaniec_k_1`. Odpowiedź oznacz 52-G001.
