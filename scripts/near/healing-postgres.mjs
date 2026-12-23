// Memory-limited runners can use a fresh, isolated cluster instead of WASM.
// Requires pg and a path to the native PostgreSQL binaries. Never accepts a DB URL.
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,writeFileSync,unlinkSync} from 'node:fs'
import {createRequire} from 'node:module'
export async function fresh(){
 const {Client}=createRequire(import.meta.url)('pg')
 const root=mkdtempSync('/tmp/healing-')
 const run=(cmd,...args)=>execFileSync(process.env.HEAL_BIN+'/'+cmd,['-D',root,...args],{stdio:'pipe'})
 const port=35000+Math.floor(Math.random()*25000), password=crypto.randomUUID()
 const file=root+'.pw'
 writeFileSync(file,password,{mode:0o600})
 run('initdb','-A','scram-sha-256','--pwfile='+file,'-U','postgres','--no-locale','-E','UTF8')
 unlinkSync(file)
 run('pg_ctl','-l',root+'/db.log','-o',"-k '' -p "+port+" -h 127.0.0.1 -c shared_buffers=8MB -F",'-w','start')
 const pg=new Client({host:'127.0.0.1',port,password,database:'postgres',user:'postgres'})
 await pg.connect()
 const query=(...args)=>pg.query(...args)
 return {query,exec:query,close:async()=>{await pg.end();run('pg_ctl','-m','fast','-w','stop');rmSync(root,{recursive:true})}}
}
