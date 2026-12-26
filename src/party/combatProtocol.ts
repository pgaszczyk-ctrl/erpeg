// Surface combat. Scope the cache to one local session, realm and party.
// Coordinates always use CityMap.toLatLon, never camera pixels.
import type { PlanPoziomu } from './jama';
export type CombatPoint = { lat: number; lon: number };
export type CombatSpawn = CombatPoint & { slot: string; kind: string };
export type CombatScope = { partyId: string; groupKey: string };
export type CombatWave = 1 | 2 | 3 | 4 | 5;
export type Effect = 'normal'|'heavy'|'sweep'|'bleed'|'burn'|'special';
/** A special attack the server counts itself: `cast` = one use, shared by everyone it strikes; `part` see TrafienieFx.specjal. */
export type Special = { skill: string; cast: string; part?: number };
/** What holds the enemy now, ends in the server's clock (docs/sql/party_ataki.sql). */
export type FoeEffects = { held?: number; daze?: number; mark?: string | null; root?: number; slow?: number; slowBy?: number; shock?: number; shockBy?: number;
  /** docs/sql/party_wrogowie.sql: armour (until, the side it faces), exposed, in flames, under ground, still a mound. */
  shell?: number; shellAt?: number; open?: number; burn?: number; under?: true; mimic?: true };
/** The attack the server chose: `at` its start, `hit` the blow; from where, at what point (`lock` = fixed now), where a run ends; `cut` = stunned out of it. */
export type EnemyAct = { seq: number; a: string; at: number; hit: number; lat: number; lon: number; aLat: number; aLon: number; tLat?: number; tLon?: number; pow: number; lock?: true; cut?: true };
/** The street round a fight, 80 × 80 cells of 2 m, north-west corner first: 1 = free. */
export type PlanUlicy = { w: number; h: number; lat: number; lon: number; dlat: number; dlon: number; bits: string };
export type CombatCommand = CombatScope & (
  | ({ op: 'start'; wave: CombatWave; grate?:true; enemies: CombatSpawn[]; cave?: PlanPoziomu; walls?: PlanUlicy } & CombatPoint)
  | { op: 'read' | 'reset' }
  | ({ op: 'hit'; effect?:Effect; power?: number; lifeId: string; actionId: string; at: number } & Partial<Special>)
);
export type CombatEnemy = CombatSpawn & {
  role: string; enemyKey: string; lifeId: string; hp: number; maxHp: number; phase: number;
  state: 'idle' | 'chase' | 'windup' | 'recover' | 'dead';
  target: number | null; attackAt: number | null; resistance: string | null;
  strike: { seq: number; seat: number; at: number; damage: number } | null;
  deathId: string | null; eligible: boolean;
  /** Missing = a server without party_ataki.sql. */
  fx?: FoeEffects;
  /** Missing = a server without party_wrogowie.sql; null = it has not attacked yet. */
  act?: EnemyAct | null;
  /** Łup od 10% wkładu. Brak pola = starszy serwer, łup jak dotąd. */
  loot?: boolean | null;
  /** Łowca: goni tego z drużyny, kto najmniej wytrzyma (docs/sql/party_sila_156.sql). */
  hunter?: boolean;
};
export type CombatSnapshot = CombatScope & {
  family: string; now: number; version: number; wave: CombatWave; rank: CombatWave;
  driver: number | null; nextAt: number | null; closed: boolean;
  enemies: CombatEnemy[];
  /** Drużyna jest pod ziemią: mapa podziemia i poziom, na który schodzi się teraz. */
  cave?: { map: string; level: number;
    /** Ile osób było naraz na trwającym poziomie. Od tego zależy życie wrogów (docs/sql/party_sila_156.sql). */
    crew?: number };
  ack: null | { actionId: string; lifeId: string; damage: number; duplicate: boolean;
    /** The server rolled a bow critical or a crushing blow (1.153). */
    special?: 'crit' | 'crush' | null;
    /** The oak essence stunned the target: it lost its blow and cannot strike for a moment. */
    stun?: true };
  error?: 'gear' | 'late' | 'dead' | 'range' | 'cooldown' | 'conflict' | 'wave' | 'nearby';
};
export type CombatResult = CombatSnapshot | { error: 'denied' | 'invalid' | 'missing' | 'limit' };
export const COMBAT_RPC = 'party_combat_d04';

// Use immutable site identity and generator slot (e.g. plan.czlonek.id).
// Never use scene array indices, session nonce, or an enemy's moving position.
export function combatGroupKey(source: 'ulica' | 'scenka' | 'spawn', site: string) {
  if (!/^[a-zA-Z0-9._:,/|+-]{1,140}$/.test(site)) throw Error('Invalid combat site');
  return source + ':' + site;
}
export function combatHit(s: CombatSnapshot, lifeId: string, actionId = crypto.randomUUID(),effect:Effect='normal',extra:Partial<Special>&{power?:number}={}): CombatCommand {
  return { op:'hit', effect, ...extra, partyId:s.partyId, groupKey:s.groupKey, lifeId, actionId, at:s.now };
}

// Poll only active groups. No background timer, writes, or dependencies for solo.
// A retry can carry an ack even if its snapshot is older than a concurrent read.
export class CombatReplica {
  readonly scope: CombatScope;
  current?: CombatSnapshot;
  private strikes = new Map<string, number>();
  constructor(scope: CombatScope) {
    this.scope = { partyId: scope.partyId, groupKey: scope.groupKey };
  }
  receive(r: CombatResult, self: number) {
    const events: NonNullable<CombatEnemy['strike']>[] = [];
    if (!('version' in r) || r.partyId !== this.scope.partyId || r.groupKey !== this.scope.groupKey)
      return { applied:false, events, ack:null };
    const prev = this.current;
    if (prev && (r.version < prev.version || (prev.version === r.version && r.now < prev.now)))
      return { applied:false, events, ack:r.ack };
    if (prev?.wave !== r.wave) this.strikes.clear();
    for (const e of r.enemies) {
      const hit = e.strike;
      if (!hit || hit.seq <= (this.strikes.get(e.lifeId) ?? 0)) continue;
      this.strikes.set(e.lifeId, hit.seq);
      if (prev?.wave === r.wave && hit.seat === self && hit.at >= prev.now && r.now-hit.at < 1500)
        events.push(hit);
    }
    this.current = r;
    return { applied:true, events, ack:r.ack };
  }
}
