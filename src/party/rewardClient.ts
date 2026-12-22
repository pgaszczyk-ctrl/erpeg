import { api, offline, rpc } from '../api';
import { nastepnyWpisWalki } from '../balans/pamiec';
import { zapiszExp } from '../balans/zapis';
import { session } from '../quests';
import { TEST } from '../version';
import { isPilot, settleNear } from '../near/combat';
import { createCombatRewards } from './combatRewards';

// Lazy reads: quests.ts may import this adapter during module initialization.
const d06 = createCombatRewards({
  realm: TEST ? 'test' : 'prod',
  token: () => offline.demo ? '' : session.token,
  kills: kind => session.stats.kills[kind] ?? 0,
  next: nastepnyWpisWalki,
  exp: zapiszExp,
  rpc: (fn,args,signal) => rpc(fn,args,false,undefined,signal),
  save: (...args) => api.save(...args),
});

// Pilot receipts only update the in-memory session. Neither the expedition
// ledger nor the real character save accepts these claims.
export const rewards = {
  ...d06,
  capture(): ReturnType<typeof d06.capture> {
    return isPilot(session.token)?async()=>true:d06.capture();
  },
  settle(...args:Parameters<typeof d06.settle>){
    const [death,kind,,apply]=args;
    return isPilot(session.token)?settleNear(session.token,death,kind,apply):d06.settle(...args);
  }
};
