// Townsfolk and every other person on the map as code-drawn clay chibis, the hero's style (owner, 28 Nov 2026: „usuń
// obecne postacie glb i spritowe i zastąp je narysowanymi z warstw tak jak bohater”). Read-only bridge: the NPC modules
// keep their sprites (walkers, talk, quests, bubbles) – each sprite is hidden by an empty crop and a chibi picture
// follows it (position, depth, visibility). Who is who comes from the sprite's own sheet: townsfolk sheets know gender
// and age (personOf), the fixed characters (STALE_HD) get their own outfit, the old look textures a townsperson's.
// Clothes come from small shared sets (a few per gender and age) so the frame cache stays small: 8 directions,
// standing + 4 walk phases + 4 breathing phases per outfit – ready-made in the frame atlas (scripts/chibi-atlas.mjs,
// public/chibi/ludzie.json); only rare poses (own outfits, weapon poses) are computed in the hero's worker pool.
import Phaser from 'phaser';
import { SKALA_POSTACI } from '../skala';
import { personOf } from '../sprites';
import { STALE_HD } from '../content/wyglad';
import { pracowniaChibi, CHIBI, type Klatka } from './LudzikChibi';
import { Slime } from '../objects/Slime';
import { TEX } from '../art';
import { mieszkaniec, STALI, WARIANTOW, type Stroj, type Plec, type Wiek } from './strojeLudzi';
import { alfaLudzi, zmglij } from '../ulica/mgielka';
import { KIERUNKI_LUDZI, zChodem, zOddechem as oddechPozy } from './atlasPozy';

const KIERUNKI = KIERUNKI_LUDZI, KROK_K = CHIBI.katy / KIERUNKI;
const hashS = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

type Slot = {
  img: Phaser.GameObjects.Image; stroj: Stroj; yaw: number; px: number; py: number; droga: number; stoi: number; ostatnia?: Klatka;
  /** Idle life: own breathing phase offset, a glance aside (direction steps) until `zerkDo`, the next glance. */
  /** Where they are turning to, and how much of them shows through the mist (sprites with data 'mgla'). */
  cel: number; alfa: number;
  ziarno: number; zerk: number; zerkDo: number; nastZerk: number;
};
/** Turning round takes a moment: rad/s. */
const OBROT = 7;
/**
 * People standing still breathe and fidget (owner, 7 Dec 2026: „NPC muszą mieć choć trochę życia – sapać, lekko
 * się wiercić, a nie stać jak kołki”, like the menu figure): the menu's breathing pose (rysownik `oddechMenu`, chest
 * up, mouth a little open) in 4 phases, and now and then a glance one direction aside. Frames come on demand.
 */
