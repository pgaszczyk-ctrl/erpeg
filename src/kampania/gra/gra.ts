import type Phaser from 'phaser'
import type {CityMap} from '../../map/CityMap'
import type {Player} from '../../objects/Player'
import type {StanKampanii} from '../stan'
import type {DanePieca} from './sprawa'

/** One revision of a case. All choices go through the same save and reward ledger. */
export interface Gra {
 s:StanKampanii
 rozmowa():void
 mowi(kto:string,tekst:string,prawa:boolean,opcje:[string,()=>void][]):void
 dane:DanePieca
 city:CityMap
 sc:Phaser.Scene
 player:Player
 okno(tekst:string,opcje:[string,()=>void][],tytul?:string):void
 zmien(w:string,zastepstwo?:boolean,po?:()=>void):void
 toast(tekst:string,ms?:number):void
 zapisz(po?:()=>void):void
 przelot():void
 fala(n:0|1|2|3,po:()=>void):void
 alchemia():void
}
