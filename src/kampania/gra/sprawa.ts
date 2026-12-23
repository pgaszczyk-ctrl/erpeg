import {Szczelina,type Entry} from './szczelina'
import {label as celOrwina} from './szczelina/przebieg'
import type Phaser from 'phaser'
import type {Player} from '../../objects/Player'
import type {Slime} from '../../objects/Slime'
import type {DialogRequest,QuestInfo} from '../../scenes/GameScene'
import type {InteractionTarget} from '../../interaction'
import type {WejscieLochu} from '../../scenes/Lochy'
import {lang,tx} from '../../i18n'
import {session} from '../../quests'
import {gear,addFruit,item,ammoOf} from '../../inventory'
import {inneExp} from '../../balans/pamiec'
import {poziomPostaci,szybkoscPostaci} from '../../content/historia'
import {wydajMane,zasoby} from '../../content/zasoby'
import {hashLochu} from '../../loch/plan'
import {isWet} from '../../weather'
import {PREDKOSC_PIESZO_KMH} from '../../czasPodrozy'
import {type CityMap,PX_PER_M as M,SKALA_SWIATA} from '../../map/CityMap'
import {prosto,wolne} from '../../nabor/miejsca'
import {rozmowa,widokEtapu,type Kursor,type Kontekst} from '../teksty'
import {nowaKampania,wczytajKampanie,zapiszKampanie,ustawMiejsce,krok,type Etap,type StanKampanii} from '../stan'
import {odl,xy,type XY} from '../lokalna/droga'
import {box,teren,okregi} from '../lokalna/teren'
import {bezCywilow} from '../lokalna'
import type {Plan,Wejscie,Odcinek} from './plan'
import {stacje,pole,type Sala} from './komora'
import {pokaz,przelot,osoba} from './rysunek'
import type {Wyglad} from '../../ui/postacEdytor'
import {maMroz,skladniki,wytworz} from './materialy'

import type {Gra} from './gra'
import {q09,przed09} from './q09'
import {q10,przed10} from './q10'
import {cel11,q11,przed11,srubyDoObejm,ustaw11,zagrozenie11,para11} from './q11'
import {q12,przed12,Skutki12,wpis12,list12,tablica12,zlecenie} from './q12'
import {Spacer,przewodniczka} from './julka'
import {Kurs} from './kurs'
import {NocnaZmiana,type Przejazd} from './warta'
import type {Warta} from './warta/plan'

