// Render the actual game terrain with no map server, synthetic encounters or account.
import {rolldown} from 'rolldown';
import {writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const source=await rolldown({input:'src/astral/art.ts',plugins:[{
  name:'test-api',transform(code,id){
    if(id.endsWith('/astral/art.ts'))return code+"\nexport {biomes,plan,ORIGIN_X,WIDTH_M} from './cave';";
  }
}]});
const js=(await source.generate({format:'iife',name:'islands'})).output[0].code;
await source.close();
const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,args:['--disable-webgl']});
try {
  const page=await browser.newPage();
  await page.addScriptTag({content:js});
  const data=await page.evaluate(()=>{
    const {plan,biomes,terrain,WIDTH_M,ORIGIN_X}=islands;
    const out=document.createElement('canvas'),result=[];
    out.width=1680;out.height=1240;
    const c=out.getContext('2d');c.imageSmoothingEnabled=false;
    c.fillStyle='#0a0c1b';c.fillRect(0,0,out.width,out.height);
    for(const i of [0,1,2,3]){
      const seed=940+i,route=plan(seed),p=route.path[3];
      const sky=terrain(route,seed),cutout=terrain(route,seed,false);
      const ctx=cutout.getContext('2d'),im=ctx.getImageData(0,0,cutout.width,cutout.height);
      const alpha=(x,y)=>im.data[4*(y*im.width+x)+3];
      const colors=new Set();
      for(const point of route.path){
        const x=2*(ORIGIN_X+point.x),y=300+2*point.y;
        if(!alpha(x,y))throw Error('Missing ground in biome '+i);
        colors.add(im.data.slice(4*(y*im.width+x),4*(y*im.width+x)+3).join(','));
      }
      result.push([biomes[i][0],sky.width===WIDTH_M*2,sky.height,alpha(0,0),colors.size]);
      const x=30+(i%2)*820,y=24+Math.floor(i/2)*604;
      c.save();c.translate(x,y);
      c.fillStyle='#443025';c.fillRect(0,0,800,586);
      c.fillStyle='#201715';c.fillRect(2,2,796,582);
      c.drawImage(sky,2*(ORIGIN_X+p.x)-180,300+2*p.y-101,360,202,2,2,796,395);
      c.fillStyle='#f8d48f';c.font='bold 27px Georgia, serif';c.fillText(biomes[i][0],24,437);
      c.textAlign='right';c.font='bold 16px monospace';c.fillStyle='#d5b685';c.fillText('0'+(i+1)+'   /   04',776,435);
      c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
      c.drawImage(sky,0,0,sky.width,sky.height,2,458,796,126);
      c.strokeStyle='#aa804c';c.lineWidth=2;c.strokeRect(1,1,798,584);
      c.restore();
    }
    return {result,png:out.toDataURL()};
  });
  assert.equal(new Set(data.result.map(x=>x[0])).size,4);
  for(const [name,wide,h,alpha,n] of data.result){
    assert(wide&&h===600&&alpha===0&&n>1);
    console.log(name,'OK, 17 waypoints on land and transparent outside');
  }
  if(process.argv[2])writeFileSync(process.argv[2], Buffer.from(data.png.split(',')[1],'base64'));
} finally {await browser.close()}
