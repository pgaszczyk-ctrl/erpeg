import type { Terrain } from './terrain';

// A twelve-cell halo samples both banks up to 50 m away across chunk boundaries.
// The game uses 1.92 map pixels per metre and two generator pixels per map pixel.
export function profil(t:Terrain, x:number, y:number, size:number, scale:number) {
  const step=8, pad=12, w=size/step+2*pad+1, z=new Float32Array(w*w);
  let min=Infinity, max=-Infinity;
  for(let j=0;j<w;j++)for(let i=0;i<w;i++){
    const a=t.heightAt(x+(i-pad)*step,y+(j-pad)*step);
    z[j*w+i]=a;
    if(a<min)min=a;
    if(a>max)max=a;
  }
  return max-min>=2?{z,w,step,scale,pad}:undefined;
}

const clamp=(x:number)=>Math.max(0,Math.min(1,x));
function noise(x:number,y:number) {
  let n=Math.imul(x,374761393)+Math.imul(y,668265263);
  n=Math.imul(n^(n>>>13),1274126177);
  return ((n^(n>>>16))>>>0)/4294967296;
}

type Grid=NonNullable<ReturnType<typeof profil>>;

// Discard only decoration, with the same decision on both sides of a chunk seam.
// Keep trees on plateaus. Open up sight lines through hollows and across banks.
export function zachowajDrzewo(p:Grid,x:number,y:number,worldX:number,worldY:number,sila=1){
  const {step,w,pad,z,scale}=p;
  const k=(pad+Math.round(y/(step*2)))*w+pad+Math.round(x/(step*2));
  if(!Number.isFinite(z[k]))return true;
  const slope=Math.hypot(z[k+1]-z[k-1],z[k+w]-z[k-w])*scale/(2*step);
  let rise=0;
  for(const d of [7,-7,7*w,-7*w,5*w+5,5*w-5,-5*w+5,-5*w-5]){
    if(z[k+d]>z[k])rise=Math.max(rise,z[k+d]-z[k]);
  }
  const bank=clamp((slope-.065)/.17), valley=clamp((rise-2)/4.5);
  const gap=.94*bank+.65*valley*(1-bank);
  return noise(worldX+321,worldY-47)>=gap*sila;
}

// Continuous piecewise planar noise. The intersections are straight edges, not circles.
function fold(x:number,y:number){
  const i=Math.floor(x), j=Math.floor(y), u=x-i,v=y-j;
  const a=noise(i,j),b=noise(i+1,j+1);
  return u>v ? a*(1-u)+b*v+noise(i+1,j)*(u-v) : a*(1-v)+b*u+noise(i,j+1)*(v-u);
}

// Sheared rock strata interrupted by transverse fractures. Coordinates stay in the
// world so moving the camera never changes the face or its lighting.
function stone(x:number,y:number,t:number) {
  const local=fold((x+.4*y)/13,(y-.35*x)/17);
  const u=x+y*.46+34*fold(x/104,y/88)+5*local+t;
  const v=y-x*.32+18*fold(x/83,y/70)+3*local;
  const plane=fold(u/34,v/71);
  const seam=fold((u+.42*v)/21+5,v/38);
  const chip=fold((u+v*.45)/7,v/14);
  const edge=plane+.13*seam-.565;
  const joint=seam+.09*chip-.52;
  const split=(Math.abs(edge)<.011 && local>.26) || (Math.abs(joint)<.012 && plane<.58);
  if(split)return .37+.17*t;
  const lip=(edge>0 && edge<.046) || (joint<0 && joint>-.038 && plane<.58);
  const face=edge>0 ? (joint>0?1.31:1.04) : (joint>0?.83:.63);
  const streak=fold((u+.28*v)/3,v/17);
  return face*(.47+.24*local+.38*chip+.32*streak+.14*t)+(lip?.29:0);
}

