// Regenerate after changing creature models. Three poses per creature at H=20, feet at (24,34).
import { createServer } from 'vite';
import { PNG } from 'pngjs';
import { writeFileSync } from 'node:fs';
const server = await createServer({ configFile:false, server:{middlewareMode:true,watch:null,hmr:false}, optimizeDeps:{noDiscovery:true} });
try {
  const {renderuj} = await server.ssrLoadModule('/src/chibi/rysownik.ts');
  const {START_STWOROW} = await server.ssrLoadModule('/src/chibi/strojeStworow.ts');
  const entries = Object.entries(START_STWOROW);
  const png = new PNG({width:48*12,height:48*Math.ceil(entries.length/4)});
  png.data.fill(0);
  for(const [i,[name,{o}]] of entries.entries()) for(const pose of [0,1,2]){
    const f=renderuj(pose ? {...o,chod:1} : o, Math.PI/6, pose===2?.75:pose/4,20);
    const x0=(3*i+pose)%12*48, y0=Math.floor(i/4)*48;
    let count=0;
    for(let y=0;y<f.h;y++) for(let x=0;x<f.w;x++){
      const n=(y*f.w+x)*4;
      if(!f.px[n+3])continue;
      const dx=x+24-Math.round(f.ox),dy=y+34-Math.round(f.oy);
      if(dx<0||dy<0||dx>=48||dy>=48)throw Error('cropped '+name);
      png.data.set(f.px.subarray(n,n+4),((y0+dy)*png.width+x0+dx)*4);
      count++;
    }
    if(!count)throw Error('empty '+name);
  }
  writeFileSync('src/chibi/start-stworow.png',PNG.sync.write(png));
  console.log(entries.length,'creatures,',entries.length*3,'frames');
} finally { await server.close(); }
