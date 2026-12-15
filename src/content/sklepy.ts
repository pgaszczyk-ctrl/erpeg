// ============================================================================
//  SKLEPY, SZKOŁY I OWOCE
//  Sklepy są w prawdziwych Biedronkach, Lidlach, Lewiatanach i Delikatesach
//  Centrum (z mapy OpenStreetMap), szkoły umiejętności w prawdziwych szkołach.
//  Chochlik ma 3 punkty życia: kijkiem potrzeba 3 uderzeń.
// ============================================================================

// Broń, zbroje i umiejętności są teraz w przedmioty.ts.

/** Odkup zwykłego sprzętu; zużycie pomniejsza cenę, zepsuty przedmiot wart jest co najmniej 1 monetę. */
export const SKUP_SPRZETU = { czescCeny: 0.4 };

// ----------------------------------------------------------------------------
//  OWOCE – rosną na działkach, trawnikach i w parkach. Drzewo strąca się
//  mieczem: każde uderzenie zrzuca jeden owoc (2–5 na drzewo). Owoce
//  sprzedaje się w sklepie. Po ponownym uruchomieniu gry drzewa odrastają.
// ----------------------------------------------------------------------------
// Grzyby, warzywa i drewno leżą w plecaku tak jak owoce i też sprzedaje się je
// w sklepie. W plecaku liczy się grupa (owoce, warzywa, grzyby, drewno): jedna
// grupa = jedno miejsce, a to, ile jest czego, gra pamięta tylko do sprzedaży
// (różne ceny). W innych krajach mogą dojść inne owoce i warzywa.
export type Owoc = 'jablko' | 'sliwka' | 'winogrono' | 'marchewka' | 'brokul' | 'salata' | 'ziemniak' | 'kapusta' | 'burak' | 'dynia' | 'grzyb' | 'drewno' | 'chrust' | 'luska' | 'ruda_zelaza' | 'miedz' | 'wegiel' | 'kiel' | 'mikstura' | 'kamien'
  | 'szczurzy_zab' | 'pazur_kopacza' | 'nic_pajecza' | 'wloczka' | 'ogon_krola' | 'zloty_pazur' | 'jedwab_tkaczki' | 'motek'
  | 'sadza' | 'rdzawy_pancerzyk' | 'zebatki' | 'sprezyna' | 'blona_skrzydla' | 'koci_was' | 'mosiezny_zawor' | 'zab_skrzyniaka'
  | 'zywica' | 'twarda_kora' | 'serce_debu' | 'skora_niedzwiedzia' | 'pazur_niedzwiedzia' | 'kiel_niedzwiedzia' | 'skora_bagniaka' | 'perla_bagna' | 'kiel_dzika' | 'karapaks' | 'szczypce'
  | 'kolec' | 'rdzen_kamiennika' | 'rog_kozicy' | 'pazur_szpona' | 'pioro_sepa' | 'futro_sniezne'
  | 'skora_weza' | 'luska_trzcinowa' | 'skorupa_kraba' | 'szronowy_krysztal' | 'zarzacy_wegielek' | 'zarowy_tryb' | 'lont' | 'luska_naboju' | 'parowa_ostroga' | 'luska_kajmana' | 'zab_kajmana' | 'zloty_kiel_kajmana'
  | 'galazka_borowego' | 'plotno_baby_wodnej' | 'sierp_poludnicy' | 'oko_licha';
export type Grupa = 'owoce' | 'warzywa' | 'grzyby' | 'drewno' | 'surowce' | 'mikstury' | 'kamienie';

