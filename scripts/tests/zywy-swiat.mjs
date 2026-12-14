// Run with Node 24. Render actual worker frames and compare across chunk borders.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'vite';
import { renderuj } from '../../src/chibi/rysownik.ts';
const hash = a => createHash('sha256').update(a).digest('hex');
const o = { styl:'A', rekrut:true, fryz:'warkocze', kolory:{ skora:'#dbad8c', wlosy:'#bc7b32', mundur:'#d9c39d', spodnie:'#684330', szal:'#c64430' } };
for (const ruch of ['chod','bieg']) {
  const cykl = Array.from({length:8},(_,i)=>renderuj({...o,[ruch]:1},1.2,i/8,24));
  assert.equal(new Set(cykl.map(k=>hash(k.px))).size,8);
  assert.ok(cykl.every(k=>k.px.some((v,i)=>i%4===3 && v===255)));
}
for(const poza of [{typ:'luk',a:1},{typ:'ostrze',a:.34,h:.3,wysuniecie:1},{typ:'czar',a:1}]){
  const k=renderuj({...o,poza,bron:poza.typ==='luk'?'luk':poza.typ==='czar'?'kostur':'miecz'},1,0,24);
  if(poza.typ==='ostrze') assert.ok(Number.isFinite(k.ostrze.koniec.x));
}
for(const fryz of ['afro','koczki','irokez','warkocz','bob']){
  const k=renderuj({...o,fryz,portret:true},.16,0,57);
  const a=[];
  for(let i=3;i<k.px.length;i+=4) if(k.px[i])a.push((i-3)/4);
  assert.ok(a.length>600);
  assert.ok(a.every(i=>i%k.w-k.ox>=-38 && i%k.w-k.ox<38 && Math.floor(i/k.w)-k.oy>=-65 && Math.floor(i/k.w)-k.oy<13),'portrait cropped: '+fryz);
}
const vite=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}});
try{
  const {pobocza}=await vite.ssrLoadModule('/src/gen/pobocza.ts');
  const S=156,typy=['trawa','droga','woda','tory','peron'];
  for(const snow of [true,false]){
    const pole=offset=>{
      const ids=Uint8Array.from({length:S*S},(_,i)=>{
        const x=i%S+offset,y=i/S|0;
        return y<12?2:y>140?3:x<5?4:y>=60&&y<=86?1:0;
      });
      const oryginal=ids.slice();
      const p=pobocza(ids,S,offset,0,typy,snow);
      assert.deepEqual(ids,oryginal);
      assert.ok(p.every((v,k)=>ids[k]<2||v===ids[k]));
      assert.ok(p.slice(67*S,80*S).every((v,k)=>ids[k+67*S]===v));
      assert.ok(p.filter((v,k)=>v!==ids[k]).length>60);
      return p;
    };
    const a=pole(0),b=pole(64);
    for(let j=12;j<S-12;j++) for(let i=12;i<S-76;i++)assert.equal(a[j*S+i+64],b[j*S+i]);
  }
}finally{await vite.close()}
console.log('OK: 8+8 poses, portrait, combat, summer/winter seams, protected terrain and path centre');
