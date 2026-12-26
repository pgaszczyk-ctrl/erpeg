import { naJezdni } from '../balans/kanaly';
import { PamiecMiejsc, PierwszaGrupa, stanowisko, type OpcjeMiejsca } from '../balans/miejsca';
import { grzybyWLesie } from '../content/poryRoku';
import { zdejmijZListy, przywrocNaListe } from '../odlegle';
import { SKALA_POSTACI } from '../skala';
import { przyDuzymCudzie } from '../content/cudaWTerenie';
import { punktPamieci } from '../content/miejscaPamieci';
import Phaser from 'phaser';
import { SKLAD_GANGOW } from '../content/pogoda';
import { GROUND_DEPTH } from '../map/MapRenderer';
import { WYGLAD_09 } from '../map/Podloze09';
import { TEX, HERO_DIRS, makeLookTexture, artScale } from '../art';
import { TRENING } from '../content/swiat';
import { PX_PER_M, pointInRings, type CityMap, type Area, type Building } from '../map/CityMap';
import { DRZEWA, LAS, WARZYWA, type Owoc } from '../content/sklepy';
import { SPORT } from '../content/sport';
import type { RodzajWroga } from '../content/fabula';
import { wWielokacie } from '../siedliska/kolizje';
import { GANGI, GANG_OD_MIEJSC_M, GANG_CZLONEK_OD_DRZWI_M, GANG_POWROT_S, GANG_MGLA, GANG_MUSZKI, GANG_WIES, BERSERKER, OBSTAWA_HERSZTA, GRUPKA_SLABA, stanGangu, type RodzajGangu } from '../content/gangi';

/** Green land where the weakest groups are wolves instead of imps (new controls test). */
const ZIELONE = new Set(['forest', 'park', 'grass', 'meadow', 'farmland', 'scrub', 'heath', 'orchard', 'allotments']);
import { rng } from '../rng';
import { bezMapy, kluczKratki, kratkaW, kratki, mapaZKlucza, wlasciciel, type Kratka } from '../map/sektory';
import { hdOn, ensureHd, fitHd } from '../sprites';
import { choragiewKraju, wczytajChoragiew } from '../arenaChoragiew';
import { krajMapy } from '../kraj';

import { drzewoZ } from '../map/drzewa09';
import { GEN_DOTS } from '../map/ziemia09';
import { doCanvas, nowy, type Obraz } from '../gen';

/** Generator species for a planted fruit tree (overhaul 09). */
const GATUNEK_09: Partial<Record<Owoc, string>> = { jablko: 'jablon', sliwka: 'sliwa', winogrono: 'jablon' };

/**
 * A planted fruit tree in the 09 look (owner, 7 Oct 2026: the demo's trees were the old drawings): the generator's
 * tree (trunk + crown, fruit layer on the 'full' frame) as one texture with frames 'full' and 'bare'; origin = its foot.
 */
function drzewo09Tekstura(scene: Phaser.Scene, fruit: Owoc): { key: string; ox: number; oy: number } {
  const g = GATUNEK_09[fruit] ?? 'jablon';
  const d = drzewoZ(g, 1);
  const key = `sad09-${g}`;
  const W = d.korona.w, H = d.korona.h;
  if (!scene.textures.exists(key)) {
    const warstwy = (z: Obraz | null) => {
      const o = nowy(W, H);
      for (const l of [d.pien, d.korona, z]) if (l) for (let i = 0; i < o.px.length; i++) if (l.px[i] >>> 24) o.px[i] = l.px[i];
      return doCanvas(o);
    };
    const c = document.createElement('canvas');
    c.width = W * 2;
    c.height = H;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(warstwy(d.owoce), 0, 0);
    ctx.drawImage(warstwy(null), W, 0);
    const tex = scene.textures.addCanvas(key, c)!;
    tex.add('full', 0, 0, 0, W, H);
    tex.add('bare', 0, W, 0, W, H);
    tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
  return { key, ox: d.kotwica[0] / W, oy: d.kotwica[1] / H };
}

// Things that fill the city around the hero as they walk: fruit trees on
// green areas and enemies around narrow streets. Both are created only near
// the hero and removed again far away.

const FRUIT_AREAS: Record<string, Owoc[]> = {
  allotments: ['jablko', 'sliwka', 'winogrono'],
  park: ['jablko', 'sliwka'],
  grass: ['jablko', 'sliwka', 'winogrono'],
  farmland: ['jablko', 'sliwka'],
};
const TREE_TEX: Partial<Record<Owoc, string>> = { jablko: TEX.treeApple, sliwka: TEX.treePlum, winogrono: TEX.vine };
const NEAR = 520; // px: create things closer than this
const FAR = 900; // px: remove things farther than this

export interface FruitTree {
  id: string;
  x: number;
  y: number;
  fruit: Owoc;
  sprite?: Phaser.GameObjects.Image;
  left: number;
}

function ringsArea(r: number[]) {
  let a = 0;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) a += (r[j] + r[i]) * (r[j + 1] - r[i + 1]);
  return Math.abs(a / 2);
}

export class Orchards {
  private generated = new Map<Area, FruitTree[]>();
  private active = new Set<FruitTree>();
  private next = 0;

  /** Trees planted by hand (the QR demo), shown whatever the ground. */
  private planted: FruitTree[] = [];

  constructor(private scene: Phaser.Scene, private city: CityMap, private sezon: (x: number, y: number) => boolean) {}

  dostepne(t: FruitTree) { return t.left > 0 && this.sezon(t.x, t.y); }

  plant(x: number, y: number, fruit: Owoc, left: number): FruitTree {
    const t: FruitTree = { id: `p:${this.planted.length}`, x, y, fruit, left };
    this.planted.push(t);
    this.next = 0;
    return t;
  }

  /** Trees on one green area, always in the same places. */
  private treesOf(a: Area, index: number): FruitTree[] {
    let list = this.generated.get(a);
    if (list) return list;
    // Not before the pitch and its surroundings have loaded: spots tested against missing
    // buildings came out "not free" and the pitch stayed empty for good (Katowice, a world map).
    if (!this.city.ready({ x0: a.x0 - 40, y0: a.y0 - 40, x1: a.x1 + 40, y1: a.y1 + 40 })) return [];
    list = [];
    const kinds = FRUIT_AREAS[a.kind];
    const m2 = ringsArea(a.rings[0]) / (PX_PER_M * PX_PER_M);
    if (kinds && m2 >= DRZEWA.minimalnyObszarM2) {
      const n = Math.min(DRZEWA.maksNaObszar, Math.round((m2 / 1000) * DRZEWA.na1000m2));
      const r = rng(index * 7919 + 17);
      for (let i = 0, tries = 0; i < n && tries < n * 20; tries++) {
        const x = a.x0 + r() * (a.x1 - a.x0);
        const y = a.y0 + r() * (a.y1 - a.y0);
        const fruit = kinds[Math.floor(r() * kinds.length)];
        const hits = 2 + Math.floor(r() * 4);
        if (!pointInRings(a.rings, x, y) || !this.city.isFree(x, y, 6, 6) || this.city.roadAt(x, y)) continue;
        if (list.some((t) => Math.hypot(t.x - x, t.y - y) < 14)) continue;
        list.push({ id: `${index}:${i}`, x, y, fruit, left: hits });
        i++;
      }
    }
    this.generated.set(a, list);
    return list;
  }

  update(px: number, py: number, now: number) {
    if (now < this.next) return;
    this.next = now + 500;
    for (const t of [...this.active]) {
      if (Math.hypot(t.x - px, t.y - py) > FAR) {
        t.sprite?.destroy();
        t.sprite = undefined;
        this.active.delete(t);
      } else {
        const frame = this.dostepne(t) ? 'full' : 'bare';
        if (t.sprite && t.sprite.frame.name !== frame) t.sprite.setFrame(frame);
      }
    }
    const { areas } = this.city.query({ x0: px - NEAR, y0: py - NEAR, x1: px + NEAR, y1: py + NEAR });
    // Overhaul 09: fruit trees come from the generator's trees (map/Korony.ts); only the planted ones stay.
    const lists = WYGLAD_09 ? [] : areas.filter((a) => FRUIT_AREAS[a.kind]).map((a) => this.treesOf(a, a.id));
    lists.push(this.planted);
    for (const list of lists) {
      for (const t of list) {
        if (t.sprite || Math.hypot(t.x - px, t.y - py) > NEAR) continue;
        if (WYGLAD_09 && list === this.planted) {
          const d = drzewo09Tekstura(this.scene, t.fruit);
          t.sprite = this.scene.add.image(t.x, t.y, d.key, this.dostepne(t) ? 'full' : 'bare').setOrigin(d.ox, d.oy).setScale(1 / GEN_DOTS).setDepth(t.y);
          this.active.add(t);
          continue;
        }
        t.sprite = this.scene.add
          .image(t.x, t.y, TREE_TEX[t.fruit]!, this.dostepne(t) ? 'full' : 'bare')
          .setOrigin(0.5, 0.92)
          .setScale(artScale(TREE_TEX[t.fruit]!))
          .setDepth(t.y);
        this.active.add(t);
      }
    }
  }

