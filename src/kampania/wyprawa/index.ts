import { PX_PER_M as M, distToPolyline, type CityMap } from '../../map/CityMap';
import { PREDKOSC_PIESZO_KMH } from '../../czasPodrozy';
import { punktPamieci } from '../../content/miejscaPamieci';
import { placWolny } from '../../nabor/miejsca';
import { Roads, loaded, segment, lengthM, dist, xy, type XY } from './drogi';
export * from './zapis';

type Miejsce='zamek'|'archiwum'|'mlyn'|'zajazd';
type Cel=Miejsce|'objazdowe'|'przy_wyjezdzie';
export interface OpcjeWyprawy {
  kmh?:number;
  powrot?:XY;
  /** Optional already planned local 6A–7A path. Rechecked before use. */
  dojscieDoPompy?:readonly XY[];
  zasiegInterakcjiM?:number;
  /** Explicit approved public entrances, e.g. a museum in a civilian castle.
   * Raw world-map castle tags can also mean fortifications, not enough on their own. */
  wejscia?:readonly (XY & {typ:Miejsce})[];
  wyklucz?: (p:XY)=>boolean;
  /** Confirmed paid return on existing transport. Caller owns timetable and ticket. */
  kursPowrotny?: (od:XY,doPunktu:XY)=>{id:string;sekundy:number}|undefined;
}
export interface PunktWyprawy extends XY {
  id:'6B'|'6C'|'6D'|'6E'|'6F';
  lat:number;lon:number;wariant:string;od:string;metry:number;sekundy:number;
  droga:XY[];warstwa:0;lokalny:boolean;powod?:string;
}
export interface PlanWyprawy {
  punkty:PunktWyprawy[]; wariant:Cel; metryTam:number; metryPowrot:number;
  potwierdzona:boolean; odrzucenia:Record<string,number>; uwagi:string[];
  kursPowrotny?:{id:string;sekundy:number};
}
const car=new Set(['major','medium','minor','service','tram','rail']);
const avoid=new Set(['school','hospital','church']);
const noLand=new Set(['military','water','restricted','hospital','school','cemetery']);
const noTag=new Set(['military','school','hospital','place_of_worship','kindergarten','private','no']);

function safe(city:CityMap,p:XY,o:OpcjeWyprawy) {
  const x=p.x,y=p.y, r=26*M;
  const rect={x0:x-r,y0:y-r,x1:x+r,y1:y+r};
  if (!city.ready(rect)||o.wyklucz?.(p)||punktPamieci(city,x,y)||
      city.areaKindsAt(x,y).some(k=>noLand.has(k))||!placWolny(city,p,2*M))return false;
  const near=city.query(rect);
  for(const l of near.lines)if(car.has(l.kind)&&distToPolyline(l.pts,x,y)<l.width/2+2*M)return false;
  for(const b of near.buildings){
    const t=b.architecture?.tags;
    if(t&&[t.building,t.amenity,t.access,t.landuse,t.military].some(v=>noTag.has(v)))return false;
  }
  return !city.places.some(q=>avoid.has(q.kind)&&(dist(q.door,p)<25 ||
    (q.building && near.buildings.includes(q.building))));
}

/** Try a dry spot within walking distance of an actual door or the road. */
function* beside(c:CityMap,q:XY,o:OpcjeWyprawy,door=false) {
  for(const m of (door?[6,10,15,20]:[7,12,17]))for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    const p={x:q.x+M*m*Math.cos(a),y:q.y+M*m*Math.sin(a)};
    if(safe(c,p,o)&&segment(c,q,p,o.wyklucz))return p;
    yield;
  }
  return null;
}

type Stop={i:number;point:XY};
function* stop(c:CityMap,road:XY[],o:OpcjeWyprawy,lo:number,hi:number,last:XY,min:number) {
  const L=lengthM(road), ids:{i:number,d:number}[]=[];
  let d=0;
  for (let i=1;i<road.length-1;i++){
    d+=dist(road[i-1],road[i]);
    if (d>=lo*L && d<=hi*L)ids.push({i,d:Math.abs(d/L-(lo+hi)/2)});
  }
  for(const {i} of ids.sort((a,b)=>a.d-b.d).slice(0,32)){
    const point=yield* beside(c,road[i],o);
    if(point&&dist(point,last)>=min&&dist(point,road[road.length-1])>=min)return {i,point};
  }
  return null;
}

