import type {CombatCommand, CombatResult,CombatEnemy} from '../party/combatProtocol';
import {xpShare,type SharedDeath,type Share,type Split} from '../party/combatRewards';
import {offline} from '../api';

// Ephemeral pilot. No Postgres RPCs, device saves or transferable awards.
export const isPilot=(token:string)=>offline.demo && token?.startsWith('pilot:');
type Send=(message:unknown)=>void;
type Site={key:string;lat:number;lon:number};
type Reply={nearby?:Site[];unpaid?:CombatEnemy[];type:'combat';rid:string;seat:number;results?:CombatResult[];approved?:boolean;split?:Split;error?:string};
type Arena={uid:string;room:string;seat:number;size:number;send:Send};
let arena:Arena|undefined;
const pending=new Map<string,(r?:Reply)=>void>();
type History={token:string;holder:string;paid:Set<string>;busy:Set<string>};
let current:History|undefined;
function history(token:string){
  if(current?.token!==token){
    current={token,holder:crypto.randomUUID(),paid:new Set(),busy:new Set()};
  }
  return current;
}
function acknowledge(a:Arena,deathId:string,attempt:string){
  // If the server is down, discovery replays this ACK from memory.
  void request(a,{saved:{deathId,attempt}}).catch(()=>{});
}

export function configureCombat(uid:string,send:Send){
  if(arena?.uid===uid){arena.send=send;return}
  clearCombat();
  arena={uid,room:'near-open',seat:0,size:2,send};
}
export function clearCombat(){
  arena=undefined;
  for(const respond of pending.values())respond();
}
export const openCombat=(token:string)=>isPilot(token)?arena:undefined;
export function receiveCombat(msg:Reply){
  if(msg?.type==='combat')pending.get(msg.rid)?.(msg);
}
function request(a:Arena,data:object){
  return new Promise<Reply>((resolve,reject)=>{
    const rid=crypto.randomUUID();
    const timer=setTimeout(()=>pending.get(rid)?.(),3500);
    pending.set(rid,r=>{
      clearTimeout(timer);
      pending.delete(rid);
      if(arena!==a||!r||r.error||!Number.isSafeInteger(r.seat))reject(Error('M20 unavailable'));
      else{a.seat=r.seat;resolve(r)}
    });
    try{a.send({type:'combat',rid,...data})}
    catch{pending.get(rid)?.()}
  });
}
export async function combatFrame(a:Arena,commands:CombatCommand[]){
  const r=await request(a,{commands});
  if(!Array.isArray(r.results))throw Error('M20 invalid reply');
  return r.results;
}
export async function discoverCombat(a:Arena,token:string,alreadyPaid:(e:CombatEnemy)=>boolean){
  const h=history(token);
  const r=await request(a,{discover:true,holder:h.holder});
  const unpaid:CombatEnemy[]=[];
  for(const enemy of r.unpaid??[]){
    const id=enemy.deathId;
    if(!id||h.busy.has(id))continue;
    if(h.paid.has(id))acknowledge(a,id,h.holder);
    else if(alreadyPaid(enemy)){
      const claim={deathId:id,enemyKey:enemy.enemyKey,attempt:h.holder};
      const approved=await request(a,{claim});
      if(approved.approved)acknowledge(a,id,h.holder);
    }else unpaid.push(enemy);
  }
  return {sites:r.nearby??[],unpaid};
}
export async function settleNear(token:string,death:SharedDeath,kind:string,apply:(share?:Share)=>boolean){
  const a=openCombat(token);
  if(!a||!death.enemyKey.startsWith(kind+'|'))return 'unavailable';
  const h=history(token),id=death.deathId;
  if(h.paid.has(id)){acknowledge(a,id,h.holder);return 'duplicate'}
  if(h.busy.has(id))return 'duplicate';
  h.busy.add(id);
  try{
    const reply=await request(a,{claim:{...death,attempt:h.holder}});
    if(!reply.approved||openCombat(token)!==a||current!==h)return 'unavailable';
    h.paid.add(id);
    if(!apply(reply.split?xpShare(reply.split):undefined)){
      h.paid.delete(id);
      return 'skipped';
    }
    acknowledge(a,id,h.holder);
    return 'staged';
  }finally{h.busy.delete(id)}
}
