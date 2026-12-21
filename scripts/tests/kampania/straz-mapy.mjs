import {createServer} from 'vite'
import {probki,wczytaj} from './probki.mjs'
import assert from 'node:assert/strict'
const v=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true}})
try{
 const {przygotuj}=await v.ssrLoadModule('/src/kampania/gra/plan.ts')
 const {box}=await v.ssrLoadModule('/src/kampania/lokalna/teren.ts')
 const {odl}=await v.ssrLoadModule('/src/kampania/lokalna/droga.ts')
 for(const miasto of probki){
   const {c,p,M}=await wczytaj(v,miasto)
   const mapa=structuredClone(c.wycinekDrog(box(p,2049)))
   const extra=[...c.tablice,...c.odkrycia.query(box(p,2049))]
   for(let i=0;i<2;i++){
    const q=przygotuj({mapa,od:p,szukaj:false,opcje:{kmh:50,interakcje:extra}})
    assert(q?.miejsca['3D']&&q.drogi['1D']?.length)
    const b=q.miejsca['1B'],a=c.fromLatLon(b.lat,b.lon)
    const d=Math.min(...[...mapa.places.map(q=>q.door),...extra].map(x=>odl(x,a)))
    console.log(miasto.nazwa,b.wariant,b.lat,b.lon,'min',d,'m, guide',q.drogi['1D'].length)
    assert(d>20)
    extra.push({x:a.x+20*M,y:a.y})
   }
 }
}finally{await v.close()}
