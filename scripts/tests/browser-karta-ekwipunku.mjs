// VITE_TEST=1 npm run build. Anonymous test map. No network saves.
import {preview} from 'vite';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const out='work/plecak';
await mkdir(out,{recursive:true});
const host='http://127.0.0.1:4186';
const srv=await preview({build:{outDir:process.env.TEST_DIST||'dist'},preview:{host:'127.0.0.1',port:4186,strictPort:true}});
const b=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,args:['--no-sandbox','--enable-unsafe-swiftshader']});
try {
for(const [width,height] of [[864,390],[390,844],[1280,800],[740,330]]) {
  const mobile=width<960;
  const page=await b.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,locale:'pl-PL'});
  page.setDefaultTimeout(16000);
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  await page.route('**/*',r=>new URL(r.request().url()).origin===host?r.continue():r.abort());
  await page.goto(host+'/?makieta=rury&lang=pl&ostrosc=1');
  await page.waitForFunction(()=>{const s=window.__game?.scene.getScene('game');return s?.player && s.firstViewReady() && s.ludzik3d?.gotowy && document.getElementById('loading-map')?.hidden!==false},null,{timeout:160000});
  await page.evaluate(()=>{
    const s=window.__game.scene.getScene('game'),ui=window.__game.scene.getScene('ui'),g=window.__gear;
    s.noHurtUntil=Infinity;s.lingerUntil=0;s.protectUntil=0;
    g.bag=[{item:'siekiera'},{item:'mlot_burzowy'},{item:'mlot_dwureczny'},{item:'rope_dart'},{goods:'owoce',counts:{jablko:4,sliwka:8}}];
    g.equip.bron='miecz_rekruta';g.equip.dystans=null;
    ui.openCharacter('eq');
  });
  const click=async selector=>mobile?page.locator(selector).tap():page.locator(selector).click();
  const bag=i=>'#character [data-zone=bag][data-key="'+i+'"]';
  const nos='[data-akcja=nos],[data-akcja=plecak]',kosz='[data-akcja=wyrzuc]';
  const gdzie=()=>page.locator(nos).getAttribute('data-akcja');
  assert.equal(await page.locator('.k-zablokowane span').count(),10);
  assert.equal(await page.locator('.k-zablokowane [data-zone],.k-zablokowane button').count(),0);
  assert(await page.locator('.k-zablokowane').isVisible());
  assert.equal(await page.locator('.sl-bag [data-zone=bag]').count(),20);
  await click(bag(1));
  await page.waitForTimeout(300);
  await page.screenshot({path:out+'/'+width+'.png'});
  assert.equal(await gdzie(),'nos');
  const top=await page.locator(nos).boundingBox();
  if (width===864 || width===390) {
    const rect=await page.locator('.k-opis').boundingBox();
    const cdp=await page.context().newCDPSession(page);
    const swipe=(type,f)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{
      x:rect.x+rect.width*(width===390?f:.5),y:rect.y+rect.height*(width===390?.5:f),id:1
    }]});
    await swipe('touchStart',.8);
    await swipe('touchMove',.5);
    await swipe('touchMove',.2);
    await swipe('touchEnd',0);
    await page.waitForTimeout(600);
    assert(await page.locator('.k-opis').evaluate(a=>a.scrollTop>0));
  } else await page.locator('.k-opis').evaluate(a=>a.scrollTop=a.scrollHeight);
  assert.deepEqual(top,await page.locator(nos).boundingBox());
  await click(nos);
  assert.equal(await gdzie(),'plecak');
  await click(nos);
  assert.equal(await gdzie(),'nos');
  await click(nos);
  await click(kosz);
  await page.screenshot({path:out+'/'+width+'-confirm.png'});
  await click('.k-potwierdz .c-muted');
  assert.equal(await page.evaluate(()=>window.__gear.equip.bron),'mlot_burzowy');
  await click(kosz);
  await click('.k-tak');
  assert.equal(await page.evaluate(()=>window.__gear.equip.bron),'kijek');
  await click('#character [data-zone=eq][data-key=bron]');
  assert(await page.locator(kosz).isEnabled(),'trash is never greyed out');
  await click(kosz);
  assert((await page.locator('.k-potwierdz').innerText()).includes('Kijek'));
  await click('.k-potwierdz .c-muted');
  assert.equal(await page.evaluate(()=>window.__gear.equip.bron),'kijek');
  await click(bag(4));
  await click(kosz);
  await click('.k-tak');
  if(width===864) await page.waitForTimeout(5500);
  await page.evaluate(()=>{
    const s=window.__game.scene.getScene('game');
    window.dropTime=performance.now();
    window.result=[];
    s.events.on('postupdate',()=>{
      if(window.result.length===2)return;
      const n=window.__gear.bag.length-4;
      while(window.result.length<n)window.result.push(performance.now()-window.dropTime);
    });
    document.querySelector('.k-valve').click();
    window.drops=s.pickups.filter(i=>i.getData('zKufra'));
  });
  await page.waitForTimeout(1200);
  const state=await page.evaluate(()=>window.drops.map(i=>[i.active,i.visible,i.getData('gotowyAt')-window.dropTime]));
  console.log(width,'ground',state);
  assert.equal(state.length,2);
  assert(state.every(([active,visible,ms])=>active&&visible&&ms>=5000&&ms<5300));
  await page.waitForFunction(()=>window.result.length===2);
  const items=await page.evaluate(()=>({times:window.result,slots:window.__gear.bag.slice(4)}));
  console.log(width,items);
  assert(items.times.every(t=>t>=5000));
  assert(items.slots.some(s=>s.item==='mlot_burzowy'));
  assert(items.slots.some(s=>s.goods==='owoce'&&s.counts.jablko===4&&s.counts.sliwka===8));
  assert.deepEqual(errors,[]);
  await page.close();
}
}finally{await b.close();await srv.close()}
