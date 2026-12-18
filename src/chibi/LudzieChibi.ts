// Townsfolk and every other person on the map as code-drawn clay chibis, the hero's style (owner, 28 Nov 2026: „usuń
// obecne postacie glb i spritowe i zastąp je narysowanymi z warstw tak jak bohater”). Read-only bridge: the NPC modules
// keep their sprites (walkers, talk, quests, bubbles) – each sprite is hidden by an empty crop and a chibi picture
// follows it (position, depth, visibility). Who is who comes from the sprite's own sheet: townsfolk sheets know gender
// and age (personOf), the fixed characters (STALE_HD) get their own outfit, the old look textures a townsperson's.
// Clothes come from small shared sets (a few per gender and age) so the frame cache stays small: 8 directions,
// standing + 4 walk phases per outfit, computed in the hero's worker pool at low priority.
import Phaser from 'phaser';
import { SKALA_POSTACI } from '../skala';
import { personOf } from '../sprites';
import { STALE_HD } from '../content/wyglad';
import { SKORY_51, WLOSY_51 } from '../content/wygladPostaci';
import { pracowniaChibi, CHIBI, type Klatka } from './LudzikChibi';
import { Slime } from '../objects/Slime';
import { TEX } from '../art';
import { GLADIATOR } from './StworyChibi';

type Stroj = { o: Record<string, unknown>; H: number };
type Plec = 'k' | 'm';
type Wiek = 'dziecko' | 'dorosly' | 'starszy';

const C = (o: Record<string, unknown>) => Object.assign({ styl: 'A' }, o);
const SKORA = SKORY_51.map((s) => s.hex.toLowerCase());
const WLOSY = WLOSY_51.map((s) => s.hex.toLowerCase());
const SIWE = ['#d8d4cc', '#b8b4ac', '#e8e4dc'];
/** Muted steampunk clothes: rust, olive, navy, plum, mustard, slate, linen, teal. */
const GORA = ['#8a4a36', '#56663a', '#3a4a6e', '#6e3a52', '#9a7638', '#5a5e66', '#d2bd96', '#2f6464'];
const DOL = ['#3a3030', '#4a3a2a', '#2a3040', '#5a4a3a', '#3a4434'];
const FRYZ: Record<Plec, string[]> = { k: ['dlugie', 'kok', 'warkocz', 'bob', 'kucyk', 'warkocze', 'koczki', 'afro'], m: ['krotkie', 'jez', 'krotkie', 'afro', 'dlugie'] };
const H_DOROSLY = CHIBI.wysokosc, H_STARSZY = CHIBI.wysokosc - 1, H_DZIECKO = Math.round(CHIBI.wysokosc * 0.76);
/** Outfits per gender and age: enough variety on a street, few enough to cache. */
const WARIANTOW = 5;

const pick = <T,>(a: T[], n: number) => a[((n % a.length) + a.length) % a.length];

/** One of the shared townsfolk outfits (deterministic by variant number). */
function mieszkaniec(plec: Plec, wiek: Wiek, v: number): Stroj {
  const n = v * 7 + (plec === 'k' ? 3 : 0) + (wiek === 'starszy' ? 11 : wiek === 'dziecko' ? 5 : 0);
  const skora = pick(SKORA, n * 3 + 1), wlosy = wiek === 'starszy' ? pick(SIWE, n) : pick(WLOSY, n * 5 + 2);
  const o: Record<string, unknown> = { kolory: { skora, wlosy, mundur: pick(GORA, n * 3), spodnie: pick(DOL, n), czapka: pick(['#2a2226', '#4a3a30', '#303868'], n), szal: pick(GORA, n + 3) },
    fryz: pick(FRYZ[plec], n + (wiek === 'starszy' ? 1 : 0)), podwiniete: wiek !== 'starszy' && n % 3 === 0 ? 1 : undefined };
  if (plec === 'k') { o.plec = 'k'; if (wiek !== 'dziecko' || n % 2) o.dol = 1; if (wiek === 'starszy') { o.fryz = 'kok'; o.szal = n % 2 ? 1 : undefined; } }
  if (wiek === 'starszy' && plec === 'm') o.eq = { helm: { typ: 'helm', ksztalt: n % 2 ? 'cylinder' : 'kaszkiet', kolor: pick(['#2a2226', '#4a3a30', '#3a3a44'], n) } };
  if (wiek === 'dorosly' && plec === 'm' && n % 4 === 1) o.eq = { helm: { typ: 'helm', ksztalt: 'kapelusz', kolor: pick(['#4a3a30', '#2a2226', '#5a4a2a'], n) } };
  if (wiek === 'dorosly' && n % 5 === 2) o.szal = 1;
  for (const k of Object.keys(o)) if (o[k] === undefined) delete o[k];
  return { o: C({ rolaNPC: 'cywil', ...o }), H: wiek === 'dziecko' ? H_DZIECKO : wiek === 'starszy' ? H_STARSZY : H_DOROSLY };
}

