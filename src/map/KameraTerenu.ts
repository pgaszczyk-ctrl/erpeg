import Phaser from 'phaser';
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
      if(p)this.relief?.update(this.quarter,p.x,p.y);
    };
    const upright:Pivot[]=[];
    manager.getVisibleChildren=(children,camera)=>{
      const list=visible.call(manager,children,camera);
      const q=this.quarter;
      if(!q||camera!==cam)return list;
      // Build screen-depth keys without touching Phaser's persistent display list.
      const keys=new Map<Phaser.GameObjects.GameObject,number>();
      for(const obj of list){
        const o=obj as Pivot & {plaski?:boolean};
        let d=o.depth;
        if(d> -1e7 && (d<999000 || o.type==='Text')){
          const building=o.texture?.key.startsWith('bud09-');
          if(building)d=q===1?o.x+o.displayWidth:q===2?-o.y:-o.x;
          else if(d<900000 && Math.abs(d-o.y)<120)d=(q===1?o.x:q===2?-o.y:-o.x)+(d-o.y);
          if(!building && !o.plaski && (o.originX || o.originY) && !o.rotation &&
            (o.type==='Sprite'||o.type==='Image'||o.type==='Text')){
            o.rotation=-q*step;
            upright.push(o);
          }
        }
        keys.set(obj,d);
      }
      return list.sort((a,b)=>keys.get(a)!-keys.get(b)!);
    };
    manager.render=(renderer,list)=>{
      try{render.call(manager,renderer,list);}
      finally{
        for(const o of upright)o.rotation=0;
        upright.length=0;
      }
    };
    scene.events.once('shutdown',()=>{
      cam.preRender=pre;
      manager.getVisibleChildren=visible;
      manager.render=render;
    });
    this.turn(initial);
  }
  turn(n=1){
    this.cam.quarter=(this.quarter+n)&3;
    this.cam.setRotation(this.quarter*step);
    return this.quarter;
  }
  screenToWorld(sx:number,sy:number){
    const c=this.cam,u=sx*OSTROSC/c.width,v=sy*OSTROSC/c.height;
    const p=rotate((u-.5)*c.width,((this.relief?.source(u,v)??v)-.5)*c.height,-this.quarter);
    return {x:c.worldView.centerX+p.x/c.zoomX,y:c.worldView.centerY+p.y/c.zoomY};
  }
  worldToScreen(x:number,y:number){
    const c=this.cam,p=rotate((x-c.worldView.centerX)*c.zoomX,(y-c.worldView.centerY)*c.zoomY,this.quarter);
    const u=.5+p.x/c.width,v=.5+p.y/c.height;
    return {x:u*c.width/OSTROSC,y:(this.relief?.destination(u,v)??v)*c.height/OSTROSC};
  }
}
