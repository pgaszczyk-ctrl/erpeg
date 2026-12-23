// Use the real Phaser canvas, UI tween manager and star texture. Do not start a world session.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const host='http://127.0.0.1:'+(process.env.PORT||4173);
const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,
  args:['--no-sandbox','--disable-gpu','--disable-webgl','--num-raster-threads=1','--enable-low-end-device-mode','--disable-gpu-compositing']});
try {
  for(const [width,height,lang,expected] of [[1920,945,'pl','Zwycięstwo!'],[844,390,'en','Victory!'],[390,844,'pl','Zwycięstwo!']]){
    const p=await browser.newPage({viewport:{width,height},isMobile:width<960,hasTouch:width<960,deviceScaleFactor:1});
    const errors=[];
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
    await p.route('**/*',r=>new URL(r.request().url()).origin===host?r.continue():r.abort());
    await p.route('**/*.supabase.co/**',r=>r.fulfill({json:[]}));
    await p.addInitScript(()=>Object.defineProperty(navigator,'hardwareConcurrency',{value:2}));
    await p.goto(host+'/?live=1&lang='+lang);
    await p.waitForFunction(()=>window.__game?.textures?.exists('star'),null,{timeout:35000});
    if(width===1920){
      const probe=await p.evaluate(()=>{
        const scene=window.__game.scene.getScene('game');
        const player={x:22,y:22}, m={...player,mapa:'test',zrodlo:'ulica',id:'grupa',gatunek:'glut'};
        const w={...player,id:'krata',numer:2,miejsce:m,alarm:false,wejscie:{...player,typ:'krata'}};
        const out=[];
        let dialog;
        const host={player,inCombat:()=>false,toast:()=>{},dialog:d=>dialog=d,
          posilki:{wlazy:()=>[{m,numer:w.numer}]},
          zejdzDoLochu:e=>out.push('down'+e.kanal)};
        const choose=i=>{
          dialog=null;
          scene.przyWlazie.call(host,w);
          if(!dialog)return;
          out.push(dialog.title,dialog.buttons.length);
          dialog.onChoose(i);
        };
        w.alarm=true;choose(0);
        w.alarm=false;choose(1);choose(0);
        w.numer=3;choose(1);choose(0);
        w.wejscie.typ='jama';w.numer=5;choose(0);
        player.x=900;choose(0);
        return out;
      });
      assert.deepEqual(probe,['Kanały  ★★★',2,'Kanały  ★★★',2,'down3','Wilcza jama  ★★★★★',2,'down5']);
    }
    const result=await p.evaluate(async()=>{
      const game=window.__game, ui=game.scene.getScene('ui');
      document.querySelectorAll('body > :not(#game)').forEach(e=>e.style.display='none');
      const events=[];
      await new Promise(resolve=>{
        ui.create=function(){
          this.toastText=this.add.text(0,0,'');
          this.cameras.main.setBackgroundColor('#273749');
          this.zwyciestwa=1;this.pendingLevel=2;
          this.syncLevelPopup(true);
          if(this.levelPopup)throw Error('Visible over dialog');
          resolve();
        };
        ui.update=function(){
          this.syncLevelPopup(false);
          const title=this.levelPopup?.list.find(e=>e.type==='Text');
          if(title && events.at(-1)?.text!==title.text)events.push({text:title.text,t:this.time.now});
          if(title && title.alpha===1)events.at(-1).scale=title.scale;
          if(!title && events.length===2)events.push({text:'end',t:this.time.now});
        };
        game.scene.start('ui');
      });
      const start=performance.now();
      while(events.length<3 && performance.now()-start<10000)await new Promise(r=>setTimeout(r,50));
      return {events,canvas:game.canvas.width};
    });
    const [win,level,end]=result.events;
    console.log(width,result);
    if(width===1920)assert.equal(result.canvas,1920);
    assert.equal(win.text,expected);
    assert.equal(level.text,lang==='pl'?'Poziom 2!':'Level 2!');
    assert(level.t-win.t>=1300 && level.t-win.t<1900);
    assert(end.t-level.t>=3000 && end.t-level.t<3800);
    assert(Math.abs(win.scale/level.scale-.8)<.03);
    assert.deepEqual(errors,[]);
    await p.close();
  }
} finally { await browser.close(); }