  /** Fruit trees near (x, y), with the width of their crown in px (sprites not needed). */
  treesNear(x: number, y: number, r: number) {
    const out: { x: number; y: number; w: number }[] = [];
    for (const a of this.city.query({ x0: x - r, y0: y - r, x1: x + r, y1: y + r }).areas) {
      if (!FRUIT_AREAS[a.kind]) continue;
      for (const t of this.treesOf(a, a.id)) {
        if (Math.hypot(t.x - x, t.y - y) <= r) out.push({ x: t.x, y: t.y, w: this.scene.textures.getFrame(TREE_TEX[t.fruit]!, 'full').width * artScale(TREE_TEX[t.fruit]!) });
      }
    }
    return out;
  }

  /** Is a point inside a tree trunk? (for collisions) */
  blocked(x: number, y: number) {
    for (const t of this.active) if (Math.abs(t.x - x) < 3 && Math.abs(t.y - y) < 2.5) return true;
    return false;
  }

  /** The nearest tree a sword swing at (x, y) hits, if any. */
  hitAt(x: number, y: number, reach: number): FruitTree | null {
    let best: FruitTree | null = null;
    let bd = reach;
    for (const t of this.active) {
      const d = Math.hypot(t.x - x, t.y - 6 - y);
      if (d < bd) {
        bd = d;
        best = t;
      }
    }
    return best;
  }

  /** Fruit trees standing within `r` of (x, y) (for the ACT button). */
  near(x: number, y: number, r: number): FruitTree[] {
    return [...this.active].filter((t) => Math.hypot(t.x - x, t.y - y) <= r && this.dostepne(t));
  }

  /** Shakes the tree and takes one fruit off it; false when it's bare. */
  shake(t: FruitTree): boolean {
    if (t.sprite) {
      this.scene.tweens.add({ targets: t.sprite, angle: { from: -6, to: 6 }, duration: 60, yoyo: true, repeat: 1, onComplete: () => t.sprite?.setAngle(0) });
    }
    if (!this.dostepne(t)) return false;
    t.left--;
    if (t.left === 0) t.sprite?.setFrame('bare');
    return true;
  }
}

// ---------------------------------------------------------------- forest

export interface ForestSpot {
  id: string;
  x: number;
  y: number;
  kind: 'grzyb' | 'drzewo' | 'warzywo';
  /** Which vegetable (kind 'warzywo'). */
  veg?: Owoc;
  /** Hits left for a tree. */
  left: number;
  sprite?: Phaser.GameObjects.Image;
}

