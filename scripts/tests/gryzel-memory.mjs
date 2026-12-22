// Run with Node 24. BROWSER_EXECUTABLE optionally enables the isolated shop UI.
import assert from 'node:assert/strict';
import {createRequire, stripTypeScriptTypes} from 'node:module';
import {readFileSync} from 'node:fs';
import {blueprints, lastPlan, remember, drawPlan, freezeLegacy, GRYZEL_XP} from '../../src/astral/memory.ts';
import {createCombatRewards,xpShare} from '../../src/party/combatRewards.ts';

assert.equal(GRYZEL_XP,2000);
for(const [weights,expected] of [
  [['99000000','1000000'],[1980,20]],
  [['19800000','80200000'],[396,1604]],
  [['1','1','1'],[667,667,666]],
  [['99999999','1'],[2000,0]],
]){
  const earned=weights.map((_,index)=>xpShare({weights,index})(GRYZEL_XP));
  assert.deepEqual(earned,expected);
  assert.equal(earned.reduce((a,b)=>a+b),GRYZEL_XP);
}
for(const lang of ['pl','en']){
  const flags={},seen=new Set();
  for(const [id,n,allowed] of [['Gryzel',19,[1,2,3,5,6]],['Oby',12,[4,7,8,9]],['Flor',6,[10,11]]]){
    for(let i=0;i<n;i++){
      const before=seen.size;
      freezeLegacy(flags,i);
      assert.equal(lastPlan(flags,i,lang),undefined);
      assert.equal(blueprints(flags,i,lang).reduce((a,p)=>a+p.known.length,0),before);
      const draw=drawPlan(flags,i,i*52,id);
      assert(allowed.includes(draw+1));
      remember(flags,i,draw);
      const plan=lastPlan(flags,i,lang);
      seen.add(plan.latest[1]);
      assert.equal(seen.size,before+1);
    }
    assert.equal(drawPlan(flags,0,888,id),undefined);
  }
  assert.equal(blueprints(flags,37,lang).length,11);
  assert(blueprints(flags,37,lang).every(p=>p.complete));
  const legacy={};
  freezeLegacy(legacy,4);
  remember(legacy,4,drawPlan(legacy,4,8,'Gryzel'));
  assert.equal(blueprints(legacy,5,lang)[0].progress,'4/7');
  assert.equal(blueprints(legacy,5,lang)[1].progress,'1/3');
}
const flags={};
// Simulate a lost save acknowledgement and retry with the real D06 client.
// No second counter, inventory grant or independent claim is needed.
const death={deathId:crypto.randomUUID(),enemyKey:'Gryzel|1|0|test'};
let count=0,saves=0,stored,credit=true,awarded=0;
const rewards=createCombatRewards({
  realm:'test', token:()=> 'test', kills:()=>count, next:()=>count+1, exp:String,
  async rpc(fn,args) {
    if(fn==='party_rewards_d06')return credit?[{...death,at:new Date().toISOString(),split:{weights:['99000000','1000000'],index:1}}]:[];
    assert.equal(fn,'party_save_d06');
    if(!saves++) { stored=structuredClone(args);credit=false;throw Error('missing ack'); }
    assert.deepEqual(args,stored);return true;
  },
});
const settle=()=>rewards.settle(death,'Gryzel','extra',share=>{awarded+=share(GRYZEL_XP);freezeLegacy(flags,count);count++;return true});
assert.equal(await settle(),'staged');
const data={stats:{kills:{Gryzel:count}},bag:[],flagi:{...flags,gryzel:Date.now(),gryzelMapa:2,gryzelBiom:1}};
await assert.rejects(rewards.capture()('test',data,awarded),/missing ack/);
assert.equal(await settle(),'duplicate');
await rewards.capture()('test',data,awarded);
assert.equal(await settle(),'unavailable');
assert.equal(count,1);
assert.equal(awarded,20);
assert.equal(stored.p_exp,'20');
const saved=JSON.parse(JSON.stringify(stored.p_save));
assert.equal(lastPlan(saved.flagi,1,'pl'),undefined);
assert.deepEqual(saved.bag,[]);
console.log('Eleven blueprints OK: 37 unique steps, completion, replay, D06 retry and reload, PL/EN');

