import type Phaser from 'phaser';
import type { pracowniaChibi } from '../chibi/LudzikChibi';
import { WOZ, naZiemi, obrysWozu, postoje, skrec } from '../chibi/zaprzeg';
import { WOZY } from '../content/swiat';
import { distToPolyline, pointInRings, type CityMap, type Line } from '../map/CityMap';
import { rotate } from '../map/obrot';
import { RUCH_ULICY } from '../content/ruchUlicy';
import { zmglij } from '../ulica/mgielka';

type Point = { x: number; y: number };
type Road = { a: Point; b: Point; line: Line; length: number };
type Pose = Point & { yaw: number; steer: number; step: number; wheels: number[] };
/** `path` = the roads under the poses; `end` = nothing leads on from here (until more of the map loads). */
type Route = { poses: Pose[]; width: number; seed: number; path: Road[]; end?: boolean };
type Workshop = ReturnType<typeof pracowniaChibi>;
type Tests = {
  clear: (x: number, y: number) => boolean;
  stations: object;
  fixed?: ()=>Point[];
};
const U = WOZY.wysokoscModelu / 40, K = WOZ.skrot, L = WOZ.przod - WOZ.tyl;
const TAU = 2 * Math.PI, STRIDE = 16, SPEED = 17, BRAKE = 13;
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const key = (p: Point) => p.x + ',' + p.y;
function project(e: Road, p: Point) {
  const {a,b,length} = e;
  const t = Math.max(0, Math.min(1, ((b.x-a.x)*(p.x-a.x)+(b.y-a.y)*(p.y-a.y))/(length*length)));
  return {x:mix(a.x,b.x,t), y:mix(a.y,b.y,t)};
}

// Only shared vertices, never intersections of projected lines. Keep the order
// of the encoded way. CityMap has no turn restrictions or one-way metadata.
function network(lines: Line[], p: Point) {
  const incoming = new Map<string,Road[]>(), outgoing = new Map<string,Road[]>();
  // The same roads against the way they are encoded, for going on where nothing else does.
  const reversed = new Map<string,Road[]>(), edges: Road[] = [];
  const near: {edge:Road; d:number}[] = [];
  for (const line of lines) {
    if (!['major','medium','minor'].includes(line.kind) || line.width<12 ||
        line.elevated || line.pass || line.bridge || line.pts.length%2) continue;
    const v=line.pts;
    for (let i=2;i<v.length;i+=2) {
      const a={x:v[i-2],y:v[i-1]}, b={x:v[i],y:v[i+1]}, length=dist(a,b);
      if (!(length>.01 && Number.isFinite(length))) continue;
      const edge={a,b,line,length}, d=dist(project(edge,p),p);
      if (d>420) continue;
      if (d<85) near.push({edge,d});
      for (const [map,k] of [[incoming,key(b)],[outgoing,key(a)]] as const) {
        const list=map.get(k);
        if (list) list.push(edge);
        else map.set(k,[edge]);
      }
      edges.push(edge);
      const list=reversed.get(key(b)), back={a:b,b:a,line,length};
      if (list) list.push(back);
      else reversed.set(key(b),[back]);
    }
  }
  near.sort((a,b)=>a.d-b.d || b.edge.line.width-a.edge.line.width);
  function chain(edge:Road) {
    const path=[edge], seen=new Set([key(edge.a),key(edge.b)]);
    for (const forward of [false,true]) {
      let e=edge;
      for(let i=0;i<48;i++){
        const end=forward?e.b:e.a;
        if(dist(end,p)>370)break;
        let next:Road|undefined, score=.55;
        for(const n of (forward?outgoing:incoming).get(key(end))??[]){
          if(seen.has(key(forward?n.b:n.a)))continue;
          const cos=((e.b.x-e.a.x)*(n.b.x-n.a.x)+(e.b.y-e.a.y)*(n.b.y-n.a.y))/(e.length*n.length);
          if(cos>score){score=cos;next=n;}
        }
        if(!next)break;
        seen.add(key(forward?next.b:next.a));
        if(forward)path.push(next);else path.unshift(next);
        e=next;
      }
    }
    return path;
  }
  // What a cart can turn into at the end of `e`, the straightest first. A road encoded the other way (there is no
  // one-way metadata) counts for less and never when it is a main road. World tiles cut one road into pieces that
  // overlap without a common vertex: then its next piece passes right under the end of this one.
  function onward(e:Road){
    const out:{n:Road;score:number}[]=[];
    const add=(n:Road,less:number,min:number)=>{
      const cos=((e.b.x-e.a.x)*(n.b.x-n.a.x)+(e.b.y-e.a.y)*(n.b.y-n.a.y))/(e.length*n.length);
      if(cos>min)out.push({n,score:cos-less});
    };
    for(const n of outgoing.get(key(e.b))??[])add(n,0,-.1);
    for(const n of reversed.get(key(e.b))??[])if(n.line.kind!=='major')add(n,.35,-.1);
    if(!out.some(t=>t.score>.9))for(const n of edges){
      if(n.line===e.line || n.line.kind!==e.line.kind)continue;
      const a=project(n,e.b), length=dist(a,n.b);
      if(dist(a,e.b)<1.5 && length>1)add({a,b:n.b,line:n.line,length},.1,.9);
    }
    return out.sort((a,b)=>b.score-a.score).slice(0,3).map(t=>t.n);
  }
  return {near,chain,onward,edges};
}

