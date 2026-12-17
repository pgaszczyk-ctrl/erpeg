import { rotate } from './obrot';
import type { Rzezba } from './Rzezba';
import Phaser from 'phaser';
import { ziemiaWTle, przygotujRysunkiUpraw, type ObrazBudynku } from './Podloze09';
import { GEN_DOTS, barwyBryly, przesuniecieDachu, type Budynek09 } from './ziemia09';
import type { WielkoscMiasta } from '../gen';
import { PRZESWIT_BUDYNKU, POZIOMY } from '../content/budynki';
import { SKALA_POSTACI } from '../skala';
import type { Korony } from './Korony';

// Wysokie budynki (od POZIOMY.osobnoOd poziomów gry, wygląd 09): nie w kawałku mapy, tylko osobne obrazki sortowane
// z postaciami po linii podstawy południowej ściany. Gdy bohater stoi za takim budynkiem, budynek dostaje prześwit –
// wariant E wybrany przez właściciela 6.10.2026: duże wycięcie wokół postaci, w środku budynek prawie znika, kontur zostaje.

/** Kolor obrysu generatora #1e1a24 zapisany jak piksel w ImageData (ABGR, bez alfy). */
const OBRYS = 0x241a1e;
/** Rozmiary z makiety (bohaterka 48 px) przeliczone na ludzika w grze. */
const K = (56 * 0.36 * SKALA_POSTACI * GEN_DOTS) / POZIOMY.wzorBohatera;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

interface Projection {
  normal: ObrazBudynku;
  lift: number;
  pending?: boolean;
  ready?: {lift:number; g:ObrazBudynku};
  failed?: boolean;
}

interface Wysoki {
  projection?: Projection;
  b: Budynek09;
  bounds:{x0:number;y0:number;x1:number;y1:number};
  next?:{q:number;g:ObrazBudynku};
  warming?:{q:number;b:Budynek09;noc:boolean;promise:Promise<ObrazBudynku>};
  ticket?:number;
  noc: boolean;
  /** Kawałki mapy, które go trzymają (obiekty Chunk z MapRenderer). */
  refs: Set<object>;
  /** Liczy się (pierwszy raz albo po zmianie dnia i nocy). */
  czeka: boolean;
  error?: Error;
  im?: Phaser.GameObjects.Image;
  tex?: Phaser.Textures.CanvasTexture;
  /** Piksele bez prześwitu (ABGR). */
  orig?: Uint32Array;
  x0: number;
  y0: number;
  w: number;
  h: number;
  /** Linia podstawy (px generatora): najdalej na południe wysunięty punkt obrysu. */
  dol: number;
  /** Obszar obrazu zmieniony przez prześwit [x0, y0, x1, y1) i znak położenia postaci. */
  wyciete?: [number, number, number, number];
  znak?: string;
  para: Phaser.GameObjects.Image[];
  miasto: WielkoscMiasta;
  okna?: ObrazBudynku['okna'];
  wyrzuty?: ObrazBudynku['wyrzuty'];
}

// Project the real footprint and courtyards immediately on a cold turn.
// Fine facade detail always comes from the full renderer in a worker.
function bryla(b:Budynek09):ObrazBudynku {
  const q=b.widok??0, tilt=przesuniecieDachu(b.h), d=rotate(tilt.x,tilt.y,-q);
  const xs=b.r.filter((_,i)=>!(i&1)), ys=b.r.filter((_,i)=>i&1);
  const x0=Math.floor(Math.min(...xs)+Math.min(0,d.x))-2;
  const y0=Math.floor(Math.min(...ys)+Math.min(0,d.y))-2;
  const obraz=document.createElement('canvas');
  obraz.width=Math.ceil(Math.max(...xs)+Math.max(0,d.x))-x0+2;
  obraz.height=Math.ceil(Math.max(...ys)+Math.max(0,d.y))-y0+2;
  const c=obraz.getContext('2d',{willReadFrequently:true})!;
  const colors=barwyBryly(b), roof=new Path2D();
  c.translate(-x0,-y0);
  c.strokeStyle='#1e1a24';
  c.lineJoin='round';
  for(const r of [b.r,...b.dziury]){
    if(r.length<6)continue;
    roof.moveTo(r[0]+d.x,r[1]+d.y);
    for(let i=0;i<r.length;i+=2){
      const j=(i+2)%r.length, x=r[i], y=r[i+1], u=r[j], v=r[j+1];
      roof.lineTo(u+d.x,v+d.y);
      const side=rotate(u-x,v-y,q);
      c.fillStyle=Math.abs(side.y)>Math.abs(side.x)?colors.shade:colors.wall;
      c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineTo(u+d.x,v+d.y);c.lineTo(x+d.x,y+d.y);
      c.closePath();c.fill();c.stroke();
    }
    roof.closePath();
  }
  c.fillStyle=colors.roof;c.fill(roof,'evenodd');c.stroke(roof);
  return {obraz,x0,y0,okna:[],wyrzuty:[]};
}

