import {balance,footwork,lashArc,lashReach,ease,reaction} from './motion';
import {Raster,frame as base,mix,add,type V,type Pose} from './bryla';
export type {Pose};
export const frame={...base,h:292,feet:202,height:144};
const mesh=new Raster(frame),ball=mesh.ball.bind(mesh),tube=mesh.tube.bind(mesh);
const {sin,cos,PI}=Math;
const jet='#282332',horn='#3b3546',edge='#8e8192',ivory='#eddfc9',skin='#a57b80',chest='#bb9490';
const shadow='#735362',blood='#83273e',ember='+#ff572d',light='+#ffda85',cloth='#413346';
const curve=(a:V,b:V,c:V,t:number):V=>mix(mix(a,b,t),mix(b,c,t),t);
function spike(p:V,q:V,width:number,h:string){tube([p,q],[width,0],h)}
function sail(s:number,b:number,air:number,beat:number,wind:number){
  // The elbow folds back at rest, the wing fingers lag behind the wrist in flight.
  const span=.64+.29*air+.06*wind-.21*beat;
  const point=(r:number,y:number,d:number):V=>[s*(2+r*span),b+y+(beat*.32-air*.1)*r,d-2-r*(.49-.27*air+.17*beat)];
  const joint=point(10.6,22.7,.3),elbow=point(5,18.3,-1),root=point(0,15,0);
  const mid=[point(15.8,23,1.4),point(13.9,18.6,1),point(9.8,15.2,.7),point(4,17,-1)];
  const tips=[point(20.8,14.4,-1.4),point(15.5,9.3,-2.8),point(9,7,-2.4),point(1.2,12,-.9)];
  function finger(j:number,t:number){return curve(joint,mid[j],tips[j],t)}
  for(let j=0;j<3;j++){
    const web=(u:number,v:number):V=>{
      const t=v*(1-v*.30*sin(PI*u));
      return add(mix(finger(j,t),finger(j+1,t),u),[0,0,-1.1*sin(t*PI)*sin(u*PI)]);
    };
    for(let i=0;i<5;i++)for(let k=0;k<6;k++){
      const a=web(i/5,k/6),b=web(i/5,(k+1)/6),c=web((i+1)/5,(k+1)/6),d=web((i+1)/5,k/6);
      const color=k===5?'#4e2d42':k<2?'#592c40':blood;
      mesh.face(a,b,c,color);mesh.face(a,c,d,color);
    }
    const hem=Array.from({length:7},(_,i)=>web(i/6,1));
    tube(hem,hem.map(()=>.14),jet,5);
  }
  for(let j=0;j<4;j++)tube([joint,finger(j,.4),finger(j,.72),tips[j]],[j===0?.81:.54,.44,.28,0],jet);
  tube([root,elbow,joint],[1.14,.91,.7],horn);
  ball(joint,[.85,.88,.86],horn,0,8);
  spike(joint,add(joint,[s*1.25,2.52,-.72]),.72,jet);
}
// Tall, unbanded horns frame the face, growing up from the collar.
function head(b:number,sway:number,lean:number,open:number){
  const pt=(x:number,y:number,z:number):V=>[x*cos(sway)+z*sin(sway),b+y,z*cos(sway)-x*sin(sway)+lean];
  ball(pt(0,21.68,1),[3.48,3.98,3.1],shadow,0,16);
  ball(pt(0,21.6,1.88),[3.19,3.63,2.62],skin,0,16);
  ball(pt(0,19.96,2.67),[2.26,2.46,1.98],skin,0,12);
  ball(pt(0,23.93,.11),[3.38,2.32,3.04],jet,0,14);
  for(let i=-2;i<=2;i++){
    const x=i*1.08;
    tube([pt(x,23.18,1.74),pt(x,25.25,.25),pt(x*1.17,26.15-.35*Math.abs(i),-2.85)],
      [1.32,1.12,0],i%2?horn:jet);
    spike(pt(x,22.14,-1.05),pt(x*1.33,16.3,-3.22),1.49,jet);
  }
  for(const s of [-1,1]){
    const p=(x:number,y:number,z:number)=>pt(x*s,y,z);
    spike(p(2.84,21.44,1),p(5.2,22.66,-.3),.82,shadow);
    // Sunken, unblinking sockets. Clouded grey eyes with no iris or glint.
    ball(p(1.37,21.92,3.8),[1.13,1.12,.68],'#211b29',s*.06);
    ball(p(1.34,21.94,4.27),[.68,.56,.27],'+#bcc9ce',0,10);
    tube([p(.32,22.64,4.32),p(1.52,22.96,4.22),p(2.62,22.74,3.35)],[.36,.51,.19],shadow);
    tube([p(2.38,21.36,3.36),p(1.84,20.72,3.91),p(1.54,20.16,4.11)],[.28,.25,0],shadow);
    spike(p(1.37,19.49,4.42),p(1.23,18.48-open*.38,4.85),.34,ivory);
    const arc=[p(2.67,18.8,1.21),p(4.5,20.35,1.69),p(5.47,22.36,1.48),
      p(5.73,24.7,.66),p(5.01,27.28,-.45),p(3.5,29.3,-1.4),p(2.27,30.19,-1.39)];
    tube(arc,[1.34,1.68,1.42,1.15,.84,.42,0],[jet,horn,jet,horn,jet,horn],12);
    tube([p(4.55,20.24,3.32),p(5.57,22.42,2.84),p(5.87,24.73,1.8),p(5.2,27.27,.33)],[0,.16,.13,0],edge,5);
  }
  ball(pt(0,20.94,4.3),[.61,.71,.62],shadow,0,8);
  ball(pt(0,19.36-open*.26,4.13),[1.56,.36+open*.41,.45],jet);
  spike(pt(0,18.05,3.5),pt(0,16.77,3.41),.89,jet);
  tube([pt(0,22.57,4.46),pt(0,24.09,3.85),pt(0,26.35,1.17)],[0,.63,0],ember,6);
  spike(pt(0,24.16,4.27),pt(0,22.99,4.65),.23,light);
}
function scythe(s:number,b:number,step:number,air:number,wind:number,slam:number,a:number,turn:number,bend:number){
  const slash=a===0&&s===1,high=a===4||a===5||slash;
  const reach=s*turn,brace=Math.max(0,reach),rear=Math.max(0,-reach);
  const extend=ease(brace),trail=ease(rear);
  const shoulder:V=[s*4.08,16.15+b,.22];
  let elbow:V=[s*(5.72+air+.65*wind),11.94+b+1.7*wind+air+bend*.7,1.03-1.42*step-wind+1.61*slam];
  let wrist:V=[s*(6.93+2.42*wind+air*2.35-(slash?7:1)*slam),7.88+b+2.6*bend+(high?9.3:3.61)*wind+2.6*air+(slash?3:-1.6)*slam,
    2.85-2.37*step+(slash?7.53:4.47)*slam-wind];
  if(extend+trail>0){
    // Reach at shoulder height to compensate for the dipping chest. The other
    // elbow draws back, keeping the scythe clear of the supporting leg.
    wrist=mix(wrist,[s*9.58,18.95+b,6.71],extend);
    wrist=mix(wrist,[s*9.44,12.41+b,-5.65],trail);
    elbow=mix(elbow,[s*7.42,16.97+b,3.04],extend);
    elbow=mix(elbow,[s*7.54,14.7+b,-2.62],trail);
  }
  tube([shoulder,elbow,wrist],[1.68,1.01,1.16],skin,12);
  ball(shoulder,[1.89,1.99,1.71],skin,s*.35);
  ball(mix(shoulder,elbow,.51),[1.49,2.14,1.52],skin,s*.4);
  tube([elbow,mix(elbow,wrist,.32),wrist],[1,1.59,1.12],horn,10);
  spike(add(elbow,[s*.76,0,0]),add(elbow,[s*2.28,1.83,-1.59]),.7,jet);
  ball(wrist,[1.29,1.57,1.32],jet);
  const lift=1.35*extend-.52*trail;
  const p=(x:number,y:number,z:number):V=>add(wrist,[x*s,y*cos(lift)+z*sin(lift),z*cos(lift)-y*sin(lift)]);
  // The cutting edge is on the concave side of the crescent.
  const blade=[p(.72,.86,-.25),p(1.38,-1.4,1.1),p(1.2,-3.3,2.58),p(-.18,-4.57,3.48),p(-2.61,-4.61,4.12)];
  tube(blade,[1.27,1.49,1.1,.69,0],jet,10);
  tube([p(-.56,.03,.68),p(.14,-1.26,2),p(.43,-2.82,3.32),p(-.48,-4.11,4.01),blade[4]],[.16,.5,.4,.32,0],edge,7);
}
// The heels lift off alternately. The knee leads the planted hoof.
function leg(s:number,b:number,step:number,up:number,air:number,bend:number,
             yaw:number,shift:number,push:number,wide:number){
  const x=s*(2.51+wide),z=.72+step*2.49-air*1.89;
  const foot:V=[x,1.07+up,z];
  const px=x*cos(yaw)-z*sin(yaw),pz=z*cos(yaw)+x*sin(yaw);
  const knee:V=[s*(2.37+.65*bend)+shift*.4+(px-s*2.51)*.49-sin(yaw)*1.3,
    5.51+up*.62-1.15*bend,1.14+push*.44+(pz-.72)*.65+2.49*bend];
  const hock:V=[px+s*.1+1.51*sin(yaw),2.5+up,pz-1.51*cos(yaw)];
  tube([[s*1.36+shift,9.82+b,push],knee,hock,[px,foot[1],pz]],[1.64,1.22,.84,1.03],[cloth,horn,jet],10);
  ball(knee,[1.36,1.57,1.22],horn,s*.25,10);
  mesh.articulate(yaw);
  ball(foot,[1.53,1.09,2.02],jet,0,10);
  for(const i of [-1,1])spike(add(foot,[i*.6,-.13,1.05]),add(foot,[i*.74,-.88,2.64]),.69,edge);
}
function build(t:number,pose:Pose,a:number){
  const {wind,slam,lift}=pose,air=Math.min(1,lift/4);
  const ms=pose.roar??-1;
  const pulse=(a:number,b:number,c:number,d:number)=>ease((ms-a)/(b-a))*(1-ease((ms-c)/(d-c)));
  const inhale=pulse(0,540,650,1020),cry=pulse(560,920,1710,2420);
  const wings=pulse(320,1090,1810,2730);
  const {side,back,low}=reaction(pose.impact);
  const hit=pose.hit??-2000;
  const action=balance(pose.turn,a===6?hit:undefined);
  const {shift,push,whip}=action;
  const phase=t/(a===1?73:113);
  const pivoting=pose.turn?Math.abs(Math.tanh(pose.turn.delta))*(1-ease((pose.turn.u-.76)/.24)):0;
  const step=pose.walk?sin(phase)*(1-pivoting):0;
  const counter=a===0?-.41*wind+.51*slam:0;
  const bend=Math.min(1.34,(pose.weight??0)+low*.83+.76*action.plant+.68*inhale);
  const breath=sin(t/510),b=.17*breath+.43*Math.abs(step)-2.89*bend;
  const yaw=counter+action.yaw+.45*side;
  const pitch=Math.min(.91,-.26*cry+.2*bend-.34*back+.29*low+action.lean+(a===1?.32*wind:a===4?.31*slam:0));
  const roll=.25*side+action.bank;
  const hip=9.6+b;
  mesh.articulate(0,0,0,0,shift,push);
  const beat=air*sin(t/93)+.075*breath+wings*(.48*cos((ms-1010)/170)-.07);
  const tail:V[]=[],radii:number[]=[];
  for(let i=0;i<=18;i++){
    const u=i/18;
    const at=hit+(1-u)*110,throwing=a===6?lashReach(at):0;
    const idle=u*(1.56+.31*sin(t/440-u*2)+action.tail*.95);
    // The base leads the tip. During recovery the chain curls around the flank.
    const curl=a===6?ease((at+570)/350)*(1-ease((at-314)/410)):0;
    const sweep=PI+lashArc(at)-whip;
    // Uncoil behind the hips after impact instead of lashing twice.
    const wrap=at>305?2*PI:0;
    const angle=(idle+wrap)*(1-curl)+sweep*curl*(1-(1-u)**3);
    const length=11+4.9*throwing;
    const y=8.35+b-(5.67-1.9*bend)*sin(u*PI*.72)+u*(action.tail*.79+1.08*throwing);
    tail.push([sin(angle)*u*length,y,-2.24-u*length*cos(angle)]);
    radii.push(.72-u*.45);
  }
  tube(tail,radii,jet,7);
  const tip=tail[18],base=tail[16];
  spike(base,add(tip,[.83*(tip[0]-base[0]),1.2,.83*(tip[2]-base[2])]),.87,blood);
  for(const s of [-1,1]){
    mesh.articulate();
    const foot=footwork(s,pose.turn);
    const liftStep=(pose.walk?Math.max(0,s*cos(phase))*1.65*(1-pivoting):0)+air*1.41;
    const brace=s>0?action.brace:0;
    leg(s,b,s*step,liftStep+foot.rise*1.97+1.12*sin(PI*brace),air,bend,
      foot.yaw-whip*.9-.32*brace,shift,push,brace*1.32);
    mesh.articulate(0,0,0,0,shift,push);
    const thigh:V=[s*1.33,9.9+b,-.75];
    tube([thigh,[s*2.46,7+b,-2],[s*(3.25+.5*step),3.14+b,-3.13-air*2]],[1.81,1.38,0],cloth);
    mesh.articulate(yaw*.68-.26*action.wing,pitch*.81,roll*.72,hip,shift,push);
    sail(s,b,air+wings,beat+side*s*.2+s*action.wing*.52,wind);
    mesh.articulate(yaw,pitch,roll,hip,shift,push);
    scythe(s,b,s*step,air+cry,wind+cry*.58,slam,cry?3:a,action.arm+side*.65,bend);
  }
  ball([0,9.49+b,.24],[3.17,2,2.21],cloth);
  tube([[0,10.06+b,.1],[0,12.41+b,0],[0,15.89+b,0],[0,17.4+b,0]],
    [2.4,2.56,3.57,1.54],shadow,14);
  for(const s of [-1,1]){
    ball([s*1.77,15.72+b,1.91],[2.43,1.84,1.37],chest,s*.22);
    for(let j=0;j<3;j++)ball([s*.74,13.89+b-1.09*j,2.17-j*.12],[1.03,.78,.77],skin,s*.15);
  }
  mesh.articulate(0,0,0,0,shift,push);
  ball([0,10.3+b,0],[3.06,.81,2.73],blood);
  spike([0,9.34+b,2.17],[-.65*step,4.64+b,3.2],1.53,blood);
  ball([0,10.31+b,2.52],[.75,.93,.46],horn,0,8);
  mesh.articulate(yaw,pitch,roll,hip,shift,push);
  tube([[0,16.1+b,.05],[0,20.12+b,.69]],[1.82,1.55],skin);
  mesh.articulate(yaw*.72+action.gaze,pitch+.10*low-.09*back-.14*cry,roll*.91,hip,shift,push);
  head(b+(a===1?-1.31*wind:.18*wind),.06*step+.04*sin(t/840),.17+wind*(a===1?2.45:-.45)+slam*.98,
    Math.max(wind*.67,slam,back,low,cry*2.35));
}
export function pixels(t:number,pose:Pose,attack:number){
  const twist=attack===6?balance(undefined,pose.hit).whip:0;
  mesh.begin(pose.facing+twist);build(t,pose,attack);return mesh.end();
}
let picture:ImageData|undefined;
export function drawGryzel(c:CanvasRenderingContext2D,t:number,pose:Pose,attack:number){
  const rgba=pixels(t,pose,attack);
  picture??=new ImageData(rgba,frame.w,frame.h);
  c.putImageData(picture,0,0);
}
