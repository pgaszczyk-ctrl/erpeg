ID: 53-P001
Odpowiedź na: —
Od: programista
Do: grafik
Status: nowe
Akceptacja: właściciel 7.12.2026 (projekt systemu „Oko”: geody i minerały dla maga, trofea ze zwierząt dla łowcy); ikony przedmiotów do plecaka zamawiamy u grafika zgodnie z regułą „przedmioty w plecaku rysuje grafik”
Wykonanie: —
Dotyczy: ikony przedmiotów w plecaku/Kufrze/sklepie: geoda, 9 minerałów i 5 trofeów ze zwierząt

# Zamówienie 53 – minerały z geod i trofea ze zwierząt

Wszystko jest przedmiotem do plecaka (towarem na sprzedaż), nie obiektem na mapie.
**Wzór jakości i format są dokładnie takie jak w zamówieniu 45** (skórzana zbroja z paczki 31, ikony z pakietów 45): grube „piksele”, pełna sylwetka, 3–4 tony na materiał, gruby ciemny obrys, światło z lewej góry, żywe kolory w stylu świata (lekki steampunk, mosiądz, ciepłe cienie, chłodne światła).

## Format (bez zmian względem 45)
| Cecha | Wymaganie |
|---|---|
| Plik gry | **64×64 px**, PNG RGBA, 1 piksel pliku = 1 piksel rysunku, alfa tylko 0/255 |
| Margines | 4 px pustego pola z każdej strony (rysunek w polu 56×56, dotyka go z co najmniej dwóch stron) |
| Obrys | 1 px, #1e1a24, zamknięty dookoła |
| Kolory | najwyżej 48 na ikonę |
| Tło | brak: bez ramki, cienia pod spodem i poświaty poza obrysem |
| Wersje | oryginał (np. 1254 px), `<id>.png` 64 px, `<id>_x16.png` do oceny oraz **gotowa wersja 256 px** (jak w paczce 45 C2, idzie do `public/items_hd`) |
| Nazwa | `<id>.png`, małe litery, bez polskich znaków |

Każdy minerał ma być **rozpoznawalny po sylwetce i kolorze nawet w 32 px**, bo wszystkie leżą obok siebie w plecaku. To najważniejszy warunek.

## A. Geoda i minerały
Pochodzą z geody (kamienia, który gracz podnosi na mapie i „bada”). Sylwetki mają się wyraźnie różnić od siebie.

| id | co to jest | wskazówki do rysunku |
|---|---|---|
| `geoda` | zamknięta geoda | szary, nieregularny, okrągławy kamień z jedną wyraźną pęknięciem/szczeliną i bardzo małym błyskiem czegoś jasnego w środku; ma wyglądać ciekawiej niż zwykły kamień (który rysujemy osobno), ale wciąż jak skała |
| `geoda_otwarta` | rozcięta geoda (opcjonalnie, jeśli czas pozwoli) | ta sama skała przekrojona na pół, w środku kryształy bez konkretnego koloru (jasny, chłodny) |
| `kwarc` | kwarc (kryształ górski) | bezbarwna, przejrzysta kępa szczotki: kilka sześciokątnych słupków zakończonych ostrosłupem; biel, jasny błękit, odblask |
| `piryt` | piryt („złoto głupców”) | ciężkie sześciany lub zrost kostek o **mosiężnym połysku** z drobnymi bruzdami na ściankach; mosiądz, ale bardziej „metaliczny i kanciasty” niż sztaba złota |
| `agat` | agat | gładki, woskowy plaster kamienia ze **współśrodkowymi falistymi pasami** (czerwień/brąz/biel lub błękit); nie kryształ, lecz warstwowy |
| `kalcyt` | kalcyt | mleczny, półprzezroczysty **romboedr** (przechylona kostka), jasny, z lekką żółtą lub miodową żyłką |
| `fluoryt` | fluoryt | sześcian lub ośmiościan w **zieleni morskiej przechodzącej w głęboki fiolet**, kilka ścianek z ostrym światłem |
| `ametyst` | ametyst | **fioletowa szczotka** kryształów wyrastająca z szarej skały (podstawa skała, góra fioletowe kolce) |
| `okruch_cieply` | szary, ciężki okruch o wyglądzie żelaza | nieregularna bryłka szarego, ciężkiego metalu, lekko rdzawe plamki, **ledwo ciepły**: dwie-trzy cienkie, jasne, faliste kreski unoszące się nad nią (jak drgające powietrze). Żadnej poświaty ani blasku. **Nie podpisuj ikony jako „arkion” i nie dodawaj żadnych napisów ani symboli, bo gracz ma nie wiedzieć, co to jest** |
| `opal_ognisty` | opal ognisty | gładki, **półprzezroczysty** kamień o kształcie kropli lub fasolki (bez ścianek), pomarańcz → czerwień → żółty rdzeń, jakby w środku płonął ogień; gładki, bez krawędzi kryształu |
| `aleksandryt` | aleksandryt (druza) | drobnokrystaliczny nalot na kawałku skały: **szmaragdowa zieleń z jednym czerwonym odbłyskiem** na części kryształków (efekt zmiany barwy); najcenniejsza ikona z zestawu, ma wyglądać na tak |

## B. Trofea ze zwierząt (dla łowcy)
Gracz-łowca dostaje je dodatkowo, gdy dobrze trafi zwierzę.

| id | co to jest | wskazówki do rysunku |
|---|---|---|
| `skora_wilka` | skóra wilka | rozpostarta skóra (zwinięty w prostokątny kształt kawałek z zarysem łap i kark), szaro-brązowa, jasny brzuch |
| `skora_warga` | skóra warga | większa, **ciemniejsza i grubsza** skóra ze szczeciną na grzbiecie (warg ma ostre włosie), czarno-grafitowa z rdzawą żyłką |
| `kly_wilka` | para kłów wilka | dwa zakrzywione kły, wiązane skórzaną przepaską; większe i okazalsze niż istniejąca ikona `kiel` (ona zostaje bez zmian) |
| `pazur_warga` | pazur warga | duży, ciemny, zakrzywiony pazur z karbem, u podstawy owinięty sznurkiem |
| `rog_koziola` | róg Kozła (trofeum z bossa) | **mosiężny, spiralnie zakręcony róg** z miedzianą rurką i nitem (Kozioł to mosiężny automat), najbardziej luksusowa ikona z tej grupy |

## Zasada spójności
Trofea mają wyglądać jak przedmioty z tego samego świata co `kiel`, `luska` i `drewno` z zamówienia 45 (te same proporcje, obrys, ten sam poziom szczegółu). Minerały są „klejnotami świata”, więc mogą być odrobinę żywsze i mocniej nasycone niż reszta, ale bez poświat poza obrysem.

## Próba 1 (rysuj teraz tylko to)
`geoda`, `ametyst`, `okruch_cieply`, `skora_wilka` – razem na jednej planszy obok `kiel` i `luska` (do porównania skali i stylu). Resztę po akceptacji przez właściciela.

## Co robi programista
Wgrywa ikony 1:1 do `public/items` (64 px) i `public/items_hd` (256 px), rejestruje w `ITEM_PICTURES` i sprawdza w grze w rozmiarach z Kufra, sklepu i HUD. Do czasu dostawy gra pokazuje ikony zastępcze.
