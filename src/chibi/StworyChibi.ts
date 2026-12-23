// Monsters as code-drawn clay chibis, in the hero's style (owner, 24 Nov 2026: „rób stworki”). Each enemy kind is a set
// of primitives in chibi/rysownik.ts (wolf, warg, imp, skeleton, dryad, crypt wraith, water blob, brass goat) or the
// hero's figure in other clothes (bandit, gang bosses, zombie, wodnik). The pose comes from what the actor is doing –
// idle breathing, walking, the AI's wind-up (StworAI modelAttack start → contact), the strike (contact → end), a hit,
// the fall – and the frame (32 directions) from the shared worker pool. Gameplay stays on the Slime: only its texture,
// scale and origin are swapped (townsfolk: chibi/LudzieChibi.ts). `?stworyChibi=0` = the old drawn sprites.
import { OKAZ } from '../content/bestiariusz';
import Phaser from 'phaser';
import type { Slime } from '../objects/Slime';
import type { RodzajWroga } from '../content/fabula';
import { SKALA_POSTACI } from '../skala';
import { pracowniaChibi, CHIBI, type Klatka } from './LudzikChibi';
import { bezPajakow } from '../ustawieniaGracza';
import { STROJE_STWOROW, START_STWOROW, PRZEDZIUCH, WIELKI_PRZEDZIUCH, KOPIEC, GLAZ, SKRZYNIA_ZAMKNIETA, type Stroj } from './strojeStworow';
export { GLADIATOR, STROJE_STWOROW } from './strojeStworow';
import { KIERUNKI_STWOROW, zChodem, zPodskokiem, wysokoscStwora } from './atlasPozy';

/** Strój stworka w tej chwili i klucz jego klatek (inny dla Przędziucha i kopca). */
export function strojStwora(a: Slime): { st: Stroj; klucz: string } | null {
  if (a.strojChibi) return { st: a.strojChibi, klucz: JSON.stringify(a.strojChibi.o) };
  const dane = a.getData('chibiStwor') as Stroj | undefined;
  if (dane) {
    const st = dane.npc ? { ...dane, o: { ...dane.o, rolaNPC: 'straz', cienStwora: true } } : dane;
    return { st, klucz: JSON.stringify(st.o) };
  }
  if (a.mimikra) return a.kindId === 'skrzyniak' ? { st: SKRZYNIA_ZAMKNIETA, klucz: 'skrzynia-zam' } : a.kindId === 'kamiennik' ? { st: GLAZ, klucz: 'glaz' } : { st: KOPIEC, klucz: 'kopiec' };
  // Pancerz (etap 2b): zwinięty w kulę z zębatek.
  if (a.pancerzDo > a.scene.time.now && STROJE_STWOROW[a.kindId]) {
    const st = STROJE_STWOROW[a.kindId]!;
    return { st: { ...st, o: { ...st.o, zwiniety: 1 } }, klucz: a.kindId + '-zw' };
  }
  if ((a.kindId === 'pajak' || a.kindId === 'tkaczka') && bezPajakow()) return a.kindId === 'pajak' ? { st: PRZEDZIUCH, klucz: 'przedziuch' } : { st: WIELKI_PRZEDZIUCH, klucz: 'przedziuch+' };
  const st = STROJE_STWOROW[a.kindId];
  return st ? { st, klucz: a.kindId } : null;
}

/** Strój rodzaju do Księgi stworów (bez mimikry; „Bez pająków” uwzględnione). */
export function strojKsiegi(rodzaj: string): Stroj | undefined {
  if ((rodzaj === 'pajak' || rodzaj === 'tkaczka') && bezPajakow()) return rodzaj === 'pajak' ? PRZEDZIUCH : WIELKI_PRZEDZIUCH;
  return STROJE_STWOROW[rodzaj as RodzajWroga];
}

export function stworyChibi(): boolean {
  try { if (new URLSearchParams(location.search).get('stworyChibi') === '0') return false; } catch { /* default */ }
  return true;
}

// 16 directions, as in the ready-made atlas (scripts/chibi-atlas.mjs; was 32 computed live).
const KIERUNKI = KIERUNKI_STWOROW, KROK_K = CHIBI.katy / KIERUNKI;
const SMIERC = [0.45, 0.95, 1.45];

type Stan = { model: string; H: number; saved: { texture: string; frame: string | number; sx: number; sy: number; ox: number; oy: number; flip: boolean }; yaw: number; k: number; ostatnia?: Klatka };

export class StworyChibi {
  private stany = new Map<Slime, Stan>();
  private start = new Map(Object.keys(START_STWOROW).map((id,i) => [id, 3*i]));
  private p;
  constructor(private scene: Phaser.Scene) { this.p = pracowniaChibi(scene.textures); }

