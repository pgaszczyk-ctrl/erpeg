import { tr } from '../i18n';

// ============================================================================
//  CUDA ŚWIATA – miejsca do zdobycia, każde jako osobne osiągnięcie
//  (właściciel, 24.12.2026: wodospad w Wenezueli „i inne tego typu landmarki” + lista na cały świat).
//
//  Zdobywa się je, dochodząc na `zasiegM` metrów od punktu (scenes/CudaSwiata.ts). Zapis: session.flagi `cud:<id>`
//  = dzień zdobycia. NIGDY nie zmieniaj id, które już ktoś mógł zdobyć. Rysunki i animacje przyjdą później.
//  Punkt to miejsce, skąd cud widać i gdzie bohater może stanąć – nie zawsze sam środek. Miejsca święte i zamknięte
//  (Uluru, Aoraki, Fudżi…) zdobywa się z punktu widokowego, niczego się stamtąd nie zabiera (biblia świata).
//  Sprawdzenie na prawdziwej mapie gry: SWIAT=1 node scripts/tests/cuda-swiata.mjs → docs/cuda-swiata.md.
// ============================================================================

export type RodzajCudu = 'wodospad' | 'gora' | 'wulkan' | 'kanion' | 'skala' | 'jaskinia' | 'gejzer' | 'jezioro' | 'lod' | 'pustynia' | 'wybrzeze' | 'las' | 'budowla';

export const RODZAJE_CUDOW: Record<RodzajCudu, { ikona: string; nazwa: { pl: string; en: string } }> = {
  wodospad: { ikona: '💦', nazwa: { pl: 'Wodospady', en: 'Waterfalls' } },
  gora: { ikona: '🏔', nazwa: { pl: 'Góry', en: 'Mountains' } },
  wulkan: { ikona: '🌋', nazwa: { pl: 'Wulkany', en: 'Volcanoes' } },
  kanion: { ikona: '🏜', nazwa: { pl: 'Kaniony i wąwozy', en: 'Canyons and gorges' } },
  skala: { ikona: '🪨', nazwa: { pl: 'Skały', en: 'Rock formations' } },
  jaskinia: { ikona: '🕳', nazwa: { pl: 'Jaskinie', en: 'Caves' } },
  gejzer: { ikona: '♨️', nazwa: { pl: 'Gejzery i gorące źródła', en: 'Geysers and hot springs' } },
  jezioro: { ikona: '🌊', nazwa: { pl: 'Jeziora i mokradła', en: 'Lakes and wetlands' } },
  lod: { ikona: '🧊', nazwa: { pl: 'Lodowce i fiordy', en: 'Glaciers and fjords' } },
  pustynia: { ikona: '🐪', nazwa: { pl: 'Pustynie', en: 'Deserts' } },
  wybrzeze: { ikona: '🏖', nazwa: { pl: 'Wybrzeża', en: 'Coasts' } },
  las: { ikona: '🌳', nazwa: { pl: 'Lasy i drzewa', en: 'Forests and trees' } },
  budowla: { ikona: '🏛', nazwa: { pl: 'Dzieła ludzi', en: 'Made by people' } },
};

export interface Cud {
  id: string;
  rodzaj: RodzajCudu;
  /** Kraj, w którym stoi punkt (ISO). */
  kraj: string;
  nazwa: { pl: string; en: string };
  opis: { pl: string; en: string };
  lat: number;
  lon: number;
  /** Z ilu metrów się liczy (domyślnie ZASIEG_CUDU_M). */
  zasiegM: number;
}

export const ZASIEG_CUDU_M = 600;
/**
 * Doświadczenie za każde zdobyte miejsce (właściciel, 24.12.2026: „nagroda tylko doświadczenie”). Serwer sprawdza tę samą
 * liczbę: zmiana tutaj = zmiana w docs/sql/cuda_dzungla_156.sql. Unikalne przedmioty za wybrane miejsca (na miejscu albo
 * w gildii odkrywców) dojdą później – właściciel wskaże które.
 */
export const CUDA_EXP = 300;

type Wpis = [id: string, kraj: string, pl: string, en: string, lat: number, lon: number, opisPl: string, opisEn: string, zasiegM?: number];

