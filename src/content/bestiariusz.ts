// ============================================================================
//  BESTIARIUSZ — atlas łowisk i bestiariusza, etap 2a (właściciel 13.12.2026; docs/atlas/ETAP0_opinia_i_plan.md).
//
//  1. Profile walki nowych stworów (role SZ/WY/ZA/RO + sztuczki), czytane przez content/lowiska.ts profilStwora
//     i objects/StworAI.ts. Jednostki: m, m/s, ms; obrażenia w połówkach serca. WARTOŚCI DO TESTU.
//  2. Księga stworów (Kufer): karta każdej rodziny – przed spotkaniem tylko cień i „Spotykany: …”, po spotkaniu
//     rysunek, rola, sztuczka, trop, łup, licznik pokonanych i odznaka za elitę.
//
//  Przydział z zadania właściciela: Pająk/tkaczka/Przędziuch ZA+Sieć · Kopacz WY+Kałuża(ziemia) · Szczur SZ+Kradzież ·
//  Szczurzy Król SZ+Podział. Szczur w gromadzie gra jako rój (RO, atlas s. 5: „szczur kanałowy SZ/RO”), a szarżuje
//  największy – Król. Mimikrę (kopiec ziemi) dostał stary kopacz, Szał – duża tkaczka (elita: sztuczka więcej).
//  Bez Phasera.
// ============================================================================

import type { ProfilStwora } from './lowiska';
import { tx } from '../i18n';
import { bezPajakow } from '../ustawieniaGracza';

const SIEC = { odM: 5, zasiegM: 14, zapowiedzMs: 1000, predkosc: 20, promienM: 6, trzymaMs: 1500, trzymaLagodnieMs: 800, ciosow: 3, trwaMs: 5000, spowolnienie: 0.5, coMs: 7000 };

