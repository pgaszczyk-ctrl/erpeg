// Gdzie stoją wypożyczalnie (właściciel, 25.12.2026: „trzymamy je dla miast – jedna na kilometr kwadratowy, a poza
// miastami raz na 2 kilometry, przy drogach, nie ścieżkach. Na pewno nie w parkach narodowych i w górach”).
// Kratka mówi tylko ILE: miejsce w niej jest losowane spośród wszystkich dróg dla aut, więc wiaty nie układają się
// w siatkę. Nic nie jest zapisane – to samo miejsce wychodzi na każdej mapie i przy każdym wejściu.
import { PX_PER_M as M, distToPolyline, szerokoscJezdni, type CityMap } from '../map/CityMap';
import type { Polana } from '../map/polana';
import { LATARNIE } from '../content/swiat';
import { hash } from '../gen/wspolne';
import { punktPamieci } from '../content/miejscaPamieci';
import { DROGI_Z_RURA, stronaRury } from '../map/rury09';
import { kluczKratki, kratki, sektorW, wlasciciel, type Kratka } from '../map/sektory';
import { SKOS } from '../gen/bryly';
import { MIEJSCA_WIATY, PA, PB, wariantWypozyczalni, WARIANTY, type Wariant } from './wiata';
import type { Punkt } from './wynajem';

export const odleglosc=(a:Punkt,b:Punkt)=>Math.hypot(a.x-b.x,a.y-b.y);
export const bok=(p:Punkt,kat:number,d:number)=>({x:p.x+d*Math.sin(kat),y:p.y+d*Math.cos(kat)});

export const ROZSTAW = {
  /** Miasto: jedna wypożyczalnia na taki kwadrat (m). */
  miastoM: 1000,
  /** Poza miastem: jedna na kwadrat 2 × 2 takie kratki. */
  pozaKratek: 2,
  /** Kratka jest miejska, gdy średnia CityMap.zabudowa (0..1) z całej kratki sięga tyle. */
  miastoOd: 0.3,
  /** Tylko drogi dla aut – nigdy ścieżki, szlaki, drogi polne i dojazdy. */
  drogi: ['major', 'medium', 'minor'],
  /** Pas przy krawędzi kratki zostaje pusty (część boku), żeby dwie wiaty nie stanęły obok siebie. */
  brzeg: 0.12,
  /** Od krawędzi jezdni do podłogi wiaty (m, w najbliższym rogu): kolejne próby. Dalej niż to wiata nie staje. */
  odJezdni: [1.5, 2.5, 4],
  /** Kara w losowaniu 0..1 za drogę, przy której dach zakryłby ladę (front w bok ekranu): wiata staje tak dopiero, gdy nie ma innej. */
  karaBokiem: 1,
  /** Góry: różnica wysokości (m) w promieniu 600 m, od której nie ma wypożyczalni. */
  goryMiastoM: 150, goryPozaM: 90,
  /** Tyle miejsc sprawdzamy dokładnie, zanim uznamy kratkę za pustą. */
  prob: 400,
  /** Najwyżej tyle ms planowania na klatkę gry. */
  msNaKlatke: 3,
};
const K = ROZSTAW.miastoM * M;
/** Na takim gruncie wiata nie staje (drzewa, groby, boisko, dekoracje placu). */
const ZLY_GRUNT = new Set(['forest', 'scrub', 'park', 'cemetery', 'wetland', 'rock', 'glacier', 'pitch', 'playground', 'plaza', 'parking', 'platform', 'allotments']);

const NIE_W_CENTRUM = new Set([...ZLY_GRUNT].filter((g) => g !== 'plaza' && g !== 'parking'));

/** Wokół wiaty, słupa i podjazdu nie rosną drzewa ani nie stoją latarnie, hydranty i ławki (px mapy). */
export const polanaWiaty=(s:Stacja):Polana=>({x:s.x,y:s.y,os:s.os,a:PA/2+20,b0:-PB/2-5,b1:Math.max(PB,s.jezdnia[0]+Math.abs(s.jezdnia[1])*PA)/2+2});

