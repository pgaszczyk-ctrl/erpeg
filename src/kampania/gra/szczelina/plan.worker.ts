import {mapaGry} from '../plan'
import {route} from './plan'
self.onmessage=({data})=>{
 self.postMessage(route(mapaGry(data.mapa),data.a,data.speed,data.known,data.people))
}