/** The fixed characters' own clothes. */
const STALI: Record<string, Stroj> = {
  mag: { o: C({ kolory: { skora: '#e8b48e', wlosy: '#e8e4dc', mundur: '#4a2f6e', spodnie: '#2f2440' }, dol: 1, plaszcz: 1, fryz: 'dlugie', bron: 'kostur', eq: { helm: { typ: 'helm', ksztalt: 'spiczasta', kolor: '#4a2f6e', zdobienie: '#d0a548' } } }), H: H_STARSZY },
  margo: { o: C({ plec: 'k', kolory: { skora: '#f1c7a5', wlosy: '#2a2226', mundur: '#2a2830', spodnie: '#2a2830' }, dol: 1, kaptur: 'kaptur', kolDod: { kaptur: '#f2ece0' } }), H: H_DOROSLY },
  marek: { o: C({ kolory: { skora: '#e8b48e', wlosy: '#d8d4cc', mundur: '#5a4a3a', spodnie: '#3a3030' }, fryz: 'krotkie', eq: { helm: { typ: 'helm', ksztalt: 'kaszkiet', kolor: '#4a4a52' } } }), H: H_STARSZY },
  iwonka: { o: C({ plec: 'k', kolory: { skora: '#f1c7a5', wlosy: '#d8d4cc', mundur: '#8a4a5a', spodnie: '#3a3030', szal: '#d2bd96' }, dol: 1, fryz: 'kok', szal: 1 }), H: H_STARSZY },
  grazynka: { o: C({ plec: 'k', kolory: { skora: '#e0ac85', wlosy: '#b8b4ac', mundur: '#56663a', spodnie: '#3a3030', szal: '#9a3a2a' }, dol: 1, fryz: 'kok', szal: 1 }), H: H_STARSZY },
  luigi: { o: C({ kolory: { skora: '#c68b62', wlosy: '#1f1a1a', mundur: '#b83a2a', spodnie: '#2a3040' }, fryz: 'jez', podwiniete: 1, pas: 1 }), H: H_DOROSLY },
  martin: { o: C({ kolory: { skora: '#f1c7a5', wlosy: '#7a3d22', mundur: '#2f6464', spodnie: '#4a3a2a', plaszcz: '#3a4434' }, fryz: 'krotkie', plaszcz: 1 }), H: H_DOROSLY },
  woznica: { o: C({ kolory: { skora: '#e0ac85', wlosy: '#3b2a20', mundur: '#3a4434', spodnie: '#2a2a30', plaszcz: '#2f3a2a', szal: '#8a3a2a' }, plaszcz: 1, dol: 1, szal: 1, eq: { helm: { typ: 'helm', ksztalt: 'cylinder', kolor: '#2a2226' } } }), H: H_DOROSLY },
  gazeciarz: { o: C({ kolory: { skora: '#f1c7a5', wlosy: '#5e3e2a', mundur: '#d2bd96', spodnie: '#4a3a2a', czapka: '#4a3a30' }, helm: 1, helmTyp: 'kaszkiet', podwiniete: 1, pas: 1 }), H: H_DZIECKO },
  sedzia: { o: C({ kolory: { skora: '#e8b48e', wlosy: '#d8d4cc', mundur: '#2a2830', spodnie: '#2a2830' }, dol: 1, plaszcz: 1, kolDod: { plaszcz: '#2a2830' }, eq: { helm: { typ: 'helm', ksztalt: 'cylinder', kolor: '#2a2226' } } }), H: H_STARSZY },
  gladiator: { o: GLADIATOR, H: H_DOROSLY + 2 },
  // Harbour master (ports): navy coat with brass, a captain's cap – no longer the coachman in a blue tint.
  kapitan: { o: C({ kolory: { skora: '#e0ac85', wlosy: '#d8d4cc', mundur: '#24305a', spodnie: '#1f2338', plaszcz: '#24305a', czapka: '#1a2040' }, plaszcz: 1, kolDod: { plaszcz: '#24305a' }, fryz: 'krotkie', helm: 1, helmTyp: 'kaszkiet', pas: 1 }), H: H_STARSZY },
  // The trader in the Ballway hall (HalaScene): apron over a shirt, flat cap.
  straganiarz: { o: C({ rolaNPC: 'handel', kolory: { skora: '#e8b48e', wlosy: '#5e3e2a', mundur: '#8a5a3a', spodnie: '#3a3030', szal: '#d8c8a0', czapka: '#5a6a4a' }, helm: 1, helmTyp: 'kaszkiet', szal: 1, podwiniete: 1, pas: 1 }), H: H_DOROSLY },
  // The black-and-white dog: the wolf's body in a dog's coat.
  pies: { o: C({ stwor: 'wilk', pies: 1 }), H: Math.round(CHIBI.wysokosc * 0.62) },
};

