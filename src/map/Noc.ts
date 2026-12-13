import Phaser from 'phaser';
import type { CityMap } from './CityMap';
import type { MapRenderer } from './MapRenderer';
import { GEN_DOTS as G } from './ziemia09';
import { MGLA } from '../content/mgla';
import { lampaBonus } from '../inventory';

// Makieta ma 122 piksele grafiki promienia. Miejsce na przyszłe premie talizmanów.
export function zasiegLampy(bonus = 0) { return 122 / G * 0.9 * (1 + bonus); }
const TAU = Math.PI * 2, N = 720;
const C = Float32Array.from({ length: N }, (_, i) => Math.cos(i * TAU / N));
const S = Float32Array.from({ length: N }, (_, i) => Math.sin(i * TAU / N));
type Context = CanvasRenderingContext2D;

function blask(g: Context, x: number, y: number, r: number, color: string, a: number, h = 1) {
  g.save();
  g.translate(x, y); g.scale(1, h);
  const c = g.createRadialGradient(0, 0, 0, 0, 0, r);
  c.addColorStop(0, 'rgba(' + color + ',' + a + ')');
  c.addColorStop(0.42, 'rgba(' + color + ',' + a * 0.53 + ')');
  c.addColorStop(1, 'rgba(' + color + ',0)');
  g.fillStyle = c;
  g.fillRect(-r, -r, 2 * r, 2 * r);
  g.restore();
}

