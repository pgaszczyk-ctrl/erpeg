import { POZIOMY, type Zagadka } from './content/zagadki';
import { zadanieLogiczne } from './zagadkiLogiczne';

// Riddle levels by the player's age (content/trudnosc.ts `wiek`) and the made-up sums. Node-safe (no Phaser), so
// quizzes.ts and the tests can use it; scenes/Npcs.ts re-exports these.

export function levelForAge(age: number) {
  const i = POZIOMY.findIndex((p) => age <= p.wiekDo);
  return i < 0 ? POZIOMY.length - 1 : i;
}

/**
 * The lowest riddle level for a player of this age (owner, 19 Dec 2026: Normal = 12+, from grade 4 of primary
 * school to the end of secondary school; the baby questions only on Family). Family may go anywhere (0).
 */
export function najnizszyPoziom(age: number) {
  return age <= 7 ? 0 : levelForAge(age);
}

/** The riddle level for this age moved by `przesun` (an easier/harder person), never under the age's floor. */
export function poziomZagadki(age: number, przesun = 0) {
  return Math.min(POZIOMY.length - 1, Math.max(najnizszyPoziom(age), levelForAge(age) + przesun));
}

/** Sums the game makes up, harder for older players. */
export function rachunek(level: number, r: () => number): Zagadka {
  // From level 2 (Normal and up) no bare sums: a little story or a logic puzzle instead.
  if (level >= 2) return zadanieLogiczne(level, r);
  const n = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
  const near = (v: number, spread: number) => {
    const set = new Set<number>([v]);
    while (set.size < 4) set.add(Math.max(0, v + n(-spread, spread)));
    return [...set].map(String);
  };
  if (level === 0) {
    if (r() < 0.5) {
      const a = n(1, 25);
      const b = n(1, 40 - a);
      return { pytanie: `Ile to jest ${a} + ${b}?`, odpowiedzi: near(a + b, 4) };
    }
    const a = n(5, 40);
    const b = n(1, a);
    return { pytanie: `Ile to jest ${a} − ${b}?`, odpowiedzi: near(a - b, 4) };
  }
  if (level === 1) {
    if (r() < 0.5) {
      const a = n(2, 10);
      const b = n(2, 10);
      return { pytanie: `Ile to jest ${a} × ${b}?`, odpowiedzi: near(a * b, 6) };
    }
    const a = n(20, 70);
    const b = n(10, 99 - a);
    return { pytanie: `Ile to jest ${a} + ${b}?`, odpowiedzi: near(a + b, 10) };
  }
  if (level === 2) {
    const k = r();
    if (k < 0.34) {
      const a = n(11, 30);
      const b = n(3, 9);
      return { pytanie: `Ile to jest ${a} × ${b}?`, odpowiedzi: near(a * b, 12) };
    }
    if (k < 0.67) {
      const b = n(3, 9);
      const c = n(4, 15);
      return { pytanie: `Ile to jest ${b * c} : ${b}?`, odpowiedzi: near(c, 3) };
    }
    const p = [10, 20, 25, 50][n(0, 3)];
    const v = n(2, 20) * 20;
    return { pytanie: `Ile to jest ${p}% z ${v}?`, odpowiedzi: near((p * v) / 100, 10) };
  }
  // Level 3: equations and powers.
  if (r() < 0.5) {
    const x = n(2, 15);
    const a = n(2, 9);
    const b = n(1, 30);
    return { pytanie: `Rozwiąż: ${a}·x + ${b} = ${a * x + b}. Ile wynosi x?`, odpowiedzi: near(x, 3) };
  }
  const a = n(11, 25);
  return { pytanie: `Ile to jest ${a}²?`, odpowiedzi: near(a * a, 20) };
}

