import { TECHNIKI } from '../balans/style';
import { kolorWroga, mniejRuchu, rysujPasekHp } from '../ui/paskiHp';
import { OSTROSC } from '../screen';
import { rotate } from '../map/obrot';
import Phaser from 'phaser';
import { lang, tx } from '../i18n';
import { kartaRodzaju } from '../content/bestiariusz';
import { comicHud } from '../ui/comicHud';
import { comicBurst } from '../ui/comicBurst';
import { ODPORNOSCI, opisMnoznika, ZYWIOLY, type Odpornosci, type Zywiol } from '../content/zywioly';
import { rozliczAtak, zastosujEfekty, type ObronaFali, type ZrodlaAtaku } from '../balans/odpornosc';

export interface TrafienieFx {
  leechSwing?: import('../content/afiksy').Zamach;
  rodzaj?: 'ostrze' | 'tepe' | 'strzala' | 'magia' | 'inne';
  mocny?: boolean;
  /** A critical shot (WALKA.luk.krytyk); a crushing blow is shown the same way. */
  krytyk?: boolean;
  /** The hero's own blow or projectile (only those stop the picture and nudge the camera). */
  bohater?: boolean;
  /** The blow's element (content/zywioly.ts); none = physical. */
  zywiol?: Zywiol;
  /** Proporcje jednego trafienia w falach. Dla pocisku zapisane przy wystrzale. */
  zrodla?: ZrodlaAtaku;
  /** A burn tick or a flame passed on (walka/magiaZywiolow.ts): never starts another element effect. */
  podpalenie?: boolean;
  mlot?: boolean;
  /** A crushing blow (WALKA.miazdzacy): this share of the life left after the blow goes too. */
  miazdzenie?: number;
  rana?: boolean;
  /** Which special attack this hit belongs to: the party's server counts it itself (docs/sql/party_ataki.sql).
   *  `rzut` = one use of it, `czesc` = the fireball's burst (1) or the jump of chain lightning (1…3). */
  specjal?: { id: IdSpecjalu; rzut: string; czesc?: number };
  /** A weaker ordinary shot (a tired archer): this share of the full one. */
  udzial?: number;
}
/** A blow with the bow or wand itself and chain lightning are not on the special button, but the server knows them by name too. */
export type IdSpecjalu = IdUmiejetnosci | 'kolba' | 'lancuch';
export interface Trafienie { cel: Slime; x: number; y: number; zX: number; zY: number; ile: number; zabity: boolean; fx: TrafienieFx }
import type { IdUmiejetnosci } from '../content/umiejetnosci';
import { live } from '../walka/live';
import { bezPajakow } from '../ustawieniaGracza';
import { TEX, HERO_DIRS } from '../art';
import type { RodzajWroga } from '../content/fabula';
import { hdOn, fitHd, enemyTexture } from '../sprites';
import { PLAYER } from './Player';
import { SKALA_POSTACI, POWIEKSZENIE_3D } from '../skala';

// Enemy kinds. `glut` is the basic slime; `wielki_glut` a boss-sized one;
// `bandyta` a masked villain (police bounties).
export interface EnemyKind {
  name: string;
  hp: number;
  wanderSpeed: number;
  chaseSpeed: number;
  sightRange: number;
  loseRange: number;
  scale: number;
  /** Hearts' halves taken per hit. */
  damage: number;
  exp: number;
  tint?: number;
}

