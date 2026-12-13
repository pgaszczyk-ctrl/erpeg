// Wielopoziomowe podziemia (atlas bestiariusza, etap 5; liczby w content/lochy.ts GLEBIA): wyrwa w piwnicy zajętego
// domu prowadzi do jaskini (−2 … −5), której numer wynika z numeru domu; na jednym poziomie stoi szyb ze skrótem.
// Czyste funkcje (bez Phasera) – liczy je też test w Node.
import { rng } from '../rng';
import { GLEBIA } from '../content/lochy';
import { hashLochu, podloga, type PlanLochu } from './plan';

/** Czy piwnica tego domu ma wyrwę (tylko dom z piwnicą). */
export function wyrwaDomu(seed: number, piwnica: boolean) {
  return piwnica && rng(hashLochu(`wyrwa:${seed}`))() < GLEBIA.szansa;
}

/** Numer jaskini pod domem (stały link: ten sam dom → ta sama jaskinia). */
export function seedJaskini(seed: number) {
  return hashLochu(`jaskinia-pod-domem:${seed}`);
}

/** Ile poziomów ma jaskinia pod domem. */
export function poziomyGlebi(seed: number) {
  const [a, b] = GLEBIA.poziomy;
  return a + Math.floor(rng(hashLochu(`glebia:${seed}`))() * (b - a + 1));
}

/** Na którym poziomie jaskini stoi szyb ze skrótem. */
export function poziomSzybu(seed: number) {
  return Math.min(GLEBIA.skrotNa, poziomyGlebi(seed));
}

/** Kratka z wolnym 3×3 wokół (dla wyrwy i szybu). */
function wolne3(p: PlanLochu, x: number, y: number) {
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!podloga(p, x + dx, y + dy)) return false;
  return true;
}

/** Najlepsza kratka komnaty: najbliżej jej środka, z wolnym 3×3, z dala od `unikaj`. */
function wKomnacie(p: PlanLochu, k: PlanLochu['komnaty'][number], unikaj: ({ x: number; y: number } | null | undefined)[]) {
  let best: { x: number; y: number } | null = null, bd = Infinity;
  for (let y = k.y0; y < k.y1; y++) for (let x = k.x0; x < k.x1; x++) {
    if (!wolne3(p, x, y)) continue;
    if (unikaj.some((q) => q && Math.abs(q.x - x) <= 3 && Math.abs(q.y - y) <= 3)) continue;
    const d = Math.hypot(x - k.cx, y - k.cy);
    if (d < bd) { bd = d; best = { x, y }; }
  }
  return best;
}

/** Usuń ozdoby z miejsca wyrwy/szybu. */
function oczysc(p: PlanLochu, q: { x: number; y: number }) {
  p.ozdoby = p.ozdoby.filter((o) => Math.abs(o.x - q.x) > 2 || Math.abs(o.y - q.y) > 2);
}

/** Piwnica: wyrwa w najdalszym pokoju (nie przy schodach, nie przy skrzyni). */
export function postawWyrwe(p: PlanLochu): { x: number; y: number } | null {
  const unikaj = [p.schody, p.start, p.maSkrzynie ? p.skrzynia : null];
  // Najpierw pokoje bez skrzyni (przy skrzyni trwa walka ze strażnikiem – wyrwa by w niej zginęła).
  const kom = [...p.komnaty].sort((a, b) => Number(a.skarb && p.maSkrzynie) - Number(b.skarb && p.maSkrzynie) || b.glebokosc - a.glebokosc);
  for (const k of kom) {
    if (k.wejscie && kom.length > 1) continue;
    const q = wKomnacie(p, k, unikaj);
    if (q) { oczysc(p, q); return q; }
  }
  // Mała piwnica: dowolna kratka z wolnym 3×3 najdalej od schodów.
  let best: { x: number; y: number } | null = null, bd = -1;
  for (let y = 1; y < p.h - 1; y++) for (let x = 1; x < p.w - 1; x++) {
    if (!wolne3(p, x, y) || unikaj.some((u) => u && Math.abs(u.x - x) <= 2 && Math.abs(u.y - y) <= 2)) continue;
    const d = Math.hypot(x - p.schody.x, y - p.schody.y);
    if (d > bd) { bd = d; best = { x, y }; }
  }
  if (best) oczysc(p, best);
  return best;
}

/** Jaskinia: szyb w komnacie w połowie drogi (nie przy wejściu, zejściu ani skarbie). */
export function postawSzyb(p: PlanLochu): { x: number; y: number } | null {
  const unikaj = [p.schody, p.start, p.zejscie, p.maSkrzynie ? p.skrzynia : null];
  const kom = p.komnaty.filter((k) => !k.wejscie && !(k.skarb && p.maSkrzynie)).sort((a, b) => Math.abs(a.glebokosc - 0.5) - Math.abs(b.glebokosc - 0.5) || Number(b.duza) - Number(a.duza));
  for (const k of kom) {
    const q = wKomnacie(p, k, unikaj);
    if (q) { oczysc(p, q); return q; }
  }
  return null;
}

/** Kratka u stóp drabiny szybu (tu staje bohater, który zszedł skrótem). */
export function podSzybem(p: PlanLochu): { x: number; y: number } | null {
  const s = p.szyb;
  if (!s) return null;
  return podloga(p, s.x, s.y + 1) ? { x: s.x, y: s.y + 1 } : s;
}