let licznik = 0;

/** Tall-building pictures kept over a dungeon visit (like MapRenderer's ZAPAS): one surface map, used once. */
let ZAPAS_BUD: { mapa: string; m: Map<number, { b: Budynek09; noc: boolean; g: ObrazBudynku }> } | null = null;
const teSameWieze = (a: Budynek09, b: Budynek09) => a.wieze === b.wieze ||
  (a.wieze?.length === b.wieze?.length && a.wieze!.every(({x,y,r}, i) => {
    const t = b.wieze![i];
    return t.x === x && t.y === y && t.r === r;
  }));
const tenSam = (a: Budynek09, b: Budynek09) => teSameWieze(a,b) && a.widok === b.widok && a.forma === b.forma && a.swiatynia === b.swiatynia && a.snieg === b.snieg && a.szron === b.szron && a.h === b.h && a.r.length === b.r.length;

export class Wysokie {
  *okna() {
    for (const w of this.wszystkie.values()) if (w.im?.visible && w.okna) {
      for (const q of w.okna) {
        if (w.wyciete) {
          const [a,b,c,d] = w.wyciete, x = q.x - w.x0, y = q.y - w.y0;
          if (x >= a && x < c && y >= b && y < d) continue;
        }
        yield q;
      }
    }
  }
  private wszystkie = new Map<number, Wysoki>();
  private direction=0;
  private running=0;

  private blisko(w:Wysoki,v:Phaser.Geom.Rectangle,margin:number,swap=false){
    const b=w.bounds;
    const dx=(swap?v.height:v.width)/2+margin,dy=(swap?v.width:v.height)/2+margin;
    return b.x1>=v.centerX-dx && b.x0<=v.centerX+dx && b.y1>=v.centerY-dy && b.y0<=v.centerY+dy;
  }

  private dol(b:Budynek09) {
    let edge=-Infinity;
    for(let i=0;i<b.r.length;i+=2)edge=Math.max(edge,rotate(b.r[i],b.r[i+1],b.widok??0).y);
    return edge;
  }

  // At most four speculative jobs. Keep only the next facade near the rotated viewport.
  private przygotuj(w:Wysoki) {
    if(w.next || w.warming || this.running>=4)return;
    const q=(this.direction+1)&3,b=w.b,noc=w.noc;
    this.running++;
    const promise=ziemiaWTle().budynek({...b,widok:q},noc,w.miasto);
    w.warming={q,b,noc,promise};
    void promise.then(g=>{
      if(w.b===b && noc===w.noc && w.refs.size)w.next={q,g};
    }).catch(()=>{/* Recompute on demand. */}).finally(()=>{
      w.warming=undefined;this.running--;
    });
  }

  obroc(q:number,v:Phaser.Geom.Rectangle){
    this.direction=q;
    for(const [id,w] of this.wszystkie){
      if(w.b.widok===undefined)continue;
      w.ticket=(w.ticket??0)+1;
      w.czeka=false;w.error=undefined;
      const job=w.warming;
      const pending=job?.q===q && job.b===w.b && job.noc===w.noc ? job.promise : undefined;
      w.b={...w.b,widok:q};
      w.dol=this.dol(w.b);
      const ready=w.next?.q===q?w.next.g:undefined;
      w.next=undefined;
      if(!this.blisko(w,v,3)){
        this.zdejmij(w);w.orig=undefined;
        continue;
      }
      if(ready)this.pokaz(w,ready);
      else {
        this.pokaz(w,bryla(w.b));
        this.licz(id,w,w.miasto,pending);
      }
    }
  }

