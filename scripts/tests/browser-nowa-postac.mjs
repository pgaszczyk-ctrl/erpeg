// New-character screen (owner, 7 Dec 2026): difficulty carousel (mouse, keys, swipe), captions PL/EN, fits 360×640
// without horizontal scroll, pixel-art figure redrawn on each visit. Then the typed dialog (paragraph skip).
// Needs `npx vite build` first. Screens in work/nowa-postac/.
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {preview} from 'vite';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
await mkdir('work/nowa-postac',{recursive:true});
const PORT=Number(process.env.PORT||4181);
const server=await preview({preview:{host:'127.0.0.1',port:PORT,strictPort:true}});
const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,args:['--no-sandbox','--enable-unsafe-swiftshader']});
const fail=[];
try {
for (const [name,width,height,mobile,lang] of [['tel-360',360,640,true,'pl'],['tel-390-en',390,844,true,'en'],['komputer',1280,800,false,'pl']]) {
  const context=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:2,locale:lang==='en'?'en-GB':'pl-PL'});
  await context.route('**/*.supabase.co/**',r=>r.fulfill({json:[]}));
  const page=await context.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message+' @ '+(e.stack||'').split('\n').slice(0,4).join(' < ')));
  await page.goto(`http://127.0.0.1:${PORT}/?lang=${lang}#nowa`);
  const cards=page.locator('#menu .m-wariant');
  await cards.first().waitFor({timeout:60000});
  await page.waitForFunction(()=>[...document.querySelectorAll('.m-wariant img')].every(i=>i.complete&&i.naturalWidth>0));
  // The figure: computed, crisp, a whole number of CSS px per pixel.
  await page.waitForFunction(()=>{const c=document.querySelector('.m-rekrut');return c&&c.width>4&&c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v>0);},null,{timeout:30000});
  const fig=await page.locator('.m-rekrut').evaluate(c=>({w:c.width,h:c.height,cw:c.getBoundingClientRect().width,ch:c.getBoundingClientRect().height,r:getComputedStyle(c).imageRendering,data:c.toDataURL()}));
  assert.equal(fig.r,'pixelated');
  assert.equal(fig.cw%fig.w,0,'figure scaled by a whole number');
  // Default = Normal, in the middle and bigger.
  const sel=()=>page.evaluate(()=>document.querySelector('.m-wariant[aria-pressed="true"]')?.dataset.wariant);
  assert.equal(await sel(),'przygoda');
  const caps=await page.locator('.m-wariant-podpis').allTextContents();
  assert.deepEqual(caps, lang==='en'?["child's play",'onward to adventure!','a challenge for the ambitious']:['dziecięco łatwo','naprzód, przygodo!','wyzwanie dla ambitnych']);
  const sizes=await page.evaluate(()=>[...document.querySelectorAll('.m-wariant')].map(b=>b.getBoundingClientRect().width));
  assert.ok(sizes[1]>sizes[0]*1.25,'middle card bigger');
  // No horizontal scroll anywhere.
  const scroll=await page.evaluate(()=>({doc:document.documentElement.scrollWidth,win:innerWidth,menu:document.querySelector('#menu').scrollWidth}));
  assert.ok(scroll.doc<=scroll.win+1&&scroll.menu<=scroll.win+1,`no horizontal scroll ${JSON.stringify(scroll)}`);
  await page.screenshot({path:`work/nowa-postac/${name}-menu.png`,fullPage:false});
  await page.locator('.m-warianty').screenshot({path:`work/nowa-postac/${name}-karuzela.png`});
  const stage=page.locator('.m-podium'), actions=page.locator('.m-portret-akcje');
  assert.equal(await stage.locator('button').count(),0);
  assert.deepEqual(await actions.locator('[data-plec]').allTextContents(),lang==='pl'?['♂ Pan','♀ Pani']:['♂ Sir','♀ Lady']);
  await actions.locator('[data-plec=m]').click();
  await actions.locator('[data-akcja=marsz]').click();
  assert.equal(await actions.locator('[data-akcja=marsz]').getAttribute('aria-pressed'),'true');
  const rect=await stage.boundingBox(),sx=rect.x+rect.width*.1,sy=rect.y+50;
  const cdp=await context.newCDPSession(page);
  const touch=(type,x)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y:sy,id:1}]});
  if(mobile)await touch('touchStart',sx);
  else {await page.mouse.move(sx,sy);await page.mouse.down()}
  const angles=new Set();
  for(let n=1;n<=26;n++){
    const dx=sx+n*rect.width*.72/24;
    if(mobile)await touch('touchMove',dx);else await page.mouse.move(dx,sy);
    angles.add(await stage.getAttribute('aria-valuenow'));
  }
  if(mobile)await touch('touchEnd',0);else await page.mouse.up();
  assert.ok(angles.size>12,'free rotation beyond the old eight poses');
  await actions.locator('[data-akcja=los]').click();
  assert.equal(await actions.locator('[data-plec=m]').getAttribute('aria-checked'),'true');
  // Click on the side card.
  await page.locator('.m-wariant[data-wariant="hardkor"]').click();
  await page.waitForTimeout(300);
  assert.equal(await sel(),'hardkor');
  assert.match(await page.locator('.m-wariant-ostrzezenie').textContent(),/EXP|XP/);
  // Keys.
  await page.locator('.m-wariant[aria-pressed="true"]').focus();
  await page.keyboard.press('ArrowLeft');await page.keyboard.press('ArrowLeft');
  assert.equal(await sel(),'rodzinny');
  await page.keyboard.press('ArrowRight');
  assert.equal(await sel(),'przygoda');
  // Swipe (pointer drag to the left = next card).
  const box=await page.locator('.m-warianty-rzad').boundingBox();
  const y=box.y+box.height/3, x=box.x+box.width/2;
  await page.dispatchEvent('.m-warianty-rzad','pointerdown',{clientX:x,clientY:y,pointerId:5,bubbles:true});
  await page.dispatchEvent('.m-warianty-rzad','pointermove',{clientX:x-60,clientY:y+3,pointerId:5,bubbles:true});
  await page.dispatchEvent('.m-warianty-rzad','pointerup',{clientX:x-60,clientY:y+3,pointerId:5,bubbles:true});
  assert.equal(await sel(),'hardkor','swipe left');
  // Another visit: a new random figure (looks differ within a few tries).
  let inna=false;
  for(let i=0;i<4&&!inna;i++){
    await page.goto(`http://127.0.0.1:${PORT}/?lang=${lang}&r=${i}#nowa`);
    await page.waitForFunction(()=>{const c=document.querySelector('.m-rekrut');return c&&c.width>4&&c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v>0);},null,{timeout:30000});
    inna=(await page.locator('.m-rekrut').evaluate(c=>c.toDataURL()))!==fig.data;
  }
  assert.ok(inna,'figure differs on another visit');
  if(errors.length) fail.push(`${name}: ${errors.join(' | ')}`);
  console.log(`✓ ${name}: karta ${Math.round(sizes[1])}/${Math.round(sizes[0])} px, ludzik ${fig.w}×${fig.h} → ${fig.cw}×${fig.ch}`);
  await context.close();
}
} finally { await browser.close(); server.httpServer.close(); }
if(fail.length){console.error(fail.join('\n'));process.exit(1);}
