import Phaser from 'phaser';
import { CityMap } from '../map/CityMap';
import { rng } from '../rng';
import { session } from '../quests';
import { today } from './Npcs';
import { terenMakiety, makieta } from '../ui/makieta';
import { rudaZelaza } from '../map/miniatury';
import { GORNICTWO } from '../content/sklepy';

export interface Zloze { id: string; x: number; y: number; obraz: Phaser.GameObjects.Image; wariant: number; zima:boolean; blask?: Phaser.GameObjects.Image }
const PULS = typeof matchMedia === 'function' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
const TEREN = new Set(['forest', 'scrub', 'heath', 'grass', 'meadow', 'rock', 'bare_rock', 'bare', 'quarry']);

/** Geographic cells keep deposits stable across reloads, streamed maps and scale changes. */
export class Zloza {
  lista: Zloze[] = [];
  private next = 0;
  private probka?: { x: number; y: number };

  constructor(private scene: Phaser.Scene, private city: CityMap, private snieg:(x:number,y:number)=>number = ()=>0) {}

  private tekstura(wariant:number,zima:boolean) {
    const key = 'ruda-skala-' + wariant + (zima ? '-zima' : '');
    if(!this.scene.textures.exists(key)) {
      this.scene.textures.addCanvas(key,rudaZelaza(wariant,zima))?.setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
    return key;
  }

  private dodaj(id: string, p: { x: number; y: number }, visible: (x: number, y: number) => boolean) {
    const wariant = Math.abs(Math.round(p.x*17+p.y*31))%6;
    const zima = this.snieg(p.x,p.y) >= .42;
    const obraz = this.scene.add.image(p.x,p.y,this.tekstura(wariant,zima)).setDepth(p.y)
      .setScale(.5).setOrigin(.5,44/54).setVisible(this.dostepne({ id }) && visible(p.x, p.y));
    let blask: Phaser.GameObjects.Image | undefined;
    if(PULS) {
      const key='blysk-kruszcu';
      if(!this.scene.textures.exists(key)){
        const c=document.createElement('canvas');c.width=11;c.height=11;
        const g=c.getContext('2d')!;
        g.fillStyle='#ffcb73';g.fillRect(4,4,3,3);
        g.fillStyle='#fff7d7';g.fillRect(5,0,1,11);g.fillRect(1,5,9,1);
        this.scene.textures.addCanvas(key,c)?.setFilter(Phaser.Textures.FilterMode.NEAREST);
      }
      blask=this.scene.add.image(p.x-2,p.y-11,key).setScale(.5).setDepth(p.y+.1).setVisible(false);
    }
    this.lista.push({ id, ...p, obraz, blask, wariant, zima });
  }

  stan(z: Pick<Zloze, 'id'>) {
    const key = `zloze:${z.id}`, day = today();
    const old = session.daily[key];
    if (!old || old.d !== day) session.daily[key] = { d: day, n: 0, a: 0 };
    return session.daily[key];
  }

  dostepne(z: Pick<Zloze, 'id'>) {
    return this.stan(z).n < GORNICTWO.dziennie;
  }

  update(x: number, y: number, now: number, visible: (x: number, y: number) => boolean) {
    for (const z of this.lista) {
      const shown = this.dostepne(z) && visible(z.x, z.y);
      z.obraz.setVisible(shown);
      if(shown && now >= this.next) {
        const zima=this.snieg(z.x,z.y)>=.42;
        if(zima!==z.zima) { z.zima=zima;z.obraz.setTexture(this.tekstura(z.wariant,zima)); }
      }
      if(z.blask) {
        const puls=Math.max(0,1-Math.abs(((now+z.wariant*624)%4100)-310)/310);
        z.blask.setVisible(shown && puls>0).setAlpha(puls).setScale(.24+.45*puls);
      }
    }
    if (now < this.next) return;
    this.next = now + 600;
    for (const z of this.lista.filter(z => Math.hypot(z.x-x,z.y-y)>700)) {
      z.obraz.destroy();
      z.blask?.destroy();
    }
    this.lista = this.lista.filter(z => z.obraz.active);
    if (makieta && !terenMakiety && !this.lista.some(z => z.id === 'makieta')) {
      if (!this.probka) {
        for (const d of [20, 30, 42, 58, 76]) {
          const candidates = Array.from({ length: 16 }, (_, i) => {
            const a = i * Math.PI / 8;
            return { x: session.startX + Math.cos(a) * d, y: session.startY + Math.sin(a) * d };
          });
          this.probka = candidates.find(p => visible(p.x, p.y) && this.city.surfaceAt(p.x, p.y) === 'trawa'
            && !this.city.roadAt(p.x, p.y) && this.city.isFree(p.x, p.y, 10, 6));
          if (this.probka) break;
        }
      }
      if (this.probka && Math.hypot(x - this.probka.x, y - this.probka.y) <= 600) this.dodaj('makieta', this.probka, visible);
    }
    const geo = this.city.toLatLon(x,y);
    const cx = Math.floor(geo.lon*1000), cy = Math.floor(geo.lat*1000);
    for (let dx=-3;dx<=3;dx++) for (let dy=-3;dy<=3;dy++) {
      const gx=cx+dx, gy=cy+dy, id=`${gx}:${gy}`;
      if (this.lista.some(z=>z.id===id)) continue;
      const r=rng((gx*73856093)^(gy*19349663));
      if (r()>.35) continue;
      const p=this.city.fromLatLon((gy+.15+r()*.7)/1000,(gx+.15+r()*.7)/1000);
      if (Math.hypot(p.x-x,p.y-y)>600 || !this.city.ready({x0:p.x-20,y0:p.y-20,x1:p.x+20,y1:p.y+20})) continue;
      if (!this.city.areaKindsAt(p.x,p.y).some(k=>TEREN.has(k)) || this.city.roadAt(p.x,p.y) || !this.city.isFree(p.x,p.y,12,12)) continue;
      if (this.city.places.some(t=>Math.hypot(t.door.x-p.x,t.door.y-p.y)<40)) continue;
      this.dodaj(id, p, visible);
    }
    // Old days do not occupy the save forever. Current-day counts survive despawning.
    const day=today();
    for (const key of Object.keys(session.daily)) if(key.startsWith('zloze:')&&session.daily[key].d!==day) delete session.daily[key];
  }
}
