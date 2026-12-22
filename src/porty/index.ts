import {archiwum,para,wezly,przewoznik} from './dostep'
import {session,saveNow} from '../quests'
import {poziomPostaci} from '../content/historia'
import {unlocked} from '../kampania/gra/szczelina/przebieg'
import {getMap} from '../travel'
import {PX_PER_M as M,type CityMap} from '../map/CityMap'
import type {InteractionTarget} from '../interaction'
import type {DialogRequest,QuestInfo} from '../scenes/GameScene'
import type {Player} from '../objects/Player'
import {resetKeys,resetTouch} from '../controls'
import {porty,portyW,mapyPortow,stacje,type Port} from './registry'
import {rozpocznij,przejscie,odbierz,type F07} from './stan'
import tekst from './dialogi.json'
import './port.css'
import {consolePort} from './siec'
import {OSTROSC} from '../screen'

type XY={x:number;y:number}
type Host={
 sc:Phaser.Scene; city:CityMap; player:Player; dialog:(d:DialogRequest)=>void
 toast:(t:string)=>void; can:()=>boolean; ready:()=>boolean; windowOpen:()=>boolean; save:()=>Promise<unknown>; hold:(v:boolean)=>void
 hala:(v:boolean)=>void; restart:(city:CityMap)=>void; hud:()=>void
}
const dyst=(p:XY,q:XY)=>Math.hypot(p.x-q.x,p.y-q.y)/M
const tytul='Druga strona planu'
const cele={
 mira:'Zejdź do portu i porozmawiaj z Mirą przy pulpicie.',
 bilet:'Ustaw kręgi kondensatora i użyj biletu Eryka.',
 tablica:'Sprawdź tablicę przy schodach do portu.',
 archiwum:'Zejdź do hali. Po lewej poszukaj archiwum Bruna.',
 alma:'Porozmawiaj z Almą przy gnieździe po prawej.',
 powrot:'Wróć pieczęcią przy środkowym pulpicie.',
 zloz:'Przy pulpicie Miry połącz obie części żetonu.',
 gotowe:'Plan przeprawy jest w dzienniku.'
}
const xy=(c:CityMap,g:{lat:number;lon:number})=>c.fromLatLon(g.lat,g.lon)
function wejscie(c:CityMap,p:Port,i=0){
 const a=xy(c,p.doors[i])
 return c.isFree(a.x,a.y,4,4)?a:c.freeNear(a.x,a.y)
}
export class Porty{
 private dead=false
 private pending=false
 private modal?:HTMLIFrameElement
 private tag?:Phaser.GameObjects.Text
 private next=0
 private get f(){return session.story.f07}
 private get s(){return session.story.piec?.szczelina}
 constructor(private h:Host){
  h.sc.events.once('shutdown',()=>{this.dead=true;this.modal?.remove();this.tag?.destroy()})
 }
 private get open(){if(!this.f&&import.meta.env.VITE_F07==='0')return false;const p=this.s?.progress;return !!p&&Array.isArray(p.marks)&&unlocked(p,poziomPostaci(session.exp))&&!this.h.city.loch}
 private near(){
  const {city,player}=this.h
  const local=mapyPortow.get(city.id)
  const {lat,lon}=city.toLatLon(player.x,player.y)
  const dx=.002/Math.max(.01,Math.cos(lat*Math.PI/180))
  const candidates=local?.virtual?[local]:portyW({minLat:lat-.002,maxLat:lat+.002,minLon:lon-dx,maxLon:lon+dx})
  // A distant active F07 goal still needs a direction outside the local cells.
  if(!candidates.length)candidates.push(porty[0])
  const sites=candidates.flatMap(p=>p.doors.map((g,i)=>({p,i,a:xy(city,g)})))
  const best=sites.sort((u,v)=>dyst(u.a,player)-dyst(v.a,player))[0]
  if((!best.p.virtual||local?.virtual)&&dyst(best.a,player)<100)best.a=wejscie(city,best.p,best.i)
  return best
 }
 private contact(){
  const d=this.s?.plan?.D
  if(d&&Number.isFinite(d.lat)&&Number.isFinite(d.lon)){
   const a=xy(this.h.city,d)
   if(dyst(a,this.h.player)<40)return a
  }
  const n=this.near()
  return dyst(n.a,this.h.player)<40?n.a:{x:this.h.player.x,y:this.h.player.y}
 }
 goal():QuestInfo|undefined{
  const f=this.f
  if(!this.open)return
  const ride=f?.dojazd
  if(ride&&!ride.used)return {id:'f07',main:true,title:tytul,text:'Przewoźnik · dojazd do portu '+stacje.get(f!.A)?.name,pos:xy(this.h.city,ride),color:'#f9ce70'}
  if(f?.odebrano)return
  const cel=f&&stacje.get(['mira','bilet','zloz'].includes(f.etap)?f.A:f.B)
  if(f?.etap==='archiwum'&&f.archiwum&&this.archiveOpen())return {id:'f07',main:true,title:tytul,text:cel?.name+' · Archiwum Bruna · szukaj koła nad drzwiami.',pos:xy(this.h.city,f.archiwum),color:'#f9ce70'}
  const n=this.near()
  const pos=cel?(n.p===cel?n.a:xy(this.h.city,cel.doors[0])):this.contact()
  return {id:'f07',main:true,title:tytul,text:cel&&f?cel.name+' · '+cele[f.etap]:'Odezwij się do Eryka przez stroik.',pos,color:'#f9ce70'}
 }
 wpis(){
  const f=this.f
  if(!f)return ''
  const port=(k?:string)=>stacje.get(k!)?.name
  return [f.odebrano?'✓ Plan przeprawy · odpis '+f.odpis:f.odpis?'Odpis '+f.odpis:'',f.oprawa?'Stroik · pieczęć powrotu do portu '+port(f.A):'',
   f.wspomnienie?'„'+f.wspomnienie.tekst+'”':'',f.kamien?'Kamień pamięci · '+port(f.kamien.z)+(f.kamien.depozyt?' · depozyt w porcie '+port(f.kamien.depozyt):' · w zasobach'):''].filter(Boolean).join('\n')
 }
 eryk(){
    if(!this.open||this.f||!this.h.can()||this.h.player.level||this.pending||this.dead)return
    this.say('start',()=>this.ask('Eryk','Sprawdzisz, dokąd prowadziła ta przeprawa?',['Poszukam planu','Później'],i=>{
     if(i===1)return this.say('later')
     void this.planStart()
    }))
 }
 private async planStart(){
  if(this.pending||this.f||this.dead)return
  this.pending=true
  const {city,player}=this.h
  const point={x:player.x,y:player.y}
  try{
   await city.ensure(point.x,point.y,520*M)
   const local=mapyPortow.get(city.id)
   const {connected,stop}=wezly(city,point,local?.virtual?[local]:porty,M)
   const hub=przewoznik(city.toLatLon(point.x,point.y),porty.values())
   const order=[...connected.map(x=>x.p),...(hub?[hub]:[]),...porty]
   const pair=await para(order,async p=>{
    const c=await getMap(p.map)
    const raw=xy(c,p.doors[0])
    await c.ensure(raw.x,raw.y,710*M)
    const door=wejscie(c,p)
    if(dyst(door,raw)>16||!c.isFree(door.x,door.y,4,4)||c.waterDepth(door.x,door.y))throw Error()
    return {c,door}
   })
   if(!pair)throw Error()
   const [a,b]=pair
   const f=rozpocznij(a.p.id,b.p.id,crypto.randomUUID().slice(0,8).toUpperCase())
   if(!connected.some(q=>q.p.id===f.A&&q.length<=650)){
    f.dojazd={m:city.id,...city.toLatLon(stop.x,stop.y),used:false,back:false}
   }
   const {c,door}=b.result
   const archive=archiwum(c,door,M,player.speed*3.6/M)
   if(archive){
    f.archiwum={...c.toLatLon(archive.door.x,archive.door.y),metry:Math.round(archive.length)}
    f.B1=f.B+'/bruno'
   }
   if(this.dead||this.f||!this.h.can())return
   this.pending=false
   await this.commit(f,()=>this.h.toast(f.dojazd?'Przewoźnik czeka przy znaczniku. Zawiezie cię do portu '+a.p.name+' i odwiezie po odebraniu planu.':a.p.name+' · Zejdź do kondensatora.'))
  }catch{if(!this.dead)this.h.toast('Nie udało się potwierdzić drogi powrotnej. Żeton czeka u Miry.')}
  finally{this.pending=false}
 }
 private async shuttle(f:F07,back:boolean){
  const ride=f.dojazd,h=this.h,port=stacje.get(f.A)
  if(!port||!ride||this.dead||this.f!==f||this.pending||!h.can()||ride.back||back!==ride.used||back!==f.odebrano)return
  const from=back?this.near().a:xy(h.city,ride)
  if(dyst(from,h.player)>7)return
  this.pending=true;h.hold(true)
  const {tu,at,abandoned}=session
  try{
   const city=await getMap(back?ride.m:port.map)
   const loc=xy(city,back?ride:port.doors[0])
   await city.ensure(loc.x,loc.y,420*M)
   const q=city.isFree(loc.x,loc.y,4,4)?loc:city.freeNear(loc.x,loc.y)
   if(this.dead||this.f!==f||dyst(q,loc)>16||!city.isFree(q.x,q.y,4,4)||city.waterDepth(q.x,q.y))throw Error()
   session.story.f07={...f,dojazd:{...ride,used:true,back}}
   session.tu={m:city.id,...q};session.at={...session.tu};session.abandoned=null
   if(await saveNow(h.player.hp)!==true)throw Error()
   if(!this.dead)this.arrive(city,q,port,back?'Powrót do przewoźnika':port.name)
  }catch{
   if(this.dead)return
   Object.assign(session,{tu,at,abandoned});session.story.f07=f
   this.pending=false;h.hold(false);h.toast('Przewoźnik nie może teraz ruszyć. Przejazd pozostaje ważny.')
  }
 }
 targets():InteractionTarget[]{
  const {player}=this.h
  if(!this.open||this.pending||player.level||player.isDead)return []
  const f=this.f
  const n=this.near()
  if(f?.dojazd&&!f.dojazd.used){
   if(f.dojazd.m!==this.h.city.id)return []
   const a=xy(this.h.city,f.dojazd)
   if(dyst(a,player)>140)return []
   return [{x:a.x,y:a.y,id:'f07-port',range:7*M,priority:true,kind:'talk',label:'Przewoźnik · '+stacje.get(f.A)?.name,
    run:()=>this.ask('Przewoźnik','Mira przysłała po ciebie wóz. Po odebraniu planu odwiozę cię tutaj.',['Jadę','Później'],i=>{if(!i)void this.shuttle(f,false)})}]
  }
  if(f?.etap==='archiwum'&&f.archiwum&&n.p.id===f.B){
   const door=xy(this.h.city,f.archiwum)
   if(dyst(door,player)<140&&this.archiveOpen())return [{...door,id:'f07-port',range:7*M,priority:true,kind:'talk',label:'☸  Archiwum · Bruno',run:()=>{if(dyst(door,player)<7&&this.h.can()&&this.f===f)this.bruno()}}]
  }
  const annex=mapyPortow.get(this.h.city.id)?.virtual
  const znak=f?.etap==='tablica'&&n.p.id===f.B
  const a=f?n.a:this.contact()
  if(dyst(a,player)>140)return []
  return [{x:a.x,y:a.y,id:'f07-port',range:7*M,priority:true,kind:f?'enter':'talk',label:!f?'Stroik · Eryk':znak?'Plan portu · '+n.p.name:n.p.virtual&&!annex?'Przewoźnik · do hali '+n.p.name:'↓  '+n.p.name+' · Kondensator',run:()=>{
    if(!this.h.can()||player.level||this.pending||this.dead||this.f!==f||dyst(a,player)>7)return
    if(!f)return this.eryk()
    if(znak)return this.say('arrival',()=>this.say('sign',()=>this.commit({...f,etap:'archiwum'})))
    if(f.odebrano&&f.dojazd?.used&&!f.dojazd.back&&n.p.id===f.A){
     return this.ask('Przewoźnik','Mam cię odwieźć tam, gdzie się spotkaliśmy?',['Wracamy','Wejdź do hali','Później'],i=>{
      if(!i)void this.shuttle(f,true)
      if(i===1)this.hall(n.p)
     })
    }
    this.hall(n.p)
  }}]
 }
 update(t:number){
  if(t<this.next)return
  this.next=t+180
  const k=this.targets()[0]
  if(!k||dyst(k,this.h.player)>68){this.tag?.setVisible(false);return}
  this.tag??=this.h.sc.add.text(0,0,'',{fontFamily:'Jersey Exp, sans-serif',fontSize:'12px',fontStyle:'bold',stroke:'#21182a',strokeThickness:4,color:'#ffe3a3',resolution:2}).setOrigin(.5,1).setDepth(1e7)
  const cam=this.h.sc.cameras.main
  this.tag.setScale(1.34*OSTROSC/cam.zoomX,1.34*OSTROSC/cam.zoomY).setText(k.label).setPosition(k.x,k.y-25).setVisible(true)
 }
 private ask(title:string,text:string,buttons:string[],cb:(i:number)=>void){
  if(this.dead)return
  let used=false
  resetKeys();resetTouch()
  this.h.dialog({title:title==='Gracz'?session.name:title,text,kto:null,buttons,accessible:true,zamknij:buttons.length-1,onChoose:i=>{
   if(used||this.dead||i<0)return
   used=true;resetTouch();resetKeys();cb(i)
  }})
  const panel=document.querySelector<HTMLElement>('#accessible-dialog-title')?.closest<HTMLElement>('.m-screen')
  if(panel){
   panel.classList.add('rozmowa-port')
   panel.dataset.mowca=title
   const n=['Mira','Bruno','Alma'].indexOf(title)
   if(n>=0){
    const pic=document.createElement('div')
    pic.className='okienko-port'
    pic.style.backgroundImage='url("'+import.meta.env.BASE_URL+'lotniska/obsluga.webp")'
    pic.style.backgroundPosition='center '+n*100/3+'%'
    panel.firstElementChild?.prepend(pic)
   }
  }
 }
 private say(id:keyof typeof tekst,end=()=>{},i=0){
  const row=tekst[id][i]
  if(!row)return end()
  const f=this.f
  let line=row[1]
  if(id==='token'&&i===3&&f)line='Kiedy zamykam oczy, wciąż widzę port '+stacje.get(f.B)?.name+'. To wspomnienie zostawiłem w kamieniu. Stroik rozpozna drogę.'
  if(id==='sign'&&i===1)line=f?.archiwum?
   'Koło z trzema szprychami. Właśnie nim pieczętowali skrzynie z mapami. Bruno ma teraz wejście od ulicy.':
   'Spójrz na lewe skrzydło hali. Nad ladą jest takie samo koło. Tam zapytaj o Bruna.'
  this.ask(row[0],line,['Dalej','Zamknij'],j=>{if(!j)this.say(id,end,i+1)})
 }
 private async commit(n:F07,end=()=>{}){
  if(this.pending||this.dead)return
  this.pending=true
  const old=this.f
  session.story.f07=n
  try{if(await this.h.save()!==true)throw Error()}
  catch{session.story.f07=old;this.pending=false;this.h.toast('Nie udało się zapisać. Spróbuj ponownie.');return}
  this.pending=false
  if(!this.dead){this.h.hud();end()}
 }
 private arrive(city:CityMap,point:XY,p:Port,title=p.name+' · '+p.country){
  this.pending=true
  const h=this.h,fx=document.createElement('div')
  fx.className='port-transfer';fx.textContent=title
  document.body.append(fx)
  const limit=setTimeout(()=>fx.remove(),30000)
  session.at={m:city.id,...point};session.tu={...session.at};session.abandoned=null
  session.arrive=point;session.hp=h.player.hp
  h.sc.events.once('create',()=>{
   const reveal=()=>{
    if(!fx.isConnected)return
    if(!h.ready()){setTimeout(reveal,90);return}
    fx.classList.add('port-odslon')
    setTimeout(()=>{clearTimeout(limit);fx.remove()},420)
   }
   setTimeout(reveal,550)
  })
  h.hala(false);h.restart(city)
 }
 private archiveOpen(){
  const place=this.f?.archiwum
  if(!place)return false
  const door=xy(this.h.city,place)
  return this.h.city.isFree(door.x,door.y,4,4)&&!this.h.city.waterDepth(door.x,door.y)
 }
 private hall(p:Port){
  const h=this.h
  h.player.vel.set(0,0);resetKeys();resetTouch()
  h.hala(true)
  const cels=[
   {x:836,y:449,napis:'Kondensator',run:()=>this.panel(p)},
   {x:1420,y:449,napis:'Gniazdo zapisu',run:()=>this.gniazdo(p)},
   {x:836,y:824,napis:'',run:()=>h.hala(false)}
  ]
  if(p.id===this.f?.B&&!this.archiveOpen())cels.push({x:241,y:449,napis:'Archiwum',run:()=>this.bruno()})
  h.sc.scene.launch('port',{port:p.name,hero:{postac:session.look.postac,name:session.name,look:session.look},cels,
   stoi:()=>this.pending||h.windowOpen()||h.sc.scene.isPaused()||!!this.modal||!!document.querySelector('#accessible-dialog-title,#prompt,#shop,#chest'),
   wyjdz:()=>h.hala(false)})
  h.sc.scene.bringToTop('ui')
  if(this.f?.etap==='archiwum')h.toast(this.archiveOpen()?'Bruno ma wejście od ulicy. Wyjdź i idź za znacznikiem.':'Archiwum · podejdź do lady po lewej.')
 }
 private async network(p:Port,f:F07){
  const h=this.h,token=session.token
  if(this.pending||this.dead||!h.can()||h.player.level)return
  this.pending=true
  const current=()=>!this.dead&&this.f===f&&session.token===token
  try{
   await consolePort(p,{token,f,current,save:h.save,hold:h.hold,
    apply:r=>{f.portRev=r.rev;session.coins=r.money;h.hud()},
    prepare:async dest=>{
     if(!dest)throw Error('Brak mapy celu.')
     const city=await getMap(dest.map),raw=xy(city,dest.doors[0])
     await city.ensure(raw.x,raw.y,420*M)
     const point=wejscie(city,dest)
     if(!current()||!city.isFree(point.x,point.y,4,4)||city.waterDepth(point.x,point.y)>0||dyst(point,raw)>16)
      throw Error('Nie ma bezpiecznego miejsca w porcie docelowym.')
     return at=>{
      if(at.m!==city.id||dyst({x:at.x*M/at.s,y:at.y*M/at.s},point)>2)throw Error('Mapa uległa zmianie.')
      this.arrive(city,point,dest)
     }
    }
   })
  }finally{if(current()){this.pending=false;resetKeys();resetTouch()}}
 }
 private panel(p:Port){
  const f=this.f!
  if(f.odebrano&&f.etap==='gotowe')return void this.network(p,f)
  if(p.id===f.A){
   if(f.etap==='mira')return this.say('mira',()=>this.tune())
   if(f.etap==='bilet')return this.show(p,'bilet')
   if(f.etap==='zloz')return this.say('return',()=>this.ask('Mira','Odpis '+f.odpis+' · Czy obie połówki pasują?',['Złóż żeton','Później'],i=>{
    if(!i)this.say('finish',()=>this.commit(odbierz(f),()=>this.h.toast('Ukończono „'+tytul+'”. Plan jest w dzienniku.')))
   }))
  }
  if(p.id===f.B&&['alma','powrot'].includes(f.etap))return this.show(p,'powrot')
  this.h.toast(f.odebrano?'Bilet Eryka został wykorzystany.':cele[f.etap])
 }
 private tune(){
  const f=this.f!
  this.ask('Stroik','Na którym nacięciu ustawisz obrączkę?',['I · Powrót','II · Wyciszenie','Później'],i=>{
   if(i===1)return this.commit({...f,odpowiedzi:[...f.odpowiedzi.slice(-31),'II']},()=>this.say('wrong',()=>this.tune()))
   if(!i)this.say('token',()=>this.commit({...f,oprawa:true,pieczec:f.A,etap:'bilet',odpowiedzi:[...f.odpowiedzi.slice(-31),'I']},()=>this.show(stacje.get(f.A)!,'bilet')))
  })
 }
 private bruno(){
  if(this.f?.etap!=='archiwum')return this.h.toast('Odpis jest już w dzienniku.')
  this.say('bruno',()=>this.plan())
 }
 private plan(){
  const f=this.f!
  this.ask('Bruno','Który plan mam rozłożyć?',['Wieża nad rzeką','Młyn z dzwonem i dwie łodzie','Rzeka bez mostu','Później'],i=>{
   if(i===3)return
   const id=(['tower','plan','river'] as const)[i]
   this.commit({...f,odpowiedzi:[...f.odpowiedzi.slice(-31),id]},()=>this.say(id,()=>{
    if(i!==1)return this.plan()
    this.ask('Plan przeprawy','Pod światło widać dwie linijki pisma.',['Odwróć arkusz','Później'],j=>{
     if(!j)this.say('flip',()=>this.commit({...this.f!,odpis:f.numer,etap:'alma'},()=>this.h.toast(cele.alma)))
    })
   }))
  })
 }
 private gniazdo(p:Port){
  const f=this.f!
  if(p.id===f.B&&f.etap==='alma')return this.say('alma',()=>this.show(p,'zapis'))
  this.ask('Stroik',this.wpis()||cele[f.etap],['Zamknij'],()=>{})
 }
 private show(p:Port,mode:'bilet'|'powrot'|'zapis'){
  if(this.modal||this.pending)return
  const f=this.f!,to=stacje.get(mode==='bilet'?f.B:f.A)!
  const el=this.modal=document.createElement('iframe')
  const close=()=>{el.remove();this.modal=undefined;resetTouch();resetKeys();window.focus()}
  el.title='Komora kondensatora';el.id='komora'
  el.onload=()=>{
   if(!el.contentWindow||!el.contentDocument?.querySelector('#console')){close();this.h.toast('Nie udało się otworzyć pulpitu.');return}
   Object.assign(el.contentWindow,{portInit:{mode,p,to,coins:session.coins,stone:!!f.kamien,action:(act:string,wybor:number[],str:string)=>{
    if(this.modal!==el||this.f!==f||this.dead)return
    close()
    if(act==='zapis'&&mode==='zapis'&&wybor.length===5&&wybor.every(k=>Number.isInteger(k)&&k>=0&&k<4)){
     this.commit({...f,wspomnienie:{tekst:str,wybor},kamien:{z:p.id},etap:'powrot'},()=>this.say('saved'))
    }else if(act==='jedz'&&mode!=='zapis')void this.travel(p,to)
   }}})
   el.contentWindow.dispatchEvent(new Event('startPort'))
   el.focus()
  }
  el.src=import.meta.env.BASE_URL+'lotniska/pulpit.html'
  document.body.append(el)
 }
 private async travel(p:Port,to:Port){
  const f=this.f!,h=this.h
  if(this.dead||this.pending||!h.can()||h.player.level)return
  this.pending=true;h.hold(true)
  const {tu,at,abandoned}=session
  const fx=document.createElement('div')
  fx.className='port-transfer'
  fx.role='status'
  fx.textContent=p.name+'  →  '+to.name
  document.body.append(fx)
  const guard=setTimeout(()=>fx.remove(),45000)
  const remove=()=>{clearTimeout(guard);fx.remove()}
  let city:CityMap,point:XY
  try{
   const n=przejscie(f,p.id,to.id,true)
   city=await getMap(to.map)
   point=wejscie(city,to)
   await city.ensure(point.x,point.y,420*M)
   await new Promise(resolve=>setTimeout(resolve,640))
   if(this.dead||f!==this.f||!city.isFree(point.x,point.y,4,4)||dyst(point,xy(city,to.doors[0]))>16)throw Error()
   session.tu={m:city.id,...point};session.at={...session.tu};session.abandoned=null
   session.story.f07=n
   if(await saveNow(h.player.hp)!==true)throw Error()
  }catch{
   remove()
   if(!this.dead){
    Object.assign(session,{tu,at,abandoned});session.story.f07=f
    this.pending=false;h.hold(false);h.toast('Przejście nieudane. Bilet zachowuje ważność.')
   }
   return
  }
  if(this.dead){remove();return}
  session.arrive=point;session.hp=h.player.hp
  h.sc.events.once('create',()=>{
   const ready=()=>{
    if(!fx.isConnected)return
    if(!h.ready()){setTimeout(ready,80);return}
    fx.classList.add('port-odslon')
    setTimeout(remove,440)
   }
   setTimeout(ready,220)
  })
  h.hala(false);h.restart(city)
 }
}
