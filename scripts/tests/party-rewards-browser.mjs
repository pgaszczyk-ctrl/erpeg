import {build,preview} from 'vite';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
import fs from 'node:fs';
import assert from 'node:assert/strict';
// Preserve main.ts import order (the game has circular imports). No app boot or remote requests.
fs.mkdirSync('work',{recursive:true});
const imports=fs.readFileSync('src/main.ts','utf8').split('\n').filter(l=>l.startsWith('import '))
  .map(l=>l.replace(/^import .* from '\.\//,"import '../src/")).join('\n');
fs.writeFileSync('work/d06-ordered.ts',imports+`
export { rewards } from '../src/party/rewardClient';
export { session } from '../src/quests';
export { wczytajSwiat, extraExp, zapiszSwiat } from '../src/balans/pamiec';
`);
await build({configFile:false,define:{__BUILD__:JSON.stringify('test')},publicDir:false,logLevel:'error',build:{outDir:'work/d06-web',lib:{entry:'work/d06-ordered.ts',formats:['es'],fileName:()=> 'game.js'}}});
fs.writeFileSync('work/d06-web/index.html','<!doctype html><meta charset="utf-8"><body></body>');
const server=await preview({configFile:false,build:{outDir:'work/d06-web'},preview:{host:'127.0.0.1',port:4396,strictPort:true}});
const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,args:['--disable-webgl']});
try {
for (const viewport of [{width:1280,height:800},{width:390,height:844}]) {
 const page=await browser.newPage({viewport});
 const deathId=crypto.randomUUID();
 let writes=0, paid=false;
 await page.route('**/*',async r=>{
  const u=new URL(r.request().url());
  if(u.hostname==='127.0.0.1')return r.continue();
  if(u.pathname.endsWith('/party_rewards_d06'))return r.fulfill({json:paid?[]:[{deathId,enemyKey:'unit',at:'now'}]});
  if(u.pathname.endsWith('/party_save_d06')){
    const p=r.request().postDataJSON(); assert.equal(p.p_claims.length,1);assert.equal(p.p_exp,'12');assert.equal(p.p_realm,'prod');writes++;
    paid=writes>1;return r.fulfill({json:paid});
  }
  return r.abort();
 });
 await page.goto('http://127.0.0.1:4396/');
 const result=await page.evaluate(async deathId=>{
   const {rewards,session,wczytajSwiat,extraExp,zapiszSwiat}=await import('/game.js');
   session.token=crypto.randomUUID();session.stats.kills={};wczytajSwiat();
   function settle(){return rewards.settle({deathId,enemyKey:'unit'},'wilk','extra',()=>{
     session.stats.kills.wilk=(session.stats.kills.wilk||0)+1;extraExp(12,'wrog','wilk');return true;
   })}
   const statuses=await Promise.all([settle(),settle()]);
   const save=rewards.capture(),data={swiat:zapiszSwiat(),wersjaExp:2,stats:session.stats};
   try {await save(session.token,data,12)}catch {statuses.push('failed')}
   statuses.push(await settle(),await save(session.token,data,12),await settle(),session.stats.kills.wilk);
   return statuses;
 },deathId);
 assert.deepEqual(result,['staged','duplicate','failed','duplicate',true,'unavailable',1]);
 console.log(viewport,result);
 await page.close();
}
}finally{await browser.close();await server.close()}
