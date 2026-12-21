import type {GameScene} from '../scenes/GameScene';
import type {Point} from './cave';
import {tx} from '../i18n';
import {PX_PER_M as M} from '../map/CityMap';

// This is a private pickup. It never enters the ordinary tradeable item list.
export function parchment(game:GameScene,from:Point,pick:()=>void){
  const key='rift-scroll';
  if(!game.textures.exists(key)){
    const tex=game.textures.createCanvas(key,24,24)!;
    const c=tex.context;
    function box(x:number,y:number,w:number,h:number,color:string){
      c.fillStyle=color;c.fillRect(x,y,w,h);
    }
    const ink='#291431',edge='#7842b9',light='#efcaff',gold='#ffd978';
    box(5,3,14,18,ink);box(6,4,12,16,edge);box(7,4,10,15,'#bd81ff');
    box(8,6,8,11,'#e7bcff');
    for(const y of [2,17]){
      box(3,y,18,5,ink);box(4,y+1,16,3,edge);box(5,y+1,14,1,light);
      for(const x of [4,18])box(x,y+1,2,3,gold);
    }
    box(8,8,6,1,edge);box(8,10,4,1,edge);box(8,12,8,1,edge);
    box(5,13,14,2,'#963054');box(10,12,5,5,ink);box(11,13,3,3,gold);
    box(12,14,1,1,'#dd6544');tex.refresh();
  }
  const dir=from.x>game.player.x?1:-1;
  let x=from.x+dir*11*M,y=from.y+5*M;
  if(!game.city.isFree(x,y,2,2)){x=from.x-dir*9*M;y=from.y}
  if(!game.city.isFree(x,y,2,2)){x=from.x;y=from.y}
  const glow=game.add.graphics().setDepth(-20);
  const paper=game.add.image(x,y,key).setName('astral-scroll').setDisplaySize(16,16).setDepth(y+1);
  paper.setData('chibiObraz',true);
  const start=performance.now();
  let active=true;
  const target={id:'astral-scroll',x,y,kind:'use' as const,priority:true,range:8*M,
    label:tx('Pergamin','Scroll'),krotko:tx('Podnieś','Pick up'),run(){
      if(active&&game.astralScroll===target&&Math.hypot(game.player.x-x,game.player.y-y)<=target.range)pick();
    }};
  function update(){
    const t=performance.now()-start,u=Math.min(1,t/760);
    const rise=4*u*(1-u)*30+Math.max(0,1-t/540)*19;
    const cam=game.cameras.main;
    const beat=.5+.5*Math.cos(t*.008);
    paper.setPosition(from.x+(x-from.x)*u,from.y+(y-from.y)*u-rise*cam.zoomX/cam.zoomY)
      .setRotation(-.27+(1-u)*3.9).setAlpha(.72+.28*beat);
    glow.clear();
    if(u<1)return;
    game.astralScroll=target;
    for(let i=4;i>=1;i--)glow.fillStyle(i===1?0xf9bdff:0x9a36ff,.1+beat*.19).fillEllipse(x,y+5,10+i*7,8+i*5);
    for(let i=0;i<8;i++){
      const v=(t/1100+i*.381)%1,k=i*2.39+t/820;
      const xx=x+Math.cos(k)*11,yy=y+Math.sin(k)*9-v*21;
      glow.fillStyle(i%2?0xf4cfff:0xc579ff,Math.sin(v*Math.PI));
      glow.fillRect(xx-1.6,yy,3.2,.9);glow.fillRect(xx-.45,yy-2,.9,5);
    }
  }
  game.events.on('update',update);update();
  return ()=>{
    active=false;
    if(game.astralScroll===target)game.astralScroll=undefined;
    game.events.off('update',update);paper.destroy();glow.destroy();
  };
}
