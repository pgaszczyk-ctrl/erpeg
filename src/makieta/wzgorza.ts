// ----------------------------------------------------------------------------
//  MAKIETA WYSOKOŚCI TERENU (właściciel 29.11.2026). Tylko z `?wzgorza=<plik wysokości>`; gra bez tego parametru
//  nie zmienia się wcale.
//
//  Teren jest „wypiętrzony” tym samym rzutem co ściany budynków: punkt ziemi na wysokości h rysuje się przesunięty
//  o h·k w kierunku (−0,35, −1) – w górę ekranu i lekko w lewo. Zbocza zwrócone do kamery (na południe) się wydłużają,
//  odwrócone (na północ) skracają, a grzbiet zasłania to, co za nim. Kolizje, ruch i cała logika gry zostają na płaskiej
//  mapie – zmienia się tylko obraz.
//
//  Jak: gotowe kawałki mapy (ziemia + cienie) składamy w jeden obraz, przesuwamy kolumnami (jak „voxel space”: od
//  dołu ekranu w górę, z buforem zasłaniania) i tniemy na cienkie paski według tego, z jakiego Y świata pochodzi każdy
//  piksel. Każdy pasek dostaje głębokość = to Y, więc ludzie, drzewa i budynki (osobne obrazki z głębokością = Y ich
//  podstawy) chowają się za grzbietem i wychodzą przed nim same, zwykłym sortowaniem gry. Obiekty przesuwamy tylko na
//  czas rysowania klatki (o wypiętrzenie pod ich podstawą) i od razu oddajemy.
//
//  Wysokości: Copernicus GLO-30 (cała Ziemia, 30 m), przygotowane skryptem makiety (model powierzchni z odfiltrowanymi
//  budynkami). Tryby: 0 – płasko (jak dziś), 1 – pełne zasłanianie, 2 – bez zasłaniania (zbocza od północy ściśnięte,
//  ale zawsze widoczne).
// ----------------------------------------------------------------------------
import Phaser from 'phaser';
import { POZIOMY } from '../content/budynki';
import type { CityMap } from '../map/CityMap';
import { GROUND_DEPTH } from '../map/MapRenderer';

const PARAM = (() => { try { return new URLSearchParams(location.search).get('wzgorza'); } catch { return null; } })();
export const makietaWzgorz = () => !!PARAM;
// Każdy budynek osobnym obrazkiem (z głębokością podstawy), żeby stanął na wypiętrzonym terenie w całości.
if (PARAM) POZIOMY.osobnoOd = 1;

interface Siatka { lat0: number; lon0: number; dlat: number; dlon: number; w: number; h: number; z: number[] }

export interface OpcjeWzgorz {
  /** 0 płasko, 1 pełne zasłanianie, 2 bez zasłaniania, 3 tarasy ze skalnymi ścianami. */
  tryb: number;
  /** Piksele mapy na metr wysokości (budynki: ~0,5 m ściany na metr). */
  k: number;
  /** Miękki limit wypiętrzenia (px mapy, tanh). */
  maks: number;
  /** Tryb 2: najwyżej tyle px wypiętrzenia na px drogi na południe (< 1 = nic się nie chowa). */
  spadek: number;
  /** Cieniowanie zboczy (0–1). */
  cien: number;
  /** Tryb 3: wysokość jednego tarasu (px mapy). */
  krok: number;
}

const PASEK = 3; // px świata na pasek głębokości
const ZAPAS = 14; // px świata

export class MakietaWzgorz {
  private siatka?: Siatka;
  private paski: Phaser.GameObjects.Image[] = [];
  private klucze: string[] = [];
  private opcje: OpcjeWzgorz = { tryb: 1, k: 3, maks: 140, spadek: 0.8, cien: 1, krok: 14 };
  private zero = 0;
  private aktywne = false;
  private przesuniete: [Phaser.GameObjects.Components.Transform & Phaser.GameObjects.GameObject, number, number][] = [];
  private kam = { x: 0, y: 0 };
  private zabarwione: Phaser.GameObjects.Components.Tint[] = [];

