import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {PMTiles} from 'pmtiles';
import {VectorTile} from '@mapbox/vector-tile';
import {PbfReader} from 'pbf';
import {ProwadzenieSciezka} from '../../src/prowadzenieSciezka.ts';

// Sample long sloping sections from the vector data. Geometry only, no renderer.
for(const [city,lat,lon] of [['lublin',51.24779,22.56205],['berlin',52.5180,13.4]]){
  const buf=await readFile('data/world-sample/'+city+'.pmtiles');
  const source=new PMTiles({getKey:()=>city, getBytes:async(o,n)=>({data:buf.buffer.slice(buf.byteOffset+o,buf.byteOffset+o+n)})});
  const z=15,n=2**z,phi=lat*Math.PI/180;
  const x=Math.floor((lon+180)/360*n),y=Math.floor((1-Math.asinh(Math.tan(phi))/Math.PI)/2*n);
  let count=0;
  for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++){
    const tile=await source.getZxy(z,i,j);
    if(!tile)continue;
    const roads=new VectorTile(new PbfReader(new Uint8Array(tile.data))).layers.roads;
    if(!roads)continue;
    for(let k=0;k<roads.length;k++){
      const f=roads.feature(k);
      if(f.type!==2 || !['path','footway','cycleway','bridleway'].includes(f.properties.kind_detail??f.properties.kind))continue;
      const scale=40075016.7*Math.cos(phi)/n/f.extent;
      for(const path of f.loadGeometry()){
        for(let l=1;l<path.length;l++){
          const dx=(path[l].x-path[l-1].x)*scale,dy=(path[l].y-path[l-1].y)*scale;
          if(Math.abs(dx)<20||Math.abs(dy/dx)<.27||Math.abs(dy/dx)>.92)continue;
          const line={pts:[0,0,dx,dy],width:2.5,kind:'path'};
          const steer=new ProwadzenieSciezka();
          for(const direction of [-1,1]){
            const u=steer.kierunek([line],dx/2,dy/2,{x:direction,y:0},1,true,1);
            assert.ok(u.x*direction>0 && Math.abs(u.y/u.x-dy/dx)<1e-8);
          }
          count++;
        }
      }
    }
  }
  assert.ok(count>0);
  console.log(city,count,'diagonal sections in both directions');
}
