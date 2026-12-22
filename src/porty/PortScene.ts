import Phaser from 'phaser';
import { Player } from '../objects/Player';
const H={wejscie:[836,762],hallNaMape:5, tempo:1.55,uzbrojenieR:137,wyjscieR:69}
import { OSTROSC } from '../screen';
import {
  keyboardDir, touchInput, consumeInteraction, consumeAttack, consumeStrong, consumeRelease, consumeHeal,
  resetKeys, resetTouch, worldInteraction, type WorldInteraction,
} from '../controls';
import { hdOn, useHdHero, fitHd } from '../sprites';
import { PLAYER_TEX } from '../art';
import { nowyBohater, type Bohater } from '../chibi/bohater';
import { ustawInterakcjeHud } from '../ui/hudLive';
import type { ModulLook } from '../ui/modulPostac';


type Dane = {
 hero: { postac?: number; name:string; look?: {modul?: ModulLook} }
 port: string
 cels: {x:number; y:number; napis:string; run:()=>void}[]
 stoi:()=>boolean
 wyjdz:()=>void
}
const W=1672,Hh=941
type Cel = { x: number; y: number; r: number; napis: string; kind: WorldInteraction['kind']; run: () => void };


export class PortScene extends Phaser.Scene {
 private d!: Dane
 private player!: Player
 private cele:Cel[]=[]
 private poprzednieAt:typeof worldInteraction.at=null
 private napis!:Phaser.GameObjects.Text
 private uzbrojone=false
 private wyszedl=false
 constructor(){super('port')}
 init(d:Dane){
   this.d=d
   this.uzbrojone=this.wyszedl=false
   this.cele=d.cels.map(c=>({...c,kind:'use',r:139}))
 }
 preload(){
   if(!this.textures.exists('port-hala'))this.load.image('port-hala',import.meta.env.BASE_URL+'lotniska/hala.webp')
 }
 private wolne(x:number,y:number){return x>=78 && x<=1592 && y>=452 && y<=827}
  create() {
    const d = this.d;
    resetKeys();
    resetTouch();
    const cam = this.cameras.main;
    cam.setBackgroundColor('#141216');
    cam.setBounds(0, 0, W, Hh);
    cam.setRoundPixels(true);
    this.dopasujZoom();
    this.scale.on('resize', this.dopasujZoom, this);


    this.add.image(0,0,'port-hala').setOrigin(0).setDepth(-100)
    if (this.cele.some(c=>c.x===241)) {
      const wheel=this.add.graphics().setPosition(241,344)
      wheel.fillStyle(0x291822).fillCircle(0,0,29).lineStyle(5,0xf6c868).strokeCircle(0,0,25)
      for(let k=0;k<3;k++){
        const a=2*k*Math.PI/3
        wheel.lineBetween(0,0,25*Math.sin(a),-25*Math.cos(a))
      }
    }
    for(const c of this.cele){
      this.add.text(c.x,c.y-154,c.napis,{fontFamily:'Jersey Exp Gruby, sans-serif',fontSize:'22px',fontStyle:'bold',color:'#ffeab5',stroke:'#211628',strokeThickness:6,resolution:2}).setOrigin(.5,1).setDepth(9999)
    }
    // The hero: his own picture at the hall's scale (1 hall px = 1 px of his frame).
    const [ex, ey] = H.wejscie;
    this.add.text(ex,855,d.port+'  ↓',{fontSize:'23px',color:'#ffe9ae',stroke:'#231629',strokeThickness:6}).setOrigin(.5)
    if (hdOn) {
      this.player = new Player(this, ex, ey, useHdHero(this, d.hero.postac, d.hero.name, d.hero.look), 'me');
      fitHd(this.player, H.hallNaMape);
    } else this.player = new Player(this, ex, ey, PLAYER_TEX, 'me').setScale(H.hallNaMape);
    this.player.facing.set(0, 1);
    this.player.setDepth(ey);
    cam.startFollow(this.player, true);
    // The same 3D model as on the street and in dungeons (its own texture: the street's hero still exists).
    const l = nowyBohater(this, { klucz: 'ludzik3d-hala', skala: H.hallNaMape });
    if (l) {
      this.ludzik = l;
      l.ukryjNaStart(this.player);
      const krok = (_t: number, d: number) => l.update(this.player, Math.min(0.05, d / 1000));
      this.events.on('postupdate', krok);
      this.events.once('shutdown', () => { this.events.off('postupdate', krok); l.destroy(); if (this.ludzik === l) this.ludzik = undefined; });
    }
    this.napis = this.add.text(0, 0, '', {
      fontFamily: '"Jersey Exp", sans-serif', fontSize: '15px', fontStyle: 'bold', color: '#ffe6b0',
      stroke: '#1e1a24', strokeThickness: 4, resolution: 2,
    }).setOrigin(0.5, 1).setDepth(1e6).setVisible(false);
    this.poprzednieAt = worldInteraction.at;
    worldInteraction.at = (sx, sy) => {
      const p = this.naSwiat(sx, sy);
      const c = this.celPrzy(p.x, p.y, 28) ?? null;
      return c && this.zasieg(c) ? { kind: c.kind, run: c.run } : null;
    };
    this.events.once('shutdown', () => {
      worldInteraction.at = this.poprzednieAt;
      ustawInterakcjeHud(false);
      this.scale.off('resize', this.dopasujZoom, this);
    });
  }