// Smooth the rear axle, not the centre of the sprite. Work before G04's
// foreshortening. Sample at one model unit of arc length, independent of FPS.
export function torWozu(vertices: Point[]): Pose[] {
  const points:Point[]=[];
  let carry=0;
  for(let i=1;i<vertices.length;i++){
    const a=vertices[i-1], b=vertices[i], len=Math.hypot(b.x-a.x,(b.y-a.y)/K)/U;
    if(!len)continue;
    for(;carry<len;carry++)points.push({x:mix(a.x,b.x,carry/len),y:mix(a.y,b.y,carry/len)});
    carry-=len;
  }
  // Two box filters give a triangular kernel, continuous tangent at a node.
  for(let pass=0;pass<2;pass++){
    const prev=points.slice(), radius=13;
    for(let i=radius;i<prev.length-radius;i++){
      let x=0,y=0;
      for(let j=i-radius;j<=i+radius;j++){x+=prev[j].x;y+=prev[j].y;}
      points[i]={x:x/(2*radius+1),y:y/(2*radius+1)};
    }
  }
  const poses:Pose[]=[], wheels=[0,0,0,0];
  let step=0, rest=0;
  const dir=(i:number)=>Math.atan2(points[i+1].x-points[i-1].x,(points[i+1].y-points[i-1].y)/K);
  for(let i=28;i<points.length-44;i++){
    const a=points[i], b=points[i+1], len=Math.hypot(b.x-a.x,(b.y-a.y)/K)/U;
    if(rest<=len){
      const yaw=dir(i)+angle(dir(i+1)-dir(i))*rest/len;
      const steer=Math.atan(L*angle(dir(i+2)-dir(i-2))/(4*len));
      const pivot=naZiemi(0,-WOZ.tyl,yaw,U);
      const last=poses.at(-1);
      if(last){
        const da=angle(yaw-last.yaw), front=Math.hypot(1,L*da);
        // Front track turns with the drawbar as well as with the chassis.
        const df=da+steer-last.steer;
        step+=front;
        for(let j=0;j<4;j++)wheels[j]+=(j<2?1:front)-(j%2?1:-1)*WOZ.rozstaw*(j<2?da:df);
      }
      poses.push({x:mix(a.x,b.x,rest/len)+pivot.x,y:mix(a.y,b.y,rest/len)+pivot.y,
        yaw,steer,step,wheels:[...wheels]});
      rest++;
    }
    rest-=len;
  }
  return poses;
}

