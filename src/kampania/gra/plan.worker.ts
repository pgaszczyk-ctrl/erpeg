import {przygotuj,mapaGry,type Wejscie} from './plan'
import {plan10} from './q10/plan'
self.onmessage=({data}:MessageEvent<Wejscie>)=>{
 const {wyprawa:p,mapa,od,opcje}=data
 if(!p)return self.postMessage(przygotuj(data))
 const c=mapaGry(mapa)
 self.postMessage(plan10(c,od,c.fromLatLon(p.lat,p.lon),opcje.kmh??50))
}
