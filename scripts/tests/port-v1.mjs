import assert from 'node:assert/strict'
import {plans,locations,price} from '../siec/katalog-v1.mjs'
import {createRequire} from 'node:module'
const ids=new Set(locations(true).map(p=>p.id))
for(const x of plans){
 const rev=plans.find(y=>y.a===x.b&&y.b===x.a)
 assert.ok(ids.has(x.a)&&ids.has(x.b)&&rev)
 assert.equal(x.fare,rev.fare)
 assert.ok(x.fare>2*x.cost&&x.fare>=8000&&x.fee*6>3000+x.cost)
 assert.equal(x.cost,x.legs.reduce((s,l)=>s+l[2],0))
}
assert.ok(price(7000,7200).fare>price(7000,3600).fare)
assert.throws(()=>price(-1,120))
console.log(ids.size,'wejść,',plans.length,'kierunków, ceny OK')
if(!process.env.PORT_TEST_PG)process.exit(0)
// Only the disposable PostgreSQL fixture from port-v1-fixture.sql. Never point at a live server.
const {Pool}=createRequire(import.meta.url)(process.env.PORT_TEST_PG)
const pool=new Pool({host:'127.0.0.1',port:5489,user:'agent',database:'t01'})
const sql=async(q,args)=>(await pool.query(q,args)).rows
const op=async(token,from,to,action,amount=0,link=null,rev=null,request=crypto.randomUUID())=>{
 const [x]=await sql('select public.port_trip_v1($1,$2,$3,$4,$5,$6,$7,$8) as r',[token,from,to,action,rev,amount,link,request])
 return x.r
}
const a='p02',b='p03'
async function add(token,coins=50000){
 const f={numer:'1',odpis:'1',odebrano:true,etap:'gotowe',A:'p02',B:'p01',kursy:['1/bilet','1/pieczec'],kamien:{z:'p01',depozyt:'p01'}}
 return (await sql("insert into public.players(token_hash,save) values($1,$2) returning id",[token,{coins,story:{f07:f,piec:{szczelina:{progress:{scene:12,marks:['finish_intro']}}}},tu:{x:7074,y:4262,s:1.92,m:'lot-1'}}]))[0].id
}
try{
 assert.equal((await sql("select current_setting('portfixture.test') as v"))[0].v,'yes')
 const lines=await sql('select a,b,cost,seconds from exp1129.port_v1_route')
 assert.equal(lines.length,plans.length)
 const id=await add('M')
 await assert.rejects(op('wrong',a,b,'list'))
 assert.equal((await op('M',a,b,'list')).closed,true)
 await sql('insert into exp1129.port_v1_pilot values($1)',[id])
 assert.deepEqual((await op('M',a,b,'list')).ports,['p01'])
 await assert.rejects(op('M',a,b,'jump',-9200))
 await sql('update exp1129.port_v1_config set courtyards=true,trade=true')
 const q=await op('M',a,b,'quote')
 assert.equal(q.fare,9200)
 await sql('update exp1129.port_v1_config set factor=3,per_hour=1500,minimum=12000')
 assert.equal((await op('M',a,b,'quote')).fare,15300)
 await assert.rejects(op('M',a,b,'jump',-9200))
 await sql('update exp1129.port_v1_config set factor=2,per_hour=600,minimum=8000')
 const req=crypto.randomUUID()
 const first=await op('M',a,b,'book',-3770,null,null,req)
 assert.deepEqual(await op('M',a,b,'book',-3770,null,null,req),first)
 await assert.rejects(op('M',a,b,'book',-3770))
 await assert.rejects(op('M',a,b,'finish',0,null,first.rev))
 await assert.rejects(sql("update public.players set save=save#-'{story,f07,portRev}' where token_hash='M'"))
 await sql("update exp1129.port_v1_account set ticket=ticket||jsonb_build_object('ready',now()-interval '1 second')")
 const landed=await op('M',a,b,'finish',0,null,first.rev)
 assert.equal(landed.landing.m,'lot-2')
 const mounted=await op('M',b,null,'mount',-3000,null,landed.rev)
 assert.equal(mounted.money,43230)
 await sql('update exp1129.port_v1_config set opened=true')
 await add('P',300)
 const offer=await op('P',a,b,'quote')
 assert.ok(offer.link)
 await assert.rejects(op('P',a,b,'jump',-9200,offer.link))
 assert.equal((await sql('select uses from exp1129.port_v1_link'))[0].uses,0)
 const names=Array.from({length:7},(_,i)=>'p'+i)
 for(const name of names)await add(name)
 const results=await Promise.allSettled(names.map(name=>op(name,a,b,'jump',-9200,offer.link)))
 assert.equal(results.filter(x=>x.status==='fulfilled').length,6,JSON.stringify(results))
 const due=6*q.fee
 assert.equal((await op('M',b,a,'list',0,null,mounted.rev)).due,due)
 const collected=await op('M',b,null,'collect',due,null,mounted.rev)
 assert.equal(collected.money,43230+due)
 await assert.rejects(op('M',b,null,'collect',due,null,collected.rev))
 await add('D');await add('D2')
 await sql("update public.players set owner=(select owner from public.players where token_hash='D') where token_hash='D2'")
 const race=await Promise.allSettled(['D','D2'].map(n=>op(n,a,b,'jump',-9200)))
 assert.equal(race.filter(x=>x.status==='fulfilled').length,1)
 await add('R')
 const trip=await op('R',a,b,'book',-3770)
 await sql("update exp1129.port_v1_config set resonance=tstzrange(now()-interval '1 second',now()+interval '1 hour')")
 await add('S')
 const free=await op('S',a,b,'jump',0)
 assert.equal(free.money,50000)
 await sql((await import("node:fs")).readFileSync("docs/sql/port_v1_pause.sql","utf8"))
 assert.equal((await op('R',a,b,'cancel',3770,null,trip.rev)).money,50000)
 const returned=await op('M',b,a,'return',0,null,collected.rev)
 assert.equal(returned.landing.m,'lot-1')
 assert.equal((await sql("select save#>>'{story,f07,kamien,depozyt}' as d from public.players where token_hash='M'"))[0].d,'p01')
 console.log('PostgreSQL OK. Pilot, retry, stale save, refund, 7 concurrent buyers, 6 receipts, offline credit, resonance, emergency return.')
}finally{await pool.end()}