function box(p:Point,r:number){return {x0:p.x-r,y0:p.y-r,x1:p.x+r,y1:p.y+r};}
function onRoad(e:Road,x:number,y:number){
  const half=e.line.width/2-.65;
  if(x<Math.min(e.a.x,e.b.x)-half || x>Math.max(e.a.x,e.b.x)+half ||
     y<Math.min(e.a.y,e.b.y)-half || y>Math.max(e.a.y,e.b.y)+half)return false;
  const q=project(e,{x,y});
  return (q.x-x)**2+(q.y-y)**2<=half*half;
}

// Everything a wagon must keep clear of around p, collected once per search.
function przeszkody({lines,areas}:Pick<ReturnType<CityMap['query']>,'lines'|'areas'>, p:Point, tests:Tests) {
  return {
    rivers:lines.filter(l=>l.kind==='river'||l.kind==='stream'),
    wet:areas.filter(a=>a.kind==='water'),
    fixed:(tests.fixed?.()??[]).filter(t=>dist(t,p)<260),
    stops:(postoje.get(tests.stations)??[]).filter(arr=>arr.length&&dist(arr[0],p)<300),
  };
}

// Does the whole wagon stand on these roads, on dry level ground, clear of
// walls, people who don't move and other wagons? Reuse nearby probes shared
// by successive silhouettes along the route.
// `around` = other roads of the junctions on the way: a turning wagon cuts across them too.
function miesciSie(city:CityMap, tests:Tests, path:Road[], {rivers,wet,fixed,stops}:ReturnType<typeof przeszkody>, around:Road[]=[]) {
  const checked=new Set<string>();
  return (v:Pose)=>{
    if(!city.ready(box(v,26)) || !city.roadAt(v.x,v.y) || Math.abs(v.steer)>.52)return false;
    for(const axis of city.crossings?.nearby(v.x,v.y,25)??[]){
      const {s,d}=axis.project(v.x,v.y);
      if(Math.abs(d)<axis.width+23 && s>=-23 && s<=axis.length+23)return false;
    }
    if(blocked(v,fixed))return false;
    for(const delta of obrysWozu(v.yaw,v.steer,U)){
      const x=v.x+delta.x,y=v.y+delta.y;
      if(!path.some(e=>onRoad(e,x,y)) && !around.some(e=>onRoad(e,x,y)))return false;
      if(wet.some(a=>x>=a.x0&&x<=a.x1&&y>=a.y0&&y<=a.y1&&pointInRings(a.rings,x,y)) ||
         rivers.some(l=>distToPolyline(l.pts,x,y)<=l.width/2+1))return false;
      if(stops.some(arr=>arr.some(t=>Math.abs(x-t.x)<4&&Math.abs(y-t.y)<4)))return false;
      const ix=Math.round(x),iy=Math.round(y),id=ix+','+iy;
      if(!checked.has(id)){
        checked.add(id);
        if(!tests.clear(ix,iy))return false;
      }
    }
    return true;
  };
}