// The pedestrian driver and the cart share the G04 art direction.
for (const [id, st] of Object.entries(STALI)) {
  if (id !== 'woznica' && !st.o.rolaNPC) st.o.rolaNPC = 'cywil';
}

const KIERUNKI = 8, KROK_K = CHIBI.katy / KIERUNKI;
const hashS = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

type Slot = {
  img: Phaser.GameObjects.Image; stroj: Stroj; yaw: number; px: number; py: number; droga: number; stoi: number; ostatnia?: Klatka;
  /** Idle life: own breathing phase offset, a glance aside (direction steps) until `zerkDo`, the next glance. */
  ziarno: number; zerk: number; zerkDo: number; nastZerk: number;
};
/**
 * People standing still breathe and fidget (owner, 7 Dec 2026: „NPC muszą mieć choć trochę życia – sapać, lekko
 * się wiercić, a nie stać jak kołki”, like the menu figure): the menu's breathing pose (rysownik `oddechMenu`, chest
 * up, mouth a little open) in 4 phases, and now and then a glance one direction aside. Frames come on demand.
 */
const ODDECH_MS = 2600;
const ZERK = { coMs: [3500, 9000] as [number, number], trwaMs: [700, 1600] as [number, number] };
const oddechy = new WeakMap<Record<string, unknown>, Record<string, unknown>>();
const zOddechem = (o: Record<string, unknown>) => { let r = oddechy.get(o); if (!r) { r = Object.assign({}, o, { oddechMenu: true }); oddechy.set(o, r); } return r; };

/**
 * Front-facing standing townsfolk drawn by code, as canvases (the Ballway hall's passengers in the other lanes):
 * resolves once the frames are computed (or after ~8 s with whatever is ready).
 */
export function mieszkancyNaObrazkach(textures: Phaser.Textures.TextureManager, ile = 10): Promise<HTMLCanvasElement[]> {
  const p = pracowniaChibi(textures);
  const stroje: Stroj[] = [];
  const kto: [Plec, Wiek][] = [['m', 'dorosly'], ['k', 'dorosly'], ['m', 'starszy'], ['k', 'starszy'], ['k', 'dziecko'], ['m', 'dziecko']];
  for (let i = 0; i < ile; i++) { const [pl, w] = kto[i % kto.length]; stroje.push(mieszkaniec(pl, w, Math.floor(i / kto.length) + i)); }
  for (const s of stroje) p.klatka(s.o, 0, 0, 6, s.H, 'N');
  return new Promise((done) => {
    const t0 = performance.now();
    const sprawdz = () => {
      const gotowe = stroje.map((s) => p.ma(s.o, 0, 0, s.H, 'N'));
      if (gotowe.every(Boolean) || performance.now() - t0 > 8000) {
        done(gotowe.filter(Boolean).map((k) => textures.get(k!.klucz).getSourceImage() as HTMLCanvasElement));
        return;
      }
      setTimeout(sprawdz, 150);
    };
    sprawdz();
  });
}

