// Złoża Pierwotne arkionu (biblia „Arkion Worldwide” v2, 28 XI 2026; dawniej „odłamki komety”, 27 XI 2026).
// arkion (małą literą) to szary, ciężki minerał podobny do żelaza: w spoczynku lekko grzeje, przy komecie drga.
// Złoże Pierwotne leży tam, gdzie spadł przy pierwszym przelocie – w skałach, przy gorących źródłach, w kalderach.
// Smok przy złożu to SĄSIAD głodny ciepła, nie strażnik: uspokaja się go ciepłem (odpływ, para, melodia smoków);
// walka jest złą drogą z konsekwencją. Gracz nie wie za dużo: słowo „kometa” pada dopiero z wiedzą KNOWS_COMET.
//
// Na razie UKRYTE przed graczami (ZLOZA_WLACZONE = false) – fabuła powstaje z właścicielem quest po queście.
// Zapisów graczy nie ruszamy: klucz flagi zostaje `odlamek:<id>`, wyłączone miejsca zostają na liście z powodem.
// Lista to propozycja do zatwierdzenia przez właściciela. Smoki tylko w miejscach niedostępnych (szczyty, jaskinie,
// lochy, głębokie kanały), nigdy w mieście (właściciel, 29.11.2026) – stąd Shira zamiast bramy parku i Salkantay
// zamiast źródeł w miasteczku Aguas Calientes.

import type { GatunekId } from './smoki';
import { TEST } from '../version';

type T = { pl: string; en: string };

/** Główny wyłącznik: złoża, smoki-sąsiedzi, wpis w dzienniku i Gablota. Na serwerze testowym `?zloza=1` włącza. */
export const ZLOZA_WLACZONE = false;

export function zlozaWlaczone(): boolean {
  if (ZLOZA_WLACZONE) return true;
  if (!TEST || typeof location === 'undefined') return false;
  return new URLSearchParams(location.search).get('zloza') === '1';
}

export interface Odlamek {
  id: string;
  nazwa: T;
  lat: number;
  lon: number;
  /** Smok, który mieszka przy złożu, bo grzeje. */
  gatunek: GatunekId;
  /** Odcień szarości bryły (rdza, sadza, popiół) – próbki różnią się tylko lekko. */
  odcien: number;
  /** Notatka w Gablocie: krótka, rzeczowa, tajemnicza – bez słowa „kometa”. */
  cecha: T;
  /** Wyłączone z generatora: zostawione fabule albo miejsce wrażliwe. Wpis zostaje dla zgodności zapisów. */
  wylaczone?: string;
}

