import { api, offline, rpc } from '../api';
import { nastepnyWpisWalki } from '../balans/pamiec';
import { zapiszExp } from '../balans/zapis';
import { session } from '../quests';
import { TEST } from '../version';
import { createCombatRewards } from './combatRewards';

// Lazy reads: quests.ts may import this adapter during module initialization.
export const rewards = createCombatRewards({
  realm: TEST ? 'test' : 'prod',
  token: () => offline.demo ? '' : session.token,
  kills: kind => session.stats.kills[kind] ?? 0,
  next: nastepnyWpisWalki,
  exp: zapiszExp,
  rpc: (fn,args,signal) => rpc(fn,args,false,undefined,signal),
  save: (...args) => api.save(...args),
});
