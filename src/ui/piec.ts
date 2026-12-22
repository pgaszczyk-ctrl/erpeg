import {tx} from '../i18n';
import {piecHulajnogi as piec} from '../quests';
import type {Paliwo} from '../pojazdy/piec';
import {itemAssetUrl} from './itemIcon';
import './piec.css';

const nazwa=(f:Paliwo)=>({
  wegiel:tx('Węgiel','Coal'),drewno:tx('Drewno','Wood'),
  chrust:tx('Chrust','Twigs'),arkion:tx('Arkion','Arkion')
})[f];
const zasieg=(m:number)=>m<1000 ? (m>0 && m<1?'<1':Math.round(m))+' m' :
  (Math.round(m/10)/100).toLocaleString(tx('pl','en'))+' km';

export function zamontujPiec(doloz:(f:Paliwo,n:number)=>boolean){
  const hud=document.getElementById('hud-tel');
  const rurki=hud?.querySelector('.tel-rurki');
  if(!hud || !rurki) return;
  const guzik=document.createElement('button');
  guzik.id='hud-piec';
  guzik.hidden=true;
  guzik.innerHTML=`<span class="tel-rura ogien"><i class="p"></i><span class="kreski"></span>
    <svg viewBox="0 0 12 16" aria-hidden="true">
      <path fill="#ff611e" stroke="#6b1c12" stroke-width=".8" d="M5 1Q11 4 9 9L11 7Q14 15 6 15Q-2 14 2 6L4 9Q7 6 5 1Z"/>
      <path fill="#ffea78" d="M6 6Q12 14 6 14Q2 14 4 10L5 11Z"/>
      <path fill="#fffbd0" d="M6 10Q9 14 6 14Q4 14 6 10Z"/>
    </svg></span>`;
  const poziom=guzik.querySelector<HTMLElement>('i')!;
  rurki.append(guzik);
  const palenisko=document.createElement('button');
  palenisko.id='hud-palenisko';
  palenisko.hidden=true;
  palenisko.title=tx('Piec','Firebox');
  palenisko.setAttribute('aria-label',palenisko.title);
  palenisko.innerHTML=`<svg class="kula" viewBox="0 0 20 20" shape-rendering="crispEdges" aria-hidden="true">
    <path fill="#9d3028" d="M7 1h6v1h2v1h2v2h1v2h1v6h-1v2h-1v2h-2v1h-2v1H7v-1H5v-1H3v-2H2v-2H1V7h1V5h1V3h2V2h2Z"/>
    <path fill="#ef5432" d="M7 1h6v1h2v1h2v2h1v2h1v3h-2V7H3v5H1V7h1V5h1V3h2V2h2Z"/>
    <path fill="#66152a" d="M7 3h6v1h2v2h2v7h-1v2h-2v1H6v-1H4v-2H3V7h1V5h2V4h1Z"/>
    <path fill="#ff9a54" d="M3 5h2V3h2V2h5v1H8v1H6v2H4v2H2V6h1zM16 12h2v2h-1v2h-2v1h-2v-1h1v-1h2Z"/>
    <path fill="#fff3bd" d="M4 4h2v2H4zM7 3h2v1H7zM3 8h1v1H3z"/>
    <path fill="#ee3921" d="M9 4h2v2h2v3h1V8h1v3h1v3h-2v2h-2v1H8v-1H6v-2H5v-4h1V8h1v2h1V8h1Z"/>
    <path fill="#ff8616" d="M9 5h1v2h2v2h1v3h1v-2h1v4h-2v2H7v-2H6v-3h2v1h1V9h1V7H9Z"/>
    <path class="zar-kuli" fill="#ffde32" d="M10 8h1v2h1v3h1v2h-1v1H8v-1H7v-3h1v1h1v-2h1Z"/>
    <path fill="#fffbc6" d="M10 12h1v2h1v1h-1v1H9v-2h1Z"/>
  </svg>`;
  hud.append(palenisko);
  const menu=document.createElement('section');
  menu.id='menu-pieca';
  menu.hidden=true;
  menu.setAttribute('role','dialog');
  const tytul=tx('Do pieca','Add fuel');
  menu.setAttribute('aria-label',tytul);
  menu.innerHTML=`<header><span>${tx('Zasięg','Range')}</span><strong aria-live="polite"></strong><button aria-label="${tx('Zamknij','Close')}">×</button></header><div class="lista"></div>`;
  hud.append(menu);
  const stan=menu.querySelector('strong')!;
  const lista=menu.querySelector<HTMLElement>('.lista')!;
  const abort=new AbortController();
  const otwieracze=[guzik,palenisko];
  for(const b of otwieracze) {
    b.setAttribute('aria-controls',menu.id);
    b.setAttribute('aria-expanded','false');
    b.onclick=()=>menu.hidden?otworz():zamknij();
  }
  const zamknij=()=>{
    menu.hidden=true;
    for(const b of otwieracze) b.setAttribute('aria-expanded','false');
  };
  let ostatnie='';
  function aktualizuj(){
    const f=piec.paliwo;
    const dystans=zasieg(piec.metry);
    if(stan.textContent!==dystans) stan.textContent=dystans;
    // Show occupied slots even when the last piece has left the backpack.
    const opcje=f ? [piec.opcja(f)] : piec.opcje();
    const klucz=opcje.map(o=>[o.f,o.ile,o.max,o.zajete,o.zapas].join('/')).join('|');
    if(klucz===ostatnie) return;
    ostatnie=klucz;
    lista.replaceChildren();
    if(!opcje.length) lista.textContent=tx('Brak opału','No fuel');
    for(const o of opcje){
      const w=document.createElement('div');
      w.dataset.paliwo=o.f;
      const t=nazwa(o.f);
      const img=new Image();
      img.src=import.meta.env.BASE_URL+itemAssetUrl(o.f==='arkion'?'odlamek_komety':o.f);
      img.alt='';
      const label=document.createElement('div');
      label.innerHTML=`<b>${t}</b><span>${o.zajete}/${o.limit}</span>`;
      label.title=tx(`W piecu ${o.zajete}/${o.limit} · Dostępne ${o.ile}`,`Loaded ${o.zajete}/${o.limit} · Available ${o.ile}`);
      label.setAttribute('role','group');
      label.setAttribute('aria-label',t+' · '+label.title);
      w.append(img,label);
      for(const n of o.max>1?[1,o.max]:[1]){
        const b=document.createElement('button');
        b.disabled=!o.max;
        b.textContent='+'+n;
        b.title=t+' +'+n+(o.max?' · +'+zasieg(o.zasieg(n)-piec.metry):'');
        b.setAttribute('aria-label',b.title);
        if(n>1) b.className='pelny';
        b.onclick=()=>{
          if(menu.hidden) return;
          doloz(o.f,n);
          aktualizuj();
        };
        w.append(b);
      }
      lista.append(w);
    }
  }
  function otworz(){
    if(guzik.hidden || hud?.matches('.dim,.off')) return;
    ostatnie='!';
    aktualizuj();
    for(const b of otwieracze) b.setAttribute('aria-expanded','true');
    menu.hidden=false;
  }
  menu.querySelector('button')!.onclick=zamknij;
  document.addEventListener('pointerdown',e=>{
    if(!menu.hidden && !menu.contains(e.target as Node) && !otwieracze.some(b=>b.contains(e.target as Node))) zamknij();
  },{capture:true,signal:abort.signal});
  document.addEventListener('keydown',e=>{
    if(!menu.hidden && e.key==='Escape'){ e.stopImmediatePropagation(); e.preventDefault(); zamknij(); }
  },{capture:true,signal:abort.signal});
  let ostatni=-1, co=0;
  function pokaz(aktywny:boolean){
    if (!aktywny) {
      if(!guzik.hidden){palenisko.hidden=guzik.hidden=true;zamknij();ostatni=-1;}
      return;
    }
    palenisko.hidden=guzik.hidden=false;
    const procent=Math.min(100,Math.ceil(piec.udzial*100));
    if(procent!==ostatni){
      ostatni=procent;
      poziom.style.height=procent+'%';
      guzik.classList.toggle('pusty',!procent);
      guzik.classList.toggle('malo',procent<=15);
      guzik.title=tytul+' · '+(procent?procent+'%':tx('Brak paliwa','Empty'));
      guzik.setAttribute('aria-label',guzik.title);
    }
    if(!menu.hidden && performance.now()>co){
      co=performance.now()+150;
      aktualizuj();
    }
  }
  return {pokaz,otworz,usun:()=>{abort.abort();menu.remove();palenisko.remove();guzik.remove();}};
}
