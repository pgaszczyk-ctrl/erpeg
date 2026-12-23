import {tadpoles} from './tadpoles';
import {florAttacks,florMotion,paintFlor} from './florBattle';
import {florFrame} from './flor';
import {journeyHud} from './riftHud';
import {recordDrain,leechReport,droplets,type Drain} from './siphon';
import {effects,type Brush} from './effects';
import type {GameScene} from '../scenes/GameScene';
import {PX_PER_M as M} from '../map/CityMap';
import {WYSOKOSC_LUDZI} from '../chibi/strojeLudzi';
import {E} from '../chibi/rysownik';
import {SKALA_POSTACI} from '../skala';
import {rotate} from '../map/obrot';
import {lang,tx} from '../i18n';
import {demons,demonName} from './demons';
import {dist,random,type Run} from './cave';
import {world,meters} from './map';
import {drawOby,frame as obyFrame} from './oby';
import {obyMotion,obyEffects,obyAttacks} from './forge';
import {drawGryzel,frame as griselFrame} from './demon';
import {motion,attacks,danger,pivot,type Impact} from './motion';

export function battle(game:GameScene,initial:Run,seat:string,hud:HTMLElement,leave:()=>void){
  const id=initial.demon??'Gryzel',oby=id==='Oby',flor=id==='Flor';
  const brood=flor?tadpoles(game,initial.id):undefined;
  const attacksFlor=florAttacks();
  const frame=flor?florFrame:oby?obyFrame:griselFrame,draw=oby?drawOby:drawGryzel;
  const key='gryzel-'+initial.id,texture=game.textures.createCanvas(key,frame.w,frame.h)!;
  const g=game.add.graphics().setDepth(-100);
  const energy=game.add.graphics();
  let drain:Drain|undefined,pending:Drain|undefined;
  let healUntil=0,healAmount=0,knockedOut=false;
  const defeat=()=>{knockedOut=true};
  game.events.on('astral-retreat',defeat);
  const report=()=>leechReport(pending);
  const panel=journeyHud(hud,leave);
  let heading:number|undefined,source=0,turnSeq=-1,impact:Impact|undefined,impactStart=0,hitCount=0;
  let quarter=0;
  const project=([x,y,z]:[number,number,number])=>{
    const ground=world({x,y}),up=rotate(0,-z*M*game.cameras.main.zoomX/game.cameras.main.zoomY,-quarter);
    return {x:ground.x+up.x,y:ground.y+up.y};
  };
  const painter=(g:typeof energy):Brush=>({
    dot(v,r,c,alpha){const p=project(v);g.fillStyle(c,alpha).fillCircle(p.x,p.y,r*M)},
    line(v,w,r,c,alpha){const p=project(v),q=project(w);g.lineStyle(r*M,c,alpha).lineBetween(p.x,p.y,q.x,q.y)},
    tri(v,w,u,c,alpha){const p=project(v),q=project(w),r=project(u);g.fillStyle(c,alpha).fillTriangle(p.x,p.y,q.x,q.y,r.x,r.y)}
  });
  const brush=painter(g),front=painter(energy);
  let run=initial,stamp=performance.now(),seen=0,paint=-100,notice='',num=run.squad[seat].last;
  game.events.emit('aid-run',initial.id,(key:string)=>run.squad[key] ? world(run.squad[key]) : undefined);
  const blows:{seq:number;idx:number;damage:number;confirm:(amount:number)=>void}[]=[];
  const rnd=random(run.seed);
  const enemies=[run,...run.mobs].map((state,i)=>{
    const at=world({x:i?run.mobs[i-1].x:0,y:0});
    const kinds=([
      ['szkielet','glut','duch','gacek'],
      ['blob','glut','szkielet','blob'],
      ['driada','gacek','glut','driada'],
      ['gacek','szkielet','duch','gacek']
    ] as const)[run.seed%4];
    const e=game.spawnEnemy(at.x,at.y,undefined,i?kinds[Math.floor(rnd()*kinds.length)]:'wielki_herszt');
    e.temp=true;
    e.ustawZycieFali(state.hp,state.max);
    e.partyHit=(damage,_fx,confirm)=>{
      if(run.stage==='run'&&e.active&&!e.nietykalny&&blows.length<64)
        blows.push({seq:++num,idx:i-1,damage,confirm});
      return true;
    };
    if(i){
      e.power=.8+run.level*.14;
      e.lowiskoHome={...at,r:60*M};
      e.roam=8;e.leash=e.lowiskoHome;
    }
    return e;
  });
  // All models use the same camera pitch. The demon texture includes padding.
  const boss=enemies[0],scale=demons[id].height*.5*WYSOKOSC_LUDZI*Math.cos(E)/frame.height;
  Object.assign(boss,{plaski:true});boss.clearTint();
  boss.astralBoss=true;boss.ownLook=true;boss.anims.stop();boss.setName(demonName(id,lang));
  Object.defineProperty(boss,'kind',{value:{...boss.kind,get name(){return demonName(id,lang)},scale:demons[id].height/2,tint:undefined}});
  boss.setTexture(key).setScale(scale);
  boss.setData('demon',id);
  boss.setData('gryzelSpan',frame.height/frame.h);
  let death={x:boss.x,y:boss.y};
  function frameUpdate(){
    if(!boss.active||run.stage!=='run')return;
    const t=performance.now(),now=run.now+t-stamp,m=run.boss;
    if(t-stamp>4500){g.clear();energy.clear();panel.alert(tx('Brak połączenia…','Connection lost…'));return}
    const pos=meters(game.player),d=Math.hypot(pos.x,pos.y);
    const roar=run.roar===undefined?-1:now-run.roar;
    brood?.animate(now);
    const action=m?(flor?florMotion:oby?obyMotion:motion)(m,now):undefined;
    const pose=action??{x:0,y:0,lift:0,walk:false,roar,wind:0,slam:0,
      facing:Math.PI*.72,hit:-3000,shapes:[]};
    const at=world(pose);
    const closeBy=dist(pos,pose)<13;
    boss.setPosition(at.x,at.y).setDepth(closeBy?Math.min(game.player.y-1,at.y-1):at.y-1);
    boss.setAlpha(closeBy&&pos.y<pose.y?.68:1);
    boss.nietykalny=!m||(!flor&&pose.lift>3);boss.chasing=!!m&&d<68;
    boss.setOrigin(.5,(frame.feet+(pose.lift*M-8*SKALA_POSTACI)/scale)/frame.h);
    g.clear();energy.clear();
    if(d>160){
      panel.walk();return;
    }
    const q=game.kameraTerenu?.quarter??0;
    boss.setRotation(-q*Math.PI/2);
    if(t-paint>=40||quarter!==q){
      if(m&&turnSeq!==m.seq){source=heading??pose.facing;turnSeq=m.seq}
      const swivel=m?pivot(source,pose.facing,now-m.start):{facing:pose.facing,turn:undefined};
      heading=swivel.facing;
      paint=t;
      const dir=rotate(Math.cos(heading),Math.sin(heading),q);
      if(impact){impact.age=t-impactStart;if(impact.age>550)impact=undefined}
      if(flor)paintFlor(texture.context,run,now,Math.atan2(dir.y,dir.x),impact);
      else draw(texture.context,now,{...pose,turn:swivel.turn,impact,facing:Math.atan2(dir.y,dir.x)},m?.attack??0);
      texture.refresh();
    }
    quarter=q;
    if(!m||!action){
      if(roar>=0&&roar<2800){
        panel.battle(demonName(id,lang),run.hp,run.max,flor?tx('Rechot','Croak'):oby?tx('Zderzenie karwaszy','Bracer clash'):tx('Okrzyk bojowy','Battle cry'),0);
        // Dust from the wingbeat breaks outward, without marking attack zones.
        for(let i=0;i<34;i++){
          const u=(roar-720-(i%7)*73)/1100;
          if(u<0||u>1)continue;
          const a=i*2.4,r=4+(10+i%6)*(1-(1-u)**2);
          brush.dot([Math.cos(a)*r,Math.sin(a)*r,u*3],.48+u,0xffe6bc,.65*(1-u));
        }
      }else panel.walk();
      return;
    }
    if(flor){
      const label=attacksFlor(brush,m,now,pos,damage=>{
        const before=game.player.hp;
        game.gryzelHurt(at,damage+Math.floor(run.level*.12),true);
        game.events.emit('aid-wound',run.id,m.seq,before-game.player.hp);
      });
      panel.battle(demonName(id,lang),run.hp,run.max,label,0);
      return;
    }
    const attack=(oby?obyAttacks:attacks)[m.attack];
    const hit=pose.hit;
    panel.battle(demonName(id,lang),run.hp,run.max,
      hit<0?tx(attack[0],attack[1]):tx('Odsłonięty','Exposed'),t<healUntil?healAmount:0);
    if(oby){
      energy.setDepth(Math.max(boss.depth,game.player.y)+1);
      obyEffects(brush,front,action,m.attack);
    }else effects(brush,action,m.attack,rotate(1,0,-q));
    if(hit>=0&&seen<m.seq){
      seen=m.seq;
      if(hit<500&&pose.shapes.some(s=>danger(s,pos))){
        const before=game.player.hp;
        game.gryzelHurt(at,attack[2]+Math.floor(run.level*.3),oby?m.attack===0||m.attack===2:[0,1,2,6].includes(m.attack));
        game.events.emit('aid-wound',run.id,m.seq,before-game.player.hp);
        if(!oby&&m.attack===3){
          drain=recordDrain(m.seq,t,pos,before,knockedOut?0:game.player.hp);
          if(drain)pending=drain;
        }
      }
    }
    if(drain&&m.attack===3&&drain.seq===m.seq){
      energy.setDepth(Math.max(boss.depth,game.player.y)+1);
      droplets(front,drain.from,pose,t-drain.start,rotate(1,0,-q));
    }
  }
  // Only tilt the ground. Preserve actor heights on both Canvas and WebGL.
  // Temporary scales never affect movement, collisions or saved positions.
  type Actor=Phaser.GameObjects.Image|Phaser.GameObjects.Sprite|Phaser.GameObjects.Container;
  const saved=new Map<Actor,number>();
  function upright(){
    const c=game.cameras.main,k=c.zoomX/c.zoomY;
    for(const obj of game.children.list){
      if(!(obj as Actor).visible||!(obj.type==='Sprite'||obj.data?.get('chibiObraz')||
          obj.data?.get('nadGlowa')||obj.type==='Image'&&(obj as Phaser.GameObjects.Image).texture.key==='gryzel-portal'))continue;
      const o=obj as Actor;
      saved.set(o,o.scaleY);o.scaleY*=k;
    }
  }
  function restore(){for(const [obj,y] of saved)obj.scaleY=y;saved.clear()}
  game.events.on('prerender',upright);
  game.events.on('render',restore);
  game.events.on('update',frameUpdate);
  return {
    report,death:()=>death,
    command(){
      const {x,y}=meters(game.player),b=blows[0];
      return {op:'step',...brood?.report(),x,y,hp:game.player.hp,leech:report(),seq:b?.seq,idx:b?.idx,damage:b?.damage};
    },
    update(r:Run){
      const gained=(r.absorbed??0)-(run.absorbed??0);
      const lost=run.hp+gained-r.hp;
      if(run.stage==='run'&&r.stage==='win')death={x:boss.x,y:boss.y};
      run=r;stamp=performance.now();brood?.update(r,seat);
      // Only a confirmed shared HP drop can flinch the rig. Never change attack timing.
      if(lost>0&&r.hp>0&&(!impact||stamp-impactStart>=155)){
        impactStart=stamp;
        impact={kind:lost>=r.max*.085?3:hitCount++%4,age:0};
      }
      const p=r.squad[seat];
      if(gained>0){
        healAmount=(stamp<healUntil?healAmount:0)+gained;
        healUntil=stamp+940;
      }
      if(pending&&((p.drained??0)>=pending.seq||stamp-pending.start>3500))pending=undefined;
      if(blows.length&&p.last===blows[0].seq)blows.shift()!.confirm(p.applied??0);
      [r,...r.mobs].forEach((v,i)=>{
        const e=enemies[i];if(!e.active)return;
        if(!v.hp||r.stage!=='run'){e.ustawZycieFali(0,v.max);game.gryzelRemove(e);return}
        if(e.hp!==v.hp){e.ustawZycieFali(v.hp,v.max);e.walkaDo=game.time.now+3000}
      });
      if(r.stage!=='run'){g.clear();energy.clear();if(hud.dataset.stage!=='drop'&&hud.dataset.stage!=='scroll')panel.result(notice)}
    },
    drop:panel.drop,scroll:panel.scroll,
    status(text:string){notice=text;panel.result(text)},
    close(){game.events.emit('aid-run');brood?.close();game.events.off('prerender',upright);game.events.off('render',restore);restore();game.events.off('astral-retreat',defeat);game.events.off('update',frameUpdate);g.destroy();energy.destroy();game.textures.remove(key)}
  };
}
