import {createServer} from 'vite'
import assert from 'node:assert/strict'
const v=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true}})
try{
 const {rozmowa,widokEtapu}=await v.ssrLoadModule('/src/kampania/teksty/index.ts')
 const {nowaKampania,krok,wczytajKampanie,zapiszKampanie}=await v.ssrLoadModule('/src/kampania/stan/index.ts')
 for(const jezyk of ['pl','en'])for(const status of ['ukonczony','odmowa','rezygnacja'])for(const w of ['kopia','piec'])for(const trop of ['2A','2B','2C']){
   let s=nowaKampania({nabor:{status}},'case')
   function tekst(){
    let a=rozmowa(s.etap,{...s,jezyk}),strony=[]
    while(a.opcje[0].id==='nastepna'){
      assert(!a.tekst.includes('—'));strony.push(a.mowi)
      a=rozmowa(s.etap,{...s,jezyk},a.wybierz('nastepna').kursor)
      assert(strony.length<20)
    }
    return {a,strony}
   }
   function next(wybor){
     const r=krok(s,{etap:s.etap,wybor,rewizja:s.rewizja})
     assert(r.ok)
     s=wczytajKampanie(zapiszKampanie(r.stan))
     assert(s)
   }
   if(status==='odmowa'){
     next('pozniej')
     assert(s.odlozona)
     assert.equal(s.etap,'1A')
   }
   const {a,strony}=tekst()
   assert(strony.includes('Julka'))
   assert(a.wybierz(w)?.kursor)
   next(w);assert.equal(s.podpis,w==='kopia')
   next('dalej');next('dalej')
   assert(s.podpis)
   assert(tekst().a.wybierz(trop))
   next(trop)
   assert.equal(s.etap,trop)
   assert(s.luska)
   const inny=trop==='2B'?'2A':'2B'
   next(inny);next(trop)
   assert.equal(s.dowody.filter(d=>d==='luska').length,1)
   assert(widokEtapu(trop,{...s,jezyk}).wpis.length>40)
   assert.equal(tekst().a.opcje[0].id,'dalej')
   next('dalej')
   assert.equal(s.etap,'2D')
   assert.equal(s.dowody.filter(d=>d==='zawor').length,1)
   const d=tekst()
   assert(d.strony.includes(jezyk==='pl'?'Alchemiczka':'Alchemist'))
   assert(d.a.opcje.some(o=>o.id==='dalej'))
   next('dalej')
   assert.equal(s.etap,'3A')
 }
 console.log('S08–S10 PL/EN: 36 combinations OK')
}finally{await v.close()}
