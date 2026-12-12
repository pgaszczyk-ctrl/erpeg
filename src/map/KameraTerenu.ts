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
  private pending=0;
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
    const upright:Pivot[]=[], angles:number[]=[];
    const labels: Phaser.GameObjects.Container[]=[];
    const transparent=new Phaser.Display.Color(0,0,0,0);
    let drawing=false,clear=false,background=cam.backgroundColor;
    manager.getVisibleChildren=(children,camera)=>{
      const list=visible.call(manager,children,camera);
      const q=this.quarter;
      if(camera!==cam)return list;
      // Slime preUpdate happens before movement. Pin the whole label to the final sprite position.
      for(const obj of list){
        if(obj.type!=='Container' || !obj.data)continue;
        const owner=obj.getData('nadGlowa') as Pivot | undefined;
        if(owner)(obj as Phaser.GameObjects.Container).setPosition(owner.x,owner.y).setRotation(-q*step);
      }
      // Build screen-depth keys without touching Phaser's persistent display list.
      const keys=new Map<Phaser.GameObjects.GameObject,number>();
      if(q)for(const obj of list){
        const o=obj as Pivot & {plaski?:boolean};
        let d=o.depth;
        if(d> -1e7 && (d<999000 || o.type==='Text')){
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
      // Warp terrain and masks, but lift upright objects by their contact point only.
      const relief=this.relief;
      if(!drawing || !relief?.active)return list;
      const ground:Phaser.GameObjects.GameObject[]=[], objects:Pivot[]=[], masks:Phaser.GameObjects.GameObject[]=[];
      const renderer=scene.game.renderer as Phaser.Renderer.WebGL.WebGLRenderer;
      for(const obj of list){
        const o=obj as Pivot;
        if(o.depth< -1e7)ground.push(obj);
        else if(obj.type==='Container' && obj.data && obj.getData('nadGlowa'))labels.push(obj as Phaser.GameObjects.Container);
        else if(o.depth>=999000)masks.push(obj);
        else objects.push(o);
      }
      renderer.render(scene,ground,cam);
      background=cam.backgroundColor;cam.backgroundColor=transparent;clear=true;
      const moved:(Pivot|Phaser.GameObjects.Container)[]=[],orig:number[]=[];
      const v=cam.worldView, dx=cam.width/cam.zoomX,dy=cam.height/cam.zoomY;
      try{
        for(let i=0;i<objects.length+labels.length;i++){
          const o=i<objects.length ? objects[i] : labels[i-objects.length];
          const {x,y}='texture' in o && o.texture?.key.startsWith('bud09-') ? o.getData('podstawa')??o : o;
          const p=rotate(x-v.centerX,y-v.centerY,q);
          const u=p.x/dx+.5,t=p.y/dy+.5;
          if(u<0 || u>1 || t<0 || t>1)continue;
          const delta=(relief.destination(u,t)-t)*dy;
          if(Math.abs(delta)<.08)continue;
          moved.push(o);orig.push(o.x,o.y);
          const off=rotate(0,delta,-q);
          o.x+=off.x;o.y+=off.y;
        }
        relief.withoutRelief(()=>renderer.render(scene,objects,cam));
        // Labels share the same lift as their owner and are rendered over fog/night.
        if(labels.length){
          renderer.render(scene,masks,cam);
          relief.withoutRelief(()=>renderer.render(scene,labels,cam));
          return [];
        }
      }finally{
        for(let i=0;i<moved.length;i++){moved[i].x=orig[i*2];moved[i].y=orig[i*2+1];}
      }
      return masks;
    };
    manager.render=(renderer,list)=>{
      drawing=true;
      try{render.call(manager,renderer,list);}
      finally{
        labels.length=0;
        drawing=false;
        if(clear){cam.backgroundColor=background;clear=false;}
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
    return this.pending=(this.pending+n)&3;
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