/** Life in the same units as the hero's blows (content/walka.ts: skill level + 1.5 × the weapon's power; a stick at level 1 = 2.5). Not scaled by level. */
export const ENEMY_KINDS: Record<RodzajWroga, EnemyKind> = {
  glut: { name: 'Chochlik', hp: 10, wanderSpeed: 20, chaseSpeed: 38, sightRange: 70, loseRange: 110, scale: 1, damage: 1, exp: 5 },
  wielki_glut: { name: 'Wielki chochlik', hp: 60, wanderSpeed: 13, chaseSpeed: 33, sightRange: 90, loseRange: 180, scale: 2.2, damage: 2, exp: 40 },
  bandyta: { name: 'Bandyta', hp: 20, wanderSpeed: 30, chaseSpeed: 64, sightRange: 80, loseRange: 150, scale: 1, damage: 1, exp: 15 },
  // By place: dryads in forests, blue zombies by water, skeletons by cemeteries.
  driada: { name: 'Driada', hp: 10, wanderSpeed: 18, chaseSpeed: 36, sightRange: 70, loseRange: 110, scale: 1, damage: 1, exp: 5 },
  zombie: { name: 'Zombiak', hp: 13, wanderSpeed: 14, chaseSpeed: 32, sightRange: 65, loseRange: 110, scale: 1, damage: 1, exp: 6 },
  szkielet: { name: 'Szkielet', hp: 10, wanderSpeed: 20, chaseSpeed: 40, sightRange: 75, loseRange: 120, scale: 1, damage: 1, exp: 6 },
  // A townsman in a duel (his strength and life are set by the duel itself).
  wojownik: { name: 'Wojownik', hp: 20, wanderSpeed: 20, chaseSpeed: 44, sightRange: 250, loseRange: 500, scale: 1, damage: 1, exp: 0 },
  // Gang bosses: come out when the last gang member falls (content/gangi.ts).
  herszt: { name: 'Herszt gangu', hp: 45, wanderSpeed: 14, chaseSpeed: 40, sightRange: 120, loseRange: 260, scale: 1.8, damage: 2, exp: 40, tint: 0xff8a8a },
  // Mosiężny Kozioł (Stary Gród Q10 boss): twice a big boss's life, slow; the goblin boss's sheet in brass until the artist draws him.
  koziol: { name: 'Mosiężny Kozioł', hp: 240, wanderSpeed: 10, chaseSpeed: 30, sightRange: 160, loseRange: 360, scale: 2.5, damage: 2, exp: 150 },
  wielki_herszt: { name: 'Wielki herszt', hp: 120, wanderSpeed: 12, chaseSpeed: 38, sightRange: 140, loseRange: 320, scale: 2.5, damage: 2, exp: 100, tint: 0xff5a5a },
  // In the rain (content/pogoda.ts): water blobs instead of imps (small, one arrow is enough) and their master,
  // the wodnik, who conjures more blobs next to the hero and keeps them alive with his magic.
  blob: { name: 'Wodny blob', hp: 5, wanderSpeed: 22, chaseSpeed: 46, sightRange: 90, loseRange: 140, scale: 0.8, damage: 1, exp: 3 },
  wodnik: { name: 'Wodnik', hp: 30, wanderSpeed: 12, chaseSpeed: 30, sightRange: 120, loseRange: 220, scale: 1.05, damage: 1, exp: 25, tint: 0x9fe8ff },
  // The story's dragon (its reward comes from content/historia.ts).
  smok: { name: 'Smok', hp: 200, wanderSpeed: 8, chaseSpeed: 34, sightRange: 140, loseRange: 400, scale: 1, damage: 2, exp: 0 },
  // Łowiska test pilot (content/lowiska.ts, scenes/Lowiska.ts): real-time only, never scaled by level.
  // chaseSpeed/sightRange/loseRange here are unused once a StworAI brain is attached (it drives vel itself);
  // kept sane in case generic Slime code (fleeing a dragon's shadow, etc.) ever reads them.
  wilk: { name: 'Wilk', hp: 10, wanderSpeed: 14, chaseSpeed: 44, sightRange: 160, loseRange: 260, scale: 1, damage: 2, exp: 12, tint: 0x7a6a58 },
  // The crypt's guardian (lochy, owner 27 Oct 2026): the skeleton's sheet, big and pale; fights like a boss (StworAI).
  // Elzet 10 (content/elzet.ts): life and damage are set from the hero at the fight's start (scenes/Elzet.ts).
  elzet: { name: 'Elzet 10', hp: 100, wanderSpeed: 0, chaseSpeed: 40, sightRange: 0, loseRange: 9999, scale: 1.25, damage: 1, exp: 0 },
  duch: { name: 'Duch cmentarny', hp: 14, wanderSpeed: 14, chaseSpeed: 36, sightRange: 86, loseRange: 145, scale: 1, damage: 1, exp: 15, tint: 0x9fe5ff },
  upior: { name: 'Upiór krypty', hp: 90, wanderSpeed: 10, chaseSpeed: 34, sightRange: 150, loseRange: 320, scale: 1.9, damage: 2, exp: 90, tint: 0xb8e8ff },
  // Atlas bestiariusza, etap 2a (właściciel 13.12.2026; content/bestiariusz.ts – role, sztuczki, łup). WARTOŚCI DO TESTU.
  // Pająk i tkaczka mają nazwę liczoną w chwili pokazania: przy „Bez pająków” to Przędziuch (ustawieniaGracza.ts).
  szczur: { get name() { return tx('Szczur kanałowy', 'Sewer rat'); }, hp: 6, wanderSpeed: 18, chaseSpeed: 44, sightRange: 80, loseRange: 140, scale: 0.75, damage: 1, exp: 4 },
  szczurzy_krol: { get name() { return tx('Szczurzy Król', 'Rat King'); }, hp: 55, wanderSpeed: 12, chaseSpeed: 36, sightRange: 120, loseRange: 240, scale: 1.5, damage: 2, exp: 45 },
  kopacz: { get name() { return tx('Kopacz', 'Digger'); }, hp: 16, wanderSpeed: 12, chaseSpeed: 30, sightRange: 80, loseRange: 140, scale: 1, damage: 2, exp: 12 },
  stary_kopacz: { get name() { return tx('Stary kopacz', 'Old digger'); }, hp: 60, wanderSpeed: 10, chaseSpeed: 28, sightRange: 110, loseRange: 220, scale: 1.6, damage: 3, exp: 50 },
  pajak: { get name() { return bezPajakow() ? tx('Przędziuch', 'Yarnling') : tx('Pająk piwniczny', 'Cellar spider'); }, hp: 12, wanderSpeed: 16, chaseSpeed: 40, sightRange: 80, loseRange: 140, scale: 1, damage: 2, exp: 10 },
  // Fala A (atlas, etap 2b): miasto i wnętrza.
  kominiarz: { get name() { return tx('Kominiarz', 'Sootling'); }, hp: 12, wanderSpeed: 16, chaseSpeed: 36, sightRange: 90, loseRange: 160, scale: 0.85, damage: 1, exp: 11 },
  rdzawiec: { get name() { return tx('Rdzawiec', 'Rustbeetle'); }, hp: 5, wanderSpeed: 16, chaseSpeed: 40, sightRange: 70, loseRange: 130, scale: 0.7, damage: 1, exp: 4 },
  zebatkowy_zuk: { get name() { return tx('Zębatkowy żuk', 'Cogbeetle'); }, hp: 30, wanderSpeed: 10, chaseSpeed: 24, sightRange: 80, loseRange: 150, scale: 1.1, damage: 3, exp: 22 },
  nakrecany_taran: { get name() { return tx('Nakręcany Taran', 'Wind-up Ram'); }, hp: 80, wanderSpeed: 10, chaseSpeed: 26, sightRange: 100, loseRange: 180, scale: 1.7, damage: 5, exp: 70 },
  gacek: { get name() { return tx('Gacek strychowy', 'Attic bat'); }, hp: 4, wanderSpeed: 22, chaseSpeed: 48, sightRange: 80, loseRange: 140, scale: 0.7, damage: 1, exp: 4 },
  dachowiec: { get name() { return tx('Dachowiec', 'Alley cat'); }, hp: 9, wanderSpeed: 20, chaseSpeed: 50, sightRange: 80, loseRange: 140, scale: 0.8, damage: 1, exp: 8 },
  rurowy_golem: { get name() { return tx('Rurowy golem', 'Pipe golem'); }, hp: 110, wanderSpeed: 8, chaseSpeed: 20, sightRange: 100, loseRange: 180, scale: 1.8, damage: 6, exp: 90 },
  skrzyniak: { get name() { return tx('Skrzyniak', 'Chestbiter'); }, hp: 40, wanderSpeed: 10, chaseSpeed: 32, sightRange: 60, loseRange: 120, scale: 1.1, damage: 3, exp: 35 },
  // Dzicz i woda (atlas, etap 3a).
  starsza_driada: { get name() { return tx('Starsza driada', 'Elder dryad'); }, hp: 45, wanderSpeed: 10, chaseSpeed: 26, sightRange: 110, loseRange: 200, scale: 1.4, damage: 3, exp: 45 },
  debowiec: { get name() { return tx('Dębowiec', 'Oakguard'); }, hp: 50, wanderSpeed: 8, chaseSpeed: 20, sightRange: 90, loseRange: 170, scale: 1.6, damage: 4, exp: 40 },
  stary_debowiec: { get name() { return tx('Stary dębowiec', 'Old oakguard'); }, hp: 110, wanderSpeed: 7, chaseSpeed: 18, sightRange: 110, loseRange: 200, scale: 2, damage: 6, exp: 95 },
  niedzwiedz: { get name() { return tx('Niedźwiedź', 'Bear'); }, hp: 70, wanderSpeed: 10, chaseSpeed: 34, sightRange: 110, loseRange: 200, scale: 1.7, damage: 5, exp: 60 },
  stary_niedzwiedz: { get name() { return tx('Stary niedźwiedź', 'Old bear'); }, hp: 140, wanderSpeed: 9, chaseSpeed: 32, sightRange: 130, loseRange: 230, scale: 2, damage: 7, exp: 120 },
  bagniak: { get name() { return tx('Bagniak', 'Bogling'); }, hp: 14, wanderSpeed: 12, chaseSpeed: 30, sightRange: 80, loseRange: 140, scale: 0.9, damage: 2, exp: 12 },
  szeroki_bagniak: { get name() { return tx('Szeroki bagniak', 'Broad bogling'); }, hp: 60, wanderSpeed: 10, chaseSpeed: 26, sightRange: 110, loseRange: 200, scale: 1.5, damage: 4, exp: 55 },
  pniak: { get name() { return tx('Pniak', 'Stumpling'); }, hp: 9, wanderSpeed: 12, chaseSpeed: 30, sightRange: 70, loseRange: 130, scale: 0.8, damage: 1, exp: 8 },
  dzik: { get name() { return tx('Dzik', 'Boar'); }, hp: 22, wanderSpeed: 12, chaseSpeed: 34, sightRange: 90, loseRange: 160, scale: 1.1, damage: 3, exp: 18 },
  gekon_cierniowy: { get name() { return tx('Gekon cierniowy', 'Thorn gecko'); }, hp: 12, wanderSpeed: 12, chaseSpeed: 34, sightRange: 80, loseRange: 140, scale: 0.85, damage: 2, exp: 12 },
  jezozwierz: { get name() { return tx('Jeżozwierz kolczasty', 'Spiny porcupine'); }, hp: 26, wanderSpeed: 10, chaseSpeed: 28, sightRange: 90, loseRange: 160, scale: 1.05, damage: 3, exp: 22 },
  kamiennik: { get name() { return tx('Kamiennik', 'Stoneling'); }, hp: 70, wanderSpeed: 6, chaseSpeed: 20, sightRange: 70, loseRange: 130, scale: 1.5, damage: 6, exp: 60 },
  kozica: { get name() { return tx('Kozica skalna', 'Rock chamois'); }, hp: 20, wanderSpeed: 14, chaseSpeed: 36, sightRange: 100, loseRange: 170, scale: 1.05, damage: 3, exp: 18 },
  szpon_stepowy: { get name() { return tx('Szpon stepowy', 'Steppe talon'); }, hp: 24, wanderSpeed: 14, chaseSpeed: 40, sightRange: 100, loseRange: 180, scale: 1.1, damage: 3, exp: 24 },
  sep: { get name() { return tx('Sęp szaropióry', 'Grey vulture'); }, hp: 16, wanderSpeed: 12, chaseSpeed: 34, sightRange: 110, loseRange: 190, scale: 1, damage: 3, exp: 16 },
  sniezny_wilk: { get name() { return tx('Śnieżny wilk', 'Snow wolf'); }, hp: 12, wanderSpeed: 12, chaseSpeed: 36, sightRange: 90, loseRange: 160, scale: 1, damage: 2, exp: 12 },
  waz_pnaczowy: { get name() { return tx('Wąż pnączowy', 'Vine snake'); }, hp: 18, wanderSpeed: 10, chaseSpeed: 32, sightRange: 80, loseRange: 140, scale: 0.95, damage: 3, exp: 20 },
  malpolud: { get name() { return tx('Małpolud', 'Apefolk warrior'); }, hp: 28, wanderSpeed: 11, chaseSpeed: 32, sightRange: 90, loseRange: 160, scale: 1.15, damage: 3, exp: 24 },
  malpolud_miotacz: { get name() { return tx('Miotacz kokosów', 'Coconut thrower'); }, hp: 20, wanderSpeed: 10, chaseSpeed: 28, sightRange: 100, loseRange: 180, scale: 1.05, damage: 2, exp: 22 },
  stary_malpolud: { get name() { return tx('Srebrnogrzbiety wódz', 'Silverback chief'); }, hp: 120, wanderSpeed: 8, chaseSpeed: 26, sightRange: 120, loseRange: 210, scale: 1.8, damage: 6, exp: 100 },
  chupacabra: { get name() { return tx('Chupacabra', 'Chupacabra'); }, hp: 22, wanderSpeed: 14, chaseSpeed: 42, sightRange: 90, loseRange: 170, scale: 1.05, damage: 3, exp: 24 },
  stara_chupacabra: { get name() { return tx('Matka chupacabr', 'Chupacabra matriarch'); }, hp: 80, wanderSpeed: 12, chaseSpeed: 38, sightRange: 120, loseRange: 210, scale: 1.7, damage: 5, exp: 75 },
  trzcinowy_lowca: { get name() { return tx('Trzcinowy łowca', 'Reed stalker'); }, hp: 40, wanderSpeed: 8, chaseSpeed: 26, sightRange: 80, loseRange: 140, scale: 1.35, damage: 4, exp: 36 },
  krab_brzegowy: { get name() { return tx('Krab brzegowy', 'Shore crab'); }, hp: 22, wanderSpeed: 10, chaseSpeed: 26, sightRange: 70, loseRange: 130, scale: 1, damage: 3, exp: 18 },
  szronowy_upior: { get name() { return tx('Szronowy upiór', 'Frost wraith'); }, hp: 50, wanderSpeed: 6, chaseSpeed: 20, sightRange: 80, loseRange: 140, scale: 1.2, damage: 4, exp: 48 },
  krasnolud_wartownik: { get name() { return tx('Krasnoludzki wartownik', 'Dwarf sentry'); }, hp: 34, wanderSpeed: 10, chaseSpeed: 28, sightRange: 90, loseRange: 160, scale: 0.85, damage: 3, exp: 30 },
  krasnolud_kusznik: { get name() { return tx('Krasnoludzki kusznik', 'Dwarf crossbowman'); }, hp: 24, wanderSpeed: 10, chaseSpeed: 26, sightRange: 110, loseRange: 180, scale: 0.85, damage: 3, exp: 30 },
  krasnolud_majster: { get name() { return tx('Majster Trybów', 'Cog foreman'); }, hp: 85, wanderSpeed: 9, chaseSpeed: 24, sightRange: 90, loseRange: 170, scale: 0.95, damage: 5, exp: 90 },
  krasnolud_wodz: { get name() { return tx('Wódz Żarowych Trybów', 'Glowcog chieftain'); }, hp: 210, wanderSpeed: 9, chaseSpeed: 26, sightRange: 110, loseRange: 200, scale: 1.05, damage: 6, exp: 280 },
  rabus_zabijaka: { get name() { return tx('Zabijaka z Doliny', 'Valley brawler'); }, hp: 32, wanderSpeed: 10, chaseSpeed: 30, sightRange: 90, loseRange: 160, scale: 0.95, damage: 3, exp: 28 },
  rabus_rewolwerowiec: { get name() { return tx('Rewolwerowiec z Doliny', 'Valley gunslinger'); }, hp: 22, wanderSpeed: 10, chaseSpeed: 26, sightRange: 115, loseRange: 185, scale: 0.95, damage: 3, exp: 30 },
  rabus_dynamitard: { get name() { return tx('Dynamitard', 'Dynamiter'); }, hp: 70, wanderSpeed: 9, chaseSpeed: 24, sightRange: 100, loseRange: 175, scale: 1, damage: 4, exp: 85 },
  rabus_herszt: { get name() { return tx('Herszt w cylindrze', 'The Top-Hat Boss'); }, hp: 200, wanderSpeed: 9, chaseSpeed: 26, sightRange: 110, loseRange: 200, scale: 1.08, damage: 6, exp: 270 },
  kajman_straznik: { get name() { return tx('Kajmani strażnik', 'Caiman guard'); }, hp: 36, wanderSpeed: 9, chaseSpeed: 27, sightRange: 90, loseRange: 160, scale: 1, damage: 3, exp: 30 },
  kajman_harpunnik: { get name() { return tx('Kajmani harpunnik', 'Caiman harpooner'); }, hp: 24, wanderSpeed: 9, chaseSpeed: 25, sightRange: 115, loseRange: 185, scale: 1, damage: 4, exp: 32 },
  kajman_mulowy: { get name() { return tx('Mułowy kajman', 'Mud caiman'); }, hp: 80, wanderSpeed: 8, chaseSpeed: 24, sightRange: 95, loseRange: 175, scale: 1.08, damage: 5, exp: 88 },
  kajman_stary: { get name() { return tx('Stary Kajman', 'The Old Caiman'); }, hp: 220, wanderSpeed: 8, chaseSpeed: 25, sightRange: 110, loseRange: 200, scale: 1.18, damage: 6, exp: 290 },
  goracznik: { get name() { return tx('Gorącznik', 'Heatling'); }, hp: 30, wanderSpeed: 10, chaseSpeed: 26, sightRange: 90, loseRange: 160, scale: 1, damage: 4, exp: 34 },
  borowy: { get name() { return tx('Borowy', 'Borowy, the Forest Keeper'); }, hp: 260, wanderSpeed: 8, chaseSpeed: 24, sightRange: 100, loseRange: 180, scale: 1.7, damage: 6, exp: 320 },
  baba_wodna: { get name() { return tx('Baba Wodna', 'Water Hag'); }, hp: 200, wanderSpeed: 8, chaseSpeed: 24, sightRange: 100, loseRange: 180, scale: 1.35, damage: 5, exp: 280 },
  poludnica: { get name() { return tx('Południca', 'Noon Witch'); }, hp: 180, wanderSpeed: 10, chaseSpeed: 30, sightRange: 110, loseRange: 190, scale: 1.4, damage: 6, exp: 280 },
  licho: { get name() { return tx('Licho', 'Licho, the Ill Luck'); }, hp: 90, wanderSpeed: 14, chaseSpeed: 38, sightRange: 100, loseRange: 180, scale: 0.8, damage: 3, exp: 200 },
  piaskowy_szczypiec: { get name() { return tx('Piaskowy szczypiec', 'Sand pincer'); }, hp: 14, wanderSpeed: 12, chaseSpeed: 30, sightRange: 80, loseRange: 140, scale: 0.9, damage: 2, exp: 12 },
  duzy_szczypiec: { get name() { return tx('Duży szczypiec', 'Great pincer'); }, hp: 60, wanderSpeed: 10, chaseSpeed: 26, sightRange: 110, loseRange: 200, scale: 1.5, damage: 4, exp: 55 },
  tkaczka: { get name() { return bezPajakow() ? tx('Wielki Przędziuch', 'Great Yarnling') : tx('Duża tkaczka', 'Great weaver'); }, hp: 50, wanderSpeed: 12, chaseSpeed: 34, sightRange: 120, loseRange: 240, scale: 1.7, damage: 3, exp: 45 },
  warg: { name: 'Warg', hp: 32, wanderSpeed: 11, chaseSpeed: 40, sightRange: 190, loseRange: 300, scale: 1.3, damage: 4, exp: 45, tint: 0x5a3a2a },
};