export type Stacja = Punkt & {
  id: string; zrodlo: string; miasto: boolean;
  /** Kierunek frontu wiaty jak kąty pojazdów (atan2(x, y); 0 = na południe). */
  kat: number;
  /** Obrót osi wiaty na mapie (radiany) i strona słupa z zegarem. */
  os: number; slup: 1 | -1;
  /** Krawędź jezdni przed frontem: v (px świata) na środku wiaty i jej spadek wzdłuż u. */
  jezdnia: [number, number];
  wariant: Wariant; z: [number, number];
};

/** Punkt wiaty (px świata: u wzdłuż, v do frontu) na mapie. */
export function naMapie(s: Pick<Stacja, 'x' | 'y' | 'os'>, u: number, v: number): Punkt {
  const c = Math.cos(s.os) / 2, d = Math.sin(s.os) / 2;
  return { x: s.x + u * c - v * d, y: s.y + u * d + v * c };
}
export const miejsceWiaty = (s: Stacja, co: keyof typeof MIEJSCA_WIATY) => {
  const [u, v] = MIEJSCA_WIATY[co];
  return naMapie(s, co === 'slup' ? u * s.slup : u, v);
};

/** Czy cała kratka to miasto: średnia zabudowa z siatki 6 × 6 punktów. */
export function* miejska(city: CityMap, q: Pick<Kratka, 'cx' | 'cy'>): Generator<void, boolean> {
  let suma = 0;
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
    suma += city.zabudowa((q.cx + (i + .5) / 6) * K, (q.cy + (j + .5) / 6) * K);
    yield;
  }
  return suma / 36 >= ROZSTAW.miastoOd;
}

/** Góry albo powyżej granicy lasu: wysokości z kafli terenu; bez danych (nizina, brak sieci) – nie. */
export function wGorach(city: CityMap, x: number, y: number, maks: number) {
  const t = city.terrain;
  if (!t) return false;
  if (t.zoneHeight(x, y) >= 0) return true;
  let lo = Infinity, hi = -Infinity;
  for (const r of [0, 300, 600]) for (let i = 0; i < (r ? 12 : 1); i++) {
    const a = (i / 12) * Math.PI * 2, h = t.heightAt(x + Math.cos(a) * r * M, y + Math.sin(a) * r * M);
    if (h < lo) lo = h;
    if (h > hi) hi = h;
  }
  return hi - lo > maks;
}

type Kandydat = Punkt & { th: number; w: number; pts: number[]; rura: number; score: number; zrodlo: string; z: [number, number] };

function latarnie(l: { id: number; width: number; pts: number[] }, near: (p: Punkt) => boolean, out: Punkt[]) {
  // Reserve lamp sockets before their decorative chunk is painted (MapRenderer.paintLamps).
  const skok=LATARNIE.coM*M, a=l.pts;
  let t=skok/2+(l.id%7)*M, strona=l.id%2?1:-1;
  for(let n=2;n<a.length;n+=2){
    const dx=a[n]-a[n-2],dy=a[n+1]-a[n-1],len=Math.hypot(dx,dy);
    if(len<.01) continue;
    for(;t<len;t+=skok){
      const d=(l.width/2+2*M)*strona;
      const p={x:a[n-2]+(dx*t-dy*d)/len,y:a[n-1]+(dy*t+dx*d)/len};
      if(near(p)) out.push(p);
      strona=-strona;
    }
    t-=len;
  }
}

