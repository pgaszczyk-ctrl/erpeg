import Phaser from 'phaser';
import type { CityMap } from './CityMap';
import type { Latarnia, MapRenderer } from './MapRenderer';
import { rotate } from './obrot';
import { GEN_DOTS as G } from './ziemia09';
import { MGLA } from '../content/mgla';
import { lampaBonus } from '../inventory';

// Połowa dawnego promienia. Premia z założonych talizmanów dotyczy tylko bohatera.
export function zasiegLampy(bonus = 0) { return 61 / G * 0.9 * (1 + bonus); }
const TAU = Math.PI * 2, N = 720;
const C = Float32Array.from({ length: N }, (_, i) => Math.cos(i * TAU / N));
const S = Float32Array.from({ length: N }, (_, i) => Math.sin(i * TAU / N));
type Context = CanvasRenderingContext2D;

// Stały zestaw barw. Maska i plamy są w przestrzeni świata, HUD pozostaje nad nimi.
const plamy = new Map<string, HTMLCanvasElement>();
function blask(g: Context, x: number, y: number, r: number, color: string, a: number, h = 1) {
  let stamp = plamy.get(color);
  if (!stamp) {
    stamp = document.createElement('canvas');
    stamp.width = stamp.height = 128;
    const ctx = stamp.getContext('2d')!;
    const c = ctx.createRadialGradient(64,64,0,64,64,64);
    for (const [t, alpha] of [[0,1],[.18,.9],[.42,.54],[.7,.16],[.88,.026],[1,0]]) {
      c.addColorStop(t, `rgba(${color},${alpha})`);
    }
    ctx.fillStyle = c;
    ctx.fillRect(0,0,128,128);
    plamy.set(color,stamp);
  }
  g.globalAlpha = Math.min(1,a);
  g.drawImage(stamp,x-r,y-r*h,2*r,2*r*h);
  g.globalAlpha = 1;
}

// Jeden układ promieni dla bohatera i rzadsza próbka dla nieruchomych latarni.
function sciany(d: Float32Array, city: CityMap, x: number, y: number, r: number, brzeg: number) {
  const count = d.length, step = N / count;
  d.fill(r);
  for (const b of city.buildingsIn({ x0: x-r, y0: y-r, x1: x+r, y1: y+r })) {
    for (const ring of b.rings) {
      for (let j = ring.length - 2, k = 0; k < ring.length; j = k, k += 2) {
        const ax = ring[j]-x, ay = ring[j+1]-y, bx = ring[k]-x, by = ring[k+1]-y;
        if (Math.min(ax,bx)>r || Math.max(ax,bx)<-r || Math.min(ay,by)>r || Math.max(ay,by)<-r) continue;
        const vx = bx-ax, vy = by-ay, cross = ax*vy-ay*vx;
        const start = Math.atan2(ay,ax)*count/TAU;
        const end = start + Math.atan2(cross, ax*bx+ay*by)*count/TAU;
        for (let t = Math.ceil(Math.min(start,end)); t <= Math.max(start,end); t++) {
          const i = (t + count) % count, den = C[i*step]*vy - S[i*step]*vx;
          if (!den) continue;
          const hit = cross/den;
          // Pierwsze piksele elewacji łapią światło.
          if (hit > 0) d[i] = Math.min(d[i], hit + brzeg);
        }
      }
    }
  }
}

/** Niezależny od odkrywania mapy wielokąt światła bohatera. */
export function promienie(d: Float32Array, city: CityMap, mapa: MapRenderer, x: number, y: number, r: number) {
  sciany(d,city,x,y,r,2);
  for (const { t } of mapa.korony.blisko(x, y, r)) {
    if (t.g.startsWith('krzak')) continue;
    const dx = t.x/G-x, dy = t.y/G-y, dist = Math.hypot(dx, dy);
    const trunk = Math.min(3.8, 1.65 + t.w * 0.3);
    if (dist <= trunk) continue;
    const mid = Math.atan2(dy,dx)*N/TAU, arc = Math.asin(trunk/dist)*N/TAU;
    for (let k = Math.ceil(mid-arc); k <= Math.floor(mid+arc); k++) {
      const i = (k+N)%N;
      d[i] = Math.min(d[i], dist + 0.7);
    }
  }
}