/** How hard a blow throws an enemy back (px/s for 300 ms, divided by its size); was 200, the owner wants them to stay close. */
export const ODRZUT = 50;

/** Kept for code that only knows slimes. */
export const SLIME = ENEMY_KINDS.glut;

/** Enemy speeds above were set for a hero walking 60 px/s; they keep the same proportion to the hero's speed now. */
export const PREDKOSC_WROGOW = PLAYER.speed / 60;


/** Pictures of the little creatures (all but the bandit). */
const CRITTER_TEX: Partial<Record<RodzajWroga, string>> = { glut: TEX.slime, wielki_glut: TEX.slime, herszt: TEX.slime, wielki_herszt: TEX.slime, koziol: TEX.slime, driada: TEX.dryad, zombie: TEX.zombie, szkielet: TEX.skeleton, duch: TEX.skeleton, upior: TEX.skeleton, smok: TEX.dragon, blob: TEX.blob, wodnik: TEX.zombie };

export function createSlimeAnims(scene: Phaser.Scene) {
  for (const key of [TEX.slime, TEX.dryad, TEX.zombie, TEX.skeleton, TEX.blob]) {
    scene.anims.create({ key: `${key}-hop`, frames: [{ key, frame: 'f0' }, { key, frame: 'f1' }], frameRate: 4, repeat: -1 });
  }
  scene.anims.create({ key: 'dragon-flap', frames: [{ key: TEX.dragon, frame: 'f0' }, { key: TEX.dragon, frame: 'f1' }], frameRate: 3, repeat: -1 });
  for (const dir of HERO_DIRS) {
    scene.anims.create({
      key: `bandit-walk-${dir}`,
      frames: [1, 0, 2, 0].map((f) => ({ key: TEX.bandit, frame: `${dir}-${f}` })),
      frameRate: 10,
      repeat: -1,
    });
  }
}

