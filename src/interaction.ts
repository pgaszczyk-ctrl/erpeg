/** A concrete object, shared by highlighting, picking and execution. Coordinates are map feet. */
export interface InteractionTarget {
  id: string; x: number; y: number; label: string; kind: 'talk' | 'enter' | 'use';
  run(): void;
  range?: number;
  priority?: boolean;
  /** Short verb for the ACT button itself (e.g. „Zbierz jabłka”, „Ścinaj”); none = the button just says ACT. */
  krotko?: string;
  /** Secret target (field stones): E/ACT work, but no frame, no label and no verb give it away. */
  ukryty?: boolean;
}
export class InteractionSelection {
  id: string | null = null;
  private pinned = false;
  clear() { this.id = null; this.pinned = false; }
  pick(t: InteractionTarget) { this.id = t.id; this.pinned = true; }
  /**
   * `facing` = where the hero looks (unit-ish vector). Among doors, people and trees in reach the nearest one in the
   * looking direction wins (owner, 30 Nov 2026: „wygrywa najbliższy obiekt w kierunku patrzenia bohatera”): an object
   * behind the hero counts up to 1.8× as far as it is.
   */
  update(targets: InteractionTarget[], x: number, y: number, range: number, facing?: { x: number; y: number }) {
    const distance = (t: InteractionTarget) => Math.hypot(t.x - x, t.y - y);
    const fl = facing ? Math.hypot(facing.x, facing.y) : 0;
    const look = (t: InteractionTarget) => {
      const d = distance(t);
      if (!fl || d < 1) return d;
      const cos = ((t.x - x) * facing!.x + (t.y - y) * facing!.y) / (d * fl);
      return d * (1 + 0.4 * (1 - cos));
    };
    const available = targets.filter(t => distance(t) <= (t.range ?? range));
    const current = available.find(t => t.id === this.id);
    const preferred = available.filter(t => t.priority);
    // A person standing by a door wins over the door (report #14: E opened the church instead of the guard in it).
    const score = (t: InteractionTarget) => look(t) - (t.kind === 'talk' ? 16 : 0);
    const nearest = (preferred.length ? preferred : available).reduce<InteractionTarget | null>((a, b) => !a || score(b) < score(a) ? b : a, null);
    // A deliberate selection persists until it leaves reach; automatic selection has hysteresis.
    if (current && (this.pinned || !nearest || (!!current.priority === !!nearest.priority && score(nearest) + 8 >= score(current) * .72))) return current;
    this.pinned = false;
    this.id = nearest?.id ?? null;
    return nearest;
  }
}

/** Screen separation includes the compressed ground Y axis and upright bodies above the feet. */
export function interactionSpot(origin: {x:number;y:number}, people: {x:number;y:number}[], doors: {x:number;y:number}[],
  free: (x:number,y:number)=>boolean, cameraY: number, reachable: (x:number,y:number)=>boolean = () => true): {x:number;y:number} | null {
  for (let r = 30; r <= 150; r += 12) {
    for (let i = 0; i < 24; i++) {
      const a = i * Math.PI / 12;
      const x = origin.x + Math.cos(a)*r, y = origin.y + Math.sin(a)*r;
      if (people.some(p => Math.hypot((p.x-x)/30, (p.y-y)*cameraY/40) < 1)) continue;
      if (doors.some(p => Math.hypot((p.x-x)/28, (p.y-y)*cameraY/34) < 1)) continue;
      // Room for feet and a player walking around either side.
      if (free(x,y) && free(x-8,y) && free(x+8,y) && free(x,y+8) && free(x,y-8) && reachable(x,y)) return {x,y};
    }
  }
  return null; // Retry when more terrain is loaded, never place inside a wall or on another target.
}