  private pokaz(w:Wysoki,g:ObrazBudynku,projection?:Projection) {
      // The unprojected canvas must never retain a cut-out when reused.
      if(projection && !projection.lift && w.wyciete)this.wstaw(w,w.wyciete,w.orig!);
      const reuse=projection ? w.im : undefined;
      if(reuse)w.im=undefined;
      this.zdejmij(w);
      const key = `bud09-${licznik++}`;
      const tex = this.scene.textures.addCanvas(key, g.obraz);
      if (!tex) throw new Error('Nie udało się narysować budynku');
      tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
      w.projection = projection ?? (w.b.widok===undefined ? undefined : {normal:g,lift:0});
      Object.assign(w, {
        tex, x0: g.x0, y0: g.y0, w: g.obraz.width, h: g.obraz.height, okna: g.okna, wyrzuty: g.wyrzuty,
        // Phaser snapshots the canvas in addCanvas. refresh() only updates
        // the GPU, so the snapshot stays pristine across player cut-outs.
        orig: tex.pixels, wyciete: undefined, znak: undefined,
      });
      w.im = reuse ? reuse.setTexture(key).setPosition(g.x0 / GEN_DOTS, g.y0 / GEN_DOTS) :
        this.scene.add.image(g.x0 / GEN_DOTS, g.y0 / GEN_DOTS, key).setOrigin(0).setScale(1 / GEN_DOTS).setDepth(w.dol / GEN_DOTS);
      if(!reuse)w.im.setData('podstawa',{x:(w.bounds.x0+w.bounds.x1)/2,y:(w.bounds.y0+w.bounds.y1)/2});
      w.para = g.wyrzuty.map((z) => this.korony.wyrzut(z));
      for (const p of w.para) p.setDepth(Math.max(p.depth, w.dol / GEN_DOTS + 0.5));
  }

  diagnostics() {
    let count = 0, pending = 0, rgbaBytes = 0;
    for (const w of this.wszystkie.values()) {
      if (w.czeka) pending++;
      if (w.tex) {
        count++;
        // Canvas plus the retained original pixel array; GPU copy is additional.
        rgbaBytes += w.tex.width * w.tex.height * 4 + (w.orig?.byteLength ?? 0);
      }
    }
    return { count, pending, rgbaBytes };
  }

  constructor(private scene: Phaser.Scene, private korony: Korony, private mapa = '') {
    if (ZAPAS_BUD && ZAPAS_BUD.mapa !== mapa && !mapa.startsWith('loch:')) ZAPAS_BUD = null;
  }

  /** Kawałek mapy `c` pokazuje te budynki (w kolejnym kawałku ten sam budynek liczy się tylko raz). */
  trzymaj(c: object, lista: Budynek09[], noc: boolean, miasto: WielkoscMiasta) {
    for (const src of lista) {
      const b=src.widok!==undefined && src.widok!==this.direction ? {...src,widok:this.direction}:src;
      const id = b.id ?? b.seed;
      let w = this.wszystkie.get(id);
      if (!w) {
        const dol=this.dol(b);
        const xs=b.r.filter((_,i)=>!(i&1)),ys=b.r.filter((_,i)=>i&1);
        const m=b.h+(b.wieze?.length ? 178 : 36),G=GEN_DOTS;
        const bounds={x0:(Math.min(...xs)-m)/G,y0:(Math.min(...ys)-m)/G,x1:(Math.max(...xs)+m)/G,y1:(Math.max(...ys)+m)/G};
        w = { b, bounds, noc, refs: new Set(), czeka: false, x0: 0, y0: 0, w: 0, h: 0, dol, para: [], miasto };
        this.wszystkie.set(id, w);
        if(b.widok===undefined || this.blisko(w,this.scene.cameras.main.worldView,36))this.licz(id, w, miasto);
      } else if (!teSameWieze(w.b,b) || w.b.widok !== b.widok || w.b.forma !== b.forma || w.b.swiatynia !== b.swiatynia || w.b.snieg !== b.snieg || w.b.szron !== b.szron || w.b.przejety?.frakcja !== b.przejety?.frakcja) {
        // Its roof form became known later (its place's building arrives with the tile): drawn again.
        w.b = b;w.next=undefined;
        if (!w.czeka) this.licz(id, w, miasto);
      } else if (w.noc !== noc && !w.czeka) {
        w.noc = noc;w.next=undefined;
        this.licz(id, w, miasto);
      }
      w.refs.add(c);
    }
  }

