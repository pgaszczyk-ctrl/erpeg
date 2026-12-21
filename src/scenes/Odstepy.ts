/** Distances on the ground, independent of zoom, heading and the frame of the sprite. */
type Point = { x: number; y: number };
type Body<T extends Point> = { p: T; r: number; left: number; index: number; x: number; y: number };
type Step<T> = (p: T, x: number, y: number) => boolean;

export const LUZ_M = 1.5;
export const promienM = (scale: number) => 1.55 * Math.max(.7, Math.min(1.9, scale));

/** One area of interest, one frame. A zero budget makes an actor an anchor.
 * Callers decide where a foot can land. The solver never changes AI velocities. */
export class Odstepy<T extends Point> {
  private cells = new Map<number, Body<T>[]>();
  private bodies: Body<T>[] = [];
  private cell: number;
  private gap: number;

  constructor(m: number) {
    this.cell = 8 * m; // greater than two maximum radii plus the gap
    this.gap = LUZ_M * m;
  }

  dodaj(p: T, r: number, limit: number) {
    this.bodies.push({ p, r, left: limit, index: this.bodies.length, x: p.x, y: p.y });
  }

  rozsun(step: Step<T>, mijanie = false) {
    if (this.bodies.length < 2) return;
    for (let pass = 0; pass < 3; pass++) {
      this.cells.clear();
      let changed = false;
      for (const a of this.bodies) {
        const x = Math.floor(a.p.x / this.cell), y = Math.floor(a.p.y / this.cell);
        for (let i = x - 1; i <= x + 1; i++) for (let j = y - 1; j <= y + 1; j++) {
          const bucket = this.cells.get(i * 65536 + j);
          if (!bucket) continue;
          for (const b of bucket) {
            if (!a.left && !b.left) continue;
            const dx = a.p.x - b.p.x, dy = a.p.y - b.p.y;
            // A point anchor (the hero) must still be reachable by the shortest bite.
            const min = a.r && b.r ? a.r + b.r + this.gap : this.gap * 1.2;
            if (dx * dx + dy * dy >= min * min) continue;
            const d = Math.hypot(dx, dy), overlap = min - d;
            if (overlap < .005) continue;
            // Two identical spawns have no normal. A stable angle breaks symmetry without RNG.
            const angle = (a.index * 13 + b.index) * 2.39996323;
            const same = !d || (pass === 0 && a.x === b.x && a.y === b.y);
            let nx = same ? Math.cos(angle) : dx / d, ny = same ? Math.sin(angle) : dy / d;
            // Collinear queues otherwise stay collinear even after an exact overlap.
            // Use a consistent side only in deep penetration, fade out as space opens up.
            // Walkers on the same road pass each other on a consistent side.
            const bok = mijanie && pass === 0;
            if (!same && (bok || d < min * .55)) {
              const turn = bok ? .48 : (1 - d / (min * .55)) * ((a.index + b.index) % 2 ? 1 : -1);
              const c = Math.cos(turn), s = Math.sin(turn);
              [nx, ny] = [nx * c - ny * s, nx * s + ny * c];
            }
            const first = this.push(a, nx, ny, b.left ? overlap / 2 : overlap, step);
            const second = this.push(b, -nx, -ny, overlap - first, step);
            if (first || second) changed = true;
          }
        }
        const key = Math.floor(a.p.x / this.cell) * 65536 + Math.floor(a.p.y / this.cell);
        const bucket = this.cells.get(key);
        if (bucket) bucket.push(a);
        else this.cells.set(key, [a]);
      }
      if (!changed) break;
    }
  }

  private push(a: Body<T>, nx: number, ny: number, amount: number, step: Step<T>) {
    const d = Math.min(amount, a.left);
    if (!d) return 0;
    const { p } = a;
    // At a wall slide along its free axis, leaving any unspent correction to the other actor.
    const dx = d * nx, dy = d * ny;
    if (step(p, p.x + dx, p.y + dy)) { a.left -= d; return d; }
    if (dx && dy) {
      if (step(p, p.x + dx, p.y)) { a.left -= Math.abs(dx); return dx * nx; }
      if (step(p, p.x, p.y + dy)) { a.left -= Math.abs(dy); return dy * ny; }
    }
    return 0;
  }
}