// Yield between batches of footprint probes. Never plan against the whole city.
// A grade-separated span has no independent cart occlusion mask. Stay on
// unambiguous dry ground, including at the portals and the ends of ramps.
export function* trasy(city:CityMap, p:Point, tests:Tests): Generator<void,Route[]> {
  const teren=city.query(box(p,450)), {lines}=teren, wokol=przeszkody(teren,p,tests);
  const {near,chain}=network(lines,p), routes:Route[]=[], used=new Set<Road>();
  let attempts=0;
  for(const {edge} of near){
    if(used.has(edge))continue;
    if(++attempts>9)break;
    const path=chain(edge);
    for(const e of path)used.add(e);
    const vertices=[path[0].a,...path.map(e=>e.b)];
    // Clip the two long outer edges before resampling.
    for(const i of [0,vertices.length-1]){
      const e=i===0?path[0]:path.at(-1)!, q=project(e,p), d=dist(vertices[i],q);
      if(d>350)vertices[i]={x:mix(q.x,vertices[i].x,350/d),y:mix(q.y,vertices[i].y,350/d)};
    }
    if(dist(vertices[0],p)<105 || dist(vertices.at(-1)!,p)<105)continue;
    const poses=torWozu(vertices);
    if(poses.length<255)continue;
    let mid=0;
    for(let i=1;i<poses.length;i++)if(dist(poses[i],p)<dist(poses[mid],p))mid=i;
    let start=mid,end=mid;
    while(start>0&&dist(poses[start],p)<205)start--;
    while(end<poses.length-1&&dist(poses[end],p)<205)end++;
    if(dist(poses[start],p)<95 || dist(poses[end],p)<95)continue;
    const ok=miesciSie(city,tests,path,wokol);
    // Sweep the road, checking the same feet box as a surface actor.
    let safe=true;
    for(let i=start;i<=end;i+=3){
      if((i-start)%9===0)yield;
      if(!ok(poses[i])){safe=false;break;}
    }
    if(!safe || !ok(poses[end]))continue;
    routes.push({path,poses:poses.slice(start,end+1),width:Math.min(...path.map(e=>e.line.width)),
      seed:Math.imul(Math.round(edge.a.x)*31+Math.round(edge.a.y),2654435761)>>>0});
    if(routes.length===2 || near.length<4)break;
  }
  return routes;
}

/**
 * The way goes on: as long as the player watches, a wagon doesn't run out of road (owner, 24 Dec 2026). Lays the road
 * again from pose `od` (a little ahead of the horse, so nothing already seen changes) as far as it leads, trying the
 * turnings when the way straight on is closed by a viaduct, a building or a bend too tight for a wagon. Gives up when
 * no way reaches further than the present one. The track is smoothed again from before that pose, so the joint is as
 * even as the rest of it.
 */
export function* przedluz(city:CityMap, route:Route, tests:Tests, od:number): Generator<void,boolean> {
  const at=Math.min(route.poses.length-1,Math.ceil(od)), last=route.poses[at], left=route.poses.length-1-at;
  const teren=city.query(box(last,450)), wokol=przeszkody(teren,last,tests);
  const {onward,edges}=network(teren.lines,last);
  // The road under that pose, and enough before it for the smoothing.
  let n=0;
  for(let i=1;i<route.path.length;i++)if(dist(project(route.path[i],last),last)<=dist(project(route.path[n],last),last)+.01)n=i;
  let from=n, behind=dist(route.path[n].a,project(route.path[n],last));
  while(from>0 && behind<110)behind+=route.path[--from].length;
  const known=route.path.slice(from,n+1), cel=RUCH_ULICY.woz.dalejPx;
  let best:{path:Road[];poses:Pose[]}|undefined;
  // Depth first over the turnings. `ahead` = px from the joint to the end of the path.
  const tries=[{path:known,ahead:dist(project(route.path[n],last),route.path[n].b),fork:0}];
  for(let count=0;tries.length && count<8;count++){
    let {path,ahead}=tries.pop()!;
    while(ahead<cel){
      const seen=new Set(path.map(t=>key(t.a)));
      const next=onward(path.at(-1)!).filter(t=>!seen.has(key(t.b)));
      if(!next.length)break;
      for(const t of next.slice(1).reverse())tries.push({path:[...path,t],ahead:ahead+t.length,fork:ahead});
      path=[...path,next[0]];
      ahead+=next[0].length;
    }
    yield;
    const vertices=[path[0].a,...path.map(e=>e.b)];
    // Only the tail matters: cut a long first road, and a long last one, before resampling.
    if(from===n && behind>170){const e=path[0], q=project(e,last);vertices[0]={x:mix(q.x,e.a.x,170/behind),y:mix(q.y,e.a.y,170/behind)};}
    if(ahead>cel+60){const e=path.at(-1)!, t=Math.min(1,(ahead-cel-60)/e.length);vertices[vertices.length-1]={x:mix(e.b.x,e.a.x,t),y:mix(e.b.y,e.a.y,t)};}
    const poses=torWozu(vertices);
    let j=-1,d0=1.2;
    for(let i=0;i<poses.length;i++){const d=dist(poses[i],last);if(d<d0 && Math.abs(angle(poses[i].yaw-last.yaw))<.2){d0=d;j=i;}}
    if(j<0)continue;
    // The nearest one may lie a touch behind the joint.
    if(Math.sin(last.yaw)*(poses[j].x-last.x)+Math.cos(last.yaw)*(poses[j].y-last.y)<.3)j++;
    const ok=miesciSie(city,tests,path,wokol,edges);
    let end=j-1;
    for(let i=j;i<poses.length;i+=3){
      if((i-j)%9===0)yield;
      if(!ok(poses[i]))break;
      end=i;
    }
    if(end-j>(best?.poses.length??left+60))best={path,poses:poses.slice(j,end+1)};
    if(best && end>=poses.length-3)break;
    // Closed: turnings beyond that spot are no use.
    while(tries.length && tries.at(-1)!.fork>(end-j)*U-20)tries.pop();
  }
  if(!best)return false;
  const base=best.poses[0], step=last.step+1-base.step, wheels=base.wheels.map((d,k)=>last.wheels[k]+1-d);
  route.poses.splice(at+1,left,...best.poses.map(p=>({...p,step:p.step+step,wheels:p.wheels.map((d,k)=>d+wheels[k])})));
  route.path=best.path;
  return true;
}

