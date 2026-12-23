import {cechyO, kodujId, nazwaMagiczna, PRZEDROSTKI, losujCechy, grupaPrzedmiotu, wysysanieGracza, kolorCech} from '../../src/content/afiksy';
import {PRZEDMIOTY,mieczZeSkrzyni} from '../../src/content/przedmioty';
import {setLanguage} from '../../src/i18n';
import assert from 'node:assert/strict';
setLanguage('pl');
let seed=151;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const swing=()=>({weapon:'stalowy~wampir3'});
const roll=wysysanieGracza();
const multi=swing();
assert.equal(roll(multi,0,0,5,()=>0),0);
assert.equal(roll(multi,3,0,5,()=>.2),0);
assert.equal(roll(multi,3,100,5,()=>0),0); // same swing, failed roll
assert.equal(roll(swing(),3,100,0,()=>0),0);
assert.equal(roll(swing(),3,100,.25,()=>0),.25);
assert.equal(roll({weapon:'stalowy~wampir1'},3,2099,5,()=>0),0);
assert.equal(roll(swing(),3,2100,5,()=>.1999),1);
assert.equal(roll(multi,3,5000,5,()=>0),0); // very late server acknowledgement
for(const count of [1,8]){
 const proc=wysysanieGracza();
 let hp=0;
 for(let ms=0;ms<10000;ms+=10){
   const attack=swing();
   for(let i=0;i<count;i++)hp+=proc(attack,3,ms,10,()=>0);
 }
 assert.equal(hp,5);
}
console.log('PASS one roll per swing, positive damage, full and fractional HP, cooldown across tiers, 5 HP max per 10s');
const sword=PRZEDMIOTY.find(p=>p.id==='stalowy')!;
const generated=new Set(),names=new Set(),full=new Set();
for(let i=0;i<200000;i++){
 const c=cechyO('bron',3,5,random),key=kodujId('stalowy',c);
 const {nazwa,podpis}=nazwaMagiczna(sword.nazwa,c);
 assert(podpis&&!podpis.includes('undefined'));
 generated.add(key);names.add(nazwa);full.add(nazwa+' '+podpis);
}
console.log('Purple IDs, titles, with subtitles',generated.size,names.size,full.size);
for(const item of PRZEDMIOTY.filter(p=>!p.id.includes('~')&&(!p.baza||p.baza===p.id)&&grupaPrzedmiotu(p))){
 const name=nazwaMagiczna(item.nazwa,{przedrostek:{id:grupaPrzedmiotu(item)==='bron'?'wampir':'twardy',stopien:3}}).nazwa
 console.log(name)
}
const counts:Record<string,number>={};let leech=0,top=0;
for(let i=0;i<1000000;i++){
 const c=losujCechy(sword,'szef',5,10,random);
 const color=c?kolorCech(c):'zloty';counts[color]=(counts[color]??0)+1;
 if(c?.przedrostek?.id==='wampir'){leech++;if(c.przedrostek.stopien===3)top++}
}
console.log('1M eligible weapons from tier 5 boss, level 10',counts,leech,top,PRZEDROSTKI.wampir.wartosci);
const tiers=[0,0,0,0];
for(let i=0;i<100000;i++){
 const base=['stalowy_jakosc0','stalowy','stalowy_jakosc2','stalowy_jakosc3','stalowy_jakosc4'][i%5];
 const id=mieczZeSkrzyni(base,false,5,10,random);
 const item=PRZEDMIOTY.find(p=>p.id===id)!;
 assert.equal(item.jakosc,i%5);
 tiers[id===base?0:+id.slice(-1)]++;
}
console.log('100k steel swords, ordinary chest class 5, hero 10, by tier incl. plain',tiers)
assert(tiers.every(n=>n>0))

// Fixed level 10, one enemy, standing still. Repeat every available attack.
// Continuous contact. The last strike before breath can spend partial stamina.
import {gear,pointsForLevel,cooldown,hitChance,stylWalki} from '../../src/inventory';
import {ZADYSZKA,ZASOBY,maxStaminy} from '../../src/content/zasoby';
const lvl=10, cap=16, max=maxStaminy(lvl);
gear.equip.bron='stalowy~wampir3'; gear.equip.dystans=null;
for(const skill of [5,10,20]){
 gear.skills.miecz=pointsForLevel(skill);
 const delay=cooldown('miecz'), accuracy=hitChance('miecz',false);
 const swings:number[]=[];
 for(let ms=0,s=max;ms<10000;){
   swings.push(ms);
   s-=ZASOBY.koszt.cios*stylWalki().koszt;
   if(s<=.5){ms+=ZADYSZKA.stoiMs+ZADYSZKA.krokMs;s=max*ZADYSZKA.wraca}
   else ms+=delay;
 }
 for(const stopien of [1,2,3] as const){
   let old=0,current=0;
   const weapon='stalowy~wampir'+stopien;
   for(let i=0;i<10000;i++){
     let before=cap,after=cap,next=1000;
     const proc=wysysanieGracza();
     for(const ms of swings){
       while(ms>=next){before--;after--;next+=1000}
       const hit=random()<accuracy, r=random();
       if(hit && before<cap && r<[.25,.35,.5][stopien-1]){before++;old++}
       const gain=proc({weapon},hit?5:0,ms,cap-after,()=>r);
       after+=gain;current+=gain;
     }
   }
   assert(current<old && current<=50000);
   console.log('10s, 9 HP lost, skill, delay, swings, tier, old, new',skill,delay,swings.length,stopien,old/10000,current/10000)
 }
}
