import { ownGesture, setOwnGesture } from '../near/gesture';
import { narysujBron, type BazaKroku, type Stroj } from './bronWRuchu';
import { zapiszAtak } from '../party/atak';
import { pozaBiwaku, postep, SEN } from './biwak';
import { WorkerGrafiki } from '../workerGrafiki';
import { PamiecKlatek } from './pamiecKlatek';
import { utworzLadowanieAtlasow } from './atlasLadowanie';
import { WYSOKOSC_LUDZI } from './strojeLudzi';
import { ZASTEPCZY, H_ZASTEPCZY, zChodem } from './atlasPozy';
// The hero as a small „clay” chibi drawn by code (owner, 24 Nov 2026: „jebiemy się z tymi postaciami 3d… glina…
// ludzik 20 pixeli super, ataki są świetne, wdrażamy live”; mock-up: claude.ai artifact 7i5WNdz2cJ4ZaQwRMFGcv6).
// The figure is a handful of 3D primitives (spheres, capsules, rounded boxes – chibi/rysownik.ts) ray-traced pixel by
// pixel at the world's own pixel size (1 frame px = 1 world px = ½ map px), lit from the north-west with the world's ink
// outline, so it matches the generated buildings and trees. Frames are computed in a worker and cached as small textures:
// 64 angles (turns smoothly to any direction), walk/run cycles, a hopping combat stance, sword cuts A/B, the strong
// overhead blow, the spin (sword skill „Zamach”), the bow's draw/release and the mage's cast. The only hero figure since
// 28 Nov 2026 (owner: „GLB usuń z gry bez sentymentu” – the three.js hero and townsfolk are gone).
import Phaser from 'phaser';
import type { Player } from '../objects/Player';
import { SKALA_POSTACI } from '../skala';
import { session } from '../quests';
import { obrazKatalogu, type PrzedmiotKatalogu } from '../content/katalog';
import { gear, item } from '../inventory';
import type { PozaP01, RodzajP01 } from './pojazd';
import { Para } from '../pojazdy/para';
import { KolaRoweru } from './kolaRoweru';
import { kierunkiJazdy, odepchniecieAwaryjne, planWypozyczalni, ProbaP01, PRZECHYL_W_LUKU, zakret } from './probaP01';

import { SKORY_51, WLOSY_51, STROJ_CHIBI } from '../content/wygladPostaci';
import { wygladGracza, fryzura } from '../ui/postacEdytor';
import { renderuj, czubek, kula, E, punktyCiecia, rzutKontaktu } from './rysownik';
import { rotate } from '../map/obrot';
import type { KameraTerenu } from '../map/KameraTerenu';
import { PROBKI_MIECZA, postepCiecia, torCiecia, type Ciecie, RZUTY, ruchLiny, pozaOburacz, type RuchOburacz, pozaMiecza, sytuacjaCiosu, wybierzCiecie, wybierzStrzal, type WariantMiecza, type WariantLuku } from './choreografia';
import { roznicaKata, type Kierunek, type PozaCelowania } from '../walka/celowanieReczne';
import { opisNaPostaci, type NaPostaci } from '../content/naPostaci';

/** A point of the blade trail: tip (x, y) and the blade's middle (ix, iy) at time t; przod = in front of the body. */
export type PunktSmugi = { x: number; y: number; ix: number; iy: number; t: number; przod: boolean; sztych?: boolean };

// An uploaded item inherits its template geometry. Sample its PNG only once per catalog revision.
const barwy = new WeakMap<PrzedmiotKatalogu, Partial<NaPostaci>>();
function barwyMiniatury(p: PrzedmiotKatalogu) {
  if (!p.miniatura || barwy.has(p)) return barwy.get(p);
  barwy.set(p, {});
  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 22;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(img, 0, 0, 22, 22);
    const px = ctx.getImageData(0, 0, 22, 22).data;
    const grupy = new Map<number, number[]>();
    for (let i = 0; i < px.length; i += 4) {
      const r = px[i], g = px[i + 1], b = px[i + 2];
      if (px[i + 3] < 170 || Math.max(r,g,b) < 70) continue;
      const klucz = (r >> 5) * 64 + (g >> 5) * 8 + (b >> 5);
      const suma = grupy.get(klucz) ?? [0, 0, 0, 0];
      suma[0] += r; suma[1] += g; suma[2] += b; suma[3]++;
      grupy.set(klucz, suma);
    }
    const probki = [...grupy.values()].sort((a,b) => b[3] - a[3])
      .map(s => s.slice(0, 3).map(v => Math.round(v / s[3])));
    const glowny = probki[0];
    if (!glowny) return;
    const hex = (rgb: number[]) => '#' + rgb.map(c => c.toString(16).padStart(2, '0')).join('');
    const akcent = probki.find(rgb => Math.hypot(...rgb.map((v,i) => v - glowny[i])) > 105);
    barwy.set(p, { kolor: hex(glowny), ...(akcent && { zdobienie: hex(akcent) }) });
  };
  img.src = p.miniatura;
}

/** The renderer's equipment layers: the worn items' looks by body place. */
function wygladEkwipunku(equip: Record<string, string | null>): Partial<Record<'helm' | 'bron' | 'druga' | 'zbroja' | 'buty', NaPostaci>> {
  const out: Partial<Record<'helm' | 'bron' | 'druga' | 'zbroja' | 'buty', NaPostaci>> = {};
  const ze = (id: string | null | undefined) => {
    if (!id) return;
    const katalog = obrazKatalogu(id);
    const p = item(id);
    const wlasny = opisNaPostaci(id, p?.baza);
    const wzor = katalog && opisNaPostaci(katalog.wzor, item(katalog.wzor)?.baza);
    const wyglad = wlasny ?? (wzor && katalog && { ...wzor, ...barwyMiniatury(katalog) });
    if (!wyglad || !p?.baza || p.jakosc === undefined || p.jakosc === 1) return wyglad;
    const okucie = ['#735237', '', '#afc1cb', '#c68745', '#efc34c'][p.jakosc];
    return { ...wyglad, zdobienie: okucie, kolor2: wyglad.typ === 'zbroja' ? okucie : wyglad.kolor2 };
  };
  const pary: [keyof typeof out, string | null | undefined][] = [['helm', equip.helm], ['bron', equip.bron], ['druga', equip.dystans], ['zbroja', equip.zbroja], ['buty', equip.buty]];
  for (const [miejsce, id] of pary) { const o = ze(id); if (o) out[miejsce] = o; }
  return out;
}

export const CHIBI = {
  /** Height in world px. */
  wysokosc: WYSOKOSC_LUDZI,
  /** Hero texture resolution, independent of NPC size, stride and blade geometry. */
  detal: 36,
  katy: 64,
  fazyChodu: 16,
  /** Walking cycles per map px walked (like the 3D hero: ≈ 2.4 cycles/s at 70 km/h). */
  cyklNaPx: 0.064,
  /** From this share of the base speed the hero runs (lean, longer strides). */
  biegOd: 0.8,
  obrot: 14,
  /** After an attack the hero keeps the combat stance (hopping) this long while standing. */
  walkaMs: 2600,
  /** The moment of contact in every blow (the game's sounds and timing use 40 %). */
  kontakt: 0.4,
  workerow: 2,
  /** While the first frames are computed the drawn hero is hidden at most this long. */
  czekajMs: 8000,
};
(window as unknown as { __chibi: typeof CHIBI }).__chibi = CHIBI;

const MAPA_NA_TEKSEL = .5 * CHIBI.wysokosc / CHIBI.detal;
const STOPA_TEKSTURY = 8 * SKALA_POSTACI / MAPA_NA_TEKSEL;
const KLUCZ = 'exp-chibi';
/** On everywhere; `?chibi=0` switches it off on this device (the 3D model or the drawn sheet then). */
/**
 * A character's chibi outfit from its look (skin, hair, hairstyle, gender) and its worn equipment – the hero's own,
 * and also an Arena ghost's (another player's snapshot), so both are drawn by the same code.
 */
export function strojPostaci(look: Parameters<typeof wygladGracza>[0], name: string, equip: Record<string, string | null>): Record<string, unknown> {
  // The editor's look (pack 51): skin, hair colour and hairstyle; the clothes are always the recruit's linen
  // shirt and leather trousers (owner, 25 Nov 2026).
  const wy = wygladGracza(look, name);
  const o: Record<string, unknown> = {
    styl: 'A', rekrut: !equip.zbroja,
    kolory: { skora: SKORY_51[wy.s].hex, wlosy: WLOSY_51[wy.w].hex, mundur: STROJ_CHIBI.koszula, spodnie: STROJ_CHIBI.spodnie, szal: '#c64430' },
    fryz: fryzura(wy.p, wy.f).chibi, fryzId: wy.f, twarzId: wy.t ?? 0, zarost: wy.z ?? 0,
  };
  if ((look.guard3d ?? look.modul?.p) === 'k' || wy.p === 'k') o.plec = 'k';
  const bron = equip.bron ? item(equip.bron) : undefined;
  // Each worn item's own look (content/naPostaci.ts); an item without one falls back to the generic picture.
  const eq = wygladEkwipunku(equip);
  if (bron) o.idBroni = bron.id;
  if (bron?.oburacz) o.oburacz = bron.oburacz;
  if (Object.keys(eq).length) o.eq = eq;
  const helm = equip.helm;
  if (helm && !eq.helm) { o.helm = 1; o.helmTyp = /helm/.test(helm) ? 'kopula' : 'kaszkiet'; }
  if (equip.zbroja && !eq.zbroja) o.naramiennik = 1;
  if (equip.dystans && /tarcza/.test(equip.dystans) && !eq.druga) o.tarcza = 1;
  if (eq.druga?.ksztalt === 'kolczan') o.pas = 1;
  if (bron?.rodzaj === 'luk') { o.bron = 'luk'; o.pas = 1; }
  else if (bron?.rodzaj === 'magia') { o.bron = 'kostur'; if (eq.zbroja?.ksztalt !== 'plaszcz') o.peleryna = 'niebieska'; }
  else if (equip.bron === 'kijek' || !equip.bron) o.bron = 'galaz';
  else if (/szabla|karabela/.test(equip.bron)) o.bron = 'szabla';
  else o.bron = 'miecz';
  // armour: leather cuffs; the plain linen shirt has its sleeves rolled up (bare forearms, as the artist drew)
  if (equip.zbroja) o.mankiet = 1; else o.podwiniete = 1;
  return o;
}

export function chibi(): boolean {
  try {
    const q = new URLSearchParams(location.search).get('chibi');
    if (q === '0' || q === '1') localStorage.setItem(KLUCZ, q);
    if (localStorage.getItem(KLUCZ) === '0') return false;
  } catch { /* storage blocked: default */ }
  return true;
}

const PZ_ZAMACH = Array.from({ length: 15 }, (_, i) => +(-0.9 + 0.3 * i).toFixed(2));
const PZ_CIOS = Array.from({ length: 11 }, (_, i) => +(-0.9 + 0.3 * i).toFixed(2));
// A blow while walking keeps the legs stepping (owner, 29 Nov 2026: „ludzik po uderzeniu nie rusza nogami”): fewer arm poses
// × the two legs-apart walk phases, so a direction's frames are ready within the first swing.
const PROBKI_OBURACZ = [0, 1/6, 2/6, 3/6, 4/6, 5/6] as const;
const PROBKI_WIRU = Array.from({length:12}, (_,i) => i/12);
const probkiCiecia = (ruch?: RuchOburacz): readonly number[] =>
  ruch === 'wir' ? PROBKI_WIRU : ruch ? PROBKI_OBURACZ : PROBKI_MIECZA;
