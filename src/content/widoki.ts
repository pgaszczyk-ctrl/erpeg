// Kadry „Popatrz” cudów świata (gen/widokTerenu.ts). Trzy składniki: prawdziwa rzeźba (public/widoki/<id>.bin, punkty widokowe
// scripts/widoki/miejsca.json), bryły stojące w widoku i całe panoramy (public/widoki/rys, gen/motywy.ts i gen/tla.ts).
// Miejsce bez wpisu dobiera kadr, ziemię pod nogami i rośliny samo. Podgląd: scripts/podglad-panoramy.ts.
import type { KadrWidoku } from '../gen/widokTerenu';
import MIEJSCA from '../../scripts/widoki/miejsca.json';

/** Wysokość brył w ułamku wysokości kadru; rysunek powstaje od razu w tej wielkości (scripts/widoki/wypal-rysunki.ts). */
export const WYSOKOSCI: Record<string, number> = {
  piramidy: 0.52, tajmahal: 0.62, eiffel: 0.86, goldengate: 0.42, wolnosci: 0.74, chrystusrio: 0.66, opera: 0.44, stonehenge: 0.56, moai: 0.42, petra: 0.92, machupicchu: 0.56, koloseum: 0.52, akropol: 0.5,
  angkor: 0.5, chichenitza: 0.62, tikal: 0.66, teotihuacan: 0.44, hagiasophia: 0.6, sagrada: 0.84, neuschwanstein: 0.78, montsaintmichel: 0.6, malbork: 0.52, fushimi: 0.98, borobudur: 0.62, bagan: 0.62, lalibela: 0.78,
  abusimbel: 0.8, persepolis: 0.56, wielkimur: 0.8, wioskaHallstatt: 0.36, kosciolBled: 0.24,
  delicatearch: 0.66, prebischtor: 0.72, bastei: 0.74, trolltunga: 0.74, preikestolen: 0.86, waverock: 0.62, grobla: 0.64, pamukkale: 0.8, oldmanstorr: 0.66, apostolowie: 0.6, etretat: 0.62, durdledoor: 0.52, reynisfjara: 0.46,
  wrak: 0.3, ponta: 0.6, bixby: 0.6, zolw: 0.5, ansesource: 0.62, railay: 0.76, fundy: 0.62, bialapustynia: 0.66, rekaPustyni: 0.6, goraLodowa: 0.44, szamanka: 0.5, uros: 0.4, pnie: 0.6, baobaby: 0.78, mittens: 0.48, trecimeW: 0.62, tortole: 0.5,
};

const wnetrze = (tlo: string, grunt: KadrWidoku['grunt'] = 'gola', reszta: KadrWidoku = {}): KadrWidoku => ({ tlo, grunt, rosliny: [], ...reszta });
const plasko = (tlo: string, reszta: KadrWidoku = {}): KadrWidoku => ({ tlo, plaskie: true, grunt: 'gola', rosliny: [], ...reszta });

