import {tx} from '../../../i18n'
import {session} from '../../../quests'
import {poziomPostaci,szybkoscPostaci} from '../../../content/historia'
import {PREDKOSC_PIESZO_KMH} from '../../../czasPodrozy'
import {PX_PER_M as M} from '../../../map/CityMap'
import {odl,xy,type XY} from '../../lokalna/droga'
import {box} from '../../lokalna/teren'
import {prosto,wolne} from '../../../nabor/miejsca'
import type {InteractionTarget} from '../../../interaction'
import type {DialogRequest,QuestInfo} from '../../../scenes/GameScene'
import type {Gra} from '../gra'
import type {Geo} from '../warta/plan'
import {pokaz} from '../rysunek'
import {start,valid,label,destination,memory,move,view,type Progress} from './przebieg'
import type {Route} from './plan'

export type Entry={campaign:string;plan:Route;progress:Progress}
const at=(g:Gra,a:Geo)=>g.city.fromLatLon(a.lat,a.lon)
const near=(g:Gra,a:XY)=>!g.player.isDead&&!g.player.level&&!g.city.loch&&odl(g.player,a)<=5&&prosto(g.city,g.player,a)
const geo=(v:Geo)=>v&&Number.isFinite(v.lat)&&Number.isFinite(v.lon)&&Math.abs(v.lat)<=90&&Math.abs(v.lon)<=180
const checked=(p:Route)=>p&&[p.A,p.B,p.D].every(geo)&&[p.toB,p.toD].every(a=>Array.isArray(a)&&a.length<=512&&a.every(geo))
function invite(g:Gra){
 const w=g.dane.q14,home=g.s.miejsca['1A']
 if(w?.etap==='koniec'&&odl(g.player,at(g,w.plan.baza))<1400){
  return {a:w.plan.baza,origin:w.raport==='jawny'?0:1}
 }
 if(home)return {a:home,origin:2}
 const a=w?.plan.baza??g.s.miejsca['8E']
 return a?{a,origin:3}:null
}
async function plan(g:Gra,a:XY,people:XY[]):Promise<Route>{
 const c=g.city
 await c.ensure(a.x,a.y,1020*M)
 if(!c.ready(box(a,970)))throw Error('map')
 const mapa=c.wycinekDrog(box(a,970))
 const known=['4A','1B','2D','5E','6D'].flatMap(id=>{
  const p=g.s.miejsca[id as keyof typeof g.s.miejsca]
  return p?[at(g,p)]:[]
 })
 return new Promise((ok,fail)=>{
  const w=new Worker(new URL('./plan.worker.ts',import.meta.url),{type:'module'})
  const stop=()=>{clearTimeout(timer);w.terminate()}
  const timer=setTimeout(()=>{stop();fail(Error('timeout'))},12000)
  w.onerror=()=>{stop();fail(Error('worker'))}
  w.onmessage=({data})=>{stop();if(checked(data))ok(data);else fail(Error('route'))}
  w.postMessage({a,known,people:people.map(xy),mapa,speed:PREDKOSC_PIESZO_KMH*szybkoscPostaci(session.exp)})
 })
}
export class Szczelina {
 private pending=false
 private dead=false
 private badge=''
 private clear?:()=>void
 private checked?:Entry
 constructor(private ready:()=>boolean,private people:()=>XY[],private dialog:(req:DialogRequest)=>void){}
 private target(g:Gra){
  if(this.dead||g.s.status!=='koniec'||g.city.loch)return null
  const entry=g.dane.szczelina
  if(entry&&this.checked!==entry){
   if(entry.campaign!==g.s.numer||!checked(entry.plan)||!valid(entry.progress))return null
   this.checked=entry
  }
  const offer=entry?{a:entry.plan.A,origin:entry.progress.origin}:invite(g)
  if(!offer)return null
  const p=entry?.progress??start(offer.origin)
  if(p.scene>=12)return null
  const where=destination(p),a=entry?.plan[where]??offer.a
  const pos=at(g,a)
  const name=where==='A'?['Iga','Iga','Julka',tx('Przesyłka','Parcel')][p.origin]:p.scene===1&&p.cursor<6?tx('Starszy pan','Old man'):'Eryk'
  return {entry,p,pos,where,name}
 }
 goal(g:Gra):QuestInfo|null{
  const t=this.target(g)
  if(!t||!t.p.scene&&g.dane.q14&&g.dane.q14.etap!=='koniec')return null
  const {p,pos}=t
  return {id:'kampania.orwin',main:true,title:p.scene<6?tx('Drugie jabłko','The Second Apple'):tx('Ostatni na moście','Last on the Bridge'),text:label(p),pos,arrowLift:20,color:'#7ee7d7'}
 }
 update(g:Gra){
  const t=this.target(g)
  const show=t&&odl(g.player,t.pos)<125&&(t.where==='A'?t.p.origin<2&&!g.dane.q14?.plan.miasto:!t.entry?.plan.compact)
  const key=t&&show?t.where+'/'+t.pos.x+'/'+t.pos.y:''
  if(key===this.badge)return
  this.clear?.();this.clear=undefined;this.badge=key
  if(t&&show)this.clear=t.where==='A'?pokaz(g.sc,t.pos,'5A',''):pokaz(g.sc,t.pos,'4A','eryk')
 }
 cele(g:Gra,others:InteractionTarget[]):InteractionTarget[]{
  const t=this.target(g)
  if(!t||this.pending||!near(g,t.pos))return others
  const open=()=>void this.open(g,t)
  const overlap=others.filter(o=>odl(o,t.pos)<3)
  const prompt=t.p.scene===0?tx('Drugie jabłko','The Second Apple'):t.name
  const run=()=>{
   if(!this.ready()||this.pending||!near(g,t.pos))return
   if(!overlap.length)return open()
   const options:[string,()=>void][]=[[prompt,()=>setTimeoutWhenReady(open)]]
   const setTimeoutWhenReady=(fn:()=>void)=>{
    if(g.sc.scene.isPaused())g.sc.events.once('resume',()=>{if(!this.dead&&this.ready())fn()})
    else fn()
   }
   for(const o of overlap)options.push([o.id==='kampania.warta'?(g.dane.q14?.etap==='koniec'?tx('Powrót ze zmiany','After the shift'):tx('Nocna zmiana','Night shift')):o.krotko||o.label,()=>setTimeoutWhenReady(()=>o.run())])
   g.okno(tx('Wybierz sprawę.','Choose a task.'),options,t.name)
  }
  return [{...t.pos,id:'kampania.orwin',label:t.name,range:5*M,priority:true,kind:'talk',run},...others.filter(o=>!overlap.includes(o))]
 }
 private async open(g:Gra,t:NonNullable<ReturnType<Szczelina['target']>>){
  if(this.pending||this.dead||!this.ready()||!near(g,t.pos))return
  this.pending=true
  try{
   const route=t.entry?.plan??await plan(g,t.pos,this.people())
   if(this.dead||!this.ready()||!near(g,t.pos)||g.dane.szczelina!==t.entry)return
   if(!wolne(g.city,t.pos.x,t.pos.y)&&t.where!=='A'&&!route.compact){g.toast(tx('Brak bezpiecznego miejsca na spotkanie.','There’s no safe place to meet.'));return}
   this.talk(g,route,t.p)
  }catch{if(!this.dead)g.toast(tx('Nie udało się przygotować spotkania. Spróbuj ponownie.','Couldn’t arrange the meeting. Try again.'))}
  finally{this.pending=false}
 }
 private talk(g:Gra,plan:Route,p:Progress,notice=''){
  const entry=g.dane.szczelina,campaign=g.s.numer
  const step=view(p)
  const actions=step.actions.slice()
  let close=actions.findIndex(([key])=>key==='close')
  if(close<0){
   close=actions.length
   actions.push(['close',memory(p)&&!p.outside?tx('I · Powrót','I · Return'):tx('Zamknij','Close')])
  }
  const lines=[step.text]
  const fighting=['sword','knife','shield','won','lost'].includes(step.flag??'')
  if(fighting){
   lines.push(tx('Rozbrojenie ','Disarm ')+p.round+'/'+(p.scene===9?4:3)+tx('   ·   Odporność ','   ·   Stamina ')+(3-p.hurt)+'/3')
  }
  if(notice){
   // Show the outcome of the previous exchange before the next attack.
   if(fighting)lines.unshift(notice)
   else lines.push(notice)
  }
  let used=false
  this.dialog({
   title:step.who==='Gracz'?session.name:step.who,kto:null,text:lines.join(fighting?'\n':'\n\n'),
   buttons:actions.map(([,text])=>text),zamknij:close,
   onChoose:i=>{
    if(used||this.dead||g.s.numer!==campaign||g.dane.szczelina!==entry)return
    used=true
    const key=actions[i]?.[0]??'close'
    const result=move(p,key,poziomPostaci(session.exp),p.revision)
    const next=result.p
    if(next!==p){
     g.dane.szczelina={progress:next,plan,campaign}
     if(result.close||['enter_solo','mute_echo','fire_seen'].includes(key))g.zapisz()
    }
    if(result.close){
     if(result.msg)g.toast(result.msg)
     else if(next.scene===12)g.toast(tx('Odblokowano kolejne wspomnienia.','More memories unlocked.'))
     return
    }
    this.talk(g,plan,next,result.msg)
   }
  })
 }
 destroy(){this.dead=true;this.clear?.()}
}