export class Slime extends Phaser.GameObjects.Sprite {
  /** How fast enemies move on this difficulty level (1 = normal). */
  static tempo = 1;
  vel = new Phaser.Math.Vector2();
  hp: number;
  huntStars = 0;
  restored?: boolean;
  power?: number;
  ignoresTraveller = false;
  poziomLochu = 0;
  skokBandytow = false;
  rolaKrypty?: 'tarczownik' | 'lucznik';
  /** Trop okazowy (etap 3b): wyjątkowo duża sztuka – większy rysunek i „Okaz ·” przed nazwą. */
  okaz = false;
  private kierunekTarczy = Math.PI / 2;

  /** Enemy level: hunting-ground stars or dungeon floor; none = 1. */
  get poziomWroga() { return Math.max(1, this.poziomLochu || this.huntStars); }

  get nazwaWalki() {
    if(this.astralBoss||this.getData('tadpole'))return this.kind.name;
    const karta = lang === 'en' ? kartaRodzaju(this.kindId) : undefined;
    const imie = karta?.rodzaje.length === 1 ? karta.nazwa() : this.kind.name;
    const nazwa = this.rolaKrypty === 'tarczownik' ? tx('Szkielet tarczownik', 'Skeleton shieldbearer')
      : this.rolaKrypty === 'lucznik' ? tx('Szkielet łucznik', 'Skeleton archer') : this.okaz ? tx('Okaz · ', 'Trophy · ') + imie : imie;
    const stars = Math.min(5, this.getData('gwiazdyGrupy') || this.poziomLochu || this.huntStars);
    return stars ? '★'.repeat(stars) + '\n' + nazwa : nazwa;
  }

