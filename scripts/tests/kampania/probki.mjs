// Fixed starts are test fixtures only. Data from the repo, not live player saves.
import { readFileSync } from 'node:fs';
import { PMTiles } from 'pmtiles';

export const probki = [
  { id: 'lublin', nazwa: 'Lublin', lat: 51.25, lon: 22.56 },
  { id: 'berlin', nazwa: 'Berlin', lat: 52.52, lon: 13.405 }
];

export async function wczytaj(vite, {id, lat, lon}) {
  const {worldMap, useWorldSource} = await vite.ssrLoadModule('/src/map/world.ts');
  const {PX_PER_M:M} = await vite.ssrLoadModule('/src/map/CityMap.ts');
  const {planNaboru,planPosterunku} = await vite.ssrLoadModule('/src/nabor/miejsca.ts');
  const b=readFileSync('data/world-sample/'+id+'.pmtiles');
  const source={getKey:()=>id,getBytes:async(o,n)=>({data:b.buffer.slice(b.byteOffset+o,b.byteOffset+o+n)})};
  useWorldSource(source);
  const c=worldMap(lat,lon);
  c.terrain=null;
  await c.ensure(0,0,1800*M);
  const n=planNaboru(c,c.reachableNear(0,0)), post=planPosterunku(c,n.p);
  const p=post.urzednik;
  await c.ensure(p.x,p.y,2050*M);
  // A finite extract can contain *missing* source tiles in an otherwise loaded game cell.
  // Never interpret that area as a walkable empty field.
  const pm=new PMTiles(source);
  const tiles=new Set();
  const tile=({lat,lon})=>[Math.floor((lon+180)/360*32768),Math.floor((1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)*16384)];
  const [x0,y0]=tile(c.toLatLon(p.x-3000*M,p.y-3000*M)),[x1,y1]=tile(c.toLatLon(p.x+3000*M,p.y+3000*M));
  for(let i=x0;i<=x1;i++)for(let j=y0;j<=y1;j++) if(await pm.getZxy(15,i,j)) tiles.add(i*32768+j);
  const lonX=x=>x/32768*360-180, latY=y=>Math.atan(Math.sinh(Math.PI*(1-2*y/32768)))*180/Math.PI;
  const bounds=[...tiles].map(t=>{const x=Math.floor(t/32768),y=t%32768;return [c.fromLatLon(latY(y),lonX(x)),c.fromLatLon(latY(y+1),lonX(x+1))]});
  const free=c.isFree.bind(c);
  c.isFree=(x,y,...rest)=>bounds.some(([a,b])=>x>=a.x&&x<b.x&&y>=a.y&&y<b.y)&&free(x,y,...rest);
  return {c,post,p,M,bounds};
}
