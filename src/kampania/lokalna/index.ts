import { type CityMap, PX_PER_M as M } from '../../map/CityMap'
import { PREDKOSC_PIESZO_KMH } from '../../czasPodrozy'
import { prosto } from '../../nabor/miejsca'
import { type XY, drogi, dlugosc, odl, xy } from './droga'
import { box, okregi, sasiedztwo, teren, uslugi } from './teren'

export interface PunktKampanii extends XY {
  id:string; wariant:string; od?:string; metry:number; sekundy:number; droga:XY[]
  lat:number;lon:number;warstwa:0|-1;powod?:string;lokalny:boolean
}
export type Trop='5B'|'5C'|'5D'
export interface OpcjeLokalne {
  kmh?:number; zasiegM?:number; cywile?:XY[]; interakcje?:XY[]; wyklucz?:(p:XY)=>boolean
  luskaOdebrana?:boolean; staraLuska?:XY; tylkoPiec?:boolean
  piec?: XY & {wariant:string}; wszystkiePary?:boolean
  trop?:'2A'|'2B'|'2C'; para?:[Trop,Trop]
}
export function minimumMarszu(kmh:number) {
  if(!(kmh>0 && Number.isFinite(kmh)))throw new RangeError('kmh')
  return Math.max(280,Math.ceil(kmh/3.6*20/10)*10)
}
export function bezCywilow(p:XY,r:number,cywile:XY[]) {
  return cywile.every(q=>odl(p,q)>=r+18)
}
type Miejsce=XY&{typ?:string}

/** Snapshot for planning outside the render loop. The caller preloads the
 * area; an incomplete tile set never becomes a new permanent fallback. */
export function planLokalny(city:CityMap,posterunek:XY,op:OpcjeLokalne={}){
  // If a core stop has no viable outdoor anchor, try another bakery before
  // committing to a combined scene. This never relocates an accepted plan.
  if(op.piec)return wariantPlanu(city,posterunek,op,[])
  const pomijane:XY[]=[]
  let best=wariantPlanu(city,posterunek,op,pomijane)
  const koszt=(p:typeof best)=>p.punkty.filter(q=>['1B','2A','7A','8A'].includes(q.id)&&q.lokalny&&!q.droga.length).length
  for(let i=1;i<6 && koszt(best)>0;i++){
    const piec=best.punkty.find(p=>p.id==='1B')
    if(!piec||piec.lokalny)break
    pomijane.push(piec)
    const alternatywa=wariantPlanu(city,posterunek,op,pomijane)
    const drugi=alternatywa.punkty.find(p=>p.id==='1B')
    if(!drugi||drugi.lokalny)break
    if(koszt(alternatywa)<koszt(best))best=alternatywa
    else pomijane.push(drugi)
  }
  return best
}

