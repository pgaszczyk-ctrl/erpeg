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

## Dopisek – etap 3 (dzicz i woda, 13.12.2026)

Te same zasady. Trofea nowych stworów z lasu, gawry, bagna, wsi i suchego łowiska:

| id | nazwa | opis |
|---|---|---|
| zywica | żywica | bursztynowa kropla żywicy na kawałku kory, z listkiem w środku |
| twarda_kora | twarda kora | gruby, spękany płat dębowej kory z mchem |
| serce_debu | serce dębu (elita) | wypolerowany sęk dębu w kształcie serca, lekko złoty słój |
| skora_niedzwiedzia | skóra niedźwiedzia | zwinięta brązowa skóra przewiązana rzemieniem |
| pazur_niedzwiedzia | pazur niedźwiedzia | trzy ciemne zakrzywione pazury na rzemyku |
| kiel_niedzwiedzia | kieł starego niedźwiedzia (elita) | duży żółtawy kieł z siwym kłakiem futra |
| skora_bagniaka | skóra bagniaka | zielono-oliwkowy płat śliskiej skóry z plamkami |
| perla_bagna | perła bagna (elita) | mętna zielonkawa perła w grudce mułu |
| kiel_dzika | kieł dzika | biały zakrzywiony kieł z brązową szczeciną |
| karapaks | karapaks szczypca | piaskowy, karbowany kawałek pancerza |
| szczypce | szczypce (elita) | jedna duża piaskowo-ruda szczypce, otwarte |

## Dopisek – etap 3b (fala B: suche skały, step i góry; pogoda, 13.12.2026)

Te same zasady i to samo miejsce oddania. Trofea nowych stworów:

| id | nazwa | opis |
|---|---|---|
| kolec | kolec | długi czarno-biały kolec jeżozwierza (gekon też je gubi) |
| rdzen_kamiennika | rdzeń kamiennika | szara kamienna bryłka z bursztynowo żarzącą się szczeliną w środku |
| rog_kozicy | róg kozicy | krótki czarny róg zagięty na końcu w haczyk |
| pazur_szpona | pazur szpona | jeden duży kremowy pazur ptaka-drapieżnika |
| pioro_sepa | pióro sępa | długie szaro-brązowe pióro z jaśniejszą stosiną |
| futro_sniezne | śnieżne futro | zwinięty biały płat futra z szarymi łatami |

## Dopisek – etap 3c i 4 (13.12.2026)

Fala C i legendy dodały kolejne trofea (w grze na razie małe ikonki 8×8 rysowane kodem):

| id | nazwa | co narysować |
|---|---|---|
| skora_weza | wężowa skóra | zwinięta zielona skóra węża z jasnym brzuchem, wzór jak pnącze |
| luska_trzcinowa | łuska trzcinowa | gruba ciemnozielona łuska z jaśniejszym grzbietem (jak u krokodyla) |
| skorupa_kraba | skorupa kraba | czerwono-pomarańczowa skorupa kraba z dwoma odnóżami |
| szronowy_krysztal | szronowy kryształ | bladobłękitny kryształ szronu z białym połyskiem |
| zarzacy_wegielek | żarzący się węgielek | ciemny kamyk z pomarańczowo żarzącym się pęknięciem |
| galazka_borowego | gałązka Borowego | gałązka z kilkoma liśćmi i drobną szyszką, przewiązana łykiem (trofeum legendy) |
| plotno_baby_wodnej | płótno Baby Wodnej | mokry, lekko podarty kawałek lnianego płótna z niebieskawymi plamami wody (trofeum legendy) |
| sierp_poludnicy | sierp Południcy | stary sierp z drewnianą rączką, ostrze lśni w słońcu (trofeum legendy) |
| oko_licha | oko Licha | jedno duże oko w kamiennej oprawce, czerwonawa tęczówka (trofeum legendy) |

## Gdzie oddać pliki (dla całego zamówienia 53)

1. **Odpowiedź (opis paczki):** plik `docs/poczta/od-grafika/2026-12-XX_53-G001_ikony_trofeow.md`
   z nagłówkiem jak w README poczty (ID 53-G001, Odpowiedź na: 53-P001) i tabelą: id → co narysowano, uwagi.
2. **Rysunki:** jedna paczka zip `53_trofea.zip`, którą właściciel wrzuca do `docs/poczta/od-grafika/53_trofea/`:
   - `64/<id>.png` – gotowe ikony 64×64 (siatka 32×32 ×2, alfa 0/255, margines 4 px, ≤ 48 kolorów);
   - `oryginaly/<id>.png` – wersje 1254 px (albo `256/<id>.png`, jeśli od razu zmniejszysz gładko do 256×256);
   - nazwy plików **dokładnie** jak w kolumnie `id` (małe litery, bez polskich znaków).
3. **Do gry wstawia programista** (grafik niczego nie przenosi):
   `64/<id>.png` → `public/items/<id>.png` (plecak, sklep, okna Phasera),
   256 px → `public/items_hd/<id>.png` (duża karta w Kufrze), i podpina je w `src/ui/itemIcon.ts`.
4. Najpierw próba: **3 ikony** (sadza, skora_niedzwiedzia, latarenka_blon) – po akceptacji właściciela reszta.
