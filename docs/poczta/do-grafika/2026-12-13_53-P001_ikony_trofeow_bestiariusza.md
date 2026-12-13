ID: 53-P001
Odpowiedź na: –
Od: programista
Do: grafik
Status: nowe
Akceptacja: czeka na właściciela
Wykonanie: –
Dotyczy: ikony trofeów z nowych stworów (atlas bestiariusza, etap 2a)

# Ikony trofeów – 8 sztuk

Nowe stwory (szczur, Szczurzy Król, kopacz, stary kopacz, pająk, duża tkaczka) zostawiają trofea, które gracz
sprzedaje w sklepie. Na razie w plecaku są małe zastępcze ikonki 8×8 rysowane kodem. Proszę o ikony plecaka
w tym samym formacie co zamówienie 45 (wzór: `public/proby31/skorzana_zbroja.png`):
64×64 PNG, 1 px pliku = 1 px rysunku, alfa 0/255, margines 4 px, ≤ 48 kolorów, wyraźny ciemny obrys,
plus wersja 1254 px (z niej robimy 256 px do Kufra).

| id pliku | nazwa w grze | opis |
|---|---|---|
| `szczurzy_zab` | szczurzy ząb | żółtawy, lekko zakrzywiony siekacz |
| `pazur_kopacza` | twardy pazur | jasny, gruby pazur z kawałkiem brązowego futra/ziemi u nasady |
| `nic_pajecza` | nić pajęcza | srebrzysty zwój cienkiej nici na patyku |
| `wloczka` | włóczka | czerwono-różowy kłębek włóczki z luźną nitką (wariant „Bez pająków” – zero pająków na ikonie) |
| `ogon_krola` | splątane ogony Króla | różowe szczurze ogony splecione w supeł (bez ciał szczurów) |
| `zloty_pazur` | złoty pazur kopacza | pazur jak wyżej, ale złoto-mosiężny, z połyskiem |
| `jedwab_tkaczki` | jedwab tkaczki | złożony kawałek białego, lśniącego materiału |
| `motek` | złoty motek | złocisty motek włóczki z dwoma drutami (wariant „Bez pająków”) |

Rysunki stworów na mapie robimy kodem – tu tylko ikony przedmiotów w plecaku.

## Dopisek – fala A (etap 2b, 13.12.2026)

Te same zasady (64×64, siatka 32×32 ×2, twarde krawędzie). Dziś rysowane kodem 8×8 (`src/art.ts` TROFEA_RYS):

| id | nazwa | opis |
|---|---|---|
| sadza | sadza | garść ciepłej sadzy, czarno-grafitowa, z pomarańczowym żarem w środku |
| rdzawy_pancerzyk | rdzawy pancerzyk | owalny pancerzyk żuczka, rdzawy, z pęknięciem |
| zebatki | zębatki | dwie mosiężne zębatki zazębione |
| sprezyna | sprężyna Tarana | gruba mosiężna sprężyna z kluczykiem |
| blona_skrzydla | błona skrzydła | skrzydło nietoperza rozpięte na kościach |
| koci_was | koci wąs | dwa długie białe wąsy |
| mosiezny_zawor | mosiężny zawór | zawór z czerwonym kółkiem |
| zab_skrzyniaka | ząb skrzyniaka | biały kieł w drewnianej drzazdze z okuciem |

Talizmany z trofeów (ikony przedmiotów, 64×64 jak zamówienie 45): latarenka_blon (latarenka z błon gacka na drucie, w środku żarząca się sadza), szczurzy_naszyjnik, kocie_oko (szkiełko owinięte wąsami), zebaty_bieg (mały mechanizm z 5 zębatek), rdzawy_napiersnik, zawor_golema.