function hashStr(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * Mushrooms and pines to cut in forests: the forest is split into small
 * squares and each may hold one of each, always in the same places. Picked
 * mushrooms and felled trees come back at the next login.
 */
export class Forest {
  private cells = new Map<string, ForestSpot[]>();
  private active = new Set<ForestSpot>();
  private gone = new Set<string>();
  private next = 0;
  private cell = LAS.kratkaM * PX_PER_M;

  /** `spawn` puts a mushroom on the ground as a pickup, `remove` takes it away. */
  constructor(
    private scene: Phaser.Scene,
    private city: CityMap,
    private spawn: (s: ForestSpot) => Phaser.GameObjects.Image,
    private remove: (img: Phaser.GameObjects.Image) => void,
  ) {}

  private spotsOf(q: Kratka): ForestSpot[] {
    const { cx, cy } = q, key = kluczKratki(this.city, q, ':');
    let list = this.cells.get(key);
    if (list) return list;
    // Not loaded yet: nothing now, and don't remember it.
    if (!this.city.ready({ x0: cx * this.cell, y0: cy * this.cell, x1: (cx + 1) * this.cell, y1: (cy + 1) * this.cell })) return [];
    list = [];
    const r = rng(hashStr(`${q.id}:${q.kx}:${q.ky}`));
    // The tree first (same spots as before), then several tries for mushrooms.
    const tries: ['grzyb' | 'drzewo', number, string][] = [['drzewo', LAS.szansaDrzewo, `drzewo:${key}`]];
    for (let i = 0; i < LAS.grzybowNaKratke; i++) tries.push(['grzyb', LAS.szansaGrzyb, i ? `grzyb:${key}:${i}` : `grzyb:${key}`]);
    for (const [kind, chance, id] of tries) {
      const roll = r();
      const x = (cx + 0.1 + r() * 0.8) * this.cell;
      const y = (cy + 0.1 + r() * 0.8) * this.cell;
      if (roll >= chance) continue;
      // Overhaul 09: trees to chop are the generator's trees with a notch (map/Korony.ts).
      if (kind === 'drzewo' && WYGLAD_09) continue;
      if (!this.city.areaKindsAt(x, y).includes('forest')) continue;
      if (!this.city.isFree(x, y, 5, 5) || this.city.roadAt(x, y)) continue;
      // Not on a settlement's trodden ground (src/siedliska: the forest there was cleared for the camp).
      if (this.city.siedliska.some((sd) => x > sd.ramka.x0 && x < sd.ramka.x1 && y > sd.ramka.y0 && y < sd.ramka.y1 && wWielokacie(sd.obrys, x, y))) continue;
      // Not right on top of another mushroom or the tree.
      if (list.some((o) => Math.abs(o.x - x) < 8 && Math.abs(o.y - y) < 8)) continue;
      list.push({ id, x, y, kind, left: LAS.uderzenNaDrzewo });
    }
    // Vegetables on allotments and fields: a bed of rows of one kind.
    {
      const roll = r();
      const x = (cx + 0.15 + r() * 0.3) * this.cell;
      const y = (cy + 0.15 + r() * 0.4) * this.cell;
      const veg = WARZYWA.rodzaje[Math.floor(r() * WARZYWA.rodzaje.length)];
      // Overhaul 09: whole fields are sown in strips with ripe vegetables to pick (src/gen/pola.ts) – no beds.
      if (roll < WARZYWA.szansa && !WYGLAD_09) {
        for (let row = 0; row < WARZYWA.rzedow; row++)
          for (let i = 0; i < WARZYWA.wRzedzie; i++) {
            const vx = x + i * 8;
            const vy = y + row * 9;
            const kinds = this.city.areaKindsAt(vx, vy);
            if (!(kinds.includes('allotments') || kinds.includes('farmland')) || !this.city.isFree(vx, vy, 3, 3) || this.city.roadAt(vx, vy)) continue;
            list.push({ id: `warzywo:${key}:${row}:${i}`, x: vx, y: vy, kind: 'warzywo', veg, left: 1 });
          }
      }
    }
    this.cells.set(key, list);
    return list;
  }

  update(px: number, py: number, now: number) {
    if (now < this.next) return;
    this.next = now + 500;
    for (const s of [...this.active]) {
      if (Math.hypot(s.x - px, s.y - py) <= FAR) continue;
      if (s.sprite) (s.kind !== 'drzewo' ? this.remove(s.sprite) : s.sprite.destroy());
      s.sprite = undefined;
      this.active.delete(s);
    }
    // Only where there is forest at all.
    const { areas } = this.city.query({ x0: px - NEAR, y0: py - NEAR, x1: px + NEAR, y1: py + NEAR });
    if (!areas.some((a) => a.kind === 'forest' || a.kind === 'allotments' || a.kind === 'farmland')) return;
    for (const q of kratki(this.city, this.cell, px - NEAR, py - NEAR, px + NEAR, py + NEAR)) {
      for (const s of this.spotsOf(q)) {
        if (s.sprite || Math.hypot(s.x - px, s.y - py) > NEAR) continue;
        if (s.kind !== 'drzewo') {
          if (this.gone.has(s.id)) continue;
          // Zimą grzybów w lesie nie ma (rosną w jaskiniach, content/poryRoku.ts); warzywa w grządkach zostają.
          if (s.kind === 'grzyb' && !this.grzybyTeraz()) continue;
          s.sprite = this.spawn(s);
        } else {
          s.sprite = this.scene.add.image(s.x, s.y, TEX.pine, this.gone.has(s.id) ? 'stump' : 'full').setOrigin(0.5, 0.92).setScale(artScale(TEX.pine)).setDepth(s.y);
        }
        this.active.add(s);
      }
    }
  }

  /** Czy w lesie rosną teraz grzyby (zimą nie – szerokość z miejsca mapy). */
  private grzybyTeraz() {
    const ll = this.city.toLatLon(this.cell * 0.5, this.cell * 0.5);
    return grzybyWLesie(Number.isFinite(ll?.lat) ? ll.lat : 52);
  }

  /** A mushroom was picked up: it stays gone until the next login. */
  picked(id: string) {
    this.gone.add(id);
    for (const s of this.active) if (s.id === id) {
      s.sprite = undefined;
      this.active.delete(s);
    }
  }

  /** The nearest vegetable (not picked, not being picked) a swing at (x, y) reaches. */
  vegAt(x: number, y: number, reach: number, busy: Set<string>): ForestSpot | null {
    let best: ForestSpot | null = null;
    let bd = reach;
    for (const s of this.active) {
      if (s.kind !== 'warzywo' || this.gone.has(s.id) || busy.has(s.id)) continue;
      const d = Math.hypot(s.x - x, s.y - 3 - y);
      if (d < bd) {
        bd = d;
        best = s;
      }
    }
    return best;
  }

  /** Is a point inside a standing trunk? (for collisions) */
  blocked(x: number, y: number) {
    for (const s of this.active) if (s.kind === 'drzewo' && !this.gone.has(s.id) && Math.abs(s.x - x) < 3 && Math.abs(s.y - y) < 2.5) return true;
    return false;
  }

  /** The nearest standing tree a swing at (x, y) hits. */
  hitAt(x: number, y: number, reach: number): ForestSpot | null {
    let best: ForestSpot | null = null;
    let bd = reach;
    for (const s of this.active) {
      if (s.kind !== 'drzewo' || this.gone.has(s.id)) continue;
      const d = Math.hypot(s.x - x, s.y - 8 - y);
      if (d < bd) {
        bd = d;
        best = s;
      }
    }
    return best;
  }

  /** Standing pines within `r` of (x, y) (for the ACT button). */
  pinesNear(x: number, y: number, r: number): ForestSpot[] {
    return [...this.active].filter((s) => s.kind === 'drzewo' && !this.gone.has(s.id) && Math.hypot(s.x - x, s.y - y) <= r);
  }

  /** Vegetables (not picked) within `r` of (x, y) (for the ACT button). */
  vegNear(x: number, y: number, r: number): ForestSpot[] {
    return [...this.active].filter((s) => s.kind === 'warzywo' && !this.gone.has(s.id) && Math.hypot(s.x - x, s.y - y) <= r);
  }

  /** One axe blow; true when the tree falls (and gives wood). */
  chop(s: ForestSpot): boolean {
    if (s.sprite) this.scene.tweens.add({ targets: s.sprite, angle: { from: -5, to: 5 }, duration: 50, yoyo: true, repeat: 1, onComplete: () => s.sprite?.setAngle(0) });
    if (--s.left > 0) return false;
    this.gone.add(s.id);
    s.sprite?.setFrame('stump');
    return true;
  }
}

// ---------------------------------------------------------------- monster gangs

const KM = 1000 * PX_PER_M;

export interface StreetSpawn {
  x: number;
  y: number;
  kind: RodzajWroga;
  /** A berserker (content/gangi.ts BERSERKER). */
  berserk?: boolean;
}

type PamiecGangu = { grupa: PierwszaGrupa; spots: StreetSpawn[] };
const logowaniaUlicy = new PamiecMiejsc<PamiecGangu>();

/** One gang: its territory, where its members stand, who is still alive, its boss. */
export interface Gang {
  id: string;
  kind: RodzajGangu;
  x: number;
  y: number;
  /** Territory radius (px). */
  r: number;
  /** Member spots, made once the territory is loaded. */
  spots: StreetSpawn[] | null;
  /** No safe location yet. Keep the quest ID for a retry, but no danger or fog. */
  wstrzymany?: boolean;
  /** Indexes of spots whose member is still alive. */
  alive: Set<number>;
  /** Spawned members (spot index → enemy). */
  members: Map<number, unknown>;
  boss: 'none' | 'out' | 'dead';
  bossObj?: unknown;
  grupa?: PierwszaGrupa;
  /** When it was broken up (scene time), 0 while active. */
  clearedAt: number;
  /** The red mist: a soft inside and puffs of smoke along the border. */
  fog?: { inside: Phaser.GameObjects.Image; puffs: Phaser.GameObjects.Image[]; zdjeta?: boolean };
  /** The last descriptive counter shown (content/gangi.ts stanGangu). */
  said?: string;
}

function hashStr2(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * Monsters live in gangs (content/gangi.ts): random territories per 1 km
 * square (new each login), away from important places; members stand at
 * their spots and come out when they see the hero. The last one falling
 * brings out the boss; beating him breaks the gang up.
 */
/** The red mist's two soft textures (a puff, an even inside): shared by gangs and hunting grounds (Lowiska.ts). */
export function mgielkaTekstury(scene: Phaser.Scene) {
    const tex = scene.textures;
    const soft = (key: string, n: number, alpha: (r: number) => number) => {
      if (tex.exists(key)) return;
      const c = tex.createCanvas(key, n, n)!;
      const ctx = c.getContext();
      const img = ctx.createImageData(n, n);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const r = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2);
        const i = (y * n + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
        img.data[i + 3] = Math.round(255 * Math.max(0, Math.min(1, alpha(r))));
      }
      ctx.putImageData(img, 0, 0);
      c.refresh();
    };
    // A puff: dense in the middle, fading out smoothly.
    soft('gang-klab', 64, (r) => (r >= 1 ? 0 : (1 - r * r) ** 1.6));
    // The inside: even, then fading in the outer fifth (the puffs cover the border).
    soft('gang-wnetrze', 256, (r) => (r < 0.8 ? 1 : r >= 1 ? 0 : 1 - (r - 0.8) / 0.2));
  }


export class StreetEnemies {
  /**
   * New controls test (walka/live.ts, owner 26 Oct 2026): only the WEAKEST small groups (GRUPKA_SLABA: 3 imps or 3
   * wolves) at random spots, in red-mist areas 3× smaller; no boss, no berserker, no night/rain swaps.
   */
  slabe = false;
  private gangs: Gang[] = [];
  private pamiec?: Map<string,PamiecGangu>;
  private dlugosci = new Map<string,number>();
  get grupy() { return this.gangs; }
  private planned = new Set<string>();
  private next = 0;

  constructor(
    private scene: Phaser.Scene,
    private city: CityMap,
    /** Places to keep gangs away from (doors, home). */
    private avoid: { x: number; y: number }[],
    private spawn: (s: StreetSpawn, gang: Gang) => unknown,
    private despawn: (e: unknown) => boolean,
    /** More or fewer gangs (difficulty, night). */
    private density = 1,
    /** Per-login seed: new gangs every time. */
    private seed = 0,
    private events: OpcjeMiejsca & { przyStalym?: (x: number, y: number) => boolean; przyNpc?: (x: number, y: number) => boolean; bossOut: (g: Gang) => void; cleared: (g: Gang) => void; stan?: (g: Gang, text: string) => void; heroLevel?: () => number; pora?: () => { mokro: boolean } } = { bossOut: () => {}, cleared: () => {} },
  ) {
    // Mist taken off the display list isn't destroyed by the scene's shutdown: do it here.
    if (events.poPierwszej) {
      this.pamiec = logowaniaUlicy.mapa(seed,city.id);
      // Po powrocie ze zmienioną gęstością zaludnienia lub trudnością
      // trzeba odwiedzić również starsze numery, bez tworzenia luk od nowa.
      for (const id of this.pamiec.keys()) {
        const k = id.lastIndexOf(':'), pole = id.slice(0,k);
        this.dlugosci.set(pole,Math.max(this.dlugosci.get(pole) ?? 0,Number(id.slice(k+1))+1));
      }
    }
    scene.events.once('shutdown', () => {
      this.odloz();
      for (const g of this.gangs) if (g.fog?.zdjeta) this.dropMist(g);
    });
  }

  odloz() {
    if (!this.pamiec) return;
    for (const g of this.gangs) for (const [i,m] of g.members) g.grupa?.schowaj(i,m);
  }

  /** Mgła i cywile zależą również od późniejszych fal. Wypłata za I już nastąpiła. */
  trwa(g: Gang) {
    return !g.clearedAt || !!(g.grupa && this.events.trwa?.(g.grupa.miejsce));
  }

  /** Mgiełki wydarzeń poza gangami: rekwizyt przy drodze i wejście, z którego wychodzą posiłki. */
  private mgly: (Pick<Gang, 'id' | 'x' | 'y' | 'r' | 'fog'>)[] = [];
  ustawMgly(lista: { id: string; x: number; y: number; r: number }[]) {
    this.mgly = this.mgly.filter(g => lista.some(n => n.id === g.id && n.x === g.x && n.y === g.y) || (this.dropMist(g), false));
    for (const n of lista) if (!this.mgly.some(g => g.id === n.id)) {
      const g: (typeof this.mgly)[number] = { ...n };
      this.makeMist(g);
      this.mgly.push(g);
    }
  }
  private wMglach(x: number, y: number) {
    return this.mgly.some(g => Math.abs(g.x - x) < g.r && Math.abs(g.y - y) < g.r && Math.hypot(g.x - x, g.y - y) < g.r);
  }
  get strefyMgiel() { return this.mgly; }

  private nearAvoid(x: number, y: number, m: number) {
    const d = m * PX_PER_M;
    if (this.events.przyNpc?.(x, y) || punktPamieci(this.city, x, y) || przyDuzymCudzie(this.city, x, y)) return true; // miejsca pamięci (Majdanek…): żadnych gangów
    return this.avoid.some((p) => Math.abs(p.x - x) < d && Math.abs(p.y - y) < d && Math.hypot(p.x - x, p.y - y) < d);
  }

  /** The gangs whose centre lies in one 1 km square. */
  private planCell(q: Kratka) {
    const { cx, cy } = q, key = kluczKratki(this.city, q);
    if (this.planned.has(key)) return;
    this.planned.add(key);
    const r = rng(hashStr2(`${q.id}:gangs:${this.slabe ? 0 : this.seed}:${q.kx},${q.ky}`));
    // Out in the villages and fields (few places) more gangs, or walks there are empty.
    const box = { x0: cx * KM, y0: cy * KM, x1: (cx + 1) * KM, y1: (cy + 1) * KM };
    const places = this.city.places.filter((p) => p.door.x >= box.x0 && p.door.x < box.x1 && p.door.y >= box.y0 && p.door.y < box.y1).length;
    const extra = places < GANG_WIES.miejscMniejNiz ? GANG_WIES.mnoznik : 1;
    (this.slabe ? [GRUPKA_SLABA] : GANGI).forEach((kind, ki) => {
      const want = kind.naKm2 * this.density * extra;
      const n = Math.floor(want) + (r() < want % 1 ? 1 : 0);
      const ile = this.slabe ? Math.max(n,this.dlugosci.get(`${key}:${ki}`) ?? 0) : n;
      for (let i = 0; i < ile; i++) {
        const id = `${key}:${ki}:${i}`;
        const znany = this.slabe && this.pamiec?.get(id);
        if (znany) {
          const { grupa,spots } = znany;
          const { x,y } = grupa.miejsce;
          const koniec = !grupa.zywi.size || this.events.rozbite?.(grupa.miejsce);
          this.gangs.push({ id,kind,x,y,r:kind.promienM*PX_PER_M,spots,grupa,alive:grupa.zywi,members:new Map(),
            boss:koniec ? 'dead' : 'out', clearedAt:koniec ? Math.max(1,this.scene.time.now) : 0 });
          continue;
        }
        if (i >= n) continue;
        for (let t = 0; t < 12; t++) {
          const x = (cx + r()) * KM;
          const y = (cy + r()) * KM;
          if (this.city.isBlocked(x, y) || this.nearAvoid(x, y, GANG_OD_MIEJSC_M)) continue;
          if (this.pamiec && this.slabe && !stanowisko(this.city,x,y,this.events.stanowisko)) continue;
          // Mostly by a road, so walkers come across them.
          if (t < 9 && !this.nearRoad(x, y, GANG_WIES.odDrogiM * PX_PER_M)) continue;
          // Not on top of another gang.
          if (this.gangs.some((g) => Math.hypot(g.x - x, g.y - y) < (g.r + kind.promienM * PX_PER_M) * 0.6)) continue;
          // Not in a monster settlement (src/siedliska): the camp has its own residents.
          if (this.city.siedliska.some((sd) => Math.hypot(sd.x - x, sd.y - y) < kind.promienM * PX_PER_M + 80 * PX_PER_M)) continue;
          this.gangs.push({ id, kind, x, y, r: kind.promienM * PX_PER_M, spots: null, alive: new Set(), members: new Map(), boss: 'none', clearedAt: 0 });
          break;
        }
      }
    });
  }

  /**
   * A settlement appeared (src/siedliska): gangs planned on that spot earlier this session and not met yet go away
   * (gangs are per-login and random, settlements are fixed – the camp wins). Gangs already fighting stay.
   */
  usunPrzySiedlisku(x: number, y: number, r: number) {
    this.gangs = this.gangs.filter((g) => g.grupa || g.members.size > 0 || g.clearedAt > 0 || Math.hypot(g.x - x, g.y - y) >= g.r + r || (this.dropMist(g), false));
  }

  private nearRoad(x: number, y: number, r: number) {
    return this.city.query({ x0: x - r, y0: y - r, x1: x + r, y1: y + r }).lines.some((l) => l.kind === 'major' || l.kind === 'medium' || l.kind === 'minor' || l.kind === 'track');
  }

  // Only for unoccupied positions. A late fixed resident must not leave a
  // permanently unspawnable member in the gang's alive counter.
  private zapasowe(g: Gang, i: number) {
    const r = rng(hashStr2(bezMapy(g.id) + ':wolne:' + i));
    for (let t = 0; t < 32; t++) {
      const a = r() * 2 * Math.PI, d = (0.25 + 0.6 * r()) * g.r;
      const x = g.x + d * Math.cos(a), y = g.y + d * Math.sin(a);
      if (i === -2 && (this.city.siedliska.some(s => Math.hypot(x-s.x, y-s.y) < g.r + 80 * PX_PER_M)
        || this.gangs.some(h => h !== g && !h.clearedAt && Math.hypot(h.x-x, h.y-y) < 0.6 * (h.r + g.r)))) continue;
      if (this.city.isFree(x, y, 4, 4) && !this.nearAvoid(x, y, GANG_CZLONEK_OD_DRZWI_M)
          && (!g.grupa || stanowisko(this.city,x,y,this.events.stanowisko))
          && !g.spots?.some(p => Math.hypot(p.x - x, p.y - y) < 10)) return { x, y };
    }
  }

  /** Where the members stand, once the territory is loaded. */
  private makeSpots(g: Gang) {
    if (this.slabe) {
      const r = rng(hashStr2(`${bezMapy(g.id)}:stale:slabe`));
      const [lo, hi] = g.kind.czlonkow;
      const want = lo + Math.floor(r() * (hi - lo + 1));
      // One kind per group: wolves out in the green, imps elsewhere.
      const zielono = this.city.areaKindsAt(g.x, g.y).some((k) => ZIELONE.has(k));
      const kind: RodzajWroga = zielono ? 'wilk' : 'glut';
      if(kind==='glut' && this.pamiec && g.kind===GRUPKA_SLABA){
        const punkt=naJezdni(this.city,g,(x,y)=>!this.nearAvoid(x,y,GANG_OD_MIEJSC_M)
          && !this.gangs.some(h=>h!==g && Math.hypot(x-h.x,y-h.y)<.6*(g.r+h.r))
          && !this.city.siedliska.some(s=>Math.hypot(s.x-x,s.y-y)<g.r+80*PX_PER_M)
          && stanowisko(this.city,x,y,this.events.stanowisko));
        if(punkt) Object.assign(g,punkt);
      }
      const spots: StreetSpawn[] = [];
      for (let t = 0; spots.length < want && t < want * 40; t++) {
        const a = r() * Math.PI * 2;
        const d = (0.2 + 0.65 * Math.sqrt(r())) * g.r;
        const x = g.x + Math.cos(a) * d, y = g.y + Math.sin(a) * d;
        if (!this.city.isFree(x, y, 4, 4) || this.nearAvoid(x, y, GANG_CZLONEK_OD_DRZWI_M)) continue;
        // Spread out (owner 26 Oct 2026: „bardziej rozproszone”), not in one heap.
        if (t < want * 30 && spots.some((q) => Math.hypot(q.x - x, q.y - y) < 10)) continue;
        spots.push({ x, y, kind });
      }
      g.spots = spots;
      g.boss = 'out'; // no boss comes out: the last member down breaks the group up
      spots.forEach((_, i) => g.alive.add(i));
      // Tylko proceduralne grupki live. Gangi zadaniowe zachowują własne reguły.
      if (spots.length && this.pamiec && g.kind === GRUPKA_SLABA) {
        const {id,x,y} = g;
        g.grupa = new PierwszaGrupa({ mapa:mapaZKlucza(this.city,id), zrodlo:'ulica', id:bezMapy(id),x,y,gatunek:kind },g.alive);
        this.pamiec.set(id,{grupa:g.grupa,spots});
        if (!g.alive.size || this.events.rozbite?.(g.grupa.miejsce)) {
          g.boss = 'dead';
          g.clearedAt = Math.max(1,this.scene.time.now);
          g.alive.clear();
        }
      }
      return;
    }
    const r = rng(hashStr2(`${bezMapy(g.id)}:${this.seed}:spots`));
    const [lo, hi] = g.kind.czlonkow;
    const want = lo + Math.floor(r() * (hi - lo + 1));
    const spots: StreetSpawn[] = [];
    for (let t = 0; spots.length < want && t < want * 40; t++) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * g.r * 0.9;
      const x = g.x + Math.cos(a) * d;
      const y = g.y + Math.sin(a) * d;
      if (!this.city.isFree(x, y, 4, 4) || this.nearAvoid(x, y, GANG_CZLONEK_OD_DRZWI_M)) continue;
      spots.push({ x, y, kind: this.kindAt(x, y) });
    }
    // Some gangs have one berserker.
    if (spots.length && r() < BERSERKER.szansa) spots[Math.floor(r() * spots.length)].berserk = true;
    g.spots = spots;
    spots.forEach((_, i) => g.alive.add(i));
  }

  /** Who lives here: dryads in forests, skeletons by cemeteries, zombies by water, else imps (and a few bandits). */
  private kindAt(x: number, y: number): RodzajWroga {
    if (this.city.areaKindsAt(x, y).includes('forest')) return 'driada';
    if (this.city.areaNear(x, y, 30 * PX_PER_M, 'cemetery')) return 'szkielet';
    if (this.city.nearWater(x, y, 30 * PX_PER_M)) return 'zombie';
    return 'glut';
  }

  /**
   * Who stands on an imp's spot right now (content/pogoda.ts SKLAD_GANGOW): bandits;
   * in the rain water blobs, and every few of them their master, a wodnik. Fixed per spot (no reshuffling on every respawn).
   */
  private forNow(s: StreetSpawn, i: number, g: Gang): StreetSpawn {
    if (s.kind !== 'glut' || this.slabe) return s;
    const pora = this.events.pora?.() ?? { mokro: false };
    const h = hashStr2(`${bezMapy(g.id)}:${i}:kto`) / 4294967296;
    const S = SKLAD_GANGOW;
    if (h < S.bandyciDzien) return { ...s, kind: 'bandyta' };
    if (pora.mokro) return { ...s, kind: i % S.blobowNaWodnika === 0 ? 'wodnik' : 'blob' };
    return s;
  }

  /** Is this point inside a gang's territory where people shouldn't be (active, or broken up less than a minute ago)? */
  blocks(x: number, y: number) {
    if (this.wMglach(x, y)) return true;
    const now = this.scene.time.now;
    for (const g of this.gangs) {
      if (g.wstrzymany || (!this.trwa(g) && now - g.clearedAt > GANG_POWROT_S * 1000)) continue;
      if (Math.abs(g.x - x) < g.r && Math.abs(g.y - y) < g.r && Math.hypot(g.x - x, g.y - y) < g.r) return true;
    }
    return false;
  }

  /** The nearest active gang within `maxPx` (big gangs count 3× farther: a beginner should meet a small one). */
  nearestGang(x: number, y: number, maxPx: number) {
    let best: Gang | null = null;
    let bd = Infinity;
    for (const g of this.gangs) {
      if (g.wstrzymany || g.clearedAt) continue;
      const d = Math.hypot(g.x - x, g.y - y);
      if (d > maxPx) continue;
      const w = d * (g.kind.herszt === 'wielki_herszt' ? 3 : 1);
      if (w < bd) {
        bd = w;
        best = g;
      }
    }
    return best ? { x: best.x, y: best.y, r: best.r } : null;
  }

  /** Inside any active red mist (new controls test: outside it life and stamina come back). */
  wMgle(x: number, y: number) {
    return this.wMglach(x, y) || this.gangs.some((g) => !g.wstrzymany && Math.abs(g.x - x) < g.r && Math.abs(g.y - y) < g.r && Math.hypot(g.x - x, g.y - y) < g.r && this.trwa(g));
  }

  /** The active gang whose territory the point is in, if any. */
  gangAt(x: number, y: number) {
    return this.gangs.find((g) => !g.wstrzymany && !g.clearedAt && Math.hypot(g.x - x, g.y - y) < g.r) ?? null;
  }

  /** A gang member or boss was killed. */
  killed(e: unknown) {
    for (const g of this.gangs) {
      if (g.bossObj === e) {
        g.boss = 'dead';
        g.bossObj = undefined;
        g.clearedAt = this.scene.time.now;
        this.dropMist(g);
        this.events.cleared(g);
        return;
      }
      for (const [i, m] of g.members) {
        if (m !== e) continue;
        g.members.delete(i);
        if (g.grupa) g.grupa.zabity(i);
        else g.alive.delete(i);
        if (this.slabe) {
          // Every group (the boss's too) beaten: the gang is broken up.
          if (!g.alive.size) {
            g.boss = 'dead';
            g.clearedAt = Math.max(1,this.scene.time.now);
            const m = g.grupa?.miejsce;
            if (!m || !this.events.rozbite?.(m)) {
              this.events.cleared(g);
              if (m) this.events.poPierwszej?.(m);
            }
            if (!this.trwa(g)) this.dropMist(g);
          }
          return;
        }
        this.tell(g);
        if (!g.alive.size && g.boss === 'none') {
          this.tryBoss(g);
        }
        return;
      }
    }
  }

  // A passer-by may have reached a planned point. Retry without marking the boss as spawned.
  private tryBoss(g: Gang) {
    let p = this.city.isFree(g.x, g.y, 6, 6) ? g : this.city.freeNear(g.x, g.y);
    if (this.events.przyStalym?.(p.x, p.y)) {
      const alt = this.zapasowe(g, -1);
      if (!alt) return;
      p = alt;
    }
    if (this.events.przyNpc?.(p.x, p.y)) return;
    g.boss = 'out';
    g.bossObj = this.spawn({ x: p.x, y: p.y, kind: g.kind.herszt }, g);
    this.spawnEscort(g, p);
    this.events.bossOut(g);
  }

  /** The boss's guards: one more per level threshold the hero has passed; from a higher level one may be a berserker. */
  private spawnEscort(g: Gang, at: { x: number; y: number }) {
    const lvl = this.events.heroLevel?.() ?? 1;
    const O = OBSTAWA_HERSZTA;
    const n = O.progi.filter((p) => lvl >= p).length;
    const berserk = lvl >= O.berserkerOd && Math.random() < O.szansaBerserkera ? Math.floor(Math.random() * n) : -1;
    for (let i = 0; i < n; i++) {
      const a = (i / Math.max(1, n)) * Math.PI * 2 + Math.PI / 4;
      const x = at.x + Math.cos(a) * 16, y = at.y + Math.sin(a) * 12;
      const p = this.city.isFree(x, y, 4, 4) ? { x, y } : this.city.freeNear(x, y);
      if (this.events.przyNpc?.(p.x, p.y)) continue;
      this.spawn(this.forNow({ x: p.x, y: p.y, kind: this.kindAt(p.x, p.y), berserk: i === berserk }, 1000 + i, g), g);
    }
  }

  /** The descriptive counter: says how the gang is doing when that changes. */
  private tell(g: Gang) {
    const t = stanGangu(g.alive.size, g.spots?.length ?? g.alive.size);
    if (!t || t === g.said) return;
    g.said = t;
    this.events.stan?.(g, t);
  }

  update(px: number, py: number, now: number) {
    this.drawFlies(now);
    this.breatheMist(now);
    if (now < this.next) return;
    this.next = now + 700;
    for (const q of kratki(this.city, KM, px - 2 * KM, py - 2 * KM, px + 2 * KM, py + 2 * KM)) {
      const { cx, cy } = q;
      if (this.city.ready({ x0: cx * KM, y0: cy * KM, x1: (cx + 1) * KM, y1: (cy + 1) * KM })) this.planCell(q);
    }
    for (const g of this.gangs) {
      let d = Math.hypot(g.x - px, g.y - py);
      if (g.grupa?.odnowic() && !g.members.size && d>g.r+60*PX_PER_M) {
        this.pamiec?.delete(g.id);
        g.grupa=undefined; g.clearedAt=0; g.said=undefined; g.spots=null; g.alive=new Set();
      }
      // A neighbouring tile may have supplied a fixed resident after planning.
      // Only unoccupied plans may move. Dormant plans cause no fog or avoidance.
      if (!g.spots && d < g.r + 350 * PX_PER_M) {
        const ready = () => this.city.ready({ x0:g.x-g.r, y0:g.y-g.r, x1:g.x+g.r, y1:g.y+g.r });
        if (!ready()) continue;
        if (this.events.przyStalym?.(g.x, g.y)) {
          this.dropMist(g);
          const alt = this.zapasowe(g, -2);
          g.wstrzymany = true;
          if (!alt) continue;
          Object.assign(g, alt);
          d = Math.hypot(g.x - px, g.y - py);
          if (!ready()) continue;
        }
        this.makeSpots(g);
        g.wstrzymany = !g.alive.size && !g.clearedAt;
        if (g.wstrzymany) {
          this.dropMist(g);
          g.spots = null;
        }
      }
      if (g.wstrzymany) continue;
      // The red mist over an active territory near the hero.
      if (this.trwa(g) && d < g.r + 1500 * PX_PER_M) {
        if (!g.fog) this.makeMist(g);
      } else if (g.fog) this.dropMist(g);
      if (g.clearedAt) continue;
      // Walking into a territory: say how many are there.
      if (d < g.r && g.spots && !g.said && !this.events.przyNpc?.(px, py)) this.tell(g);
      const near = d < g.r + 350 * PX_PER_M;
      if (near) {
        if (g.boss === 'none' && g.spots?.length && !g.alive.size) this.tryBoss(g);
        for (const i of g.alive) {
          if (g.members.has(i)) continue;
          const spot = g.spots![i];
          if (this.events.przyStalym?.(spot.x, spot.y) ||
              (g.grupa && !stanowisko(this.city,spot.x,spot.y,this.events.stanowisko))) {
            const alt = this.zapasowe(g, i);
            if (!alt) continue;
            Object.assign(spot, alt);
          }
          if (this.events.przyNpc?.(spot.x, spot.y)) continue;
          const e = this.spawn(this.forNow(spot,i,g),g);
          g.grupa?.przywroc(i,e);
          g.members.set(i,e);
        }
      } else if (d > g.r + 700 * PX_PER_M) {
        // Far away: the members go home (unless chasing), still alive for later.
        for (const [i, m] of g.members) {
          g.grupa?.schowaj(i,m);
          if (this.despawn(m)) g.members.delete(i);
        }
      }
    }
  }

  /** Soft round textures for the gang mist: a puff of smoke and an inside that fades towards its edge. */
  private mistTextures() {
    mgielkaTekstury(this.scene);
  }

  private makeMist(g: Pick<Gang, 'id' | 'x' | 'y' | 'r' | 'fog'>) {
    this.mistTextures();
    const M = GANG_MGLA;
    // Małe wydarzenie (rekwizyt, wejście): drobniejsza, lżejsza mgiełka.
    const lekko = g.r < 70 ? 0.68 : 1;
    const d = GROUND_DEPTH + 1;
    const inside = this.scene.add.image(g.x, g.y, 'gang-wnetrze').setDisplaySize(g.r * 2, g.r * 2).setTint(M.kolor).setAlpha(M.alfa).setDepth(d);
    const r = rng(hashStr2(`${g.id}:mgla`));
    const n = Math.max(16, Math.round((Math.PI * 2 * g.r) / M.klebyCoPx));
    const puffs: Phaser.GameObjects.Image[] = [];
    for (let i = 0; i < n; i++) {
      const a = ((i + r() * 0.8) / n) * Math.PI * 2;
      const rr = g.r + (r() * 2 - 1) * M.klebyRozrzut;
      const size = lekko * (M.klebyPx[0] + r() * (M.klebyPx[1] - M.klebyPx[0]));
      const alpha = lekko * (M.klebyAlfa[0] + r() * (M.klebyAlfa[1] - M.klebyAlfa[0]));
      const p = this.scene.add.image(g.x + Math.cos(a) * rr, g.y + Math.sin(a) * rr, 'gang-klab')
        .setDisplaySize(size, size * (0.75 + r() * 0.3)).setTint(r() < 0.35 ? 0xff7a7a : M.kolor).setAlpha(alpha).setDepth(d + 0.5);
      p.setData('a', alpha).setData('s', p.scaleX).setData('f', r() * Math.PI * 2).setData('t', M.oddechS[0] + r() * (M.oddechS[1] - M.oddechS[0]));
      puffs.push(p);
    }
    g.fog = { inside, puffs };
  }

  private dropMist(g: Pick<Gang, 'fog'>) {
    if (!g.fog) return;
    g.fog.inside.destroy();
    for (const p of g.fog.puffs) p.destroy();
    g.fog = undefined;
  }

  /** The border's puffs breathe slowly; those off screen are hidden (hundreds per gang). */
  private breatheMist(now: number) {
    const v = this.scene.cameras.main.worldView;
    const t = now / 1000;
    for (const g of [...this.gangs, ...this.mgly]) {
      if (!g.fog) continue;
      const near = g.x + g.r + 40 > v.x && g.x - g.r - 40 < v.right && g.y + g.r + 40 > v.y && g.y - g.r - 40 < v.bottom;
      // A gang away from the screen: its mist leaves the display list (hundreds of puffs per gang were sorted
      // and checked every frame while hidden).
      if (!near) {
        if (!g.fog.zdjeta) {
          g.fog.inside.setVisible(false);
          for (const p of g.fog.puffs) p.setVisible(false);
          zdejmijZListy(this.scene, [g.fog.inside, ...g.fog.puffs]);
          g.fog.zdjeta = true;
        }
        continue;
      }
      if (g.fog.zdjeta) {
        przywrocNaListe([g.fog.inside, ...g.fog.puffs]);
        g.fog.zdjeta = false;
      }
      g.fog.inside.setVisible(near);
      for (const p of g.fog.puffs) {
        const on = near && p.x > v.x - 30 && p.x < v.right + 30 && p.y > v.y - 30 && p.y < v.bottom + 30;
        p.setVisible(on);
        if (!on) continue;
        const w = Math.sin((t * Math.PI * 2) / (p.getData('t') as number) + (p.getData('f') as number));
        p.setAlpha((p.getData('a') as number) * (0.8 + 0.2 * w));
        const s = (p.getData('s') as number) * (1 + 0.08 * w);
        p.setScale(s, s * (p.scaleY / p.scaleX));
      }
    }
  }

  /** A spot for a gang about `m` metres from (x, y): free, loaded, away from places and other gangs, by a road. */
  gangSpot(x: number, y: number, m: number, kindName: string) {
    const kind = GANGI.find((k) => k.nazwa === kindName) ?? GANGI[0];
    const rad = kind.promienM * PX_PER_M;
    for (let t = 0; t < 120; t++) {
      const a = Math.random() * Math.PI * 2;
      const d = (m * (0.88 + Math.random() * 0.24)) * PX_PER_M;
      const gx = x + Math.cos(a) * d;
      const gy = y + Math.sin(a) * d;
      if (!this.city.ready({ x0: gx - rad, y0: gy - rad, x1: gx + rad, y1: gy + rad })) continue;
      if (this.city.isBlocked(gx, gy) || this.nearAvoid(gx, gy, GANG_OD_MIEJSC_M)) continue;
      if (t < 90 && !this.nearRoad(gx, gy, GANG_WIES.odDrogiM * PX_PER_M)) continue;
      if (this.gangs.some((g) => !g.clearedAt && Math.hypot(g.x - gx, g.y - gy) < (g.r + rad) * 0.6)) continue;
      return { x: Math.round(gx), y: Math.round(gy) };
    }
    return null;
  }

  /** Puts a gang of that kind exactly there (a quest's gang); nothing when one with this id is already there. */
  placeGang(id: string, x: number, y: number, kindName: string) {
    if (this.gangs.some((g) => g.id === id)) return;
    const kind = GANGI.find((k) => k.nazwa === kindName) ?? GANGI[0];
    // Gangs planned on top of it step aside.
    this.gangs = this.gangs.filter((g) => g.grupa || g.members.size || g.clearedAt || Math.hypot(g.x - x, g.y - y) >= (g.r + kind.promienM * PX_PER_M) * 0.6 || (this.dropMist(g), false));
    this.gangs.push({ id, kind, x, y, r: kind.promienM * PX_PER_M, spots: null, alive: new Set(), members: new Map(), boss: 'none', clearedAt: 0 });
  }

  private flies?: Phaser.GameObjects.Graphics;

  /** One-pixel flies buzzing over the misty territories in view (fixed spots on a grid, so they don't follow the hero). */
  private drawFlies(now: number) {
    // Only over active territories (never outside the red mist).
    const misty = this.gangs.filter((g) => g.fog && this.trwa(g));
    if (!misty.length) {
      this.flies?.clear();
      return;
    }
    const f = (this.flies ??= this.scene.add.graphics().setDepth(GROUND_DEPTH + 2));
    f.clear().fillStyle(GANG_MUSZKI.kolor, 1);
    const v = this.scene.cameras.main.worldView;
    const c = GANG_MUSZKI.coPx;
    const t = now / 1000;
    for (let gx = Math.floor(v.x / c); gx <= Math.floor(v.right / c); gx++)
      for (let gy = Math.floor(v.y / c); gy <= Math.floor(v.bottom / c); gy++) {
        const h = hashStr2(`${gx},${gy}`);
        if (h % GANG_MUSZKI.coIleKratek) continue;
        const ph = (h >>> 8) % 628 / 100;
        const sp = 1.5 + ((h >>> 4) % 20) / 10;
        const x = Math.round(gx * c + ((h >>> 12) % c) + Math.sin(t * sp + ph) * 7 + Math.sin(t * sp * 2.7) * 2);
        const y = Math.round(gy * c + ((h >>> 20) % c) + Math.cos(t * sp * 1.3 + ph) * 5);
        // A bit inside the edge, so none buzz just outside the mist.
        if (misty.some((g) => (x - g.x) ** 2 + (y - g.y) ** 2 < (g.r - 12) ** 2)) f.fillRect(x, y, 1, 1);
      }
  }
}

