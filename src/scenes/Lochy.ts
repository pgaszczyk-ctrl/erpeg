import { mapaZKlucza, wlasciciel } from '../map/sektory';
import {terrain,firmament} from '../astral/art';
import {biomes,WIDTH_M,plan as crystalPlan} from '../astral/cave';
import { stan, oznacz } from '../balans/pamiec';
import { klucz } from '../balans/rozliczenie';
// Lochy (content/lochy.ts, src/loch/): na powierzchni – kamienne zejścia na cmentarzach i za co drugą świątynią
// (`LochyWejscia`), pod ziemią – rysunek labiryntu, pochodnie, schody w górę, skrzynia i potwory po komnatach
// (`LochWnetrze`). Samo przejście między mapami i walka robi GameScene (jak przy przejściu Lublin ↔ mapa świata).
import { bezPajakow } from '../ustawieniaGracza';
import { OBSADA } from '../content/bestiariusz';
import Phaser from 'phaser';
import { przyDuzymCudzie } from '../content/cudaWTerenie';
import { punktPamieci } from '../content/miejscaPamieci';
import { PX_PER_M, type CityMap } from '../map/CityMap';
import { rng } from '../rng';
import { GLEBIA, GLEBIA_TEKSTY, DEKOR_LOCHU, LOCH, LOCHY, LOCH_TEKSTY, POZIOMY_LOCHU, PUKANIE, UKRYTY_POZIOM, balansPietra, jaskiniowy, DOM, DOM_FRAKCJE, type RodzajLochu } from '../content/lochy';
import { JASKINIE, KOPALNIE_STALE, SKALE, ZYLY, ZYLY_TEKSTY, regionZloz, type SkalaLochu, type Surowiec } from '../content/kopalnie';
import { tr, tx } from '../i18n';
import { BERSERKER } from '../content/gangi';
import { stylRegionu } from '../content/styleRegionow';
import { poraRoku } from '../content/poryRoku';
import { KLATEK_ZEJSCIA, obrazZejscia, plotnoKurzu, plotnoPoswiaty, type ObrazZejscia } from '../loch/zejscieObraz';
import { KATY_PIKSELOWE } from '../gen/budynki';
import { kapniecie, pukanie } from '../sfx';
import { hashLochu, podloga, type PlanLochu } from '../loch/plan';
import type { RodzajWroga } from '../content/fabula';
import { pasekWyjsciaZLochu } from '../ui/lochWyjscie';
import type { Frakcja } from '../content/przejete';
import { murFortu, pomostMuru, T_MURU } from '../forty/mur';
import { FRAKCJE } from '../content/przejete';
import { cechyDomu } from '../loch/dom';
import { obrazJaskini } from '../loch/jaskiniaObraz';
import type { Building } from '../map/CityMap';

import { TEKSTY_WEJSC, type Podziemie } from '../balans/wejscia';
import { malujWode, meblePodziemia, ozdobaPodziemia, wylotKanalu } from '../loch/podziemiaObraz';
import { malujRzut, type KoloryRzutu } from '../loch/rzut';
import { wygladRzutu } from '../loch/rzutStyle';
import { obrazOtworu, snopSwiatla, type Obraz } from '../loch/otwory';

const M = PX_PER_M;
/** Rysunek lochu: tyle pikseli płótna na piksel mapy (jak postacie – piksel świata to pół piksela mapy). */
const D = 2;

/** Zejścia rysowane kodem w pikselach świata (src/loch/zejscieObraz.ts): skala 1/2, zaczepione na progu. */
const SKALA_ZEJSCIA = 1 / D;
const OBRAZY_ZEJSC = new Map<string, ObrazZejscia>();
const OBRAZY_JASKIN = new Map<string, ReturnType<typeof obrazJaskini>>();
/** Texture of one entrance look (kind × one of the 8 pixel angles × which side is the front), made once per page. */
function teksturaZejscia(scene: Phaser.Scene, rodzaj: RodzajLochu, kat: number, przod: 1 | -1): { key: string; o: ObrazZejscia } {
  const key = `loch-zejscie-${rodzaj}-${kat}-${przod > 0 ? 'p' : 'l'}`;
  let o = OBRAZY_ZEJSC.get(key);
  if (!o) { o = obrazZejscia(rodzaj, kat, przod); OBRAZY_ZEJSC.set(key, o); }
  if (!scene.textures.exists(key)) {
    const t = scene.textures.addCanvas(key, o.canvas);
    t?.setFilter(Phaser.Textures.FilterMode.NEAREST);
    for (let k = 0; k < KLATEK_ZEJSCIA; k++) t?.add(k, 0, k * o.w, 0, o.w, o.h);
  }
  return { key, o };
}

/** Lines that set an entrance's angle (roads and paths; not water, rails or boundaries). */
const LINIE_KIERUNKU = /^(major|medium|minor|service|pedestrian|path|footway|track|steps|cycleway|residential|living_street)$/;

// ============================================================================ powierzchnia

export interface WejscieLochu {
  kanal?: number;
  podziemie?: Podziemie;
  /** Schodzi się z drużyną; `mapa` = podziemie, w którym już ktoś jest. */
  druzyna?: import('../party/jama').Zejscie & { mapa?: string };
  sala?: import('../kampania/gra/komora').Sala;
  /** Stałe id (mapa + cmentarz/świątynia). */
  id: string;
  rodzaj: RodzajLochu;
  x: number;
  y: number;
  seed: number;
  /** Nazwa miejsca (świątynia) – do podpisu. */
  przy?: string;
  /** Turned like the nearest wall or road: index in KATY_PIKSELOWE and the side the front faces (set when first shown). */
  kat?: number;
  przod?: 1 | -1;
  /** A mission stage's own entrance (Etap typ 'loch'): which mission and stage, the dungeon's name and guardian. */
  misja?: { id: string; etap: number; nazwa?: string; straznik?: RodzajWroga };
  /** Caves and mines: size (content/kopalnie.ts) and a fixed mine's own name. */
  skala?: SkalaLochu;
  nazwa?: string;
  /** Zajęty dom (src/przejete.ts): wejście to drzwi budynku; wnętrze z jego obrysu (src/loch/dom.ts). */
  dom?: { frakcja: Frakcja; pieter: number; piwnica: boolean; klasa: number; rings: number[][]; drzwi: { x: number; y: number }; adres?: string };
  /** Mur fortu (etap 6): poziom chodnika obronnego, nie wnętrze domu. */
  mur?: boolean;
}

function poleRing(r: number[]) {
  let s = 0;
  for (let i = 0; i < r.length; i += 2) {
    const j = (i + 2) % r.length;
    s += r[i] * r[j + 1] - r[j] * r[i + 1];
  }
  return Math.abs(s) / 2;
}