const LISTA: Record<RodzajCudu, Wpis[]> = {
  wodospad: [
    ['angel', 'VE', 'Salto Ángel', 'Angel Falls', 5.9675, -62.5356, 'Najwyższy wodospad świata: 979 m.', 'The tallest waterfall in the world: 979 m.'],
    ['tugela', 'ZA', 'Wodospad Tugela', 'Tugela Falls', -28.7520, 28.8940, 'Pięć kaskad, razem 948 m.', 'Five drops, 948 m in all.', 1500],
    ['iguazu', 'AR', 'Wodospady Iguazú', 'Iguazu Falls', -25.6953, -54.4367, 'Około 275 wodospadów naraz.', 'About 275 waterfalls at once.', 900],
    ['wiktoria', 'ZW', 'Wodospady Wiktorii', 'Victoria Falls', -17.9244, 25.8567, 'Dym, który grzmi: 108 m w dół.', 'The smoke that thunders: 108 m down.', 900],
    ['niagara', 'CA', 'Niagara', 'Niagara Falls', 43.0799, -79.0747, 'Najsłynniejszy wodospad Ameryki Północnej.', 'The most famous falls of North America.'],
    ['kaieteur', 'GY', 'Kaieteur', 'Kaieteur Falls', 5.1750, -59.4803, 'Jeden skok rzeki Potaro: 226 m.', 'A single drop of the Potaro river: 226 m.'],
    ['gullfoss', 'IS', 'Gullfoss', 'Gullfoss', 64.3271, -20.1199, 'Złoty Wodospad na dwóch stopniach.', 'The Golden Falls on two steps.'],
    ['seljalandsfoss', 'IS', 'Seljalandsfoss', 'Seljalandsfoss', 63.6156, -19.9886, 'Można przejść za ścianą wody.', 'You can walk behind the water.'],
    ['skogafoss', 'IS', 'Skógafoss', 'Skógafoss', 63.5321, -19.5114, 'Równa kurtyna wody, 60 m.', 'An even curtain of water, 60 m.'],
    ['dettifoss', 'IS', 'Dettifoss', 'Dettifoss', 65.8147, -16.3846, 'Jeden z najpotężniejszych w Europie.', 'One of the most powerful in Europe.'],
    ['yosemite', 'US', 'Wodospad Yosemite', 'Yosemite Falls', 37.7500, -119.5966, 'Trzy stopnie, 739 m.', 'Three steps, 739 m.'],
    ['multnomah', 'US', 'Wodospad Multnomah', 'Multnomah Falls', 45.5762, -122.1158, 'Kamienny mostek nad kaskadą.', 'A stone footbridge above the cascade.'],
    ['jogfalls', 'IN', 'Wodospad Jog', 'Jog Falls', 14.2294, 74.8125, 'Cztery strugi, 253 m.', 'Four streams, 253 m.', 900],
    ['nohkalikai', 'IN', 'Nohkalikai', 'Nohkalikai Falls', 25.2755, 91.6866, 'Najwyższy samotny skok wody w Indiach: 340 m.', 'India’s tallest plunge: 340 m.', 900],
    ['bangioc', 'VN', 'Ban Gioc', 'Ban Gioc Falls', 22.8547, 106.7240, 'Wodospad na granicy dwóch państw.', 'A waterfall on the border of two countries.'],
    ['huangguoshu', 'CN', 'Huangguoshu', 'Huangguoshu Falls', 25.9920, 105.6660, 'Za wodą biegnie jaskinia ze ścieżką.', 'A cave path runs behind the water.', 900],
    ['nachi', 'JP', 'Wodospad Nachi', 'Nachi Falls', 33.6754, 135.8876, 'Święty wodospad obok czerwonej pagody.', 'A sacred waterfall beside a red pagoda.'],
    ['sutherland', 'NZ', 'Wodospad Sutherland', 'Sutherland Falls', -44.8003, 167.7306, 'Trzy skoki, 580 m, na szlaku Milford.', 'Three leaps, 580 m, on the Milford Track.', 1200],
    ['wallaman', 'AU', 'Wallaman Falls', 'Wallaman Falls', -18.5925, 145.8017, 'Najwyższy jednym skokiem w Australii: 268 m.', 'Australia’s tallest single drop: 268 m.', 900],
    ['murchison', 'UG', 'Wodospad Murchisona', 'Murchison Falls', 2.2783, 31.6869, 'Cały Nil przeciska się przez szczelinę 7 m.', 'The whole Nile squeezes through a 7 m gap.'],
    ['tisissat', 'ET', 'Tis Issat', 'Blue Nile Falls', 11.4911, 37.5878, 'Dymiąca woda Nilu Błękitnego.', 'The smoking water of the Blue Nile.', 900],
    ['ouzoud', 'MA', 'Kaskady Ouzoud', 'Ouzoud Falls', 32.0150, -6.7190, 'Wodospad z tęczą i dzikimi małpami.', 'A rainbow waterfall with wild monkeys.'],
    ['ren', 'CH', 'Wodospad Renu', 'Rhine Falls', 47.6779, 8.6154, 'Najszerszy wodospad Szwajcarii.', 'Switzerland’s widest waterfall.'],
    ['staubbach', 'CH', 'Staubbach', 'Staubbach Falls', 46.5903, 7.9050, 'Wodny pył opada 297 m nad wioską.', 'Water dust falls 297 m above a village.'],
    ['krimml', 'AT', 'Wodospady Krimml', 'Krimml Waterfalls', 47.2080, 12.1700, 'Najwyższe w Austrii: 380 m.', 'The tallest in Austria: 380 m.', 900],
    ['gavarnie', 'FR', 'Cyrk Gavarnie', 'Gavarnie Falls', 42.6936, -0.0057, 'Wodospad 422 m w skalnym amfiteatrze.', 'A 422 m waterfall in an amphitheatre of rock.', 1500],
    ['voringsfossen', 'NO', 'Vøringsfossen', 'Vøringsfossen', 60.4267, 7.2520, 'Woda spada w głąb doliny Måbødalen.', 'Water drops into the Måbødalen valley.', 900],
    ['plitwice', 'HR', 'Jeziora Plitwickie', 'Plitvice Lakes', 44.9025, 15.6105, 'Szesnaście jezior połączonych wodospadami.', 'Sixteen lakes linked by waterfalls.', 900],
    ['siklawa', 'PL', 'Wielka Siklawa', 'Wielka Siklawa', 49.2142, 20.0440, 'Najwyższy wodospad Polski.', 'Poland’s tallest waterfall.'],
    ['kamienczyk', 'PL', 'Wodospad Kamieńczyka', 'Kamieńczyk Falls', 50.8118, 15.4957, 'Trzy kaskady w skalnym wąwozie.', 'Three cascades in a rocky gorge.'],
  ],
  gora: [
    ['everest', 'NP', 'Mount Everest', 'Mount Everest', 28.0043, 86.8571, 'Dach świata: 8849 m. Widok spod bazy.', 'The roof of the world: 8849 m. Seen from base camp.', 1500],
    ['annapurna', 'NP', 'Sanktuarium Annapurny', 'Annapurna Sanctuary', 28.5306, 83.8780, 'Kocioł między ośmiotysięcznikami.', 'A bowl among the eight-thousanders.', 1200],
    ['matterhorn', 'CH', 'Matterhorn', 'Matterhorn', 45.9836, 7.7838, 'Najbardziej rozpoznawalny szczyt Alp: 4478 m.', 'The best-known peak of the Alps: 4478 m.', 1000],
    ['montblanc', 'FR', 'Mont Blanc', 'Mont Blanc', 45.8788, 6.8873, 'Najwyższy w Alpach. Widok z Aiguille du Midi.', 'Highest in the Alps. Seen from Aiguille du Midi.', 1200],
    ['eiger', 'CH', 'Eiger', 'Eiger', 46.5848, 7.9612, 'Północna ściana nad Kleine Scheidegg.', 'The north face above Kleine Scheidegg.', 900],
    ['trecime', 'IT', 'Tre Cime di Lavaredo', 'Tre Cime di Lavaredo', 46.6126, 12.2960, 'Trzy wieże Dolomitów.', 'The three towers of the Dolomites.', 1200],
    ['triglav', 'SI', 'Triglav', 'Triglav', 46.3783, 13.8367, 'Trójgłowy dach Słowenii: 2864 m.', 'Slovenia’s three-headed roof: 2864 m.', 1200],
    ['rysy', 'PL', 'Rysy', 'Rysy', 49.1795, 20.0881, 'Najwyższy szczyt Polski: 2499 m.', 'Poland’s highest peak: 2499 m.', 900],
    ['giewont', 'PL', 'Giewont', 'Giewont', 49.2510, 19.9340, 'Śpiący rycerz nad Zakopanem.', 'The sleeping knight above Zakopane.'],
    ['olimp', 'GR', 'Olimp', 'Mount Olympus', 40.0856, 22.3586, 'Siedziba greckich bogów: 2918 m.', 'Home of the Greek gods: 2918 m.', 900],
    ['bennevis', 'GB', 'Ben Nevis', 'Ben Nevis', 56.7969, -5.0036, 'Najwyższy szczyt Wysp Brytyjskich: 1345 m.', 'The highest peak of the British Isles: 1345 m.'],
    ['oldmanstorr', 'GB', 'Old Man of Storr', 'Old Man of Storr', 57.5072, -6.1830, 'Skalna iglica wyspy Skye.', 'The rock needle of Skye.'],
    ['elbrus', 'RU', 'Elbrus', 'Mount Elbrus', 43.3000, 42.4600, 'Dwugłowy olbrzym Kaukazu: 5642 m.', 'The two-headed giant of the Caucasus: 5642 m.', 2000],
    ['ararat', 'TR', 'Ararat', 'Mount Ararat', 39.6650, 44.2600, 'Samotny szczyt 5137 m. Widok od południa.', 'A lone 5137 m peak. Seen from the south.', 3000],
    ['fudzi', 'JP', 'Fudżi', 'Mount Fuji', 35.5012, 138.8014, 'Święta góra Japonii. Widok z pagody Chureito.', 'Japan’s sacred mountain. Seen from Chureito Pagoda.'],
    ['huangshan', 'CN', 'Huangshan', 'Huangshan', 30.1330, 118.1680, 'Żółte Góry: sosny, granit i morze chmur.', 'The Yellow Mountains: pines, granite, a sea of clouds.', 1500],
    ['huashan', 'CN', 'Hua Shan', 'Mount Hua', 34.4830, 110.0820, 'Najbardziej przepaściste schody świata.', 'The most vertiginous stairs in the world.', 1500],
    ['kinabalu', 'MY', 'Kinabalu', 'Mount Kinabalu', 6.0750, 116.5580, 'Granitowy dach Borneo: 4095 m.', 'The granite roof of Borneo: 4095 m.', 1500],
    ['aoraki', 'NZ', 'Aoraki', 'Aoraki / Mount Cook', -43.6880, 170.0930, 'Najwyższa góra Nowej Zelandii. Widok z Hooker Valley.', 'New Zealand’s highest. Seen from Hooker Valley.', 1500],
    ['stolowa', 'ZA', 'Góra Stołowa', 'Table Mountain', -33.9575, 18.4030, 'Płaski szczyt nad Kapsztadem.', 'The flat top above Cape Town.', 900],
    ['toubkal', 'MA', 'Dżabal Tubkal', 'Toubkal', 31.0597, -7.9150, 'Dach Atlasu: 4167 m.', 'The roof of the Atlas: 4167 m.', 1200],
    ['fitzroy', 'AR', 'Fitz Roy', 'Fitz Roy', -49.2790, -72.9840, 'Dymiąca Góra Patagonii. Widok z Laguna de los Tres.', 'Patagonia’s Smoking Mountain. Seen from Laguna de los Tres.', 1200],
    ['torresdelpaine', 'CL', 'Torres del Paine', 'Torres del Paine', -50.9440, -72.9540, 'Trzy granitowe wieże nad laguną.', 'Three granite towers above a lagoon.', 1200],
    ['aconcagua', 'AR', 'Aconcagua', 'Aconcagua', -32.8070, -69.9430, 'Najwyższa poza Azją: 6961 m. Widok z laguny Horcones.', 'Highest outside Asia: 6961 m. Seen from Horcones.', 1500],
    ['glowacukru', 'BR', 'Głowa Cukru', 'Sugarloaf Mountain', -22.9490, -43.1565, 'Granitowy stożek nad zatoką Rio.', 'A granite cone above the bay of Rio.', 900],
    ['roraima', 'VE', 'Roraima', 'Mount Roraima', 5.1430, -60.7620, 'Góra stołowa, na której zbiegają się trzy kraje.', 'A table mountain where three countries meet.', 3000],
    ['denali', 'US', 'Denali', 'Denali', 63.0690, -151.0070, 'Dach Ameryki Północnej: 6190 m.', 'The roof of North America: 6190 m.', 8000],
    ['halfdome', 'US', 'Half Dome', 'Half Dome', 37.7305, -119.5735, 'Przecięta kopuła Yosemite. Widok z Glacier Point.', 'Yosemite’s cut dome. Seen from Glacier Point.'],
  ],
  wulkan: [
    ['kilimandzaro', 'TZ', 'Kilimandżaro', 'Kilimanjaro', -3.0758, 37.3533, 'Wulkan z lodem na równiku: 5895 m.', 'A volcano with ice near the equator: 5895 m.', 1500],
    ['etna', 'IT', 'Etna', 'Mount Etna', 37.7000, 14.9990, 'Najwyższy czynny wulkan Europy.', 'Europe’s tallest active volcano.', 1500],
    ['wezuwiusz', 'IT', 'Wezuwiusz', 'Vesuvius', 40.8240, 14.4260, 'Krater nad Zatoką Neapolitańską.', 'The crater above the Bay of Naples.', 900],
    ['stromboli', 'IT', 'Stromboli', 'Stromboli', 38.7950, 15.2150, 'Latarnia Morza Śródziemnego: wybucha co kilkanaście minut.', 'The lighthouse of the Mediterranean: erupts every few minutes.', 2500],
    ['teide', 'ES', 'Teide', 'Teide', 28.2230, -16.6300, 'Dach Hiszpanii: 3715 m.', 'The roof of Spain: 3715 m.', 3000],
    ['hverfjall', 'IS', 'Hverfjall', 'Hverfjall', 65.6060, -16.8750, 'Równy pierścień czarnego popiołu.', 'An even ring of black ash.', 900],
    ['bromo', 'ID', 'Bromo', 'Mount Bromo', -7.9425, 112.9530, 'Dymiący krater w morzu piasku.', 'A smoking crater in a sea of sand.', 900],
    ['ijen', 'ID', 'Kawah Ijen', 'Kawah Ijen', -8.0580, 114.2420, 'Turkusowe kwaśne jezioro i błękitne płomienie.', 'A turquoise acid lake and blue flames.', 1200],
    ['tambora', 'ID', 'Tambora', 'Mount Tambora', -8.2470, 117.9900, 'Wybuch z 1815 r. zabrał Europie lato.', 'Its 1815 eruption took away Europe’s summer.', 4000],
    ['krakatau', 'ID', 'Krakatau', 'Krakatoa', -6.1020, 105.4230, 'Wyspa, której wybuch słyszano tysiące kilometrów dalej.', 'An island whose blast was heard thousands of kilometres away.', 3000],
    ['mayon', 'PH', 'Mayon', 'Mayon Volcano', 13.1830, 123.7010, 'Prawie idealny stożek. Widok z ruin Cagsawa.', 'An almost perfect cone. Seen from the Cagsawa ruins.', 2500],
    ['aso', 'JP', 'Aso', 'Mount Aso', 32.8840, 131.0850, 'Jedna z największych kalder świata.', 'One of the largest calderas in the world.', 1500],
    ['kilauea', 'US', 'Kilauea', 'Kīlauea', 19.4200, -155.2880, 'Jeden z najaktywniejszych wulkanów Ziemi.', 'One of the most active volcanoes on Earth.', 2000],
    ['crater', 'US', 'Jezioro Kraterowe', 'Crater Lake', 42.9120, -122.1430, 'Najgłębsze jezioro USA w zapadniętym wulkanie.', 'The deepest lake in the USA, in a collapsed volcano.', 1500],
    ['sthelens', 'US', 'Mount St. Helens', 'Mount St. Helens', 46.2770, -122.2170, 'Góra, która w 1980 r. straciła szczyt.', 'The mountain that lost its top in 1980.', 1500],
    ['cotopaxi', 'EC', 'Cotopaxi', 'Cotopaxi', -0.6640, -78.4380, 'Biały stożek Andów: 5897 m.', 'The white cone of the Andes: 5897 m.', 2500],
    ['villarrica', 'CL', 'Villarrica', 'Villarrica', -39.3930, -71.9640, 'Wulkan z jeziorem lawy.', 'A volcano with a lava lake.', 3500],
    ['arenal', 'CR', 'Arenal', 'Arenal Volcano', 10.4630, -84.7270, 'Stożek nad lasem deszczowym.', 'A cone above the rainforest.', 2500],
    ['pacaya', 'GT', 'Pacaya', 'Pacaya', 14.3890, -90.6050, 'Czarne pola lawy koło stolicy.', 'Black lava fields near the capital.', 2000],
    ['ngorongoro', 'TZ', 'Krater Ngorongoro', 'Ngorongoro Crater', -3.2430, 35.4870, 'Wielka kaldera pełna zwierząt.', 'A great caldera full of animals.', 1500],
    ['ertaale', 'ET', 'Erta Ale', 'Erta Ale', 13.6030, 40.6630, 'Dymiąca Góra z jeziorem lawy na pustyni.', 'The Smoking Mountain: a lava lake in the desert.', 2000],
    ['nyiragongo', 'CD', 'Nyiragongo', 'Nyiragongo', -1.5210, 29.2500, 'Szybka lawa i ognisty krater.', 'Fast lava and a fiery crater.', 3500],
    ['santorini', 'GR', 'Santoryn', 'Santorini', 36.4610, 25.3750, 'Białe domy na krawędzi kaldery.', 'White houses on a caldera’s rim.', 900],
    ['tongariro', 'NZ', 'Tongariro', 'Tongariro', -39.1340, 175.6520, 'Szmaragdowe Jeziora na wulkanicznym szlaku.', 'The Emerald Lakes on a volcanic trail.', 1200],
  ],
  kanion: [
    ['kolorado', 'US', 'Wielki Kanion', 'Grand Canyon', 36.0617, -112.1077, 'Do 1800 m głębokości. Widok z Mather Point.', 'Up to 1800 m deep. Seen from Mather Point.', 900],
    ['antelope', 'US', 'Kanion Antylopy', 'Antelope Canyon', 36.8619, -111.3743, 'Szczelina, w której płynie światło.', 'A slot where light flows.', 900],
    ['horseshoe', 'US', 'Horseshoe Bend', 'Horseshoe Bend', 36.8791, -111.5104, 'Rzeka Kolorado zatacza podkowę.', 'The Colorado river bends into a horseshoe.', 900],
    ['bryce', 'US', 'Kanion Bryce', 'Bryce Canyon', 37.6230, -112.1660, 'Tysiące skalnych iglic.', 'Thousands of rock spires.', 900],
    ['zion', 'US', 'Kanion Zion', 'Zion Canyon', 37.2690, -112.9480, 'Czerwone ściany nad Virgin River.', 'Red walls above the Virgin River.', 1200],
    ['colca', 'PE', 'Kanion Colca', 'Colca Canyon', -15.6117, -71.9060, 'Nad przepaścią krążą kondory.', 'Condors circle above the abyss.', 1200],
    ['cobre', 'MX', 'Miedziany Kanion', 'Copper Canyon', 27.5290, -107.8270, 'Sześć kanionów i kolej na krawędzi.', 'Six canyons and a railway on the rim.', 1200],
    ['fishriver', 'NA', 'Kanion Rzeki Rybnej', 'Fish River Canyon', -27.5880, 17.6140, 'Największy kanion Afryki.', 'The largest canyon in Africa.', 1200],
    ['blyde', 'ZA', 'Kanion Blyde', 'Blyde River Canyon', -24.5720, 30.7990, 'Trzy Ronda: skalne chaty olbrzymów.', 'The Three Rondavels: giants’ huts of rock.', 900],
    ['verdon', 'FR', 'Wąwóz Verdon', 'Verdon Gorge', 43.7370, 6.3650, 'Turkusowa rzeka w wapiennych ścianach.', 'A turquoise river between limestone walls.', 1200],
    ['tara', 'ME', 'Kanion Tary', 'Tara River Canyon', 43.1500, 19.2950, 'Najgłębszy kanion Europy. Widok z mostu.', 'Europe’s deepest canyon. Seen from the bridge.', 900],
    ['vikos', 'GR', 'Wąwóz Vikos', 'Vikos Gorge', 39.9060, 20.7560, 'Jeden z najgłębszych wąwozów w stosunku do szerokości.', 'One of the deepest gorges for its width.', 1200],
    ['samaria', 'GR', 'Wąwóz Samaria', 'Samaria Gorge', 35.2720, 23.9610, 'Żelazne Wrota Krety.', 'The Iron Gates of Crete.', 2500],
    ['fjadrargljufur', 'IS', 'Fjaðrárgljúfur', 'Fjaðrárgljúfur', 63.7720, -18.1720, 'Kręty kanion porośnięty mchem.', 'A winding canyon covered in moss.', 900],
    ['skokitygrysa', 'CN', 'Wąwóz Skaczącego Tygrysa', 'Tiger Leaping Gorge', 27.2300, 100.1400, 'Jangcy między pięciotysięcznikami.', 'The Yangtze between five-thousanders.', 3000],
    ['szaryn', 'KZ', 'Kanion Szaryński', 'Charyn Canyon', 43.3500, 79.0800, 'Dolina Zamków na stepie.', 'The Valley of Castles on the steppe.', 1500],
    ['wadimudzib', 'JO', 'Wadi Mudżib', 'Wadi Mujib', 31.4670, 35.5730, 'Kanion wpadający do Morza Martwego.', 'A canyon that opens onto the Dead Sea.', 900],
    ['todra', 'MA', 'Wąwóz Todra', 'Todgha Gorge', 31.5880, -5.5920, 'Ściany 300 m, przejście na kilkanaście kroków.', 'Walls of 300 m, a passage a few steps wide.', 900],
    ['kingscanyon', 'AU', 'Kings Canyon', 'Kings Canyon', -24.2500, 131.5750, 'Czerwony kanion w sercu Australii.', 'A red canyon in the heart of Australia.', 1500],
    ['dunajec', 'PL', 'Przełom Dunajca', 'Dunajec River Gorge', 49.4130, 20.4250, 'Rzeka pod Trzema Koronami i Sokolicą.', 'The river below Trzy Korony and Sokolica.', 2500],
  ],
  skala: [
    ['uluru', 'AU', 'Uluru', 'Uluru', -25.3390, 131.0130, 'Święta czerwona skała. Ogląda się ją z dołu.', 'A sacred red rock, seen from below.', 1800],
    ['monumentvalley', 'US', 'Monument Valley', 'Monument Valley', 36.9830, -110.1120, 'Skalne wieże z kowbojskich filmów.', 'Rock towers from the western films.', 1200],
    ['delicatearch', 'US', 'Delicate Arch', 'Delicate Arch', 38.7436, -109.4993, 'Samotny łuk z piaskowca.', 'A lone sandstone arch.'],
    ['devilstower', 'US', 'Diabelska Wieża', 'Devils Tower', 44.5902, -104.7146, 'Kolumna skał wyrastająca z prerii.', 'A column of rock rising from the prairie.', 900],
    ['thewave', 'US', 'The Wave', 'The Wave', 36.9959, -112.0062, 'Fala zastygła w piaskowcu.', 'A wave frozen in sandstone.', 900],
    ['kapadocja', 'TR', 'Kapadocja', 'Cappadocia', 38.6430, 34.8290, 'Dolina kamiennych kominów wróżek.', 'A valley of fairy chimneys.', 1500],
    ['pamukkale', 'TR', 'Pamukkale', 'Pamukkale', 37.9210, 29.1210, 'Bawełniany Zamek: białe tarasy z wodą.', 'The Cotton Castle: white terraces of water.', 900],
    ['meteory', 'GR', 'Meteory', 'Meteora', 39.7140, 21.6310, 'Klasztory na skalnych słupach.', 'Monasteries on pillars of rock.', 1200],
    ['grobla', 'GB', 'Grobla Olbrzyma', 'Giant’s Causeway', 55.2408, -6.5116, 'Około 40 tysięcy bazaltowych kolumn.', 'About 40,000 basalt columns.'],
    ['prebischtor', 'CZ', 'Pravčická brána', 'Pravčická brána', 50.8839, 14.2814, 'Największa skalna brama Europy.', 'Europe’s largest rock arch.'],
    ['bastei', 'DE', 'Bastei', 'Bastei', 50.9620, 14.0730, 'Kamienny most między skałami nad Łabą.', 'A stone bridge between rocks above the Elbe.'],
    ['szczeliniec', 'PL', 'Szczeliniec Wielki', 'Szczeliniec Wielki', 50.4860, 16.3400, 'Skalny labirynt Gór Stołowych.', 'The rock maze of the Table Mountains.'],
    ['preikestolen', 'NO', 'Preikestolen', 'Preikestolen', 58.9864, 6.1886, 'Ambona 604 m nad fiordem.', 'A pulpit 604 m above the fjord.', 900],
    ['trolltunga', 'NO', 'Trolltunga', 'Trolltunga', 60.1242, 6.7400, 'Język Trolla nad jeziorem.', 'The Troll’s Tongue above a lake.', 900],
    ['zhangjiajie', 'CN', 'Zhangjiajie', 'Zhangjiajie', 29.3460, 110.4560, 'Las kamiennych filarów.', 'A forest of stone pillars.', 2500],
    ['danxia', 'CN', 'Tęczowe Góry Zhangye', 'Zhangye Danxia', 38.9180, 100.1330, 'Skały w kolorowe pasy.', 'Rocks in coloured stripes.', 3500],
    ['shilin', 'CN', 'Kamienny Las', 'Stone Forest', 24.8150, 103.3250, 'Labirynt wapiennych iglic.', 'A labyrinth of limestone needles.', 1500],
    ['vinicunca', 'PE', 'Vinicunca', 'Rainbow Mountain', -13.8700, -71.3030, 'Tęczowa Góra na 5000 m.', 'The Rainbow Mountain at 5000 m.', 1500],
    ['sigiriya', 'LK', 'Sigiriya', 'Sigiriya', 7.9570, 80.7603, 'Lwia Skała z ruinami pałacu.', 'Lion Rock with a palace ruin.', 900],
    ['tsingy', 'MG', 'Tsingy de Bemaraha', 'Tsingy de Bemaraha', -18.9200, 44.7950, 'Kamienne ostrza Madagaskaru.', 'The stone blades of Madagascar.', 5000],
    ['waverock', 'AU', 'Wave Rock', 'Wave Rock', -32.4436, 118.8974, 'Skalna fala wysoka na 15 m.', 'A wave of rock 15 m high.'],
    ['spitzkoppe', 'NA', 'Spitzkoppe', 'Spitzkoppe', -21.8280, 15.1910, 'Granitowe szczyty na pustyni.', 'Granite peaks in the desert.', 2500],
    ['valleluna', 'CL', 'Dolina Księżycowa', 'Valley of the Moon', -22.9250, -68.2880, 'Sól, piasek i krajobraz jak na Księżycu.', 'Salt, sand and a lunar landscape.', 2000],
    ['richat', 'MR', 'Oko Sahary', 'Eye of the Sahara', 21.1240, -11.4020, 'Skalne kręgi szerokie na 40 km.', 'Rings of rock 40 km across.', 2500],
  ],
  jaskinia: [
    ['wieliczka', 'PL', 'Kopalnia Soli w Wieliczce', 'Wieliczka Salt Mine', 49.9834, 20.0557, 'Podziemne miasto wykute w soli.', 'An underground city carved in salt.'],
    ['postojna', 'SI', 'Jaskinia Postojna', 'Postojna Cave', 45.7826, 14.2039, 'Podziemna kolejka i odmieniec jaskiniowy.', 'An underground train and the olm.'],
    ['szkocjan', 'SI', 'Jaskinie Szkocjańskie', 'Škocjan Caves', 45.6650, 13.9930, 'Rzeka w ogromnym podziemnym kanionie.', 'A river in a huge underground canyon.', 900],
    ['macocha', 'CZ', 'Macocha', 'Macocha Abyss', 49.3730, 16.7300, 'Przepaść głęboka na 138 m.', 'An abyss 138 m deep.'],
    ['eisriesenwelt', 'AT', 'Eisriesenwelt', 'Eisriesenwelt', 47.5030, 13.1900, 'Świat Lodowych Olbrzymów.', 'The World of the Ice Giants.', 900],
    ['sondoong', 'VN', 'Hang Sơn Đoòng', 'Hang Sơn Đoòng', 17.4560, 106.2870, 'Największa jaskinia świata, z własnym lasem.', 'The largest cave in the world, with its own forest.', 1500],
    ['waitomo', 'NZ', 'Jaskinie Waitomo', 'Waitomo Caves', -38.2608, 175.1036, 'Niebo z tysięcy świecących larw.', 'A sky of thousands of glow-worms.'],
    ['mammoth', 'US', 'Mammoth Cave', 'Mammoth Cave', 37.1870, -86.1010, 'Najdłuższy system jaskiń na Ziemi.', 'The longest cave system on Earth.', 900],
    ['carlsbad', 'US', 'Carlsbad Caverns', 'Carlsbad Caverns', 32.1770, -104.4430, 'O zmierzchu wylatują chmury nietoperzy.', 'Clouds of bats fly out at dusk.', 900],
    ['ikkil', 'MX', 'Cenota Ik Kil', 'Ik Kil Cenote', 20.6610, -88.5504, 'Studnia w dżungli z lianami do wody.', 'A well in the jungle, vines down to the water.'],
    ['batu', 'MY', 'Jaskinie Batu', 'Batu Caves', 3.2374, 101.6839, 'Tęczowe schody do świętej groty.', 'Rainbow stairs to a sacred cave.'],
    ['reedflute', 'CN', 'Jaskinia Trzcinowego Fletu', 'Reed Flute Cave', 25.3040, 110.2720, 'Kolorowe światła i napisy sprzed wieków.', 'Coloured lights and centuries-old inscriptions.'],
  ],
  gejzer: [
    ['oldfaithful', 'US', 'Old Faithful', 'Old Faithful', 44.4605, -110.8281, 'Gejzer, według którego można nastawić zegarek.', 'A geyser you can almost set your watch by.'],
    ['prismatic', 'US', 'Grand Prismatic Spring', 'Grand Prismatic Spring', 44.5251, -110.8382, 'Tęczowe gorące źródło.', 'A rainbow-coloured hot spring.'],
    ['strokkur', 'IS', 'Strokkur', 'Strokkur', 64.3127, -20.3007, 'Wybucha co kilka minut.', 'Erupts every few minutes.'],
    ['blekitnalaguna', 'IS', 'Błękitna Laguna', 'Blue Lagoon', 63.8804, -22.4495, 'Mleczna, ciepła woda wśród lawy.', 'Milky warm water among lava.'],
    ['tatio', 'CL', 'El Tatio', 'El Tatio', -22.3320, -68.0130, 'Dziesiątki gejzerów na 4300 m.', 'Dozens of geysers at 4300 m.', 1200],
    ['waiotapu', 'NZ', 'Wai-O-Tapu', 'Wai-O-Tapu', -38.3570, 176.3690, 'Basen Szampański z pomarańczowym brzegiem.', 'The Champagne Pool with its orange rim.', 900],
    ['beppu', 'JP', 'Piekła Beppu', 'Hells of Beppu', 33.3170, 131.4690, 'Siedem parujących stawów.', 'Seven steaming ponds.', 900],
    ['dallol', 'ET', 'Dallol', 'Dallol', 14.2400, 40.2980, 'Żółto-zielone źródła w najgorętszym zakątku Ziemi.', 'Yellow-green springs in one of the hottest corners of Earth.', 1500],
    ['dolinagejzerow', 'RU', 'Dolina Gejzerów', 'Valley of Geysers', 54.4310, 160.1390, 'Ukryta dolina Kamczatki.', 'Kamchatka’s hidden valley.', 2500],
    ['rotorua', 'NZ', 'Pohutu', 'Pōhutu Geyser', -38.1630, 176.2540, 'Największy czynny gejzer półkuli południowej.', 'The largest active geyser of the southern hemisphere.'],
  ],
  jezioro: [
    ['uyuni', 'BO', 'Salar de Uyuni', 'Salar de Uyuni', -20.3060, -67.0350, 'Największe solnisko: po deszczu niebo pod stopami.', 'The largest salt flat: after rain, the sky underfoot.', 9000],
    ['bajkal', 'RU', 'Bajkał', 'Lake Baikal', 53.2030, 107.3440, 'Najgłębsze jezioro świata. Skała Szamanka.', 'The deepest lake in the world. Shaman Rock.', 900],
    ['titicaca', 'PE', 'Titicaca', 'Lake Titicaca', -15.8340, -70.0170, 'Jezioro na 3800 m, a na nim pływające wyspy z trzciny.', 'A lake at 3800 m with floating islands of reed.', 2500],
    ['moraine', 'CA', 'Jezioro Moraine', 'Moraine Lake', 51.3280, -116.1820, 'Turkus w Dolinie Dziesięciu Szczytów.', 'Turquoise in the Valley of the Ten Peaks.'],
    ['louise', 'CA', 'Jezioro Louise', 'Lake Louise', 51.4170, -116.2170, 'Lodowcowa woda pod ścianą gór.', 'Glacial water below a wall of mountains.'],
    ['bled', 'SI', 'Jezioro Bled', 'Lake Bled', 46.3630, 14.0940, 'Wyspa z kościołem i zamek na skale.', 'An island church and a castle on a rock.', 1200],
    ['morskieoko', 'PL', 'Morskie Oko', 'Morskie Oko', 49.2010, 20.0710, 'Największe jezioro Tatr.', 'The largest lake of the Tatras.', 900],
    ['hallstatt', 'AT', 'Hallstatt', 'Hallstatt', 47.5622, 13.6493, 'Wioska odbita w jeziorze.', 'A village mirrored in a lake.'],
    ['jiuzhaigou', 'CN', 'Jiuzhaigou', 'Jiuzhaigou', 33.1640, 103.9000, 'Jeziora w kolorach pawich piór.', 'Lakes the colours of peacock feathers.', 2000],
    ['martwe', 'JO', 'Morze Martwe', 'Dead Sea', 31.7050, 35.5850, 'Najniższy brzeg na Ziemi.', 'The lowest shore on Earth.', 1200],
    ['natron', 'TZ', 'Jezioro Natron', 'Lake Natron', -2.5700, 36.0100, 'Czerwona woda i flamingi.', 'Red water and flamingos.', 5000],
    ['okawango', 'BW', 'Delta Okawango', 'Okavango Delta', -19.2850, 22.8000, 'Rzeka, która kończy się na pustyni.', 'A river that ends in the desert.', 9000],
    ['pantanal', 'BR', 'Pantanal', 'Pantanal', -17.0000, -56.9500, 'Największe mokradło świata.', 'The world’s largest wetland.', 9000],
    ['everglades', 'US', 'Everglades', 'Everglades', 25.3850, -80.6100, 'Rzeka trawy i aligatorów.', 'A river of grass and alligators.', 1500],
    ['hillier', 'AU', 'Różowe Jezioro', 'Pink Lake', -28.1700, 114.2500, 'Hutt Lagoon: woda jak lemoniada.', 'Hutt Lagoon: water like pink lemonade.', 2500],
    ['biebrza', 'PL', 'Bagna Biebrzańskie', 'Biebrza Marshes', 53.3000, 22.6200, 'Królestwo łosi i ptaków.', 'A kingdom of elk and birds.', 4000],
    ['kaindy', 'KZ', 'Jezioro Kaindy', 'Lake Kaindy', 42.9850, 78.4650, 'Zatopiony las, z wody sterczą pnie.', 'A drowned forest: trunks rise from the water.', 900],
  ],
  lod: [
    ['peritomoreno', 'AR', 'Perito Moreno', 'Perito Moreno Glacier', -50.4680, -73.0320, 'Lodowa ściana, która z hukiem pęka.', 'An ice wall that breaks with a roar.', 1500],
    ['jokulsarlon', 'IS', 'Jökulsárlón', 'Jökulsárlón', 64.0480, -16.1800, 'Laguna z górami lodowymi.', 'A lagoon of icebergs.', 1500],
    ['ilulissat', 'GL', 'Lodowy Fiord Ilulissat', 'Ilulissat Icefjord', 69.2030, -51.1200, 'Fabryka gór lodowych Grenlandii.', 'Greenland’s iceberg factory.', 1500],
    ['aletsch', 'CH', 'Lodowiec Aletsch', 'Aletsch Glacier', 46.4070, 8.0820, 'Najdłuższy lodowiec Alp.', 'The longest glacier of the Alps.', 1500],
    ['geiranger', 'NO', 'Geirangerfjord', 'Geirangerfjord', 62.1010, 7.2060, 'Fiord Siedmiu Sióstr.', 'The fjord of the Seven Sisters.', 1200],
    ['milford', 'NZ', 'Milford Sound', 'Milford Sound', -44.6715, 167.9250, 'Fiord z Mitre Peak na straży.', 'A fjord guarded by Mitre Peak.', 1200],
    ['lofoty', 'NO', 'Lofoty', 'Lofoten', 67.9330, 13.0890, 'Czerwone rorbuer pod ostrymi szczytami.', 'Red cabins beneath sharp peaks.', 900],
    ['nordkapp', 'NO', 'Przylądek Północny', 'North Cape', 71.1710, 25.7836, 'Klif na końcu Europy.', 'The cliff at the end of Europe.', 900],
    ['svalbard', 'SJ', 'Longyearbyen', 'Longyearbyen', 78.2200, 15.6500, 'Jedno z najdalej na północ położonych miasteczek.', 'One of the northernmost towns in the world.', 1500],
    ['franzjosef', 'NZ', 'Lodowiec Franciszka Józefa', 'Franz Josef Glacier', -43.4270, 170.1720, 'Lód, który schodzi prawie do lasu deszczowego.', 'Ice that comes down almost to the rainforest.', 2000],
    ['mendenhall', 'US', 'Lodowiec Mendenhall', 'Mendenhall Glacier', 58.4170, -134.5450, 'Lodowiec na przedmieściach Juneau.', 'A glacier in the suburbs of Juneau.', 1200],
  ],
  pustynia: [
    ['sossusvlei', 'NA', 'Sossusvlei', 'Sossusvlei', -24.7590, 15.2920, 'Martwe drzewa pod czerwonymi wydmami.', 'Dead trees beneath red dunes.', 1200],
    ['ergchebbi', 'MA', 'Erg Chebbi', 'Erg Chebbi', 31.1450, -3.9800, 'Złote wydmy Sahary przy Merzoudze.', 'Golden Sahara dunes by Merzouga.', 2000],
    ['bialapustynia', 'EG', 'Biała Pustynia', 'White Desert', 27.2700, 28.1900, 'Kredowe grzyby wyrzeźbione wiatrem.', 'Chalk mushrooms carved by the wind.', 5000],
    ['wadirum', 'JO', 'Wadi Rum', 'Wadi Rum', 29.5760, 35.4200, 'Dolina Księżycowa Beduinów.', 'The Bedouins’ Valley of the Moon.', 1500],
    ['atakama', 'CL', 'Ręka Pustyni', 'Hand of the Desert', -24.1585, -70.1565, 'Dłoń wyrastająca z Atakamy.', 'A hand rising from the Atacama.', 900],
    ['dolinasmierci', 'US', 'Dolina Śmierci', 'Death Valley', 36.2300, -116.7680, 'Badwater: 86 m poniżej poziomu morza.', 'Badwater: 86 m below sea level.', 1200],
    ['whitesands', 'US', 'White Sands', 'White Sands', 32.8200, -106.2730, 'Śnieżnobiałe wydmy z gipsu.', 'Snow-white dunes of gypsum.', 1500],
    ['darwaza', 'TM', 'Wrota Piekieł', 'Darvaza Gas Crater', 40.2526, 58.4397, 'Płonący krater na pustyni Kara-kum.', 'A burning crater in the Karakum Desert.', 900],
    ['pinnacles', 'AU', 'The Pinnacles', 'The Pinnacles', -30.6060, 115.1580, 'Tysiące kamiennych słupów w piasku.', 'Thousands of stone pillars in the sand.', 1500],
    ['huacachina', 'PE', 'Huacachina', 'Huacachina', -14.0875, -75.7634, 'Oaza wśród ogromnych wydm.', 'An oasis among huge dunes.'],
    ['lencois', 'BR', 'Lençóis Maranhenses', 'Lençóis Maranhenses', -2.6300, -42.8700, 'Białe wydmy z deszczowymi lagunami.', 'White dunes with lagoons of rain.', 7000],
    ['gobi', 'MN', 'Płonące Klify', 'Flaming Cliffs', 44.1380, 103.7270, 'Tu znaleziono słynne gniazda dinozaurów.', 'Where the famous dinosaur nests were found.', 1500],
    ['wydmalebsko', 'PL', 'Wydma Łącka', 'Łącka Dune', 54.7530, 17.4430, 'Ruchome wydmy nad Bałtykiem.', 'Moving dunes on the Baltic.', 1200],
    ['pilat', 'FR', 'Wydma Piłata', 'Dune of Pilat', 44.5890, -1.2130, 'Najwyższa wydma Europy.', 'Europe’s tallest dune.', 900],
  ],
  wybrzeze: [
    ['moher', 'IE', 'Klify Moheru', 'Cliffs of Moher', 52.9715, -9.4265, 'Ściana 214 m nad Atlantykiem.', 'A 214 m wall above the Atlantic.', 900],
    ['halong', 'VN', 'Zatoka Hạ Long', 'Hạ Long Bay', 20.9110, 107.0180, 'Ponad 1600 wapiennych wysp.', 'More than 1,600 limestone islands.', 6000],
    ['apostolowie', 'AU', 'Dwunastu Apostołów', 'Twelve Apostles', -38.6640, 143.1040, 'Skalne słupy w oceanie.', 'Pillars of rock in the ocean.', 900],
    ['etretat', 'FR', 'Étretat', 'Étretat', 49.7080, 0.1990, 'Kredowe łuki Normandii.', 'The chalk arches of Normandy.', 900],
    ['dover', 'GB', 'Białe Klify Dover', 'White Cliffs of Dover', 51.1340, 1.3570, 'Kredowa brama Anglii.', 'The chalk gate of England.', 1200],
    ['durdledoor', 'GB', 'Durdle Door', 'Durdle Door', 50.6213, -2.2766, 'Łuk na wybrzeżu z czasów dinozaurów.', 'An arch on the Jurassic Coast.'],
    ['reynisfjara', 'IS', 'Reynisfjara', 'Reynisfjara', 63.4045, -19.0450, 'Czarna plaża i trolle w wodzie.', 'A black beach and trolls in the sea.', 900],
    ['navagio', 'GR', 'Zatoka Wraku', 'Navagio Beach', 37.8600, 20.6260, 'Wrak pod białym klifem Zakynthos.', 'A shipwreck below Zakynthos’ white cliffs.', 1200],
    ['caboroca', 'PT', 'Cabo da Roca', 'Cabo da Roca', 38.7805, -9.4990, 'Najdalej na zachód wysunięty przylądek kontynentu.', 'The westernmost point of the continent.'],
    ['ponta', 'PT', 'Ponta da Piedade', 'Ponta da Piedade', 37.0810, -8.6690, 'Złote groty Algarve.', 'The golden grottoes of the Algarve.'],
    ['bigsur', 'US', 'Big Sur', 'Big Sur', 36.3715, -121.9020, 'Most Bixby nad Pacyfikiem.', 'Bixby Bridge above the Pacific.', 900],
    ['napali', 'US', 'Nā Pali', 'Nā Pali Coast', 22.1510, -159.6460, 'Zielone żebra Hawajów. Widok z Kalalau.', 'The green ribs of Hawaii. Seen from Kalalau.', 1200],
    ['dobranadzieja', 'ZA', 'Przylądek Dobrej Nadziei', 'Cape of Good Hope', -34.3568, 18.4740, 'Legendarny róg Afryki.', 'The legendary corner of Africa.', 900],
    ['galapagos', 'EC', 'Galapagos', 'Galápagos', -0.7430, -90.3040, 'Wyspy żółwi olbrzymich i Darwina.', 'Islands of giant tortoises and Darwin.', 1500],
    ['ansesource', 'SC', 'Anse Source d’Argent', 'Anse Source d’Argent', -4.3720, 55.8270, 'Granitowe głazy na białym piasku.', 'Granite boulders on white sand.', 900],
    ['borabora', 'PF', 'Bora-Bora', 'Bora Bora', -16.5050, -151.7500, 'Wulkan w pierścieniu laguny.', 'A volcano ringed by a lagoon.', 3500],
    ['ushuaia', 'AR', 'Koniec Świata', 'End of the World', -54.8080, -68.3060, 'Ushuaia, brama Antarktydy.', 'Ushuaia, the gateway to Antarctica.', 1500],
    ['kreta', 'GR', 'Laguna Balos', 'Balos Lagoon', 35.5810, 23.5890, 'Biało-turkusowa laguna Krety.', 'Crete’s white and turquoise lagoon.', 1200],
    ['railay', 'TH', 'Railay', 'Railay Beach', 8.0110, 98.8380, 'Plaża zamknięta wapiennymi ścianami.', 'A beach enclosed by limestone walls.', 900],
    ['fundy', 'CA', 'Hopewell Rocks', 'Hopewell Rocks', 45.8180, -64.5760, 'Najwyższe pływy świata.', 'The highest tides in the world.', 900],
  ],
  las: [
    ['sekwoje', 'US', 'General Sherman', 'General Sherman Tree', 36.5819, -118.7513, 'Największe drzewo świata.', 'The largest tree in the world.'],
    ['redwood', 'US', 'Las sekwoi wieczniezielonych', 'Redwood Forest', 41.3630, -124.0230, 'Najwyższe drzewa na Ziemi.', 'The tallest trees on Earth.', 2000],
    ['baobaby', 'MG', 'Aleja Baobabów', 'Avenue of the Baobabs', -20.2508, 44.4183, 'Drzewa rosnące do góry korzeniami.', 'Trees that seem to grow upside down.', 900],
    ['arashiyama', 'JP', 'Bambusowy Las Arashiyama', 'Arashiyama Bamboo Grove', 35.0170, 135.6720, 'Zielony tunel w Kioto.', 'A green tunnel in Kyoto.'],
    ['bialowieza', 'PL', 'Puszcza Białowieska', 'Białowieża Forest', 52.7040, 23.8440, 'Ostatni pierwotny las niżowy i żubry.', 'The last primeval lowland forest and its bison.', 2500],
    ['krzywylas', 'PL', 'Krzywy Las', 'Crooked Forest', 53.2140, 14.4750, 'Sosny wygięte jak haczyki.', 'Pines bent like hooks.', 900],
    ['manaus', 'BR', 'Spotkanie Wód', 'Meeting of Waters', -3.1330, -59.9000, 'Dwie rzeki Amazonii płyną obok siebie.', 'Two Amazon rivers flow side by side.', 2500],
    ['monteverde', 'CR', 'Las mglisty Monteverde', 'Monteverde Cloud Forest', 10.3020, -84.7960, 'Las w chmurach i kwezale.', 'A forest in the clouds, with quetzals.', 1500],
    ['yakushima', 'JP', 'Jōmon Sugi', 'Jōmon Sugi', 30.3610, 130.5320, 'Cedr liczący tysiące lat.', 'A cedar thousands of years old.', 1500],
    ['darkhedges', 'GB', 'Ciemny Szpaler', 'Dark Hedges', 55.1347, -6.3809, 'Tunel splecionych buków.', 'A tunnel of entwined beeches.'],
    ['daintree', 'AU', 'Daintree', 'Daintree Rainforest', -16.1700, 145.4400, 'Jeden z najstarszych lasów deszczowych.', 'One of the oldest rainforests.', 4000],
    ['bwindi', 'UG', 'Las Bwindi', 'Bwindi Forest', -0.9850, 29.6160, 'Dom goryli górskich.', 'Home of the mountain gorillas.', 2500],
  ],
  budowla: [
    ['piramidy', 'EG', 'Piramidy w Gizie', 'Pyramids of Giza', 29.9765, 31.1313, 'Ostatni z siedmiu cudów starożytności.', 'The last of the seven ancient wonders.', 900],
    ['machupicchu', 'PE', 'Machu Picchu', 'Machu Picchu', -13.1639, -72.5450, 'Miasto Inków w chmurach.', 'The Inca city in the clouds.', 900],
    ['petra', 'JO', 'Petra', 'Petra', 30.3221, 35.4516, 'Skarbiec wykuty w różowej skale.', 'A treasury carved in rose-red rock.', 900],
    ['tajmahal', 'IN', 'Tadż Mahal', 'Taj Mahal', 27.1735, 78.0421, 'Biały marmur z miłości.', 'White marble built for love.'],
    ['wielkimur', 'CN', 'Wielki Mur w Mutianyu', 'Great Wall at Mutianyu', 40.43827, 116.56141, 'Smok z kamienia na grzbietach gór.', 'A stone dragon on the mountain ridges.', 2300],
    ['angkor', 'KH', 'Angkor Wat', 'Angkor Wat', 13.4125, 103.8640, 'Największa świątynia świata. Ogląda się z grobli.', 'The largest temple in the world, seen from the causeway.', 900],
    ['chichenitza', 'MX', 'Chichén Itzá', 'Chichén Itzá', 20.6830, -88.5686, 'Piramida, po której pełznie cień węża.', 'A pyramid where a serpent’s shadow crawls.', 900],
    ['tikal', 'GT', 'Tikal', 'Tikal', 17.2220, -89.6237, 'Piramidy Majów ponad dżunglą.', 'Maya pyramids above the jungle.', 900],
    ['teotihuacan', 'MX', 'Teotihuacán', 'Teotihuacan', 19.6925, -98.8438, 'Piramida Słońca i Aleja Zmarłych.', 'The Pyramid of the Sun and its great avenue.', 1200],
    ['moai', 'CL', 'Moai z Ahu Tongariki', 'Moai of Ahu Tongariki', -27.1258, -109.2769, 'Piętnastu kamiennych strażników.', 'Fifteen guardians of stone.', 900],
    ['stonehenge', 'GB', 'Stonehenge', 'Stonehenge', 51.1789, -1.8262, 'Kamienny kalendarz sprzed tysięcy lat.', 'A stone calendar thousands of years old.', 900],
    ['koloseum', 'IT', 'Koloseum', 'Colosseum', 41.8902, 12.4922, 'Największa arena Rzymu.', 'Rome’s greatest arena.'],
    ['akropol', 'GR', 'Akropol', 'Acropolis', 37.9715, 23.7257, 'Partenon nad Atenami.', 'The Parthenon above Athens.'],
    ['eiffel', 'FR', 'Wieża Eiffla', 'Eiffel Tower', 48.8584, 2.2945, 'Żelazna dama Paryża.', 'The iron lady of Paris.'],
    ['sagrada', 'ES', 'Sagrada Família', 'Sagrada Família', 41.4036, 2.1744, 'Kamienny las Gaudíego.', 'Gaudí’s forest of stone.'],
    ['neuschwanstein', 'DE', 'Neuschwanstein', 'Neuschwanstein', 47.5576, 10.7498, 'Zamek z bajki.', 'The fairy-tale castle.'],
    ['montsaintmichel', 'FR', 'Mont-Saint-Michel', 'Mont-Saint-Michel', 48.6361, -1.5115, 'Wyspa, którą odcina przypływ.', 'An island cut off by the tide.', 900],
    ['malbork', 'PL', 'Zamek w Malborku', 'Malbork Castle', 54.0398, 19.0280, 'Największy ceglany zamek świata.', 'The largest brick castle in the world.'],
    ['hagiasophia', 'TR', 'Hagia Sophia', 'Hagia Sophia', 41.0086, 28.9802, 'Kopuła, która miała wisieć z nieba.', 'A dome said to hang from heaven.'],
    ['goldengate', 'US', 'Golden Gate', 'Golden Gate Bridge', 37.8078, -122.4750, 'Most we mgle San Francisco.', 'The bridge in San Francisco’s fog.', 900],
    ['wolnosci', 'US', 'Statua Wolności', 'Statue of Liberty', 40.7030, -74.0170, 'Widok z Battery Park.', 'Seen from Battery Park.', 900],
    ['chrystusrio', 'BR', 'Chrystus Odkupiciel', 'Christ the Redeemer', -22.9519, -43.2105, 'Ramiona otwarte nad Rio.', 'Open arms above Rio.', 900],
    ['nazca', 'PE', 'Linie z Nazca', 'Nazca Lines', -14.6940, -75.1130, 'Rysunki widoczne z nieba.', 'Drawings visible from the sky.', 1200],
    ['fushimi', 'JP', 'Fushimi Inari', 'Fushimi Inari', 34.9671, 135.7727, 'Tysiące czerwonych bram.', 'Thousands of red gates.'],
    ['borobudur', 'ID', 'Borobudur', 'Borobudur', -7.6079, 110.2038, 'Kamienna mandala pośród wulkanów.', 'A stone mandala among volcanoes.'],
    ['bagan', 'MM', 'Bagan', 'Bagan', 21.1720, 94.8590, 'Równina z tysiącami pagód.', 'A plain of thousands of pagodas.', 1500],
    ['opera', 'AU', 'Opera w Sydney', 'Sydney Opera House', -33.8572, 151.2151, 'Żagle nad zatoką.', 'Sails above the harbour.'],
    ['lalibela', 'ET', 'Lalibela', 'Lalibela', 12.0317, 39.0411, 'Świątynie wykute w skale w dół.', 'Churches carved down into the rock.', 900],
    ['abusimbel', 'EG', 'Abu Simbel', 'Abu Simbel', 22.3372, 31.6258, 'Olbrzymy, które przeniesiono w górę.', 'Giants that were moved uphill.', 900],
    ['persepolis', 'IR', 'Persepolis', 'Persepolis', 29.9355, 52.8910, 'Schody królów Persji.', 'The stairways of Persian kings.', 900],
  ],
};

