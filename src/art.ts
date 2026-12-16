import { SKALA_POSTACI } from './skala';
import Phaser from 'phaser';
import { TRENING, SZYLDY } from './content/swiat';
import { rng } from './rng';
import { drawLookSheet, LOOK_W, LOOK_H, type Look, type Worn } from './look';
import { nowy, rgb, doCanvas, OBRYS, skladowe } from './gen';
import { PALETA_SWIATA } from './content/paleta';
import { WYGLAD_09 } from './map/Podloze09';
import { FLAGI, FLAGA_NIEZNANA, KOLORY_FLAG } from './content/flagi';

// Placeholder art drawn in code, so the game runs without downloaded assets.
// Every texture is registered under a key (see TEX); to switch to a real
// asset pack, load PNGs under the same keys in BootScene and drop the
// matching draw function here.

export const TILE = 16;

export const TEX = {
  tiles: 'tiles',
  hero: 'hero',
  slime: 'slime',
  slash: 'slash',
  heart: 'heart',
  heartEmpty: 'heart-empty',
  coin: 'coin',
  pickupHeart: 'pickup-heart',
  marker: 'marker',
  markerDone: 'marker-done',
  arrow: 'arrow',
  bandit: 'bandit',
  arrowShot: 'arrow-shot',
  magicShot: 'magic-shot',
  /** Kula ognia (the orb's special): one big pixel fireball, shown at ½ map px. */
  fireball: 'kula-ognia',
  dummy: 'dummy',
  /** The second dummy (artist's picture only; else the plain dummy). */
  dummyFar: 'dummy-far',
  target: 'target',
  crystal: 'crystal',
  signLibrary: 'sign-library',
  signHotel: 'sign-hotel',
  treeApple: 'tree-apple',
  treePlum: 'tree-plum',
  vine: 'vine',
  fruitApple: 'fruit-apple',
  fruitPlum: 'fruit-plum',
  fruitGrape: 'fruit-grape',
  vegCarrot: 'veg-carrot',
  vegBroccoli: 'veg-broccoli',
  vegLettuce: 'veg-lettuce',
  mushroom: 'mushroom',
  talkBubble: 'talk-bubble',
  heartDuel: 'heart-duel',
  heartDuelEmpty: 'heart-duel-empty',
  star: 'star',
  starHalf: 'star-half',
  starEmpty: 'star-empty',
  dryad: 'dryad',
  zombie: 'zombie',
  skeleton: 'skeleton',
  blob: 'blob',
  dragon: 'dragon',
  dragonShadow: 'dragon-shadow',
  wizard: 'wizard',
  exclaim: 'exclaim',
  log: 'log',
  pine: 'pine',
  signBank: 'sign-bank',
  signAlchemist: 'sign-alchemist',
  signGear: 'sign-gear',
  tent: 'tent',
  /** The campsite's sign (artist's picture only; else the drawn tent). */
  signCamp: 'sign-camp',
  signpost: 'signpost',
  tablicaMiasta: 'tablica-miasta',
  tablicaMiastaKartka: 'tablica-miasta-kartka',
  peak: 'peak',
  mapIcon: 'map-icon',
  heartBonus: 'heart-bonus',
  signShop: 'sign-shop',
  signChurch: 'sign-church',
  signOffice: 'sign-office',
  signHospital: 'sign-hospital',
  signPolice: 'sign-police',
  signSchool: 'sign-school',
  home: 'home',
  dog: 'dog',
  cart: 'cart',
  coach: 'coach',
  piggy: 'piggy',
  questItem: 'questItem',
  bubble: 'bubble',
} as const;

// Tile indices in the 'tiles' texture.
export const T = {
  GRASS: 0,
  FLOWERS: 1,
  PATH: 2,
  SAND: 3,
  WATER: 4,
  TREE: 5,
  ROCK: 6,
  BUSH: 7,
} as const;
export const TILE_COUNT = 8;
export const SOLID_TILES = [T.WATER, T.TREE, T.ROCK, T.BUSH];

const OUTLINE = '#1e1a24';

type Ctx = CanvasRenderingContext2D;

