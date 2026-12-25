// Miejsce bez drzew i ozdób ulicy: obrócony prostokąt (wypożyczalnie pojazdów). Bez importów – działa też w Workerze.
/** Środek, oś (radiany), pół długości wzdłuż osi, od–do w poprzek. */
export interface Polana { x: number; y: number; os: number; a: number; b0: number; b1: number }
export const wPolanie = (p: Polana, x: number, y: number) => {
  const dx = x - p.x, dy = y - p.y, c = Math.cos(p.os), s = Math.sin(p.os), v = dy * c - dx * s;
  return Math.abs(dx * c + dy * s) <= p.a && v >= p.b0 && v <= p.b1;
};