/** Ground and snow share the same light. Walls, tree trunks and shadows come later. */
export function skarpy(p:Grid,px:Uint32Array,n:number,
  x0:number,y0:number,kind:(x:number,y:number)=>string|null, dzungla=false, barwa?:number) {
  // World maps: bare banks have the real colour of the place's soil (map/flora.ts), brown earth everywhere else.
  const zr=barwa?(barwa&255)*1.12:174, zg=barwa?(barwa>>>8&255)*1.12:121, zb=barwa?(barwa>>>16&255)*1.12:75;
  // Mountain rock takes half of its colour from the local soil there, and comes in gradually with the height (it used to start
  // exactly at 1000 m, which drew a staircase of grid cells across Petra).
  const hr=barwa?121*.45+zr*.5:121, hg=barwa?132*.45+zg*.5:132, hb=barwa?147*.45+zb*.5:147;
  const wys=barwa?(h:number)=>clamp((h-820)/460):(h:number)=>h>1000?1:0, lac=(a:number,b:number,t:number)=>t===1?b:t===0?a:a+(b-a)*t;
  const {w,z,step,scale,pad}=p, d=step*2;
  const shade=new Float32Array(z.length).fill(1),cliff=new Float32Array(z.length);
  const altitude=new Float32Array(z.length);
  const rays=[12,-12,12*w,-12*w,8*w-8,8*w+8,-8*w-8,-8*w+8];
  for(let j=pad;j<w-pad;j++)for(let i=pad;i<w-pad;i++){
    const k=j*w+i,h=z[k],a=z[k-1],b=z[k+1],c=z[k-w],e=z[k+w];
    if(!Number.isFinite(h+a+b+c+e))continue;
    const gx=(b-a)*scale/(step*2), gy=(e-c)*scale/(step*2);
    const slope=Math.hypot(gx,gy), g=wys(h);
    let low=h,top=h,overhang=0;
    for(const delta of rays){
      const far=z[k+delta],near=z[k+delta/2];
      if(far<low)low=far;
      if(far>top)top=far;
      if(near<low)low=near;
      if(near>top)top=near;
      const horizon=Math.max(Number.isFinite(far)?far-h:0,Number.isFinite(near)?(near-h)*2:0);
      overhang+=clamp(horizon/lac(8,35,g));
    }
    const relief=top-low;
    // Signed height relative to the surrounding land, with a continuous fade on level ground.
    const level=(2*h-top-low)/Math.max(lac(6,32,g),relief);
    altitude[k]=level;
    const curvature=((a+b+c+e)*.25-h)/lac(.49,1.65,g);
    const sun=(gx*.84+gy*.53)/Math.hypot(lac(.19,.43,g),slope);
    const ambient=1+level*.24-.58*overhang/8-.21*Math.max(-1,Math.min(1,curvature));
    shade[k]=Math.max(.39,Math.min(1.46,ambient+sun*lac(.54,.63,g)));
    cliff[k]=lac(g<1?clamp((slope-.092)/.145)*clamp((relief-2.8)/3.2):0,g>0?clamp((slope-.29)/.37):0,g);
  }

  for(let by=0;by<n;by+=d)for(let bx=0;bx<n;bx+=d){
    const k=(pad+by/d)*w+pad+bx/d;
    const raw=shade[k], right=shade[k+1], down=shade[k+w], diag=shade[k+w+1];
    if(Math.max(Math.abs(raw-1),Math.abs(right-1),Math.abs(down-1),Math.abs(diag-1))<.035 &&
       !(cliff[k]+cliff[k+1]+cliff[k+w]+cliff[k+w+1]))continue;
    const g0=wys(z[k]), g1=wys(z[k+1]), g2=wys(z[k+w]), g3=wys(z[k+w+1]);
    for(let j=0;j<d;j++){
      const v=j/d,f0=raw*(1-v)+down*v,df=(right*(1-v)+diag*v-f0)/d;
      const t0=cliff[k]*(1-v)+cliff[k+w]*v,dt=(cliff[k+1]*(1-v)+cliff[k+w+1]*v-t0)/d;
      const l0=altitude[k]*(1-v)+altitude[k+w]*v,dl=(altitude[k+1]*(1-v)+altitude[k+w+1]*v-l0)/d;
      const y=y0+by+j;
      for(let i=0;i<d;i++){
        const x=x0+bx+i,o=(by+j)*n+bx+i,c=px[o],r=kind(x,y);
        if(!r||r==='woda'||r==='plycizna')continue;
        const g=g0===g1&&g0===g2&&g0===g3?g0:(g0*(1-i/d)+g1*i/d)*(1-v)+(g2*(1-i/d)+g3*i/d)*v;
        const high=barwa?g>.02&&g>fold(x/46+9,y/39)*.7+noise(x>>1,y>>1)*.3:g0===1;
        let f=f0+df*i, mix=t0+dt*i,br=0;
        if(barwa){
          // World maps: relief starts softly (a hard threshold showed as squares on a salt flat) and pale sand is not burnt out.
          const o1=f-1;
          f=o1>0?1+Math.max(0,o1-.035)*clamp((246-Math.max(c&255,c>>>8&255))/70):1+Math.min(0,o1+.035);
          f=Math.min(f,Math.max(1,236/Math.max(1,c&255,c>>>8&255)));
        }
        const snowy=(c&255)>155 && (c>>>16&255)>=(c&255);
        if(r!=='trawa'&&r!=='laka'&&r!=='park'&&r!=='las_lisciasty'&&r!=='las_iglasty'&&r!=='skala'&&r!=='zarosla'&&r!=='piasek'&&r!=='gola'&&r!=='lod'){
          // A packed snow track should read as a continuous route even at a switchback.
          mix=0;f=.62+.38*f;
          if(snowy && (r==='droga'||r==='trakt')){
            const packed=fold(x/14,y/13)*.14+noise(x>>1,y>>1)*.07;
            const tone=Math.round((.85+packed)*(.68+.32*f)*169);
            px[o]=(c&0xff000000)|((tone+23)<<16)|((tone+13)<<8)|tone;
            continue;
          }
        }
        if(mix>.02){
          const t=noise(x>>1,y>>1);
          const level=l0+dl*i;
          if(high){
            const ridge=stone(x,y,t);
            // Snow stays on ledges. Deep cuts and vertical faces expose bare stone.
            mix=clamp(mix*1.41-.19+(t-.5)*.11+.28*(1-ridge));
            if(snowy)mix*=1-.88*clamp((ridge-1.11)*3.1);
            br=ridge*(.45+.56*f);
          }else{
            // A continuous earthen bank with a grassy crown, shadow at its foot and
            // irregular erosion gullies. No repeated stripes at constant elevations.
            const grain=fold((x+.31*y)/9,(y-.22*x)/21);
            const gouge=fold((x-.3*y)/32,(y+.56*x)/44);
            const edge=mix+.35*(grain-.5)+.28*(gouge-.5)+.13*(t-.5);
            const lip=clamp(1-Math.abs(edge-.36)*9);
            const face=clamp((edge-.41)*5.5);
            const strength=clamp(mix*3);
            f*=1+lip*strength*(level>0?.27:-.49);
            const cut=fold((x+.38*y)/3.6,(y-.32*x)/15);
            br=(.89+.31*level)*(.56+.44*f)*(.34+.46*grain+.26*gouge+.41*cut+.18*t);
            if(grain<.15 && cut<.52)br*=.79;
            if(grain>.79 && cut>.45)br*=1.12;
            mix=face*strength*(snowy?.77:.95);
            // Jungle banks (owner, 24 Dec 2026): roots and moss hold the earth, bare soil shows only in the gullies.
            if(dzungla && r!=='skala' && r!=='piasek' && r!=='gola')mix*=grain>.62 || cut>.78 ? .5 : .16;
          }
        }else mix=0;
        // Preserve detail on lit snow instead of clipping the whole sun-facing slope to white.
        if(snowy)f=.93+.65*(Math.min(1,f)-1)+.14*Math.max(0,f-1);
        const a=f*(1-mix),b=br*mix;
        const cool=clamp(1-f)*(1-mix)*(snowy?1:.34);
        const red=Math.min(255,(c&255)*a+b*(high?hr:zr));
        const green=Math.min(255,((c>>>8)&255)*a+b*(high?hg:zg)+cool*19);
        const blue=Math.min(255,((c>>>16)&255)*a+b*(high?hb:zb)+cool*46);
        px[o]=(c&0xff000000)|(blue<<16)|(green<<8)|red;
      }
    }
  }
}
