import type Phaser from 'phaser';
import type { Place } from './CityMap';
import { BRACKET, PLATE, paintBracket, emblemSheet, shopEmblem, type Emblem } from './emblematy';
import { miejsceNauki } from './nauka';

// A shared pixel stencil for the enamel sign and the heading (no dependency on emoji fonts).
const badges = {
  flask: ['....####....','.....##.....','.....##.....','.....##.....','....#..#....','...#....#...','..#..#...#..','..########..','.##########.','############','#.########.#','.##########.'],
  purse: ['...##..##...','...######...','....####....','..++++++++..','...######...','..###..###..','.###.##.###.','####.##.####','####.##.####','#####..#####','.##########.','..########..'],
  anvil: ['............','......#####.','.....#######','############','.###########','..##########','.....#####..','......###...','.....#####..','....#######.','...#########','............'],
  book: ['............','.###....###.','#####..#####','#####..#####','#####..#####','#####..#####','#####..#####','#####..#####','.####..####.','...######...','.....##.....','............'],
};
const colors = {
  flask: ['#124646','#43e1bd'], purse: ['#63263a','#ff7055'],
  anvil: ['#1e365d','#65beff'], book: ['#41255c','#df8fff'],
};
type Service = keyof typeof badges;
export type Badge = Service | Emblem;

function isEmblem(badge: Badge): badge is Emblem {
  return !Object.hasOwn(badges, badge);
}

export function serviceBadge(p: Place): Badge | undefined {
  if (miejsceNauki(p) || p.kind === 'school' || p.kind === 'university') return 'book';
  if (p.kind === 'alchemist') return 'flask';
  if (p.kind === 'workshop' || p.kind === 'gear') return 'anvil';
  if (p.kind === 'shop') return shopEmblem(p.name) ?? 'purse';
  if (p.kind === 'merchant' || p.kind === 'maker') return 'purse';
}

function enamel(c: CanvasRenderingContext2D, badge: Service, y: number, height: number) {
  const [base, trim] = colors[badge];
  c.fillStyle = '#211728';
  c.fillRect(6,y,20,height);
  c.fillStyle = base;
  c.fillRect(7,y+1,18,height-2);
  c.fillStyle = trim;
  c.fillRect(6,y,20,2);
  for (const x of [7,13,19]) c.fillRect(x,y+2,4,1);
  badges[badge].forEach((row,j) => {
    const top = y+3+Math.floor(j*(height-4)/12);
    const bottom = y+3+Math.floor((j+1)*(height-4)/12);
    for (let i=0;i<row.length;i++) if (row[i] !== '.') {
      c.fillStyle = row[i] === '+' ? trim : '#fff8cb';
      c.fillRect(10+i,top,1,bottom-top);
    }
  });
}

export function headerBadge(badge: Badge) {
  const canvas = document.createElement('canvas');
  const motif = isEmblem(badge);
  canvas.width = motif ? PLATE.w : 32;
  canvas.height = motif ? PLATE.h : 20;
  canvas.dataset.badge = badge;
  canvas.setAttribute('aria-hidden','true');
  canvas.style.cssText = 'display:inline-block;height:1.28em;vertical-align:middle;image-rendering:pixelated';
  const c = canvas.getContext('2d')!;
  if (motif) {
    canvas.style.width = '1.86em';
    c.drawImage(emblemSheet(badge),PLATE.w,PLATE.hooks,PLATE.w,PLATE.h,0,0,PLATE.w,PLATE.h);
  }
  else enamel(c,badge,1,18);
  return canvas;
}

/** Keep the old foot, flip axis and sorting geometry for both styles of post. */
export function shopBracket(scene: Phaser.Scene, arm: boolean, large: boolean) {
  const key = 'szyld-sklep-slup-' + (arm ? 'boczny' : 'prosty') + (large ? '-duzy' : '');
  if (scene.textures.exists(key)) return key;
  const {w,h,axis,foot} = BRACKET;
  const tex = scene.textures.createCanvas(key,2*w,h)!;
  paintBracket(tex.getContext(),arm,large);
  for (let i=0;i<2;i++) {
    tex.add(i,0,i*w,0,w,h)!.setTrim(arm ? 28 : 12,40,6-axis,39-foot,w,h);
  }
  tex.refresh();
  return key;
}

export function enamelBoard(scene: Phaser.Scene, badge: Badge, frames: boolean, source: string) {
  const key = 'szyld-' + badge + '-' + source;
  if (scene.textures.exists(key)) return key;
  const n = frames ? 3 : 1;
  const w = isEmblem(badge) ? PLATE.w : 32;
  const h = isEmblem(badge) ? PLATE.frame : 32;
  const sideW = 44, sideH = 26;
  const tex = scene.textures.createCanvas(key,isEmblem(badge) ? sideW*n : w*n,isEmblem(badge) ? h*2 : h)!;
  const c = tex.getContext();
  c.imageSmoothingEnabled = false;
  if (isEmblem(badge)) {
    c.drawImage(emblemSheet(badge),frames ? 0 : w,0,w*n,h,0,0,w*n,h);
    // The paint extends above the 32×32 hit frame. The old hook pivot and tap area stay fixed.
    // At 90° and 270° foreshortening acts horizontally. Use a shorter, wider cut in the same atlas.
    for (let i=0;i<n;i++) {
      tex.add(i,0,i*w,0,w,h)!.setTrim(32,32,(32-w)/2,-12,w,h);
      const sx = (frames ? i : 1)*w;
      c.drawImage(emblemSheet(badge),sx,0,w,PLATE.hooks,i*sideW,h,sideW,PLATE.hooks);
      c.drawImage(emblemSheet(badge),sx,PLATE.hooks,w,h-PLATE.hooks,i*sideW,h+PLATE.hooks,sideW,sideH);
      tex.add(i+3,0,i*sideW,h,sideW,PLATE.hooks+sideH)!.setTrim(32,32,(32-sideW)/2,-12,sideW,PLATE.hooks+sideH);
    }
    tex.refresh();
    return key;
  }
  const image = scene.textures.get(source).getSourceImage() as HTMLImageElement;
  for (let i=0;i<n;i++) {
    c.save();
    c.translate(i*32,0);
    if (frames) c.drawImage(image,32*i,0,32,32,0,0,32,32);
    else c.drawImage(image,4,8,24,21);
    for (const x of [11,19]) {
      c.fillStyle = '#211728';
      c.fillRect(x-1,7,4,5);
      c.fillStyle = '#ffdb76';
      c.fillRect(x,7,2,4);
    }
    enamel(c,badge,10,i===2 ? 15 : 17);
    c.restore();
    tex.add(i,0,i*32,0,32,32);
  }
  tex.refresh();
  return key;
}
