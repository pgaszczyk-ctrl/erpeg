import type Phaser from 'phaser';
import { PROMIEN_H, Z_H_PRZOD, Z_H_TYL, OS_WIDELCA, PROMIEN_PRZOD, PROMIEN_TYL, Z_PRZOD, Z_TYL, przechylRoweru, skretWidelca } from './pojazd';
import { E, rampa } from './rysownik';

type Kadr={klucz:string;w:number;h:number;ox:number;oy:number;H?:number};
const sinE=Math.sin(E),cosE=Math.cos(E);
let numer=0;
const opony=new WeakMap<Kadr,Uint8Array>();
const barwy=new Set(rampa('#383347').map(([r,g,b]:number[])=>r*65536+g*256+b));
function maska(k:Kadr,src:HTMLCanvasElement){
  let m=opony.get(k);
  if(!m){
    // Use only visible rubber pixels. An accent cannot cross a boot, frame or fork.
    m=new Uint8Array(k.w*k.h);
    const d=src.getContext('2d')!.getImageData(0,0,k.w,k.h).data;
    for(let i=0;i<m.length;i++){
      const n=i*4;
      if(d[n+3] && barwy.has(d[n]*65536+d[n+1]*256+d[n+2]))m[i]=1;
    }
    opony.set(k,m);
  }
  return m;
}

// Project the spoke endpoints in the same 3D planes as the two tyres.
// Steering turns the front axle about the fork crown before leaning the bike.
export function szprychy(ctx:CanvasRenderingContext2D,k:Kadr,yaw:number,luk:number,droga:number,opona?:Uint8Array,hulajnoga=false){
  const s=(k.H??36)/20,cy=Math.cos(yaw),sy=Math.sin(yaw);
  const a=przechylRoweru(luk),cr=Math.cos(a),sr=Math.sin(a);
  const paski:number[]=[];
  for(const przod of [false,true]){
    const skret=przod?skretWidelca(luk):0;
    const c=Math.cos(skret),b=Math.sin(skret);
    const r=hulajnoga?PROMIEN_H:przod?PROMIEN_PRZOD:PROMIEN_TYL;
    const z0=hulajnoga?(przod?Z_H_PRZOD:Z_H_TYL):(przod?Z_PRZOD:Z_TYL);
    const rzut=(dy:number,dz:number)=>{
      const d=z0+dz-OS_WIDELCA,x0=d*b,z=OS_WIDELCA+d*c;
      const x=x0*cr-(r+dy)*sr,y=x0*sr+(r+dy)*cr;
      return [k.ox+s*(cy*x+sy*z),k.oy-s*(cosE*y-sinE*(cy*z-sy*x))];
    };
    const [x,y]=rzut(0,0);
    ctx.beginPath();
    const n=hulajnoga?5:8;
    for(let i=0;i<n;i++){
      const kat=droga/r+i*2*Math.PI/n;
      const [u,v]=rzut((r-.8)*Math.cos(kat),(r-.8)*Math.sin(kat));
      ctx.moveTo(x,y);ctx.lineTo(u,v);
    }
    ctx.lineWidth=1.55;ctx.strokeStyle='#302b40';ctx.stroke();
    ctx.lineWidth=.77;ctx.strokeStyle='#d5e5e3';ctx.stroke();
    // A brass reflector breaks the rotational symmetry even at low frame rates.
    const [u,v]=rzut(.61*r*Math.cos(droga/r),.61*r*Math.sin(droga/r));
    ctx.beginPath();ctx.arc(u,v,hulajnoga?.85:1.18,0,Math.PI*2);
    ctx.fillStyle='#ffae37';ctx.fill();
    if(opona){
      const [mx,my]=rzut((r-.55)*Math.cos(droga/r),(r-.55)*Math.sin(droga/r));
      for(let j=Math.floor(my)-1;j<=Math.floor(my)+1;j++)
        for(let i=Math.floor(mx)-1;i<=Math.floor(mx)+1;i++)
          if(opona[j*k.w+i] && (i+.5-mx)**2+(j+.5-my)**2<2.1)paski.push(j*k.w+i);
    }
  }
  return paski;
}

// One mutable texture per visible cyclist. Keep all cached frames immutable.
// Drawing the model last masks the spokes behind the fork, boots, hubs and rims.
export class KolaRoweru {
  private tex?:Phaser.Textures.CanvasTexture;
  private poprzedni?:Kadr;
  private droga=-1;
  constructor(private tekstury:Phaser.Textures.TextureManager){}
  narysuj(k:Kadr,yaw:number,luk:number,droga:number,hulajnoga=false){
    if(this.tex && this.poprzedni===k && this.droga===droga)return this.tex.key;
    if(this.tex && (this.tex.width!==k.w||this.tex.height!==k.h))this.usun();
    if(!this.tex){
      this.tex=this.tekstury.createCanvas('chibi:kola:'+ ++numer,k.w,k.h)!;
      this.tex.setFilter(1); // Phaser.Textures.FilterMode.NEAREST
    }
    const ctx=this.tex.context;
    ctx.clearRect(0,0,k.w,k.h);
    const src=this.tekstury.get(k.klucz).getSourceImage() as HTMLCanvasElement;
    const paski=szprychy(ctx,k,yaw,luk,droga,maska(k,src),hulajnoga);
    ctx.drawImage(src,0,0);
    ctx.fillStyle='#ffcb62';
    for(const i of paski)ctx.fillRect(i%k.w,Math.floor(i/k.w),1,1);
    this.tex.refresh();
    this.poprzedni=k;this.droga=droga;
    return this.tex.key;
  }
  usun(){
    if(this.tex)this.tekstury.remove(this.tex.key);
    this.tex=undefined;this.poprzedni=undefined;
  }
}
