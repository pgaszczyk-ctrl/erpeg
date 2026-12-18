import type Phaser from 'phaser';
import type { Bohater } from '../chibi/bohater';
import { KONIEC, SEN, postep } from '../chibi/biwak';
import { rotate } from '../map/obrot';
import { SKALA_POSTACI } from '../skala';
import type { Player } from '../objects/Player';

/** Two small world layers, either side of the live chibi in the depth sort. */
export class Biwak {
  private ground: Phaser.GameObjects.Graphics;
  private front: Phaser.GameObjects.Graphics;
  private wait = 0;
  t = 0;
  light?: { x: number; y: number; intensity: number };

  constructor(scene: Phaser.Scene, private hero: Bohater, private helmet: boolean, private deluxe: boolean) {
    this.ground = scene.add.graphics();
    this.front = scene.add.graphics();
  }

  update(p: Player, q: number, ms: number, now: number) {
    let next = Math.min(KONIEC, this.t + Math.min(ms, 100)/100);
    if (!this.helmet && next >= 16 && next < 25) next = 25;
    if (this.hero.pozaBiwaku(next)) { this.t = next; this.wait = 0; }
    else if ((this.wait += ms) > 8000) return 'failed';

    const t = this.t, feet = 8*SKALA_POSTACI;
    // Local units are half a map pixel. Rotate the props about the same foot as the hero.
    const g = this.ground, f = this.front;
    for (const [layer, dz] of [[g,-.05],[f,.05]] as const) {
      layer.clear().setPosition(p.x,p.y).setDepth(p.depth+dz).setRotation(-q*Math.PI/2)
        .setScale(.5).translateCanvas(0,feet*2);
    }
    const ink = 0x271e27;
    const strength = postep(t,10,15)*(1+.08*Math.sin(now*.013)+.05*Math.cos(now*.032));
    if (strength) {
      const off = rotate(7,feet,-q);
      this.light = { x:p.x+off.x, y:p.y+off.y, intensity:strength };
      for (let r=36;r>0;r-=3) g.fillStyle(0xff9a32,.055*strength).fillEllipse(14,0,r*2,r*1.17);
    }
    g.fillStyle(ink,.3).fillEllipse(0,0,13,4);
    if (t >= 6) {
      f.fillStyle(ink,.42).fillEllipse(14,1,16,6);
      for (const [x,y] of [[9,-1],[18,-1],[20,1],[8,1],[11,2],[17,2]]) {
        f.fillStyle(ink).fillEllipse(x,y,4,3).fillStyle(0x958477).fillRect(x-1,y-1,2,1);
      }
      for (const d of [-1,1]) {
        f.lineStyle(3,ink).lineBetween(9,d*2,19,-d*2);
        f.lineStyle(1,0xb35f35).lineBetween(9,d*2,19,-d*2);
      }
      if (strength) {
        for (let i=-3;i<=3;i++) {
          const h = Math.round((10-Math.abs(i)*2+2*Math.sin(now*.018+i*1.6))*strength);
          for (let j=0;j<h;j++) {
            const x = 14+i+Math.round(Math.sin(now*.012-j*.42)*j*.16);
            f.fillStyle(j>h*.64 ? 0xf75421 : j>h*.26 ? 0xffaa23 : 0xfff5ac).fillRect(x,-j,1,1);
          }
        }
        for (let i=0;i<5;i++) {
          const a = (now/990+i*.379)%1;
          f.fillStyle(0xffcd6b,1-a).fillRect(Math.round(14+Math.sin(7*a+i)*3),-5-Math.floor(14*a),1,1);
        }
      }
    }
    if (t >= 26) {
      const l = Math.round(22*postep(t,26,36)), x = -l;
      const fabric = this.deluxe ? 0x545586 : 0x21736c, edge = this.deluxe ? 0xac90cd : 0x66b79a;
      g.fillStyle(ink,.4).fillEllipse(1-l/2,1,l+9,11);
      g.fillStyle(ink).fillRoundedRect(x-2,-7,l+6,12,3);
      g.fillStyle(fabric).fillRoundedRect(x-1,-6,l+4,10,2);
      g.fillStyle(edge).fillRect(x,-6,l+1,1);
      for(let i=0;i<l;i+=4) g.fillStyle(ink,.45).fillRect(-i,-5,1,8);
      g.fillStyle(0xefd39a).fillRoundedRect(x-1,-5,Math.min(l+3,10),8,2);
      if (l<22) g.fillStyle(edge).fillRoundedRect(x-3,-7,5,12,2);
      const cover = postep(t,42,47);
      if (cover) {
        const y = 4-10*cover;
        f.fillStyle(ink).fillRoundedRect(-10,y-1,14,7-y,2);
        f.fillStyle(fabric).fillRoundedRect(-9,y,12,6-y,2);
        for (let i=-5;i<3;i+=4) f.fillStyle(edge,.8).fillRect(i,y,1,5-y);
        f.fillStyle(0xffcb71).fillRect(-9,y,2,5-y);
      }
    }
    if (t >= SEN) {
      const a = (t-SEN)/13, x = -14+3*a, y = -14-9*a;
      f.lineStyle(1,0xffefd0,Math.sin(a*Math.PI)).beginPath().moveTo(x,y).lineTo(x+3,y)
        .lineTo(x,y+3).lineTo(x+3,y+3).strokePath();
    }
    return t >= KONIEC ? 'asleep' : 'playing';
  }

  destroy() {
    this.hero.pozaBiwaku();
    this.ground.destroy();
    this.front.destroy();
  }
}