export const PROFILE_BESTII: Record<string, ProfilStwora> = {
  // RO – rój: słaby, szybki, krąży nerwowo; Kradzież łupu z ziemi.
  szczur: {
    rodzaj: 'doskok', roj: true, wzrokM: 40, gubiM: 70, predkosc: 12, odpoczynekMs: 900,
    doskok: { zasiegM: 4, trafienieM: 0.8, predkosc: 30, zapowiedzMs: 550, ms: 220, obrazenie: 1 },
    sztuczki: { kradziez: { zasiegM: 18, predkosc: 15, noraM: [25, 40], premiaZlota: 3 } },
  },
  // SZ – szarża liniowa; Podział: przy 66 % i 33 % życia odrywa się szczur.
  szczurzy_krol: {
    rodzaj: 'szarza', wzrokM: 50, gubiM: 90, predkosc: 8, odpoczynekMs: 1200,
    szarza: { odM: 5, zasiegM: 18, dlugoscM: 20, szerM: 1.6, predkosc: 32, zapowiedzMs: 1100, obrazenie: 4, coMs: 4500 },
    ugryz: { zasiegM: 3.5, polKata: 0.6, zapowiedzMs: 800, obrazenie: 3 },
    odslonietyMs: 1600,
    sztuczki: { podzial: { progi: [0.66, 0.33], rodzaj: 'szczur' } },
  },
  // WY – wynurzenie; Kałuża błota w miejscu wyjścia.
  kopacz: {
    rodzaj: 'wynurzenie', wzrokM: 45, gubiM: 80, predkosc: 7, odpoczynekMs: 1200,
    // Zwykły kopacz sunie pod ziemią prosto (bez naprowadzania) – właściciel, 15 XII 2026.
    kopanie: { odM: 5, predkoscPod: 11, maksPodMs: 2600, zakopMs: 450, grudkiMs: 950, promienM: 2.4, obrazenie: 3, coMs: 4000 },
    klin: { zasiegM: 3.5, polKata: 0.7, zapowiedzMs: 750, obrazenie: 2 },
    slabszyNaPoziomie1: 0.5, zyciePoSkalowaniu: 2,
    sztuczki: { kaluza: { promienM: 6, trwaMs: 7000, spowolnienie: 0.6 } },
  },
  stary_kopacz: {
    rodzaj: 'wynurzenie', wzrokM: 50, gubiM: 90, predkosc: 6.5, odpoczynekMs: 1300,
    // Przywódca: pod ziemią skręca za bohaterem.
    kopanie: { odM: 5, predkoscPod: 10, maksPodMs: 2800, zakopMs: 500, grudkiMs: 1050, promienM: 3.2, obrazenie: 5, coMs: 4200, naprowadzany: true },
    klin: { zasiegM: 4.2, polKata: 0.75, zapowiedzMs: 800, obrazenie: 4 },
    slabszyNaPoziomie1: 0.5, zyciePoSkalowaniu: 2,
    sztuczki: { kaluza: { promienM: 7.5, trwaMs: 8000, spowolnienie: 0.55 }, mimikra: { budziM: 3, zapowiedzMs: 400, obrazenie: 6 } },
  },
  // ZA – zasadzka z flanki; Sieć.
  pajak: {
    rodzaj: 'zasadzka', wzrokM: 40, gubiM: 75, predkosc: 11, odpoczynekMs: 1100, flankaM: 7, ukrycieAlfa: 0.45,
    doskok: { zasiegM: 8, trafienieM: 0.9, predkosc: 34, zapowiedzMs: 700, ms: 300, obrazenie: 2 },
    sztuczki: { siec: SIEC },
  },
  tkaczka: {
    rodzaj: 'zasadzka', wzrokM: 50, gubiM: 90, predkosc: 10, odpoczynekMs: 1200, flankaM: 8, ukrycieAlfa: 0.5,
    doskok: { zasiegM: 9, trafienieM: 1.1, predkosc: 32, zapowiedzMs: 800, ms: 340, obrazenie: 4 },
    sztuczki: { siec: { ...SIEC, promienM: 8, zasiegM: 16, coMs: 5500 }, szal: { progHp: 0.3, predkosc: 1.3, odpoczynek: 0.7 } },
  },

  // ---- Fala A (etap 2b, miasto i wnętrza) ----
  // DY + Zasłona(sadza): trzyma dystans, rzuca grudą sadzy, co jakiś czas chmurą sadzy w twoje miejsce.
  kominiarz: {
    rodzaj: 'dystans', wzrokM: 42, gubiM: 75, predkosc: 9, odpoczynekMs: 1200,
    trzymaM: [11, 16], uciekaOdM: 7,
    rzut: { zasiegM: 22, predkosc: 22, promienM: 0.6, zapowiedzMs: 900, obrazenie: 1 },
    sztuczki: { zaslona: { odM: 4, zasiegM: 18, zapowiedzMs: 1100, promienM: 11, trwaMs: 3000, coMs: 8000, kolor: 'sadza' } },
  },
  // RO + Kałuża(rdza): rój żuczków; gdzie gryzą, zostaje rdza – w niej broń tępi się szybciej.
  rdzawiec: {
    rodzaj: 'doskok', roj: true, wzrokM: 36, gubiM: 65, predkosc: 11, odpoczynekMs: 950,
    doskok: { zasiegM: 4, trafienieM: 0.8, predkosc: 28, zapowiedzMs: 600, ms: 230, obrazenie: 1 },
    sztuczki: { kaluza: { promienM: 5, trwaMs: 6500, spowolnienie: 0.85, typ: 'rdza', coMs: 5000 } },
  },
  // TA + Pancerz: mechaniczny chrząszcz, nakręca sprężynę przed zamachem, zwija się w kulę z zębatek.
  zebatkowy_zuk: {
    rodzaj: 'taran', wzrokM: 40, gubiM: 70, predkosc: 6, odpoczynekMs: 1700,
    zamach: { zasiegM: 4.5, polKata: 1.0, zapowiedzMs: 1150, obrazenie: 3 },
    odslonietyMs: 1500,
    sztuczki: { pancerz: { odM: 7, zapowiedzMs: 500, trwaMs: 2500, coMs: 7000, kolce: 1 } },
  },
  // Elita żuka: większy, mocniej, a ranny wpada w szał.
  nakrecany_taran: {
    rodzaj: 'taran', wzrokM: 48, gubiM: 85, predkosc: 6.5, odpoczynekMs: 1800,
    zamach: { zasiegM: 6, polKata: 1.15, zapowiedzMs: 1250, obrazenie: 5 },
    odslonietyMs: 1700,
    sztuczki: { pancerz: { odM: 8, zapowiedzMs: 550, trwaMs: 2800, coMs: 6500, kolce: 2 }, szal: { progHp: 0.3, predkosc: 1.3, odpoczynek: 0.7 } },
  },
  // RO (z powietrza) + Zasłona(kurz): stado nietoperzy, trzepot skrzydeł podnosi kurz wokół ciebie.
  gacek: {
    rodzaj: 'doskok', roj: true, lata: true, wzrokM: 40, gubiM: 70, predkosc: 13, odpoczynekMs: 900,
    doskok: { zasiegM: 5, trafienieM: 0.8, predkosc: 30, zapowiedzMs: 550, ms: 240, obrazenie: 1 },
    sztuczki: { zaslona: { odM: 0, zasiegM: 6, zapowiedzMs: 900, promienM: 9, trwaMs: 2500, coMs: 9000, kolor: 'kurz' } },
  },
  // ZA + Kradzież: nocne koty skaczą z murków i porywają łup; w Rodzinnym tylko syczą i uciekają.
  dachowiec: {
    rodzaj: 'zasadzka', rodzinnyUcieka: true, wzrokM: 38, gubiM: 70, predkosc: 13, odpoczynekMs: 1000, flankaM: 6, ukrycieAlfa: 0.5,
    doskok: { zasiegM: 7, trafienieM: 0.9, predkosc: 36, zapowiedzMs: 600, ms: 260, obrazenie: 1 },
    sztuczki: { kradziez: { zasiegM: 20, predkosc: 16, noraM: [20, 35], premiaZlota: 3 } },
  },
  // TA + Zasłona(para): golem z rur kotłowni; para z zaworów zapowiada wybuch pary wokół niego. Rzadka elita.
  rurowy_golem: {
    rodzaj: 'taran', wzrokM: 44, gubiM: 80, predkosc: 5, odpoczynekMs: 2000,
    zamach: { zasiegM: 6.5, polKata: 1.2, zapowiedzMs: 1350, obrazenie: 6 },
    odslonietyMs: 1800,
    sztuczki: { zaslona: { odM: 0, zasiegM: 9, zapowiedzMs: 1300, promienM: 12, trwaMs: 3000, coMs: 7500, kolor: 'para', naSobie: true } },
  },
  // ZA + Mimikra: skrzynia, która gryzie – zdradza ją jeden ząb w szparze wieka.
  skrzyniak: {
    rodzaj: 'zasadzka', wzrokM: 30, gubiM: 60, predkosc: 8, odpoczynekMs: 1100, flankaM: 5, ukrycieAlfa: 1,
    doskok: { zasiegM: 5, trafienieM: 1, predkosc: 30, zapowiedzMs: 650, ms: 260, obrazenie: 3 },
    sztuczki: { mimikra: { budziM: 3, zapowiedzMs: 400, obrazenie: 5 } },
  },

  // ---- Dzicz i woda (etap 3a) ----
  // DY + Sieć(korzenie) + Wezwanie: starsza driada pilnuje matecznika – rzuca ciernie, zakorzenia twoje miejsce, woła siostry.
  starsza_driada: {
    rodzaj: 'dystans', wzrokM: 46, gubiM: 80, predkosc: 8, odpoczynekMs: 1300,
    trzymaM: [9, 14], uciekaOdM: 6,
    rzut: { zasiegM: 20, predkosc: 22, promienM: 0.6, zapowiedzMs: 900, obrazenie: 2 },
    sztuczki: {
      siec: { ...SIEC, wyglad: 'korzenie', zapowiedzMs: 1100, promienM: 5, trzymaMs: 1300, trwaMs: 4000, coMs: 8000 },
      wezwanie: { odM: 30, zapowiedzMs: 1300, ile: 2, rodzaj: 'driada', coMs: 12000, maks: 2 },
    },
  },
  // TA + Odrzut: dębowiec unosi gałąź wysoko, a jej zamach odrzuca bohatera.
  debowiec: {
    rodzaj: 'taran', wzrokM: 42, gubiM: 75, predkosc: 5.5, odpoczynekMs: 1800,
    zamach: { zasiegM: 5.5, polKata: 1.1, zapowiedzMs: 1300, obrazenie: 4 },
    odslonietyMs: 1700,
    sztuczki: { odrzut: { mocM: 6, ms: 350 } },
  },
  stary_debowiec: {
    rodzaj: 'taran', wzrokM: 50, gubiM: 90, predkosc: 5, odpoczynekMs: 1900,
    zamach: { zasiegM: 7, polKata: 1.2, zapowiedzMs: 1400, obrazenie: 6 },
    odslonietyMs: 1800,
    sztuczki: { odrzut: { mocM: 8, ms: 400 }, szal: { progHp: 0.3, predkosc: 1.3, odpoczynek: 0.7 } },
  },
  // TA + Odrzut: niedźwiedź staje na tylnych łapach, potem szeroki cios łapą. Samotny; po ataku okno na kontrę.
  niedzwiedz: {
    rodzaj: 'taran', wzrokM: 44, gubiM: 70, predkosc: 9, odpoczynekMs: 1500,
    zamach: { zasiegM: 5, polKata: 1.2, zapowiedzMs: 1100, obrazenie: 5 },
    odslonietyMs: 1600,
    sztuczki: { odrzut: { mocM: 7, ms: 350 } },
  },
  stary_niedzwiedz: {
    rodzaj: 'taran', wzrokM: 50, gubiM: 80, predkosc: 9, odpoczynekMs: 1600,
    zamach: { zasiegM: 6, polKata: 1.25, zapowiedzMs: 1200, obrazenie: 7 },
    odslonietyMs: 1700,
    sztuczki: { odrzut: { mocM: 9, ms: 400 }, szal: { progHp: 0.3, predkosc: 1.3, odpoczynek: 0.7 } },
  },
  // WY(woda): bąble na płyciźnie pokazują, gdzie wyskoczy; krótki skok, potem odpoczynek na brzegu.
  bagniak: {
    rodzaj: 'wynurzenie', teren: 'woda', wzrokM: 42, gubiM: 75, predkosc: 7, odpoczynekMs: 1400,
    kopanie: { odM: 5, predkoscPod: 11, maksPodMs: 2400, zakopMs: 400, grudkiMs: 1000, promienM: 2.6, obrazenie: 3, coMs: 4200 },
    klin: { zasiegM: 3.5, polKata: 0.7, zapowiedzMs: 750, obrazenie: 2 },
  },
  // Elita bagna: szerszy wyskok, błoto, woła bagniaki.
  szeroki_bagniak: {
    rodzaj: 'wynurzenie', teren: 'woda', wzrokM: 50, gubiM: 85, predkosc: 6.5, odpoczynekMs: 1500,
    kopanie: { odM: 5, predkoscPod: 10, maksPodMs: 2600, zakopMs: 450, grudkiMs: 1100, promienM: 3.6, obrazenie: 5, coMs: 4500 },
    klin: { zasiegM: 4.2, polKata: 0.8, zapowiedzMs: 800, obrazenie: 4 },
    sztuczki: { kaluza: { promienM: 7, trwaMs: 7000, spowolnienie: 0.6 }, wezwanie: { odM: 30, zapowiedzMs: 1200, ile: 2, rodzaj: 'bagniak', coMs: 11000, maks: 2 } },
  },
  // DO: pniak – ścięte drzewo tupta na korzeniach, krótki wkurzony doskok; zwykle kilka naraz.
  pniak: {
    rodzaj: 'doskok', wzrokM: 36, gubiM: 65, predkosc: 9, odpoczynekMs: 1000,
    doskok: { zasiegM: 4, trafienieM: 0.8, predkosc: 26, zapowiedzMs: 600, ms: 240, obrazenie: 1 },
  },
  // SZ: dzik odwraca się, kopie w ziemi i rusza po linii.
  dzik: {
    rodzaj: 'szarza', wzrokM: 44, gubiM: 75, predkosc: 8, odpoczynekMs: 1200,
    szarza: { odM: 5, zasiegM: 18, dlugoscM: 18, szerM: 1.5, predkosc: 30, zapowiedzMs: 1000, obrazenie: 3, coMs: 4000 },
    ugryz: { zasiegM: 3, polKata: 0.6, zapowiedzMs: 750, obrazenie: 2 },
    odslonietyMs: 1500,
  },
  // WY(piasek): szczypce wystają z piasku, linia pod powierzchnią prowadzi do ciebie.
  piaskowy_szczypiec: {
    rodzaj: 'wynurzenie', teren: 'piasek', wzrokM: 42, gubiM: 75, predkosc: 7, odpoczynekMs: 1300,
    kopanie: { odM: 5, predkoscPod: 12, maksPodMs: 2400, zakopMs: 400, grudkiMs: 950, promienM: 2.4, obrazenie: 3, coMs: 4000 },
    klin: { zasiegM: 3.5, polKata: 0.75, zapowiedzMs: 700, obrazenie: 2 },
  },
  duzy_szczypiec: {
    rodzaj: 'wynurzenie', teren: 'piasek', wzrokM: 50, gubiM: 85, predkosc: 6.5, odpoczynekMs: 1400,
    kopanie: { odM: 5, predkoscPod: 11, maksPodMs: 2600, zakopMs: 450, grudkiMs: 1050, promienM: 3.4, obrazenie: 5, coMs: 4400 },
    klin: { zasiegM: 4.5, polKata: 0.8, zapowiedzMs: 800, obrazenie: 4 },
    sztuczki: { pancerz: { odM: 7, zapowiedzMs: 500, trwaMs: 2500, coMs: 7500, kolce: 1 } },
  },

  // ---- Fala B (etap 3b): suche skały, step i góry ----
  // ZA: gekon cierniowy – krótkie wyskoki zza kamienia z boku; przed skokiem jeży kolce (aura na nim).
  gekon_cierniowy: {
    rodzaj: 'zasadzka', wzrokM: 38, gubiM: 70, predkosc: 12, odpoczynekMs: 1000, flankaM: 5, ukrycieAlfa: 0.6,
    doskok: { zasiegM: 8, trafienieM: 0.85, predkosc: 34, zapowiedzMs: 600, ms: 260, obrazenie: 2 },
  },
  // SZ: jeżozwierz jeży kolce przed szarżą; po niej odsłania bok (odpoczynek = okno na kontrę).
  jezozwierz: {
    rodzaj: 'szarza', wzrokM: 42, gubiM: 75, predkosc: 7, odpoczynekMs: 1500,
    szarza: { odM: 5, zasiegM: 16, dlugoscM: 16, szerM: 1.6, predkosc: 28, zapowiedzMs: 1150, obrazenie: 3, coMs: 4500 },
    ugryz: { zasiegM: 3, polKata: 0.7, zapowiedzMs: 800, obrazenie: 2 },
    odslonietyMs: 1900,
    sztuczki: { pancerz: { odM: 6, zapowiedzMs: 500, trwaMs: 2000, coMs: 8000, kolce: 1 } },
  },
  // TA + Mimikra(głaz): kamiennik stoi jak głaz; budzi się, sypią się kamyki, potężny cios o krótkim zasięgu.
  kamiennik: {
    rodzaj: 'taran', wzrokM: 36, gubiM: 65, predkosc: 4.5, odpoczynekMs: 2000,
    zamach: { zasiegM: 4, polKata: 1.1, zapowiedzMs: 1300, obrazenie: 6 },
    odslonietyMs: 1900,
    sztuczki: { mimikra: { budziM: 3.5, zapowiedzMs: 500, obrazenie: 5 } },
  },
  // SZ: kozica tupie (zapowiedź), potem krótka szarża między skałami.
  kozica: {
    rodzaj: 'szarza', wzrokM: 46, gubiM: 80, predkosc: 10, odpoczynekMs: 1300,
    szarza: { odM: 4, zasiegM: 14, dlugoscM: 12, szerM: 1.3, predkosc: 34, zapowiedzMs: 900, obrazenie: 3, coMs: 4000 },
    ugryz: { zasiegM: 3, polKata: 0.6, zapowiedzMs: 700, obrazenie: 2 },
    odslonietyMs: 1300,
  },
  // ZA: szpon stepowy biegnie po łuku i wpada z boku; poruszenie trawy (aura) zdradza stronę.
  szpon_stepowy: {
    rodzaj: 'zasadzka', wzrokM: 48, gubiM: 85, predkosc: 15, odpoczynekMs: 1100, flankaM: 8, ukrycieAlfa: 0.75,
    doskok: { zasiegM: 11, trafienieM: 1, predkosc: 38, zapowiedzMs: 700, ms: 320, obrazenie: 3 },
  },
  // Z powietrza: sęp krąży i nurkuje raz, potem długo odpoczywa przy ziemi.
  sep: {
    rodzaj: 'doskok', lata: true, wzrokM: 50, gubiM: 90, predkosc: 12, odpoczynekMs: 2200,
    doskok: { zasiegM: 9, trafienieM: 1, predkosc: 36, zapowiedzMs: 900, ms: 360, obrazenie: 3 },
  },
  // Pogoda (etap 3b): śnieżny wilk – wilk w chłodnym lesie, gdy leży śnieg; walczy jak wilk.
  sniezny_wilk: {
    rodzaj: 'doskok', wzrokM: 46, gubiM: 80, predkosc: 11, odpoczynekMs: 1000,
    doskok: { zasiegM: 7, trafienieM: 0.9, predkosc: 34, zapowiedzMs: 650, ms: 320, obrazenie: 2 },
  },

  // ---- Fala C (etap 3c): ciepłe zarośla, brzegi, morze, zimne ruiny, ciepłe szczeliny ----
  // SZ: wąż pnączowy kołysze łbem jak gałęzią (zapowiedź na nim), potem bije wzdłuż wąskiej linii.
  waz_pnaczowy: {
    rodzaj: 'szarza', wzrokM: 40, gubiM: 72, predkosc: 9, odpoczynekMs: 1300,
    szarza: { odM: 3, zasiegM: 9, dlugoscM: 9, szerM: 0.9, predkosc: 30, zapowiedzMs: 950, obrazenie: 3, coMs: 3600 },
    ugryz: { zasiegM: 2.5, polKata: 0.5, zapowiedzMs: 650, obrazenie: 2 },
    odslonietyMs: 1500,
  },
  // ---- Dżungla (24.12.2026) ----
  // DO + Odrzut: małpolud podbiega z maczugą (wypad), z bliska bije szeroko zza głowy.
  malpolud: {
    rodzaj: 'doskok', wzrokM: 40, gubiM: 72, predkosc: 10, odpoczynekMs: 1200,
    doskok: { zasiegM: 6, trafienieM: 1, predkosc: 30, zapowiedzMs: 750, ms: 290, obrazenie: 3 },
    klin: { zasiegM: 2.6, polKata: 1, zapowiedzMs: 750, obrazenie: 3 },
    sztuczki: { odrzut: { mocM: 5, ms: 300 } },
  },
  // DY: miotacz unosi kokos nad głowę i ciska wolnym łukiem w miejsce, gdzie stoisz.
  malpolud_miotacz: {
    rodzaj: 'dystans', wzrokM: 42, gubiM: 74, predkosc: 9, odpoczynekMs: 1500, trzymaM: [8, 13], uciekaOdM: 5,
    rzut: { zasiegM: 15, predkosc: 17, promienM: 1.1, zapowiedzMs: 1050, obrazenie: 2 },
  },
  // TA + Odrzut + Wezwanie + Szał: srebrnogrzbiety wódz bierze ogromny zamach, raz bije się w pierś i woła wojowników.
  stary_malpolud: {
    rodzaj: 'taran', wzrokM: 46, gubiM: 84, predkosc: 8, odpoczynekMs: 1600,
    zamach: { zasiegM: 6, polKata: 1.25, zapowiedzMs: 1250, obrazenie: 6 },
    odslonietyMs: 1700,
    sztuczki: {
      odrzut: { mocM: 8, ms: 400 },
      wezwanie: { odM: 18, zapowiedzMs: 1400, ile: 2, rodzaj: 'malpolud', coMs: 16000, maks: 1 },
      szal: { progHp: 0.3, predkosc: 1.3, odpoczynek: 0.7 },
    },
  },
  // ZA: chupacabra skrada się półprzezroczysta w zaroślach i skacze z boku; kolce na grzbiecie zdradzają skok.
  chupacabra: {
    rodzaj: 'zasadzka', wzrokM: 44, gubiM: 80, predkosc: 14, odpoczynekMs: 1100, flankaM: 6, ukrycieAlfa: 0.55,
    doskok: { zasiegM: 9, trafienieM: 1, predkosc: 36, zapowiedzMs: 750, ms: 310, obrazenie: 3 },
  },
  stara_chupacabra: {
    rodzaj: 'zasadzka', wzrokM: 50, gubiM: 90, predkosc: 13, odpoczynekMs: 1200, flankaM: 7, ukrycieAlfa: 0.6,
    doskok: { zasiegM: 10, trafienieM: 1.2, predkosc: 38, zapowiedzMs: 850, ms: 330, obrazenie: 5 },
    sztuczki: {
      wezwanie: { odM: 16, zapowiedzMs: 1200, ile: 2, rodzaj: 'chupacabra', coMs: 16000, maks: 1 },
      szal: { progHp: 0.35, predkosc: 1.3, odpoczynek: 0.65 },
    },
  },
  // WY(woda) + Odrzut: trzcinowy łowca czeka w wodzie (zdradzają go fale), wychodzi na ląd i bije ogonem.
  trzcinowy_lowca: {
    rodzaj: 'wynurzenie', teren: 'woda', wzrokM: 40, gubiM: 70, predkosc: 7, odpoczynekMs: 1700,
    kopanie: { odM: 6, predkoscPod: 9, maksPodMs: 2800, zakopMs: 500, grudkiMs: 1150, promienM: 3, obrazenie: 4, coMs: 5200 },
    klin: { zasiegM: 5, polKata: 1.0, zapowiedzMs: 950, obrazenie: 5 },
    sztuczki: { odrzut: { mocM: 6, ms: 350 } },
  },
  // DO + Pancerz: krab brzegowy idzie bokiem, przystaje przed chwytem; zamknięty w skorupie odbija ciosy od przodu.
  krab_brzegowy: {
    rodzaj: 'doskok', wzrokM: 36, gubiM: 65, predkosc: 9, odpoczynekMs: 1200,
    doskok: { zasiegM: 4, trafienieM: 0.9, predkosc: 22, zapowiedzMs: 800, ms: 240, obrazenie: 3 },
    sztuczki: { pancerz: { odM: 6, zapowiedzMs: 450, trwaMs: 2200, coMs: 7000, kolce: 0 } },
  },
  // TA + szron: szronowy upiór powoli unosi ręce i dmucha wąskim stożkiem szronu; zostaje szadź, która spowalnia.
  szronowy_upior: {
    rodzaj: 'taran', wzrokM: 40, gubiM: 70, predkosc: 5, odpoczynekMs: 1800,
    zamach: { zasiegM: 6, polKata: 0.55, zapowiedzMs: 1500, obrazenie: 4 },
    odslonietyMs: 1500,
    sztuczki: { kaluza: { typ: 'szron', promienM: 2.4, trwaMs: 4500, spowolnienie: 0.6 } },
  },
  // DY: gorącznik – kula ciepła rośnie mu w łapach (zapowiedź), potem leci w twoje miejsce.
  goracznik: {
    rodzaj: 'dystans', wzrokM: 44, gubiM: 80, predkosc: 8, odpoczynekMs: 1500, trzymaM: [7, 11], uciekaOdM: 4,
    rzut: { zasiegM: 13, predkosc: 13, promienM: 1.6, zapowiedzMs: 1500, obrazenie: 4 },
  },

  // ---- Forty (etap 6): Klan Żarowych Trybów – krasnoludy pilnujące swoich ciepłych maszyn ----
  // DO + Pancerz: wartownik unosi okutą tarczę (od przodu odbija ciosy), potem wypad z toporkiem.
  krasnolud_wartownik: {
    rodzaj: 'doskok', wzrokM: 30, gubiM: 60, predkosc: 9, odpoczynekMs: 1300,
    doskok: { zasiegM: 5, trafienieM: 1, predkosc: 26, zapowiedzMs: 800, ms: 300, obrazenie: 3 },
    sztuczki: { pancerz: { odM: 6, zapowiedzMs: 500, trwaMs: 2200, coMs: 7500, kolce: 0 } },
  },
  // DY: kusznik napina kuszę (zapowiedź na nim), bełt leci szybko i wąsko w twoje miejsce; trzyma dystans.
  krasnolud_kusznik: {
    rodzaj: 'dystans', wzrokM: 40, gubiM: 70, predkosc: 8, odpoczynekMs: 1600, trzymaM: [8, 13], uciekaOdM: 5,
    rzut: { zasiegM: 15, predkosc: 22, promienM: 0.9, zapowiedzMs: 1200, obrazenie: 3 },
  },
  // TA + Odrzut: majster bierze zamach wielkim kluczem – szeroki cios odrzuca; po nim odsłania się.
  krasnolud_majster: {
    rodzaj: 'taran', wzrokM: 34, gubiM: 70, predkosc: 7, odpoczynekMs: 1700,
    zamach: { zasiegM: 5.5, polKata: 1.1, zapowiedzMs: 1300, obrazenie: 5 },
    odslonietyMs: 1700,
    sztuczki: { odrzut: { mocM: 7, ms: 380 } },
  },
  // TA + Szał + Wezwanie + Odrzut: wódz unosi młot (aura), bije szeroko; raz trąbi na wartę, pod koniec wpada w szał.
  krasnolud_wodz: {
    rodzaj: 'taran', wzrokM: 36, gubiM: 70, predkosc: 7, odpoczynekMs: 1600,
    zamach: { zasiegM: 6, polKata: 1.2, zapowiedzMs: 1300, obrazenie: 6 },
    odslonietyMs: 1600,
    sztuczki: {
      wezwanie: { odM: 18, zapowiedzMs: 1400, ile: 2, rodzaj: 'krasnolud_wartownik', coMs: 16000, maks: 1 },
      odrzut: { mocM: 7, ms: 380 },
      szal: { progHp: 0.3, predkosc: 1.3, odpoczynek: 0.7 },
    },
  },

  // ---- Forty Ameryki Północnej (etap 6, załogi świata): Parowi Rabusie z Doliny ----
  // DO + Odrzut: zabijaka pochyla się i rusza z nożem (wypad); z bliska bierze zamach pięścią – odrzuca.
  rabus_zabijaka: {
    rodzaj: 'doskok', wzrokM: 30, gubiM: 60, predkosc: 10, odpoczynekMs: 1200,
    doskok: { zasiegM: 6, trafienieM: 1, predkosc: 30, zapowiedzMs: 700, ms: 280, obrazenie: 3 },
    klin: { zasiegM: 2.2, polKata: 0.9, zapowiedzMs: 650, obrazenie: 3 },
    sztuczki: { odrzut: { mocM: 5, ms: 300 } },
  },
  // DY: rewolwerowiec unosi parowy pistolet (para z lufy), kula leci szybko i wąsko w twoje miejsce; trzyma dystans.
  rabus_rewolwerowiec: {
    rodzaj: 'dystans', wzrokM: 42, gubiM: 72, predkosc: 9, odpoczynekMs: 1400, trzymaM: [9, 14], uciekaOdM: 5,
    rzut: { zasiegM: 16, predkosc: 26, promienM: 0.8, zapowiedzMs: 1000, obrazenie: 3 },
  },
  // DY + Kałuża ognia: dynamitard odpala lont (zapowiedź na nim), laska leci w twoje miejsce, wybucha i zostawia płomienie.
  rabus_dynamitard: {
    rodzaj: 'dystans', wzrokM: 40, gubiM: 72, predkosc: 7, odpoczynekMs: 1900, trzymaM: [7, 12], uciekaOdM: 4,
    rzut: { zasiegM: 13, predkosc: 12, promienM: 2.2, zapowiedzMs: 1500, obrazenie: 4 },
    sztuczki: { kaluza: { promienM: 2.6, trwaMs: 5000, spowolnienie: 0.75, typ: 'ogien' } },
  },
  // TA + Zasłona pary + Wezwanie + Szał: herszt bierze zamach laską (aura), z parowego płaszcza bucha para,
  // raz gwiżdże na zabijaków, ranny wpada w szał.
  rabus_herszt: {
    rodzaj: 'taran', wzrokM: 36, gubiM: 70, predkosc: 7, odpoczynekMs: 1600,
    zamach: { zasiegM: 6, polKata: 1.15, zapowiedzMs: 1250, obrazenie: 6 },
    odslonietyMs: 1600,
    sztuczki: {
      zaslona: { odM: 0, zasiegM: 8, zapowiedzMs: 1200, promienM: 9, trwaMs: 2600, coMs: 11000, kolor: 'para', naSobie: true },
      wezwanie: { odM: 18, zapowiedzMs: 1400, ile: 2, rodzaj: 'rabus_zabijaka', coMs: 16000, maks: 1 },
      szal: { progHp: 0.3, predkosc: 1.3, odpoczynek: 0.7 },
    },
  },

  // ---- Forty Brazylii (etap 6, załogi świata): Kajmanie Bractwo ----
  // DO + Pancerz: strażnik stroszy łuski (od przodu odbija ciosy), potem wypad z włócznią.
  kajman_straznik: {
    rodzaj: 'doskok', wzrokM: 30, gubiM: 60, predkosc: 9, odpoczynekMs: 1300,
    doskok: { zasiegM: 5.5, trafienieM: 1, predkosc: 26, zapowiedzMs: 800, ms: 300, obrazenie: 3 },
    sztuczki: { pancerz: { odM: 6, zapowiedzMs: 500, trwaMs: 2200, coMs: 7800, kolce: 1 } },
  },
  // DY: harpunnik napina harpun na sprężynie (zapowiedź na nim), harpun leci szybko i wąsko w twoje miejsce.
  kajman_harpunnik: {
    rodzaj: 'dystans', wzrokM: 42, gubiM: 72, predkosc: 8, odpoczynekMs: 1700, trzymaM: [8, 14], uciekaOdM: 5,
    rzut: { zasiegM: 16, predkosc: 21, promienM: 1, zapowiedzMs: 1300, obrazenie: 4 },
  },
  // WY + Kałuża: mułowy kajman nurkuje w ziemię jak w rzekę (bąble zdradzają drogę), wynurza się pod tobą, zostawia muł.
  kajman_mulowy: {
    rodzaj: 'wynurzenie', teren: 'woda', wzrokM: 40, gubiM: 75, predkosc: 7, odpoczynekMs: 1600,
    kopanie: { odM: 5, predkoscPod: 10, maksPodMs: 2600, zakopMs: 450, grudkiMs: 1100, promienM: 3.2, obrazenie: 5, coMs: 4800 },
    klin: { zasiegM: 4.2, polKata: 0.8, zapowiedzMs: 850, obrazenie: 4 },
    sztuczki: { kaluza: { promienM: 4, trwaMs: 6000, spowolnienie: 0.65 } },
  },
  // TA + Odrzut + Pancerz + Wezwanie + Szał: Stary Kajman zamiata ogonem szeroko (aura), łuska odbija ciosy od przodu,
  // raz syczy na strażników, ranny wpada w szał.
  kajman_stary: {
    rodzaj: 'taran', wzrokM: 36, gubiM: 70, predkosc: 6.5, odpoczynekMs: 1700,
    zamach: { zasiegM: 6.5, polKata: 1.45, zapowiedzMs: 1350, obrazenie: 6 },
    odslonietyMs: 1700,
    sztuczki: {
      odrzut: { mocM: 9, ms: 420 },
      pancerz: { odM: 7, zapowiedzMs: 600, trwaMs: 2000, coMs: 9500, kolce: 1 },
      wezwanie: { odM: 18, zapowiedzMs: 1400, ile: 2, rodzaj: 'kajman_straznik', coMs: 16000, maks: 1 },
      szal: { progHp: 0.3, predkosc: 1.25, odpoczynek: 0.7 },
    },
  },

  // ---- Legendy (etap 4, content/legendy.ts; walka tylko w obrębie małego koła wokół miejsca legendy) ----
  // TA: Borowy unosi kostur (zapowiedź na nim), bije szeroko; wcześniej korzenie oplatają twoje miejsce, raz woła wilki.
  borowy: {
    rodzaj: 'taran', wzrokM: 40, gubiM: 60, predkosc: 6, odpoczynekMs: 1700,
    zamach: { zasiegM: 5, polKata: 1.0, zapowiedzMs: 1400, obrazenie: 6 },
    odslonietyMs: 1600,
    sztuczki: {
      siec: { ...SIEC, wyglad: 'korzenie', odM: 14, zapowiedzMs: 1300, promienM: 4.5, trzymaMs: 1200, trwaMs: 4000, coMs: 9000 },
      wezwanie: { odM: 16, zapowiedzMs: 1400, ile: 2, rodzaj: 'wilk', coMs: 15000, maks: 1 },
      odrzut: { mocM: 6, ms: 350 },
    },
  },
  // DY: Baba Wodna – na wodzie rosną kręgi, potem fala uderza w twoje miejsce; woła bloby z płycizny.
  baba_wodna: {
    rodzaj: 'dystans', wzrokM: 40, gubiM: 60, predkosc: 7, odpoczynekMs: 1500,
    trzymaM: [6, 10], uciekaOdM: 4,
    rzut: { zasiegM: 12, predkosc: 11, promienM: 2.4, zapowiedzMs: 1300, obrazenie: 5 },
    sztuczki: { wezwanie: { odM: 14, zapowiedzMs: 1300, ile: 2, rodzaj: 'blob', coMs: 11000, maks: 2 } },
  },
  // SZ + Klątwa(udar): Południca przecina pole z sierpem; trafienie – udar (wolniej) na 20 s.
  poludnica: {
    rodzaj: 'szarza', wzrokM: 44, gubiM: 60, predkosc: 9, odpoczynekMs: 1400,
    szarza: { odM: 4, zasiegM: 14, dlugoscM: 14, szerM: 1.6, predkosc: 32, zapowiedzMs: 1000, obrazenie: 6, coMs: 3800 },
    ugryz: { zasiegM: 3.5, polKata: 1.0, zapowiedzMs: 800, obrazenie: 5 },
    odslonietyMs: 1500,
    sztuczki: { klatwa: { typ: 'udar', ms: 20000, sila: 0.3 } },
  },
  // ZA + Klątwa(pech): Licho półprzezroczyste, zachodzi z boku; trafienie – pech (rzadziej trafiasz) na 30 s.
  licho: {
    rodzaj: 'zasadzka', wzrokM: 40, gubiM: 60, predkosc: 13, odpoczynekMs: 1100, flankaM: 5, ukrycieAlfa: 0.45,
    doskok: { zasiegM: 8, trafienieM: 0.9, predkosc: 34, zapowiedzMs: 650, ms: 280, obrazenie: 3 },
    sztuczki: { klatwa: { typ: 'pech', ms: 30000, sila: 0.25 } },
  },
};