export const SPRAWA='kampania.piec'
type Fala='tragarz'|'pierwsza'|'druga'
type LosSrub='alchemiczka'|'kieszen'
export interface DanePieca {
 sruby?:LosSrub
 marsz?:number; osobno?:boolean
 trasy:Plan['drogi'];powroty:Plan['powroty']
 pary?:Plan['pary']; q11?:import('./q11').Dane11; q12?:import('./q12').Dane12
 q14?:Warta
 szczelina?:Entry
 kurs?:Etap
 fala?:Fala; przyneta?:boolean|'gotowa'; obejscie?:boolean; zawod?:boolean
}
interface Host {
 przejazd:Przejazd
 sc:Phaser.Scene;city:CityMap;player:Player
 dialog:(d:DialogRequest)=>void;toast:(t:string,ms?:number)=>void
 hud:()=>void;save:()=>Promise<unknown>;ready:()=>boolean;walka:()=>boolean;ostatniAtak:()=>number
 wejdz:(w:WejscieLochu)=>void; wyjdz:()=>void
 spawn:(p:XY,silny:boolean,golem?:boolean)=>Slime;usun:(s:Slime)=>void
 interakcje:()=>XY[]; ludzie:()=>XY[];przejmij:()=>void;alchemia:()=>void
}
type Trop='2A'|'2B'|'2C'
const trop=(e:string):e is Trop=>e==='2A'||e==='2B'||e==='2C'
const nazwy=()=>({'2A':tx('Walka o skrzynię','Fight the imps'),'2B':tx('Szukanie w workach','Search the sacks'),'2C':tx('Wymiana','Trade')})
const portrety: Record<string,Wyglad> = {
 Iga:{p:'k',f:'bob',w:1,s:1}, 'Brat Igi':{p:'m',f:'jez',w:1,s:1},
 Piekarka:{p:'k',f:'kucyk',w:4,s:1}, Urzędnik:{p:'m',f:'zaczesane',w:8,s:2},
 Julka:{p:'k',f:'bob',w:1,s:1}, Alchemiczka:{p:'k',f:'kucyk',w:0,s:1},
 Mędrzec:{p:'m',f:'przedzialek_srodek',w:8,s:3}, Majster:{p:'m',f:'jez',w:2,s:3},
 Sadownik:{p:'m',f:'kitka',w:6,s:3}, Sprzedawczyni:{p:'k',f:'warkocz_bok',w:3,s:1},
 Woźnica:{p:'m',f:'podgolone',w:4,s:2}, Marcin:{p:'m',f:'rozczochrane',w:2,s:1},
 Kustoszka:{p:'k',f:'kok',w:8,s:1}, Przewoźnik:{p:'m',f:'loki',w:0,s:3},
 Tadeusz:{p:'m',f:'zaczesane',w:3,s:2},
 Tragarz:{p:'m',f:'rozczochrane',w:3,s:2},
}
const alias:Record<string,string>={'Dyżurny straży':'Urzędnik',"Iga’s brother":'Brat Igi',Grower:'Sadownik',Trader:'Sprzedawczyni',Driver:'Woźnica',Keeper:'Kustoszka',Baker:'Piekarka',Clerk:'Urzędnik',Alchemist:'Alchemiczka',Sage:'Mędrzec',Mechanic:'Majster',Carrier:'Tragarz'}
const zasieg=5
export class Sprawa {
 private spacer?:Spacer
 private julka?:ReturnType<typeof przewodniczka>
 private czasJulki=0
 private poLocie=0
 private wolanie=0
 private zaproszona=false
 private przyLusce?:XY
 private wskazowka=''
 private skutki=new Skutki12()
 private kurs=new Kurs()
 private poFali?:()=>void
 private rozliczam=false
 private wnetrze=false
 private stan=wczytajKampanie(session.story.kampania)
 private get dane(){return session.story.piec!}
 private worker?:Worker
 private czeka=false
 private zajety=false
 private koniec=false
 private zglaszano=false
 private ponow=0
 private znacznik=''
 private zdejmij?:()=>void
 private przeciwnicy=new Set<Slime>()
 private grupa?:Fala|'final'
 private czasPrzynety=0
 private kursor?:Kursor
 private bladZapisu=false
 private poZapisie?:()=>void
 private get sala(){return this.h.city.loch?.sala}
 private get naZewnatrz(){return !this.h.city.loch}
 private warta:NocnaZmiana
 private orwin:Szczelina
 constructor(private h:Host){
   this.orwin=new Szczelina(
     ()=>this.tablica&&!this.zajety&&!this.bladZapisu&&!h.player.isDead&&!h.player.level&&h.ready()&&!h.walka(),
     ()=>h.ludzie(),d=>h.dialog(d))
   this.warta=new NocnaZmiana(h.przejazd,
     ()=>this.tablica&&!this.zajety&&!this.bladZapisu&&!h.player.isDead&&!h.player.level&&h.ready(),
     ()=>PREDKOSC_PIESZO_KMH*szybkoscPostaci(session.exp))
 }
 private get czynny(){
   const n=session.story.nabor
   return !this.koniec && !this.h.city.loch?.tutorial && session.story.prolog?.status!=='active'&&n?.status!=='aktywny'&&n?.status!=='oferta'
 }
 get blokujeCien(){
   return this.czynny&&this.stan?.status!=='koniec'&&(session.story.st==='start'||session.story.st==='cien')&&(!!this.stan||this.uprawniony)
 }
 get przejmuje(){
   return this.czynny&&!!this.stan&&!this.stan.odlozona&&this.stan.status!=='koniec'&&!!this.dane
 }
 private get uprawniony(){
   const s=session.story
   return this.czynny&&this.naZewnatrz&&!s.kampania&&(!!s.nabor||s.prolog?.status==='completed'||!!s.title||s.st!=='start')
 }
 get ogloszenie(){return this.czynny&&this.naZewnatrz&&(this.stan?.odlozona||(!this.stan&&!this.czeka&&!session.story.kampania))}
 przywroc(){
   if(!this.ogloszenie||this.zajety)return
   if(!this.stan){void this.planuj();return}
   this.zmien('dalej',true)
 }
 private async planuj(napraw=false){
   if(this.czeka||this.koniec||(!napraw&&session.story.kampania)||!this.naZewnatrz)return
   const c=this.h.city,st=session.story
   const s=nowaKampania(st,'P-'+hashLochu(session.idik+'|'+session.name).toString(36).toUpperCase())
   if(!s)return
   const a=s.miejsca['1A']
   const od=a?c.fromLatLon(a.lat,a.lon):xy(this.h.player)
   if(a&&((!c.id.startsWith('w:')&&!c.hasLatLon(a.lat,a.lon))||odl(od,this.h.player)>4500)){
     this.ponow=this.h.sc.time.now+15000
     return
   }
   this.czeka=true
   const fail=()=>{
     this.worker?.terminate();this.worker=undefined;this.czeka=false
     this.ponow=this.h.sc.time.now+45000
     if(!this.koniec&&!this.zglaszano){this.zglaszano=true;this.h.toast(tx('Brakuje mapy bezpiecznego dojścia. Zgłoszenie poczeka.','The safe approach is still loading. The report can wait.'))}
   }
   try{
     const r=a?2050:3550
     await c.ensure(od.x,od.y,r*M)
     if(this.koniec)return
     if(!c.ready(box(od,r-1)))return fail()
     const mapa=c.wycinekDrog(box(od,r-1))
     const w=this.worker=new Worker(new URL('./plan.worker.ts',import.meta.url),{type:'module',name:'kampania-'+SKALA_SWIATA+'-'+mapa.obrot})
     w.onerror=fail
     w.onmessage=(e:MessageEvent<Plan|null>)=>{
       if(this.koniec||this.worker!==w)return
       const plan=e.data
       if(!plan)return fail()
       w.terminate();this.worker=undefined;this.czeka=false
       if(st!==session.story||(!napraw&&st.kampania)||!this.czynny||napraw&&this.stan?.rewizja!==s.rewizja)return
       let nastepny=s
       for(const [id,p] of Object.entries(plan.miejsca))nastepny=ustawMiejsce(nastepny,id as Etap,p,true)
       if(!nastepny.miejsca['3D'])return fail()
       st.piec={...st.piec,trasy:plan.drogi,powroty:plan.powroty,osobno:true}
       if(napraw){
         this.znacznik='';this.zdejmij?.();this.zdejmij=undefined
         this.h.toast(tx('Piekarka wskazuje osobne wejście. Idź za złotą strzałką.','The baker points out a separate entrance. Follow the gold arrow.'))
       }
       this.stan=nastepny
       this.h.przejmij()
       this.zapisz()
     }
     const l=st.luska
     const staraLuska=l&&!l.done&&l.m===c.id?{x:l.x*M/(l.s||M),y:l.y*M/(l.s||M)}:undefined
     w.postMessage({mapa,od,szukaj:!a,opcje:{kmh:PREDKOSC_PIESZO_KMH*szybkoscPostaci(session.exp),cywile:this.h.ludzie().map(xy),interakcje:[...this.h.interakcje(),...c.tablice,...c.odkrycia.query(box(od,r-1))].map(xy),luskaOdebrana:s.luska,staraLuska}} satisfies Wejscie)
   }catch{fail()}
 }
 private async dalszaMapa(wyprawa:boolean){
   const s=this.stan!,c=this.h.city,od=this.naMapie(wyprawa?'6A':'1A')
   if(!od||this.czeka||this.koniec)return
   this.czeka=true
   const fail=()=>{
     this.worker?.terminate();this.worker=undefined;this.czeka=false
     this.ponow=this.h.sc.time.now+12000
     if(!this.koniec)this.h.toast(tx('Sprawdzam dostępne drogi. Spróbuję ponownie.','Checking available roads. I’ll try again shortly.'))
   }
   try{
     const kmh=Math.max(60,PREDKOSC_PIESZO_KMH*szybkoscPostaci(session.exp))
     // Stream only the departure area. Already resident, larger maps can
     // supply a distant depot without fetching an 18 km square on mobile.
     const r=wyprawa?Math.max(2400,Math.ceil(odl(od,this.naMapie('7A')!))+80):2050
     await c.ensure(od.x,od.y,r*M)
     if(this.koniec)return
     if(!c.ready(box(od,r-1)))return fail()
     const zasieg=wyprawa?[18100,10500,6000,3500].find(k=>k>r&&c.ready(box(od,k)))??r:r
     const mapa=c.wycinekDrog(box(od,zasieg-1))
     const w=this.worker=new Worker(new URL('./plan.worker.ts',import.meta.url),{type:'module',name:'kampania-'+SKALA_SWIATA+'-'+mapa.obrot})
     w.onerror=fail
     w.onmessage=({data}:MessageEvent<Plan|null>)=>{
       if(this.koniec||this.worker!==w)return
       if(!data?.miejsca[wyprawa?'6F':'4A'])return fail()
       w.terminate();this.worker=undefined;this.czeka=false
       if(s!==this.stan||this.zajety||!this.czynny)return
       if(data.pary)this.dane.pary=data.pary
       this.stan=this.dolacz(s,data)
       this.zapisz()
     }
     w.postMessage({mapa,od,szukaj:false,opcje:{kmh,cywile:this.h.ludzie().map(xy)},
       ...(wyprawa?{wyprawa:s.miejsca['7A']}:{dalej:s.miejsca['1B']})} satisfies Wejscie)
   }catch{fail()}
 }
 private dolacz(s:StanKampanii,plan:Odcinek){
   for(const [id,p] of Object.entries(plan.miejsca)){
     s=ustawMiejsce(s,id as Etap,p,true)
     delete this.dane.trasy[id as Etap]
   }
   Object.assign(this.dane.trasy,plan.drogi)
   return s
 }
 private zapisz(po?:()=>void){
   if(!this.stan||this.koniec)return
   this.zajety=true;this.bladZapisu=false;this.poZapisie=po
   session.story.kampania=zapiszKampanie(this.stan)
   this.h.hud()
   void this.h.save().then(ok=>{
     if(this.koniec)return
     if(ok!==true)throw Error('save')
     this.zajety=false
     this.h.hud()
   }).catch(()=>{if(!this.koniec){this.bladZapisu=true;this.zajety=false;this.h.toast(tx('Nie udało się potwierdzić zapisu. Ponów przy celu.','Save not confirmed. Retry at the objective.'))}})
 }
 private kontekst(s:StanKampanii):Kontekst{
   return {...s,poWymianie:this.dane.przyneta==='gotowa',wozPieca:s.miejsca['1B']?.wariant==='woz',
     sluzba:session.story.nabor?.status==='ukonczony'?'straz':s.sluzba,
     lukMarcina:s.lukMarcina||session.story.nabor?.luk==='luk_marcina',powiernik:s.etap==='8A'&&s.pomocUzyta?undefined:s.powiernik,jezyk:lang,zagrozenie:zagrozenie11(s),wozDostepny:s.miejsca['6D']?.wariant!=='przy_wyjezdzie',wariant:s.miejsca[s.etap]?.wariant,pogoda:isWet()?'deszcz':'sucho',
     bron:ammoOf(item(gear.equip.bron))==='strzaly'?'luk':gear.equip.bron?'inna':'brak'}
 }
 private naMapie(id:Etap){
   const a=this.stan?.miejsca[id]
   if(!a)return null
   return this.h.city.fromLatLon(a.lat,a.lon)
 }
 private cel(){
   const s=this.stan
   if(s?.odlozona)return null
   if(!s||!this.czynny||!this.dane||s.status==='koniec'||(s.etap==='6A'&&!s.miejsca['6F']))return null
   if(this.sala==='piec'){
     if(s.etap==='3B')return stacje.stol
     if(s.etap==='3C')return this.dane.obejscie?stacje.obejscie:stacje.korba
     if(s.etap==='3D')return stacje.plaszcz
     return null
   }
   if(this.sala==='kotly'){
     if(s.etap==='8A')return pole(15,11)
     if(s.etap==='8B')return [pole(10,5),pole(18,5),pole(26,5)][s.podetap]
     if(s.etap==='8C')return pole(29,11)
     return null
   }
   if(this.sala==='sklad')return s.etap==='2A'?stacje.sklad:null
   if(!this.naZewnatrz)return null
   return this.naMapie(s.etap)
 }
 private opis(){
   const s=this.stan!,v=widokEtapu(s.etap,this.kontekst(s))
   if(s.etap==='1A'){v.nazwa=tx('Piekarka','Baker');v.cel=tx('Porozmawiaj z piekarką przy posterunku.','Talk to the baker at the guard post.')}
   if(s.etap==='1B')v.cel=s.miejsca['1B']?.wariant==='woz'?tx('Podejdź do pieca na wozie piekarki.','Approach the oven on the baker’s wagon.'):tx('Podejdź do ceglanego pieca przy wejściu do piekarni.','Find the brick oven at the bakery entrance.')
   if(s.etap==='1C'){v.nazwa=tx('Półka przy piecu','Oven shelf');v.cel=tx('Przy tym samym piecu zbadaj drżącą półkę.','Inspect the rattling shelf at the same oven.')}
   if(s.etap==='1D'&&!s.luska){
     if(this.prowadzi){
       v.nazwa='Julka'
       v.cel=tx('Idź za Julką. Widziała, gdzie coś spadło.','Follow Julka. She saw something fall.')
     }else{
       v.nazwa=tx('Smocza łuska','Dragon scale')
       v.cel=tx('Obejrzyj łuskę i wybierz, jak odzyskać zawór.','Inspect the scale and choose how to recover the valve.')
       v.wpis=tx('Coś błyszczy w mące. Podejdź do łuski i zbadaj ślady z Julką.','Something glints in the flour. Inspect the scale with Julka.')
     }
   }
   if(s.etap==='2A'&&!this.dane.fala)v.cel=tx('Podejdź do skrzyni i pokonaj chochliki.','Approach the crate and defeat the imps.')
   if(s.etap==='2A'&&this.dane.fala==='tragarz'){
     v.cel=tx('Otwórz skrzynię tragarza i zabierz zawór.','Open the carrier’s crate and take the valve.')
     v.nazwa=tx('Skrzynia tragarza','Carrier’s crate')
     v.wpis=tx('Chochliki uciekły. Mogę już zajrzeć do skrzyni.','The imps are gone. I can check the crate now.')
   }
   if(s.etap==='2D'){
     const stol=this.naMapie('2D'),piec=this.naMapie('1B')
     v.cel=stol&&piec&&odl(stol,piec)<2
       ?tx('Wróć do pieca. Pokaż zawór alchemiczce.','Return to the oven and show the alchemist the valve.')
       :tx('Zanieś gorący zawór do alchemiczki.','Take the hot valve to the alchemist.')
   }
   if(this.naZewnatrz&&['3B','3C','3D'].includes(s.etap)){
     v.nazwa=tx('Właz','Hatch');v.cel=tx('Wróć do komory pod piecem.','Return to the chamber beneath the oven.')
   }

   if(s.etap==='3A'&&this.dane.sruby){
     v.wpis+=' '+(this.dane.sruby==='kieszen'
       ?tx('W kieszeni mam garść śrub z kosza alchemiczki.','I’ve got a handful of screws from the alchemist’s basket in my pocket.')
       :tx('Śruby z kosza zostały u alchemiczki.','I left the screws from the basket with the alchemist.'))
   }
   if(s.etap==='7C'&&srubyDoObejm(this.gra())){
     v.cel=tx('Pomóż majstrowi zamocować obejmy na wozie.','Help the mechanic fit the clamps to the wagon.')
     v.wpis=this.dane.sruby==='kieszen'
       ?tx('Mam jeszcze śruby z kosza. Pokażę je majstrowi.','I still have the screws from the basket. I’ll show them to the mechanic.')
       :tx('Bez obejm kocioł będzie się przesuwał na wozie.','Without clamps the boiler will slide around on the wagon.')
   }
   if(s.etap==='7D'&&s.naprawy.includes('7C')&&this.dane.sruby&&!(s.powiernik==='piekarka'&&s.pomocUzyta))
     v.wpis=tx('Śruby z kosza trzymają obie obejmy. Możemy ruszać po kocioł.','The screws from the basket hold both clamps in place. We can go and get the boiler.')
   if(s.etap==='8A')v.cel=cel11(this.gra())??v.cel
   if(this.drzwi())v.cel=tx('Wejdź do składu części.','Enter the parts yard.')
   if(this.grupa==='final')v.cel=tx('Obroń wóz. Pozostało ','Defend the wagon. Remaining ')+this.przeciwnicy.size
   else if(this.grupa)v.cel=tx('Pokonaj chochliki. Pozostało ','Defeat the imps. Remaining ')+this.przeciwnicy.size
   else if(s.etap==='2C'&&this.dane.przyneta==='gotowa')v.cel=tx('Wróć do skrzyni po zawór.','Return to the crate for the valve.')
   else if(s.etap==='2C'&&this.dane.przyneta)v.cel=tx('Odejdź od skrzyni na co najmniej 8 m i poczekaj na wymianę.','Move at least 8 m away from the crate and wait for the trade.')
   else if(s.etap==='3C'&&this.sala==='piec')v.cel=this.dane.obejscie?tx('Otwórz upust pary w bocznym przejściu.','Open the steam outlet in the side passage.'):tx('Podejdź do korby przy kotle.','Approach the crank beside the boiler.')
   return v
 }
 // Saved bends are for movement (Julka and wagons). The HUD and journal share the interaction point.
 goal():QuestInfo|null{
   if(this.tablica&&this.dane)return this.orwin.goal(this.gra())??this.warta.goal(this.gra())
   const pos=this.cel()
   if(!pos||!this.przejmuje)return null
   const v=this.opis()
   const etap=this.stan!.etap
   const wysoki=osoba(etap)||etap==='1A'||etap==='2D'||etap==='1B'||etap==='1C'||(etap==='1D'&&this.stan!.luska)||this.naZewnatrz&&etap[0]==='3'
   if(this.prowadzi&&this.spacer){
     const p=this.spacer.p
     return {id:SPRAWA,main:true,title:v.tytul,text:v.cel,pos:p,arrowLift:52,color:'#ffd76a'}
   }
   // There is no destination while the player must move away in any direction.
   const odchodze=etap==='2C'&&this.dane.przyneta===true
   return {id:SPRAWA,main:true,title:v.tytul,text:v.cel,pos:odchodze?null:pos,arrowLift:wysoki?22:8,color:'#ffd76a'}
 }
 dziennik(){
   const s=this.stan
   if(!s||!this.dane||!this.czynny)return
   const akcje:{tekst:string;wybierz:()=>void}[]=[]
   if(s.odlozona)akcje.push({tekst:tx('Podpisz zgłoszenie','Sign the report'),wybierz:()=>this.przywroc()})
   if(trop(s.etap)&&!this.grupa&&this.naZewnatrz&&!this.zajety&&!this.bladZapisu){
     for(const [id,n] of Object.entries(nazwy()))if(id!==s.etap)akcje.push({tekst:n,wybierz:()=>{if(s===this.stan)this.zmien(id,true)}})
   }
   if(s.status==='koniec'){
     akcje.push({tekst:tx('List','Letter'),wybierz:()=>list12(this.gra())})
     const wpis=this.dane.q14?.etap==='koniec'?this.warta.opis(this.gra()):wpis12(this.gra())
     const f=this.dane.szczelina?.progress
     return {tekst:wpis+'\n'+(f?celOrwina(f):tx('Drugie jabłko · Odbierz wiadomość.', 'The Second Apple · Pick up the message.')),akcje,osobno:true}
   }
   const koniec=!this.cel()&&s.etap>='4A'
   const tekst=koniec?tx('Sprawdzanie drogi do kolejnego punktu…','Checking the route to the next stop…'):
     s.odlozona?tx('Piekarka nadal czeka na zgłoszenie.','The baker is still waiting to file a report.'):this.opis().wpis
   return {tekst:s.numer+' · '+tekst,akcje,osobno:koniec||s.odlozona}
 }
 private get prowadzi(){return !!this.spacer&&!this.spacer.koniec&&this.stan?.etap==='1D'}
 private zakonczSpacer(){
   this.julka?.destroy();this.julka=undefined;this.spacer=undefined;this.przyLusce=undefined
 }
 private prowadz(now:number){
   const s=this.stan!,{city,player,sc}=this.h
   if(s.etap!=='1D'||!this.naZewnatrz||s.luska){this.zakonczSpacer();return}
   const trasa=this.dane.trasy['1D']
   if(!trasa||trasa.length<2)return
   if(!this.spacer){
     this.spacer=new Spacer(trasa.map(a=>city.fromLatLon(a.lat,a.lon)),player,this.dane.marsz)
     this.czasJulki=now
   }
   const m=this.spacer
   const dt=(now-this.czasJulki)/1000
   this.czasJulki=now
   if(!this.julka&&odl(m.p,player)<125)this.julka=przewodniczka(sc)
   if(now>=this.poLocie&&!this.zajety&&!this.bladZapisu&&!this.h.walka()&&!player.level){
     if(!this.zaproszona&&!m.koniec&&odl(m.p,player)<25){
       this.zaproszona=true;this.wolanie=now+8000
       this.julka?.ustaw(m.p,player,true,false)
       this.h.dialog({title:'Julka',text:m.od>15||!this.poLocie?tx('Wracamy po łuskę? Chodź, pamiętam, gdzie spadła.','Ready to keep going? I’ll show you where the scale fell.'):tx('Widzisz? Coś mu odpadło ze skrzydła! Wiem, gdzie spadło. Chodź, pokażę ci.','Did you see that? Something fell from its wing! I saw where it landed. Come on, I’ll show you.'),
         kto:null,wypowiedz:{portret:portrety.Julka,prawa:true,kolejna:false},buttons:[tx('Idę za tobą','Lead the way')],onChoose:()=>{}})
       return
     }
     const szla=!m.koniec
     m.krok(player,dt,PREDKOSC_PIESZO_KMH*szybkoscPostaci(session.exp)/3.6)
     this.dane.marsz=m.od
     if(szla&&m.koniec){this.h.toast(tx('Julka woła „Tu, w mące! Zobacz, co błyszczy!”','Julka calls out, “Here in the flour! See that glint?”'),4200);this.h.hud()}
     if(m.czeka&&now>=this.wolanie){
       this.wolanie=now+14000
       this.h.toast(tx('Julka woła „Tędy! Zaczekam na ciebie!”','Julka calls out, “This way! I’ll wait for you!”'),3200)
     }
   }
   if(m.koniec&&this.julka){
     const obok=this.przyLusce??=Array.from(okregi(m.p,5,6,1)).find(a=>wolne(city,a.x,a.y)&&prosto(city,m.p,a))??m.p
     if(obok)this.julka.ustaw(obok,player,true,false)
   }
   else this.julka?.ustaw(m.p,player,m.czeka,m.czeka&&this.wolanie-now>10500)
 }
 update(now:number){
   if(this.h.player.isDead&&this.grupa==='final')this.przerwij()
   if(!this.czynny){this.zakonczSpacer();this.zdejmij?.();this.zdejmij=undefined;this.znacznik='';return}
   if(!this.h.ready()||this.h.player.isDead)return
   if(!this.stan&&!this.czeka&&now>this.ponow&&this.uprawniony)void this.planuj()
   const s=this.stan
   if(!s||!this.dane)return
   if(!this.dane.osobno&&this.naZewnatrz&&s.etap<='1C'&&!this.czeka&&!this.zajety&&now>this.ponow){
     const piec=this.naMapie('1B')
     if(piec&&this.h.city.ready(box(piec,25))){
       if(s.miejsca['1B']?.wariant==='stoisko'||this.h.city.places.some(q=>odl(q.door,piec)<=20)
           ||this.h.interakcje().some(q=>odl(q,piec)<=20))void this.planuj(true)
       else this.dane.osobno=true
     }
   }
   if(!this.zajety&&!this.bladZapisu&&this.poZapisie){
     const f=this.poZapisie;this.poZapisie=undefined;f();return
   }
   if(this.bladZapisu&&!this.zajety&&!this.h.walka()){
     this.zajety=true
     this.h.dialog({title:tx('Zapis','Save'),text:tx('Postęp jest zachowany w pamięci. Ponów zapis.','Your progress is held in memory. Retry saving.'),buttons:[tx('Ponów','Retry')],onChoose:()=>this.zapisz(this.poZapisie)})
     return
   }
   if(this.naZewnatrz&&s.zakonczenie){
     const gra=this.gra()
     this.skutki.update(gra)
     if(s.status==='koniec'){this.warta.update(gra);this.orwin.update(gra)}
   }
   if(!this.zajety&&!this.bladZapisu&&!this.czeka&&this.naZewnatrz&&now>this.ponow){
     if(s.etap==='4A'&&!s.miejsca['4A'])void this.dalszaMapa(false)
     if(s.etap==='6A'&&!s.miejsca['6F'])void this.dalszaMapa(true)
   }
   if(this.naZewnatrz&&this.dane.kurs&&!this.zajety&&!this.bladZapisu){
     const id=this.dane.kurs
     const wynik=id===s.etap?this.kurs.krok(this.gra(),now,id,this.h.ostatniAtak()):'stop'
     if(wynik!=='jedzie'){
       this.kurs.destroy();delete this.dane.kurs
       if(wynik==='stop')this.h.toast(tx('Wóz staje. Możesz iść dalej pieszo.','The wagon stops. You can continue on foot.'))
       this.zapisz()
     }
   }
   const p=this.cel()
   this.prowadz(now)
   const blisko=p&&odl(p,this.h.player)<125&&!this.prowadzi
   if(blisko&&p&&!this.zajety&&!this.grupa&&s.etap<='2D'&&this.wskazowka!==s.etap&&this.blisko()){
     this.wskazowka=s.etap
     if(s.etap!=='1D'&&s.etap!=='1C')this.h.toast(this.opis().nazwa+' · '+tx('Naciśnij AKCJĘ lub dotknij celu.','Press ACT or tap the target.'),3000)
   }
   const id=this.naZewnatrz&&s.etap>'3A'&&s.etap<'4A'?'3A':s.etap
   const key=blisko&&!this.grupa?id+s.podetap+this.dane.obejscie:''
   if(this.znacznik!==key){
     this.zdejmij?.();this.zdejmij=undefined;this.znacznik=key
     if(key&&p)this.zdejmij=pokaz(this.h.sc,p,this.drzwi()?'8A':id,s.miejsca[id]?.wariant??'',this.sala==='kotly'?s.podetap:undefined)
   }
   if(s.etap==='2C'&&this.dane.przyneta===true&&p&&odl(p,this.h.player)>=8&&now>=this.czasPrzynety&&!this.zajety){
      this.dane.przyneta='gotowa';this.zapisz()
      this.h.toast(tx('Brzęk! Chochliki zabrały pokrywkę. Wróć po zawór.','Clink! The imps took the lid. Go back for the valve.'))
   }
   if(this.grupa==='final'&&p&&odl(p,this.h.player)>80)this.przerwij()
   if(this.grupa==='tragarz'&&this.naZewnatrz&&p&&odl(p,this.h.player)>80)this.przerwij()
 }
 interactionTargets():InteractionTarget[]{
   const p=this.cel(),s=this.stan
   if(!s||this.zajety||this.bladZapisu||this.grupa||this.h.player.level||!this.czynny||this.dane?.kurs)return []
   if(this.naZewnatrz&&s.status==='koniec'){
     const gra=this.gra()
     return this.orwin.cele(gra,[...this.warta.cele(gra),...this.skutki.cele(gra)])
   }
   if(!p||this.prowadzi||odl(p,this.h.player)>60)return []
   const czynnosci:Partial<Record<Etap,string>>={
     '1B':tx('Zbadaj piec','Inspect oven'),'1C':tx('Zbadaj półkę','Inspect shelf'),'1D':s.luska?tx('Wybierz trop','Pick lead'):tx('Zbadaj łuskę','Inspect scale'),
     '2A':this.dane.fala?tx('Otwórz','Open'):tx('Sprawdź','Investigate'),'2B':tx('Zbadaj worki','Check sacks'),'2C':this.dane.przyneta==='gotowa'?tx('Weź zawór','Take valve'):tx('Wymiana','Trade'),
   }
   return [{...p,id:SPRAWA+':'+s.etap,krotko:czynnosci[s.etap],label:this.opis().nazwa,range:zasieg*M,priority:true,
     kind:osoba(s.etap)?'talk':s.etap==='3A'||this.drzwi()?'enter':'use',run:()=>{if(this.stan===s)this.interact()}}]
 }
 private blisko(){
   const p=this.cel()
   return p&&odl(p,this.h.player)<=zasieg+.1&&!this.h.player.level&&prosto(this.h.city,this.h.player,p)
 }
 powrot():QuestInfo|null{
   return this.tablica&&this.dane?this.warta.powrot(this.gra()):null
 }
 zlecenie():QuestInfo|null{
   if(!this.tablica||!this.stan?.zakonczenie||this.dane?.q12?.zlecenie!=='przyjete')return null
   const z=zlecenie(this.stan.zakonczenie)
   return {id:SPRAWA+'.zlecenie',main:false,title:z.tytul,text:z.opis,pos:this.naMapie(z.cel),arrowLift:20,color:'#e4ae65'}
 }
 get tablica(){return this.czynny&&this.stan?.status==='koniec'&&this.naZewnatrz}
 pokazTablice(){if(this.tablica)tablica12(this.gra())}
 porazka(){if(this.grupa==='final')this.przerwij();this.kurs.destroy()}
 private drzwi(){
   const s=this.stan!
   return this.naZewnatrz&&(s.etap==='8B'||(s.etap==='8A'&&(s.miejsca['8A']?.wariant==='magazyn'||this.wnetrze)))
 }
 interact(){
   if(this.tablica){
     const t=this.interactionTargets().find(a=>odl(this.h.player,a)<=5)
     t?.run()
     return !!t
   }
   if(this.prowadzi||!this.blisko()||this.zajety||this.grupa||this.bladZapisu)return false
   const s=this.stan!
   if(this.dane.kurs)return false
   // Resolve the fallback before asking the player to choose combat or the siding.
   if(s.etap==='8A'&&this.naZewnatrz&&!this.drzwi()){
     const c=this.cel()!
     this.wnetrze=!this.placDostepny(c)
   }
   if(this.drzwi())this.wejdz('kotly')
   else if(s.etap>='4A'){
     const przed=s.etap<'6A'?przed09:s.etap<'7A'?przed10:s.etap<'8D'?przed11:przed12
     przed(this.gra(),()=>this.rozmawiaj())
   }
   else if(this.naZewnatrz&&s.etap>'3A')this.wejdz('piec')
   else if(s.etap==='2A'&&this.dane.fala!=='tragarz'){
     if(this.sala==='sklad')this.fala('tragarz')
     else {
       const p=this.cel()!
       if(s.miejsca['2A']?.wariant!=='podworze'||!bezCywilow(p,10,this.h.ludzie())||teren(this.h.city)(p,10))this.wejdz('sklad')
       else this.fala('tragarz')
     }
   }else if(s.etap==='3C'&&!this.dane.fala)this.fala('pierwsza')
   else if(s.etap==='3C'&&this.dane.obejscie)this.upust()
   else if(s.etap==='2C'&&this.dane.przyneta===true)this.h.toast(this.opis().cel)
   else this.rozmawiaj()
   return true
 }
 private wejdz(sala:Sala){
   const p=this.cel()
   if(!p||this.h.walka()){this.h.toast(tx('Najpierw zakończ walkę.','Finish the fight first.'));return}
   this.h.wejdz({...p,id:SPRAWA,seed:hashLochu(this.stan!.numer+sala)>>>0,sala,rodzaj:'podziemia',nazwa:sala==='kotly'?tx('Skład części','Parts yard'):sala==='piec'?tx('Pod piecem','Under the Oven'):tx('Magazyn','Storehouse')})
 }
 private okno(tekst:string,opcje:[string,()=>void][],tytul=this.opis().nazwa,wypowiedz?:DialogRequest['wypowiedz']){
   const s=this.stan
   let raz=false
   this.h.dialog({title:tytul,text:tekst,kto:null,wypowiedz,dwieKolumny:!!s&&s.etap<='2D'&&opcje.length===3,buttons:[...opcje.map(o=>o[0]),tx('Zamknij','Close')],zamknij:opcje.length,
     onChoose:i=>{
       if(raz||this.koniec||this.stan!==s||this.zajety)return
       raz=true
       if(s?.status==='koniec'||this.blisko())opcje[i]?.[1]()
     }})
 }
 private rozmawiaj(){
   const s=this.stan!
   const v=rozmowa(s.etap,this.kontekst(s),this.kursor)
   this.kursor=v.kursor
   const opcje=v.opcje
   if(s.etap==='2D'){
     // Put the usable action above the optional questions, even on a short screen.
     const i=opcje.findIndex(o=>o.id==='flakon')
     if(i!==-1&&!maMroz())opcje.splice(i,1)
     const kolejnosc=['dalej','flakon','mroz','grot']
     opcje.sort((a,b)=>kolejnosc.indexOf(a.id)-kolejnosc.indexOf(b.id))
   }
   // Keys are ordered by the checked length of the entire pair, including the hideout.
   const prefiks=s.etap==='5A'?'':s.etap
   const polecany=Object.keys(this.dane.pary??{}).find(k=>k.startsWith(prefiks))?.slice(prefiks.length,prefiks.length+2)
   const kto=v.mowi??(s.etap==='6F'&&v.kursor.odpowiedz&&v.kursor.odpowiedz!=='odbior'?tx('Kustoszka','Keeper'):undefined)
   const portret=kto==='@'?'gracz':kto?portrety[kto==='Carrier'&&s.etap>='7A'?'Przewoźnik':alias[kto]??kto]:undefined
   this.okno(v.tekst,opcje.map(o=>[o.id===polecany?o.tekst+tx(' · najkrócej',' · shortest'):
     o.id==='dalej'&&s.etap==='1B'?tx('Zbadaj półkę','Inspect shelf'):
     o.id==='dalej'&&s.etap==='1C'?tx('Obejrzyj blachę','Check tray'):
     o.id==='nastepna'&&v.kursor.odpowiedz==='kopia'?tx('Podpisz i odbierz kopię','Sign and take the copy'):
     o.id==='nastepna'&&v.kursor.odpowiedz==='piec'?tx('Idź do pieca','Go to the oven'):
     o.id==='dalej'&&s.etap==='2D'&&!s.proby.includes('mikstura')?tx('Sprawdź składniki','Check ingredients'):
     o.id==='dalej'&&s.etap==='3A'?tx('Obejrzyj zamek włazu','Inspect the hatch lock'):
     o.tekst,()=>{
        const r=v.wybierz(o.id)
        if(!r)return
        this.kursor=r.kursor
        if(!r.wybor){this.rozmawiaj();return}
        if(r.kursor){this.zmien(r.wybor,false,()=>this.rozmawiaj());return}
        this.wykonaj(s.etap,r.wybor)
     }]),kto==='@'?session.name:kto??(s.etap==='1A'?tx('Posterunek straży','Guard post'):this.opis().nazwa),
       {prawa:v.prawa,portret,kolejna:opcje.length===1&&opcje[0].id==='nastepna'&&v.kursor.odpowiedz!=='kopia'})
 }
 private wykonaj(e:Etap,w:string){
   if(e>='4A'){
     const wykonaj=e<'6A'?q09:e<'7A'?q10:e<'8D'?q11:q12
     wykonaj(this.gra(),w)
     return
   }
   if(e==='1C')return this.polki()
   if(e==='1B')return this.zmien(w,false,()=>{if(this.blisko())this.rozmawiaj()})
   if(e==='2B'&&w==='dalej')return this.worki()
   if(e==='2C'&&w==='dalej'&&this.dane.przyneta!=='gotowa'){
     this.czasPrzynety=this.h.sc.time.now+1600;this.dane.przyneta=true
     this.h.toast(this.opis().cel,4000)
     this.zapisz();return
   }
   if(e==='2D'&&w==='dalej'&&!this.stan!.proby.includes('mikstura'))return this.warzenie()
   if(e==='3A')return this.gwizdy(0)
   if(e==='3B')return this.proba()
   if(e==='3C'){
     if(w==='walka')this.fala('druga')
     else {this.dane.obejscie=true;this.zapisz()}
     return
   }
   if(e==='3D'){
     this.okno(tx('Na klamrze płaszcza wybito siódemkę, taką samą jak na zaworze. W kieszeni jest list przewozowy. Zamiast podpisu ktoś narysował jabłko.','A clasp marked 7. In the pocket is a waybill. Someone drew an apple instead of signing it.'),
       [[tx('Zabierz dowód i wyjdź','Take the evidence and leave'),()=>this.zmien('dalej',false,()=>this.h.wyjdz())]])
     return
   }
   this.zmien(w,false,this.sala==='sklad'&&e==='2A'&&w==='dalej'?()=>this.h.wyjdz():undefined)
 }
 private polki(){
   const prawa=()=>{
     if(this.stan?.podpis){this.okno(tx('Pusta półka wciąż drży pod palcami. Nagle słyszysz świst. Julka wybiega sprawdzić, co przeleciało nad piecem.','The empty shelf trembles. Something whistles outside. Julka runs out and looks up.'),[[tx('Spójrz w górę','Look up'),()=>this.zmien('dalej')]]);return}
     this.okno(tx('Pusta półka wciąż drży pod palcami. Dopisujesz to do zgłoszenia. Został tylko podpis, a Julka już woła cię na zewnątrz.',
       'The empty shelf is vibrating. You add a note to the report. Sign the report. Julka is calling you outside.'),
       [[tx('Podpisz zgłoszenie','Sign the report'),()=>this.zmien('dalej')]])
   }
   this.okno(tx('Blacha dzwoni, choć palnik zgasł.','The tray rattles even with the burner off.'),[
     [tx('Zdejmij blachę','Lift the tray'),()=>this.gra().mowi('Julka',
       tx('Teraz cicho. Chodź, połóż rękę tutaj, obok mojej.','It’s quiet now. Here, put your hand next to mine.'),
       true,[[tx('Dotknij pustej półki','Touch the empty shelf'),prawa]])]
   ])
 }
 private worki(){
   const otworz=(slad:string)=>this.okno(slad,[
     [tx('Otwórz worek i zabierz zawór','Open the sack and take the valve'),()=>this.zmien('dalej')]
   ])
   const metody:[string,()=>void][]=[
     [tx('Obejrzyj pieczęcie','Inspect the seals'),()=>otworz(tx('Na dwóch pieczęciach wyraźnie widać godło składu. Z trzeciej wosk spłynął po sznurku.',
       'Two seals show the depot crest clearly. On the third sack, wax has run down the string.'))],
     [tx('Dotknij worków','Feel the sacks'),()=>otworz(tx('Pierwsze dwa worki są chłodne. Przez płótno trzeciego czujesz ciepło i zarys smoczego ogona.',
       'Two sacks are cold. Through the third you feel the warm curve of a dragon’s tail.'))],
   ]
   if(isWet())metody.push([tx('Przyjrzyj się płótnu','Check the damp cloth'),()=>otworz(tx('Deszcz przemoczył wszystkie trzy worki. Tylko na jednym widać suchą plamę w kształcie skrzydła.',
     'The rain has soaked all three sacks. Only one has a dry patch shaped like a wing.'))])
   this.okno(tx('Jak poszukasz zaworu?','How will you look for the valve?'),metody)
 }
 private warzenie(){
   const [w,g]=skladniki('mroz')
   const braki=w.ile<w.n||g.ile<g.n
   const tekst=tx('Warzywa','Vegetables')+' '+w.ile+'/5   ·   '+tx('Grzyby','Mushrooms')+' '+g.ile+'/2\n'+
     (braki?tx('Daj, co masz, ja dołożę resztę. Tylko sprawdź, co tam brzęczy w koszu. Moje marchewki zwykle siedzą cicho, a nie brzęczą.', 'Give me what you have and I’ll add the rest. Can you check what’s rattling in my basket? My carrots are usually quiet. They don’t rattle.'):
       tx('Masz wszystko, czego nam trzeba. Na jeden flakon zużyjemy pięć warzyw i dwa grzyby.', 'You have enough. One vial takes 5 vegetables and 2 mushrooms.'))
   this.okno(tekst,[[braki?tx('Zajrzyj do kosza','Look in the basket'):tx('Uwarz esencję mrozu','Brew frost essence'),()=>{
      if(!braki)return this.zmien('dalej')
      this.okno(tx('Między marchewkami a grzybami leży garść śrub. Skąd one mogły się wziąć?','There’s a handful of screws among the carrots and mushrooms. How did they get there?'),
       [[tx('Oddaj śruby alchemiczce','Give the screws to the alchemist'),()=>this.zmien('dalej',false,undefined,'alchemiczka')],
        [tx('Schowaj do kieszeni','Pocket the screws'),()=>this.zmien('dalej',false,undefined,'kieszen')]],
       tx('Kosz alchemiczki','The alchemist’s basket'))
   }],[tx('Kup lub uwarz esencję','Buy or brew essence'),()=>this.h.alchemia()]])
 }
 private gwizdy(n:number){
   const opcje:[string,()=>void][]=[tx('Dolna','Bottom'),tx('Środkowa','Middle'),tx('Górna','Top')].map((t,i)=>[t,()=>{
     if(i!==[0,2,1][n]){this.h.toast(tx('Zamek odskoczył. Spróbuj od początku.','The lock sprang back. Start again.'));return this.gwizdy(0)}
     if(n===2)this.zmien('dalej',false,()=>this.wejdz('piec'))
     else this.gwizdy(n+1)
   }])
   opcje.push([tx('Posłuchaj jeszcze raz','Listen again'),()=>this.okno(
     tx('Najpierw gwiżdże dolna łuska, potem górna, a na końcu środkowa.','The bottom scale whistles first, then the top one, then the middle one.'),
     [[tx('Wróć do zamka','Back to the lock'),()=>this.gwizdy(n)]])])
   this.okno((n?tx('Która teraz?', 'Which one next?'):tx('Na zamku włazu są trzy takie same łuski jak na smoku. Którą naciśniesz najpierw?',
     'The hatch lock has three scales just like the dragon’s. Which one will you press first?'))+'  '+n+'/3',opcje)
 }
 private proba(){
   const n=this.stan!.podetap
   const tekst=[tx('Majster trzyma klapę.','The mechanic holds the hatch.'),
     tx('Na zatrzasku osiada szron.','Frost coats the latch.'),
     tx('Obok miski leży ciepły kamień. Jak sprawdzisz, czy to on podgrzewa wodę?', 'A warm stone lies beside the bowl. How will you test whether it heats the water?')][n]
   const a=[[tx('Zamroź zatrzask · 3 many','Freeze the latch · 3 mana')],
     [tx('Uderz młotkiem w zatrzask','Strike the latch with the hammer')],
     [tx('Odsuń kamień od miski','Move the stone away'),tx('Dolej wody','Add water')]][n]
   this.okno(tekst,a.map((t,i)=>[t,()=>{
     if(i!==0){this.okno(tx('Woda na chwilę stygnie. Po chwili z dna znów unoszą się bąbelki.', 'The water cools briefly. Then bubbles start rising again.'),
        [[tx('Spróbuj inaczej','Try something else'),()=>this.proba()]]);return}
     if(!n&&!wydajMane(3,poziomPostaci(session.exp))){this.h.toast(tx('Poczekaj na odnowienie many.','Let mana recover first.'));return}
     const wynik=[tx('Narasta sopel. Mana ','An icicle grows. Mana ')+Math.floor(zasoby.m),tx('Z młotka bucha mróz. Zatrzask puszcza.','Frost bursts from the hammer. The latch comes free.'),tx('Bez kamienia woda stygnie. Kiedy kładziesz go z powrotem, sopel zaczyna się topić.','The water cools. When the stone returns the ice melts.')][n]
     const sc=this.h.sc,p=stacje.stol
     const fx=sc.add.graphics({x:p.x,y:p.y-16}).setDepth(p.y+5)
     fx.fillStyle(n===2?0xffba57:0x9deaff).fillTriangle(-4,-6,4,-6,0,9)
     sc.tweens.add({targets:fx,alpha:0,y:p.y-24,duration:1500,onComplete:()=>fx.destroy()})
     this.h.toast(wynik,3100);this.zmien('dalej')
   }]))
 }
 private upust(){
   this.okno(tx('Para syczy w górnej rurze. Dolna prowadzi do odpływu.','Steam hisses above. The lower pipe leads to the drain.'),
     [[tx('Otwórz odpływ','Open the drain'),()=>this.zmien('obejscie')],[tx('Wróć do korby','Back to the crank'),()=>{this.dane.obejscie=false;this.zapisz()}]])
 }
 private gra():Gra{
   const host=this, h=this.h
   return {
     get s(){return host.stan!},get dane(){return host.dane},
     city:h.city,player:h.player,sc:h.sc,toast:h.toast,alchemia:h.alchemia,
     okno:(t,o,n)=>this.okno(t,o,n),
     mowi:(k,t,prawa,o)=>this.okno(t,o,k==='@'?session.name:k,{prawa,
        portret:k==='@'?'gracz':portrety[alias[k]??k],kolejna:o.length===1&&o[0][0]===tx('Dalej','Continue')}),
     rozmowa:()=>this.rozmawiaj(),
     zmien:(w,z,po)=>this.zmien(w,false,po,z),
     zapisz:po=>this.zapisz(po),
     przelot:()=>przelot(h.sc,h.player,this.naMapie('6D')??h.player),
     fala:(n,po)=>this.obrona(n,po)
   }
 }
 private napastnicy(c:XY){
   return [{x:c.x+7*M,y:c.y},{x:c.x-7*M,y:c.y},{x:c.x,y:c.y+8*M}]
 }
 private placDostepny(c:XY){
   return bezCywilow(c,14,this.h.ludzie())&&this.napastnicy(c).every(a=>wolne(this.h.city,a.x,a.y)&&prosto(this.h.city,c,a))
 }
 private obrona(n:0|1|2|3,po:()=>void){
   if(this.grupa||this.zajety||!this.blisko()||this.stan?.etap!=='8A')return
   const c=this.cel()!,wewn=this.sala==='kotly'
   const miejsca=wewn?[pole(19,11),pole(19,14),pole(17,8)]:
     this.napastnicy(c)
   if(!wewn&&!this.placDostepny(c)){
     this.wnetrze=true
     return this.wejdz('kotly')
   }
   this.poFali=po
   this.grupa='final'
   const g=this.gra()
   for(const a of miejsca.slice(0,[1,2,3,1][n])){
     const e=this.h.spawn(a,n>=2,n===3&&zagrozenie11(g.s)==='naped')
     ustaw11(g,e,n)
     this.przeciwnicy.add(e)
   }
   if(n===2)para11(g,this.przeciwnicy)
   this.h.hud()
 }
 private fala(f:Fala){
   if(this.grupa||this.zajety)return
   const punkt=this.cel()!,druga=f==='druga'
   const pozycje=this.naZewnatrz?[{x:punkt.x-5*M,y:punkt.y},{x:punkt.x+5*M,y:punkt.y}]:
     f==='tragarz'?[pole(17,10),pole(18,13)]:druga?[pole(21,10),pole(23,14),pole(25,11)]:[pole(19,11),pole(21,14)]
   if(this.naZewnatrz&&pozycje.some(p=>!wolne(this.h.city,p.x,p.y)||!prosto(this.h.city,punkt,p)))return this.wejdz('sklad')
   this.grupa=f
   for(const p of pozycje)this.przeciwnicy.add(this.h.spawn(p,druga))
   this.h.hud()
 }
 zabity(e:Slime){
   if(!this.przeciwnicy.delete(e))return false
   if(!this.przeciwnicy.size){
     const f=this.grupa;this.grupa=undefined
     if(f==='final'){
       const po=this.poFali;this.poFali=undefined
       this.rozliczam=true
       try{po?.()}finally{this.rozliczam=false}
     }
     else if(f==='druga')this.zmien('walka')
     else{
       this.dane.fala=f
       this.h.toast(f==='tragarz'?tx('Chochliki pokonane! Otwórz skrzynię tragarza.','The imps are down! Open the carrier’s crate.'):tx('Słychać stukanie. Wybierz drogę przy korbie.','Knocking in the pipes. Choose a route at the crank.'))
       this.zapisz()
     }
   }
   return true
 }
 private przerwij(){
   for(const e of this.przeciwnicy)this.h.usun(e)
   this.przeciwnicy.clear();this.grupa=undefined;this.poFali=undefined
 }
 private zmien(w:string,zdalnie=false,po?:()=>void,zastepstwo:boolean|LosSrub=false){
   const s=this.stan
   if(!s||this.zajety||this.bladZapisu||!this.czynny)return
   // The killing blow can land several metres away from the crank.
   const poWalce=this.rozliczam&&s.etap==='8A'||s.etap==='3C'&&w==='walka'&&this.sala==='piec'
   if(!poWalce&&!zdalnie&&!this.blisko())return
   if(zdalnie&&!(s.odlozona&&w==='dalej')&&!(trop(s.etap)&&trop(w)&&!this.grupa))return
   if(s.etap==='2D'&&w==='flakon'&&!maMroz()){this.h.toast(tx('Potrzebujesz flakonu mrozu.','You need a frost vial.'));return}
   const r=krok(s,{etap:s.etap,wybor:w,rewizja:s.rewizja})
   if(!r.ok)return
   if(s.etap==='1D'&&!s.luska&&!session.story.luska?.done&&!addFruit('luska')){this.h.toast(tx('Zwolnij miejsce na łuskę.','Make space for the scale.'));return}
   if(r.wytworzenie){
     // Both clamps already exist on this route. Do not charge the standard recipe, even partially.
     const gotowe=r.wytworzenie==='mocowania'&&srubyDoObejm(this.gra())
     const ok=gotowe?'ok':wytworz(r.wytworzenie,!!zastepstwo)
     if(ok!=='ok'){this.h.toast(ok==='braki'?tx('Brakuje składników.','Missing ingredients.'):tx('Zwolnij miejsce na flakon.','Make space for the vial.'));return}
     // Record the story choice only after the vial fits. Other recipes use a boolean subsidy.
     if(r.wytworzenie==='mroz'&&typeof zastepstwo==='string')this.dane.sruby=zastepstwo
     if(r.wytworzenie==='stroiki')this.h.toast(tx('Majster mocuje jeden stroik przy piecu. Drugi zabierasz do porównania próbek.','One fork goes to the oven. You keep the other.'))
     else if(gotowe)this.h.toast(tx('Majster przykręca obie obejmy śrubami z kosza.','The mechanic fastens both clamps with the screws from the basket.'))
     else if(r.wytworzenie==='mocowania')this.h.toast(tx('Mocowania gotowe.','Mounts ready.'))
     else {
       const wynik=zastepstwo==='kieszen'?tx('Chowasz śruby do kieszeni. ','You pocket the screws. '):
         zastepstwo==='alchemiczka'?tx('Oddajesz śruby alchemiczce. ','You give the screws to the alchemist. '):''
       this.h.toast(wynik+tx('Esencja mrozu jest w plecaku. Przeciągnij ją na broń.','Frost essence is in your bag. Drag it onto your weapon.'),wynik?5500:4000)
     }
   }
   let next=r.stan
   if(next.etap!==s.etap&&next.etap>='5B'&&next.etap<='5D'){
     const prefix=(next.tropy[0]??'')+next.etap
     const para=Object.entries(this.dane.pary??{}).find(([k])=>k.startsWith(prefix))?.[1]
     if(!para)return
     next=this.dolacz(next,para)
     if(next.tropy.length)delete this.dane.pary
   }
   if(next.etap!==s.etap&&this.dane.trasy[next.etap]?.length&&
      (next.transport==='woz'&&['6B','6C','6D'].includes(next.etap)||next.etap==='6F'&&next.powrotOplacony))
     this.dane.kurs=next.etap
   if(s.etap==='8A'&&w==='zwyciestwo'){
     session.coins+=45
     this.h.toast(tx('Skrzynia III fali · 45 monet','Wave III chest · 45 coins'))
   }
   if(s.etap==='8C'&&this.sala==='kotly')po=()=>this.h.wyjdz()
   if(next.etap!==s.etap){
     this.kursor=undefined
     this.dane.przyneta=false;this.czasPrzynety=0;this.dane.fala=undefined;this.dane.obejscie=false
   }
   if(s.etap==='1C'&&session.story.st==='start')session.story.st='cien'
   if(s.etap==='1C'&&!s.cien){
     this.poLocie=this.h.sc.time.now+3000
     przelot(this.h.sc,this.h.player,this.naMapie('1D')!)
   }
   if(s.etap==='1D'){delete this.dane.marsz;this.zakonczSpacer()}
   if(s.etap==='1D'&&!s.luska&&!session.story.luska?.done){
     session.story.luska={m:this.h.city.id,...xy(this.h.player),s:M,done:true}
   }
   if(s.etap==='2A'&&w==='dalej'&&this.grupa)return
   if(trop(s.etap)&&s.etap!=='2A'&&next.etap==='2D'){
     const piec=s.miejsca['1B']!
     next.miejsca={...next.miejsca,'2D':{...piec,wariant:'czeladniczka'}}
     this.dane.trasy['2D']=this.dane.powroty[s.etap];delete this.dane.trasy['3A']
   }
   if(r.exp){
     session.exp+=inneExp(r.exp)
     const profesja=!this.dane.zawod&&poziomPostaci(session.exp)>=5
     if(profesja)this.dane.zawod=true
     this.h.toast('+'+r.exp+' EXP'+(profesja?tx(' · Szef straży pomoże wybrać profesję.',' · The guard chief can help you choose a vocation.') : ''),3500)
   }
   this.stan=next
   if(next.etap!==s.etap){
     this.wskazowka=''
     if(!po&&!next.odlozona&&(next.etap==='1B'||next.etap==='1C'||trop(next.etap)||next.etap==='2D'||next.etap==='3A')){
       po=()=>{
         const cel=this.opis().cel
         this.h.toast((trop(next.etap)?tx('Masz łuskę. ','You have the scale. '):next.etap==='2D'?tx('Masz zawór! ','You have the valve! '):'')+cel,5500)
       }
     }
   }else if(next.odlozona)this.h.toast(tx('Wrócisz do sprawy z dziennika lub tablicy ogłoszeń.','Return to the case from your journal or a noticeboard.'),5500)
   this.zapisz(po)
 }
 destroy(){
   this.zakonczSpacer();this.orwin.destroy();this.warta.destroy();this.skutki.destroy();this.kurs.destroy()
   this.koniec=true;this.worker?.terminate();this.zdejmij?.();this.przeciwnicy.clear()
 }
}
