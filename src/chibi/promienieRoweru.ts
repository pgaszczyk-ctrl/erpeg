// Orthographic depth buffer for the moving bicycle and the equipment portrait. March a ray only through
// the bounding sphere of each component, then shade the nearest intersection.
// World units, sign of depth and camera elevation match rysownik.ts.
type V=number[];
type Pole=((p:V)=>number)&{srodek?:V;promien?:number};
export function wKuli(srodek:V,promien:number,pole:Pole):Pole {
  pole.srodek=srodek;
  pole.promien=promien;
  return pole;
}
export function wokolOdcinka(a:V,b:V,r:number,pole:Pole){
  return wKuli(a.map((x,i)=>(x+b[i])/2),Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])/2+r,pole);
}

export function promienieRoweru(bryly:{sdf:Pole}[],w:number,h:number,ox:number,oy:number,s:number,
    lokalnie:(v:V)=>V, probki=2) {
  // The inverse camera transform here is rigid. Its columns are the three
  // camera axes in model coordinates, including fork-independent rider lean.
  const O=lokalnie([0,0,0]);
  const os=(v:V)=>lokalnie(v).map((x,i)=>x-O[i]);
  const X=os([1,0,0]),Y=os([0,1,0]),Z=os([0,0,1]);
  const dot=(a:V,b:V)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const W=w*probki,H=h*probki,S=s*probki;
  const indeks=new Int16Array(W*H).fill(-1),glebia=new Float32Array(W*H).fill(-40);
  const p=[0,0,0];
  for(let i=0;i<bryly.length;i++){
    const pole=bryly[i].sdf;
    // Custom parts such as carved helmets can lack an explicit bounding sphere.
    const c=(pole.srodek??[0,14,0]).map((x,i)=>x-O[i]), r=(pole.promien??24)+.05;
    const cx=dot(c,X),cy=dot(c,Y),cz=dot(c,Z);
    const x0=Math.max(0,Math.floor(ox*probki+(cx-r)*S)),x1=Math.min(W,Math.ceil(ox*probki+(cx+r)*S));
    const y0=Math.max(0,Math.floor(oy*probki-(cy+r)*S)),y1=Math.min(H,Math.ceil(oy*probki-(cy-r)*S));
    for(let y=y0;y<y1;y++){
      const v=(oy*probki-y-.5)/S;
      const r2=r*r-(v-cy)*(v-cy);
      for(let x=x0;x<x1;x++){
        const u=(x+.5-ox*probki)/S;
        const d2=r2-(u-cx)*(u-cx);
        if(d2<0)continue;
        const j=y*W+x, dz=Math.sqrt(d2);
        const koniec=Math.max(glebia[j],cz-dz);
        const a=O[0]+u*X[0]+v*Y[0],b=O[1]+u*X[1]+v*Y[1],c=O[2]+u*X[2]+v*Y[2];
        let z=cz+dz;
        for(let n=0;n<64 && z>koniec;n++){
          p[0]=a+z*Z[0];p[1]=b+z*Z[1];p[2]=c+z*Z[2];
          const d=pole(p);
          if(d<.015){indeks[j]=i;glebia[j]=z;break;}
          z-=d*.93;
        }
      }
    }
  }
  return (x:number,y:number)=>{
    const j=y*W+x,idx=indeks[j];
    if(idx<0) return;
    const u=(x+.5-ox*probki)/S,v=(oy*probki-y-.5)/S,z=glebia[j];
    const p=[O[0]+u*X[0]+v*Y[0]+z*Z[0],O[1]+u*X[1]+v*Y[1]+z*Z[1],O[2]+u*X[2]+v*Y[2]+z*Z[2]];
    return {p,t:40-z,idx};
  };
}