const PZ_KROK: Record<string, number[]> = { zamach: [-0.9, 0.6, 2.1, 3.3], cios: [-0.9, 0.6, 2.1] };
const FAZY_KROKU = [0.25, 0.75];
const najbl = <T extends number>(l: readonly T[], a: number) => l.reduce((b, x) => (Math.abs(x - a) < Math.abs(b - a) ? x : b), l[0]);
/** Odchylenie peleryny zaraz po zatrzymaniu: materiał dogania bohatera, mija pion i wraca. */
const OPAD_PELERYNY = [.44, .24, .04] as const;
const OPAD_MS = 95;
const HOP: [number, number][] = [[0, 0.9], [1.0, 1], [1.8, 1.04], [1.0, 1]];
const sE = Math.sin(E), cE = Math.cos(E);
const gladko = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

type Rodzaj = 'miecz' | 'luk' | 'magia';
type Cios = {
  probka?: number; rodzaj: Rodzaj; wariant: 'A' | 'B' | 'C' | 'wir'; p: number; D: number; kat: number; uderzyl?: boolean;
  oburacz?: RuchOburacz; miecz?: WariantMiecza; luk?: WariantLuku; pierwszy: boolean;
};
type PunktOstrza = { x: number; y: number; z: number };
type Klatka = { klucz: string; kola?: {yaw:number;luk:number;hulajnoga:boolean}; /** Render height (frame px per figure); world scale = 0.5 × CHIBI.wysokosc / H. */ H?: number; /** From the ready-made atlas. */ atlas?: boolean; /** A walking/running frame (legs moving). */ ruch?: boolean; baza?: BazaKroku; ox: number; oy: number; w: number; h: number; lina?: PunktOstrza; ostrze?: { kontakt?: boolean; koniec: PunktOstrza; srodek: PunktOstrza } };
type OpcjeAtaku = { oburacz?: RuchOburacz; czasMs?: number; mocny?: boolean; strzal?: 'luk' | 'magia'; wir?: boolean; kierowany?: boolean; specjalny?: boolean;
  moznaPchnac?: boolean; luk?: boolean; krok?: Kierunek };
type Efekt = { typ: string; t0: number; zyc: number; x: number; y: number; vx?: number; vy?: number; kol?: string; seed?: number; r?: number };

interface Zadanie { id: number; klucz: string; o: Record<string, unknown>; yaw: number; faza: number; pr: number; H: number; krok?: boolean; zPamieci?: boolean }

declare const __WERSJA_RYSOWNIKA__: string;
/** The renderer's version (scripts/chibi-atlas/wersja.mjs): atlases and device-cached frames of another one are ignored. */
export const WERSJA_RYSOWNIKA = typeof __WERSJA_RYSOWNIKA__ === 'string' ? __WERSJA_RYSOWNIKA__ : '';
const pamiec = new PamiecKlatek(WERSJA_RYSOWNIKA);

/** Ready-made frames (scripts/chibi-atlas.mjs): full key → its place in an atlas picture. */
const { atlasKlatek, atlasy, wczytajAtlas } = utworzLadowanieAtlasow(WERSJA_RYSOWNIKA);
// Townsfolk and the stand-in walkers: wanted on every map, fetched while the menu is up.
wczytajAtlas('ludzie');
(window as unknown as { __atlasChibi: unknown }).__atlasChibi = { atlasy, klatek: () => atlasKlatek.size, klucze: () => [...atlasKlatek.keys()], pamiec };

/** One shared pool of workers and the frame cache (several scenes may show the hero). */
type WynikChibi = (Omit<Klatka, 'klucz'> & { id: number; px: ArrayBuffer }) | {id: number; failed: true};
class Pracownia {
  private wolne: WorkerGrafiki<WynikChibi>[] = [];
  private kolejka: Zadanie[] = [];
  private bledne = new Set<string>();
  private wToku = new Map<number, Zadanie>();
  private nr = 0;
  readonly gotowe = new Map<string, Klatka>();
  private klatkiBohatera = new Set<string>();
  private partyFrames = new Set<string>();
  // A scene can be sleeping while a second scene changes gear. Keep only the
  // actual displayed frames alive until their images switch texture or close.
  private wyswietlane = new Map<Klatka, number>();
  private wycofane = new Set<Klatka>();
  trzymaj(kl: Klatka) {
    this.wyswietlane.set(kl, (this.wyswietlane.get(kl) ?? 0) + 1);
  }
  zwolnij(kl: Klatka) {
    const n = this.wyswietlane.get(kl) ?? 0;
    if (n > 1) { this.wyswietlane.set(kl, n - 1); return; }
    this.wyswietlane.delete(kl);
    if (this.wycofane.delete(kl)) this.textures?.remove(kl.klucz);
  }
  private strojBohatera = '';
  private static MAKS_KLATEK_BOHATERA = 440;
  private static MAKS_NOWYCH_POZ = 48;
  /** Party members: frames kept (walk/run/stand × 16 directions × 4 phases + attacks) and requests waiting. */
  private static MAKS_KLATEK_DRUZYNY = 448;
  private static MAKS_DRUZYNY_W_KOLEJCE = 24;
  /** Textures per scene's texture manager are the same game-wide (Phaser shares one manager). */
  textures?: Phaser.Textures.TextureManager;
  constructor() {
    for (let i = 0; i < CHIBI.workerow; i++) {
      const w: WorkerGrafiki<WynikChibi> = new WorkerGrafiki<WynikChibi>(
        () => new Worker(new URL('./chibi.worker.ts', import.meta.url), { type: 'module' }),
        data => this.odbierz(w, data), 10000);
      this.wolne.push(w);
    }
  }
  private odbierz(w: WorkerGrafiki<WynikChibi>, d: WynikChibi) {
    const z = this.wToku.get(d.id);
    this.wToku.delete(d.id);
    this.wolne.push(w);
    if ('failed' in d) {
      // Skip a broken request without starving unrelated frames.
      if (this.bledne.size >= 64) this.bledne.delete(this.bledne.values().next().value!);
      if (z) this.bledne.add(z.klucz);
      this.pompuj();
      return;
    }
    if (z) {
      if (!z.zPamieci) pamiec.zapisz(z.klucz, { w: d.w, h: d.h, ox: d.ox, oy: d.oy, px: d.px, t: Date.now(), baza: d.baza, ostrze: d.ostrze, lina: d.lina });
      this.przyjmij(z, d);
    }
    this.pompuj();
  }
  /** A computed (or device-cached) frame becomes a texture in the cache. */
  private przyjmij(z: Zadanie, d: Omit<Klatka, 'klucz'> & { px: ArrayBuffer }) {
    if (this.gotowe.has(z.klucz)) return; // A live turn may already have filled this request.
    if (this.textures && (!z.klucz.startsWith('B|') || z.klucz.startsWith(this.strojBohatera))) {
      const c = document.createElement('canvas');
      c.width = d.w; c.height = d.h;
      c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(d.px), d.w, d.h), 0, 0);
      const key = 'chibi:' + ++Pracownia.nrTekstury;
      const tex = this.textures.addCanvas(key, c);
      tex?.setFilter(Phaser.Textures.FilterMode.NEAREST);
      const jazda=z.o.jazda as PozaP01|undefined;
      const kola=jazda?.toczenie ? {yaw:z.yaw,luk:jazda.luk??0,hulajnoga:jazda.typ==='hulajnoga'} : undefined;
      this.gotowe.set(z.klucz, { klucz: key, kola, H: z.H, ruch: !!(z.o.chod || z.o.bieg), baza: d.baza, ox: d.ox, oy: d.oy, w: d.w, h: d.h, ostrze: d.ostrze, lina: d.lina });
      // A stream of different party outfits must not grow the shared texture cache indefinitely.
      if (z.klucz.startsWith('D03|')) {
        this.partyFrames.add(z.klucz);
        if (this.partyFrames.size > Pracownia.MAKS_KLATEK_DRUZYNY) {
          const key = this.partyFrames.values().next().value!;
          this.partyFrames.delete(key);
          this.usunKlatkeBohatera(key);
        }
      }
      if (z.klucz.startsWith('B|')) {
        this.uzyjKlatkiBohatera(z.klucz);
        const najstarsza = this.klatkiBohatera.values().next().value;
        if (najstarsza && this.klatkiBohatera.size > Pracownia.MAKS_KLATEK_BOHATERA) this.usunKlatkeBohatera(najstarsza);
      }
    }
  }
  private static nrTekstury = 0;
  /** Frames found in the device cache are read without a worker (the queue's order is kept). */
  private zPamieci(z: Zadanie) {
    z.zPamieci = true;
    this.wToku.set(z.id, z);
    pamiec.pobierz(z.klucz).then((d) => {
      this.wToku.delete(z.id);
      if (d && d.w) this.przyjmij(z, d as Omit<Klatka, 'klucz'> & { px: ArrayBuffer });
      else { pamiec.klucze.delete(z.klucz); z.zPamieci = false; this.kolejka.push(z); }
      this.pompuj();
    });
  }
  /** The ready-made atlas frame for this key as a texture (made on first use), or undefined. */
  private zAtlasu(klucz: string): Klatka | undefined {
    const a = atlasKlatek.get(klucz);
    if (!a || !this.textures) return undefined;
    const [, , ax, ay, cw, ch, dx, dy, w, h, ox, oy] = a.r;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    c.getContext('2d')!.drawImage(a.img, ax, ay, cw, ch, dx, dy, cw, ch);
    const key = 'chibi:a' + ++Pracownia.nrTekstury;
    this.textures.addCanvas(key, c)?.setFilter(Phaser.Textures.FilterMode.NEAREST);
    const kl: Klatka = { klucz: key, H: a.H, atlas: true, ruch: a.ruch, ox, oy, w, h };
    this.gotowe.set(klucz, kl);
    return kl;
  }
  private podejscie=false;
  // A continuous gait can keep both workers busy until the player stops.
  // Reserve one slot for nearby racks. Current actions and attacks still win.
  private nastepne(){
    if(this.podejscie && this.kolejka[0].pr<40){
      const zajety=[...this.wToku.values()].some(z=>!z.zPamieci && z.o.jazda && z.klucz.startsWith('B|'));
      if(!zajety){
        const i=this.kolejka.findIndex(z=>z.o.jazda && z.klucz.startsWith('B|'));
        if(i>=0)return this.kolejka.splice(i,1)[0];
      }
    }
    return this.kolejka.shift()!;
  }
  private pompuj() {
    if (!this.kolejka.length) return;
    // Device-cached frames need no worker.
    if (pamiec.klucze.size) for (let i = this.kolejka.length - 1; i >= 0; i--) {
      const z = this.kolejka[i];
      if (!z.zPamieci && pamiec.ma(z.klucz)) { this.kolejka.splice(i, 1); this.zPamieci(z); }
    }
    if (!this.wolne.length) return;
    this.kolejka.sort((a, b) => b.pr - a.pr);
    while (this.wolne.length && this.kolejka.length) {
      const z = this.nastepne();
      if (this.gotowe.has(z.klucz) || this.zAtlasu(z.klucz)) continue;
      this.wToku.set(z.id, z);
      const w = this.wolne.pop()!;
      w.zlec(z.id, z, () => {
        // If workers are blocked, do not rasterize speculative poses on the main thread.
        if (z.pr < 3 || (z.o.jazda && z.pr<30)) {
          this.wToku.delete(z.id);
          this.wolne.push(w);
          this.pompuj();
          return;
        }
        let d: WynikChibi;
        try {
          const r = renderuj(z.o,z.yaw,z.faza,z.H);
          d = { ...r, id: z.id, px: r.px.buffer };
        } catch { d = {id:z.id,failed:true}; }
        this.odbierz(w,d);
      });
    }
  }
  /** The frame if ready, else asks for it (priority pr: higher first). */
  klatka(o: Record<string, unknown>, k: number, faza: number, pr: number, H = CHIBI.detal, grupa = 'B', krok = false): Klatka | undefined {
    const klucz = Pracownia.klucz(o, k, faza, H, grupa);
    const g = this.gotowe.get(klucz) ?? this.zAtlasu(klucz);
    if (g) {
      if (grupa === 'B') this.uzyjKlatkiBohatera(klucz);
      return g;
    }
    if (this.bledne.has(klucz)) return undefined;
    const q = this.kolejka.find((z) => z.klucz === klucz);
    if (q) {
      if (pr >= q.pr) q.krok = krok;
      q.pr = Math.max(q.pr, pr);
    }
    else if (![...this.wToku.values()].some((z) => z.klucz === klucz)) {
      if (grupa === 'D03') {
        // Party members' poses change faster than they are drawn: the oldest waiting one is the stalest,
        // so it makes room instead of refusing the new request (it used to freeze their legs).
        const czeka = this.kolejka.filter(z => z.klucz.startsWith('D03|'));
        if (czeka.length >= Pracownia.MAKS_DRUZYNY_W_KOLEJCE) {
          const stale = czeka.reduce((a, b) => a.pr < b.pr || (a.pr === b.pr && a.id < b.id) ? a : b);
          if (pr < stale.pr) return undefined;
          this.kolejka.splice(this.kolejka.indexOf(stale), 1);
        }
      }
      if (grupa === 'B' && pr >= 30 && pr < 50) {
        const pilne = this.kolejka.filter(z => z.klucz.startsWith('B|') && z.pr >= 30 && z.pr < 50);
        if (pilne.length >= (o.jazda ? 4 : Pracownia.MAKS_NOWYCH_POZ)) this.kolejka.splice(this.kolejka.indexOf(pilne.reduce((a,b) => a.pr <= b.pr ? a : b)), 1);
      }
      this.kolejka.push({ id: ++this.nr, klucz, o, yaw: (k * Math.PI * 2) / CHIBI.katy, faza, pr, H, krok });
    }
    this.pompuj();
    return undefined;
  }
  static klucz(o: Record<string, unknown>, k: number, faza: number, H: number, grupa: string) { return grupa + '|' + H + '|' + JSON.stringify(o) + '|' + k + '|' + faza; }
  ma(o: Record<string, unknown>, k: number, faza: number, H = CHIBI.detal, grupa = 'B') { const kl = Pracownia.klucz(o, k, faza, H, grupa); return this.gotowe.get(kl) ?? this.zAtlasu(kl); }
  /** Like `ma`, with the pose already as JSON (cheap enough to try many angles and phases every frame). */
  maJson(json: string, k: number, faza: number, H = CHIBI.detal, grupa = 'B') { const kl = grupa + '|' + H + '|' + json + '|' + k + '|' + faza; return this.gotowe.get(kl) ?? this.zAtlasu(kl); }
  /** Queues a ready-made atlas once; the loader owns bounded retries. */
  wczytajAtlas(nazwa: string) { return wczytajAtlas(nazwa); }
  /** The atlas is in (or failed / not there): no more waiting for it, even during recovery. */
  atlasGotowy(nazwa: string) { const s = atlasy.get(nazwa); return s === 'jest' || s === 'brak'; }
  atlasNiedostepny(nazwa: string) { return atlasy.get(nazwa) === 'brak'; }
  /**
   * A stand-in walking frame from the atlas (a plain recruit of that gender, nearest of its 8 directions) for the
   * hero / a party member whose own walking frames are not computed yet – never a standing frame in motion.
   */
  zastepczyKrok(plec: 'k' | 'm', k: number, faza: number): Klatka | undefined {
    const json = JSON.stringify(zChodem(ZASTEPCZY[plec]));
    const kk = ((Math.round(k / 8) * 8) % CHIBI.katy + CHIBI.katy) % CHIBI.katy;
    return this.maJson(json, kk, Math.floor(faza * 4) % 4 / 4, H_ZASTEPCZY, 'Z');
  }
  private uzyjKlatkiBohatera(klucz: string) {
    this.klatkiBohatera.delete(klucz);
    this.klatkiBohatera.add(klucz);
  }

  private usunKlatkeBohatera(klucz: string) {
    const kl = this.gotowe.get(klucz);
    if (kl && this.wyswietlane.has(kl)) this.wycofane.add(kl);
    else if (kl) this.textures?.remove(kl.klucz);
    this.gotowe.delete(klucz);
    this.klatkiBohatera.delete(klucz);
  }

  /** Old outfits' frames go when the outfit changes (textures freed); creatures' frames stay. */
  zapomnijInne(stroj: string) {
    this.strojBohatera = 'B|' + CHIBI.detal + '|' + stroj;
    for (const klucz of this.klatkiBohatera) {
      if (!klucz.startsWith(this.strojBohatera)) this.usunKlatkeBohatera(klucz);
    }
    this.kolejka = this.kolejka.filter(z => !z.klucz.startsWith('B|') || z.klucz.startsWith(this.strojBohatera));
  }

  klatkaKroku(o: Record<string, unknown>, k: number, faza: number, pr: number) {
    return this.klatka(o, k, faza, pr, CHIBI.detal, 'B', true);
  }

  // If a player turns immediately after choosing a bike, resolve only the
  // missing heading now. The two workers continue the rest of the ring.
  naLuku(o:Record<string,unknown>,k:number,faza:number){
    const H=CHIBI.detal, klucz=Pracownia.klucz(o,k,faza,H,'B');
    const g=this.gotowe.get(klucz);
    if(g){this.uzyjKlatkiBohatera(klucz);return g;}
    const yaw=k*Math.PI*2/CHIBI.katy;
    const r=renderuj(o,yaw,faza,H);
    this.przyjmij({id:++this.nr,o,yaw,H,faza,pr:49,klucz},{...r,px:r.px.buffer});
    return this.gotowe.get(klucz);
  }
  zacznijPodejscie(){
    this.podejscie=true;
  }
  przerwijPodejscie(){
    this.podejscie=false;
    this.kolejka=this.kolejka.filter(z=>!(z.o.jazda && z.klucz.startsWith('B|') && z.pr<30));
  }
  zmianaPojazdu(typ?:RodzajP01,kier?:number) {
    this.podejscie=false;
    this.kolejka = this.kolejka.filter(z => {
      if(!z.klucz.startsWith('B|'))return true;
      if(!z.o.jazda)return !z.krok;
      const j=z.o.jazda as PozaP01;
      if(j.typ!==typ)return false;
      return Math.abs(j.luk??0)===PRZECHYL_W_LUKU ||
        (!j.podpora && !j.kop && z.faza===0) ||
        (kier!==undefined && z.yaw===kier*Math.PI*2/CHIBI.katy);
    });
  }
  /** Discard stale walking requests on a turn, including contacts of the previous gait. */
  zmianaKierunku() {
    this.kolejka = this.kolejka.filter(z => !z.krok);
  }

  get klatkiGracza() { return this.klatkiBohatera.size; }
  get czeka() { return this.kolejka.length + this.wToku.size; }
}
let pracownia: Pracownia | undefined;
/** The shared worker pool + frame cache (the hero and the creatures). */
export function pracowniaChibi(textures: Phaser.Textures.TextureManager) { pracownia ??= new Pracownia(); pracownia.textures = textures; return pracownia; }
export type { Klatka };