/** Tekstury zejść, pochodni, skrzyni i światła (rysowane kodem – zastępczo, do zamówienia u grafika). */
function tekstury(scene: Phaser.Scene) {
  const tex = scene.textures;
  const plotno = (key: string, w: number, h: number, f: (c: CanvasRenderingContext2D) => void) => {
    if (tex.exists(key)) return;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const x = c.getContext('2d')!;
    x.imageSmoothingEnabled = false;
    f(x);
    tex.addCanvas(key, c)?.setFilter(Phaser.Textures.FilterMode.NEAREST);
  };
  const ink = '#1e1a24';
  if (!tex.exists('loch-kurz')) {
    const t = tex.addCanvas('loch-kurz', plotnoKurzu());
    t?.setFilter(Phaser.Textures.FilterMode.NEAREST);
    t?.add(0, 0, 0, 0, 10, 8); t?.add(1, 0, 10, 0, 10, 8);
  }
  if (!tex.exists('loch-poswiata')) tex.addCanvas('loch-poswiata', plotnoPoswiaty())?.setFilter(Phaser.Textures.FilterMode.NEAREST);
  // Krypta: kamienna obudowa schodów w dół (od góry), z małym krzyżem na nadprożu.
  plotno('loch-wej-krypta', 36, 30, (c) => {
    c.fillStyle = ink; c.fillRect(2, 4, 32, 25);
    c.fillStyle = '#8d8e92'; c.fillRect(3, 5, 30, 23);
    c.fillStyle = '#6d6f75'; c.fillRect(3, 24, 30, 4);
    c.fillStyle = '#a8a9ad'; c.fillRect(3, 5, 30, 2);
    c.fillStyle = ink; c.fillRect(8, 9, 20, 17);
    for (let i = 0; i < 4; i++) { c.fillStyle = ['#3d3f45', '#2f3036', '#232429', '#18191d'][i]; c.fillRect(9, 10 + i * 4, 18, 3); }
    c.fillStyle = '#0b0b0e'; c.fillRect(9, 22, 18, 3);
    c.fillStyle = ink; c.fillRect(16, 0, 4, 9); c.fillRect(13, 2, 10, 3);
    c.fillStyle = '#b9b5a8'; c.fillRect(17, 1, 2, 7); c.fillRect(14, 3, 8, 1);
    c.fillStyle = '#5c7a42'; c.fillRect(4, 20, 3, 2); c.fillRect(29, 9, 3, 2);
  });
  // Podziemia: odchylone okute drzwiczki przy murze i ciemny otwór.
  plotno('loch-wej-podziemia', 36, 30, (c) => {
    c.fillStyle = ink; c.fillRect(1, 6, 24, 22);
    c.fillStyle = '#7d6a58'; c.fillRect(2, 7, 22, 20);
    c.fillStyle = ink; c.fillRect(5, 10, 16, 15);
    for (let i = 0; i < 3; i++) { c.fillStyle = ['#2e2620', '#211b16', '#15110e'][i]; c.fillRect(6, 11 + i * 5, 14, 4); }
    // Drzwiczki leżą obok, deski + okucia.
    c.fillStyle = ink; c.fillRect(23, 4, 12, 24);
    c.fillStyle = '#7a4c2a'; c.fillRect(24, 5, 10, 22);
    c.fillStyle = '#5e3a20'; c.fillRect(27, 5, 1, 22); c.fillRect(31, 5, 1, 22);
    c.fillStyle = '#4a4a50'; c.fillRect(24, 9, 10, 2); c.fillRect(24, 21, 10, 2);
    c.fillStyle = '#c9a14a'; c.fillRect(32, 15, 2, 2);
  });
  // Jaskinia (siedliska): skalny pagór z czarną szczeliną, mech i kości u wejścia.
  plotno('loch-wej-jaskinia', 44, 34, (c) => {
    const skala = ['#4e4438', '#6b5b48', '#857259', '#9c8668'];
    c.fillStyle = ink; c.beginPath(); c.ellipse(22, 20, 21, 14, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = skala[1]; c.beginPath(); c.ellipse(22, 20, 20, 13, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = skala[2]; c.beginPath(); c.ellipse(19, 16, 15, 9, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = skala[3]; c.fillRect(10, 9, 9, 2); c.fillRect(26, 11, 6, 2);
    c.fillStyle = skala[0]; c.fillRect(32, 22, 8, 3); c.fillRect(4, 24, 6, 3);
    // Szczelina.
    c.fillStyle = ink; c.beginPath(); c.ellipse(22, 25, 10, 8, 0, Math.PI, 0); c.fill(); c.fillRect(12, 25, 20, 5);
    c.fillStyle = '#0b0a09'; c.beginPath(); c.ellipse(22, 25, 8.5, 6.5, 0, Math.PI, 0); c.fill(); c.fillRect(13.5, 25, 17, 4);
    c.fillStyle = '#5c7a42'; c.fillRect(6, 15, 4, 2); c.fillRect(34, 15, 3, 2); c.fillRect(15, 7, 3, 1);
    c.fillStyle = '#d9d2bf'; c.fillRect(31, 30, 4, 1); c.fillRect(33, 29, 1, 3);
  });
  // Wejście do kopalni: sztolnia w skalnym pagórku, drewniane stemple z oczepem, szyny i wózek z rudą.
  plotno('loch-wej-kopalnia', 48, 38, (c) => {
    const skala = ['#4e4438', '#6b5b48', '#857259', '#9c8668'];
    c.fillStyle = ink; c.beginPath(); c.ellipse(24, 20, 23, 15, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = skala[1]; c.beginPath(); c.ellipse(24, 20, 22, 14, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = skala[2]; c.beginPath(); c.ellipse(21, 15, 16, 9, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = skala[3]; c.fillRect(11, 8, 8, 2); c.fillRect(28, 10, 6, 2);
    c.fillStyle = '#5c7a42'; c.fillRect(5, 16, 4, 2); c.fillRect(38, 14, 4, 2);
    // Ciemny otwór sztolni.
    c.fillStyle = ink; c.fillRect(14, 15, 20, 17);
    c.fillStyle = '#0b0a09'; c.fillRect(16, 17, 16, 15);
    // Stemple i oczep.
    c.fillStyle = ink; c.fillRect(13, 14, 4, 19); c.fillRect(31, 14, 4, 19); c.fillRect(11, 12, 26, 4);
    c.fillStyle = '#7a5530'; c.fillRect(14, 15, 2, 17); c.fillRect(32, 15, 2, 17); c.fillRect(12, 13, 24, 2);
    c.fillStyle = '#9a7040'; c.fillRect(14, 15, 1, 17); c.fillRect(12, 13, 24, 1);
    // Szyny wychodzące ze sztolni.
    c.fillStyle = '#6e6258'; c.fillRect(19, 26, 1, 12); c.fillRect(28, 26, 1, 12);
    c.fillStyle = '#5a3a20'; for (let y = 28; y < 38; y += 3) c.fillRect(17, y, 14, 1);
    // Wózek z rudą.
    c.fillStyle = ink; c.fillRect(36, 26, 11, 8);
    c.fillStyle = '#5a5e66'; c.fillRect(37, 27, 9, 6);
    c.fillStyle = '#b5683a'; c.fillRect(38, 25, 7, 3);
    c.fillStyle = '#e09a5a'; c.fillRect(39, 25, 2, 1);
    c.fillStyle = ink; c.fillRect(37, 33, 3, 3); c.fillRect(43, 33, 3, 3);
  });
  // Żyły rudy w licu ściany: bryła skały z błyszczącymi grudkami (żelazo – rdzawe, miedź – zielono-miedziane, węgiel – czarne).
  const ZYLA_KOLORY: Record<Surowiec, [string, string, string]> = {
    ruda_zelaza: ['#8a4a2a', '#c27a44', '#f0b27a'],
    miedz: ['#2f7a5e', '#c8733a', '#7ee0b8'],
    wegiel: ['#151417', '#2c2a30', '#8a8aa0'],
  };
  for (const [sw, [a, b, cc]] of Object.entries(ZYLA_KOLORY)) plotno(`loch-zyla-${sw}`, 20, 14, (c) => {
    const pr = rng(hashLochu(sw));
    c.fillStyle = ink; c.beginPath(); c.ellipse(10, 8, 9.5, 6, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#5a4d40'; c.beginPath(); c.ellipse(10, 8, 8.5, 5, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#6f604f'; c.fillRect(4, 4, 8, 2);
    for (let i = 0; i < 7; i++) {
      const gx = 3 + Math.floor(pr() * 13), gy = 4 + Math.floor(pr() * 7);
      c.fillStyle = ink; c.fillRect(gx - 1, gy - 1, 4, 3);
      c.fillStyle = a; c.fillRect(gx, gy, 3, 2);
      c.fillStyle = b; c.fillRect(gx, gy, 2, 1);
      if (pr() < 0.5) { c.fillStyle = cc; c.fillRect(gx, gy, 1, 1); }
    }
  });
  // Lampa górnicza (w kopalni zamiast pochodni): mosiężna, na haku, z ciepłym płomykiem.
  plotno('loch-lampa', 10, 18, (c) => {
    c.fillStyle = ink; c.fillRect(4, 0, 2, 4); c.fillRect(1, 4, 8, 11);
    c.fillStyle = '#b8862e'; c.fillRect(2, 5, 6, 2); c.fillRect(2, 12, 6, 2);
    c.fillStyle = '#ffd27a'; c.fillRect(3, 7, 4, 5);
    c.fillStyle = '#fff2c0'; c.fillRect(4, 8, 2, 3);
    c.fillStyle = '#7a5a1e'; c.fillRect(3, 14, 4, 2);
  });
  // Schody w górę (w lochu), od góry: stopnie jaśniejące ku wyjściu.
  plotno('loch-schody', 48, 40, (c) => {
    c.fillStyle = ink; c.fillRect(0, 0, 48, 40);
    for (let i = 0; i < 5; i++) {
      const v = 70 + i * 22;
      c.fillStyle = `rgb(${v},${v - 6},${v - 14})`;
      c.fillRect(2, 2 + i * 7, 44, 6);
      c.fillStyle = ink; c.fillRect(2, 8 + i * 7, 44, 1);
    }
    c.fillStyle = '#e8dcbc'; c.fillRect(2, 2, 44, 2);
  });
  // Dom: wąskie, krótkie drewniane schody z poręczą (właściciel: „schody węższe i krótsze – w domach to wygląda nienormalnie”).
  plotno('dom-schody-gora', 14, 16, (c) => {
    c.fillStyle = ink; c.fillRect(0, 0, 14, 16);
    for (let i = 0; i < 4; i++) {
      const v = i * 12;
      c.fillStyle = `rgb(${150 - v},${108 - v},${66 - v})`; c.fillRect(2, 1 + i * 4, 10, 3);
      c.fillStyle = `rgb(${178 - v},${132 - v},${84 - v})`; c.fillRect(2, 1 + i * 4, 10, 1);
    }
    c.fillStyle = '#5a3a20'; c.fillRect(1, 1, 1, 14); c.fillRect(12, 1, 1, 14);
  });
  plotno('dom-schody-dol', 14, 16, (c) => {
    c.fillStyle = ink; c.fillRect(0, 0, 14, 16);
    for (let i = 0; i < 4; i++) {
      const v = 30 + i * 26;
      c.fillStyle = `rgb(${v + 20},${v + 6},${v - 8})`; c.fillRect(2, 1 + i * 4, 10, 3);
      c.fillStyle = `rgba(255,220,170,0.15)`; c.fillRect(2, 3 + i * 4, 10, 1);
    }
    c.fillStyle = '#08060a'; c.fillRect(2, 1, 10, 3);
    c.fillStyle = '#5a3a20'; c.fillRect(1, 1, 1, 14); c.fillRect(12, 1, 1, 14);
  });
  // Dom, parter: drzwi na ulicę w ścianie – deski w ramie, klamka, wycieraczka (zamiast schodów lochu).
  plotno('dom-drzwi', 16, 14, (c) => {
    c.fillStyle = ink; c.fillRect(1, 0, 14, 10);
    c.fillStyle = '#6a4a2c'; c.fillRect(2, 1, 12, 8);
    c.fillStyle = '#7e5a36'; for (let x = 2; x < 14; x += 3) c.fillRect(x, 1, 2, 8);
    c.fillStyle = '#d8b25a'; c.fillRect(11, 5, 1, 1);
    c.fillStyle = '#4a3a2a'; c.fillRect(3, 11, 10, 3);
    c.fillStyle = '#5c4a36'; c.fillRect(4, 12, 8, 1);
  });
  // Etap 5: wyrwa w podłodze piwnicy – postrzępiona czeluść, połamane deski i kamienie, pęknięcia, osypany gruz.
  plotno('loch-wyrwa', 52, 44, (c) => {
    const cx = 26, cy = 23;
    const brzeg = (rx: number, ry: number, szum: number, kolor: string) => {
      c.fillStyle = kolor; c.beginPath();
      for (let i = 0; i <= 28; i++) {
        const a = (i / 28) * Math.PI * 2, w = 1 + szum * Math.sin(i * 2.7 + 1.3) * Math.cos(i * 1.1);
        const x = cx + Math.cos(a) * rx * w, y = cy + Math.sin(a) * ry * w;
        if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
      }
      c.closePath(); c.fill();
    };
    // Pęknięcia od brzegu.
    c.fillStyle = ink;
    for (const [a, l] of [[0.3, 8], [1.9, 7], [2.8, 9], [4.1, 6], [5.3, 8]] as [number, number][]) {
      for (let t = 0; t < l; t++) c.fillRect(Math.round(cx + Math.cos(a) * (16 + t) + Math.sin(t) * 1.2), Math.round(cy + Math.sin(a) * (12 + t * 0.7)), 1, 1);
    }
    brzeg(22, 17, 0.12, '#3a3128');
    brzeg(19, 15, 0.14, '#6b5c48');
    brzeg(17, 13, 0.16, ink);
    brzeg(15, 11, 0.12, '#0b0a0d');
    brzeg(10, 7, 0.1, '#030305');
    // Połamane deski wiszące nad krawędzią.
    c.fillStyle = '#7a5434'; c.fillRect(8, 15, 11, 3); c.fillRect(33, 27, 10, 3);
    c.fillStyle = '#9a6e44'; c.fillRect(8, 15, 11, 1); c.fillRect(33, 27, 10, 1);
    c.fillStyle = ink; c.fillRect(19, 15, 1, 3); c.fillRect(32, 27, 1, 3);
    // Osypany gruz na brzegu.
    for (const [x, y, w] of [[12, 32, 3], [38, 13, 2], [24, 6, 3], [42, 20, 2], [6, 25, 2], [28, 38, 3]] as [number, number, number][]) {
      c.fillStyle = ink; c.fillRect(x - 1, y - 1, w + 2, w + 1);
      c.fillStyle = '#8d8274'; c.fillRect(x, y - 1, w, w);
      c.fillStyle = '#b1a796'; c.fillRect(x, y - 1, w, 1);
    }
    // Korzenie zwisające w czeluść.
    c.fillStyle = '#5a4630'; c.fillRect(22, 12, 1, 6); c.fillRect(23, 17, 1, 3); c.fillRect(31, 13, 1, 4);
  });
  // Etap 5: szyb ze skrótem – drewniana drabina w kamiennym kręgu, prowadząca w górę ku światłu.
  plotno('loch-szyb', 28, 56, (c) => {
    c.fillStyle = ink; c.beginPath(); c.ellipse(14, 46, 13, 8, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#6f6658'; c.beginPath(); c.ellipse(14, 46, 12, 7, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#3a342c'; c.beginPath(); c.ellipse(14, 46, 9, 5, 0, 0, Math.PI * 2); c.fill();
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; c.fillStyle = i % 2 ? '#8a8172' : '#7a7163'; c.fillRect(Math.round(14 + Math.cos(a) * 10.5) - 1, Math.round(46 + Math.sin(a) * 6) - 1, 3, 2); }
    // Drabina: dwie belki i szczeble, wyżej rozjaśniona.
    for (let y = 1; y < 48; y++) {
      const jasno = Math.max(0, 1 - y / 48);
      const r = Math.round(110 + 90 * jasno), g = Math.round(78 + 70 * jasno), b = Math.round(46 + 50 * jasno);
      c.fillStyle = ink; c.fillRect(7, y, 4, 1); c.fillRect(17, y, 4, 1);
      c.fillStyle = `rgb(${r},${g},${b})`; c.fillRect(8, y, 2, 1); c.fillRect(18, y, 2, 1);
    }
    for (let y = 4; y < 46; y += 6) {
      c.fillStyle = ink; c.fillRect(9, y - 1, 10, 3);
      const jasno = Math.max(0, 1 - y / 48);
      c.fillStyle = `rgb(${Math.round(130 + 90 * jasno)},${Math.round(92 + 70 * jasno)},${Math.round(56 + 50 * jasno)})`; c.fillRect(10, y, 8, 1);
    }
  });
  // Schody w dół: stopnie ciemniejące w głąb (czarna czeluść u góry).
  plotno('loch-w-dol', 48, 40, (c) => {
    c.fillStyle = ink; c.fillRect(0, 0, 48, 40);
    for (let i = 0; i < 5; i++) {
      const v = 18 + i * 17;
      c.fillStyle = `rgb(${v},${v - 3},${v - 8})`;
      c.fillRect(3, 3 + i * 7, 42, 6);
      c.fillStyle = ink; c.fillRect(3, 9 + i * 7, 42, 1);
    }
    c.fillStyle = '#050407'; c.fillRect(3, 3, 42, 5);
    c.fillStyle = '#8d877a'; c.fillRect(0, 0, 3, 40); c.fillRect(45, 0, 3, 40);
    c.fillStyle = '#5d584f'; c.fillRect(2, 0, 1, 40); c.fillRect(45, 0, 1, 40);
  });
  // Skrzynia: zamknięta / otwarta.
  plotno('loch-skrzynia', 48, 24, (c) => {
    for (const [ox, otw] of [[0, false], [24, true]] as [number, boolean][]) {
      c.fillStyle = ink; c.fillRect(ox + 1, 6, 22, 17);
      c.fillStyle = '#8a5a2e'; c.fillRect(ox + 2, 11, 20, 11);
      c.fillStyle = '#6b4220'; c.fillRect(ox + 2, 18, 20, 4);
      if (otw) {
        c.fillStyle = '#2a1a0e'; c.fillRect(ox + 2, 7, 20, 5);
        c.fillStyle = '#f2c94c'; c.fillRect(ox + 5, 9, 4, 2); c.fillRect(ox + 12, 8, 5, 3);
        c.fillStyle = ink; c.fillRect(ox + 1, 1, 22, 6);
        c.fillStyle = '#9b6a38'; c.fillRect(ox + 2, 2, 20, 4);
      } else {
        c.fillStyle = '#9b6a38'; c.fillRect(ox + 2, 7, 20, 5);
        c.fillStyle = '#b07a42'; c.fillRect(ox + 2, 7, 20, 1);
      }
      c.fillStyle = '#c9a14a'; c.fillRect(ox + 6, otw ? 2 : 7, 2, otw ? 4 : 15); c.fillRect(ox + 16, otw ? 2 : 7, 2, otw ? 4 : 15);
      c.fillStyle = '#e2c46a'; c.fillRect(ox + 10, 12, 4, 4);
      c.fillStyle = ink; c.fillRect(ox + 11, 13, 2, 2);
    }
  });
  if (tex.exists('loch-skrzynia') && !tex.get('loch-skrzynia').has('z')) {
    tex.get('loch-skrzynia').add('z', 0, 0, 0, 24, 24);
    tex.get('loch-skrzynia').add('o', 0, 24, 0, 24, 24);
  }
  // Pochodnia: uchwyt + płomień (płomień osobno, migocze).
  plotno('loch-pochodnia', 10, 18, (c) => {
    c.fillStyle = ink; c.fillRect(3, 7, 4, 11);
    c.fillStyle = '#6b4a2a'; c.fillRect(4, 8, 2, 9);
    c.fillStyle = '#4a4a50'; c.fillRect(2, 13, 6, 2);
    c.fillStyle = '#ff9a2e'; c.fillRect(3, 2, 4, 6);
    c.fillStyle = '#ffd36a'; c.fillRect(4, 3, 2, 4);
    c.fillStyle = '#fff2c0'; c.fillRect(4, 5, 2, 2);
  });
  // Kinkiet z marmurowej sali (poziom ukryty): mosiężna tarcza i dwie świece (płomień osobno, migocze jak pochodnia).
  plotno('loch-kandelabr', 14, 18, (c) => {
    c.fillStyle = ink; c.fillRect(5, 9, 4, 9); c.fillRect(1, 9, 12, 3);
    c.fillStyle = '#d4af37'; c.fillRect(6, 10, 2, 7); c.fillRect(2, 10, 10, 1);
    c.fillStyle = '#8a6a1e'; c.fillRect(2, 11, 10, 1);
    c.fillStyle = '#f3ecd8'; c.fillRect(2, 5, 2, 5); c.fillRect(10, 5, 2, 5);
    c.fillStyle = '#ff9a2e'; c.fillRect(2, 2, 2, 3); c.fillRect(10, 2, 2, 3);
    c.fillStyle = '#fff2c0'; c.fillRect(2, 3, 1, 1); c.fillRect(10, 3, 1, 1);
  });
  // Kropla wody i plusk (3 klatki rozchodzącego się kółka).
  plotno('loch-kropla', 2, 4, (c) => {
    c.fillStyle = '#9fd0f0'; c.fillRect(0, 1, 2, 3);
    c.fillStyle = '#e6f6ff'; c.fillRect(0, 0, 1, 2);
  });
  plotno('loch-plusk', 42, 8, (c) => {
    for (let k = 0; k < 3; k++) {
      const o = k * 14, rx = 2 + k * 2, ry = 1 + k, a = [0.9, 0.6, 0.3][k];
      c.fillStyle = `rgba(190,225,245,${a})`;
      for (let i = 0; i < 24; i++) {
        const u = (i / 24) * Math.PI * 2;
        c.fillRect(Math.round(o + 7 + Math.cos(u) * rx), Math.round(4 + Math.sin(u) * ry), 1, 1);
      }
      if (k === 0) { c.fillRect(o + 6, 0, 1, 2); c.fillRect(o + 8, 1, 1, 1); }
    }
  });
  if (tex.exists('loch-plusk') && !tex.get('loch-plusk').has('p0')) for (let k = 0; k < 3; k++) tex.get('loch-plusk').add(`p${k}`, 0, k * 14, 0, 14, 8);
  // Miękkie światło (ADD).
  if (!tex.exists('loch-swiatlo')) {
    const S = 128, c = document.createElement('canvas');
    c.width = c.height = S;
    const x = c.getContext('2d')!;
    const g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    g.addColorStop(0, 'rgba(255,190,110,0.9)');
    g.addColorStop(0.35, 'rgba(255,150,70,0.35)');
    g.addColorStop(1, 'rgba(255,120,40,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, S, S);
    tex.addCanvas('loch-swiatlo', c);
  }
}

/** Luźna ściana (ukryte zejście): kawał muru (i podłogi, która kryje schody), 3 klatki – cała, popękana, ledwo się trzyma. */
function teksturaGruzu(scene: Phaser.Scene, mur: HTMLCanvasElement, sx: number, sy: number, seed: number) {
  // Kawałek namalowanego muru z tego miejsca – ściana wygląda jak reszta, zdradza ją tylko rysa.
  const key = 'loch-gruz', W = 48, H = 72;
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const c = document.createElement('canvas');
  c.width = W * 3;
  c.height = H;
  const x = c.getContext('2d')!;
  const r = rng(seed ^ 0x6a09e667);
  for (let k = 0; k < 3; k++) {
    const o = k * W;
    x.drawImage(mur, sx, sy, W, H, o, 0, W, H);
    // Ledwo widoczna rysa (podpowiedź dla uważnych), potem coraz więcej pęknięć i ubytków.
    const rysa = (n: number) => {
      x.fillStyle = 'rgba(8,8,12,0.75)';
      let cx = o + 14 + Math.floor(r() * 20), cy = 9;
      for (let i = 0; i < n; i++) { x.fillRect(cx, cy, 1, 2); cx += Math.round(r() * 2 - 1); cy += 2; if (cy > 38) break; }
    };
    rysa(8);
    if (k >= 1) { rysa(12); rysa(9); x.fillStyle = '#0b0a0d'; x.fillRect(o + 18, 27, 6, 4); }
    if (k >= 2) { rysa(14); rysa(14); x.fillStyle = '#060508'; x.fillRect(o + 8, 20, 7, 5); x.fillRect(o + 28, 33, 9, 5); x.fillRect(o + 22, 16, 5, 3); }
  }
  const t = scene.textures.addCanvas(key, c);
  t?.setFilter(Phaser.Textures.FilterMode.NEAREST);
  for (let k = 0; k < 3; k++) t?.add(k, 0, k * W, 0, W, H);
  return key;
}

/**
 * Zejścia do lochów wokół bohatera: krypty na cmentarzach (≥ LOCH.cmentarzOdM2) i podziemia za co drugą świątynią
 * (strona budynku przeciwna drzwiom). Liczone raz na cmentarz/świątynię, gdy ich kafelki są wczytane.
 */
export class LochyWejscia {
  private znane = new Map<string, WejscieLochu | null>();
  private obrazki = new Map<string, Phaser.GameObjects.GameObject[]>();
  private nastepne = 0;
  /** Per shown entrance: next knock, last knock, doors open (1) and when they last changed. */
  private stan = new Map<string, { nast: number; puk: number; otw: number; zmiana: number }>();
  readonly lista: WejscieLochu[] = [];
  /** Zajęte dziś budynki (MapRenderer.przejecia) i dzień – ich drzwi są wejściami (GameScene ustawia). */
  zajete: () => { b: Building; frakcja: Frakcja }[] = () => [];
  dzien = '';

  constructor(private scene: Phaser.Scene, private city: CityMap) {
    tekstury(scene);
  }

  private cmentarz(a: { id: number; rings: number[][]; x0: number; y0: number; x1: number; y1: number }): WejscieLochu | null {
    if (poleRing(a.rings[0]) / (M * M) < LOCH.cmentarzOdM2) return null;
    const cx = (a.x0 + a.x1) / 2, cy = (a.y0 + a.y1) / 2;
    const ok = (x: number, y: number) => this.city.areaKindsAt(x, y).includes('cemetery') && this.miejsce(x, y);
    const id = `${wlasciciel(this.city, cx, cy).id}:krypta:${a.id}`, seed = hashLochu(id);
    for (let r = 0; r < 200; r += 6) {
      for (let k = 0; k < 12; k++) {
        const t = (k / 12) * Math.PI * 2 + (seed % 7);
        const x = cx + Math.cos(t) * r, y = cy + Math.sin(t) * r;
        if (ok(x, y)) return { id, rodzaj: 'krypta', x, y, seed };
        if (!r) break;
      }
    }
    return null;
  }

  private swiatynia(p: { id: string; name: string; door: { x: number; y: number }; building: { x0: number; y0: number; x1: number; y1: number; rings: number[][] } | null }): WejscieLochu | null {
    const id = `${mapaZKlucza(this.city, p.id)}:podziemia:${p.id}`, seed = hashLochu(id);
    if (!p.building || LOCH.bezKatakumb.test(p.name) || !p.building.rings?.length) return null;
    if (poleRing(p.building.rings[0]) / (M * M) < LOCH.kosciolOdM2) return null;
    const b = p.building;
    const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1 - 20) / 2;
    const a0 = Math.atan2(cy - p.door.y, cx - p.door.x);
    const wejscie = (x: number, y: number): WejscieLochu => ({ id, rodzaj: 'podziemia', x, y, seed, przy: p.name });
    // Najpierw za świątynią (strona przeciwna drzwiom), potem coraz bardziej z boku – aż do frontu; każda duża świątynia
    // ma katakumby (właściciel), więc szukamy miejsca dookoła, a w ostateczności obok drzwi.
    const katy = [0];
    for (let k = 1; k <= 8; k++) katy.push(k * 0.39, -k * 0.39);
    for (const da of katy) {
      const dx = Math.cos(a0 + da), dy = Math.sin(a0 + da);
      // Ze środka na zewnątrz budynku, potem kilka metrów dalej.
      let d = 0;
      while (d < 400 && this.city.buildingAt(cx + dx * d, cy + dy * d)) d += 2;
      for (let e = 3 * M; e < 40 * M; e += 2 * M) {
        const x = cx + dx * (d + e), y = cy + dy * (d + e);
        if (this.miejsce(x, y)) return wejscie(x, y);
      }
    }
    for (let r = 4 * M; r < 30 * M; r += 3 * M) for (let k = 0; k < 12; k++) {
      const x = p.door.x + Math.cos((k / 12) * Math.PI * 2) * r, y = p.door.y + Math.sin((k / 12) * Math.PI * 2) * r;
      if (this.miejsce(x, y)) return wejscie(x, y);
    }
    return null;
  }

  /** Room for the entrance and for the hero standing by it (owner's test: a hatch squeezed between the cathedral and its
   * neighbour left no room for him – the game pushed him back onto the street). */
  private miejsce(x: number, y: number) {
    const c = this.city;
    for (let dy = -18; dy <= 22; dy += 4) for (let dx = -16; dx <= 16; dx += 4) if (c.isBlocked(x + dx, y + dy)) return false;
    return true;
  }

  update(px: number, py: number, now: number) {
    this.zywe(px, py, now);
    if (now < this.nastepne) return;
    this.nastepne = now + 1200;
    const R = LOCH.szukajM * M;
    const box = { x0: px - R, y0: py - R, x1: px + R, y1: py + R };
    for (const a of this.city.query(box).areas) {
      if (a.kind !== 'cemetery') continue;
      if (punktPamieci(this.city, (a.x0 + a.x1) / 2, (a.y0 + a.y1) / 2)) continue; // miejsca pamięci bez krypt
      const id = `c${a.id}`;
      if (this.znane.has(id) || !this.city.ready(a)) continue;
      this.dodaj(id, this.cmentarz(a));
    }
    for (const p of this.city.places) {
      if (p.kind !== 'church') continue;
      if (punktPamieci(this.city, p.door.x, p.door.y)) continue;
      if (Math.abs(p.door.x - px) > R || Math.abs(p.door.y - py) > R) continue;
      const id = `k${p.id}`;
      if (this.znane.has(id) || !this.city.ready({ x0: p.door.x - 60, y0: p.door.y - 60, x1: p.door.x + 60, y1: p.door.y + 60 })) continue;
      this.dodaj(id, this.swiatynia(p));
    }
    this.jaskinie(px, py, R);
    this.domy(px, py, R);
    // Daleko od bohatera: obrazki zdjęte (wrócą, gdy podejdzie).
    for (const w of this.lista) {
      const blisko = Math.abs(w.x - px) < R * 1.2 && Math.abs(w.y - py) < R * 1.2;
      const ma = this.obrazki.has(w.id);
      if (blisko && !ma) this.pokaz(w);
      else if (!blisko && ma) {
        for (const o of this.obrazki.get(w.id)!) o.destroy();
        this.obrazki.delete(w.id);
        this.stan.delete(w.id);
      }
    }
  }

  /**
   * Jaskinie i kopalnie (content/kopalnie.ts): stałe (Bogdanka, mała w Starym Gaju, prawdziwe kopalnie) i losowe – po jednej
   * na komórkę geograficzną 0.01° z szansą JASKINIE.szansa (w regionie złóż ×2, wtedy duże). Wejście na zieleni/polu, z dala
   * od budynków i dróg. Ten sam wynik przy każdym wczytaniu (ziarno z komórki).
   */
  private jaskinie(px: number, py: number, R: number) {
    const c = this.city;
    if (c.loch) return;
    for (const k of KOPALNIE_STALE) {
      const id = `stala:${k.id}`;
      if (this.znane.has(id)) continue;
      const p = c.fromLatLon(k.lat, k.lon);
      if (Math.abs(p.x - px) > R || Math.abs(p.y - py) > R) continue;
      if (!c.ready({ x0: p.x - 300, y0: p.y - 300, x1: p.x + 300, y1: p.y + 300 })) continue;
      const q = this.miejsceJaskini(p.x, p.y, 120 * M, false) ?? this.wolneMiejsce(p.x, p.y);
      this.znane.set(id, null);
      if (!q) continue;
      const w: WejscieLochu = { id: `${wlasciciel(c, p.x, p.y).id}:${id}`, rodzaj: k.rodzaj, x: q.x, y: q.y, seed: k.seed, skala: k.skala, nazwa: tr(k.nazwa) };
      this.znane.set(id, w);
      this.lista.unshift(w);
    }
    const geo = c.toLatLon(px, py);
    const dLat = R / M / 111_132, dLon = R / M / (111_320 * Math.cos((geo.lat * Math.PI) / 180));
    for (let gy = Math.floor((geo.lat - dLat) * 100); gy <= Math.floor((geo.lat + dLat) * 100); gy++) {
      for (let gx = Math.floor((geo.lon - dLon) * 100); gx <= Math.floor((geo.lon + dLon) * 100); gx++) {
        const id = `g${gx}:${gy}`;
        if (this.znane.has(id)) continue;
        const r = rng(hashLochu(`jaskinia:${gx}:${gy}`));
        const lat = (gy + 0.2 + r() * 0.6) / 100, lon = (gx + 0.2 + r() * 0.6) / 100;
        const reg = regionZloz(lat, lon);
        if (r() > JASKINIE.szansa * (reg ? JASKINIE.wRegionie : 1)) { this.znane.set(id, null); continue; }
        const p = c.fromLatLon(lat, lon);
        if (!c.ready({ x0: p.x - 200, y0: p.y - 200, x1: p.x + 200, y1: p.y + 200 })) continue;
        if (punktPamieci(c, p.x, p.y) || przyDuzymCudzie(c, p.x, p.y)) { this.znane.set(id, null); continue; } // miejsca pamięci bez jaskiń
        const q = this.miejsceJaskini(p.x, p.y, 150 * M, true);
        if (!q) { this.znane.set(id, null); continue; }
        const kop = r() < (reg ? JASKINIE.kopalnieWRegionie : JASKINIE.kopalnie);
        this.dodaj(id, { id: `${wlasciciel(c, p.x, p.y).id}:jaskinia:${gx}:${gy}`, rodzaj: kop ? 'kopalnia' : 'jaskinia', x: q.x, y: q.y, seed: hashLochu(`jaskinia:${gx}:${gy}:seed`), skala: reg ? 'duzy' : 'zwykly' });
      }
    }
  }

  /** Zajęte budynki: wejście w ich drzwiach (właściciel: „zrób wejście do takiej chałupy”). Dzień w ziarnie – jutro inny dom. */
  private domy(px: number, py: number, R: number) {
    const c = this.city;
    for (const { b, frakcja } of this.zajete()) {
      const id = `dom:${b.id}`;
      if (this.znane.has(id)) continue;
      const d = c.entranceOf(b);
      if (Math.abs(d.x - px) > R || Math.abs(d.y - py) > R) continue;
      const czyj = wlasciciel(c, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2).id;
      const seed = hashLochu(`${czyj}|${this.dzien}|dom|${b.id}`);
      const cechy = cechyDomu(seed, b.levels || 1);
      const w: WejscieLochu = { id: `${czyj}:${id}`, rodzaj: 'dom', x: d.x, y: d.y, seed, dom: { frakcja, ...cechy, rings: b.rings, drzwi: d, adres: b.addresses[0] } };
      this.znane.set(id, w);
      this.lista.push(w);
    }
  }

  /** A spot for a cave/mine mouth within `promien` of (x, y): green land (or anything with `teren` false), away from buildings and roads. */
  miejsceJaskini(x: number, y: number, promien: number, teren: boolean): { x: number; y: number } | null {
    const c = this.city, T = new Set(JASKINIE.teren);
    const ok = (qx: number, qy: number) => (!teren || c.areaKindsAt(qx, qy).some((k) => T.has(k))) && !c.roadAt(qx, qy)
      && !c.buildingWithin(qx, qy, JASKINIE.odBudynkowM * M) && this.miejsce(qx, qy)
      && !c.places.some((p) => Math.hypot(p.door.x - qx, p.door.y - qy) < 40 * M)
      && !c.siedliska.some((sd) => qx > sd.ramka.x0 && qx < sd.ramka.x1 && qy > sd.ramka.y0 && qy < sd.ramka.y1);
    if (ok(x, y)) return { x, y };
    for (let r = 6 * M; r <= promien; r += 6 * M) for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2 + r * 0.01;
      const qx = x + Math.cos(a) * r, qy = y + Math.sin(a) * r;
      if (ok(qx, qy)) return { x: qx, y: qy };
    }
    return null;
  }

  private dodaj(id: string, w: WejscieLochu | null) {
    this.znane.set(id, w);
    if (w && !this.lista.some((q) => Math.hypot(q.x - w.x, q.y - w.y) < 30 * M)) this.lista.push(w);
  }

  addTutorial(w: WejscieLochu) {
    if (!this.lista.some(q => q.id === w.id)) { this.lista.push(w); this.pokaz(w); }
  }

  /** A mission stage's entrance (Etap typ 'loch'): shown at once, even next to an ordinary one. */
  dodajMisyjne(w: WejscieLochu) {
    this.usun(w.id);
    this.lista.unshift(w);
    this.pokaz(w);
  }

  /** A settlement's cave (src/siedliska): one fixed entrance per camp, shown like the others when the hero is near. */
  dodajSiedliskowe(w: WejscieLochu) {
    if (!this.lista.some((q) => q.id === w.id)) this.lista.push(w);
  }

  /** Takes an entrance away (a mission stage that is over). */
  usun(id: string) {
    const i = this.lista.findIndex((q) => q.id === id);
    if (i >= 0) this.lista.splice(i, 1);
    for (const o of this.obrazki.get(id) ?? []) o.destroy();
    this.obrazki.delete(id);
    this.stan.delete(id);
  }

  /** The nearest spot within ~40 m of (x, y) with room for an entrance and the hero by it (null: none). */
  wolneMiejsce(x: number, y: number): { x: number; y: number } | null {
    if (this.miejsce(x, y)) return { x, y };
    for (let r = 4; r < 40 * M; r += 4) for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const qx = x + Math.cos(a) * r, qy = y + Math.sin(a) * r;
      if (this.miejsce(qx, qy)) return { x: qx, y: qy };
    }
    return null;
  }

  private pokaz(w: WejscieLochu) {
    const s = this.scene;
    // On the world pixel grid (½ map px), like the ground: an off-grid spot rounds differently from the ground while
    // the camera moves, so the entrance seemed to swim a pixel back and forth (owner, 7 Dec 2026).
    w.x = Math.round(w.x * D) / D;
    w.y = Math.round(w.y * D) / D;
    if (w.dom) {
      // Drzwi namalował już generator budynku: tylko przyćmiony blask w progu (żar chochlików / dym bandytów).
      const kol = w.dom.frakcja === 'chochliki' ? 0xff8a3a : FRAKCJE[w.dom.frakcja].dym;
      const blask = s.add.image(w.x, w.y - 3, 'loch-swiatlo').setBlendMode(Phaser.BlendModes.ADD).setTint(kol).setDisplaySize(26, 18).setDepth(w.y - 1).setAlpha(0.3);
      s.tweens.add({ targets: blask, alpha: { from: 0.18, to: 0.42 }, duration: 1400 + (w.seed % 900), yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.obrazki.set(w.id, [blask]);
      return;
    }
    if (jaskiniowy(w.rodzaj)) {
      // Skalny otwór jaskini / sztolnia kopalni – bez klapy i bez pukania.
      const kop = w.rodzaj === 'kopalnia';
      const wielka = w.skala === 'wielki' || w.skala === 'duzy' ? 1.25 : w.skala === 'maly' ? 0.85 : 1;
      let img: Phaser.GameObjects.Image;
      if (kop) img = s.add.image(w.x, w.y, 'loch-wej-kopalnia').setOrigin(0.5, 0.82).setScale(0.75 * wielka).setDepth(w.y + 2);
      else {
        // Rumowisko głazów z cieniowanym otworem w głąb (src/loch/jaskiniaObraz.ts), w pikselach świata.
        const kier = Math.floor(w.seed / 7) % 5, key = `loch-jaskinia-${w.seed % 6}-${kier}-${wielka}`;
        let o = OBRAZY_JASKIN.get(key);
        if (!o) { o = obrazJaskini(w.seed % 6 + 1, wielka, kier); OBRAZY_JASKIN.set(key, o); }
        if (!s.textures.exists(key)) s.textures.addCanvas(key, o.canvas)?.setFilter(Phaser.Textures.FilterMode.NEAREST);
        img = s.add.image(w.x, w.y, key).setOrigin(o.ox / o.w, o.oy / o.h).setScale(SKALA_ZEJSCIA).setDepth(w.y + 2);
      }
      const blask = s.add.image(w.x, w.y - 3, 'loch-swiatlo').setBlendMode(Phaser.BlendModes.ADD).setTint(0x8ab8ff).setDisplaySize(16, 12).setDepth(w.y + 2.5).setAlpha(0.12);
      s.tweens.add({ targets: blask, alpha: { from: 0.06, to: 0.18 }, duration: 1800 + (w.seed % 900), yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.obrazki.set(w.id, [img, blask]);
      return;
    }
    if (w.kat === undefined) this.ustaw(w);
    const { key, o } = teksturaZejscia(s, w.rodzaj, w.kat!, w.przod!);
    const img = s.add.image(w.x, w.y, key, 0).setOrigin(o.srX / o.w, o.srY / o.h).setScale(SKALA_ZEJSCIA).setDepth(w.y);
    // Zimna poświata w pikselach (twarde pasma) nad szczeliną klapy – oddycha powoli.
    const [sx, sy] = this.szczelina(w);
    const blask = s.add.image(sx, sy, 'loch-poswiata').setScale(SKALA_ZEJSCIA * 0.4).setBlendMode(Phaser.BlendModes.ADD)
      .setTint(0x8ab8ff).setDepth(w.y + 0.5).setAlpha(0.12);
    s.tweens.add({ targets: blask, alpha: { from: 0.06, to: 0.18 }, duration: 1800 + (w.seed % 900), yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.obrazki.set(w.id, [img, blask]);
    // Pierwsze pukanie wkrótce po pojawieniu się, potem każde zejście w swoim rytmie.
    this.stan.set(w.id, { nast: s.time.now + 1500 + (w.seed % 2500), puk: -1e9, otw: 0, zmiana: 0 });
  }

  /**
   * Turns the entrance like the world around it (owner, 21 Nov 2026: „pochyl do kąta świata/drogi/budynku”): the nearest
   * building wall or road within 30 m gives the axis, snapped to the 8 pixel angles of buildings. Next to a wall the
   * front faces away from it, next to a road towards it; never straight north (the back wall would hide the hatch).
   */
  private ustaw(w: WejscieLochu) {
    const R = 30 * M;
    const q = this.city.query({ x0: w.x - R, y0: w.y - R, x1: w.x + R, y1: w.y + R });
    let best = R, ang = 0, nx = 0, ny = 1, odSciany = true;
    const odcinek = (ax: number, ay: number, bx: number, by: number, sciana: boolean) => {
      const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
      if (L < 1) return;
      const t = Math.max(0, Math.min(1, ((w.x - ax) * dx + (w.y - ay) * dy) / L));
      const cx = ax + t * dx, cy = ay + t * dy, d = Math.hypot(w.x - cx, w.y - cy);
      // A wall counts a bit nearer than a road: the entrance belongs to its building.
      const dd = sciana ? d * 0.8 : d;
      if (dd >= best) return;
      best = dd; ang = Math.atan2(dy, dx); nx = w.x - cx; ny = w.y - cy; odSciany = sciana;
    };
    for (const b of q.buildings) for (const r of b.rings) for (let i = 0; i < r.length; i += 2) {
      const j = (i + 2) % r.length;
      odcinek(r[i], r[i + 1], r[j], r[j + 1], true);
    }
    for (const l of q.lines) {
      if (!LINIE_KIERUNKU.test(l.kind)) continue;
      for (let i = 0; i + 3 < l.pts.length; i += 2) odcinek(l.pts[i], l.pts[i + 1], l.pts[i + 2], l.pts[i + 3], false);
    }
    let deg = ((ang * 180) / Math.PI % 180 + 180) % 180, kat = 0, bd = 999;
    KATY_PIKSELOWE.forEach((k, i) => { for (const kk of [k, k + 180]) { const d = Math.abs(deg - kk); if (d < bd) { bd = d; kat = i; } } });
    const a = (KATY_PIKSELOWE[kat] * Math.PI) / 180, ux = Math.cos(a), uy = Math.sin(a);
    // Front normal for przod = 1 is (−uy, ux); which way do we want it?
    const chce = best < R ? (odSciany ? 1 : -1) * Math.sign(-uy * nx + ux * ny || 1) : 1;
    let przod = (chce >= 0 ? 1 : -1) as 1 | -1;
    if (ux * przod < -0.2) przod = (-przod) as 1 | -1;
    w.kat = kat;
    w.przod = przod;
  }

  /** Środek szczeliny między skrzydłami klapy (piksele mapy). */
  private szczelina(w: WejscieLochu): [number, number] {
    const { o } = teksturaZejscia(this.scene, w.rodzaj, w.kat ?? 0, w.przod ?? 1);
    return [w.x + (o.szczX - o.srX) * SKALA_ZEJSCIA, w.y + (o.szczY - o.srY) * SKALA_ZEJSCIA];
  }

  /** Klapy otwierają się przy bohaterze; z dala zejście co kilka sekund puka (drgnięcie, błysk, kurz, dźwięk). */
  private zywe(px: number, py: number, now: number) {
    const cam = this.scene.cameras.main.worldView;
    const blisko = PUKANIE.otwartaM * M;
    for (const w of this.lista) {
      const ob = this.obrazki.get(w.id);
      const st = this.stan.get(w.id);
      if (!ob || !st) continue;
      const img = ob[0] as Phaser.GameObjects.Image;
      const d = Math.hypot(w.x - px, w.y - py);
      // Otwieranie/zamykanie przez klatkę „uchylone”.
      const cel = d < blisko ? 1 : 0;
      if (cel !== st.otw) { st.otw = cel; st.zmiana = now; }
      const przejscie = now - st.zmiana < 130;
      let klatka = st.otw ? (przejscie ? 2 : 3) : (przejscie && st.zmiana ? 2 : 0);
      const t = now - st.puk;
      // No jump any more (owner, 7 Dec 2026: „ruszają się kilka pikseli, wydają się pływać”) – only sound and dust.
      if (!st.otw && t >= 0 && t < 320) klatka = 1;
      if (String(img.frame.name) !== String(klatka)) img.setFrame(klatka);
      img.y = w.y;
      if (st.otw || now < st.nast) continue;
      st.nast = now + (PUKANIE.coOdS + Math.random() * (PUKANIE.coDoS - PUKANIE.coOdS)) * 1000;
      const naEkranie = w.x > cam.x - 20 && w.x < cam.right + 20 && w.y > cam.y - 20 && w.y < cam.bottom + 30;
      const slychac = d < PUKANIE.slychacM * M && !document.hidden;
      if (!naEkranie && !slychac) continue;
      st.puk = now;
      if (slychac) {
        const glos = PUKANIE.glosnosc * Math.pow(1 - d / (PUKANIE.slychacM * M), 1.5);
        pukanie(glos, (w.x - px) / (15 * M));
      }
      if (naEkranie) this.kurz(w);
    }
  }

  /** Dwa obłoczki kurzu ze szczeliny, unoszą się i znikają. */
  private kurz(w: WejscieLochu) {
    const s = this.scene;
    const [sx, sy] = this.szczelina(w);
    for (const [ox, op] of [[-4, 0], [3, 170]] as const) {
      const c = s.add.image(sx + ox, sy, 'loch-kurz', 0).setScale(SKALA_ZEJSCIA).setDepth(w.y + 1).setAlpha(0);
      s.tweens.add({
        targets: c, delay: op, y: sy - 7, x: sx + ox * 1.6, alpha: { from: 0.85, to: 0 }, duration: 750, ease: 'Sine.easeOut',
        onUpdate: (tw) => { if (tw.progress > 0.5 && String(c.frame.name) !== '1') c.setFrame(1); },
        onComplete: () => c.destroy(),
      });
    }
  }

  /** Zejście w zasięgu ręki (punkt ciosu albo stopy bohatera). */
  przy(x: number, y: number): WejscieLochu | null {
    const r = LOCH.dotykM * M;
    let best: WejscieLochu | null = null, bd = r;
    for (const w of this.lista) {
      const d = Math.hypot(w.x - x, w.y - y);
      if (d < bd) { bd = d; best = w; }
    }
    return best;
  }

  destroy() {
    for (const l of this.obrazki.values()) for (const o of l) o.destroy();
    this.obrazki.clear();
    this.stan.clear();
  }
}

// ============================================================================ pod ziemią

/** Between the scenes (not saved): where the dungeon's stairs come out, and a defeat down there waiting for the hospital. */
export const lochSesja = {
  powrot: null as { m: string; x: number; y: number; nazwa: string } | null,
  /** Down in a mission stage's dungeon: which mission/stage (its chest completes the stage). */
  misja: null as WejscieLochu['misja'] | null,
  /** Wspólne podziemie: za którą grupą zeszła drużyna. */
  druzyna: null as import('../party/jama').Zejscie | null,
  porazka: null as string | null,
};

interface Lokator { kind: RodzajWroga; x: number; y: number; komnata: number; straznik: boolean }

/** Co zostało pokonane w lochu w tej sesji logowania (id lochu → numery potworów, skrzynia). */
interface StanLochu { zabici: Set<number>; skrzynia: boolean; ogloszony: boolean; /** Etap 5: wyrwa/jaskinia już zapowiedziana. */ glebiaOgloszona?: boolean; /** Ciosy w luźną ścianę i czy już runęła. */ sciana: number; odkryte: boolean; /** Żyły rudy: ciosy do grudki i wykopane grudki (numer żyły). */ zyly?: Map<number, { a: number; n: number }> }

/** Żyła rudy w ścianie jaskini/kopalni (px mapy), jej obraz i ile grudek daje. */
export interface Zyla { i: number; x: number; y: number; s: Surowiec; grudek: number; obraz: Phaser.GameObjects.Image; blask: Phaser.GameObjects.Image }
const stany = new Map<string, StanLochu>();

export interface LochHost {
  scene: Phaser.Scene;
  /** Use the existing surface transition, keeping the character and entrance position. */
  wyjdz: () => void;
  /** The escape button (shown PRZYCISK s after arriving): asks, then runs up to the surface. */
  uciekaj: () => void;
  spawn: (x: number, y: number, kind: RodzajWroga, home: { x: number; y: number; r: number }) => Phaser.GameObjects.Sprite & { isDead: boolean; hp: number; power?: number; poziomLochu: number; skokBandytow: boolean; rolaKrypty?: 'tarczownik' | 'lucznik' };
  toast: (t: string, ms?: number) => void;
  /** Numer logowania – stan lochu (pokonani, skrzynia) trwa tylko do następnego. */
  nonce: string | number;
  /** Persistent progress only for the character's tutorial instance. */
  progress?: { killed: number[]; chest: boolean };
  /** A mission dungeon's own name and chest guardian (Etap.loch). */
  nazwa?: string;
  straznik?: RodzajWroga;
}

/** Szerokość i długość geograficzna lochu z id mapy (`loch:<rodzaj>:<seed>:<lat>:<lon>[:…]`) – pierwsza para liczb w zakresie. */
export function geoLochu(id: string): { lat: number; lon: number } | null {
  const t = id.split(':');
  for (let i = 1; i + 1 < t.length; i++) {
    if (!/^-?\d+\.\d+$/.test(t[i]) || !/^-?\d+\.\d+$/.test(t[i + 1])) continue;
    const lat = +t[i], lon = +t[i + 1];
    if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) return { lat, lon };
  }
  return null;
}

/**
 * Mur fortu (src/forty/mur.ts): zdjęcie fortu z góry pod całością (lekko przygaszone, żeby chodnik był czytelny),
 * na nim pomost z desek wzdłuż chodnika i balustrada z pali po obu brzegach (krasnoludy: kamienny cokół z mosiądzem).
 */
function malujMur(x: CanvasRenderingContext2D, p: PlanLochu, t: number, D: number, r: () => number) {
  const d = murFortu(p.seed), o = p.mur!;
  const W = p.w * t, H = p.h * t;
  x.fillStyle = '#2a2a26';
  x.fillRect(0, 0, W, H);
  if (d?.tlo) {
    // Px mapy powierzchni → px płótna: (X − ox) · D; zdjęcie ma tloSkala px na px mapy.
    const k = D / d.tloSkala;
    x.imageSmoothingEnabled = false;
    x.drawImage(d.tlo, (d.tloX - o.ox) * D, (d.tloY - o.oy) * D, d.tlo.width * k, d.tlo.height * k);
  }
  // Przygaszenie dołu (fort jest kilka metrów niżej) + delikatny niebieskawy zamglony ton.
  x.fillStyle = 'rgba(20,24,34,0.34)';
  x.fillRect(0, 0, W, H);
  const kamien = d?.kamien ?? true;
  // Balustrada wg muru: belka i okucie co drugą kratkę (mury obszarów świata, content/forty.ts MUR_OBSZARU).
  const BALUSTRADA: Record<string, [string, string]> = {
    kamien: ['#7a7670', '#c8922a'], bale: ['#5a3c22', '#3a2616'], bambus: ['#7a8a34', '#a8885a'],
    glina: ['#a5663d', '#6f4e31'], adobe: ['#c2a476', '#8d7350'], laterit: ['#8e4634', '#ece6d6'],
    japonski: ['#e8e3d7', '#40454e'], palmy: ['#7b6145', '#4c7d34'],
  };
  const [belka, okucie] = BALUSTRADA[d?.styl ?? (kamien ? 'kamien' : 'bale')] ?? BALUSTRADA.bale;
  const pm = d ? pomostMuru(p.seed, d) : null;
  if (!pm) return;
  // Pomost liczony per piksel płótna od osi chodnika (src/forty/mur.ts pomostMuru): brzeg idzie gładkim skosem
  // z lekkim falowaniem, deski w poprzek chodnika, balustrada i obrys po obu brzegach (właściciel, 15.12.2026:
  // „umiesz robić ładne skośne linie, dlaczego te platformy tak szarpiesz?”).
  const Wc = Math.round(W), Hc = Math.round(H);
  const odl = new Float32Array(Wc * Hc).fill(Infinity), gdzie = new Float32Array(Wc * Hc);
  const R = (pm.maks + 1) * D;
  const c = pm.c;
  for (let k = 0, i = 0; k + 3 < c.length; k += 2, i++) {
    const ax = c[k] * D, ay = c[k + 1] * D, bx = c[k + 2] * D, by = c[k + 3] * D;
    const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - R)), x1 = Math.min(Wc - 1, Math.ceil(Math.max(ax, bx) + R));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by) - R)), y1 = Math.min(Hc - 1, Math.ceil(Math.max(ay, by) + R));
    for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
      const X = px + 0.5, Y = py + 0.5;
      const u = Math.max(0, Math.min(1, ((X - ax) * dx + (Y - ay) * dy) / L));
      const dd = Math.hypot(X - (ax + dx * u), Y - (ay + dy * u)) / D;
      const j = py * Wc + px;
      if (dd < odl[j]) { odl[j] = dd; gdzie[j] = pm.s[i] + u * (pm.s[i + 1] - pm.s[i]); }
    }
  }
  const brzeg = new Float32Array(Wc * Hc);
  for (let j = 0; j < brzeg.length; j++) brzeg[j] = odl[j] === Infinity ? -1 : pm.pol(gdzie[j]) - odl[j];
  const img = x.getImageData(0, 0, Wc, Hc), px8 = img.data;
  const kol = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const DESKI = ['#8a6238', '#7d5832', '#94693c', '#73512e'].map(kol);
  const SZPARA = kol('#3a2716'), SEK = kol('#2a1c10'), BELKA = kol(belka), OKUCIE = kol(okucie), TUSZ = kol('#1e1a24');
  const balus = 1.1, obrys = 0.5;
  // Cień pomostu na fort w dole (na wschód-południe, jak cienie budynków): 2 × 1.6 px mapy.
  const sx = Math.round(2 * D), sy = Math.round(1.6 * D);
  const ustaw = (j: number, k: number[]) => { px8[j * 4] = k[0]; px8[j * 4 + 1] = k[1]; px8[j * 4 + 2] = k[2]; };
  for (let py = 0; py < Hc; py++) for (let qx = 0; qx < Wc; qx++) {
    const j = py * Wc + qx, b = brzeg[j];
    if (b < 0) {
      const ox = qx - sx, oy = py - sy;
      if (ox >= 0 && oy >= 0 && brzeg[oy * Wc + ox] >= 0) { px8[j * 4] *= 0.65; px8[j * 4 + 1] *= 0.65; px8[j * 4 + 2] *= 0.65; }
      continue;
    }
    const q = gdzie[j] * D;
    if (b < obrys) { ustaw(j, TUSZ); continue; }
    if (b < balus) {
      // Balustrada: belka, co 2 kratki okucie / pal.
      ustaw(j, (gdzie[j] % (T_MURU * 2)) < 1 ? OKUCIE : BELKA);
      continue;
    }
    if (b < balus + 0.5) { ustaw(j, TUSZ); continue; }
    // Deski w poprzek chodnika: 3 px płótna, czarna szpara; czasem sęk.
    const n = Math.floor(q / 3);
    if (q - n * 3 >= 2) { ustaw(j, SZPARA); continue; }
    const h = (Math.imul(n, 2654435761) ^ Math.imul(qx * 31 + py * 17, 40503)) >>> 0;
    ustaw(j, h % 97 === 0 ? SEK : DESKI[(n + (Math.imul(n, 7919) >>> 3)) % 4]);
  }
  x.putImageData(img, 0, 0);
  void r; void t;
}

export class LochWnetrze {
  readonly plan: PlanLochu;
  private img: Phaser.GameObjects.Image[] = [];
  readonly zyly: Zyla[] = [];
  private ciemno!: Phaser.GameObjects.Rectangle;
  private plomienie: { glow: Phaser.GameObjects.Image; fire: Phaser.GameObjects.Image; f: number }[] = [];
  private skrzyniaImg!: Phaser.GameObjects.Image;
  private skrzyniaPuls!: Phaser.GameObjects.Image;
  private lokatorzy: Lokator[] = [];
  private zywi = new Map<unknown, number>();
  private stan: StanLochu;
  private gruz?: Phaser.GameObjects.Image;
  /** Wyjście w górę albo dziura w dół: obrazek na podłodze, a w górę także snop światła i drobinki kurzu. */
  private otwor(co: 'gora' | 'dol', q: { x: number; y: number }, K: KoloryRzutu, dzien = false) {
    const s = this.h.scene, p = this.plan;
    const tekstura = (key: string, o: Obraz) => {
      if (s.textures.exists(key)) s.textures.remove(key);
      const c = document.createElement('canvas'); c.width = o.w; c.height = o.h;
      c.getContext('2d')!.putImageData(new ImageData(o.px, o.w, o.h), 0, 0);
      s.textures.addCanvas(key, c)?.setFilter(Phaser.Textures.FilterMode.NEAREST);
      return s.add.image(q.x, q.y, key).setOrigin(o.ox / o.w, o.oy / o.h).setScale(1 / D);
    };
    this.img.push(tekstura(`loch-otwor-${co}`, obrazOtworu(co, p.kanal === 'kanal', K, p.seed + p.poziom)).setDepth(-1e8 + 1));
    if (co === 'dol') return;
    const sila = dzien ? 0.5 : 0.24;
    const snop = tekstura('loch-snop', snopSwiatla()).setBlendMode(Phaser.BlendModes.ADD).setTint(dzien ? 0xffffff : 0x9fb4c8).setDepth(1_041_200).setAlpha(sila);
    const plama = s.add.image(q.x, q.y, 'loch-swiatlo').setBlendMode(Phaser.BlendModes.ADD).setTint(dzien ? 0xfff0cc : 0x8fa4bc).setDisplaySize(p.T * 6, p.T * 4.4).setDepth(1_041_200).setAlpha(sila * 0.8);
    this.img.push(snop, plama);
    s.tweens.add({ targets: snop, alpha: { from: sila * 0.8, to: sila * 1.1 }, duration: 2600, yoyo: true, repeat: -1 });
    s.time.addEvent({ delay: 420, loop: true, callback: () => {
      if (!s.cameras.main.worldView.contains(q.x, q.y)) return;
      const x = q.x - 14 + Math.random() * 24, k = s.add.rectangle(x - 8, q.y - 40 - Math.random() * 12, 0.5, 0.5, 0xfff0c8).setDepth(1_041_201).setAlpha(0);
      s.tweens.add({ targets: k, alpha: { from: 0, to: dzien ? 0.9 : 0.45 }, duration: 900, yoyo: true });
      s.tweens.add({ targets: k, x, y: q.y - 4 + Math.random() * 6, duration: 1900, onComplete: () => k.destroy() });
    } });
  }

  /** Kapiąca woda: miejsca (px mapy: x, góra zacieku, podłoga), rytm i sprite'y kropli/plusku. */
  private krople: { x: number; y0: number; y1: number; okres: number; faza: number; kropla: Phaser.GameObjects.Image; plusk: Phaser.GameObjects.Image; dzwiek: number }[] = [];
  private key: string;
  private wyjscie!: ReturnType<typeof pasekWyjsciaZLochu>;

  private cityId: string;
  constructor(private h: LochHost, city: CityMap) {
    this.plan = city.loch!;
    this.cityId = city.id;
    this.key = `${h.nonce}|${city.id}`;
    this.stan = h.progress ? { zabici: new Set(h.progress.killed), skrzynia: h.progress.chest, ogloszony: false, sciana: 0, odkryte: false } : stany.get(this.key) ?? { zabici: new Set(), skrzynia: false, ogloszony: false, sciana: 0, odkryte: false };
    if(this.plan.astral){
      const key='crystals-'+this.plan.seed,scene=h.scene;
      // A single star tile covers even the part outside the collision map on wide displays.
      // Mirror neighbours to avoid seams. Phaser culls tiles outside the view.
      const sky=key+'-sky',tile=document.createElement('canvas'),side=512*M;
      tile.width=tile.height=1024;
      firmament(tile.getContext('2d')!,tile.width,tile.height,this.plan.seed);
      scene.textures.addCanvas(sky,tile);
      for(let j=-1;j<=1;j++)for(let i=-1;i<=Math.ceil(WIDTH_M/512);i++){
        scene.add.image((i+.5)*side,150*M+j*side,sky).setDisplaySize(side+1,side+1)
          .setFlip(!!(i&1),!!(j&1)).setDepth(-1e8-1);
      }
      scene.textures.addCanvas(key,terrain(crystalPlan(this.plan.seed),this.plan.seed,false));
      scene.add.image(0,0,key).setOrigin(0).setDisplaySize(WIDTH_M*M,300*M).setDepth(-1e8);
      scene.events.once('shutdown',()=>{scene.textures.remove(key);scene.textures.remove(sky)});
      return;
    }
    if (!this.plan.tutorial) {
      const wpis=stan(klucz('loch',city.id,'pietro'));
      this.stan.zabici=new Set(Object.keys(wpis?.wyplaty??{}).filter(id=>id.startsWith('1/')).map(id=>Number(id.slice(2))));
      this.stan.skrzynia=!!h.progress?.chest || !!stan(klucz('skrzynia',city.id,'skarb'));
      this.stan.ogloszony=!!wpis && 'bonus' in wpis.wyplaty;
    }
    stany.set(this.key, this.stan);
    tekstury(h.scene);
    const t0 = performance.now();
    this.maluj();
    (window as unknown as { __czasLochu?: number }).__czasLochu = performance.now() - t0;
    if (!this.plan.sala && !this.plan.kanal) this.planujPotwory();
    // Prologue: the old shortcut once the floor is clear. Every other dungeon: an escape button POZIOMY_LOCHU.przyciskPoS
    // seconds after arriving (owner, 24 Nov 2026), asking first and running up with a short animation.
    this.wyjscie = pasekWyjsciaZLochu(() => {
      if (this.plan.tutorial) { if (this.zostalo === 0) this.h.wyjdz(); }
      else this.h.uciekaj();
    });
    if (this.plan.tutorial) this.wyjscie.ustawOczyszczony(this.zostalo === 0);
    else h.scene.time.delayedCall(POZIOMY_LOCHU.przyciskPoS * 1000, () => this.wyjscie.ustawOczyszczony(true));
    if (this.plan.ukrytyPoziom) h.scene.time.delayedCall(1800, () => h.toast(LOCH_TEKSTY.marmur, 3600));
    if ((this.plan.wyrwa || this.plan.podDomem) && !this.stan.glebiaOgloszona) {
      this.stan.glebiaOgloszona = true;
      h.scene.time.delayedCall(1600, () => h.toast(this.plan.wyrwa ? GLEBIA_TEKSTY.wyrwaWidac : `🕳 ${this.nazwaPoziomu}`, 3600));
    }
    h.scene.events.once('shutdown', () => this.destroy());
  }

  get opis() {
    const o = LOCHY[this.plan.rodzaj];
    const d = this.plan.dom;
    if (d) {
      const f = DOM_FRAKCJE[d.frakcja];
      return { nazwa: this.h.nazwa ?? tr(f.nazwa), wejscie: tr(f.wejscie), wezly: o.wezly, potwory: f.potwory, straznik: f.straznik, obstawa: f.obstawa, kolory: o.kolory, nagroda: o.nagroda };
    }
    if (!this.h.nazwa && !this.h.straznik) return o;
    // Getters (nazwa/wejscie in the player's language) don't survive a spread, so the base is read field by field.
    return { nazwa: this.h.nazwa ?? o.nazwa, wejscie: o.wejscie, wezly: o.wezly, potwory: o.potwory, straznik: this.h.straznik ?? o.straznik, obstawa: o.obstawa, kolory: o.kolory, nagroda: o.nagroda };
  }

  /** Name with the level („Krypta pod cmentarzem · poziom -2”). */
  get nazwaPoziomu() {
    if(this.plan.kanal) return TEKSTY_WEJSC[this.plan.kanal].nazwa()+' · '+'★'.repeat(this.plan.poziom);
    if(this.plan.astral){const b=biomes[this.plan.seed%4];return tx(b[0],b[1])}
    if (this.plan.sala === 'piec') return tx('Pod piecem', 'Under the Oven');
    if (this.plan.sala === 'kotly') return tx('Skład części', 'Parts yard');
    if (this.plan.sala === 'sklad') return tx('Magazyn', 'Storehouse');
    if (this.plan.podDomem) return `${GLEBIA_TEKSTY.jaskiniaPodDomem} · ${GLEBIA_TEKSTY.glebokosc(this.plan.podDomem.g)}`;
    if (this.plan.mur) return murFortu(this.plan.seed)?.nazwa ?? this.opis.nazwa;
    if (this.plan.dom) return `${this.opis.nazwa} · ${LOCH_TEKSTY.pietroDomu(this.plan.poziom)}`;
    return this.plan.poziom > 1 ? `${this.opis.nazwa} · ${LOCH_TEKSTY.poziom(this.plan.poziom)}` : this.opis.nazwa;
  }

  /** Stairs down: the ordinary ones, or the hidden ones once their loose wall is down (null otherwise). */
  get zejscie() {
    const p = this.plan;
    if (p.zejscie) { const q = this.px(p.zejscie.x, p.zejscie.y); return { x: q.x, y: q.y + p.T * 0.5 }; }
    if (p.ukryte && this.stan.odkryte) { const q = this.px(p.ukryte.x, p.ukryte.y); return { x: q.x, y: q.y + p.T * 0.4 }; }
    return null;
  }

  /** The loose wall's middle while it still stands. */
  private get srodekGruzu() {
    const u = this.plan.ukryte;
    if (!u || this.stan.odkryte) return null;
    return { x: (u.x + 0.5) * this.plan.T, y: u.y * this.plan.T + this.plan.T * 0.3 };
  }

  /**
   * A blow (melee point, or the hero standing next to it) or a shot at the loose wall: it takes POZIOMY_LOCHU.ciosowSciany
   * hits whatever the damage – no name, no life bar, it never strikes back. true = the wall was hit.
   */
  uderzSciane(x: number, y: number, hx?: number, hy?: number): boolean {
    const c = this.srodekGruzu, img = this.gruz;
    if (!c || !img) return false;
    const T = this.plan.T;
    const d = Math.min(Math.hypot(x - c.x, y - c.y), hx === undefined ? Infinity : Math.hypot(hx - c.x, hy! - c.y - T * 0.6));
    if (d > T * 2.6) return false;
    const s = img.scene;
    this.stan.sciana++;
    pukanie(0.9);
    const x0 = img.x;
    s.tweens.killTweensOf(img);
    img.setX(x0);
    s.tweens.add({ targets: img, x: { from: x0 - 1, to: x0 + 1 }, duration: 40, yoyo: true, repeat: 2, onComplete: () => img.setX(x0) });
    this.kurz(c.x, c.y + T * 0.8, 3);
    if (this.stan.sciana < POZIOMY_LOCHU.ciosowSciany) {
      img.setFrame(Math.min(2, this.stan.sciana));
      this.h.toast(LOCH_TEKSTY.scianaPeka, 1400);
      return true;
    }
    this.stan.odkryte = true;
    s.cameras.main.shake(220, 0.004);
    this.kurz(c.x, c.y + T * 0.6, 8);
    s.tweens.add({ targets: img, scaleY: 0, alpha: 0, y: img.y + 2, duration: 420, ease: 'Quad.In', onComplete: () => img.destroy() });
    this.gruz = undefined;
    this.h.toast(LOCH_TEKSTY.scianaOdkryta, 3200);
    return true;
  }

  /** Little dust puffs (the entrances' dust texture). */
  private kurz(x: number, y: number, n: number) {
    const s = this.h.scene;
    for (let i = 0; i < n; i++) {
      const p = s.add.image(x + (Math.random() - 0.5) * 16, y + (Math.random() - 0.5) * 4, 'loch-kurz', i % 2).setScale(0.5).setDepth(y + 2).setAlpha(0.9);
      s.tweens.add({ targets: p, x: p.x + (Math.random() - 0.5) * 14, y: p.y - 4 - Math.random() * 8, alpha: 0, scale: 0.9, duration: 500 + Math.random() * 400, onComplete: () => p.destroy() });
    }
  }

  /** Zamiast schodów kopiec z liną i dziura (jaskinie, kopalnie, nory, tunele, kanały). */
  get otwory() {
    return !this.plan.mur && (jaskiniowy(this.plan.rodzaj) || this.plan.kanal === 'kanal');
  }

  /** Środek kratki w px mapy. */
  px(tx: number, ty: number) {
    return { x: (tx + 0.5) * this.plan.T, y: (ty + 0.5) * this.plan.T };
  }

  /** Dom: zejście do piwnicy (na parterze). */
  get piwnica() {
    const q = this.plan.piwnica;
    if (!q) return null;
    const p = this.px(q.x, q.y);
    return { x: p.x, y: p.y + this.plan.T * 0.5 };
  }

  /** Etap 5: wyrwa w podłodze piwnicy (do jaskini pod domem). */
  get wyrwa() {
    const q = this.plan.wyrwa;
    return q ? this.px(q.x, q.y) : null;
  }

  /** Etap 5: szyb z drabiną (skrót na powierzchnię) – podstawa drabiny. */
  get szyb() {
    const q = this.plan.szyb;
    if (!q) return null;
    const p = this.px(q.x, q.y);
    return { x: p.x, y: p.y + this.plan.T * 0.4 };
  }

  /** Gdzie staje bohater po zejściu. */
  get start() {
    return this.px(this.plan.start.x, this.plan.start.y);
  }

  get schody() {
    const p = this.px(this.plan.schody.x, this.plan.schody.y);
    return { x: p.x, y: p.y + this.plan.T * 0.5 };
  }

  get skrzynia() {
    return this.px(this.plan.skrzynia.x, this.plan.skrzynia.y);
  }

  private maluj() {
    const p = this.plan, T = p.T, s = this.h.scene;
    const r = rng(p.seed ^ 0x5bd1e995);
    const W = p.w * T * D, H = p.h * T * D, t = T * D;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const x = c.getContext('2d')!;
    const pod = (tx: number, ty: number) => podloga(p, tx, ty);
    const UK = UKRYTY_POZIOM.kolory;
    /** Poziom za ukrytą ścianą: marmurowa sala zamiast zmurszałego kamienia. */
    const marmur = p.ukrytyPoziom;
    const kopalnia = p.rodzaj === 'kopalnia' || p.kanal === 'tunel';
    // Zajęty dom (src/loch/dom.ts): ceglane ściany z oknami, deski na piętrach; piwnica ciemniejsza, bez okien.
    const dom = p.rodzaj === 'dom', piwnicaDomu = dom && (p.poziom === 0 || (!!p.kanal && p.poziom > 3));
    // 1–2) Podłoga i ściany w rzucie budynków (src/loch/rzut.ts); mur fortu maluje się niżej po swojemu.
    const { opis, okna } = wygladRzutu(p, D), K = opis.K;
    const kapiace: { x: number; y0: number; y1: number; okres: number; faza: number }[] = [];
    if (!p.mur) {
      const { px, kapie } = malujRzut(opis);
      x.putImageData(new ImageData(px, W, H), 0, 0);
      const [a, b] = DEKOR_LOCHU.kroplaCoS;
      for (const q of kapie) kapiace.push({ x: q.x / D, y0: q.y0 / D, y1: q.y1 / D, okres: a + (b - a) * r(), faza: r() });
      if (p.woda) malujWode(x, p, t);
      if (p.kanal === 'kanal') for (let ty = 1; ty + 1 < p.h; ty++) for (let tx = 0; tx < p.w; tx++) if (!pod(tx, ty) && !pod(tx, ty - 1) && pod(tx, ty + 1)) wylotKanalu(x, tx * t - 4, t, ty * t, tx, ty, p.seed);
    }
    // 3) Ozdoby.
    for (const o of p.ozdoby) {
      const X = o.x * t, Y = o.y * t, ink = '#1e1a24';
      if (meblePodziemia(x, o.co, X, Y, o.r) || ozdobaPodziemia(x, o.co, X, Y, o.r)) continue;
      switch (o.co) {
        case 'kosci':
          x.fillStyle = '#d9d2bf';
          x.fillRect(X + 3, Y + 7, 9, 2); x.fillRect(X + 2, Y + 6, 2, 4); x.fillRect(X + 11, Y + 6, 2, 4);
          x.fillRect(X + 6, Y + 11, 2, 4); x.fillRect(X + 5, Y + 3, 6, 2);
          break;
        case 'czaszka':
          x.fillStyle = ink; x.fillRect(X + 4, Y + 4, 9, 9);
          x.fillStyle = '#e4dcc6'; x.fillRect(X + 5, Y + 5, 7, 6); x.fillRect(X + 6, Y + 11, 5, 1);
          x.fillStyle = ink; x.fillRect(X + 6, Y + 7, 2, 2); x.fillRect(X + 9, Y + 7, 2, 2);
          break;
        case 'pajeczyna': {
          // „Bez pająków”: w rogu tylko kurz i zwisające nitki (ustawieniaGracza.ts).
          if (bezPajakow()) {
            x.fillStyle = 'rgba(200,190,175,0.4)';
            for (const [dx, dl] of [[2, 5], [5, 8], [9, 4], [12, 6]]) for (let j = 0; j < dl; j += 1) if (j % 3 !== 2) x.fillRect(X + (o.x % 2 ? t - 1 - dx : dx), Y + j, 1, 1);
            break;
          }
          x.fillStyle = 'rgba(230,230,235,0.45)';
          const lewa = o.x === Math.min(...p.komnaty.filter((k) => k.duza && k.y0 === o.y && (k.x0 === o.x || k.x1 - 1 === o.x)).map((k) => k.x0));
          for (let i = 0; i < 12; i++) {
            const a = lewa ? i : t - 1 - i;
            x.fillRect(X + a, Y + i, 1, 1);
            x.fillRect(X + (lewa ? 0 : t - 1), Y + i, 1, 1);
            x.fillRect(X + a, Y, 1, 1);
          }
          for (let i = 3; i < 12; i += 4) for (let j = 0; j <= i; j++) x.fillRect(X + (lewa ? j : t - 1 - j), Y + i - j, 1, 1);
          break;
        }
        case 'stalagmit':
          x.fillStyle = ink; x.fillRect(X + 5, Y + 2, 6, 13); x.fillRect(X + 3, Y + 10, 10, 5);
          x.fillStyle = '#7d6b55'; x.fillRect(X + 6, Y + 3, 4, 11); x.fillRect(X + 4, Y + 11, 8, 3);
          x.fillStyle = '#a08a6c'; x.fillRect(X + 6, Y + 3, 1, 10);
          x.fillStyle = '#4e4134'; x.fillRect(X + 9, Y + 6, 1, 8);
          break;
        case 'krysztal':
          x.fillStyle = ink; x.fillRect(X + 3, Y + 4, 10, 10);
          x.fillStyle = '#5fc7c0'; x.fillRect(X + 4, Y + 8, 3, 5); x.fillRect(X + 7, Y + 5, 3, 8); x.fillRect(X + 10, Y + 9, 2, 4);
          x.fillStyle = '#c6fff6'; x.fillRect(X + 8, Y + 6, 1, 4); x.fillRect(X + 5, Y + 9, 1, 2);
          x.fillStyle = 'rgba(120,255,230,0.18)'; x.fillRect(X, Y + 2, t, t - 2);
          break;
        case 'grzybki':
          for (const [dx, dy] of [[3, 9], [8, 6], [11, 10]]) {
            x.fillStyle = '#d8d0b8'; x.fillRect(X + dx + 1, Y + dy + 2, 1, 3);
            x.fillStyle = '#9fe36a'; x.fillRect(X + dx, Y + dy, 3, 2);
            x.fillStyle = 'rgba(160,255,110,0.25)'; x.fillRect(X + dx - 2, Y + dy - 2, 7, 6);
          }
          break;
        case 'gruz':
          // Kupka gruzu: większe i mniejsze kamienie z cieniem.
          for (const [dx, dy, w, h] of [[2, 9, 6, 4], [7, 8, 5, 5], [11, 11, 3, 3], [4, 6, 3, 3], [1, 13, 3, 2], [12, 7, 2, 2]]) {
            x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(X + dx + 1, Y + dy + 1, w, h);
            x.fillStyle = ink; x.fillRect(X + dx, Y + dy, w, h);
            x.fillStyle = K.lico; x.fillRect(X + dx, Y + dy, w - 1, h - 1);
            x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(X + dx, Y + dy, w - 1, 1);
          }
          break;
        case 'swiece':
          // Ogarki świec w kałuży wosku (płomyki są małe – ciepła plamka światła na podłodze).
          x.fillStyle = 'rgba(255,190,110,0.16)'; x.beginPath(); x.ellipse(X + 8, Y + 10, 9, 5, 0, 0, Math.PI * 2); x.fill();
          x.fillStyle = '#e8dfc6'; x.fillRect(X + 3, Y + 11, 10, 3);
          for (const [dx, h] of [[4, 6], [8, 4], [11, 7]]) {
            x.fillStyle = ink; x.fillRect(X + dx - 1, Y + 13 - h, 3, h + 1);
            x.fillStyle = '#f2ead4'; x.fillRect(X + dx, Y + 13 - h, 1, h);
            x.fillStyle = '#ff9a2e'; x.fillRect(X + dx, Y + 10 - h, 1, 2);
            x.fillStyle = '#fff2c0'; x.fillRect(X + dx, Y + 11 - h, 1, 1);
          }
          break;
        case 'lancuch':
          // Zardzewiałe kajdany z łańcuchem.
          x.fillStyle = ink; x.fillRect(X + 2, Y + 4, 5, 5); x.fillRect(X + 10, Y + 9, 5, 5);
          x.fillStyle = '#7a6a5a'; x.fillRect(X + 3, Y + 5, 3, 3); x.fillRect(X + 11, Y + 10, 3, 3);
          x.fillStyle = ink; x.fillRect(X + 4, Y + 6, 1, 1); x.fillRect(X + 12, Y + 11, 1, 1);
          for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? '#8a5a3a' : '#6e6258'; x.fillRect(X + 6 + i, Y + 8 + i, 2, 1); }
          break;
        case 'urna': {
          // Urna na cokole: ciemny marmur ze złotymi obręczami.
          x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(X + 4, Y + 14, 10, 2);
          x.fillStyle = ink; x.fillRect(X + 3, Y + 11, 10, 4); x.fillRect(X + 4, Y + 1, 8, 11); x.fillRect(X + 6, Y - 1, 4, 3);
          x.fillStyle = UK.jasny[0]; x.fillRect(X + 4, Y + 12, 8, 2);
          x.fillStyle = UK.ciemny[2]; x.fillRect(X + 5, Y + 2, 6, 9); x.fillRect(X + 7, Y, 2, 2);
          x.fillStyle = UK.zloto; x.fillRect(X + 5, Y + 3, 6, 1); x.fillRect(X + 5, Y + 9, 6, 1);
          x.fillStyle = 'rgba(255,255,255,0.3)'; x.fillRect(X + 6, Y + 4, 1, 4);
          break;
        }
        case 'posag':
          // Posąg na cokole (biały marmur), sięga kratkę wyżej.
          x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(X + 3, Y + 14, 13, 3);
          x.fillStyle = ink; x.fillRect(X + 2, Y + 9, 12, 6); x.fillRect(X + 5, Y - 9, 6, 19); x.fillRect(X + 6, Y - 13, 4, 5);
          x.fillStyle = UK.ciemny[0]; x.fillRect(X + 3, Y + 10, 10, 4);
          x.fillStyle = UK.zloto; x.fillRect(X + 3, Y + 10, 10, 1);
          x.fillStyle = UK.jasny[2]; x.fillRect(X + 6, Y - 8, 4, 17); x.fillRect(X + 7, Y - 12, 2, 4); x.fillRect(X + 4, Y - 6, 2, 6); x.fillRect(X + 10, Y - 7, 2, 5);
          x.fillStyle = UK.licoCien; x.fillRect(X + 9, Y - 8, 1, 17); x.fillRect(X + 8, Y - 12, 1, 4);
          break;
        case 'kilof':
          // Porzucony kilof.
          x.fillStyle = ink; x.fillRect(X + 3, Y + 11, 10, 3); x.fillRect(X + 2, Y + 6, 4, 9);
          x.fillStyle = '#8a6a3a'; x.fillRect(X + 4, Y + 12, 9, 1);
          x.fillStyle = '#9aa0a8'; x.fillRect(X + 3, Y + 7, 2, 7);
          x.fillStyle = '#d8dce0'; x.fillRect(X + 3, Y + 7, 1, 2);
          break;
        case 'stempel':
          // Sterta stempli (okrąglaki).
          for (const [dx, dy] of [[2, 10], [7, 10], [12, 10], [4, 6], [9, 6]]) {
            x.fillStyle = ink; x.fillRect(X + dx - 1, Y + dy - 1, 6, 6);
            x.fillStyle = '#9a7040'; x.fillRect(X + dx, Y + dy, 4, 4);
            x.fillStyle = '#c49a5e'; x.fillRect(X + dx + 1, Y + dy + 1, 2, 2);
          }
          break;
        case 'rury': {
          // Rury na podłodze: dwie mosiężne/miedziane, kolanko, złączki.
          const pion = o.r < 0.5;
          const kol = o.r < 0.3 || o.r > 0.8 ? ['#b87333', '#e09a60', '#7a4420'] : ['#b8862e', '#e8c070', '#7a5a1e'];
          for (const d of [3, 9]) {
            if (pion) { x.fillStyle = ink; x.fillRect(X + d - 1, Y, 5, t); x.fillStyle = kol[0]; x.fillRect(X + d, Y, 3, t); x.fillStyle = kol[1]; x.fillRect(X + d, Y, 1, t); }
            else { x.fillStyle = ink; x.fillRect(X, Y + d - 1, t, 5); x.fillStyle = kol[0]; x.fillRect(X, Y + d, t, 3); x.fillStyle = kol[1]; x.fillRect(X, Y + d, t, 1); }
          }
          x.fillStyle = ink; if (pion) x.fillRect(X + 1, Y + 6, 14, 4); else x.fillRect(X + 6, Y + 1, 4, 14);
          x.fillStyle = kol[2]; if (pion) x.fillRect(X + 2, Y + 7, 12, 2); else x.fillRect(X + 7, Y + 2, 2, 12);
          if (o.r > 0.6) { x.fillStyle = '#c03030'; x.fillRect(X + 6, Y + 6, 4, 4); x.fillStyle = ink; x.fillRect(X + 7, Y + 7, 2, 2); }
          break;
        }
        case 'kociol': {
          // Mały kocioł parowy: miedziany walec, mosiężne obręcze, manometr, palenisko.
          x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(X + 3, Y + 13, 12, 3);
          x.fillStyle = ink; x.fillRect(X + 1, Y - 6, 14, 20);
          x.fillStyle = '#b87333'; x.fillRect(X + 2, Y - 5, 12, 18);
          x.fillStyle = '#e09a60'; x.fillRect(X + 3, Y - 5, 2, 18);
          x.fillStyle = '#7a4420'; x.fillRect(X + 12, Y - 5, 2, 18);
          x.fillStyle = '#d4a040'; x.fillRect(X + 2, Y - 2, 12, 2); x.fillRect(X + 2, Y + 7, 12, 2);
          x.fillStyle = ink; x.fillRect(X + 5, Y + 9, 6, 4); x.fillStyle = o.r < 0.5 ? '#ff8a30' : '#3a1a10'; x.fillRect(X + 6, Y + 10, 4, 2);
          x.fillStyle = '#e8e0cc'; x.fillRect(X + 6, Y + 1, 4, 4); x.fillStyle = '#b02020'; x.fillRect(X + 8, Y + 2, 1, 2);
          x.fillStyle = ink; x.fillRect(X + 10, Y - 9, 3, 4); x.fillStyle = '#9a7028'; x.fillRect(X + 11, Y - 9, 1, 4);
          break;
        }
        case 'krata':
          // Żeliwna krata w podłodze (pod nią ciemność).
          x.fillStyle = ink; x.fillRect(X + 1, Y + 2, 14, 12);
          x.fillStyle = '#0c0a0e'; x.fillRect(X + 2, Y + 3, 12, 10);
          x.fillStyle = '#4a4a52';
          for (let i = 0; i < 5; i++) x.fillRect(X + 2 + i * 3, Y + 3, 1, 10);
          x.fillRect(X + 2, Y + 3, 12, 1); x.fillRect(X + 2, Y + 12, 12, 1); x.fillRect(X + 2, Y + 7, 12, 1);
          x.fillStyle = '#7a7a84'; x.fillRect(X + 2, Y + 3, 12, 1);
          break;
        case 'zebatka': {
          // Leżąca zębatka (mosiądz).
          const cx = X + 8, cy = Y + 8;
          x.fillStyle = ink; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + o.r; x.fillRect(Math.round(cx + Math.cos(a) * 6) - 2, Math.round(cy + Math.sin(a) * 6) - 2, 4, 4); }
          x.beginPath(); x.arc(cx, cy, 6, 0, Math.PI * 2); x.fill();
          x.fillStyle = '#b8862e'; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + o.r; x.fillRect(Math.round(cx + Math.cos(a) * 6) - 1, Math.round(cy + Math.sin(a) * 6) - 1, 2, 2); }
          x.beginPath(); x.arc(cx, cy, 5, 0, Math.PI * 2); x.fill();
          x.fillStyle = '#e8c070'; x.fillRect(cx - 4, cy - 3, 2, 2);
          x.fillStyle = ink; x.beginPath(); x.arc(cx, cy, 2, 0, Math.PI * 2); x.fill();
          break;
        }
        case 'worki':
          // Worki z łupem.
          for (const [ox, oy] of [[2, 6], [8, 5], [5, 9]]) {
            x.fillStyle = ink; x.fillRect(X + ox - 1, Y + oy - 1, 7, 7);
            x.fillStyle = '#b8a070'; x.fillRect(X + ox, Y + oy, 5, 5);
            x.fillStyle = '#8a7448'; x.fillRect(X + ox + 2, Y + oy - 1, 1, 2);
          }
          break;
        case 'kaluza':
          x.fillStyle = 'rgba(40,60,80,0.55)';
          x.fillRect(X + 2, Y + 6, 12, 5); x.fillRect(X + 4, Y + 4, 8, 9);
          x.fillStyle = 'rgba(180,210,230,0.25)'; x.fillRect(X + 5, Y + 6, 3, 1);
          break;
      }
    }
    if (marmur) {
      // Inkrustacja w środku komnat: romb z ciemnego marmuru w złotej obwódce; w skarbcu czerwony chodnik do skrzyni.
      for (const k of p.komnaty) {
        if (!k.duza || k.wejscie) continue;
        if (k.skarb) {
          const x0 = (k.cx - 1) * t, x1 = (k.cx + 2) * t, y0 = (p.skrzynia.y + 1) * t, y1 = (k.y1 - 1) * t;
          if (y1 > y0) {
            x.fillStyle = UK.dywanCien; x.fillRect(x0 + 2, y0 + 2, x1 - x0, y1 - y0);
            x.fillStyle = UK.dywan; x.fillRect(x0, y0, x1 - x0, y1 - y0);
            x.fillStyle = UK.zloto; x.fillRect(x0 + 2, y0, 1, y1 - y0); x.fillRect(x1 - 3, y0, 1, y1 - y0);
            for (let yy = y0 + 6; yy < y1 - 4; yy += 12) {
              const cx = (x0 + x1) / 2;
              x.fillRect(cx - 1, yy - 2, 2, 1); x.fillRect(cx - 2, yy - 1, 4, 2); x.fillRect(cx - 1, yy + 1, 2, 1);
            }
          }
          continue;
        }
        const cx = (k.cx + 0.5) * t, cy = (k.cy + 0.5) * t, R = 2.2 * t;
        const romb = (rr: number) => { x.beginPath(); x.moveTo(cx, cy - rr); x.lineTo(cx + rr, cy); x.lineTo(cx, cy + rr); x.lineTo(cx - rr, cy); x.closePath(); };
        x.fillStyle = UK.zloto; romb(R + 2); x.fill();
        x.fillStyle = UK.ciemny[1]; romb(R); x.fill();
        x.fillStyle = UK.zloto; romb(R * 0.45 + 1); x.fill();
        x.fillStyle = UK.jasny[0]; romb(R * 0.45); x.fill();
      }
    }
    if (p.mur) { malujMur(x, p, t, D, r); okna.length = 0; }
    const key = `loch-${p.kanal ?? p.rodzaj}-${p.seed}-${p.poziom}${p.mur ? '-mur' : ''}`;
    if (s.textures.exists(key)) s.textures.remove(key);
    if (p.ukryte) teksturaGruzu(s, c, (p.ukryte.x + 0.5) * t - 24, p.ukryte.y * t - 40, p.seed);
    // Duże poziomy (kopalnie w regionach złóż) cięte na kawałki ≤ 2048 px – starsze telefony nie mają większych tekstur.
    const KAW = 2048;
    if (W <= KAW && H <= KAW) {
      s.textures.addCanvas(key, c)?.setFilter(Phaser.Textures.FilterMode.NEAREST);
      this.img.push(s.add.image(0, 0, key).setOrigin(0).setScale(1 / D).setDepth(-1e8));
    } else {
      for (let y0 = 0; y0 < H; y0 += KAW) for (let x0 = 0; x0 < W; x0 += KAW) {
        const k = `${key}-${x0}-${y0}`;
        const cw = Math.min(KAW, W - x0), ch = Math.min(KAW, H - y0);
        const part = document.createElement('canvas');
        part.width = cw;
        part.height = ch;
        part.getContext('2d')!.drawImage(c, x0, y0, cw, ch, 0, 0, cw, ch);
        if (s.textures.exists(k)) s.textures.remove(k);
        s.textures.addCanvas(k, part)?.setFilter(Phaser.Textures.FilterMode.NEAREST);
        this.img.push(s.add.image(x0 / D, y0 / D, k).setOrigin(0).setScale(1 / D).setDepth(-1e8));
      }
      c.width = c.height = 1;
    }
    // Żyły rudy na licach ścian (sprite'y – znikają, gdy wykopane).
    this.stan.zyly ??= new Map();
    const rz = rng(p.seed ^ 0x3c6ef372);
    p.zyly.forEach((z, i) => {
      const [a, b] = ZYLY.grudek;
      const grudek = a + Math.floor(rz() * (b - a + 1));
      const at = this.px(z.x, z.y);
      const y = z.y * T - T * 0.45;
      const obraz = s.add.image(at.x, y, `loch-zyla-${z.s}`).setScale(1 / D).setDepth(z.y * T - 1);
      const blask = s.add.image(at.x, y, 'loch-swiatlo').setBlendMode(Phaser.BlendModes.ADD).setTint(z.s === 'miedz' ? 0x7ee0b8 : z.s === 'wegiel' ? 0x9aa0c0 : 0xffb070).setDisplaySize(T * 2.4, T * 1.8).setDepth(1_041_250).setAlpha(0.25);
      const zyla: Zyla = { i, x: at.x, y, s: z.s, grudek, obraz, blask };
      if (!this.zylaDostepna(zyla)) { obraz.setVisible(false); blask.setVisible(false); }
      this.zyly.push(zyla);
    });

    // Jaskinie, nory, tunele i kanały nie mają schodów: w górę kopiec pod dziurą w stropie, w dół dziura (src/loch/otwory.ts).
    const otwory = this.otwory;
    // Światło dnia tylko tuż pod powierzchnią; głębiej z góry sączy się słabe światło jaskini wyżej.
    const podNiebem = p.kanal ? p.poziom === 3 : !p.podDomem && p.poziom === 1;
    if (otwory) this.otwor('gora', this.schody, opis.K, podNiebem);
    if (otwory && p.zejscie) { const z = this.px(p.zejscie.x, p.zejscie.y); this.otwor('dol', { x: z.x, y: z.y + T * 0.5 }, opis.K); }
    // Schody w górę, smuga światła dziennego z góry. Mur fortu: na obu końcach schody w dół (na plac).
    const sch = this.px(p.schody.x, p.schody.y);
    // Dom: na piętrze schody prowadzą w dół, w piwnicy w górę; na parterze to drzwi na ulicę (smuga dnia).
    if (!otwory) s.add.image(sch.x, sch.y - T * 0.5, p.mur ? 'dom-schody-dol' : dom && p.kanal ? (p.poziom === 3 ? 'dom-drzwi' : 'dom-schody-gora') : dom ? (p.poziom > 1 ? 'dom-schody-dol' : p.poziom === 0 ? 'dom-schody-gora' : 'dom-drzwi') : 'loch-schody').setOrigin(0.5, 0).setScale(p.mur ? 1 / D / 2 : 1 / D).setDepth(-1e8 + 1);
    const dzien = s.add.image(sch.x, sch.y + T * 0.6, 'loch-swiatlo').setVisible(!otwory && (!dom || p.poziom === 1 || (!!p.kanal && p.poziom === 3)) && !p.mur).setBlendMode(Phaser.BlendModes.ADD).setTint(0xdfe8ff).setDisplaySize(dom ? T * 2.5 : T * 5, dom ? T * 2 : T * 4).setDepth(1_041_200).setAlpha(dom ? 0.22 : 0.35);
    s.tweens.add({ targets: dzien, alpha: { from: 0.28, to: 0.4 }, duration: 2600, yoyo: true, repeat: -1 });
    // Schody w dół (najdalsza komnata poziomu nad ostatnim) i ukryte za luźną ścianą.
    if (p.piwnica) {
      const z = this.px(p.piwnica.x, p.piwnica.y);
      s.add.image(z.x, z.y - T * 0.5, 'dom-schody-dol').setOrigin(0.5, 0).setScale(1 / D).setDepth(-1e8 + 1);
    }
    if (p.zejscie && !otwory) {
      const z = this.px(p.zejscie.x, p.zejscie.y);
      s.add.image(z.x, z.y - T * 0.5, p.mur || (dom && p.kanal) ? 'dom-schody-dol' : dom ? 'dom-schody-gora' : 'loch-w-dol').setOrigin(0.5, 0).setScale(p.mur ? 1 / D / 2 : 1 / D).setDepth(-1e8 + 1);
    }
    // Etap 5: wyrwa w piwnicy (chłodny powiew z dołu, sypiący się gruz) i szyb z drabiną w jaskini pod domem.
    if (p.wyrwa) {
      const w = this.px(p.wyrwa.x, p.wyrwa.y);
      s.add.image(w.x, w.y, 'loch-wyrwa').setScale(1 / D).setDepth(-1e8 + 1);
      const chlod = s.add.image(w.x, w.y, 'loch-swiatlo').setBlendMode(Phaser.BlendModes.ADD).setTint(0x6f8fb0).setDisplaySize(T * 3.4, T * 2.6).setDepth(1_041_200).setAlpha(0.12);
      s.tweens.add({ targets: chlod, alpha: { from: 0.06, to: 0.16 }, duration: 3200, yoyo: true, repeat: -1 });
      s.time.addEvent({ delay: 2600, loop: true, callback: () => {
        for (let i = 0; i < 2; i++) {
          const a = Math.random() * Math.PI * 2;
          const g = s.add.rectangle(w.x + Math.cos(a) * T * 1.1, w.y + Math.sin(a) * T * 0.8, 1, 1, 0x8d8274).setDepth(w.y + 2);
          s.tweens.add({ targets: g, x: w.x + (Math.random() - 0.5) * 3, y: w.y + 2, alpha: 0, duration: 700 + Math.random() * 400, ease: 'Quad.In', onComplete: () => g.destroy() });
        }
      } });
    }
    if (p.szyb) {
      const q = this.px(p.szyb.x, p.szyb.y);
      s.add.image(q.x, q.y + T * 0.9, 'loch-szyb').setOrigin(0.5, 1).setScale(1 / D).setDepth(q.y + T * 0.9);
      const swiatlo = s.add.image(q.x, q.y - T * 0.6, 'loch-swiatlo').setBlendMode(Phaser.BlendModes.ADD).setTint(0xdfe8ff).setDisplaySize(T * 3, T * 4.2).setDepth(1_041_200).setAlpha(0.34);
      s.tweens.add({ targets: swiatlo, alpha: { from: 0.26, to: 0.4 }, duration: 2400, yoyo: true, repeat: -1 });
    }
    if (p.ukryte) {
      const u = this.px(p.ukryte.x, p.ukryte.y);
      const top = p.ukryte.y * T - T * 0.6;
      s.add.image(u.x, top, 'loch-w-dol').setOrigin(0.5, 0).setScale(1 / D).setDepth(-1e8 + 1);
      if (!this.stan.odkryte) {
        this.gruz = s.add.image(u.x, p.ukryte.y * T - 20, 'loch-gruz', Math.min(2, this.stan.sciana)).setOrigin(0.5, 0).setScale(1 / D).setDepth(top + 20);
      }
    }
    // Skrzynia (tylko na ostatnim zwykłym i ukrytym poziomie).
    const sk = this.skrzynia;
    this.skrzyniaImg = s.add.image(sk.x, sk.y + T * 0.4, 'loch-skrzynia', this.stan.skrzynia ? 'o' : 'z').setOrigin(0.5, 1).setScale(1 / D).setDepth(sk.y).setVisible(p.maSkrzynie);
    // A warm pulse round the chest while it can be opened (guardian beaten, not opened yet).
    this.skrzyniaPuls = s.add.image(sk.x, sk.y + T * 0.1, 'loch-swiatlo').setBlendMode(Phaser.BlendModes.ADD).setTint(0xffc65a).setDisplaySize(T * 4.5, T * 3.4).setDepth(sk.y - 0.5).setVisible(false);
    // Pochodnie na licach ścian.
    for (const q of p.pochodnie) {
      const at = this.px(q.x, q.y);
      const fire = s.add.image(at.x, at.y + T * 0.15, marmur ? 'loch-kandelabr' : kopalnia || p.kanal === 'norka' ? 'loch-lampa' : 'loch-pochodnia').setOrigin(0.5, 1).setScale(1 / D).setDepth(at.y + T * 0.5);
      const glow = s.add.image(at.x, at.y + T * 0.6, 'loch-swiatlo').setBlendMode(Phaser.BlendModes.ADD).setDisplaySize(T * 9, T * 8).setDepth(1_041_300).setAlpha(0.5);
      if (marmur) glow.setTint(0xfff0d8);
      else if (kopalnia) glow.setTint(0xffd9a0);
      this.plomienie.push({ glow, fire, f: r() * 10 });
    }
    // Krople wody: ukryte, dopóki nie spadają (update).
    for (const q of kapiace) {
      const kropla = s.add.image(q.x, q.y0, 'loch-kropla').setOrigin(0.5, 1).setScale(1 / D).setDepth(q.y1 + 1).setVisible(false);
      const plusk = s.add.image(q.x, q.y1, 'loch-plusk', 'p0').setScale(1 / D).setDepth(q.y1 + 0.5).setVisible(false);
      this.krople.push({ ...q, kropla, plusk, dzwiek: -1 });
    }
    // Dom: dzienne światło przez okna (plama na podłodze pod oknem).
    for (const o of okna) {
      const at = this.px(o.x, o.y + 1);
      const sw = s.add.image(at.x, at.y + T * 0.3, 'loch-swiatlo').setBlendMode(Phaser.BlendModes.ADD).setTint(0xfff1d6).setDisplaySize(T * 3.2, T * 3.6).setDepth(1_041_200).setAlpha(0.42);
      this.img.push(sw);
    }
    // Ciemność poza lampą i pochodniami (nad mgłą wojny, pod światłami). Dom: na piętrach jasno (okna), w piwnicy ciemno.
    const ciemnosc = p.mur ? 0.04 : dom ? (piwnicaDomu ? DOM.ciemnoscPiwnicy : DOM.ciemnoscPietra) : LOCH.ciemnosc;
    this.ciemno = s.add.rectangle(0, 0, 10, 10, 0x05040a, ciemnosc).setOrigin(0).setDepth(999_500);
  }

  private planujPotwory() {
    const p = this.plan, O = this.opis, T = p.T;
    const r = rng(p.seed ^ 0x2545f491);
    let pierwszaGrupa = -1;
    if (!p.tutorial && (p.dom || p.podDomem || p.poziom > 1) && !p.ukrytyPoziom) {
      p.komnaty.forEach((k, i) => {
        if (!k.duza || k.wejscie || (k.skarb && p.maSkrzynie)) return;
        if (pierwszaGrupa < 0 || k.glebokosc < p.komnaty[pierwszaGrupa].glebokosc) pierwszaGrupa = i;
      });
    }
    // Zajęty dom (atlas bestiariusza, etap 2a – content/bestiariusz.ts OBSADA.dom): piwnica to szczury i kopacze,
    // najwyższe piętro (strych) dzieli się z pająkami; reszta domu należy do okupanta (DOM_FRAKCJE).
    const B = OBSADA.dom;
    // Dom rady i mur fortu (etap 6) to budynki samej osady – bez domieszki szczurów, pająków i rdzawców.
    const zwykly = !!p.dom && FRAKCJE[p.dom.frakcja].waga > 0 && !p.mur;
    const piwnica = zwykly && p.poziom === 0;
    const strych = zwykly && p.dom!.pieter >= 2 && p.poziom === p.dom!.pieter;
    const parter = zwykly && p.poziom === 1;
    const chochliki = p.dom?.frakcja === 'chochliki', kotly = p.dom?.steampunk ?? 0;
    const podDomem = !!p.podDomem;
    const pula = (): RodzajWroga => {
      if (podDomem) {
        // Jaskinia pod domem (etap 5): wilgoć, świeże sieci, kopacze z piwnic.
        const x = r();
        if (x < GLEBIA.pajaki) return 'pajak';
        if (x < GLEBIA.pajaki + GLEBIA.kopacze) return 'kopacz';
      }
      if (piwnica) return B.piwnica[Math.floor(r() * B.piwnica.length)];
      const x = r();
      if (strych) {
        if (x < B.pajakiNaStrychu) return 'pajak';
        if (x < B.pajakiNaStrychu + B.gackiNaStrychu) return 'gacek';
        if (x < B.pajakiNaStrychu + B.gackiNaStrychu + B.kominiarzeNaStrychu) return 'kominiarz';
      } else if (zwykly && !parter && kotly > 0 && x < B.kominiarzeWKotlowni) return 'kominiarz';
      if (parter) {
        if (x < B.rdzawceNaParterze) return 'rdzawiec';
        if (chochliki && x < B.rdzawceNaParterze + B.zukiChochlikow) return 'zebatkowy_zuk';
      }
      return O.potwory[Math.floor(r() * O.potwory.length)];
    };
    const elita: RodzajWroga | null = podDomem ? GLEBIA.elity[Math.floor(r() * GLEBIA.elity.length)] : piwnica && r() < B.elitaPiwnicy
      ? (kotly >= 2 && r() < B.golemWKotlach ? 'rurowy_golem' : chochliki && r() < B.taranChochlikow ? 'nakrecany_taran' : r() < B.krolCzyKopacz ? 'szczurzy_krol' : 'stary_kopacz')
      : strych && r() < B.tkaczkaNaStrychu ? 'tkaczka' : null;
    // Skrzyniak (etap 2b): jeden w piwnicy domu albo na głębszym poziomie lochu, w losowym pokoju bez wejścia.
    const skrzyniakTu = !p.tutorial && (piwnica ? r() < B.skrzyniak : !p.dom && p.poziom >= OBSADA.loch.skrzyniakOdPoziomu && r() < OBSADA.loch.skrzyniakLochu);
    const geo = geoLochu(this.cityId);
    const zimno = !!geo && (OBSADA.loch.szronRegiony.includes(stylRegionu(geo.lat, geo.lon).id) || poraRoku(geo.lat) === 'zima');
    const szronTu = zimno && (p.rodzaj === 'krypta' || p.rodzaj === 'jaskinia');
    const goracoTu = (p.rodzaj === 'jaskinia' || p.rodzaj === 'kopalnia') && p.poziom >= OBSADA.loch.goracznikOdPoziomu;
    const pokojeSkrz = p.komnaty.map((k, i) => (k.duza && !k.wejscie && !k.skarb ? i : -1)).filter((i) => i >= 0);
    const pokojSkrzyniaka = skrzyniakTu && pokojeSkrz.length ? pokojeSkrz[Math.floor(r() * pokojeSkrz.length)] : -1;
    // Etap 5: pokój szybu zostaje pusty – skrót nie wrzuca bohatera prosto w grupę.
    const sz = p.szyb;
    p.komnaty.forEach((k, i) => {
      if (!k.duza || k.wejscie) return;
      if (sz && sz.x >= k.x0 - 1 && sz.x <= k.x1 && sz.y >= k.y0 - 1 && sz.y <= k.y1) return;
      const kinds: { kind: RodzajWroga; straznik: boolean }[] = [];
      if (p.tutorial) {
        kinds.push({ kind: 'glut', straznik: false });
      } else if (k.skarb && p.maSkrzynie) {
        kinds.push({ kind: O.straznik, straznik: true });
        for (const o of O.obstawa) kinds.push({ kind: o, straznik: false });
        if (p.ukrytyPoziom) for (const o of UKRYTY_POZIOM.obstawa[p.rodzaj]) kinds.push({ kind: o, straznik: false });
      } else if (p.ukrytyPoziom) {
        // Ukryty poziom: grupa w każdej komnacie, liczniejsza, część z elity.
        const U = UKRYTY_POZIOM;
        const [a, b] = LOCH.wKomnacie;
        const ile = Math.round((a + (b - a) * (0.4 + 0.6 * k.glebokosc) * (0.7 + 0.3 * r())) * U.liczniej);
        for (let j = 0; j < ile; j++) {
          const elita = U.elita[p.rodzaj];
          kinds.push({ kind: r() < U.szansaElity ? elita[Math.floor(r() * elita.length)] : O.potwory[Math.floor(r() * O.potwory.length)], straznik: false });
        }
      } else {
        const los = r();
        if (i !== pierwszaGrupa && los > (jaskiniowy(p.rodzaj) ? SKALE[p.skala].szansaGrupy : LOCH.szansaGrupy)) return;
        const [a, b] = p.dom ? DOM.wPokoju : LOCH.wKomnacie;
        const ile = Math.max(i === pierwszaGrupa ? 2 : 1,
          Math.round(a + (b - a) * (0.25 + 0.75 * k.glebokosc) * (0.6 + 0.4 * r())));
        for (let j = 0; j < ile; j++) kinds.push({ kind: pula(), straznik: false });
        // Fala C (etap 3c): zimne krypty i jaskinie – szronowy upiór; głęboko w jaskiniach i kopalniach – gorącznik.
        if (!p.dom && szronTu && r() < OBSADA.loch.szronowyUpior) kinds[kinds.length - 1] = { kind: 'szronowy_upior', straznik: false };
        else if (!p.dom && goracoTu && r() < OBSADA.loch.goracznik) kinds[kinds.length - 1] = { kind: 'goracznik', straznik: false };
        // Atlas bestiariusza: pierwsza grupa piwnicy/strychu z elitą (Szczurzy Król, stary kopacz, duża tkaczka).
        if (i === pierwszaGrupa && elita) kinds[0] = { kind: elita, straznik: false };
      }
      if (i === pokojSkrzyniaka) kinds.push({ kind: 'skrzyniak', straznik: false });
      for (const q of kinds) {
        for (let t = 0; t < 20; t++) {
          const tx = k.x0 + 1 + Math.floor(r() * Math.max(1, k.x1 - k.x0 - 2));
          const ty = k.y0 + 1 + Math.floor(r() * Math.max(1, k.y1 - k.y0 - 2));
          if (!podloga(p, tx, ty)) continue;
          if (this.lokatorzy.some((l) => Math.hypot(l.x - (tx + 0.5) * T, l.y - (ty + 0.5) * T) < T * 1.5) && t < 15) continue;
          const at = q.straznik ? this.px(k.cx, k.cy) : this.px(tx, ty);
          this.lokatorzy.push({ kind: q.kind, x: at.x, y: at.y, komnata: i, straznik: q.straznik });
          break;
        }
      }
    });
    const komnatyZLucznikiem = new Set<number>();
    const komnatyZBandytami = new Set<number>();
    const klasa = p.klasa ?? p.poziom;
    const balans = balansPietra(p.tutorial ? 1 : klasa);
    const premiaMiejsca = (jaskiniowy(p.rodzaj) && !p.tutorial ? (p.rodzaj === 'jaskinia' ? 1.4 : 1.25) : 1) *
      (p.ukrytyPoziom ? POZIOMY_LOCHU.mocUkrytego : 1);
    const mnoznikHp = balans.hp * premiaMiejsca;
    const mnoznikCiosu = balans.obrazenia * premiaMiejsca;
    this.lokatorzy.forEach((l, i) => {
      // Assign roles before skipping defeated enemies so revisits keep the same roster.
      const obstawa = p.rodzaj === 'krypta' && p.poziom >= 3 && !l.straznik && (l.kind === 'zombie' || l.kind === 'szkielet');
      const lucznik = obstawa && p.poziom >= 5 && !komnatyZLucznikiem.has(l.komnata);
      if (lucznik) komnatyZLucznikiem.add(l.komnata);
      const skokBandytow = !p.tutorial && klasa >= 3 && l.kind === 'bandyta' && !komnatyZBandytami.has(l.komnata);
      if (skokBandytow) komnatyZBandytami.add(l.komnata);
      if (this.stan.zabici.has(i)) return;
      const k = p.komnaty[l.komnata];
      const R = Math.max(k.x1 - k.x0, k.y1 - k.y0) * T * 0.9 + 4 * T;
      const e = this.h.spawn(l.x, l.y, lucznik ? 'szkielet' : l.kind, { x: (k.cx + 0.5) * T, y: (k.cy + 0.5) * T, r: R });
      if (!p.tutorial) {
        e.poziomLochu = klasa;
        oznacz(e,{k:klucz('loch',this.cityId,'pietro'),i,ile:this.lokatorzy.length});
      }
      if (l.straznik) e.setData('straznikSkarbu', true);
      e.skokBandytow = skokBandytow;
      if (lucznik) e.rolaKrypty = 'lucznik';
      else if (obstawa && l.kind === 'szkielet') e.rolaKrypty = 'tarczownik';
      if (mnoznikCiosu !== 1) e.power = (e.power ?? 1) * mnoznikCiosu;
      if (mnoznikHp !== 1) e.hp = Math.max(1, Math.round(e.hp * mnoznikHp));
      // Ukryty poziom: część zwykłych potworów w szale (osobne ziarno – rozstawienie się nie zmienia).
      if (p.ukrytyPoziom && !l.straznik && rng(p.seed ^ (i * 2654435761))() < UKRYTY_POZIOM.berserk) {
        const b = e as unknown as { makeBerserk?: (z: number, k: number, m: number, v?: number) => void };
        b.makeBerserk?.(BERSERKER.zycie * mnoznikHp, BERSERKER.auraKolor, BERSERKER.mrugMs, BERSERKER.predkosc);
      }
      this.zywi.set(e, i);
    });
  }

  /** Ilu potworów jeszcze nie pokonano. */
  get zostalo() {
    return this.lokatorzy.length - this.stan.zabici.size;
  }

  /** Strażnicy skrzyni (komnata skarbu) wciąż żyją? */
  private skrzyniaPilnowana() {
    return this.plan.maSkrzynie && this.lokatorzy.some((l, i) => this.plan.komnaty[l.komnata].skarb && !this.stan.zabici.has(i));
  }

  /** GameScene: ten potwór padł (true = był z lochu). */
  zabity(e: unknown, bonus=0) {
    const i = this.zywi.get(e);
    if (i === undefined) return false;
    this.zywi.delete(e);
    this.stan.zabici.add(i);
    if (this.plan.tutorial) this.wyjscie.ustawOczyszczony(this.zostalo === 0);
    if (this.h.progress && !this.h.progress.killed.includes(i)) this.h.progress.killed.push(i);
    const k = this.lokatorzy[i].komnata;
    const komnataPusta = !this.lokatorzy.some((l, j) => l.komnata === k && !this.stan.zabici.has(j));
    if (!this.zostalo && !this.stan.ogloszony) {
      this.stan.ogloszony = true;
      this.h.toast(LOCH_TEKSTY.oczyszczony+(bonus?'  +'+bonus+' EXP':''), 4200);
    } else if (this.plan.komnaty[k].skarb && komnataPusta) this.h.toast(LOCH_TEKSTY.straznikPokonany, 3200);
    return true;
  }

  zylaDostepna(z: Zyla) {
    return (this.stan.zyly?.get(z.i)?.n ?? 0) < z.grudek;
  }

  /** The nearest workable vein within `r` px of (x, y). */
  zylaPrzy(x: number, y: number, r: number): Zyla | null {
    let best: Zyla | null = null, bd = r;
    for (const z of this.zyly) {
      if (!this.zylaDostepna(z)) continue;
      const d = Math.hypot(z.x - x, z.y + this.plan.T * 0.5 - y);
      if (d < bd) { best = z; bd = d; }
    }
    return best;
  }

  /** One pickaxe blow at a vein (the tool is checked by GameScene). 'grudka' = a nugget is due now (GameScene puts it in the backpack). */
  uderzZyle(z: Zyla): 'cios' | 'grudka' | 'pusta' {
    if (!this.zylaDostepna(z)) return 'pusta';
    const m = this.stan.zyly ??= new Map();
    const st = m.get(z.i) ?? { a: 0, n: 0 };
    m.set(z.i, st);
    st.a++;
    const s = z.obraz.scene, x0 = z.obraz.x;
    s.tweens.killTweensOf(z.obraz);
    z.obraz.setX(x0);
    s.tweens.add({ targets: z.obraz, x: { from: x0 - 0.7, to: x0 + 0.7 }, duration: 40, yoyo: true, repeat: 1, onComplete: () => z.obraz.setX(x0) });
    this.kurz(z.x, z.y + this.plan.T * 0.8, 2);
    if (st.a < ZYLY.uderzen) return 'cios';
    st.a = 0;
    st.n++;
    if (!this.zylaDostepna(z)) {
      s.tweens.add({ targets: [z.obraz, z.blask], alpha: 0, duration: 400, onComplete: () => { z.obraz.setVisible(false); z.blask.setVisible(false); } });
    }
    return 'grudka';
  }

  /** Tutorial adapter; the ordinary dungeon uses exactly the same generator and monsters. */
  get firstChamber() {
    return this.plan.komnaty.map((k, i) => ({ k, i })).filter(q => !q.k.wejscie)
      .sort((a,b) => a.k.glebokosc-b.k.glebokosc || a.i-b.i)[0];
  }
  get magicSpot() { const k = this.firstChamber.k; return this.px(k.cx, k.cy); }
  get firstGroupCleared() { return !this.lokatorzy.some((l, i) => l.komnata === this.firstChamber.i && !this.stan.zabici.has(i)); }
  contains(e: unknown) { return this.zywi.has(e); }

  /** Zbliżył się do skarbca – raz ostrzega. */
  private ostrzegl = false;

  /** Co jest w zasięgu ręki: schody w górę, zejście w głąb albo skrzynia. */
  przy(x: number, y: number): 'schody' | 'zejscie' | 'piwnica' | 'wyrwa' | 'szyb' | 'skrzynia' | null {
    const r = LOCH.dotykM * M * (this.plan.dom ? 0.6 : 1);
    const s = this.schody, k = this.skrzynia, z = this.zejscie, pw = this.piwnica, wy = this.wyrwa, sz = this.szyb;
    // Najbliższe z wejść (w domu schody stoją blisko siebie).
    const kand: ['schody' | 'zejscie' | 'piwnica' | 'wyrwa' | 'szyb', number][] = [['schody', Math.hypot(s.x - x, s.y - y)]];
    if (z) kand.push(['zejscie', Math.hypot(z.x - x, z.y - y)]);
    if (pw) kand.push(['piwnica', Math.hypot(pw.x - x, pw.y - y)]);
    if (wy) kand.push(['wyrwa', Math.hypot(wy.x - x, wy.y - y) * 0.8]);
    if (sz) kand.push(['szyb', Math.hypot(sz.x - x, sz.y - y)]);
    kand.sort((a, b) => a[1] - b[1]);
    if (kand[0][1] < r) return kand[0][0];
    if (this.plan.maSkrzynie && Math.hypot(k.x - x, k.y - y) < r) return 'skrzynia';
    return null;
  }

  /** Skrzynię można otworzyć? null = tak; inaczej powód ('brak' = ten poziom nie ma skrzyni). */
  skrzyniaPowod(): string | null {
    if (!this.plan.maSkrzynie) return 'brak';
    if (this.stan.skrzynia) return 'pusta';
    if (this.skrzyniaPilnowana()) return 'pilnowana';
    return null;
  }

  otworzSkrzynie(anim = false) {
    this.stan.skrzynia = true;
    if (this.h.progress) this.h.progress.chest = true;
    const img = this.skrzyniaImg, s = img.scene, sc = 1 / D;
    if (!anim) { img.setFrame('o'); this.skrzyniaPuls.setVisible(false); return; }
    // Shakes, squashes and bursts open with a flash (owner, 22 Nov 2026: „z animacją, dźwiękiem, pulsowaniem”).
    const x0 = img.x;
    s.tweens.add({ targets: img, x: { from: x0 - 0.8, to: x0 + 0.8 }, duration: 45, yoyo: true, repeat: 4, onComplete: () => {
      img.setX(x0);
      s.tweens.add({ targets: img, scaleY: sc * 0.82, scaleX: sc * 1.12, duration: 90, yoyo: true, onYoyo: () => img.setFrame('o'), onComplete: () => img.setScale(sc) });
      const ring = s.add.image(img.x, img.y - this.plan.T * 0.5, 'lup-pierscien').setBlendMode(Phaser.BlendModes.ADD).setTint(0xffd27a).setDepth(img.depth + 1).setScale(0.2);
      s.tweens.add({ targets: ring, scale: 1.1, alpha: 0, duration: 520, ease: 'Cubic.Out', onComplete: () => ring.destroy() });
      s.tweens.add({ targets: this.skrzyniaPuls, alpha: { from: 1, to: 0 }, duration: 900, onComplete: () => this.skrzyniaPuls.setVisible(false) });
    } });
  }

  /** Where the chest's things come out from (its open lid). */
  get wylotSkrzyni() {
    return { x: this.skrzyniaImg.x, y: this.skrzyniaImg.y - this.plan.T * 0.6 };
  }

  /** `znane`: the fog of war knows this spot (an unexplored room's torch doesn't shine through the dark). */
  update(now: number, cam: Phaser.Cameras.Scene2D.Camera, hero: { x: number; y: number }, znane: (x: number, y: number) => boolean = () => true) {
    if(this.plan.astral)return;
    const v = cam.worldView;
    this.ciemno.setPosition(v.x - 20, v.y - 20).setSize(v.width + 40, v.height + 40);
    const t = now / 1000;
    for (const q of this.plomienie) {
      const on = q.fire.x > v.x - 60 && q.fire.x < v.right + 60 && q.fire.y > v.y - 60 && q.fire.y < v.bottom + 60 && znane(q.fire.x, q.fire.y + this.plan.T);
      q.glow.setVisible(on);
      if (!on) continue;
      const m = 0.5 * Math.sin(t * 7.1 + q.f) + 0.3 * Math.sin(t * 13.3 + q.f * 2) + (Math.random() - 0.5) * 0.3;
      q.glow.setAlpha(0.42 + m * 0.1);
      q.fire.setScale((1 / D) * (1 + m * 0.04), (1 / D) * (1 + m * 0.08));
    }
    // Kapiąca woda: kropla spada z góry zacieku (przyspiesza), plusk w kałuży, ciche „kap” z bliska.
    const slychac = DEKOR_LOCHU.kapanieSlychacM * M;
    for (const q of this.krople) {
      const on = q.x > v.x - 20 && q.x < v.right + 20 && q.y0 > v.y - 30 && q.y0 < v.bottom + 20 && znane(q.x, q.y1);
      if (!on) { q.kropla.setVisible(false); q.plusk.setVisible(false); continue; }
      const cyklTeraz = t / q.okres + q.faza, cykl = Math.floor(cyklTeraz), u = cyklTeraz - cykl;
      const spad = 0.38 / q.okres; // ~0,38 s lotu
      if (u < spad) {
        const k = u / spad;
        q.kropla.setVisible(true).setY(q.y0 + (q.y1 - q.y0) * k * k);
        q.plusk.setVisible(false);
      } else {
        q.kropla.setVisible(false);
        const po = (u - spad) * q.okres;
        if (po < 0.36) {
          q.plusk.setVisible(true).setFrame(`p${Math.min(2, Math.floor(po / 0.12))}`);
          if (q.dzwiek !== cykl) {
            q.dzwiek = cykl;
            const d = Math.hypot(q.x - hero.x, q.y1 - hero.y);
            if (d < slychac) kapniecie(DEKOR_LOCHU.kapanieGlosnosc * (1 - d / slychac), (q.x - hero.x) / slychac);
          }
        } else q.plusk.setVisible(false);
      }
    }
    {
      const czeka = this.plan.maSkrzynie && !this.stan.skrzynia && !this.skrzyniaPilnowana() && !this.skrzyniaPuls.scene.tweens.isTweening(this.skrzyniaPuls);
      if (czeka) {
        const k = this.skrzynia;
        const widac = k.x > v.x - 40 && k.x < v.right + 40 && k.y > v.y - 40 && k.y < v.bottom + 40 && znane(k.x, k.y);
        this.skrzyniaPuls.setVisible(widac);
        if (widac) {
          const p = 0.5 + 0.5 * Math.sin(t * 4.2);
          this.skrzyniaPuls.setAlpha(0.35 + 0.45 * p);
          this.skrzyniaImg.setScale((1 / D) * (1 + 0.04 * p));
        }
      } else if (!this.stan.skrzynia) this.skrzyniaPuls.setVisible(false);
    }
    for (const z of this.zyly) {
      if (!this.zylaDostepna(z)) continue;
      const on = this.zylaDostepna(z) && z.x > v.x - 30 && z.x < v.right + 30 && z.y > v.y - 30 && z.y < v.bottom + 30 && znane(z.x, z.y + this.plan.T);
      z.obraz.setVisible(on);
      z.blask.setVisible(on);
      if (on) z.blask.setAlpha(0.18 + 0.14 * Math.sin(t * 2.6 + z.i));
    }
    if (!this.ostrzegl && this.skrzyniaPilnowana()) {
      const k = this.skrzynia;
      if (Math.hypot(k.x - hero.x, k.y - hero.y) < 14 * this.plan.T) {
        this.ostrzegl = true;
        this.h.toast(jaskiniowy(this.plan.rodzaj) ? ZYLY_TEKSTY.leze : LOCH_TEKSTY.straznik, 2800);
      }
    }
  }

  destroy() {
    for (const i of this.img) i.destroy();
    this.img = [];
    this.wyjscie?.usun();
  }
}