export const ODLAMKI: Odlamek[] = [
  // Zostawione fabule (biblia: Źródło Odniesienia aktu II, Dalekie Węzły aktu IV).
  { id: 'tatry', nazwa: { pl: 'Tatry – Dolina Pięciu Stawów', en: 'Tatra Mountains – Five Lakes Valley' }, lat: 49.2135, lon: 20.0490, gatunek: 'gorski', odcien: 0x6f747a,
    cecha: { pl: 'Ciepła jak kamień po słonecznym dniu, choć leżała pod śniegiem.', en: 'Warm as a stone after a sunny day, though it lay under snow.' },
    wylaczone: 'fabuła: Źródło Odniesienia (akt II)' },
  { id: 'sigiriya', nazwa: { pl: 'Sigiriya – Lwia Skała', en: 'Sigiriya – Lion Rock' }, lat: 7.9570, lon: 80.7600, gatunek: 'lesny', odcien: 0x6c6f68,
    cecha: { pl: 'Ciepła i wilgotna. Mech na niej rośnie szybciej niż obok.', en: 'Warm and damp. Moss grows on it faster than beside it.' },
    wylaczone: 'fabuła: Daleki Węzeł (akt IV)' },
  { id: 'halong', nazwa: { pl: 'Zatoka Hạ Long', en: 'Hạ Long Bay' }, lat: 20.9550, lon: 107.0500, gatunek: 'kwasowy', odcien: 0x666e70,
    cecha: { pl: 'Woda wokół niej jest cieplejsza o dłoń.', en: 'The water around it is a hand’s width warmer.' },
    wylaczone: 'fabuła: Daleki Węzeł (akt IV)' },
  // Miejsca wrażliwe (biblia: obiekty wojskowe, święte miejsca – nic się z nich nie wynosi).
  { id: 'salisbury', nazwa: { pl: 'Równina Salisbury', en: 'Salisbury Plain' }, lat: 51.1830, lon: -1.8380, gatunek: 'lesny', odcien: 0x707268,
    cecha: { pl: 'Ciepła od spodu, zimna od góry.', en: 'Warm underneath, cold on top.' },
    wylaczone: 'poligon wojskowy, ~1 km od Stonehenge' },
  { id: 'tokio', nazwa: { pl: 'Tokio – Odaiba', en: 'Tokyo – Odaiba' }, lat: 35.6270, lon: 139.7760, gatunek: 'kwasowy', odcien: 0x6a6d72,
    cecha: { pl: 'Brzęczy cicho, gdy obok przejeżdża pociąg.', en: 'It buzzes quietly whenever a train passes.' },
    wylaczone: 'sztuczna wyspa na dawnych bateriach artylerii, nie złoże w skale – zastąpione przez Hakone' },
  { id: 'kings_canyon', nazwa: { pl: 'Australia – Kings Canyon', en: 'Australia – Kings Canyon' }, lat: -24.2500, lon: 131.5700, gatunek: 'ognisty', odcien: 0x7a6a62,
    cecha: { pl: 'Rdzawa jak tutejsza ziemia i równie ciepła.', en: 'Rust-red as the soil here, and as warm.' },
    wylaczone: 'święte miejsca ludu Luritja – do decyzji właściciela' },
  { id: 'wielki_kanion', nazwa: { pl: 'Wielki Kanion', en: 'Grand Canyon' }, lat: 36.0570, lon: -112.1400, gatunek: 'ognisty', odcien: 0x75695f,
    cecha: { pl: 'Ma warstwy jak ściany kanionu; jedna jest cieplejsza.', en: 'Layered like the canyon walls; one layer is warmer.' },
    wylaczone: 'miejsce święte kilku plemion – do decyzji właściciela' },

  // Aktywne propozycje: ciepłe miejsca w skałach, kalderach i przy źródłach.
  { id: 'islandia', nazwa: { pl: 'Islandia – Landmannalaugar', en: 'Iceland – Landmannalaugar' }, lat: 63.9910, lon: -19.0600, gatunek: 'ognisty', odcien: 0x6b6a6e,
    cecha: { pl: 'Najcieplejsza ze wszystkich. Przyłożona do policzka grzeje jak kubek herbaty.', en: 'The warmest of all. Held to your cheek it warms like a cup of tea.' } },
  { id: 'norwegia', nazwa: { pl: 'Norwegia – Preikestolen', en: 'Norway – Preikestolen' }, lat: 58.9860, lon: 6.1900, gatunek: 'gorski', odcien: 0x707680,
    cecha: { pl: 'Gdy wieje od morza, drży tak drobno, że tylko woda w kubku to pokazuje.', en: 'When the sea wind blows it trembles so finely that only water in a cup shows it.' } },
  { id: 'kapadocja', nazwa: { pl: 'Kapadocja – Dolina Miłości', en: 'Cappadocia – Love Valley' }, lat: 38.6630, lon: 34.8180, gatunek: 'ognisty', odcien: 0x7a7068,
    cecha: { pl: 'Pokryta popiołem jak tutejsze skały. Pod popiołem – zwykły szary metal.', en: 'Coated in ash like the rocks here. Under the ash – plain grey metal.' } },
  { id: 'namib', nazwa: { pl: 'Namib – Sossusvlei', en: 'Namib – Sossusvlei' }, lat: -24.7300, lon: 15.3400, gatunek: 'trujacy', odcien: 0x75706a,
    cecha: { pl: 'Nocą na pustyni jako jedyna nie stygnie.', en: 'At night in the desert it is the only thing that does not cool.' } },
  { id: 'kilimandzaro', nazwa: { pl: 'Kilimandżaro – płaskowyż Shira', en: 'Kilimanjaro – Shira Plateau' }, lat: -3.0300, lon: 37.2500, gatunek: 'gorski', odcien: 0x6e7176,
    cecha: { pl: 'Szron wokół niej topnieje kółkiem równym jak od cyrkla.', en: 'Frost around it melts in a ring as neat as a compass.' } },
  { id: 'hakone', nazwa: { pl: 'Hakone – Ōwakudani', en: 'Hakone – Ōwakudani' }, lat: 35.2440, lon: 139.0190, gatunek: 'kwasowy', odcien: 0x6d6c66,
    cecha: { pl: 'Pachnie siarką z doliny. Woda kapiąca na nią syczy.', en: 'Smells of the valley’s sulphur. Water dripping on it hisses.' } },
  { id: 'mojave', nazwa: { pl: 'Pustynia Mojave – Red Rock', en: 'Mojave Desert – Red Rock' }, lat: 36.1350, lon: -115.4270, gatunek: 'trujacy', odcien: 0x786a64,
    cecha: { pl: 'W nocy drży w równym rytmie, jakby coś daleko stukało.', en: 'At night it trembles in a steady beat, as if something far away were knocking.' } },
  { id: 'machu_picchu', nazwa: { pl: 'Peru – przełęcz Salkantay', en: 'Peru – Salkantay Pass' }, lat: -13.3600, lon: -72.5600, gatunek: 'gorski', odcien: 0x6c7068,
    cecha: { pl: 'Leżała w lodowatym strumieniu pod przełęczą. Woda za nią parowała, przed nią była zimna.', en: 'It lay in an icy stream below the pass. The water behind it steamed; before it, the water was cold.' } },
  { id: 'patagonia', nazwa: { pl: 'Patagonia – Torres del Paine', en: 'Patagonia – Torres del Paine' }, lat: -50.9420, lon: -73.0000, gatunek: 'gorski', odcien: 0x686c74,
    cecha: { pl: 'Najcięższa ze wszystkich. Jakby chciała zostać w ziemi.', en: 'The heaviest of all. As if it wanted to stay in the ground.' } },
];