  astralBoss = false;
  readonly kind: EnemyKind;
  /** Element multipliers (content/zywioly.ts); dragons get their species' table from SmokAI. */
  odpornosc?: Odpornosci;
  /** Obrona tej instancji, osobno od tabeli gatunku i poziomu łowiska. */
  obronaFali?: ObronaFali;
  /** B07 podaje kąt aktywnej osłony w radianach. Po opuszczeniu tarczy usuwa kąt. */
  kierunekTarczyFali?: number;
  readonly kindId: RodzajWroga;
  /** Where it was placed; it wanders around this spot. */
  home: Phaser.Math.Vector2;
  /** Chasing the hero (others nearby join in, see GameScene). */
  chasing = false;
  /** How far from home it wanders (px). */
  roam = 60;
  /** A gang member never leaves its territory: it gives up once the hero (or it) is outside. */
  leash: { x: number; y: number; r: number } | null = null;
  /** Not pushed back by blows (the demo's Wawel dragon). */
  heavy = false;
  /** In the air (a mountain dragon's flight): unseen and can't be hit. */
  inAir = false;
  /** Can't be hit now (Elzet 10 walking away after giving up). */
  nietykalny = false;
  /** Elzet 10: life never drops below `hp`; reaching it calls `fn` once (the fight stops there). */
  prog?: { hp: number; fn: () => void };
  /** Its own way of moving, called instead of think() (the demo's Wawel dragon). */
  brain?: (now: number) => void;
  private nextThink = 0;
  private stunnedUntil = 0;
  /** Knocked back until then (after that a stunned enemy stands still). */
  private knockUntil = 0;
  /** Dazed by the stunning essence (content/sklepy.ts ESENCJA): stands and can't hurt. */
  dazedUntil = 0;
  // Element magic (walka/magiaZywiolow.ts): slowed walk / attack pace, held in ice, and the short guard against
  // another strong ice/lightning effect.
  ruchDo = 0;
  ruchMnoz = 1;
  atakDo = 0;
  atakMnoz = 1;
  unieruchomionyDo = 0;
  ochronaDo = 0;
  /** In a party the server decides who is slowed, held or stunned (party/surface.ts); own hits only light fires. */
  skutkiSerwera = false;
  /** Walking speed share now (1 = normal, 0 = held in ice). */
  mnoznikRuchu(now: number) {
    if (now < this.unieruchomionyDo) return 0;
    return now < this.ruchDo ? this.ruchMnoz : 1;
  }
  /** Attack pace share now (lightning: < 1 = its wind-up and rest last longer). */
  tempoAtaku(now: number) {
    return now < this.atakDo ? this.atakMnoz : 1;
  }
  private dazeMark?: Phaser.GameObjects.Text;
  /** A berserker (content/gangi.ts BERSERKER): a blinking aura, hits faster, less life. */
  berserk = false;
  /** Its own speed factor (a berserker runs faster). */
  pace = 1;
  private aura?: Phaser.GameObjects.Sprite;
  /** The shared GLB renderer replaces only this actor's picture. */
  model3d = false;
  wysokoscChibi = 0;
  modelDeathMs = 1250;
  modelHitAt = -Infinity;
  modelDeathAt = -Infinity;
  modelAttack?: { clip: string; start: number; contact: number; end: number; aim: number };
  /** Own chibi outfit instead of the kind's (src/chibi/StworyChibi.ts), e.g. the Arena ghost in its owner's look. */
  strojChibi?: { o: Record<string, unknown>; wys: number; bron?: boolean; czar?: boolean; czworonog?: boolean };
  /** Atlas bestiariusza (objects/StworAI.ts sztuczki): udaje kopiec ziemi (Mimikra) – pierwszy cios bohatera krytyczny ×2. */
  mimikra = false;
  /** Po chybionej szarży (rola SZ): odsłonięty bok – ciosy mocniejsze o 50 % do tej chwili. */
  odslonietyDo = 0;
  /** Pod ziemią (rola WY): niewidoczny i nie do trafienia. */
  podZiemia = false;
  /** Wychodzi z kraty, nory albo drzwi (src/walka/wychodzenie.ts): AI czeka, aż wyjdą wszyscy. */
  wychodzi = false;
  /** Obraz ponad stopami (skok) i ile px ciała jest jeszcze poniżej brzegu dziury. */
  unies = 0;
  zanurz = 0;
  /** Pokolenie podziału (Szczurzy Król gubi szczury; najwyżej 2 pokolenia). */
  pokolenie = 0;
  /** Elita (bestiariusz): odznaka w Księdze stworów. */
  elita = false;
  /** Pancerz (etap 2b): do kiedy zwinięty, w którą stronę (od przodu ciosy wręcz odbite) i ile ranią kolce. */
  pancerzDo = 0;
  pancerzKat = 0;
  pancerzKolce = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, kind: RodzajWroga = 'glut', public mnoznikHp = 1) {
    const k = ENEMY_KINDS[kind];
    // Wilk/warg have no art yet (łowiska test pilot): placeholder on the bandit's humanoid sheet, tinted –
    // same idiom the game already used for koziol/the grey dragon before their own art arrived.
    const person = kind === 'bandyta' || kind === 'wojownik' || kind === 'wilk' || kind === 'warg';
    // The artist's detailed enemies (content/wyglad.ts), with a red glow; townsfolk in duels bring their own picture.
    const hdTex = hdOn && kind !== 'wojownik' ? enemyTexture(scene, kind) : null;
    const hd = !!hdTex && scene.textures.exists(hdTex);
    const detailedBlob = kind === 'blob' && scene.textures.exists('szlam-szczegolowy');
    super(scene, x, y, detailedBlob ? 'szlam-szczegolowy' : hd ? hdTex! : person ? TEX.bandit : CRITTER_TEX[kind] ?? TEX.slime, detailedBlob ? 'body' : person || hd ? 'down-0' : 'f0');
    scene.add.existing(this);
    if (kind === 'duch') this.setAlpha(0.78);
    this.kind = k;
    this.kindId = kind;
    this.odpornosc = ODPORNOSCI[kind];
    this.hp = k.hp * mnoznikHp;
    this.hd = hd;
    if (detailedBlob) {
      // Keep the previous body's world width and feet/collision anchor. Static art supplied.
      this.setScale(12.8 / 514).setOrigin(0.5, 1);
    } else if (hd) {
      fitHd(this, k.scale);
      this.walkAnim = `${hdTex}-walk`;
    } else {
      this.setScale(k.scale);
      this.setOrigin(0.5, 1 - 0.5 / k.scale); // grow upwards from the feet
    }
    if (k.tint && !(hd && kind === 'herszt')) this.setTint(k.tint); // the drawn boss has his own look; the big one stays redder
    this.home = new Phaser.Math.Vector2(x, y);
    if (hd) this.setFrame('down-0');
    else if (kind === 'smok') this.anims.play('dragon-flap');
    else if (!detailedBlob && !person) this.anims.play({ key: `${CRITTER_TEX[kind] ?? TEX.slime}-hop`, startFrame: Phaser.Math.Between(0, 1) });
  }

  /** How far from its centre a sword swing or a touch reaches it. */
  get size() {
    if (this.kindId === 'smok') return this.sizeOverride ?? 14;
    return 6 * this.kind.scale;
  }

  /** Bandits turn to face where they walk. */
  /** Walk animations for people (bandits, townsfolk in duels) and the new imps. */
  walkAnim = 'bandit-walk';
  /** Drawn as one of the new detailed characters (walks in 4 directions). */
  hd = false;

  private face() {
    if (this.kindId === 'smok') {
      if (Math.abs(this.vel.x) > 1) this.setFlipX(this.vel.x > 0);
      return;
    }
    if (this.kindId !== 'bandyta' && this.kindId !== 'wojownik' && this.kindId !== 'wilk' && this.kindId !== 'warg' && !this.hd) return;
    const v = this.vel;
    if (v.lengthSq() < 1) {
      this.anims.stop();
      if (this.hd) this.setFrame(`${this.frame.name.split('-')[0]}-0`);
      return;
    }
    const dir = Math.abs(v.x) > Math.abs(v.y) ? 'side' : v.y < 0 ? 'up' : 'down';
    this.setFlipX(dir === 'side' && v.x > 0);
    this.anims.play(`${this.walkAnim}-${dir}`, true);
  }

  get isDead() {
    return this.hp <= 0;
  }

  private kontur?: Phaser.GameObjects.Sprite;
  private static readonly IMPULS_MS = 420;
  private wykryl = false;
  private impulsDo = 0;

  /** Bandyta wyróżnia się już na patrolu. Inne stwory zaznaczamy podczas pościgu. */
  oznaczWroga(hostile: boolean) {
    const wykryl = hostile && this.chasing;
    const now = this.scene.time.now;
    if (wykryl && !this.wykryl) this.impulsDo = now + Slime.IMPULS_MS;
    this.wykryl = wykryl;
    const view = this.scene.cameras.main.worldView;
    if (!hostile || (!wykryl && this.kindId !== 'bandyta') || !this.visible || this.isDead ||
        this.inAir || this.alpha <= .3 || this.x < view.left - 40 || this.x > view.right + 40 ||
        this.y < view.top - 40 || this.y > view.bottom + 40) {
      this.kontur?.setVisible(false);
      return;
    }
    if (!this.kontur) {
      this.kontur = this.scene.add.sprite(this.x, this.y, this.texture.key, this.frame.name)
        .setTintMode(Phaser.TintModes.FILL);
      // Renderer Canvas pomija tint. Rozjaśniamy obrys bez tworzenia tekstur dla kolejnych klatek.
      if (this.scene.game.renderer.type === Phaser.CANVAS) this.kontur.setBlendMode(Phaser.BlendModes.ADD);
      this.once('destroy', () => this.kontur?.destroy());
    }
    const impuls = wykryl && now < this.impulsDo && !(mniejRuchu && mniejRuchu.matches)
      ? Math.sin(Math.PI * (this.impulsDo - now) / Slime.IMPULS_MS) : 0;
    this.kontur.setTexture(this.texture.key, this.frame.name).setFlip(this.flipX, this.flipY)
      .setOrigin(this.originX, this.originY).setPosition(this.x, this.y).setDepth(this.depth - .02)
      .setRotation(this.rotation).setTint(impuls > .25 ? 0xfff6b8 : 0xff784d)
      .setScale(this.scaleX * (1.13 + .15 * impuls), this.scaleY * (1.1 + .12 * impuls))
      .setVisible(true).setAlpha(this.alpha);
  }

  /** Turns it into a berserker: less life and a blinking red aura behind it. */
  makeBerserk(zycie: number, auraKolor: number, mrugMs: number, predkosc = 1) {
    this.berserk = true;
    this.pace = predkosc;
    this.hp = Math.max(1, Math.round(this.kind.hp * zycie * this.mnoznikHp)); // whole blows: 3 → 2 for an imp
    const a = this.scene.add.sprite(this.x, this.y, this.texture.key, this.frame.name);
    a.setOrigin(this.originX, this.originY).setTint(auraKolor).setTintMode(Phaser.TintModes.FILL);
    a.setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
    this.scene.tweens.add({ targets: a, alpha: 0.75, duration: mrugMs, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.aura = a;
    this.once('destroy', () => a.destroy());
  }

  /** Dazed: stands still for `ms` with little stars over its head. */
  daze(now: number, ms: number, mark = '💫', tint?: number) {
    if (this.heavy || this.kindId === 'smok' || this.isDead) return;
    this.dazedUntil = Math.max(this.dazedUntil, now + ms);
    this.stunnedUntil = Math.max(this.stunnedUntil, now + ms);
    this.dazeMark?.destroy();
    const t = this.scene.add.text(this.x, this.y, mark, { fontSize: '6px' }).setOrigin(0.5, 1).setResolution(4);
    this.dazeMark = t;
    this.once('destroy', () => t.destroy());
    // Frozen: icy blue until it thaws (the white hit flash comes first).
    if (tint != null) {
      this.scene.time.delayedCall(100, () => this.active && !this.isDead && this.setTint(tint));
      this.scene.time.delayedCall(ms, () => {
        if (!this.active) return;
        this.clearTint();
        if (this.kind.tint) this.setTint(this.kind.tint);
      });
    }
  }

  /** Still thrown back by a blow (the knock-back owns `vel` meanwhile). */
  ogluszony(now: number) {
    return now < this.knockUntil;
  }

  isDazed(now: number) {
    return now < this.dazedUntil;
  }

  /** Shadow on the ground under the creature (owner, 7 Oct 2026: „dodaj cień pod stworami”). */
  private shadow?: Phaser.GameObjects.Image;

  /** Life bar over the creature, only in a fight (report #13): from the first blow either way, gone a few
   *  seconds after the fight. Life max = its life until the first blow (spawners adjust hp after the constructor). */
  rescaleLife(ratio: number) {
    this.mnoznikHp *= ratio;
    this.hp *= ratio;
    this.hpMax *= ratio;
  }

  /** B04 already accounts for the native digger multiplier. Preserve wounds on re-entry. */
  ustawZycieFali(hp: number, max: number) {
    this.zycieUstalone = this.trafiony = true;
    this.hpMax = max;
    this.hp = hp;
  }
  stanZycia() {
    return { hp:this.hp, hpMax:this.hpMax, trafiony:this.trafiony, zycieUstalone:this.zycieUstalone };
  }
  odtworzZycie(stan: ReturnType<Slime['stanZycia']>) {
    this.hp = stan.hp;
    this.hpMax = stan.hpMax;
    this.trafiony = stan.trafiony;
    this.zycieUstalone = stan.zycieUstalone;
  }
  private zycieUstalone = false;
  ustalZycie(ratio: number) {
    // AI bywa tworzone ponownie np. przy cywilu. Życie należy do stwora.
    if (this.zycieUstalone) return;
    this.zycieUstalone = true;
    if (this.restored) {
      // Heartbeat zapisuje już rannego wroga i jego moc, ale nie maksimum paska.
      this.hpMax = Math.max(this.hp, this.kind.hp * this.mnoznikHp * (this.power ?? 1) * ratio);
      this.trafiony = true;
      return;
    }
    const baza = this.trafiony ? this.hpMax : this.hp;
    this.hpMax = baza * ratio;
    this.hp = this.hpMax - (baza - this.hp);
  }
  private hpMax = 0;
  segmentyTreningu?: number;
  get udzialZycia() {
    return this.segmentyTreningu !== undefined ? this.segmentyTreningu / 2
      : Math.max(0, Math.min(1, this.hp / (this.hpMax || this.hp || 1)));
  }
  get kolorZycia() {
    return kolorWroga(this.udzialZycia, this.segmentyTreningu === undefined ? this.hp : Infinity);
  }
  private trafiony = false;
  walkaDo = 0;
  private podpis?: Phaser.GameObjects.Container;
  private pasek?: Phaser.GameObjects.Graphics;
  private updatePasek(time: number) {
    if (!this.trafiony) this.hpMax = Math.max(1, this.hp);
    // Untouched creatures show no bar: the HUD's target plate has it.
    const trening = this.segmentyTreningu !== undefined;
    const show = time < this.walkaDo && !this.isDead && this.udzialZycia > 0 && (trening || this.udzialZycia < 1) && this.visible && !this.inAir && this.alpha > 0.3;
    if (!show) { this.podpis?.setVisible(false); return; }
    if (!this.pasek) {
      this.pasek = this.scene.add.graphics().setAlpha(0.7);
      this.podpis = this.scene.add.container(this.x, this.y, [this.pasek]).setDepth(1_000_100);
      this.podpis.setData('nadGlowa', this);
      this.once(Phaser.GameObjects.Events.DESTROY, () => this.podpis?.destroy());
    }
    this.podpis!.setPosition(this.x, this.y).setVisible(true);
    const top = -Math.max(10, this.wysokoscChibi ? this.wysokoscChibi * .62 * POWIEKSZENIE_3D : this.displayHeight * (this.hd ? .62 : .7));
    // Keep the anchor above the head, even when the camera zooms in.
    const zoom = this.scene.cameras.main.zoomX / OSTROSC;
    const w = Math.max(20, Math.min(36, (this.wysokoscChibi || this.displayWidth) * zoom * .42));
    const g = this.pasek.clear().setPosition(0, Math.round(top)).setScale(1 / zoom);
    rysujPasekHp(g, 0, 0, Math.round(w), this.udzialZycia, this.kolorZycia, 0, trening, true, !trening);
  }

  private updateShadow() {
    if (!this.shadow) {
      this.shadow = this.scene.add.image(this.x, this.y, cienStwora(this.scene)).setDepth(CIEN_GLEBIA);
      this.once(Phaser.GameObjects.Events.DESTROY, () => this.shadow?.destroy());
    }
    const sh = this.shadow;
    // Width from the drawn body: the artist's sheets leave a lot of empty frame around the figure.
    const w = this.astralBoss ? 19 : Math.max(8, this.displayWidth * (this.model3d ? 0.45 : this.depthOff ? 0.6 : this.hd ? 0.95 : 1));
    const feet = (this.depthOff || (this.model3d || this.hd ? 8 * SKALA_POSTACI : 0));
    const h = Math.max(3, Math.round(w * 0.36));
    // Light from the north-west like the trees and buildings: the shadow falls a little right and down from the feet.
    const q=(this.scene.cameras.main as Phaser.Cameras.Scene2D.Camera & {quarter?:number}).quarter??0;
    const d=rotate(w*.12,feet+(this.depthOff ? -h*.2 : h*.1),-q);
    sh.setPosition(Math.round(this.x+d.x), Math.round(this.y+d.y)).setDisplaySize(Math.round(w), h);
    sh.setVisible(this.visible && !this.inAir && this.zanurz <= 0).setAlpha(CIEN_ALFA * Math.min(1, this.alpha * 1.2));
  }

  preUpdate(time: number, delta: number) {
    super.preUpdate(time, delta);
    this.updateShadow();
    this.updatePasek(this.scene.time.now);
    const a = this.aura;
    if (a) {
      a.setPosition(this.x, this.y).setTexture(this.texture.key, this.frame.name).setOrigin(this.originX, this.originY).setFlipX(this.flipX).setDepth(this.depth - 0.01);
      a.setScale(this.scaleX * 1.14, this.scaleY * 1.1).setVisible(this.visible && this.alpha > 0.5);
    }
    const m = this.dazeMark;
    if (m) {
      if (time >= this.dazedUntil || this.isDead) {
        m.destroy();
        this.dazeMark = undefined;
      } else m.setPosition(this.x + Math.sin(time / 120) * 2, this.y - 13 * this.kind.scale).setDepth(this.depth + 1).setVisible(this.visible);
    }
  }

  think(target: Phaser.Math.Vector2, now: number) {
    if (this.isDead) return;
    if (now < this.stunnedUntil) {
      if (now > this.knockUntil) this.vel.set(0, 0);
      return;
    }

    const dist = Phaser.Math.Distance.Between(this.x, this.y, target.x, target.y);
    if (!this.ignoresTraveller && !this.chasing && dist < this.kind.sightRange) this.chasing = true;
    if (this.chasing && now >= this.pursuitUntil && dist > this.kind.loseRange) this.chasing = false;
    const l = this.leash;
    if (this.chasing && now >= this.pursuitUntil && l && (Math.hypot(target.x - l.x, target.y - l.y) > l.r || Math.hypot(this.x - l.x, this.y - l.y) > l.r)) {
      // Past the border of its gang's land: back home.
      this.chasing = false;
      this.nextThink = 0;
    }

    if (this.chasing) {
      // Stop at the hero's edge instead of pushing into them.
      if (dist < this.size + 3) {
        this.vel.set(0, 0);
        return;
      }
      const v = new Phaser.Math.Vector2(target.x - this.x, target.y - this.y).normalize();
      const speed = this.kind.chaseSpeed * Slime.tempo * PREDKOSC_WROGOW * this.pace;
      this.vel.set(v.x * speed, v.y * speed);
      this.anims.timeScale = 2;
    } else if (now > this.nextThink) {
      this.nextThink = now + Phaser.Math.Between(800, 2200);
      this.anims.timeScale = 1;
      if (Math.random() < 0.35) {
        this.vel.set(0, 0);
      } else if (Phaser.Math.Distance.Between(this.x, this.y, this.home.x, this.home.y) > this.roam) {
        // Wandered too far: head back home.
        const v = new Phaser.Math.Vector2(this.home.x - this.x, this.home.y - this.y).normalize();
        const w = this.kind.wanderSpeed * Slime.tempo * PREDKOSC_WROGOW * this.pace;
        this.vel.set(v.x * w, v.y * w);
      } else {
        const a = Math.random() * Math.PI * 2;
        const w = this.kind.wanderSpeed * Slime.tempo * PREDKOSC_WROGOW * this.pace;
        this.vel.set(Math.cos(a) * w, Math.sin(a) * w);
      }
    }
  }

  /** Call after think(); keeps the sprite facing its movement. */
  updateLook() {
    if (this.rolaKrypty === 'tarczownik' && this.vel.lengthSq() > 1) this.kierunekTarczy = Math.atan2(this.vel.y, this.vel.x);
    if (!this.ownLook && !this.model3d) this.face();
  }

  /** Its look is driven from outside (a dragon with the artist's sheet: SmokAI picks the animation by direction). */
  ownLook = false;
  /** Body radius for blows and reach, when not the usual (the artist's big mountain dragon). */
  sizeOverride?: number;
  /** Depth below the position (map px): a big drawn dragon's point is its body centre, its feet are lower – trees in front of the feet must cover it, not its middle. */
  depthOff = 0;

  /** Actual hits wake distant live enemies; each hit refreshes pursuit, never a miss. */
  lastProvokedAt = -Infinity;
  pursuitUntil = -Infinity;

  /** Hit stop (owner, 20 Nov 2026): only the picture holds its pose for a moment; AI, cooldowns and the clock go on. */
  zamrozOd = 0;
  zamrozDo = -Infinity;
  /** The clock the 3D pose is sampled at (stwory3d.ts): held still during a hit stop. */
  czasModelu(now: number) { return now < this.zamrozDo ? this.zamrozOd : now; }
  /** Holds the picture for ms (never stacks: a hit during a stop doesn't lengthen it). */
  zamroz(now: number, ms: number) {
    if (ms <= 0 || now < this.zamrozDo || !this.active) return;
    this.zamrozOd = now;
    this.zamrozDo = now + ms;
    if (!this.model3d && this.anims.isPlaying) {
      this.anims.pause();
      this.scene.time.delayedCall(ms, () => { if (this.active) this.anims.resume(); });
    }
  }
  private odchylenie?: Phaser.Tweens.Tween;
  /** Leans away from the blow for a moment (the body, pivoting at the feet; a strong blow further). */
  private odchyl(from: Phaser.Math.Vector2, mocny: boolean) {
    if (this.heavy || this.kindId === 'smok' || this.ownLook) return;
    const strona = this.x >= from.x ? 1 : -1;
    this.odchylenie?.remove();
    this.setRotation(0);
    this.odchylenie = this.scene.tweens.add({ targets: this, rotation: strona * (mocny ? 0.26 : 0.12), duration: mocny ? 70 : 55, yoyo: true,
      ease: 'Quad.Out', onComplete: () => { if (this.active) this.setRotation(0); } });
  }

  // The scene owns the network lifetime. A queued hit must never execute
  // the synchronous solo death path, even when a response was lost.
  partyHit?: (amount:number, fx:TrafienieFx, confirm:(amount:number,krytyk?:boolean)=>void)=>boolean;

  /** Zwraca true tylko w chwili śmierci. Jedno trafienie może nieść wkład obu broni. */
  hit(from: Phaser.Math.Vector2, now: number, damage = 1, fx: TrafienieFx = {}): boolean {
    if (this.isDead || this.inAir || this.nietykalny || this.podZiemia || this.wychodzi) return false;
    if (!this.trafiony) this.hpMax = Math.max(1, this.hp);
    this.trafiony = true;
    this.walkaDo = now + 5000;
    const kat = this.kindId === 'szkielet' && this.rolaKrypty === 'tarczownik'
      ? this.modelAttack?.aim ?? this.kierunekTarczy
      : this.obronaFali && this.kierunekTarczyFali;
    const tarcza = kat !== undefined && Math.cos(Math.atan2(from.y - this.y, from.x - this.x) - kat) > 0.5;
    const wynik = rozliczAtak(this, damage, fx, tarcza);
    const { zywiol, mnoznik, kosci } = wynik.opis;
    damage = wynik.obrazenia;
    // Mimikra wykryta: bohater uderza pierwszy w „kopiec” – cios krytyczny; odsłonięty po chybionej szarży – ×1,5.
    if (fx.bohater && this.mimikra && damage > 0) {
      damage *= 2;
      fx = { ...fx, krytyk: true };
      this.mimikra = false;
      this.scene.events.emit('mimikra-wykryta', this);
    }
    // Pancerz: lód zbija od razu; od przodu cios wręcz odbity (kolce ranią), strzał/czar ×0,5; od tyłu zwykle.
    if (fx.bohater && now < this.pancerzDo && damage > 0) {
      if (wynik.mroz) { this.pancerzDo = 0; this.scene.events.emit('pancerz-zbity', this); }
      else if (Math.cos(Math.atan2(from.y - this.y, from.x - this.x) - this.pancerzKat) > -0.3) {
        if (fx.mlot) damage *= TECHNIKI.przebicie;
        else if (fx.rodzaj === 'strzala' || fx.rodzaj === 'magia') damage *= 0.5;
        else { damage = 0; this.scene.events.emit('pancerz-odbil', this); }
      }
    }
    if (now < this.odslonietyDo && damage > 0) damage *= 1.5;
    // Miażdżący cios: część życia, które zostałoby po tym ciosie (dlatego sam nie dobija). W drużynie i na arenie
    // astralnej życie prowadzi serwer (GameScene.miazdzy).
    if (fx.miazdzenie && damage > 0) {
      const zostanie = this.hp - damage;
      if (zostanie > 0) { damage += zostanie * fx.miazdzenie; fx = { ...fx, krytyk: true }; }
    }
    const prog = this.prog;
    if (prog) damage = Math.min(damage, Math.max(0, this.hp - prog.hp));
    const applied = Math.min(Math.max(0, damage), this.hp);
    if (live() && applied > 0) {
      this.lastProvokedAt = now;
      this.pursuitUntil = Math.max(this.pursuitUntil, now + 15000);
    }
    const leech = fx.bohater && !fx.rana && !fx.podpalenie ? fx.leechSwing : undefined;
    const events = this.scene.events;
    if (applied > 0 && this.partyHit?.(damage, fx, (amount, krytyk) => {
      if (leech && amount>0) events.emit('direct-leech',leech,amount);
      if (!this.active || !amount) return;
      // The server's own roll: a critical or a crushing blow gets the same star as alone.
      const f = krytyk ? { ...fx, krytyk } : fx;
      this.modelHitAt = this.scene.time.now;
      if (comicHud) comicBurst(this.scene,this.x,this.y,'hit',amount,{nad:14,mocny:f.mocny,krytyk:f.krytyk});
      if (!fx.podpalenie && !fx.rana) {
        this.scene.events.emit('trafienie', {cel:this,x:this.x,y:this.y,zX:from.x,zY:from.y,ile:amount,zabity:this.isDead,fx:f} satisfies Trafienie);
        if (!this.isDead && fx.bohater) zastosujEfekty(wynik,amount,!!this.obronaFali,(zywiol,ile,sila)=>
          this.scene.events.emit('efekt-zywiolu',{cel:this,zywiol,mocny:!!fx.mocny,ile,sila,now:this.scene.time.now}));
      }
    })) return false;
    if (leech && applied>0) events.emit('direct-leech',leech,applied);
    this.hp -= damage;
    if (prog && this.hp <= prog.hp) {
      this.hp = prog.hp;
      this.prog = undefined;
      this.nietykalny = true;
      prog.fn();
    }
    const dopisek = fx.bohater ? opisMnoznika(mnoznik) : null;
    if (comicHud && live() && this.obronaFali && applied > 0 && applied < 1)
      comicBurst(this.scene, this.x, this.y, 'miss', 0, { nad: 14, dopisek: '<1' });
    else if (comicHud && live() && applied > 0) comicBurst(this.scene, this.x, this.y, 'hit', applied, { nad: 14, mocny: fx.mocny, krytyk: fx.krytyk, dopisek, kolorDopisku: ZYWIOLY[zywiol].kolor, slaby: mnoznik > 1.05 });
    else if (comicHud && live() && dopisek && mnoznik <= 0) comicBurst(this.scene, this.x, this.y, 'miss', 0, { nad: 14, dopisek, kolorDopisku: ZYWIOLY[zywiol].kolor });
    if (fx.bohater && dopisek && !kosci) this.scene.events.emit('zywiol', { cel: this, zywiol, mnoznik });
    if (applied <= 0) return false;
    this.modelHitAt = now;
    this.chasing = true;
    if (fx.mocny || !live()) {
      this.stunnedUntil = Math.max(this.stunnedUntil, now + 300);
      this.knockUntil = now + 300;
      const push = new Phaser.Math.Vector2(this.x - from.x, this.y - from.y).normalize().scale(this.heavy ? 0 : this.kindId === 'smok' ? 15 : ODRZUT / this.kind.scale);
      this.vel.set(push.x, push.y);
    }

    // One event for the presentation (walka/oprawa.ts: sparks, sound, hit stop, shake); the damage is already done.
    if (applied > 0 && !fx.podpalenie && !fx.rana) this.scene.events.emit('trafienie', { cel: this, x: this.x, y: this.y, zX: from.x, zY: from.y, ile: applied, zabity: this.isDead, fx } satisfies Trafienie);
    if (applied > 0 && !this.isDead) this.odchyl(from, !!(fx.mocny || fx.krytyk));
    if (!this.isDead && fx.bohater && !fx.podpalenie && !fx.rana)
      zastosujEfekty(wynik, applied, !!this.obronaFali, (zywiol, ile, sila) =>
        this.scene.events.emit('efekt-zywiolu', { cel: this, zywiol, mocny: !!fx.mocny, ile, sila, now }));
    if (!fx.podpalenie && !fx.rana) this.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL); // a burn tick doesn't flash
    if (!fx.podpalenie && !fx.rana) this.scene.time.delayedCall(90, () => {
      this.setTintMode(Phaser.TintModes.MULTIPLY).clearTint();
      if (this.kind.tint) this.setTint(this.kind.tint);
    });

    return this.finishDeath(now);
  }

  awaitingCredit=false;
  finishDeath(now:number) {
    if (this.isDead) {
      this.podpis?.setVisible(false);
      this.kontur?.setVisible(false);
      this.modelDeathAt = now;
      this.vel.set(0, 0);
      this.scene.tweens.add({
        targets: this,
        scaleX: this.scaleX * (this.model3d ? 1 : 1.6),
        scaleY: this.scaleY * (this.model3d ? 1 : 0.3),
        alpha: 0,
        delay: this.model3d ? Math.max(120, this.modelDeathMs - 220) : 120,
        duration: 220,
        onComplete: () => { if(!this.awaitingCredit)this.destroy(); },
      });
      return true;
    }
    return false;
  }
}

/** Shadows lie just above the map chunks and gang mist, under every sprite. */
const CIEN_GLEBIA = -1e7 + 1;
const CIEN_ALFA = 0.5;

/** A pixel ellipse (hard edge, the outline colour, a lighter rim), shared by all creatures. */
function cienStwora(scene: Phaser.Scene) {
  const key = 'cien-stwora';
  if (scene.textures.exists(key)) return key;
  const W = 24, H = 10;
  const t = scene.textures.createCanvas(key, W, H)!;
  const c = t.getContext();
  const d = c.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const e = ((x + 0.5 - W / 2) / (W / 2)) ** 2 + ((y + 0.5 - H / 2) / (H / 2)) ** 2;
    if (e > 1) continue;
    const i = (y * W + x) * 4;
    d.data[i] = 0x1e; d.data[i + 1] = 0x1a; d.data[i + 2] = 0x24;
    d.data[i + 3] = e > 0.6 ? 150 : 255;
  }
  c.putImageData(d, 0, 0);
  t.refresh();
  t.setFilter(Phaser.Textures.FilterMode.NEAREST);
  return key;
}
