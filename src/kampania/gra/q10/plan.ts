import type {CityMap} from '../../../map/CityMap'
import {drogi,odl,type XY} from '../../lokalna/droga'
import {minimumMarszu} from '../../lokalna'
import {okregi,teren} from '../../lokalna/teren'
import {planWyprawy,type OpcjeWyprawy} from '../../wyprawa'
import {segment} from '../../wyprawa/drogi'
import type {Plan} from '../plan'
import {WOZ_KMH} from './tempo'
export {WOZ_KMH} from './tempo'

/** In the worker. Ground-checked 5E doubles as the departure stop. A single
 * return voucher covers the entire verified ride from the archive and
 * never authorizes a straight jump to an unreachable pump. */
export function plan10(c:CityMap,start:XY,pompa:XY,kmh:number,opcje:OpcjeWyprawy={}):Pick<Plan,'miejsca'|'drogi'>|null {
  const geo=({x,y}:XY)=>c.toLatLon(x,y)
  const wolne=teren(c,opcje.wyklucz)
  const sprawdz=(trasa:readonly XY[])=>trasa.every((p,i)=>!i||segment(c,trasa[i-1],p,opcje.wyklucz))
  const szukaj=drogi(c,opcje.wyklucz)
  const dojscie=opcje.dojscieDoPompy?[start,...opcje.dojscieDoPompy,pompa]:szukaj(start,pompa,3000)
  const home=dojscie&&sprawdz(dojscie)?dojscie:undefined
  const ustawienia={...opcje, kmh, powrot:pompa, dojscieDoPompy:home}
  let p=planWyprawy(c,start,{
    ...ustawienia,
    // Quote conservatively against the round-trip budget. The player gets
    // the actual checked polyline times on the departure card.
    kursPowrotny:opcje.kursPowrotny??((z,do_)=>({
      id:'sklad-7',sekundy:Math.ceil((odl(z,start)*1.3+odl(start,do_))*3.6/WOZ_KMH),
    })),
  })
  // A winding road can cost more than the initial estimate. Prefer a
  // shorter checked destination when even a paid return overruns 30 min.
  if(p.kursPowrotny&&p.metryTam*3.6/kmh+(p.metryPowrot+12)*3.6/WOZ_KMH>1800)
    p=planWyprawy(c,start,{...ustawienia,kursPowrotny:undefined})
  if(!p.potwierdzona)return null
  const miejsca:Plan['miejsca']={'6A':{...geo(start),warstwa:0,wariant:'postoj'}}
  const trasy:Plan['drogi']={}
  for(const a of p.punkty) {
    miejsca[a.id]={lat:a.lat,lon:a.lon,warstwa:a.warstwa,wariant:a.wariant}
    if(a.droga.length>1)trasy[a.id]=a.droga.map(geo)
  }

  // Put the measuring bench next to the keeper, within the same scene.
  // On a very small island both stations fold out of the same trunk.
  const [,,sklad,,powrot]=p.punkty
  if(p.wariant!=='przy_wyjezdzie'){
    const min=minimumMarszu(kmh)+2*(opcje.zasiegInterakcjiM??5)
    for(const stol of okregi(sklad,7,12,2)){
      if(odl(stol,powrot)<min)continue
      if(wolne(stol,2)||!segment(c,sklad,stol,opcje.wyklucz))continue
      miejsca['6E']={...geo(stol),warstwa:0,wariant:p.wariant}
      trasy['6E']=[geo(sklad),geo(stol)]
      trasy['6F']=[geo(stol),...powrot.droga.map(geo)]
      break
    }
  }
  if(powrot.wariant!=='pompa'){
    const dalej=home??szukaj(start,pompa,5000)
    if(dalej&&sprawdz(dalej))trasy['7A']=dalej.map(geo)
  }
  return {miejsca,drogi:trasy}
}