  constructor(private scene: Phaser.Scene, private city: CityMap, private chunki: () => { img: Phaser.GameObjects.Image; tex: Phaser.Textures.CanvasTexture; key: string }[], private bohater: () => { x: number; y: number }) {
    fetch(PARAM!).then((r) => r.json()).then((j: Siatka) => { this.siatka = j; });
    scene.game.events.on(Phaser.Core.Events.PRE_RENDER, this.przed, this);
    scene.game.events.on(Phaser.Core.Events.POST_RENDER, this.po, this);
    scene.events.once('shutdown', () => {
      scene.game.events.off(Phaser.Core.Events.PRE_RENDER, this.przed, this);
      scene.game.events.off(Phaser.Core.Events.POST_RENDER, this.po, this);
      this.usun();
    });
    (window as unknown as { __wzgorza: unknown }).__wzgorza = {
      gotowe: () => !!this.siatka,
      zbuduj: (o: Partial<OpcjeWzgorz>) => this.zbuduj(o),
      wysokosc: (x: number, y: number) => this.wys(x, y),
    };
  }

  /** Wysokość terenu (m) w punkcie mapy, dwuliniowo z siatki. */
  private wys(x: number, y: number) {
    const g = this.siatka;
    if (!g) return 0;
    const { lat, lon } = this.city.toLatLon(x, y);
    const fy = Phaser.Math.Clamp((g.lat0 - lat) / g.dlat, 0, g.h - 1.001), fx = Phaser.Math.Clamp((lon - g.lon0) / g.dlon, 0, g.w - 1.001);
    const ix = Math.floor(fx), iy = Math.floor(fy), ax = fx - ix, ay = fy - iy, z = g.z, w = g.w;
    return (z[iy * w + ix] * (1 - ax) + z[iy * w + ix + 1] * ax) * (1 - ay) + (z[(iy + 1) * w + ix] * (1 - ax) + z[(iy + 1) * w + ix + 1] * ax) * ay;
  }

  /** Wypiętrzenie (px mapy) względem wysokości pod bohaterem, z miękkim limitem. */
  private lift(x: number, y: number) {
    if (!this.opcje.tryb) return 0;
    const d = (this.wys(x, y) - this.zero) * this.opcje.k, m = this.opcje.maks;
    const l = m * Math.tanh(d / m);
    // Tryb 3 – tarasy: wysokość w stopniach, każdy stopień kończy się pionową skalną ścianą.
    return this.opcje.tryb === 3 ? Math.round(l / this.opcje.krok) * this.opcje.krok : l;
  }

  /** Jasność terenu (mnożnik) z nachylenia tego, co widać (wypiętrzenia), światło z północnego zachodu jak na dachach. */
  private jasnosc(gx: number, gy: number) {
    const len = Math.hypot(gx, gy, 1);
    const j = (Math.SQRT1_2 * (gx * Math.SQRT1_2 + gy * Math.SQRT1_2) + Math.SQRT1_2) / len - Math.SQRT1_2;
    return 1 + Phaser.Math.Clamp(j * 1.6 * this.opcje.cien, -0.5, 0.3);
  }

  private swiatloW(x: number, y: number) {
    // Wypiętrzenie rośnie w górę ekranu, więc „wysokość” = lift; gradient w px na px.
    const gx = (this.lift(x + 4, y) - this.lift(x - 4, y)) / 8, gy = (this.lift(x, y + 4) - this.lift(x, y - 4)) / 8;
    return this.jasnosc(gx, gy);
  }

  private usun() {
    for (const p of this.paski) p.destroy();
    for (const k of this.klucze) if (this.scene.textures.exists(k)) this.scene.textures.remove(k);
    this.paski = [];
    this.klucze = [];
  }

