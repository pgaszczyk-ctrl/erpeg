import {random, type Cave, WIDTH_M, ORIGIN_X} from './cave';
import {decorate, haze, polygon} from './islandProps';
export {haze} from './islandProps';

type C=CanvasRenderingContext2D;
const tau=Math.PI*2;
const palette=[
  // Surface: centre of trail, verges, edge, rim above the cut rock.
  ['#534455','#483848','#34283e','#211c34','#342436','#ae3a2a','#ff7b32','#ffcf69','#472339','#211e37','#643441'],
  ['#edc586','#e9bb78','#dca666','#ac8665','#faf2cb','#78f5da','#35c3c0','#168aa9','#136394','#264675','#72dbe0'],
  ['#94703e','#745532','#58502d','#789438','#527b35','#306033','#1f4c38','#143639','#17303d','#142537','#70b34c'],
  ['#584e87','#4c4278','#403864','#302858','#2b2350','#312351','#352854','#30264e','#322950','#241d41','#7852ab']
].map(row=>row.map(hex=>Number('0x'+hex.slice(1))));
const cliffs=[
  [0x542a37,0x20182d,0x0f1123],[0x946156,0x402c41,0x14162b],
  [0x42553b,0x222836,0x11112a],[0x493060,0x291e48,0x11132e]
];

// Paint once when entering an instance. Repeatable for a separate off-map backing texture.
export function firmament(c:C,w:number,h:number,seed:number){
  const r=random(seed^0xad38);
  c.save();
  c.fillStyle='#0a1028';c.fillRect(0,0,w,h);
  const patches=w*h/50000;
  for(let i=0;i<patches;i++){
    const x=r()*w,y=r()*h;
    c.save();c.translate(x,y);c.rotate(-.43);c.scale(1,.38);
    haze(c,0,0,100+r()*185,i%2?'#663caa58':'#16619954');
    c.restore();
  }
  for(let i=0;i<patches*116;i++){
    const x=Math.floor(r()*w),y=Math.floor(r()*h),v=r();
    const color=i%11===1?'#ffd69b':i%3===0?'#abccfb':'#e5e3ff';
    if(v>.974){
      const size=v>.995?3:2;
      haze(c,x,y,4*size,color+'45');
      c.fillStyle=color+'af';
      c.fillRect(x-size+1,y,size*2-1,1);c.fillRect(x,y-size,1,size*2+1);
    }
    c.fillStyle=color+(v>.95?'ff':v>.71?'b8':v>.34?'77':'45');
    c.fillRect(x,y,1,1);
  }
  c.restore();
}

function blend(a:number,b:number,t:number){
  return (a>>16)+((b>>16)-(a>>16))*t <<16 |
    (a>>8&255)+((b>>8&255)-(a>>8&255))*t <<8 |
    (a&255)+((b&255)-(a&255))*t;
}
function shade(color:number,level:number){
  return Math.min(255,(color>>16)*level)<<16 |
    Math.min(255,(color>>8&255)*level)<<8 | Math.min(255,(color&255)*level);
}
// Hash shared corners so that each stratum has broad facets and close-up grain.
function noise(x:number,y:number,seed:number){
  let a=Math.imul(x,1597334677)^Math.imul(y,3812015801)^seed;
  a=Math.imul(a^(a>>>16),0x7feb352d);
  return ((a^(a>>>15))>>>0)/4294967296;
}

function island(cave:Cave,seed:number,biome:number){
  const w=WIDTH_M*2,h=600,ox=ORIGIN_X*2;
  const layer=document.createElement('canvas');
  layer.width=w;layer.height=h;
  const c=layer.getContext('2d')!,im=c.createImageData(w,h),pixels=im.data;
  const stone=cliffs[biome],p=palette[biome];
  const depth=new Float32Array((w/2+1)*(h/2+1));
  // One sample per metre. The half-metre subpixels use interpolation.
  const stride=w/2+1;
  for(let y=0;y<=h;y+=2){
    for(let x=0;x<=w;x+=2)depth[y/2*stride+x/2]=cave.depth((x-ox)/2,(y-300)/2);
  }
  const along=new Float32Array(w);
  for(let x=0;x<w;x++)along[x]=Math.sin(x*.044+seed)*2+Math.cos(x*.167)*.65;
  const face=new Int32Array(w).fill(-100),drop=new Uint8Array(w);
  for(let y=0;y<h;y++){
    const row=(y>>1)*stride;
    const wave=Math.cos(y*.068+seed);
    for(let x=0;x<w;x++){
      const n=row+(x>>1),e=(x&1);
      const near=depth[n]+depth[n+e],far=depth[n+stride]+depth[n+stride+e];
      const d=(y&1)?(near+far)*.25:near*.5;
      if(d< -24&&y-face[x]>drop[x])continue;
      const fleck=noise(x,y,seed),j=noise(x>>2,y>>2,seed);
      const bank=along[x]+wave+j*.8;
      const edge=d+(biome===1?12:biome===0?17:9)+bank;
      let rgb:number;
      if(edge>0){
        face[x]=y;
        drop[x]=16+noise(x>>3,0,seed)*15+noise(x>>1,1,seed)*5+along[x]*2;
        const dust=(j-.5)*.11+(fleck-.5)*.085+(noise(x>>4,y>>4,seed)-.5)*.065;
        let col:number;
        if(d>0){
          const t=d+j*1.5+fleck*.55;
          col=t<2.1?p[3]:t<4?p[2]:t<8+bank?p[1]:p[0];
        }else if(biome===0){
          // Cracked basalt over a molten river.
          const hot=(d+7.7+bank*.86)*.54;
          col=Math.abs(hot)<2+j?(Math.abs(hot)<.55?p[7]:Math.abs(hot)<1.4?p[6]:p[5]):p[4];
          if(col!==p[4]&&noise((x+y/3)>>2,y>>1,seed)<.13)col=p[5];
        }else if(biome===1){
          const surf=d+fleck*.9;
          col=surf>0||surf> -1.4&&j>.54?p[4]:surf> -2?p[5]:surf> -4?p[6]:surf> -7?p[7]:p[8];
          if(surf< -2&&noise(x>>3,y,seed)>.94)col=blend(col,p[4],.46);
        }else{
          col=d> -1.4?p[4]:d> -3.2?p[5]:d> -5?p[6]:p[7];
        }
        if(edge<1.6)col=edge>.55?p[10]:p[9];
        rgb=shade(col,1+dust);
      }else{
        const down=y-face[x];
        if(down>drop[x])continue;
        const f=down/drop[x];
        const stratum=Math.floor((y+along[x])*.135);
        const facet=noise(x>>3,stratum,seed);
        const light=.67+facet*.52+noise(x>>2,stratum,seed)*.27+fleck*.06;
        rgb=shade(f<.44?blend(stone[0],stone[1],f/.44):blend(stone[1],stone[2],(f-.44)/.56),light);
        if(down===drop[x])rgb=0x100f27;
      }
      const i=(y*w+x)*4;
      pixels[i]=rgb>>16;pixels[i+1]=rgb>>8&255;pixels[i+2]=rgb&255;pixels[i+3]=255;
    }
  }
  c.putImageData(im,0,0);
  return layer;
}

