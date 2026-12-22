import {ENEMY_KINDS} from '../objects/Slime';
import {createArena} from './arena.js';

export function createCombat(clock=Date.now){
  return createArena(ENEMY_KINDS,clock);
}