/** jadalne – czy można to zjeść, żeby się leczyć (drewna się nie je). */
/** `wielu` = dopełniacz liczby mnogiej („+5 jabłek” w powiadomieniach HUD-u). */
export const OWOCE: Record<Owoc, { nazwa: string; mnoga: string; wielu: string; cena: number; jadalne: boolean; grupa: Grupa }> = {
  jablko: { nazwa: 'jabłko', mnoga: 'jabłka', wielu: 'jabłek', cena: 2, jadalne: true, grupa: 'owoce' },
  sliwka: { nazwa: 'śliwka', mnoga: 'śliwki', wielu: 'śliwek', cena: 3, jadalne: true, grupa: 'owoce' },
  winogrono: { nazwa: 'winogrono', mnoga: 'winogrona', wielu: 'winogron', cena: 5, jadalne: true, grupa: 'owoce' },
  marchewka: { nazwa: 'marchewka', mnoga: 'marchewki', wielu: 'marchewek', cena: 2, jadalne: true, grupa: 'warzywa' },
  brokul: { nazwa: 'brokuł', mnoga: 'brokuły', wielu: 'brokułów', cena: 3, jadalne: true, grupa: 'warzywa' },
  salata: { nazwa: 'sałata', mnoga: 'sałata', wielu: 'sałat', cena: 3, jadalne: true, grupa: 'warzywa' },
  // Z pól (overhaul 09, src/gen/pola.ts), ceny wg POLA.md (do decyzji właściciela; pokrętło cen zbiorów działa i na nie).
  ziemniak: { nazwa: 'ziemniak', mnoga: 'ziemniaki', wielu: 'ziemniaków', cena: 2, jadalne: true, grupa: 'warzywa' },
  kapusta: { nazwa: 'kapusta', mnoga: 'kapusty', wielu: 'kapust', cena: 4, jadalne: true, grupa: 'warzywa' },
  burak: { nazwa: 'burak', mnoga: 'buraki', wielu: 'buraków', cena: 2, jadalne: true, grupa: 'warzywa' },
  dynia: { nazwa: 'dynia', mnoga: 'dynie', wielu: 'dyń', cena: 6, jadalne: true, grupa: 'warzywa' },
  grzyb: { nazwa: 'grzyb', mnoga: 'grzyby', wielu: 'grzybów', cena: 1, jadalne: true, grupa: 'grzyby' },
  drewno: { nazwa: 'drewno', mnoga: 'drewno', wielu: 'drewna', cena: 12, jadalne: false, grupa: 'drewno' },
  // Z drzewa ściętego bez siekiery (właściciel, 5 X 2026); leży w plecaku razem z drewnem.
  chrust: { nazwa: 'chrust', mnoga: 'chrust', wielu: 'chrustu', cena: 3, jadalne: false, grupa: 'drewno' },
  // Łup ze smoków (content/smoki.ts), na przyszłe wytwarzanie u kowala (właściciel 7.10.2026); na razie do sprzedania.
  ruda_zelaza: { nazwa: 'ruda żelaza', mnoga: 'rudy żelaza', wielu: 'rudy żelaza', cena: 30, jadalne: false, grupa: 'surowce' },
  // Z żył w jaskiniach i kopalniach (content/kopalnie.ts, właściciel 25.11.2026); na przyszłe wytwarzanie u kowala.
  miedz: { nazwa: 'ruda miedzi', mnoga: 'rudy miedzi', wielu: 'rudy miedzi', cena: 45, jadalne: false, grupa: 'surowce' },
  wegiel: { nazwa: 'węgiel', mnoga: 'węgiel', wielu: 'węgla', cena: 15, jadalne: false, grupa: 'surowce' },
  luska: { nazwa: 'łuska smocza', mnoga: 'łuski smocze', wielu: 'łusek smoczych', cena: 40, jadalne: false, grupa: 'surowce' },
  // Łup z wilków/wargów (właściciel 26.10.2026, admin „🐺 Stworki”); na razie tylko do sprzedania.
  kiel: { nazwa: 'kieł', mnoga: 'kły', wielu: 'kłów', cena: 15, jadalne: false, grupa: 'surowce' },
  // Trofea bestiariusza (atlas, etap 2a, 13.12.2026; content/bestiariusz.ts). Wymienia się je na złoto w sklepie (właściciel:
  // „trofea wymieniamy na złoto”); później talizmany (etap 2b). Przy „Bez pająków” nić i jedwab to włóczka i motek. WARTOŚCI DO TESTU.
  szczurzy_zab: { nazwa: 'szczurzy ząb', mnoga: 'szczurze zęby', wielu: 'szczurzych zębów', cena: 6, jadalne: false, grupa: 'surowce' },
  pazur_kopacza: { nazwa: 'twardy pazur', mnoga: 'twarde pazury', wielu: 'twardych pazurów', cena: 14, jadalne: false, grupa: 'surowce' },
  nic_pajecza: { nazwa: 'nić pajęcza', mnoga: 'nici pajęcze', wielu: 'nici pajęczych', cena: 12, jadalne: false, grupa: 'surowce' },
  wloczka: { nazwa: 'włóczka', mnoga: 'włóczki', wielu: 'włóczek', cena: 12, jadalne: false, grupa: 'surowce' },
  ogon_krola: { nazwa: 'splątane ogony Króla', mnoga: 'splątane ogony Króla', wielu: 'splątanych ogonów Króla', cena: 90, jadalne: false, grupa: 'surowce' },
  zloty_pazur: { nazwa: 'złoty pazur kopacza', mnoga: 'złote pazury kopacza', wielu: 'złotych pazurów kopacza', cena: 90, jadalne: false, grupa: 'surowce' },
  jedwab_tkaczki: { nazwa: 'jedwab tkaczki', mnoga: 'jedwab tkaczki', wielu: 'jedwabiu tkaczki', cena: 90, jadalne: false, grupa: 'surowce' },
  motek: { nazwa: 'złoty motek', mnoga: 'złote motki', wielu: 'złotych motków', cena: 90, jadalne: false, grupa: 'surowce' },
  // Fala A (etap 2b): trofea – na złoto u kupca i na talizmany w warsztacie (content/talizmany.ts).
  sadza: { nazwa: 'sadza', mnoga: 'sadza', wielu: 'garści sadzy', cena: 8, jadalne: false, grupa: 'surowce' },
  rdzawy_pancerzyk: { nazwa: 'rdzawy pancerzyk', mnoga: 'rdzawe pancerzyki', wielu: 'rdzawych pancerzyków', cena: 6, jadalne: false, grupa: 'surowce' },
  zebatki: { nazwa: 'zębatki', mnoga: 'zębatki', wielu: 'zębatek', cena: 18, jadalne: false, grupa: 'surowce' },
  sprezyna: { nazwa: 'sprężyna Tarana', mnoga: 'sprężyny Tarana', wielu: 'sprężyn Tarana', cena: 90, jadalne: false, grupa: 'surowce' },
  blona_skrzydla: { nazwa: 'błona skrzydła', mnoga: 'błony skrzydeł', wielu: 'błon skrzydeł', cena: 7, jadalne: false, grupa: 'surowce' },
  koci_was: { nazwa: 'koci wąs', mnoga: 'kocie wąsy', wielu: 'kocich wąsów', cena: 10, jadalne: false, grupa: 'surowce' },
  mosiezny_zawor: { nazwa: 'mosiężny zawór', mnoga: 'mosiężne zawory', wielu: 'mosiężnych zaworów', cena: 120, jadalne: false, grupa: 'surowce' },
  zab_skrzyniaka: { nazwa: 'ząb skrzyniaka', mnoga: 'zęby skrzyniaka', wielu: 'zębów skrzyniaka', cena: 60, jadalne: false, grupa: 'surowce' },
  zywica: { nazwa: 'żywica', mnoga: 'żywica', wielu: 'kropli żywicy', cena: 9, jadalne: false, grupa: 'surowce' },
  twarda_kora: { nazwa: 'twarda kora', mnoga: 'twarda kora', wielu: 'płatów kory', cena: 14, jadalne: false, grupa: 'surowce' },
  serce_debu: { nazwa: 'serce dębu', mnoga: 'serca dębu', wielu: 'serc dębu', cena: 120, jadalne: false, grupa: 'surowce' },
  skora_niedzwiedzia: { nazwa: 'skóra niedźwiedzia', mnoga: 'skóry niedźwiedzia', wielu: 'skór niedźwiedzia', cena: 60, jadalne: false, grupa: 'surowce' },
  pazur_niedzwiedzia: { nazwa: 'pazur niedźwiedzia', mnoga: 'pazury niedźwiedzia', wielu: 'pazurów niedźwiedzia', cena: 25, jadalne: false, grupa: 'surowce' },
  kiel_niedzwiedzia: { nazwa: 'kieł starego niedźwiedzia', mnoga: 'kły starego niedźwiedzia', wielu: 'kłów starego niedźwiedzia', cena: 150, jadalne: false, grupa: 'surowce' },
  skora_bagniaka: { nazwa: 'skóra bagniaka', mnoga: 'skóry bagniaka', wielu: 'skór bagniaka', cena: 10, jadalne: false, grupa: 'surowce' },
  perla_bagna: { nazwa: 'perła bagna', mnoga: 'perły bagna', wielu: 'pereł bagna', cena: 110, jadalne: false, grupa: 'surowce' },
  kiel_dzika: { nazwa: 'kieł dzika', mnoga: 'kły dzika', wielu: 'kłów dzika', cena: 16, jadalne: false, grupa: 'surowce' },
  karapaks: { nazwa: 'karapaks szczypca', mnoga: 'karapaksy', wielu: 'karapaksów', cena: 10, jadalne: false, grupa: 'surowce' },
  szczypce: { nazwa: 'szczypce', mnoga: 'szczypce', wielu: 'szczypiec', cena: 100, jadalne: false, grupa: 'surowce' },
  kolec: { nazwa: 'kolec', mnoga: 'kolce', wielu: 'kolców', cena: 8, jadalne: false, grupa: 'surowce' },
  rdzen_kamiennika: { nazwa: 'rdzeń kamiennika', mnoga: 'rdzenie kamiennika', wielu: 'rdzeni kamiennika', cena: 70, jadalne: false, grupa: 'surowce' },
  rog_kozicy: { nazwa: 'róg kozicy', mnoga: 'rogi kozicy', wielu: 'rogów kozicy', cena: 22, jadalne: false, grupa: 'surowce' },
  pazur_szpona: { nazwa: 'pazur szpona', mnoga: 'pazury szpona', wielu: 'pazurów szpona', cena: 18, jadalne: false, grupa: 'surowce' },
  pioro_sepa: { nazwa: 'pióro sępa', mnoga: 'pióra sępa', wielu: 'piór sępa', cena: 9, jadalne: false, grupa: 'surowce' },
  futro_sniezne: { nazwa: 'śnieżne futro', mnoga: 'śnieżne futra', wielu: 'śnieżnych futer', cena: 20, jadalne: false, grupa: 'surowce' },
  skora_weza: { nazwa: 'wężowa skóra', mnoga: 'wężowe skóry', wielu: 'wężowych skór', cena: 10, jadalne: false, grupa: 'surowce' },
  luska_trzcinowa: { nazwa: 'łuska trzcinowa', mnoga: 'łuski trzcinowe', wielu: 'łusek trzcinowych', cena: 24, jadalne: false, grupa: 'surowce' },
  skorupa_kraba: { nazwa: 'skorupa kraba', mnoga: 'skorupy kraba', wielu: 'skorup kraba', cena: 12, jadalne: false, grupa: 'surowce' },
  szronowy_krysztal: { nazwa: 'szronowy kryształ', mnoga: 'szronowe kryształy', wielu: 'szronowych kryształów', cena: 40, jadalne: false, grupa: 'surowce' },
  zarowy_tryb: { nazwa: 'żarowy tryb', mnoga: 'żarowe tryby', wielu: 'żarowych trybów', cena: 140, jadalne: false, grupa: 'surowce' },
  lont: { nazwa: 'lont', mnoga: 'lonty', wielu: 'lontów', cena: 9, jadalne: false, grupa: 'surowce' },
  luska_naboju: { nazwa: 'łuska naboju', mnoga: 'łuski nabojów', wielu: 'łusek nabojów', cena: 6, jadalne: false, grupa: 'surowce' },
  parowa_ostroga: { nazwa: 'parowa ostroga', mnoga: 'parowe ostrogi', wielu: 'parowych ostróg', cena: 140, jadalne: false, grupa: 'surowce' },
  luska_kajmana: { nazwa: 'łuska kajmana', mnoga: 'łuski kajmana', wielu: 'łusek kajmana', cena: 12, jadalne: false, grupa: 'surowce' },
  zab_kajmana: { nazwa: 'ząb kajmana', mnoga: 'zęby kajmana', wielu: 'zębów kajmana', cena: 9, jadalne: false, grupa: 'surowce' },
  zloty_kiel_kajmana: { nazwa: 'złoty kieł kajmana', mnoga: 'złote kły kajmana', wielu: 'złotych kłów kajmana', cena: 145, jadalne: false, grupa: 'surowce' },
  zarzacy_wegielek: { nazwa: 'żarzący się węgielek', mnoga: 'żarzące się węgielki', wielu: 'żarzących się węgielków', cena: 30, jadalne: false, grupa: 'surowce' },
  galazka_borowego: { nazwa: 'gałązka Borowego', mnoga: 'gałązki Borowego', wielu: 'gałązek Borowego', cena: 250, jadalne: false, grupa: 'surowce' },
  plotno_baby_wodnej: { nazwa: 'płótno Baby Wodnej', mnoga: 'płótna Baby Wodnej', wielu: 'płócien Baby Wodnej', cena: 220, jadalne: false, grupa: 'surowce' },
  sierp_poludnicy: { nazwa: 'sierp Południcy', mnoga: 'sierpy Południcy', wielu: 'sierpów Południcy', cena: 240, jadalne: false, grupa: 'surowce' },
  oko_licha: { nazwa: 'oko Licha', mnoga: 'oczy Licha', wielu: 'oczu Licha', cena: 200, jadalne: false, grupa: 'surowce' },
  // Mikstura leczenia (właściciel 29.11.2026): leży w plecaku jak towar, MIKSTURY_MAKS na jedno miejsce, miejsc dowolnie wiele.
  // Pije się ją przyciskiem leczenia / H (nie „je”), więc jadalne: false. Cena = ile da za nią sklep (alchemik sprzedaje za ALCHEMIK.cena).
  mikstura: { nazwa: 'mikstura leczenia', mnoga: 'mikstury', wielu: 'mikstur', cena: 80, jadalne: false, grupa: 'mikstury' },
  // Stone lumps picked off ploughed fields (owner, 7 Dec 2026): mostly granite or a river pebble, sometimes something
  // more – what a stone really is is told only by analysing it (rules come from another session). Not sold in bulk.
  kamien: { nazwa: 'nieznany kamień', mnoga: 'nieznane kamienie', wielu: 'nieznanych kamieni', cena: 1, jadalne: false, grupa: 'kamienie' },
};