if(process.env.BROWSER_EXECUTABLE) {
  // Exercise the real shop controls using an empty counter and stub graphics.
  const source=file=>stripTypeScriptTypes(readFileSync(file,'utf8'),{mode:'transform',disableExperimentalWarning:true})
    .replace(/^import .*?;$/gm,'').replace(/^export /gm,'');
  const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
  const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,args:['--disable-webgl']});
  try {
    for(const [width,height,lang] of [[1024,640,'pl'],[844,390,'en'],[390,844,'pl']]) {
      const p=await browser.newPage({viewport:{width,height}});
      await p.setContent('<style>body{margin:0;--font-karty:Arial,sans-serif}.m-screen{display:grid;place-items:center;position:absolute;inset:0}</style>');
      await p.addStyleTag({path:'src/ui/shop.css'});
      await p.addScriptTag({content:[
        "const lang='"+lang+"', tx=(pl,en)=>lang==='en'?en:pl;",
        "const session={flagi:{},stats:{kills:{}},coins:0,diamenty:0}, gear={}, itemAssetUrl=()=>'', headerBadge=()=>document.createElement('span'),bagCells=()=>[],bagUsed=()=>0;",
        "const naEkranie=(x,y)=>({x,y});",
        source('src/astral/memory.ts'),source('src/ui/shop.ts'),
        "window.make=(n,badge)=>{session.stats.kills.Gryzel=n;const req={title:'Warsztat',buttons:['OK'],tabs:{labels:['Naprawy','Wytwórz'],active:0},shop:{badge,entries:[]}};if(window.handle)handle.update(req);else window.handle=showShop(req,()=>window.didTrade=true)}"
      ].join('\n')});
      const button=p.locator('[data-focus="gryzel-blueprint"]');
      await p.evaluate(()=>make(0,'anvil'));assert.equal(await button.count(),0);
      await p.evaluate(()=>make(1,'purse'));assert.equal(await button.count(),0);
      for(const count of [1,7]){
        await p.evaluate(n=>make(n,'anvil'),count);
        await button.click({timeout:1500});
        assert.equal(await p.locator('.s26-blueprint li').count(),7);
        assert.equal(await p.locator('.s26-blueprint .s26-forgotten').count(),7-count);
        assert.equal(await p.locator('.s26-blueprint strong').count(),count);
        assert(await p.locator('.s26-blueprint h3').textContent().then(t=>t.includes(lastPlan({},count,lang).title)));
        assert(await p.locator('.s26-blueprint').evaluate(e=>e.scrollWidth<=e.clientWidth+1&&e.scrollHeight<=e.clientHeight+1&&e.querySelector('ol').clientHeight>=38));
        if(count===1)await p.keyboard.press('Escape');
        else await p.locator('.s26-blueprint .s26-cancel').click({timeout:1500});
        assert(await button.evaluate(e=>document.activeElement===e&&!window.didTrade));
      }
      await p.evaluate(()=>{session.flagi={gryzelPlanLuk:2,gryzelPlanMlot:4,gryzelOstatni:2};make(6,'anvil')});
      await button.click({timeout:1500});
      assert.equal(await p.locator('.s26-plans option').count(),2);
      assert.equal(await p.locator('.s26-blueprint li').count(),3);
      await p.selectOption('.s26-plans',{index:0});
      assert.equal(await p.locator('.s26-blueprint li').count(),7);
      assert.equal(await p.locator('.s26-blueprint strong').count(),4);
      assert(await p.locator('.s26-blueprint').evaluate(e=>e.scrollWidth<=e.clientWidth+1&&e.scrollHeight<=e.clientHeight+1&&e.querySelector('ol').clientHeight>=38));
      await p.close();
      console.log('Smith menu OK',lang,width,height);
    }
  }finally{await browser.close()}
}
