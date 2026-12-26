/** What the player can see on the screen, in map px: its middle and half extents. */
export type Kadr = { x: number; y: number; hx: number; hy: number };
type Punkt = { x: number; y: number };

/** `v` = the camera's worldView (KameraTerenu already swaps its sides on a quarter turn). */
export function kadrKamery(v: { width: number; height: number; centerX: number; centerY: number } | undefined, p: Punkt): Kadr {
  if (!v || !(v.width > 0)) return { x: p.x, y: p.y, hx: 320, hy: 200 };
  return { x: v.centerX, y: v.centerY, hx: v.width / 2, hy: v.height / 2 };
}

/** How far outside the frame (0 = in it). People stand taller than their feet, so callers add a margin. */
export const pozaKadrem = (k: Kadr, p: Punkt) =>
  Math.max(0, Math.abs(p.x - k.x) - k.hx, Math.abs(p.y - k.y) - k.hy);

/** Room for a whole figure (or a bike) beyond the edge. */
export const MARGINES = 24;
