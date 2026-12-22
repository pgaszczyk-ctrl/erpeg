import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {PGlite}=createRequire(import.meta.url)('@electric-sql/pglite')
export async function setup(){
 const db=new PGlite()
 const uid=crypto.randomUUID()
 await db.exec("create role anon;create role authenticated;create schema auth;create table auth.users(id uuid,email_confirmed_at timestamptz,deleted_at timestamptz);create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('app.uid',true),'')::uuid $$;")
 await db.query('insert into auth.users values($1,now(),null)',[uid])
 await db.exec(readFileSync('docs/sql/near37.sql','utf8'))
 return {db,call:async(args,signed=false)=>db.transaction(async tx=>{
    await tx.exec('set local role '+(signed?'authenticated':'anon'))
    await tx.query("select set_config('app.uid',$1,true)",[signed?uid:''])
    return (await tx.query('select public.near37_exchange($1,$2,$3,$4,$5) as m',[args.p_op,args.p_ticket,args.p_seq,args.p_ack,args.p_data])).rows[0].m
 })}
}
if(process.argv[1].endsWith('test-db.mjs')){
 const {db,call}=await setup()
 const send=(op,ticket,seq=0,ack=0,data='',signed=false)=>call({p_op:op,p_ticket:ticket,p_seq:seq,p_ack:ack,p_data:data},signed)
 const k=crypto.randomUUID()
 assert.equal(await send('create',k),null)
 const a=await send('create',k,0,0,'',true)
 assert((await send('sync',a.ticket)).waiting)
 const b=await send('join',a.invite)
 assert.equal(await send('join',a.invite),null)
 assert.equal(await send('sync',k),null)
 assert.equal((await send('sync',a.ticket,1,0,'ABC')).sent,1)
 assert.equal((await send('sync',b.ticket)).data,'ABC')
 await db.exec("update near37.rooms set stamp=array['epoch','epoch']::timestamptz[]")
 assert.equal((await send('sync',b.ticket,1,1,'DEF')).data,'')
 assert.equal((await send('sync',a.ticket)).data,'DEF')
 await db.exec('update near37.rooms set bytes=33554432')
 assert.equal(await send('sync',b.ticket,2,1,'over'),null)
 assert.equal(await send('sync',a.ticket),null)
 assert.equal((await db.query("select has_table_privilege('anon','near37.rooms','select') as ok")).rows[0].ok,false)
 await db.close();console.log('PASS SQL: authentication, one use, relay, ack, quota, isolation')
}