export class LudzikChibi {
  private postojP01?: string;
  private cyklP01?: string;
  private zakretyP01?: string;
  private plan?:ReturnType<typeof planWypozyczalni>;
  private kierunekPlanu=-1;
  private zmianaPlanu=0;
  private kola?: KolaRoweru;
  readonly p01 = new ProbaP01();
  private image?: Phaser.GameObjects.Image;
  private ostatniaKlatka?: Klatka;
  private ciecie?: { tekstura: Phaser.Textures.CanvasTexture; obraz: ImageData };
  /** The hero's own pictures (never outlined as an interactive object). */
  obrazy(): Phaser.GameObjects.GameObject[] { return this.image ? [this.image] : []; }
  /** Obrócony tyłem do nas i pokazany w tym obrocie (widok spod wodospadu bierze stąd postać od tyłu). */
  get tylem() { return Math.cos(this.kat) < -0.985; }
  private efektyG?: Phaser.GameObjects.Graphics;
  private ziemiaG?: Phaser.GameObjects.Graphics;
  private obloczkiPary?: Para;
  private para?: Phaser.GameObjects.Graphics;
  private cien?: Phaser.GameObjects.Graphics;
  private ped?: Phaser.GameObjects.Graphics;
  private skala = 1;
  private kat = 0;
  private faza = 0;
  private ostatniaFaza = 0;
  private ostatnio?: { x: number; y: number };
  private pokazany = false;
  private start = performance.now();
  private cios?: Cios;
  private ostatniCios = -Infinity;
  private wariantA = true;
  private ostatnieMiecza: WariantMiecza[] = [];
  private stronaSmugi?: number;
  ostatniWariant?: string;
  dlonLiny?: { x: number; y: number };
  private walkaDo = -Infinity;
  private zamrozDo = -Infinity;
  private efekty: Efekt[] = [];
  private stroj = '';
  private strojO: Record<string, unknown> = {};
  private attackSound?: { fn: (remainingMs: number) => void; leadMs: number };
  private disposed = false;
  private idzie = false;
  private biegnie = false;
  private predkoscKroku = 0;
  private kierKroku = -1;
  private krokCelowania: 'przod' | 'bok' | 'tyl' = 'przod';
  private zatrzyma = 0;
  private startKroku = 0;
  /** Od kiedy peleryna opada po zatrzymaniu (OPAD_PELERYNY). */
  private opadOd = -Infinity;
  private ostatniZwrot = -Infinity;
  private biegKatem = 0;
  readonly smuga: PunktSmugi[] = [];
  onKrok?: () => void;

  constructor(private scene: Phaser.Scene, opcje: { klucz?: string; skala?: number } = {}) {
    this.skala = opcje.skala ?? 1;
    pracownia ??= new Pracownia();
    pracownia.textures = scene.textures;
    this.ubierz();
    this.zamowRuch();
  }

  get maszeruje() { return this.idzie; }
  get sprint() { return this.biegnie; }
  get widoczny() { return this.pokazany; }
  /** A computed frame is on screen (the loading cover waits for it; GameScene.postacieGotowe). */
  get gotowy() { return !!this.image?.visible; }
  get atakuje() { return !!this.cios; }
  get attackEventMs(): number | undefined { return this.pokazany ? 0.55 * CHIBI.kontakt * 1000 : undefined; }

  ukryjNaStart(player: Player) {
    player.setVisible(false);
    this.pokazany = true;
  }

  zamroz(ms: number) {
    const now = this.scene.time.now;
    if (ms > 0 && now >= this.zamrozDo) this.zamrozDo = now + ms;
  }

  /** What the hero wears, as the renderer's outfit (from the equipment and the look's colours). */
  private ubierz() {
    // The editor's look (pack 51): skin, hair colour and hairstyle; the clothes are always the recruit's linen
    // shirt and leather trousers (owner, 25 Nov 2026).
    const o = strojPostaci(session.look, session.name, gear.equip);
    // Model units per stride at the map hero's half-size projection.
    o.detalBohatera = true;
    const ksztalt = (o.eq as { bron?: NaPostaci } | undefined)?.bron?.ksztalt ?? o.bron;

    // The bow and crossbow occupy both hands. Never duplicate a stowed
    // sidearm on the bow grip. A quiver stays attached to the back.
    const eq = o.eq as Stroj['eq'];
    if (eq?.druga && (ksztalt === 'luk' || ksztalt === 'kusza' || o.oburacz) && eq.druga.ksztalt !== 'kolczan') {
      delete eq.druga;
    }
    o.warstwaBroni = [ksztalt, gear.equip.bron, gear.equip.dystans].join("/");
    o.cyklModelu = 40 / (CHIBI.wysokosc * CHIBI.cyklNaPx);
    const s = JSON.stringify(o);
    if (s === this.stroj) return false;
    this.stroj = s;
    if(this.kierunekPlanu!==-1)pracownia!.przerwijPodejscie();
    this.plan=undefined;this.kierunekPlanu=-1;this.zakretyP01=undefined;
    this.kierKroku = -1;
    this.strojO = o;
    this.dlonLiny = undefined;
    this.cios = undefined;
    this.ostatnieMiecza.length = 0;
    this.smuga.length = 0;
    pracownia!.zapomnijInne(s.slice(0, -1));
    return true;
  }