  /** Kawałek `c` już ich nie pokazuje: budynek bez żadnego kawałka znika. */
  pusc(c: object, lista: Budynek09[]) {
    for (const b of lista) {
      const id = b.id ?? b.seed;
      const w = this.wszystkie.get(id);
      if (!w) continue;
      w.refs.delete(c);
      if (!w.refs.size) this.usun(id, w);
    }
  }

  destroy() {
    if (this.mapa && !this.mapa.startsWith('loch:')) {
      const m = new Map<number, { b: Budynek09; noc: boolean; g: ObrazBudynku }>();
      for (const [id, w] of this.wszystkie) {
        if (!w.orig || w.czeka || !w.wyrzuty) continue;
        if(w.projection?.lift){
          m.set(id,{b:w.b,noc:w.noc,g:w.projection.normal});
          continue;
        }
        const obraz = document.createElement('canvas');
        obraz.width = w.w;
        obraz.height = w.h;
        const ctx = obraz.getContext('2d')!;
        const d = ctx.createImageData(w.w, w.h);
        new Uint32Array(d.data.buffer).set(w.orig);
        ctx.putImageData(d, 0, 0);
        m.set(id, { b: w.b, noc: w.noc, g: { obraz, x0: w.x0, y0: w.y0, okna: w.okna ?? [], wyrzuty: w.wyrzuty } });
      }
      ZAPAS_BUD = m.size ? { mapa: this.mapa, m } : null;
    }
    for (const [id, w] of this.wszystkie) this.usun(id, w);
  }

  /** Only buildings reaching the first view need to be ready before it is revealed. */
  firstViewReady(view: Phaser.Geom.Rectangle) {
    const G = GEN_DOTS;
    for (const w of this.wszystkie.values()) {
      if(w.b.widok!==undefined&&!this.blisko(w,view,0))continue;
      const xs = w.b.r.filter((_, i) => i % 2 === 0), ys = w.b.r.filter((_, i) => i % 2 === 1);
      // While its image is being drawn, use the footprint plus walls and roof decorations.
      const x0 = w.im ? w.x0 / G : (Math.min(...xs) - w.b.h * 0.35 - 40) / G;
      const y0 = w.im ? w.y0 / G : (Math.min(...ys) - w.b.h - (w.b.wieze?.length ? 178 : 80)) / G;
      const x1 = w.im ? (w.x0 + w.w) / G : (Math.max(...xs) + 40) / G;
      const y1 = w.im ? (w.y0 + w.h) / G : (Math.max(...ys) + 40) / G;
      if (x1 <= view.x || x0 >= view.right || y1 <= view.y || y0 >= view.bottom) continue;
      if (w.error) throw w.error;
      if (w.czeka || !w.im) return false;
    }
    return true;
  }

  private usun(id: number, w: Wysoki) {
    this.wszystkie.delete(id);
    w.refs.clear();
    this.zdejmij(w);
  }

  private zdejmij(w: Wysoki) {
    w.projection=undefined;
    w.im?.destroy();
    w.im = undefined;
    if (w.tex) this.scene.textures.remove(w.tex);
    w.tex = undefined;
    for (const p of w.para) this.korony.dropSteam(p);
    w.para = [];
  }