const ODDECH_MS = 2600;
const ZERK = { coMs: [3500, 9000] as [number, number], trwaMs: [700, 1600] as [number, number] };
const oddechy = new WeakMap<Record<string, unknown>, Record<string, unknown>>();
const zOddechem = (o: Record<string, unknown>) => { let r = oddechy.get(o); if (!r) { r = oddechPozy(o); oddechy.set(o, r); } return r; };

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
  private bylo = 0;
  // ADDED_TO_SCENE covers new sprites immediately. Recheck old objects that
  // received their role later in small batches instead of one large spike.
  private scan: Phaser.GameObjects.GameObject[] = [];
  private scanned = 0;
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
    const wlasny = a.data?.get('chibiLudz') as Stroj | undefined;
    if (wlasny) return { H: wlasny.H, o: { ...wlasny.o, rolaNPC: 'straz' } };
    const nazwany = a.data?.get('chibiStroj') as string | undefined;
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
    const dt = Math.max(0, Math.min(0.1, (now - this.bylo) / 1000));
    this.bylo = now;
    const obrot = ((sc.cameras.main as Phaser.Cameras.Scene2D.Camera & {quarter?: number}).quarter ?? 0) * Math.PI / 2;
    const first = !this.nastepnySkan;
    if (forceScan || first || (now >= this.nastepnySkan && !this.scan.length)) {
      this.nastepnySkan = now + 300;
      this.scan = sc.children.list.slice();
      this.scanned = 0;
      this.kandydaci = this.kandydaci.filter(a => a.active);
    }
    const end = forceScan || first ? this.scan.length : Math.min(this.scan.length,this.scanned+256);
    for (;this.scanned<end;this.scanned++) {
      const o=this.scan[this.scanned];
      if (o instanceof Phaser.GameObjects.Sprite || o instanceof Phaser.GameObjects.Image) this.nowe.add(o);
    }
    if (this.scanned===this.scan.length) this.scan.length=this.scanned=0;
    if (this.nowe.size) {
      const pomin = new Set(this.pomin());
      for (const a of this.nowe) {
        if (!a.active || a instanceof Slime || pomin.has(a) || a.data?.get('chibiObraz') || this.sloty.has(a)) continue;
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
        s = { img, stroj, yaw: 0, cel: 0, alfa: 0, px: a.x, py: a.y, droga: 0, stoi: now - 220, ziarno: z * ODDECH_MS, zerk: 0, zerkDo: 0, nastZerk: now + ZERK.coMs[0] + z * ZERK.coMs[1] };
        this.sloty.set(a, s);
        a.setCrop(0, 0, 0, 0);
      }
      const dx = a.x - s.px, dy = a.y - s.py, d = Math.hypot(dx, dy);
      if (d > 0.01 && d < 30) {
        s.cel = Math.atan2(dx, dy);
        if (!s.droga) s.yaw = s.cel;
        s.droga += d;
        s.stoi = now;
      }
      if (s.yaw !== s.cel) {
        const r = Math.atan2(Math.sin(s.cel - s.yaw), Math.cos(s.cel - s.yaw));
        s.yaw = Math.abs(r) <= OBROT * dt ? s.cel : s.yaw + Math.sign(r) * OBROT * dt;
      }
      s.px = a.x; s.py = a.y;
      const naEkranie = a.x > view.x - 60 && a.x < view.right + 60 && a.y > view.y - 60 && a.y < view.bottom + 60;
      const mgla = !!a.data?.get('mgla');
      if (mgla) alfaLudzi.set(a, s.alfa = zmglij(s.alfa, a.visible, dt));
      const widac = (a.visible || (mgla && s.alfa > 0)) && a.alpha > 0 && naEkranie;
      s.img.setVisible(widac);
      if (!widac) continue;
      const idzie = d > .01 || now - s.stoi < 220;
      // Data 'chibiPatrz' {x, y} = always face that point (sparring pair on the training square).
      const patrz = a.data?.get('chibiPatrz') as { x: number; y: number } | undefined;
      if (patrz) s.yaw = s.cel = Math.atan2(patrz.x - a.x, patrz.y - a.y);
      let k = this.katIdx(s.yaw - (s.stroj === STALI.woznica ? 0 : obrot));
      if (!s.ostatnia) this.p.klatka(s.stroj.o, k, 0, 26, s.stroj.H, 'N');
      let kl: Klatka | undefined;
      // Data 'chibiPoza' {typ, a} = a weapon pose (swing) while it is set; the plain frame until it is computed.
      const poza = a.data?.get('chibiPoza') as { typ: string; a: number } | undefined;
      if (poza) kl = this.p.klatka(Object.assign({}, s.stroj.o, { poza }), k, 0, 4, s.stroj.H, 'N');
      if (!kl && !poza && !idzie && !s.stroj.o.stwor && a.data?.get('chibiBezOddechu') !== true) {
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
      const o = idzie ? zChodem(s.stroj.o) : s.stroj.o;
      if (idzie) for (const f of [.25,.75]) this.p.klatka(o,k,f,15,s.stroj.H,'N');
      kl ??= this.p.klatka(o, k, faza, idzie ? 13 : 3, s.stroj.H, 'N') ?? this.najblizsza(o, k, faza, s.stroj.H)
        ?? (idzie ? this.najblizsza(o,k,faza < .5 ? .25 : .75,s.stroj.H) : undefined);
      // Never replace a walking chibi with a standing chibi. On atlas failure, temporarily use the source sprite.
      if (!kl && idzie) kl = s.ostatnia?.ruch ? s.ostatnia : undefined;
      else kl ??= this.p.ma(s.stroj.o, k, 0, s.stroj.H, 'N') ?? this.najblizsza(s.stroj.o, k, 0, s.stroj.H) ?? s.ostatnia;
      if (!kl) {
        s.img.setVisible(false);
        s.alfa = 0;
        if (this.p.atlasNiedostepny('ludzie')) { if (a.isCropped) a.setCrop(); }
        else if (!a.isCropped) a.setCrop(0, 0, 0, 0);
        continue;
      }
      if (!a.isCropped) a.setCrop(0, 0, 0, 0);
      if (idzie && !kl.ruch && !poza) s.img.setData('chibiStoiWRuchu', (s.img.getData('chibiStoiWRuchu') ?? 0) + 1);
      s.ostatnia = kl;
      const skala = 0.5 * this.skalaSceny;
      if (s.img.texture.key !== kl.klucz) s.img.setTexture(kl.klucz);
      // Sprites placed by their feet (data 'chibiStopy') need no fitHd offset.
      const stopy = a.data?.get('chibiStopy') ? 0 : (8 * SKALA_POSTACI) / 0.5;
      if(s.img.data?.get('chibiStopa')!==stopy)s.img.setData('chibiStopa', stopy);
      s.img.setScale(skala).setOrigin(kl.ox / kl.w, (kl.oy - stopy) / kl.h)
        .setPosition(a.x, a.y).setAlpha(mgla ? a.alpha * s.alfa : a.alpha);
      if(s.img.depth!==a.depth+.01)s.img.setDepth(a.depth+.01);
      // A colour kept on purpose (data 'chibiTint': quest ghosts' blue, the hall's warm light).
      const tint = a.data?.get('chibiTint') as number | undefined;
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
      if (!s.ostatnia && !(this.p.atlasNiedostepny('ludzie') && !a.isCropped)) return false;
    }
    return true;
  }

  destroy() {
    for (const [a, s] of this.sloty) { s.img.destroy(); if (a.active) a.setCrop(); }
    this.scene.events.off(Phaser.Scenes.Events.ADDED_TO_SCENE, this.dodano);
    this.nowe.clear();
    this.scan.length=this.kandydaci.length=0;
    this.sloty.clear();
  }
}
