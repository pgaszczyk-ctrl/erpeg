import {tx} from '../i18n';
import {rotate} from '../map/obrot';
import {type Run} from './cave';
import {portal,PORTAL_W,PORTAL_H} from './portal';

function tag<K extends keyof HTMLElementTagNameMap>(type:K,cls:string,content=''){
  const node=document.createElement(type);
  node.className=cls;
  node.textContent=content;
  return node;
}
function icon(){
  const image=tag('canvas','rf-icon');
  image.width=PORTAL_W;image.height=PORTAL_H;
  image.setAttribute('aria-hidden','true');
  portal(image.getContext('2d')!,0);
  return image;
}
function button(op:string,name:string,act:()=>void,secondary=false){
  const b=tag('button',secondary?'c-btn c-muted':'c-btn',name);
  b.type='button';b.dataset.op=op;b.onclick=act;
  return b;
}
function arrow(dx:number,dy:number,q:number){
  const p=rotate(dx,dy,q);
  return Math.round(Math.atan2(p.y,p.x)*4/Math.PI)*45+'deg';
}
function text(node:HTMLElement,value:string){
  if(node.textContent!==value)node.textContent=value;
}

export function surfaceHud(queue:(cmd:{op:string})=>void){
  const hud=tag('div','rf-plate'),title=tag('strong','rf-title'),sub=tag('div','rf-sub');
  const copy=tag('div','rf-copy'),actions=tag('div','rf-actions');
  const time=tag('b','rf-time'),meter=tag('div','rf-meter'),bar=tag('div','rf-fill');
  const yes=button('yes',tx('Wchodzę','Enter'),()=>queue({op:'yes'}));
  const no=button('no',tx('Zostaję','Stay'),()=>queue({op:'no'}),true);
  const enter=button('enter',tx('Wejdź','Enter'),()=>queue({op:'enter'}));
  const cancel=button('close','×',()=>queue({op:'close'}),true);
  cancel.ariaLabel=tx('Zamknij szczelinę','Close the rift');
  cancel.title=cancel.ariaLabel;
  hud.id='rift-hud';hud.hidden=true;
  meter.setAttribute('aria-hidden','true');
  time.setAttribute('role','timer');
  meter.append(bar);
  copy.append(title,sub);actions.append(yes,no,enter,cancel);
  hud.append(icon(),copy,time,meter,actions);
  const mode=(stage:string)=>{
    if(hud.dataset.stage!==stage){
      hud.dataset.stage=stage;
      hud.setAttribute('role',stage==='ask'?'dialog':'region');
      hud.ariaLabel=stage==='ask'?tx('Wejście do szczeliny','Enter the rift'):tx('Szczelina','Rift');
    }
    hud.hidden=false;
  };
  return {
    hud,
    notice(s:string){
      mode('notice');text(title,s);
      yes.hidden=no.hidden=enter.hidden=cancel.hidden=true;
    },
    ask(r:Run,seat:string,left:number){
      mode('ask');
      yes.hidden=no.hidden=false;enter.hidden=cancel.hidden=true;
      const ready=!!r.squad[seat].yes;
      const squad=Object.values(r.squad);
      yes.disabled=ready;
      text(title,ready?tx('Czekamy na drużynę','Waiting for the party'):tx('Wejść do szczeliny?','Enter the rift?'));
      text(sub,tx('Automatyczne wejście za','Automatic entry in'));
      text(yes,ready?tx('Gotowi ','Ready ')+squad.filter(s=>s.yes).length+'/'+squad.length:tx('Wchodzę','Enter'));
      text(time,Math.ceil(Math.max(left,0)/1000)+' s');
      bar.style.transform='scaleX('+Math.min(1,Math.max(left,0)/15000)+')';
    },
    gate(dx:number,dy:number,metres:number,q:number,leader:boolean,near:boolean){
      mode('gate');
      yes.hidden=no.hidden=true;enter.hidden=!near;cancel.hidden=!leader;
      text(title,tx('Szczelina','Rift'));
      sub.style.setProperty('--rf-dir',arrow(dx,dy,q));
      text(sub,Math.round(metres)+' m');
    },
  };
}

export function journeyHud(hud:HTMLElement,leave:()=>void){
  const title=tag('strong','rf-title'),sub=tag('div','rf-sub'),copy=tag('div','rf-copy');
  const image=tag('img','rf-icon'),back=button('leave',tx('Wróć','Return'),leave,true);
  const time=tag('div','rf-return');
  image.alt='';image.src=import.meta.env.BASE_URL+'items/rycerski.png';
  copy.append(title,sub,time);hud.replaceChildren(image,copy,back);
  hud.setAttribute('role','region');hud.ariaLabel=tx('Wyprawa','Expedition');
  hud.hidden=false;
  function show(stage:string,primary:string,secondary=''){
    if(hud.dataset.stage!==stage){
      hud.dataset.stage=stage;
      back.hidden=stage==='drop';
      copy.hidden=stage==='walk';
      image.hidden=stage==='walk'||stage==='drop'||stage==='scroll';
      if(stage==='result'||stage==='drop')image.src=import.meta.env.BASE_URL+'items/ksiega.png';
    }
    text(title,primary);text(sub,secondary);
  }
  return {
    walk(){show('walk','')},
    scroll(s:string){show('scroll',s);text(time,'')},
    drop(title:string,detail:string,seconds:number){
      show('drop',title,detail);
      text(time,seconds>0?tx('Powrót przez szczelinę za ','Return through the rift in ')+seconds+' s':tx('Powrót…','Returning…'));
    },
    alert(s:string){show('alert',s)},
    battle(name:string,hp:number,max:number,move:string,leech:number){
      show('fight',name+'   '+Math.ceil(hp)+' / '+max+(leech>0?'  +'+Number(leech.toFixed(2))+' HP':''),move);
    },
    result(s:string){show('result',s)},
  };
}
