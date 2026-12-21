// A contact sheet in motion. Imports the exact game paths, timing and areas.
// No independent combat simulation or login.
import {drawGryzel,frame} from '../../src/astral/demon';
import {effects,type Brush} from '../../src/astral/effects';
import {droplets} from '../../src/astral/siphon';
import {motion,pivot,attacks,ease,danger} from '../../src/astral/motion';
import {terrain,haze} from '../../src/astral/art';
import {ORIGIN_X,plan} from '../../src/astral/cave';
import {renderuj,E} from '../../src/chibi/rysownik';
const info=[
  'Odejdź za plecy demona, gdy uniesie prawe ostrze.',
  'Zejdź z toru szarży. Gryzel przebiegnie za miejsce, w którym cię zauważył.',
  'Gdy Gryzel podkurczy nogi i wzbije się w powietrze, odejdź z miejsca, w którym stoisz.',
  'Każdy zraniony gracz przywraca Gryzlowi 7 HP. Przy czterech trafionych może odzyskać 28 HP.',
  'Podejdź bliżej. W środku pierścienia fala cię nie dosięgnie.',
  'Gdy Gryzel podnosi ostrza, spójrz w górę. Spada siedem głazów. Odłamki po uderzeniu są nieszkodliwe.',
  'Gdy Gryzel skręci tułów i odciągnie ogon, odskocz. Za jego plecami też możesz oberwać.'
];
import {drawOby,frame as old} from '../../src/astral/oby';
import {demons,demonName,type DemonId} from '../../src/astral/demons';
const tips=[
  'Step behind the demon before the blade swings.',
  'Move out of the charge lane. Grisel rushes past your original position.',
  'Leave the landing zone. Grisel is out of reach while high in the air.',
  'Grisel recovers 7 HP per wounded player, up to 28 HP for four players.',
  'Stay close. The centre of the ring is safe.',
  'Seven boulders fall as Grisel raises his blades. Move away from the centre and avoid the outer six.',
  'Jump back when Grisel twists. His tail also hits behind him.'
];
document.body.innerHTML=`<main><header><small></small><h1></h1><em></em><button id="lang"></button></header>
<canvas width="1080" height="744"></canvas>
<section><nav id="boss"><button></button><button>Oby</button><button></button></nav>
<nav id="modes"></nav><nav id="attacks"></nav><nav id="outcome"><button></button><button></button></nav><h2></h2><p></p><footer><button></button><input type="range" min="0" max="9999"><button></button></footer></section></main>`;
const el=(s:string)=>document.querySelector(s)! as HTMLElement;
const canvas=document.querySelector('canvas')!,c=canvas.getContext('2d')!,sheet=document.createElement('canvas');
sheet.width=frame.w;sheet.height=frame.h;
const other=document.createElement('canvas');other.width=old.w;other.height=old.h;
const map=terrain(plan(3),3);
const hero=renderuj({styl:'A',plec:'m',fryz:'krotkie',bron:'miecz',calyStroj:true,kolory:{skora:'#edbb99',wlosy:'#583426',mundur:'#417996',spodnie:'#513a32',szal:'#ddac4c'}},.7,0,80);
const man=document.createElement('canvas');man.width=hero.w;man.height=hero.h;
man.getContext('2d')!.putImageData(new ImageData(hero.px,hero.w,hero.h),0,0);
const btn=el('footer button'),bar=document.querySelector('input')!;
let dodge=false;
let index=0,mode=0,phase=0,play=true,prev=0,who=0,en=false;
const tr=(a:string,b:string)=>en?b:a;
const name=(id:DemonId)=>demonName(id,en?'en':'pl');
const duration=()=>mode===4?4800:mode===5?4200:mode===3?3150:mode===0?10000:6400;
const modes=['Model','Marsz','Lot','Ataki','Ciosy','Zwrot'],english=['Model','Walk','Fly','Attacks','Hits','Turn'];
function refresh(){
  const title=who===2?name('Gryzel')+'  ·  Oby':who===1?'Oby':name('Gryzel');
  document.title=title+' | EXP-LORE';document.documentElement.lang=tr('pl','en');
  el('h1').textContent=title;
  el('small').textContent='EXP-LORE　 /　 '+tr('BESTIARIUSZ','BESTIARY');
  el('em').textContent=who===2?tr('Wspólna skala','Same scale'):(who===0?tr('4,25','4.25'):tr('3,5','3.5'))+tr(' × bohater',' × hero');
  el('#lang').textContent=tr('EN','PL');
  canvas.ariaLabel=title+tr(' i bohater w tej samej skali',' and hero at the same scale');
  bar.ariaLabel=tr('Pozycja animacji','Animation position');
  bar.max=String(duration()-1);
  el('h2').textContent=mode===3?attacks[index][en?1:0]:[tr('Widok modelu','Model view'),tr('Krok i praca ramion','Stride and arm swing'),tr('W locie','Flight'),tr('Cztery reakcje na trafienie','Four hit reactions'),tr('Przeniesienie ciężaru','Weight transfer')][mode];
  el('p').textContent=mode===3?(en?tips:info)[index]:tr('Przeciągnij palcem po modelu, żeby obrócić widok.','Drag across the model to rotate the view.');
  if(mode===4)el('p').textContent=tr('Lewy bark, prawy bark, odrzut tułowia i ugięcie kolan po ciężkim ciosie.','Left shoulder, right shoulder, recoil and a heavy stagger.');
  if(mode===5)el('p').textContent=tr('Gryzel stawia stopę, zarzuca ramieniem i wyrównuje obrót ogonem.','Grisel shifts his weight, swings his arm and balances with his tail.');
  if(mode===0)el('p').textContent=tr('Przeciągnij palcem, żeby obejrzeć model. Przycisk Zwrot pokazuje ruch podczas walki.','Drag to inspect the model. Select Turn to see the combat movement.');
  el('#outcome').hidden=mode!==3||index!==3;
  el('#outcome button').textContent=tr('Trafienie','Hit');
  el('#outcome button:last-child').textContent=tr('Unik','Dodge');
  el('#outcome button').setAttribute('aria-pressed',String(!dodge));
  el('#outcome button:last-child').setAttribute('aria-pressed',String(dodge));
  el('#attacks').hidden=mode!==3;
  Array.from(el('#modes').children).forEach((b,i)=>{(b as HTMLElement).hidden=who!==0&&i>=3});
  el('#boss button:first-child').textContent=name('Gryzel');
  el('#boss button:last-child').textContent=tr('Obaj','Both');
  el('footer button:last-child').textContent=tr('Od początku','Restart');
  playing(play);
  for(const [j,key] of ['#modes','#attacks','#boss'].entries())Array.from(el(key).children)
    .forEach((b,k)=>{
      b.setAttribute('aria-pressed',String(k===[mode,index,who][j]));
      if(j===0)b.textContent=(en?english:modes)[k];
      if(j===1){const label=attacks[k][en?1:0];b.setAttribute('aria-label',label);b.setAttribute('title',label)}
    });
}
function select(next:number,i=0){mode=next;index=i;phase=next===0?859:0;refresh()}
el('#outcome').querySelectorAll('button').forEach((button,j)=>button.onclick=()=>{
  dodge=j===1;phase=1190;playing(true);refresh();
});
el('#lang').onclick=()=>{en=!en;refresh()};
el('#boss').querySelectorAll('button').forEach((button,j)=>button.onclick=()=>{
  who=j;if(who!==0&&mode>=3){mode=0;phase=859}if(mode===0)playing(false);refresh();
});
for(const [group,items] of [modes,attacks.map(a=>a[0])].entries())items.forEach((title,i)=>{
  const b=document.createElement('button');b.textContent=group?String(i+1):title;
  b.onclick=()=>{select(group?3:i,group?i:0);playing(mode!==0)};el(group?'#attacks':'#modes').append(b);
});
function playing(p:boolean){play=p;btn.textContent=mode===0&&who===0?tr('Pokaż zwrot','Show turn'):p?tr('Wstrzymaj','Pause'):tr('Odtwórz','Play')}
btn.onclick=()=>{if(mode===0&&who===0){select(5);playing(true)}else playing(!play)};
el('footer button:last-child').onclick=()=>{phase=mode===0?859:0;playing(mode!==0)};
bar.oninput=()=>{playing(false);phase=+bar.value};
let drag=0;
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);playing(false);
  drag=phase/duration()-e.clientX/canvas.clientWidth;
};
canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))phase=(drag+e.clientX/canvas.clientWidth+3)%1*duration()};
function figure(x:number,y:number,height:number){
  const k=height/Math.cos(E)/80;
  c.fillStyle='#10091dbf';c.beginPath();c.ellipse(x,y,height*.36,height*.112,0,0,7);c.fill();
  c.drawImage(man,x-hero.ox*k,y-hero.oy*k,hero.w*k,hero.h*k);
}
function poseView(){
  const f=phase/duration(),turn=mode===5?(phase<2100?pivot(.25,2.95,phase-470):pivot(2.95,.25,phase-2570)):null;
  const facing=turn?.facing??(mode===4?1.39:Math.PI/2-.54+f*2*Math.PI);
  const impact=mode===4?{kind:Math.floor(phase/1200),age:phase%1200-340}:undefined;
  const flight=mode===2,lift=flight?5+.85*Math.sin(f*12*Math.PI):0;
  const height=who===2?(flight?50:64):flight?68:88,py=flight?554:537;
  c.save();
  c.drawImage(map,2*ORIGIN_X-190,168,380,264,0,0,1080,744);
  c.fillStyle='#130d2ac4';c.fillRect(0,0,1080,744);
  haze(c,540,340,468,'#a182d547');
  c.translate(540,508);c.scale(1,.38);
  for(const r of [399,420]){
    c.strokeStyle='#edc59365';c.lineWidth=2;c.beginPath();c.arc(0,0,r,0,7);c.stroke();
  }
  for(let i=0;i<32;i++){
    c.rotate(Math.PI/16);c.fillStyle=i%4?'#eabb846b':'#ffe3bd';
    c.fillRect(-2,397,4,i%4?10:21);
  }
  c.restore();
  function show(id:DemonId,px:number){
    const oby=id==='Oby',texture=oby?other:sheet,box=oby?old:frame;
    const sc=height*demons[id].height/box.height;
    c.save();c.translate(px,py);c.scale(1,.38);
    const dark=c.createRadialGradient(0,0,12,0,0,187);dark.addColorStop(0,'#10081edb');dark.addColorStop(1,'#10081e00');
    c.fillStyle=dark;c.fillRect(-190,-190,380,380);c.restore();
    (oby?drawOby:drawGryzel)(texture.getContext('2d')!,phase+380,{lift,facing,turn:turn?.turn,impact,walk:mode===1,wind:0,slam:0},0);
    c.save();c.imageSmoothingEnabled=false;
    c.drawImage(texture,px-box.w*.5*sc,py-box.feet*sc-lift*height*.22,box.w*sc,box.h*sc);
    c.restore();
  }
  if(who!==1)show('Gryzel',who===2?252:589);
  if(who!==0)show('Oby',who===2?811:589);
  figure(who===2?522:138,py+10,height);
}
function paint(t:number){
  const dt=Math.max(0,Math.min(60,t-prev));prev=t;
  if(play){
    phase+=dt;
    if(phase>=duration()){if(mode===3)select(3,(index+1)%7);else phase-=duration()}
  }
  bar.value=String(phase);
  if(mode===3)attackView();else poseView();
  requestAnimationFrame(paint);
}
function attackView(){
  const x=index===5?-12:index===3?-19:-9,y=3;
  const m=index===3?8.85:index===5?10.3:12.4;
  const to=[[-4,3],[-21,3],[x,y],[4,3],[6,3],[7,3],[-5,3]][index];
  const pose=motion({attack:index,seq:index,start:0,from:{x:index===3?-1:13,y:index===5?-11:3},target:{x,y},to:{x:to[0],y:to[1]}},phase);
  const originX=index===3?507:540,originY=index===5?553:index===3?412:449;
  c.save();c.translate(originX,originY);c.drawImage(map,2*ORIGIN_X-120,193,240,170,-originX,-originY,1080,744);
  c.fillStyle='#10091b55';c.fillRect(-originX,-originY,1080,744);
  haze(c,0,-115,365,'#b3779940');
  const css=(n:number)=>'#'+n.toString(16).padStart(6,'0');
  const xy=([x,y,z]:[number,number,number]):[number,number]=>[m*x,m*(y*.66-z)];
  const brush:Brush={
    dot(v,r,color,alpha){
      c.fillStyle=css(color);c.globalAlpha=alpha;c.beginPath();c.arc(...xy(v),m*r,0,Math.PI*2);c.fill();
    },
    line(v,w,r,color,alpha){
      c.strokeStyle=css(color);c.lineWidth=m*r;c.globalAlpha=alpha;
      c.beginPath();c.moveTo(...xy(v));c.lineTo(...xy(w));c.stroke();
    },
    tri(v,w,u,color,alpha){
      c.fillStyle=css(color);c.globalAlpha=alpha;c.beginPath();c.moveTo(...xy(v));c.lineTo(...xy(w));c.lineTo(...xy(u));c.closePath();c.fill();
    }
  };
  const px=pose.x*m,py=pose.y*m*.66;
  c.fillStyle='#0c001bcc';c.beginPath();c.ellipse(px,py,94-pose.lift*3,18,0,0,7);c.fill();
  c.save();effects(brush,pose,index,{x:1,y:0},.66);c.restore();
  c.imageSmoothingEnabled=false;
  drawGryzel(sheet.getContext('2d')!,phase,pose,index);
  const sc=demons.Gryzel.height*12*Math.cos(E)*m/1.92/frame.height;
  c.drawImage(sheet,px-frame.w*.5*sc,py-frame.feet*sc-pose.lift*m,frame.w*sc,frame.h*sc);
  const step=index===3&&dodge?ease((phase-1560)/390):0;
  const heroPos={x,y:y+step*10};
  figure(heroPos.x*m,heroPos.y*m*.66,sc*frame.height/demons.Gryzel.height);
  if(index===3){
    const connected=pose.hit>=0&&pose.shapes.some(s=>danger(s,heroPos));
    if(connected)droplets(brush,heroPos,pose,pose.hit);
    // Example HP for the standalone viewer. Live HP comes from the room.
    const gain=connected&&pose.hit>530?7:0;
    c.restore();c.save();
    c.globalAlpha=1;c.fillStyle='#160f20e6';c.fillRect(382,625,316,69);
    c.textAlign='center';c.font='bold 24px sans-serif';c.fillStyle='#ffe2ad';
    c.fillText(name('Gryzel')+'   '+(300+gain)+' / 480 HP',540,657);
    c.fillStyle='#64455c';c.fillRect(411,671,258,8);
    c.fillStyle='#c13b5e';c.fillRect(411,671,258*(300+gain)/480,8);
    if(pose.hit>120&&(!connected||gain)){
      c.fillStyle=gain?'#adffbd':'#ffe6b7';c.font='bold 31px sans-serif';
      c.shadowColor='#210d20';c.shadowBlur=6;
      c.fillText(gain?'+7 HP':tr('Unik','Dodge'),originX+(gain?px:heroPos.x*m),originY+(gain?py-229:heroPos.y*m*.66-79));
    }
  }
  c.restore();
}
select(5);requestAnimationFrame(paint);