  /** Render height (world px) of an actor's chibi. */
  private H(a: Slime, st: Stroj) { return wysokoscStwora(st.wys, a.kind.scale, a.okaz ? OKAZ.powiekszenie : 1); }

  /** The pose's renderer options and walk phase for what the actor does now. */
  private poza(a: Slime, st: Stroj, now: number): { o: Record<string, unknown>; faza: number; pr: number } {
    const t = a.czasModelu(now), base = st.o, z = (d: Record<string, unknown>) => Object.assign({}, base, d);
    if (a.isDead) {
      const i = Math.min(2, Math.floor(Math.max(0, t - a.modelDeathAt) / (a.modelDeathMs / 3.2)));
      return { o: z({ przechyl: SMIERC[i], pochyl: -0.15 }), faza: 0, pr: 25 };
    }
    if (t - a.modelHitAt < 180) return { o: z({ pochyl: -0.26, przechyl: 0.12 }), faza: 0, pr: 22 };
    const atak = a.modelAttack;
    if (atak && t < atak.end) {
      const zamach = t < atak.contact;
      if (st.czworonog) return { o: zamach ? z({ poza: 'zamach', sy: 0.86, pochyl: 0.12 }) : z({ poza: 'cios', unos: 2.4, wypad: 3.6, pochyl: -0.1 }), faza: 0, pr: 30 };
      if (st.czar) return { o: z({ poza: { typ: 'czar', a: zamach ? 0 : 1 }, pochyl: zamach ? -0.12 : 0.14 }), faza: 0, pr: 30 };
      if (st.bron) return { o: z({ poza: { typ: 'cios', a: zamach ? -0.9 : 2.1 }, pochyl: zamach ? -0.14 : 0.2, wypad: zamach ? 0 : 1.6 }), faza: 0, pr: 30 };
      return { o: z({ poza: zamach ? 'zamach' : 'cios', pochyl: zamach ? -0.16 : 0.24, wypad: zamach ? 0 : 2, sy: zamach ? 0.95 : 1 }), faza: 0, pr: 30 };
    }
    if (a.vel.lengthSq() > 1 && !a.isDazed(now)) {
      const v = Math.min(2.5, Math.max(0.6, a.vel.length() / 22));
      return { o: zChodem(base), faza: Math.floor(((t / 1000) * 2.2 * v) % 1 * 4) / 4, pr: 12 };
    }
    return { o: Math.floor(t / 700) % 2 ? zPodskokiem(base) : base, faza: 0, pr: 10 };
  }

  private katIdx(yaw: number) { const n = KIERUNKI; return ((((Math.round((yaw / (Math.PI * 2)) * n)) % n) + n) % n) * KROK_K; }

  private najblizsza(o: Record<string, unknown>, k: number, faza: number, H: number) {
    const n = CHIBI.katy;
    for (let d = 0; d <= n / 2; d += KROK_K) for (const kk of d ? [k + d, k - d] : [k]) {
      const r = this.p.ma(o, ((kk % n) + n) % n, faza, H, 'S');
      if (r) return r;
    }
    return undefined;
  }

  gotowe = false;