export function ludzieChibi(): boolean {
  try { if (new URLSearchParams(location.search).get('ludzieChibi') === '0') return false; } catch { /* default */ }
  return true;
}

export class LudzieChibi {
  private sloty = new Map<Phaser.GameObjects.Sprite | Phaser.GameObjects.Image, Slot>();
  private p;
  private nastepnySkan = 0;
  private kandydaci: (Phaser.GameObjects.Sprite | Phaser.GameObjects.Image)[] = [];
  // Some spawners attach chibiLudz only after adding the sprite to the display list.
  // Classify at update time, before the next draw, without rescanning the entire city.
  private nowe = new Set<Phaser.GameObjects.Sprite | Phaser.GameObjects.Image>();
  private dodano = (a: Phaser.GameObjects.GameObject) => {
    if (a instanceof Phaser.GameObjects.Sprite || a instanceof Phaser.GameObjects.Image) this.nowe.add(a);
  };

  constructor(private scene: Phaser.Scene, private pomin: () => Phaser.GameObjects.GameObject[], private skalaSceny = 1) {
    this.p = pracowniaChibi(scene.textures);
    scene.events.on(Phaser.Scenes.Events.ADDED_TO_SCENE, this.dodano);
  }

  /** Who a sprite shows, from its texture key; undefined = not a person (or the hero / an enemy). */
  private strojDla(a: Phaser.GameObjects.Sprite | Phaser.GameObjects.Image): Stroj | undefined {
    // An own outfit given by the code that made the sprite: a whole outfit ('chibiLudz', „Nabór do straży” guards)
    // or the name of a fixed character's outfit ('chibiStroj': port captain, hall trader).
    const wlasny = a.getData?.('chibiLudz') as Stroj | undefined;
    if (wlasny) return { H: wlasny.H, o: { ...wlasny.o, rolaNPC: 'straz' } };
    const nazwany = a.getData?.('chibiStroj') as string | undefined;
    if (nazwany && STALI[nazwany]) return STALI[nazwany];
    const key = a.texture.key;
    const osoba = key.startsWith('hd-') || key === TEX.wizard || key === TEX.dog || key === 'sporty' || /^folk\d+$/.test(key) || (key === TEX.hero && a.isTinted);
    if (!osoba) return undefined;
    const seed = hashS(`${Math.round(a.x)}:${Math.round(a.y)}:${key}`);
    if (key.startsWith('hd-')) {
      const base = /^hd-([a-z_]+?)(?:-s\d+)?(?:-red)?$/.exec(key)?.[1] ?? '';
      const stal = STALI[base] ?? (base in STALE_HD ? STALI.marek : undefined);
      if (stal) return stal;
      const who = personOf(key);
      if (!who) return undefined;
      return mieszkaniec((who.plec ?? (seed % 2 ? 'k' : 'm')) as Plec, (who.wiek ?? 'dorosly') as Wiek, seed % WARIANTOW);
    }
    if (key === TEX.wizard) return STALI.mag;
    if (key === TEX.dog) return STALI.pies;
    // Old look textures (townsfolk without sheets, riddle-givers, fixed characters' tinted hero): a townsperson.
    if (/^folk\d+$/.test(key) || key === 'sporty' || (key === TEX.hero && a.isTinted)) {
      return mieszkaniec(seed % 2 ? 'k' : 'm', 'dorosly', seed % WARIANTOW);
    }
    return undefined;
  }

  private katIdx(yaw: number) { const n = KIERUNKI; return ((((Math.round((yaw / (Math.PI * 2)) * n)) % n) + n) % n) * KROK_K; }

