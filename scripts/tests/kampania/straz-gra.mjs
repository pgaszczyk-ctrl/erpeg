// VITE_TEST=1 npm run build, vite preview --port 4617. All RPCs stay offline.
import {uruchom,urzadzenia,wejdz} from '../balans/B01/przegladarka.mjs'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {nowyNabor} from '../../../src/nabor/stan.ts'
mkdirSync('work/check',{recursive:true})
const tel=process.argv.includes('tel')
const fight=process.argv.includes('maka')
const dev={...urzadzenia[+tel],m:'lublin',x:13293,y:4925,lang:'pl'}
const b=await uruchom()
let p
try{
 const nabor={...nowyNabor(),status:tel?'odmowa':'ukonczony',mapa:dev.m,etap:tel?'oferta':'koniec',miejsca:{posterunek:{lat:51.27158230616435,lon:22.56425638918449,nazwa:'Posterunek',zastepczy:false}}}
 const {page,errors}=await wejdz(b,dev,{port:+(process.env.PORT||4617),save:{story:{st:'start',walked:0,nabor}}})
 p=page
 p.on('console',m=>{if(m.text().startsWith('STEP'))console.log(m.text())})
 const check=async fn=>p.evaluate(fn)
 await check(()=>{
  Object.assign(window,{g:__game.scene.getScene('game'),ui:__game.scene.getScene('ui'),dlg:null})
  Object.assign(window,{q:g.sprawa,hero:g.player})
  __game.events.on('dialog',d=>{dlg=d;console.log('STEP',d.title,d.text.slice(0,40),d.buttons.join('/'))})
 })
 const wait=(fn,t=60000)=>p.waitForFunction(fn,null,{timeout:t})
 const snap=async label=>{await p.waitForTimeout(350);await check(()=>ui.dopiszDoKonca());await p.waitForTimeout(280);await p.screenshot({path:'work/check/'+dev.nazwa+label+'.png'})}
 const go=async()=>{
  await wait(()=>!!q.cel()&&!q.zajety,60000)
  await check(async()=>{const {x,y}=q.cel();await g.city.ensure(x,y,400);hero.setPosition(x,y);hero.vel.set(0,0)})
  await p.waitForTimeout(500)
  assert(await check(()=>{const t=q.interactionTargets()[0];if(!t)return false;t.run();return true}))
 }
 const pick=async (i=0)=>{
  await wait(()=>!!dlg)
  await p.evaluate(i=>{const d=dlg;ui.closeDialog();window.dlg=null;d.onChoose(i)},i)
  await p.waitForTimeout(190)
 }
 const until=async re=>{
  for(let i=0;i<18;i++){
    await wait(()=>!!dlg)
    if(re.test(await check(()=>dlg.buttons.join('/'))))return
    await pick()
  }
  throw Error('missing '+re)
 }
 await go()
 await snap('01')
 await until(/trzy kartki/)
 await snap('02')
 await pick(tel?1:0);await pick()
 await wait(()=>q.stan.etap==='1B'&&!q.zajety)
 console.log(await check(()=>[q.stan.miejsca['1B'],q.goal(),q.dane.trasy['1D']?.length]))
 await go()
 await until(/Dotknij lewej/)
 await pick(1);await pick()
 await wait(()=>q.stan.etap==='1D'&&dlg?.title==='Julka')
 await snap('03')
 await pick()
 await wait(()=>q.spacer?.czeka)
 await wait(()=>q.wolanie-g.time.now>10600,24000)
 await snap('04')
 const loc=await check(()=>[q.spacer.od,q.goal().pos.x,q.spacer.p.x])
 assert.equal(loc[1],loc[2])
 await p.waitForTimeout(700)
 assert.equal(await check(()=>q.spacer.od),loc[0])
 console.log('wait',loc)
 await check(()=>{
  window.follow=setInterval(()=>{
    if(!q.spacer||q.spacer.koniec)return clearInterval(follow)
    const p=q.spacer.p
    if(Math.hypot(p.x-hero.x,p.y-hero.y)>7)hero.setPosition(p.x,p.y)
  },90)
 })
 await wait(()=>q.spacer?.koniec,150000)
 await go()
 await until(/Mąka/)
 await snap('05')
 await pick(fight?0:tel?2:1)
 await wait(()=>q.stan.etap.startsWith('2')&&!q.zajety)
 console.log('lead',await check(()=>[q.stan.etap,q.goal(),q.dziennik().tekst]))
 await snap('06')
 await go()
 if(fight){
  await wait(()=>!!q.grupa||q.sala==='sklad')
  if(!await check(()=>q.grupa))await go()
  await wait(()=>q.grupa==='tragarz')
  await check(()=>{for(const e of [...q.przeciwnicy]){q.zabity(e);q.h.usun(e)}})
  await go();await pick()
  await wait(()=>__game.scene.isActive('game')&&!__game.scene.getScene('game').city.loch)
  await check(()=>{window.g=__game.scene.getScene('game');window.q=g.sprawa})
 }else if(tel){
  await pick()
  await check(()=>{hero.x+=25})
  await wait(()=>q.dane.przyneta==='gotowa')
  await go();await pick()
 }else{
  await pick()
  await wait(()=>!!dlg)
  const i=await check(()=>dlg.buttons.findIndex(x=>/wosku|łata/.test(x)))
  assert(i>=0);await pick(i)
 }
 await wait(()=>q.stan.etap==='2D'&&!q.zajety)
 console.log('result',await check(()=>[q.stan.etap,q.goal(),q.stan.dowody]))
 if(!fight){
   await go();await until(/Po co mi mróz/);await snap('07')
   assert.equal(await check(()=>dlg.buttons[0]),'Przygotuj mróz')
   await pick();await pick();await pick()
   await wait(()=>q.stan.etap==='3A'&&!q.zajety)
   console.log('S10 OK',await check(()=>q.goal()))
 }
 assert.deepEqual(errors,[])
} catch(e){
 console.error(e);if(p&&!p.isClosed()){
  console.log(await p.evaluate(()=>[window.q?.stan?.etap,window.q?.czeka,window.q?.zajety,window.q?.bladZapisu,window.q?.goal(),window.dlg?.text,window.g?.scene.isPaused(),window.hero?.x,window.hero?.y,window.q?.spacer?.od]))
  await p.screenshot({path:'work/check/'+dev.nazwa+'err.png'})
 }
 throw e
} finally{await b.close()}