  private licz(id: number, w: Wysoki, miasto: WielkoscMiasta, pending?:Promise<ObrazBudynku>) {
    const ticket=w.ticket=(w.ticket??0)+1;
    w.czeka = true;
    w.error = undefined;
    const noc = w.noc, b0 = w.b;
    const z = ZAPAS_BUD?.mapa === this.mapa ? ZAPAS_BUD.m.get(id) : undefined;
    if (z) ZAPAS_BUD!.m.delete(id);
    const obraz = pending ?? (z && z.noc === noc && tenSam(z.b, b0) ? Promise.resolve(z.g) : przygotujRysunkiUpraw().then(() => ziemiaWTle().budynek(b0, noc, miasto)));
    void obraz.then((g) => {
      if(ticket!==w.ticket)return;
      w.czeka = false;
      // A paused scene (a dialog is open) still takes the picture: dropping it left an invisible building whose
      // shadow and walls stayed on the map (owner, 11 Oct 2026, demo). Only a scene that is gone skips it.
      if (this.wszystkie.get(id) !== w || !this.zyje()) return;
      if (w.noc !== noc || w.b !== b0) return this.licz(id, w, miasto);
      this.pokaz(w,g);
    }).catch((error: unknown) => {
      if (this.wszystkie.get(id) !== w || ticket!==w.ticket) return;
      w.czeka = false;
      w.error = error instanceof Error ? error : new Error(String(error));
    });
  }

  // Keep the canonical footprint, sorting and interaction coordinates. Only
  // the current facade and the original for instant reset are kept on screen.
  private project(w:Wysoki,relief:Rzezba){
    const p=w.projection;
    if(!p || w.czeka)return;
    const base=w.im!.getData('podstawa');
    const amount=relief.active && !p.failed ? relief.delta(base.x,base.y).amount : 0;
    const target=Math.round(w.b.h*Math.max(-.25,Math.min(.5,amount*.5)));
    const ready=p.ready;
    p.ready=undefined;
    if(target===p.lift)return;
    if(!target){
      this.pokaz(w,p.normal,p);
      p.lift=0;
      return;
    }
    // A worker can finish after the player changes direction. Only accept
    // a step still between the displayed height and the current target.
    if(ready && (ready.lift-p.lift)*(target-ready.lift)>=0 && ready.lift*target>0){
      this.pokaz(w,ready.g,p);
      p.lift=ready.lift;
      if(p.lift===target)return;
    }
    if(p.pending)return;
    const job=ziemiaWTle().elewacja({...w.b,podniesienie:target},w.noc,w.miasto);
    if(!job)return;
    p.pending=true;
    void job.then(g=>{
      // Rotation, unloading and changes of season replace p.
      if(w.projection===p)p.ready={lift:target,g};
    }).catch(()=>{p.failed=true;}).finally(()=>{p.pending=false;});
  }

  /** Co klatkę: tylko budynki w widoku są rysowane; ten, za którym stoi bohater (stopy hx, hy w px mapy), dostaje prześwit. */
  update(cam: Phaser.Geom.Rectangle, hx: number, hy: number, relief?:Rzezba) {
    const G = GEN_DOTS, m = 20;
    const P = PRZESWIT_BUDYNKU;
    const q=this.direction;
    const head=rotate(0,-P.srodekNadStopami*K,-q),feet=rotate(0,-2,-q);
    const sx=hx*G+head.x,sy=hy*G+head.y;
    const depth=rotate(hx*G,hy*G,q).y;
    for (const [id, w] of this.wszystkie) {
      const im = w.im;
      if(w.b.widok!==undefined){
        if(this.blisko(w,cam,12,true))this.przygotuj(w);
        else w.next=undefined;
        if(!this.blisko(w,cam,48)){
          if(im){this.zdejmij(w);w.orig=undefined;}
          continue;
        }
      }
      // Safety net: a building with no picture, not being drawn and no error gets drawn again.
      if (!im && !w.czeka && !w.error) this.licz(id, w, w.miasto);
      if (!im || !w.orig) continue;
      const x = w.x0 / G, y = w.y0 / G;
      const widac = x + w.w / G > cam.x - m && x < cam.right + m && y + w.h / G > cam.y - m && y < cam.bottom + m;
      if (im.visible !== widac) im.setVisible(widac);
      if (!widac) continue;
      if(relief)this.project(w,relief);
      // Za budynkiem: stopy na północ od podstawy, a budynek zakrywa ciało postaci (środek, głowa albo stopy).
      const za = depth < w.dol && [[sx,sy], [hx*G+feet.x,hy*G+feet.y], [sx+head.x*.8,sy+head.y*.8]].some(([px, py]) => this.pelny(w, Math.round(px - w.x0), Math.round(py - w.y0)));
      if (za) this.wytnij(w, sx, sy);
      else if (w.wyciete) this.przywroc(w);
    }
  }