// ---------------------------------------------------------------- training grounds

export type StationKind = 'miecz' | 'luk' | 'magia';
const STATION_TEX: Record<StationKind, string> = { miecz: TEX.dummy, luk: TEX.target, magia: TEX.crystal };

export interface Station {
  kind: StationKind;
  x: number;
  y: number;
  sprite?: Phaser.GameObjects.Image;
  /** The second dummy at the far end of a big pitch (the coach's challenge). */
  far?: boolean;
}

/** The sporty people: a coach by the dummies of big pitches, a runner on small ones. */
export interface SportNpc {
  id: string;
  role: 'trener' | 'biegacz' | 'sedzia';
  x: number;
  y: number;
  area: Area;
  sprite?: Phaser.GameObjects.Sprite;
  /** The Arena's banners on poles by the pitch / the stadium's gate (judges only). */
  flagi?: Phaser.GameObjects.GameObject[];
  flagSpots?: Set<string>;
}

export const SPORTY_TEX = 'sporty';

/** The Arena banners' iron pole: map px tall (drawn at 2 picture px per map px). */
const MASZT_H = 26;
/** The notice board in front of an arena (loaded with the banners). */
const TABLICA = 'arena-tablica';
function maszt(scene: Phaser.Scene) {
  const key = 'arena-maszt';
  if (scene.textures.exists(key)) return key;
  const w = 5, h = MASZT_H * 2;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = '#1e1a24';
  g.fillRect(1, 2, 3, h - 2);
  g.fillStyle = '#5b5568';
  g.fillRect(2, 3, 1, h - 5);
  // A brass knob on top and a stone foot.
  g.fillStyle = '#1e1a24';
  g.fillRect(0, 0, 5, 4);
  g.fillStyle = '#d8b25a';
  g.fillRect(1, 1, 3, 2);
  g.fillStyle = '#1e1a24';
  g.fillRect(0, h - 3, 5, 3);
  g.fillStyle = '#8a8478';
  g.fillRect(1, h - 2, 3, 1);
  scene.textures.addCanvas(key, c);
  scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
  return key;
}