/** Stone lumps per backpack slot (owner, 7 Dec 2026: „w stackach po 100”); any number of slots. */
export const KAMIENIE_MAKS = 100;

/** Siekiera (przedmioty.ts `siekiera`): w każdym sklepie budowlanym i w co `coKtorySklep`-tym zwykłym (wg id sklepu, czyli stale te same). */
export const SIEKIERA = {
  coKtorySklep: 3,
  /** Sklepy sportowe (w danych mapy razem z budowlanymi) poznajemy po nazwie – one siekier nie mają. */
  sportowy: /sport|decathlon|outdoor|martes|go ?sport|\b4f\b|rower|bike|ski|turyst|wędk|wedk|swim/i,
};

/** Pojazdy w sklepach sportowych: ceny właściciela i prędkości z docs/ekonomia.md. */
export const POJAZDY = {
  rower: { monet: 10_000, szybkosc: 1.25 },
  hulajnoga: { diamenty: 1, szybkosc: 1.4 },
};

/** Grupy w plecaku: nazwa i ikonka (kilka owoców naraz). */
export const GRUPY: Record<Grupa, { nazwa: string; ikona: string }> = {
  owoce: { nazwa: 'Owoce', ikona: '🍎🍇' },
  warzywa: { nazwa: 'Warzywa', ikona: '🥕🥦' },
  grzyby: { nazwa: 'Grzyby', ikona: '🍄' },
  drewno: { nazwa: 'Drewno', ikona: '🪵' },
  surowce: { nazwa: 'Surowce i trofea', ikona: '🐉' },
  mikstury: { nazwa: 'Mikstury', ikona: '🧪' },
  kamienie: { nazwa: 'Kamienie', ikona: '🪨' },
};

