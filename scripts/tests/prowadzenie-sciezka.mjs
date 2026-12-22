import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { ProwadzenieSciezka } from '../../src/prowadzenieSciezka.ts';

const lewo = {x:-1,y:0};
const prosta = {kind:'path',width:2.5,pts:[-50,25,50,-25]};
const h = new ProwadzenieSciezka();
const guide = (lines,x=0,y=0,input=lewo,k=1) => h.kierunek(lines,x,y,input,1,false,k);
const wzdluz = guide([prosta]);
assert.ok(wzdluz.x < 0 && Math.abs(wzdluz.y/wzdluz.x + .5)<1e-8);
assert.deepEqual(guide([{...prosta,pts:[-10,0,10,0]},prosta]),wzdluz);
assert.equal(guide([prosta],-50,25),lewo);
assert.equal(guide([prosta],0,4),lewo);
assert.equal(guide([{...prosta,elevated:true}]),lewo);
for (const kind of ['river','rail','steps','tram','major','service']) assert.equal(guide([{...prosta,kind}]),lewo);
for (const kind of ['track','pedestrian']) assert.deepEqual(guide([{...prosta,kind}]),wzdluz);
const pion = {...prosta,pts:[0,-10,0,10]};
assert.equal(guide([pion]),lewo);
assert.equal(guide([{...prosta,pts:[0,0,0,0]}]),lewo);
assert.ok(guide([{...prosta,pts:[-15,30,15,-30]}],0,0,lewo,.5).y>0);
assert.ok(guide([{...prosta,pts:[-10,20,10,-20]}],0,0,{x:0,y:-1}).x>0);
assert.equal(guide([{...prosta,pts:[-15,30,15,-30]}]),lewo);
const vite = await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}});
try {
  const { Naped } = await vite.ssrLoadModule('/src/pojazdy/naped.ts');
  for(const typ of [null,'rower','hulajnoga']) for(const fps of [20,30,60,120]) for(const dir of [-1,1]) {
    const n = new Naped(), trasa = {...prosta,pts:[]};
    const f = x => -.44*x+2.6*Math.sin(x/11);
    for(let i=-100;i<=100;i+=2) trasa.pts.push(i,f(i));
    const input={x:dir,y:0};
    let x=-dir*75,y=f(x)+.4, max=0;
    h.przerwij();
    const cross = {...prosta,pts:[-50,0,50,0]};
    for(let i=0;i<20*fps && x*dir<75;i++){
      const d=h.kierunek([cross,trasa],x,y,input,1,!!typ,1);
      assert.ok(d!==input && d.x*dir>0 && Math.abs(Math.hypot(d.x,d.y)-1)<1e-8);
      const v={x:d.x*50/3.6,y:d.y*50/3.6};
      if(typ) n.krok(typ,v,1/fps,50/3.6);
      x+=.95*v.x/fps; y+=.95*v.y/fps;
      max=Math.max(max,Math.abs(y-f(x)));
    }
    assert.ok(x*dir>=75 && max<1.25,JSON.stringify({typ,fps,dir,x,max}));
    console.log(typ??'pieszo',fps,dir,'max m',max.toFixed(3));
  }
} finally { await vite.close(); }
