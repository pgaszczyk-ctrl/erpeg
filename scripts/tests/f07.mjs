import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {rozpocznij,przejscie,odbierz} from '../../src/porty/stan.ts'
const start=()=>({...rozpocznij('A','B','F07'),etap:'bilet',oprawa:true,pieczec:'A'})
const issued=()=>przejscie(start(),'A','B',true)
const plan=()=>({...issued(),odpis:'F07',etap:'alma'})
test('Tylko dwa różne porty',()=>assert.throws(()=>rozpocznij('A','A','x')))
test('Bilet ma kierunek, wymaga oprawy i zgody',()=>{
 for(const args of [[start(),'B','A',true],[start(),'A','C',true],[start(),'A','B',false],[{...start(),oprawa:false},'A','B',true]]){
  assert.throws(()=>przejscie(...args))
 }
})
test('Brak podwójnego użycia biletu po odtworzeniu zapisu',()=>{
 const after=JSON.parse(JSON.stringify(issued()))
 assert.throws(()=>przejscie({...after,etap:'bilet'},'A','B',true))
 assert.throws(()=>przejscie(after,'B','A',true))
})
test('Bez kamienia też trzeba potwierdzić powrót',()=>{
 assert.throws(()=>przejscie(plan(),'B','A',false))
 const back=przejscie(plan(),'B','A',true)
 assert.equal(back.kamien,undefined)
 assert.equal(back.etap,'zloz')
})
test('Kamień nie przechodzi żadnym kursem, także w stronę B',()=>{
 const out=przejscie({...start(),kamien:{z:'X'}},'A','B',true)
 assert.equal(out.kamien.depozyt,'A')
 const held={...plan(),kamien:{z:'B'},etap:'powrot',wspomnienie:{tekst:'Kot',wybor:[0,1,1,2,1]}}
 const back=przejscie(held,'B','A',true)
 assert.deepEqual(back.kamien,{z:'B',depozyt:'B'})
 assert.deepEqual(held.kamien,{z:'B'})
 assert.deepEqual(back.wspomnienie,held.wspomnienie)
 assert.deepEqual(przejscie({...plan(),kamien:out.kamien},'B','A',true).kamien,out.kamien)
})
test('Jeden finał i zgodny numer żetonu',()=>{
 const back=przejscie(plan(),'B','A',true)
 assert.throws(()=>odbierz({...back,odpis:'inny'}))
 const gotowe=odbierz(back)
 assert.equal(gotowe.odebrano,true)
 assert.throws(()=>odbierz(gotowe))
 assert.throws(()=>przejscie(gotowe,'A','B',true))
 assert.throws(()=>przejscie({...back,etap:'powrot'},'B','A',true))
})
test('Sieć promów oddzielnie od lotnisk. Hala C ma osobny identyfikator',()=>{
 const {porty,linie}=JSON.parse(readFileSync('public/porty.json'))
 const [from,to,target]=['Sliema','Pozzallo','Katania'].map(n=>porty.find(p=>p[1]===n))
 assert.ok(linie.some(l=>l[0]===from[0]&&l[1]===to[0]))
 assert.ok(target)
 const actual=JSON.parse(readFileSync('src/porty/porty.json'))
 const c=actual.find(p=>p.name===target[1])
 assert.equal(c.annex,'LICC')
 assert.equal(c.id,'p03')
 assert.ok(JSON.parse(readFileSync('public/'+c.path)).buildings.length>0)
})