/**
 * WARZYWA rosną na działkach i polach grządkami: rzedow × wRzedzie sztuk jednego gatunku
 * (w kratce z szansą `szansa`). Uderz warzywo – pasek zapełnia się przez zbiorSekund
 * i dopiero wtedy jest zebrane. Odrastają przy każdym wejściu do gry.
 */
export const WARZYWA = {
  szansa: 0.25, rzedow: 3, wRzedzie: 4, zbiorSekund: 2, rodzaje: ['marchewka', 'brokul', 'salata'] as Owoc[],
  /** Pola (overhaul 09): dojrzałe warzywo zbiera się wejściem na nie (jak grzyb), a krok na chwilę zwalnia (właściciel, 5 X 2026). */
  zwolnienie: 0.35,
  zwolnienieMs: 600,
};

// ----------------------------------------------------------------------------
//  LAS – w lasach rosną grzyby (zbiera się je, wchodząc na nie) i drzewa do
//  ścięcia (kilka uderzeń bronią = jedno drewno). Po ponownym uruchomieniu
//  gry wszystko odrasta.
//  kratka – las dzieli się na kratki o takim boku (metry); w każdej może być
//  kilka grzybów (grzybowNaKratke prób, każda z szansą szansaGrzyb) i drzewo
//  do ścięcia, z podaną szansą.
// ----------------------------------------------------------------------------
export const LAS = { kratkaM: 30, grzybowNaKratke: 3, szansaGrzyb: 0.45, szansaDrzewo: 0.45, uderzenNaDrzewo: 4 };

