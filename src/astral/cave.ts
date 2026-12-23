export type Point={x:number;y:number};
export type PlayerState=Point & {hp:number;slowed?:number;drained?:number;applied?:number;seen:number;last:number;hits:number;assisted?:boolean;yes?:boolean};
export type Run={
  stage:'ask'|'gate'|'run'|'lost'|'win';id:string;seed:number;now:number;end:number;
  squad:Record<string,PlayerState>;gate:{lat:number;lon:number};max:number;hp:number;at:number;
  florAt?:number;wave?:number;school?:([number,number]|null)[];
  demon?:import('./demons').DemonId;roar?:number;absorbed?:number;boss?:import('./motion').Move;level:number;mobs:{x:number;hp:number;max:number}[];
};
export function random(seed:number){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
export const dist=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
// Eight bends of 2 × 125 m. At level 10 the unimpeded walk takes ~122 s.
// Keep spawn coordinates in party_d07.sql and test them against this plan.
export const BENDS=8, START_X=-BENDS*200, ORIGIN_X=150-START_X, WIDTH_M=ORIGIN_X+150;
export function plan(seed:number){
  const r=random(seed), path:Point[]=[{x:START_X,y:0}], branches:Point[][]=[];
  // Eight up and eight down, in pairs, keep the same length across seeds.
  for(let i=0;i<BENDS;i++){
    const s=r()<.5?1:-1, x=START_X+i*200;
    path.push({x:x+100,y:s*75},{x:x+200,y:0});
    if(i===1||i===3||i===5||i===6){
      const fork=[{x,y:0},{x:x+69,y:-s*64},{x:x+125,y:-s*55}];
      if(i===3||i===6)fork.push({x:x+200,y:0});
      branches.push(fork);
    }
  }
  const lines=[path,...branches].flatMap(a=>a.slice(1).map((b,i)=>{
    const start=a[i], dx=b.x-start.x,dy=b.y-start.y;
    return {start,dx,dy,len:dx*dx+dy*dy,width:14+5*r()};
  }));
  function depth(x:number,y:number){
    let d=68-Math.hypot(x,y);
    for(const {start,dx,dy,len,width} of lines){
      const a=x-start.x,b=y-start.y;
      if(a< -50||a>dx+50)continue;
      const t=Math.max(0,Math.min(1,(a*dx+b*dy)/len));
      d=Math.max(d,width-Math.hypot(a-t*dx,b-t*dy));
    }
    return d + 2.8*Math.sin(.14*x+seed)*Math.cos(.17*y)+1.4*Math.cos(x*.37-y*.31);
  }
  return {path,branches,depth};
}
export type Cave=ReturnType<typeof plan>;
export const legacyBiomes=[
  ['Bazalt Islandii','Icelandic basalt','#342336','#673748','#ce6244','#ffb04e','#ffefd2'],
  ['Lód Patagonii','Patagonian ice','#182744','#255474','#229fbe','#5af2ff','#eeffff'],
  ['Lasy Borneo','Borneo rainforest','#172537','#205054','#29987a','#9bf89b','#f4ffc0'],
  ['Ametysty Urugwaju','Uruguayan amethyst','#261f45','#4a3770','#8969d8','#d397ff','#fff3ff']
];
export const biomes=[
  ['Jama lawowa','Lava cavern','#382537','#8e4038','#ec6128','#ffc259','#fff0ad'],
  ['Plaża Seszeli','Seychelles beach','#154160','#158795','#50d3c4','#f4c578','#fff1c9'],
  ['Dżungla Flora','Flor’s jungle',...legacyBiomes[2].slice(2)],legacyBiomes[3]
];
export function walk(cave:Cave,p:Point,dx:number,dy:number){
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)));
  for(let i=0;i<n;i++){
    const x=p.x+dx/n,y=p.y+dy/n;
    if(cave.depth(x,y)>1){p.x=x;p.y=y;}
    else if(cave.depth(x,p.y)>1)p.x=x;
    else if(cave.depth(p.x,y)>1)p.y=y;
  }
}
