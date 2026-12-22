import type { RodzajWroga } from './fabula';
import { zTabeli } from './walka';

/**
 * Bossowie (właściciel, 22.12.2026: „podnieś życie bossom”): życie z ENEMY_KINDS (razy trudność, gwiazdki, piętro) mnoży
 * się jeszcze według poziomu bohatera, żeby na najlepszy sprzęt walka nie kończyła się po kilku strzałach, a początkujący
 * dostał tylko trochę dłuższą. Dzikie smoki tak samo (GameScene.dragonFight); Cień smoka ma życie liczone w ciosach bohatera.
 * Walki drużynowe liczy serwer (własna tabela życia, bez tego mnożnika).
 */
export const BOSSOWIE: ReadonlySet<RodzajWroga> = new Set([
  'koziol', 'herszt', 'wielki_herszt', 'upior', 'krasnolud_wodz', 'rabus_herszt', 'kajman_stary', 'szczurzy_krol',
  'borowy', 'baba_wodna', 'poludnica', 'licho',
]);
export const ZYCIE_BOSSA: [number, number][] = [[1, 1.2], [20, 2.5]];

export const jestBossem = (k: RodzajWroga) => BOSSOWIE.has(k);
export const zycieBossa = (poziomBohatera: number) => zTabeli(ZYCIE_BOSSA, poziomBohatera);