  private z(dod: Record<string, unknown>) { return Object.assign({}, this.strojO, dod); }
  /** The blow's pose with walking legs (coarser arm poses, see PZ_KROK). */
  private wRuchu(o: Record<string, unknown>, bieg: boolean) {
    const pz = o.poza as { typ: string; a?: number } | undefined;
    const r: Record<string, unknown> = Object.assign({}, o, bieg ? { bieg: 1 } : { chod: 1 });
    if (pz && pz.a !== undefined && PZ_KROK[pz.typ]) r.poza = Object.assign({}, pz, { a: najbl(PZ_KROK[pz.typ], pz.a) });
    return r;
  }
  private maMiecz() {
    const eq = this.strojO.eq as { bron?: NaPostaci } | undefined;
    return this.strojO.bron === 'szabla' || (this.strojO.bron === 'miecz' && (eq?.bron?.ksztalt ?? 'miecz') === 'miecz');
  }
  private rodzajBroni(): Rodzaj { const b = this.strojO.bron; return b === 'luk' ? 'luk' : b === 'kostur' ? 'magia' : 'miecz'; }

  /** Coarse facing and gait frames first. Intermediate angles are requested when they enter view. */
  private zamowRuch() {
    const p = pracownia!;
    // A guaranteed base pose for the current direction, ahead of any speculative animation.
    const q = this.kameraTerenu()?.quarter ?? 0;
    p.klatka(this.strojO, this.katIdx(this.kat - q * Math.PI / 2), 0, 50);
    for (const krok of [16, 8]) for (let k = 0; k < CHIBI.katy; k += krok) {
      const pr = krok === 16 ? 5 : 3;
      if (krok === 16) {
        const przewrot = this.z({ przewrot: true });
        for (let i = 0; i < 8; i++) p.klatka(przewrot, k, i / 8, i === 0 ? 6 : 4.7);
      }
      p.klatka(this.strojO, k, 0, pr + 0.5);
      for (const f of [0, 0.25, 0.5, 0.75]) {
        p.klatka(this.z({ chod: 1 }), k, f, pr);
        p.klatka(this.z({ bieg: 1, pochyl: 0.22 }), k, f, pr - 0.2);
      }
      if (krok === 8 && this.rodzajBroni() !== 'miecz') {
        const rodzaj = this.rodzajBroni() === 'luk' ? 'luk' : 'magia';
        for (const naciag of [0.25, 1]) p.klatka(this.pozaCelowania(rodzaj, naciag), k, 0, 3.2);
      }
      if (krok === 16 && this.strojO.oburacz) {
        // Four coarse directions suffice while exact frames arrive from the worker.
        const ruchy: RuchOburacz[] = this.strojO.oburacz === 'lina' ? ['lina', ...RZUTY] : ['wymach', this.strojO.oburacz === 'miecz' ? 'ukos' : 'ziemia', 'wir'];
        for (const oburacz of ruchy) {
          const probki = ruchLiny(oburacz) ? [0, .2, .6] : oburacz === 'wir' ? [0] : [0, 1 / 3, 2 / 3];
          for (const postep of probki) {
            const c: Cios = { oburacz, rodzaj: 'miecz', wariant: 'A', p: postep, D: 1, kat: 0, pierwszy: true };
            p.klatka(this.pozaCiosu(c).o, k, 0, oburacz === 'ziemia' && postep === 1 / 3 ? 5.2 : 3.35);
          }
        }
      } else if (krok === 16 && this.maMiecz()) {
        for (const miecz of ['ciecie', 'powrot', 'ukos', 'pchniecie'] as const) {
          const c: Cios = { miecz, rodzaj: 'miecz', wariant: 'A', p: 0, D: 0.35, kat: 0, pierwszy: true };
          p.klatka(this.pozaCiosu(c).o, k, 0, 3.35);
        }
      }
    }
  }

  private pozaCelowania(rodzaj: PozaCelowania['rodzaj'], naciag: number) {
    return this.z({ poza: rodzaj === 'luk' ? { typ: 'luk', a: naciag, uniesienie: naciag }
      : { typ: 'cel-czar', a: naciag } });
  }

  private get maPeleryne() {
    const zb = (this.strojO.eq as Stroj['eq'])?.zbroja as NaPostaci | undefined;
    return zb?.ksztalt === 'plaszcz' || zb?.ksztalt === 'plyta';
  }

  /** The cape settling after a stop, only once its frame is ready (never a wait or an older pose instead). */
  private opadPeleryny(now: number, k: number) {
    const i = Math.floor((now - this.opadOd) / OPAD_MS);
    if (i < 0 || i >= OPAD_PELERYNY.length || !this.maPeleryne) return undefined;
    const o = this.z({ oddech: 1, opad: OPAD_PELERYNY[i] });
    return pracownia!.ma(o, k, 0) ? o : undefined;
  }

  private pozaKroku(o: Record<string, unknown>, v: Kierunek, cel: number) {
    const ruch = Math.atan2(v.y, v.x);
    const d = roznicaKata(cel, ruch);
    const granicaPrzod = this.krokCelowania === 'przod' ? 0.92 : 0.69;
    const granicaTyl = this.krokCelowania === 'tyl' ? 2.26 : 2.49;
    this.krokCelowania = Math.abs(d) < granicaPrzod ? 'przod' : Math.abs(d) > granicaTyl ? 'tyl' : 'bok';
    if (this.krokCelowania === 'przod') return { ...o, chod: 1 };
    if (this.krokCelowania === 'tyl') return { ...o, chod: 1, krokTyl: 1 };
    return { ...o, chod: 1, krokBok: Math.sign(d) };
  }

  /** A sprint uses the same upper-body cut. The feet keep the step direction and cadence. */
  private krokAtaku(o: Record<string, unknown>, v: Kierunek, aim: number) {
    const ruch = this.pozaKroku(o, v, aim);
    return this.biegnie ? { ...ruch, bieg: 1 } : ruch;
  }

  atakuj(aim: number, sound?: (remainingMs: number) => void, leadMs = 0, opcje: OpcjeAtaku = {}): boolean {
    if (this.disposed) return false;
    const now = this.scene.time.now;
    if (this.ubierz()) this.zamowRuch();
    this.kat = Math.atan2(Math.cos(aim), Math.sin(aim));
    const rodzaj: Rodzaj = opcje.strzal ?? 'miecz';
    const pace = (this.scene as Phaser.Scene & { player?: Player }).player?.attackCooldown ?? 320;
    let D = Math.min(0.62, Math.max(0.26, (Math.max(80, pace) * 0.85) / 1000 / CHIBI.kontakt));
    let wariant: Cios['wariant'] = 'A', miecz: WariantMiecza | undefined, luk: WariantLuku | undefined;
    const sytuacja = sytuacjaCiosu(aim, opcje.krok);
    if (opcje.oburacz) {
      D = (opcje.czasMs ?? pace) / 1000;
      if (opcje.oburacz === 'wir') wariant = 'wir';
      if (opcje.oburacz === 'ziemia') wariant = 'C';
    } else if (rodzaj === 'miecz') {
      if (opcje.wir) { wariant = 'wir'; D = 0.75; }
      else if (opcje.mocny) { wariant = 'C'; D *= 1.25; }
      else { this.wariantA = now - this.ostatniCios > 1100 ? true : !this.wariantA; wariant = this.wariantA ? 'A' : 'B'; }
      if (this.maMiecz()) {
        if (now - this.ostatniCios > 1100) this.ostatnieMiecza.length = 0;
        miecz = opcje.wir ? 'wirMiecza' : opcje.mocny ? 'znadGlowy' : wybierzCiecie(sytuacja, this.ostatnieMiecza, !!opcje.moznaPchnac);
        if (!opcje.mocny && !opcje.wir) this.ostatnieMiecza = [miecz, ...this.ostatnieMiecza.filter(v => v !== miecz)].slice(0, 8);
        else this.ostatnieMiecza.length = 0;
      }
      this.ostatniCios = now;
    } else {
      D = rodzaj === 'luk' ? 0.5 : 0.55;
      if (rodzaj === 'luk' && opcje.luk) {
        luk = wybierzStrzal(sytuacja, !!opcje.kierowany, !!opcje.specjalny);
        D = luk === 'specjalny' ? 0.46 : luk === 'szybki' ? 0.20 : 0.32;
      }
    }
    this.cios = { rodzaj, oburacz: opcje.oburacz, wariant, p: 0, D, kat: this.kat, miecz, luk, pierwszy: true };
    // Party members see the same blow (src/party/world.ts).
    zapiszAtak(rodzaj === 'luk' ? 'luk' : rodzaj === 'magia' ? 'czar'
      : opcje.mocny || opcje.wir || opcje.oburacz || wariant === 'C' ? 'mocny' : 'cios', this.kat);
    this.ostatniWariant = opcje.oburacz ?? miecz ?? luk ?? (rodzaj === 'miecz' ? wariant : rodzaj);
    this.walkaDo = now + CHIBI.walkaMs;
    this.smuga.length = 0;
    this.attackSound = sound ? { fn: sound, leadMs } : undefined;
    this.emitAttackSound();
    // The cut's frames at this angle (on demand, right away).
    const q = this.kameraTerenu()?.quarter ?? 0;
    const k = this.katIdx(this.kat - q * Math.PI / 2);
    const dlugiMiecz = opcje.oburacz && this.strojO.oburacz === 'miecz' && this.idzie;
    if (opcje.oburacz && !dlugiMiecz) {
      const n = ruchLiny(opcje.oburacz) ? 15 : opcje.oburacz === 'wir' ? 12 : 6;
      for (let i = 0; i < n; i++) {
        const { o, obrot } = this.pozaCiosu({ ...this.cios, p: i / n });
        pracownia!.klatka(o, this.katIdx(this.kat + obrot - q * Math.PI / 2), 0, 34);
      }
      return true;
    }
    if (miecz || dlugiMiecz) {
      // Predict the step at each pose, then request the next quarter-step for speed changes.
      const v = opcje.krok ?? { x: Math.sin(this.biegKatem), y: Math.cos(this.biegKatem) };
      for (const t of probkiCiecia(opcje.oburacz)) {
        const { o, obrot } = this.pozaCiosu({ ...this.cios, p: t });
        const yaw = this.katIdx(this.kat + obrot - q * Math.PI / 2);
        if (this.idzie) {
          const ruch = this.krokAtaku(o, v, aim);
          const f = Math.floor((this.faza + t * D * this.predkoscKroku * CHIBI.cyklNaPx) * 4) % 4 / 4;
          pracownia!.klatka(ruch, yaw, f, t === 0 ? 39 : 35);
          pracownia!.klatka(ruch, yaw, (f + .25) % 1, 33);
        } else pracownia!.klatka(o, yaw, 0, t === 0 ? 39 : 33);
      }
      return true;
    }
    const klatki = this.klatkiCiosu(this.cios);
    if (this.idzie && !luk) {
      const ruch = new Map<string, Record<string, unknown>>();
      for (const a of klatki) { const r = this.wRuchu(a, this.biegnie); ruch.set(JSON.stringify(r), r); }
      for (const r of ruch.values()) for (const f of FAZY_KROKU) pracownia!.klatka(r, k, f, 31);
    }
    if (luk) pracownia!.klatka(klatki[0], k, 0, 38);
    for (const a of klatki) pracownia!.klatka(a, k, 0, 30);
    if (rodzaj === 'magia') this.dodajMagie(now);
    return true;
  }