// Jasność zależy od położenia oprawy, nigdy od zegara ani kolejności ładowania.
function moc(x:number,y:number) {
  const seed = Math.imul(Math.round(x*G),73856093) ^ Math.imul(Math.round(y*G),19349663);
  return .75 + (seed & 255) / 1020;
}

// Wysokie.pokaz trzyma oryginalne piksele pod prześwitem bohatera.
// Czytamy gotową tablicę, bez pobierania danych z GPU. Budynki za słupem go nie zasłaniają.
function zasloniete(domy: Phaser.GameObjects.Image[], x: number, y: number, depth: number) {
  for (const im of domy) {
    if (im.depth <= depth) continue;
    const i = Math.floor((x-im.x)*G), j = Math.floor((y-im.y)*G);
    const t = im.texture as Phaser.Textures.CanvasTexture;
    if (i>=0 && j>=0 && i<t.width && j<t.height && t.pixels && (t.pixels[j*t.width+i]>>>24)>128) return true;
  }
  return false;
}

type Plama = { path: Path2D | null; buildings: number; used: number };
const BRUK = 29;
/** Jedna maska pod mgłą i interfejsem. Przezroczystość przywraca szczegóły ziemi pod światłem.
 * Rysowanie w pikselach świata, z marginesem na ruch kamery między odświeżeniami. */
export class Noc {
  private tex?: Phaser.Textures.CanvasTexture;
  private img?: Phaser.GameObjects.Image;
  private d = new Float32Array(N);
  private lastDraw = -Infinity;
  private lastX = NaN;
  private lastY = NaN;
  private lastDark = -1;
  private lastOpacity = -1;
  private lastRadius = 0;
  private fireLit = false;
  private embers?: { x:number; y:number; intensity:number; at:number };
  private static id = 0;
  /** Wypożyczalnie (pojazdy/widok.ts): światła pod dachem i dachy, które zasłaniają okna domów stojących za nimi. */
  wiaty?: { swiatla(): { x: number; y: number; r: number }[]; zaslania(x: number, y: number, q: number): number | undefined };
  /** Latarnie przy wejściach do jaskiń, świecące kryształy, lampiony i oczka wodne (px mapy na ekranie). */
  swiatla: { x: number; y: number; zimne: boolean }[] = [];
  constructor(private scene: Phaser.Scene, private city: CityMap, private mapa: MapRenderer) {}

  private quarter = -1;
  private scale = 0;
  private w = 0;
  private h = 0;
  private pools = new Map<string, Plama>();
  private drawId = 0;
  private rays = new Float32Array(120);

  private bruk(g: Context, l: Latarnia, q: number, domy: Phaser.GameObjects.Image[]) {
    const {x,y} = l;
    const key = x + ',' + y;
    let pool = this.pools.get(key);
    if (pool?.used === this.drawId) return false;
    const buildings = this.city.buildings.length;
    if (!pool || pool.buildings !== buildings) {
      const d = this.rays;
      sciany(d,this.city,x,y,BRUK,0);
      let path = null;
      if (d.some(v => v < BRUK)) {
        path = new Path2D();
        const step = N/d.length;
        for (let i=0;i<d.length;i++) path.lineTo(x+C[i*step]*d[i],y+S[i*step]*d[i]);
        path.closePath();
      }
      pool = {path,buildings,used:this.drawId};
      this.pools.set(key,pool);
    }
    pool.used = this.drawId;
    const depth = rotate(x,y,q).y;
    const klosz = !zasloniete(domy,l.szczytX,l.szczyt,depth);
    if (zasloniete(domy,x,y-1,depth)) return klosz;
    const strength = moc(x,y);
    g.save();
    if (pool.path) g.clip(pool.path);
    g.translate(x,y);
    g.rotate(-q*Math.PI/2);
    g.globalCompositeOperation = 'destination-out';
    blask(g,0,0,BRUK,'0,0,0',.69*strength,.71);
    g.globalCompositeOperation = 'source-over';
    blask(g,0,0,BRUK,'255,150,62',.23*strength,.71);
    blask(g,0,-1,15,'255,194,109',.13*strength,.62);
    blask(g,0,-.8,6,'31,17,36',.63,.43);
    g.restore();
    return klosz;
  }

