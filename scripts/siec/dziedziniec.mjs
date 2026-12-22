// Abstract carrier courtyard, separate from the live world and never a runway polygon.
export function courtyard(p){
 const origin={lat:p.bounds.maxLat,lon:p.bounds.minLon,lat0:p.doors[0].lat}
 const pt=(x,y)=>[460+2*x,460+2*y]
 const rect=(x,y,w,h)=>[...pt(x,y),2*w,0,0,2*h,-2*w,0]
 const buildings=[],posts=[],areas=[['paved',rect(-30,-18,60,36)]]
 let seed=[...p.ident].reduce((a,c)=>a*31+c.charCodeAt(0),7)
 const rand=n=>((seed=Math.imul(seed,1664525)+1013904223>>>0)%n)
 for(const side of [-1,1]){
  for(let i=-5;i<=5;i++){
   const height=11+rand(9),w=14+rand(9)
   if(i!==0)buildings.push([[rect(i*27-w/2,side>0?22:-22-height,w,height)],0,0,0])
   posts.push(pt(i*27+13,side*13))
  }
  areas.push(['paved',rect(-12,side>0?18:-53,24,35)])
 }
 return {v:1,huntTowns:[],unitsPerM:2,w:460,h:460,x0:0,y0:0,bounds:p.bounds,origin,
  boundary:[rect(-230,-230,460,460)],areas,buildings,posts,pois:[],
  lines:[['pedestrian',0,[...pt(-230,0),460,0,460,0],0],['minor',0,[...pt(0,-230),0,460,0,460],0]]}
}
