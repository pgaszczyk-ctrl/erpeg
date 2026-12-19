import {tx} from '../../../i18n'
import {wczytajMiasta} from '../../../miastaStartu'
import {PX_PER_M as M, SKALA_SWIATA, type CityMap} from '../../../map/CityMap'
import {wolne,prosto} from '../../../nabor/miejsca'
import {odl,type XY} from '../../lokalna/droga'
import {box} from '../../lokalna/teren'
import type {Gra} from '../gra'
import type {InteractionTarget} from '../../../interaction'
import type {QuestInfo} from '../../../scenes/GameScene'
import {MAX_KM,celMiasta,km,zapasowy,type Geo,type Miasto,type PlanWarty,type Gildia,type Warta} from './plan'
import {cel,gildie,nazwa,odprawa,sprawdz,tytul} from './sceny'
import {miniaturaNaZiemi} from '../../../lup/lupFx'
import {pokaz} from '../rysunek'
import {WOZNICA} from '../../../content/pociagi'

async function limit<T>(praca:Promise<T>,ms=12000){
 let timer:ReturnType<typeof setTimeout>|undefined
 try{
  return await Promise.race([praca,new Promise<never>((_,reject)=>{
   timer=setTimeout(()=>reject(Error('timeout')),ms)
  })])
 }finally{clearTimeout(timer)}
}
type Opcja=[string,()=>void]
export interface Przejazd {
 regiony:()=>{bbox?:number[]}[]
 mapa:(lat:number,lon:number)=>Promise<CityMap>
 jedz:(cel:Geo,nazwa:string,km:number)=>void
}
const dystans=(d:number)=>d.toFixed(1)+' km · '+Math.ceil(d*60/WOZNICA.kmh)+' min'
const punkt=(c:CityMap,a:Geo)=>c.fromLatLon(a.lat,a.lon)
const znak=(w:Warta)=>w.etap==='gniazdo'?'skrzynia':w.gildia

function przedmiot(g:Gra,w:Warta,p:XY){
 const id=znak(w)
 const o=miniaturaNaZiemi(g.sc,'warta-'+id,p.x,p.y,c=>{
  const r=(kolor:string,x:number,y:number,a:number,b:number)=>{c.fillStyle=kolor;c.fillRect(x,y,a,b)}
  const tusz='#24192b',z='#e6ac50',b='#fff2bf'
  r('#150f1959',2,14,18,4)
  if(id==='tryby'){
    r(tusz,7,1,7,18);r(tusz,2,6,17,8);r(tusz,4,3,13,14)
    r(z,6,5,9,10);r(z,9,3,3,14);r(z,4,8,13,4);r(b,6,5,7,2);r(tusz,9,8,4,4)
  }else if(id==='skrzynia'){
    r(tusz,2,4,18,14);r('#99552c',3,6,16,10);r(z,4,5,14,2);r(tusz,3,9,16,2)
    for(const x of [5,15])r('#593f34',x,5,2,12)
    r('#56d4df',8,9,6,1);r(b,10,9,2,1)
  }else{
    r(tusz,2,4,18,13);r('#e2ad64',3,5,16,10);r(b,4,5,14,7)
    if(id==='poczta'){
      for(let i=0;i<6;i++)for(const x of [4+i,17-i])r('#854434',x,5+i,1,2)
      r('#b83828',9,9,4,4)
    }else{
      for(let i=0;i<10;i++)r('#398796',4+i,8+Math.round(2*Math.sin(i/2)),2,2)
      r('#ba4325',14,6,3,3)
    }
  }
 })
 return ()=>o.destroy()
}

