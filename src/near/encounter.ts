import {gear,item} from '../inventory'
// High-tier gear has not been issued by the pilot. Use only a server-known
// loan equivalent, including for spells fired with another weapon equipped.
export function loanWeapon(ranged:boolean){
  const main=gear.equip.bron;
  if(ranged)return item(main)?.rodzaj==='magia'?'rozdzka_szkolna':'luk_rekruta';
  return !main?'fists':main==='kijek'?'kijek':'miecz_rekruta';
}
