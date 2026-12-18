// Only complete shop names. Place.name is the POI label, not the building or its address.
const variants = {
  frog: ['żabka', 'zabka', 'żabka nano', 'zabka nano'],
  ladybird: ['biedronka'],
  daisy: ['stokrotka', 'stokrotka market', 'stokrotka express', 'stokrotka optima'],
  wave: ['lewiatan', 'polska sieć handlowa lewiatan'],
  dino: ['dino', 'dino polska'],
  pea: ['groszek', 'sklep groszek'],
  sun: ['lidl'],
  bird: ['auchan', 'auchan supermarket', 'moje auchan'],
  signpost: ['carrefour', 'carrefour market', 'carrefour express'],
  // Keep the accent in Bónus and distinguish Netto from Netto Marken-Discount.
  nose: ['bónus'],
  paw: ['netto', 'netto mit dem scottie'],
  tracks: ['don quijote', 'ドン・キホーテ', 'ドンキホーテ'],
};
export type Emblem = keyof typeof variants;
const names = new Map<string, Emblem>();
for (const key of Object.keys(variants) as Emblem[]) {
  for (const label of variants[key]) names.set(label, key);
}

export function shopEmblem(name: string | undefined) {
  return names.get((name ?? '').normalize('NFC').trim().toLowerCase().replace(/\s+/gu, ' '));
}

// Whole texels. White, ink and a three-tone relief shared by the small silhouettes.
const pigments: Record<string, string> = {
  p: '#ffa6bc', P: '#ffdeea', m: '#cd517b',
  k: '#1d1628', b: '#46314a', w: '#fffbd8', y: '#ffda54', o: '#e78432',
  r: '#ee3d37', R: '#ff8762', t: '#9b2135', g: '#adf456', G: '#d9ff83', f: '#60b947', F: '#37843b',
  a: '#57ddda', A: '#b7fff2', c: '#358cb9', l: '#b3c9df',
};

const signs: Record<Emblem, { enamel: string; pixels: string[] }> = {
  nose: { enamel: '#4c2445', pixels: [
    '................',
    '.....PPPPPP.....',
    '...PPppppppPP...',
    '..PppppppppppP..',
    '.PppkkppppkkppP.',
    '.pppkkppppkkppp.',
    '.pppkkppppkkppp.',
    '.pppkkppppkkppp.',
    '..pppppppppppp..',
    '...mmmmmmmmmm...',
    '.....mmmmmm.....',
    '................',
  ] },
  paw: { enamel: '#ffbb4e', pixels: [
    '....kk....kk....',
    '...kkkk..kkkk...',
    '...kkkk..kkkk...',
    'kk..kk....kk..kk',
    'kkk..........kkk',
    'kkk...kkkk...kkk',
    '.k...kkkkkk...k.',
    '....kkkkkkkk....',
    '...kkkkkkkkkk...',
    '..kkkkkkkkkkkk..',
    '..kkkkkkkkkkkk..',
    '...kkk....kkk...',
  ] },
  tracks: { enamel: '#163e56', pixels: [
    '........w..w..w.',
    '........wwwwwww.',
    '.........wwwww..',
    '..........www...',
    '...........w....',
    '.w..w..w........',
    '.wwwwwww..yy....',
    '..wwwww..oyyy...',
    '...www....oo....',
    '....w...........',
    '................',
    '................',
  ] },
  frog: { enamel: '#155335', pixels: [
    '..GGGG....GGGG..',
    '.Gggggg..Gggggg.',
    '.Ggwkgg..ggwkgg.',
    '.Ggkkgg..ggkkgg.',
    '.ggkkggggggkkgg.',
    '.gggggggggggggg.',
    '.gggggggggggggg.',
    '.ggbggggggggbgg.',
    '.fggbbbbbbbbggf.',
    '..fggggggggggf..',
    '...GGGGGGGGGG...',
    '...gggggggggg...',
  ] },
  ladybird: { enamel: '#d52e2a', pixels: [
    '..kk........kk..',
    '.kkkk......kkkk.',
    '.kkkk......kkkk.',
    '..kk........kk..',
    '.......kk.......',
    '......kkkk......',
    '......kkkk......',
    '.......kk.......',
    '..kk........kk..',
    '.kkkk......kkkk.',
    '.kkkk......kkkk.',
    '..kk........kk..',
  ] },
  daisy: { enamel: '#254940', pixels: [
    '.......ww.......',
    '...ww.wwww.ww...',
    '..wwww.ww.wwww..',
    '...wwwwllwwww...',
    '.....wyyyyw.....',
    '.wwwlyywwyylwww.',
    '.wwwlyyyyoolwww.',
    '.....woooow.....',
    '...wwwwllwwww...',
    '..wwww.ww.wwww..',
    '...ll.wwww.ll...',
    '.......ll.......',
  ] },
  wave: { enamel: '#113c60', pixels: [
    '.........wwww...',
    '.......wwwwwww..',
    '......wwaaaaaww.',
    '.....wwaaaa..aw.',
    '....wwaaa.......',
    '....waaaa.......',
    '...wwaaaa.......',
    '..wwaaaaca......',
    '.wwaaaacccc...ww',
    'wwaaaaaaccccwwwa',
    'aaaaaaaccccaaaa.',
    '.cccccccccccc...',
  ] },
  dino: { enamel: '#4d2840', pixels: [
    '.......GGGGGGG..',
    '....y.Ggggggggg.',
    '...oyyggkkgggggg',
    '.....gggkkgggggg',
    '..yy.ggggggggggg',
    '...yggggggg.....',
    '....ggggggggggg.',
    '.oyyggggffffff..',
    '...gggggyy......',
    '..ggggggyy......',
    '.gggggggyy......',
    '.fffffffoo......',
  ] },
  pea: { enamel: '#133e42', pixels: [
    '......GGGG......',
    '....GGGGGggg....',
    '...GGwwgggggg...',
    '..GGwwgggggggg..',
    '..Ggwggggggggg..',
    '..Gggggggggggf..',
    '..gggggggggggf..',
    '..ggggggggggff..',
    '..fgggggggggff..',
    '...fgggggggff...',
    '....fffffffF....',
    '......FFFF......',
  ] },
  sun: { enamel: '#16467c', pixels: [
    '.......yy.......',
    '..yy...yy...yy..',
    '...y........y...',
    '......yyyy......',
    '.....ywwyyy.....',
    'yyy..ywyoyy..yyy',
    'yyy..yyyyyy..yyy',
    '.....oyyyyo.....',
    '......oooo......',
    '...y........y...',
    '..yy...yy...yy..',
    '.......yy.......',
  ] },
  bird: { enamel: '#ffedb5', pixels: [
    '...r..r.........',
    '...rr.rrrr......',
    '..Rrrrrrrrr.....',
    '.Rrrrrrwkkrr....',
    '.Rrrrrrwkkrr....',
    '.rrrrrrrrrrkooo.',
    '.rrrrrrrrrrkoooo',
    '.rrrtrrrrrr.....',
    '.rrrtttrrr......',
    '.rrrttttt.......',
    '.rrrttt.........',
    '.tttt...........',
  ] },
  signpost: { enamel: '#124149', pixels: [
    '..........w.....',
    '..........www...',
    '..wwwwwwwwwwww..',
    '..wwwwwwwwwwwww.',
    '..........www...',
    '..........w.....',
    '.....R..........',
    '...RRR..........',
    '.rrrrrrrrrrrrr..',
    '..rrrrrrrrrrrr..',
    '...rrr..........',
    '.....r..........',
  ] },
};