/**
 * Big pitches (content/sport.ts): a dummy (sword), a target (bow), a crystal
 * (magic), a second dummy far away and the coach. Small pitches: a runner.
 */
export class Training {
  private generated = new Map<Area, Station[]>();
  private people = new Map<Area, SportNpc | null>();
  private runnerPitch = new Map<string, Area | null>();
  private active = new Set<Station>();
  private activeNpcs = new Set<SportNpc>();
  private next = 0;

  constructor(private scene: Phaser.Scene, private city: CityMap) {
    // The sporty look: red shirt, white shorts.
    makeLookTexture(scene, SPORTY_TEX, { head: 0, build: 2, outfit: 0, hair: 2, skin: 2, hairColor: 1, top: 2, bottom: 6 });
    for (const dir of HERO_DIRS) {
      const key = `${SPORTY_TEX}-walk-${dir}`;
      if (!scene.anims.exists(key)) scene.anims.create({ key, frames: [1, 0, 2, 0].map((f) => ({ key: SPORTY_TEX, frame: `${dir}-${f}` })), frameRate: 12, repeat: -1 });
    }
  }

  static sizeM2(a: Area) {
    return ringsArea(a.rings[0]) / (PX_PER_M * PX_PER_M);
  }

  /** Dummies on a pitch from `kuklyOdM2`, but of neighbouring pitches only on the biggest one. */
  private hasStations(a: Area) {
    // A stadium's bowl is the Arena's sand (owner 18 Oct 2026).
    if (a.arena) return false;
    const m2 = Training.sizeM2(a);
    if (m2 < SPORT.kuklyOdM2) return false;
    const r = SPORT.sasiedziM * PX_PER_M;
    const cx = (a.x0 + a.x1) / 2, cy = (a.y0 + a.y1) / 2;
    for (const b of this.city.query({ x0: a.x0 - r, y0: a.y0 - r, x1: a.x1 + r, y1: a.y1 + r }).areas) {
      if (b === a || b.kind !== 'pitch') continue;
      // Near: the gap between the two pitches' boxes is under `sasiedziM`.
      const gx = Math.max(0, b.x0 - a.x1, a.x0 - b.x1), gy = Math.max(0, b.y0 - a.y1, a.y0 - b.y1);
      if (Math.hypot(gx, gy) > r) continue;
      const bm2 = Training.sizeM2(b);
      const bx = (b.x0 + b.x1) / 2, by = (b.y0 + b.y1) / 2;
      if (bm2 > m2 || (bm2 === m2 && (bx < cx || (bx === cx && by < cy)))) return false;
    }
    return true;
  }

