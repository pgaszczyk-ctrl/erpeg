import { pointInRings, PX_PER_M as M, type CityMap } from '../map/CityMap';
import { przyDuzymCudzie } from '../content/cudaWTerenie';
import { punktPamieci } from '../content/miejscaPamieci';
import { hash } from '../gen/wspolne';
import type { Slime } from '../objects/Slime';
import type { RodzajWroga } from '../content/fabula';
import { session } from '../quests';
import { bezMapy, kratki, wlasciciel } from '../map/sektory';

type Pt = { x: number; y: number };
type Slot = Pt & { kind: RodzajWroga; id: string; patrol?: Pt };
type Grupa = Pt & { id: string; gen?: number; szef?: string; spots: (Pt & { kind: RodzajWroga })[] | null; alive: Set<number> };
interface Host {
  city: CityMap;
  bezpieczne: (x: number, y: number) => boolean;
  stworz: (slot: Slot) => Slime;
  walczy: (e: Slime) => boolean;
  usun: (e: Slime) => void;
}

function seed(id: string) {
  let n = 2166136261;
  id = bezMapy(id);
  for (let i=0; i<id.length; i++) n = Math.imul(n ^ id.charCodeAt(i), 16777619);
  return n >>> 0;
}

export function premia(kind: RodzajWroga, id: string, noc: number) {
  const p = kind === 'wilk' || kind === 'warg' ? 0.7 : kind === 'bandyta' ? 0.2 : 0;
  return p > 0 && hash(seed(id), noc, 163) < p;
}

/** Nie dokładamy członków do liczników gangu ani bossów. Każde dzienne miejsce ma najwyżej
 * jedno dodatkowe miejsce na noc i generację. Przejście przez granicę kafla nie ponawia rzutu. */
export class SpotkaniaNocne {
  private zywe = new Map<string, Slime>();
  private zabite = new Set<string>();
  private nastepne = 0;
  private pierwszy = true;
  private noc = -Infinity;
  private ulice = new Map<string, Slot | null>();
  constructor(private h: Host) {}

  killed(e: Slime) {
    for (const [id, enemy] of this.zywe) if (enemy === e) {
      this.zywe.delete(id);
      this.zabite.add(id);
      if (e.kindId === 'duch') session.daily[id] = { d:'duch', n:this.noc, a:0 };
      return true;
    }
    return false;
  }

  private wolne(x: number, y: number) {
    return this.h.city.isFree(x,y,4,4) && !this.h.bezpieczne(x,y) && !punktPamieci(this.h.city,x,y) && !przyDuzymCudzie(this.h.city,x,y,90);
  }

  private cmentarze(px: number, py: number, out: Slot[]) {
    const city = this.h.city, r = 270 * M;
    let n = 0;
    for (const a of city.query({ x0:px-r,y0:py-r,x1:px+r,y1:py+r }).areas) {
      if (a.kind !== 'cemetery') continue;
      const id = 'duch:' + wlasciciel(city,(a.x0+a.x1)/2,(a.y0+a.y1)/2).id + ':' + a.id;
      if (hash(seed(id),this.noc,67) >= 0.15 || session.daily[id]?.n === this.noc) continue;
      if (punktPamieci(city,(a.x0+a.x1)/2,(a.y0+a.y1)/2) || !city.ready(a)) continue;
      for (let i=0;i<64;i++) {
        const x = a.x0 + (a.x1-a.x0)*hash(i,this.noc,a.id);
        const y = a.y0 + (a.y1-a.y0)*hash(i,this.noc,a.id+37);
        if (!pointInRings(a.rings,x,y) || !this.wolne(x,y)) continue;
        out.push({id,x,y,kind:'duch'});
        if (++n >= 2) return;
        break;
      }
    }
  }

