// Flor Nienaruszalny. Local axes: right, up, forward. One common depth buffer.
import {Raster,mix,add,type V} from './bryla';
export const florFrame={w:288,h:266,feet:180,height:124};
const R=new Raster(florFrame),B=R.ball.bind(R),T=R.tube.bind(R),F=R.face.bind(R);
const {sin,cos,PI,max,min}=Math;
const fern='#48984d',jade='#349967',green='#62b74e',lime='#b5d958',sprout='#85bf43',pine='#21634e',deep='#12454a';
const butter='#f2d077',ivory='#ffedab',tan='#c08b46',brass='#d69233',honey='#ffce55',brown='#763d2b',wood='#9e5933',bark='#542f31',coal='#291d30',petal='#ed5283';
const clamp=(x:number)=>max(0,min(1,x));
function ease(x:number){x=clamp(x);return x*x*(3-2*x)}
const span=(t:number,a:number,b:number)=>ease((t-a)/(b-a));
const bump=(t:number,a:number,b:number,c:number)=>span(t,a,b)-span(t,b,c);
function stone(p:V,k:number,h:string){B(p,[k,k,k],h,0,8)}
function leaf(a:V,b:V,w:number,h:string,h2:string,r=.3,axis:V=[1,0,0]){
 const mid=add(mix(a,b,.44),[0,r,.36]);
 for(const s of [-1,1]){
  const m=add(mix(a,b,.45),[s*w*axis[0],s*w*axis[1],s*w*axis[2]]),color=s<0?h:h2;
  F(a,m,mid,color);F(mid,m,b,color);
 }
 T([a,mid,b],[.09,.075,0],lime,4);
}
function lotus(c:V,k:number,t:number){
 const p=(a:number,l:number,y:number):V=>add(c,[cos(a)*l*k,y*k,sin(a)*l*k]);
 for(let j=0;j<2;j++)for(let i=0;i<7;i++){
  const a=i*PI*2/7+j*.44+t*.08;
  const tip=p(a,1.9-j*.86,.6+j*.76+.18*sin(i*7+t));
  const mid=p(a,1.04-j*.49,.26+.49*j);
  for(const s of [-1,1]){
   const edge=p(a+s*.49,1.13-j*.39,.41+j*.51);
   F(c,edge,mid,j?'#ff9b9e':petal);F(mid,edge,tip,j?'#fff5cd':'#ff91ae');
  }
 }
 B(add(c,[0,k*.81,0]),[k*.61,k*.59,k*.61],'+#ffd45b',0,10);
}
// Thick, fan-shaped feet, with a web stretched between the digits.
function foot(s:number,y:number,z:number){
 const heel:V=[s*5.2,.9+y,z-.8],pad:V=[s*6.2,.66+y,z+2.6];
 T([heel,pad],[1.04,1.31],jade);
 let prev:V|undefined;
 for(let j=-1;j<3;j++){
  const q:V=[s*(6.55+(j-.3)*2.12),.51+y,z+6.91-.83*(j-.3)**2];
  const k=add(mix(pad,q,.59),[0,.21,0]);
  if(prev)F(pad,mix(pad,prev,.87),mix(pad,q,.87),'#82b946');
  T([pad,k,q],[.61,.39,.33],green,7);
  B(q,[.67,.41,.78],'#dba146',0,8);prev=q;
 }
}
function stick(s:number,hand:V,angle:number,depth:number,flex:number,tm:number){
 const d=Math.sqrt(1-depth*depth),thick=s>0;
 const a=(h:number,x=0,z=0):V=>{
  h*=h>1?1.27:1;
  const u=x+flex*max(h,0)**2*.012;
  return add(hand,[s*(h*sin(angle)*d+u*cos(angle)-z*depth*sin(angle)),h*cos(angle)*d-u*sin(angle)-z*depth*cos(angle),depth*h+d*z]);
 };
 T([a(-3),a(-2.8),a(.5),a(3.9,.26),a(5.5)],[0,.66,.5,.68,.72],[tan,brown,wood,brown],9);
 for(let i=0;i<4;i++)T([a(1.05+i*.35),a(1.38+i*.35)],[.67,.68],i%2?tan:butter,8);
 T([a(-2.76),a(-2.25)],[.74,.72],brass);
 if(thick){
  // A knotted root with a broken crown, rings, longitudinal grooves and thorns.
  T([a(3.4),a(4.8,.26),a(7.7,.1),a(9.1),a(9.45),a(9.51)],[.72,1.42,2.1,2.38,1.94,.04],[brown,wood,wood,tan,butter],11);
  for(let i=0;i<9;i++){
   const k=i*2*PI/9,u=cos(k),v=sin(k);
   T([a(4.85,1.45*u+.22,1.45*v),a(7.52,2.11*u,2.11*v),a(9.12,2.34*u,2.34*v)],[.04,.23,.08],i%2?brown:'#bd733b',6);
   const h=i%2?7.2:8.45;
   T([a(h,1.79*u,1.79*v),a(h+.35,2.36*u,2.36*v),a(h+1.94,3.54*u,3.54*v)],[.58,.44,0],[bark,butter],6);
  }
  for(const h of [4.71,5.16,5.63])T([a(h,.23),a(h+.36,.24)],[1.54+(h-4.71)*.27,1.59+(h-4.71)*.27],h===5.16?deep:brass,10);
  B(a(9.5),[.55,.55,.55],tan);
  leaf(a(6.7,-1.7),a(9,-3.3,1),.68,green,lime,.55,[.6,.47,.6]);
 }else{
  T([a(4,.25),a(6.1,-.28),a(8.13,.7),a(10.3,1.07),a(12.1,.84)],[.74,.81,.62,.44,.02],[wood,brown,wood,tan]);
  T([a(5.76,-.28),a(7.57,-1.84),a(9.73,-2.36)],[.71,.5,.04],wood);
  T([a(7.57,-1.84),a(8,-3.08),a(9.04,-3.43)],[.4,.32,.01],brown);
  T([a(8,.63),a(8.87,2.47),a(10.04,2.91)],[.44,.32,.02],wood);
  for(const j of [0,1,2])T([a(4.5+j*.38),a(4.85+j*.38)],[.92,.91],j===1?butter:pine,8);
  for(const [h,x,t] of [[9.45,-2.27,-1],[9.89,2.83,1],[10.78,1,-1]]){
   leaf(a(h,x),a(h+1.42,x+1.83*t,.7),.67,sprout,lime,.6,[.74,-.59*t,0]);
  }
  const orb=a(8.38,-.46,.1);
  B(orb,[.95,1.22,.93],brass);
  B(add(orb,[0,.06,.22]),[.78,1.06,.81],'+#47fff0');
  stone(add(orb,[-.3,.51,.79]),.26,'+#fffedb');
  const end=a(5.11,-.86,0);
  T([end,add(end,[.65,-1.31,.86]),add(end,[1.34+.42*sin(tm*5),-2.84,1.15])],[.38,.49,0],petal);
 }
}
function head(h:number,open:number,blink:number,tm:number){
 const p=(x:number,y:number,z:number):V=>[x,h+y,z];
 B(p(0,-1.1-open*.94,1.32),[7.47,2.34,5.42],butter,0,20);
 B(p(0,-.55-open*.66,1.84),[7.43,1.48+open*.66,5.41],coal,0,20);
 B(p(0,1.33,.16),[7.78,4.43,5.46],jade,0,20);
 B(p(0,1.02,2.12),[7.64,3.04,5.41],green,0,20);
 // Lower lip, tongue and upper lip follow a curved jaw in depth.
 const arc=(y:number,z:number,r:number,k:number)=>{
  const path:V[]=[];for(let i=-9;i<=9;i++){
   const th=i*1.52/9;path.push(p(sin(th)*r,y+k*sin(th)**2,1.84+z*cos(th)));
  }return path;
 };
 T(arc(-1.07-open*1.84,5.09,7.19,.99+open*1.44),Array(19).fill(.43),ivory);
 if(open>.06)B(p(0,-.99-open*.97,6.69),[3.47,open*.63,.65],'#db605f',0,12);
 T(arc(-.49+open*.41,5.49,7.31,.83),Array(19).fill(.32),coal);
 T(arc(-.11+open*.44,5.47,7.34,.83),Array(19).fill(.31),lime);
 for(const s of [-1,1]){
  B(p(6.43*s,.64,1.51),[1.52,2.06,2.44],fern);
  B(p(6.78*s,1.01,2.57),[1.05,1.27,1.56],pine);
  B(p(6.92*s,1.05,2.69),[.86,.97,1.33],tan);
  B(p(6.95*s,1.16,2.87),[.77,.76,1.01],fern);
  const x=s*4.29,u=1-blink*.96;
  B(p(x,3.61,1.59),[3.04,3.48,3.11],pine,-s*.18,16);
  B(p(x,3.87,1.74),[2.97,3.36,3.02],green,-s*.18,16);
  B(p(x,4.42,3.63),[2.65,2.28,1.93],deep,-s*.16,16);
  B(p(x,4.4,3.82),[2.42,2.04*u,1.97],coal,-s*.16,16);
  if(u>.23){
   B(p(x,4.42,4.11),[2.15,1.83*u,1.86],'#f79722',-s*.12,16);
   B(p(x,4.43,4.58),[1.93,1.62*u,1.55],'+#ffcb36',-s*.11,16);
   B(p(x-s*.22,4.66,5.81),[1.41,.84*u,.56],'#211630',-s*.12);
   B(p(x-.73-s*.14,5.24,6.23),[.39,.38*u,.23],'+#fffade');
   stone(p(x+.8,4.41,6.19),.16,'+#fff9bb');
  }
  T([p(x-2.35*s,4.73,4.68),p(x-s,5.6+u*.36,4.97),p(x+.44*s,6.39,4.88),p(x+2.42*s,6.82,3.4)],[.29,.48,.51,.035],sprout);
  for(let i=0;i<3;i++)B(p(s*(4.4+.67*i),1.36+.2*i,6.66-.62*i),[.35,.24,.21],i===1?ivory:lime);
  B(p(s*1.37,2.18,7.03),[.58,.41,.26],lime,s*.48);
  B(p(s*1.37,2.19,7.22),[.4,.25,.16],pine,s*.48);
  for(let i=0;i<4;i++)B(p(s*(1.07+.33*i),5.58-.18*i,-.41*i),[.36,.2,.6],pine);
 }
 for(const s of [-1,1])for(let j=0;j<5;j++){
   const x=s*(.75+j*1.16),z=-5.15+.068*x*x;
   B(p(x,1.94+.39*cos(j*2.35),z),[.57+.32*(j%2),.67+.26*(j%2),.41],j%2?fern:pine,.33*s,8);
   B(p(x,3.37+.35*sin(j),z+.59),[.4,.42,.29],sprout,s*.41,8);
 }
 B(p(-4.84,6.75,.65),[2.29,.34,2.06],pine,.12);
 lotus(p(-5.07,6.94,.87),1.58,tm);
}
export type FlorPose={time:number;facing:number;guard:number;croak:number;breath:number;slash:number;strike:number;wind:number;weight:number;knock:number;stride:number};
export function florPose(time:number,facing=PI/2):FlorPose{
 const t=(time%14+14)%14,u=t%7;
 const croak=bump(u,0,.19,.95),breath=bump(u,5.63,6.98,7)+1-span(u,0,.42);
 const guard=span(u,4.93,5.79)-span(u,6.81,7);
 const slash=bump(u,1.99,2.52,3.54),strike=bump(u,4.13,4.57,5.48);
 const wind=bump(u,1.12,2.01,2.42)+bump(u,3.38,4.11,4.53);
 const weight=.5*wind+.89*strike+.35*slash+.64*breath-.64*croak;
 const knock=bump(u,5.87,6.05,6.16)+bump(u,6.24,6.44,6.59);
 return {time,facing,guard,croak,breath,slash,strike,wind,weight,knock,stride:sin(PI*(u-1)*1.6)*bump(u,.8,1.47,2.18)};
}
// Returned view is reused by the next frame, in the same manner as drawOby.
export function drawFlor(q:FlorPose){
 const {time:t,guard:g,breath:air,croak:c,slash:l,strike:k,wind:w,weight:wt,knock:n,stride}=q;
 const left=(t%7)<3,wl=left?w:0,wr=left?0:w;
 const wave=sin(t*3.65),bob=.29*wave-1.77*wt+.49*n+.44*Math.abs(stride);
 const y=8.55+bob;
 R.begin(q.facing);
 for(const s of [-1,1]){
  const h:V=[s*3.2,y-2,-1.02],knee:V=[s*(6.61+wt*.92),y-2.21+.53*wt+1.6*max(0,s*stride),2.01+s*stride];
  const heel:V=[s*5.2,.9+max(s*stride,0)*1.4,-1.55+s*stride*1.76];
  B(mix(h,knee,.6),[3.51,3.74,3.62],jade,-s*.55,14);
  T([knee,heel],[2.09,1.12],fern,10);B(knee,[2.32,2.45,2.27],green);
  for(let i=0;i<3;i++)stone(add(knee,[s*(1.12+i*.4),1.87-.46*i,.74]),.48-i*.08,pine);
  T([mix(knee,heel,.61),mix(knee,heel,.81)],[1.68,1.52],brown);
  T([mix(knee,heel,.71),mix(knee,heel,.77)],[1.69,1.62],honey);
  foot(s,heel[1]-.9,heel[2]+.8);
 }
 const yaw=.39*(l-wl)+.35*(wr-k), pitch=.14*k-.09*c-.055*w,roll=.1*(wr-wl+l-k),side=1.06*(k-l)+.42*stride;
 R.articulate(yaw,pitch,roll,y-2,side,.77*k);
 B([0,y+.61,-.58],[6.56,6.44,5.57],jade,0,20);
 B([0,y+.03,1.74],[5.35+.37*air,5.45,4.12+.36*air],butter,0,18);
 for(let i=0;i<3;i++)B([0,y-.61+i*1.14,2.11],[4.42-i*.34,2.57,3.92-.1*i+.38*air],i%2?butter:ivory,0,14);
 // The folded leaves and pale spot pattern continue over his back.
 for(let j=0;j<11;j++){
  const u=(j-5)/5,aa=u*1.14;
  const x=sin(aa),z=-cos(aa);
  B([x*6.28,y+.54+1.23*sin(2.9*j),z*5.61-.43],[.38+.41*(j%2),.59+.42*(j%2),.42],j%3===0?sprout:pine,.14*j,8);
  const a:V=[x*4.29,y+5.73,z*3.86-.51],b:V=[x*7.42,y+1.55+1.41*Math.cos(j*.88),z*6.38-.71];
  leaf(a,b,1.52,j%2?jade:fern,j%2?pine:green,.95,[-z,0,x]);
 }
 for(let j=0;j<14;j++){
  const a=j*PI/7,sp=sin(a),cp=cos(a);
  const p:V=[5.18*sp,y-2.48,4.81*cp];
  const v:V=[6.13*sp+.42*sin(t*4+j),y-5.31-.7*cos(j*2.7),6.24*cp+.23*wave];
  leaf(p,v,1.61,j%2?pine:fern,j%2?jade:green,.12,[cp,0,-sp]);
 }
 for(let i=0;i<3;i++){
  const belt:V[]=Array.from({length:23},(_,j)=>[sin(j*PI/11)*5.8,y-2.58+.49*i,cos(j*PI/11)*5.16+.42]);
  T(belt,belt.map(()=>.47),i===1?brown:tan);
 }
 B([0,y-2.09,5.99],[1.74,1.51,.64],brass);
 B([0,y-2.02,6.33],[1.44,1.3,.52],honey);
 B([0,y-1.96,6.62],[1.04,1.02,.47],deep);
 B([0,y-1.94,6.83],[.76,.81,.41],'+#45ecd0');
 stone([-.31,y-1.56,7.13],.22,ivory);
 for(const s of [-1,1]){
  for(let j=0;j<4;j++){
   const h:V=[s*(1.7+.78*j),y+4.18,-4.01+j*.3];
   leaf(h,add(h,[s*1.73,3.32-j*1.5,-1.89]),1.31,fern,sprout,.31,[1,.6,0]);
   B([s*(1.2+j),y+1,-6.12+j*.4],[.78,1.42,.51],pine,-.11*s);
  }
  const a=s<0?l:k,b=s<0?wl:wr;
  const shoulder:V=[s*5.13,y+3.03,-.54],elbow:V=[s*(8.27+b*1.04+1.45*c-.24*a),y+1.26+2.35*b+2*c-1.47*g-1.38*a,1.58+2.41*g+3.02*a-3.52*b];
  const fist:V=[s*(10.74-5.02*g+.63*c-(s<0?10:4.7)*a-.54*n),y+2.92-3.1*g+3.11*c+4.68*b-(s>0?3.25:3.74)*a+.45*sin(t*3.1+s),4.4+3.56*g+5.33*a-5.48*b+s*1.01*g];
  T([shoulder,elbow,fist],[2.13,1.47,1.06],jade,10);
  B(mix(shoulder,elbow,.5),[2.2,2.31,2.1],green,s*.63);
  // Overlapping leaf pauldrons and a short woven fastening.
  const cap=add(shoulder,[s*1.15,1.08,.22]);
  B(cap,[2.64,1.48,2.52],pine,-s*.27);
  for(let j=0;j<6;j++){
   const off=-1.85+j*.76;
   const a=add(cap,[s*.04,1.31,off*.57]),b=add(cap,[s*(3.46-.26*off*off),-.86-.46*sin(j),off*1.38]);
   leaf(a,b,1.02,j%2?jade:fern,j%2?green:sprout,.77,[0,0,1]);
  }
  B(add(cap,[s*1.64,.42,1.76]),[.81,.94,.59],brass);
  stone(add(cap,[s*1.67,.61,2.02]),.51,honey);
  B(elbow,[1.72,1.68,1.74],fern);
  for(let i=0;i<4;i++)T([mix(elbow,fist,.23+i*.15),mix(elbow,fist,.38+i*.15)],[1.8-i*.05,1.78-i*.05],[brass,bark,pine,butter][i],10);
  const knot=mix(elbow,fist,.39);
  for(const z of [-1,1]){
    const v=add(knot,[s*1.19,0,z*.43]);
    T([v,add(v,[s*1.33,-1.23,.74]),add(v,[s*(2.5+.64*sin(5*t+z)),-3.69+z*.44+a*2.08,.76+z*.93])],[.57,.43,0],z<0?'#ab2844':'#f46851',6);
  }
  const angle=.59+.05*wave-1.29*g-.23*n+.47*c+(s===1?.97:-1.71)*a-.42*b;
  const depth=.03-.14*b+(s===1?.868:.81)*a;
  stick(s,fist,angle,depth,s<0?1.13*sin(8*t)*l:.13, t);
  B(fist,[1.56,1.66,1.55],fern);
  for(let j=-1;j<2;j++)B(add(fist,[.34*s,j*.78,1.03]),[1.16,.54,.67],green,.14*s,10);
  B(add(fist,[-1.09*s,.81,.93]),[.61,1.12,.73],sprout,s*.52);
 }
 B([0,y+3.76,2.47+air*.7],[5.6+air,2.34+air*1.62,3.65+air*1.03],ivory,0,16);
 const blink=max(bump(t%3.61,2.81,2.88,2.99),k*.52);
 const hy=y+7.13+.32*wave+1.35*c+.62*air;
 R.articulate(yaw*.68,pitch-.246-.08*c,roll*.72,hy,side-roll*9,.77*k+pitch*9);
 head(hy,c,blink,t);
 R.articulate();
 return R.end();
}
