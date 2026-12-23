import Phaser from 'phaser';
import { TEX, HERO_DIRS, type Dir } from '../art';
import { SKALA_SWIATA } from '../skala';
import { PREDKOSC_PIESZO_KMH, pxNaSekunde } from '../czasPodrozy';
import { comicBurst } from '../ui/comicBurst';
import { comicHud } from '../ui/comicHud';
import { live } from '../walka/live';
import { trzesienieWlaczone } from '../ustawieniaGracza';

export const PLAYER = {
  // PREDKOSC_PIESZO_KMH (50 km/h, 72 s/km).
  // ×SKALA_SWIATA: the bigger-world look has more px per metre, so the same km/h. Every speed-up (level, hotel, vehicle, admin) multiplies this.
  speed: pxNaSekunde(PREDKOSC_PIESZO_KMH, SKALA_SWIATA),
  maxHp: 6,
  attackCooldown: 320, // ms
  attackReach: 9, // px from the centre to the middle of the swing (close, easier to aim)
  attackRadius: 11,
  hurtInvulnerable: 1000, // ms
  /** How hard a monster's blow throws the hero back (px/s for 180 ms); was 170, the owner found the two drifting too far apart. */
  odrzut: 60,
};

export function createHeroAnims(scene: Phaser.Scene) {
  for (const dir of HERO_DIRS) {
    scene.anims.create({
      key: `hero-walk-${dir}`,
      frames: [1, 0, 2, 0].map((f) => ({ key: TEX.hero, frame: `${dir}-${f}` })),
      frameRate: 9,
      repeat: -1,
    });
  }
}

export class Player extends Phaser.GameObjects.Sprite {
  /** Velocity in px/s; GameScene moves the player with map collisions. */
  vel = new Phaser.Math.Vector2();
  structure?: import("../map/poziomy").Axis;
  level: import("../map/poziomy").Level = 0;
  immersion = 0; // visual waterline in map pixels
  lift = 0; // projected px only, never fed back to movement
  poRanie?: () => void;
  hp = PLAYER.maxHp;
  /** Remaining player-controlled path after login or rescue, independent of game time. */
  ochronaM = 0;

  krokOchrony(m: number) {
    this.ochronaM = Math.max(0, this.ochronaM - m);
    if (this.ochronaM < 1e-7) this.ochronaM = 0; // round-off at exactly 5 m
  }

  /** Life never drops below this (1 during the recruit prologue: a tutorial must not kill). */
  minHp = 0;
  facing = new Phaser.Math.Vector2(0, 1);
  private lastAttack = -Infinity;
  get ostatniCios() { return this.lastAttack; }
  /** Set from the sword-fighting skill (content/sklepy.ts). */
  attackCooldown = PLAYER.attackCooldown;
  /** Bonus half-hearts from a potion (blue, lost first), until `extraUntil` (Date.now ms). */
  extra = 0;
  extraUntil = 0;
  /** Walking speed in px/s (grows with the character level). */
  speed = PLAYER.speed;
  /** Faster walking after a night in a hotel, until this time (Date.now ms). */
  boostUntil = 0;
  boost = 0;
  reach = 1;
  private invulnerableUntil = 0;
  private ochronaFaliDo = 0;
  stunnedUntil = 0;
  unikDo = 0;
  unikStart = 0;
  unikTyp = -1;
  unikX = 0;
  unikY = 0;
  odpornyDo = 0;
  kolejnyUnik = 0;
  /** Out of breath (content/zasoby.ts ZADYSZKA): from, standing still until, over at. */
  zadyszkaOd = 0;
  zadyszkaStoi = 0;
  zadyszkaDo = 0;
  /** An ordinary blow slows the walk until then. */
  ciosDo = 0;
  /** Płaszcz Kopuły: the field stops one blow until then. */
  poleDo = 0;

  /** `texture`/`anim`: the player's own drawn hero ('hero-me' / 'me'), or the default one. */
  constructor(scene: Phaser.Scene, x: number, y: number, texture: string = TEX.hero, private anim = 'hero') {
    super(scene, x, y, texture, 'down-0');
    scene.add.existing(this);
  }

  get dirName(): Dir {
    if (Math.abs(this.facing.x) > Math.abs(this.facing.y)) return 'side';
    return this.facing.y < 0 ? 'up' : 'down';
  }

  get isDead() {
    return this.hp <= 0;
  }

  /** Move with an input vector (length 0..1). */
  move(ix: number, iy: number, now: number, patrzyWBiegu = true) {
    if (now < this.stunnedUntil) return;
    const v = new Phaser.Math.Vector2(ix, iy);
    const len = v.length();
    if (len > 1) v.scale(1 / len);

    if (len > 0.15) {
      if (patrzyWBiegu) this.facing.set(v.x, v.y).normalize();
      const sp = this.speed * (Date.now() < this.boostUntil ? 1 + this.boost : 1);
      this.vel.set(v.x * sp, v.y * sp);
      this.setFlipX(this.dirName === 'side' && this.facing.x > 0);
      this.anims.play(`${this.anim}-walk-${this.dirName}`, true);
    } else {
      this.vel.set(0, 0);
      this.anims.stop();
      this.setFrame(`${this.dirName}-0`);
    }
  }