  /** Składa wypiętrzony teren z gotowych kawałków mapy wokół kamery. */
  zbuduj(o: Partial<OpcjeWzgorz> = {}) {
    Object.assign(this.opcje, o);
    this.usun();
    const chunki = this.chunki().filter((c) => c.key);
    const hero = this.bohater();
    this.zero = this.wys(hero.x, hero.y);
    this.aktywne = !!this.opcje.tryb;
    for (const c of chunki) c.img.setVisible(!this.aktywne);
    if (!this.aktywne) return { paski: 0 };
    const D = 2; // px płótna na px mapy (jak kawałki mapy w wyglądzie 09)
    // Zasięg: wszystko, co jest namalowane (kawałki 512 px).
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const c of chunki) {
      const [cx, cy] = c.key.split(',').map(Number);
      x0 = Math.min(x0, cx * 512); y0 = Math.min(y0, cy * 512); x1 = Math.max(x1, cx * 512 + 512); y1 = Math.max(y1, cy * 512 + 512);
    }
    const W = (x1 - x0) * D, H = (y1 - y0) * D;
    const plaski = document.createElement('canvas');
    plaski.width = W; plaski.height = H;
    const pc = plaski.getContext('2d')!;
    pc.imageSmoothingEnabled = false;
    for (const c of chunki) {
      const [cx, cy] = c.key.split(',').map(Number);
      const src = c.tex.getSourceImage() as HTMLCanvasElement;
      pc.drawImage(src, (cx * 512 - x0) * D, (cy * 512 - y0) * D, 512 * D, 512 * D);
    }
    const zr = pc.getImageData(0, 0, W, H).data;
    // Wypiętrzenie i nachylenie na siatce co 2 px mapy (dalej dwuliniowo), w px płótna.
    const S = 2, gw = Math.ceil(W / D / S) + 2, gh = Math.ceil(H / D / S) + 2;
    const L = new Float32Array(gw * gh), Z = new Float32Array(gw * gh);
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
      const wx = x0 + i * S, wy = y0 + j * S;
      Z[j * gw + i] = this.wys(wx, wy);
      L[j * gw + i] = this.lift(wx, wy) * D;
    }
    if (this.opcje.tryb === 2) {
      // Bez zasłaniania: w kierunku kamery (na południe, wzdłuż ukosu ścian) wypiętrzenie rośnie najwyżej o `spadek` na px.
      const lim = this.opcje.spadek * S * D;
      for (let j = 1; j < gh; j++) for (let i = 0; i < gw; i++) L[j * gw + i] = Math.min(L[j * gw + i], L[(j - 1) * gw + i] + lim);
    }
    const probka = (A: Float32Array, px: number, py: number) => {
      const fx = Phaser.Math.Clamp(px / (D * S), 0, gw - 1.001), fy = Phaser.Math.Clamp(py / (D * S), 0, gh - 1.001);
      const ix = Math.floor(fx), iy = Math.floor(fy), ax = fx - ix, ay = fy - iy;
      return (A[iy * gw + ix] * (1 - ax) + A[iy * gw + ix + 1] * ax) * (1 - ay) + (A[(iy + 1) * gw + ix] * (1 - ax) + A[(iy + 1) * gw + ix + 1] * ax) * ay;
    };
    // Wynik: kolor + Y źródła (px mapy) + cień; płótno wyniku ma zapas u góry na wypiętrzenie.
    let maxL = 0;
    for (const v of L) maxL = Math.max(maxL, v);
    const top = Math.ceil(maxL) + 4, OW = W + Math.ceil(0.35 * (top + H)), OH = H + top;
    const ox = Math.ceil(0.35 * top); // przesunięcie w lewo przy wypiętrzeniu
    const wynik = new Uint8ClampedArray(OW * OH * 4);
    const zrodloY = new Float32Array(OW * OH).fill(NaN);
    // Kolumny ukośne: u = i − 0,35·j stałe wzdłuż kierunku „w górę” (−0,35, −1).
    const uMin = Math.floor(-0.35 * H) - 2, uMax = W + 2;
    const tarasy = this.opcje.tryb === 3;
    const hash = (a: number, b: number) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    // Skała ściany tarasu: warstwy po ~5 px (falujące), jasny wierzch warstwy, szczeliny pionowe, ciemna stopa.
    const SK = [[166, 136, 98], [132, 104, 74], [100, 78, 56], [70, 52, 40], [46, 34, 28]];
    const skala = (x: number, y: number, t: number, n: number): number[] => {
      if (t <= D) return [92, 140, 60]; // brzeg trawy przewieszony nad ścianą
      if (t <= D + 1) return SK[4];
      const fala = Math.round(Math.sin(x * 0.11) * 2 + Math.sin(x * 0.037 + 1.3) * 3);
      const yy = y + fala, warstwa = Math.floor(yy / 10), w = ((yy % 10) + 10) % 10;
      let k = w < 2 ? 0 : w < 6 ? 1 : 2;
      const kol = Math.floor((x + warstwa * 7) / 9);
      if (hash(kol, warstwa) < 0.35 && ((x + warstwa * 7) % 9 === 0)) k = 4; // szczelina
      else if (hash(x >> 1, yy >> 1) < 0.08) k = Math.min(4, k + 1);
      if (n - t <= D * 2) k = Math.min(4, k + 2); // cień u stopy ściany
      else if (n - t <= D * 4) k = Math.min(4, k + 1);
      return SK[k];
    };
    for (let u = uMin; u <= uMax; u++) {
      let ybuf = OH; // najwyższy (najmniejszy) wiersz już zajęty w tej kolumnie
      let schowane = 0; // ile wierszy źródła z rzędu schowało się za terenem bliżej kamery
      for (let j = H - 1; j >= 0; j--) {
        const i = Math.round(u + 0.35 * j);
        if (i < 0 || i >= W) continue;
        const l = probka(L, i, j);
        const yd = Math.round(j - l) + top;
        if (yd >= ybuf) { schowane++; continue; }
        const grzbiet = schowane >= 3 * D && ybuf < OH; // tu teren dalej wychodzi zza grzbietu bliżej kamery
        schowane = 0;
        const so = (j * W + i) * 4;
        if (zr[so + 3] === 0) { ybuf = Math.min(ybuf, yd + 1); continue; }
        // Nachylenie tego, co widać: cieniowanie od północnego zachodu (jak dachy).
        const gx = (probka(L, i + D * S, j) - probka(L, i - D * S, j)) / (2 * D * S);
        const gy = (probka(L, i, j + D * S) - probka(L, i, j - D * S)) / (2 * D * S);
        const f = this.jasnosc(gx, gy);
        // Odsłonięte zbocze: rozciągnięcie wiersza na kilka pikseli ekranu → ziemia/skała przy dużym rozciągnięciu.
        const n = ybuf - yd;
        for (let t = 0; t < n && t < 400; t++) {
          const y = yd + t;
          if (y < 0 || y >= OH) continue;
          const x = Math.round(u + 0.35 * (y - top)) + ox;
          if (x < 0 || x >= OW) continue;
          const o = (y * OW + x) * 4;
          let r = zr[so], g = zr[so + 1], b = zr[so + 2];
          if (tarasy && n > D && t > 0) {
            // Ściana tarasu (jak w grach z rzutem ¾): brzeg trawy, pod nim skała w warstwach ze szczelinami, cień u stopy.
            const c = skala(x, y, t, n);
            wynik[o] = c[0]; wynik[o + 1] = c[1]; wynik[o + 2] = c[2]; wynik[o + 3] = 255;
            zrodloY[y * OW + x] = y0 + j / D;
            continue;
          }
          const roz = n > 3 ? Math.min(1, (n - 3) / 8) : 0; // strome odsłonięte zbocze
          if (roz > 0 && t > 0) {
            // Skarpa: ziemia z warstwami (co 3 px ciemniejszy pas), kolor podłoża przygaszony.
            const pas = ((y + Math.round(x * 0.2)) % 3 === 0) ? 0.78 : 0.92;
            const er = 120 * pas, eg = 104 * pas, eb = 82 * pas;
            r = r * (1 - roz * 0.7) + er * roz * 0.7; g = g * (1 - roz * 0.7) + eg * roz * 0.7; b = b * (1 - roz * 0.7) + eb * roz * 0.7;
          }
          let ff = t > 0 ? f * 0.86 : f;
          // Linia grzbietu (jak obrys budynków): najniższy piksel terenu wychodzącego zza grzbietu ciemniejszy.
          if (grzbiet && t >= n - D) ff *= 0.55;
          wynik[o] = r * ff; wynik[o + 1] = g * ff; wynik[o + 2] = b * ff; wynik[o + 3] = 255;
          zrodloY[y * OW + x] = y0 + j / D;
        }
        ybuf = yd;
      }
    }
    // Paski głębokości: piksele z tego samego zakresu Y świata → jeden obrazek z głębokością = koniec zakresu.
    const pasy = new Map<number, { yMin: number; yMax: number }>();
    for (let y = 0; y < OH; y++) for (let x = 0; x < OW; x++) {
      const sy = zrodloY[y * OW + x];
      if (Number.isNaN(sy)) continue;
      const b = Math.floor(sy / PASEK);
      const p = pasy.get(b);
      if (!p) pasy.set(b, { yMin: y, yMax: y });
      else { if (y < p.yMin) p.yMin = y; if (y > p.yMax) p.yMax = y; }
    }
    let n = 0;
    for (const [b, p] of pasy) {
      const h = p.yMax - p.yMin + 1;
      const key = `wzgorza-${b}-${n++}`;
      const tex = this.scene.textures.createCanvas(key, OW, h)!;
      const ctx = tex.getContext();
      const img = ctx.createImageData(OW, h);
      for (let y = p.yMin; y <= p.yMax; y++) for (let x = 0; x < OW; x++) {
        const sy = zrodloY[y * OW + x];
        if (Number.isNaN(sy) || Math.floor(sy / PASEK) !== b) continue;
        const s = (y * OW + x) * 4, d = ((y - p.yMin) * OW + x) * 4;
        img.data[d] = wynik[s]; img.data[d + 1] = wynik[s + 1]; img.data[d + 2] = wynik[s + 2]; img.data[d + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
      tex.refresh();
      tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
      this.klucze.push(key);
      // Pozycja na mapie: płótno wyniku zaczyna się (−ox, −top) px płótna od (x0, y0).
      const im = this.scene.add.image(x0 + (-ox) / D, y0 + (p.yMin - top) / D, key).setOrigin(0).setScale(1 / D);
      // Teren zasłania obiekt dopiero, gdy pochodzi z miejsca ZAPAS px na południe od jego głębokości (postać ma głębokość
      // trochę nad stopami; grzbiet zasłaniający coś za sobą jest dużo dalej).
      im.setDepth(b * PASEK - ZAPAS);
      im.setData('wzgorza', true);
      this.paski.push(im);
    }
    return { paski: this.paski.length, zero: Math.round(this.zero), maxL: Math.round(maxL / D) };
  }

  /** Na czas rysowania: obiekty na wypiętrzony teren, kamera za bohaterem. */
  private przed() {
    if (!this.aktywne || !this.scene.sys.isActive()) return;
    this.przesuniete = [];
    const cam = this.scene.cameras.main;
    const hero = this.bohater();
    const lh = this.lift(hero.x, hero.y);
    this.kam = { x: cam.scrollX, y: cam.scrollY };
    for (const c of this.chunki()) c.img.setVisible(false);
    cam.scrollX -= 0.35 * lh; cam.scrollY -= lh;
    for (const ob of this.scene.children.list as (Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Transform & Phaser.GameObjects.Components.Depth & Phaser.GameObjects.Components.Visible)[]) {
      if (ob.getData?.('wzgorza') || ob.depth <= GROUND_DEPTH + 1) continue;
      if (ob.depth >= 9e5) { if (ob.visible) { ob.setVisible(false); this.przesuniete.push([ob, NaN, NaN]); } continue; }
      if (typeof ob.x !== 'number' || !ob.visible) continue;
      const by = Math.abs(ob.depth - ob.y) < 400 ? ob.depth : ob.y;
      const l = this.lift(ob.x, by);
      if (!l) continue;
      this.przesuniete.push([ob, ob.x, ob.y]);
      ob.x -= 0.35 * l; ob.y -= l;
      // Drzewa i domy dostają światło zbocza, na którym stoją (tylko przyciemnienie – barwa obrazka zostaje).
      const t = ob as unknown as Phaser.GameObjects.Components.Tint;
      if (typeof t.setTint === 'function' && !t.isTinted) {
        const f = Math.min(1, this.swiatloW(ob.x + 0.35 * l, by));
        if (f < 0.98) { const c = Math.round(255 * f); t.setTint((c << 16) | (c << 8) | c); this.zabarwione.push(t); }
      }
    }
  }

  private po() {
    if (!this.przesuniete.length && !this.zabarwione.length && !this.aktywne) return;
    for (const [ob, x, y] of this.przesuniete) {
      if (Number.isNaN(x)) (ob as unknown as Phaser.GameObjects.Components.Visible).setVisible(true);
      else { ob.x = x; ob.y = y; }
    }
    this.przesuniete = [];
    for (const t of this.zabarwione) t.clearTint();
    this.zabarwione = [];
    if (this.aktywne) { const cam = this.scene.cameras.main; cam.scrollX = this.kam.x; cam.scrollY = this.kam.y; }
  }
}
