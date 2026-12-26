import Phaser from 'phaser';
import { SKALA_POSTACI } from '../skala';
import { STOPY_PX } from '../content/wyglad';
import { OSTROSC } from '../screen';
import { Rzezba } from './Rzezba';
import { rotate } from './obrot';
import type { Terrain } from './terrain';

type Camera = Phaser.Cameras.Scene2D.Camera & {quarter?:number};
type Pivot = Phaser.GameObjects.Image | Phaser.GameObjects.Sprite | Phaser.GameObjects.Text;
const step = Math.PI / 2;

/** View only. Map, physics, the minimap and serialized positions keep their own axes. */
export class KameraTerenu {
  readonly relief?:Rzezba;
  readonly cam:Camera;
  private pending=0;
  // The milestone modal sleeps the loop. Its compass already shows the next frame's orientation.
  get nextQuarter(){return this.pending;}
  get quarter(){return this.cam.quarter ?? 0;}

  constructor(scene:Phaser.Scene,terrain:Terrain,hero:()=>{x:number;y:number}|undefined,initial=0){
    const manager=scene.cameras as unknown as Pick<Phaser.Cameras.Scene2D.CameraManager,'main'|'getVisibleChildren'> & {
      render(renderer:Phaser.Renderer.Canvas.CanvasRenderer|Phaser.Renderer.WebGL.WebGLRenderer,list:Phaser.GameObjects.DisplayList):void;
    };
    const cam=this.cam=manager.main as Camera;
    if(scene.game.renderer.type===Phaser.WEBGL)this.relief=new Rzezba(scene,terrain);
    const pre=cam.preRender, visible=manager.getVisibleChildren, render=manager.render;
    cam.preRender=()=>{
      pre.call(cam);
      // Phaser 4 worldView ignores rotation. The chunk loader needs the actual bounds.
      const v=cam.worldView;
      if(this.quarter&1)v.setTo(v.centerX-v.height/2,v.centerY-v.width/2,v.height,v.width);
      const p=hero();
      if(p)this.relief?.update(p.x,p.y);
    };
    const upright:Pivot[]=[], angles:number[]=[];
    const moved:(Pivot|Phaser.GameObjects.Container)[]=[],orig:number[]=[];
    let drawing=false;
    manager.getVisibleChildren=(children,camera)=>{
      const list=visible.call(manager,children,camera);
      const q=this.quarter;
      if(camera!==cam)return list;
      // Slime preUpdate happens before movement. Pin the whole label to the final sprite position.
      for(const obj of list){
        if(obj.type!=='Container' || !obj.data)continue;
        const owner=obj.getData('nadGlowa') as Pivot | undefined;
        if(owner)(obj as Phaser.GameObjects.Container).setPosition(owner.x,owner.y).setRotation(-q*step);
        else if(obj.getData('dymek'))(obj as Phaser.GameObjects.Container).setRotation(-q*step);
      }
      // Build screen-depth keys without touching Phaser's persistent display list.
      const keys=new Map<Phaser.GameObjects.GameObject,number>();
      if(q)for(const obj of list){
        const o=obj as Pivot & {plaski?:boolean};
        let d=o.depth;
        if(d> -1e7 && (d<999000 || o.type==='Text' || o.data?.get('upright'))){
          const building=o.texture?.key.startsWith('bud09-');
          if(!building && d<900000 && Math.abs(d-o.y)<120)d=(q===1?o.x:q===2?-o.y:-o.x)+(d-o.y);
          if(!building && !o.plaski && (o.originX || o.originY) && (!o.rotation || o.texture?.key.startsWith('drz09-')) &&
            (o.type==='Sprite'||o.type==='Image'||o.type==='Text')){
            angles.push(o.rotation);
            o.rotation-=q*step;
            upright.push(o);
          }
        }
        keys.set(obj,d);
      }
      if(q)list.sort((a,b)=>keys.get(a)!-keys.get(b)!);
      const relief=this.relief;
      if(!drawing || !relief?.active)return list;
      const player=hero();
      for(const obj of list){
        if(obj.type!=='Image' && obj.type!=='Sprite')continue;
        const o=obj as Phaser.GameObjects.Image|Phaser.GameObjects.Sprite;
        if(o===player || o.depth>=980000)continue;
        const key=o.texture.key;
        if(key.startsWith('chunk-')){
          relief.attach(o as Phaser.GameObjects.Image);
          continue;
        }
        const house=key.startsWith('bud09-')||key.startsWith('bryla-'),tree=key.startsWith('drz09-');
        const hd=key.startsWith('hd-');
        // LudzieChibi hides the source sprite with a zero crop and draws a separate image.
        const chibi=o.data && o.getData('chibiObraz');
        const person=chibi || hd || o.type==='Sprite';
        if(!house && !tree && !person && !key.startsWith('stojacy-'))continue;
        const base=house ? o.getData('podstawa')??o : o;
        const {amount,fog}=relief.delta(base.x,base.y);
        if(!amount)continue;
        // Wysokie projects individual walls. Even a small whole-image scale
        // would move the ends of a long block relative to the pavement.
        if(house){
          relief.scenery(o,fog,Math.abs(amount)*126);
          continue;
        }
        moved.push(o);orig.push(o.x,o.y,o.scaleX,o.scaleY);
        const cap=person ? .14 : .18;
        const factor=1+cap*amount;
        let foot=0;
        if(chibi)foot=o.getData('chibiStopa')*o.scaleY;
        else if(hd && o.frame.height===64)foot=(STOPY_PX-o.displayOriginY)*o.scaleY;
        else if(person && 'kind' in o)foot=8*SKALA_POSTACI;
        o.x+=Math.sin(o.rotation)*foot*(factor-1);
        o.y-=Math.cos(o.rotation)*foot*(factor-1);
        o.scaleX*=factor;o.scaleY*=factor;
        relief.scenery(o,person?Math.round(fog*.5):fog,Math.abs(amount)*(person?79:89));
      }
      return list;
    };
    manager.render=(renderer,list)=>{
      drawing=true;
      try{render.call(manager,renderer,list);}
      finally{
        drawing=false;
        this.relief?.restore();
        for(let i=0;i<moved.length;i++){
          const o=moved[i],k=i*4;
          o.x=orig[k];o.y=orig[k+1];o.scaleX=orig[k+2];o.scaleY=orig[k+3];
        }
        moved.length=orig.length=0;
        for(let i=0;i<upright.length;i++)upright[i].rotation=angles[i];
        angles.length=upright.length=0;
      }
    };
    scene.events.once('shutdown',()=>{
      cam.preRender=pre;
      manager.getVisibleChildren=visible;
      manager.render=render;
    });
    // Apply at the frame boundary so culling, facades and controls see the same angle.
    this.pending=initial&3;
    const apply=()=>{
      if(cam.quarter===this.pending)return;
      const v=cam.worldView;
      if((this.quarter^this.pending)&1)v.setTo(v.centerX-v.height/2,v.centerY-v.width/2,v.height,v.width);
      cam.quarter=this.pending;
      cam.setRotation(this.quarter*step);
    };
    apply();
    scene.events.on('preupdate',apply);
    scene.events.once('shutdown',()=>scene.events.off('preupdate',apply));
  }
  turn(n=1){
    this.pending=(this.pending+n)&3;
    this.cam.emit('quarter-change', this.pending);
    return this.pending;
  }
  screenToWorld(sx:number,sy:number){
    const c=this.cam,u=sx*OSTROSC/c.width,v=sy*OSTROSC/c.height;
    const p=rotate((u-.5)*c.width,(v-.5)*c.height,-this.quarter);
    const x=c.worldView.centerX+p.x/c.zoomX,y=c.worldView.centerY+p.y/c.zoomY;
    return {x,y};
  }
  worldToScreen(x:number,y:number){
    const c=this.cam;
    const p=rotate((x-c.worldView.centerX)*c.zoomX,(y-c.worldView.centerY)*c.zoomY,this.quarter);
    return {x:(.5*c.width+p.x)/OSTROSC,y:(.5*c.height+p.y)/OSTROSC};
  }
}
