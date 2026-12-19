import type { Pose } from './world';
// The server resolves membership and names from the current game session.
export type Hero = { seat: number; self: boolean; name: string; level: number; outfit: Record<string, unknown> };
export type Goal = 'walk' | 'dungeon' | 'rift';
export type Signal = 'here' | 'wait' | 'ready';
export type Command =
  | { op: 'sync'; pose: Pose | null }
  | { op: 'read'; board?: string }
  | { op: 'create'; goal: Goal; board?: string }
  | { op: 'inspect' | 'join'; code: string }
  | { op: 'boardJoin'; board: string; id: string }
  | { op: 'signal'; signal: Signal }
  | { op: 'renew' | 'leave' };
export type Notice = { id: string; leader: string; level: number; goal: Goal; free: number };
export type Party = {
  id: string; goal: Goal; members: Hero[]; board?: string;
  invite?: { code: string; until: number };
  ping?: { seq: number; name: string; signal: Signal; at: number };
};
export type Snapshot = {
  poses?: Array<{seat: number; pose: Pose; ageMs: number}>;
  now: number; party?: Party; notices: Notice[]; preview?: Notice;
  error?: 'invalid' | 'expired' | 'full' | 'member' | 'denied';
};
export interface PartyTransport {
  request(command: Command): Promise<Snapshot>;
}
export const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const validCode = (s: string) => s.length === 6 && [...s].every(c => alphabet.includes(c));
