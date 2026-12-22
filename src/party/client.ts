import { TEST } from '../version';
import { session } from '../quests';
import { gear } from '../inventory';
import { strojPostaci } from '../chibi/LudzikChibi';
import { poziomPostaci } from '../content/historia';
import { sciezkaGry } from '../sciezka';
import { validCode, type PartyTransport, type Snapshot, type Command } from './protocol';

import { RPC, offline } from '../api';
import { localPose, receivePoses, safeOutfit, resetPartyAttackCursors } from './world';
import { resetHistoriiAtakow } from './atak';

export const enabled = () => !offline.demo && !!session.token && !!session.name;
const key = 'exp-party:' + sciezkaGry();
let pending = '';
export function rememberInvite() {

  const hash = new URLSearchParams(location.hash.slice(1));
  const code = hash.get('party');
  if (code !== null) {
    history.replaceState(history.state,'',location.pathname + location.search);
    pending = validCode(code) ? code : '';
    try { sessionStorage.setItem(key,pending); } catch { /* in-memory fallback */ }
  } else {
    try { pending = sessionStorage.getItem(key) || ''; } catch { /* unavailable */ }
  }
}
export const hasInvite = () => enabled() && !!pending;
export function takeInvite() {
  const code = pending;
  pending = '';
  try { sessionStorage.removeItem(key); } catch { /* in memory only */ }
  return code;
}
export const inviteUrl = (code: string) => location.origin + sciezkaGry() + '#party=' + code;

let seat = 0;
let roster:Snapshot['party'];
export const astralParty=()=>inParty()?roster:undefined;
export const combatParty = () => inParty() && seat ? {room:group,seat,size} : undefined;
let identity = '', group = '', size = 0, lastLook = 0;
let queue = Promise.resolve();
const transport: PartyTransport = {
  async request(cmd) {
    const token = session.token;
    if (!enabled()) throw Error();
    const update = ['create','join','boardJoin'].includes(cmd.op) ||
      (cmd.op === 'sync' && performance.now()-lastLook > 3500);
    const hero = update ? { level: poziomPostaci(session.exp),
      outfit: safeOutfit(strojPostaci(session.look, session.name, gear.equip)) } : {};
    const res = await fetch(RPC.url + 'party_d02', {
      method:'POST', credentials:'omit', referrerPolicy:'no-referrer', headers:RPC.headers,
      body: JSON.stringify({p_token: token, p_realm: TEST ? 'test' : 'prod', p_cmd: cmd, p_hero: hero}),
      signal:AbortSignal.timeout(5000),
    });
    if (!res.ok) throw Error();
    const s: Snapshot = await res.json();
    if (!s || !Array.isArray(s.notices) || !Number.isFinite(s.now) || token !== session.token) throw Error();
    if (update) lastLook = performance.now();
    return s;
  },
};

export function request(cmd: Command): Promise<Snapshot> {
  const token = session.token;
  const result = queue.then(async () => {
    if (token !== session.token || !enabled()) throw Error();
    if (cmd.op === 'sync') cmd.pose = document.hidden ? null : localPose();
    const sentAt = performance.now();
    const s = await transport.request(cmd);
    const id = s.party?.id ?? '';
    if (id !== group || identity !== token) {
      receivePoses([],[]);
      resetPartyAttackCursors();
      resetHistoriiAtakow();
    }
    identity = token;
    group = id;
    roster = s.party;
    seat = s.party?.members.find(m => m.self)?.seat ?? 0;
    size = s.party?.members.length ?? 0;
    if (cmd.op === 'sync' && s.party) receivePoses(s.poses ?? [],s.party.members,performance.now()-sentAt);
    return s;
  });
  queue = result.then(() => {}, () => {});
  return result;
}
export const inParty = () => enabled() && identity === session.token && !!group;
export const partySize = () => inParty() ? size : 0;

// A street invitation can establish a real D02 party while the solo HUD is
// asleep. Read the authoritative roster through the same serial request queue.
// A late street packet cannot force a join or leave. The server decides both.
let streetReload: Promise<void> | undefined;
export async function refreshStreetParty(partyId: string | null): Promise<void> {
  if (!enabled() || TEST || !partyId || (inParty() && group === partyId)) return;
  if (streetReload) return streetReload;
  streetReload = request({op:'read'}).then(() => {}).finally(() => { streetReload = undefined; });
  return streetReload;
}
