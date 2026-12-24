import { KolaRoweru } from '../chibi/kolaRoweru';
import type Phaser from 'phaser';
import { CHIBI, pracowniaChibi } from '../chibi/LudzikChibi';
import type { RodzajP01 } from '../chibi/pojazd';
import { pozaPojazdu } from '../chibi/atlasPozy';
import { SKALA_POSTACI } from '../skala';
import type { Punkt } from './wynajem';

const s=.5*CHIBI.wysokosc/CHIBI.detal,stopa=8*SKALA_POSTACI/s;
type Kadr=NonNullable<ReturnType<ReturnType<typeof pracowniaChibi>['klatka']>>;

export class Obrazy {
  private obiekty=new Map<string,{img:Phaser.GameObjects.Image;kl:Kadr;kola?:KolaRoweru}>();
  private uzyte=new Set<string>();
  constructor(private scena:Phaser.Scene){
    scena.events.once('shutdown',()=>{this.uzyte.clear();this.koniec();});
  }
  pokaz(id:string,p:Punkt,typ:RodzajP01,kat:number,q:number,npc?:number,faza=0,depth=p.y,luk=0,droga=0,alfa=1){
    const k=(((Math.round(kat*8/Math.PI)-4*q)%16+16)%16)*4;
    // A scooter rider stands still on the deck: one pose for every phase (the wheels turn by themselves).
    if(typ==='hulajnoga' && npc!==undefined) faza=0;
    else if(luk) faza=luk>0 ? 0 : .5;
    const o=pozaPojazdu(typ,npc,faza,luk);
    const pr=pracowniaChibi(this.scena.textures);
    const kl=pr.klatka(o,k,faza,npc===undefined?22:7,CHIBI.detal,'P');
    let ob=this.obiekty.get(id);
    if(kl && ob?.kl!==kl){
      pr.trzymaj(kl);
      if(ob) pr.zwolnij(ob.kl);
      const img=ob?.img??this.scena.add.image(p.x,p.y,kl.klucz).setData('chibiObraz',1).setData('chibiStopa',stopa);
      img.setTexture(kl.klucz).setScale(s).setOrigin(kl.ox/kl.w,(kl.oy-stopa)/kl.h);
      this.obiekty.set(id,ob={img,kl,kola:ob?.kola});
    }
    if(ob && npc!==undefined && kl){
      const kola=ob.kola??=new KolaRoweru(this.scena.textures);
      const key=kola.narysuj(kl,k*Math.PI/32,luk,droga,typ==='hulajnoga');
      if(ob.img.texture.key!==key)ob.img.setTexture(key).setOrigin(kl.ox/kl.w,(kl.oy-stopa)/kl.h);
    }
    ob?.img.setPosition(p.x,p.y).setDepth(depth).setAlpha(alfa);
    this.uzyte.add(id);
  }
  koniec(){
    for(const [id,ob] of this.obiekty) if(!this.uzyte.has(id)){
      pracowniaChibi(this.scena.textures).zwolnij(ob.kl);
      ob.img.destroy();
      ob.kola?.usun();
      this.obiekty.delete(id);
    }
    this.uzyte.clear();
  }
}
