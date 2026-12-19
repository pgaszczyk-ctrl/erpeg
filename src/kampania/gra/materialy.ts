import {gear,addEssence,groupCount,fruitCount,takeGroup,takeFruit} from '../../inventory'
import type {Owoc} from '../../content/sklepy'
import type {Wynik} from '../stan'

export type Przepis=NonNullable<Wynik['wytworzenie']>
export function maMroz(){
 return gear.bag.some(s=>s&&'esencja'in s&&s.esencja==='mroz')
}
export function skladniki(p:Przepis){
 const lista:[Owoc|'warzywa'|'grzyby',number][]=p==='mroz'?[['warzywa',5],['grzyby',2]]:
    p==='stroiki'?[['miedz',3],['zebatki',2],[fruitCount('nic_pajecza')?'nic_pajecza':'wloczka',1]]:
    [['ruda_zelaza',2],['zebatki',3],['sadza',2]]
 return lista.map(([id,n])=>({id,n,ile:id==='warzywa'||id==='grzyby'?groupCount(id):fruitCount(id)}))
}
/** Caller authorizes a single Q02 revision. Subsidies never go through the bag. */
export function wytworz(p:Przepis,zastepstwo=false):'ok'|'braki'|'miejsce'{
 const l=skladniki(p)
 if(!zastepstwo&&l.some(a=>a.ile<a.n))return 'braki'
 const bag=structuredClone(gear.bag),counts={...gear.resources.counts}
 const cofnij=()=>{gear.bag=bag;gear.resources.counts=counts}
 for(const {id,n,ile} of l){
   const k=Math.min(n,ile)
   if(!k)continue
   if(!(id==='warzywa'||id==='grzyby'?takeGroup(id,k)===k:takeFruit(id,k))){cofnij();return 'braki'}
 }
 if(p==='mroz'&&!addEssence('mroz')){cofnij();return 'miejsce'}
 return 'ok'
}