export const CUDA: readonly Cud[] = (Object.entries(LISTA) as [RodzajCudu, Wpis[]][]).flatMap(([rodzaj, wpisy]) =>
  wpisy.map(([id, kraj, pl, en, lat, lon, opisPl, opisEn, zasiegM = ZASIEG_CUDU_M]) =>
    ({ id, rodzaj, kraj, nazwa: { pl, en }, opis: { pl: opisPl, en: opisEn }, lat, lon, zasiegM })));

export const flagaCudu = (id: string) => `cud:${id}`;
export const zdobyty = (flagi: Record<string, number> | undefined, id: string) => !!flagi?.[flagaCudu(id)];
export const ileCudow = (flagi: Record<string, number> | undefined) => CUDA.filter((c) => zdobyty(flagi, c.id)).length;
export const nazwaCudu = (c: Cud) => tr(c.nazwa);

/** Metry w linii prostej. */
export function odleglosc(aLat: number, aLon: number, bLat: number, bLon: number) {
  const R = Math.PI / 180;
  const h = Math.sin((bLat - aLat) * R / 2) ** 2 + Math.cos(aLat * R) * Math.cos(bLat * R) * Math.sin((bLon - aLon) * R / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Cuda, w których zasięgu stoi bohater. */
export const cudaPrzy = (lat: number, lon: number) => CUDA.filter((c) =>
  Math.abs(c.lat - lat) < 0.1 && odleglosc(lat, lon, c.lat, c.lon) <= c.zasiegM);
