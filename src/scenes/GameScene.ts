import { maFlore } from '../map/flora';
import { Porty } from '../porty/index';
import { porty, mapyPortow } from '../porty/registry';
import { KAMIEN, KAMIEN_TEKSTY } from '../content/kamienTeleportacji';
import { kamien, ladowisko, odczytajWspolrzedne, type LatLon } from '../teleport';
import {crystalMap,world as astralWorld} from '../astral/map';
import {bindRift,astral} from '../astral/client';
import { malujDom, skosDomu } from '../map/szyldDomu';
import { inneExp, extraExp, celAktora, oznacz, zaplacono, wyplata, stan as stanSpotkania } from '../balans/pamiec';
import { klucz as kluczSpotkania, punkt as punktSpotkania, losowanie } from '../balans/rozliczenie';
import { stylWalki } from '../inventory';
import { TECHNIKI, blokTarczy } from '../balans/style';
import { karaExp } from '../balans/zapis';
import { ustawPosilki, type Otoczenie } from '../balans/miejsca';
import { KoordynacjaFal } from '../balans/koordynacja';
import { OprawaFal } from '../balans/oprawa';
import { cenaEsencji } from '../content/esencje';
import { ochronaEliksiru } from '../inventory';
import { wKomnatach, type Wlaz } from '../balans/kanaly';
import { PODZIEMIE, rozstawWyjscie, TEKSTY_WEJSC, wejscie, WEJSCIA, type MiejsceWejscia, type Wejscie } from '../balans/wejscia';
import { WejsciaMapy, Wychodzenie } from '../walka/wychodzenie';
import { RODZAJ_PODZIEMIA } from '../loch/mapa';
import { zagraj as zagrajMotyw } from '../balans/oprawa/dzwiek';
import { Posilki, seedKanalu, type Miejsce, type Udzial, type RolaFali } from '../balans/posilki';
import { parametryCzlonka, silaTerenu } from '../balans/grupy';
import { jestBossem, zycieBossa } from '../content/bossowie';
import { profilObrony } from '../balans/odpornosc';
import { premiaGrupy, expCzlonka } from '../balans/nagrody';
import { losujAtak } from '../balans/odpornosc/atak';
import { Biwak } from './Biwak';
import { Nocleg } from './Nocleg';
import { StadaGorskie } from '../map/StadaGorskie';
import { Wodospady } from '../map/Wodospady';
import { Brod } from '../map/Brod';
import { wadeFactor } from '../map/CityMap';
import { enamelBoard, serviceBadge, shopBracket } from '../map/szyldy';
import { miejsceNauki, przedszkole } from '../map/nauka';
import { skroty } from '../skroty';
import { dodaj, odcinek, mierzScene } from '../odcinki';
import { obrazKatalogu, profilSkrzyni } from '../content/katalog';
import { ponawiajZasoby } from '../ladowanieZasobow';
import { dzienPrzejec } from '../przejete';
import { formatCzasKm, formatCzasPodrozy } from '../czasPodrozy';
import { MakietaWzgorz, makietaWzgorz } from '../makieta/wzgorza';
import { TEKSTY_POR, grzybyWLesie } from '../content/poryRoku';
import { oknoTrudnosci } from '../ui/trudnoscPozy';
import { PROFESJE, PROFESJA, profesja, type ProfesjaId } from '../content/profesje';
import { czytelnaNazwa } from '../transliteracja';
import { stanGry } from '../stanGry';
import { dyszenie, pipe, brzdek, upadekLupu, fanfaraLupu, skrzyniaOtwiera } from '../sfx';
import { przygotujTekstury as przygotujLup, grudkaKlucz, podzielZloto, wyrzuc, miejsceObok, animujLup, pokazFx, dodajBlysk, dodajPoswiate, LUP_FX } from '../lup/lupFx';
import { RZADKOSCI, rzadkoscPrzedmiotu } from '../content/rzadkosc';
import { opisNaPostaci } from '../content/naPostaci';
import { Zloza, type Zloze } from './Zloza';
import { GORNICTWO } from '../content/sklepy';
import { landingPanorama } from '../artillery/panorama';
import { gameShot } from '../ui/snapshot';
import { restoreHero } from '../artillery/state';
import { Artillery,artilleryTransit } from '../artillery/client';
import type { Stop as StacjaArtylerii } from '../artillery/network';
import type { HalaDane } from './HalaScene';
import { GAZETA as GAZETA_HALI } from '../content/gazeta';
import { missionNotes } from '../content/questy/progress';
import { planCityQuests } from '../content/questy/planner';
import { CITY_SCENARIOS, isWithdrawnCityQuest } from '../content/questy/scenarios';
import { lang } from '../i18n';
import { legacyText, dialogueMetadata } from '../content/questy/text';
import { weaponRows } from '../ui/weaponStats';
import { premiaWsparcia } from '../ui/efektyBroni';
import type { Alchemist, AlchemyState, AlchemyRecipe } from '../ui/alchemist';
import { shopPortrait } from '../ui/shopPortrait';
import { shopItem, shopName, goodsName, backpackOffers, type BuyingPolicy, type ShopEntry, type ShopPresentation } from '../ui/shopData';
import { sellQuoted, sellSeveral, moveInShop } from '../shopSales';
import { SKALA_POSTACI, W } from '../skala';
import Phaser from 'phaser';
import { InteractionSelection, type InteractionTarget } from '../interaction';
import { InteractionOutline } from '../interactionOutline';
import { itemPictureUrl, itemTexture, itemAssetUrl } from '../ui/itemIcon';
import { report } from '../errlog';
import { BIBLIOTEKA_ZAGADKI } from '../content/zagadki';
import { TEX, PLAYER_TEX, makePlayerTexture, GOODS_TEX, artScale, peakTexture } from '../art';
import { OSTROSC, zoomZPrzyblizeniem, nastepnePrzyblizenie, automatycznaKamera, KameraSpaceru } from '../screen';
import { hdOn, fitHd, useHdHero, isHd, ensureRed, ensureHd, heroTextureKey, walkHd } from '../sprites';
import { STALE_HD } from '../content/wyglad';
import { piecHulajnogi as piec } from '../quests';
import type { Paliwo } from '../pojazdy/piec';
import { wynajem, ceny, type Postoj } from '../pojazdy/wynajem';
import type { RodzajP01 } from '../chibi/pojazd';
import { Rowerzysci } from '../pojazdy/rowerzysci';
import { kadrKamery } from '../ulica/kadr';
import { Obrazy } from '../pojazdy/obrazy';
import { Stacje, odleglosc as dystansP, miejsceWiaty, naMapie, wWiacie, type Stacja } from '../pojazdy/stacje';
import { WidokWypozyczalni } from '../pojazdy/widok';
import { rozmowaWypozyczalni } from '../content/wypozyczalnie';
import { Naped } from '../pojazdy/naped';
import { nowyBohater, type Bohater } from '../chibi/bohater';
import { rewards } from '../party/rewardClient';
import type {CombatEnemy} from '../party/combatProtocol';
import { SurfaceCombat, zamknieteWDruzynie } from '../party/surface';
import type { Zejscie } from '../party/jama';
import { bindHealing } from '../party/healing';
import { bindPartyWorld } from '../party/world';
import { CelowanieReczne, roznicaKata, naciagLuku, zasiegNaciagu, szansaZLuku } from '../walka/celowanieReczne';
import { StworyChibi, stworyChibi, strojKsiegi } from '../chibi/StworyChibi';
import { LudzieChibi, ludzieChibi } from '../chibi/LudzieChibi';
import { RZUTY } from '../chibi/choreografia';
import { WOZ, obrysWozu, naZiemi, pyskKonia, postoje, maskaWozu } from '../chibi/zaprzeg';
import { pracowniaChibi, CHIBI } from '../chibi/LudzikChibi';
import { LOOK_TOP, LOOK_H } from '../look';
import { touchInput, keyboardDir, consumeAttack, attackAim, resetTouch, resetKeys } from '../controls';
import { loadingGame, loadingMapError } from '../ui/loadingMap';
import { pokazPorazke, type RescueView } from '../ui/porazka';
import { letGo } from '../guard';
import { Player, PLAYER } from '../objects/Player';
import { Slime, type Trafienie, type TrafienieFx, type IdSpecjalu, ENEMY_KINDS, PREDKOSC_WROGOW } from '../objects/Slime';
import { Odkrycia, nazwaOdkrycia, zadanie as zadanieOdkrycia } from './Odkrycia';
import { CityMap, PX_PER_M, type Odkrycie } from '../map/CityMap';
import { GoryFiltr } from '../map/GoryFiltr';
import { GORY } from '../content/gory';
import { MapRenderer, wallHeight, WALL_SKEW, WALLS_UP, type Uprawa09 } from '../map/MapRenderer';
import type { Korona } from '../map/Korony';
import { Pociagi } from '../map/Pociagi';
import { torStacji } from '../map/perony';
import { WYGLAD_09 } from '../map/Podloze09';
import { straganObraz } from '../map/targ09';
import { GEN_DOTS } from '../map/ziemia09';
import { STAN as stanDrzew } from '../map/drzewa09';
import { DRZEWA_09, ZBIERANIE_AKCJA } from '../content/korony';
import { wlasciciel, naTeMape, tenSamSwiat, mapaZKlucza, bezMapy } from '../map/sektory';
import { Explored, FogView, visionPolygon, BASE_VIEW_RANGE, pointInPolygon, markBuilding, FOG_CELL } from '../map/Fog';
import { LUP_HERSZTA, BERSERKER } from '../content/gangi';
import { MISJE, WROGOWIE, ZADAN_NARAZ, KOLOR_GLOWNEGO, KOLORY_ZADAN, jakDaleko, type RodzajWroga, type Misja } from '../content/fabula';
import { closeCharacter, isCharacterOpen, type QuestLine } from '../ui/character';
import { ESENCJE, type Esencja } from '../content/esencje';
import { WALKA, WALKA_SPECJALNE, zasiegDystansu } from '../content/walka';
import { askText } from '../ui/prompt';
import { showChest } from '../ui/chest';
import { Npcs, riddleFor, requestFor, dayNumber, today, type Npc } from './Npcs';
import { NIE_POWTARZAJ_DNI } from '../content/prosby';
import { FixedNpcs } from './FixedNpcs';
import { Elzet } from './Elzet';
import { Story } from './Story';
import { Landmarks } from './Landmarks';
import { note } from '../log';
import { SpotkaniaNocne } from './SpotkaniaNocne';
import { Noc } from '../map/Noc';
import { wysokoscSlonca } from '../content/slonce';
import { Karawany } from './Karawany';
import { Odstepy, promienM } from './Odstepy';
import { RuchUliczny, ODSTEP } from './RuchUliczny';
import { Townsfolk, type Folk } from './Townsfolk';
import { PROSBY, MIESZKANCY } from '../content/mieszkancy';
import { PODLOZE } from '../content/podloze';
import { poziomPostaci, zyciePostaci, szybkoscPostaci, ADMIN_SZYBKOSC, postepPostaci, KARA_OD_POZIOMU, MELODIA, HISTORIA } from '../content/historia';
import { HOTEL_CENA, HOTEL_PREMIA, NAMIOT } from '../content/hotele';
import { WIDOK, TRUDNOSCI, trudnoscZWieku, WYBOR_TRUDNOSCI } from '../content/trudnosc';
import { DIAMENT, DIAMENT_WSPIERAJACY, GRUPY, type Grupa } from '../content/sklepy';
import { STRZALY, AMUNICJA, cenaAmunicji, type Amunicja } from '../content/zuzycie';
import { WOZNICA } from '../content/pociagi';
import { Zabytki } from '../map/Zabytki';
import { WOZY, SLUPY_SZYLDOW, SNOP_SZYLDU, POSWIATA_SZYLDU } from '../content/swiat';
import { BANK, LOKATY } from '../content/banki';
import { GRANICA, MIEJSCE_HUD, MIEJSCOWOSC, MAPA_PODROZNIKA } from '../content/mapa';
import { IKONA_HUBA, hubyBlisko, doZapisu, type Hub } from '../huby';
import type { TablicaHost, PunktTablicy, KartkaNaTablicy } from '../ui/tablicaMiasta';
import { kartkaTablicy, kluczTablicy, type RodzajZlecenia } from '../tablice/kartki';
import { boardSpace, miastoPrzy, planMiasta, wolneMiejsce, blisko as tablicaBlisko, type MiastoTablic } from '../tablice/swiatowe';
import { TABLICE_SWIAT } from '../content/tablice';
import type { PlanMiasta } from '../map/CityMap';

/** Town boards worked out this page load, per map and town (src/tablice/swiatowe.ts); which spots are done. */
const PLANY_TABLIC = new Map<string, { gotowy: Awaited<ReturnType<typeof planMiasta>> | null; postawione: Set<number> }>();
(window as unknown as { __planyTablic: typeof PLANY_TABLIC }).__planyTablic = PLANY_TABLIC; // browser tests
/** Cannons (map id | station id) that already got their board this page load. */
const ARMATY_Z_TABLICA = new Set<string>();
import { worldOrigin, nearestLocality, worldCovered } from '../map/world';
import { prosto as prostoDoWarty } from '../nabor/miejsca';
import { worldInfo, cachedMap, coachOffers, coachSide, rideKmh, STRONY, enterWorld, getMap, getSurfaceMap, surfacePosition, LOAD_RADIUS, mapName, prepareMap, type Offer, type Trip, type Stop } from '../travel';
import { surfaceBindingMatches } from '../map/worldRules';
import { GRAZYNKA, MARTIN, type ZagadkaPL } from '../content/postacie';
import { SZKOLA_QUIZ } from '../content/quizy';
import { schoolQuiz, quizAnswered } from '../quizzes';
import { krajMapy, krajWPunkcie } from '../kraj';
import { tr, tx } from '../i18n';
import { rng } from '../rng';
import { OWOCE, LECZENIE_OWOCAMI, ALCHEMIK, MIKSTURA_Z_POTWORA, WARZYWA, LAS, SIEKIERA, type Owoc } from '../content/sklepy';
import { producerRecipe, foodIcon } from '../content/wytworcy';
import { PRODUCER_LOCATIONS } from '../content/wytworcy-miejsca';
import { WORKSHOP_LOCATIONS } from '../content/warsztaty-miejsca';
import { mieczZeSkrzyni, PRZEDMIOTY, NAUKA_MAGII, UMIEJETNOSCI, SWIATLO, MAKS_POZIOM, PIORUNY, type Przedmiot, type Umiejetnosc } from '../content/przedmioty';
import {
  gear, bagFull, bagUsed, storeSlot, item, addItem, addFruit, addPotion, takePotion, potionCount, fruitCount, practice, cooldown, skillLevel, skillProgress,
  weaponRequirement, stroj, kosztStroju, rycerskiStroj, rodzajCiosu, meleeDamage, shotDamage, zywiolBroni, niesieZywiol, specjalnyBroni, lancuchBroni, hitChance, strongFactor, szansaKrytyku, miazdzaca, rangedWeapon, efektBroni, eatFruit as eatInventoryFruit, blockChance, owns, takeFruit, takeGroup, totalFruit, groupCount, luckyCoins, imbueOf, addEssence,
  condition, isBroken, sprzetDoWalki, useWeapon, repairCost, repair, repairable, ammoOf, takeAmmo, ammoRoom, addAmmo, ownedAmmo, axe, ownsAxe, pickaxe,
  type Slot, goodsByKind, takeItem, gearLifeBonus, gearSpeedBonus, gearAimBonus, foodCount, nextFood,
} from '../inventory';
import { updateGameCursor, mountGameCursor } from '../ui/gameCursor';
import { hold, mouse, cancelPress, consumeRelease, consumeHeal, consumeInteraction, consumeStrong, consumeUnik, worldInteraction, type WorldInteraction } from '../controls';
import { Forest, Orchards, StreetEnemies, Training, SPORTY_TEX, type SportNpc, type Station, type ForestSpot, type FruitTree } from './Ambient';
import { Lowiska } from './Lowiska';
import { siedliska } from '../siedliska/wlacznik';
import { WidokSiedlisk } from '../siedliska/Widok';
import { Drogowskazy, type Drogowskaz } from '../drogowskazy/Drogowskazy';
import { WielkieWodospady } from './WielkieWodospady';
import { CudaWTerenie } from './CudaWTerenie';
import { WIELKIE_WODOSPADY, stopaWodospadu } from '../content/wielkieWodospady';
import { WIDOKI_TERENU } from '../content/widoki';
import { strojPostaci } from '../chibi/LudzikChibi';
import { CUDA_EXP, cudaPrzy, flagaCudu, nazwaCudu, odleglosc as odlegloscCudu, zdobyty } from '../content/cudaSwiata';
import { KamienieMilowe, type KamienMilowy } from '../kamienie/KamienieMilowe';
import { przejscieSiedlisk } from '../siedliska/rejestr';
import type { Siedlisko } from '../siedliska/typy';
import { PrologRekruta } from './PrologRekruta';
import { PROLOG_ID, PROLOG_LEAD_ID, PROLOG_WLACZONY } from '../prolog/state';
import { LochyWejscia, LochWnetrze, lochSesja, type WejscieLochu, type Zyla } from './Lochy';
import { JASKINIE, ZYLY, ZYLY_TEKSTY, kopalniaStala, regionZloz } from '../content/kopalnie';
import { punktPamieci } from '../content/miejscaPamieci';
import { idLochu, idPoziomu, idGlebi, nazwyLochow, czytajIdLochu } from '../loch/mapa';
import { podSzybem, poziomSzybu, poziomyGlebi, wyrwaDomu } from '../loch/glebia';
import { wygladDomu, zapamietajObrys } from '../loch/dom';
import { podloga, hashLochu } from '../loch/plan';
import { animacjaUcieczki } from '../ui/ucieczkaZLochu';
import { KSIEGA, SZTUCZKI_TEKSTY, kartaRodzaju, OBSADA, OKAZ } from '../content/bestiariusz';
import { PRZEPISY_TALIZMANOW, type PrzepisTalizmanu } from '../content/talizmany';
import { GLEBIA_TEKSTY, DOM_FRAKCJE, LOCH, LOCHY, LOCH_TEKSTY, OTWORY_TEKSTY, POZIOMY_LOCHU, SKRZYNIA_LUP, SKRZYNIA_UKRYTA, balansPietra, expZaWrogaWLochu, nagrodaFali, MAKS_CIOS_POD_ZIEMIA } from '../content/lochy';
import { lowiska, LOWISKA, profilStwora } from '../content/lowiska';
import { StworAI, type StworHost } from '../objects/StworAI';
import { poPancerzu, losujPancerz } from '../content/pancerz';
import { defense } from '../inventory';
import { stwory, losujLup, losujSprzet, losujJakosc, dodatekZaGlebokosc, ZWIERZETA } from '../content/stwory';
import { SPORT } from '../content/sport';
import type { Place as CityPlace, Building } from '../map/CityMap';
import {
  session, saveNow, stanOsiagniec, earn, spend, missionForPlace, mapMissionForLibrary, newsboyMission, newsboyDelivers, newsboyDelivery, missionState, setMissionState, missionExp, resolveMissions, resolvePlace, missionAvailable, missionTitle,
  zadanieOf, stageIndex, stageCount, stageTarget, levelLock, giveStory, takeStory,
  type ResolvedMission, type Place,
} from '../quests';
import { api, rpc, offline, type Snapshot } from '../api';
import { showGazeta, type Wydanie, type WiescSerwera } from '../ui/gazeta';
import { GAZETA, LAMIGLOWKA, ROZMOWA, STRONY as GZ } from '../content/gazeta';
import { zdobyteOdznaki } from '../content/osiagniecia';
import { TEST, WERSJA, WERSJA_TEST } from '../version';
import { widok3dAktywny } from '../widok3d/dostep';
import { showMenu } from '../ui/menu';
import { demo, powitanie, blackout } from '../demo';
import { KameraTerenu } from '../map/KameraTerenu';
import { grafikaTablicy, grunt, osTablicy, rzutTablicy } from '../map/oznaczenia';
import { rotate as obrotOsi } from '../map/obrot';
import { bronMakiety, makieta, terenMakiety, MAKIETA_TEXEL, rysowanaMakieta, snapMakieta, szyldSklepuMakiety } from '../ui/makieta';
import { teleskop } from '../ui/hud';
import { pokazGdzieKliknac } from '../ui/samouczek';
import { PROM } from '../content/porty';
import { cenaRejsu, krajPortu, mojeProsby, nazwaKraju, odleglosc, poprosOLinie, portKey, portMapId, portPrzy, portyBlisko, rejsyZ, trasaDo, wczytajPorty, type Port, type Rejs } from '../porty';
import { wznowLink } from '../pamiecPostaci';
import { SamouczekStartu } from './SamouczekStartu';
import { naIPhonie, proponowac, zaproponowano, zainstaluj } from '../instalacja';
import { keepResume } from '../update';
import { sesjaWygasla } from '../sesja';
import { DemoRun } from './Demo';
import { SmokAI, aktualizujEfekty, wyczyscEfekty, smokSmierc, type StanGracza } from '../objects/SmokAI';
import { ODLAMKI, ODLAMKI_SMOK, ODLAMKI_TEKSTY, nazwaZloz, zlozaWlaczone } from '../content/odlamki';
import { ZlozaPierwotne } from './ZlozaPierwotne';
import { playMelody } from '../ui/melody';
import { GATUNKI_SMOKOW, ATAKI_SMOKA, TRUDNOSC_SMOKOW, SMOKI_NA_MAPIE, SMOKI_WLACZONE, type GatunekId } from '../content/smoki';
import { trzesienieWlaczone, ustawDomyslneBezPajakow, bezPajakow } from '../ustawieniaGracza';
import { CombatAudio } from '../audio/CombatAudio';
import { COMBAT_SOUNDS, meleeSound, shotSound } from '../audio/combatCatalog';
import { SmokiNaMapie } from './SmokiNaMapie';
import { Etapy, lochKlucz } from './Etapy';
import { Sprawa, SPRAWA } from '../kampania/gra/sprawa';
import { NaborStrazy, NABOR_KRYPTA } from './NaborStrazy';
import { naborWlaczony } from '../nabor/stan';
import { NABOR } from '../content/nabor';
import { rideMs, rideText, serverNow, showJourney, syncClock } from '../journey';
import { SEN, JAWA, DEMO_TEKSTY } from '../content/demo';
import { weather, loadWeather, tickWeather, weatherLabel, isWet } from '../weather';
import { WPLYW_NA_POTWORY, WODNIK, POGODA } from '../content/pogoda';
import { WeatherFx } from './WeatherFx';
import { ARENA, ARENA_TEKSTY } from '../content/arena';
import type { ArenaDane } from './ArenaScene';
import type { DuchAreny } from '../api';
import { sciezkaGry } from '../sciezka';
import { live, skrotKamery } from '../walka/live';
import { wymusPoziom, zwolnijPoziom } from '../ui/poziomo';
import { STROJE } from '../content/pancerz';
import { ZADYSZKA, CIOS_W_BIEGU, ZASOBY, zasoby, wydajStamine, wydajMane, silaStrzalu, udzialStaminy, wyczerpany, regenerujZasoby, maxStaminy, maxMany } from '../content/zasoby';
import { kolorGracza, rysujPasekHp } from '../ui/paskiHp';
import { ustawZasobyHud, ustawInterakcjeHud } from '../ui/hudLive';
import { comicHud } from '../ui/comicHud';
import { comicBurst } from '../ui/comicBurst';
import { SladyStrzal } from '../walka/sladyStrzal';
import { OprawaWalki, kolorySmugi, slabeUrzadzenie } from '../walka/oprawa';
import { ProwadzenieSciezka } from '../prowadzenieSciezka';
import { DynamikaRuchu } from '../ruch';

/** Footstep sound and dust colour by the ground under the boots (src/ruch.ts, audio/syntezaWalki.ts). */
const DZWIEK_KROKU = { asfalt: 'krok-twardy', sciezka: 'krok-miekki', trawa: 'krok-trawa', las: 'krok-trawa', piasek: 'krok-piasek', bloto: 'krok-bloto', brod: 'krok-bloto', pole: 'krok-ziemia' } as const;
const KOLOR_KURZU = { asfalt: 0xb9b2a4, sciezka: 0xc8b49a, trawa: 0xa9b184, las: 0x9c8a66, piasek: 0xe0cc98, bloto: 0x6e5a3c, brod: 0x8fa8b0, pole: 0x7a6044 } as const;
import type { CombatSound } from '../audio/combatCatalog';
import { SladyStop, PELNY_SNIEG } from '../sladyStop';
import { TrawaPrzod } from '../trawaPrzod';
import { Dekoracje } from '../dekoracje/Dekoracje';
import { OdglosySwiata, type Okolica } from '../audio/otoczenie';
import { KamieniePolne, KAMIENIE_POLNE } from './KamieniePolne';
import { Scenki } from './Scenki';
import { OPISY_SCENEK } from '../content/scenki';
import { TropOkazowy } from './TropOkazowy';
import { Legendy } from './Legendy';
import { Forty } from './Forty';
import type { Fort } from '../forty/plan';
import { zdjecieFortu } from '../forty/zdjecie';
import { zapamietajMur, murFortu, type DaneMuru } from '../forty/mur';
import { ZALOGI, FORT_TEKSTY } from '../content/forty';
import { KLATWA_TEKSTY } from '../content/legendy';
import { ikonaKlatwy } from '../ui/klatwaIkona';
import { Ptaki } from './Ptaki';
import { specjalnyZEkwipunku, umiejetnoscOId, type Umiej } from '../content/umiejetnosci';
import * as efekty from '../walka/efektySpecjalne';
import { MagiaZywiolow } from '../walka/magiaZywiolow';
import { Odlegle } from '../odlegle';
import { auraCelu } from '../auraCelu';
import { ZYWIOLY, opisOdpornosci, type Zywiol } from '../content/zywioly';

const RESPAWN_MS = 20000;
/** World maps: ground further than this from the hero is let go (forts are planned up to 2.5 km + their 2 km surroundings). */
const ZWOLNIJ_ZA_M = 7000;
const DOOR_RADIUS = 14;
/** How close one has to come to a riddle-giver to talk. */
const NPC_RADIUS = 12;

/** Distance from (px, py) to the segment (ax, ay)–(bx, by). */
function distToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}
/** No enemies this close to home (metres). */
const HOME_SAFE_M = 40;
/** After a dialog closes, swings don't start a talk for this long (ms). */
/** How close (m) the hero reads a road sign. */
/** How near a mountain top counts as standing on it (world maps). */
const PEAK_REACH_M = 30;
/** Existing grace on other map transitions (ms). */
const OCHRONA_MS = 10_000;
const TALK_PAUSE_MS = 700;
const GOAL_RADIUS = 40;
/** New controls: how near the hero a double tap must land to start something there (map px). */
const INTERAKCJA_PX = 70;
/** Report #16: was 3 s (and doubled after a scene restart): 12 s plus a beat on entering a fight and on pagehide. */
const HEARTBEAT_MS = 12000;
/** The scene instance whose heartbeat is current: an older timer that survived a restart stays silent. */
let beatOwner = 0;
/** Quiet save outside a fight (report #17). */
const ZAPIS_CO_MS = 3 * 60_000;
/** The gear the party's server already knows (GameScene.zapiszSprzetDruzyny); outlives scene restarts. */
let sprzetZapisany = '';
/** How often the heartbeat carries the newspaper's daily numbers (kurier_dni). */
const KURIER_CO_MS = 60_000;
const HIDE_IN = new Set(['forest', 'scrub', 'wetland']);
/** Hold the attack this long (ms) to aim a ranged attack. */
const AIM_DELAY = 250;
/** Arrows fly fast and straight (owner, 28 Nov 2026: „zbyt wolna”); never slowed to fit a short range. */
const ARROW_SPEED = 380;
const ARROW_RANGE = 170;
const MAGIC_SPEED = 180;
const MAGIC_RANGE = 140;
/** How far from the given spot a wanted villain may hide (px). */
const SEARCH_RADIUS = 90;
const PLACE_LOOK = {
  shop: { roof: '#3f7fd8', wall: '#dbe6f5', sign: TEX.signShop },
  school: { roof: '#b84a3a', wall: '#f0d9c8', sign: TEX.signSchool },
  church: { roof: '#7a5ab8', wall: '#e6ddf3', sign: TEX.signChurch },
  office: { roof: '#8d8f99', wall: '#eeeef2', sign: TEX.signOffice },
  hospital: { roof: '#f2f2f2', wall: '#ffe6e6', sign: TEX.signHospital },
  police: { roof: '#2b3f8a', wall: '#d7def2', sign: TEX.signPolice },
  library: { roof: '#2f8a6a', wall: '#d9efe6', sign: TEX.signLibrary },
  merchant: { roof: '', wall: '', sign: TEX.cart },
  station: { roof: '', wall: '', sign: TEX.coach },
  hotel: { roof: '#8a3a6a', wall: '#f3dce9', sign: TEX.signHotel },
  bank: { roof: '#b8902a', wall: '#f5ecd0', sign: TEX.signBank },
  university: { roof: '#4a5ab8', wall: '#e2e6f5', sign: TEX.signSchool },
  alchemist: { roof: '#3f8f7a', wall: '#dff2ec', sign: TEX.signAlchemist },
  gear: { roof: '#c8702a', wall: '#f5e4d6', sign: TEX.signGear },
  camp: { roof: '', wall: '', sign: TEX.tent },
  maker: { roof: '#a86d37', wall: '#f0ddbc', sign: TEX.signShop },
  workshop: { roof: '#71624f', wall: '#e0d2bc', sign: TEX.signGear },
  port: { roof: '', wall: '', sign: 'sign-port' },
} as const;
/** „na północny zachód” – the way from `a` to `b` in words. */
/** Zimowe grzyby zebrane w jaskiniach (na czas otwartej gry; scena jaskini tworzy się na nowo przy każdym zejściu). */
const ZEBRANE_W_JASKINI = new Set<string>();

function kierunekSlownie(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const dy = b.lat - a.lat;
  const dx = (b.lon - a.lon) * Math.cos((a.lat * Math.PI) / 180);
  const k = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
  return ['na wschód', 'na północny wschód', 'na północ', 'na północny zachód', 'na zachód', 'na południowy zachód', 'na południe', 'na południowy wschód'][(k + 8) % 8];
}
const zegarTelefonu = naIPhonie();
// Feet collision box (half sizes) relative to the sprite centre.
const FEET = { dy: 5, hw: 2, hh: 1.5 };
/** Turns (rad) tried when the hero's step is blocked, smallest first, both ways. */
const OBROTY_KROKU = [0.2, -0.2, 0.4, -0.4, 0.6, -0.6, 0.8, -0.8, 1.0, -1.0, 1.2, -1.2, 1.4, -1.4];
/** The sign light (cone + flicker) under signs on posts – every server since 1.032 (owner, 20 Oct 2026). */
const SNOP = true;
/** The player asked the device for less motion: the sign boards hang still and the lights don't blink fast. */
const MNIEJ_RUCHU = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface HudState {
  hp: number;
  maxHp: number;
  /** Bonus half-hearts from a potion (blue). */
  extra: number;
  /** Poisoned by a dragon's smoke: the life tube turns greenish. */
  zatruty?: boolean;
  /** What the heal button would use (null: nothing to heal with, or healthy). */
  heal: { icon: string; n: number } | null;
  coins: number;
  exp: number;
  /** Purple half-hearts in a duel with a townsman (null = no duel). */
  duel: number | null;
  duelMax: number;
  /** Character level (from EXP) and the story title line, if any. */
  level: number;
  title: string | null;
  /** Sword name and skill level, for the HUD. */
  sword: string;
  /** The weapon line needs attention (broken, or few arrows): drawn red. */
  swordWarn: boolean;
  fruits: string;
  /** Apples, plums, grapes in the backpack (the HUD shows them with the fruit pictures). */
  /** Fruit, vegetables and mushrooms in the backpack (the HUD shows them with pictures). */
  fruitN: [number, number, number];
  dead: boolean;
  ochronaM: number;
  street: string | null;
  /** The weather now, e.g. "🌧 8°C" (empty until known). */
  pogoda?: string;
  /** Active quests (at most 3): goal line, where its arrow points, its colour. */
  quests: Pick<QuestInfo, 'text' | 'pos' | 'color' | 'main' | 'arrowLift'>[];
  /** Healing potions and edible goods in the backpack (the HUD's heal button). */
  potions: number;
  fruit: number;
  fruitPerHeal: number;
  /** Share of the way to the next level (the HUD's amber tube). */
  expShare: number;
  /** The plaque top right: the town and where in it (see placeInfo). */
  town: string;
  detail: string;
  /** Goods in the backpack by kind (the HUD shows "+1 marchewka" when one grows). */
  goods: Partial<Record<Owoc, number>>;
}

export interface QuestInfo {
  id: string;
  main: boolean;
  title: string;
  text: string;
  pos: { x: number; y: number } | null;
  color: string;
  /** Visual clearance above the target in screen pixels. Only applied after projection. */
  arrowLift?: number;
  /** Where the quest was taken (for the quest log). */
  start?: string;
}

/** Arrow colours of the active side quests, kept across scene restarts. */
const questColors = new Map<string, string>();

/** The traveller's map's guide (map screen „🧭 Prowadź”): a hub the arrow points to, kept across scene restarts. */
let droga: Hub | null = null;

/** The one the hero talks to: a character's walking sheet (its head is shown) or a picture (a place's sign). */
/**
 * Who speaks in a dialog: `tex` = their walking sheet, `obraz` = a ready texture (a place's sign), `portret` =
 * the id of an artist portrait public/portrety/<id>.webp (owner, 7 Dec 2026: a placeholder silhouette shows in
 * the medallion until the file arrives and its id is listed in content/portrety.ts).
 */
export interface Rozmowca { tex?: string; obraz?: string; imie?: string; portret?: string }

export interface DialogRequest {
  /** A single turn. Other dialogs, including shops and puzzles, keep their current layout. */
  dwieKolumny?: boolean;
  wypowiedz?: { prawa: boolean; portret?: import('../ui/postacEdytor').Wyglad | 'gracz'; kolejna: boolean };
  /** An important window (defeat, reward): keys answer it only after a longer pause (report #5). */
  wazne?: boolean;
  accessible?: boolean;
  language?: import('../i18n').Lang;
  localHumor?: boolean;
  textId?: string;
  buttonMetadata?: { language: string; localHumor: boolean; textId?: string }[];
  title: string;
  text: string;
  buttons: string[];
  /** Optional picture (texture key) per button, e.g. the item on sale. */
  icons?: (string | null)[];
  /** Tabs under the title (e.g. a shop: buy / sell); tapping tab t calls onChoose(-1 - t). */
  tabs?: { labels: string[]; active: number; colors?: number[] };
  /** Pack 26 shop presentation, test only; transactions keep their existing callbacks. */
  shop?: ShopPresentation;
  alchemist?: Alchemist;
  /** Who speaks (portrait on the left; the hero's on the right). null = nobody (system windows); absent = the last speaker nearby. */
  kto?: Rozmowca | null;
  /** Every button is an answer (riddles without „Później”): all in one colour, so the last one isn't greyed like a way out. */
  odpowiedzi?: boolean;
  /** The button Escape (and Space/Enter in a long list) picks – the safe way out – instead of the last one. */
  zamknij?: number;
  /** A button painted dark red as a warning (e.g. „Wyjdź z gry” at the bottom of the menu). */
  grozny?: number;
  /** Show the text at once (menus), not letter by letter. */
  natychmiast?: boolean;
  onChoose: (index: number, quantity?: number) => void;
}

interface Shot {
  /** Freeze each hand's element at launch, even when equipment changes in flight. */
  zrodla?: ReturnType<typeof losujAtak>;
  naciag?: number;
  szybkiLuk: boolean;
  sprite: Phaser.GameObjects.Image;
  /** Ammunition this shot carries (it sticks in the first creature it hits and may come back as loot). */
  strzala?: Amunicja;
  /** Ground trajectory is separate from the drawn arc (the arc cannot hit beyond range). */
  x: number;
  y: number;
  originX: number;
  originY: number;
  range: number;
  arc: number;
  vx: number;
  vy: number;
  left: number;
  damage: number;
  skill: 'luk' | 'magia';
  /** The weapon it came from (its essence works on the hit). */
  weapon: string;
  /** Held long enough (WALKA.mocnyPoMs): its own hit chance. */
  strong: boolean;
  /** An aimed shot that will miss flies past this enemy instead of through it (rolled at launch); `d` = the last distance. */
  pudlo?: { foe: Enemy; d: number };
  /** The enemy this shot's launch roll already hits: no second roll on contact. */
  celny?: Enemy;
  /** Enemies it already flew past (missed). */
  missed: Set<Enemy>;
  /** New controls test: a tired archer aims worse (hit-chance points off). */
  celnoscMinus?: number;
  /** Strzał przebijający: how many more enemies it may fly through after a hit. */
  przebija?: number;
  /** The shot's element (content/zywioly.ts); none = from the weapon (its essence/power), else physical/arcane. */
  zywiol?: Zywiol;
  /** Kula ognia: bursts where it lands, burning everyone within this radius (px). */
  wybuch?: number;
  /** Strzał przebijający: leaves a golden streak along its flight. */
  smuga?: boolean;
  /** Mocny czar: the violet arcane orb, bursting on a hit. */
  arkan?: boolean;
  /** Bełt ogłuszający: stuns the struck enemy for this long (ms). */
  ogluszaMs?: number;
  /** For the party's server: which special this shot is, or how much weaker an ordinary one is. */
  specjal?: TrafienieFx['specjal'];
  udzial?: number;
}

type Challenge =
  | { kind: 'kukly'; npc: SportNpc; a: Station; b: Station; step: 'a' | 'b' | 'back'; hits: number; start: number; until: number }
  | { kind: 'wyscig'; npc: SportNpc; name: string; from: { x: number; y: number }; to: { x: number; y: number }; rival: Phaser.GameObjects.Sprite; start: number; rivalMs: number; path: number[]; cum: number[] };

const LIDERZY = new Set([...KSIEGA.flatMap(k => k.elity), 'koziol', 'smok', 'upior', 'herszt', 'wielki_herszt']);
type ZrodloLupu = { x: number; y: number; scenka?: string };
type Enemy = Slime & {
  udzial?: Udzial;
  grupaUliczna?: boolean;
  lider?: boolean;
  /** A dragon's kind (content/smoki.ts); the story's dragon is 'cien'. */
  gatunek?: GatunekId;
  restored?: boolean;
  missionId?: string; temp?: boolean; folkQuest?: boolean; carrier?: boolean; ambient?: boolean; peaceful?: boolean; fleeUntil?: number; duel?: { folk: Folk; dmg: number };
  /** Weather's effect on its strength (content/pogoda.ts WPLYW_NA_POTWORY): life and damage × this. */
  power?: number;
  /** A wodnik's conjured blobs, and a blob's wodnik. */
  minions?: Set<Enemy>; owner?: Enemy; nextSummon?: number;
  /** Łowiska test pilot (scenes/Lowiska.ts): a wolf-pack member; its territory (centre + radius, world px). */
  lowisko?: boolean; lowiskoHome?: { x: number; y: number; r: number; krazy?: number; patrol?: {x:number;y:number} };
  /** Elzet 10 (scenes/Elzet.ts): fights by its own brain, never by touching the hero. */
  elzet?: boolean;
  /** Atlas, etap 1 (scenes/Scenki.ts): id scenki przy drodze, do której należy stwór. */
  scenka?: string;
  /** A training partner or dummy of „Nabór do straży” (never touch damage, never cleared from the home area). */
  cwiczebny?: boolean;
  /** The Nabór training dummy: aim and auto-targeting take it only when no real opponent is available (owner, 8 Dec 2026). */
  kukla?: boolean;
};

/** Permanent mission rewards, as named in the reward line. */
const FLAGI_NAZWY: Record<NonNullable<Misja['flaga']>, string> = {
  get znizka_woznica() { return tx('zniżka u woźniców', 'coach fare discount'); },
  schemat_pistoletu: 'schemat pistoletu (pistolet parowy za pół ceny)',
  receptura_alchemika: 'receptura alchemika (mikstura z 30 owoców)',
};

/** Places where the story's question about the dragon's shadow can be asked. */
const huntStrength = silaTerenu;
const STORY_PLACES = new Set(['school', 'church', 'university']);

/** How often (ms) the hero's sight and the fog picture are worked out while he moves (~16 a second). */
// 150 ms (was 60): each redraw blurs the mask and uploads the picture to the graphics card – about half of the game's
// own work per frame while walking (bug report 80 follow-up); the cut-out trails the hero by ≤ 6 px, inside its 14 px
// soft edge, and the fog itself is pinned to the map.
const FOG_ODSTEP_MS = 150;

export class GameScene extends Phaser.Scene {
  private cityQuestEpoch = 0;
  private cityQuestPlanning = false;
  city!: CityMap;
  player!: Player;
  private mapView!: MapRenderer;
  private targets3d: InteractionTarget[]=[];
  view3d?: import('../widok3d/world').View3D;

  // Surface only. The existing game owns simulation, saves, HUD and all scene transitions.
  private open3d() {
    if (!widok3dAktywny ||
        this.city.loch || !live() || demo.on) return;
    let stopped=false;
    const canvas=this.game.canvas,cam=this.cameras.main;
    const oldPosition=canvas.style.position;
    let orbit:ReturnType<typeof import('../widok3d/controls').orbit>|undefined;
    const stop=()=>{
      if(stopped)return;
      stopped=true;
      this.events.off('postupdate',draw);
      if(worldInteraction.orbit===orbit)worldInteraction.orbit=null;
      orbit?.dispose();
      canvas.style.position=oldPosition;
      cam.setVisible(true);
      this.view3d?.dispose();
      this.view3d=undefined;
      this.targets3d=[];
    };
    const failure=(error:unknown)=>{
      if(stopped)return;
      console.error('EXP-LORE 3D',error);
      stop();
      this.toast(tx('Przywrócono widok klasyczny','Classic view restored'),2400);
    };
    const draw=(_now:number,delta:number)=>{
      const view=this.view3d;
      if(!view||loadingGame()||!this.scene.isVisible())return;
      try{
        view.tick({
          dark:Math.max(1-(this.fogView?.daylight??1),weather.kind==='czysto'?0:weather.cloud*.45),
          equipment:gear.equip,weaponKind:item(gear.equip.bron)?.rodzaj,
          enemies:this.enemies,shots:this.shots,pickups:this.pickups,
          people:[...this.folk.interactionPeople(),...this.fixed.interactionPeople(),...this.npcs.list],
          entrances:this.lochy?.lista??[],
          targets:this.interactionBlocked()?[]:this.targets3d,
          selected:this.interactionSelection.id
        },Math.min(delta/1000,.065));
        if(!view.screen.isConnected){
          canvas.style.position='relative';
          canvas.before(view.screen);
          cam.setVisible(false);
        }
      }catch(error){failure(error)}
    };
    this.events.once('shutdown',stop);
    void Promise.all([import('../widok3d/world'),import('../widok3d/controls')]).then(([world,input])=>{
      if(stopped)return;
      const view=this.view3d=world.createWorld({city:this.city,player:this.player,mapView:this.mapView});
      if(makieta) {const a=view.axes(0,-1);this.player.face(a.x,a.y);}
      const screen=view.screen;
      screen.id='world3d';
      screen.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;image-rendering:auto';
      screen.addEventListener('webglcontextlost',failure,{once:true});
      worldInteraction.orbit=orbit=input.orbit(view,canvas);
      this.events.on('postupdate',draw);
    }).catch(failure);
  }
  private naped=new Naped();
  dolozPaliwo(f:Paliwo,n:number){
    if (this.pojazd!=='hulajnoga' || this.player.isDead || this.travelling || this.leaving ||
        !this.scene.isActive() || this.story.busy || !piec.doloz(f,n)) return false;
    this.emitHud();
    this.zapisSpotkania();
    return true;
  }
  get pojazd() {
    const r=this.ludzik3d?.p01;
    return r && !r.pieszo ? r.typ : undefined;
  }
  stacje=new Stacje();
  private rowerzysci=new Rowerzysci();
  private obrazy!:Obrazy;
  private widokStacji!:WidokWypozyczalni;
  get parking() {
    const u=wynajem.aktywny;
    return !this.pojazd && !this.city.loch && u?.mapa===this.city.id ? u : undefined;
  }
  private pozycja():Postoj {
    const p=this.player;
    return {mapa:this.city.id,x:p.x,y:p.y,kat:Math.atan2(p.facing.x,p.facing.y),
      poziom:p.level,most:p.structure?.key,skala:PX_PER_M};
  }
  get doWsiadania() {
    const u=this.parking,p=this.player;
    if(!u||!p||u.poziom!==p.level||u.most!==p.structure?.key||dystansP(p,u)>16) return;
    if(p.level && !this.city.crossings?.at(u.poziom,u.x,u.y+FEET.dy,u.most)) return;
    if(!p.level) for(let i=1;i<=8;i++){
      const x=p.x+(u.x-p.x)*i/8,y=p.y+(u.y-p.y)*i/8+FEET.dy;
      if(!this.freeFeet(x,y,true)||!this.city.dlaPojazdu(x,y,0)) return;
    }
    return u.typ;
  }
  akcjaPojazdu(walka=false) {
    const r=this.ludzik3d?.p01,p=this.player;
    if(!r || (!walka && (this.wHali || this.travelling))) return;
    if(r.typ && (!r.pieszo||walka)){
      this.naped.stop();
      if(this.pojazd==='hulajnoga') {
        piec.zwroc();
        if(walka) this.zapisSpotkania();
      }
      if(this.pojazd && wynajem.aktywny) Object.assign(wynajem.aktywny,this.pozycja());
      if(walka) r.wybierz();
      else {
        r.pieszo=true;
        this.save(true);
      }
      return;
    }
    if(walka || p.isDead || p.unikDo || this.travelling || this.nocleg) return;
    if(this.inCombat() && !this.przyStalym(p.x,p.y)) return this.toast(tx('Najpierw oddal się od przeciwnika.', 'Move away from enemies first.'));
    const u=this.parking;
    if(u && this.doWsiadania) {
      p.setPosition(u.x,u.y);
      p.facing.set(Math.sin(u.kat),Math.cos(u.kat));
      if(!r.typ) r.wsiadz(u.typ,u.kat);
      else r.pieszo=false;
      return;
    }
    const s=this.stacje.lista.find(t=>dystansP(t,p)<40);
    if(s) this.wypozyczalnia(s);
    else this.toast(tx('Podejdź do wypożyczalni (słup z zegarem i kołem od roweru) albo do swojego pojazdu.','Walk up to a rental (the clock post with a bicycle wheel) or to your parked vehicle.'));
  }
  private wypozyczalnia(s:Stacja) {
    const stary=wynajem.aktywny?.id;
    const mozna=()=>this.ludzik3d && !this.player.level && !this.player.isDead && !this.player.unikDo &&
      // Bez inCombat(): przy obsłudze potwory nie atakują (przyStalym), a stado 60 m dalej nie zamyka wypożyczalni.
      !this.nocleg && !this.wHali && !this.travelling && !this.city.loch &&
      this.stacje.lista.includes(s) && dystansP(s,this.player)<=48 && stary===wynajem.aktywny?.id;
    if(!mozna()) return this.toast(tx('Wynajem chwilowo niedostępny.', 'Rental temporarily unavailable.'));
    this.ludzik3d?.przygotujPojazdy(this.pozycja().kat,true);
    // Obsługa zza lady: jej głowa w okienku i imię w tytule.
    const osoba=this.widokStacji.obsluga(s);
    this.zapamietajRozmowce(osoba.x,osoba.y,true);
    const title=this.widokStacji.kto(s).imie+tx(' · wypożyczalnia',' · vehicle rental');
    const moj=this.pojazd??this.doWsiadania;
    const oddaj=()=>{piec.zwroc();this.ludzik3d?.p01.wybierz();this.naped.stop();wynajem.zwrot();this.save(true);};
    const wybierz=(typ:RodzajP01)=>{
      if(!mozna() || !this.city.dlaPojazdu(this.player.x,this.player.y+FEET.dy,0)) return;
      if(!wynajem.wydaj(typ,this.pozycja(),stary,session.coins,spend))
        return this.toast(tx('Za mało monet.','Not enough coins.'));
      piec.zwroc();
      this.naped.stop();
      this.ludzik3d!.p01.wsiadz(typ,wynajem.aktywny!.kat);
      this.emitHud();
      this.save(true);
    };
    this.dialog({title,text:rozmowaWypozyczalni(s.wariant.klimat,!!stary),
      buttons:[moj==='rower'?tx('Twój rower · bez opłaty','Your bicycle · free'):tx(`Rower · ${ceny.rower} monet`,`Bicycle · ${ceny.rower} coins`),
        moj==='hulajnoga'?tx('Twoja hulajnoga · bez opłaty','Your scooter · free'):tx(`Hulajnoga parowa · ${ceny.hulajnoga} monet`,`Steam scooter · ${ceny.hulajnoga} coins`),
        ...(stary?[tx('Oddaj pojazd','Return vehicle')]:[]),tx('Wyjdź','Leave')],
      onChoose:i=>{
        if(stary!==wynajem.aktywny?.id) return;
        if(!mozna()) return this.toast(tx('Wynajem chwilowo niedostępny.', 'Rental temporarily unavailable.'));
        if(i===2 && stary) return oddaj();
        if(i!==0&&i!==1) return;
        const typ=i===0?'rower':'hulajnoga';
        if(typ===moj) {
          if(!this.pojazd && this.doWsiadania===typ) this.akcjaPojazdu();
          return;
        }
        if(!stary) return wybierz(typ);
        const koszt=ceny[typ];
        this.dialog({title,text:tx(`Zamknąć poprzedni wynajem i zapłacić ${koszt} monet za nowy?`,
          `End the current rental and pay ${koszt} coins for a new one?`),
          buttons:[tx('Zmień pojazd','Replace'),tx('Anuluj','Cancel')],onChoose:n=>{if(n===0) wybierz(typ);}});
      }});
  }
  private ulica(now:number,dt:number,ruch?:RuchUliczny){
    if(this.city.loch || !this.ludzik3d) return;
    const p=this.player,q=this.kameraTerenu?.quarter??0;
    this.stacje.krok(this.city,p,now);
    // About four seconds on foot. No city IDs or dependency on a visible marker.
    const blisko=!p.level && !this.ludzik3d.p01.typ && !p.isDead && !this.travelling &&
      this.stacje.lista.some(s=>dystansP(p,s)<65*PX_PER_M);
    this.ludzik3d.przygotujPojazdy(blisko?Math.atan2(p.facing.x,p.facing.y):undefined);
    if(this.pojazd && wynajem.aktywny) Object.assign(wynajem.aktywny,this.pozycja());
    const u=this.parking;
    if(u && !this.ludzik3d.p01.typ && u.poziom===p.level && u.most===p.structure?.key &&
        dystansP(p,u)<400 && (p.level || pointInPolygon(this.vision,u.x,u.y))) {
      const a=p.structure;
      const lift=a?.level===1 ? a.lift(a.project(u.x,u.y+FEET.dy).s)*PX_PER_M : 0;
      const off=obrotOsi(.27*lift,-lift,-q);
      this.obrazy.pokaz('parking',{x:u.x+off.x,y:u.y+off.y},u.typ,u.kat,q,undefined,0,p.level?970000:u.y);
    }
    this.widokStacji.update(p.level?[]:this.stacje.lista,p,now,q,(x,y)=>pointInPolygon(this.vision,x,y));
    for(const s of this.stacje.lista) if(!p.level && dystansP(p,s)<520 && pointInPolygon(this.vision,s.x,s.y)){
      for(const typ of ['rower','hulajnoga'] as const){
        this.obrazy.pokaz(s.id+typ,this.widokStacji.nadStopami(miejsceWiaty(s,typ)),typ,s.kat+.75,q);
      }
    }
    if(!p.level && !this.prolog?.protectingStart && !this.nabor?.trwa) {
      this.rowerzysci.krok(this.city,p,dt,now,q,this.obrazy,
        [{x:p.x,y:p.y+FEET.dy},...this.folk.naUlicy(),...this.fixed.positions(),...this.npcs.list,...this.training.visibleNpcs()],
        (x,y)=>this.freeFeet(x,y),t=>pointInPolygon(this.vision,t.x,t.y),ruch,kadrKamery(this.cameras.main.worldView,p));
    }
    this.obrazy.koniec();
  }

  /** The hero as a live 3D model (TEST, src/ludzik3d.ts); none = the drawn sheet. */
  private ludzik3d?: Bohater;
  /** Combat presentation: sparks, trails, hit stop, shake, contact and fall sounds (walka/oprawa.ts). */
  private oprawa?: OprawaWalki;
  /** Element magic: frost slows/holds, lightning slows/stuns, fire burns and jumps (walka/magiaZywiolow.ts). */
  private magia?: MagiaZywiolow;
  /** Movement feel: run-up/braking, look-ahead camera, dust, footsteps (src/ruch.ts). */
  private ruch?: DynamikaRuchu;
  private prowadzenie = new ProwadzenieSciezka();
  /** Monsters as code-drawn clay chibis (chibi/StworyChibi.ts); the 3D models then draw only the townsfolk. */
  private stworyChibi?: StworyChibi;
  /** Townsfolk, fixed characters, coachmen, the wizard and the dog as code-drawn chibis (src/chibi/LudzieChibi.ts). */
  private ludzieChibi?: LudzieChibi;
  private enemies: Enemy[] = [];
  private pickups: Phaser.GameObjects.Image[] = [];
  private missions: ResolvedMission[] = [];
  private markers = new Map<string, Phaser.GameObjects.Image>();
  private hudTimer = 0;
  private orchards!: Orchards;
  private forest!: Forest;
  private nextTiles = 0;
  private zwolnijAt = 0;
  private backgroundRadius = 420;
  private story!: Story;
  /** Blinking talk bubbles over characters with something to say (a pool). */
  private bubbles: Phaser.GameObjects.Image[] = [];
  /** Enemies don't hurt the hero until then (right after a dialog). */
  private noHurtUntil = 0;
  private przebiegUniku = 0;
  private wektorUniku = new Phaser.Math.Vector2();
  private static readonly UNIK = { czas: 340, ochrona: 100, przerwa: 1500, metry: 9, koszt: 0.1 };

  private kopulaOd = 0;

  private kosztUniku() {
    return this.nabor?.trening ? 0 : maxStaminy(poziomPostaci(session.exp)) * GameScene.UNIK.koszt;
  }

  private ruchUniku(now: number, blokada: boolean, zadany: boolean) {
    const p = this.player, u = GameScene.UNIK;
    if (blokada || p.isDead || this.travelling || this.leaving || (this.wSieci && now < this.wSieci.do)) {
      p.unikDo = 0;
      return;
    }
    if (zadany && now >= p.kolejnyUnik) {
      const koszt = this.kosztUniku();
      if (koszt && !wydajStamine(koszt, poziomPostaci(session.exp))) return;
      this.wektorUniku.copy(p.vel);
      if (!this.wektorUniku.lengthSq()) this.wektorUniku.copy(p.facing).negate();
      this.wektorUniku.normalize();
      p.unikX = this.wektorUniku.x;
      p.unikY = this.wektorUniku.y;
      p.unikStart = now;
      p.unikTyp = (p.unikTyp + 1) % 3;
      const mgla = stroj() === 'mgla';
      this.wektorUniku.scale((mgla ? STROJE.mgla.metry : u.metry) * PX_PER_M * 1000 / u.czas);
      this.przebiegUniku = 0;
      p.unikDo = now + u.czas;
      p.odpornyDo = now + (mgla ? u.czas : u.ochrona);
      if (stroj() === 'kopula' && now >= this.kopulaOd) {
        p.poleDo = p.unikDo + STROJE.kopula.ms;
        this.kopulaOd = now + STROJE.kopula.coMs;
      }
      this.noHurtUntil = Math.max(this.noHurtUntil, p.odpornyDo);
      p.kolejnyUnik = now + u.przerwa;
      this.dustPuff();
      this.emitZasoby();
    }
  }
  /** Existing time-based grace on other map transitions. */
  private protectUntil = 0;
  private schodzenieDoLochu = false;

  private ochronaPoZejsciu() {
    return trudnoscZWieku(session.age) === 0;
  }

  private startProtection(metres = 5) {
    this.protectUntil = this.noHurtUntil = 0;
    this.player.ochronaM = metres;
    this.player.vel.set(0, 0);
    this.player.stunnedUntil = this.player.unikDo = this.player.zadyszkaDo = this.player.zadyszkaStoi = 0;
    this.ruch?.zeruj();
    this.wSieci = null;
    this.spowolnienieDo = 0;
    this.stany = {};
    this.damageCarry = this.smokCarry = this.wilkCarry = this.lowcaPowiedziany = 0;
    // Discard telegraphs, missiles and ground effects. Never resume a suspended attack.
    for (const ai of this.wilki.values()) ai.destroy();
    this.wilki.clear();
    for (const [e, ai] of this.dragons) {
      if (e.inAir) e.setVisible(true);
      ai.destroy();
    }
    this.dragons.clear();
    wyczyscEfekty();
    this.elzet?.resetAttack();
    this.nabor?.resetAttack();
    for (const shot of this.shots) shot.sprite.destroy();
    this.shots.length = 0;
    for (const e of this.enemies) {
      e.vel.set(0, 0);
      e.chasing = false;
      e.pursuitUntil = e.lastProvokedAt = -Infinity;
      e.modelAttack = undefined;
    }
  }

  private playerAttacks() {
    this.akcjaPojazdu(true);
    if (!this.player.ochronaM) return;
    this.player.ochronaM = 0;
    this.hudTimer = 0;
  }

  private protect(now: number) {
    this.protectUntil = now + OCHRONA_MS;
    this.noHurtUntil = Math.max(this.noHurtUntil, this.protectUntil);
    if (!makieta) this.toast(tx(`🛡 Ochrona na ${OCHRONA_MS / 1000} sekund – rozejrzyj się spokojnie.`, `🛡 Protected for ${OCHRONA_MS / 1000} seconds – take a calm look around.`), 2500);
  }
  /** Right after a dialog closes, a swing doesn't start another talk. */
  private talkReadyAt = 0;
  private folk!: Townsfolk;
  /** A sports challenge in progress (coach's dummies or a race). */
  private challenge: Challenge | null = null;
  /** A duel with a townsman: purple half-hearts left (null = no duel). */
  private duelHp: number | null = null;
  private duelCarry = 0;
  /** The school or church whose dialog gets the story question. */
  private storyPlace: CityPlace | null = null;
  private training!: Training;
  private landmarks!: Landmarks;
  private trailAt = 0;
  private shots: Shot[] = [];
  private noManaToast = 0;
  private bezKosztuStrzalu = false;
  /** The next shot flies through this many enemies (Strzał przebijający). */
  private przebicieStrzalu = 0;
  /** A point-blank bow attack is under way: the arrow's range (px), 0 = an ordinary shot. */
  private bliskiZasieg = 0;
  private bliskiLukRaz = 0;
  /** Element for the shots fired right now by a special (Kula ognia = fire). */
  private zywiolStrzalu?: Zywiol;
  /** The next shot is Kula ognia: its burst radius (px). */
  private kulaOgniaStrzalu = 0;
  /** Element hints already given this session (kind:element). */
  private zywiolPodpowiedzi = new Set<string>();
  private aimLine!: Phaser.GameObjects.Graphics;
  private lastShot = -Infinity;
  /** Part of a heart of damage not taken yet (easy levels). */
  private damageCarry = 0;
  /** Heartbeat at once (entering a fight: closing the tab then mustn't dodge it). */
  private beatNow = () => {};
  private walczylWczesniej = false;
  /** Resolves once the server knows about the death. */
  deathSaved: Promise<void> = Promise.resolve();
  /** One charge per defeat, including the restart on leaving a dungeon. */
  private naNoszach = false;
  private rescue?: RescueView;
  /** The start tutorial (new characters) and where its arrow points (the nearest newsboy). */
  private samouczek: SamouczekStartu | null = null;
  private samouczekCel: { x: number; y: number; name: string } | null = null;
  private noArrowsToast = -1e9;
  private glow!: Phaser.GameObjects.Graphics;
  private npcs!: Npcs;
  /** Mission stages beyond fights/walks/gathering (Etapy.ts). */
  private etapy!: Etapy;
  private fixed!: FixedNpcs;
  private wornKey = '';
  private home: Building | null = null;
  /** Buildings in sight now, and ever (so each is marked explored once). */
  private seenNow = new Set<Building>();
  private seenEver = new Set<Building>();
  private homeAt = { x: 0, y: 0 };
  private lastBolt = 0;
  private streets!: StreetEnemies;
  private surface?: SurfaceCombat;
  private posilki?: Posilki<Enemy>;
  private wejscia?:WejsciaMapy;
  private wychodzenie?:Wychodzenie;
  private wlazy:Wlaz[]=[];
  private odswiezWlazy=0;
  /** Skąd wychodzą posiłki tego miejsca (krata, nora, wyrwa, jama, drzwi). */
  private wejscieM(m:MiejsceWejscia):Wejscie {
    return wejscie(this.city,m,(x,y)=>this.freeFeet(x,y));
  }
  private wolnePrzyWejsciu=(x:number,y:number)=>this.city.isFree(x,y,3,3) && this.freeFeet(x,y) &&
    !this.city.waterDepth(x,y,0,true) && !this.przyNpc(x,y);
  private pokazWlazy(now:number) {
    if(!this.wejscia)return;
    this.wejscia.krok(now,q=>this.cameras.main.worldView.contains(q.x,q.y));
    if(now<this.odswiezWlazy)return;
    this.odswiezWlazy=now+180;
    const p=this.player;
    const blisko=(q:{x:number;y:number})=>Math.abs(p.x-q.x)<250*PX_PER_M && Math.abs(p.y-q.y)<250*PX_PER_M;
    const lista:Wlaz[]=[], mgly:{id:string;x:number;y:number;r:number}[]=[];
    // Wydarzenie z rekwizytem dostaje mgiełkę od pierwszej grupy do ostatniej walki pod ziemią.
    const mgla=(id:string,m:Miejsce,w:Wejscie)=>{
      if(m.zrodlo==='scenka')mgly.push({id,x:m.x,y:m.y,r:WEJSCIA.mgielkaM*PX_PER_M});
      if(Math.hypot(w.x-m.x,w.y-m.y)>10*PX_PER_M)mgly.push({id:id+'|w',x:w.x,y:w.y,r:WEJSCIA.mgielkaDrzwiM*PX_PER_M});
    };
    const dodaj=(m:Miejsce,numer:number,alarm:boolean,zejscie?:Wlaz['zejscie'])=>{
      const id=punktSpotkania(m);
      if(!blisko(m) || lista.some(l=>l.id===id))return;
      const w=this.wejscieM(m);
      lista.push({x:w.x,y:w.y,id,numer,alarm,wejscie:w,miejsce:m,zejscie});
      mgla(id,m,w);
    };
    for(const {m,numer,alarm} of this.posilki?.wlazy()??[])dodaj(m,numer,alarm);
    for(const w of this.surface?.wlazy()??[])
      if(w.miejsce && !this.posilki?.rozbite(w.miejsce))dodaj(w.miejsce,w.numer,w.alarm && !w.zejscie,w.zejscie);
    const reszta=[...this.streets.grupy.filter(g=>!g.wstrzymany).map(g=>g.grupa?.miejsce),
      ...(this.scenki?.miejsca()??[])];
    for(const m of reszta)if(m && !this.posilki?.skonczone(m) && !zamknieteWDruzynie(m))dodaj(m,this.posilki?.rozbite(m)?1:0,false);
    // Trwająca fala nie ma już numeru, ale wejście i mgiełka zostają do końca walki.
    this.wlazy=lista;
    this.wejscia.pokaz(lista);
    this.streets.ustawMgly(mgly);
  }

  private przyWlazie(w:Wlaz) {
    const n=w.numer, m=w.miejsce;
    const blisko=()=>!this.player.level && !this.travelling && !this.player.isDead &&
      Math.hypot(this.player.x-w.x,this.player.y-w.y)<=9*PX_PER_M;
    if(!m || n<3 || w.alarm || !blisko())return;
    if(this.inCombat()){this.toast(LOCH_TEKSTY.wWalce,1800);return}
    const typ=PODZIEMIE[w.wejscie.typ], T=TEKSTY_WEJSC[typ];
    this.dialog({
      title:T.nazwa()+'  '+'★'.repeat(n),
      text:T.opis()+(m.gatunek==='glut'?'\n\n'+tx('Przyda się mróz. U alchemika kupisz esencję do broni.','Frost helps. An alchemist sells essences for your weapon.'):''),
      buttons:[T.schodze(),tx('Odchodzę','Leave')],zamknij:1,
      onChoose:i=>{
        if(i!==0 || !blisko() || this.inCombat())return;
        // Z drużyną: poziom mógł się zmienić, gdy okno było otwarte.
        const razem=w.zejscie && this.surface?.wlazy().find(v=>v.zejscie?.klucz===w.zejscie!.klucz);
        if(w.zejscie ? !razem : !this.posilki?.wlazy().some(v=>v.m===m && v.numer===n && !v.alarm))return;
        const mapa=razem?.zejscie?.mapa;
        const seed=(mapa && czytajIdLochu(mapa)?.seed) || seedKanalu(m), b=w.wejscie.budynek;
        if(b)zapamietajObrys(seed,b.rings,{x:w.x,y:w.y});
        const kat=w.wejscie.kat ?? Math.PI/2;
        void this.zejdzDoLochu({id:w.id,rodzaj:RODZAJ_PODZIEMIA[typ],seed,kanal:razem?.numer??n,podziemie:typ,
          druzyna:razem?.zejscie,
          x:w.x+Math.cos(kat)*8,y:w.y+Math.sin(kat)*8,nazwa:T.nazwa()});
      }
    });
  }
  private oprawaFal?: OprawaFal;
  private koordynacja = new KoordynacjaFal();
  private obslugaPierwszej() {
    const fale = this.posilki;
    return fale ? {
      poPierwszej: (m: Miejsce) => {
        if(this.processingShared || !fale.poPierwszej(m,this.player))return;
        this.game.events.emit('victory');
        this.odswiezWlazy=0;
        this.toast(TEKSTY_WEJSC[PODZIEMIE[this.wejscieM(m).typ]].kto(),2600);
      },
      rozbite: (m: Miejsce) => fale.rozbite(m),
      trwa: (m: Miejsce) => fale.trwa(m),
      stanowisko: (x: number,y: number) => this.freeFeet(x,y),
    } : {};
  }
  private parametryFali(m: Miejsce, c: RolaFali) {
    return parametryCzlonka(c, ENEMY_KINDS[c.kind].hp, {
      trudnosc: session.level, pogoda: weather.kind, gwiazdki: this.city.loch?.kanal ? 0 : this.city.huntStars(m.x,m.y),
    });
  }

  private uruchomFale() {
    this.posilki = undefined;
    this.oprawaFal = undefined;
    this.koordynacja = new KoordynacjaFal();
    this.wlazy=[];this.odswiezWlazy=0;this.wejscia=this.wychodzenie=undefined;
    const kanal=this.city.loch?.kanal ? this.city.loch : undefined;
    if (!live() || demo.on || (this.city.loch && !kanal)) return;
    if(!kanal){
      const wych=this.wychodzenie=new Wychodzenie(this,()=>this.sound.mute);
      this.wejscia=new WejsciaMapy(this,wych,{wejscie:(w,q)=>this.mapView.wejscie(w,q)});
    }
    const oprawa = this.oprawaFal = new OprawaFal(this, m => this.posilki?.stan(m), () => this.kameraTerenu?.quarter ?? 0, session.nonce);
    const otoczenie: Otoczenie = {
      city:this.city, gracz:this.player, przyNpc:this.omijajPrzyTworzeniu,
      wolne:(x,y)=>this.freeFeet(x,y),
      zajete:(x,y)=>this.enemies.some(e=>!e.isDead && Math.hypot(x-e.x,y-e.y)<6),
    };
    const posilki = this.posilki = new Posilki<Enemy>(session.nonce, this.city.id, PX_PER_M, {
      przyWejsciu: m => {
        const w=this.wejscieM(m), p=this.player;
        return !p.ochronaM && !p.isDead && !p.level && Math.hypot(p.x-w.x,p.y-w.y)<=WEJSCIA.budziM*PX_PER_M;
      },
      ustaw: (m, plan, zywi) => {
        if (kanal) return wKomnatach(kanal,plan,zywi);
        if (plan.fala===2) {
          const p=rozstawWyjscie(this.wejscieM(m),plan.czlonkowie.length,punktSpotkania(m),this.wolnePrzyWejsciu,this.player);
          if (p) return zywi.map(czlonek=>({czlonek,punkt:p[plan.czlonkowie.indexOf(czlonek)]}));
        }
        return ustawPosilki(otoczenie,m,plan,zywi);
      },
      maxHp: (m,c) => this.parametryFali(m,c).maxHp,
      stworz: (u, p, o, nowa) => {
        const { miejsce:m, czlonek:c } = u;
        const par = this.parametryFali(m,c);
        const e = this.spawnEnemy(p.x, p.y, undefined, c.kind, true);
        e.udzial = kanal ? {...u,miejsce:{...m,x:p.x,y:p.y}} : u;
        e.setData('gwiazdyGrupy',u.plan.ranga);
        oznacz(e,{k:punktSpotkania(m),i:u.plan.czlonkowie.indexOf(c),ile:u.plan.czlonkowie.length,
          fala:u.plan.fala,ranga:u.plan.ranga});
        e.temp = true;
        e.huntStars = kanal || session.level.wiek === 6 ? 0 : this.city.huntStars(m.x,m.y);
        e.power = par.power;
        e.ustawZycieFali(o.hp,o.maxHp);
        e.obronaFali = profilObrony(c);
        e.lider = c.stopien !== 'zwykly';
        e.lowiskoHome = { x:kanal?p.x:m.x, y:kanal?p.y:m.y, r:c.poscigM * PX_PER_M };
        e.leash = e.lowiskoHome;
        e.roam = 10;
        oprawa.aktor(e,u);
        if (nowa) this.wychodzenie?.dodaj(e,this.wejscieM(m),p,u.plan.czlonkowie.indexOf(c),punktSpotkania(m),m.gatunek==='kopacz');
        return e;
      },
      usun: e => {
        this.wilki.get(e)?.destroy();
        this.wilki.delete(e);
        this.enemies = this.enemies.filter(inny => inny !== e);
        if (e.active) e.destroy();
      },
      sygnal: (m,plan,zd) => {
        if (zd.typ === 'zwyciestwo') this.game.events.emit('victory');
        // Bez odliczania i strzałki: wejście drży, słychać motyw rodziny i zaczynają wychodzić.
        if (zd.typ === 'zapowiedz') {
          this.odswiezWlazy=0;
          if (!this.sound.mute && new URLSearchParams(location.search).get('dzwieki') !== '0') zagrajMotyw(plan.gatunek);
          return;
        }
        oprawa.sygnal(m,plan,zd);
      },
      nagroda: (m,plan) => {
        const k=punktSpotkania(m), wpis=stanSpotkania(k);
        const lup = premiaGrupy(plan, wpis ? losowanie(k,wpis.cykl,'fala'+plan.fala) : Math.random);
        if (wpis) (wpis.premie??={})[plan.fala]=lup.map(t=>({...t}));
        if (lup.length) this.lupZPanelu(kanal?this.player.x:m.x,kanal?this.player.y:m.y,lup);
        this.odswiezWlazy=0;
        if(plan.fala<5) this.toast(kanal ? tx('Droga w głąb jest wolna.','The way deeper is open.')
          : tx('Reszta uciekła do środka. Zejdź za nimi.','The rest fled inside. Follow them down.'),3500);
        return true;
      },
    },kanal);
    this.events.once('shutdown', () => posilki.odloz());
  }
  // Share one snapshot across group planning, spawning and pursuit during this frame.
  private czasNpc = -Infinity;
  private przyjazni: { x: number; y: number }[] = [];
  private przechodnie: Folk[] = [];
  private odkrycia?: Odkrycia;
  private przyNpc = (x: number, y: number) => !!this.osobaPrzy(x, y);
  private przyDomu(x: number, y: number) {
    return Math.hypot(x - this.safeAt.x, y - this.safeAt.y) <= HOME_SAFE_M * PX_PER_M;
  }
  private omijajPrzyTworzeniu = (x: number, y: number) => this.przyNpc(x, y) || this.przyDomu(x, y) ||
    (!!this.player.ochronaM && Math.hypot(x - this.player.x, y - this.player.y) < ODSTEP);
  private przyStalym = (x: number, y: number) => !!this.osobaPrzy(x, y, true);
  private osobaPrzy(x: number, y: number, tylkoStali = false) {
    if (this.loch || this.city.loch) return;
    if (this.odkrycia) {
      const punkt = this.city.przyOdkryciu(x, y);
      if (punkt && !session.flagi[punkt.id]) return punkt;
    }
    if (this.czasNpc !== this.time.now) {
      this.czasNpc = this.time.now;
      const mag = this.story?.wizardSpot(), robot = this.elzet?.interactionTarget();
      const ludzie = this.folk?.naUlicy() ?? [];
      this.przechodnie = ludzie.filter(f => !f.waiting && f.role !== 'gazeciarz');
      this.przyjazni = [
        ...(this.fixed?.positions() ?? []), ...(this.npcs?.list ?? []), ...ludzie.filter(f => f.waiting || f.role === 'gazeciarz'),
        ...(this.training?.visibleNpcs() ?? []), ...(mag ? [mag] : []), ...(robot ? [robot] : []),
        ...(this.etapy?.ludzie() ?? []),
        ...(this.stacje?.lista ?? []).filter(s => Math.hypot(s.x - this.player.x, s.y - this.player.y) < 600).map(s => this.widokStacji.obsluga(s)),
        ...[...(this.prolog?.interactionTargets() ?? []),
          ...(this.nabor?.interactionTargets() ?? []), ...(this.sprawa?.interactionTargets() ?? [])].filter(t => t.kind === 'talk'),
      ];
    }
    const blisko = (p: { x: number; y: number }) => Math.abs(x - p.x) < ODSTEP && (x - p.x) ** 2 + (y - p.y) ** 2 < ODSTEP ** 2;
    return this.przyjazni.find(blisko) ?? (tylkoStali ? undefined : this.przechodnie.find(blisko));
  }

  private uliczny(s: Enemy) {
    return !this.loch && !s.duel && !s.cwiczebny && !s.peaceful &&
      !!(s.restored || s.getData('partyOnly') || s.grupaUliczna || s.ambient || s.lowisko || s.scenka || s.lowiskoHome || s.folkQuest || s.owner || s.kindId === 'bandyta');
  }

  // A replayed fight is allowed at the arrival point, but only after R01 expires.
  private chronDom(s: Enemy) {
    return !s.restored && !s.missionId && !s.elzet && !s.getData('odlamek');
  }

  private atakuje(s: Enemy) {
    // The AI enters combat one tick before updating chasing, and also owns the return to patrol.
    return this.wilki.get(s)?.inCombat ?? s.chasing;
  }

  private ruchUliczny() {
    const ruch = new RuchUliczny((x, y) => this.freeFeet(x, y + FEET.dy),
      (x, y) => !!this.city.buildingAt(x, y + FEET.dy));
    const p = this.player;
    const blisko = (q: {x: number; y: number}, r = 0) => Math.abs(q.x - p.x) <= 800 + r && Math.abs(q.y - p.y) <= 800 + r;
    for (const g of this.streets.grupy) {
      if (!g.wstrzymany && this.streets.trwa(g) && blisko(g, g.r)) ruch.strefa(g, g.r);
    }
    for (const g of this.streets.strefyMgiel) if (blisko(g, g.r)) ruch.strefa(g, g.r);
    for(const w of this.wlazy)if(w.alarm)ruch.atak(w,true);
    const alarm = !p.ochronaM && !p.level && !this.przyStalym(p.x, p.y);
    for (const s of this.enemies) {
      if (!s.active || s.isDead || !this.uliczny(s) || !blisko(s)) continue;
      if (alarm && this.atakuje(s) && !this.przyStalym(s.x, s.y) &&
          !(this.chronDom(s) && (this.przyDomu(s.x, s.y) || this.przyDomu(p.x, p.y)))) ruch.atak(s,s.kindId==='glut' || s.kindId==='wielki_glut' || s.udzial?.plan.gatunek==='glut');
      else ruch.strefa(s);
    }
    return ruch;
  }
  explored = new Explored();
  private fogView!: FogView;
  private noc?: Noc;
  private spotkania?: SpotkaniaNocne;
  private slonceAt = 0;
  private nocId = 0;

  private poraDnia() {
    if (!this.noc) return;
    const now = serverNow();
    if (Math.abs(now - this.slonceAt) < 5000) return;
    const ll = this.city.toLatLon(this.player.x, this.player.y);
    if (!Number.isFinite(ll.lat) || !Number.isFinite(ll.lon)) return;
    this.slonceAt = now;
    // Lokalna doba słoneczna od południa – północ nie losuje kolejnego ducha.
    this.nocId = Math.floor(now / 86400000 + ll.lon / 360 - 0.5);
    const q = TEST ? new URLSearchParams(location.search).get('wysokoscSlonca') : null;
    const h = q !== null && Number.isFinite(+q) ? +q : wysokoscSlonca(ll.lat, ll.lon, new Date(now));
    this.mapView.wysokosc = h;
    this.fogView.setSun(h);
    this.folk.noc = h <= -0.833;
  }
  /** What the hero sees right now (world polygon). */
  vision: number[] = [];
  private lastVision = { x: NaN, y: NaN, a: NaN };
  /** When the sight was last worked out, and where the camera stood when the fog picture was last drawn. */
  private wzrokAt = -Infinity;
  private mglaWidok = { x: NaN, y: NaN, w: 0, at: -Infinity, armaty: 0 };
  private leaving = false;
  private nocleg?: Nocleg;
  private beats = new Set<Promise<void>>();
  private travelling = false;
  private artillery?: Artillery;
  private justRode: boolean | 'warta' = false;
  /** Walked onto another map (GRANICA): a word on arrival. */
  private walkedIn: string | null = null;
  private crossAt = 0;
  /** Ferry ports (porty.ts) shown on this map: place id → port; the next check; the hint said. */
  private porty = new Map<string, Port>();
  private portyAt = 0;
  private portyRzekl = false;
  private pushOut = 0;
  private safeAt = { x: 0, y: 0 };
  /** The QR demo (null in a normal game). */
  private demoRun: DemoRun | null = null;
  /** Waking up after the demo's dream: the hero stands still until the welcome and the portrait tutorial are over. */
  private witam = false;
  private covered = false;
  private populated = false;
  /** Dragons fighting the hero (content: objects/Dragon.ts). */
  private dragons = new Map<Enemy, { update(now: number, dt: number): void; destroy(): void }>();
  /** States from dragons' attacks (SmokAI): until when, and the next damage tick. */
  private stany: Partial<Record<StanGracza, { do: number; tik: number }>> = {};
  /** Fractions of a half-heart from dragons' attacks and lingering effects add up here. */
  private smokCarry = 0;
  private smokiNaMapie?: SmokiNaMapie;
  private zlozaPierwotne?: ZlozaPierwotne;
  /** Blows that beat the story's dragon (its life is set when the fight starts). */
  static readonly SMOK_CIOSOW = 10;
  /** Łowiska test pilot (scenes/Lowiska.ts, content/lowiska.ts; ?lowiska=1): wolf packs in real forests. */
  private lowiska: Lowiska | null = null;
  /** Siedliska (src/siedliska): palisady, namioty, wieże i ogniska jako obiekty świata. */
  private widokSiedlisk: WidokSiedlisk | null = null;
  /** Danger signposts at big crossings pointing to the nearest medium+ settlement (src/drogowskazy). */
  private drogowskazy: Drogowskazy | null = null;
  /** Milestones by cart roads between towns, naming the towns either way (src/kamienie). */
  private kamienie: KamienieMilowe | null = null;
  /** Dungeon entrances around the hero on the surface (live fight only) and, underground, the dungeon itself. */
  private prolog?: PrologRekruta;
  /** Elzet 10, the owner's robot quest (Lublin, live fight only). */
  private elzet?: Elzet;
  private sprawa?: Sprawa;
  private port?: Porty;
  private nabor?: NaborStrazy;
  private lochy?: LochyWejscia;
  private loch?: LochWnetrze;
  /** Footprints in mud/sand/snow and grass blades bending under the boots (src/sladyStop.ts). */
  private slady?: SladyStop;
  /** Tall grass in front of the hero's feet drawn over him (he stands in it, not on it). */
  private trawaPrzod?: TrawaPrzod;
  /** Stones lying on ploughed fields, picked up with ACT by those who know (scenes/KamieniePolne.ts). */
  private kamieniePolne?: KamieniePolne;
  private dekoracje?: Dekoracje;
  private otoczenie?: OdglosySwiata;
  private odglosyAt = 0;
  /** Atlas łowisk, etap 1: krótkie scenki przy drodze (scenes/Scenki.ts). */
  scenki?: Scenki;
  /** Atlas, etap 3b: trop okazowy przy łowiskach (scenes/TropOkazowy.ts). */
  tropOkazowy?: TropOkazowy;
  /** Atlas, etap 4: polskie legendy przy łowiskach (scenes/Legendy.ts). */
  legendy?: Legendy;
  forty?: Forty;
  /** Klątwa legendy (udar: wolniej, pech: rzadziej trafiasz) – ikona przy portrecie. */
  private klatwa: { typ: 'udar' | 'pech'; do: number; sila: number } | null = null;
  /** Crows on fields, pigeons on squares; they fly off from the hero and come back (scenes/Ptaki.ts). */
  private ptaki?: Ptaki;
  private wilki = new Map<Enemy, StworAI>();
  private combatAudio!: CombatAudio;
  /** Boss's stomp: the hero walks slower until then (one at a time, never stacked). */
  private spowolnienieDo = 0;
  /** Caught in a web (StworAI Sieć): stands until then or until `ciosow` swings cut it. */
  private wSieci: { do: number; ciosow: number } | null = null;
  /** Etap 2b: do kiedy bohater stoi w rdzy (broń tępi się podwójnie) i w chmurze Zasłony (ekran ciemnieje). */
  private rdzaDo = 0;
  private rdzaPowiedziana = false;
  private zaslonaDo = 0;
  private zaslonaKolor: 'sadza' | 'para' | 'kurz' = 'sadza';
  private zaslonaObraz?: Phaser.GameObjects.Image;
  private odrzutPowiedziany = -1e9;
  private zaslonaPowiedziana = 0;
  private spowolnienie = 1;
  /** Seconds of ACTIVE simulation (never advances while paused/hidden/in a dialog): the łowiska respawn clock. */
  private lowiskaCzasS = 0;
  /** Shared limiter for simultaneous wolf attack sequences (brief: max 2 melee + 1 ranged around the hero). */
  private atakiWrecz = 0;
  private atakiDystans = 0;
  /** Fractions of a half-heart from wolf charges add up here (like smokCarry/damageCarry). */
  private wilkCarry = 0;

  constructor() {
    super('game');
  }

  create() {
    this.backgroundRadius = 420;
    this.nextTiles = 0;
    this.zwolnijAt = 0;
    // Hitch log: each method and helper gets its own section (src/odcinki.ts).
    mierzScene(this, 'g');
    for (const ms of [3000, 20000]) this.time.delayedCall(ms, () => mierzScene(this, 'g'));
    ponawiajZasoby(this);
    for (const { id } of PRZEDMIOTY) {
      const image = obrazKatalogu(id);
      if (image?.obraz && !this.textures.exists(`item-${id}`)) this.textures.addBase64(`item-${id}`, image.obraz);
      if (image?.miniatura && !this.textures.exists(`ziemia-${id}`)) this.textures.addBase64(`ziemia-${id}`, image.miniatura);
    }
    this.combatAudio?.destroy();
    this.combatAudio = new CombatAudio(this);
    // Elements (content/zywioly.ts): the first weakness/resistance of a kind is said in words.
    const naZywiol = (z: { cel: Enemy; zywiol: Zywiol; mnoznik: number }) => this.podpowiedzZywiolu(z.cel, z.zywiol, z.mnoznik);
    this.events.on('zywiol', naZywiol);
    this.events.once('shutdown', () => this.events.off('zywiol', naZywiol));
    // Mimikra spotted (StworAI): the hero struck the mound first – a critical hit.
    const naMimikre = () => this.toast(SZTUCZKI_TEKSTY.wykryty, 1500);
    this.events.on('mimikra-wykryta', naMimikre);
    this.events.once('shutdown', () => this.events.off('mimikra-wykryta', naMimikre));
    // Pancerz (StworAI, etap 2b): cios od przodu odbity – kolce/zębatki ranią; lód zbija pancerz.
    const naPancerz = (e: Enemy) => {
      this.toast(SZTUCZKI_TEKSTY.odbite, 1400);
      if (e.pancerzKolce > 0) this.wilkHost().hurt(new Phaser.Math.Vector2(e.x, e.y), e.pancerzKolce);
    };
    const naZbity = () => this.toast(SZTUCZKI_TEKSTY.zbity, 1500);
    this.events.on('pancerz-odbil', naPancerz);
    this.events.on('pancerz-zbity', naZbity);
    this.events.once('shutdown', () => { this.events.off('pancerz-odbil', naPancerz); this.events.off('pancerz-zbity', naZbity); this.zaslonaObraz = undefined; });
    // A map boundary/restart changes the coordinates, never the distance left.
    const remainingProtection = this.player?.ochronaM;
    this.covered = loadingGame();
    this.populated = false;
    // Keep workers/updates active without competing with the opaque intro for
    // every GPU frame. travel.ts renders the prepared scene before revealing it.
    this.scene.setVisible(!loadingGame());
    this.stalls = [];
    this.wozy = [];
    this.interactionSelection.clear();
    this.imieCelu = null;
    this.obrazyTablic.clear();
    this.interactionMark?.destroy();this.interactionLabel?.destroy();
    this.pociagi = undefined; // scenes are reused: the trains belong to the new map view
    this.porty = new Map();
    this.portyAt = 0;
    this.portyRzekl = false;
    this.city = this.registry.get('city') as CityMap;
    this.prowadzenie.przerwij();
    this.odkrycia = live() && !this.city.loch
      ? new Odkrycia(this, this.city, session.flagi) : undefined;
    if (!this.city.id.startsWith('w:')) {
      for (const p of PRODUCER_LOCATIONS) this.city.addProducer(p.name, p.address, p.lat, p.lon);
      for (const p of WORKSHOP_LOCATIONS) this.city.addProducer(p.name, p.address, p.lat, p.lon, 'workshop');
    }
    this.enemies = [];
    this.noweStwory.clear();
    this.atakOburacz = false;
    this.ostatniaCiezka = undefined;
    this.kolejnyRzut = 0;
    this.dragons = new Map();
    this.stany = {};
    this.smokCarry = 0;
    wyczyscEfekty();
    this.pickups = [];
    this.farObjects = new Odlegle(this);
    this.farObjects.zmiana = (o, on) => this.postZmiana(o, on);
    this.postyNaEkranie.clear();
    this.postyWgSlupa.clear();
    this.signGlows = new Set();
    this.posts = [];
    this.placeSigns.clear();
    this.postsNight = null;
    this.markers = new Map();
    this.leaving = false;
    this.beats = new Set();
    this.events.once('shutdown', () => this.endCamp());
    this.events.on('pause', this.interruptCamp, this);
    this.events.once('shutdown', () => this.events.off('pause', this.interruptCamp, this));
    this.naNoszach = !!this.rescue;
    if (this.rescue) this.events.once('shutdown', this.cancelRescue);
    this.toldPlace = null;
    this.localTown = null;
    this.askingTown = false;
    this.mapView = new MapRenderer(this, this.city);
    this.brod = new Brod(this,this.city);
    this.falls = new Wodospady(this,this.city);
    this.wielkieWodospady = WYGLAD_09 && !this.city.loch ? new WielkieWodospady(this, this.city) : undefined;
    if (TEST) (window as unknown as Record<string, unknown>).__wodospady = this.wielkieWodospady;
    // Zajęte budynki (src/przejete.ts): nigdy dom gracza ani hotel, w którym ma punkt wczytania.
    this.mapView.przejeteWyklucz = (b) => b === this.home
      || (!!this.odkrycia && this.city.odkrycia.query(b).size > 0)
      || (!!session.at && session.at.m === this.city.id && (() => { const d = this.city.entranceOf(b); return Math.hypot(d.x - session.at!.x, d.y - session.at!.y) < 8; })());
    if (TEST) (window as unknown as { __przejete?: unknown }).__przejete = { mapa: () => this.mapView.przejecia, dzien: dzienPrzejec, wyglad: wygladDomu };
    if (makietaWzgorz()) new MakietaWzgorz(this, this.city, () => [...((this.mapView as unknown as { chunks: Map<string, never> }).chunks.values())], () => this.player);
    this.naped.stop();
    piec.zwroc();
    this.stacje=new Stacje();
    this.rowerzysci=new Rowerzysci();
    this.obrazy=new Obrazy(this);
    this.widokStacji=new WidokWypozyczalni(this,this.city,(x,y)=>this.mapView.sniegW(x,y));
    this.stworyChibi = stworyChibi() ? new StworyChibi(this) : undefined;
    if (this.stworyChibi) { const sc = this.stworyChibi; this.events.once('shutdown', () => { sc.destroy(); if (this.stworyChibi === sc) this.stworyChibi = undefined; }); }
    this.ludzieChibi = ludzieChibi() ? new LudzieChibi(this, () => [this.player, ...((this.ludzik3d as { obrazy?: () => Phaser.GameObjects.GameObject[] } | undefined)?.obrazy?.() ?? [])]) : undefined;
    if (this.ludzieChibi) { const lc = this.ludzieChibi; this.events.once('shutdown', () => { lc.destroy(); if (this.ludzieChibi === lc) this.ludzieChibi = undefined; }); }
    this.ludzik3d = nowyBohater(this);
    if (this.ludzik3d) {
      const l = this.ludzik3d;
      this.events.once('shutdown', () => { l.destroy(); if (this.ludzik3d === l) this.ludzik3d = undefined; });
    }
    this.zabytki = new Zabytki(this, this.city, this.mapView);
    this.cudaWTerenie = WYGLAD_09 && !this.city.loch && this.city.id.startsWith('w:') ? new CudaWTerenie(this, this.city, this.mapView) : undefined;
    if (TEST) (window as unknown as Record<string, unknown>).__cudaWTerenie = this.cudaWTerenie;
    // Góry v2 (world maps with terrain): blur, fog, shrinking and parallax of what lies below, on the graphics card.
    this.kameraTerenu = !widok3dAktywny && this.city.terrain && !this.city.loch && !makietaWzgorz() && !demo.on && (!makieta || terenMakiety)
      ? new KameraTerenu(this, this.city.terrain, () => this.player, terenMakiety?.q) : undefined;
    this.gory = this.kameraTerenu?.relief ? null : GoryFiltr.make(this, this.city);
    this.mapView.onRipe = (q) => this.ripeCrop(q);
    this.mapView.onRipeGone = (im) => this.removePickup(im);
    this.zMapySasiada();
    this.explored = new Explored(this.city.loch ? undefined : this.city, (id) => session.fogs[id]);
    const inLublin = this.city.id === 'lublin';
    session.mapId = this.city.id;
    this.explored.load(this.city.loch ? undefined : inLublin ? session.fog : session.fogs[this.city.id]);
    // Where the map lies (sunrise/sunset for the fog's parchment); world maps are endless: their origin.
    const mid = this.city.toLatLon(this.city.width / 2, this.city.height / 2);
    this.fogView = new FogView(this, this.explored, Number.isFinite(mid.lat) && Number.isFinite(mid.lon) && Math.abs(mid.lat) <= 90 ? mid : this.city.toLatLon(0, 0));
    this.fogView.podZiemia = !!this.city.loch;
    this.vision = [];
    this.lastVision = { x: NaN, y: NaN, a: NaN };
    this.wzrokAt = -Infinity;
    this.mglaWidok = { x: NaN, y: NaN, w: 0, at: -Infinity, armaty: 0 };

    // Home: the nearest real house to the start point (hit it to go in).
    this.home = null;
    this.homeAt = { x: -1e6, y: -1e6 };
    if (inLublin && !makieta) this.setUpHome();
    makePlayerTexture(this, session.look, this.worn());
    this.wornKey = JSON.stringify(this.worn());
    // After a coach ride: at the station of the new map.
    const at = session.arrive ?? { x: session.startX, y: session.startY };
    session.arrive = null;
    this.travelling = false;
    // No enemies by home (or, in a town, by the station the coach stopped at).
    this.safeAt = inLublin ? { x: session.startX, y: session.startY } : { ...at };
    if (hdOn) {
      // The new detailed heroes (content/wyglad.ts): worn gear doesn't show on them.
      this.player = new Player(this, at.x, at.y, useHdHero(this, session.look.postac, session.name, session.look), 'me');
      fitHd(this.player);
    } else {
      this.player = new Player(this, at.x, at.y, PLAYER_TEX, 'me');
      // Taller frames (room for hair and hats): keep the feet where a 16×16 hero has them.
      this.player.setOrigin(0.5, (8 + LOOK_TOP) / LOOK_H);
    }
    // The 3D hero is on its way: the drawn one must not show first (Ludzik3D.update shows him back if it never comes).
    this.crossingOrigin = this.player.originY;
    this.player.structure = this.city.crossings?.at(at.level,at.x,at.y+FEET.dy,at.crossing);
    this.player.level = this.player.structure?.level ?? 0;
    this.ludzik3d?.ukryjNaStart(this.player);
    this.sladyStrzal = new SladyStrzal(this, slabeUrzadzenie());
    this.oprawa = new OprawaWalki(this, {
      rodzinny: () => trudnoscZWieku(session.age) === 0,
      smuga: () => this.ludzik3d?.smuga ?? [],
      bohater: () => ({ x: this.player.x, y: this.player.y, depth: this.player.depth }),
      kolory: () => kolorySmugi(gear.equip.bron),
      zatrzymajBohatera: (ms) => this.ludzik3d?.zamroz(ms),
      dzwiek: (id, g = 1) => { this.combatAudio.at(id as CombatSound, 0, () => !this.leaving, g); },
      odBohatera: (t) => !!t.fx.bohater,
    });
    this.magia = new MagiaZywiolow(this, {
      wrogowie: () => this.enemies,
      zabity: (e) => this.onEnemyKilled(e as Enemy),
      bohaterowie: () => [this.player, ...(((this.ludzik3d as { obrazy?: () => Phaser.GameObjects.GameObject[] } | undefined)?.obrazy?.() ?? []) as Phaser.GameObjects.Sprite[])],
      ciemno: () => this.city.loch ? 1 : Math.max(1 - (this.fogView?.daylight ?? 1), weather.kind === 'czysto' ? 0 : weather.cloud * 0.55),
    });
    if (TEST) (window as unknown as Record<string, unknown>).__magia = this.magia;
    const aid=bindHealing(this.player,text=>this.toast(text,1600),()=>this.emitHud(),
      ()=>!!this.healing&&!this.travelling&&!this.leaving&&!this.wHali&&!this.player.level&&this.scene.isVisible(),()=>this.sprawdzOddech(true));
    this.healing=(!this.city.loch || this.city.loch.astral || lochSesja.druzyna) ? aid : undefined; // także we wspólnym podziemiu drużyny
    this.celLuku = this.ostatnioTrafiony = undefined;
    const zapamietaj = (t: Trafienie) => { if (t.fx.bohater) this.ostatnioTrafiony = t.cel; };
    this.events.on('trafienie', zapamietaj);
    this.events.once('shutdown', () => this.events.off('trafienie', zapamietaj));
    this.slady = new SladyStop(this, (x,y) => this.kameraTerenu?.relief?.delta(x,y));
    this.dekoracje?.destroy();
    this.dekoracje = !this.city.loch ? new Dekoracje(this, this.city, this.mapView) : undefined;
    this.otoczenie?.destroy();
    this.otoczenie = new OdglosySwiata();
    this.events.once('shutdown', () => { this.otoczenie?.destroy(); this.otoczenie = undefined; });
    this.kamieniePolne = !this.city.loch && !demo.on ? new KamieniePolne(this, this.city) : undefined;
    if (!this.city.loch && !demo.on && !this.view3d) {
      this.karawany = new Karawany({
        scene:this, city:this.city, stations:this.wozy, pr:pracowniaChibi(this.textures), angles:CHIBI.katy,
        visible:(x,y)=>pointInPolygon(this.vision,x,y), clear:(x,y)=>this.freeFeet(x,y),
        fixed:()=>[...this.fixed.positions(), ...this.npcs.list, ...this.training.visibleNpcs()],
        people:()=>this.folk.naUlicy(),
      });
      this.events.once('shutdown', () => { this.karawany?.destroy(); this.karawany=undefined; });
    }
    this.herds = !this.city.loch && this.city.terrain ? new StadaGorskie(this,this.city) : undefined;
    this.ptaki = !this.city.loch ? new Ptaki(this, this.city, () => (this.fogView?.daylight ?? 1) > 0.25) : undefined;
    if (this.ptaki) {
      const splosz = () => this.ptaki?.sploszWokol(this.player.x, this.player.y, 90);
      this.events.on('trafienie', splosz);
      this.events.once('shutdown', () => this.events.off('trafienie', splosz));
    }
    this.trawaPrzod = WYGLAD_09 && !this.city.loch ? new TrawaPrzod(this, this.city, { pora: (x, y) => this.mapView.poraW(x, y), snieg: (x, y) => this.mapView.sniegW(x, y), szron: () => this.mapView.szronTeraz() }) : undefined;
    this.ruch = new DynamikaRuchu(this, {
      kurz: (x, y, kat, sila) => { if (this.mapView.sniegW(x,y) < PELNY_SNIEG) this.oprawa?.kurz(x, y, kat, sila, KOLOR_KURZU[this.city.surfaceAt(x, y)]); },
      kameraWolna: () => !this.loch && !artilleryTransit.active,
    });
    if (this.ludzik3d) this.ludzik3d.onKrok = () => {
      const p = this.player, v = Math.hypot(p.vel.x, p.vel.y);
      if (v < p.speed * 0.3) return;
      const pod = p.level ? "asfalt" : this.city.surfaceAt(p.x, p.y);
      this.combatAudio.at(DZWIEK_KROKU[pod], 0, () => !this.leaving && !p.isDead);
      if (p.level) return;
      const snow = this.mapView.sniegW(p.x, p.y);
      this.slady?.krok(p.x, p.y, p.vel.x, p.vel.y, pod, snow, this.kameraTerenu?.quarter ?? 0, this.mapView.poraW(p.x,p.y));
      // A running step kicks up a little dust on soft ground.
      if (snow < PELNY_SNIEG && pod !== 'brod' && pod !== 'asfalt' && v > p.speed * 0.8) this.oprawa?.kurz(p.x, p.y + 3, Math.atan2(-p.vel.y, -p.vel.x), 0.35, KOLOR_KURZU[pod]);
    };
    this.player.poRanie=()=>this.akcjaPojazdu(true);
    this.player.hp = session.hp;
    Slime.tempo = session.level.tempo;
    this.czasNpc = -Infinity;
    this.npcs = new Npcs(this, this.city, today());
    this.etapy?.destroy();
    this.etapy = new Etapy({
      scene: this,
      city: this.city,
      player: this.player,
      interactionObstacles: () => [...(this.fixed?.positions() ?? []), ...(this.npcs?.list ?? []), ...(this.prolog?.interactionTargets() ?? []), ...(this.nabor?.interactionTargets() ?? []), ...(this.folk?.interactionPeople() ?? []), ...(this.training?.visibleNpcs() ?? [])],
      dialog: (r) => this.dialog(r),
      toast: (t, ms) => this.toast(t, ms),
      stageDone: (rm, said) => this.completeStage(rm, said),
      stageBack: (rm) => this.stageBack(rm),
      hurtStory: () => {
        if (this.player.ochronaM || loadingGame()) return;
        // One heart (2 halves), never the last one.
        this.player.hp = Math.max(Math.min(2, this.player.hp), this.player.hp - 2);
        this.emitHud();
      },
      pay: (n) => {
        if (session.coins < n) return false;
        spend(n);
        this.emitHud();
        return true;
      },
      talkMission: (rm) => this.openMissionDialog(rm, undefined, true),
      lochy: () => this.lochy,
    });
    this.orchards = new Orchards(this, this.city, (x, y) => !!this.demoRun || this.mapView.korony.sezon(x, y));
    this.zloza = new Zloza(this, this.city, (x,y)=>this.mapView.sniegW(x,y));
    this.forest = new Forest(
      this,
      this.city,
      (sp) => {
        const what = sp.veg ?? 'grzyb';
        // Vegetables are picked with a swing (a bar fills up), not by walking over them.
        if (sp.veg) return this.add.image(sp.x, sp.y, GOODS_TEX[what]).setScale(artScale(GOODS_TEX[what])).setDepth(sp.y - 8);
        const img = this.add.image(sp.x, sp.y, GOODS_TEX[what]).setScale(artScale(GOODS_TEX[what])).setDepth(sp.y - 8);
        img.setData('kind', `fruit:${what}`);
        img.setData('spot', sp.id);
        this.pickups.push(img);
        return img;
      },
      (img) => this.removePickup(img),
    );
    this.fixed = new FixedNpcs(this, this.city, {
      dialog: (req) => this.dialog(req),
      toast: (t, ms) => this.toast(t, ms),
      riddle: (title, intro, z, exp, seed, after, opts) => this.askRiddle(title, intro, z, exp, seed, after, opts),
      questsFull: () => this.questsFull(),
      storyOn: () => !this.sprawa?.blokujeCien && this.story?.askLabel() != null,
      storyExpert: (title, text, later) => this.story.expert(title, text, later),
      hud: () => this.emitHud(),
      gainExp: (n) => {
        session.exp += inneExp(n);
        this.emitHud();
      },
      save: () => this.save(),
      trees: (x, y, r) => this.orchards.treesNear(x, y, r),
    });

    this.elzet?.destroy();
    this.elzet = this.city.id === 'lublin' && live() && !demo.on && !this.city.loch ? new Elzet({
      scene: this, city: this.city, player: this.player,
      dialog: (req) => this.dialog(req),
      toast: (t, ms) => this.toast(t, ms),
      spawn: (x, y, kind) => this.spawnEnemy(x, y, undefined, kind),
      usun: (e) => {
        this.wilki.get(e)?.destroy();
        this.wilki.delete(e);
        this.enemies = this.enemies.filter((q) => q !== e);
        e.destroy();
      },
      hurt: (from, polowki, fizyczne) => this.wilkHost().hurt(from, polowki, fizyczne),
      sciana: (x, y) => this.city.isBlocked(x, y) || this.landmarks.blocked(x, y),
      widac: (x, y) => pointInPolygon(this.vision, x, y),
      save: () => this.save(),
      hud: () => this.emitHud(),
      lup: (x, y, l) => this.lupZPanelu(x, y, l),
    }) : undefined;
    { const ez = this.elzet; this.events.once('shutdown', () => ez?.destroy()); }

    this.folk = new Townsfolk(this, this.city);
    this.slonceAt = 0;
    this.noc = this.city.loch || makieta || demo.on ? undefined : new Noc(this, this.city, this.mapView);
    if (this.noc) this.noc.wiaty = this.widokStacji;
    this.poraDnia();
    this.folk.wet = isWet;
    // A newsboy always stands on the square in front of Targi Lublin, where new characters start after the demo
    // (owner, 12 Oct 2026). The demo places its own there after waking up.
    if (this.city.id === 'lublin' && !demo.on) {
      const g = this.city.fromLatLon(JAWA.gazeciarz.lat, JAWA.gazeciarz.lon);
      this.folk.newsboyAt(g.x, g.y);
    }
    this.weatherFx = new WeatherFx(this);
    this.weatherFx.podZiemia = !!this.city.loch;
    this.magicG = this.add.graphics().setDepth(1_030_000);
    this.watchWeather();
    this.bubbles = [];
    this.harvests = [];
    this.folkQuest = null;
    this.noHurtUntil = 0;
    this.protectUntil = this.schodzenieDoLochu && !this.ochronaPoZejsciu() ? 0 : -1;
    this.schodzenieDoLochu = false;
    this.challenge = null;
    this.duelHp = null;
    this.duelCarry = 0;
    this.storyPlace = null;
    this.story = new Story(this, this.city, {
      player: this.player,
      dialog: (req) => this.dialog(req),
      toast: (t, ms) => this.toast(t, ms),
      save: () => this.save(),
      hud: () => this.emitHud(),
      visible: (x, y) => pointInPolygon(this.vision, x, y),
      spawnDragon: (x, y) => {
        return this.spawnEnemy(x, y, undefined, 'smok');
      },
      scare: (x, y) => {
        for (const e of this.enemies) {
          if (e.isDead || e.kindId === 'smok' || Math.hypot(e.x - x, e.y - y) > 320) continue;
          e.fleeUntil = this.time.now + 7000;
          e.chasing = false;
        }
      },
      nearestGang: (x, y, maxPx) => this.streets.nearestGang(x, y, maxPx),
      gangSpot: (x, y, m, kind) => this.streets.gangSpot(x, y, m, kind),
      placeGang: (id, x, y, kind) => this.streets.placeGang(id, x, y, kind),
      questSpot: (x, y) => this.questSpot(x, y),
    });

    // Missions: gold roofs and "!" over their doors.
    // Story and admin missions are written for Lublin's addresses.
    const { missions, missing } = inLublin ? resolveMissions(this.city) : { missions: [], missing: [] as string[] };
    this.missions = [];
    for (const rm of missions) this.addMission(rm, true);
    // Missions that came late from the server (slow phone/network): added when they arrive.
    if (inLublin) {
      const pozne = () => {
        if (!this.sys.isActive() && !this.sys.isPaused()) return;
        const mam = new Set(this.missions.map((x) => x.m.id));
        for (const rm of resolveMissions(this.city).missions) if (!mam.has(rm.m.id)) this.addMission(rm, true);
        this.refreshMarkers();
      };
      window.addEventListener('exp-tresc', pozne);
      this.events.once('shutdown', () => window.removeEventListener('exp-tresc', pozne));
    }
    // Random missions taken earlier (churches, offices, police) and not finished.
    for (const m of Object.values(session.gen)) {
      if (isWithdrawnCityQuest(m.id)) continue;
      if (m.scenariusz) {
        if (!surfaceBindingMatches(m.scenariusz.mapId, this.city.id, m.scenariusz.anchors) || !['active', 'goal'].includes(missionState(m))) continue;
        const door = resolvePlace(this.city, m.scenariusz.anchors[0]);
        if (door) this.addMission({ m, door, target: stageTarget(this.city, m, door) }, false);
        continue;
      }
      // A newsboy's errand: remembered where it was given (newsboys walk around).
      if (m.placeId?.startsWith('gazeta:')) {
        const parts = m.placeId.split(':'), mapa = parts.slice(1, -2).join(':');
        const at = { x: Number(parts[parts.length - 2]), y: Number(parts[parts.length - 1]) };
        const door = mapa === this.city.id ? at : naTeMape(this.city, mapa, at);
        if (door && ['active', 'goal'].includes(missionState(m))) {
          this.addMission({ m, door, target: stageTarget(this.city, m, door) }, false);
        }
        continue;
      }
      const place = this.city.places.find((p) => p.id === m.placeId);
      // World maps bring their places with the tiles: keep where the giver stands, wherever this scene starts.
      const swiat = !place && !m.dawca && /^(w:[^/]+)\/[^:]+:(-?\d+):(-?\d+)/.exec(m.placeId ?? '');
      const dom = swiat && naTeMape(this.city, swiat[1], { x: Number(swiat[2]) * this.city.unitPx, y: Number(swiat[3]) * this.city.unitPx });
      if (swiat && dom) m.dawca = { ...this.city.toLatLon(dom.x, dom.y), mapId: swiat[1] };
      if (place) {
        const door = { ...place.door, building: place.building ?? undefined };
        this.addMission({ m, door, target: stageTarget(this.city, m, door) }, false);
      } else if (m.dawca && surfaceBindingMatches(m.dawca.mapId, this.city.id, [m.dawca])) {
        const door = resolvePlace(this.city, m.dawca);
        if (door) this.addMission({ m, door, target: stageTarget(this.city, m, door) }, false);
      }
    }
    this.refreshMarkers();
    const epoch = ++this.cityQuestEpoch;
    this.cityQuestPlanning = false;
    this.events.once('shutdown', () => { if (this.cityQuestEpoch === epoch) this.cityQuestEpoch++; });
    if (CITY_SCENARIOS.length) {
      this.time.delayedCall(1500, () => void this.refreshCityMissions(epoch));
      this.time.addEvent({ delay: 15000, loop: true, callback: () => void this.refreshCityMissions(epoch) });
    }

    // Shops and schools: coloured roofs and signs (under the fog, so they
    // are discovered by exploring).
    // A tiled index has the door but only an empty footprint until its neighbours arrive.
    const waiting = new Set<CityPlace>();
    const showSign = (p: CityPlace) => {
      const {x,y} = p.door;
      if (!this.city.ready({x0:x-32,y0:y-32,x1:x+32,y1:y+32})) {
        waiting.add(p);
        return;
      }
      waiting.delete(p);
      const post = this.signPost(p);
      if (post) this.farObjects.dodaj(post);
      else {
        const look = PLACE_LOOK[p.kind];
        const sign = look.sign === TEX.tent && this.textures.exists(TEX.signCamp) ? TEX.signCamp : look.sign;
        const at = this.signSpot(p);
        const img = this.add.image(at.x, at.y, sign).setScale(artScale(sign)).setDepth(900_000);
        this.farObjects.dodaj([img, this.signGlow(img)]);
      }
    };
    const offSigns = this.city.onTile(box => {
      for (const p of waiting) {
        const {x,y} = p.door;
        if (x >= box.x0-32 && x <= box.x1+32 && y >= box.y0-32 && y <= box.y1+32) showSign(p);
      }
    });
    this.events.once('shutdown', () => offSigns());
    const showPlace = (p: CityPlace) => {
      this.cudaWTerenie?.odsun(p.door);
      const look = PLACE_LOOK[p.kind];
      if ((p.kind === 'school' && !przedszkole(p)) || p.kind === 'university') {
        const at = this.signSpot(p);
        for (let i = 0; i < 3; i++) {
          const star = this.add.image(at.x + (i - 1)*5, at.y - 13, TEX.star).setDisplaySize(5,5).setDepth(900001);
          star.setData('schoolPlace', p).setData('schoolStar', i).setAlpha(i < this.schoolStars(p) ? 1 : 0);
          this.farObjects.dodaj([star]);
        }
      }
      if (p.building && !this.mapView.highlight.has(p.building)) this.mapView.highlight.set(p.building, { roof: look.roof, wall: look.wall });
      if (p.kind === 'station') this.stationVehicles(p);
      else if (p.kind === 'port') this.portLook(p);
      else if (p.kind === 'merchant' && WYGLAD_09) this.merchantStalls(p);
      else showSign(p);
    };
    for (const p of this.city.places) showPlace(p);
    // City boards with the city's map (split-map, scripts/tablice): opened like a door (AKCJA/E/click/a swing).
    for (const t of this.city.tablice) this.postawTablice(t);
    this.miastoTablic = null;
    this.szukajMiastaOd = 0;
    this.applySkill();

    this.training = new Training(this, this.city);
    this.landmarks = new Landmarks(this, this.city);
    this.shots = [];
    this.aimLine = this.add.graphics().setDepth(1_050_000);
    this.glow = this.add.graphics().setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    for (let r = 26; r > 4; r -= 4) {
      this.glow.fillStyle(0xfff3a0, 0.07);
      this.glow.fillCircle(0, 0, r);
    }
    this.lastBolt = 0;
    // Monster gangs: territories away from places (and from home), a boss at the end.
    const avoid = this.city.places.map((p) => p.door);
    if (inLublin) avoid.push({ x: session.startX, y: session.startY });
    // World maps: places arrive with their tiles (gangs keep away from them too).
    const offPlaces = this.city.onPlaces((list) => {
      for (const p of list) {
        showPlace(p);
        avoid.push(p.door);
      }
    });
    this.events.once('shutdown', () => offPlaces());
    // Dragons in the wild (content/smoki.ts SMOKI_NA_MAPIE): by the ground, rarely, outside the centre.
    // Smoki wyłączone na razie (content/smoki.ts SMOKI_WLACZONE).
    this.smokiNaMapie = demo.on || !SMOKI_WLACZONE ? undefined : new SmokiNaMapie({
      city: this.city,
      home: inLublin ? { x: session.startX, y: session.startY } : null,
      spawn: (x, y, g) => this.spawnDragon(x, y, g),
      despawn: (d) => {
        const e = d as Enemy;
        this.dragons.get(e)?.destroy();
        this.dragons.delete(e);
        this.enemies = this.enemies.filter((q) => q !== e);
        e.destroy();
      },
      odblokowane: () => poziomPostaci(session.exp) >= SMOKI_NA_MAPIE.odPoziomu && (session.story.st === 'smok' || session.story.st === 'koniec'),
      scene: this,
      toast: (t, ms) => this.toast(t, ms),
      zebrany: (id) => !!session.flagi[ODLAMKI_SMOK.klucz(id)],
    });
    // Smoki-sąsiedzi przy Złożach Pierwotnych (content/odlamki.ts): ukryte wyłącznikiem ZLOZA_WLACZONE.
    this.zlozaPierwotne?.destroy();
    this.zlozaPierwotne = demo.on ? undefined : new ZlozaPierwotne({
      scene: this, city: this.city, smoki: () => this.smokiNaMapie, player: () => this.player,
      dialog: (r) => this.dialog(r), save: () => this.save(true),
      chochliki: (x, y, ile) => {
        for (let i = 0; i < ile; i++) {
          const a = (i / ile) * Math.PI * 2, at = this.city.freeNear(x + Math.cos(a) * 18, y + Math.sin(a) * 14);
          const e = this.spawnEnemy(at.x, at.y, undefined, 'glut');
          e.chasing = true;
        }
      },
      znaMelodie: () => session.story.title === HISTORIA.tytulBrat,
      melodia: async () => {
        this.scene.pause();
        await playMelody(MELODIA.nut[session.level === TRUDNOSCI[0] ? 0 : 2] ?? 4);
        this.scene.resume();
        consumeAttack();
        return true;
      },
    });
    if (TEST) (window as unknown as { __odlamki?: unknown }).__odlamki = { lista: ODLAMKI, zloza: this.zlozaPierwotne, smoki: this.smokiNaMapie };
    (window as unknown as { __smok?: (g: GatunekId) => void }).__smok = (g) => {
      if (!SMOKI_WLACZONE) return this.toast('🐉 Smoki są na razie wyłączone.');
      const a = Math.random() * Math.PI * 2;
      this.spawnDragon(this.player.x + Math.cos(a) * 70, this.player.y + Math.sin(a) * 50, g);
    };
    this.kolejkaSpotkania=undefined;
    this.uruchomFale();
    this.streets = new StreetEnemies(
      this,
      this.city,
      avoid,
      (sp, g) => {
        const e = this.spawnEnemy(sp.x, sp.y, undefined, sp.kind, true);
        e.ambient = true;
        // They stand at their spot; they only come out when they see the hero.
        e.lider = g.boss === 'out' && sp.kind === g.kind.herszt;
        e.roam = e.lider ? 40 : 12;
        e.leash = { x: g.x, y: g.y, r: g.r };
        if (sp.berserk) e.makeBerserk(BERSERKER.zycie, BERSERKER.auraKolor, BERSERKER.mrugMs, BERSERKER.predkosc);
        return e;
      },
      (u) => {
        const e = u as Enemy;
        if (!e.active || e.isDead) return true;
        if (e.chasing) return false;
        this.enemies = this.enemies.filter((x) => x !== e);
        e.destroy();
        return true;
      },
      session.level.potwory,
      session.nonce,
      {
        przyNpc: this.omijajPrzyTworzeniu,
        przyStalym: this.przyStalym,
        ...this.obslugaPierwszej(),
        stan: (_g, text) => this.toast(`⚔ ${text}`, 2500),
        heroLevel: () => poziomPostaci(session.exp),
        pora: () => ({ mokro: isWet() }),
        bossOut: (g) => this.toast(`⚠ Cały gang pokonany – wychodzi ${ENEMY_KINDS[g.kind.herszt].name.toLowerCase()}!`, 3000),
        cleared: (g) => {
          const k=kluczSpotkania('ulica',mapaZKlucza(this.city,g.id),bezMapy(g.id));
          if(g.grupa && !this.completeEncounter(k)) return;
          const exp=g.grupa ? wyplata({k,kind:'!final',i:0,ile:1},session.exp,()=>0).suma : extraExp(g.kind.nagroda.exp,'gang',g.kind.nazwa);
          const coins = luckyCoins(g.kind.nagroda.monety);
          earn(coins);
          session.exp += exp;
          session.stats.gangs = (session.stats.gangs ?? 0) + 1;
          this.emitHud();
          this.toast(tx(`🏆 ${g.kind.nazwa} ${g.kind.zenska ? 'rozbita' : 'rozbity'}! +${coins} monet, +${exp} EXP.`,
            `🏆 Group defeated! +${coins} coins, +${exp} EXP.`), 3000);
        },
      },
    );

    this.streets.slabe = live();
    this.spotkania = !this.noc ? undefined : new SpotkaniaNocne({
      city: this.city,
      bezpieczne: (x,y) => this.omijajPrzyTworzeniu(x, y) || Math.hypot(x-this.safeAt.x,y-this.safeAt.y) < (HOME_SAFE_M+10)*PX_PER_M
        || this.city.places.some(p => Math.abs(p.door.x-x)<80 && Math.hypot(p.door.x-x,p.door.y-y)<(p.kind==='hospital'?36:7)*PX_PER_M)
        || this.mapView.korony.blocked(x,y),
      stworz: ({ x,y,kind,patrol,id }) => {
        const e = this.spawnEnemy(x,y,undefined,kind,true);
        e.setData('nightSlot',id);
        const r = (kind === 'duch' ? 28 : 55)*PX_PER_M;
        e.lowiskoHome = {x,y,r,patrol};
        e.leash = {x,y,r};
        e.roam = 18;
        return e;
      },
      walczy: e => e.chasing || !!this.wilki.get(e)?.inCombat || e.pursuitUntil > this.time.now,
      usun: e => {
        this.wilki.get(e)?.destroy();
        this.wilki.delete(e);
        this.enemies = this.enemies.filter(q=>q!==e);
        e.destroy();
      },
    });

    // Łowiska test pilot (?lowiska=1): isolated from everything above – its own class.
    this.wilki.forEach((ai) => ai.destroy());
    this.wilki.clear();
    this.atakiWrecz = this.atakiDystans = 0;
    this.spowolnienieDo = 0;
    this.lowiska?.destroy();
    this.lowiska = lowiska()
      ? new Lowiska(
          this,
          this.city,
          avoid,
          (sp, p) => {
            const e = this.spawnEnemy(sp.x, sp.y, undefined, sp.kind, true);
            e.lowisko = true;
            e.lider = !!(p.szef || p.warstwa === 'rdzen') && p.spots?.[0] === sp;
            // Settlements (src/siedliska): stronger residents in big camps, some berserkers – same bestiary, EXP and loot.
            if (sp.moc && sp.moc !== 1) { e.power = (e.power ?? 1) * sp.moc; e.hp = Math.max(1, Math.round(e.hp * sp.moc)); }
            if (sp.berserk) e.makeBerserk(BERSERKER.zycie * (sp.moc ?? 1), BERSERKER.auraKolor, BERSERKER.mrugMs, BERSERKER.predkosc);
            e.lowiskoHome = { x: p.x, y: p.y, r: p.r };
            if (sp.nagroda && sp.nagroda > 1) e.setData('nagroda', sp.nagroda);
            e.roam = 20;
            return e;
          },
          (u) => {
            const e = u as Enemy;
            if (!e.active || e.isDead) return true;
            if (e.chasing) return false;
            this.wilki.get(e)?.destroy();
            this.wilki.delete(e);
            this.enemies = this.enemies.filter((x) => x !== e);
            e.destroy();
            return true;
          },
          () => this.lowiskaCzasS,
          (t) => this.toast(t, 2600),
          this.omijajPrzyTworzeniu,
        )
      : null;
    // Atlas łowisk, etap 1: scenki przy drodze – trop widoczny z trasy, mała grupa + elitka, finał przy rekwizycie.
    this.scenki?.destroy();
    this.scenki = live() && !demo.on && !this.city.loch && new URLSearchParams(location.search).get('scenki') !== '0'
      ? new Scenki(this, this.city, {
          nonce: session.nonce,
          ...this.obslugaPierwszej(),
          przyNpc: this.omijajPrzyTworzeniu,
          omijaj: (x, y) => this.przyNpc(x, y) || this.city.places.some((q) => Math.abs(q.door.x - x) < 35 * PX_PER_M && Math.abs(q.door.y - y) < 35 * PX_PER_M && Math.hypot(q.door.x - x, q.door.y - y) < 35 * PX_PER_M)
            || Math.hypot(x - this.safeAt.x, y - this.safeAt.y) < (HOME_SAFE_M + 20) * PX_PER_M,
          spawn: (kind, x, y, home, _elita, id) => {
            const e = this.spawnEnemy(x, y, undefined, kind, true);
            e.scenka = id;
            e.lowiskoHome = home;
            e.leash = { x: home.x, y: home.y, r: home.r };
            e.roam = 10;
            return e;
          },
          despawn: (u) => {
            const e = u as Enemy;
            if (!e.active || e.isDead) return true;
            if (e.chasing || this.wilki.get(e)?.inCombat) return false;
            this.wilki.get(e)?.destroy();
            this.wilki.delete(e);
            this.enemies = this.enemies.filter((x) => x !== e);
            e.destroy();
            return true;
          },
          toast: (t, ms) => this.toast(t, ms),
          nagroda: (sc) => this.nagrodaScenki(sc),
        })
      : undefined;
    if (TEST) (window as unknown as Record<string, unknown>).__scenki = this.scenki;
    // Atlas, etap 3b: trop okazowy przy części łowisk – wybór „zwykłe łowisko / trop okazowy”.
    this.tropOkazowy?.destroy();
    this.tropOkazowy = this.lowiska && !demo.on && !this.city.loch
      ? new TropOkazowy(this, this.city, {
          lowiska: () => this.lowiska?.lowiska ?? [],
          okazDla: (l) => this.lowiska!.okazDla(l),
          spawn: (kind, x, y, home) => {
            if (this.omijajPrzyTworzeniu(x, y)) return null;
            const e = this.spawnEnemy(x, y, undefined, kind, true);
            e.lowiskoHome = home;
            e.leash = { x: home.x, y: home.y, r: home.r * 2 };
            e.roam = 12;
            return e;
          },
          despawn: (u) => {
            const e = u as Enemy;
            if (!e.active || e.isDead) return true;
            if (e.chasing || this.wilki.get(e)?.inCombat) return false;
            this.wilki.get(e)?.destroy();
            this.wilki.delete(e);
            this.enemies = this.enemies.filter((x) => x !== e);
            e.destroy();
            return true;
          },
          toast: (t, ms) => this.toast(t, ms),
          dialog: (title, text, buttons, wybor) => this.dialog({ title, text, buttons, onChoose: wybor }),
          prowadz: (c) => this.prowadzDo(c ? { nazwa: c.nazwa, ...this.city.toLatLon(c.x, c.y), rodzaj: 'cel', km: 0 } : null, true),
        })
      : undefined;
    if (TEST) (window as unknown as Record<string, unknown>).__tropOkazowy = this.tropOkazowy;
    // Atlas, etap 4: legendy (Borowy, Baba Wodna, Południca, Licho) – rzadkie spotkania w Polsce.
    this.legendy?.destroy();
    this.klatwa = null;
    ikonaKlatwy(null);
    this.legendy = this.lowiska && !demo.on && !this.city.loch
      ? new Legendy(this, this.city, {
          lowiska: () => this.lowiska?.lowiska ?? [],
          biom: (p) => this.lowiska!.biom(p),
          spawn: (kind, x, y, home) => {
            if (this.omijajPrzyTworzeniu(x, y)) return null;
            const e = this.spawnEnemy(x, y, undefined, kind, true);
            e.lowiskoHome = home;
            e.leash = { x: home.x, y: home.y, r: home.r * 1.5 };
            e.roam = 6;
            return e;
          },
          despawn: (u, sila) => {
            const e = u as unknown as Enemy;
            if (!e.active || e.isDead) return true;
            if (!sila && (e.chasing || this.wilki.get(e)?.inCombat)) return false;
            this.wilki.get(e)?.destroy();
            this.wilki.delete(e);
            this.enemies = this.enemies.filter((x) => x !== e);
            e.destroy();
            return true;
          },
          toast: (t, ms) => this.toast(t, ms),
          dialog: (title, text, buttons, wybor) => this.dialog({ title, text, buttons, onChoose: wybor }),
          prowadz: (c) => this.prowadzDo(c ? { nazwa: c.nazwa, ...this.city.toLatLon(c.x, c.y), rodzaj: 'cel', km: 0 } : null, true),
          nagroda: (exp, zloto, trofeum) => {
            earn(luckyCoins(zloto));
            session.exp += exp;
            this.zapisSpotkania();
            addFruit(trofeum as never);
            session.stats.legendy = (session.stats.legendy ?? 0) + 1;
            this.emitHud();
          },
          czynnosc: (id, x, y, ms, koniec) => this.startCzynnosc({ id, x, y, barY: y - 14, ms, koniec }),
          monety: () => session.coins,
          zaplac: (n) => { if (session.coins < n) return false; spend(n); this.emitHud(); return true; },
          klatwa: (typ, ms, sila) => this.rzucKlatwe(typ, ms, sila),
        })
      : undefined;
    if (TEST) (window as unknown as Record<string, unknown>).__legendy = this.legendy;
    if (TEST) (window as unknown as Record<string, unknown>).__glebia = { wyrwaDomu, poziomSzybu, poziomyGlebi };
    // Siedliska (obozy z palisadą) planuje to samo co łowiska – na tej samej siatce komórek, ale jako część mapy.
    if (this.lowiska) this.lowiska.obozy = siedliska() && !this.city.loch && !demo.on;
    this.widokSiedlisk = this.lowiska?.obozy ? new WidokSiedlisk(this, this.city) : null;
    this.drogowskazy?.destroy();
    this.drogowskazy = this.lowiska?.obozy && new URLSearchParams(location.search).get('drogowskazy') !== '0'
      ? new Drogowskazy(this, this.city, this.lowiska, { widac: (x, y) => pointInPolygon(this.vision, x, y) })
      : null;
    this.kamienie?.destroy();
    this.kamienie = !this.city.loch && !demo.on && new URLSearchParams(location.search).get('kamienie') !== '0'
      ? new KamienieMilowe(this, this.city, { widac: (x, y) => pointInPolygon(this.vision, x, y) })
      : null;
    if (this.widokSiedlisk) {
      const naSiedlisko = (sd: Siedlisko) => {
        this.streets.usunPrzySiedlisku(sd.x, sd.y, (sd.ramka.x1 - sd.ramka.x0) / 2 + 60 * PX_PER_M);
        this.jaskiniaSiedliska(sd);
      };
      this.city.siedliskaSluchacze.add(naSiedlisko);
      this.events.once('shutdown', () => this.city.siedliskaSluchacze.delete(naSiedlisko));
      // Settlements already on this (cached) map from an earlier scene.
      for (const sd of this.city.siedliska) naSiedlisko(sd);
    }

    this.listyAreny = [];
    if (!demo.on) api.arenaListy(session.token).then((l) => { this.listyAreny = Array.isArray(l) ? l : []; }).catch(() => {});

    // Fixed enemy spots.
    for (const w of inLublin ? WROGOWIE : []) {
      const p = resolvePlace(this.city, w.miejsce);
      if (!p) {
        missing.push(typeof w.miejsce === 'string' ? w.miejsce : JSON.stringify(w.miejsce));
        continue;
      }
      this.spawnGroup(p, w.ile, undefined, w.wrog);
    }
    if (missing.length) console.warn('Nie znaleziono na mapie:', missing);
    this.registry.set('missing', missing);

    // Dungeons (content/lochy.ts): entrances on the surface, or – underground – the maze, its monsters and chest.
    this.lochy?.destroy();
    this.lochy = live() && !demo.on && !this.city.loch ? new LochyWejscia(this, this.city, this.mapView, () => 1 - Math.max(0, Math.min(1, this.fogView?.daylight ?? 1))) : undefined;
    if (this.lochy) { this.lochy.zajete = () => this.mapView.przejecia?.lista() ?? []; this.lochy.dzien = dzienPrzejec(); }
    if (this.widokSiedlisk) for (const sd of this.city.siedliska) this.jaskiniaSiedliska(sd);
    // Forty osadnicze (atlas, etap 6): planowane przy bohaterze, palisada jako siedlisko, warta jako grupy łowisk.
    this.forty = this.lowiska?.obozy && new URLSearchParams(location.search).get('forty') !== '0'
      ? new Forty(this, this.city, this.lowiska, {
          dom: () => (this.city.id === 'lublin' ? { x: session.startX, y: session.startY } : null),
          toast: (t, ms) => this.toast(t, ms),
          nagroda: (zloto, exp, x, y) => { earn(luckyCoins(zloto)); session.exp += exp; this.zapisSpotkania(); this.emitHud(); void x; void y; },
          lochy: () => this.lochy ?? null,
          naMur: (f) => this.wejdzNaMur(f),
          wyklucz: (b) => this.mapView.przejeteWyklucz?.(b) ?? false,
          rozmowa: (req) => this.dialog(req),
        })
      : undefined;
    if (this.lowiska) this.lowiska.forty = this.forty ?? null;
    if (TEST) (window as unknown as Record<string, unknown>).__forty = this.forty;
    this.loch?.destroy();
    this.loch = this.city.loch
      ? new LochWnetrze({
          scene: this,
          wyjdz: () => {
            if (this.loch?.zostalo === 0 && !this.player.isDead && this.scene.isActive()) this.wyjdzZLochu();
          },
          uciekaj: () => this.uciekajZLochu(),
          nonce: session.nonce,
          progress: session.story.prolog?.dungeon?.id === this.city.id ? session.story.prolog.dungeon
            : this.lochMisji() ? { killed: [], chest: this.lochMisjiOtwarty() } : undefined,
          nazwa: this.lochMisji()?.nazwa ?? kopalniaStalaMapy(this.city.id),
          straznik: this.lochMisji()?.straznik,
          toast: (t, ms) => this.toast(t, ms),
          spawn: (x, y, kind, home) => {
            const e = this.spawnEnemy(x, y, undefined, kind);
            e.lowiskoHome = home;
            e.roam = 6;
            return e;
          },
        }, this.city)
      : undefined;
    if(!this.city.loch?.astral)this.grzybyJaskini();
    this.prolog?.destroy();
    this.prolog = PROLOG_WLACZONY && live() && !demo.on ? new PrologRekruta({
      scene: this, city: this.city, player: this.player, mapName: mapName(this.city.id),
      entrances: () => this.lochy, dungeon: () => this.loch,
      dialog: d => this.dialog(d), /* one dialog style for every talk (report #19) */ toast: (t,ms) => this.toast(t,ms),
      hud: () => this.emitHud(), refresh: () => this.refreshLook(),
      ready: () => !this.witam && !this.travelling && !this.scene.isPaused() && this.firstViewReady(),
      save: () => { this.keepFog(); session.tu = this.miejsceZapisu(); return saveNow(this.player.hp); },
      spawn: (x,y) => this.spawnEnemy(x,y,PROLOG_ID,'glut'),
      earn: (n) => { earn(n); this.emitHud(); },
      nextSteps: () => this.krokiPoProlog(),
      guide: (to) => this.prowadzDo(to ? { nazwa: to.nazwa, ...this.city.toLatLon(to.x, to.y), rodzaj: 'cel', km: 0 } : null),
    }) : undefined;
    if (this.city.loch?.tutorial && this.loch) for (const e of this.enemies) {
      if (this.loch.contains(e)) { e.hp = Math.max(2, meleeDamage()*2) * e.mnoznikHp; e.power = .5; e.temp = true; }
    }
    const prolog = this.prolog;
    this.events.once('shutdown', () => prolog?.destroy());
    this.nabor?.destroy();
    this.nabor = naborWlaczony() && live() && !demo.on ? new NaborStrazy({
      scene: this, city: this.city, player: this.player, mapName: mapName(this.city.id),
      lochy: () => this.lochy,
      dialog: (d) => this.dialog(d), toast: (t, ms) => this.toast(t, ms),
      hud: () => this.emitHud(), refresh: () => this.refreshLook(),
      ready: () => !this.witam && !this.travelling && !this.scene.isPaused() && this.firstViewReady(),
      save: () => { this.keepFog(); session.tu = this.miejsceZapisu(); return saveNow(this.player.hp); },
      spawn: (x, y) => this.spawnEnemy(x, y, undefined, 'wojownik'),
      usun: (e) => { this.wilki.get(e)?.destroy(); this.wilki.delete(e); this.enemies = this.enemies.filter((q) => q !== e); e.destroy(); },
      shotRange: () => this.shotRange('luk'),
      zran: (od, mn) => {
        const pending = this.damageCarry + poPancerzu(mn * session.level.obrazenia, defense(), true, ochronaEliksiru());
        const dmg = Math.floor(pending);
        if (!this.player.hurt(new Phaser.Math.Vector2(od.x, od.y), this.time.now, dmg)) return false;
        this.damageCarry = pending - dmg;
        this.emitHud();
        return true;
      },
      kryptaOtwarta: () => !!session.questResults[NABOR_KRYPTA]?.choices?.[lochKlucz(0)],
    }) : undefined;
    { const nb = this.nabor; this.events.once('shutdown', () => nb?.destroy()); }
    this.sprawa?.destroy();
    this.sprawa = live() && !demo.on ? new Sprawa({
      sc: this, city: this.city, player: this.player,
      dialog: d => this.dialog(d), toast: (t, ms) => this.toast(t, ms), hud: () => this.emitHud(),
      save: () => { this.keepFog(); session.tu = this.miejsceZapisu(); return saveNow(this.player.hp); },
      ready: () => !this.witam && !this.travelling && !this.scene.isPaused() && !this.leaving && !this.story?.busy && !this.nabor?.zajety,
      przejazd: {
        regiony: () => worldInfo().world.towns,
        mapa: getSurfaceMap,
        jedz: (cel,name,km) => this.travel({
          to: {...cel,name,key:'kampania.warta',mapId:'',mapName:name},
          km,via:null,price:0
        },1,0,true)
      },
      // Proximity alone should not cancel a ride. Track actual melee and ranged attacks.
      ostatniAtak: () => Math.max(this.player.ostatniCios, this.lastShot),
      walka: () => this.inCombat(), wejdz: w => void this.zejdzDoLochu(w), wyjdz: () => this.wyjdzZLochu(),
      spawn: (p, silny, golem) => {
        const e = this.spawnEnemy(p.x, p.y, undefined, golem ? 'rurowy_golem' : silny ? 'wielki_glut' : 'glut');
        e.temp = true; e.roam = 5; e.lowiskoHome = { ...p, r: 10 * PX_PER_M }; e.power = silny ? 1.15 : .65;
        return e;
      },
      usun: e => { this.enemies = this.enemies.filter(q => q !== e); e.destroy(); },
      ludzie: () => [...(this.fixed?.positions() ?? []), ...(this.npcs?.list ?? []), ...(this.folk?.interactionPeople() ?? []), ...(this.training?.visibleNpcs() ?? [])],
      interakcje: () => [
        ...(this.lochy?.lista ?? []), ...(this.zloza?.lista ?? []), ...(this.zlozaPierwotne?.interactionTargets() ?? []),
        ...this.stalls, ...this.missions.flatMap(r=>r.target?[r.door,r.target]:[r.door]),
        ...(this.home?[this.homeAt]:[]), ...(this.artillery?.interactionStops() ?? []),
        ...(this.drogowskazy?.widoczne() ?? []), ...(this.kamienie?.widoczne() ?? []),
        ...(this.nabor?.interactionTargets() ?? []), ...this.etapy.interactionTargets(),
        ...Array.from(this.placeSigns.values(),s=>s.foot), ...this.wozy.map(w=>w.img),
      ],
      przejmij: () => this.story?.przejmijLuske(),
      alchemia: () => this.openAlchemist({name: tx('Stół czeladniczki', 'Apprentice’s table')}),
    }) : undefined;
    this.port = porty.length && !this.city.loch ? new Porty({
      sc:this, city:this.city, player:this.player, dialog:d=>this.dialog(d), hud:()=>this.emitHud(), toast:t=>this.toast(t,4200),
      ready:()=>this.firstViewReady(),windowOpen:isCharacterOpen,
      can:()=>{
        if(this.pojazd || this.ludzik3d?.p01.przejscie) {
          this.toast(tx('Zsiądź przed wejściem. Pojazd poczeka przy schodach.', 'Dismount before entering. Your ride will wait outside.'), 3000);
          return false;
        }
        return !this.inCombat()&&!this.travelling&&!this.player.isDead&&!this.nocleg&&!this.leaving&&!this.story.busy&&!loadingGame();
      },
      save:()=>{this.keepFog();session.tu=this.miejsceZapisu();return saveNow(this.player.hp);},
      hold:v=>{this.travelling=v;if(v)this.keepFog();this.player.vel.set(0,0);},
      hala:v=>{
        if(!v)this.scene.stop('port');
        this.wHali=v;this.scene.setVisible(!v);resetTouch();resetKeys();
      },
      restart:city=>{this.game.registry.set('city',city);this.scene.stop('ui');this.scene.restart();},
    }) : undefined;
    { const sp = this.sprawa; this.events.once('shutdown', () => sp?.destroy()); }
    if (this.loch && !this.city.loch?.astral) this.toast((this.loch.otwory ? OTWORY_TEKSTY : LOCH_TEKSTY).zszedl(this.loch.nazwaPoziomu), 4500);

    if(session.artilleryHero){restoreHero(this.player,session.artilleryHero);session.artilleryHero=null;}
    this.artillery = new Artillery(this,this.city,this.player,{
      visible:(x,y)=>pointInPolygon(this.vision,x,y),combat:()=>this.inCombat(), busy:()=>this.travelling||this.witam||this.player.isDead||this.leaving||this.story.busy,
      hold:v=>{this.travelling=v;this.player.vel.set(0,0);},
      checkpoint:async()=>{this.keepFog();session.tu=this.miejsceZapisu();await api.heartbeat(session.token,this.snapshot());await saveNow(this.player.hp);},
      hero:(spin=false)=>{const model=this.ludzik3d?.flightPortrait(spin);if(model)return model;const f=this.player.frame,c=document.createElement('canvas');c.width=f.cutWidth;c.height=f.cutHeight;c.getContext('2d')?.drawImage(f.source.image as CanvasImageSource,f.cutX,f.cutY,f.cutWidth,f.cutHeight,0,0,c.width,c.height);return c.toDataURL();},
      restart:async city=>{this.game.registry.set('city',city);const created=new Promise<void>(resolve=>this.events.once('create',resolve));this.scene.stop('ui');this.scene.restart();await created;const until=performance.now()+45000;while(!this.firstViewReady()){if(performance.now()>until)throw Error(tx('Nie udało się przygotować celu.','Could not prepare the destination.'));await new Promise(resolve=>setTimeout(resolve,100));}await new Promise<void>(resolve=>this.game.events.once('postrender',resolve));},
      toast:s=>this.toast(s),
      kadr:(x,y)=>{const v=this.cameras.main.worldView;return{fx:(x-v.x)/v.width,fy:(y-v.y)/v.height,px:window.innerWidth/v.width};},
      zdjecie:async()=>{await new Promise<void>(resolve=>this.game.events.once('postrender',resolve));return gameShot(this.game,{withHud:false,maxW:this.game.canvas.width});},
      panorama:(net,kat)=>landingPanorama(this,net,kat,(x,y,r)=>this.city.ensure(x,y,r),()=>this.firstViewReady(),()=>this.cameras.main.startFollow(this.player,true,.15,.15),v=>this.fogView.setVisible(v)),
      obecna:()=>({player:this.player,artillery:this.artillery}),
    });
    const artillery=this.artillery;this.events.once('shutdown',()=>artillery?.destroy());
    this.replayAbandoned();
    void this.przygotujKamien();
    if (!demo.on && (this.covered || remainingProtection)) this.startProtection(this.covered ? 5 : remainingProtection);
    if (this.walkedIn) this.toast(this.walkedIn, 4000);
    this.walkedIn = null;
    if (this.justRode === 'warta') this.toast(session.story.piec?.q14?.etap === 'koniec'
      ? tx('Jesteś z powrotem na posterunku.', 'Back at the guard post.')
      : tx('Iga czeka obok. Po dyżurze zorganizuje też powrót.', 'Iga is nearby. She can arrange your return after the shift.'), 4500);
    else if (this.justRode) this.toast(`🐴 Witaj w miejscowości ${mapName(this.city.id)}! Woźnica czeka przy stacji, gdy zechcesz wracać.`, 5000);
    this.justRode = false;

    // Tell the server where we are, so closing the tab can't dodge a fight.
    const owner = ++beatOwner;
    const beat = (e?: Event) => {
      if (owner !== beatOwner || this.nocleg?.settled || this.leaving || this.player.isDead || artilleryTransit.active) return;
      const snap = this.snapshot();
      // About once a minute (and when the page goes away) also the newspaper's daily numbers.
      if (e || Date.now() - this.kurAt >= KURIER_CO_MS) {
        this.kurAt = Date.now();
        try {
          snap.kur = { m: Math.round(session.stats.m), o: zdobyteOdznaki(stanOsiagniec()), ...this.kurierMiejsce() };
        } catch { /* the rankings must never stop the heartbeat */ }
      }
      // The server refused the key: this character was loaded elsewhere or logged out (sesja.ts).
      const token = session.token;
      const beats = this.beats;
      const request = api.heartbeat(token, snap, AbortSignal.timeout?.(HEARTBEAT_MS)).then(ok => {
        if (ok === false && !this.leaving && session.token === token && owner === beatOwner) {
          this.endCamp();
          sesjaWygasla(token);
        }
      }).catch(() => {});
      beats.add(request);
      void request.then(() => beats.delete(request));
    };
    this.time.addEvent({ delay: HEARTBEAT_MS, loop: true, callback: beat });
    this.beatNow = () => beat();
    window.addEventListener('pagehide', beat);
    this.events.once('shutdown', () => window.removeEventListener('pagehide', beat));
    beat();

    const cam = this.cameras.main;
    // Underground the hero stays in the middle of the screen (owner, 20 Nov 2026): a dungeon map is small and the
    // map's edge used to stop the camera, pushing the hero to the side by the walls; beyond the rock is darkness.
    if (this.city.loch) cam.removeBounds();
    else cam.setBounds(this.city.minX, this.city.minY, this.city.width - this.city.minX, this.city.height - this.city.minY);
    cam.startFollow(this.player, true, this.city.loch ? 0.2 : 0.15, this.city.loch ? 0.2 : 0.15);
    cam.setRoundPixels(true);
    cam.setBackgroundColor(this.city.loch ? '#07070a' : '#1f4d24');
    this.fitZoom();
    cam.centerOn(this.player.x, this.player.y);
    if (!this.city.loch && !demo.on && !widok3dAktywny) {
      this.uruchomWspolna();
      bindRift(this,()=>this.scene.isVisible()&&!this.wHali&&!this.leaving&&!this.travelling&&!loadingGame()
        &&!artilleryTransit.active&&!this.nocleg?.settled&&!this.player.isDead);
      bindPartyWorld(this, () => !astral.inside && this.scene.isVisible() && !this.wHali && !this.leaving &&
        !this.travelling && !loadingGame() && !artilleryTransit.active && !this.nocleg?.settled && !this.player.isDead,
        (x,y) => pointInPolygon(this.vision,x,y));
    }
    if(!TEST&&!offline.demo&&!this.city.loch&&!demo.on&&!widok3dAktywny&&session.token&&!session.token.startsWith('pilot:')){
      const life=new AbortController();
      this.events.once('shutdown',()=>life.abort());
      void import('../near/street').then(({connectStreet})=>connectStreet(this,life.signal)).catch(()=>{ /* The local world remains playable. */ });
    }
    if(!this.city.loch&&!demo.on&&!widok3dAktywny&&session.token?.startsWith('pilot:')){
      const life=new AbortController();
      this.events.once('shutdown',()=>life.abort());
      void import('../near/client').then(({connect})=>connect(this,life.signal));
    }
    if(this.city.loch?.kanal && lochSesja.druzyna)this.uruchomJame(lochSesja.druzyna);
    if(this.city.loch?.astral){
      bindRift(this,()=>this.scene.isVisible()&&!this.travelling);
      bindPartyWorld(this,()=>!this.travelling&&!this.player.isDead,(x,y)=>pointInPolygon(this.vision,x,y));
    }
    // Fell in a dungeon: carried up and to the nearest hospital (the loss was already taken there).
    if (lochSesja.porazka !== null && !this.city.loch) {
      const kara = lochSesja.porazka;
      lochSesja.porazka = null;
      this.time.delayedCall(50, () => this.poPorazceWLochu(kara));
    }
    // New controls test: phones play landscape, like a game pad (ui/poziomo.ts).
    if (live()) {
      wymusPoziom(this.game);
      this.events.once('shutdown', () => zwolnijPoziom());
    }
    this.scale.on('resize', this.fitZoom, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.fitZoom, this));
    if (live()) {
      const targetAt = (x: number, y: number) => this.worldTargetAt(x, y) ?? this.worldTargetAt(x, y, true);
      worldInteraction.at = targetAt;
      const current = () => {
        const id = this.interactionSelection.id;
        const t = !this.interactionBlocked() && this.interactionCandidates().find(t=>t.id===id);
        return t ? {kind:t.kind,run:()=>{
          const exact=this.interactionCandidates().find(q=>q.id===id);
          if(exact)this.runInteractionTarget(exact);
        }} : null;
      };
      worldInteraction.current = current;
      mountGameCursor(this.game.canvas);
      this.events.once('shutdown', () => {
        if (worldInteraction.at === targetAt) worldInteraction.at = null;
        if (worldInteraction.current === current) worldInteraction.current = null;
        updateGameCursor(this.game.canvas, null);
      });
    }

    // Under the intro, submit chunks over successive updates instead of a
    // single burst that interrupts the zoom. Uncovered travel/demos stay as before.
    cam.preRender();
    if (!loadingGame()) this.mapView.update(cam, 16);

    this.demoRun = null;
    if (demo.on) {
      this.demoRun = new DemoRun(this, {
        player: this.player,
        city: this.city,
        orchards: this.orchards,
        dialog: (req) => this.dialog(req),
        toast: (t, ms) => this.toast(t, ms),
        spawnDragon: (x, y) => this.spawnEnemy(x, y, undefined, 'smok'),
        hurt: (from, dmg) => {
          if (!this.player.hurt(from, this.time.now, dmg)) return;
          this.emitHud();
          if (this.player.isDead) this.onPlayerDeath();
        },
        hud: () => this.emitHud(),
        heal: () => this.healButton(),
        zbierzOwoce: () => {
          for (const i of [...this.pickups]) if (String(i.getData('kind') ?? '').startsWith('fruit:')) this.collect(i);
        },
        owoceNaZiemi: () => this.pickups.filter((i) => String(i.getData('kind') ?? '').startsWith('fruit:')).length,
        ready: () => this.firstViewReady(),
        odlot: (d) => {
          const e = d as Enemy;
          this.dragons.get(e)?.destroy();
          this.dragons.delete(e);
          this.enemies = this.enemies.filter((x) => x !== e);
          this.demoRun?.onDragonKilled(e, true);
        },
      });
      this.demoRun.start();
    }
    if (bronMakiety && !this.loch) {
      // Only the offline Rury preview. Stationary targets for all four loadouts.
      this.player.face(-.75, .66);
      for (const [dx, dy] of [[13, 12], [-9, 18], [-12, -20]]) {
        const cel = this.spawnEnemy(this.player.x + dx, this.player.y + dy);
        cel.brain = () => cel.vel.set(0, 0);
        cel.cwiczebny = true;
        cel.kukla = true;
        cel.hp = 1500;
      }
    }
    this.witam = false;
    if (powitanie.czeka) {
      powitanie.czeka = false;
      this.welcome();
    }
    this.startSamouczek();
    // Characters past the tutorial get the app-icon offer after a few minutes of play (once per device).
    if (!this.samouczek) this.time.delayedCall(5 * 60 * 1000, () => this.zaproponujIkone());

    this.bronCelowania = gear.equip.bron;
    this.wyczyscCelowanie();
    this.events.on('pause', this.wyczyscCelowanie, this);
    this.events.on('pause', this.hideInteraction, this);
    this.events.once('shutdown', () => {
      this.events.off('pause', this.wyczyscCelowanie, this);
      this.events.off('pause', this.hideInteraction, this);
      this.wyczyscCelowanie();
    });
    this.open3d();
    this.scene.launch('ui');
    this.emitHud();
  }

  /**
   * Integer zoom so pixels stay crisp; aims for ~11 tiles on the short screen side. The bigger picture
   * (HUD magnifier / Z, `przyblizenie`) is ~30 % closer: the next whole number of canvas px per map px
   * at or above ×1.3 (phones with 2 canvas px per CSS px: 4 → 5, i.e. +25 %).
   */
  kameraTerenu?: KameraTerenu;

  private punktMapy(sx:number,sy:number) {
    const cam=this.cameras.main;
    return this.view3d?.toWorld(sx,sy) ?? this.kameraTerenu?.screenToWorld(sx,sy) ?? {
      x:sx*OSTROSC/cam.zoomX+cam.worldView.x,y:sy*OSTROSC/cam.zoomY+cam.worldView.y,
    };
  }

  private spacer?: KameraSpaceru;

  private kameraSpaceruDostepna() {
    return live() && !this.view3d && !this.city.loch && !makieta && !demo.on && !this.demoRun &&
      !this.wHali && !artilleryTransit.active && !this.nocleg && !this.nabor?.trwa &&
      this.prolog?.state?.status !== 'active' && this.ruch?.wlaczony &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  private cameraPitch() {
    return this.city?.loch?.astral ? .62 : skrotKamery();
  }

  private fitZoom() {
    // Phone orientation cleanup can emit resize after Phaser has removed this scene's camera.
    const camera = this.cameras.main;
    if (!camera) return;
    const short = Math.min(this.scale.width, this.scale.height) / OSTROSC;
    const z = Math.max(2, Math.floor(short / 176)) * OSTROSC;
    const siatka = WYGLAD_09 ? GEN_DOTS : 1;
    const zz = zoomZPrzyblizeniem(terenMakiety ? 2 * OSTROSC : z, siatka);
    this.spacer = automatycznaKamera() && this.kameraSpaceruDostepna()
      ? new KameraSpaceru(zoomZPrzyblizeniem(z, siatka, 0), siatka, zz) : undefined;
    // The tilted camera (walka/live.ts): the map squashed vertically, sprites stretched back when drawn (main.ts).
    const k = this.cameraPitch();
    camera.setZoom(zz, zz * k);
    (camera as unknown as { wyprost: number }).wyprost = this.city?.loch?.astral ? 1 : 1 / k;
  }

  /** Przy wielkim wodospadzie kadr się oddala (cała ściana na ekranie); odejście albo walka przywraca zwykły. */
  private wPanoramie = false;
  private panoramaWzrok = 0;
  private panorama(ms: number, walka: boolean) {
    const cam = this.cameras.main, wolne = !(walka || hold.active || this.witam), k = wolne ? this.kadrCudu : undefined, w = wolne ? this.wielkieWodospady?.panorama : null;
    const relief = this.kameraTerenu?.relief;
    if (relief) {
      const ll = this.city.toLatLon(this.player.x, this.player.y);
      relief.moc = w ? 0.25 : Math.abs(ll.lat) < 23.5 ? 0.45 : maFlore(this.city) ? 0.6 : 1;
    }
    if (!w && !k && !this.wPanoramie) return false;
    const siatka = WYGLAD_09 ? GEN_DOTS : 1, short = Math.min(this.scale.width, this.scale.height) / OSTROSC;
    const zwykly = zoomZPrzyblizeniem(Math.max(2, Math.floor(short / 176)) * OSTROSC, siatka);
    // Duży cud z daleka: cała bryła i bohater, ale najwyżej tyle mapy, ile zdąży się namalować.
    const cel = k ? Math.min(zwykly, Math.max(siatka, Math.ceil(Math.max(cam.width / 940, cam.height / 660) / siatka) * siatka, Math.floor(Math.min(cam.width / (k.x1 - k.x0 + 30), cam.height / (k.y1 - k.y0 + 40)) / siatka) * siatka))
      : w ? Math.min(zwykly, Math.max(siatka, Math.round(cam.height / (w.wys + 70) / siatka) * siatka)) : zwykly;
    this.kadrZoom = cel;
    this.wPanoramie = !!w || !!k || Math.abs(cam.zoomX - cel) > 0.02;
    if (!this.wPanoramie) { this.fitZoom(); this.wzrokOdNowa(); return true; }
    if (Math.abs(cam.zoomX - cel) > 0.02) {
      const z = cam.zoomX + (cel - cam.zoomX) * (1 - Math.exp(-Math.min(60, ms) / 420)), g = Math.abs(z - cel) < 0.03 ? cel : z;
      cam.setZoom(g, g * this.cameraPitch());
      if (g === cel || this.time.now - this.panoramaWzrok > 260) { this.panoramaWzrok = this.time.now; this.wzrokOdNowa(); }
    }
    return true;
  }

  /** Kadr dużego cudu przy pierwszym dojściu (px mapy); bohater zostaje na ekranie. */
  private kadrCudu?: { x0: number; y0: number; x1: number; y1: number };
  private kadrZoom = 0;
  private kadrujCud() {
    const r = this.ruch!, k = this.kadrCudu, cam = this.cameras.main, p = this.player;
    r.podnies = this.wielkieWodospady?.podnies ?? 0; r.naBok = 0;
    if (!k) return;
    const w = cam.width / cam.zoomX / 2 - 46, h = cam.height / cam.zoomY / 2 - 52, blisko = (c: number, m: number, d: number) => Math.max(m - d, Math.min(m + d, c));
    r.naBok = p.x - blisko((k.x0 + k.x1) / 2, p.x, Math.max(0, w)); r.podnies = p.y - blisko((k.y0 + k.y1) / 2, p.y, Math.max(0, h));
  }

  private wzrokOdNowa() {
    this.lastVision = { x: NaN, y: NaN, a: NaN };
    this.wzrokAt = -Infinity;
    this.mglaWidok = { x: NaN, y: NaN, w: 0, at: -Infinity, armaty: 0 };
  }

  /** Only the ordinary player follow camera owns the walking zoom. */
  private aktualizujZoom(ms: number, walka: boolean) {
    const cam = this.cameras.main;
    if (this.panorama(ms, walka)) return;
    if (!automatycznaKamera() || this.story.busy || this.witam || !this.kameraSpaceruDostepna() ||
        cam.panEffect.isRunning || cam.zoomEffect.isRunning ||
        (cam as unknown as { _follow: unknown })._follow !== this.player) return;
    if (!this.spacer) this.fitZoom();
    const z = this.spacer?.krok(ms, cam.zoomX, this.ludzik3d?.maszeruje ?? false,
      this.ludzik3d?.sprint ?? false, walka, hold.active || !!this.celowanieReczne.poza || !!this.player.unikDo,
      !!this.pojazd);
    if (z !== undefined && z !== cam.zoomX) cam.setZoom(z, z * this.cameraPitch());
  }

  /** The magnifier and Z share the same persisted choice. */
  toggleZoom() {
    if(this.view3d)return this.view3d.toggle();
    const poziom = nastepnePrzyblizenie(this.kameraSpaceruDostepna());
    this.fitZoom();
    this.lastVision = { x: NaN, y: NaN, a: NaN };
    this.wzrokAt = -Infinity;
    this.mglaWidok = { x: NaN, y: NaN, w: 0, at: -Infinity, armaty: 0 };
    this.toast(automatycznaKamera() ? tx('🔍 Widok automatyczny', '🔍 Automatic view') : [
      tx('🔍 Zwykły widok', '🔍 Normal view'), tx('🔍 Widok powiększony', '🔍 Zoomed view'),
      tx('🔍 Widok mocno powiększony (2×)', '🔍 Close view (2×)')][poziom], 1200);
    return poziom === 2;
  }

  // ------------------------------------------------------------------ loop

  /** Shared by login and hospital. The camera may change while a phone rotates. */
  async waitForWorld(rescue?: AbortSignal) {
    const deadline = performance.now() + 60_000;
    do {
      if (rescue?.aborted) return;
      while (!this.firstViewReady()) {
        if (performance.now() > deadline) throw new Error(tx('Wczytywanie trwa zbyt długo. Spróbuj ponownie.', 'Loading took too long. Please try again.'));
        await new Promise<void>(resolve => setTimeout(resolve, 100));
        if (rescue?.aborted) return;
      }
      this.scene.setVisible(true);
      this.scene.setVisible(true, 'ui');
      await new Promise<void>(resolve => this.game.events.once('postrender', resolve));
    } while (!rescue?.aborted && !this.firstViewReady());
  }

  firstViewReady() {
    const cam = this.cameras.main;
    if (!this.mapView.firstViewReady(cam) || this.load.isLoading()) return false;
    if (loadingGame()) {
      if (!this.populated || this.stworyChibi?.gotowe === false || !this.scene.isActive('ui')) return false;
      if (!(this.scene.get('ui') as import('./UIScene').UIScene).hudReady) return false;
    }
    const b = this.ludzik3d as { gotowy?: boolean } | undefined;
    if (b?.gotowy === false) return false;
    return this.ludzieChibi?.gotowe(cam.worldView) ?? true;
  }

  private updatePeople(now: number, dt: number) {
    // The QR demo's dragon: nobody strolls near it (owner, 19 Oct 2026: a granny walked right into it).
    const smokDemo = this.demoRun?.smokDoOminiecia() ?? null;
    this.folk.fear = smokDemo ?? this.story.dragonAt();
    this.folk.fearM = smokDemo ? SEN.bezLudziM : null;
    const ruch = this.ruchUliczny();
    this.updateResidents(now, dt, ruch);
    this.folk.update(dt, this.player.x, this.player.y, now, (x, y) => pointInPolygon(this.vision, x, y), ruch,
      [...this.fixed.positions(), ...this.npcs.list, ...this.training.visibleNpcs()], !this.player.level);
    return ruch;
  }

  private updateEncounters(now: number, dt: number) {
    this.odkrycia?.update(this.player.x, this.player.y, this.mapView, this.kameraTerenu?.quarter ?? 0);
    this.training.update(this.player.x, this.player.y, now);
    this.czasNpc = -Infinity;
    if (this.lowiska) {
      // Active-simulation clock for łowiska respawns: only advances here, i.e. never while paused/hidden/in
      // a dialog (this line isn't reached then – same guards as the rest of this method).
      // Before the gangs: a settlement planned this frame keeps them off its spot.
      this.lowiskaCzasS += dt;
      this.forty?.update(this.player.x, this.player.y, now);
      this.lowiska.update(this.player.x, this.player.y);
    }
    this.scenki?.update(this.player.x, this.player.y, now);
    this.tropOkazowy?.update(this.player.x, this.player.y, now);
    this.legendy?.update(this.player.x, this.player.y, now);
    if (dt && !this.player.ochronaM) this.klatwaTick(now);
    if (dt && now >= this.ksiegaAt) { this.ksiegaAt = now + 500; this.sprawdzKsiege(); }
    if (this.wSieci && now >= this.wSieci.do) this.wSieci = null;
    this.rysujZaslone(now);
    this.streets.update(this.player.x, this.player.y, now);
    this.posilki?.krok(this.player,dt*1000);
    this.pokazWlazy(now);
    const noc = this.folk.noc && !this.nabor?.trwa && !this.prolog?.protectingStart && session.level.potwory > 0;
    this.spotkania?.update(now, noc ? this.nocId : null, this.player.x, this.player.y,
      () => [...this.streets.grupy.filter(g => !g.wstrzymany), ...(this.lowiska?.pakiety ?? [])], this.cameras.main.worldView);
    this.surface?.tick(this.enemies,s=>this.sharedEnemy(s));
    this.zapiszSprzetDruzyny(now);
    this.widokSiedlisk?.update(this.player.x, this.player.y, now, this.cameras.main.worldView);
    this.drogowskazy?.update(this.player.x, this.player.y, now);
    this.kamienie?.update(this.player.x, this.player.y, now);
  }

  private updateResidents(now: number, dt: number, ruch?: RuchUliczny) {
    this.fixed.update(dt, this.player.x, this.player.y, now, (x, y) => pointInPolygon(this.vision, x, y),
      (a, b) => !ruch || (ruch.przejscie(a, b) && ruch.pozaWalka(b)));
    this.czasNpc = -Infinity;
    this.elzet?.update(now);
    this.npcs.update(this.player.x, this.player.y, (x, y) => pointInPolygon(this.vision, x, y) && !this.demoRun?.przySmoku(x, y), (n) => session.riddles[n.id] === today());
  }

  /** Co słychać dookoła bohatera: grunt w 12 punktach, woda, pogoda, pora dnia, jaskinia i ule w pobliżu. */
  private okolica(): Okolica {
    const { x, y } = this.player, c = this.city, deszcz = weather.kind === 'ulewa' || weather.kind === 'burza' ? 1 : weather.kind === 'deszcz' ? 0.55 : 0;
    const o: Okolica = { las: 0, pole: 0, woda: 0, miasto: 0, ciemno: 1 - Math.max(0, Math.min(1, this.fogView?.daylight ?? 1)), deszcz, snieg: weather.snowCm > 1, zima: this.mapView.poraW(x, y) === 'zima', wiatr: weather.wind, podZiemia: !!c.loch };
    if (c.loch) return o;
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2, r = k % 2 ? 70 : 30, g = c.surfaceAt(x + Math.cos(a) * r, y + Math.sin(a) * r);
      if (g === 'las') o.las += 1 / 9; else if (g === 'pole') o.pole += 1 / 9;
    }
    o.las = Math.min(1, o.las); o.pole = Math.min(1, o.pole); o.miasto = c.zabudowa(x, y);
    for (const [r, v] of [[14, 1], [34, 0.6], [62, 0.3]]) if (c.nearWater(x, y, r)) { o.woda = v; break; }
    for (const w of c.wejscia) { const d = Math.hypot(w.x / 2 - x, w.y / 2 - y); if (d < 90 && (1 - d / 90) > (o.jaskinia?.sila ?? 0)) o.jaskinia = { sila: 1 - d / 90, pan: (w.x / 2 - x) / 60 }; }
    const u = this.dekoracje?.najblizsza('ule', x, y);
    if (u && u.d < 44) o.ule = { sila: 1 - u.d / 44, pan: u.dx / 30 };
    for (const [k, r] of [['magia', 52], ['para', 52], ['zegar', 40]] as const) { const q = this.dekoracje?.najblizsza(k, x, y); if (q && q.d < r) o[k] = 1 - q.d / r; }
    return o;
  }

  /** One simulation-free pass, after tile colliders have been installed and before the NPC scan. */
  private populateView(now: number) {
    const { x, y } = this.player;
    this.lochy?.update(x, y, now);
    this.prolog?.update();
    this.nabor?.update(now, true);
    if (!this.loch) {
      this.orchards.update(x, y, now);
      this.forest.update(x, y, now);
      this.zloza.update(x, y, now, (a, b) => pointInPolygon(this.vision, a, b));
      this.landmarks.update(x, y);
      this.updatePeople(now, 0);
      this.updateEncounters(now, 0);
      this.clearHomeArea();
      this.smokiNaMapie?.update(x, y);
    }
    if (this.loch) this.updateResidents(now, 0);
    this.kamieniePolne?.update(x, y);
    this.dekoracje?.update(x, y, now);
    this.cullFar(now);
    this.updatePosts(now);
    if (live()) this.rysujHpNad();
    this.emitHud();
    this.emitZasoby();
    this.populated = true;
  }

  update(now: number, delta: number) {
    // In the Kulociąg hall (scenes/HalaScene.ts) the street waits: hidden, the hero stays by the hatch.
    if (this.wHali) { this.wyczyscCelowanie(); return; }
    // Phaser clamps its first 120 deltas after focus to 16.7 ms and may replay them below 5 FPS.
    // Keep motion, projectiles and stamina on the same clock. Never catch up a background pause.
    const raw = this.game.loop.rawDelta;
    const dt = zegarTelefonu && raw > 0 && raw < 500 && !document.hidden
      ? Math.min(raw, 125) / 1000 : Math.min(delta, 50) / 1000;
    this.falls.prepare(this.player.x,this.player.y);
    const intro = loadingGame() || artilleryTransit.active;
    // A hidden scene does not run the render pass that normally updates worldView.
    if (intro || this.view3d) this.cameras.main.preRender();
    this.poraDnia();
    this.mapView.update(this.cameras.main, this.view3d&&!intro ? 1 : 2, !intro&&!this.view3d);
    if (this.player) {
      // Łowiska (owner, 25 Oct 2026): a nearby wolf/warg also opens a hole in the crown over it, so it
      // doesn't vanish under dense canopy mid-fight – same mechanism as the hero's own see-through.
      const punkty = [{ x: this.player.x, y: this.player.y }];
      if (this.lowiska) for (const e of this.enemies) if ((e.kindId === 'wilk' || e.kindId === 'warg') && !e.isDead) punkty.push({ x: e.x, y: e.y });
      // Wejście, z którego wychodzą posiłki (norka w sadzie, jama w lesie), i ci, którzy z niego wyszli.
      for (const w of this.wlazy) if (w.wejscie.typ !== 'drzwi') punkty.push({ x: w.x, y: w.y });
      this.mapView.korony.polany = this.wlazy.filter(w => (w.wejscie.typ === 'norka' || w.wejscie.typ === 'jama') &&
        Math.hypot(w.x - this.player.x, w.y - this.player.y) < WEJSCIA.mgielkaM * PX_PER_M)
        .map(w => ({ x: w.x, y: w.y + 8, r: 26 * PX_PER_M }))
        // Drzewo nad wypożyczalnią też blednie, żeby jej nie zasłaniało.
        .concat(this.stacje.lista.filter(s => dystansP(s, this.player) < 520).flatMap(s => [{ x: s.x, y: s.y, r: 32 }, { ...naMapie(s, 0, 55), r: 30 }]));
      for (const e of this.enemies) if (e.udzial && !e.isDead) punkty.push({ x: e.x, y: e.y });
      this.mapView.updateTrees(now, dt, this.cameras.main, punkty, this.kameraTerenu?.relief);
    }
    if (this.player&&!this.view3d) this.gory?.update(now, dt, this.player.x, this.player.y);
    // Tiled maps: keep the map loaded around the hero.
    if (now >= this.nextTiles && this.player) {
      this.nextTiles = now + 700;
      const v = this.cameras.main.worldView;
      // While covered, prioritize the camera. Farther tiles can invalidate freshly painted chunks.
      const load = intro
        ? this.city.ensure(v.centerX, v.centerY, Math.max(v.width, v.height) / 2 + 100 * PX_PER_M)
        : this.city.ensure(this.player.x, this.player.y, Math.min(LOAD_RADIUS, (this.backgroundRadius += 400) * PX_PER_M));
      load.catch((e: Error) => report('tiles', e.message));
      // World maps go on for ever: let go of the ground far behind (ZWOLNIJ_ZA_M is beyond everything planned ahead).
      if (!intro && now >= this.zwolnijAt) {
        this.zwolnijAt = now + 10_000;
        const doors = new Set(this.missions.map((rm) => rm.door?.building));
        this.city.zwolnij(this.player.x, this.player.y, ZWOLNIJ_ZA_M * PX_PER_M, (b) => this.mapView.highlight.has(b) || doors.has(b));
      }
    }
    if (intro) {
      // The hero's and people's frames are computed under the loading cover too (owner, 7 Dec 2026: after loading
      // nobody was visible – the frames only started once the cover was gone); firstViewReady waits for them.
      this.positionCrossing();
      this.updateFog();
      const v = this.cameras.main.worldView;
      const populate = loadingGame() && !this.populated && !this.player.isDead && this.scene.isActive('ui')
        && this.city.ready({ x0: v.x, y0: v.y, x1: v.right, y1: v.bottom });
      if (populate) this.populateView(now);
      this.ludzik3d?.update(this.player, dt);
      this.stworyChibi?.update(this.enemies, now);
      this.ludzieChibi?.update(populate);
      // The cannon keeps turning/firing while the trip is held.
      if(artilleryTransit.active)this.artillery?.animate(now);
      this.covered = true;
      this.zabytki.update(this.player.x, this.player.y);
      return;
    }
    if (this.covered) {
      this.covered = false;
      resetTouch();
      resetKeys();
    }
    if (this.nocleg && !this.nocleg.current) this.endCamp();
    if (this.nocleg?.settled) {
      // The final snapshot is sealed. Keep the street and weather moving during I/O.
      this.updatePeople(now, dt);
      this.ludzieChibi?.update();
      this.nocleg.camp.update(this.player, this.kameraTerenu?.quarter ?? 0, delta, now);
      this.updateFog();
      this.weatherFx.update(dt, this.cameras.main, this.player, now, this.fogView.daylight);
      return;
    }
    if (!this.nocleg) this.artillery?.update(now);
    if (this.nocleg && (this.player.isDead || this.leaving || this.travelling)) this.endCamp();
    if (this.player.isDead) this.sprawa?.porazka();
    if (this.player.isDead || this.leaving || this.travelling) { this.wyczyscCelowanie(); return; }
    if (this.demoRun) {
      this.demoRun.update(now, dt);
      if (this.demoRun.frozen) { this.wyczyscCelowanie(); return; }
    }
    if (this.protectUntil < 0) this.protect(now);
    const zajety = !!this.nocleg || this.story.busy || !!this.demoRun?.busy || this.witam;
    const bezCelowania = zajety || now < this.player.stunnedUntil;
    const weapon = rangedWeapon();
    const aim = this.prowadzCelowanie(weapon, bezCelowania, delta / 1000);
    if (aim) this.player.face(aim.x, aim.y);
    const kd = keyboardDir();
    const unik = live() && consumeUnik();
    const moving = kd.x !== 0 || kd.y !== 0;
    if (zajety) { this.prowadzenie.przerwij(); this.player.move(0, 0, now); }
    else {
      // Screen directions → map directions: on the tilted camera (walka/live.ts) a push "up the screen" covers
      // more map ground vertically; the push's strength (joystick distance) stays.
      let ix = moving ? kd.x : touchInput.x, iy = moving ? kd.y : touchInput.y;
      if(this.view3d)({x:ix,y:iy}=this.view3d.axes(ix,iy));
      else if (this.kameraTerenu) ({x:ix,y:iy} = obrotOsi(ix,iy,-this.kameraTerenu.quarter));
      const k = this.view3d ? 1 : this.cameraPitch();
      if (k !== 1 && (ix || iy)) {
        const len = Math.min(1, Math.hypot(ix, iy)), ny = iy / k, l2 = Math.hypot(ix, ny);
        ix = (ix / l2) * len;
        iy = (ny / l2) * len;
      }
      const p = this.player;
      if (moving && !kd.recznie && !bezCelowania && !aim && !unik && !p.unikDo && !p.level &&
          !this.city.loch && !this.ludzik3d?.p01.przejscie && !this.musicState()?.combat) {
        const y = p.y + FEET.dy;
        ({ x: ix, y: iy } = this.prowadzenie.kierunek(
          this.city.liniePrzyStopach(p.x, y), p.x, y, { x: ix, y: iy },
          PX_PER_M, !!this.pojazd, kd.x ? k : 1 / k));
      } else this.prowadzenie.przerwij();
      this.player.move(ix, iy, now, !aim);
    }
    if (this.ludzik3d?.p01.przejscie && now >= this.player.stunnedUntil) this.player.vel.set(0,0);
    const hulajnoga=this.pojazd==='hulajnoga';
    if (this.ludzik3d) this.ludzik3d.p01.zimnyPiec=hulajnoga && !piec.paliwo;
    if (hulajnoga && !piec.paliwo) {
      this.player.vel.set(0,0);
      this.naped.stop();
    } else if (this.pojazd && !zajety && !this.ludzik3d?.p01.przejscie && now >= this.player.stunnedUntil)
      this.naped.krok(this.pojazd,this.player.vel,dt,this.player.speed);
    else this.naped.stop();
    const pieszo = !this.pojazd;
    const slow = this.celowanieReczne.predkosc(pieszo && !!aim && ammoOf(weapon ?? undefined) === 'strzaly', delta / 1000);
    if (pieszo && !bezCelowania) this.player.vel.scale(slow);
    this.biegnie = this.player.vel.lengthSq() > 1;
    if (live() && now >= this.player.stunnedUntil) {
      if (now < this.player.zadyszkaStoi) this.player.vel.set(0, 0);
      else if (now < this.player.zadyszkaDo) this.player.vel.scale(ZADYSZKA.chod);
      else if (now < this.player.ciosDo) this.player.vel.scale(CIOS_W_BIEGU.chod);
    }
    if (this.player.vel.x || this.player.vel.y) {
      // What the ground is (content/podloze.ts): roads full speed, paths, grass, forest, sand slower.
      const depth=this.city.waterDepth(this.player.x,this.player.y+FEET.dy,this.player.level);
      this.player.vel.scale(depth ? wadeFactor(depth) : PODLOZE[this.player.level ? "asfalt" : this.city.surfaceAt(this.player.x, this.player.y)]);
      // Mountains (world maps): slower uphill and down steep slopes.
      const tr = this.city.terrain;
      if (tr && !this.player.level && !depth) {
        this.player.vel.scale(tr.speedFactor(this.player.x, this.player.y, this.player.vel.x, this.player.vel.y));
        // Dust from under the boots on a steep climb.
        if (now - this.lastDust > GORY.kurzCoMs) {
          const len = Math.hypot(this.player.vel.x, this.player.vel.y), step = 6 * PX_PER_M;
          const dh = tr.heightAt(this.player.x + (this.player.vel.x / len) * step, this.player.y + (this.player.vel.y / len) * step) - tr.heightAt(this.player.x, this.player.y);
          if (dh / 6 > GORY.kurzOd) {
            this.lastDust = now;
            this.dustPuff();
          }
        }
        // Steep off any path (report 57): walkable but slow, with a word the first time.
        const f = this.city.steepFactor(this.player.x, this.player.y);
        if (f < 1) {
          this.player.vel.scale(f);
          if (!this.steepSaid) {
            this.steepSaid = true;
            this.toast('⛰ Stromo! Bez ścieżki idziesz bardzo powoli – szlakiem pójdzie szybciej.', 3500);
          }
        }
      }
      // Picking a vegetable on the way: a short stop-and-go.
      if (now < this.cropSlowUntil) this.player.vel.scale(WARZYWA.zwolnienie);
      if (this.stany.zatrucie) this.player.vel.scale(ATAKI_SMOKA.dym.spowolnienie); // a dragon's poison slows the walk
      if (this.city.loch?.astral && this.time.now < this.astralSlowUntil) this.player.vel.scale(.85);
      if (now < this.spowolnienieDo) this.player.vel.scale(this.spowolnienie); // the boss's stomp (StworAI)
      if (this.klatwa?.typ === 'udar' && now < this.klatwa.do) this.player.vel.scale(1 - this.klatwa.sila); // Południca's heatstroke
      if (this.wSieci) { if (now < this.wSieci.do) this.player.vel.set(0, 0); else this.wSieci = null; }
    }
    const protectedBeforeMove = this.player.ochronaM > 0;
    if (!this.nocleg) this.ruch?.krok(this.player, dt, now, false); // Naped already applied the vehicle response.
    const walking = protectedBeforeMove && !zajety && now >= this.player.stunnedUntil && this.player.vel.lengthSq() > 0;
    const bx = this.player.x;
    const by = this.player.y;
    if (live()) this.ruchUniku(now, !pieszo || bezCelowania || now < this.player.zadyszkaDo, unik);
    if (this.player.unikDo > 0) {
      // Sample every map pixel, even in a slow frame. Stop at a wall, never skip it.
      const u = GameScene.UNIK;
      const elapsed = Phaser.Math.Clamp(now - (this.player.unikDo - u.czas), 0, u.czas);
      // Fast push-off, controlled landing. Integrate the curve so 30 and 120 fps cover the same distance.
      const dystans = elapsed * (1.55 - 0.55 * elapsed / u.czas);
      const step = (dystans - this.przebiegUniku) / 1000;
      this.przebiegUniku = dystans;
      if (elapsed === u.czas) this.player.unikDo = 0;
      const n = Math.max(1, Math.ceil(this.wektorUniku.length() * step));
      for (let i = 0; i < n; i++) {
        const fraction=wadeFactor(this.city.waterDepth(this.player.x,this.player.y+FEET.dy,this.player.level));
        const x = this.player.x + this.wektorUniku.x * step * fraction / n, y = this.player.y + this.wektorUniku.y * step * fraction / n;
        if (!this.tryFeet(x, y + FEET.dy, true)) { this.player.unikDo = 0; break; }
        if (this.player.ochronaM) this.player.krokOchrony(Math.hypot(x - this.player.x, y - this.player.y) / PX_PER_M);
        this.player.setPosition(x, y);
      }
    } else this.moveActor(this.player, dt, walking);
    if (protectedBeforeMove && !this.player.ochronaM) this.hudTimer = 0;
    if (this.pojazd && this.player.x===bx && this.player.y===by) this.naped.stop();
    this.krokAtaku = { x: this.player.x - bx, y: this.player.y - by };
    if (this.ruch) this.kadrujCud();
    this.ruch?.kamera(this.player, dt, this.krokAtaku);
    session.stats.m += Math.hypot(this.player.x - bx, this.player.y - by) / PX_PER_M;
    const podZiemia = !!this.loch;
    if (!podZiemia && !this.nabor?.trwa && !this.sprawa?.blokujeCien) this.story.update(dt, this.player.x !== bx || this.player.y !== by);
    // Hiding in the bushes: see-through under trees.
    const hidden = !this.player.level && this.city.areaKindsAt(this.player.x, this.player.y + FEET.dy).some((k) => HIDE_IN.has(k));
    // Keep the existing blink for ordinary map transitions.
    this.player.setAlpha(now < this.protectUntil ? 0.45 + 0.55 * Math.abs(Math.sin(now / 120)) : hidden ? (Math.abs(this.city.toLatLon(this.player.x, this.player.y).lat) < 23.5 ? 0.86 : 0.5) : 1);

    this.unstickHero(now);
    if (!podZiemia) {
      this.crossBorder(now);
      this.portsNear(now);
      this.tabliceSwiata(now);
      this.tabliceArmat(now);
    }
    // Selection must trace this frame's pose, including on the very first frame after a turn.
    this.cullFar(now);
    this.updatePosts(now);
    if (consumeHeal() && !this.nocleg) this.healButton();
    if (live() && !this.nocleg) {
      this.updateInteractionTarget();
      const it = consumeInteraction();
      if (it) { if ('target' in it) it.target?.run(); else this.interact(it.x, it.y); }
      if (now >= this.cursorAt) {
        this.cursorAt = now + 100;
        if (window.matchMedia('(hover:hover) and (pointer:fine)').matches)
          updateGameCursor(this.game.canvas, worldInteraction.at?.(mouse.x, mouse.y)?.kind ?? null);
      }
      if (consumeStrong()) this.specjalny(now);
      this.updateZasoby(dt, bx, by);
    }
    // The potion's bonus heart runs out.
    if (this.player.extra && Date.now() > this.player.extraUntil) {
      this.player.extra = 0;
      this.toast('Dodatkowe serduszko z mikstury znikło.', 2000);
      this.emitHud();
    }
    if (consumeAttack() && !zajety && !(weapon && attackAim)) this.normalnyAtak(now, attackAim);
    this.updateRanged(now, bezCelowania || !!this.player.level, weapon, aim);
    const walczy = this.inCombat();
    if (walczy && !this.walczylWczesniej) this.beatNow();
    this.walczylWczesniej = walczy;
    stanGry.walka = walczy;
    if (!this.nocleg) this.cichyZapis(now, walczy);
    this.updateShots(dt);

    const target = new Phaser.Math.Vector2(this.player.x, this.player.y);
    this.loch?.update(now, this.cameras.main, this.player, (x, y) => this.explored.hasCell(Math.floor(x / FOG_CELL), Math.floor(y / FOG_CELL)));
    this.lochy?.update(this.player.x, this.player.y, now);
    this.prolog?.update();
    this.nabor?.update(now, !!this.player.ochronaM);
    this.sprawa?.update(now);
    this.port?.update(now);
    // A tutorial never kills: while the first duty / the recruitment runs, life stops at 1.
    this.player.minHp = this.prolog?.state?.status === 'active' || session.story.nabor?.status === 'aktywny' ? 1 : 0;
    if (this.prolog?.protectingStart) this.noHurtUntil = Math.max(this.noHurtUntil, now + 1000);
    // Underground: none of the surface's life (people, gangs, trees, hunting grounds, training).
    let ruch:RuchUliczny|undefined;
    if(this.city.loch?.kanal){
      if(lochSesja.druzyna){this.surface?.tick(this.enemies,()=>false);this.zapiszSprzetDruzyny(now)}
      else this.posilki?.krok(this.player,dt*1000);
    }
    if (!podZiemia) {
    this.orchards.update(this.player.x, this.player.y, now);
    if (this.chopping.size) this.updateChopping(now);
    this.forest.update(this.player.x, this.player.y, now);
    this.zloza.update(this.player.x, this.player.y, now, (x, y) => pointInPolygon(this.vision, x, y));
    this.landmarks.update(this.player.x, this.player.y);
    this.updateHarvests(now);
    this.updateCzynnosc(now);
    ruch=this.updatePeople(now, dt);
    if (this.duelHp !== null) {
      // Walked away from the duel: the townsman gives up.
      const d = this.enemies.find((e) => e.duel);
      if (!d || Math.hypot(d.x - this.player.x, d.y - this.player.y) > 320) {
        if (d) {
          this.folk.away(d.duel!.folk, false);
          d.destroy();
          this.enemies = this.enemies.filter((e) => e !== d);
        }
        this.duelHp = null;
        this.toast('Przeciwnik zrezygnował z pojedynku.', 2000);
        this.emitHud();
      }
    }
    this.updateEncounters(now, dt);
    }
    this.wychodzenie?.update(this.time.now);
    if (!this.loch) this.clearHomeArea(); // underground the arrival spot is no safe home
    if (this.noweStwory.size && dt && !this.player.ochronaM) {
      this.odstepyStworow(now, dt, true);
      this.noweStwory.clear();
    }
    const chroniony = !!this.player.ochronaM || !!this.player.level || this.przyStalym(this.player.x, this.player.y);
    const chasers = chroniony ? [] : this.enemies.filter(e => this.atakuje(e) && !e.isDead && !this.przyStalym(e.x, e.y));
    for (const s of this.enemies) {
      if (s.isDead || this.player.ochronaM) continue;
      if(this.city.loch?.astral&&s.ownLook)continue;
      if(s.wychodzi) continue;
      if(this.surface?.follow(s,dt)) continue;
      // Scared by the dragon's shadow: running away.
      if (s.fleeUntil && now < s.fleeUntil) {
        const away = new Phaser.Math.Vector2(s.x - this.player.x, s.y - this.player.y).normalize().scale(s.kind.chaseSpeed * 1.3 * PREDKOSC_WROGOW);
        s.vel.set(away.x, away.y);
        this.krokWroga(s, dt);
        s.updateLook();
        s.setDepth(s.y + s.depthOff);
        continue;
      }
      // The story's dragon before the fight (or a friendly one): stays put.
      if (s.peaceful) {
        s.vel.set(0, 0);
        s.setDepth(s.y + s.depthOff);
        continue;
      }
      // Far from the hero: asleep (saves work on phones).
      if (now >= s.pursuitUntil && !this.wilki.get(s)?.inCombat && !this.wilki.get(s)?.returning
        && (Math.abs(s.x - this.player.x) > 380 || Math.abs(s.y - this.player.y) > 380)) continue;
      // Ambient groups and night patrols disengage together, including an attack already telegraphed.
      const uliczny = this.uliczny(s);
      const dom = uliczny && this.chronDom(s);
      const osoba = uliczny && (this.osobaPrzy(s.x, s.y, this.atakuje(s)) ??
        (dom && this.przyDomu(s.x, s.y) ? this.safeAt : undefined));
      if (this.player.level || (uliczny && (chroniony || osoba || (dom && this.przyDomu(this.player.x, this.player.y))))) {
        this.wilki.get(s)?.destroy();
        this.wilki.delete(s);
        s.chasing = false;
        s.pursuitUntil = s.lastProvokedAt = -Infinity;
        s.modelAttack = undefined;
        if (osoba) {
          // A moving NPC can enter the group. Let enemies walk OUT of the buffer.
          s.vel.set(s.x - osoba.x, s.y - osoba.y);
          if (!s.vel.lengthSq()) s.vel.set(1, 0);
          s.vel.normalize().scale(s.kind.wanderSpeed);
          this.krokWroga(s, dt);
        } else {
          s.vel.set(s.home.x - s.x, s.home.y - s.y);
          if (s.vel.length() <= 2) s.vel.set(0, 0);
          else {
            s.vel.normalize().scale(s.kind.wanderSpeed);
            this.krokWroga(s, dt);
          }
        }
        s.updateLook();
        s.setDepth(s.y + s.depthOff);
        continue;
      }
      s.ignoresTraveller = !s.udzial && s.kindId === 'wilk' && s.huntStars === 1 && poziomPostaci(session.exp) >= 10;
      // Where one goes, its friends follow.
      if (!s.ignoresTraveller && !s.chasing && chasers.some((c) => Math.abs(c.x - s.x) < 70 && Math.abs(c.y - s.y) < 70)) s.chasing = true;
      // A dragon in a fight has its own way (claws, backing off, fire).
      if (s.kindId === 'smok' && !this.dragons.has(s)) this.dragonFight(s);
      const dragon = this.dragons.get(s);
      // Łowiska wolves (test pilot): their own telegraph→charge→rest cycle, never the generic touch damage below.
      // New fight (walka/live.ts) and the łowiska: every creature fights readably – telegraph → attack → rest
      // (objects/StworAI.ts), never by touching the hero.
      if ((live() || s.lowisko) && !this.wilki.has(s) && s.kindId !== 'smok' && !s.duel && !s.brain && !this.demoRun?.isDragon(s)) {
        const home = s.lowiskoHome ?? (s.leash ? { x: s.leash.x, y: s.leash.y, r: Math.max(s.leash.r, 40 * PX_PER_M) } : { x: s.home.x, y: s.home.y, r: 90 * PX_PER_M });
        const profil = profilStwora(s.rolaKrypty === 'lucznik' ? 'glut' : s.kindId, s.kind.damage);
        const balans = balansPietra(s.poziomLochu);
        const walka = {
          ...profil,
          predkosc: profil.predkosc * balans.poscig,
          odpoczynekMs: profil.odpoczynekMs * balans.odpoczynek,
        };
        if (s.skokBandytow && walka.rodzaj === 'doskok') {
          walka.skok = {
            odM: 7, zasiegM: 12, predkosc: 32, zapowiedzMs: 950,
            ms: 375, obrazenie: walka.doskok.obrazenie * 1.4, coMs: 6500,
          };
        }
        this.wilki.set(s, new StworAI(this.wilkHost(() => s.power ?? 1, s.udzial), s, home, walka));
      }
      const wilk = this.wilki.get(s);
      if (dragon) dragon.update(now, dt);
      else if (wilk) wilk.update(now, dt);
      else if (s.brain) s.brain(now);
      else s.think(target, now);
      // A lethal attack can dismiss the whole group during its own AI update.
      if (this.naNoszach) return;
      if (!s.active) continue;
      const ruch = s.mnoznikRuchu(now); // frost / lightning (walka/magiaZywiolow.ts)
      if (ruch < 1) s.vel.scale(ruch);
      this.krokWroga(s, dt);
      s.updateLook();
      s.setDepth(s.y + s.depthOff);
      if (now < this.noHurtUntil) continue; // just back from a talk: a moment of peace
      if (dragon || wilk || s.elzet || s.cwiczebny) continue; // their own attack deals the damage, not touching them
      if (s.duel && Phaser.Math.Distance.Between(s.x, s.y, this.player.x, this.player.y) < 5 + s.size) {
        // A duel takes the purple hearts, never the real ones.
        if (this.player.hurt(new Phaser.Math.Vector2(s.x, s.y), now, 0)) {
          const pending = this.duelCarry + s.duel.dmg;
          const dmg = Math.floor(pending);
          this.duelCarry = pending - dmg;
          this.duelHp = Math.max(0, (this.duelHp ?? 0) - dmg);
          this.emitHud();
          if (this.duelHp <= 0) this.endDuel(s, false);
        }
        continue;
      }
      if (s.isDazed(now)) continue; // dazed by the stunning essence: can't strike
      if (Phaser.Math.Distance.Between(s.x, s.y, this.player.x, this.player.y) < 5 + s.size) {
        // Armour mitigates physical damage before fractions of hearts accumulate.
        const pending = this.damageCarry + poPancerzu(s.kind.damage * (s.power ?? 1) * session.level.obrazenia, defense(), s.kindId !== 'wodnik', ochronaEliksiru());
        const dmg = Math.floor(pending);
        if (this.player.hurt(new Phaser.Math.Vector2(s.x, s.y), now, dmg, s.berserk ? 1 / BERSERKER.szybciej : 1)) {
          this.damageCarry = pending - dmg;
          this.emitHud();
          if (this.player.isDead) this.onPlayerDeath();
        }
      }
    }
    if (!this.player.ochronaM) this.odstepyStworow(now, dt);
    this.positionCrossing();
    if (live()) this.rysujHpNad(walczy);

    if (this.nocleg) this.updateCamp(delta, now);
    if (now < this.player.stunnedUntil || this.player.isDead) this.wyczyscCelowanie();
    this.ludzik3d?.update(this.player, dt, hold.active ? this.celowanieReczne.poza : undefined,
      this.krokAtaku);
    this.ulica(now,dt,ruch);
    this.aktualizujZoom(delta, walczy);
    this.oprawa?.update();
    this.sladyStrzal?.update(live() && !this.player.level ? this.celPaska() : undefined);
    this.magia?.update(now);
    const covered = this.mapView.sniegW(this.player.x, this.player.y) >= PELNY_SNIEG;
    this.slady?.update(this.player.x, this.player.y, this.player.depth, covered);
    this.kamieniePolne?.update(this.player.x, this.player.y);
    this.dekoracje?.update(this.player.x, this.player.y, now, 1 - Math.max(0, Math.min(1, this.fogView?.daylight ?? 1)));
    if (this.otoczenie && now >= this.odglosyAt) { this.odglosyAt = now + 400; this.otoczenie.update(this.okolica(), now); }
    this.karawany?.update(zajety ? 0 : delta/1000, this.player, this.kameraTerenu?.quarter ?? 0);
    this.herds?.update(this.player.x,this.player.y,now,delta,this.kameraTerenu?.quarter??0);
    this.ptaki?.update(this.player.x, this.player.y, now);
    this.trawaPrzod?.update(this.player.x, this.player.y, this.player.depth, !this.player.isDead && !covered);
    this.updateMythic(now);
    if (this.loch) this.updateResidents(now, dt);
    this.updateFog();
    this.weatherFx.podZiemia=!!this.city.loch || this.player.level===-1;
    this.weatherFx.update(dt, this.cameras.main, this.player, now, this.fogView.daylight);
    if(!this.view3d){
      this.stworyChibi?.update(this.enemies, now);
      this.ludzieChibi?.update();
    }
    this.drawMagic(now);
    if (this.nocleg?.settled) return;

    this.animateCrops(now);
    for (const e of this.enemies) {
      e.oznaczWroga(!this.view3d && !e.peaceful && !e.duel && !e.kukla && !e.cwiczebny &&
        !e.nietykalny && !e.podZiemia && !e.mimikra);
    }
    this.updateStany(now);
    aktualizujEfekty(now);
    if (!this.loch) {
      this.smokiNaMapie?.update(this.player.x, this.player.y);
      this.smokiNaMapie?.dym(this.time.now);
      this.zlozaPierwotne?.update();
    }
    this.cudaWTerenie?.update(this.player.x, this.player.y, now, this.cameras.main.worldView);
    this.wielkieWodospady?.update(this.player.x, this.player.y, now, this.cameras.main.worldView);
    this.pierwszyWidok(now);
    this.zabytki.update(this.player.x, this.player.y);
    // Loot slides to the hero from a few metres (a light magnet), but only once it has landed.
    // A trunk drop can unlock before the hero falls asleep. Keep it on the ground.
    if (!this.player.level) animujLup(this.pickups, { x: this.player.x, y: this.player.y + 4 }, this.time.now,
      Math.min(0.05, delta / 1000), i => !this.nocleg && !i.getData('warned') && !this.player.isDead);
    for (const item of [...this.pickups]) {
      if (this.nocleg || this.time.now < ((item.getData('gotowyAt') as number | undefined) ?? 0)) continue;
      if (Phaser.Math.Distance.Between(item.x, item.y, this.player.x, this.player.y + 4) < 10) this.collect(item);
    }

    if (!this.player.level) this.checkGoals();
    this.updateBubbles();
    if (this.city.peaks.length) this.updatePeaks();
    this.updateCuda(now);
    if (now > this.trailAt) {
      // Where the hero walks, for bug reports (log.ts).
      this.trailAt = now + 20_000;
      note(`jestem: ${this.whereText()}`);
    }

    if (this.challenge) this.updateChallenge(now);
    this.hudTimer -= delta;
    if (this.hudTimer <= 0) {
      this.hudTimer = this.challenge ? 100 : 400;
      this.emitHud();
    }
  }

  private noweStwory = new Set<Enemy>();

  /** Resolve the ground footprint after normal movement, before drawing. Only a
   * newly placed actor may take a larger first step. Never move its home/party ID. */
  private odstepyStworow(now: number, dt: number, start = false) {
    if (!dt || !this.enemies.length) return;
    const grupa = new Odstepy<Enemy | Player>(PX_PER_M);
    const p = this.player;
    if (!p.level && !p.isDead) grupa.dodaj(p, 0, 0);
    for (const s of this.enemies) {
      if (!s.active || s.isDead || s.inAir || s.podZiemia || s.partyHit ||
          Math.abs(s.x - p.x) > 380 || Math.abs(s.y - p.y) > 380) continue;
      const stoi = (start && !this.noweStwory.has(s)) || s.peaceful || s.cwiczebny || s.mimikra || s.brain ||
        s.kindId === 'smok' || s.isDazed(now) || s.ogluszony(now) || this.wilki.get(s)?.zajetyAtakiem;
      const limit = stoi ? 0 : (start ? 14 : Math.min(1, dt * 10)) * PX_PER_M * s.mnoznikRuchu(now);
      grupa.dodaj(s, promienM(s.kind.scale) * PX_PER_M, limit);
    }
    grupa.rozsun((a, x, y) => {
      if (a === p) return false;
      const s = a as Enemy;
      const n = Math.ceil(Math.hypot(x - s.x, y - s.y));
      const ulica = this.uliczny(s);
      for (let i = 1; i <= n; i++) {
        const xx = s.x + (x - s.x) * i / n, yy = s.y + (y - s.y) * i / n;
        if (!this.freeFeet(xx, yy + FEET.dy) || (ulica && this.blizejChronionych(s, s.x, s.y, xx, yy))) return false;
      }
      s.setPosition(x, y).setDepth(y + s.depthOff);
      return true;
    });
  }

  /** Check the actual slide along walls, also on retreat and knockback.
   * If a tile introduced a resident next to us, only accept steps away. */
  private blizejChronionych(s: Enemy, x: number, y: number, nx: number, ny: number) {
    const q = this.osobaPrzy(nx, ny, this.atakuje(s));
    const blizej = (p: {x:number; y:number}) =>
      Math.hypot(nx - p.x, ny - p.y) <= Math.hypot(x - p.x, y - p.y);
    return (q && blizej(q)) || (this.chronDom(s) && this.przyDomu(nx, ny) && blizej(this.safeAt));
  }

  private krokWroga(s: Enemy, dt: number) {
    if (!this.uliczny(s)) return this.moveActor(s, dt);
    const n = Math.max(1, Math.ceil(s.vel.length() * dt));
    for (let i = 0; i < n; i++) {
      const { x, y } = s;
      this.moveActor(s, dt / n);
      if (this.blizejChronionych(s, x, y, s.x, s.y)) {
        s.setPosition(x, y);
        s.vel.set(0, 0);
        break;
      }
    }
  }

  /** Street groups turn away in their movement loop and retain their gang membership. */
  private clearHomeArea() {
    const r = HOME_SAFE_M * PX_PER_M;
    for (const e of this.enemies) {
      const { x, y } = this.safeAt;
      if (e.isDead || Math.abs(e.x - x) > r || Math.abs(e.y - y) > r ||
          this.uliczny(e) || e.cwiczebny || !this.chronDom(e)) continue;
      if (Math.hypot(e.x - x, e.y - y) > r) continue;
      this.enemies = this.enemies.filter((x) => x !== e);
      this.tweens.add({ targets: e, alpha: 0, scaleX: e.scaleX * 0.25, scaleY: e.scaleY * 0.25, duration: 250, onComplete: () => e.destroy() });
    }
  }

  /** Mythic weapons: the glowing sword shines, the thunder sword strikes by itself. */
  private updateMythic(now: number) {
    const swieci = efektBroni('swiatlo');
    this.glow.setVisible(swieci);
    if (swieci) {
      this.glow.setPosition(this.player.x, this.player.y);
      this.glow.setAlpha(0.55 + 0.15 * Math.sin(now / 250));
      this.glow.setDepth(this.player.y - 1);
    }
    if (this.player.ochronaM || this.player.level || !efektBroni('pioruny') || now - this.lastBolt < PIORUNY.co) return;
    const range = PIORUNY.zasiegM * PX_PER_M;
    // The weakest enemy in reach (so strikes finish foes off), nearest first on a tie.
    let foe: Enemy | null = null;
    let best = Infinity;
    for (const e of this.enemies) {
      if (e.isDead || !e.visible) continue;
      const d = Phaser.Math.Distance.Between(e.x, e.y, this.player.x, this.player.y);
      if (d > range) continue;
      const score = e.hp * 1000 + d;
      if (score < best) {
        best = score;
        foe = e;
      }
    }
    if (!foe) return;
    this.lastBolt = now;
    this.drawBolt(foe.x, foe.y);
    if (foe.hit(new Phaser.Math.Vector2(foe.x, foe.y - 10), now, PIORUNY.obrazenia, { rodzaj: 'magia', bohater: true, zywiol: 'piorun' })) this.onEnemyKilled(foe);
  }

  /** A zigzag of light from the sky onto (x, y). */
  private drawBolt(x: number, y: number) {
    const g = this.add.graphics().setDepth(1_060_000);
    const pts: [number, number][] = [];
    for (let i = 0; i <= 7; i++) pts.push([x + (i === 7 ? 0 : (Math.random() - 0.5) * 14), y - 90 + (i * 90) / 7]);
    for (const [w, c] of [[5, 0x6fb7ff], [2, 0xffffff]] as const) {
      g.lineStyle(w, c, 1);
      g.beginPath();
      g.moveTo(pts[0][0], pts[0][1]);
      for (const p of pts.slice(1)) g.lineTo(p[0], p[1]);
      g.strokePath();
    }
    g.fillStyle(0xcfe6ff, 0.7);
    g.fillCircle(x, y, 7);
    this.cameras.main.flash(60, 180, 210, 255, false);
    this.tweens.add({ targets: g, alpha: 0, duration: 260, onComplete: () => g.destroy() });
  }

  /** Recomputes what the hero sees and hides whatever is outside of it. */
  /**
   * The cone by difficulty (`widok`): its angle, and on "ekran" levels a reach to the screen's edge
   * (half its diagonal, at least WIDOK.ekranMin× the old range, at most WIDOK.maks px).
   */
  private viewCone() {
    // Underground: the lamp and torches reach only so far (the walls stop sight anyway).
    if (this.loch) return { half: Math.PI + 0.5, range: LOCH.wzrokM * PX_PER_M };
    const v = this.cameras.main.worldView;
    const edge = Math.hypot(v.width, v.height) / 2;
    // Owner, 5 Oct 2026: no fog from the hero's sight any more – all around, to the screen's corners; only
    // buildings block it (the rays stop at walls). The difficulty's cone (`widok`) is no longer used here.
    if (WIDOK.wszedzie) return { half: Math.PI + 0.5, range: Math.min(WIDOK.maksWszedzie, Math.max(BASE_VIEW_RANGE * WIDOK.ekranMin, edge * 1.05)) };
    const w = session.level.widok ?? { stopnie: 116, ekran: false };
    const range = w.ekran ? Math.min(WIDOK.maks, Math.max(BASE_VIEW_RANGE * WIDOK.ekranMin, edge)) : BASE_VIEW_RANGE;
    return { half: (w.stopnie / 2) * (Math.PI / 180), range };
  }

  // The slider can refresh both layers while paused without advancing gameplay or exploration.
  drawLighting(preview = false) {
    const p = this.player, teraz = this.time.now, cam = this.cameras.main.worldView;
    if (this.noc) odcinek('noc', () => {
      const off=obrotOsi(.27*p.lift,-p.lift,-(this.kameraTerenu?.quarter??0));
      this.noc!.swiatla = [...(this.lochy?.swiatla() ?? []), ...(this.dekoracje?.swiatla() ?? [])];
      this.noc!.update(teraz,this.cameras.main,{x:p.x+off.x,y:p.y+off.y},
        (1-this.fogView.daylight)*(1-(this.mapView.crossingView?.indoor??0)), this.nocleg?.camp.light);
    });
    const fv = this.mglaWidok;
    const armaty = this.artillery?.odkryteWMgle() ?? [];
    if (preview || this.wzrokAt === teraz || Math.abs(cam.x - fv.x) > 24 || Math.abs(cam.y - fv.y) > 24 || cam.width !== fv.w || teraz - fv.at > 1000 || teraz < fv.at || armaty.length !== fv.armaty) {
      odcinek('mgla', () => this.fogView.update(this.cameras.main, this.vision, this.seenNow, armaty));
      this.mglaWidok = { x: cam.x, y: cam.y, w: cam.width, at: teraz, armaty: armaty.length };
    }
  }

  private updateFog() {
    const p = this.player;
    const a = Math.atan2(p.facing.y, p.facing.x);
    const lv = this.lastVision;
    // (written as !(<=) so the first frame, with NaN, always computes)
    // The sight and the fog picture are worked out at most every FOG_ODSTEP_MS (owner, 27 Oct 2026: the game stuttered on
    // phones – both were redone on every frame while walking). The fog picture is pinned to the map, so between updates
    // nothing jumps; only the cut-out trails the hero by a few px. Standing still, nothing is redone at all.
    const teraz = this.time.now;
    const ruszyl = !(Math.abs(p.x - lv.x) <= 0.5 && Math.abs(p.y - lv.y) <= 0.5 && Math.abs(a - lv.a) <= 0.01);
    if (!this.vision.length || (ruszyl && teraz - this.wzrokAt >= FOG_ODSTEP_MS)) {
      this.wzrokAt = teraz;
      this.seenNow = new Set();
      const t0 = performance.now();
      this.vision = visionPolygon(this.city, this.explored, p.x, p.y + 2, a, efektBroni('swiatlo') ? SWIATLO : 1, this.seenNow, session.level.tyl, this.viewCone());
      dodaj('wzrok', performance.now() - t0);
      for (const b of this.seenNow) {
        if (this.seenEver.has(b)) continue;
        this.seenEver.add(b);
        markBuilding(this.explored, this.city, b);
      }
      this.lastVision = { x: p.x, y: p.y, a };
    }
    this.drawLighting();
    for (const e of this.enemies) if (!e.isDead) e.setVisible(!e.inAir && pointInPolygon(this.vision, e.x, e.y));
    // Off-screen pickups are simply hidden (no polygon test); hundreds of ripe crops on allotments (report 56).
    const v = this.cameras.main.worldView;
    for (const i of this.pickups) {
      const onScreen = i.x > v.x - 20 && i.x < v.right + 20 && i.y > v.y - 20 && i.y < v.bottom + 30;
      i.setVisible(onScreen && pointInPolygon(this.vision, i.x, i.y));
      (i.getData('glow') as Phaser.GameObjects.Image | undefined)?.setVisible(i.visible);
      pokazFx(i, i.visible);
    }
  }

  /** Ripe crops on screen: the glow pulses and the plant bobs now and then (one loop instead of two tweens each). */
  private animateCrops(now: number) {
    for (const i of this.pickups) {
      const glow = i.getData('glow') as Phaser.GameObjects.Image | undefined;
      if (!glow || !i.visible) continue;
      const faza = i.getData('faza') as number, okres = i.getData('okres') as number;
      glow.setAlpha(0.62 + 0.23 * Math.sin((now + faza) / 160));
      const t = ((now + faza) % okres) / 220;
      i.setScale(i.scaleX, (i.getData('sy') as number) * (t < 2 ? 1 + 0.18 * Math.sin((t * Math.PI) / 2) : 1));
    }
  }

  /** Moves a sprite by its velocity, sliding along walls, buildings and water. */
  /** Can feet stand at this point (map, trees, training stations, landmarks)? */
  private karawany?: Karawany;
  private herds?: StadaGorskie;
  private falls!: Wodospady;
  private wielkieWodospady?: WielkieWodospady;
  /** Piramidy, wieża Eiffla, baobaby… stojące w świecie (scenes/CudaWTerenie.ts). */
  private cudaWTerenie?: CudaWTerenie;
  private brod!: Brod;
  private crossingOrigin = .5;
  private positionCrossing() {
    const p=this.player;
    p.setDepth(p.level ? 970000 : p.y);
    this.falls.draw(this.time.now,this.kameraTerenu?.quarter??0);
    this.brod.update(p,p.y+FEET.dy,this.time.now,this.kameraTerenu?.quarter??0);
    if(!this.ludzik3d){
      if(p.immersion)p.setCrop(0,0,p.frame.width,Math.max(1,p.displayOriginY+(FEET.dy-p.immersion)/p.scaleY));
      else if(p.isCropped)p.setCrop();
    }
    const previous=p.lift;
    p.lift=this.mapView.crossingView?.update(p.x,p.y+FEET.dy,p.level,this.kameraTerenu?.quarter??0,this.currentStructure()) ?? 0;
    if (!this.ludzik3d && (p.lift || previous)) {
      p.setOrigin(.5-.27*p.lift/p.displayWidth,this.crossingOrigin+p.lift/p.displayHeight);
    }
  }

  private freeFeet(x: number, y: number, hero=false) {
    return (hero ? this.city.heroFree(x,y,FEET.hw,FEET.hh) : this.city.isFree(x, y, FEET.hw, FEET.hh)) && !this.orchards.blocked(x, y) && !this.forest.blocked(x, y) && !this.mapView.korony.blocked(x, y) && !this.training.blocked(x, y) && !this.landmarks.blocked(x, y) && !this.wiataBlokuje(x, y, hero);
  }
  /** Wypożyczalnia to bryła; bohater, którego zastała w środku (wczytana mapa), może z niej wyjść. */
  private wiataBlokuje(x: number, y: number, hero: boolean) {
    return this.stacje.lista.some((s) => wWiacie(s, x, y) && !(hero && wWiacie(s, this.player.x, this.player.y + FEET.dy)));
  }

  private currentStructure(){
    const p=this.player;
    if(!p.level)return;
    const a=p.structure;
    if(a?.level===p.level){
      const q=a.project(p.x,p.y+FEET.dy);
      if(a.inside(q.s,q.d))return a;
    }
    return this.city.crossings?.at(p.level,p.x,p.y+FEET.dy);
  }

  // Feet tests used for sliding are speculative. Commit only the actual segment.
  // Dodge, walking and the velocity from Player.hurt all go through this sweep.
  private tryFeet(x:number,y:number,commit:boolean) {
    const p=this.player, c=this.city.crossings;
    if (!c || (!p.level && !c.near(p.x,p.y))) return (!this.pojazd || this.city.dlaPojazdu(x,y,0)) && this.freeFeet(x,y,true);
    const structure=this.currentStructure();
    const next=c.step(p.level,p.x,p.y+FEET.dy,x,y,FEET.hw,structure);
    if (next===null || (this.pojazd && !this.city.dlaPojazdu(x,y,next))) return false;
    if (next ? !this.city.ready({x0:x-FEET.hw,y0:y-FEET.hh,x1:x+FEET.hw,y1:y+FEET.hh}) : !this.freeFeet(x,y,true)) return false;
    if (commit) {
      p.structure=next ? structure??c.at(next,x,y) : undefined;
      p.level=next;
    }
    return true;
  }

  private moveActor(a: Player | Slime, dt: number, walking = false) {
    // Slow frames and knockback use the same subpixel sweep as a dodge.
    const n=a===this.player ? Math.max(1,Math.ceil(a.vel.length()*dt)) : Math.max(1, Math.ceil(dt / .05));
    // Only the accepted substeps count. Corrections, camera changes and teleports happen outside this sweep.
    const parowy = a===this.player && this.pojazd==='hulajnoga';
    const speed = parowy ? a.vel.length() : 0;
    for (let i = 0; i < n; i++) {
      if (parowy && !piec.paliwo) break;
      const x = a.x, y = a.y;
      // Cap the last substep before collision resolution. Charge only the
      // resulting movement, including sliding along walls and braking.
      this.moveSegment(a, speed ? Math.min(dt/n,piec.metry*PX_PER_M/speed) : dt/n);
      if (walking || parowy) {
        const m=Math.hypot(a.x-x,a.y-y)/PX_PER_M;
        if (walking) this.player.krokOchrony(m);
        if (parowy) {
          piec.jedz(m);
          if (!piec.paliwo) {
            a.vel.set(0,0);
            this.naped.stop();
            this.zapisSpotkania();
            this.toast(tx('Piec wygasł.', 'Out of fuel.'),3000);
            break;
          }
        }
      }
    }
  }

  private moveSegment(a: Player | Slime, dt: number) {
    const dx = a.vel.x * dt;
    const dy = a.vel.y * dt;
    const fy = a.y + FEET.dy;
    const free = (x: number, y: number, commit=true) => a===this.player
      ? this.tryFeet(x,y,commit) : this.freeFeet(x,y);
    // The whole step first: on a narrow diagonal way (a footbridge over water) each single-axis half-step pushes a
    // corner of the feet over the edge, so moving x then y left the hero stuck mid-bridge (report 64, 12 Oct 2026).
    if (dx && dy && free(a.x + dx, fy + dy)) {
      a.x += dx;
      a.y += dy;
      return;
    }
    // Blocked straight ahead: try the step turned a little either way, so the hero slips into a narrow way
    // instead of stopping at its edge. In a tight lane that runs at an odd angle (between a fence and a wall) a small
    // turn isn't enough, so the angle grows up to ~80° – anything that still goes the way he pushes (never back).
    // Rule: what the hero could walk into he must be able to walk out of with ordinary keys (worek, point 8).
    if (a === this.player && (dx || dy)) {
      const slideX = dx !== 0 && free(a.x + dx, fy, false), slideY = dy !== 0 && free(a.x, fy + dy, false);
      if (!slideX && !slideY) {
        for (const t of OBROTY_KROKU) {
          const c = Math.cos(t), s = Math.sin(t);
          const rx = dx * c - dy * s, ry = dx * s + dy * c;
          if (free(a.x + rx, fy + ry)) {
            a.x += rx;
            a.y += ry;
            return;
          }
        }
      }
    }
    if (dx && free(a.x + dx, fy)) a.x += dx;
    if (dy && free(a.x, fy + dy)) a.y += dy;
  }

  /** Music observes encounter state, never the generic proximity/save restriction. */
  musicState() {
    if (this.leaving || this.player.isDead) return null;
    return { underground: !!this.city?.loch,
      combat: this.duelHp !== null || this.atakiWrecz > 0 || this.atakiDystans > 0
        || [...this.wilki.values()].some(ai => ai.inCombat)
        || [...this.dragons.keys()].some(e => e.active && !e.isDead && Math.hypot(e.x - this.player.x, e.y - this.player.y) < 180),
    };
  }

  // ------------------------------------------------------------------ combat

  /**
   * A character a swing lands on (or who stands right by the hero): the dog,
   * Margo, grandparents, riddle-givers, townsfolk, sports people, the wizard.
   * Talking starts with a swing, not by bumping into them.
   */
  private talkableAt(x: number, y: number, r: number): (() => void) | null {
    const robot = this.elzet?.talkAt(x, y, r);
    if (robot) return robot;
    const fixed = this.fixed.at(x, y, r);
    if (fixed) return () => this.fixed.talk(fixed);
    const npc = this.npcs.at(x, y, r);
    if (npc) return () => this.openRiddle(npc);
    const person = this.duelHp === null ? this.folk.at(x, y, r) : null;
    if (person) return () => this.talkToFolk(person);
    const sporty = !this.challenge ? this.training.npcAt(x, y, r) : null;
    if (sporty) return () => this.talkSport(sporty);
    if (this.story.wizardAt(x, y, r)) return () => this.story.talkToWizard();
    return this.etapy.talkAt(x, y, r);
  }

  /** The skill of the weapon in the main hand (sword, bow or wand). */
  private healing?: ReturnType<typeof bindHealing>;
  private leechSwing() {
    const id=gear.equip.bron;
    return id?.includes('~') && id.includes('wampir') && !isBroken(id) && !weaponRequirement(id) ? {weapon:id} : undefined;
  }
  private handSkill(): Umiejetnosc {
    const r = rangedWeapon();
    return r ? (r.rodzaj === 'magia' ? 'magia' : 'luk') : 'miecz';
  }

  /** "pudło!" floating up over an enemy that was missed. */
  private missText(x: number, y: number, scale=1) {
    const offset=12+4*scale;
    if (comicHud && live()) { comicBurst(this, x, y, 'miss', 0, { nad: offset }); return; }
    const t = this.add
      .text(0, -offset, 'pudło!', { fontFamily: 'Jersey Exp, sans-serif', fontSize: '7px', color: '#e8e4f0', stroke: '#1e1a24', strokeThickness: 3, resolution: 4 })
      .setOrigin(0.5, 1)
      .setDepth(1_060_000);
    const group = this.add.container(x,y,[t]).setDepth(1_060_000).setData('dymek', true);
    this.tweens.add({ targets: t, y: -offset-10, alpha: 0, duration: 650, onComplete: () => group.destroy() });
  }

  /** `strong`: a strong attack (held WALKA.mocnyPoMs): harder, further, sure to land, and never a talk or a door. */
  /** The reach of a sword swing (px), `far` × for a strong blow. */
  private swingReach(far = 1) {
    return (PLAYER.attackReach + PLAYER.attackRadius) * this.player.reach * far;
  }

  private shotRange(skill: 'luk' | 'magia', strong = false) {
    return (live() ? zasiegDystansu(skillLevel(skill), this.swingReach(), strong)
      : skill === 'magia' ? MAGIC_RANGE : ARROW_RANGE) * (skill === 'luk' ? WALKA.luk.zasiegMnoznik : 1);
  }

  /** The nearest seen, living, hostile enemy within `range` of the hero (null: none). */
  private nearestFoe(range: number) {
    let best: Enemy | null = null;
    let bd = Infinity;
    for (const e of this.enemies) {
      if (e.isDead || e.peaceful || !e.visible) continue;
      const d = Math.hypot(e.x - this.player.x, e.y - (this.player.y + 2)) - e.size;
      if (d >= range) continue;
      // A real opponent beats the training dummy whatever the distance.
      if (!best || (best.kukla && !e.kukla) || (!!best.kukla === !!e.kukla && d < bd)) [best, bd] = [e, d];
    }
    return best;
  }

  /** Turns the hero to the nearest enemy in reach (×1.5), so the swing goes at it and not at a tree. */
  private faceFoe(far = 1) {
    const foe = this.nearestFoe(this.swingReach(far) * 1.5);
    if (foe) this.player.face(foe.x - this.player.x, foe.y - (this.player.y + 2));
  }

  /** A swing at nothing to fight (owner, 6 Oct 2026): only a faint trace of the arm's sweep, no weapon picture. */
  private faintSwing(aim: number) {
    const g = this.add.graphics().setDepth(this.player.depth + 1);
    const r = this.swingReach() * 0.6, half = 0.7;
    g.lineStyle(1, 0xffffff, 0.35);
    g.beginPath();
    g.arc(this.player.x, this.player.y - 2, r, aim - half, aim + half);
    g.strokePath();
    this.tweens.add({ targets: g, alpha: 0, duration: 140, onComplete: () => g.destroy() });
  }

  /**
   * New controls (walka/live.ts): a double tap/click at screen (sx, sy) – or E, (-1, -1) = right by the hero –
   * starts what is there: a talk, home, a stall, a train/cart, a door, or the quest spot the hero stands at.
   */
  private interact(sx: number, sy: number) {
    if (this.player.level) return;
    if (live()) {
      if (sx >= 0) { worldInteraction.at?.(sx, sy)?.run(); return; }
      // Revalidate this exact identity. Never replace a vanished target during an action.
      const selected=this.interactionSelection.id;
      const t=this.interactionCandidates().find(t=>t.id===selected);
      if(t) this.runInteractionTarget(t);
      return;
    }
    if (this.story.busy || this.demoRun?.busy || this.witam) return;
    const near = sx < 0;
    const w = near
      ? this.player.hitPoint()
      : new Phaser.Math.Vector2(this.punktMapy(sx,sy));
    this.clickWorld = near ? null : { x: w.x, y: w.y };
    const far = Math.hypot(w.x - this.player.x, w.y - this.player.y) > INTERAKCJA_PX;
    this.rozmowca = null;
    if (!far) {
      if (!near) this.player.face(w.x - this.player.x, w.y - (this.player.y + 2));
      // Quest spots first: the hero went there to do exactly that.
      if (this.questTap()) return;
      if (this.interactChain(w, false, false)) return;
      // Nothing at the tap: maybe right by the hero.
      if (!near && this.interactChain(this.player.hitPoint(), false, false)) return;
      return;
    }
    // Too far: say so if there is something to talk to or go into there.
    if (this.prolog?.interactionAt(w.x, w.y) || this.nabor?.interactionAt(w.x, w.y) || this.talkableAt(w.x, w.y, 14) || this.city.places.some((q) => Math.hypot(q.door.x - w.x, q.door.y - (w.y + FEET.dy)) < DOOR_RADIUS) || this.cartAt(w.x, w.y) || this.pociagi?.stacjaPrzy(w.x, w.y)) this.toast('👣 Podejdź bliżej.', 1200);
  }

  private interactionSelection = new InteractionSelection();
  private interactionOutline = new InteractionOutline();
  private readonly placeSigns = new Map<string, { place: CityPlace; board: Phaser.GameObjects.Image; foot: Phaser.GameObjects.Image }>();
  private imieCelu: string | null = null;
  private odWyboru = 0;
  private interactionMark?: Phaser.GameObjects.Graphics;
  private interactionLabel?: Phaser.GameObjects.Text;

  // The actual 74 px door check still runs at the current pose. Only the
  // broad search is shared until we leave the margin or the map gains places.
  private okolicaDrzwi?:{city:CityMap; n:number; x:number; y:number; lista:CityPlace[]};
  private pobliskieDrzwi(){
    const {x,y}=this.player, city=this.city, n=city.places.length, cache=this.okolicaDrzwi;
    if(cache && cache.city===city && cache.n===n && Math.abs(cache.x-x)<74 && Math.abs(cache.y-y)<74)
      return cache.lista;
    const lista=city.places.filter(p=>Math.abs(p.door.x-x)<148 && Math.abs(p.door.y-y)<148);
    this.okolicaDrzwi={city,n,x,y,lista};
    return lista;
  }
  private interactionCandidates(): InteractionTarget[] {
    if (this.player.level) return [];
    const out: InteractionTarget[]=[];
    if(this.city.loch?.astral&&this.astralScroll)out.push(this.astralScroll);
    const add=(id:string, p:{x:number;y:number}, kind:InteractionTarget['kind'], name:string, run:()=>void, range=36)=>{
      const dx=p.x-this.player.x,dy=p.y-this.player.y;
      if(dx*dx+dy*dy>(INTERAKCJA_PX+4)**2)return;
      out.push({id,x:p.x,y:p.y,kind,label:name,run,range});
    };
    if (!this.loch) for (const z of this.zloza?.lista ?? []) if (this.zloza.dostepne(z)) add(`ore:${z.id}`, z, 'use', 'Złoże żelaza', () => this.mine(z), 28);
    out.push(...(this.port?.targets()??[]), ...this.etapy.interactionTargets(), ...(this.prolog?.interactionTargets()??[]), ...(this.nabor?.interactionTargets()??[]), ...(this.sprawa?.interactionTargets()??[]));
    for(const n of this.npcs.list) add(`riddle:${n.id}`,n,'talk',n.name,()=>this.openRiddle(n));
    for(const n of this.fixed.interactionPeople())add(`fixed:${n.id}`,n,'talk',n.name,()=>this.fixed.talk(n));
    if(this.duelHp===null)for(const n of this.folk.interactionPeople())add(`folk:${n.id}`,n,'talk',n.name,()=>this.talkToFolk(n));
    if(!this.challenge)for(const n of this.training.visibleNpcs())add(`sport:${n.x}:${n.y}`,n,'talk',tx('Trener','Coach'),()=>this.talkSport(n));
    const robot=this.elzet?.interactionTarget();if(robot)out.push(robot);
    out.push(...(this.zlozaPierwotne?.interactionTargets()??[]));
    const wizard=this.story.wizardSpot();if(wizard)add('wizard',wizard,'talk',tx('Mag','Wizard'),()=>this.story.talkToWizard());
    for(const w of this.wlazy)if(w.numer>=3 && !w.alarm && Math.hypot(w.x-this.player.x,w.y-this.player.y)<=9*PX_PER_M &&
      // Najpierw to, co leży przy samym wejściu (podnieś kratę, zatkaj wyrwę).
      !this.scenki?.cele(this.player.x,this.player.y).some(c=>Math.hypot(c.x-w.x,c.y-w.y)<4))
      add('kanal:'+w.id,w,'enter',TEKSTY_WEJSC[PODZIEMIE[w.wejscie.typ]].nazwa()+' '+'★'.repeat(w.numer),()=>this.przyWlazie(w),9*PX_PER_M);
    for(const w of this.lochy?.lista??[])add(`dungeon:${w.id}`,w,'enter',w.misja?.nazwa??w.nazwa??(w.dom?tx('Zajęty dom','Occupied house'):w.rodzaj==='jaskinia'?tx('Jaskinia','Cave'):w.rodzaj==='kopalnia'?tx('Kopalnia','Mine'):tx('Piwnica','Cellar')),()=>this.lochDotyk(new Phaser.Math.Vector2(w.x,w.y-FEET.dy),w));
    if(this.loch) {
      const l=this.loch;
      const dom=!!l.plan.dom,pz=l.plan.poziom;
      add('dungeon:stairs',l.schody,'enter',l.plan.kanal?TEKSTY_WEJSC[l.plan.kanal].wyjscie():l.plan.mur?tr(FORT_TEKSTY.zejscie):dom?(pz===1?tx('Drzwi','Door'):pz===0?tx('Schody w górę','Stairs up'):tx('Schody w dół','Stairs down')):l.otwory?OTWORY_TEKSTY.wyjscie:pz>1?tx('Schody w górę','Stairs up'):tx('Wyjście','Exit'),()=>this.lochDotyk(new Phaser.Math.Vector2(l.schody.x,l.schody.y)));
      const zej=l.zejscie;if(zej)add('dungeon:down',zej,'enter',l.plan.mur?tr(FORT_TEKSTY.zejscie):l.otwory?OTWORY_TEKSTY.wDol:dom&&!l.plan.kanal?tx('Schody w górę','Stairs up'):LOCH_TEKSTY.zejscieNizej,()=>this.lochDotyk(new Phaser.Math.Vector2(zej.x,zej.y)));
      const pw=l.piwnica;if(pw)add('dungeon:cellar',pw,'enter',tx('Piwnica','Cellar'),()=>this.lochDotyk(new Phaser.Math.Vector2(pw.x,pw.y)));
      const wy=l.wyrwa;if(wy)add('dungeon:breach',wy,'enter',tx('Wyrwa','Breach'),()=>this.lochDotyk(new Phaser.Math.Vector2(wy.x,wy.y)));
      const sz=l.szyb;if(sz)add('dungeon:shaft',sz,'use',tx('Szyb','Shaft'),()=>this.lochDotyk(new Phaser.Math.Vector2(sz.x,sz.y)));
      for(const z of l.zyly)if(l.zylaDostepna(z))add(`vein:${z.i}`,{x:z.x,y:z.y+l.plan.T*0.5},'use',ZYLY_TEKSTY.nazwa(z.s),()=>this.kopZyle(z),28);
      if(!out.some(t=>t.id==='prolog:chest')&&(this.city.loch?.tutorial||(l.skrzyniaPowod()!=='pusta'&&l.skrzyniaPowod()!=='brak')))add('dungeon:chest',l.skrzynia,'use',tx('Skrzynia','Chest'),()=>this.otworzSkrzynieLochu());
    }
    for (const p of this.pobliskieDrzwi()) {
      if (Math.abs(p.door.x-this.player.x)>=74 || Math.abs(p.door.y-this.player.y)>=74) continue;
      const id = `place:${p.id}`, sign = this.placeSigns.get(id);
      // A shared door can have several services. The highlighted sign already identifies one.
      add(id,sign?.foot ?? p.door,'enter',p.name || tx('Budynek','Building'),() => {
        this.save();
        this.rozmowcaMiejsca(p);
        this.openPlace(p,!!sign);
      });
    }
    for(const r of this.missions) if(!r.m.postac&&missionAvailable(r.m))add(`mission:${r.m.id}`,r.door,'use',r.m.tytul,()=>this.openMissionDialog(r));
    for(const r of this.missions)if(missionState(r.m)==='active'&&r.target&&!zadanieOf(r.m).postac) {
      const z=zadanieOf(r.m);
      if(z.typ==='idz')add(`goal:${r.m.id}`,r.target,'use',z.cel,()=>this.arriveGoal(r),GOAL_RADIUS*1.3);

    }
    if(this.home)add('home',this.homeAt,'enter',tx('Dom','Home'),()=>{if(!this.inCombat()){session.at=null;this.save();this.openHome();}});
    for(const st of this.stalls)add(`stall:${st.p.id}:${st.x}`,st,'use',st.p.name,()=>this.openShop(st.p,st.p.id.startsWith('wlaz:')?1:0));
    for(const v of this.pociagi?.interactionVehicles()??[])add(`train:${v.p.id}:${v.img.x}`,v.img,'use',v.p.name,()=>this.openCoach(v.p));
    for (const w of this.wozy) {
      if (!w.img.active) continue;
      add(`coach:${w.p.id}`,w.img,'use',w.p.name,()=>this.openCoach(w.p));
    }
    for(const a of this.artillery?.interactionStops()??[])add(`artillery:${a.stop.id}`,a,a.metro?'enter':'use',a.stop.name,()=>this.otworzStacje(a.stop));
    if(!this.loch && this.ludzik3d) {
      for(const s of this.stacje.lista) if(dystansP(s,this.player)<INTERAKCJA_PX+30)
        add(s.id,this.widokStacji.obsluga(s),'talk',tx('Wypożyczalnia','Vehicle rental'),()=>this.wypozyczalnia(s),40);
      if(this.doWsiadania && this.parking) add('parking',this.parking,'use',tx('Wsiądź','Mount'),()=>this.akcjaPojazdu(),16);
    }
    for(const b of this.city.tablice)add(`board:${b.x}:${b.y}`,b,'use',tx('Tablica','Noticeboard'),()=>this.otworzTablice(b));
    for(const z of this.drogowskazy?.widoczne()??[])add(`znak:${z.id}`,z,'use',tx('Drogowskaz','Signpost'),()=>this.czytajDrogowskaz(z));
    for(const k of this.kamienie?.widoczne()??[])add(`kamien:${k.id}`,k,'use',tx('Kamień milowy','Milestone'),()=>this.czytajKamien(k));
    if (this.odkrycia && this.duelHp === null) {
      const p = this.city.przyOdkryciu(this.player.x, this.player.y);
      if (p && !session.flagi[p.id]) out.push({
        id: p.id, x: p.x, y: p.y, kind: 'use', label: nazwaOdkrycia(p.typ),
        range: 36, run: () => this.otworzOdkrycie(p),
      });
    }
    if(live()&&!this.loch)out.push(...this.celeDrzew());
    if(this.scenki)out.push(...this.scenki.cele(this.player.x,this.player.y));
    if(this.tropOkazowy)out.push(...this.tropOkazowy.cele(this.player.x,this.player.y));
    if(this.legendy)out.push(...this.legendy.cele(this.player.x,this.player.y));
    if(this.forty)out.push(...this.forty.cele(this.player.x,this.player.y));
    const wod = this.wielkieWodospady?.panorama;
    if (wod && !this.widokWToku) {
      // Cel „w powietrzu” między bohaterem a wodą: bez ramki, sam napis przy AKCJI; drzewo tuż obok wygrywa.
      const d = Math.hypot(wod.x - this.player.x, wod.y - this.player.y) || 1, u = Math.min(1, 44 / d);
      out.push({ id: `widok:${wod.id}`, x: this.player.x + (wod.x - this.player.x) * u, y: this.player.y + (wod.y - this.player.y) * u, kind: 'use', label: '', ukryty: true,
        krotko: tx('Popatrz w górę', 'Look up'), range: 60, run: () => this.popatrz(wod.id) });
    } else if (this.cudTu && !this.widokWToku) {
      const id = this.cudTu;
      out.push({ id: `widok:${id}`, x: this.player.x, y: this.player.y - 44, kind: 'use', label: '', ukryty: true, krotko: tx('Popatrz', 'Take a look'), range: 60, run: () => this.popatrz(id) });
    }
    for(const k of this.kamieniePolne?.blisko(this.player.x,this.player.y,KAMIENIE_POLNE.zasiegPx+4)??[])
      out.push({id:k.id,x:k.x,y:k.y,kind:'use',label:tx('Kamień','Stone'),ukryty:true,range:KAMIENIE_POLNE.zasiegPx,run:()=>this.podniesKamien(k)});
    return out.filter(t=>Math.hypot(t.x-this.player.x,t.y-this.player.y)<INTERAKCJA_PX+4&&pointInPolygon(this.vision,t.x,t.y));
  }

  /** Screen-space body anchor for the player's own quick signals. Exclude weapons,
   * which can extend well beyond the chibi, from the tappable area. */
  partyHeroAnchor() {
    const p = this.player;
    if (!live() || !p || p.isDead || !this.scene.isActive() || this.travelling || this.wHali ||
        this.leaving || this.story.busy || this.witam || loadingGame() || this.nocleg || this.view3d) return null;
    const chibi = this.ludzik3d?.obrazy()[0] as Phaser.GameObjects.Image | undefined;
    const figure = chibi?.visible ? chibi : p;
    if (!figure.visible || figure.alpha <= 0) return null;
    const cam = this.cameras.main;
    const screen = this.kameraTerenu?.worldToScreen(figure.x,figure.y) ?? {
      x:(figure.x-cam.worldView.x)*cam.zoomX/OSTROSC,
      y:(figure.y-cam.worldView.y)*cam.zoomY/OSTROSC,
    };
    const upright = cam.zoomY / (OSTROSC * this.cameraPitch());
    const height = chibi?.visible ? CHIBI.wysokosc*.5*upright : figure.displayHeight*upright;
    const foot = chibi?.visible ? 8*SKALA_POSTACI*upright : (figure.displayHeight-figure.displayOriginY*figure.scaleY)*upright;
    return { x:screen.x, y:screen.y+foot-height/2, height:Math.max(28,height), width:Math.max(28,height*.67) };
  }

  private interactionBlocked() {
    return !this.player||!!this.player.level||this.player.isDead||!this.scene.isActive()||this.travelling||this.wHali||this.story.busy||this.demoRun?.busy||this.witam||loadingGame();
  }
  private runInteractionTarget(t:InteractionTarget) {
    if (this.player.level) return;
    if(this.interactionBlocked()||performance.now()<this.talkReadyAt||Math.hypot(t.x-this.player.x,t.y-this.player.y)>(t.range??36))return;
    this.clickWorld={x:t.x,y:t.y};this.rozmowca=null;
    this.player.face(t.x-this.player.x,t.y-this.player.y);
    this.learnPlace();
    if(t.kind==='talk')this.zapamietajRozmowce(t.x,t.y,true);
    t.run();
  }
  /** Clear just the selection, including when a modal suspends the next game update. */
  hideInteraction() {
    this.interactionLabel?.setVisible(false);
    this.interactionMark?.clear();
    this.drogowskazy?.ukryjOpis();
    this.imieCelu = null;
    ustawInterakcjeHud(false);
  }

  private updateInteractionTarget() {
    if(!this.interactionMark?.active)this.interactionMark=this.add.graphics().setDepth(1_149_999);
    if(!this.interactionLabel?.active)this.interactionLabel=this.add.text(0,0,'',{fontFamily:'Jersey Exp, sans-serif',fontSize:'6px',color:'#fff0b5',stroke:'#29202a',strokeThickness:3,resolution:4}).setOrigin(.5,1).setDepth(1_150_001);
    const g=this.interactionMark;g.clear().setPosition(0,0).setRotation(0);this.interactionLabel.setVisible(false);
    const targets=this.interactionBlocked()?null:this.interactionCandidates();
    if(this.view3d)this.targets3d=targets??[];
    const t=targets?this.interactionSelection.update(targets,this.player.x,this.player.y,36,this.player.facing):null;
    const imie = t?.kind === 'talk' ? t.id : null;
    if (this.imieCelu !== imie) {
      this.imieCelu = imie;
      this.odWyboru = this.time.now;
    }
    this.prolog?.updateNameplates(t);
    this.nabor?.updateNameplates(t);
    if (rysowanaMakieta) {
      for (const { place, board } of this.placeSigns.values()) {
        if (!board.active || !board.visible || Phaser.Math.Distance.Between(this.player.x, this.player.y, place.door.x, place.door.y) > 74 ||
            !pointInPolygon(this.vision, place.door.x, place.door.y)) continue;
        const bounds = board.getBounds();
        const selected = t?.id === `place:${place.id}`;
        if (selected) g.lineStyle(.7, 0xffd36a, .9).strokeRoundedRect(bounds.x - 1, bounds.y - 1, bounds.width + 2, bounds.height + 2, 2);
        else {
          const cx = bounds.centerX, cy = bounds.y - 3;
          g.fillStyle(0x282820, .91).fillCircle(cx, cy, 3);
          g.lineStyle(.75, 0xffda83, 1).strokeCircle(cx, cy, 3);
          g.fillStyle(0xffda83, 1).fillCircle(cx, cy, .8);
        }
      }
    }
    if(!t){this.interactionSelection.clear();ustawInterakcjeHud(false);return;}
    if(t.ukryty){ustawInterakcjeHud(true,undefined,t.krotko);return;}
    if(this.view3d){ustawInterakcjeHud(true,t.label,t.krotko);return;}
    const a=.5+.16*Math.sin(this.time.now/420);
    // The object's own silhouette (a person, the stairs, a sign, a chest); a door without a picture gets a small glowing
    // ellipse on the ground – never a box (owner, 28 Nov 2026).
    const sign = this.placeSigns.get(t.id);
    // Keep the marker on the socket, including after a camera turn. Sprite shadows stay dark.
    const board = t.id.startsWith('board:');
    const kiosk = t.id.startsWith('lub:') || t.id.startsWith('disc:');
    if (board || kiosk) {
      const q = this.kameraTerenu?.quarter ?? 0;
      const glint = (x: number, y: number) => {
        const p = obrotOsi(x-2, y, -q), end = obrotOsi(x+2, y, -q);
        g.lineStyle(1, 0xffdb83, a+.28).lineBetween(t.x+p.x,t.y+p.y,t.x+end.x,t.y+end.y);
      };
      if (kiosk) glint(0, .5);
      else {
        const img = this.obrazyTablic.get(kluczTablicy(this.city,t));
        const {w,rise} = rzutTablicy((img && this.stanTablic.get(img)?.os) ?? 0,q);
        const u = w/2-6;
        glint(-u*.45, rise(32-u)*.45+1);
        glint(u*.45, rise(32+u)*.45+1);
      }
    }
    if (!board && !kiosk) {
      const head = this.interactionOutline.draw(this, g, t.x, t.y, a, {
        body: sign?.board.visible ? sign.board : null, szukaj: t.kind !== 'talk',
        pomin: [this.player, ...((this.ludzik3d as { obrazy?: () => Phaser.GameObjects.GameObject[] } | undefined)?.obrazy?.() ?? [])],
      });
      const q = this.kameraTerenu?.quarter ?? 0;
      if (head === null) {
        g.lineStyle(.7,0xffd36a,a).strokeEllipse(t.x,t.y,9,9*.45);
        g.fillStyle(0xffd36a,a*.25).fillEllipse(t.x,t.y,9,9*.45);
      } else if (q) {
        // The camera keeps sprites upright. Rotate the traced edges around the same anchor.
        const anchor = sign?.board.visible ? sign.board : t;
        const p = obrotOsi(anchor.x, anchor.y, -q);
        g.setRotation(-q * Math.PI / 2).setPosition(anchor.x - p.x, anchor.y - p.y);
      }
      if (imie) {
        const offset = obrotOsi(0, (head ?? t.y - 8 / this.cameraPitch()) - 3 - t.y, -q);
        const u = Phaser.Math.Clamp((this.time.now - this.odWyboru - 1250) / 250, 0, 1);
        this.interactionLabel.setAlpha(u * u * (3 - 2 * u)).setText(t.label)
          .setPosition(t.x + offset.x, t.y + offset.y).setVisible(u > 0);
      }
    }
    const label = imie && !this.interactionLabel.visible ? tx('Rozmowa', 'Talk') : t.label;
    ustawInterakcjeHud(true, label, t.krotko);
  }
  private worldTargetAt(sx:number,sy:number, outOfReach = false):WorldInteraction|null {
    if (!outOfReach && this.pojazd==='hulajnoga') {
      const a=this.partyHeroAnchor();
      if (a && Math.abs(sx-a.x)<=Math.max(22,a.width*.85) && Math.abs(sy-a.y-a.height*.34)<=Math.max(16,a.height*.24))
        return {kind:'use',run:()=>this.game.events.emit('piec-hulajnogi')};
    }
    if (this.player.level) return null;
    if(this.interactionBlocked())return null;
    const {x,y}=this.punktMapy(sx,sy),k=this.cameraPitch();
    if (!outOfReach && !this.view3d) {
      // Work in the upright board's axes. A padded hit must not win over its neighbour's face.
      let hit: CityPlace | undefined, best = Infinity;
      const cam = this.cameras.main;
      const pad = 22 * OSTROSC / Math.min(cam.zoomX,cam.zoomY);
      for (const { place, board, post } of this.postyNaEkranie) {
        if (!board.active || !board.visible || !post.visible) continue;
        const rel = obrotOsi(x-board.x, y-board.y, this.kameraTerenu?.quarter ?? 0);
        const dx = Math.abs(rel.x);
        const dy = Math.abs(rel.y - (board.displayHeight - board.displayOriginY*board.scaleY)/2);
        if (dx > Math.max(pad,board.displayWidth/2) || dy > Math.max(pad,board.displayHeight/2)) continue;
        const d = dx*dx + dy*dy;
        if (d >= best || !pointInPolygon(this.vision, post.x, post.y)) continue;
        best = d;
        hit = place;
      }
      if (hit) {
        const target = this.interactionCandidates().find(t => t.id === `place:${hit.id}`);
        if (!target || Math.hypot(target.x - this.player.x, target.y - this.player.y) > (target.range ?? 36)) {
          return { kind: 'enter', run: () => this.toast(tx('Podejdź do wejścia.', 'Move closer to the entrance.'), 1200) };
        }
        return { kind: 'enter', run: () => this.runInteractionTarget(target) };
      }
    }
    const targets = outOfReach
      ? (this.prolog?.interactionTargets() ?? []).filter(t => Math.hypot(t.x-this.player.x,t.y-this.player.y) > (t.range ?? 36) && pointInPolygon(this.vision,t.x,t.y))
      : this.interactionCandidates().filter(t=>Math.hypot(t.x-this.player.x,t.y-this.player.y)<=(t.range??36));
    const woz = !outOfReach && !this.view3d ? this.cartAt(x,y,1.5) : null;
    const score=(t:InteractionTarget)=>{
      if (!this.view3d && t.id.startsWith('coach:')) return woz && t.id===`coach:${woz.id}` ? 0 : Infinity;
      if(this.view3d){
        if(t.ukryty)return Infinity;
        const q=this.view3d.project(t.x,t.y,t.kind==='talk'?1.1:.7);
        return Math.hypot((q.x-sx)/26,(q.y-sy)/34);
      }
      const p=obrotOsi(t.x-x,t.y-y,this.kameraTerenu?.quarter ?? 0);
      if (t.id.startsWith('lub:') || t.id.startsWith('disc:')) {
        return Math.hypot(p.x/15,(p.y-8)/19);
      }
      if (t.id.startsWith('board:') && Math.abs(p.x)<13 && p.y>-5 && p.y<28) return 0;
      return Math.hypot(p.x/15,(p.y-(t.kind==='talk'?12/k:3))*k/(t.kind==='talk'?20:14));
    };
    const t=targets.filter(t=>score(t)<1).sort((a,b)=>score(a)-score(b)||b.y-a.y)[0];
    if(!t)return null;
    if (outOfReach) return { kind: t.kind, run: () => this.toast(tx('Podejdź bliżej.', 'Move closer.'), 1200) };
    return {kind:t.kind,run:()=>{
      // First click selects visibly; clicking the already highlighted object executes it.
      const same=this.interactionSelection.id===t.id;
      this.interactionSelection.pick(t);this.updateInteractionTarget();
      if(same)this.runInteractionTarget(t);
    }};
  }

  private cursorAt = 0;
  private hpWas = -1;
  private zycieCarry = 0;
  private zasobyAt = 0;

  /**
   * New controls test (content/zasoby.ts): stamina and mana come back (faster outside every red mist = a safe
   * zone), running inside a mist tires, an exhausted hero walks slower, and outside the mist life comes back too.
   * Runs only on active frames (never while paused/in a dialog), so no free regeneration.
   */
  private updateZasoby(dt: number, bx: number, by: number) {
    const lvl = poziomPostaci(session.exp);
    const x = this.player.x, y = this.player.y;
    const wMgle = this.streets.wMgle(x, y) || !!this.lowiska?.wMgle(x, y);
    this.bezpiecznie = !wMgle;
    if (this.player.hp < this.hpWas) zasoby.ranyAt = zasoby.czas;
    const ruch = Math.hypot(x - bx, y - by) / Math.max(dt, 1e-3);
    this.krokZadyszki(lvl);
    regenerujZasoby(dt, lvl, !wMgle, this.bitwa(), ruch > this.player.speed * 0.5);
    if (wMgle && ruch > this.player.speed * 0.6) wydajStamine(ZASOBY.koszt.biegNaS * dt, lvl, false);
    if (!this.player.ochronaM && !wMgle && !this.inCombat() && zasoby.czas - zasoby.ranyAt > ZASOBY.zyciePoS && this.player.hp > 0 && this.player.hp < PLAYER.maxHp) {
      this.zycieCarry += ZASOBY.zycieNaS * dt;
      if (this.zycieCarry >= 1) {
        this.zycieCarry -= 1;
        this.player.heal(1);
        this.emitHud();
      }
    } else this.zycieCarry = 0;
    this.hpWas = this.player.hp;
    if (this.time.now > this.zasobyAt) {
      this.zasobyAt = this.time.now + 120;
      this.emitZasoby();
    }
  }

  /** Walking by the player's will this frame (before the slowdowns). */
  private biegnie = false;
  private zadyszkaG?: Phaser.GameObjects.Graphics;
  private zadyszkaMagia = false;

  /** Is a hostile creature near enough to call it a fight (stamina then comes back slowly)? */
  private bitwa() {
    const p = this.player, r = ZASOBY.walkaM * PX_PER_M;
    return !p.level && this.enemies.some((e) => e.active && !e.isDead && !e.peaceful && !e.kukla && Math.hypot(e.x - p.x, e.y - p.y) < r);
  }

  /** Pays for an attack (stamina, or mana for a spell); the one that empties the tube leaves the hero out of breath. */
  private zaplacAtak(skill: Umiejetnosc, koszt: number) {
    if (!live() || this.nabor?.trening) return;
    const lvl = poziomPostaci(session.exp), magia = skill === 'magia';
    if (magia) wydajMane(koszt, lvl, false);
    else wydajStamine(koszt * kosztStroju(), lvl, false);
    this.sprawdzOddech(magia);
    this.emitZasoby();
  }

  private sprawdzOddech(magia: boolean) {
    const now = this.time.now, p = this.player;
    if ((magia ? zasoby.m : zasoby.s) > 0.5 || now < p.zadyszkaDo || this.nabor?.trening) return;
    const t = session.level.wiek === 6 ? ZADYSZKA.rodzinny : ZADYSZKA;
    this.zadyszkaMagia = magia;
    p.zadyszkaOd = now;
    p.zadyszkaStoi = rycerskiStroj() ? 0 : now + t.stoiMs;
    p.zadyszkaDo = now + t.stoiMs + t.krokMs;
    this.wyczyscCelowanie();
    dyszenie(p.zadyszkaDo - now);
  }

  /** The tube fills up while the hero pants; puffs of breath and the field of Płaszcz Kopuły. */
  private krokZadyszki(lvl: number) {
    const p = this.player, now = this.time.now, dyszy = now < p.zadyszkaDo, pole = now < p.poleDo;
    if (dyszy) {
      const f = (now - p.zadyszkaOd) / (p.zadyszkaDo - p.zadyszkaOd);
      if (this.zadyszkaMagia) zasoby.m = Math.max(zasoby.m, f * ZADYSZKA.wracaMana * maxMany(lvl));
      else zasoby.s = Math.max(zasoby.s, f * ZADYSZKA.wraca * maxStaminy(lvl));
    }
    if (!dyszy && !pole) { this.zadyszkaG?.setVisible(false); return; }
    const g = (this.zadyszkaG ??= this.add.graphics()).setVisible(true).clear().setPosition(p.x, p.y)
      .setRotation(-(this.kameraTerenu?.quarter ?? 0) * Math.PI / 2).setDepth(p.depth + 0.7);
    if (dyszy) for (let i = 0; i < 2; i++) {
      const u = ((now - p.zadyszkaOd) / 620 + i * 0.5) % 1, bok = i ? 1 : -1;
      g.fillStyle(this.zadyszkaMagia ? 0x9be7ff : 0xf4f1e6, 0.85 * (1 - u));
      const w = 1.5 + Math.round(u * 3) * 0.5;
      g.fillRect(Math.round((bok * (3 + 5 * u)) * 2) / 2, Math.round((-9 - 5 * u) * 2) / 2, w, w);
    }
    if (pole) {
      const drga = 0.5 * Math.sin(now / 60);
      g.fillStyle(0x8fd8f0, 0.16).fillEllipse(0, -4, 20 + drga, 25 + drga);
      g.lineStyle(1, 0xc8f4ff, 0.9).strokeEllipse(0, -4, 20 + drga, 25 + drga);
    }
  }

  private hpNad?: Phaser.GameObjects.Graphics;

  /** New controls test (owner, point 4): the hero's life as a small bar over his head (the red screen edges stay). */
  private rysujHpNad(walka = this.inCombat()) {
    if (!walka) { this.hpNad?.setVisible(false); return; }
    if (!this.hpNad || !this.hpNad.active) this.hpNad = this.add.graphics();
    const g = this.hpNad.setVisible(true);
    g.clear();
    if (this.nocleg || (!this.player.visible && this.player.alpha === 0)) return;
    const p = this.player;
    const k = this.cameraPitch();
    // Sprites are stretched back by 1/k when drawn (main.ts), so the head is that much higher on the map.
    const off=obrotOsi(.27*p.lift,-p.lift,-(this.kameraTerenu?.quarter??0));
    g.setPosition(p.x+off.x,p.y+off.y).setRotation(-(this.kameraTerenu?.quarter ?? 0)*Math.PI/2);
    const top = -(p.displayHeight * p.originY) / k - 3;
    const max = Math.max(1, PLAYER.maxHp);
    const f = Math.max(0, Math.min(1, p.hp / max));
    const e = Math.max(0, Math.min(1 - f, p.extra / max));
    rysujPasekHp(g, 0, top, 16, f, kolorGracza(f, this.time.now), e);
    g.setDepth(1_000_100); // ponad filtrem nocy, jak pasek przeciwnika
  }

  /** Is the hero outside every red mist (new controls test: life and stamina come back there)? */
  bezpiecznie = true;

  /** Stamina/mana for the HUD (ui/hudLive.ts). */
  emitZasoby() {
    if (!live()) return;
    const lvl = poziomPostaci(session.exp);
    const u = this.umiejetnosc();
    const pomoc = u.id === 'uzdrowienie' ? rangedWeapon()?.pomoc : undefined;
    const cost = pomoc?.mana ?? (u.bron === 'magia' ? ZASOBY.koszt.mocnyCzar : ZASOBY.koszt.mocny);
    const duration = pomoc?.sekundy ?? ZASOBY.mocnyCooldownS;
    const left = pomoc ? (this.healing?.remaining() ?? 0) : duration - (zasoby.czas - zasoby.mocnyAt);
    const cel = this.celPaska(), kosztUniku = this.kosztUniku();
    this.oprawaFal?.cel(cel);
    ustawZasobyHud({
      unik: { czas: Math.max(0, this.player.kolejnyUnik - this.time.now) / GameScene.UNIK.przerwa,
        stac: zasoby.s >= kosztUniku && !this.pojazd && this.time.now >= this.player.zadyszkaDo, koszt: kosztUniku },
      cel: cel && { nazwa: cel.nazwaWalki.replace(/\s+/g, ' '), hp: cel.udzialZycia, kolor: cel.kolorZycia, lider: !!cel.lider || cel.okaz || LIDERZY.has(cel.kindId) },
      s: zasoby.s, sMax: maxStaminy(lvl), m: zasoby.m, mMax: maxMany(lvl),
      magia: this.handSkill() === 'magia', wyczerpany: this.handSkill() === 'magia' ? zasoby.m / maxMany(lvl) < ZASOBY.wyczerpanyPonizej : wyczerpany(lvl), zadyszka: this.time.now < this.player.zadyszkaDo, bezpiecznie: this.bezpiecznie,
      umiej: u, aktywna: u.id,
      // No choice any more: the special comes from the equipment (owner, 24 Nov 2026).
      wybor: undefined,
      wybierz: undefined,
      cooldown: left / duration, cooldownLeft: Math.max(0, Math.ceil(left)),
      cost, gotowy: left <= 0,
      stac: (u.bron === 'magia' ? zasoby.m : zasoby.s) >= cost,
    });
  }

  /** A quest stage or goal right where the hero stands (new controls: they no longer go off by themselves). */
  private questTap(): boolean {
    for (const rm of this.missions) {
      const z = zadanieOf(rm.m);
      if (z.typ !== 'idz' || missionState(rm.m) !== 'active' || !rm.target) continue;
      if (Phaser.Math.Distance.Between(rm.target.x, rm.target.y, this.player.x, this.player.y) >= GOAL_RADIUS * 1.3) continue;
      this.arriveGoal(rm);
      return true;
    }
    return this.etapy.dotknij();
  }

  /** Home, a talk, a stall, a train/cart or a door at `hit` (or right by the hero): opened, true. */
  private interactChain(hit: Phaser.Math.Vector2, strong: boolean, foeNear: boolean): boolean {
    if (this.player.level) return false;
    const cannon=!strong&&!foeNear&&(this.artillery?.at(hit.x,hit.y)??this.artillery?.at(this.player.x,this.player.y));
    if(cannon){this.otworzStacje(cannon);return true;}
    const tablica = !strong && !foeNear && (this.tablicaAt(hit.x, hit.y) ?? this.tablicaPrzy());
    if (tablica) { this.otworzTablice(tablica); return true; }
    if (!strong && (this.sprawa?.interact() || this.prolog?.interact() || this.nabor?.interact())) return true;
    if (!strong && this.lochDotyk(hit)) return true;
    if (!strong && this.hitsHome(hit.x, hit.y) && !this.inCombat()) {
      session.at = null; // the next login starts at home
      this.save();
      this.openHome();
      return true;
    }
    // A swing at a character (with no enemy in the way) starts a talk.
    const talk = foeNear || strong ? null : this.talkableAt(hit.x, hit.y, 14) ?? this.talkableAt(this.player.x, this.player.y, NPC_RADIUS + 4);
    if (talk) {
      if (performance.now() >= this.talkReadyAt) {
        this.learnPlace();
        this.zapamietajRozmowce(hit.x, hit.y);
        talk();
      }
      return true;
    }
    // A swing at a merchant's stall (or a click on one near the hero, or standing by it): the merchant's shop.
    if (!foeNear && !strong && performance.now() >= this.talkReadyAt && this.stalls.length) {
      const c = this.clickWorld && Math.hypot(this.clickWorld.x - this.player.x, this.clickWorld.y - this.player.y) < 90 ? this.clickWorld : null;
      const st = this.stallAt(hit.x, hit.y, 10) ?? (c && this.stallAt(c.x, c.y, 9)) ?? this.stallAt(this.player.x, this.player.y, 13);
      if (st) {
        this.learnPlace();
        this.openShop(st, st.id.startsWith('wlaz:') ? 1 : 0);
        return true;
      }
    }
    // A swing at a train (any carriage), a click on it near the hero, or a swing while standing by it: its station's conductor.
    if (!foeNear && !strong && performance.now() >= this.talkReadyAt && (this.pociagi || this.wozy.length)) {
      const c = this.clickWorld && Math.hypot(this.clickWorld.x - this.player.x, this.clickWorld.y - this.player.y) < 90 ? this.clickWorld : null;
      const st = this.pociagi?.stacjaPrzy(hit.x, hit.y) ?? (c && this.pociagi?.stacjaPrzy(c.x, c.y, 2)) ?? this.pociagi?.stacjaPrzy(this.player.x, this.player.y, 8)
        ?? this.cartAt(hit.x, hit.y) ?? (c && this.cartAt(c.x, c.y)) ?? this.cartAt(this.player.x, this.player.y, 6);
      if (st) {
        this.learnPlace();
        this.openCoach(st);
        return true;
      }
    }
    // A swing at a building door (or while standing at one) goes in.
    if (!foeNear && !strong && performance.now() >= this.talkReadyAt && (this.openDoorAt(hit.x, hit.y + FEET.dy) || this.openDoorAt(this.player.x, this.player.y + FEET.dy, true))) return true;
    return false;
  }

  private atakOburacz = false;
  private zachwiania = new WeakMap<Enemy,number>();
  private krwawienia = new WeakMap<Enemy,number>();
  private ranaTopora(s: Enemy, sila: number, teraz: number) {
    // Kolejny cios odświeża ranę. Nie przenosimy jej na odrodzonego przeciwnika.
    this.krwawienia.set(s, teraz);
    const od = new Phaser.Math.Vector2(this.player.x,this.player.y);
    for (const ms of TECHNIKI.tiki) this.time.delayedCall(ms, () => {
      if (!s.active || s.isDead || this.leaving || this.player.isDead || this.krwawienia.get(s)!==teraz) return;
      if (s.hit(od, this.time.now, sila*TECHNIKI.krwawienie,
          {bohater:true, rodzaj:'ostrze', zywiol:'fizyczny', rana:true})) this.onEnemyKilled(s);
    });
  }
  private kolejnyRzut = 0;
  private ostatniaCiezka?: { id: string; drugi: boolean };

  private celLiny(e: Enemy, zasieg: number) {
    if (this.player.level) return false;
    if (e.isDead || !e.active || !e.visible || e.peaceful || e.inAir || e.nietykalny || e.podZiemia) return false;
    const px = this.player.x, py = this.player.y + 2;
    const dx = e.x - px, dy = e.y - py, d = Math.hypot(dx, dy);
    if (d > zasieg + e.size) return false;
    for (let s = 3; s < d; s += 3) {
      const x = px + dx * s / d, y = py + dy * s / d;
      if (this.city.buildingAt(x, y) !== undefined || (this.loch && this.city.isBlocked(x, y))) return false;
    }
    return true;
  }

  private atakLina(seria: boolean) {
    const S = WALKA_SPECJALNE.seria, zasieg = this.swingReach(S.zasieg);
    const gracz = this.player, bron = gear.equip.bron;
    const dystans = (e: Enemy) => Math.hypot(e.x - gracz.x, e.y - gracz.y - 2) - e.size;
    const cele = this.enemies.filter(e => this.celLiny(e, zasieg))
      .sort((a, b) => Number(!!a.kukla) - Number(!!b.kukla) || dystans(a) - dystans(b))
      .slice(0, seria ? S.cele : 1);
    if (seria && !cele.length) return void this.toast(tx('Brak celu w zasięgu liny.', 'No target in reach.'), 1100);
    if (seria && !this.zaplacMocny('miecz')) return;
    if (!seria && live() && cele.length) {
      this.zaplacAtak('miecz', ZASOBY.koszt.cios * stylWalki().koszt);
    }
    this.playerAttacks();
    const ruch = seria ? 'lina' : RZUTY[this.kolejnyRzut++ % RZUTY.length];
    const zamach = seria ? 0 : S.zamachMs;
    const lot = zamach + (seria ? S.szybkiMs : S.lotMs);
    const czas = lot + (seria ? S.szybkiMs : S.powrotMs);
    const lina = this.add.graphics().setDepth(1_050_000);
    this.atakOburacz = true;
    let trafiono = false;
    const aktualny = () => !gracz.ochronaM && !gracz.isDead && gracz.active && !this.leaving && gear.equip.bron === bron;
    const zakoncz = () => {
      this.ludzik3d?.postepLiny(1);
      lina.destroy();
      this.atakOburacz = false;
      if (trafiono) {
        this.wearWeapon(bron);
        this.practiced('miecz');
      }
    };
    const specjal = seria ? this.nowySpecjal('seria') : undefined;
    const rzut = (cel?: Enemy) => {
      const kat = cel ? Math.atan2(cel.y - gracz.y - 2, cel.x - gracz.x) : Math.atan2(gracz.facing.y, gracz.facing.x);
      const ux = Math.cos(kat), uy = Math.sin(kat);
      gracz.face(ux, uy);
      this.ludzik3d?.atakuj(kat, undefined, 0, { oburacz: ruch, czasMs: czas });
      const koniec = { x: gracz.x + ux * zasieg, y: gracz.y + uy * zasieg };
      let kontakt = false;
      const t = { ms: 0 };
      this.tweens.add({ targets: t, ms: czas, duration: czas, onUpdate: tween => {
        if (!aktualny()) { tween.stop(); zakoncz(); return; }
        this.ludzik3d?.postepLiny(t.ms / czas);
        if (!kontakt && cel?.active) {
          koniec.x = cel.x;
          koniec.y = cel.y;
        }
        if (!kontakt && t.ms >= lot) {
          kontakt = true;
          if (cel && this.celLiny(cel, zasieg)) {
            const imb = imbueOf(bron)?.e;
            const zrodla = losujAtak();
            const dmg = zrodla.razem * (seria ? S.mnoznik : 1) * this.essenceBoost(imb, cel);
            const hp = cel.hp;
            trafiono = true;
            if (cel.hit(new Phaser.Math.Vector2(gracz.x, gracz.y), this.time.now, dmg,
              { zrodla, specjal, rodzaj: rodzajCiosu(), mocny: seria, bohater: true, leechSwing: this.leechSwing(), zywiol: zywiolBroni() })) this.onEnemyKilled(cel);
            else if (cel.hp < hp) this.essenceHit(imb, cel, this.time.now);
          }
        }
        const u = kontakt ? (czas - t.ms) / (czas - lot) : Math.max(0, (t.ms - zamach) / (lot - zamach));
        const dlon = this.ludzik3d?.dlonLiny ?? { x: ux * 3, y: uy * 3 };
        const poczatek = { x: gracz.x + dlon.x, y: gracz.y + dlon.y };
        const q = this.kameraTerenu?.quarter ?? 0, barwy = this.ludzik3d?.barwyLiny;
        if (t.ms < zamach) efekty.rysujPetle(lina, poczatek, ruch, t.ms / zamach, q, barwy);
        else efekty.rysujLine(lina, poczatek, koniec, u, kontakt, q, barwy);
      }, onComplete: () => {
        while (cele.length && !this.celLiny(cele[0], zasieg)) cele.shift();
        if (aktualny() && cele.length) rzut(cele.shift());
        else zakoncz();
      } });
    };
    rzut(cele.shift());
  }

  private ciezkiAtak(aim: number, bron: Przedmiot, wir: boolean) {
    const drugi = this.ostatniaCiezka?.id === bron.id ? !this.ostatniaCiezka.drugi : bron.oburacz === 'mlot';
    if (!wir) this.ostatniaCiezka = { id: bron.id, drugi };
    const ruch = wir ? 'wir' : !drugi ? 'wymach' : bron.oburacz === 'miecz' ? 'ukos' : 'ziemia';
    const ziemia = ruch === 'ziemia';
    const czasMs = wir ? 760 : this.player.attackCooldown;
    this.atakOburacz = true;
    if (live() && !wir) {
      if (this.bitwa()) this.zaplacAtak('miecz', ZASOBY.koszt.cios * stylWalki().koszt);
      // The slow swing holds the feet until it lands.
      this.player.ciosDo = this.time.now + czasMs / 3 + 80;
    }
    this.animateMelee(aim, wir || ziemia, wir, false, ruch, czasMs);
    if (!this.ludzik3d?.widoczny) this.swingWeapon(aim, wir || ziemia);
    this.time.delayedCall(czasMs / 3, () => {
      if (this.player.ochronaM || this.player.level || this.player.isDead || this.leaving || gear.equip.bron !== bron.id) return;
      const now = this.time.now;
      if (wir) {
        const W = WALKA_SPECJALNE.wir, r = this.swingReach(W.zasieg);
        this.drawSweep(0, 2 * Math.PI, r);
        const trafiono = this.obszar(now, r, aim, 2 * Math.PI, () => this.rzut(W.mnoznik),
          { specjal: this.nowySpecjal('wir'), rodzaj: rodzajCiosu(), mocny: true, bohater: true, leechSwing: this.leechSwing(), zywiol: zywiolBroni() }, undefined, true);
        if (trafiono) { this.wearWeapon(bron.id); this.practiced('miecz'); }
      } else {
        const hit = new Phaser.Math.Vector2(this.player.x + Math.cos(aim) * PLAYER.attackReach,
          this.player.y + 2 + Math.sin(aim) * PLAYER.attackReach);
        this.resolveAttack(hit, now, false, true);
      }
    });
    this.time.delayedCall(czasMs, () => { this.atakOburacz = false; });
  }

  private resolveAttack(hit: Phaser.Math.Vector2, now: number, strong = false, kontakt = false) {
    this.akcjaPojazdu(true);
    if (this.player.level) return;
    if (this.atakOburacz && !kontakt) return;
    // In a web: every swing cuts it (atlas – Sieć), not the enemy – any weapon, whatever its requirements.
    if (this.wSieci && now < this.wSieci.do) {
      if (--this.wSieci.ciosow <= 0) { this.wSieci = null; this.toast(SZTUCZKI_TEKSTY.wolny, 1400); }
      this.cameras.main.shake(60, 0.002);
      return;
    }
    const requirement = weaponRequirement(gear.equip.bron);
    if (requirement) { this.toast(requirement, 1500); return; }
    this.rozmowca = null; // a talk or a door below names the new speaker
    const swingAim = Math.atan2(hit.y - (this.player.y + 2), hit.x - this.player.x);
    // Forty (właściciel 14.12.2026): cios w zamknięte wrota liczy się do ich rozbicia (3 ciosy); cios w pokojową wartę
    // budzi cały fort – i trafia jak w każdego wroga.
    const ranged = rangedWeapon();
    if (live() && !ranged) this.playerAttacks();
    if (this.forty?.cios(this.player.x, this.player.y + FEET.dy, hit.x, hit.y, now)) { this.animateMelee(swingAim, strong, false, false); return; }
    this.forty?.prowokacja(hit.x, hit.y, now);
    // Fighting = an enemy near the hero: then the swing is for it, never for trees, fruit or vegetables (owner, 6 Oct 2026).
    const fighting = !!this.nearestFoe(this.swingReach(strong ? WALKA.zasiegMiecz : 1) * 1.5);
    const drill = !!this.training.stationAt(this.player.x, this.player.y, this.swingReach() * 1.5, ranged ? (ranged.rodzaj === 'magia' ? 'magia' : 'luk') : 'miecz');
    // A bow or wand in hand: a tap shoots (unless it lands on a character, a door, a tree or a vegetable).
    // New controls: trees, fruit and vegetables answer only ACT (owner, 30 Nov 2026: „atak służy tylko do walki”).
    const zbieraAtakiem = !live();
    const gathering = !!ranged && !fighting && !!(this.zloza?.lista.some(z => z.obraz.visible && Math.hypot(z.x-hit.x,z.y-hit.y)<16) || this.loch?.zylaPrzy(hit.x, hit.y, 16) || (zbieraAtakiem && (this.orchards.hitAt(hit.x, hit.y, 12) || this.forest.hitAt(hit.x, hit.y, 12) || this.mapView.korony.hitAt(hit.x, hit.y, 12) || this.forest.vegAt(hit.x, hit.y, 12, new Set()))));
    // An interaction is not a blow (and must not play its sound).
    const foeNear = this.enemies.some((e) => !e.isDead && !e.peaceful && Math.hypot(e.x - hit.x, e.y - hit.y) < 14 + e.size);
    if (!kontakt && !live() && this.interactChain(hit, strong, foeNear)) return;
    if (!live() && !ranged) this.playerAttacks();
    const bron = item(gear.equip.bron);
    if (!kontakt && bron?.oburacz && !isBroken(bron.id)) {
      if (bron.oburacz === 'lina') return this.atakLina(strong);
      return this.ciezkiAtak(swingAim, bron, strong);
    }
    // Old controls: a swing also talks, opens doors and stalls, calls a coachman. New controls (walka/live.ts):
    // only a double tap does (interact()), a swing is only a swing.
    if (ranged && !gathering) {
      if (live()) { this.lukStukniecie(ranged, now); return; }
      if (now - this.lastShot >= cooldown(this.handSkill())) {
        // A click on an enemy shoots at it; an ATTACK without aiming (key, button tap) at the nearest visible enemy in
        // range, whichever way the hero faces (report #3, like Tibia's target).
        let dir = { x: Math.cos(swingAim), y: Math.sin(swingAim) };
        const c = this.clickWorld;
        const naKlik = c && this.enemies.filter((e) => this.moznaTrafic(e) && e.visible && Math.hypot(e.x - c.x, e.y - c.y) < 18 + e.size)
          .sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0];
        if (naKlik) { const d = Math.hypot(naKlik.x - this.player.x, naKlik.y - this.player.y) || 1; dir = { x: (naKlik.x - this.player.x) / d, y: (naKlik.y - this.player.y) / d }; }
        this.fireShot(ranged, dir, false, now, true, !naKlik, c ? WALKA.celowanieStopnie : WALKA.celAutoStopnie);
      }
      return;
    }
    let hits = 0;
    let landed = false;
    // Easy levels: the sword sweeps a wide arc around the hero.
    const arc = live() ? 0 : (session.level.miecz * Math.PI) / 180;
    const aim = Math.atan2(hit.y - (this.player.y + 2), hit.x - this.player.x);
    const reach = (PLAYER.attackReach + PLAYER.attackRadius) * this.player.reach * (strong ? WALKA.zasiegMiecz : 1);
    const power = strong ? strongFactor('miecz') : 1;
    const chance = hitChance('miecz', strong, session.level.celnosc + gearAimBonus() - this.pechKlatwy());
    const inArc = (s: Enemy) => {
      if (!arc) return false;
      const dx = s.x - this.player.x;
      const dy = s.y - (this.player.y + 2);
      if (Math.hypot(dx, dy) > reach + s.size) return false;
      const d = Math.abs(((Math.atan2(dy, dx) - aim + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      return d <= arc / 2;
    };
    if (arc && (fighting || drill)) this.drawSweep(aim, arc, reach);
    // An enemy right on top of the hero is always hit too.
    const onHero = (s: Enemy) => Phaser.Math.Distance.Between(this.player.x, this.player.y + 2, s.x, s.y) < s.size + 7;
    const typ = kontakt ? bron?.oburacz : undefined;
    const szeroki = typ === 'miecz';
    const single = live() ? this.enemies.filter(s => {
      if (s.isDead || s.inAir || s.peaceful || !s.visible) return false;
      const dx = s.x - this.player.x, dy = s.y - (this.player.y + 2);
      const angle = Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - aim)), d = Math.hypot(dx, dy);
      // Body to body, anyone on the side the hero faces is hit; a creature behind his back never.
      const kat = d < s.size + 5 ? 180 : szeroki ? TECHNIKI.kat : WALKA.ciosStopnie;
      return d <= reach + s.size && angle <= kat * Math.PI / 360;
    }).sort((a, b) => Math.hypot(a.x - hit.x, a.y - hit.y) - Math.hypot(b.x - hit.x, b.y - hit.y)).slice(0, szeroki ? 2 : 1) : null;
    // The weapon flies across only in a fight or at a training station; otherwise just a faint trace of the arm.
    if (!kontakt && (!ranged || gathering)) {
      const cel = single?.[0];
      const moznaPchnac = !!single && (!cel || Math.abs(roznicaKata(aim,
        Math.atan2(cel.y - (this.player.y + 2), cel.x - this.player.x))) <= Math.PI / 12);
      this.animateMelee(swingAim, strong, false, moznaPchnac);
      // The 3D hero swings his own weapon and leaves a blade trail; the flat flying picture is for the drawn hero.
      if (this.ludzik3d?.widoczny) { /* the model's blow is the swing */ }
      else if (fighting || drill || strong) this.swingWeapon(swingAim, strong);
      else this.faintSwing(swingAim);
    }
    const leechSwing = this.leechSwing();
    for (const s of single ?? [...this.enemies]) {
      if (s.isDead || s.inAir) continue;
      if (!single && Phaser.Math.Distance.Between(hit.x, hit.y, s.x, s.y) > PLAYER.attackRadius * this.player.reach * (strong ? WALKA.zasiegMiecz : 1) + s.size && !inArc(s) && !onHero(s)) continue;
      hits++;
      if (Math.random() >= chance) {
        this.missText(s.x, s.y, s.kind.scale);
        continue;
      }
      const imb = imbueOf(gear.equip.bron)?.e;
      landed = true;
      const fx = { rodzaj: rodzajCiosu(), mlot: typ === "mlot", mocny: strong, bohater: true, leechSwing, zywiol: zywiolBroni(), zrodla: losujAtak(undefined), miazdzenie: this.miazdzy(s) };
      const cios = fx.zrodla.razem * power * this.essenceBoost(imb, s) * (szeroki && hits > 1 ? TECHNIKI.ciecie : 1);
      const lancuch = lancuchBroni();
      if (lancuch && Math.random() < lancuch.szansa) this.time.delayedCall(60, () => this.lancuchPiorunow(s, cios, lancuch, this.time.now));
      const hpPrzed = s.hp;
      if (s.hit(new Phaser.Math.Vector2(this.player.x, this.player.y), now, cios, fx)) this.onEnemyKilled(s);
      else if (s.hp < hpPrzed) {
        this.essenceHit(imb, s, now);
        if (typ === 'topor' && !['szkielet','smok'].includes(s.kindId)) this.ranaTopora(s,cios,now);
        if (typ === 'mlot' && s.kindId !== 'smok' && now >= (this.zachwiania.get(s) ?? 0)) {
          this.zachwiania.set(s,now+TECHNIKI.przerwaMs);
          s.daze(now,TECHNIKI.zachwianieMs);
        }
        // A strong blow stuns for a moment (not dragons).
        if (strong && s.kindId !== 'smok') s.daze(now, WALKA.miecz.ogluszenieMs);
      }
    }
    // A dungeon's loose wall (hidden way down): a few blows bring it down – no name, no life bar.
    if (!hits && this.loch?.uderzSciane(hit.x, hit.y, this.player.x, this.player.y)) return;
    // A blow that landed wears the sword (content/zuzycie.ts).
    if (landed) this.wearWeapon(gear.equip.bron);
    // A swing in a fight tires whether it lands or not (a strong one and a two-handed one were paid before).
    if (live() && !strong && !kontakt) {
      this.player.ciosDo = now + CIOS_W_BIEGU.ms;
      if (hits || this.bitwa()) this.zaplacAtak('miecz', ZASOBY.koszt.cios * stylWalki().koszt);
    }
    // In a fight the swing is only for the enemies.
    if (fighting) {
      if (hits) this.practiced('miecz');
      return;
    }
    const ore = this.zloza?.lista.find(z => z.obraz.visible && Math.hypot(z.x-hit.x,z.y-hit.y)<16);
    if (ore) { this.mine(ore); return; }
    // Jaskinie i kopalnie: żyła rudy w ścianie (kilof).
    const zyla = this.loch?.zylaPrzy(hit.x, hit.y, 16) ?? this.loch?.zylaPrzy(this.player.x, this.player.y, 22);
    if (zyla) { this.kopZyle(zyla); return; }
    // Fruit trees: each swing knocks one fruit down (old controls and the QR demo only; live mode: ACT, celeDrzew).
    // Fruit trees don't count as sword practice.
    if (zbieraAtakiem) this.zbierzAtakiem(hit, now);
    const dummy = this.training.hitAt(hit.x, hit.y, 12 * this.player.reach, 'miecz');
    if (dummy) {
      hits++;
      this.dummyHit(dummy);
    }
    if (hits) this.practiced('miecz');
  }

  /** The old way (no ACT button: QR demo, `?live=0`): a swing shakes fruit, chops and picks vegetables. */
  private zbierzAtakiem(hit: Phaser.Math.Vector2, now: number) {
    const tree = this.orchards.hitAt(hit.x, hit.y, 12 * this.player.reach);
    if (tree && this.orchards.shake(tree)) this.dropFruit(tree.x, tree.y, tree.fruit);
    // Pines in the forest: a few blows fell one and give wood.
    const pine = this.forest.hitAt(hit.x, hit.y, 12 * this.player.reach);
    if (pine && this.forest.chop(pine)) {
      this.dropFruit(pine.x, pine.y, this.chopYield());
      this.toast('🪓 Drzewo ścięte!', 1000);
    }
    // Overhaul 09: the generator's trees – chop the notched ones, shake fruit off, the rest say why not.
    const k09 = this.mapView.korony.hitAt(hit.x, hit.y, 12 * this.player.reach);
    if (k09) this.treeHit(k09, now);
    // Vegetables: a swing starts picking one (a bar fills up).
    const busy = new Set(this.harvests.map((h) => h.spot.id));
    const veg = this.forest.vegAt(hit.x, hit.y, 12 * this.player.reach, busy);
    if (veg) this.startHarvest(veg, now);
    // (Ripe vegetables on the 09 fields are picked by walking over them: ripeCrop.)
  }

  private zloza!: Zloza;
  private mineReady = 0;
  private mine(z: Zloze) {
    if (this.loch || this.inCombat() || this.time.now < this.mineReady) return;
    if (!this.zloza.lista.includes(z) || Math.hypot(z.x-this.player.x,z.y-this.player.y)>28) return;
    this.mineReady = this.time.now + GORNICTWO.odstepMs;
    const d = this.zloza.stan(z);
    if (!this.zloza.dostepne(z)) return;
    const tool = pickaxe();
    if (!tool) return this.toast('Potrzebujesz sprawnego kilofa.', 2600);
    d.a++;
    if (d.a >= GORNICTWO.uderzen) {
      addFruit('ruda_zelaza');
      d.a = 0; d.n++;
      if (!this.zloza.dostepne(z)) { z.blask?.setVisible(false); z.obraz.setVisible(false); this.updateInteractionTarget(); }
      const wear = useWeapon(tool, session.level.zuzycie);
      this.floatText(z.x, z.y-16, '+1 grudka żelaza', '#e8c56a');
      if (wear === 'broken' || wear === 'warn') this.toast('Kilof się zużywa – napraw go w warsztacie.', 2200);
    }
    navigator.vibrate?.(15);
    this.emitHud(); this.save(true);
  }

  /** A pickaxe blow at an ore vein in a cave/mine (content/kopalnie.ts ZYLY): every ZYLY.uderzen blows one nugget. */
  private kopZyle(z: Zyla) {
    const loch = this.loch;
    if (!loch || this.inCombat() || this.time.now < this.mineReady) return;
    if (Math.hypot(z.x - this.player.x, z.y + loch.plan.T * 0.5 - this.player.y) > 34) return;
    this.mineReady = this.time.now + ZYLY.odstepMs;
    const tool = pickaxe();
    if (!tool) return this.toast(ZYLY_TEKSTY.kilof, 2600);
    const co = loch.uderzZyle(z);
    navigator.vibrate?.(15);
    if (co !== 'grudka') return;
    addFruit(z.s);
    const wear = useWeapon(tool, session.level.zuzycie);
    this.floatText(z.x, z.y - 10, ZYLY_TEKSTY.grudka(z.s), z.s === 'miedz' ? '#7ee0b8' : z.s === 'wegiel' ? '#c8c8d8' : '#e8c56a');
    if (wear === 'broken' || wear === 'warn') this.toast(ZYLY_TEKSTY.zuzycie, 2200);
    if (!loch.zylaDostepna(z)) this.updateInteractionTarget();
    this.emitHud();
  }

  /** Trees being chopped (overhaul 09): blows left and the progress bar over the crown. */
  private chopping = new Map<string, { k: Korona; left: number; last: number; bar: Phaser.GameObjects.Graphics }>();
  /** Reasons already explained once in this session (then only a short sign). */
  private treeSaid = new Set<string>();

  /**
   * Zima (właściciel 28.11.2026): grzyby nie rosną w lesie, tylko w jaskiniach – w każdej komnacie jaskini
   * (poza wejściową) 1–3 grzyby do podniesienia, zawsze w tych samych miejscach; zebrane nie wracają do nowego logowania.
   */
  private grzybyJaskini() {
    const p = this.city.loch;
    if (!p || p.rodzaj !== 'jaskinia' || p.tutorial) return;
    const m = /:(-?\d+(?:\.\d+)?):(-?\d+(?:\.\d+)?)(?::|$)/.exec(this.city.id);
    const lat = m ? Number(m[1]) : 52;
    if (grzybyWLesie(lat)) return;
    let ziarno = (p.seed ^ (p.poziom * 7919)) >>> 0;
    const los = () => ((ziarno = (Math.imul(ziarno, 1664525) + 1013904223) >>> 0) / 4294967296);
    let n = 0;
    p.komnaty.forEach((k, ki) => {
      if (k.wejscie) return;
      const ile = 1 + Math.floor(los() * 3);
      for (let i = 0; i < ile; i++) {
        const tx = k.x0 + 1 + Math.floor(los() * Math.max(1, k.x1 - k.x0 - 2)), ty = k.y0 + 1 + Math.floor(los() * Math.max(1, k.y1 - k.y0 - 2));
        if (p.siatka[ty * p.w + tx] !== 1) continue;
        const x = (tx + 0.5) * p.T, y = (ty + 0.5) * p.T, id = `jaskinia:${this.city.id}:${ki}:${i}`;
        if (ZEBRANE_W_JASKINI.has(id) || !this.city.isFree(x, y, 3, 3)) continue;
        const img = this.add.image(x, y, GOODS_TEX.grzyb).setScale(artScale(GOODS_TEX.grzyb)).setDepth(y - 8);
        img.setData('kind', 'fruit:grzyb');
        img.setData('spot', id);
        this.pickups.push(img);
        n++;
      }
    });
    if (n) this.time.delayedCall(2500, () => this.toast(tr(TEKSTY_POR.grzybyJaskinia), 3000));
  }

  /** A swing lands on one of the generator's trees (SPEC_09 point 4: from the first blow you see what happens). */
  private treeHit(k: Korona, now: number) {
    const t = k.t;
    const x = t.x / GEN_DOTS, y = t.y / GEN_DOTS;
    const top = y - k.a.ky / GEN_DOTS + 3;
    if (t.o === 'sad') {
      // Fruit trees: shaking, one fruit falls; bare ones say when fruit comes back.
      if (this.mapView.korony.strac(k)) this.dropFruit(x, y - 4, DRZEWA_09.owoc[t.g] ?? 'jablko');
      else if (!this.mapView.korony.pozaSezonem(t)) this.treeBubble(x, top, this.treeSaid.has('pusto') ? DRZEWA_09.krotko : DRZEWA_09.pusto, 'pusto');
      return;
    }
    if (!t.c) {
      this.mapView.korony.trzes(k);
      if (t.o) this.treeBubble(x, top, this.treeSaid.has(t.o) ? DRZEWA_09.krotko : DRZEWA_09.dlaczego[t.o], t.o);
      return;
    }
    // A notched tree: every blow fills the bar; the last one fells it.
    const id = `${t.x},${t.y}`;
    let c = this.chopping.get(id);
    if (!c) {
      c = { k, left: LAS.uderzenNaDrzewo, last: now, bar: this.add.graphics().setDepth(1_050_000) };
      this.chopping.set(id, c);
    }
    c.left--;
    c.last = now;
    this.mapView.korony.trzes(k, true);
    this.woodChips(x, y - 3);
    navigator.vibrate?.(15);
    this.drawChopBar(c.bar, x, top, 1 - c.left / LAS.uderzenNaDrzewo);
    if (c.left > 0) return;
    c.bar.destroy();
    this.chopping.delete(id);
    this.mapView.korony.zetnij(k, this.player.x < x);
    this.mapView.redrawAround(x, y);
    const got = this.chopYield();
    this.dropFruit(x, y - 2, got);
    this.floatText(x, top, `+1 ${OWOCE[got].nazwa}`, '#e8c56a');
  }

  /**
   * ACT targets for trees (live mode; owner, 30 Nov 2026): a fruit tree says „Zbierz jabłka” (other fruit: „Zbierz owoce”),
   * a tree that may be felled says „Ścinaj”; vegetables in the old beds „Zbierz”. Protected trees (parks, cemeteries,
   * thick ones) are no target at all. One press starts a few-second activity (startCzynnosc).
   */
  private celeDrzew(): InteractionTarget[] {
    const out: InteractionTarget[] = [];
    const px = this.player.x, py = this.player.y, R = 26;
    const cel = (id: string, x: number, y: number, krotko: string, run: () => void) =>
      out.push({ id, x, y, kind: 'use', label: krotko, krotko, run, range: 22 });
    const owocowe = (f: Owoc) => (f === 'jablko' ? tx('Zbierz jabłka', 'Pick apples') : tx('Zbierz owoce', 'Pick fruit'));
    const siekiera = axe();
    const drewno = (id: string, x: number, y: number, zetnij: () => void) => {
      if (siekiera) cel(id, x, y, tx('Ścinaj', 'Chop'), zetnij);
      else if (!stanDrzew.chrust.has(id)) {
        const key = 'chrust:' + id;
        cel(key, x, y, tx('Zbierz chrust', 'Gather brushwood'), () => {
          this.startCzynnosc({ id: key, x, y, barY: y - 16, ms: ZBIERANIE_AKCJA.owoceMs, koniec: () => {
            if (stanDrzew.chrust.has(id)) return;
            stanDrzew.chrust.add(id);
            this.dropFruit(x, y - 2, 'chrust');
          } });
        });
      }
    };
    for (const k of this.mapView.korony.blisko(px, py, R)) {
      const t = k.t, x = t.x / GEN_DOTS, y = t.y / GEN_DOTS, id = `drzewo:${t.x},${t.y}`;
      if (t.o === 'sad') {
        if (this.mapView.korony.owoce(t) > 0) cel(id, x, y, owocowe(DRZEWA_09.owoc[t.g] ?? 'jablko'), () => this.zbierzZKorony(k));
      }
      else if (t.c) drewno(id, x, y, () => this.scinajKorone(k));
    }
    for (const t of this.orchards.near(px, py, R)) cel(`sad:${t.id}`, t.x, t.y, owocowe(t.fruit), () => this.zbierzZDrzewa(t));
    for (const p of this.forest.pinesNear(px, py, R)) drewno(`sosna:${p.id}`, p.x, p.y, () => this.scinajSosne(p));
    const busy = new Set(this.harvests.map((h) => h.spot.id));
    for (const v of this.forest.vegNear(px, py, R)) if (!busy.has(v.id)) cel(`warzywo:${v.id}`, v.x, v.y, tx('Zbierz', 'Pick'), () => this.startHarvest(v, this.time.now));
    return out;
  }

  /**
   * One activity at a time started by ACT: a bar over the object fills for `ms`, `tik` runs every `tikMs` (a blow, a
   * shake), `koniec` when it's full. A hit on the hero (life or bonus hearts going down) or walking away stops it
   * (owner, 30 Nov 2026: „czynność trwająca kilka sekund i przerywana trafieniem” – meant to serve later „Pomóż zebrać”).
   */
  private czynnosc: { id: string; x: number; y: number; barY: number; od: number; ms: number; tikMs: number; tiki: number;
    sx: number; sy: number; hp: number; bar: Phaser.GameObjects.Graphics; kolor: number;
    wymagaSiekiery?: boolean; tik?: (n: number) => void; koniec: () => void; przerwij?: () => void } | null = null;

  private startCzynnosc(o: { id: string; x: number; y: number; barY: number; ms: number; tikMs?: number; kolor?: number;
    wymagaSiekiery?: boolean; tik?: (n: number) => void; koniec: () => void; przerwij?: () => void }) {
    if (this.czynnosc?.id === o.id) return; // already doing it
    this.przerwijCzynnosc();
    this.czynnosc = { ...o, tikMs: o.tikMs ?? 0, tiki: 0, od: this.time.now, sx: this.player.x, sy: this.player.y,
      hp: this.player.hp + this.player.extra, kolor: o.kolor ?? 0xe8c56a, bar: this.add.graphics().setDepth(1_050_000) };
    this.player.face(o.x - this.player.x, o.y - this.player.y);
    if (this.czynnosc.tikMs) { this.czynnosc.tiki = 1; o.tik?.(1); }
  }

  private przerwijCzynnosc(powod?: string) {
    const c = this.czynnosc;
    if (!c) return;
    this.czynnosc = null;
    c.bar.destroy();
    c.przerwij?.();
    if (powod) this.toast(powod, 1400);
  }

  private updateCzynnosc(now: number) {
    const c = this.czynnosc;
    if (!c) return;
    if (this.player.isDead) return this.przerwijCzynnosc();
    if (c.wymagaSiekiery && !axe()) return this.przerwijCzynnosc();
    if (this.player.hp + this.player.extra < c.hp) return this.przerwijCzynnosc(tx('💥 Trafienie przerwało pracę!', '💥 The hit stopped your work!'));
    if (Math.hypot(this.player.x - c.sx, this.player.y - c.sy) > 14) return this.przerwijCzynnosc();
    const u = Math.min(1, (now - c.od) / c.ms);
    if (c.tikMs) {
      const n = 1 + Math.floor((now - c.od) / c.tikMs);
      while (c.tiki < n && c.tiki * c.tikMs < c.ms) c.tik?.(++c.tiki);
    }
    c.bar.clear().fillStyle(0x1e1a24, 0.85).fillRect(c.x - 8, c.barY, 16, 3).fillStyle(c.kolor, 1).fillRect(c.x - 7.5, c.barY + 0.5, 15 * u, 2);
    if (u < 1) return;
    this.czynnosc = null;
    c.bar.destroy();
    c.koniec();
  }

  /** Finał daje EXP od razu. Cała reszta czeka przy rekwizycie. */
  private nagrodaScenki(sc: { typ: string; id: string; x: number; y: number }) {
    const o = OPISY_SCENEK[sc.typ];
    const stopy = { x: this.player.x, y: this.player.y + FEET.dy };
    const dostepne = (x: number, y: number) => {
      if (!this.freeFeet(x, y) || this.city.isBlocked(x, y) || this.city.waterDepth(x, y, 0, true)) return false;
      // Sama wolna plamka nie wystarcza – sprawdź dojście od strony gracza, także przy cienkiej ścianie.
      const dx = x - stopy.x, dy = y - stopy.y, kroki = Math.ceil(Math.hypot(dx, dy) / 2);
      for (let i = 1; i < kroki; i++) {
        if (!this.freeFeet(stopy.x + dx * i / kroki, stopy.y + dy * i / kroki, true)) return false;
      }
      return true;
    };
    // miejsceObok po nieudanych próbach zwraca środek bez sprawdzania.
    const zapas = dostepne(sc.x, sc.y) ? sc : dostepne(stopy.x, stopy.y) ? stopy : undefined;
    if (!zapas) {
      this.toast(tx('Podejdź od strony suchego lądu.', 'Approach from dry ground.'), 2200);
      return false;
    }
    const obok = () => {
      const p = miejsceObok(sc.x, sc.y, dostepne);
      return p.x === sc.x && p.y === sc.y ? zapas : p;
    };
    const [a, b] = o.nagroda.monety;
    const k=kluczSpotkania('scenka',mapaZKlucza(this.city,sc.id),sc.id);
    const wpis=stanSpotkania(k);
    if(wpis && 'final' in wpis.wyplaty) return false;
    if(wpis && !this.completeEncounter(k)) return false;
    const final=wpis && wyplata({k,kind:'!final',scenka:sc.typ,i:0,ile:1},session.exp,()=>0);
    const coins = luckyCoins(a + Math.floor((final?.los??Math.random)() * (b - a + 1)));
    const od = { x: sc.x, y: sc.y - 4, scenka: sc.id };
    let opozn = 0;
    for (const n of podzielZloto(coins)) {
      const p = obok();
      this.dropPickup(p.x, p.y, false, n, od, opozn);
      opozn += 80;
    }
    const owoce = o.nagroda.owoce;
    if (owoce) for (let i = 0; i < owoce[1]; i++) {
      const p = obok();
      this.dropFruit(p.x, p.y, owoce[0], od, opozn);
      opozn += 80;
    }
    const exp=final?.suma??extraExp(o.nagroda.exp,'scenka',sc.typ);
    session.exp += exp;
    this.zapisSpotkania();
    session.stats.scenki = (session.stats.scenki ?? 0) + 1;
    this.emitHud();
    const lup = tx('Na ziemi · monety × ', 'On the ground · coins × ') + coins
      + (owoce ? ` · ${goodsName(owoce[0])} × ${owoce[1]}` : '');
    this.toast(`${tr(o.final)} +${exp} EXP. ${lup}.`, 5200);
    return true;
  }

  /** ACT at a field stone (hidden target): bend down for KAMIENIE_POLNE.podniesMs, then it goes into the backpack. */
  private podniesKamien(k: { id: string; x: number; y: number }) {
    this.startCzynnosc({ id: k.id, x: k.x, y: k.y, barY: k.y - 10, ms: KAMIENIE_POLNE.podniesMs, kolor: 0xb8b0a4,
      koniec: () => {
        addFruit('kamien');
        this.kamieniePolne?.podnies(k.id);
      } });
  }

  /** ACT at a generator fruit tree: a short shake, then every fruit left falls down. */
  private zbierzZKorony(k: Korona) {
    const t = k.t, x = t.x / GEN_DOTS, y = t.y / GEN_DOTS, top = y - k.a.ky / GEN_DOTS + 3;
    const korony = this.mapView.korony;
    if (korony.owoce(t) <= 0) return;
    const owoc = DRZEWA_09.owoc[t.g] ?? 'jablko';
    this.startCzynnosc({ id: `drzewo:${t.x},${t.y}`, x, y, barY: top - 4, ms: ZBIERANIE_AKCJA.owoceMs, tikMs: ZBIERANIE_AKCJA.potrzasnijMs,
      kolor: 0x9fd35a, tik: () => korony.trzes(k),
      koniec: () => { let i = 0; while (korony.strac(k)) this.dropFruit(x + (i % 3 - 1) * 3, y - 4, owoc, undefined, 90 * i++); } });
  }

  /** ACT at an old fruit tree (Orchards: demo-planted and pre-09 look). */
  private zbierzZDrzewa(t: FruitTree) {
    if (!this.orchards.dostepne(t)) return;
    this.startCzynnosc({ id: `sad:${t.id}`, x: t.x, y: t.y, barY: t.y - 26, ms: ZBIERANIE_AKCJA.owoceMs, tikMs: ZBIERANIE_AKCJA.potrzasnijMs,
      kolor: 0x9fd35a, tik: () => { if (t.sprite) this.tweens.add({ targets: t.sprite, angle: { from: -4, to: 4 }, duration: 60, yoyo: true, onComplete: () => t.sprite?.setAngle(0) }); },
      koniec: () => { let i = 0; while (this.orchards.shake(t)) this.dropFruit(t.x + (i % 3 - 1) * 3, t.y, t.fruit, undefined, 90 * i++); } });
  }

  /** ACT at a notched generator tree: blows every `cios` ms by themselves until it falls (the old bar of blows). */
  private scinajKorone(k: Korona) {
    const t = k.t, x = t.x / GEN_DOTS, y = t.y / GEN_DOTS, top = y - k.a.ky / GEN_DOTS + 3;
    const ciosy = LAS.uderzenNaDrzewo;
    this.startCzynnosc({ id: `drzewo:${t.x},${t.y}`, x, y, barY: top - 4, wymagaSiekiery: true, ms: ciosy * ZBIERANIE_AKCJA.ciosMs, tikMs: ZBIERANIE_AKCJA.ciosMs,
      tik: () => { this.mapView.korony.trzes(k, true); this.woodChips(x, y - 3); navigator.vibrate?.(15); this.animateMelee(Math.atan2(y - this.player.y, x - this.player.x), false); },
      koniec: () => {
        this.mapView.korony.zetnij(k, this.player.x < x);
        this.mapView.redrawAround(x, y);
        const got = this.chopYield();
        this.dropFruit(x, y - 2, got);
        this.floatText(x, top, `+1 ${OWOCE[got].nazwa}`, '#e8c56a');
      } });
  }

  /** ACT at an old forest pine (pre-09 look). */
  private scinajSosne(p: ForestSpot) {
    const ciosy = Math.max(1, p.left);
    this.startCzynnosc({ id: `sosna:${p.id}`, x: p.x, y: p.y, barY: p.y - 30, wymagaSiekiery: true, ms: ciosy * ZBIERANIE_AKCJA.ciosMs, tikMs: ZBIERANIE_AKCJA.ciosMs,
      tik: (n) => { if (n < ciosy) this.forest.chop(p); this.woodChips(p.x, p.y - 4); this.animateMelee(Math.atan2(p.y - this.player.y, p.x - this.player.x), false); },
      koniec: () => { while (!this.forest.chop(p)) { /* the last blow fells it */ } this.dropFruit(p.x, p.y, this.chopYield()); this.toast('🪓 Drzewo ścięte!', 1000); } });
  }

  /** A felled tree gives wood with an axe (which wears one point per tree), else only brushwood (docs/ekonomia.md). */
  private chopYield(): Owoc {
    const a = axe();
    if (!a) return 'chrust';
    const r = useWeapon(a, session.level.zuzycie);
    if (r === 'warn') this.toast('⚠️ Siekiera się tępi – naostrz ją w sklepie (Napraw).', 2600);
    else if (r === 'broken') this.toast('🪓 Siekiera całkiem się stępiła.', 3500);
    return 'drewno';
  }

  /**
   * Every DIY shop and a third of the ordinary ones (picked by the shop's id, so always the same ones) sell the axe
   * (owner, 5 Oct 2026). `gear` places are DIY and sports shops together (the map keeps no OSM type), so sports
   * ones are told apart by name (SIEKIERA.sportowy).
   */
  private sellsAxe(p: CityPlace) {
    if (p.kind === 'gear') return !SIEKIERA.sportowy.test(p.name);
    let h = 0;
    for (const ch of p.id) h = (h * 31 + ch.charCodeAt(0)) | 0;
    return Math.abs(h) % SIEKIERA.coKtorySklep === 0;
  }

  /** The chopping bar over a crown: brass frame, segments filling up. */
  private drawChopBar(g: Phaser.GameObjects.Graphics, x: number, y: number, part: number) {
    const w = 16, h = 3, n = LAS.uderzenNaDrzewo;
    g.clear().setAlpha(1);
    g.fillStyle(0x1e1a24, 1).fillRect(x - w / 2 - 1, y - h - 1, w + 2, h + 2);
    g.fillStyle(0x6b4a22, 1).fillRect(x - w / 2, y - h, w, h);
    g.fillStyle(0xe9c56a, 1).fillRect(x - w / 2, y - h, Math.round(w * part), h);
    g.fillStyle(0x1e1a24, 1);
    for (let i = 1; i < n; i++) g.fillRect(x - w / 2 + Math.round((w * i) / n), y - h, 0.5, h);
  }

  /** Bars fade after a while without a blow, and the progress is lost. */
  private updateChopping(now: number) {
    for (const [id, c] of this.chopping) {
      const idle = now - c.last;
      if (idle < DRZEWA_09.pasekGasnieMs - 500) continue;
      c.bar.setAlpha(Math.max(0, (DRZEWA_09.pasekGasnieMs - idle) / 500));
      if (idle >= DRZEWA_09.pasekGasnieMs || !c.k.im.active) {
        c.bar.destroy();
        this.chopping.delete(id);
      }
    }
  }

  /** Little wood chips flying from the trunk. */
  private woodChips(x: number, y: number) {
    for (let i = 0; i < 5; i++) {
      const r = this.add.rectangle(x, y, 1, 1, [0xc9a46a, 0x8a613f, 0xe2c08a][i % 3]).setDepth(1_040_000);
      this.tweens.add({ targets: r, x: x + (Math.random() - 0.5) * 16, y: y - 2 - Math.random() * 6, alpha: 0, duration: 380 + Math.random() * 200, ease: 'Quad.easeOut', onComplete: () => r.destroy() });
    }
  }

  /** A short line over a tree (why it can't be cut, it's bare…): the full text the first time, later only a sign. */
  private treeBubble(x: number, y: number, text: string, why: string) {
    this.treeSaid.add(why);
    this.floatText(x, y, text, '#f3ecd8', text.length > 3 ? 1600 : 700);
  }

  private floatText(x: number, y: number, text: string, color: string, ms = 900) {
    const t = this.add
      .text(x, y, text, { fontFamily: 'Jersey Exp, sans-serif', fontSize: '6px', color, stroke: '#1e1a24', strokeThickness: 3, resolution: 4, align: 'center', wordWrap: { width: 110 } })
      .setOrigin(0.5, 1)
      .setDepth(1_060_000);
    this.tweens.add({ targets: t, y: y - 8, alpha: { from: 1, to: 0 }, delay: ms * 0.6, duration: ms * 0.4, onComplete: () => t.destroy() });
  }

  /** Vegetables being picked: a bar over each fills up in WARZYWA.zbiorSekund. */
  private harvests: { spot: ForestSpot; start: number; bar: Phaser.GameObjects.Graphics }[] = [];

  private startHarvest(spot: ForestSpot, now: number) {
    this.harvests.push({ spot, start: now, bar: this.add.graphics().setDepth(1_050_000) });
  }

  private updateHarvests(now: number) {
    const ms = WARZYWA.zbiorSekund * 1000;
    this.harvests = this.harvests.filter((h) => {
      const { spot, bar } = h;
      // Walked away: picking stops.
      if (Math.hypot(spot.x - this.player.x, spot.y - this.player.y) > 30 * PX_PER_M) {
        bar.destroy();
        return false;
      }
      const t = Math.min(1, (now - h.start) / ms);
      bar.clear().fillStyle(0x1e1a24, 0.8).fillRect(spot.x - 7, spot.y - 14, 14, 3).fillStyle(0x7fd35a, 1).fillRect(spot.x - 6.5, spot.y - 13.5, 13 * t, 2);
      if (t < 1) return true;
      bar.destroy();
      const f = spot.veg!;
      addFruit(f);
      session.stats.fruit++;
      spot.sprite?.destroy();
      if (spot.id.startsWith('pole:')) this.mapView.zbierzUprawe(spot.id.slice(5), spot.x, spot.y);
      else this.forest.picked(spot.id);
      this.toast(`+1 ${OWOCE[f].nazwa}`, 800);
      this.emitHud();
      return false;
    });
  }

  private swingSide = 1;
  private krokAtaku = { x: 0, y: 0 };

  private animateMelee(aim: number, strong: boolean, wir = false, moznaPchnac = false,
    oburacz?: 'wir' | 'wymach' | 'ukos' | 'ziemia', czasMs?: number) {
    this.view3d?.hit();
    const id = meleeSound(gear.equip.bron, strong);
    const epoch = this.combatAudio.epoch;
    const sound = (ms: number) => { if (this.combatAudio.epoch === epoch) this.combatAudio.at(id, ms, () => !this.player.isDead && !this.leaving); };
    // The mixer fires when the arm reaches the sample's lead-in, also after an asynchronous weapon swap.
    if (!this.ludzik3d?.atakuj(aim, sound, COMBAT_SOUNDS[id].cue * 1000, { mocny: strong, wir, moznaPchnac, oburacz, czasMs, krok: this.krokAtaku })) sound(WALKA.ciosMs * (strong ? 1.6 : 1) * .206);
  }

  /**
   * The weapon in hand flies across in front of the hero, from left to right
   * and next time from right to left (content/walka.ts WALKA). A strong
   * attack: a bigger, golden-edged, slower and wider swing.
   */
  private swingWeapon(aim: number, strong: boolean) {
    const key = itemTexture(gear.equip.bron ?? 'kijek');
    if (!key || !this.textures.exists(key)) return;
    const W = WALKA;
    const half = ((W.lukStopnie * Math.PI) / 180 / 2) * (strong ? 1.3 : 1);
    const side = this.swingSide;
    this.swingSide = -side;
    const img = this.add.image(this.player.x, this.player.y, key).setOrigin(0.2, 0.8);
    const size = W.wielkoscBroni * (strong ? 1.35 : 1) * SKALA_POSTACI;
    img.setDisplaySize(size, size);
    if (strong) img.setTint(0xfff0b0);
    const st = { a: aim - half * side };
    const place = () => {
      // The hilt in the hero's hand, the blade pointing out along the swing (the pictures point up-right).
      const cx = this.player.x + Math.cos(st.a) * 3 * SKALA_POSTACI;
      const cy = this.player.y - 3 * SKALA_POSTACI + Math.sin(st.a) * 3 * SKALA_POSTACI;
      img.setPosition(cx, cy).setRotation(st.a + Math.PI / 4);
      // In front of the hero when swinging down, behind when up.
      img.setDepth(this.player.depth + (Math.sin(st.a) > -0.3 ? 1 : -1));
    };
    place();
    this.tweens.add({
      targets: st, a: aim + half * side, duration: W.ciosMs * (strong ? 1.6 : 1), ease: 'Cubic.Out',
      onUpdate: place,
      onComplete: () => this.tweens.add({ targets: img, alpha: 0, duration: 90, onComplete: () => img.destroy() }),
    });
  }

  /** A white swoosh along the sword's arc. */
  private drawSweep(aim: number, arc: number, reach: number) {
    const g = this.add.graphics().setDepth(this.player.depth + 1);
    const cx = this.player.x;
    const cy = this.player.y + 2;
    g.lineStyle(4, 0xffffff, 0.35);
    g.beginPath();
    g.arc(cx, cy, reach * 0.8, aim - arc / 2, aim + arc / 2);
    g.strokePath();
    g.lineStyle(1.5, 0xffffff, 0.9);
    g.beginPath();
    g.arc(cx, cy, reach * 0.8, aim - arc / 2, aim + arc / 2);
    g.strokePath();
    this.tweens.add({ targets: g, alpha: 0, duration: 180, onComplete: () => g.destroy() });
  }

  private dropFruit(x: number, y: number, fruit: Owoc, od?: ZrodloLupu, opozn = 0) {
    const tex = GOODS_TEX[fruit];
    const obraz = (px: number, py: number) => {
      const img = this.add.image(px, py, tex);
      const limit = OWOCE[fruit].grupa === 'surowce' ? 8 / Math.max(1, img.width, img.height) : Infinity;
      return img.setScale(Math.min(artScale(tex), limit));
    };
    if (od) {
      // Loot from a creature: pops out of the body like gold.
      przygotujLup(this);
      const item = obraz(x, y).setDepth(y);
      item.setData('kind', `fruit:${fruit}`);
      this.wyrzucLup(item, od, opozn, false);
      return;
    }
    const tx = x + (Math.random() - 0.5) * 16;
    const ty = y + 4 + Math.random() * 8;
    const item = obraz(x, y - 10).setDepth(ty);
    item.setData('kind', `fruit:${fruit}`);
    // Falls from the crown to the ground, then can be picked up.
    this.tweens.add({ targets: item, x: tx, y: ty, duration: 280, ease: 'Bounce.Out', onComplete: () => this.pickups.push(item) });
  }

  /**
   * A dragon starts fighting (SmokAI). the other dragons are
   * data (content/smoki.ts): the story's dragon is 'cien' (attacks come in phases, life = SMOK_CIOSOW
   * blows of the hero's sword), the others have their species' life.
   */
  private dragonFight(s: Enemy) {
    // The QR demo's Wawel dragon: the artist's mountain dragon (owner, 7 Oct 2026: the old small green placeholder
    // didn't read as a dragon); never beaten – the demo makes it fly off after SEN.ciosowDoOdlotu hits.
    if (this.demoRun?.isDragon(s)) {
      s.gatunek = 'gorski';
      this.dragons.set(s, new SmokAI(this, s, 'gorski', this.smokHost(SEN.trudnoscSmoka), { widocznyOdlot: true }));
      return;
    }
    const story = s === this.story.dragonSprite;
    const g: GatunekId = s.gatunek ?? (story ? 'cien' : 'lesny');
    s.gatunek = g;
    if (story) s.hp = Math.max(s.hp, Math.round(GameScene.SMOK_CIOSOW * meleeDamage() * (s.power ?? 1) * s.mnoznikHp));
    else if (!s.getData('smokZycie')) {
      s.hp = Math.round((GATUNKI_SMOKOW[g].zycie || 400) * (s.power ?? 1) * s.mnoznikHp * zycieBossa(poziomPostaci(session.exp))); // 'cien' called on the test server: 400
      s.setData('smokZycie', true);
    }
    this.dragons.set(s, new SmokAI(this, s, g, this.smokHost()));
  }

  /** A beaten dragon's loot (content/smoki.ts): dragon scales into the backpack, gold on the ground, EXP. */
  private smokLup(g: GatunekId, x?: number, y?: number) {
    const L = GATUNKI_SMOKOW[g].lup;
    const roll = ([a, b]: [number, number]) => a + Math.floor(Math.random() * (b - a + 1));
    const n = roll(L.luska);
    for (let i = 0; i < n; i++) addFruit('luska');
    if (n) this.toast(`🐉 Łuska smocza ×${n}`, 2500);
    const zloto = roll(L.zloto);
    if (zloto && x !== undefined && y !== undefined) {
      podzielZloto(zloto).forEach((k, i) => {
        const at = miejsceObok(x, y!, (px, py) => this.freeFeet(px, py), undefined, [8, 20]);
        this.dropPickup(at.x, at.y, false, k, { x, y: y! - 6 }, 120 + i * 80);
      });
    }
    if (L.exp) session.exp += extraExp(L.exp,'smok',g);
    this.gearChanged();
  }

  /** Index of the difficulty (0 Dziecięcy … 4 Hardkor) for the dragons' table. */
  private trudnoscIdx() {
    return Math.max(0, TRUDNOSCI.indexOf(session.level));
  }

  /** What a dragon's brain may do to the hero (damage as a share of full life, states, shaking). */
  private smokHost(trudnosc = this.trudnoscIdx()) {
    const mult = () => TRUDNOSC_SMOKOW.obrazenia[trudnosc] ?? 1;
    return {
      player: this.player,
      W: 56 * 0.36 * SKALA_POSTACI,
      trudnosc,
      blocked: (x: number, y: number) => this.city.isBlocked(x, y),
      hurt: (from: Phaser.Math.Vector2, czesc: number, fizyczne = true) => {
        if (this.player.ochronaM || this.time.now < this.noHurtUntil || this.player.isDead) return;
        // Fractions of a half-heart add up (Dziecięcy: a bite is 4 % of life, less than half a heart).
        const pending = this.smokCarry + poPancerzu(czesc * PLAYER.maxHp * mult(), defense(), fizyczne, ochronaEliksiru());
        const dmg = Math.floor(pending);
        if (!this.player.hurt(from, this.time.now, dmg)) return;
        this.smokCarry = pending - dmg;
        this.emitHud();
        if (this.player.isDead) this.onPlayerDeath();
      },
      drain: (czesc: number) => this.smokDrain(czesc * mult()),
      stan: (st: StanGracza, ms: number) => {
        const now = this.time.now;
        const cur = this.stany[st];
        this.stany[st] = { do: Math.max(cur?.do ?? 0, now + ms), tik: cur?.tik ?? now + 500 };
        if (st === 'zatrucie') this.emitHud();
      },
      shake: (px: number, ms: number) => {
        if (!trzesienieWlaczone()) return this.flash(ms);
        const cam = this.cameras.main;
        cam.shake(ms, px / Math.max(1, cam.width / cam.zoom), true);
        try {
          navigator.vibrate?.(Math.min(400, ms));
        } catch {
          /* no vibration */
        }
      },
    };
  }

  // ------------------------------------------------------------------ Łowiska test pilot (wolf packs)

  /** Wspólny limit równoczesnych sekwencji ataku wokół bohatera (brief: 2 wręcz + 1 dystans). */
  private rezerwujAtak(typ: 'wrecz' | 'dystans', zawsze = false): boolean {
    const limit = LOWISKA.limitAtakow[typ];
    if (typ === 'wrecz') {
      if (this.atakiWrecz >= limit && !zawsze) return false;
      this.atakiWrecz++;
      return true;
    }
    if (this.atakiDystans >= limit) return false;
    this.atakiDystans++;
    return true;
  }

  private zwolnijAtak(typ: 'wrecz' | 'dystans') {
    if (typ === 'wrecz') this.atakiWrecz = Math.max(0, this.atakiWrecz - 1);
    else this.atakiDystans = Math.max(0, this.atakiDystans - 1);
  }

  private wilkHost(sila = () => 1, udzial?: Udzial): StworHost {
    const parametry = udzial && this.parametryFali(udzial.miejsce,udzial.czlonek);
    const fala = udzial && parametry ? { udzial, koordynacja:this.koordynacja,
      tempo:parametry.tempo, odpoczynek:parametry.odpoczynek } : undefined;
    return {
      fala,
      scene: this,
      player: this.player,
      sounds: this.combatAudio,
      zasiegAtaku: () => session.level.zasiegAtaku !== false,
      przejscie: (ax, ay, bx, by) => przejscieSiedlisk(this.city, ax, ay, bx, by),
      hurt: (from: Phaser.Math.Vector2, obrazenie: number, fizyczne = true) => {
        if (this.player.ochronaM || this.time.now < this.noHurtUntil || this.player.isDead) return;
        const pending = this.wilkCarry + poPancerzu(obrazenie * sila() * session.level.obrazenia * blokTarczy(gear.equip.dystans, fizyczne), defense(), fizyczne, ochronaEliksiru());
        const dmg = Math.min(Math.floor(pending), this.city.loch ? Math.max(1, Math.floor(PLAYER.maxHp * MAKS_CIOS_POD_ZIEMIA)) : Infinity);
        const ochrona = fala?.koordynacja.ochronaMs(session.level.wiek === 6);
        if (!this.player.hurt(from, this.time.now, dmg, 1, ochrona)) return;
        this.wilkCarry = Math.min(1, pending - dmg);
        this.emitHud();
        if (this.player.isDead) this.onPlayerDeath();
      },
      rezerwuj: (typ, zawsze) => this.rezerwujAtak(typ, zawsze),
      zwolnij: (typ) => this.zwolnijAtak(typ),
      spowolnij: (mnoznik, ms) => {
        // Never stacked (brief: at least 50 % speed, at most 2 s).
        this.spowolnienie = Math.max(0.5, mnoznik);
        this.spowolnienieDo = this.time.now + Math.min(2000, ms);
      },
      sciana: (x, y) => this.city.isBlocked(x, y) || this.landmarks.blocked(x, y),
      // Atlas bestiariusza, etap 2a: sztuczki (objects/StworAI.ts).
      kierunek: () => this.player.facing,
      unieruchom: (ms, ciosow) => {
        if (niesieZywiol('ogien')) return false; // fire burns the web at once
        this.wSieci = { do: this.time.now + ms, ciosow };
        return true;
      },
      niesieZywiol,
      lupy: (x, y, r) => this.pickups.filter((i) => i.active && i.getData('lup') && !i.getData('zKufra') && !i.getData('ukradziony')
        && this.time.now >= ((i.getData('gotowyAt') as number | undefined) ?? 0) && Math.hypot(i.x - x, i.y - y) <= r),
      zabierz: (item) => {
        item.setData('ukradziony', true).setVisible(false);
        pokazFx(item, false);
        this.pickups = this.pickups.filter((p) => p !== item);
      },
      oddaj: (item, x, y, premia) => {
        this.oddajLup(item, x, y);
        if (premia > 0) this.dropPickup(x, y, false, premia, { x, y: y - 4 }, 120);
      },
      zostawWNorze: (item, x, y) => {
        const nora = this.add.ellipse(x, y + 2, 9, 5, 0x1e1a24, 0.85).setDepth(-1e7 + 0.9);
        this.time.delayedCall(60000, () => nora.destroy());
        this.oddajLup(item, x + 5, y + 3);
      },
      wolne: (x, y) => this.freeFeet(x, y),
      oderwij: (me, rodzaj) => {
        const at = miejsceObok(me.x, me.y, (px, py) => this.freeFeet(px, py), undefined, [6, 14]);
        if (this.przyNpc(at.x, at.y)) return;
        const e = this.spawnEnemy(at.x, at.y, undefined, rodzaj as RodzajWroga);
        e.temp = true;
        e.pokolenie = me.pokolenie + 1;
        e.poziomLochu = me.poziomLochu;
        const dom = (me as Enemy).lowiskoHome;
        e.lowiskoHome = dom ?? { x: me.x, y: me.y, r: 40 * PX_PER_M };
        e.lastProvokedAt = this.time.now;
        e.pursuitUntil = this.time.now + 15000;
      },
      toast: (t, ms) => this.toast(t, ms ?? 2000),
      wloczka: () => bezPajakow(),
      rdza: (ms) => {
        this.rdzaDo = Math.max(this.rdzaDo, this.time.now + ms);
        if (!this.rdzaPowiedziana && session.level.zuzycie) { this.rdzaPowiedziana = true; this.toast(SZTUCZKI_TEKSTY.rdza, 2000); }
      },
      zaslona: (kolor, ms) => {
        if (this.time.now >= this.zaslonaDo && this.time.now - this.zaslonaPowiedziana > 6000) { this.zaslonaPowiedziana = this.time.now; this.toast(SZTUCZKI_TEKSTY.wChmurze, 1500); }
        this.zaslonaDo = Math.max(this.zaslonaDo, this.time.now + ms);
        this.zaslonaKolor = kolor;
      },
      rodzinny: () => session.level.wiek <= 6,
      klatwa: (typ, ms, sila) => this.rzucKlatwe(typ, ms, sila),
      odrzuc: (from, metry, ms) => {
        if (this.player.isDead) return;
        const dx = this.player.x - from.x, dy = this.player.y - from.y, d = Math.hypot(dx, dy) || 1;
        const v = (metry * PX_PER_M) / (ms / 1000);
        this.player.vel.set((dx / d) * v, (dy / d) * v);
        this.player.stunnedUntil = this.time.now + ms;
        if (this.time.now - this.odrzutPowiedziany > 8000) { this.odrzutPowiedziany = this.time.now; this.toast(SZTUCZKI_TEKSTY.odrzut, 1200); }
      },
      inni: (me) => {
        const out: { x: number; y: number }[] = [];
        for (const [e] of this.wilki) if (e !== me && e.active && !e.isDead && !e.inAir && !e.podZiemia && Math.abs(e.x - me.x) < 30 && Math.abs(e.y - me.y) < 30) out.push(e);
        return out;
      },
    };
  }

  /** Zasłona (etap 2b): ciemność (sadza, kurz) albo mleczna para wokół bohatera, z małym jaśniejszym kręgiem przy nim. */
  private rysujZaslone(now: number) {
    const cel = now < this.zaslonaDo ? 1 : 0;
    if (!this.zaslonaObraz && !cel) return;
    if (!this.zaslonaObraz) {
      const key = 'zaslona-krag2';
      if (!this.textures.exists(key)) {
        const c = this.textures.createCanvas(key, 256, 256)!;
        const ctx = c.getContext();
        const gr = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
        gr.addColorStop(0, 'rgba(255,255,255,0)');
        gr.addColorStop(0.12, 'rgba(255,255,255,0.7)');
        gr.addColorStop(0.3, 'rgba(255,255,255,1)');
        gr.addColorStop(1, 'rgba(255,255,255,1)');
        ctx.fillStyle = gr;
        ctx.fillRect(0, 0, 256, 256);
        c.refresh();
      }
      this.zaslonaObraz = this.add.image(0, 0, key).setDepth(999_600).setAlpha(0);
    }
    const o = this.zaslonaObraz;
    const v = this.cameras.main.worldView;
    o.setPosition(this.player.x, this.player.y - 6).setDisplaySize(Math.max(v.width, v.height) * 1.5, Math.max(v.width, v.height) * 1.5);
    o.setTint(this.zaslonaKolor === 'para' ? 0xdde4ea : this.zaslonaKolor === 'kurz' ? 0x3a3024 : 0x141218);
    const docel = cel * (this.zaslonaKolor === 'para' ? 0.85 : 0.8);
    o.setAlpha(o.alpha + (docel - o.alpha) * 0.15);
    o.setVisible(o.alpha > 0.01);
  }

  /** A lingering effect's tick (burning, acid, poison): no knock-back; fractions add up. */
  private smokDrain(czesc: number) {
    if (this.player.isDead || session.immortal && this.player.hp <= 1) return;
    if (this.player.ochronaM || this.time.now < this.noHurtUntil) return;
    const pending = this.smokCarry + czesc * PLAYER.maxHp;
    const n = Math.floor(pending);
    this.smokCarry = pending - n;
    if (n <= 0) return;
    this.player.drain(n);
    this.player.setTint(0xff9a8a);
    this.time.delayedCall(120, () => this.player.clearTint());
    this.emitHud();
    if (this.player.isDead) this.onPlayerDeath();
  }

  /** Burning, acid burns and poison from dragons: their ticks; poison slows the walk (applied in update). */
  private updateStany(now: number) {
    const T: Record<StanGracza, { tik: number; obrazenia: number }> = {
      podpalenie: ATAKI_SMOKA.ogien.podpalenie,
      oparzenie: ATAKI_SMOKA.kwas.oparzenie,
      zatrucie: { tik: ATAKI_SMOKA.dym.tik, obrazenia: ATAKI_SMOKA.dym.obrazenia },
    };
    let changed = false;
    for (const k of Object.keys(this.stany) as StanGracza[]) {
      const st = this.stany[k]!;
      if (now >= st.do) {
        delete this.stany[k];
        changed = changed || k === 'zatrucie';
        continue;
      }
      if (now >= st.tik) {
        st.tik = now + T[k].tik;
        this.smokDrain(T[k].obrazenia * (TRUDNOSC_SMOKOW.obrazenia[this.trudnoscIdx()] ?? 1));
      }
    }
    if (changed) this.emitHud();
  }

  /** Instead of shaking (switched off in the menu): a short white flash. */
  private flash(ms: number) {
    this.cameras.main.flash(Math.min(250, ms), 255, 250, 235);
  }

  /** An arrow (bolt, bullet) stuck in a creature: counted on it, returned on its death (WALKA.luk.zwrotStrzal). */
  private wbijStrzale(e: Enemy, k: Amunicja) {
    const w = (e.getData('wbite') as Partial<Record<Amunicja, number>> | undefined) ?? {};
    w[k] = (w[k] ?? 0) + 1;
    e.setData('wbite', w);
  }

  /** Owner, 8 Dec 2026: 80% of the arrows shot into a monster come back as loot when it dies (each rolled alone). */
  private zwrocStrzaly(e: Enemy) {
    const w = e.getData('wbite') as Partial<Record<Amunicja, number>> | undefined;
    if (!w) return;
    e.setData('wbite', undefined);
    for (const k of Object.keys(w) as Amunicja[]) {
      let n = 0;
      for (let i = 0; i < (w[k] ?? 0); i++) if (Math.random() < WALKA.luk.zwrotStrzal) n++;
      if (n) this.upuscAmunicje(e.x + (Math.random() - 0.5) * 6, e.y + (Math.random() - 0.5) * 4, k, n, { x: e.x, y: e.y });
    }
  }

  /** A bundle of ammunition on the ground (picked up by walking over it, like coins). */
  private upuscAmunicje(x: number, y: number, k: Amunicja, n: number, od?: { x: number; y: number }) {
    przygotujLup(this);
    const key = this.textures.exists(`item-${k}`) ? `item-${k}` : TEX.questItem;
    const item = this.add.image(x, y, key).setDepth(y).setDisplaySize(9, 9).setOrigin(0.5, 0.8);
    item.setData('kind', `ammo:${k}`).setData('n', n).setData('bob', true);
    this.wyrzucLup(item, od ?? { x, y }, 120, false);
  }

  /** Walka drużyny: na ulicy, a z `jama` na poziomie wspólnego podziemia. */
  private lowcaPowiedziany=0;
  private uruchomWspolna(jama?:ConstructorParameters<typeof SurfaceCombat>[0]['jama']) {
    const surface=this.surface=new SurfaceCombat({
      znane:()=>[...this.streets.grupy.map(g=>g.grupa?.miejsce),...(this.scenki?.miejsca()??[])],
      jama,
      city:this.city,player:this.player,time:this.time,
      spawn:(x,y,kind)=>{
        const s=this.spawnEnemy(x,y,undefined,kind,true);
        s.temp=true;s.setData('partyOnly',true);
        return s;
      },
      remove:s=>{
        this.enemies=this.enemies.filter(e=>e!==s);
        if(s.active)s.destroy();
      },
      hurt:(s,amount,life,seq)=>{
        const before=this.player.hp;
        if(!s.wychodzi && !this.player.level && !this.przyStalym(this.player.x,this.player.y))
          this.wilkHost().hurt(new Phaser.Math.Vector2(s.x,s.y),amount);
        this.events.emit('aid-wound',life,seq,before-this.player.hp);
      },
      stopAI:s=>{
      this.wilki.get(s as Enemy)?.destroy();
      this.wilki.delete(s as Enemy);
      },
      wygrana:()=>this.game.events.emit('victory'),
      blysk:(s,co)=>this.magia?.blysk(s,co),
      plonie:(s,doMs)=>this.magia?.obcyPlomien(s,doMs),
      sciana:(x,y)=>this.city.isBlocked(x,y)||this.landmarks.blocked(x,y),
      umysl:(s,profil,oslab,cios)=>{
        // Ta sama walka co solo: trafienie, pancerz bohatera, sieci i kałuże liczy gra tego gracza. Pomocników przysyła serwer, łupu nikt nie kradnie.
        const h=this.wilkHost(()=>cios().pow);
        return new StworAI({...h,oderwij:undefined,lupy:undefined,rezerwuj:()=>true,zwolnij:()=>{},hurt:(from,obrazenie,fizyczne)=>{
          if(s.wychodzi || this.player.level || this.przyStalym(this.player.x,this.player.y) || (profil.rodzinnyUcieka && session.level.wiek<=6))return;
          const before=this.player.hp,{life,seq}=cios();
          h.hurt(from,obrazenie,fizyczne);
          if(this.player.hp<before)this.events.emit('aid-wound',life,seq,before-this.player.hp);
        }},s,{x:s.x,y:s.y,r:1e9},profil,{oslab});
      },
      rozstaw:(m,ile)=>rozstawWyjscie(this.wejscieM(m),ile,punktSpotkania(m),this.wolnePrzyWejsciu,this.player),
      przyWejsciu:m=>{const w=this.wejscieM(m);return Math.hypot(this.player.x-w.x,this.player.y-w.y)<=WEJSCIA.budziM*PX_PER_M},
      wychodz:(s,m,i,cel)=>this.wychodzenie?.dodaj(s,this.wejscieM(m),cel,i,punktSpotkania(m),m.gatunek==='kopacz'),
      dead:(s,f)=>this.sharedDeath(s as Enemy,f),
      lowca:s=>{
        this.events.emit('party-warning',s,true);
        if(this.time.now<this.lowcaPowiedziany)return;
        this.lowcaPowiedziany=this.time.now+20000;
        this.toast(tx('🎯 Upatrzył sobie ciebie! Trzymaj się blisko towarzysza z mieczem – jego cios go odciągnie.','🎯 It has picked you out! Stay close to a sword-bearer – their blow will draw it away.'),3600);
      },
      notify:n=>this.toast(n?tx('⚔ Nadchodzą ','⚔ Incoming ')+'★'.repeat(n):tx('Wznawiam wspólną walkę…','Reconnecting to combat…'),1600)
    });
    const warning=(s:Slime,target:boolean)=>{
      const mark=this.add.text(s.x,s.y-28,target?'!!':'!',{fontSize:'14px',fontStyle:'bold',
        color:target?'#ffcd57':'#ffffff',stroke:'#34150d',strokeThickness:3}).setOrigin(.5).setDepth(s.y+60);
      mark.setVisible(s.visible);
      this.time.delayedCall(620,()=>mark.destroy());
    };
    this.events.on('party-warning',warning);
    this.events.once('shutdown',()=>this.events.off('party-warning',warning));
    this.events.once('shutdown',()=>{surface.close();this.surface=undefined});
  }

  /** Drużyna zeszła za tą samą grupą: wrogowie z serwera, towarzysze widoczni obok. */
  private uruchomJame(z:Zejscie) {
    const plan=this.city.loch!, poziom=plan.poziom as 3|4|5;
    this.uruchomWspolna({...z,poziom,
      komnaty:p=>wKomnatach(plan,p,p.czlonkowie).map(q=>q.punkt),
      pokonana:(p,udzial)=>{
        const lup=udzial?premiaGrupy(p,Math.random):[];
        if(lup.length)this.lupZPanelu(this.player.x,this.player.y,lup);
        if(p.fala<5)this.toast(tx('Droga w głąb jest wolna.','The way deeper is open.'),3500);
      },
      przejdz:mapa=>this.przejdzPoziom(poziom,idPoziomu(mapa,poziom)),
      wzmocnieni:n=>this.toast(tx(`Jest was ${n}. Wrogowie są twardsi.`,`There are ${n} of you. The foes are tougher.`),3000),
      koniec:()=>{
        if(!this.loch || this.travelling || this.player.isDead)return;
        this.toast(tx('Drużyna zostawiła to miejsce. Wracasz na górę.','The party has left this place. You head back up.'),3500);
        this.time.delayedCall(1500,()=>{if(this.loch && !this.player.isDead)this.wyjdzZLochu()});
      },
    });
    bindPartyWorld(this,()=>this.scene.isVisible()&&!this.travelling&&!this.leaving&&!loadingGame()&&!this.player.isDead,
      (x,y)=>pointInPolygon(this.vision,x,y),{klucz:z.klucz,poziom});
  }

  /** Czy ten poziom podziemia jest już czysty (samemu albo z drużyną). */
  private get podNizej() { return this.city.loch?.kanal ? lochSesja.druzyna ? !!this.surface?.poziomJamy.nizej : !!this.posilki?.moznaNizej : false; }

  private kolejkaSpotkania?: Phaser.Time.TimerEvent;
  private zapisSpotkania() {
    if (this.kolejkaSpotkania || demo.on) return;
    this.kolejkaSpotkania=this.time.delayedCall(500,()=>{
      this.kolejkaSpotkania=undefined;
      if(!this.leaving && !this.player.isDead) this.save(true);
    });
  }
  private rozliczeniGrup = new WeakSet<Enemy>();
  // The solo ledger rejects a completion without all its original slots.
  // Shared deaths have their own receipts and cannot mint a second payout.
  private completeEncounter(k:string) {
    const entry=stanSpotkania(k);
    return entry && entry.liczby[1] && Array.from({length:entry.liczby[1]},(_,i)=>'1/'+i)
      .every(id=>Object.hasOwn(entry.wyplaty,id));
  }

  private sharedEnemy(s:Enemy) {
    if(s.okaz && session.token?.startsWith('pilot:'))return false;
    return !this.loch && !this.city.loch && !s.duel && !s.missionId && !s.peaceful &&
      !s.folkQuest && !s.kukla && !s.elzet && !s.cwiczebny && s.kindId!=='smok' &&
      !s.udzial && !!(s.lowisko || s.scenka || (s.ambient && celAktora(s)) || s.grupaUliczna || s.getData('nightSlot'));
  }

  private processingShared=false;
  private sharedDeath(s:Enemy,f:CombatEnemy) {
    const cel=celAktora(s),token=session.token,scene=this.surface;
    const finish=(credit:boolean,share?:(xp:number)=>number)=>{
      this.processingShared=true;
      try {this.onEnemyKilled(s,!credit,share,f.loot!==false,Number(f.enemyKey.split('|')[1])||1)}
      finally {
        this.processingShared=false;
        s.awaitingCredit=false;
        if(s.active && !s.alpha)s.destroy();
      }
    };
    if(!f.eligible || !f.deathId || !f.enemyKey.startsWith(s.kindId+'|'))return finish(false);
    const death={deathId:f.deathId,enemyKey:f.enemyKey};
    const valid=()=>scene===this.surface && token===session.token;
    const claim=async()=>{
      if(!valid())return;
      try {
        const status=await rewards.settle(death,s.kindId,cel?'ruchy':'extra',share=>{
          if(!valid() || (cel && zaplacono(cel)))return false;
          finish(true,share);
          return true;
        });
        if(!valid())return;
        if(status==='staged')this.zapisSpotkania();
        else finish(false);
      } catch {
        if(!valid())return;
        if(this.rozliczeniGrup.has(s)){
          this.toast(tx('Błąd rozliczenia. Wczytaj ostatni zapis.','Reward error. Reload your last save.'));
          return;
        }
        this.time.delayedCall(2500,()=>void claim());
      }
    };
    void claim();
  }

  /** `lup` = false: za mały wkład we wspólnej walce, zostaje EXP i licznik. */
  private onEnemyKilled(s: Enemy, shared=false, share?:(xp:number)=>number, lup=true, falaDruzyny=1) {
    const cel=celAktora(s);
    if (s.ambient || s.scenka || cel) {
      if (this.rozliczeniGrup.has(s)) return;
      this.rozliczeniGrup.add(s);
    }
    if (s.udzial && !this.posilki?.zabity(s.udzial,s)) return;
    if (!s.duel && !shared) this.zwrocStrzaly(s);
    if (s.minions && WODNIK.blobyZnikajaZNim) for (const m of s.minions) this.dissolve(m);
    this.dragons.get(s)?.destroy();
    this.dragons.delete(s);
    this.wilki.get(s)?.destroy();
    this.wilki.delete(s);
    if (this.sprawa?.zabity(s)) { this.enemies = this.enemies.filter(e => e !== s); return; }
    if (s.duel) return this.endDuel(s, true);
    if (this.demoRun?.isDragon(s)) {
      this.enemies = this.enemies.filter((e) => e !== s);
      this.demoRun.onDragonKilled(s);
      return;
    }
    if (s === this.story.dragonSprite) {
      this.enemies = this.enemies.filter((e) => e !== s);
      this.smokLup('cien');
      this.story.dragonKilled();
      return;
    }
    if (s.kindId === 'smok' && s.gatunek) {
      if (s.ownLook) smokSmierc(this, s, s.gatunek); // the artist's dragon lies down and fades
      this.enemies = this.enemies.filter((e) => e !== s);
      this.smokiNaMapie?.pokonany(s);
      // A deposit's neighbour beaten (the wrong way): no reward, imps loot the warm rocks (ZlozaPierwotne).
      const odl = s.getData('odlamek') as string | undefined;
      if (odl) this.zlozaPierwotne?.poWalce(odl, s.x, s.y);
      else this.smokLup(s.gatunek, s.x, s.y);
      session.stats.kills.smok = (session.stats.kills.smok ?? 0) + 1;
      this.emitHud();
      return;
    }
    if(shared){
      this.enemies=this.enemies.filter(e=>e!==s);
      this.emitHud();
      this.afterDeath(s);
      return;
    }
    // New fight: loot/EXP set per creature in the admin panel (tab „🐺 Stworki”, content/stwory.ts), else the old drops.
    const ustawione = live() ? stwory[s.kindId] : undefined;
    const nagroda = (s.getData('nagroda') as number | undefined) ?? 1;
    if (cel && zaplacono(cel)) { this.enemies=this.enemies.filter(e=>e!==s); return; }
    const wynik=cel && wyplata({...cel,kind:s.kindId,pietro:s.poziomLochu||1,
      mnoznik:nagroda,straznik:!!s.getData('straznikSkarbu')},session.exp,()=>ustawione?.exp??s.kind.exp,share);
    if(wynik) this.zapisSpotkania();
    const zPanelu = wynik ? wynik.lup : live() ? losujLup(s.kindId) : null;
    const zdobycz = [...zPanelu ?? []]; // kopia: dodatki nie mogą trafić do dziennika
    if (!zPanelu && lup) {
      this.dropLoot(s.x, s.y, s.kindId);
      if (live() && !ZWIERZETA.has(s.kindId)) {
        const id = losujPancerz(Math.random, losujJakosc);
        if (id) zdobycz.push({ co: id, ile: 1 });
      }
    }
    const sprzet = live() && !wynik ? losujSprzet(s.kindId, !!s.getData('straznikSkarbu')) : null;
    if (sprzet) zdobycz.push({ co: sprzet, ile: 1 });
    // Im głębiej, tym więcej złota. W drużynie dodatek dzieli się tak jak EXP.
    const fala = s.udzial?.plan.fala ?? falaDruzyny;
    if (lup) zdobycz.push(...dodatekZaGlebokosc(zdobycz, 1 + (balansPietra(s.poziomLochu || 1).zloto * nagrodaFali(fala) - 1) * (share ? share(1000) / 1000 : 1)));
    if (lup && (zPanelu || zdobycz.length)) this.lupZPanelu(s.x, s.y, zdobycz);
    this.enemies = this.enemies.filter((e) => e !== s);
    // Atlas, etap 3a: z dala od zabudowy łowisko płaci więcej (EXP i trochę złota).
    const expBaza = expZaWrogaWLochu(ustawione?.exp ?? s.kind.exp, s.poziomLochu);
    if(wynik) session.exp+=wynik.suma;
    else {
      const pool=(s.udzial ? expCzlonka(s.udzial, expBaza) : Math.round(expBaza * nagroda))*nagrodaFali(falaDruzyny); // tu fala tylko z potwierdzenia drużyny
      session.exp+=extraExp(share?share(pool):pool,'wrog',s.kindId,s.poziomLochu||1,nagroda,falaDruzyny);
    }
    if (nagroda > 1 && lup) {
      const zloto = Math.round(expBaza * (nagroda - 1) * OBSADA.lowiska.nagroda.zlotaZaExp);
      if (zloto > 0) this.dropPickup(s.x, s.y, false, zloto, { x: s.x, y: s.y - 4 }, 120);
    }
    session.stats.kills[s.kindId] = (session.stats.kills[s.kindId] ?? 0) + 1;
    this.emitHud();
    this.afterDeath(s,wynik?.bonus,lup);
  }

  private afterDeath(s:Enemy,bonus?:number,lup=true) {
    if (this.spotkania?.killed(s)) return;
    if (s.ambient) this.streets.killed(s);
    if (s.lowisko) this.lowiska?.killed(s);
    if (s.scenka) this.scenki?.killed(s);
    { const lg = this.legendy?.zabita(s); if (lg && this.klatwa && (lg === 'licho' ? 'pech' : lg === 'poludnica' ? 'udar' : '') === this.klatwa.typ) this.zdejmijKlatwe(); }
    if (s.okaz && this.tropOkazowy?.zabity(s) && live() && lup) for (let i = 0; i < OKAZ.trofea; i++) { const l = losujLup(s.kindId); if (l) this.lupZPanelu(s.x, s.y, l); }
    if (this.elzet?.zabity(s)) return;
    if (this.prolog?.killed(s)) return;
    if (this.loch?.zabity(s,bonus)) { this.prolog?.dungeonChanged(); return; } // dungeon state is recorded before another interaction
    if (s.folkQuest) this.folkQuestKill(s);
    if (s.temp || s.ambient || s.lowisko || s.scenka) return;
    if (s.missionId) {
      const rm = this.missions.find((r) => r.m.id === s.missionId);
      if (rm && !this.enemies.some((e) => e.missionId === s.missionId)) this.completeStage(rm, tx('Zadanie wykonane! ', 'Task done! '));
    } else {
      // Fixed spots come back after a while.
      const slot=s.getData('worldSlot');
      const home = s.home.clone();
      const kind = s.kindId;
      const respawn = () => {
        if (this.omijajPrzyTworzeniu(home.x, home.y)) this.time.delayedCall(RESPAWN_MS, respawn);
        else {
          const next=this.spawnEnemy(home.x,home.y,undefined,kind);
          next.grupaUliczna=true;
          next.setData('worldSlot',slot);
        }
      };
      this.time.delayedCall(RESPAWN_MS, respawn);
    }
  }

  private spawnGroup(p: Place, count: number, missionId?: string, kind: RodzajWroga = 'glut', spread = 40) {
    for (let i = 0; i < count; i++) {
      // Spread them around the spot on free ground, preferably on a street
      // or path (so they can't end up shut in a courtyard).
      for (let t = 0; t < 120; t++) {
        const a = Math.random() * Math.PI * 2;
        const r = 8 + Math.random() * (spread);
        const x = p.x + Math.cos(a) * r;
        const y = p.y + Math.sin(a) * r;
        if (!this.city.isFree(x, y + FEET.dy, FEET.hw, FEET.hh)) continue;
        // Scripted objectives may be inside the town's arrival area.
        if (missionId ? this.przyNpc(x, y) : this.omijajPrzyTworzeniu(x, y)) continue;
        if (t < 80 && !this.city.roadAt(x, y)) continue;
        const member=this.spawnEnemy(x,y,missionId,kind);
        member.grupaUliczna=true;
        if(!missionId) member.setData('worldSlot',[Math.round(p.x/PX_PER_M),Math.round(p.y/PX_PER_M),i,kind]);
        break;
      }
    }
  }

  /** A dragon of a kind (content/smoki.ts) at (x, y), fighting by SmokAI once the hero comes near. */
  spawnDragon(x: number, y: number, g: GatunekId) {
    const e = this.spawnEnemy(x, y, undefined, 'smok');
    e.gatunek = g;
    return e;
  }

  spawnEnemy(x: number, y: number, missionId?: string, kind: RodzajWroga = 'glut', outdoor = false) {
    const stars = outdoor && session.level.wiek !== 6 && !this.city.loch ? this.city.huntStars(x, y) : 0;
    const strength = huntStrength(stars);
    const s = new Slime(this, x, y, kind, session.level.hpWrogow * strength * (jestBossem(kind) ? zycieBossa(poziomPostaci(session.exp)) : 1)) as Enemy;
    s.huntStars = stars;
    s.power = strength;
    s.missionId = missionId;
    const w = WPLYW_NA_POTWORY[kind]?.[weather.kind];
    if (w?.sila) {
      s.power *= w.sila;
      s.hp = Math.max(1, Math.round(s.hp * w.sila));
    }
    if (kind === 'wodnik') s.brain = (now) => this.wodnikThink(s, now);
    this.enemies.push(s);
    this.noweStwory.add(s);
    return s;
  }

  // ------------------------------------------------------------------ Arena Cechu (asynchronous PvP, test server)

  /** Letters from the Arena waiting in the home chest (loaded at the start). */
  private listyAreny: { dzien: string; walk: number; wygranych: number }[] = [];

  /** My fighter as other players meet it (my ghost): everything a fight needs, the same rules both ways. */
  private mojDuch(): DuchAreny {
    const r = rangedWeapon();
    const skill = r ? (r.rodzaj === 'magia' ? 'magia' : 'luk') : 'miecz';
    return {
      postac: session.look.postac, name: session.name, poziom: poziomPostaci(session.exp), maxHp: PLAYER.maxHp,
      atak: Math.round(meleeDamage() * 10) / 10, trafienie: Math.round(hitChance(skill, false, gearAimBonus()) * 100) / 100,
      pancerz: defense(false), magicznyAtak: r?.rodzaj === 'magia', blok: blockChance(), mocny: Math.round(strongFactor('miecz') * 10) / 10, bron: gear.equip.bron ?? null,
      ...(r ? { strzal: Math.round(shotDamage(r) * 10) / 10 } : {}),
      ...(session.look.wyg ? { wyg: session.look.wyg } : {}),
      plec: (session.look.guard3d ?? session.look.modul?.p) === 'k' ? 'k' : 'm',
      eq: { bron: gear.equip.bron ?? null, dystans: gear.equip.dystans ?? null, helm: gear.equip.helm ?? null, zbroja: gear.equip.zbroja ?? null, buty: gear.equip.buty ?? null },
    };
  }

  /** The Arena's judge (big pitches): explains, then a fight, the ranking or goodbye. */
  private openArena() {
    const T = ARENA_TEKSTY;
    this.dialog({
      title: `⚖ ${T.sedzia}`,
      text: T.powitanie.replace('{wpisowe}', String(ARENA.wpisowe)).replace('{nagroda}', String(ARENA.nagroda)),
      buttons: [`⚔ Walka na Arenie Cechu (${ARENA.wpisowe} 💰)`, '🏆 Ranking Areny', 'Do widzenia'],
      onChoose: (i) => {
        if (i === 0) this.arenaRywal();
        else if (i === 1) this.arenaRanking();
      },
    });
  }

  private arenaRywal() {
    const T = ARENA_TEKSTY;
    const title = `⚖ ${T.sedzia}`;
    if (session.coins < ARENA.wpisowe) return this.dialog({ title, text: T.brakMonet(ARENA.wpisowe, session.coins), buttons: ['OK'], onChoose: () => {} });
    const mine = this.mojDuch();
    api.arenaRywal(session.token, mine).then((res) => {
      if (res.blad === 'godzina') return this.dialog({ title, text: T.limitGodzina(res.za_min ?? 60), buttons: ['OK'], onChoose: () => {} });
      if (res.blad === 'dzien') return this.dialog({ title, text: T.limitDzien, buttons: ['OK'], onChoose: () => {} });
      if (res.blad || !res.bilet) return this.dialog({ title, text: T.blad, buttons: ['OK'], onChoose: () => {} });
      const lvl = res.poziom ?? mine.poziom;
      const G = ARENA.gladiator;
      const rywal: DuchAreny = res.rywal?.snap ?? { name: T.gladiator, poziom: lvl, maxHp: PLAYER.maxHp, atak: G.atak(lvl), trafienie: G.trafienie(lvl), blok: G.blok, mocny: 3, postac: 1 };
      rywal.name = res.rywal?.name ?? rywal.name;
      const kto = res.rywal
        ? `Rywal: duch ${res.rywal.name}, poziom ${res.rywal.poziom}, ${res.rywal.wygrane} ${res.rywal.wygrane === 1 ? 'wygrana' : 'wygranych'} na arenie.`
        : `Dziś nikt na twoim poziomie jeszcze nie walczył – na arenę wychodzi ${T.gladiator} (poziom ${lvl}).`;
      this.dialog({
        title: '⚔ Arena Cechu',
        text: `${kto}\n\nWpisowe ${ARENA.wpisowe} monet, zwycięzca bierze ${ARENA.nagroda}. W walce każdy ma jedno leczenie – mikstury zostają w plecaku.\n\nDziś zostało jeszcze ${res.zostalo_dzis ?? 0} walk (w tej godzinie ${res.zostalo_godz ?? 0}).`,
        buttons: [`⚔ Walcz (${ARENA.wpisowe} 💰)`, 'Nie teraz'],
        onChoose: (i) => {
          if (i !== 0) return;
          if (session.coins < ARENA.wpisowe) return this.dialog({ title, text: T.brakMonet(ARENA.wpisowe, session.coins), buttons: ['OK'], onChoose: () => {} });
          spend(ARENA.wpisowe);
          this.save();
          this.startArena(res.bilet!, rywal, !res.rywal, lvl);
        },
      });
    }).catch(() => this.dialog({ title, text: T.blad, buttons: ['OK'], onChoose: () => {} }));
  }

  /** Off to the Arena Cechu (its own scene); the map waits paused and hidden under it. */
  private startArena(bilet: string, rywal: DuchAreny, gladiator: boolean, poziom: number) {
    this.player.move(0, 0, this.time.now);
    resetTouch();
    resetKeys();
    const zoom = this.cameras.main.zoomX;
    this.scene.pause();
    this.scene.setVisible(false);
    const dane: ArenaDane = {
      rywal, gladiator, poziom, zoom,
      hero: { postac: session.look.postac, name: session.name },
      ...(() => { const m = this.kurierMiejsce(); return { kraj: m.k, miasto: m.c }; })(),
      cwiczenie: (skill, pkt) => this.practiced(skill, pkt),
      toast: (t, ms) => this.toast(t, ms),
      koniec: (wygrana) => this.arenaKoniec(bilet, wygrana, rywal.name),
    };
    this.scene.launch('arena', dane);
  }

  private arenaKoniec(bilet: string, wygrana: boolean, rywal: string) {
    this.scene.stop('arena');
    this.scene.setVisible(true);
    this.scene.resume();
    resetTouch();
    resetKeys();
    if (wygrana) {
      earn(ARENA.nagroda);
      session.stats.arena = (session.stats.arena ?? 0) + 1;
    } else session.stats.arenaPrzegrane = (session.stats.arenaPrzegrane ?? 0) + 1;
    this.emitHud();
    this.save();
    const T = ARENA_TEKSTY;
    const pokaz = (delta: number | null, punkty?: number) => this.dialog({
      title: wygrana ? '🏆 Arena Cechu' : '⚔ Arena Cechu',
      text: `${wygrana ? T.wygrana(ARENA.nagroda, delta ?? 0) : T.przegrana(delta ?? 0)}${punkty !== undefined ? `\n\nTwoje punkty: ${punkty}.` : ''}\n\nRywal: ${rywal}. Wygranych na arenie: ${session.stats.arena ?? 0}.`,
      buttons: ['OK'],
      onChoose: () => {},
    });
    api.arenaWynik(session.token, bilet, wygrana)
      .then((r) => pokaz(r.delta ?? null, r.punkty))
      .catch(() => pokaz(null));
  }

  private arenaRanking() {
    const title = '🏆 Ranking Areny Cechu';
    api.arenaRanking(session.token).then((r) => {
      const top = r.top.map((q, i) => `${i + 1}. ${q.name} (poz. ${q.poziom}) – ${q.punkty} pkt, ${q.wygrane} wygr.`).join('\n') || 'Na razie nikt nie walczył.';
      const ja = r.ja ? `\n\nTy: ${r.ja.miejsce}. miejsce, ${r.ja.punkty} pkt, ${r.ja.wygrane} wygranych, ${r.ja.przegrane} przegranych, twój duch obronił się ${r.ja.obrony} razy.` : '\n\nStocz pierwszą walkę, żeby trafić do rankingu.';
      this.dialog({ title, text: top + ja, buttons: ['OK'], onChoose: () => {} });
    }).catch(() => this.dialog({ title, text: ARENA_TEKSTY.blad, buttons: ['OK'], onChoose: () => {} }));
  }

  /** Opens the oldest letter: the ghost's fights of that day, 10 gold per win (once – the server keeps track). */
  private otworzListAreny() {
    const l = this.listyAreny.shift();
    if (!l) return;
    const zloto = l.wygranych * ARENA.zaObrone;
    this.dialog({
      title: '📜 List z Areny Cechu',
      text: ARENA_TEKSTY.list(l.dzien, l.walk, l.wygranych, zloto),
      buttons: [zloto ? '✉ Otwórz kopertę' : 'Odłóż list'],
      onChoose: () => {
        api.arenaOdbierz(session.token, l.dzien).then((g) => {
          if (g > 0) {
            earn(g);
            this.emitHud();
            this.save();
            this.toast(`💰 +${g} złota z Areny Cechu`, 2500);
          }
          if (this.listyAreny.length) this.otworzListAreny();
        }).catch(() => this.listyAreny.unshift(l));
      },
    });
  }

  /**
   * What a beaten enemy leaves: a coin or (sometimes) a heart. Dryads leave no
   * gold, only hearts and fruit; skeletons no hearts but 2–3 coins.
   */
  /** Loot rolled from the admin panel's table (each row on its own): gold and goods fall on the ground, the rest goes to the bag. */
  private lupZPanelu(x: number, y: number, lup: { co: string; ile: number }[]) {
    const notki: string[] = [];
    const od = { x, y: y - 4 };
    // Everything pops out of the body one after another (owner, 22 Nov 2026: „animacja wyskakiwania po uderzeniu”).
    let kolej = 0;
    const opozn = () => 90 + (kolej++) * 70;
    const obok = () => miejsceObok(x, y, (px, py) => this.freeFeet(px, py));
    for (const { co, ile } of lup) {
      if (co === 'zloto') {
        for (const k of podzielZloto(luckyCoins(ile))) {
          const at = obok();
          this.dropPickup(at.x, at.y, false, k, od, opozn());
        }
      } else if (co === 'diament' || co === 'mikstura' || co === 'serce') {
        // Hearts are gone from loot (owner, 29 Nov 2026): an old admin row 'serce' drops a healing potion instead.
        const rzecz = co === 'diament' ? 'diament' : 'mikstura';
        for (let i = 0; i < Math.min(ile, 5); i++) { const at = obok(); this.upuscRzecz(at.x, at.y, rzecz, od, opozn()); }
      } else if (co in OWOCE) {
        // „Bez pająków”: nić i jedwab z pająków wypadają jako włóczka i motek (ustawieniaGracza.ts).
        const f = (bezPajakow() ? ({ nic_pajecza: 'wloczka', jedwab_tkaczki: 'motek' } as Record<string, Owoc>)[co] ?? co : co) as Owoc;
        for (let i = 0; i < ile; i++) {
          if (i < 8) { const at = obok(); this.dropFruit(at.x, at.y, f, od, opozn()); }
          else addFruit(f);
        }
      } else if (co in AMUNICJA) {
        addAmmo(co as Amunicja, ile);
        notki.push(`${AMUNICJA[co as Amunicja].ikona} +${ile}`);
      } else {
        const it = PRZEDMIOTY.find((p) => p.id === co);
        if (!it) continue;
        // Gear lies on the ground in its rarity's glow until the hero walks over it (it used to jump into the bag).
        for (let i = 0; i < Math.min(ile, 4); i++) { const at = obok(); this.upuscPrzedmiot(at.x, at.y, co, od, opozn()); }
      }
    }
    if (notki.length) this.toast(`Łup: ${notki.join(', ')}`, 2800);
    this.gearChanged();
  }

  private dropLoot(x: number, y: number, kind: RodzajWroga = 'glut') {
    if (kind === 'herszt' || kind === 'wielki_herszt' || kind === 'koziol' || kind === 'upior') return this.dropBossLoot(x, y);
    if (kind === 'driada') {
      if (Math.random() < MIKSTURA_Z_POTWORA * 2) this.upuscRzecz(x, y, 'mikstura');
      else this.dropFruit(x, y + 6, Math.random() < 0.5 ? 'jablko' : 'sliwka');
      return;
    }
    if (kind === 'szkielet') {
      const n = 2 + Math.floor(Math.random() * 2);
      for (let i = 0; i < n; i++) this.dropPickup(x + (i - (n - 1) / 2) * 6, y + (i % 2) * 3, false);
      return;
    }
    // A healing potion instead of the old heart (owner, 29 Nov 2026), rarer: it is worth ~200 gold and stacks to 99.
    if (Math.random() < MIKSTURA_Z_POTWORA) this.upuscRzecz(x + 5, y, 'mikstura');
    this.dropPickup(x, y, false);
  }

  /** Merchant stalls by the roundabout: where each stands and whose shop it opens (a swing on any of them). */
  private stalls: { x: number; y: number; p: CityPlace }[] = [];

  /**
   * The travelling merchant (09 look, owner 7 Oct 2026: „zamień stragan bez ikonki na losowy”): instead of the cart sign
   * 1–5 market stalls in one loose group by the place's door, each in its own colours (targ09 `straganObraz`), fixed by
   * the place id; every one of them opens the same shop. The trade point keeps its golden glow on the middle stall.
   */
  private merchantStalls(p: CityPlace) {
    // Free spots can be judged only once the tiles there are in (unloaded ground counts as blocked): wait for them.
    const d = p.door;
    if (!this.city.ready({ x0: d.x - 60, y0: d.y - 60, x1: d.x + 60, y1: d.y + 60 })) {
      this.time.delayedCall(2000, () => this.merchantStalls(p));
      return;
    }
    let h = 2166136261;
    for (let i = 0; i < p.id.length; i++) h = Math.imul(h ^ p.id.charCodeAt(i), 16777619);
    const los = () => { h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909); return ((h >>> 0) % 10000) / 10000; };
    const ile = 1 + Math.floor(los() * 5);
    const miejsca = [[0, 0], [-17, 3], [17, 3], [-9, -13], [9, -13], [0, 16], [-26, -9], [26, -9]];
    const at = this.signSpot(p);
    let postawione = 0;
    for (const [dx, dy] of miejsca) {
      if (postawione >= ile) break;
      const x = at.x + dx + Math.round((los() - 0.5) * 4), y = at.y + dy + Math.round((los() - 0.5) * 3);
      if (this.city.isBlocked(x - 7, y) || this.city.isBlocked(x + 7, y) || this.city.isBlocked(x, y - 10)) continue;
      const seed = Math.floor(los() * 1e6);
      const key = this.teksturaStraganu(seed);
      // Generator px: 2 per map px; the table's foot (17, 29) on the spot.
      const img = this.add.image(x, y, key).setOrigin(17 / 34, 29 / 32).setScale(0.5).setDepth(y).setFlipX(los() < 0.5);
      this.farObjects.dodaj([img]);
      if (postawione === 0) this.farObjects.dodaj([this.signGlow(img)]);
      this.stalls.push({ x, y: y - 5, p });
      postawione++;
    }
    if (!postawione) {
      const img = this.add.image(at.x, at.y, TEX.cart).setDepth(900_000);
      this.farObjects.dodaj([img, this.signGlow(img)]);
    }
  }

  /** One of the 40 stall looks (awning colours and goods from the seed), made once. */
  private teksturaStraganu(seed: number) {
    const key = `stragan-${seed % 40}`;
    if (!this.textures.exists(key)) {
      const { o } = straganObraz((seed % 40) * 37 + 11);
      const t = this.textures.createCanvas(key, o.w, o.h)!;
      t.getContext().putImageData(new ImageData(new Uint8ClampedArray(o.px.buffer as ArrayBuffer, o.px.byteOffset, o.px.byteLength).slice(), o.w, o.h), 0, 0);
      t.refresh();
      t.setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
    return key;
  }

  /** In the walkable hall of a pinball station (the street map waits, hidden). */
  private wHali = false;

  /** A cannon opens its destination list; a pinball hatch leads down into its hall first. */
  private otworzStacje(s: StacjaArtylerii) {
    if (this.artillery?.metro) this.zejdzDoHali(s);
    else this.artillery?.open(s);
  }

  /**
   * Down the hatch into the Kulociąg hall (owner, 2 Nov 2026: a normal descent – walk, talk to the newsboy, trade
   * at the stall, buy the ticket at a launcher). The street scene keeps running underneath but does nothing
   * (update returns), so the dialogs/shop/newspaper it opens work as usual and a reload starts by the hatch.
   */
  private zejdzDoHali(s: StacjaArtylerii) {
    const art = this.artillery;
    if (!art || this.wHali || this.inCombat() || this.travelling || this.player.isDead) return;
    this.player.move(0, 0, this.time.now);
    this.player.vel.set(0, 0);
    resetTouch();
    resetKeys();
    let h = 2166136261;
    for (let i = 0; i < s.id.length; i++) h = Math.imul(h ^ s.id.charCodeAt(i), 16777619);
    const gazeciarz = {
      id: `hala:${s.id}:gazeta`, role: 'gazeciarz', x: this.player.x, y: this.player.y,
      name: tr(GAZETA_HALI.imiona[(h >>> 0) % GAZETA_HALI.imiona.length]), tex: GAZETA_HALI.wyglad,
    } as unknown as Folk;
    const stragan: CityPlace = { kind: 'merchant', name: tx('Kulociąg', 'Ballway'), id: `wlaz:${s.id}`, building: null, door: { x: this.player.x, y: this.player.y } };
    this.wHali = true;
    this.scene.setVisible(false);
    const dane: HalaDane = {
      nazwa: s.name,
      kraj: art.krajNaStacji(s),
      seed: h >>> 0,
      hero: { postac: session.look.postac, name: session.name, look: session.look },
      stoi: () => this.scene.isPaused() || this.travelling || !!document.querySelector('#artillery-panel, #gazeta, #shop, #prompt, #chest') || isCharacterOpen(),
      gazeciarz: () => this.newsboy(gazeciarz),
      straganiarz: () => this.openShop(stragan, 1),
      bilet: (tor) => art.open(s, { tor, przed: () => this.wyjdzZHali(false) }),
      wyjdz: () => this.wyjdzZHali(true),
    };
    this.scene.launch('hala', dane);
    this.scene.bringToTop('ui');
    this.toast(tx(`Kulociąg Parowy – ${s.name}. Bilet kupisz przy wyrzutni.`, `Steam Ballway – ${s.name}. Buy a ticket at a launcher.`), 4500);
  }

  /** Back on the street by the hatch (up the stairs), or – after buying a ticket – straight into the ride. */
  private wyjdzZHali(naUlice: boolean) {
    if (!this.wHali) return;
    this.scene.stop('hala');
    this.wHali = false;
    this.scene.setVisible(true);
    resetTouch();
    resetKeys();
    if (naUlice) this.toast(tx('Wychodzisz z włazu na ulicę.', 'You climb out of the hatch.'), 2500);
  }

  /** The stall under a swing / click / next to the hero, if any. */
  private stallAt(x: number, y: number, r: number) {
    let best: CityPlace | null = null, d = r;
    for (const st of this.stalls) { const e = Math.hypot(st.x - x, st.y - y); if (e < d) { d = e; best = st.p; } }
    return best;
  }

  /**
   * The glow by a sign with no lamp of its own (wall signs, market stalls, the port's board). The lamp's light cone
   * (SNOP_SZYLDU) belongs only to signs on posts: under these it shone out of nothing – „dziwny trójkąt” (owner,
   * 13 Oct 2026). Until the artist draws their own lights (order 37-P001) they keep the soft halo from production.
   */
  private signGlow(sign: Phaser.GameObjects.Image) {
    const glow = this.oldSignGlow(sign);
    glow.setData('bezLampy', true);
    return glow;
  }

  /** The old soft golden glow behind a sign (production until the artist's sign light, owner 12 Oct 2026). */
  private oldSignGlow(sign: Phaser.GameObjects.Image) {
    const P = POSWIATA_SZYLDU;
    const key = 'sign-glow';
    if (!this.textures.exists(key)) {
      const n = 64;
      const tex = this.textures.createCanvas(key, n, n)!;
      const ctx = tex.getContext();
      const [r, g, b] = P.kolor;
      const grd = ctx.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
      grd.addColorStop(0, `rgba(${r},${g},${b},1)`);
      grd.addColorStop(0.5, `rgba(${r},${g},${b},0.7)`);
      grd.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, n, n);
      tex.refresh();
      tex.setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
    const glow = this.add.image(sign.x, sign.y, key).setBlendMode(Phaser.BlendModes.ADD).setDepth(sign.depth - 1);
    glow.setDisplaySize(P.promien * 2.2, P.promien * 1.7).setAlpha(P.mocno);
    glow.setData('faza', Math.random() * 10_000);
    this.signGlows.add(glow);
    return glow;
  }

  /**
   * A soft cone of warm light from a lamp at (x, top) down to the ground at `ground`, ending in a pool (ADD).
   * Its alpha (day/night, the odd flicker) is set every frame for the ones on screen (cullFar / updatePosts).
   */
  private snop(x: number, top: number, ground: number, depth: number) {
    const S = SNOP_SZYLDU;
    const key = 'snop-swiatla';
    if (!this.textures.exists(key)) {
      const w = 48, h = 64;
      const tex = this.textures.createCanvas(key, w, h)!;
      const ctx = tex.getContext();
      const img = ctx.createImageData(w, h);
      const [r, g, b] = S.kolor;
      const pool = 0.82; // where the cone meets the ground (share of the height)
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const v = y / h, cx = Math.abs(x + 0.5 - w / 2);
        // The cone: narrow at the lamp, wide on the ground, soft edges, brighter near the lamp and on the ground.
        const half = 2 + (w / 2 - 6) * Math.min(1, v / pool);
        const edge = Math.max(0, 1 - cx / half);
        let a = Math.pow(edge, 1.6) * (0.55 + 0.25 * (1 - v)) * (v > pool ? Math.max(0, 1 - (v - pool) / (1 - pool)) : 1);
        // The pool of light on the ground: a flat ellipse.
        const ex = cx / (w / 2 - 2), ey = (v - pool) / 0.16;
        const e = 1 - (ex * ex + ey * ey);
        if (e > 0) a = Math.max(a, 0.75 * Math.pow(e, 1.3));
        const i = (y * w + x) * 4;
        img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = Math.round(255 * Math.min(1, a));
      }
      ctx.putImageData(img, 0, 0);
      tex.refresh();
      tex.setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
    let glow: Phaser.GameObjects.Image;
    if (this.textures.exists('snop-szyldu')) {
      // The artist's cone (36-G002): the lamp at its top anchor, the pool's middle on the ground.
      const F = S.plik;
      const size = (Math.max(8, ground - top) * F.rozmiar) / (F.ziemiaY - F.lampaY);
      glow = this.add.image(x, top, 'snop-szyldu').setOrigin(0.5, F.lampaY / F.rozmiar).setBlendMode(Phaser.BlendModes.ADD).setDepth(depth);
      glow.setDisplaySize(size, size);
    } else {
      const length = Math.max(8, ground - top) / 0.82;
      glow = this.add.image(x, top, key).setOrigin(0.5, 0).setBlendMode(Phaser.BlendModes.ADD).setDepth(depth);
      glow.setDisplaySize(S.szer, length);
    }
    glow.setAlpha(S.dzien);
    const [lo, hi] = S.mrugCoMs;
    const [dlo, dhi] = S.dzienRytm.coMs;
    glow.setData('faza', Math.random() * 100_000).setData('okres', lo + Math.random() * (hi - lo)).setData('dzien', dlo + Math.random() * (dhi - dlo));
    return glow;
  }

  /**
   * 1, or – for a short while every few seconds (each lamp its own rhythm) – a stutter of a short circuit /
   * an overloaded line: off and on a few times, now and then dimmed.
   */
  private flicker(now: number, o: Phaser.GameObjects.Image) {
    const okres = o.getData('okres') as number, t = (now + (o.getData('faza') as number)) % okres;
    if (t > SNOP_SZYLDU.mrugMs) return 1;
    const krok = Math.floor(t / 55), seed = Math.floor((now + (o.getData('faza') as number)) / okres);
    const h = Math.sin(krok * 12.9898 + seed * 78.233) * 43758.5453;
    const x = h - Math.floor(h);
    return x < 0.45 ? 0.08 : x < 0.65 ? 0.45 : 1;
  }

  /**
   * How bright a sign's light is now (ADD alpha). Night: the accepted look with the odd short-circuit stutter.
   * Day (36-G002): every 2–3 s a double blink – flash, dim, flash – then the quiet base, each place its own rhythm.
   */
  private lightAlpha(now: number, o: Phaser.GameObjects.Image) {
    const S = SNOP_SZYLDU;
    if (this.postsNight) return MNIEJ_RUCHU ? S.noc : S.noc * this.flicker(now, o);
    const D = S.dzienRytm;
    if (MNIEJ_RUCHU) return D.baza;
    const t = (now + (o.getData('faza') as number)) % (o.getData('dzien') as number);
    return t < D.blyskMs ? D.blysk : t < D.blyskMs + D.przygasMs ? D.przygas : t < 2 * D.blyskMs + D.przygasMs ? D.blysk : D.baza;
  }

  /**
   * G14 (overhaul 09): a cast-iron post right by the door (on the ground in front of the wall, the board never over the door)
   * with the board of its kind of place, two kinds by the place's id: the board under a crossbar, or on chains from an arm
   * that points away from the door and sways a little. The lamp on top is lit at night (`updatePosts`). Null = old wall sign.
   */
  private signPost(p: CityPlace): Phaser.GameObjects.Image[] | null {
    const S = SLUPY_SZYLDOW;
    const t = S.tablice[p.kind] ?? (p.kind === 'maker' || p.kind === 'workshop' ? 'sklep' : undefined);
    if (!WYGLAD_09 || !t || !this.textures.exists(`tablica-${t}`) || !this.textures.exists('szyld-slup-ramie')) return null;
    const previewShop = rysowanaMakieta && (p.kind === 'shop' || p.kind === 'gear');
    // Place the demonstration board by the façade, left of the crown in this actual map scene.
    const at = rysowanaMakieta && p.id === 'makieta-sklep'
      ? { x: p.door.x - 35, y: p.door.y - 8 } : this.postSpot(p);
    if (!at) return null;
    if (previewShop) {
      at.x = snapMakieta(at.x);
      at.y = snapMakieta(at.y);
    }
    let h = 0;
    for (let i = 0; i < p.id.length; i++) h = (h * 31 + p.id.charCodeAt(i)) | 0;
    const arm = !miejsceNauki(p) && (h & 1) === 1;
    // Frames are in picture px (2 per map px): the post's foot is row 38, its axis column 5.5 (board post) / 6 (arm post).
    const K = MAKIETA_TEXEL * (miejsceNauki(p) ? 1.25 : 1) * (previewShop ? 1 : .9);
    const flip = arm && at.x < p.door.x; // the arm points away from the door
    const badge = previewShop ? undefined : serviceBadge(p);
    const shop = !previewShop && p.kind === 'shop';
    const large = shop && badge !== 'purse';
    const postKey = shop ? shopBracket(this,arm,large) : arm ? 'szyld-slup-ramie' : 'szyld-slup-tablica';
    const post = this.add.image(at.x, at.y, postKey, 0)
      .setOrigin(arm ? (flip ? 22 / 28 : 6 / 28) : 5.5 / 12, 39 / 40).setScale(K).setFlipX(flip).setDepth(at.y);
    const top = at.y - 39 * K;
    const bx = arm ? at.x + (flip ? -1 : 1) * 12 * K : at.x;
    // The shop's board has the artist's three swing frames (36-G002); the others swing by code (updatePosts).
    const B = SNOP_SZYLDU.bujanie;
    const previewKey = 'makieta-szyld-sklepu';
    if (previewShop && !this.textures.exists(previewKey)) {
      this.textures.addCanvas(previewKey, szyldSklepuMakiety())?.setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
    const frames = !previewShop && SNOP && t === 'sklep' && this.textures.exists('tablica-sklep-bujanie');
    const by = top + (arm ? 18 : 13) * K;
    const source = frames ? 'tablica-sklep-bujanie' : previewShop ? previewKey : `tablica-${t}`;
    const key = badge ? enamelBoard(this, badge, frames, source) : source;
    const board = this.add.image(bx, by, key, frames ? 1 : badge ? 0 : undefined)
      .setOrigin(.5, badge || frames ? B.zaczepY / 32 : 0).setScale(K).setDepth(at.y + .5);
    this.placeSigns.set(`place:${p.id}`, { place:p, board, foot:post });
    board.texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
    post.texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
    // A small shadow at the foot, to the bottom right.
    if (!this.textures.exists('cien-slupa')) {
      const c = this.textures.createCanvas('cien-slupa', 10, 5)!;
      const g = c.getContext();
      g.fillStyle = 'rgba(20,16,24,0.35)';
      g.beginPath();
      g.ellipse(5, 2.5, 5, 2.5, 0, 0, Math.PI * 2);
      g.fill();
      c.refresh();
    }
    const shadow = this.add.image(at.x + 2, at.y - 0.5, 'cien-slupa').setScale(.9).setDepth(at.y - 1);

    const lampX = at.x + (arm ? (flip ? -0.5 : 0.5) : 0) * K, lampY = top + 5 * K;
    const lamp = this.add.image(lampX, lampY, 'sign-glow-lamp').setBlendMode(Phaser.BlendModes.ADD).setDepth(at.y + 1).setVisible(false);
    // The light: a cone from the lamp down to the pavement (SNOP_SZYLDU), day and night, with the odd flicker.
    this.lampGlowTexture();
    const pool = SNOP
      ? this.snop(lampX, lampY, at.y + 3, at.y + 0.7).setVisible(false) // over the board: the lamp lights it
      : this.add.image(at.x, at.y + 1, 'sign-glow-lamp').setBlendMode(Phaser.BlendModes.ADD).setDepth(at.y - 2).setVisible(false)
        .setDisplaySize(S.lampa.promien * 3.4, S.lampa.promien * 1.4).setAlpha(S.lampa.plama);
    lamp.setDisplaySize(S.lampa.promien * 2, S.lampa.promien * 2).setAlpha(S.lampa.mocno);
    // Align the existing glow with the taller lantern without moving its foot or adding a light.
    if (large) lamp.setOrigin(.5,.5 + (arm ? 14 : 19)*K/lamp.displayHeight);
    if (miejsceNauki(p)) {
      post.setDepth(900000);
      board.setDepth(900001).setScale(K*1.16);
      lamp.setDepth(900002);
    }
    const q = { place:p, post, board, shadow, arm, frames, scale: board.scale, lamp, pool,
      phase: (h >>> 3) % 6283, quarter:-1, boardY:by-at.y, lampY:lampY-at.y, poolY:pool.y-at.y };
    this.posts.push(q);
    this.postyWgSlupa.set(post, q);
    // The lamp and its cone leave the display list with the post (their visibility stays updatePosts' business).
    this.farObjects.dodaj([lamp, pool], true);
    return [post, board, shadow]; // the lamp and its pool are shown by updatePosts (night, post on screen)
  }

  private zabytki!: Zabytki;
  private posts: {
    place: CityPlace; post: Phaser.GameObjects.Image; board: Phaser.GameObjects.Image; shadow: Phaser.GameObjects.Image;
    lamp: Phaser.GameObjects.Image; pool: Phaser.GameObjects.Image; arm: boolean; frames: boolean; scale: number;
    phase: number; quarter: number; boardY: number; lampY: number; poolY: number;
  }[] = [];
  /** Sign posts near the screen (bug report 80 follow-up: updatePosts walked all ~1200 of the map every frame). */
  private postyNaEkranie = new Set<GameScene['posts'][number]>();
  private postyWgSlupa = new Map<Phaser.GameObjects.GameObject, GameScene['posts'][number]>();
  private postZmiana(o: Phaser.GameObjects.GameObject, on: boolean) {
    const q = this.postyWgSlupa.get(o);
    if (!q) return;
    if (on) this.postyNaEkranie.add(q);
    else {
      this.postyNaEkranie.delete(q);
      if (q.lamp.visible) q.lamp.setVisible(false);
      if (q.pool.visible) q.pool.setVisible(false);
    }
  }
  private postsNight: boolean | null = null;
  private postsNightAt = 0;

  private lampGlowTexture() {
    if (this.textures.exists('sign-glow-lamp')) return;
    const n = 32;
    const tex = this.textures.createCanvas('sign-glow-lamp', n, n)!;
    const ctx = tex.getContext();
    const grd = ctx.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    grd.addColorStop(0, 'rgba(255,214,130,1)');
    grd.addColorStop(0.45, 'rgba(255,190,90,0.55)');
    grd.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, n, n);
    tex.refresh();
    tex.setFilter(Phaser.Textures.FilterMode.LINEAR);
  }

  /** Night lamps on the sign posts (checked every 2 s) and the boards on arms swaying, only for those on screen. */
  private updatePosts(now: number) {
    if (now - this.postsNightAt > 2000 || this.postsNight === null) {
      this.postsNightAt = now;
      this.postsNight = this.folk.noc;
    }
    const night = !!this.postsNight;
    // Only the posts near the screen (Odlegle tells which); the far ones had their lamps put out in postZmiana.
    for (const q of this.postyNaEkranie) {
      if (!q.post.active) continue;
      const quarter = this.kameraTerenu?.quarter ?? 0;
      const {post,board} = q;
      if (Number(post.frame.name) !== +night) post.setFrame(+night);
      if (q.quarter !== quarter) {
        q.quarter = quarter;
        const door = obrotOsi(q.place.door.x-post.x,q.place.door.y-post.y,quarter);
        const flip = q.arm && (door.x > 0 || (!door.x && door.y > 0));
        const dx = q.arm ? (flip ? -1 : 1)*post.scaleX : 0;
        post.setFlipX(flip).setOrigin(q.arm ? (flip ? 22 : 6)/28 : 5.5/12,39/40);
        // KameraTerenu rotates images in place and sorts by projected y + depth - y.
        // Rotate offsets about the foot and keep all layers at that foot's sorting depth.
        const attach = (im: Phaser.GameObjects.Image, x: number, y: number, layer: number) => {
          const v = obrotOsi(x,y,-quarter);
          im.setPosition(post.x+v.x,post.y+v.y);
          if (im.depth < 900000) im.setDepth(im.y-y+layer);
        };
        if (q.place.kind === 'shop' && board.texture.has('3')) {
          const side = (quarter & 1) ? 3 : 0;
          board.setData('shopSide',side).setFrame(side + Number(board.frame.name)%3);
        }
        attach(board,12*dx,q.boardY,.5);
        attach(q.lamp,.5*dx,q.lampY,1);
        attach(q.pool,SNOP ? .5*dx : 0,q.poolY,SNOP ? .7 : -2);
        attach(q.shadow,2,-.5,-1);
      }
      const v = obrotOsi(this.player.x-board.x,this.player.y-board.y,quarter);
      // Only the enlarged shop paintings overhang the old hit frame. Fade them over the hero too.
      const overlap = q.place.kind === 'shop' && board.frame.cutWidth > 32
        ? Math.abs(v.x) < board.frame.cutWidth * board.scaleX / 2 + 3 && v.y > -7 && v.y < 17
        : Math.abs(v.x) < board.displayWidth*.38+3 && v.y > -3 && v.y < 17;
      board.setAlpha(overlap ? .28 : 1);
      post.setAlpha(overlap ? .28 : 1);
      if (overlap || board.texture.key === 'makieta-szyld-sklepu') {
        q.pool.setVisible(false);
        q.lamp.setVisible(false);
        continue;
      }
      if (!SNOP) {
        // Production: the old lamp and its pool, at night only.
        if (q.lamp.visible !== night) q.lamp.setVisible(night);
        if (q.pool.visible !== night) q.pool.setVisible(night);
      } else {
        const a = this.lightAlpha(now, q.pool);
        if (!q.pool.visible) q.pool.setVisible(true);
        q.pool.setAlpha(a);
        // The lamp itself: lit at night, and by day it flashes with the blink (the source is seen, not just the pool).
        const lit = night || a > SNOP_SZYLDU.dzienRytm.baza + 0.01;
        if (q.lamp.visible !== lit) q.lamp.setVisible(lit);
        if (lit) q.lamp.setAlpha(night ? SLUPY_SZYLDOW.lampa.mocno * (a / SNOP_SZYLDU.noc) : SLUPY_SZYLDOW.lampa.mocno * a);
        this.swingBoard(q, now);
        continue;
      }
      if (q.arm) this.swingBoard(q, now);
    }
  }

  /**
   * The board swings forward and back on its hooks (36-G002): middle 400 ms → front 220 → middle 400 → back 220,
   * each post its own phase. The shop's board has the artist's frames; the others lean by code (scale + shade).
   */
  private swingBoard(q: GameScene['posts'][number], now: number) {
    const b = q.board;
    const B = SNOP_SZYLDU.bujanie;
    let k = 1;
    if (!MNIEJ_RUCHU) {
      const cykl = B.kroki.reduce((s, [, ms]) => s + ms, 0);
      let t = (now + q.phase * 7) % cykl;
      for (const [f, ms] of B.kroki) {
        if (t < ms) { k = f; break; }
        t -= ms;
      }
    }
    if (b.getData('k') === k) return;
    b.setData('k', k);
    if (q.frames) {
      b.setFrame(k + (b.getData('shopSide') || 0));
      return;
    }
    const w = k === 0 ? B.przod : k === 2 ? B.tyl : { sx: 1, sy: 1, kolor: 0xffffff };
    b.setScale(q.scale * w.sx, q.scale * w.sy).setTint(w.kolor);
  }

  /**
   * Where a sign post stands: on the ground in front of the door's wall, a few metres along it to one side
   * following the nearest road if the place has no building.
   */
  private postSpot(p: CityPlace): { x: number; y: number } | null {
    const r = p.building?.rings[0];
    const d = p.door;
    const street = !r?.length && this.city.kierunekDrogi(d.x,d.y,32);
    let best = Infinity, ux = 1, uy = 0, nx = 0, ny = 1;
    if (r?.length) {
      let area = 0;
      for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length; area += r[i] * r[j + 1] - r[j] * r[i + 1]; }
      const out = area > 0 ? 1 : -1;
      for (let i = 0; i < r.length; i += 2) {
        const j = (i + 2) % r.length;
        const ax = r[i], ay = r[i + 1], dx = r[j] - ax, dy = r[j + 1] - ay;
        const L = Math.hypot(dx, dy) || 1;
        const tt = Math.max(0, Math.min(1, ((d.x - ax) * dx + (d.y - ay) * dy) / (L * L)));
        const dd = Math.hypot(ax + dx * tt - d.x, ay + dy * tt - d.y);
        if (dd < best) [best, ux, uy, nx, ny] = [dd, dx / L, dy / L, (out * dy) / L, (-out * dx) / L];
      }
    } else if (street) {
      ux = street.dx; uy = street.dy; nx = -uy; ny = ux;
    }
    // Reserve room on either side of shared thresholds. Prefer a clear verge to the carriageway.
    const neighbours = this.city.places.filter(o => Math.hypot(o.door.x-d.x,o.door.y-d.y)<40);
    const others = neighbours.flatMap(o => this.placeSigns.get('place:'+o.id)?.foot ?? []);
    const first = (p.id.charCodeAt(p.id.length-1)&1) ? -1 : 1;
    for (const clearance of [16,12]) for (const m of [9,11,7,14,17,20,5]) {
      for (const side of [first,-first]) for (const out of [2,5,-2,9,-6,13]) {
        const x=d.x+ux*side*m+nx*out, y=d.y+uy*side*m+ny*out;
        if (neighbours.some(o => Math.hypot(o.door.x-x,o.door.y-y)<5) ||
            others.some(o => Math.hypot(o.x-x,o.y-y)<clearance)) continue;
        if (!this.city.isFree(x,y,1,1) || this.city.isBlocked(x,y) || this.city.roadAt(x,y)) continue;
        return {x,y};
      }
    }
    return null;
  }

  /** Place signs, their glows and signposts of the whole map (report 56: ~2000 of them were drawn every frame). */
  private farObjects!: Odlegle;
  private signGlows = new Set<Phaser.GameObjects.Image>();

  /** Shows only the far objects near the screen and pulses the visible sign glows. */
  private cullFar(now: number) {
    this.farObjects.update(this.cameras.main.worldView);
    for (const g of this.farObjects.widoczne()) {
      const o = g as Phaser.GameObjects.Image;
      const board = this.stanTablic.get(o);
      if (board && (board.q !== (this.kameraTerenu?.quarter ?? 0) || now >= board.next)) {
        const {x,y} = o;
        const q = this.kameraTerenu?.quarter ?? 0;
        if (board.os === undefined && this.city.ready({x0:x-48,y0:y-48,x1:x+48,y1:y+48})) board.os = osTablicy(this.city,x,y);
        const key = board.note ? TEX.tablicaMiastaKartka : TEX.tablicaMiasta;
        const tex = grafikaTablicy(this,key,board.os ?? 0,q,grunt(this.city,this.mapView,x,y),board.note);
        if (o.texture.key !== tex) o.setTexture(tex);
        board.q = q;
        board.next = now + (board.os === undefined ? 250 : 1500);
      }
      if (this.signGlows.has(o)) {
        if (SNOP && !o.getData('bezLampy')) o.setAlpha(this.lightAlpha(now, o));
        else if (POSWIATA_SZYLDU.pulsMs) o.setAlpha(POSWIATA_SZYLDU.mocno * (0.875 + 0.125 * Math.sin(((now + (o.getData('faza') as number)) / POSWIATA_SZYLDU.pulsMs) * Math.PI)));
      }
    }
  }

  private pociagi?: Pociagi;
  /** Where the last mouse click landed in the world (null for taps and keys). */
  private clickWorld: { x: number; y: number } | null = null;

  /**
   * Overhaul 09: a steam train on the track at railway stations, the horse cart only at bus stations
   * (SPEC_09 point 7). Waits until the tiles around the station are in to tell which it is.
   */
  private stationVehicles(p: CityPlace) {
    const tor = WYGLAD_09 ? torStacji(this.city, p) : null;
    if (tor === undefined) {
      const off = this.city.onTile(() => {
        if (torStacji(this.city, p) === undefined) return;
        off();
        this.stationVehicles(p);
      });
      this.events.once('shutdown', off);
      return;
    }
    if (!tor) return this.placeCarts([p]);
    const at = this.city.freeNear(p.door.x, p.door.y);
    this.coachmanAt(at.x, at.y, false);
    (this.pociagi ??= new Pociagi(this, this.mapView)).postaw(p, tor);
  }

  /** Horse carts at bus stations: a swing/click on one (or standing by it) opens its coachman, like trains. */
  private wozy: { img: Phaser.GameObjects.Image; driver?: Phaser.GameObjects.Sprite; p: CityPlace; zachowanie?: (nr: number) => void }[] = [];

  private cartAt(x: number, y: number, pad = 0): CityPlace | null {
    for (const w of this.wozy) {
      if (!w.img.active) continue;
      const q = this.kameraTerenu?.quarter ?? 0;
      if (w.driver?.active) {
        const d = obrotOsi(x-w.driver.x,y-w.driver.y,q);
        if (Math.abs(d.x)<=5+pad && Math.abs(d.y+5)<=7+pad) return w.p;
      }
      const i = w.img;
      if (i===w.driver || !i.visible) continue;
      const d = obrotOsi(x-i.x,y-i.y,q);
      if (Math.abs(d.x)>i.displayWidth/2+pad || Math.abs(d.y)>i.displayHeight+pad) continue;
      const px=Math.floor(d.x/i.scaleX+i.displayOriginX), py=Math.floor(d.y/i.scaleY+i.displayOriginY);
      const r=Math.ceil(pad/i.scaleX);
      const mask = i.getData('maskaWozu') as Uint8ClampedArray | undefined;
      if (!mask) continue;
      for (let b=Math.max(0,py-r);b<=Math.min(i.height-1,py+r);b++)
        for (let a=Math.max(0,px-r);a<=Math.min(i.width-1,px+r);a++)
          if (mask[(b*i.width+a)*4+3]) return w.p;
    }
    return null;
  }

  private coachmanAt(x: number, y: number, working: boolean) {
    if (!hdOn || !this.city.isFree(x, y, 3, 3)) return;
    const key = ensureHd(this, `hd-${STALE_HD.woznica.id}`);
    if (!this.textures.exists(key)) return;
    const driver = fitHd(this.add.sprite(x, y, key, 'down-0')).setDepth(y);
    if (!working) return driver;
    // A short walk between the horse and the load, in front of the cart.
    const direction = [-1, 1].find(dir => [4, 8, 12, 16].every(dx => {
      const px = x + dx * dir;
      const road = this.city.roadAt(px, y);
      return this.city.isFree(px, y, 3, 3) && (!road || road.kind === 'service' || road.kind === 'path');
    }));
    if (!direction) return driver;
    this.tweens.add({
      targets: driver, x: x + direction * 16, duration: 1500, yoyo: true,
      delay: 500 + Math.abs(Math.round(x * 53 + y * 17)) % 2300, hold: 1900, repeat: -1, repeatDelay: 2200,
      onUpdate: (_tween, _target, _key, current, previous) => walkHd(driver, current - previous, 0),
      onYoyo: () => walkHd(driver, 0, 0),
      onRepeat: () => walkHd(driver, 0, 0),
    });
    return driver;
  }

  /**
   * Horse carts drawn by code (owner 6 Dec 2026: „koń ma się obracać, wóz ciągnięty jak połączony dyszlem”):
   * one chibi model (src/chibi/rysownik.ts `zaprzeg`) – a wagon whose front axle with the shafts and the horse turns
   * on a pivot by `skret`, so the horse stands straight or at an angle to the wagon. The team lies along the nearest
   * road/platform at the station (content/swiat.ts WOZY), checked against buildings and car roads.
   */
  private placeCarts(stations: CityPlace[]) {
    const W = WOZY;
    const hashS = (t: string) => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
    const pr = pracowniaChibi(this.textures);
    stations.forEach((p) => {
      const h = hashS(p.id);
      // No old pixel cart as a stand-in any more (owner, 7 Dec 2026: „konie wciąż chujowe”) – it stayed for good
      // wherever the team found no room. A second, looser search first; still nothing = only the coachman.
      const plan = this.planZaprzegu(p, h) ?? this.planZaprzegu(p, h, true);
      const at = plan?.woznica ?? this.city.freeNear(p.door.x,p.door.y);
      const driver = this.coachmanAt(at.x,at.y,false)?.setData('chibiStopy',true);
      // Woźnica działa także przed pierwszą klatką lub gdy plac jest zbyt ciasny.
      const stanowisko = driver ? {img:driver,driver,p} : undefined;
      if (stanowisko) this.wozy.push(stanowisko);
      if (!plan) return;
      // Zarezerwuj obrys przed asynchronicznym rysowaniem innych stanowisk.
      if (!postoje.has(this.wozy)) postoje.set(this.wozy,[]);
      postoje.get(this.wozy)!.push([...plan.obrys,at]);
      const o = { stwor: 'zaprzeg', skret: plan.skret, ladunek: W.ladunki[h % W.ladunki.length], masc: W.masci[(h >>> 4) % W.masci.length] };
      const H = W.wysokoscModelu;
      // Its own front and hind leg for lifting/stamping (fixed per cart).
      const przednia = (h >>> 6) % 2, tylna = 2 + ((h >>> 7) % 2);
      type Poza = Record<string, number>;
      const zPoza = (pz: Poza) => Object.assign({}, o, pz);
      let img: Phaser.GameObjects.Image | undefined;
      let cien: Phaser.GameObjects.Graphics;
      let k = plan.k, seria = 0;
      const u = H/40;
      const widok = () => (plan.k-(this.kameraTerenu?.quarter ?? 0)*CHIBI.katy/4+CHIBI.katy)%CHIBI.katy;
      const odcinek = (yaw:number) => ({kon:naZiemi(0,11,yaw,u,plan.skret),woz:naZiemi(0,-12,yaw,u)});
      let os=odcinek(k*2*Math.PI/CHIBI.katy);
      const pokaz = (pz: Poza) => {
        const kl = pr.ma(zPoza(pz),k,0,H,'Z');
        if (!kl || !img?.active || widok()!==k) return false;
        img.setTexture(kl.klucz).setOrigin(kl.ox/kl.w,kl.oy/kl.h);
        const canvas = img.texture.getSourceImage() as HTMLCanvasElement;
        img.setData('maskaWozu',maskaWozu(canvas));
        const yaw = k*2*Math.PI/CHIBI.katy;
        os=odcinek(yaw);
        cien.clear().setRotation(-(this.kameraTerenu?.quarter ?? 0)*Math.PI/2);
        const slad = (x:number,z:number,r:number,a:number,kon=false) => {
          const t = naZiemi(x,z,yaw,u,kon?plan.skret:0);
          cien.fillStyle(0x21172c,a).fillEllipse(t.x,t.y,2*r*u,2*r*u*WOZ.skrot);
        };
        for (const z of [-17,-12,-7]) slad(0,z,6,.17);
        for (const z of [5,10,15]) slad(0,z,5,.16,true);
        for (const b of [-1,1]) {
          slad(b*WOZ.rozstaw,WOZ.tyl,2,.48);
          slad(b*WOZ.rozstaw,WOZ.przod,1.8,.48,true);
          for (const przod of [true,false]) {
            if (pz.noga===(przod?0:2)+(b>0?1:0) && pz.unies) continue;
            slad(b*2.02,(przod?WOZ.lopatka:WOZ.zad)+b*(przod ? 1.24 : -1.32)+.42,1.62,.49,true);
          }
        }
        return true;
      };
      const ZACHOWANIA: { kroki: [Poza, number][]; para?: boolean }[] = [
        { kroki: [[{ ogon: -1 }, 130], [{ ogon: 0 }, 110], [{ ogon: 1 }, 130], [{ ogon: 0 }, 110], [{ ogon: -1 }, 130], [{ ogon: 0 }, 110]] },
        { kroki: [[{ leb: 0.5 }, 320], [{ leb: 1 }, 2400], [{ leb: 0.5 }, 280]] },
        { kroki: [[{ noga: przednia, unies: 0.5 }, 140], [{ noga: przednia, unies: 1 }, 700], [{ noga: przednia, unies: 0.5 }, 110], [{}, 260], [{ noga: przednia, unies: 0.5 }, 140], [{ noga: przednia, unies: 1 }, 380], [{ noga: przednia, unies: 0.5 }, 110]] },
        { kroki: [[{ noga: tylna, unies: 0.5 }, 220], [{ noga: tylna, unies: 1 }, 2600], [{ noga: tylna, unies: 0.5 }, 220]] },
        { kroki: [[{ leb: -0.35 }, 260], [{ leb: -0.2 }, 140], [{ leb: -0.35 }, 140], [{ leb: -0.1 }, 220]], para: true },
      ];
      // Obrót zmienia klatkę i cień razem. Zlecenia dla konia nigdy nie wyprzedzają
      // nowego kroku gracza. Pozy zamawiamy jedynie dla bieżącego kierunku.
      let obrotTrwa = false;
      const odswiez = () => {
        if (!img?.active) return;
        const nowy = widok();
        if (k!==nowy) {
          if (!pr.klatka(o,nowy,0,26,H,'Z')) { this.time.delayedCall(90,odswiez); return; }
          seria++;
          k=nowy;
          pokaz({});
        }
        obrotTrwa=false;
      };
      const obrot = () => {
        if (obrotTrwa) return;
        obrotTrwa=true;
        this.time.delayedCall(1,odswiez);
      };
      const start = () => {
        const v = this.cameras.main.worldView;
        if (!v.width || Math.abs(v.centerX-plan.x)>v.width/2+260 || Math.abs(v.centerY-plan.y)>v.height/2+260) {
          this.time.delayedCall(800,start);
          return;
        }
        k=widok();
        const kl=pr.klatka(o,k,0,27,H,'Z');
        if (!kl) { this.time.delayedCall(150,start); return; }
        img=this.add.image(plan.x,plan.y,kl.klucz).setScale(.5).setDepth(plan.glebia);
        cien=this.add.graphics({x:plan.x,y:plan.y}).setDepth(plan.y-24);
        pokaz({});
        // Przy mijaniu długiego boku sortuj względem najbliższej części zaprzęgu.
        const glebia = () => {
          if (!img?.active) return;
          if (k!==widok() && this.cameras.main.worldView.contains(plan.x,plan.y)) obrot();
          if (Math.abs(this.player.x-plan.x)>55 || Math.abs(this.player.y-plan.y)>55) return;
          const q=this.kameraTerenu?.quarter ?? 0;
          const p=obrotOsi(this.player.x-plan.x,this.player.y-plan.y,q);
          const {kon,woz}=os;
          const t=Math.abs(kon.x-woz.x)<2 ? .5 : Math.max(0,Math.min(1,(p.x-woz.x)/(kon.x-woz.x)));
          const d = plan.y+woz.y+t*(kon.y-woz.y);
          if (Math.abs(d-img.depth)>.1) img.setDepth(d);
        };
        this.events.on('postupdate',glebia);
        img.once('destroy',()=>{
          this.events.off('postupdate',glebia);
          cien.destroy();
        });
        // Od pierwszej gotowej klatki woźnica jest na koźle. Piksele postaci
        // należą do maski zaprzęgu również po zmianie kąta kamery.
        driver?.destroy();
        const wpis = {img,p,zachowanie:(nr:number)=>zrob(ZACHOWANIA[nr])};
        const i = stanowisko ? this.wozy.indexOf(stanowisko) : -1;
        if (i>=0) this.wozy[i]=wpis;
        else this.wozy.push(wpis);
        this.time.delayedCall(1500+Math.random()*3000,zyj);
      };
      let wTrakcie = 0;
      const zrob = (z: (typeof ZACHOWANIA)[number]) => {
        const nr=++seria;
        const koniec = this.time.now+20_000;
        // Zaczekaj na komplet zamiast odtwarzać pojedyncze, przypadkowe pozy.
        const gotowe = () => {
          if (!img?.active || nr!==seria || k!==widok()) return;
          const brak=z.kroki.map(([pz])=>pr.klatka(zPoza(pz),k,0,2,H,'Z')).some(kl=>!kl);
          if (brak) {
            if (this.time.now<koniec) this.time.delayedCall(180,gotowe);
            else pokaz({});
            return;
          }
          let t=0;
          for (const [pz,ms] of z.kroki) {
            this.time.delayedCall(t,()=>{ if (nr===seria) pokaz(pz); });
            t+=ms;
          }
          if (z.para) this.time.delayedCall(60,()=>{
            if (img?.active && nr===seria && k===widok()) this.paraKonia({...plan,k,glebia:img.depth},-.35);
          });
          wTrakcie=this.time.now+t+W.przerwaMs[0];
          this.time.delayedCall(t,()=>{ if (nr===seria) pokaz({}); });
        };
        gotowe();
        return z.kroki.reduce((s,[,ms])=>s+ms,0);
      };
      const zyj = () => {
        if (!img?.active) return;
        const v = this.cameras.main.worldView;
        if (this.time.now<wTrakcie || !v.contains(plan.x, plan.y)) { this.time.delayedCall(1600, zyj); return; }
        const t = zrob(ZACHOWANIA[Math.floor(Math.random() * ZACHOWANIA.length)]);
        this.time.delayedCall(t + W.przerwaMs[0] + Math.random() * (W.przerwaMs[1] - W.przerwaMs[0]), zyj);
      };
      this.time.delayedCall(1, start);
    });
  }

  /**
   * A snort: two small steam puffs from the nostrils, drifting forward and up. Nostrils = the model's muzzle point
   * (src/chibi/rysownik.ts zaprzeg) turned by skret about the front pivot and projected like the chibi camera.
   */
  private paraKonia(plan: { x: number; y: number; k: number; skret: number; glebia: number }, leb: number) {
    if (!this.textures.exists('para-konia')) {
      const c = document.createElement('canvas');
      c.width = c.height = 12;
      const g = c.getContext('2d')!;
      for (const [r, a] of [[6, 0.25], [4.5, 0.45], [3, 0.7]] as const) { g.fillStyle = `rgba(240,244,250,${a})`; g.beginPath(); g.arc(6, 6, r, 0, Math.PI * 2); g.fill(); }
      this.textures.addCanvas('para-konia', c);
    }
    const u = (WOZY.wysokoscModelu / 20) * 0.5, E = (32 * Math.PI) / 180;
    const yaw = (plan.k * Math.PI * 2) / CHIBI.katy, cy = Math.cos(yaw), sy = Math.sin(yaw);
    const [,ys,z] = pyskKonia(leb);
    const q=this.kameraTerenu?.quarter ?? 0;
    const nos=naZiemi(0,z+1.5,yaw,u,plan.skret);
    const d=obrotOsi(nos.x,nos.y-ys*Math.cos(E)*u,-q);
    const x=plan.x+d.x, y=plan.y+d.y;
    const fx=cy*Math.sin(plan.skret)+sy*Math.cos(plan.skret);
    const fy=(-sy*Math.sin(plan.skret)+cy*Math.cos(plan.skret))*WOZ.skrot;
    for (let n = 0; n < 3; n++) {
      const puf = this.add.image(x, y, 'para-konia').setScale(0.25).setAlpha(0.9).setDepth(plan.glebia + 1);
      const lot=obrotOsi(fx*(6+n*3)+Math.random()*2-1,fy*(6+n*3)-4-n*1.5,-q);
      this.tweens.add({ targets: puf, x:x+lot.x, y:y+lot.y,
        scale: 0.7 + n * 0.15, alpha: 0, delay: n * 90, duration: 900 + n * 150, ease: 'Sine.out', onComplete: () => puf.destroy() });
    }
  }

  /**
   * Where and how a station's team stands: a spot near the door, the team along the nearest road (either way),
   * the horse at one of WOZY.skrety to the wagon; every ground point of wagon and horse must be free and off car roads.
   * Model units → map px: x/z ground offsets × (H/20 px per unit × ½ map px), depth foreshortened by the chibi camera.
   */
  private planZaprzegu(p: CityPlace, h: number, luzno = false) {
    const W = WOZY, u = W.wysokoscModelu / 40;
    const zajete = postoje.get(this.wozy) ?? [];
    const drzwi = this.city.places.filter(q => Math.abs(q.door.x-p.door.x)<225 && Math.abs(q.door.y-p.door.y)<225);
    const wolne = (x: number, y: number, r = 2) => {
      if (!this.city.isFree(x,y,r,r) || this.mapView.korony.blocked(x,y) || this.orchards.blocked(x,y) || this.forest.blocked(x,y)) return false;
      const droga = this.city.roadAt(x,y);
      if (droga && !['service','path','pedestrian','track'].includes(droga.kind)) return false;
      if (drzwi.some(q => Math.abs(q.door.x-x)<10 && Math.abs(q.door.y-y)<8)) return false;
      return !zajete.some(obrys => obrys.some(t => Math.abs(t.x-x)<6 && Math.abs(t.y-y)<6));
    };
    // Pełna permutacja. Skok o 3 w tablicy długości 6 pomijał cztery kąty.
    const katy = new Set<number>();
    for (let i=0;i<W.skrety.length;i++) {
      const a = W.skrety[(h+i)%W.skrety.length]*((h>>>9)%2 ? 1 : -1);
      katy.add(a); katy.add(-a);
    }
    const probki = new Map<number,ReturnType<typeof obrysWozu>>();
    for (let r=luzno?20:30;r<=(luzno?180:90);r+=10) {
      for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,.6],[-1,.6],[1,-.6],[-1,-.6]]) {
        const x=p.door.x+dx*r, y=p.door.y+dy*r;
        if (!wolne(x,y)) continue;
        const kier = this.city.kierunekDrogi(x,y,40*PX_PER_M);
        const yaw = kier ? Math.atan2(kier.dx,kier.dy/WOZ.skrot) : Math.PI/2;
        const krok = 2*Math.PI/CHIBI.katy;
        for (const odch of luzno ? [0,8,-8,16] : [0]) for (const zw of [0,1]) {
          const k = (Math.round(yaw/krok)+odch+(((h>>>3)+1+zw)%2)*CHIBI.katy/2+CHIBI.katy)%CHIBI.katy;
          for (const skret of katy) {
            const key = k*10+skret;
            let pts = probki.get(key);
            if (!pts) { pts = obrysWozu(k*krok,skret,u); probki.set(key,pts); }
            if (!pts.every(q => wolne(x+q.x,y+q.y))) continue;
            for (const bok of [-1,1]) for (const z of [-5,-14,2]) {
              const d = naZiemi(bok*17,z,k*krok,u);
              // Odstęp również przy skrócie perspektywicznym i skręcie do środka.
              const l = Math.hypot(d.x,d.y);
              const vx=d.x*Math.max(1,12/l), vy=d.y*Math.max(1,12/l);
              const woznica = {x:x+vx,y:y+vy};
              if (!wolne(woznica.x,woznica.y,3) || pts.some(t=>Math.hypot(t.x-vx,t.y-vy)<6)) continue;
              if (!this.city.reachesFar(woznica.x,woznica.y,12)) continue;
              return {x,y,k,skret,glebia:y,woznica,obrys:pts.map(t=>({x:x+t.x,y:y+t.y}))};
            }
          }
        }
      }
    }
    return null;
  }

  private weatherFx!: WeatherFx;
  private magicG!: Phaser.GameObjects.Graphics;
  private weatherShown = '';

  /** The real weather where the hero is: asks the server now and then, re-reads the hour every minute. */
  private watchWeather() {
    const ask = () => {
      const ll = this.city.toLatLon(this.player?.x ?? 0, this.player?.y ?? 0);
      void loadWeather(ll.lat, ll.lon).then(() => this.onWeather());
    };
    this.time.delayedCall(300, ask);
    this.time.addEvent({ delay: 60_000, loop: true, callback: () => { ask(); if (tickWeather()) this.onWeather(); } });
  }

  private onWeather() {
    tickWeather();
    const k = weather.kind;
    if (this.weatherShown && this.weatherShown !== k) {
      const o = POGODA.opis[k];
      this.toast(`${o.ikona} Pogoda się zmienia: ${o.nazwa}.`, 2500);
    }
    if (this.weatherShown !== k) this.folk.rethink();
    this.weatherShown = k;
    this.emitHud();
  }

  /** A wodnik (rain): keeps his distance, conjures blobs a few metres from the hero (at most WODNIK.maksBlobow), then stands and casts. */
  private wodnikThink(s: Enemy, now: number) {
    const W = WODNIK;
    const dx = this.player.x - s.x, dy = this.player.y - s.y;
    const d = Math.hypot(dx, dy) || 1;
    if (!s.chasing && d < s.kind.sightRange) s.chasing = true;
    if (s.chasing && d > s.kind.loseRange) s.chasing = false;
    if (!s.chasing || s.isDazed(now)) return s.think(new Phaser.Math.Vector2(this.player.x, this.player.y), now);
    const keep = W.dystansM * PX_PER_M;
    const sp = s.kind.chaseSpeed * PREDKOSC_WROGOW * Slime.tempo;
    if (d < keep * 0.8) s.vel.set((-dx / d) * sp, (-dy / d) * sp);
    else if (d > keep * 1.6) s.vel.set((dx / d) * sp * 0.6, (dy / d) * sp * 0.6);
    else s.vel.set(0, 0);
    s.minions = new Set([...(s.minions ?? [])].filter((m) => m.active && !m.isDead));
    if (s.minions.size >= W.maksBlobow || now < (s.nextSummon ?? 0) || this.player.isDead) return;
    s.nextSummon = now + W.przerwaMs;
    s.modelAttack = { clip: 'cast', start: now - 700, contact: now, end: now + 650, aim: Math.atan2(dy, dx) };
    for (let t = 0; t < 8; t++) {
      const a = Math.random() * Math.PI * 2;
      const r = (W.blobOdBohateraM[0] + Math.random() * (W.blobOdBohateraM[1] - W.blobOdBohateraM[0])) * PX_PER_M;
      const x = this.player.x + Math.cos(a) * r, y = this.player.y + Math.sin(a) * r;
      if (!this.city.isFree(x, y, 3, 3)) continue;
      if (this.przyNpc(x, y)) continue;
      const b = this.spawnEnemy(x, y, undefined, 'blob');
      b.temp = true;
      b.owner = s;
      b.chasing = true;
      s.minions.add(b);
      // A splash where it rises from the puddle.
      const ring = this.add.circle(x, y + 2, 2, W.kolorMagii, 0.6).setDepth(y);
      this.tweens.add({ targets: ring, radius: 9, alpha: 0, duration: 400, onComplete: () => ring.destroy() });
      break;
    }
  }

  /** The threads of a wodnik's magic to the blobs he keeps alive. */
  private drawMagic(now: number) {
    const g = this.magicG.clear();
    for (const s of this.enemies) {
      if (!s.minions?.size || s.isDead || !s.visible) continue;
      for (const m of s.minions) {
        if (!m.active || m.isDead) continue;
        g.lineStyle(1, WODNIK.kolorMagii, 0.3 + 0.25 * Math.sin(now / 120 + m.x));
        g.lineBetween(s.x, s.y - 8, m.x, m.y - 3);
      }
    }
  }

  /** A conjured blob melts away (its wodnik is gone): no reward. */
  private dissolve(m: Enemy) {
    if (!m.active || m.isDead) return;
    m.hp = 0;
    this.enemies = this.enemies.filter((e) => e !== m);
    this.tweens.add({ targets: m, alpha: 0, scaleY: m.scaleY * 0.3, duration: 350, onComplete: () => m.destroy() });
  }

  /**
   * Where a place's sign hangs: on its building's wall nearest the door (bug report 10: signs hung over the
   * street when the door had to be moved out onto the road) – on the front wall when that one faces the viewer.
   */
  private signSpot(p: CityPlace): { x: number; y: number } {
    const r = p.building?.rings[0];
    if (!r || r.length < 6) return { x: p.door.x, y: p.door.y - 10 };
    let best = Infinity, bx = p.door.x, by = p.door.y, south = false;
    let area = 0;
    for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length; area += r[i] * r[j + 1] - r[j] * r[i + 1]; }
    const out = area > 0 ? 1 : -1;
    for (let i = 0; i < r.length; i += 2) {
      const j = (i + 2) % r.length;
      const ax = r[i], ay = r[i + 1], dx = r[j] - ax, dy = r[j + 1] - ay;
      const L2 = dx * dx + dy * dy || 1;
      const t = Math.max(0.15, Math.min(0.85, ((p.door.x - ax) * dx + (p.door.y - ay) * dy) / L2));
      const x = ax + dx * t, y = ay + dy * t;
      const d = Math.hypot(x - p.door.x, y - p.door.y);
      if (d < best) [best, bx, by, south] = [d, x, y, out * -dx > 0.3 * Math.sqrt(L2)];
    }
    const h = wallHeight(p.building!);
    // Overhaul 09: walls stand on the outline (roof jutting out north), so the front wall's middle is above the edge.
    if (WALLS_UP) return south ? { x: bx - h * 0.5 * WALL_SKEW, y: by - h * 0.5 } : { x: bx - h * WALL_SKEW, y: by - h - 4 };
    return south ? { x: bx + h * 0.5 * WALL_SKEW, y: by + h * 0.5 } : { x: bx, y: by - 6 };
  }

  /** A gang boss spills coins (in a few piles) and fruit on the ground (content/gangi.ts LUP_HERSZTA). */
  private dropBossLoot(x: number, y: number) {
    const L = LUP_HERSZTA;
    const roll = ([a, b]: [number, number]) => a + Math.floor(Math.random() * (b - a + 1));
    const od = { x, y: y - 4 };
    podzielZloto(roll(L.monety), 6).forEach((n, i) => {
      const at = miejsceObok(x, y, (px, py) => this.freeFeet(px, py));
      this.dropPickup(at.x, at.y, false, n, od, 90 + i * 70);
    });
    const fruit = roll(L.owoce);
    for (let i = 0; i < fruit; i++) {
      const at = miejsceObok(x, y, (px, py) => this.freeFeet(px, py), undefined, [6, 22]);
      this.dropFruit(at.x, at.y, Math.random() < 0.6 ? 'jablko' : 'sliwka', i < 10 ? od : undefined, 200 + i * 40);
    }
  }

  /**
   * Gold (a nugget, bigger for more coins – owner, 22 Nov 2026: „złoto na grudki, mniejsze większe”) or a heart.
   * It pops out of `od` (the body, a chest) on an arc; without `od` it just hops where it lies.
   */
  private dropPickup(x: number, y: number, heart: boolean, coins = 1, od?: ZrodloLupu, opozn = 0) {
    przygotujLup(this);
    const item = heart ? this.add.image(x, y, TEX.pickupHeart) : this.add.image(x, y, grudkaKlucz(coins)).setScale(0.5);
    item.setDepth(y);
    item.setData('kind', heart ? 'heart' : 'coin');
    item.setData('n', coins);
    if (heart) item.setData('bob', true);
    else dodajBlysk(this, item);
    this.wyrzucLup(item, od ?? { x, y }, opozn, !heart);
    if (item.getData('scenka')) return; // jednorazowa nagroda czeka jak przedmioty
    this.time.delayedCall(LUP_FX.zlotoZnikaMs + opozn, () => {
      if (!item.active || item.getData('ukradziony')) return; // a rat carries it (StworAI Kradzież): it never fades
      this.tweens.add({ targets: item, alpha: 0, duration: 300, onComplete: () => this.removePickup(item) });
    });
  }

  /** Extra ms before thrown loot can be picked (set while a chest spills its treasure). */
  private lupZwloka = 0;
  /** Puts a piece of loot in the list, hidden until the hero sees it, and throws it out on its arc. */
  private wyrzucLup(item: Phaser.GameObjects.Image, od: ZrodloLupu, opozn: number, zloto: boolean) {
    this.pickups.push(item);
    item.setData('lup', true); // loot from a creature or chest – the only thing a rat may steal (Kradzież)
    const blisko = Phaser.Math.Distance.Between(item.x, item.y, this.player.x, this.player.y) < 260;
    wyrzuc(this, item, od, opozn, () => { if (blisko && item.visible) upadekLupu(zloto); });
    // From a chest the treasure lies a moment before the magnet takes it, so the player sees what came out.
    if (od.scenka) item.setData('scenka', od.scenka);
    const zwloka = od.scenka ? 900 : this.lupZwloka;
    if (zwloka) item.setData('gotowyAt', (item.getData('gotowyAt') as number) + zwloka);
    const seen = !!this.vision && pointInPolygon(this.vision, item.x, item.y);
    item.setVisible(seen);
    pokazFx(item, seen);
  }

  /** A potion or a diamond on the ground (they used to land straight in the purse). */
  private upuscRzecz(x: number, y: number, co: 'diament' | 'mikstura', od?: { x: number; y: number }, opozn = 0) {
    przygotujLup(this);
    const key = this.textures.exists(`item-${co}`) ? `item-${co}` : TEX.questItem;
    const item = this.add.image(x, y, key).setDepth(y);
    item.setDisplaySize(co === 'diament' ? 7 : 8, co === 'diament' ? 7 : 8).setOrigin(0.5, 0.8);
    item.setData('kind', co).setData('bob', true);
    if (co === 'diament') { dodajPoswiate(this, item, { kolor: 0x8ff3ff, poziom: 3, slup: true }); dodajBlysk(this, item); }
    this.wyrzucLup(item, od ?? { x, y }, opozn, false);
    if (co === 'diament') this.time.delayedCall(opozn + 450, () => { if (item.active) fanfaraLupu(3); });
  }

  // The world sleeps while the trunk is open. Spawn the whole batch on close, using
  // the same clock as Phaser's next animation frame (scene.time.now can still be stale).
  upuscZKufra(rzeczy: Slot[]) {
    const od = { x: this.player.x, y: this.player.y + 4 };
    const gotowyAt = performance.now() + 5000;
    for (const sl of rzeczy) {
      const at = miejsceObok(od.x, od.y, (x, y) => this.freeFeet(x, y), undefined, [13, 21]);
      let img = 'item' in sl ? this.upuscPrzedmiot(at.x, at.y, sl.item, od, 0, true) : undefined;
      if (!img) {
        przygotujLup(this);
        const owoc = 'goods' in sl ? Object.keys(sl.counts)[0] as Owoc : undefined;
        const rozmiar = owoc && OWOCE[owoc]?.grupa === 'surowce' ? 8 : 10;
        const key = owoc ? GOODS_TEX[owoc]
          : 'esencja' in sl ? `item-esencja_${sl.esencja}` : undefined;
        img = this.add.image(at.x, at.y, key && this.textures.exists(key) ? key : TEX.questItem)
          .setOrigin(.5, .8).setDisplaySize(rozmiar, rozmiar).setDepth(at.y);
        this.wyrzucLup(img, od, 0, false);
      }
      img.setData('kind', 'zKufra').setData('zKufra', sl).setData('gotowyAt', gotowyAt);
    }
  }

  private lupNapisy: number[] = [];
  /** A piece of gear on the ground, glowing in its rarity's colour (uncommon green … unique orange). */
  private upuscPrzedmiot(x: number, y: number, id: string, od?: { x: number; y: number }, opozn = 0, zKufra = false) {
    przygotujLup(this);
    const it = PRZEDMIOTY.find((p) => p.id === id);
    if (!it) return;
    // The code-made pixel miniature (1 texture px = ½ map px, like the world); the shrunk icon only as a fallback.
    const mini = this.textures.exists(`ziemia-${id}`) ? `ziemia-${id}` : it.baza && this.textures.exists(`ziemia-${it.baza}`) ? `ziemia-${it.baza}` : null;
    const ikona = itemTexture(id);
    const key = mini ?? (ikona && this.textures.exists(ikona) ? ikona : TEX.questItem);
    const item = this.add.image(x, y, key).setDepth(y).setOrigin(0.5, 0.75);
    if (mini) { this.textures.get(mini).setFilter(Phaser.Textures.FilterMode.NEAREST); item.setScale(0.5); }
    else item.setDisplaySize(10, 10);
    const rz = RZADKOSCI[rzadkoscPrzedmiotu(id)];
    item.setData('kind', `item:${id}`).setData('rz', rz.poziom);
    dodajPoswiate(this, item, rz);
    // An item that glows on the hero (Świetlisty miecz…) glows on the ground too, even when it is common.
    const sw = opisNaPostaci(id, it.baza)?.poswiata;
    if (sw && rz.poziom <= 0) dodajPoswiate(this, item, { kolor: parseInt(sw.slice(1), 16), poziom: 1, slup: false });
    if (rz.poziom >= 2) dodajBlysk(this, item);
    this.wyrzucLup(item, od ?? { x, y }, opozn, false);
    if (zKufra) return item;
    this.time.delayedCall(opozn + 520, () => {
      if (!item.active) return;
      const nazwa = it.nazwa;
      // Several finds at once: names stack upwards instead of covering each other.
      const teraz = this.time.now;
      this.lupNapisy = this.lupNapisy.filter((t) => teraz - t < 1500);
      const wyzej = this.lupNapisy.length * 7;
      this.lupNapisy.push(teraz);
      if (rz.poziom > 0) {
        // A find better than common is seen and heard (report: the helmet dropped silently).
        this.floatText(item.x, item.y - 12 - wyzej, `✨ ${nazwa}`, rz.css, 2600);
        fanfaraLupu(rz.poziom);
      } else {
        this.floatText(item.x, item.y - 10 - wyzej, nazwa, '#f2ead8', 1600);
        pipe(660, 120);
      }
    });
  }

  /** Until when the hero walks slower after picking a vegetable. */
  private cropSlowUntil = 0;
  /** Góry v2 camera filter (null off world maps / without WebGL). */
  private gory: GoryFiltr | null = null;
  /** When the last dust puff came out from under the boots (uphill). */
  private lastDust = 0;

  /** A dust puff at the hero's feet on a steep climb (Góry v2): light beige, grows and fades in 0.7 s. */
  private dustPuff() {
    const g = this.add.graphics().setDepth(this.player.y - 1);
    const x = this.player.x + (Math.random() - 0.5) * 3, y = this.player.y + 1;
    for (let i = 0; i < 9; i++) {
      g.fillStyle(0xc8b49a, 0.8);
      g.fillRect(x + (Math.random() - 0.5) * 4, y + (Math.random() - 0.5) * 2, 1, 1);
    }
    this.tweens.add({ targets: g, alpha: 0, scaleX: 1.6, scaleY: 1.4, y: -2, duration: 700, onComplete: () => g.destroy() });
  }
  /** The "steep slope" word was said (once per scene). */
  private steepSaid = false;
  private kurAt = 0;

  /**
   * A ripe vegetable on a 09 field as a pickup of its own (owner, 5 Oct 2026: in the field they were hard to tell
   * from the unripe ones): the artist's ripe plant over a soft golden glow, picked by walking over it.
   */
  private ripeCrop(q: Uprawa09): Phaser.GameObjects.Image | undefined {
    const key = q.k ? `upr09-${q.k}` : GOODS_TEX[q.veg as Owoc];
    if (!key || !this.textures.exists(key)) return undefined;
    const img = this.add.image(q.x, q.y, key);
    if (q.k) {
      // Base point = the middle of the bottom edge (as the generator paints them), 2 picture px per map px.
      const src = this.textures.get(key).getSourceImage();
      img.setOrigin(Math.floor(src.width / 2) / src.width, (src.height - 1) / src.height).setScale(1 / GEN_DOTS);
    } else img.setScale(artScale(key));
    img.setDepth(q.y);
    img.setData('kind', `crop:${q.veg}`);
    img.setData('spot', q.id);
    if (!this.textures.exists('crop-glow')) {
      const n = 32;
      const tex = this.textures.createCanvas('crop-glow', n, n)!;
      const ctx = tex.getContext();
      const grd = ctx.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
      grd.addColorStop(0, 'rgba(255,224,138,1)');
      grd.addColorStop(0.5, 'rgba(255,224,138,0.55)');
      grd.addColorStop(1, 'rgba(255,224,138,0)');
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, n, n);
      tex.refresh();
      tex.setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
    {
      const glow = this.add.image(q.x, q.y - 3, 'crop-glow').setDepth(q.y - 0.5).setScale(0.75).setAlpha(0.85);
      // Pulse and bob are driven by animateCrops (only those on screen) – hundreds of tweens slowed phones (report 56).
      // The plant itself bobs a little now and then: "I'm ready".
      img.setData('glow', glow).setData('sy', img.scaleY).setData('faza', Math.random() * 1000).setData('okres', 1600 + Math.random() * 900);
      img.once('destroy', () => glow.destroy());
    }
    // Hidden in the fog until the hero sees them (updateFog keeps it so).
    const seen = !!this.vision && pointInPolygon(this.vision, q.x, q.y);
    img.setVisible(seen);
    (img.getData('glow') as Phaser.GameObjects.Image | undefined)?.setVisible(seen);
    this.pickups.push(img);
    return img;
  }

  private ksiegaAt = 0;
  /** Księga stworów (atlas, etap 2a): rodzaje widziane pierwszy raz trafiają do Księgi z krótką notką. */
  private sprawdzKsiege() {
    const st = session.stats;
    const w = (st.widziane ??= {});
    for (const e of this.enemies) {
      if (e.isDead || !e.visible || e.alpha < 0.3 || e.podZiemia || e.mimikra || e.duel || w[e.kindId]) continue;
      if (Math.hypot(e.x - this.player.x, e.y - this.player.y) > 150) continue;
      const karta = kartaRodzaju(e.kindId);
      if (!karta) continue;
      w[e.kindId] = today();
      if (!(st.kills[e.kindId] > 0)) this.toast(`📖 ${tx('Nowy w Księdze stworów', 'New in the Bestiary')}: ${karta.nazwa()}`, 2600);
    }
  }

  /** The camera (UIScene.takePhoto): a bestiary creature on screen never photographed before → its name for the frame. */
  nowyNaZdjeciu(): string | undefined {
    const st = session.stats;
    const foto = (st.foto ??= {});
    const v = this.cameras.main.worldView;
    for (const e of this.enemies) {
      if (e.isDead || !e.visible || e.alpha < 0.3 || e.podZiemia || e.mimikra || foto[e.kindId] || !v.contains(e.x, e.y)) continue;
      const karta = kartaRodzaju(e.kindId);
      if (!karta) continue;
      foto[e.kindId] = today();
      (st.widziane ??= {})[e.kindId] ??= today();
      return karta.nazwa();
    }
    return undefined;
  }

  /** Where the hero stands on Earth; null underground and in the demo. */
  gdzieJestem() {
    return !demo.on && !this.city.loch ? this.city.toLatLon(this.player.x, this.player.y) : null;
  }

  /** Picture of a creature for the Księga (side view, its own frame size); undefined until the worker has drawn it. */
  obrazStwora(rodzaj: string): string | undefined {
    const st = strojKsiegi(rodzaj);
    if (!st) return undefined;
    const p = pracowniaChibi(this.textures);
    const H = Math.min(64, Math.round(60 * st.wys * Math.pow(ENEMY_KINDS[rodzaj as RodzajWroga]?.scale ?? 1, 0.4)));
    // Trzy czwarte z przodu-boku: widać i sylwetkę, i pyszczek (pająk z czystego boku chował nogi za ciałem).
    const kl = p.klatka(st.o, Math.round(CHIBI.katy * 3 / 16), 0, 6, H, 'K');
    if (!kl || !this.textures.exists(kl.klucz)) return undefined;
    try { return this.textures.getBase64(kl.klucz); } catch { return undefined; }
  }

  /** Stolen loot comes back to the ground (a rat hit, killed or gone into its hole). */
  private oddajLup(item: Phaser.GameObjects.Image, x: number, y: number) {
    if (!item.active) return;
    item.setData('ukradziony', false).setPosition(x, y).setVisible(true).setAlpha(1);
    item.setData('gotowyAt', 0);
    this.wyrzucLup(item, { x, y: y - 4 }, 0, item.getData('kind') === 'coin');
  }

  private removePickup(item: Phaser.GameObjects.Image) {
    this.pickups = this.pickups.filter((p) => p !== item);
    item.destroy();
  }

  private collect(item: Phaser.GameObjects.Image) {
    if (this.player.level || !item.active) return;
    const zeScenki = item.getData('scenka');
    if (zeScenki && (this.player.isDead || this.time.now < item.getData('gotowyAt'))) return;
    const kind = item.getData('kind') as string;
    if (kind === 'quest') {
      const q = this.folkQuest;
      this.removePickup(item);
      if (!q) return;
      q.got = true;
      q.item = undefined;
      this.toast(`${q.zguba.ikona} Odzyskane: ${q.zguba.nazwa}! Zanieś to do: ${q.folk.name}.`, 3500);
      this.emitHud();
      return;
    }
    if (kind.startsWith('crop:')) {
      // A ripe vegetable on a field (overhaul 09): into the backpack, a hole in the field, a short slow-down.
      const f = kind.slice(5) as Owoc;
      addFruit(f);
      session.stats.fruit++;
      this.cropSlowUntil = this.time.now + WARZYWA.zwolnienieMs;
      this.mapView.zbierzUprawe(item.getData('spot') as string, item.x, item.y);
      this.removePickup(item);
      this.emitHud();
      return;
    }
    if (kind === 'zKufra') {
      if (!item.active || this.player.isDead || this.time.now < item.getData('gotowyAt')) return;
      // Return the same slot, including every kind and count in a mixed stack.
      const rzecz = item.getData('zKufra') as Slot;
      if (!storeSlot(rzecz)) {
        if (!item.getData('warned')) this.toast(tx('Plecak pełny! Zrób miejsce.', 'Backpack full! Make room.'), 1800);
        item.setData('warned', true);
        return;
      }
      this.removePickup(item);
      this.gearChanged();
      this.toast('goods' in rzecz ? tx('Podniesiono', 'Picked up') : tx('Podniesiono do plecaka', 'Picked up into backpack'), 1300);
      this.zapiszLupWkrotce();
      return;
    }
    if (kind.startsWith('item:')) {
      const id = kind.slice(5);
      const gdzie = addItem(id);
      if (!gdzie) {
        if (!item.getData('warned')) this.toast(tx('Plecak pełny! Zrób miejsce, a przedmiot poczeka.', 'Backpack full! Make room – the item will wait.'), 1800);
        item.setData('warned', true);
        return;
      }
      const it = PRZEDMIOTY.find((p) => p.id === id);
      const rz = RZADKOSCI[rzadkoscPrzedmiotu(id)];
      this.toast(`${rz.poziom > 0 ? '✨ ' : ''}${it?.nazwa ?? id}${rz.poziom > 0 ? ` (${rz.nazwa})` : ''}${gdzie === 'equipped' ? tx(' – założone', ' – equipped') : ''}`, 2200);
      pipe(988, 90); setTimeout(() => pipe(1319, 140), 70);
      this.removePickup(item);
      this.gearChanged();
      this.emitHud();
      if (this.loch) this.zapiszLupWkrotce();
      return;
    }
    if (kind.startsWith('ammo:')) {
      const k = kind.slice(5) as Amunicja, n = (item.getData('n') as number | undefined) ?? 1;
      const ile = Math.min(n, ammoRoom(k));
      if (!ile) {
        if (!item.getData('warned')) this.toast(tx(`${AMUNICJA[k].ikona} Kołczan pełny!`, `${AMUNICJA[k].ikona} Quiver full!`), 1400);
        item.setData('warned', true);
        return;
      }
      addAmmo(k, ile);
      this.toast(`${AMUNICJA[k].ikona} +${ile} ${AMUNICJA[k].wielu} (${gear.ammo[k]})`, 1300);
      pipe(880, 70);
      if (ile < n) { item.setData('n', n - ile); this.emitHud(); return; }
      this.removePickup(item);
      this.emitHud();
      return;
    }
    if (kind === 'diament') { session.diamenty += 1; this.toast('💎 +1', 1200); brzdek(20); }
    else if (kind === 'mikstura') {
      addPotion();
      pipe(740, 110);
    }
    else if (kind === 'heart') this.player.heal(2);
    else if (kind.startsWith('fruit:')) {
      const f = kind.slice(6) as Owoc;
      addFruit(f);
      session.stats.fruit++;
      const spot = item.getData('spot') as string | undefined;
      if (spot) this.forest.picked(spot);
      if (spot?.startsWith('jaskinia:')) ZEBRANE_W_JASKINI.add(spot);
      this.toast(`+1 ${goodsName(f)}`, 800);
    } else {
      // Scenka naliczyła szczęście dla całej sumy przed podziałem na grudki.
      const ile = (item.getData('n') as number | undefined) ?? 1;
      const n = zeScenki ? ile : luckyCoins(ile);
      earn(n);
      brzdek(n);
    }
    this.removePickup(item);
    this.emitHud();
    if (this.loch) this.zapiszLupWkrotce();
  }

  /** Underground nothing saves quietly: what was picked from a chest is saved a moment after the last piece. */
  private lupZapis?: Phaser.Time.TimerEvent;
  private zapiszLupWkrotce() {
    this.lupZapis?.remove();
    this.lupZapis = this.time.delayedCall(1500, () => { if (!this.player.isDead) this.save(true); });
  }

  astralSlowUntil=0;
  astralScroll?:InteractionTarget;
  astralNotice(text:string,exp=false){
    if(exp)this.emitHud();
    this.floatText(this.player.x,this.player.y-27,text,exp?'#ffe08a':'#edc3ff',1900);
  }
  gryzelHurt(at:{x:number;y:number},damage:number,physical:boolean){
    this.wilkHost().hurt(new Phaser.Math.Vector2(at.x,at.y),damage,physical);
  }
  gryzelRemove(e:Enemy){
    this.wilki.get(e)?.destroy();this.wilki.delete(e);
    this.enemies=this.enemies.filter(q=>q!==e);e.destroy();
  }
  gryzelEnter(seed:number,at:{x:number;y:number}){
    if(this.travelling||this.city.loch)return;
    const city=crystalMap(seed);
    this.keepFog();
    session.tu=this.miejsceZapisu();
    lochSesja.powrot={...session.tu,nazwa:tx('Szczelina','Rift')};
    session.arrive=astralWorld(at);session.hp=this.player.hp;
    this.schodzenieDoLochu=true;this.travelling=true;
    this.game.registry.set('city',city);this.scene.stop('ui');this.scene.restart();
  }
  gryzelExit(){
    if(this.city.loch?.astral)this.wyjdzZLochu();
  }
  private onPlayerDeath() {
    if(this.city.loch?.astral){
      this.player.hp=1;this.noHurtUntil=this.time.now+10000;this.events.emit('astral-retreat');return;
    }
    this.interruptCamp();
    // The demo's dream: dying only wakes the hero up.
    if (this.demoRun?.onDeath()) {
      this.player.anims.stop();
      this.tweens.add({ targets: this.player, angle: 90, duration: 300 });
      this.emitHud();
      return;
    }
    if (session.immortal) {
      this.damageCarry = 0;
      this.player.hp = PLAYER.maxHp;
      session.hp = PLAYER.maxHp;
      this.startProtection();
      this.toast('✨ Nieśmiertelny – serca wracają!', 2500);
      this.emitHud();
      return;
    }
    this.player.anims.stop();
    this.offerRescue();
  }

  /**
   * Death isn't final (owner, 26 Oct 2026): the hero comes to in the hospital nearest to where he fell, on the map he
   * was on (no hospital there: the load point – last hotel or home). He loses the gold in his backpack (the chest keeps
   * its own) and half of the progress made in his current level (never a level down).
   */
  private offerRescue() {
    if (this.naNoszach) return;
    this.combatAudio.stop();
    this.posilki?.krok(this.player,0,true);
    this.naNoszach = true;
    this.damageCarry = 0;
    this.stany = {};
    this.zdejmijKlatwe(true);
    this.player.anims.stop();
    this.player.setFrame('down-0');
    this.player.setAngle(90);
    // Newcomers (below KARA_OD_POZIOMU) lose nothing – like Tibia's protection of fresh characters (report: risk belongs
    // to hunting grounds, not to the first steps). From then on: the backpack's gold and half the level's progress.
    const lvl = poziomPostaci(session.exp);
    const chroniony = lvl < KARA_OD_POZIOMU;
    const zloto = chroniony ? 0 : session.coins;
    session.coins -= zloto;
    const hardkor = session.level.wiek === 19;
    const strata = Number(karaExp(session.exp, hardkor));
    session.exp += extraExp(-strata,'kara');
    this.emitHud();
    // The EXP lost isn't spelled out (owner, 26 Oct 2026): only a hint that experience must be earned again.
    const kara = hardkor
      ? tx(`Utrata: ${strata} EXP i ${zloto} monet. Poziom: ${poziomPostaci(session.exp)}.`, `Lost ${strata} EXP and ${zloto} coins. Level: ${poziomPostaci(session.exp)}.`)
      : chroniony
      ? tx(`Do ${KARA_OD_POZIOMU}. poziomu nic nie tracisz po porażce. Później przepada złoto z plecaka i część doświadczenia – złoto trzymaj w kufrze albo w banku.`, `Until level ${KARA_OD_POZIOMU} you lose nothing when defeated. Later the gold in your backpack and some experience are lost – keep gold in your chest or a bank.`)
      : `${zloto > 0 ? tx(`Złoto z plecaka (${zloto.toLocaleString('pl-PL')}) przepadło.`, `The gold in your backpack (${zloto}) is lost.`) : tx('W plecaku nie było złota – nic nie przepadło.', 'There was no gold in your backpack – nothing lost.')}${strata > 0 ? tx(' Wszystko wydaje się jakby mniej znajome… Musisz teraz nabrać więcej doświadczenia.', ' Everything feels less familiar… You must gain more experience now.') : ''}`;
    const view = pokazPorazke(this.game);
    this.rescue = view;
    this.scene.setVisible(false, 'ui'); // keep the low-life warning out of the captured frame
    this.events.once('destroy', this.cancelRescue);
    this.events.once('shutdown', this.cancelRescue);
    const timeout = window.setTimeout(() => this.rescueError(view,
      new Error(tx('Wczytywanie trwa zbyt długo.', 'Loading took too long.'))), 90_000);
    view.signal.addEventListener('abort', () => clearTimeout(timeout), { once: true });
    if (this.loch) return this.wyjdzZLochu(kara);
    void this.rescueOnSurface(view, kara).catch(error => this.rescueError(view, error));
  }

  private cancelRescue = () => {
    this.events.off('shutdown', this.cancelRescue);
    this.events.off('destroy', this.cancelRescue);
    this.rescue?.close();
    this.rescue = undefined;
    this.naNoszach = false;
  };

  private rescueError(view: RescueView, error: Error) {
    if (view.signal.aborted) return;
    this.cancelRescue();
    loadingMapError(error.message, () => location.reload());
  }

  private async rescueOnSurface(view: RescueView, kara: string, fromDungeon = false) {
    const dist = (q: CityPlace) => Math.hypot(q.door.x - this.player.x, q.door.y - this.player.y);
    const hospital = this.city.places.filter(q => q.kind === 'hospital')
      .reduce<CityPlace | null>((m, q) => !m || dist(q) < dist(m) ? q : m, null);
    // Without a hospital, keep T2's dungeon exit / last bed distinction.
    const at = hospital ? { ...hospital.door, m: this.city.id }
      : fromDungeon ? { x: this.player.x, y: this.player.y, m: this.city.id }
      : session.at ?? { m: 'lublin', x: session.startX, y: session.startY };
    const title = hospital ? tx('🏥 Szpital', '🏥 Hospital') : tx('🛏 Ocknąłeś się', '🛏 You woke up');
    if (at.m === this.city.id) {
      await Promise.all([view.firstFrame, this.city.ensure(at.x, at.y, 1000 * PX_PER_M)]);
      if (view.signal.aborted) return;
      const destination = hospital ? this.city.reachableNear(at.x, at.y) : at;
      return this.wstanWSzpitalu(destination, title, kara, !hospital);
    }
    this.travelling = true;
    this.keepFog();
    const { city, at: destination } = await surfacePosition(at);
    if (view.signal.aborted) return;
    session.arrive = { x: destination.x, y: destination.y };
    await Promise.all([view.firstFrame, prepareMap(city)]);
    if (view.signal.aborted) return;
    session.hp = PLAYER.maxHp;
    this.game.registry.set('city', city);
    this.events.once('create', () => {
      if (!view.signal.aborted) void this.wstanWSzpitalu(destination, title, kara, true)
        .catch(error => this.rescueError(view, error));
    });
    this.events.off('shutdown', this.cancelRescue); // transfer the cover to the next create()
    this.scene.stop('ui');
    this.scene.restart();
  }

  /** Back on his feet after a defeat. Only the presentation can be skipped. */
  private async wstanWSzpitalu(at: { x: number; y: number }, title: string, kara: string, bezSzpitala = false) {
    const view = this.rescue;
    if (!view) return;
    this.player.setAngle(0);
    this.player.hp = PLAYER.maxHp;
    session.hp = PLAYER.maxHp;
    this.player.level=0;
    this.player.structure=undefined;
    this.player.setPosition(at.x, at.y);
    this.cameras.main.centerOn(at.x, at.y);
    this.populated = false;
    this.vision = [];
    this.nextTiles = 0;
    this.startProtection();
    this.cameras.main.fadeEffect.reset();
    this.emitHud();
    this.save();
    await view.presentation;
    // Recheck the rendered world and HUD even if the phone rotated during a skip.
    do { await this.waitForWorld(view.signal); } while (!view.signal.aborted && !view.quiet());
    if (view.signal.aborted) return;
    this.dialog({
      title,
      text: (bezSzpitala
        ? tx('Ktoś znalazł cię nieprzytomnego i zaniósł tam, gdzie ostatnio spałeś. Rany się zagoiły.', 'Someone found you unconscious and carried you to where you last slept. Your wounds have healed.')
        : tx('Ktoś znalazł cię nieprzytomnego i przyniósł do szpitala. Lekarz opatrzył rany – zdrowie w pełni.', 'Someone found you unconscious and brought you to a hospital. A doctor dressed your wounds – full health.'))
        + `\n\n${kara}`,
      buttons: [tx('Wstaję', 'Get up')],
      wazne: true,
      onChoose: () => { this.noHurtUntil = 0; this.cancelRescue(); },
    });
    view.close();
    this.rescue = undefined;
  }

  // ------------------------------------------------------------------ sessions

  /** What the server keeps in case this tab is closed without "Wyjdź". */
  private snapshot(): Snapshot {
    const near = this.enemies.filter(
      (e) => !e.isDead && !e.udzial && !(this.posilki && (e.ambient || e.scenka)) && Phaser.Math.Distance.Between(e.x, e.y, this.player.x, this.player.y) < 200,
    );
    const tu = this.miejsceZapisu();
    if (this.loch || this.player.level) near.length = 0; // a dungeon is never replayed: the next start is at its entrance, in peace
    return {
      s: PX_PER_M,
      m: tu.m,
      crossing:tu.crossing, level:tu.level,
      x: tu.level ? tu.x : Math.round(tu.x),
      y: tu.level ? tu.y : Math.round(tu.y),
      hp: this.player.hp,
      enemies: near.map((e) => ({ x: Math.round(e.x), y: Math.round(e.y), hp: e.hp, k: e.kindId, stars: e.huntStars, power: e.power })),
    };
  }

  /** Restore the last heartbeat in place, without a countdown or a forced return home. */
  private replayAbandoned() {
    const a = session.abandoned;
    session.abandoned = null;
    // Left on another map than the one we start on: nothing to replay. Test characters can't be hurt anyway
    // (bug report 30: after an immortal "death" a reload put Arceus among the old gang's members with no gang around).
    if (!a || (a.m ?? 'lublin') !== this.city.id || session.immortal || !(a.hp > 0)) return;
    this.player.structure=this.city.crossings?.at(a.level,a.x,a.y+FEET.dy,a.crossing);
    this.player.level=this.player.structure?.level??0;
    this.player.setPosition(a.x, a.y);
    this.player.hp = Math.max(1, Math.min(PLAYER.maxHp, a.hp));
    session.hp = this.player.hp;
    for (const e of a.enemies ?? []) {
      // Fixed residents take precedence over a stale heartbeat, before the first visible frame.
      if (!(e.hp > 0) || this.przyStalym(e.x, e.y)) continue;
      const s = this.spawnEnemy(e.x, e.y, undefined, e.k ?? 'glut');
      s.temp = true;
      s.restored = true;
      if (s.kindId === 'smok') s.setData('smokZycie', true);
      s.hp = e.hp;
      s.power = e.power ?? s.power;
      s.huntStars = e.stars ?? 0;
    }
  }

  // ------------------------------------------------------------------ dungeons (content/lochy.ts, src/loch/)

  /** Where a save puts the hero: here, or – in a dungeon – by its entrance on the surface (a dungeon is never a start). */
  private miejsceZapisu(): { crossing?: string; level?: number; m: string; x: number; y: number } {
    if (this.loch) {
      const p = lochSesja.powrot;
      if (p) return { m: p.m, x: p.x, y: p.y };
      return session.at ?? { m: 'lublin', x: session.startX, y: session.startY };
    }
    return { m: this.city.id, x: this.player.x, y: this.player.y, level:this.player.level||undefined,crossing:this.currentStructure()?.key };
  }

  /** A swing / double tap by a dungeon's entrance, its stairs up or its chest. */
  private lochDotyk(hit: Phaser.Math.Vector2, exact?: WejscieLochu): boolean {
    if (performance.now() < this.talkReadyAt) return false;
    if (this.lochy) {
      const w = exact ?? this.lochy.przy(hit.x, hit.y + FEET.dy) ?? this.lochy.przy(this.player.x, this.player.y) ?? this.lochy.przy(this.player.x, this.player.y + FEET.dy);
      if (!w) return false;
      if (this.inCombat()) {
        this.toast(LOCH_TEKSTY.wWalce, 1800);
        return true;
      }
      const opis = LOCHY[w.rodzaj];
      const dom = w.dom ? DOM_FRAKCJE[w.dom.frakcja] : null;
      // Etap 5: wyrwa w piwnicy zapowiedziana już przy drzwiach; skrót szybem, gdy dziś go odblokowano od środka.
      const wyrwa = !!w.dom && wyrwaDomu(w.seed, w.dom.piwnica);
      const skrot = wyrwa && this.skrotOdblokowany(w.seed);
      const gSzybu = poziomSzybu(w.seed);
      this.dialog({
        title: dom ? `🏚 ${tr(dom.nazwa)}${w.dom!.adres ? ` – ${w.dom!.adres}` : ''}` : w.misja?.nazwa ? `🕯 ${w.misja.nazwa}` : w.nazwa ? `⛏ ${w.nazwa}` : `🕯 ${opis.nazwa}${w.przy ? ` – ${w.przy}` : ''}`,
        text: dom ? tr(dom.wejscie) + LOCH_TEKSTY.domWejscie(w.dom!.klasa) + (skrot ? GLEBIA_TEKSTY.domZeSkrotem : wyrwa ? GLEBIA_TEKSTY.domZWyrwa : '') : opis.wejscie,
        buttons: skrot ? [LOCH_TEKSTY.schodze, GLEBIA_TEKSTY.szybemNa(gSzybu), LOCH_TEKSTY.nieTeraz] : [LOCH_TEKSTY.schodze, LOCH_TEKSTY.nieTeraz],
        onChoose: (i) => { if (i === 0) this.zejdzDoLochu(w); else if (skrot && i === 1) this.zejdzDoLochu(w, gSzybu); },
      });
      return true;
    }
    const loch = this.loch;
    if (!loch) return false;
    const co = loch.przy(hit.x, hit.y) ?? loch.przy(this.player.x, this.player.y) ?? loch.przy(this.player.x, this.player.y + FEET.dy);
    if(loch.plan.kanal && (co==='schody'||co==='zejscie')){
      const dol=co==='zejscie';
      if(dol && !this.podNizej){
        this.toast(tx('Najpierw pokonaj wszystkich na tym poziomie.','Defeat everyone on this level first.'),2300);
        return true;
      }
      const n=loch.plan.poziom+1;
      this.dialog({title:loch.nazwaPoziomu,
        text:dol?tx('Zejść głębiej? ','Go deeper? ')+'★'.repeat(n):tx('Wracasz na górę?','Go back up?'),
        buttons:[dol?LOCH_TEKSTY.schodzeNizej:LOCH_TEKSTY.wychodze,LOCH_TEKSTY.zostaje],zamknij:1,
        onChoose:i=>{if(i===0){if(!dol)this.wyjdzZLochu();else if(this.podNizej)this.przejdzPoziom(n)}}
      });
      return true;
    }
    if (co === 'wyrwa') {
      this.dialog({
        title: GLEBIA_TEKSTY.wyrwa,
        text: GLEBIA_TEKSTY.wyrwaPytanie + (this.ochronaPoZejsciu() ? '' : LOCH_TEKSTY.ryzykoZejscia),
        buttons: [GLEBIA_TEKSTY.schodzeWyrwa, LOCH_TEKSTY.zostaje],
        zamknij: 1,
        onChoose: (i) => { if (i === 0) this.przejdzPoziom(1, idGlebi(this.city.id, 1)); },
      });
      return true;
    }
    if (co === 'szyb') {
      const l = czytajIdLochu(this.city.id);
      const nowy = !!l && !this.skrotOdblokowany(l.seed);
      if (l && nowy) {
        session.daily[`skrot:${l.seed}`] = { d: today(), n: 1, a: 0 };
        this.toast(GLEBIA_TEKSTY.skrotOdblokowany, 3200);
        void saveNow(this.player.hp).catch(() => {});
      }
      this.dialog({
        title: GLEBIA_TEKSTY.szyb,
        text: nowy ? GLEBIA_TEKSTY.szybOdkryty : GLEBIA_TEKSTY.szybZnany,
        buttons: [GLEBIA_TEKSTY.wychodzeSzybem, LOCH_TEKSTY.zostaje],
        zamknij: 1,
        onChoose: (i) => { if (i === 0) this.wyjdzZLochu(); },
      });
      return true;
    }
    const pd = loch.plan.podDomem;
    if (pd && (co === 'schody' || co === 'zejscie')) {
      // Jaskinia pod domem: schody = w górę (z −2 do piwnicy), zejście = głębiej.
      const cel = co === 'zejscie' ? pd.g + 1 : pd.g - 1;
      this.dialog({
        title: co === 'zejscie' ? LOCH_TEKSTY.zejdzNizej : cel === 0 ? GLEBIA_TEKSTY.doPiwnicy : OTWORY_TEKSTY.wyjsc,
        text: co === 'zejscie' ? GLEBIA_TEKSTY.zejdzGlebiej(cel) + (this.ochronaPoZejsciu() ? '' : LOCH_TEKSTY.ryzykoZejscia) : cel === 0 ? GLEBIA_TEKSTY.doPiwnicyPytanie : GLEBIA_TEKSTY.wyzejJaskini(cel),
        buttons: [co === 'zejscie' ? LOCH_TEKSTY.schodzeNizej : GLEBIA_TEKSTY.wspinamSie, LOCH_TEKSTY.zostaje],
        zamknij: 1,
        onChoose: (i) => { if (i === 0) this.przejdzPoziom(cel); },
      });
      return true;
    }
    if (loch.plan.mur && (co === 'schody' || co === 'zejscie')) {
      // Mur fortu: oba końce chodnika schodzą na plac – schody tam, skąd się weszło, zejście przy drugiej wieży.
      const d = murFortu(loch.plan.seed);
      this.dialog({
        title: tr(FORT_TEKSTY.zejscie), text: tx('Schodzisz z chodnika obronnego na plac fortu?', 'Climb down from the wall walk into the fort?'), buttons: [LOCH_TEKSTY.wychodze, LOCH_TEKSTY.zostaje], zamknij: 1,
        onChoose: (i) => {
          if (i !== 0) return;
          const p = d ? (co === 'schody' ? d.wejscie : d.wyjscie) : null;
          if (p && lochSesja.powrot) lochSesja.powrot = { ...lochSesja.powrot, x: p.x, y: p.y };
          this.wyjdzZLochu();
        },
      });
      return true;
    }
    if (loch.plan.dom && (co === 'schody' || co === 'zejscie' || co === 'piwnica')) {
      const pz = loch.plan.poziom;
      // Dom: schody = z powrotem (parter → ulica, piętro → niżej, piwnica → parter), zejscie = wyżej, piwnica = w dół.
      const cel = co === 'piwnica' ? 0 : co === 'zejscie' ? pz + 1 : pz === 0 ? 1 : pz - 1;
      if (co === 'schody' && pz === 1) {
        this.dialog({ title: LOCH_TEKSTY.drzwiNaUlice, text: LOCH_TEKSTY.wyjscDom, buttons: [LOCH_TEKSTY.wychodze, LOCH_TEKSTY.zostaje], zamknij: 1, onChoose: (i) => { if (i === 0) this.wyjdzZLochu(); } });
        return true;
      }
      const tytul = co === 'piwnica' ? LOCH_TEKSTY.doPiwnicy : cel > pz ? LOCH_TEKSTY.schodyWGore : LOCH_TEKSTY.schodyWDol;
      const grozniej = co !== 'schody';
      this.dialog({
        title: tytul,
        text: LOCH_TEKSTY.domPrzejdz(cel) + (grozniej ? LOCH_TEKSTY.mocniejszePietro + (this.ochronaPoZejsciu() ? '' : LOCH_TEKSTY.ryzykoZejscia) : ''),
        buttons: [LOCH_TEKSTY.idzDom, LOCH_TEKSTY.zostaje],
        zamknij: 1,
        onChoose: (i) => { if (i === 0) this.przejdzPoziom(cel); },
      });
      return true;
    }
    if (co === 'schody' || co === 'zejscie') {
      const pz = loch.plan.poziom;
      if (co === 'zejscie') {
        const ukryty = pz + 1 > loch.plan.normalne;
        this.dialog({
          title: LOCH_TEKSTY.zejdzNizej,
          text: (loch.otwory ? OTWORY_TEKSTY.zejdzPytanie(pz + 1) + OTWORY_TEKSTY.mocniejszePietro : LOCH_TEKSTY.zejdzPytanie(pz + 1, ukryty) + LOCH_TEKSTY.mocniejszePietro) + (this.ochronaPoZejsciu() ? '' : LOCH_TEKSTY.ryzykoZejscia),
          buttons: [LOCH_TEKSTY.schodzeNizej, LOCH_TEKSTY.zostaje],
          zamknij: 1,
          onChoose: (i) => { if (i === 0) this.przejdzPoziom(pz + 1); },
        });
      } else if (pz > 1) {
        this.dialog({
          title: loch.otwory ? OTWORY_TEKSTY.wyjsc : LOCH_TEKSTY.wyzej,
          text: LOCH_TEKSTY.wyzejPytanie(pz - 1),
          buttons: [LOCH_TEKSTY.wychodze, LOCH_TEKSTY.zostaje],
          zamknij: 1,
          onChoose: (i) => { if (i === 0) this.przejdzPoziom(pz - 1); },
        });
      } else {
        this.dialog({
          title: loch.otwory ? OTWORY_TEKSTY.wyjsc : LOCH_TEKSTY.wyjsc,
          text: LOCH_TEKSTY.wyjscPytanie(loch.zostalo),
          buttons: [LOCH_TEKSTY.wychodze, LOCH_TEKSTY.zostaje],
          onChoose: (i) => { if (i === 0) this.wyjdzZLochu(); },
        });
      }
      return true;
    }
    if (co === 'skrzynia') {
      this.otworzSkrzynieLochu();
      return true;
    }
    return false;
  }

  /** Down the stairs: the dungeon is its own small map (src/loch/mapa.ts), like walking onto another map. */
  /** A big camp's cave (src/siedliska, `Siedlisko.jaskinia`): an ordinary dungeon entrance of the kind 'jaskinia'. */
  private jaskiniaSiedliska(sd: Siedlisko) {
    if (!this.lochy) return;
    const ll = this.city.toLatLon(sd.x, sd.y);
    if (/^(cud|wodospad):/.test(sd.id)) return; // podstawa cudu świata to nie obóz
    const reg = regionZloz(ll.lat, ll.lon);
    const skala = reg ? 'duzy' : 'zwykly';
    if (sd.jaskinia) {
      this.lochy.dodajSiedliskowe({ id: `${sd.id}:jaskinia`, rodzaj: 'jaskinia', x: sd.jaskinia.x, y: sd.jaskinia.y, seed: sd.seed, skala, przy: tx('obóz bandytów', 'bandit camp') });
      return;
    }
    // Obóz bez własnej jaskini: czasem wejście tuż za palisadą (właściciel: „w obozach wrogów lub nieopodal”).
    const r = rng(sd.seed ^ 0x6a09e667);
    if (r() > JASKINIE.przyObozie) return;
    if (punktPamieci(this.city, sd.x, sd.y)) return;
    const R = Math.max(sd.ramka.x1 - sd.ramka.x0, sd.ramka.y1 - sd.ramka.y0) / 2;
    const a = r() * Math.PI * 2, d = R + (25 + r() * 45) * PX_PER_M;
    const q = this.lochy.miejsceJaskini(sd.x + Math.cos(a) * d, sd.y + Math.sin(a) * d, 40 * PX_PER_M, false);
    if (!q) return;
    const kop = r() < (reg ? JASKINIE.kopalnieWRegionie : JASKINIE.kopalnie);
    this.lochy.dodajSiedliskowe({ id: `${sd.id}:obok`, rodzaj: kop ? 'kopalnia' : 'jaskinia', x: q.x, y: q.y, seed: sd.seed ^ 0x1f83d9ab, skala, przy: tx('przy obozie bandytów', 'by the bandit camp') });
  }

  /** Etap 5: skrót szybem do jaskini pod tym domem odblokowany dziś od środka. */
  private skrotOdblokowany(seed: number) {
    return session.daily[`skrot:${seed}`]?.d === today();
  }

  /** Schody na mur fortu: zdjęcie fortu z góry (tło poziomu), potem poziom muru jak piętro domu (src/forty/mur.ts). */
  private async wejdzNaMur(f: Fort) {
    const F = f.fort;
    if (!F.schody || !F.zejscie || this.travelling) return;
    if (this.inCombat()) { this.toast(LOCH_TEKSTY.wWalce, 1800); return; }
    const odp = await new Promise<number>((ok) => this.dialog({ title: tr(FORT_TEKSTY.schody), text: tr(FORT_TEKSTY.schodyOpis), buttons: [tx('Wchodzę', 'Go up'), LOCH_TEKSTY.nieTeraz], zamknij: 1, onChoose: ok }));
    if (odp !== 0 || this.travelling) return;
    const c = F.chodnik;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < c.length; i += 2) { x0 = Math.min(x0, c[i]); y0 = Math.min(y0, c[i + 1]); x1 = Math.max(x1, c[i]); y1 = Math.max(y1, c[i + 1]); }
    const alfa = this.player.alpha;
    this.player.setAlpha(0);
    let zdj: Awaited<ReturnType<typeof zdjecieFortu>> | null = null;
    try {
      zdj = await zdjecieFortu(this, { x0: x0 - 70, y0: y0 - 70, x1: x1 + 70, y1: y1 + 70 }, (x, y, r) => this.city.ensure(x, y, r), () => this.firstViewReady(), () => this.cameras.main.startFollow(this.player, true, 0.15, 0.15), (v) => this.fogView.setVisible(v));
    } catch { zdj = null; }
    this.player.setAlpha(alfa);
    const seed = hashLochu(`${f.id}:mur`);
    const d: DaneMuru = {
      chodnik: c, wejscie: { x: F.schody.x, y: F.schody.y + 6 }, wyjscie: { x: F.zejscie.x, y: F.zejscie.y + 6 },
      tlo: zdj?.tlo ?? null, tloX: zdj?.tloX ?? 0, tloY: zdj?.tloY ?? 0, tloSkala: zdj?.tloSkala ?? 1,
      nazwa: tr(FORT_TEKSTY.mur(tr(ZALOGI[F.zaloga].nazwa))), kamien: (F.mur ?? ZALOGI[F.zaloga].mur) === 'kamien', styl: F.mur ?? ZALOGI[F.zaloga].mur,
    };
    zapamietajMur(seed, d);
    const frakcja = ZALOGI[F.zaloga].frakcja;
    this.zejdzDoLochu({ id: `${f.id}:mur`, rodzaj: 'dom', x: F.schody.x, y: F.schody.y, seed, nazwa: d.nazwa, mur: true, dom: { frakcja, pieter: 1, piwnica: false, klasa: 3, rings: [], drzwi: { x: F.schody.x, y: F.schody.y } } });
  }

  private async zejdzDoLochu(w: WejscieLochu, glebia?: number) {
    if (this.travelling) return;
    this.travelling = true;
    const ll = this.city.toLatLon(w.x, w.y);
    lochSesja.powrot = { m: this.city.id, x: w.x, y: w.y + (w.sala || w.kanal ? 0 : 6), nazwa: w.misja?.nazwa ?? w.nazwa ?? (w.dom ? tr(DOM_FRAKCJE[w.dom.frakcja].nazwa) : LOCHY[w.rodzaj].nazwa) };
    lochSesja.misja = w.misja ?? null;
    lochSesja.druzyna = w.druzyna ? {klucz:w.druzyna.klucz,gatunek:w.druzyna.gatunek} : null;
    // The tutorial owns its stable instance globally; entering the ordinary dungeon earlier never consumes it.
    const tutorialId = w.sala || w.kanal ? undefined : this.prolog?.prepareDungeon(w);
    session.tu = { m: this.city.id, x: w.x, y: lochSesja.powrot.y };
    this.keepFog(); // the scene restarts underground: what was explored here must already be in the session
    if (tutorialId) {
      // The prologue's dungeon is a checkpoint: go down only once it is saved.
      try { await saveNow(this.player.hp); }
      catch { this.travelling=false; this.toast(tx('Nie udało się zapisać. Spróbuj ponownie zejść.', 'Could not save. Try entering again.')); return; }
    } else {
      // An ordinary dungeon doesn't wait for the save (a big save took seconds, bug report 74, 29 Oct 2026);
      // saves are queued in order, a failed one sends its fog again with the next.
      void saveNow(this.player.hp).catch(() => {});
    }
    const cam = this.cameras.main;
    cam.fadeOut(500, 0, 0, 0);
    if (w.dom && !w.mur) zapamietajObrys(w.seed, w.dom.rings, w.dom.drzwi);
    const dom = w.dom ? { frakcja: w.dom.frakcja, pieter: w.dom.pieter, piwnica: w.dom.piwnica, klasa: w.dom.klasa } : undefined;
    const id = tutorialId ?? (w.druzyna?.mapa ? idPoziomu(w.druzyna.mapa, w.kanal!) : undefined) ?? idLochu({ kanal:w.podziemie, poziom:w.kanal, sala: w.sala, rodzaj: w.rodzaj, seed: w.seed, lat: ll.lat, lon: ll.lon, misja: !!w.misja, skala: w.skala, dom, mur: w.mur, ...(glebia && dom ? { poziom: 0, glebia } : {}) });
    if (w.dom) nazwyLochow.set(id, tr(DOM_FRAKCJE[w.dom.frakcja].nazwa));
    if (w.misja?.nazwa ?? w.nazwa) nazwyLochow.set(id, (w.misja?.nazwa ?? w.nazwa)!);
    this.time.delayedCall(520, () => {
      getMap(id).then((city) => {
        const plan = city.loch!;
        // Skrót szybem: bohater schodzi po drabinie i staje u jej stóp.
        const sz = plan.szyb && glebia ? podSzybem(plan) : null;
        const at = sz ?? plan.start;
        session.arrive = { x: (at.x + 0.5) * plan.T, y: (at.y + 0.5) * plan.T };
        session.hp = this.player.hp;
        this.schodzenieDoLochu = true;
        this.game.registry.set('city', city);
        this.scene.stop('ui');
        this.scene.restart();
      }).catch((e: Error) => {
        this.travelling = false;
        cam.fadeIn(300);
        this.toast(`Nie da się zejść: ${e.message}`);
      });
    });
  }

  /** Up the stairs, back where the hero went down (after a defeat: `porazka` = what was lost, for the hospital). */
  private wyjdzZLochu(porazka: string | null = null, ucieczka = false) {
    if (this.travelling && !porazka) return;
    const view = porazka ? this.rescue : undefined;
    this.travelling = true;
    const p = lochSesja.powrot ?? { ...(session.at ?? { m: 'lublin', x: session.startX, y: session.startY }), nazwa: '' };
    const cam = this.cameras.main;
    // Escape (the button): a running figure for POZIOMY_LOCHU.ucieczkaMs while the surface loads underneath.
    const zaslona = ucieczka ? animacjaUcieczki(POZIOMY_LOCHU.ucieczkaMs) : null;
    const czekaj = ucieczka ? new Promise<void>((r) => setTimeout(r, POZIOMY_LOCHU.ucieczkaMs)) : Promise.resolve();
    if (ucieczka) this.player.vel.set(0, 0);
    if (!porazka && !ucieczka) cam.fadeOut(500, 0, 0, 0);
    surfacePosition(p)
      .then(async ({ city, at }) => {
        await city.ensure(at.x, at.y, LOAD_RADIUS);
        if (view?.signal.aborted) return;
        // A rift stores the player's actual centre. A wall behind the sprite
        // does not block the feet. Ordinary stairs use separate door anchors.
        if (this.city.loch?.astral && !at.level && !at.crossing) {
          const feetY = at.y + FEET.dy;
          if (city.heroFree(at.x, feetY, FEET.hw, FEET.hh)) {
            session.arrive = { x: at.x, y: at.y };
          } else {
            const free = city.reachableNear(at.x, feetY);
            session.arrive = { x: free.x, y: free.y - FEET.dy };
          }
        } else {
          session.arrive = city.isBlocked(at.x, at.y) ? city.reachableNear(at.x, at.y) : { x: at.x, y: at.y };
        }
        await prepareMap(city);
        await czekaj;
        if (view) {
          await view.firstFrame;
          if (view.signal.aborted) return;
          this.events.off('shutdown', this.cancelRescue);
        }
        if (zaslona) setTimeout(() => zaslona.zamknij(), 700);
        session.hp = porazka ? PLAYER.maxHp : this.player.hp;
        lochSesja.powrot = null;
        lochSesja.druzyna = null;
        lochSesja.porazka = porazka;
        if (!porazka) this.walkedIn = LOCH_TEKSTY.wyszedl;
        this.game.registry.set('city', city);
        this.scene.stop('ui');
        this.scene.restart();
      })
      .catch((e: Error) => {
        if (view?.signal.aborted) return;
        this.travelling = false;
        zaslona?.zamknij();
        if (view) return this.rescueError(view, e);
        cam.fadeIn(300);
        this.toast(`Nie da się wyjść: ${e.message}`);
      });
  }

  /** The escape button (shown a few seconds after arriving on a level): asks, then runs up to the surface. */
  private uciekajZLochu() {
    if (!this.loch || this.travelling || this.player.isDead || !this.scene.isActive()) return;
    this.dialog({
      title: LOCH_TEKSTY.uciekajTytul,
      text: LOCH_TEKSTY.uciekajPytanie,
      buttons: [LOCH_TEKSTY.uciekam, LOCH_TEKSTY.zostaje],
      zamknij: 1,
      onChoose: (i) => { if (i === 0 && this.loch && !this.player.isDead) this.wyjdzZLochu(null, true); },
    });
  }

  /** Down or up a level of the same dungeon (another small map: `…:p<n>`); up = arrive by that level's way down. */
  private przejdzPoziom(n: number, idCel?: string) {
    const loch = this.loch;
    if (!loch || this.travelling) return;
    this.travelling = true;
    const gora = n < loch.plan.poziom;
    const zUkrytego = loch.plan.ukrytyPoziom;
    const cam = this.cameras.main;
    cam.fadeOut(420, 0, 0, 0);
    const id = idCel ?? idPoziomu(this.city.id, n);
    const nazwa = nazwyLochow.get(this.city.id);
    if (nazwa) nazwyLochow.set(id, nazwa);
    this.time.delayedCall(440, () => {
      getMap(id).then((city) => {
        const p = city.loch!;
        let at = p.start;
        const zPiwnicy = !!p.dom && loch.plan.poziom === 0 && p.piwnica;
        // Z jaskini pod domem z powrotem do piwnicy: bohater wychodzi z wyrwy.
        const zJaskini = !!loch.plan.podDomem && !p.podDomem && p.wyrwa;
        if (zJaskini) {
          const s = p.wyrwa!;
          at = [[0, 2], [2, 0], [-2, 0], [0, -2], [1, 1]].map(([dx, dy]) => ({ x: s.x + dx, y: s.y + dy })).find((q) => podloga(p, q.x, q.y)) ?? p.start;
        } else if (zPiwnicy) {
          const s = p.piwnica!;
          for (let dy = 2; dy >= 1; dy--) if (podloga(p, s.x, s.y + dy)) { at = { x: s.x, y: s.y + dy }; break; }
        } else if (gora) {
          const s = zUkrytego && p.ukryte ? p.ukryte : p.zejscie ?? p.ukryte;
          if (s) {
            const pod = s === p.ukryte ? 2 : 3;
            for (let dy = pod; dy >= 1; dy--) if (podloga(p, s.x, s.y + dy)) { at = { x: s.x, y: s.y + dy }; break; }
          }
        }
        session.arrive = { x: (at.x + 0.5) * p.T, y: (at.y + 0.5) * p.T };
        session.hp = this.player.hp;
        this.schodzenieDoLochu = !gora;
        this.game.registry.set('city', city);
        this.scene.stop('ui');
        this.scene.restart();
      }).catch((e: Error) => {
        this.travelling = false;
        cam.fadeIn(300);
        this.toast(`Nie da się przejść: ${e.message}`);
      });
    });
  }

  /** Back on the surface after a defeat underground: the nearest hospital (or here), as after any defeat. */
  private poPorazceWLochu(kara: string) {
    const view = this.rescue;
    if (view) void this.rescueOnSurface(view, kara, true).catch(error => this.rescueError(view, error));
  }

  /** The chest in the farthest chamber: once per 24 h, after its guardian and escort are beaten. */
  private otworzSkrzynieLochu() {
    const loch = this.loch!;
    if (this.city.loch?.tutorial) { if (!this.prolog?.interact()) this.toast(tx('Sprawdź bieżący cel prologu.', 'Check your current prologue objective.')); return; }
    const misja = this.lochMisji();
    const pow = loch.skrzyniaPowod();
    if (pow === 'brak') return;
    if (pow === 'pusta') return this.toast(misja ? tx('Skrzynia jest pusta – to, po co przyszedłeś, już masz.', 'The chest is empty – you already have what you came for.') : LOCH_TEKSTY.skrzyniaPusta, 2200);
    if (pow === 'pilnowana') return this.toast(LOCH_TEKSTY.skrzyniaZamknieta, 2600);
    // No dialog any more (owner, 22 Nov 2026): the chest shakes, bursts open with a sound and its treasure pops out
    // onto the floor in front of it; the hero walks over it (the magnet helps).
    przygotujLup(this);
    // Deeper levels pay more; the hidden level's chest is better still (SKRZYNIA_UKRYTA).
    const pl = loch.plan, U = pl.ukrytyPoziom ? SKRZYNIA_UKRYTA : null;
    const klasa = Math.max(1,pl.klasa ?? pl.poziom);
    const skarb=wyplata({k:kluczSpotkania('skrzynia',this.city.id,'skarb'),kind:pl.rodzaj,
      i:0,ile:1,pietro:klasa,ukryty:!!U},session.exp,()=>0);
    const fp = 1 + POZIOMY_LOCHU.nagrodaNaPoziom * (klasa - 1);
    const N0 = loch.opis.nagroda;
    const N = { ...N0, exp: Math.round(N0.exp * fp * (U?.exp ?? 1)), diament: N0.diament * (U?.diament ?? 1) };
    const monety = luckyCoins(Math.round((N0.monety[0] + Math.floor(skarb.los() * (N0.monety[1] - N0.monety[0] + 1))) * Math.max(fp, balansPietra(klasa).zloto) * (U?.monety ?? 1)));
    const LUP = U ?? SKRZYNIA_LUP;
    const profil = misja ? undefined : profilSkrzyni(klasa, Boolean(pl.ukrytyPoziom));
    session.exp += skarb.suma;
    this.zapisSpotkania();
    session.stats.lochy = (session.stats.lochy ?? 0) + 1;
    loch.otworzSkrzynie(true);
    skrzyniaOtwiera();
    this.cameras.main.shake(160, 0.002);
    const od = loch.wylotSkrzyni, k = loch.skrzynia;
    const wolne = (px: number, py: number) => this.freeFeet(px, py) && !this.city.isBlocked(px, py);
    // In front of the chest (south), in a fan.
    const obok = () => miejsceObok(k.x, k.y + 4, wolne, [Math.PI * 0.12, Math.PI * 0.88], [8, 26]);
    let kolej = 0;
    const opozn = () => 520 + (kolej++) * 85;
    this.lupZwloka = 900;
    for (const n of podzielZloto(monety, 7)) { const at = obok(); this.dropPickup(at.x, at.y, false, n, od, opozn()); }
    for (let i = 0; i < N.mikstura; i++) { const at = obok(); this.upuscRzecz(at.x, at.y, 'mikstura', od, opozn()); }
    if (skarb.los() < N.diament) { const at = obok(); this.upuscRzecz(at.x, at.y, 'diament', od, opozn()); }
    const rodziny = PRZEDMIOTY.filter((p) => p.baza === p.id && ['bron', 'zbroja', 'helm', 'buty'].includes(p.miejsce));
    const jakosc = () => {
      const tab: readonly number[] = profil?.jakosci ?? LUP.jakosci, n = skarb.los() * tab.reduce((a, b) => a + b, 0);
      let sum = 0;
      for (let q = 0; q < tab.length; q++) { sum += tab[q]; if (n < sum) return q; }
      return 4;
    };
    const sprzet: { id:string; x:number; y:number; delay:number }[] = [];
    const przedmiot = () => {
      const r = rodziny[Math.floor(skarb.los() * rodziny.length)];
      if (!r) return;
      const q = jakosc();
      const id = PRZEDMIOTY.find((p) => p.baza === r.id && p.jakosc === q)?.id ?? r.id;
      const at = obok();
      sprzet.push({id,x:at.x,y:at.y,delay:opozn()+150});
    };
    if (skarb.los() < LUP.przedmiot) przedmiot();
    if (skarb.los() < LUP.drugi) przedmiot();
    for (const w of profil?.lup ?? []) if (skarb.los() * 100 < w.szansa) {
      const at = obok();
      this.upuscPrzedmiot(at.x, at.y, w.id, od, opozn() + 150);
    }
    // Consume affix rolls after the regular loot, leaving the seeded chest contents intact.
    for(const drop of sprzet){
      const id=misja?drop.id:mieczZeSkrzyni(drop.id,!!U,klasa,poziomPostaci(session.exp),()=>skarb.los());
      this.upuscPrzedmiot(drop.x,drop.y,id,od,drop.delay);
    }
    this.lupZwloka = 0;
    this.time.delayedCall(700, () => this.floatText(od.x, od.y - 6, `+${N.exp} EXP`, '#ffe08a', 1800));
    this.emitHud();
    // A mission stage's dungeon: what the stage gives lies in the chest; the stage itself is done back on the surface.
    if (misja) {
      const m = this.misjaLochu(misja.id);
      const z = m?.etapy?.[misja.etap];
      (session.questResults[misja.id] ??= { originMap: 'lublin', routeM: 0, choices: {} }).choices[lochKlucz(misja.etap)] = '1';
      if (z?.daje?.length) this.time.delayedCall(1200, () => this.toast(`${LOCH_TEKSTY.misyjna} 📜 ${z.daje!.join(', ')}`, 3600));
    }
    this.time.delayedCall(2500, () => this.save(true));
  }

  /** Down in a mission stage's dungeon (its entrance's mission/stage), or null. */
  private lochMisji() {
    return this.city.loch && czytajIdLochu(this.city.id)?.misja ? lochSesja.misja : null;
  }

  /** This mission dungeon's chest was already opened (the stage waits to be finished on the surface). */
  private lochMisjiOtwarty() {
    const q = lochSesja.misja;
    return !!q && !!session.questResults[q.id]?.choices?.[lochKlucz(q.etap)];
  }

  /** A mission by id, in the player's language (built-in or from the server). */
  private misjaLochu(id: string) {
    return [...MISJE, ...session.extra].find((m) => m.id === id);
  }

  /** Is any enemy close enough to be fighting us? */
  /**
   * Quiet save every ZAPIS_CO_MS outside a fight (report #17: only buildings saved, the menu warned the rest is lost).
   * Not underground, not during a ride or a dialog.
   */
  private zapisAt = 0;
  private cichyZapis(now: number, walczy: boolean) {
    if (!this.zapisAt) { this.zapisAt = now + ZAPIS_CO_MS; return; }
    if (now < this.zapisAt || walczy || this.loch || this.travelling || this.player.isDead || demo.on || this.scene.isPaused()) return;
    this.zapisAt = now + ZAPIS_CO_MS;
    this.keepFog();
    session.tu = this.miejsceZapisu();
    saveNow(this.player.hp).catch(() => {});
  }

  /** Something worth keeping changed on the map screen: the quiet save comes as soon as it may. */
  zapiszWkrotce() {
    this.zapisAt = 1;
  }

  inCombat() {
    if (this.player?.level) return false;
    if (this.scene.isActive('arena')) return true;
    // Pokojowi (warta fortu, spokojny smok) nie walczą – przy nich można wejść na mur, do domu, do pociągu.
    return this.enemies.some((e) => !e.isDead && !e.peaceful && Phaser.Math.Distance.Between(e.x, e.y, this.player.x, this.player.y) < 120);
  }

  /**
   * The new-version bar (update.ts): save here, close the session properly and
   * come back to this very spot after the reload. Returns why not, or null.
   */
  async reloadForUpdate(): Promise<string | null> {
    if (this.nocleg) return tx('Trwa biwak.', 'Camping in progress.');
    // Refreshing in a fight is allowed (owner, 8 Dec 2026).
    if (this.player.isDead || this.leaving || demo.on) return null;
    this.leaving = true;
    this.keepFog();
    try {
      await saveNow(this.player.hp);
      { const tu = this.miejsceZapisu(); keepResume(session.name, tu.m, tu.x, tu.y, tu.level, tu.crossing); }
      await api.logout(session.token);
    } catch {
      // Not saved: the reload still brings the new version, from the last save.
    }
    if (session.name && session.idik) location.hash = new URL(wznowLink(session.name, session.konto)).hash;
    return null;
  }

  /** The broken-graphics reload (errlog.ts watchGraphics): save and come back to this spot, whatever is going on. */
  async saveForReload() {
    if (this.nocleg?.settled) throw new Error('Pending camp save');
    this.interruptCamp();
    if (this.player.isDead || demo.on) return;
    this.leaving = true;
    this.keepFog();
    { const tu = this.miejsceZapisu(); keepResume(session.name, tu.m, tu.x, tu.y, tu.level, tu.crossing); }
    await saveNow(this.player.hp).catch(() => {});
  }

  /**
   * After the demo's dream (src/demo.ts wakeUp): the real character wakes up in front of Targi Lublin behind the
   * blackout; once the view is painted the screen clears, a short word, then the HUD portrait is shown – it holds
   * the character's chest (Kufer). Then the ordinary game, nothing ends after some metres.
   */
  /**
   * The start tutorial (owner, 26 Oct 2026): walking, the blow, talking, then the arrow to the nearest newsboy.
   * For characters that haven't done it yet and are still fresh (a few EXP, a few hundred metres).
   */
  private startSamouczek() {
    this.samouczek?.usun();
    this.samouczek = null;
    this.samouczekCel = null;
    if (session.story.prolog || session.missions[PROLOG_ID]) return;
    if (this.prolog?.goal()) return;
    if (this.nabor?.trwa) return;
    if (this.demoRun || demo.on || session.flagi.samouczek || session.immortal) return;
    if (session.exp >= 100 || (session.stats.m ?? 0) > 800) return;
    this.samouczek = new SamouczekStartu({
      hero: () => ({ x: this.player.x, y: this.player.y }),
      pxNaM: PX_PER_M,
      zajete: () => !this.sys.isActive() || this.scene.isPaused() || this.witam || this.travelling,
      gazeciarz: () => {
        let best: Folk | null = null;
        let bd = Infinity;
        for (const f of this.folk.newsboys()) {
          const d = Phaser.Math.Distance.Between(f.x, f.y, this.player.x, this.player.y);
          if (d < bd) { bd = d; best = f; }
        }
        return best ? { x: best.x, y: best.y, name: best.name } : null;
      },
      prowadz: (c) => {
        this.samouczekCel = c;
        this.emitHud();
      },
      koniec: () => {
        session.flagi.samouczek = 1;
        this.samouczek = null;
        this.samouczekCel = null;
        this.emitHud();
        this.save();
        // Right after the tutorial: the offer of an app icon (once per device).
        this.time.delayedCall(6000, () => this.zaproponujIkone());
      },
    });
    this.events.once('shutdown', () => this.samouczek?.usun());
  }

  /**
   * „📲 Exp-lore na pulpicie?” (owner, 26 Oct 2026): an icon on the phone/computer that opens the game full screen like
   * an app. Once per device, never in the demo, a fight or another window; waits a moment when the screen is busy.
   */
  private zaproponujIkone(proba = 0) {
    if (demo.on || !proponowac() || !this.sys.isActive()) return;
    if (this.scene.isPaused() || document.getElementById('character') || document.getElementById('samouczek')) {
      if (proba < 20) this.time.delayedCall(15000, () => this.zaproponujIkone(proba + 1));
      return;
    }
    zaproponowano();
    this.dialog({
      title: '📲 Exp-lore na pulpicie?',
      text: 'Dodaj grę jako ikonę na telefonie albo komputerze – otworzy się jednym dotknięciem, na pełnym ekranie, bez paska przeglądarki. Twoja postać będzie czekać.',
      buttons: ['📲 Dodaj ikonę', 'Nie teraz'],
      onChoose: (i) => {
        if (i !== 0) return;
        void zainstaluj().then((r) => {
          if (r.ok) this.toast('📲 Gotowe – szukaj ikony Exp-lore na pulpicie.', 3500);
          else if (r.jak) this.dialog({ title: '📲 Ikona Exp-lore', text: r.jak, buttons: ['OK'], onChoose: () => {} });
        });
      },
    });
  }

  private welcome() {
    this.witam = true;
    const reveal = () => {
      if (!this.sys.isActive()) return;
      if (!this.firstViewReady()) { this.time.delayedCall(100, reveal); return; }
      blackout(false, 500);
      this.time.delayedCall(500, () => this.dialog({
        title: DEMO_TEKSTY.pobudkaTytul,
        text: DEMO_TEKSTY.pobudka(session.name),
        buttons: ['Rozejrzę się'],
        // First the difficulty (owner, 19 Oct 2026: „po pobudce każ wybrać poziom”), then the portrait tutorial.
        onChoose: portret,
      }));
    };
    const portret = () => this.time.delayedCall(350, () => {
          // The portrait of whichever HUD is shown (the telescope HUD on the test server has no boiler avatar).
          const sel = teleskop() ? '.tel-portret' : '#hud .hud-av';
          const widac = () => (document.querySelector(sel)?.getBoundingClientRect().width ?? 0) > 0;
          // The hero walks again at once: the tutorial only points, it never holds him (with no portrait on the
          // screen the old version kept him frozen for good – owner, 18 Oct 2026: no joystick after waking up).
          this.witam = false;
          if (!widac()) return;
          let zamknij = () => {};
          const close = pokazGdzieKliknac(sel, DEMO_TEKSTY.portret(session.name, session.konto), () => {
            zamknij();
            (this.scene.get('ui') as unknown as { openCharacter(p?: 'eq'): void }).openCharacter('eq');
          }, () => zamknij()); // a tap anywhere else just closes it – the next touch is the joystick
          // Gone after a while too, so it never blocks the screen.
          const t = this.time.delayedCall(15000, () => zamknij());
          zamknij = () => { close(); t.remove(); };
          this.events.once('shutdown', zamknij);
        });
    this.time.delayedCall(100, reveal);
  }

  /**
   * The difficulty window: after the QR demo (`pierwszy`: free, no way to skip it – Escape keeps the current level)
   * and from the game menu (once a day, checked by the server).
   */
  wyborTrudnosci(pierwszy: boolean, potem?: () => void) {
    const W = WYBOR_TRUDNOSCI;
    const dalej = () => potem?.();
    if (!pierwszy && session.trudnoscDzis) {
      this.dialog({ title: W.tytul, text: W.juzDzis, buttons: ['OK'], onChoose: dalej });
      return;
    }
    const teraz = Math.max(0, TRUDNOSCI.indexOf(session.level));
    // Pose plates in an HTML window (owner, 22 Nov 2026); the world is paused under it.
    const pauza = this.scene.isActive();
    if (pauza) this.scene.pause();
    void oknoTrudnosci({ tekst: pierwszy ? W.poDemo : W.wMenu, teraz, pierwszy }).then((i) => {
      if (pauza) this.scene.resume();
      this.noHurtUntil = this.time.now + 1500;
      if (i < 0 || (i === teraz && !pierwszy)) return dalej();
      void this.ustawTrudnosc(TRUDNOSCI[i].wiek, !session.trudnoscWybrana).then(dalej);
    });
  }

  private async ustawTrudnosc(age: number, pierwszy: boolean) {
    const W = WYBOR_TRUDNOSCI;
    let r: Awaited<ReturnType<typeof api.zmienTrudnosc>> | null = null;
    try { r = await api.zmienTrudnosc(session.token, age, pierwszy); } catch { r = null; }
    if (!r?.ok) {
      if (r?.blad === 'dzis') session.trudnoscDzis = true;
      this.toast(r?.blad === 'dzis' ? W.juzDzis : W.blad, 3000);
      return;
    }
    if (!pierwszy) session.trudnoscDzis = true;
    session.trudnoscWybrana = true;
    const previous = session.level;
    session.age = age;
    session.level = TRUDNOSCI[trudnoscZWieku(age)];
    ustawDomyslneBezPajakow(session.level.wiek <= 6);
    for (const enemy of this.enemies) {
      if (enemy.isDead || enemy.duel || enemy.udzial) continue;
      const before = huntStrength(enemy.huntStars);
      if (enemy.ambient || enemy.lowisko) enemy.huntStars = age === 6 ? 0 : this.city.huntStars(enemy.home.x, enemy.home.y);
      const geography = huntStrength(enemy.huntStars) / before;
      enemy.power = (enemy.power ?? 1) * geography;
      enemy.rescaleLife(session.level.hpWrogow / previous.hpWrogow * geography);
    }
    for (const g of this.farObjects) {
      const star = g as Phaser.GameObjects.Image;
      const place = star.getData('schoolPlace') as CityPlace | undefined;
      if (place) star.setAlpha(star.getData('schoolStar') < this.schoolStars(place) ? 1 : 0);
    }
    // Everything that reads the level at a moment: monsters' pace, hearts (new ones come filled), the view.
    Slime.tempo = session.level.tempo;
    this.appliedLevel = '';
    this.applyLevel();
    this.lastVision = { x: NaN, y: NaN, a: NaN };
    this.wzrokAt = -Infinity;
    this.mglaWidok = { x: NaN, y: NaN, w: 0, at: -Infinity, armaty: 0 };
    this.emitHud();
    this.toast(W.zmieniony(session.level.nazwa), 2500);
  }

  /** "Wyjdź": close the session properly and go back to the start screen. */
  async leave() {
    if (this.leaving || this.nocleg) return;
    this.leaving = true;
    piec.zwroc();
    wynajem.zwrot();
    // The QR demo: out to the ordinary start screen (without the demo link).
    if (demo.on || makieta) {
      location.href = location.origin + sciezkaGry();
      return;
    }
    try {
      await api.logout(session.token);
    } catch {
      // Offline: the server will treat it as an abandoned session.
    }
    this.backToMenu();
  }

  /** `reopen`: show this character right away (the ghost screen after dying). */
  backToMenu(reopen?: { name: string; code: string }) {
    piec.zwroc();
    wynajem.zwrot();
    const game = this.game;
    this.keepFog();
    game.scene.stop('ui');
    game.scene.stop('game');
    // Every session starts in Lublin, at home.
    const lublin = cachedMap('lublin') ?? this.city;
    game.registry.set('city', lublin);
    showMenu(lublin, reopen).then(() => enterWorld(game)).catch((err: Error) => {
      report('map-start', err.message);
      loadingMapError(err.message, () => { letGo(); location.reload(); });
    });
  }

  /** Puts what was explored on this map into the session (saved with the game). */
  keepFog() {
    if (this.loch) return; // a dungeon's fog is never kept (it is made again every visit)
    if (this.city.id === 'lublin') session.fog = this.explored.serialize();
    else {
      session.fogs[this.city.id] = this.explored.serialize();
      session.fogsZmienione.add(this.city.id);
      // Land seen beyond this sector's line is kept by the sector it lies in (map/sektory.ts).
      for (const [id, mgla] of this.explored.zmienioneSasiednie()) {
        session.fogs[id] = mgla;
        session.fogsZmienione.add(id);
      }
    }
  }

  /**
   * In a party the server rolls the blow from the last save. A new essence, another weapon, a repair or a weapon that has
   * just broken must reach it at once, also in a fight and underground, where the quiet save never comes.
   */
  private zapiszSprzetDruzyny(now: number) {
    if (!this.surface?.wDruzynie || demo.on || this.travelling || this.player.isDead || now < this.sprzetOd) return;
    const teraz = session.token + sprzetDoWalki();
    if (teraz === sprzetZapisany) return;
    sprzetZapisany = teraz;
    this.sprzetOd = now + 1000;
    this.keepFog();
    if (live()) session.tu = this.miejsceZapisu();
    saveNow(this.player.hp).then((ok) => { if (!ok) throw new Error('save'); })
      .catch(() => { sprzetZapisany = ''; this.sprzetOd = this.time.now + 5000; });
  }
  private sprzetOd = 0;

  private save(quiet = false) {
    if (this.nocleg?.settled) return;
    this.keepFog();
    // New controls test (walka/live.ts, point 7): every save keeps the hero's spot; the next login starts there.
    if (live() && !this.player.isDead) session.tu = this.miejsceZapisu();
    saveNow(this.player.hp)
      // The demo saves nothing (offline.demo), so it says nothing either.
      .then(() => { if (!demo.on && !quiet) this.toast('Gra zapisana'); })
      .catch((e: Error) => this.toast(tx('Nie udało się zapisać. ', 'Could not save. ') + e.message));
  }

  // ------------------------------------------------------------------ missions

  private refreshMarkers() {
    for (const rm of this.missions) {
      const img = this.markers.get(rm.m.id);
      if (!img) continue;
      const st = missionState(rm.m);
      img.setTexture(TEX.marker);
      img.setAlpha(st === 'active' ? 0.5 : 1);
      // A mission whose requirements aren't met yet stays hidden (mission chains, admin panel), and a
      // finished one leaves no mark: the place or person there is just itself again (owner, 7 Oct 2026).
      img.setVisible(missionAvailable(rm.m) && st !== 'done');
    }
  }

  private startMissionGoal(rm: ResolvedMission) {
    const z = zadanieOf(rm.m);
    if (z.typ === 'pokonaj' && rm.target) {
      this.enemies.filter((e) => e.missionId === rm.m.id).forEach((e) => e.destroy());
      this.enemies = this.enemies.filter((e) => e.missionId !== rm.m.id);
      // A wanted villain hides somewhere around the spot, not right on it.
      this.spawnGroup(rm.target, z.ile ?? 3, rm.m.id, z.wrog ?? 'glut', z.szukaj ? SEARCH_RADIUS : 40);
    }
  }

  private stuckCheckAt = 0;

  /**
   * Standing inside a wall (the map data changed under an old start point, a
   * hotel door drawn inside its building…): step out to the nearest street.
   */
  private pinPos = { x: 0, y: 0, n: 0 };

  /**
   * A tight lane the hero walked into at an odd angle can leave him on a spot from which almost no direction is free.
   * Pushing for ~0.5 s without moving there: put him on the nearest roomy spot (worek, point 8: in → out).
   */
  private zakleszczony(p: Player, fy: number) {
    const pr = this.pinPos;
    const pcha = Math.hypot(p.vel.x, p.vel.y) > 1;
    const stoi = Math.hypot(p.x - pr.x, p.y - pr.y) < 0.3;
    pr.x = p.x; pr.y = p.y;
    pr.n = pcha && stoi ? pr.n + 1 : 0;
    if (pr.n < 1) return false;
    const wolnych = (x: number, y: number) => {
      let n = 0;
      for (let k = 0; k < 8; k++) if (this.freeFeet(x + Math.cos(k * Math.PI / 4), y + Math.sin(k * Math.PI / 4))) n++;
      return n;
    };
    if (wolnych(p.x, fy) >= 3) { pr.n = 0; return false; }
    for (let r = 1; r <= 8; r += 0.5) {
      for (let k = 0; k < 16; k++) {
        const x = p.x + Math.cos(k * Math.PI / 8) * r, y = fy + Math.sin(k * Math.PI / 8) * r;
        if (this.freeFeet(x, y) && wolnych(x, y) >= 6) { p.setPosition(x, y - FEET.dy); pr.n = 0; return true; }
      }
    }
    return false;
  }

  private unstickHero(now: number) {
    if (this.player.level || now < this.stuckCheckAt) return;
    this.stuckCheckAt = now + 500;
    const p = this.player;
    const fy = p.y + FEET.dy;
    const box = { x0: p.x - 40, y0: fy - 40, x1: p.x + 40, y1: fy + 40 };
    if ((this.city.waterDepth(p.x,fy) || this.city.waterfalls.some(f=>Math.hypot(p.x-f.x,fy-f.y)<20*PX_PER_M)) && this.city.heroFree(p.x,fy,FEET.hw,FEET.hh)) return;
    if (this.city.ready(box) && this.zakleszczony(p, fy)) return;
    if (!this.city.ready(box) || this.city.heroFree(p.x, fy, FEET.hw, FEET.hh)) return;
    const q = this.city.freeNear(p.x, fy);
    if (!this.city.isFree(q.x, q.y, FEET.hw, FEET.hh)) return;
    p.setPosition(q.x, q.y - FEET.dy);
    this.toast('Wychodzisz na ulicę.', 1500);
  }

  /** A city board at (x, y): its foot within r map px (the board is drawn above its foot, so a tap on it counts too). */
  tablicaAt(x: number, y: number) {
    const q = this.kameraTerenu?.quarter ?? 0;
    return this.city.tablice.find(t => {
      if (Math.abs(t.x-x)>30 || Math.abs(t.y-y)>30) return false;
      const p = obrotOsi(x-t.x,y-t.y,q);
      return Math.abs(p.x)<13 && p.y>-28 && p.y<5 && pointInPolygon(this.vision,t.x,t.y);
    });
  }

  /** A city board the hero stands by (AKCJA/E, the HUD's hand lights up). */
  private tablicaPrzy() {
    const x = this.player.x, y = this.player.y + FEET.dy;
    return this.city.tablice.find((t) => Math.hypot(t.x - x, (t.y - y) * 1.3) < 26);
  }

  /** What a city board shows (ui/tablicaMiasta.ts): the city's plan, the hero, the stations and the cannons. */
  tablicaHost(t?: { x: number; y: number; plan?: PlanMiasta; miasto?: string }): TablicaHost | null {
    const plan = t?.plan ?? this.city.plan;
    if (!plan) return null;
    const punkty: PunktTablicy[] = [];
    for (const p of this.city.places)
      if (p.kind === 'station' && !p.id.includes('#'))
        punkty.push({ nazwa: p.name, x: p.door.x, y: p.door.y, rodzaj: /autobus/i.test(p.name) ? 'autobus' : 'kolej', adres: p.building?.addresses[0] });
    for (const a of this.artillery?.naPlanie() ?? []) punkty.push({ nazwa: a.nazwa, x: a.x, y: a.y, rodzaj: a.metro ? 'metro' : 'armata' });
    const blisko = (x: number, y: number) => {
      if (!droga) return false;
      const q = this.city.fromLatLon(droga.lat, droga.lon);
      return Math.hypot(q.x - x, q.y - y) < 20;
    };
    return {
      plan, miasto: t?.miasto ?? mapName(this.city.id), hero: { x: this.player.x, y: this.player.y }, punkty,
      adres: (x, y) => this.city.nearestAddress(x, y, 150) ?? this.whereIs(x, y),
      prowadzi: blisko,
      prowadz: (p) => this.prowadzDo(p && p.rodzaj !== 'ty' ? { nazwa: p.nazwa, ...this.city.toLatLon(p.x, p.y), rodzaj: p.rodzaj, km: 0 } : null),
      board: t ? kluczTablicy(this.city,t) : undefined,
      kartka: t ? this.kartkaNaTablicy(t) : undefined,
    };
  }

  /**
   * Today's note on a city board (owner, 2 Nov 2026: one note per board per day, made when the board is opened):
   * the generator (src/tablice/kartki.ts) runs here; taking it starts the job like a temple's random job and marks
   * the board used until tomorrow (`session.daily['tablica:<board>']`).
   */
  private kartkaNaTablicy(t: { x: number; y: number }, wymus?: RodzajZlecenia): KartkaNaTablicy | undefined {
    if (demo.on || this.city.loch) return undefined;
    const dzien = today();
    const klucz = kluczTablicy(this.city, t);
    const dk = `tablica:${klucz}`;
    for (const k of Object.keys(session.daily)) if (k.startsWith('tablica:') && session.daily[k].d !== dzien) delete session.daily[k];
    const k = kartkaTablicy(this.city, t, dzien, wymus);
    if (!k) return undefined;
    const m = session.gen[k.misja.id] ?? k.misja;
    if (session.daily[dk]?.d === dzien) return { rodzaj: k.rodzaj, tytul: m.tytul, tresc: m.opis, zleca: k.zlecaNazwa, stan: 'wzieta', przyjmij: () => {} };
    return {
      rodzaj: k.rodzaj, tytul: m.tytul, tresc: m.opis, zleca: k.zlecaNazwa, stan: 'nowa',
      przyjmij: () => {
        if (session.daily[dk]?.d === dzien) return;
        session.daily[dk] = { d: dzien, n: 1, a: 1 };
        const door = { ...k.zleca.door, building: k.zleca.building ?? undefined };
        const rm: ResolvedMission = { m, door, target: null };
        setMissionState(m, 'active');
        session.etap[m.id] = 0;
        session.gen[m.id] = m;
        rm.target = stageTarget(this.city, m, door);
        this.addMission(rm, false); // active: also spawns its monsters
        this.refreshMarkers();
        this.emitHud();
        void this.save();
        this.etapy.begin(rm);
        this.toast(tx(`📌 Przyjęto: ${m.tytul}`, `📌 Accepted: ${m.tytul}`), 2500);
        this.odswiezTablice(t);
      },
    };
  }

  /** Boards' pictures by spot: a note pinned on them while it can still be taken today. */
  private obrazyTablic = new Map<string, Phaser.GameObjects.Image>();
  private stanTablic = new WeakMap<Phaser.GameObjects.Image, { note:boolean; q:number; next:number; os?:number }>();
  private odswiezTablice(t: { x: number; y: number }) {
    const img = this.obrazyTablic.get(kluczTablicy(this.city, t));
    const state = img && this.stanTablic.get(img);
    if (state) { state.note = this.tablicaZKartka(t); state.next = 0; }
  }
  /** Is there (probably) a note left on this board today – not taken yet? (Checked cheaply, without the generator.) */
  private tablicaZKartka(t: { x: number; y: number }) {
    return !demo.on && session.daily[`tablica:${kluczTablicy(this.city, t)}`]?.d !== today();
  }

  /** Opens a city board's map (ui/tablicaMiasta.ts) – the world sleeps meanwhile, like the map screen. */
  private otworzTablice(t: { x: number; y: number; plan?: PlanMiasta; miasto?: string }, pomin = false) {
    if (!pomin && this.sprawa?.tablica) {
      this.dialog({ title: tx('Tablica', 'Noticeboard'), text: tx('Wiadomość z pompowni.', 'News from the pump house.'),
        buttons: [tx('Dwa kotły','Two boilers'), tx('Inne ogłoszenia','Other notices'), tx('Zamknij','Close')], zamknij: 2,
        onChoose: i => { if (!i) this.sprawa?.pokazTablice(); else if (i === 1) this.otworzTablice(t, true); } });
      return;
    }
    if (!pomin && this.sprawa?.ogloszenie) {
      this.dialog({ title: tx('Tablica', 'Noticeboard'), text: tx('Piekarka zgłasza zaginięcie smoka.', 'The baker reports a missing dragon.'),
        buttons: [tx('Zguba piekarki','The missing dragon'), tx('Inne ogłoszenia','Other notices'), tx('Zamknij','Close')], zamknij: 2,
        onChoose: i => { if (!i) this.sprawa?.przywroc(); else if (i === 1) this.otworzTablice(t, true); } });
      return;
    }
    if (!t.plan && !this.city.plan) return;
    (this.scene.get('ui') as unknown as { openTablica(t: { x: number; y: number }): void }).openTablica(t);
  }

  /** The near pass chooses the texture once the road and surface have loaded. */
  private postawTablice(t: { x: number; y: number }) {
    const img = this.add.image(t.x,t.y,'__DEFAULT').setOrigin(.5,58/72).setScale(.45).setDepth(t.y);
    this.obrazyTablic.set(kluczTablicy(this.city, t), img);
    this.stanTablic.set(img, {note:this.tablicaZKartka(t), q:-1, next:0});
    this.farObjects.dodaj([img]);
  }

  /** Cannons that already got their board (per map: station id). */
  private tabliceArmatOd = 0;

  /**
   * A city board by every cannon – the pinball „metro” (owner, 2 Nov 2026: „stawiaj je też przy każdej armacie”):
   * once the cannon's real spot is known and the ground around it is loaded, a board goes up on free ground 14–30 m
   * from it, south side first (in front of the cannon as the camera sees it). It shows the town's plan: Lublin's
   * own, else the plan worked out for the town the hero is in (none yet = try again later).
   */
  private tabliceArmat(now: number) {
    if (now < this.tabliceArmatOd || !this.artillery || this.city.loch || demo.on) return;
    this.tabliceArmatOd = now + 2000;
    const plan = this.city.plan ?? this.planMiastaTeraz();
    if (!plan) return;
    const M = PX_PER_M;
    const r = TABLICE_SWIAT.stawiajM * M;
    for (const a of this.artillery.naPlanie()) {
      const key = `${this.city.id}|${a.id}`;
      if (!a.pewne || ARMATY_Z_TABLICA.has(key) || Math.abs(a.x - this.player.x) > r || Math.abs(a.y - this.player.y) > r) continue;
      if (!this.city.ready({ x0: a.x - 80, y0: a.y - 80, x1: a.x + 80, y1: a.y + 80 })) continue;
      ARMATY_Z_TABLICA.add(key);
      let q: { x: number; y: number } | null = null;
      // South first (in front of the cannon), then round it.
      for (const odM of [14, 18, 23, 30]) {
        for (const kat of [90, 60, 120, 30, 150, 0, 180, 210, 330, 240, 300, 270]) {
          const x = a.x + Math.cos((kat * Math.PI) / 180) * odM * M, y = a.y + Math.sin((kat * Math.PI) / 180) * odM * M;
          if (boardSpace(this.city, Math.round(x), Math.round(y))) { q = { x: Math.round(x), y: Math.round(y) }; break; }
        }
        if (q) break;
      }
      if (!q || tablicaBlisko(this.city, q.x, q.y, 6)) continue;
      const t = { ...q, plan, miasto: this.city.plan ? mapName(this.city.id) : this.miastoTablic ? tx(this.miastoTablic.pl, this.miastoTablic.en) : mapName(this.city.id) };
      this.city.tablice.push(t);
      this.postawTablice(t);
    }
  }

  /** The board plan of the town the hero is in on a non-Lublin map (once worked out), else null. */
  private planMiastaTeraz() {
    const m = this.miastoTablic;
    return m ? PLANY_TABLIC.get(`${this.city.id}|${m.id}`)?.gotowy?.plan ?? null : null;
  }

  /** The town the hero is in (towns of the whole world, src/tablice/swiatowe.ts) and when to look again. */
  private miastoTablic: MiastoTablic | null = null;
  private szukajMiastaOd = 0;
  private tabliceOd = 0;

  /**
   * City boards outside Lublin (owner, 2 Nov 2026: „dla każdego miasta świata”): in a town of ≥ 15 000 people its
   * board map is worked out from the world map's low-zoom tiles (once per town and map), and boards go up by its
   * ways out and main crossings as soon as the ground there is loaded.
   */
  private tabliceSwiata(now: number) {
    if (now < this.tabliceOd || this.city.id === 'lublin' || this.city.loch || demo.on) return;
    this.tabliceOd = now + 1500;
    const ll = this.city.toLatLon(this.player.x, this.player.y);
    const m = this.miastoTablic;
    const daleko = !m || Math.hypot((ll.lat - m.lat) * 111_132, (ll.lon - m.lon) * 111_320 * Math.cos((ll.lat * Math.PI) / 180)) > m.r * 1.5;
    if (daleko && now >= this.szukajMiastaOd) {
      this.szukajMiastaOd = now + 8000;
      const city = this.city;
      void miastoPrzy(ll).then((t) => { if (city === this.city) this.miastoTablic = t; }).catch(() => {});
    }
    if (!m) return;
    const key = `${this.city.id}|${m.id}`;
    let p = PLANY_TABLIC.get(key);
    if (!p) {
      p = { gotowy: null, postawione: new Set() };
      PLANY_TABLIC.set(key, p);
      const wpis = p, city = this.city;
      void planMiasta(city, m).then((r) => (wpis.gotowy = r)).catch(() => PLANY_TABLIC.delete(key));
    }
    if (!p.gotowy) return;
    const { plan, spoty } = p.gotowy;
    const r = TABLICE_SWIAT.stawiajM * PX_PER_M;
    spoty.forEach((sp, i) => {
      if (p.postawione.has(i) || Math.abs(sp.x - this.player.x) > r || Math.abs(sp.y - this.player.y) > r) return;
      if (!this.city.ready({ x0: sp.x - 90, y0: sp.y - 90, x1: sp.x + 90, y1: sp.y + 90 })) return;
      p.postawione.add(i);
      const q = wolneMiejsce(this.city, sp);
      if (!q || tablicaBlisko(this.city, q.x, q.y)) return;
      const t = { ...q, plan, miasto: tx(m.pl, m.en) };
      this.city.tablice.push(t);
      this.postawTablice(t);
    });
  }

  /** Mountain peaks (world maps): their names on the map, and a cheer on reaching the top. */
  private peaksShown = 0;
  private peaksClimbed = new Set<string>();
  private updatePeaks() {
    const list = this.city.peaks;
    for (; this.peaksShown < list.length; this.peaksShown++) {
      const k = list[this.peaksShown];
      const ll = this.city.toLatLon(k.x, k.y);
      this.add.image(k.x, k.y, peakTexture(this, krajWPunkcie(ll.lat, ll.lon))).setDepth(900_000);
      this.add.text(k.x, k.y - 7, `${k.name}\n${k.ele} m`, { fontFamily: 'Jersey Exp, sans-serif', fontSize: '7px', color: '#fff8e0', stroke: '#2a2430', strokeThickness: 3, align: 'center', resolution: 4 }).setOrigin(0.5, 1).setDepth(900_000);
    }
    const r = PEAK_REACH_M * PX_PER_M;
    for (const k of list) {
      if (Math.abs(k.x - this.player.x) > r || Math.abs(k.y - this.player.y) > r) continue;
      const key = `${k.name}:${Math.round(k.x)}`;
      if (this.peaksClimbed.has(key)) continue;
      this.peaksClimbed.add(key);
      this.toast(`⛰ ${k.name} – ${k.ele} m n.p.m.\nJesteś na szczycie!`, 5000);
    }
  }

  /** Wonders of the world (content/cudaSwiata.ts): coming near one is an achievement of its own, once per character. */
  private cudaAt = 0;
  /** Widok spod wodospadu liczy się w tle; bohater stoi wtedy tyłem do nas, zwrócony ku wodzie. */
  private widokWToku?: () => void;
  private widokOd = 0;

  /** Cud, przy którym stoi bohater i który ma widok; `nowyCud` = właśnie zdobyty, widok jeszcze się nie pokazał. */
  private cudTu?: string;
  private nowyCud?: string;

  /** Pierwsze dojście: chwila spokoju i kamera sama pokazuje całe miejsce. Potem AKCJA „Popatrz” albo Księga wspomnień. */
  private pierwszyWidok(now: number) {
    const w = this.wielkieWodospady?.panorama?.id, id = w ?? (this.nowyCud === this.cudTu && this.nowyCud && !stopaWodospadu(this.nowyCud) ? this.nowyCud : undefined);
    if (this.widokWToku) { this.widokOd = 0; return; }
    if (!id || this.inCombat() || this.player.vel.lengthSq() > 1 || this.travelling || this.witam || this.nocleg) { this.widokOd = 0; this.kadrCudu = undefined; return; }
    if (!this.widokOd) { this.widokOd = now; return; }
    if (now - this.widokOd < 900) return;
    // Najpierw sam świat: kamera odjeżdża z miejsca, w którym stoi bohater, i pokazuje całą budowlę. Potem widok od jego strony.
    if (!w && now - this.widokOd < 12000 && this.cudaWTerenie?.wczytuje(this.player.x, this.player.y, id)) return;
    const stoi = w ? null : this.cudaWTerenie?.przyBohaterze(this.player.x, this.player.y, id);
    if (stoi) {
      const [a, b, c, d] = stoi.kadr, p = this.player;
      this.kadrCudu = { x0: Math.min(a, p.x - 20), y0: Math.min(b, p.y - 40), x1: Math.max(a + c, p.x + 20), y1: Math.max(b + d, p.y + 20) };
      if (now - this.widokOd < 5200 || (Math.abs(this.cameras.main.zoomX - this.kadrZoom) > 0.12 && now - this.widokOd < 11000)) return;
    } else if (now - this.widokOd < 1600) return;
    this.widokOd = Infinity;
    if (w) try { if (localStorage.getItem(`exp-widok:${w}`)) return; localStorage.setItem(`exp-widok:${w}`, '1'); } catch { return; }
    this.nowyCud = undefined;
    this.popatrz(id);
  }

  /** „Popatrz” na cud świata (src/ui/widokCudu.ts): świat zasypia, kamera odjeżdża na cały widok. */
  popatrz(id: string) {
    if (this.widokWToku || this.inCombat() || this.player.isDead) return;
    // Od której strony patrzy (0 = z południa, dalej co 45° ku wschodowi): zostaje w Księdze wspomnień.
    const s = this.cudaWTerenie?.przyBohaterze(this.player.x, this.player.y, id);
    if (s) { const k = ((Math.round(Math.atan2(this.player.x - s.x, this.player.y - s.y) / (Math.PI / 4)) % 8) + 8) % 8; if (session.flagi[`cud-strona:${id}`] !== k) { session.flagi[`cud-strona:${id}`] = k; this.zapiszWkrotce(); } }
    const p = this.player;
    p.vel.set(0, 0); p.facing.set(0, -1);
    const koniec = () => { this.widokWToku = undefined; this.kadrCudu = undefined; };
    let porzuc = () => {};
    this.widokWToku = () => { porzuc(); koniec(); };
    this.events.once('shutdown', () => this.widokWToku?.());
    // Chwila, żeby bohater zdążył się odwrócić ku temu, na co patrzy.
    this.time.delayedCall(350, () => {
      if (!this.widokWToku) return;
      void import('../ui/widokCudu').then(({ przygotujWidokCudu }) => {
        if (!this.widokWToku) return;
        porzuc = przygotujWidokCudu(id, strojPostaci(session.look, session.name, gear.equip), Math.max(0.2, this.fogView.daylight), session.flagi[`cud-strona:${id}`] ?? 0, (w) => {
          if (!w) return koniec();
          if (!this.widokWToku || this.inCombat() || p.isDead || !this.scene.isActive()) { w.porzuc(); return koniec(); }
          (this.scene.get('ui') as import('./UIScene').UIScene).openWidok(w);
          koniec();
        });
      }).catch(koniec);
    });
  }

  private updateCuda(now: number) {
    if (now < this.cudaAt) return;
    this.cudaAt = now + 1000;
    const tu = this.gdzieJestem();
    if (!tu || this.player.isDead || this.travelling) return;
    // Wielki Mur ciągnie się kilometrami: liczy się dojście do niego w dowolnym miejscu, nie do jednego punktu.
    const przy = cudaPrzy(tu.lat, tu.lon).filter((c) => (this.cudaWTerenie?.doLinii(this.player.x, this.player.y, c.id) ?? 0) < 60 * PX_PER_M);
    this.cudTu = przy.filter((c) => !stopaWodospadu(c.id) && (c.id in WIELKIE_WODOSPADY || WIDOKI_TERENU.has(c.id))).map((c) => ({ c, m: odlegloscCudu(tu.lat, tu.lon, c.lat, c.lon) })).sort((a, b) => a.m - b.m)[0]?.c.id;
    if (this.nowyCud && this.nowyCud !== this.cudTu) this.nowyCud = undefined;
    for (const c of przy) {
      if (zdobyty(session.flagi, c.id)) continue;
      session.flagi[flagaCudu(c.id)] = Math.floor(Date.now() / 86_400_000);
      // Nagroda: samo doświadczenie. Serwer liczy je z nowych flag `cud:` (docs/sql/cuda_dzungla_156.sql).
      session.exp += inneExp(CUDA_EXP);
      this.emitHud();
      if (c.id === this.cudTu) this.nowyCud = c.id;
      this.toast(`🌍 ${tx('Cud świata zdobyty', 'Wonder of the world reached')}: ${nazwaCudu(c)}! +${CUDA_EXP} EXP\n${tr(c.opis)}`, 7000);
      this.zapiszWkrotce();
    }
  }

  /** Talk bubbles over characters with a riddle, a request or a challenge. */
  private updateBubbles() {
    const spots: { x: number; y: number }[] = [...this.fixed.important()];
    const w = this.story.wizardSpot();
    if (w) spots.push(w);
    if (!this.challenge) for (const n of this.training.visibleNpcs()) spots.push(n);
    // Whoever is waiting for their stolen thing.
    const fq = this.folkQuest?.folk;
    if (fq?.sprite?.visible) spots.push(fq);
    const blink = 0.55 + 0.45 * Math.sin(this.time.now / 180);
    spots.forEach((p, i) => {
      const b = (this.bubbles[i] ??= this.add.image(0, 0, TEX.talkBubble).setDepth(1_150_000));
      b.setPosition(Math.round(p.x + 6 * SKALA_POSTACI), Math.round(p.y - 20 * SKALA_POSTACI)).setAlpha(blink).setVisible(true);
    });
    for (let i = spots.length; i < this.bubbles.length; i++) this.bubbles[i].setVisible(false);
  }

  /**
   * A building door a swing lands on (or the hero stands at): a shop, school,
   * church, mission building… Buildings open with a swing, not by walking in.
   */
  private openDoorAt(x: number, y: number, standing = false, skipProlog = false): boolean {
    const chief = this.city.places.find(p => p.kind === 'police' && Math.hypot(p.door.x-x,p.door.y-y) < DOOR_RADIUS);
    if (!skipProlog && chief && this.prolog?.offerChief(() => this.openDoorAt(x,y,standing,true))) return true;
    if (!skipProlog && chief && this.nabor?.drzwiPosterunku(chief, () => this.openDoorAt(x,y,standing,true))) return true;
    const fx = x;
    const fy = y;
    let id: string | null = null;
    let open: (() => void) | null = null;
    let savePoint = true;
    // Several missions can share a door (mission chains): the one finished last waits behind the
    // one that matters now – ready to hand in, in progress, new – and hidden ones don't open at all.
    const rank = (rm: ResolvedMission) => ({ goal: 0, active: 1, new: 2, done: 3 })[missionState(rm.m)];
    // A finished mission only answers a swing aimed at its door (a short thanks), never the hero just
    // standing there, so it doesn't catch every swing nearby.
    const atDoor = this.missions
      .filter((rm) => missionAvailable(rm.m) && Phaser.Math.Distance.Between(rm.door.x, rm.door.y, fx, fy) < DOOR_RADIUS)
      .filter((rm) => !(standing && missionState(rm.m) === 'done'))
      .sort((a, b) => rank(a) - rank(b));
    // A place at the same door (station, hotel, church, shop…) must stay reachable: a finished mission
    // gives way to it, an open one gets a button for it in its dialog.
    const placeAt = (q: { x: number; y: number }) => this.city.places.find((p) => Math.abs(p.door.x - q.x) < DOOR_RADIUS && Math.abs(p.door.y - q.y) < DOOR_RADIUS && Phaser.Math.Distance.Between(p.door.x, p.door.y, q.x, q.y) < DOOR_RADIUS);
    const rm = atDoor[0];
    const shared = rm ? placeAt(rm.door) : undefined;
    if (rm && !(shared && missionState(rm.m) === 'done')) {
      id = rm.m.id;
      if (missionState(rm.m) === 'done') savePoint = false;
      // A mission taken at a church/school keeps its door, but asking about the shadows must stay possible there (report 58).
      const host = shared && STORY_PLACES.has(shared.kind) ? shared : undefined;
      open = () => {
        this.doorPlace = shared ?? null;
        const available = atDoor.filter(q => missionState(q.m) !== 'done');
        this.withStoryPlace(host, () => available.length > 1 ? this.dialog({
          title: shared?.name ?? tx('Sprawy w okolicy','Nearby quests'),
          text: tx('Wybierz sprawę, o której chcesz porozmawiać.','Choose which quest you would like to discuss.'),
          buttons:[...available.map(q=>q.m.tytul),tx('Później','Later')],
          onChoose:i=>{if(available[i])this.openMissionDialog(available[i]);},
        }) : this.openMissionDialog(rm));
        this.doorPlace = null;
      };
    }
    if (!id && !placeAt({ x: fx, y: fy })) {
      // A chain mission waiting only for a higher level: the giver says when to come back.
      const locked = this.missions.find((r) => levelLock(r.m) && Phaser.Math.Distance.Between(r.door.x, r.door.y, fx, fy) < DOOR_RADIUS);
      if (locked) {
        id = locked.m.id;
        savePoint = false;
        open = () => this.dialog({ title: locked.m.tytul, text: `Wróć, gdy nabierzesz krzepy (poziom ${levelLock(locked.m)}).`, buttons: ['Dobrze'], onChoose: () => {} });
      }
    }
    if (!id) {
      for (const p of this.city.places) {
        if (Math.abs(p.door.x - fx) > DOOR_RADIUS || Math.abs(p.door.y - fy) > DOOR_RADIUS) continue;
        if (Phaser.Math.Distance.Between(p.door.x, p.door.y, fx, fy) < DOOR_RADIUS) {
          id = p.id;
          open = () => this.openPlace(p, false, skipProlog);
          savePoint = p.kind !== 'hotel'; // the hotel saves itself, with its spot
        }
      }
    }
    if (!open) return false;
    if (savePoint) this.save(); // entering a building is a save point
    // The dialog's portrait: the place's sign, else a mission giver standing at the door.
    const rp = placeAt({ x: fx, y: fy });
    if (rp) this.rozmowcaMiejsca(rp);
    else this.zapamietajRozmowce(fx, fy);
    open();
    return true;
  }

  private async refreshCityMissions(epoch: number) {
    if (epoch !== this.cityQuestEpoch || this.cityQuestPlanning) return;
    this.cityQuestPlanning = true;
    const city = this.city;
    try {
      const offers = await planCityQuests(city, this.player, mapName(city.id).startsWith('w:') ? tx('mieście startu','the starting city') : mapName(city.id), session.missions, { ...session.gen, ...Object.fromEntries(this.missions.filter(r => r.m.scenariusz).map(r => [r.m.id,r.m])) });
      if (epoch !== this.cityQuestEpoch || city !== this.city) return;
      for (const m of offers) {
        if (this.missions.some(r => r.m.id === m.id) || missionState(m) !== 'new' || session.gen[m.id]) continue;
        const door = resolvePlace(city, m.scenariusz!.anchors[0]);
        if (door) this.addMission({m, door, target:stageTarget(city,m,door)}, false);
      }
      this.refreshMarkers();
      this.emitHud();
    } catch (error) { report('city-quests', error instanceof Error ? error.message : String(error)); }
    finally { if (epoch === this.cityQuestEpoch) this.cityQuestPlanning = false; }
  }

  /** Adds a mission to the game: gold "!" over its door, goal enemies. */
  private addMission(rm: ResolvedMission, highlight: boolean) {
    if (isWithdrawnCityQuest(rm.m.id)) return;
    this.missions.push(rm);
    if (highlight && rm.door.building && missionState(rm.m) !== 'done') this.mapView.highlight.set(rm.door.building, { roof: '#e8b923', wall: '#f3e2a0' });
    // Above the fog: mission doors are always shown.
    const img = this.add.image(rm.door.x, rm.door.y - 14, TEX.marker).setDepth(1_100_000);
    this.tweens.add({ targets: img, y: img.y - 4, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.markers.set(rm.m.id, img);
    if (missionState(rm.m) === 'active') this.startMissionGoal(rm);
  }

  /** A finished mission's building loses its gold roof: back to its place's own look, or plain. */
  private plainAgain(id: string) {
    const b = this.missions.find((r) => r.m.id === id)?.door.building;
    if (!b || !this.mapView.highlight.has(b)) return;
    // Another open mission at the same building keeps it gold.
    if (this.missions.some((r) => r.m.id !== id && r.door.building === b && missionAvailable(r.m) && missionState(r.m) !== 'done')) return;
    this.mapView.highlight.delete(b);
    const p = this.city.places.find((q) => q.building === b);
    if (p) this.mapView.highlight.set(b, { roof: PLACE_LOOK[p.kind].roof, wall: PLACE_LOOK[p.kind].wall });
    const rm = this.missions.find((r) => r.m.id === id)!;
    this.mapView.redrawAround(rm.door.x, rm.door.y);
  }

  private openPlace(p: CityPlace, venueChosen = false, skipProlog = false) {
    if (!skipProlog && p.kind === 'police' && this.prolog?.offerChief(() => this.openPlace(p, venueChosen, true))) return;
    if (!skipProlog && p.kind === 'police' && this.nabor?.drzwiPosterunku(p, () => this.openPlace(p, venueChosen, true))) return;
    if (!skipProlog && p.kind === 'police' && this.wyborProfesji(() => this.openPlace(p, venueChosen, true))) return;
    if (!venueChosen) {
      const shared = this.city.places.filter(q => Math.hypot(q.door.x - p.door.x, q.door.y - p.door.y) < 1);
      if (shared.length > 1 && shared.some(q => q.kind === 'maker' || q.kind === 'workshop' || q.kind === 'shop' || q.kind === 'gear')) {
        this.dialog({ title: tx('Miejsca przy tym wejściu', 'Places at this entrance'), text: tx('Dokąd chcesz wejść?', 'Where do you want to go?'),
          buttons: [...shared.map(q => q.name), tx('Wyjdź', 'Leave')],
          onChoose: i => { if (shared[i]) this.openPlace(shared[i], true); } });
        return;
      }
    }
    // Schools, churches and universities: the story question joins their dialog.
    this.withStoryPlace(STORY_PLACES.has(p.kind) ? p : undefined, () => this.openPlaceInner(p));
  }

  /** Runs `open` with `p` as the place whose dialog gets "ask about the shadows" (see dialog()). */
  private withStoryPlace(p: CityPlace | undefined, open: () => void) {
    if (!p) return open();
    this.storyPlace = p;
    try {
      open();
    } finally {
      this.storyPlace = null;
    }
  }

  private openPlaceInner(p: CityPlace) {
    if (p.kind === 'university') {
      return this.openSchool(p);
    }
    if (p.kind === 'shop' || p.kind === 'merchant') return this.openShop(p);
    if (p.kind === 'station') return this.openCoach(p);
    if (p.kind === 'port') return this.openPort(p);
    if (p.kind === 'hotel') return this.openHotel(p);
    if (p.kind === 'bank') return void this.openBank(p);
    if (przedszkole(p)) return this.openPreschool(p);
    if (p.kind === 'school') return this.openSchool(p);
    if (p.kind === 'hospital') return this.openHospital(p);
    if (p.kind === 'library') return this.openLibrary(p);
    if (p.kind === 'alchemist') return this.openAlchemist(p);
    if (p.kind === 'camp') return this.openCamp(p);
    if (p.kind === 'gear') return this.openGearShop(p);
    if (p.kind === 'maker') return this.openProducer(p);
    if (p.kind === 'workshop') return this.openWorkshop(p);
    // Church, office, police: a random mission.
    const known = this.missions.find((rm) => rm.m.placeId === p.id && (rm.m.id.endsWith(`-${session.nonce}`) || session.gen[rm.m.id]));
    if (known) return this.openMissionDialog(known);
    const m = missionForPlace(this.city, p);
    if (!m) {
      this.dialog({ title: p.name, text: 'Dziś nie mamy dla ciebie żadnego zadania.', buttons: ['OK'], onChoose: () => {} });
      return;
    }
    const rm: ResolvedMission = { m, door: { ...p.door, building: p.building ?? undefined }, target: resolvePlace(this.city, m.zadanie.miejsce) };
    this.openMissionDialog(rm, () => {
      session.gen[m.id] = m;
      this.addMission(rm, false);
    });
  }

  /** The coachman at a railway station: rides to the next stations for coins. */
  private openCoach(p: CityPlace) {
    const at = this.city.toLatLon(p.door.x, p.door.y);
    // Three rides, drawn again every half hour (content/pociagi.ts); at a big station each coachman drives one side of the world.
    const base = p.id.replace(/#\d+$/, '');
    const big = this.city.places.some((q) => q.id === `${base}#2`);
    const mapa = wlasciciel(this.city, p.door.x, p.door.y).id;
    const side = coachSide(mapa, p.id, big);
    // Mission reward: a lasting discount, and one free ride (not a long train) at the station that gave it.
    const free = (session.flagi.przejazd ?? 0) > 0 && this.city.id === 'lublin' && p.name.includes(WOZNICA.gratisNaStacji);
    const cut = session.flagi.znizka_woznica ? 1 - WOZNICA.znizka : 1;
    const trips: (Offer & { gratis?: boolean })[] = coachOffers(mapa, at, p.name, p.id, side).map((t) =>
      free && !t.level ? { ...t, price: 0, gratis: true } : { ...t, price: Math.ceil((t.price * cut) / WOZNICA.zaokraglenie) * WOZNICA.zaokraglenie },
    );
    const title = `${this.pociagi?.ma(p) ? '🚂 Konduktor' : '🐴 Woźnica'} – ${p.name}${side ? ` (${STRONY[side]})` : ''}`;
    if (!trips.length) {
      this.dialog({ title, text: side ? `Woźnica karmi konia. „${STRONY[side][0].toUpperCase()}${STRONY[side].slice(1)} teraz nic nie jeżdżę. Spytaj innego woźnicę albo przyjdź po zmianie kursów.”` : 'Woźnica karmi konia. „Dziś nigdzie nie jadę, koń odpoczywa.”', buttons: ['OK'], onChoose: () => {} });
      return;
    }
    const where = (t: Trip) => (t.to.mapName === t.to.name || t.to.name.startsWith(t.to.mapName) ? t.to.name : `${t.to.name} (${t.to.mapName})`);
    const lines = trips.map((t) => `• ${t.level ? '🚂 ' : ''}${where(t)}: ${session.immortal ? 'od razu' : formatCzasKm(t.km, rideKmh(t.train))} – ${t.gratis ? 'gratis 🎟' : `${t.price} monet`}${t.level ? ` (od ${t.level}. poziomu)` : ''}`);
    const next = new Date(Math.ceil(Date.now() / 1_800_000) * 1_800_000);
    const hh = `${next.getHours()}:${String(next.getMinutes()).padStart(2, '0')}`;
    this.dialog({
      title,
      text: `„Wio, koniku! ${side ? `Jeżdżę ${STRONY[side]}. ` : ''}${free ? 'Za odzyskanego konia jeden kurs masz u mnie gratis! ' : ''}Dziś jadę tam:” Masz ${session.coins} monet.${cut < 1 ? ` Twoja zniżka: −${Math.round(WOZNICA.znizka * 100)}%.` : ''}\n\n${lines.join('\n')}\n\n${trips.some((t) => t.train) ? 'Pociągiem 🚂 szybciej niż koniem. ' : ''}Po przyjeździe grę wczytasz już na tamtym peronie. Nowe kursy od ${hh}.`,
      buttons: [...trips.map((t) => `${t.level ? '🚂 ' : ''}${where(t)} – ${t.gratis ? 'gratis 🎟' : `${t.price} 💰`}`), `💎 Dowolne miasto, w którym byłeś`, ...(this.mamMapePodroznika() ? [] : [`🗺 Przepisz dworce z mapy – ${MAPA_PODROZNIKA.cena} 💰`]), 'Zostaję'],
      onChoose: (i) => {
        if (i === trips.length) return this.diamondRide(title);
        if (i === trips.length + 1 && !this.mamMapePodroznika()) return this.buyTravellerMap(() => this.openCoach(p), title.replace(/^\S+\s/, ''));
        const t = trips[i];
        if (!t) return;
        if (t.level && poziomPostaci(session.exp) < t.level) {
          this.toast(`🚂 Do ${t.to.name} jeździ się od ${t.level}. poziomu postaci.`);
          return;
        }
        if (session.coins < t.price) {
          this.toast(`Za mało monet: przejazd kosztuje ${t.price}.`);
          return;
        }
        if (t.gratis) session.flagi.przejazd = Math.max(0, (session.flagi.przejazd ?? 0) - 1);
        this.chooseSpeed(title, t, 0);
      },
    });
  }

  /**
   * Ferry ports (content/porty.ts; on production since 1.023): on world maps, every second, a captain appears in each port
   * within PROM.widacKm whose map around is loaded; once per map a hint names the nearest port further away.
   */
  private portsNear(now: number) {
    if (demo.on || now < this.portyAt || !worldOrigin(this.city.id)) return;
    this.portyAt = now + 1000;
    void wczytajPorty();
    const ll = this.city.toLatLon(this.player.x, this.player.y);
    for (const port of portyBlisko(ll, PROM.widacKm)) {
      const key = portKey(port);
      if ([...this.porty.values()].includes(port)) continue;
      const at = this.city.fromLatLon(port.lat, port.lon);
      const r = 60 * PX_PER_M;
      if (!this.city.ready({ x0: at.x - r, y0: at.y - r, x1: at.x + r, y1: at.y + r })) continue;
      // A ferry landing of the map already stands there (it has its captain): it is this port.
      const landing = this.city.places.find((q) => q.kind === 'port' && !this.porty.has(q.id) && odleglosc(this.city.toLatLon(q.door.x, q.door.y), port) < 3);
      if (landing) {
        this.porty.set(landing.id, port);
        continue;
      }
      // Already on this map (the scene started again): its look was drawn with the other places.
      const fresh = this.city.addPort(key, port.nazwa, port.lat, port.lon, wlasciciel(this.city, at.x, at.y).id);
      const place = fresh ?? this.city.places.find((q) => q.kind === 'port' && q.id.endsWith(`/${key}`));
      if (!place) continue;
      this.porty.set(place.id, port);
      if (fresh) this.portLook(place);
    }
    if (this.portyRzekl) return;
    const far = portyBlisko(ll, PROM.wskazowkaKm);
    if (!far.length && this.time.now < 20_000) return; // the list may still be loading
    this.portyRzekl = true;
    const p = far[0];
    if (!p || odleglosc(p, ll) <= PROM.widacKm) return;
    this.toast(`⚓ Najbliższy port promowy: ${p.nazwa}, ${formatCzasKm(odleglosc(p, ll))} drogi ${kierunekSlownie(ll, p)}.`, 6000);
  }

  /** The port the hero stands in (its captain), if any. */
  private portHere(): Port | null {
    let best: Port | null = null;
    let bd = 300 * PX_PER_M;
    for (const p of this.city.places) {
      const port = p.kind === 'port' ? this.porty.get(p.id) : undefined;
      const d = Math.hypot(p.door.x - this.player.x, p.door.y - this.player.y);
      if (port && d < bd) [best, bd] = [port, d];
    }
    return best;
  }

  /** A port's look until the artist draws one: a code-drawn anchor board and the captain (the coachman in navy). */
  private portLook(p: CityPlace) {
    if (!this.textures.exists('sign-port')) {
      const g = this.make.graphics({}, false);
      const px = (x: number, y: number, w: number, h: number, c: number) => g.fillStyle(c).fillRect(x, y, w, h);
      px(14, 18, 4, 18, 0x1e1a24);
      px(15, 18, 2, 18, 0x6b4a2a);
      px(1, 1, 30, 19, 0x1e1a24);
      px(2, 2, 28, 17, 0xe8dcc0);
      // The anchor.
      px(15, 4, 2, 12, 0x2b3f6a);
      px(12, 6, 8, 2, 0x2b3f6a);
      px(14, 3, 4, 2, 0x2b3f6a);
      px(9, 13, 2, 2, 0x2b3f6a);
      px(21, 13, 2, 2, 0x2b3f6a);
      px(10, 15, 12, 2, 0x2b3f6a);
      g.generateTexture('sign-port', 32, 36);
      g.destroy();
    }
    const sign = this.add.image(p.door.x - 9, p.door.y + 2, 'sign-port').setOrigin(0.5, 1).setScale(0.5).setDepth(p.door.y + 2);
    this.farObjects.dodaj([sign, this.signGlow(sign)]);
    const key = ensureHd(this, `hd-${STALE_HD.woznica.id}`);
    if (this.textures.exists(key)) fitHd(this.add.sprite(p.door.x + 6, p.door.y + 1, key, 'down-0')).setTint(0x9fb4e8).setDepth(p.door.y + 3).setData('chibiStroj', 'kapitan');
  }

  /** The harbour master: the port's fixed ferry lines (no drawing – a ferry always sails the same way). */
  private openPort(p: CityPlace, page = 0) {
    const here = this.city.toLatLon(p.door.x, p.door.y);
    // A ferry landing of the world map: the catalogue port it belongs to (its lines), if any.
    let port = this.porty.get(p.id) ?? null;
    if (!port && (port = portPrzy(here))) this.porty.set(p.id, port);
    const title = `⚓ Kapitan portu – ${port?.nazwa ?? p.name}`;
    // Back to the country's small ports only from those the hero has sailed to/from (owner, 13 Oct 2026).
    const all = port ? rejsyZ(port, session.byl.filter((b) => b.key.startsWith('port|'))) : [];
    void mojeProsby(session.name).then((prosby) => {
      // Answers to this player's earlier requests asked in this port (told once), and the ones still waiting.
      const tu = prosby.filter((r) => r.lat !== null && r.lon !== null && odleglosc({ lat: r.lat, lon: r.lon! }, here) < 3);
      const nowe = tu.filter((r) => r.status !== 'nowe' && !session.seen[`port-odp:${r.id}`]);
      for (const r of nowe) session.seen[`port-odp:${r.id}`] = Date.now();
      const wiesci = [
        ...nowe.map((r) => r.status === 'dodana'
          ? `„Pytałeś o: ${r.text}. Znalazłem kapitana, który zna drogę – sprawdź listę!${r.odpowiedz ? ` ${r.odpowiedz}` : ''}”`
          : `„Pytałeś o: ${r.text}. Niestety, żaden kapitan nie zna tam drogi.${r.odpowiedz ? ` ${r.odpowiedz}` : ''}”`),
        ...tu.filter((r) => r.status === 'nowe').map((r) => `„Wciąż wypytuję innych kapitanów o: ${r.text}.”`),
      ];
      this.portMenu(p, port, title, all, page, here, wiesci.length && !page ? `${wiesci.join('\n')}\n\n` : '');
    });
  }

  private portMenu(p: CityPlace, port: Port | null, title: string, all: ReturnType<typeof rejsyZ>, page: number, here: { lat: number; lon: number }, wiesci: string) {
    const n = PROM.naStronie;
    const list = all.slice(page * n, page * n + n);
    const more = all.length > (page + 1) * n;
    const time = (km: number) => (session.immortal ? 'od razu' : rideText(km, 1, PROM.kmh));
    const dokad = (r: Rejs) => `${r.siec === 'liniowiec' ? '🚢 ' : ''}${r.do.nazwa}${r.siec ? ` (${r.siec === 'flagowy' ? 'port główny, ' : r.siec === 'liniowiec' ? 'liniowiec, ' : ''}${nazwaKraju(krajPortu(r.do)[0])})` : ''}`;
    const lines = list.map((r) => `• ${dokad(r)}: ${time(r.km)} – ${cenaRejsu(r.km)} monet`);
    const intro = list.length
      ? `„Ahoj! ${page ? 'A dalej pływamy tam:' : 'Stąd pływamy:'}” Masz ${session.coins} monet.\n\n${lines.join('\n')}\n\nProm płynie ok. ${PROM.kmh} km/h, naprawdę – także gdy zamkniesz grę. Po przypłynięciu grę wczytasz już w tamtym porcie.`
      : '„Ahoj! Stąd na razie pływają tylko kutry rybackie. Ale powiedz, dokąd chciałbyś popłynąć – popytam innych kapitanów.”';
    this.dialog({
      title,
      text: wiesci + intro,
      buttons: [...list.map((r) => `⛴ ${dokad(r)} – ${cenaRejsu(r.km)} 💰`), ...(more ? ['Dalej…'] : []), '🧭 Inne miejsce…', ...(this.mamMapePodroznika() ? [] : [`🗺 Przepisz dworce z mapy – ${MAPA_PODROZNIKA.cena} 💰`]), 'Zostaję'],
      onChoose: (i) => {
        if (more && i === list.length) return this.portMenu(p, port, title, all, page + 1, here, '');
        if (i === list.length + (more ? 1 : 0)) return void this.askDestination(p, port, title, here);
        if (i === list.length + (more ? 2 : 1) && !this.mamMapePodroznika()) return this.buyTravellerMap(() => this.openPort(p, page), title.replace(/^\S+\s/, ''));
        const r = list[i];
        if (!r) return;
        const price = cenaRejsu(r.km);
        if (PROM.odPoziomu && poziomPostaci(session.exp) < PROM.odPoziomu) return this.toast(`⛴ Promem pływa się od ${PROM.odPoziomu}. poziomu postaci.`);
        if (session.coins < price) return this.toast(`Za mało monet: bilet kosztuje ${price}.`);
        const to = { name: r.do.nazwa, lat: r.do.lat, lon: r.do.lon, key: `port|${r.do.nazwa}|${r.do.lat}`, mapId: portMapId(r.do), mapName: r.do.nazwa };
        this.dialog({
          title,
          text: session.immortal
            ? `Rejs do: ${r.do.nazwa}. Postać testowa płynie od razu. Płyniesz?`
            : `Rejs do: ${r.do.nazwa} potrwa ${time(r.km)}. Przez ten czas twoja postać będzie na promie – w tym czasie możesz zagrać inną postacią. Płyniesz?`,
          buttons: [`⛴ Płynę – ${price} 💰`, 'Zostaję'],
          onChoose: (k) => {
            if (k === 0) this.travel({ to, km: r.km, via: null, price, statek: true });
          },
        });
      },
    });
  }

  /**
   * „🧭 Inne miejsce…” (owner, 12 Oct 2026): the player names a country or a port; the captain asks the others
   * and the request goes to us (table port_requests, admin ⚓ Porty). We check it, add a real line, and the
   * captain tells the player on his next visit (`openPort`). Untrusted text – only a wish, never an order.
   */
  private async askDestination(p: CityPlace, port: Port | null, title: string, here: { lat: number; lon: number }) {
    const text = (await askText(title, '„A gdzie to by szanowny chciał popłynąć? Napisz kraj albo port.”', 'np. Kopenhaga, Dania', { ok: 'Powiedz', upper: false }))?.trim();
    if (!text) return;
    // First the captain works out the way through the ferry network (flagship ports, with changes).
    const t = port ? trasaDo(port, text) : null;
    const [isoTu, morskiTu] = port ? krajPortu(port) : [null, false];
    if (!t && port && isoTu && !morskiTu) {
      return this.dialog({ title, text: `„${text}? Stąd pływamy tylko po tutejszych wodach. Na dalekie rejsy musisz dojść do portu nad morzem.”`, buttons: ['Rozumiem'], onChoose: () => {} });
    }
    if (t) {
      if (!t.hops.length) return this.dialog({ title, text: `„${text}? Przecież tu jesteś!”`, buttons: ['Faktycznie'], onChoose: () => {} });
      const droga = [port!.nazwa, ...t.hops.map((h) => h.nazwa)].join(' → ');
      const dni = t.km / PROM.kmh / 24;
      const czas = dni >= 1 ? `ok. ${Math.round(dni)} ${Math.round(dni) === 1 ? 'dnia' : 'dni'}` : `ok. ${Math.max(1, Math.round(dni * 24))} godz.`;
      const pierwszy = t.hops[0];
      const r = (port ? rejsyZ(port, session.byl.filter((b) => b.key.startsWith('port|')), true) : []).find((q) => q.do === pierwszy);
      return this.dialog({
        title,
        text: `„${t.kraj}? ${t.przez ? `Tam promy nie pływają – najbliżej dopłyniesz do ${t.hops[t.hops.length - 1].nazwa} (${t.przez}), a dalej lądem. ` : ''}Stąd prosto się nie da, ale z przesiadkami w głównych portach owszem:\n${droga}\nRazem ${czas} rejsu. Każdy odcinek kupujesz u kapitana w porcie przesiadki.”`,
        buttons: [...(r ? [`⛴ ${pierwszy.nazwa} – ${cenaRejsu(r.km)} 💰`] : []), 'Dobrze'],
        onChoose: (i) => {
          if (i !== 0 || !r) return;
          this.portMenu(p, port, title, [r], 0, here, '');
        },
      });
    }
    const ok = await poprosOLinie(session.name, port?.nazwa ?? p.name, here, text);
    if (ok) void mojeProsby(session.name, true);
    this.dialog({
      title,
      text: ok
        ? `„${text}? Hmm… stąd tam nie pływamy. Porozmawiam z innymi kapitanami – może któryś zna drogę. Zajrzyj jutro.”`
        : '„Na dziś dość pytań – kapitanowie i tak muszą się naradzić przy kuflu. Zajrzyj jutro.”',
      buttons: ['Dobrze'],
      onChoose: () => {},
    });
  }

  /** Premium: a diamond takes the hero to any station they have already arrived at. */
  private diamondRide(title: string) {
    const d = DIAMENT;
    const here = this.city.toLatLon(this.player.x, this.player.y);
    const dist = (s: { lat: number; lon: number }) => Math.hypot((s.lat - here.lat) * 111.13, (s.lon - here.lon) * 111.32 * Math.cos((here.lat * Math.PI) / 180));
    const list = session.byl.filter((s) => !tenSamSwiat(s.mapId, this.city.id) || dist(s) > 1).slice(-8).reverse();
    if (!list.length) {
      this.dialog({ title, text: '„Za diament zawiozę cię do każdego miasta, w którym już byłeś – ale jeszcze nigdzie ze mną nie jeździłeś.”', buttons: ['OK'], onChoose: () => {} });
      return;
    }
    this.dialog({
      title,
      text: `„Za ${d.dowolneMiasto} 💎 zawiozę cię, dokąd chcesz – byle tam, gdzie już byłeś.” Masz ${session.diamenty} 💎.`,
      buttons: [...list.map((s) => `💎 ${s.mapName === s.name || s.name.startsWith(s.mapName) ? s.name : `${s.name} (${s.mapName})`}`), 'Wróć'],
      onChoose: (i) => {
        const to = list[i];
        if (!to) return;
        if (session.diamenty < d.dowolneMiasto) {
          this.dialog({ title, text: `Brak diamentów (potrzebny ${d.dowolneMiasto} 💎). Kupisz je w każdym banku.`, buttons: ['OK'], onChoose: () => {} });
          return;
        }
        const k = dist(to);
        this.chooseSpeed(title, { to, km: k, via: null, price: 0, train: to.mapId.startsWith('w:') }, d.dowolneMiasto);
      },
    });
  }

  /** With diamonds to spare: ask whether to go twice as fast for one more. */
  private chooseSpeed(title: string, t: Offer, diamonds: number) {
    const d = DIAMENT;
    if (session.immortal || session.diamenty < diamonds + d.szybciej) {
      this.payAndTravel(t, diamonds, 1);
      return;
    }
    this.dialog({
      title,
      text: `Zwykle: ${rideText(t.km, 1, rideKmh(t.train))}. Za ${d.szybciej} 💎 więcej: ${rideText(t.km, d.razySzybciej, rideKmh(t.train))}.`,
      buttons: ['Zwykle', `⚡ ${d.razySzybciej}× szybciej (+${d.szybciej} 💎)`],
      onChoose: (i) => this.payAndTravel(t, diamonds + (i === 1 ? d.szybciej : 0), i === 1 ? d.razySzybciej : 1),
    });
  }

  private payAndTravel(t: Offer, diamonds: number, times: number) {
    session.diamenty -= diamonds;
    this.travel(t, times, diamonds);
  }

  // ------------------------------------------------------------------ sports

  /** The coach (dummies against the clock) or the runner (a race to another pitch). */
  private talkSport(n: SportNpc) {
    if (n.role === 'sedzia') return this.openArena();
    const now = this.time.now;
    if (n.role === 'trener') {
      const { a, b } = this.training.dummiesOf(n.area);
      const T = SPORT.trener;
      if (!a || !b) return this.dialog({ title: `🏋 ${T.imie}`, text: 'Dziś trenujemy luźno – pobij kukłę, ile chcesz!', buttons: ['OK'], onChoose: () => {} });
      // Just enough time for the blows and two runs, times the difficulty's slack.
      const run = (2 * Math.hypot(b.x - a.x, b.y - a.y) + Math.hypot(n.x - a.x, n.y - a.y)) / this.player.speed;
      const secs = Math.ceil(((SPORT.uderzen + 1) * cooldown('miecz') / 1000 + run + 1) * session.level.wyzwanie);
      const secsTxt = `${secs} ${secs % 10 >= 2 && secs % 10 <= 4 && (secs % 100 < 12 || secs % 100 > 14) ? 'sekundy' : 'sekund'}`;
      this.dialog({
        title: `🏋 ${T.imie}`,
        text: T.wyzwanie.replace('{uderzen}', String(SPORT.uderzen)).replace('{czas}', secsTxt),
        buttons: ['Wchodzę!', 'Nie teraz'],
        onChoose: (i) => {
          if (i !== 0 || this.questsFull()) return;
          this.challenge = { kind: 'kukly', npc: n, a, b, step: 'a', hits: 0, start: this.time.now, until: this.time.now + secs * 1000 };
          this.toast(`⏱ Start! ${secsTxt}.`, 1500);
          this.emitHud();
        },
      });
      return;
    }
    const B = SPORT.biegacz;
    const spots = this.training.pitchesAround(n.x, n.y, SPORT.wyscigOdM * PX_PER_M, SPORT.wyscigDoM * PX_PER_M);
    if (!spots.length) return this.dialog({ title: `🏃 ${B.imie}`, text: 'Nie mam dziś z kim się ścigać – w okolicy nie ma innych boisk.', buttons: ['OK'], onChoose: () => {} });
    let h = 2166136261;
    for (const ch of n.id + Math.floor(now / 60000)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    const t = spots[(h >>> 0) % spots.length];
    const to = this.city.isFree(t.x, t.y + 5, 3, 2) ? { x: t.x, y: t.y } : this.city.freeNear(t.x, t.y);
    const name = `przy ul. ${this.city.streetNear(to.x, to.y, 200) ?? 'bez nazwy'}`;
    this.dialog({
      title: `🏃 ${B.imie}`,
      text: B.wyzwanie.replace('{cel}', name),
      buttons: ['Start!', 'Nie teraz'],
      onChoose: (i) => {
        if (i !== 0 || this.questsFull()) return;
        // She runs along the streets (the shortest way, like a navigation app);
        // her time: that way at the hero's speed, times the difficulty
        // (sometimes she has a lucky day).
        const path = this.city.roadPath({ x: n.x, y: n.y }, to) ?? [n.x, n.y, to.x, to.y];
        const cum = [0];
        for (let i = 2; i < path.length; i += 2) cum.push(cum[cum.length - 1] + Math.hypot(path[i] - path[i - 2], path[i + 1] - path[i - 1]));
        const est = cum[cum.length - 1] / this.player.speed;
        const lucky = Math.random() < session.level.farta;
        const rivalMs = est * (lucky ? 0.8 : session.level.rywal) * 1000;
        const rival = this.add.sprite(n.x, n.y, SPORTY_TEX, 'down-0').setOrigin(0.5, 0.6);
        this.training.setAway(n, true);
        this.challenge = { kind: 'wyscig', npc: n, name, from: { x: n.x, y: n.y }, to, rival, start: this.time.now, rivalMs, path, cum };
        this.toast('🏃 Start! Biegnij za strzałką!', 1500);
        this.emitHud();
      },
    });
  }

  private dummyHit(st: Station) {
    const c = this.challenge;
    if (c?.kind !== 'kukly') return;
    if (c.step === 'a' && st === c.a) {
      c.hits++;
      if (c.hits >= SPORT.uderzen) {
        c.step = 'b';
        this.toast('Teraz biegnij do drugiej kukły!', 1500);
      }
    } else if (c.step === 'b' && st === c.b) {
      c.step = 'back';
      this.toast('Wracaj do trenera!', 1500);
    }
    this.emitHud();
  }

  private updateChallenge(now: number) {
    const c = this.challenge!;
    const t = this.time.now;
    const p = this.player;
    if (p.isDead) return this.endChallenge(false);
    if (c.kind === 'kukly') {
      if (c.step === 'back' && Math.hypot(p.x - c.npc.x, p.y - c.npc.y) < 24) return this.endChallenge(true);
      if (t > c.until) return this.endChallenge(false);
      return;
    }
    // The runner dashes along the streets (seen only where the hero can see).
    const k = Math.min(1, (t - c.start) / c.rivalMs);
    const along = k * c.cum[c.cum.length - 1];
    let i = 1;
    while (i < c.cum.length - 1 && c.cum[i] < along) i++;
    const seg = c.cum[i] - c.cum[i - 1] || 1;
    const f = Math.max(0, Math.min(1, (along - c.cum[i - 1]) / seg));
    const ax = c.path[(i - 1) * 2], ay = c.path[(i - 1) * 2 + 1], bx = c.path[i * 2], by = c.path[i * 2 + 1];
    const x = ax + (bx - ax) * f;
    const y = ay + (by - ay) * f;
    c.rival.setPosition(x, y).setDepth(y).setVisible(pointInPolygon(this.vision, x, y));
    if (k < 1) {
      const dir = Math.abs(bx - ax) > Math.abs(by - ay) ? 'side' : by < ay ? 'up' : 'down';
      c.rival.setFlipX(dir === 'side' && bx > ax).anims.play(`${SPORTY_TEX}-walk-${dir}`, true);
    }
    if (Math.hypot(p.x - c.to.x, p.y - c.to.y) < 30) return this.endChallenge(true);
    if (k >= 1) return this.endChallenge(false);
    void now;
  }

  private endChallenge(won: boolean) {
    const c = this.challenge!;
    this.challenge = null;
    const S = c.kind === 'kukly' ? SPORT.trener : SPORT.biegacz;
    const reward = c.kind === 'kukly' ? SPORT.nagroda.trener : SPORT.nagroda.biegacz;
    const secs = ((this.time.now - c.start) / 1000).toFixed(1).replace('.', ',');
    if (c.kind === 'wyscig') {
      c.rival.anims.stop();
      c.rival.setFrame('down-0');
      // She walks back to her pitch later.
      this.time.delayedCall(4000, () => {
        c.rival.destroy();
        this.training.setAway(c.npc, false);
      });
    }
    if (won) {
      earn(reward.monety);
      session.exp += inneExp(reward.exp);
    }
    this.dialog({
      title: `${c.kind === 'kukly' ? '🏋' : '🏃'} ${S.imie}`,
      text: `${won ? S.wygrana : S.przegrana}\n\nTwój czas: ${secs} s.${won ? `\nNagroda: ${reward.monety} monet i ${reward.exp} EXP.` : ''}`,
      buttons: ['OK'],
      onChoose: () => {},
    });
    this.emitHud();
  }

  /** People spoken to per town (new towns' greeting, bug report 18). */
  private townTalks: Record<string, number> = {};

  /**
   * World maps: the town or village the hero is in, learnt only from a passer-by (bug report 67, owner:
   * „sprawdzaj lokalizację dopiero po zapytaniu człowieka”). `name` '' = asked here, nothing nearby.
   */
  private localTown: { m: string; name: string; x: number; y: number; r: number; wies: boolean; ax: number; ay: number } | null = null;
  private askingTown = false;

  /** The town learnt from a passer-by, while the hero is still in it or near where he asked. */
  private localNear(x = this.player.x, y = this.player.y) {
    const t = this.localTown;
    if (!t || t.m !== this.city.id) return null;
    const inTown = t.name && Math.hypot(t.x - x, t.y - y) <= t.r * 1.3;
    return inTown || Math.hypot(t.ax - x, t.ay - y) <= MIEJSCOWOSC.pamietajM * PX_PER_M ? t : null;
  }

  /** On a world map: the town to name at (x, y) – the one a passer-by told, else the map's own city near its centre, else none. */
  private worldTown(x: number, y: number): string | null {
    const t = this.localNear(x, y);
    if (t) return t.name || null;
    const o = worldOrigin(this.city.id);
    if (!o) return null;
    const c = this.city.fromLatLon(o.lat, o.lon);
    // A world sector without a city of its own (mapName falls back to 'Daleko') has no town to name.
    const nazwa = mapName(this.city.id);
    if (nazwa === 'Daleko') return null;
    return Math.hypot(c.x - x, c.y - y) <= MIEJSCE_HUD.miastoM * 1.5 * PX_PER_M ? nazwa : null;
  }

  /** Asks the world map which town this is (once per spot); then `then` runs (a passer-by's answer). */
  private learnTown(then: () => void) {
    const ll = this.city.toLatLon(this.player.x, this.player.y);
    const ax = this.player.x, ay = this.player.y, m = this.city.id;
    this.askingTown = true;
    const timeout = new Promise<null>((r) => setTimeout(() => r(null), MIEJSCOWOSC.czekajMs));
    void Promise.race([nearestLocality(ll.lat, ll.lon, lang), timeout]).catch(() => null).then((p) => {
      this.askingTown = false;
      if (m !== this.city.id) return;
      if (p) {
        const c = this.city.fromLatLon(p.lat, p.lon);
        this.localTown = { m, name: p.name, x: c.x, y: c.y, r: p.r * PX_PER_M, wies: p.size === 'village', ax, ay };
      } else this.localTown = { m, name: '', x: ax, y: ay, r: 0, wies: false, ax, ay };
      this.emitHud();
      then();
    });
  }

  /** The town the hero is in, by name (null when the map knows none). */
  private townHere(): string | null {
    const w = this.whereIs(this.player.x, this.player.y);
    const town = w.includes(',') ? w.slice(w.lastIndexOf(',') + 1).trim() : w;
    return town && town !== 'Daleko' ? town : null;
  }

  /** Country (2 letters) and town for the newspaper's rankings; world maps without a known town give none. */
  private kurierMiejsce(): { k: string | null; c: string | null } {
    const ll = this.city.toLatLon(this.player.x, this.player.y);
    const town = this.townHere() ?? mapName(this.city.id);
    return { k: krajMapy(this.city.id, ll?.lat ?? NaN, ll?.lon ?? NaN), c: town && !town.startsWith('w:') ? town : null };
  }

  /**
   * The newsboy (owner, 11 Oct 2026): stands on a corner and shouts. A talk opens a few words and a
   * choice first – read the paper, help deliver papers (every ROZNOSZENIE.co-th newsboy), goodbye.
   */
  private newsboy(f: Folk) {
    this.samouczek?.gazeciarz();
    const day = new Date().toISOString().slice(0, 10);
    let h = 0;
    for (const ch of `${bezMapy(f.id)}:${day}`) h = (h * 31 + ch.charCodeAt(0)) | 0;
    const shout = tr(GAZETA.okrzyki[Math.abs(h) % GAZETA.okrzyki.length]);
    const d = newsboyDelivers(f) ? newsboyDelivery(this.city, f) : null;
    const buttons: string[] = [tr(ROZMOWA.czytaj)];
    const acts: (() => void)[] = [() => this.newspaper(f)];
    if (this.sprawa?.tablica) {
      buttons.push(tx('Dwa kotły', 'Two boilers'));
      acts.push(() => this.sprawa?.pokazTablice());
    }
    if (this.sprawa?.ogloszenie) {
      buttons.push(tx('Zguba piekarki', 'The missing dragon'));
      acts.push(() => this.sprawa?.przywroc());
    }
    if (d) {
      const st = missionState(d);
      const known = this.missions.find((r) => r.m.id === d.id);
      if (st === 'new' || !known) {
        buttons.push(tr(ROZMOWA.roznos));
        acts.push(() => {
          if (this.questsFull()) return this.dialog({ title: `🗞 ${f.name}`, text: tr(GZ.pelno), buttons: ['OK'], onChoose: () => {} });
          const rm: ResolvedMission = { m: d, door: { x: f.x, y: f.y }, target: stageTarget(this.city, d, { x: f.x, y: f.y }) };
          this.openMissionDialog(rm, () => {
            session.gen[d.id] = d;
            this.addMission(rm, false);
          });
        });
      } else {
        buttons.push(tr(ROZMOWA.jakIdzie));
        acts.push(() => {
          const left = st === 'done' ? '' : this.etapy.progress(d.id).replace(/[()\s]/g, '');
          const [got, all] = left.split('/').map(Number);
          const text = st === 'done' ? tr(ROZMOWA.zrobione)
            : !d.etapy?.length ? `${d.zadanie.cel} – ${tx('pospiesz się, czekają na ciebie!', 'hurry, they’re waiting!')}`
            : tr(ROZMOWA.wToku).replace('{zostalo}', String(Number.isFinite(all - got) ? all - got : '?')).replace('{ulica}', d.zadanie.cel?.split(': ').pop() ?? '');
          this.dialog({ title: `🗞 ${f.name}`, text, buttons: ['OK'], onChoose: () => {} });
        });
      }
    }
    buttons.push(tr(ROZMOWA.pa));
    acts.push(() => {});
    this.dialog({ title: `🗞 ${f.name}`, text: tx(`„${shout}”`, `“${shout}”`), buttons, onChoose: (i) => acts[i]?.() });
  }

  /** The „Kurier Parowy” itself: front page news, rankings, workshop, the reporter's errand, letters. */
  private newspaper(f: Folk) {
    const m = newsboyMission(this.city, f);
    const known = m ? this.missions.find((r) => r.m.id === m.id) : undefined;
    const st = m ? missionState(m) : null;
    const stan = !m ? 'brak' : known && st !== 'new' ? (st === 'done' ? 'zrobione' : 'wziete') : this.questsFull() ? 'pelno' : 'nowe';
    const town = this.townHere() ?? mapName(this.city.id);
    const where = this.kurierMiejsce();
    this.scene.pause();
    resetTouch();
    void showGazeta({
      sprzedawca: f.name,
      miasto: town && !town.startsWith('w:') ? town : tr(GZ.okolica),
      zlecenie: { tytul: m?.tytul ?? '', opis: m?.opis ?? '', stan },
      kraj: where.k,
      wiesci: async () => {
        if (offline.demo) return [];
        try {
          return await rpc<WiescSerwera[]>('kurier_wiesci', { p_kraj: where.k, p_miasto: where.c, p_test: TEST });
        } catch {
          return null;
        }
      },
      wydanie: async () => {
        if (offline.demo) return null;
        try {
          return await rpc<Wydanie>('kurier_wydanie', { p_token: session.token, p_kraj: where.k, p_miasto: where.c });
        } catch {
          return null;
        }
      },
      lamiglowka: offline.demo ? undefined : {
        poziom: Math.min(2, trudnoscZWieku(session.age)),
        rozwiazana: (dzien) => session.daily.lamiglowka?.d === dzien,
        rozwiaz: (dzien, rodzaj, sekundy) => {
          session.daily.lamiglowka = { d: dzien, n: 1, a: 1 };
          session.exp += inneExp(LAMIGLOWKA.nagrodaExp);
          session.stats.lamiglowki = (session.stats.lamiglowki ?? 0) + 1;
          this.emitHud();
          void this.save();
          void rpc('lamiglowka_rozwiazana', { p_token: session.token, p_dzien: dzien, p_poziom: Math.min(2, trudnoscZWieku(session.age)), p_rodzaj: rodzaj, p_sekundy: sekundy }).catch(() => {});
        },
      },
      wyslij: async (text) => {
        if (offline.demo) return 'ok';
        const ll = this.city.toLatLon(this.player.x, this.player.y);
        const ctx = { mapa: this.city.id, miasto: town, lat: ll?.lat, lon: ll?.lon, ulica: this.whereIs(this.player.x, this.player.y),
          wersja: TEST ? `${WERSJA_TEST}-test` : WERSJA, poziom: poziomPostaci(session.exp), jezyk: lang, time: new Date().toISOString() };
        try {
          return (await rpc<boolean>('order_quest', { p_player: session.name || null, p_text: text.slice(0, 500), p_ctx: ctx })) ? 'ok' : 'limit';
        } catch {
          return 'blad';
        }
      },
    }).then((took) => {
      this.scene.resume();
      resetTouch();
      if (!took || !m || known) return;
      const rm: ResolvedMission = { m, door: { x: f.x, y: f.y }, target: resolvePlace(this.city, m.zadanie.miejsce) };
      this.openMissionDialog(rm, () => {
        session.gen[m.id] = m;
        this.addMission(rm, false);
      });
    });
  }

  /** A passer-by: says hello, and some want a duel. */
  private talkToFolk(f: Folk) {
    // World maps: which town this is, asked of the passer-by first (a quick look at the world map's place names).
    if (worldOrigin(this.city.id) && !this.localNear() && !this.askingTown && !demo.on) return this.learnTown(() => this.talkToFolk(f));
    if (f.role === 'gazeciarz') return this.newsboy(f);
    const M = MIESZKANCY;
    let h = 2166136261;
    for (const ch of bezMapy(f.id) + today()) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    const pick = (a: string[]) => a[(h >>> 0) % a.length];
    let hello = pick(M.powitania);
    // A town the hero hasn't been to (bug report 18): the 1st and 3rd person spoken to say where we are.
    const town = this.townHere();
    const key = `miasto:${town}`;
    if (town && !(key in session.seen)) {
      const c = (this.townTalks[town] = (this.townTalks[town] ?? 0) + 1);
      if (c >= 3) session.seen[key] = dayNumber(today());
      if ((c === 1 || c === 3) && !f.beaten && f.role !== 'wyzywa' && !(this.folkQuest?.folk === f)) {
        hello = M.nowyWMiescie[(h >>> 5) % M.nowyWMiescie.length].replace('{miasto}', town);
        this.dialog({ title: `🙂 ${f.name}`, text: hello, buttons: ['Dzień dobry!'], onChoose: () => {} });
        return;
      }
    }
    // Imps stole something: an errand into the fields (one at a time).
    const q = this.folkQuest;
    if (q && q.folk === f) return this.folkQuestTalk();
    // Someone helped today only says thank you again (bug report 55: the same request came back at once).
    const helped = session.daily[`pomoc:${f.id}`]?.d === today();
    if (helped) {
      this.dialog({ title: `🙂 ${f.name}`, text: PROSBY.znowu, buttons: ['Dzień dobry!'], onChoose: () => {} });
      return;
    }
    if (!q && f.role === 'wita' && !f.beaten && ((h >>> 9) % 1000) / 1000 < PROSBY.szansa && this.offerFolkQuest(f, h)) return;
    // Some tell where they are going – and go there along the streets.
    if (f.role === 'wita' && !f.beaten && ((h >>> 3) % 100) / 100 < M.sprawunki) {
      const errand = this.errandFor(f);
      if (errand) {
        this.dialog({ title: `🙂 ${f.name}`, text: errand.text, buttons: ['Miłego dnia!'], onChoose: () => this.folk.sendTo(f, errand.route) });
        return;
      }
    }
    if (f.beaten || f.role === 'wita') {
      this.dialog({ title: `🙂 ${f.name}`, text: f.beaten ? 'Ech, dobra to była walka! Dzień dobry.' : hello, buttons: ['Dzień dobry!'], onChoose: () => {} });
      return;
    }
    if (f.role === 'wyzywa') {
      this.dialog({ title: `⚔ ${f.name}`, text: pick(M.wyzwanie), buttons: ['⚔ Walczymy!', 'Nie dziś'], onChoose: (i) => i === 0 && this.startDuel(f) });
      return;
    }
    this.dialog({
      title: `🙂 ${f.name}`,
      text: hello,
      buttons: ['Dzień dobry!', '⚔ Wyzwij na pojedynek'],
      onChoose: (i) => {
        if (i === 1) this.dialog({ title: `⚔ ${f.name}`, text: pick(M.przyjmuje), buttons: ['Do dzieła!'], onChoose: () => this.startDuel(f) });
      },
    });
  }

  /** Imps stole something from a passer-by: what, where they ran, the thieves, who is waiting. */
  private folkQuest: {
    folk: Folk;
    zguba: (typeof PROSBY.zguby)[number];
    target: { x: number; y: number };
    gdzie: string;
    kierunek: string;
    enemies: Enemy[];
    item?: Phaser.GameObjects.Image;
    got: boolean;
  } | null = null;

  /** A quiet spot in the fields, meadows or a wood 300–900 m from (x, y), away from places and gangs. */
  private questSpot(x: number, y: number): { x: number; y: number; kind: string } | null {
    const [lo, hi] = PROSBY.odlegloscM;
    for (let t = 0; t < 200; t++) {
      const a = Math.random() * Math.PI * 2;
      const d = (lo + Math.random() * (hi - lo)) * PX_PER_M;
      const px = x + Math.cos(a) * d;
      const py = y + Math.sin(a) * d;
      const box = { x0: px - 60, y0: py - 60, x1: px + 60, y1: py + 60 };
      if (!this.city.ready(box) || !this.city.isFree(px, py + FEET.dy, 6, 6) || this.streets.blocks(px, py)) continue;
      const kinds = this.city.areaKindsAt(px, py);
      const kind = ['forest', 'farmland', 'scrub', 'grass'].find((k) => kinds.includes(k));
      if (!kind && t < 150) continue;
      if (this.city.places.some((p) => Math.hypot(p.door.x - px, p.door.y - py) < 150 * PX_PER_M)) continue;
      return { x: px, y: py, kind: kind ?? '' };
    }
    return null;
  }

  private offerFolkQuest(f: Folk, h: number): boolean {
    const spot = this.questSpot(f.x, f.y);
    if (!spot) return false;
    const P = PROSBY;
    const zguba = P.zguby[(h >>> 4) % P.zguby.length];
    const gdzie = spot.kind === 'forest' ? 'do lasu' : spot.kind === 'farmland' ? 'w pole' : spot.kind === 'scrub' ? 'w zarośla' : spot.kind === 'grass' ? 'na łąkę' : 'za zabudowania';
    const ang = Math.atan2(spot.y - f.y, spot.x - f.x);
    const kierunek = ['wschód', 'południowy wschód', 'południe', 'południowy zachód', 'zachód', 'północny zachód', 'północ', 'północny wschód'][((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8];
    const m = Math.round(Math.hypot(spot.x - f.x, spot.y - f.y) / PX_PER_M / 50) * 50;
    const text = P.prosba[(h >>> 7) % P.prosba.length].replace('{co}', zguba.co).replace('{gdzie}', gdzie).replace('{m}', formatCzasPodrozy(m)).replace('{kierunek}', kierunek);
    this.dialog({
      title: `😟 ${f.name}`,
      text, // no reward told up front (owner 7 Oct 2026)
      buttons: ['Pomogę! ⚔', 'Nie teraz'],
      onChoose: (i) => {
        if (i !== 0 || this.folkQuest || this.questsFull()) return;
        const enemies: Enemy[] = [];
        for (let k = 0; k < P.ile; k++) {
          for (let t = 0; t < 60; t++) {
            const a = Math.random() * Math.PI * 2;
            const r = 6 + Math.random() * 30;
            const x = spot.x + Math.cos(a) * r;
            const y = spot.y + Math.sin(a) * r;
            if (!this.city.isFree(x, y + FEET.dy, FEET.hw, FEET.hh)) continue;
            if (this.przyNpc(x, y)) continue;
            const e = this.spawnEnemy(x, y, undefined, 'glut');
            e.temp = true;
            e.folkQuest = true;
            e.roam = 30;
            enemies.push(e);
            break;
          }
        }
        if (!enemies.length) return;
        enemies[Math.floor(Math.random() * enemies.length)].carrier = true;
        f.waiting = true;
        this.folkQuest = { folk: f, zguba, target: { x: spot.x, y: spot.y }, gdzie, kierunek, enemies, got: false };
        this.emitHud();
      },
    });
    return true;
  }

  /** One of the thieves fell; the one carrying the loot drops it. */
  private folkQuestKill(e: Enemy) {
    const q = this.folkQuest;
    if (!q) return;
    q.enemies = q.enemies.filter((x) => x !== e);
    if (e.carrier && !q.got && !q.item) {
      const item = this.add.image(e.x, e.y, TEX.questItem).setDepth(e.y - 8);
      item.setData('kind', 'quest');
      this.pickups.push(item);
      q.item = item;
      this.toast(`${q.zguba.ikona} Chochlik upuścił: ${q.zguba.nazwa}!`, 2500);
    }
    this.emitHud();
  }

  private folkQuestTalk() {
    const q = this.folkQuest!;
    const f = q.folk;
    if (!q.got) {
      this.dialog({ title: `😟 ${f.name}`, text: PROSBY.czekam.replace('{gdzie}', q.gdzie).replace('{kierunek}', q.kierunek), buttons: ['Już idę!'], onChoose: () => {} });
      return;
    }
    const r = PROSBY.nagroda;
    earn(r.monety);
    session.exp += inneExp(r.exp);
    session.stats.missions++;
    f.waiting = false;
    session.daily[`pomoc:${f.id}`] = { d: today(), n: 1, a: 1 };
    for (const k of Object.keys(session.daily)) if (k.startsWith('pomoc:') && session.daily[k].d !== today()) delete session.daily[k];
    for (const e of q.enemies) e.temp = true;
    this.folkQuest = null;
    this.dialog({ title: `😊 ${f.name}`, text: `${PROSBY.dziekuje.replace('{nazwa}', q.zguba.nazwa)}\n\n+${r.monety} monet, +${r.exp} EXP`, buttons: ['Nie ma za co!'], onChoose: () => {} });
    this.emitHud();
    this.save();
  }

  /** Where a passer-by is going today (by the day of the week) and the way there. */
  private errandFor(f: Folk): { text: string; route: number[] } | null {
    const M = MIESZKANCY.sprawa;
    const day = new Date().getDay(); // 0 = Sunday
    const DAYS = ['niedzielę', 'poniedziałek', 'wtorek', 'środę', 'czwartek', 'piątek', 'sobotę'];
    const kind = day === 0 ? 'kosciol' : day === 5 ? 'boisko' : day === 6 ? 'sklep' : f.id.length % 2 ? 'bank' : 'sklep';
    const R = 900 * PX_PER_M;
    let to: { x: number; y: number; name: string } | null = null;
    if (kind === 'boisko') {
      const p = this.training.pitchesAround(f.x, f.y, 50 * PX_PER_M, R).sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0];
      if (p) to = { ...this.city.freeNear(p.x, p.y), name: this.city.streetNear(p.x, p.y, 200) ?? 'bez nazwy' };
    } else {
      const want = kind === 'kosciol' ? 'church' : kind === 'bank' ? 'bank' : 'shop';
      const p = this.city.places.filter((q) => q.kind === want && Math.hypot(q.door.x - f.x, q.door.y - f.y) < R)
        .sort((a, b) => Math.hypot(a.door.x - f.x, a.door.y - f.y) - Math.hypot(b.door.x - f.x, b.door.y - f.y))[0];
      if (p) to = { x: p.door.x, y: p.door.y, name: p.name };
    }
    if (!to) return null;
    const route = this.city.roadPath({ x: f.x, y: f.y }, to);
    if (!route) return null;
    const lines = M[kind];
    const text = lines[f.id.length % lines.length].replace('{nazwa}', to.name).replace('{dzien}', DAYS[day]).replace('{ulica}', to.name);
    return { text, route };
  }

  /**
   * The townsman becomes a fighter: his life and blows are a share of the
   * hero's (difficulty `pojedynek`); the hero fights on 3 purple hearts.
   */
  private startDuel(f: Folk) {
    if (this.duelHp !== null) return;
    const k = session.level.pojedynek;
    const hearts = MIESZKANCY.serduszka * 2;
    const e = this.spawnEnemy(f.x, f.y, 'duel', 'wojownik');
    e.setTexture(isHd(f.tex) ? ensureRed(this, f.tex) : `${f.tex}-red`, 'down-0').setOrigin(0.5, 0.6);
    if (isHd(f.tex)) fitHd(e);
    e.walkAnim = `${f.tex}-red-walk`;
    // As many of the hero's blows as he has hearts, times the difficulty share.
    e.hp = Math.max(1, Math.round(hearts * k * meleeDamage()));
    e.chasing = true;
    e.duel = { folk: f, dmg: k };
    this.folk.away(f, true);
    this.duelHp = hearts;
    this.duelCarry = 0;
    this.toast(`⚔ Pojedynek! Masz ${MIESZKANCY.serduszka} fioletowe serduszka.`, 2500);
    this.emitHud();
  }

  private endDuel(e: Enemy, won: boolean) {
    const f = e.duel!.folk;
    this.enemies = this.enemies.filter((x) => x !== e);
    if (!won) e.destroy();
    this.duelHp = null;
    this.duelCarry = 0;
    f.x = f.walker.x;
    f.y = f.walker.y;
    this.folk.away(f, false);
    const M = MIESZKANCY;
    if (won) {
      f.beaten = true;
      session.exp += inneExp(M.nagrodaExp);
      session.stats.duels = (session.stats.duels ?? 0) + 1;
      this.dialog({ title: `🏆 ${f.name}`, text: `${M.wygrana[session.stats.duels % M.wygrana.length]}\n\n+${M.nagrodaExp} EXP`, buttons: ['Dziękuję za walkę!'], onChoose: () => {} });
    } else {
      // No death in a duel: just one real heart lost.
      this.player.hp = Math.max(1, this.player.hp - 2);
      this.dialog({ title: `😵 ${f.name}`, text: `${M.przegrana[Math.floor(Math.random() * M.przegrana.length)]}\n\nTracisz jedno serduszko.`, buttons: ['Następnym razem…'], onChoose: () => {} });
    }
    this.emitHud();
  }

  /** A bank: deposits for a few days that come back with interest. */
  private async openBank(p: CityPlace) {
    const title = `🏦 ${p.name}`;
    let now: number;
    try {
      now = new Date(await api.now()).getTime();
    } catch {
      this.dialog({ title, text: 'Bank chwilowo nieczynny (brak połączenia z serwerem).', buttons: ['OK'], onChoose: () => {} });
      return;
    }
    const DAY = 86_400_000;
    const ends = (l: (typeof session.lokaty)[number]) => l.od + l.dni * DAY;
    const interest = (l: (typeof session.lokaty)[number]) => Math.floor((l.kwota * l.procent) / 100);
    const ready = session.lokaty.filter((l) => ends(l) <= now);
    const waiting = session.lokaty.filter((l) => ends(l) > now);
    const left = (l: (typeof session.lokaty)[number]) => {
      const h = Math.ceil((ends(l) - now) / 3_600_000);
      return h >= 24 ? `${Math.floor(h / 24)} d ${h % 24} h` : `${h} h`;
    };
    const lines = [
      ...ready.map((l) => `• ${l.kwota} monet (+${l.procent}%) – gotowa, odbierzesz ${l.kwota + interest(l)}`),
      ...waiting.map((l) => `• ${l.kwota} monet (+${l.procent}%) – zostało ${left(l)}`),
    ];
    const buttons: string[] = [];
    const acts: (() => void)[] = [];
    if (ready.length) {
      const sum = ready.reduce((s, l) => s + l.kwota + interest(l), 0);
      buttons.push(`💰 Odbierz ${sum} monet`);
      acts.push(() => {
        for (const l of ready) {
          session.coins += l.kwota;
          earn(interest(l));
        }
        session.lokaty = waiting;
        this.emitHud();
        this.save();
        this.toast(`Odebrałeś ${sum} monet z odsetkami!`, 2500);
      });
    }
    if (session.lokaty.length < BANK.maksLokat && session.coins >= BANK.minKwota) {
      buttons.push('📈 Załóż lokatę');
      acts.push(() => this.newDeposit(title));
    }
    if (waiting.length) {
      buttons.push('Zerwij lokatę (bez odsetek)');
      acts.push(() => this.breakDeposit(title, waiting, left));
    }
    buttons.push('💎 Diamenty');
    acts.push(() => this.buyDiamond(title));
    buttons.push('Wyjdź');
    this.dialog({
      title,
      text: `Masz ${session.coins} monet.${lines.length ? `\n\nTwoje lokaty:\n${lines.join('\n')}` : '\n\nOddaj nam monety na kilka dni, a oddamy więcej! Odebrać możesz w każdym banku.'}`,
      buttons,
      onChoose: (i) => acts[i]?.(),
    });
  }

  /** Diamonds (premium currency): for coins now, for real money later. */
  private buyDiamond(title: string) {
    const d = DIAMENT;
    const fmt = (n: number) => n.toLocaleString('pl-PL');
    this.dialog({
      title,
      text: `💎 Diament to waluta premium. U woźnicy za ${d.dowolneMiasto} 💎 pojedziesz do dowolnego miasta, w którym już byłeś, a za kolejny ${d.szybciej} 💎 dojedziesz ${d.razySzybciej}× szybciej.\n\nCena: ${fmt(d.monet)} monet. ${DIAMENT_WSPIERAJACY}\n\nMasz ${fmt(session.coins)} monet i ${session.diamenty} 💎.`,
      buttons: [`Kup za ${fmt(d.monet)} 💰`, 'Nie teraz'],
      onChoose: (i) => {
        if (i === 0) {
          if (session.coins < d.monet) return this.toast(`Za mało monet – diament kosztuje ${fmt(d.monet)}.`, 2500);
          spend(d.monet);
          session.diamenty++;
          this.emitHud();
          this.save();
          this.toast(`💎 Masz ${session.diamenty} ${session.diamenty === 1 ? 'diament' : 'diamenty'}!`, 2500);
        }
      },
    });
  }

  private newDeposit(title: string) {
    this.dialog({
      title,
      text: `Na jak długo? Lokatę można założyć od ${BANK.minKwota} do ${BANK.maksKwota} monet.`,
      buttons: [...LOKATY.map((l) => `${l.nazwa}: +${l.procent}%`), 'Anuluj'],
      onChoose: async (i) => {
        const l = LOKATY[i];
        if (!l) return;
        this.scene.pause();
        const max = Math.min(session.coins, BANK.maksKwota);
        const txt = await askText('🏦 Lokata ' + l.nazwa, `Ile monet wpłacasz? Masz ${session.coins}. Po ${l.dni} ${l.dni === 1 ? 'dniu' : 'dniach'} dostaniesz ${l.procent}% więcej.`, String(max), { value: String(max), ok: 'Wpłacam', number: true });
        this.scene.resume();
        consumeAttack();
        if (txt === null) return;
        const kwota = Math.floor(Number(txt.replace(/\s/g, '')) || max);
        if (kwota < BANK.minKwota || kwota > max) {
          this.toast(`Kwota musi być od ${BANK.minKwota} do ${max} monet.`, 2500);
          return;
        }
        let now: number;
        try {
          now = new Date(await api.now()).getTime();
        } catch {
          this.toast('Brak połączenia z bankiem – spróbuj za chwilę.', 2500);
          return;
        }
        session.coins -= kwota;
        session.lokaty.push({ kwota, od: now, dni: l.dni, procent: l.procent });
        this.emitHud();
        this.save();
        this.toast(`Wpłaciłeś ${kwota} monet ${l.nazwa}. Odbierzesz ${kwota + Math.floor((kwota * l.procent) / 100)}.`, 3000);
      },
    });
  }

  private breakDeposit(title: string, waiting: typeof session.lokaty, left: (l: (typeof session.lokaty)[number]) => string) {
    this.dialog({
      title,
      text: 'Którą lokatę zerwać? Dostaniesz z powrotem same monety, bez odsetek.',
      buttons: [...waiting.map((l) => `${l.kwota} monet (zostało ${left(l)})`), 'Anuluj'],
      onChoose: (i) => {
        const l = waiting[i];
        if (!l) return;
        session.lokaty = session.lokaty.filter((x) => x !== l);
        session.coins += l.kwota;
        this.emitHud();
        this.save();
        this.toast(`Zerwałeś lokatę: wraca ${l.kwota} monet.`, 2500);
      },
    });
  }

  /** A hotel: saves the game here, and the next login starts at this door. */
  private openHotel(p: CityPlace) {
    const here = session.at && session.at.m === this.city.id && Math.hypot(session.at.x - p.door.x, session.at.y - p.door.y) < 4;
    const title = `🏨 ${p.name}`;
    // In the hotel where the hero sleeps the chest (the same one as at home) is in the room.
    const chest = here ? ['📦 Skrzynia w pokoju'] : [];
    if (session.coins < HOTEL_CENA) {
      this.dialog({
        title, text: `Nocleg kosztuje ${HOTEL_CENA} monet, a masz ${session.coins}. Recepcjonista kręci głową.`, buttons: [...chest, 'OK'],
        onChoose: (i) => (chest.length && i === 0 ? this.openChest('w pokoju hotelowym') : undefined),
      });
      return;
    }
    this.dialog({
      title,
      text: `Nocleg z zapisem gry kosztuje ${HOTEL_CENA} monet (masz ${session.coins}). Po wczytaniu postaci zaczniesz właśnie tutaj.\n\n${`Wyśpisz się: pełne zdrowie, ${HOTEL_PREMIA.niebieskichSerc} niebieskie serduszka i o ${Math.round(HOTEL_PREMIA.szybciej * 100)}% szybszy krok przez ${HOTEL_PREMIA.minut} minut.`}${here ? '\n\nTo twój obecny hotel – w pokoju czeka twoja skrzynia.' : ''}`,
      buttons: [`🛏 Śpię tu (${HOTEL_CENA} 💰)`, ...chest, 'Nie teraz'],
      onChoose: (i) => {
        if (chest.length && i === 1) return this.openChest('w pokoju hotelowym');
        if (i !== 0) return;
        spend(HOTEL_CENA);
        session.at = { m: this.city.id, x: p.door.x, y: p.door.y };
        this.player.heal(PLAYER.maxHp);
        // Well rested: blue hearts and faster walking for a while.
        const until = Date.now() + HOTEL_PREMIA.minut * 60_000;
        {
          this.player.extra = HOTEL_PREMIA.niebieskichSerc * 2;
          this.player.extraUntil = until;
        }
        this.player.boost = HOTEL_PREMIA.szybciej;
        this.player.boostUntil = until;
        this.emitHud();
        this.save();
        this.toast(`🛏 Wyspany! Gra zapisana. ${HOTEL_PREMIA.niebieskichSerc} niebieskie serduszka i szybszy krok na ${HOTEL_PREMIA.minut} minut.`, 3500);
      },
    });
  }

  private sleepInTent(x: number, y: number) {
    session.at = { m: this.city.id, x, y };
    this.player.heal(Math.round(PLAYER.maxHp / 2));
    this.emitHud();
  }

  /** A campsite stays in play, whether paying or using a sleeping bag. */
  private openCamp(p: CityPlace) {
    const useBag = !!this.nextBag();
    const price = useBag ? 0 : NAMIOT.cenaPola;
    const cost = useBag
      ? tx('Własny śpiwór wystarczy. Zużyjesz jedną noc.', 'Use one night from your sleeping bag for a free stay.')
      : price ? tx(`Nocleg kosztuje ${price} monet. Masz ${session.coins}.`, `A night costs ${price} coins. You have ${session.coins}.`)
      : tx('Nocleg jest bezpłatny.', 'Your stay is free.');
    const action = useBag ? tx('Rozwijam śpiwór', 'Use sleeping bag')
      : price ? tx(`Śpię tu (${price} 💰)`, `Stay (${price} 💰)`) : tx('Śpię tu', 'Stay');
    this.dialog({
      title: `⛺ ${p.name}`,
      text: cost + tx(' Odzyskasz połowę maksymalnego zdrowia i zapiszesz grę.', ' Recover half your maximum health and save your game.'),
      buttons: [action, tx('Nie teraz', 'Not now')],
      onChoose: i => {
        if (i !== 0) return;
        if (price && session.coins < price) return this.toast(tx('Za mało monet.', 'Not enough coins.'), 2500);
        if (price) spend(price);
        if (useBag && !this.wearTent(true)) return;
        this.sleepInTent(p.door.x, p.door.y);
        this.save();
      },
    });
  }

  /** DIY and sports shops: tents (a small one for 20 nights, a super one for 500). */
  private openGearShop(p: CityPlace) {
    const kinds = NAMIOT.rodzaje;
    const nights = session.namioty.reduce((sum, t) => sum + t.left, 0);
    const have = nights ? tx(` Pozostałe noce w śpiworach: ${nights}.`, ` Sleeping bag nights left: ${nights}.`) : '';
    const description = tx('W lesie lub na polu otwórz Kufer i wybierz „Śpij i zakończ grę”. Śpiwór nie zajmuje miejsca w plecaku.',
      'In a forest or field, open the Trunk and choose “Sleep and exit”. Sleeping bags take up no backpack slots.');
    // The axe: buy one, or sharpen a blunt one.
    const toolItems = [ ...this.kamienWSklepie(), ...(this.sellsAxe(p) ? [item('siekiera')!] : []), item('kilof')! ].filter(it => !owns(it.id));
    const fixes = repairable().filter(id => item(id)?.miejsce === 'bron');
    const tools: [string, () => void][] = toolItems.map(it => [this.label(it), () => this.buy(it)]);
    const entries: ShopEntry[] = [
      ...fixes.map((id, i): ShopEntry => ({ id: `repair:${id}`, index: tools.length + kinds.length + i,
        name: shopName(item(id)!), category: 'services', picture: itemPictureUrl(id),
        description: tx('Warsztat budowlany naprawi twoją broń i narzędzia.', 'Repair your weapons and tools.'),
        stats: [[tx('Wytrzymałość', 'Durability'), `${condition(id)!.left}/${condition(id)!.max}`]], price: repairCost(id), action: tx('Napraw', 'Repair'), refresh: true })),
      ...tools.map((_, i) => ({ ...shopItem(toolItems[i], i, this.cenaDla(toolItems[i])),
        available: () => !owns(toolItems[i].id) })),
      ...kinds.map((k, i): ShopEntry => ({ id: `tent:${i}`, index: tools.length + i, name: tx(k.nazwa, k.nazwaEn),
        category: 'supplies', picture: itemAssetUrl(`tent:${i}`), description,
        stats: [[tx('Noclegi', 'Nights'), String(k.noclegow)]], price: k.cena, action: tx('Kup', 'Buy'), refresh: true })),
    ];
    this.shopDialog(p, {
      title: p.name,
      text: tx(`Śpiwory na wyprawę. ${description} Każdy nocleg zużywa jedną noc. Kilofem wydobędziesz żelazo. Masz ${session.coins} monet.`,
        `Sleeping bags for your travels. ${description} Each stay uses one night. Mine iron with a pickaxe. You have ${session.coins} coins.`) + have,
      buttons: [...tools.map(([l]) => l),
        ...kinds.map((k) => tx(`${k.nazwa} · ${k.noclegow} nocy – ${k.cena} monet`, `${k.nazwaEn} · ${k.noclegow} nights – ${k.cena} coins`)),
        ...fixes.map(id => tx(`Napraw: ${item(id)!.nazwa} – ${repairCost(id)} monet`, `Repair ${shopName(item(id)!)} – ${repairCost(id)} coins`)), tx('Wyjdź', 'Exit')],
      icons: [...toolItems.map(it => itemTexture(it.id)), ...kinds.map(() => null), ...fixes.map(id => itemTexture(id)), null],
      onChoose: (i) => {
        if (tools[i]) return tools[i][1]();
        const fix = fixes[i - tools.length - kinds.length];
        if (fix) return this.repairItem(fix);
        const k = kinds[i - tools.length];
        if (!k) return;
        if (session.coins < k.cena) return this.toast(tx(`Za mało monet – ${k.nazwa.toLowerCase()} kosztuje ${k.cena}.`, `You need ${k.cena} coins.`), 2500);
        spend(k.cena);
        session.namioty.push({ max: k.noclegow, left: k.noclegow });
        this.emitHud();
        this.save();
        this.toast(tx(`Kupiono: ${k.nazwa} (${k.noclegow} nocy). Kufer → Śpij i zakończ grę.`,
          `${k.nazwaEn} purchased for ${k.noclegow} nights. Trunk → Sleep and exit.`), 3000);
      },
    }, entries, () => this.openGearShop(p), tx('Narzędzia i wyposażenie na wyprawę.', 'Tools and travel gear.'));
  }

  /** Mechanics buy iron ore/wood and repair owned equipment. */
  private openWorkshop(p: CityPlace, tab = 0) {
    const fixes = repairable();
    // Atlas bestiariusza, etap 2b: talizmany z trofeów (content/talizmany.ts).
    const przepisy = PRZEPISY_TALIZMANOW.filter((r) => item(r.przedmiot));
    const skladniki = (r: PrzepisTalizmanu) => r.skladniki.map((s) => `${goodsName(s.co)} ${Math.min(fruitCount(s.co), s.ile)}/${s.ile}`).join(', ');
    const brakuje = (r: PrzepisTalizmanu) => r.skladniki.some((s) => fruitCount(s.co) < s.ile);
    const entries: ShopEntry[] = tab === 0 ? fixes.map((id, index) => ({
      id: `repair:${id}`, index, name: shopName(item(id)!), category: 'services',
      picture: itemPictureUrl(id), description: tx('Mechanik przywróci sprzętowi pełną wytrzymałość.', 'Restore full durability.'),
      stats: [[tx('Wytrzymałość', 'Durability'), `${condition(id)!.left}/${condition(id)!.max}`]],
      price: repairCost(id), action: tx('Napraw', 'Repair'), refresh: true,
    })) : przepisy.map((r, index) => ({
      id: `talizman:${r.przedmiot}`, index, name: item(r.przedmiot)!.nazwa, category: 'magic',
      picture: itemPictureUrl(r.przedmiot), icon: '🔩', description: item(r.przedmiot)!.opis ?? '',
      stats: [[tx('Trofea', 'Trophies'), skladniki(r)]],
      ingredients: r.skladniki.map(s => goodsName(s.co) + ' × ' + s.ile).join(', '),
      price: r.zloto, action: tx('WYTWÓRZ', 'MAKE'), refresh: true,
      disabledReason: brakuje(r) ? tx('Brakuje trofeów: ', 'Missing trophies: ') + skladniki(r) : undefined,
    }));
    const text = tab === 0 ? tx('Napraw sprzęt u mechanika. Jeśli jest sprawny, naprawa nie jest potrzebna.', 'Only damaged items need repairs.')
      : tx('Mechanik złoży talizman z trofeów stworów i twojej dopłaty. Trofea sprzedasz też w każdym sklepie.', 'The mechanic will put a talisman together from creature trophies and your payment. Any shop also buys trophies.');
    this.shopDialog(p, {
      title: tx(`Warsztat — ${p.name}`, `Workshop — ${p.name}`), text,
      tabs: { labels: [tx('Naprawy', 'Repairs'), tx('Wytwórz', 'Craft')], active: tab },
      buttons: [...entries.map(e => e.name), 'Wyjdź'],
      onChoose: (i, quantity = 1) => {
        if (i < 0) return this.openWorkshop(p, -1 - i);
        if (i >= entries.length) return;
        if (tab === 0) this.repairItem(fixes[i]);
        else this.wytworzTalizman(przepisy[i]);
      },
    }, entries, () => this.openWorkshop(p, tab), text, 'workshop');
  }

  /** Talisman from trophies (atlas stage 2b): ingredients and gold are taken only when the item fits in the backpack. */
  private wytworzTalizman(r: PrzepisTalizmanu) {
    const p = item(r.przedmiot);
    if (!p) return;
    if (r.skladniki.some((s) => fruitCount(s.co) < s.ile)) { this.toast(tx('Brakuje trofeów.', 'Not enough trophies.')); return; }
    if (session.coins < r.zloto) { this.toast(tx('Brakuje złota.', 'Not enough gold.')); return; }
    if (bagFull()) { this.toast(tx('Plecak pełny – zrób miejsce na talizman.', 'Backpack full – make room for the talisman.')); return; }
    for (const s of r.skladniki) takeFruit(s.co, s.ile);
    if (!addItem(r.przedmiot)) { for (const s of r.skladniki) for (let k = 0; k < s.ile; k++) addFruit(s.co); return; }
    spend(r.zloto);
    this.emitHud();
    this.save();
    this.toast(tx(`🔩 Gotowe: ${p.nazwa} – załóż go w Kufrze na miejsce talizmanu.`, `🔩 Done: ${p.nazwa} – wear it in a talisman slot in the Trunk.`), 3200);
  }

  /** Exchange the recipe's ingredient group and money for a saved item; failures take nothing. */
  private openProducer(p: CityPlace) {
    const r = producerRecipe(p.name);
    if (!r) return;
    const count = foodCount(r.item);
    const ingredient = r.group === 'owoce' ? tx('owoców', 'fruit') : tx('warzyw', 'vegetables');
    const food = tx(r.name, shopName(item(r.item)!));
    this.shopDialog(p, {
      title: tx(`Wytwórca — ${p.name}`, `Food stall — ${p.name}`),
      text: `Przynieś ${r.amount} ${ingredient} i ${r.coins} monet.`,
      buttons: [`${r.icon} Wytwórz: ${r.name}`, 'Wyjdź'],
      onChoose: i => {
        if (i !== 0) return;
        if (session.coins < r.coins) return this.toast(tx(`Za mało monet — potrzeba ${r.coins}.`, `You need ${r.coins} coins.`));
        if (groupCount(r.group) < r.amount) return this.toast(tx(`Za mało ${ingredient} — potrzeba ${r.amount}, masz ${groupCount(r.group)}.`, `You need ${r.amount} ${ingredient}. You have ${groupCount(r.group)}.`));
        const previous = structuredClone(gear.resources);
        takeGroup(r.group, r.amount);
        if (!addItem(r.item)) {
          gear.resources = previous;
          return this.toast(tx('Plecak pełny! Zrób miejsce na przygotowane jedzenie.', 'Backpack full! Make room for the food.'));
        }
        spend(r.coins);
        this.emitHud(); this.save();
        this.toast(tx(`${r.icon} Gotowe: ${r.name}! Masz ${foodCount(r.item)}.`, `${r.icon} ${food} ready! You have ${foodCount(r.item)}.`));
      },
    }, [{ id: `make:${r.item}`, index: 0, name: food, category: 'food', picture: itemPictureUrl(r.item), icon: r.icon,
      description: tx(`Przynieś ${GRUPY[r.group].nazwa.toLowerCase()} i zapłać za przygotowanie. ${r.group === 'warzywa' ? 'Burger jest wyłącznie warzywny. ' : ''}Jedzenie leczy po miksturach i jadalnych zbiorach; możesz też zachować je do zadań.`,
        `Bring ${ingredient} and pay for preparation. Save the food for quests or use it to heal after potions and edible crops.`),
      stats: [[tx(GRUPY[r.group].nazwa, r.group === 'owoce' ? 'Fruit' : 'Vegetables'), `${groupCount(r.group)}/${r.amount}`], [tx('Masz', 'Owned'), String(count)],
        [tx('Leczenie', 'Healing'), tx(`+${r.hearts} ${r.hearts === 1 ? 'serce' : r.hearts < 5 ? 'serca' : 'serc'}`, `+${r.hearts} ♥`)]],
      available: quote => producerRecipe(p.name) === r && r.coins === quote.price, price: r.coins, costNote: `${r.amount} ${ingredient.toUpperCase()}`, action: tx('Wytwórz', 'Craft'), badge: String(count), refresh: true }],
    () => this.openProducer(p), 'Przynieś składniki. Wytwórca przygotuje jedzenie na drogę.');
  }

  private bagName(max: number) {
    return max > 20 ? tx('Super śpiwór', 'Super sleeping bag') : tx('Śpiwór', 'Sleeping bag');
  }

  tentsText() {
    return session.namioty.map(t => `${this.bagName(t.max)} ${t.left}/${t.max}`).join(', ');
  }

  private nextBag() {
    return session.namioty.filter(t => t.left > 0).sort((a,b) => a.left-b.left)[0];
  }

  private wearTent(notify = false) {
    const t = this.nextBag();
    if (!t) return false;
    if (--t.left === 0) session.namioty.splice(session.namioty.indexOf(t), 1);
    if (notify) {
      const name = this.bagName(t.max);
      this.toast(t.left ? `${name} · ${t.left}/${t.max}`
        : tx(`${name} się zużył.`, `${name} wore out.`), 3000);
    }
    return true;
  }

  tentSpot(): { ok: boolean; why: string } {
    if (!this.nextBag()) return { ok:false, why:tx('Potrzebujesz śpiwora.', 'You need a sleeping bag.') };
    if (this.inCombat() || this.musicState()?.combat) return { ok:false, why:tx('Nie w trakcie walki!', 'Not during combat!') };
    if (this.pojazd) return { ok:false, why:tx('Najpierw zsiądź.', 'Dismount first.') };
    const p = this.player;
    if (this.leaving || this.travelling || p.isDead || this.wHali || this.story.busy || this.czynnosc ||
        this.witam || p.unikDo || p.stunnedUntil > this.time.now || demo.on || makieta || !this.ludzik3d ||
        artilleryTransit.active || loadingGame() || this.scene.isPaused()) {
      return { ok:false, why:tx('Teraz nie możesz biwakować.', 'You cannot camp right now.') };
    }
    if (this.loch || p.level || !this.city.areaKindsAt(p.x,p.y+FEET.dy).some(k => NAMIOT.gdzie.includes(k))) {
      return { ok:false, why:tx('Śpiwór rozłożysz w lesie albo na polu.', 'Use a sleeping bag in a forest or field.') };
    }
    return { ok:true, why:'' };
  }

  pitchTent() {
    if (this.nocleg) return;
    // closeCharacter has already delivered the drops, woken the loop and refreshed gear.
    const spot = this.tentSpot();
    if (!spot.ok || !this.ludzik3d) return this.toast(spot.why, 2500);
    this.hideInteraction();
    this.wyczyscCelowanie();
    const p = this.player;
    p.vel.set(0,0);
    const camp = new Biwak(this, this.ludzik3d, !!gear.equip.helm, this.nextBag().max > 20);
    piec.zwroc();
    wynajem.zwrot();
    this.ludzik3d?.p01.wybierz();
    this.nocleg = new Nocleg(camp, p.x, p.y, () => this.backToMenu());
    this.scene.setVisible(false, 'ui');
  }

  private updateCamp(delta: number, now: number) {
    const n = this.nocleg!, p = this.player;
    const spot = this.tentSpot();
    if (!spot.ok || !n.current || p.x !== n.x || p.y !== n.y) {
      this.endCamp();
      if (!p.isDead) this.toast(spot.why || tx('Biwak przerwany.', 'Camping interrupted.'), 2200);
      return;
    }
    const result = n.camp.update(p, this.kameraTerenu?.quarter ?? 0, delta, now);
    const cam = this.cameras.main;
    const zoom = Math.min(cam.width,cam.height)/78;
    if (cam.zoomX < zoom) {
      const z = Math.min(zoom, cam.zoomX * (1+Math.min(100, delta)/1100));
      cam.setZoom(z,z*this.cameraPitch());
    }
    if (result === 'failed') {
      this.endCamp();
      this.toast(tx('Biwak przerwany.', 'Camping interrupted.'), 2200);
    } else if (result === 'asleep') {
      if (!this.wearTent()) return this.endCamp();
      this.keepFog();
      session.tu = live() ? this.miejsceZapisu() : null;
      this.sleepInTent(p.x,p.y);
      void n.finish(p.hp, Promise.all(this.beats));
    }
  }

  private interruptCamp() {
    if (!this.nocleg?.settled) this.endCamp();
  }

  private endCamp() {
    if (!this.nocleg) return;
    this.nocleg.destroy();
    this.nocleg = undefined;
    if (this.scene.isActive('ui')) this.scene.setVisible(true, 'ui');
    this.fitZoom();
  }

  /** Rides to another station: loads its map and starts there. */
  /** The station the hero leaves from (for the ride screen). */
  /** Adds a station to the places a diamond ride can go back to. */
  private remember(s: Stop) {
    session.byl = [...session.byl.filter((b) => b.key !== s.key), s].slice(-40);
  }

  private stationHere() {
    let best: CityPlace | null = null;
    for (const p of this.city.places) {
      if (p.kind !== 'station') continue;
      if (!best || Math.hypot(p.door.x - this.player.x, p.door.y - this.player.y) < Math.hypot(best.door.x - this.player.x, best.door.y - this.player.y)) best = p;
    }
    return best?.name ?? mapName(this.city.id);
  }

  private travel(t: Offer, times = 1, diamonds = 0, warta = false) {
    if (this.travelling) return;
    this.travelling = true;
    if (t.price) spend(t.price);
    // Remember where we set off from and where we go: a diamond takes the hero back later.
    const from = this.city.toLatLon(this.player.x, this.player.y);
    const here = t.statek ? (this.portHere()?.nazwa ?? mapName(this.city.id)) : this.stationHere();
    if (!warta) {
      const mapa = wlasciciel(this.city, this.player.x, this.player.y).id;
      this.remember({ name: here, ...from, key: `${mapa}|${here}`, mapId: mapa, mapName: mapName(mapa) });
      this.remember(t.to);
    }
    this.emitHud();
    this.keepFog();
    this.toast(warta ? tx('W drodze · ', 'On the way · ') + t.to.name : t.statek ? `⛴ Płyniemy do: ${t.to.name}…` : `🐴 Jedziemy do: ${t.to.name}…`, 3000);
    const cam = this.cameras.main;
    cam.fadeOut(900, 0, 0, 0);
    Promise.all([getSurfaceMap(t.to.lat, t.to.lon), new Promise((ok) => this.time.delayedCall(1000, ok))])
      .then(async ([initial]) => {
        let city = initial;
        const st = t.statek || warta ? undefined : city.places.find((q) => q.kind === 'station' && q.name === t.to.name);
        const to = st ? st.door : city.fromLatLon(t.to.lat, t.to.lon);
        await city.ensure(to.x, to.y, LOAD_RADIUS);
        // A spot on the platform/street/quay the hero can walk away from (not an island between the tracks).
        if (warta && !city.isFree(to.x,to.y+4,3,2)) throw Error(tx('Posterunek jest niedostępny.', 'The post is inaccessible.'))
        session.arrive = warta
          ? [1,-1].map(side=>({x:to.x+side*4*PX_PER_M,y:to.y})).find(a=>prostoDoWarty(city,to,a)) ?? to
          : st || t.statek ? city.reachableNear(to.x, to.y) : city.arrivalNear(to.x, to.y);
        // The actual platform/free landing can be across a sector or prepared-map
        // boundary. Save and start in its owner, not in the nominal city's sector.
        const landing = await surfacePosition({ m: city.id, ...session.arrive });
        city = landing.city;
        session.arrive = { x: landing.at.x, y: landing.at.y };
        await city.ensure(session.arrive.x, session.arrive.y, LOAD_RADIUS);
        // The ride takes time (WOZNICA/POCIAG km/h in a straight line, journey.ts); its station is the load point at once.
        session.at = { m: city.id, x: session.arrive.x, y: session.arrive.y };
        session.tu = { ...session.at };
        if (!session.immortal) {
          await syncClock();
          const start = serverNow();
          session.jazda = t.statek
            ? { from: here, to: t.to.name, km: t.km, start, end: start + rideMs(t.km, times, PROM.kmh), statek: true }
            : { from: this.stationHere(), to: t.to.name, km: t.km, start, end: start + rideMs(t.km, times, rideKmh(t.train)), train: !!t.train };
          saveNow(this.player.hp).catch(() => {});
          await Promise.all([prepareMap(city), showJourney(session.jazda)]);
          session.jazda = null;
        } else await prepareMap(city);
        saveNow(this.player.hp).catch(() => {});
        session.hp = this.player.hp;
        this.justRode = warta ? 'warta' : true;
        this.game.registry.set('city', city);
        this.scene.stop('ui');
        this.scene.restart();
      })
      .catch((e: Error) => {
        // Could not load that map: the money (and diamonds) come back.
        if (t.price) {
          earn(t.price);
          session.stats.earned -= t.price;
          session.stats.spent -= t.price;
        }
        session.diamenty += diamonds;
        this.travelling = false;
        cam.fadeIn(300);
        this.toast(warta ? tx('Przejazd niedostępny. Spróbuj ponownie.', 'Ride unavailable. Try again.') : `${t.statek ? 'Kapitan' : 'Woźnica'} nie znalazł drogi: ${e.message}`);
        this.emitHud();
      });
  }

  /**
   * Saved spots of the neighbouring world sectors, on the map we walk on now: the line between sectors is crossed
   * without a new scene (map/sektory.ts), so everything nearby has to be told in this map's coordinates.
   */
  private zMapySasiada() {
    const st = session.story;
    for (const o of [session.at, st.target, st.dragon, st.luska, st.proby?.gang, st.proby?.spot]) {
      const q = o && o.m !== this.city.id && naTeMape(this.city, o.m, o);
      if (!q) continue;
      const f = o as { fx?: number; fy?: number };
      if (f.fx !== undefined && f.fy !== undefined) {
        const p = naTeMape(this.city, o.m, { x: f.fx, y: f.fy });
        if (p) { f.fx = p.x; f.fy = p.y; }
      }
      o.m = this.city.id; o.x = q.x; o.y = q.y;
    }
    const u = wynajem.aktywny, q = u && u.mapa !== this.city.id && naTeMape(this.city, u.mapa, u);
    if (u && q) { u.mapa = this.city.id; u.x = q.x; u.y = q.y; }
  }

  private checkingBorder = false;
  /** Only prepared maps (Lublin, the station towns) have an edge one walks over; the world goes on (map/sektory.ts). */
  private crossBorder(now: number) {
    if(mapyPortow.get(this.city.id)?.virtual)return; // A carrier hall has no walkable border with an airport.
    if (this.travelling || this.checkingBorder || demo.on || makietaWzgorz() || this.city.loch || now < this.crossAt || this.player.isDead) return;
    this.crossAt = now + 500;
    this.checkDroga();
    const { x, y } = this.player;
    let ll = this.city.toLatLon(x, y);
    const source = this.city;
    if (!worldOrigin(source.id)) {
      const f = this.player.facing;
      const d = GRANICA.wyjscieM * PX_PER_M;
      if (this.player.vel.lengthSq() !== 0 && !source.insideCity(x + f.x * d, y + f.y * d)) {
        this.pushOut += 0.5;
        if (this.pushOut < GRANICA.wyjscieS) return;
        ll = source.toLatLon(x + f.x * d * 3, y + f.y * d * 3);
      } else {
        this.pushOut = 0;
      }
    }
    this.checkingBorder = true;
    void getSurfaceMap(ll.lat, ll.lon).then(async target => {
      if (!this.sys.isActive() || this.city !== source || this.travelling || this.player.isDead || target.id === source.id) return;
      // The world is one endless map: the ground ahead is already streaming in, nothing to load again.
      if (worldOrigin(source.id) && worldOrigin(target.id)) return;
      // A cold regional index may have arrived after the player moved. Never rewind the walk.
      if (worldOrigin(source.id)) {
        ll = source.toLatLon(this.player.x, this.player.y);
        if ((await getSurfaceMap(ll.lat, ll.lon)).id !== target.id) return;
      }
      this.walkOnto(ll, target.id === 'lublin' ? '🏰 Wchodzisz do Lublina.' : '🌍 Idziesz dalej.');
    }).catch(() => { this.crossAt = this.time.now + 10_000; })
      .finally(() => { this.checkingBorder = false; });
  }

  // ---------------------------------------------------------------- the testers' teleport stone (content/kamienTeleportacji.ts)

  /** Asks the server once per login who may have the stone; the one it was given to finds it in the backpack. */
  private async przygotujKamien() {
    const token = session.token;
    if (demo.on || makieta || !token) return;
    if (kamien.token !== token) {
      try {
        const stan = await api.kamienTeleportacji(token);
        if (session.token !== token) return;
        Object.assign(kamien, { token, stan });
      } catch { return; } // offline: asked again on the next map
    }
    if (kamien.stan !== 'dar' || session.flagi[KAMIEN] || !this.sys.isActive() || artilleryTransit.active) return;
    if (!owns(KAMIEN) && !addItem(KAMIEN)) return; // a full backpack: every shop sells it, and it is tried again at the next login
    session.flagi[KAMIEN] = 1;
    this.gearChanged();
    this.save(true);
    this.time.delayedCall(4500, () => this.toast(KAMIEN_TEKSTY.prezent, 6000));
  }

  /** What stands in the way of the stone right now ('' = nothing). */
  private kamienNie(): string {
    if (!kamien.stan) return KAMIEN_TEKSTY.niedostepny;
    if (this.inCombat() || this.musicState()?.combat) return tx('Nie w trakcie walki!', 'Not during combat!');
    if (this.loch || mapyPortow.get(this.city.id)?.virtual) return tx('Najpierw wyjdź na powierzchnię.', 'Go back to the surface first.');
    if (this.pojazd) return tx('Najpierw zsiądź.', 'Dismount first.');
    if (this.leaving || this.travelling || this.player.isDead || this.wHali || this.nocleg || this.story.busy || this.czynnosc ||
        this.witam || demo.on || makieta || artilleryTransit.active || loadingGame()) return tx('Nie teraz.', 'Not right now.');
    return '';
  }

  /** „Użyj” in the backpack: coordinates as copied from Google, then the nearest place where the hero can stand. */
  async uzyjKamienia() {
    const nie = owns(KAMIEN) ? this.kamienNie() : KAMIEN_TEKSTY.niedostepny;
    if (nie) return this.toast(nie, 2500);
    if (this.scene.isPaused()) return;
    this.scene.pause();
    let cel: LatLon | null = null;
    try {
      let tekst = '', info = KAMIEN_TEKSTY.pytanie;
      while (!cel) {
        const t = await askText(KAMIEN_TEKSTY.okno, info, '51.2477, 22.5678', { value: tekst, ok: KAMIEN_TEKSTY.przenies, upper: false });
        if (!t) break;
        cel = odczytajWspolrzedne(tekst = t);
        info = KAMIEN_TEKSTY.zle;
      }
    } finally {
      this.scene.resume();
      resetKeys();
    }
    // resume() is only queued here: the scene still counts as paused until the next frame.
    if (!cel || !(this.sys.isActive() || this.sys.isPaused())) return;
    const wciazNie = this.kamienNie();
    if (wciazNie) return this.toast(wciazNie, 2500);
    this.teleportuj(cel);
  }

  /** No ride, no fee, no „metres walked” (the hero is simply made anew on the other map); the hotel stays the load point. */
  private teleportuj(cel: LatLon) {
    const token = session.token;
    this.travelling = true;
    this.keepFog();
    this.toast(KAMIEN_TEKSTY.szuka, 4000);
    const cam = this.cameras.main;
    cam.fadeOut(700, 0, 0, 0);
    let czas = 0;
    const przygotuj = async () => {
      const w = await ladowisko(cel, getSurfaceMap);
      if (!w) throw Error(KAMIEN_TEKSTY.brak);
      // The landing can lie across a map border: the map that owns it takes over, like after a ride.
      const { city, at } = await surfacePosition({ m: w.city.id, x: w.x, y: w.y });
      await city.ensure(at.x, at.y, 420 * PX_PER_M);
      return { city, at };
    };
    Promise.race([przygotuj(), new Promise<never>((_, zle) => { czas = window.setTimeout(() => zle(Error(KAMIEN_TEKSTY.dlugo)), 90_000); })])
      .then(async ({ city, at }) => {
        if (session.token !== token || !this.sys.isActive() || this.player.isDead) return;
        session.arrive = { x: at.x, y: at.y };
        session.tu = { m: city.id, x: at.x, y: at.y };
        await prepareMap(city);
        if (session.token !== token || !this.sys.isActive()) return;
        saveNow(this.player.hp).catch(() => { /* saved again with the next save point */ });
        this.walkedIn = KAMIEN_TEKSTY.jestes;
        this.game.registry.set('city', city);
        this.scene.stop('ui');
        this.scene.restart();
      })
      .catch((e: Error) => {
        if (session.token !== token || !this.sys.isActive()) return;
        session.arrive = null;
        session.tu = this.miejsceZapisu();
        this.travelling = false;
        cam.fadeIn(300);
        this.toast(KAMIEN_TEKSTY.nieUdalo + e.message, 4000);
      })
      .finally(() => clearTimeout(czas));
  }

  /** Restarts the scene on another map with the hero at (lat, lon) – no coach, no fee. */
  private walkOnto(ll: { lat: number; lon: number }, word: string) {
    this.travelling = true;
    this.keepFog();
    const cam = this.cameras.main;
    cam.fadeOut(500, 0, 0, 0);
    getSurfaceMap(ll.lat, ll.lon)
      .then(async (city) => {
        const to = city.fromLatLon(ll.lat, ll.lon);
        await city.ensure(to.x, to.y, LOAD_RADIUS);
        if (mapyPortow.has(this.city.id) && worldOrigin(city.id) && !worldCovered(city,ll.lat,ll.lon))
          throw Error(tx('Brak dalszej mapy. Pieczęć działa w hali.', 'Map unavailable. Use the return seal in the hall.'));
        const crossing=this.currentStructure()?.key;
        const level=city.crossings?.restore(this.player.level,to.x,to.y+FEET.dy,crossing);
        if(this.player.level&&!level)throw Error(tx('Brak dalszego odcinka','Missing continuation'));
        session.arrive = level ? {...to,level,crossing} : city.heroFree(to.x, to.y+FEET.dy, FEET.hw, FEET.hh) ? to : city.reachableNear(to.x, to.y);
        session.tu = { m: city.id, ...session.arrive };
        await prepareMap(city);
        session.hp = this.player.hp;
        this.walkedIn = word;
        this.game.registry.set('city', city);
        this.scene.stop('ui');
        this.scene.restart();
      })
      .catch((e: Error) => {
        this.travelling = false;
        this.crossAt = this.time.now + 10_000;
        cam.fadeIn(300);
        this.toast(`Nie da się tu przejść: ${e.message}`);
      });
  }

  /** Finds the hero's house next to the start point and marks it. */
  private setUpHome() {
    const sx = session.startX;
    const sy = session.startY;
    const R = 40 * PX_PER_M;
    let best: Building | null = null;
    let bestD = Infinity;
    for (const b of this.city.query({ x0: sx - R, y0: sy - R, x1: sx + R, y1: sy + R }).buildings) {
      const d = this.city.entranceOf(b);
      const dist = Math.hypot(d.x - sx, d.y - sy);
      if (dist < bestD) {
        bestD = dist;
        best = b;
      }
    }
    this.home = best;
    let at = { x: sx, y: sy - 3 };
    if (best) {
      // A house-sized building gets a homely red roof; a big block keeps its own.
      if (best.x1 - best.x0 < 30 * PX_PER_M && best.y1 - best.y0 < 30 * PX_PER_M) this.mapView.highlight.set(best, { roof: '#c75b4a', wall: '#f3e2a0' });
      const cx = (best.x0 + best.x1) / 2;
      const cy = (best.y0 + best.y1) / 2;
      // On the roof: the middle of the house if that is inside it, else by the door.
      // On the roof just inside the edge nearest the start point: walk from
      // the start towards the house until we are over its roof.
      let found = false;
      for (const t of [{ x: cx, y: cy }, this.city.entranceOf(best)]) {
        const dx = t.x - sx;
        const dy = t.y - sy;
        const len = Math.hypot(dx, dy) || 1;
        for (let d = 0; d < len + 40 && !found; d += 2) {
          const x = sx + (dx / len) * d;
          const y = sy + (dy / len) * d;
          if (this.city.buildingAt(x, y) === best) {
            at = { x: x + (dx / len) * 5, y: y + (dy / len) * 5 };
            if (this.city.buildingAt(at.x, at.y) !== best) at = { x, y };
            found = true;
          }
        }
        if (found) break;
      }
    }
    this.homeAt = at;
    // Paint only when the street changes direction on screen. Keep the existing interaction point.
    const road = this.city.kierunekDrogi(at.x, at.y, 45 * PX_PER_M);
    const tex = this.textures.get(TEX.home) as Phaser.Textures.CanvasTexture;
    const sign = this.add.image(at.x, at.y, TEX.home).setData('upright', true).setDepth(1_100_000);
    let last = -1;
    const fitSign = () => {
      const q = this.kameraTerenu?.quarter ?? 0;
      if (q !== last) {
        malujDom(tex.getContext(), skosDomu(road,q));
        tex.refresh();
        last = q;
      }
      const z = this.cameras.main.zoomX / OSTROSC;
      const scale = Math.min(.26, .875 / z);
      if (sign.scaleX !== scale) sign.setScale(scale);
    };
    fitSign();
    this.events.on('postupdate', fitSign);
    this.events.once('shutdown', () => this.events.off('postupdate', fitSign));
  }

  /** A swing that lands on the house (or right by it) opens the door. */
  private hitsHome(x: number, y: number) {
    if (this.home && this.city.buildingAt(x, y) === this.home) return true;
    return Math.hypot(x - this.homeAt.x, y - this.homeAt.y) < 12;
  }

  /** Home: full health, the chest and money kept there. */
  private openHome() {
    const hurt = this.player.hp < PLAYER.maxHp;
    this.player.heal(PLAYER.maxHp);
    this.emitHud();
    // Letters from the Arena Cechu wait in the chest (the ghost's wins of earlier days).
    const listy = this.listyAreny.length;
    this.dialog({
      title: '🏠 Twój domek',
      text: `${hurt ? 'Odpocząłeś w domu – zdrowie w pełni!' : 'Dom, słodki dom.'}\n\nW skrzyni masz ${session.chest.coins} monet i ${session.chest.slots.filter(Boolean).length} rzeczy.${listy ? `\n\nNa skrzyni leży ${listy === 1 ? 'list' : `${listy} listy`} z pieczęcią Cechu Zbrojmistrzów.` : ''}`,
      buttons: ['📦 Otwórz skrzynię', ...(listy ? [`📜 List z Areny${listy > 1 ? ` (${listy})` : ''}`] : []), 'Wyjdź'],
      onChoose: (i) => {
        if (i === 0) this.openChest();
        else if (listy && i === 1) this.otworzListAreny();
      },
    });
  }

  /** The chest (home, or the room of the hotel the hero sleeps in). */
  private openChest(where?: string) {
    this.scene.pause();
    showChest(() => {
      this.scene.resume();
      consumeAttack();
      this.gearChanged();
      this.save();
    }, where);
  }

  /** A riddle with one try (fixed characters); answers are shuffled by `seed`. */
  private askRiddle(
    title: string,
    intro: string,
    z: ZagadkaPL,
    exp: number,
    seed: string,
    after: (right: boolean) => void,
    opts: { coins?: number; then?: (right: boolean) => void; retry?: boolean } = {},
  ) {
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
    const r = rng(h >>> 0);
    const order = z.odpowiedzi.map((_, i) => i).sort(() => r() - 0.5);
    const answers = order.map((i) => tr(z.odpowiedzi[i]));
    const correct = order.indexOf(0);
    const coins = opts.coins ?? 0;
    const prize = [exp ? `${exp} EXP` : '', coins ? tx(`${coins} monet`, `${coins} coins`) : ''].filter(Boolean).join(' + ');
    const rule = opts.retry ? '' : tx('Tylko jedna próba!', 'Only one try!');
    const foot = rule; // no reward told up front (owner 7 Oct 2026)
    void prize;
    this.dialog({
      title,
      text: `${intro}\n\n${tr(z.pytanie)}${foot ? `\n\n${foot}` : ''}`,
      buttons: [...answers, tx('Później', 'Later')],
      onChoose: (i) => {
        if (i >= answers.length) return;
        const right = i === correct;
        after(right);
        if (right) {
          if (exp) session.exp += extraExp(exp,'zagadka',seed.split(':')[0]);
          if (coins) earn(coins);
          session.stats.riddles = (session.stats.riddles ?? 0) + 1;
          this.emitHud();
        }
        this.dialog({
          title: right ? tx('🎉 Brawo!', '🎉 Well done!') : tx('😕 Niestety…', '😕 Not quite…'),
          text: right ? (prize ? `+${prize}` : tx('Dobra odpowiedź!', 'Right answer!')) : opts.retry ? tx('To nie to. Pomyśl jeszcze i spróbuj ponownie.', 'That is not it. Think again and try once more.') : tx(`Dobra odpowiedź to: ${answers[correct]}.`, `The right answer is: ${answers[correct]}.`),
          buttons: ['OK'],
          onChoose: () => opts.then?.(right),
        });
        this.save();
      },
    });
  }

  private otworzOdkrycie(p: Odkrycie) {
    // A passing foe outside the protected area is not a reason to block a safe roadside task.
    if (session.flagi[p.id] || this.duelHp !== null || this.scene.isActive('arena')) return;
    const q = zadanieOdkrycia(p);
    this.dialog({
      kto: null, title: nazwaOdkrycia(p.typ), text: q.text,
      buttons: [...q.buttons, tx('Później','Later')],
      onChoose: i => {
        if (i<0 || i>=q.buttons.length || session.flagi[p.id]) return;
        if (q.correct === null) {
          addFruit(i === 0 ? 'jablko' : 'drewno');
          this.toast('🎒 +1 · '+q.buttons[i], 1800);
        } else {
          if (i !== q.correct) {
            this.toast(tx('Mechanizm nie zaskoczył. Spróbuj ponownie.', 'The mechanism jammed. Try again.'), 2100);
            return;
          }
          earn(3);
          this.toast(tx('Zlecenie wykonane! +3 monety', 'Job done! +3 coins'), 1900);
        }
        session.flagi[p.id] = 1;
        this.odkrycia?.usun(p);
        this.emitHud();
        this.save(true);
      },
    });
  }

  /** A riddle-giver: one riddle a day, one try. */
  private openRiddle(n: Npc) {
    const day = today();
    if (session.riddles[n.id] === day) {
      this.dialog({ title: n.name, text: 'Dziękuję za pomoc! Na dziś to wszystko – wpadnij jutro.', buttons: ['Do jutra!'], onChoose: () => {} });
      return;
    }
    // A request "from life" (content/prosby.ts), never the same one within 60 days.
    const where = this.city.toLatLon(n.x, n.y);
    const r = requestFor(n, day, session.age, session.seen, Number.isFinite(where.lat) ? where : null);
    this.dialog({
      title: `❓ ${n.name}`,
      text: `${n.greeting}\n\n${r.question}\n\nTylko jedna próba!`, // no reward told up front (owner 7 Oct 2026)
      buttons: [...r.answers, 'Później'],
      onChoose: (i) => {
        if (i >= r.answers.length) return;
        // Remember only today's answers; requests heard stay for 60 days.
        for (const [k, v] of Object.entries(session.riddles)) if (v !== day) delete session.riddles[k];
        session.riddles[n.id] = day;
        const dn = dayNumber(day);
        session.seen[r.key] = dn;
        for (const [k, v] of Object.entries(session.seen)) if (dn - v >= NIE_POWTARZAJ_DNI) delete session.seen[k];
        const ok = i === r.correct;
        session.stats.riddles = (session.stats.riddles ?? 0) + (ok ? 1 : 0);
        const got = r.coins ? `${r.coins} monet` : `${r.apples} jabłka`;
        if (ok) {
          if (r.coins) earn(r.coins);
          for (let k = 0; k < r.apples; k++) addFruit('jablko');
          session.exp += extraExp(r.exp,'zagadka','prosba',r.level+1);
          this.emitHud();
        }
        this.dialog({
          title: ok ? '🎉 Dziękuję!' : '😕 Hmm…',
          text: ok ? `Bardzo mi pomogłeś! Proszę: ${got} i ${r.exp} EXP.` : `Chyba jednak nie… Dobra odpowiedź to: ${r.answers[r.correct]}.\nWpadnij jutro!`,
          buttons: ['OK'],
          onChoose: () => {},
        });
        this.save();
      },
    });
  }

  /**
   * Hospital: free healing for newcomers; from KARA_OD_POZIOMU on it costs by the missing life and the level (report:
   * a free full heal made potions and fruit pointless). A defeat's own wake-up in a hospital stays free.
   */
  private openHospital(p: CityPlace) {
    const brak = Math.max(0, PLAYER.maxHp - this.player.hp);
    const lvl = poziomPostaci(session.exp);
    const title = tx('🏥 Szpital', '🏥 Hospital');
    if (!brak) {
      this.dialog({ title, text: tx('Lekarz cię obejrzał: jesteś zdrowy jak ryba. Wróć, gdy coś cię boli.', 'The doctor examined you: fit as a fiddle. Come back when something hurts.'), buttons: [tx('Dziękuję', 'Thank you')], onChoose: () => {} });
      return;
    }
    const cena = lvl < KARA_OD_POZIOMU ? 0 : Math.max(10, Math.ceil((brak / PLAYER.maxHp) * lvl * 15 / 5) * 5);
    const lecz = () => {
      if (cena && session.coins < cena) { this.toast(tx('Za mało złota na leczenie.', 'Not enough gold for treatment.'), 2000); return; }
      if (cena) spend(cena);
      this.player.heal(PLAYER.maxHp);
      this.emitHud();
      this.save();
      this.toast(tx('❤ Zdrowie w pełni.', '❤ Full health.'), 1800);
    };
    if (!cena) {
      lecz();
      this.dialog({ title, text: tx(`Lekarz opatrzył twoje rany. Zdrowie w pełni – do ${KARA_OD_POZIOMU}. poziomu leczymy za darmo.`, `The doctor dressed your wounds. Full health – free until level ${KARA_OD_POZIOMU}.`), buttons: [tx('Dziękuję', 'Thank you')], onChoose: () => {} });
      return;
    }
    this.dialog({ title, text: tx(`Lekarz może opatrzyć twoje rany. Leczenie do pełna: ${cena} złota.\n\nTaniej wychodzą mikstury u alchemika i owoce z plecaka.`, `The doctor can dress your wounds. Full treatment: ${cena} gold.\n\nPotions from an alchemist and fruit from your backpack are cheaper.`),
      buttons: [tx(`Lecz (${cena} 💰)`, `Heal (${cena} 💰)`), tx('Nie, dziękuję', 'No, thanks')], zamknij: 1, onChoose: (i) => { if (i === 0) lecz(); } });
  }

  /** Swing speed and reach from the sword-fighting level. */
  private applySkill() {
    this.refreshLook();
    // The reach no longer grows with the level (owner): only speed and accuracy do.
    this.player.attackCooldown = cooldown(this.handSkill());
    this.player.reach = live() ? stylWalki().zasieg : 1;
  }

  /** One use of a skill; tells the player when it levels up. */
  private practiced(skill: Umiejetnosc, points = 1) {
    const up = practice(skill, points);
    const pr = skillProgress(skill);
    this.game.events.emit('practice', { skill, ...pr, max: pr.level >= MAKS_POZIOM, gain: points });
    if (up) {
      this.toast(`${UMIEJETNOSCI[skill].nazwa}: poziom ${up}! Szybsze ataki.`, 2200);
      this.applySkill();
      this.emitHud();
    }
  }

  // ------------------------------------------------------------------ ranged

  private sladyStrzal?: SladyStrzal;
  private celLuku?: Enemy;
  private ostatnioTrafiony?: Slime;
  private celPaska() {
    const widac = (e: Enemy) => e.active && e.visible && !e.isDead && !e.nietykalny && !e.inAir && !e.peaceful
      && !e.podZiemia && !e.kukla && e.alpha > 0.3 && this.cameras.main.worldView.contains(e.x, e.y);
    if (this.celLuku && widac(this.celLuku)) return this.celLuku;
    let cel: Enemy | undefined, min = Infinity;
    for (const e of this.enemies) {
      if (e.walkaDo <= this.time.now || !widac(e)) continue;
      if (e === this.ostatnioTrafiony) return e;
      const d = Math.hypot(e.x - this.player.x, e.y - this.player.y);
      if (d < min) { cel = e; min = d; }
    }
    return cel;
  }

  private readonly celowanieReczne = new CelowanieReczne();
  private bronCelowania: string | null = null;
  private przerwanieCelowania = 0;

  private wyczyscCelowanie() {
    if (hold.active || this.celowanieReczne.poza) cancelPress();
    this.przerwanieCelowania = hold.przerwania;
    this.celowanieReczne.anuluj();
    this.aimLine?.clear();
  }

  private prowadzCelowanie(weapon: Przedmiot | null, zajety: boolean, dt: number) {
    const zmianaBroni = gear.equip.bron !== this.bronCelowania;
    this.bronCelowania = gear.equip.bron;
    if (zmianaBroni) cancelPress();
    if (zajety || zmianaBroni) {
      this.wyczyscCelowanie();
      return null;
    }
    if (this.przerwanieCelowania !== hold.przerwania) {
      this.przerwanieCelowania = hold.przerwania;
      this.celowanieReczne.anuluj();
    }
    const cel = weapon && this.aimDirection();
    if (!weapon || !cel) return null;
    return this.celowanieReczne.aktualizuj(hold.gest, weapon.id, weapon.rodzaj === 'magia' ? 'magia' : 'luk',
      cel, this.player.facing, dt);
  }

  private normalnyAtak(now: number, klik: { x: number; y: number } | null) {
    this.akcjaPojazdu(true);
    if (this.player.level) return;
    if (this.atakOburacz) return;
    if (now < this.player.zadyszkaDo) return;
    this.clickWorld = klik ? this.punktMapy(klik.x, klik.y) : null;
    this.zwrocDoCiosu(1, this.clickWorld && { x: this.clickWorld.x - this.player.x, y: this.clickWorld.y - (this.player.y + 2) });
    const hit = this.player.tryAttack(now);
    this.samouczek?.uderzyl();
    if (hit) this.resolveAttack(hit, now);
  }

  /**
   * Where a blow goes (owner, 22 Dec 2026: „wymach ma być w kierunku w którym szedł”): on the move always the way the
   * hero walks, standing the way chosen by the click or the stick, else the way he looks. The help that turns him to the
   * nearest enemy stays for the bow, magic and the rope, on Family difficulty and in the old controls.
   */
  private zwrocDoCiosu(far = 1, wybor?: { x: number; y: number } | null) {
    const dystans = !!rangedWeapon() || item(gear.equip.bron)?.oburacz === 'lina';
    if (!live() || dystans || session.level.wiek === 6) {
      if (wybor) this.player.face(wybor.x, wybor.y);
      this.faceFoe(far);
    } else if (wybor && !this.biegnie) this.player.face(wybor.x, wybor.y);
  }

  /** Direction of the current aim, or null when not aiming. */
  private aimDirection(): { x: number; y: number } | null {
    if (!hold.active) return null;
    const held = performance.now() - hold.start;
    if (held < AIM_DELAY && !hold.dragged) return null;
    return this.dirFor(hold.mode, hold.dx, hold.dy, hold.dragged);
  }

  private dirFor(mode: 'touch' | 'mouse' | 'key', dx: number, dy: number, dragged: boolean) {
    let v = { x: this.player.facing.x, y: this.player.facing.y };
    if (mode === 'touch' && dragged) v = this.view3d?.axes(dx,dy) ?? obrotOsi(dx,dy/this.cameraPitch(),-(this.kameraTerenu?.quarter ?? 0));
    if (mode === 'mouse') {
      const p = this.punktMapy(mouse.x,mouse.y);
      v = { x:p.x-this.player.x,y:p.y-this.player.y };
    }
    const l = Math.hypot(v.x, v.y) || 1;
    return { x: v.x / l, y: v.y / l };
  }

  /** Press and hold to aim, let go to shoot (bow or magic). */
  private updateRanged(now: number, zajety: boolean, weapon: Przedmiot | null, aim: { x: number; y: number } | null) {
    const r = consumeRelease();
    this.celLuku = undefined;
    this.aimLine.clear();
    if (zajety || this.player.isDead || this.travelling || this.leaving || this.story.busy || this.przerwanieCelowania !== hold.przerwania || this.bronCelowania !== gear.equip.bron) return;
    // Holding: a golden ring fills around the hero; full = the strong attack is ready.
    // New controls: holding only aims – the strong attack is the Q / STRONG button alone (report #10).
    if (hold.active && !live()) {
      const held = performance.now() - hold.start;
      if (held > AIM_DELAY) {
        const t = Math.min(1, held / WALKA.mocnyPoMs);
        const cx = this.player.x, cy = this.player.y - 4;
        this.aimLine.lineStyle(2, 0x1e1a24, 0.5).strokeCircle(cx, cy, 13);
        this.aimLine.lineStyle(1.5, 0xffd84a, t >= 1 ? 0.6 + 0.4 * Math.sin(now / 80) : 0.9);
        this.aimLine.beginPath();
        this.aimLine.arc(cx, cy, 13, -Math.PI / 2, -Math.PI / 2 + t * Math.PI * 2);
        this.aimLine.strokePath();
      }
    }
    // The bow follows the pointer immediately. The body turns separately. Magic keeps its fan.
    const lukNowy = !!weapon && live();
    const magia = weapon?.rodzaj === 'magia';
    const luk = ammoOf(weapon ?? undefined) === 'strzaly';
    const wachlarz = magia ? WALKA.wachlarzMagii : luk ? WALKA.wachlarzLuku : WALKA.wachlarzInnejBroni;
    if (aim && (lukNowy || luk)) {
      // Centre the sector on the input. Snapping to a target must not move either edge.
      const dir = magia ? aim : this.aimDirection() ?? aim;
      const t = naciagLuku(performance.now() - hold.start);
      const max = this.shotRange(magia ? 'magia' : 'luk', !lukNowy && performance.now() - hold.start >= WALKA.mocnyPoMs);
      const range = magia || !lukNowy ? max : zasiegNaciagu(max, t);
      if (!magia) this.celLuku = this.analizaCelu(dir, 'luk', false, wachlarz / 2, false, range, true).cel?.e;
      const h = wachlarz * Math.PI / 360, a = Math.atan2(dir.y, dir.x);
      const x = this.player.x, y = this.player.y, g = this.aimLine;
      const kolor = magia ? 0x9be7ff : t === 1 ? 0xffc33d : 0xfff4d2;
      g.fillStyle(kolor, magia ? 0.08 : 0.18).lineStyle(magia ? 1 : 0.45, kolor, magia ? 0.18 : 0.34);
      g.beginPath();
      g.moveTo(x, y);
      g.arc(x, y, range, a - h, a + h);
      g.closePath();
      g.fillPath();
      g.strokePath();
    }
    if (aim && !lukNowy && !luk) {
      // Dotted aim line.
      const range = this.shotRange(weapon!.rodzaj === 'magia' ? 'magia' : 'luk', !live() && performance.now() - hold.start >= WALKA.mocnyPoMs);
      this.aimLine.fillStyle(weapon!.rodzaj === 'magia' ? 0x9be7ff : 0xffffff, 0.85);
      for (let d = 10; d < range; d += 7) this.aimLine.fillRect(this.player.x + aim.x * d - 1, this.player.y + aim.y * d - 1, 2, 2);
    }
    if (this.atakOburacz) return;
    if (live() && now < this.player.zadyszkaDo) { this.celowanieReczne.wyczysc(); return; }
    if (!r) {
      if (!hold.active) this.celowanieReczne.wyczysc();
      return;
    }
    const pokazany = this.celowanieReczne.pusc(r.gest, weapon?.id ?? '');
    const strong = !live() && r.held >= WALKA.mocnyPoMs;
    // No bow or magic item: holding long and letting go is a strong blow of the weapon in hand.
    if (!weapon) {
      if (strong && !this.story.busy && !this.demoRun?.busy && !this.player.isDead && this.zaplacMocny('miecz')) {
        this.faceFoe(WALKA.zasiegMiecz);
        this.resolveAttack(this.player.hitPoint(WALKA.zasiegMiecz), now, true);
      } else if (!strong && live() && r.mode === 'touch' && (r.dragged || r.held >= AIM_DELAY) && !this.story.busy && !this.demoRun?.busy && !this.player.isDead) {
        // The attack stick (new controls): dragged = swing that way, held a moment = swing at the nearest enemy.
        this.zwrocDoCiosu(1, r.dragged ? this.dirFor(r.mode, r.dx, r.dy, true) : null);
        const hit = this.player.tryAttack(now);
        if (hit) this.resolveAttack(hit, now);
      }
      return;
    }
    if (r.held < AIM_DELAY && !r.dragged) {
      if (r.klik) this.normalnyAtak(now, r.klik);
      return;
    }
    const skill = weapon.rodzaj === 'magia' ? 'magia' : 'luk';
    // The attack stick requires a drag. A mouse hold can stay still.
    if (lukNowy && !r.dragged && r.mode !== 'mouse') return;
    if (now - this.lastShot < cooldown(skill)) return;
    const dir = lukNowy && !magia ? this.dirFor(r.mode, r.dx, r.dy, r.dragged) : pokazany ?? this.player.facing;
    if (lukNowy) {
      this.fireShot(weapon, dir, false, now, true, true, wachlarz / 2, magia, true, magia ? undefined : naciagLuku(r.held));
      return;
    }
    this.fireShot(weapon, dir, strong && this.zaplacMocny(skill), now, true, true, luk ? wachlarz / 2 : WALKA.celowanieStopnie, false, true);
  }

  /**
   * New controls test (content/zasoby.ts): a strong attack costs stamina (sword, bow) or mana (magic) and has its
   * own cooldown. Not enough: false and a word why (nothing taken). Old controls: always free.
   */
  private zaplacMocny(skill: Umiejetnosc): boolean {
    const requirement = weaponRequirement(gear.equip.bron);
    if (requirement) { this.toast(requirement, 1500); return false; }
    if (!live()) return true;
    const lvl = poziomPostaci(session.exp);
    if (zasoby.czas - zasoby.mocnyAt < ZASOBY.mocnyCooldownS) return false;
    const ok = skill === 'magia' ? wydajMane(ZASOBY.koszt.mocnyCzar, lvl) : wydajStamine(ZASOBY.koszt.mocny * kosztStroju(), lvl);
    if (!ok) {
      if (this.time.now - this.noManaToast > 1500) this.toast(skill === 'magia' ? '💧 Za mało many na mocny czar.' : '😮‍💨 Za mało sił na mocny atak – odpocznij chwilę.', 1500);
      this.noManaToast = this.time.now;
      return false;
    }
    zasoby.mocnyAt = zasoby.czas;
    this.sprawdzOddech(skill === 'magia');
    this.emitZasoby();
    return true;
  }

  /** The special attack: weapon in hand + second hand (content/umiejetnosci.ts specjalnyZEkwipunku). */
  umiejetnosc(): Umiej {
    return umiejetnoscOId(specjalnyBroni() ?? specjalnyZEkwipunku(this.handSkill(), gear.equip.dystans, gear.equip.bron));
  }

  /** The special button / Q (new controls): the weapon's chosen skill, paid in stamina or mana. */
  private specjalny(now: number) {
    if (this.player.level) return;
    if (this.atakOburacz || now < this.player.zadyszkaDo) return;
    if (weaponRequirement(gear.equip.bron)) { this.toast(weaponRequirement(gear.equip.bron)!, 1500); return; }
    if (this.story.busy || this.demoRun?.busy || this.witam || this.player.isDead) return;
    const u = this.umiejetnosc();
    if (u.id === 'salwa' && this.nabor?.cwiczebne) { this.toast(tx('Na treningu liczy się zwykły strzał – Salwa wyłączona.', 'Training counts plain shots only – Volley is off.'), 2500); return; }
    const bron = item(gear.equip.bron);
    if (bron?.oburacz && isBroken(bron.id)) return void this.toast(tx('Napraw broń w sklepie.', 'Repair your weapon at a shop.'), 1400);
    if (u.id === 'uzdrowienie') {
      if (!this.healing) return void this.toast(tx('Leczenie działa na mapie i w szczelinie.', 'Heal on the surface or in a rift.'),1500);
      return this.healing.use();
    }
    if (u.id === 'seria') return this.atakLina(true);
    if (!this.zaplacMocny(u.bron)) return;
    this.playerAttacks();
    if (u.id === 'wir' && bron) return this.ciezkiAtak(Math.atan2(this.player.facing.y, this.player.facing.x), bron, true);
    const weapon = rangedWeapon();
    if (u.id === 'mocny') return this.mocnyLuk(now);
    if (u.id === 'zamach') return this.zamach(now);
    if (u.id === 'tarcza') return this.uderzenieTarcza(now);
    if (u.id === 'krag') return this.kragMocy(now);
    if (u.id === 'blask') return this.blask(now);
    if (u.id === 'ziemia') return this.uderzenieZiemi(now);
    if (u.id === 'lodowa_fala') return this.lodowaFala(now);
    if (u.id === 'parowy') return this.strzalParowy(now);
    if (!weapon) return;
    const foe = this.nearestFoe(this.shotRange(u.bron === 'magia' ? 'magia' : 'luk', u.id !== 'salwa' && u.id !== 'wachlarz'));
    const base = foe ? { x: foe.x - this.player.x, y: foe.y - this.player.y } : { x: this.player.facing.x, y: this.player.facing.y };
    const a0 = Math.atan2(base.y, base.x);
    const SW = WALKA_SPECJALNE.salwa;
    const ileSalwy = SW.strzal + (gear.equip.dystans === 'kolczan_zloty' ? SW.zlotyDodaje : 0);
    const marcina = u.id === 'salwa' && gear.equip.bron === 'luk_marcina';
    // Łuk Strażnika Marcina („Nabór do straży” C): five arrows at fixed angles; it spends five arrows (fewer if short).
    let katy = marcina ? NABOR.salwaMarcina.map((d) => (d * Math.PI) / 180)
      : u.id === 'salwa' ? Array.from({ length: ileSalwy }, (_, i) => (i - (ileSalwy - 1) / 2) * SW.rozrzut) : [0];
    if (marcina) {
      let ma = 0;
      for (let i = 0; i < katy.length; i++) if (takeAmmo('strzaly')) ma++;
      if (!ma) return void this.toast(tx('🏹 Brak strzał!', '🏹 No arrows!'), 2000);
      katy = katy.slice((katy.length - ma) >> 1, ((katy.length - ma) >> 1) + ma);
      this.emitHud();
    }
    this.rodzajSpecjalu = u.id;
    this.specjalStrzalu = this.nowySpecjal(u.id);
    this.pokazanoSpecjal = false;
    this.bezKosztuStrzalu = true; // the skill was paid as a whole above
    this.przebicieStrzalu = u.id === 'przebicie' ? WALKA_SPECJALNE.przebicie : 0;
    this.zywiolStrzalu = u.id === 'wachlarz' ? 'ogien' : undefined;
    this.kulaOgniaStrzalu = u.id === 'wachlarz' ? this.swingReach(WALKA_SPECJALNE.kulaOgnia.zasieg) : 0;
    for (const [i, k] of katy.entries()) {
      // A volley's side arrows fly where they are aimed (no aim help that would bring them all onto one target).
      this.fireShot(weapon, { x: Math.cos(a0 + k), y: Math.sin(a0 + k) }, katy.length === 1 && u.id !== 'wachlarz', now, i === 0, katy.length === 1);
      this.lastShot = now;
    }
    this.bezKosztuStrzalu = false;
    this.przebicieStrzalu = 0;
    this.zywiolStrzalu = undefined;
    this.kulaOgniaStrzalu = 0;
    this.rodzajSpecjalu = this.specjalStrzalu = undefined;
  }

  /** Which special fired the current shot (fireShot dresses it: streak, arcane orb, stunning bolt). */
  private rodzajSpecjalu?: string;
  private specjalStrzalu?: TrafienieFx['specjal'];
  /** One use of a special attack: all its hits carry the same mark, so the party's server can count it (docs/sql/party_ataki.sql). */
  private nowySpecjal(id: IdSpecjalu): NonNullable<TrafienieFx['specjal']> {
    return { id, rzut: this.surface?.wDruzynie ? crypto.randomUUID() : '' };
  }
  private pokazanoSpecjal = false;

  /** Miażdżący cios ciężkiej broni (WALKA.miazdzacy): jaką część życia zabierze ten cios (najczęściej 0). */
  private miazdzy(e: Enemy) {
    const M = WALKA.miazdzacy;
    if (!miazdzaca(item(gear.equip.bron)) || e.partyHit || e.astralBoss || e.cwiczebny || Math.random() >= M.szansa) return 0;
    return e.lider || e.okaz || e.elzet || jestBossem(e.kindId) || LIDERZY.has(e.kindId) ? M.boss : M.zycie;
  }

  /** One blow for `obszar`, with its added elements kept apart. */
  private rzut(mnoznik: number, zywiol?: Zywiol) {
    const zrodla = losujAtak(undefined, zywiol);
    return { ile: zrodla.razem * mnoznik, zrodla };
  }

  /** A cone or a circle around the hero: everyone in it is hit with `dmg`; returns whether anyone was. */
  private obszar(now: number, reach: number, aim: number, arc: number, dmg: () => number | { ile: number; zrodla: ReturnType<typeof losujAtak> }, fx: Parameters<Enemy['hit']>[3], po?: (e: Enemy) => void, miazdzy = false) {
    if (this.player.level) return false;
    let landed = false;
    for (const e of [...this.enemies]) {
      if (e.isDead || e.inAir || e.peaceful) continue;
      const dx = e.x - this.player.x, dy = e.y - (this.player.y + 2);
      if (Math.hypot(dx, dy) > reach + e.size) continue;
      if (arc < Math.PI * 2 && Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - aim)) > arc / 2 && Math.hypot(dx, dy) > e.size + 4) continue;
      landed = true;
      const hpPrzed = e.hp;
      const rzut = dmg();
      const ile = typeof rzut === 'number' ? rzut : rzut.ile;
      const efekt = { ...fx, ...(typeof rzut === 'number' ? {} : { zrodla: rzut.zrodla }), miazdzenie: miazdzy ? this.miazdzy(e) : 0 };
      if (e.hit(new Phaser.Math.Vector2(this.player.x, this.player.y), now, ile, efekt)) this.onEnemyKilled(e);
      else if (e.hp < hpPrzed && !e.heavy) po?.(e);
    }
    return landed;
  }

  /** Uderzenie w ziemię (axe, pickaxe): cracks all round, everyone near is hurt and stunned. */
  private uderzenieZiemi(now: number) {
    const Z = WALKA_SPECJALNE.ziemia, reach = this.swingReach(Z.zasieg);
    const aim = Math.atan2(this.player.facing.y, this.player.facing.x);
    this.animateMelee(aim, true);
    this.swingWeapon(aim, true);
    efekty.pekniecia(this, this.player.x, this.player.y + 3, reach);
    this.oprawa?.wstrzas('mocny');
    const landed = this.obszar(now, reach, aim, Math.PI * 2, () => this.rzut(Z.mnoznik, 'fizyczny'),
      { specjal: this.nowySpecjal('ziemia'), rodzaj: 'tepe', mocny: true, bohater: true }, (e) => e.daze(now, Z.ogluszenieMs));
    if (landed) { this.wearWeapon(gear.equip.bron); this.practiced('miecz'); }
  }

  /** Lodowa fala (crystal staff): frost spikes in a cone ahead – they hurt (frost) and freeze. */
  private lodowaFala(now: number) {
    const weapon = rangedWeapon();
    if (!weapon) return;
    const L = WALKA_SPECJALNE.lodowaFala, reach = this.swingReach(L.zasieg), arc = (L.katStopnie * Math.PI) / 180;
    this.faceFoe(L.zasieg);
    const aim = Math.atan2(this.player.facing.y, this.player.facing.x);
    this.animateMelee(aim, true, true);
    this.ludzik3d?.atakuj(aim, undefined, 0, { strzal: 'magia' });
    efekty.lodowaFala(this, this.player.x, this.player.y + 2, aim, arc, reach);
    const landed = this.obszar(now, reach, aim, arc, () => shotDamage(weapon, Math.random) * L.mnoznik,
      { specjal: this.nowySpecjal('lodowa_fala'), rodzaj: 'magia', mocny: true, bohater: true, zywiol: 'mroz' }, (e) => e.daze(now, L.zamrozenieMs, '❄', 0xbfe8ff));
    if (landed) this.practiced('magia');
  }

  /** Strzał parowy (steam pistol): one bullet's worth of steam in a hot cone – knock-back and a daze. */
  private strzalParowy(now: number) {
    const weapon = rangedWeapon();
    if (!weapon) return;
    const ammo = ammoOf(weapon);
    if (ammo && !takeAmmo(ammo)) { this.toast(`${AMUNICJA[ammo].ikona} Brak: ${AMUNICJA[ammo].nazwa.toLowerCase()}! Kup je w sklepie.`, 2000); return; }
    const P = WALKA_SPECJALNE.parowy, reach = this.swingReach(P.zasieg), arc = (P.katStopnie * Math.PI) / 180;
    this.faceFoe(P.zasieg);
    const aim = Math.atan2(this.player.facing.y, this.player.facing.x);
    this.ludzik3d?.atakuj(aim, undefined, 0, { strzal: 'luk' });
    this.combatAudio.at(shotSound('luk', true), 0, () => !this.player.isDead && !this.leaving);
    efekty.paraWystrzal(this, this.player.x, this.player.y + 2, aim, arc, reach);
    this.wearWeapon(weapon.id);
    this.emitHud();
    const landed = this.obszar(now, reach, aim, arc, () => {
      const zrodla = losujAtak(weapon);
      return { ile: zrodla.razem * P.mnoznik, zrodla };
    },
      { specjal: this.nowySpecjal('parowy'), rodzaj: 'strzala', mocny: true, bohater: true, zywiol: zywiolBroni(weapon.id) }, (e) => e.daze(now, P.oszolomienieMs, '💨', 0xe8ecef));
    if (landed) this.practiced('luk');
  }

  /**
   * Mocny atak (report #10): a short, visible swing in a wide arc before the hero – everyone in it takes ×MOCNY.mnoznik,
   * a knock-back and a short stun. It lands because it is wide, not because it never misses.
   */
  private mocnyLuk(now: number) {
    this.zwrocDoCiosu(WALKA.zasiegMiecz);
    const aim = Math.atan2(this.player.facing.y, this.player.facing.x);
    const reach = this.swingReach(WALKA.zasiegMiecz);
    const arc = (WALKA.mocnyLukStopnie * Math.PI) / 180;
    this.drawSweep(aim, arc, reach);
    this.animateMelee(aim, true);
    this.swingWeapon(aim, true);
    let landed = false;
    const leechSwing = this.leechSwing(), specjal = this.nowySpecjal('mocny');
    for (const e of [...this.enemies]) {
      if (e.isDead || e.inAir || e.peaceful) continue;
      const dx = e.x - this.player.x, dy = e.y - (this.player.y + 2);
      if (Math.hypot(dx, dy) > reach + e.size) continue;
      const da = Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - aim));
      if (da > arc / 2 && Math.hypot(dx, dy) > e.size + 4) continue;
      landed = true;
      const hpPrzed = e.hp;
      const zrodla = losujAtak(undefined);
      if (e.hit(new Phaser.Math.Vector2(this.player.x, this.player.y), now, zrodla.razem * WALKA.mocnyMnoznikLive, { zrodla, specjal, rodzaj: rodzajCiosu(), mocny: true, bohater: true, leechSwing, zywiol: zywiolBroni() })) this.onEnemyKilled(e);
      else if (e.hp < hpPrzed && !e.heavy) e.daze(now, WALKA.miecz.ogluszenieMs);
    }
    if (landed) {
      this.wearWeapon(gear.equip.bron);
      this.practiced('miecz');
    }
  }

  /** Uderzenie tarczą (sword + shield): a short shove ahead – everyone in the arc is knocked back and stunned. */
  private uderzenieTarcza(now: number) {
    const T = WALKA_SPECJALNE.tarcza;
    this.zwrocDoCiosu(T.zasieg);
    const aim = Math.atan2(this.player.facing.y, this.player.facing.x);
    const reach = this.swingReach(T.zasieg);
    const arc = (T.katStopnie * Math.PI) / 180;
    const specjal = this.nowySpecjal('tarcza');
    efekty.falaTarczy(this, this.player.x, this.player.y + 2, aim, arc, reach);
    this.animateMelee(aim, true);
    let landed = false;
    for (const e of [...this.enemies]) {
      if (e.isDead || e.inAir || e.peaceful) continue;
      const dx = e.x - this.player.x, dy = e.y - (this.player.y + 2);
      if (Math.hypot(dx, dy) > reach + e.size) continue;
      if (Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - aim)) > arc / 2 && Math.hypot(dx, dy) > e.size + 4) continue;
      landed = true;
      const hpPrzed = e.hp;
      if (e.hit(new Phaser.Math.Vector2(this.player.x, this.player.y), now, meleeDamage(Math.random) * T.mnoznik, { specjal, rodzaj: 'tepe', mocny: true, bohater: true })) this.onEnemyKilled(e);
      else if (e.hp < hpPrzed && !e.heavy) e.daze(now, T.ogluszenieMs);
    }
    if (landed) this.practiced('miecz');
  }

  /** Krąg mocy (a wand without a book or orb): a wave of magic all round the hero. */
  private kragMocy(now: number) {
    const weapon = rangedWeapon();
    if (!weapon) return;
    const K = WALKA_SPECJALNE.krag;
    const reach = this.swingReach(K.zasieg);
    const specjal = this.nowySpecjal('krag');
    efekty.falaMagii(this, this.player.x, this.player.y + 2, reach);
    this.animateMelee(Math.atan2(this.player.facing.y, this.player.facing.x), true, true);
    let landed = false;
    for (const e of [...this.enemies]) {
      if (e.isDead || e.inAir || e.peaceful) continue;
      if (Math.hypot(e.x - this.player.x, e.y - (this.player.y + 2)) > reach + e.size) continue;
      landed = true;
      const zrodla = losujAtak(weapon);
      if (e.hit(new Phaser.Math.Vector2(this.player.x, this.player.y), now, zrodla.razem * K.mnoznik, { zrodla, specjal, rodzaj: 'magia', mocny: true, bohater: true, zywiol: zywiolBroni(weapon.id) ?? 'magia' })) this.onEnemyKilled(e);
    }
    if (landed) this.practiced('magia');
  }

  /** Blask Excalibura (owner, 25 Nov 2026: Excalibur's special from krzepa 7): a wave of light all round the hero. */
  private blask(now: number) {
    const B = WALKA_SPECJALNE.blask;
    const reach = this.swingReach(B.zasieg);
    const aim = Math.atan2(this.player.facing.y, this.player.facing.x);
    this.animateMelee(aim, true, true);
    this.swingWeapon(aim, true);
    this.falaSwiatla(reach);
    const specjal = this.nowySpecjal('blask');
    let landed = false;
    for (const e of [...this.enemies]) {
      if (e.isDead || e.inAir || e.peaceful) continue;
      if (Math.hypot(e.x - this.player.x, e.y - (this.player.y + 2)) > reach + e.size) continue;
      landed = true;
      const hpPrzed = e.hp;
      const rzut = this.rzut(B.mnoznik, 'swiatlo');
      if (e.hit(new Phaser.Math.Vector2(this.player.x, this.player.y), now, rzut.ile, { zrodla: rzut.zrodla, specjal, rodzaj: 'ostrze', mocny: true, bohater: true, zywiol: 'swiatlo' })) this.onEnemyKilled(e);
      else if (e.hp < hpPrzed && !e.heavy) e.daze(now, B.oslepienieMs, '☀', 0xfff3c4);
    }
    if (landed) {
      this.wearWeapon(gear.equip.bron);
      this.practiced('miecz');
    }
  }

  /** A golden ring of light that grows from the hero and fades (Blask Excalibura). */
  private falaSwiatla(reach: number) {
    const g = this.add.graphics().setDepth(1_050_000).setBlendMode(Phaser.BlendModes.ADD);
    const x = this.player.x, y = this.player.y - 4;
    const t = { r: 4, a: 1 };
    this.tweens.add({ targets: t, r: reach, a: 0, duration: 420, ease: 'Quad.Out',
      onUpdate: () => {
        g.clear();
        g.fillStyle(0xfff3c4, 0.25 * t.a).fillCircle(x, y, t.r);
        g.lineStyle(4, 0xffe27a, t.a).strokeCircle(x, y, t.r);
        g.lineStyle(1.5, 0xffffff, t.a).strokeCircle(x, y, t.r * 0.92);
      },
      onComplete: () => g.destroy() });
  }

  /**
   * Łańcuch piorunów (Gromowładny miecz with magic ≥ 3): from the struck enemy a bolt jumps to the nearest other
   * enemy within reach, then on, each jump weaker.
   */
  private lancuchPiorunow(from: Enemy, cios: number, L: { skoki: number; mnoznik: number; zasiegW: number }, now: number) {
    const trafieni = new Set<Enemy>([from]);
    let x = from.x, y = from.y - 6, dmg = cios;
    const { id, rzut } = this.nowySpecjal('lancuch');
    for (let i = 0; i < L.skoki; i++) {
      dmg *= L.mnoznik;
      const zasieg = L.zasiegW * W;
      const nast = this.enemies.filter(e => !e.isDead && !e.inAir && !e.peaceful && e.visible && !trafieni.has(e) && Math.hypot(e.x - x, e.y - y) <= zasieg + e.size)
        .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
      if (!nast) break;
      trafieni.add(nast);
      this.drawArc(x, y, nast.x, nast.y - 6);
      if (nast.hit(new Phaser.Math.Vector2(x, y), now, dmg, { specjal: { id, rzut, czesc: i + 1 }, rodzaj: 'magia', bohater: true, zywiol: 'piorun' })) this.onEnemyKilled(nast);
      x = nast.x; y = nast.y - 6;
    }
    if (trafieni.size > 1) this.practiced('magia');
  }

  /** A short zigzag of lightning between two points. */
  private drawArc(x0: number, y0: number, x1: number, y1: number) {
    const g = this.add.graphics().setDepth(1_060_000);
    const n = 6, pts: [number, number][] = [];
    const nx = -(y1 - y0), ny = x1 - x0, d = Math.hypot(nx, ny) || 1;
    for (let i = 0; i <= n; i++) {
      const k = i === 0 || i === n ? 0 : (Math.random() - 0.5) * 9;
      pts.push([x0 + (x1 - x0) * i / n + nx / d * k, y0 + (y1 - y0) * i / n + ny / d * k]);
    }
    for (const [w, c] of [[4, 0x6fb7ff], [1.5, 0xffffff]] as const) {
      g.lineStyle(w, c, 1).beginPath().moveTo(pts[0][0], pts[0][1]);
      for (const p of pts.slice(1)) g.lineTo(p[0], p[1]);
      g.strokePath();
    }
    this.tweens.add({ targets: g, alpha: 0, duration: 260, delay: 60, onComplete: () => g.destroy() });
  }

  /** The first time a kind shows a weakness or a resistance to an element this session, say it in words. */
  private podpowiedzZywiolu(cel: Enemy, zywiol: Zywiol, mnoznik: number) {
    const klucz = `${cel.kindId}:${zywiol}`;
    if (this.zywiolPodpowiedzi.has(klucz)) return;
    this.zywiolPodpowiedzi.add(klucz);
    const z = ZYWIOLY[zywiol];
    const imie = cel.kind.name;
    if (mnoznik > 1.05) return this.toast(`${z.ikona} ${imie}: słaby na ${z.nazwa.toLowerCase()}!`, 2500);
    const { slaby } = opisOdpornosci(cel.odpornosc);
    const rada = slaby.length ? ` Lepiej: ${slaby.map(s => `${s.ikona} ${s.nazwa.toLowerCase()}`).join(', ')} (esencje u alchemika).` : '';
    this.toast(`${z.ikona} ${imie} ${mnoznik <= 0 ? 'jest całkiem odporny' : 'jest odporny'} na ${z.nazwa.toLowerCase()}.${rada}`, 3600);
  }

  /** Zamach (sword skill): a full turn with the weapon, every enemy around takes a boosted blow. */
  private zamach(now: number) {
    const Z = WALKA_SPECJALNE.zamach;
    const reach = this.swingReach(Z.zasieg);
    this.drawSweep(0, Math.PI * 2, reach);
    this.animateMelee(Math.atan2(this.player.facing.y, this.player.facing.x), true, true);
    this.swingWeapon(Math.atan2(this.player.facing.y, this.player.facing.x), true);
    let landed = false;
    const leechSwing = this.leechSwing(), specjal = this.nowySpecjal('zamach');
    for (const e of [...this.enemies]) {
      if (e.isDead || e.inAir || e.peaceful) continue;
      if (Math.hypot(e.x - this.player.x, e.y - (this.player.y + 2)) > reach + e.size) continue;
      landed = true;
      const zrodla = losujAtak(undefined);
      if (e.hit(new Phaser.Math.Vector2(this.player.x, this.player.y), now, zrodla.razem * Z.mnoznik, { zrodla, specjal, rodzaj: rodzajCiosu(), mocny: true, bohater: true, leechSwing, zywiol: zywiolBroni() })) this.onEnemyKilled(e);
    }
    if (landed) {
      this.wearWeapon(gear.equip.bron);
      this.practiced('miecz');
    }
  }

  /** A quick bow shot uses the clicked direction or the nearest clear target within 8 m.
   * Other weapons retain their alternating point-blank attack. */
  private lukStukniecie(weapon: Przedmiot, now: number) {
    const skill = weapon.rodzaj === 'magia' ? 'magia' : 'luk';
    if (now - this.lastShot < cooldown(skill)) return;
    const c = this.clickWorld;
    const naKlik = c && this.enemies.filter((e) => this.moznaTrafic(e) && e.visible && Math.hypot(e.x - c.x, e.y - c.y) < 18 + e.size)
      .sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0];
    if (ammoOf(weapon) === 'strzaly' && (gear.ammo.strzaly > 0 || this.nabor?.cwiczebne)) {
      const cel = naKlik || c;
      const dx = cel ? cel.x - this.player.x : 0, dy = cel ? cel.y - this.player.y : 0;
      const d = Math.hypot(dx, dy);
      const dir = d ? { x: dx / d, y: dy / d } : this.player.facing;
      this.fireShot(weapon, dir, false, now, true, !d, WALKA.celAutoStopnie, true);
      return;
    }
    if (naKlik) {
      const d = Math.hypot(naKlik.x - this.player.x, naKlik.y - this.player.y) || 1;
      this.fireShot(weapon, { x: (naKlik.x - this.player.x) / d, y: (naKlik.y - this.player.y) / d }, false, now, true, false);
      return;
    }
    const zasieg = this.swingReach();
    const foe = this.enemies.filter((e) => this.moznaTrafic(e) && e.visible && Math.hypot(e.x - this.player.x, e.y - this.player.y) <= zasieg + e.size)
      .sort((a, b) => Number(!!a.kukla) - Number(!!b.kukla) || Math.hypot(a.x - this.player.x, a.y - this.player.y) - Math.hypot(b.x - this.player.x, b.y - this.player.y))[0];
    if (!foe) return;
    const d = Math.hypot(foe.x - this.player.x, foe.y - this.player.y) || 1;
    const dir = { x: (foe.x - this.player.x) / d, y: (foe.y - this.player.y) / d }, aim = Math.atan2(dir.y, dir.x);
    this.player.face(dir.x, dir.y);
    const strzal = this.bliskiLukRaz++ % 2 === 0 && (!ammoOf(weapon) || gear.ammo[ammoOf(weapon)!] > 0);
    if (strzal) {
      // A point-blank arrow: a real projectile, only as far as the enemy.
      this.bliskiZasieg = d + foe.size + 6;
      try { this.fireShot(weapon, dir, false, now, true, false); } finally { this.bliskiZasieg = 0; }
      return;
    }
    // A blow with the bow (or the wand/staff).
    this.zaplacAtak(skill, skill === 'magia' ? ZASOBY.koszt.czar / 2 : ZASOBY.koszt.cios);
    this.playerAttacks();
    this.lastShot = now;
    this.animateMelee(aim, false);
    if (!this.ludzik3d?.widoczny) this.swingWeapon(aim, false);
    this.practiced(skill);
    if (Math.random() >= hitChance(skill, false, session.level.celnosc + gearAimBonus() - this.pechKlatwy())) { this.missText(foe.x, foe.y, foe.kind.scale); return; }
    const dmg = shotDamage(weapon, Math.random) * WALKA.bliskiMnoznik;
    if (foe.hit(new Phaser.Math.Vector2(this.player.x, this.player.y), now, dmg, { specjal: this.nowySpecjal('kolba'), rodzaj: 'tepe', bohater: true })) this.onEnemyKilled(foe);
  }

  /**
   * Who a shot would go at, and why the others cannot be shot (owner 5 Dec 2026: the player must see whom they aim at,
   * why a shot is unavailable and what was hit). `cel` = the target the shot flies at (aim cone, range, nothing built in
   * between); if another creature stands on the line first, that one is what the arrow really hits, so it is the target.
   * `odrzucone` = hostile creatures that are NOT available, each with the reason (too far / wall / off to the side).
   */
  private moznaTrafic(e: Enemy) {
    if (this.player.level) return false;
    return e.active && !e.isDead && !e.inAir && !e.peaceful && !e.nietykalny && !e.podZiemia;
  }

  private analizaCelu(dir: { x: number; y: number }, skill: 'luk' | 'magia', strong = false, stopnie = WALKA.celowanieStopnie, najblizszy = false, range = this.shotRange(skill, strong), os = false) {
    const maxCos = Math.cos((stopnie * Math.PI) / 180);
    const px = this.player.x, py = this.player.y;
    type Pkt = { x: number; y: number; e?: Enemy };
    const points: Pkt[] = [];
    for (const e of this.enemies) if (this.moznaTrafic(e) && e.visible) points.push({ x: e.x, y: e.y, e });
    for (const st of this.training.targetsOf(skill)) points.push({ x: st.x, y: st.y - 7 * SKALA_POSTACI });
    // A real opponent always wins over a dummy or a training station, and among opponents the nearest one
    // (owner, 8 Dec 2026: in the bow defence round the arrows kept going at the dummy).
    const cwiczebnyCel = (t: Pkt) => !t.e || !!(t.e as Enemy).kukla;
    let best: Pkt | null = null, bestScore = Infinity, bestDir = dir, bestTier = 2;
    const odrzucone: { x: number; y: number; powod: 'zasieg' | 'sciana' | 'bok'; d: number }[] = [];
    for (const t of points) {
      const dx = t.x - px, dy = t.y - py, d = Math.hypot(dx, dy);
      if (d < 2) continue;
      if (d > range) { if (t.e && d < range * 2.2) odrzucone.push({ x: t.x, y: t.y, powod: 'zasieg', d }); continue; }
      let clear = true;
      for (let s = 3; s < d && clear; s += 3) if (this.city.buildingAt(px + (dx * s) / d, py + (dy * s) / d) !== undefined) clear = false;
      if (!clear) { if (t.e) odrzucone.push({ x: t.x, y: t.y, powod: 'sciana', d }); continue; }
      const cos = (dx * dir.x + dy * dir.y) / d;
      if (cos < maxCos) { if (t.e) odrzucone.push({ x: t.x, y: t.y, powod: 'bok', d }); continue; }
      const tier = cwiczebnyCel(t) ? 1 : 0;
      const score = os ? 1 - cos + d * 1e-9 : najblizszy || tier === 0 ? d : d * (2 - cos);
      if (tier < bestTier || (tier === bestTier && score < bestScore)) { bestTier = tier; bestScore = score; best = t; bestDir = { x: dx / d, y: dy / d }; }
    }
    // Another creature on the line before the target takes the arrow.
    if (best) {
      const d = Math.hypot(best.x - px, best.y - py);
      const przed = this.enemies.filter((e) => this.moznaTrafic(e) && e.visible && e !== best!.e
        && Math.hypot(e.x - px, e.y - py) < d && distToSegment(e.x, e.y, px, py, best!.x, best!.y) < e.size + 3)
        .sort((x, y) => Math.hypot(x.x - px, x.y - py) - Math.hypot(y.x - px, y.y - py))[0];
      if (przed) best = { x: przed.x, y: przed.y, e: przed };
    }
    return { cel: best, kierunek: bestDir, odrzucone, range };
  }

  /** An arrow or a spell from the weapon in hand, flying in `dir` (or straight at a target near that way, aimAssist). */
  private fireShot(weapon: Przedmiot, dir: { x: number; y: number }, strong: boolean, now: number, sound = true, assist = true, stopnie = WALKA.celowanieStopnie, najblizszy = false, kierowany = false, naciag?: number) {
    this.akcjaPojazdu(true);
    if (this.player.level) return;
    if (weaponRequirement(weapon.id)) return;
    const skill = weapon.rodzaj === 'magia' ? 'magia' : 'luk';
    const max = this.shotRange(skill, strong);
    const ammo = ammoOf(weapon);
    const szybkiLuk = ammo === 'strzaly' && !kierowany && !strong && !this.rodzajSpecjalu;
    const range = szybkiLuk ? WALKA.szybkiStrzalM * PX_PER_M
      : this.bliskiZasieg || (naciag === undefined ? max : zasiegNaciagu(max, naciag));
    let celStrzalu: Enemy | undefined;
    if (assist) { const a = this.analizaCelu(dir, skill, strong, stopnie, najblizszy, range, naciag !== undefined); dir = a.kierunek; celStrzalu = a.cel?.e; }
    this.lastShot = now;
    // A bow needs arrows (a crossbow bolts, the steam pistol bullets), and every shot wears it.
    // „Nabór do straży”: practice arrows on the training square (the quiver must be on, nothing is spent).
    if (ammo && !(ammo === 'strzaly' && this.nabor?.cwiczebne)) {
      if (!takeAmmo(ammo)) {
        const a = AMUNICJA[ammo];
        if (now - this.noArrowsToast > 2500) this.toast(`${a.ikona} Brak: ${a.nazwa.toLowerCase()}! Kup je w sklepie.`, 2000);
        this.noArrowsToast = now;
        return;
      }
      this.wearWeapon(weapon.id);
      this.emitHud();
    }
    // New controls test (content/zasoby.ts): a bow tires the archer (worse and weaker when tired), a spell takes mana
    // (the one that empties the tube: ZADYSZKA). A strong one is paid by its button (specjalny) or here when held.
    let sila = 1, celnoscMinus = 0;
    if (live() && !this.bezKosztuStrzalu) {
      const lvl = poziomPostaci(session.exp);
      sila = silaStrzalu(skill, lvl);
      if (skill === 'luk') {
        const f = udzialStaminy(lvl);
        celnoscMinus = ZASOBY.lukCelnoscMinus * (1 - f);
      }
      this.zaplacAtak(skill, skill === 'luk' ? ZASOBY.koszt.strzal : ZASOBY.koszt.czar);
    }
    // The same chance as on contact, rolled now: a missing arrow is seen flying past the body, not through it.
    let pudlo: Shot['pudlo'], celny: Enemy | undefined;
    if (celStrzalu && skill === 'luk' && !this.przebicieStrzalu && this.moznaTrafic(celStrzalu)) {
      const dx = celStrzalu.x - this.player.x, dy = celStrzalu.y - this.player.y, d = Math.hypot(dx, dy), bok = celStrzalu.size + 5;
      if (d > bok * 2 && Math.random() >= this.szansaStrzalu(skill, strong, celStrzalu, celnoscMinus, naciag, szybkiLuk)) {
        const k = Math.atan2(dy, dx) + Math.asin(bok / d) * (Math.random() < 0.5 ? -1 : 1);
        dir = { x: Math.cos(k), y: Math.sin(k) };
        pudlo = { foe: celStrzalu, d };
      } else if (d > bok * 2) celny = celStrzalu;
    }
    this.playerAttacks();
    this.player.facing.set(dir.x, dir.y);
    if (!this.rodzajSpecjalu || !this.pokazanoSpecjal) {
      this.ludzik3d?.atakuj(Math.atan2(dir.y, dir.x), undefined, 0, {
        strzal: skill, luk: ammo === 'strzaly', kierowany, specjalny: strong || !!this.rodzajSpecjalu, krok: this.krokAtaku,
      });
      if (this.rodzajSpecjalu) this.pokazanoSpecjal = true;
    }
    if (skill === 'magia') this.oprawa?.dlon(this.player.x + dir.x * 4, this.player.y - 7 + dir.y * 2);
    if (sound) this.combatAudio.at(shotSound(skill, strong || this.bezKosztuStrzalu), 0, () => !this.player.isDead && !this.leaving);
    this.prolog?.shot(skill);
    const kula = skill === 'magia' ? this.kulaOgniaStrzalu : 0;
    const spec = this.rodzajSpecjalu, arkan = spec === 'mocny_czar' && skill === 'magia', belt = spec === 'belt';
    const mnoznikStrzalu = belt ? WALKA_SPECJALNE.belt.mnoznik : spec === 'salwa' ? WALKA_SPECJALNE.salwa.mnoznik
      : strong ? strongFactor(skill) : 1;
    if (arkan) efekty.teksturaKuliArkanu(this, 'kula-arkanu');
    const speed = skill === 'luk' ? ARROW_SPEED : kula ? WALKA_SPECJALNE.kulaOgnia.predkosc : Math.min(MAGIC_SPEED, live() ? range / WALKA.dystans.lotStartS : Infinity);
    // Starts at the hero, so nothing standing right next to them is skipped.
    const sprite = this.add
      .image(this.player.x, this.player.y, kula ? TEX.fireball : arkan ? 'kula-arkanu' : skill === 'magia' ? TEX.magicShot : TEX.arrowShot)
      .setRotation(Math.atan2(dir.y, dir.x))
      .setDepth(1_040_000);
    // Held long enough: a strong shot (bigger, golden, harder).
    if (skill === 'luk') sprite.setScale(strong ? 0.7 : 0.5);
    if (strong && !kula) sprite.setScale(skill === 'luk' ? 0.7 : 1.5).setTint(0xffd84a);
    if (arkan) sprite.setScale(0.7).clearTint();
    if (belt) sprite.setScale(0.75).setTint(0xcfd6dc);
    if (kula) { sprite.setScale(0.6); this.oprawa?.sledzOgien(sprite); }
    else this.oprawa?.sledz(sprite, skill === 'magia', strong);
    const zrodla = losujAtak(weapon, kula ? 'ogien' : this.zywiolStrzalu ?? undefined);
    this.shots.push({ zrodla, sprite, naciag, szybkiLuk, pudlo, celny, x: this.player.x, y: this.player.y, originX: this.player.x, originY: this.player.y, range,
      arc: kula ? 3 : live() && !strong && skillLevel(skill) <= 3 ? WALKA.dystans.lukLotuPx : 0,
      vx: dir.x * speed, vy: dir.y * speed, left: range, damage: zrodla.razem * mnoznikStrzalu * sila, skill, weapon: weapon.id, strong, missed: new Set(pudlo ? [pudlo.foe] : []), celnoscMinus, przebija: this.przebicieStrzalu,
      specjal: this.specjalStrzalu, udzial: this.specjalStrzalu ? undefined : sila * (this.bliskiZasieg ? WALKA.bliskiMnoznik : 1),
      zywiol: this.zywiolStrzalu ?? zywiolBroni(weapon.id) ?? (skill === 'magia' ? 'magia' : undefined), wybuch: kula || undefined,
      smuga: spec === 'przebicie' || undefined, arkan: arkan || undefined, ogluszaMs: belt ? WALKA_SPECJALNE.belt.ogluszenieMs : undefined,
      strzala: ammo && !(ammo === 'strzaly' && this.nabor?.cwiczebne) ? ammo : undefined });
    if (this.bliskiZasieg) { const q = this.shots[this.shots.length - 1]; q.damage *= WALKA.bliskiMnoznik; q.arc = 0; }
  }

  /** The hit chance of a shot at this enemy (0–1): one formula for the roll at launch and the one on contact. */
  private szansaStrzalu(skill: Shot['skill'], strong: boolean, foe: Enemy, celnoscMinus: number, naciag: number | undefined, szybkiLuk: boolean) {
    const baza = hitChance(skill, strong, session.level.celnosc + gearAimBonus() - this.pechKlatwy() - celnoscMinus);
    return szansaZLuku(baza, naciag ?? 0, !!foe.cwiczebny, szybkiLuk);
  }

  /** Kula ognia bursts: everyone within its radius burns (the struck one already took the direct hit). */
  private wybuchKuli(shot: Shot, bezposredni: Enemy | null) {
    if (this.player.level) return;
    const now = this.time.now, r = shot.wybuch!, K = WALKA_SPECJALNE.kulaOgnia;
    this.oprawa?.wybuch(shot.x, shot.y, r);
    let landed = !!bezposredni;
    for (const e of [...this.enemies]) {
      if (e === bezposredni || e.isDead || e.inAir || e.peaceful) continue;
      if (Math.hypot(e.x - shot.x, (e.y - shot.y) * 1.4) > r + e.size) continue;
      landed = true;
      if (e.hit(new Phaser.Math.Vector2(shot.x, shot.y), now, shot.damage * K.obszar, { specjal: shot.specjal && { ...shot.specjal, czesc: 1 }, rodzaj: 'magia', mocny: true, bohater: true, zywiol: 'ogien' })) this.onEnemyKilled(e);
    }
    if (landed) this.practiced('magia');
  }

  private updateShots(dt: number) {
    const now = this.time.now;
    for (const shot of [...this.shots]) {
      if (this.player.level) {
        shot.sprite.destroy();
        this.shots=this.shots.filter(q=>q!==shot);
        continue;
      }
      const speed = Math.hypot(shot.vx, shot.vy);
      const step = Math.min(shot.left, speed * dt);
      const sp = shot.sprite;
      let done = false, wTeren = false, sciana = false, trafiony: Enemy | null = null;
      // Small ordered steps: the first wall / creature stops the shot, even during a slow frame.
      const n = Math.max(1, Math.ceil(step / 2));
      for (let i = 0; i < n && !done; i++) {
        const ox = shot.x, oy = shot.y;
        shot.x += shot.vx / speed * step / n;
        shot.y += shot.vy / speed * step / n;
        shot.left = Math.max(0, shot.left - step / n);
        if (shot.pudlo) {
          // The word appears as the arrow passes its target.
          const { foe, d } = shot.pudlo, teraz = Math.hypot(foe.x - shot.x, foe.y - shot.y);
          if (teraz > d || foe.isDead) {
            shot.pudlo = undefined;
            this.practiced(shot.skill);
            if (!foe.isDead) this.missText(foe.x, foe.y, foe.kind.scale);
          } else shot.pudlo.d = teraz;
        }
        if (this.city.buildingAt(shot.x, shot.y) !== undefined) { done = true; wTeren = sciana = true; break; }
        const foe = this.enemies.filter(e => this.moznaTrafic(e) && !shot.missed.has(e)
          // The body / falling animation must never extend the shot's actual range.
          && Math.hypot(e.x - shot.originX, e.y - shot.originY) <= shot.range + 1e-7
          && distToSegment(e.x, e.y, ox, oy, shot.x, shot.y) < e.size + 3)
          .sort((a, b) => Math.hypot(a.x - ox, a.y - oy) - Math.hypot(b.x - ox, b.y - oy))[0];
        if (foe && foe !== shot.celny && !shot.wybuch && Math.random() >= this.szansaStrzalu(shot.skill, shot.strong, foe, shot.celnoscMinus ?? 0, shot.naciag, shot.szybkiLuk)) {
          shot.missed.add(foe);
          this.practiced(shot.skill);
          this.missText(foe.x, foe.y, foe.kind.scale);
        } else if (foe) {
          // A piercing shot flies on through the next enemies (each hit only once).
          if (shot.przebija) { shot.przebija--; shot.missed.add(foe); efekty.iskraPrzebicia(this, foe.x, foe.y - 6); } else done = true;
          trafiony = foe;
          this.practiced(shot.skill);
          // The arrow sticks in the first creature it hits (a piercing one only in the first); it may come back as loot.
          if (shot.skill === 'luk' && ammoOf(item(shot.weapon)) !== 'naboje' && !shot.missed.has(foe)) this.sladyStrzal?.wCel(foe, Math.atan2(shot.vy, shot.vx));
          if (shot.strzala) { this.wbijStrzale(foe, shot.strzala); shot.strzala = undefined; }
          const imb = imbueOf(shot.weapon)?.e;
          // In a party fight the server rolls its own critical (docs/sql/party_krytyki_153.sql).
          const krytyk = shot.skill === 'luk' && !foe.cwiczebny && !foe.partyHit && Math.random() < szansaKrytyku(shot.weapon);
          const fx = { rodzaj: shot.skill === 'magia' ? 'magia' as const : 'strzala' as const, mocny: shot.strong, krytyk, bohater: true, zywiol: shot.zywiol, zrodla: shot.zrodla, specjal: shot.specjal, udzial: shot.udzial };
          const hpPrzed = foe.hp;
          const dmg = shot.wybuch ? shot.damage * WALKA_SPECJALNE.kulaOgnia.bezposrednio : shot.damage * this.essenceBoost(imb, foe) * (krytyk ? WALKA.luk.krytyk.mnoznik : 1);
          if (foe.hit(new Phaser.Math.Vector2(shot.originX, shot.originY), now, dmg, fx)) this.onEnemyKilled(foe);
          else if (foe.hp < hpPrzed) {
            this.essenceHit(imb, foe, now);
            if (shot.ogluszaMs && !foe.heavy) foe.daze(now, shot.ogluszaMs);
          }
          if (shot.ogluszaMs) efekty.udarBeltu(this, foe.x, foe.y - 6);
          if (shot.arkan) efekty.wybuchArkanu(this, foe.x, foe.y - 6);
        } else if (this.training.hitAt(shot.x, shot.y, 8, shot.skill)) {
          done = true;
          this.practiced(shot.skill);
        } else if (this.training.stationAt(shot.x, shot.y, 6)) done = true;
        else if (this.loch?.uderzSciane(shot.x, shot.y)) done = true;
      }
      const u = 1 - shot.left / shot.range;
      sp.setPosition(shot.x, shot.y - Math.sin(Math.PI * u) * shot.arc);
      if (shot.arc) sp.setRotation(Math.atan2(shot.vy - Math.cos(Math.PI * u) * Math.PI * shot.arc * speed / shot.range, shot.vx));
      // A shot spent without a creature: it hits the wall, or drops to the ground at the end of its range.
      if (!done && shot.left <= 1e-7) wTeren = true;
      done ||= shot.left <= 1e-7;
      if (done && shot.smuga) efekty.smugaPrzebicia(this, shot.originX, shot.originY, shot.x, shot.y);
      if (done && shot.arkan && !trafiony) efekty.wybuchArkanu(this, shot.x, shot.y);
      if (done && shot.wybuch) this.wybuchKuli(shot, trafiony);
      else if (done && wTeren) this.oprawa?.uderzenieWTeren(shot.x, shot.y, Math.atan2(shot.vy, shot.vx), shot.skill === 'magia');
      const zostaje = done && wTeren && !trafiony && shot.skill === 'luk' && ammoOf(item(shot.weapon)) !== 'naboje';
      if (zostaje) this.sladyStrzal?.wTeren(shot.x, shot.y, Math.atan2(shot.vy, shot.vx), sciana);
      if (done) {
        this.shots = this.shots.filter(x => x !== shot);
        // A spent shot falls and fades only; there are no more collision checks.
        if (zostaje) sp.destroy();
        else this.tweens.add({ targets: sp, y: sp.y + (shot.arc ? 3 : 0), alpha: 0, duration: 120, onComplete: () => sp.destroy() });
      }
    }
  }

  // ------------------------------------------------------------------ shops, schools, library

  private shopDialog(p: CityPlace, req: DialogRequest, entries: ShopEntry[], refresh: () => void, subtitle: string,
    policy: BuyingPolicy = 'none') {
    const science = miejsceNauki(p);
    const talk = science && req.tabs?.active === 0;
    const bag = gear.bag.slice();
    const exit = req.buttons.length - 1;
    const sales = talk ? [] : backpackOffers(exit, policy);
    // Keep dialogue actions and the final exit index intact, including extra door actions.
    const buttons = [...req.buttons.slice(0, exit), ...sales.map(e => e.name), req.buttons[exit]];
    let used = false;
    const sprzedano = (value: number) => {
      earn(value);
      this.emitHud();
      this.save();
      refresh();
      this.toast(tx(`Sprzedano za ${value} monet.`, `Sold for ${value} coins.`));
    };
    const stale = () => {
      refresh();
      this.toast(tx('Oferta lub stan plecaka się zmieniły. Wybierz ponownie.', 'Stock or backpack changed. Select again.'));
    };
    this.dialog({
      ...req, buttons,
      shop: { id: p.id, badge: serviceBadge(p), science, portrait: shopPortrait(p, science),
        subtitle, entries, sales, sellsAmmo: p.kind === 'shop' || p.kind === 'merchant',
        emptyText: p.kind === 'workshop' ? subtitle : undefined,
        needed: talk ? undefined : this.potrzebneDoZadan(),
        sellMany: list => {
          if (used) return;
          used = true;
          const value = list.some(({ entry }) => !entry.sale || entry.disabledReason) ? 0
            : sellSeveral(list.map(({ entry, n }) => ({ source: entry.sale!, unit: entry.price ?? 0, n })));
          if (!value) return stale();
          sprzedano(value);
        },
        moveBag: (from, to) => {
          if (used) return;
          used = true;
          if (!moveInShop(from, to, bag)) return stale();
          this.save();
          refresh();
        } },
      onChoose: (i, quantity = 1) => {
        if (used) return;
        used = true;
        if (i === buttons.length - 1) return;
        const sale = sales[i - exit];
        if (sale) {
          if (!sale.sale || !sale.price || sale.disabledReason) return stale();
          const value = sellQuoted(sale.sale, sale.price, quantity);
          if (!value) return stale();
          return sprzedano(value);
        }
        const entry = entries.find(e => e.index === i);
        if (entry && (quantity !== 1 || entry.disabledReason || !this.currentShopOffer(entry))) return stale();
        req.onChoose(i, quantity);
        if (entry?.refresh) refresh();
      },
    });
  }

  /** Goods that quests in progress still want (the merchant warns before such a sale). */
  private potrzebneDoZadan() {
    const ile: Partial<Record<Owoc, number>> = {};
    const dodaj = (co: Owoc, n: number) => { ile[co] = (ile[co] ?? 0) + n; };
    for (const { m } of this.missions) {
      const z = zadanieOf(m);
      if (z.typ === 'zbierz' && z.towar && ['active', 'goal'].includes(missionState(m))) dodaj(z.towar, z.ile ?? 1);
    }
    if (session.missions[MARTIN.zadanie.id] === 'active') dodaj(MARTIN.zadanie.towar, MARTIN.zadanie.ile);
    return ile;
  }

  private currentShopOffer(e: ShopEntry) {
    if (e.price !== undefined && (!Number.isSafeInteger(e.price) || e.price < 0)) return false;
    if (e.available && !e.available(e)) return false;
    if (e.itemId) {
      const current = item(e.itemId);
      return !!current && !!current.cenaDiamenty === !!e.diamonds
        && (current.cenaDiamenty ?? this.cenaDla(current)) === e.price;
    }
    const [type, id] = e.id.split(':');
    if (type === 'repair') return repairable().includes(id) && repairCost(id) === e.price;
    if (type === 'tent') return NAMIOT.rodzaje[Number(id)]?.cena === e.price;
    if (type === 'talizman') return PRZEPISY_TALIZMANOW.find(r => r.przedmiot === id)?.zloto === e.price;
    return true;
  }

  /** Buys an item: pays, equips it or puts it in the backpack. */
  private buy(p: Przedmiot) {
    if (p.pojazd) return;
    const diamonds = p.cenaDiamenty ?? 0;
    if (diamonds ? session.diamenty < diamonds : session.coins < this.cenaDla(p)) {
      this.toast(diamonds ? tx(`Za mało diamentów – ${p.nazwa} kosztuje ${diamonds} 💎.`, 'Not enough diamonds.') : tx(`Za mało monet – ${p.nazwa} kosztuje ${this.cenaDla(p)}.`, 'Not enough coins.'));
      return;
    }
    const where = addItem(p.id);
    if (!where) {
      this.toast(tx('Plecak pełny! Zrób miejsce w karcie postaci.', 'Backpack full! Free up a slot first.'));
      return;
    }
    if (diamonds) session.diamenty -= diamonds;
    else spend(this.cenaDla(p));
    repair(p.id); // a new one is whole
    const kind = ammoOf(p);
    const arrows = kind ? Math.min(STRZALY.zLukiem, ammoRoom(kind)) : 0;
    if (kind) addAmmo(kind, arrows);
    this.applySkill();
    this.emitHud();
    this.toast(tx((where === 'equipped' ? `Kupiłeś i założyłeś: ${p.nazwa}!` : `Kupiłeś: ${p.nazwa} (w plecaku).`) + (kind && arrows ? ` Do tego ${arrows} ${AMUNICJA[kind].wielu}.` : ''),
      where === 'equipped' ? 'Purchased and equipped.' : 'Purchased and added to your backpack.'));
    this.save();
  }

  private repairItem(id: string) {
    const cost = repairCost(id);
    if (!cost) return;
    if (session.coins < cost) return this.toast(tx(`Za mało monet – naprawa kosztuje ${cost}.`, `Repair costs ${cost} coins. You need more gold.`), 2200);
    spend(cost);
    repair(id);
    this.emitHud();
    this.toast(tx(`🔧 ${item(id)!.nazwa} jak nowy!`, `Repaired · ${shopName(item(id)!)}`), 2000);
    this.save();
  }

  private buyArrows(k: Amunicja, n: number) {
    if (!ownedAmmo().includes(k) || n > ammoRoom(k) || n <= 0) return;
    const a = AMUNICJA[k];
    const cost = cenaAmunicji(k, n);
    if (session.coins < cost) return this.toast(tx(`Za mało monet – ${n} ${a.wielu} kosztuje ${cost}.`, 'Not enough coins.'), 2200);
    spend(cost);
    addAmmo(k, n);
    this.emitHud();
    this.toast(tx(`${a.ikona} +${n} ${a.wielu} (masz ${gear.ammo[k]}).`, `Ammo +${n} · ${gear.ammo[k]}/${STRZALY.kolczan}`), 1800);
    this.save();
  }

  /** The weapon's state for the HUD line: worn %, broken, arrows left. */
  private wearLabel() {
    const id = gear.equip.bron;
    const c = condition(id);
    let out = '';
    if (c && (session.level.zuzycie || item(id)?.szklany)) {
      const pct = Math.max(1, Math.floor((100 * c.left) / c.max));
      if (c.left <= 0) out += ' · 🔧0%';
      else if (item(id)?.szklany) out += ` · ${c.left}/${c.max}`;
      else if (pct < 100) out += ` · ${pct}%`;
    }
    const k = ammoOf(item(id));
    if (k) out += ` · ${AMUNICJA[k].ikona}${gear.ammo[k]}`;
    return out;
  }

  /**
   * The glass sword bursts in the hero's hand: the artist's 4 frames once (100/100/100/180 ms, never
   * looped, one anchor for all frames), then the remains fade out (ikony12 B animation, 5 Oct 2026).
   */
  private shatterGlass() {
    if (!this.textures.exists('szklo-peka')) return;
    const size = WALKA.wielkoscBroni * 1.6 * SKALA_POSTACI;
    const img = this.add.image(this.player.x + 4 * SKALA_POSTACI, this.player.y - 8 * SKALA_POSTACI, 'szklo-peka', 0)
      .setDisplaySize(size, size).setDepth(this.player.depth + 2);
    const times = [100, 100, 100, 180];
    let at = 0;
    times.forEach((ms, f) => {
      this.time.delayedCall(at, () => img.active && img.setFrame(f));
      at += ms;
    });
    this.time.delayedCall(at, () => this.tweens.add({ targets: img, alpha: 0, duration: 250, onComplete: () => img.destroy() }));
  }

  /** One blow or shot wore the weapon: say when it got blunt, broke or shattered. */
  private wearWeapon(id: string | null | undefined) {
    const p = item(id);
    // Rdza rdzawców (etap 2b): walcząc w rdzy, broń tępi się podwójnie (tylko tryby ze zużyciem).
    if (this.time.now < this.rdzaDo && session.level.zuzycie) useWeapon(id, session.level.zuzycie);
    const r = useWeapon(id, session.level.zuzycie);
    if (!p || r === 'ok') return;
    if (r === 'warn') this.toast(`⚠️ ${p.nazwa} się tępi – napraw go w sklepie.`, 2600);
    else if (r === 'broken') this.toast(`🔧 ${p.nazwa} się zepsuł! Bije jak kijek, dopóki go nie naprawisz w sklepie.`, 3500);
    else {
      const spare = gear.bag.some((sl) => sl && 'item' in sl && item(sl.item)?.miejsce === 'bron');
      this.toast(`💥 ${p.nazwa} pękł! ${spare ? 'Załóż inną broń z plecaka (karta postaci).' : 'Został ci kijek.'}`, 3000);
      if (p.szklany) this.shatterGlass();
      this.applySkill();
    }
    this.emitHud();
  }

  /** The next better item of each kind this place sells. */
  private offers(where: 'sklep' | 'biblioteka') {
    const out: Przedmiot[] = [];
    const groups: [Przedmiot['miejsce'], Przedmiot['rodzaj']?][] =
      where === 'biblioteka' ? [['bron', 'magia'], ['dystans', 'magia'], ['helm'], ['zbroja']] : [['bron'], ['bron', 'luk'], ['dystans'], ['dystans', 'luk'], ['zbroja'], ['helm'], ['buty']];
    for (const [miejsce, rodzaj] of groups) {
      const all = PRZEDMIOTY.filter((p) => (!p.baza || p.baza === p.id) && p.miejsce === miejsce && p.rodzaj === rodzaj && p.cena > 0 && (p.gdzie ?? 'sklep') === where && !p.szklany && !p.oburacz && !p.narzedzie && !p.pomoc && !p.stroj);
      if (miejsce === 'helm') {
        // Headwear is also about looks: every one not owned yet is on offer.
        out.push(...all.filter((p) => !owns(p.id)));
        continue;
      }
      if (miejsce === 'zbroja') out.push(...PRZEDMIOTY.filter((p) => p.stroj && (!p.baza || p.baza === p.id) && (p.gdzie ?? 'sklep') === where && !owns(p.id)));
      const best = Math.max(0, ...all.filter((p) => owns(p.id)).map((p) => p.moc), miejsce === 'bron' && !rodzaj ? 1 : 0);
      const next = all.filter((p) => p.moc > best).sort((a, b) => a.moc - b.moc)[0];
      if (next) out.push(next);
    }
    if (where === 'biblioteka') out.push(...PRZEDMIOTY.filter(p => p.pomoc && !owns(p.id)));
    // A side branch: the glass sword, always on offer while not owned.
    if (where === 'sklep') out.push(...PRZEDMIOTY.filter((p) => (p.szklany || p.oburacz) && (p.gdzie ?? 'sklep') === 'sklep' && p.cena > 0 && !owns(p.id)));
    return out;
  }

  private label(p: Przedmiot) {
    if (p.uzycie) return `${p.nazwa} – ${this.cenaDla(p)} monet`;
    const what = p.miejsce === 'bron' ? weaponRows(p, 'buy')[0].join(' ') : p.rodzaj === 'magia' ? `czary +${premiaWsparcia(p)}` : p.rodzaj === 'luk' ? `strzały +${premiaWsparcia(p)}` : `pancerz ${p.moc}`;
    return `${p.nazwa} – ${this.cenaDla(p)} monet (${what})`;
  }


  /** Every shop sells the teleport stone, but only to the testers the server names. */
  private kamienWSklepie(): Przedmiot[] {
    return kamien.stan && kamien.token === session.token && !owns(KAMIEN) ? [item(KAMIEN)!] : [];
  }

  private shopStock(p: CityPlace) {
    const offers = this.offers('sklep');
    if (p.kind === 'library' && gear.magic) {
      for (const o of this.offers('biblioteka')) if (!offers.some(q => q.id === o.id)) offers.unshift(o);
    }
    if (this.sellsAxe(p) && !ownsAxe()) offers.unshift(item('siekiera')!);
    return [...this.kamienWSklepie(), ...offers];
  }

  private openShop(p: CityPlace, _legacyTab = 0) {
    const science = miejsceNauki(p);
    const offers = this.shopStock(p);
    const title = p.kind === 'merchant' ? tx(`Stragany (${p.name})`, `Market (${p.name})`) : p.name;
    const tabs = science ? this.scienceTabs(1) : undefined;
    // Grandma Grażynka's garden tools wait at the shop nearest her village.
    const tools = !science && this.fixed.grazynkaStep() === 'sklep' && this.fixed.grazynkaShop()?.id === p.id ? ['🧺 Odbierz narzędzia babci Grażynki'] : [];
    // Repairs of worn weapons, and ammunition for every ranged weapon owned (+50, +100, full).
    const fixes = science ? [] : repairable();
    const packs = ownedAmmo().flatMap((k) => {
      const room = ammoRoom(k);
      return room > 0 ? [...new Set([50, 100].filter((n) => n < room).concat(room))].map((n) => ({ k, n, full: n === room })) : [];
    });
    const extra: [string, () => void][] = [
      ...fixes.map((id): [string, () => void] => {
        const c = condition(id)!;
        return [`🔧 Napraw: ${item(id)!.nazwa} (${Math.round((100 * c.left) / c.max)}%) – ${repairCost(id)} monet`, () => this.repairItem(id)];
      }),
      ...packs.map(({ k, n, full }): [string, () => void] => [`${AMUNICJA[k].nazwa} +${n}${full ? ' (do pełna)' : ''} – ${cenaAmunicji(k, n)} monet`, () => this.buyArrows(k, n)]),
    ];
    const quiver = ownedAmmo().map((k) => `\n${AMUNICJA[k].ikona} ${AMUNICJA[k].nazwa}: ${gear.ammo[k]}/${STRZALY.kolczan}`).join('');
    const entries: ShopEntry[] = [
      ...tools.map((name, i): ShopEntry => ({ id: 'grazynka:tools', index: i, name, category: 'services',
        description: 'Narzędzia czekają dla babci Grażynki.', action: tx('Odbierz', 'Collect') })),
      ...fixes.map((id, i): ShopEntry => ({ id: `repair:${id}`, index: tools.length + i, name: shopName(item(id)!),
        category: 'services', picture: itemPictureUrl(id), description: tx('Przywróć przedmiotowi pełną wytrzymałość.', 'Restore full durability.'),
        stats: [[tx('Wytrzymałość', 'Durability'), `${condition(id)!.left}/${condition(id)!.max}`]], price: repairCost(id), action: tx('Napraw', 'Repair'), badge: '↻' })),
      ...packs.map(({ k, n }, i): ShopEntry => ({ id: `ammo:${k}:${n}`, index: tools.length + fixes.length + i,
        name: `${tx(AMUNICJA[k].nazwa, { strzaly: 'Arrows', belty: 'Bolts', naboje: 'Bullets' }[k])} +${n}`, category: 'ammo', picture: itemAssetUrl(k),
        description: tx('Uzupełnij zapas amunicji.', 'Refill your ammunition.'), stats: [[tx('Masz', 'In stock'), `${gear.ammo[k]}/${STRZALY.kolczan}`],
          [tx('W zestawie', 'Pack size'), String(n)], [tx('Po zakupie', 'After purchase'), `${gear.ammo[k] + n}/${STRZALY.kolczan}`]],
        price: cenaAmunicji(k, n), action: tx('Kup', 'Buy'),
        available: quote => ownedAmmo().includes(k) && ammoRoom(k) >= n && cenaAmunicji(k, n) === quote.price })),
      ...offers.map((o, i) => ({ ...shopItem(o, tools.length + extra.length + i, this.cenaDla(o)),
        available: () => this.shopStock(p).some(it => it === o) })),
    ];
    this.shopDialog(p, {
      title, tabs,
      text: (p.id.startsWith('wlaz:') ? tx(`Straganiarz w hali kulociągu.`, `The trader in the Ballway hall.`) + ` Masz ${session.coins} monet.` : p.kind === 'merchant' ? `Kupcy rozstawili stragany przy rondzie. Masz ${session.coins} monet.` : `${this.sprzedawca(p)} Masz ${session.coins} monet.`) + quiver + (offers.length ? '' : '\n\nMasz już najlepsze rzeczy, jakie tu mają!'),
      buttons: [...tools, ...extra.map(([l]) => l), ...offers.map((o) => this.label(o)), 'Wyjdź'],
      icons: [...tools.map(() => null), ...fixes.map((id) => itemTexture(id)), ...packs.map(({ k }) => `item-${k}`), ...offers.map((o) => itemTexture(o.id)), null],
      onChoose: (i) => {
        if (i < 0) return this.scienceTab(p, i);
        if (tools.length && i === 0) {
          if (this.fixed.pickUpTools()) this.dialog({ title: '🧺 Narzędzia', text: tr(GRAZYNKA.wSklepie), buttons: ['OK'], onChoose: () => {} });
          this.emitHud();
          return;
        }
        const e = extra[i - tools.length];
        if (e) {
          e[1]();
          return this.openShop(p, 0);
        }
        const o = offers[i - tools.length - extra.length];
        if (o) this.buy(o);
      },
    }, entries, () => this.openShop(p, 0), p.kind === 'merchant' ? 'Kupcy rozstawili stragany przy rondzie.' : this.sprzedawca(p), 'all');
  }

  /** Schools give quizzes: questions, riddles and number puzzles (content/quizy.ts, quizzes.ts). */
  private schoolStars(p: CityPlace) {
    if (session.level.wiek === 6) return 1;
    if (p.kind === 'university') return 3;
    const secondary = p.isced ? /(?:^|[;, ])3(?:$|[;, ])|secondary|high_school/i.test(p.isced) : false;
    return secondary || /liceum|technikum|branżow|high school|secondary school|lycée|gymnasium/i.test(p.name) ? 2 : 1;
  }

  private openSchool(p: CityPlace) {
    // d.a = questions answered today, d.n = when the break ends (minutes after midnight).
    const d = this.dailyCount(`szkola:${p.id}`);
    const stars = this.schoolStars(p);
    const title = przedszkole(p) ? p.name : `${'★'.repeat(stars)} · ${p.name}`;
    const now = new Date();
    const mins = now.getHours() * 60 + now.getMinutes();
    if (d.a >= SZKOLA_QUIZ.naSzkoleDziennie) {
      this.dialog({ title, text: tx('Mędrcy mają na dziś dość pytań. Wróć jutro albo poszukaj mędrców w innej szkole!', 'The sages have asked enough for today. Come back tomorrow or find the sages of another school!'), buttons: [tx('Do jutra!', 'See you tomorrow!')], onChoose: () => {} });
      return;
    }
    if (d.a > 0 && d.a % SZKOLA_QUIZ.naLekcje === 0 && mins < d.n) {
      const hh = Math.floor(d.n / 60) % 24;
      const mm = String(d.n % 60).padStart(2, '0');
      this.dialog({ title, text: tx(`🔔 Przerwa! Mędrcy piją herbatę i spierają się o odpowiedzi. Kolejne pytania o ${hh}:${mm} – wróć wtedy.`, `🔔 Break! The sages are drinking tea and arguing about answers. More questions at ${hh}:${mm} – come back then.`), buttons: ['OK'], onChoose: () => {} });
      return;
    }
    this.dialog({
      title,
      // Owner, 19 Dec 2026: no teacher at the blackboard – the school's sages test what you know.
      text: tx('Przy tablicy czekają szkolni mędrcy. Chętnie sprawdzą, ile wiesz o świecie: wiedza, zagadki, łamigłówki i trochę liczenia.',
        'The school sages wait by the blackboard. They would love to test what you know about the world: knowledge, riddles, puzzles and a bit of maths.'), // no reward told up front (owner 7 Oct 2026)
      buttons: [tx('🧠 Sprawdź wiedzę', '🧠 Test your knowledge'), tx('Wyjdź', 'Leave')],
      onChoose: (i) => {
        if (i !== 0) return;
        const ll = this.city.toLatLon(p.door.x, p.door.y);
        const z = schoolQuiz(p.id, d.d, d.a, session.age, krajMapy(session.mapId, ll.lat, ll.lon), session.level.wiek === 6 ? undefined : stars);
        const nth = d.a;
        const hard = session.level.wiek === 6 ? SZKOLA_QUIZ.trudniejOd.filter((from) => nth + 1 >= from).length : 0;
        const tag = hard ? ` ${'🔥'.repeat(hard)}` : '';
        this.askRiddle(title, `📝 ${z.kategoria}${tag}`, z, SZKOLA_QUIZ.exp, `quiz:${p.id}:${d.d}:${nth}`, (right) => {
          d.a++;
          quizAnswered(z);
          // After a lesson (naLekcje questions) a break: back in przerwaMin minutes, rounded up to :x0/:x5.
          if (d.a % SZKOLA_QUIZ.naLekcje === 0) {
            const t = new Date();
            d.n = Math.ceil((t.getHours() * 60 + t.getMinutes() + SZKOLA_QUIZ.przerwaMin) / 5) * 5;
          }
          // A wizard also gets better at magic by thinking hard.
          if (right && gear.magic && SZKOLA_QUIZ.magia) this.practiced('magia', SZKOLA_QUIZ.magia);
        }, { coins: SZKOLA_QUIZ.monety, then: () => this.openSchool(p) });
      },
    });
  }

  /** A per-day counter kept in the save (session.daily). */
  private dailyCount(id: string) {
    const day = today();
    // Yesterday's school counters are not needed any more.
    for (const k of Object.keys(session.daily)) if (k.startsWith('szkola:') && session.daily[k].d !== day) delete session.daily[k];
    const d = session.daily[id];
    if (!d || d.d !== day) session.daily[id] = { d: day, n: 0, a: 0 };
    return session.daily[id];
  }

  /** Libraries teach magic and sell magic items. */
  private scienceTabs(active: number) {
    return { labels: [tx('Naukowiec', 'Scientist'), tx('Handel', 'Trade')], active };
  }

  private scienceTab(p: CityPlace, index: number) {
    if (index === -1) return przedszkole(p) ? this.openPreschool(p) : this.openLibrary(p);
    if (index === -2) this.openShop(p);
  }

  private scienceTalk(p: CityPlace) {
    this.dialog({ title: 'Naukowiec', text: przedszkole(p)
      ? 'Widzisz te okrągłe okna? Przez każde widać inny kawałek miasta. Zanim wejdziemy wyżej, poćwiczymy liczenie i zagadki.'
      : 'Zbieram opowieści podróżników. Gdy wrócisz z wyprawy dla Towarzystwa, możesz oddać relację w dowolnej bibliotece.',
      buttons: ['Wróć'], onChoose: () => this.scienceTab(p, -1) });
  }

  private openPreschool(p: CityPlace) {
    this.shopDialog(p, {
      title: p.name, tabs: this.scienceTabs(0),
      text: 'Zapraszam na krótką lekcję. Zaczniemy od zagadki?',
      buttons: ['Porozmawiaj', 'Rozpocznij naukę', 'Wyjdź'],
      onChoose: i => {
        if (i < 0) return this.scienceTab(p, i);
        if (i === 0) this.scienceTalk(p);
        if (i === 1) this.openSchool(p);
      },
    }, [], () => this.openPreschool(p), 'Nauka i zagadki');
  }

  private openLibrary(p: CityPlace) {
    const learn = gear.magic ? [] : [`Naucz się magii – ${NAUKA_MAGII} monet`];
    const left = BIBLIOTEKA_ZAGADKI.naSesje - session.libRiddles;
    // The learned society's survey: the way to a village (one per library per login).
    const known = this.missions.find((rm) => rm.m.placeId === p.id && (rm.m.id.endsWith(`-${session.nonce}`) || session.gen[rm.m.id]));
    const survey = known ? null : mapMissionForLibrary(this.city, p);
    // A finished survey from any library can be handed in here.
    const report = this.missions.find((rm) => rm.m.dowolnaBiblioteka && missionState(rm.m) === 'goal');
    const surveyBtn = report ? `📜 ${tx('Oddaj szkic', 'Hand in sketch')}: ${report.m.tytul}` : known ? `🗺 ${known.m.tytul}` : survey ? `🗺 ${survey.tytul} (+${survey.doswiadczenie} EXP)` : null;
    const riddleBtn = left > 0 ? `🧩 Zagadka naukowca (zostały ${left})` : '🧩 Zagadki na dziś wyczerpane';
    const mapBtn = this.mamMapePodroznika() ? null : `🗺 Przepisz dworce z mapy – ${MAPA_PODROZNIKA.cena} 💰`;
    this.shopDialog(p, {
      title: p.name, tabs: this.scienceTabs(0),
      text: gear.magic ? 'Spróbujesz rozwiązać zagadkę? Możemy też porozmawiać o wyprawach.'
        : 'Mogę nauczyć cię magii. Potem przytrzymaj atak z różdżką, kulą lub księgą w dłoni.',
      buttons: ['Porozmawiaj', ...learn, ...(surveyBtn ? [surveyBtn] : []), riddleBtn, ...(mapBtn ? [mapBtn] : []), 'Wyjdź'],
      onChoose: (index) => {
        if (index < 0) return this.scienceTab(p, index);
        if (index === 0) return this.scienceTalk(p);
        const i = index - 1;
        const at = learn.length;
        if (surveyBtn && i === at) {
          if (report) return this.openMissionDialog(report);
          if (known) return this.openMissionDialog(known);
          const m = survey!;
          const rm: ResolvedMission = { m, door: { ...p.door, building: p.building ?? undefined }, target: resolvePlace(this.city, m.zadanie.miejsce) };
          return this.openMissionDialog(rm, () => {
            session.gen[m.id] = m;
            this.addMission(rm, false);
          });
        }
        if (i === at + (surveyBtn ? 1 : 0)) return this.libraryRiddle(p);
        if (mapBtn && i === at + (surveyBtn ? 1 : 0) + 1) return this.buyTravellerMap(() => this.openLibrary(p), `Naukowiec – ${p.name}`);
        if (learn.length && i === 0) {
          if (session.coins < NAUKA_MAGII) {
            this.openLibrary(p);
            this.toast(`Za mało monet – nauka kosztuje ${NAUKA_MAGII}.`);
            return;
          }
          spend(NAUKA_MAGII);
          gear.magic = true;
          this.emitHud();
          this.openLibrary(p);
          this.toast('Jesteś teraz także magiem! Kup różdżkę, by rzucać zaklęcia.', 3000);
          this.save();
          return;
        }
      },
    }, [], () => this.openLibrary(p), 'Księgi, magia i opowieści z dalekich wypraw.');
  }

  /** A librarian's riddle: at most BIBLIOTEKA_ZAGADKI.naSesje per session, one try each. */
  private libraryRiddle(p: CityPlace) {
    const { naSesje, exp } = BIBLIOTEKA_ZAGADKI;
    if (session.libRiddles >= naSesje) {
      this.dialog({ title: `📚 ${p.name}`, text: `Naukowiec uśmiecha się. „Na dziś wystarczy. Zadałem ci już ${naSesje} zagadki. Wróć następnym razem!”`, buttons: ['OK'], onChoose: () => {} });
      return;
    }
    const n = session.libRiddles++;
    const r = riddleFor({ id: `lib:${p.id}:${session.nonce}:${n}`, x: 0, y: 0, name: '', greeting: '', difficulty: 0 }, today(), session.age, session.seen);
    // Not asked again within NIE_POWTARZAJ_DNI days, right or wrong.
    session.seen[r.key] = dayNumber(today());
    this.dialog({
      title: `🧩 Zagadka naukowca (${n + 1}/${naSesje})`,
      text: `${r.question}\n\nTylko jedna próba!`,
      buttons: [...r.answers],
      odpowiedzi: true,
      onChoose: (i) => {
        const right = i === r.correct;
        if (right) {
          session.exp += extraExp(exp,'zagadka','biblioteka');
          session.stats.riddles = (session.stats.riddles ?? 0) + 1;
          this.emitHud();
        }
        this.dialog({
          title: right ? '🎉 Brawo!' : '😕 Niestety…',
          text: right ? `Dobra odpowiedź! +${exp} EXP.` : `Dobra odpowiedź to: ${r.answers[r.correct]}.`,
          buttons: ['OK'],
          onChoose: () => {},
        });
        this.save();
      },
    });
  }

  /**
   * The heal button (🧪/🍎, key H): a potion when 2+ hearts are missing (or
   * there isn't enough fruit), else 20 fruit for one heart.
   */
  /** Fruit eaten for one heart (fewer in the QR demo). */
  fruitPerHeart() {
    return demo.on ? SEN.owocowNaSerce : LECZENIE_OWOCAMI.owocow;
  }

  /**
   * The HUD's heal button (and key H), as the spec says: a potion when there is one,
   * else fruit (LECZENIE_OWOCAMI.owocow for one heart).
   */
  healButton() {
    if (this.player.isDead) return;
    if (this.player.hp >= PLAYER.maxHp) return this.toast('Masz pełne zdrowie.', 1200);
    if (this.potions() > 0) return this.drinkPotion();
    if (totalFruit() >= this.fruitPerHeart()) return this.eatFruit();
    if (nextFood()) return this.eatPreparedFood();
    this.toast(`Nie masz czym się uleczyć: zbierz ${this.fruitPerHeart()} owoców albo kup miksturę u alchemika (stacja benzynowa).`, 3000);
  }

  quickHeal() {
    return this.healButton();
  }

  private eatPreparedFood() {
    const food = nextFood();
    if (!food || this.player.isDead || this.player.hp >= PLAYER.maxHp) return;
    if (!takeItem(food.id)) return;
    this.player.heal(2 * food.leczenie!);
    this.emitHud(); this.save();
    this.toast(`${foodIcon(food.id) ?? '🥣'} Zjedzone: ${food.nazwa}. +${food.leczenie} ${food.leczenie === 1 ? 'serce' : food.leczenie! < 5 ? 'serca' : 'serc'}.`);
  }

  /** A potion: full health and a bonus (blue) heart for a while; it also cures a dragon's poison, burns and acid. */
  /** Healing potions: the backpack's stacks plus what an old save's counter still holds. */
  potions() {
    return potionCount() + session.mikstury;
  }

  /** Klątwa legendy (etap 4): nie kumuluje się – odnawia czas; ikona przy portrecie. */
  private rzucKlatwe(typ: 'udar' | 'pech', ms: number, sila: number) {
    if (this.player.isDead) return;
    const nowa = !this.klatwa || this.klatwa.typ !== typ || this.time.now >= this.klatwa.do;
    this.klatwa = { typ, do: this.time.now + ms, sila };
    if (nowa) this.toast(`${KLATWA_TEKSTY.rzucona} ${KLATWA_TEKSTY[typ].nazwa()}`, 2400);
    ikonaKlatwy(typ, ms / 1000, (t) => this.toast(t, 4200));
  }

  private zdejmijKlatwe(cicho = false) {
    if (!this.klatwa) return;
    this.klatwa = null;
    ikonaKlatwy(null);
    if (!cicho) this.toast(KLATWA_TEKSTY.zdjeta, 1800);
  }

  private klatwaTick(now: number) {
    if (!this.klatwa) return;
    if (now >= this.klatwa.do) { this.zdejmijKlatwe(); return; }
    ikonaKlatwy(this.klatwa.typ, (this.klatwa.do - now) / 1000, (t) => this.toast(t, 4200));
  }

  /** Pech Licha: tyle punktów celności mniej. */
  private pechKlatwy() {
    return this.klatwa?.typ === 'pech' && this.time.now < this.klatwa.do ? this.klatwa.sila * 100 : 0;
  }

  private drinkPotion() {
    if (!takePotion()) session.mikstury--;
    this.stany = {};
    this.zdejmijKlatwe(true);
    this.player.heal(PLAYER.maxHp);
    this.player.extra = ALCHEMIK.premiaSerc * 2;
    this.player.extraUntil = Date.now() + ALCHEMIK.premiaMinut * 60_000;
    this.toast(`🧪 Glup, glup! Pełne zdrowie i dodatkowe serduszko na ${ALCHEMIK.premiaMinut} minut.`, 2500);
    this.emitHud();
  }

  /** The normal dialog owns the pause, input guard and return to the world. */
  private openAlchemist(p: Pick<CityPlace, 'name'> & Partial<Pick<CityPlace, 'id' | 'sellerKey'>>) {
    let busy = false;
    const alchemist: Alchemist = {
      place: p.name,
      portrait: p.id ? shopPortrait({ kind: 'alchemist', name: p.name, id: p.id, sellerKey: p.sellerKey }) : undefined,
      read: () => this.alchemyState(),
      confirm: async (id, revision) => {
        if (busy) return 'changed';
        const now = this.alchemyState();
        if (revision !== now.revision) return 'changed';
        const gotowa = id.startsWith('buy:');
        const buy = id === 'buy' || gotowa;
        const recipe = now.recipes.find(r => r.id === (gotowa ? id.slice(4) : buy ? 'mikstura' : id));
        const price = gotowa ? cenaEsencji(recipe?.essence) : now.price;
        if (!recipe?.fits || (gotowa && !recipe.essence) ||
          (buy ? !(price > 0) || now.coins < price : recipe.ingredients.some(i => i.have < i.need))) return 'changed';

        // Inventory helpers mutate slots in place. Work on a private copy and
        // keep the original (including holes) until the queued save succeeds.
        const bag = gear.bag, resources = gear.resources, coins = session.coins, spent = session.stats.spent;
        const token = session.token;
        busy = true;
        try {
          gear.bag = structuredClone(bag);
          gear.resources = structuredClone(resources);
          if (buy) spend(price);
          const made = recipe.essence ? (buy ? addEssence(recipe.essence.id) : this.brewEssence(recipe.essence))
            : (buy || eatInventoryFruit(now.foodCost)) && addPotion();
          if (!made) throw new Error('alchemy inventory');
          this.keepFog();
          if (live() && !this.player.isDead) session.tu = this.miejsceZapisu();
          if (!await saveNow(this.player.hp)) throw new Error('alchemy save');
        } catch {
          if (session.token === token) {
            gear.bag = bag;
            gear.resources = resources;
            session.coins = coins;
            session.stats.spent = spent;
          }
          return 'error';
        } finally {
          busy = false;
        }
        this.emitHud();
        return 'ok';
      },
    };
    this.dialog({
      title: tx('⚗️ Alchemik', '⚗️ Alchemist'), text: '', alchemist,
      buttons: [tx('Wyjdź', 'Leave')], onChoose: () => resetKeys(),
    });
  }

  private alchemyState(): AlchemyState {
    const foodCost = session.flagi.receptura_alchemika ? Math.min(ALCHEMIK.owocow, 30) : ALCHEMIK.owocow;
    const recipes: AlchemyRecipe[] = [{
      id: 'mikstura', fits: true, owned: this.potions(),
      ingredients: [{ group: 'food', have: totalFruit(), need: foodCost }],
    }, ...ESENCJE.map(essence => ({
      id: essence.id, essence, fits: !bagFull(), ingredients: this.recipeText(essence),
      owned: gear.bag.filter(s => s && 'esencja' in s && s.esencja === essence.id).length,
    }))];
    const state = { recipes, foodCost, coins: session.coins, price: ALCHEMIK.cena, used: bagUsed() };
    // A changed stack can affect which kinds are consumed even if the total is identical.
    return { ...state, revision: JSON.stringify([state, gear.bag, gear.resources.counts]) };
  }

  private recipeText(e: Esencja) {
    return (Object.entries(e.przepis) as [Grupa, number][]).map(([group, need]) => ({
      group, need, have: groupCount(group),
    }));
  }

  private brewEssence(e: Esencja) {
    return !bagFull() && this.recipeText(e).every(({ group, need }) => takeGroup(group, need) === need)
      && addEssence(e.id);
  }

  /** How much harder a blow lands with the weapon's essence (frost on the creatures sensitive to it). */
  private essenceBoost(e: Esencja | undefined, s: Enemy) {
    return e?.wrazliwe?.includes(s.kindId) ? e.mnoznik ?? 1 : 1;
  }

  /** The essence's side effect on a creature that survived the blow: stunned (oak) or frozen (frost). */
  private essenceHit(e: Esencja | undefined, s: Enemy, now: number) {
    if (!e || e.efekt === 'brak' || s.isDead || Math.random() >= e.szansa) return;
    if (e.efekt === 'oglusz') s.daze(now, e.ms);
    else s.daze(now, e.ms, '❄️', 0x9be7ff);
  }

  /** Eating fruit (character sheet): 20 fruit = one heart. Returns the new health, or null. */
  eatFruit(): number | null {
    if (this.player.isDead || this.player.hp >= PLAYER.maxHp) return null;
    if (!eatInventoryFruit(this.fruitPerHeart())) return null;
    this.player.heal(2 * LECZENIE_OWOCAMI.serduszek);
    this.emitHud();
    this.toast('Mniam! +1 ❤', 1200);
    return this.player.hp;
  }

  /** After things were put on or off in the character sheet. */
  /** What the hero wears that shows on the sprite. */
  private worn() {
    return { helm: gear.equip.helm, armor: gear.equip.zbroja, boots: gear.equip.buty };
  }

  /** Redraws the hero when a helmet, armour or boots go on or off. */
  private refreshLook() {
    if (hdOn) {
      // The new heroes: only the chosen character (character sheet) changes the picture.
      const key = heroTextureKey(session.look.postac, session.name, session.look);
      if (this.player.texture.key === key) return;
      const frame = this.player.frame.name;
      this.player.anims.stop();
      this.player.setTexture(useHdHero(this, session.look.postac, session.name, session.look), frame);
      fitHd(this.player);
      this.game.events.emit('hero-look');
      return;
    }
    const w = JSON.stringify(this.worn());
    if (w === this.wornKey) return;
    this.wornKey = w;
    const frame = this.player.frame.name;
    makePlayerTexture(this, session.look, this.worn());
    this.player.setTexture(PLAYER_TEX, frame);
  }

  gearChanged() {
    this.applySkill();
    this.vision = []; // a glowing sword changes how far we see
    this.emitHud();
  }

  /** For automated browser checks. */
  debugSession() {
    return session;
  }

  debugGear() {
    return gear;
  }

  debugAddFruit(f: Owoc) {
    return addFruit(f);
  }

  /** Shops and schools for the map screen. */
  placeMarkers() {
    return this.city.places.map((p) => ({ x: p.door.x, y: p.door.y, kind: p.kind }));
  }

  /** `onAccept` is for random missions: they join the game only when taken. */
  private openMissionDialog(rm: ResolvedMission, onAccept?: () => void, giverOnly = false) {
    const m = rm.m;
    const st = missionState(m);
    // The giver speaks (Misja.postac): their name over the mission's.
    const who = m.postac ? `${m.postac.imie} – ${m.tytul}` : m.tytul;
    if (m.zadanie.typ === 'brak' && !m.etapy?.length) {
      // Just a place (e.g. a partner with a secret code on a flyer).
      this.missionDialog(m, { title: who, text: m.opis, buttons: [tx('Do widzenia', 'Goodbye')], onChoose: () => {} });
    } else if (st === 'new' && this.questCount() >= ZADAN_NARAZ) {
      this.missionDialog(m, {
        title: who,
        text: `${m.opis}\n\n${tx(`Masz już ${ZADAN_NARAZ} zadania naraz – wróć, gdy skończysz któreś. (Aktywne zadania zobaczysz w karcie postaci 👤.)`, `You already have ${ZADAN_NARAZ} active quests. Finish one before accepting another. View active quests in your character sheet 👤.`)}`,
        buttons: ['OK'],
        onChoose: () => {},
      });
    } else if (st === 'new') {
      this.missionDialog(m, {
        title: who,
        // Owner 7 Oct 2026: no reward told when a quest is offered – only the explorers' (library) survey says it, so the player knows how far it sends him.
        text: m.opis + (m.dowolnaBiblioteka ? `\n\n${this.rewardText(m)}.` : '') + (m.wymaga?.zabierz && m.wymaga.przedmiot ? `\n\n(Oddajesz: ${item(m.wymaga.przedmiot)?.nazwa ?? m.wymaga.przedmiot})` : ''),
        buttons: [m.przyjmij ?? tx('Przyjmuję','Accept'), tx('Nie teraz','Not now')],
        onChoose: (i) => {
          if (i !== 0 || this.questsFull()) return;
          const w = m.wymaga;
          if (w?.zabierz && w.przedmiot) {
            if (!takeItem(w.przedmiot)) return this.toast(`Nie masz już: ${item(w.przedmiot)?.nazwa ?? w.przedmiot}`, 2500);
            this.gearChanged();
          }
          // Refuse a stale offer if another place already bound this scenario.
          if (m.scenariusz && (session.gen[m.id] || missionState(m) !== 'new')) return;
          if (m.scenariusz) session.gen[m.id] = m;
          setMissionState(m, 'active');
          session.etap[m.id] = 0;
          rm.target = stageTarget(this.city, m, rm.door);
          if (onAccept) onAccept(); // adds it, which also spawns its enemies
          else this.startMissionGoal(rm);
          this.refreshMarkers();
          this.emitHud();
          this.save();
          this.etapy.begin(rm);
        },
      });
    } else if (st === 'active') {
      // A talk, riddle, choice… happening right at this door: start it (again) instead of „not yet”.
      if (!giverOnly && this.etapy.poke(rm)) return;
      const z = zadanieOf(m);
      const count = z.typ === 'zbierz' && z.towar ? ` (masz ${fruitCount(z.towar)} z ${z.ile})` : '';
      const part = stageCount(m) > 1 ? tx(` (etap ${stageIndex(m) + 1} z ${stageCount(m)})`, ` (stage ${stageIndex(m) + 1} of ${stageCount(m)})`) : '';
      this.missionDialog(m, { title: who, text: `${tx('Jeszcze nie skończyłeś','Still in progress')}${part}.\n\n${tx('Cel','Goal')}: ${z.cel}${count}`, buttons: ['OK'], onChoose: () => {} });
    } else if (st === 'goal') {
      this.finishMission(rm);
    } else {
      this.missionDialog(m, { title: who, text: tx('Dziękujemy jeszcze raz za pomoc!', 'Thanks again for your help!'), buttons: ['OK'], onChoose: () => {} });
    }
  }

  /** A shop price: the steam pistol costs half with the gunsmith's drawing (flag schemat_pistoletu, Stary Gród Q2). */
  private cenaDla(p: { id: string; cena: number }) {
    return p.id === 'pistolet_parowy' && session.flagi.schemat_pistoletu ? Math.round(p.cena / 2) : p.cena;
  }

  /** "Nagroda: 150 EXP, 20 monet, Gwizdek Maszynisty i 1 💎" for the mission dialogs. */
  private rewardText(m: Misja) {
    const parts = [
      m.nagroda ? `${m.nagroda} ${tx('monet','coins')}` : '',
      `${missionExp(m)} EXP`,
      m.przedmiot ? item(m.przedmiot)?.nazwa ?? '' : '',
      ...(m.przedmioty ?? []).map((id) => item(id)?.nazwa ?? ''),
      m.tytul_bohatera ? tx(`tytuł „${m.tytul_bohatera}”`, `the title “${m.tytul_bohatera}”`) : '',
      m.diamenty ? `${m.diamenty} 💎` : '',
      m.flaga ? FLAGI_NAZWY[m.flaga] : '',
    ].filter(Boolean);
    const last = parts.pop();
    return `${tx('Nagroda','Reward')}: ${parts.length ? `${parts.join(', ')} ${tx('i','and')} ${last}` : last}`;
  }

  /** The reward dialog: at the mission's door, or right at the goal for „zakończ na miejscu” missions. */
  private finishMission(rm: ResolvedMission) {
    const m = rm.m;
    // Who says the closing words: the person at the goal for missions ending there, else the giver.
    const z = zadanieOf(m);
    const speaker = (m.naMiejscu || m.etapy?.length) && z.postac ? z.postac.imie : m.postac?.imie;
    this.missionDialog(m, {
      title: speaker ? `${speaker} – ${m.tytul}` : m.tytul,
      text: `${m.zakonczenie}\n\n${this.rewardText(m)}`,
      buttons: [tx('Dziękuję!','Thank you!')],
      onChoose: () => {
        if (missionState(m) !== 'goal') return; // already handed in (a double tap)
        const z = m.zadanie;
        if (!m.etapy?.length && z.typ === 'zbierz' && z.towar && !takeFruit(z.towar, z.ile ?? 1)) {
          // Refuse a stale offer if another place already bound this scenario.
          if (m.scenariusz && (session.gen[m.id] || missionState(m) !== 'new')) return;
          if (m.scenariusz) session.gen[m.id] = m;
          setMissionState(m, 'active');
          this.refreshMarkers();
          this.toast(tx('Czegoś jednak brakuje w plecaku!', 'Something is missing from your backpack after all!'));
          return;
        }
        earn(m.nagroda);
        session.stats.missions++;
        session.exp += inneExp(missionExp(m));
        // „Druga służba”: guard assignments (police bounties) done – the profession needs PROFESJA.sluzb of them.
        if (this.city.places.find((q) => q.id === m.placeId)?.kind === 'police') session.flagi.sluzby = (session.flagi.sluzby ?? 0) + 1;
        if (m.diamenty) {
          session.diamenty += m.diamenty;
          this.time.delayedCall(400, () => this.toast(`💎 +${m.diamenty} ${tx(m.diamenty === 1 ? 'diament' : 'diamenty', m.diamenty === 1 ? 'diamond' : 'diamonds')}!`, 2500));
        }
        const gifts = [m.przedmiot, ...(m.przedmioty ?? [])].filter((x): x is string => !!x && !!item(x));
        if (gifts.length) {
          const lost = gifts.filter((id) => !addItem(id));
          const got = gifts.filter((id) => !lost.includes(id));
          this.toast([got.length ? `${tx('Dostałeś', 'You got')}: ${got.map((id) => item(id)!.nazwa).join(', ')}!` : '', lost.length ? `${tx('Plecak pełny – przepadło', 'Backpack full – lost')}: ${lost.map((id) => item(id)!.nazwa).join(', ')}.` : ''].filter(Boolean).join('\n'), 2500);
          this.gearChanged();
        }
        if (m.flaga && m.flaga !== 'znizka_woznica' && !session.flagi[m.flaga]) {
          session.flagi[m.flaga] = 1;
          const what = m.flaga;
          this.time.delayedCall(2600, () => this.toast(what === 'schemat_pistoletu' ? '📜 Schemat pistoletu: pistolet parowy w sklepach za pół ceny!' : '📜 Receptura alchemika: mikstura z 30 owoców zamiast 50!', 4000));
        }
        if (m.tytul_bohatera) {
          session.story.title = m.tytul_bohatera;
          this.time.delayedCall(1200, () => this.toast(`🏅 ${tx('Nowy tytuł', 'New title')}: ${m.tytul_bohatera}!`, 3000));
        }
        delete session.etap[m.id];
        if (m.flaga === 'znizka_woznica' && !session.flagi.znizka_woznica) {
          session.flagi.znizka_woznica = 1;
          session.flagi.przejazd = (session.flagi.przejazd ?? 0) + 1;
          const discount = Math.round(WOZNICA.znizka * 100);
          this.time.delayedCall(2600, () => this.toast(tx(
            `🐴 Od teraz u woźniców płacisz o ${discount}% mniej. Jeden kurs ze stacji ${WOZNICA.gratisNaStacji} masz za darmo.`,
            `🐴 You now get ${discount}% off coach fares and one free ride from ${WOZNICA.gratisNaStacji} station.`,
          ), 4000));
        }
        setMissionState(m, 'done');
        this.plainAgain(m.id);
        this.refreshMarkers();
        this.emitHud();
        this.save(); // finishing a mission is a save point
      },
    });
  }

  /**
   * The goal is reached (enemies beaten, spot reached, things gathered, riddle solved): back to the
   * door for the reward, or – „zakończ na miejscu” – the reward right here, so a chain flows on.
   */
  private reachGoal(rm: ResolvedMission, said?: string) {
    setMissionState(rm.m, 'goal');
    this.refreshMarkers();
    // Multi-stage missions end where their last stage happens (its last stage is usually the talk with the giver).
    if (rm.m.naMiejscu || rm.m.etapy?.length) {
      this.finishMission(rm);
      return;
    }
    if (said !== undefined) this.toast(`${said} ${tx('Wróć do', 'Return to')}: ${rm.m.adres}`);
  }

  /**
   * The current stage is done: its story items change hands, its closing words show, and the mission moves
   * on to the next stage – or, after the last one, to its reward (reachGoal). One-stage missions go straight on.
   */
  completeStage(rm: ResolvedMission, said?: string) {
    const m = rm.m;
    if (missionState(m) !== 'active') return;
    const z = zadanieOf(m);
    const completedIndex = stageIndex(m);
    if (m.etapy?.length && z.typ === 'zbierz' && z.towar && !takeFruit(z.towar, z.ile ?? 1)) return;
    giveStory(z.daje);
    takeStory(z.zabiera);
    const last = stageIndex(m) >= stageCount(m) - 1;
    const after = () => {
      if (missionState(m) !== 'active' || stageIndex(m) !== completedIndex) return;
      if (last) return this.reachGoal(rm, said);
      session.etap[m.id] = stageIndex(m) + 1;
      rm.target = stageTarget(this.city, m, rm.door);
      this.startMissionGoal(rm);
      this.emitHud();
      this.save();
      if (said && !m.scenariusz) this.toast(`${said}${tx('Dalej', 'Next')}: ${zadanieOf(m).cel}`, 2500);
      this.etapy.begin(rm);
    };
    if (m.scenariusz && said && z.typ === 'decyzja') z.komunikat = said;
    // The chosen newspaper note is the ending itself. Keep it with the pending job until payment.
    if (last && m.naMiejscu && z.typ === 'decyzja' && !m.zakonczenie && said) m.zakonczenie = said;
    const gave = z.daje?.length ? `\n\n📜 ${tx('Masz', 'You have')}: ${z.daje.join(', ')}` : '';
    // The closing words (komunikat), then the next stage. One-stage missions keep their old messages.
    if (m.etapy?.length && (z.komunikat || gave)) this.dialog({ ...z.dialogueMeta, title: m.tytul, text: `${z.komunikat ?? ''}${gave}`.trim(), buttons: [tx('Dalej','Next')], onChoose: after });
    else after();
  }

  /** A timed walk ran out: back to the stage before it, no penalty. */
  stageBack(rm: ResolvedMission) {
    const m = rm.m;
    session.etap[m.id] = Math.max(0, stageIndex(m) - 1);
    rm.target = stageTarget(this.city, m, rm.door);
    this.startMissionGoal(rm);
    this.emitHud();
    this.dialog({ title: `⏱ ${m.tytul}`, text: tx('Czas minął! Spróbuj jeszcze raz.', 'Time is up! Try again.'), buttons: [tx('Jeszcze raz', 'Again')], onChoose: () => {} });
  }

  /** A mission dialog; where a secret code can be told, it gets one more button. */
  private missionDialog(m: Misja, req: DialogRequest) {
    if (!session.secrets.has(m.id)) return this.dialog(req);
    const secret = '🤫 Psst, mam tajemne hasło';
    this.dialog({
      ...req,
      buttons: [...req.buttons.slice(0, -1), secret, ...req.buttons.slice(-1)],
      onChoose: (i) => {
        const at = req.buttons.length - 1;
        if (i === at) this.tellSecret(m);
        else req.onChoose(i > at ? i - 1 : i);
      },
    });
  }

  /** Asks for a code (from a flyer in the real place) and gives its reward. */
  private async tellSecret(m: Misja) {
    if (bagFull()) {
      this.toast('Zrób najpierw miejsce w plecaku – nagroda musi się zmieścić!', 3000);
      return;
    }
    this.scene.pause();
    const code = await askText('🤫 Tajemne hasło', 'Ktoś tu nachyla się i szepcze: „Znasz hasło?”', 'hasło z ulotki');
    this.scene.resume();
    consumeAttack();
    if (!code) return;
    try {
      const { reward } = await api.redeem(session.token, m.id, code);
      const p = item(reward);
      if (!p || !addItem(reward)) throw new Error('Nie udało się odebrać nagrody.');
      session.stats.codes++;
      this.gearChanged();
      this.dialog({
        title: '✨ Hasło przyjęte!',
        text: `Dostajesz: ${p.nazwa}!${p.opis ? `\n\n${p.opis}` : ''}`,
        buttons: ['Wow, dzięki!'],
        onChoose: () => {},
      });
      this.save();
    } catch (e) {
      this.toast((e as Error).message, 3000);
    }
  }

  private markersAt = 0;
  private clockAt = 0;

  private checkGoals() {
    // Chains: a mission shows up as soon as its requirements are met (level, earlier mission, an item).
    if (this.time.now > this.markersAt) {
      this.markersAt = this.time.now + 1000;
      this.refreshMarkers();
    }
    this.etapy.update(this.missions, this.time.now, this.game.loop.delta);
    // A timed walk: the HUD line counts down.
    if (this.time.now > this.clockAt && this.missions.some((rm) => this.etapy.secondsLeft(rm.m.id, this.time.now) !== null)) {
      this.clockAt = this.time.now + 1000;
      this.emitHud();
    }
    for (const rm of this.missions) {
      const z = zadanieOf(rm.m);
      const st = missionState(rm.m);
      const multi = !!rm.m.etapy?.length;
      if (z.typ === 'zbierz' && z.towar) {
        // Enough in the backpack: take it back. (Sold or eaten meanwhile: not yet.)
        const have = fruitCount(z.towar) >= (z.ile ?? 1);
        if (st === 'active' && have) {
          if (multi) this.completeStage(rm, tx('Masz wszystko! ', 'You have it all! '));
          else this.reachGoal(rm, tx('Masz wszystko! ', 'You have it all! '));
        } else if (!multi && st === 'goal' && !have) {
          setMissionState(rm.m, 'active');
          this.refreshMarkers();
        }
        continue;
      }
      if (z.typ !== 'idz' || st !== 'active' || !rm.target) continue;
      if (Phaser.Math.Distance.Between(rm.target.x, rm.target.y, this.player.x, this.player.y) < GOAL_RADIUS) {
        // New controls: arriving only shows how to finish it – a double tap does (questTap).
        if (live()) {
          if (this.goalHinted !== rm.m.id) {
            this.goalHinted = rm.m.id;
            this.toast(tx(`👆 ${z.cel} · AKCJA lub ${skroty.akcja}`, `👆 ${z.cel} · ACT or ${skroty.akcja}`), 3200);
          }
          continue;
        }
        this.arriveGoal(rm);
      }
    }
  }

  private goalHinted = '';

  /** The hero reached a walk goal: what the mission says there, or the stage done. */
  private arriveGoal(rm: ResolvedMission) {
    const z = zadanieOf(rm.m);
    const multi = !!rm.m.etapy?.length;
    if (!multi && z.komunikat && !rm.m.naMiejscu) {
      setMissionState(rm.m, 'goal');
      this.refreshMarkers();
      if (rm.m.dowolnaBiblioteka) {
        // Choose once, at the end of the survey. Passing a different library must not retarget the arrow.
        const distance = (p: CityPlace) => Math.hypot(p.door.x - this.player.x, p.door.y - this.player.y);
        const nearest = this.city.places.filter(p => p.kind === 'library')
          .reduce<CityPlace | null>((a, p) => !a || distance(p) < distance(a) ? p : a, null);
        const choice = nearest && nearest.id !== rm.m.placeId ? nearest : null;
        this.dialog({
          title: `🗺 ${rm.m.tytul}`,
          text: z.komunikat
            + (choice ? tx(`\n\nNajbliższa biblioteka: ${choice.name}. Dokąd ma prowadzić strzałka?`, `\n\nNearest library: ${choice.name}. Where should the arrow point?`) : ''),
          buttons: choice ? [tx('Do najbliższej', 'Nearest library'), tx('Do zleceniodawcy', 'Original library')] : [tx('Wracam', 'Head back')],
          onChoose: i => {
            if (choice && i === 0) {
              const { lat, lon } = this.city.toLatLon(choice.door.x, choice.door.y);
              rm.m.wskazanaBiblioteka = { lat, lon, nazwa: choice.name };
            }
            this.emitHud();
            void this.save();
          },
        });
        return;
      }
      this.dialog({ title: `🗺 ${rm.m.tytul}`, text: z.komunikat, buttons: [tx('Wracam!', 'Heading back!')], onChoose: () => this.emitHud() });
    } else this.completeStage(rm, tx('Dotarłeś! ', 'You made it! '));
  }

  /** Mission doors for the map screen. */
  missionMarkers() {
    return this.missions.filter((rm) => missionAvailable(rm.m) && missionState(rm.m) !== 'done').map((rm) => ({ x: rm.door.x, y: rm.door.y, done: false }));
  }

  goalPosition() {
    return this.activeQuests().find((q) => q.pos)?.pos ?? null;
  }

  /** Radius (px) of the area to search, for wanted villains; 0 otherwise. */
  goalRadius() {
    const rm = this.missions.find((r) => missionState(r.m) === 'active');
    return rm && zadanieOf(rm.m).szukaj ? SEARCH_RADIUS + 10 : 0;
  }

  private appliedLevel = '';

  /** The level bonus (and worn items' life/speed): more life (the new part comes filled) and faster walking. */
  private applyLevel() {
    const lvl = poziomPostaci(session.exp);
    const zycie = gearLifeBonus();
    const bieg = gearSpeedBonus();
    this.player.attackCooldown = cooldown(this.handSkill()); // trening działa w pełni od 10. poziomu
    const key = `${lvl}|${zycie}|${bieg}`;
    if (key === this.appliedLevel && this.player.speed !== PLAYER.speed) return;
    this.appliedLevel = key;
    const max = zyciePostaci(session.level.serca, session.exp) + zycie;
    if (max > PLAYER.maxHp && !this.player.isDead) this.player.hp += max - PLAYER.maxHp;
    PLAYER.maxHp = max;
    this.player.hp = Math.min(this.player.hp, max);
    // The demo's protection from death must not grant the administrator's fivefold speed.
    this.player.speed = PLAYER.speed * szybkoscPostaci(session.exp) * (1 + bieg) * (session.immortal && !demo.on ? ADMIN_SZYBKOSC : 1);
  }

  /**
   * Active quests (the story first, then challenges and missions), at most
   * ZADAN_NARAZ, each with its arrow colour (kept while it stays active).
   */
  activeQuests(): QuestInfo[] {
    const list: Omit<QuestInfo, 'color'>[] = [];
    // The demo's own goal takes the story's place; quests taken in the demo (a newsboy's errand) still get their
    // arrows (owner, 12 Oct 2026: after taking the newsboy's quest no arrow showed).
    const recruit = this.prolog?.goal() ?? this.nabor?.goal() ?? null;
    // During the first duty (or the recruitment) its goal leads; quests taken meanwhile stay visible under it (report #6).
    const inProlog = !!(recruit && (session.story.prolog || session.story.nabor));
    const sprawa = inProlog ? null : this.port?.goal() ?? this.sprawa?.goal();
    if (sprawa) list.push(sprawa);
    const main = inProlog || sprawa || this.sprawa?.blokujeCien ? null : this.demoRun ? this.demoRun.goal() : this.story.goal();
    if (main) list.push({ id: this.demoRun ? 'demo' : 'main', main: true, title: this.demoRun ? 'Demo' : 'Cień smoka', ...main });
    const powrot = !inProlog && this.sprawa?.powrot();
    if (powrot) list.push(powrot);
    const zleceniePieca = !inProlog && this.sprawa?.zlecenie();
    if (zleceniePieca) list.push(zleceniePieca);
    for (const q of this.sideQuests()) list.push({ ...q, main: false });
    const ids = new Set(list.map((q) => q.id));
    for (const k of [...questColors.keys()]) if (!ids.has(k)) questColors.delete(k);
    const out: QuestInfo[] = list.slice(0, ZADAN_NARAZ).map((q) => {
      if (q.main) return { ...q, color: KOLOR_GLOWNEGO };
      if (!questColors.has(q.id)) {
        const used = new Set(questColors.values());
        questColors.set(q.id, KOLORY_ZADAN.find((c) => !used.has(c)) ?? KOLORY_ZADAN[questColors.size % KOLORY_ZADAN.length]);
      }
      return { ...q, color: questColors.get(q.id)! };
    });
    // An old character's invitation leads the HUD without hiding accepted quests or using their slots.
    if (recruit) out.unshift(recruit);
    // The start tutorial's arrow to the nearest newsboy (not a quest either).
    if (this.samouczekCel) {
      const c = this.samouczekCel;
      const m = Phaser.Math.Distance.Between(c.x, c.y, this.player.x, this.player.y) / PX_PER_M;
      out.push({ id: 'samouczek', main: false, title: `🗞 ${c.name}`, text: `🗞 ${c.name} – pierwsze zlecenie (${formatCzasPodrozy(m)})`, pos: { x: c.x, y: c.y }, color: '#ffd76a' });
    }
    // The traveller's map's guide: its own arrow, not counted among the quests.
    if (droga) {
      const pos = this.city.fromLatLon(droga.lat, droga.lon);
      const km = Phaser.Math.Distance.Between(pos.x, pos.y, this.player.x, this.player.y) / PX_PER_M / 1000;
      out.push({ id: 'droga', main: false, title: `🧭 Droga do: ${droga.nazwa}`, text: `🧭 ${IKONA_HUBA[droga.rodzaj]} ${droga.nazwa} (${formatCzasKm(km)})`, pos, color: MAPA_PODROZNIKA.kolor });
    }
    // Underground the surface's goals lie on another map: no arrows; one line about the dungeon instead (no arrow
    // either – finding the way is the point).
    if (this.loch) {
      if (this.city.loch?.sala) return out.filter(q => q.id === SPRAWA);
      if(this.city.loch?.astral){
        if(astral.stage!=='lost')return [];
        const text=tx('Wróć przez szczelinę.','Return through the rift.');
        return [{id:'loch',main:false,title:this.loch.nazwaPoziomu,text,pos:null,color:'#ffb35c'}];
      }
      if(this.loch.plan.kanal){
        const jama=lochSesja.druzyna?this.surface?.poziomJamy:undefined;
        if(lochSesja.druzyna && !jama?.wczytany)return [{id:'loch',main:false,title:this.loch.nazwaPoziomu,text:'…',pos:null,color:'#ffb35c'}];
        const ile=jama?jama.zostalo:this.posilki?.pozostalo??0;
        const text=ile?TEKSTY_WEJSC[this.loch.plan.kanal].zostalo()+' · '+ile
          :this.podNizej?tx('Zejdź niżej w najdalszej komnacie.','Go down in the farthest chamber.'):tx('To już wszyscy. Wróć na górę wejściem.','That was everyone. Go back up the way you came.');
        return [{id:'loch',main:false,title:this.loch.nazwaPoziomu,text,pos:null,color:'#ffb35c'}];
      }
      const n = this.loch.zostalo;
      const skrzynia = this.loch.skrzyniaPowod();
      const gdzie = skrzynia === 'brak' ? tx('zejście w głąb w najdalszej komnacie', 'the way down in the farthest chamber') : tx('skrzynia w najdalszej komnacie', 'the chest in the farthest chamber');
      const text = skrzynia === 'pusta' ? tx('🕯 Skrzynia otwarta – droga na górę czeka przy wejściu.', '🕯 Chest opened – the way up waits by the entrance.') : n ? `🕯 ${this.loch.nazwaPoziomu}: ${tx(n === 1 ? 'został 1 potwór' : `zostało ${n} potworów`, n === 1 ? '1 monster left' : `${n} monsters left`)}, ${gdzie}` : `🕯 ${tx('Czysto', 'Clear')} – ${gdzie}`;
      return [{ id: 'loch', main: false, title: `🕯 ${this.loch.nazwaPoziomu}`, text, pos: null, color: '#ffb35c' }, ...out.map((q) => ({ ...q, pos: null }))];
    }
    return out;
  }

  /** Quests counted for the limit (the traveller's map's guide is not one). */
  private questCount() {
    return this.activeQuests().filter((q) => q.id !== 'droga' && q.id !== 'samouczek' && q.id !== PROLOG_LEAD_ID).length;
  }

  /**
   * Has the hero copied this area's hubs onto his map? Each copy covers only the area around where it was done
   * (owner, 13 Oct 2026: copied in Lublin, it says nothing about the station in Lębork).
   */
  mamMapePodroznika() {
    const here = this.city.toLatLon(this.player.x, this.player.y);
    return this.mapyPodroznika().some((m) => odleglosc(m, here) < MAPA_PODROZNIKA.promienKm * MAPA_PODROZNIKA.nowaOd);
  }

  /** The copies made (where, and which hubs). */
  mapyPodroznika() {
    return session.mapyPodroznika;
  }

  /** The hub the traveller's map guides to (map screen). */
  drogaDo() {
    return droga;
  }

  /**
   * The guard chief offers a profession from PROFESJA.odPoziomu on (report #25); a later visit can change it for
   * diamonds. Returns false when there is nothing to offer (the police station opens as usual).
   */
  private wyborProfesji(dalej: () => void): boolean {
    if (demo.on || this.loch || poziomPostaci(session.exp) < PROFESJA.odPoziomu) return false;
    const ids = Object.keys(PROFESJE) as ProfesjaId[];
    const teraz = profesja.id;
    const sluzby = session.flagi.sluzby ?? 0;
    if (!teraz && sluzby < PROFESJA.sluzb) {
      // The second duty first: guard assignments from this post (they are the bounties offered here).
      if (this.time.now >= this.profesjaOdmowa) {
        this.profesjaOdmowa = this.time.now + 5 * 60_000;
        this.toast(tx(`🛡 Szef straży: „Zanim wybierzesz drogę, odsłuż jeszcze ${PROFESJA.sluzb - sluzby} ${PROFESJA.sluzb - sluzby === 1 ? 'zlecenie' : 'zlecenia'} straży – listy gończe są tutaj.”`, `🛡 Guard chief: “Before you choose your path, serve ${PROFESJA.sluzb - sluzby} more guard ${PROFESJA.sluzb - sluzby === 1 ? 'assignment' : 'assignments'} – the bounties are here.”`), 6000);
      }
      return false;
    }
    if (teraz && this.time.now < this.profesjaOdmowa) return false;
    const opis = ids.map((id) => `${PROFESJE[id].ikona} ${tr(PROFESJE[id].nazwa)}: ${tr(PROFESJE[id].opis)}`).join('\n\n');
    const tekst = teraz
      ? tx(`Służysz jako ${tr(PROFESJE[teraz].nazwa).toLowerCase()}. Zmiana profesji kosztuje ${PROFESJA.zmianaDiamenty} 💎 – umiejętności zostają, zmienia się tylko tempo nauki.\n\n${opis}`, `You serve as a ${tr(PROFESJE[teraz].nazwa).toLowerCase()}. Changing profession costs ${PROFESJA.zmianaDiamenty} 💎 – your skills stay, only the learning pace changes.\n\n${opis}`)
      : tx(`Masz już doświadczenie. Czas wybrać drogę – nie zamyka ci żadnej broni, ale w swojej uczysz się półtora raza szybciej, w innych wolniej.\n\n${opis}`, `You have some experience now. Time to choose a path – no weapon is closed to you, but you learn your own one and a half times faster, others slower.\n\n${opis}`);
    const wybory = ids.filter((id) => id !== teraz);
    this.dialog({
      title: tx('Szef straży – profesja', 'Guard chief – profession'), text: tekst, wazne: true,
      buttons: [...wybory.map((id) => `${PROFESJE[id].ikona} ${tr(PROFESJE[id].nazwa)}${teraz ? ` (${PROFESJA.zmianaDiamenty} 💎)` : ''}`), teraz ? tx('Zostaję przy swojej', 'I keep mine') : tx('Jeszcze nie teraz', 'Not yet')],
      zamknij: wybory.length,
      onChoose: (i) => {
        const id = wybory[i];
        if (!id) { this.profesjaOdmowa = this.time.now + 10 * 60_000; dalej(); return; }
        if (teraz) {
          if (session.diamenty < PROFESJA.zmianaDiamenty) { this.toast(tx('Za mało diamentów na zmianę profesji.', 'Not enough diamonds to change profession.'), 2500); dalej(); return; }
          session.diamenty -= PROFESJA.zmianaDiamenty;
        }
        profesja.id = id;
        this.save();
        this.emitHud();
        this.toast(tx(`${PROFESJE[id].ikona} Jesteś teraz: ${tr(PROFESJE[id].nazwa)}!`, `${PROFESJE[id].ikona} You are now a ${tr(PROFESJE[id].nazwa)}!`), 3500);
      },
    });
    return true;
  }
  private profesjaOdmowa = 0;

  private sprzedawca(p: CityPlace) {
    return p.kind === 'gear'
      ? tx('Szukasz sprzętu na wyprawę?', 'Looking for expedition gear?')
      : tx('Co ci podać?', 'What can I get you?');
  }

  /** After the first duty: the nearest newsboy, city board and hunting ground (report #7). */
  private krokiPoProlog(): { label: string; nazwa: string; x: number; y: number }[] {
    const hx = this.player.x, hy = this.player.y;
    const nearest = <T extends { x: number; y: number }>(l: T[]) => l.reduce<T | null>((b, q) => !b || Math.hypot(q.x - hx, q.y - hy) < Math.hypot(b.x - hx, b.y - hy) ? q : b, null);
    const out: { label: string; nazwa: string; x: number; y: number }[] = [];
    const g = nearest(this.folk?.newsboys() ?? []);
    if (g) out.push({ label: tx('🗞 Gazeciarz – zlecenia i wieści', '🗞 Newsboy – jobs and news'), nazwa: tx('Gazeciarz', 'Newsboy'), x: g.x, y: g.y });
    const t = nearest((this.city.tablice ?? []).map((q) => ({ x: q.x, y: q.y })));
    if (t) out.push({ label: tx('📋 Tablica miasta – kartka z zadaniem', '📋 City board – a job notice'), nazwa: tx('Tablica miasta', 'City board'), x: t.x, y: t.y });
    const l = nearest(this.lowiska?.lowiska ?? []);
    if (l) out.push({ label: tx('🐺 Łowisko – walka i łup', '🐺 Hunting ground – fights and loot'), nazwa: tx('Łowisko', 'Hunting ground'), x: l.x, y: l.y });
    return out;
  }

  /** A milestone: the towns either way along the road, with a „guide me” for each (src/kamienie). */
  private czytajKamien(k: KamienMilowy) {
    const ui = this.scene.get('ui') as import('./UIScene').UIScene;
    const kamienie = this.kamienie;
    if (!kamienie) return;
    ui.openKamien(q => kamienie.zblizenie(k, q), kamienie.wczytajCele(k), (i) => {
      const c = k.cele?.[i];
      if (c) this.prowadzDo({ nazwa: c.nazwa, lat: c.lat, lon: c.lon, rodzaj: 'cel', km: c.km });
    });
  }

  /** A danger signpost read with E/ACT/click: what lives where, and the arrow can lead there. */
  private czytajDrogowskaz(z: Drogowskaz) {
    const c = z.cel;
    if (!c || !this.drogowskazy) return;
    const opis = this.drogowskazy.opis(z);
    this.dialog({
      title: tx('🪧 Drogowskaz', '🪧 Signpost'),
      text: tx(`Ktoś niedbale namalował na desce stwora i strzałkę.\n\n${opis}`, `Someone has hastily painted a creature and an arrow on the plank.\n\n${opis}`),
      buttons: [tx('🧭 Prowadź', '🧭 Guide me'), tx('Odejdź', 'Leave')],
      onChoose: (i) => { if (i === 0) this.prowadzDo({ nazwa: opis.replace(/^⚠ /, '').split(' – ')[0], ...this.city.toLatLon(c.s.x, c.s.y), rodzaj: 'cel', km: 0 }); },
    });
  }

  /** Map screen „🧭 Prowadź”: the arrow points to this hub (null = stop guiding). */
  prowadzDo(h: Hub | null, cicho = false) {
    droga = h;
    if (h && !cicho) this.toast(tx(`🧭 Strzałka prowadzi do: ${h.nazwa}`, `🧭 Guiding you to ${h.nazwa}`), 2500);
    this.emitHud();
  }

  /** Arrived at the guided place: the guide ends and the place itself shows it, without a word (auraCelu.ts). */
  private checkDroga() {
    if (!droga) return;
    const pos = this.city.fromLatLon(droga.lat, droga.lon), M = MAPA_PODROZNIKA;
    const daleko = (q: { x: number; y: number }) => Phaser.Math.Distance.Between(q.x, q.y, this.player.x, this.player.y) / PX_PER_M;
    if (daleko(pos) > M.doszedlM) return;
    // The place meant by the arrow: its door may stand a little off the point on the map.
    const dworzec = droga.rodzaj === 'kolej' || droga.rodzaj === 'autobus' || droga.rodzaj === 'port';
    const zasieg = (dworzec ? 90 : 4) * PX_PER_M;
    let miejsce: CityPlace | null = null, naj = zasieg;
    for (const p of this.city.places) {
      if (dworzec && p.kind !== 'station' && p.kind !== 'port') continue;
      const d = Math.hypot(p.door.x - pos.x, p.door.y - pos.y);
      if (d < naj) { naj = d; miejsce = p; }
    }
    const drzwi = miejsce?.door ?? pos;
    const budynek = miejsce?.building ?? this.city.buildingAt(pos.x, pos.y);
    // Near enough to see the door (a station's point can lie across the tracks: then its own distance is enough).
    if (!dworzec && budynek && daleko(drzwi) > M.doDrzwiM) return;
    auraCelu(this, drzwi);
    droga = null;
    this.emitHud();
  }

  /**
   * Copying the hubs from a coachman's/captain's/librarian's map (owner, 13 Oct 2026: not an item – „No tak, nowe
   * miejsce. Przepisz sobie z mojej mapy, co gdzie jest”): pay once, and at most MAPA_PODROZNIKA.maksIkon hubs
   * around here (the nearest of each kind, the rest spread out) stay on the hero's map screen for good.
   */
  private buyTravellerMap(back: () => void, kto: string) {
    if (this.mamMapePodroznika()) return back();
    const cena = MAPA_PODROZNIKA.cena;
    this.dialog({
      title: `🗺 ${kto}`,
      text: `„No tak, nowe miejsce. Przepisz sobie z mojej mapy, co gdzie jest – dworce, przystanki dyliżansów i porty w okolicy, do ${formatCzasKm(MAPA_PODROZNIKA.promienKm)} drogi stąd.”\n\nZaznaczysz je na swojej mapie (🗺) na zawsze. Kosztuje ${cena} monet. Masz ${session.coins}.`,
      buttons: [`Przepisuję – ${cena} 💰`, 'Nie teraz'],
      onChoose: (i) => {
        if (i !== 0) return back();
        if (session.coins < cena) return this.toast(`Za mało monet: to kosztuje ${cena}.`);
        const here = this.city.toLatLon(this.player.x, this.player.y);
        this.toast('🗺 Przepisujesz…', 1500);
        void hubyBlisko(here, MAPA_PODROZNIKA.promienKm, MAPA_PODROZNIKA.maksIkon).catch(() => [] as Hub[]).then((h) => {
          if (!h.length) return this.toast('„Hm, w okolicy nie ma żadnego dworca ani portu.” Nic nie płacisz.', 3500);
          if (session.coins < cena || this.mamMapePodroznika()) return;
          spend(cena);
          session.mapyPodroznika.push({ ...here, h: doZapisu(h) });
          this.emitHud();
          this.save();
          this.toast(`🗺 Na twojej mapie: ${h.map((q) => `${IKONA_HUBA[q.rodzaj]} ${q.nazwa}`).join(', ')}. Otwórz mapę (🗺 albo M).`, 6000);
        });
      },
    });
  }

  /** The quest log for the character sheet: where each began, what now, how far (in words) and its arrow. */
  questLog(): QuestLine[] {
    // Story items (mission stages) show under the quests: „Masz: soczewka, korzeń dębu”.
    const items = session.fabula.length ? `\n📜 Masz: ${session.fabula.join(', ')}` : '';
    const wpis = this.sprawa?.dziennik();
    const extra: QuestLine[] = wpis?.osobno ? [{ id: SPRAWA, title: session.story.piec?.q14?.etap==='koniec'?tx('Nocna zmiana','Night shift'):tx('Dwa smoki i jeden piec','Two dragons and an oven'),
      text: wpis.tekst, akcje: wpis.akcje, color: '#ffd76a', main: false, far: null, arrow: false, bezStrzalki: true }] : [];
    const f07=this.port?.wpis();
    if(f07)extra.push({id:'f07-odpis',title:'Stroik · Druga strona planu',text:f07,color:'#ffd76a',main:false,far:null,arrow:false,bezStrzalki:true});
    return this.activeQuests().map((q, i): QuestLine => {
      const mission=session.gen[q.id] ?? this.missions.find(r=>r.m.id===q.id)?.m;
      const notes = q.id === SPRAWA ? wpis?.tekst : mission ? missionNotes(mission) : q.id === PROLOG_ID && this.prolog?.state?.rewardsClaimed.includes('letter_done')
        ? tx('✓ Dostarczono list i oddano potwierdzenie (+20 EXP).', '✓ Letter delivered and receipt returned (+20 EXP).') : '';
      return {
      id: q.id, akcje: q.id === SPRAWA ? wpis?.akcje :
        q.id === 'f07' && !session.story.f07 ? [{tekst:'Stroik · Przywołaj Eryka', wybierz:()=>{
          closeCharacter();
          this.time.delayedCall(100,()=>this.port?.eryk());
        }}] : undefined, title: q.title, text: `${q.text}${notes ? `\n${notes}` : ''}${i === 0 ? items : ''}`, color: q.color, main: q.main, start: q.start,
      far: q.pos ? `${this.whereIs(q.pos.x, q.pos.y)} (${jakDaleko(Phaser.Math.Distance.Between(q.pos.x, q.pos.y, this.player.x, this.player.y) / PX_PER_M)})` : null,
      arrow: !session.bezStrzalki.includes(q.id),
    };}).concat(this.odlamkiWDzienniku(), extra);
  }

  /**
   * Warm stones (Złoża Pierwotne, content/odlamki.ts) in the journal: only once the hero holds a sample, with no
   * count and no hint where the next one lies (bible: the player must not know too much).
   */
  private odlamkiWDzienniku(): QuestLine[] {
    if (!zlozaWlaczone() || !ODLAMKI.some((o) => session.flagi[ODLAMKI_SMOK.klucz(o.id)])) return [];
    return [{ id: 'odlamki', title: `${ODLAMKI_TEKSTY.ikona} ${tr(nazwaZloz(session.flagi))}`, text: tr(ODLAMKI_TEKSTY.wDzienniku), color: '#a9a49a', main: false, far: null, arrow: false, bezStrzalki: true }];
  }

  /**
   * Where an NPC last told the hero he is (HUD plaque, second line): set by any talk,
   * forgotten MIEJSCE_HUD.wiedzaM away from that spot (owner's HUD spec, 5 Oct 2026).
   */
  private toldPlace: { name: string; x: number; y: number; map: string } | null = null;

  private learnPlace() {
    const x = this.player.x;
    const y = this.player.y;
    const name = this.city.streetNear(x, y, 150) ?? this.city.nearestAddress(x, y, 600)?.replace(/\s+\d+[a-zA-Z]?(\/\d+[a-zA-Z]?)?(?=,|$)/, '').replace(/,.*$/, '') ?? null;
    if (name) this.toldPlace = { name, x, y, map: this.city.id };
  }

  /** The town the hero belongs to now: its name, centre and the radius counted as "in town". */
  private townAt(x: number, y: number): { name: string; x: number; y: number; r: number; wies?: boolean; nieznana?: boolean } {
    const R = MIEJSCE_HUD;
    if (this.city.id === 'lublin') {
      const towns = this.city.townList();
      const d = (t: { x: number; y: number }) => Math.hypot(t.x - x, t.y - y);
      const lub = towns.find((t) => t.name === 'Lublin');
      const near = towns.filter((t) => t.name !== 'Lublin').sort((a, b) => d(a) - d(b))[0];
      if (near && (!lub || d(near) < 1500 * PX_PER_M && d(near) < d(lub) || d(lub) > 12_000 * PX_PER_M)) return { ...near, r: R.wsM * PX_PER_M, wies: !R.miasta.includes(near.name) };
      if (lub) return { ...lub, r: R.lublinM * PX_PER_M };
    }
    const o = worldOrigin(this.city.id);
    if (o) {
      const lt = this.localNear(x, y);
      if (lt?.name) return { name: lt.name, x: lt.x, y: lt.y, r: lt.r, wies: lt.wies };
      if (!this.worldTown(x, y)) return { name: tx('Nieznana okolica', 'Unknown area'), x, y, r: 0, nieznana: true };
    }
    const c = o ? this.city.fromLatLon(o.lat, o.lon) : { x: (this.city.minX + this.city.width) / 2, y: (this.city.minY + this.city.height) / 2 };
    return { name: mapName(this.city.id), x: c.x, y: c.y, r: (o ? R.miastoM : R.miasteczkoM) * PX_PER_M };
  }

  /**
   * The plaque's two lines: the town, and where we are – the place an NPC named while
   * near it, else "w mieście / za miastem · gdzieś na północy" counted from the town's centre.
   */
  private placeInfo(): { town: string; detail: string } {
    if (this.loch) return { town: this.loch.nazwaPoziomu, detail: this.city.loch?.astral ? tx('świat astralny','astral realm') : lochSesja.powrot ? tx('pod ziemią', 'underground') : '' };
    const x = this.player.x;
    const y = this.player.y;
    const t = this.townAt(x, y);
    const told = this.toldPlace;
    if (told && told.map === this.city.id && Math.hypot(told.x - x, told.y - y) < MIEJSCE_HUD.wiedzaM * PX_PER_M) return { town: czytelnaNazwa(t.name), detail: czytelnaNazwa(told.name) };
    if (t.nieznana) return { town: t.name, detail: tx('zapytaj przechodnia', 'ask a passer-by') };
    const dx = x - t.x;
    const dy = y - t.y;
    const dist = Math.hypot(dx, dy);
    const inTown = dist < t.r;
    if (inTown && dist < t.r * MIEJSCE_HUD.centrum) return { town: t.name, detail: tx('w centrum', 'in the centre') };
    const strony = lang === 'en'
      ? ['to the east', 'to the south-east', 'to the south', 'to the south-west', 'to the west', 'to the north-west', 'to the north', 'to the north-east']
      : ['na wschodzie', 'na południowym wschodzie', 'na południu', 'na południowym zachodzie', 'na zachodzie', 'na północnym zachodzie', 'na północy', 'na północnym wschodzie'];
    const k = ((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) % 8) + 8) % 8;
    const where = t.wies ? (inTown ? tx('we wsi', 'in the village') : tx('za wsią', 'outside the village')) : inTown ? tx('w mieście', 'in town') : tx('za miastem', 'outside town');
    return { town: czytelnaNazwa(t.name), detail: lang === 'en' ? `${where} · somewhere ${strony[k]}` : `${where} · gdzieś ${strony[k]}` };
  }

  /** "Jana Pawła II, Lublin": the street nearest a spot and its town (quest log). */
  private whereIs(x: number, y: number) {
    // A street line if that part of the map is loaded, else the nearest known address without its number.
    const addr = this.city.streetNear(x, y, 150) ?? this.city.nearestAddress(x, y, 600)?.replace(/\s+\d+[a-zA-Z]?(\/\d+[a-zA-Z]?)?(?=,|$)/, '') ?? null;
    if (addr?.includes(',')) return czytelnaNazwa(addr); // already "Kościelna, Garbów"
    const street = addr;
    let town = mapName(this.city.id);
    if (worldOrigin(this.city.id)) town = this.worldTown(x, y) ?? 'Daleko';
    if (this.city.id === 'lublin') {
      // The Lublin map also holds Garbów, Jastków, Nałęczów and the villages around.
      const towns = this.city.townList();
      const d = (t: { x: number; y: number }) => Math.hypot(t.x - x, t.y - y);
      const lub = towns.find((t) => t.name === 'Lublin');
      const near = towns.filter((t) => t.name !== 'Lublin').sort((a, b) => d(a) - d(b))[0];
      if (near && d(near) < 1500 * PX_PER_M && (!lub || d(near) < d(lub))) town = near.name;
      else if (!lub || d(lub) > 12_000 * PX_PER_M) town = near?.name ?? town;
    }
    return street ? `${czytelnaNazwa(street)}, ${czytelnaNazwa(town)}` : czytelnaNazwa(town);
  }

  /** Switches a quest's guiding arrow on or off (character sheet). */
  toggleArrow(id: string) {
    const off = session.bezStrzalki;
    session.bezStrzalki = off.includes(id) ? off.filter((x) => x !== id) : [...off, id];
    this.emitHud();
  }

  /** No room for another quest? Then says so. */
  private questsFull() {
    if (this.questCount() < ZADAN_NARAZ) return false;
    this.toast(`Masz już ${ZADAN_NARAZ} zadania naraz. Skończ któreś, zanim weźmiesz kolejne.`, 3000);
    return true;
  }

  /** Side quests: a sports challenge and missions in progress. */
  private sideQuests(): { id: string; title: string; text: string; pos: { x: number; y: number } | null; start?: string }[] {
    const out: { id: string; title: string; text: string; pos: { x: number; y: number } | null; start?: string }[] = [];
    const px = this.player.x;
    const py = this.player.y;
    const dist = (p: { x: number; y: number }) => Phaser.Math.Distance.Between(p.x, p.y, px, py);
    const c = this.challenge;
    if (c?.kind === 'kukly') {
      const left = Math.max(0, (c.until - this.time.now) / 1000).toFixed(1).replace('.', ',');
      const title = 'Trening u trenera';
      if (c.step === 'a') out.push({ id: 'sport', title, text: `⏱ ${left} s · Uderz kukłę ${c.hits}/${SPORT.uderzen}`, pos: c.a });
      else if (c.step === 'b') out.push({ id: 'sport', title, text: `⏱ ${left} s · Biegnij do drugiej kukły i uderz ją`, pos: c.b });
      else out.push({ id: 'sport', title, text: `⏱ ${left} s · Wracaj do trenera!`, pos: c.npc });
    }
    if (c?.kind === 'wyscig') {
      const t = ((this.time.now - c.start) / 1000).toFixed(1).replace('.', ',');
      out.push({ id: 'sport', title: 'Wyścig', text: `⏱ ${t} s · Biegnij do boiska ${c.name}!`, pos: c.to });
    }
    const fq = this.folkQuest;
    const n0 = out.length;
    if (fq) {
      const title = `${fq.zguba.ikona} ${fq.zguba.nazwa}`;
      if (fq.got) out.push({ id: 'folk-quest', title, text: `Oddaj: ${fq.zguba.nazwa} – ${fq.folk.name}`, pos: { x: fq.folk.x, y: fq.folk.y } });
      else if (fq.item) out.push({ id: 'folk-quest', title, text: `Podnieś: ${fq.zguba.nazwa}`, pos: { x: fq.item.x, y: fq.item.y } });
      else {
        const foes = fq.enemies.filter((e) => e.active && !e.isDead);
        const near = foes.length ? foes.reduce((a, b) => (dist(a) < dist(b) ? a : b)) : null;
        out.push({ id: 'folk-quest', title, text: `Odbij: ${fq.zguba.nazwa} (chochliki ${PROSBY.ile - foes.length}/${PROSBY.ile})`, pos: near ? { x: near.x, y: near.y } : fq.target });
      }
    }
    if (fq && out.length > n0) {
      const st = this.city.streetNear(fq.folk.x, fq.folk.y);
      out[out.length - 1].start = `${fq.folk.name}${st ? `, ${st}` : ''}`;
    }
    const gq = this.fixed.grazynkaQuest();
    if (gq) out.push({ id: 'npc-grazynka', title: 'Babcia Grażynka', start: 'Kościelna, Garbów', ...gq });
    const eq = this.elzet?.quest();
    if (eq) out.push(eq);
    const mq = this.fixed.martinQuest();
    if (mq) out.push({ id: 'zmarzniety_smok', title: 'Zmarznięty smok', start: 'Martin, Irysowa', ...mq });
    for (const rm of this.missions) {
      const st = missionState(rm.m);
      const q = { id: rm.m.id, title: missionTitle(rm.m, this.missions.map((r) => r.m)), start: rm.m.adres };
      const z = zadanieOf(rm.m);
      // Multi-stage: which stage, and a timed walk's countdown.
      const part = stageCount(rm.m) > 1 ? `[${stageIndex(rm.m) + 1}/${stageCount(rm.m)}] ` : '';
      const left = this.etapy.secondsLeft(rm.m.id, this.time.now);
      const clock = left !== null ? ` ⏱ ${left} s` : '';
      if (st === 'active' && rm.target && z.typ === 'zbierz') {
        out.push({ ...q, text: `${part}${z.cel} (${fruitCount(z.towar!)}/${z.ile})`, pos: rm.target });
      } else if (st === 'active' && rm.target) {
        // For fights, point at the nearest remaining enemy of that mission; things to pick up / fix: the nearest one.
        const foes = z.szukaj ? [] : this.enemies.filter((e) => e.missionId === rm.m.id);
        const thing = z.szukaj ? null : this.etapy.arrowFor(rm.m.id);
        const pos = foes.length ? foes.reduce((a, b) => (dist(a) < dist(b) ? a : b)) : thing ?? rm.target;
        out.push({ ...q, text: `${part}${z.cel}${this.etapy.progress(rm.m.id)}${clock}`, pos: { x: pos.x, y: pos.y } });
      } else if (st === 'goal' && rm.m.dowolnaBiblioteka) {
        const lib = rm.m.wskazanaBiblioteka;
        const pos = lib ? resolvePlace(this.city, lib) : rm.door;
        out.push({ ...q, text: `${tx('Oddaj szkic', 'Hand in sketch')}: ${lib?.nazwa ?? rm.m.adres}`, pos });
      } else if (st === 'goal') out.push({ ...q, text: tx(`Wróć do: ${rm.m.adres}`, `Return to: ${rm.m.adres}`), pos: rm.door });
    }
    // Accepted elsewhere stays in the journal, with no arrow on this map.
    for (const m of Object.values(session.gen)) {
      if (isWithdrawnCityQuest(m.id)) continue;
      if (!m.scenariusz || surfaceBindingMatches(m.scenariusz.mapId, this.city.id, m.scenariusz.anchors) || !['active', 'goal'].includes(missionState(m))) continue;
      out.push({ id:m.id, title:m.tytul, start:m.adres,
        text:`${tx('Kontynuuj w', 'Continue in')} ${m.scenariusz.mapName}: ${zadanieOf(m).cel}`, pos:null });
    }
    return out;
  }

  /** A place sharing a mission's door: the mission dialog gets a button to go in there. */
  private doorPlace: CityPlace | null = null;

  /** Who the hero talks to and where (for the dialog's portrait); cleared when he walks away. */
  private rozmowca: { kto: Rozmowca; x: number; y: number } | null = null;

  /** The person at a talk spot: the nearest character sprite (an artist sheet with a front frame) by it. */
  private zapamietajRozmowce(x: number, y: number, exact = false) {
    let best: Phaser.GameObjects.Sprite | null = null, bd = 30;
    for (const o of this.children.list) {
      if (!(o instanceof Phaser.GameObjects.Sprite) || o === this.player || !o.visible) continue;
      const key = o.texture.key;
      if (!key.startsWith('hd-') || !o.texture.has('down-1')) continue;
      const at = Math.hypot(o.x - x, o.y - y);
      const d = exact ? at : Math.min(at, Math.hypot(o.x - this.player.x, o.y - this.player.y) - 8);
      if (d < bd) [best, bd] = [o, d];
    }
    this.rozmowca = best ? { kto: { tex: best.texture.key.replace(/-red$/, '') }, x: this.player.x, y: this.player.y } : null;
  }

  /** A place's door: its sign as the speaker's picture. */
  private rozmowcaMiejsca(p: CityPlace | null | undefined) {
    const sign = p ? PLACE_LOOK[p.kind as keyof typeof PLACE_LOOK]?.sign : undefined;
    this.rozmowca = sign ? { kto: { obraz: sign }, x: this.player.x, y: this.player.y } : null;
  }

  private dialog(req: DialogRequest) {
    // The speaker's portrait (owner, 12 Oct 2026): the one talked to a moment ago, while the hero stays by them.
    const r = this.rozmowca;
    if (req.kto === undefined && r && Math.hypot(r.x - this.player.x, r.y - this.player.y) < 64) req = { ...req, kto: r.kto };
    // At a school or church: "ask about the shadows" as one more option, before the last button.
    const place = this.storyPlace;
    const door = this.doorPlace;
    const extras: [string, () => void][] = [];
    const ask = place && !this.sprawa?.blokujeCien && this.story.askLabel();
    if (place && ask) extras.push([ask, () => this.story.ask(place)]);
    if (door) extras.push([`🚪 ${door.name || 'Wejdź do środka'}`, () => this.openPlace(door)]);
    if (extras.length) {
      this.storyPlace = null;
      this.doorPlace = null;
      const at = req.buttons.length - 1;
      const orig = req;
      req = {
        ...req,
        buttons: [...req.buttons.slice(0, at), ...extras.map(([l]) => l), ...req.buttons.slice(at)],
        shop: req.shop ? { ...req.shop, entries: [...req.shop.entries,
          ...extras.map(([name], i): ShopEntry => ({ id: `place:extra:${i}`, index: at + i, name,
            category: 'services', description: 'Porozmawiaj o tym miejscu.', action: 'ROZMAWIAJ' }))] } : undefined,
        onChoose: (i, quantity) => (i >= at && i < at + extras.length ? extras[i - at][1]() : orig.onChoose(i >= at + extras.length ? i - extras.length : i, quantity)),
      };
    }
    req = { ...req, title: legacyText(req.title), text: legacyText(req.text), buttons:req.buttons.map(legacyText) };
    const metadata = dialogueMetadata(req.text);
    req = { ...req, language:metadata.textId ? lang : req.language ?? lang, localHumor:req.localHumor ?? metadata.localHumor, textId:req.textId ?? metadata.textId,
      buttonMetadata:req.buttons.map(label => ({ language:lang, ...dialogueMetadata(label) })) };
    this.player.vel.set(0, 0);
    this.player.anims.stop();
    this.scene.pause();
    note(`okno: ${req.title} | ${req.text.slice(0, 70)}`);
    this.game.events.emit('dialog', {
      ...req,
      onChoose: (i: number, quantity?: number) => {
        note(`→ ${req.buttons[i] ?? i}`);
        consumeAttack(); // the tap/key that closed the dialog shouldn't swing the sword
        // …nor, a moment later, start the same talk again.
        this.talkReadyAt = performance.now() + TALK_PAUSE_MS;
        // Nobody attacks during a talk (the scene is paused), nor right after it.
        this.noHurtUntil = this.game.loop.time + 1500;
        this.scene.resume();
        req.onChoose(i, quantity);
      },
    } satisfies DialogRequest);
  }

  /** Where the hero is, in words and numbers (bug reports). */
  whereText() {
    const p = this.player;
    const ll = this.city.toLatLon(p.x, p.y);
    return `${this.city.id} ${Math.round(p.x)},${Math.round(p.y)}${ll ? ` (${ll.lat.toFixed(5)}, ${ll.lon.toFixed(5)})` : ''} ${this.city.streetNear(p.x, p.y) ?? ''}`.trim();
  }

  /** What a bug report carries besides the player's words. */
  bugContext() {
    const p = this.player;
    const ll = this.city.toLatLon(p.x, p.y);
    return {
      map: this.city.id, x: Math.round(p.x), y: Math.round(p.y), lat: ll?.lat, lon: ll?.lon,
      street: this.city.streetNear(p.x, p.y), hp: p.hp, maxHp: PLAYER.maxHp, coins: session.coins, exp: session.exp,
      level: session.level.nazwa, story: session.story.st, quests: this.activeQuests().map((q) => q.title),
      tex: p.texture.key, visible: p.visible, alpha: p.alpha, depth: Math.round(p.depth),
      fps: Math.round(this.game.loop.actualFps), zoom: this.cameras.main.zoom,
    };
  }

  private toast(text: string, ms?: number) {
    note(`napis: ${text}`);
    this.game.events.emit('toast', text, ms);
  }

  /** The next threshold exists also beyond level 20. */
  private expShare() {
    return postepPostaci(session.exp).udzial;
  }

  private emitHud() {
    this.applyLevel();
    const quests = this.activeQuests();
    const preparedFood = nextFood();
    const state: HudState = {
      hp: this.player.hp,
      maxHp: PLAYER.maxHp,
      extra: this.player.extra,
      zatruty: !!this.stany.zatrucie,
      heal: this.player.hp >= PLAYER.maxHp || this.player.isDead
        ? null
        : this.potions() > 0
          ? { icon: '🧪', n: this.potions() }
          : totalFruit() >= this.fruitPerHeart()
            ? { icon: '🍎', n: Math.floor(totalFruit() / this.fruitPerHeart()) }
            : preparedFood ? { icon: foodIcon(preparedFood.id) ?? '🥣', n: foodCount(preparedFood.id) } : null,
      coins: session.coins,
      exp: session.exp,
      level: poziomPostaci(session.exp),
      duel: this.duelHp,
      duelMax: MIESZKANCY.serduszka * 2,
      title: session.story.title ? `${session.name}, ${session.story.title}` : null,
      sword: `${item(gear.equip.bron)?.nazwa ?? 'Kijek'} · poz. ${skillLevel(this.handSkill())}` + this.wearLabel() + (item(gear.equip.dystans) ? `  ✋ ${item(gear.equip.dystans)!.nazwa}` : ''),
      swordWarn: isBroken(gear.equip.bron) || (!!ammoOf(rangedWeapon() ?? undefined) && gear.ammo[ammoOf(rangedWeapon() ?? undefined)!] < STRZALY.malo),
      fruits: `🍎${fruitCount('jablko')} 🟣${fruitCount('sliwka')} 🍇${fruitCount('winogrono')}`,
      fruitN: [groupCount('owoce'), groupCount('warzywa'), groupCount('grzyby')],
      // Not while the diamonds may still save the hero (the question waits on top).
      dead: this.player.isDead && !session.immortal && !!this.demoRun,
      ochronaM: this.player.ochronaM,
      street: this.city.streetNear(this.player.x, this.player.y),
      pogoda: weatherLabel(this.folk.noc),
      quests: quests.map(({ id, text, pos, arrowLift, color, main }) => ({ text, pos: session.bezStrzalki.includes(id) ? null : pos, arrowLift, color, main })),
      potions: this.potions(),
      fruit: totalFruit(),
      fruitPerHeal: this.fruitPerHeart(),
      expShare: this.expShare(),
      ...this.placeInfo(),
      goods: goodsByKind(),
    };
    this.registry.set('hud', state);
    this.game.events.emit('hud', state);
  }
}

/** A fixed mine's own name (Bogdanka, Stary Gaj…) for its dungeon map id, any level. */
function kopalniaStalaMapy(id: string): string | undefined {
  const l = czytajIdLochu(id);
  const k = l && !l.misja && !l.tutorial ? kopalniaStala(l.seed) : null;
  return k ? tr(k.nazwa) : undefined;
}