function wariantPlanu(city:CityMap,posterunek:XY,op:OpcjeLokalne,pomijane:XY[]){
  const kmh:number=op.kmh??PREDKOSC_PIESZO_KMH, minimumM=minimumMarszu(kmh), zasieg=op.zasiegM??5
  const para=op.para??['5B','5C']
  if(para[0]===para[1]||!Number.isFinite(zasieg)||zasieg<0)throw new RangeError('Q01')
  const punkty:PunktKampanii[]=[], odrzucenia:Record<string,number>={}
  const pary:Record<string,PunktKampanii[]>={}
  const wynik=(stan:'gotowy'|'oczekuje'|'brak_miejsca')=>({stan,punkty,minimumM,odrzucenia,pary})
  if(!city.ready(box(posterunek,2000)))return wynik('oczekuje')
  const sprawdz=teren(city,op.wyklucz), droga=drogi(city,op.wyklucz)
  const odrzuc=(s:string)=>{odrzucenia[s]=(odrzucenia[s]??0)+1}
  const min=minimumM+zasieg
  const cywile=[...(op.cywile??[]),posterunek]
  const strefy:{p:XY;r:number}[]=[]
  function punkt(id:string,p:XY,wariant:string,od?:PunktKampanii,trasa:XY[]=[],lokalny=true,powod?:string,warstwa:0|-1=0):PunktKampanii{
    const metry=Math.max(0,dlugosc(trasa)-zasieg)
    if(!powod)powod=({
      stoisko:'brak potwierdzonej piekarni w zasięgu',
      woz:'stanowisko przy drodze', targ:'brak dostępnego stanowiska przy sadzie',
      majster:'przyjazd majstra', medrzec:'mędrzec z własną próbką',
      magazyn:'osobne wnętrze zamiast placu', studnia:'brak bezpiecznej drogi do brzegu'
    } as Record<string,string>)[wariant]
    return {id,...xy(p),...city.toLatLon(p.x,p.y),wariant,od:od?.id,metry,sekundy:metry*3.6/kmh,
      droga:trasa,warstwa,lokalny,powod}
  }
  const przy=(id:string,a:PunktKampanii,w:string,powod='wspólna scena',wPodziemiu=false)=>
    punkt(id,a,w,a,[],true,powod,wPodziemiu?-1:0)
  const otoczenie=(p:XY)=>sasiedztwo(city,p)
  const bok=(p:XY)=>{const d=otoczenie(p).droga;return d>=4&&d<=15}
  function znajdz(id:string,od:PunktKampanii,w:string,lo:number,hi:number,r:number,
    test?:(p:Miejsce)=>boolean,zbior?:Iterable<Miejsce>,lokalny=false,batalia=false){
    const dol=lokalny?lo:Math.max(lo,minimumM)
    const gora=dol>hi?dol+Math.max(10,hi-lo):hi
    const odleglosc=lokalny?0:zasieg
    let proby=0,sprawdzone=0
    for(const p of zbior??okregi(od,dol+odleglosc,gora+odleglosc,lokalny?6:25)){
      if(sprawdzone++>7000)break
      const d=odl(od,p)-odleglosc
      // Euclidean lower bound protects against every faster shortcut, even
      // through shallow water, without solving another shortest path.
      if(d<dol||d>gora||odl(posterunek,p)>1950)continue
      if(id==='1B'&&pomijane.some(q=>odl(q,p)<20))continue
      if(test&&!test(p))continue
      const problem=sprawdz(p,r)
      if(problem){odrzuc(problem);continue}
      if(strefy.some(b=>odl(p,b.p)<b.r+18+r)||batalia&&!bezCywilow(p,r,cywile)){odrzuc('cywile');continue}
      if(!lokalny&&punkty.some(q=>odl(q,p)<26&&q.id!==od.id)){odrzuc('zajete');continue}
      if(++proby>(id==='1D'||id==='8E'?42:14))break
      const t=droga(od,p,gora+odleglosc)
      if(!t){odrzuc('dojscie');continue}
      if(id==='2A'&&!droga(piec,p,hi+zasieg)){odrzuc('powrot');continue}
      return punkt(id,p,w,od,t,lokalny)
    }
  }
  function usluga(id:string,od:PunktKampanii,w:string,hi:number,k:string[],test?:(p:XY)=>boolean){
    return znajdz(id,od,w,minimumM,hi,0,test,uslugi(city,od,k))
  }
  const zostan=(id:string,a:PunktKampanii,w:string)=>przy(id,a,w,'brak osobnego bezpiecznego dojścia')
  const urzad=city.places.find(a=>(a.kind==='police'||a.kind==='office')&&odl(a.door,posterunek)<6)
  // 1A may already be a verified door from recruitment. Never move a saved
  // clerk silently; an invalid origin requires a repaired recruitment point.
  const blad=sprawdz(posterunek,0)
  if(blad){odrzuc(blad);return wynik('brak_miejsca')}
  const start=punkt('1A',posterunek,urzad?.kind??'polowy')
  punkty.push(start)
  // The door is the interaction point. Never borrow the sign or door of a shop.
  const zajete=[...cywile,...(op.interakcje??[]),...city.places.map(q=>q.door)]
  const osobno=(p:XY)=>zajete.every(q=>odl(p,q)>20.1)
  function* wejscia(){
    const domy=city.query(box(start,1020)).buildings.filter(b=>{
      if(b.open||b.brama||b.misa||!b.rings.length)return false
      const tag=b.architecture?.tags
      if(tag?.shop && tag.shop!=='bakery'||tag?.amenity||tag?.access==='private')return false
      const pole=(b.x1-b.x0)*(b.y1-b.y0)/(M*M)
      return pole>=45&&pole<=900
    })
    const ranking=(b:typeof domy[number])=> (b.architecture?.tags.shop==='bakery'?0:2000)+
      Math.hypot((b.x0+b.x1)/2-start.x,(b.y0+b.y1)/2-start.y)/M
    for(const b of domy.sort((a,b)=>ranking(a)-ranking(b))){
      const p=city.entranceOf(b)
      if(sasiedztwo(city,p).droga<=45)yield p
    }
  }
  const przyDrodze=(p:XY)=>osobno(p)&&bok(p)
  const znaleziony=op.piec?punkt('1B',op.piec,op.piec.wariant):
    znajdz('1B',start,'piekarnia',280,975,0,osobno,wejscia())??
    znajdz('1B',start,'woz',280,600,5,przyDrodze)??znajdz('1B',start,'woz',600,975,5,przyDrodze)??
    znajdz('1B',start,'woz',280,975,2,osobno)??znajdz('1B',start,'woz',25,280,1,osobno,undefined,true)
  if(!znaleziony)return wynik('brak_miejsca')
  const piec:PunktKampanii=znaleziony
  cywile.push(piec)
  punkty.push(piec,przy('1C',piec,'polki'))
  const staryTrop=op.staraLuska
  const slad=staryTrop && !sprawdz(staryTrop,0) && odl(piec,staryTrop)>=min && droga(piec,staryTrop,2500)
  const luska=staryTrop && slad ? punkt('1D',staryTrop,'luska',piec,slad,false,'stary przelot') :
    op.luskaOdebrana ? przy('1D',piec,'wybor','wcześniej odebrana łuska') :
    znajdz('1D',piec,'luska',280,Math.max(350,minimumM+45),2,osobno)??znajdz('1D',piec,'luska',280,580,1,osobno)??zostan('1D',piec,'plachta')
  punkty.push(luska)
  const zasiegPieca=(p:XY)=>odl(p,piec)>=Math.max(300+zasieg,min)&&odl(p,piec)<=825+zasieg
  const walka=znajdz('2A',luska,'podworze',280,825,10,zasiegPieca,undefined,false,true)
  const gang=walka??
    znajdz('2A',luska,'podworze',280,1275,10,p=>odl(p,piec)>=min&&odl(p,piec)<=1275,undefined,false,true)??
    znajdz('2A',luska,'magazyn',280,825,1,zasiegPieca)??zostan('2A',luska,'magazyn')
  if(gang.wariant==='podworze')strefy.push({p:gang,r:10})
  function alternatywa(id:string,w:string,lo:number,hi:number){
    const a=znajdz(id,luska,w,280,1000,1,p=>odl(p,piec)>=min,okregi(gang,lo,hi,15))
    if(a&&droga(a,piec,1450))return a
    return {...gang,id,wariant:w,powod:'osobna komora przed walką',warstwa:-1 as const}
  }
  const b=alternatywa('2B','schowek',60,150),c=alternatywa('2C','przyneta',90,195)
  punkty.push(gang,b,c)
  const zawor=op.trop==='2B'?b:op.trop==='2C'?c:gang
  const powrot=droga(piec,zawor,1450)?.reverse()
  const stacja=(max:number)=>powrot&&usluga('2D',zawor,'alchemik',max,['alchemist'],p=>
    odl(p,piec)>=min&&odl(p,piec)+odl(p,zawor)<=dlugosc(powrot)+450)
  const alchemik=stacja(675)??stacja(1200)
  const doPieca=alchemik&&powrot&&droga(alchemik,piec,dlugosc(powrot)+450-dlugosc(alchemik.droga))
  const lek=alchemik&&doPieca?alchemik:powrot&&odl(zawor,piec)>=min?
    punkt('2D',piec,'czeladniczka',zawor,powrot,false,'stół przy piecu'):zostan('2D',zawor,'czeladniczka')
  punkty.push(lek)
  cywile.push(lek)
  const wejscie=piec.wariant==='woz'?'woz':'wlaz'
  const wlaz=doPieca?punkt('3A',piec,wejscie,lek,doPieca,false):przy('3A',piec,wejscie)
  punkty.push(wlaz,przy('3B',wlaz,'stol','komora pod piecem',true),przy('3C',wlaz,'kotlownia','komora pod piecem',true),przy('3D',wlaz,'plaszcz','komora pod piecem',true))

  // The runtime commits just the oven arc. The atlas still needs all 30 stops.
  if(op.tylkoPiec)return wynik('gotowy')
  const sad=city.areas.some(a=>a.orchard)?znajdz('4A',piec,'sad',450,1800,3,p=>{
    const {sad,droga}=otoczenie(p);return sad>=8&&sad<=35&&droga>=4&&droga<=18
  }):undefined
  const jablka=sad??usluga('4A',piec,'targ',1050,['shop','merchant'])??
    znajdz('4A',piec,'woz',280,750,5,bok)??zostan('4A',piec,'woz')
  punkty.push(jablka)
  const warsztat=usluga('4B',jablka,'warsztat',900,['workshop'],p=>odl(p,start)>=min&&odl(jablka,p)+odl(start,p)<=odl(jablka,start)+525)??
    znajdz('4B',jablka,'majster',280,700,3,p=>odl(p,start)>=min&&odl(p,start)<850&&bok(p))??zostan('4B',jablka,'majster')
  punkty.push(warsztat)
  const wiedza=usluga('4C',warsztat,'biblioteka',1050,['library'],p=>odl(p,start)>=min)??
    usluga('4C',warsztat,'archiwista',1050,['office'],p=>odl(p,start)>=min)??zostan('4C',warsztat,'medrzec')
  punkty.push(wiedza)
  const doJulki=odl(wiedza,start)>=min&&droga(wiedza,start,1800)
  const julka=doJulki?punkt('5A',start,'posterunek',wiedza,doJulki,false):zostan('5A',wiedza,'golab')
  punkty.push(julka)
  cywile.push(jablka,warsztat,wiedza)
  // Branches share the same first stop, even if the player changes the second
  // choice. Do not move an evidence marker after it has already been visited.
  function sledztwo(para:[Trop,Trop]){
    const n=punkty.length,m=cywile.length
    const dowody:Partial<Record<Trop,PunktKampanii>>={}
    let poprzedni=julka, pozostalo=2700
    for(const id of para){
      const a=poprzedni
      const limit=Math.min(1250,pozostalo-(a===julka?2:1)*(minimumM+100))
      const zOkolicy=(p:XY)=>odl(p,start)>=(id==='5B'?450:375)&&odl(p,start)<=(id==='5B'?1350:1275)
      let cel:PunktKampanii|undefined
      if(id==='5D'){
        const t=odl(a,warsztat)>=min&&droga(a,warsztat,limit)
        const u=!t&&odl(a,start)>=min&&droga(a,start,limit)
        cel=t?punkt(id,warsztat,'warsztat',a,t,false):u?punkt(id,start,'posterunek',a,u,false):zostan(id,a,'warsztat')
      } else {
        cel=znajdz(id,a,id==='5B'?'woz':'stary_piec',280,Math.min(limit,840),3,p=>zOkolicy(p)&&bok(p))??zostan(id,a,'skladzik')
      }
      dowody[id]=cel;pozostalo-=cel.metry;poprzedni=cel;punkty.push(cel);cywile.push(cel)
    }
    const marcin=znajdz('5E',poprzedni,'zakret',280,Math.min(pozostalo,675),2,bok)??zostan('5E',poprzedni,'skladzik')
    const brak=(['5B','5C','5D'] as Trop[]).find(id=>!dowody[id])!
    punkty.push(marcin,przy(brak,marcin,'dowod','trzeci dowód w skrytce'),przy('6A',marcin,'postoj'))
    cywile.length=m
    return punkty.splice(n)
  }
  const zestaw=sledztwo(para)
  if(op.wszystkiePary){
    const slady:Trop[]=['5B','5C','5D']
    for(const a of slady)for(const b of slady)if(a!==b)
      pary[a+b]=a===para[0]&&b===para[1]?zestaw:sledztwo([a,b])
  }
  punkty.push(...zestaw)
  cywile.push(...(op.wszystkiePary?Object.values(pary).flat():zestaw))
  const pompa=znajdz('7A',piec,'rzeka',525,1650,5,p=>{
    const f=otoczenie(p)
    return f.rzeka<=75&&f.brzeg>=12&&f.brzeg<=45&&f.droga>=4&&f.droga<=20&&!city.seaNear(p.x,p.y,45*M)
  })??znajdz('7A',piec,'studnia',525,1100,5,bok)??zostan('7A',piec,'zbiornik')
  const uchwyt=Array.from(okregi(pompa,4,6,1)).find(p=>!sprawdz(p,1)&&prosto(city,pompa,p)&&!!droga(pompa,p,6.1))
  punkty.push(pompa,uchwyt?punkt('7B',uchwyt,'dzwignia',pompa,[xy(pompa),xy(uchwyt)]):przy('7B',pompa,'dzwignia'))
  cywile.push(pompa)
  const plac=znajdz('8A',pompa,'plac',minimumM+90,750,14,undefined,undefined,false,true)??
    znajdz('8A',pompa,'magazyn',minimumM+90,750,2,bok)
  const zwiad=plac&&znajdz('7D',pompa,'zwiad',minimumM,750,1,p=>prosto(city,p,plac)&&!!droga(p,plac,odl(p,plac)+0.01),okregi(plac,38,70,6))
  const sklad=plac&&zwiad?punkt('8A',plac,plac.wariant,zwiad,[xy(zwiad),xy(plac)]):zostan('8A',pompa,'magazyn')
  if(sklad.wariant==='plac')strefy.push({p:sklad,r:14})
  const mechanik=zwiad&&odl(pompa,zwiad)>=2*min?znajdz('7C',pompa,'warsztat',280,525,2,p=>bok(p)&&odl(p,zwiad)>=min&&odl(p,zwiad)<450):undefined
  const dalsza=mechanik&&zwiad&&droga(mechanik,zwiad,525)
  const naprawa=mechanik&&dalsza?mechanik:przy('7C',pompa,'majster')
  const widok=mechanik&&dalsza&&zwiad?punkt('7D',zwiad,'zwiad',mechanik,dalsza,false):zwiad??zostan('7D',pompa,'zwiad')
  punkty.push(naprawa,widok,sklad,przy('8B',sklad,'obejscie','tor w obrębie składu',sklad.wariant==='magazyn'),
    przy('8C',sklad,'kociol','wspólne wyjście',sklad.wariant==='magazyn'))
  const decyzja=plac&&zwiad?punkt('8D',pompa,'decyzja',sklad,[...plac.droga].reverse(),false):przy('8D',pompa,'decyzja')
  punkty.push(decyzja)
  const koszyk=znajdz('8E',piec,'wylot',280,375,2,p=>odl(p,pompa)>=min)
  punkty.push(koszyk??zostan('8E',piec,'koszyk'))
  return wynik('gotowy')
}
