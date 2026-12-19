import { rotate } from './obrot';

type Axis = { dx: number; dy: number };
export const ROZMIAR_DOMU = 64;

/** The road is an axis, so reversing the digitisation of a way must leave the sign unchanged.
 * Compress steep slopes in perspective to keep the opening readable even on a north-south street. */
export function skosDomu(road: Axis | null, quarter: number) {
  if (!road) return .22;
  const { x, y } = rotate(road.dx, road.dy, quarter);
  const tilt = Math.min(.38, Math.abs(y) / Math.max(.001, Math.abs(x)));
  return x * y < 0 ? -tilt : tilt;
}

/** One small canvas at boot and on a change of viewing direction. No separate lighting pass. */
export function malujDom(g: CanvasRenderingContext2D, slope: number) {
  const edge = '#271624', gold = '#ffcb65', wood = '#663132';
  g.clearRect(0, 0, ROZMIAR_DOMU, ROZMIAR_DOMU);
  g.save();
  if (slope < 0) { g.translate(64, 0); g.scale(-1, 1); }
  const tilt = Math.abs(slope);
  const poly = (fill: string, border: string, size: number, ...v: number[]) => {
    g.beginPath();
    for (let i=0; i<v.length; i+=2) g.lineTo(v[i],v[i+1]);
    g.closePath();
    g.fillStyle=fill; g.fill();
    if (size) { g.lineWidth=size; g.strokeStyle=border; g.stroke(); }
  };
  const rect = (x:number,y:number,w:number,h:number,c:string) => {
    g.fillStyle=c; g.fillRect(x,y,w,h);
  };
  const glow = (x:number,y:number,r:number) => {
    const light=g.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,'#fff8a9eb'); light.addColorStop(.46,'#ffb22b83'); light.addColorStop(1,'#ff8b0900');
    g.fillStyle=light; g.fillRect(x-r,y-r,2*r,2*r);
  };
  g.lineJoin='round';
  glow(32,32,32);
  // Project the whole gable along the street. Vertical posts and door hinges stay plumb.
  g.transform(1,tilt,0,1,0,-27*tilt);
  const back=6+tilt*12;
  // Chimney, masonry on the return wall and a recessed, lit window.
  poly('#a34c3b',edge,2,38,10,45,7,45,24,38,25);
  poly('#ffc466',edge,2,36,9,47,5,47,10,36,14);
  poly('#91462f',edge,2.4,40,26,54,24-back,54,46-back,40,48);
  poly('#ffe282',edge,2,44,32,51,31-back*.6,51,41-back*.6,44,42);
  rect(47,30-back*.45,1.6,11,wood);
  // Timber frame and the deep side of the red tiled roof.
  poly('#f4b65b',edge,2.6,12,25,27,10,42,25,42,48,12,48);
  poly('#983233',edge,2.4,27,10,39,9-back,57,25-back,42,30);
  poly('#e16a3b','',0,29,10,39,11-back,53,24-back,43,26);
  for (let i=0;i<3;i++) {
    const x=31+4*i, y=12+4*i;
    poly('#a13632','',0,x,y+1,x+10,y+2-back,x+11,y+4-back,x+1,y+3);
  }
  rect(13,28,28,3,wood);
  rect(14,29,3,18,wood); rect(37,29,3,18,wood);
  poly('#bc4632',edge,2.6,7,27,26,6,46,26,42,30,26,14,11,31);
  poly('#ffce77','',0,8,27,26,7,44,25,42,26,26,11,10,29);
  // Brass attic light, arched reveal, luminous threshold and stone step.
  poly(gold,wood,2,23,22,26,18,30,22,26,26);
  rect(25,21,3,3,'#fffcd1');
  poly('#653135',edge,2,17,48,17,32,21,27,31,27,36,32,36,48);
  poly('#ff9c32',gold,1.6,20,47,20,33,23,30,30,30,33,33,33,47);
  poly('#fffbc0','',0,21,47,21,36,24,32,29,32,32,35,32,47);
  poly('#b4663f',edge,2,12,46,42,46,45,51,10,51);
  poly('#fff3a7','',0,20,45,33,45,39,50,14,50);
  poly('#ffce5966','',0,19,51,37,51,44,57,10,57);
  glow(27,42,17);
  // The door leaf swings towards the viewer. Keep a dark edge against the light.
  poly('#74352a',edge,2,21,30,12,35,12,54,21,47);
  poly('#ca6635','',0,19,33,13,36,13,51,19,46);
  for(const y of [34,44]) poly(wood,'',0,20,y,13,y+4,13,y+6,20,y+2);
  rect(14,41,3,3,edge); rect(14,40,3,3,gold);
  g.restore();
}
