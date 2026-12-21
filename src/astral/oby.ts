import {Raster,frame,mix,add,type V} from './bryla';
export {frame};
import {balance,ease,footwork,reaction} from './motion';
import type {Pose} from './bryla';
const {sin,cos,PI}=Math;
const iron='#484155',black='#302638',steel='#696079',gold='#de993e',bronze='#a95933',bone='#f4d49b';
const skin='#a74a49',shadow='#773444',lit='#c9614b',hide='#622d40',ruby='+#ff5021',amber='+#ffbc39',eye='+#fff6b8';
const raster=new Raster();
const ball=raster.ball.bind(raster),tube=raster.tube.bind(raster);
function tip(a:V,b:V,r:number,h:string){tube([a,b],[r,0],h)}
function jewel(p:V,k:number){
  ball(p,[1.15*k,1.35*k,.6*k],gold,0,8);
  ball(add(p,[0,0,.4*k]),[.87*k,1.12*k,.65*k],ruby,0,8);
  ball(add(p,[-.12*k,.32*k,.9*k]),[.28*k,.43*k,.18*k],eye,0,6);
}
function wing(s:number,y:number,beat:number,air:number,fold:number){
  // Local wing plane pivots behind the shoulder. The outer digits trail the wrist.
  const hinge:V=[s*2.7,y+9.9,-2.25];
  const W=(x:number,h:number,z:number):V=>{
    const f=fold*.4+beat*.31+.46-air*.27;
    return [s*(2.7+x*cos(f)+z*sin(f)),y+10+h+x*(beat*.34+.13*air),-2.25+z*cos(f)-x*sin(f)];
  };
  const elbow=W(4,4,-.9),wrist=W(10.3,8.4,.15);
  const tips=[W(20.3,1.6,-.6),W(16,-2.3,-1.7),W(11.9,-4.3,-2.4),W(7,-4,-1.6),W(1,-2.8,-1)];
  const bones=[W(16,7.8,1.1),W(14.3,4,.9),W(11,2,.25),W(7,2,0),W(3,2,-1)];
  const ray=(j:number,t:number)=>mix(mix(wrist,bones[j],t),mix(bones[j],tips[j],t),t);
  for(let j=0;j<4;j++){
    // The tight leading edge gives way to scallops along the free edge.
    const point=(u:number,v:number):V=>{
      const t=v*(1-.23*sin(PI*u)*v);
      return add(mix(ray(j,t),ray(j+1,t),u),[0,0,-sin(u*PI)*sin(t*PI)*1.45]);
    };
    for(let i=0;i<5;i++)for(let k=0;k<5;k++){
      const a=point(i/5,k/5),b=point(i/5,(k+1)/5),c=point((i+1)/5,(k+1)/5),d=point((i+1)/5,k/5);
      const color=k===4?'#702138':k===0?hide:i===0?'#9b3545':'#b34045';
      raster.face(a,b,c,color);raster.face(c,d,a,color);
    }
    const edge=Array.from({length:7},(_,i)=>point(i/6,1));
    tube(edge,edge.map(()=>.14),black,5);
  }
  for(let j=0;j<5;j++)tube([wrist,ray(j,.34),ray(j,.65),tips[j]],[j===0?.85:.57,.46,.31,.05],j===0?iron:black);
  tube([hinge,elbow,wrist],[1.22,1.04,.78],iron,10);
  ball(elbow,[1.15,1.2,1.15],iron);
  tube([mix(elbow,wrist,.62),mix(elbow,wrist,.72)],[1.02,1],gold);
  ball(wrist,[1.1,1.15,1.02],black);
  tube([wrist,add(wrist,[s*.3,1.6,.2]),add(wrist,[-s*.4,2.38,1.17])],[.84,.49,.02],bone);
}
function skull(sway:number,bob:number,lean:number,blink:boolean,roar:number){
  // Head, neck and both horn roots rotate as a unit.
  const p=(x:number,y:number,z:number):V=>[x*cos(sway)+z*sin(sway),y+bob,z*cos(sway)-x*sin(sway)+lean];
  ball(p(0,14.7,.75),[4.84,4.35,4.08],shadow,0,18);
  ball(p(0,14.8,2.16),[4.47,3.98,3.45],skin,0,18);
  ball(p(0,12.85,3.56),[3.58,2.67,2.33],lit,0,14);
  // Mane swept back into separate locks, visible behind the horns.
  ball(p(0,16.9,-.35),[4.8,3.39,4.38],black,0,14);
  for(let i=-3;i<=3;i++){
    const x=i*1.1,a=Math.abs(i);
    tube([p(x,16.5,2.25),p(x*1.14,19.5-a*.38,.1),p(x*1.23,20.7-a*.55,-2.6),p(x*1.36,20.5-a*.95,-5.7)],
      [1.32,1.48,.89,0],i%2?iron:'#403044');
    tip(p(x,14,-2.7),p(x*1.25,10.4-a*.5,-4.7),1.45,black);
  }
  for(const s of [-1,1]){
    const h=(x:number,y:number,z:number)=>p(x*s,y,z);
    tube([h(3.1,14.4,1),h(5.7,14,.2),h(7.5,15.1,-.28)],[1.4,.98,.02],skin);
    tip(h(4.32,14.35,1.5),h(7.2,15,-.1),.68,shadow);
    ball(h(5.46,13.43,.95),[.47,.66,.42],gold);
    // Horns curl out, around the ear and back inwards. Ridged keratin and bronze cuffs.
    const horn=[h(3,16.65,1.12),h(4.95,16.88,1.9),h(5.64,17.1,2.08),h(6.7,17.9,1.9),h(7.56,19.5,1.32),
      h(7.54,20.72,.66),h(7.13,22.07,-.15),h(6.54,22.98,-.38),h(5.16,24.09,-.63),h(3.92,24.87,-.33)];
    tube(horn,[1.91,2.12,2.04,1.81,1.53,1.36,1.05,.89,.53,0],[iron,gold,black,iron,black,iron,gold,black,steel],12);
    tube([h(3.72,16.6,2.6),h(4.46,14.7,3.1),h(4.44,11.38,2.9)],[.97,.94,0],black);
    // Recessed eyes set into a heavy brow, each with a pupil and a hot glint.
    ball(h(1.96,15,4.68),[1.69,1.24,.84],black,s*.21);
    if(!blink){
      ball(h(1.89,14.94,5.09),[1.27,.79,.64],amber,s*.24);
      ball(h(1.84,15.12,5.62),[.34,.66,.28],hide);
      ball(h(1.59,15.42,5.88),[.28,.27,.12],eye,0,8);
    }
    tube([h(.22,15.87,5.38),h(1.55,16.49,5.24),h(3.42,16.89,4.12),h(4.95,17.17,3.24)],[.42,.78,.62,.03],black);
    ball(h(2.84,13.7,4.23),[1.33,.68,.88],skin,s*.25);
    tip(h(2.54,12.53,5.14),h(2.14,10.36-roar,6.31),.55,bone);
    tip(h(3.05,12.79,4.65),h(3.14,11.88,5.28),.3,bone);
  }
  ball(p(0,11.38-roar*.7,4.45),[2.62,1.37,1.64],skin);
  ball(p(0,12.2-roar*.36,5.36),[2.62,.49+roar*.55,.76],'#321829');
  ball(p(0,13.51,5.43),[1.14,.81,.94],shadow,0,10);
  for(const s of [-1,1]) {
    ball(p(s*.52,13.33,6.17),[.21,.17,.22],black,0,6);
    tip(p(s*1.4,11.68-roar*.72,6.04),p(s*1.33,12.41-roar*.72,6.32),.34,bone);
  }
  tube([p(0,15.9,5.1),p(0,17.7,4.3),p(0,20.7,2.44)],[.4,1.37,0],iron);
  jewel(p(0,17.68,4.9),.84);
}
function arm(s:number,b:number,step:number,wind:number,slam:number,attack:number,air:number,clash:number,reach:number){
  const pinch=attack===0?slam:0,hammer=attack===3?wind:0;
  const guard=attack===4?wind:0,cast=attack===4?slam:0;
  const clutch=attack===1?wind:0;
  const shoulder:V=[s*5.25,b+9.87,.4];
  const elbow:V=[s*(7+air+wind-clash),b+6.85+1.6*wind+air+2.8*clash+hammer*3,
    1.17-step*1.65-1.6*wind+slam*2+3.3*clash+reach];
  const fist:V=[s*(7.13+wind*3+air*1.6-5.3*pinch-5.25*clash-5*guard+cast*2-4*clutch),
    b+4.18+4.5*wind+7.5*hammer+2*air+3*pinch+5*clash+3.8*cast+2*clutch+reach*2,
    3.08-step*1.9+slam*3+pinch*2.7-wind*1.4+clash*3.6+guard*4+clutch*3+reach*3];
  tube([shoulder,elbow,fist],[2.12,1.6,1.29],skin,12);
  ball(mix(shoulder,elbow,.6),[1.98,2.29,1.93],skin,s*.4);
  ball(shoulder,[2.91,2.81,2.93],iron,0,14);
  ball(add(shoulder,[0,-.55,0]),[3.09,1.47,3.06],bronze);
  ball(add(shoulder,[0,.15,0]),[3.1,1.66,3.11],gold);
  ball(add(shoulder,[0,.75,0]),[3,1.92,3.08],iron);
  for(const z of [-1,1])tip(add(shoulder,[s*1.53,1.7,z]),add(shoulder,[s*3.71,3.74,z*1.4]),.88,bone);
  jewel(add(shoulder,[s*.73,.24,2.98]),.59);
  tube([elbow,mix(elbow,fist,.17),mix(elbow,fist,.31),mix(elbow,fist,.79),fist],[1.7,2.12,2,1.82,1.45],[black,gold,iron,bronze]);
  tip(add(elbow,[s,0,-.32]),add(elbow,[s*3.6,.96,-1.22]),.95,steel);
  ball(fist,[2,1.92,1.91],shadow);
  const F=(x:number,y:number,z:number):V=>add(fist,[x*s,y,z]);
  for(let i=-1;i<2;i++){
    ball(F(.82*i,-.41,1.36),[.67,.88,.77],skin);
    tip(F(.82*i,-.79,1.63),F(.82*i,-1.68,2.2),.49,bone);
  }
  const blade=[F(1.07,1.12,-.36),F(2.49,.34,1.18),F(2.7,-.85,2.86),F(1.84,-1.92,4.83),F(-.5,-2.35,6.04)];
  tube(blade,[1.41,1.65,1.23,.73,0],[gold,black,iron,steel],9);
  tube(blade.map((v,i)=>add(v,[s*[1,1.43,1.05,.53,0][i],0,.22])),[.28,.41,.35,.24,0],bone,6);
}
function build(t:number,pose:Pose,a:number){
  const {wind,slam,lift}=pose,air=Math.min(1,lift/4);
  const phase=t/(a===1?73:108),step=pose.walk?sin(phase):0;
  const openAge=pose.roar??-1,brace=ease(openAge/500)*(1-ease((openAge-2080)/580));
  const clash=brace*(.42+.58*Math.cos((openAge-950)*PI/420));
  const turn=balance(pose.turn),impact=reaction(pose.impact);
  const breathe=sin(t/475),b=.19*breathe+.48*Math.abs(step)-1.43*(pose.weight??0)-.5*slam-1.03*brace-.8*impact.low;
  const beat=air*sin(t/114)+.075*breathe+brace*.42*sin((openAge-500)/188)+(a===4?.76*wind-.78*slam:0);
  const pitch=turn.lean*.68+.21*wind+.42*slam*(a===3?1:.36)-.29*impact.back-.17*brace;
  const yaw=turn.yaw+.35*impact.side+(a===0?-.32*wind+.4*slam:0);
  raster.articulate();
  const tail:V[]=[],r:number[]=[],colors:string[]=[];
  for(let i=0;i<15;i++){
    const u=i/14,angle=u*(1.55+.28*sin(t/442-u*2)+(a===6?slam*.82:0));
    tail.push([sin(angle)*u*12,4.73+b-2.7*sin(u*PI)+u*u*1.3,-2.7-u*12*cos(angle)]);
    r.push(1.07-u*.68);colors.push(i===4||i===10?gold:i%2?hide:shadow);
  }
  tube(tail,r,colors);tip(tail[13],add(tail[14],[1.38,1.66,1.26]),1.2,iron);
  for(const s of [-1,1]){
    raster.articulate(yaw*.56,pitch*.45,turn.bank*.58,6);
    wing(s,b,beat,air+brace*.59+(a===4?slam*.74:0),wind);
    raster.articulate();
    const footTurn=footwork(s,pose.turn);
    const stride=s*step,up=(pose.walk?Math.max(0,s*cos(phase))*1.46:0)+air*.95;
    const foot:V=[s*(2.83+.58*brace),1.35+up+footTurn.rise*1.45,stride*2.29+1.03-air*1.77+s*1.75*sin(footTurn.yaw)];
    const knee:V=[s*2.72,3.14+up*.76,foot[2]+.32];
    tube([[s*1.44,5.67+b,0],knee,foot],[2,1.7,1.5],hide);
    ball(foot,[2.18,1.48,2.89],black);
    ball(knee,[1.89,1.41,1.99],iron);
    ball(add(knee,[0,-.66,0]),[1.97,.53,2.06],gold);
    for(const j of [-1,0,1])tip(add(foot,[j*1.18,-.21,1.95]),add(foot,[j*1.47,-1.13,3.58-.4*Math.abs(j)]),.76,bone);
    tip([s*2.49,6.04+b,0],[s*4.29,2.4+up,1.28],1.65,hide);
  }
  raster.articulate(yaw,pitch,turn.bank+impact.side*.16,6+b,turn.shift*.68,turn.push*.54);
  ball([0,5.7+b,0],[4.42,2.4,3.25],black);
  ball([0,8.39+b,0],[4.88,4.05,3.25],shadow);
  for(const s of [-1,1]){
    ball([s*1.77,9.65+b,2.36],[3.07,2.51,1.69],skin,s*.14);
    for(let j=0;j<2;j++)ball([s*.88,7.83+b-j*1.2,3.15],[1.26,.98,.91],skin);
    arm(s,b,s*step,wind,slam,a,air,clash,turn.arm*s);
  }
  for(const y of [5.08,6.07])ball([0,y+b,0],[4.5,.57,3.77],bronze);
  ball([0,5.6+b,0],[4.66,.68,3.84],iron);
  jewel([0,5.53+b,3.84],1.25);
  for(let i=-3;i<=3;i++)ball([i*1.17,5.5+b,3.93-.15*i*i],[.29,.29,.26],gold,0,6);
  for(let i=0;i<4;i++)tip([0,7+b+1.41*i,-2.57],[0,8.1+b+1.41*i,-4.55],1.01,iron);
  raster.articulate(yaw*.72+turn.gaze,pitch*.77-(a===1?.37*wind:0),turn.bank*.65,6+b,turn.shift*.68,turn.push*.54);
  skull(.07*step+.045*sin(t/840),b+(a===1?-1.35*wind:.28*wind),.33+wind*(a===1?2.45:-.45)+slam*1.07,
    t%3940<95&&wind<.1,Math.max(wind*(a===1?1.52:.67),slam,brace));
  raster.articulate();
}
// Buffer reused for the next frame, including when several views are painted.
export function pixels(t:number,pose:Pose,attack:number){
  raster.begin(pose.facing);build(t,pose,attack);return raster.end();
}
let picture:ImageData|undefined;
export function drawOby(c:CanvasRenderingContext2D,t:number,pose:Pose,attack:number){
  const rgba=pixels(t,pose,attack);
  picture??=new ImageData(rgba,frame.w,frame.h);
  c.putImageData(picture,0,0);
}