  private najblizsza(o: Record<string, unknown>, k: number, faza: number, H: number) {
    const n = CHIBI.katy;
    for (let d = 0; d <= n / 2; d += KROK_K) for (const kk of d ? [k + d, k - d] : [k]) {
      const r = this.p.ma(o, ((kk % n) + n) % n, faza, H, 'N');
      if (r) return r;
    }
    return undefined;
  }

  update(forceScan = false) {
    const sc = this.scene, now = sc.time.now, view = sc.cameras.main.worldView;
    const obrot = ((sc.cameras.main as Phaser.Cameras.Scene2D.Camera & {quarter?: number}).quarter ?? 0) * Math.PI / 2;
    // Find new people a few times a second (the NPC modules make and destroy their sprites freely).
    if (forceScan || now >= this.nastepnySkan) {
      this.nastepnySkan = now + 300;
      const pomin = new Set(this.pomin());
      this.kandydaci = [];
      for (const o of sc.children.list) {
        if (!(o instanceof Phaser.GameObjects.Sprite || o instanceof Phaser.GameObjects.Image) || o instanceof Slime || pomin.has(o)) continue;
        if (this.sloty.has(o)) { this.kandydaci.push(o); continue; }
        if (o.getData?.('chibiObraz')) continue;
        if (this.strojDla(o)) this.kandydaci.push(o);
      }
    } else if (this.nowe.size) {
      const pomin = new Set(this.pomin());
      for (const a of this.nowe) {
        if (!a.active || a instanceof Slime || pomin.has(a) || a.getData('chibiObraz') || this.sloty.has(a)) continue;
        if (this.strojDla(a)) this.kandydaci.push(a);
      }
    }
    this.nowe.clear();
    for (const a of this.kandydaci) {
      let s = this.sloty.get(a);
      if (!a.active) continue;
      if (!s) {
        const stroj = this.strojDla(a);
        if (!stroj) continue;
        const img = sc.add.image(a.x, a.y, '__DEFAULT').setVisible(false).setData('chibiObraz', 1);
        const z = Math.random();
        s = { img, stroj, yaw: 0, px: a.x, py: a.y, droga: 0, stoi: now - 220, ziarno: z * ODDECH_MS, zerk: 0, zerkDo: 0, nastZerk: now + ZERK.coMs[0] + z * ZERK.coMs[1] };
        this.sloty.set(a, s);
        a.setCrop(0, 0, 0, 0);
      }
      const dx = a.x - s.px, dy = a.y - s.py, d = Math.hypot(dx, dy);
      if (d > 0.01 && d < 30) { s.yaw = Math.atan2(dx, dy); s.droga += d; s.stoi = now; }
      s.px = a.x; s.py = a.y;
      const naEkranie = a.x > view.x - 60 && a.x < view.right + 60 && a.y > view.y - 60 && a.y < view.bottom + 60;
      const widac = a.visible && a.alpha > 0 && naEkranie;
      s.img.setVisible(widac);
      if (!widac) continue;
      const idzie = d > .01 || now - s.stoi < 220;
      // Data 'chibiPatrz' {x, y} = always face that point (sparring pair on the training square).
      const patrz = a.getData?.('chibiPatrz') as { x: number; y: number } | undefined;
      if (patrz) s.yaw = Math.atan2(patrz.x - a.x, patrz.y - a.y);
      let k = this.katIdx(s.yaw - (s.stroj === STALI.woznica ? 0 : obrot));
      if (!s.ostatnia) this.p.klatka(s.stroj.o, k, 0, 26, s.stroj.H, 'N');
      let kl: Klatka | undefined;
      // Data 'chibiPoza' {typ, a} = a weapon pose (swing) while it is set; the plain frame until it is computed.
      const poza = a.getData?.('chibiPoza') as { typ: string; a: number } | undefined;
      if (poza) kl = this.p.klatka(Object.assign({}, s.stroj.o, { poza }), k, 0, 4, s.stroj.H, 'N');
      if (!kl && !poza && !idzie && !s.stroj.o.stwor && a.getData?.('chibiBezOddechu') !== true) {
        // A glance aside now and then, after standing a moment.
        if (now >= s.nastZerk && now - s.stoi > 1500) {
          s.zerk = Math.random() < 0.5 ? -1 : 1;
          s.zerkDo = now + ZERK.trwaMs[0] + Math.random() * (ZERK.trwaMs[1] - ZERK.trwaMs[0]);
          s.nastZerk = s.zerkDo + ZERK.coMs[0] + Math.random() * (ZERK.coMs[1] - ZERK.coMs[0]);
        }
        if (now < s.zerkDo && this.p.ma(s.stroj.o, (k + s.zerk * KROK_K + CHIBI.katy) % CHIBI.katy, 0, s.stroj.H, 'N')) k = (k + s.zerk * KROK_K + CHIBI.katy) % CHIBI.katy;
        const ob = zOddechem(s.stroj.o);
        const fz = Math.floor((((now + s.ziarno) / ODDECH_MS) % 1) * 4) / 4;
        kl = this.p.klatka(ob, k, fz, 0.2, s.stroj.H, 'N');
        if (kl) for (const f of [0, 0.25, 0.5, 0.75]) if (f !== fz) this.p.klatka(ob, k, f, 0.15, s.stroj.H, 'N');
      }
      const faza = idzie ? Math.floor((s.droga * CHIBI.cyklNaPx) % 1 * 4) / 4 : 0;
      const o = idzie ? Object.assign({}, s.stroj.o, { chod: 1 }) : s.stroj.o;
      if (idzie) for (const f of [.25,.75]) this.p.klatka(o,k,f,15,s.stroj.H,'N');
      kl ??= this.p.klatka(o, k, faza, idzie ? 13 : 3, s.stroj.H, 'N') ?? this.najblizsza(o, k, faza, s.stroj.H)
        ?? (idzie ? this.najblizsza(o,k,faza < .5 ? .25 : .75,s.stroj.H) : undefined)
        ?? this.p.ma(s.stroj.o, k, 0, s.stroj.H, 'N') ?? this.najblizsza(s.stroj.o, k, 0, s.stroj.H) ?? s.ostatnia;
      if (!kl) { s.img.setVisible(false); continue; }
      s.ostatnia = kl;
      const skala = 0.5 * this.skalaSceny;
      if (s.img.texture.key !== kl.klucz) s.img.setTexture(kl.klucz);
      // Sprites placed by their feet (data 'chibiStopy') need no fitHd offset.
      const stopy = a.getData?.('chibiStopy') ? 0 : (8 * SKALA_POSTACI) / 0.5;
      s.img.setData('chibiStopa', stopy);
      s.img.setScale(skala).setOrigin(kl.ox / kl.w, (kl.oy - stopy) / kl.h)
        .setPosition(a.x, a.y).setDepth(a.depth + 0.01).setAlpha(a.alpha);
      // A colour kept on purpose (data 'chibiTint': quest ghosts' blue, the hall's warm light).
      const tint = a.getData?.('chibiTint') as number | undefined;
      if (tint !== undefined) s.img.setTint(tint); else if (s.img.isTinted) s.img.clearTint();
    }
    for (const [a, s] of this.sloty) {
      if (a.active) continue;
      if (a.scene) a.setCrop();
      s.img.destroy();
      this.sloty.delete(a);
    }
  }

  /**
   * Everyone in `view` has a picture (the loading cover waits for it; GameScene.postacieGotowe). False until the
   * first scan has looked at the scene.
   */
  gotowe(view: Phaser.Geom.Rectangle) {
    if (!this.nastepnySkan) return false;
    for (const [a, s] of this.sloty) {
      if (!a.active || !a.visible || a.alpha <= 0) continue;
      if (a.x < view.x || a.x > view.right || a.y < view.y || a.y > view.bottom) continue;
      if (!s.ostatnia) return false;
    }
    return true;
  }

  destroy() {
    for (const [a, s] of this.sloty) { s.img.destroy(); if (a.active) a.setCrop(); }
    this.scene.events.off(Phaser.Scenes.Events.ADDED_TO_SCENE, this.dodano);
    this.nowe.clear();
    this.sloty.clear();
  }
}