/** Złoża, które gra pokazuje (bez zostawionych fabule i wrażliwych). */
export const aktywneZloza = () => ODLAMKI.filter((o) => !o.wylaczone);

export const ODLAMKI_SMOK = {
  /** Od jakiej odległości od miejsca złoża gra szuka legowiska (m). */
  szukajM: 4000,
  /** Stary odpływ ciepła stoi tyle metrów od smoka. */
  odplywM: 16,
  /** O ile metrów uspokojony smok odchodzi na bok, odsłaniając bryłę. */
  odsunM: 30,
  /** Klucz w session.flagi: odlamek:<id> = dzień zdobycia próbki (stary klucz – zapisy graczy zostają). */
  klucz: (id: string) => `odlamek:${id}`,
  /** Jak zdobyto próbkę: 1 ciepło, 2 melodia, 3 walka (zła droga). */
  droga: (id: string) => `odlamek:${id}:droga`,
};

/** Wiedza gracza (biblia: KNOWS_MINERAL, KNOWS_COMET, KNOWS_STATION) – na razie nic jej nie daje. */
export const wiedza = (flagi: Record<string, number>, k: 'KNOWS_MINERAL' | 'KNOWS_COMET' | 'KNOWS_STATION') => !!flagi[`wiedza:${k}`];

/** Nazwy zależne od wiedzy: „kometa” i „arkion” dopiero, gdy gracz sam to odkryje. */
export function nazwaZloz(flagi: Record<string, number>): T {
  if (wiedza(flagi, 'KNOWS_COMET')) return { pl: 'Złoża Pierwotne', en: 'Primordial Deposits' };
  if (wiedza(flagi, 'KNOWS_MINERAL')) return { pl: 'Bryły arkionu', en: 'Arkion lumps' };
  return { pl: 'Ciepłe kamienie', en: 'Warm stones' };
}