/** Wiata w kratce 1 km albo undefined, gdy nie ma tu dla niej miejsca. */
function* wKratce(city: CityMap, q: Kratka, miasto: boolean): Generator<void, Stacja | undefined> {
  const x0=q.cx*K, y0=q.cy*K, m=ROZSTAW.brzeg*K;
  const box={x0:x0+m,y0:y0+m,x1:x0+K-m,y1:y0+K-m};
  const w=(p:Punkt)=>p.x>=box.x0&&p.x<box.x1&&p.y>=box.y0&&p.y<box.y1;
  const near=(p:Punkt)=>p.x>=x0&&p.x<=x0+K&&p.y>=y0&&p.y<=y0+K;
  const drzwi=city.places.filter(t=>near(t.door)), tablice=city.tablice.filter(near);
  // Prawdziwa wypożyczalnia rowerów z OSM albo dworzec obok wygrywa z losem.
  const cele=[...city.rentals.filter(near).map(p=>({...p,zrodlo:'bicycle_rental',o:2})),
    ...(miasto?drzwi.filter(p=>p.kind==='station').map(p=>({...p.door,zrodlo:'station',o:1})):[])];
  const kand:Kandydat[]=[], lampy:Punkt[]=[];
  for(const l of city.queryLines(box)){
    yield;
    if(LATARNIE.ulice.includes(l.kind)) latarnie(l,near,lampy);
    if(!ROZSTAW.drogi.includes(l.kind)||l.elevated||l.bridge) continue;
    const a=l.pts, szer=szerokoscJezdni(l), rura=DROGI_Z_RURA.includes(l.kind)?stronaRury(l.id):0;
    for(let n=2;n<a.length;n+=2){
      const dx=a[n]-a[n-2],dy=a[n+1]-a[n-1],len=Math.hypot(dx,dy);
      if(len<8*M) continue;
      const ile=Math.ceil(len/(24*M));
      for(let i=0;i<ile;i++){
        const f=(i+.5)/ile, p={x:a[n-2]+dx*f,y:a[n-1]+dy*f};
        if(!w(p)) continue;
        // Los z miejsca u właściciela kratki: ten sam na każdej mapie.
        const g=wlasciciel(city,p.x,p.y), z:[number,number]=[Math.round(g.x),Math.round(g.y)];
        let score=hash(z[0],z[1],991), zrodlo=l.kind;
        for(const c of cele) if(odleglosc(p,c)<70*M&&score>-c.o){ score-=c.o; zrodlo=c.zrodlo; }
        const widac=Math.abs(wnetrze(dy/len,-dx/len));
        if(widac<.7) score+=ROZSTAW.karaBokiem*(1.7-widac);
        kand.push({...p,th:Math.atan2(dy,dx),w:szer,pts:a,rura,score,zrodlo,z});
      }
    }
  }
  // Poza miastem najpierw przy domach (wieś, przysiółek), dopiero potem przy pustej drodze.
  if(!miasto) for(const c of kand){ yield; if(!city.buildingWithin(c.x,c.y,45*M)) c.score+=1; }
  kand.sort((a,b)=>a.score-b.score||a.z[0]-b.z[0]||a.z[1]-b.z[1]);
  // W ciasnym centrum, gdzie trawy brak, za drugim razem także plac albo parking.
  for(const grunt of miasto?[ZLY_GRUNT,NIE_W_CENTRUM]:[ZLY_GRUNT]) for(const c of kand.slice(0,ROZSTAW.prob)){
    yield;
    if(city.wChronionym(c.x,c.y)) continue;
    const s=postaw(city,c,drzwi,tablice,lampy,q,grunt);
    if(!s||city.wChronionym(s.x,s.y)||punktPamieci(city,s.x,s.y)) continue;
    if(wGorach(city,s.x,s.y,miasto?ROZSTAW.goryMiastoM:ROZSTAW.goryPozaM)) continue;
    return {...s,miasto};
  }
}