  private stationsOf(a: Area): Station[] {
    let list = this.generated.get(a);
    if (list) return list;
    list = [];
    if (this.hasStations(a)) {
      // Centre of the pitch, nudged until the three stations stand free.
      const cx = (a.x0 + a.x1) / 2;
      const cy = (a.y0 + a.y1) / 2;
      const kinds: StationKind[] = ['miecz', 'luk', 'magia'];
      for (let tries = 0; tries < 30 && !list.length; tries++) {
        const ox = cx + (tries ? (Math.sin(tries * 7.1) * (a.x1 - a.x0)) / 3 : 0);
        const oy = cy + (tries ? (Math.cos(tries * 3.7) * (a.y1 - a.y0)) / 3 : 0);
        const spots = kinds.map((k, i) => ({ kind: k, x: ox + (i - 1) * TRENING.odstep * SKALA_POSTACI, y: oy }));
        if (spots.every((p) => pointInRings(a.rings, p.x, p.y) && this.city.isFree(p.x, p.y, 5, 5))) list = spots;
      }
      // The second dummy (the coach's challenge, big pitches only): as far along the pitch as fits (up to ~60 m).
      if (list.length && Training.sizeM2(a) >= SPORT.duzeBoiskoM2) {
        const a0 = list[0];
        let far: Station | null = null;
        for (let d = 60 * PX_PER_M; d > 15 * PX_PER_M && !far; d -= 5 * PX_PER_M) {
          for (let k = 0; k < 16 && !far; k++) {
            const ang = (k / 16) * Math.PI * 2;
            const x = a0.x + Math.cos(ang) * d;
            const y = a0.y + Math.sin(ang) * d;
            if (pointInRings(a.rings, x, y) && this.city.isFree(x, y, 6, 6)) far = { kind: 'miecz', x, y, far: true };
          }
        }
        if (far) list.push(far);
      }
    }
    this.generated.set(a, list);
    return list;
  }