export const ODLAMKI_TEKSTY = {
  ikona: '🪨',
  smokPrzyZlozu: { pl: 'Smok na ciepłych skałach', en: 'Dragon on the warm rocks' },
  odplyw: { pl: 'Stary odpływ ciepła', en: 'Old heat outlet' },
  bryla: { pl: 'Szara bryła', en: 'Grey lump' },
  legowisko: { pl: '🐉 Smok wygrzewa się na skałach. Nie wygląda na groźnego – raczej na zmarzniętego.', en: '🐉 A dragon is basking on the rocks. It does not look dangerous – more like cold.' },
  smok: { pl: 'Smok leży na skałach i drży. Ziemia pod nim ledwie grzeje – za mało dla takiego cielska. Nie odejdzie, dopóki nie dostanie ciepła. Kilkanaście kroków dalej z ziemi wystaje stary zawór.',
    en: 'The dragon lies on the rocks and shivers. The ground beneath barely warms – not enough for such a body. It will not move until it gets warmth. A dozen steps away an old valve sticks out of the ground.' },
  zaczekaj: { pl: '👋 Zostaw go', en: '👋 Leave it be' },
  melodia: { pl: '🎵 Zanuć melodię smoków', en: '🎵 Hum the dragons’ tune' },
  atak: { pl: '⚔ Przegoń go siłą', en: '⚔ Drive it off by force' },
  atakPewny: { pl: 'Smok nie jest tu wrogiem – jest głodny ciepła. Walka to zła droga i coś się przez nią zmieni. Na pewno?',
    en: 'The dragon is no enemy here – it is hungry for warmth. Fighting is the wrong way and something will change because of it. Are you sure?' },
  atakTak: { pl: 'Tak, walczę', en: 'Yes, fight' },
  atakNie: { pl: 'Nie', en: 'No' },
  odplywTekst: { pl: 'Zardzewiały zawór przy rurze, z której kiedyś szła ciepła woda. Koło ledwie się rusza.', en: 'A rusty valve on a pipe that once carried warm water. The wheel barely moves.' },
  odkrec: { pl: '🔧 Odkręć zawór', en: '🔧 Open the valve' },
  odkrecony: { pl: 'Zawór syczy, para płynie po skałach w stronę smoka. Smok przestaje drżeć, przeciąga się i przenosi bliżej ciepła. Tam, gdzie leżał, coś szarego wystaje z ziemi.',
    en: 'The valve hisses and steam drifts over the rocks towards the dragon. It stops shivering, stretches and moves closer to the warmth. Where it lay, something grey sticks out of the ground.' },
  poMelodii: { pl: 'Smok podnosi łeb, słucha i mruczy ten sam motyw. Przesuwa się na bok, jakby robił ci miejsce. Tam, gdzie leżał, coś szarego wystaje z ziemi.',
    en: 'The dragon raises its head, listens and hums the same tune. It shifts aside as if making room. Where it lay, something grey sticks out of the ground.' },
  brylaTekst: { pl: 'Szara, ciężka bryła. Wygląda jak kawał żelaza, ale jest ciepła – jak piec długo po wygaszeniu. Powietrze nad nią lekko faluje.',
    en: 'A grey, heavy lump. It looks like a piece of iron, but it is warm – like a stove long after the fire went out. The air above it shimmers slightly.' },
  wezProbke: { pl: '✋ Odłam kawałek na próbkę', en: '✋ Break off a sample' },
  zostaw: { pl: 'Zostaw', en: 'Leave it' },
  probka: { pl: 'Odłamujesz kawałek wielkości pięści. Ciężki jak żelazo i ciepły. Reszta zostaje w ziemi – smok ma przy czym leżeć.',
    en: 'You break off a fist-sized piece. Heavy as iron, and warm. The rest stays in the ground – the dragon still has something to lie by.' },
  poWalce: { pl: 'Smok odlatuje ranny. Zanim opadnie kurz, z zarośli wysypują się chochliki i rzucają na ciepłe skały. Udaje ci się wyrwać im okruch – resztę rozniosą po okolicy.',
    en: 'The dragon flies off wounded. Before the dust settles, imps pour out of the bushes and throw themselves at the warm rocks. You snatch a crumb from them – they will scatter the rest around.' },
  wDzienniku: { pl: 'Szare, ciężkie bryły, ciepłe jak piec po wygaszeniu. Leżą tam, gdzie wygrzewają się smoki. Ktoś mądry mógłby wiedzieć, skąd się biorą.',
    en: 'Grey, heavy lumps, warm as a stove after the fire is out. They lie where dragons bask. Someone wise might know where they come from.' },
  gablota: { pl: 'Gablota', en: 'Cabinet' },
  zdobytaSila: { pl: 'zdobyta siłą – okruch wyrwany chochlikom', en: 'taken by force – a crumb snatched from imps' },
  porownanie: { pl: 'Położone obok siebie wszystkie są ciepłe i wszystkie drżą tak samo drobno. Jakby były z jednego kawałka.',
    en: 'Laid side by side, all are warm and all tremble just as finely. As if they came from one piece.' },
};