  update(enemies: Slime[], now: number) {
    this.gotowe = true;
    const view = this.scene.cameras.main.worldView;
    const widac = new Set<Slime>();
    const obrot = ((this.scene.cameras.main as Phaser.Cameras.Scene2D.Camera & {quarter?: number}).quarter ?? 0) * Math.PI / 2;
    for (const a of enemies) {
      if (!a.active || a.ownLook || a.inAir) continue;
      const sk = strojStwora(a);
      if (!sk) continue;
      const st = sk.st;
      if (a.x < view.x - 80 || a.x > view.right + 80 || a.y < view.y - 80 || a.y > view.bottom + 80) continue;
      // Queue only kinds approaching the viewport; the boot atlas/worker remains usable during recovery.
      if (this.start.has(sk.klucz)) this.p.wczytajAtlas('stwory/' + encodeURIComponent(sk.klucz));
      widac.add(a);
      const H = this.H(a, st);

      let s = this.stany.get(a);
      const atak = a.modelAttack && a.czasModelu(now) < a.modelAttack.end ? a.modelAttack : undefined;
      const yaw = atak ? Math.atan2(Math.cos(atak.aim), Math.sin(atak.aim)) : a.vel.lengthSq() > 1 ? Math.atan2(a.vel.x, a.vel.y) : s?.yaw ?? 0;
      const k = this.katIdx(yaw - obrot);
      const { o, faza, pr } = this.poza(a, st, now);
      // Request the two opposite strides first. A full 32-direction atlas per new species
      // used to compete with actors actually entering the viewport.
      const idzie = !!o.chod;
      if (idzie) for (const f of [.25,.75]) this.p.klatka(o,k,f,17,H,'S');
      const kl = this.p.klatka(o, k, faza, pr, H, 'S') ?? this.najblizsza(o, k, faza, H)
        ?? (idzie ? this.najblizsza(o,k,faza < .5 ? .25 : .75,H) : undefined)
        ?? (st.npc && !idzie ? this.p.klatka(st.o, 0, 0, 30, H, 'N') : undefined);
      const start = this.start.get(sk.klucz.replace(/-zw$/, ''));
      const atlas = start !== undefined && this.scene.textures.exists('start-stworow');
      // A late worker reply must never reintroduce a spider, disguise or previous outfit.
      const ostatnia = s?.model === sk.klucz && s.H === H ? s.ostatnia : undefined;
      // Do not flicker back to the fixed 30° boot pose between directional frames.
      // Never a standing frame while walking (owner, 20 Dec 2026): the last frame only if it was a step too.
      const gotowa = kl ?? (!idzie || a.isDead || ostatnia?.ruch ? ostatnia : undefined);
      if (idzie && gotowa && !gotowa.ruch) a.setData('chibiStoiWRuchu', (a.getData('chibiStoiWRuchu') ?? 0) + 1);
      if (!gotowa && !atlas) {
        if (a.visible && !a.isDead && view.contains(a.x, a.y)) this.gotowe = false;
        a.setCrop(0, 0, 0, 0);
        continue;
      }
      if (a.isCropped) a.setCrop();
      if (!s) {
        s = { model: sk.klucz, H, saved: { texture: a.texture.key, frame: a.frame.name, sx: a.scaleX, sy: a.scaleY, ox: a.originX, oy: a.originY, flip: a.flipX }, yaw, k };
        this.stany.set(a, s);
        a.anims.stop();
        a.model3d = true;
        a.modelDeathMs = 700;
        if (a.kind.tint && a.tintTopLeft === a.kind.tint) a.clearTint();
      }
      a.wysokoscChibi = H; // pasek HP nie powinien zmieniać wymiarów wraz z kadrem animacji
      s.yaw = yaw; s.k = k;
      s.model = sk.klucz; s.H = H; s.ostatnia = gotowa;
      if (!gotowa) {
        const f = start! + (idzie ? (faza < .5 ? 1 : 2) : 0), sc = H / 40;
        if (a.texture.key !== 'start-stworow' || Number(a.frame.name) !== f) a.setTexture('start-stworow', f);
        a.setScale(sc).setFlipX(Math.sin(yaw - obrot) < -1e-6).setOrigin(.5,(34 - (8 * SKALA_POSTACI) / sc) / 48);
        continue;
      }
      const sc = 0.5;
      if (a.texture.key !== gotowa.klucz) a.setTexture(gotowa.klucz);
      // Skok z dziury: obraz wyżej niż stopy. Wspinanie: ciało niżej i ucięte na brzegu.
      a.setScale(sc).setFlipX(false).setOrigin(gotowa.ox / gotowa.w, (gotowa.oy - (8 * SKALA_POSTACI - a.unies + a.zanurz) / sc) / gotowa.h);
      if (a.zanurz > 0) a.setCrop(0, 0, gotowa.w, Math.max(0, gotowa.oy - a.zanurz / sc));
    }
    // Actors that died this frame leave the enemies list but still fade: keep their last pose until destroyed.
    for (const [a, s] of this.stany) {
      if (!a.active) { this.stany.delete(a); continue; }
      if (widac.has(a)) continue;
      if (a.isDead) {
        const sk = strojStwora(a);
        if (!sk) continue;
        const st = sk.st, H = this.H(a, st);
        const { o } = this.poza(a, st, now);
        const kl = this.p.klatka(o, s.k, 0, 25, H, 'S') ?? (sk.klucz === s.model && H === s.H ? s.ostatnia : undefined);
        if (!kl && sk.klucz !== s.model) a.setCrop(0,0,0,0);
        if (kl && a.isCropped) a.setCrop();
        if (kl && a.texture.key !== kl.klucz) a.setTexture(kl.klucz).setOrigin(kl.ox / kl.w, (kl.oy - (8 * SKALA_POSTACI) / 0.5) / kl.h);
      }
    }
  }

  /** Back to the drawn sprites (scene shutdown or switch-off). */
  destroy() {
    for (const [a, s] of this.stany) {
      a.model3d = false;
      a.wysokoscChibi = 0;
      if (!a.active) continue;
      const v = s.saved;
      a.setCrop().setTexture(v.texture, v.frame).setScale(v.sx, v.sy).setOrigin(v.ox, v.oy).setFlipX(v.flip);
      if (a.kind.tint) a.setTint(a.kind.tint);
    }
    this.stany.clear();
  }
}
