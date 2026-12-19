import type { CityMap } from '../../map/CityMap';
import type { PlanWyprawy, PunktWyprawy } from './index';
import { dist, loaded, segment, xy, type XY } from './drogi';

/** Geography, not viewport or sector pixels. Route order is independent of
 * selected language. Local 6C/6E steps are kept even at the same position. */
type Geo = {lat:number;lon:number};
type Section = Pick<PunktWyprawy,'id'|'wariant'> & {slad:Geo[]};
export interface ZapisWyprawy {
  wersja:1;
  odcinki:Section[];
  cel:Section['id'];
  pozycja:Geo;
  kursPowrotny?:PlanWyprawy['kursPowrotny'];
}

const ids=['6B','6C','6D','6E','6F'];
const valid=(p:Geo)=>p && Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180;

export function zapiszWyprawe(city:CityMap,plan:PlanWyprawy,cel:PunktWyprawy['id'],hero:XY):ZapisWyprawy {
  if(!plan.potwierdzona||!plan.punkty.some(p=>p.id===cel))throw new Error('Brak potwierdzonej trasy');
  return {
    wersja:1,cel,pozycja:city.toLatLon(hero.x,hero.y),
    odcinki:plan.punkty.map(({id,wariant,droga})=>({
      id,wariant,slad:droga.map(p=>city.toLatLon(p.x,p.y)),
    })),
    kursPowrotny:plan.kursPowrotny&&{...plan.kursPowrotny},
  };
}

/** Re-project every waypoint after sector change. Only require the next step
 * to be loaded. The caller must wait for tiles or repair the current leg on
 * invalidation; never re-roll the destination while a map is downloading. */
export function wznowWyprawe(city:CityMap,save:ZapisWyprawy) {
  if (save?.wersja!==1||!valid(save.pozycja)||!ids.includes(save.cel)||
      !Array.isArray(save.odcinki)||save.odcinki.length!==ids.length||
      save.odcinki.some((s,i)=>s?.id!==ids[i]||!Array.isArray(s.slad)||!s.slad.length||
        s.slad.length>50000||!s.slad.every(valid)))throw new Error('Niepoprawny zapis wyprawy');
  const pixel=(p:Geo)=>city.fromLatLon(p.lat,p.lon);
  const odcinki=save.odcinki.map(({id,wariant,slad})=>({id,wariant,droga:slad.map(pixel)}));
  const hero=pixel(save.pozycja);
  const active=odcinki[ids.indexOf(save.cel)];
  let nearest=active.droga[0],distance=Infinity;
  for (const p of active.droga) {
    const d=dist(hero,p);
    if(d<distance) {nearest=p;distance=d;}
  }
  const wskazowka=xy(active.droga.at(-1)!);
  const status=!loaded(city,hero)||!loaded(city,nearest)?'wczytaj':
    distance>120||!segment(city,hero,nearest)?'sprawdz_dojscie':'gotowe';
  return {status,cel:save.cel,pozycja:hero,wskazowka,odcinki,kursPowrotny:save.kursPowrotny};
}
