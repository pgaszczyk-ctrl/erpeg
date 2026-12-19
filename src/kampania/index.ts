import type {CityMap} from '../map/CityMap'
import type {Story} from '../quests'
import {PREDKOSC_PIESZO_KMH} from '../czasPodrozy'
import {planLokalny,type OpcjeLokalne,type PunktKampanii} from './lokalna'
import {drogi,dlugosc,odl,type XY} from './lokalna/droga'
import {ETAPY,nowaKampania,ustawMiejsce,type StanKampanii} from './stan'
import {opisPunktu,widokEtapu} from './teksty'
import {planWyprawyAsync,type OpcjeWyprawy} from './wyprawa'

type Opcje = Omit<OpcjeLokalne,'luskaOdebrana'> & Pick<OpcjeWyprawy,'wejscia'|'kursPowrotny'> & {
  jezyk?:'pl'|'en'; story?:Partial<Story>; numer?:string
}

/** For the offline atlas / worker only. Does not write to the character or start a quest.
 * Once accepted, use the saved geographic targets, never reroll them on reload. */
export async function planujKampanie(city:CityMap,posterunek:XY,op:Opcje={},signal?:AbortSignal) {
  signal?.throwIfAborted()
  const kmh=op.kmh??PREDKOSC_PIESZO_KMH, reach=op.zasiegM??5
  const start=nowaKampania(op.story??{},op.numer??'atlas')
  if(!start||op.story?.kampania!==undefined)return {status:'zapis_lub_nabor'} as const
  const a=start.miejsca['1A']
  if(a)posterunek=city.fromLatLon(a.lat,a.lon)
  const plan=planLokalny(city,posterunek,{...op,luskaOdebrana:start.luska})
  if(plan.stan!=='gotowy')return {status:plan.stan,odrzucenia:plan.odrzucenia} as const
  const all=new Map(plan.punkty.map(p=>[p.id,p]))
  const wyjazd=all.get('6A')!,pompa=all.get('7A')!,koniec=all.get('8E')!
  const droga=drogi(city,op.wyklucz)
  const dojscie=droga(wyjazd,pompa,3000)??droga(pompa,wyjazd,3000)?.reverse()
  const wyprawa=await planWyprawyAsync(city,wyjazd,{
    kmh,zasiegInterakcjiM:reach,wyklucz:op.wyklucz,wejscia:op.wejscia,kursPowrotny:op.kursPowrotny,
    powrot:pompa,dojscieDoPompy:dojscie??undefined
  },signal)
  if(!wyprawa.potwierdzona)return {status:'brak_wyprawy',wyprawa} as const
  for(const p of wyprawa.punkty)all.set(p.id,p)
  const powrot=all.get('6F')!
  function polacz(p:PunktKampanii,od:PunktKampanii,trasa:XY[]){
    p.od=od.id;p.droga=trasa;p.metry=Math.max(0,dlugosc(trasa)-reach)
    p.sekundy=p.metry*3.6/kmh;p.lokalny=p.metry===0
  }
  // 7A and 8E are positioned relative to the oven, not relative to the previous objective.
  const doPieca=[...pompa.droga].reverse()
  if(odl(powrot,pompa)<0.01)polacz(pompa,powrot,[])
  else if(dojscie && odl(powrot,pompa)>=plan.minimumM+reach)polacz(pompa,powrot,dojscie)
  else return {status:'brak_polaczenia',wyprawa} as const
  const decyzja=all.get('8D')!
  if(odl(decyzja,koniec)>0.01){
    const trasa=droga(decyzja,koniec,2500)??[...doPieca,...koniec.droga]
    if(!trasa.length||odl(decyzja,koniec)<plan.minimumM+reach)return {status:'brak_polaczenia',wyprawa} as const
    polacz(koniec,decyzja,trasa)
  }
  let stan=start
  const punkty=ETAPY.map(id=>{
    const p=all.get(id)!
    stan=ustawMiejsce(stan,id,p,id==='1A' && !!a)
    return {...p,id,...opisPunktu(id,p.wariant,op.jezyk)}
  })
  return {status:'gotowy',stan,punkty,wyprawa,odrzucenia:plan.odrzucenia,minimumM:plan.minimumM} as const
}

export function dziennik(stan:StanKampanii,jezyk:'pl'|'en'='pl'){
  return widokEtapu(stan.etap,{...stan,jezyk,wariant:stan.miejsca[stan.etap]?.wariant})
}
