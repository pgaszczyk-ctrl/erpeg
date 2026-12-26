import { hash, szum, hex, mieszaj, type Obraz } from './wspolne';
import type { Rodzaj } from './podloze';

const zielen = new Set(['trawa','laka','park','las_lisciasty','las_iglasty','zarosla','klepisko','piasek','bloto','skala','cmentarz','gola','lod']);
const szlak = new Set(['droga','trakt','chodnik','bruk']);
const otoczak = [hex('#614b3b'),hex('#dabb86'),hex('#918377')];

// Only visit a narrow band along a path. Read immutable neighbourhoods in global
// coordinates so the same bank comes out on both sides of a chunk boundary.
export function pobocza(ids:Uint8Array, S:number, x0:number, y0:number, typy:readonly string[], snieg:boolean) {
  const typ=typy.map(t=>szlak.has(t)?1:zielen.has(t)?2:0);
  const rozrzut=typy.map(t=>t==='bruk'?.42:t==='chodnik'?.64:1);
  let wynik:Uint8Array|undefined;
  const r=6;
  for(let j=r;j<S-r;j++) for(let i=r;i<S-r;i++){
    const k=j*S+i, id=ids[k], t=typ[id];
    if(!t)continue;
    const inne=3-t;
    if(typ[ids[k-r]]!==inne && typ[ids[k+r]]!==inne &&
       typ[ids[k-r*S]]!==inne && typ[ids[k+r*S]]!==inne)continue;
    const x=x0+i, y=y0+j;
    const plama=(szum(x/24+43,y/24)-.5)*7 + (szum(x/7,y/7+7)-.5)*4
      + (hash(x>>1,y>>1,221)-.5)*2.5+(hash(x,y,36)-.5)*1.6;
    const prog=(t===1?-plama:plama)+(snieg&&t===1?.7:.15);
    if(prog<.5)continue;
    const n=Math.min(r,Math.round(prog));
    for(let d=1;d<=n;d++){
      const a=k-d,b=k+d,c=k-d*S,e=k+d*S;
      const v=typ[ids[a]]===inne?a:typ[ids[b]]===inne?b:typ[ids[c]]===inne?c:typ[ids[e]]===inne?e:-1;
      if(v<0)continue;
      if(d-.5>prog*rozrzut[t===1?id:ids[v]])break;
      // Preserve the inner strip even on a narrow trail.
      if(t===1 && d>1 && typ[ids[2*k-v]]!==1)break;
      wynik??=ids.slice();
      wynik[k]=ids[v];
      break;
    }
  }
  return wynik??ids;
}

// Small clusters instead of uniform gravel. Painted into the ground once.
export function okruchy(o:Obraz,x0:number,y0:number,kind:(x:number,y:number)=>Rodzaj|null){
  for(let j=0;j<o.h;j++)for(let i=0;i<o.w;i++){
    const x=x0+i,y=y0+j,r=kind(x,y);
    if(r!=='droga'&&r!=='trakt'&&r!=='chodnik')continue;
    const s=hash(x>>1,y>>1,181);
    if(s>.18)continue;
    if(![kind(x-5,y),kind(x+5,y),kind(x,y-5),kind(x,y+5)].some(t=>t&&zielen.has(t)))continue;
    if(s>.055&&szum(x/11+7,y/11)<.58)continue;
    if(hash(x,y,17)<.22)continue;
    const k=j*o.w+i;
    o.px[k]=mieszaj(o.px[k],otoczak[y&1?0:s<.08?1:2],.70);
  }
}
