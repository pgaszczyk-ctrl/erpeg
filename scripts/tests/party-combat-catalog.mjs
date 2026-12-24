// node --import tsx scripts/tests/party-combat-catalog.mjs > catalog.sql
// Snapshot for D04, checked into the migration so deployment needs SQL only.
import {readFileSync} from 'node:fs';
import {bronie,bazaBroni} from '../../src/content/bron.ts';
import {styl} from '../../src/balans/style.ts';
import {ODPORNOSCI} from '../../src/content/zywioly.ts';
import {RANGI,ROLE,RODZINY} from '../../src/balans/grupy/dane.ts';
import {kosztPoziomu} from '../../src/content/przedmioty.ts';
import {dokladnyProg} from '../../src/content/progresja.ts';

const monsters = readFileSync('src/objects/Slime.ts','utf8');
const rows = [...monsters.matchAll(/^  (\w+): \{.*? hp: (\d+),.*?chaseSpeed: (\d+),.*?damage: ([\d.]+),/gm)];
if (rows.length !== 71) throw Error('Review ENEMY_KINDS');
function values(name, data) {
  console.log('insert into party_d02_private.'+name+' values');
  console.log(data.map(row=>'  ('+row.map(x=>typeof x==='number'?x:"'"+(typeof x==='string'?x:JSON.stringify(x)).replaceAll("'","''")+"'").join(',')+')').join(',\n')+';');
}
values('combat_kind', rows.map(([,kind,hp,speed,dmg])=>[kind,+hp,+speed,+dmg,ODPORNOSCI[kind]??{}]));
values('combat_weapon',bronie().map(p=>[p.id,...bazaBroni(p),p.rodzaj??'miecz',p.zywiol??(p.rodzaj==='magia'?'magia':'fizyczny'),
  styl(p).czas,styl(p).zasieg,p.oburacz??'',p.wymaganySkill??1,p.wymaganyPoziom??1,p.mocWymaga??1]));
// The column `extra` (Przedmiot.dodatki) comes with docs/sql/party_zywioly.sql, checked by party-zywioly.mjs.
let points=0;
values('combat_level',Array.from({length:20},(_,i)=>[i+1,Number(dokladnyProg(i+1)),i?points+=kosztPoziomu(i+1):0]));
values('combat_rule',Object.entries({RANGI,ROLE,RODZINY}));