// Shallow water beyond the circular stone floor. The spawn ring is 55 m out.
function lagoon(c:C){
  const r=random(1273);
  c.save();
  const circle=(x:number,y:number,d:number,col:string)=>{
    c.beginPath();c.arc(x,y,d,0,tau);c.fillStyle=col;c.fill();
  };
  for(const [rad,col] of [[124,'#47644d'],[120,'#153e44'],[117,'#236760'],[111,'#229088'],[102,'#78cab0'],[99,'#2c4948'],[96,'#61715d']] as const)circle(0,0,rad,col);
  for(let i=0;i<1750;i++){
    const a=tau*r(),d=118*Math.sqrt(r());
    c.fillStyle=d>99?'#c3fff045':(i%2?'#23284219':'#ffe6af23');
    c.fillRect(d*Math.cos(a)-1,d*Math.sin(a),1+r()*4,1+r());
  }
  for(let i=0;i<26;i++){
    c.rotate(tau/26);
    polygon(c,'#d7c58c38',[-10,89,0,94,10,89,0,86],'#27363388');
    if(i%2)continue;
    polygon(c,'#b5b0834a',[-10,58,0,41,10,58,0,83],'#eede9799');
    polygon(c,'#eade9b89',[0,47,-2,59,0,74,2,59]);
    c.save();c.translate(0,110);
    circle(0,0,6,'#125049');circle(0,-1,5.6,'#539945');
    polygon(c,'#91ba52',[0,0,-5,-3,-1,-6,4,-4]);
    for(let j=0;j<6;j++){
      c.rotate(tau/6);polygon(c,j%2?'#ff88ac':'#df4077',[0,0,-1.7,-2,0,-5,1.7,-2]);
    }
    circle(0,0,1.6,'#fff5b0');c.restore();
  }
  c.strokeStyle='#e3d1839c';
  for(const d of [38,42,84,95]){c.beginPath();c.arc(0,0,d,0,tau);c.stroke()}
  c.restore();
}

function seal(c:C,biome:number){
  // The seven inlaid compass points are part of the arena floor.
  const ink=['#ffb060','#8f522b','#e2c57a','#e6b6ff'][biome];
  c.save();
  c.strokeStyle=ink;c.lineWidth=1.35;c.globalAlpha=.48;
  for(const r of [55,60,107,110]){
    c.beginPath();c.arc(0,0,r,0,tau);c.stroke();
  }
  for(let i=0;i<7;i++){
    c.rotate(tau/7);
    polygon(c,ink+'34',[0,61,-7,77,0,103,7,77],ink);
    polygon(c,ink,[0,68,-3,77,0,95]);
    polygon(c,ink,[0,50,-2,46,0,39,2,46]);
    for(const s of [-1,1]){
      c.beginPath();c.moveTo(s*5,61);c.lineTo(s*12,78);c.lineTo(s*30,99);c.stroke();
      c.fillStyle=ink;c.fillRect(s*30-1.5,97,3,3);
    }
  }
  c.restore();
}

export function terrain(cave:Cave,seed:number,withSky=true){
  const canvas=document.createElement('canvas'),biome=seed%4;
  canvas.width=WIDTH_M*2;canvas.height=600;
  const c=canvas.getContext('2d')!;
  if(withSky)firmament(c,canvas.width,canvas.height,seed);
  const land=island(cave,seed,biome);
  c.drawImage(land,0,0);
  land.width=land.height=1;
  c.translate(ORIGIN_X*2,300);
  if(biome===2)lagoon(c);else seal(c,biome);
  decorate(c,cave,seed,biome);
  return canvas;
}