  /**
   * At most one runner per 1 km square: of the small pitches whose centre lies
   * in the square, the one nearest the square's middle (always the same one).
   */
  private runnerPitchOf(a: Area): Area | null {
    const cell = 1000 * PX_PER_M;
    const q = kratkaW(this.city, cell, (a.x0 + a.x1) / 2, (a.y0 + a.y1) / 2);
    const kx = q.cx, ky = q.cy, key = kluczKratki(this.city, q, ':');
    if (this.runnerPitch.has(key)) return this.runnerPitch.get(key)!;
    const mx = (kx + 0.5) * cell, my = (ky + 0.5) * cell;
    let best: Area | null = null;
    let bestD = Infinity;
    for (const b of this.city.query({ x0: kx * cell, y0: ky * cell, x1: (kx + 1) * cell, y1: (ky + 1) * cell }).areas) {
      if (b.kind !== 'pitch') continue;
      const bx = (b.x0 + b.x1) / 2, by = (b.y0 + b.y1) / 2;
      if (bx < kx * cell || bx >= (kx + 1) * cell || by < ky * cell || by >= (ky + 1) * cell) continue;
      const m2 = Training.sizeM2(b);
      if (m2 < SPORT.maleBoiskoM2 || m2 >= SPORT.duzeBoiskoM2) continue;
      const d = Math.hypot(bx - mx, by - my);
      if (d < bestD) {
        bestD = d;
        best = b;
      }
    }
    this.runnerPitch.set(key, best);
    return best;
  }

  private personOf(a: Area): SportNpc | null {
    if (!SPORT.ludzie) return this.judgeOf(a);
    if (this.people.has(a)) return this.people.get(a)!;
    let npc: SportNpc | null = null;
    const m2 = Training.sizeM2(a);
    const w = wlasciciel(this.city, a.x0, a.y0), id = `sport:${w.id}:${Math.round(w.x)}:${Math.round(w.y)}`;
    if (m2 >= SPORT.duzeBoiskoM2) {
      const st = this.stationsOf(a).find((s) => s.kind === 'miecz' && !s.far);
      if (st) {
        for (const [dx, dy] of [[0, 18], [0, -18], [24, 10], [-24, 10]]) {
          if (this.city.isFree(st.x + dx, st.y + dy + 5, 3, 2)) {
            npc = { id, role: 'trener', x: st.x + dx, y: st.y + dy, area: a };
            break;
          }
        }
      }
    } else if (m2 >= SPORT.maleBoiskoM2 && this.runnerPitchOf(a) === a) {
      const cx = (a.x0 + a.x1) / 2;
      const cy = (a.y0 + a.y1) / 2;
      const p = this.city.isFree(cx, cy + 5, 3, 2) ? { x: cx, y: cy } : this.city.freeNear(cx, cy);
      npc = { id, role: 'biegacz', x: p.x, y: p.y, area: a };
    }
    this.people.set(a, npc);
    return npc;
  }

  /** Arena Cechu (a live duel): the judge by the dummies of every big pitch / stadium. */
  private judgeOf(a: Area): SportNpc | null {
    if (this.people.has(a)) return this.people.get(a)!;
    let npc: SportNpc | null = null;
    const w = wlasciciel(this.city, a.x0, a.y0), id = `arena:${w.id}:${Math.round(w.x)}:${Math.round(w.y)}`;
    // A stadium (its stands cut open from the south): the judge waits in front of the gate, by the
    // notice board; one judge per stadium even when OSM has the stadium and its pitch as two areas.
    const sb = this.stadiumOf(a);
    if (sb?.brama) {
      const kto = this.gateJudge.get(sb);
      if (!kto || kto === a) {
        this.gateJudge.set(sb, a);
        const gx = (sb.brama.x0 + sb.brama.x1) / 2, gy = Math.max(sb.brama.y0, sb.brama.y1);
        const p = this.city.isFree(gx + 13, gy + 21, 3, 2) ? { x: gx + 13, y: gy + 21 } : this.city.freeNear(gx + 13, gy + 21);
        npc = { id, role: 'sedzia', x: p.x, y: p.y - 5, area: a };
      }
    } else if (Training.sizeM2(a) >= SPORT.duzeBoiskoM2) {
      const st = this.stationsOf(a).find((s) => s.kind === 'miecz' && !s.far);
      if (st) for (const [dx, dy] of [[-18, 14], [18, 14], [0, -18], [0, 18]]) {
        if (this.city.isFree(st.x + dx, st.y + dy + 5, 3, 2)) {
          npc = { id, role: 'sedzia', x: st.x + dx, y: st.y + dy, area: a };
          break;
        }
      }
      // A stadium closed by its stands with no gate: the judge waits outside, on the nearest spot reachable from the streets.
      if (npc && !this.city.reachesFar(npc.x, npc.y + 5)) {
        const p = this.city.reachableNear(npc.x, npc.y + 5);
        npc.x = p.x;
        npc.y = p.y - 5;
      }
    }
    this.people.set(a, npc);
    return npc;
  }