  private zyje() {
    const sys = this.scene.sys;
    return sys.isActive() || sys.isPaused() || sys.isSleeping();
  }

  private pelny(w: Wysoki, i: number, j: number) {
    return i >= 0 && j >= 0 && i < w.w && j < w.h && (w.orig![j * w.w + i] >>> 24) !== 0;
  }

  /** Oddaje obrazowi pierwotne piksele z obszaru prześwitu. */
  private przywroc(w: Wysoki) {
    const r = w.wyciete!;
    w.wyciete = undefined;
    w.znak = undefined;
    this.wstaw(w, r, w.orig!);
    w.tex!.refresh();
  }

  private wstaw(w: Wysoki, [a, b, c, d]: [number, number, number, number], px: Uint32Array) {
    const ww = c - a, hh = d - b;
    if (ww <= 0 || hh <= 0) return;
    const kawalek = new Uint32Array(ww * hh);
    for (let j = 0; j < hh; j++) kawalek.set(px.subarray((b + j) * w.w + a, (b + j) * w.w + c), j * ww);
    w.tex!.getContext().putImageData(new ImageData(new Uint8ClampedArray(kawalek.buffer), ww, hh), a, b);
  }

  /** Wariant E: elipsa wokół postaci, ditherowany brzeg; wnętrze prawie przezroczyste, kontur budynku półprzezroczysty. */
  private wytnij(w: Wysoki, cx: number, cy: number) {
    const P = PRZESWIT_BUDYNKU;
    const R = P.promien * K, B = P.brzeg * K, rx = (R + B) * P.rozciag;
    const znak = `${Math.round(cx)}|${Math.round(cy)}`;
    if (znak === w.znak) return;
    w.znak = znak;
    const lx = cx - w.x0, ly = cy - w.y0;
    const nowe: [number, number, number, number] = [
      Math.max(0, Math.floor(lx - rx)), Math.max(0, Math.floor(ly - R - B)),
      Math.min(w.w, Math.ceil(lx + rx) + 1), Math.min(w.h, Math.ceil(ly + R + B) + 1),
    ];
    const stare = w.wyciete;
    // Najpierw stary obszar wraca do pierwotnego wyglądu, potem nowy dostaje dziurę.
    if (stare) this.wstaw(w, stare, w.orig!);
    w.wyciete = nowe;
    const o = w.orig!, W = w.w;
    // Only this small window changes. Copying the whole skyscraper on every step allocated
    // megabytes per frame on phones, even though wstaw then kept only the window anyway.
    const ww = nowe[2] - nowe[0], hh = nowe[3] - nowe[1];
    if (ww <= 0 || hh <= 0) return;
    const px = new Uint32Array(ww * hh);
    for (let j = 0; j < hh; j++) px.set(o.subarray((nowe[1] + j) * W + nowe[0], (nowe[1] + j) * W + nowe[2]), j * ww);
    const pelny = (i: number, j: number) => i >= 0 && j >= 0 && i < W && j < w.h && (o[j * W + i] >>> 24) !== 0;
    for (let j = nowe[1]; j < nowe[3]; j++) for (let i = nowe[0]; i < nowe[2]; i++) {
      const k = j * W + i, c = o[k];
      if (!(c >>> 24)) continue;
      const X = w.x0 + i, Y = w.y0 + j;
      const d = Math.hypot((i - lx) / P.rozciag, j - ly);
      if (!(d < R || (d < R + B && BAYER[((Y & 3) << 2) | (X & 3)] < (R + B - d) / B))) continue;
      const ob = (c & 0xffffff) === OBRYS;
      const kontur = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !pelny(i + a, j + b) || ((o[(j + b) * W + i + a] & 0xffffff) === OBRYS) !== ob);
      px[(j - nowe[1]) * ww + i - nowe[0]] = ((c & 0x00ffffff) | ((kontur ? P.alfaKonturu : P.alfaWnetrza) << 24)) >>> 0;
    }
    w.tex!.getContext().putImageData(new ImageData(new Uint8ClampedArray(px.buffer), ww, hh), nowe[0], nowe[1]);
    w.tex!.refresh();
  }
}
