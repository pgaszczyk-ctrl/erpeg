// ============================================================================
//  ZLECENIA LOSOWE – świątynie, urzędy i komendy policji.
//  Przy każdym uruchomieniu gry w danym miejscu czeka nowe zlecenie,
//  złożone z jednego z poniższych szablonów. {adres} i {ulica} gra podmienia
//  na prawdziwe miejsce w okolicy, {zloczynca} na imię z listy.
//  Przyjęte, a niedokończone zlecenie nie przepada po wyjściu z gry.
// ============================================================================

interface Zbiorka { tytul: string; opis: string; zakonczenie: string }

export interface SzablonZlecen {
  /** Tytuły do losowania. */
  tytuly: string[];
  /** Zlecenia „pokonaj chochliki pod adresem”. */
  pokonaj: string[];
  /** Zlecenia „dojdź / zanieś coś pod adres”. */
  idz: string[];
  /** Każdy wariant łączy powód zbiórki z właściwym podziękowaniem. */
  zbierz: { drewno: Zbiorka[]; grzyb?: Zbiorka[] };
  /** Jak daleko (w metrach) może być cel. */
  odleglosc: [number, number];
}

export const KOSCIOL: SzablonZlecen = {
  tytuly: ['Prośba opiekuna świątyni', 'Sprawa świątyni', 'Pomoc dla sąsiada'],
  pokonaj: [
    'Opiekun świątyni prosi o pomoc: chochliki oblazły ogródek przy {adres}. Przegoń je, mieszkańcy będą ci wdzięczni.',
    'Pani z chóru skarży się, że pod {adres} kręcą się psotne chochliki. Zrób z nimi porządek.',
  ],
  idz: [
    'Zanieś pani Halinie spod {adres} ciasto z kiermaszu przy świątyni.',
    'Trzeba doręczyć zaproszenie na święto przy świątyni pod adres {adres}.',
  ],
  zbierz: {
    drewno: [{
      tytul: 'Drewno do kuchni',
      opis: 'Zupa już w garnku, a ogień mi gaśnie. Przyniesiesz trochę drewna?',
      zakonczenie: 'Dzięki! Jeszcze zdążymy z obiadem.',
    }],
    grzyb: [{
      tytul: 'Na grzybową',
      opis: 'Ziemniaki mam, śmietanę też. Jak przyniesiesz grzyby, ugotuję grzybową.',
      zakonczenie: 'O, jakie dorodne! Zaraz je pokroję.',
    }],
  },
  odleglosc: [150, 700],
};

export const URZAD: SzablonZlecen = {
  tytuly: ['Sprawa urzędowa', 'Pilne pismo', 'Skarga mieszkańców'],
  pokonaj: [
    'Mieszkańcy spod {adres} złożyli skargę na chochliki. Urzędnik prosi o rozwiązanie problemu w trybie pilnym.',
    'Wydział porządku publicznego zleca usunięcie chochlików spod {adres}.',
  ],
  idz: [
    'Doręcz pismo urzędowe pod adres {adres}. Za potwierdzenie odbioru czeka nagroda.',
    'Zanieś decyzję w sprawie ogródka działkowego do mieszkańca spod {adres}.',
  ],
  zbierz: {
    drewno: [{
      tytul: 'Ławki w parku',
      opis: 'W parku pękły dwie ławki. Majster już czeka, tylko drewna brak. Przyniesiesz trochę z lasu?',
      zakonczenie: 'Dzięki! Zaniosę drewno majstrowi. Do wieczora będzie można usiąść.',
    }, {
      tytul: 'Opał do stołówki',
      opis: 'W stołówce skończyło się drewno do pieca. Przyniesiesz trochę, zanim kucharka zacznie wydawać obiad?',
      zakonczenie: 'W samą porę. Zaniosę drewno do kuchni.',
    }],
  },
  odleglosc: [200, 900],
};

