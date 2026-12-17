// Optional argument: original EXP-LORE_biblioteki_OSM.html or the JSON array of its sites.
import { createServer } from 'vite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const server = await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
try {
  const {wiezeNauki,miejsceNauki}=await server.ssrLoadModule('/src/map/nauka.ts');
  const {obrazBudynku,GEN_DOTS:G}=await server.ssrLoadModule('/src/map/ziemia09.ts');
  const {pointInRings,PX_PER_M:M}=await server.ssrLoadModule('/src/map/CityMap.ts');
  const {rotate}=await server.ssrLoadModule('/src/map/obrot.ts');
  const box=(x,y,w,h)=>({rings:[[[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]]]});
  assert(miejsceNauki({kind:'school',name:'Le Jardin',isced:'kindergarten'}));
  assert(miejsceNauki({kind:'school',name:'Przedszkole nr 3'}));
  assert(!miejsceNauki({kind:'school',name:'Liceum'}));
  assert(!miejsceNauki({kind:'office',name:'Biblioteka'}));
  const tests=[
    {label:'Wąski', buildings:[box(0,0,2,30)],ways:[],expect:0},
    {label:'Sąsiad', buildings:[box(0,0,20,20),box(-1,-1,22,22)],ways:[],expect:0},
    {label:'Ścieżka',buildings:[box(0,0,7,7)],ways:[box(3,-1,1,9)],expect:0},
    {label:'Dziedziniec',buildings:[{rings:[...box(0,0,25,30).rings,...box(8,8,10,14).rings]}],ways:[]},
    {label:'Duży',buildings:[box(0,0,55,40)],ways:[],expect:2}
  ];
  if(process.argv[2]){
    const raw=readFileSync(process.argv[2],'utf8');
    const data=raw.includes('const sites=')?raw.split('const sites=')[1].split('\n')[0].replace(/;.*$/,''):raw;
    tests.push(...JSON.parse(data).filter((_,i)=>[0,1,3,4,5,8].includes(i)));
  }
  for(const [seed,site] of tests.entries()){
    const rings=p=>p.rings.map(r=>r.flat().map(n=>n*M));
    const buildings=site.buildings.map((p,id)=>({id,rings:rings(p)}));
    const roads=site.ways.map(rings);
    const lines=roads.flatMap(rs=>rs.map(pts=>({pts})));
    const b=buildings[0],door={x:0,y:0};
    const xs=b.rings[0].filter((_,i)=>!(i%2)),ys=b.rings[0].filter((_,i)=>i%2);
    Object.assign(b,{x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys)});
    const towers=wiezeNauki(b,[{building:b,door}],{query:()=>({buildings,lines})},()=>0);
    if(site.expect!=null)assert.equal(towers.length,site.expect);
    assert(towers.length<=2);
    const input={r:b.rings[0].map(v=>v*G),dziury:b.rings.slice(1).map(r=>r.map(v=>v*G)),forma:'biblioteka',
      wieze:towers.map(({x,y,r})=>({x:x*G,y:y*G,r:r*G})),drzwi:[0,0],h:30,seed:seed+10};
    for(let q=0;q<4;q++){
      const before=JSON.stringify(input);
      const g=obrazBudynku({...input,widok:q},false,'duze');
      assert.equal(JSON.stringify(input),before);
      assert(g.obraz.px.some(v=>v));
      assert(g.para.length>=towers.length);
      for(const t of towers) for(let i=0;i<64;i++){
        const a=i*Math.PI/32, p=rotate(t.x+t.r*Math.cos(a),t.y+t.r*Math.sin(a),q);
        const {x,y}=rotate(p.x,p.y,-q);
        assert(pointInRings(b.rings,x,y));
        assert(!buildings.slice(1).some(n=>pointInRings(n.rings,x,y)),site.label);
        assert(!roads.some(n=>pointInRings(n,x,y)),site.label);
        assert(Math.hypot(x,y)>5);
      }
    }
    console.log(site.label,towers.map(t=>t.r), '4 views');
  }
} finally { await server.close(); }