function* plan(c:CityMap,start:XY,o:OpcjeWyprawy):Generator<void,PlanWyprawy>{
  const kmh=o.kmh??PREDKOSC_PIESZO_KMH;
  const reach=o.zasiegInterakcjiM??5;
  if (!Number.isFinite(kmh)||kmh<=0||!Number.isFinite(reach)||reach<0) throw new RangeError('kmh / zasiegInterakcjiM');
  // The straight distance lower bound is safe even if a player takes a shortcut across shallow water.
  const min=Math.max(280,10*Math.ceil(kmh/3.6*2))+2*reach;
  const denied:Record<string,number>={};
  const notes:string[]=[];
  const reject=(why:string)=>{denied[why]=(denied[why]??0)+1;};
  const points:PunktWyprawy[]=[];
  function add(id:PunktWyprawy['id'],variant:string,way:XY[],reason?:string){
    const p=way[way.length-1], metres=Math.max(0,lengthM(way)-reach);
    points.push({...xy(p),...c.toLatLon(p.x,p.y),id,od:points.at(-1)?.id??'6A',
      metry:metres,sekundy:metres*3.6/kmh,droga:way.map(xy),warstwa:0,lokalny:metres===0,
      wariant:variant,powod:reason});
  }
  function finish(type:Cel,valid:boolean,ticket?:PlanWyprawy['kursPowrotny']):PlanWyprawy {
    return {punkty:points,wariant:type,metryTam:points.slice(0,4).reduce((a,p)=>a+p.metry,0),
      metryPowrot:points.at(-1)?.metry??0,odrzucenia:denied,uwagi:notes,potwierdzona:valid,kursPowrotny:ticket};
  }
  if(!loaded(c,start)||!segment(c,start,start)||punktPamieci(c,start.x,start.y)||o.wyklucz?.(start)) {
    notes.push('Brak potwierdzonego miejsca wyjazdu. Sprawdź sektor 6A.');
    return finish('przy_wyjezdzie',false);
  }

  const candidates=[...(o.wejscia??[])];
  for(const p of c.places){
    if(p.kind==='office'||p.kind==='library'||p.kind==='hotel')
      candidates.push({...p.door,typ:p.kind==='hotel'?'zajazd':'archiwum'});
  }
  for(const p of c.osobliwe)if(p.rodzaj==='mlyn')candidates.push({...xy(p),typ:'mlyn'});
  const rank:Miejsce[]=['zamek','archiwum','mlyn','zajazd'];
  const far=candidates.filter(q=>dist(q,start)>=1500 && dist(q,start)<=18100)
    .sort((a,b)=>rank.indexOf(a.typ)-rank.indexOf(b.typ)||a.x-b.x||a.y-b.y);
  const graph=new Roads(c,start,o.wyklucz);
  yield* graph.build();
  let route:XY[]|undefined;
  let home:XY[]=[];
  const foot=o.dojscieDoPompy;
  // 6A may be near the pump. The uninterrupted return starts at the archive, so measure from there.
  if(foot?.length && o.powrot) {
    const via=[xy(start),...foot.map(xy),xy(o.powrot)];
    if(lengthM(via)<=3000 && via.every((q,i)=>!i||segment(c,via[i-1],q,o.wyklucz)))home=via;
  }
  let type:Cel='przy_wyjezdzie';
  let ticket:PlanWyprawy['kursPowrotny'];
  // Each failed attempt deletes impassable road edges, so a detached target
  // cannot cause a loop. A failed return to the pump can always use the reverse path.
  for(let retry=0;retry<12;retry++){
    yield* graph.solve(far.length?18100:2800);
    const pump=o.powrot;
    if(!home.length && pump && segment(c,pump,pump,o.wyklucz)){
      const n=yield* graph.to(pump);
      if(n){
        const back=yield* graph.check(n);
        if(back&&n.d+dist(n,pump)<3000)home=[...back,xy(pump)];
      }
    }
    const choices=[];
    for (const q of far) {
      const n=yield* graph.to(q);
      if(!n){if(!retry)reject('brakDojscia');continue;}
      const d=n.d+dist(n,q);
      if(d<2980||d>18020||(q.typ==='zamek'&&d<5980))continue;
      const group=d>=10500||q.typ==='zamek'?0:1;
      choices.push({q,n,priority:group*10+rank.indexOf(q.typ),d});
    }
    choices.sort((a,b)=>a.priority-b.priority||Math.abs(a.d-14250)-Math.abs(b.d-14250));
    let again=false;
    for(const {q,n} of choices) {
      const site=yield* beside(c,q,o,true);
      if(!site||dist(site,start)<min){reject('brakStanowiska');continue;}
      const d=n.d+dist(n,q)+dist(q,site)-reach;
      if(d<3000||d>18000||(q.typ==='zamek'&&d<6000))continue;
      const destination=home.length && dist(home.at(-1)!,site)>=min?home.at(-1)!:start;
      const pass=o.kursPowrotny?.(site,destination);
      const ride=pass?.id && Number.isFinite(pass.sekundy)&&pass.sekundy>0?pass:undefined;
      if((d+70)*3.6/kmh+(ride?.sekundy??((d+(destination===start?0:lengthM(home)))*3.6/kmh))>1800){
        reject('czasPowrotu');continue;
      }
      const path=yield* graph.check(n);
      if(!path){reject('kolizja');again=true;break;}
      route=[...path,xy(q),site];type=q.typ;ticket=ride;
      break;
    }
    if (route)break;
    if (again)continue;
    // The itinerant archive takes its sample from a different region.
    const options=graph.nodes.filter(n=>n.d>=525+reach&&n.d<=2680&&dist(start,n)>min+17)
      .sort((a,b)=>Math.abs(a.d-1600)-Math.abs(b.d-1600)||a.x-b.x||a.y-b.y);
    for(const n of options.slice(0,120)){
      const site=yield* beside(c,n,o);
      if(!site)continue;
      const path=yield* graph.check(n);
      if(!path){reject('kolizja');again=true;break;}
      route=[...path,site];type='objazdowe';
      notes.push('Brak potwierdzonej dalekiej trasy w dostępnych danych. Wybrano objazdowe archiwum.');
      break;
    }
    if(route||!again)break;
  }
  if(!route){
    if(!safe(c,start,o)){
      notes.push('Brak bezpiecznej przestrzeni na skrzynię kustosza. Potrzebny inny postój.');
      return finish(type,false);
    }
    notes.push('Brak potwierdzonej drogi. Kustosz rozładowuje skrzynię w miejscu wyjazdu.');
    for(const id of ['6B','6C','6D','6E','6F'] as const)add(id,type,[start],notes[0]);
    return finish(type,true);
  }

  const short=lengthM(route)<3000;
  const b=yield* stop(c,route,o,short?0.35:0.25,short?0.65:0.4,start,min);
  const steam=short?null:yield* stop(c,route,o,0.6,0.8,b?.point??start,min);
  let prev:Stop={i:0,point:start};
  function at(id:'6B'|'6C',s:Stop,variant:string){
    add(id,variant,[prev.point,...route!.slice(prev.i,s.i+1),s.point]);
    prev=s;
  }
  if(b)at('6B',b,short||!steam?'razem':'postoj');
  else add('6B','przy_wyjezdzie',[start],'Brak bezpiecznego postoju na jabłka.');
  if(steam)at('6C',steam,'para');
  else add('6C',b?'razem':'przy_wyjezdzie',[prev.point],short?'Krótka trasa.':'Połączone postoje.');
  const end=route[route.length-1];
  add('6D',type,[prev.point,...route.slice(prev.i)],notes[0]);
  add('6E',type,[end]);
  const usePump=home.length>0&&dist(home.at(-1)!,end)>=min;
  if(o.powrot&&!usePump)notes.push('Nie potwierdzono osobnego dojazdu do pompy. Powrót do 6A.');
  add('6F',usePump?'pompa':'powrot',[...route].reverse().concat(usePump?home.slice(1):[]));
  return finish(type,true,ticket);
}

/** Synchronous diagnostic / worker entry. The interactive caller uses the time-sliced version. */
export function planWyprawy(city:CityMap,start:XY,options:OpcjeWyprawy={}){
  const job=plan(city,start,options);
  for(;;){ const step=job.next(); if(step.done)return step.value; }
}

export async function planWyprawyAsync(city:CityMap,start:XY,options:OpcjeWyprawy={},signal?:AbortSignal){
  const job=plan(city,start,options);
  for(;;){
    signal?.throwIfAborted();
    const t=performance.now();
    do {const step=job.next();if(step.done)return step.value;} while(performance.now()-t<6);
    await new Promise<void>(resolve=>setTimeout(resolve,0));
  }
}
