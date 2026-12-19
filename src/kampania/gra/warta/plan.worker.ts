import {mapaGry} from '../plan'
import {rozstaw} from './plan'
self.onmessage=({data})=>{
 self.postMessage(rozstaw(mapaGry(data.mapa),data.od,data.dom,data.gildia,data.kmh))
}