export function zaprzeg(route:Route, s:number, variant:number){
  return {route,s,variant,v:SPEED,wait:0,...route.poses[Math.floor(s)],
    img:undefined as Phaser.GameObjects.Image|undefined,
    shadow:undefined as Phaser.GameObjects.Graphics|undefined,
    view:-1,alpha:0,recent:[] as {id:string; k:number; q:number; steer:number; phase:number}[]};
}
type Cart = ReturnType<typeof zaprzeg>;

function position(w:Cart){
  const i=Math.floor(w.s),a=w.route.poses[i],b=w.route.poses[i+1]??a,t=w.s-i;
  w.x=mix(a.x,b.x,t); w.y=mix(a.y,b.y,t);
  w.yaw=a.yaw+angle(b.yaw-a.yaw)*t;
  w.steer=mix(a.steer,b.steer,t);
  w.step=mix(a.step,b.step,t);
  w.wheels=a.wheels.map((d,j)=>mix(d,b.wheels[j],t));
}

// Look ahead along the actual bend. A pedestrian at the side of the wagon
// can leave freely. Only the nose and the approaching shaft stop the horse.
function blocked(pose:Pose,people:Point[]){
  const c=Math.cos(pose.yaw),s=Math.sin(pose.yaw);
  for(const p of people){
    const dx=(p.x-pose.x)/U,dy=(p.y-pose.y)/(U*K);
    const local=skrec(dx*c-dy*s,dx*s+dy*c,-pose.steer);
    if(local.z>=6 && local.z<34 && Math.abs(local.x)<9)return true;
  }
  return false;
}

export function jedz(w:Cart, dt:number, people:Point[], leader?:Cart){
  const last=w.route.poses.length-1;
  let gap=last-w.s;
  // A convoy uses one lane and one direction. No reciprocal waits.
  if(leader && leader.route===w.route)gap=Math.min(gap,leader.s-w.s-62);
  for(let i=0;people.length && i<=16 && i<gap;i+=2){
    if(blocked(w.route.poses[Math.floor(w.s)+i],people)){gap=i;break;}
  }
  const target=Math.min(SPEED,Math.sqrt(2*BRAKE*Math.max(0,gap-1)));
  w.v=Math.max(0,Math.min(w.v+8*dt,Math.max(w.v-BRAKE*dt,target)));
  const ds=Math.min(Math.max(0,gap),w.v*dt);
  if(!ds){w.v=0;w.wait+=dt;return;}
  w.wait=0;
  w.s+=ds;
  position(w);
}

