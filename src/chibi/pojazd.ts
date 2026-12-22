// P01. Model coordinates, Y up, Z forward. The same pose goes through the worker and the atlas renderer.
export type RodzajP01 = 'rower' | 'hulajnoga';
export interface PozaP01 {
  typ: RodzajP01;
  droga: number;
  zejscie: number;
  podpora: number;
  kop: number;
  para: number;
  pusty?: boolean;
  toczenie?: boolean; // spokes are composited at the actual distance, independently of pedal pose
  luk?: number; // signed steering strength, -1 … 1
}
type Punkt = number[];
type Bryla = ((p: Punkt) => number) & {srodek?:Punkt;promien?:number};
type Add = (shape: Bryla, material: string, extra?: object) => void;
interface Narzedzia {
  kaps(p: Punkt,q: Punkt,r:number): Bryla;
  sph(p: Punkt,r:number): Bryla;
  rbox(p: Punkt,w:Punkt,r:number): Bryla;
  torusX(p: Punkt,r:number,d:number): Bryla;
  elip(p: Punkt,w:Punkt): Bryla;
  cyl(p: Punkt,r:number,h:number): Bryla;
}

export const PROMIEN_H = 2.08 + .58;
export const Z_H_PRZOD = 7.85, Z_H_TYL = -8.32;
export const PROMIEN_TYL = 3.77 + .57;
export const PRZELOZENIE = 2;
export const CYKL = 2 * Math.PI * PROMIEN_TYL * PRZELOZENIE;
// On a stop the rider settles lower, with no residual pedalling bounce.
export const uniesienieRowerzysty = (o: PozaP01, sw: number) =>
  (5.32 + .18 * sw * sw) * (1 - o.podpora) + 3.65 * o.podpora;
