import { CHWYTY, chwytOburacz, E, osRuchu, pozaReki, rampa } from './rysownik';
import { postepCiecia, torCiecia, pozaOburacz, type Ciecie, type RuchOburacz } from './choreografia';
import type { NaPostaci } from '../content/naPostaci';

type Punkt = { x: number; y: number; z: number };
export type BazaKroku = {
  bron: string;
  tlo: Uint8ClampedArray;
  z: Uint8Array;
  barki: Punkt[];
  ty: number;
};
export type Stroj = {
  bron?: string;
  eq?: { bron?: NaPostaci; druga?: NaPostaci; zbroja?: NaPostaci };
  kolory: { skora: string; mundur: string };
  mankiet?: number;
};

type Animacja = {
  ciecie?: Ciecie; p: number; kat: number; cel?: number;
  poza: unknown; obrot: number; pochyl: number;
  oburacz?: RuchOburacz;
};
type Wynik = { ostrze?: { koniec: Punkt; srodek: Punkt }; lina?: Punkt };
const clamp = (x: number) => Math.min(1,Math.max(0,x));
const smooth = (x: number) => clamp(x)**2 * (3-2*clamp(x));

// Keep walking even when the worker cannot deliver a whole pose in time.
// The blade follows the same continuous local path as its ribbon. Only the
// small swept rectangles are rasterized here, against the cached body depth.
export function narysujBron(baza: BazaKroku, obraz: ImageData, ox: number, oy: number,
  skala: number, stroj: Stroj, akcja: Animacja): Wynik {
  const { data, width: W, height: H } = obraz;
  data.set(baza.tlo);
  const z = baza.z.slice();
  const {ciecie:ruch,p,kat,cel} = akcja;
  const bron = stroj.eq?.bron ?? {typ:'bron', ksztalt:stroj.bron ?? 'galaz', kolor:'#995c38'} as NaPostaci;
  const druga = stroj.eq?.druga, ks = bron.ksztalt;
  const duzy = ks === 'wielki_miecz';
  const tor = ruch && torCiecia(ruch,postepCiecia(ruch,p));
  const koniec = ruch === 'pchniecie' ? .22 : ruch === 'wir' || ruch === 'wirMiecza' ? .9 : duzy ? 2/3 : .44;
  const powrot = smooth((p-koniec)/(1-koniec));
  const doGard = (x: number, y: number) => x + (y-x)*powrot;
  // Blend the six cached heavy poses without shifting the ground-contact frame.
  const wzor = akcja.oburacz;
  const ciezki = wzor && !tor && (wzor==='ziemia'||wzor==='ukos'||wzor==='wymach');
  const dalej = ciezki ? pozaOburacz(wzor,Math.min(1,(Math.floor(6*p)+1)/6)) : undefined;
  const miedzy = smooth((6*p)%1);
  const mix = (x:number,y:number) => x+(y-x)*miedzy;
  const poza = tor ? { typ:'ostrze', a:doGard(tor.a,duzy ? .64 : .35), h:doGard(tor.h,duzy ? .72 : .34), wysuniecie:doGard(tor.wysuniecie,duzy ? .1 : .65) }
    : { ...akcja.poza as { typ:string; a:number; h?:number; wysuniecie?:number; roll?:number; kontakt?:boolean } };
  if (dalej && 'roll' in dalej.poza && poza.wysuniecie !== undefined) {
    const n=dalej.poza;
    poza.a=mix(poza.a,n.a);
    poza.h=mix(poza.h ?? 0,n.h);
    poza.wysuniecie=mix(poza.wysuniecie,n.wysuniecie);
  }
  const yaw = kat + (tor ? doGard(tor.obrot, ruch === 'wir' || ruch === 'wirMiecza' ? 2*Math.PI : 0) : dalej ? mix(akcja.obrot,dalej.obrot) : akcja.obrot);
  const pochyl = tor ? doGard(tor.pochyl,0) : dalej ? mix(akcja.pochyl,dalej.pochyl) : akcja.pochyl;
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pochyl), sp = Math.sin(pochyl);
  const rzut = ([x,y,z]: number[]): Punkt => {
    const pion = cp*y-sp*z, przod = sp*y+cp*z+(tor ? doGard(tor.wypad,0) : 0);
    const dal = cy*przod-sy*x;
    return { x: skala*(cy*x+sy*przod), y: skala*(dal*Math.sin(E)-pion*Math.cos(E)), z: pion*Math.sin(E)+dal*Math.cos(E) };
  };
  const odcinek = (a: Punkt,b: Punkt,r: number,kolor: string, blask = false) => {
    const dx=b.x-a.x, dy=b.y-a.y, dl=dx*dx+dy*dy || 1;
    const R=r*skala+.25, barwy=rampa(kolor);
    const x0=Math.max(1,Math.floor(ox+Math.min(a.x,b.x)-R)), x1=Math.min(W-2,Math.ceil(ox+Math.max(a.x,b.x)+R));
    const y0=Math.max(1,Math.floor(oy+Math.min(a.y,b.y)-R)), y1=Math.min(H-2,Math.ceil(oy+Math.max(a.y,b.y)+R));
    for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++){
      const i=y*W+x, xx=x+.5-ox-a.x, yy=y+.5-oy-a.y;
      const f=Math.max(0,Math.min(1,(xx*dx+yy*dy)/dl));
      const nx=xx-f*dx, ny=yy-f*dy, d=R*R-nx*nx-ny*ny;
      if(d<0) continue;
      const g=Math.round((16+a.z+f*(b.z-a.z)+Math.sqrt(d)/skala)*6);
      if(g<z[i]) continue;
      z[i]=g;
      const ton=nx+ny < -.3 ? 3 : nx+ny > .6 ? 1 : 2;
      data.set(barwy[ton],4*i);
      data[4*i+3]=255;
      for(const j of [i-1,i+1,i-W,i+W]) if(!z[j]) {
        data.set(blask ? barwy[1] : [22,14,32],4*j);
        data[4*j+3]=255;
      }
    }
  };
  // Axis distances are in model units. Reuse the worker's grip and roll.
  const ty = baza.ty;
  const ramie = (sx: number, d: number[]) => {
    const bark = baza.barki[sx < 0 ? 0 : baza.barki.length-1], reka = rzut(d);
    const lokiec = {x:(bark.x+reka.x)/2,y:(bark.y+reka.y)/2+skala*.45,z:(bark.z+reka.z)/2};
    odcinek(bark,lokiec,1.05,stroj.eq?.zbroja?.kolor ?? stroj.kolory.mundur);
    odcinek(lokiec,reka,.87,stroj.mankiet ? '#5b3620' : stroj.kolory.skora);
    odcinek(reka,reka,1.12,stroj.kolory.skora);
  };
  const os = (d: number[], w: number[], roll=0) => {
    const bok = osRuchu(w,roll);
    return (u: number,v=0) => rzut(d.map((x,i)=>x+u*w[i]+v*bok[i]));
  };
  type Os = ReturnType<typeof os>;
  const miecz = (b: NaPostaci, pt: Os, sx: number) => {
    const szer = b.szer ?? 1, szabla = b.ksztalt==='szabla', dlugi = b.ksztalt==='wielki_miecz';
    const dl = dlugi ? 11 : .9+(szabla ? 5.6 : 6.3)*(b.dl ?? 1);
    const jelec = dlugi ? 2.1 : 1.2*szer;
    odcinek(pt(dlugi ? -3 : -1),pt(.65),.37,b.kolor2 ?? '#73441f');
    odcinek(pt(.75,-jelec),pt(.75,jelec),.42,b.zdobienie ?? '#cb9940');
    const ostrze = (f: number) => pt(.9+f*(dl-.9),szabla ? sx*1.6*f*f : 0);
    const n = szabla || dlugi ? 5 : 1;
    for(let i=0;i<n;i++) odcinek(ostrze(i/n),ostrze((i+1)/n),dlugi ? 1.05-i*.13 : .46*szer,b.kolor,!!b.poswiata);
    return { koniec:ostrze(1), srodek:ostrze(.64) };
  };

  const ciezka = CHWYTY[ks as keyof typeof CHWYTY];
  if (ciezka && poza.typ==='ostrze') {
    const o={eq:{bron},poza,pochyl};
    const prawa=chwytOburacz(o,ty,1)!, lewa=chwytOburacz(o,ty,-1)!;
    ramie(-1,lewa.dlon);
    ramie(1,prawa.dlon);
    const pt=os(prawa.dlon,prawa.w,poza.roll);
    if (!('koniec' in ciezka)) return {ostrze:miecz(bron,pt,1)};
    const h=ciezka.wysokosc, c=ciezka.koniec-.65;
    const metal=bron.kolor, zloto=bron.zdobienie ?? '#a87432';
    odcinek(pt(-ciezka.rozstaw-.85),pt(c),.5,bron.kolor2 ?? '#794823');
    odcinek(pt(c-1.7),pt(c-1.1),.7,zloto);
    if(ks==='mlot'){
      odcinek(pt(c,-2.36),pt(c,2.36),1.41,metal);
      for(const sign of [-1,1]) odcinek(pt(c-1.26,sign*(h-.55)),pt(c+1.26,sign*(h-.55)),.63,zloto,!!bron.poswiata);
      odcinek(pt(c-.95),pt(c+.95),.52,bron.krysztal ?? zloto,!!bron.poswiata);
    } else if(ks==='buzdygan'){
      odcinek(pt(c-1.2),pt(c+1.8),1.3,metal);
      for(const sign of [-1,1]) odcinek(pt(c-.72,sign*1.74),pt(c+1.12,sign*1.74),.7,zloto);
    } else {
      odcinek(pt(c,-1.25),pt(c,h*.66),.89,zloto);
      for(let i=-3;i<=3;i++) odcinek(pt(c+i*.26,.4),pt(c+i,h-.48-.058*i*i),.6,metal);
    }
    return {ostrze:{koniec:pt(c,h),srodek:pt(c)}};
  }
  if(ks==='lina'){
    const d=pozaReki(poza,1,ty)!.dlon;
    ramie(-1,pozaReki(poza,-1,ty)!.dlon);
    ramie(1,d);
    const lina=rzut(d);
    odcinek(lina,rzut([d[0]-.75,d[1]-.65,d[2]+.35]),.46,bron.kolor2 ?? '#954534');
    return {lina}; // GameScene draws the single cord and projectile from this hand.
  }

  const unies = cel ?? (1-smooth((p-.45)/.55)*.75);
  const odrzut = cel===undefined ? Math.sin(Math.PI*clamp(p/.33)) : 0;
  if(ks==='luk'){
    const napiecie = cel ?? (1-smooth(p/.19));
    const u={typ:'luk',a:napiecie,uniesienie:unies,odrzut:odrzut*.7};
    const l=pozaReki(u,-1,ty)!.dlon, r=pozaReki(u,1,ty)!.dlon;
    l[2]+=1.7+.9*unies;
    r[2]+=1.1*(1-napiecie);
    ramie(-1,l); ramie(1,r);
    const luk=(f:number)=>rzut([l[0]-Math.sin(f)*3.3*(bron.dl??1),l[1]+Math.sin(f)*6.1*(bron.dl??1),
      l[2]+(Math.cos(f)-1)*2.65+Math.sin(f)*(1-unies)*2.1]);
    for(let i=0;i<10;i++) odcinek(luk(-1.2+i*.24),luk(-.96+i*.24),.4,bron.kolor);
    const cieciwa=cel!==undefined ? rzut(r) : rzut([l[0],l[1],l[2]-1.7-3*napiecie]);
    for(const f of [-1.2,1.2]) odcinek(luk(f),cieciwa,.2,'#efe6cb');
    if(cel!==undefined) odcinek(cieciwa,rzut([l[0],l[1],l[2]+2.1]),.25,'#bc8945');
    odcinek(rzut(l),rzut(l),.64,bron.zdobienie ?? '#925535');
    return {};
  }

  const strzelba = (b:NaPostaci,sx:number,celuje:boolean) => {
    const k=b.ksztalt, mala=k==='pistolet', kusza=k==='kusza';
    const podnies=celuje ? unies : .25;
    const para = mala && druga?.ksztalt==='pistolet' && ks==='pistolet';
    const odbicie=celuje ? (para && sx<0 && cel===undefined ? Math.sin(Math.PI*clamp((p-.11)/.33)) : odrzut) : 0;
    const d=[sx*(mala ? 3.28 : 1.36),ty-.45+1.5*podnies+.6*odbicie+sx*(para ? .07 : .36),
      (mala ? 3.48+sx*.48 : .62)+podnies*1.63-odbicie*1.05];
    const a=podnies*.85-.84+.54*odbicie;
    const w=[0,Math.sin(a),Math.cos(a)], pt=os(d,w);
    ramie(sx,d);
    if(!mala && sx===1 && baza.barki.length===2 && (!druga || druga.ksztalt==='kolczan'))
      ramie(-1,d.map((x,i)=>x+w[i]*3.35));
    const drewno=b.kolor2 ?? '#87512b', koniec=mala ? 3.88 : kusza ? 5.6 : 7.65;
    odcinek(pt(-.74),pt(mala ? 1.25 : 3.7),.68,drewno);
    odcinek(pt(mala ? .55 : 3),pt(koniec),mala ? .56 : .43,b.kolor);
    if(kusza){
      for(const znak of [-1,1]){
        odcinek(pt(4.6),pt(4.22,znak*3.1),.45,b.kolor);
        odcinek(pt(4.22,znak*3.1),pt(1.38+2.6*(1-(cel??0))),.22,'#f3dbb3');
      }
    } else odcinek(pt(koniec-.48),pt(koniec),.63,'#49362c');
  };
  const magia = (b:NaPostaci,sx:number) => {
    const sila=cel ?? (1-smooth((p-.25)/.72));
    const d=[sx*(3.68-sila*.95),ty+.16+1.26*sila+odrzut,1.45+3.1*sila];
    const a=.23+1.12*sila;
    const pt=os(d,[sx*.22,Math.cos(a),Math.sin(a)]);
    const k=b.ksztalt==='kostur', dl=k ? 5 : 3.23;
    ramie(sx,d);
    odcinek(pt(k ? -4.5 : -1.15),pt(dl),.47,b.kolor);
    odcinek(pt(dl-.6),pt(dl),.7,b.zdobienie ?? '#db9d3e');
    odcinek(pt(dl+.45),pt(dl+1.13),k ? 1.34 : .9,b.krysztal ?? '#9fd0ff',!!b.poswiata);
  };
  // The left weapon follows the same action. It never schedules a second hit or shot.
  if(druga && baza.barki.length===2){
    const l=druga.ksztalt;
    if(l==='kula'){
      const d=[-4.34,ty-1.6+unies*.85+odrzut*.68,3.8+unies*1.9];
      ramie(-1,d);
      const pt=os(d,[.01,1,0]);
      odcinek(pt(.2),pt(.86),.85,druga.kolor2 ?? '#a87831');
      odcinek(pt(1.67),pt(1.67),1.44,druga.kolor,true);
      odcinek(pt(2.3,-.48),pt(2.3,-.48),.43,'#fff7dd');
    } else if(l==='miecz' || l==='szabla'){
      const v=tor ? smooth((p-.08)/.42)*(1-smooth((p-.5)/.5)) : 0;
      const a=-.92+v*1.36, h=.31-.78*v;
      const d=[-3.67+.55*v,ty+.64-v,2.95+v*2.1];
      ramie(-1,d);
      miecz(druga,os(d,[Math.sin(a)*Math.cos(h),Math.sin(h),Math.cos(a)*Math.cos(h)]),-1);
    } else if(l==='pistolet' || l==='karabin') strzelba(druga,-1,ks==='pistolet'||ks==='karabin');
    else if(l==='rozdzka' || l==='kostur') magia(druga,-1);
  }
  if(ks==='kusza'||ks==='karabin'||ks==='pistolet') strzelba(bron,1,true);
  else if(ks==='rozdzka'||ks==='kostur') magia(bron,1);
  else {
    const prawa=pozaReki(poza,1,ty) ?? pozaReki({typ:'gotow'},1,ty)!;
    ramie(1,prawa.dlon);
    const pt=os(prawa.dlon,prawa.w!);
    if(ks==='miecz'||ks==='szabla') return {ostrze:miecz(bron,pt,1)};
    odcinek(pt(-1.3),pt(5.6),.42,bron.kolor2 ?? '#88542d');
    if(ks==='kilof') {
      for(const sx of [-1,1]) odcinek(pt(5.6),pt(4.42,sx*2.7),.38,bron.kolor);
    } else if(ks==='siekiera'){
      odcinek(pt(5.1,-.55),pt(4.9,1.94),.87,bron.kolor);
      odcinek(pt(3.88,2.16),pt(5.86,2.16),.52,bron.kolor);
    } else odcinek(pt(4.2),pt(5.2,-1.6),.36,bron.kolor);
  }
  return {};
}
