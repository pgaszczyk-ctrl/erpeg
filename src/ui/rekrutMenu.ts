import { kolejnaTwarz, opiszTwarz, kolejnyZarost, opiszZarost } from './przyciskTwarzy';
import { SKORY_51, WLOSY_51, STROJ_CHIBI, type Plec } from '../content/wygladPostaci';
import { tx } from '../i18n';
import { fryzura, losowyWyglad } from './postacEdytor';

interface Klatka { id: number; failed?: boolean; w: number; h: number; ox: number; oy: number; px: ArrayBuffer }

// A miniature view from a balcony above the old town. Drawn once, behind the transparent figure.
function panorama() {
  const bg = document.createElement('canvas');
  bg.width = 224; bg.height = 78;
  const g = bg.getContext('2d')!;
  const rect = (c: string,x:number,y:number,w:number,h:number) => { g.fillStyle=c; g.fillRect(x,y,w,h); };
  const oval = (c:string,x:number,y:number,w:number,h:number) => {
    g.fillStyle=c; g.beginPath(); g.ellipse(x,y,w,h,0,0,Math.PI*2); g.fill();
  };
  const sky=g.createLinearGradient(0,0,0,62);
  sky.addColorStop(0,'#14223e'); sky.addColorStop(.59,'#47758a'); sky.addColorStop(.95,'#f1ae72');
  g.fillStyle=sky; g.fillRect(0,0,224,78);
  for(let i=1;i<63;i++) rect(i%3?'#a4bfd0':'#ffeba0',i*137%221,i*i*23%30,1,1);
  oval('#fff1bc',151,18,8,8); oval('#2c4864',148,16,7,7);
  for(let i=0;i<20;i++) rect('#eeb69255',i*41%224,28+i*7%15,8+i%7*3,1);
  for(let l=0;l<2;l++) for(let i=0;i<26;i++){
    const x=i*10-6*l, y=36+l*14+Math.round(9*Math.cos(.03*(x-112)))+((i*17+l*9)%11);
    const c=l?'#1a283b':'#344760', tower=(i+l)%5===0;
    rect(c,x,y,11,68-y);
    for(let j=0;j<(tower?13:5);j++) rect(c,x+Math.floor(j*(tower?.4:1)),y-j,11-2*Math.floor(j*(tower?.4:1)),1);
    if(tower){rect(c,x+5,y-17,1,8);rect('#daa866',x+6,y-17,5,2)}
    for(let j=0;j<4;j++) if((i+j)%3)rect(j%2?'#f8ce81':'#ee9755',x+2+j%2*4,y+2+4*(j>>1),1,2);
  }
  rect('#101824',0,61,224,17);
  for(let x=0;x<224;x+=12){rect('#2e3946',x,54,10,10);rect('#ae7954',x,54,10,1)}
  oval('#0c121c',112,69,55,9);oval('#ad7540',112,67,51,9);
  oval('#313b47',112,66,51,9);oval('#d4ad6a',112,66,46,8);
  oval('#465665',112,66,44,7);oval('#29394b',112,66,34,6);oval('#131c2d',112,65,21,4);
  for(const x of [51,173]){
    rect('#111a2c',x-1,39,3,28);rect('#906146',x-3,60,7,5);
    rect('#111a2c',x-4,36,9,12);rect('#fa9c50',x-3,37,7,9);rect('#fff4ab',x-2,38,5,7);
    rect('#d29252',x-5,35,11,1);rect('#111a2c',x-3,33,7,2);rect('#ffc66b',x,31,1,2);
    const glow=g.createRadialGradient(x,42,1,x,42,15);
    glow.addColorStop(0,'#ffb13b70');glow.addColorStop(1,'#ffbf4900');g.fillStyle=glow;g.fillRect(x-15,27,30,30);
  }
  return bg;
}

