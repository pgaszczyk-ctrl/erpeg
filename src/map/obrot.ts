/** Clockwise quarter turns in the screen's Y-down coordinates. Never applied to saves. */
export function rotate(x:number,y:number,q:number) {
  switch(q&3){
    case 1:return {x:-y,y:x};
    case 2:return {x:-x,y:-y};
    case 3:return {x:y,y:-x};
    default:return {x,y};
  }
}
export function ring(a:number[],q:number) {
  const b:number[]=[];
  for(let i=0;i<a.length;i+=2){const p=rotate(a[i],a[i+1],q);b.push(p.x,p.y);}
  return b;
}

/** One clockwise camera turn advances two of the eight compass directions. */
export function screenOctant(worldOctant: number, quarter: number) {
  return (worldOctant + 2 * quarter) & 7;
}
