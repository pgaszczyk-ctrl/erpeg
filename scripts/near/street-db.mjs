import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
const {PGlite}=createRequire(import.meta.url)('@electric-sql/pglite')
export async function setupStreet(){
 const db=process.env.HEAL_BIN?await (await import('./healing-postgres.mjs')).fresh():new PGlite()
 await db.exec(`create role anon; create role authenticated;
 create schema near37; create table near37.testers(owner uuid primary key);
 create table public.players(id uuid default gen_random_uuid() primary key, name text, owner uuid default gen_random_uuid(), dead boolean default false, session_open boolean default true, session_expires_at timestamptz default now()+interval '1 day', token_hash text);
 create function public._player_by_token(p_token text) returns public.players language sql stable security definer set search_path='' as $$
 select * from public.players where token_hash=p_token and session_open and not dead and session_expires_at>now() $$;`)
 for(const f of ['party_d02','street-party','street'])await db.exec(readFileSync('docs/sql/'+f+'.sql','utf8'))
 return {db,add:async(name,token,voice=false)=>{
   const {rows:[row]}=await db.query('insert into public.players(name,token_hash) values($1,$2) returning id,owner',[name,token])
   if(voice)await db.query('insert into near37.testers values($1)',[row.owner])
   return row.id
 },call:async({p_token,p_pose,p_hero,p_cmd,p_known})=>db.transaction(async tx=>{
    await tx.exec('set local role anon')
    return (await tx.query('select public.street_sync($1,$2::jsonb,$3::jsonb,$4::jsonb,$5::jsonb) as snap',[p_token,p_pose??null,p_hero??{},p_cmd??null,p_known??{}])).rows[0].snap
 })}
}
