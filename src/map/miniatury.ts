import { rotate } from './obrot';
import { rng } from '../rng';

// All lengths in generator pixels. The register of the castle matches the OSM
// survey in content/zabytki, including its open courtyard and eastern gap.
function plotno(w:number,h:number) {
  const obraz=document.createElement('canvas');
  obraz.width=w; obraz.height=h;
  const g=obraz.getContext('2d')!;
  const tusz='#29202a';
  function prost(c:string,x:number,y:number,a:number,b:number) {
    g.fillStyle=c; g.fillRect(x,y,a,b);
  }
  function wiel(c:string,p:number[],kontur='') {
    g.fillStyle=c; g.beginPath();
    for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    g.closePath();g.fill();
    if(kontur){g.strokeStyle=kontur;g.stroke()}
  }
  function owal(c:string,x:number,y:number,a:number,b:number){
    g.beginPath();g.ellipse(x,y,a,b,0,0,2*Math.PI);g.fillStyle=c;g.fill();
  }
  return {obraz,g,prost,wiel,owal,tusz};
}

export function zamekLubelski(zima:boolean,q=0) {
  const {obraz,g,prost:r,wiel:p,owal:e,tusz}=plotno(q===0?484:q&1?468:644,q===0?308:q&1?644:468);
  const los=rng(1542);
  const dach=zima?'#c5d5e0':'#485a75', jasny=zima?'#f4fcff':'#8396a3', cien=zima?'#8da1b7':'#303950';
  const wapno='#f6d69d', piasek='#d3a671', kamien='#96694e', biel=zima?'#f8fbff':'#ffedbc';
  function okno(x:number,y:number,w:number,h:number,swieci:boolean){
    const luk=(c:string,a:number,b:number)=>p(c,[x-a,y+h,x-a,y+3,x,y-b,x+a,y+3,x+a,y+h]);
    luk(biel,w+2,2); luk(kamien,w+1,1);luk('#242635',w,0);
    r(swieci?'#ffbd55':'#5f7387',x-w+1,y+3,w*2-2,h-4);
    r('#523a32',x,y+2,1,h-2);r('#44303a',x-w,y+5,w*2,1);
    r(kamien,x-w-2,y+h,w*2+4,2);r(biel,x-w-2,y+h,w*2+4,1);
  }
  function proporzec(x:number,y:number,h:number){
    r('#603736',x-1,y,2,h);e('#f5bc50',x,y,1.8,1.8);
    p('#93263c',[x,y+2,x+10,y+1,x+20,y+4,x+14,y+7,x+19,y+11,x+10,y+9,x,y+11],tusz);
    p('#eac06d',[x+3,y+5,x+6,y+3,x+9,y+6,x+6,y+9]);
  }
  function skrzydlo(x:number,y:number,w:number,d:number,h:number,a:number){
    g.save();g.translate(x,y);g.rotate(a);
    // Honey-coloured stone with a dark plinth and stepped cornice.
    r(tusz,-1,-1,w+2,d+h+3);r(piasek,0,d,w,h);r(wapno,1,d+3,w-2,h-7);
    for(let i=0;i<w*.55;i++)r(los()>.4?'#ebbf89':'#ffe6b4',Math.floor(los()*(w-4)),d+3+Math.floor(los()*(h-7)),3,1);
    r(kamien,0,d+h-3,w,3);r(biel,0,d+h-4,w,1);
    for(let i=11;d>15 && i<w-6;i+=21){
      okno(i,d+5,3,h-10,los()>.62);
      r(kamien,i-10,d,3,h);r(biel,i-11,d,2,h-1);
      r(piasek,i-12,d+h-6,5,4);
    }
    r('#784338',0,d,w,3);r('#eda74d',0,d,w,1);
    r(cien,0,0,w,d);r(dach,0,1,w,d-4);r(jasny,0,0,w,2);
    for(let i=4;i<w-3;i+=8){
      r(cien,i,2,1,d-4);r(jasny,i+1,2,1,d-6);
      for(let j=6;j<d-2;j+=6)if(los()<.55)r(cien,i-5,j,5,1);
    }
    for(let i=23;a<1 && d>15 && i<w-8;i+=48){
      const b=d-8;
      p('#2a2938aa',[i-5,b,i+7,b-9,i+14,b+3,i,b+3]);
      p(wapno,[i-5,b,i-5,b-7,i,b-13,i+5,b-7,i+5,b],tusz);
      r('#292331',i-2,b-6,4,5);r('#e1a653',i-1,b-5,2,3);
      p(jasny,[i-8,b-6,i,b-16,i+8,b-6,i,b-11],tusz);
    }
    if(zima)for(let i=1;i<w-3;i+=4)r(biel,i,d-4,4,1+Math.floor(los()*3));
    g.restore();
  }
  function baszta(x:number,y:number,w:number,h:number){
    r(tusz,x-w-1,y-h,w*2+2,h+1);r(kamien,x-w,y-h,w*2,h);
    r(piasek,x-w,y-h,w*1.52,h);r(wapno,x-w+1,y-h,w,h-3);
    for(let j=y-6;j>y-h;j-=5)r('#94604377',x-w,j,2*w,1);
    okno(x-2,y-h+11,3,10,true);r(kamien,x-2,y-9,3,5);
    r(tusz,x-w-2,y-h,2*w+4,7);r(piasek,x-w-1,y-h+1,2*w+2,4);
    for(let j=-w;j<=w-2;j+=6){r(tusz,x+j-1,y-h-4,6,6);r(wapno,x+j,y-h-3,4,6);r(biel,x+j,y-h-3,4,1)}
  }
  function kaplica(){
  // Holy Trinity chapel. Verdigris seams, apse, buttresses, small lantern.
  e(tusz,436,232,36,21);e(piasek,436,231,35,20);
  r(wapno,381,215,58,36);
  for(let i=0;i<6;i++)okno(388+14*i,224-(i===5?4:0),3,18,i%2===0);
  e('#274044',436,212,31,19);e(zima?'#c6e8ed':'#4a9786',436,210,29,18);
  p('#265555',[376,190,438,190,445,231,381,231],tusz);
  p(zima?'#d8eaf2':'#58a893',[376,190,438,190,441,203,378,203]);
  for(let i=379;i<440;i+=8)p(zima?'#96bfca':'#7cc5a5',[i,192,i+2,192,i+6,227,i+4,227]);
  r('#ebba5a',377,189,63,2);r('#382732',401,174,10,16);r('#ffc75a',403,177,6,9);
  p('#34776c',[397,176,405,159,414,176],tusz);r('#be893c',405,153,2,10);r('#f4ba4e',402,156,8,2);
  }
  function donzon(){
  // Romanesque keep. Alternating block courses follow the curved drum.
  const X=239,Y=200;
  e('#24172766',252,266,37,14);
  for(let j=68;j>=0;j--){
    const middle=X+Math.floor(j*.105);
    const cegla=j<29;
    for(let i=-30;i<=30;i++){
      const u=i/30,v=Math.sqrt(1-u*u), y=Y+j+Math.round(v*18);
      const cienki=(j%5===0||(i+32+Math.floor(j/5)%2*6)%12===0);
      const pal=cegla?['#ec8a53','#bd5638','#8e382c','#572938']:['#ffe3ae','#d8b484','#af825d','#65474a'];
      const t=u<-.35?0:u<.19?1:u<.72?2:3;
      r(Math.abs(i)===30?tusz:pal[Math.min(3,t+(cienki?1:0))],middle+i,y,1,2);
    }
  }
  for(const [x,y] of [[218,220],[234,227],[253,225],[266,217],[230,251],[254,252]]){r(kamien,x-1,y,5,9);r('#312332',x,y,3,8);r('#faca74',x,y,1,6)}
  for(const [y,c,w] of [[206,tusz,32],[205,piasek,31],[201,wapno,31],[199,kamien,28],[198,cien,26]] as const)e(c,X,y,w,18);
  for(let i=0;i<18;i++){
    const a=2*Math.PI*i/18;
    const x=Math.round(X+29*Math.cos(a)),y=Math.round(Y+18*Math.sin(a));
    r(kamien,x-4,y-5,8,8);r(wapno,x-4,y-5,6,7);r(biel,x-4,y-6,8,2);
  }
  for(let i=0;i<8;i++){
    const d=Math.round(23*Math.sqrt(1-((i-3.5)/4)**2));
    r(zima?'#b4c6cf':'#647083',X-d,Y-12+i*3,d*2,1);
  }
  proporzec(237,158,43);
  }
  if(q){
    // Project the bases first. Vertical masonry, windows and flags always point up.
    const elementy:{y:number;maluj:()=>void}[]=[];
    const poloz=(x:number,y:number,rysuj:()=>void)=>{
      const v=rotate(x-242,y-154,q);
      elementy.push({y:v.y,maluj:()=>{
        g.save();g.translate(obraz.width/2+v.x,obraz.height/2+v.y);
        rysuj();g.restore();
      }});
    };
    function mur(cx:number,cy:number,dl:number,gr:number,pion=false){
      const stoi=!!(q&1)!==pion;
      const w=stoi?gr:dl,d=stoi?dl:gr;
      poloz(cx,cy,()=>{
        g.rotate(.117);
        if(!stoi){skrzydlo(-w/2,-d/2-18,w,d,21,0);return}
        r(tusz,-w/2-2,-d/2-19,w+4,d+21);
        r(piasek,-w/2,-d/2-18,w,d+19);
        r(dach,-w/2,-d/2-18,w,d);
        for(let i=0;i<d;i+=8){
          r(cien,-w/2,i-d/2-18,w,1);
          r(jasny,-w/2,i-d/2-17,w,1);
        }
        r(jasny,-w/2,-d/2-18,3,d);r(cien,w/2-3,-d/2-18,3,d);
        r(kamien,-w/2,d/2-18,w,3);
        for(let i=0;i<w-9;i+=18)okno(i+10-w/2,d/2-14,3,11,true);
        for(let i=22;i<d-26;i+=49){
          const y=i-d/2-13;
          r(wapno,-6,y,12,10);r(tusz,-3,y+1,6,7);
          p(jasny,[-8,y,0,y-8,8,y,0,y-4],tusz);
        }
      });
    }
    mur(240,78,408,40);mur(225,252,416,36);
    mur(45,136,188,46,true);mur(418,110,50,53);
    for(const [x,y] of [[48,65],[26,139],[22,193],[31,239],[435,129],[420,284]]){
      poloz(x,y,()=>baszta(0,7,12,49));
    }
    poloz(28,166,()=>{r(wapno,-12,-29,24,32);okno(0,-29,7,28,false)});
    poloz(425,233,()=>{g.scale(q&1?.68:1,1);g.translate(-425,-240);kaplica()});
    // The keep rises through the wing. A long roof sorted by its centre
    // would otherwise paint over the tower when viewed from the east.
    const wieza=rotate(245-242,266-154,q);
    poloz(155,181,()=>skrzydlo(-10,-19,20,10,9,.12));
    for(const item of elementy.sort((a,b)=>a.y-b.y))item.maluj();
    g.save();
    g.translate(obraz.width/2+wieza.x-245,obraz.height/2+wieza.y-266);
    donzon();
    g.restore();
    return obraz;
  }
  skrzydlo(47,17,404,40,22,.114);
  skrzydlo(278,32,144,14,9,.114);
  skrzydlo(397,57,51,55,22,.114);
  baszta(437,132,11,45);
  // West gate between two castellated turrets.
  skrzydlo(83,22,196,38,18,1.684);
  for(const [x,y] of [[53,85],[46,123],[39,161]]) {
    p(cien,[x-7,y+6,x-6,y-8,x+6,y-7,x+7,y+8],tusz);
    r(wapno,x-4,y-5,8,9);r('#232130',x-2,y-3,4,6);
    p(jasny,[x-7,y-4,x,y-12,x+6,y-3,x,y-7],tusz);
  }
  baszta(46,66,11,46);baszta(28,147,12,54);
  p(wapno,[15,145,35,147,31,184,11,181],tusz);
  okno(22,152,6,26,false);baszta(23,197,11,38);
  kaplica();
  skrzydlo(149,166,19,10,10,.12);
  skrzydlo(23,187,417,33,23,.122);
  baszta(30,245,11,44);baszta(426,292,11,46);
  donzon();
  // Pennants on the facade, spaced to leave windows legible.
  for(const x of [98,182,308,391]){
    const y=220+Math.round((x-23)*.122);
    p('#8c2941',[x-4,y,x+4,y+1,x+4,y+12,x,y+17,x-4,y+12],tusz);
    r('#fbc558',x-2,y+5,4,4);
  }
  return obraz;
}

