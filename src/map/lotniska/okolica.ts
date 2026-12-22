type Extent = {minLat:number;minLon:number;maxLat:number;maxLon:number}

// A world-sized list must not be reprojected or sorted every frame.
// Prepared extracts use ordinary, non-wrapping WGS84 bounds.
export function indeks<T>(rows:T[], bounds:(p:T)=>Extent) {
  const tiles = new Map<number,T[]>()
  function each(b:Extent,visit:(key:number)=>void) {
    for(let i=Math.floor(10*b.minLon);i<=Math.floor(10*b.maxLon);i++)
      for(let j=Math.floor(10*b.minLat);j<=Math.floor(10*b.maxLat);j++)visit(i*2048+j)
  }
  for(const row of rows)each(bounds(row),key=>{
    const list=tiles.get(key)
    if(list)list.push(row)
    else tiles.set(key,[row])
  })
  return (extent:Extent)=>{
    const seen=new Set<T>()
    each(extent,key=>{
      for(const row of tiles.get(key)??[]){
        const b=bounds(row)
        if(b.maxLon>=extent.minLon && b.minLon<=extent.maxLon && b.maxLat>=extent.minLat && b.minLat<=extent.maxLat)
          seen.add(row)
      }
    })
    return [...seen]
  }
}