/** Niezależny od odkrywania mapy wielokąt światła. Tylko krawędzie pobliskich domów i stojące drzewa. */
export function promienie(d: Float32Array, city: CityMap, mapa: MapRenderer, x: number, y: number, r: number) {
  d.fill(r);
  for (const b of city.query({ x0: x-r, y0: y-r, x1: x+r, y1: y+r }).buildings) {
    for (const ring of b.rings) {
      for (let j = ring.length - 2, k = 0; k < ring.length; j = k, k += 2) {
        const ax = ring[j]-x, ay = ring[j+1]-y, bx = ring[k]-x, by = ring[k+1]-y;
        if (Math.min(ax,bx)>r || Math.max(ax,bx)<-r || Math.min(ay,by)>r || Math.max(ay,by)<-r) continue;
        const vx = bx-ax, vy = by-ay, cross = ax*vy-ay*vx;
        const start = Math.atan2(ay,ax)*N/TAU;
        const end = start + Math.atan2(cross, ax*bx+ay*by)*N/TAU;
        for (let t = Math.ceil(Math.min(start,end)); t <= Math.max(start,end); t++) {
          const i = (t + N) % N, den = C[i]*vy - S[i]*vx;
          if (!den) continue;
          const hit = cross/den;
          // Pierwsze piksele elewacji łapią światło.
          if (hit > 0) d[i] = Math.min(d[i], hit + 2);
        }
      }
    }
  }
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
  private lastSide = 0;
  private static id = 0;
  constructor(private scene: Phaser.Scene, private city: CityMap, private mapa: MapRenderer) {}

  update(now: number, cam: Phaser.Cameras.Scene2D.Camera, hero: { x:number; y:number; facing:{x:number} }, dark: number) {
    if (dark < 0.002 || this.city.loch) { this.img?.setVisible(false); return; }
    const v = cam.worldView;
    if (!v.width || !v.height) return;
    const x = Math.round(hero.x*G)/G, y = Math.round(hero.y*G)/G;
    const side = hero.facing.x < -0.1 ? -1 : 1;
    const scale = Math.min(G, 1050/(v.width+48), 850/(v.height+48));
    const w = Math.ceil((v.width+48)*scale), h = Math.ceil((v.height+48)*scale);
    if (!this.tex || !this.img) {
      const tex = this.tex = this.scene.textures.createCanvas('noc-' + Noc.id++, w, h)!;
      this.img = this.scene.add.image(0,0,tex.key).setDepth(999_900).setOrigin(0);
      this.scene.events.once('shutdown', () => { this.img?.destroy(); this.scene.textures.remove(tex); });
    }
    const im = this.img, tex = this.tex;
    const still = x === this.lastX && y === this.lastY && side === this.lastSide;
    const fits = im.visible && tex.width === w && tex.height === h &&
      v.x >= im.x+5 && v.y >= im.y+5 && v.right <= im.x+im.displayWidth-5 && v.bottom <= im.y+im.displayHeight-5;
    if (fits && dark === this.lastDark && now - this.lastDraw < (still ? 245 : 32)) return;
    this.lastX = x; this.lastY = y; this.lastSide = side; this.lastDark = dark;
    this.lastDraw = now;
    const ox = Math.floor(v.x-24), oy = Math.floor(v.y-24);
    if (tex.width !== w || tex.height !== h) tex.setSize(w,h);
    im.setPosition(ox,oy).setScale(1/scale).setVisible(true).setAlpha(dark);
    const g = tex.getContext();
    g.setTransform(1,0,0,1,0,0);
    g.globalCompositeOperation = 'copy';
    g.fillStyle = 'rgba(5,12,34,' + MGLA.nocCiemnosc + ')';
    g.fillRect(0,0,w,h);
    g.setTransform(scale,0,0,scale,-ox*scale,-oy*scale);
    const near = (a:number,b:number) => a > ox-38 && b > oy-38 && a < ox+w/scale+38 && b < oy+h/scale+64;
    const lamps = [...this.mapa.latarnie()].filter(q => near(q.x,q.y));
    const windows = [...this.mapa.okna()].filter(q => near(q.x/G,q.y/G));
    g.globalCompositeOperation = 'destination-out';
    for (const l of lamps) {
      blask(g,l.x,l.y,32,'0,0,0',0.71,0.66);
      blask(g,l.szczytX,l.szczyt,19,'0,0,0',0.72);
    }
    for (const q of windows) blask(g,q.x/G,q.y/G,12,'0,0,0',0.48);
    const r = zasiegLampy(lampaBonus());
    promienie(this.d,this.city,this.mapa,x,y,r);
    g.save();
    g.beginPath();
    for (let i=0;i<N;i++) g.lineTo(x+C[i]*this.d[i],y+S[i]*this.d[i]);
    g.closePath(); g.clip();
    blask(g,x,y,r,'0,0,0',1);
    blask(g,x,y,r*0.52,'0,0,0',0.72);
    g.globalCompositeOperation = 'source-over';
    blask(g,x,y,r,'255,162,69',0.17);
    g.restore();
    g.globalCompositeOperation = 'source-over';
    for (const q of windows) {
      const a = q.x/G, b = q.y/G;
      if (q.parter) blask(g,a+2,b+8,12,'245,133,40',0.15,0.5);
      blask(g,a,b,13,'251,131,39',0.4);
      blask(g,a,b,6,'255,198,75',0.5);
      for (let i=0;i<q.szklo.length;i+=2) {
        g.fillStyle = q.szklo[i+1] < q.y ? '#ffce69' : '#fff3b1';
        g.fillRect(q.szklo[i]/G,q.szklo[i+1]/G,1/G,1/G);
      }
    }
    for (const { x:a, y:b, szczytX, szczyt } of lamps) {
      const f = 0.95 + 0.05*Math.sin(now*0.004+a);
      blask(g,a,b,34,'255,147,44',0.3*f,0.65);
      blask(g,szczytX,szczyt,19,'255,136,35',0.58*f);
      blask(g,szczytX,szczyt,8,'255,184,70',0.86);
      blask(g,szczytX,szczyt,4,'255,236,163',1);
      g.fillStyle='#fff9d1'; g.fillRect(szczytX-1,szczyt-1.5,2,3);
    }
    // Twarz i sylwetka zachowują własne barwy nawet w zasięgu kilku latarni.
    g.globalCompositeOperation = 'destination-out';
    blask(g,x,y-1,10,'0,0,0',0.95,1.3);
    g.globalCompositeOperation = 'source-over';
    // Mała mosiężna lampa przy dłoni, widoczna również gdy kamera jest oddalona.
    const a = x+side*5, b = y+1;
    blask(g,a,b,8,'255,174,55',0.48);
    g.fillStyle='#4b2a1c'; g.fillRect(a-1.75,b-2.5,3.5,5); g.fillRect(a-1,b-3.5,2,1);
    g.fillStyle='#ffae3d'; g.fillRect(a-1.25,b-1.75,2.5,3.5);
    g.fillStyle='#fff7bd'; g.fillRect(a-0.75,b-1.25,1.5,2.5);
    // Ta sama krótka, bursztynowa faza co w makiecie. Znika przy pełnej nocy.
    if (dark < 1) {
      g.fillStyle = 'rgba(183,66,34,' + (0.32*(1-dark)) + ')';
      g.fillRect(ox,oy,w/scale,h/scale);
    }
    tex.refresh();
  }
}