  update(now: number, cam: Phaser.Cameras.Scene2D.Camera, hero: { x:number; y:number }, dark: number, fire?: {x:number; y:number; intensity:number}) {
    if (dark < 0.002 || this.city.loch) {
      this.img?.setVisible(false);
      this.embers = undefined;
      this.pools.clear();
      return;
    }
    // Po przerwaniu biwaku wygaszaj tylko poświatę na ziemi w tej samej scenie.
    if (fire) this.embers = {...fire,at:now};
    else if (this.embers) {
      const t = (now-this.embers.at)/320;
      if (t >= 0 && t < 1) fire = {...this.embers,intensity:this.embers.intensity*(1-t)};
      else this.embers = undefined;
    }
    const v = cam.worldView;
    if (!v.width || !v.height) { this.img?.setVisible(false); return; }
    const q = (cam as typeof cam & {quarter?:number}).quarter ?? 0;
    const x = Math.round(hero.x*G)/G, y = Math.round(hero.y*G)/G;
    const r = zasiegLampy(lampaBonus());
    // worldView pochodzi z ostatniego preRender. Uwzględnij nowy zoom od pierwszej klatki.
    const vw = q&1 ? cam.height/cam.zoomY : cam.width/cam.zoomX;
    const vh = q&1 ? cam.width/cam.zoomX : cam.height/cam.zoomY;
    const scale = Math.min(G, 1050/(vw+48), 850/(vh+48));
    const w = Math.ceil((vw+48)*scale), h = Math.ceil((vh+48)*scale);
    if (!this.tex || !this.img) {
      const tex = this.tex = this.scene.textures.createCanvas('noc-' + Noc.id++, w, h)!;
      this.img = this.scene.add.image(0,0,tex.key).setDepth(999_900).setOrigin(0);
      this.scene.events.once('shutdown', () => { this.img?.destroy(); this.scene.textures.remove(tex); });
    }
    const im = this.img, tex = this.tex;
    const still = x === this.lastX && y === this.lastY;
    const fits = im.visible && this.quarter===q && this.w===w && this.h===h && this.scale===scale &&
      v.x >= im.x+5 && v.y >= im.y+5 && v.right <= im.x+w/scale-5 && v.bottom <= im.y+h/scale-5;
    if (fits && this.lastOpacity === MGLA.nocCiemnosc && !!fire === this.fireLit && r === this.lastRadius && dark === this.lastDark && now - this.lastDraw < (fire ? 65 : still ? 245 : 32)) return;
    this.lastOpacity = MGLA.nocCiemnosc;
    this.fireLit = !!fire;
    this.lastX = x; this.lastY = y; this.lastRadius = r; this.lastDark = dark;
    this.lastDraw = now;
    this.drawId++;
    // Lista kamery jest z ostatniej klatki. Przy obrocie lub zmianie wielkości
    // od razu uwzględnij nowo widoczne elewacje, zanim Phaser przebuduje listę.
    const objects = this.quarter===q && this.w===w && this.h===h ? cam.renderList : this.scene.children.list;
    const domy = objects.filter((o): o is Phaser.GameObjects.Image => {
      const im = o as Phaser.GameObjects.Image;
      return im.visible && im.texture?.key?.startsWith('bud09-') &&
        im.x < v.centerX+vw/2+40 && im.y < v.centerY+vh/2+40 &&
        im.x+im.displayWidth > v.centerX-vw/2-40 && im.y+im.displayHeight > v.centerY-vh/2-40;
    });
    this.quarter=q; this.w=w; this.h=h; this.scale=scale;
    const ox = Math.floor(v.centerX-vw/2-24), oy = Math.floor(v.centerY-vh/2-24);
    // Zachowaj pojemność przy przybliżaniu. Operacja copy zeruje niewykorzystane piksele.
    if (tex.width<w || tex.height<h) {
      tex.setSize(Math.max(tex.width,w),Math.max(tex.height,h));
      im.setSizeToFrame();
    }
    // Barwa przechodzi przez błękit tylko w półmroku, krańce cyklu pozostają bez zmian.
    const blue = 4*dark*(1-dark);
    im.setPosition(ox,oy).setScale(1/scale).setVisible(true).setAlpha(dark + .1*blue);
    const g = tex.getContext();
    g.setTransform(1,0,0,1,0,0);
    g.globalCompositeOperation = 'copy';
    g.fillStyle = `rgba(5,${Math.round(12+12*blue)},${Math.round(34+43*blue)},${MGLA.nocCiemnosc})`;
    g.fillRect(0,0,w,h);
    g.setTransform(scale,0,0,scale,-ox*scale,-oy*scale);
    const near = (a:number,b:number,pad:number) => a>ox-pad && b>oy-pad && a<ox+w/scale+pad && b<oy+h/scale+pad;
    const lamps: Latarnia[] = [];
    for (const l of this.mapa.latarnie()) {
      if (!near(l.x,l.y,40)) continue;
      if (this.bruk(g,l,q,domy)) lamps.push(l);
    }
    for (const [key,pool] of this.pools) if (pool.used !== this.drawId) this.pools.delete(key);
    g.globalCompositeOperation = 'destination-out';
    if (fire) {
      blask(g,fire.x,fire.y,24,'0,0,0',fire.intensity,.82);
      g.globalCompositeOperation = 'source-over';
      blask(g,fire.x,fire.y,21,'255,127,33',.32*fire.intensity,.82);
      g.globalCompositeOperation = 'destination-out';
    }
    for (const l of this.wiaty?.swiatla() ?? []) if (near(l.x,l.y,l.r)) {
      g.save();
      g.translate(l.x,l.y);
      g.rotate(-q*Math.PI/2);
      blask(g,0,0,l.r,'0,0,0',.62,.8);
      g.globalCompositeOperation = 'source-over';
      blask(g,0,0,l.r,'255,158,70',.2,.8);
      g.restore();
    }
    for (const s of this.swiatla) if (near(s.x,s.y,20)) blask(g,s.x,s.y+3,s.zimne?19:17,'0,0,0',.74);
    g.globalCompositeOperation = 'source-over';
    for (const s of this.swiatla) if (near(s.x,s.y,20)) blask(g,s.x,s.y+2,s.zimne?17:14,s.zimne?'92,214,235':'255,160,66',.24);
    g.globalCompositeOperation = 'destination-out';
    promienie(this.d,this.city,this.mapa,x,y,r);
    g.save();
    g.beginPath();
    for (let i=0;i<N;i++) g.lineTo(x+C[i]*this.d[i],y+S[i]*this.d[i]);
    g.closePath(); g.clip();
    blask(g,x,y,r,'0,0,0',1);
    blask(g,x,y,r*0.52,'0,0,0',0.72);
    g.globalCompositeOperation = 'source-over';
    blask(g,x,y,r,'255,162,69',0.14);
    g.restore();
    g.globalCompositeOperation = 'source-over';
    // Tylko odsłonięte szybki wskazane przez generator. Bez drugiej lampy pod oknem.
    for (const window of this.mapa.okna()) {
      const a = window.x/G, b = window.y/G;
      if (!near(a,b,9)) continue;
      const dach = this.wiaty?.zaslania(a,b,q);
      if (dach !== undefined && !zasloniete(domy,a,b,dach)) continue;
      const f = moc(a,b);
      blask(g,a,b,window.parter?8:6,'255,148,52',.34*f);
      g.globalAlpha = f;
      g.fillStyle = window.parter ? '#ffd37a' : '#f7af5f';
      for (let i=0;i<window.szklo.length;i+=2) {
        g.fillRect(window.szklo[i]/G,window.szklo[i+1]/G,1/G,1/G);
      }
      g.globalAlpha = 1;
    }
    for (const l of lamps) {
      const f = moc(l.x,l.y);
      g.save();
      g.translate(l.szczytX,l.szczyt);
      g.rotate(-q*Math.PI/2);
      blask(g,0,0,14,'255,153,52',.42*f);
      blask(g,0,0,7,'255,181,64',.68*f);
      blask(g,0,0,3.8,'255,211,91',.87*f);
      g.fillStyle='#ffdf79'; g.fillRect(-1,-1.5,2,3);
      g.fillStyle='#fff0a0'; g.fillRect(-.5,-1,1,2);
      g.restore();
    }
    // Zostaw kolory włosów i stroju także po ćwierćobrocie kamery.
    g.save();
    g.globalCompositeOperation = 'destination-out';
    g.translate(x,y);
    g.rotate(-q*Math.PI/2);
    blask(g,0,-5,12,'0,0,0',1,1.48);
    blask(g,0,-8,9,'0,0,0',.96,1.2);
    g.restore();
    tex.refresh();
  }
}
