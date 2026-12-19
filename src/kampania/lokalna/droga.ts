import { type CityMap, PX_PER_M as M } from '../../map/CityMap'
import { prosto } from '../../nabor/miejsca'

export type XY = { x: number; y: number }
export const odl = (a: XY, b: XY) => Math.hypot(a.x-b.x,a.y-b.y)/M
export const dlugosc = (trasa: XY[]) => trasa.reduce((d,p,i) => i ? d+odl(trasa[i-1],p) : 0,0)
export const xy = ({x,y}:XY) => ({x,y})

type Wezel = XY & {k:string; g:number; f:number; poprzedni?:Wezel}
const KROK = 10*M
function wstaw(h:Wezel[], v:Wezel) {
  let i=h.length
  h.push(v)
  while (i) {
    const j=(i-1)>>1
    if(h[j].f<=v.f)break
    h[i]=h[j];i=j
  }
  h[i]=v
}
function zdejmij(h:Wezel[]) {
  const pierwszy=h[0], v=h.pop()!
  if(h.length) {
    let i=0
    while(2*i+1<h.length){
      let j=2*i+1
      if(j+1<h.length && h[j+1].f<h[j].f)j++
      if(v.f<=h[j].f)break
      h[i]=h[j];i=j
    }
    h[i]=v
  }
  return pierwszy
}

/** Bounded, ground-only A*. No shortcuts between decks. If a ramp would
 * change the walk layer we prefer another anchor over a speculative route. */
export function drogi(c:CityMap, zakaz?:(p:XY)=>boolean) {
  const krawedzie=new Map<string,boolean>()
  function odcinek(a:XY,b:XY) {
    if(!prosto(c,a,b))return false
    if(c.crossings && (c.crossings.step(0,a.x,a.y,b.x,b.y,3)!==0 ||
       c.crossings.step(0,b.x,b.y,a.x,a.y,3)!==0))return false
    if(zakaz){
      const n=Math.max(1,Math.ceil(odl(a,b)/2))
      for(let i=0;i<=n;i++) if(zakaz({x:a.x+(b.x-a.x)*i/n,y:a.y+(b.y-a.y)*i/n}))return false
    }
    return true
  }
  return (z:XY,do_:XY,max:number):XY[]|null=>{
    if(odl(z,do_)>max)return null
    if(odcinek(z,do_))return [xy(z),xy(do_)]
    const h:Wezel[]=[], d=new Map<string,number>()
    const poczatek:Wezel={...xy(z),k:'',g:0,f:odl(z,do_)}
    wstaw(h,poczatek)
    let limit=max>=2500?18000:4000
    while(h.length && limit-->0){
      const a=zdejmij(h)
      if(a.g>(d.get(a.k)??Infinity))continue
      if(odl(a,do_)<=22 && odcinek(a,do_)) {
        const trasa=[xy(do_)]
        for(let p:Wezel|undefined=a;p;p=p.poprzedni)trasa.push(xy(p))
        trasa.reverse()
        // Keep real turns, remove small zig-zags only if collision checked.
        const wynik=[trasa[0]]
        for(let i=0;i<trasa.length-1;) {
          let j=Math.min(i+8,trasa.length-1)
          while(j>i+1 && !odcinek(trasa[i],trasa[j])) j--
          wynik.push(trasa[j]);i=j
        }
        return wynik
      }
      const n=a.k?1:2
      for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){
        const x=(Math.round(a.x/KROK)+i)*KROK,y=(Math.round(a.y/KROK)+j)*KROK
        const k=x+','+y,b={x,y},g=a.g+odl(a,b)
        if(k===a.k || g>=(d.get(k)??Infinity))continue
        const f=g+odl(b,do_)
        if(f>max)continue
        const klucz=a.k<k?a.k+';'+k:k+';'+a.k
        let ok=a.k?krawedzie.get(klucz):undefined
        if(ok===undefined){
          ok=odcinek(a,b)
          if(a.k)krawedzie.set(klucz,ok)
        }
        if(!ok)continue
        wstaw(h,{x,y,k,f,g,poprzedni:a});d.set(k,g)
      }
    }
    return null
  }
}