/** Ile wnętrza widać spod dachu, gdy front patrzy w (x, y): ściany i dach pochylają się w lewo w górę (SKOS). */
const wnetrze=(x:number,y:number)=>y+SKOS*x;
const KATY=[0,Math.atan(.5),-Math.atan(.5),Math.PI/4,-Math.PI/4];
/** Wiata stoi tuż przy jezdni, wzdłuż niej, frontem do niej (właściciel, 25.12.2026: „ma być przy drodze”). */
function postaw(city:CityMap,c:Kandydat,drzwi:{door:Punkt}[],tablice:Punkt[],lampy:Punkt[],q:Kratka,grunt:Set<string>):Omit<Stacja,'miasto'>|undefined {
  const cwierc=Math.PI/2, n0={x:-Math.sin(c.th),y:Math.cos(c.th)}, lepsza=wnetrze(-n0.x,-n0.y)>0?1:-1;
  // Najpierw strona, z której front patrzy ku dołowi ekranu; tyłem do ekranu wiata nie staje nigdy.
  const strony=(Math.abs(n0.y)<.3?[lepsza,-lepsza]:[-Math.sign(n0.y)]) as (1|-1)[];
  for(const odM of ROZSTAW.odJezdni) for(const strona of strony){
    // Rura parowa idzie poboczem: wiata stoi po drugiej stronie.
    if(c.rura===strona) continue;
    const n={x:n0.x*strona,y:n0.y*strona}, k0=Math.atan2(n.x,-n.y), mod=k0-cwierc*Math.round(k0/cwierc);
    const os=cwierc*Math.round(k0/cwierc)+KATY.reduce((a,b)=>Math.abs(b-mod)<Math.abs(a-mod)?b:a);
    if(Math.cos(os)<-.01) continue;
    const u={x:Math.cos(os),y:Math.sin(os)}, v={x:-u.y,y:u.x}, nu=n.x*u.x+n.y*u.y, nv=n.x*v.x+n.y*v.y;
    const od=c.w/2+odM*M+(Math.abs(nu)*(PA+16)+Math.abs(nv)*(PB+2))/2, x=c.x+n.x*od, y=c.y+n.y*od;
    // Słup po lewej: w tym rzucie pochyla się od wiaty i nie zasłania lady ani obsługi. Tylko przy wiacie bokiem,
    // gdzie lewy koniec chowa się za dachem, stoi na dolnym końcu.
    const slup:1|-1=os>.9?1:-1, s={x,y,os};
    if(!wolne(city,s,slup,grunt)) continue;
    // Droga naprawdę biegnie wzdłuż całego frontu (nie skręca i nie kończy się przed wiatą).
    if([-PA,0,PA].some(a=>{const p=naMapie(s,a,PB),d=distToPolyline(c.pts,p.x,p.y)-c.w/2;return d<0||d>9*M;})) continue;
    if(drzwi.some(t=>odleglosc(t.door,s)<38)||tablice.some(t=>odleglosc(t,s)<48)) continue;
    // Dalszy koniec wiaty i słup mają zapas od latarni.
    if(lampy.some(t=>{const dx=t.x-x,dy=t.y-y;return Math.abs(dx*u.x+dy*u.y)<PA/2+12&&Math.abs(dx*v.x+dy*v.y)<PB/2+8;})) continue;
    // Na szwie sektorów druga strona ma swoje kratki: ten sam pusty pas co przy krawędzi kratki.
    const m=ROZSTAW.brzeg*K;
    if([[-m,-m],[m,-m],[-m,m],[m,m]].some(([a,b])=>{const g=sektorW(city,x+a,y+b);return g&&g.id!==q.id;})) continue;
    // Przy skrzyżowaniu także sąsiednia jezdnia wraz z poboczem musi ominąć front wiaty.
    const front=[-PA,0,PA].map(a=>naMapie(s,a,PB));
    if(city.queryLines({x0:x-120,y0:y-120,x1:x+120,y1:y+120}).some(l=>
      l.pts!==c.pts && ROZSTAW.drogi.includes(l.kind) &&
      front.some(p=>distToPolyline(l.pts,p.x,p.y)<szerokoscJezdni(l)/2))) continue;
    const ll=city.toLatLon(x,y);
    const wariant=Number.isFinite(ll.lat)?wariantWypozyczalni(ll.lat,ll.lon,c.z[0],c.z[1]):WARIANTY[0];
    return {x,y,os,slup,kat:Math.atan2(v.x,v.y),wariant,z:c.z,zrodlo:c.zrodlo,id:'rental:'+kluczKratki(city,q,':'),
      jezdnia:[-2*(od-c.w/2)/nv,-nu/nv]};
  }
}

