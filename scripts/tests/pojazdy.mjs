import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {CityMap} from '../../src/map/CityMap.ts';
const vite=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}});
try{
 const {Naped,tempo}=await vite.ssrLoadModule('/src/pojazdy/naped.ts');
 for(const typ of ['rower','hulajnoga']) for(const fps of [20,30,60,120]){
   const n=new Naped();
   for(let i=0;i<fps;i++) n.krok(typ,{x:50,y:0},1/fps,50);
   assert.ok(Math.abs(n.x-tempo[typ])<1e-8);
   for(let i=0;i<fps/3;i++) n.krok(typ,{x:0,y:0},1/fps,50);
   assert.equal(n.x,0);
 }
 console.log('PASS 50/90/110, braking, 20/30/60/120 Hz');
 const {Para,obloczki}=await vite.ssrLoadModule('/src/pojazdy/para.ts');
 const {ProbaP01}=await vite.ssrLoadModule('/src/chibi/probaP01.ts');
 assert.equal(new Set(obloczki.map(w=>JSON.stringify(w.platki))).size,30);
 for(const fps of [20,30,60,120]){
   const dt=1/fps;
   const para=new Para(),wolna=new Para(),widoczne=new Set();
   for(let i=1;i<=5*fps;i++) {
     para.krok(dt,Math.PI/2,40*dt,0,1);
     wolna.krok(dt,Math.PI/2,8*dt,0,1);
     assert.ok(Math.abs(para.moc-Math.min(1,i*.48*dt))<1e-8);
     assert.ok(para.dymki.length<=21);
     if(i===fps)assert.ok(para.dymki.length<5);
     para.rysuj((d,y,r,a)=>{
       widoczne.add(d.wzor);
       assert.ok(a>=0&&a<.55&&y>=0&&r>0);
       if(d.poprzedni)assert.ok(y>d.poprzedni.y&&r>d.poprzedni.r);
       d.poprzedni={y,r};
     });
   }
   assert.equal(widoczne.size,30);
   assert.ok(para.moc>wolna.moc && para.dymki.length>wolna.dymki.length);
   para.krok(dt,0,0,0,1);
   assert.ok(para.moc>0&&para.moc<1&&para.dymki.length>0);
   for(let i=0;i<2*fps;i++)para.krok(dt,undefined,0,0,1);
   assert.equal(para.dymki.length,0);
   for(const strona of [-1,1]){
     const naped=new Naped(),jazda=new ProbaP01();
     jazda.wybierz('rower');
     let kat=Math.PI/2, luk=0;
     for(let i=0;i<3*fps;i++){
       const v=i<fps ? {x:50,y:0} : {x:0,y:strona*50};
       naped.krok('rower',v,dt,50);
       const nowy=Math.atan2(v.x,v.y);
       assert.ok(Math.abs(Math.atan2(Math.sin(nowy-kat),Math.cos(nowy-kat)))<=4.25*dt+1e-8);
       kat=nowy;
       const f=jazda.krok(dt,Math.hypot(v.x,v.y)*dt,kat);
       if(f.poza.luk)assert.equal(Math.sign(f.poza.luk),-strona);
       luk=Math.max(luk,Math.abs(f.poza.luk||0));
       f.gotowa();
     }
     assert.equal(luk,1);
     assert.equal(jazda.poza.luk,undefined);
     assert.ok(Math.abs(naped.y-strona*90)<1e-7);
     naped.krok('rower',{x:0,y:-strona*50},dt,50);
     assert.ok(naped.y*strona>0 && Math.abs(naped.x)>0);
   }
 }
 console.log('PASS 30 steam profiles, growth, warm-up, braking, fade, left/right turns and reversal at 20/30/60/120 Hz');
 const {szprychy}=await vite.ssrLoadModule('/src/chibi/kolaRoweru.ts');
 const {CYKL,PROMIEN_PRZOD,PROMIEN_TYL}=await vite.ssrLoadModule('/src/chibi/pojazd.ts');
 const rzut=(yaw,luk,droga,hulajnoga=false)=>{
   const kola=[];
   const ctx={beginPath(){},moveTo(){},lineTo(){},stroke(){},fill(){},arc(x,y){kola.push([x,y])}};
   szprychy(ctx,{ox:37,oy:52,H:36},yaw,luk,droga,undefined,hulajnoga);
   return kola;
 };
 const roznica=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 for(const luk of [-.8,0,.8])for(let i=0;i<32;i++){
   const yaw=i*Math.PI/16;
   const start=rzut(yaw,luk,0);
   const po=rzut(yaw,luk,4*CYKL);
   assert.equal(start.length,2);
   for(const [j,r] of [PROMIEN_TYL,PROMIEN_PRZOD].entries()){
     assert.ok(roznica(start[j],po[j])<1e-8);
     assert.ok(roznica(start[j],rzut(yaw,luk,2*Math.PI*r)[j])<1e-8);
     assert.ok(roznica(start[j],rzut(yaw,luk,Math.PI*r)[j])>5);
   }
 }
 const rower=new ProbaP01();
 rower.wybierz('rower');
 for(let i=1;i<=360;i++){
   const k=rower.krok(1/60,.8,i*.045);
   k.gotowa();
   assert.ok(Math.abs(rower.drogaKol-i*.8%(4*CYKL))<1e-7);
   if(i>10)assert.ok(k.poza.luk&&k.poza.toczenie);
 }
 const stop=rower.drogaKol;
 for(let i=0;i<40;i++)rower.krok(1/60,0,0).gotowa();
 assert.equal(rower.drogaKol,stop);
 console.log('PASS both wheel reflectors at 32 headings, straight, left, right, wrap after 8/7 turns, stationary brake');
 const {PROMIEN_H}=await vite.ssrLoadModule('/src/chibi/pojazd.ts');
 const {planWypozyczalni,odepchniecieAwaryjne}=await vite.ssrLoadModule('/src/chibi/probaP01.ts');
 for(let i=0;i<16;i++){
   const yaw=i*Math.PI/8;
   const start=rzut(yaw,0,0,true),obrot=rzut(yaw,0,2*Math.PI*PROMIEN_H,true);
   const pol=rzut(yaw,0,Math.PI*PROMIEN_H,true);
   for(const j of [0,1]){
     assert.ok(roznica(start[j],obrot[j])<1e-8);
     assert.ok(roznica(start[j],pol[j])>3);
   }
   const plan=[...planWypozyczalni(i*4)];
   const fallback=odepchniecieAwaryjne();
   assert.ok(fallback.poza.kop>0 && fallback.poza.toczenie);
   assert.ok(plan.some(f=>f.kier===i*4 && f.faza===fallback.faza &&
     JSON.stringify(f.poza)===JSON.stringify(fallback.poza)));
   assert.ok(plan.length<=160);
   assert.equal(new Set(plan.filter(f=>f.poza.luk).map(f=>[f.kier,f.poza.luk].join())).size,64);
   for(const typ of ['hulajnoga','rower']){
     const model=new ProbaP01();model.wsiadz(typ,yaw);
     assert.equal(new Set(plan.filter(f=>f.poza.typ===typ && f.poza.podpora===0 && !f.poza.luk).map(f=>f.kier)).size,16);
     for(const f of plan.slice(0,18).filter(f=>f.poza.typ===typ)){
       const pose=model.krok(.08,0,yaw);
       assert.equal(f.kier,i*4);
       assert.equal(JSON.stringify(pose.poza),JSON.stringify(f.poza));
       pose.gotowa();
     }
     if(typ==='hulajnoga'){
       for(let j=1;j<=18;j++){
         const k=model.krok(1/30,2*Math.PI*PROMIEN_H/12,yaw);
         assert.ok(plan.some(f=>f.kier===i*4 && JSON.stringify(f.poza)===JSON.stringify(k.poza)),'prewarmed kick '+j);
         k.gotowa();
       }
       const stop=model.drogaKol;
       assert.ok(Math.abs(stop-PROMIEN_H*Math.PI)<1e-6);
       model.krok(1/30,0,yaw);
       assert.equal(model.drogaKol,stop);
     }
   }
 }
 console.log('PASS rental approach, both mounting sequences at 16 headings, scooter kick, wheel wrap and stop');
 const legal=CityMap.prototype.dlaPojazdu;
 const mapa={waterDepth:(x,y)=>+(x>10),lineGrid:{at:()=>[{kind:'steps',width:4,pts:[1,0,1,50]}]}};
 for(const [x,ok] of [[1,false],[6,true],[12,false]])assert.equal(legal.call(mapa,x,25,0),ok);
 for(const l of [-1,1])assert.ok(legal.call(mapa,12,25,l));
 console.log('PASS steps, dry lane, water, separate levels');
 const {Wynajem,wznowienie,wznawialna}=await vite.ssrLoadModule('/src/pojazdy/wynajem.ts');
 const tab=new Map();
 globalThis.sessionStorage={setItem:(k,v)=>tab.set(k,v),getItem:k=>tab.get(k),removeItem:k=>tab.delete(k)};
 let saldo=100,licznik=0;
 const plac=n=>{saldo-=n;licznik++};
 const p={mapa:'A',x:10,y:20,poziom:1,most:'axis',skala:1.92,kat:3};
 const a=new Wynajem();
 a.start('test',null,1.92);
 assert.ok(a.wydaj('rower',p,undefined,saldo,plac));
 assert.ok(!a.wydaj('rower',p,undefined,saldo,plac));
 const kopia=structuredClone(a.zapisz());
 assert.ok(!a.wydaj('hulajnoga',p,kopia.id,49,plac));
 assert.equal(a.aktywny.id,kopia.id);
 const b=new Wynajem();
 b.start('test',kopia,1.92);
 assert.deepEqual(b.aktywny,kopia);
 assert.ok(wznawialna(kopia,kopia.id,kopia.czas+wznowienie-1));
 assert.ok(!wznawialna(kopia,kopia.id,kopia.czas+wznowienie));
 b.start('inne',kopia,1.92);assert.equal(b.aktywny,undefined);
 b.start('test',kopia,1.92);
 assert.equal(b.zapisz().mapa,'A');
 assert.ok(b.wydaj('hulajnoga',{...p,mapa:'B'},kopia.id,saldo,plac));
 assert.ok(!b.wydaj('hulajnoga',p,kopia.id,saldo,plac));
 assert.equal(b.zapisz().mapa,'B');
 assert.equal(licznik,2);assert.equal(saldo,30);
 const c=b.zapisz();
 b.zwrot();b.start('test',c,1.92);assert.equal(b.aktywny,undefined);
 console.log('PASS one reservation, double click, old offer, insufficient funds, refresh, expiry, logout, map and level');
 const {Rowerzysci}=await vite.ssrLoadModule('/src/pojazdy/rowerzysci.ts');
 const {Trasa}=await vite.ssrLoadModule('/src/ulica/trasa.ts');
 const jezdzacy=(ulica,x,kier=1)=>{
   const trasa=new Trasa(ulica,x/(ulica.pts[2]-ulica.pts[0]),kier);
   return {id:'r',typ:'rower',styl:0,trasa,v:14,teraz:14,x,y:4*kier,kat:kier*Math.PI/2,bok:4,pas:4,
     przebieg:0,czeka:0,nastPas:0,skret:0,luk:0,droga:0,odcinek:1e9,poza:0,alfa:1,slepa:0};
 };
 const kadr={x:200,y:0,hx:320,hy:180};
 const jedz=(ulica,r,sek,ludzie,wolne,klatka)=>{
   const u=new Rowerzysci();u.lista.push(r);u.kolejne=u.nastepny=Infinity;
   for(let i=0;i<sek*60;i++){
     const {x,y,kat}=r;
     u.krok({queryLines:()=>[ulica],places:[],dlaPojazdu:()=>true},{x:200,y:0},1/60,i*1000/60,0,{pokaz(){}},ludzie,wolne,()=>true,undefined,kadr);
     assert.ok(Math.hypot(r.x-x,r.y-y)<=14/60+1e-6,'jump');
     assert.ok(Math.abs(Math.atan2(Math.sin(r.kat-kat),Math.cos(r.kat-kat)))<=4/60+1e-6,'spin');
     klatka?.();
   }
 };
 const prosta={kind:'medium',width:22,pts:[0,0,400,0]};
 {
   const r=jezdzacy(prosta,40),pieszy={x:120,y:4};
   let blisko=99,skraj=0;
   jedz(prosta,r,14,[pieszy],(x,y)=>Math.abs(y)<11,()=>{blisko=Math.min(blisko,Math.hypot(r.x-pieszy.x,r.y-pieszy.y));skraj=Math.max(skraj,Math.abs(r.y));});
   assert.ok(r.x>200,'stuck behind a passer-by at '+r.x);
   assert.ok(blisko>=9&&skraj<11,blisko+' '+skraj);
   assert.ok(r.y>2,'back in the right-hand lane');
   console.log('PASS NPC rides round a passer-by and returns to its lane');
 }
 {
   const r=jezdzacy(prosta,340);
   let luk=false;
   jedz(prosta,r,12,[],(x,y)=>Math.abs(y)<11&&x<=400,()=>{luk||=!!r.luk;});
   assert.ok(r.x<340&&r.y<-2&&luk,'turned back at a dead end in the other lane '+[r.x,r.y]);
   console.log('PASS NPC turns round at a dead end in an arc and rides back on its right');
 }
 {
   const r=jezdzacy(prosta,100);
   let min=1e9;
   jedz(prosta,r,2,[],x=>x<120,()=>{min=Math.min(min,r.teraz);});
   assert.ok(r.x<120&&min===0);
   jedz(prosta,r,8,[],x=>x<120);
   assert.ok(r.x<90,'rode back from a closed road '+r.x);
   console.log('PASS NPC brakes at a closed road, waits, and goes back');
 }
}finally{await vite.close()}