export class NocnaZmiana {
 private pracuje=false
 private zamknieta=false
 private usun?:()=>void
 private klucz=''
 private anuluj?:()=>void
 constructor(private transport:Przejazd,private dostep:()=>boolean,private kmh:()=>number){}
 private blisko(g:Gra,a:Geo){
  const p=punkt(g.city,a)
  return !g.player.level&&!g.player.isDead&&!g.city.loch&&odl(g.player,p)<=5.1&&prosto(g.city,g.player,p)
 }
 private celGeo(g:Gra){
  const w=g.dane.q14,dom=g.s.miejsca['1A']!
  if(!w)return dom
  const p=w.plan
  if(w.etap==='wyjazd'&&p.miasto&&odl(g.player,punkt(g.city,p.baza))>2000)return dom
  return w.etap==='gniazdo'?p.gniazdo:w.etap==='trop'?p.trop:p.baza
 }
 opis(g:Gra){
  const w=g.dane.q14
  if(!w)return tx('Zapytaj Julkę o nocną zmianę przy tablicy posterunku.', 'Ask Julka about the night shift at the guard post board.')
  const gdzie=w.plan.miasto?.nazwa??tx('Patrol w terenie','Visiting patrol')
  const prefix=w.etap==='koniec'?(w.czlonek?nazwa(w.gildia):tx('Bez gildii','Independent')):nazwa(w.gildia)
  return prefix+' · '+gdzie+'\n'+(w.etap==='wyjazd'&&this.celGeo(g)!==g.s.miejsca['1A']?
    tx('Zgłoś się do Igi.','Report to Iga.'):cel(w))
 }
 powrot(g:Gra):QuestInfo|null{
  const w=g.dane.q14
  if(w?.etap!=='koniec'||!w.plan.miasto||g.city.loch)return null
  const pos=punkt(g.city,w.plan.baza)
  if(odl(g.player,pos)>5000)return null
  return {id:'kampania.warta.powrot',main:false,title:tx('Powrót ze zmiany','Ride home'),
   text:tx('Iga opłaciła powóz na twój posterunek.', 'Iga paid for your ride back to the guard post.'),
   pos,waypoint:{x:pos.x,y:pos.y-20},color:'#e4ae65'}
 }
 goal(g:Gra):QuestInfo|null{
  const w=g.dane.q14
  if(!g.dane.q12?.list||w?.etap==='koniec'||g.city.loch)return null
  const pos=punkt(g.city,this.celGeo(g))
  let waypoint={x:pos.x,y:pos.y-(w?.etap==='trop'||w?.etap==='gniazdo'?8:20)}
  if(w&&w.etap!=='wyjazd'&&odl(g.player,pos)>6){
   const trasa=w.plan.trasy[w.etap]
   if(trasa)for(let i=trasa.length-1;i>=0;i--){
    const a=punkt(g.city,trasa[i]),d=odl(g.player,a)
    if(d>3&&d<160&&prosto(g.city,g.player,a)){waypoint=a;break}
   }
  }
  return {id:'kampania.warta',title:tytul(),text:this.opis(g),main:true,pos,waypoint,color:'#ffd76a'}
 }
 update(g:Gra){
  const w=g.dane.q14
  const a=g.dane.q12?.list&&this.celGeo(g)
  const p=a?punkt(g.city,a):null
  const klucz=p&&w&&odl(g.player,p)<125&&a!==g.s.miejsca['1A']&&
    (w.etap!=='koniec'||w.plan.miasto)?w.etap+w.gildia+p.x+'/'+p.y:''
  if(this.klucz===klucz)return
  this.usun?.();this.usun=undefined;this.klucz=klucz
  if(klucz&&w&&p)this.usun=w.etap==='trop'||w.etap==='gniazdo'?przedmiot(g,w,p):pokaz(g.sc,p,'5A','')
 }
 cele(g:Gra):InteractionTarget[]{
  const w=g.dane.q14
  if(!g.dane.q12?.list||this.pracuje||w?.etap==='koniec'&&!w.plan.miasto)return []
  const a=this.celGeo(g)
  if(!this.blisko(g,a))return []
  const rzecz=w?.etap==='trop'||w?.etap==='gniazdo'
  return [{...punkt(g.city,a),range:5*M,priority:true,kind:rzecz?'use':'talk',id:'kampania.warta',
   label:rzecz?w.etap==='gniazdo'?tx('Skrzynia nr 4','Crate four'):nazwa(w.gildia):(!w||w.plan.miasto&&a===g.s.miejsca['1A'])?'Julka':'Iga',
   run:()=>{
    if(!this.dostep()||g.dane.q14!==w||!this.blisko(g,a)||this.pracuje)return
    if(!w)return gildie(g,id=>this.poRozmowie(g,()=>void this.wybor(g,id)))
    if(w.etap==='wyjazd'){
     if(w.plan.miasto&&a===g.s.miejsca['1A'])return this.kurs(g,w,false)
     return odprawa(g,w,()=>{
      if(g.dane.q14!==w)return
      g.dane.q14={...w,etap:'trop'};g.zapisz()
     })
    }
    if(w.etap==='koniec')return this.kurs(g,w,true)
    sprawdz(g,w)
   }}]
 }
 // Phaser defers scene.resume() until the next frame after a dialog choice.
 private poRozmowie(g:Gra,fn:()=>void){
  const dalej=()=>{if(!this.zamknieta&&this.dostep())fn()}
  if(g.sc.scene.isPaused())g.sc.events.once('resume',dalej)
  else dalej()
 }
 private kurs(g:Gra,w:Warta,powrot:boolean){
  const dom=g.s.miejsca['1A']!,p=w.plan
  const dojazd=powrot?dom:p.baza,skad=powrot?p.baza:dom
  const miasto=powrot?tx('Posterunek','Guard post'):p.miasto!.nazwa
  const d=km(dom,p.baza)
  const opcje:Opcja[]=[[tx('Jedź bez opłaty','Ride for free'),()=>{
    this.poRozmowie(g,()=>{
      if(g.dane.q14===w&&this.blisko(g,skad)&&d>=30)this.transport.jedz(dojazd,miasto,d)
    })
  }]]
  if(!powrot)opcje.push([tx('Wolę przyjąć patrol tutaj','Meet the patrol here'),()=>void this.przygotuj(g,w.gildia)])
  g.okno((powrot?cel(w)+'\n':'')+miasto+' · '+dystans(d)+'\n'+tx('Straż pokrywa koszt drogi.','The watch covers the fare.'),opcje,tytul())
 }
 private async wybor(g:Gra,id:Gildia){
  if(this.pracuje)return
  this.pracuje=true
  const dom=g.s.miejsca['1A']!
  const lista=await limit(wczytajMiasta(),4000).catch(()=>[])
  this.pracuje=false
  if(!this.dostep()||this.zamknieta||!this.blisko(g,dom))return
  const m=celMiasta(dom,lista,this.transport.regiony(),g.s.miejsca['8E']!)
  const opcje:Opcja[]=[]
  if(m)opcje.push([tx('Sprawdź dojazd','Check the route')+' · '+m.nazwa,()=>void this.przygotuj(g,id,m)])
  opcje.push([tx('Spotkaj patrol tutaj','Meet the patrol here'),()=>void this.przygotuj(g,id)],
    [tx('Zmienię gildię','Choose another guild'),()=>gildie(g,k=>this.poRozmowie(g,()=>void this.wybor(g,k)))])
  const trasa=m?m.nazwa+' · '+dystans(m.d)+'\n'+tx('Straż opłaca obie drogi. Możesz też zostać. Iga przywiezie skrzynie i sprzęt.', 'The watch pays both ways. You can also stay here. Iga will bring the crates and equipment.'):
    tx('Nie mamy dogodnego połączenia. Iga przyjedzie z patrolem i przywiezie sprzęt.', 'There’s no suitable connection. Iga will bring her patrol and equipment here.')
  g.okno(trasa,opcje,nazwa(id))
 }
 private async przygotuj(g:Gra,id:Gildia,m?:Miasto){
  if(this.pracuje||this.zamknieta)return
  const dom=g.s.miejsca['1A']!,w=g.dane.q14
  if(!this.blisko(g,dom)||w&&w.etap!=='wyjazd')return
  this.pracuje=true
  g.toast(tx('Sprawdzam dojścia…','Checking access…'))
  let plan:PlanWarty|null=null
  try{
   const c=m?await limit(this.transport.mapa(m.lat,m.lon)):g.city
   const od=punkt(c,m??dom)
   await limit(c.ensure(od.x,od.y,1300*M))
   if(this.zamknieta)return
   if(c.ready(box(od,1250))){
    const mapa=c.wycinekDrog(box(od,1250))
    plan=await new Promise<PlanWarty|null>((resolve)=>{
     const worker=new Worker(new URL('./plan.worker.ts',import.meta.url),{type:'module',name:'kampania-'+SKALA_SWIATA+'-'+mapa.obrot})
     const done=(a:PlanWarty|null)=>{clearTimeout(timer);worker.terminate();this.anuluj=undefined;resolve(a)}
     const timer=setTimeout(()=>done(null),12000)
     this.anuluj=()=>done(null)
     worker.onerror=()=>done(null)
     worker.onmessage=e=>done(e.data)
     worker.postMessage({mapa,od,dom:!m,gildia:id,kmh:this.kmh()})
    })
   }
   if(plan&&m){
    const p=punkt(c,plan.baza)
    if(km(dom,plan.baza)<30||km(dom,plan.baza)>MAX_KM||km(g.s.miejsca['8E']!,plan.baza)<30||!wolne(c,p.x,p.y))plan=null
    else plan.miasto={lat:m.lat,lon:m.lon,nazwa:m.nazwa}
   }
  }catch{plan=null}finally{this.pracuje=false}
  if(this.zamknieta||!this.dostep()||!this.blisko(g,dom)||g.dane.q14!==w)return
  if(!plan&&m){
   g.okno(tx('Nie udało się potwierdzić drogi. Iga może przyjechać do nas.', 'Route unavailable. Iga can come here instead.'),[
    [tx('Spotkaj patrol tutaj','Meet the patrol here'),()=>void this.przygotuj(g,id)],
    [tx('Sprawdź ponownie','Try again'),()=>void this.przygotuj(g,id,m)]],tytul())
   return
  }
  const nowa:Warta={gildia:id,plan:plan??zapasowy(g.s,this.kmh()),etap:'wyjazd'}
  g.dane.q14=nowa
  g.zapisz(()=>{if(this.blisko(g,dom))this.cele(g)[0]?.run()})
 }
 destroy(){this.zamknieta=true;this.anuluj?.();this.usun?.()}
}