  /** Turns to face a direction (e.g. towards a mouse click). */
  face(dx: number, dy: number) {
    const l = Math.hypot(dx, dy);
    if (l < 1e-6) return;
    this.facing.set(dx / l, dy / l);
    this.setFlipX(this.dirName === 'side' && this.facing.x > 0);
    if (this.vel.lengthSq() > 0) this.anims.play(`${this.anim}-walk-${this.dirName}`, true);
    else this.setFrame(`${this.dirName}-0`);
  }

  /** Returns the centre of the sword swing, or null if still on cooldown. */
  tryAttack(now: number): Phaser.Math.Vector2 | null {
    if (now - this.lastAttack < this.attackCooldown || now < this.stunnedUntil) return null;
    this.lastAttack = now;

    // The weapon itself flies across (GameScene.swingWeapon), no more white slash.
    return this.hitPoint();
  }

  /** Where a blow lands: exactly the way the hero was walking (diagonals too), `far` × the usual reach. */
  hitPoint(far = 1) {
    const snap = this.facing.lengthSq() > 0 ? this.facing.clone().normalize() : new Phaser.Math.Vector2(0, 1);
    return new Phaser.Math.Vector2(this.x, this.y + 2).add(snap.clone().scale(PLAYER.attackReach * this.reach * far));
  }

  /** Returns true if damage was taken. */
  /** `pace` < 1: the attacker may strike again sooner (a berserker's 1/1.5). */
  hurt(from: Phaser.Math.Vector2, now: number, damage = 1, pace = 1, ochronaFali?: number): boolean {
    if (this.ochronaM || this.level) return false; // current opponents live on the surface
    // A shorter window requires two consecutive reinforcement hits. Old enemies and dodge keep their protection.
    const doMs = ochronaFali === undefined ? this.invulnerableUntil - PLAYER.hurtInvulnerable * (1 - pace)
      : Math.min(this.invulnerableUntil, this.ochronaFaliDo);
    if (now < this.odpornyDo || now < doMs || this.isDead) return false;
    if (now < this.poleDo) {
      this.poleDo = 0;
      this.invulnerableUntil = this.ochronaFaliDo = now + 300; // the burst field covers the same moment
      return false;
    }
    // The potion's bonus heart goes first.
    const przed = this.hp + this.extra;
    const fromExtra = Math.min(this.extra, damage);
    this.extra -= fromExtra;
    this.hp = Math.max(Math.min(this.minHp, this.hp), this.hp - (damage - fromExtra));
    // The hero's wounds: red numbers sinking from him, never the star of his own blows (ui/comicBurst.ts).
    const rana = przed - this.hp - this.extra;
    if (rana > 0) this.poRanie?.();
    if (comicHud && live() && rana > 0) comicBurst(this.scene, this.x, this.y, 'rana', rana, { nad: 18 });
    this.invulnerableUntil = now + PLAYER.hurtInvulnerable;
    this.ochronaFaliDo = now + (ochronaFali ?? PLAYER.hurtInvulnerable);
    this.stunnedUntil = now + 180;

    const push = new Phaser.Math.Vector2(this.x - from.x, this.y - from.y).normalize().scale(PLAYER.odrzut);
    this.vel.set(push.x, push.y);

    if (trzesienieWlaczone()) this.scene.cameras.main.shake(120, 0.004);
    // Blink by hiding (alpha is used for hiding in bushes).
    this.scene.time.addEvent({
      delay: 90,
      repeat: Math.floor(PLAYER.hurtInvulnerable / 90) - 1,
      callback: () => this.setVisible(!this.visible),
    });
    this.scene.time.delayedCall(PLAYER.hurtInvulnerable + 10, () => this.setVisible(true));
    return true;
  }

  /** A tick of a lingering effect (burning, acid, poison): no knock-back, no blink, the potion's bonus goes first. */
  drain(n: number) {
    if (this.ochronaM || this.isDead || n <= 0) return;
    this.poRanie?.();
    const fromExtra = Math.min(this.extra, n);
    this.extra -= fromExtra;
    this.hp = Math.max(Math.min(this.minHp, this.hp), this.hp - (n - fromExtra));
  }

  heal(amount: number) {
    const before = this.hp;
    this.hp = Math.min(PLAYER.maxHp, this.hp + amount);
    if (this.hp > before) this.scene.events.emit('hp-restored', this.hp - before);
  }
}