  private gateJudge = new Map<Building, Area>();
  /** The stadium building whose bowl holds this pitch (gated by CityMap.stadiumGate), if any. */
  private stadiumOf(a: Area): Building | null {
    const cx = (a.x0 + a.x1) / 2, cy = (a.y0 + a.y1) / 2;
    return this.city.query({ x0: cx - 1, y0: cy - 1, x1: cx + 1, y1: cy + 1 }).buildings.find((b) => b.misa && pointInRings([b.misa], cx, cy)) ?? null;
  }

  /** The two dummies of a coach's pitch. */
  dummiesOf(a: Area) {
    const list = this.stationsOf(a);
    return { a: list.find((s) => s.kind === 'miecz' && !s.far) ?? null, b: list.find((s) => s.far) ?? null };
  }

  /** Other pitches between `min` and `max` px from (x, y), for a race. */
  pitchesAround(x: number, y: number, min: number, max: number) {
    return this.city.query({ x0: x - max, y0: y - max, x1: x + max, y1: y + max }).areas
      .filter((a) => a.kind === 'pitch')
      .map((a) => ({ a, x: (a.x0 + a.x1) / 2, y: (a.y0 + a.y1) / 2 }))
      .filter((p) => {
        const d = Math.hypot(p.x - x, p.y - y);
        return d >= min && d <= max;
      });
  }

  npcAt(x: number, y: number, r: number): SportNpc | null {
    for (const n of this.activeNpcs) if (n.sprite?.visible && n.sprite.alpha > 0 && Math.abs(n.x - x) < r && Math.abs(n.y - y) < r + 4) return n;
    return null;
  }

  /** Sports people the hero can see (for talk bubbles). */
  visibleNpcs() {
    return [...this.activeNpcs].filter((n) => n.sprite?.visible && n.sprite.alpha > 0);
  }

  /** Hides a runner while it races (a racing copy runs instead). */
  setAway(n: SportNpc, away: boolean) {
    n.sprite?.setAlpha(away ? 0 : 1);
  }

  /** `hide`: sports people stay away from where it says (monster gangs' territories). */
  update(px: number, py: number, now: number, hide: (x: number, y: number) => boolean = () => false) {
    if (now < this.next) return;
    this.next = now + 600;
    for (const n of this.activeNpcs) {
      n.sprite?.setVisible(!hide(n.x, n.y));
      for (const f of n.flagi ?? []) { const im = f as Phaser.GameObjects.Image; im.setVisible(!hide(im.x, im.y)); }
    }
    for (const s of [...this.active]) {
      if (Math.hypot(s.x - px, s.y - py) > FAR) {
        s.sprite?.destroy();
        s.sprite = undefined;
        this.active.delete(s);
      }
    }
    for (const n of [...this.activeNpcs]) {
      if (Math.hypot(n.x - px, n.y - py) <= FAR) continue;
      n.sprite?.destroy();
      n.sprite = undefined;
      for (const f of n.flagi ?? []) f.destroy();
      n.flagi = undefined;
      n.flagSpots = undefined;
      this.activeNpcs.delete(n);
    }
    const { areas } = this.city.query({ x0: px - NEAR, y0: py - NEAR, x1: px + NEAR, y1: py + NEAR });
    for (const a of areas) {
      // Not before the pitch's tiles are in: unloaded ground is blocked, and an empty list would stay cached.
      if (a.kind !== 'pitch' || !this.city.ready(a)) continue;
      for (const s of this.stationsOf(a)) {
        if (s.sprite || Math.hypot(s.x - px, s.y - py) > NEAR) continue;
        const key = s.far && this.scene.textures.exists(TEX.dummyFar) ? TEX.dummyFar : STATION_TEX[s.kind];
        const art = this.scene.textures.get(key).has('0');
        s.sprite = this.scene.add.image(s.x, s.y + (art ? 3 : 0), key, art ? '0' : undefined).setOrigin(0.5, art ? 1 : 0.92).setScale(artScale(key)).setDepth(s.y);
        this.active.add(s);
      }
      const n = this.personOf(a);
      if (n && !n.sprite && Math.hypot(n.x - px, n.y - py) <= NEAR && n.role === 'sedzia') {
        // The Arena's judge (the artist's trial 38-G001, standing poses only).
        const key = hdOn ? ensureHd(this.scene, 'hd-sedzia') : SPORTY_TEX;
        n.sprite = this.scene.add.sprite(n.x, n.y, key, 'down-1').setDepth(n.y);
        if (hdOn) fitHd(n.sprite);
        else n.sprite.setOrigin(0.5, 0.6);
        n.sprite.setVisible(!hide(n.x, n.y));
        this.activeNpcs.add(n);
      } else if (n && !n.sprite && Math.hypot(n.x - px, n.y - py) <= NEAR) {
        n.sprite = this.scene.add.sprite(n.x, n.y, SPORTY_TEX, 'down-0').setOrigin(0.5, 0.6).setDepth(n.y);
        // A little jog on the spot, so they look sporty.
        this.scene.tweens.add({ targets: n.sprite, y: n.y - 1.5, duration: 260, yoyo: true, repeat: -1 });
        n.sprite.setVisible(!hide(n.x, n.y));
        this.activeNpcs.add(n);
      }
    }
    for (const n of this.activeNpcs) if (n.role === 'sedzia') this.flagsOf(n);
  }

  /** Banners in the country's colours on iron poles: at a stadium's gate, else at the pitch's corners. */
  private flagsOf(n: SportNpc) {
    if (n.flagi || !wczytajChoragiew(this.scene)) return;
    const a = n.area;
    const { lat, lon } = this.city.toLatLon((a.x0 + a.x1) / 2, (a.y0 + a.y1) / 2);
    const key = choragiewKraju(this.scene, krajMapy(this.city.id, lat, lon));
    if (!key) return;
    const st = this.stadiumOf(a);
    const spots: [number, number][] = st?.brama
      ? [[st.brama.x0 - 4, st.brama.y0 + 5], [st.brama.x1 + 4, st.brama.y1 + 5]]
      : [[a.x0 + 4, a.y0 + 4], [a.x1 - 4, a.y0 + 4], [a.x0 + 4, a.y1 - 2], [a.x1 - 4, a.y1 - 2]];
    const pole = maszt(this.scene);
    n.flagi = [];
    spots.forEach(([x, y], i) => {
      const k = `${Math.round(x)},${Math.round(y)}`;
      if (this.city.isBlocked(x, y) || [...this.activeNpcs].some((m) => m !== n && m.flagSpots?.has(k))) return;
      (n.flagSpots ??= new Set()).add(k);
      const p = this.scene.add.image(x, y, pole).setOrigin(0.5, 1).setScale(0.5).setDepth(y);
      const b = this.scene.add.image(x + 0.6, y - MASZT_H + 1.5, key).setOrigin(0, 0).setScale(0.45).setDepth(y + 0.01);
      // The cloth flutters a little, each one in its own rhythm.
      this.scene.tweens.add({ targets: b, scaleX: 0.4, duration: 700 + i * 90, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      n.flagi!.push(p, b);
    });
    // The notice board by the judge (the artist's plaza notice case): the Arena's posters.
    if (this.scene.textures.exists(TABLICA)) {
      const [tx, ty] = st?.brama ? [(st.brama.x0 + st.brama.x1) / 2 - 16, Math.max(st.brama.y0, st.brama.y1) + 26] : [n.x - 13, n.y + 6];
      const t = this.scene.add.image(tx, ty, TABLICA).setOrigin(0.5, 1).setScale(0.5).setDepth(ty);
      n.flagi.push(t);
    }
  }

  blocked(x: number, y: number) {
    for (const s of this.active) if (Math.abs(s.x - x) < 4 && Math.abs(s.y - y) < 3) return true;
    return false;
  }

  /** Checking range or a projectile blocked by the wrong target must not animate a hit. */
  stationAt(x: number, y: number, reach: number, kind?: StationKind): Station | null {
    for (const s of this.active) {
      if (kind && s.kind !== kind) continue;
      if (Math.hypot(s.x - x, s.y - 7 * SKALA_POSTACI - y) <= reach) return s;
    }
    return null;
  }

  /** Animate only confirmed contact with the matching training station. */
  hitAt(x: number, y: number, reach: number, kind: StationKind): Station | null {
    const s = this.stationAt(x, y, reach, kind);
    if (!s) return null;
    const img = s.sprite;
    if (img?.texture.has('1')) {
      // The artist's frames: hit (leans back) → coming back → standing.
      img.setFrame('1');
      this.scene.time.delayedCall(TRENING.klatkaMs * 2, () => img.active && img.setFrame('2'));
      this.scene.time.delayedCall(TRENING.klatkaMs * 4, () => img.active && img.setFrame('0'));
    } else if (img) this.scene.tweens.add({ targets: img, angle: { from: -8, to: 8 }, duration: 50, yoyo: true, onComplete: () => img.setAngle(0) });
    return s;
  }

  /** Stations of one kind near the hero (where to aim a bow or a spell). */
  targetsOf(kind: StationKind): Station[] {
    return [...this.active].filter((s) => s.kind === kind);
  }
}
