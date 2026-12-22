// Deterministic workload probe, not a device FPS benchmark.
import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import assert from 'node:assert/strict'
const code=stripTypeScriptTypes(readFileSync('src/chibi/LudzieChibi.ts','utf8').replace(/^import .*$/gm,''),{mode:'transform'})
let allocations=0,depths=0,reads=0,added
class Sprite{
 active=true;visible=true;alpha=1;depth=2;x=50;y=50
 constructor(key){this.texture={key}}
 getData(k){if(!this.data){allocations++;this.data=new Map()}return this.data.get(k)}
 setData(k,v){this.getData(k);this.data.set(k,v);return this}
 setCrop(...a){this.isCropped=!!a.length;return this}
 setVisible(v){this.visible=v;return this}
 setTexture(key){this.texture={key};return this}
 setPosition(x,y){this.x=x;this.y=y;return this}
 setScale(){return this}setOrigin(){return this}setAlpha(){return this}
 setDepth(d){this.depth=d;depths++;return this}
 destroy(){this.active=false}
}
const sc={children:{list:[]},time:{now:10},events:{on:(_,fn)=>added=fn,off:()=>{}},
 cameras:{main:{worldView:{x:0,y:0,right:100,bottom:100}}},add:{image:()=>new Sprite('new')}}
const stub=`
const Phaser={GameObjects:{Sprite,Image:Sprite},Scenes:{Events:{}}},TEX={},Slime=class{},STALI={},KIERUNKI_LUDZI=8,
  CHIBI={katy:8,cyklNaPx:1},SKALA_POSTACI=1,oddechPozy=o=>o,zChodem=o=>o,mieszkaniec=()=>({o:{},H:20}),WARIANTOW=3,
  pracowniaChibi=()=>({klatka:()=>({klucz:'face',ox:1,oy:1,w:3,h:4}),ma:()=>null})
`
const C=new Function('Sprite',stub+code.replaceAll('export ','')+';return LudzieChibi')(Sprite)
const people=new C(sc,()=>[]),list=sc.children.list
for(let i=0;i<5826;i++)list.push(new Sprite('tree'))
const original=people.strojDla.bind(people)
people.strojDla=a=>{reads++;return original(a)}
people.update()
assert.equal(allocations,0)
list[5800].texture.key='folk1'
sc.time.now=320
let peak=0
for(let i=0;i<24;i++){
 reads=0;people.update();peak=Math.max(peak,reads);sc.time.now+=16
}
assert(peak<=256)
assert.equal(people.sloty.size,1)
assert.equal(depths,1)
const fresh=new Sprite('folk2')
list.push(fresh);added(fresh);people.update()
assert(people.sloty.has(fresh))
fresh.active=false;people.update()
assert(!people.sloty.has(fresh))
people.update(true)
assert.equal(people.sloty.size,1)
people.destroy()
assert.equal(people.sloty.size,0)
console.log('PASS 5826 objects, max routine classifications',peak,'new role, spawn, despawn, stable depth, forced refresh')
