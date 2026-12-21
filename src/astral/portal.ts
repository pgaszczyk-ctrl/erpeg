// One pixel sprite for the world marker, the party prompt and the rift compass.
// Design height is close to two heroes. All edges follow the same integer grid.
export const PORTAL_W=32, PORTAL_H=44;
const edges=[
  [19,19],[18,19],[17,19],[16,18],[15,18],[14,19],[14,20],[13,21],
  [11,22],[10,22],[9,22],[9,23],[9,24],[8,24],[7,24],[7,23],
  [7,23],[7,22],[6,22],[6,23],[7,23],[8,23],[8,22],[8,22],
  [9,22],[10,21],[10,20],[11,19],[12,17],[12,16],[12,15],[11,14],
  [11,13],[10,12],[10,11],[10,10],
];

export const TEAR_MS=1650;
export function portal(c:CanvasRenderingContext2D,t:number,age=TEAR_MS){
  c.clearRect(0,0,PORTAL_W,PORTAL_H);
  const rect=(color:string,x:number,y:number,w=1,h=1)=>{
    c.fillStyle=color;c.fillRect(x,y,w,h);
  };
  const spark=(x:number,y:number,r:number)=>{
    rect('#83dbff',x,y-r,1,1+2*r);
    rect('#83dbff',x-r,y,1+2*r);
    rect('#fffcdf',x,y);
  };
  const u=Math.max(0,Math.min(1,age/TEAR_MS));
  // A spark splits towards both tips before the two edges peel apart.
  const spread=Math.min(1,Math.max(0,(u-.32)/.54));
  const gap=spread*spread*(3-2*spread)+.18*Math.sin(Math.PI*spread)**2;
  if(u<1){
    const reach=1+Math.floor(Math.min(1,u/.43)*18);
    for(let i=-reach;i<=reach;i++){
      const x=15-Math.round(i*.24)+[0,1,-1,0,1][(i+20)%5];
      rect('#895ae1',x-1,20+i,3);rect('#dbffff',x,20+i);
      if(Math.abs(i)===reach)spark(x,20+i,2);
    }
    for(let j=0;j<7;j++){
      const a=j*6.283/7+.3,r=Math.max(0,u-.15)*24;
      const x=Math.round(15+r*Math.cos(a)),y=Math.round(20+r*Math.sin(a));
      rect(j%2?'#a57dff':'#cefcff',x,y,u<.7?2:1,1);
    }
    if(!gap){spark(15,20,1+Math.round(3*Math.sin(u*9)));return}
  }
  rect('#17132c70',4,37,23,3);rect('#17132c70',7,36,17);rect('#17132c70',7,40,17);
  rect('#895ae1',8,38,14);rect('#79d9ff',10,38,6);
  const phase=Math.floor(t/150)%12;
  const breath=phase>=3&&phase<8?1:0;
  for(let i=0;i<edges.length;i++){
    const [l,r]=edges[i], y=i+2, a=l-(i>9&&i<21?breath:0),b=r+(i>15&&i<24?breath:0);
    const rim=(i+phase*2)%24;
    const mid=(a+b)/2;
    const left=Math.round(mid+(a-mid)*gap),right=Math.round(mid+(b-mid)*gap);
    drawRow(left,right,y,rim);
    if(u<.85){rect('#faffff',left,y);rect('#faffff',right,y)}
  }
  function drawRow(a:number,b:number,y:number,rim:number){
    rect('#201935',a-1,y,b-a+3);
    rect('#7547b8',a,y,b-a+1);
    if(b-a>=2)rect('#59b8ec',a+1,y,b-a-1);
    if(b-a>=4)rect('#c8fcff',a+2,y,b-a-3);
    if(b-a>=6)rect('#483687',a+3,y,b-a-5);
    if(b-a>=8)rect('#17152e',a+4,y,b-a-7);
    if(b-a>=11&&rim<=4)rect('#fbffff',a+1,y);
    if(b-a>=11&&rim>=17)rect('#fbffff',b-1,y);
  }
  if(u<.8)return;
  spark(16,18,phase<6?1:2);
  rect('#af7eea',13,22);rect('#64a6da',17,25);
  spark(25,6,phase%6<3?1:2);spark(5,30,phase%6<3?2:1);
  rect('#dab8ff',27,28-(phase%6),2,2);
  rect('#eafaff',5,13-(phase%5));
}