// Each wheel has six identical spokes. Quantize one spoke interval only,
// keeping full precision in the simulation. One coat per cargo bounds variety.
export function poza(w:Cart,q:number,angles:number){
  const sample=w.route.poses[Math.round(w.s)];
  const tangent=rotate(Math.sin(sample.yaw),Math.cos(sample.yaw)*K,q);
  const yaw=Math.atan2(tangent.x,tangent.y/K);
  const k=(Math.round(yaw*angles/TAU)+angles)%angles;
  const phase=Math.round(sample.step)%STRIDE/STRIDE;
  const o={stwor:'zaprzeg',detalBohatera:true,ladunek:WOZY.ladunki[w.variant],masc:WOZY.masci[w.variant%WOZY.masci.length],
    skret:Math.round(sample.steer*12)/12,krokKonia:STRIDE,
    drogiKol:sample.wheels.map((d,j)=>{
      const unit=(j<2?WOZ.duze:WOZ.male)*Math.PI/12;
      return (Math.round(d/unit)%4)*unit;
    })};
  return {o,k,phase};
}

type Host = Tests & {
  scene:Phaser.Scene;
  city:CityMap;
  pr:Workshop;
  angles:number;
  visible:(x:number,y:number)=>boolean;
  people:()=>Point[];
};

// The shared workshop may finish the last three jobs after scene shutdown.
// Carry only those ids into the next surface session so they remain evictable.
const pendingFrames=new WeakMap<Workshop,Map<string,boolean>>();

export class Karawany {
  readonly active:Cart[]=[];
  private anchor?:Point;
  private search?:ReturnType<typeof trasy>;
  private further?:{route:Route; work:ReturnType<typeof przedluz>};
  private routes:Route[]=[];
  private timer=0;
  private elapsed=0;
  private pass=0;
  private dirty=false;
  private off:()=>void;
  private host:Host;
  private frames=new Map<string,boolean>();

  constructor(host:Host){
    this.host=host;
    this.frames=pendingFrames.get(host.pr)??new Map();
    pendingFrames.set(host.pr,this.frames);
    this.off=host.city.onTile(b=>{
      const a=this.anchor;
      if(a && a.x>=b.x0-260 && a.x<=b.x1+260 && a.y>=b.y0-260 && a.y<=b.y1+260)this.dirty=true;
    });
  }

  /** Keeps road ahead of the wagon under way, a slice of work per tick, and drops what lies far behind it. */
  private goOn(){
    const w=this.active[0];
    if(!w){this.further=undefined;return;}
    const {route}=w;
    if(this.further){
      const item=this.further.work.next();
      if(!item.done)return;
      if(!item.value)route.end=true;
      this.further=undefined;
      return;
    }
    if(this.dirty && route.end){route.end=false;this.dirty=false;}
    if(!route.end && route.poses.length-w.s<RUCH_ULICY.woz.zapas)
      this.further={route,work:przedluz(this.host.city,route,this.host,w.s+90)};
    const done=Math.floor(Math.min(...this.active.map(c=>c.s)))-60;
    if(done>240){
      route.poses.splice(0,done);
      for(const c of this.active)c.s-=done;
    }
  }

  private plan(p:Point){
    if(this.active.length && !this.search){this.goOn();return;}
    if(this.search){
      const item=this.search.next();
      if(item.done){this.routes=item.value;this.search=undefined;}
    }else if(!this.active.length && (!this.anchor || this.dirty || dist(this.anchor,p)>75)){
      this.anchor={x:p.x,y:p.y};
      this.dirty=false;
      this.routes=[];
      this.search=trasy(this.host.city,this.anchor,this.host);
    }
  }

