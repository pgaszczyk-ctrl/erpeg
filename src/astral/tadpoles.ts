import type {GameScene} from '../scenes/GameScene';
import type {Run} from './cave';
import {world} from './map';
import {tx} from '../i18n';

// One atlas shared by all 13 slots. The actual entities participate in normal
// targeting, melee and projectiles. Only the room can remove a living slot.
export function tadpoles(game:GameScene,id:string){
  const key='tadpoles-'+id;
  const tex=game.textures.createCanvas(key,8*32,20)!;
  const c=tex.context;
  for(let i=0;i<8;i++){
    c.save();c.translate(i*32+21,10);
    const spot=(x:number,y:number,r:number,col:string)=>{
      c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
    };
    const f=4*Math.sin(i*Math.PI/4);
    c.beginPath();c.moveTo(-5,-3);c.quadraticCurveTo(-11,f*2-3,-20,-f);
    c.quadraticCurveTo(-12,f*2+4,-5,3);c.fillStyle='#87e4c1';c.fill();
    c.strokeStyle='#163441';c.lineWidth=1.5;c.stroke();
    spot(0,0,8,'#122238');spot(0,0,6.6,'#168369');spot(1,-1,5.4,'#67d767');
    for(const s of [-1,1]){
      spot(4,s*3.6,3.8,'#1c2431');spot(4.5,s*3.6,2.7,'#ffd651');spot(5,s*3.6,1.66,'#192132');
      spot(5,s*3.6-1,.71,'white');
    }
    c.restore();tex.add(i,0,i*32,0,32,20);
  }
  tex.refresh();
  type Slot={e:ReturnType<GameScene['spawnEnemy']>;x:number;y:number};
  const slots=new Map<number,Slot>();
  let wave=-1,mask=0,last=0,dive=Infinity;
  function remove(i:number){
    const slot=slots.get(i);
    if(slot?.e.active)game.gryzelRemove(slot.e);
    slots.delete(i);mask&=~(1<<i);
  }
  function clear(){for(const i of slots.keys())remove(i);mask=0}
  function update(r:Run,seat:string){
    if(!r.school||r.stage!=='run'){clear();game.astralSlowUntil=0;return}
    if(wave!==r.wave){clear();wave=r.wave!}
    // animate(now) receives the party clock, including across wave changes.
    dive=r.florAt!+(wave+1)*7000;
    const left=(r.squad[seat]?.slowed??0)-r.now;
    if(left>0)game.astralSlowUntil=game.time.now+left;
    r.school.forEach((v,i)=>{
      if(!v){remove(i);return}
      const {x,y}=world({x:v[0]/10,y:v[1]/10});
      const old=slots.get(i);
      if(old){old.x=x;old.y=y;return}
      const e=game.spawnEnemy(x,y,undefined,'glut');
      const gen=wave;
      e.ownLook=e.temp=e.chasing=true;e.anims.stop();e.clearTint();
      e.ustawZycieFali(1,1);e.setTexture(key,i%8).setScale(.43).setOrigin(21/32,.5);
      Object.defineProperty(e,'kind',{value:{...e.kind,get name(){return tx('Kijanka','Tadpole')},exp:0,damage:0}});
      e.setData('tadpole',gen*16+i);e.setName(e.kind.name);
      e.partyHit=()=>{if(gen===wave&&slots.get(i)?.e===e)mask|=1<<i;return true};
      slots.set(i,{e,x,y});
    });
  }
  function animate(now:number){
    const gain=1-Math.exp(-Math.max(0,now-last)/64);last=now;
    for(const [i,{e,x,y}] of slots){
      const dx=x-e.x,dy=y-e.y;
      if(dx*dx+dy*dy>.15)e.setRotation(Math.atan2(dy,dx));
      e.setPosition(e.x+gain*dx,e.y+gain*dy).setDepth(e.y);
      e.setAlpha(Math.min(1,Math.max(.15,(dive-now)/310)));
      e.setFrame((Math.floor(now/77)+i)%8);
    }
  }
  return {update,animate,report:()=>mask?{wave,catch:mask}:{},close(){
    clear();game.astralSlowUntil=0;game.textures.remove(key);
  }};
}