export const POLICJA = {
  tytuly: ['List gończy', 'Poszukiwany!', 'Zlecenie dla łowcy nagród'],
  /** Złoczyńca: trzeba go znaleźć (strzałka pokazuje tylko okolicę) i pokonać. */
  bandyta: [
    'List gończy! {zloczynca} ukrywa się gdzieś w okolicy ulicy {ulica}. Znajdź go i pokonaj.',
    'Poszukiwany {zloczynca}, ostatnio widziany przy ulicy {ulica}. Nagroda za ujęcie!',
  ],
  /** Wielki stwór w danym miejscu. */
  potwor: [
    'Przy ulicy {ulica} grasuje wielki chochlik. Zabij go, zanim kogoś ugryzie!',
    'Mieszkańcy ulicy {ulica} widzieli ogromnego, rogatego chochlika. Potrzebny ktoś odważny.',
  ],
  zloczyncy: ['Mietek Łom', 'Zdzichu Wytrych', 'Czarny Kazik', 'Heniek Fałszerz', 'Bolek Kieszonkowiec', 'Rudy Wiesiek'],
  odleglosc: [300, 1200] as [number, number],
  /** Nagrody w monetach (EXP tyle samo). */
  nagrodaBandyta: 60,
  nagrodaPotwor: 90,
  /** Szansa, że policja da też przedmiot (np. łuk) i jakie przedmioty. */
  szansaNaPrzedmiot: 0.35,
  przedmioty: ['luk', 'skorzana_zbroja', 'skorzany_helm', 'skorzane_buty'],
};

/** Nagroda za zwykłe zlecenia: podstawa + dodatek za każde 100 m drogi. */
export const NAGRODA = { pokonaj: 15, idz: 6, zaKazde100m: 2 };

/**
 * Zlecenia „przynieś z lasu”: co można zamówić, ile sztuk (od–do), nagroda za
 * sztukę (więcej niż w sklepie) i jak daleko może być las (metry).
 * W sezonie świątynia zamawia grzyby, poza nim drewno. Urząd zamawia drewno.
 */
export const ZBIERANIE = {
  // formy: 2–4 sztuki, 5 i więcej sztuk
  grzyb: { ile: [3, 6] as [number, number], zaSztuke: 12, formy: ['grzyby', 'grzybów'] },
  drewno: { ile: [2, 4] as [number, number], zaSztuke: 25, formy: ['kawałki drewna', 'kawałków drewna'] },
  premia: 10,
  lasDo: 2000,
};

/**
 * BIBLIOTEKI – towarzystwa naukowe zbierają mapy okolic: „Pomóż zbadać drogę
 * do X”. X to wieś z mapy (domy z adresem bez ulicy, np. „Jastków 12”), od–do
 * kilometrów od biblioteki w linii prostej. Nagroda za każdy kilometr –
 * szczodra, bo to długa wyprawa. Jedno takie zlecenie na bibliotekę na wejście do gry.
 * Szkic można oddać w dowolnej bibliotece. Gracz wskazuje, do której poprowadzi go strzałka.
 */
export const BIBLIOTEKA_MAPA = {
  odKm: 2,
  doKm: 30,
  monetZaKm: 25,
  expZaKm: 60,
  tytuly: ['Mapa drogi: {cel}', 'Wyprawa badawcza: {cel}', 'Atlas okolic: {cel}'],
  opisy: [
    'Bibliotekarka rozkłada mapę. „Tutaj urywa nam się droga. Sprawdzisz, którędy dojść do miejscowości {cel}? To jakieś {km} pieszo. Zaznacz trasę i zostaw szkic w dowolnej bibliotece”.',
    '„Uzupełniamy atlas okolicy. Brakuje nam jeszcze drogi do miejscowości {cel}. To jakieś {km} pieszo. Narysujesz nam trasę? Szkic przyjmą w każdej bibliotece”.',
  ],
  naMiejscu: 'Trasa zaznaczona. Oddaj szkic w dowolnej bibliotece.',
  zakonczenie: '„Dziękuję! Przekażę szkic kartografowi. Ta droga trafi do nowego wydania atlasu”.',
};
