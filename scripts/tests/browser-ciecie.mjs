// TEST build. Level one with a recruit's sword. No login, network or persistent writes.
import { preview } from 'vite';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const out='work/ciecie';
await mkdir(out,{recursive:true});
const host='http://127.0.0.1:4197';
const server=await preview({build:{outDir:process.env.TEST_DIST||'dist'},preview:{host:'127.0.0.1',port:4197,strictPort:true}});
const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,args:['--no-sandbox','--enable-unsafe-swiftshader']});
try {
for(const [width,height] of [[864,390],[390,844]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,locale:'pl-PL'});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  await page.route('**/*',r=>new URL(r.request().url()).origin===host?r.continue():r.abort());
  if(process.env.MOCK_MAP){
    const ring=[0,0,6000,0,0,6000,-6000,0];
    await page.route('**/map/lublin.json',r=>r.fulfill({json:{unitsPerM:1.92,w:6000,h:6000,bounds:{minLat:51.2187,maxLat:51.24681,minLon:22.5108,maxLon:22.55564},boundary:[ring],areas:[['grass',ring]],lines:[['minor',0,[0,3000,6000,0],'Test']],buildings:[],pois:[],towns:[['Lublin',3000,3000]]}}));
    await page.route('**/map/world.json',r=>r.fulfill({json:{lublin:[],towns:[],edges:[]}}));
  }
  await page.clock.setFixedTime(new Date('2026-12-15T11:00:00Z'));
  await page.goto(host+'/?makieta=rury&lang=pl&pora=zima&pogoda=snieg&snieg=26&ostrosc=1');
  await page.waitForFunction(()=>{const s=window.__game?.scene.getScene('game');return s?.player && s.firstViewReady() && s.ludzik3d?.gotowy && document.getElementById('loading-map')?.hidden!==false},null,{timeout:160000});
  const result=await page.evaluate(()=>{
    const s=window.__game.scene.getScene('game'),h=s.ludzik3d,p=s.player,g=window.__gear,l=s.ludzieChibi;
    s.noHurtUntil=Infinity;s.lingerUntil=0;s.protectUntil=0;
    const wymiany=[], aktualny=h.image.texture.key;
    // Force the former eight-second timeout. No worker message can arrive inside this task.
    h.start=performance.now()-15000;
    for(const id of ['luk_rekruta','stalowy','luk_rekruta','miecz_rekruta']){
      g.equip.bron=id;s.applySkill();h.update(p,.016);
      wymiany.push([p.visible,h.image.visible,h.image.texture.key,s.textures.exists(aktualny)]);
    }
    const a=s.add.sprite(p.x+25,p.y,p.texture.key,p.frame.name).setData('chibiLudz',{o:{styl:'A',fryz:'krotkie',kolory:{skora:'#efba91',wlosy:'#833317',mundur:'#179fa5',spodnie:'#643d25'}},H:24});
    l.nastepnySkan=0;l.update();
    const tymczasowy=a.visible&&!a.isCropped;
    window.probaNpc=a;
    const slady=[];
    for(const kat of [0,Math.PI/2,Math.PI,-Math.PI/2]) {
      h.atakuj(kat);h.update(p,.016);s.oprawa.update();
      const start=h.smuga.length;
      for(let j=0;j<5;j++)h.update(p,.05);
      s.oprawa.update();
      slady.push([start,h.smuga.length,h.smuga.every(k=>[k.x,k.y,k.ix,k.iy].every(Number.isFinite))]);
    }
    return {wymiany,aktualny,tymczasowy,slady};
  });
  console.log(width,result);
  assert(result.wymiany.every(([stary,nowy,key,istnieje])=>!stary&&nowy&&key===result.aktualny&&istnieje));
  assert(result.tymczasowy);
  assert(result.slady.every(([a,b,ok])=>a>=2&&b>a&&ok));
  await page.waitForFunction(()=>{
    const s=window.__game.scene.getScene('game'),a=window.probaNpc,n=s.ludzieChibi.sloty.get(a);
    return n?.img.visible&&a.isCropped&&n.img.texture.key.startsWith('chibi:')&&!s.ludzik3d.cios;
  },null,{timeout:30000});
  const stan=await page.evaluate(old=>{
    const s=window.__game.scene.getScene('game'),h=s.ludzik3d;
    const n=[...s.ludzieChibi.sloty].filter(([a])=>a.visible&&s.cameras.main.worldView.contains(a.x,a.y));
    return {old:s.textures.exists(old),legacy:s.player.visible,nowy:h.image.visible,npc:n.length,drawn:n.filter(([a,k])=>k.img.visible||!a.isCropped).length};
  },result.aktualny);
  console.log(width,stan);
  assert(!stan.old&&!stan.legacy&&stan.nowy&&stan.npc===stan.drawn);
  await page.evaluate(()=>{
    const s=window.__game.scene.getScene('game'),h=s.ludzik3d;
    s.cameras.main.setZoom(4);
    h.ostatniCios=-Infinity;h.atakuj(Math.PI/2-s.kameraTerenu.quarter*Math.PI/2);
    h.update(s.player,.01);for(let i=0;i<4;i++)h.update(s.player,.05);
    h.zamroz(1800);s.oprawa.update();s.scene.pause();
  });
  await page.waitForTimeout(500);
  await page.screenshot({path:out+'/'+width+'.png'});
  assert.deepEqual(errors,[]);
  await page.close();
}
}finally{await browser.close();await server.close()}
