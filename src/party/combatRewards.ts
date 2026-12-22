// One instance per client, shared across scene restarts. No socket, timer or storage.
import type { SaveData } from '../api';

export type Split = {weights:string[]; index:number};
export type Share = (pool:number)=>number;
export type Credit = { deathId: string; enemyKey: string; at: string; split?:Split|null };

// The server sends anonymous integer weights in the same per-death tie order
// used by the save validator. No minimum per participant and no last-hit bonus.
export function xpShare(split:Split):Share {
  const {weights,index}=split;
  if (!Array.isArray(weights)||!Number.isInteger(index)||index<0||index>=weights.length||
      weights.some(x=>typeof x!=='string'||!(/^[1-9][0-9]{0,39}$/).test(x))) throw Error('Invalid damage allocation');
  const units=weights.map(s=>BigInt(s));
  const sum=units.reduce((a,b)=>a+b,0n);
  return pool=>{
    if(!Number.isSafeInteger(pool)||pool<0)throw Error('Invalid EXP pool');
    const parts=units.map(n=>n*BigInt(pool));
    const remaining=BigInt(pool)-parts.reduce((s,n)=>s+n/sum,0n);
    const rest=parts[index]%sum;
    const before=parts.filter((n,i)=>n%sum>rest||(n%sum===rest&&i<index)).length;
    return Number(parts[index]/sum)+(BigInt(before)<remaining?1:0);
  };
}
export type SharedDeath = Pick<Credit,'deathId'|'enemyKey'>;
type Journal = 'ruchy'|'extra';
type Claim = SharedDeath & { kind: string; journal: Journal; seq: number; attempt: string };
type Host = {
  realm: 'test'|'prod';
  token(): string;
  kills(kind: string): number;
  next(journal: Journal): number;
  exp(value: number): string;
  rpc(name: string, args: Record<string,unknown>, signal?: AbortSignal): Promise<unknown>;
  save(token: string, data: SaveData, exp: number, signal?: AbortSignal): Promise<boolean>;
};
const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function createCombatRewards(host: Host) {
  function fresh(token: string) {
    return { token, staged: new Map<string,Claim>(), busy: new Set<string>(), broken: false };
  }
  let state = fresh('');
  function current() {
    const token = host.token();
    if (token !== state.token) state = fresh(token);
    return state;
  }
  function check(s: typeof state) {
    if (!s.token || current() !== s || s.broken) throw Error('D06: session');
  }

  // Keep the server timestamp verbatim (microseconds). Do not reconstruct
  // eligibility from current seats, leader, nearby sprites or the last hit.
  async function read(s: typeof state, id?: string, after?: Credit): Promise<Credit[]> {
    check(s);
    const rows = await host.rpc('party_rewards_d06', {
      p_token:s.token, p_realm:host.realm, p_death:id ?? null,
      p_after:after ? {at:after.at, deathId:after.deathId} : null,
    },AbortSignal.timeout(6000));
    check(s);
    if (!Array.isArray(rows) || rows.length>32 || rows.some(c =>
      !c || !uuid.test(c.deathId) || typeof c.enemyKey!=='string' || typeof c.at!=='string'))
      throw Error('D06: invalid response');
    return rows;
  }

  // D05 invokes the ordinary synchronous kill path ONLY inside apply.
  // Return false for a stale actor before making any change. Never await inside.
  async function settle(death: SharedDeath, kind: string, journal: Journal, apply: (share?:Share)=>boolean) {
    const s = current();
    check(s);
    const deathId = death.deathId.toLowerCase(), enemyKey = death.enemyKey;
    if (!uuid.test(deathId) || !enemyKey || !kind) throw Error('D06: invalid death');
    if (s.busy.has(deathId) || s.staged.has(deathId)) return 'duplicate';
    s.busy.add(deathId);
    try {
      const [credit] = await read(s,deathId);
      check(s);
      if (credit?.deathId !== deathId || credit.enemyKey !== enemyKey) return 'unavailable';
      if (s.staged.size >= 256) throw Error('D06: save required');
      const share=credit.split==null?undefined:xpShare(credit.split);
      const before = host.kills(kind), seq = host.next(journal);
      // A quest checkpoint can take a snapshot inside the callback.
      s.staged.set(deathId,{deathId,enemyKey,kind,journal,seq,attempt:crypto.randomUUID()});
      try {
        const applied = apply(share);
        if (applied === false && host.kills(kind) === before && host.next(journal) === seq) {
          s.staged.delete(deathId);
          return 'skipped';
        }
        if (applied !== true || host.kills(kind) !== before+1 || host.next(journal)<=seq)
          throw Error('D06: incomplete kill');
      } catch (e) {
        // Cannot safely undo arbitrary quest/loot mutations. Require a reload
        // from the last confirmed save instead of replaying partial side effects.
        s.broken = true;
        throw e;
      }
      return 'staged';
    } finally { s.busy.delete(deathId); }
  }

  // Capture alongside structuredClone(data), BEFORE entering saveChain.
  // Failed requests retain the same attempt, even if a newer save is queued.
  function capture() {
    const s = current(), claims = [...s.staged.values()];
    return async (token: string, data: SaveData, exp: number, signal?: AbortSignal) => {
      if (s.broken) throw Error('D06: session');
      if (!claims.length) return host.save(token,data,exp,signal);
      if (token !== s.token) throw Error('D06: session');
      check(s);
      const ok = await host.rpc('party_save_d06',{
        p_token:token,p_realm:host.realm,p_claims:claims,p_save:data,p_exp:host.exp(exp),
      },signal);
      if (ok !== true) throw Error('D06: save failed');
      for (const c of claims) if (s.staged.get(c.deathId) === c) s.staged.delete(c.deathId);
      return true;
    };
  }
  return { settle, capture, pending:(after?: Credit)=>read(current(),undefined,after) };
}
