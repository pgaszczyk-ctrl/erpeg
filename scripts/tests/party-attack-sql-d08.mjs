// Isolated PGlite: validates exactly the SQL helper installed in party_d02.sql.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {PGlite}=createRequire(import.meta.url)(process.env.PGLITE_MODULE||'@electric-sql/pglite');
const db=new PGlite();
try{
  await db.exec('create role anon; create role authenticated; create schema party_d02_private;');
  const source=fs.readFileSync('docs/sql/party_d02.sql','utf8');
  const start=source.indexOf('-- D08: cosmetic attack snapshots only;');
  const end=source.indexOf('create function public.party_d02(',start);
  assert(start>=0&&end>start);await db.exec(source.slice(start,end));
  const h={stream:'0123456789abcdef',events:[[1,'cios',3.1416,300],[2,'mocny',1.5708,200],[3,'luk',0,100],[4,'czar',-1.5708,0]]};
  const run=async value=>(await db.query('select party_d02_private.valid_attack_history($1::jsonb) as ok',[JSON.stringify(value)])).rows[0].ok;
  assert.equal(await run(h),true);
  assert.equal(await run({...h,events:Array.from({length:8},(_,i)=>[999992+i,'mocny',-3.1416,2999-i])}),true);
  for(const bad of [null,[],{}, {...h,extra:1},{...h,stream:123},{...h,stream:'x'},{...h,events:[]},{...h,events:null},{...h,events:{}},{...h,events:[...h.events,...h.events,...h.events]},
    {...h,events:[[1,'fire',0,0]]},{...h,events:[[1,'cios',4,0]]},{...h,events:[[1,'cios','0',0]]},{...h,events:[[1,'cios',0,-1]]},
    {...h,events:[[1,'cios',0,3001]]},{...h,events:[[0,'cios',0,0]]},{...h,events:[[1000000,'cios',0,0]]},{...h,events:[[1.5,'cios',0,0]]},
    {...h,events:[[1,'cios',0,0],[1,'luk',0,0]]},{...h,events:[[2,'cios',0,0],[1,'luk',0,0]]},{...h,events:[[1,'cios',0,0],[2,'luk',0,1]]},{...h,events:[null]}])assert.equal(await run(bad),false,JSON.stringify(bad));
  const max={op:'sync',pose:{lat:-89.9999999,lon:-179.9999999,angle:-3.1416,lift:-127.99,level:-1,walking:false,attack:999999,attackKind:'mocny',attackAngle:-3.1416,attacks:{stream:'ffffffffffffffff',events:Array.from({length:8},(_,i)=>[999992+i,'mocny',-3.1416,2999-i])}}};
  const size=(await db.query('select octet_length($1::jsonb::text) as bytes',[JSON.stringify(max)])).rows[0].bytes;
  assert(size<1024);console.log('SQL validator PASS; max JSONB command',size,'B');
}finally{await db.close();}