/**
 * Gdzie nowe stwory dołączają do obecnych walk (właściciel 13.12.2026: „głównie o łowiska/domy z walką w środku”).
 * Łowiska: wg terenu wokół grupy (miejsca/profil.ts). Zajęte domy: piwnica – szczury i kopacze z elitą, najwyższe
 * piętro – pająki na strychu. Lochy: listy w content/lochy.ts. WARTOŚCI DO TESTU.
 */
export const OBSADA = {
  lowiska: {
    /** Obrzeże przy polach: taka część grup to kopacze (zamiast wilków), czasem ze starym kopaczem. */
    kopaczeNaPolu: 0.35, staryKopacz: 0.25, kopaczy: [3, 5] as [number, number],
    /** Głębia w lesie: pająki zamiast chochlików z żołędziami; czasem tkaczka zamiast jednego warga. */
    pajakiWLesie: 0.5, tkaczka: 0.2,
    /** Małe łowisko w parku: czasem szczury (z Królem) zamiast wilków/chochlików. */
    szczuryWParku: 0.25, krolWParku: 0.3,
    /** Nocą (słońce pod horyzontem) w parku: stado dachowców zamiast szczurów/wilków (etap 2b). */
    dachowceNoca: 0.4,
    // ---- Etap 3a: obsada wg biomu (atlas s. 13) ----
    /** Obrzeże przy polach (gdy nie kopacze): stado dzików. */
    dzikiNaPolu: 0.45, dzikow: [2, 4] as [number, number],
    /** Głębia w lesie (gdy nie pająki): driady z dębowcem. */
    driadyWLesie: 0.45,
    /** Obrzeże w lesie: stadko pniaków zamiast wilków (poprawka właściciela 13.12). */
    pniakiWLesie: 0.3, pniakow: [3, 5] as [number, number],
    /** Rdzeń łowiska w lesie, w regionie z niedźwiedziami: gawra z samotnym niedźwiedziem (czasem starym) zamiast Kozła. */
    gawra: 0.6, staryNiedzwiedz: 0.15,
    /** Regiony świata (content/styleRegionow.ts), gdzie żyją niedźwiedzie (atlas: osobna lista regionów). */
    niedzwiedzRegiony: ['umiarkowany', 'polnoc', 'balkany', 'azja'] as string[],
    /** Suche łowisko: region suchy/afrykański albo piasek pod grupą – piaskowe szczypce zamiast wilków i wargów. */
    sucheRegiony: ['suchy', 'afryka'] as string[],
    szczypcow: [3, 5] as [number, number], duzySzczypiecWGlebi: 0.3,
    // ---- Fala B (etap 3b) ----
    /** Suche obrzeże: tyle grup to gekony zza kamieni (reszta szczypce). */
    gekonyNaSuchym: 0.4, gekonow: [3, 5] as [number, number],
    /** Sucha głąb: szpony stepowe z sępami nad nimi, albo jeżozwierze (reszta szczypce). */
    szponyNaSuchym: 0.35, szponow: [1, 2] as [number, number], sepow: [1, 2] as [number, number],
    jezozwierzeNaSuchym: 0.25, jezozwierzy: [2, 3] as [number, number],
    /** Góry: rozrzut wysokości wokół grupy (m, w promieniu `promienM`) od którego łowisko jest górskie. */
    gory: { rozrzutM: 120, promienM: 300, kozyNaObrzezu: 0.6, kozic: [2, 4] as [number, number], kamiennikWGlebi: 0.5 },
    /** Nagroda rośnie z odległością od zabudowy: bez domów w promieniu `promienM` ×bezDomow EXP (i trochę złota), do `maloDomow` ×malo. */
    nagroda: { promienM: 400, bezDomow: 1.3, maloDomow: 3, malo: 1.15, zlotaZaExp: 0.5 },
    // ---- Fala C (etap 3c) ----
    /** Ciepłe, wilgotne regiony (atlas: „las wilgotny i ciepły”): węże w lesie, trzcinowi łowcy przy wodzie. */
    cieplRegiony: ['azja', 'afryka', 'ameryka_lacinska'] as string[],
    /** …i cały pas tropików (|szer. geogr.| poniżej tej wartości), poza suchym regionem. */
    tropikiDo: 23.5,
    wezeWLesie: 0.45, wezy: [2, 3] as [number, number],
    /** Dżungla (24.12.2026): kto w niej żyje, wg części świata (GDZIE_MALPOLUDY / GDZIE_CHUPACABRY); reszta grup to węże. */
    malpoludyWDzungli: 0.42, malpoludow: [2, 3] as [number, number], miotaczyWGlebi: [1, 2] as [number, number],
    chupacabryWDzungli: 0.38, chupacabr: [2, 4] as [number, number],
    lowcyPrzyWodzie: 0.45, blobowZLowca: [1, 2] as [number, number],
    /** Morskie wybrzeże (woda „ocean” w promieniu `morzeM`): kraby, w głębi czasem z sępem. Śródlądowa woda – bez krabów. */
    morzeM: 60, krabyNaBrzegu: 0.6, krabow: [3, 4] as [number, number], sepNadKrabami: 0.4,
  },
  dom: {
    /** Piwnica zajętego domu: szczury i kopacze; pierwsza grupa z elitą (Król albo stary kopacz). */
    piwnica: ['szczur', 'szczur', 'szczur', 'kopacz'] as import('./fabula').RodzajWroga[],
    elitaPiwnicy: 0.6, krolCzyKopacz: 0.6,
    /** Najwyższe piętro (strych) domu z ≥ 2 piętrami: udział pająków i szansa na tkaczkę w pierwszej grupie. */
    pajakiNaStrychu: 0.35, tkaczkaNaStrychu: 0.3,
    // ---- Fala A (etap 2b) ----
    /** Strych: gacki i kominiarze obok pająków. */
    gackiNaStrychu: 0.25, kominiarzeNaStrychu: 0.2,
    /** Piętro domu ze steampunkiem (rury, kotły): kominiarze z kotłowni. */
    kominiarzeWKotlowni: 0.25,
    /** Parter: rdzawce z garaży (każdy dom) i zębatkowe żuki (domy chochlików – składają je z kradzionego metalu). */
    rdzawceNaParterze: 0.15, zukiChochlikow: 0.25,
    /** Piwnica: elita – w domu chochlików czasem Nakręcany Taran, w domu pełnym kotłów (steampunk 2) czasem Rurowy golem. */
    taranChochlikow: 0.4, golemWKotlach: 0.35,
    /** Piwnica: szansa na jednego skrzyniaka (udaje skrzynię) w losowym pokoju. */
    skrzyniak: 0.3,
  },
  /** Lochy: od tego poziomu w dół czasem skrzyniak (`skrzyniakLochu` szansa na poziom). */
  loch: {
    skrzyniakOdPoziomu: 2, skrzyniakLochu: 0.25,
    /** Fala C: szronowy upiór w kryptach i jaskiniach na północy albo zimą – zamiast jednego członka grupy w komnacie. */
    szronRegiony: ['polnoc'] as string[], szronowyUpior: 0.35,
    /** Fala C: gorącznik w ciepłych szczelinach jaskiń i kopalń od poziomu `goracznikOdPoziomu`. */
    goracznikOdPoziomu: 3, goracznik: 0.35,
  },
};

