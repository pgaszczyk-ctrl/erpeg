// Exercise the real panel in Chromium with tiny inventory fixtures and no world assets.
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const source=file=>readFileSync(file,'utf8');
const js=file=>stripTypeScriptTypes(source(file).replace(/^import .*$/gm,'').replace(/^export /gm,'').replace('import.meta.env.BASE_URL',"''"));
const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE || '/usr/bin/chromium',args:['--disable-gpu','--single-process','--no-zygote','--no-sandbox']});
try {
 const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true});
 await p.setContent('<style>#hud-tel button{position:absolute;margin:0;padding:0;border:none}#hud-tel{position:absolute;top:16px;left:12px}.tel-rurki{position:absolute;top:6px;left:64px}</style><body class="hud-comic-a"><div id="hud-tel"><div class="tel-rurki"></div><button id="hud-ride"></button></div></body>');
 await p.addStyleTag({content:source('src/ui/piec.css')});
 await p.addScriptTag({content:`
   const tx=(a,b)=>a, itemAssetUrl=()=>'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=';
   ${js('src/pojazdy/piec.ts')}
   const bag={arkion:10};
   const piec=new Piec({zna:f=>f!=='arkion',ile:f=>bag[f]||0,wez:(f,n)=>{bag[f]-=n;return true},oddaj:f=>true});
   ${js('src/ui/piec.ts')}
   const api=zamontujPiec((f,n)=>piec.doloz(f,n));
   api.pokaz(true);
 `});
 const stove=p.locator('#hud-palenisko'),panel=p.locator('#menu-pieca');
 await stove.tap();
 assert.match(await panel.innerText(),/Brak opału/);
 assert.equal(await panel.locator('[data-paliwo]').count(),0);
 await p.keyboard.press('Escape');
 assert.ok(await panel.isHidden());
 await p.evaluate(()=>{bag.drewno=1});
 await stove.tap();
 await panel.locator('[data-paliwo] button').tap();
 assert.equal(await panel.locator('strong').innerText(),'333 m');
 assert.equal(await panel.locator('span').last().innerText(),'1/5');
 assert.equal(await panel.locator('[data-paliwo] button').isDisabled(),true);
 assert.equal(await p.evaluate(()=>bag.drewno),0);
 await p.evaluate(()=>{piec.jedz(100);api.pokaz(true)});
 assert.equal(await panel.locator('strong').innerText(),'233 m');
 await stove.tap();
 await p.evaluate(()=>{piec.jedz(300);Object.assign(bag,{wegiel:12,drewno:5,chrust:2});api.pokaz(true)});
 await stove.tap();
 for(const [width,height] of [[640,360],[740,360],[844,390],[932,430],[1280,720]]){
   await p.setViewportSize({width,height});
   const box=await panel.boundingBox(),s=await stove.boundingBox();
   assert.ok(box.x+box.width<width/2 && box.y+box.height<height);
   assert.ok(box.x>s.x+s.width || box.y>s.y+s.height);
   console.log('PASS',width,height,box);
 }
 await panel.locator('[data-paliwo=wegiel] button').first().tap();
 await panel.locator('[data-paliwo=wegiel] .pelny').tap();
 await p.evaluate(()=>api.pokaz(true));
 assert.equal(await panel.locator('strong').innerText(),'6,67 km');
 assert.match(await p.locator('#hud-piec').getAttribute('title'),/100%/);
 await p.evaluate(()=>api.pokaz(false));
 assert.ok(await panel.isHidden() && await stove.isHidden());
 await p.evaluate(()=>api.usun());
 assert.equal(await stove.count(),0);
 console.log('PASS empty bag, hidden Arkion, last piece, partial burn, repeated loads, close and dismount');
} finally {await browser.close()}