export const przesuniecie = (o: PozaP01) => 9 * o.zejscie;
export const krokWTyl = (o: PozaP01) => 11 * o.zejscie ** 2;
// Steering axis through the fork crown. Grip targets follow the same turn as the bars.
export const OS_WIDELCA = 6.37;
export const PROMIEN_PRZOD = PROMIEN_TYL*8/7;
export const Z_PRZOD = 8.35, Z_TYL = -6.65;
export const przechylRoweru = (luk:number) => -.135*luk;
export const skretWidelca = (luk:number) => luk*.24;
const os = OS_WIDELCA;
const skret = (o: PozaP01) => skretWidelca(o.luk ?? 0);
export function chwytRoweru(o: PozaP01, sx:number, ster:Punkt) {
  const a=skret(o), x=sx*3.08, z=ster[2]-os;
  return [x*Math.cos(a)+z*Math.sin(a)-przesuniecie(o),ster[1],
    os+z*Math.cos(a)-x*Math.sin(a)+krokWTyl(o)];
}
export function pojazd(dodaj: Add, o: PozaP01, ty: number, kd: Record<string,string>,
  {kaps,sph,rbox,torusX,elip,cyl}: Narzedzia, buty?: {cholewa?: boolean; skrzydelka?: boolean}) {
  const rower = o.typ === 'rower', a = o.droga / (PROMIEN_TYL * PRZELOZENIE);
  const t = o.zejscie, dx = przesuniecie(o), dz = krokWTyl(o);
  // Keep the frame fixed as the rider steps sideways in the renderer's local coordinates.
  // Transform only the vehicle primitives. Keep the rider's face and clothing in body space.
  const rama: Add = dx ? (shape,m,e) => {
    const q=[0,0,0];
    const przesunieta:Bryla=p=>{
      q[0]=p[0]+dx; q[1]=p[1]; q[2]=p[2]-dz;
      return shape(q);
    };
    if(shape.srodek){
      const [x,y,z]=shape.srodek;
      przesunieta.srodek=[x-dx,y,z+dz];
      przesunieta.promien=shape.promien;
    }
    dodaj(przesunieta,m,e);
  } : dodaj;
  const c=Math.cos(skret(o)), s=Math.sin(skret(o));
  let skreca=false;
  const add:Add=(shape,m,e)=>{
    if(!skreca || !s) return rama(shape,m,e);
    const q=[0,0,0];
    const obrocona:Bryla=p=>{
      q[0]=p[0]*c-(p[2]-os)*s;
      q[1]=p[1];
      q[2]=os+(p[2]-os)*c+p[0]*s;
      return shape(q);
    };
    if(shape.srodek){
      const [x,y,z]=shape.srodek;
      obrocona.srodek=[x*c+(z-os)*s,y,os+(z-os)*c-x*s];
      obrocona.promien=shape.promien;
    }
    rama(obrocona,m,e);
  };
  const mix = (x:number,y:number) => x+(y-x)*t;
  function noga(s:number,x:number,y:number,z:number,ky:number,kz:number) {
    if(o.pusty) return;
    const stopa = [mix(x,s*1.55),mix(y,1.04)+(s<0?5:0)*Math.sin(Math.PI*t),mix(z,.35)];
    const kolano = [stopa[0],mix(ky,3.1)+(s<0?3:0)*Math.sin(Math.PI*t),mix(kz,0)];
    const kostka = [stopa[0],stopa[1]+.76,stopa[2]-.34];
    const biodro = [s*1.39,ty-1.81,-.16];
    if (rower && s > 0 && o.podpora) {
      // The planted leg runs straight from hip to ankle, regardless of crank angle.
      // Fade back to the ordinary standing pose as the rider steps off.
      const opora = o.podpora * (1-t);
      biodro[0] += .5 * opora;
      stopa[2] += .45 * opora; // toe extends forward, ankle stays directly below hip in profile
      for (let i=0; i<3; i++)
        kolano[i] = kolano[i]*(1-o.podpora) + (biodro[i]+kostka[i])*.5*o.podpora;
    }
    dodaj(kaps(biodro,kolano,1.13),'spodnie');
    dodaj(kaps(kolano,kostka,1.04),'spodnie');
    dodaj(rbox(stopa,[1.44,1.04,1.83],.75),'buty',{podeszwa:stopa[1]-1.04});
    if(buty?.cholewa) dodaj(kaps(kostka,kolano,1.23),'buty',{fasety:true});
    if(buty?.skrzydelka) dodaj(elip([stopa[0]+s*1.48,kostka[1],kostka[2]],[.35,.75,1.1]),'eqBuz');
  }
  Object.assign(kd,{opona:'#383347', obrecz:'#f2b856', blacha:'#278786',zbiornik:'#bf5934',miedz:'#ce7634', szklo:'#ffec8c', skoraS:'#8d4526',srebrny:'#b1c9ca'});
  const rur=(p:Punkt,q:Punkt,r=.36,m='obrecz')=>add(kaps(p,q,r),m,{cienka:1});
  const kula=(p:Punkt,r:number,m:string)=>add(sph(p,r),m);
  const pud=(p:Punkt,w:Punkt,m:string,r=.23)=>add(rbox(p,w,r),m);
  function kolo(z:number,r:number,d:number){
    const y=r+d, c=[0,y,z];
    add(torusX(c,r,d),'opona');
    add(torusX(c,r-d*.86,d*.42),'obrecz');
    const cnt=o.toczenie ? 0 : rower ? 8 : 5;
    for(let i=0;i<cnt;i++){
      const b=(i*2*Math.PI/cnt+o.droga/y);
      rur(c,[0,y+(r-.5)*Math.cos(b),z+(r-.5)*Math.sin(b)],.095,'srebrny');
    }
    rur([-1,y,z],[1,y,z],.62,'miedz');
    for(let s of [-1,1])kula([s*1.03,y,z],.42,'obrecz');
    return c;
  }
  skreca=true;
  const przod=kolo(rower?Z_PRZOD:Z_H_PRZOD,rower ? PROMIEN_PRZOD-.57 : 2.08,rower ? .57:.58);
  skreca=false;
  const tyl=kolo(rower?Z_TYL:Z_H_TYL,rower?3.77:2.08,rower ? .57:.58);
  const ster=[0,rower?11.2:9.55,rower?5.85:6.36];
  const chwyt=[0,ster[1]+.28,ster[2]-.92];
  skreca=true;
  const widelec=[0,ster[1]-1.32,ster[2]+.52];
  for(let s of [-1,1]){
    rur([s*3.86,chwyt[1],chwyt[2]],[s*2.15,chwyt[1],chwyt[2]],.42,'skoraS');
    rur([s*2.65,chwyt[1],chwyt[2]],ster,.31);
    rur([s*.88,przod[1],przod[2]],widelec,.32,'miedz');
  }
  rur(widelec,ster,.52);
  kula(ster,.65,'blacha');
  rur([0,ster[1]-.12,ster[2]+.25],[0,ster[1]-.12,ster[2]+1.62],.96,'miedz');
  kula([0,ster[1]-.12,ster[2]+1.98],.83,'szklo');
  skreca=false;
  if(rower){
    const korba=[0,4.14,1.24],siodlo=[0,8.95,-.65];
    rur(tyl,siodlo,.35,'blacha');rur(tyl,korba,.33,'miedz');rur(siodlo,korba,.46,'blacha');
    rur(korba,widelec,.53,'blacha');rur([0,8.13,-.25],widelec,.38,'obrecz');
    add(elip(siodlo,[1.75,.65,2.1]),'skoraS');
    rur([0,8.93,-8.4],[0,8.93,-4.4],.28);
    pud([0,9.73,-6.8],[1.75,.88,1.95],'skoraS',.46);
    for(let s of [-1,1])pud([0,9.78,-6.8+s*1.17],[1.79,.93,.21],'obrecz',.14);
    for(let s of [-1,1]){
      add(torusX([s*.68,4.14,1.24],1.29,.24),'miedz');
      const py=4.14+s*1.67*Math.cos(a),pz=1.24+s*1.67*Math.sin(a);
      rur([s*.83,4.14,1.24],[s*1.04,py,pz],.26);
      pud([s*2.07,py,pz],[1.19,.25,.71],'opona');
      const u=s>0 ? o.podpora : 0;
      noga(s,s*(2.12+.94*u),(py+1.29)*(1-u)+1.04*u,(pz+.27)*(1-u)+.18*u,
        7.88+(py-4.14)*.45,2.25+.6*pz);
    }
  }else{
    pud([0,1.78,-.72],[2.04,.46,6.56],'blacha');
    pud([0,2.24,-.72],[1.93,.19,6.46],'obrecz',.12);
    rur(tyl,[0,1.77,-4.45],.55,'opona');
    rur([0,1.77,4.89],widelec,.65,'blacha');
    const z=-8.45;
    add(cyl([0,6.42,z],1.94,1.87),'zbiornik');
    add(sph([0,7.82,z],1.84),'miedz');
    for(let y of [4.73,5.64,8.12])add(cyl([0,y,z],2.08,.23),'obrecz');
    add(cyl([0,10.2,z],.72,1.44),'opona');
    add(cyl([0,11.68,z],1.1,.38),'obrecz');
    for(let s of [-1,1]){
      rur([s*1.73,6.45,z],[s*1.73,3.2,-4.28],.33);
      kula([s*1.94,7.08,z],.5,'szklo');
      const kop=s>0 ? o.kop : 0, bz=-s*1.84-2.44*kop;
      noga(s,s*(1.22+2*kop),3.47-2.43*kop,bz,5.87,bz*.5+.58);
    }
  }
  return chwyt;
}