/** Napisy sztuczek (komunikaty w grze). */
export const SZTUCZKI_TEKSTY = {
  get wSieci() { return bezPajakow() ? tx('🧶 Zaplątany we włóczkę! Tnij, żeby się wyrwać', '🧶 Tangled in yarn! Strike to break free') : tx('🕸 W sieci! Tnij, żeby się wyrwać', '🕸 Caught in a web! Strike to break free'); },
  get wolny() { return bezPajakow() ? tx('Włóczka przecięta!', 'Yarn cut!') : tx('Sieć przecięta!', 'Web cut!'); },
  get splonela() { return bezPajakow() ? tx('🔥 Włóczka spłonęła od twojej broni', '🔥 Your weapon burnt the yarn') : tx('🔥 Sieć spłonęła od twojej broni', '🔥 Your weapon burnt the web'); },
  get ukradl() { return tx('🐀 Szczur porwał łup! Trafiaj, zanim ucieknie do nory', '🐀 A rat grabbed the loot! Hit it before it reaches its hole'); },
  get wNorze() { return tx('Szczur zniknął w norze – łup leży przy wejściu', 'The rat vanished into its hole – the loot lies at the entrance'); },
  get oddal() { return tx('Odzyskany łup – i coś ekstra!', 'Loot recovered – with a bonus!'); },
  get oderwal() { return tx('Od Króla odrywa się szczur!', 'A rat breaks off the King!'); },
  get kopiec() { return tx('Kopiec… oddycha?!', 'The mound… breathes?!'); },
  get glaz() { return tx('Głaz… wstaje! Sypią się kamyki', 'The boulder… stands up! Pebbles rattle down'); },
  get wykryty() { return tx('Wykryty! Cios krytyczny', 'Spotted! Critical hit'); },
  get osuszone() { return tx('Błoto zastygło pod twoją bronią', 'The mud hardened under your weapon'); },
  get szal() { return tx('wpada w szał!', 'goes berserk!'); },
  get wChmurze() { return tx('Ciemno! Wyjdź z chmury', 'Dark! Walk out of the cloud'); },
  get rozproszona() { return tx('⚡ Piorun rozpędził chmurę', '⚡ Lightning scattered the cloud'); },
  get odbite() { return tx('Odbite! Zajdź od tyłu albo strzelaj', 'Bounced! Go round its back or shoot'); },
  get zbity() { return tx('❄ Lód zbił pancerz!', '❄ Frost broke the armour!'); },
  get rdza() { return tx('Rdza! Broń tępi się tu szybciej', 'Rust! Your weapon dulls faster here'); },
  get rdzaSucha() { return tx('Rdza wyschła pod twoją bronią', 'The rust dried under your weapon'); },
  get syk() { return tx('🐈 Kot syczy i ucieka na murek', '🐈 The cat hisses and runs onto a wall'); },
  get skrzynia() { return tx('Skrzynia… ma zęby?!', 'The chest… has teeth?!'); },
  get wola() { return tx('woła na pomoc!', 'calls for help!'); },
  get wKorzeniach() { return tx('🌿 Korzenie oplotły ci nogi! Tnij, żeby się wyrwać', '🌿 Roots grip your legs! Strike to break free'); },
  get korzenieSplonely() { return tx('🔥 Korzenie spłonęły od twojej broni', '🔥 Your weapon burnt the roots'); },
  get odrzut() { return tx('Odrzuciło cię!', 'Knocked back!'); },
  get szadz() { return tx('❄ Szadź! Nogi ślizgają się – wyjdź z niej', '❄ Hoarfrost! Your feet slip – step out of it'); },
  get ogien() { return tx('🔥 Ogień po dynamicie! Wyjdź z płomieni', '🔥 Dynamite fire! Step out of the flames'); },
  get ogienZgaszony() { return tx('❄ Twoja broń zgasiła płomienie', '❄ Your weapon put out the flames'); },
  get szadzStopniala() { return tx('🔥 Szadź stopniała od twojej broni', '🔥 Your weapon melted the hoarfrost'); },
};

/** Rola walki – krótki opis do Księgi. */
export const ROLE = {
  SZ: { pl: 'Szarża', en: 'Charge', jak: { pl: 'Przykuca, potem biegnie prosto. Uskocz w bok – po chybieniu odsłania bok.', en: 'Crouches, then runs straight. Sidestep – after a miss it is exposed.' } },
  WY: { pl: 'Wynurzenie', en: 'Burrower', jak: { pl: 'Zakopuje się. Grudki ziemi pokazują, gdzie wyjdzie – odsuń się.', en: 'Digs in. Clumps of soil show where it comes up – step away.' } },
  ZA: { pl: 'Zasadzka', en: 'Ambush', jak: { pl: 'Czai się w cieniu i zachodzi z boku. Obracaj się do niego.', en: 'Lurks in the shade and comes from the side. Keep facing it.' } },
  RO: { pl: 'Rój', en: 'Swarm', jak: { pl: 'Wiele słabych naraz, ale gryzą najwyżej dwa. Walcz plecami do ściany.', en: 'Many weak ones, but at most two bite at once. Fight with your back to a wall.' } },
  DY: { pl: 'Dystans', en: 'Ranged', jak: { pl: 'Rzuca z daleka i ucieka, gdy podejdziesz.', en: 'Throws from afar and flees when you close in.' } },
  DO: { pl: 'Doskok', en: 'Lunge', jak: { pl: 'Podchodzi i doskakuje. Odsuń się, gdy przysiądzie.', en: 'Closes in and lunges. Step away when it crouches.' } },
  TA: { pl: 'Taran', en: 'Ram', jak: { pl: 'Wolny, długo bierze zamach i bije szeroko. Odsuń się, a po ciosie bij – wtedy jest odsłonięty.', en: 'Slow, winds up long and swings wide. Step back, then strike after the blow – it is exposed.' } },
  BO: { pl: 'Kolos', en: 'Colossus', jak: { pl: 'Wolny, ale bije szeroko. Okno na cios jest po jego ataku.', en: 'Slow but hits wide. Strike after its attack.' } },
} as const;
export type Rola = keyof typeof ROLE;

