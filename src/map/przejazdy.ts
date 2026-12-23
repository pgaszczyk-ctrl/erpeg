/**
 * World maps: buildings a road runs straight through. A road on the surface can't cross a solid house, so such a
 * "building" is a bridge pylon, a toll gate, a bridge tower or a gateway – and the way through it must stay open
 * (owner, 23 Dec 2026: Puente General Rafael Urdaneta in Maracaibo was closed by its six pylons, drawn as houses).
 * No DOM and no map: pure geometry in the tile's half-metres.
 */
export type Droga = { kind: string; bridge: boolean; pts: number[][] };
/** A way through a building: the road's kind and its line, [x, y, x, y, …]. */
export type Przejazd = [string, number[]];

const JEZDNIE = new Set(['major', 'medium', 'minor']);
/** Shorter crossings (half-metres) are only a road brushing a corner. */
const MIN_W_SRODKU = 6;

const wewnatrz = (r: number[][], x: number, y: number) => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++)
    if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
  return c;
};

/**
 * Which roads run through this outline: any road for wagons, and any bridge (a covered footbridge too).
 * `konstrukcja` = part of the bridge or a roof over the road rather than a house: it is not to be drawn as one.
 */
export function przejazdy(rings: number[][][], box: number[], drogi: Droga[], warstwa: number, adres: boolean) {
  const lista: Przejazd[] = [];
  let konstrukcja = false;
  for (const d of drogi) {
    const jezdnia = JEZDNIE.has(d.kind);
    if (!jezdnia && !d.bridge) continue;
    let w = 0;
    const pts: number[] = [];
    for (let i = 1; i < d.pts.length; i++) {
      const [ax, ay] = d.pts[i - 1], [bx, by] = d.pts[i];
      if (Math.max(ax, bx) < box[0] || Math.min(ax, bx) > box[2] || Math.max(ay, by) < box[1] || Math.min(ay, by) > box[3]) continue;
      const dl = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(dl));
      let tu = 0;
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n, x = ax + (bx - ax) * t, y = ay + (by - ay) * t;
        // Courtyards (inner rings) are open already.
        if (wewnatrz(rings[0], x, y) && !rings.slice(1).some((r) => wewnatrz(r, x, y))) tu += dl / n;
      }
      if (!tu) continue;
      w += tu;
      if (pts.at(-2) !== ax || pts.at(-1) !== ay) pts.push(ax, ay);
      pts.push(bx, by);
    }
    if (w < MIN_W_SRODKU) continue;
    lista.push([d.kind, pts]);
    if (jezdnia && !adres && (d.bridge || warstwa >= 1)) konstrukcja = true;
  }
  return { lista, konstrukcja };
}