// Hand-cut strata and inclusions. Six shared outcrops, each with a winter cap.
export function rudaZelaza(seed:number,zima:boolean) {
  const {obraz,g,wiel:p,owal:e,prost:r,tusz}=plotno(64,54);
  const los=rng(seed*117+45);
  e('#21192755',32,44,31,7);e('#231f3066',33,44,24,5);
  function glaz(x:number,y:number,w:number,h:number,zyla:boolean) {
    g.save();g.translate(x,y);g.scale(w/24,h/24);
    const a=3+Math.floor(los()*8);
    p('#4e4853',[-12,-5,-9,-18,-3,-23,a-4,-24,11,-15,12,-5,7,0,-6,0],tusz);
    p('#847e84',[-11,-6,-8,-17,1,-14,2,-5,-6,-1]);
    p('#b4b1a7',[-8,-18,-3,-22,a-4,-23,10,-15,1,-14]);
    p('#696674',[1,-14,10,-15,7,-8,2,-5]);
    p('#383642',[7,-8,11,-14,11,-5,6,-1,-4,-1]);
    p('#e6ceb1',[-8,-18,-3,-22,2,-22,-3,-20]);
    if(zyla){
      p('#663636',[-9,-10,-4,-17,3,-19,8,-17,5,-12,1,-11,0,-7,-6,-4],tusz);
      p('#c3673d',[-8,-10,-3,-16,5,-17,1,-11,-5,-6]);
      p('#efaf70',[-6,-11,-3,-16,3,-17,0,-14]);
      p('#fbecbc',[-3,-15,0,-16,-2,-13]);
      p('#bb633b',[2,-9,6,-12,7,-9,4,-7]);
      r('#ffcd84',4,-10,2,1);
    }
    if(zima)p('#eff8ff',[-10,-16,-7,-21,-3,-24,a-4,-25,9,-20,11,-15,5,-17,1,-19,-5,-18,-7,-14], '#adbed4');
    g.restore();
  }
  glaz(42,40,30,22+los()*10,false);
  glaz(27+los()*5,41,31+los()*7,29+los()*8,true);
  glaz(15,45,17+los()*5,15+los()*6,seed%2===0);
  glaz(46,46,19+los()*6,16+los()*5,true);
  for(let i=0;i<13;i++) {const x=Math.round(4+los()*54),y=Math.round(45+los()*5);r('#37323f',x,y,3,2);r(i%2?'#ce8052':'#a6998b',x,y,2,1)}
  return obraz;
}