  private spawn(p:Point,r:number){
    if(!this.routes.length || this.active.length || this.timer>0)return;
    // A copy: the wagon's own road grows ahead of it and is forgotten behind it.
    const plan=this.routes[this.pass%this.routes.length], route={...plan,poses:plan.poses.slice()};
    const {poses,seed,width}=route;
    let s=0;
    while(s+1<poses.length && dist(poses[s+1],p)>r+31)s++;
    if(s>=poses.length-180 || dist(poses[s],p)<r+27){
      // A different bearing can still provide an off-screen start after zoom.
      this.timer=1;
      this.pass++;
      return;
    }
    const variant=(seed+this.pass)%WOZY.ladunki.length;
    this.active.push(zaprzeg(route,s,variant));
    if(width>=20 && poses.length>=490 && s>=92 && dist(poses[s-92],p)>r+27 && (seed+this.pass)%9===0)
      this.active.push(zaprzeg(route,s-92,(variant+1)%WOZY.ladunki.length));
    this.pass++;
  }

  private remove(i:number){
    const [w]=this.active.splice(i,1);
    w.img?.destroy(); w.shadow?.destroy();
    if(!this.active.length)this.timer=14+(w.route.seed%14);
  }

  update(dt:number,p:Point & {level:number},q:number){
    const v=this.host.scene.cameras.main.worldView;
    if(!v.width || !dt)return;
    const r=Math.max(v.width,v.height)/2;
    const outside=Math.hypot(v.width,v.height)/2+30;
    this.elapsed+=Math.min(.2,dt);
    let nearby:Point[]|undefined;
    while(this.elapsed+1e-9>=1/60){
      this.elapsed-=1/60;
      this.timer-=1/60;
      this.plan(p);
      if(!p.level)this.spawn(p,r);
      for(let i=0;i<this.active.length;i++){
        const w=this.active[i];
        nearby??=this.host.people();
        const people=nearby.filter(t=>Math.abs(t.x-w.x)<45&&Math.abs(t.y-w.y)<32);
        if(!p.level)people.push({x:p.x,y:p.y+5});
        jedz(w,1/60,people,this.active[i-1]);
        if((w.wait>5 && dist(w,p)>outside) || dist(w,p)>Math.max(340,outside)){
          this.remove(i--);
        }
      }
    }
    for(const w of this.active)this.draw(w,q,p,r,dt);
  }

  // This group alone owns these textures. Bound requests even on a busy
  // worker pool. Never evict the displayed texture or another chibi group.
  private trim(limit:number){
    const {pr,scene}=this.host;
    for(const [id] of this.frames){
      if(this.frames.size<=limit)break;
      const frame=pr.gotowe.get(id);
      if(!frame || this.active.some(w=>w.img?.texture.key===frame.klucz))continue;
      this.frames.delete(id);
      pr.gotowe.delete(id);
      scene.textures.remove(frame.klucz);
    }
  }