/** Ile drzew na 1000 m² zieleni (i najwyżej ile na jeden trawnik/działki). */
export const DRZEWA = { na1000m2: 0.5, maksNaObszar: 16, minimalnyObszarM2: 1200 };

/**
 * WSKRZESZENIE za diamenty (zastąpiło kamień mocy, 4 X 2026). Gdy bohater
 * zginie, a ma tyle diamentów, gra pyta: „Porażka. Moc diamentów może cię
 * ocalić…” – wraca do życia w hotelu, w którym ostatnio spał, albo w domu.
 * Tyle samo kosztuje wskrzeszenie martwej postaci w menu (po pierwszym,
 * darmowym). Pokrętło w panelu admina: `wskrzeszenie_diamenty`.
 */
export const WSKRZESZENIE = { diamentow: 10 };

/**
 * DIAMENT – waluta premium (kupowana w banku: za monety albo prawdziwe
 * pieniądze, płatności wkrótce). Za diamenty woźnica zawiezie do dowolnego
 * miasta, w którym już się było (`dowolneMiasto`), a za kolejne dojedzie
 * `razySzybciej` razy szybciej (`szybciej`).
 */
export const DIAMENT = { monet: 1_000_000, euro: 2, dowolneMiasto: 1, szybciej: 1, razySzybciej: 2 };
/** Said instead of a price in euro (owner, 11 Oct 2026: no „albo 2 €” – the Kurier will explain supporters' rewards in a few days). */
export const DIAMENT_WSPIERAJACY = 'Diamenty są też nagrodą dla wspierających grę – szczegóły wkrótce w Kurierze Parowym.';

