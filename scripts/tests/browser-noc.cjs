// VITE_TEST=1 npm run build, npx vite preview --port 4174. Wszystkie RPC są atrapami.
// PORT=4174 MOBILE=1 node scripts/tests/browser-noc.cjs
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
fs.mkdirSync('work/noc',{recursive:true});
(async()=>{
const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE || chromium.executablePath(),args:['--no-sandbox','--enable-unsafe-swiftshader']});
const mobile=process.env.MOBILE;
const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1180,height:760},isMobile:!!mobile,hasTouch:!!mobile,locale:'pl-PL'});
await context.route('**/*.supabase.co/**',r=>{const fn=new URL(r.request().url()).pathname.split('/').pop();let json=null;
if(fn==='login')json={token:'fixture',player:{name:'Jam',idik:'ANGELIKA',start_place:'Rynek 1, Lublin',map_scale:1.92,exp:400,dead:false,age:12,konto:true,save:{coins:0,story:{st:'koniec',walked:99},flagi:{samouczek:1},equip:{bron:'zelazny'}}}};
if(['heartbeat','logout','log_error','save_game'].includes(fn))json=true;
if(['game_content','school_quizzes','game_ports','kurier_wiesci','my_characters','game_stwory'].includes(fn))json=[];
if(fn==='game_settings')json={};if(fn==='server_now')json=new Date().toISOString();return r.fulfill({json});});
const page=await context.newPage(),errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log('ERR',e.message,e.stack?.slice(0,200))});
page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,160))});
page.on('response',m=>{if(m.status()>=400)console.log('http',m.status(),m.url().slice(0,125))});
const name=mobile?'tel':'pc';
await page.goto('http://127.0.0.1:'+(process.env.PORT||4174)+'/?lang=pl&pogoda=czysto&wiatr=0&live=1&wysokoscSlonca=-10#postac=Jam&kod=ANGELIKA');
await page.waitForFunction(()=>window.__game?.scene.isActive('game')&&window.__game.scene.getScene('game').firstViewReady(),null,{timeout:100000}).catch(async e=>{console.log((await page.locator('body').innerText()).slice(0,500));await page.screenshot({path:'work/noc/err.png'});throw e});
console.log('ready')
await page.evaluate(()=>{window.s=window.__game.scene.getScene('game');s.noHurtUntil=Infinity;const p=s.city.fromLatLon(51.24795,22.56765);const f=s.city.freeNear(p.x,p.y);s.player.setPosition(f.x,f.y);s.cameras.main.centerOn(f.x,f.y);});
await page.waitForFunction(()=>s.firstViewReady() && [...s.mapView.okna()].length>0,null,{timeout:120000});
await page.waitForTimeout(4500);
for(const [w,h] of [['noc',-10],['zmierzch',-.833],['dzien',40]]){
await page.evaluate(h=>{history.replaceState(null,'','?wysokoscSlonca='+h);s.slonceAt=0;s.mapView.slonceAt=-Infinity;s.poraDnia()},h);
await page.waitForTimeout(3100);
const check=await page.evaluate(()=>{const v=s.cameras.main.worldView;return {pos:[s.player.x,s.player.y],ll:s.city.toLatLon(s.player.x,s.player.y),width:v.width,light:s.fogView.daylight,noc:s.noc?.img?.alpha,okna:[...s.mapView.okna()].filter(q=>v.contains(q.x/2,q.y/2)).length,lampy:[...s.mapView.latarnie()].filter(q=>v.contains(q.x,q.y)).length,ludzie:s.folk.active.size,drzewa:s.mapView.korony.blisko(s.player.x,s.player.y,55).length,enemy:s.enemies.length,night:s.spotkania?.zywe?.size,shown:s.noc?.img?.visible}});
console.log(w,check);
assert.equal(check.light, {noc:0,zmierzch:0.5,dzien:1}[w]);
assert.equal(check.shown,w!=='dzien');
if(w==='noc')assert.ok(check.lampy>0);
await page.screenshot({path:'work/noc/'+name+w+'.png'})
}
const proof=await page.evaluate(async()=>{
 const n=s.spotkania, find=(night,x,y)=>{n.noc=night;const out=[];n.cmentarze(x,y,out);return out;};
 const p=s.city.fromLatLon(51.241,22.545);
 await s.city.ensure(p.x,p.y,2400);
 const areas=s.city.query({x0:p.x-1900,x1:p.x+1900,y0:p.y-1900,y1:p.y+1900}).areas.filter(a=>a.kind==='cemetery');
 if(!areas.length)throw Error('brak cmentarza');
 const check=(v,msg)=>{if(!v)throw Error(msg)};
 for(const a of areas){
  const x=(a.x0+a.x1)/2,y=(a.y0+a.y1)/2;
  for(let day=s.nocId;day<s.nocId+60;day++){
    const [slot]=find(day,x,y);
    if(!slot)continue;
    check(JSON.stringify(find(day,x,y)[0])===JSON.stringify(slot),'seed');
    check(s.city.areaKindsAt(slot.x,slot.y).includes('cemetery'),'poza cmentarzem');
    const t=s.time.now+5000;
    n.update(t,day,slot.x+40,slot.y,()=>[],{contains:()=>false});
    const e=n.zywe.get(slot.id);
    check(e?.kindId==='duch'&&!e.heavy&&e.hp>0,'duch');
    check(s.enemies.includes(e),'rejestr');
    const exp=window.__session.exp;
    const hp=e.hp;
    const v=s.player.facing.clone().set(slot.x+12,slot.y);
    check(!e.hit(v,t,2,{bohater:true})&&e.hp<hp,'hp');
    n.update(t+1000,null,slot.x+40,slot.y,()=>[],{contains:()=>false});
    check(e.active&&n.zywe.has(slot.id),'zniknął podczas walki');
    check(e.hit(v,t+1200,9999,{bohater:true}),'zabicie');
    s.onEnemyKilled(e);
    check(window.__session.exp-exp===15,'exp');
    check(!s.enemies.includes(e),'rejestr po zabiciu');
    check(!find(day,x,y).some(q=>q.id===slot.id),'powtórka');
    return {day,slot,hp,exp:window.__session.exp-exp,areas:areas.length};
  }
 }
 throw Error('brak ducha przez 60 nocy');
});
console.log('test walki',proof);

await browser.close();
if(errors.length)process.exit(1)
})().catch(err=>{console.error(err);process.exit(1)});