  private draw(w:Cart,q:number,p:Point & {level:number},r:number,dt:number){
    const {scene,pr,angles,visible}=this.host;
    const inView=dist(w,p)<r*Math.SQRT2+32 && p.level!==-1;
    const nose=naZiemi(0,17,w.yaw,U,w.steer), rear=naZiemi(0,-14,w.yaw,U);
    const seen=inView && (visible(w.x,w.y)||visible(w.x+nose.x,w.y+nose.y)||visible(w.x+rear.x,w.y+rear.y));
    w.alpha=zmglij(w.alpha,seen,dt);
    if(!inView || (!seen && !w.alpha && w.img && w.view===q)){
      w.img?.setVisible(false); w.shadow?.setVisible(false);return;
    }
    const {o,k,phase}=poza(w,q,angles);
    let direction=k, steer=o.skret;
    // Use the chibi centre-ray fast path. Texture resolution changes only,
    // the same G04 world scale drives both axles and their contact shadows.
    const H=24, id='G08|'+H+'|'+JSON.stringify(o)+'|'+k+'|'+phase;
    let frame=pr.gotowe.get(id);
    if(!frame && !this.frames.has(id)){
      let pending=0;
      for(const [key,ready] of this.frames)if(!ready){
        if(pr.gotowe.has(key))this.frames.set(key,true);
        else pending++;
      }
      if(pending<3){
        // Seed each camera bearing once, ahead of background NPC poses but
        // below hero movement and attacks. Keep subsequent gait frames cheap.
        const firstView=w.view!==q && !w.recent.some(a=>a.q===q);
        this.frames.set(id,false);
        w.recent.push({id,k,q,steer,phase});
        if(w.recent.length>32)w.recent.shift();
        frame=pr.klatka(o,k,phase,firstView?28:18,H,'G08');
        if(this.frames.size>320)this.trim(280);
      }
    }
    // A cold raster may take more than one step. Reuse the closest completed
    // gait on this bearing, never play a delayed sequence after stopping.
    if(!frame && (w.v || w.view!==q)){
      let best=Infinity;
      for(let i=w.recent.length-1;i>=0;i--){
        const a=w.recent[i];
        if(a.q!==q)continue;
        const candidate=pr.gotowe.get(a.id);
        if(!candidate)continue;
        const dk=Math.abs(a.k-k), df=Math.abs(a.phase-phase);
        const score=Math.min(dk,angles-dk)*.24+Math.abs(a.steer-o.skret)*2+Math.min(df,1-df);
        if(score<best){direction=a.k;steer=a.steer;frame=candidate;best=score;}
      }
    }
    if(frame && (w.view!==q || w.img?.texture.key!==frame.klucz)){
      if(!w.img){
        w.alpha=Math.min(.18,w.alpha);
        w.img=scene.add.image(w.x,w.y,frame.klucz).setScale(WOZY.wysokoscModelu/(2*H));
        w.shadow=scene.add.graphics();
      }
      if(w.img.texture.key!==frame.klucz)w.img.setTexture(frame.klucz);
      w.img.setOrigin(frame.ox/frame.w,frame.oy/frame.h);
      const yaw=direction*TAU/angles;
      const shadow=w.shadow!.clear().setRotation(-q*Math.PI/2);
      for(const z of [-17,-11,-5,5,11,16]){
        const d=naZiemi(0,z,yaw,U,z>0?steer:0);
        shadow.fillStyle(0x21172c,.2).fillEllipse(d.x,d.y,9,9*K);
      }
      for(const z of [WOZ.tyl,WOZ.przod])for(const x of [-WOZ.rozstaw,WOZ.rozstaw]){
        const d=naZiemi(x,z,yaw,U,z===WOZ.przod?steer:0);
        shadow.fillStyle(0x21172c,.5).fillEllipse(d.x,d.y,3,3*K);
      }
      w.view=q;
    }
    if(!w.img)return;
    const a=rotate(rear.x,rear.y,q),b=rotate(nose.x,nose.y,q),player=rotate(p.x-w.x,p.y-w.y,q);
    const t=Math.abs(b.x-a.x)<2?.5:Math.max(0,Math.min(1,(player.x-a.x)/(b.x-a.x)));
    w.img.setPosition(w.x,w.y).setDepth(w.y+mix(a.y,b.y,t)).setVisible(w.alpha>0).setAlpha(w.alpha);
    w.shadow!.setPosition(w.x,w.y).setDepth(w.y-24).setVisible(w.alpha>0).setAlpha(w.alpha);
  }

  destroy(){
    this.off();
    while(this.active.length)this.remove(0);
    this.trim(0);

    this.routes=[];this.search=undefined;this.further=undefined;
  }
}