  /** Krótki, drożny odcinek bocznej ulicy, bez wejść do usług i miejsc pamięci. */
  private patrol(id: string, cx: number, cy: number, side: number) {
    if (this.ulice.has(id)) return this.ulice.get(id);
    const city = this.h.city, box = {x0:cx-side/2,y0:cy-side/2,x1:cx+side/2,y1:cy+side/2};
    if (!city.ready(box)) return;
    const lines = city.query(box).lines.filter(l=>!l.bridge && (l.kind === 'minor' || l.kind === 'pedestrian'));
    const offset = Math.floor(hash(seed(id),this.noc,13)*lines.length);
    for (let j=0;j<lines.length;j++) {
      const l = lines[(j+offset)%lines.length], pts = l.pts;
      for (let k=2;k<pts.length;k+=2) {
        const x = (pts[k-2]+pts[k])/2, y = (pts[k-1]+pts[k+1])/2;
        if (x<box.x0 || x>=box.x1 || y<box.y0 || y>=box.y1 || city.zabudowa(x,y)<0.65) continue;
        const dx = pts[k]-pts[k-2], dy = pts[k+1]-pts[k-1], length = Math.hypot(dx,dy);
        if (length<16*M) continue;
        const t = Math.min(20*M/length,0.44);
        const patrol = {x:t*dx,y:t*dy};
        let ok = true;
        for (let i=-5;i<=5;i++) if (!this.wolne(x+patrol.x*i/5,y+patrol.y*i/5)) { ok=false; break; }
        if (!ok) continue;
        const s: Slot = { id, x, y, kind:'bandyta', patrol };
        this.ulice.set(id,s);
        return s;
      }
    }
    this.ulice.set(id,null);
  }

  update(now: number, night: number | null, px: number, py: number, groups: () => Grupa[], kadr: {contains(x:number,y:number):boolean}) {
    if (night === null && !this.zywe.size) { this.pierwszy = false; return; }
    if (now < this.nastepne) return;
    this.nastepne = now + 900;
    const slots: Slot[] = [];
    if (night !== null) {
      if (this.noc !== night) { this.noc = night; this.zabite.clear(); this.ulice.clear(); }
      this.cmentarze(px,py,slots);
      let bandyci = 0;
      for (const g of groups()) {
        if (!g.spots || Math.abs(g.x-px)>650*M || Math.abs(g.y-py)>650*M) continue;
        // Po śmierci dziennego przeciwnika jego nocny towarzysz kończy swój patrol.
        for (let i=0; i<g.spots.length; i++) {
          if (g.szef && i===0) continue;
          const s = g.spots[i];
          if (s.kind === 'bandyta') bandyci++;
          const id = g.id + ':' + (g.gen ?? 0) + ':' + i;
          if (this.zywe.has(id)) { slots.push({id,x:s.x,y:s.y,kind:s.kind}); continue; }
          if (!g.alive.has(i) || !premia(s.kind,id,night) || this.zabite.has(id)) continue;
          if (s.kind === 'bandyta') {
            const patrol = this.patrol(id,s.x,s.y,500*M);
            if (patrol) { slots.push(patrol); continue; }
          }
          for (let k=0;k<12;k++) {
            const a = hash(seed(id),k,night)*Math.PI*2;
            const x = s.x + 11*M*Math.cos(a), y = s.y + 11*M*Math.sin(a);
            if (this.wolne(x,y)) { slots.push({id,x,y,kind:s.kind}); break; }
          }
        }
      }
      // W mieście bez dziennych bandytów 20% z zera nie dałoby żadnego patrolu.
      // Jeden kandydat na km², tylko na drożnej ulicy w zabudowie.
      if (!bandyci) {
        const km = 1000*M;
        for (const q of kratki(this.h.city,km,px-350*M,py-350*M,px+350*M,py+350*M)) {
          const slot = this.patrol((q.id===this.h.city.id ? '' : q.id+'|')+'ulica:'+q.kx+':'+q.ky,(q.cx+0.5)*km,(q.cy+0.5)*km,km);
          if (slot) slots.push(slot);
        }
      }
    }
    const ids = new Set(slots.map(s=>s.id));
    for (const [id,e] of this.zywe) {
      if (!e.active || e.isDead) { this.zywe.delete(id); continue; }
      if ((ids.has(id) && Math.hypot(e.x-px,e.y-py) < 450*M) || this.h.walczy(e)) continue;
      this.h.usun(e);
      this.zywe.delete(id);
    }
    for (const s of slots) {
      if (this.zywe.size >= 64) break;
      if (this.zywe.has(s.id) || this.zabite.has(s.id)) continue;
      const d = Math.hypot(s.x-px,s.y-py);
      if (d > 350*M || d < 12*M || this.h.bezpieczne(s.x,s.y)) continue;
      if (!this.pierwszy && kadr.contains(s.x,s.y)) continue;
      this.zywe.set(s.id,this.h.stworz(s));
    }
    this.pierwszy = false;
  }
}
