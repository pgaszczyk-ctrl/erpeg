// The hero figure every scene shows: the code-drawn chibi. The 3D model (three.js + GLB) was removed on 28 Nov 2026
// (owner: „GLB usuń z gry bez sentymentu”); without the chibi (`?chibi=0`) the drawn sheet stays as a fallback.
import type Phaser from 'phaser';
import { LudzikChibi, chibi } from './LudzikChibi';

export type Bohater = LudzikChibi;

export function nowyBohater(scene: Phaser.Scene, opcje: { klucz?: string; skala?: number } = {}): Bohater | undefined {
  return chibi() ? new LudzikChibi(scene, opcje) : undefined;
}
