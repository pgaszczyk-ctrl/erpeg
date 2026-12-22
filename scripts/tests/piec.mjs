import assert from 'node:assert/strict';
import {Piec,paliwa} from '../../src/pojazdy/piec.ts';

const rowne=(a,b)=>assert.ok(Math.abs(a-b)<1e-5, a+' != '+b);
function gra(zna=false){
  const stan={wegiel:20,drewno:20,chrust:20,arkion:20};
  let pelny=false;
  const piec=new Piec({
    ile:f=>stan[f],zna:f=>zna||f!=='arkion',
    wez:(f,n)=>{if(stan[f]<n)return false;stan[f]-=n;return true;},
    oddaj:f=>{if(pelny)return false;stan[f]++;return true;}
  });
  return {piec,stan,pelno:b=>pelny=b};
}
{
 const {piec,stan}=gra();
 assert.deepEqual(piec.opcje().map(o=>o.f),['wegiel','drewno','chrust']);
 assert.ok(!piec.doloz('arkion',1));
 for(const n of [0, -1, 0.1, NaN,Infinity,11]) assert.ok(!piec.doloz('wegiel',n));
 assert.equal(stan.wegiel,20);
 piec.wczytaj({drewno:Infinity,wegiel:-1,chrust:1e10,arkion:NaN});
 assert.deepEqual(piec.zapisz(),{});
 console.log('PASS hidden mineral, invalid requests, bad saves');
}
for (const [f,n,km] of [['wegiel',10,10/1.5],['drewno',5,5/3],['chrust',10,10/6],['arkion',10,500]]){
 const {piec,stan,pelno}=gra(true);
 assert.ok(piec.doloz(f,1) && piec.doloz(f,n-1));
 assert.ok(piec.udzial<=1);
 piec.zwroc();
 assert.ok(!piec.doloz(f,n+1));
 assert.ok(piec.doloz(f,n));
 rowne(piec.metry,km*1000);rowne(piec.udzial,1);
 assert.ok(!piec.doloz(f,1));
 assert.ok(!piec.doloz(f==='wegiel'?'drewno':'wegiel',1));
 const caly=piec.metry;
 piec.jedz(0);piec.jedz(-5);piec.jedz(NaN);rowne(piec.metry,caly);
 piec.jedz(100);
 assert.equal(piec.opcja(f).zajete,n);
 assert.ok(!piec.doloz(f,1));
 const zapis=piec.zapisz();
 piec.wczytaj(zapis);
 assert.equal(stan[f],19);
 assert.equal(piec.metry,0);
 piec.zwroc();piec.zwroc();
 assert.equal(stan[f],19);
 assert.ok(piec.doloz(f,1));
 rowne(piec.metry,paliwa[f].metry-100);
 assert.ok(piec.doloz(f,n-1));
 rowne(piec.metry,caly-100);
 piec.jedz(paliwa[f].metry-100);
 assert.equal(piec.opcja(f).zajete,n-1);
 assert.ok(piec.doloz(f,1));
 rowne(piec.metry,caly);
 pelno(true);piec.zwroc();piec.zwroc();
 assert.ok(piec.doloz(f,2));
 rowne(piec.metry,paliwa[f].metry*2);
 pelno(false);piec.zwroc();
 assert.equal(stan[f],19);
 piec.doloz(f,n);
 for(let i=0;i<10000;i++) piec.jedz(caly/10000);
 rowne(piec.metry,0);
 assert.equal(piec.paliwo,undefined);
 piec.zwroc();assert.equal(stan[f],19-n);
 console.log('PASS',f,n,km,'km, partial, return, full bag, refill, depletion');
}
const {piec,stan}=gra();
for(let i=0;i<1000;i++){
 assert.ok(piec.doloz('wegiel',2));
 piec.jedz(1);
 piec.zwroc();
}
assert.equal(stan.wegiel,18);
rowne(piec.zapisz().wegiel,1000/3);
console.log('PASS 1000 mounts × 1 m = 1.5 coal');