export const WIDOKI: Record<string, KadrWidoku> = {
  // Góry
  matterhorn: { snieg: 3300 }, montblanc: { snieg: 3000 }, eiger: { snieg: 2900 }, trecime: { motywy: [{ id: 'trecimeW', dol: 0.16 }], snieg: 9999 }, elbrus: { snieg: 3700 }, ararat: { snieg: 4300 }, oldmanstorr: { motywy: [{ id: 'oldmanstorr', dol: 0.2 }] },
  fudzi: { rosliny: ['wisnia', 'wisnia', 'sosna'], gesto: 6, snieg: 3050 }, aoraki: { snieg: 2300 }, aconcagua: { snieg: 5200 }, denali: { snieg: 2100, mgla: 90 }, annapurna: { snieg: 5000 },
  huangshan: { iglice: { m: 90, co: 70, od: 400, las: true }, rosliny: ['sosna', 'pinia'], gesto: 6 }, fitzroy: { snieg: 2100 }, torresdelpaine: { snieg: 2400 },
  // Wulkany
  kilimandzaro: { snieg: 5350, mgla: 110, rosliny: ['akacja', 'akacja', 'krzak'], gesto: 6 }, etna: { dym: { ile: 0.9 }, snieg: 3150 }, stromboli: { dym: { lawa: true }, morze: true }, wezuwiusz: { morze: true },
  bromo: { dym: { ile: 1 } }, ijen: { woda: '#5fd0c4', dym: { ile: 0.6, kolor: '#f0ecc0', e: -0.05 } }, krakatau: { dym: { ile: 1.2, lawa: true }, morze: true }, mayon: { dym: { ile: 0.6 } },
  aso: { dym: { ile: 0.8 } }, kilauea: { dym: { ile: 1, lawa: true, e: -0.03 } }, crater: { woda: '#1c4fb0' }, cotopaxi: { snieg: 4900, dym: { ile: 0.4 } }, villarrica: { snieg: 1750, dym: { ile: 0.6, lawa: true } },
  pacaya: { dym: { ile: 0.9, lawa: true } }, ertaale: plasko('darwaza', { dym: { ile: 1.2, lawa: true, e: -0.14 } }), nyiragongo: { dym: { ile: 1.4, lawa: true, e: -0.25 } }, santorini: { morze: true }, tongariro: { woda: '#35b59a' },
  // Kaniony
  kolorado: { warstwy: 60 }, antelope: wnetrze('antelope'), horseshoe: { warstwy: 24, dol: -1 }, bryce: { warstwy: 14, iglice: { m: 34, co: 13, od: 90 } }, zion: { warstwy: 70 }, colca: { warstwy: 90, dol: -0.6 }, vikos: { dol: -0.6 }, skokitygrysa: { dol: -0.55 }, samaria: { dol: -0.4 }, cobre: { warstwy: 80, dol: -0.6 }, todra: wnetrze('todra'),
  fishriver: { warstwy: 40 }, blyde: { warstwy: 50, motywy: [{ id: 'tortole', dol: 0.16 }] }, verdon: { dol: -0.62, woda: '#2fb3a6' }, tara: { dol: -0.62, woda: '#2f9f94' }, szaryn: { warstwy: 12, iglice: { m: 22, co: 22, od: 80 } }, wadimudzib: { warstwy: 40, dol: -0.5 }, kingscanyon: { warstwy: 20, dol: -0.6 },
  // Skały
  monumentvalley: { motywy: [{ id: 'mittens', dol: 0.1 }], grunt: 'gola' }, delicatearch: { motywy: [{ id: 'delicatearch', dol: 0.25 }], grunt: 'gola' }, thewave: wnetrze('thewave'), kapadocja: { warstwy: 14, iglice: { m: 26, co: 26, od: 70 } },
  pamukkale: { motywy: [{ id: 'pamukkale', dol: 0.27 }] }, meteory: { iglice: { m: 130, co: 170, od: 260 }, warstwy: 40 }, grobla: { motywy: [{ id: 'grobla', dol: 0.26 }], morze: true, grunt: 'gola' }, prebischtor: { motywy: [{ id: 'prebischtor', dol: 0.24 }] }, bastei: { motywy: [{ id: 'bastei', dol: 0.24 }] },
  szczeliniec: { iglice: { m: 26, co: 24, od: 60 }, warstwy: 8 }, preikestolen: { motywy: [{ id: 'preikestolen', a: -9, dol: 0.3 }], woda: '#23708a' }, trolltunga: { motywy: [{ id: 'trolltunga', a: -8, dol: 0.3 }], woda: '#2a6f92' },
  zhangjiajie: { iglice: { m: 190, co: 90, od: 260, las: true }, warstwy: 26 }, danxia: { warstwy: 18, barwa: 1.5 }, vinicunca: { warstwy: 22, barwa: 1.6 }, shilin: { iglice: { m: 24, co: 11, od: 60 } }, tsingy: { iglice: { m: 60, co: 16, od: 60 } },
  waverock: { motywy: [{ id: 'waverock', dol: 0.27 }] }, richat: plasko('richat'),
  // Jaskinie
  wieliczka: wnetrze('wieliczka'), postojna: wnetrze('postojna'), szkocjan: wnetrze('szkocjan'), macocha: wnetrze('macocha', 'laka'), eisriesenwelt: wnetrze('eisriesenwelt', 'lod'), sondoong: wnetrze('sondoong', 'laka'), waitomo: wnetrze('waitomo'), mammoth: wnetrze('mammoth'),
  carlsbad: wnetrze('carlsbad'), ikkil: wnetrze('ikkil'), batu: wnetrze('batu', 'bruk'), reedflute: wnetrze('reedflute'),
  // Gejzery i gorące źródła
  oldfaithful: { gejzery: [{ h: 0.62 }], grunt: 'gola' }, prismatic: plasko('prismatic'), strokkur: { gejzery: [{ h: 0.5, co: 4600 }], grunt: 'gola' }, blekitnalaguna: plasko('blekitna'), waiotapu: plasko('waiotapu', { gejzery: [{ h: 0.1, dol: 0.02, a: -8 }, { h: 0.1, dol: 0, a: 12, faza: 0.5 }] }),
  tatio: { gejzery: [{ h: 0.3 }, { h: 0.2, a: -19, faza: 0.4, dol: 0.14 }, { h: 0.24, a: 17, faza: 0.7, dol: 0.16 }, { h: 0.12, a: -33, dol: 0.12, faza: 0.2 }], grunt: 'gola' }, beppu: { gejzery: [{ h: 0.24, dol: 0.16 }, { h: 0.18, a: -16, faza: 0.4, dol: 0.14 }, { h: 0.2, a: 18, faza: 0.6, dol: 0.14 }], woda: '#d8603a' },
  dallol: plasko('dallol', { gejzery: [{ h: 0.08, dol: 0.04, a: 14 }] }), dolinagejzerow: { gejzery: [{ h: 0.4 }, { h: 0.22, a: -18, faza: 0.5 }, { h: 0.2, a: 20, faza: 0.3 }] }, rotorua: { gejzery: [{ h: 0.56, a: 4 }, { h: 0.26, a: -8, faza: 0.1 }], grunt: 'gola' },
  // Jeziora i mokradła
  morskieoko: { rosliny: ['swierk', 'swierk', 'jalowiec'], gesto: 9 }, moraine: { woda: '#27a9c9', snieg: 2900 }, louise: { woda: '#4fb7c4', snieg: 2700 }, bled: { woda: '#2c8fa6', motywy: [{ id: 'kosciolBled', dol: 0.12, odbicie: true }] }, uyuni: { zalane: true, woda: '#8fb9d8', grunt: 'gola' },
  hallstatt: { motywy: [{ id: 'wioskaHallstatt', a: -5, dol: 0.14, odbicie: true }] }, bajkal: { motywy: [{ id: 'szamanka', dol: 0.18, odbicie: true }], zalane: true, woda: '#2a7aa0' }, titicaca: { motywy: [{ id: 'uros', dol: 0.2, odbicie: true }], zalane: true, woda: '#2f6fae' }, kaindy: { motywy: [{ id: 'pnie', dol: 0.22, odbicie: true }], zalane: true, woda: '#2fa59a' },
  natron: { woda: '#b8504e', zalane: true }, hillier: { woda: '#e88fae' }, jiuzhaigou: { woda: '#1fa0b8' }, martwe: { woda: '#2f8fa8', zalane: true },
  // Lód i północ
  geiranger: { woda: '#1f6f86', snieg: 1350 }, milford: { snieg: 1500 }, lofoty: { morze: true }, nordkapp: { morze: true }, jokulsarlon: { motywy: [{ id: 'goraLodowa', dol: 0.18, odbicie: true }], zalane: true, woda: '#3f93ad' }, ilulissat: { motywy: [{ id: 'goraLodowa', dol: 0.18, odbicie: true }], zalane: true, woda: '#1f5f86' },
  // Pustynie
  bialapustynia: { motywy: [{ id: 'bialapustynia', dol: 0.26 }], grunt: 'gola' }, atakama: { motywy: [{ id: 'rekaPustyni', dol: 0.24 }], grunt: 'gola' }, darwaza: plasko('darwaza'), pinnacles: { iglice: { m: 3.4, co: 5, od: 14 }, dz: 3 },
  // Wybrzeża
  moher: { morze: true, warstwy: 30 }, halong: { morze: true, woda: '#2f8f88' }, dover: { morze: true }, caboroca: { morze: true }, napali: { morze: true }, borabora: { woda: '#27b0bd' }, kreta: { woda: '#3cc0c0' }, ushuaia: { morze: true, snieg: 900 },
  apostolowie: { motywy: [{ id: 'apostolowie', dol: 0.24 }], morze: true, zalane: true }, etretat: { motywy: [{ id: 'etretat', dol: 0.22, odbicie: true }], morze: true, zalane: true, woda: '#3f8fa8' }, durdledoor: { motywy: [{ id: 'durdledoor', dol: 0.2, odbicie: true }], morze: true, zalane: true, woda: '#2f93a8' }, reynisfjara: { motywy: [{ id: 'reynisfjara', dol: 0.14, odbicie: true }], morze: true, zalane: true, grunt: 'gola' },
  navagio: { motywy: [{ id: 'wrak', dol: 0.24 }], woda: '#2fb0d0' }, ponta: { motywy: [{ id: 'ponta', dol: 0.23, odbicie: true }], morze: true, zalane: true, woda: '#2fa3ab' }, bigsur: { motywy: [{ id: 'bixby', dol: 0.24 }], morze: true, zalane: true }, galapagos: { motywy: [{ id: 'zolw', dol: 0.27 }] },
  ansesource: { motywy: [{ id: 'ansesource', dol: 0.24 }], morze: true, zalane: true, woda: '#35b8bf' }, railay: { motywy: [{ id: 'railay', dol: 0.26 }], morze: true, zalane: true, woda: '#35ada6' }, fundy: { motywy: [{ id: 'fundy', dol: 0.24 }], morze: true, zalane: true, woda: '#6f8f95' },
  // Lasy i drzewa
  sekwoje: wnetrze('sekwoje', 'laka'), redwood: wnetrze('redwood', 'laka'), arashiyama: wnetrze('arashiyama', 'laka'), bialowieza: wnetrze('bialowieza', 'laka'), krzywylas: wnetrze('krzywylas', 'laka'), monteverde: wnetrze('monteverde', 'laka'), yakushima: wnetrze('yakushima', 'laka'), darkhedges: wnetrze('darkhedges', 'laka'),
  daintree: wnetrze('daintree', 'laka'), bwindi: wnetrze('bwindi', 'laka'), baobaby: { motywy: [{ id: 'baobaby', dol: 0.26 }], grunt: 'gola' }, manaus: plasko('manaus', { grunt: 'trawa', rosliny: ['palma', 'krzak_lisc'], gesto: 4 }),
  // Dzieła ludzi
  piramidy: { motywy: [{ id: 'piramidy', dol: 0.24 }], grunt: 'gola' }, machupicchu: { motywy: [{ id: 'machupicchu', dol: 0.26 }] }, petra: { motywy: [{ id: 'petra', dol: 0.27 }], grunt: 'gola' }, tajmahal: { motywy: [{ id: 'tajmahal', dol: 0.2, odbicie: true }] }, wielkimur: { motywy: [{ id: 'wielkimur', dol: 0.26 }] },
  angkor: { motywy: [{ id: 'angkor', dol: 0.18, odbicie: true }], zalane: true, woda: '#5f8a86' }, chichenitza: { motywy: [{ id: 'chichenitza', dol: 0.24 }] }, tikal: { motywy: [{ id: 'tikal', dol: 0.26 }] }, teotihuacan: { motywy: [{ id: 'teotihuacan', dol: 0.2 }] }, moai: { motywy: [{ id: 'moai', dol: 0.2 }] }, stonehenge: { motywy: [{ id: 'stonehenge', dol: 0.25 }] },
  koloseum: { motywy: [{ id: 'koloseum', dol: 0.24 }], grunt: 'bruk' }, akropol: { motywy: [{ id: 'akropol', dol: 0.22 }] }, eiffel: { motywy: [{ id: 'eiffel', dol: 0.22 }] }, sagrada: { motywy: [{ id: 'sagrada', dol: 0.24 }], grunt: 'park' }, neuschwanstein: { motywy: [{ id: 'neuschwanstein', dol: 0.26 }] }, montsaintmichel: { motywy: [{ id: 'montsaintmichel', dol: 0.16, odbicie: true }], zalane: true, woda: '#7f9fa8' },
  malbork: { motywy: [{ id: 'malbork', dol: 0.17, odbicie: true }], zalane: true, woda: '#4f7f8a' }, hagiasophia: { motywy: [{ id: 'hagiasophia', dol: 0.23 }], grunt: 'park' }, goldengate: { motywy: [{ id: 'goldengate', dol: 0.15 }], morze: true }, wolnosci: { motywy: [{ id: 'wolnosci', dol: 0.18, odbicie: true }], morze: true, zalane: true }, chrystusrio: { motywy: [{ id: 'chrystusrio', a: -13, dol: 0.25 }], morze: true },
  nazca: plasko('nazca'), fushimi: wnetrzeZBryly('fushimi'), borobudur: { motywy: [{ id: 'borobudur', dol: 0.25 }] }, bagan: { motywy: [{ id: 'bagan', dol: 0.26 }] }, opera: { motywy: [{ id: 'opera', dol: 0.18, odbicie: true }], morze: true, zalane: true }, lalibela: { motywy: [{ id: 'lalibela', dol: 0.29 }], grunt: 'gola' }, abusimbel: { motywy: [{ id: 'abusimbel', dol: 0.25 }], grunt: 'gola' }, persepolis: { motywy: [{ id: 'persepolis', dol: 0.24 }], grunt: 'gola' },
};
/** Bryła wypełniająca cały kadr na tle terenu. */
function wnetrzeZBryly(id: string): KadrWidoku { return { motywy: [{ id, dol: 0.3 }], grunt: 'laka' }; }

/** Miejsca, w których prawdziwa rzeźba jest tłem; wnętrza i las jej nie potrzebują. */
export const maTeren = (id: string) => id in MIEJSCA && !(WIDOKI[id]?.tlo && !WIDOKI[id].plaskie);
/** Rysunki potrzebne do kadru (public/widoki/rys/<nazwa>.bin). */
export const rysunkiWidoku = (k: KadrWidoku) => [...new Set([...(k.tlo ? [k.tlo] : []), ...(k.motywy ?? []).map((m) => m.id)])];
/** Wszystkie miejsca z widokiem poza wielkimi wodospadami (te rysuje gen/widokWodospadu.ts). */
export const WIDOKI_TERENU: ReadonlySet<string> = new Set([...Object.keys(MIEJSCA), ...Object.keys(WIDOKI)]);
