import type { Lang, Txt } from '../../i18n';

export const t = (pl: string, en: string): Txt => ({ pl, en });
export const tytuly = [
  t('Dwa smoki i jeden piec', 'Two Dragons and an Oven'),
  t('Zguba', 'Lost and Found'), t('Ciepły złom', 'Warm Scrap'),
  t('Pod piecem', 'Under the Oven'), t('Dwa jabłka', 'Two Apples'),
  t('Kalka', 'Carbon Paper'), t('Skład nr 7', 'Depot No. 7'),
  t('Na zmianę', 'Taking Turns'), t('Dwa kotły', 'Two Boilers'),
];

// Public labels describe the next action. Findings belong to the journal after the interaction.
const opis = (pl: string, en: string, celPL: string, celEN: string) =>
  ({ nazwa: t(pl, en), cel: t(celPL, celEN) });

const punkty = {
  '1A': opis('Posterunek','Guard post','Wysłuchaj piekarki.','Hear the baker out.'),
  '1B': opis('Piekarnia','Bakery','Obejrzyj piec i mocowanie zaworu.','Inspect the oven and the valve mount.'),
  '1C': opis('Półka','Shelf','Przestaw blachę i dotknij półki.','Move the tray and touch the shelf.'),
  '1D': opis('Ślad cienia','Shadow trail','Sprawdź, co spadło z nieba.','See what fell from the sky.'),
  '2A': opis('Kryjówka','Hideout','Odetnij tragarzowi drogę ucieczki.','Cut off the carrier’s escape.'),
  '2B': opis('Schowek','Stash','Znajdź worek, który zdradza ciepło.','Look for signs of heat on a sack.'),
  '2C': opis('Przynęta','Bait','Zostaw ciepłą pokrywkę przy skrzyni.','Leave the warm lid by the crate.'),
  '2D': opis('Alchemik','Alchemist','Uwarz esencję mrozu lub pokaż własną.','Brew a frost essence or show your own.'),
  '3A': opis('Właz','Hatch','Zamontuj zawór i zajrzyj pod piec.','Fit the valve and look under the oven.'),
  '3B': opis('Stół prób','Test bench','Wypróbuj różdżkę, nasycone narzędzie i kamień.','Try the wand, the infused tool and the stone.'),
  '3C': opis('Kotłownia','Boiler room','Wybierz walkę lub przejście przy zaworze.','Fight or take the passage by the valve.'),
  '3D': opis('Płaszcz','Cloak','Sprawdź klamrę i notatkę w kieszeni.','Check the buckle and the note in the pocket.'),
  '4A': opis('Sad','Orchard','Porównaj znak z pieca ze stemplem na skrzyni.','Match the oven mark to the stamp on the crate.'),
  '4B': opis('Warsztat','Workshop','Złóż dwa stroiki u majstra.','Build two tuning forks with the mechanic.'),
  '4C': opis('Próbka','Sample','Porównaj ślady drgań na płytkach.','Compare the traces on the plates.'),
  '5A': opis('Julka','Julka','Porównaj kopie zgłoszenia i wybierz dwa tropy.','Compare the copies and pick two leads.'),
  '5B': opis('Wóz','Wagon','Pomóż woźnicy i sprawdź jego formularz.','Help the driver and check the form.'),
  '5C': opis('Stary piec','Old oven','Odszukaj znak jabłka i kredowe strzałki.','Find the apple mark and the chalk arrows.'),
  '5D': opis('Gołąb','Pigeon','Ustaw trzy blaszki i odczytaj wiadomość.','Set the three tabs and read the message.'),
  '5E': opis('Skrytka','Hiding place','Złóż trzy arkusze i porozmawiaj z Marcinem.','Line up the three sheets and talk to Marcin.'),
  '6A': opis('Wyjazd','Departure','Odbierz odlew i wybierz drogę do składu.','Collect the cast and choose a route to the depot.'),
  '6B': opis('Postój','Rest stop','Porównaj kosze z jabłkami.','Compare the baskets of apples.'),
  '6C': opis('Para','Steam','Sprawdź, za czym skręca cień.','See what the shadow follows.'),
  '6D': opis('Skład nr 7','Depot No. 7','Dopasuj odlew do formy u kustoszki.','Fit the cast into the keeper’s mould.'),
  '6E': opis('Wzorzec','Reference sample','Zestaw pomiary, daty i rysunki nieba.','Match the readings, dates and star charts.'),
  '6F': opis('Powrót','Return','Wróć z potwierdzeniem do pompy.','Take the proof back to the pump.'),
  '7A': opis('Pompa','Pump','Pokaż przewoźnikowi pełną pieczęć.','Show the carrier the complete seal.'),
  '7B': opis('Zmiana','Your shift','Zastąp Tadeusza przy dźwigni.','Take over the lever from Tadeusz.'),
  '7C': opis('Naprawa','Repair','Przygotuj mocowania kotła z majstrem.','Prepare the boiler mounts with the mechanic.'),
  '7D': opis('Zwiad','Lookout','Sprawdź odporności i znajdź boczne wejście.','Check resistances and find the side entrance.'),
  '8A': opis('Skład części','Parts yard','Wybierz obronę wozu lub boczny tor.','Defend the wagon or take the side track.'),
  '8B': opis('Boczny tor','Side track','Sprawdź ciśnienie, hamulec i zwrotnicę.','Check the pressure, brake and points.'),
  '8C': opis('Zapasowy kocioł','Spare boiler','Zabezpiecz kocioł i wróć do pompy.','Secure the boiler and return to the pump.'),
  '8D': opis('Dwa kotły','Two boilers','Uzgodnij z piekarką, gdzie trafi bryła.','Agree with the baker where the stone will go.'),
  '8E': opis('Jabłko','Apple','Zostaw drugie jabłko przy ciepłym wylocie.','Leave the second apple by the warm vent.'),
};
export type IdPunktu = keyof typeof punkty;
export const etapy = Object.keys(punkty) as IdPunktu[];

