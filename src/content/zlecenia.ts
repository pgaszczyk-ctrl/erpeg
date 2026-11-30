// ============================================================================
//  ZLECENIA LOSOWE – świątynie, urzędy i komendy policji.
//  Przy każdym uruchomieniu gry w danym miejscu czeka nowe zlecenie,
//  złożone z jednego z poniższych szablonów. {adres} i {ulica} gra podmienia
//  na prawdziwe miejsce w okolicy, {zloczynca} na imię z listy.
//  Przyjęte, a niedokończone zlecenie nie przepada po wyjściu z gry.
// ============================================================================

export interface SzablonZlecen {
  /** Tytuły do losowania. */
  tytuly: string[];
  /** Zlecenia „pokonaj chochliki pod adresem”. */
  pokonaj: string[];
  /** Zlecenia „dojdź / zanieś coś pod adres”. */
  idz: string[];
  /** Zlecenia „przynieś z lasu”: {ile} i {towar} gra podmienia (np. „5 grzybów”). */
  zbierz: string[];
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
  zbierz: [
    'Opiekunowie świątyni gotują zupę dla potrzebujących. Przynieś z lasu {ile} {towar}.',
    'Na kiermasz przy świątyni brakuje {ile} {towar}. Las jest niedaleko – pomożesz?',
  ],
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
  zbierz: [
    'Gmina naprawia ławki w parku i potrzebuje {ile} {towar}. Zetnij drzewa w lesie.',
    'Stołówka urzędu zamawia {ile} {towar}. Zbierz je w pobliskim lesie.',
  ],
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
 * Świątynia zamawia grzyby, urząd drewno.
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
 * Relację można oddać w dowolnej bibliotece (strzałka pokazuje najbliższą).
 */
export const BIBLIOTEKA_MAPA = {
  odKm: 2,
  doKm: 30,
  monetZaKm: 25,
  expZaKm: 60,
  tytuly: ['Mapa drogi: {cel}', 'Wyprawa badawcza: {cel}', 'Atlas okolic: {cel}'],
  opisy: [
    'Bibliotekarka rozkłada starą mapę: „Nasze towarzystwo naukowe tworzy atlas okolicy. Brakuje nam drogi do miejscowości {cel} – to ok. {km} drogi stąd. Dojdź tam, zapamiętaj drogę i wróć z relacją!”',
    '„Profesor z towarzystwa naukowego prosi o pomoc: potrzebujemy zbadać drogę do miejscowości {cel} (ok. {km} drogi w linii prostej). Dotrzyj tam i wróć – im dalej, tym lepiej zapłacimy!”',
  ],
  zakonczenie: 'Wspaniale! Twoja relacja trafi do atlasu towarzystwa naukowego. Oto obiecana nagroda.',
};