const SZTUCZKA = {
  siec: { pl: 'Sieć – unosi się, a po chwili rzuca kłąb nici w twoje miejsce. Wyjdź z niego albo tnij. Ogień przepala.', en: 'Web – rears up, then throws a ball of silk where you stand. Move out or cut it. Fire burns it.' },
  siecB: { pl: 'Włóczka – unosi się, a po chwili rzuca splątaną włóczkę w twoje miejsce. Wyjdź albo tnij. Ogień przepala.', en: 'Yarn – rears up, then throws tangled yarn where you stand. Move out or cut it. Fire burns it.' },
  kradziez: { pl: 'Kradzież – porywa łup leżący na ziemi i ucieka do nory. Traf go, zanim zniknie – odda z premią.', en: 'Theft – grabs loot lying on the ground and runs to its hole. Hit it in time – it gives it back with a bonus.' },
  podzial: { pl: 'Podział – przy ciosach odrywają się od niego szczury. Dobij mocnym ciosem; lód wstrzymuje podział.', en: 'Split – rats break off it as you hit. Finish it with a strong blow; frost stops the split.' },
  kaluza: { pl: 'Kałuża – wychodzi z ziemi w błocie, które spowalnia. Broń ognia albo lodu je utwardza.', en: 'Puddle – comes up in mud that slows you. A fire or frost weapon hardens it.' },
  mimikra: { pl: 'Mimikra – udaje kopiec ziemi. Kopiec oddycha i ma pazury – uderz pierwszy, a trafisz krytycznie.', en: 'Mimicry – poses as a mound of soil. The mound breathes and has claws – strike first for a critical hit.' },
  szal: { pl: 'Szał – ranna przyspiesza; poznasz po czerwonych oczach.', en: 'Frenzy – speeds up when wounded; you will know it by the red eyes.' },
  sadza: { pl: 'Zasłona – nabiera powietrza i dmucha chmurą sadzy w twoje miejsce. W chmurze robi się ciemno: wyjdź z niej. Broń piorunu ją rozprasza.', en: 'Veil – draws breath and blows a cloud of soot where you stand. Inside it goes dark: walk out. A lightning weapon scatters it.' },
  kurz: { pl: 'Zasłona – stado trzepocze skrzydłami i wzbija kurz wokół ciebie. Wyjdź z chmury; piorun ją rozprasza.', en: 'Veil – the flock flaps its wings and raises dust around you. Walk out of the cloud; lightning scatters it.' },
  para: { pl: 'Zasłona – zawory syczą, a po chwili golem wybucha parą wokół siebie. Odejdź, zanim buchnie; piorun rozprasza parę.', en: 'Veil – the valves hiss, then the golem bursts steam all around. Back off before it blows; lightning scatters it.' },
  pancerz: { pl: 'Pancerz – kuli się w kulę z zębatek: ciosy od przodu odbija, a zębatki ranią. Zajdź od tyłu, strzelaj albo przeczekaj; lód zbija pancerz.', en: 'Armour – curls into a ball of cogs: blows from the front bounce and the cogs bite back. Go round its back, shoot, or wait; frost breaks it.' },
  rdza: { pl: 'Kałuża rdzy – gdzie gryzą, zostaje rdza; walcząc w niej, szybciej tępisz broń. Wyjdź z rdzy; ogień i lód ją wysuszają.', en: 'Rust puddle – where they bite, rust stays; fighting in it dulls your weapon faster. Step out; fire and frost dry it.' },
  kot: { pl: 'Kradzież – porywa łup z ziemi i ucieka na murek. Traf go po drodze, a odda. W trybie Rodzinnym tylko syczy i ucieka.', en: 'Theft – grabs loot from the ground and runs onto a wall. Hit it on the way and it drops it. In Family mode it only hisses and runs.' },
  korzenie: { pl: 'Korzenie – unosi ręce, a po chwili korzenie oplatają twoje miejsce. Wyjdź z kręgu albo tnij; ogień je pali.', en: 'Roots – raises her arms, then roots wrap the spot where you stand. Step out or cut them; fire burns them.' },
  wezwanie: { pl: 'Wezwanie – czerwona mgiełka wokół niej, a potem z zarośli wychodzą pomocnicy. Bij ją, zanim zawoła drugi raz.', en: 'Call – a red haze gathers round it, then helpers come out of the brush. Hit it before it calls again.' },
  odrzut: { pl: 'Odrzut – unosi łapę (gałąź) wysoko i bije szeroko: trafiony odlatujesz kilka kroków. Odsuń się, a po ciosie bij – wtedy jest odsłonięty.', en: 'Knockback – raises a paw (branch) high and swings wide: get hit and you fly back a few steps. Step away, then strike after the blow.' },
  bable: { pl: 'Wyskok z wody – bąble na płyciźnie pokazują, gdzie wyskoczy. Zejdź z bąbli; po skoku odpoczywa na brzegu.', en: 'Leap from water – bubbles in the shallows show where it jumps out. Step off them; after the leap it rests on the bank.' },
  dzik: { pl: 'Szarża – odwraca się, kopie w ziemi i rusza po linii. Uskocz w bok; po chybieniu odsłania bok.', en: 'Charge – turns, paws the ground and runs straight. Sidestep; after a miss it is exposed.' },
  piasek: { pl: 'Spod piasku – linia pod powierzchnią prowadzi do ciebie, a szczypce wystają tam, gdzie wyjdzie. Odsuń się; lód rani go mocniej.', en: 'From the sand – a line under the surface heads for you, and pincers poke out where it comes up. Step away; frost hurts it more.' },
  gekon: { pl: 'Zza kamienia – krótki wyskok z boku; przed skokiem kolce na grzbiecie stają dęba. Patrz, gdzie błyśnie, i odsuń się.', en: 'From behind a stone – a short leap from the side; its back spines stand up before it jumps. Watch for the flash and step away.' },
  kolce: { pl: 'Kolce – stroszy je przed atakiem (aura na grzbiecie); kolce kłują też tego, kto bije od przodu. Zajdź z boku albo poczekaj, aż odsłoni bok.', en: 'Quills – it raises them before attacking; quills also prick whoever strikes from the front. Go round its side or wait until it exposes its flank.' },
  pnacze: { pl: 'Wzdłuż linii – kołysze łbem jak gałęzią, a potem bije prosto przed siebie, wąsko i daleko. Zejdź z linii w bok; po chybieniu odsłania bok. Zrzucona skóra w krzakach zdradza, że jest blisko.', en: 'Along a line – sways its head like a branch, then strikes straight ahead, narrow and long. Step off the line; after a miss it is exposed. A shed skin in the bushes tells you it is near.' },
  trzcina: { pl: 'Z wody – fale na płyciźnie pokazują, gdzie wyjdzie; na brzegu bije ogonem szeroko i odrzuca. Zejdź z fal, po ciosie bij.', en: 'From the water – ripples in the shallows show where it comes out; on the bank its tail swings wide and knocks you back. Step off the ripples, strike after the blow.' },
  maczuga: { pl: 'Maczuga – unosi ją nad głowę, potem bije szeroko i odrzuca o kilka kroków. Odsuń się przy zamachu, uderz zaraz po nim. Ogień pali futro.', en: 'Club – lifts it overhead, then swings wide and knocks you back a few steps. Step away from the swing and strike right after. Fire burns the fur.' },
  kokos: { pl: 'Kokos – unosi go nad głowę i ciska w miejsce, gdzie stoisz. Zejdź z miejsca, gdy unosi ręce; z bliska ucieka.', en: 'Coconut – lifts it overhead and hurls it at the spot where you stand. Move when the arms go up; up close it backs off.' },
  wodzMalp: { pl: 'Wódz – ogromny zamach, który odrzuca; raz bije się w pierś i woła dwóch wojowników, a ranny wpada w szał. Po zamachu jest odsłonięty: wtedy bij.', en: 'Chief – a huge swing that knocks you back; once he beats his chest and calls two warriors, and wounded he goes into a frenzy. After the swing he is open: strike then.' },
  chupa: { pl: 'Skok z boku – skrada się półprzezroczysta w zaroślach, kolce stają dęba i skacze. Patrz na czerwone oczy, odsuń się i uderz, gdy wyląduje. Światło ją razi.', en: 'Side leap – creeps half-seen through the brush, its spines rise and it leaps. Watch for the red eyes, step away and strike as it lands. Light hurts it.' },
  krab: { pl: 'Skorupa – idzie bokiem i przystaje przed chwytem. Zamknięty w skorupie odbija ciosy od przodu; zajdź z boku, strzelaj albo uderz lodem. Dwa ślady szczypiec na piasku zdradzają, którędy szedł.', en: 'Shell – walks sideways and stops before it grabs. Shut in its shell it bounces blows from the front; go round, shoot or use frost. Two pincer marks in the sand show where it walked.' },
  szron: { pl: 'Stożek szronu – powoli unosi ręce (biała mgiełka na nim), potem dmucha wąsko przed siebie. Gdzie dmuchnie, zostaje szadź, która spowalnia; broń ognia ją topi. Szron wokół szczeliny zdradza wejście.', en: 'Frost cone – slowly raises its arms (a white haze on it), then breathes narrowly ahead. Hoarfrost stays where it breathes and slows you; a fire weapon melts it. Frost round a crack betrays the way in.' },
  borowy: { pl: 'Gospodarz lasu – unosi kostur, zanim korzenie oplotą twoje miejsce albo zanim uderzy szeroko; raz woła wilki. Idź jego ścieżką (znak z łyka), a porozmawia zamiast walczyć.', en: 'Keeper of the forest – raises his staff before roots grip your spot or before a wide blow; once he calls wolves. Follow his path (the bast knot) and he will talk instead of fighting.' },
  babaWodna: { pl: 'Kręgi na wodzie – zanim fala uderzy w twoje miejsce, na tafli rosną kręgi. Zejdź na suchy ląd. Pomóż jej przy płótnie, a nie będzie walki.', en: 'Rings on the water – before a wave strikes your spot, rings spread on the surface. Step onto dry land. Help her with the linen and there is no fight.' },
  poludnica: { pl: 'Klątwa udaru – przecina pole z sierpem; trafienie to udar: idziesz wolniej. Mikstura leczy. Odpowiedz mądrze na jej pytanie, a odejdzie.', en: 'Heatstroke curse – she crosses the field with her sickle; a hit means heatstroke: you walk slower. A potion cures it. Answer her riddle wisely and she leaves.' },
  licho: { pl: 'Klątwa pecha – półprzezroczyste, zachodzi z boku; trafienie to pech: rzadziej trafiasz. Pokonane Licho zabiera pecha. Można je też przekupić monetą.', en: 'Ill-luck curse – half-seen, it comes from the side; a hit means ill luck: you hit less often. A beaten Licho takes the luck back. You can also bribe it with a coin.' },
  goraco: { pl: 'Kula ciepła – rośnie mu w łapach, zanim rzuci. Gdy urośnie, zejdź z miejsca; lód rani go mocniej.', en: 'Heat ball – grows in its paws before it throws. When it is big, move; frost hurts it more.' },
  glaz: { pl: 'Mimikra – stoi jak omszały głaz; zdradza go jedna jasna szczelina. Kto uderzy pierwszy, trafia krytycznie; kto podejdzie za blisko, dostaje kamienną pięścią.', en: 'Mimicry – stands still as a mossy boulder; one glowing crack gives it away. Strike first for a critical hit; walk too close and you meet a stone fist.' },
  tupniecie: { pl: 'Tupnięcie – kozica tupie przednią nogą, potem krótko szarżuje między skałami. Uskocz w bok.', en: 'Stamp – the chamois stamps a forefoot, then makes a short charge between rocks. Sidestep.' },
  luk: { pl: 'Atak po łuku – biegnie łukiem i wpada z boku; poruszenie trawy zdradza stronę natarcia. Obróć się w jej stronę.', en: 'Arc attack – runs in an arc and strikes from the side; moving grass gives away the side. Turn to face it.' },
  nurek: { pl: 'Nurkowanie – krąży wysoko, zawisa z uniesionymi skrzydłami i nurkuje raz. Odsuń się w chwili, gdy zawiśnie; potem siada i odpoczywa.', en: 'Dive – circles high, hangs with raised wings and dives once. Step away as it hangs; afterwards it lands and rests.' },
  snieg: { pl: 'Na śniegu – w chłodnych lasach, gdy leży śnieg, część wilków nosi jasne futro z ciemnymi łatami. Walczy jak wilk; ogień rani je mocniej.', en: 'On snow – in cold forests with snow on the ground some wolves wear a pale coat with dark patches. Fights like a wolf; fire hurts it more.' },
  tarcza: { pl: 'Okuta tarcza – wartownik unosi tarczę (aura na nim) i wtedy od przodu odbija ciosy; zajdź z boku, strzelaj albo poczekaj. Potem wypada z toporkiem – odsuń się.', en: 'Bound shield – the sentry raises his shield (a haze on him) and bounces blows from the front; go round, shoot or wait. Then he lunges with an axe – step back.' },
  belt: { pl: 'Bełt – kusznik napina kuszę, zanim strzeli; bełt leci szybko i wąsko w miejsce, gdzie stoisz. Ruszaj się w bok.', en: 'Bolt – the crossbowman winds his crossbow before he shoots; the bolt flies fast and narrow to where you stand. Move sideways.' },
  klucz: { pl: 'Wielki klucz – majster bierze szeroki zamach, cios odrzuca. Po zamachu jest odsłonięty: wtedy bij.', en: 'Great wrench – the foreman winds up a wide swing that knocks you back. After the swing he is open: strike then.' },
  luski: { pl: 'Łuski – strażnik stroszy łuski (aura na nim) i od przodu odbija ciosy, kolce ranią; zajdź z boku albo poczekaj. Potem wypad z włócznią. Lód zbija łuski.', en: 'Scales – the guard bristles his scales (a haze on him) and bounces blows from the front, the spikes hurt; go round or wait. Then he lunges with a spear. Frost breaks the scales.' },
  harpun: { pl: 'Harpun – harpunnik napina sprężynę harpuna, zanim strzeli; harpun leci szybko i wąsko w miejsce, gdzie stoisz. Ruszaj się w bok.', en: 'Harpoon – the harpooner winds his harpoon’s spring before he shoots; it flies fast and narrow to where you stand. Move sideways.' },
  mul: { pl: 'Muł – mułowy kajman nurkuje w ziemię jak w rzekę; bąble zdradzają, gdzie płynie. Wynurza się pod tobą i zostawia spowalniający muł.', en: 'Mud – the mud caiman dives into the ground as into a river; bubbles show where it swims. It surfaces under you and leaves slowing mud.' },
  stary: { pl: 'Stary Kajman – unosi ogon (aura), zamiata szeroko i odrzuca; łuska odbija ciosy od przodu, raz syczy na strażników, ranny wpada w szał. Mróz i piorun bolą go najbardziej.', en: 'The Old Caiman – he lifts his tail (a haze on him), sweeps wide and knocks you back; his scales bounce blows from the front, once he hisses for his guards, and wounded he goes berserk. Frost and lightning hurt him most.' },
  noz: { pl: 'Nóż i pięść – zabijaka pochyla się przed wypadem z nożem (odsuń się w bok); z bliska bierze zamach pięścią, która odrzuca.', en: 'Knife and fist – the brawler crouches before he lunges with a knife (step aside); up close he winds up a punch that knocks you back.' },
  rewolwer: { pl: 'Parowy pistolet – rewolwerowiec unosi pistolet, z lufy bucha para; kula leci szybko w miejsce, gdzie stoisz. Ruszaj się.', en: 'Steam pistol – the gunslinger raises his pistol and steam puffs from the barrel; the bullet flies fast to where you stand. Keep moving.' },
  dynamit: { pl: 'Dynamit – dynamitard odpala lont (iskry na nim), laska leci w twoje miejsce i wybucha; zostają płomienie, które parzą. Odejdź – broń lodu je gasi.', en: 'Dynamite – the dynamiter lights a fuse (sparks on him); the stick flies to where you stand and blows up, leaving flames that burn. Step away – a frost weapon puts them out.' },
  herszt: { pl: 'Herszt w cylindrze – unosi laskę (aura), bije szeroko; z parowego płaszcza bucha para, raz gwiżdże na zabijaków, ranny wpada w szał. Mróz go spowalnia.', en: 'The top-hat boss – he raises his cane (a haze on him) and strikes wide; steam bursts from his coat, once he whistles for his brawlers, and wounded he goes berserk. Frost slows him.' },
  wodz: { pl: 'Młot wodza – unosi młot (aura), bije szeroko i odrzuca; raz trąbi na wartę, a ranny wpada w szał. Piorun przechodzi przez mosiądz.', en: 'The chieftain’s hammer – he raises it (a haze on him), strikes wide and knocks you back; once he horns for the guard, and wounded he goes berserk. Lightning gets through brass.' },
  skrzynia: { pl: 'Mimikra – udaje skrzynię. Zdradza ją jeden ząb w szparze wieka – uderz pierwsza, a trafisz krytycznie.', en: 'Mimicry – poses as a chest. One tooth in the lid gap gives it away – strike first for a critical hit.' },
};

