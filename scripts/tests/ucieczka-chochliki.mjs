import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';
const vite = await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}});
try {
  const {RuchUliczny} = await vite.ssrLoadModule('/src/scenes/RuchUliczny.ts');
  const {Rowerzysci} = await vite.ssrLoadModule('/src/pojazdy/rowerzysci.ts');
  const {Trasa} = await vite.ssrLoadModule('/src/ulica/trasa.ts');
  const {PX_PER_M:M} = await vite.ssrLoadModule('/src/map/CityMap.ts');
  const s = {x:0, y:0}, d = p => Math.hypot(p.x,p.y)/M, wolne = () => true;
  const ulica = (atak, ok = wolne) => {
    const ruch = new RuchUliczny(ok, (x,y)=>!ok(x,y));
    if (atak) ruch.atak(s,true);
    return ruch;
  };
  const ruch = ulica(true);
  assert(!ruch.pozaWalka({x:199.99*M,y:0}));
  assert(ruch.pozaWalka({x:0,y:-200*M}));
  assert(!ruch.przejscie({x:201*M,y:0},{x:199*M,y:0}));
  const inny = ulica(false);
  inny.atak(s);
  assert(inny.pozaWalka({x:19*M,y:0}));
  assert(!inny.ewakuuj({x:35*M,y:0},.016,100));

  const wiele = ulica(true);
  wiele.atak({x:20*M,y:0},true);
  assert(!wiele.pozaWalka({x:215*M,y:0}));
  assert(wiele.pozaWalka({x:220*M,y:0}));
  // A platoon must share a single planning budget, even in a blocked alley.
  let proby=0;
  const mur = ulica(true,()=>{proby++;return false;});
  for(let i=0;i<100;i++)mur.ewakuuj({x:30*M,y:5*M},1/30,100);
  assert(proby>0 && proby<=24);
  // A second attack cuts short the walk home. Keep the original route cursor.
  const swiadek={x:45*M,y:0};
  for(let i=0;i<1000;i++){
    const trwa=i<60||(i>=95 && i<160);
    ulica(trwa).ewakuuj(swiadek,.05,i*50);
    if(i===159)assert(d(swiadek)>110);
  }
  assert(!swiadek.ucieczka && d(swiadek)===45);
  console.log('PASS multiple threats, shared planning budget, second attack during return');

  for (const fps of [15,30,60]) {
    const pos = {x:10*M,y:0}, f = {...pos};
    const ok = (x,y) => x < 42*M || x > 53*M || Math.abs(y)>26*M;
    const u = new Rowerzysci();
    const trasa = new Trasa({pts:[0,0,40*M,0],width:16}, .25, -1);
    const r = {id:'rower',typ:'rower',trasa,...pos,bok:0,pas:0,kat:-Math.PI/2,przebieg:0,styl:0,v:14,teraz:0,czeka:0,
      nastPas:0,skret:0,luk:0,droga:0,odcinek:1e9,poza:0,alfa:1,slepa:0};
    u.lista.push(r);
    const city = {places:[],dlaPojazdu:ok,queryLines:()=>[]};
    let wrocil = false;
    for (let i=0;i<50*fps;i++) {
      const now=i*1000/fps, atak=now<18000, alarm=ulica(atak,ok);
      alarm.ewakuuj(f,1/fps,now);
      assert(ok(f.x,f.y));
      const kat=r.kat;
      u.krok(city,s,1/fps,now,0,{pokaz(){}},[],wolne,wolne,alarm);
      assert(Math.abs(kat-r.kat)<=4/fps+1e-8);
      assert(ok(r.x,r.y));
      assert(u.lista.includes(r));
      if (!r.ucieczka && !wrocil) {
        assert(Math.hypot(r.x-pos.x,r.y-pos.y)<1e-6);
        wrocil=true;
      }
      if (atak && now>16000) {
        assert(d(f)>=200,'pedestrian '+d(f));
        assert(d(r)>=200,'rider '+d(r));
        assert.equal(r.trasa.s,0);
      }
    }
    assert(wrocil && !r.ucieczka && !f.ucieczka);
    assert(Math.hypot(f.x-pos.x,f.y-pos.y)<1e-6);
    console.log('PASS',fps,'Hz, reach 200m around a wall and retrace on foot and bicycle');
  }
  const bikes = new Rowerzysci();
  const city = {places:[],dlaPojazdu:wolne,queryLines:()=>[{id:1,pts:[-1000,0,1000,0],kind:'major',width:16}]};
  bikes.krok(city,s,.016,100,0,{pokaz(){}},[],wolne,wolne,ulica(true));
  assert.equal(bikes.lista.length,0);
  bikes.krok(city,s,.016,1500,0,{pokaz(){}},[],wolne,wolne,ulica(false));
  assert.equal(bikes.lista.length,1);
  console.log('PASS no new cyclists in the exclusion zone');

  const {worldMap, useWorldSource} = await vite.ssrLoadModule('/src/map/world.ts');
  for (const [name,lat,lon] of [['lublin',51.2483,22.5633],['berlin',52.52,13.405]]) {
    const data=readFileSync('data/world-sample/'+name+'.pmtiles');
    useWorldSource({getKey:()=>name,getBytes:async(o,n)=>({data:data.buffer.slice(data.byteOffset+o,data.byteOffset+o+n)})});
    const map=worldMap(lat,lon);
    map.terrain=null;
    await map.ensure(0,0,350*M);
    const ok = (x,y)=>map.isFree(x,y,2,1.5);
    const punkty=[];
    for (const l of map.lines) {
      if (!['major','medium','minor','pedestrian'].includes(l.kind)) continue;
      for(let j=0;j<l.pts.length;j+=2){
        const p = {x:l.pts[j],y:l.pts[j+1]};
        if (d(p)>=15 && d(p)<120 && ok(p.x,p.y) && punkty.every(q=>Math.hypot(p.x-q.x,p.y-q.y)>12*M)) punkty.push(p);
      }
    }
    const piesi = punkty.slice(0,24).map(p=>({...p}));
    assert(piesi.length>=10);
    let dotarli = 0;
    for(let i=0;i<110*20;i++){
      const alarm=ulica(i<42*20,ok);
      for(const p of piesi) {
        alarm.ewakuuj(p,.05,i*50);
        assert(ok(p.x,p.y));
      }
      if(i===41*20)dotarli=piesi.filter(p=>d(p)>=200).length;
    }
    const powroty = piesi.filter((p,j)=>!p.ucieczka && Math.hypot(p.x-punkty[j].x,p.y-punkty[j].y)<1e-6).length;
    console.log(name,{start:piesi.length,dotarli,powroty});
    assert.equal(dotarli,piesi.length);
    assert.equal(powroty,piesi.length);
  }
} finally { await vite.close(); }