const warianty: Partial<Record<IdPunktu, Record<string, ReturnType<typeof opis>>>> = {
  '1A': {
    office: opis('Posterunek przy urzędzie','Guard post by the town hall','Wysłuchaj piekarki przy urzędzie.','Hear the baker out by the town hall.'),
    polowy: opis('Posterunek polowy','Field post','Podejdź do piekarki przy namiocie.','Meet the baker by the tent.'),
  },
  '1B': {
    stoisko: opis('Stoisko piekarki','Baker’s stall','Obejrzyj piec przy stoisku.','Inspect the oven at the stall.'),
    woz: opis('Wóz piekarki','Baker’s wagon','Obejrzyj piec na wozie piekarki.','Inspect the oven on the baker’s wagon.'),
  },
  '1D': { wybor: opis('Wybór tropu','Choose a lead','Wybierz trop po oględzinach.','Pick a lead after the inspection.'), plachta: opis('Płachta wozu','Wagon cover','Sprawdź, co zahaczyło o płachtę.','Check what caught on the wagon cover.') },
  '2A': { magazyn: opis('Magazyn','Storehouse','Zatrzymaj tragarza w magazynie.','Stop the carrier inside the storehouse.') },
  '2D': { czeladniczka: opis('Stół czeladniczki','Apprentice’s table','Przy piecu przygotuj mróz lub pokaż flakon.','Brew frost essence by the oven or show a vial.') },
  '3A': { woz: opis('Kanał pod wozem','Pit under the wagon','Zamontuj zawór i otwórz właz pod wozem.','Fit the valve and open the hatch under the wagon.') },
  '4A': {
    targ: opis('Targ','Market','Porównaj stemple na dwóch skrzyniach gruszek.','Compare the stamps on the two crates of pears.'),
    woz: opis('Wóz sadownika','Grower’s wagon','Sprawdź znak na dnie wozu ze śrubami.','Check the mark under the boxes of bolts.'),
  },
  '4B': { majster: opis('Wóz majstra','Mechanic’s wagon','Złóż dwa stroiki przy wozie majstra.','Build two tuning forks by the mechanic’s wagon.') },
  '4C': {
    biblioteka: opis('Biblioteka','Library','Porównaj ślady drgań w bibliotece.','Compare the traces at the library.'),
    archiwista: opis('Archiwista','Archivist','Poproś archiwistę o próbkę do porównania.','Ask the archivist for a reference sample.'),
    medrzec: opis('Kufer mędrca','Sage’s chest','Porównaj kamień z próbką z kufra.','Compare the stone with the sample in the chest.'),
  },
  '5A': { golab: opis('List Julki','Julka’s letter','Otwórz list od Julki i sprawdź odbitkę.','Open Julka’s letter and check the copy.') },
  '5B': {
    dowod: opis('Formularz', 'Form', 'Obejrzyj kopię od woźnicy.', 'Examine the driver’s copy.'),
    skladzik: opis('Składzik woźnicy', 'Driver’s storeroom', 'Sprawdź formularz w składziku.', 'Check the form in the storeroom.'),
  },
  '5C': {
    dowod: opis('Odcisk', 'Imprint', 'Obejrzyj odcisk ze starego pieca.', 'Examine the imprint from the old oven.'),
    skladzik: opis('Stare palenisko', 'Old hearth', 'Sprawdź palenisko przy składziku.', 'Check the hearth by the storeroom.'),
  },
  '5D': {
    dowod: opis('Wiadomość', 'Message', 'Przeczytaj kartkę z bębna.', 'Read the note from the drum.'),
    warsztat: opis('Gołąb w warsztacie','Workshop pigeon','Napraw gołębia w warsztacie.','Repair the pigeon at the workshop.'),
    posterunek: opis('Zaplecze straży','Guard workroom','Napraw gołębia na zapleczu posterunku.','Repair the pigeon in the guard workroom.'),
  },
  '5E': {
    zakret: opis('Zakręt','Road bend','Spotkaj się z Marcinem przy zakręcie.','Meet Marcin at the bend.'),
    skladzik: opis('Składzik','Storeroom','Spotkaj się z Marcinem w składziku.','Meet Marcin in the storeroom.'),
  },
  '6B': {
    razem: opis('Kosze przy parowniku','Baskets by the steamer','Obejrzyj kosze przy parowniku.','Inspect the baskets by the steamer.'),
    przy_wyjezdzie: opis('Bagaż','Luggage','Przed wyjazdem porównaj oba kosze.','Compare both baskets before you leave.'),
  },
  '6C': {
    razem: opis('Parownik','Steamer','Spójrz na parę nad koszami.','Watch the steam above the baskets.'),
    przy_wyjezdzie: opis('Wylot przy wozie','Wagon vent','Sprawdź wylot pary przy wozie.','Check the steam vent by the wagon.'),
  },
  '6D': {
    zamek: opis('Zamek','Castle','Odszukaj kustoszkę przy wejściu do zamku.','Find the keeper at the castle entrance.'),
    archiwum: opis('Archiwum','Archive','Sprawdź odlew w archiwum.','Check the cast at the archive.'),
    zajazd: opis('Zajazd','Inn','Odszukaj kustoszkę przy zajeździe.','Find the keeper by the inn.'),
    mlyn: opis('Młyn','Mill','Odszukaj kustoszkę przy młynie.','Find the keeper by the mill.'),
    objazdowe: opis('Objazdowe archiwum','Travelling archive','Sprawdź odlew w objazdowym archiwum.','Check the cast at the travelling archive.'),
    przy_wyjezdzie: opis('Skrzynia kustoszki','Keeper’s trunk','Sprawdź formę w skrzyni na postoju.','Inspect the mould in the trunk at the stop.'),
  },
  '6F': {
    pompa: opis('Powrót do pompy','Return to the pump','Dostarcz potwierdzenie do pompy.','Take the proof to the pump.'),
    przy_wyjezdzie: opis('Potwierdzenie','Proof','Odbierz dokument od kustoszki.','Collect the document from the keeper.'),
  },
  '7A': {
    rzeka: opis('Pompa przy brzegu','Bank pump','Pokaż pieczęć przy pompie nad wodą.','Show the seal at the waterside pump.'),
    studnia: opis('Studnia','Well','Pokaż pieczęć przy studni.','Show the seal by the well.'),
    zbiornik: opis('Zbiornik','Water tank','Pokaż pieczęć przy zbiorniku.','Show the seal by the tank.'),
  },
  '7C': { majster: opis('Majster','Mechanic','Oddaj majstrowi części przy pompie.','Give the mechanic the parts by the pump.') },
  '8A': { magazyn: opis('Magazyn części','Parts warehouse','Wybierz drogę przez magazyn.','Pick a route through the warehouse.') },
  '8E': { koszyk: opis('Koszyk','Basket','Zostaw drugie jabłko w koszyku piekarki.','Leave the second apple in the baker’s basket.') },
};

export function opisPunktu(id: string, wariant = '', jezyk: Lang = 'pl') {
  if (!Object.hasOwn(punkty, id)) throw new RangeError('Q03: ' + id);
  const punkt = id as IdPunktu;
  const wersje = warianty[punkt];
  const opis = wersje && Object.hasOwn(wersje, wariant) ? wersje[wariant] : punkty[punkt];
  return { nazwa: opis.nazwa[jezyk], cel: opis.cel[jezyk] };
}