export interface KartaKsiegi {
  /** Rodzaje wroga liczone do tej karty (pierwszy = główny wygląd). */
  rodzaje: string[];
  /** Elity rodziny (odznaka za pokonanie). */
  elity: string[];
  nazwa: () => string;
  rola: Rola;
  sztuczka?: () => string;
  region: { pl: string; en: string };
  trop: { pl: string; en: string };
  lup: () => string;
  /** Nowość etapu 2a (podkreślona w Księdze). */
  nowy?: boolean;
}

const t = (o: { pl: string; en: string }) => tx(o.pl, o.en);

/** Karty Księgi stworów (Kufer). Kolejność = kolejność w Księdze. */
export const KSIEGA: KartaKsiegi[] = [
  { rodzaje: ['szczur'], elity: ['szczurzy_krol'], nazwa: () => tx('Szczur kanałowy', 'Sewer rat'), rola: 'RO', sztuczka: () => t(SZTUCZKA.kradziez), nowy: true,
    region: { pl: 'piwnice, kanały i zapasy w miastach Europy', en: 'cellars, sewers and stores in European towns' },
    trop: { pl: 'nadgryzione worki, drobne odchody, szelest za kratą', en: 'gnawed sacks, droppings, rustling behind a grate' },
    lup: () => tx('szczurzy ząb · Król: splątane ogony', 'rat tooth · King: tangled tails') },
  { rodzaje: ['szczurzy_krol'], elity: [], nazwa: () => tx('Szczurzy Król', 'Rat King'), rola: 'SZ', sztuczka: () => t(SZTUCZKA.podzial), nowy: true,
    region: { pl: 'gniazda w głębokich piwnicach i kanałach', en: 'nests in deep cellars and sewers' },
    trop: { pl: 'kłąb ogonów w kącie, piski z kilku gardeł naraz', en: 'a knot of tails in a corner, squeaks from several throats at once' },
    lup: () => tx('splątane ogony Króla, szczurze zęby', 'tangled tails of the King, rat teeth') },
  { rodzaje: ['kopacz'], elity: ['stary_kopacz'], nazwa: () => tx('Kopacz', 'Digger'), rola: 'WY', sztuczka: () => t(SZTUCZKA.kaluza), nowy: true,
    region: { pl: 'komórki, piwnice, pola i stare kopalnie', en: 'sheds, cellars, fields and old mines' },
    trop: { pl: 'świeże kopce i linia grudek ziemi', en: 'fresh mounds and a line of soil clumps' },
    lup: () => tx('twardy pazur, czasem ruda albo węgiel · stary: złoty pazur', 'hard claw, sometimes ore or coal · old one: golden claw') },
  { rodzaje: ['stary_kopacz'], elity: [], nazwa: () => tx('Stary kopacz', 'Old digger'), rola: 'WY', sztuczka: () => t(SZTUCZKA.mimikra), nowy: true,
    region: { pl: 'nory kopaczy, głębokie piwnice i kopalnie', en: 'digger burrows, deep cellars and mines' },
    trop: { pl: 'kopiec, który stoi tam, gdzie wczoraj go nie było', en: 'a mound that was not there yesterday' },
    lup: () => tx('złoty pazur kopacza, ruda żelaza', 'golden digger claw, iron ore') },
  { rodzaje: ['pajak'], elity: ['tkaczka'], nazwa: () => bezPajakow() ? tx('Przędziuch', 'Yarnling') : tx('Pająk piwniczny', 'Cellar spider'), rola: 'ZA',
    sztuczka: () => t(bezPajakow() ? SZTUCZKA.siecB : SZTUCZKA.siec), nowy: true,
    region: { pl: 'strychy, krypty, jaskinie i gęsty las', en: 'attics, crypts, caves and thick forest' },
    trop: { get pl() { return bezPajakow() ? 'nitki włóczki na klamkach i w kątach' : 'pajęczyny w przejściach, oplecione muchy'; }, get en() { return bezPajakow() ? 'strands of yarn on handles and in corners' : 'webs across passages, wrapped flies'; } },
    lup: () => bezPajakow() ? tx('włóczka · wielki: złoty motek', 'yarn · great one: golden skein') : tx('nić pajęcza · tkaczka: jedwab', 'spider silk · weaver: silk cloth') },
  { rodzaje: ['tkaczka'], elity: [], nazwa: () => bezPajakow() ? tx('Wielki Przędziuch', 'Great Yarnling') : tx('Duża tkaczka', 'Great weaver'), rola: 'ZA', sztuczka: () => t(SZTUCZKA.szal), nowy: true,
    region: { pl: 'jaskinie, ciemne strychy, głąb leśnych łowisk', en: 'caves, dark attics, deep forest hunting grounds' },
    trop: { get pl() { return bezPajakow() ? 'całe przejście zasnute kolorową włóczką' : 'całe przejście zasnute grubą siecią'; }, get en() { return bezPajakow() ? 'a whole passage wrapped in coloured yarn' : 'a whole passage wrapped in a thick web'; } },
    lup: () => bezPajakow() ? tx('złoty motek, włóczka', 'golden skein, yarn') : tx('jedwab tkaczki, nić pajęcza', 'weaver silk, spider silk') },
  // ---- Fala A (etap 2b) ----
  { rodzaje: ['kominiarz'], elity: [], nazwa: () => tx('Kominiarz', 'Sootling'), rola: 'DY', sztuczka: () => t(SZTUCZKA.sadza), nowy: true,
    region: { pl: 'kominy, kotłownie i strychy miast', en: 'chimneys, boiler rooms and town attics' },
    trop: { pl: 'czarne odciski łapek wokół pieca, ciepła sadza', en: 'black paw prints round a stove, warm soot' },
    lup: () => tx('sadza', 'soot') },
  { rodzaje: ['rdzawiec'], elity: [], nazwa: () => tx('Rdzawiec', 'Rustbeetle'), rola: 'RO', sztuczka: () => t(SZTUCZKA.rdza), nowy: true,
    region: { pl: 'garaże, złomowiska i zaplecza warsztatów', en: 'garages, scrapyards and workshop yards' },
    trop: { pl: 'rude plamy na betonie, ponadgryzane blachy', en: 'rusty stains on concrete, nibbled sheet metal' },
    lup: () => tx('rdzawy pancerzyk', 'rusty shell') },
  { rodzaje: ['zebatkowy_zuk'], elity: ['nakrecany_taran'], nazwa: () => tx('Zębatkowy żuk', 'Cogbeetle'), rola: 'TA', sztuczka: () => t(SZTUCZKA.pancerz), nowy: true,
    region: { pl: 'piwnice i zaplecza, gdzie chochliki składają kradziony metal', en: 'cellars and yards where imps put stolen metal together' },
    trop: { pl: 'cykanie sprężyny i rozsypane śrubki', en: 'a spring ticking and scattered screws' },
    lup: () => tx('zębatki · Nakręcany Taran: sprężyna', 'cogs · Wind-up Ram: mainspring') },
  { rodzaje: ['nakrecany_taran'], elity: [], nazwa: () => tx('Nakręcany Taran', 'Wind-up Ram'), rola: 'TA', sztuczka: () => t(SZTUCZKA.szal), nowy: true,
    region: { pl: 'głębokie piwnice zajętych domów', en: 'deep cellars of taken houses' },
    trop: { pl: 'wielki kluczyk sterczący z grzbietu', en: 'a huge key sticking out of its back' },
    lup: () => tx('sprężyna, zębatki', 'mainspring, cogs') },
  { rodzaje: ['gacek'], elity: [], nazwa: () => tx('Gacek strychowy', 'Attic bat'), rola: 'RO', sztuczka: () => t(SZTUCZKA.kurz), nowy: true,
    region: { pl: 'strychy, wieże i krypty; nocą nad ulicami', en: 'attics, towers and crypts; over streets at night' },
    trop: { pl: 'piski pod dachem, kurz osypujący się z belek', en: 'squeaks under the roof, dust falling from beams' },
    lup: () => tx('błona skrzydła', 'wing membrane') },
  { rodzaje: ['dachowiec'], elity: [], nazwa: () => tx('Dachowiec', 'Alley cat'), rola: 'ZA', sztuczka: () => t(SZTUCZKA.kot), nowy: true,
    region: { pl: 'murki, podwórka i parki – nocą', en: 'walls, yards and parks – at night' },
    trop: { pl: 'świecące oczy na murku, przewrócony kosz', en: 'glowing eyes on a wall, a knocked-over bin' },
    lup: () => tx('koci wąs', 'cat whisker') },
  { rodzaje: ['rurowy_golem'], elity: [], nazwa: () => tx('Rurowy golem', 'Pipe golem'), rola: 'TA', sztuczka: () => t(SZTUCZKA.para), nowy: true,
    region: { pl: 'kotłownie, hale i warsztaty – rzadko', en: 'boiler rooms, halls and workshops – rarely' },
    trop: { pl: 'syk zaworów i mokre ściany od pary', en: 'hissing valves and walls wet with steam' },
    lup: () => tx('mosiężny zawór', 'brass valve') },
  { rodzaje: ['skrzyniak'], elity: [], nazwa: () => tx('Skrzyniak', 'Chestbiter'), rola: 'ZA', sztuczka: () => t(SZTUCZKA.skrzynia), nowy: true,
    region: { pl: 'tylko głębsze piwnice i lochy', en: 'only deeper cellars and dungeons' },
    trop: { pl: 'skrzynia, której nikt tu nie stawiał – i jeden ząb', en: 'a chest nobody put here – and one tooth' },
    lup: () => tx('ząb skrzyniaka i lepszy łup niż ze zwykłej skrzyni', 'chestbiter tooth and better loot than a plain chest') },
  // ---- Dzicz i woda (etap 3a) ----
  { rodzaje: ['starsza_driada'], elity: [], nazwa: () => tx('Starsza driada', 'Elder dryad'), rola: 'DY', sztuczka: () => `${t(SZTUCZKA.korzenie)} ${t(SZTUCZKA.wezwanie)}`, nowy: true,
    region: { pl: 'matecznik obozu driad, w głębi starego lasu', en: 'the heart of a dryad camp, deep in old forest' },
    trop: { pl: 'żywy płot z gałęzi i szałasy między drzewami', en: 'a living fence of branches and huts among the trees' },
    lup: () => tx('żywica, drewno, czasem mikstura', 'resin, wood, sometimes a potion') },
  { rodzaje: ['debowiec'], elity: ['stary_debowiec'], nazwa: () => tx('Dębowiec', 'Oakguard'), rola: 'TA', sztuczka: () => t(SZTUCZKA.odrzut), nowy: true,
    region: { pl: 'obozy driad i głąb leśnych łowisk', en: 'dryad camps and deep forest hunting grounds' },
    trop: { pl: 'pień, który rano stał gdzie indziej', en: 'a trunk that stood somewhere else this morning' },
    lup: () => tx('twarda kora, drewno · stary: serce dębu', 'hard bark, wood · old one: oak heart') },
  { rodzaje: ['pniak'], elity: [], nazwa: () => tx('Pniak', 'Stumpling'), rola: 'DO', nowy: true,
    region: { pl: 'obozy driad, wyręby i skraje lasu', en: 'dryad camps, clearings and forest edges' },
    trop: { pl: 'pieniek, którego wczoraj tu nie było – i świeże dziurki po korzeniach', en: 'a stump that was not here yesterday – and fresh root holes' },
    lup: () => tx('drewno, czasem kora albo żywica', 'wood, sometimes bark or resin') },
  { rodzaje: ['niedzwiedz'], elity: ['stary_niedzwiedz'], nazwa: () => tx('Niedźwiedź', 'Bear'), rola: 'TA', sztuczka: () => t(SZTUCZKA.odrzut), nowy: true,
    region: { pl: 'gawry w lasach Europy, Bałkanów, północy i Azji', en: 'dens in the forests of Europe, the Balkans, the north and Asia' },
    trop: { pl: 'odciski łap i drzewo podrapane pazurami', en: 'paw prints and a tree raked by claws' },
    lup: () => tx('skóra, pazury · stary: kieł', 'hide, claws · old one: fang') },
  { rodzaje: ['bagniak'], elity: ['szeroki_bagniak'], nazwa: () => tx('Bagniak', 'Bogling'), rola: 'WY', sztuczka: () => t(SZTUCZKA.bable), nowy: true,
    region: { pl: 'bagna, groble i mokre brzegi', en: 'swamps, dykes and wet banks' },
    trop: { pl: 'bąble na płyciźnie i mokre ślady na kępie', en: 'bubbles in the shallows and wet prints on a tussock' },
    lup: () => tx('skóra bagniaka · szeroki: perła bagna', 'bogling skin · broad one: bog pearl') },
  { rodzaje: ['szeroki_bagniak'], elity: [], nazwa: () => tx('Szeroki bagniak', 'Broad bogling'), rola: 'WY', sztuczka: () => t(SZTUCZKA.wezwanie), nowy: true,
    region: { pl: 'serce bagna, przy grobli', en: 'the heart of a swamp, by the dyke' },
    trop: { pl: 'liść grzybienia, który pływa pod prąd', en: 'a water-lily leaf drifting against the current' },
    lup: () => tx('perła bagna, skóra bagniaka', 'bog pearl, bogling skin') },
  { rodzaje: ['dzik'], elity: [], nazwa: () => tx('Dzik', 'Boar'), rola: 'SZ', sztuczka: () => t(SZTUCZKA.dzik), nowy: true,
    region: { pl: 'miedze, zarośla i skraje pól', en: 'field edges, thickets and the rims of farmland' },
    trop: { pl: 'zryta ziemia widoczna od ścieżki', en: 'rooted-up earth you can see from the path' },
    lup: () => tx('kieł dzika', 'boar tusk') },
  { rodzaje: ['piaskowy_szczypiec'], elity: ['duzy_szczypiec'], nazwa: () => tx('Piaskowy szczypiec', 'Sand pincer'), rola: 'WY', sztuczka: () => t(SZTUCZKA.piasek), nowy: true,
    region: { pl: 'suche łowiska, pustkowia i piaski', en: 'dry hunting grounds, wastelands and sands' },
    trop: { pl: 'linia ruchu pod piaskiem, dwa ślady szczypiec', en: 'a line moving under the sand, two pincer marks' },
    lup: () => tx('karapaks · duży: szczypce', 'carapace · great one: pincers') },
  // ---- Fala B (etap 3b) ----
  { rodzaje: ['gekon_cierniowy'], elity: [], nazwa: () => tx('Gekon cierniowy', 'Thorn gecko'), rola: 'ZA', sztuczka: () => t(SZTUCZKA.gekon), nowy: true,
    region: { pl: 'rumowiska, ciepłe mury i suche skały', en: 'rubble, warm walls and dry rocks' },
    trop: { pl: 'zrzucona skórka między kamieniami', en: 'a shed skin between stones' },
    lup: () => tx('kolce', 'spines') },
  { rodzaje: ['jezozwierz'], elity: [], nazwa: () => tx('Jeżozwierz kolczasty', 'Spiny porcupine'), rola: 'SZ', sztuczka: () => t(SZTUCZKA.kolce), nowy: true,
    region: { pl: 'suche skraje lasu i skalne zarośla w ciepłych regionach', en: 'dry forest edges and rocky scrub in warm regions' },
    trop: { pl: 'luźne kolce przy norze', en: 'loose quills by a burrow' },
    lup: () => tx('kolce', 'quills') },
  { rodzaje: ['kamiennik'], elity: [], nazwa: () => tx('Kamiennik', 'Stoneling'), rola: 'TA', sztuczka: () => t(SZTUCZKA.glaz), nowy: true,
    region: { pl: 'rumowiska i górskie szlaki', en: 'rubble fields and mountain trails' },
    trop: { pl: 'kamyki sypiące się z głazu, choć nie wieje', en: 'pebbles trickling off a boulder with no wind' },
    lup: () => tx('rdzeń kamiennika, ruda żelaza', 'stoneling core, iron ore') },
  { rodzaje: ['kozica'], elity: [], nazwa: () => tx('Kozica skalna', 'Rock chamois'), rola: 'SZ', sztuczka: () => t(SZTUCZKA.tupniecie), nowy: true,
    region: { pl: 'górskie zbocza i rumosz', en: 'mountain slopes and scree' },
    trop: { pl: 'tupnięcie i stukot kopyt na skale', en: 'a stamp and hooves clattering on rock' },
    lup: () => tx('róg kozicy', 'chamois horn') },
  { rodzaje: ['szpon_stepowy'], elity: [], nazwa: () => tx('Szpon stepowy', 'Steppe talon'), rola: 'ZA', sztuczka: () => t(SZTUCZKA.luk), nowy: true,
    region: { pl: 'trawy i suche zarośla w ciepłych regionach', en: 'grasses and dry scrub in warm regions' },
    trop: { pl: 'trawa, która kładzie się łukiem', en: 'grass bending in an arc' },
    lup: () => tx('pazur szpona', 'talon claw') },
  { rodzaje: ['sep'], elity: [], nazwa: () => tx('Sęp szaropióry', 'Grey vulture'), rola: 'DO', sztuczka: () => t(SZTUCZKA.nurek), nowy: true,
    region: { pl: 'otwarte suche tereny i trawy', en: 'open dry land and grassland' },
    trop: { pl: 'pióra i kości na żerowisku', en: 'feathers and bones at a feeding spot' },
    lup: () => tx('pióra sępa', 'vulture feathers') },
  { rodzaje: ['sniezny_wilk'], elity: [], nazwa: () => tx('Śnieżny wilk', 'Snow wolf'), rola: 'DO', sztuczka: () => t(SZTUCZKA.snieg), nowy: true,
    region: { pl: 'chłodne lasy, gdy leży śnieg', en: 'cold forests when snow lies' },
    trop: { pl: 'ślady łap na śniegu i ciemne łaty mignięte między drzewami', en: 'paw prints in snow and dark patches glimpsed between trees' },
    lup: () => tx('śnieżne futro, kły', 'snow pelt, fangs') },
  { rodzaje: ['waz_pnaczowy'], elity: [], nazwa: () => tx('Wąż pnączowy', 'Vine snake'), rola: 'SZ', sztuczka: () => t(SZTUCZKA.pnacze), nowy: true,
    region: { pl: 'wilgotne, ciepłe lasy i zarośla', en: 'warm, humid forests and thickets' },
    trop: { pl: 'zrzucona skóra w krzakach', en: 'a shed skin in the bushes' },
    lup: () => tx('wężowa skóra', 'snake skin') },
  { rodzaje: ['malpolud'], elity: ['stary_malpolud'], nazwa: () => tx('Małpolud', 'Apefolk warrior'), rola: 'DO', sztuczka: () => `${t(SZTUCZKA.maczuga)} ${t(SZTUCZKA.wodzMalp)}`, nowy: true,
    region: { pl: 'dżungle Ameryki Południowej i Środkowej, Azji i Oceanii', en: 'jungles of South and Central America, Asia and Oceania' },
    trop: { pl: 'chaty z liści, totem i stosy kokosów między drzewami', en: 'leaf huts, a totem and piles of coconuts among the trees' },
    lup: () => tx('złoto, drewno · wódz: kły, czasem mikstura', 'gold, wood · chief: fangs, sometimes a potion') },
  { rodzaje: ['malpolud_miotacz'], elity: [], nazwa: () => tx('Miotacz kokosów', 'Coconut thrower'), rola: 'DY', sztuczka: () => t(SZTUCZKA.kokos), nowy: true,
    region: { pl: 'wioski małpoludów w dżungli', en: 'apefolk villages in the jungle' },
    trop: { pl: 'rozłupane kokosy na ścieżce', en: 'split coconuts on the path' },
    lup: () => tx('złoto, owoce', 'gold, fruit') },
  { rodzaje: ['chupacabra'], elity: ['stara_chupacabra'], nazwa: () => tx('Chupacabra', 'Chupacabra'), rola: 'ZA', sztuczka: () => t(SZTUCZKA.chupa), nowy: true,
    region: { pl: 'dżungle obu Ameryk', en: 'jungles of the Americas' },
    trop: { pl: 'ogryzione kości i wygniecione legowisko', en: 'gnawed bones and a flattened den' },
    lup: () => tx('kły · matka: pazur', 'fangs · matriarch: talon') },
  { rodzaje: ['trzcinowy_lowca'], elity: [], nazwa: () => tx('Trzcinowy łowca', 'Reed stalker'), rola: 'WY', sztuczka: () => t(SZTUCZKA.trzcina), nowy: true,
    region: { pl: 'brzegi rzek i ciepłe mokradła', en: 'river banks and warm wetlands' },
    trop: { pl: 'fale na spokojnej wodzie i połamana trzcina', en: 'ripples on still water and broken reeds' },
    lup: () => tx('łuska trzcinowa', 'reed scale') },
  { rodzaje: ['krab_brzegowy'], elity: [], nazwa: () => tx('Krab brzegowy', 'Shore crab'), rola: 'DO', sztuczka: () => t(SZTUCZKA.krab), nowy: true,
    region: { pl: 'morskie wybrzeże', en: 'sea coasts' },
    trop: { pl: 'dwa ślady szczypiec na piasku', en: 'two pincer marks in the sand' },
    lup: () => tx('skorupa kraba', 'crab shell') },
  { rodzaje: ['szronowy_upior'], elity: [], nazwa: () => tx('Szronowy upiór', 'Frost wraith'), rola: 'TA', sztuczka: () => t(SZTUCZKA.szron), nowy: true,
    region: { pl: 'zimne ruiny i krypty – na północy albo zimą', en: 'cold ruins and crypts – in the north or in winter' },
    trop: { pl: 'szron wokół szczeliny', en: 'frost round a crack' },
    lup: () => tx('szronowy kryształ', 'frost crystal') },
  { rodzaje: ['goracznik'], elity: [], nazwa: () => tx('Gorącznik', 'Heatling'), rola: 'DY', sztuczka: () => t(SZTUCZKA.goraco), nowy: true,
    region: { pl: 'ciepłe szczeliny głęboko w jaskiniach i kopalniach', en: 'warm cracks deep in caves and mines' },
    trop: { pl: 'drżące powietrze nad szczeliną', en: 'shimmering air above a crack' },
    lup: () => tx('żarzący się węgielek', 'glowing ember') },
  { rodzaje: ['krasnolud_wartownik'], elity: ['krasnolud_majster', 'krasnolud_wodz'], nazwa: () => tx('Krasnolud z Klanu Żarowych Trybów', 'Dwarf of the Glowcog Clan'), rola: 'DO', sztuczka: () => t(SZTUCZKA.tarcza) + ' ' + t(SZTUCZKA.klucz) + ' ' + t(SZTUCZKA.wodz), nowy: true,
    region: { pl: 'forty osadnicze na odludziu – mur wokół wsi, ciepłe maszyny w środku', en: 'settlement forts in the wilds – a wall round a village, warm machines inside' },
    trop: { pl: 'dym z pieców nad dachami, mosiężne proporce na murze', en: 'stove smoke over the roofs, brass pennants on the wall' },
    lup: () => tx('złoto, zębatki, sprężyny; wódz – żarowy tryb', 'gold, cogs, springs; the chieftain – a glowing cog') },
  { rodzaje: ['kajman_straznik'], elity: ['kajman_mulowy', 'kajman_stary'], nazwa: () => tx('Kajman z Kajmaniego Bractwa', 'Caiman of the Caiman Brotherhood'), rola: 'DO', sztuczka: () => t(SZTUCZKA.luski) + ' ' + t(SZTUCZKA.mul) + ' ' + t(SZTUCZKA.stary), nowy: true,
    region: { pl: 'forty osadnicze Brazylii i Amazonii – palisada z pni palm, łodzie w szopie', en: 'settlement forts of Brazil and the Amazon – a palm-trunk palisade, boats in a shed' },
    trop: { pl: 'ślady pazurów i wleczonego ogona w błocie przy bramie', en: 'claw prints and a dragged tail in the mud by the gate' },
    lup: () => tx('złoto, łuski i zęby; Stary Kajman – złoty kieł', 'gold, scales and teeth; the Old Caiman – a golden fang') },
  { rodzaje: ['kajman_harpunnik'], elity: [], nazwa: () => tx('Kajmani harpunnik', 'Caiman harpooner'), rola: 'DY', sztuczka: () => t(SZTUCZKA.harpun), nowy: true,
    region: { pl: 'bramy i szopy łodzi fortów Kajmanów', en: 'gates and boat sheds of the Caimans’ forts' },
    trop: { pl: 'harpuny wbite w pale palisady', en: 'harpoons stuck in the palisade posts' },
    lup: () => tx('zęby kajmana, strzały, złoto', 'caiman teeth, arrows, gold') },
  { rodzaje: ['rabus_zabijaka'], elity: ['rabus_dynamitard', 'rabus_herszt'], nazwa: () => tx('Parowy Rabuś z Doliny', 'Steam Robber of the Valley'), rola: 'DO', sztuczka: () => t(SZTUCZKA.noz) + ' ' + t(SZTUCZKA.dynamit) + ' ' + t(SZTUCZKA.herszt), nowy: true,
    region: { pl: 'forty osadnicze Ameryki Północnej – palisada z bali, drezyna parowa w środku', en: 'settlement forts of North America – a log palisade, a steam handcar inside' },
    trop: { pl: 'ślady podkutych butów i nadpalone lonty przy bramie', en: 'hobnailed boot prints and burnt fuses by the gate' },
    lup: () => tx('złoto, lonty; herszt – parowa ostroga', 'gold, fuses; the boss – a steam spur') },
  { rodzaje: ['rabus_rewolwerowiec'], elity: [], nazwa: () => tx('Rewolwerowiec z Doliny', 'Valley gunslinger'), rola: 'DY', sztuczka: () => t(SZTUCZKA.rewolwer), nowy: true,
    region: { pl: 'bramy i drezyny fortów Rabusiów', en: 'gates and handcars of the Robbers’ forts' },
    trop: { pl: 'mosiężne łuski w piachu', en: 'brass casings in the sand' },
    lup: () => tx('naboje, łuski, złoto', 'bullets, casings, gold') },
  { rodzaje: ['krasnolud_kusznik'], elity: [], nazwa: () => tx('Krasnoludzki kusznik', 'Dwarf crossbowman'), rola: 'DY', sztuczka: () => t(SZTUCZKA.belt), nowy: true,
    region: { pl: 'bramy i maszynownie fortów', en: 'fort gates and machine houses' },
    trop: { pl: 'zgubione bełty przy bramie', en: 'stray bolts by the gate' },
    lup: () => tx('bełty, złoto', 'bolts, gold') },
  { rodzaje: ['borowy'], elity: [], nazwa: () => tx('Borowy (legenda)', 'Borowy, the Forest Keeper (legend)'), rola: 'TA', sztuczka: () => t(SZTUCZKA.borowy), nowy: true,
    region: { pl: 'matecznik w dużym lesie (Polska)', en: 'a glade deep in a big forest (Poland)' },
    trop: { pl: 'pocięte gałązki i węzeł z łyka', en: 'cut twigs and a knot of bast' },
    lup: () => tx('gałązka Borowego', 'Borowy’s twig') },
  { rodzaje: ['baba_wodna'], elity: [], nazwa: () => tx('Baba Wodna (legenda)', 'Water Hag (legend)'), rola: 'DY', sztuczka: () => t(SZTUCZKA.babaWodna), nowy: true,
    region: { pl: 'brzeg rzeki lub jeziora (Polska), częściej w deszczu', en: 'a river or lake bank (Poland), more often in rain' },
    trop: { pl: 'mokre ślady bosych stóp i płótno na trzcinie', en: 'wet bare footprints and linen on the reeds' },
    lup: () => tx('płótno Baby Wodnej', 'the Water Hag’s linen') },
  { rodzaje: ['poludnica'], elity: [], nazwa: () => tx('Południca (legenda)', 'Noon Witch (legend)'), rola: 'SZ', sztuczka: () => t(SZTUCZKA.poludnica), nowy: true,
    region: { pl: 'pole w upalne południe, powyżej 25 °C (Polska)', en: 'a field at a hot noon, above 25 °C (Poland)' },
    trop: { pl: 'wydeptany krąg w zbożu, wianek z maków', en: 'a trodden ring in the crop, a poppy wreath' },
    lup: () => tx('sierp Południcy', 'the Noon Witch’s sickle') },
  { rodzaje: ['licho'], elity: [], nazwa: () => tx('Licho (legenda)', 'Licho, the Ill Luck (legend)'), rola: 'ZA', sztuczka: () => t(SZTUCZKA.licho), nowy: true,
    region: { pl: 'zarośla i skraje wsi, nocą (Polska)', en: 'thickets and village edges, at night (Poland)' },
    trop: { pl: 'rozsypana sól, czarne pióro', en: 'spilled salt, a black feather' },
    lup: () => tx('oko Licha', 'Licho’s eye') },
  { rodzaje: ['glut'], elity: ['wielki_glut'], nazwa: () => tx('Chochlik', 'Imp'), rola: 'DY',
    region: { pl: 'miasta, parki i zajęte domy', en: 'towns, parks and taken houses' },
    trop: { pl: 'chichot i brzęk kradzionego metalu', en: 'giggling and the clink of stolen metal' },
    lup: () => tx('złoto, czasem drobny sprzęt', 'gold, sometimes small gear') },
  { rodzaje: ['bandyta'], elity: ['herszt', 'wielki_herszt'], nazwa: () => tx('Bandyta', 'Bandit'), rola: 'DO',
    region: { pl: 'zaplecza, kryjówki i obozy na całym świecie', en: 'backyards, hideouts and camps all over the world' },
    trop: { pl: 'odciski butów i skrzynie z łupem', en: 'boot prints and crates of loot' },
    lup: () => tx('złoto, strzały, rzadko broń dwuręczna lub kamień na sznurku · herszt zawsze zostawia sprzęt', 'gold, arrows, rarely a two-handed weapon or a stone on a string · bosses always drop gear') },
  { rodzaje: ['wilk'], elity: [], nazwa: () => tx('Wilk', 'Wolf'), rola: 'DO',
    region: { pl: 'lasy, pola i łąki Europy', en: 'forests, fields and meadows of Europe' },
    trop: { pl: 'łapy w błocie, wycie o zmierzchu', en: 'paw prints in mud, howling at dusk' },
    lup: () => tx('kły', 'fangs') },
  { rodzaje: ['warg'], elity: [], nazwa: () => tx('Warg', 'Warg'), rola: 'DO',
    region: { pl: 'głąb łowisk, z dala od zabudowy', en: 'deep in hunting grounds, far from houses' },
    trop: { pl: 'głębokie ślady i połamane krzaki', en: 'deep tracks and broken shrubs' },
    lup: () => tx('kły, czasem mikstura', 'fangs, sometimes a potion') },
  { rodzaje: ['driada'], elity: ['starsza_driada'], nazwa: () => tx('Driada', 'Dryad'), rola: 'DY',
    region: { pl: 'stare lasy i obozy driad', en: 'old forests and dryad camps' }, trop: { pl: 'kwiaty w zimie, ruszające się korzenie', en: 'flowers in winter, roots that move' },
    lup: () => tx('żywica, owoce, drewno', 'resin, fruit, wood') },
  { rodzaje: ['szkielet'], elity: ['upior'], nazwa: () => tx('Szkielet', 'Skeleton'), rola: 'DO',
    region: { pl: 'krypty i stare cmentarze', en: 'crypts and old graveyards' }, trop: { pl: 'stukot kości w ciemności', en: 'bones clattering in the dark' },
    lup: () => tx('złoto, strzały, rzadko kościany hełm lub zbroja · upiór zawsze zostawia sprzęt', 'gold, arrows, rarely a bone helm or armour · wraiths always drop gear') },
  { rodzaje: ['zombie'], elity: [], nazwa: () => tx('Zombiak', 'Zombie'), rola: 'DO',
    region: { pl: 'brzegi wód i krypty', en: 'riverbanks and crypts' }, trop: { pl: 'mokre ślady stóp', en: 'wet footprints' },
    lup: () => tx('złoto', 'gold') },
  { rodzaje: ['duch'], elity: [], nazwa: () => tx('Duch cmentarny', 'Graveyard ghost'), rola: 'DO',
    region: { pl: 'cmentarze nocą', en: 'graveyards at night' }, trop: { pl: 'chłód i szept między nagrobkami', en: 'a chill and whispers between graves' },
    lup: () => tx('złoto, mikstura', 'gold, a potion') },
  { rodzaje: ['blob'], elity: ['wodnik'], nazwa: () => tx('Wodny blob', 'Water blob'), rola: 'RO',
    region: { pl: 'ulice w deszczu', en: 'streets in the rain' }, trop: { pl: 'kałuże, które pełzną', en: 'puddles that crawl' },
    lup: () => tx('nic – rozpływa się', 'nothing – it melts') },
  { rodzaje: ['koziol'], elity: [], nazwa: () => tx('Mosiężny Kozioł', 'Brass Goat'), rola: 'BO',
    region: { pl: 'rdzenie łowisk i jaskinie', en: 'hunting ground cores and caves' }, trop: { pl: 'stukot kopyt o kamień i para', en: 'hooves on stone and steam' },
    lup: () => tx('kły, mikstury, rzadko diament', 'fangs, potions, rarely a diamond') },
];