  private klatkiCiosu(c: Cios): Record<string, unknown>[] {
    if (c.luk) return [0, 0.17, 0.32, 0.50, 0.70, 0.90]
      .map(p => this.pozaCiosu({ ...c, p }).o);
    if (c.rodzaj === 'luk') return [this.z({ poza: { typ: 'luk', a: 1 } }), this.z({ poza: { typ: 'luk', a: 0, puszczona: 1 } })];
    if (c.rodzaj === 'magia') return [this.z({ poza: { typ: 'czar', a: 0 } }), this.z({ poza: { typ: 'czar', a: 1 } })];
    if (c.wariant === 'C') return PZ_CIOS.map((a) => this.z({ poza: { typ: 'cios', a } }));
    return PZ_ZAMACH.map((a) => this.z({ poza: { typ: 'zamach', a } }));
  }

  private emitAttackSound() {
    const c = this.cios, s = this.attackSound;
    if (!c || !s) return;
    const kontakt = c.oburacz ? 1 / 3 : CHIBI.kontakt;
    const remaining = c.miecz ? 0 : Math.max(0, (kontakt - c.p) * c.D * 1000);
    if (remaining > s.leadMs) return;
    this.attackSound = undefined;
    s.fn(remaining);
  }

  private katIdx(kat: number) { const n = CHIBI.katy; return ((Math.round((kat / (Math.PI * 2)) * n) % n) + n) % n; }

  private kameraTerenu() {
    return (this.scene as Phaser.Scene & { kameraTerenu?: KameraTerenu }).kameraTerenu;
  }

  /** The blow's pose for progress p (renderer pose and the yaw offset of the spin). */
  // Share the projectile clock even when the game skips frames.
  postepLiny(p: number) {
    if (!this.cios?.oburacz || !ruchLiny(this.cios.oburacz)) return;
    if (p >= 1) this.cios = undefined;
    else { this.cios.p = p; this.cios.pierwszy = true; }
  }

  get barwyLiny() {
    return (this.strojO.eq as { bron?: NaPostaci } | undefined)?.bron;
  }

  private pozaCiosu(c: Cios): { o: Record<string, unknown>; typ?: string; a?: number; obrot: number; tnie?: boolean } {
    const p = c.p;
    if (c.oburacz) {
      const { obrot, tnie, ...ustawienie } = pozaOburacz(c.oburacz, p);
      return { o: this.z(ustawienie), obrot, tnie };
    }
    if (c.miecz) {
      const { poza, pochyl, wykrok, wyp, obrot, tnie } = pozaMiecza(c.miecz, p);
      return { o: this.z({ poza, pochyl, wykrok, wypad: wyp }), obrot, tnie };
    }
    if (c.luk) {
      const specjalny = c.luk === 'specjalny';
      const uniesienie = p < 0.44 ? 1 : p < 0.78 ? 0.65 : 0.25;
      const poza = { typ: 'luk', a: 0, uniesienie, puszczona: 1, odrzut: p < 0.16 ? (specjalny ? 1 : .55) : 0 };
      const postawa = c.luk === 'odwrot' ? { chod: 1, krokTyl: 1, pochyl: -.12, wykrok: -.34 }
        : c.luk === 'bok' ? { chod: 1, wykrok: .27 } : c.luk === 'bieg' ? { chod: 1, pochyl: .19, wykrok: .27 }
          : specjalny ? { wykrok: .76, pochyl: -.12 } : { wykrok: c.luk === 'w_miejscu' ? .31 : .05 };
      return { o: this.z({ poza, ...postawa }), obrot: 0 };
    }
    if (c.rodzaj === 'luk') return { o: p < 0.14 ? this.z({ poza: { typ: 'luk', a: 1 } }) : p < 0.7 ? this.z({ poza: { typ: 'luk', a: 0, puszczona: 1 } }) : this.z({ poza: { typ: 'luk', a: 0 } }), obrot: 0 };
    if (c.rodzaj === 'magia') return { o: this.z({ poza: { typ: 'czar', a: p < 0.18 ? 0 : 1 } }), obrot: 0 };
    if (c.wariant === 'wir') { const e = gladko(0.05, 0.85, p); return { o: this.z({ poza: { typ: 'zamach', a: 1.5 } }), typ: 'zamach', a: 1.5, obrot: e * Math.PI * 2 }; }
    if (c.wariant === 'C') {
      const a = p < 0.25 ? -0.9 : p < 0.4 ? -0.9 + ((p - 0.25) / 0.15) * 3 : 2.1;
      return { o: this.z({ poza: { typ: 'cios', a: najbl(PZ_CIOS, a) } }), typ: 'cios', a, obrot: 0 };
    }
    let a = p < 0.2 ? -0.9 : p < 0.55 ? -0.9 + ((p - 0.2) / 0.35) * 4.2 : 3.3;
    if (c.wariant === 'B') a = 2.4 - a; // the same cut walked back: right ← left
    return { o: this.z({ poza: { typ: 'zamach', a: najbl(PZ_ZAMACH, a) } }), typ: 'zamach', a, obrot: 0 };
  }