export function podgladRekruta() {
  const el=document.createElement('div');
  el.className='m-galeria';
  const ekran=document.createElement('div');
  ekran.className='m-podium';
  const bg=panorama(), postac=document.createElement('canvas');
  postac.className='m-rekrut';
  postac.width=76; postac.height=78;
  postac.setAttribute('aria-hidden','true');
  ekran.append(bg,postac);
  const panel=document.createElement('div');
  panel.className='m-portret-akcje';
  el.append(ekran,panel);
  const ctx=postac.getContext('2d')!;
  const wyglady={k:losowyWyglad('k'),m:losowyWyglad('m')};
  const cisza=matchMedia('(prefers-reduced-motion: reduce)');
  let worker: Worker | undefined, timer=0, plec:Plec='k', yaw=.16, marsz=false;
  let obroc=()=>{};
  let drag: {id:number; x:number; yaw:number} | undefined;
  const pelny=2*Math.PI;
  ekran.tabIndex=0;
  ekran.setAttribute('role','slider');
  ekran.setAttribute('aria-label',tx('Obróć postać przeciągnięciem lub strzałkami','Drag or use arrow keys to rotate the character'));
  ekran.setAttribute('aria-valuemin','0');
  ekran.setAttribute('aria-valuemax','359');
  const kat=()=>ekran.setAttribute('aria-valuenow',String(Math.round(yaw*360/pelny)%360));
  kat();
  function ustawKat(a:number) {
    yaw=((a%pelny)+pelny)%pelny;
    kat();
    obroc();
  }
  ekran.onpointerdown=e=>{
    if(drag||e.button!==0)return;
    ekran.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,yaw};
    ekran.classList.add('obracam');
  };
  ekran.onpointermove=e=>{
    if(drag?.id===e.pointerId)ustawKat(drag.yaw+(e.clientX-drag.x)*pelny/(ekran.clientWidth*.72));
  };
  ekran.onpointerup=ekran.onpointermove;
  ekran.onlostpointercapture=e=>{
    if(drag?.id!==e.pointerId)return;
    drag=undefined;
    ekran.classList.remove('obracam');
    obroc();
  };
  ekran.onkeydown=e=>{
    if(e.key==='Home')ustawKat(0);
    else if(e.key==='ArrowRight'||e.key==='ArrowLeft')ustawKat(yaw+(e.key==='ArrowRight'?1:-1)*pelny/36);
    else return;
    e.preventDefault();
  };

  function ustaw(p:Plec) {
    plec=p;
    worker?.terminate();
    window.clearInterval(timer);
    const w=wyglady[p];
    opiszTwarz(twarz,w.t);
    zarost.hidden=p!=='m';
    panel.classList.toggle('m-zarost',p==='m');
    if (p==='m') opiszZarost(zarost,w.z);
    const o={ styl:'A',plec:p,fryz:fryzura(p,w.f).chibi,fryzId:w.f,twarzId:w.t,zarost:w.z,portret:true,rekrut:true,podwiniete:1,
      kolory:{skora:SKORY_51[w.s].hex,wlosy:WLOSY_51[w.w].hex,mundur:STROJ_CHIBI.koszula,spodnie:STROJ_CHIBI.spodnie,szal:'#c64430'} };
    const r=new Worker(new URL('../chibi/chibi.worker.ts',import.meta.url),{type:'module'});
    worker=r;
    // Keep at most one render in flight. A drag replaces the target angle, never queues stale turns.
    const klatki=new Map<number,Klatka>();
    const start=performance.now();
    let zajety=false, zadany=yaw, ostatnia:Klatka|undefined;
    const fazaTeraz=()=>{
      const t=performance.now()-start;
      return marsz?Math.floor(t/95)%8:cisza.matches?0:t%3620>3500?6:Math.floor(t/410)%6;
    };
    const rysuj=(k:Klatka)=>{
      if(ostatnia===k)return;
      ostatnia=k;
      ctx.clearRect(0,0,76,78);
      ctx.putImageData(new ImageData(new Uint8ClampedArray(k.px),k.w,k.h),Math.round(38-k.ox),65-k.oy);
    };
    const odswiez=()=>{
      if(!el.isConnected&&timer){r.terminate();window.clearInterval(timer);return}
      const i=fazaTeraz(), k=klatki.get(i);
      if(k)rysuj(k);
      if(zajety)return;
      let id=i;
      if(k){
        if(drag)return;
        const ile=cisza.matches&&!marsz?1:marsz?8:7;
        for(id=0;id<ile&&klatki.has(id);id++);
        if(id===ile)return;
      }
      zajety=true;
      zadany=yaw;
      const faza=marsz?id/8:(id%6)/6;
      const poza=marsz?{chod:1,pochyl:.09}:{oddechMenu:true,mina:id===3?'usmiech':'',mrug:id===6,glowaSkret:.09*Math.sin(faza*pelny)};
      r.postMessage({id,o:{...o,...poza},yaw,faza,H:57});
    };
    obroc=()=>{klatki.clear();odswiez()};
    r.onmessage=({data}:MessageEvent<Klatka>)=>{
      if(worker!==r||!el.isConnected){r.terminate();return}
      zajety=false;
      if(data.failed){r.terminate();window.clearInterval(timer);return}
      if(zadany===yaw)klatki.set(data.id,data);
      if(!klatki.size||klatki.size===1||data.id===fazaTeraz())rysuj(data);
      odswiez();
    };
    timer=0;
    odswiez();
    timer=window.setInterval(odswiez,50);
  }
  function przycisk(parent:HTMLElement,key:string,label:string,tekst:string,fn:()=>void){
    const b=document.createElement('button');
    b.type='button'; b.dataset.akcja=key; b.textContent=tekst;
    b.setAttribute('aria-label',label); b.title=label; b.onclick=fn; parent.append(b); return b;
  }
  const twarz=przycisk(panel,'twarz',tx('Zmień twarz','Change face'),'',()=>{
    const w=wyglady[plec];
    w.t=kolejnaTwarz(w.t);
    ustaw(plec);
  });
  const zarost=przycisk(panel,'zarost',tx('Zmień zarost','Change beard'),'',()=>{
    wyglady.m.z=kolejnyZarost(wyglady.m.z);
    ustaw(plec);
  });
  const los=tx('Losuj wygląd','Random look');
  przycisk(panel,'los',los,'⚄',()=>{wyglady[plec]=losowyWyglad(plec);ustaw(plec)});
  const chod=tx('Pokaż chód','Walk'),stop=tx('Zatrzymaj','Stop');
  const ruch=przycisk(panel,'marsz',chod,'▶',()=>{
    marsz=!marsz;
    ruch.textContent=marsz?'■':'▶';
    ruch.setAttribute('aria-pressed',String(marsz));
    ruch.setAttribute('aria-label',ruch.title=marsz?stop:chod);
    ustaw(plec);
  });
  ruch.setAttribute('aria-pressed','false');
  ustaw('k');
  return {el,panel,ustaw,wyglad:(p:Plec)=>wyglady[p]};
}