/** Karta, do której liczy się ten rodzaj wroga. */
export function kartaRodzaju(rodzaj: string): KartaKsiegi | undefined {
  return KSIEGA.find((k) => k.rodzaje.includes(rodzaj));
}

// ============================================================================
//  Pora dnia i pogoda (etap 3b, atlas s. 23–24). Decyzja właściciela (pytanie 3): noc zostaje przy wartościach
//  z TEST (SpotkaniaNocne dokłada towarzyszy wilkom i bandytom) – tu NIE ma mnożnika liczebności, zmienia się
//  tylko skład nowej grupy. Grupa, którą gracz widzi albo z którą walczy, zostaje taka, jak się zaczęła (skład
//  liczony w chwili powstania grupy); łup nie resetuje się przy zmianie pogody. WARTOŚCI DO TESTU.
// ============================================================================

export const POGODA_LOWISK = {
  /** Noc: sępy nie latają po ciemku (zamiast nich szpon stepowy), zmarznięte gekony chowają się (zamiast nich szczypce). */
  noc: { sep: 'szpon_stepowy', gekon_cierniowy: 'piaskowy_szczypiec' } as Record<string, string>,
  /** Deszcz / ulewa / burza przy wodzie: taka część zwykłych członków grupy to wodne bańki (≈ 2× waga blobów). */
  deszczBloby: 0.5,
  /** Śnieg leży (cm) w chłodnym regionie: taka część świeżych watah to śnieżne wilki. */
  snieg: { odCm: 1, szansa: 0.5, regiony: ['polnoc', 'umiarkowany', 'balkany', 'azja'] as string[] },
};

