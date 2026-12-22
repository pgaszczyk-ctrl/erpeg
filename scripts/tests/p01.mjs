import {renderuj} from '../../src/chibi/rysownik.ts';

import assert from 'node:assert/strict';
const before=process.env.BASE_RENDERER ? (await import(process.env.BASE_RENDERER)).renderuj : renderuj;
const o={styl:'A',plec:'k',detalBohatera:true,kolory:{skora:'#F1C7A5',wlosy:'#B5481F',mundur:'#315c74',spodnie:'#3c4353',szal:'#d84328'},rekrut:true,fryz:'kucyk',fryzId:'kucyk'};
for(const extra of [{chod:1},{bieg:1},{stwor:'zaprzeg',skret:.1},{fryz:'warkocze',fryzId:'warkocze'}]){
  for(let i=0;i<4;i++){
    const args=[{...o,...extra},i*Math.PI/2,i/4,24];
    const a=renderuj(...args);
    assert.ok(a.px.some(Boolean));
    if(process.env.BASE_RENDERER)assert.deepEqual(a.px,before(...args).px);
  }
  console.log(extra,process.env.BASE_RENDERER?'base pixels OK':'OK');
}
for(const typ of ['rower','hulajnoga']){
  const jazda={typ,droga:5,podpora:0,zejscie:0,kop:0,para:.5};
  const frame=(opts,k=4)=>renderuj({...o,jazda,...opts},k*Math.PI/8,.2,36);
  const a=frame({});
  assert.deepEqual(frame({bron:'miecz',tarcza:true,eq:{bron:{ksztalt:'miecz'},druga:{ksztalt:'tarcza_okragla'}}}).px,a.px);
  assert.notDeepEqual(frame({jazda:{...jazda,droga:14}}).px,a.px);
  assert.notDeepEqual(frame({fryz:'warkocze',fryzId:'warkocze'}).px,a.px);
  if(typ==='rower')assert.notDeepEqual(frame({jazda:{...jazda,luk:1}},0).px,frame({},0).px);
  for(let k=0;k<16;k++){
    for(const poza of [{},{zejscie:1,podpora:1},{pusty:true},...typ==='rower'?[{luk:-1},{luk:1}]:[]]){
      const f=frame({jazda:{...jazda,...poza}},k);
      assert.ok(f.px.some(Boolean));
      for(let j=3;j<f.px.length;j+=4) if(f.px[j]){
        const x=(j>>2)%f.w,y=Math.floor((j>>2)/f.w);
        assert.ok(x>0 && y>0 && x<f.w-1 && y<f.h-1,typ+' edge '+k);
      }
    }
  }
  console.log(typ,'16 headings, poses, hidden weapons, hair, travel OK');
}
const {createServer}=await import('vite');
const vite=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}});
try{
  const {ProbaP01}=await vite.ssrLoadModule('/src/chibi/probaP01.ts');
  for(const typ of ['rower','hulajnoga']){
    const go=(n,d)=>{
      const r=new ProbaP01();
      r.wybierz(typ);
      const poses=[];
      for(let i=0;i<n;i++){
        const f=r.krok(1/n,d/n,1.3);
        poses.push(f.poza); f.gotowa();
      }
      return {poses,r};
    };
    const {poses,r}=go(60,37);
    assert.equal(poses.at(-1).droga,go(30,37).poses.at(-1).droga);
    if(typ==='hulajnoga')assert.ok(poses.some(o=>o.kop===1)&&poses.at(-1).kop===0);
    const stop=()=>{const f=r.krok(1/60,0,0); assert.equal(f.kat,1.3);assert.equal(f.poza.droga,poses.at(-1).droga);f.gotowa();return f.poza};
    for(let i=0;i<60;i++) stop();
    assert.equal(stop().podpora,1);
    for(const cel of [true,false]){
      r.pieszo=cel;
      const kroki=Array.from({length:60},()=>stop().zejscie);
      assert.equal(new Set(kroki).size,9);
      assert.equal(kroki.at(-1),Number(cel));
    }
    console.log(typ,'30/60 Hz, locked wheels and heading, 9 transition poses each way OK');
  }
}finally{await vite.close()}