/** Cała podłoga, słup i pas do chodzenia przed frontem wolne od budynków, dróg, wody i złego gruntu. */
function wolne(city:CityMap,s:Pick<Stacja,'x'|'y'|'os'>,slup:number,grunt:Set<string>) {
  const punkt=(u:number,v:number,podloga:boolean)=>{
    const {x,y}=naMapie(s,u,v);
    // Dekoracje pola ustępują wiacie niezależnie od kolejności wczytania (dekoracje/plan.ts).
    if(!city.isFree(x,y,3,3,false,true)||!city.dlaPojazdu(x,y,0)) return false;
    if(!podloga) return true;
    return !city.roadAt(x,y)&&!city.areaOfKindAt(x,y,grunt)&&(city.terrain?.slopeAt(x,y)??0)<.25;
  };
  for(let u=-PA-4;u<=PA+4;u+=10.2) {
    for(const v of [-PB-3,-5,5,PB+1]) if(!punkt(u,v,true)) return false;
    if(!punkt(u,PB+12,false)) return false;
  }
  const [su,sv]=MIEJSCA_WIATY.slup;
  return punkt(su*slup,sv-4,true)&&punkt((su+9)*slup,sv-4,true)&&punkt(su*slup,sv+12,false);
}

/** Podłoga wiaty i słup zatrzymują chodzących (punkt stóp). */
export function wWiacie(s: Stacja, x: number, y: number) {
  const dx=x-s.x, dy=y-s.y;
  if(dx*dx+dy*dy>1200) return false;
  const c=Math.cos(s.os), d=Math.sin(s.os), u=2*(dx*c+dy*d), v=2*(dy*c-dx*d);
  return (Math.abs(u)<PA+3&&v>-PB-2&&v<PB+3)||(Math.abs(u-MIEJSCA_WIATY.slup[0]*s.slup)<8&&Math.abs(v-MIEJSCA_WIATY.slup[1])<4);
}

// Jedna kratka naraz, po kawałku na klatkę. Nowe kafle tylko dokładają wiaty, nigdy nie przesuwają stojących.
export class Stacje {
  readonly lista:Stacja[]=[];
  private miasta=new Map<string,boolean>();
  private gotowe=new Set<string>();
  private nast=0;
  private praca?:Generator<void,void>;
  krok(city:CityMap,p:Punkt,now:number) {
    if(city.loch) return;
    if(!this.praca){
      if(now<this.nast) return;
      this.nast=now+120;
      this.praca=this.wybierz(city,p);
    }
    const koniec=performance.now()+ROZSTAW.msNaKlatke;
    while(performance.now()<koniec) if(this.praca.next().done){this.praca=undefined;return;}
  }
  private dodaj(city:CityMap,s:Stacja){
    this.lista.push(s);
    city.dodajPolane?.(s.id,polanaWiaty(s));
  }
  private *wybierz(city:CityMap,p:Punkt):Generator<void,void> {
    const D=ROZSTAW.pozaKratek, r=.75*K;
    for(const blok of kratki(city,K*D,p.x-r,p.y-r,p.x+r,p.y+r)){
      const id=kluczKratki(city,blok,':');
      if(this.gotowe.has(id)) continue;
      const pod:Kratka[]=[];
      for(let i=0;i<D;i++) for(let j=0;j<D;j++) pod.push({cx:blok.cx*D+i,cy:blok.cy*D+j,id:blok.id,kx:blok.kx*D+i,ky:blok.ky*D+j});
      let czeka=false, miasto=false;
      for(const q of pod){
        const kl=kluczKratki(city,q,':');
        let m=this.miasta.get(kl);
        if(m===undefined){
          if(!city.ready({x0:q.cx*K-26,y0:q.cy*K-26,x1:(q.cx+1)*K+26,y1:(q.cy+1)*K+26})){czeka=true;continue;}
          m=yield* miejska(city,q);
          const s=m?yield* wKratce(city,q,true):undefined;
          this.miasta.set(kl,m);
          if(s) this.dodaj(city,s);
        }
        miasto||=m;
      }
      if(czeka) continue;
      this.gotowe.add(id);
      if(miasto) continue;
      // Ani jednej miejskiej kratki: jedna wiata na cały blok, kolejność kratek z losu.
      pod.sort((a,b)=>hash(a.kx,a.ky,995)-hash(b.kx,b.ky,995));
      for(const q of pod){const s=yield* wKratce(city,q,false);if(s){this.dodaj(city,s);break;}}
    }
  }
}
