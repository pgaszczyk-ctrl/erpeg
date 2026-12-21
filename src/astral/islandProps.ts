import {random, type Cave} from './cave';
type C=CanvasRenderingContext2D;
type R=()=>number;
const tau=Math.PI*2;
export function polygon(c:C,color:string,points:number[],outline=''){
  c.beginPath();for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  c.closePath();c.fillStyle=color;c.fill();
  if(outline){c.strokeStyle=outline;c.lineWidth=1;c.stroke()}
}
export function haze(c:C,x:number,y:number,r:number,color:string){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function oval(c:C,x:number,y:number,w:number,h:number,color:string){
  c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fillStyle=color;c.fill();
}
function mark(c:C,x:number,y:number,r:number,color:string){
  c.fillStyle=color;c.fillRect(x-r,y,r*2+1,1);c.fillRect(x,y-r,1,2*r+1);
}
const stone=[
  ['#20182c','#3c2635','#5f3941','#895049','#e78243'],
  ['#352737','#674654','#996459','#cb8c66','#f6c580'],
  ['#0c2030','#263336','#456047','#678653','#acc75b'],
  ['#1a1735','#312756','#4f4179','#655493','#ae8ddf'],
  ['#100e24','#231b3b','#362b56','#55437a','#8e79b1']
];
function rock(c:C,r:R,p:string[],size:number,deep=false){
  c.save();c.scale(size,size);
  const a=-8+r()*4,tip=r()*8-4;
  polygon(c,p[1],[-10,1,-7,a,3,a-2,9,-4,11,2,4,deep?12:5,-5,4],p[0]);
  polygon(c,p[2],[-10,1,-7,a,tip,-1,2,deep?10:4,-5,4]);
  polygon(c,p[3],[-7,a,3,a-2,9,-4,tip,-1]);
  polygon(c,p[4],[-7,a,3,a-2,-2,a,-8,a+3]);
  polygon(c,p[0]+'85',[tip,-1,9,-4,5,0,4,deep?12:4]);
  c.restore();
}
function crystal(c:C,r:R){
  const p=r()<.24?['#1a668a','#2bc9e0','#c5ffff']:['#7c3ac8','#c270fa','#ffe0ff'];
  haze(c,0,-12,42,p[1]+'74');
  oval(c,0,0,13,4,'#19153688');
  for(const k of [-1,1,0]){
    const h=(k===0?36:20)*(.68+r()*.65),w=h*.16;
    c.save();c.translate(k*4,0);c.rotate(k*(.35+r()*.44)+r()*.24-.1);
    polygon(c,p[0],[-w,0,-w,-h*.7,0,-h,w,-h*.74,w,-2,0,2],'#171426');
    polygon(c,p[1],[-w,0,-w,-h*.7,0,-h,0,-4]);polygon(c,p[2],[-w,-h*.7,0,-h,w,-h*.74,0,-h*.6]);
    polygon(c,p[2],[-w+1,-h*.7,-w+1,-5,-w+2,-h*.68]);
    if(k===0)mark(c,-w,-h*.7,3,'#ffffff');
    c.restore();
  }
}
function spire(c:C,r:R){
  haze(c,0,-5,33,'#f353185b');
  for(const side of [-1,1,0]){
    c.save();c.translate(side*8,0);
    const h=12+r()*17+(side===0?10:0);
    polygon(c,'#301d2b',[-6,0,-5,-h,5,-h,6,-1,0,2],'#1b1729');
    polygon(c,'#643137',[-6,0,-5,-h,0,-h+3,0,2]);
    polygon(c,'#865052',[-5,-h,1,-h-3,5,-h,0,-h+3]);
    polygon(c,'#ff7b32',[-6,0,-5,-h*.75,-4,-h*.34,-3,-h*.5,-4,0]);
    polygon(c,'#f45717',[0,0,0,-6,3,-10,1,-7,2,-3,6,-4,6,-1]);
    c.restore();
  }
  for(let i=0;i<7;i++){
    const x=r()*28-14,y=-r()*42;
    haze(c,x,y,4,'#ff6428ba');
    c.fillStyle='#ffcb59';c.fillRect(x,y,1+r(),1+r()*2);
  }
}
function palm(c:C,r:R,side:number){
  c.save();c.scale(side,1);
  oval(c,0,0,12,4,'#72463455');
  polygon(c,'#87503a',[-4,1,-1,-18,8,-33,12,-32,5,-17,3,1],'#492e34');
  polygon(c,'#e7ac61',[-3,-1,0,-18,9,-32,9,-29,2,-17,-1,0]);
  for(let i=0;i<6;i++)polygon(c,'#613836',[i*.96-2,-i*5-3,i*.96+4,-i*5-2,i*.96+4,-i*5-4]);
  c.translate(10,-32);
  // Fans of drooping fronds with split tips, overlapping from back to front.
  for(let k=0;k<4;k++)for(const dir of [-1,1]){
    c.save();c.scale(dir,1);
    c.rotate(k*.47-.63+r()*.21);
    c.scale(.72+r()*.43,.72+r()*.41);
    polygon(c,'#135a53',[0,0,4,-6,9,-7,15,-5,19,-1,22,6,16,2,14,-1,14,1,10,-1,9,-4,8,-1],'#143948');
    polygon(c,k%2?'#59a747':'#8aba3d',[0,-1,4,-6,9,-7,15,-5,19,-1,22,6,17,-1,13,-3,9,-4,5,-3]);
    polygon(c,'#c0d95c',[0,0,6,-5,12,-5,19,-1,12,-4,6,-4]);
    c.restore();
  }
  for(const k of [-1,1]){oval(c,k*3,3,3,3.8,'#532c36');oval(c,k*3-1,2,1.8,2,'#b6753e')}
  c.restore();
}
function tree(c:C,r:R){
  oval(c,0,0,13,4,'#0e2032aa');
  polygon(c,'#522b29',[-9,1,-3,-9,-6,-30,3,-30,4,-9,10,1,2,-3,1,2,-3,-2],'#182632');
  polygon(c,'#a87135',[-9,1,-3,-9,-6,-30,-3,-30,-1,-11,0,0,-3,-2]);
  polygon(c,'#6a8f36',[-4,-13,-6,-23,2,-24,3,-16,0,-21,-1,-18,-3,-20]);
  // Canopy layers are lit on the upper-left.
  for(let i=0;i<14;i++){
    const a=i*2.39,b=13-i*.73,x=Math.cos(a)*b*1.35,y=-25+Math.sin(a)*b-i*.7;
    const w=6+r()*5;
    oval(c,x,y,w,w*.75,'#103b37');
    oval(c,x-1,y-2,w*.89,w*.62,i<6?'#15563b':'#26713b');
    oval(c,x-2,y-3,w*.73,w*.45,i<6?'#278344':'#58a63d');
    oval(c,x-4,y-5,w*.38,w*.22,i<6?'#75b33b':'#9bc33f');
  }
  for(const k of [-1,1]){
    const x=k*(9+r()*7);
    c.strokeStyle='#174834';c.lineWidth=1.5;
    c.beginPath();c.moveTo(x,-27);c.quadraticCurveTo(x+k*7,-9,x*.53,-9);c.stroke();
    for(let i=0;i<4;i++)polygon(c,i%2?'#95b32b':'#429845',[x,-24+i*3,x-k*3,-23+i*3,x,-19+i*3]);
  }
}
function leaves(c:C,r:R,size:number){
  c.save();c.scale(size,size);
  oval(c,0,0,12,5,'#0e2032aa');
  for(let i=0;i<10;i++){
    c.save();c.rotate((i%2?1:-1)*(.18+r()*1.7));
    const h=8+r()*16,w=h*.25;
    polygon(c,'#12705a',[0,0,-w,-h*.55,0,-h,w,-h*.6,w*.34,-h*.5,w*.81,-h*.46],'#0c353b');
    polygon(c,i%3?'#469c42':'#368143',[0,0,-w,-h*.55,-w*.22,-h*.48,-w*.81,-h*.69,0,-h]);
    polygon(c,i%2?'#a1cb48':'#72cb62',[0,0,-1,-h*.69,0,-h]);
    c.restore();
  }
  if(r()<.44){
    const y=-6-r()*7;
    for(let i=0;i<5;i++){
      const a=i*tau/5;
      oval(c,Math.cos(a)*3,y+Math.sin(a)*2,2.4,2,'#ff6149');
    }
    oval(c,0,y,1.7,1.5,'#ffce32');
  }
  c.restore();
}
function drift(c:C,r:R,biome:number){
  if(biome===1){
    // Scallops, and warm flecks on the sand.
    c.rotate(r()*3);
    polygon(c,'#b7655b',[0,2,-3,-1,-1,-3,2,-3,3,0]);
    polygon(c,'#fff2c0',[0,1,-3,-1,-1,-3,0,0,2,-3,3,-1]);
  }else if(biome===2){
    for(let i=-1;i<=1;i++)polygon(c,i===0?'#99b541':'#4c8431',[0,0,3*i,-4-r()*3,2,0]);
  }else if(biome===0){
    c.fillStyle='#fa8345';c.fillRect(0,0,1,1);haze(c,0,0,4,'#fb681c80');
  }else mark(c,0,0,1,'#eee1ff');
}
function planet(c:C,r:R){
  const t=13+r()*10;
  c.rotate(-.43);
  haze(c,0,0,t*2,'#729fff38');
  c.strokeStyle='#b798d283';c.lineWidth=1.6;
  c.beginPath();c.ellipse(0,0,t*1.72,t*.33,0,Math.PI,tau);c.stroke();
  const g=c.createRadialGradient(-t*.62,-t*.58,0,-t*.34,-t*.33,t*1.28);
  g.addColorStop(0,'#a58bc2');g.addColorStop(.4,'#60578d');g.addColorStop(.86,'#29214d');g.addColorStop(1,'#181e42');
  c.fillStyle=g;c.beginPath();c.arc(0,0,t,0,tau);c.fill();
  c.beginPath();c.ellipse(0,0,t*1.72,t*.33,0,0,Math.PI);c.stroke();
}

export function decorate(c:C,cave:Cave,seed:number,biome:number){
  const r=random(seed^0x81d0),start=2*cave.path[0].x;
  const depth=(x:number,y:number)=>cave.depth(x/2,y/2);
  c.save();c.lineJoin='round';
  // Distant fragments of other floating islands, with smaller, cooler silhouettes.
  let last=start-400;
  for(let x=start-170;x<175;x+=29){
    const y=r()*454-227;
    if(depth(x,y)> -43)continue;
    c.save();c.translate(x,y);
    if(x-last>420&&depth(x,y)<-52){
      planet(c,r);last=x;
    }else{
      rock(c,r,stone[4],.35+r()*.64,true);
      c.translate(9,8);rock(c,r,stone[4],.16+r()*.16,true);
    }
    c.restore();
  }
  for(let y=-245;y<245;y+=6)for(let x=start-173;x<175;x+=6){
    const a=x+r()*6,b=y+r()*6,d=depth(a,b);
    if(d< -10||d>10)continue;
    if(d>0){
      if(r()<.24){
        c.fillStyle=r()<.48?'#17102440':'#fff0cc29';c.fillRect(a,b,1+r()*4,1);
      }
      if(d<4&&r()<.082){
        c.save();c.translate(a,b);drift(c,r,biome);c.restore();
      }
    }else if(d< -2&&r()<.13){
      c.save();c.translate(a,b);rock(c,r,stone[biome],.15+r()*.58);c.restore();
    }
  }
  // Keep the walkable strip free of tall objects even on the near bank.
  for(let y=-227;y<230;y+=15)for(let x=start-165;x<160;x+=17){
    const a=x+13*r(),b=y+12*r(),d=depth(a,b);
    if(d> -1||d< (biome===0?-16:-9))continue;
    const front=depth(a,b-14)>d;
    if(front&&d> -4)continue;
    const value=r(),size=(front?.38:.73)+r()*(front?.16:.44);
    c.save();c.translate(a,b);c.scale(size,size);
    if(biome===0&&(value<.42||(!front&&d< -10))){
      if(!front){const size=1+r()*.63;c.scale(size,size)}
      spire(c,r);
    }
    else if(biome===1&&!front&&value<.19){
      oval(c,0,0,10,4,'#f1bc72');palm(c,r,depth(a-8,b)>d?1:-1);
    }
    else if(biome===2){
      if(!front&&value<.33)tree(c,r);
      leaves(c,r,.57+r()*.75);
    }
    else if(biome===3&&value<.39)crystal(c,r);
    else if(biome!==1||value>.83)rock(c,r,stone[biome],.55+r()*.62);
    c.restore();
  }
  c.restore();
}
