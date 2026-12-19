import { PX_PER_M as M, ROAD_KINDS, type CityMap } from '../../map/CityMap';
import { wolne } from '../../nabor/miejsca';

export interface XY { x: number; y: number }
export const xy = ({x,y}:XY):XY => ({x,y});
export const dist = (a:XY,b:XY) => Math.hypot(a.x-b.x,a.y-b.y)/M;
export const lengthM = (r:XY[]) => r.reduce((d,p,i) => i ? d+dist(r[i-1],p) : 0,0);

export function loaded(c:CityMap, p:XY) {
  return c.ready({x0:p.x-3,y0:p.y-2,x1:p.x+3,y1:p.y+6});
}

/** Same dry feet box as the recruitment planner. Never infer a passage through a missing tile. */
export function segment(c:CityMap,a:XY,b:XY,blocked?:(p:XY)=>boolean) {
  if(c.crossings && (c.crossings.step(0,a.x,a.y,b.x,b.y,3)!==0 ||
     c.crossings.step(0,b.x,b.y,a.x,a.y,3)!==0))return false;
  // Substeps from a moving wagon need the same clearance as the full edge.
  // Coarse samples can miss a corner, so the ride ends at a different
  // point depending on the frame rate. Check at least once per pixel.
  const n=Math.max(1,Math.ceil(dist(a,b)*M));
  for (let i=0;i<=n;i++) {
    const x=a.x+(b.x-a.x)*i/n, y=a.y+(b.y-a.y)*i/n;
    if (!loaded(c,{x,y}) || blocked?.({x,y}) || !wolne(c,x,y)) return false;
  }
  return true;
}

type Node = XY & { adj:Set<Node>; d:number; prev?:Node };
type Item = { node:Node; d:number };
class Heap {
  private entries:Item[]=[];
  push(node:Node) {
    const a=this.entries, item={node,d:node.d};
    let i=a.length;
    while (i>0 && a[(i-1)>>1].d>item.d) {
      a[i]=a[(i-1)>>1];
      i=(i-1)>>1;
    }
    a[i]=item;
  }
  pop() {
    const a=this.entries;
    if (!a.length) return;
    const top=a[0],last=a.pop()!;
    if (a.length) {
      let i=0;
      while (i*2+1<a.length) {
        let j=i*2+1;
        if (j+1<a.length && a[j+1].d<a[j].d) j++;
        if (a[j].d>=last.d) break;
        a[i]=a[j];
        i=j;
      }
      a[i]=last;
    }
    return top;
  }
}

const cell=64*M;
const key=(x:number,y:number)=>x*1_000_003+y;

/** Ground-level network. Elevated spans are intentionally excluded: crossing them
 * at the same XY would invent a junction. Never create an edge across a gap in
 * the map. Only verified short approaches can leave the vector road network. */
export class Roads {
  private readonly bins=new Map<number,Node[]>();
  readonly nodes:Node[]=[];
  constructor(private readonly city:CityMap, private readonly start:XY, private readonly blocked?:(p:XY)=>boolean) {}

  *build() {
    const byPoint=new Map<string,Node>();
    const node=(x:number,y:number)=>{
      const k=x+','+y;
      const previous=byPoint.get(k);
      if (previous) return previous;
      const q:Node={x,y,d:Infinity,adj:new Set()};
      byPoint.set(k,q);
      this.nodes.push(q);
      const bin=key(Math.floor(x/cell),Math.floor(y/cell));
      if (!this.bins.has(bin)) this.bins.set(bin,[]);
      this.bins.get(bin)!.push(q);
      return q;
    };
    let work=0;
    for (const l of this.city.lines) {
      if (!ROAD_KINDS.has(l.kind) || l.elevated || l.bridge) continue;
      const p=l.pts;
      for(let i=2;i<p.length;i+=2) {
        if(++work%256===0) yield;
        const ax=p[i-2], ay=p[i-1], bx=p[i], by=p[i+1];
        const steps=Math.max(1,Math.ceil(Math.hypot(bx-ax,by-ay)/(32*M)));
        let a=node(ax,ay);
        for(let j=1;j<=steps;j++) {
          const b=j===steps ? node(bx,by):node(ax+(bx-ax)*j/steps,ay+(by-ay)*j/steps);
          if(a!==b) { a.adj.add(b);b.adj.add(a); }
          a=b;
        }
      }
    }
  }

  private near(p:XY) {
    const list:Node[]=[];
    const x=Math.floor(p.x/cell),y=Math.floor(p.y/cell);
    for(let i=x-2;i<=x+2;i++) for(let j=y-2;j<=y+2;j++) {
      for (const n of this.bins.get(key(i,j))??[]) if(dist(n,p)<=95)list.push(n);
    }
    return list;
  }

  /** Demand-driven edge checks. Dijkstra validates only edges of the routes
   * actually selected. A failed edge is removed, then we re-run the search. */
  *solve(limit:number) {
    let count=0;
    for(const n of this.nodes){ n.d=Infinity; n.prev=undefined; if(++count%2048===0)yield; }
    const heap=new Heap();
    const starts=this.near(this.start).sort((a,b)=>dist(a,this.start)-dist(b,this.start));
    let good=0;
    for (const n of starts) {
      yield;
      if(segment(this.city,this.start,n,this.blocked)){
        n.d=dist(n,this.start); heap.push(n);
        if(++good===12)break;
      }
    }
    for (let it=heap.pop();it;it=heap.pop()) {
      if(++count%256===0) yield;
      const n=it.node;
      if (it.d!==n.d)continue;
      for(const b of n.adj) {
        const d=n.d+dist(n,b);
        if (d>=b.d || d>limit)continue;
        b.prev=n;b.d=d;heap.push(b);
      }
    }
  }

  *to(p:XY) {
    const options=this.near(p).filter(n=>Number.isFinite(n.d))
      .sort((a,b)=>a.d+dist(a,p)-b.d-dist(b,p));
    for (const n of options) {
      yield;
      if (segment(this.city,n,p,this.blocked)) return n;
    }
    return null;
  }

  *check(n:Node) {
    const path:XY[]=[];
    let failed=false;
    for(let q:Node|undefined=n;q;q=q.prev) {
      path.push(xy(q));
      if (q.prev && !segment(this.city,q.prev,q,this.blocked)) {
        q.prev.adj.delete(q);q.adj.delete(q.prev);
        failed=true;
      }
      yield;
    }
    path.push(xy(this.start));
    return failed?null:path.reverse();
  }
}