export interface WarunkiGrupy {
  noc: boolean;
  /** Pada deszcz (deszcz/ulewa/burza). */
  deszcz: boolean;
  sniegCm: number;
  region: string;
  /** Woda w pobliżu grupy (profil miejsca). */
  woda: boolean;
  /** Rdzeń łowiska: elity i bossowie zostają bez zmian. */
  rdzen: boolean;
}

/** Skład nowej grupy po porze dnia i pogodzie – ta sama liczba stworów (bez nakładania mnożników nocy). */
export function skladWgPogody(kinds: string[], w: WarunkiGrupy, r: () => number): string[] {
  const P = POGODA_LOWISK;
  let out = kinds.slice();
  if (w.noc) out = out.map((k) => P.noc[k] ?? k);
  if (!w.rdzen && w.sniegCm >= P.snieg.odCm && P.snieg.regiony.includes(w.region) && out.includes('wilk') && r() < P.snieg.szansa)
    out = out.map((k) => (k === 'wilk' ? 'sniezny_wilk' : k));
  if (!w.rdzen && w.deszcz && w.woda)
    out = out.map((k, i) => (i > 0 && r() < P.deszczBloby ? 'blob' : k));
  return out;
}

/** Komunikaty przy wejściu na łowisko zależne od pory i pogody (atlas: „na dojściu słychać wycie”, „w mgle słychać z bliska”). */
export const POGODA_TEKSTY = {
  get noc() { return tx('🌙 Noc nad łowiskiem – z głębi słychać wycie.', '🌙 Night over the hunting ground – howling from deep inside.'); },
  get mgla() { return tx('🌫 Mgła. Słychać je z bliska, zanim je zobaczysz.', '🌫 Fog. You hear them close before you see them.'); },
  get deszcz() { return tx('🌧 Deszcz – przy wodzie wyłażą wodne bańki.', '🌧 Rain – water blobs crawl out by the water.'); },
  get snieg() { return tx('❄ Na śniegu widać ślady – jasne wilki z ciemnymi łatami.', '❄ Tracks in the snow – pale wolves with dark patches.'); },
};

// ============================================================================
//  Trop okazowy (etap 3b, atlas s. 14 i 19: „Wejdź na zwykłe łowisko albo wybierz trop okazowy”). Przy części
//  łowisk na skraju widać wielkie świeże ślady. AKCJA: wybór „zwykłe łowisko” albo „trop okazowy”. Trop prowadzi
//  łukiem wokół łowiska (nie przez rdzeń) do miejsca dalej niż zwykłe grupy, gdzie czeka okaz – największa sztuka
//  tutejszego gatunku. Pokonany okaz zapisuje się po kluczu miejsca na dziś (session.daily) – jutro nowy trop.
// ============================================================================
export const OKAZ = {
  /** Część łowisk (nie parkowych) z tropem okazowym – stałe ziarno miejsca. */
  szansa: 0.45,
  /** Okaz: życie i siła razy tyle, rysunek ×powiekszenie, EXP i złoto razy `nagroda`, dodatkowe losowania trofeów. */
  hp: 2.5, sila: 1.4, powiekszenie: 1.6, nagroda: 3, trofea: 2,
  /** Ślady: start na skraju (× promień łowiska), znaki łukiem, finał poza łowiskiem. */
  startR: 1.08, sladR: [0.95, 1.0, 1.08] as number[], sladKat: [0.8, 1.6, 2.4] as number[], finalR: 1.3,
  /** Ile metrów od znaku liczy się „doszedłeś”; od jakiej odległości widać ślady; kiedy okaz znika (bez walki). */
  dojscieM: 8, widacM: 140, okazZnikaM: 220,
};

export const OKAZ_TEKSTY = {
  get nazwa() { return tx('Wielkie ślady', 'Huge tracks'); },
  get akcja() { return tx('Zbadaj', 'Inspect'); },
  get podpowiedz() { return tx('🐾 Przy skraju łowiska świeże, wielkie ślady. Podejdź i zbadaj (AKCJA).', '🐾 Fresh, huge tracks at the edge of the hunting ground. Walk up and inspect (ACT).'); },
  get tytul() { return tx('🐾 Trop okazowy', '🐾 Trophy trail'); },
  pytanie(stwor: string) { return tx(`Ślady są dwa razy większe niż zwykle – to ${stwor}, ale wyjątkowo duży okaz. Trop prowadzi łukiem wokół łowiska i dalej niż zwykłe grupy. Taki okaz bije mocniej, ale daje dużo więcej.\n\nIdziesz tropem czy zostajesz przy zwykłym łowisku?`, `The tracks are twice the usual size – a ${stwor}, but an exceptional specimen. The trail curves round the hunting ground and further out than the usual packs. Such a specimen hits harder but pays far more.\n\nFollow the trail or stay with the ordinary hunt?`); },
  get idz() { return tx('🐾 Idę tropem okazowym', '🐾 Follow the trophy trail'); },
  get zostan() { return tx('Zostaję przy zwykłym łowisku', 'Stay with the ordinary hunt'); },
  get dalej() { return tx('🐾 Trop prowadzi dalej…', '🐾 The trail goes on…'); },
  get blisko() { return tx('⚠ Ślady urywają się – okaz jest tuż przed tobą!', '⚠ The tracks end – the specimen is right ahead!'); },
  get pokonany() { return tx('🏆 Okaz pokonany! Trofea i nagroda razy trzy.', '🏆 Specimen defeated! Trophies and a triple reward.'); },
  get dzisJuz() { return tx('Dzisiejszy okaz z tego łowiska już padł. Jutro będzie nowy trop.', 'Today\'s specimen from this hunting ground is already down. A new trail tomorrow.'); },
  get cel() { return tx('Trop okazowy', 'Trophy trail'); },
  get prefiks() { return tx('Okaz · ', 'Trophy · '); },
};

/** Dżungla: część świata, w której żyją małpoludy (obie Ameryki, Azja, Oceania) i chupacabry (legenda obu Ameryk). W Afryce ani jednych, ani drugich. */
export const mieszkancyDzungli = (lon: number) => ({ malpoludy: lon < -30 || lon > 60, chupacabry: lon < -30 && lon > -170 });