// Camera compresses the vertical axis to 80%. Paint the plaque and glyph taller in world space.
export const PLATE = { w: 36, h: 31, hooks: 6, frame: 38 } as const;
const sheets = new Map<Emblem, HTMLCanvasElement>();
function pen(c: CanvasRenderingContext2D) {
  return (color: string, x: number, y: number, w = 1, h = 1) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
}
const ink = '#241929', brass = '#da9142', gold = '#ffdb71', glint = '#fff6b0';
const iron = '#43313a', edge = '#8b6550', bronze = '#87402a';

export function emblemSheet(key: Emblem) {
  const cached = sheets.get(key);
  if (cached) return cached;
  const { enamel, pixels } = signs[key];
  const canvas = document.createElement('canvas');
  canvas.width = PLATE.w * 3;
  canvas.height = PLATE.frame;
  const c = canvas.getContext('2d')!, rect = pen(c);
  for (const pose of [0, 1, 2]) {
    const height = PLATE.h + 1 - pose;
    const top = PLATE.hooks, bottom = top + height;
    for (const x of [6, 28]) {
      rect(ink,x-1,0,4,10);
      rect(brass,x,1,2,8);
      rect(glint,x,1,1,6);
      rect(gold,x,5,2);
    }
    const bevel = (color: string, d: number) => {
      const w = PLATE.w - 2*d, h = height - 2*d;
      rect(color,d+3,top+d,w-6,h);
      rect(color,d,top+d+3,w,h-6);
      rect(color,d+1,top+d+1,w-2,h-2);
    };
    bevel(ink,0);
    bevel(bronze,1);
    bevel(gold,2);
    bevel(enamel,3);
    rect(glint,4,top+1,22);
    rect(glint,1,top+4,1,11);
    rect('#ffffff30',5,top+3,20);
    rect('#ffffff18',4,top+4,8);
    rect('#170f2933',4,bottom-4,28);
    rect(brass,5,bottom-3,26);
    rect(glint,23,bottom-3,6);
    for (const x of [4,30]) {
      rect(bronze,x,top+15,2,2);
      rect(gold,x,top+14,2,2);
      rect(glint,x,top+14);
    }
    // Consistent pixel rows across the three poses, including the smile.
    const glyphH = height - 10;
    pixels.forEach((row,j)=>{
      const y = Math.round(j*glyphH/12);
      for (let i=0;i<row.length;i++) if (row[i]!=='.') {
        const x = Math.round(i*1.5);
        rect(pigments[row[i]],6+x,top+5+y,Math.round((i+1)*1.5)-x,Math.round((j+1)*glyphH/12)-y);
      }
    });
    c.translate(PLATE.w,0);
  }
  sheets.set(key,canvas);
  return canvas;
}

