// GUGiK / Geoportal, PL-EVRF2007-NH, siatka NMT 1 m, 12.12.2026.
// Po wygładzeniu i reprojekcji WGS84: co ok. 2,2 m, północ → południe, uint16 LE, 1/16 m.
const regions = [
  {
    "name": "rury",
    "lat": 51.23630173869004,
    "lon": 22.52825355717201,
    "dy": 1.9784172661870504e-05,
    "dx": 3.1562029296298515e-05,
    "n": 365
  },
  {
    "name": "kasp",
    "lat": 49.23759799498215,
    "lon": 19.97558581770702,
    "dy": 1.9784172661870504e-05,
    "dx": 3.026602454588222e-05,
    "n": 365
  }
];

const retryAfter = new Map<string,number>();
const loads = new Map<string,Promise<Uint16Array | undefined>>();
type Region = typeof regions[number];
export class LocalTerrain {
  private patches = new Map<Region,Uint16Array>();
  async load(north:number, west:number, south:number, east:number) {
    for(const r of regions) {
      if(this.patches.has(r) || south>r.lat || north<r.lat-r.dy*r.n || east<r.lon || west>r.lon+r.dx*r.n) continue;
      if((retryAfter.get(r.name)??0)>Date.now())continue;
      let job=loads.get(r.name);
      if(!job) {
        job=fetch('teren/'+r.name+'.bin',{signal:AbortSignal.timeout(4500)}).then(async res=>{
          if (!res.ok) return;
          const buffer=await res.arrayBuffer();
          if(buffer.byteLength===r.n*r.n*2) return new Uint16Array(buffer);
        }).catch(()=>undefined).then(data=>{
          // A timeout on mobile must not leave the map coarse for the rest of the session.
          if(!data){loads.delete(r.name);retryAfter.set(r.name,Date.now()+15000);}
          return data;
        });
        loads.set(r.name,job);
      }
      const z=await job;
      if(z)this.patches.set(r,z);
    }
  }
  get count(){return this.patches.size;}
  get active() { return this.patches.size>0; }
  height(lat:number,lon:number,base:number) {
    for(const [r,z] of this.patches) {
      const x=(lon-r.lon)/r.dx,y=(r.lat-lat)/r.dy,n=r.n;
      const edge=Math.min(x,y,n-1-x,n-1-y);
      if(edge<=0)continue;
      const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,k=i+j*n;
      const h=((z[k]*(1-a)+z[k+1]*a)*(1-b)+(z[k+n]*(1-a)+z[k+n+1]*a)*b)/16;
      // Wygaszanie na obwodzie zapobiega uskokowi między modelami.
      const t=Math.min(1,edge/35);
      return t===1 || !Number.isFinite(base)?h:base+(h-base)*t*t*(3-2*t);
    }
    return base;
  }
}