function px(ctx: Ctx, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function canvasTexture(scene: Phaser.Scene, key: string, w: number, h: number) {
  const tex = scene.textures.createCanvas(key, w, h)!;
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  return { tex, ctx };
}

// ---------------------------------------------------------------- tiles

function grassBase(ctx: Ctx, ox: number, seed: number) {
  px(ctx, ox, 0, TILE, TILE, '#6abe30');
  const r = rng(seed);
  for (let i = 0; i < 10; i++) {
    const x = Math.floor(r() * 15);
    const y = Math.floor(r() * 14);
    px(ctx, ox + x, y, 1, 2, '#4b9a2a');
    if (r() > 0.6) px(ctx, ox + x + 1, y + 1, 1, 1, '#4b9a2a');
  }
  for (let i = 0; i < 4; i++) {
    px(ctx, ox + Math.floor(r() * 16), Math.floor(r() * 16), 1, 1, '#8fd44f');
  }
}

function drawTiles(scene: Phaser.Scene) {
  const { tex, ctx } = canvasTexture(scene, TEX.tiles, TILE * TILE_COUNT, TILE);
  let o = 0;

  // GRASS
  o = T.GRASS * TILE;
  grassBase(ctx, o, 11);

  // FLOWERS
  o = T.FLOWERS * TILE;
  grassBase(ctx, o, 23);
  const flower = (x: number, y: number, c: string) => {
    px(ctx, o + x, y - 1, 1, 1, c);
    px(ctx, o + x - 1, y, 3, 1, c);
    px(ctx, o + x, y + 1, 1, 1, c);
    px(ctx, o + x, y, 1, 1, '#fbf236');
  };
  flower(4, 4, '#ffffff');
  flower(11, 7, '#ff6b9a');
  flower(6, 12, '#ffffff');

  // PATH
  o = T.PATH * TILE;
  px(ctx, o, 0, TILE, TILE, '#d9a066');
  {
    const r = rng(37);
    for (let i = 0; i < 9; i++) {
      const x = Math.floor(r() * 14);
      const y = Math.floor(r() * 14);
      px(ctx, o + x, y, 2, 1, '#b8834f');
      if (r() > 0.5) px(ctx, o + x, y + 1, 1, 1, '#eec39a');
    }
  }

  // SAND
  o = T.SAND * TILE;
  px(ctx, o, 0, TILE, TILE, '#eedc8f');
  {
    const r = rng(51);
    for (let i = 0; i < 12; i++) {
      px(ctx, o + Math.floor(r() * 16), Math.floor(r() * 16), 1, 1, '#d4bd6a');
    }
  }

  // WATER
  o = T.WATER * TILE;
  px(ctx, o, 0, TILE, TILE, '#3f8fd8');
  px(ctx, o + 2, 3, 5, 1, '#8ccaf7');
  px(ctx, o + 9, 8, 5, 1, '#8ccaf7');
  px(ctx, o + 3, 13, 4, 1, '#8ccaf7');
  px(ctx, o + 7, 4, 2, 1, '#2f6fb3');
  px(ctx, o + 1, 9, 3, 1, '#2f6fb3');

  // TREE (round cartoon canopy on grass)
  o = T.TREE * TILE;
  grassBase(ctx, o, 67);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(o + 8, 14, 6, 2, 0, 0, Math.PI * 2);
  ctx.fill();
  px(ctx, o + 6, 10, 4, 5, OUTLINE);
  px(ctx, o + 7, 10, 2, 4, '#8a5a2b');
  ctx.fillStyle = OUTLINE;
  ctx.beginPath();
  ctx.arc(o + 8, 7, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f7a2f';
  ctx.beginPath();
  ctx.arc(o + 8, 7, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#44a044';
  ctx.beginPath();
  ctx.arc(o + 7, 6, 4.5, 0, Math.PI * 2);
  ctx.fill();
  px(ctx, o + 5, 3, 2, 2, '#7bd35f');

  // ROCK
  o = T.ROCK * TILE;
  grassBase(ctx, o, 79);
  ctx.fillStyle = OUTLINE;
  ctx.beginPath();
  ctx.ellipse(o + 8, 9, 7, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8b8f9a';
  ctx.beginPath();
  ctx.ellipse(o + 8, 9, 6, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  px(ctx, o + 4, 6, 4, 2, '#c2c6cf');
  px(ctx, o + 9, 11, 4, 1, '#6a6d77');

  // BUSH
  o = T.BUSH * TILE;
  grassBase(ctx, o, 91);
  ctx.fillStyle = OUTLINE;
  for (const [x, y, r] of [[5, 9, 4.5], [11, 9, 4.5], [8, 6, 4.5]] as const) {
    ctx.beginPath();
    ctx.arc(o + x, y, r + 1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#3d9a3d';
  for (const [x, y, r] of [[5, 9, 4.5], [11, 9, 4.5], [8, 6, 4.5]] as const) {
    ctx.beginPath();
    ctx.arc(o + x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  px(ctx, o + 6, 4, 2, 2, '#7bd35f');
  px(ctx, o + 10, 8, 1, 1, '#d83a3a');
  px(ctx, o + 5, 10, 1, 1, '#d83a3a');

  tex.refresh();
}

// ---------------------------------------------------------------- hero

export type Dir = 'down' | 'up' | 'side';
export const HERO_DIRS: Dir[] = ['down', 'up', 'side'];
export const HERO_FRAMES = 3; // 0 = stand, 1/2 = walk steps

interface Outfit { skin: string; hair: string; tunic: string; tunicDark: string; boots: string; mask?: boolean }
const HERO_OUTFIT: Outfit = { skin: '#f5c89a', hair: '#7a4a24', tunic: '#3fa34d', tunicDark: '#2b7a37', boots: '#5a3a22' };
// A masked villain in a dark red coat.
const BANDIT_OUTFIT: Outfit = { skin: '#e9b98c', hair: '#2a2228', tunic: '#8a2b2b', tunicDark: '#5e1c1c', boots: '#1e1a24', mask: true };

function drawHero(ctx: Ctx, ox: number, oy: number, dir: Dir, frame: number, o: Outfit = HERO_OUTFIT) {
  const { skin, hair, tunic, tunicDark, boots } = o;
  const p = (x: number, y: number, w: number, h: number, c: string) => px(ctx, ox + x, oy + y, w, h, c);

  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(ox + 8, oy + 15, 5, 1.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // legs (step animation)
  const lUp = frame === 1 ? -1 : 0;
  const rUp = frame === 2 ? -1 : 0;
  p(5, 12 + lUp, 3, 3, OUTLINE);
  p(8, 12 + rUp, 3, 3, OUTLINE);
  p(6, 12 + lUp, 1, 2, boots);
  p(9, 12 + rUp, 1, 2, boots);

  // body
  p(4, 8, 8, 5, OUTLINE);
  p(5, 8, 6, 4, tunic);
  p(5, 11, 6, 1, tunicDark);
  p(5, 10, 6, 1, '#6b4423'); // belt
  // arms
  if (dir === 'side') {
    p(7, 9, 2, 2, skin);
  } else {
    p(3, 9, 1, 2, OUTLINE);
    p(12, 9, 1, 2, OUTLINE);
    p(4, 9, 1, 2, skin);
    p(11, 9, 1, 2, skin);
  }

  // head
  p(3, 1, 10, 8, OUTLINE);
  p(4, 2, 8, 6, skin);
  if (dir === 'down') {
    p(4, 2, 8, 2, hair);
    p(4, 4, 1, 2, hair);
    p(11, 4, 1, 2, hair);
    p(6, 5, 1, 2, OUTLINE);
    p(9, 5, 1, 2, OUTLINE);
    p(5, 7, 1, 1, '#f09a8a');
    p(10, 7, 1, 1, '#f09a8a');
  } else if (dir === 'up') {
    p(4, 2, 8, 6, hair);
    p(5, 3, 2, 1, '#9a6434');
  } else {
    // facing left; right is drawn by flipping the sprite
    p(4, 2, 8, 2, hair);
    p(8, 4, 4, 3, hair);
    p(5, 5, 1, 2, OUTLINE);
    p(4, 7, 1, 1, '#f09a8a');
  }
  // little cap tip
  p(12, 1, 2, 2, OUTLINE);
  p(12, 2, 1, 1, tunic);
  // bandit's eye mask
  if (o.mask && dir !== 'up') p(dir === 'side' ? 4 : 5, 5, dir === 'side' ? 4 : 6, 1, OUTLINE);
}

/** The player's own hero, drawn from the look chosen at character creation. */
export const PLAYER_TEX = 'hero-me';
/** A character drawn like the hero (frames `down-0`… like PLAYER_TEX), e.g. the wizard. */
export function makeLookTexture(scene: Phaser.Scene, key: string, look: Look, worn: Worn = {}) {
  if (scene.textures.exists(key)) return;
  const { tex, ctx } = canvasTexture(scene, key, LOOK_W * HERO_FRAMES, LOOK_H * HERO_DIRS.length);
  drawLookSheet(ctx, look, worn);
  HERO_DIRS.forEach((dir, row) => {
    for (let f = 0; f < HERO_FRAMES; f++) tex.add(`${dir}-${f}`, 0, f * LOOK_W, row * LOOK_H, LOOK_W, LOOK_H);
  });
  tex.refresh();
}

export function makePlayerTexture(scene: Phaser.Scene, look: Look, worn: Worn = {}) {
  if (scene.textures.exists(PLAYER_TEX)) scene.textures.remove(PLAYER_TEX);
  const { tex, ctx } = canvasTexture(scene, PLAYER_TEX, LOOK_W * HERO_FRAMES, LOOK_H * HERO_DIRS.length);
  drawLookSheet(ctx, look, worn);
  HERO_DIRS.forEach((dir, row) => {
    for (let f = 0; f < HERO_FRAMES; f++) tex.add(`${dir}-${f}`, 0, f * LOOK_W, row * LOOK_H, LOOK_W, LOOK_H);
  });
  tex.refresh();
  for (const dir of HERO_DIRS) {
    const key = `me-walk-${dir}`;
    if (scene.anims.exists(key)) scene.anims.remove(key);
    scene.anims.create({ key, frames: [1, 0, 2, 0].map((f) => ({ key: PLAYER_TEX, frame: `${dir}-${f}` })), frameRate: 9, repeat: -1 });
  }
}

function drawHeroSheet(scene: Phaser.Scene, key: string = TEX.hero, outfit: Outfit = HERO_OUTFIT) {
  const { tex, ctx } = canvasTexture(scene, key, TILE * HERO_FRAMES, TILE * HERO_DIRS.length);
  HERO_DIRS.forEach((dir, row) => {
    for (let f = 0; f < HERO_FRAMES; f++) {
      drawHero(ctx, f * TILE, row * TILE, dir, f, outfit);
      tex.add(`${dir}-${f}`, 0, f * TILE, row * TILE, TILE, TILE);
    }
  });
  tex.refresh();
}

// ---------------------------------------------------------------- slime

type Px = (x: number, y: number, w: number, h: number, c: string) => void;

/** A two-frame little creature (16×16, 'f0' and 'f1' a step later). */
function drawCritter(scene: Phaser.Scene, key: string, paint: (p: Px, f: number) => void) {
  const { tex, ctx } = canvasTexture(scene, key, TILE * 2, TILE);
  for (let f = 0; f < 2; f++) {
    const ox = f * TILE;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(ox + 8, 14.5, 5, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
    paint((x, y, w, h, c) => px(ctx, ox + x, y, w, h, c), f);
    tex.add(`f${f}`, 0, ox, 0, TILE, TILE);
  }
  tex.refresh();
}

/** Enemies: the imp (chochlik, TEX.slime for old saves' sake), dryad, zombie, skeleton. */
function drawSlimeSheet(scene: Phaser.Scene) {
  // Imp: a purple little devil with golden horns and a pointed tail.
  drawCritter(scene, TEX.slime, (p, f) => {
    const u = f; // hop
    p(12, 9 - u, 3, 1, OUTLINE); p(14, 7 - u, 1, 3, OUTLINE); p(13, 6 - u, 3, 2, OUTLINE); // tail
    p(3, 4 - u, 10, 10, OUTLINE);
    p(4, 5 - u, 8, 8, '#8a3ab8');
    p(5, 10 - u, 6, 3, '#c07ae0');
    p(3, 1 - u, 2, 4, OUTLINE); p(11, 1 - u, 2, 4, OUTLINE); // horns
    p(4, 2 - u, 1, 2, '#f7c531'); p(11, 2 - u, 1, 2, '#f7c531');
    p(5, 6 - u, 2, 2, '#ffffff'); p(9, 6 - u, 2, 2, '#ffffff');
    p(6, 7 - u, 1, 1, '#e02828'); p(9, 7 - u, 1, 1, '#e02828');
    p(6, 9 - u, 4, 1, OUTLINE); // grin
    p(4, 13, 2, 2, OUTLINE); p(10, 13, 2, 2, OUTLINE); // feet
  });
  // Dryad: a forest spirit with leafy hair and a pink flower.
  drawCritter(scene, TEX.dryad, (p, f) => {
    p(4, 1, 8, 7, OUTLINE); p(5, 2, 6, 5, '#2f7a2f'); // leafy hair
    p(3, 3, 2, 4, '#44a044'); p(11, 3, 2, 4, '#44a044');
    p(10, 1, 2, 2, '#f08ac0');
    p(5, 4, 6, 4, OUTLINE); p(6, 4, 4, 3, '#b8e8a0'); // face
    p(6, 5, 1, 1, OUTLINE); p(9, 5, 1, 1, OUTLINE);
    p(4, 8, 8, 6, OUTLINE); p(5, 8, 6, 5, '#4f9a3a'); p(5, 11, 6, 2, '#7bd35f'); // leaf dress
    p(2 + f, 8, 2, 4, OUTLINE); p(12 - f, 8, 2, 4, OUTLINE); // arms like branches
    p(5, 13, 2, 2, '#8a5a2b'); p(9, 13, 2, 2, '#8a5a2b');
  });
  // Zombie: a blue-skinned shuffler with its arms stretched out.
  drawCritter(scene, TEX.zombie, (p, f) => {
    p(4, 1, 8, 7, OUTLINE); p(5, 2, 6, 5, '#5a8ad8');
    p(5, 1, 6, 2, '#2b3f8a'); // hair
    p(6, 4, 1, 1, '#ffffff'); p(9, 4, 1, 1, '#ffffff');
    p(6, 6, 4, 1, '#2b3f8a');
    p(4, 7, 8, 6, OUTLINE); p(5, 8, 6, 4, '#4a4a6a'); p(7, 10, 2, 1, '#6a6a8a');
    p(0, 8 - f, 5, 2, OUTLINE); p(11, 8 + f, 5, 2, OUTLINE); // arms forward
    p(1, 8 - f, 3, 1, '#5a8ad8'); p(12, 8 + f, 3, 1, '#5a8ad8');
    p(5, 12, 2, 3, OUTLINE); p(9, 12, 2, 3, OUTLINE);
  });
  // Water blob (rain; a placeholder until the artist's one): a wobbling blue drop with two eyes.
  drawCritter(scene, TEX.blob, (p, f) => {
    const u = f;
    p(6, 2 + u, 4, 1, OUTLINE); p(4, 3 + u, 8, 1, OUTLINE); p(3, 4 + u, 10, 9 - u, OUTLINE); p(4, 13, 8, 1, OUTLINE);
    p(5, 3 + u, 6, 1, '#7fc8ff'); p(4, 4 + u, 8, 9 - u, '#3f8fd8'); p(5, 11, 6, 2, '#2c6fb4');
    p(5, 5 + u, 2, 2, '#d8f0ff'); // shine
    p(6, 7 + u, 1, 2, OUTLINE); p(9, 7 + u, 1, 2, OUTLINE);
  });
  // Skeleton: white bones, dark eye holes, ribs.
  drawCritter(scene, TEX.skeleton, (p, f) => {
    p(4, 0, 8, 7, OUTLINE); p(5, 1, 6, 5, '#eeeedd');
    p(6, 3, 2, 2, OUTLINE); p(9, 3, 2, 2, OUTLINE);
    p(7, 5, 3, 1, '#9a9a88');
    p(5, 7, 6, 5, OUTLINE); p(6, 7, 4, 4, '#eeeedd');
    p(6, 8, 4, 1, OUTLINE); p(6, 10, 4, 1, OUTLINE); // ribs
    p(3, 7 + f, 2, 5, OUTLINE); p(11, 7 - f, 2, 5, OUTLINE); // arms
    p(3, 8 + f, 1, 3, '#eeeedd'); p(12, 8 - f, 1, 3, '#eeeedd');
    p(5 + f, 12, 2, 3, OUTLINE); p(9 - f, 12, 2, 3, OUTLINE);
    p(6 + f, 12, 1, 2, '#eeeedd'); p(9 - f, 12, 1, 2, '#eeeedd');
  });
}

/**
 * A red frame around every enemy, so they can't be mistaken for people: the
 * outermost pixels of the picture turn red.
 */
export function redOutline(scene: Phaser.Scene, key: string) {
  const tex = scene.textures.get(key) as Phaser.Textures.CanvasTexture;
  const ctx = tex.getContext?.();
  if (!ctx) return;
  const { width: w, height: h } = ctx.canvas;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] >= 200;
  const edge: number[] = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!solid(x, y)) continue;
      if (!solid(x - 1, y) || !solid(x + 1, y) || !solid(x, y - 1) || !solid(x, y + 1)) edge.push((y * w + x) * 4);
    }
  }
  for (const i of edge) {
    d[i] = 225;
    d[i + 1] = 40;
    d[i + 2] = 40;
    d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  tex.refresh();
}

// ---------------------------------------------------------------- effects & items

function drawSlash(scene: Phaser.Scene) {
  // A crescent pointing right; rotated in code to match facing.
  const { tex, ctx } = canvasTexture(scene, TEX.slash, 24, 24);
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(6, 12, 11, -Math.PI / 2.4, Math.PI / 2.4);
  ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(6, 12, 11, -Math.PI / 2.6, Math.PI / 2.6);
  ctx.stroke();
  tex.refresh();
}

function heartPath(ctx: Ctx, ox: number, oy: number, fill: string) {
  const rows = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (ch === 'X') px(ctx, ox + x + 1, oy + y + 1, 1, 1, fill);
    });
  });
}

function drawHeart(scene: Phaser.Scene, key: string, full: boolean, color = '#e43b44', light = '#ffb3b8') {
  const { tex, ctx } = canvasTexture(scene, key, 9, 8);
  // outline: draw the shape offset in 4 directions, then the fill
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) heartPath(ctx, dx, dy, OUTLINE);
  heartPath(ctx, 0, 0, full ? color : '#4a3a4a');
  if (full) px(ctx, 2, 2, 1, 1, light);
  tex.refresh();
}

// Experience stars in the HUD: gold up to column `fill` (9 = full, 5 = half, 0 = empty).
const STAR = [
  '....#....',
  '...###...',
  '...###...',
  '#########',
  '.#######.',
  '..#####..',
  '..#####..',
  '.###.###.',
  '.##...##.',
];
function drawStar(scene: Phaser.Scene, key: string, fill: number) {
  const { tex, ctx } = canvasTexture(scene, key, 11, 11);
  const on = (x: number, y: number) => STAR[y]?.[x] === '#';
  for (let y = -1; y <= 9; y++) for (let x = -1; x <= 9; x++) {
    if (on(x, y)) continue;
    if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) px(ctx, x + 1, y + 1, 1, 1, OUTLINE);
  }
  for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) {
    if (on(x, y)) px(ctx, x + 1, y + 1, 1, 1, x < fill ? (y < 3 || (x < 3 && y < 5) ? '#fff2a8' : '#f7c531') : '#4a3a4a');
  }
  tex.refresh();
}

function drawCoin(scene: Phaser.Scene) {
  const { tex, ctx } = canvasTexture(scene, TEX.coin, 8, 8);
  ctx.fillStyle = OUTLINE;
  ctx.beginPath();
  ctx.arc(4, 4, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f7c531';
  ctx.beginPath();
  ctx.arc(4, 4, 3, 0, Math.PI * 2);
  ctx.fill();
  px(ctx, 4, 2, 1, 4, '#c98a1a');
  px(ctx, 2, 2, 1, 1, '#fff2a8');
  tex.refresh();
}

// Floating "!" above mission doors (gold = new/active, green tick = done).
function drawMarker(scene: Phaser.Scene, key: string, done: boolean) {
  const { tex, ctx } = canvasTexture(scene, key, 14, 18);
  ctx.fillStyle = OUTLINE;
  ctx.beginPath();
  ctx.arc(7, 7, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(4, 12);
  ctx.lineTo(10, 12);
  ctx.lineTo(7, 18);
  ctx.fill();
  ctx.fillStyle = done ? '#5ac85a' : '#f7c531';
  ctx.beginPath();
  ctx.arc(7, 7, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(5, 12);
  ctx.lineTo(9, 12);
  ctx.lineTo(7, 16);
  ctx.fill();
  if (done) {
    px(ctx, 3, 7, 2, 2, OUTLINE);
    px(ctx, 5, 9, 2, 2, OUTLINE);
    px(ctx, 7, 7, 2, 2, OUTLINE);
    px(ctx, 9, 5, 2, 2, OUTLINE);
  } else {
    px(ctx, 6, 2, 2, 7, OUTLINE);
    px(ctx, 6, 10, 2, 2, OUTLINE);
  }
  tex.refresh();
}

// Arrow pointing right; rotated on screen towards the current goal.
/** A green tent with a small campfire (camp sites and the own tent). */
function drawTent(scene: Phaser.Scene) {
  const { tex, ctx } = canvasTexture(scene, TEX.tent, 20, 16);
  const tri = (x0: number, x1: number, top: number, bottom: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo((x0 + x1) / 2, top);
    ctx.lineTo(x1, bottom);
    ctx.lineTo(x0, bottom);
    ctx.closePath();
    ctx.fill();
  };
  tri(0, 16, 1, 14, OUTLINE);
  tri(1.5, 14.5, 3, 13, '#3fa34d');
  tri(6, 10, 7, 13, '#1e1a24');
  px(ctx, 3, 5, 1, 6, '#6fcf6f');
  // Campfire.
  px(ctx, 15, 13, 5, 2, '#6b4423');
  px(ctx, 16, 10, 3, 3, '#e07a2e');
  px(ctx, 17, 9, 1, 2, '#f7e27a');
  tex.refresh();
}

/** A stolen thing a townsperson wants back: a little bundle with a yellow "!". */
function drawQuestItem(scene: Phaser.Scene) {
  const { tex, ctx } = canvasTexture(scene, TEX.questItem, 12, 12);
  px(ctx, 2, 4, 8, 8, OUTLINE);
  px(ctx, 3, 5, 6, 6, '#b07a3c');
  px(ctx, 4, 3, 4, 2, OUTLINE);
  px(ctx, 5, 2, 2, 1, '#e8c170');
  px(ctx, 5, 6, 2, 3, '#f7c531');
  px(ctx, 5, 10, 2, 1, '#f7c531');
  tex.refresh();
}

/** A wooden road sign: a post with two arrow boards (kierunkowskaz). */
function drawSignpost(scene: Phaser.Scene) {
  const { tex, ctx } = canvasTexture(scene, TEX.signpost, 16, 20);
  px(ctx, 6, 3, 4, 17, OUTLINE);
  px(ctx, 7, 4, 2, 15, '#8a5a2b');
  const board = (y: number, right: boolean) => {
    const x0 = right ? 2 : 3;
    const tip = right ? 13 : 2;
    const end = right ? 14 : 1;
    px(ctx, x0, y, 11, 5, OUTLINE);
    px(ctx, tip, y + 1, 1, 3, OUTLINE);
    px(ctx, end, y + 2, 1, 1, OUTLINE);
    px(ctx, x0 + 1, y + 1, 9, 3, '#e8c170');
    px(ctx, right ? 12 : 3, y + 2, 2, 1, '#e8c170');
    px(ctx, x0 + 2, y + 2, 6, 1, '#8a5a2b');
  };
  board(1, true);
  board(7, false);
  tex.refresh();
}

/**
 * A city board (tablica z mapką miasta, owner 2 Nov 2026): a brass-framed wooden map of the town (burnt-in city,
 * carved roads, blue lake) on two brass posts under a cog crest, drawn at 2 picture px per map px (shown at 0.5) and clearly taller than a person, so it is
 * seen from afar. Placeholder until the artist draws one.
 */
function drawTablicaMiasta(scene: Phaser.Scene) {
  const { tex, ctx } = canvasTexture(scene, TEX.tablicaMiasta, 44, 48);
  const BR = '#d9a441', BRJ = '#f5d98a', BRC = '#8a5e1e', DR = '#5a3418', DRJ = '#7a4a24', DRC = '#3a2010';
  // Brass posts with a gold cap.
  for (const x of [7, 33]) { px(ctx, x, 26, 4, 22, OUTLINE); px(ctx, x + 1, 27, 2, 21, BR); px(ctx, x + 1, 27, 1, 21, BRJ); px(ctx, x, 44, 4, 1, BRC); }
  // A cog on top (the city's crest).
  px(ctx, 17, 0, 10, 8, OUTLINE);
  px(ctx, 15, 2, 14, 4, OUTLINE);
  px(ctx, 18, 1, 8, 6, BR); px(ctx, 16, 3, 12, 2, BR);
  px(ctx, 19, 2, 2, 1, BRJ); px(ctx, 21, 3, 2, 2, DRC);
  // Board: a brass frame round a dark wooden plank map.
  px(ctx, 1, 7, 42, 22, OUTLINE);
  px(ctx, 2, 8, 40, 20, BR);
  px(ctx, 2, 8, 40, 1, BRJ); px(ctx, 2, 8, 1, 20, BRJ);
  px(ctx, 2, 27, 40, 1, BRC); px(ctx, 41, 8, 1, 20, BRC);
  px(ctx, 4, 10, 36, 16, DR);
  for (const y of [14, 19, 23]) px(ctx, 4, y, 36, 1, DRC);
  px(ctx, 6, 11, 9, 1, DRJ); px(ctx, 24, 16, 12, 1, DRJ); px(ctx, 9, 21, 14, 1, DRJ);
  // The city burnt in, a blue lake, carved roads and a red pin.
  px(ctx, 12, 12, 18, 11, '#4a2810'); px(ctx, 10, 14, 22, 7, '#4a2810');
  px(ctx, 6, 21, 6, 3, '#4f93bd'); px(ctx, 7, 20, 4, 1, '#8cc4de');
  px(ctx, 4, 17, 36, 1, DRC); px(ctx, 4, 18, 36, 1, '#c8904e');
  px(ctx, 21, 10, 1, 16, DRC); px(ctx, 22, 10, 1, 16, '#c8904e');
  for (let k = 0; k < 6; k++) px(ctx, 27 + k, 11 + k, 1, 1, '#c8904e');
  px(ctx, 16, 13, 4, 4, OUTLINE); px(ctx, 17, 14, 2, 2, '#e43b44');
  // Gold signpost arrows at the edges.
  px(ctx, 36, 15, 3, 1, BRJ); px(ctx, 38, 14, 1, 3, BRJ);
  px(ctx, 5, 15, 3, 1, BRJ); px(ctx, 5, 14, 1, 3, BRJ);
  // Rivets.
  for (const [x, y] of [[3, 9], [40, 9], [3, 26], [40, 26]]) px(ctx, x, y, 1, 1, '#fff1bf');
  tex.refresh();
  ART_SCALE.set(TEX.tablicaMiasta, 0.5);
  // The same board with a note nailed over its top-left corner (a job to take today).
  const k = canvasTexture(scene, TEX.tablicaMiastaKartka, 44, 48);
  k.ctx.drawImage(tex.getSourceImage() as HTMLCanvasElement, 0, 0);
  px(k.ctx, 0, 5, 13, 14, OUTLINE);
  px(k.ctx, 1, 6, 11, 12, '#efe2c0');
  px(k.ctx, 3, 10, 7, 1, '#8a7a5a'); px(k.ctx, 3, 12, 6, 1, '#8a7a5a'); px(k.ctx, 3, 14, 7, 1, '#8a7a5a');
  px(k.ctx, 2, 7, 2, 2, '#c8962e');
  k.tex.refresh();
  ART_SCALE.set(TEX.tablicaMiastaKartka, 0.5);
}

/** A mountain top: a small cairn with a flag (world map peaks); `flaga` = 4 rows of 6 colour letters (content/flagi.ts). */
function drawPeak(scene: Phaser.Scene, key: string, flaga: string[]) {
  const { tex, ctx } = canvasTexture(scene, key, 12, 12);
  px(ctx, 1, 8, 10, 4, OUTLINE);
  px(ctx, 3, 6, 6, 3, OUTLINE);
  px(ctx, 2, 9, 8, 2, '#9a968c');
  px(ctx, 4, 7, 4, 2, '#b8b3a6');
  px(ctx, 5, 0, 1, 7, OUTLINE);
  flaga.forEach((row, y) => [...row].forEach((c, x) => {
    if (KOLORY_FLAG[c]) px(ctx, 6 + x, y, 1, 1, KOLORY_FLAG[c]);
  }));
  tex.refresh();
}

/** The peak marker with the flag of a country (ISO code from kraj.ts), made the first time it is needed. */
export function peakTexture(scene: Phaser.Scene, kraj: string | null): string {
  const flaga = (kraj && FLAGI[kraj]) || FLAGA_NIEZNANA;
  const key = flaga === FLAGA_NIEZNANA ? TEX.peak : `${TEX.peak}-${kraj}`;
  if (!scene.textures.exists(key)) drawPeak(scene, key, flaga);
  return key;
}

/** The map button: a folded paper map with a red route and a cross. */
function drawMapIcon(scene: Phaser.Scene) {
  const { tex, ctx } = canvasTexture(scene, TEX.mapIcon, 14, 12);
  // Three folded panels, the middle one a little lower.
  px(ctx, 0, 0, 5, 11, OUTLINE);
  px(ctx, 4, 1, 6, 11, OUTLINE);
  px(ctx, 9, 0, 5, 11, OUTLINE);
  px(ctx, 1, 1, 3, 9, '#e9d8a6');
  px(ctx, 5, 2, 4, 9, '#d8c48e');
  px(ctx, 10, 1, 3, 9, '#e9d8a6');
  // Green land, blue water.
  px(ctx, 1, 6, 3, 4, '#6abe30');
  px(ctx, 5, 8, 4, 3, '#6abe30');
  px(ctx, 10, 1, 3, 3, '#5b9bd5');
  // Dotted red route to a cross.
  for (const [x, y] of [[2, 3], [4, 4], [6, 5], [8, 5]]) px(ctx, x, y, 1, 1, '#d8323c');
  px(ctx, 10, 6, 1, 1, '#d8323c');
  px(ctx, 12, 6, 1, 1, '#d8323c');
  px(ctx, 11, 7, 1, 1, '#d8323c');
  px(ctx, 10, 8, 1, 1, '#d8323c');
  px(ctx, 12, 8, 1, 1, '#d8323c');
  tex.refresh();
}

/** The goal arrow; other colours as `arrow-<hex>` (one per quest colour). */
export function arrowTexture(scene: Phaser.Scene, color: string) {
  const key = color === '#f7c531' ? TEX.arrow : `arrow-${color.slice(1)}`;
  if (!scene.textures.exists(key)) drawArrow(scene, key, color);
  return key;
}

function drawArrow(scene: Phaser.Scene, key: string = TEX.arrow, color = '#f7c531') {
  const { tex, ctx } = canvasTexture(scene, key, 16, 16);
  ctx.fillStyle = OUTLINE;
  ctx.beginPath();
  ctx.moveTo(15, 8);
  ctx.lineTo(1, 1);
  ctx.lineTo(5, 8);
  ctx.lineTo(1, 15);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(13, 8);
  ctx.lineTo(3, 3);
  ctx.lineTo(6, 8);
  ctx.lineTo(3, 13);
  ctx.closePath();
  ctx.fill();
  tex.refresh();
}

// Hanging signs over shop and school doors.
/** The hero's home at the start point, and the "?" over a riddle-giver. */
function drawHome(scene: Phaser.Scene) {
  {
    const { tex, ctx } = canvasTexture(scene, TEX.home, 26, 24);
    // Roof, drawn as widening rows.
    for (let r = 0; r < 10; r++) {
      const w = 6 + r * 2;
      px(ctx, 13 - w / 2, r, w, 1, OUTLINE);
      if (r > 0) px(ctx, 13 - w / 2 + 1, r, w - 2, 1, r % 3 === 0 ? '#a8432f' : '#c75b4a');
    }
    px(ctx, 18, 1, 3, 5, OUTLINE);
    px(ctx, 19, 2, 1, 4, '#8d6e63');
    // Walls, door and a window.
    px(ctx, 3, 10, 20, 13, OUTLINE);
    px(ctx, 4, 10, 18, 12, '#f3e2a0');
    px(ctx, 10, 14, 6, 8, OUTLINE);
    px(ctx, 11, 15, 4, 7, '#8a5a2b');
    px(ctx, 14, 18, 1, 1, '#f7c531');
    px(ctx, 5, 13, 4, 4, OUTLINE);
    px(ctx, 6, 14, 2, 2, '#9be7ff');
    px(ctx, 17, 13, 4, 4, OUTLINE);
    px(ctx, 18, 14, 2, 2, '#9be7ff');
    px(ctx, 2, 22, 22, 2, '#6d6560');
    tex.refresh();
  }
  {
    const { tex, ctx } = canvasTexture(scene, TEX.bubble, 9, 11);
    px(ctx, 0, 0, 9, 9, OUTLINE);
    px(ctx, 1, 1, 7, 7, '#ffffff');
    px(ctx, 3, 9, 3, 2, OUTLINE);
    px(ctx, 4, 8, 1, 1, '#ffffff');
    // "?"
    px(ctx, 3, 2, 3, 1, '#3f7fd8');
    px(ctx, 5, 3, 1, 1, '#3f7fd8');
    px(ctx, 4, 4, 1, 1, '#3f7fd8');
    px(ctx, 4, 6, 1, 1, '#3f7fd8');
    tex.refresh();
  }
}

/** The travelling merchant's cart: a striped canopy over a wooden wagon. */
function drawCart(scene: Phaser.Scene) {
  const { tex, ctx } = canvasTexture(scene, TEX.cart, 22, 20);
  px(ctx, 1, 1, 20, 6, OUTLINE);
  for (let i = 0; i < 5; i++) px(ctx, 2 + i * 4, 2, 4, 4, i % 2 ? '#fff6e0' : '#e43b44');
  px(ctx, 3, 7, 1, 5, OUTLINE);
  px(ctx, 18, 7, 1, 5, OUTLINE);
  px(ctx, 1, 11, 20, 5, OUTLINE);
  px(ctx, 2, 12, 18, 3, '#9c6b3e');
  px(ctx, 5, 9, 3, 3, '#e43b44'); // apples on display
  px(ctx, 9, 9, 3, 3, '#f7c531');
  px(ctx, 13, 9, 3, 3, '#3fa34d');
  px(ctx, 3, 15, 5, 5, OUTLINE);
  px(ctx, 4, 16, 3, 3, '#6b4423');
  px(ctx, 14, 15, 5, 5, OUTLINE);
  px(ctx, 15, 16, 3, 3, '#6b4423');
  tex.refresh();
}

/** The coachman's horse and cart at a railway station (horse facing left). */
function drawCoach(scene: Phaser.Scene) {
  const { tex, ctx } = canvasTexture(scene, TEX.coach, 30, 20);
  // Horse
  px(ctx, 1, 4, 5, 4, OUTLINE); // head
  px(ctx, 2, 5, 3, 2, '#8a5a2b');
  px(ctx, 4, 3, 2, 2, OUTLINE); // ear
  px(ctx, 5, 6, 3, 3, OUTLINE); // neck
  px(ctx, 5, 7, 2, 2, '#8a5a2b');
  px(ctx, 6, 8, 10, 6, OUTLINE); // body
  px(ctx, 7, 9, 8, 4, '#a0683a');
  px(ctx, 6, 7, 3, 2, '#3a2416'); // mane
  px(ctx, 7, 14, 2, 5, OUTLINE); // legs
  px(ctx, 13, 14, 2, 5, OUTLINE);
  px(ctx, 16, 9, 2, 4, '#3a2416'); // tail
  // Cart with the coachman
  px(ctx, 16, 11, 3, 1, OUTLINE); // shaft
  px(ctx, 18, 8, 11, 7, OUTLINE);
  px(ctx, 19, 9, 9, 5, '#9c6b3e');
  px(ctx, 22, 2, 5, 7, OUTLINE); // coachman
  px(ctx, 23, 3, 3, 2, '#f2c39b');
  px(ctx, 22, 1, 5, 2, '#1e1a24'); // hat
  px(ctx, 23, 5, 3, 3, '#3b5dc9');
  px(ctx, 19, 14, 6, 6, OUTLINE); // wheel
  px(ctx, 20, 15, 4, 4, '#6b4423');
  px(ctx, 21, 16, 2, 2, OUTLINE);
  tex.refresh();
}

/** A black-and-white dog (facing right) and its pink rubber piggy. */
function drawDog(scene: Phaser.Scene) {
  {
    const { tex, ctx } = canvasTexture(scene, TEX.dog, 16, 12);
    px(ctx, 2, 3, 11, 6, OUTLINE); // body outline
    px(ctx, 3, 4, 9, 4, '#ffffff');
    px(ctx, 5, 4, 3, 3, '#222');
    px(ctx, 10, 1, 5, 5, OUTLINE); // head
    px(ctx, 11, 2, 3, 3, '#ffffff');
    px(ctx, 11, 1, 1, 2, '#222'); // ear
    px(ctx, 13, 3, 1, 1, '#222'); // eye
    px(ctx, 15, 4, 1, 1, '#222'); // nose
    px(ctx, 0, 3, 3, 1, OUTLINE); // tail
    px(ctx, 3, 9, 2, 3, OUTLINE); // legs
    px(ctx, 9, 9, 2, 3, OUTLINE);
    px(ctx, 3, 9, 1, 2, '#ffffff');
    px(ctx, 9, 9, 1, 2, '#ffffff');
    tex.refresh();
  }
  {
    const { tex, ctx } = canvasTexture(scene, TEX.piggy, 10, 8);
    px(ctx, 1, 1, 8, 6, OUTLINE);
    px(ctx, 2, 2, 6, 4, '#ff9ecb');
    px(ctx, 7, 3, 3, 2, OUTLINE);
    px(ctx, 8, 3, 1, 1, '#ff7ab3');
    px(ctx, 6, 2, 1, 1, '#222');
    px(ctx, 2, 0, 2, 1, OUTLINE);
    px(ctx, 2, 7, 1, 1, OUTLINE);
    px(ctx, 6, 7, 1, 1, OUTLINE);
    tex.refresh();
  }
}

function drawSigns(scene: Phaser.Scene) {
  {
    // Shop: a sword on a blue sign.
    const { tex, ctx } = canvasTexture(scene, TEX.signShop, 14, 12);
    px(ctx, 0, 0, 14, 12, OUTLINE);
    px(ctx, 1, 1, 12, 10, '#3f7fd8');
    px(ctx, 2, 2, 10, 1, '#7fb4f0');
    px(ctx, 6, 3, 2, 6, '#e8e8f0');
    px(ctx, 4, 8, 6, 1, '#f7c531');
    px(ctx, 6, 9, 2, 2, '#8a5a2b');
    tex.refresh();
  }
  {
    // School: an open book on a red sign.
    const { tex, ctx } = canvasTexture(scene, TEX.signSchool, 14, 12);
    px(ctx, 0, 0, 14, 12, OUTLINE);
    px(ctx, 1, 1, 12, 10, '#b84a3a');
    px(ctx, 2, 2, 10, 1, '#e07a66');
    px(ctx, 3, 4, 4, 5, '#fff6e0');
    px(ctx, 7, 4, 4, 5, '#f0e2c0');
    px(ctx, 6, 4, 2, 5, OUTLINE);
    px(ctx, 4, 5, 2, 1, '#888');
    px(ctx, 8, 5, 2, 1, '#888');
    px(ctx, 4, 7, 2, 1, '#888');
    px(ctx, 8, 7, 2, 1, '#888');
    tex.refresh();
  }
}

// Small square signs for the other public buildings.
function drawSign(scene: Phaser.Scene, key: string, bg: string, light: string, glyph: (p: (x: number, y: number, w: number, h: number, c: string) => void) => void) {
  const { tex, ctx } = canvasTexture(scene, key, 14, 12);
  const p = (x: number, y: number, w: number, h: number, c: string) => px(ctx, x, y, w, h, c);
  p(0, 0, 14, 12, OUTLINE);
  p(1, 1, 12, 10, bg);
  p(2, 2, 10, 1, light);
  glyph(p);
  tex.refresh();
}

function drawMoreSigns(scene: Phaser.Scene) {
  drawSign(scene, TEX.signChurch, '#7a5ab8', '#a88be0', (p) => {
    p(6, 3, 2, 7, '#fff2a8');
    p(4, 5, 6, 2, '#fff2a8');
  });
  drawSign(scene, TEX.signOffice, '#c8c8d0', '#ffffff', (p) => {
    p(3, 4, 8, 1, '#8a2b2b');
    p(4, 5, 1, 4, '#5a5a66');
    p(6, 5, 1, 4, '#5a5a66');
    p(8, 5, 1, 4, '#5a5a66');
    p(10, 5, 1, 4, '#5a5a66');
    p(3, 9, 8, 1, '#5a5a66');
  });
  drawSign(scene, TEX.signHospital, '#ffffff', '#ffffff', (p) => {
    p(6, 3, 2, 7, '#e43b44');
    p(3, 5, 8, 2, '#e43b44');
  });
  drawSign(scene, TEX.signPolice, '#2b3f8a', '#4f67c0', (p) => {
    p(5, 3, 4, 1, '#f7c531');
    p(4, 4, 6, 4, '#f7c531');
    p(5, 8, 4, 1, '#f7c531');
    p(6, 9, 2, 1, '#f7c531');
    p(6, 5, 2, 2, '#2b3f8a');
  });
}

// Fruit trees (frame 'full' with fruit, 'bare' once picked) and fruit items.
function drawFruitTree(scene: Phaser.Scene, key: string, fruit: string, fruitLight: string) {
  const W = 22, H = 24;
  const { tex, ctx } = canvasTexture(scene, key, W * 2, H);
  for (let f = 0; f < 2; f++) {
    const ox = f * W;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(ox + 11, 22, 7, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    px(ctx, ox + 9, 14, 4, 8, OUTLINE);
    px(ctx, ox + 10, 14, 2, 7, '#8a5a2b');
    for (const [c, r] of [[OUTLINE, 10], ['#2f7a2f', 9], ['#44a044', 6]] as const) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(ox + 11 - (r === 6 ? 2 : 0), 10 - (r === 6 ? 2 : 0), r, 0, Math.PI * 2);
      ctx.fill();
    }
    px(ctx, ox + 6, 4, 3, 2, '#7bd35f');
    if (f === 0) {
      for (const [x, y] of [[6, 9], [13, 6], [15, 12], [9, 14], [11, 9]]) {
        px(ctx, ox + x - 1, y - 1, 4, 4, OUTLINE);
        px(ctx, ox + x, y, 2, 2, fruit);
        px(ctx, ox + x, y, 1, 1, fruitLight);
      }
    }
    tex.add(f === 0 ? 'full' : 'bare', 0, ox, 0, W, H);
  }
  tex.refresh();
}

function drawVine(scene: Phaser.Scene) {
  const W = 20, H = 18;
  const { tex, ctx } = canvasTexture(scene, TEX.vine, W * 2, H);
  for (let f = 0; f < 2; f++) {
    const ox = f * W;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(ox + 2, 15, 16, 2);
    // trellis posts and wire
    px(ctx, ox + 2, 3, 2, 13, OUTLINE);
    px(ctx, ox + 16, 3, 2, 13, OUTLINE);
    px(ctx, ox + 2, 5, 16, 1, '#6b4423');
    // leaves
    for (const [x, y] of [[5, 4], [9, 3], [13, 4], [7, 8], [11, 8]]) {
      px(ctx, ox + x - 1, y - 1, 5, 5, OUTLINE);
      px(ctx, ox + x, y, 3, 3, '#4f9a3a');
    }
    if (f === 0) {
      for (const [x, y] of [[6, 11], [12, 11]]) {
        for (const [dx, dy] of [[0, 0], [2, 0], [1, 2], [0, 1], [2, 1], [1, 3]]) px(ctx, ox + x + dx, y + dy, 1, 1, '#6a3f9a');
        px(ctx, ox + x, y, 1, 1, '#b48be0');
      }
    }
    tex.add(f === 0 ? 'full' : 'bare', 0, ox, 0, W, H);
  }
  tex.refresh();
}

/** Vegetables (8×8): a carrot, a broccoli, a lettuce. */
function drawVeg(scene: Phaser.Scene) {
  let c = canvasTexture(scene, TEX.vegCarrot, 8, 8);
  px(c.ctx, 3, 2, 3, 6, OUTLINE);
  px(c.ctx, 4, 3, 1, 4, '#e07a2e');
  px(c.ctx, 3, 0, 1, 2, '#3fa34d');
  px(c.ctx, 5, 0, 1, 2, '#3fa34d');
  c.tex.refresh();
  c = canvasTexture(scene, TEX.vegBroccoli, 8, 8);
  px(c.ctx, 0, 0, 8, 5, OUTLINE);
  px(c.ctx, 1, 1, 6, 3, '#2f8a3d');
  px(c.ctx, 2, 1, 1, 1, '#6fcf6f');
  px(c.ctx, 3, 4, 2, 4, OUTLINE);
  px(c.ctx, 3, 4, 2, 3, '#9bd08a');
  c.tex.refresh();
  c = canvasTexture(scene, TEX.vegLettuce, 8, 8);
  px(c.ctx, 0, 1, 8, 7, OUTLINE);
  px(c.ctx, 1, 2, 6, 5, '#7be07b');
  px(c.ctx, 3, 3, 2, 3, '#b8f0a0');
  c.tex.refresh();
}

/** The picture of each kind of goods (pickups, the HUD). */
export const GOODS_TEX = {
  jablko: TEX.fruitApple, sliwka: TEX.fruitPlum, winogrono: TEX.fruitGrape,
  marchewka: TEX.vegCarrot, brokul: TEX.vegBroccoli, salata: TEX.vegLettuce,
  // From the fields (overhaul 09): the artist's ripe plant (order 12), loaded in BootScene (useCropIcons).
  ziemniak: 'uprawa-ziemniak', kapusta: 'uprawa-kapusta', burak: 'uprawa-burak', dynia: 'uprawa-dynia',
  grzyb: TEX.mushroom, drewno: TEX.log,
  // ikony12 A1 (64×64, loaded in BootScene), shown at 1/5 on the ground.
  chrust: 'item-chrust',
  // From dragons (content/smoki.ts): a code-drawn scale until the artist's icon.
  luska: 'goods-luska', ruda_zelaza: 'goods-ruda_zelaza', miedz: 'goods-miedz', wegiel: 'goods-wegiel', kiel: 'goods-kiel', mikstura: 'item-mikstura',
  // Field stones (owner, 7 Dec 2026): a code-drawn grey lump (scenes/KamieniePolne.ts) until the artist's icon.
  kamien: 'goods-kamien',
  // Trophies of the bestiary (atlas stage 2a): code-drawn 8×8 until the artist's icons.
  szczurzy_zab: 'goods-szczurzy_zab', pazur_kopacza: 'goods-pazur_kopacza', nic_pajecza: 'goods-nic_pajecza', wloczka: 'goods-wloczka',
  ogon_krola: 'goods-ogon_krola', zloty_pazur: 'goods-zloty_pazur', jedwab_tkaczki: 'goods-jedwab_tkaczki', motek: 'goods-motek',
  sadza: 'goods-sadza', rdzawy_pancerzyk: 'goods-rdzawy_pancerzyk', zebatki: 'goods-zebatki', sprezyna: 'goods-sprezyna',
  blona_skrzydla: 'goods-blona_skrzydla', koci_was: 'goods-koci_was', mosiezny_zawor: 'goods-mosiezny_zawor', zab_skrzyniaka: 'goods-zab_skrzyniaka',
  zywica: 'goods-zywica', twarda_kora: 'goods-twarda_kora', serce_debu: 'goods-serce_debu', skora_niedzwiedzia: 'goods-skora_niedzwiedzia',
  pazur_niedzwiedzia: 'goods-pazur_niedzwiedzia', kiel_niedzwiedzia: 'goods-kiel_niedzwiedzia', skora_bagniaka: 'goods-skora_bagniaka', perla_bagna: 'goods-perla_bagna',
  kiel_dzika: 'goods-kiel_dzika', karapaks: 'goods-karapaks', szczypce: 'goods-szczypce',
  kolec: 'goods-kolec', rdzen_kamiennika: 'goods-rdzen_kamiennika', rog_kozicy: 'goods-rog_kozicy', pazur_szpona: 'goods-pazur_szpona', pioro_sepa: 'goods-pioro_sepa', futro_sniezne: 'goods-futro_sniezne',
  skora_weza: 'goods-skora_weza', luska_trzcinowa: 'goods-luska_trzcinowa', skorupa_kraba: 'goods-skorupa_kraba', szronowy_krysztal: 'goods-szronowy_krysztal', zarzacy_wegielek: 'goods-zarzacy_wegielek', zarowy_tryb: 'goods-zarowy_tryb', lont: 'goods-lont', luska_naboju: 'goods-luska_naboju', parowa_ostroga: 'goods-parowa_ostroga', luska_kajmana: 'goods-luska_kajmana', zab_kajmana: 'goods-zab_kajmana', zloty_kiel_kajmana: 'goods-zloty_kiel_kajmana', galazka_borowego: 'goods-galazka_borowego', plotno_baby_wodnej: 'goods-plotno_baby_wodnej', sierp_poludnicy: 'goods-sierp_poludnicy', oko_licha: 'goods-oko_licha',
} as const;

/** Trophies (atlas stage 2a): 8×8 pictures from rows of letters ('.' = empty, k = outline). */
const TROFEA_RYS: Record<string, { rys: string[]; pal: Record<string, string> }> = {
  szczurzy_zab: { rys: ['..kk....', '.kwwk...', '.kwwk...', '.kwwlk..', '..kwlk..', '..kwlk..', '...kwk..', '....k...'], pal: { w: '#f2e6b8', l: '#c9a85a' } },
  pazur_kopacza: { rys: ['.....kk.', '....kwlk', '...kwlk.', '..kwlk..', '.kwlk...', 'kbbk....', 'kbbk....', '.kk.....'], pal: { w: '#e8dcc0', l: '#9a8a6a', b: '#6a4a32' } },
  nic_pajecza: { rys: ['k.....k.', '.k...k..', '..kwk...', 'kkwwwkkk', '..kwk...', '.k.w.k..', 'k..w..k.', '...w....'], pal: { w: '#eef0f6' } },
  wloczka: { rys: ['..kkkk..', '.kroork.', 'krorroo.', 'kroorrok', 'korrooek', '.kroork.', '..kkkkee', '.......e'], pal: { r: '#d85a5a', o: '#f28a7a', e: '#d85a5a' } },
  ogon_krola: { rys: ['.k....k.', 'kpk..kpk', '.kpkkpk.', '..kppk..', '..kppk..', '.kpkkpk.', 'kpk..kpk', '.k....k.'], pal: { p: '#e8a8a0' } },
  zloty_pazur: { rys: ['.....kk.', '....kyyk', '...kyok.', '..kyok..', '.kyok...', 'kbbk....', 'kbbk....', '.kk.....'], pal: { y: '#f2c84a', o: '#b8862a', b: '#6a4a32' } },
  jedwab_tkaczki: { rys: ['..kkkk..', '.kwwwwk.', 'kwsswwwk', 'kwwssswk', 'kwwwwssk', 'kswwwwwk', '.kwwwwk.', '..kkkk..'], pal: { w: '#f6f4fa', s: '#c8c4dc' } },
  motek: { rys: ['..kkkk..', '.kyooyk.', 'kyoyyooe', 'kyooyyok', 'koyyooek', '.kyooyk.', '..kkkkee', '.......e'], pal: { y: '#f2c84a', o: '#d89a2a', e: '#f2c84a' } },
  sadza: { rys: ['........', '...kk...', '..kssk..', '.ksdssk.', 'ksddsdsk', 'ksdssddk', '.kkkkkk.', '........'], pal: { s: '#3a3640', d: '#1e1c22' } },
  rdzawy_pancerzyk: { rys: ['..kkkk..', '.krrork.', 'kroorrok', 'krrorrok', 'krorroo.', 'kroorrok', '.krrork.', '..kkkk..'], pal: { r: '#a8582a', o: '#d8843a' } },
  zebatki: { rys: ['.k.kk.k.', 'kyykkyyk', '.kyooyk.', 'kyo..oyk', 'kyo..oyk', '.kyooyk.', 'kyykkyyk', '.k.kk.k.'], pal: { y: '#d8b04a', o: '#a8822a' } },
  sprezyna: { rys: ['.kkkkkk.', 'kyyyyyyk', '.kkkkkk.', 'kyyyyyyk', '.kkkkkk.', 'kyyyyyyk', '.kkkkkk.', '...kk...'], pal: { y: '#d8c8a0' } },
  blona_skrzydla: { rys: ['k......k', 'kbk..kbk', 'kbbkkbbk', 'kbbbbbbk', '.kbbbbk.', '.kbkkbk.', '..k..k..', '........'], pal: { b: '#7a5a6a' } },
  koci_was: { rys: ['k.......', '.k......', '..ww....', '...ww...', '....ww..', '.....ww.', '......wk', '.......k'], pal: { w: '#f0eee8' } },
  mosiezny_zawor: { rys: ['.kkkkkk.', 'kyyrryyk', '.kkyykk.', '...ky...', '.kkyykk.', 'kooyyook', '.kkooKk.', '...kk...'], pal: { y: '#e0b84a', r: '#c84a3a', o: '#a8822a', K: '#a8822a' } },
  zab_skrzyniaka: { rys: ['kkkkkkkk', 'kbbbbbbk', 'kbkwwkbk', '..kwwk..', '..kwwk..', '...kk...', '........', '........'], pal: { b: '#7a5232', w: '#f2ead0' } },
  zywica: { rys: ['...kk...', '..kyyk..', '.kyoyyk.', '.kyyogk.', 'kyyoyyyk', 'kyyyyyok', '.kbbbbk.', '..kkkk..'], pal: { y: '#e8a83a', o: '#f6d27a', g: '#5a8a3a', b: '#6a4a32' } },
  twarda_kora: { rys: ['.kkkkkk.', 'kbgbbbbk', 'kbbdbbgk', 'kbdbbdbk', 'kgbbdbbk', 'kbbdbbbk', 'kbdbbgbk', '.kkkkkk.'], pal: { b: '#6a4a32', d: '#3e2a1c', g: '#5a7a3a' } },
  serce_debu: { rys: ['.kk..kk.', 'kbbkkbbk', 'kbybbbbk', 'kbbbbbyk', '.kbbybk.', '..kbbk..', '...kk...', '........'], pal: { b: '#8a5a32', y: '#e0b84a' } },
  skora_niedzwiedzia: { rys: ['........', '.kkkkkk.', 'kbbbbbbk', 'kbdbbdbk', 'kyyyyyyk', 'kbbdbbbk', '.kkkkkk.', '........'], pal: { b: '#7a4e2a', d: '#5a3820', y: '#c8a060' } },
  pazur_niedzwiedzia: { rys: ['k..k..k.', 'wk.wk.wk', 'wk.wk.wk', '.wk.wk.w', '.kyyyyyk', 'kyyyyyyk', '........', '........'], pal: { w: '#3a3030', y: '#a8803a' } },
  kiel_niedzwiedzia: { rys: ['.....kk.', '....kwwk', '...kwwlk', '..kwwlk.', '.kwwlk..', 'kgwlk...', 'kggk....', '.kk.....'], pal: { w: '#f2e6b8', l: '#c9a85a', g: '#b8b8b8' } },
  skora_bagniaka: { rys: ['........', '.kkkkkk.', 'kgglgggk', 'kgdggdgk', 'kgglgglk', 'kdggdggk', '.kkkkkk.', '........'], pal: { g: '#6a8a3a', d: '#3e5a22', l: '#a8c06a' } },
  perla_bagna: { rys: ['........', '..kkkk..', '.kplppk.', 'kpwlpppk', 'kplpppgk', '.kpppgk.', '.kbbbbk.', '..kkkk..'], pal: { p: '#b8d0a8', w: '#f2f6ee', l: '#d8e6c8', g: '#8aa07a', b: '#5a4a2a' } },
  kiel_dzika: { rys: ['k.......', 'wk......', 'wwk.....', '.wwk....', '..wwk...', '..kwwk..', '..kbbbk.', '...kkk..'], pal: { w: '#f0ead8', b: '#5a3a22' } },
  karapaks: { rys: ['..kkkk..', '.ksosok.', 'ksoosoo.', 'kssssssk', 'kosooosk', '.ksosok.', '..kkkk..', '........'], pal: { s: '#d8a860', o: '#a8783a' } },
  kolec: { rys: ['.......k', '......ko', '.....ko.', '....ko..', '...ko...', '..ko....', '.ko.....', 'kk......'], pal: { o: '#e8d8a8' } },
  rdzen_kamiennika: { rys: ['..kkkk..', '.kssssk.', 'ksoooosk', 'ksoyyosk', 'ksoyyosk', 'ksoooosk', '.kssssk.', '..kkkk..'], pal: { s: '#8a8a90', o: '#e8a040', y: '#ffd870' } },
  rog_kozicy: { rys: ['.kk.....', 'kook....', '.kook...', '..kook..', '...kook.', '....kok.', '.....kk.', '........'], pal: { o: '#3a3028' } },
  pazur_szpona: { rys: ['....kk..', '...kok..', '..koo...', '.koo....', '.koo....', '.kook...', '..kkk...', '........'], pal: { o: '#d8c8a0' } },
  pioro_sepa: { rys: ['......kk', '.....kok', '....koo.', '...kos..', '..kos...', '.kos....', 'ks......', 'k.......'], pal: { o: '#8a8078', s: '#5a5048' } },
  futro_sniezne: { rys: ['.kkkkkk.', 'kooooook', 'kossooo.', 'koooooo.', 'kooosso.', 'koooooo.', '.kkkkkk.', '........'], pal: { o: '#eef2f8', s: '#a8b4c8' } },
  skora_weza: { rys: ['.kk.....', 'kosk....', '.koskk..', '..kooosk', '...kssok', '....kook', '.....kk.', '........'], pal: { o: '#7a9a3a', s: '#c8b060' } },
  luska_trzcinowa: { rys: ['..kkkk..', '.kooook.', 'kossooo.', 'koooosok', 'kosooook', '.kooook.', '..kkkk..', '........'], pal: { o: '#5a7040', s: '#a8b870' } },
  skorupa_kraba: { rys: ['.k....k.', 'kok..kok', '.kkkkkk.', 'kooooook', 'kossooso', '.kooook.', 'k.k..k.k', '........'], pal: { o: '#c8502a', s: '#f08a5a' } },
  szronowy_krysztal: { rys: ['...kk...', '..kook..', '.kosook.', '.koosok.', '.kosook.', '..kook..', '...kk...', '........'], pal: { o: '#a8d8f0', s: '#ffffff' } },
  zarowy_tryb: { rys: ['..k..k..', '.kmmmmk.', 'kmmoommk', '.mossom.', '.mossom.', 'kmmoommk', '.kmmmmk.', '..k..k..'], pal: { k: '#2a2226', m: '#c8922a', o: '#7a4a1a', s: '#ff8a30' } },
  lont: { rys: ['......y.', '.....kok', '....kok.', '...kok..', 'kkkok...', 'kssk....', 'kssk....', '.kk.....'], pal: { o: '#8a6a3a', s: '#c0302a', y: '#ffd060' } },
  luska_naboju: { rys: ['........', '...kk...', '..kook..', '..kosk..', '..kosk..', '..kosk..', '.kkkkkk.', '........'], pal: { o: '#c8922a', s: '#f0d070' } },
  parowa_ostroga: { rys: ['.k...k..', '..kok...', '.kosokk.', '..kokook', '.k.ko.ok', '....k.ok', '.....kok', '......k.'], pal: { o: '#c8922a', s: '#e8e0d0' } },
  luska_kajmana: { rys: ['........', '.kkkkkk.', 'kosososk', 'ksosoook', 'kosososk', '.ksooosk', '..kkkk..', '........'], pal: { o: '#4a7a3a', s: '#8ab05a' } },
  zab_kajmana: { rys: ['........', '..kkkk..', '.koooosk', '.kooosk.', '..kosk..', '..kok...', '...k....', '........'], pal: { o: '#f0e8d0', s: '#c8b890' } },
  zloty_kiel_kajmana: { rys: ['.kkkkkk.', 'kyyyyysk', '.kyyysk.', '.kyyysk.', '..kysk..', '..kysk..', '...kk...', '........'], pal: { y: '#f0c040', s: '#a87a20' } },
  ruda_zelaza: { rys: ['...kkk..','..khhok.','.khsook.','kksoosok','khsohssk','kssoosdk','.kdddkk.','..kkk...'], pal: { h: '#eef3ed', s: '#97a1ae', d: '#49536a', o: '#aa603a' } },
  miedz: { rys: ['..kkk...', '.khhokk.', 'khoohhok','koodoook','.kshodk.', '.koodsk.', '..kkdk..','....k...'], pal: { h: '#ffe2a1', o: '#ea8f47', d: '#9e482b', s: '#51ab93' } },
  wegiel: { rys: ['........','..kkk...', '.khsdkk.', 'kssddhsk','kdddssdk','kdsddddk','.kkddkk.','...kk...'], pal: { h: '#adb9cc', s: '#50566e', d: '#29283a' } },
  zarzacy_wegielek: { rys: ['........', '..kkkk..', '.kossok.', 'ksyysook', 'kosyyosk', '.kossok.', '..kkkk..', '........'], pal: { o: '#2a2226', s: '#e05a20', y: '#ffd060' } },
  galazka_borowego: { rys: ['.....kk.', '....kssk', '.kk.kook', 'kssk.ko.', 'koook.k.', '.kkook..', '...kok..', '..kk....'], pal: { o: '#6a4a2a', s: '#5a9a3a' } },
  plotno_baby_wodnej: { rys: ['kkkkkkkk', 'koooooko', 'kossoook', 'kooossok', 'kosoooso', 'koooooko', '.k.k.k.k', '........'], pal: { o: '#d8e4e8', s: '#6a9ab0' } },
  sierp_poludnicy: { rys: ['..kkkk..', '.kooook.', 'ko....ok', 'k......k', '.......k', '......kk', '.....ks.', '....ks..'], pal: { o: '#d8d8d0', s: '#8a6a3a' } },
  oko_licha: { rys: ['........', '..kkkk..', '.kooook.', 'koossook', 'kosyysok', '.kooook.', '..kkkk..', '........'], pal: { o: '#f0e8d8', s: '#6a2a2a', y: '#101010' } },
  szczypce: { rys: ['kk...kk.', 'kok.kok.', 'kook.ook', '.kook.ok', '..kooook', '...kook.', '...kok..', '....k...'], pal: { o: '#c8803a' } },
};

function drawTrophies(scene: Phaser.Scene) {
  for (const [id, d] of Object.entries(TROFEA_RYS)) {
    const { tex, ctx } = canvasTexture(scene, `goods-${id}`, 8, 8);
    d.rys.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') px(ctx, x, y, 1, 1, c === 'k' ? OUTLINE : d.pal[c] ?? '#ff00ff'); }));
    tex.refresh();
  }
}

/** A wolf fang (placeholder): a curved ivory tooth with the outline. */
function drawFang(scene: Phaser.Scene) {
  const { tex, ctx } = canvasTexture(scene, 'goods-kiel', 8, 8);
  ctx.fillStyle = OUTLINE;
  ctx.beginPath();
  ctx.moveTo(1, 1); ctx.quadraticCurveTo(7, 1, 6, 8); ctx.quadraticCurveTo(4, 4, 1, 3.5);
  ctx.fill();
  ctx.fillStyle = '#efe4c4';
  ctx.beginPath();
  ctx.moveTo(1.8, 1.9); ctx.quadraticCurveTo(6, 2, 5.5, 6.3); ctx.quadraticCurveTo(3.8, 3.8, 1.8, 2.8);
  ctx.fill();
  px(ctx, 2, 2, 2, 1, '#fffaf0');
  px(ctx, 5, 4, 1, 1, '#b8a678');
  tex.refresh();
}

/** A dragon scale (placeholder): a green-gold teardrop with a light edge. */
function drawScale(scene: Phaser.Scene) {
  const { tex, ctx } = canvasTexture(scene, 'goods-luska', 8, 8);
  ctx.fillStyle = OUTLINE;
  ctx.beginPath();
  ctx.moveTo(4, 0); ctx.quadraticCurveTo(8.5, 5, 4, 8); ctx.quadraticCurveTo(-0.5, 5, 4, 0);
  ctx.fill();
  ctx.fillStyle = '#5a9a4a';
  ctx.beginPath();
  ctx.moveTo(4, 1.3); ctx.quadraticCurveTo(7, 5, 4, 6.8); ctx.quadraticCurveTo(1, 5, 4, 1.3);
  ctx.fill();
  px(ctx, 3, 2, 1, 3, '#c8e08a');
  px(ctx, 5, 4, 1, 2, '#3a6a32');
  tex.refresh();
}

function drawFruitItem(scene: Phaser.Scene, key: string, color: string, light: string, grape = false) {
  const { tex, ctx } = canvasTexture(scene, key, 8, 8);
  if (grape) {
    for (const [x, y] of [[1, 1], [4, 1], [2, 3], [5, 3], [3, 5]]) {
      px(ctx, x - 1, y - 1, 4, 4, OUTLINE);
      px(ctx, x, y, 2, 2, color);
    }
    px(ctx, 1, 1, 1, 1, light);
  } else {
    ctx.fillStyle = OUTLINE;
    ctx.beginPath();
    ctx.arc(4, 4.5, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(4, 4.5, 2.5, 0, Math.PI * 2);
    ctx.fill();
    px(ctx, 3, 3, 1, 1, light);
    px(ctx, 4, 0, 1, 2, '#6b4423');
  }
  tex.refresh();
}

/** The dragon (facing left, wings up 'f0' and down 'f1') and a big "!" over a head. */
function drawDragon(scene: Phaser.Scene) {
  const W = 40, H = 30;
  const { tex, ctx } = canvasTexture(scene, TEX.dragon, W * 2, H);
  for (let f = 0; f < 2; f++) {
    const o = f * W;
    const body = '#3f9a4a', light = '#6fd06a', belly = '#e8d27a';
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(o + 21, 27, 13, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // wing
    if (f === 0) {
      px(ctx, o + 16, 1, 16, 12, OUTLINE);
      px(ctx, o + 17, 2, 14, 10, '#2f7a3a');
      px(ctx, o + 20, 2, 1, 10, OUTLINE);
      px(ctx, o + 25, 2, 1, 10, OUTLINE);
    } else {
      px(ctx, o + 16, 11, 18, 7, OUTLINE);
      px(ctx, o + 17, 12, 16, 5, '#2f7a3a');
    }
    // tail
    px(ctx, o + 29, 17, 10, 4, OUTLINE);
    px(ctx, o + 30, 18, 8, 2, body);
    px(ctx, o + 36, 15, 3, 3, OUTLINE);
    // body
    px(ctx, o + 13, 13, 18, 11, OUTLINE);
    px(ctx, o + 14, 14, 16, 9, body);
    px(ctx, o + 15, 19, 13, 4, belly);
    px(ctx, o + 15, 14, 8, 2, light);
    // neck and head
    px(ctx, o + 8, 9, 8, 8, OUTLINE);
    px(ctx, o + 9, 10, 6, 6, body);
    px(ctx, o + 1, 6, 11, 8, OUTLINE);
    px(ctx, o + 2, 7, 9, 6, body);
    px(ctx, o + 2, 11, 4, 2, belly);
    px(ctx, o + 5, 8, 2, 2, '#fff3a0');
    px(ctx, o + 6, 8, 1, 1, OUTLINE);
    px(ctx, o + 8, 4, 2, 3, OUTLINE); // horn
    px(ctx, o + 2, 12, 1, 1, OUTLINE); // nostril
    // legs
    px(ctx, o + 15, 23, 4, 4, OUTLINE);
    px(ctx, o + 25, 23, 4, 4, OUTLINE);
    px(ctx, o + 16, 23, 2, 3, body);
    px(ctx, o + 26, 23, 2, 3, body);
    tex.add(`f${f}`, 0, o, 0, W, H);
  }
  tex.refresh();
  // Its shadow seen from above: body, neck and head pointing right (the way
  // it flies), a long tail, wings spread ('f0') and half folded ('f1').
  {
    const S = 48;
    const sh = canvasTexture(scene, TEX.dragonShadow, S * 2, S);
    const c = sh.ctx;
    for (let f = 0; f < 2; f++) {
      const o = f * S;
      c.fillStyle = '#000000';
      const poly = (pts: number[]) => {
        c.beginPath();
        c.moveTo(o + pts[0], pts[1]);
        for (let i = 2; i < pts.length; i += 2) c.lineTo(o + pts[i], pts[i + 1]);
        c.closePath();
        c.fill();
      };
      c.beginPath();
      c.ellipse(o + 24, 24, 11, 4.5, 0, 0, Math.PI * 2); // body
      c.fill();
      poly([33, 22, 40, 22.5, 40, 25.5, 33, 26]); // neck
      c.beginPath();
      c.ellipse(o + 42, 24, 4, 3, 0, 0, Math.PI * 2); // head
      c.fill();
      poly([45, 22.5, 48, 24, 45, 25.5]); // snout
      poly([14, 22, 2, 23, 0, 24, 2, 25, 14, 26]); // tail
      poly([0, 24, -2, 21, -2, 27]); // tail tip
      const span = f === 0 ? 22 : 13;
      // Wings: from the shoulders, swept back, with a jagged trailing edge.
      poly([30, 21, 24, 24 - span, 20, 24 - span + 3, 17, 24 - span * 0.55, 14, 24 - span * 0.35, 18, 21]);
      poly([30, 27, 24, 24 + span, 20, 24 + span - 3, 17, 24 + span * 0.55, 14, 24 + span * 0.35, 18, 27]);
      sh.tex.add(`f${f}`, 0, o, 0, S, S);
    }
    sh.tex.refresh();
  }
  // A speech bubble with three dots (over characters who have something to say).
  {
    const b = canvasTexture(scene, TEX.talkBubble, 12, 10);
    px(b.ctx, 1, 0, 10, 1, OUTLINE); px(b.ctx, 0, 1, 12, 5, OUTLINE); px(b.ctx, 1, 6, 10, 1, OUTLINE);
    px(b.ctx, 1, 1, 10, 5, '#ffffff');
    px(b.ctx, 3, 7, 3, 1, OUTLINE); px(b.ctx, 3, 8, 2, 1, OUTLINE); px(b.ctx, 3, 9, 1, 1, OUTLINE); // tail
    px(b.ctx, 4, 6, 1, 1, '#ffffff');
    for (const x of [3, 6, 9]) px(b.ctx, x - 1, 3, 2, 2, '#3b5dc9');
    b.tex.refresh();
  }
  const ex = canvasTexture(scene, TEX.exclaim, 8, 14);
  px(ex.ctx, 1, 0, 6, 14, OUTLINE);
  px(ex.ctx, 2, 1, 4, 8, '#f7c531');
  px(ex.ctx, 2, 10, 4, 3, '#f7c531');
  ex.tex.refresh();
}

/** A red toadstool-like bolete (to pick up) and a log of wood. */
function drawForestItems(scene: Phaser.Scene) {
  {
    const { tex, ctx } = canvasTexture(scene, TEX.mushroom, 8, 8);
    px(ctx, 1, 1, 6, 4, OUTLINE);
    px(ctx, 0, 2, 8, 2, OUTLINE);
    px(ctx, 1, 2, 6, 2, '#a0522d');
    px(ctx, 2, 1, 4, 1, '#c8743f');
    px(ctx, 2, 2, 1, 1, '#e8a060');
    px(ctx, 2, 4, 4, 4, OUTLINE);
    px(ctx, 3, 4, 2, 3, '#f3e2c0');
    tex.refresh();
  }
  {
    const { tex, ctx } = canvasTexture(scene, TEX.log, 10, 6);
    px(ctx, 0, 0, 10, 6, OUTLINE);
    px(ctx, 1, 1, 7, 4, '#8a5a2b');
    px(ctx, 1, 2, 7, 1, '#6b4423');
    px(ctx, 8, 1, 1, 4, '#e8c890');
    px(ctx, 8, 2, 1, 2, '#c8a060');
    tex.refresh();
  }
  {
    // A pine to cut down: 'full' and a 'stump'.
    const W = 16, H = 26;
    const { tex, ctx } = canvasTexture(scene, TEX.pine, W * 2, H);
    for (let f = 0; f < 2; f++) {
      const ox = f * W;
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.ellipse(ox + 8, 24, 5, 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
      if (f === 0) {
        px(ctx, ox + 6, 18, 4, 6, OUTLINE);
        px(ctx, ox + 7, 18, 2, 5, '#6b4423');
        for (const [y, w] of [[1, 4], [5, 8], [9, 12], [13, 14]]) {
          px(ctx, ox + 8 - w / 2 - 1, y, w + 2, 6, OUTLINE);
          px(ctx, ox + 8 - w / 2, y + 1, w, 4, '#2a6a3a');
          px(ctx, ox + 8 - w / 2, y + 1, w / 2, 1, '#3f8f4f');
        }
      } else {
        px(ctx, ox + 5, 20, 6, 4, OUTLINE);
        px(ctx, ox + 6, 21, 4, 2, '#8a5a2b');
        px(ctx, ox + 6, 20, 4, 1, '#e8c890');
      }
      tex.add(f === 0 ? 'full' : 'stump', 0, ox, 0, W, H);
    }
    tex.refresh();
  }
}

// Projectiles (pointing right, rotated in flight) and training stations.
function drawCombatExtras(scene: Phaser.Scene) {
  {
    // A slim arrow in the chibi mock-up's pixels (owner, 28 Nov 2026: „za duża, zbyt wolna”): white fletching, a
    // one-pixel shaft and a steel tip. Shown at scale ½ (GameScene.fireShot), so 4 map px long – a third of the hero.
    const { tex, ctx } = canvasTexture(scene, TEX.arrowShot, 8, 3);
    px(ctx, 0, 0, 1, 1, '#ffffff');
    px(ctx, 0, 2, 1, 1, '#ffffff');
    px(ctx, 1, 0, 1, 1, '#e8e2d2');
    px(ctx, 1, 2, 1, 1, '#e8e2d2');
    px(ctx, 0, 1, 6, 1, '#6e4124');
    px(ctx, 6, 1, 1, 1, '#d9e2ea');
    px(ctx, 7, 1, 1, 1, '#ffffff');
    tex.refresh();
  }
  {
    // Kula ognia from the chibi mock-up: a red rim, an orange body, a gold core and a white-hot heart (11×11 at ½ px).
    const { tex, ctx } = canvasTexture(scene, TEX.fireball, 11, 11);
    const kolko = (r: number, c: string) => { for (let y = 0; y < 11; y++) for (let x = 0; x < 11; x++) if (Math.hypot(x - 5, y - 5) <= r) px(ctx, x, y, 1, 1, c); };
    kolko(5.2, '#1e1a24'); kolko(4.4, '#d4401c'); kolko(3.4, '#ff8a1f'); kolko(2.1, '#ffd34a');
    px(ctx, 4, 4, 2, 2, '#fff7c2'); px(ctx, 3, 3, 1, 1, '#fff7c2');
    tex.refresh();
  }
  {
    const { tex, ctx } = canvasTexture(scene, TEX.magicShot, 10, 10);
    const g = ctx.createRadialGradient(5, 5, 0, 5, 5, 5);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.4, '#9be7ff');
    g.addColorStop(1, 'rgba(90,120,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 10, 10);
    tex.refresh();
  }
  {
    // Straw training dummy on a pole.
    const { tex, ctx } = canvasTexture(scene, TEX.dummy, 14, 20);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(3, 18, 8, 2);
    px(ctx, 6, 10, 2, 9, OUTLINE);
    px(ctx, 1, 7, 12, 3, OUTLINE);
    px(ctx, 2, 8, 10, 1, '#c9a14a');
    px(ctx, 3, 5, 8, 8, OUTLINE);
    px(ctx, 4, 6, 6, 6, '#e0bd5c');
    px(ctx, 4, 0, 6, 6, OUTLINE);
    px(ctx, 5, 1, 4, 4, '#e8cc7a');
    px(ctx, 6, 2, 1, 1, OUTLINE);
    px(ctx, 8, 2, 1, 1, OUTLINE);
    px(ctx, 4, 9, 6, 1, '#a33d3d');
    tex.refresh();
  }
  {
    // Archery target on a stand.
    const { tex, ctx } = canvasTexture(scene, TEX.target, 16, 20);
    px(ctx, 3, 12, 2, 8, OUTLINE);
    px(ctx, 11, 12, 2, 8, OUTLINE);
    for (const [r, c] of [[8, OUTLINE], [7, '#ffffff'], [5, '#e43b44'], [3, '#ffffff'], [1.5, '#e43b44']] as const) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(8, 8, r, 0, Math.PI * 2);
      ctx.fill();
    }
    tex.refresh();
  }
  {
    // Magic practice crystal on a stone.
    const { tex, ctx } = canvasTexture(scene, TEX.crystal, 14, 20);
    px(ctx, 2, 15, 10, 5, OUTLINE);
    px(ctx, 3, 16, 8, 3, '#8b8f9a');
    ctx.fillStyle = OUTLINE;
    ctx.beginPath();
    ctx.moveTo(7, 0);
    ctx.lineTo(12, 7);
    ctx.lineTo(7, 16);
    ctx.lineTo(2, 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5fc8ff';
    ctx.beginPath();
    ctx.moveTo(7, 2);
    ctx.lineTo(10.5, 7);
    ctx.lineTo(7, 14);
    ctx.lineTo(3.5, 7);
    ctx.closePath();
    ctx.fill();
    px(ctx, 5, 5, 2, 3, '#d8f3ff');
    tex.refresh();
  }
  drawSign(scene, TEX.signBank, '#b8902a', '#f0cc5a', (p) => {
    // A gold coin.
    p(4, 3, 6, 8, '#1e1a24');
    p(3, 4, 8, 6, '#1e1a24');
    p(4, 4, 6, 6, '#f7c531');
    p(5, 5, 1, 4, '#fff3a0');
    p(7, 5, 1, 4, '#b8902a');
  });
  drawSign(scene, TEX.signHotel, '#8a3a6a', '#c86aa0', (p) => {
    // A bed with a pillow.
    p(2, 5, 1, 6, '#fff6e0');
    p(3, 6, 3, 2, '#ffffff');
    p(3, 8, 8, 2, '#e07a66');
    p(11, 7, 1, 4, '#fff6e0');
  });
  drawSign(scene, TEX.signAlchemist, '#3f8f7a', '#6fc9b0', (p) => {
    // A round flask with a green potion.
    p(6, 2, 2, 3, '#e8eaf0');
    p(4, 5, 6, 6, '#1e1a24');
    p(5, 6, 4, 4, '#7be07b');
    p(5, 6, 1, 1, '#d8ffd8');
  });
  drawSign(scene, TEX.signGear, '#c8702a', '#f0a060', (p) => {
    // A small tent.
    p(6, 3, 2, 1, '#1e1a24');
    p(5, 4, 4, 2, '#3fa34d');
    p(4, 6, 6, 2, '#3fa34d');
    p(3, 8, 8, 2, '#2f8a3d');
    p(6, 7, 2, 3, '#1e1a24');
  });
  drawTent(scene);
  drawQuestItem(scene);
  drawSignpost(scene);
  drawPeak(scene, TEX.peak, FLAGA_NIEZNANA);
  drawMapIcon(scene);
  drawSign(scene, TEX.signLibrary, '#2f8a6a', '#5fc09a', (p) => {
    p(3, 3, 2, 7, '#fff6e0');
    p(5, 4, 2, 6, '#f7c531');
    p(7, 3, 2, 7, '#e07a66');
    p(9, 5, 2, 5, '#9be7ff');
  });
}

/** Textures replaced by the artist's pictures (drawn 3× bigger): shown at this scale. */
const ART_SCALE = new Map<string, number>([['item-chrust', 1 / 8]]);
/** How much to shrink a sprite of this texture (1/3 for the artist's big pictures, else 1). */
/** Vegetables from the fields that have no drawn icon: the artist's ripe plant (public/uprawy), NEAREST, half size. */
export const CROP_ICONS = ['ziemniak', 'kapusta', 'burak', 'dynia'];
export function useCropIcons(scene: Phaser.Scene) {
  for (const v of CROP_ICONS) {
    const key = `uprawa-${v}`;
    if (!scene.textures.exists(key)) continue;
    scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
    ART_SCALE.set(key, 0.5);
  }
}

export function artScale(key: string) {
  return ART_SCALE.get(key) ?? 1;
}

/**
 * Puts the artist's picture (public/swiat/<file>.png, loaded in BootScene) in
 * place of a drawn texture, keeping its frame names (frames side by side);
 * sprites of it are shown at 1/3 (artScale) so it stays sharp.
 */
/** The artist's nature pictures (pack 04c) over the drawn trees, pine, mushroom and log. */
/** The hero's height in map px at full size: the artist's frame body (~56 of 64 px) × the people's scale 0.36. */
const WZROST_POSTACI_PX = 56 * 0.36;

export function useArtistArt(scene: Phaser.Scene) {
  useArtist(scene, TEX.treeApple, 'drzewo_jablon', ['full', 'bare']);
  useArtist(scene, TEX.treePlum, 'drzewo_sliwa', ['full', 'bare']);
  useArtist(scene, TEX.vine, 'winorosl', ['full', 'bare']);
  useArtist(scene, TEX.pine, 'sosna', ['full', 'stump']);
  useArtist(scene, TEX.mushroom, 'grzyb', null);
  useArtist(scene, TEX.log, 'kloda', null);
  useArtist(scene, TEX.signpost, 'drogowskaz', null);
  // The dog's rubber piggy (pack „smoki_swinka_dekoracje”): 16×16 at the world's 2 px per map px.
  useArtist(scene, TEX.piggy, 'swinka', null, 0.5);
  if (scene.textures.exists(TEX.piggy) && scene.textures.exists('swiat-swinka')) scene.textures.get(TEX.piggy).setFilter(Phaser.Textures.FilterMode.NEAREST);
  // Training stations (pack 07): the dummy stands as tall as a townsperson, the others in the same scale.
  // Their frames are lined up on the post in the ground (bug report 9: the artist drew the hit frames moved
  // sideways, so a hit dummy slid away; now only its top sways).
  // With the smaller people (SKALA_POSTACI) every station is sized against the hero's height (TRENING.wzgledemPostaci):
  // the dummy as tall as the hero, the target a bit lower, the crystal a bit taller.
  const wzrost = WZROST_POSTACI_PX * SKALA_POSTACI;
  const k = (f: string) => (SKALA_POSTACI < 1 ? (wzrost * (TRENING.wzgledemPostaci[f] ?? 1)) / (TRENING.sylwetka[f] ?? 100) : TRENING.wysokosc / 100);
  // Overhaul 09: in the world's pixel density (2 picture px per map px), hard edges, closed outline – like the carts.
  // With the smaller people that is also the characters' density (0.48 map px per art px), so the pixels match.
  const px = WYGLAD_09 ? 2 : 0;
  useArtist(scene, TEX.dummy, 'kukla_treningowa', ['0', '1', '2'], k('kukla_treningowa'), true, px);
  useArtist(scene, TEX.dummyFar, 'kukla_treningowa_druga', ['0', '1', '2'], k('kukla_treningowa_druga'), true, px);
  useArtist(scene, TEX.target, 'tarcza_strzelnicza', ['0', '1', '2'], k('tarcza_strzelnicza'), true, px);
  useArtist(scene, TEX.crystal, 'krysztal_magii', ['0', '1', '2'], k('krysztal_magii'), true, px);
  // Signboards over the places' doors (cut from the artist's board).
  const signs: [string, string][] = [[TEX.signShop, 'sklep'], [TEX.signSchool, 'szkola'], [TEX.signChurch, 'kosciol'], [TEX.signOffice, 'urzad'],
    [TEX.signHospital, 'szpital'], [TEX.signPolice, 'policja'], [TEX.signLibrary, 'biblioteka'], [TEX.signHotel, 'hotel'], [TEX.signBank, 'bank'],
    [TEX.signAlchemist, 'alchemik'], [TEX.signGear, 'sklep_sportowy'], [TEX.signCamp, 'kemping']];
  for (const [key, file] of signs) useArtist(scene, key, `szyld_${file}`, null, SZYLDY.szerokosc / 86);
}

/**
 * A sheet of `n` frames redrawn so every frame's foot (the middle of its lowest opaque rows) sits at the same
 * spot: frames get wider (1.6×) so a leaning top is never cut off.
 */
function baseAligned(img: HTMLImageElement, n: number): HTMLCanvasElement {
  const fw = Math.floor(img.width / n), H = img.height;
  const src = document.createElement('canvas');
  src.width = img.width;
  src.height = H;
  const g = src.getContext('2d')!;
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, img.width, H).data;
  const feet = Array.from({ length: n }, (_, f) => {
    let bottom = 0;
    for (let y = H - 1; y >= 0 && !bottom; y--)
      for (let x = f * fw; x < (f + 1) * fw; x++) if (d[(y * img.width + x) * 4 + 3] > 100) { bottom = y; break; }
    let sx = 0, cnt = 0;
    for (let y = Math.max(0, bottom - 8); y <= bottom; y++)
      for (let x = f * fw; x < (f + 1) * fw; x++) if (d[(y * img.width + x) * 4 + 3] > 100) { sx += x - f * fw; cnt++; }
    return { x: cnt ? sx / cnt : fw / 2, y: bottom };
  });
  const FW = Math.ceil(fw * 1.6);
  const out = document.createElement('canvas');
  out.width = FW * n;
  out.height = H + 4;
  const o = out.getContext('2d')!;
  const fy = Math.max(...feet.map((q) => q.y));
  feet.forEach((q, f) => o.drawImage(src, f * fw, 0, fw, H, f * FW + Math.round(FW / 2 - q.x), fy - q.y, fw, H));
  return out;
}

/**
 * The artist's picture lined up with the world (like docs/paczka-dla-artysty/8_wyrownanie/wyrownaj.py, the fix the
 * owner liked on the locomotive): shrunk with an area average to `k` of its size, every pixel replaced by the nearest
 * colour of the world palette (PALETA_SWIATA), alpha made hard, then a 1 px #1e1a24 outline around the silhouette.
 */
export function pixelate(src: HTMLCanvasElement, k: number): HTMLCanvasElement {
  const W = Math.max(1, Math.round(src.width * k)), H = Math.max(1, Math.round(src.height * k));
  const d = src.getContext('2d')!.getImageData(0, 0, src.width, src.height).data;
  const o = nowy(W + 2, H + 2);
  const sx = src.width / W, sy = src.height / H;
  const pal = PALETA_SWIATA.map((c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let r = 0, g = 0, b = 0, a = 0, n = 0;
    for (let v = Math.floor(y * sy); v < Math.min(src.height, Math.ceil((y + 1) * sy)); v++)
      for (let u = Math.floor(x * sx); u < Math.min(src.width, Math.ceil((x + 1) * sx)); u++) {
        const i = (v * src.width + u) * 4, al = d[i + 3] / 255;
        r += d[i] * al; g += d[i + 1] * al; b += d[i + 2] * al; a += al; n++;
      }
    if (a / n < 0.5) continue;
    r /= a; g /= a; b /= a;
    let best = pal[0], bd = Infinity;
    for (const q of pal) { const e = (q[0] - r) ** 2 + (q[1] - g) ** 2 + (q[2] - b) ** 2; if (e < bd) { bd = e; best = q; } }
    o.px[(y + 1) * o.w + x + 1] = rgb(best[0], best[1], best[2]);
  }
  // Outline around the silhouette (outside, 4 neighbours), as in wyrownaj.py – but only next to a light pixel:
  // where the artist's own dark outline is already the edge, one more ring made thin things (lamps) twice as
  // thick as the buildings' 1 px outline (owner 7.10.2026).
  const add: number[] = [];
  const light = (c: number) => { const [r, g, b] = skladowe(c); return r + g + b > 170; };
  for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) {
    if (o.px[y * o.w + x]) continue;
    const at = (i: number, j: number) => i >= 0 && j >= 0 && i < o.w && j < o.h && o.px[j * o.w + i] !== 0 && light(o.px[j * o.w + i]);
    if (at(x + 1, y) || at(x - 1, y) || at(x, y + 1) || at(x, y - 1)) add.push(y * o.w + x);
  }
  for (const i of add) o.px[i] = OBRYS;
  return doCanvas(o);
}

function useArtist(scene: Phaser.Scene, key: string, file: string, frames: string[] | null, scale = 1 / 3, onBase = false, pxPerMap = 0) {
  const src = `swiat-${file}`;
  if (!scene.textures.exists(src)) return;
  const img = scene.textures.get(src).getSourceImage() as HTMLImageElement;
  if (scene.textures.exists(key)) scene.textures.remove(key);
  if (frames && onBase && pxPerMap) {
    // Overhaul 09: chunky pixels at the world's density, shown with NEAREST.
    const c = pixelate(baseAligned(img, frames.length), scale * pxPerMap);
    const tex = scene.textures.addCanvas(key, c)!;
    const FW = c.width / frames.length;
    frames.forEach((f, i) => tex.add(f, 0, Math.round(i * FW), 0, Math.floor(FW), c.height));
    tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
    ART_SCALE.set(key, 1 / pxPerMap);
    return;
  }
  if (frames && onBase) {
    const c = baseAligned(img, frames.length);
    const tex = scene.textures.addCanvas(key, c)!;
    const FW = c.width / frames.length;
    frames.forEach((f, i) => tex.add(f, 0, i * FW, 0, FW, c.height));
    tex.setFilter(Phaser.Textures.FilterMode.LINEAR);
    ART_SCALE.set(key, scale);
    return;
  }
  const tex = scene.textures.addImage(key, img)!;
  if (frames) {
    const fw = img.width / frames.length;
    frames.forEach((f, i) => tex.add(f, 0, i * fw, 0, fw, img.height));
  }
  tex.setFilter(Phaser.Textures.FilterMode.LINEAR);
  ART_SCALE.set(key, scale);
}

export function createArt(scene: Phaser.Scene) {
  drawCombatExtras(scene);
  drawFruitTree(scene, TEX.treeApple, '#e43b44', '#ffb3b8');
  drawFruitTree(scene, TEX.treePlum, '#5b3a9a', '#a88be0');
  drawVine(scene);
  drawFruitItem(scene, TEX.fruitApple, '#e43b44', '#ffb3b8');
  drawForestItems(scene);
  drawDragon(scene);
  drawScale(scene);
  drawFang(scene);
  drawTrophies(scene);
  drawFruitItem(scene, TEX.fruitPlum, '#5b3a9a', '#a88be0');
  drawFruitItem(scene, TEX.fruitGrape, '#6a3f9a', '#b48be0', true);
  drawVeg(scene);
  drawSigns(scene);
  drawTablicaMiasta(scene);
  drawHome(scene);
  drawDog(scene);
  drawCart(scene);
  drawCoach(scene);
  drawMoreSigns(scene);
  drawHeroSheet(scene, TEX.bandit, BANDIT_OUTFIT);
  drawMarker(scene, TEX.marker, false);
  drawMarker(scene, TEX.markerDone, true);
  drawArrow(scene);
  drawTiles(scene);
  drawHeroSheet(scene);
  drawSlimeSheet(scene);
  drawSlash(scene);
  drawHeart(scene, TEX.heart, true);
  drawHeart(scene, TEX.heartBonus, true, '#3f9fe8', '#b8e2ff');
  drawStar(scene, TEX.star, 9);
  drawStar(scene, TEX.starHalf, 5);
  drawStar(scene, TEX.starEmpty, 0);
  drawHeart(scene, TEX.heartEmpty, false);
  drawHeart(scene, TEX.pickupHeart, true);
  drawHeart(scene, TEX.heartDuel, true, '#9a4ad8', '#d8b0ff');
  drawHeart(scene, TEX.heartDuelEmpty, false);
  drawCoin(scene);
  for (const k of [TEX.slime, TEX.dryad, TEX.zombie, TEX.skeleton, TEX.blob, TEX.bandit, TEX.dragon]) redOutline(scene, k);
}
