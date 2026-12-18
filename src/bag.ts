import type { Gear, Slot } from './inventory';

/** Scan the grid in reading order. Works with short legacy arrays and interior holes. */
export function freeCell(bag: Gear['bag'], capacity: number): number {
  for (let i = 0; i < capacity; i++) if (!bag[i]) return i;
  return -1;
}

export function putInFreeCell(bag: Gear['bag'], capacity: number, slot: Slot): boolean {
  const i = freeCell(bag, capacity);
  if (i < 0) return false;
  bag[i] = slot;
  return true;
}