// Day and night share a fluted cast-iron shaft, a brass collar and a glass lantern.
// Positions are relative to the foot. The bracket mirrors with the shop's existing arm.
export const BRACKET = { w: 58, h: 66, axis: 22, foot: 65 } as const;
export function paintBracket(c: CanvasRenderingContext2D, arm: boolean, large: boolean) {
  const rect = pen(c);
  const x = arm ? 12 : 0;
  const y = (arm ? -21 : -26) - (large ? 20 : 1);
  const stem = large && arm ? -12 : 0;
  for (const night of [false,true]) {
    c.save();
    c.translate(BRACKET.axis+(night ? BRACKET.w : 0),BRACKET.foot);
    const shaft = (cx: number, top: number, height: number) => {
      rect(ink,cx-2,top,5,height);
      rect(iron,cx-1,top,3,height);
      rect(edge,cx-1,top,1,height);
    };
    if (stem) {
      // Forged offset so the enamel hangs clear of the iron, with the original socket under it.
      shaft(stem,y, -y-10);
      for (let i=0;i<7;i++) shaft(stem+2*i,-13+i,5);
      rect(ink,-3,-9,7,3);
      rect(brass,-2,-8,5);
      rect(ink,stem-3,y-3,8,7);
      rect(brass,stem-2,y-2,5,4);
      rect(gold,stem-1,y-2,2,2);
      for (const ring of [y+5,-16]) {
        rect(ink,stem-3,ring,7,3);
        rect(brass,stem-2,ring+1,5);
        rect(gold,stem-2,ring+1,2);
      }
    } else shaft(0,y,-y);
    // Bell-shaped plinth, top lip and two rivets.
    rect(ink,-3,-7,7,6);
    rect(iron,-2,-6,5,5);
    rect(ink,-5,-3,11,4);
    rect(edge,-4,-2,9);
    rect(brass,-2,-6,5);
    rect(gold,-2,-6,2);
    rect(gold,-3,-1);
    rect(brass,3,-1);
    if (!large) {
      // The unbranded purse hangs lower on the original short hooks.
      rect(ink,-2,-33,5,34+y);
      rect(iron,-1,-33,3,34+y);
      rect(edge,-1,-33,1,34+y);
    }
    const half = large ? 20 : 13;
    const left = stem || x-half;
    rect(ink,left,y-2,x+half-left+1,4);
    if (stem) {
      rect(edge,left+1,y-1,8);
      rect(brass,left+1,y,8);
    }
    rect(edge,x-half+1,y-1,2*half-1);
    rect(brass,x-half+1,y,2*half-1);
    rect(gold,x-half+3,y,6);
    for(const end of [left,x+half]) {
      rect(ink,end-1,y-3,3,6);
      rect(brass,end,y-2,1,4);
      rect(glint,end,y-2);
    }
    // Curved brace and a tiny pin under the arm.
    if (large) for (let i=0;i<7;i++) {
      const px = (arm ? 1 : 0)+i*2;
      rect(ink,px,y-7+Math.floor(i*i/8),3,3);
      rect(edge,px,y-7+Math.floor(i*i/8),2);
      if (!arm) rect(ink,-px-2,y-7+Math.floor(i*i/8),3,3);
    }
    const ly = large ? y-7 : -34;
    // Small copper roof, glass, corner posts, brass foot. No extra light source.
    rect(ink,-1,ly-8,3,4);
    rect(gold,0,ly-7);
    rect(ink,-3,ly-5,7,11);
    rect(ink,-4,ly-4,9,9);
    rect(ink,-5,ly-4,11,2);
    rect(bronze,-3,ly-4,7,2);
    rect(brass,-2,ly-4,4);
    rect(gold,-2,ly-3,2);
    rect(night ? '#ffa533' : '#c38147',-3,ly-2,7,6);
    rect(night ? '#fff29b' : '#ffe3a3',-2,ly-2,5,5);
    rect(night ? '#ffffe6' : '#fffad4',-2,ly-2,2,4);
    rect(bronze,1,ly-2,1,6);
    rect(brass,-2,ly+5,5);
    rect(glint,-2,ly+5,2);
    c.restore();
  }
}