  /** Local point of the hero (renderer units = world px) → map px, relative to the feet. */
  private rzut(l: number[], yaw: number) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const w0 = c * l[0] + s * l[2], w2 = -s * l[0] + c * l[2];
    const k = 0.5 * this.skala * (CHIBI.wysokosc / 20);
    return { x: w0 * k, y: -(l[1] * cE - w2 * sE) * k, z: l[1] * sE + w2 * cE };
  }

  // Emit each segment once at a fixed angular resolution, even at a low frame rate.
  private prowadzSmuge(c: Cios, ruch: Ciecie, player: Player, q: number, now: number) {
    const liczba = ruch === 'wir' || ruch === 'wirMiecza' ? 42 : 20;
    const doProbki = Math.floor(postepCiecia(ruch, c.p) * liczba);
    const od = (c.probka ?? -1) + 1;
    if (od > doProbki) return;
    const relief = this.kameraTerenu()?.relief;
    const sk = relief?.active ? 1 + .14 * relief.delta(player.x, player.y).amount : 1;
    const bron = (this.strojO.eq as { bron?: NaPostaci } | undefined)?.bron;
    const stopy = 8 * SKALA_POSTACI * this.skala;
    for (let i = od; i <= doProbki; i++) {
      const krok = torCiecia(ruch, i / liczba);
      const kat = c.kat + krok.obrot - q * Math.PI / 2;
      const punkty = punktyCiecia(bron, krok, ruch === 'pchniecie');
      const t = this.rzut(punkty.koniec, kat), m = this.rzut(punkty.srodek, kat);
      const a = rotate(t.x * sk, stopy + t.y * sk, -q);
      const b = rotate(m.x * sk, stopy + m.y * sk, -q);
      this.smuga.push({ x: player.x + a.x, y: player.y + a.y, ix: player.x + b.x, iy: player.y + b.y,
        t: now - (doProbki - i) * 6, przod: t.z >= 1, sztych: ruch === 'pchniecie' });
    }
    c.probka = doProbki;
  }

  private biwak?: Klatka;

  // Stay on the last rendered pose if the worker is late. Props use the same clock.
  pozaBiwaku(t?: number) {
    if (t === undefined) { this.biwak = undefined; return true; }
    if (this.ubierz()) this.zamowRuch();
    this.cios = undefined;
    this.smuga.length = 0;
    const klatka = (n: number, priority: number) => {
      const poza = pozaBiwaku(n, !!gear.equip.helm);
      return pracownia!.klatka(this.z({ biwak: { ...poza, blask: postep(n,10,15) } }), 0, 0, priority);
    };
    const n = Math.min(SEN, Math.floor(t));
    const kl = klatka(n, 60);
    for (let i=n+1; i<=Math.min(n+4,SEN); i++) klatka(i, 55);
    if (kl) this.biwak = kl;
    return !!kl;
  }

  // Four requests per approach frame. On opening the menu promote both mounts.
  // Never run speculative vehicle work on the page if workers are unavailable.
  przygotujPojazdy(kat?:number,menu=false){
    if(this.disposed || !pracownia || !this.stroj)return;
    if(kat===undefined || this.p01.typ){
      if(this.kierunekPlanu!==-1){
        this.plan=undefined;this.kierunekPlanu=-1;
        if(!this.p01.typ)pracownia.przerwijPodejscie();
      }
      return;
    }
    const q=this.kameraTerenu()?.quarter??0;
    const k=(Math.round(kat*8/Math.PI)-4*q+32)%16*4;
    if(this.kierunekPlanu!==k || menu){
      const teraz=performance.now();
      if(!menu && this.kierunekPlanu!==-1 && teraz<this.zmianaPlanu)return;
      if(this.kierunekPlanu!==k)pracownia.przerwijPodejscie();
      pracownia.zacznijPodejscie();
      this.kierunekPlanu=k;
      this.zmianaPlanu=teraz+350;
      this.plan=planWypozyczalni(k);
    }
    for(let n=0;this.plan && n<(menu?18:4);n++){
      const zad=this.plan.next();
      if(zad.done){this.plan=undefined;break;}
      const {poza,kier,faza,pr}=zad.value;
      pracownia.klatka(this.z({jazda:poza}),kier,faza,menu?pr+12:pr);
    }
  }
  private przygotujRower(){
    if(!pracownia)return;
    if(this.zakretyP01===this.stroj)return;
    this.zakretyP01=this.stroj;
    for(const [od,krok,pr] of [[0,8,28.8],[4,8,28.6],[2,4,28.4]])
      for(let i=od;i<CHIBI.katy;i+=krok)
        for(const strona of [-1,1]){
          const f=zakret(strona);
          pracownia.klatka(this.z({jazda:f.poza}),i,f.faza,pr);
        }
  }

  update(player: Player, dt: number, cel?: PozaCelowania, przebyty?: Kierunek) {
    if (this.disposed) return;
    this.para?.setVisible(false);
    const now = this.scene.time.now;
    if (this.ubierz()) this.zamowRuch();
    this.ped?.clear();
    this.cien?.setVisible(false);
    if (player.isDead) { this.smuga.length = 0; this.cios = undefined; this.schowaj(player); return; }
    const poprzedni = this.ostatnio;
    this.ostatnio = { x: player.x, y: player.y };
    const krok = przebyty ?? (poprzedni ? { x: player.x - poprzedni.x, y: player.y - poprzedni.y } : { x: 0, y: 0 });
    const dlugosc = Math.hypot(krok.x, krok.y);
    const v = dt > 0 && dlugosc < 1000 * dt ? dlugosc / dt : 0;
    const idzie = v > 1;
    const kierunek = idzie ? Math.atan2(krok.x, krok.y) : Math.atan2(player.facing.x, player.facing.y);
    if (idzie && !this.idzie) {
      this.startKroku = now;
      this.biegKatem = kierunek;
    } else if (idzie && Math.abs(roznicaKata(this.biegKatem, kierunek)) > 1.9) {
      this.ostatniZwrot = now;
    } else if (!idzie && this.idzie) {
      this.zatrzyma = now + 100;
      this.opadOd = this.zatrzyma;
    }
    const bieg = idzie && v >= player.speed * (CHIBI.biegOd + (this.biegnie ? -0.07 : 0.05));
    this.idzie = idzie;
    this.biegnie = bieg;
    this.predkoscKroku = v;
    const poprzedniKat = this.kat;
    const zgloszonyKat = cel ? Math.PI / 2 - cel.kat : this.cios ? this.cios.kat : kierunek;
    const doSkretu = roznicaKata(this.kat, zgloszonyKat);
    this.kat = cel ? zgloszonyKat : this.kat + doSkretu * (1 - Math.exp(-dt * CHIBI.obrot));
    const prowadziGlowa = Math.abs(doSkretu) > 0.2 ? Math.sign(doSkretu) * 0.32 : 0;
    if (idzie) {
      this.biegKatem = kierunek;
      this.faza = (this.faza + dlugosc * CHIBI.cyklNaPx) % 1;
      if (!this.p01?.typ && Math.floor(this.faza * 2) !== Math.floor(this.ostatniaFaza * 2)) this.onKrok?.();
      this.ostatniaFaza = this.faza;
    }
    if (!cel && Math.abs(roznicaKata(poprzedniKat, this.kat)) > 0.5) this.krokCelowania = 'przod';
    // The blow's own clock (held during a hit stop).
    const c = this.cios;
    if (c) {
      if (!c.pierwszy && now >= this.zamrozDo) c.p += dt / c.D;
      c.pierwszy = false;
      if (c.p >= 1) this.cios = undefined;
    }
    this.emitAttackSound();
    let o: Record<string, unknown>, faza = 0, yaw = this.kat;
    const cc = this.cios;
    let poza: ReturnType<LudzikChibi['pozaCiosu']> | undefined;
    if (cc) {
      poza = this.pozaCiosu(cc);
      o = poza.o;
      yaw = cc.kat + poza.obrot;
      if (cc.rodzaj === 'miecz' && cc.oburacz !== 'ziemia') this.efektyCiosu(cc, player, now);
    } else if (cel) {
      const naciag = cel.uniesienie < 0.44 ? 0.25 : cel.uniesienie < 0.84 ? 0.65 : 1;
      o = this.pozaCelowania(cel.rodzaj, naciag);
      if (cel.ustalenie < 0.6 && naciag === 1) o = { ...o, pochyl: 0.06 };
      if (idzie) {
        o = this.pozaKroku(o, krok, cel.kat);
        faza = Math.floor(this.faza * 4) / 4;
      }
    } else if (idzie) {
      o = bieg ? this.z({ bieg: 1, pochyl: 0.22 }) : this.z({ chod: 1 });
      if (now - this.startKroku < 140) o = { ...o, pochyl: 0.28 };
      if (now - this.ostatniZwrot < 115) o = { ...o, przycup: 1 };
      if (prowadziGlowa) o = { ...o, glowaSkret: prowadziGlowa };
      faza = Math.floor(this.faza * CHIBI.fazyChodu) / CHIBI.fazyChodu;
    } else if (now < this.zatrzyma && !cc) {
      o = this.z({ chod: 1, przycup: 1 });
      faza = Math.floor(this.faza * 4) / 4;
    } else if (this.opadPeleryny(now, this.katIdx(yaw - (this.kameraTerenu()?.quarter ?? 0) * Math.PI / 2))) {
      o = this.opadPeleryny(now, this.katIdx(yaw - (this.kameraTerenu()?.quarter ?? 0) * Math.PI / 2))!;
    } else if (now < this.walkaDo) {
      // Combat stance: hopping on the spot (the mage floats), weapon ready.
      const i = Math.floor(now / 120) % 4;
      const r = this.rodzajBroni();
      if (this.strojO.oburacz) {
        o = this.z({ oddech: 1 });
        faza = i / 4;
      } else if (this.maMiecz()) {
        const { poza, pochyl, wykrok } = pozaMiecza(wybierzCiecie('stoi', this.ostatnieMiecza, false), -1);
        o = this.z({ poza, pochyl, wykrok, oddech: 1 });
        faza = Math.floor((now % 2400) / 600) / 4;
      } else {
        o = r === 'magia' ? this.z({ unos: [0.3, 0.9, 1.5, 0.9][Math.floor(now / 220) % 4] })
          : r === 'luk' ? this.z({ poza: { typ: 'luk', a: 0 }, unos: HOP[i][0], sy: HOP[i][1] })
            : this.z({ poza: { typ: 'gotow' }, unos: HOP[i][0], sy: HOP[i][1] });
      }
    } else {
      const idle = now % 7800;
      o = idle > 7000 ? this.z({ oddech: 1, glowaSkret: 0.32 }) : this.z({ oddech: 1 });
      faza = Math.floor((now % 2800) / 700) / 4;
    }
    // Out of breath: bent over, chest heaving.
    if (now < player.zadyszkaDo && !cc && !idzie) {
      o = this.z({ pochyl: 0.5, wykrok: 0.3, oddech: 1 });
      faza = Math.floor((now % 640) / 160) / 4;
    }
    const kamera = this.kameraTerenu();
    const unik = now < player.unikDo;
    const t = unik ? (now - player.unikStart) / (player.unikDo - player.unikStart) : 0;
    const luk = 4 * t * (1 - t);
    if (unik) {
      yaw = Math.atan2(player.unikX, player.unikY);
      const roll = player.unikTyp === 0;
      o = roll ? this.z({ przewrot: true }) : this.z({ bieg: 1, pochyl: 0.22 });
      // Hold the initial squat and return to it before standing.
      faza = roll ? (Math.round(Phaser.Math.Clamp((t - .1) / .8, 0, 1) * 8) % 8) / 8 : Math.floor(t * 8) % 4 / 4;
    }
    const q = kamera?.quarter ?? 0;
    if (this.stronaSmugi !== q) {
      this.smuga.length = 0;
      this.stronaSmugi = q;
    }
    const lukCiecia = cc?.miecz ?? (this.strojO.oburacz === 'miecz' && cc?.oburacz
      ? cc.oburacz === 'ukos' ? 'ukosOburacz' : cc.oburacz === 'wymach' || cc.oburacz === 'wir' ? cc.oburacz : undefined
      : undefined);
    if (cc && lukCiecia) this.prowadzSmuge(cc, lukCiecia, player, q, now);
    const k = this.katIdx(yaw - q*Math.PI/2);
    const p = pracownia!;
    let kl: Klatka | undefined;
    const jazda = this.p01?.krok(dt, idzie ? dlugosc*40/(CHIBI.wysokosc*this.skala) : 0, kierunek);
    const komin=jazda?.poza.typ==='hulajnoga' && !this.p01.zimnyPiec && !jazda.poza.zejscie ? jazda.kat : undefined;
    if(komin!==undefined) this.obloczkiPary??=new Para();
    this.obloczkiPary?.krok(dt,komin,krok.x,krok.y,this.skala);
    if(komin===undefined && !this.obloczkiPary?.dymki.length) this.obloczkiPary=undefined;
    const animacja = !jazda && !!(cc || cel) && !unik && !this.biwak;
    const atakWRuchu = idzie && animacja;
    if (jazda) {
      const luk=jazda.poza.luk;
      const krokKata=luk ? 2 : 4;
      const kier = Math.round((jazda.kat-q*Math.PI/2)*CHIBI.katy/(Math.PI*2*krokKata))*krokKata;
      const kierIdx=(kier%CHIBI.katy+CHIBI.katy)%CHIBI.katy;
      // Preserve the outfit prefix for the shared worker queue, LRU and IndexedDB.
      // Weapon layers are removed on the renderer's copy, never in the inventory.
      const cykl = this.stroj + jazda.poza.typ + kierIdx + '/' + (luk??0);
      const zmiana = this.cyklP01 !== cykl;
      if (zmiana) {
        p.zmianaPojazdu(jazda.poza.typ,kierIdx);
        // A short approach may have prepared only the mounting steps. Promote
        // all departure headings of the chosen model ahead of extra phases.
        if(!this.cyklP01){
          for(const f of kierunkiJazdy(Math.round(kierIdx/4)*4%64,[jazda.poza.typ]))
            p.klatka(this.z({jazda:f.poza}),f.kier,f.faza,29.3+(f.pr-15)*.6);
        }
        if (jazda.poza.typ!=='rower') this.zakretyP01=undefined;
        else this.przygotujRower();
        this.postojP01 = undefined;
      }
      if(luk){
        // Keep the inside pedal raised for the entire curve. Wheel phase is
        // independent and is composited below, including on the very first turn.
        const f=zakret(Math.sign(luk));
        kl=p.naLuku(this.z({jazda:f.poza}),kierIdx,f.faza);
      }else kl = p.klatka(this.z({jazda:jazda.poza}), kierIdx, jazda.faza, 49);
      // A coasting substitute would erase the entire kick on a slow device.
      // Resolve at most one extra pose per heading, even when every phase misses.
      if (!kl && jazda.poza.typ==='hulajnoga' && jazda.poza.kop>0) {
        const f=odepchniecieAwaryjne();
        kl=p.naLuku(this.z({jazda:f.poza}),kierIdx,f.faza);
      }
      if (kl) jazda.gotowa();
      else if (idzie && !jazda.poza.zejscie) {
        // Until the desired phase arrives, prefer a nearby phase at this exact heading.
        let odleglosc = Infinity;
        for (const f of this.p01!.cykl()) {
          const d = Math.abs(f.faza-jazda.faza);
          const blad = Math.min(d,1-d);
          if (blad >= odleglosc) continue;
          const kadr = p.ma(this.z({jazda:f.poza}), kierIdx, f.faza);
          if (kadr) { kl = kadr; odleglosc = blad; }
        }
      }
      if(!kl && idzie && !jazda.poza.zejscie && !jazda.poza.podpora)
        kl=p.naLuku(this.z({jazda:jazda.poza}),kierIdx,jazda.faza);
      const postoj = cykl + '/' + jazda.faza;
      if (!idzie && this.postojP01 !== postoj) {
        this.postojP01 = postoj;
        for (const f of this.p01!.ruszanie()) p.klatka(this.z({jazda:f.poza}), kierIdx, f.faza, 29);
        for (let i=1;i<=8;i++) {
          const poza={...jazda.poza, zejscie:i/8, podpora:1};
          p.klatka(this.z({jazda:poza}), kierIdx, jazda.faza, 29);
        }
      }
      if (zmiana) {
        this.cyklP01 = cykl;
        // During a turn favour the next headings over unused phases of a passing heading.
        if(luk) {
          const f=zakret(Math.sign(luk));
          for(const d of [0,2,4,6,8]) {
            const next=(kierIdx+CHIBI.katy+d*Math.sign(luk))%CHIBI.katy;
            p.klatka(this.z({jazda:f.poza}),next,f.faza,29.8-d*.05);
          }
        } else for (const f of this.p01!.cykl()) p.klatka(this.z({jazda:f.poza}), kierIdx, f.faza, 28, CHIBI.detal, 'B', true);
      }
    } else {
      if(this.cyklP01){
        p.zmianaPojazdu();
        this.cyklP01=this.zakretyP01=undefined;
      }
      if (idzie && !unik && !this.biwak) {
        // Precompute only the current gait and heading. Get both contacts and
        // passing poses first, then fill the gaps while the player keeps going.
        const kier = Math.round(this.katIdx(kierunek - q * Math.PI / 2) / 4) * 4 % CHIBI.katy;
        const klucz = kier + (bieg ? CHIBI.katy : 0);
        if (klucz !== this.kierKroku) {
          this.kierKroku = klucz;
          p.zmianaKierunku();
          const ruch = this.z(bieg ? { bieg: 1, pochyl: .22 } : { chod: 1 });
          for (let n = 4; n <= CHIBI.fazyChodu; n *= 2) {
            const od = Math.floor(this.faza * n);
            for (let i = 0; i < n; i++) {
              const j = (od + i) % n;
              if (n === 4 || j % 2) p.klatkaKroku(ruch, kier, j / n, n === 4 ? 42 : n === 8 ? 29 : 18);
            }
          }
          if (this.maPeleryne) for (const opad of OPAD_PELERYNY) p.klatkaKroku(this.z({ oddech: 1, opad }), kier, 0, 17);
        }
      }
      if (this.biwak) kl = this.biwak;
      else if (unik) {
        const bok = Math.round(k / 8) * 8 % CHIBI.katy;
        kl = p.klatka(o, bok, faza, 44) ?? this.najblizsza(o, bok, faza, 16);
        if (!kl && player.unikTyp === 0) kl = p.klatka(o, bok, 0, 45) ?? this.najblizsza(o, bok, 0, 16);
      } else if (atakWRuchu) {
        // Prefer the full torso turn. On a cache miss the arms still follow
        // the blade path on top of a walking body at the same stride phase.
        const ruch = cc ? this.krokAtaku(o, krok, Math.PI / 2 - cc.kat) : o;
        faza = Math.floor(this.faza * 4) / 4;
        kl = p.klatka(ruch, k, faza, 40) ?? this.najblizsza(ruch, k, faza, 4);
        if (cc && (cc.miecz || cc.oburacz)) {
          const ahead = Math.min(.09, cc.D * (1 - cc.p));
          const next = this.pozaCiosu({ ...cc, p: cc.p + ahead / cc.D });
          const step = Math.floor((this.faza + ahead * v * CHIBI.cyklNaPx) * 4) % 4 / 4;
          p.klatka(this.krokAtaku(next.o, krok, Math.PI / 2 - cc.kat),
            this.katIdx(cc.kat + next.obrot - q * Math.PI / 2), step, 38);
        }
        if (!kl) {
          const bazowy = bieg ? this.z({ bieg: 1, pochyl: .22 }) : this.z({ chod: 1 });
          const kier = this.katIdx(kierunek - q * Math.PI / 2);
          kl = p.klatka(bazowy, kier, faza, 42) ?? this.najblizsza(bazowy, kier, faza, 8);
          // During a cold walk/run transition, reuse the other gait at the same phase.
          if (!kl) kl = this.najblizsza(bieg ? this.z({ chod: 1 }) : this.z({ bieg: 1, pochyl: .22 }), kier, faza, 8);
          if (!kl) for (const offset of [.25, .75, .5]) {
            kl = this.najblizsza(bazowy, kier, (faza + offset) % 1, 8);
            if (kl) break;
          }
          // On a sudden reversal use a prepared step at the nearest heading
          // until the new profile is ready, not the last dodge or idle texture.
          kl ??= this.najblizsza(bazowy, kier, faza)
            ?? this.najblizsza(bieg ? this.z({ chod: 1 }) : this.z({ bieg: 1, pochyl: .22 }), kier, faza)
            ?? this.krokGdziekolwiek(bazowy, kier)
            ?? p.zastepczyKrok(this.strojO.plec === 'k' ? 'k' : 'm', kier, faza)
            ?? this.najblizsza(this.strojO, kier, 0);
        }
      } else if (cc && (cc.miecz || cc.luk || cc.oburacz)) {
        kl = p.klatka(o, k, 0, 37) ?? this.najblizsza(o, k, 0, 8);
        if (!kl && poza?.tnie) {
          const kontakt = this.pozaCiosu({ ...cc, p: cc.oburacz ? 1 / 3 : 0 }).o;
          kl = p.ma(kontakt, k, 0) ?? this.najblizsza(kontakt, k, 0, 8);
        }
      } else if (cc) {
        kl = p.klatka(o, k, 0, 37) ?? this.najblizsza(o, k, 0, 6);
      } else if (cel && !cc) {
        const stoj = this.pozaCelowania(cel.rodzaj, cel.uniesienie < 0.55 ? 0.25 : 1);
        const ka = Math.round(k / 4) * 4 % CHIBI.katy;
        kl = p.klatka(o, ka, faza, 36) ?? p.klatka(stoj, ka, 0, 35)
          ?? this.najblizsza(stoj, ka, 0, 5);
      } else if (idzie) {
        const bazowy = this.z(bieg ? { bieg: 1, pochyl: .22 } : { chod: 1 });
        const kier = Math.round(k / 4) * 4 % CHIBI.katy;
        // Do not fill the cache with start/turn variants for every fleeting angle.
        kl = p.klatkaKroku(bazowy, kier, faza, 32);
        if (o.przycup || o.glowaSkret || o.pochyl !== bazowy.pochyl) {
          kl = p.klatkaKroku(o, kier, Math.floor(faza * 4) / 4, 19) ?? kl;
        }
        if (!kl) {
          const f = Math.floor(faza * 4) / 4;
          kl = p.ma(bazowy, kier, Math.floor(faza * 8) / 8)
            ?? this.najblizsza(bazowy, kier, f, 8)
            ?? this.najblizsza(this.z(bieg ? { chod: 1 } : { bieg: 1, pochyl: .22 }), kier, f, 8);
          // Keep a moving pose through a cold turn, including immediately after a hit.
          if (!kl) for (const offset of [.25, .75, .5]) {
            kl = this.najblizsza(bazowy, kier, (f + offset) % 1, 8);
            if (kl) break;
          }
          // Still nothing: any computed step of this outfit, then the atlas's stand-in walker – never standing.
          kl ??= this.krokGdziekolwiek(bazowy, kier) ?? this.krokGdziekolwiek(this.z(bieg ? { chod: 1 } : { bieg: 1, pochyl: .22 }), kier)
            ?? p.zastepczyKrok(this.strojO.plec === 'k' ? 'k' : 'm', kier, faza);
        }
      } else kl = p.klatka(o, k, faza, 20);
      // A ready pose facing backwards is worse than a neutral one at the correct angle.
      if (!kl && cc && !atakWRuchu) {
        const prosto = this.katIdx(cc.kat - q*Math.PI/2);
        kl = this.najblizsza(this.strojO, prosto, 0, 8) ?? p.klatka(this.strojO, prosto, 0, 36);
      }
      if (!kl && !atakWRuchu && (!idzie || cc || cel || unik)) kl = this.najblizsza(o, k, faza, 8) ?? this.najblizsza(idzie ? this.z(bieg ? { bieg: 1, pochyl: 0.22 } : { chod: 1 }) : this.strojO, k, faza) ?? this.najblizsza(this.strojO, k, 0);
      if (cc?.oburacz === 'ziemia' && !cc.uderzyl && cc.p >= 1 / 3) {
        const punkt = kl?.ostrze?.kontakt ? kl.ostrze.koniec
          : rzutKontaktu(this.pozaCiosu({ ...cc, p: 1 / 3 }).o, k * 2 * Math.PI / CHIBI.katy, CHIBI.detal);
        if (punkt) {
          const delta = kamera?.relief?.delta(player.x, player.y);
          const skala = MAPA_NA_TEKSEL * this.skala * (kamera?.relief?.active ? 1 + .14 * (delta?.amount ?? 0) : 1);
          this.efektyCiosu(cc, player, now, rotate(punkt.x * skala, 8 * SKALA_POSTACI * this.skala + punkt.y * skala, -q));
        }
      }
      // A cache miss is not a request to bring back the legacy player sheet.
      // Keep following the player with the last complete pose during a gear swap.
      // Walking must never show a standing frame (owner, 20 Dec 2026): the stand-in walker before the last frame.
      if (!kl && idzie && !unik && !this.biwak) kl = p.zastepczyKrok(this.strojO.plec === 'k' ? 'k' : 'm', k, faza);
    }
    let gestIndex: number|null = null;
    if (import.meta.env.VITE_NEAR === '1' && ownGesture) {
      if (jazda || unik || cc || cel || this.biwak || idzie || player.isDead) setOwnGesture();
      else {
        const gest = ownGesture.sample(this.strojO, (o,pr)=>p.klatka(o,k,0,pr,CHIBI.detal,'D03'), true, performance.now());
        if (gest) { kl = gest; gestIndex = ownGesture.index; }
        if (ownGesture.done) setOwnGesture();
      }
    }
    kl ??= this.ostatniaKlatka;
    if (!kl) {
      // Preserve the base hero when the atlas is unavailable.
      if (!p.atlasNiedostepny('ludzie') && performance.now() - this.start < CHIBI.czekajMs) { player.setVisible(false); this.pokazany = true; this.image?.setVisible(false); }
      else this.schowaj(player);
      return;
    }
    // Frames of another render height (the atlas's stand-in walker) keep the same size on the map.
    const naTeksel = kl.H && kl.H !== CHIBI.detal ? .5 * CHIBI.wysokosc / kl.H : MAPA_NA_TEKSEL;
    const sc = naTeksel * this.skala, stopaTekstury = 8 * SKALA_POSTACI / naTeksel;
    if (!this.image || !this.image.scene) {
      this.image = this.scene.add.image(player.x, player.y, kl.klucz);
      this.image.setData('chibiObraz', true).setData('chibiStopa', STOPA_TEKSTURY);
    }
    if (import.meta.env.VITE_NEAR === '1' && this.image.getData('nearGesture') !== gestIndex)
      this.image.setData('nearGesture',gestIndex);
    const stopy = player.y + 8 * SKALA_POSTACI * this.skala;
    let tekstura = kl.klucz;
    if(kl.kola && jazda){
      const kola=this.kola??=new KolaRoweru(this.scene.textures);
      tekstura=kola.narysuj(kl,kl.kola.yaw,kl.kola.luk,this.p01.drogaKol,kl.kola.hulajnoga);
    }
    let dynamiczna: ReturnType<typeof narysujBron> | undefined;
    if (animacja && kl.baza && kl.baza.bron === this.strojO.warstwaBroni) {
      // Only one small mutable texture per hero. The normal sprite owns
      // camera rotation, fog, immersion, tint, shadow and draw order.
      if (!this.ciecie) {
        const tex = this.scene.textures.createCanvas(Phaser.Utils.String.UUID(), kl.w, kl.h)!;
        tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
        this.ciecie = { tekstura: tex, obraz: new ImageData(kl.w, kl.h) };
      }
      const { tekstura: tex, obraz } = this.ciecie;
      dynamiczna = narysujBron(kl.baza, obraz, kl.ox, kl.oy, CHIBI.detal/20,
        this.strojO as Stroj, { ciecie: lukCiecia, p: cc?.p ?? 0, kat: (cc?.kat ?? yaw) - q*Math.PI/2,
          poza: o.poza, obrot: poza?.obrot ?? 0, pochyl: Number(o.pochyl ?? 0),
          cel: cc ? undefined : cel?.uniesienie, oburacz: cc?.oburacz });
      tex.context.putImageData(obraz,0,0);
      tex.refresh();
      tekstura = tex.key;
    }
    this.image.setTexture(tekstura).setScale(sc).setOrigin(kl.ox / kl.w, (kl.oy - stopaTekstury) / kl.h)
      .setPosition(player.x, player.y).setDepth(player.depth).setAlpha(player.alpha).setVisible(true);
    if(player.immersion) this.image.setCrop(0,0,kl.w,Math.max(1,kl.oy-player.immersion/sc));
    else if(this.image.isCropped) this.image.setCrop();
    this.image.setRotation(0);
    const lift = rotate(.27*player.lift,-player.lift,-q);
    if (player.lift) this.image.setPosition(player.x+lift.x,player.y+lift.y);
    if (this.obloczkiPary?.dymki.length) {
      const para = this.para ??= this.scene.add.graphics();
      para.clear().setPosition(this.image.x,this.image.y).setRotation(-q*Math.PI/2)
        .setDepth(player.depth-.015).setAlpha(player.alpha).setVisible(true);
      const stopa=8*SKALA_POSTACI*this.skala;
      this.obloczkiPary.rysuj((d,wys,promien,a)=>{
        const w=d.wzor;
        const dryf=d.wiek*(w.dryf+.52*Math.sin(w.faza+d.wiek*4))*this.skala;
        const {x,y:od}=rotate(d.x+dryf,d.y,q);
        const y=stopa+od*sE-(12*.6*cE+wys)*this.skala, r=promien*this.skala;
        para.fillStyle(0xafcdd4,a*.33).fillCircle(x,y,r*1.14)
          .fillStyle(0xe5f6fa,a*.68).fillCircle(x,y,r*.84);
        for(const f of w.platki) para.fillStyle(f.y>0?0xc2dce6:0xffffff,a*.59)
          .fillCircle(x+r*f.x,y+r*f.y,r*f.r);
      });
    }
    // Ground plane follows the feet, never the airborne image. The inner patch anchors the boots.
    if (!player.immersion && !this.biwak && player.alpha > 0) {
      // KameraTerenu sorts by the rotated object origin. Use the same origin as
      // the hero and draw the patch at a local offset, also in the two side views.
      const stopa = 8 * SKALA_POSTACI;
      const cien = this.cien ??= this.scene.add.graphics()
        .fillStyle(0x180f26, .62).fillEllipse(0, stopa + .38, 8.65, 2.60)
        .fillStyle(0x130d22, .34).fillEllipse(0, stopa + .48, 4.85, 1.46);
      const skok = unik && player.unikTyp === 1 ? luk : 0;
      const krok = idzie && !unik ? Math.sin(this.faza * Math.PI * 4) * .025 : 0;
      cien.setPosition(player.x + lift.x, player.y + lift.y)
        .setRotation(-q * Math.PI / 2).setDepth(player.depth - .03)
        .setScale(this.skala * (1 + krok - skok * .29), this.skala).setAlpha(player.alpha * (1 - skok * .48))
        .setVisible(true);
    }
    if (unik) {
      const {x: ux, y: uy} = rotate(player.unikX, player.unikY, q);
      const roll = player.unikTyp === 0, skok = player.unikTyp === 1;
      if (!roll) {
        const off = rotate(0, -(skok ? 10 : 1.6) * luk, -q);
        this.image.setPosition(player.x + off.x + lift.x, player.y + off.y + lift.y);
        if (skok) this.image.setRotation(ux * (t - .5) * luk * .8);
      }
      const g = this.ped ??= this.scene.add.graphics();
      g.setPosition(lift.x,lift.y).setDepth(player.depth - .02);
      if (!roll && !skok) for (let i=-2; i<=2; i++) {
        const d = 3 + ((i+2)*3 + t*8) % 6, len = luk * (16 - 3*Math.abs(i));
        const start = rotate(-ux*d-uy*i*2.7, -uy*d+ux*i*2.7 - 2, -q);
        const x=player.x+start.x, y=player.y+start.y;
        g.lineStyle(i%2 ? .75 : 1, i%2 ? 0xffcb69 : 0xfff4db, .85*luk)
          .lineBetween(x,y,x-player.unikX*len,y-player.unikY*len);
      }
    }
    // Test counter: frames shown while plainly walking that are not walking frames (must stay 0).
    if (!jazda && idzie && !unik && !this.biwak && !cc && !cel && !kl.ruch) this.image.setData('chibiStoiWRuchu', (this.image.getData('chibiStoiWRuchu') ?? 0) + 1);
    if (this.ostatniaKlatka !== kl) {
      p.trzymaj(kl);
      if (this.ostatniaKlatka) p.zwolnij(this.ostatniaKlatka);
      this.ostatniaKlatka = kl;
    }
    if (player.isTinted) this.image.setTint(player.tintTopLeft); else this.image.clearTint();
    player.setVisible(false);
    this.pokazany = true;
    const lina = dynamiczna?.lina ?? kl.lina;
    this.dlonLiny = lina ? rotate(lina.x * sc, stopy - player.y + lina.y * sc, -q) : undefined;
    const ostrze = dynamiczna?.ostrze ?? kl.ostrze;
    // The visible frame and the ribbon use the same blade endpoints, including its body pose.
    if (!lukCiecia && cc?.oburacz && poza?.tnie && ostrze) {
      const delta = kamera?.relief?.delta(player.x, player.y);
      const skala = sc * (kamera?.relief?.active ? 1 + .14 * (delta?.amount ?? 0) : 1);
      const wMapie = (p: PunktOstrza) => rotate(p.x * skala, stopy - player.y + p.y * skala, -q);
      const t = wMapie(ostrze.koniec), m = wMapie(ostrze.srodek);
      const last = this.smuga.at(-1);
      if (!last || Math.hypot(last.x - player.x - t.x, last.y - player.y - t.y) > 0.15) {
        this.smuga.push({ x: player.x + t.x, y: player.y + t.y, ix: player.x + m.x, iy: player.y + m.y,
          t: now, przod: ostrze.koniec.z >= -1 });
      }
    } else if (cc && poza && poza.typ && poza.a !== undefined) {
      const tnie = cc.wariant === 'wir' ? cc.p > 0.05 && cc.p < 0.88 : cc.wariant === 'C' ? cc.p > 0.24 && cc.p < 0.42 : cc.p > 0.19 && cc.p < 0.57;
      if (tnie) {
        const pz = { typ: poza.typ, a: poza.a };
        const t = this.rzut(czubek(pz), yaw), m = this.rzut(kula(pz), yaw);
        const mid = { x: m.x + (t.x - m.x) * 0.45, y: m.y + (t.y - m.y) * 0.45 };
        this.smuga.push({ x: player.x + t.x, y: stopy + t.y, ix: player.x + mid.x, iy: stopy + mid.y, t: now, przod: t.z >= -1 });
      }
    }
    if (this.smuga.length > 48) this.smuga.shift();
    this.rysujEfekty(now, player.depth);
  }

  /** Any computed step of this pose: nearest angle, any of the 4 phases. */
  private krokGdziekolwiek(o: Record<string, unknown>, k: number) {
    for (const f of [0, .25, .5, .75]) { const r = this.najblizsza(o, k, f); if (r) return r; }
    return undefined;
  }

  /** Nearest computed angle of the same pose. */
  private najblizsza(o: Record<string, unknown>, k: number, faza: number, maks = CHIBI.katy / 2) {
    const p = pracownia!, n = CHIBI.katy;
    for (let d = 0; d <= maks; d++) for (const kk of d ? [k + d, k - d] : [k]) { const r = p.ma(o, ((kk % n) + n) % n, faza); if (r) return r; }
    return undefined;
  }

  private schowaj(player: Player) {
    if (this.pokazany) player.setVisible(true);
    this.image?.setVisible(false);
    this.pokazany = false;
  }

  // ---------- effects of the strong blow, the spin and the mage's cast (pixel squares, ½ map px) ----------
  private efektyCiosu(c: Cios, player: Player, now: number, kontakt?: { x: number; y: number }) {
    const stopy = player.y + 8 * SKALA_POSTACI * this.skala;
    if (c.wariant === 'C' && !c.uderzyl && c.p >= (c.oburacz ? 1 / 3 : c.miecz ? 0 : 0.4)) {
      c.uderzyl = true;
      const tip = czubek({ typ: 'cios', a: 2.1 });
      const g = kontakt ?? this.rzut([tip[0], 0, tip[2]], c.kat);
      const x = player.x + g.x, y = (kontakt ? player.y : stopy) + g.y;
      this.efekty.push({ typ: 'fala', t0: now, zyc: 520, x, y });
      this.efekty.push({ typ: 'rysy', t0: now, zyc: 1100, x, y, seed: Math.random() * 1000 });
      for (let i = 0; i < 14; i++) { const an = Math.random() * 7; this.efekty.push({ typ: 'kurz', t0: now, zyc: 450 + Math.random() * 300, x, y, vx: Math.cos(an) * 11, vy: Math.sin(an) * 4.5 - 3 }); }
    }
    if (c.wariant === 'wir' && Math.random() < 0.45) {
      const an = Math.random() * 7;
      this.efekty.push({ typ: 'kurz', t0: now, zyc: 400, x: player.x + Math.cos(an) * 4.5, y: stopy + Math.sin(an) * 2, vx: Math.cos(an) * 7, vy: Math.sin(an) * 2.5 });
    }
  }

  private dodajMagie(now: number) {
    // A burst of sparks around the staff's orb at the cast (the game draws the missile itself).
    this.efekty.push({ typ: 'blysk', t0: now + this.cios!.D * 180, zyc: 260, x: 0, y: 0 });
  }

  private rysujEfekty(now: number, depth: number) {
    if (!this.efekty.length) { this.efektyG?.clear(); this.ziemiaG?.clear(); return; }
    this.efektyG ??= this.scene.add.graphics();
    this.ziemiaG ??= this.scene.add.graphics();
    const G = this.efektyG, Z = this.ziemiaG;
    G.clear().setDepth(depth + 0.5);
    Z.clear().setDepth(-1e7 + 2);
    const px = 0.5 * this.skala;
    const pix = (g: Phaser.GameObjects.Graphics, x: number, y: number, kol: number, a: number) => {
      if (a <= 0) return;
      g.fillStyle(kol, Math.min(1, a)).fillRect(Math.round(x / px) * px, Math.round(y / px) * px, px, px);
    };
    const player = (this.scene as Phaser.Scene & { player?: Player }).player;
    this.efekty = this.efekty.filter((f) => now - f.t0 < f.zyc);
    for (const f of this.efekty) {
      const d = now - f.t0;
      if (d < 0) continue;
      const u = d / f.zyc, s = d / 1000;
      if (f.typ === 'fala') { const r = (3 + u * 22) * px; for (let a = 0; a < 6.28; a += px / r) pix(Z, f.x + Math.cos(a) * r, f.y + Math.sin(a) * r * sE, u < 0.4 ? 0xfff6e0 : 0xd9c9a8, (1 - u) * 0.85); }
      if (f.typ === 'rysy') {
        let sd = f.seed!; const rnd = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
        for (let j = 0; j < 5; j++) { let x = f.x, y = f.y, an = rnd() * 6.28; for (let st = 0; st < 7 + rnd() * 5; st++) { an += (rnd() - 0.5) * 0.9; x += Math.cos(an) * px; y += Math.sin(an) * sE * px; pix(Z, x, y, 0x2a2024, (1 - u) * 0.8); } }
      }
      if (f.typ === 'kurz') { const x = f.x + f.vx! * s, y = f.y + f.vy! * s + 5 * s * s; const k = u < 0.4 ? 2 : 1; for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) pix(G, x + i * px, y + j * px, u < 0.5 ? 0xc9b48a : 0x9c8a6a, (1 - u) * 0.7); }
      if (f.typ === 'blysk' && player) {
        const c = this.cios;
        const orb = this.rzut(kula({ typ: 'czar', a: 1 }), c ? c.kat : this.kat);
        const ox = player.x + orb.x, oy = player.y + 8 * SKALA_POSTACI * this.skala + orb.y;
        for (let i = 0; i < 8; i++) { const an = i * 0.785 + u * 2, r = (1 + u * 6) * px; pix(G, ox + Math.cos(an) * r, oy + Math.sin(an) * r * 0.8, i % 2 ? 0xfff7c2 : 0xbfe9ff, 1 - u); }
        pix(G, ox, oy, 0xffffff, 1 - u);
      }
    }
  }

  /** Whole-body turnaround for the cannon's flight (24 frames) – only once those angles are computed. */
  flightPortrait(spin = false): string[] | undefined {
    const p = pracownia!, n = spin ? 24 : 6, out: string[] = [];
    let brak = false;
    for (let i = 0; i < n; i++) {
      const k = Math.round((i * CHIBI.katy) / n) % CHIBI.katy;
      const kl = p.klatka(this.strojO, k, 0, 4);
      if (!kl) { brak = true; continue; }
      const src = this.scene.textures.get(kl.klucz).getSourceImage() as HTMLCanvasElement;
      const c = document.createElement('canvas');
      c.width = kl.w * 3; c.height = kl.h * 3;
      const g = c.getContext('2d')!;
      g.imageSmoothingEnabled = false;
      g.drawImage(src, 0, 0, c.width, c.height);
      out.push(c.toDataURL('image/png'));
    }
    return brak ? undefined : out;
  }

  destroy() {
    this.disposed = true;
    if(this.kierunekPlanu!==-1)pracownia?.przerwijPodejscie();
    this.image?.destroy();
    if (this.ciecie) this.scene.textures.remove(this.ciecie.tekstura.key);
    this.ciecie = undefined;
    this.kola?.usun();
    if (this.ostatniaKlatka) pracownia?.zwolnij(this.ostatniaKlatka);
    this.ostatniaKlatka = undefined;
    this.efektyG?.destroy();
    this.ziemiaG?.destroy();
    this.ped?.destroy();
    this.para?.destroy();
    this.cien?.destroy();
    this.image = undefined;
  }
}
