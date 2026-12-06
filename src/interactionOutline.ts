import Phaser from 'phaser';

/** Trace the current visible frame, including animated canvas atlases used by 3D residents.
 * Sample only the selected body, at map-pixel resolution, rather than its padded sprite box. */
export class InteractionOutline {
  private canvas = document.createElement('canvas');
  private context = this.canvas.getContext('2d', { willReadFrequently: true })!;
  private body?: Phaser.GameObjects.Sprite | Phaser.GameObjects.Image;
  private frame?: Phaser.Textures.Frame;
  private sampledAt = -Infinity;
  private pixels: Uint8ClampedArray<ArrayBufferLike> = new Uint8ClampedArray();
  private cache = new WeakMap<Phaser.Textures.Frame, Record<string, { px: Uint8ClampedArray; at: number }>>();

  draw(scene: Phaser.Scene, g: Phaser.GameObjects.Graphics, x: number, y: number, alpha: number,
    opts: { body?: Phaser.GameObjects.Sprite | Phaser.GameObjects.Image | null; szukaj?: boolean; pomin?: Phaser.GameObjects.GameObject[] } = {}): number | null {
    const obraz = (o: Phaser.GameObjects.GameObject): o is Phaser.GameObjects.Sprite | Phaser.GameObjects.Image =>
      (o instanceof Phaser.GameObjects.Sprite || o instanceof Phaser.GameObjects.Image) && o.visible && o.alpha > 0 && !o.isCropped;
    let body = opts.body ?? [...scene.children.list].reverse().find((o): o is Phaser.GameObjects.Sprite | Phaser.GameObjects.Image =>
      obraz(o) && Math.abs(o.x-x)<.1 && Math.abs(o.y-y)<.1 && o.displayHeight > 6 && o.displayWidth > 3);
    // Objects (stairs, a signpost, a chest, an ore rock…): the smallest picture standing on the spot – its own outline,
    // never a box round the tile (owner, 28 Nov 2026: „obwódka wokół kwadratu jest dziwna”).
    if (!body && opts.szukaj) {
      let best = Infinity;
      for (const o of scene.children.list) {
        if (!obraz(o) || Math.abs(o.x - x) > 50 || Math.abs(o.y - y) > 60 || opts.pomin?.includes(o) || o.depth < -1e6) continue;
        const w = o.displayWidth, h = o.displayHeight;
        if (w < 2 || h < 2 || w > 90 || h > 90) continue;
        const b = o.getBounds();
        if (x < b.left - 1 || x > b.right + 1 || y < b.top - 1 || y > b.bottom + 3) continue;
        if (w * h < best) { best = w * h; body = o; }
      }
    }
    if (!body) return null;
    const f=body.frame, sx=Math.abs(body.scaleX), sy=Math.abs(body.scaleY);
    const w=Math.max(1,Math.ceil(f.cutWidth*sx)), h=Math.max(1,Math.ceil(f.cutHeight*sy));
    // Read the picture only when the target, its frame or its size changes (bug report 80 follow-up: re-reading it
    // 24 times a second cost ~12 % of a phone frame; the 3D atlases that changed in place are gone, chibi frames are
    // separate textures). A slow refresh stays for canvases redrawn in place.
    if(body!==this.body||f!==this.frame||w!==this.canvas.width||h!==this.canvas.height||scene.time.now-this.sampledAt>=2000){
      // Walking people swap between a few frames: each frame's pixels are read once and remembered.
      const key=`${w}x${h}`, cached=this.cache.get(f);
      const old=cached?.[key];
      if(old&&scene.time.now-old.at<2000)this.pixels=old.px;
      else{
        this.canvas.width=w; this.canvas.height=h;
        this.context.drawImage(f.source.image as CanvasImageSource,f.cutX,f.cutY,f.cutWidth,f.cutHeight,0,0,w,h);
        this.pixels=this.context.getImageData(0,0,w,h).data;
        const c=cached??{};c[key]={px:this.pixels,at:scene.time.now};if(!cached)this.cache.set(f,c);
      }
      this.body=body;this.frame=f;this.sampledAt=scene.time.now;
    }
    const pixels=this.pixels;
    const solid=(i:number,j:number)=>i>=0&&j>=0&&i<w&&j<h&&pixels[(j*w+i)*4+3]>=64;
    const left=body.x-body.displayOriginX*sx+f.x*sx, top=body.y-body.displayOriginY*sy+f.y*sy;
    const px=(i:number)=>body.flipX?body.x-(left+i-body.x):left+i;
    const py=(j:number)=>body.flipY?body.y-(top+j-body.y):top+j;
    let head=Infinity;
    g.lineStyle(.7,0xffd36a,alpha).beginPath();
    for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(solid(i,j)) {
      head=Math.min(head,py(j),py(j+1));
      const edge=(a:number,b:number,c:number,d:number)=>{g.moveTo(px(a),py(b));g.lineTo(px(c),py(d));};
      if(!solid(i,j-1))edge(i,j,i+1,j);
      if(!solid(i,j+1))edge(i,j+1,i+1,j+1);
      if(!solid(i-1,j))edge(i,j,i,j+1);
      if(!solid(i+1,j))edge(i+1,j,i+1,j+1);
    }
    g.strokePath();
    return Number.isFinite(head)?head:null;
  }
}
