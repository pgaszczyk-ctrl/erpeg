import {offline,rpc} from '../api'
import {stacje,type Port} from './registry'
import type {F07} from './stan'

type Action='jump'|'return'|'book'|'finish'|'cancel'|'mount'|'collect'
interface Overview {
 closed?:boolean;open:boolean;ports:string[];direct:string[];home:string;money:number;due:number;now:string;event:boolean;trade:boolean
 ticket?:{from:string;to:string;ready:string;price:number;cargo:boolean}
 stone?:{from:string;to:string;until:string;fee:number}
}
interface Quote extends Overview {
 fare:number;seconds:number;legs?:[string,string,number][];cost?:number;fee?:number;link?:string;available:boolean
}
interface Receipt{money:number;rev:string;landing?:{m:string;x:number;y:number;s:number}}
interface Callbacks{
 token:string;f:F07;current:()=>boolean;save:()=>Promise<unknown>;hold:(on:boolean)=>void
 prepare:(p:Port)=>Promise<(at:NonNullable<Receipt['landing']>)=>void>
 apply:(r:Receipt)=>void
}
const coins=(v:number)=>v.toLocaleString('pl-PL')+' monet'
const duration=(s:number)=>{const n=Math.ceil(s/60);return (n>=60?Math.floor(n/60)+' godz. ':'')+n%60+' min'}
const label=(id:string)=>stacje.get(id)?.name??id
const normalize=(v:string)=>v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ł','l')
const node=<K extends keyof HTMLElementTagNameMap>(tag:K,text='')=>{
 const el=document.createElement(tag);el.textContent=text;return el
}
export async function consolePort(from:Port,h:Callbacks){
 const box=node('dialog')
 box.id='sieci-portow'
 box.setAttribute('aria-label','Kondensator')
 const top=node('header'),body=node('section'),exit=node('button','Zamknij')
 top.append(node('b','Kondensator · '+from.name),exit)
 box.append(top,body)
 document.body.append(box)
 let busy=false
 const closed=new Promise<void>(resolve=>{box.onclose=()=>{box.remove();resolve()}})
 exit.onclick=()=>box.close()
 box.oncancel=e=>{if(busy)e.preventDefault()}
 box.showModal()
 function message(t:string){body.replaceChildren(node('p',t))}
 function button(t:string,run:()=>void,disabled=false){
  const b=node('button',t);b.disabled=disabled;b.onclick=run;body.append(b);return b
 }
 function call<T>(op:string,to:string|null=null,amount=0,link?:string,request?:string){
  if(offline.demo||!h.current())throw Error('Sesja jest niedostępna.')
  return rpc<T>('port_trip_v1',{p_token:h.token,p_from:from.id,p_to:to,p_op:op,p_rev:h.f.portRev??null,
   p_amount:amount,p_link:link??null,p_request:request??null},false,undefined,AbortSignal.timeout(12000))
 }
 function check(r:Overview){
  if(r.closed)throw Error('Bilet Eryka został wykorzystany. Sieć nie przyjmuje teraz nowych podróżnych.')
  if(!h.current()||!box.open)throw Error('Sesja została zamknięta.')
 }
 function failure(e:unknown){
  if(box.open)message(e instanceof Error&&e.message&&!/port_trip|PGRST|function|timeout|request/i.test(e.message)?e.message:'Sieć jest chwilowo niedostępna.')
 }
 async function transact(action:Action,to:string|null,amount:number,link?:string){
  if(busy||!box.open||!h.current())return
  exit.disabled=busy=true;h.hold(true)
  message('Sprawdzam połączenie…')
  let uncertain=false
  try{
   const move=action==='finish'||action==='jump'||action==='return'
   const arrive=move?await h.prepare(stacje.get(to!)!):null
   if(!h.current()||await h.save()!==true)throw Error('Nie udało się zapisać gry. Spróbuj ponownie.')
   const request=crypto.randomUUID()
   const send=()=>call<Receipt>(action,to,amount,link,request)
   uncertain=true
   const receipt=await send().catch(()=>send())
   if(!h.current()||!receipt.rev||!Number.isSafeInteger(receipt.money)||!!receipt.landing!==move)throw Error()
   h.apply(receipt)
   if(arrive&&receipt.landing){arrive(receipt.landing);box.close();return}
   uncertain=false
   exit.disabled=busy=false;h.hold(false)
   await list()
  }catch(e){
   if(uncertain){
    try{
     const state=await call<{unchanged?:boolean}>('check')
     if(state.unchanged)uncertain=false
    }catch{ /* no proof of rollback, keep saves locked */ }
   }
   if(uncertain){
    message('Nie udało się potwierdzić operacji. Wczytaj ponownie postać, aby sprawdzić saldo i bilet.')
    button('Wczytaj ponownie',()=>location.reload())
   }else{h.hold(false);exit.disabled=busy=false;failure(e)}
  }
 }
 async function quote(p:Port){
  message('Sprawdzam taryfę…')
  try{
   const q=await call<Quote>('quote',p.id);check(q);box.scrollTop=0
   body.replaceChildren(node('h3',from.name+' → '+p.name+' · '+p.country))
   if(p.virtual)body.append(node('p','Celem jest dziedziniec przewoźnika. Dostępna jest tylko okolica hali.'))
   if(q.legs){
    for(const [mode,to,cost] of q.legs)body.append(node('div',mode+' → '+to+' · '+coins(cost)))
    body.append(node('p','Jeden bilet · '+duration(q.seconds)+'. Możesz wyjść z gry i dokończyć podróż w tej hali.'))
    if(q.trade&&!q.stone)body.append(node('p','Przewieziesz kamień. Oprawa kosztuje 3 000 monet. Za przejście innego gracza dostaniesz '+coins(q.fee!)+'.'))
    button('Kup przejazd · '+coins(q.cost!),()=>transact('book',p.id,-q.cost!),q.money<q.cost!)
   }else body.append(node('p','Brak zwykłej trasy. Wycena według odległości i czasu jazdy dyliżansem.'))
   body.append(node('p',q.event?'Wielki Rezonans · bez opłaty':q.link?'Kamień podróżnika':'Kurs przewoźnika · raz na 24 godziny'))
   button('Teleportuj · '+coins(q.fare),()=>transact('jump',p.id,-q.fare,q.link),!q.available||q.money<q.fare)
   body.append(node('p','Masz '+coins(q.money)+(q.available?'':'. Dzisiejszy kurs został wykorzystany.')))
   button('Wróć do katalogu',list)
  }catch(e){failure(e)}
 }
 async function list(){
  message('Otwieram katalog…')
  try{
   const s=await call<Overview>('list');check(s);box.scrollTop=0
   body.replaceChildren(node('p','Sakiewka · '+coins(s.money)))
   if(s.due)button('Odbierz prowizje · '+coins(s.due),()=>transact('collect',null,s.due))
   if(s.ticket){
    const t=s.ticket,left=Math.ceil((Date.parse(t.ready)-Date.parse(s.now))/1000)
    body.append(node('h3',label(t.from)+' → '+label(t.to)),node('p',left>0?'Pozostało '+duration(left)+'. Wróć do tej hali po zakończeniu przejazdu.':'Przejazd gotowy.'))
    if(left>0)button('Sprawdź czas',list)
    else button('Dokończ podróż',()=>transact('finish',t.to,0),t.from!==from.id)
    button('Anuluj i odzyskaj '+coins(t.price),()=>transact('cancel',null,t.price))
    return
   }
   if(s.home!==from.id)button('Pieczęć · wróć bezpłatnie do '+label(s.home),()=>transact('return',s.home,0))
   if(s.stone){
    const stone=s.stone
    body.append(node('p','Kamień · '+label(stone.from)+' → '+label(stone.to)+' · do '+new Date(stone.until).toLocaleString('pl-PL')))
    if(s.trade&&stone.to===from.id){
     body.append(node('p','Udostępnij połączenie na 72 godziny. Prowizja wynosi '+coins(stone.fee)+' za przejście, do 6 różnych kont.'))
     button('Osadź i udostępnij · 3 000 monet',()=>transact('mount',null,-3000),s.money<3000)
    }
   }
   if(!s.open){body.append(node('p','Nowe kursy są wstrzymane.'));return}
   const input=node('input'),options=node('div')
   input.type='search';input.placeholder='Znajdź miasto lub kraj';input.setAttribute('aria-label',input.placeholder)
   body.append(node('h3',s.event?'Wielki Rezonans · darmowe przejścia':'Dokąd podróżujesz?'),input,options)
   const direct=new Set(s.direct)
   const ports=s.ports.flatMap(id=>stacje.get(id)??[]).sort((a,b)=>Number(direct.has(b.id))-Number(direct.has(a.id))||a.name.localeCompare(b.name,'pl'))
   function draw(){
    const filter=normalize(input.value.trim())
    const matches=ports.filter(p=>normalize(p.name+' '+p.country+' '+p.ident).includes(filter))
    options.replaceChildren(node('small','Dostępne kierunki · '+matches.length))
    for(const p of matches.slice(0,30)){
     const row=node('button',p.name+' · '+p.country+(direct.has(p.id)?' · także przejazd':'')+(p.virtual?' · hala':''))
     row.onclick=()=>quote(p); options.append(row)
    }
    if(matches.length>30)options.append(node('p','Wpisz nazwę, żeby zawęzić wyniki.'))
   }
   input.oninput=draw;draw()
  }catch(e){failure(e)}
 }
 try{
  if(offline.demo||await h.save()!==true)throw Error('Zaloguj się i zapisz postać, aby wejść do sieci.')
  if(box.open)await list()
 }catch(e){failure(e)}
 return closed
}