  private dopasujZoom(){
    this.cameras.main.setZoom(Math.max(.68*OSTROSC,Math.min(this.scale.width/W,this.scale.height/Hh)*1.12))
  }
  private naSwiat(sx: number, sy: number) {
    const cam = this.cameras.main;
    return { x: cam.worldView.x + (sx * OSTROSC) / cam.zoom, y: cam.worldView.y + (sy * OSTROSC) / cam.zoom };
  }
  private zasieg(c: Cel) {
    return Math.hypot(this.player.x - c.x, this.player.y - c.y) <= c.r;
  }

  /** The target nearest a point (a tap), if one lies within `r`. */
  private celPrzy(x: number, y: number, r: number) {
    let best: Cel | null = null, d = Infinity;
    for (const c of this.cele) {
      const e = Math.hypot(c.x - x, c.y - y - (c.kind === 'talk' ? 20 : 0));
      if (e < Math.max(r, c.kind === 'talk' ? 26 : 50) && e < d) { d = e; best = c; }
    }
    return best;
  }

  /** The target within reach of the hero, nearest first. */
  private celBohatera() {
    let best: Cel | null = null, d = Infinity;
    for (const c of this.cele) {
      const e = Math.hypot(this.player.x - c.x, this.player.y - c.y);
      if (e <= c.r && e < d) { d = e; best = c; }
    }
    return best;
  }

  /** The hero as the 3D model (src/ludzik3d.ts); none = his drawn sheet. */
  ludzik?: Bohater;

  update(now: number, delta: number) {
    if (this.wyszedl) return;
    // No weapons down here: presses are swallowed so they don't pile up for the street.
    consumeAttack();
    consumeStrong();
    consumeRelease();
    consumeHeal();
    const p = this.player;
    if (this.d.stoi()) {
      p.move(0, 0, now);
      consumeInteraction();
      ustawInterakcjeHud(false);
      this.napis.setVisible(false);
      return;
    }
    const kd = keyboardDir();
    const klaw = kd.x !== 0 || kd.y !== 0;
    p.move(klaw ? kd.x : touchInput.x, klaw ? kd.y : touchInput.y, now);
    const dt = Math.min(0.05, delta / 1000);
    // vel = map px/s (level and hotel bonuses included); 1 map px = hallNaMape hall px.
    const dx = p.vel.x * dt * H.hallNaMape * H.tempo, dy = p.vel.y * dt * H.hallNaMape * H.tempo;
    if (dx || dy) {
      if (this.wolne(p.x + dx, p.y + dy)) p.setPosition(p.x + dx, p.y + dy);
      else if (dx && this.wolne(p.x + dx, p.y)) p.setX(p.x + dx);
      else if (dy && this.wolne(p.x, p.y + dy)) p.setY(p.y + dy);
    }
    p.setDepth(p.y);

    // What the hero can do here: a label over it and AKCJA lit.
    const cel = this.celBohatera();
    ustawInterakcjeHud(!!cel);
    if (cel) this.napis.setText("◆").setPosition(cel.x, cel.y - (cel.kind === 'talk' ? 44 : 56)).setVisible(true);
    else this.napis.setVisible(false);
    const i = consumeInteraction();
    if (i) {
      const c = i.x >= 0 ? this.celPrzy(this.naSwiat(i.x, i.y).x, this.naSwiat(i.x, i.y).y, 40) ?? cel : cel;
      if (c && this.zasieg(c)) {
        p.move(0, 0, now);
        c.run();
      }
    }

    // Back up the stairs: walk away from the landing first, then into it again.
    const [ex, ey] = H.wejscie;
    const odWejscia = Math.hypot(p.x - ex, p.y - ey);
    if (odWejscia > H.uzbrojenieR) this.uzbrojone = true;
    else if (this.uzbrojone && odWejscia < H.wyjscieR && p.y>762) {
      this.wyszedl = true;
      p.move(0, 0, now);
      this.d.wyjdz();
    }
  }
}
