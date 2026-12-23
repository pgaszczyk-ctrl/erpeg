// node scripts/tests/kampania-dialogi.mjs (Node 24). No game server or browser required.
import assert from 'node:assert/strict'
import {build} from 'vite'
import {krok,nowaKampania,wczytajKampanie,zapiszKampanie} from '../../src/kampania/stan/index.ts'

const [bundle] = await build({configFile:false,logLevel:'error',build:{
  write:false,minify:false,lib:{entry:'src/kampania/teksty/index.ts',formats:['es']}
}})
const {rozmowa}=await import('data:text/javascript;base64,'+Buffer.from(bundle.output[0].code).toString('base64'))
let przypadki=0
for(const jezyk of ['pl','en'])for(const podpis of ['kopia','piec'])for(const trop of ['2A','2B','2C'])
for(const pogoda of ['deszcz','sucho'])for(const akcja of ['para','prowiant']){
  const k={jezyk,pogoda,trop}
  const koniec=(id,opcje={})=>{
    const strony=[]
    let r=rozmowa(id,{...k,...opcje})
    while(true){
      assert(!r.tekst.includes('\\n') && strony.length<16)
      strony.push(r.mowi)
      if(r.opcje[0]?.id!=='nastepna')return {r,strony}
      r=rozmowa(id,{...k,...opcje},r.wybierz('nastepna').kursor)
    }
  }
  let s=nowaKampania({},'Dialog')
  const krokGry=(wybor)=>{
    const event={etap:s.etap,wybor,rewizja:s.rewizja}
    const result=krok(s,event)
    assert(result.ok,s.etap+'/'+wybor)
    assert(!krok(result.stan,event).ok)
    s=wczytajKampanie(zapiszKampanie(result.stan))
    assert.equal(s.etap,result.stan.etap)
  }
  const start=koniec('1A').r
  assert.match(start.opcje[0].tekst,/Podpiszę i wezmę kopię|sign and take a copy/)
  const potwierdzenie=rozmowa('1A',k,start.wybierz(podpis).kursor)
  krokGry(potwierdzenie.wybierz('nastepna').wybor)
  assert.equal(s.kopia,podpis==='kopia')
  assert.equal(s.podpis,s.kopia)
  krokGry('dalej');krokGry('dalej')
  assert(s.podpis)
  krokGry(koniec('1D').r.wybierz(trop).wybor)
  const {r,strony}=koniec(trop)
  assert.deepEqual(r.opcje.map(x=>x.id),['dalej'])
  if(trop==='2B')assert(!/wosk|wax/i.test(r.cel))
  if(trop==='2C'){
    assert.deepEqual(strony,[undefined,'@',jezyk==='pl'?'Chochlik':'Imp'])
    const gotowe=rozmowa(trop,{...k,poWymianie:true})
    assert.match(gotowe.opcje[0].tekst,/Zabierz zawór|Take the valve/)
    assert.equal(gotowe.mowi,undefined)
  }
  krokGry(r.wybierz('dalej').wybor)
  assert(koniec('2D').r.opcje.some(x=>x.id==='dalej'))
  const wybory={'3C':'obejscie','5A':'5B','5B':'5D','5E':'piekarka','6A':'pieszo'}
  while(s.etap!=='6C' && s.rewizja<40)krokGry(wybory[s.etap]??'dalej')
  assert.equal(s.etap,'6C')
  const lot=rozmowa('6C',{...s,...k})
  assert.deepEqual(lot.opcje.map(x=>x.id),['para','prowiant'])
  const wynik=rozmowa('6C',{...s,...k},lot.wybierz(akcja).kursor)
  assert.match(wynik.tekst,/par[ęa]|[Ss]team|Para/)
  krokGry(wynik.wybierz('nastepna').wybor)
  assert(s.pytania.includes(akcja))
  assert(!krok(s,{etap:'6C',rewizja:s.rewizja,wybor:akcja==='para'?'prowiant':'para'}).ok)
  const po=rozmowa('6C',{...s,...k})
  assert.deepEqual(po.opcje.map(x=>x.id),['dalej'])
  krokGry(po.wybierz('dalej').wybor)
  assert.equal(s.etap,'6D')
  assert.match(koniec('8C').r.opcje[0].tekst,/Zaciągnij hamulec|Set the brake/)
  przypadki++
}
console.log('PASS',przypadki,'PL/EN campaign dialogue and save paths')

// Exercise the actual dialogue state machine, including both saved captain replies.
const [rift]=await build({configFile:false,logLevel:'error',build:{
  write:false,minify:false,lib:{entry:'src/kampania/gra/szczelina/przebieg.ts',formats:['es']}
}})
let fights=0
for(const lang of ['pl','en']){
  globalThis.location={search:'?lang='+lang}
  const {start,move,view,valid}=await import('data:text/javascript;base64,'+Buffer.from(rift.output[0].code).toString('base64')+'#'+lang)
  delete globalThis.location
  for(const reply of ['', 'guard','trust']){
    const scene=reply?9:2
    let initial={...start(),scene,outside:false,marks:reply?['enter_solo']:[]}
    while(!['sword','knife'].includes(view(initial).flag)){
      const actions=view(initial).actions
      const id=actions.find(([key])=>key===reply)?.[0]??actions[0][0]
      initial=move(initial,id,7).p
      assert(initial.revision<30)
    }
    const turns=reply?['knife','shield','sword','knife']:['sword','shield','knife']
    for(const first of ['grab','block'])for(const last of reply?['grab','block']:['block']){
      let p=initial
      for(const [i,flag] of turns.entries()){
        p=JSON.parse(JSON.stringify(p))
        assert(valid(p))
        const step=view(p)
        assert.equal(step.flag,flag)
        const id=flag==='knife'?(i===3?last:first):flag==='shield'?'grab':'dodge'
        if(flag==='knife'){
          assert.deepEqual(step.actions,lang==='pl'?[['grab','Złap za nadgarstek'],['block','Odepchnij go']]:[['grab','Grab his wrist'],['block','Shove him back']])
          assert.equal(move(p,'dodge',7).p,p)
        }
        const {p:after,msg}=move(p,id,7)
        if(flag==='knife')assert.match(msg,id==='grab'?/nadgarstek|wrist/:/Odpychasz|shove/)
        assert.equal(after.hurt,0)
        assert.equal(after.round,i+1)
        assert.equal(move(after,id,7,p.revision).p,after)
        p=after
      }
      assert.equal(view(p).flag,'won')
      assert(move(p,'disarm',7).p.marks.includes(reply?'disarm_captain':'disarm_guard'))
      fights++
    }
    let lost=reply?move(initial,'grab',7).p:initial
    for(let i=0;i<3;i++)lost=move(lost,'block',7).p
    assert.equal(view(lost).flag,'lost')
    const retry=move(lost,'retry',7).p
    assert.equal(retry.hurt,0)
    assert.equal(retry.reply,reply)
    assert.deepEqual(view(retry),view(initial))
  }
}
console.log('PASS',fights,'PL/EN duels, both knife choices, saves and retry')