/**
 * ALCHEMIK – w aptekach i na stacjach benzynowych. Przerabia owoce (dowolne jadalne, najpierw
 * najtańsze) na miksturę leczącą: całe zdrowie i dodatkowe serduszko w innym
 * kolorze na kilka minut. Miksturę pije się przyciskiem leczenia (🧪, klawisz H).
 */
export const ALCHEMIK = { owocow: 50, cena: 200, premiaSerc: 1, premiaMinut: 10 };

/**
 * Mikstury leczenia (owner, 29 Nov 2026: „zamiast dropu serduszka niech stwór dropuje health potion; cena 200,
 * stack po 99”; potem: „limit to ilość w stacku w plecaku, gracz może mieć i 10 stacków”): ile mikstur mieści się
 * na JEDNYM miejscu w plecaku. Miejsc może być dowolnie wiele (do pojemności plecaka).
 */
export const MIKSTURY_MAKS = 99;
/** Szansa na miksturę z pospolitego stworka (stara walka bez tabeli łupu – tam, gdzie kiedyś wypadało serce). */
export const MIKSTURA_Z_POTWORA = 0.04;


/** Jedzenie owoców leczy: tyle owoców (dowolnych, najpierw najtańsze) = jedno serduszko. */
export const LECZENIE_OWOCAMI = { owocow: 20, serduszek: 1 };

/** Żelazo: limit i liczba uderzeń na jedną grudkę. */
export const GORNICTWO = { uderzen: 5, dziennie: 10, odstepMs: 400 };
